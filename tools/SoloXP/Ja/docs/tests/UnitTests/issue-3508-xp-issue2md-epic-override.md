# issue-3508-xp-issue2md-epic-override ユニットテスト

## テスト対象

- `SoloXP/skills/xp_issue2md/SKILL.md`
- `SoloXP/skills/xp_issueArchiveFinalize/SKILL.md`

（内容の静的検証）

PR #3508（親Story #2971 の main 向けPR）への Codex レビュー指摘（P2）対応を検証する。
`xp_issueArchiveFinalize` が候補を再生成する際に `xp_issue2md <issue_number>` を引数省略で呼ぶと、
ラベルベースのエピック判定（`epic/<EpicName>` ラベル→ディレクトリ突合）が働き、候補ファイルの実際の格納先と
ラベルが食い違うケース（例: `Cowork/docs/issues/issue-596.MD` が `epic/kakuyomu-post` ラベルを持つが
`kakuyomu-post/` ディレクトリが存在しない）で迷子書き込みや無人実行の停止が起きる。
呼び出し元が特定済みの `<EpicName>` を明示的に渡し、ラベルベース再判定をスキップさせる。

## テストファイル

`SoloXP/tests/unit/issue-3508-xp-issue2md-epic-override.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| xp_issue2mdのコマンド定義がオプション引数 [EpicName] を受け付けることを明記している | 正常系 | `/xp_issue2md <issue_number> [EpicName]` の記載 |
| xp_issue2mdはEpicName明示時にラベルベース判定をスキップすることを明記している | 正常系 | `明示的に渡された場合は` から60文字以内に `行わず` |
| xp_issueArchiveFinalizeがxp_issue2mdをEpicName付きで呼び出すことを明記している | 正常系 | `xp_issue2md <issue_number> <EpicName>` の記載 |
| xp_issueArchiveFinalizeがEpicName省略時のラベル食い違いリスクに触れている | 正常系 | `ラベル` … `食い違` の記載 |

beforeAll で両 SKILL.md の存在も確認する。

## カバレッジサマリー

- エピック明示指定オプション: 4件
- 合計: 4件
