# issue-5895-run-test-suites-e2e-exclusion ユニットテスト

## テスト対象

- `SoloXP/skills/xp_RunTestSuites/SKILL.md`
- `dotfiles/.claude/skills/xp_RunTestSuites/SKILL.md`

（内容の静的検証）

xp_RunTestSuites の回帰確認の探索対象を Unit/Functional に限り、E2E の実行は xp_RunE2ETests に委ねることを検証する
（Issue #5895。PR #5424 Codexレビュー指摘。「E2E は対象外」との記述矛盾の解消）。

## テストファイル

`SoloXP/tests/unit/issue-5895-run-test-suites-e2e-exclusion.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| 回帰確認の例に tests/e2e のテストを実行対象として挙げない | 異常系（回帰防止） | `tests/e2e/*.test` パターンが存在しないこと |
| 探索対象を Unit / Functional に限り、E2E は xp_RunE2ETests に委ねると明記する | 正常系 | `E2E`・`xp_RunE2ETests` の記載、および `E2E` と同一行に `除外` / `対象外` / `委ね` |
| dotfiles 側のスキルコピーも同じ記述である | 正常系 | dotfiles 側 SKILL.md が SoloXP 側と完全一致 |

## カバレッジサマリー

- E2E 除外の明記と複製一致: 3件
- 合計: 3件
