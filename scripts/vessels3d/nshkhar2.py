# Նշխար՝ Խաչելությամբ (nshkhar-khachelutyun)։ Ռելիեֆը և եզրագիծը հանված են տիրոջ ուղարկած նկարից (nshkhar2-stamp.jpg, ինտերնետից, հեղինակը հայտնի չէ).
# կայք գնում է միայն ձևը, ոչ թե լուսանկարը. գույնն ու լույսը հաշվարկվում են այստեղ։ Պետք է numpy, scipy, pillow, opencv։
# Աշխատել work/-ից՝ երկու քայլով. 1) «rect»՝ ուղղում է նկարը, կտրում 4 կտոր (nshkhar2-r.jpg, nshkhar2-t0…3.jpg), 2) depth.py-ով խորություն՝
# nshkhar2-r 980, nshkhar2-t0…3 910, 3) «build»՝ <sources> <public/vessels> <assets.json>, 4) «color»՝ նույն փաստարկներով, build-ից հետո մեկ անգամ
import json, sys, cv2, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
STEP, IMG, OUT, JS = sys.argv[1:5]
S, TILE, CORNERS = 1800, 900, [(200, 200), (700, 200), (200, 700), (700, 700)]
if STEP == 'rect':
    src = cv2.imread(f'{IMG}/nshkhar2-stamp.jpg'); c = np.array([687, 757.]); t = np.radians(8)  # օղակի կենտրոնը, խաչի թեքությունը
    A = S / 930 * np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]) @ np.diag([1, 325 / 316])
    o = cv2.warpAffine(src, np.c_[A, np.array([S / 2, S / 2]) - A @ c], (S, S), flags=cv2.INTER_LANCZOS4)
    cv2.imwrite('nshkhar2-r.jpg', o, [1, 96])
    for i, (x, y) in enumerate(CORNERS): cv2.imwrite(f'nshkhar2-t{i}.jpg', o[y:y + TILE, x:x + TILE], [1, 96])
    sys.exit()
if STEP == 'color':  # Խաչով նշխարի գույնը (տիրոջ որոշում, 2026-12-23). նույն միջինն ու ցրվածքը Lab-ով, մասնակի թափանցիկ եզրերն էլ
    def lab_of(n):
        a = np.asarray(Image.open(f'{OUT}/{n}.webp').convert('RGBA')); return a, cv2.cvtColor(a[..., :3].astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    (a, L), (b, M) = lab_of('nshkhar-khachelutyun'), lab_of('nshkhar'); p, q = L[a[..., 3] > 250], M[b[..., 3] > 250]
    L = (L - p.mean(0)) / p.std(0) * q.std(0) * np.float32([1.05, .8, .8]) + q.mean(0) + np.float32([4, 0, 0]); L[..., 1:] = np.maximum(L[..., 1:], q.mean(0)[1:] * .9)  # ստվերները՝ տաք, ոչ մոխրագույն
    img = Image.fromarray(np.dstack([(np.clip(cv2.cvtColor(L.astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1) * 255).astype(np.uint8), a[..., 3]]))
    img.save(f'{OUT}/nshkhar-khachelutyun.webp', quality=86, method=6); img.thumbnail((180, 180), Image.LANCZOS); img.save(f'{OUT}/thumbs/nshkhar-khachelutyun.webp', quality=82)
    data = json.load(open(JS)); d = data['nshkhar-khachelutyun']; d['tex'] = d['tex'].split('?')[0] + '?v=3'; json.dump(data, open(JS, 'w'), separators=(',', ':')); sys.exit()
G = ndi.gaussian_filter
def depth(n): return cv2.imread(f'depthnshkhar2-{n}.png', -1).astype(np.float32) / 65535
photo = cv2.imread('nshkhar2-r.jpg'); lab = cv2.cvtColor(photo, cv2.COLOR_BGR2LAB).astype(np.float32)
# Հացը՝ կապույտ սեղանից առանձին, ամենամեծ կտորը, սահուն եզրագծով
m = (G(lab[..., 2], 2) > 133) & (np.hypot(*(np.mgrid[0:S, 0:S] - S / 2)) < 890)
m = ndi.binary_opening(m, iterations=14); lb, n = ndi.label(m); m = ndi.binary_fill_holes(lb == 1 + int(np.argmax(ndi.sum(m, lb, range(1, n + 1)))))
line = max(cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float)
line = np.stack([ndi.gaussian_filter1d(line[:, k], 34, mode='wrap') for k in (0, 1)], 1)[np.linspace(0, len(line), 360, endpoint=False).astype(int)]
x0, y0 = np.floor(line.min(0)).astype(int) - 4; x1, y1 = np.ceil(line.max(0)).astype(int) + 4; W, H = int(x1 - x0), int(y1 - y0)
pic = Image.new('L', (S, S), 0); ImageDraw.Draw(pic).polygon([tuple(p) for p in line], fill=255); m = np.asarray(pic) > 128
inside = ndi.distance_transform_edt(m)
def blur(v, k): return G(v * m, k) / np.maximum(G(m.astype(np.float32), k), 1e-3)
# Մեծ ձևը (բարձր եզր, խոր միջուկ)՝ ամբողջ նկարից, առանց ընդհանուր թեքության
g = depth('r'); ys, xs = np.nonzero(inside > 190); k = np.linalg.lstsq(np.c_[xs, ys, np.ones(len(xs))], g[ys, xs], rcond=None)[0]
Y, X = np.mgrid[0:S, 0:S].astype(np.float32); g = g - (X * k[0] + Y * k[1] + k[2])
# Մանրամասները՝ 4 մոտիկ կտորից, ուժը հավասարեցված ամբողջականին
hg = g - blur(g, 45); acc = np.zeros((S, S), np.float32); wt = acc + 1e-6
ramp = np.minimum(np.arange(TILE), TILE - 1 - np.arange(TILE)) / 200.; ramp = np.clip(ramp, 0, 1); win = np.outer(ramp, ramp).astype(np.float32)
for i, (x, y) in enumerate(CORNERS):
    d = depth(f't{i}'); d = d - G(d, 45); ref = hg[y:y + TILE, x:x + TILE]; ok = (inside[y:y + TILE, x:x + TILE] > 150) & (win > .3)
    acc[y:y + TILE, x:x + TILE] += d * float((d[ok] * ref[ok]).sum() / (d[ok] ** 2).sum()) * win; wt[y:y + TILE, x:x + TILE] += win
part = np.clip(wt, 0, 1); detail = acc / wt * part + hg * (1 - part)
# Նուրբ գծեր (տառեր, հասկեր, տերևի ջղեր, եզրի ատամներ). նկարում դրանք ավելի լուսավոր են, քան շուրջը
L = cv2.fastNlMeansDenoising(lab[..., 0].astype(np.uint8), None, 9, 9, 25).astype(np.float32) / 255  # առանց լուսանկարի հատիկի
ridge = G(L, 2.4) - G(L, 17); ridge = ridge / np.percentile(np.abs(ridge[inside > 90]), 98)
ridge = np.clip(np.sign(ridge) * np.clip(np.abs(ridge) - .16, 0, None) * 1.2, -.7, 1)
unit = np.percentile(np.abs(detail[inside > 150]), 99.5); detail = detail / unit
core = np.clip((inside - 70) / 40, 0, 1)
low = blur(g, 45); lo, hi = np.percentile(low[inside > 330], 20), np.percentile(low[(inside > 25) & (inside < 60)], 60); low = np.clip((low - lo) / (hi - lo), -.2, 1.1)
rim = np.clip(1 - np.abs(inside - 42) / 62, 0, 1); rim = rim * rim * (3 - 2 * rim)
surface = np.maximum(low * .55 * (1 - core), rim * .72) + G(detail, 1.6) * .42 * core + ridge * .13 * core
surface = G(surface, 1.3); surface = np.where(inside < 45, np.maximum(surface, .41), surface)  # եզրը՝ կողի հետ նույն բարձրության
relief = np.clip(.24 + surface, 0, 1)
crop = (slice(y0, y1), slice(x0, x1))
Image.fromarray((relief[crop] * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS).save(f'{OUT}/nshkhar-khachelutyun-relief.webp', quality=92)
# Գույն. թխված խմոր, լույսը վերևից ձախից, փոսերում՝ տաք ստվեր
rng = np.random.default_rng(5)
def noise(s): v = G(rng.normal(size=(S // 2, S // 2)).astype(np.float32), s); return cv2.resize(v / v.std(), (S, S), interpolation=cv2.INTER_CUBIC)
gy, gx = np.gradient(G(surface, 2.2) * 46 + noise(1.3) * .05 + noise(5) * .10)
light = np.clip((gx * .55 + gy * .62 + 1) / np.sqrt(gx ** 2 + gy ** 2 + 1), .3, 1.6)
near_top = G(surface, 1.5) - G(surface, 26)  # շուրջից բարձրը՝ լուսավոր, ցածրը՝ ստվերում (ինչպես լուսանկարում)
shade = np.clip(.97 + (light - 1) * .42 + np.clip(near_top, -.22, .3) * 1.0, .45, 1.2)[..., None]
toast = np.clip(rim * .30 - near_top * 1.5 + noise(50) * .06 + .42 * core + .16, 0, 1)[..., None]
rgb = np.clip((np.float32([232, 210, 166]) * (1 - toast) + np.float32([198, 156, 96]) * toast) * shade, 0, 255).astype(np.uint8)
alpha = np.clip(G(m * 255.0, 1), 0, 255).astype(np.uint8)
img = Image.fromarray(np.dstack([rgb, alpha])[crop]); img.save(f'{OUT}/nshkhar-khachelutyun.webp', quality=86, method=6)
# Հետևը՝ խաչով նշխարինը (նույն անցքերը), նոր եզրագծով
b = np.asarray(Image.open(f'{OUT}/nshkhar-back.webp').convert('RGBA').resize((W, H), Image.LANCZOS)); near = ndi.distance_transform_edt(b[..., 3] < 250, return_indices=True)[1]
Image.fromarray(np.dstack([b[near[0], near[1], :3], alpha[crop]])).save(f'{OUT}/nshkhar-khachelutyun-back.webp', quality=84, method=6)
img.thumbnail((180, 180), Image.LANCZOS); img.save(f'{OUT}/thumbs/nshkhar-khachelutyun.webp', quality=82)
data = json.load(open(JS)); p = '/vessels/nshkhar-khachelutyun'
data['nshkhar-khachelutyun'] = {'tex': f'{p}.webp?v=2', 'back': f'{p}-back.webp?v=2', 'relief': f'{p}-relief.webp?v=2', 'backRelief': data['nshkhar']['backRelief'], 'w': W, 'h': H, 'lift': .06,
  'outline': [[round(float(x - x0), 1), round(float(y - y0), 1)] for x, y in line]}
json.dump(data, open(JS, 'w'), separators=(',', ':'))
print('ok', W, H)

# Ինչ է անում այս ֆայլը. պատրաստում է «Խաչելությամբ» նշխարի նկարները, ռելիեֆն ու եզրագիծը. արդյունքը կարդում է app/vessels3d/models/bread.ts-ը։
