# issue-1690-main-pr-body-allgreen-summary ユニットテスト

## テスト対象

- `xp_Director` の仕様（`readDirectorSpec` で runbook・SKILL.md・rationale を結合）の手順3-e-9（main向けPR発行手順）
  - `SoloXP/skills/xp_Director/SKILL.md`
  - `dotfiles/.claude/skills/xp_Director/SKILL.md`
- `SoloXP/WORKFLOW.md` の `### 6. AllGREEN チェック` 節

main 向けPRの本文に、受け入れテスト・Reviewer・SecurityReviewer・docチェック・spec_update・
サブタスクPRマージ確認の各ゲート結果を要約する必須セクションを含めることを検証する（Issue #1690）。
手順番号は #3485 で Issue Markdown finalize が手順8として挿入されたため、旧8番から9番に繰り下げられている。
7ゲート自体のチェックリスト化は #2736/#2927/#3027 で実装済み（`issue-2736-workflow-allgreen-gates` で回帰保護）であり、
本テストは「PR本文への要約セクション追加」部分のみを対象とする。

手順9の抽出は、`9. 受け入れテスト GREEN` から `→ 受け入れテスト（E2E）失敗時` の直前までを正規表現で切り出す。

## テストファイル

`SoloXP/tests/unit/issue-1690-main-pr-body-allgreen-summary.unit.test.js`

## テストケース一覧

### xp_Director 手順9（soloxp / dotfiles の2コピーに `describe.each` で実行）

| テストケース | 種別 | 内容 |
|---|---|---|
| main向けPR発行手順（9番）が抽出できる | 正常系 | 抽出結果が null でないこと |
| PR本文にAllGREENチェック結果を要約する必須セクションが明記されている | 正常系 | `## AllGREEN チェック結果` の記載 |
| 要約セクションがStory-level受け入れテスト結果に触れている | 正常系 | `Story-level` … `受け入れテスト` |
| 要約セクションがxp_Reviewer結果に触れている | 正常系 | `xp_Reviewer` |
| 要約セクションがxp_SecurityReviewer結果に触れている | 正常系 | `xp_SecurityReviewer` |
| 要約セクションがxp_Auditor doc結果に触れている | 正常系 | `xp_Auditor doc` |
| 要約セクションがxp_RunE2ETests（ゲート5）結果に触れている（#3035 Codexレビュー指摘） | 正常系 | `xp_RunE2ETests` |
| 要約セクションがspec_updateタスクの完了確認に触れている | 正常系 | `spec_update` |
| 要約セクションが全サブタスクPRマージ確認に触れている | 正常系 | `マージ確認` |

### SoloXP/WORKFLOW.md

| テストケース | 種別 | 内容 |
|---|---|---|
| AllGREENセクションが抽出できる | 正常系 | `### 6. AllGREEN チェック` 節が抽出できること |
| main向けPR本文にAllGREENチェック結果の要約セクションを含める旨が記載されている | 正常系 | `AllGREEN チェック結果` の記載 |

## カバレッジサマリー

- xp_Director 手順9: 9ケース × 2コピー = 18件
- WORKFLOW.md: 2件
- 合計: 20件
