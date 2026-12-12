#!/usr/bin/env node
'use strict';

/**
 * worklog-weekly.js — 引数なし xp_worklog（週次イテレーションレポート）の集計パイプライン（#6065）
 *
 * ClaudeCode Web では `gh` が GraphQL 制約で使えず、MCP 経由でコメントを取得すると本文が
 * LLM コンテキストを経由して週100件超で破綻する（#6065: 158件で約1Mトークン）。
 * このスクリプトは GitHub REST（リポジトリ配下のエンドポイントのみ）とローカル MD だけで
 * 週次集計を完結させ、イシュー本文・コメントを LLM に通さない。
 *
 * 処理:
 *   1. 対象期間にクローズされた Issue（PR除外）と closed_at、残オープン数を REST で取得する
 *   2. classify-worklog-issue-archives.sh で closed / open / missing に分類する
 *   3. open（MDが state: open のまま）だけ REST で取得し xp_issue2md 形式で MD を最終化する
 *   4. ローカル MD から作業時間・トークン消費を集計する（missing は取得せず「MDなし」として列挙）
 *   5. 週次レポート・worklog/YYYY/MM/<epic>.md（マージ更新）・worklog_timestamp.md を書く
 *
 * 使い方:
 *   node SoloXP/scripts/worklog-weekly.js --from 2026-10-24T15:00:00Z --to 2026-10-31T15:00:00Z \
 *     [--repo owner/name] [--root .] [--started-at <ISO>] [--dry-run]
 *   トークンは GH_TOKEN（なければ GITHUB_TOKEN）。curl の設定を標準入力で渡すため、
 *   トークンはコマンドライン引数・エラーメッセージに現れない。
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// ---------------------------------------------------------------------------
// GitHub REST（curl 経由。プロキシ設定は curl に任せる）
// ---------------------------------------------------------------------------

function makeRestClient(repo, token) {
  if (!token) throw new Error('GH_TOKEN (or GITHUB_TOKEN) is not set');
  const get = (p) => {
    const url = `https://api.github.com/repos/${repo}${p}`;
    const config = `url = "${url}"\nheader = "Authorization: Bearer ${token}"\nheader = "Accept: application/vnd.github+json"\nsilent\nshow-error\nfail\n`;
    try {
      return JSON.parse(execFileSync('curl', ['-K', '-'], {
        input: config, encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['pipe', 'pipe', 'pipe'],
      }));
    } catch (e) {
      const msg = String(e.stderr || '').trim().split('\n').pop();
      throw new Error(`GitHub REST GET ${p.split('?')[0]} failed: ${msg}`);
    }
  };
  const getAll = (p) => {
    const sep = p.includes('?') ? '&' : '?';
    let out = [];
    for (let page = 1; ; page++) {
      const r = get(`${p}${sep}per_page=100&page=${page}`);
      out = out.concat(r);
      if (r.length < 100) return out;
    }
  };
  return { get, getAll };
}

// リポジトリ名にはドットを含められる（例: owner/my.app）。末尾の .git だけを取り除く。
function parseRepoFromUrl(url) {
  const m = url.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?\/?$/i) || url.match(/\/git\/([^/]+\/[^/]+?)(?:\.git)?\/?$/);
  return m ? m[1] : null;
}

function resolveRepo(root) {
  const url = execFileSync('git', ['-C', root, 'remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim();
  const repo = parseRepoFromUrl(url);
  if (!repo) throw new Error(`cannot resolve owner/repo from origin: ${url}`);
  return repo;
}

// 月次ファイルの作業時間セルを分に変換する。スクリプト自身が書く `N分` と、
// xp_worklog の月次フォーマットが使う `XXm` / `Xh Ym` / `Xh` の両方を受け付ける。
function parseDurationCell(cell) {
  const c = String(cell || '').trim();
  let m = c.match(/^(\d+)\s*分/);
  if (m) return Number(m[1]);
  m = c.match(/^(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?(?![a-z])/i);
  if (m && (m[1] || m[2])) return Number(m[1] || 0) * 60 + Number(m[2] || 0);
  return null;
}

function fetchPeriodMeta(client, from, to) {
  const lo = Date.parse(from);
  const hi = Date.parse(to);
  const closedAt = {};
  for (const i of client.getAll(`/issues?state=closed&since=${encodeURIComponent(from)}`)) {
    if (i.pull_request || !i.closed_at) continue;
    const t = Date.parse(i.closed_at);
    if (t >= lo && t < hi) closedAt[i.number] = i.closed_at;
  }
  const openCount = client.getAll('/issues?state=open').filter((i) => !i.pull_request).length;
  return { closedAt, openCount };
}

// ---------------------------------------------------------------------------
// 分類（classify-worklog-issue-archives.sh）
// ---------------------------------------------------------------------------

function classify(root, numbers) {
  const script = path.join(__dirname, 'classify-worklog-issue-archives.sh');
  const out = execFileSync('bash', [script, '--root', root], { input: numbers.join('\n'), encoding: 'utf8' });
  return out.split('\n').filter(Boolean).map((l) => {
    const [num, status, file] = l.split('\t');
    return { num: Number(num), status, file: file || '' };
  });
}

// ---------------------------------------------------------------------------
// xp_issue2md 形式の MD 生成
// ---------------------------------------------------------------------------

function renderIssueMd(issue, comments, epic) {
  const title = issue.title.replace(/"/g, '\\"');
  const labels = (issue.labels || []).map((l) => (typeof l === 'string' ? l : l.name)).join(', ');
  let md = `---\nissue: ${issue.number}\ntitle: "${title}"\nstate: ${issue.state}\nlabels: [${labels}]\n`
    + `author: ${issue.user.login}\ncreated_at: ${issue.created_at}\nepic: ${epic}\n---\n\n`
    + `# #${issue.number} ${issue.title}\n\n## 本文\n\n${issue.body || ''}\n`;
  const sorted = [...comments].sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (sorted.length) {
    md += '\n## コメント\n';
    for (const c of sorted) md += `\n### ${c.user.login} — ${c.created_at}\n\n${c.body || ''}\n\n---\n`;
  }
  return md;
}

function refreshOpenArchives(client, root, classified) {
  const done = [];
  for (const row of classified.filter((r) => r.status === 'open')) {
    const file = path.join(root, row.file);
    const old = fs.readFileSync(file, 'utf8');
    const epic = (old.match(/^epic: (.*)$/m) || [])[1] || row.file.split('/')[0];
    const issue = client.get(`/issues/${row.num}`);
    const comments = client.getAll(`/issues/${row.num}/comments`);
    fs.writeFileSync(file, renderIssueMd(issue, comments, epic));
    done.push({ num: row.num, state: issue.state, comments: comments.length });
  }
  return done;
}

// ---------------------------------------------------------------------------
// ローカル MD のパース（作業時間・トークン）
// ---------------------------------------------------------------------------

const TS = /(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?\s*(\+09:00|JST|Z)?/;
const DUR = /所要時間[:：]\s*約?\s*(?:(\d+)\s*時間)?\s*(\d+)\s*分/;

function toDate(m) {
  // 旧形式で JST 明記のないものは UTC として扱う（SKILL.md のタイムスタンプ規約）
  const tz = m[4] && m[4] !== 'Z' ? '+09:00' : 'Z';
  return new Date(`${m[1]}T${m[2]}:${m[3] || '00'}${tz}`);
}

function kTokens(v) {
  const m = String(v).match(/^([\d.]+)(k?)$/i);
  if (!m) return 0;
  return m[2] ? parseFloat(m[1]) : parseFloat(m[1]) / 1000;
}

function parseIssueMd(text) {
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---/);
  const fm = fmMatch ? fmMatch[1] : '';
  const title = ((fm.match(/^title: "(.*)"$/m) || [])[1] || '').replace(/\\"/g, '"');
  const epic = (fm.match(/^epic: (.*)$/m) || [])[1] || 'misc';
  const ci = text.indexOf('\n## コメント');
  const comments = ci < 0 ? [] : text.slice(ci).split(/\n### [^\n]+ — \d{4}-\d{2}-\d{2}T[^\n]*\n/).slice(1);

  const sessions = [];
  const tok = { prompt: 0, completion: 0, total: 0, cache_read: 0, cache_creation: 0, cost: 0, n: 0, hasCache: false };
  let start = null;
  let pausedAt = null;
  let pausedMin = 0;
  let firstStart = null;
  let lastEnd = null;

  for (const c of comments) {
    const durInComment = c.match(DUR);
    for (const line of c.split('\n')) {
      const s = line.match(/^\s*作業開始[:：]?\s*(.*)$/);
      const p = line.match(/^\s*作業中断[:：]?\s*(.*)$/);
      const rs = line.match(/^\s*作業再開[:：]?\s*(.*)$/);
      const e = line.match(/^\s*作業完了[:：]?\s*(.*)$/);
      if (s) {
        const m = s[1].match(TS);
        if (m) { start = toDate(m); pausedMin = 0; firstStart = firstStart || start; }
      }
      if (p) { const m = p[1].match(TS); if (m) pausedAt = toDate(m); }
      if (rs) {
        const m = rs[1].match(TS);
        if (m && pausedAt) { pausedMin += Math.max(0, Math.round((toDate(m) - pausedAt) / 60000)); pausedAt = null; }
      }
      if (e) {
        const m = e[1].match(TS);
        const end = m ? toDate(m) : null;
        const d = e[1].match(DUR) || durInComment;
        let min = null;
        if (d) min = (parseInt(d[1] || '0', 10) * 60) + parseInt(d[2], 10);
        else if (start && end && end > start) min = Math.max(0, Math.round((end - start) / 60000) - pausedMin);
        if (min != null) sessions.push(min);
        if (end) lastEnd = end;
        start = null;
        pausedMin = 0;
      }
      const t = line.match(/^\s*tokens:\s*(.*)$/);
      if (t) {
        const val = (key) => {
          const mm = t[1].match(new RegExp(`(?:^|\\s)${key}=([\\d.]+k?)`, 'i'));
          return mm ? kTokens(mm[1]) : null;
        };
        const pr = val('prompt');
        const co = val('completion');
        const to = val('total');
        if (pr != null || to != null) {
          tok.n++;
          tok.prompt += pr || 0;
          tok.completion += co || 0;
          tok.total += to != null ? to : (pr || 0) + (co || 0);
          const cr = val('cache_read');
          const cc = val('cache_creation');
          if (cr != null || cc != null) { tok.hasCache = true; tok.cache_read += cr || 0; tok.cache_creation += cc || 0; }
          const cost = t[1].match(/cost=\$([\d.]+)/);
          if (cost) tok.cost += parseFloat(cost[1]);
        }
      }
    }
  }
  return {
    title,
    epic,
    minutes: sessions.length ? sessions.reduce((a, b) => a + b, 0) : null,
    sessions: sessions.length,
    tok,
    firstStart,
    lastEnd,
  };
}

// ---------------------------------------------------------------------------
// レポート・月別ファイル
// ---------------------------------------------------------------------------

const round = (x) => Math.round(x);
const hm = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;
const esc = (s) => String(s).replace(/\|/g, '\\|');
const fmtJst = (d) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

function tokenCell(tok, sessions) {
  if (!tok.n) return '記録なし';
  let s = `prompt=${round(tok.prompt)}k completion=${round(tok.completion)}k`;
  if (tok.hasCache) s += ` cache_read=${round(tok.cache_read)}k cache_creation=${round(tok.cache_creation)}k`;
  s += ` total=${round(tok.total)}k`;
  if (tok.cost) s += ` cost=$${tok.cost.toFixed(2)}`;
  if (sessions > tok.n) s += '（一部セッション未記録）';
  return s;
}

function sortEpics(names) {
  return [...names].sort((a, b) => (a === 'misc') - (b === 'misc') || a.localeCompare(b, 'en', { sensitivity: 'base' }));
}

function renderReport({ items, from, to, openCount, refreshed, threshold = 480 }) {
  const recorded = items.filter((i) => i.minutes != null);
  const totalMin = recorded.reduce((a, b) => a + b.minutes, 0);
  const byEpic = {};
  for (const it of items) (byEpic[it.epic] = byEpic[it.epic] || []).push(it);
  const epics = sortEpics(Object.keys(byEpic));
  const big = recorded.filter((i) => i.minutes > threshold);
  const nMissing = items.filter((i) => i.missing).length;
  const jst = (iso) => fmtJst(new Date(iso));

  let out = '# 週次イテレーションレポート\n\n';
  out += `期間: ${from.replace('T', ' ').replace(/:00Z$/, ' UTC')} 〜 ${to.replace('T', ' ').replace(/:00Z$/, ' UTC')}`
    + `（JST表記では${jst(from)} 〜 ${jst(to)}）\n`;
  out += `クローズ Issue 数: ${items.length}件（REST \`/issues?state=closed\` の closed_at が対象期間内、PR除外）\n`;
  out += `残オープン Issue 数: ${openCount}件\n\n`;
  out += `## 合計作業時間\n\n${hm(totalMin)}（${totalMin}分）\n\n`;
  out += `ローカルMD（\`<Epic>/docs/issues/issue-N.MD\`）のみから集計した（\`SoloXP/scripts/worklog-weekly.js\`、#6065）。`
    + `分類: MDあり ${items.length - nMissing}件（うち${refreshed}件は \`state: open\` から本実行で最終化）、`
    + `MDなし ${nMissing}件（取得せず、作業時間記録なし扱い）。\n`;
  out += `作業時間コメントを確認できた${recorded.length}件を合計に算入した。\`所要時間: N分\` の明記を優先し、`
    + 'なければ `作業開始`→`作業完了` の差分（中断時間を除く）で計算した。親Story/Bugの壁時計値とサブイシューの重複は機械判定していない。';
  out += big.length
    ? `${threshold}分超は要確認: ${big.map((i) => `#${i.num}（${i.minutes}分）`).join(', ')}。\n\n`
    : `${threshold}分超のIssueはなし。\n\n`;

  out += '## Epic別内訳\n\n| Epic | 完了Issue数 | 作業時間 | tokens記録あり |\n|------|------------|---------|---------|\n';
  for (const e of epics) {
    const l = byEpic[e];
    const m = l.reduce((a, b) => a + (b.minutes || 0), 0);
    out += `| ${e} | ${l.length}件 | ${m}分（${hm(m)}） | ${l.filter((i) => i.tok.n).length}件 |\n`;
  }

  out += '\n## Issue 別サマリー\n';
  for (const e of epics) {
    const l = byEpic[e].filter((i) => i.minutes != null || i.tok.n).sort((a, b) => a.num - b.num);
    if (!l.length) continue;
    out += `\n### ${e}\n| # | タイトル | 実績 | トークン消費 |\n|---|---|---|---|\n`;
    for (const i of l) {
      out += `| #${i.num} | ${esc(i.title)} | ${i.minutes != null ? `${i.minutes}分` : '記録なし'} | ${tokenCell(i.tok, i.sessions)} |\n`;
    }
  }
  const noTime = items.filter((i) => i.minutes == null && !i.missing).sort((a, b) => a.num - b.num);
  out += '\n### 作業時間が記録されていない Issue（MDあり）\n\n'
    + (noTime.length ? noTime.map((i) => `- #${i.num} ${i.title}`).join('\n') : '- なし') + '\n';
  const missing = items.filter((i) => i.missing).sort((a, b) => a.num - b.num);
  out += '\n### MDなし（作業時間記録なし扱い・取得せず。#6065）\n\n'
    + (missing.length ? missing.map((i) => `- #${i.num} ${i.title}`).join('\n') : '- なし') + '\n';

  out += '\n## Epic単位トークン消費ROIサマリー（今週分）\n\n'
    + '| Epic | 完了Issue数 | 総トークン消費 | Issue単位平均トークン消費 |\n|------|------------|--------------|-------------------------|\n';
  for (const e of epics) {
    const l = byEpic[e];
    const t = l.filter((i) => i.tok.n);
    const sum = t.reduce((a, b) => a + b.tok.total, 0);
    out += `| ${e} | ${l.length}件 | ${t.length ? `${round(sum).toLocaleString('en-US')}k` : '記録なし'} | `
      + `${t.length ? `${round(sum / t.length).toLocaleString('en-US')}k/issue` : '—'} |\n`;
  }
  return { text: out, totalMin, recorded: recorded.length, big };
}

function monthlyRow(i) {
  const note = i.tok.n ? tokenCell(i.tok, i.sessions) : (i.missing ? 'MDなし' : '');
  return `| #${i.num} | ${esc(i.title)} | ${i.firstStart ? fmtJst(i.firstStart) : '—'} | `
    + `${i.lastEnd ? fmtJst(i.lastEnd) : '—'} | ${i.minutes != null ? `${i.minutes}分` : '記録なし'} | ${note} |`;
}

function mergeMonthlyFile(existing, { epic, year, month, list }) {
  const lines = existing != null ? existing.split('\n') : [
    `# ${epic} — ${year}年${month}月 作業記録`, '', '## サマリー', '', '## イシュー別記録', '',
    '| Issue | タイトル | 開始時間 | 終了時間 | 作業時間 | 備考 |',
    '|-------|---------|---------|---------|---------|------|',
  ];
  for (const i of list) {
    const row = monthlyRow(i);
    const idx = lines.findIndex((l) => l.startsWith(`| #${i.num} |`));
    if (idx >= 0) {
      lines[idx] = row;
    } else {
      let last = -1;
      lines.forEach((l, j) => { if (/^\| #\d+ \|/.test(l)) last = j; });
      if (last < 0) last = lines.findIndex((l) => l.startsWith('|-------'));
      lines.splice(last + 1, 0, row);
    }
  }
  const dataRows = lines.filter((l) => /^\| #\d+ \|/.test(l));
  let minutes = 0;
  let withTokens = 0;
  for (const l of dataRows) {
    const d = parseDurationCell(l.split(' | ')[4]);
    if (d != null) minutes += d;
    if (/total=/.test(l)) withTokens++;
  }
  const s = lines.indexOf('## サマリー');
  const e = lines.indexOf('## イシュー別記録');
  if (s >= 0 && e > s) {
    lines.splice(s + 1, e - s - 1,
      `- 合計作業時間: ${minutes}分（${hm(minutes)}）`,
      `- イシュー数: ${dataRows.length}件（tokens記録あり: ${withTokens}件）`, '');
  }
  return `${lines.join('\n').replace(/\n*$/, '')}\n`;
}

function epicFromLabels(labels, dirs) {
  const lab = (labels || []).map((l) => (typeof l === 'string' ? l : l.name)).find((n) => n.startsWith('epic/'));
  if (!lab) return 'misc';
  const name = lab.slice(5).replace(/(拡張|改善|修正|機能)$/, '');
  return dirs.find((d) => d === name) || dirs.find((d) => d.startsWith(name)) || 'misc';
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const a = { root: '.', dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--dry-run') a.dryRun = true;
    else if (k.startsWith('--')) a[k.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = argv[++i];
  }
  if (!a.from || !a.to) throw new Error('usage: worklog-weekly.js --from <ISO UTC> --to <ISO UTC> [--repo o/r] [--root .] [--started-at ISO] [--dry-run]');
  return a;
}

function jstDateOf(iso) {
  return new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10);
}

function main(argv) {
  const args = parseArgs(argv);
  const root = path.resolve(args.root);
  const repo = args.repo || resolveRepo(root);
  const client = makeRestClient(repo, process.env.GH_TOKEN || process.env.GITHUB_TOKEN);

  const { closedAt, openCount } = fetchPeriodMeta(client, args.from, args.to);
  const numbers = Object.keys(closedAt).map(Number).sort((a, b) => b - a);
  const classified = classify(root, numbers);
  const counts = { closed: 0, open: 0, missing: 0 };
  classified.forEach((r) => { counts[r.status]++; });

  const refreshed = args.dryRun ? [] : refreshOpenArchives(client, root, classified);
  const dirs = fs.readdirSync(root).filter((d) => fs.statSync(path.join(root, d)).isDirectory());
  const items = classified.map((r) => {
    if (r.status === 'missing') {
      const is = client.get(`/issues/${r.num}`);
      return { num: r.num, title: is.title, epic: epicFromLabels(is.labels, dirs), minutes: null, sessions: 0, tok: { n: 0 }, missing: true, closedAt: closedAt[r.num] };
    }
    return { num: r.num, ...parseIssueMd(fs.readFileSync(path.join(root, r.file), 'utf8')), closedAt: closedAt[r.num] };
  });

  const report = renderReport({ items, from: args.from, to: args.to, openCount, refreshed: refreshed.length });
  const reportPath = path.join(root, 'worklog/weekly', `iteration_report_week-${jstDateOf(args.from)}_to_${jstDateOf(args.to)}.md`);

  const monthly = {};
  for (const it of items) {
    const d = jstDateOf(it.closedAt);
    const f = path.join(root, 'worklog', d.slice(0, 4), d.slice(5, 7), `${it.epic}.md`);
    (monthly[f] = monthly[f] || { epic: it.epic, year: d.slice(0, 4), month: d.slice(5, 7), list: [] }).list.push(it);
  }

  const summary = {
    repo, closed: items.length, open: openCount, classified: counts, refreshed: refreshed.length,
    recorded: report.recorded, totalMin: report.totalMin, overThreshold: report.big.map((i) => [i.num, i.minutes]),
    report: path.relative(root, reportPath), monthly: Object.keys(monthly).map((f) => path.relative(root, f)),
  };
  if (args.dryRun) return summary;

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, report.text);
  for (const [f, data] of Object.entries(monthly)) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, mergeMonthlyFile(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null, data));
  }
  const ts = path.join(root, 'worklog/worklog_timestamp.md');
  const toLabel = args.to.replace('T', ' ').replace(/:00Z$/, ' UTC');
  fs.appendFileSync(ts, `| ${toLabel}（対象期間終了境界） | ${items.length}件 | 週次イテレーションレポート生成（合計${report.totalMin}分）。`
    + `worklog-weekly.js で集計: closed ${counts.closed} / open ${counts.open} / missing ${counts.missing}、open のみ REST で最終化。`
    + `${report.big.length ? `480分超は要確認: ${report.big.map((i) => `#${i.num}`).join(', ')}。` : ''}`
    + `${args.startedAt ? `実行開始 ${args.startedAt}。` : ''} |\n`);
  return summary;
}

module.exports = {
  parseIssueMd, renderIssueMd, renderReport, mergeMonthlyFile, epicFromLabels, tokenCell, resolveRepo, parseRepoFromUrl, parseDurationCell, main,
};

if (require.main === module) {
  try {
    console.log(JSON.stringify(main(process.argv.slice(2)), null, 2));
  } catch (e) {
    console.error(`worklog-weekly: ${e.message}`);
    process.exit(1);
  }
}
