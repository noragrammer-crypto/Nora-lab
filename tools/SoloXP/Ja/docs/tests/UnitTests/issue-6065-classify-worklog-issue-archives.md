# issue-6065-classify-worklog-issue-archives ユニットテスト

## テスト対象

- `SoloXP/scripts/classify-worklog-issue-archives.sh`（一時ディレクトリに Issue Markdown を生成して実行）
- `xp_worklog` の SKILL.md（`dotfiles/.claude/skills/xp_worklog/SKILL.md`・`SoloXP/skills/xp_worklog/SKILL.md`）
- `daily-tasks` の SKILL.md（`dotfiles/.claude/skills/daily-tasks/SKILL.md`・`workflow/skills/daily-tasks/SKILL.md`）

週次ワークログ生成失敗（2026-11-01）のバグ修正を検証する（Issue #6065）。引数なしの `xp_worklog` が
対象期間内にクローズされたイシューのコメントを毎週 GitHub から取り直しており、ClaudeCode Web の MCP フォールバックでは
158件で約1Mトークンとなり中止した。クローズ済みイシューを「MDあり・closed（再取得不要）」「MDあり・open（最終化が必要）」
「MDなし」に決定的に分類し、再取得を最終化対象だけに絞る。

## テストファイル

`SoloXP/tests/unit/issue-6065-classify-worklog-issue-archives.unit.test.js`

## テストケース一覧

### classify-worklog-issue-archives.sh

各テストは `beforeEach` で一時ディレクトリを作成し、`--root <tmp>` を付けて `bash` で実行する（`afterEach` で削除）。
出力は `issue番号<TAB>分類<TAB>パス` のTSV。

| テストケース | 種別 | 内容 |
|---|---|---|
| スクリプトファイルが存在し実行可能である | 正常系 | ファイル存在と実行ビット |
| closed / open / missing を issue番号・分類・パスのTSVで出力する | 正常系 | `100`→closed+パス、`101`→open+パス、`102`→missing+空 |
| issue番号を標準入力（空白・改行区切り）からも受け付ける | 正常系 | stdin `200\n201 #202\n` → 200 closed / 201 missing / 202 missing（`#` 付きも受理） |
| state の大文字小文字を区別せず、小文字拡張子 .md も対象にする | 境界値 | `CLOSED`（`.md`）→closed、`OPEN`→open |
| 本文中の `state: closed` 行に惑わされず front matter だけで判定する | 異常系 | front matter が open で本文に `---\nstate: closed\n---` がある → open |
| issue番号の部分一致（issue-1000.MD を #100 とみなす等）をしない | 異常系 | `issue-1000.MD` のみ存在時の `100` → missing |
| 同じissueのMDが複数Epicにある場合は closed を優先する | 境界値 | EpicA=open・EpicB=closed → closed と EpicB 側のパス |
| Epic直下以外（Nora-lab/tools/X/docs/issues 等の公開コピー）は対象にしない | 異常系 | `Nora-lab/tools/X/docs/issues/issue-600.MD` のみ → missing |
| --summary で分類ごとの件数を標準エラーに出す（SKILL.md 記載のフォーマット） | 正常系 | stderr が `closed=1 open=1 missing=1` |

### xp_worklog SKILL.md（dotfiles / soloxp の2コピーに `test.each`）

| テストケース | 種別 | 内容 |
|---|---|---|
| `<copy>`: state: closed のMDは issue2md を再実行しないと明記 | 正常系 | `` `state: closed` のイシューは`` … `` `xp_issue2md` を再実行しない`` と `SoloXP/scripts/classify-worklog-issue-archives.sh` の記載 |
| `<copy>`: 引数なし時は missing を取得せず「MDなし」として列挙する | 正常系 | 表行 `` `missing`（MDなし） \| 取得しない`` と `` `open`（MDあり・`state: open`） \| `xp_issue2md` で最終化`` の記載 |

### daily-tasks SKILL.md（dotfiles / workflow の2コピーに `test.each`）

| テストケース | 種別 | 内容 |
|---|---|---|
| `<copy>`: 日曜タスク0（finalize）がタスク1（週次ワークログ）より前にある | 正常系 | `#### 日曜日（DOW=7）の場合` 以降で `**タスク 0: Issue Markdown finalize の前倒し実行` が `**タスク 1: 週次レポート生成**` より前 |
| `<copy>`: 5.5. 本体は日曜SKIPと明記（二重実行しない） | 正常系 | `### 5.5. Issue Markdown finalize` 〜 `### 6. 実行サマリーの出力` の間に `SKIP（日曜タスク0で実行済み）` |

## カバレッジサマリー

- classify-worklog-issue-archives.sh: 9件
- xp_worklog SKILL.md: 2ケース × 2コピー = 4件
- daily-tasks SKILL.md: 2ケース × 2コピー = 4件
- 合計: 17件
