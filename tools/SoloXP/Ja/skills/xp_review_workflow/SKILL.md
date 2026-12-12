---
model: sonnet
---

# XP Review Workflow Skill

## コマンド

### `/xp_review_workflow`

直近1週間分のイシュー・PRログを読み込み、
「あるべきワークフロー（期待達成条件）」と**一番乖離したログ**を1件だけ特定し、
改善項目として報告する。
改善案も一言で添える。

---

## 制約

- Noraの方針・判断とコンフリクトする改善は起票しない
- あくまで「Claude が働きやすくなる書き方の改善」にとどめる
- 指摘は**1つだけ**。複数列挙しない
- 1回の実行で起票する改善Issueは最大1件
- 重複するIssueは起票しない
- Issue起票後に実装へ着手しない

---

## ワークフロー期待達成条件（正常完了条件）

各スキルの正常完了条件（期待達成条件）を以下に定義する。
これを「あるべきワークフロー」の基準とし、満たされていないログを「逸脱ログ」として扱う。

| スキル | 期待達成条件（正常完了コメントパターン） |
|---|---|
| xp_Architect | `[Architect完了]` または サブイシュー発行コメントあり |
| xp_Tester | `[Tester完了]` |
| xp_Implementer | `[Implementer完了]` |
| xp_Auditor (test) | `[Auditor GREEN]` |
| xp_Auditor (doc) | `[PR発行済み #\d+]` |
| xp_Documenter | `[Documenter完了]` |

---

## 動作手順

### 1. 直近1週間のイシュー・PRログを取得

```bash
SINCE=$(date -d '7 days ago' +%Y-%m-%d)

# イシュー一覧（全件取得してから日付フィルタする）
gh issue list --repo noragrammer-crypto/HolyAutomater \
  --state all --limit 200 \
  --json number,title,labels,comments,body,createdAt,closedAt,updatedAt \
  > /tmp/xp_review_issues.json

# PR一覧
gh pr list --repo noragrammer-crypto/HolyAutomater \
  --state all --limit 200 \
  --json number,title,labels,comments,body,createdAt,closedAt,updatedAt,mergedAt \
  > /tmp/xp_review_prs.json
```

`gh` が使えない場合（ClaudeCodeWeb等）は、`gh issue list` を `mcp__github__list_issues`（owner, repo,
`fields` は省略して全フィールド取得〈`closed_at` を含めるため。`fields` で絞ると `closed_at` が
返らずクローズ日時フィルタが機能しなくなる〉、`state` も省略して全件対象、`pageInfo.hasNextPage` に
応じて `after` でページングして200件相当まで取得）に、`gh pr list` を `mcp__github__list_pull_requests`
（owner, repo, state: `all`、`fields` は同様に省略、`page`/`perPage` でページング）にフォールバックする。

**MCPレスポンスは後続のPython処理が読む `gh --json` 形式と異なるため、/tmpファイルへ保存する前に
以下の正規化を行う（Codexレビュー指摘・#3258。単に生のMCPレスポンスを保存すると、`created_at`/
`updated_at` しか無く `createdAt`/`updatedAt` を読む `in_range()` が常にFalseを返し、労働時間集計
イシュー・PRが1件もヒットしなくなる）：**

```python
def normalize(items):
    out = []
    for it in items:
        labels = [{'name': l} if isinstance(l, str) else l for l in it.get('labels', [])]
        out.append({
            **it,
            'createdAt': it.get('created_at', it.get('createdAt')),
            'updatedAt': it.get('updated_at', it.get('updatedAt')),
            'closedAt': it.get('closed_at', it.get('closedAt')),
            'mergedAt': it.get('merged_at', it.get('mergedAt')),
            'labels': labels,
        })
    return out
```

MCPで取得した issues / prs のリストをこの `normalize()` に通した結果を `/tmp/xp_review_issues.json` /
`/tmp/xp_review_prs.json` に保存し、以降のPython処理（`in_range()` 等）は無改変のまま使う
（`xp_issue2md`〈#3204〉で確立したフィールド正規化パターンに準拠する。#3217, #3258）。

```bash
python3 -c "
import sys, json, datetime
since = datetime.datetime.fromisoformat('${SINCE}T00:00:00+00:00')

def in_range(item):
    for k in ('createdAt', 'updatedAt', 'closedAt'):
        v = item.get(k)
        if v and datetime.datetime.fromisoformat(v.replace('Z', '+00:00')) >= since:
            return True
    return False

issues = json.load(open('/tmp/xp_review_issues.json'))
prs = json.load(open('/tmp/xp_review_prs.json'))

xp_issues = [i for i in issues if in_range(i) and (
    '[Story]' in i['title'] or '[Task]' in i['title'] or '[Bug]' in i['title'] or
    any(l['name'].startswith('epic/') for l in i['labels'])
)]
xp_prs = [p for p in prs if in_range(p)]

print(json.dumps({'issues': xp_issues, 'prs': xp_prs}, ensure_ascii=False, indent=2))
"
```

### 2. 実際の進行をワークフローにマッピング

取得したイシュー・PRのコメント／本文（`Closes #N` 等）から、各イシューが
期待達成条件の表に沿って Architect → Tester → Implementer → Auditor → PR発行 → クローズ
の順に進行したかを確認する。

確認observationの例：
- `[Tester完了]` の後に `[Implementer完了]` が記録されていないイシュー
- `[Implementer完了]` の後に `[Auditor GREEN]` が記録されていないイシュー
- 同じフェーズが3回以上繰り返されているイシュー（差し戻しループ）
- `[Auditor GREEN]` なしにPRが発行（mergedAt あり、または`[PR発行済み]`）されているイシュー
- PRが存在するのに紐づくイシューに完了コメントが記録されていない
- Claude がコメントで「判断に迷った」「確認が必要だった」と記録している箇所
- 同じ処理を複数のスキルが重複して行っている箇所

### 3. 一番乖離したログを1件特定

複数の逸脱が見つかっても、**あるべきワークフローとの乖離が最も大きい1件**だけを選ぶ。
この工程は、あるべきワークフローから逸脱したイシューを特定するステップでもある。

選定基準（優先順）:
1. 期待達成条件からの逸脱度が大きい（フェーズ丸ごと欠落・繰り返しループ等）
2. 再現性が高い（同種の乖離が複数ログで起きている）
3. 定義ファイルへの小さな修正で解決できる
4. Noraの意図・方針に反しない改善である

**候補が1件も見つからない場合（該当するXPログ自体がない、または逸脱が1件も検出されない場合）**:
事実に基づかない改善案を捏造してはならない。手順4以降（原因SKILL特定・報告・重複確認・Issue起票）
はすべてスキップし、「直近1週間に該当するXPログなし」または「逸脱ログなし」として振り返り結果を
報告して終了する（Issueは起票しない）。

### 4. 原因SKILLの特定

選んだ1件について、どの SKILL.md の定義が問題だったかを特定する（原因SKILL特定）。

確認手順:
1. 乖離が発生したフェーズ（どのスキルのコメントの後で問題が起きたか）を特定する
2. そのフェーズを担当するスキル（原因SKILL）の SKILL.md を確認する
3. 曖昧な指示・欠如している前提・矛盾する記述がないかを探す

```
原因SKILL候補の例:
- xp_Director: ルーティング・フロー制御の問題
- xp_Tester: テスト作成・スキップ判定の問題
- xp_Implementer: 実装範囲・着手条件の問題
- xp_Auditor: GREEN/RED判定・PR発行の問題
```

### 5. 報告する

以下のフォーマットで出力する:

```
## ワークフロー振り返り（直近1週間）

### 一番乖離したログ
#<番号> <タイトル>（Issue / PR）

### あるべきワークフローとの乖離内容
<期待達成条件のどこから外れたか / 何が起きたか>

### 原因SKILL
<スキル名>の「<セクション名>」

### 改善案（一言）
<どう書き直せばよいか>
```

### 6. 起票前の重複確認

改善Issueを起票する前に、既存のオープンイシューに同一・類似の改善提案が無いか確認する
（`search_issues` の `label:bug` + 改善案のキーワードで検索。`xp_Auditor`〈6節〉で確立済みの
重複確認パターンを踏襲する）。

```bash
gh issue list --repo <owner>/<repo> --state open --label bug --search "<改善案のキーワード>"
```

`gh` が使えない場合（ClaudeCodeWeb等）は `mcp__github__search_issues`
（query: `repo:<owner>/<repo> is:issue is:open label:bug <改善案のキーワード>`）にフォールバックする。

**重複が見つかった場合**: 新規発行せず、その旨を最終報告に明記する（既存イシューへの追記コメントは
不要。改善提案は都度内容が異なるため、重複検知コメントの追加は本スキルの対象外とする）。

**重複が見つからない場合**: 手順7へ進み、改善Issueを起票する。

### 7. 改善Issueを1件だけ起票する

重複が見つからなかった場合、手順5で作成した改善案の内容で改善Issueを1件だけ起票する。

- タイトル: `[改善勧告] <指摘の概要>`
- ラベル: `bug`
- 本文: 手順5の報告フォーマットの内容をそのまま転記する

**⚠️ シェル展開回避（必須）**: タイトル・本文はイシューログから転記した任意のテキストであり、
`$()` ・バッククォート・引用符を含み得る。ダブルクォートで直接展開すると Bash のコマンド置換が
実行され、ログ内容次第でコマンドインジェクションが成立する（Codexレビュー指摘・PR #4237）。
本文は必ず一時ファイル経由の `--body-file` で渡し、シェル展開に一切触れさせないこと：

```bash
BODY_FILE=$(mktemp)
cat > "$BODY_FILE" <<'IMPROVEMENT_BODY'
<手順5の報告フォーマットの内容をそのまま転記>
IMPROVEMENT_BODY

gh issue create \
  --repo <owner>/<repo> \
  --title "[改善勧告] <指摘の概要>" \
  --body-file "$BODY_FILE" \
  --label "bug"

rm -f "$BODY_FILE"
```

タイトルの `<指摘の概要>` 部分にも同様にシェル展開されうる文字が含まれ得るため、疑わしい場合は
簡潔な要約に丸めるか、同様に `--title-file` 相当の安全な受け渡し手段がないか `gh issue create --help`
で確認すること。

`gh` が使えない場合（ClaudeCodeWeb等）は `mcp__github__issue_write`（owner, repo, method: `create`,
title, body, labels: [`bug`]）にフォールバックする（`xp_Reviewer`/`xp_SecurityReviewer` で確立済みの
起票フォーマットを踏襲する。MCP経由はシェル展開を経由しないため本注意事項の対象外）。

**1回の実行で起票する改善Issueは最大1件。Issue起票後に実装へは着手しない。**

### 8. 振り返り結果を報告して終了

起票したIssue番号（または「重複のため起票なし」）を最終報告に含めて終了する:

```
## 振り返り結果

起票Issue: #<番号>（または「重複のため起票なし: 既存 #<番号>」）
```

---

## 注意事項

- 指摘は事実ベースで。ログに記録がない推測は含めない
- 対象は直近1週間分のログに限定する（古いログは対象外）
- 改善案はスキル定義の「書き方」の修正であること（実装変更・方針変更を提案しない）
- GitHub Issueの起票のみ行い、コードファイル・SKILL.md等の編集は行わない。Issue起票後に実装へ着手しない
