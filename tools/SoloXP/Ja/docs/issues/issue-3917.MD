---
issue: 3917
title: "[Task] PR作業ログの未追跡スコープ外項目を監査する軽量ゲートを追加する"
state: closed
labels: [PriorityHigh]
author: noragrammer-crypto
created_at: 2026-09-18T01:31:12Z
epic: SoloXP
---

# #3917 [Task] PR作業ログの未追跡スコープ外項目を監査する軽量ゲートを追加する

## 本文

## 背景

PR #3915 はKPI効率式を正しくSSOT化した一方、PR本文に「星収集自体は本タスクのスコープ外」と明記していた。

これはタスク分割としては妥当だが、後続Issueが自動的には発生しないため、結果としてKPI式の入力が長期間 0 のまま残る危険がある。今回は手動で #3916 を起票したが、同じ「スコープ外・未実装・将来対応」の追跡漏れは再発し得る。

## 目的

PR・作業ログに明記された未実装事項が、親Storyの未達項目または後続Issueとして追跡されていることを確認する**軽量監査ゲート**を追加する。

品質・設計の再レビューを増やすものではない。タスク分割で生じた宿題を、Issueとして外へ出し忘れないための監査である。

## 監査対象

PR本文・作業ログ・Auditor結果に含まれる、少なくとも次の明示表現。

- `スコープ外`
- `未実装`
- `未対応`
- `将来対応`
- `別タスク`
- `後続`
- `TODO` / `FIXME`（適用範囲を限定して誤検知を抑える）

## 判定契約

| 状態 | 判定 |
| --- | --- |
| 明示された宿題が、親Storyの未達チェックリストに残る | GREEN |
| 明示された宿題に、後続Issueまたは既存Issueへのリンクがある | GREEN |
| 意図的な非対応で、Owner判断と理由が記録されている | GREEN（waiver） |
| 宿題が検出されたが、追跡先がない | RED / Follow-up required |

## 完了条件

- [ ] PR本文・作業ログから対象表現を抽出する仕組み、または定型チェックリストを定義する
- [ ] 各抽出項目について、親Story / 後続Issue / Owner waiver のいずれかへ紐付くことを検証できる
- [ ] 未追跡項目は `Follow-up required` としてPRをGREENにしない
- [ ] 既存のxp_Auditor・xp_Reviewerの責務を重複させず、監査結果を短い定型で残す
- [ ] #3915 → #3916 を回帰サンプルとしてテストまたは運用例にする
- [ ] 誤検知を減らすため、本文中の一般論だけではなく「今回の変更に関する明示的な宿題」に対象を限定する
- [ ] 監査に失敗しても、後続Issue起票またはOwner waiverで即座に解消できる運用にする

## 関連

- 発見PR: #3915
- 回収Issue: #3916
- 親Story: #3703

## 非目的

- 全PRをLLMで設計レビューし直すこと
- 「スコープ外」を禁止すること
- すべてのTODOを即時実装させること

task_type: quality_gate

## コメント

### noragrammer-crypto — 2026-09-27T11:20:51Z

作業開始 2026-09-27T20:20:28+09:00
セッションURL: https://claude.ai/code/session_018macLcBi1A6fFwvDaKWmWX
[ProjectStatus: InProgress]

## 観測可能変更チェック（[Task]スキップ判定）

対象: #3917
観測可能な振る舞いの変更: なし
理由: 本タスクはPR本文・作業ログ・Auditor結果に含まれる「スコープ外」等の明示表現を抽出し、後続Issue/親Story未達項目/Owner waiverのいずれかに紐付くかを検証する軽量監査ゲート（xp_Auditor等Solo XP運用フロー内部のチェック機構）を追加するもの。外部公開API（`/api/`配下）・UI・エンドポイント出力には一切影響しない、開発ワークフロー内部のツール追加のため「なし」と判定する。

Architectをバイパスし、単一タスクとして本イシュー自体を通常実装タスクとして処理する。

---

### noragrammer-crypto — 2026-09-27T11:23:02Z

[Tester実行中]

## テスト命題（Unit）

対象: `SoloXP/scripts/audit-untracked-followups.js`（新規予定）

- [ ] KEYWORDS に完了条件記載の8表現（スコープ外/未実装/未対応/将来対応/別タスク/後続/TODO/FIXME）が含まれる（肯定）
- [ ] 対象表現を含まない本文は検出0件・GREEN（肯定）
- [ ] 対象表現行に `#<番号>` の参照があればGREEN（linked_issue）（肯定）
- [ ] 対象表現行にwaiver表現（オーナー判断 等）があればGREEN（waiver）（肯定）
- [ ] issue参照もwaiver表現もない対象表現行はRED（untracked）（肯定）
- [ ] TODO/FIXME もキーワードとして検出される（肯定）
- [ ] findKeywordLines は対象表現を含む行のみを抽出し、本文全体の一般論には反応しない（否定＝過検知しないことの確認）
- [ ] 回帰サンプル（#3915→#3916）: フォローIssue未リンク時点ではRED（肯定）
- [ ] 回帰サンプル: 行内に既存タスク番号（#3907）が明記されている宿題はGREEN（肯定）
- [ ] 回帰サンプル: #3916起票後に本文へ参照を追記するとGREENになる（肯定）

## テスト実行結果

### Unit Test
テストファイル: `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`
結果: FAIL（RED phase・正常）— `SoloXP/scripts/audit-untracked-followups.js` が未実装のため `Cannot find module` でスイート自体が失敗。実装後に再実行する。

### Functional Test / E2E Test
スキップ: 本タスクは単一スクリプトの判定ロジック追加であり、他モジュールとの連携（Functional）・エンドユーザー向けシナリオ（E2E）は対象外（軽量ゲートの一次選別ロジック単体のため）。

---

### noragrammer-crypto — 2026-09-27T11:23:08Z

[Implementer実行中]

---

### noragrammer-crypto — 2026-09-27T11:24:40Z

[Implementer完了]

## 実装完了

変更ファイル:
- `SoloXP/scripts/audit-untracked-followups.js`（新規）: PR本文・作業ログから対象表現（スコープ外/未実装/未対応/将来対応/別タスク/後続/TODO/FIXME）を含む行を抽出し、`#<番号>` 参照またはwaiver表現（オーナー判断 等）の有無でGREEN/RED（Follow-up required）を機械判定するCLI兼モジュール。exit code 0=GREEN、1=RED
- `SoloXP/skills/xp_Auditor/SKILL.md`: docモードに「2.6. 未追跡スコープ外項目の監査（軽量ゲート、#3917）」を追加。チェック結果テンプレート・xp_DirectorへのNG返却テンプレート（`[Auditor doc NG: 未追跡スコープ外項目]`）も追加
- `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`（新規）: 判定ロジックのユニットテスト（#3915→#3916を回帰サンプルとして使用）

設計判断:
- 「親Storyの未達チェックリストに残る」場合のGREEN判定はGitHub側情報（親Story本文）との突き合わせを要するためスクリプトの責務外とし、xp_Auditor doc モードの手順として明記（スクリプトは一次選別、Auditorが最終判定）
- 誤検知抑制のため判定は「対象表現を含む行」単位に限定し、本文全体からの一般論拾い上げは行わない

テスト結果:
- 単体テスト（新規）: `SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js` — 10件 PASS
- 単体テスト（全体）: 44スイート 355件 PASS（既存スイートへの回帰なし）
- 機能テスト（全体）: 8スイート 69件 PASS（既存の想定内警告のみ、失敗なし）
- E2E: 対象外（単一スクリプトの判定ロジック追加であり、他モジュール連携・エンドユーザー向けシナリオは対象外）

---

### noragrammer-crypto — 2026-09-27T11:25:08Z

[Auditor テスト実行中]

## /xp_RunTestSuites 結果

ブランチ: claude/issue-processing-g5qbts

### 単体テスト
- 結果: PASS 355件 / FAIL 0件（44スイート、新規 `issue-3917-audit-untracked-followups.unit.test.js` 10件を含む）

### 機能テスト
- プレビューURL: 未確認（本タスクは `/api/` 配下のエンドポイント変更を伴わないSoloXP内部ツール追加のため、Vercelプレビュー疎通確認は対象外と判断）
- 結果: PASS 69件 / FAIL 0件（8スイート。既存の想定内警告出力〈nora-lab publish関連〉のみ、失敗なし）

### 総合判定
- ✅ GREEN: push 可能

---

[Auditor GREEN]
PASS: 355件（unit）+ 69件（functional） / テストコマンド: `npx jest --testPathPattern="tests/unit"` / `npx jest --testPathPattern="tests/functional"`（`SoloXP/`配下）

---

### noragrammer-crypto — 2026-09-27T11:25:14Z

[Documenter実行中]

---

### noragrammer-crypto — 2026-09-27T11:27:05Z

[Documenter完了]

## ドキュメント生成完了

生成・更新したファイル:
- `SoloXP/docs/issues/issue-3917.MD`（新規）: issue2mdログ
- `SoloXP/docs/spec/xp_auditor.md`: docモード手順に「未追跡スコープ外項目の監査（軽量ゲート、#3917）」を追加。チェック結果テンプレート・NG返却（`[Auditor doc NG: 未追跡スコープ外項目]`）も追記
- `SoloXP/docs/reference/audit-untracked-followups.md`（新規）: 実装リファレンス（判定ロジック・モジュールAPI・使用例）
- `SoloXP/docs/tests/UnitTests/issue-3917-audit-untracked-followups.md`（新規）: ユニットテストドキュメント

Functional/E2E: 本タスクでは新規のFunctional/E2Eテストを作成していない（判定ロジック単体のUnitテストのみで、xp_Auditor自体の結合動作は既存のxp_Auditor関連スイートでカバーされるため）ため、対応するテストドキュメントは生成していない。

---

### noragrammer-crypto — 2026-09-27T11:27:08Z

[Auditor ドキュメントチェック中]

---

### noragrammer-crypto — 2026-09-27T11:27:46Z

### ドキュメントチェック結果
- spec/README.md: OK（新規spec追加なし。既存 `xp_auditor.md` へのリンクは変更なし）
- spec/xp_auditor.md: OK（doc モード手順に「未追跡スコープ外項目の監査」を追加、テンプレート・NG返却も整合）
- reference/: OK（`audit-untracked-followups.md` 新規。判定ロジック・モジュールAPI・使用例を記載）
- issue2mdログ: OK（`SoloXP/docs/issues/issue-3917.MD` 存在。コメント最新化済み）
- diffスコープ整合性: OK（`git diff --stat origin/main` + 新規ファイル一覧: `SoloXP/scripts/audit-untracked-followups.js`・`SoloXP/tests/unit/issue-3917-audit-untracked-followups.unit.test.js`・`SoloXP/docs/issues/issue-3917.MD`・`SoloXP/docs/reference/audit-untracked-followups.md`・`SoloXP/docs/tests/UnitTests/issue-3917-audit-untracked-followups.md`（新規）、`SoloXP/skills/xp_Auditor/SKILL.md`・`SoloXP/docs/spec/xp_auditor.md`（更新）。すべてイシュー記載の想定範囲＝監査ゲートスクリプト＋SKILL/spec統合＋テスト＋issue2md/reference/UnitTestsドキュメントと一致し、想定外ディレクトリへの変更・大量削除はなし）
- 未追跡スコープ外項目: OK（本PRの変更内容自体に「スコープ外」等の未追跡表現なし。自己適用チェックも兼ねて確認済み）

[Auditor doc OK]
xp_Director がPRを発行します。

---

### noragrammer-crypto — 2026-09-27T11:28:35Z

[PR発行済み #4254]

作業完了 2026-09-27T20:27:50+09:00 / 所要時間: 約7分
tokens: prompt=24103k completion=67k cache_read=23739k cache_creation=364k total=24170k
model: claude-sonnet-5

[ProjectStatus: Done]

---

### noragrammer-crypto — 2026-09-27T11:34:14Z

[PR #4254 Codexレビュー対応済み]

PR #4254 へのChatGPT Codex自動レビューでP1×2・P2×1の指摘を受け、修正・push済み：
1. P1: 自己参照（`#<監査対象イシュー番号自身>`）を後続Issueと誤判定 → `selfIssueNumber` オプションで除外
2. P1: PR本文のみが監査対象で作業ログ・Auditor結果が対象外 → xp_Auditor手順を「PR本文+イシュー全コメント」連結に修正
3. P2: waiverマーカーのみで理由未記載でもGREEN → 理由の語（理由/により/のため）の併記を必須化

ユニットテスト17件PASS（44スイート362件・全体回帰なし）。各指摘へPR上で個別返信済み。

---
