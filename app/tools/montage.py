# usage: python tools/montage.py in1.json [in2.json ...] out.png   (stack rows of phase screenshots)
import sys, json, base64, io
from PIL import Image, ImageDraw
ins, out = sys.argv[1:-1], sys.argv[-1]
rows = []
for f in ins:
    d = json.load(open(f))
    ims = [Image.open(io.BytesIO(base64.b64decode(s))).convert('RGB') for s in d['shots']]
    for im, p in zip(ims, d['phases']):
        ImageDraw.Draw(im).text((8, 6), f"{p:.2f}", fill=(200, 255, 80))
    rows.append(ims)
w, h = rows[0][0].size
W = Image.new('RGB', (w * max(len(r) for r in rows), h * len(rows)))
for y, r in enumerate(rows):
    for x, im in enumerate(r):
        W.paste(im, (x * w, y * h))
W.save(out)
