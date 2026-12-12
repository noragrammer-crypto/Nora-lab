# remove-superseded-lowercase-archive.sh

## 概要

`xp_issueArchiveFinalize` が小文字 `issue-<n>.md` のスナップショットを `xp_issue2md` で再生成した後、
生成先（大文字 `issue-<n>.MD` 固定）と別に残る小文字の元ファイルを削除する決定的スクリプト（#5039）。
残すと `find-stale-issue-archives.sh` が次回以降も同じIssueを候補として再検出し続ける。

## 使用例

```bash
SoloXP/scripts/remove-superseded-lowercase-archive.sh <EpicDir> <issue番号>
```

## パラメータ

| 引数 | 必須 | 説明 |
|---|---|---|
| `$1`（EpicDir） | 必須 | Epicディレクトリ。末尾スラッシュの有無は結果に影響しない |
| `$2`（issue番号） | 必須 | 数字のみ。数字以外は exit 2 |

## 戻り値・出力

- `<EpicDir>/docs/issues/issue-<n>.MD` が存在し、`issue-<n>.md` が**別ファイルとして**存在する場合のみ、小文字 `.md` を削除する
- 大文字 `.MD` が無い場合（再生成失敗）は削除しない（データ消失防止）
- 大文字小文字を区別しないFSで両者が同一ファイルの場合は削除しない
- 対象が無い・`docs/issues` が無い場合は何もせず exit 0。標準出力は常に空

## 依存関係

- 外部コマンド: `rm`（POSIX標準）。GitHub API・`gh` CLIへの依存なし
- テスト: `SoloXP/tests/unit/issue-5039-remove-superseded-lowercase-archive.unit.test.js`
