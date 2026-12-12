# issue-4552-auditor-regression-scope ユニットテスト

## テスト対象

- `SoloXP/skills/xp_RunTestSuites/SKILL.md`
- `SoloXP/skills/xp_Auditor/SKILL.md`
- `SoloXP/docs/spec/xp_auditor.md`

（内容の静的検証）

対応テストが無い変更（docs-only・raw層等）でも、周辺の既存テストによる回帰確認で `[Auditor GREEN]` を
判定できることの明記を検証する（Issue #4552）。raw層の脚注URL差し替えで「対応テストなし」を理由に
自動ランがアボートしたが、実際には `Fortuna/lib/__tests__/` に既存テストがあり回帰確認で足りた事例が発端。

## テストファイル

`SoloXP/tests/unit/issue-4552-auditor-regression-scope.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| xp_RunTestSuites は「対応テストなし」でも周辺テストの回帰確認を行うと定める | 正常系 | `回すテストの範囲（回帰確認）`・`壊していないことの確認`・`__tests__`・`1本も見つからない場合のみ` の記載 |
| xp_Auditor は対応テストなしを理由にアボートせず、回帰確認の全PASSで GREEN を記録すると定める | 正常系 | `対応テストが無い変更`・`回すテストの範囲（回帰確認）`・``全PASSなら `[Auditor GREEN]` を記録し`` の記載 |
| spec にも同じ扱いが記載されている（コードとドキュメントの同時更新） | 正常系 | `対応テストが無い変更の扱い（回帰確認）` の記載 |

## カバレッジサマリー

- 回帰確認スコープの明記: 3件
- 合計: 3件
