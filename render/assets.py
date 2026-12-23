"""Turns the raw renders into the site's pictures and works out where each floor sits in the tower image."""
import sys, json
from PIL import Image, ImageFilter
import numpy as np
raw, out = sys.argv[1], sys.argv[2]
names = ['ext','suite','bath','detail','sea','garden','dining','table','hall','pool']
for n in names:
    try: im = Image.open(f'{raw}/{n}.png').convert('RGB')
    except FileNotFoundError: print('missing', n); continue
    if n == 'ext': im = im.resize((2400, 1350), Image.LANCZOS)
    im.save(f'{out}/{n}.jpg', quality=86, optimize=True, progressive=True)
    d = Image.open(f'{raw}/{n}_d.png').convert('L').filter(ImageFilter.GaussianBlur(2.5)); d.save(f'{out}/{n}_d.jpg', quality=80)
m = np.asarray(Image.open(f'{raw}/ext_m.png').convert('RGB').filter(ImageFilter.MedianFilter(3))) > 127
r, g, b = m[..., 0], m[..., 1], m[..., 2]
ids = {1: r & ~g & ~b, 2: ~r & g & ~b, 3: ~r & ~g & b, 4: r & g & ~b, 5: r & ~g & b}
clean = np.zeros(m.shape, np.uint8); focus = {}
cols = {1: (255, 0, 0), 2: (0, 255, 0), 3: (0, 0, 255), 4: (255, 255, 0), 5: (255, 0, 255)}
H, W = r.shape
for k, a in ids.items():
    clean[a] = cols[k]; ys, xs = np.nonzero(a)
    focus[k] = [round(float(xs.mean()) / W, 4), round(float(ys.mean()) / H, 4)] if len(xs) else [.5, .5]
Image.fromarray(clean).filter(ImageFilter.MaxFilter(3)).save(f'{out}/ext_m.png', optimize=True)
tower = ids[1] | ids[2] | ids[3]; xs = np.nonzero(tower)[1]; focus['x'] = round(float(xs.mean()) / W, 4)
open(f'{out}/../data.js', 'w').write('// made by render/assets.py: where each floor sits in the tower picture\nconst FOCUS = ' + json.dumps(focus) + ';\n')
print(focus)
