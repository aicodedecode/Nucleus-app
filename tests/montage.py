"""python3 tests/montage.py out.png a.png b.png ... — side-by-side review sheet (scaled to a common height)."""
import sys
from PIL import Image
out, files = sys.argv[1], sys.argv[2:]
H = int(dict(a.split('=') for a in [x for x in files if '=' in x]).get('h', 900)) if any('=' in x for x in files) else 900
files = [f for f in files if '=' not in f]
ims = [Image.open(f).convert('RGB') for f in files]
ims = [im.resize((round(im.width * H / im.height), H)) for im in ims]
W = sum(im.width for im in ims) + 12 * (len(ims) - 1)
sheet = Image.new('RGB', (W, H), (120, 120, 120))
x = 0
for im in ims:
    sheet.paste(im, (x, 0)); x += im.width + 12
sheet.save(out)
