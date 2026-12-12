# issue-911-allgreen-auditor-flow unit tests

## Test target

- `.claude/skills/xp_Director/SKILL.md` (combined with the runbook and rationale via `readDirectorSpec`)
- `.claude/skills/xp_Auditor/SKILL.md`

(Static verification of content)

Verifies that the post-AllGREEN flow was fixed to go through xp_Auditor's Story-level phase (Issue #911).

## Test file

`SoloXP/tests/unit/issue-911-allgreen-auditor-flow.unit.test.js`

## Test case list

### xp_Director's AllGREEN flow

| Test case | Type | Content |
|---|---|---|
| Delegation to xp_Auditor test after AllGREEN is described | Normal system | `xp_Auditor test` within 300 characters of `AllGREEN` |
| The AllGREEN flow does not call xp_RunE2ETests directly | Abnormal system (regression prevention) | No `xp_RunE2ETests` within 600 characters of the first `AllGREEN` |
| There is a statement that after AllGREEN it delegates to xp_Auditor and stops | Normal system | `xp_Auditor` within 500 characters of `AllGREEN` |

### xp_Auditor's Story-level phase

| Test case | Type | Content |
|---|---|---|
| The Story-level Auditor phase is described | Normal system | `Story-level` / `ストーリーレベル` etc. (case-insensitive) |
| There is a statement that xp_RunE2ETests is run in the Story-level phase | Normal system | `xp_RunE2ETests` |
| There is a statement that xp_Reviewer is called in the Story-level phase | Normal system | `xp_Reviewer` |
| PR issuance is described in the Story-level phase | Normal system | One of `PR 発行` / `PR 作成` / `PR create` / `gh pr create` |

beforeAll also checks that both SKILL.md files exist.

## Coverage Summary

- xp_Director AllGREEN flow: 3 cases
- xp_Auditor Story-level phase: 4 cases
- Total: 7 cases
