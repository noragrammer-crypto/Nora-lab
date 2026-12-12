# Unit Tests: Issue #7076 render-issue-archive

対象: `SoloXP/scripts/render-issue-archive.js`
テスト: `SoloXP/tests/unit/issue-7076-render-issue-archive.unit.test.js`

| 観点 | 内容 |
|---|---|
| 出力形式 | front matter・本文・コメントが `xp_issue2md` 形式で出力される（MCP形式入力） |
| 入力互換 | gh形式（`author.login`／`createdAt`）とMCP形式（`user.login`／`created_at`）で同一出力になる |
| コメント無し | 「## コメント」セクションを省略する |
| エスケープ | titleのダブルクォートをエスケープする |
| 検証 | 必須フィールド・EpicName欠落で例外 |
| CLI | JSONから `<Epic>/docs/issues/issue-N.MD` を書き出す。引数不足は exit 2 |
| スキル記載 | xp_issue2md／xp_issueArchiveFinalize（SoloXP・dotfiles）が本スクリプトを案内し自作スクリプトを禁止している |
