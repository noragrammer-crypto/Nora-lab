# remove-superseded-lowercase-archive.sh

## Overview

A deterministic script that, after `xp_issueArchiveFinalize` regenerates a lowercase `issue-<n>.md` snapshot with `xp_issue2md`,
deletes the lowercase original file that remains separately from the generated file (always uppercase `issue-<n>.MD`) (#5039).
If it is left in place, `find-stale-issue-archives.sh` keeps re-detecting the same issue as a candidate on every subsequent run.

## Usage example

```bash
SoloXP/scripts/remove-superseded-lowercase-archive.sh <EpicDir> <issue番号>
```

## Parameters

| Argument | Required | Description |
|---|---|---|
| `$1` (EpicDir) | Required | Epic directory. The presence or absence of a trailing slash does not affect the result |
| `$2` (issue number) | Required | Digits only. Anything other than digits exits with 2 |

## Return value/output

- Deletes the lowercase `.md` only when `<EpicDir>/docs/issues/issue-<n>.MD` exists and `issue-<n>.md` exists **as a separate file**
- Does not delete if the uppercase `.MD` does not exist (regeneration failed) (prevents data loss)
- Does not delete if both are the same file on a case-insensitive file system
- If there is no target or `docs/issues` does not exist, does nothing and exits 0. Standard output is always empty

## Dependencies

- External commands: `rm` (POSIX standard). No dependency on GitHub API or `gh` CLI
- Test: `SoloXP/tests/unit/issue-5039-remove-superseded-lowercase-archive.unit.test.js`
