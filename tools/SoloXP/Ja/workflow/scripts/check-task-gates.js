#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { execSync } = require('child_process');
const { TASK_TYPES, checkTaskGates, checkAllStages, renderGateTable, fetchIssueComments } = require('../lib/check-task-gates');

/**
 * 実装ランの必須ゲート確認CLI。PR発行の直前と `[ProjectStatus: Done]` 宣言の直前に実行する。
 * 結果は「完走（PR発行）」か「アボート（理由コメントのみ）」の二択（docs/autonomous-run-contract.md）。
 *
 * Usage:
 *   check-task-gates.js --comments-file=<path|-> [--task-type=normal|spec_update]
 *   check-task-gates.js --issue=<番号> [--repo=<owner/repo>] [--task-type=...]   # gh が使える環境のみ
 *   check-task-gates.js ... --require-all-stages [--implementer=codex]   # 全工程マーカーも要求（#4494。--task-type は audit-task-run.js の種別も可）
 *
 * --comments-file にはタスクイシューの全コメントJSON（MCP `issue_read get_comments` の出力、または
 * `gh issue view --json comments` の出力）を渡す。`-` で標準入力。ClaudeCode Web は gh が使えないため
 * MCPで取得したコメントをこの形で渡す。
 *
 * Exit codes:
 *   0 - pass（必須ゲートが揃っている）
 *   1 - fail（ゲート欠落・コメント取得失敗・JSON不正・引数不正。fail-closed）
 */

const KNOWN_KEYS = new Set(['commentsFile', 'issue', 'repo', 'taskType', 'implementer']);

function parseArgs(argv) {
  const result = {};
  for (const arg of argv) {
    const m = /^--([a-z-]+)=([\s\S]*)$/.exec(arg);
    if (m) {
      const key = m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (!KNOWN_KEYS.has(key)) throw new Error(`unknown argument: ${arg}`);
      result[key] = m[2];
    } else if (arg === '--require-all-stages') {
      result.requireAllStages = true;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return result;
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}

function readComments({ commentsFile, issue, repo }) {
  if (commentsFile !== undefined) {
    const raw = commentsFile === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(commentsFile, 'utf8');
    try {
      return JSON.parse(raw);
    } catch (e) {
      throw new Error(`invalid JSON in comments input: ${e.message}`);
    }
  }
  const resolvedRepo =
    repo || JSON.parse(execSync('gh repo view --json nameWithOwner', { encoding: 'utf8' })).nameWithOwner;
  return fetchIssueComments({ issueNumber: Number(issue), repo: resolvedRepo });
}

function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    fail(`${e.message} (fail-closed)`);
    return;
  }

  if (args.commentsFile === undefined && !args.issue) {
    fail(
      'Usage: check-task-gates.js --comments-file=<path|-> [--task-type=' +
        TASK_TYPES.join('|') +
        ']\n       check-task-gates.js --issue=<番号> [--repo=<owner/repo>] [--task-type=...]'
    );
    return;
  }

  let comments;
  try {
    comments = readComments(args);
  } catch (e) {
    fail(`failed to read comments (fail-closed): ${e.message}`);
    return;
  }

  const result = args.requireAllStages
    ? checkAllStages({ comments, taskType: args.taskType, implementer: args.implementer })
    : checkTaskGates({ comments, taskType: args.taskType });
  process.stdout.write(JSON.stringify(result) + '\n');
  process.stdout.write(renderGateTable(result) + '\n');

  if (result.status === 'fail') {
    fail(`実装ランの必須ゲート確認に失敗: ${result.reason}`);
    return;
  }
  process.exitCode = 0;
}

main(process.argv.slice(2));
