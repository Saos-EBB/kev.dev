"""Hokusai's Great Wave → the breakers of the welle look on /me.

Source: Katsushika Hokusai, "Under the Wave off Kanagawa" (ca. 1830–32),
The Metropolitan Museum of Art, H. O. Havemeyer Collection, public domain
(Open Access, CC0): https://www.metmuseum.org/art/collection/search/45434
Image: https://images.metmuseum.org/CRDImages/as/original/DP130155.jpg

The paper sky is cut away so the shader's dusk sky shows through. Foam, clouds
and paper are almost the same cream, so color alone can't separate them; the
blue ink lines can. The sky is flood-filled from the top and right edges up to
the (slightly thickened) ink lines, then grown into the grey band at the
horizon. The title cartouche and the signature sit in the sky and go with it.

usage: python3 tools/great-wave.py <DP130155.jpg> <out-dir>
writes great-wave-2400.webp and great-wave-1400.webp (RGBA). Needs numpy,
scipy and Pillow.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

src, out = sys.argv[1:3]
img = Image.open(src).convert("RGB")
W, H = img.size
im = np.asarray(img).astype(np.int16)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
luma = 0.299 * r + 0.587 * g + 0.114 * b

# ink: the blue lines and anything dark
ink = ((b - r) > 10) | (luma < 115)
st = nd.generate_binary_structure(2, 1)
RAD = 4  # seals small gaps in the lines (at full scan resolution)
wall = nd.binary_dilation(ink, st, iterations=RAD)
lab, _ = nd.label(~wall)
seeds = set(np.unique(lab[:5, :])) | set(np.unique(lab[: H // 3, -5:]))
seeds.discard(0)
sky = np.isin(lab, list(seeds))
sky = nd.binary_dilation(sky, st, iterations=RAD) & ~ink

# the grey band at the horizon (darker than the line threshold): grow the sky
# into neutral grey that isn't blue, below the wave crest only
grey = (np.abs(r - b) < 28) & ((b - r) < 6) & (luma > 60) & (luma < 215)
grey[: int(H * 0.55)] = False
sky = nd.binary_propagation(sky, mask=sky | grey)

# title cartouche and signature, top left, entirely in the sky
x0, x1, y0, y1 = int(W * 0.012), int(W * 0.1), int(H * 0.05), int(H * 0.31)
box = np.zeros_like(sky)
box[y0:y1, x0:x1] = True
sky |= box & (luma > 0)  # the whole box: it lies above the wave's slope

alpha = Image.fromarray(np.where(sky, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
rgba = img.copy()
rgba.putalpha(alpha)
for w in (2400, 1400):
    rgba.resize((w, round(H * w / W)), Image.LANCZOS).save(f"{out}/great-wave-{w}.webp", quality=82, method=6)
print("sky", round(float(sky.mean()), 3))
