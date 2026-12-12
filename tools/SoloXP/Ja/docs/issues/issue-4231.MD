---
issue: 4231
title: "[Task] xp_review_workflowの終了フローを改善Issue自動起票に変更する"
state: closed
labels: [task, epic/SoloXP, PriorityHigh]
author: noragrammer-crypto
created_at: 2026-09-27T03:26:37Z
epic: SoloXP
---

# #4231 [Task] xp_review_workflowの終了フローを改善Issue自動起票に変更する

## 本文

## 概要

`SoloXP/skills/xp_review_workflow/SKILL.md` の終了フローを「報告のみで終了する」から
「改善Issueを実際にGitHubへ起票する」に変更する。

### 変更内容

1. 手順5「報告する」の後に、以下を追加する:
   - 既存のオープンイシューに同一・類似の改善提案が無いか確認する（`search_issues` で `label:bug` +
     改善案のキーワードを検索。`xp_Auditor`〈6節〉で確立済みの重複確認パターンを踏襲する）
   - 重複がなければ、改善Issueを1件だけ起票する
     - タイトル: `[改善勧告] <指摘の概要>`
     - ラベル: `bug`
     - 本文: 「### 一番乖離したログ」「### あるべきワークフローとの乖離内容」「### 原因SKILL」
       「### 改善案（一言）」の内容をそのまま転記する
     - `xp_Reviewer`/`xp_SecurityReviewer` で確立済みの起票フォーマット（`gh issue create` /
       `mcp__github__issue_write` フォールバック）を踏襲する
   - 重複が見つかった場合: 新規発行せず、その旨を最終報告に明記する（既存イシューへの追記コメントは不要。
     改善提案は都度内容が異なるため、`xp_Auditor`のような重複検知コメント追加は本タスクの対象外とする）
   - 起票したIssue番号（または「重複のため起票なし」）を最終報告に含めて終了する
2. `## 注意事項` の「このスキルはファイルを変更しない。報告のみで終了する」を、
   「GitHub Issueの起票のみ行い、コードファイル・SKILL.md等の編集は行わない。Issue起票後に実装へ着手しない」
   という趣旨の記述に修正する
3. `## 制約` に以下を明記する:
   - 1回の実行で起票する改善Issueは最大1件
   - 重複するIssueは起票しない
   - Issue起票後に実装へ着手しない
   - Noraの方針・判断とコンフリクトする改善は起票しない（既存の制約を維持）

## テスト方針

既存の確立されたパターン（`SoloXP/tests/unit/issue-1642-spec-update-completion-marker.unit.test.js` 等）に
倣い、`SoloXP/skills/xp_review_workflow/SKILL.md` と `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`
の両方を対象に、上記の必須文言（Issue起票ステップ・重複確認・最大1件・実装着手禁止）が存在することを
正規表現でアサーションする単体テストを追加する。

## 見積もり

1pt — SKILL.md編集 + 単体テスト追加

## 依存関係
なし（即着手可能）

## 親ストーリー
#3770

## 親ブランチ
feature/issue-3770

## コメント

### noragrammer-crypto — 2026-09-27T03:29:02Z

作業開始 2026-09-27T12:28:56+09:00
セッションURL: https://claude.ai/code/session_01KaHpjjXhTaWEGMiciU1JvP
[ProjectStatus: InProgress]

---

### noragrammer-crypto — 2026-09-27T03:30:09Z

[Tester実行中]

## テスト実行結果

### Unit Test
テストファイル: `SoloXP/tests/unit/issue-4231-xp-review-workflow-issue-filing.unit.test.js`
結果: RED 14件（`SoloXP/skills/xp_review_workflow/SKILL.md` と同期先 `dotfiles/.claude/skills/xp_review_workflow/SKILL.md` の両方に対し、未実装のため全て失敗。実装後にGREENになる想定）

命題チェック:
- [ ] 起票前の重複確認ステップが定義されている（未実装）
- [ ] 改善Issue起票ステップが定義されている（未実装）
- [ ] 重複が見つかった場合は新規発行しない旨が明記されている（未実装）
- [ ] 1回の実行で起票する改善Issueは最大1件という制約が維持されている（未実装）
- [ ] Issue起票後に実装へ着手しないことが明記されている（未実装）
- [ ] 旧「報告のみで終了する」制約が修正されている（未実装）
- [ ] Noraの方針・判断とコンフリクトする改善は起票しない制約が維持されている（未実装）

### Functional Test
スキップ: 対象がSKILL.md（LLMへの指示文書）でありモジュール間連携のない単一ファイルのテキスト変更のため、
既存の類似タスク（issue-1642等）と同様にUnit Test（テキストアサーション）のみで受け入れ条件をカバーする。

### E2E Test
スキップ: ストーリーイシューではなくタスクイシューのため対象外。

[Tester完了]

---

### noragrammer-crypto — 2026-09-27T03:30:18Z

[Implementer実行中]

---

### noragrammer-crypto — 2026-09-27T03:31:38Z

## 実装完了

変更ファイル:
- `SoloXP/skills/xp_review_workflow/SKILL.md`（正本）: 終了フローに「6. 起票前の重複確認」「7. 改善Issueを1件だけ起票する」「8. 振り返り結果を報告して終了」を追加。`## 制約`に最大1件・重複禁止・実装着手禁止を明記。`## 注意事項`の「このスキルはファイルを変更しない。報告のみで終了する」を新フローに合わせて修正。
- `dotfiles/.claude/skills/xp_review_workflow/SKILL.md`: 正本と同内容に同期（pre-pushフックでも自動同期されるが、ローカルテストのため先行して同期済み）
- `SoloXP/tests/unit/issue-4231-xp-review-workflow-issue-filing.unit.test.js`: 新規追加（両SKILL.mdコピーへの正規表現アサーション）

テスト結果:
- 単体テスト（新規）: PASS 14件 / FAIL 0件
- 単体テスト（全体回帰確認）: PASS 341件 / FAIL 0件（`SoloXP/tests/unit` 全体、既存43スイート）
- 機能テスト: スキップ（SKILL.mdはモジュール間連携のない単一ドキュメントのため対象外）

---

### noragrammer-crypto — 2026-09-27T03:32:05Z

[Auditor テスト実行中]

## /xp_RunTestSuites 結果

ブランチ: task/issue-4231-review-workflow-issue-filing

### 単体テスト
- 結果: PASS 341件 / FAIL 0件（`SoloXP/tests/unit` 全43スイート、新規追加分14件を含む）

### 機能テスト
- スキップ: 本タスクはSKILL.md（モジュール間連携のないドキュメント）のテキスト変更のみのため対象外（Tester報告どおり）

### 総合判定
- ✅ GREEN

[Auditor GREEN]
PASS: 341件 / テストコマンド: `npx jest tests/unit --no-coverage`

---

### noragrammer-crypto — 2026-09-27T03:32:14Z

[Documenter実行中]

---

### noragrammer-crypto — 2026-09-27T03:35:07Z

## ドキュメント生成完了

生成・更新したファイル:
- `SoloXP/docs/issues/issue-4231.MD`: 新規生成（`xp_issue2md`）
- `SoloXP/docs/spec/xp_review_workflow.md`: 概要・制約・「起票前の重複確認・改善Issue起票」節・MCPフォールバック・注意事項を新フローに合わせて更新
- `SoloXP/docs/tests/UnitTests/issue-4231-xp-review-workflow-issue-filing.md`: 新規生成（新規単体テストのドキュメント）

スキップ:
- `xp_doc_reference`: 対象コード（クラス・関数）なし。SKILL.mdはドキュメントのみの変更のため対象外
- `xp_doc_FunctionTests`: 本タスクはFunctionalテストを追加していないため対象外
- `xp_doc_E2ETests`: 本タスクはE2Eテスト作成タスクではないため対象外

[Documenter完了]

---

### noragrammer-crypto — 2026-09-27T03:35:47Z

[Auditor ドキュメントチェック中]

### ドキュメントチェック結果
- spec/README.md: OK（xp_review_workflow.md への索引は既存のまま整合。関連イシュー表なし）
- spec/xp_review_workflow.md: OK（概要・制約・起票前重複確認/起票手順・MCPフォールバック・注意事項を新フローに更新済み）
- reference/: OK（対象コードなし、対象外）
- issue2mdログ: OK（`SoloXP/docs/issues/issue-4231.MD` 生成済み。当初[Documenter完了]コメント反映前に生成し陳腐化していたため再取得・追記し、GitHub上のコメント数7件と一致させた）
- diffスコープ整合性: OK（`git diff --stat origin/feature/issue-3770`: 3ファイル変更（+138/-7行）+ 新規3ファイル（テスト1件・ドキュメント2件）。イシュー記載の想定範囲＝SKILL.md正本+同期コピー+specドキュメント+単体テストと一致、乖離なし）

[Auditor doc OK]
xp_Director がPRを発行します。

---

### noragrammer-crypto — 2026-09-27T03:36:43Z

[PR発行済み #4234]
PR #4234 を `--base feature/issue-3770` で発行しました（mainへは発行していません）。

作業完了 2026-09-27T12:36:37+09:00 / 所要時間: 8分
tokens: prompt=72299k completion=109k cache_read=71647k cache_creation=651k total=72408k
model: claude-sonnet-5

[ProjectStatus: Done]

---
