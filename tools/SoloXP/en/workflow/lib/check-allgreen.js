'use strict';

const { execFileSync } = require('child_process');
const { checkOutcomeGate } = require('./outcome-review');

/**
 * feature/issue-* → main のPRに対し、親イシューの [Auditor GREEN] + [Auditor doc OK] の
 * 両マーカーが揃っていることを要求するAllGREEN必須ステータスチェックの純粋ロジック。
 *
 * Issue #1691（親ストーリー）・#3037（本実装タスク）
 */

const REQUIRED_MARKERS = ['[Auditor GREEN]', '[Auditor doc OK]'];

/**
 * headブランチ名が Solo XP の親ブランチ命名規則（feature/issue-*）にマッチするか判定する。
 * @param {string} branchName
 * @returns {boolean}
 */
function isTargetBranch(branchName) {
  return /^feature\/issue-/.test(branchName || '');
}

/**
 * feature/issue-{番号} ブランチ名から親イシュー番号を抽出する。
 * プレフィックスにマッチしても番号部分が抽出できない場合（例: "feature/issue-"）は null を返す
 * （対象ブランチを詐称する空番号ブランチをスキップ扱いにせずハード失敗させるため、呼び出し側で判定する）。
 * @param {string} branchName
 * @returns {number|null}
 */
function extractIssueNumber(branchName) {
  const m = /^feature\/issue-(\d+)/.exec(branchName || '');
  return m ? parseInt(m[1], 10) : null;
}

/**
 * `gh issue view <n> --repo <repo> --json comments` でイシューのコメント本文配列を取得する。
 * gh呼び出しが失敗した場合は例外をそのまま呼び出し元へ伝播する（fail-closedにするため握りつぶさない）。
 * @param {{issueNumber: number, repo: string, execFileSyncImpl?: Function}} params
 * @returns {Array<{body: string}>}
 */
function fetchIssueComments({ issueNumber, repo, execFileSyncImpl = execFileSync }) {
  const args = ['issue', 'view', String(issueNumber), '--repo', repo, '--json', 'comments'];
  const stdout = execFileSyncImpl('gh', args, { encoding: 'utf8' });
  const parsed = JSON.parse(stdout);
  return Array.isArray(parsed.comments) ? parsed.comments : [];
}

/**
 * コメント本文が、マーカー文字列を独立した1行として含むかどうかを判定する。
 * 単純な部分文字列一致（`body.includes(marker)`）では、マーカーの意味を説明する地の文
 * （例: 「マーカーは `[Auditor GREEN]` と `[Auditor doc OK]` の両方が揃っていることを要求する」
 * のような競合チェック・設計解説コメント）にも誤って一致してしまい、実際の監査完了前に
 * チェックがpassしてしまう（Codexレビュー指摘 #3041。#1691 自身の最初のコメントで実際に再現した）。
 * xp_Auditor が記録する本物の完了マーカーは常にコメント内で単独行として出現する
 * （例: `[Auditor GREEN]\nPASS: ...`）ため、行単位（前後の空白を除いた完全一致）で判定する。
 * @param {string} body
 * @param {string} marker
 * @returns {boolean}
 */
function hasStandaloneMarkerLine(body, marker) {
  return String(body || '')
    .split('\n')
    .some((line) => line.trim() === marker);
}

/**
 * コメント本文配列から、REQUIRED_MARKERS のうち欠けているマーカーを返す。
 * @param {Array<{body: string}>} comments
 * @returns {string[]} 欠けているマーカー（空配列なら両方揃っている）
 */
function findMissingMarkers(comments) {
  const bodies = (comments || []).map((c) => (c && typeof c.body === 'string' ? c.body : ''));
  return REQUIRED_MARKERS.filter(
    (marker) => !bodies.some((body) => hasStandaloneMarkerLine(body, marker))
  );
}

/**
 * AllGREENマーカー必須チェックのオーケストレーション。
 * requireOutcome（#5102）が真のとき、作業ゲート（REQUIRED_MARKERS）に加えて親Storyの成果レビューが
 * 成果GREENであることを要求する（未実施・未達・未確認・判断不能は fail）。既定は無効で従来判定を変えない。
 * @param {{headRef: string, repo: string, requireOutcome?: boolean, execFileSyncImpl?: Function}} params
 * @returns {{status: 'pass'|'fail'|'skipped', issueNumber?: number, reason?: string}}
 */
function checkAllGreen({ headRef, repo, requireOutcome = false, execFileSyncImpl = execFileSync }) {
  if (!isTargetBranch(headRef)) {
    return { status: 'skipped', reason: `head_ref "${headRef}" does not match feature/issue-*` };
  }

  const issueNumber = extractIssueNumber(headRef);
  if (issueNumber === null) {
    // feature/issue- プレフィックスにマッチするが番号が抽出できない（詐称ブランチ）。
    // スキップではなくハード失敗にする。
    return { status: 'fail', reason: `cannot extract issue number from head_ref "${headRef}"` };
  }

  let comments;
  try {
    comments = fetchIssueComments({ issueNumber, repo, execFileSyncImpl });
  } catch (e) {
    // gh呼び出し失敗（イシューが見つからない・API不調等）はfail-closed。サイレントに通過させない。
    return { status: 'fail', issueNumber, reason: `failed-to-fetch-issue-#${issueNumber}: ${e.message}` };
  }

  const missing = findMissingMarkers(comments);
  if (missing.length > 0) {
    return { status: 'fail', issueNumber, reason: `missing-markers: ${missing.join(', ')}` };
  }

  if (requireOutcome) {
    const outcome = checkOutcomeGate(comments);
    if (outcome.status === 'fail') {
      return { status: 'fail', issueNumber, reason: `outcome-not-green: ${outcome.reason}` };
    }
  }

  return { status: 'pass', issueNumber };
}

module.exports = {
  REQUIRED_MARKERS,
  isTargetBranch,
  extractIssueNumber,
  fetchIssueComments,
  hasStandaloneMarkerLine,
  findMissingMarkers,
  checkAllGreen,
};
