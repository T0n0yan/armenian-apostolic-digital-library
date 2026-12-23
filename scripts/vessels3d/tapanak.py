# Տապանակ. զարդերի ռելիեֆը՝ գծագրված տիրոջ լուսանկարների վրայով (վերևից և կողքից)։
# Ելք՝ public/vessels/tapanak-{normal,height,tone}.webp. վերևում կափարիչի զարդն է (1024×1024), ներքևում՝ կողքի նուռը (1024×384)։
#   python tapanak.py public/vessels
import sys, numpy as np, cv2
OUT = sys.argv[1]
N = 1024

def spline(pts, n=160):
    p = np.array(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, max(4, n // (len(p) - 3)), endpoint=False):
            a, b, c, d = p[i - 1:i + 3]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-2]])

class Sheet:
    """Բարձրությունների դաշտ. x՝ [x0, x1], y՝ [y0, y1] միավորներով (իրական չափ՝ sx, sy մեկ միավորը)։"""
    def __init__(self, x0, x1, y0, y1, w, h, sx, sy):
        self.X, self.Y = np.meshgrid(np.linspace(x0, x1, w), np.linspace(y0, y1, h))
        self.X = self.X * sx; self.Y = self.Y * sy; self.sx, self.sy = sx, sy
        self.z = np.zeros((h, w)); self.px = (x1 - x0) * sx / (w - 1); self.py = (y1 - y0) * sy / (h - 1)
    def near(self, pts):
        p = spline(pts); d = np.full(self.z.shape, 9e9); w = np.zeros(self.z.shape); k = np.zeros(self.z.shape)
        q = p[:, :2] * [self.sx, self.sy]
        for i in range(len(q) - 1):
            a, v = q[i], q[i + 1] - q[i]; L = max(1e-9, v @ v)
            t = np.clip(((self.X - a[0]) * v[0] + (self.Y - a[1]) * v[1]) / L, 0, 1)
            e = np.hypot(self.X - a[0] - v[0] * t, self.Y - a[1] - v[1] * t); m = e < d
            d[m] = e[m]; w[m] = (p[i, 2] + (p[i + 1, 2] - p[i, 2]) * t)[m]; k[m] = (i + t[m]) / (len(q) - 1)
        return d, np.maximum(w, 1e-4), k
    def stroke(self, pts, h, ridge=0.0):
        """Կլորավուն ժապավեն. կետերը՝ (x, y, կիսալայնություն՝ իրական չափով)։ ridge՝ մեջտեղի սուր գիծ։"""
        d, w, _ = self.near(pts); r = np.clip(d / w, 0, 1)
        self.z = np.maximum(self.z, h * np.minimum(1, w / 0.05) ** .5 * ((1 - r ** 2) ** .5 * (1 - ridge) + (1 - r) * ridge) * (r < 1))
    def leaf(self, poly, h, edge, ribs=None):
        """Տերև՝ եզրագծով, կլորացված եզրով. ribs՝ կողերի ֆունկցիա (0–1)։"""
        p = spline(poly + [poly[0]], 400) * [self.sx, self.sy]
        ij = np.stack([(p[:, 0] - self.X[0, 0]) / self.px, (p[:, 1] - self.Y[0, 0]) / self.py], 1)
        m = np.zeros(self.z.shape, np.uint8); cv2.fillPoly(m, [np.round(ij * 16).astype(np.int32)], 1, shift=4)
        d = cv2.distanceTransform(m, cv2.DIST_L2, 5) * (self.px + self.py) / 2
        r = 1 - np.clip(d / edge, 0, 1); z = h * (1 - r ** 2) ** .5
        if ribs is not None: z = z * (1 - ribs * np.clip(d / (edge * .8), 0, 1))
        self.z = np.maximum(self.z, z * (m > 0))
    def mirror(self): self.z = np.maximum(self.z, self.z[:, ::-1])

# --- Կափարիչ. x՝ լայնքով (−10…10 → −1…1), y՝ ծխնուց ծայր (0…10 → 0…1.97)
lid = Sheet(-10, 10, 0, 10, N, N, 0.1, 0.197)
flip = lambda pts: [(-x, y, *r) for x, y, *r in pts]
for s in (lambda p: p, flip):
    # եզրային գալարը և նրա ոլորված ծայրը
    lid.stroke(s([(.95, 2.9, .035), (1.0, 2.3, .045), (.75, 1.6, .05), (.2, 1.05, .05), (-.7, .78, .052), (-2, .68, .058), (-3.2, .74, .062), (-4.4, 1.05, .07), (-5.3, 1.55, .08), (-5.45, 2.1, .085), (-4.9, 2.4, .07), (-4.1, 2.35, .04), (-3.3, 2.1, .006)]), .1, .25)
    # դեպի եզրը գնացող տերևը
    lid.stroke(s([(-3.4, .8, .03), (-5, 1.0, .055), (-6.4, 1.28, .075), (-7.6, 1.2, .07), (-8.6, .9, .045), (-9.3, .45, .006)]), .095, .4)
    lid.leaf(s([(-5.9, 1.5), (-7.4, 1.6), (-8.7, 1.3), (-8.4, 1.75), (-9.1, 2.15), (-7.8, 2.2), (-6.9, 2.05), (-6.2, 2.3), (-6.1, 1.9)]), .07, .05)
    # պսակաձև օձիքը քարի վերևում
    lid.leaf(s([(-.2, 3.35), (-1.2, 3.5), (-2.2, 3.62), (-3.1, 3.5), (-3.75, 3.1), (-3.65, 3.8), (-3.3, 4.25), (-2.4, 4.4), (-1.4, 4.15), (-.6, 3.8)]), .085, .06)
    # կողավոր տերևը
    U, V = lid.X / .1, lid.Y / .197
    c = np.interp(V, [4.5, 6, 7.5, 9], [2.9, 3.5, 3.5, 2.6]); off = np.sqrt((np.abs(U) - c) ** 2 + .25)
    ph = (V - 5.05 + .2 * off) / .52
    saw = ph - np.floor(ph); ribs = .5 * np.where(saw < .75, (saw / .75) ** 1.6, (1 - (saw - .75) / .25))
    ribs = ribs * np.clip((V - 5) / .3, 0, 1) * np.clip((8.75 - V) / .5, 0, 1)
    lid.leaf(s([(-1.5, 4.3), (-2.6, 4.1), (-3.9, 4.5), (-4.7, 5.5), (-5.1, 6.6), (-4.9, 7.7), (-4.0, 8.6), (-2.5, 9.2), (-.2, 9.65), (-.9, 8.8), (-1.6, 7.7), (-1.8, 6.6), (-1.7, 5.4)]), .085, .09, ribs)
# մեջտեղի նշաձև ցողունները. ձախն անցնում է օղակի վրայով
lid.stroke([(.98, 2.5, .045), (.75, 3.2, .05), (.3, 3.9, .055), (-.35, 4.8, .055), (-1.1, 5.8, .05), (-1.5, 6.8, .046), (-1.4, 7.8, .042), (-.9, 8.8, .034), (0, 9.62, .012)], .12, .45)
lid.stroke([(-.98, 2.5, .045), (-.6, 3.2, .045), (.1, 3.8, .045), (.6, 4.5, .045), (1.15, 5.5, .046), (1.5, 6.6, .046), (1.45, 7.7, .042), (.95, 8.8, .034), (0, 9.62, .012)], .1, .45)

# --- Կողքի նուռը. x՝ −1.15…1.15, y՝ եզրից ներքև 0…0.8625
side = Sheet(-1.15, 1.15, 0, .8625, N, 384, 1, 1)
side.stroke([(0, .13, .035), (.14, .07, .04), (.3, .07, .045), (.5, .12, .06), (.72, .15, .062), (.92, .1, .04), (1.05, .02, .004)], .07, .4)
side.stroke([(.3, .08, .02), (.36, .16, .035), (.42, .25, .05), (.36, .3, .03), (.3, .29, .005)], .055, .2)
side.leaf([(.5, .22), (.62, .19), (.72, .27), (.64, .33), (.52, .33)], .04, .04)
side.mirror()
r = np.hypot(side.X / .225, (side.Y - .35) / .23); lobes = 1 - .16 * np.abs(np.cos(np.arcsin(np.clip(side.X / .235 / np.sqrt(np.clip(1 - ((side.Y - .35) / .25) ** 2, .05, 1)), -1, 1)) * 3)) ** 6 * (r < .97)
side.z = np.maximum(side.z, .15 * np.sqrt(np.clip(1 - r ** 2, 0, 1)) * lobes)
side.leaf([(-.07, .56), (.07, .56), (.08, .6), (.13, .67), (.06, .65), (0, .69), (-.06, .65), (-.13, .67), (-.08, .6)], .06, .035)

def maps(s):
    z = cv2.GaussianBlur(s.z, (0, 0), 1.6)
    hammer = cv2.GaussianBlur(np.random.default_rng(3).normal(size=z.shape), (0, 0), 9); hammer *= .0016 / hammer.std()
    zz = z + hammer * np.clip(z / .03, 0, 1)  # ձեռքի աշխատանքի թեթև անհարթություն՝ միայն զարդի վրա
    gx = np.gradient(zz, axis=1) / s.px; gy = np.gradient(zz, axis=0) / s.py
    k = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    normal = np.dstack([-gx * k, gy * k, k]) * .5 + .5  # R՝ աջ, G՝ վեր (նկարում y-ը ներքև է)
    low = cv2.GaussianBlur(z, (0, 0), 14); tone = np.clip(1 - np.clip(low - z, 0, 1) * 13, .32, 1)  # խորշերը՝ մգացած արծաթ
    return normal, np.clip(z / .16, 0, 1), cv2.GaussianBlur(tone, (0, 0), 1.2)
A, B = maps(lid), maps(side)
join = lambda i: (np.vstack([A[i], B[i]]) * 255).round().astype(np.uint8)
cv2.imwrite(f"{OUT}/tapanak-normal.webp", join(0)[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, 95])
cv2.imwrite(f"{OUT}/tapanak-height.webp", cv2.resize(join(1), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 92])
cv2.imwrite(f"{OUT}/tapanak-tone.webp", cv2.resize(join(2), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 88])
# Հարթ թիթեղների թեթև ալիքը (ձեռքով ծեծած արծաթ), կրկնվող քառակուսի
f = np.fft.fft2(np.random.default_rng(5).normal(size=(256, 256))); q = np.fft.fftfreq(256) * 256; R2 = q[:, None] ** 2 + q[None] ** 2
w = np.real(np.fft.ifft2(f * (np.exp(-R2 / 10) + .012 * np.exp(-R2 / 700)))); w /= w.std()
gx = (np.roll(w, -1, 1) - np.roll(w, 1, 1)) * .3; gy = (np.roll(w, -1, 0) - np.roll(w, 1, 0)) * .3; k = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
cv2.imwrite(f"{OUT}/tapanak-wave.webp", ((np.dstack([-gx * k, gy * k, k]) * .5 + .5) * 255).round().astype(np.uint8)[:, :, ::-1], [cv2.IMWRITE_WEBP_QUALITY, 96])
