'use strict';

const { hasStandaloneMarkerLine, fetchIssueComments } = require('./check-allgreen');
const { auditTaskRun, hasEvidenceAfterMarker, VIOLATION_STATUSES } = require('./task-run-audit');

/**
 * 実装ラン（xp_Director の単一タスク／サブTask処理）の必須ゲート機械チェックの純粋ロジック。
 *
 * 実装ランの結果は「A. 完走（全ゲート通過→PR）」か「B. アボート（理由コメントのみ・PRなし）」の二択であり、
 * 必須ゲート未通過のままPRを出す／Doneを宣言する「第3の結果」を許さない（docs/autonomous-run-contract.md）。
 * 先行事例: #4438（Auditorを実行せずPR発行・Done宣言し、検証をオーナーに依頼した）。
 *
 * 既存の check-allgreen（feature/issue-* → main のCIチェック）は親ブランチPRのみが対象で、
 * 単一タスク判定の直接PR（`claude/...` ブランチ → main）には効かなかった。本チェックはその隙間を埋める。
 *
 * Issue #4492
 */

const TASK_TYPES = ['normal', 'spec_update', 'doc_only'];

const GATE_AUDITOR_TEST = { name: 'Auditor test', marker: '[Auditor GREEN]' };
// 文書のみの変更（#7755）。架空の GREEN を作らず、N/A と理由を明示記録する（理由行が無ければ未通過）
const GATE_AUDITOR_TEST_NA = { name: 'Auditor test N/A（理由付き）', marker: '[Auditor test N/A]', requireReason: true };
const GATE_AUDITOR_DOC = { name: 'Auditor doc', marker: '[Auditor doc OK]' };

/**
 * タスク種別ごとの必須ゲートを返す。
 * spec_update タスクは xp_issue2md → xp_doc_spec → xp_Auditor doc のみを通過し
 * `[Auditor GREEN]` が構造的に出力されないため、`[Auditor doc OK]` のみを要求する（xp_Director #1642/#1831）。
 * 未知の task type は例外（誤指定で要求が緩むのを防ぐ）。
 * @param {string} [taskType='normal']
 * @returns {Array<{name: string, marker: string}>}
 */
function getRequiredGates(taskType = 'normal') {
  if (taskType === 'normal') return [GATE_AUDITOR_TEST, GATE_AUDITOR_DOC];
  if (taskType === 'spec_update') return [GATE_AUDITOR_DOC];
  if (taskType === 'doc_only') return [GATE_AUDITOR_TEST_NA, GATE_AUDITOR_DOC];
  throw new Error(`unknown task type "${taskType}" (expected: ${TASK_TYPES.join(', ')})`);
}

/**
 * 各種コメント入力形式をコメント本文の文字列配列へ正規化する。
 * - `[{body}]`（MCP `issue_read get_comments` 形式）
 * - `{comments: [{body}]}`（`gh issue view --json comments` 形式）
 * - `[string]`
 * それ以外は例外（fail-closed）。
 * @param {unknown} input
 * @returns {string[]}
 */
function normalizeComments(input) {
  let list;
  if (Array.isArray(input)) {
    list = input;
  } else if (input && typeof input === 'object' && Array.isArray(input.comments)) {
    list = input.comments;
  } else {
    throw new Error('comments must be an array or an object with a "comments" array');
  }
  return list.map((c) => {
    if (typeof c === 'string') return c;
    return c && typeof c.body === 'string' ? c.body : '';
  });
}

/**
 * 必須ゲートの通過判定。例外を投げず、不正入力も fail として返す（呼び出し側で握りつぶされないため）。
 * @param {{comments: unknown, taskType?: string}} params
 * @returns {{status: 'pass'|'fail', gates: Array<{name: string, marker: string, passed: boolean}>, missing: string[], reason?: string}}
 */
function checkTaskGates({ comments, taskType = 'normal' }) {
  let required;
  try {
    required = getRequiredGates(taskType);
  } catch (e) {
    return { status: 'fail', gates: [], missing: [], reason: e.message };
  }

  let bodies;
  try {
    bodies = normalizeComments(comments);
  } catch (e) {
    return {
      status: 'fail',
      gates: required.map((g) => ({ ...g, passed: false })),
      missing: required.map((g) => g.marker),
      reason: `invalid-comments: ${e.message}`,
    };
  }

  const gates = required.map((g) => ({
    ...g,
    passed: bodies.some(
      (body) => hasStandaloneMarkerLine(body, g.marker) && (!g.requireReason || hasEvidenceAfterMarker(body, g.marker))
    ),
  }));
  const missing = gates.filter((g) => !g.passed).map((g) => g.marker);

  if (missing.length > 0) {
    const names = gates.filter((g) => !g.passed).map((g) => g.name).join(', ');
    return {
      status: 'fail',
      gates,
      missing,
      reason:
        `missing-gates: ${missing.join(', ')}。` +
        `PR発行・Done宣言は禁止。選べるのは「不足ゲートを実行する（${names}）」か` +
        '「アボート（理由をイシューにコメントしPRを出さず終了）」の二択のみ。' +
        'ユーザーへの検証依頼・確認質問は選択肢に含まれない',
    };
  }

  return { status: 'pass', gates, missing: [] };
}

/**
 * 全工程マーカー必須モード（`--require-all-stages`。#4494）。Auditor 2ゲートに加えて通常フローの全工程
 * （[Tester完了]・[Implementer完了]・[Documenter完了]）を要求する。工程を飛ばす場合は
 * `スキップ: <工程> — <理由>` の専用行が必要（理由なしの欠落は違反）。Auditor ゲートは飛ばせない。
 * 既定の checkTaskGates の挙動は変えないため、明示オプトインでのみ使う。
 * @param {{comments: unknown, taskType?: string, implementer?: string}} params
 * @returns {{status: 'pass'|'fail', gates: Array<{name: string, marker: string, passed: boolean}>, missing: string[], reason?: string}}
 */
function checkAllStages({ comments, taskType = 'normal', implementer }) {
  const audit = auditTaskRun({ comments, taskType, implementer });
  const gates = audit.stages.map((s) => ({
    name: s.name,
    marker: s.marker,
    passed: !VIOLATION_STATUSES.includes(s.state),
  }));
  const result = { status: audit.status, gates, missing: audit.violations };
  if (audit.reason) {
    result.reason =
      audit.reason +
      '。PR発行・Done宣言は禁止。選べるのは「不足工程を実行する」か' +
      '「アボート（理由をイシューにコメントしPRを出さず終了）」の二択のみ';
  }
  return result;
}

/**
 * 完了コメントに貼るゲート結果表（Markdown）を生成する。
 * @param {{gates: Array<{name: string, marker: string, passed: boolean}>}} result
 * @returns {string}
 */
function renderGateTable(result) {
  const rows = (result.gates || []).map(
    (g) => `| ${g.name}（\`${g.marker}\`） | ${g.passed ? '✅ 通過' : '❌ 未通過'} |`
  );
  return ['| ゲート | 結果 |', '|---|---|', ...rows].join('\n');
}

module.exports = {
  TASK_TYPES,
  getRequiredGates,
  normalizeComments,
  checkTaskGates,
  checkAllStages,
  renderGateTable,
  fetchIssueComments,
};
