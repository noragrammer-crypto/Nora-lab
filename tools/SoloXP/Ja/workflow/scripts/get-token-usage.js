#!/usr/bin/env node
'use strict';

const {
  findTranscriptPath,
  sumUsageFromTranscriptFile,
  primaryModel,
  formatTokensLine,
} = require('../lib/get-token-usage');

/**
 * 現在のセッションのトランスクリプトを機械読み取りし、worklog の `tokens:` / `model:` 行を
 * 標準出力に書き出すCLI。LLM自身にトークン消費量を推測・自己申告させないために使う
 * （`get-jst-timestamp.js` が現在時刻について行っているのと同じ方針）。
 *
 * Usage: node workflow/scripts/get-token-usage.js [sessionId]
 * sessionId省略時は環境変数 CLAUDE_CODE_SESSION_ID を使う（Claude Code実行時は自動設定される）。
 *
 * トランスクリプトが見つからない場合（ローカルにJSONLを残さない環境、セッションID不明等）は
 * 終了コード1でエラーメッセージを標準エラーに書き、標準出力には何も書かない。
 * 呼び出し側（xp_Director等）はこの場合 `tokens:` 行を省略してよい（記録できた場合のみ付記する
 * 運用のため）。
 */

function main() {
  const sessionId = process.argv[2] || process.env.CLAUDE_CODE_SESSION_ID;
  if (!sessionId) {
    process.stderr.write(
      'エラー: セッションIDが指定されていません（引数、または環境変数 CLAUDE_CODE_SESSION_ID）。\n'
    );
    process.exitCode = 1;
    return;
  }

  const transcriptPath = findTranscriptPath(sessionId);
  if (!transcriptPath) {
    process.stderr.write(
      `エラー: セッション ${sessionId} のトランスクリプトが見つかりません（~/.claude/projects/ 配下）。\n`
    );
    process.exitCode = 1;
    return;
  }

  const usage = sumUsageFromTranscriptFile(transcriptPath);
  if (usage.messageCount === 0) {
    process.stderr.write(`エラー: トランスクリプトに usage 情報を含む応答が見つかりません。\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(formatTokensLine(usage) + '\n');
  const model = primaryModel(usage.modelCounts);
  if (model) {
    process.stdout.write(`model: ${model}\n`);
  }
}

main();
