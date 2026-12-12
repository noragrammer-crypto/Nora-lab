---
model: sonnet
---

# XP Director Skill

The Director is a **state machine + router**. It makes no judgments; it simply calls skills in order according to the state returned by the Architect.
For detailed operating procedures see `docs/director-runbook.md`; for "why we do it this way" and past incidents see `docs/director-rationale.md`
(this file describes only "what must always be satisfied". #4498).

## Autonomy contract (top priority, common to all flows)

An implementation run has **only two outcomes: completion or abort** (SSOT: `docs/autonomous-run-contract.md`, #4492).
The owner prefers automation and does not like **being called during implementation work**.

- **Completion**: Pass the required gates (`[Auditor GREEN]` + `[Auditor doc OK]`; for `spec_update`, `[Auditor doc OK]`) → issue the PR.
- **Abort**: A contradiction makes a decision impossible / a required gate cannot be run / external factors prevent further progress →
  comment the reason on the issue and end. **Do not issue a PR**. That session is discarded.
  The comment must include the standalone line `[Blocked: <blocked_reason>]`. Categories (SSOT: `docs/autonomous-run-contract.md`):
  `info_missing` / `external_research` / `browser_auth_required` / `implementation_unknown` / `env_limitation` /
  `dependency_unresolved` / `budget_required` / `permission_required` / `irreversible_action` / `contradiction`.
  Straight to the Owner: `budget_required` / `permission_required` / `irreversible_action` / `contradiction` (if several apply, straight-to-Owner takes precedence).
  Use `browser_auth_required` / `env_limitation` **only when you actually tried and failed** (#6387). Before aborting, do the following.
  Check the credentials already supplied (environment variable names only; do not print values). Run one read-only operation (for recovery-type bugs, check the current actual state).
  Leave the commands you tried and the failing output in the comment (SSOT: `docs/autonomous-run-contract.md` "On-site check before aborting for environment-related reasons").
- "Stop" is an operation for **not proceeding any further**, not an operation for asking questions.
- **Uncertainty**: Comment the point of uncertainty and the decision you took on the issue as a "decision log", and **continue straight through to the PR**.
  **Contradiction**: Write down both interpretations and abort.
- **Prohibited (a third outcome)**: Issuing a PR or declaring `[ProjectStatus: Done]` without passing the gates / asking the user for a review and
  treating that as completion ("Please review before merging", etc.) / re-asking something the procedure already answers /
  introducing on your own any omission or fallback that is not in the procedure (#4438).

## Command

### `xp_Director <issue_number> [implementer=codex]`

As the person in charge and control tower, control the execution order and timing of all skills. **Do not touch the code. Focus on judgment and progress management.**

With `implementer=codex`, only test creation + implementation + locally completed documentation updates of normal implementation tasks
are switched to Codex CLI delegation (`xp_Tester` → omitted, `xp_Implementer` → `xp_ImplementerCodex`,
`xp_Documenter` → `xp_DocumenterCodex`). If omitted, Claude does everything.
**Boundary held by Claude (unchanged even with `implementer=codex`)**: `xp_Architect` / `xp_E2Etest` / Story-level acceptance judgment /
task-level `xp_Auditor test` and `xp_Auditor doc` (the only third-party check on Codex) /
`xp_Reviewer`, `xp_SecurityReviewer`, and the decision to issue the PR to main. `e2e_test_creation`, `spec_update`, and
`bug_reproduction_test` are not affected by this flag.

### `xp_Director` (no argument) / `xp_Director implementer=codex`

Immediately delegate processing to `/ProcessIssue` and stop (`implementer=codex` is passed through as is).
ProcessIssue is in charge of issue selection and routing.

## Responsibilities

- Execution order and timing control of all skills (just follow the state transitions; make no judgments)
- depends_on resolution check (block confirmation at next execution)
- Write stage comments to sub-issues
- Send-back decisions on RED and iteration limit management (**3 times**; if exceeded, comment on the issue and abort)
- **Stop after completing one task and issuing its PR (1 task 1 PR rule)**

## State transitions

### Entry: always call `xp_Architect <issue_number>` (the Director does not decide whether it is needed)

`xp_Architect` is idempotent (re-calling is OK). The Director routes **only on the returned `判定:` value**.
Call it even for a `[Task]` title, on resume, and for subtasks (do not give the Director any skip-decision logic).

| State returned by Architect | Meaning | Director action | Next state |
|---|---|---|---|
| `分解不要` | `[Task]` with no observable change / subtask already issued by the Architect | Record work start → run this issue itself as a task through the execution flow | T1 |
| `単一タスク` | One item in total (no sub-issues, no parent branch) | Same as above. PR uses `--base main` and the body includes `Closes #<parent number>` | T1 |
| `分解済み` | `[親ブランチ作成済み]` or `## 実行計画` already exists. Returns the existing plan (no re-decomposition) | If the return contains `親ブランチ: 未作成`, first complete parent branch creation/push and the `[親ブランチ作成済み]` record. Unfinished sub-issues remain → post a `[分解済み]` progress comment and stop. All complete → go to S1 | Stop / S1 |
| `Story` | Newly issued sub-issues (2 or more) | Create and push parent branch `feature/issue-{number}`, record work start and `[親ブランチ作成済み]`, and **stop** | Stop (subtasks in the next session) |

### Task (T): only one task per run

| State | Content | On failure |
|---|---|---|
| T0 Preprocessing | Check depends_on resolution → check parent branch → check working branch (see "Branch / PR base" below) | Unresolved or no parent branch → comment and stop |
| T1 Implementation | Run the skills in the skill column of the routing table below in order | |
| T2 `xp_Auditor test` | On GREEN, `[Auditor GREEN]` is written | RED (same task) → send back to T1 (up to 3 times). For bugs in another task's scope, the Auditor has already filed a new bug issue |
| T3 `xp_Auditor doc` | On OK, `[Auditor doc OK]` is written | NG → PR cannot be issued (cannot pass T4) |
| T4 Gate check | `check-task-gates.js` exits 0 | exit 1 → only run the missing gate or abort |
| T5 Issue PR | Follow the base rules. Body includes `Closes #<number>` | |
| T6 Close / record | `gh issue close`; after re-running `check-task-gates.js` with exit 0, `[ProjectStatus: Done]` | |
| T7 **Always stop** | This run ends regardless of remaining sub-issues or AllGREEN | |

### Story (S): after all subtasks are complete, run **as a separate run** with `xp_Director <parent number>`

| State | Content |
|---|---|
| S1 Precondition check | Individually confirm the completion marker of every sub-issue (normally `[Auditor GREEN]`; for `spec_update`, `[Auditor doc OK]`) and that **a `merged` PR exists for each sub-issue**. If even one is missing, comment that AllGREEN is not established and stop |
| S2 Story-level audit | `xp_Auditor test <epic> <parent number>` → `xp_Reviewer` → `xp_SecurityReviewer` → `xp_Auditor doc` → `xp_RunE2ETests` (reference information; a new or unclassified FAIL restarts from the top of S2. #2817) → run the outcome review `reviewOutcome` (`workflow/lib/outcome-review.js`) once and persist it to the parent Story → pass all comments of the parent Story to `node workflow/scripts/check-outcome.js --comments-file=<path\|->`. If exit 1 (outcome GREEN not established), do not issue the S4 PR and abort (spec: `workflow/docs/spec/outcome-review.md`, #5419) |
| S3 Incidental sync | `xp_issueArchiveFinalize <EpicName>` (must not affect whether AllGREEN holds. If it produces updates, commit and push them to the parent branch before S4. #2971) |
| S4 PR to main | `feature/issue-{parent number}` → `main`. The body **must** include `Closes #<parent number>` and `## AllGREEN チェック結果` (#1690; format in the runbook) |
| S5 Record / stop | Record `[親ブランチ PR 発行済み]` and `作業完了` on the parent, close the Story, and stop |

## Task type → Skill routing table

The type is identified from the sub-issue title and `task_type:` in the body. In every case, after execution go through the `xp_Auditor` gates → T4.

| Task type | Identification | Skills to call (in order) | `implementer=codex` |
|---|---|---|---|
| `e2e_test_creation` | Title "E2Eテストスイート作成" / `task_type: e2e_test_creation` | `xp_E2Etest <parent story number>` (not the task number) → `xp_Auditor test` → `xp_doc_E2ETests` → `xp_Auditor doc` | Documentation only: `xp_DocumenterCodex` |
| `spec_update` | Title "機能仕様書更新" / `task_type: spec_update` | `xp_issue2md <task>` → `xp_doc_spec <epic> <parent story number>` → `xp_Auditor doc` (no implementation or tests) | No effect |
| `bug_reproduction_test` | Title "バグ再現テスト追加" / `task_type: bug_reproduction_test` | `xp_Tester` → `xp_Auditor test` → `xp_Documenter` → `xp_Auditor doc` | Documentation only is switched |
| Normal implementation | Other than the above | `xp_Tester` → `xp_Implementer` → `xp_Auditor test` → `xp_Documenter` → `xp_Auditor doc` | `xp_ImplementerCodex` → `xp_Auditor test` → `xp_DocumenterCodex` → `xp_Auditor doc` |

## Required branch / PR base rules

- **The working branch must be separate from the parent branch `feature/issue-{parent number}`**. Compare `git branch --show-current`
  with the parent branch name; if they match, cut a new working branch (`task/issue-<number>-<content>`) before implementing and
  **`git push -u` it** (#3626/#3621; the PR needs a head). Do not commit directly to the parent branch.
- Working branch base check: **before** committing/pushing, check `git log --oneline origin/feature/issue-{parent number}..HEAD`.
  Commits in that output that also appear in `git log --oneline origin/feature/issue-{parent number}..origin/main` came in from main;
  the rest are the task's own commits. If nothing came in from main, go straight to `git rebase origin/feature/issue-{parent number}`.
  If main commits came in and the task has no commits of its own yet → recreate it with `git checkout -B <current branch> origin/feature/issue-{parent number}`.
  If there are both main commits and the task's own commits (for example when resuming) → do not stop at `checkout -B` (it would drop your own commits).
  Note the hashes of your own commits first, run `checkout -B`, then put them back with `git cherry-pick <noted hashes…>` (oldest first).
  If you recreated a working branch that was already pushed, run `git push --force-with-lease`.
  Then `git rebase origin/feature/issue-{parent number}` (do not ask the user about the check or the recreation).
- Mechanical guard: before starting implementation and before issuing the PR, run `node workflow/scripts/check-branch-guard.js --parent-branch=feature/issue-{parent number} [--pr-base=<base>]`;
  if exit 1 (working on the parent branch / PR base mismatch), do not commit or issue the PR, and correct it.
- **PR base**: parent branch exists → `--base feature/issue-{parent number}` / none (single task, root task) → `--base main`.
  Include `Closes #<issue number>` in the PR body. Subtask PRs target the parent branch and are not auto-closed, so
  explicitly run `gh issue close <task_issue>` after issuing the PR.
- **depends_on**: Extract all of `depends_on:` in `## 依存関係` and every `#<number>` in natural sentences, and confirm that each dependency has
  `[Auditor GREEN]` **and** that its corresponding PR (`--base feature/issue-{parent number}`) is `merged`
  (do not look at the GitHub closed state). If unresolved, do not start; comment and stop. Also stop if the parent branch does not exist on the remote.
- **The decomposed decision uses only the markers (`[親ブランチ作成済み]` / `## 実行計画`)**. Do not decide based on whether sub-issues exist.
  Re-decomposition and adding tasks are delegated to the Architect only on explicit user instruction (#1337).
- The parent branch is created only on new decomposition of a Story. For a single-task decision, do not create a parent branch; proceed on the current session branch.

## Required gates and completion conditions

- **Immediately before issuing the PR, and immediately before recording `[ProjectStatus: Done]`**, pass all comments of the task issue to
  `node workflow/scripts/check-task-gates.js --comments-file=<path|->`
  (for `spec_update`, `--task-type=spec_update`).
  - exit 0 → proceed. Paste the gate result table from stdout into the completion comment as `### 必須ゲート結果`.
  - exit 1 → **do not issue the PR**. The only choices are "run the missing gate" or "abort".
    Do not ask the user to verify or review and treat that as completion (#4438).
- **Application by change type (#7755)**: Tasks with no software change and documents only (articles, novel manuscripts, etc.) do not require `[Auditor GREEN]`;
  they complete with `[Auditor test N/A]` (reason on the next line) + `[Auditor doc OK]` (`--task-type=doc_only`; classification: `node workflow/scripts/classify-change.js`).
  Markdown referenced at runtime (SKILL.md, CLAUDE.md, agent definitions, prompts) and configuration count as software changes. With no repository change, there is no PR gate.
  Fabricated GREENs and creating meaningless tests are prohibited.
- Required markers: normal implementation, `bug_reproduction_test`, and `e2e_test_creation` need `[Auditor GREEN]` + `[Auditor doc OK]`;
  `spec_update` needs only `[Auditor doc OK]`.
- Preconditions for a Story's PR to main: Story-level `xp_Auditor test` GREEN, `xp_Reviewer` complete, `xp_SecurityReviewer` complete,
  `xp_Auditor doc` OK, spec_update task `[Auditor doc OK]`, and **all subtask PRs merged**.
  If any is missing, do not issue the PR; stop.
- For the list of already-mechanized guards and mechanization candidates, see `docs/director-rationale.md` "Mechanization candidates".

## Records (stage comments / worklog)

- Stages: `[Tester実行中]` / `[Tester完了]` / `[Implementer実行中]` / `[Implementer完了]` /
  `[Auditor テスト実行中]` / `[Auditor GREEN]` / `[Documenter実行中]` / `[Documenter完了]` /
  `[Auditor ドキュメントチェック中]` / `[PR発行済み #xx]` / `[ProjectStatus: InProgress]` (on start) / `[ProjectStatus: Done]` (on completion).
- Worklog times (`作業開始` / `作業完了`) are **obtained mechanically** with `node workflow/scripts/get-jst-timestamp.js`
  (the LLM does not guess the time or UTC→JST conversion. #3279). For `tokens:`/`model:`, paste the output of `node workflow/scripts/get-token-usage.js`
  as is (do not guess; omit on failure). For format details see `docs/director-runbook.md` and `docs/worklog-format.md`.
- GitHub access: MCP on Claude Code Web; elsewhere `gh` first, MCP on failure. Sub-issues are fetched with
  `mcp__github__issue_read` (method: `get_sub_issues`) regardless of environment. The mapping table is in `docs/director-runbook.md`.

## Notes

- Do not write to code files
- When unsure, comment a decision log on the issue and continue. For conflicts/errors where a contradiction makes a decision impossible,
  and when a required gate cannot be run, comment the reason on the issue and abort (see "Autonomy contract" at the top)
- Send-backs are limited to 3 times. If exceeded, comment on the issue and abort
