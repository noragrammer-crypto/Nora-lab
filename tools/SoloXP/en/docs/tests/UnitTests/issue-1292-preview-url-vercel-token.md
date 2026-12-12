# issue-1292-preview-url-vercel-token Unit Tests

## Test target

SKILL.md of `xp_RunTestSuites` / `xp_RunE2ETests` (static verification of content; both the dotfiles and SoloXP copies)

- `dotfiles/.claude/skills/xp_RunTestSuites/SKILL.md`
- `SoloXP/skills/xp_RunTestSuites/SKILL.md`
- `dotfiles/.claude/skills/xp_RunE2ETests/SKILL.md`
- `SoloXP/skills/xp_RunE2ETests/SKILL.md`

Verifies that preview URL construction on ClaudeCode Web branches was changed from manually assembling a branch-name slug
to resolution based on the Vercel API using `VERCEL_TOKEN` (Issue #1292).

## Test file

`SoloXP/tests/unit/issue-1292-preview-url-vercel-token.unit.test.js`

## Test case list

`describe.each` runs the following 3 cases for each of the 4 SKILL.md files above (12 in total).

| Test case | Type | Content |
|---|---|---|
| The logic that manually assembles from the branch-name slug (BRANCH_SLUG) does not remain | Abnormal (regression prevention) | The pattern `BRANCH_SLUG=$(echo $BRANCH \| sed` does not exist |
| Preview URL resolution via the Vercel API using VERCEL_TOKEN is described | Normal | Mention of `VERCEL_TOKEN`, `api.vercel.com/v6/deployments`, and `githubCommitRef` |
| The BASE_URL / localhost fallback when VERCEL_TOKEN is unavailable is described | Normal | Mention of `BASE_URL` and `localhost:3000` |

## Coverage summary

- 3 cases × 4 files: 12
- Total: 12
