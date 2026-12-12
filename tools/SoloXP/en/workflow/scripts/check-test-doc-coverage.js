#!/usr/bin/env node
'use strict';

// Issue #6890: テストファイルに対応する docs/tests/{UnitTests,FunctionTests}/<module>.md の欠落を検出する。
// 使い方: node workflow/scripts/check-test-doc-coverage.js <EpicName>...
//   exit 0: 欠落なし / exit 1: 欠落あり / exit 2: 引数なし

const path = require('path');
const { checkTestDocCoverage } = require('../lib/check-test-doc-coverage');

const root = path.resolve(__dirname, '..', '..');
const epics = process.argv.slice(2);
if (epics.length === 0) {
  console.error('usage: check-test-doc-coverage.js <EpicName>...');
  process.exit(2);
}

let ng = false;
for (const epic of epics) {
  const gaps = checkTestDocCoverage(root, epic);
  if (gaps.length === 0) {
    console.log(`OK: ${epic}: テストに対応するドキュメントの欠落はありません`);
    continue;
  }
  ng = true;
  for (const g of gaps) {
    console.log(`NG: ${epic}: ${g.docDir} に未作成のドキュメント（${g.layer}、${g.missing.length}件）`);
    for (const m of g.missing) console.log(`  - ${m}.md`);
  }
}
process.exit(ng ? 1 : 0);
