#!/usr/bin/env node
'use strict';

/**
 * render-issue-archive.js — Issue Markdown（`<Epic>/docs/issues/issue-N.MD`）を決定的に生成する（Issue #7076）
 *
 * 背景: ClaudeCode Web では `gh issue view` が GraphQL 403 で失敗し、MCP フォールバック経路の
 * Markdown 整形をLLMが自作スクリプトで代行しようとして自動判定に拒否された。
 * 本スクリプトは取得手段（gh / GitHub MCP / REST）に依存しない整形のみを担う。取得はしない。
 *
 * 使い方:
 *   node SoloXP/scripts/render-issue-archive.js <EpicName> <input.json|-> [--root <dir>]
 *
 * 入力JSON: { "issue": {...}, "comments": [...] }
 *   issue: number,title,body,state,labels,(created_at|createdAt),(user.login|author.login)
 *   comments[]: body,(user.login|author.login),(created_at|createdAt)
 *   labels は文字列配列・オブジェクト配列（.name）のどちらも可。
 */

const fs = require('fs');
const path = require('path');

function login(o) {
  return (o && ((o.user && o.user.login) || (o.author && o.author.login))) || 'unknown';
}

function renderIssueMarkdown(input, epic) {
  const issue = input && input.issue;
  if (!issue || issue.number == null || typeof issue.title !== 'string') {
    throw new Error('issue.number と issue.title は必須です');
  }
  if (!epic || typeof epic !== 'string') throw new Error('EpicName は必須です');
  const comments = Array.isArray(input.comments) ? input.comments : [];
  const labels = (issue.labels || []).map((l) => (typeof l === 'string' ? l : l.name));
  const created = issue.created_at || issue.createdAt || '';
  const lines = [
    '---',
    `issue: ${issue.number}`,
    `title: "${issue.title.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`,
    `state: ${String(issue.state || 'open').toLowerCase()}`,
    `labels: ${JSON.stringify(labels)}`,
    `author: ${login(issue)}`,
    `created_at: ${created}`,
    `epic: ${epic}`,
    '---',
    '',
    `# #${issue.number} ${issue.title}`,
    '',
    '## 本文',
    '',
    issue.body || '',
    '',
  ];
  if (comments.length > 0) {
    lines.push('## コメント', '');
    for (const c of comments) {
      lines.push(`### ${login(c)} — ${c.created_at || c.createdAt || ''}`, '', c.body || '', '', '---', '');
    }
  }
  return lines.join('\n');
}

function main(argv) {
  const args = argv.slice();
  let root = '.';
  const ri = args.indexOf('--root');
  if (ri !== -1) { root = args[ri + 1]; args.splice(ri, 2); }
  const [epic, inputPath] = args;
  if (!epic || !inputPath) {
    process.stderr.write('Usage: render-issue-archive.js <EpicName> <input.json|-> [--root <dir>]\n');
    return 2;
  }
  const raw = fs.readFileSync(inputPath === '-' ? 0 : inputPath, 'utf-8');
  const md = renderIssueMarkdown(JSON.parse(raw), epic);
  const number = JSON.parse(raw).issue.number;
  const dir = path.join(root, epic, 'docs', 'issues');
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, `issue-${number}.MD`);
  fs.writeFileSync(target, md);
  process.stdout.write(`${target}\n`);
  return 0;
}

if (require.main === module) {
  try { process.exit(main(process.argv.slice(2))); } catch (e) { process.stderr.write(`${e.message}\n`); process.exit(1); }
}

module.exports = { renderIssueMarkdown };
