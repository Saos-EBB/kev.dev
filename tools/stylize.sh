#!/usr/bin/env bash
# Turns photos (and video frames) into the page's manga look, as two masks:
#   <name>-ink.webp   lines (edges) + the deepest shadows as solid black
#   <name>-tone.webp  halftone dots for the mid tones
# Both are black with the drawing in the alpha channel, so the page colors
# them per colorway in CSS (mask-image + background: var(--text) / var(--accent)).
# The palette is not baked in: one asset works for all four looks.
#
# usage: tools/stylize.sh [file …]   (no args: everything in assets/raw/)
# needs: ImageMagick 6 (convert)
set -euo pipefail

RAW=assets/raw
OUT=assets/styled
MAX=1600        # longest side in px
LINE=1.6        # line weight: dilation radius of the edges
DOT=h6x6a       # halftone pattern (ImageMagick ordered-dither map)
SHADOW=16%      # darker than this becomes solid ink

mkdir -p "$OUT"
files=("$@")
[ ${#files[@]} -eq 0 ] && files=("$RAW"/*)

for f in "${files[@]}"; do
  [ -f "$f" ] || continue
  name=$(basename "${f%.*}")
  tmp=$(mktemp -d)

  # gray, contrast stretched, transparency counts as white paper, light blur against sensor noise
  convert "$f" -auto-orient -resize "${MAX}x${MAX}>" -background white -alpha remove \
    -colorspace Gray -auto-level -blur 0x0.8 "$tmp/gray.png"

  # lines: canny edges, thickened so they read inked, not traced
  convert "$tmp/gray.png" -canny 0x1.2+8%+22% -morphology Dilate "Disk:$LINE" "$tmp/lines.png"

  # solid blacks
  convert "$tmp/gray.png" -threshold "$SHADOW" -negate "$tmp/solid.png"

  # halftone for the mid tones (light areas stay paper)
  convert "$tmp/gray.png" -level 18%,88% -ordered-dither "$DOT" -negate "$tmp/dots.png"

  # white = ink → alpha; color black
  convert "$tmp/lines.png" "$tmp/solid.png" -compose lighten -composite "$tmp/ink.png"
  for part in ink dots; do
    convert "$tmp/$part.png" -alpha copy -channel RGB -evaluate set 0 +channel \
      -define webp:lossless=false -quality 80 -define webp:alpha-quality=60 "$tmp/$part.webp"
  done
  mv "$tmp/ink.webp" "$OUT/$name-ink.webp"
  mv "$tmp/dots.webp" "$OUT/$name-tone.webp"
  rm -r "$tmp"
  echo "$name → $OUT/$name-ink.webp, $name-tone.webp"
done
