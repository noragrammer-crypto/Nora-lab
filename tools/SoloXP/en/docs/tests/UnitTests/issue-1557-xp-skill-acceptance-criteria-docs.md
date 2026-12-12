# issue-1557-xp-skill-acceptance-criteria-docs unit test

## Test target

SKILL.md of the XP skills (static validation of content; both copies in `dotfiles/.claude/skills` and `SoloXP/skills`)

- `xp_plan/SKILL.md`
- `xp_Architect/SKILL.md`
- `xp_Director/SKILL.md` (`readDirectorSpec` combines the runbook, SKILL.md, and rationale, and additionally reads `xp_Architect/SKILL.md` together with them, because #4498 moved the observable change check to xp_Architect step 0-1)

Validates the acceptance criteria (Issue #1557) that corrected the XP skills' task decomposition to be centered on user stories.

- xp_plan: making verifies (acceptance criteria mapping) mandatory
- xp_Architect: type determination using observable behavior change as the primary criterion, and explicit determination of whether E2E/spec is needed when going straight to a Task
- xp_Director: the observable change check gate when skipping [Task], and making spec_update completion a precondition for AllGREEN

## Test file

`SoloXP/tests/unit/issue-1557-xp-skill-acceptance-criteria-docs.unit.test.js`

## Test case list

Each describe runs against two locations, `dotfiles` / `SoloXP`, via `describe.each`.

| Target | Test case | Type | Content |
|---|---|---|---|
| xp_plan | Acceptance criteria mapping (verifies) is listed as a mandatory item in the task decomposition perspective | Normal case | Mentions of `verifies`, `受け入れ条件`, and `必須` |
| xp_plan | States that tasks not tied to an acceptance criterion are explicitly marked verifies: none (reason) | Normal case | Mention of `verifies: none` |
| xp_Architect | The primary criterion of type determination is observable behavior change (presence of acceptance criteria) | Normal case | `観測可能` within 50 characters of `第一基準` |
| xp_Architect | States that even for a Task issue, whether E2E/spec is needed is always explicitly determined and recorded | Normal case | `E2E/spec 要否判定（必須）` within 200 characters of `Task`, and `判定理由をイシューにコメントとして記録する` |
| xp_Director | States that the observable change check (lightweight gate) is passed when skipping [Task] | Normal case | `観測可能変更チェック` within 100 characters of `[Task]` |
| xp_Director | Completion of the spec_update task is specified as a precondition for AllGREEN | Normal case | `spec_update` → `完了確認` → `AllGREEN前提条件` mentioned in close proximity |

## Coverage Summary

- 6 cases × 2 locations: 12 cases
- Total: 12 cases
