# Սուրբ Գեղարդ. տիրոջ նկարից (դիմացից, կողքից, հետևից) հանում է եզրագծերը, գրում Sculta-ի սցենարը (geghard.sculta)
# և պատրաստում մեկ ընդհանուր տեքստուրա (դիմաց | կողք | հետև)՝ առանց ֆոնի։
#   python geghard.py <նկար> <թղթապանակ geghard.sculta-ի համար> <public/vessels>
#   sculta eval --strict --scene --out public/vessels/geghard.glb geghard.sculta   (npm i sculta-3d)
import sys, numpy as np, cv2
SRC, WORK, OUT = sys.argv[1:4]
S = 100.0  # 100 կետ = 1 միավոր (չափերը՝ 1932 կետանոց նկարով)
img = cv2.resize(cv2.imread(SRC), (1932, 1932), interpolation=cv2.INTER_AREA)
full = cv2.resize(cv2.imread(SRC), (1932, 1932), interpolation=cv2.INTER_AREA)
TOP, BOTTOM = 238, 1462
VIEWS = {"front": (428, 246), "side": (966, 80), "back": (1504, 246)}  # կենտրոնը, կիսալայնությունը

def mask_of(cx, half):
    a = img[TOP:BOTTOM, cx - half:cx + half].astype(int)
    m = ((a.mean(2) < 150)).astype(np.uint8)
    # միայն ամենամեծ կտորը (առանց չափագծերի). փոքր լուսավոր կետերը՝ լցված
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
    m = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - m, connectivity=4)
    for i in range(1, n):
        if st[i, 4] < 250: m[lab == i] = 1
    return m

masks = {k: mask_of(*v) for k, v in VIEWS.items()}
def simple(c, eps): return cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(float)
cx, half = VIEWS["front"]
cs, h = cv2.findContours(masks["front"], cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
holes = [simple(c, 0.9) for c, q in zip(cs, h[0]) if q[3] >= 0 and cv2.contourArea(c) > 2000]
pt = lambda p: ((p[0] + 0.5 - half) / S, (1455 - TOP - p[1]) / S)
holes = [[pt(p) for p in c] for c in holes]
# Թիթեղի կիսալայնությունն ըստ բարձրության (աջ ու ձախ կողմերի միջինը)
def half_width(m, z):
    y = int(round(1455 - TOP - z * S)); row = np.where(m[y])[0]
    return (row.max() - row.min() + 1) / 2 / S
zs = [12.1, 11.95, 11.8, 11.3, 10.5, 9.7, 8.9, 8.45, 8.2, 7.95, 7.3, 6.7, 6.1, 5.75, 5.45, 5.2, 5.0, 4.8, 4.6, 4.5]
rows = []
for z in zs:
    w = 0.012 if z == 12.1 else half_width(masks["front"], z) if z > 4.56 else 0.33
    b = min(0.4, w * 0.62)
    neck = np.clip((5.75 - z) / 1.1, 0, 1); neck = neck * neck * (3 - 2 * neck)
    k = min(1, w / 0.45)
    e = min(0.02, w / 3) * (1 - neck) + 0.2 * neck         # եզրի հաստությունը
    t1 = (0.10 * k) * (1 - neck) + 0.28 * neck # թեքված եզրից ներս
    t2 = (0.15 * k) * (1 - neck) + 0.32 * neck # մեջտեղի գիծը
    xs = [(-w, -e), (-(w - b), -t1), (0, -t2), (w - b, -t1), (w, -e), (w, e), (w - b, t1), (0, t2), (-(w - b), t1), (-w, e)]
    rows.append((z, xs))
rows.sort()
f = lambda v: ("%.3f" % v).rstrip("0").rstrip(".") if v else "0"
poly = lambda c: "[" + ",".join(f"({f(a)},{f(b)})" for a, b in c) + "]"
socket = [(half_width(masks["side"], z), z) for z in (0.22, 0.6, 1.2, 1.8, 2.4, 3.0, 3.5)]
Z0 = (1455 - 634) / S
arm = lambda sx, sz, A, M, B, h: [(sx * a, Z0 + sz * b) for a, b in [A, M, B, (0.62, 0.16), (0.3, 0), (0, 0), (0, h), (0.16, h + 0.22)]]
plates = [arm(sx, sz, (0.34, 0.98), (0.67, 0.6), (1.05, 0.35), 0.3) for sx in (-1, 1) for sz in (1, -1)]
script = f"""# Սուրբ Գեղարդ (ստեղծված է geghard.py-ով)
_cuts = union([{','.join('extrude2d(' + poly(c) + ', -2, 2)' for c in holes)}]) | rot(90, 0, 0)
blade = loft([{','.join(f'({f(z)},{poly(c)})' for z, c in rows)}]) | cut(_cuts) | smooth(24)
plate = union([{','.join('extrude2d(' + poly(c) + ', 0.05, 0.2)' for c in plates)}]) | rot(90, 0, 0) | cut(_cuts) | smooth(24)
studs = sphere(0.1, segs=20, at=[(-0.53,-0.19,{f(Z0+.51)}),(0.53,-0.19,{f(Z0+.51)}),(-0.53,-0.19,{f(Z0-.53)}),(0.53,-0.19,{f(Z0-.53)})]) | smooth(60)
knob = box(0.87, 0.82, 0.78, at=(0, 0, 4.17)) | bevel(vertical, 0.2) | bevel(top_rim, 0.13) | bevel(bottom_rim, 0.13) | smooth(20)
socket = revolve([(0,3.85),(0.33,3.85),{','.join(f'({f(r)},{f(z)})' for r, z in reversed(socket))},(0.655,0.05),(0.62,0),(0.52,0),(0.5,0.06),(0.24,2.6),(0,2.7)], segs=72) | cut(box(0.05, 1, 2.3, at=(0, 0.6, 1.1))) | cut(cyl(0.11, 1, axis=y, at=(0, 0.6, 0.62))) | smooth(40)
pins = sphere(0.11, segs=20, at=[(0,-0.58,0.62),(-0.58,0,0.62),(0.58,0,0.62)]) | smooth(60)
"""
open(f"{WORK}/geghard.sculta", "w").write(script)
# Տեքստուրա. ֆոնը լցնում ենք մոտակա մետաղի գույնով, որ եզրերին բաց գիծ չմնա
from scipy import ndimage
tiles = []
for k, (c, hw) in VIEWS.items():
    a = full[TOP:BOTTOM, c - hw:c + hw]
    m = cv2.erode(masks[k], np.ones((5, 5), np.uint8), borderValue=0)
    i = ndimage.distance_transform_edt(1 - m, return_distances=False, return_indices=True)
    b = a[i[0], i[1]]
    tiles.append(b)
atlas = np.hstack(tiles)
cv2.imwrite(f"{OUT}/geghard.webp", atlas, [cv2.IMWRITE_WEBP_QUALITY, 88])
print(len(holes), [len(c) for c in holes], atlas.shape, [round(r, 2) for r, _ in socket])
