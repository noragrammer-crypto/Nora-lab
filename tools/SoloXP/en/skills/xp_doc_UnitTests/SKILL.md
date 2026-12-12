---
model: sonnet
---

# XP Doc UnitTests Skill

## Command

### `xp_doc_UnitTests <epic_name>`

Generate and update UnitTest documents.

---

## Processing flow

### 1. Decide the target directory

Decide what to scan based on the following priority order (if more than one is found, use the priority found first, and check all patterns to ensure that test files existing in other layers are not missed):

| Priority | Scan target |
|--------|------------|
| 1 (preferred/backwards compatible) | `api/<EpicName>/tests/unit/` |
| 2 | `<EpicName>/tests/unit/` |
| 3 | `<EpicName>/__tests__/unit/` |
| 4 (flat layout) | Files directly under `<EpicName>/__tests__/` whose file names include `.unit.test.*` or `_unit.py` (including conventions such as `_unit_test.py`) |
| 5 (flat directly under lib, no Unit/Functional distinction) | `<EpicName>/lib/__tests__/*.test.mjs` (Fortuna, Will2Evolve, Lakshmi, etc. One test file per module, with no `.unit.test.*`/`.functional.test.*` distinction in file names). Epics matching this pattern do not generate a FunctionTests document layer (see the `xp_doc_FunctionTests` SKILL.md; tests without a Unit/Functional split are treated as UnitTests for convenience) |

The document output destination is always `<EpicName>/docs/tests/UnitTests/` (or `api/<EpicName>/docs/tests/UnitTests/` if you use `api/<EpicName>/`). When priority 5 applies, output one `<module>.md` per test file (`<module>.test.mjs`).

### 2. Scan the test code

Read all test codes to be scanned.

### 3. Generate/update documentation

- Compare with existing documents in the determined document output destination
- Update documentation for modules with changes

---

## Output

Generate `<module name>.md` in the determined document output destination.

Document contents:
-Test module/function
- Test case list (normal/abnormal)
- Coverage summary

---

## Notes

- Test code is correct. Do not modify tests based on test documentation
- HolyAutomater contains `<Epic>/__tests__/unit/` (CodeCompass etc.), `<Epic>/tests/unit/` (SoloXP),
  flat layout directly under `<Epic>/__tests__/` (m4a2md, modal, hermes, etc.), and flat layout directly under `<Epic>/lib/__tests__/`
  (Fortuna, Will2Evolve, Lakshmi, etc.; no Unit/Functional distinction). Because these four types are mixed,
  check the layout actually used in the corresponding epic before scanning.
