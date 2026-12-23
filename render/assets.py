"""Turns the raw renders into the site's pictures, clips and data.  python3 render/assets.py docs raw raw2"""
import sys, os, json, subprocess
from PIL import Image, ImageFilter
import numpy as np
site, raws = sys.argv[1], sys.argv[2:]
find = lambda f: next((os.path.join(r, f) for r in reversed(raws) if os.path.exists(os.path.join(r, f))), None)
os.makedirs(site + '/img', exist_ok=True); os.makedirs(site + '/vid', exist_ok=True)
for n in ['ext','suite','bath','detail','sea','garden','dining','table','hall','plan','suite_day','sea_day','garden_day']:
    p = find(n + '.png')
    if not p: print('missing', n); continue
    Image.open(p).convert('RGB').save(f'{site}/img/{n}.jpg', quality=86, optimize=True, progressive=True)
    d = Image.open(find(n + '_d.png')).convert('L').resize((800, 450), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.5)); d.save(f'{site}/img/{n}_d.jpg', quality=80)
# which floor is where: the mask's brightness is the level number
m = np.asarray(Image.open(find('ext_m.png')).convert('RGB'))[..., 0].astype(float)
lv = np.rint(m / 255 * 16).astype(int); lv[(lv < 1) | (lv > 14)] = 0
for k in range(1, 15):                      # close the gaps that mullions and curtains leave, so a whole floor lights up
    grown = np.asarray(Image.fromarray(((lv == k) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    lv[grown & (lv == 0)] = k
Image.fromarray((lv * 16).astype(np.uint8), 'L').save(f'{site}/img/ext_m.png', optimize=True)
H, W = lv.shape; levels = {}
for k in range(1, 15):
    ys, xs = np.nonzero(lv == k)
    if len(xs): levels[k] = [round(float(xs.mean()) / W, 4), round(float(ys.mean()) / H, 4), round(float(np.percentile(xs, 99)) / W, 4)]
xs = np.nonzero((lv >= 1) & (lv <= 12))[1]; focus = {'x': round(float(xs.mean()) / W, 4), 'levels': levels}
# the blueprint: edges found in the surface directions and distances of the tower picture
n = np.asarray(Image.open(find('ext_n.png')).convert('RGB').resize((1600, 900), Image.LANCZOS)).astype(float) / 255
d = np.asarray(Image.open(find('ext_d.png')).convert('L').resize((1600, 900), Image.LANCZOS)).astype(float) / 255
def grad(a): return np.abs(np.diff(a, axis=0, append=a[-1:])) + np.abs(np.diff(a, axis=1, append=a[:, -1:]))
e = np.clip((sum(grad(n[..., i]) for i in range(3)) * 2.2 + grad(d) * 7 / (d + .1) - .24) * 1.4, 0, 1)   # the floor of .24 drops render grain
Image.fromarray((np.clip(e * 1.5, 0, 1) * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(.6)).save(f'{site}/img/ext_l.jpg', quality=82)
plan = json.load(open(find('plan.json'))) if find('plan.json') else {}
open(f'{site}/data.js', 'w').write('// made by render/assets.py: where each floor sits in the tower picture, and where each room sits on the plan\nconst FOCUS = ' + json.dumps(focus) + ';\nconst PLAN = ' + json.dumps(plan) + ';\n')
# the pool view is a supplied clip (media/pool-night-source.mp4); its first frame is the still
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{site}/vid/poolnight.mp4', '-frames:v', '1', '-q:v', '3', f'{site}/img/pool.jpg'], check=True)
# the fly-in clips: 40 rendered frames each, smoothed to 48 frames a second, every frame a key frame so they play backwards cleanly
for c in ['suite', 'sea', 'twin', 'ground', 'pool']:
    src = find(f'clip_{c}')
    if not src or len(os.listdir(src)) < 40: print('no clip', c); continue
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '16', '-i', f'{src}/%03d.png', '-vf', "minterpolate=fps=48:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,scale=960:540:flags=lanczos", '-c:v', 'libx264', '-g', '1', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{site}/vid/{c}.mp4'], check=True)
print(json.dumps(focus)[:200], plan)
