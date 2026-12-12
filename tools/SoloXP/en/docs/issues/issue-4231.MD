---
issue: 4231
title: "[Task] Change the end flow of xp_review_workflow to automatically file an improvement Issue"
state: closed
labels: [task, epic/SoloXP, PriorityHigh]
author: noragrammer-crypto
created_at: 2026-09-27T03:26:37Z
epic: SoloXP
---

# #4231 [Task] Change the end flow of xp_review_workflow to automatically file an improvement Issue

## Body

## Overview

Change the end flow of `SoloXP/skills/xp_review_workflow/SKILL.md` from "end with a report only" to
"actually file an improvement Issue on GitHub".

### Changes

1. After step 5 "Report", add the following:
   - Check whether an existing open issue already has the same or a similar improvement proposal (search with `search_issues` using `label:bug` +
     keywords from the improvement proposal. Follow the duplicate-check pattern already established in `xp_Auditor` <section 6>)
   - If there is no duplicate, file exactly one improvement Issue
     - Title: `[改善勧告] <指摘の概要>`
     - Label: `bug`
     - Body: copy the contents of "### 一番乖離したログ", "### あるべきワークフローとの乖離内容", "### 原因SKILL",
       and "### 改善案（一言）" as is
     - Follow the filing format already established in `xp_Reviewer`/`xp_SecurityReviewer` (`gh issue create` /
       `mcp__github__issue_write` fallback)
   - If a duplicate is found: do not file a new one, and state so explicitly in the final report (no additional comment on the existing issue is needed.
     Because improvement proposals differ in content each time, adding a duplicate-detection comment like `xp_Auditor` does is out of scope for this task)
   - End by including the filed Issue number (or "not filed due to duplicate") in the final report
2. Revise "This skill does not modify files. It ends with a report only" in `## 注意事項` to a statement to the effect of
   "Only files GitHub Issues; does not edit code files, SKILL.md, etc. Does not start implementation after filing an Issue"
3. State the following explicitly in `## 制約`:
   - At most one improvement Issue is filed per run
   - Duplicate Issues are not filed
   - Implementation is not started after filing an Issue
   - Improvements that conflict with Nora's policies and decisions are not filed (keep the existing constraint)

## Test policy

Following the existing established pattern (`SoloXP/tests/unit/issue-1642-spec-update-completion-marker.unit.test.js` etc.),
add a unit test that asserts with regular expressions that the required wording above (Issue filing step, duplicate check, at most one, no starting implementation)
exists in both `SoloXP/skills/xp_review_workflow/SKILL.md` and `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`.

## Estimate

1pt — SKILL.md edit + unit test addition

## Dependencies
None (can start immediately)

## Parent story
#3770

## Parent branch
feature/issue-3770

## Comment

### noragrammer-crypto — 2026-09-27T03:29:02Z

Start of work 2026-09-27T12:28:56+09:00
Session URL: https://claude.ai/code/session_01KaHpjjXhTaWEGMiciU1JvP
[ProjectStatus: InProgress]

---

### noragrammer-crypto — 2026-09-27T03:30:09Z

[Tester running]

## Test execution results

### Unit Test
Test file: `SoloXP/tests/unit/issue-4231-xp-review-workflow-issue-filing.unit.test.js`
Result: RED 14 cases (all fail because not yet implemented, for both `SoloXP/skills/xp_review_workflow/SKILL.md` and the sync target `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`. Expected to turn GREEN after implementation)

Proposition check:
- [ ] A duplicate-check step before filing is defined (not implemented)
- [ ] An improvement Issue filing step is defined (not implemented)
- [ ] It is explicitly stated that no new Issue is filed when a duplicate is found (not implemented)
- [ ] The constraint of at most one improvement Issue filed per run is maintained (not implemented)
- [ ] It is explicitly stated that implementation is not started after filing an Issue (not implemented)
- [ ] The old "end with a report only" constraint has been revised (not implemented)
- [ ] The constraint not to file improvements that conflict with Nora's policies and decisions is maintained (not implemented)

### Functional Test
Skipped: the target is SKILL.md (an instruction document for the LLM), and this is a text change to a single file with no inter-module interaction, so,
as with existing similar tasks (issue-1642 etc.), the acceptance conditions are covered by Unit Tests (text assertions) only.

### E2E Test
Skipped: out of scope because this is a task issue, not a story issue.

[Tester completed]

---

### noragrammer-crypto — 2026-09-27T03:30:18Z

[Implementer running]

---

### noragrammer-crypto — 2026-09-27T03:31:38Z

## Implementation completed

Changed files:
- `SoloXP/skills/xp_review_workflow/SKILL.md` (canonical): added "6. Duplicate check before filing", "7. File exactly one improvement Issue", and "8. Report the retrospective results and end" to the end flow. Explicitly stated at most one, no duplicates, and no starting implementation in `## 制約`. Revised "This skill does not modify files. It ends with a report only" in `## 注意事項` to match the new flow.
- `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`: synced to the same content as the canonical file (it is also synced automatically by the pre-push hook, but was synced in advance for local testing)
- `SoloXP/tests/unit/issue-4231-xp-review-workflow-issue-filing.unit.test.js`: newly added (regular-expression assertions against both SKILL.md copies)

Test results:
- Unit tests (new): PASS 14 / FAIL 0
- Unit tests (full regression check): PASS 341 / FAIL 0 (all of `SoloXP/tests/unit`, 43 existing suites)
- Functional tests: skipped (SKILL.md is a single document with no inter-module interaction, so out of scope)

---

### noragrammer-crypto — 2026-09-27T03:32:05Z

[Auditor test running]

## /xp_RunTestSuites Results

Branch: task/issue-4231-review-workflow-issue-filing

### Unit tests
- Result: PASS 341 / FAIL 0 (all 43 suites in `SoloXP/tests/unit`, including the 14 newly added)

### Functional tests
- Skipped: out of scope because this task is only a text change to SKILL.md (a document with no inter-module interaction) (as reported by the Tester)

### Overall judgment
- ✅ GREEN

[Auditor GREEN]
PASS: 341 / Test command: `npx jest tests/unit --no-coverage`

---

### noragrammer-crypto — 2026-09-27T03:32:14Z

[Documenter running]

---

### noragrammer-crypto — 2026-09-27T03:35:07Z

## Document generation completed

Generated/updated files:
- `SoloXP/docs/issues/issue-4231.MD`: newly generated (`xp_issue2md`)
- `SoloXP/docs/spec/xp_review_workflow.md`: updated the overview, constraints, "duplicate check before filing / improvement Issue filing" section, MCP fallback, and notes to match the new flow
- `SoloXP/docs/tests/UnitTests/issue-4231-xp-review-workflow-issue-filing.md`: newly generated (documentation for the new unit test)

Skipped:
- `xp_doc_reference`: no target code (classes/functions). Out of scope because the SKILL.md change is documentation only
- `xp_doc_FunctionTests`: out of scope because this task did not add Functional tests
- `xp_doc_E2ETests`: out of scope because this task is not an E2E test creation task

[Documenter completed]

---

### noragrammer-crypto — 2026-09-27T03:35:47Z

[Checking Auditor document]

### Document check results
- spec/README.md: OK (the index entry for xp_review_workflow.md remains consistent as is. No related-issues table)
- spec/xp_review_workflow.md: OK (overview, constraints, duplicate check before filing / filing procedure, MCP fallback, and notes updated to the new flow)
- reference/: OK (no target code, out of scope)
- issue2md log: OK (`SoloXP/docs/issues/issue-4231.MD` generated. It had initially been generated before the [Documenter completed] comment was reflected and had gone stale, so it was re-fetched and appended to match the 7 comments on GitHub)
- diff scope consistency: OK (`git diff --stat origin/feature/issue-3770`: 3 files changed (+138/-7 lines) + 3 new files (1 test, 2 documents). Matches the expected scope described in the issue = canonical SKILL.md + synced copy + spec document + unit test; no deviation)

[Auditor doc OK]
xp_Director will issue the PR.

---

### noragrammer-crypto — 2026-09-27T03:36:43Z

[PR issued #4234]
Issued PR #4234 with `--base feature/issue-3770` (not issued to main).

Work completed 2026-09-27T12:36:37+09:00 / Required time: 8 minutes
tokens: prompt=72299k completion=109k cache_read=71647k cache_creation=651k total=72408k
model: claude-sonnet-5

[ProjectStatus: Done]

---
