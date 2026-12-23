# Նշխար՝ Խաչելությամբ (nshkhar-khachelutyun)։ Տիրոջ նկարում (nshkhar2-front.jpg) դրոշմը շատ մաշված է, ուստի ռելիեֆը քանդակված է կոդով՝
# նույն դիրքով, ինչ նկարում, իսկ մանրամասները (հասկեր, խաղող, Յ Ք)՝ thearmeniankitchen.com-ի «The Nushkhar» նկարագրությամբ։
# Խմորի հատիկը՝ տիրոջ նկարից։ Եզրագիծը և հետևը՝ խաչով նշխարինը (nshkhar.py-ից հետո)։ Պետք է numpy, scipy, pillow, opencv։
# Աշխատեցնել՝ python3 -I nshkhar2.py <sources> <public/vessels> <assets.json> <հայերեն տառատեսակ .ttf>
import json, sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
IMG, OUT, JS, FONT = sys.argv[1:5]
base = Image.open(f'{OUT}/nshkhar.webp').convert('RGBA'); W, H = base.size
data = json.load(open(JS))
# Եզրագիծը՝ նույն հացինը, բայց սահուն (առանց անկյունների)
line = np.stack([ndi.gaussian_filter1d(np.array(data['nshkhar']['outline'])[:, k], 12, mode='wrap') for k in (0, 1)], 1)
pic = Image.new('L', (W, H), 0); ImageDraw.Draw(pic).polygon([tuple(p) for p in line], fill=255)
mask = np.asarray(pic) > 128; alpha = np.clip(ndi.gaussian_filter(mask * 255.0, 1), 0, 255).astype(np.uint8)
R = min(W, H) / 2
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); X = (xx - W / 2) / R; Y = (H / 2 - yy) / R
hgt = np.zeros((H, W), np.float32)
def put(h):
    global hgt; hgt = np.maximum(hgt, h)
def limb(pts, top, flat=0.0):
    """Կլորավուն «ձող» [x, y, շառավիղ] կետերով. top՝ բարձրությունը։"""
    for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0; k = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        q = np.hypot(X - x0 - k * dx, Y - y0 - k * dy) / (r0 + (r1 - r0) * k)
        put(top * np.where(q < 1, np.clip(np.sqrt(np.clip(1 - q * q, 0, 1)) * (1 + flat), 0, 1), 0))
def ball(x, y, rx, ry, top, a=0.0):
    c, s = np.cos(a), np.sin(a); u = ((X - x) * c + (Y - y) * s) / rx; v = (-(X - x) * s + (Y - y) * c) / ry
    put(top * np.sqrt(np.clip(1 - u * u - v * v, 0, 1)))
def groove(pts, r, depth):
    global hgt
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0; k = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1)
        hgt = hgt - depth * np.exp(-((np.hypot(X - x0 - k * dx, Y - y0 - k * dy) / r) ** 2)) * (hgt > 0.05)
def slab(x0, y0, x1, y1, top, edge=0.012):
    put(top * np.clip(np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)) / edge, 0, 1))
# Խաչը
slab(-0.078, -0.72, 0.078, 0.76, 0.30); slab(-0.64, 0.275, 0.64, 0.415, 0.30); slab(-0.135, 0.645, 0.135, 0.715, 0.42)
for x0, y0, x1, y1 in ((-.055, -.70, .055, .255), (-.62, .295, .62, .395)): hgt = hgt - .07 * ((X > x0) & (X < x1) & (Y > y0) & (Y < y1))  # թեքված եզր
# Լուսապսակ
ring = np.abs(np.hypot(X, Y - 0.475) - 0.135); put(0.42 * np.sqrt(np.clip(1 - (ring / 0.014) ** 2, 0, 1)))
put(np.where(np.hypot(X, Y - 0.475) < 0.13, 0.33, 0))
# Մարմինը
for s in (-1, 1):
    limb([(s * .085, .275, .046), (s * .27, .305, .036), (s * .43, .345, .026)], .62, .25)
    limb([(s * .43, .345, .026), (s * .50, .362, .024)], .55, .2)
    for k in range(4): limb([(s * .49, .372 - k * .013, .009), (s * .555, .392 - k * .022, .007)], .48)
limb([(-.052, .235, .068), (.052, .235, .068)], .74, .3)
limb([(0, .22, .098), (.004, .08, .073), (.0, -.03, .08)], .74, .3)
limb([(-.042, -.08, .056), (-.028, -.31, .044), (-.012, -.52, .026)], .68, .2)
limb([(.044, -.08, .056), (.05, -.30, .046), (.014, -.52, .027)], .74, .2)
limb([(-.012, -.52, .026), (-.020, -.60, .024)], .58); limb([(.014, -.52, .027), (.018, -.61, .024)], .66)
groove([(0, .27), (.002, .02)], .009, .10)
for s in (-1, 1):
    groove([(s * .015, .188), (s * .06, .182), (s * .098, .21)], .009, .10)
    for k in range(3): groove([(s * .02, .150 - k * .032), (s * .072, .128 - k * .032)], .006, .06)
# Գոտկապը՝ ծալքերով
limb([(-.082, -.035, .03), (.0, -.055, .034), (.088, -.028, .03)], .84, .2)
for k in range(6):
    x = -.07 + k * .027; limb([(x, -.05, .026), (x * 1.12 + .006, -.205 + abs(k - 2.5) * .012, .021)], .80 - .02 * (k % 2))
limb([(.09, -.03, .028), (.125, -.12, .02), (.118, -.215, .024)], .72)
# Գլուխը՝ աջ ուսին խոնարհված. մազեր, փշե պսակ, մորուք
a = .20
limb([(-.044, .530, .034), (-.064, .450, .024), (-.074, .360, .020)], .60); limb([(.046, .535, .034), (.082, .455, .024), (.094, .355, .020)], .60)
ball(.004, .515, .070, .066, .74, a); ball(.014, .462, .055, .086, .88, a); ball(.028, .395, .030, .040, .80, a)
limb([(.012, .482, .007), (.020, .446, .010)], .97)
for s in (-1, 1):
    limb([(.012 + s * .014, .490 - s * .003, .006), (.012 + s * .040, .486 - s * .008, .005)], .90)   # հոնքեր
    groove([(.013 + s * .017, .474 - s * .003), (.013 + s * .036, .472 - s * .007)], .006, .14)       # փակ աչքեր
groove([(.012, .424), (.036, .420)], .005, .12)
for k in range(9):
    x = -.056 + k * .0150; y = .528 - .010 * ((k - 4) / 4) ** 2 - .10 * x
    limb([(x - .010, y + (k % 2 - .5) * .016, .008), (x + .010, y - (k % 2 - .5) * .016, .008)], .97)
# Ցորենի հասկ (ձախ) և խաղող (աջ)
def wheat(x, y, ang, n=8, k=1.0):
    d = np.array([np.cos(ang), np.sin(ang)]); p = np.array([-d[1], d[0]]); o = np.array([x, y])
    limb([(*(o - d * .20 * k), .008), (*(o + d * .25 * k), .008)], .34)
    for i in range(n):
        for s in (-1, 1):
            c = o + d * (i * .031 * k) + p * s * .021 * k; ball(*c, .026 * k, .013 * k, .60, ang + s * .5)
            e = c + (d * .9 + p * s * .42) * .02 * k; limb([(*e, .004), (*(e + (d + p * s * .38) * .055 * k), .0025)], .30)
    ball(*(o + d * n * .031 * k), .026 * k, .013 * k, .60, ang)
wheat(-.335, -.18, 1.80, 8, 1.0); wheat(-.44, -.30, 2.25, 8, .95); wheat(-.255, -.36, 1.42, 7, .85)
limb([(-.38, -.38, .009), (-.27, -.50, .009), (-.16, -.60, .009)], .36); limb([(-.32, -.36, .008), (-.24, -.50, .008)], .34)
for r, n in enumerate((5, 6, 5, 4, 3, 2, 1)):
    for i in range(n): ball(.385 + (i - (n - 1) / 2) * .058 + r * .006, -.10 - r * .051, .032, .032, .66 - .05 * ((i + r) % 2))
s_ = np.linspace(0, 1, 26)  # որթի ճյուղը՝ սահուն կոր
limb([(.16 + .30 * u ** 1.5 - .10 * np.sin(np.pi * u) + .10 * np.sin(np.pi * u) ** 2, -.60 + .62 * u, .011 - .004 * u) for u in s_], .40)
limb([(.40 - .015 * u, .0 - .09 * u, .010) for u in s_[::6]], .42)
for cx, cy, ang in ((.345, .035, 2.7), (.475, .045, .4), (.235, -.43, -.1)):   # խաղողի տերևներ
    for k in (-1, 0, 1): ball(cx + .038 * np.cos(ang + k * .9), cy + .038 * np.sin(ang + k * .9), .058, .027, .46, ang + k * .9)
    for k in (-1, 0, 1): groove([(cx, cy), (cx + .085 * np.cos(ang + k * .9), cy + .085 * np.sin(ang + k * .9))], .005, .10)
# Տառեր՝ Յ Ք (Յիսուս Քրիստոս)
font = ImageFont.truetype(FONT, int(R * .25))
for ch, cx in (('Յ', -.40), ('Ք', .40)):
    im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).text((W / 2 + cx * R, H / 2 - .565 * R), ch, font=font, fill=255, anchor='mm')
    dt = ndi.distance_transform_edt(np.asarray(im) > 128); put(.60 * np.clip(dt / (R * .017), 0, 1) ** .6)
# Շրջանակ՝ ոլորված պարանի նման, և հացի բարձր եզրը
inside = ndi.distance_transform_edt(np.pad(mask, 2))[2:-2, 2:-2] / R; inside = ndi.gaussian_filter(inside, R * .02); th = np.arctan2(Y, X)
band = np.clip(1 - (np.abs(inside - .125) / .026) ** 2, 0, 1)
put(.46 * np.sqrt(band) * (.62 + .38 * np.sin(th * 84 + (inside - .125) * 95)))
rim = np.clip(1 - np.abs(inside - .035) / .055, 0, 1); rim = rim * rim * (3 - 2 * rim)
# Թխված խմոր. ձևերը՝ մի քիչ փափկած, մակերեսը՝ թեթև անհարթ
rng = np.random.default_rng(5)
def noise(s): n = ndi.gaussian_filter(rng.normal(size=(H // 2, W // 2)).astype(np.float32), s); return cv2.resize(n / n.std(), (W, H), interpolation=cv2.INTER_CUBIC)
figure = np.clip(hgt, 0, 1); face = np.exp(-(np.hypot(X - .015, Y - .46) / .11) ** 4)
figure = ndi.gaussian_filter(figure, R * .0050) * (1 - face) + ndi.gaussian_filter(figure, R * .0028) * face
surface = figure + rim * 1.05 + noise(2.2) * .007 + noise(9) * .012 + noise(45) * .035
relief = np.clip(.30 + surface * .62, 0, 1)
Image.fromarray((relief * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS).save(f'{OUT}/nshkhar-khachelutyun-relief.webp', quality=92)
# Գույն. խմորի հատիկը՝ տիրոջ նկարի հարթ մասից, լույսը՝ վերևից ձախից, խորքերում՝ մեղմ ստվեր
src = cv2.cvtColor(cv2.imread(f'{IMG}/nshkhar2-front.jpg'), cv2.COLOR_BGR2GRAY).astype(np.float32)[1000:1560, 260:820]
grain = src - ndi.gaussian_filter(src, 9); grain = np.block([[grain, grain[:, ::-1]], [grain[::-1], grain[::-1, ::-1]]])
grain = np.tile(grain, (H // 1120 + 1, W // 1120 + 1))[:H, :W] / grain.std()
gy, gx = np.gradient(surface * R * .10)
light = np.clip((-gx * -.55 - gy * -.62 + 1.0) / np.sqrt(gx ** 2 + gy ** 2 + 1), .25, 1.7)
hollow = np.clip(ndi.gaussian_filter(surface, R * .022) - surface, 0, 1)
shade = 1 + (light - 1) * .55 * (1 - .45 * face) - hollow * 1.15 + grain * .012
toast = np.clip(rim * .5 + noise(60) * .10 + .12, 0, 1)[..., None]
color = np.float32([226, 209, 178]) * (1 - toast) + np.float32([219, 190, 138]) * toast
rgb = np.clip(color * shade[..., None], 0, 255).astype(np.uint8)
img = Image.fromarray(np.dstack([rgb, alpha])); img.save(f'{OUT}/nshkhar-khachelutyun.webp', quality=86, method=6)
img.thumbnail((180, 180), Image.LANCZOS); img.save(f'{OUT}/thumbs/nshkhar-khachelutyun.webp', quality=82)
data['nshkhar-khachelutyun'] = {**data['nshkhar'], 'tex': '/vessels/nshkhar-khachelutyun.webp', 'relief': '/vessels/nshkhar-khachelutyun-relief.webp',
  'outline': [[round(float(x), 1), round(float(y), 1)] for x, y in line]}
json.dump(data, open(JS, 'w'), separators=(',', ':'))
print('ok', W, H)

# Ինչ է անում այս ֆայլը. պատրաստում է «Խաչելությամբ» նշխարի նկարն ու ռելիեֆը. արդյունքը կարդում է app/vessels3d/models/bread.ts-ը։
