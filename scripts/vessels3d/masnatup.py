# Մասնատուփ. մեկ նկարից (5 տեսք՝ առջև, կողք, 3/4, բաց, վերևից) պատրաստում է
# public/vessels/masnatup.webp (կողքի և առջևի տեսքերը), masnatup-dome.webp (գմբեթի նիստերը՝
# կողքի և վերևի տեսքերի խառնուրդ), thumbs/masnatup.webp և app/vessels3d/masnatup.json։
# Աշխատեցնել. python3 scripts/vessels3d/masnatup.py design/vessels/sources/masnatup.jpg
# Բոլոր չափերը՝ բնօրինակ նկարի պիքսելներով (1344×756)։
import json
import sys

import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else "design/vessels/sources/masnatup.jpg"
img = Image.open(SRC).convert("RGB")
A = np.asarray(img).astype(np.float32)
BG = np.median(A[5:40, 5:40].reshape(-1, 3), 0)

# Տեսքերը. v1՝ առջև, v2՝ կողք (նրա նիստը օգտագործվում է բոլոր 4 կողմերի համար, առանց փականքի), v5՝ վերևից։
GROUND = 538.0
V1 = dict(cx=154.5, k=93.5 / 92)
V2 = dict(cx=411.5, k=90 / 92)
V5 = dict(cx=1197.5, cz=397.0, kx=94 / 92, kz=90 / 92)
HALF, CHAMFER = 92.0, 32.0

# Գմբեթի եզրագիծը առջևի տեսքից. [y նկարում, լայնություն / 187]
PROFILE_RAW = [(380, 1.02), (372, 0.99), (367, 0.952), (362, 0.93), (357, 0.877), (352, 0.84), (347, 0.807),
               (342, 0.77), (337, 0.727), (332, 0.658), (327, 0.583), (322, 0.487), (317, 0.342), (313, 0.2), (311.5, 0.1)]


def sample(x, y):
    """Բիլինեար ընտրանք (x, y՝ զանգվածներ)։"""
    h, w = A.shape[:2]
    x = np.clip(x, 0, w - 1.001); y = np.clip(y, 0, h - 1.001)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
    fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    return (A[y0, x0] * (1 - fx) * (1 - fy) + A[y0, x0 + 1] * fx * (1 - fy)
            + A[y0 + 1, x0] * (1 - fx) * fy + A[y0 + 1, x0 + 1] * fx * fy)


# Եզրագիծը հարթեցված, բարձրությունը գետնից։ t՝ աղեղի երկարությունը (0՝ քիվ, 1՝ գագաթ)։
ys = np.array([GROUND - y for y, _ in PROFILE_RAW]); ss = np.array([s for _, s in PROFILE_RAW])
hs = np.linspace(ys[0], ys[-1], 40)
sv = np.interp(hs, ys, ss)
sv = np.convolve(np.pad(sv, 2, mode="edge"), np.ones(5) / 5, mode="valid")
sv[0] = ss[0]; sv[-1] = ss[-1]
seg = np.hypot(np.diff(hs), np.diff(sv * HALF))
arc = np.concatenate([[0], np.cumsum(seg)]); arc /= arc[-1]
profile = [[round(float(h), 2), round(float(s), 4), round(float(t), 4)] for h, s, t in zip(hs, sv, arc)]


def dome_point(t, side):
    """t՝ աղեղ, side՝ 0..1 նիստի լայնքով։ Վերադարձնում է կետը և նորմալը (առջևի նիստ կամ աջ-առջևի թեք նիստ)։"""
    h = np.interp(t, arc, hs); s = np.interp(t, arc, sv)
    dt = 1e-3
    ds = (np.interp(np.minimum(t + dt, 1), arc, sv) - np.interp(np.maximum(t - dt, 0), arc, sv))
    dh = (np.interp(np.minimum(t + dt, 1), arc, hs) - np.interp(np.maximum(t - dt, 0), arc, hs))
    slope = HALF * ds / np.where(np.abs(dh) < 1e-6, 1e-6, dh)  # d(ռադիուս)/dh, բացասական
    return h, s, slope


def dome_texture(kind, W, H):
    u = (np.arange(W) + 0.5) / W
    t = 1 - (np.arange(H) + 0.5) / H  # պատկերի վերևը՝ գագաթ
    U, T = np.meshgrid(u, t)
    h, s, slope = dome_point(T, U)
    inner = HALF - CHAMFER
    if kind == "panel":
        x = (U * 2 - 1) * inner * s; z = HALF * s
        n = np.stack([np.zeros_like(U), -slope, np.ones_like(U)], -1)
    else:  # թեք նիստ (առջևի և աջ նիստերի միջև)
        x = (inner + CHAMFER * U) * s; z = (HALF - CHAMFER * U) * s
        n = np.stack([np.full_like(U, 0.7071), -slope, np.full_like(U, 0.7071)], -1)
    n = n / np.linalg.norm(n, axis=-1, keepdims=True)
    front = sample(V2["cx"] + x * V2["k"], GROUND - h)
    top = sample(V5["cx"] + x * V5["kx"], V5["cz"] + z * V5["kz"])
    wf = np.clip(n[..., 2], 0, 1) ** 2; wt = np.clip(n[..., 1], 0, 1) ** 2
    # Վերևի տեսքը՝ միայն գագաթի մոտ (երկու տեսքերի խաչերը չեն համընկնում, խառնելիս կրկնակի կլիներ)
    wt = wt * np.clip((T - 0.82) / 0.08, 0, 1)
    out = (front * wf[..., None] + top * wt[..., None]) / (wf + wt + 1e-6)[..., None]
    return out


panel = dome_texture("panel", 512, 512)
strip = dome_texture("strip", 128, 512)
dome = np.concatenate([panel, strip], 1)
Image.fromarray(np.clip(dome, 0, 255).astype(np.uint8)).save("public/vessels/masnatup-dome.webp", quality=90, method=6)

# Հիմնական տեքստուրա՝ առջևի և կողքի տեսքերը (2× մեծացված)։
CROP = [50, 236, 520, 545]
x0, y0, x1, y1 = CROP
tex = img.crop(CROP).resize(((x1 - x0) * 2, (y1 - y0) * 2), Image.LANCZOS)
tex.save("public/vessels/masnatup.webp", quality=90, method=6)


def trace(mask):
    """Մոր-ի հարևանների եզրագիծ (ամենամեծ մասի արտաքին եզրը)։"""
    H, W = mask.shape
    m = np.zeros((H + 2, W + 2), bool); m[1:-1, 1:-1] = mask
    ys_, xs_ = np.nonzero(m)
    start = (ys_[0], xs_[0])
    dirs = [(0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)]
    pts = [start]; cur = start; d = 0
    for _ in range(20000):
        for i in range(8):
            nd = (d + 5 + i) % 8
            ny, nx = cur[0] + dirs[nd][0], cur[1] + dirs[nd][1]
            if m[ny, nx]:
                cur = (ny, nx); d = nd; break
        # Ջեյքոբի պայման. կանգ՝ երբ սկզբնակետին վերադառնում ենք նույն ուղղությամբ, ինչ առաջին քայլը
        if len(pts) == 1: first_d = d
        elif cur == pts[1] and pts[-1] == start and d == first_d: pts.pop(); break
        pts.append(cur)
    return [(x - 1, y - 1) for y, x in pts]


def clean(mask, iters=1):
    m = mask.copy()
    for _ in range(iters):  # փոքր փակում՝ անցքերը լցնել
        g = m.copy()
        g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        e = g.copy()
        e[1:] &= g[:-1]; e[:-1] &= g[1:]; e[:, 1:] &= g[:, :-1]; e[:, :-1] &= g[:, 1:]
        m = e
    return m


def biggest(mask):
    """Ամենամեծ միացված մասը (առանց scipy)։"""
    lab = np.zeros(mask.shape, int); best, best_n, cur = 0, 0, 0
    for sy, sx in zip(*np.nonzero(mask)):
        if lab[sy, sx]: continue
        cur += 1; stack = [(sy, sx)]; lab[sy, sx] = cur; n = 0
        while stack:
            y, x = stack.pop(); n += 1
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < mask.shape[0] and 0 <= xx < mask.shape[1] and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = cur; stack.append((yy, xx))
        if n > best_n: best, best_n = cur, n
    return lab == best


def outline(rect, kind, step=2, scale=4, keep=None, mirror=None):
    """Եզրագիծ՝ նկարի կոորդինատներով. kind՝ «bg» (ֆոնից տարբեր) կամ «gold» (ոսկեգույն)։"""
    rx0, ry0, rx1, ry1 = rect
    big = img.crop(rect).resize(((rx1 - rx0) * scale, (ry1 - ry0) * scale), Image.LANCZOS)
    a = np.asarray(big).astype(np.float32)
    if kind == "bg":
        mask = np.abs(a - BG).sum(2) > 45
    else:
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        mask = (r - b > 42) & (r > 60)
    if mirror is not None:  # աջ կեսը ստվերի մեջ է. ձախ կեսը հայելով
        c = int(round((mirror - rx0) * scale)); left = mask[:, :c]
        mask = np.zeros_like(mask); mask[:, :c] = left
        w = min(c, mask.shape[1] - c); mask[:, c:c + w] |= left[:, ::-1][:, :w]
    if keep: mask &= keep(np.arange(mask.shape[0])[:, None] / scale + ry0, np.arange(mask.shape[1])[None, :] / scale + rx0)
    mask = biggest(clean(mask, 2))
    pts = trace(mask)[::step * scale // 2]
    return [[round(rx0 + (x + 0.5) / scale, 2), round(ry0 + (y + 0.5) / scale, 2)] for x, y in pts]


foot = outline((54, 511, 104, 539), "bg", mirror=78.2)
# Ոսկեգույն գոտին փականքի կողքերում չվերցնել
hasp = outline((131, 381, 178, 440), "gold", keep=lambda y, x: (y < 400) | (y > 414) | ((x > 136) & (x < 171)))
cross = outline((128, 240, 182, 297), "bg")

data = {
    "tex": "/vessels/masnatup.webp", "dome": "/vessels/masnatup-dome.webp",
    "crop": CROP, "ground": GROUND, "half": HALF, "chamfer": CHAMFER,
    "v1": V1, "v2": V2,
    # Մակարդակներ (y նկարում, վերևից ներքև)՝ [վերև, ներքև, դուրս ցցվածություն]
    "levels": {"plinth": [500, 512, 2.5], "body": [413, 500, 0], "band": [402, 413, 1.8], "frieze": [380, 402, 3]},
    "profile": profile,
    "foot": foot, "hasp": hasp, "cross": cross,
    "ball": [155.5, 305, 9.5],
}
with open("app/vessels3d/masnatup.json", "w") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))

# Փոքր նկար ցանկի համար՝ 3/4 տեսքը, ֆոնը թափանցիկ։
th = np.asarray(img.crop((545, 236, 800, 556))).astype(np.float32)
alpha = np.clip((np.abs(th - BG).sum(2) - 25) * 6, 0, 255)
rgba = np.dstack([th, alpha]).astype(np.uint8)
t_img = Image.fromarray(rgba, "RGBA")
t_img.thumbnail((134 * 2, 180 * 2))
bbox = t_img.getbbox(); t_img = t_img.crop(bbox); t_img.thumbnail((134, 180), Image.LANCZOS)
t_img.save("public/vessels/thumbs/masnatup.webp", quality=88, method=6)
print("ok", len(foot), len(hasp), len(cross))
