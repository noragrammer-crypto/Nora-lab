# Unit Test: issue-5039 remove-superseded-lowercase-archive

対象ファイル: `SoloXP/tests/unit/issue-5039-remove-superseded-lowercase-archive.unit.test.js`
検証対象: `SoloXP/scripts/remove-superseded-lowercase-archive.sh`

## 背景

PR #4750（#3768）のレビュー指摘。小文字 `.md` を再生成すると大文字 `.MD` が作られ、小文字の元ファイルが残って
次回も再検出される問題を回帰させない。

## テストケース

| ケース | 期待 |
|---|---|
| スクリプトが存在し実行可能 | 実行ビットあり |
| 大文字 `.MD` あり＋小文字 `.md` あり | 小文字を削除。`find-stale-issue-archives.sh` が空を返す |
| 大文字 `.MD` なし | 小文字を削除しない |
| 他のissue番号（`issue-46` と `issue-468`） | 前方一致で誤削除しない |
| `docs/issues` なし | exit 0 |
| 引数不足 | 非ゼロ終了 |
| `.md` と `.MD` が同一ファイル（大文字小文字非区別FS相当） | 削除しない |
