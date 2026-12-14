# Օրհնության խաչ. առջևի նկարից (khach-front) և խաչի մոտիկ նկարից (khach-close, նույն խաչը 2x, առջևի նկարում՝ x=256+x/2, y=78+y/2)։
# Ելք՝ public/vessels/khach.webp (տեքստուրա, 2x), khach-relief.webp (ռելիեֆ), thumbs/khach.webp, assets.json-ում `khach`։
# Աշխատեցնել work/-ից (պետք են masks/khach-front.png, masks/khach-close.png, depthkhach-close.png).
#   ../.venv/bin/python -I ../scripts/vessels3d/khach.py ../design/vessels/sources ../public/vessels ../app/vessels3d/assets.json
import sys, json, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage

SRC, OUT, ASSETS = sys.argv[1:4]
K = 2  # տեքստուրան՝ առջևի նկարի 2x
X0, Y0, X1, Y1 = 306, 88, 718, 966  # կտրվածքը առջևի նկարում
PLATE_BOTTOM = 570  # խաչի թիթեղի վերջը (ներքևում՝ բռնակն է, պտտման մարմին)
CLOSE_END = 586  # մոտիկ նկարը օգտագործվում է մինչև այստեղ (հետո՝ առջևի նկարը)

front = Image.open(f'{SRC}/khach-front.jpg').convert('RGB')
close = Image.open(f'{SRC}/khach-close.jpg').convert('RGB')
fm = Image.open('masks/khach-front.png').convert('L')
cm = Image.open('masks/khach-close.png').convert('L')
W, H = (X1 - X0) * K, (Y1 - Y0) * K

def place(im_front, im_close, resample):
    a = np.asarray(im_front.crop((X0, Y0, X1, Y1)).resize((W, H), resample)).astype(np.float32)
    # մոտիկ նկարը՝ նույն 2x մասշտաբով, տեղաշարժը՝ (256-X0)*2, (78-Y0)*2
    b = np.zeros_like(a)
    ox, oy = (256 - X0) * K, (78 - Y0) * K
    cb = np.asarray(im_close).astype(np.float32)
    sx0, sy0 = max(0, -ox), max(0, -oy)
    dx0, dy0 = max(0, ox), max(0, oy)
    w = min(cb.shape[1] - sx0, W - dx0); h = min(cb.shape[0] - sy0, H - dy0)
    b[dy0:dy0 + h, dx0:dx0 + w] = cb[sy0:sy0 + h, sx0:sx0 + w]
    y = np.arange(H)[:, None] / K + Y0
    t = np.clip((CLOSE_END - y) / 6, 0, 1)  # 6 px սահուն անցում
    if a.ndim == 3: t = t[..., None]
    return a * (1 - t) + b * t

rgb = place(front, close, Image.BICUBIC)
alpha = place(fm, cm, Image.BILINEAR)
mask = alpha > 128
# Թիթեղի բոլոր մասերը՝ միայն ամենամեծ կապակցված կտորը և դրան կպածները (մանր աղբ չլինի)
lab, n = ndimage.label(mask)
sizes = ndimage.sum(mask, lab, range(1, n + 1))
mask = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 400])

# Գույնը թափանցիկ տեղերում՝ մոտակա անթափանց պիքսելից (եզրերի կողերը ֆոնի գույն չստանան)
_, (iy, ix) = ndimage.distance_transform_edt(~mask, return_indices=True)
filled = rgb[iy, ix]
out = np.dstack([filled, np.where(mask, 255, 0)]).clip(0, 255).astype(np.uint8)
os.makedirs(f'{OUT}/thumbs', exist_ok=True)
Image.fromarray(out, 'RGBA').save(f'{OUT}/khach.webp', quality=88, method=6)

# Ռելիեֆ. մոտիկ նկարի խորությունը՝ առանց ընդհանուր թեքության (high-pass), գումարած եզրերի կլորացում
depth = np.asarray(Image.open('depthkhach-close.png')).astype(np.float32) / 65535
dimg = Image.fromarray(depth)
d = place(Image.new('F', front.size, 0), dimg, Image.BILINEAR)
pm = mask & ((np.arange(H)[:, None] / K + Y0) < CLOSE_END)
base = ndimage.gaussian_filter(np.where(pm, d, 0), 40) / np.maximum(ndimage.gaussian_filter(pm.astype(np.float32), 40), 1e-3)
hp = np.where(pm, d - base, 0)
lo, hi = np.percentile(hp[pm], [2, 99.5])
hp = np.clip((hp - lo) / (hi - lo), 0, 1)
edge = np.clip(ndimage.distance_transform_edt(pm) / (6 * K), 0, 1) ** 0.6  # եզրը կլորացված
relief = (hp * 0.85 + 0.15) * edge
Image.fromarray((relief * 255).astype(np.uint8)).save(f'{OUT}/khach-relief.webp', quality=92)

# Թիթեղի եզրագիծը (անցքերով)՝ 2x պիքսելներով
plate = mask.copy()
cut = int((PLATE_BOTTOM - Y0) * K)
plate[cut:] = False
lab, n = ndimage.label(plate)
sizes = ndimage.sum(plate, lab, range(1, n + 1))
plate = lab == (int(np.argmax(sizes)) + 1)
cs, hier = cv2.findContours(plate.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
outer, holes = None, []
for i, c in enumerate(cs):
    a = cv2.contourArea(c)
    if a < 60: continue
    p = cv2.approxPolyDP(c, 0.9, True)[:, 0, :].tolist()
    if hier[0][i][3] < 0:
        if outer is None or a > cv2.contourArea(np.array(outer)): outer = p
    else:
        holes.append(p)

# Բռնակ՝ պտտման մարմին, առանցքի շուրջ կենտրոնական հատվածից
axis = (511.5 - X0) * K
rows = []
fmask = np.asarray(fm) > 128
for y in range(PLATE_BOTTOM - 10, 959, 2):
    r = np.nonzero(fmask[y])[0]
    if not len(r): break
    # կենտրոնի շուրջ անընդհատ հատված
    c = int(511)
    if not fmask[y, c]: continue
    l = c; rr = c
    while l > 0 and fmask[y, l - 1]: l -= 1
    while rr < 1023 and fmask[y, rr + 1]: rr += 1
    half = (rr - l + 1) / 2
    if y < PLATE_BOTTOM: half = min(half, 27)  # թիթեղի մեջ մտնող վիզը
    rows.append([round((y - Y0) * K, 1), round(half * K * 0.98, 1)])
# հարթեցում
rr_ = np.array([r[1] for r in rows]); rr_ = ndimage.median_filter(rr_, 3)
rows = [[r[0], float(v)] for r, v in zip(rows, rr_)]

# Հաստությունը՝ կողքի նկարից. թիթեղը ≈ 0.4 բռնակի տրամագծից (բռնակ ≈ 52 px առջևի նկարում)
thick = round(52 * 0.4 * K, 1)

assets = json.load(open(ASSETS))
assets['khach'] = {
    'tex': '/vessels/khach.webp', 'relief': '/vessels/khach-relief.webp', 'w': W, 'h': H, 'axis': axis,
    'plateBottom': cut, 'outline': outer, 'holes': holes, 'parts': [rows], 'thick': thick,
}
json.dump(assets, open(ASSETS, 'w'), ensure_ascii=False, separators=(',', ':'))

t = Image.fromarray(out, 'RGBA').crop((0, 0, W, H)); t.thumbnail((180, 180), Image.LANCZOS)
t.save(f'{OUT}/thumbs/khach.webp', quality=82, method=6)
print('ok', W, H, len(outer), [len(h) for h in holes], len(rows), rows[:3], rows[-3:])
