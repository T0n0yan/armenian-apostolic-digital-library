# Եկեղեցական սպասքի 3D տվյալներ՝ լուսանկարից + ֆոնի դիմակից։
# Արդյունք՝ public/vessels/*.webp և app/vessels3d/assets.json
import json, sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi

WORK = sys.argv[1]; IMG = sys.argv[2]; OUT = sys.argv[3]; JSON_OUT = sys.argv[4]
MAXTEX = 2048  # ճաճանչը՝ նույնպես 2048

def load(f, mask_name=None):
    im = Image.open(f'{IMG}/{f}.jpg').convert('RGB')
    m = Image.open(f'{WORK}/masks/{mask_name or f}.png').convert('L')
    return im, m

def save_tex(im, m, box, name, extra_alpha=None, sat=1.0):
    crop = im.crop(box); a = m.crop(box)
    if sat != 1.0:
        from PIL import ImageEnhance
        crop = ImageEnhance.Color(crop).enhance(sat)
    rgba = crop.copy(); rgba.putalpha(a)
    s = min(1.0, MAXTEX / max(rgba.size))
    if s < 1: rgba = rgba.resize((round(rgba.width * s), round(rgba.height * s)), Image.LANCZOS)
    rgba.save(f'{OUT}/{name}.webp', quality=86, method=6)
    return s, rgba.size

def axis_from_foot(mb, y0, y1):
    cs = []
    for y in range(y1 - max(8, (y1 - y0) // 12), y1):
        r = np.nonzero(mb[y])[0]
        if len(r): cs.append((r.min() + r.max()) / 2)
    return float(np.median(cs))

def profile(mb, ax, y0, y1, step=4, sym='min'):
    W = mb.shape[1]; out = []
    for y in range(y0, y1 + 1, step):
        row = mb[y]; a = int(round(ax))
        if not row[a]:
            near = [a + d for k in range(1, 26) for d in (k, -k) if 0 <= a + d < W and row[a + d]]
            if not near: out.append([y, 0.0, ax]); continue
            a = near[0]
        l = r = a
        while l > 0 and row[l - 1]: l -= 1
        while r < W - 1 and row[r + 1]: r += 1
        if sym == 'min': out.append([y, float(min(ax - l, r - ax)), ax])
        else: out.append([y, float((r - l) / 2), (l + r) / 2])
    arr = np.array(out)
    arr[:, 1] = ndi.median_filter(arr[:, 1], size=5, mode='nearest')
    arr[:, 1] = ndi.gaussian_filter1d(arr[:, 1], 1.0, mode='nearest')
    arr[:, 2] = ndi.gaussian_filter1d(ndi.median_filter(arr[:, 2], size=7, mode='nearest'), 2.0, mode='nearest')
    return arr

def lathe_item(f, parts, flats=(), name=None, pad=10, sym='min', sat=1.0):
    """parts: [(y0, y1)] — պտտման մարմիններ, flats: [(x0, y0, x1, y1)] — հարթ կտրվածքներ (խաչ և այլն)։"""
    im, m = load(f); mb = np.asarray(m) > 128
    ys = [p[0] for p in parts] + [p[1] for p in parts]
    ax = axis_from_foot(mb, min(ys), max(ys))
    profs = [profile(mb, ax, y0, y1, sym=sym) for (y0, y1) in parts]
    R = max(p[:, 1].max() for p in profs)
    fx0 = min([ax - R] + [fl[0] for fl in flats]); fx1 = max([ax + R] + [fl[2] for fl in flats])
    fy0 = min(ys + [fl[1] for fl in flats]); fy1 = max(ys + [fl[3] for fl in flats])
    box = (int(fx0 - pad), int(fy0 - pad), int(fx1 + pad), int(fy1 + pad))
    s, size = save_tex(im, m, box, name, sat=sat)
    X0, Y0 = box[0], box[1]
    return {
        'tex': f'/vessels/{name}.webp', 'w': size[0], 'h': size[1],
        'axis': round((ax - X0) * s, 2),
        'parts': [[[round((y - Y0) * s, 1), round(r * s, 1), round((c - X0) * s, 1)] for y, r, c in p] for p in profs],
        'flats': [[round((a - X0) * s), round((b - Y0) * s), round((c - X0) * s), round((d - Y0) * s)] for a, b, c, d in flats],
    }

assets = {}
# Աշտանակ (14). ամբողջը մեկ մարմին
mb14 = np.asarray(Image.open(f'{WORK}/masks/14.png').convert('L')) > 128
ys = np.nonzero(mb14.any(1))[0]
assets['ashtanak'] = lathe_item('14', [(int(ys.min()) + 2, int(ys.max()) - 1)], name='ashtanak', sym='avg')
# Խնկաման (12)
mb12 = np.asarray(Image.open(f'{WORK}/masks/12.png').convert('L')) > 128
ys = np.nonzero(mb12.any(1))[0]
assets['khnkaman'] = lathe_item('12', [(int(ys.min()) + 2, int(ys.max()) - 1)], name='khnkaman', sym='avg')
assets['khnkaman']['open'] = True  # բաց անոթ
assets['khnkaman']['wrap'] = {'period': round(360 / 11, 3), 'center': -10.1}  # 11 հավասար նախշ
# Բուրվառ արծաթյա (13). կափարիչ + աման, վերևի խաչը՝ հարթ
assets['burvar'] = lathe_item('13', [(392, 1034), (1300, 1958)], flats=[(668, 266, 812, 396)], name='burvar', sat=0.45)
# Բուրվառ ոսկեգույն (3). մարմին + վերևի ծաղկախաչը՝ հարթ

# Քշոց (11). սկավառակ՝ ռելիեֆով (խորության քարտեզից), ձողը՝ պտտման մարմին
im, m = load('11'); mb = np.asarray(m) > 128
H, W = mb.shape
ys = np.nonzero(mb.any(1))[0]
# ձողի առանցքը՝ ամենաներքևի տողերից
ax = axis_from_foot(mb, int(ys.min()), H - 1)
disk_bottom = 1330
box = (int(np.nonzero(mb.any(0))[0].min()) - 8, int(ys.min()) - 8, int(np.nonzero(mb.any(0))[0].max()) + 8, H)
# Ձողը հանել սկավառակի նկարից (այն առանձին 3D գլան է), ֆիլիգրանը թողնել ամբողջությամբ
stem0 = profile(mb, ax, disk_bottom + 14, H - 4, sym='avg')
ma = np.asarray(m).copy()
for y, r, c in stem0:
    y = int(y)
    ma[y:y + 5, max(0, int(c - r - 3)):int(c + r + 4)] = 0
# Զանգուլակներ (կախված գնդիկներ). հանել սկավառակից, դառնում են առանձին ճոճվող 3D գնդեր
BELLS = [(117, 1073), (1268, 1108), (200, 1312), (1186, 1330), (362, 1493), (1013, 1505)]
bells = []
yy, xx = np.mgrid[0:H, 0:W]
for cx, cy in BELLS:
    win = mb[cy - 75:cy + 75, cx - 75:cx + 75]
    # իրական շառավիղ՝ դիմակից
    r = float(np.sqrt(ndi.binary_opening(win, iterations=10).sum() / np.pi))
    r = min(max(r, 40), 58)
    top = cy - r
    # կեռիկ՝ զանգուլակից վեր, մինչև ֆիլիգրանը
    hook = 0
    while hook < 70 and mb[int(top) - hook - 1, cx - 3:cx + 4].any(): hook += 1
    hook = min(max(hook, 22), 36)
    ma[(xx - cx) ** 2 + (yy - cy) ** 2 < (r + 4) ** 2] = 0
    ma[int(top - hook):int(top) + 2, cx - 9:cx + 10] = 0
    bells.append((cx, cy, r, hook))
m = Image.fromarray(ma)
save_tex(im, Image.open(f'{WORK}/masks/11.png').convert('L'), box, 'kshots-bells', sat=0.7)
s, size = save_tex(im, m, box, 'kshots', sat=0.7)
d = np.asarray(Image.open(f'{WORK}/depth11.png')).astype(np.float32) / 65535
# տեղային ռելիեֆ՝ խորություն - մեծ մշուշ
rel = d - ndi.gaussian_filter(d, 60)
rel = np.clip((rel - np.percentile(rel[mb], 2)) / (np.percentile(rel[mb], 99.5) - np.percentile(rel[mb], 2)), 0, 1)
rel *= mb
rel = ndi.gaussian_filter(rel, 1.5)
dimg = Image.fromarray((rel * 255).astype(np.uint8)).crop(box)
dimg = dimg.resize((max(1, round(dimg.width * s * 0.5)), max(1, round(dimg.height * s * 0.5))), Image.LANCZOS)
dimg.save(f'{OUT}/kshots-relief.webp', quality=90)
stem = profile(mb, ax, disk_bottom + 14, H - 4, sym='avg')
assets['kshots'] = {
    'tex': '/vessels/kshots.webp', 'relief': '/vessels/kshots-relief.webp', 'w': size[0], 'h': size[1],
    'axis': round((ax - box[0]) * s, 2), 'diskBottom': size[1],
    'bells': [[round((cx - box[0]) * s, 1), round((cy - box[1]) * s, 1), round(r * s, 1), round(h * s, 1)] for cx, cy, r, h in bells],
    'bellTex': '/vessels/kshots-bells.webp',
    'parts': [[[round((y - box[1]) * s, 1), round(r * s, 1), round((c - box[0]) * s, 1)] for y, r, c in stem]],
}

# Ճաճանչ (ch2). ճառագայթավոր սկավառակ՝ ռելիեֆով, ոտքը (գունդ, սյուն, հիմք)՝ պտտման մարմին
im, m = load('ch2'); mb = np.asarray(m) > 128
H, W = mb.shape
ys = np.nonzero(mb.any(1))[0]; xs = np.nonzero(mb.any(0))[0]
ax = axis_from_foot(mb, int(ys.min()), int(ys.max()))
stand_top = 2010
box = (int(xs.min()) - 10, int(ys.min()) - 10, int(xs.max()) + 10, int(ys.max()) + 10)
stand = profile(mb, ax, stand_top, int(ys.max()) - 2, step=8, sym='avg')
ma = np.asarray(m).copy()
for y, r, c in stand:
    y = int(y)
    ma[y:y + 9, max(0, int(c - r - 4)):int(c + r + 5)] = 0
ma[int(ys.max()) - 2:, :] = 0
s2, size2 = save_tex(im, Image.fromarray(ma), box, 'chachanch', sat=1.0)
save_tex(im, m, box, 'chachanch-stand', sat=1.0)
d = np.asarray(Image.open(f'{WORK}/depthch2.png')).astype(np.float32) / 65535
rel = d - ndi.gaussian_filter(d, 120)
rel = np.clip((rel - np.percentile(rel[mb], 2)) / (np.percentile(rel[mb], 99.5) - np.percentile(rel[mb], 2)), 0, 1)
rel = ndi.gaussian_filter(rel * mb, 3)
dimg = Image.fromarray((rel * 255).astype(np.uint8)).crop(box)
dimg = dimg.resize((max(1, round(dimg.width * s2 * 0.5)), max(1, round(dimg.height * s2 * 0.5))), Image.LANCZOS)
dimg.save(f'{OUT}/chachanch-relief.webp', quality=90)
assets['chachanch'] = {
    'tex': '/vessels/chachanch.webp', 'standTex': '/vessels/chachanch-stand.webp', 'relief': '/vessels/chachanch-relief.webp',
    'w': size2[0], 'h': size2[1], 'axis': round((ax - box[0]) * s2, 2), 'diskBottom': size2[1],
    'parts': [[[round((y - box[1]) * s2, 1), round(r * s2, 1), round((c - box[0]) * s2, 1)] for y, r, c in stand]],
}

# Սափոր (1). առայժմ միայն փոքր նկար (3D-ն՝ ավելի ուշ)
im, m = load('1'); mb = np.asarray(m) > 128
ys = np.nonzero(mb.any(1))[0]; xs = np.nonzero(mb.any(0))[0]
t = im.crop((xs.min() - 8, ys.min() - 8, xs.max() + 8, ys.max() + 8)); t.putalpha(m.crop((xs.min() - 8, ys.min() - 8, xs.max() + 8, ys.max() + 8)))
os.makedirs(f'{OUT}/thumbs', exist_ok=True)
t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/sapor.webp', quality=82, method=6)

# Խաչվառներ. կտորը (ձողից ներքև)՝ ծածանվող, վերևը (խաչ, պարաններ)՝ հարթ
for f, name in (('5', 'khachvar-khachelutyun'), ('7', 'khachvar-astvatsatsin'), ('10', 'khachvar-narekatsi')):
    im = Image.open(f'{IMG}/{f}.jpg').convert('RGB')
    mname = f'{f}b'
    m = Image.open(f'{WORK}/masks/{mname}.png').convert('L'); mb = np.asarray(m) > 128
    widths = mb.sum(1); ys = np.nonzero(widths)[0]
    rod = int(np.nonzero(widths > 0.8 * widths.max())[0].min())
    xs = np.nonzero(mb.any(0))[0]
    box = (int(xs.min()) - 6, int(ys.min()) - 6, int(xs.max()) + 6, int(ys.max()) + 6)
    from PIL import ImageOps
    im = ImageOps.autocontrast(im, cutoff=(0.5, 0.3), preserve_tone=True)
    # Մնացորդներ (տակդիր, ժապավեն)՝ հանել. թողնել միայն մեծ կտորները
    lab, n = ndi.label(np.asarray(m) > 100)
    if n > 1:
        sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v > 0.02 * sizes.max()])
        m = Image.fromarray(np.where(keep, np.asarray(m), 0).astype(np.uint8))
    s, size = save_tex(im, m, box, name, sat=1.12)
    # ձողի (փայտի) առանցքը՝ վերևի նեղ մասից
    top_rows = mb[ys.min() + 5: rod - 20]
    pole_x = float(np.median([(np.nonzero(r)[0].min() + np.nonzero(r)[0].max()) / 2 for r in top_rows if r.any()])) if len(top_rows) else (box[0] + box[2]) / 2
    assets[name] = {'tex': f'/vessels/{name}.webp', 'w': size[0], 'h': size[1],
                    'rod': round((rod + 14 - box[1]) * s, 1), 'pole': round((pole_x - box[0]) * s, 1)}

json.dump(assets, open(JSON_OUT, 'w'), separators=(',', ':'))
for k, v in assets.items(): print(k, v['w'], v['h'], {kk: vv for kk, vv in v.items() if kk in ('axis', 'rod', 'pole', 'diskBottom')})

# Փոքր պատկերներ ընտրության կոճակների համար
import os
os.makedirs(f'{OUT}/thumbs', exist_ok=True)
for k in assets:
    t = Image.open(f'{OUT}/{k}.webp'); t.thumbnail((180, 180), Image.LANCZOS)
    t.save(f'{OUT}/thumbs/{k}.webp', quality=82, method=6)
# Ճաճանչի փոքր նկարը՝ ոտքով (հիմնական տեքստուրայից ոտքը հանված է)
t = Image.open(f'{OUT}/chachanch-stand.webp'); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/chachanch.webp', quality=82, method=6)
# Սափոր՝ առանձին սկրիպտով (ասիմետրիկ մարմին + բռնակ)
import subprocess
subprocess.run([sys.executable, '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sapor.py'), WORK, IMG, OUT, JSON_OUT], check=True)
subprocess.run([sys.executable, '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nshkhar.py'), WORK, IMG, OUT, JSON_OUT], check=True)
subprocess.run([sys.executable, '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tile.py'), OUT, JSON_OUT], check=True)
