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

# A finished drawing (white ground, grayscale) → assets/styled/<name>-<w>.{avif,webp}
# for each width, plus <name>-tone.webp: the accent wash under everything that
# isn't connected to the white ground, at 35 %.
drawn_out() {
  local prep="$1" name="$2"; shift 2
  for w in "$@"; do
    ffmpeg -v error -y -i "$prep" -vf "scale=$w:-2:flags=lanczos" -c:v libaom-av1 -crf 32 -still-picture 1 -pix_fmt yuv420p "assets/styled/$name-$w.avif"
    ffmpeg -v error -y -i "$prep" -vf "scale=$w:-2:flags=lanczos" -c:v libwebp -quality 60 "assets/styled/$name-$w.webp"
  done
  python3 - "$prep" "assets/styled/$name-tone.webp" <<'PY'
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
g = np.asarray(Image.open(sys.argv[1]).convert("L"))
lab, _ = nd.label(g > 240)
border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
fig = ~np.isin(lab, list(border))
fig = nd.binary_closing(fig, iterations=6)
fig = nd.binary_opening(fig, iterations=3)
a = Image.fromarray((fig * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
a = a.point(lambda v: int(v * 0.35))
out = Image.new("RGBA", a.size, (0, 0, 0, 0))
out.putalpha(a)
out.save(sys.argv[2], quality=82)
PY
}

# me throwing my son up, drawn as a manga panel by an image model from my
# photo. White ground: a grayscale drawing (multiplied on the page) + a wash
# mask for the figures, like the selfie above. His face is covered on the
# page by the 息子 seal (pages/me/scenes.ts), not erased in the files.
src="$RAW/manga-wurf.png"
# In the photo I threw him higher than the model drew it: the two figures are
# separate (white between them), so cut him out and lift him LIFT px further
# away from my hands (the canvas grows at the top).
LIFT=420
python3 - "$src" "$RAW/prep/wurf-drawn.png" "$LIFT" <<'PY'
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
g = Image.open(sys.argv[1]).convert("L")
lift = int(sys.argv[3])
a = np.asarray(g)
lab, n = nd.label(nd.binary_dilation(a < 200, iterations=6))
sizes = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
objs = nd.find_objects(lab)
# the child: the big figure whose box starts highest
kid = min((i for i in range(n) if sizes[i] > 5000), key=lambda i: objs[i][0].start) + 1
mask = nd.binary_dilation(lab == kid, iterations=4)
H, W = a.shape
out = np.full((H + lift, W), 255, np.uint8)
out[lift:] = np.where(mask, 255, a)  # me, moved down
out[:H][mask] = a[mask]  # him, where he was
img = Image.fromarray(out).point(lambda v: max(0, min(255, round((v - 10) * 255 / (245 - 10)))))  # = -level 4%,96%
img.save(sys.argv[2])
print("wurf-drawn", img.size)
PY
drawn_out "$RAW/prep/wurf-drawn.png" wurf-drawn 600 1024
echo "manga-wurf → assets/styled/wurf-drawn-{600,1024}.{avif,webp}, wurf-drawn-tone.webp"

# cooking: dim sum folded by hand, udon with crispy pork and peas, drawn as a
# manga panel by an image model (only my hands and forearms in it)
magick "$RAW/manga-kochen.png" -colorspace Gray -level 4%,96% "$RAW/prep/kochen-drawn.png"
drawn_out "$RAW/prep/kochen-drawn.png" kochen-drawn 600 1100 1536
echo "manga-kochen → assets/styled/kochen-drawn-{600,1100,1536}.{avif,webp}, kochen-drawn-tone.webp"

# coding at my desk, first-person, drawn as a manga panel by an image model
# from a photo of my room (only my hands in it)
magick "$RAW/manga-coden.png" -colorspace Gray -level 4%,96% "$RAW/prep/coden-drawn.png"
drawn_out "$RAW/prep/coden-drawn.png" coden-drawn 600 1100 1536
echo "manga-coden → assets/styled/coden-drawn-{600,1100,1536}.{avif,webp}, coden-drawn-tone.webp"

# two skate tricks, drawn as manga frame sequences by an image model from my
# videos. GIFs are far too heavy for the page: looping VP9 WebM + an H.264 MP4
# for older Safari (Fedora's ffmpeg has OpenH264, no x264), grayscale, 25 fps
# with the GIF's own frame timing kept, + a poster from the first frame. Both
# are cropped inside their drawn frame border: on the page the panel is the
# frame (the first one also sits 4:3 inside a white 16:9 canvas), and the
# frame number in the top left corner is cut off too.
skate() {
  local src="$1" name="$2" crop="$3"
  local vf="${crop:+crop=$crop,}fps=25,format=gray,format=yuv420p"
  ffmpeg -v error -y -i "$src" -vf "$vf" -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -an "assets/styled/$name.webm"
  ffmpeg -v error -y -i "$src" -vf "$vf" -c:v libopenh264 -b:v 900k -movflags +faststart -an "assets/styled/$name.mp4"
  ffmpeg -v error -y -i "$src" -vf "${crop:+crop=$crop,}format=gray" -frames:v 1 -c:v libwebp -quality 70 "assets/styled/$name-poster.webp"
}
skate "$RAW/skate-1.gif" skate-1 538:488:236:26
skate "$RAW/skate-2.gif" skate-2 842:464:94:38
# me and my son fooling around, same treatment; his face is covered by a
# mask drawn into every frame
skate "$RAW/quatsch.gif" quatsch 560:320:70:16
echo "quatsch.gif → assets/styled/quatsch.{webm,mp4}, quatsch-poster.webp"
echo "skate-{1,2}.gif → assets/styled/skate-{1,2}.{webm,mp4}, skate-{1,2}-poster.webp"
