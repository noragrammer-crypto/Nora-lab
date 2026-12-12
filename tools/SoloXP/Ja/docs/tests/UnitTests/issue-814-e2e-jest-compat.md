# issue-814-e2e-jest-compat ユニットテスト

## テスト対象

`SoloXP/tests/e2e/*.test.js`（全E2Eテストファイルのソーステキストの静的検証）

E2Eテストファイルがカスタムの `function test()` を定義していたため Jest に認識されなかったバグ（Issue #814）の
再現テスト。修正前は RED（カスタム `function test()` が存在するため FAIL）、修正後は GREEN
（describe/it に置き換えられるため PASS）となる。

## テストファイル

`SoloXP/tests/unit/issue-814-e2e-jest-compat.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| E2Eテストファイルが1件以上存在する | 正常系 | `tests/e2e` 配下の `.test.js` が1件以上 |
| `<filename>` はカスタム function test() を定義していない | 異常系（回帰防止） | E2Eファイルごとに、行頭の `function test(` 定義が無いこと |
| `<filename>` は describe()、it()、または test() を使用している | 正常系 | E2Eファイルごとに、`describe(` / `it(` / `test(` のいずれかを使用していること |

ファイルごとのテストは実行時点の `tests/e2e/*.test.js` を `forEach` で展開して生成される
（ドキュメント作成時点では18ファイル）。

## カバレッジサマリー

- E2Eファイル存在確認: 1件
- カスタム function test() 不在: E2Eファイル数分（作成時点 18件）
- Jest ネイティブ API 使用: E2Eファイル数分（作成時点 18件）
- 合計: 37件（作成時点）
