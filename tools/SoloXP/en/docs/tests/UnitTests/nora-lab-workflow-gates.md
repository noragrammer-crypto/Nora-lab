# Unit Test: nora-lab-workflow-gates

Target file: `SoloXP/tests/unit/nora-lab-workflow-gates.unit.test.js`
Under test: `SoloXP/publish-workflow-files.txt` and `SoloXP/Makefile` (`sync-nora-lab`)

## Background

SoloXP's skills run required gates such as `node workflow/scripts/check-task-gates.js` from the repository root, but in the
canonical repo these live outside `SoloXP/` (in `workflow/`) and were not in the public package (Nora-lab `tools/SoloXP`).
Users who installed only SoloXP could not run the required gates, so implementation runs could not finish
(Codex review findings on Nora-lab PR #25/#26). `sync-nora-lab` now bundles the listed files under `workflow/`,
and this test checks that the list is complete.

## Test cases

| Test | Type | What it checks |
|---|---|---|
| Listed files exist in the canonical repo | Normal case | Typos in the list or files deleted in the canonical repo are caught |
| Every `workflow/scripts` and `workflow/lib` file referenced by the skills and manuals is listed | Error case (regression prevention) | Collects references from the Markdown of the published `SoloXP/`, `ProcessIssue` and `ProcessCodexIssue` and catches anything not bundled (`docs/spec`, `docs/tests` and `docs/issues` are canonical-side records and are skipped) |
| Relative `require`s resolve within the list, and the only external dependencies are Node built-ins | Error case (regression prevention) | Bundled scripts do not hit `MODULE_NOT_FOUND` at the destination |
| `sync-nora-lab` bundles this list and does not publish the list file itself | Normal case | `WORKFLOW_FILES_LIST` and `EXCLUDE` in the Makefile |

## Coverage Summary

- Completeness of the list and closure of dependencies: 3 cases
- Makefile settings: 1 case
- Total: 4 cases
