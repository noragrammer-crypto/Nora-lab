# issue-3258-xp-review-workflow-mcp-normalization ユニットテスト

## テスト対象

- `SoloXP/skills/xp_review_workflow/SKILL.md`（正本。内容の静的検証）
- `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`（ミラー。正本とのバイト一致）

xp_review_workflow で、GitHub MCP から取得した結果（snake_case のフィールド名・文字列ラベル）を、
unchanged フィルタ（`in_range`）が読む前に gh CLI 形式（camelCase・`{'name': ...}`）へ正規化することを検証する（Issue #3258）。

## テストファイル

`SoloXP/tests/unit/issue-3258-xp-review-workflow-mcp-normalization.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| MCP results are normalized before the unchanged filter reads them | 正常系 | 下記をすべて検証する |

検証内容（1テスト内のアサーション）:

- `fields` … `省略` の記載がある
- 正規化コードに `'createdAt': it.get('created_at', it.get('createdAt'))` を含む
- 同様に `updatedAt` / `closedAt` / `mergedAt` の snake_case → camelCase 変換を含む
- ラベルを `{'name': l}` 形式に変換するコードを含む
- `def normalize(items):` の定義位置が `def in_range(item):` より前にある
- dotfiles ミラーが正本とバイト単位で一致する

## カバレッジサマリー

- MCP結果の正規化とミラー一致: 1件
- 合計: 1件
