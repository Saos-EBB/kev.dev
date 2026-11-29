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

# selfie with my son and the dog, drawn by an image model (ChatGPT) from my
# photo. His face went out as a blank square already (the 息子 seal from
# pages/me/scenes.ts burnt in), so it never reached the service. The model
# painted a fake transparency checkerboard: flood it white from the border,
# then a grayscale drawing (multiplied on the page) + a wash mask for the figures.
src="$RAW/ai-selfie-hund.png"
seeds=(5,5 1080,5 700,40 540,150 1000,150 1060,700 900,30 5,150 5,300 5,450 30,30 60,10 15,100)
fill=(); for p in "${seeds[@]}"; do fill+=(-draw "color $p floodfill"); done
convert "$src" -colorspace Gray -fuzz 18% -fill white "${fill[@]}" -level 15%,92% "$RAW/prep/drawn.png"
for w in 600 1086; do
  ffmpeg -v error -y -i "$RAW/prep/drawn.png" -vf "scale=$w:-2:flags=lanczos" -c:v libaom-av1 -crf 32 -still-picture 1 -pix_fmt yuv420p "assets/styled/selfie-hund-$w.avif"
  ffmpeg -v error -y -i "$RAW/prep/drawn.png" -vf "scale=$w:-2:flags=lanczos" -c:v libwebp -quality 60 "assets/styled/selfie-hund-$w.webp"
done
convert "$src" -colorspace Gray -fuzz 18% -fill "#ff0000" "${fill[@]}" -fill black +opaque "#ff0000" -fill white -opaque "#ff0000" \
  -negate -morphology Open Disk:3 -blur 0x2 -evaluate multiply 0.35 \
  -alpha copy -channel RGB -evaluate set 0 +channel -quality 82 assets/styled/selfie-hund-tone.webp
echo "ai-selfie-hund → assets/styled/selfie-hund-{600,1086}.{avif,webp}, selfie-hund-tone.webp"
