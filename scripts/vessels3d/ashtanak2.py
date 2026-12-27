# Նոր աշտանակ (տիրոջ նկարներից, 2026-12-12)՝ design/vessels/sources/ashtanak2-front.jpg (առջևի տեսք, մոմով)։
# Մարմինը՝ պտտման մարմին, հիմքը՝ ութանկյուն (facets), մոմը՝ առանձին պտտման մարմին նույն նկարից։
# Բոցը, պատրույգը և լույսը կոդում են (viewer.ts, addCandle)։ Նկարի բոցը չի օգտագործվում։
# Գործարկում (work/-ից, պետք է masks/ashtanak2-front.png՝ rm.py-ով).
#   ../.venv/bin/python -I ../scripts/vessels3d/ashtanak2.py ../design/vessels/sources ../public/vessels ../app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OUT, JS = sys.argv[1:4]
UP = 2               # տեքստուրան՝ 2x (նախշի ռելիեֆը աստիճաններ չտա)
AX = 431.5           # առանցքը (չափված ոտքից և ձողից)
FLAME = (68, 124)    # նկարի բոցը (վերև, ներքև)՝ բոցի չափի համար
WICK = (124, 136)    # պատրույգ
CANDLE = (137, 300)  # մոմ՝ գագաթից մինչև բաժակի եզրը (ներքևը՝ բնի մեջ, կոդում)
HOLDER = (318, 1088) # մարմին՝ բաժակի եզրից մինչև հիմքի տակ
# Ափսե (կաթիլների համար)՝ գոգավոր. նկարում վերևի էլիպսը եզրագիծը «հովանոցի» պես էր դարձնում։ Ուղին՝ ձողից ներքև մինչև հատակ,
# հատակով դուրս (եզրին մոտ՝ թեթև բարձրանում է), ներսի պատով վեր, եզրի վրայով, հետո՝ դրսի կողմը (նկարից)։
DISH_CUT = (462, 482)
DISH = [(464, 27), (472, 28), (476, 31), (477, 45), (476.5, 70), (475, 86), (472, 94), (469, 98), (468, 102), (470, 105), (474, 106.5), (480, 106.5)]
DISH_IN = (1, 8)     # DISH-ի ներսի մասը (հատակ + պատ + եզրի վերև)՝ հարթ արույր, ոչ թե լուսանկար
SOCKET = 352         # բաժակի ներսի հատակը (մոմը նստում է այստեղ)
FACETS = 916         # այստեղից ներքև՝ ութանկյուն հիմք
BASE_FLAT = 1066     # հիմքի ներքևի եզրը հեռանկարում նեղանում է. այստեղից շառավիղը հաստատուն

im = Image.open(f'{SRC}/ashtanak2-front.jpg').convert('RGB')
m = np.asarray(Image.open('masks/ashtanak2-front.png').convert('L')) > 128
lab, n = ndi.label(m)
m = lab == (int(np.argmax(ndi.sum(m, lab, range(1, n + 1)))) + 1)


def radius(y):
    r = np.nonzero(m[y])[0]
    return float(min(AX - r.min() + 0.5, r.max() + 0.5 - AX)) if len(r) else 0.0


def profile(y0, y1, step=2, clamp=None):
    ys = list(range(y0, y1 + 1, step))
    rs = np.array([radius(y) for y in ys])
    if clamp: rs = np.minimum(rs, clamp)
    rs = ndi.median_filter(rs, size=3, mode='nearest')
    return ys, rs


ys, rs = profile(*HOLDER)
flat_r = radius(BASE_FLAT)
rs = np.array([flat_r if y >= BASE_FLAT else r for y, r in zip(ys, rs)])
rows = [(y, float(r)) for y, r in zip(ys, rs) if not DISH_CUT[0] <= y <= DISH_CUT[1]]
k = next(i for i, (y, _) in enumerate(rows) if y > DISH_CUT[1])
rows = rows[:k] + DISH + rows[k:]
holder = [[y * UP, round(float(r) * UP, 1)] for y, r in rows]
cr = float(np.median([radius(y) for y in range(180, 300)]))
cys, crs = profile(*CANDLE, clamp=cr)
candle = [[y * UP, round(float(r) * UP, 1)] for y, r in zip(cys, crs)]

# Տեքստուրա՝ 2x, ֆոնը լցված մոտակա պիքսելներով (եզրերը ֆոնի գույն չստանան), բոցը՝ կտրված
x0, x1 = 250, 614
top, bottom = WICK[1] - 2, 1104
crop = im.crop((x0, top, x1, bottom)).resize(((x1 - x0) * UP, (bottom - top) * UP), Image.LANCZOS)
cm = Image.fromarray((m[top:bottom, x0:x1] * 255).astype(np.uint8)).resize(crop.size, Image.BILINEAR)
a = np.asarray(crop).astype(np.float32)
mk = np.asarray(cm) > 128
_, (iy, ix) = ndi.distance_transform_edt(~mk, return_indices=True)
rgb = a[iy, ix]
Image.fromarray(np.dstack([rgb, np.where(mk, 255, 0)]).astype(np.uint8), 'RGBA').save(f'{OUT}/ashtanak.webp', quality=90, method=6)
W, H = crop.size
sh = lambda rows: [[r[0] - top * UP, r[1]] for r in rows]

assets = json.load(open(JS))
assets['ashtanak'] = {
    'tex': '/vessels/ashtanak.webp', 'w': W, 'h': H, 'axis': (AX - x0) * UP, 'parts': [sh(holder)], 'flats': [], 'open': True,
    'facets': [(FACETS - top) * UP, 8],
    'candle': sh(candle), 'socket': [(SOCKET - top) * UP, round((radius(SOCKET) - 3) * UP, 1)],
    'dish': sh([[y * UP, r * UP] for y, r in DISH[DISH_IN[0]:DISH_IN[1] + 1]]),
    'flame': [(FLAME[0] - top) * UP, (FLAME[1] - top) * UP], 'wick': [(WICK[0] - top) * UP, (WICK[1] - top) * UP],
}
json.dump(assets, open(JS, 'w'), ensure_ascii=False, separators=(',', ':'))
t = Image.fromarray(np.dstack([np.asarray(im), m * 255]).astype(np.uint8), 'RGBA').crop((250, 50, 614, 1104)); t.thumbnail((180, 180), Image.LANCZOS)
t.save(f'{OUT}/thumbs/ashtanak.webp', quality=82, method=6)
print('ok', W, H, len(holder), len(candle), 'candle r', cr, 'flat r', flat_r)
