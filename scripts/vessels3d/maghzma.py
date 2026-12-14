# Մաղզմա. վերևի մակերեսը՝ ուղիղ վերևից նկարից (maghzma-top.jpg), մեկին մեկ (բևեռային պրոյեկցիա),
# ձևը (կողքի պրոֆիլը)՝ maghzma-views.jpg-ի կողքի տեսքերից, տակը՝ նույն նկարի ներքևի տեսքից (աջից առաջինը)։
# Ֆոնը հավասար մոխրագույն է. շրջանը գտնվում է եզրերից (ներքևի ստվերը չի հաշվվում)։
# Գործարկում՝ python -I scripts/vessels3d/maghzma.py design/vessels/sources public/vessels app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image, ImageFilter

SRC, OUT, JS = sys.argv[1:4]
SIZE = 1024
BOTTOM_BOX = (1060, 250, 1300, 500)  # ներքևի տեսքը maghzma-views.jpg-ում

def circle_fit(L, bg, cx0, cy0, r0, angles):
    """Եզրի կետերը (դրսից ներս՝ ֆոնից տարբերվող առաջին պիքսելը) և շրջանի ֆիթ (փոքրագույն քառակուսիներ)։"""
    pts = []
    for a in angles:
        dx, dy = np.cos(a), np.sin(a)
        # ֆոնը՝ նույն ճառագայթի վրա, իրից դուրս (ֆոնը հավասար չէ, կողքերին՝ թեթև ստվեր)
        far = r0 * 1.15
        local = L[int(np.clip(cy0 + far * dy, 0, L.shape[0] - 1)), int(np.clip(cx0 + far * dx, 0, L.shape[1] - 1))]
        for rr in np.arange(far, r0 * 0.8, -0.5):
            x, y = cx0 + rr * dx, cy0 + rr * dy
            if 0 <= x < L.shape[1] and 0 <= y < L.shape[0] and abs(L[int(y), int(x)] - local) > 25:
                pts.append((x, y)); break
    p = np.array(pts)
    A = np.c_[2 * p[:, 0], 2 * p[:, 1], np.ones(len(p))]
    b = (p ** 2).sum(1)
    cx, cy, c = np.linalg.lstsq(A, b, rcond=None)[0]
    return cx, cy, float(np.sqrt(c + cx * cx + cy * cy))

def disc(im, cx, cy, r, size):
    """Շրջանը՝ քառակուսի, կենտրոնացված, դրսում թափանցիկ։"""
    out = im.crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r))).resize((size, size), Image.LANCZOS)
    yy, xx = np.mgrid[0:size, 0:size]
    d = np.hypot(xx - (size - 1) / 2, yy - (size - 1) / 2) / (size / 2)
    alpha = np.clip((1.0 - d) * size / 2 + 0.5, 0, 1) * 255
    out.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    return out

# 1) Վերև. արծաթե եզրը և ֆոնը գրեթե նույն գույնն են, ուստի կենտրոնը՝ ոսկե փոսի հստակ սահմանից (հագեցվածություն),
#    իսկ արտաքին շառավիղը՝ վերևի և կողքերի ճառագայթներից (ներքևում ստվեր կա)։
top = Image.open(f'{SRC}/maghzma-top.jpg').convert('RGB')
a = np.asarray(top).astype(np.float32)
L = a.mean(2); sat = a.max(2) - a.min(2)
c0 = np.array([top.width / 2, top.height / 2]); pts = []
for ang in np.radians(np.arange(0, 360, 2)):
    d = np.array([np.cos(ang), np.sin(ang)])
    for r in np.arange(top.width * 0.28, top.width * 0.38, 0.5):
        x, y = c0 + r * d
        # 4 անընդմեջ ոչ-ոսկե պիքսել (փորագրության փայլը մի պիքսելով չշփոթել)
        if all(sat[int(y + k * d[1]), int(x + k * d[0])] < 45 for k in range(4)): pts.append((x, y)); break
p = np.array(pts)
for _ in range(3):  # շրջանի ֆիթ, հեռու կետերը հանելով
    gx, gy, c = np.linalg.lstsq(np.c_[2 * p, np.ones(len(p))], (p ** 2).sum(1), rcond=None)[0]
    G = float(np.sqrt(c + gx * gx + gy * gy))
    res = np.abs(np.hypot(p[:, 0] - gx, p[:, 1] - gy) - G)
    p = p[res < max(2.0, 2 * res.std())]
# Արտաքին եզրը. արծաթե շրթունքը և ֆոնը գրեթե նույն գույնն են, ներքևում էլ ստվեր կա, ուստի եզրերը չափված են ձեռքով
# (6× խոշորացմամբ). ձախ 81, աջ 943, վերև 84, ներքև 943 պիքսել։ Ոսկե փոսը մի քիչ շեղված է (լուսանկարը ճիշտ ուղղահայաց չէ)։
cx, cy, R = 512.0, 513.5, 429.5
gold = G / R
tex = disc(top, cx, cy, R, SIZE)
tex.save(f'{OUT}/maghzma.webp', quality=90, method=6)
t = tex.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/maghzma.webp', quality=82, method=6)

# 2) Տակը
views = Image.open(f'{SRC}/maghzma-views.jpg').convert('RGB')
b = views.crop(BOTTOM_BOX)
Lb = np.asarray(b).astype(np.float32).mean(2)
bgb = float(np.median(Lb[:6, :6]))
bx, by, br = circle_fit(Lb, bgb, b.width / 2, b.height / 2, b.width * 0.45, np.radians(np.arange(-180, 180, 3)))
under = disc(b, bx, by, br * 0.995, 512).filter(ImageFilter.UnsharpMask(1.5, 50, 2))
under.save(f'{OUT}/maghzma-bottom.webp', quality=86, method=6)

# 3) Պրոֆիլ (շառավղի մասերով, R = 1). կողքի տեսքերից՝ ընդհանուր բարձրությունը ≈ 0.225R,
#    եզրը բարակ է (≈0.03R), տակին՝ օղակաձև ոտք (≈0.6R)։ Փոսի պատը՝ ոսկու սահմանի մոտ։
w0, w1 = gold - 0.16, gold + 0.045  # պատը սկսվում է ոսկու ներսում (նկարում մուգ օղակ), վերջանում արծաթի հարթ գոտում
def smooth(t): t = min(max(t, 0), 1); return t * t * (3 - 2 * t)
topRows = []
for r in np.r_[np.linspace(0, w0, 12), np.linspace(w0, w1, 24)[1:], np.linspace(w1, 0.97, 12)[1:], np.linspace(0.97, 1.0, 10)[1:]]:
    y = 0.09 + 0.12 * smooth((r - w0) / (w1 - w0))
    if r > w1: y += 0.006 * (r - w1) / (0.97 - w1)          # եզրը թեթև բարձրանում է
    if r > 0.97: y += 0.012 * max(0.0, np.sin(np.pi * (r - 0.97) / 0.03)) ** 0.7  # ուլունքավոր շրթունք
    topRows.append([round(float(r), 4), round(float(y), 4)])
# տակը՝ եզրից կենտրոն
under = [[1.0, 0.185], [0.92, 0.182], [0.86, 0.176], [0.83, 0.16], [0.80, 0.12], [0.775, 0.08], [0.75, 0.06], [0.72, 0.052],
         [0.62, 0.05], [0.605, 0.045], [0.598, 0.02], [0.59, 0.004], [0.58, 0.0], [0.55, 0.0], [0.54, 0.006], [0.535, 0.028],
         [0.52, 0.032], [0.0, 0.032]]

d = json.load(open(JS))
d['maghzma'] = {'tex': '/vessels/maghzma.webp', 'bottom': '/vessels/maghzma-bottom.webp', 'top': topRows, 'under': under}
json.dump(d, open(JS, 'w'), separators=(',', ':'))
print('maghzma: center', round(cx, 1), round(cy, 1), 'R', round(R, 1), 'gold', round(gold, 3), 'bottom R', round(br, 1))
