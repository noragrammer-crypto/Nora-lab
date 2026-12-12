# issue-1557-xp-skill-acceptance-criteria-docs ユニットテスト

## テスト対象

XPスキルの SKILL.md（内容の静的検証。`dotfiles/.claude/skills` と `SoloXP/skills` の両コピー）

- `xp_plan/SKILL.md`
- `xp_Architect/SKILL.md`
- `xp_Director/SKILL.md`（`readDirectorSpec` で runbook・SKILL.md・rationale を結合し、さらに `xp_Architect/SKILL.md` を合算して読む。#4498 で観測可能変更チェックが xp_Architect 手順0-1へ移管されたため）

XPスキルのタスク分解をユーザーストーリー軸に是正した受け入れ条件（Issue #1557）を検証する。

- xp_plan: verifies（受け入れ条件対応）の必須化
- xp_Architect: 観測可能な振る舞い変更を第一基準とした種別判定、Task直行時の E2E/spec 要否の明示判定
- xp_Director: [Task] スキップ時の観測可能変更チェックゲート、spec_update 完了の AllGREEN 前提条件化

## テストファイル

`SoloXP/tests/unit/issue-1557-xp-skill-acceptance-criteria-docs.unit.test.js`

## テストケース一覧

各 describe は `describe.each` で `dotfiles` / `SoloXP` の2ロケーションに対して実行する。

| 対象 | テストケース | 種別 | 内容 |
|---|---|---|---|
| xp_plan | タスク分解の観点に受け入れ条件対応（verifies）が必須項目として記載されている | 正常系 | `verifies`・`受け入れ条件`・`必須` の記載 |
| xp_plan | 受け入れ条件に紐づかないタスクは verifies: none（理由）と明示する旨が記載されている | 正常系 | `verifies: none` の記載 |
| xp_Architect | 種別判定の第一基準が観測可能な振る舞いの変更（受け入れ条件の有無）である | 正常系 | `第一基準` から50文字以内に `観測可能` |
| xp_Architect | Task イシューでも E2E/spec 要否を必ず明示判定し記録する旨が記載されている | 正常系 | `Task` から200文字以内に `E2E/spec 要否判定（必須）`、および `判定理由をイシューにコメントとして記録する` |
| xp_Director | [Task] スキップ時に観測可能変更チェック（軽量ゲート）を通す旨が記載されている | 正常系 | `[Task]` から100文字以内に `観測可能変更チェック` |
| xp_Director | spec_update タスクの完了が AllGREEN の前提条件として明記されている | 正常系 | `spec_update` → `完了確認` → `AllGREEN前提条件` の近接記載 |

## カバレッジサマリー

- 6ケース × 2ロケーション: 12件
- 合計: 12件
