# issue-2817-allgreen-e2e-ownership-precedence ユニットテスト

## テスト対象

- `xp_Director` の仕様（`readDirectorSpec` で runbook・`SoloXP/skills/xp_Director/SKILL.md`・rationale を結合）の
  手順3-e AllGREEN フロー節（`e.【参考` から次の `### ` / `## ` 見出しの直前まで）
- `SoloXP/WORKFLOW.md` の AllGREEN ゲート一覧の `xp_RunE2ETests` 項目

AllGREEN フローの step5（`xp_RunE2ETests` 再実行。所有権の概念を持たない raw な PASS/FAIL 判定）が、
#2807/#2809 で実装済みの所有権判定（他ストーリー所有の既存REDでは `[Auditor GREEN]`）を無視し、
相互ロックを再現し得る問題のバグ再現テスト（Issue #2817。元は PR #2816 への Codex レビュー指摘）。

PR #3399 への Codex レビュー指摘も追加で検証する。

- P1: 手順1で既に所有権判定済み（他ストーリー所有と確認済み）のREDと一致する場合に限り非ブロックとし、
  一致しない新規FAILは手順1（xp_Auditor test）の再実行に差し戻す
- P2: `SoloXP/WORKFLOW.md` の AllGREEN ゲート一覧も同じ所有権優先の条件付き記述にする

## テストファイル

`SoloXP/tests/unit/issue-2817-allgreen-e2e-ownership-precedence.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| AllGREENフローのセクションが抽出できる | 正常系 | 抽出結果が空でないこと |
| step5（xp_RunE2ETests）の記述に、所有権判定を持たないため raw FAIL を返し得る旨の注記がある | 正常系 | `` `xp_RunE2ETests` `` から200文字以内に `所有権` と `raw` または `生の` |
| step5単独のraw FAILのみを理由にAllGREENを否定しないと明記している | 正常系 | `raw FAIL` … `AllGREEN` … `否定しない` / `見送らない` |
| step8の実行条件が、受け入れテストGREENは手順1の所有権判定済み結果を指すと明記している | 正常系 | `受け入れテスト GREEN` から200文字以内に `手順1` と `所有権判定済み` |
| （P1）step5が、手順1で既に所有権判定済みのREDと一致する場合に限り非ブロックとする条件を明記している | 正常系 | step5 から400文字以内に `一致する場合に限り` |
| （P1）step5が、手順1のRED一覧と一致しない新規FAILは手順1の再実行に差し戻すと明記している | 異常系の扱い | step5 から600文字以内に `一致しない新規` と `xp_Auditor test` … `再実行` |
| （P1）step8も、手順1のRED一覧と一致しない新規FAILの場合は条件不成立とする旨を明記している | 異常系の扱い | `受け入れテスト GREEN` から400文字以内に `一致しない新規` |
| （P2）WORKFLOW.mdのxp_RunE2ETestsゲート項目が抽出できる | 正常系 | 番号付き項目「N. `xp_RunE2ETests`」から400文字が抽出できること |
| （P2）WORKFLOW.mdのxp_RunE2ETestsゲート項目が所有権判定を持たない参考情報である旨を明記している | 正常系 | 項目内に `所有権` |
| （P2）WORKFLOW.mdのxp_RunE2ETestsゲート項目が、一致しない新規FAILは不成立とする旨を明記している | 異常系の扱い | 項目内に `一致しない新規` |

## カバレッジサマリー

- AllGREENフロー基本: 4件
- Codexレビュー指摘P1: 3件
- Codexレビュー指摘P2（WORKFLOW.md）: 3件
- 合計: 10件
