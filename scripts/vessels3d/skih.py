# Սկիհ. պտտման մարմին՝ առջևի տեսքից (նկար skih.jpg, ձախից առաջինը),
# նախշը (խաչ–նուռ–խաչ) կրկնվում է ամեն 90°-ը «փաթաթված» շերտով, տակը՝ ներքևի տեսքից (ձախից հինգերորդը)։
# Ֆոնը հավասար մոխրագույն է, դիմակը՝ գույնի տարբերությամբ (BiRefNet պետք չէ)։
# Գործարկում՝ python -I scripts/vessels3d/skih.py design/vessels/sources/skih.jpg public/vessels app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy import ndimage as ndi

SRC, OUT, JS = sys.argv[1:4]
UP = 2  # նկարը փոքր է (սկիհը ~470 px բարձր). կրկնակի մեծացնել, որ bump-ը աստիճաններ չտա
FRONT_BOX = (30, 140, 320, 632)    # առջևի տեսք
BOTTOM_BOX = (1066, 259, 1304, 500)  # ներքևի տեսք
PERIOD = 90.0  # 4 խաչ և 4 նուռ շուրջբոլորը

full = Image.open(SRC).convert('RGB')

def mask_of(im):
    a = np.asarray(im).astype(np.float32)
    bg = np.median(np.concatenate([a[:6, :6].reshape(-1, 3), a[:6, -6:].reshape(-1, 3)]), 0)
    d = np.abs(a - bg).max(2)
    fg = (d > 16) | ((a.max(2) - a.min(2)) > 20)
    fg = ndi.binary_closing(fg, iterations=2)
    fg = ndi.binary_fill_holes(fg)
    fg = ndi.binary_opening(fg, iterations=1)
    lab, n = ndi.label(fg)
    if n > 1:
        sizes = ndi.sum(fg, lab, range(1, n + 1))
        fg = lab == (int(np.argmax(sizes)) + 1)
    return fg

im = full.crop(FRONT_BOX)
im = im.resize((im.width * UP, im.height * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 60, 2))
mb = mask_of(im)
mb = ndi.binary_erosion(mb, iterations=1)  # եզրի մոխրագույն կիսապիքսելները
H, W = mb.shape
ys = np.nonzero(mb.any(1))[0]; top, bot = int(ys.min()), int(ys.max())
# առանցքը՝ ոտքի ձախ եզրից և գավաթի կենտրոնից (ոտքի աջում ստվեր կա)
cs = []
for y in range(top + 40 * UP, top + 200 * UP):
    r = np.nonzero(mb[y])[0]; cs.append((r.min() + r.max()) / 2)
ax = float(np.median(cs))
rows = []
for y in range(top + 1, bot, 2):
    row = mb[y]; a = int(round(ax))
    if not row[a]: continue
    l = r = a
    while l > 0 and row[l - 1]: l -= 1
    while r < W - 1 and row[r + 1]: r += 1
    rows.append([y, float(min(ax - l, r - ax))])  # ստվերի կողմը չհաշվել
arr = np.array(rows)
arr[:, 1] = ndi.gaussian_filter1d(ndi.median_filter(arr[:, 1], 5, mode='nearest'), 1.0, mode='nearest')

# Տեքստուրա (փոքր պատկերի և ներքևի համար)
alpha = Image.fromarray((ndi.gaussian_filter(mb.astype(np.float32), 0.7) * 255).astype(np.uint8))
tex = im.copy(); tex.putalpha(alpha)
box = (int(ax - arr[:, 1].max()) - 6, top - 6, int(ax + arr[:, 1].max()) + 6, bot + 6)
tex = tex.crop(box)
X0, Y0 = box[0], box[1]
ax -= X0; arr[:, 0] -= Y0
tex.save(f'{OUT}/skih.webp', quality=88, method=6)
t = tex.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/skih.webp', quality=82, method=6)

# «Փաթաթված» շերտ. առջևի մեկ պարբերությունը (±45°), լույսը հավասարեցված, եզրերը սահուն միացված
src = np.asarray(tex).astype(np.float32)
Ht = src.shape[0]
Wt = 512; ov = 0.2; Wx = int(Wt * (1 + ov))
yy = np.arange(Ht)
R = np.interp(yy, arr[:, 0], arr[:, 1])
ang = np.radians(-PERIOD / 2 + np.arange(Wx) / Wt * PERIOD)
X = ax + 0.96 * R[:, None] * np.sin(ang)[None, :]
Y = np.repeat(yy[:, None], Wx, 1).astype(np.float32)
strip = np.stack([ndi.map_coordinates(src[..., c], [Y, X], order=1, mode='nearest') for c in range(4)], -1)
rgb = strip[..., :3]
low = ndi.gaussian_filter(rgb, (8, Wt * 0.2, 0), mode='wrap')
mean = rgb.mean(axis=1, keepdims=True)
strip[..., :3] = np.clip(rgb * (mean / np.maximum(low, 1)) * 0.7 + rgb * 0.3, 0, 255)
tile = strip[:, :Wt].copy(); n = Wx - Wt
w = np.linspace(0, 1, n)[None, :, None]
tile[:, :n] = strip[:, Wt:] * (1 - w) + strip[:, :n] * w
tile[..., 3] = 255
tile_im = Image.fromarray(tile.astype(np.uint8), 'RGBA').convert('RGB')
tile_im = ImageEnhance.Color(tile_im).enhance(0.8)
tile_im.save(f'{OUT}/skih-tile.webp', quality=88, method=6)

# Ներքևի տեսք՝ կլոր, կենտրոնացված
b = full.crop(BOTTOM_BOX)
bm = mask_of(b)
yx = np.argwhere(bm); cy, cx = yx.mean(0); rad = np.sqrt(bm.sum() / np.pi)
s = int(rad * 2)
bc = b.crop((int(cx - rad), int(cy - rad), int(cx - rad) + s, int(cy - rad) + s)).resize((512, 512), Image.LANCZOS)
yy2, xx2 = np.mgrid[0:512, 0:512]
circ = (((yy2 - 255.5) ** 2 + (xx2 - 255.5) ** 2) < 254 ** 2).astype(np.uint8) * 255
bc.putalpha(Image.fromarray(circ))
bc.save(f'{OUT}/skih-bottom.webp', quality=86, method=6)

d = json.load(open(JS))
d['skih'] = {'tex': '/vessels/skih.webp', 'tile': '/vessels/skih-tile.webp', 'bottom': '/vessels/skih-bottom.webp',
             'w': tex.width, 'h': Ht, 'axis': round(ax, 1),
             'parts': [[[round(y, 1), round(r, 1)] for y, r in arr]], 'flats': [],
             'open': True, 'inside': 'gold', 'wrap': {'period': PERIOD, 'center': 0}}
json.dump(d, open(JS, 'w'), separators=(',', ':'))
print('skih', tex.size, 'axis', round(ax, 1), 'rows', len(arr), 'maxR', round(arr[:, 1].max(), 1), 'bottomR', round(rad, 1))
