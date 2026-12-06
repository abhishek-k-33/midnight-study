#!/usr/bin/env bash
# Rebuild concepts/portrait/engraving.png from references/portrait/photo-original.jpg (never commit the photo).
# Args after the output: crop x y w h (photo px), mouth ellipse (crop fractions), tooth-line strength.
# FADE = background areas to quiet (sofa/cushion left, door right), GAMMA = tone curve.
cd "$(dirname "$0")/.."
PW="${PW:-/home/minimystical/Development/Visual regression testing/Visual Regression Testing Project}"
EXE="${EXE:-/home/minimystical/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome}"
FADE='[[[-0.3,0.50],[0.295,0.50],[0.305,0.515],[0.312,0.545],[0.334,0.578],[0.36,0.603],[0.383,0.625],[0.378,0.65],[0.30,0.70],[0.295,0.72],[0.255,0.84],[0.235,1.1],[-0.3,1.1]],[[0.70,-0.1],[1.2,-0.1],[1.2,0.62],[0.84,0.62],[0.72,0.56],[0.70,0.525],[0.70,0.49],[0.745,0.49],[0.758,0.45],[0.745,0.38],[0.775,0.345],[0.79,0.30],[0.78,0.225],[0.755,0.17],[0.70,0.10]]]' \
GAMMA=1.75 node tools/engrave.cjs "$PW" "$EXE" references/portrait/photo-original.jpg concepts/portrait/engraving.png \
  188 287 720 938 0.464,0.539,0.085,0.02 0.07
