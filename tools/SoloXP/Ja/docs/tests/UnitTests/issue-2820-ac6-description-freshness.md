# issue-2820-ac6-description-freshness ユニットテスト

## テスト対象

`SoloXP/tests/e2e/issue-2168-soloxp-canonicalization-nora-lab-pipeline.test.js`（ソーステキストの静的検証）

issue-2168 E2Eテストの受け入れ条件6（AC6）が、#2761（2026-08-06）で廃止された `git subtree push` を
前提にした describe 名・it.skip 説明文のまま残っていたバグ（Issue #2820）の修正を検証する。
継続的な Private→Public 同期は `make -C SoloXP publish-nora-lab`（公開HEAD基準のsnapshot/diff commit）に
再設計済みであり、AC6 のテキストもこれに追従する必要がある。

ファイル冒頭コメントのみを対象範囲から除外すると、そこに残った廃止済み表記の再発を検知できない
（Codexレビュー指摘・PR #3401）ため、ファイル全体を検証対象とする。

## テストファイル

`SoloXP/tests/unit/issue-2820-ac6-description-freshness.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| AC6セクションが存在する | 正常系 | ソース内に `受け入れ条件 6` が存在すること |
| ファイル全体（冒頭コメントのAC6番号付き記述を含む）が廃止済みの git subtree push に言及していない | 異常系（回帰防止） | `git subtree push` が存在しないこと |
| ファイル全体が現行の継続同期方式（make -C SoloXP publish-nora-lab）に言及している | 正常系 | `publish-nora-lab` が存在すること |

## カバレッジサマリー

- AC6 記述の鮮度検証: 3件
- 合計: 3件
