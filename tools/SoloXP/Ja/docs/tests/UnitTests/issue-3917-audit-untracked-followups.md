# Unit Test: issue-3917 audit-untracked-followups

対象ファイル: `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`
検証対象: `SoloXP/scripts/audit-untracked-followups.js`

## 背景

PR #3915 が「星収集自体は本タスクのスコープ外」とPR本文に明記したが、後続Issueへのリンクを欠いた
まま `[Auditor GREEN]`・マージされ、結果として KPI 効率式の入力（星数）が長期間 0 のまま残る危険が
生じた。オーナーが手動で回収Issue #3916 を起票して回収したが、同種の「スコープ外・未実装・将来対応」
の追跡漏れは再発し得る（#3917）。

## テストケース

1. 完了条件に記載された8つの対象表現（スコープ外/未実装/未対応/将来対応/別タスク/後続/TODO/FIXME）が
   `KEYWORDS` にすべて含まれる
2. 対象表現を含まない本文は検出0件・GREEN
3. 対象表現を含む行に `#<番号>` の参照がある場合はGREEN（`linked_issue`）
4. 対象表現を含む行にwaiver表現（オーナー判断）がある場合はGREEN（`waiver`）
5. issue参照もwaiver表現もない対象表現行はRED（`untracked`）
6. TODO / FIXME もキーワードとして検出される
7. `findKeywordLines` は対象表現を含む行のみを抽出し、本文全体の一般論には反応しない（誤検知抑制の確認）
8. 回帰サンプル（#3915→#3916を模したテキスト）: フォローIssue未リンクの時点ではRED（Follow-up required）
9. 回帰サンプル: 行内に既存タスク番号（#3907）が明記されている宿題はGREEN扱いになる
10. 回帰サンプル: #3916起票後に本文へフォローIssue参照を追記するとGREENになる
11. 自己参照除外: `selfIssueNumber` と一致する `#<番号>` のみの行はRED（自己参照は後続Issueとみなさない）
12. 自己参照除外: `selfIssueNumber` 未指定時は従来通り自己参照でもGREEN（後方互換）
13. 自己参照除外: `selfIssueNumber` と異なる `#<番号>` が同一行にあればGREEN（実際の後続Issue参照）
14. `hasExternalIssueRef`: 自己参照のみではfalse、外部参照があればtrue
15. waiver理由必須: waiverマーカーのみ（理由の語なし）はRED
16. waiver理由必須: waiverマーカー＋理由の語（により）があればGREEN
17. `hasRecordedWaiverReason`: マーカーのみ・理由のみではfalse、両方あればtrue

## 実行結果

- 実装前（RED phase）: `SoloXP/scripts/audit-untracked-followups.js` が未実装のため
  `Cannot find module` でスイート自体が失敗（想定通りRED）
- 初回実装後: PASS 10件 / FAIL 0件（GREEN）
- Codexレビュー指摘（PR #4254、自己参照除外・waiver理由必須の2件）反映後: PASS 17件 / FAIL 0件（GREEN）
- 既存スイートへの回帰確認: `npx jest --testPathPattern="tests/unit"`（44スイート）
  および `npx jest --testPathPattern="tests/functional"`（8スイート）ともにPASS

## Codexレビュー指摘への対応（PR #4254）

1. **P1: 自己参照が後続Issueと誤判定される** — `classifyLine`/`auditText` に `selfIssueNumber`
   オプションを追加し、対象イシュー自身の番号への `#<番号>` 参照は後続Issueへのリンクとみなさない
   よう修正（`hasExternalIssueRef`）
2. **P1: PR本文のみが監査対象で作業ログ・Auditor結果が対象外** — `xp_Auditor` SKILL.md/spec の
   手順を、PR本文と対象イシューの全コメントを連結して渡す運用に修正（スクリプト自体はテキスト入力
   を受け取るのみで変更不要、呼び出し手順側の修正）
3. **P2: waiverマーカーのみで理由未記載でもGREENになる** — `hasRecordedWaiverReason` を追加し、
   waiverマーカー（オーナー判断 等）に加えて理由の語（理由/により/のため）が同一行にあることを
   要求するよう修正

## 英語表現の検出（Nora-lab PR #26 の Codex レビュー指摘）

公開版の英語 `xp_Auditor` §2.6 は "out of scope"・"not implemented"・"follow-up" 等を対象表現として
挙げるが、スクリプトは日本語の語しか照合しておらず、英語の作業ログでは宿題を拾えなかった。
`EN_KEYWORD_RES`（単語境界付き・大文字小文字を区別しない）と、英語のwaiverマーカー（Owner decision・
intentionally not handled）・理由語（because・due to・reason・since）を追加した。

1. 英語の宿題表現で後続Issueもwaiverもない行は RED
2. 英語の宿題表現でも別Issue参照があれば GREEN
3. 英語のwaiverは理由語を伴えば GREEN、伴わなければ RED
4. 単語の一部（scoped 等）には反応しない

## 補足

`SoloXP/skills/xp_Auditor/SKILL.md` のdocモード手順2.6から本スクリプトを呼び出す運用のため、
E2E（`xp_Auditor` 自体のワークフロー結合確認）は既存の `xp_Auditor` 関連E2E/Functionalスイートで
間接的にカバーされる。本スクリプト単体としては、判定ロジックの一次選別動作をUnitで直接検証する。
