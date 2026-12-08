#!/usr/bin/env bash
# Bake Mero's rim light into the pose cut-outs (DESIGN.md §7.3).
#   - 1.5px amber-600 outer line at 70%
#   - 8px soft amber-400 glow at 28%
#   - lamp-right variant: extra 2px amber-300 rim at 55% on the up-right edges
# Every pose gets the same 16px padding so poses share one anchor maths.
# Usage: tools/bake-mero.sh  (needs ImageMagick 7)
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=concepts/cat-poses-2
OUT=assets/mero
PAD=16
mkdir -p "$OUT"
# One scratch dir for the whole run, removed on exit (also on error or Ctrl-C).
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
for pose in sleeping sleeping-2 stretch hello sit; do
  in="$SRC/$pose.png"
  tmp="$work/$pose"
  mkdir -p "$tmp"
  magick "$in" -bordercolor none -border $PAD "$tmp/p.png"
  magick "$tmp/p.png" -alpha extract "$tmp/a.png"
  # outer line: dilate 1.5px minus the shape
  magick "$tmp/a.png" -morphology Dilate Disk:1.6 "$tmp/a.png" -compose minus_src -composite "$tmp/line.png"
  # lamp-right rim: shape shifted up-right minus the shape
  magick "$tmp/a.png" -page +2-2 -background black -flatten "$tmp/a.png" -compose minus_src -composite "$tmp/rim.png"
  # glow: soft blur of the shape
  magick "$tmp/a.png" -blur 0x4 "$tmp/glow.png"
  magick \
    \( "$tmp/glow.png" -evaluate multiply 0.28 -background '#F2C15A' -alpha shape \) \
    \( "$tmp/line.png" -evaluate multiply 0.70 -background '#C9803A' -alpha shape \) -compose over -composite \
    \( "$tmp/rim.png"  -evaluate multiply 0.55 -background '#F6C566' -alpha shape \) -compose over -composite \
    "$tmp/p.png" -compose over -composite \
    -define png:compression-level=9 "$OUT/$pose.png"
  magick "$OUT/$pose.png" -format "$pose %w x %h %b\n" info:
done
