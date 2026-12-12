# xp_review_workflow functional specifications

## Overview

xp_review_workflow is a skill responsible for reviewing workflows and detecting deviations.
Analyze comment patterns in issue logs and identify differences from expected workflow achievement conditions.
Create only one improvement proposal and, if there is no duplicate, file it as an improvement Issue (#3770).
**Only files a GitHub Issue. Does not edit code files, SKILL.md, etc., and does not start implementation after filing the Issue.**

## Command

### `/xp_review_workflow`

Looking back at the XP skills workflow,
“If this part had been written like this, it would have worked better.”
Identify and report **just one** location.

---

## Constraints

- Do not file improvements that conflict with Nora's policies or judgments.
- Just "Improving the writing style to make it easier for Claude to work"
- **Only one point**. Do not list multiple
- At most one improvement Issue is filed per run
- Do not file duplicate Issues
- Do not start implementation after filing the Issue

---

## Workflow expected achievement conditions (normal completion conditions)

Comment patterns indicating successful completion of each skill (expected achievement conditions):

| Skills | Expected achievement conditions |
|---|---|
| xp_Architect | `[Architect完了]` or sub-issue publication comment |
| xp_Tester | `[Tester完了]` |
| xp_Implementer | `[Implementer完了]` |
| xp_Auditor (test) | `[Auditor GREEN]` |
| xp_Auditor (doc) | `[PR発行済み #\d+]` |
| xp_Documenter | `[Documenter完了]` |

---

## Deviation detection logic

Identify deviant issues using the following patterns:

- Issues without `[Implementer実行中]` after `[Tester完了]`
- Issues without `[Auditor GREEN]` after `[Implementer完了]`
- Issues where the same phase is repeated three or more times (remand loop)
- Issues with `[PR発行済み]` recorded without `[Auditor GREEN]`

If there is no relevant XP log at all, or not a single deviation is detected, do not fabricate an improvement proposal
that is not based on facts. Skip cause-SKILL identification and Issue filing entirely, report the review result as "no deviation logs",
and finish (no Issue is filed).

---

## Identify the cause SKILL

If a deviation is found, identify which SKILL.md is the cause (identifying the cause SKILL).

1. Identify the deviation phase (after which skill comment the problem occurred)
2. Read the SKILL.md of the skill in charge
3. Look for vague instructions, missing assumptions, and contradictory statements.

---

## Report format

```
## ワークフロー振り返り

### 課題箇所
<スキル名>の「<セクション名>」

### 現状の書き方の問題
<具体的に何が起きたか / どう誤解されたか>

### 改善案（一言）
<どう書き直せばよいか>

### 根拠となったイシュー
- #<番号> <タイトル>（<理由>）
```

---

## Duplicate check before filing / filing the improvement Issue (#3770)

After creating the report format, do the following before actually filing the improvement Issue:

1. **Duplicate check**: Check with `search_issues` (`label:bug` + keywords from the improvement proposal) whether an
   existing open issue already contains the same or a similar improvement proposal (following `xp_Auditor`'s duplicate-check pattern).
2. **Filing**: If no duplicate is found, file exactly one improvement Issue with the title `[改善勧告] <summary of the point>` and the label `bug`
   (the body is the report-format content copied as is). Follow the filing format already established in
   `xp_Reviewer`/`xp_SecurityReviewer`.
3. **If a duplicate exists**: Do not file a new one; state "no Issue filed because of a duplicate" in the final report (no follow-up
   comment on the existing issue is needed).

Constraints: At most one improvement Issue is filed per run. Do not start implementation after filing the Issue.

---

## GitHub access method/MCP fallback

Issue/PR log acquisition (`gh issue list` / `gh pr list`) is not possible in environments where `gh` cannot be used (such as ClaudeCodeWeb).
`mcp__github__list_issues` / `mcp__github__list_pull_requests` (Page to get up to 200 results)
(pattern established in `xp_issue2md`〈#3204〉. #3217).

Filing the improvement Issue (`gh issue create`) falls back to `mcp__github__issue_write` (owner, repo,
method: `create`, title, body, labels: [`bug`]) when `gh` is unavailable. The duplicate check (`gh issue list --search`) falls back to
`mcp__github__search_issues` (query: `repo:<owner>/<repo> is:issue is:open label:bug <keywords>`).

---

## Notes

- Points are fact-based. Do not include guesses that are not recorded in the issue log.
- The improvement proposal is a modification of the "writing style" of the skill definition (do not propose implementation changes or policy changes)
- Only files a GitHub Issue. Does not edit code files, SKILL.md, etc., and does not start implementation after filing the Issue
