#!/usr/bin/env node
'use strict';

/**
 * PR本文・作業ログ・Auditor結果に明記された「スコープ外」等の宿題が、後続Issue または
 * Owner waiver に紐付いているかを機械的に一次選別する軽量監査ゲート（Issue #3917）。
 *
 * 判定契約（#3917 本文の表に対応）:
 *   - 対象表現を含む行に、監査対象イシュー自身とは異なる `#<番号>` の参照がある → GREEN（linked_issue）
 *   - 対象表現を含む行に、理由を伴う waiver 表現（オーナー判断 等 + 理由）がある   → GREEN（waiver）
 *   - いずれも無い                                                               → RED（untracked = Follow-up required）
 *
 * 「明示された宿題が親Storyの未達チェックリストに残る」場合のGREEN判定は、親Story本文
 * （GitHub側の情報）との突き合わせを要するため本スクリプトの責務外。本スクリプトはPR本文・
 * 作業ログ・Auditor結果のテキストのみを対象とした一次選別を行い、RED判定した項目を
 * xp_Auditor doc モードが親Storyの完了条件と突き合わせて最終判定する。
 *
 * 誤検知抑制のため、判定は「対象表現を含む行」単位に限定する（本文全体からの一般論の
 * 拾い上げは行わない）。
 *
 * 監査対象イシュー番号（selfIssueNumber）を渡した場合、その番号自身への `#<番号>` 参照
 * （タスク自己参照・発見元PR等）は「後続Issueへのリンク」とみなさない。自己参照だけを
 * 理由にGREEN誤判定する事故を防ぐため（Codexレビュー指摘・PR #4254）。
 *
 * waiver判定は、waiverマーカー（オーナー判断 等）に加えて理由を示す語
 * （理由/により/のため）が同一行に存在することを要求する。マーカーのみでは
 * 理由未記載のままGREENになってしまうため（Codexレビュー指摘・PR #4254）。
 *
 * Usage:
 *   node SoloXP/scripts/audit-untracked-followups.js <file> [selfIssueNumber]
 *   cat pr-body.md | node SoloXP/scripts/audit-untracked-followups.js - [selfIssueNumber]
 *   AUDIT_SELF_ISSUE=3917 node SoloXP/scripts/audit-untracked-followups.js <file>
 *
 * Exit code: 0 = 検出なし or 全項目GREEN / 1 = RED項目あり（Follow-up required）
 */

const fs = require('fs');

const KEYWORDS = [
  'スコープ外',
  '未実装',
  '未対応',
  '将来対応',
  '別タスク',
  '後続',
  'TODO',
  'FIXME',
];

const ISSUE_REF_RE = /#(\d+)/g;
const WAIVER_MARKER_RE = /(オーナー判断|Owner\s*waiver|意図的に非対応)/i;
const WAIVER_REASON_HINT_RE = /(理由|により|のため)/;

/** 対象表現（KEYWORDS）を含む行のみを抽出する。 */
function findKeywordLines(text) {
  return text
    .split('\n')
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => KEYWORDS.some((kw) => line.includes(kw)));
}

/**
 * 行内の `#<番号>` 参照のうち、`selfIssueNumber` と異なる番号（＝実際の後続/既存Issue参照
 * とみなせるもの）が1件でもあるかを判定する。
 */
function hasExternalIssueRef(line, selfIssueNumber) {
  const matches = [...line.matchAll(ISSUE_REF_RE)];
  if (matches.length === 0) return false;
  if (selfIssueNumber === undefined || selfIssueNumber === null || selfIssueNumber === '') {
    return true;
  }
  const self = String(selfIssueNumber);
  return matches.some((m) => m[1] !== self);
}

/** waiverマーカーに加え、理由を示す語が同一行にあるかを判定する。 */
function hasRecordedWaiverReason(line) {
  return WAIVER_MARKER_RE.test(line) && WAIVER_REASON_HINT_RE.test(line);
}

/** 1行を GREEN（linked_issue / waiver） または RED（untracked） に判定する。 */
function classifyLine(line, options = {}) {
  const { selfIssueNumber } = options;
  if (hasExternalIssueRef(line, selfIssueNumber)) {
    return { verdict: 'GREEN', reason: 'linked_issue' };
  }
  if (hasRecordedWaiverReason(line)) {
    return { verdict: 'GREEN', reason: 'waiver' };
  }
  return { verdict: 'RED', reason: 'untracked' };
}

/** 本文全体を監査し、行ごとの判定結果と全体verdictを返す。 */
function auditText(text, options = {}) {
  const findings = findKeywordLines(text).map(({ line, index }) => ({
    lineNumber: index + 1,
    text: line.trim(),
    ...classifyLine(line, options),
  }));
  const redFindings = findings.filter((f) => f.verdict === 'RED');
  return {
    findings,
    redFindings,
    verdict: redFindings.length > 0 ? 'RED' : 'GREEN',
  };
}

function main() {
  const filePath = process.argv[2];
  const cliSelfIssue = process.argv[3];
  const selfIssueNumber = cliSelfIssue || process.env.AUDIT_SELF_ISSUE || undefined;
  const text =
    filePath && filePath !== '-' ? fs.readFileSync(filePath, 'utf-8') : fs.readFileSync(0, 'utf-8');
  const result = auditText(text, { selfIssueNumber });

  if (result.findings.length === 0) {
    console.log('[audit-untracked-followups] 検出0件（対象表現なし） verdict=GREEN');
    process.exit(0);
  }

  for (const f of result.findings) {
    console.log(`[${f.verdict}] L${f.lineNumber} (${f.reason}): ${f.text}`);
  }

  if (result.verdict === 'RED') {
    console.log(`\nFollow-up required: 未追跡の宿題が${result.redFindings.length}件あります。`);
    process.exit(1);
  }

  console.log('\n全項目が後続Issueまたはwaiverに紐付いています。 verdict=GREEN');
  process.exit(0);
}

module.exports = {
  KEYWORDS,
  findKeywordLines,
  hasExternalIssueRef,
  hasRecordedWaiverReason,
  classifyLine,
  auditText,
};

if (require.main === module) {
  main();
}
