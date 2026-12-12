#!/usr/bin/env node
'use strict';

const { getCurrentJstTimestamp } = require('../lib/get-jst-timestamp');

/**
 * 現在時刻をランタイムから機械取得し、Asia/Tokyoのオフセット付きISO 8601
 * （`YYYY-MM-DDTHH:mm:ss+09:00`）で標準出力に書き出すCLI。
 * `gh` CLI等の外部コマンドに依存しないため、Claude Code Web等 `gh` が使えない環境でも動作する。
 *
 * 作業開始・終了コメント生成手順（xp_Director 等）から呼び出し、
 * LLM自身に現在時刻・タイムゾーン変換を推測させないために使う（Issue #3279）。
 *
 * Usage: node workflow/scripts/get-jst-timestamp.js
 */

function main() {
  process.stdout.write(getCurrentJstTimestamp() + '\n');
}

main();
