# Gives the raw Blender render a camera-like finish (soft vignette, faint grain, gentle lens bloom)
# and writes public/images/kitchen-render.webp. Needs Pillow + numpy.
#   python scripts/finish-render.py /tmp/render/kitchen_1800.png
import sys
import numpy as np
from PIL import Image, ImageFilter

src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/render/kitchen_1800.png'
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32) / 255
h, w, _ = a.shape
# bloom: blur the brightest parts and add a little back
hi = np.clip((a - 0.82) / 0.18, 0, 1)
glow = np.asarray(Image.fromarray((hi * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 90))).astype(np.float32) / 255
a = a + glow * 0.12
# vignette
y, x = np.mgrid[0:h, 0:w]
r = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
a = a * (1 - 0.16 * np.clip(r - 0.45, 0, 1) ** 1.6)[..., None]
# grain
rng = np.random.default_rng(7)
a = a + rng.normal(0, 0.012, (h, w, 1))
out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
out.save('public/images/kitchen-render.webp', quality=86, method=6)
print('wrote public/images/kitchen-render.webp', out.size)
