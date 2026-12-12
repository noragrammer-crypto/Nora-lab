# Unit Test: issue-4231 xp-review-workflow-issue-filing

Target file: `SoloXP/tests/unit/issue-4231-xp-review-workflow-issue-filing.unit.test.js`
Verification target: `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`, `SoloXP/skills/xp_review_workflow/SKILL.md`

## Background

Changes the ending flow of `xp_review_workflow` (parent: #3770) from "end with a report only" to "actually file an improvement issue
on GitHub" (#4231). Since SKILL.md is an instruction document for the LLM and a single document with no inter-module
integration, the acceptance conditions are covered by unit tests that assert the presence or absence of required wording
with regular expressions, following existing similar patterns (#1642, #2060, etc.).

## Test case

For each copy of `dotfiles/` and `SoloXP/` (`describe.each`):

1. A pre-filing duplicate check step is defined (`既存のオープンイシューに同一・類似の改善提案が無いか確認` + `search_issues`)
2. An improvement-issue filing step is defined (`改善Issueを1件だけ起票` + `[改善勧告]` + `` ラベル: `bug` ``)
3. It is explicitly stated that no new issue is filed if a duplicate is found
4. The constraint that at most 1 improvement issue is filed per run is maintained
5. It is explicitly stated that implementation is not started after the issue is filed
6. The old constraint "このスキルはファイルを変更しない。報告のみで終了する" has been revised to match the new flow (confirms that this wording does not exist)
7. The existing constraint "Noraの方針・判断とコンフリクトする改善は起票しない" is maintained

## Execution result (before implementation, RED)

FAIL 14 / PASS 0 (RED as expected = not implemented)

## Execution result (after implementation, GREEN)

Added steps 6–8 (duplicate check, improvement-issue filing, retrospective result report) to `SoloXP/skills/xp_review_workflow/SKILL.md` (canonical source),
and revised `## 制約` and `## 注意事項` to match the new flow. After syncing the same content to `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`,
the result was PASS 14 / FAIL 0 (GREEN). No regressions across all of `SoloXP/tests/unit` (43 suites, 341 tests).
