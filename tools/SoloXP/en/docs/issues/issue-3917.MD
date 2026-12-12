---
issue: 3917
title: "[Task] Add a lightweight gate that audits untracked out-of-scope items in PR work logs"
state: closed
labels: [PriorityHigh]
author: noragrammer-crypto
created_at: 2026-09-18T01:31:12Z
epic: SoloXP
---

# #3917 [Task] Add a lightweight gate that audits untracked out-of-scope items in PR work logs

## Body

## Background

While PR #3915 correctly made the KPI efficiency formula the SSOT, the PR body explicitly stated that "star collection itself is out of scope for this task."

This is reasonable as a task split, but because no follow-up issue is created automatically, there is a risk that the input to the KPI formula stays at 0 for a long time as a result. This time #3916 was filed manually, but the same tracking gap for "out of scope / not implemented / future work" can recur.

## Purpose

Add a **lightweight audit gate** that confirms that unimplemented items explicitly stated in PRs and work logs are tracked as unmet items of the parent Story or as follow-up issues.

This does not add more quality or design re-review. It is an audit to avoid forgetting to move homework created by task splits out into issues.

## Audit targets

At least the following explicit expressions contained in the PR body, work logs, and Auditor results.

- `スコープ外`
- `未実装`
- `未対応`
- `将来対応`
- `別タスク`
- `後続`
- `TODO` / `FIXME` (limit the scope to suppress false positives)

## Judgment contract

| State | Judgment |
| --- | --- |
| The explicitly stated homework remains in the parent Story's unmet checklist | GREEN |
| The explicitly stated homework has a link to a follow-up issue or an existing issue | GREEN |
| It is intentionally not addressed, and the Owner's decision and reason are recorded | GREEN (waiver) |
| Homework was detected, but there is no tracking destination | RED / Follow-up required |

## Completion conditions

- [ ] Define a mechanism that extracts the target expressions from the PR body and work logs, or a standard checklist
- [ ] For each extracted item, be able to verify that it is linked to one of: the parent Story / a follow-up issue / an Owner waiver
- [ ] Untracked items are marked `Follow-up required` and the PR is not made GREEN
- [ ] Do not duplicate the existing responsibilities of xp_Auditor and xp_Reviewer, and leave the audit result in a short standard format
- [ ] Use #3915 → #3916 as a regression sample in tests or as an operational example
- [ ] To reduce false positives, limit the targets to "explicit homework related to this change," not just general statements in the body
- [ ] Operate so that even if the audit fails, it can be resolved immediately by filing a follow-up issue or by an Owner waiver

## Related

- Discovering PR: #3915
- Recovery issue: #3916
- Parent Story: #3703

## Non-goals

- Re-reviewing the design of every PR with an LLM
- Prohibiting "out of scope"
- Forcing every TODO to be implemented immediately

task_type: quality_gate

## Comment

### noragrammer-crypto — 2026-09-27T11:20:51Z

Start of work 2026-09-27T20:20:28+09:00
Session URL: https://claude.ai/code/session_018macLcBi1A6fFwvDaKWmWX
[ProjectStatus: InProgress]

## Observable change check ([Task] skip judgment)

Target: #3917
Observable behavior change: None
Reason: This task adds a lightweight audit gate (a check mechanism inside the Solo XP operational flow, such as xp_Auditor) that extracts explicit expressions such as "out of scope" contained in the PR body, work logs, and Auditor results, and verifies whether each is linked to a follow-up issue / an unmet item of the parent Story / an Owner waiver. It is a tool addition internal to the development workflow and has no effect at all on externally exposed APIs (under `/api/`), UI, or endpoint output, so it is judged as "None".

Bypass the Architect and process this issue itself as a single, ordinary implementation task.

---

### noragrammer-crypto — 2026-09-27T11:23:02Z

[Tester running]

## Test propositions (Unit)

Target: `SoloXP/scripts/audit-untracked-followups.js` (planned new file)

- [ ] KEYWORDS contains the 8 expressions listed in the completion conditions (スコープ外/未実装/未対応/将来対応/別タスク/後続/TODO/FIXME) (positive)
- [ ] A body that contains no target expression yields 0 detections and GREEN (positive)
- [ ] If a target expression line has a `#<number>` reference, it is GREEN (linked_issue) (positive)
- [ ] If a target expression line has a waiver expression (e.g. オーナー判断), it is GREEN (waiver) (positive)
- [ ] A target expression line with neither an issue reference nor a waiver expression is RED (untracked) (positive)
- [ ] TODO/FIXME are also detected as keywords (positive)
- [ ] findKeywordLines extracts only lines that contain target expressions and does not react to general statements across the whole body (negative = confirming no over-detection)
- [ ] Regression sample (#3915→#3916): RED while the follow-up issue is not yet linked (positive)
- [ ] Regression sample: homework whose line explicitly states an existing task number (#3907) is GREEN (positive)
- [ ] Regression sample: after #3916 is filed, appending the reference to the body makes it GREEN (positive)

## Test execution results

### Unit Test
Test file: `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`
Result: FAIL (RED phase, expected) — the suite itself fails with `Cannot find module` because `SoloXP/scripts/audit-untracked-followups.js` is not yet implemented. Re-run after implementation.

### Functional Test / E2E Test
Skipped: This task adds the judgment logic of a single script, so integration with other modules (Functional) and end-user scenarios (E2E) are out of scope (it is only the first-pass screening logic of a lightweight gate).

---

### noragrammer-crypto — 2026-09-27T11:23:08Z

[Implementer running]

---

### noragrammer-crypto — 2026-09-27T11:24:40Z

[Implementer completed]

## Implementation completed

Changed files:
- `SoloXP/scripts/audit-untracked-followups.js` (new): A CLI-and-module that extracts lines containing target expressions (スコープ外/未実装/未対応/将来対応/別タスク/後続/TODO/FIXME) from the PR body and work logs, and mechanically judges GREEN/RED (Follow-up required) based on whether there is a `#<number>` reference or a waiver expression (e.g. オーナー判断). exit code 0=GREEN, 1=RED
- `SoloXP/skills/xp_Auditor/SKILL.md`: Added "2.6. Audit of untracked out-of-scope items (lightweight gate, #3917)" to doc mode. Also added a check result template and an NG return template to xp_Director (`[Auditor doc NG: 未追跡スコープ外項目]`)
- `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js` (new): Unit tests for the judgment logic (using #3915→#3916 as a regression sample)

Design decisions:
- The GREEN judgment for the case "remains in the parent Story's unmet checklist" requires cross-checking against GitHub-side information (the parent Story body), so it is outside the script's responsibility and is specified as a procedure in xp_Auditor doc mode (the script does first-pass screening; the Auditor makes the final judgment)
- To suppress false positives, judgment is limited to units of "lines containing a target expression," and general statements are not picked up from the whole body

Test results:
- Unit tests (new): `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js` — 10 PASS
- Unit tests (all): 44 suites, 355 PASS (no regression in existing suites)
- Functional tests (all): 8 suites, 69 PASS (only existing expected warnings, no failures)
- E2E: Out of scope (this adds the judgment logic of a single script, so integration with other modules and end-user scenarios are out of scope)

---

### noragrammer-crypto — 2026-09-27T11:25:08Z

[Auditor test running]

## /xp_RunTestSuites results

Branch: claude/issue-processing-g5qbts

### Unit tests
- Result: PASS 355 / FAIL 0 (44 suites, including 10 in the new `issue-3917-audit-untracked-followups.unit.test.js`)

### Functional tests
- Preview URL: Not checked (this task adds an internal SoloXP tool with no endpoint changes under `/api/`, so the Vercel preview connectivity check was judged out of scope)
- Result: PASS 69 / FAIL 0 (8 suites. Only existing expected warning output <related to nora-lab publish>, no failures)

### Overall judgment
- ✅ GREEN: OK to push

---

[Auditor GREEN]
PASS: 355 (unit) + 69 (functional) / Test commands: `npx jest --testPathPattern="tests/unit"` / `npx jest --testPathPattern="tests/functional"` (under `SoloXP/`)

---

### noragrammer-crypto — 2026-09-27T11:25:14Z

[Documenter running]

---

### noragrammer-crypto — 2026-09-27T11:27:05Z

[Documenter completed]

## Document generation completed

Generated/updated files:
- `SoloXP/docs/issues/issue-3917.MD` (new): issue2md log
- `SoloXP/docs/spec/xp_auditor.md`: Added "Audit of untracked out-of-scope items (lightweight gate, #3917)" to the doc mode procedure. Also added the check result template and the NG return (`[Auditor doc NG: 未追跡スコープ外項目]`)
- `SoloXP/docs/reference/audit-untracked-followups.md` (new): Implementation reference (judgment logic, module API, usage examples)
- `SoloXP/docs/tests/UnitTests/issue-3917-audit-untracked-followups.md` (new): Unit test documentation

Functional/E2E: No new Functional/E2E tests were created in this task (there are only Unit tests for the judgment logic itself, and the integrated behavior of xp_Auditor itself is covered by the existing xp_Auditor-related suites), so no corresponding test documentation was generated.

---

### noragrammer-crypto — 2026-09-27T11:27:08Z

[Checking Auditor document]

---

### noragrammer-crypto — 2026-09-27T11:27:46Z

### Document check results
- spec/README.md: OK (no new spec added. The link to the existing `xp_auditor.md` is unchanged)
- spec/xp_auditor.md: OK ("Audit of untracked out-of-scope items" added to the doc mode procedure; the template and NG return are also consistent)
- reference/: OK (`audit-untracked-followups.md` is new. Describes the judgment logic, module API, and usage examples)
- issue2md log: OK (`SoloXP/docs/issues/issue-3917.MD` exists. Comments are up to date)
- diff scope consistency: OK (`git diff --stat origin/main` + list of new files: `SoloXP/scripts/audit-untracked-followups.js`, `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`, `SoloXP/docs/issues/issue-3917.MD`, `SoloXP/docs/reference/audit-untracked-followups.md`, `SoloXP/docs/tests/UnitTests/issue-3917-audit-untracked-followups.md` (new), `SoloXP/skills/xp_Auditor/SKILL.md`, `SoloXP/docs/spec/xp_auditor.md` (updated). All match the expected scope described in the issue = audit gate script + SKILL/spec integration + tests + issue2md/reference/UnitTests documentation, with no changes to unexpected directories and no mass deletions)
- Untracked out-of-scope items: OK (the changes in this PR themselves contain no untracked expressions such as "out of scope". Also confirmed as a self-application check)

[Auditor doc OK]
xp_Director issues a PR.

---

### noragrammer-crypto — 2026-09-27T11:28:35Z

[PR issued #4254]

Work completed 2026-09-27T20:27:50+09:00 / Duration: about 7 minutes
tokens: prompt=24103k completion=67k cache_read=23739k cache_creation=364k total=24170k
model: claude-sonnet-5

[ProjectStatus: Done]

---

### noragrammer-crypto — 2026-09-27T11:34:14Z

[PR #4254 Codex review addressed]

Received P1×2 and P2×1 findings from the ChatGPT Codex automatic review on PR #4254; fixed and pushed:
1. P1: A self-reference (`#<the audited issue's own number>`) was misjudged as a follow-up issue → excluded with the `selfIssueNumber` option
2. P1: Only the PR body was audited, not work logs or Auditor results → fixed the xp_Auditor procedure to concatenate "PR body + all issue comments"
3. P2: GREEN even with only a waiver marker and no stated reason → made it mandatory to include a reason word (理由/により/のため)

17 unit tests PASS (44 suites, 362 tests; no overall regression). Replied individually to each finding on the PR.

---
