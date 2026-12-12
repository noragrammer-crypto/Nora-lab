# issue-911-allgreen-auditor-flow ユニットテスト

## テスト対象

- `.claude/skills/xp_Director/SKILL.md`（`readDirectorSpec` で runbook・SKILL.md・rationale を結合）
- `.claude/skills/xp_Auditor/SKILL.md`

（内容の静的検証）

AllGREEN 後のフローを xp_Auditor の Story-level 経由に修正したことを検証する（Issue #911）。

## テストファイル

`SoloXP/tests/unit/issue-911-allgreen-auditor-flow.unit.test.js`

## テストケース一覧

### xp_Director の AllGREEN フロー

| テストケース | 種別 | 内容 |
|---|---|---|
| AllGREEN後に xp_Auditor test への委譲が記述されている | 正常系 | `AllGREEN` から300文字以内に `xp_Auditor test` |
| AllGREEN フローで xp_RunE2ETests を直接呼び出していない | 異常系（回帰防止） | 最初の `AllGREEN` から600文字の範囲に `xp_RunE2ETests` が無いこと |
| AllGREEN後は xp_Auditor に委譲して停止する記述がある | 正常系 | `AllGREEN` から500文字以内に `xp_Auditor` |

### xp_Auditor の Story-level フェーズ

| テストケース | 種別 | 内容 |
|---|---|---|
| Story-level Auditor フェーズの記述がある | 正常系 | `Story-level` / `ストーリーレベル` 等（大文字小文字無視） |
| Story-level フェーズで xp_RunE2ETests を実行する記述がある | 正常系 | `xp_RunE2ETests` |
| Story-level フェーズで xp_Reviewer を呼び出す記述がある | 正常系 | `xp_Reviewer` |
| Story-level フェーズで PR 発行の記述がある | 正常系 | `PR 発行` / `PR 作成` / `PR create` / `gh pr create` のいずれか |

beforeAll で両 SKILL.md の存在も確認する。

## カバレッジサマリー

- xp_Director AllGREEN フロー: 3件
- xp_Auditor Story-level フェーズ: 4件
- 合計: 7件
