# Unit Test: issue-5039 remove-superseded-lowercase-archive

Target file: `SoloXP/tests/unit/issue-5039-remove-superseded-lowercase-archive.unit.test.js`
Verified: `SoloXP/scripts/remove-superseded-lowercase-archive.sh`

## Background

A review finding on PR #4750 (#3768). Prevents regression of the problem where regenerating a lowercase `.md` creates an uppercase `.MD`, the lowercase source file remains,
and it is detected again next time.

## Test cases

| Case | Expected |
|---|---|
| The script exists and is executable | Has the execute bit |
| Uppercase `.MD` present + lowercase `.md` present | Deletes the lowercase one. `find-stale-issue-archives.sh` returns empty |
| No uppercase `.MD` | Does not delete the lowercase one |
| Other issue numbers (`issue-46` and `issue-468`) | No mistaken deletion by prefix match |
| No `docs/issues` | exit 0 |
| Missing arguments | Non-zero exit |
| `.md` and `.MD` are the same file (equivalent to a case-insensitive FS) | Does not delete |
