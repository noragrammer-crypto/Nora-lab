# Unit Test: issue-3917 audit-untracked-followups

Target file: `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`
Verification target: `SoloXP/scripts/audit-untracked-followups.js`

## Background

PR #3915 stated in its PR body that "star collection itself is out of scope for this task," but it received `[Auditor GREEN]` and was merged
without a link to a follow-up issue, creating the risk that the input to the KPI efficiency formula (star count) would remain 0
for a long time. The owner manually filed recovery issue #3916 to recover it, but the same kind of tracking gap for "out of scope / not implemented / future work"
can recur (#3917).

## Test case

1. All 8 target expressions listed in the completion conditions (`スコープ外`/`未実装`/`未対応`/`将来対応`/`別タスク`/`後続`/`TODO`/`FIXME`) are
   included in `KEYWORDS`
2. A body that contains no target expression yields 0 detections and GREEN
3. A line containing a target expression is GREEN if it has a `#<number>` reference (`linked_issue`)
4. A line containing a target expression is GREEN if it has a waiver expression (owner decision) (`waiver`)
5. A target expression line with neither an issue reference nor a waiver expression is RED (`untracked`)
6. TODO / FIXME are also detected as keywords
7. `findKeywordLines` extracts only lines containing target expressions and does not react to general statements in the body as a whole (confirms suppression of false positives)
8. Regression sample (text modeled on #3915→#3916): RED while the follow-up issue is not linked (Follow-up required)
9. Regression sample: homework whose line explicitly states an existing task number (#3907) is treated as GREEN
10. Regression sample: becomes GREEN once a follow-up issue reference is added to the body after #3916 is filed
11. Self-reference exclusion: a line with only a `#<number>` matching `selfIssueNumber` is RED (a self-reference is not considered a follow-up issue)
12. Self-reference exclusion: when `selfIssueNumber` is not specified, a self-reference is GREEN as before (backward compatibility)
13. Self-reference exclusion: GREEN if the same line has a `#<number>` different from `selfIssueNumber` (an actual follow-up issue reference)
14. `hasExternalIssueRef`: false with only a self-reference, true if there is an external reference
15. Waiver reason required: a waiver marker alone (no reason word) is RED
16. Waiver reason required: GREEN with a waiver marker + a reason word (`により`)
17. `hasRecordedWaiverReason`: false with only the marker or only the reason, true with both

## Execution result

- Before implementation (RED phase): since `SoloXP/scripts/audit-untracked-followups.js` was not yet implemented,
  the suite itself failed with `Cannot find module` (RED as expected)
- After the initial implementation: PASS 10 / FAIL 0 (GREEN)
- After applying the Codex review findings (PR #4254; the two findings on self-reference exclusion and required waiver reason): PASS 17 / FAIL 0 (GREEN)
- Regression check against existing suites: both `npx jest --testPathPattern="tests/unit"` (44 suites)
  and `npx jest --testPathPattern="tests/functional"` (8 suites) PASS

## Response to Codex review findings (PR #4254)

1. **P1: Self-references are misjudged as follow-up issues** — Added a `selfIssueNumber`
   option to `classifyLine`/`auditText` so that a `#<number>` reference to the target issue's own number is not
   considered a link to a follow-up issue (`hasExternalIssueRef`)
2. **P1: Only the PR body is audited; work logs and Auditor results are not** — Revised the procedure in `xp_Auditor` SKILL.md/spec
   to concatenate the PR body and all comments of the target issue and pass them in (the script itself only takes text input
   and needs no change; the fix is on the calling-procedure side)
3. **P2: GREEN even with only a waiver marker and no recorded reason** — Added `hasRecordedWaiverReason` so that,
   in addition to a waiver marker (`オーナー判断`, etc.), a reason word (`理由`/`により`/`のため`) must be on the same line

## English phrase detection (Codex review finding on Nora-lab PR #26)

The English `xp_Auditor` §2.6 in the public package lists "out of scope", "not implemented", "follow-up" and similar phrases as
targets, but the script only matched Japanese words, so homework in English work logs went undetected.
`EN_KEYWORD_RES` (word-bounded, case-insensitive) was added, along with English waiver markers (Owner decision,
intentionally not handled) and reason words (because, due to, reason, since).

1. A line with an English homework phrase and neither a follow-up Issue nor a waiver is RED
2. A line with an English homework phrase and a reference to another Issue is GREEN
3. An English waiver is GREEN with a reason word (because and so on) and RED without one
4. Parts of words (such as scoped) do not match

## Additional information

Since this script is called from step 2.6 of doc mode in `SoloXP/skills/xp_Auditor/SKILL.md`,
E2E (integration check of the `xp_Auditor` workflow itself) is indirectly covered by the existing `xp_Auditor`-related E2E/Functional suites.
For this script on its own, the first-pass screening behavior of the judgment logic is verified directly with unit tests.
