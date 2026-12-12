#!/usr/bin/env node
'use strict';

const { execSync } = require('child_process');
const { checkBranchGuard } = require('../lib/check-branch-guard');

/**
 * 作業ブランチ／PR base ガードCLI（#4498）。実装開始前とPR発行前に実行する。
 *
 * Usage:
 *   check-branch-guard.js [--current-branch=<name>] [--parent-branch=feature/issue-N] [--pr-base=<base>]
 *
 * --current-branch 省略時は `git branch --show-current`。--parent-branch 省略時は親ブランチなし（base は main 期待）。
 * Exit codes: 0 pass / 1 fail（fail-closed）
 */
function parseArgs(argv) {
  const result = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=([\s\S]*)$/.exec(arg);
    if (m) result[m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = m[2];
  }
  return result;
}

function main(argv) {
  const args = parseArgs(argv);
  let currentBranch = args.currentBranch;
  if (currentBranch === undefined) {
    try {
      currentBranch = execSync('git branch --show-current', { encoding: 'utf8' }).trim();
    } catch (e) {
      currentBranch = '';
    }
  }
  const result = checkBranchGuard({
    currentBranch,
    parentBranch: args.parentBranch || null,
    prBase: args.prBase === undefined ? null : args.prBase,
  });
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.status === 'fail') {
    process.stderr.write(result.violations.join('\n') + '\n');
    process.exitCode = 1;
  }
}

main(process.argv.slice(2));
