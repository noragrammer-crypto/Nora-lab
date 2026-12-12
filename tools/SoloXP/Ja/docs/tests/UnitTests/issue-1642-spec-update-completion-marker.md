# issue-1642-spec-update-completion-marker ユニットテスト

## テスト対象

`xp_Director` の仕様（`readDirectorSpec` で `docs/director-runbook.md`・SKILL.md・`docs/director-rationale.md` を結合したテキスト）

- `dotfiles/.claude/skills/xp_Director/SKILL.md`
- `SoloXP/skills/xp_Director/SKILL.md`

AllGREEN ゲートの spec_update 完了判定が、spec_update タスクが実際には出力しない `[Auditor GREEN]` を
要求していた不整合の修正を検証する（Issue #1642）。spec_update タスクは xp_doc_spec → xp_Auditor doc のみを
通過し、完了マーカーとして `[Auditor doc OK]` を出力する。

## テストファイル

`SoloXP/tests/unit/issue-1642-spec-update-completion-marker.unit.test.js`

## テストケース一覧

`describe.each` で dotfiles / soloxp の2コピーそれぞれに以下3件を実行する（計6件）。

| テストケース | 種別 | 内容 |
|---|---|---|
| spec_update タスクの完了確認セクションが存在する | 正常系 | `spec_update タスクの完了確認` の記載 |
| AllGREEN不成立判定の条件文が [Auditor doc OK] の有無を見ている（[Auditor GREEN] ではない） | 正常系・異常系（回帰防止） | 「該当タスクが存在し、コメントに `[Auditor doc OK]` がない場合」があり、`[Auditor GREEN]` 版の文言が無いこと |
| 次へ進む条件文が [Auditor doc OK] 済みを見ている（[Auditor GREEN] ではない） | 正常系・異常系（回帰防止） | 「該当タスクが存在しない、または `[Auditor doc OK]` 済みの場合のみ次へ進む」があり、`[Auditor GREEN]` 版の文言が無いこと |

## カバレッジサマリー

- 3ケース × 2コピー: 6件
- 合計: 6件
