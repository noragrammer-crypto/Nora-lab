'use strict';

/**
 * 作業ブランチ／PR base の機械ガード（純粋ロジック）。xp_Director の事故防止要件のうち、
 * GitHub API を使わずに判定できるものを文章ではなくコードで担保する（#4498）。
 *
 * - 現在ブランチが親ブランチ（feature/issue-{親番号}）そのものではないこと（#3626/#3621）
 * - PR base が期待値と一致すること（親ブランチあり → その親ブランチ、なし → main）
 *
 * 「Story PR 前に全サブタスクPRが merged」などGitHub APIが必要なガードは
 * docs/director-rationale.md の「機械化候補」を参照。
 */

/**
 * @param {{currentBranch: string, parentBranch?: string|null, prBase?: string|null}} params
 * @returns {{status: 'pass'|'fail', expectedBase: string, violations: string[]}}
 */
function checkBranchGuard({ currentBranch, parentBranch = null, prBase = null }) {
  const violations = [];
  const expectedBase = parentBranch || 'main';

  if (!currentBranch || typeof currentBranch !== 'string') {
    violations.push('current-branch-unknown: 現在ブランチを特定できない（fail-closed）');
  } else if (parentBranch && currentBranch === parentBranch) {
    violations.push(
      `on-parent-branch: 現在ブランチが親ブランチ ${parentBranch} 自体。新規作業ブランチを切ってから実装すること`
    );
  }

  if (prBase !== null && prBase !== undefined && prBase !== expectedBase) {
    violations.push(`pr-base-mismatch: PR base が "${prBase}"。期待値は "${expectedBase}"`);
  }

  return { status: violations.length === 0 ? 'pass' : 'fail', expectedBase, violations };
}

module.exports = { checkBranchGuard };
