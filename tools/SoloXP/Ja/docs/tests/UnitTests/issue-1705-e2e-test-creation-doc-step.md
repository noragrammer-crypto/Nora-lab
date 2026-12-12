# issue-1705-e2e-test-creation-doc-step ユニットテスト

## テスト対象

- `xp_Director` の仕様（`readDirectorSpec` で runbook・SKILL.md・rationale を結合）の `【e2e_test_creation タスクの場合】` ブロック
- `xp_doc_E2ETests` / `xp_E2Etest` の SKILL.md（テストパス規約）
- 上記3スキルの dotfiles と SoloXP の複製同一性

xp_Director の e2e_test_creation タスクフローに、E2Eテストドキュメント生成（xp_doc_E2ETests）を呼び出す
ステップが存在することを検証するバグ再現テスト兼修正検証（Issue #1705）。修正前は
xp_E2Etest → xp_Auditor test → PR発行 のみで、ドキュメント生成ステップが欠落していた（#1696 → PR #1704 で実例確認）。

## テストファイル

`SoloXP/tests/unit/issue-1705-e2e-test-creation-doc-step.unit.test.js`

## テストケース一覧

### xp_Director の e2e_test_creation フロー（dotfiles / soloxp の2コピー）

beforeAll でブロックが空でないことも確認する。

| テストケース | 種別 | 内容 |
|---|---|---|
| xp_Auditor test による GREEN 確認ステップが存在する | 正常系 | ブロック内に `xp_Auditor test` |
| E2Eテストドキュメント生成（xp_doc_E2ETests）の呼び出しステップが存在する | 正常系（バグ再現） | ブロック内に `xp_doc_E2ETests` |
| ドキュメント生成ステップは xp_Auditor test による GREEN 確認より後に呼ばれる | 正常系 | `xp_doc_E2ETests` の出現位置が `xp_Auditor test` より後 |
| ドキュメント生成後に xp_Auditor doc によるドキュメントチェックが存在する | 正常系 | `xp_Auditor doc` の出現位置が `xp_doc_E2ETests` より後 |

### テストパス規約が api/<EpicName>/ に固定されていない（dotfiles/SoloXP の xp_doc_E2ETests・xp_E2Etest の4ファイル）

| テストケース | 種別 | 内容 |
|---|---|---|
| api/<EpicName>/tests/e2e/ という固定パス規約が残っていない | 異常系（回帰防止） | `api/<EpicName>/tests/e2e` が存在しないこと |
| api/<EpicName>/docs/tests/E2ETests/ という固定パス規約が残っていない | 異常系（回帰防止） | `api/<EpicName>/docs/tests/E2ETests` が存在しないこと |
| エピックルート直下のテストディレクトリ規約に言及している | 正常系 | `<EpicName>/tests/e2e` または `<EpicName>/__tests__/e2e` の記載 |

### dotfiles と SoloXP の複製が同一内容である

| テストケース | 種別 | 内容 |
|---|---|---|
| xp_Director | 正常系 | `dotfiles/.claude/skills/xp_Director/SKILL.md` と `SoloXP/skills/xp_Director/SKILL.md` が完全一致 |
| xp_doc_E2ETests | 正常系 | 同上（xp_doc_E2ETests） |
| xp_E2Etest | 正常系 | 同上（xp_E2Etest） |

## カバレッジサマリー

- e2e_test_creation フロー: 4ケース × 2コピー = 8件
- テストパス規約: 3ケース × 4ファイル = 12件
- 複製同一性: 3件
- 合計: 23件
