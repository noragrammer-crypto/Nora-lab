# issue-6065-classify-worklog-issue-archives unit test

## Test target

- `SoloXP/scripts/classify-worklog-issue-archives.sh` (run after generating Issue Markdown in a temporary directory)
- `xp_worklog` SKILL.md (`dotfiles/.claude/skills/xp_worklog/SKILL.md`, `SoloXP/skills/xp_worklog/SKILL.md`)
- `daily-tasks` SKILL.md (`dotfiles/.claude/skills/daily-tasks/SKILL.md`, `workflow/skills/daily-tasks/SKILL.md`)

Verifies the bug fix for the weekly worklog generation failure (2026-11-01) (Issue #6065). The no-argument `xp_worklog` was
re-fetching from GitHub every week the comments of issues closed within the target period, and with the MCP fallback in ClaudeCode Web this
reached about 1M tokens for 158 issues and was aborted. Closed issues are deterministically classified into "MD exists, closed (no re-fetch needed)", "MD exists, open (finalization needed)",
and "no MD", and re-fetching is narrowed down to the finalization targets only.

## Test file

`SoloXP/tests/unit/issue-6065-classify-worklog-issue-archives.unit.test.js`

## Test case list

### classify-worklog-issue-archives.sh

Each test creates a temporary directory in `beforeEach` and runs the script with `bash`, passing `--root <tmp>` (deleted in `afterEach`).
The output is TSV of `issue番号<TAB>分類<TAB>パス` (issue number, classification, path).

| Test case | Type | Content |
|---|---|---|
| The script file exists and is executable | Normal | File existence and execute bit |
| Outputs closed / open / missing as TSV of issue number, classification, and path | Normal | `100`→closed + path, `101`→open + path, `102`→missing + empty |
| Also accepts issue numbers from standard input (whitespace- or newline-separated) | Normal | stdin `200\n201 #202\n` → 200 closed / 201 missing / 202 missing (numbers with `#` are also accepted) |
| Treats state case-insensitively and also targets the lowercase extension .md | Boundary value | `CLOSED` (`.md`)→closed, `OPEN`→open |
| Decides by front matter only, without being misled by a `state: closed` line in the body | Abnormal | Front matter is open and the body has `---\nstate: closed\n---` → open |
| Does not do partial matching of issue numbers (treating issue-1000.MD as #100, etc.) | Abnormal | `100` when only `issue-1000.MD` exists → missing |
| When MDs for the same issue exist in multiple Epics, closed takes precedence | Boundary value | EpicA=open, EpicB=closed → closed and the EpicB path |
| Does not target anything other than directly under an Epic (public copies such as Nora-lab/tools/X/docs/issues) | Abnormal | Only `Nora-lab/tools/X/docs/issues/issue-600.MD` → missing |
| With --summary, outputs per-classification counts to standard error (the format described in SKILL.md) | Normal | stderr is `closed=1 open=1 missing=1` |

### xp_worklog SKILL.md (`test.each` over the 2 copies: dotfiles / soloxp)

| Test case | Type | Content |
|---|---|---|
| `<copy>`: explicitly states that issue2md is not re-run for MDs with state: closed | Normal | Contains `` `state: closed` のイシューは`` … `` `xp_issue2md` を再実行しない`` (issues with `state: closed` … do not re-run `xp_issue2md`) and `SoloXP/scripts/classify-worklog-issue-archives.sh` |
| `<copy>`: in the no-argument case, missing is not fetched and is listed as "no MD" | Normal | Contains the table rows `` `missing`（MDなし） \| 取得しない`` (`missing` (no MD) \| do not fetch) and `` `open`（MDあり・`state: open`） \| `xp_issue2md` で最終化`` (`open` (MD exists, `state: open`) \| finalize with `xp_issue2md`) |

### daily-tasks SKILL.md (`test.each` over the 2 copies: dotfiles / workflow)

| Test case | Type | Content |
|---|---|---|
| `<copy>`: Sunday task 0 (finalize) comes before task 1 (weekly worklog) | Normal | After `#### 日曜日（DOW=7）の場合` (Sunday (DOW=7) case), `**タスク 0: Issue Markdown finalize の前倒し実行` (task 0: early run of Issue Markdown finalize) comes before `**タスク 1: 週次レポート生成**` (task 1: weekly report generation) |
| `<copy>`: the 5.5. main body is explicitly SKIP on Sunday (no double execution) | Normal | `SKIP（日曜タスク0で実行済み）` (SKIP (already run in Sunday task 0)) between `### 5.5. Issue Markdown finalize` and `### 6. 実行サマリーの出力` (6. output of execution summary) |

## Coverage summary

- classify-worklog-issue-archives.sh: 9 cases
- xp_worklog SKILL.md: 2 cases × 2 copies = 4 cases
- daily-tasks SKILL.md: 2 cases × 2 copies = 4 cases
- Total: 17 cases
