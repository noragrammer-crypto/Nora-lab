'use strict';

/**
 * 変更ファイル一覧から、適用する監査ゲートの種別を判定する純粋ロジック（#7755）。
 *
 * - software: ソフトウェアの動作変更あり → [Auditor GREEN] ＋ [Auditor doc OK]（従来どおり）
 * - doc_only: ソフトウェア変更なし・文書のみ → [Auditor test N/A]（理由付き）＋ [Auditor doc OK]
 * - both: 両方 → 両ゲート適用（software 扱いと同じ）
 * - none: リポジトリ変更なし（Issueコメントのみ等）→ PRゲート不要
 *
 * 判定は拡張子ではなく変更の意味による。実行時に参照されるプロンプト・エージェント定義・スキル・設定の
 * Markdown はソフトウェア変更として扱い、迷う場合・未知の拡張子は software 側（ゲートを弱めない）に倒す。
 */

const DOC_EXTENSIONS = new Set(['.md', '.txt']);

// 実行時に AI/ハーネスが参照し振る舞いを変える Markdown のパターン
const RUNTIME_MARKDOWN_PATTERNS = [
  /(^|\/)SKILL\.md$/,
  /(^|\/)(CLAUDE|AGENTS|GEMINI|Codex)\.md$/,
  /(^|\/)\.claude\//,
  /(^|\/)\.gemini\//,
  /(^|\/)\.codex\//,
  /(^|\/)agents?\//,
  /(^|\/)prompts?\//,
  /(^|\/)skills\//,
  /(^|\/)commands\//,
  /\.prompt\.md$/,
];

function extname(p) {
  const base = p.split('/').pop();
  const i = base.lastIndexOf('.');
  return i <= 0 ? '' : base.slice(i).toLowerCase();
}

function isDocumentPath(p) {
  const path = String(p).replace(/\\/g, '/');
  if (!DOC_EXTENSIONS.has(extname(path))) return false;
  return !RUNTIME_MARKDOWN_PATTERNS.some((re) => re.test(path));
}

/**
 * @param {string[]} paths 変更ファイルのパス（リポジトリ相対）
 * @returns {{kind: 'none'|'software'|'doc_only'|'both', software: string[], documents: string[]}}
 */
function classifyChange(paths) {
  const list = (Array.isArray(paths) ? paths : []).filter((p) => typeof p === 'string' && p.trim() !== '');
  const documents = list.filter(isDocumentPath);
  const software = list.filter((p) => !isDocumentPath(p));
  let kind = 'none';
  if (software.length > 0 && documents.length > 0) kind = 'both';
  else if (software.length > 0) kind = 'software';
  else if (documents.length > 0) kind = 'doc_only';
  return { kind, software, documents };
}

module.exports = { classifyChange, isDocumentPath };
