# issue-1292-preview-url-vercel-token ユニットテスト

## テスト対象

`xp_RunTestSuites` / `xp_RunE2ETests` の SKILL.md（内容の静的検証。dotfiles・SoloXP の両コピー）

- `dotfiles/.claude/skills/xp_RunTestSuites/SKILL.md`
- `SoloXP/skills/xp_RunTestSuites/SKILL.md`
- `dotfiles/.claude/skills/xp_RunE2ETests/SKILL.md`
- `SoloXP/skills/xp_RunE2ETests/SKILL.md`

ClaudeCode Web ブランチでのプレビューURL構築を、ブランチ名スラッグの手組み立てから
`VERCEL_TOKEN` による Vercel API ベースの解決方式に修正したことを検証する（Issue #1292）。

## テストファイル

`SoloXP/tests/unit/issue-1292-preview-url-vercel-token.unit.test.js`

## テストケース一覧

`describe.each` で上記4つの SKILL.md それぞれに以下3件を実行する（計12件）。

| テストケース | 種別 | 内容 |
|---|---|---|
| ブランチ名スラッグからの手組み立てロジック（BRANCH_SLUG）が残っていない | 異常系（回帰防止） | `BRANCH_SLUG=$(echo $BRANCH \| sed` パターンが存在しないこと |
| VERCEL_TOKEN を使った Vercel API 経由のプレビューURL解決が記載されている | 正常系 | `VERCEL_TOKEN`・`api.vercel.com/v6/deployments`・`githubCommitRef` の記載 |
| VERCEL_TOKEN が使えない場合の BASE_URL / localhost フォールバックが記載されている | 正常系 | `BASE_URL`・`localhost:3000` の記載 |

## カバレッジサマリー

- 3ケース × 4ファイル: 12件
- 合計: 12件
