# issue-4294-nora-lab-script-exec-bit ユニットテスト

## テスト対象

- `Nora-lab/tools/SoloXP/Ja/scripts/*.sh`
- `Nora-lab/tools/SoloXP/en/scripts/*.sh`

（ファイルの実行権限と実行可否）

en 版 `Nora-lab/tools/SoloXP/en/scripts/*.sh` の実行権限が日本語版（Ja）と一致していることを検証する
（Issue #4294。PR #3659 Codex P1 フォローアップ）。en 版 xp_issueArchiveFinalize は
`find-stale-issue-archives.sh <EpicName>` を直接実行する手順のため、100644 だと status 126（Permission denied）で失敗する。

## テストファイル

`SoloXP/tests/unit/issue-4294-nora-lab-script-exec-bit.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| Ja版にシェルスクリプトが存在する | 正常系 | Ja/scripts の `.sh` 一覧に `find-stale-issue-archives.sh` を含む |
| `<name>`: en版の実行ビットがJa版と一致する | 正常系 | `test.each` で Ja/scripts の各 `.sh` について、en 版の `X_OK` 判定が Ja 版と一致すること（en 版が存在しない場合はスキップ扱いで return） |
| en版 find-stale-issue-archives.sh は直接実行できる | 正常系 | 一時ディレクトリを引数に `execFileSync` で直接実行し、文字列出力が得られること |

`test.each` の展開対象はテスト実行時点の Ja/scripts の `.sh` ファイルに依存する
（ドキュメント作成時点では `find-stale-issue-archives.sh` と `publish-nora-lab.sh` の2件）。

## カバレッジサマリー

- スクリプト存在確認: 1件
- 実行ビット一致: Ja/scripts の `.sh` 件数分（作成時点 2件）
- 直接実行: 1件
- 合計: 4件（作成時点）
