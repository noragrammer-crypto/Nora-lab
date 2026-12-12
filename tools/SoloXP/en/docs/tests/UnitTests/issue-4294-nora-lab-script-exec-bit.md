# issue-4294-nora-lab-script-exec-bit unit test

## Test target

- `Nora-lab/tools/SoloXP/Ja/scripts/*.sh`
- `Nora-lab/tools/SoloXP/en/scripts/*.sh`

(File execute permissions and executability)

Verifies that the execute permissions of the en version `Nora-lab/tools/SoloXP/en/scripts/*.sh` match those of the Japanese version (Ja)
(Issue #4294. Follow-up to PR #3659 Codex P1). Because the en version of xp_issueArchiveFinalize has a step that directly executes
`find-stale-issue-archives.sh <EpicName>`, it fails with status 126 (Permission denied) if the mode is 100644.

## Test file

`SoloXP/tests/unit/issue-4294-nora-lab-script-exec-bit.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| Shell scripts exist in the Ja version | Normal | The list of `.sh` files in Ja/scripts includes `find-stale-issue-archives.sh` |
| `<name>`: the execute bit of the en version matches the Ja version | Normal | With `test.each`, for each `.sh` in Ja/scripts, the `X_OK` result of the en version matches that of the Ja version (if the en version does not exist, treated as skipped and returns) |
| The en version of find-stale-issue-archives.sh can be executed directly | Normal | Executes it directly with `execFileSync`, passing a temporary directory as the argument, and obtains string output |

The items expanded by `test.each` depend on the `.sh` files in Ja/scripts at test run time
(at the time of writing this document, 2 files: `find-stale-issue-archives.sh` and `publish-nora-lab.sh`).

## Coverage summary

- Script existence check: 1 case
- Execute bit match: one per `.sh` file in Ja/scripts (2 at time of writing)
- Direct execution: 1 case
- Total: 4 cases (at time of writing)
