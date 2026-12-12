#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { checkOutcomeGate, aggregateOutcomeMetrics } = require('../lib/outcome-review');

/**
 * 親Storyの成果ゲート／計測集計CLI（#5102）。xp_Director の AllGREEN フロー（親Story手順）で、
 * main向けPR発行の直前に実行する。ClaudeCode Web は gh が使えないため、MCPで取得した親Storyの
 * 全コメントJSON（`issue_read get_comments` の出力、または `gh issue view --json comments`）を渡す。
 *
 * Usage:
 *   check-outcome.js --comments-file=<path|->            成果GREENでなければ exit 1
 *   check-outcome.js --comments-file=<path|-> --metrics  outcome-review-metrics / -feedback の集計JSONを出力（常に exit 0）
 */

function parseArgs(argv) {
  const result = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(arg);
    if (m) result[m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = m[2] === undefined ? 'true' : m[2];
  }
  return result;
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

function main(argv) {
  const args = parseArgs(argv);
  if (args.commentsFile === undefined) {
    fail('Usage: check-outcome.js --comments-file=<path|-> [--metrics]');
    return;
  }
  let comments;
  try {
    const raw = args.commentsFile === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(args.commentsFile, 'utf8');
    const parsed = JSON.parse(raw);
    comments = Array.isArray(parsed) ? parsed : parsed.comments;
  } catch (e) {
    fail(`failed to read comments (fail-closed): ${e.message}`);
    return;
  }
  if (!Array.isArray(comments)) {
    fail('comments input must be an array or {comments: []} (fail-closed)');
    return;
  }

  if (args.metrics === 'true') {
    process.stdout.write(JSON.stringify(aggregateOutcomeMetrics(comments)) + '\n');
    return;
  }

  const result = checkOutcomeGate(comments);
  process.stdout.write(JSON.stringify(result) + '\n');
  if (result.status === 'fail') fail(`成果ゲートに失敗: ${result.reason}`);
}

main(process.argv.slice(2));
