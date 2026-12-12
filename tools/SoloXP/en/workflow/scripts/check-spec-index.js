#!/usr/bin/env node
'use strict';

// Issue #4249: docs/spec/README.md の索引に載っていない spec ファイルを検出する。
// 使い方: node workflow/scripts/check-spec-index.js [<specDir>...]
//   引数なし: リポジトリ全体の docs/spec を走査（Nora-lab・history は除外）
//   exit 0: 未索引なし / exit 1: 未索引あり

const path = require('path');
const { checkSpecIndex } = require('../lib/check-spec-index');

const root = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2).map((a) => path.resolve(a));
const results = checkSpecIndex(root, args.length ? args : undefined);

if (results.length === 0) {
  console.log('OK: 索引に載っていない spec ファイルはありません');
  process.exit(0);
}
for (const r of results) {
  console.log(`NG: ${r.specDir}/README.md の索引に未掲載（${r.unindexed.length}件）`);
  for (const f of r.unindexed) console.log(`  - ${f}`);
}
process.exit(1);
