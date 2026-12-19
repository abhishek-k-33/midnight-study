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
# bake <name> <source.png>: rim light + glow + 16px pad → $OUT/<name>.png
bake() {
  local pose=$1 in=$2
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
}

# Hero poses + the place poses of step 9 (design/m9/SPEC.md §1), straight from the sheet.
for pose in sleeping sleeping-2 stretch hello sit sit-happy peek happy; do
  bake "$pose" "$SRC/$pose.png"
done

# curious-left: mirrored so she looks left (at the board), but the "?" doodle
# must not print backwards: clear the mirrored "?" and put the original back at
# the mirrored spot. The "?" is x 360–411, y 29–126 on the 425 px source.
Q="55x101+358+27"
magick "$SRC/curious.png" -flop -channel A -fx "i>=12 && i<67 && j>=27 && j<128 ? 0 : u" +channel "$work/cl.png"
magick "$SRC/curious.png" -crop "$Q" +repage "$work/q.png"
magick "$work/cl.png" "$work/q.png" -geometry +12+27 -compose over -composite "$work/curious-left.png"
bake curious-left "$work/curious-left.png"

# sit-love: sit-happy with three hearts from happy.png round her head (left,
# top right, right) in place of the sparkle dots on her right.
magick "$SRC/happy.png" -crop 46x48+19+130 +repage "$work/h1.png"
magick "$SRC/happy.png" -crop 41x38+394+55 +repage "$work/h2.png"
magick "$SRC/happy.png" -crop 46x49+377+113 +repage "$work/h3.png"
magick "$SRC/sit-happy.png" -channel A -fx "i>=332 && j>=58 && j<170 ? 0 : u" +channel \
  "$work/h2.png" -geometry +52+36 -compose over -composite \
  "$work/h1.png" -geometry +344+28 -compose over -composite \
  "$work/h3.png" -geometry +352+112 -compose over -composite \
  "$work/sit-love.png"
bake sit-love "$work/sit-love.png"
