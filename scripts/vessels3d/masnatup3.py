# Մասնատուփ «Գառն Աստծո» (ձվաձև, ոսկեգույն). կափարիչի դեմքը՝ տիրոջ նկարից (masnatup3-top.jpg), կողքերն ու տակը հարթ են և կառուցվում են կոդով։
# Աշխատել work/-ից. խորություն՝ depthmasnatup3-top.png (depth.py masnatup3-top 868)։ Պետք է numpy, scipy, pillow, opencv։
import sys, cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.optimize import least_squares
IMG, OUT = sys.argv[1:3]
O = np.array([180, 230])
# Նկարի կետերը. զարդերի 4 ծայրը, 2 գունդը, պարանի օղակը, արտաքին եզրը (համաչափ են, դրանով ուղղվում է հեռանկարը)
corners = np.float64([[534, 248], [1132, 202], [574, 1138], [1184, 1132]]) + O
balls = np.float64([[246, 700], [1508, 644]]) + O
rope = np.float64([[400, 660], [1325, 640], [848, 217], [855, 1142]]) + O
outer = np.float64([[50, 710], [1728, 640], [865, 44], [885, 1340]]) + O
def ap(h, p):
    q = np.c_[p, np.ones(len(p))] @ np.append(h, 1).reshape(3, 3).T
    return q[:, :2] / q[:, 2:]
def err(v):
    h, (a, b, c, r, ax, ay) = v[:8], v[8:]
    e = [ap(h, corners) - [[-a, -b], [a, -b], [-a, b], [a, b]], ap(h, balls) - [[-c, 0], [c, 0]]]
    e = [x.ravel() for x in e]
    e.append(np.hypot(*ap(h, rope).T) - r)
    q = ap(h, outer); e.append((np.hypot(q[:, 0] / ax, q[:, 1] / ay) - 1) * 0.8)
    e.append([(ax - 1) * 50])
    return np.concatenate(e)
s = 1 / 840
h0 = [s, 0, -1060 * s, 0, s, -910 * s, 0, 0]
sol = least_squares(err, h0 + [0.36, 0.54, 0.75, 0.55, 1, 0.77], x_scale=[s, s, 1, s, s, 1, s / 5, s / 5] + [1] * 6)
h, (a, b, c, r, ax, ay) = sol.x[:8], sol.x[8:]
print('a b c r ax ay', np.round(sol.x[8:], 3), 'սխալ', np.round(np.abs(err(sol.x)).max(), 4))
RATIO = ay / ax
W, H = 1536, round(1536 * RATIO)
M = np.array([[W / 2 / ax, 0, W / 2], [0, H / 2 / ay, H / 2], [0, 0, 1]]) @ np.append(h, 1).reshape(3, 3)
photo = cv2.warpPerspective(cv2.imread(f'{IMG}/masnatup3-top.jpg'), M, (W, H), flags=cv2.INTER_AREA)
depth = cv2.warpPerspective(cv2.imread('depthmasnatup3-top.png', -1), M, (W, H)).astype(np.float32) / 65535
yy, xx = np.mgrid[0:H, 0:W]
rad = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))
m = rad < 0.985
# Գույն. լուսանկարի լույսի անհավասարությունը հանում ենք, երանգը՝ մաքուր ոսկի (առանց կանաչավուն ու մատնահետքերի)
L = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
def blur(v, k): return ndi.gaussian_filter(v * m, k) / np.maximum(ndi.gaussian_filter(m.astype(np.float32), k), 1e-3)
d = L - blur(L, 60)
t = np.clip(0.62 + d * 0.95, 0, 1)
stops = np.array([[52, 32, 8], [120, 82, 26], [196, 150, 66], [236, 200, 116], [255, 240, 190]], np.float32)
rgb = np.stack([np.interp(t, [0, .3, .6, .82, 1], stops[:, k]) for k in range(3)], -1)
Image.fromarray(rgb.astype(np.uint8)).save(f'{OUT}/masnatup3-top.webp', quality=86, method=6)
# Ռելիեֆ. խորության քարտեզ (Գառը, խաչը, զարդերը) + լուսանկարի մանր գծերը
hp = depth - blur(depth, 90)
hp = hp / np.percentile(np.abs(hp[rad < 0.9]), 99.5)
fine = L - blur(L, 7)
rel = np.clip(0.42 + ndi.gaussian_filter(hp, 1.5) * 0.42 + ndi.gaussian_filter(fine, 1.1) * 0.5, 0, 1)
rel = np.where(rad < 0.97, rel, 0.42)
Image.fromarray((ndi.gaussian_filter(rel, 0.8) * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS).save(f'{OUT}/masnatup3-relief.webp', quality=90)
al = Image.fromarray((np.clip((0.995 - rad) * 200, 0, 1) * 255).astype(np.uint8))
th = Image.fromarray(rgb.astype(np.uint8)); th.putalpha(al); th.thumbnail((180, 180), Image.LANCZOS); th.save(f'{OUT}/thumbs/masnatup3.webp', quality=84)
print('RATIO', round(RATIO, 4), W, H)

# Ինչ է անում այս ֆայլը. պատրաստում է masnatup3-ի կափարիչի նկարն ու ռելիեֆը. արդյունքը կարդում է app/vessels3d/masnatup3.ts-ը։
