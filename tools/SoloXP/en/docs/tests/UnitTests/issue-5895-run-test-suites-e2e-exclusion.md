# issue-5895-run-test-suites-e2e-exclusion unit test

## Test target

- `SoloXP/skills/xp_RunTestSuites/SKILL.md`
- `dotfiles/.claude/skills/xp_RunTestSuites/SKILL.md`

(Static validation of content)

Validates that xp_RunTestSuites limits the search targets of the regression check to Unit/Functional and leaves E2E execution to xp_RunE2ETests
(Issue #5895. Codex review finding on PR #5424. Resolves the contradiction with the statement "E2E is out of scope").

## Test file

`SoloXP/tests/unit/issue-5895-run-test-suites-e2e-exclusion.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| Does not list tests under tests/e2e as execution targets in the regression check examples | Abnormal case (regression prevention) | The `tests/e2e/*.test` pattern does not exist |
| States that search targets are limited to Unit / Functional and that E2E is left to xp_RunE2ETests | Normal case | Mentions of `E2E` and `xp_RunE2ETests`, and `除外` / `対象外` / `委ね` on the same line as `E2E` |
| The dotfiles skill copy has the same content | Normal case | The dotfiles SKILL.md matches the SoloXP one exactly |

## Coverage Summary

- Statement of E2E exclusion and copy match: 3 cases
- Total: 3 cases
