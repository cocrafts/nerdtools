#!/usr/bin/env bash
set -euo pipefail

wt_sh=$(cd "$(dirname "$0")/.." && pwd)/wt.sh
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
git init -q main
git -C main commit -q --allow-empty -m init
git -C main worktree add -q ../arc -b feat/arc-x
mkdir -p cards/handoff
echo '# arc card' > cards/arc.md
echo 'hot state' > cards/handoff/arc.md
run() { WT_CWD="$tmp/arc" WT_CARD_ROOT="$tmp/cards" bash "$wt_sh" "$@"; }

if run card 2>/dev/null; then echo "FAIL: an unbound feat/ branch found a card"; exit 1; fi
[ -z "$(run context)" ] || { echo "FAIL: context printed for an unbound branch"; exit 1; }
[ -f cards/handoff/arc.md ] || { echo "FAIL: context delivered a handoff it did not print"; exit 1; }

git -C arc config branch.feat/arc-x.wtcard arc
run card | grep -qx '# arc card' || { echo "FAIL: card ignored branch.<b>.wtcard"; exit 1; }
out=$(run context)
grep -qx 'hot state' <<<"$out" || { echo "FAIL: context did not print the handoff"; exit 1; }
grep -qx '# arc card' <<<"$out" || { echo "FAIL: context did not print the card"; exit 1; }
[ -f cards/handoff/delivered/arc.md ] || { echo "FAIL: printed handoff not delivered"; exit 1; }
echo 'next state' > cards/handoff/arc.md
card=$(run context --card)
grep -qx '# arc card' <<<"$card" || { echo "FAIL: --card did not print the card"; exit 1; }
! grep -qx 'next state' <<<"$card" || { echo "FAIL: --card printed the handoff"; exit 1; }
[ -f cards/handoff/arc.md ] || { echo "FAIL: --card delivered the handoff"; exit 1; }
handoff=$(run context --handoff)
grep -qx 'next state' <<<"$handoff" || { echo "FAIL: --handoff did not print the handoff"; exit 1; }
! grep -qx '# arc card' <<<"$handoff" || { echo "FAIL: --handoff printed the card"; exit 1; }
[ ! -f cards/handoff/arc.md ] || { echo "FAIL: --handoff left the printed handoff undelivered"; exit 1; }
echo "PASS wt-card-bind: a worktree off wt/* reaches its card through branch.<b>.wtcard"
