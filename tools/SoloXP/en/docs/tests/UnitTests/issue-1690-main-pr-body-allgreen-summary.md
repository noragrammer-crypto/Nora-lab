# issue-1690-main-pr-body-allgreen-summary unit tests

## Test target

- Step 3-e-9 (main-bound PR issuance procedure) of the `xp_Director` specification (runbook, SKILL.md, and rationale concatenated by `readDirectorSpec`)
  - `SoloXP/skills/xp_Director/SKILL.md`
  - `dotfiles/.claude/skills/xp_Director/SKILL.md`
- The `### 6. AllGREEN チェック` section of `SoloXP/WORKFLOW.md`

Verifies that the body of a main-bound PR includes a mandatory section summarizing the results of each gate: acceptance tests, Reviewer, SecurityReviewer, doc check, spec_update,
and sub-task PR merge confirmation (Issue #1690).
The step number was moved down from the old 8 to 9 because Issue Markdown finalize was inserted as step 8 in #3485.
Turning the 7 gates themselves into a checklist was already implemented in #2736/#2927/#3027 (regression-protected by `issue-2736-workflow-allgreen-gates`),
so this test covers only the "adding a summary section to the PR body" part.

Step 9 is extracted with a regular expression from `9. 受け入れテスト GREEN` up to just before `→ 受け入れテスト（E2E）失敗時`.

## Test file

`SoloXP/tests/unit/issue-1690-main-pr-body-allgreen-summary.unit.test.js`

## Test case list

### xp_Director step 9 (run with `describe.each` on the 2 copies, soloxp / dotfiles)

| Test case | Type | Content |
|---|---|---|
| The main-bound PR issuance procedure (step 9) can be extracted | Normal | The extraction result is not null |
| A mandatory section summarizing the AllGREEN check results in the PR body is stated explicitly | Normal | Mention of `## AllGREEN チェック結果` |
| The summary section mentions the Story-level acceptance test result | Normal | `Story-level` … `受け入れテスト` |
| The summary section mentions the xp_Reviewer result | Normal | `xp_Reviewer` |
| The summary section mentions the xp_SecurityReviewer result | Normal | `xp_SecurityReviewer` |
| The summary section mentions the xp_Auditor doc result | Normal | `xp_Auditor doc` |
| The summary section mentions the xp_RunE2ETests (gate 5) result (#3035 Codex review finding) | Normal | `xp_RunE2ETests` |
| The summary section mentions the completion check of the spec_update task | Normal | `spec_update` |
| The summary section mentions the merge confirmation of all sub-task PRs | Normal | `マージ確認` |

### SoloXP/WORKFLOW.md

| Test case | Type | Content |
|---|---|---|
| The AllGREEN section can be extracted | Normal | The `### 6. AllGREEN チェック` section can be extracted |
| It states that the main-bound PR body includes a summary section of the AllGREEN check results | Normal | Mention of `AllGREEN チェック結果` |

## Coverage summary

- xp_Director step 9: 9 cases × 2 copies = 18
- WORKFLOW.md: 2
- Total: 20
