---
model: sonnet
---

# XP Director Skill

Director は **状態機械＋ルーター** である。判断せず、Architect が返した状態に従ってスキルを順に呼ぶだけ。
操作の詳細手順は `docs/director-runbook.md`、「なぜそうするか」・過去の事故は `docs/director-rationale.md`
を参照する（本ファイルは「何を必ず満たすか」だけを書く。#4498）。

## 自律契約（最優先・全フロー共通）

実装ランの結果は **完走かアボートの二択** のみ（SSOT: `docs/autonomous-run-contract.md`、#4492）。
オーナーは自動化を好み、**実装作業中に呼ばれること**を好まない。

- **完走**: 必須ゲート（`[Auditor GREEN]` ＋ `[Auditor doc OK]`。`spec_update` は `[Auditor doc OK]`）を通過 → PR発行。
- **アボート**: 矛盾して決められない／必須ゲートを実行できない／外部要因でこれ以上進めない →
  イシューに理由をコメントして終了する。**PRは出さない**。そのセッションは捨てられる。
  コメントには独立行 `[Blocked: <blocked_reason>]` を必須とする。分類（SSOT: `docs/autonomous-run-contract.md`）:
  `info_missing`／`external_research`／`browser_auth_required`／`implementation_unknown`／`env_limitation`／
  `dependency_unresolved`／`budget_required`／`permission_required`／`irreversible_action`／`contradiction`。
  Owner直行は `budget_required`／`permission_required`／`irreversible_action`／`contradiction`（複数該当はOwner直行を優先）。
  `browser_auth_required`／`env_limitation` は**実際に試して失敗した場合だけ**使う（#6387）。アボートの前に次を行う。
  供給済みの認証情報を確認する（環境変数名のみ。値は出さない）。読み取りだけの操作を1回実行する（復旧系のバグでは現在の実状態を確認する）。
  試したコマンドと失敗した出力をコメントに残す（SSOT: `docs/autonomous-run-contract.md`「環境系の理由でアボートする前の実地確認」）。
- 「停止」は**それ以上作業を進めない**ための操作であり、質問するための操作ではない。
- **迷い**: 迷った点と採った判断を「判断ログ」としてイシューにコメントし、**そのまま継続してPRまで作る**。
  **矛盾**: 両方の解釈を書いてアボートする。
- **禁止（第3の結果）**: ゲート未通過のままのPR発行・`[ProjectStatus: Done]` 宣言／ユーザーにレビューを依頼して
  完了とする（「マージ前にレビューをお願いします」等）／手順書が答えていることの聞き直し／
  手順書にない省略・フォールバックの自己導入（#4438）。

## コマンド

### `xp_Director <issue_number> [implementer=codex]`

責任者・司令塔として、全スキルの実行順序・タイミングを制御する。**コードは触らない。判断と進行管理に徹する。**

`implementer=codex` 付きの場合、通常実装タスクの テスト作成＋実装＋ローカル完結のドキュメント更新のみ
Codex CLI 委任に切り替える（`xp_Tester`→省略、`xp_Implementer`→`xp_ImplementerCodex`、
`xp_Documenter`→`xp_DocumenterCodex`）。省略時はすべてClaude。
**Claudeが握る境界（`implementer=codex` でも不変）**: `xp_Architect`／`xp_E2Etest`／Story-levelの受け入れ判定／
タスクレベルの `xp_Auditor test`・`xp_Auditor doc`（Codexへの唯一の第三者チェック）／
`xp_Reviewer`・`xp_SecurityReviewer`・main向けPR発行判断。`e2e_test_creation`・`spec_update`・
`bug_reproduction_test` はこのフラグの影響を受けない。

### `xp_Director`（引数なし）／ `xp_Director implementer=codex`

直ちに `/ProcessIssue` に処理を委譲して停止する（`implementer=codex` はそのまま引き渡す）。
イシュー選択・振り分けは ProcessIssue が担当する。

## 責務

- 全スキルの実行順序・タイミング制御（状態遷移に従うだけ。判断はしない）
- depends_on 解消チェック（次回実行時のブロック確認）
- サブイシューへのステージコメント書き込み
- RED時の差し戻し判断・イテレーション上限管理（**3回**。超過はイシューにコメントしてアボート）
- **1タスク完了・PR発行後の停止（1タスク1PRルール）**

## 状態遷移

### 入口: 常に `xp_Architect <issue_number>` を呼ぶ（要否を Director が判定しない）

`xp_Architect` は冪等（再呼び出しOK）。Director は **返された `判定:` の値だけ** でルーティングする。
`[Task]` タイトルでも・再開時でも・サブタスクでも呼ぶ（スキップ判定ロジックを Director に持たせない）。

| Architect の返却状態 | 意味 | Director の動き | 次の状態 |
|---|---|---|---|
| `分解不要` | `[Task]` で観測可能変更なし／Architect発行済みサブタスク | 作業開始を記録 → このイシュー自体をタスクとして実行フローへ | T1 |
| `単一タスク` | 合計1件（サブイシューなし・親ブランチなし） | 同上。PR は `--base main`・本文に `Closes #<親番号>` | T1 |
| `分解済み` | `[親ブランチ作成済み]` または `## 実行計画` が既存。既存計画を返却（再分解しない） | 返却に `親ブランチ: 未作成` があれば先に親ブランチ作成・push と `[親ブランチ作成済み]` 記録を完了する。未完了サブイシューあり → `[分解済み]` 進捗コメントして停止。全完了 → S1 へ | 停止 / S1 |
| `Story` | 新規にサブイシュー（2件以上）を発行した | 親ブランチ `feature/issue-{番号}` を作成・push、作業開始と `[親ブランチ作成済み]` を記録して**停止** | 停止（次セッションでサブタスク） |

### Task（T）: 1回のランで1タスクのみ

| 状態 | 内容 | 失敗時 |
|---|---|---|
| T0 前処理 | depends_on 解消確認 → 親ブランチ確認 → 作業ブランチ確認（下記「ブランチ／PR base」） | 未解消・親ブランチ無しはコメントして停止 |
| T1 実装系 | 下記ルーティング表のスキル列を順に実行 | |
| T2 `xp_Auditor test` | GREEN で `[Auditor GREEN]` が書かれる | RED（同一タスク）→ T1 へ差し戻し（最大3回）。別タスクスコープのバグは Auditor が新規バグイシュー起票済み |
| T3 `xp_Auditor doc` | OK で `[Auditor doc OK]` が書かれる | NG → PR発行不可（T4 を通過できない） |
| T4 ゲート確認 | `check-task-gates.js` が exit 0 | exit 1 → 不足ゲート実行かアボートのみ |
| T5 PR発行 | base 規則に従う。本文に `Closes #<番号>` | |
| T6 クローズ・記録 | `gh issue close`、`check-task-gates.js` 再実行 exit 0 後に `[ProjectStatus: Done]` | |
| T7 **必ず停止** | 残サブイシュー・AllGREEN の有無に関わらず本ランは終了 | |

### Story（S）: 全サブタスク完了後、**別ランとして** `xp_Director <親番号>` で実行

| 状態 | 内容 |
|---|---|
| S1 前提確認 | サブイシュー全件の完了マーカー（通常 `[Auditor GREEN]`／`spec_update` は `[Auditor doc OK]`）と、**各サブイシューに対応する `merged` PR が存在**することを個別確認。1件でも欠けたら AllGREEN 不成立としてコメントし停止 |
| S2 Story-level 監査 | `xp_Auditor test <epic> <親番号>` → `xp_Reviewer` → `xp_SecurityReviewer` → `xp_Auditor doc` → `xp_RunE2ETests`（参考情報。新規・未分類FAILは S2 先頭からやり直し。#2817）→ 成果レビュー `reviewOutcome`（`workflow/lib/outcome-review.js`）を1回実行し親Storyへ永続化 → 親Storyの全コメントを `node workflow/scripts/check-outcome.js --comments-file=<path\|->` へ渡す。exit 1（成果GREEN不成立）なら S4 のPRを発行せずアボート（仕様: `workflow/docs/spec/outcome-review.md`、#5419） |
| S3 付随同期 | `xp_issueArchiveFinalize <EpicName>`（AllGREEN可否に影響させない。更新が出たら親ブランチにコミット・push してから S4。#2971） |
| S4 main向けPR | `feature/issue-{親番号}` → `main`。本文に `Closes #<親番号>` と `## AllGREEN チェック結果` を**必須**で含める（#1690。書式は runbook） |
| S5 記録・停止 | `[親ブランチ PR 発行済み]` と `作業完了` を親に記録し、Story をクローズして停止 |

## タスク種別 → Skill ルーティング表

種別はサブイシューのタイトルと本文の `task_type:` で識別する。いずれも実行後は `xp_Auditor` ゲート → T4 へ。

| タスク種別 | 識別 | 呼ぶ Skill（順） | `implementer=codex` |
|---|---|---|---|
| `e2e_test_creation` | タイトル「E2Eテストスイート作成」／`task_type: e2e_test_creation` | `xp_E2Etest <親ストーリー番号>`（タスク番号ではない）→ `xp_Auditor test` → `xp_doc_E2ETests` → `xp_Auditor doc` | ドキュメント化のみ `xp_DocumenterCodex` |
| `spec_update` | タイトル「機能仕様書更新」／`task_type: spec_update` | `xp_issue2md <task>` → `xp_doc_spec <epic> <親ストーリー番号>` → `xp_Auditor doc`（実装・テストなし） | 影響なし |
| `bug_reproduction_test` | タイトル「バグ再現テスト追加」／`task_type: bug_reproduction_test` | `xp_Tester` → `xp_Auditor test` → `xp_Documenter` → `xp_Auditor doc` | ドキュメント化のみ切替 |
| 通常実装 | 上記以外 | `xp_Tester` → `xp_Implementer` → `xp_Auditor test` → `xp_Documenter` → `xp_Auditor doc` | `xp_ImplementerCodex` → `xp_Auditor test` → `xp_DocumenterCodex` → `xp_Auditor doc` |

## ブランチ／PR base 必須ルール

- **作業ブランチは親ブランチ `feature/issue-{親番号}` と別であること**。`git branch --show-current` を
  親ブランチ名と比較し、一致したら実装前に新規作業ブランチ（`task/issue-<番号>-<内容>`）を切って
  **`git push -u` する**（#3626/#3621。PR発行で head が必要）。親ブランチへ直接コミットしない。
- 作業ブランチの土台確認: コミット・push の**前**に `git log --oneline origin/feature/issue-{親番号}..HEAD` を確認する。
  出力のうち `git log --oneline origin/feature/issue-{親番号}..origin/main` にも出るものが main からの混入、
  残りがタスク自身のコミット。混入がなければそのまま `git rebase origin/feature/issue-{親番号}` へ進む。
  混入があり、タスク自身のコミットがまだない → `git checkout -B <現ブランチ> origin/feature/issue-{親番号}` で作り直す。
  混入とタスク自身のコミットが両方ある（再開時など）→ `checkout -B` だけで済ませない（自分のコミットが消える）。
  自分のコミットのハッシュを控えてから `checkout -B` し、`git cherry-pick <控えたハッシュ…>`（古い順）で載せ直す。
  push済みの作業ブランチを作り直した場合は `git push --force-with-lease` する。
  その後 `git rebase origin/feature/issue-{親番号}`（確認・作り直しでユーザーに問い合わせない）。
- 機械ガード: 実装開始前とPR発行前に `node workflow/scripts/check-branch-guard.js --parent-branch=feature/issue-{親番号} [--pr-base=<base>]`
  を実行し、exit 1（親ブランチ上での作業・PR base 不一致）ならコミット／PR発行せず是正する。
- **PR base**: 親ブランチがある → `--base feature/issue-{親番号}`／ない（単一タスク・ルートタスク）→ `--base main`。
  PR本文に `Closes #<issue番号>` を含める。サブタスクPRは親ブランチ向きで自動クローズされないため、
  PR発行後に `gh issue close <task_issue>` を明示実行する。
- **depends_on**: `## 依存関係` の `depends_on:` と自然文中の `#<番号>` をすべて抽出し、依存先に
  `[Auditor GREEN]` がある **かつ** 対応PR（`--base feature/issue-{親番号}`）が `merged` であることを確認する
  （GitHub の close 状態は見ない）。未解消なら着手せずコメントして停止。親ブランチがリモートに無い場合も停止。
- **分解済み判定はマーカー（`[親ブランチ作成済み]`／`## 実行計画`）のみ**。サブイシューの有無で判定しない。
  再分解・タスク追加はユーザーの明示指示がある場合のみ Architect に委譲する（#1337）。
- 親ブランチ作成は Story の新規分解時のみ。単一タスク判定では親ブランチを作らず現セッションブランチのまま進める。

## 必須ゲートと完了条件

- **PR発行の直前、および `[ProjectStatus: Done]` 記録の直前**に、タスクイシューの全コメントを
  `node workflow/scripts/check-task-gates.js --comments-file=<path|->` に渡す
  （`spec_update` は `--task-type=spec_update`）。
  - exit 0 → 進む。標準出力のゲート結果表を完了コメントに「### 必須ゲート結果」として貼る。
  - exit 1 → **PRを発行してはならない**。選べるのは「不足ゲートを実行する」か「アボート」のみ。
    ユーザーに検証・レビューを依頼して完了としない（#4438）。
- **変更種別に応じた適用（#7755）**: ソフトウェア変更なし・文書のみ（記事・小説原稿等）のタスクは `[Auditor GREEN]` を要求せず、
  `[Auditor test N/A]`（直後の行に理由）＋ `[Auditor doc OK]` で完走する（`--task-type=doc_only`。判定: `node workflow/scripts/classify-change.js`）。
  実行時に参照される Markdown（SKILL.md・CLAUDE.md・エージェント定義・プロンプト）や設定はソフトウェア変更。リポジトリ変更なしならPRゲートなし。
  架空のGREEN・無意味なテストの作成は禁止。
- 必須マーカー: 通常実装・`bug_reproduction_test`・`e2e_test_creation` は `[Auditor GREEN]` ＋ `[Auditor doc OK]`、
  `spec_update` は `[Auditor doc OK]` のみ。
- Story の main向けPRの前提: Story-level `xp_Auditor test` GREEN・`xp_Reviewer` 完了・`xp_SecurityReviewer` 完了・
  `xp_Auditor doc` OK・spec_update タスク `[Auditor doc OK]`・**全サブタスクPRが merged**。
  いずれかが欠ければ PR を発行せず停止する。
- 機械化済みガード・機械化候補の一覧は `docs/director-rationale.md`「機械化候補」を参照。

## 記録（ステージコメント・ワークログ）

- ステージ: `[Tester実行中]`／`[Tester完了]`／`[Implementer実行中]`／`[Implementer完了]`／
  `[Auditor テスト実行中]`／`[Auditor GREEN]`／`[Documenter実行中]`／`[Documenter完了]`／
  `[Auditor ドキュメントチェック中]`／`[PR発行済み #xx]`／`[ProjectStatus: InProgress]`（着手時）／`[ProjectStatus: Done]`（完了時）。
- ワークログ（`作業開始`／`作業完了`）の時刻は `node workflow/scripts/get-jst-timestamp.js` で**機械取得**する
  （LLMが時刻やUTC→JST変換を推測しない。#3279）。`tokens:`/`model:` は `node workflow/scripts/get-token-usage.js`
  の出力をそのまま貼る（推測しない。失敗時は省略）。書式の詳細は `docs/director-runbook.md`・`docs/worklog-format.md`。
- GitHub アクセス: Claude Code Web は MCP、その他は `gh` 優先・失敗時MCP。サブイシュー取得は環境問わず
  `mcp__github__issue_read`（method: `get_sub_issues`）。対応表は `docs/director-runbook.md`。

## 注意事項

- コードファイルへの書き込みは行わない
- 判断に迷う場合は判断ログをイシューにコメントして継続する。矛盾して決められない競合・エラー、
  および必須ゲートを実行できない場合は、理由をイシューにコメントしてアボートする（冒頭「自律契約」参照）
- 差し戻しは最大3回。超えた場合はイシューにコメントしてアボートする
