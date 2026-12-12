# issue-3771-auditor-green-standalone-line ユニットテスト

## テスト対象

- `SoloXP/skills/xp_Auditor/SKILL.md`（正本。内容の静的検証）
- `SoloXP/docs/spec/xp_auditor.md`（仕様書）
- `workflow/lib/check-allgreen.js` の `hasStandaloneMarkerLine`（判定器の挙動）

xp_Auditor の機械判定マーカー（`[Auditor GREEN]` / `[Auditor doc OK]`）を単独行で記録することの明記を検証する（Issue #3771）。
#3621 で `[Auditor GREEN]` と同じ行に注記を続けたため、check-allgreen.js の行完全一致判定で GREEN と認識されなかった。

## テストファイル

`SoloXP/tests/unit/issue-3771-auditor-green-standalone-line.unit.test.js`

## テストケース一覧

| テストケース | 種別 | 内容 |
|---|---|---|
| SKILL.md に単独行ルールが明記されている | 正常系 | `単独行`、`[Auditor GREEN]` と `単独行` の同一行記載、`同じ行に` … `追加しない`、`次行以降` |
| SKILL.md に注記を次行以降に書くテンプレート例がある | 正常系 | コードブロック内で `[Auditor GREEN]` 行の後に `<必要な注記は次行以降に記載>` 行がある |
| SKILL.md に同行注記の悪い例（NG例）が示されている | 正常系 | `NG` を含む行の直後のコードブロックが `[Auditor GREEN] <文字>` で始まる |
| SKILL.md のGREEN記録テンプレートは check-allgreen の行完全一致判定でGREENと認識される | 正常系 | `GREEN の場合：` 直後のコードブロックを抽出し、`hasStandaloneMarkerLine(..., '[Auditor GREEN]')` が true |
| 同行に注記を付けた出力は判定器がGREENと認識しない（防止すべき出力の検証） | 異常系 | `'[Auditor GREEN] PASS: 3件'` → false、`'[Auditor GREEN]\nPASS: 3件'` → true |
| [Auditor doc OK] にも同じ単独行ルールが適用される旨が明記されている | 正常系 | `[Auditor doc OK]` と `単独行` の同一行記載 |
| 仕様書 xp_auditor.md にも単独行ルールが反映されている | 正常系 | spec に `単独行` |

## カバレッジサマリー

- SKILL.md 記載の静的検証: 5件
- 判定器の挙動検証: 1件
- 仕様書反映: 1件
- 合計: 7件
