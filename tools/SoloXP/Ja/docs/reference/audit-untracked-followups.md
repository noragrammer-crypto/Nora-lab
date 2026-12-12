# audit-untracked-followups.js

## 概要

PR本文・作業ログ・Auditor結果に明記された「スコープ外」「未実装」「未対応」「将来対応」「別タスク」
「後続」「TODO」「FIXME」等の宿題が、後続Issue（`#<番号>` の参照）またはOwner waiver（理由を伴う
オーナー判断等の明示表現）に紐付いているかを機械的に一次選別する軽量監査ゲート（#3917）。

`xp_Auditor` の doc モード（`SoloXP/skills/xp_Auditor/SKILL.md` 手順2.6）から呼び出される。
「明示された宿題が親Storyの未達チェックリストに残る」場合のGREEN判定はGitHub側情報（親Story本文）
との突き合わせを要するため本スクリプトの責務外であり、RED判定した項目を xp_Auditor が親Storyの
完了条件と突き合わせて最終判定する。

過去に、PR #3915 が「星収集自体は本タスクのスコープ外」と明記したまま後続Issueへのリンクを欠き、
手動で回収Issue #3916 を起票し直す必要が生じた事故がある。本スクリプトはこの再発を防ぐための
一次選別を行う。

英語の作業ログ・PR本文でも同じゲートが働くよう、英語の対象表現（`out of scope`・`not implemented`・
`not handled`/`not supported`/`not addressed`・`future work`・`separate task`・`follow-up`）も、
単語境界付き・大文字小文字を区別せずに検出する（公開版の英語 `xp_Auditor` 手順2.6 が挙げる語と一致させる。
Nora-lab PR #26 Codexレビュー指摘）。

## 使用例

```bash
node SoloXP/scripts/audit-untracked-followups.js <file> <selfIssueNumber>
cat pr-and-comments.md | node SoloXP/scripts/audit-untracked-followups.js - <selfIssueNumber>
AUDIT_SELF_ISSUE=3917 node SoloXP/scripts/audit-untracked-followups.js <file>
```

監査対象テキストは PR本文単独ではなく、**対象イシューの全コメント（作業ログ・Auditor結果を含む）
と連結したもの**を渡す（PR本文のみでは Implementer/Auditor コメントにのみ記録された宿題を
見逃すため。#4254 Codexレビュー指摘）。

## パラメータ

| 引数 | 必須 | 説明 |
|---|---|---|
| `$1`（file） | 任意 | 監査対象テキスト（PR本文＋イシュー全コメント連結）のファイルパス。`-` または省略時は標準入力を読む |
| `$2`（selfIssueNumber） | 推奨 | 監査対象イシュー自身の番号。省略可能だが、省略すると自己参照（`#<自分自身の番号>`）が後続Issueへのリンクと誤判定されうる。`AUDIT_SELF_ISSUE` 環境変数でも指定可（`$2`が優先） |

## 判定ロジック

対象表現（日本語の `KEYWORDS` または英語の `EN_KEYWORD_RES`）を含む行のみを抽出し（本文全体からの一般論の拾い上げは行わない）、行ごとに
以下の優先順で判定する：

| 条件 | 判定 |
|---|---|
| 行内に `selfIssueNumber` と異なる `#<番号>` の参照がある（`selfIssueNumber` 未指定時は任意の `#<番号>`） | GREEN（`linked_issue`） |
| 行内にwaiverマーカー（`オーナー判断` / `Owner waiver` / `Owner decision` / `意図的に非対応` / `intentionally not handled` 等）**かつ**理由を示す語（`理由` / `により` / `のため` / `reason` / `because` / `due to` / `since`）がある | GREEN（`waiver`） |
| いずれも無い | RED（`untracked`） |

waiverはマーカーのみでは不十分で、理由を示す語との併記を要求する（マーカーのみだと「TODO: オーナー
判断で未対応」のような理由未記載のままGREENになってしまうため。#4254 Codexレビュー指摘）。

1件でもREDがあれば全体verdictはRED（`Follow-up required`）。

## 戻り値・出力

- 標準出力: 検出0件の場合はその旨（verdict=GREEN）、1件以上の場合は行ごとの判定結果
  （`[GREEN|RED] L<行番号> (<理由>): <該当行>`）と全体verdictを出力する
- 終了コード: `0` = 検出なし または 全件GREEN / `1` = RED項目あり（Follow-up required）

## モジュールAPI（テスト用）

`require('SoloXP/scripts/audit-untracked-followups')` で以下をエクスポートする：

- `KEYWORDS`: 日本語の対象表現の配列
- `EN_KEYWORD_RES`: 英語の対象表現の正規表現の配列
- `lineHasKeyword(line)`: 行が日本語・英語いずれかの対象表現を含むかを判定する
- `findKeywordLines(text)`: 対象表現を含む行のみを抽出する
- `hasExternalIssueRef(line, selfIssueNumber)`: 行内に `selfIssueNumber` と異なる `#<番号>` 参照があるかを判定する
- `hasRecordedWaiverReason(line)`: waiverマーカー＋理由の語が同一行にあるかを判定する
- `classifyLine(line, options)`: 1行を `{ verdict, reason }` に判定する（`options.selfIssueNumber` 指定可）
- `auditText(text, options)`: 本文全体を監査し `{ findings, redFindings, verdict }` を返す（`options.selfIssueNumber` 指定可）

## 依存関係

- 外部コマンド依存なし（Node.js標準ライブラリ `fs` のみ）
- GitHub API・`gh` CLI への依存なし（監査対象テキストはファイルまたは標準入力で渡す）
