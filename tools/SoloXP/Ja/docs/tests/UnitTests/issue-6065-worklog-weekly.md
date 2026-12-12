# issue-6065-worklog-weekly ユニットテスト

## テスト対象

`SoloXP/scripts/worklog-weekly.js`（`require` でエクスポート関数を直接検証。CLI は `node` で実行）

- `parseIssueMd` / `tokenCell` / `renderIssueMd` / `renderReport` / `mergeMonthlyFile` / `epicFromLabels`
- CLI の引数・環境変数チェック
- `xp_worklog` の SKILL.md（dotfiles / SoloXP）からの案内

引数なしの `xp_worklog`（週次イテレーションレポート）をローカルMD＋REST で完結させる集計パイプラインの
純粋関数を検証する（Issue #6065）。ネットワークは使わない。

## テストファイル

`SoloXP/tests/unit/issue-6065-worklog-weekly.unit.test.js`

## テストケース一覧

### parseIssueMd: 作業時間

| テストケース | 種別 | 内容 |
|---|---|---|
| 「所要時間: N分」の明記を開始→完了の差分より優先する | 正常系 | 開始10:00・完了12:00・`所要時間: 15分` → minutes=15、sessions=1 |
| 所要時間の明記がなければ「作業開始:」→「作業完了:」の差分で計算する | 正常系 | コロン付き・`（JST）` 付き表記で 10:00→10:42 → 42 |
| 「X時間Y分」「約N分」を読み取り、複数セッションを合算する | 正常系 | `1時間5分` + `約10分` → 75、sessions=2 |
| 作業中断〜作業再開の時間を除外する | 正常系 | 10:00開始・10:20中断・11:20再開・11:30完了 → 30 |
| JST明記のない旧形式はUTCとして扱い、JST明記と混在しても差分を揃える | 境界値 | `2026-10-25 01:00`（UTC扱い）→ `2026-10-25 10:30 JST` → 30 |
| 作業時間コメントがなければ minutes は null（記録なし） | 異常系 | minutes が null |
| front matter からタイトルとエピックを読む | 正常系 | エスケープされた `\"` を含むタイトルを復元し、epic=Fortuna |

### parseIssueMd / tokenCell: トークン消費

| テストケース | 種別 | 内容 |
|---|---|---|
| 複数セッションの tokens: を合算し、cache/cost も拾う | 正常系 | `prompt=150k completion=15k cache_read=40k cache_creation=2k total=165k cost=$1.25` |
| 一部セッションのみ記録があれば記録分を合算し「一部セッション未記録」と付記する（#2180） | 境界値 | `prompt=100k completion=10k total=110k（一部セッション未記録）` |
| tokens: が1件もなければ「記録なし」 | 異常系 | `記録なし` |

### renderIssueMd: xp_issue2md 形式

| テストケース | 種別 | 内容 |
|---|---|---|
| front matter・本文・コメント（作成日時の昇順）を出力する | 正常系 | front matter の各フィールド（タイトルのダブルクォートエスケープ・`labels: [bug, task]` 含む）、コメントが作成日時の昇順、`parseIssueMd` で再パースしてタイトルが往復一致 |
| コメントがなければ「## コメント」を省略する | 境界値 | 出力に `## コメント` を含まない |

### renderReport

4件の項目（30分・500分・時間記録なし・MDなし）と期間 `2026-10-24T15:00:00Z`〜`2026-10-31T15:00:00Z` で生成したレポートを検証する。

| テストケース | 種別 | 内容 |
|---|---|---|
| 合計は記録ありのみ、480分超を要確認として挙げる | 正常系 | totalMin=530、`8h 50m（530分）`、`480分超は要確認: #2（500分）` |
| 期間をUTCとJSTで表記する | 正常系 | `期間: 2026-10-24 15:00 UTC 〜 2026-10-31 15:00 UTC（JST表記では2026-10-25 00:00 〜 2026-11-01 00:00）` |
| MDありの記録なしと、MDなしを別々に列挙する | 正常系 | `### 作業時間が記録されていない Issue（MDあり）` に #3、`### MDなし（作業時間記録なし扱い・取得せず。#6065）` に #4 |
| タイトル中の \| をエスケープし、misc を最後に並べる | 境界値 | `\| #1 \| a\\\|b \| 30分 \|`、EpicA 行が misc 行より前 |

### mergeMonthlyFile

| テストケース | 種別 | 内容 |
|---|---|---|
| 新規作成時はヘッダとサマリーを持つ | 正常系 | `# EpicA — 2026年10月 作業記録`、`## サマリー`、合計作業時間・イシュー数の行 |
| 既存行は置き換え、新規行は追加してサマリーを再計算する | 正常系 | #10 行は1行のみで25分・トークン列更新、#11 行は `記録なし \| MDなし`、合計25分・イシュー数2件（tokens記録あり1件） |

### epicFromLabels

| テストケース | 種別 | 内容 |
|---|---|---|
| epic/<名前> の日本語接尾辞を除去してディレクトリと突合し、なければ misc | 正常系・異常系 | `epic/DiscordAIbot拡張`→DiscordAIbot、文字列ラベル `epic/Fort`→Fortuna、`bug`→misc、`epic/Unknown`→misc |

### CLI

| テストケース | 種別 | 内容 |
|---|---|---|
| 実行可能で、--from/--to がなければ使い方を出して失敗する | 異常系 | 実行ビットあり、終了コード1、stderr に `usage: worklog-weekly.js --from` |
| トークン未設定ならネットワークに出ずに失敗する | 異常系 | `PATH` のみの環境で終了コード1、stderr に `GH_TOKEN (or GITHUB_TOKEN) is not set` |

### SKILL.md が worklog-weekly.js を案内している（`test.each`）

| テストケース | 種別 | 内容 |
|---|---|---|
| dotfiles/.claude/skills/xp_worklog/SKILL.md | 正常系 | `node SoloXP/scripts/worklog-weekly.js --from` の記載 |
| SoloXP/skills/xp_worklog/SKILL.md | 正常系 | 同上 |

## 公開版レビュー指摘の回帰（Nora-lab PR #25 の Codex レビュー）

| テスト | 種別 | 確認内容 |
|---|---|---|
| 月次ファイルに手書きされた `XXm` / `Xh Ym` 行もサマリー合計に算入する | 異常系（回帰防止） | xp_worklog の月次フォーマット（`45m`・`1h 30m`）の行が合計から落ちないこと |
| parseDurationCell の書式変換 | 正常系 | `N分`・`XXm`・`Xh Ym`・`Xh` を分に変換し、`記録なし` は null |
| parseRepoFromUrl のドット入りリポジトリ名 | 異常系（回帰防止） | `owner/my.app` を解決し、末尾の `.git` だけを除く。GitHub以外のURLは null |

## カバレッジサマリー

- parseIssueMd（作業時間）: 7件
- parseIssueMd / tokenCell（トークン）: 3件
- renderIssueMd: 2件
- renderReport: 4件
- mergeMonthlyFile: 2件
- epicFromLabels: 1件
- CLI: 2件
- SKILL.md 案内: 2件
- 公開版レビュー指摘の回帰: 3件
- 合計: 26件
