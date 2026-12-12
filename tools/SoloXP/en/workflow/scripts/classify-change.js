#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { classifyChange } = require('../lib/change-kind');

/**
 * 変更ファイル一覧（1行1パス）から適用する監査ゲート種別を判定する（#7755）。
 *
 * Usage:
 *   git diff --name-only origin/main...HEAD | node workflow/scripts/classify-change.js
 *   node workflow/scripts/classify-change.js --paths-file=<path>
 *
 * stdout: {"kind":"none|software|doc_only|both","software":[...],"documents":[...],"taskType":"normal|doc_only|null"}
 * exit 0 固定（判定のみ。ゲート判定は check-task-gates.js が担う）。
 * kind=doc_only のとき `check-task-gates.js --task-type=doc_only` を使う。none は PRゲート不要。
 */
const arg = process.argv.slice(2).find((a) => a.startsWith('--paths-file='));
const raw = fs.readFileSync(arg ? arg.slice('--paths-file='.length) : 0, 'utf8');
const result = classifyChange(raw.split('\n').map((l) => l.trim()));
const taskType = result.kind === 'doc_only' ? 'doc_only' : result.kind === 'none' ? null : 'normal';
process.stdout.write(`${JSON.stringify({ ...result, taskType })}\n`);
