# issue-1705-e2e-test-creation-doc-step Unit Tests

## Test target

- The `【e2e_test_creation タスクの場合】` block of the `xp_Director` specification (runbook, SKILL.md, and rationale combined by `readDirectorSpec`)
- The SKILL.md of `xp_doc_E2ETests` / `xp_E2Etest` (test path conventions)
- Identity of the dotfiles and SoloXP copies of the above three skills

A bug reproduction test and fix verification (Issue #1705) that verifies that the e2e_test_creation task flow of xp_Director contains a step
that calls E2E test document generation (xp_doc_E2ETests). Before the fix, the flow was only
xp_E2Etest → xp_Auditor test → PR issuance, and the document generation step was missing (confirmed in practice in #1696 → PR #1704).

## Test file

`SoloXP/tests/unit/issue-1705-e2e-test-creation-doc-step.unit.test.js`

## Test case list

### e2e_test_creation flow of xp_Director (2 copies: dotfiles / soloxp)

beforeAll also confirms that the block is not empty.

| Test case | Type | Content |
|---|---|---|
| A GREEN confirmation step by xp_Auditor test exists | Normal | `xp_Auditor test` in the block |
| A step that calls E2E test document generation (xp_doc_E2ETests) exists | Normal (bug reproduction) | `xp_doc_E2ETests` in the block |
| The document generation step is called after the GREEN confirmation by xp_Auditor test | Normal | `xp_doc_E2ETests` appears after `xp_Auditor test` |
| A document check by xp_Auditor doc exists after document generation | Normal | `xp_Auditor doc` appears after `xp_doc_E2ETests` |

### Test path conventions are not fixed to api/<EpicName>/ (4 files: xp_doc_E2ETests and xp_E2Etest in dotfiles/SoloXP)

| Test case | Type | Content |
|---|---|---|
| The fixed path convention api/<EpicName>/tests/e2e/ does not remain | Abnormal (regression prevention) | `api/<EpicName>/tests/e2e` does not exist |
| The fixed path convention api/<EpicName>/docs/tests/E2ETests/ does not remain | Abnormal (regression prevention) | `api/<EpicName>/docs/tests/E2ETests` does not exist |
| Mentions the test directory convention directly under the epic root | Normal | Mention of `<EpicName>/tests/e2e` or `<EpicName>/__tests__/e2e` |

### The dotfiles and SoloXP copies have identical content

| Test case | Type | Content |
|---|---|---|
| xp_Director | Normal | `dotfiles/.claude/skills/xp_Director/SKILL.md` and `SoloXP/skills/xp_Director/SKILL.md` match exactly |
| xp_doc_E2ETests | Normal | Same as above (xp_doc_E2ETests) |
| xp_E2Etest | Normal | Same as above (xp_E2Etest) |

## Coverage summary

- e2e_test_creation flow: 4 cases × 2 copies = 8
- Test path conventions: 3 cases × 4 files = 12
- Copy identity: 3
- Total: 23
