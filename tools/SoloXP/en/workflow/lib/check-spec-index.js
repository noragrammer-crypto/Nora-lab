'use strict';

// Issue #4249: 索引（README.md）に載っていない spec ファイルは、索引駆動の xp_doc_spec から
// 構造的に漏れて静かに陳腐化する。docs/spec/ 配下で README.md の索引にリンクされていない
// .md ファイルを検出する。

const fs = require('fs');
const path = require('path');

const MARKDOWN_LINK_RE = /\[[^\]]*\]\(([^)\s]+)[^)]*\)/g;
const SKIP_DIRS = new Set(['node_modules', '.git', 'Nora-lab', 'history']);

function listMarkdownFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...listMarkdownFiles(fullPath));
    else if (entry.isFile() && /\.md$/i.test(entry.name)) results.push(fullPath);
  }
  return results;
}

/** root 配下の `docs/spec` ディレクトリ（README.md を持つもの）を列挙する。 */
function findSpecDirs(root) {
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.name === 'spec' && path.basename(dir) === 'docs') {
        if (fs.existsSync(path.join(full, 'README.md'))) found.push(full);
        continue;
      }
      walk(full);
    }
  };
  walk(root);
  return found.sort();
}

/** specDir の README.md からリンクされていない .md（README.md 自身を除く）を返す。 */
function findUnindexedSpecFiles(specDir) {
  const readme = fs.readFileSync(path.join(specDir, 'README.md'), 'utf8');
  // 「仕様書一覧」を持つREADMEでは、表外の参照リンクを索引として扱わない。
  // 一覧見出しのない既存READMEは従来どおり全文リンクを許容する。
  const lines = readme.split(/\r?\n/);
  const heading = lines.findIndex((line) => /^## 仕様書一覧\s*$/.test(line));
  let indexText = readme;
  if (heading !== -1) {
    const section = lines.slice(heading + 1);
    const end = section.findIndex((line) => /^#{1,6}\s+/.test(line) || /^---+\s*$/.test(line));
    indexText = (end === -1 ? section : section.slice(0, end))
      .filter((line) => /^\s*\|.*\|\s*$/.test(line))
      .join('\n');
  }
  const linked = new Set();
  let m;
  MARKDOWN_LINK_RE.lastIndex = 0;
  while ((m = MARKDOWN_LINK_RE.exec(indexText)) !== null) {
    const target = m[1].split('#')[0];
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    linked.add(path.resolve(specDir, decodeURIComponent(target)));
  }
  return listMarkdownFiles(specDir)
    .filter((f) => path.relative(specDir, f) !== 'README.md')
    .filter((f) => !linked.has(path.resolve(f)))
    .map((f) => path.relative(specDir, f))
    .sort();
}

/** root 配下の全 spec ディレクトリを検査し、未索引ファイルのある領域を返す。 */
function checkSpecIndex(root, specDirs = findSpecDirs(root)) {
  return specDirs
    .map((dir) => ({ specDir: path.relative(root, dir), unindexed: findUnindexedSpecFiles(dir) }))
    .filter((r) => r.unindexed.length > 0);
}

module.exports = { findSpecDirs, findUnindexedSpecFiles, checkSpecIndex };
