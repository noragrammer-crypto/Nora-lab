---
model: sonnet
---

# XP Doc Spec Skill

## Command

### `xp_doc_spec <epic_name> <issue_number>`

Generate and update functional specifications.
**Story card = difference (delta), spec = integral (integral)**

---

## Processing flow

### 1. Decide the target directory

Determine the spec directory in the following order of priority:

| Priority | spec directory |
|-------|------|
| 1 (preferred) | if `api/<EpicName>/docs/spec/` exists |
| 2 (Fallback) | `<EpicName>/docs/spec/` (HolyAutomater has a monorepo configuration where `api/` is dedicated to Vercel Function entry points, so most epics are here) |

The "spec directory" in the following steps refers to the directory determined here.

### 2. Understand the current functional area map

Read `README.md` in the spec directory.

### 3. Read all issue text + comments

- Get the entire history of GitHub issue contents and comments (`gh` or MCP)
- Specification changes are often buried in comments, so check all of them.

### 4. Identify differences with existing specs

- Read all MDs under spec directory (target **every `*.md` in the directory**, not only the files listed in the index)
- Identify specifications that will be added or changed in this issue
- **Cross-search (required, #4249)**: `grep -rn` the issue number, changed function/file names, skill names, and key keywords across the entire spec directory
  (and other spec directories of the same epic as needed), and **check whether the other spec files that hit also need updating**.
  For changes where one task spans multiple skills or multiple specs (change of responsibility scope, added steps, etc.), reflect them not only in the spec closest to the code you directly touched
  but also in other specs that reference the same fact (do not rely on the implementer's memory or attentiveness)
- **Detect unindexed files (required, #4249)**: Run `node workflow/scripts/check-spec-index.js <spec directory>` and
  check that there is no `*.md` missing from the `README.md` index. If any, add it to the index in step 6
  (files outside the index slip through this index-driven flow and silently go stale)
- If multiple spec files contain duplicate descriptions of the same feature, either reduce one of them to a summary (stating that the other is authoritative for details) or merge them

### 5. Integrate the difference

- If it is an existing area, update the corresponding MD
- If it is a new area, create a new file
- If one file is likely to exceed 200 to 500 lines, divide it appropriately.

### 6. Update index

Update the index of `README.md` in the spec directory. After updating, confirm that `node workflow/scripts/check-spec-index.js <spec directory>`
exits 0 (no unindexed files).

### 7. Synchronize the status of related issues table

Get the actual issue status (open/closed) for each issue number listed in the "Related Issues" table of `README.md` and update the status column of the table.

- Get the current status with `gh issue view <番号> --json state`. If `gh` cannot be used (ClaudeCodeWeb etc.)
  Fallback to `mcp__github__issue_read` (method: `get`) (established in `xp_issue2md`〈#3204〉)
  pattern. #3217)
- Correct rows where the table status column is out of sync with the actual status (such as `open` even though it has been closed)
- Essential steps to prevent READMEs from being left stale

---

## Output

- `README.md` (updated) in spec directory
- `<領域>.md` (new or updated) in spec directory

---

## Notes

- Do not do the reverse direction of spec → stories (generating stories from spec, etc.)
- spec records the "current implementation". I will not write about future plans.
