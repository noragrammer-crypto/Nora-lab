# Unit Test: issue-4231 xp-review-workflow-issue-filing

対象ファイル: `SoloXP/tests/unit/issue-4231-xp-review-workflow-issue-filing.unit.test.js`
検証対象: `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`, `SoloXP/skills/xp_review_workflow/SKILL.md`

## 背景

`xp_review_workflow`（親: #3770）の終了フローを「報告のみで終了する」から「改善Issueを実際に
GitHubへ起票する」に変更する（#4231）。SKILL.mdはLLMへの指示文書でありモジュール間連携のない
単一ドキュメントのため、既存の類似パターン（#1642, #2060 等）に倣い、必須文言の有無を
正規表現でアサーションする単体テストで受け入れ条件をカバーする。

## テストケース

`dotfiles/` と `SoloXP/` の両コピーそれぞれについて（`describe.each`）:

1. 起票前の重複確認ステップが定義されている（`既存のオープンイシューに同一・類似の改善提案が無いか確認` + `search_issues`）
2. 改善Issue起票ステップが定義されている（`改善Issueを1件だけ起票` + `[改善勧告]` + `` ラベル: `bug` ``）
3. 重複が見つかった場合は新規発行しない旨が明記されている
4. 1回の実行で起票する改善Issueは最大1件という制約が維持されている
5. Issue起票後に実装へ着手しないことが明記されている
6. 旧「このスキルはファイルを変更しない。報告のみで終了する」という制約が新フローに合わせて修正されている（該当文言が存在しないことを確認）
7. 「Noraの方針・判断とコンフリクトする改善は起票しない」という既存制約が維持されている

## 実行結果（実装前、RED）

FAIL 14件 / PASS 0件（想定通りRED＝未実装）

## 実行結果（実装後、GREEN）

`SoloXP/skills/xp_review_workflow/SKILL.md`（正本）に手順6〜8（重複確認・改善Issue起票・振り返り結果報告）を
追加し、`## 制約`・`## 注意事項`を新フローに合わせて修正。`dotfiles/.claude/skills/xp_review_workflow/SKILL.md`
へ同内容を同期した結果、PASS 14件 / FAIL 0件（GREEN）。`SoloXP/tests/unit` 全体（43スイート341件）も回帰なし。
