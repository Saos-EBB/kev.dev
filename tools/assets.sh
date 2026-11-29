#!/usr/bin/env bash
# Every styled asset of the page and how it's made, so they can be rebuilt
# from the originals in assets/raw/ (gitignored). Masks are cached in
# assets/raw/masks/; delete one to recompute it.
#
# usage: tools/assets.sh            needs: ImageMagick 6, node + playwright (masks)
set -euo pipefail
cd "$(dirname "$0")/.."
RAW=assets/raw
mkdir -p "$RAW/masks" "$RAW/prep"

mask() { # mask <image> → assets/raw/masks/<name>.png  (CLASS=12 for a dog)
  local out="$RAW/masks/$(basename "${1%.*}").png"
  [ -f "$out" ] || node tools/cutout.mjs "$1" "$out" >/dev/null
  echo "$out"
}

# hero: me, front (the photo FaceDots uses too)
[ -f "$RAW/me-front.webp" ] || cp public/face-dots/face-front.webp "$RAW/me-front.webp"
tools/stylize.sh "$RAW/me-front.webp"

# my son thrown up in the air: he's seen from the side under his hood, no face.
# Cropped to the two of us, scaled up (the source is a video still).
convert "$RAW/wurf.jpg" -crop 320x840+165+150 +repage -resize 250% "$RAW/prep/sohn-wurf.png"
MASK=$(TILE=0.5 mask "$RAW/prep/sohn-wurf.png") CALM=1.2 EDGES=10%+26% tools/stylize.sh "$RAW/prep/sohn-wurf.png"

# selfie, tongues out: his face is erased from both masks (COVER), the page
# puts the 息子 seal over the hole (see SEALS in src/me/scenes.ts)
cp "$RAW/selfie-sohn.jpg" "$RAW/prep/sohn-selfie.jpg"
MASK=$(TILE=0.5 mask "$RAW/prep/sohn-selfie.jpg") OUTLINE=4 COVER=46,23,40,31 tools/stylize.sh "$RAW/prep/sohn-selfie.jpg"

# the dog, cut out of the patterned bedding (DeepLab class 12), tones spread
# so the dark brindle fur shows; more detail than the people (finer edges)
convert "$RAW/hund.jpg" -resize 1400x "$RAW/prep/hund.png"
MASK=$(CLASS=12 TILE=0.6 mask "$RAW/prep/hund.png") GROW=4 LEVEL=0%,65% OUTLINE=4 CALM=0.6 EDGES=6%+18% LINE=1.2 SHADOW=10% \
  tools/stylize.sh "$RAW/prep/hund.png"
