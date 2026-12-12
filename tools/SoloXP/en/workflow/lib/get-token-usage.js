'use strict';

/**
 * 現在のセッションのトランスクリプト（`~/.claude/projects/**\/<sessionId>.jsonl`）を集計し、
 * worklog の `tokens:` 行に必要な値を機械取得する共通ユーティリティ。
 *
 * `/cost` コマンドの出力や、LLM自身によるトークン消費量の自己申告に依存しない
 * （`get-jst-timestamp.js` が現在時刻をLLMに推測させないのと同じ方針）。
 * `child_process` を使わずファイル読み取りのみで完結するため、`gh` CLI が使えない
 * 環境（Claude Code Web等）でも動作する。
 *
 * ## フィールドの意味（Anthropic API の usage オブジェクトに対応）
 * - `promptTokens`: そのターンでモデルに渡された入力コンテキストの合計
 *   （`input_tokens` + `cache_read_input_tokens` + `cache_creation_input_tokens`）。
 *   長い会話ではキャッシュ読み込みが大半を占めるため、`input_tokens` 単独（非キャッシュ分のみ、
 *   多くの場合ごく僅少）ではなく、この合計を「プロンプト」として扱う方が実態に合う。
 * - `completionTokens`: `output_tokens` の合計
 * - `cacheReadTokens` / `cacheCreationTokens`: `promptTokens` の内訳（重複計上ではなく内訳）
 * - `totalTokens`: `promptTokens + completionTokens`
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

/**
 * ホームディレクトリ配下の `~/.claude/projects/` を走査し、`<sessionId>.jsonl` に
 * 一致するトランスクリプトファイルの絶対パスを返す。プロジェクトディレクトリ名は
 * 作業ディレクトリパスをサニタイズした名前（例: `/home/user/HolyAutomater` →
 * `-home-user-HolyAutomater`）だが、環境差異を吸収するため厳密な再現はせず実際に
 * ディレクトリを走査して探す。
 * @param {string} sessionId
 * @param {string} [projectsDir] テスト用に差し替え可能。省略時は `~/.claude/projects`
 * @returns {string|null} 見つかった場合は絶対パス、見つからない場合は null
 */
function findTranscriptPath(sessionId, projectsDir) {
  if (!sessionId) return null;
  const base = projectsDir || path.join(os.homedir(), '.claude', 'projects');
  let projectDirs;
  try {
    projectDirs = fs.readdirSync(base, { withFileTypes: true });
  } catch (err) {
    return null;
  }
  const targetName = `${sessionId}.jsonl`;
  for (const entry of projectDirs) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(base, entry.name, targetName);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * トランスクリプトJSONLの各行から `type: "assistant"` かつ `message.usage` を持つ
 * エントリを抽出し、usage合計とモデル別出現回数を返す。壊れた行（JSON parse失敗）は
 * スキップする（トランスクリプトは追記型ログのため、書き込み中の最終行が不完全な
 * ことがある）。
 * @param {string} content トランスクリプトファイルの内容（改行区切りJSON）
 * @returns {{promptTokens: number, completionTokens: number, cacheReadTokens: number,
 *   cacheCreationTokens: number, totalTokens: number, modelCounts: Record<string, number>,
 *   messageCount: number}}
 */
function sumUsageFromTranscriptContent(content) {
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheReadTokens = 0;
  let cacheCreationTokens = 0;
  const modelCounts = {};
  let messageCount = 0;

  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let obj;
    try {
      obj = JSON.parse(trimmed);
    } catch (err) {
      continue;
    }
    if (obj.type !== 'assistant') continue;
    const message = obj.message;
    if (!message || typeof message !== 'object') continue;
    const usage = message.usage;
    if (!usage || typeof usage !== 'object') continue;

    messageCount += 1;
    inputTokens += usage.input_tokens || 0;
    outputTokens += usage.output_tokens || 0;
    cacheReadTokens += usage.cache_read_input_tokens || 0;
    cacheCreationTokens += usage.cache_creation_input_tokens || 0;

    const model = message.model;
    if (model) {
      modelCounts[model] = (modelCounts[model] || 0) + 1;
    }
  }

  const promptTokens = inputTokens + cacheReadTokens + cacheCreationTokens;
  const completionTokens = outputTokens;

  return {
    promptTokens,
    completionTokens,
    cacheReadTokens,
    cacheCreationTokens,
    totalTokens: promptTokens + completionTokens,
    modelCounts,
    messageCount,
  };
}

/**
 * トランスクリプトファイルを読み取り、usage を集計する。
 * @param {string} filePath
 * @returns {ReturnType<typeof sumUsageFromTranscriptContent>}
 */
function sumUsageFromTranscriptFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return sumUsageFromTranscriptContent(content);
}

/**
 * 出現回数最多のモデル名を返す（複数モデル混在セッションでは主要モデルのみを報告する）。
 * @param {Record<string, number>} modelCounts
 * @returns {string|null}
 */
function primaryModel(modelCounts) {
  let best = null;
  let bestCount = -1;
  for (const [model, count] of Object.entries(modelCounts)) {
    if (count > bestCount) {
      best = model;
      bestCount = count;
    }
  }
  return best;
}

/**
 * トークン数をキロトークン単位に丸めた `XXXk` 表記に変換する。
 * `docs/worklog-format.md` の `k` サフィックス規約に合わせる。
 * @param {number} n
 * @returns {string}
 */
function toKiloLabel(n) {
  return `${Math.round(n / 1000)}k`;
}

/**
 * usage集計結果から worklog の `tokens:` 行（拡張形）を生成する。
 * @param {ReturnType<typeof sumUsageFromTranscriptContent>} usage
 * @returns {string}
 */
function formatTokensLine(usage) {
  return (
    `tokens: prompt=${toKiloLabel(usage.promptTokens)} ` +
    `completion=${toKiloLabel(usage.completionTokens)} ` +
    `cache_read=${toKiloLabel(usage.cacheReadTokens)} ` +
    `cache_creation=${toKiloLabel(usage.cacheCreationTokens)} ` +
    `total=${toKiloLabel(usage.totalTokens)}`
  );
}

module.exports = {
  findTranscriptPath,
  sumUsageFromTranscriptContent,
  sumUsageFromTranscriptFile,
  primaryModel,
  toKiloLabel,
  formatTokensLine,
};
