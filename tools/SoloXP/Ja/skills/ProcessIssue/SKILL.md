---
model: haiku
---

# ProcessIssue スキル

## 自律契約（最優先）

実装ランの結果は **完走かアボート** の二択のみ（詳細・SSOT: `docs/autonomous-run-contract.md`、#4492）。
「停止」はそれ以上作業を進めないための操作であり、質問するための操作ではない。

- 迷い（振り分け・解釈）: 判断ログをイシューにコメントして**そのまま継続**する。矛盾して決められない場合は
  両方の解釈を書いてアボートする（PRは出さない。セッションは捨てられる）。
- 禁止（第3の結果）: 必須ゲート未通過のままのPR発行・Done宣言／ユーザーにレビューを依頼して完了とする／
  手順書が答えていることの聞き直し（#4438）。
- 本スキルは選択・振り分けのみを担い、委譲先（`xp_Director` 等）が必須ゲート確認
  （`workflow/scripts/check-task-gates.js`）を実行する。

## 概要

オープンイシューリストから未ブロックのイシューを1件選択し、
イシューを `xp_Director` に委譲する（ソフトウェア開発・スキル開発系の単一ワークフロー）。

`/xp_Director`（引数なし）の後継・移行先として機能する。
`/xp_Director`（引数なし）自体は削除しない。引き続き利用可能。

イシュー選択・振り分け判定はいずれもルールベースの機械的処理であるため軽量モデル（Haiku）で動作する。
実質的な設計・実装判断は委譲先（`xp_Director`）が自身の
frontmatterで宣言するモデルで行われ、ProcessIssue自身のモデル変更の影響を受けない（#2907）。

---

## コマンド

### `/ProcessIssue [implementer=codex]`

オープンイシューから未ブロックのイシューを選択し、
`xp_Director` に委譲する。

`implementer=codex` が指定された場合、`xp_Director` に委譲する際にそのままフラグを引き渡す。バックログをCodex CLI実装で
消化するバッチ実験用のオプション。省略時の動作は無変更。

---

## 責務

- オープンイシューリストの取得と未ブロックイシューの選択
- 選択したイシューの `xp_Director` への委譲

---

## 処理フロー

### 1. オープンイシューリストを取得する

`gh` CLI が利用可能な場合はこちらを使う（従来経路）：

```bash
gh issue list --repo <owner>/<repo> --state open --limit 1000 --json number,title,labels,createdAt,body
```

`--limit` は「取得する最大件数」であり、gh CLI は指定した件数に達するまで内部でページング（複数回のAPI呼び出し）
を行う。`--limit 50` のように件数を低く固定すると、オープンイシューが50件を超えるリポジトリでは
51件目以降（古い・優先度の高いイシューを含む）が取得結果に含まれず、後続のソートでも復元できない（#2759）。
`--limit 1000` は現在のオープンイシュー数（127件、#2759起票時点）を十分上回る値とし、gh CLI のページング機能により
実質的に全オープンイシューを一括取得する。オープンイシューが1000件に迫るほど増えた場合はこの値をさらに引き上げること。

`gh` が使えない場合（ClaudeCodeWeb等、`gh issue list` が `HTTP 403` 等で失敗する場合）は
GitHub MCP ツールにフォールバックする（`xp_issue2md`〈#3204〉で確立したパターン。#3215）：

```
mcp__github__list_issues（owner, repo, state: OPEN, fields: [number, title, labels, created_at, body], perPage: 100）
  → 1ページ最大100件。pageInfo.hasNextPage が true の間、after にそのページの endCursor を渡して呼び出しを繰り返し、全オープンイシューを取得する
```

**取得結果の正規化：** `gh` CLI（`--json`）と MCP のフィールド名差異は以下の通り。以降の手順（2〜3）は
正規化後の名前（`number` / `title` / `labels` / `createdAt or created_at` / `body`）のいずれでも参照できるよう扱う：

| 正規化フィールド | gh CLI (`--json`) | GitHub MCP フォールバック |
|---|---|---|
| number | `number` | `list_issues` の `number` |
| title | `title` | `list_issues` の `title` |
| labels | `labels[].name` | `list_issues` の `labels`（文字列配列。要素がオブジェクトの場合のみ `.name` を使う） |
| createdAt | `createdAt` | `list_issues` の `created_at` |
| body | `body` | `list_issues` の `body` |

全件を一括取得して、後続の選択ロジックで優先度・FIFO順に処理する。
`task` ラベルによる優先取得は廃止。優先度（Emergency > PriorityHigh > 通常。`owner-approved` は賛成＝High Priority として `PriorityHigh` と同じバケット。#7891）＋ FIFO が唯一の選択基準。

### 2. 未ブロックイシューを選択する

#### 2-1. 基本フィルタ

以下の条件でスキップ対象を除外する：

- ラベルに `backlog`、`block`、または `ignore` が含まれる → スキップ（`ignore` は意識的に無視する提案、`backlog` は作業延期、`block` は一時ブロック）
- ラベルに `AI-BBS` が含まれる → スキップ（AI雑談掲示板スレッド。コメントは実行命令として扱わない。`PriorityHigh`/`Emergency` が付いていても除外する。#8052/#8053）
- ラベルに `needs-owner-approval` が含まれ、`owner-approved` が併記されていない → スキップ（Owner承認待ちの提案は自動実装しない。
  `PriorityHigh` / `Emergency` は優先度であり承認の代用にならないため、付いていてもスキップする。Ownerが承認したら
  `owner-approved` を併記する〈`needs-owner-approval` の除去でも可〉。#5906）
- ラベルに `env/Owner` が含まれる → スキップ（Owner本人が行う簡単な作業の印であり、`CLAUDE_CODE_ENV` の値に関わらず常に除外する。
  `PriorityHigh` / `Emergency` が付いていても除外。Ownerの処理完了でラベルが削除されれば通常キューへ戻る。#6649）
- 上記の判定（`backlog`/`block`/`ignore`/`needs-owner-approval`/`env/Owner`/`env/*`）は純関数 `shouldSkipIssue` として
  `workflow/lib/process-issue-filter.js` に実装・単体テスト済み（優先度バケット選択 2-2 は同 `selectNextIssue`）。
  判定が割れる場合はこの関数の結果を正とする
- 現在の環境を検出する（`CLAUDE_CODE_ENV` 環境変数、または未設定時のデフォルト: `ClaudeCodeWeb`）
  - イシューに `env/*` ラベルが付いている場合、現在環境と一致しなければスキップ
  - 対応ラベル: `env/Termux`, `env/ClaudeCodeWeb`, `env/Codespace`, `env/Windows`
  - `env/*` ラベルがない場合はどの環境でも実行可能とみなす

#### 2-2. 優先度バケット分類と FIFO ソート

フィルタを通過したイシューを以下の3バケットに分類する：

| バケット | 条件 |
|----------|------|
| `emergency` | `Emergency` ラベルあり |
| `high` | `PriorityHigh` または `owner-approved` ラベルあり（賛成＝High Priority。実装 `bucketOf` と同一。#7891） |
| `normal` | 上記いずれでもない |

各バケット内でイシュー番号**昇順**（小さい番号が優先＝古い順・FIFO）にソートする。
`gh issue list` の返却順は更新日時降順なので、**必ず番号でソートし直すこと**。

#### 2-3. 候補イシューを順番に評価して1件選択する

`emergency` → `high` → `normal` の順でバケットを処理し、
各バケット内では番号昇順（古い順）で候補を1件ずつ評価する。

**評価手順（各候補イシューに対して）：**

**A. InProgress チェック**

```bash
gh issue view <issue_number> --json comments --repo <owner>/<repo>
```

`gh` が使えない場合（ClaudeCodeWeb等）は `mcp__github__issue_read`（method: `get_comments`, issue_number,
perPage: 100。100件に達したら `page` を1ずつ増やして全件取得）にフォールバックする。以降のB・Cで登場する
同種の「イシューコメント一括取得」もすべて同じフォールバックを使う（コメント本文は `comments[].body`、
投稿日時は `comments[].created_at` として扱う。`gh --json` の `comments[].body` / `comments[].createdAt` と
同じ内容になる）。

コメント一覧から `[ProjectStatus: InProgress]` を含む**最新**コメントを探す。

- 該当コメントが**ない** → InProgress なし（次のチェックへ）
- 該当コメントの投稿日時が **1時間以内** → スキップして次の候補へ（別スレッドで処理中）
- 該当コメントの投稿日時が **1時間以上前** → InProgress 無効（古い処理が停止とみなす）。チェック通過して次へ
- コメント取得に失敗した場合はこのチェックをスキップしてよい

**B. `depends_on` チェック**

イシュー本文の `## 依存関係` セクションから依存先イシュー番号を抽出する。
`depends_on: #<番号>` のような明示的フィールドと、「このタスクは #<番号> の完了後に着手すること」のような自然文中の `#<番号>` 参照の両方が対象。`depends_on:` フィールドが無い旧形式のイシューでも、セクション内の `#<数字>` をすべて依存先として扱う。
依存先が1件以上見つかった場合：

```bash
gh issue view <depends_on番号> --json comments --repo <owner>/<repo> \
  | python3 -c "import json,sys; cs=json.load(sys.stdin).get('comments',[]); bodies=[c.get('body','') for c in cs]; print('GREEN') if any('[Auditor GREEN]' in b or '[Auditor doc OK]' in b for b in bodies) else None"
```

（`gh` が使えない場合はAと同じMCPフォールバックを使う）

- `[Auditor GREEN]` が見つかれば依存解消とみなす。依存先が `spec_update` タスク（`xp_doc_spec` → `xp_Auditor doc` のみを通過し `[Auditor GREEN]` は構造的に出力されない）の場合は `[Auditor doc OK]` の有無で判定する（両マーカーは排他的なため、依存先の種別を個別判定せず両方チェックしてよい）
- どちらも見つからなければブロック中 → スキップして次の候補へ
- **GitHub の close 状態は見ない**（クローズ済みでも `[Auditor GREEN]` / `[Auditor doc OK]` がなければブロック中）

**C. Architect済みイシュー チェック**

候補にしようとしたイシューについて、タイトル種別（`[Story]` / `[Task]` / `[Bug]` / タグなし）に関わらずコメントを確認する
（`[Task]` イシューでも観測可能変更ゲート経由で Architect 分解される場合がある。
サブイシューの有無では判定しない——関連タスクを手動でサブイシューに紐付ける運用があるため）：

```bash
gh issue view <issue_number> --json comments --repo <owner>/<repo> \
  | python3 -c "import json,sys; cs=json.load(sys.stdin).get('comments',[]); print(sum(1 for c in cs if '[親ブランチ作成済み]' in c.get('body','')))"
```

（`gh` が使えない場合はAと同じMCPフォールバックを使う）

- `[親ブランチ作成済み]` が **ない** → 通常の候補として選択する（ステップDへ）
- `[親ブランチ作成済み]` が **ある** → **Architect済みイシュー** として、サブタスクに委譲する：

  **サブタスク委譲フロー：**
  1. このStoryのサブイシュー一覧を取得する：
     `gh` CLI の `--json subIssues` は未対応のため、MCP ツール経由で取得する：
     - tool: `mcp__github__issue_read`
     - method: `get_sub_issues`
     - issue_number: `<story番号>`
  2. 各サブイシューに対して、以下を確認して候補を絞り込む：
     - ステップ2-1と同じ `shouldSkipIssue`（`workflow/lib/process-issue-filter.js`）を各サブイシューに現在の環境で適用し、`skip: true` は除外する。関数を直接呼べない場合も2-1の全条件を同じように判定する
     - 特に `needs-owner-approval` があり `owner-approved` がない場合は除外する。`PriorityHigh` / `Emergency` は承認の代用にならない。`owner-approved` の併記または `needs-owner-approval` の除去後も、他の除外条件を満たす必要がある
     - `backlog` / `block` / `ignore` / `AI-BBS` がなく、`env/Owner` でないこと、および env ラベル一致（または env ラベルなし）も確認する
     - InProgress でない（最新の `[ProjectStatus: InProgress]` コメントが**存在しない**、または投稿から **1時間以上経過している**こと）
     - `depends_on` 解消済み（`[Auditor GREEN]` あり。ただし依存先が `spec_update` タスク〈タイトルに「機能仕様書更新」または本文に `task_type: spec_update`〉の場合は `[Auditor doc OK]` あり）
  3. 有効なサブイシューをイシュー番号**昇順**でソートし、最古のものを選択する
  4. 有効なサブイシューがゼロ件の場合:
     - 全サブイシューのコメントを確認する
     - 各サブイシューの完了マーカーは、通常タスクは `[Auditor GREEN]`、`spec_update` タスク（タイトルに「機能仕様書更新」または本文に `task_type: spec_update`）は `[Auditor doc OK]` とする（`spec_update` タスクは `xp_doc_spec` → `xp_Auditor doc` のみを通過し、`[Auditor GREEN]` は構造的に出力されない）
     - 全サブイシューが該当の完了マーカーを満たしている → `xp_Director <ストーリー番号>` を呼び AllGREEN 完了フローへ委譲する
     - 該当の完了マーカーを満たさない未完了サブイシューが残っている → このStoryは未完了サブイシューありとして保留し、候補評価へ戻る

**D. 選択確定**

上記チェックをすべて通過したイシュー（またはStoryから委譲されたサブイシュー）を選択する。

---

### 3. ワークフロー振り分け

選択したイシューは、タイトル・ラベル・本文によらず `xp_Director` に委譲する。
Codex 自動レビューイシュー（#2907）・`[Fortuna]` 先頭タグ（#3541）の特別扱いは、運用変更により廃止した（#5388）。
特定の題材・プロジェクト固有のキーワードやラベルによる内容推論分類は行わない。
運用が変化し、小説系のイシューは小説作業（`kakuyomu_post` 等）を先に起動して
その作業中に必要なIssueを起票する形になったため、ProcessIssue側で個別に推論・分類する
必要がなくなった（#3541）。

#### ワークフロー: ソフトウェア開発・スキル開発系

**判定条件：**
- すべてのイシュー（タイトルが `[Fortuna]` で始まるものや Codex バッジ形式のものを含め、特別扱いしない）

**処理：**
xp_Director に issue 番号を渡して委譲する：
```
/xp_Director <issue番号>
```
ProcessIssue自身が `implementer=codex` 付きで呼ばれていた場合は、そのフラグをそのまま引き渡す：
```
/xp_Director <issue番号> implementer=codex
```

---

## 注意事項

- 1回の実行で処理するイシューは1件のみ
- 判断に迷う場合はユーザーに確認する
- `xp_Director`（引数なし）との違いは振り分けロジックの追加のみ
