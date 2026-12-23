# Փարչ (նոր, 2026-12-16). տիրոջ «կողքից» նկարից (sapor2-side.jpg). պտտման մարմին + ծորակ + կլոր խողովակ-բռնակ։
# Ֆոնը բաց է և միագույն, ուստի դիմակը՝ գույնի տարբերությամբ (rembg պետք չէ)։
# python3 -I scripts/vessels3d/sapor2.py design/vessels/sources public/vessels app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as ndi
from skimage.morphology import skeletonize
IMG, OUT, JS = sys.argv[1:4]

def mask_of(path, cut, loop=None):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    d = np.abs(a - a[5, 5]).sum(2)
    raw = d > 18
    raw[cut:] = False  # ներքևի գրությունը և գծերը
    m = ndi.binary_closing(ndi.binary_opening(raw, np.ones((5, 5))), np.ones((5, 5)), iterations=2)
    f = ndi.binary_fill_holes(m)
    if loop:  # բռնակի օղակի ներսը՝ ֆոն
        lab, _ = ndi.label(f & ~m)
        if lab[loop]: f[ndi.binary_dilation(lab == lab[loop], iterations=2)] = False
    m = ndi.binary_opening(f, np.ones((9, 9)))
    lab, n = ndi.label(m)
    return lab == (int(np.argmax(ndi.sum(m, lab, range(1, n + 1)))) + 1)

src = f'{IMG}/sapor2-side.jpg'
mb = mask_of(src, 1697, (600, 300))
H, W = mb.shape
ys = np.nonzero(mb.any(1))[0]; top, bot = int(ys.min()), int(ys.max())
ax = float(np.median([(np.nonzero(mb[y])[0].min() + np.nonzero(mb[y])[0].max()) / 2 for y in range(bot - 60, bot - 3)]))

def right(y):
    r = np.nonzero(mb[y])[0]; return float(r.max()) - ax

# Շուրթը՝ վերևից մինչև պարանոցը. ձախը (բռնակի կողմ)՝ կլոր, աջը՝ ծորակ։
LIP0, NECK = 335, 480
neck_r = np.mean([right(y) for y in range(NECK, NECK + 60, 4)])
rows = []
for y in range(LIP0, bot - 1, 4):
    rr = right(y)
    if y < NECK:
        k = (y - LIP0) / (NECK - LIP0)
        rl = 222 + (neck_r - 222) * (k ** 0.7)
        rows.append([y, rl, ax, max(rr, rl)])
    else:
        rows.append([y, rr, ax, rr])
arr = np.array(rows, float)
arr[:, 1] = ndi.gaussian_filter1d(arr[:, 1], 1.0, mode='nearest')
arr[:, 3] = ndi.gaussian_filter1d(ndi.median_filter(arr[:, 3], 5, mode='nearest'), 1.2, mode='nearest')

# Բռնակ = դիմակ՝ մարմնից դուրս, ձախ կողմում։
body = np.zeros_like(mb)
for y, rl, cx, rr in arr:
    y = int(y); body[y:y + 4, int(cx - rl):int(cx + rr) + 1] = True
handle = mb & ~ndi.binary_dilation(body, iterations=3)
handle[:, int(ax):] = False
lab, n = ndi.label(handle)
handle = lab == (int(np.argmax(ndi.sum(handle, lab, range(1, n + 1)))) + 1)
dist = ndi.distance_transform_edt(handle)
sk = skeletonize(handle)
# կմախքը՝ կարգավորված ուղի. սկսել ամենաներքևի ծայրից, ամեն քայլին՝ ամենամոտ չայցելած հարևանը
pts = {(int(y), int(x)) for y, x in zip(*np.nonzero(sk))}
def nb(p): return [(p[0] + dy, p[1] + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and (p[0] + dy, p[1] + dx) in pts]
ends = [p for p in pts if len(nb(p)) == 1]
start = max(ends, key=lambda p: p[0])
path, seen, cur = [start], {start}, start
while True:
    nx = [q for q in nb(cur) if q not in seen]
    if not nx: break
    cur = min(nx, key=lambda q: abs(q[0] - cur[0]) + abs(q[1] - cur[1])); path.append(cur); seen.add(cur)
# Ծայրերի գնդիկները (ներքևի կաթիլը և վերևի գալարը)՝ հեռավորության քարտեզի ամենահաստ կետը իրենց շրջանում։
free = mb & ~ndi.binary_dilation(body, iterations=1)
def ball(y0, y1, x0, x1):
    dd = ndi.distance_transform_edt(free)[y0:y1, x0:x1]
    i = np.unravel_index(int(np.argmax(dd)), dd.shape)
    return [x0 + i[1], y0 + i[0], float(dd[i])]
drop, curl = ball(985, 1050, 340, 435), ball(405, 465, 440, 515)
# ուղին՝ մինչև գալարի գնդիկի վերևը (դրանից հետո կմախքը մտնում է շուրթի մեջ)
cut = next(i for i, p in enumerate(path) if p[0] < curl[1] and p[1] > curl[0] - 40)
path = [p for p in path[:cut] if p[0] < drop[1] - drop[2]]
r = float(np.median([dist[p] for p in path]))
main = [[drop[0], drop[1], r]] + [[p[1], p[0], r] for p in path[::6]] + [[curl[0], curl[1] - curl[2] * 0.9, r], [curl[0], curl[1], r]]
# Բռնակը անմիջապես կպնում է մարմնին (տիրոջ որոշումը, 2026-12-23. արանքում ոչ մի կտոր). վերևի աղեղը սահուն մոտեցվում է
# շուրթի եզրին, ներքևը մնում է իր տեղում (այնտեղ արդեն կպած է)։
SHIFT = 33
arc = np.array(main, float)
turn = int(np.argmin(arc[:, 1]))  # աղեղի գագաթը. դրանից հետո՝ կլոր իջնել մինչև գնդիկը
arc = np.vstack([arc[:turn + 1], [[curl[0] - 13, curl[1] - 79, r], [curl[0] - 2, curl[1] - 48, r], [curl[0], curl[1], r]]])
arc[1:-1, :2] = ndi.gaussian_filter1d(arc[:, :2], 1.6, axis=0, mode='nearest')[1:-1]
# մակերեսը՝ նկարի բռնակի նույն տեղից (չշարժված), իսկ վերևի իջվածքը՝ աղեղի մաքուր մասից
skin = arc[:, :2].copy(); n = len(arc) - turn
skin[turn:] = skin[[max(2, turn - 1 - i * 3) for i in range(n)]]
skin[:18] = skin[[36 - i for i in range(18)]]  # ներքևի ծայրն էլ (նկարում այնտեղ բռնակը նեղանում է, ֆոնն էր երևում)
k = np.clip((arc[0, 1] - 80 - arc[:, 1]) / (arc[0, 1] - 80 - curl[1]), 0, 1); k[turn:] = 1
arc[:, 0] += SHIFT * k * k * (3 - 2 * k)
main = arc.tolist(); curl = [curl[0] + SHIFT, curl[1], curl[2], curl[0]]; drop.append(drop[0])
tubes = [main]
balls = [drop, curl]
tube = main
print('handle', len(tube), 'from', tube[0], 'to', tube[-1], 'skeleton', len(pts), 'ends', len(ends))

pad = 10
box = (int(np.nonzero(mb.any(0))[0].min()) - pad, top - pad, int(np.nonzero(mb.any(0))[0].max()) + pad, bot + pad)
im = Image.open(src).convert('RGB')
crop = ImageEnhance.Sharpness(im.crop(box)).enhance(1.3)
alpha = Image.fromarray((ndi.binary_dilation(mb, iterations=2) * 255).astype(np.uint8)).crop(box)
crop.putalpha(alpha)
crop.save(f'{OUT}/sapor.webp', quality=88, method=6)
# Ցանկի նկարը՝ 3/4 տեսքից (խաչով մեդալիոնը երևում է)
t34 = Image.open(f'{IMG}/sapor2-34.jpg').convert('RGB'); m34 = mask_of(f'{IMG}/sapor2-34.jpg', 1690, (500, 330))
yy, xx = np.nonzero(m34); b = (int(xx.min()), int(yy.min()), int(xx.max()) + 1, int(yy.max()) + 1)
th = t34.crop(b); th.putalpha(Image.fromarray((m34 * 255).astype(np.uint8)).crop(b))
th.thumbnail((180, 180), Image.LANCZOS); th.save(f'{OUT}/thumbs/sapor.webp', quality=84, method=6)
X0, Y0 = box[0], box[1]
d = json.load(open(JS))
d['sapor'] = {'tex': '/vessels/sapor.webp', 'w': crop.width, 'h': crop.height, 'axis': round(ax - X0, 1),
  'parts': [[[round(y - Y0, 1), round(rl, 1), round(cx - X0, 1), round(rr, 1)] for y, rl, cx, rr in arr]],
  'flats': [], 'open': True,
  # բերանի ձևը (տես viewer.ts, shapeJugLip). եզրի բարձրությունները՝ չափված նկարի վերևի եզրագծից
  'lip': {'top': 92, 'neck': 237, 'neckR': 178, 'rim': [150, 90, 108], 'spout': 80, 'plain': 165, 'bead': 7}, 
  # կանթը՝ ձեռքով նրբացված (տերը 2026-12-23. նկարի հաստությամբ տգեղ էր)
  'handleTubes': [[[409, 134, 19], [392, 100, 19.5], [354, 66, 21], [304, 45, 23], [240, 44, 24.5], [178, 66, 26], [127, 111, 26.5], [94, 172, 27], [79, 244, 27], [83, 322, 26.5], [105, 402, 25.5], [139, 478, 24], [177, 548, 23], [212, 612, 21.5], [241, 668, 20], [263, 716, 19], [282, 752, 19], [302, 776, 19]]],
  'handleBalls': [[405, 136, 24], [292, 766, 27]]}
json.dump(d, open(JS, 'w'), separators=(',', ':'))
print('ok axis', ax, 'rows', len(arr), crop.size)
