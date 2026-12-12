#!/bin/bash
# remove-superseded-lowercase-archive.sh — xp_issue2md による再生成後に残る小文字 `.md` の元ファイルを削除する（Issue #5039 / PR #4750 レビュー指摘）
#
# 背景:
# find-stale-issue-archives.sh は小文字 `issue-N.md` も候補にする（#3768）が、xp_issue2md の生成先は
# 常に大文字 `issue-N.MD` 固定。再生成が成功すると小文字の元ファイルが残り、次回以降も
# 同じIssueが再検出され続ける。本スクリプトは再生成成功後に小文字の元ファイルを取り除く。
#
# 使い方:
#   SoloXP/scripts/remove-superseded-lowercase-archive.sh <EpicDir> <issue番号>
#
# 挙動:
#   - `<EpicDir>/docs/issues/issue-<番号>.MD` が存在し、かつ `issue-<番号>.md` が別ファイルとして
#     存在する場合のみ、小文字 `.md` を削除する（再生成失敗時のデータ消失を防ぐ）
#   - 大文字小文字を区別しないFSで両者が同一ファイルの場合は何もしない
#   - 対象が無い場合・docs/issues が無い場合は何もせず exit 0

set -euo pipefail

EPIC_DIR="${1:?Usage: remove-superseded-lowercase-archive.sh <EpicDir> <issue番号>}"
ISSUE_NUM="${2:?Usage: remove-superseded-lowercase-archive.sh <EpicDir> <issue番号>}"
EPIC_DIR="${EPIC_DIR%/}"

case "$ISSUE_NUM" in
  ''|*[!0-9]*) echo "issue番号は数字のみ指定してください: $ISSUE_NUM" >&2; exit 2 ;;
esac

ISSUES_DIR="${EPIC_DIR}/docs/issues"
UPPER="${ISSUES_DIR}/issue-${ISSUE_NUM}.MD"
LOWER="${ISSUES_DIR}/issue-${ISSUE_NUM}.md"

if [ -f "$UPPER" ] && [ -f "$LOWER" ] && [ ! "$UPPER" -ef "$LOWER" ]; then
  rm -f -- "$LOWER"
fi
