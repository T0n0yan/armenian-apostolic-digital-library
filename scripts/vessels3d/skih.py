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
    # skih2. src_half՝ ըստ գոտու ([տեքստուրայի տող, լուսանկարի անկյուն]). հայելու գիծը անցնում է զարդի կենտրոնով.
    # բաժակ՝ սերովբեի դեմքը (54°), գունդ՝ վարդյակը (52.3°), ոտք՝ թևից դուրս (68°, ոտքը տերը հաստատեց որպես իդեալական)
    'skih2': dict(src='skih2.jpg', up=1, front=(270, 100, 760, 1000), bottom=None, half=60.0,
                  src_half=[(0, 54.0), (360, 52.3), (525, 68.0)]),
}
# Նախշը կրկնվում է հայելային. առջևի 0°…half հատվածը և նրա հայելին (−half…0)։ Միացման տեղերում
# (0°-ում և ±half-ում) նախշը շարունակվում է իր հայելիով, այնպես որ կար չկա։
# skih՝ half=45 (խաչ 0°-ում, նուռ 45°-ում, երկուսն էլ համաչափ). 4 խաչ շուրջբոլորը։
# skih2՝ 3 խաչ շուրջբոլորը, արանքում՝ մեկ սիմետրիկ սերովբե (հայելին՝ դեմքի կենտրոնով), գնդին՝ մեկ վարդյակ։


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


def build(name, src, up, front, bottom, half=45.0, src_half=None):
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
    # Նկարը վերևից է (հեռանկարով). ամեն շրջան էլիպս է, առջևի կետը ցածր է կողքերից k·R-ով, իսկ k-ն
    # ներքև գնալով մեծանում է (ոտքին ավելի շատ ենք նայում վերևից)։ k-ն՝ բերանի վերևի և ոտքի ներքևի եզրագծից։
    def ellipse(edge):
        rows_ = range(top, top + (bot - top) // 8) if edge == 'top' else range(bot - (bot - top) // 8, bot + 1)
        R = max(ax - np.nonzero(mb[y])[0].min() for y in rows_ if mb[y].any())
        e = top if edge == 'top' else bot
        ks = []
        for fr in (0.6, 0.7, 0.8):
            for sgn in (-1, 1):
                col_ = np.nonzero(mb[:, int(ax + sgn * fr * R)])[0]
                yy_ = col_.min() if edge == 'top' else col_.max()
                ks.append(abs(yy_ - e) / (R * (1 - np.sqrt(1 - fr * fr))))
        kk = float(np.median(ks))
        return kk, (e + kk * R if edge == 'top' else e - kk * R)
    k_top, yc_top = ellipse('top')
    k_bot, yc_bot = ellipse('bottom')
    kof = lambda y: np.interp(y, [yc_top, yc_bot], [k_top, k_bot])
    # Պրոֆիլը՝ միայն էլիպսների կենտրոնների միջև (դրանից վեր/վար եզրագիծը էլիպսի կեսն է, ոչ թե ձևը)
    start, bot = int(np.ceil(yc_top)) + up, int(yc_bot)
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
    box = (int(ax - R0) - 6, top - 6, int(ax + R0) + 6, int(ys.max()) + 6)
    tex = tex.crop(box)
    ax -= box[0]; arr[:, 0] -= box[1]
    tex.save(f'{OUT}/{name}.webp', quality=88, method=6)
    t = tex.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/{name}.webp', quality=82, method=6)

    # «Փաթաթված» շերտ (−half…half). աջ կեսը՝ լուսանկարից, ձախը՝ նրա հայելին, լույսը հավասարեցված
    srcarr = np.asarray(tex).astype(np.float32)
    Ht = srcarr.shape[0]
    Wh = 512 if up == 1 else 256
    R = np.interp(np.arange(Ht), arr[:, 0], arr[:, 1])
    sh = src_half or half
    if isinstance(sh, list):  # ամեն գոտու համար իր անկյունը
        deg = np.zeros(Ht)
        for y0, d0 in sh: deg[y0:] = d0
    else:
        deg = np.full(Ht, float(sh))
    ang = np.radians((np.arange(Wh)[None, :] + 0.5) / Wh * deg[:, None])
    X = ax + 0.96 * R[:, None] * np.sin(ang)
    # գոտին՝ իր էլիպսի երկայնքով (առջևում՝ k·R ցածր), որ գոտիները կողքերում չսահեն
    yy0 = np.arange(Ht)[:, None]
    Y = (yy0 + kof(yy0 + box[1]) * R[:, None] * np.cos(ang)).astype(np.float32)
    right = np.stack([ndi.map_coordinates(srcarr[..., c], [Y, X], order=3, mode='nearest') for c in range(3)], -1)
    tile = np.concatenate([right[:, ::-1], right], 1)
    low = ndi.gaussian_filter(tile, (8, Wh * 0.4, 0), mode='wrap')
    mean = tile.mean(axis=1, keepdims=True)
    tile = np.clip(tile * (mean / np.maximum(low, 1)) * 0.7 + tile * 0.3, 0, 255)
    # Հարթ (առանց զարդի) տողերում լուսանկարի փայլը կրկնվելիս բծեր է տալիս. այնտեղ լույսը լրիվ հարթեցնել
    gray = tile.mean(2)
    detail = np.std(gray - ndi.gaussian_filter(gray, (0, 3), mode='wrap'), axis=1)
    detail = ndi.gaussian_filter1d(detail, 3 * up)
    flat = np.clip((np.percentile(detail, 60) - detail) / (np.percentile(detail, 60) - np.percentile(detail, 10) + 1e-6), 0, 1)[:, None, None]
    smooth = ndi.gaussian_filter(tile, (1, Wh * 0.03, 0), mode='wrap')
    tile = np.clip(tile - flat * (smooth - tile.mean(axis=1, keepdims=True)), 0, 255)
    tile_im = ImageEnhance.Color(Image.fromarray(tile.astype(np.uint8))).enhance(0.8)
    tile_im.save(f'{OUT}/{name}-tile.webp', quality=88, method=6)

    entry = {'tex': f'/vessels/{name}.webp', 'tile': f'/vessels/{name}-tile.webp',
             'w': tex.width, 'h': Ht, 'axis': round(ax, 1),
             'parts': [[[round(y, 1), round(r, 1)] for y, r in arr]], 'flats': [],
             'open': True, 'inside': 'gold', 'wrap': {'period': 2 * half, 'center': 0}}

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
    print(name, 'k', round(k_top, 3), round(k_bot, 3), tex.size, 'axis', round(ax, 1), 'rows', len(arr), 'start', start, 'maxR', round(R0, 1))
    return entry


d = json.load(open(JS))
for name, cfg in ITEMS.items():
    d[name] = build(name, **cfg)
json.dump(d, open(JS, 'w'), separators=(',', ':'))
