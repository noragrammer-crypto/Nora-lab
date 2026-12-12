#!/usr/bin/env node
'use strict';

/**
 * 現在時刻をランタイムから機械取得し、Asia/Tokyoのオフセット付きISO 8601
 * （`YYYY-MM-DDTHH:mm:ss+09:00`）を標準出力に書き出す自己完結型CLI（外部依存なし）。
 *
 * 公開バンドル（Nora-lab/tools/SoloXP）の消費側リポジトリには `workflow/` が存在しないため、
 * `workflow/scripts/get-jst-timestamp.js` の代わりにこのスクリプトを使う（#4287）。
 * 実装は `workflow/lib/get-jst-timestamp.js` と同一の変換ロジック（OSのTZ設定に依存しない）。
 *
 * Usage: node SoloXP/scripts/get-jst-timestamp.js
 */

const FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getCurrentJstTimestamp(now = new Date()) {
  const parts = {};
  for (const part of FORMATTER.formatToParts(now)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  if (parts.hour === '24') parts.hour = '00';
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}+09:00`;
}

if (require.main === module) {
  process.stdout.write(getCurrentJstTimestamp() + '\n');
}

module.exports = { getCurrentJstTimestamp };
