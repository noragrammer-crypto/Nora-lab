---
model: sonnet
---

# XP Doc FunctionTests Skill

## Command

### `xp_doc_FunctionTests <epic_name>`

Generate and update FunctionalTest documentation.

---

## Processing flow

### 1. Decide the target directory

Decide what to scan based on the following priority order (if more than one is found, use the priority found first, and check all patterns to ensure that test files existing in other layers are not missed):

| Priority | Scan target |
|--------|------------|
| 1 (preferred/backwards compatible) | `api/<EpicName>/tests/functional/` |
| 2 | `<EpicName>/tests/functional/` |
| 3 | `<EpicName>/__tests__/functional/` |
| 4 (Flat layout) | Files directly under `<EpicName>/__tests__/` whose file names include `.functional.test.*` or `_functional.py` (including conventions such as `_functional_test.py`) |

The document output destination is always `<EpicName>/docs/tests/FunctionTests/` (or `api/<EpicName>/docs/tests/FunctionTests/` if you use `api/<EpicName>/`).

**Out of scope (layouts without a Unit/Functional distinction)**: Epics that use a flat `<EpicName>/lib/__tests__/*.test.mjs` layout (Fortuna, Will2Evolve, Lakshmi, etc.; one test file per module, with no `.unit.test.*`/`.functional.test.*` distinction in file names) do not get a FunctionTests documentation layer. Tests for these Epics are handled collectively as UnitTests by `xp_doc_UnitTests` (priority 5).

### 2. Scan the test code

Read all test codes to be scanned.

### 3. Generate/update documentation

- Compare with existing documents in the determined document output destination
- Update documentation for features that have changed

---

## Output

Generate `<function name>.md` in the determined document output destination.

Document contents:
- Function to be tested
- Scenario list
- Test data explanation

---

## Notes

- Test code is correct. Do not modify tests based on test documentation
- HolyAutomater mixes three layouts: `<Epic>/__tests__/functional/` (CodeCompass etc.), `<Epic>/tests/functional/` (SoloXP),
  and a flat layout directly under `<Epic>/__tests__/` (m4a2md, modal, hermes, etc.), so
  check the layout actually used in the corresponding epic before scanning. The flat layout directly under `<Epic>/lib/__tests__/`
  (Fortuna, Will2Evolve, Lakshmi, etc.; no Unit/Functional distinction) is out of scope for this skill (see the "Out of scope" section above)
