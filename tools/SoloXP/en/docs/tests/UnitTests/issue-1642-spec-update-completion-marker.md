# issue-1642-spec-update-completion-marker unit tests

## Test target

The `xp_Director` specification (text concatenating `docs/director-runbook.md`, SKILL.md, and `docs/director-rationale.md` via `readDirectorSpec`)

- `dotfiles/.claude/skills/xp_Director/SKILL.md`
- `SoloXP/skills/xp_Director/SKILL.md`

Verifies the fix for an inconsistency where the AllGREEN gate's spec_update completion check required `[Auditor GREEN]`,
which spec_update tasks never actually output (Issue #1642). A spec_update task passes only xp_doc_spec → xp_Auditor doc
and outputs `[Auditor doc OK]` as its completion marker.

## Test file

`SoloXP/tests/unit/issue-1642-spec-update-completion-marker.unit.test.js`

## Test case list

The following 3 cases are run with `describe.each` on each of the 2 copies, dotfiles / soloxp (6 in total).

| Test case | Type | Content |
|---|---|---|
| The spec_update task completion check section exists | Normal | Mention of `spec_update タスクの完了確認` |
| The condition for judging AllGREEN as not met looks at whether [Auditor doc OK] is present (not [Auditor GREEN]) | Normal / Abnormal (regression prevention) | 「該当タスクが存在し、コメントに `[Auditor doc OK]` がない場合」 is present, and the `[Auditor GREEN]` version of the wording is absent |
| The condition for proceeding looks at [Auditor doc OK] being done (not [Auditor GREEN]) | Normal / Abnormal (regression prevention) | 「該当タスクが存在しない、または `[Auditor doc OK]` 済みの場合のみ次へ進む」 is present, and the `[Auditor GREEN]` version of the wording is absent |

## Coverage summary

- 3 cases × 2 copies: 6
- Total: 6
