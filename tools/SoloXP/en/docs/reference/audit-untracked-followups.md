# audit-untracked-followups.js

## Overview

A lightweight audit gate (#3917) that mechanically performs a first-pass screening of whether homework explicitly stated in the PR body, work logs, or Auditor results, such as
"スコープ外" (out of scope), "未実装" (not implemented), "未対応" (not addressed), "将来対応" (future work), "別タスク" (separate task),
"後続" (follow-up), "TODO", "FIXME", etc., is linked to a follow-up Issue (a `#<number>` reference) or an Owner waiver (an explicit
expression such as an owner decision accompanied by a reason).

Called from the doc mode of `xp_Auditor` (`SoloXP/skills/xp_Auditor/SKILL.md` step 2.6).
A GREEN judgment for the case where "the explicitly stated homework remains in the parent Story's unmet checklist" requires cross-checking against GitHub-side information (the parent Story body),
so it is outside this script's responsibility; xp_Auditor cross-checks items judged RED against the parent Story's
completion criteria and makes the final judgment.

In the past, PR #3915 stated "star collection itself is out of scope for this task" but lacked a link to a follow-up Issue,
and the recovery Issue #3916 had to be filed again manually. This script performs the
first-pass screening to prevent a recurrence.

So that the same gate works on English work logs and PR bodies, English target phrases (`out of scope`, `not implemented`,
`not handled`/`not supported`/`not addressed`, `future work`, `separate task`, `follow-up`) are also detected, word-bounded and
case-insensitive (matching the phrases listed in step 2.6 of the English `xp_Auditor` in the public package; Codex review finding on Nora-lab PR #26).

## Usage example

```bash
node SoloXP/scripts/audit-untracked-followups.js <file> <selfIssueNumber>
cat pr-and-comments.md | node SoloXP/scripts/audit-untracked-followups.js - <selfIssueNumber>
AUDIT_SELF_ISSUE=3917 node SoloXP/scripts/audit-untracked-followups.js <file>
```

Pass as the audit target text not the PR body alone but **the PR body concatenated with all comments on the target issue (including work logs and Auditor results)**
(the PR body alone would miss homework recorded only in Implementer/Auditor comments.
#4254 Codex review finding).

## Parameters

| Argument | Required | Description |
|---|---|---|
| `$1` (file) | Optional | File path of the audit target text (PR body + all issue comments concatenated). If `-` or omitted, reads standard input |
| `$2` (selfIssueNumber) | Recommended | The number of the audited issue itself. Optional, but if omitted, a self-reference (`#<own number>`) may be misjudged as a link to a follow-up Issue. Can also be specified with the `AUDIT_SELF_ISSUE` environment variable (`$2` takes precedence) |

## Judgment logic

Only lines containing target expressions (Japanese `KEYWORDS` or English `EN_KEYWORD_RES`) are extracted (general statements are not picked up from the whole body), and each line is
judged in the following order of priority:

| Condition | Judgment |
|---|---|
| The line contains a `#<number>` reference different from `selfIssueNumber` (any `#<number>` if `selfIssueNumber` is not specified) | GREEN (`linked_issue`) |
| The line contains a waiver marker (`オーナー判断` / `Owner waiver` / `Owner decision` / `意図的に非対応` / `intentionally not handled`, etc.) **and** a word indicating a reason (`理由` / `により` / `のため` / `reason` / `because` / `due to` / `since`) | GREEN (`waiver`) |
| Neither | RED (`untracked`) |

A marker alone is not sufficient for a waiver; it must be accompanied by a word indicating a reason (with a marker alone, something like "TODO: オーナー
判断で未対応" with no reason stated would become GREEN. #4254 Codex review finding).

If there is even one RED, the overall verdict is RED (`Follow-up required`).

## Return value/output

- Standard output: If 0 detections, outputs that fact (verdict=GREEN); if 1 or more, outputs the per-line judgment results
  (`[GREEN|RED] L<line number> (<reason>): <matching line>`) and the overall verdict
- Exit code: `0` = no detections or all GREEN / `1` = RED items present (Follow-up required)

## Module API (for testing)

`require('SoloXP/scripts/audit-untracked-followups')` exports the following:

- `KEYWORDS`: array of Japanese target expressions
- `EN_KEYWORD_RES`: array of regular expressions for English target expressions
- `lineHasKeyword(line)`: determines whether a line contains a Japanese or English target expression
- `findKeywordLines(text)`: extracts only the lines containing target expressions
- `hasExternalIssueRef(line, selfIssueNumber)`: determines whether the line contains a `#<number>` reference different from `selfIssueNumber`
- `hasRecordedWaiverReason(line)`: determines whether a waiver marker + reason word are on the same line
- `classifyLine(line, options)`: judges one line into `{ verdict, reason }` (`options.selfIssueNumber` can be specified)
- `auditText(text, options)`: audits the whole body and returns `{ findings, redFindings, verdict }` (`options.selfIssueNumber` can be specified)

## Dependencies

- No external command dependencies (Node.js standard library `fs` only)
- No dependency on GitHub API/`gh` CLI (the audit target text is passed via a file or standard input)
