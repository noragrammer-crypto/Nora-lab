# Unit Tests: Issue #7076 render-issue-archive

Target: `SoloXP/scripts/render-issue-archive.js`
Test: `SoloXP/tests/unit/issue-7076-render-issue-archive.unit.test.js`

| Aspect | Content |
|---|---|
| Output format | Front matter, body, and comments are output in the `xp_issue2md` format (MCP-format input) |
| Input compatibility | gh format (`author.login`/`createdAt`) and MCP format (`user.login`/`created_at`) produce identical output |
| No comments | Omits the "## コメント" section |
| Escaping | Escapes double quotes in the title |
| Validation | Throws on missing required fields or a missing EpicName |
| CLI | Writes `<Epic>/docs/issues/issue-N.MD` from JSON. Missing arguments → exit 2 |
| Skill text | xp_issue2md / xp_issueArchiveFinalize (SoloXP and dotfiles) point to this script and forbid writing your own script |
