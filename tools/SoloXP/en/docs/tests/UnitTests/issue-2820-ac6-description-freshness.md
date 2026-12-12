# issue-2820-ac6-description-freshness unit tests

## Test target

`SoloXP/tests/e2e/issue-2168-soloxp-canonicalization-nora-lab-pipeline.test.js` (static verification of the source text)

Verifies the fix for a bug (Issue #2820) in which acceptance condition 6 (AC6) of the issue-2168 E2E test remained with a describe name and it.skip description
that assumed `git subtree push`, which was abolished in #2761 (2026-08-06).
Continuous Private→Public sync has been redesigned around `make -C SoloXP publish-nora-lab` (snapshot/diff commit based on the public HEAD),
and the AC6 text must follow suit.

If only the comment at the top of the file were excluded from the scope, a recurrence of abolished wording left there could not be detected
(Codex review finding, PR #3401), so the entire file is the verification target.

## Test file

`SoloXP/tests/unit/issue-2820-ac6-description-freshness.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| The AC6 section exists | Normal system | `受け入れ条件 6` exists in the source |
| The entire file (including the AC6-numbered description in the top comment) does not mention the abolished git subtree push | Abnormal system (regression prevention) | `git subtree push` does not exist |
| The entire file mentions the current continuous sync method (make -C SoloXP publish-nora-lab) | Normal system | `publish-nora-lab` exists |

## Coverage Summary

- AC6 description freshness verification: 3 cases
- Total: 3 cases
