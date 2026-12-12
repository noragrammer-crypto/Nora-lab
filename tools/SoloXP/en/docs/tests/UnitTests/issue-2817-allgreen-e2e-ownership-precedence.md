# issue-2817-allgreen-e2e-ownership-precedence unit test

## Test target

- The step 3-e AllGREEN flow section (from `e.【参考` up to just before the next `### ` / `## ` heading) of the `xp_Director` specification
  (the runbook, `SoloXP/skills/xp_Director/SKILL.md`, and rationale combined by `readDirectorSpec`)
- The `xp_RunE2ETests` item in the AllGREEN gate list of `SoloXP/WORKFLOW.md`

A bug reproduction test (Issue #2817; originally a Codex review comment on PR #2816) for the problem that step 5 of the AllGREEN flow (re-running `xp_RunE2ETests`; a raw PASS/FAIL
judgment with no concept of ownership) ignores the ownership judgment implemented in #2807/#2809 (`[Auditor GREEN]` for an existing RED owned by another story)
and can reproduce a mutual lock.

Codex review comments on PR #3399 are also verified.

- P1: Treat it as non-blocking only when it matches a RED whose ownership was already judged in step 1 (confirmed as owned by another story),
  and send a non-matching new FAIL back to a re-run of step 1 (xp_Auditor test)
- P2: Make the AllGREEN gate list in `SoloXP/WORKFLOW.md` use the same conditional, ownership-first wording

## Test file

`SoloXP/tests/unit/issue-2817-allgreen-e2e-ownership-precedence.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| The AllGREEN flow section can be extracted | Normal | The extraction result is not empty |
| The step 5 (xp_RunE2ETests) description has a note that it can return a raw FAIL because it has no ownership judgment | Normal | `所有権` (ownership) and `raw` or `生の` (raw) within 200 characters of `` `xp_RunE2ETests` `` |
| It is explicitly stated that AllGREEN is not denied solely on the grounds of a raw FAIL from step 5 alone | Normal | `raw FAIL` … `AllGREEN` … `否定しない` / `見送らない` (does not deny / does not hold back) |
| The execution condition of step 8 explicitly states that acceptance test GREEN refers to the ownership-judged result of step 1 | Normal | `手順1` (step 1) and `所有権判定済み` (ownership already judged) within 200 characters of `受け入れテスト GREEN` (acceptance test GREEN) |
| (P1) Step 5 explicitly states the condition that it is non-blocking only when it matches a RED whose ownership was already judged in step 1 | Normal | `一致する場合に限り` (only when it matches) within 400 characters of step 5 |
| (P1) Step 5 explicitly states that a new FAIL not matching the step 1 RED list is sent back to a re-run of step 1 | Abnormal handling | `一致しない新規` (non-matching new) and `xp_Auditor test` … `再実行` (re-run) within 600 characters of step 5 |
| (P1) Step 8 also explicitly states that the condition is not met for a new FAIL not matching the step 1 RED list | Abnormal handling | `一致しない新規` within 400 characters of `受け入れテスト GREEN` |
| (P2) The xp_RunE2ETests gate item in WORKFLOW.md can be extracted | Normal | 400 characters can be extracted from the numbered item "N. `xp_RunE2ETests`" |
| (P2) The xp_RunE2ETests gate item in WORKFLOW.md explicitly states that it is reference information with no ownership judgment | Normal | `所有権` within the item |
| (P2) The xp_RunE2ETests gate item in WORKFLOW.md explicitly states that a non-matching new FAIL means the condition is not met | Abnormal handling | `一致しない新規` within the item |

## Coverage summary

- AllGREEN flow basics: 4 cases
- Codex review comment P1: 3 cases
- Codex review comment P2 (WORKFLOW.md): 3 cases
- Total: 10 cases
