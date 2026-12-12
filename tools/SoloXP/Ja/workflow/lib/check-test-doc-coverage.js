'use strict';

// Issue #6890: 「テストはあるのに docs/tests/ のドキュメントが無い」欠落を機械検出する。
// xp_Auditor(doc) の既存チェックは生成済みドキュメントの質しか見ないため、
// xp_doc_UnitTests / xp_doc_FunctionTests の走査パターン表と同じ規則でテストファイルを列挙し、
// 対応する <module>.md が docs/tests/UnitTests|FunctionTests に存在するかを突き合わせる。

const fs = require('fs');
const path = require('path');

const TEST_FILE_RE = /\.(test|spec)\.(m?js|cjs|ts|tsx)$|_test\.py$|^test_.+\.py$|\.test\.sh$/;

function listFiles(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
}

function listFilesRecursive(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    if (e.isDirectory()) out.push(...listFilesRecursive(path.join(dir, e.name)).map((f) => path.join(e.name, f)));
    else if (e.isFile()) out.push(e.name);
  }
  return out;
}

/** テストファイル名から <module> 名を導出する（unit/functional の区別接尾辞も除去）。 */
function moduleName(file) {
  const base = path.basename(file);
  return base
    .replace(/\.(unit|functional)\.test\.(m?js|cjs|ts|tsx)$/, '')
    .replace(/\.(test|spec)\.(m?js|cjs|ts|tsx)$/, '')
    .replace(/\.test\.sh$/, '')
    .replace(/_(unit|functional)(_test)?\.py$/, '')
    .replace(/_test\.py$/, '')
    .replace(/^test_(.+)\.py$/, '$1');
}

/**
 * Epic の層ごとのテストファイルを列挙する。xp_doc_UnitTests / xp_doc_FunctionTests の走査パターン表と対応。
 * 戻り値: { baseDir, unit: [file], functional: [file], flat: boolean }
 */
function collectTests(root, epic) {
  const candidates = [path.join('api', epic), epic];
  const unit = [];
  const functional = [];
  let flat = false;
  let baseDir = null;

  for (const rel of candidates) {
    const base = path.join(root, rel);
    if (!fs.existsSync(base)) continue;
    const before = unit.length + functional.length;

    // 優先度1〜3: tests/unit, tests/functional, __tests__/unit, __tests__/functional
    for (const dir of ['tests', '__tests__']) {
      for (const f of listFilesRecursive(path.join(base, dir, 'unit'))) if (TEST_FILE_RE.test(f)) unit.push(f);
      for (const f of listFilesRecursive(path.join(base, dir, 'functional'))) {
        if (TEST_FILE_RE.test(f)) functional.push(f);
      }
    }
    // 優先度4: __tests__ 直下フラット（.unit.test.* / .functional.test.* / _unit.py 等）
    for (const f of listFiles(path.join(base, '__tests__'))) {
      if (/\.unit\.test\.|_unit(_test)?\.py$/.test(f)) unit.push(f);
      else if (/\.functional\.test\.|_functional(_test)?\.py$/.test(f)) functional.push(f);
    }
    // 優先度5: lib/__tests__ 直下フラット（Unit/Functional 区別なし → UnitTests 扱い、FunctionTests 層は無し）
    for (const f of listFiles(path.join(base, 'lib', '__tests__'))) {
      if (/\.test\.mjs$/.test(f)) {
        unit.push(f);
        flat = true;
      }
    }
    if (unit.length + functional.length > before && !baseDir) baseDir = base;
  }
  return { baseDir: baseDir || path.join(root, epic), unit, functional, flat };
}

/** ドキュメント出力先（api/<Epic>/ 配下にテストがあれば api/ 側、なければ <Epic>/ 側）。 */
function docsDir(root, epic, layer) {
  const sub = layer === 'unit' ? 'UnitTests' : 'FunctionTests';
  const apiBase = path.join(root, 'api', epic);
  const epicBase = path.join(root, epic);
  const base = fs.existsSync(path.join(apiBase, 'docs', 'tests')) ? apiBase : epicBase;
  return path.join(base, 'docs', 'tests', sub);
}

function listDocModules(dir) {
  return new Set(
    listFilesRecursive(dir)
      .filter((f) => /\.md$/i.test(f) && path.basename(f).toLowerCase() !== 'readme.md')
      .map((f) => path.basename(f).replace(/\.md$/i, '').toLowerCase()),
  );
}

/**
 * Epic のテスト→ドキュメント欠落を返す。
 * 戻り値: [{ epic, layer, docDir, missing: [module] }]（欠落のある層のみ）
 */
function checkTestDocCoverage(root, epic) {
  const { unit, functional } = collectTests(root, epic);
  const gaps = [];
  for (const [layer, files] of [['unit', unit], ['functional', functional]]) {
    if (files.length === 0) continue;
    const dir = docsDir(root, epic, layer);
    const docs = listDocModules(dir);
    const modules = [...new Set(files.map(moduleName))].sort();
    const missing = modules.filter((m) => !docs.has(m.toLowerCase()));
    if (missing.length > 0) {
      gaps.push({ epic, layer, docDir: path.relative(root, dir), missing });
    }
  }
  return gaps;
}

module.exports = { collectTests, checkTestDocCoverage, moduleName };
