# issue-6065-worklog-weekly unit tests

## Test target

`SoloXP/scripts/worklog-weekly.js` (exported functions are verified directly via `require`; the CLI is run with `node`)

- `parseIssueMd` / `tokenCell` / `renderIssueMd` / `renderReport` / `mergeMonthlyFile` / `epicFromLabels`
- CLI argument and environment variable checks
- Guidance from the `xp_worklog` SKILL.md (dotfiles / SoloXP)

Verifies the pure functions of the aggregation pipeline that completes `xp_worklog` without arguments (weekly iteration report) using local MD + REST
(Issue #6065). No network is used.

## Test file

`SoloXP/tests/unit/issue-6065-worklog-weekly.unit.test.js`

## Test case list

### parseIssueMd: work time

| Test case | Type | Content |
|---|---|---|
| An explicit `所要時間: N分` takes precedence over the start→completion difference | Normal system | Start 10:00, completion 12:00, `所要時間: 15分` → minutes=15, sessions=1 |
| Without an explicit required time, compute from the `作業開始:` → `作業完了:` difference | Normal system | With colons and `（JST）` notation, 10:00→10:42 → 42 |
| Reads `X時間Y分` and `約N分`, and sums multiple sessions | Normal system | `1時間5分` + `約10分` → 75, sessions=2 |
| Excludes the time between work suspended and work resumed | Normal system | Start 10:00, suspend 10:20, resume 11:20, completion 11:30 → 30 |
| Treats the old format without explicit JST as UTC, and aligns the difference even when mixed with explicit JST | Boundary value | `2026-10-25 01:00` (treated as UTC) → `2026-10-25 10:30 JST` → 30 |
| Without a work time comment, minutes is null (no record) | Abnormal system | minutes is null |
| Reads title and epic from front matter | Normal system | Restores a title containing escaped `\"`, epic=Fortuna |

### parseIssueMd / tokenCell: token consumption

| Test case | Type | Content |
|---|---|---|
| Sums tokens: across multiple sessions, and also picks up cache/cost | Normal system | `prompt=150k completion=15k cache_read=40k cache_creation=2k total=165k cost=$1.25` |
| If only some sessions have records, sums the recorded ones and appends `一部セッション未記録` (#2180) | Boundary value | `prompt=100k completion=10k total=110k（一部セッション未記録）` |
| If there is not a single tokens: line, `記録なし` | Abnormal system | `記録なし` |

### renderIssueMd: xp_issue2md format

| Test case | Type | Content |
|---|---|---|
| Outputs front matter, body, and comments (in ascending order of creation time) | Normal system | Each front matter field (including double-quote escaping of the title and `labels: [bug, task]`), comments in ascending order of creation time, and the title round-trips when re-parsed with `parseIssueMd` |
| Omits `## コメント` when there are no comments | Boundary value | Output does not contain `## コメント` |

### renderReport

Verifies a report generated from 4 items (30 minutes, 500 minutes, no time record, no MD) and the period `2026-10-24T15:00:00Z` to `2026-10-31T15:00:00Z`.

| Test case | Type | Content |
|---|---|---|
| The total includes only recorded items, and items over 480 minutes are flagged for review | Normal system | totalMin=530, `8h 50m（530分）`, `480分超は要確認: #2（500分）` |
| Shows the period in UTC and JST | Normal system | `期間: 2026-10-24 15:00 UTC 〜 2026-10-31 15:00 UTC（JST表記では2026-10-25 00:00 〜 2026-11-01 00:00）` |
| Lists "MD present but no record" and "no MD" separately | Normal system | #3 under `### 作業時間が記録されていない Issue（MDあり）`, #4 under `### MDなし（作業時間記録なし扱い・取得せず。#6065）` |
| Escapes \| in titles, and places misc last | Boundary value | `\| #1 \| a\\\|b \| 30分 \|`, the EpicA row comes before the misc row |

### mergeMonthlyFile

| Test case | Type | Content |
|---|---|---|
| A newly created file has a header and a summary | Normal system | `# EpicA — 2026年10月 作業記録`, `## サマリー`, rows for total work time and issue count |
| Replaces existing rows, appends new rows, and recalculates the summary | Normal system | Only one #10 row, with 25 minutes and an updated token column; #11 row is `記録なし \| MDなし`; total 25 minutes, issue count 2 (1 with tokens recorded) |

### epicFromLabels

| Test case | Type | Content |
|---|---|---|
| Strips the Japanese suffix from epic/<name> and matches it against directories; misc if none | Normal system / Abnormal system | `epic/DiscordAIbot拡張`→DiscordAIbot, string label `epic/Fort`→Fortuna, `bug`→misc, `epic/Unknown`→misc |

### CLI

| Test case | Type | Content |
|---|---|---|
| Is executable, and prints usage and fails without --from/--to | Abnormal system | Executable bit set, exit code 1, `usage: worklog-weekly.js --from` in stderr |
| Fails without going to the network if the token is not set | Abnormal system | Exit code 1 in an environment with only `PATH`, `GH_TOKEN (or GITHUB_TOKEN) is not set` in stderr |

### SKILL.md points to worklog-weekly.js (`test.each`)

| Test case | Type | Content |
|---|---|---|
| dotfiles/.claude/skills/xp_worklog/SKILL.md | Normal system | Mentions `node SoloXP/scripts/worklog-weekly.js --from` |
| SoloXP/skills/xp_worklog/SKILL.md | Normal system | Same as above |

## Regressions from the public package review (Codex review on Nora-lab PR #25)

| Test | Type | What it checks |
|---|---|---|
| Hand-written `XXm` / `Xh Ym` rows in a monthly file are counted in the summary total | Error case (regression prevention) | Rows in xp_worklog's monthly format (`45m`, `1h 30m`) are not dropped from the total |
| parseDurationCell format conversion | Normal case | Converts `N分`, `XXm`, `Xh Ym` and `Xh` to minutes; `記録なし` gives null |
| parseRepoFromUrl with dotted repo names | Error case (regression prevention) | Resolves `owner/my.app`, strips only a trailing `.git`, and returns null for non-GitHub URLs |

## Coverage Summary

- parseIssueMd (work time): 7 cases
- parseIssueMd / tokenCell (tokens): 3 cases
- renderIssueMd: 2 cases
- renderReport: 4 cases
- mergeMonthlyFile: 2 cases
- epicFromLabels: 1 case
- CLI: 2 cases
- SKILL.md guidance: 2 cases
- Regressions from the public package review: 3 cases
- Total: 26 cases
