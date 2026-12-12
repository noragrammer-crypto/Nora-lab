'use strict';

/**
 * ProcessIssue の基本フィルタ（SKILL.md 2-1）と優先度バケット選択（2-2）の純粋ロジック。
 *
 * 承認待ち提案（`needs-owner-approval`）は自動実装キューから除外する。`PriorityHigh` / `Emergency` は
 * 優先度であり承認の代用にならないため、これらが付いていても除外する。Owner承認済みは
 * `owner-approved` を併記して表す（承認状態を優先度と別管理にする）。
 *
 * `env/Owner` は currentEnv に関わらず常に除外する（#6649）。
 *
 * `AI-BBS`（AI雑談掲示板スレッド）は backlog/block/ignore と同じ扱いで常に除外する（#8052/#8053）。
 *
 * Issue #5906（親: #5872 要件5）
 */

const DEFAULT_ENV = 'ClaudeCodeWeb';
const BLOCKING_LABELS = ['backlog', 'block', 'ignore', 'AI-BBS'];
const NEEDS_APPROVAL_LABEL = 'needs-owner-approval';
const APPROVED_LABEL = 'owner-approved';
// env/Owner は「実行環境」ではなく「Owner本人が行う簡単な作業」の印。currentEnv に関わらず常に除外する（#6649）。
const OWNER_ENV_LABEL = 'env/Owner';

/** ラベルが文字列配列でも `{name}` オブジェクト配列でも名前の配列に正規化する。 */
function labelNames(issue) {
  return ((issue && issue.labels) || [])
    .map((l) => (typeof l === 'string' ? l : l && l.name))
    .filter(Boolean);
}

/**
 * @param {{number?: number, labels?: Array<string|{name: string}>}} issue
 * @param {{currentEnv?: string}} [options]
 * @returns {{skip: boolean, reason: string}}
 */
function shouldSkipIssue(issue, { currentEnv = DEFAULT_ENV } = {}) {
  const labels = labelNames(issue);

  for (const label of BLOCKING_LABELS) {
    if (labels.includes(label)) return { skip: true, reason: `${label} ラベル付き` };
  }

  if (labels.includes(OWNER_ENV_LABEL)) {
    return { skip: true, reason: `${OWNER_ENV_LABEL}: Owner作業のためAI実行キュー対象外（完了後にラベル削除で復帰）` };
  }

  if (labels.includes(NEEDS_APPROVAL_LABEL) && !labels.includes(APPROVED_LABEL)) {
    return {
      skip: true,
      reason: `${NEEDS_APPROVAL_LABEL}: Owner承認待ち（PriorityHigh/Emergency は承認の代用にならない）`,
    };
  }

  const envLabels = labels.filter((l) => l.startsWith('env/'));
  if (envLabels.length > 0 && !envLabels.includes(`env/${currentEnv}`)) {
    return { skip: true, reason: `環境不一致: ${envLabels.join(',')} (現在: ${currentEnv})` };
  }

  return { skip: false, reason: '' };
}

function bucketOf(issue) {
  const labels = labelNames(issue);
  if (labels.includes('Emergency')) return 0;
  // owner-approved（賛成）= High Priority（Owner判断の正規ルール、#7891）
  if (labels.includes('PriorityHigh') || labels.includes(APPROVED_LABEL)) return 1;
  return 2;
}

/**
 * スキップされないイシューから Emergency > PriorityHigh > 通常、同バケット内は番号昇順で1件選ぶ。
 * InProgress / depends_on / Architect済みの評価は GitHub コメント取得が必要なため呼び出し側（SKILL.md 2-3）が行う。
 * @returns {object|null}
 */
function selectNextIssue(issues, options = {}) {
  const candidates = (issues || [])
    .filter((i) => !shouldSkipIssue(i, options).skip)
    .sort((a, b) => bucketOf(a) - bucketOf(b) || a.number - b.number);
  return candidates[0] || null;
}

module.exports = { shouldSkipIssue, selectNextIssue };
