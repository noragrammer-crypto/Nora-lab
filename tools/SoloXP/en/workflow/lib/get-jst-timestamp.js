'use strict';

/**
 * 現在時刻をランタイムから機械取得し、IANAタイムゾーン `Asia/Tokyo` へ明示的に変換して
 * オフセット付きISO 8601（`YYYY-MM-DDTHH:mm:ss+09:00`）で返す共通ユーティリティ。
 *
 * OSのローカルtimezone設定（process.env.TZ）に依存せず、`Intl.DateTimeFormat` に
 * `timeZone: 'Asia/Tokyo'` を明示することで常にJSTへ変換する。`gh` CLI 等の外部コマンドには
 * 依存しない（child_process を使わない）ため、`gh` が使えない環境（Claude Code Web等）でも動作する。
 *
 * Issue #3279（親ストーリー）・#3280（本実装タスク）
 */

const TIME_ZONE = 'Asia/Tokyo';
const OFFSET = '+09:00';

const FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

/**
 * 任意の時刻（Date または epoch ミリ秒）を、Asia/Tokyoのオフセット付きISO 8601文字列
 * （`YYYY-MM-DDTHH:mm:ss+09:00`）に変換する。単純な文字列置換（UTC ISO文字列の `Z` を
 * `+09:00` に置き換えるだけ）ではなく、`Intl.DateTimeFormat` による実際のタイムゾーン変換を行う。
 * @param {Date|number} input 変換対象の時刻
 * @returns {string} オフセット付きISO 8601文字列
 */
function toJstIsoString(input) {
  const date = input instanceof Date ? input : new Date(input);
  const parts = {};
  for (const part of FORMATTER.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }
  // Intl.DateTimeFormat の hour12:false は真夜中を '24' と表記する仕様があるため '00' に正規化する。
  if (parts.hour === '24') {
    parts.hour = '00';
  }
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${OFFSET}`;
}

/**
 * 現在時刻をランタイムから機械取得し、JSTへ変換して返す。
 * `nowProvider` を注入するとテスト時に任意の時刻を固定できる（本番経路では省略し実時刻を使う）。
 * @param {() => Date} [nowProvider] 現在時刻を返す関数。省略時は `new Date()`。
 * @returns {string} オフセット付きISO 8601文字列
 */
function getCurrentJstTimestamp(nowProvider) {
  const provider = typeof nowProvider === 'function' ? nowProvider : () => new Date();
  return toJstIsoString(provider());
}

module.exports = {
  TIME_ZONE,
  OFFSET,
  toJstIsoString,
  getCurrentJstTimestamp,
};
