# Unit Test: nora-lab-workflow-gates

対象ファイル: `SoloXP/tests/unit/nora-lab-workflow-gates.unit.test.js`
検証対象: `SoloXP/publish-workflow-files.txt`・`SoloXP/Makefile`（`sync-nora-lab`）

## 背景

SoloXP のスキルはリポジトリルートから `node workflow/scripts/check-task-gates.js` 等の必須ゲートを実行するが、
これらは正本では `SoloXP/` の外（`workflow/`）にあり、公開パッケージ（Nora-lab `tools/SoloXP`）に含まれて
いなかった。SoloXP だけを導入した利用者は必須ゲートを実行できず、実装ランが完走できない
（Nora-lab PR #25/#26 の Codex レビュー指摘）。`sync-nora-lab` が一覧のファイルを `workflow/` 配下へ
同梱するようにし、一覧の過不足を本テストで検証する。

## テストケース

| テスト | 種別 | 確認内容 |
|---|---|---|
| 一覧のファイルが正本に実在する | 正常系 | 一覧の記載ミス・正本側の削除に気づけること |
| スキル・手順書が参照する `workflow/scripts`・`workflow/lib` がすべて一覧に含まれる | 異常系（回帰防止） | 公開される `SoloXP/`・`ProcessIssue`・`ProcessCodexIssue` の Markdown から参照を拾い、同梱漏れを検出する（`docs/spec`・`docs/tests`・`docs/issues` は正本側の記録のため対象外） |
| 相対 `require` が一覧内で解決し、外部依存は Node 標準モジュールだけ | 異常系（回帰防止） | 同梱したスクリプトが公開先で `MODULE_NOT_FOUND` にならないこと |
| `sync-nora-lab` がこの一覧を同梱し、一覧ファイル自体は公開しない | 正常系 | Makefile の `WORKFLOW_FILES_LIST` と `EXCLUDE` の記載 |

## カバレッジサマリー

- 一覧の過不足・依存の閉包: 3件
- Makefile の記載: 1件
- 合計: 4件
