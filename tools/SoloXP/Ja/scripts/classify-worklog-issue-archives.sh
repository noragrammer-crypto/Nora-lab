#!/bin/bash
# classify-worklog-issue-archives.sh — 指定イシューのローカルMDアーカイブの有無と状態を分類する（Issue #6065）
#
# 背景（Issue #6065）:
# 完了したイシューのMD（`<EpicDir>/docs/issues/issue-N.MD`）は実装ラン中に xp_Documenter
# （xp_issue2md を内包）が生成し、実装PRに含めてコミットされる。そのため週次の xp_worklog が
# クローズ済みイシューのコメントを GitHub から毎週取り直す必要はない。ClaudeCode Web では
# `gh` が使えず MCP フォールバックで取得するため、全件取り直すとコメント全文がコンテキストを
# 経由し、週158件で約1Mトークンとなって集計が破綻した。
# 本スクリプトは「再取得が必要なもの（MDが state: open のまま）」を決定的に洗い出す純粋な
# ファイルシステム走査を担う。GitHub APIへの問い合わせは責務外。
#
# 使い方:
#   SoloXP/scripts/classify-worklog-issue-archives.sh [--root <RepoRoot>] [--summary] [<issue番号>...]
#   （issue番号を引数で渡さない場合は標準入力から空白・改行区切りで読む。先頭の `#` は無視する）
#
# 出力（標準出力・1行1件・TSV）:
#   <issue番号>\t<closed|open|missing>\t<MDのパス（RepoRoot相対。missing時は空）>
#   closed  : front matter が state: closed のMDがある → 再取得不要。そのまま集計に使う
#   open    : MDはあるが state: open のまま → xp_issue2md で最終化してから集計する
#   missing : MDがない → 取得しない（レポートに「MDなし」として列挙する）
#   --summary 指定時は `closed=N open=N missing=N` を標準エラーに出す。
#
# 走査対象は `<RepoRoot>/*/docs/issues/issue-N.{MD,md}`（Epic直下のみ）。Nora-lab/tools/* 配下の
# 公開コピーなど、より深い階層は対象外。同じissueのMDが複数Epicにある場合は closed を優先する。

set -euo pipefail

ROOT="."
SUMMARY=0
NUMS=()

while [ $# -gt 0 ]; do
  case "$1" in
    --root) ROOT="${2:?--root requires a directory}"; shift 2 ;;
    --summary) SUMMARY=1; shift ;;
    *) NUMS+=("$1"); shift ;;
  esac
done

if [ ${#NUMS[@]} -eq 0 ]; then
  # 標準入力から読む（端末接続時は読まない）
  if [ ! -t 0 ]; then
    # shellcheck disable=SC2207
    NUMS=($(cat))
  fi
fi

ROOT="${ROOT%/}"

front_matter_state() {
  # 先頭の front matter ブロック（最初の `---` から次の `---` まで）だけを見る
  awk 'NR==1 && $0=="---" {infm=1; next} infm && $0=="---" {exit} infm {print}' "$1" \
    | grep -i -m1 '^state:' | sed 's/^[Ss][Tt][Aa][Tt][Ee]: *//' | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]'
}

n_closed=0
n_open=0
n_missing=0

shopt -s nullglob
for raw in "${NUMS[@]}"; do
  num="${raw#\#}"
  case "$num" in
    ''|*[!0-9]*) echo "classify-worklog-issue-archives: invalid issue number: $raw" >&2; exit 2 ;;
  esac

  status="missing"
  found=""
  for f in "$ROOT"/*/docs/issues/issue-"$num".MD "$ROOT"/*/docs/issues/issue-"$num".md; do
    rel="${f#"$ROOT"/}"
    state=$(front_matter_state "$f" || true)
    if [ "$state" = "closed" ]; then
      status="closed"
      found="$rel"
      break
    fi
    if [ "$status" = "missing" ]; then
      status="open"
      found="$rel"
    fi
  done

  case "$status" in
    closed) n_closed=$((n_closed + 1)) ;;
    open) n_open=$((n_open + 1)) ;;
    missing) n_missing=$((n_missing + 1)) ;;
  esac
  printf '%s\t%s\t%s\n' "$num" "$status" "$found"
done

if [ "$SUMMARY" -eq 1 ]; then
  echo "closed=${n_closed} open=${n_open} missing=${n_missing}" >&2
fi
