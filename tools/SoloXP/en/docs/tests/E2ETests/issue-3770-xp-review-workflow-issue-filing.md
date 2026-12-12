# issue-3770-xp-review-workflow-issue-filing E2E Tests

## User scenario overview

Change the ending flow of `xp_review_workflow` from "end with just a report" to "automatically file an improvement issue after a duplicate check"
(at most one issue filed, and no automatic implementation after filing). The tests adopt structure/contract validation of SKILL.md and the functional spec
(the same approach as issue-1688 and others), asserting the presence of required wording without `toContain`-matching the SKILL.md body text verbatim.

Related issues: #3770 / #4231 / #4232 / #4233

## Prerequisites

- `SoloXP/skills/xp_review_workflow/SKILL.md` must exist
- `dotfiles/.claude/skills/xp_review_workflow/SKILL.md` must exist (synced copy of the canonical file)
- `SoloXP/docs/spec/xp_review_workflow.md` must exist

## Given/When/Then step

### Acceptance condition 1: definition of the issue-filing step in xp_review_workflow/SKILL.md

| # | Given | When | Then |
|---|---|---|---|
| 1 | Load xp_review_workflow/SKILL.md | Search for `起票` (filing) and for the filing method (`gh issue create` / `issue_write`) | Both descriptions are found |
| 2 | Load xp_review_workflow/SKILL.md | Search for the description of the duplicate check before filing | Description found |
| 3 | Load xp_review_workflow/SKILL.md | Search for the description of the "at most one" (`最大1件`) constraint | Description found |
| 4 | Load xp_review_workflow/SKILL.md | Search for the statement that implementation is not started after filing | Description found |
| 5 | Load xp_review_workflow/SKILL.md | Search for the old constraint wording "このスキルはファイルを変更しない。報告のみで終了する" | The wording does not remain verbatim |
| 6 | Load xp_review_workflow/SKILL.md | Search for the statement that code files and SKILL.md are not edited | Description found (filing an issue is the only exception) |

### Acceptance condition 2: canonical → dotfiles/.claude/skills/ sync consistency

| # | Given | When | Then |
|---|---|---|---|
| 7 | Check the canonical `SoloXP/skills/xp_review_workflow/SKILL.md` | Attempt to read the file | The file exists |
| 8 | Check the dotfiles version `dotfiles/.claude/skills/xp_review_workflow/SKILL.md` | Attempt to read the file | The file exists |
| 9 | Load the canonical and dotfiles versions | Compare the contents | They match exactly |

### Acceptance condition 3: consistency of the functional spec

| # | Given | When | Then |
|---|---|---|---|
| 10 | Check that docs/spec/xp_review_workflow.md exists | Attempt to read the file | The file exists |
| 11 | Load docs/spec/xp_review_workflow.md | Search for the `起票` (filing) description | Description found |
| 12 | Load docs/spec/xp_review_workflow.md | Search for the old constraint wording "このスキルはファイルを変更しない。報告のみで終了する" | The wording does not remain verbatim |
