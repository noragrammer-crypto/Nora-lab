# issue-3771-auditor-green-standalone-line unit test

## Test target

- `SoloXP/skills/xp_Auditor/SKILL.md` (canonical; static validation of content)
- `SoloXP/docs/spec/xp_auditor.md` (spec)
- `hasStandaloneMarkerLine` in `workflow/lib/check-allgreen.js` (behavior of the judge)

Validates that it is specified that xp_Auditor's machine-judged markers (`[Auditor GREEN]` / `[Auditor doc OK]`) are recorded on a standalone line (Issue #3771).
In #3621, a note was continued on the same line as `[Auditor GREEN]`, so check-allgreen.js's exact line-match judgment did not recognize it as GREEN.

## Test file

`SoloXP/tests/unit/issue-3771-auditor-green-standalone-line.unit.test.js`

## Test case list

| Test case | Type | Content |
|---|---|---|
| SKILL.md specifies the standalone-line rule | Normal case | `単独行`; `[Auditor GREEN]` and `単独行` on the same line; `同じ行に` … `追加しない`; `次行以降` |
| SKILL.md has a template example that writes notes on the following lines | Normal case | Inside a code block, a `<必要な注記は次行以降に記載>` line follows the `[Auditor GREEN]` line |
| SKILL.md shows a bad example (NG example) of a same-line note | Normal case | The code block immediately after a line containing `NG` starts with `[Auditor GREEN] <text>` |
| SKILL.md's GREEN recording template is recognized as GREEN by check-allgreen's exact line-match judgment | Normal case | Extract the code block immediately after `GREEN の場合：`; `hasStandaloneMarkerLine(..., '[Auditor GREEN]')` is true |
| Output with a note on the same line is not recognized as GREEN by the judge (validation of output to be prevented) | Abnormal case | `'[Auditor GREEN] PASS: 3件'` → false, `'[Auditor GREEN]\nPASS: 3件'` → true |
| States that the same standalone-line rule also applies to [Auditor doc OK] | Normal case | `[Auditor doc OK]` and `単独行` on the same line |
| The standalone-line rule is also reflected in the spec xp_auditor.md | Normal case | `単独行` in the spec |

## Coverage Summary

- Static validation of SKILL.md content: 5 cases
- Validation of the judge's behavior: 1 case
- Reflection in the spec: 1 case
- Total: 7 cases
