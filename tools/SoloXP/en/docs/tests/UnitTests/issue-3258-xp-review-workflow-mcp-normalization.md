# issue-3258-xp-review-workflow-mcp-normalization unit tests

## Test target

- `SoloXP/skills/xp_review_workflow/SKILL.md` (source of truth; static verification of its content)
- `dotfiles/.claude/skills/xp_review_workflow/SKILL.md` (mirror; byte-identical to the source of truth)

Verifies that xp_review_workflow normalizes results fetched from GitHub MCP (snake_case field names, string labels)
into the gh CLI format (camelCase, `{'name': ...}`) before the unchanged filter (`in_range`) reads them (Issue #3258).

## Test file

`SoloXP/tests/unit/issue-3258-xp-review-workflow-mcp-normalization.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| MCP results are normalized before the unchanged filter reads them | Normal | Verifies all of the following |

What is verified (assertions within one test):

- There is a mention of `fields` … `省略`
- The normalization code contains `'createdAt': it.get('created_at', it.get('createdAt'))`
- It likewise contains the snake_case → camelCase conversion for `updatedAt` / `closedAt` / `mergedAt`
- It contains code that converts labels to the `{'name': l}` form
- The definition of `def normalize(items):` comes before `def in_range(item):`
- The dotfiles mirror matches the source of truth byte for byte

## Coverage summary

- MCP result normalization and mirror match: 1
- Total: 1
