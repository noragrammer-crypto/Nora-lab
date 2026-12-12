# issue-3770-xp-review-workflow-issue-filing E2E Tests

## ユーザーシナリオ概要

`xp_review_workflow` の終了フローを「報告のみで終了する」から「重複確認を経て改善Issueを自動起票する」へ
変更する（イシュー起票は最大1件・起票後に自動実装しない）。テストはSKILL.md・機能仕様書の構造・契約検証
（issue-1688等と同型のアプローチ）を採用し、SKILL.md本文の文言をそのまま`toContain`しない範囲で必須文言
の有無をアサートする。

関連イシュー: #3770 / #4231 / #4232 / #4233

## 前提条件

- `SoloXP/skills/xp_review_workflow/SKILL.md` が存在すること
- `dotfiles/.claude/skills/xp_review_workflow/SKILL.md` が存在すること（正本との同期コピー）
- `SoloXP/docs/spec/xp_review_workflow.md` が存在すること

## Given/When/Then ステップ

### 受け入れ条件1: xp_review_workflow/SKILL.md へのIssue起票工程の定義

| # | Given | When | Then |
|---|---|---|---|
| 1 | xp_review_workflow/SKILL.md を読み込む | 「起票」および発行手段（`gh issue create` / `issue_write`）の記述を検索する | 両方の記述が見つかる |
| 2 | xp_review_workflow/SKILL.md を読み込む | 起票前の重複確認の記述を検索する | 記述が見つかる |
| 3 | xp_review_workflow/SKILL.md を読み込む | 「最大1件」制約の記述を検索する | 記述が見つかる |
| 4 | xp_review_workflow/SKILL.md を読み込む | 起票後に実装へ着手しない旨の記述を検索する | 記述が見つかる |
| 5 | xp_review_workflow/SKILL.md を読み込む | 旧制約文言「このスキルはファイルを変更しない。報告のみで終了する」を検索する | 文言がそのままでは残っていない |
| 6 | xp_review_workflow/SKILL.md を読み込む | コードファイル・SKILL.md編集非対象の記述を検索する | 記述が見つかる（Issue起票のみが例外） |

### 受け入れ条件2: 正本 → dotfiles/.claude/skills/ 同期整合性

| # | Given | When | Then |
|---|---|---|---|
| 7 | 正本 `SoloXP/skills/xp_review_workflow/SKILL.md` を確認する | ファイル読み込みを試行する | ファイルが存在する |
| 8 | dotfiles版 `dotfiles/.claude/skills/xp_review_workflow/SKILL.md` を確認する | ファイル読み込みを試行する | ファイルが存在する |
| 9 | 正本とdotfiles版を読み込む | 内容を比較する | 完全一致する |

### 受け入れ条件3: 機能仕様書の整合性

| # | Given | When | Then |
|---|---|---|---|
| 10 | docs/spec/xp_review_workflow.md の存在を確認する | ファイル読み込みを試行する | ファイルが存在する |
| 11 | docs/spec/xp_review_workflow.md を読み込む | 「起票」の記述を検索する | 記述が見つかる |
| 12 | docs/spec/xp_review_workflow.md を読み込む | 旧制約文言「このスキルはファイルを変更しない。報告のみで終了する」を検索する | 文言がそのままでは残っていない |
