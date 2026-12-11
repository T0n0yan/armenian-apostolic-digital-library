# Սկիհեր. պտտման մարմին՝ առջևի տեսքից, նախշը կրկնվում է ամեն 90°-ը «փաթաթված» շերտով,
# ներսը՝ ոսկեզօծ, տակը (եթե կա)՝ ներքևի տեսքից։
# skih՝ skih.jpg (5 տեսք, ձախից առաջինը, խաչ–նուռ), skih2՝ skih2.jpg (մեկ տեսք, խաչ–հրեշտակ)։
# Ֆոնը հավասար մոխրագույն է, դիմակը՝ գույնի տարբերությամբ (BiRefNet պետք չէ)։
# Գործարկում՝ python -I scripts/vessels3d/skih.py design/vessels/sources public/vessels app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy import ndimage as ndi

SRCDIR, OUT, JS = sys.argv[1:4]
ITEMS = {
    # up՝ փոքր նկարը մեծացնել, որ bump-ը աստիճաններ չտա. front/bottom՝ տեսքերի շրջանակը նկարում
    'skih': dict(src='skih.jpg', up=2, front=(30, 140, 320, 632), bottom=(1066, 259, 1304, 500)),
    # skih2. հրեշտակը (30°–61°) չպետք է կիսվի. պատուհանը՝ −29°…61°, կարը՝ որթի վրա, խառնումը՝ նեղ
    'skih2': dict(src='skih2.jpg', up=1, front=(270, 100, 760, 1000), bottom=None, center=16.0, ov=0.06),
}
PERIOD = 90.0  # 4 խաչ շուրջբոլորը, արանքում՝ նուռ կամ հրեշտակ


def mask_of(im):
    a = np.asarray(im).astype(np.float32)
    # ֆոնը տող առ տող (վերևից ներքև մի քիչ բացանում է)՝ ձախ եզրից (աջում կարող է հարևան տեսքը լինել)
    bg = np.median(a[:, :6], 1)[:, None, :]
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


def build(name, src, up, front, bottom, center=0.0, ov=0.2):
    full = Image.open(f'{SRCDIR}/{src}').convert('RGB')
    im = full.crop(front)
    if up > 1: im = im.resize((im.width * up, im.height * up), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(2, 60, 2))
    mb = ndi.binary_erosion(mask_of(im), iterations=1)  # եզրի մոխրագույն կիսապիքսելները
    H, W = mb.shape
    ys = np.nonzero(mb.any(1))[0]; top, bot = int(ys.min()), int(ys.max())
    # առանցքը՝ գավաթից (ոտքի մի կողմում ստվեր կա)
    cs = []
    for y in range(top + (bot - top) // 12, top + (bot - top) // 3):
        r = np.nonzero(mb[y])[0]; cs.append((r.min() + r.max()) / 2)
    ax = float(np.median(cs))
    # Եթե բերանից ներսը (ոսկին) երևում է, արտաքին պատը սկսել առջևի եզրից, որ ոսկին դրսում չհայտնվի
    a = np.asarray(im).astype(int)
    col = a[:, int(ax) - 3:int(ax) + 4].mean(1)
    warm = (col[:, 0] - col[:, 2] > 45) & ((col[:, 0] - col[:, 2]) / (col[:, 0] + 1) > 0.35) & (np.arange(H) < top + (bot - top) // 4)
    # միայն իրական ոսկե շերտ (մի քանի տող անընդմեջ), ոչ թե առանձին տաք պիքսելներ
    warm = ndi.binary_opening(warm, structure=np.ones(5 * up))
    gold = np.nonzero(warm)[0]
    start = int(gold.max()) + 2 * up if len(gold) else top + 1
    rows = []
    for y in range(start, bot, 2):
        row = mb[y]; c = int(round(ax))
        if not row[c]: continue
        l = r = c
        while l > 0 and row[l - 1]: l -= 1
        while r < W - 1 and row[r + 1]: r += 1
        rows.append([y, float(min(ax - l, r - ax))])  # ստվերի կողմը չհաշվել
    arr = np.array(rows)
    arr[:, 1] = ndi.gaussian_filter1d(ndi.median_filter(arr[:, 1], 5, mode='nearest'), 1.0, mode='nearest')

    # Տեքստուրա (փոքր պատկերի համար՝ ամբողջը, ոսկեզօծ բերանով)
    alpha = Image.fromarray((ndi.gaussian_filter(mb.astype(np.float32), 0.7) * 255).astype(np.uint8))
    tex = im.copy(); tex.putalpha(alpha)
    R0 = arr[:, 1].max()
    box = (int(ax - R0) - 6, top - 6, int(ax + R0) + 6, bot + 6)
    tex = tex.crop(box)
    ax -= box[0]; arr[:, 0] -= box[1]
    tex.save(f'{OUT}/{name}.webp', quality=88, method=6)
    t = tex.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/{name}.webp', quality=82, method=6)

    # «Փաթաթված» շերտ. առջևի մեկ պարբերությունը (±45°), լույսը հավասարեցված, եզրերը սահուն միացված
    srcarr = np.asarray(tex).astype(np.float32)
    Ht = srcarr.shape[0]
    Wt = 1024 if up == 1 else 512; Wx = int(Wt * (1 + ov))
    R = np.interp(np.arange(Ht), arr[:, 0], arr[:, 1])
    ang = np.radians(center - PERIOD / 2 + np.arange(Wx) / Wt * PERIOD)
    X = ax + 0.96 * R[:, None] * np.sin(ang)[None, :]
    Y = np.repeat(np.arange(Ht)[:, None], Wx, 1).astype(np.float32)
    strip = np.stack([ndi.map_coordinates(srcarr[..., c], [Y, X], order=1, mode='nearest') for c in range(3)], -1)
    low = ndi.gaussian_filter(strip, (8, Wt * 0.2, 0), mode='wrap')
    mean = strip.mean(axis=1, keepdims=True)
    strip = np.clip(strip * (mean / np.maximum(low, 1)) * 0.7 + strip * 0.3, 0, 255)
    tile = strip[:, :Wt].copy(); n = Wx - Wt
    w = np.linspace(0, 1, n)[None, :, None]
    tile[:, :n] = strip[:, Wt:] * (1 - w) + strip[:, :n] * w
    tile_im = ImageEnhance.Color(Image.fromarray(tile.astype(np.uint8))).enhance(0.8)
    tile_im.save(f'{OUT}/{name}-tile.webp', quality=88, method=6)

    entry = {'tex': f'/vessels/{name}.webp', 'tile': f'/vessels/{name}-tile.webp',
             'w': tex.width, 'h': Ht, 'axis': round(ax, 1),
             'parts': [[[round(y, 1), round(r, 1)] for y, r in arr]], 'flats': [],
             'open': True, 'inside': 'gold', 'wrap': {'period': PERIOD, 'center': center}}

    # Ներքևի տեսք՝ կլոր, կենտրոնացված
    if bottom:
        b = full.crop(bottom)
        bm = mask_of(b)
        cy, cx = np.argwhere(bm).mean(0); rad = np.sqrt(bm.sum() / np.pi)
        s = int(rad * 2)
        bc = b.crop((int(cx - rad), int(cy - rad), int(cx - rad) + s, int(cy - rad) + s)).resize((512, 512), Image.LANCZOS)
        yy, xx = np.mgrid[0:512, 0:512]
        bc.putalpha(Image.fromarray(((((yy - 255.5) ** 2 + (xx - 255.5) ** 2) < 254 ** 2) * 255).astype(np.uint8)))
        bc.save(f'{OUT}/{name}-bottom.webp', quality=86, method=6)
        entry['bottom'] = f'/vessels/{name}-bottom.webp'
    print(name, tex.size, 'axis', round(ax, 1), 'rows', len(arr), 'start', start, 'maxR', round(R0, 1))
    return entry


d = json.load(open(JS))
for name, cfg in ITEMS.items():
    d[name] = build(name, **cfg)
json.dump(d, open(JS, 'w'), separators=(',', ':'))
