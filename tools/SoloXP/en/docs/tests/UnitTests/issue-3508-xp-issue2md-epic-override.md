# issue-3508-xp-issue2md-epic-override Unit Tests

## Test target

- `SoloXP/skills/xp_issue2md/SKILL.md`
- `SoloXP/skills/xp_issueArchiveFinalize/SKILL.md`

(Static verification of content)

Verifies the response to the Codex review finding (P2) on PR #3508 (the PR to main for parent Story #2971).
When `xp_issueArchiveFinalize` calls `xp_issue2md <issue_number>` with the argument omitted while regenerating a candidate,
label-based epic determination (`epic/<EpicName>` label → directory matching) kicks in, and in cases where the actual storage location of the candidate file and
the label disagree (e.g. `Cowork/docs/issues/issue-596.MD` has the `epic/kakuyomu-post` label but
the `kakuyomu-post/` directory does not exist), stray writes or a halt of unattended execution occur.
The caller explicitly passes the already-identified `<EpicName>` so that label-based redetermination is skipped.

## Test file

`SoloXP/tests/unit/issue-3508-xp-issue2md-epic-override.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| States that the xp_issue2md command definition accepts the optional argument [EpicName] | Normal | Mention of `/xp_issue2md <issue_number> [EpicName]` |
| States that xp_issue2md skips label-based determination when EpicName is given explicitly | Normal | `行わず` within 60 characters of `明示的に渡された場合は` |
| States that xp_issueArchiveFinalize calls xp_issue2md with EpicName | Normal | Mention of `xp_issue2md <issue_number> <EpicName>` |
| Mentions the label-mismatch risk in xp_issueArchiveFinalize when EpicName is omitted | Normal | Mention of `ラベル` … `食い違` |

beforeAll also confirms that both SKILL.md files exist.

## Coverage summary

- Explicit epic specification option: 4
- Total: 4
