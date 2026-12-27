# Գրակալ. տիրոջ 3 նկարից՝ ամբողջը (grakal-front), տախտակը մոտիկից (grakal-board), ոտքը մոտիկից (grakal-foot)։
# Աշխատել work/-ից՝ երկու քայլով. 1) «rect»՝ ուղղում է հեռանկարը և գրում grakal-*-r.jpg, 2) depth.py-ով խորություն (depthgrakal-board-r.png,
# depthgrakal-foot-r.png, depthgrakal-shelf-r.png), 3) «build»՝ public/vessels/grakal-*.webp և app/vessels3d/grakal.json։ Պետք է numpy, scipy, pillow, opencv։
import json, sys, cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
STEP, IMG, OUT, JS = sys.argv[1:5]
photo = lambda n: cv2.imread(f'{IMG}/grakal-{n}.jpg')
# Ոտքի նկարի կետերը (հյուսքի և եզրերի) → նույն կետերը ամբողջական նկարում (այնտեղ ոտքը 60° շրջված է, ուստի x / sin60)
FOOT_A = np.float32([[492, 1497], [335, 1608], [607, 1150], [699, 1325], [797, 1355], [698, 1412], [797, 1440], [1075, 1395]])
FOOT_B = np.float32([[157, 1652], [95, 1717], [186, 1480], [226, 1560], [265, 1560], [226, 1612], [265, 1612], [368, 1578]])
FOOT_B = np.stack([(FOOT_B[:, 0] - 20) * 4 / 1.3 / .866 + 40, (FOOT_B[:, 1] - 1340) * 4 / 1.3 + 40], 1).astype(np.float32)
SHEAR = np.array([[1, 0, 0], [-.115, 1, 120], [0, 0, 1]])  # հորիզոնական ժապավենները և հատակը՝ ուղիղ
MF = SHEAR @ cv2.findHomography(FOOT_A, FOOT_B, 0)[0]
FOOT = np.float32([[555, 903], [640, 935], [740, 985], [850, 1060], [940, 1140], [1010, 1225], [1055, 1290], [1080, 1370], [1090, 1500], [1100, 1690], [1060, 1745],
  [1030, 1757], [1008, 1742], [1000, 1690], [985, 1665], [962, 1725], [940, 1742], [918, 1722], [905, 1700], [860, 1708], [760, 1698], [650, 1668], [560, 1600], [510, 1540], [492, 1499], [440, 1560], [370, 1595],
  [335, 1608], [295, 1583], [230, 1500], [195, 1420], [183, 1330], [195, 1240], [240, 1130], [310, 1060], [400, 990], [490, 935]])
FW, FH = 1400, 1400
BW, BH = 1600, 1008
if STEP == 'rect':
    M = cv2.getPerspectiveTransform(np.float32([[176, 122], [2050, 116], [2168, 1338], [80, 1341]]), np.float32([[0, 0], [BW, 0], [BW, BH], [0, BH]]))
    cv2.imwrite('grakal-board-r.jpg', cv2.warpPerspective(photo('board'), M, (BW, BH)), [1, 95])
    cv2.imwrite('grakal-foot-r.jpg', cv2.warpPerspective(photo('foot'), MF, (FW, FH)), [1, 95])
    cv2.imwrite('grakal-shelf-r.jpg', photo('board')[1360:1530], [1, 95])
    sys.exit()
def depth(n): return cv2.imread(f'depthgrakal-{n}-r.png', -1).astype(np.float32) / 65535
def rgb(n): return cv2.cvtColor(cv2.imread(f'grakal-{n}-r.jpg'), cv2.COLOR_BGR2RGB)
def blur(v, m, k): return ndi.gaussian_filter(v * m, k) / np.maximum(ndi.gaussian_filter(m.astype(np.float32), k), 1e-3)
def save(a, name, q=86): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/grakal-{name}.webp', quality=q, method=6)
def half(a, name): h, w = a.shape; Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((w // 2, h // 2), Image.LANCZOS).save(f'{OUT}/grakal-{name}.webp', quality=90)
def fine(img, k): L = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255; return ndi.gaussian_filter(L - ndi.gaussian_filter(L, k), 1)
def warm(img, k): return img.astype(np.float32) * np.float32(k)
# Տախտակ
b = rgb('board'); d = depth('board'); ys, xs = np.mgrid[0:BH, 0:BW]
flat = np.zeros((BH, BW), bool); flat[45:200, 60:480] = flat[45:150, 1120:1540] = flat[880:950, 60:110] = flat[880:950, 1490:1540] = True
A = np.c_[xs[flat], ys[flat], np.ones(flat.sum())]; k = np.linalg.lstsq(A, d[flat], rcond=None)[0]
d = d - (xs * k[0] + ys * k[1] + k[2]); d = np.clip(d / np.percentile(d[60:-60, 60:-60], 99.7), 0, 1)
frame = np.minimum(np.minimum(xs, BW - 1 - xs), np.minimum(ys, BH - 1 - ys)) < 30; d = np.where(frame, np.clip(d, .30, .5), d)
save(warm(b, [1.04, 1, .95]), 'board'); half(ndi.gaussian_filter(d, 1.5) * .9 + fine(b, 6) * .35, 'board-relief')
# Ոտք. երեսը՝ եզրագծով, խորությունը՝ առանց ընդհանուր թեքության
f = rgb('foot'); poly = cv2.perspectiveTransform(FOOT[None], MF)[0]
m = np.zeros((FH, FW), np.uint8); cv2.fillPoly(m, [poly.astype(np.int32)], 1); m = m > 0
d = depth('foot'); hp = d - blur(d, m, 45); hp = np.clip(.45 + hp / np.percentile(np.abs(hp[m]), 98) * .4, 0, 1)
near = ndi.distance_transform_edt(~m, return_indices=True)[1]  # եզրից դուրս՝ մոտակա փայտի գույնը
f = f[near[0], near[1]]; hp = hp[near[0], near[1]]
save(warm(f, [1.12, 1.04, .94]), 'foot'); half(ndi.gaussian_filter(hp, 1.5) * .9 + fine(f, 6) * .5, 'foot-relief')
# Եզրագիծ՝ սահուն, սուր ծայրերը պահելով
p = np.concatenate([poly, poly[:1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; u = np.linspace(0, s[-1], 361)[:-1]
o = np.stack([np.interp(u, s, p[:, i]) for i in (0, 1)], 1); o = np.stack([ndi.gaussian_filter1d(o[:, i], 2.2, mode='wrap') for i in (0, 1)], 1)
# Գրքի դարակ. ճակատը՝ փորագրված եզրով, վերևի ալիքաձև եզրագիծը՝ խորությունից
sh = rgb('shelf'); SH, SW = sh.shape[:2]
save(warm(sh, [1.06, 1, .93]), 'shelf'); dd = depth('shelf'); hp = dd - ndi.gaussian_filter(dd, 26); half(.45 + ndi.gaussian_filter(hp, 1.2) / np.percentile(np.abs(hp), 98) * .35 + fine(sh, 6) * .4, 'shelf-relief')
# Սյուն. պրոֆիլը և փորագրությունը՝ ամբողջական նկարից, գլանի վրա բացված (±45°, հետո հայելային կրկնություն՝ առանց կարի)
P = np.float32([[45, 358, 505], [65, 360, 503], [80, 385, 478], [88, 370, 493], [95, 370, 493], [130, 382, 487], [180, 387, 482], [250, 390, 479], [325, 391, 479], [330, 390, 480], [380, 388, 486], [440, 386, 490],
  [500, 384, 493], [530, 388, 490], [545, 397, 480], [555, 400, 478], [565, 388, 490], [585, 381, 498], [620, 381, 499], [645, 385, 495], [660, 398, 480], [668, 390, 490], [685, 382, 498], [700, 381, 500], [780, 382, 500],
  [850, 384, 499], [868, 388, 497], [885, 390, 495], [900, 402, 484], [910, 391, 494], [935, 401, 486], [955, 404, 484], [975, 391, 495], [988, 390, 495], [1000, 388, 497], [1020, 390, 495], [1060, 390, 498], [1100, 389, 499],
  [1150, 390, 498], [1200, 392, 496], [1250, 395, 493], [1300, 397, 492], [1340, 399, 489], [1365, 402, 486], [1372, 392, 490], [1390, 388, 494], [1420, 388, 497], [1445, 394, 491], [1462, 403, 485], [1475, 400, 487],
  [1500, 391, 496], [1530, 379, 508], [1550, 371, 516], [1562, 371, 516], [1745, 371, 516], [1752, 375, 512]])
im = cv2.cvtColor(photo('front'), cv2.COLOR_BGR2RGB); Y0, Y1 = 45, 1475
rows = np.linspace(Y0, Y1, 1400); an = np.linspace(-np.pi / 4, np.pi / 4, 220)
c = np.interp(rows, P[:, 0], (P[:, 1] + P[:, 2]) / 2); r = np.interp(rows, P[:, 0], (P[:, 2] - P[:, 1]) / 2)
mx = ((c[:, None] + r[:, None] * np.sin(an * 1.45)) / 1.3 + 480).astype(np.float32); my = np.repeat((rows / 1.3 + 720)[:, None], 220, 1).astype(np.float32)
post = cv2.remap(im, mx, my, cv2.INTER_CUBIC).astype(np.float32)
lum = post.mean(2); post *= (np.median(lum) / np.maximum(ndi.gaussian_filter1d(np.median(lum, 0), 12), 1))[None, :, None]  # կողային լույսը՝ հավասար
idx = lambda y: int((y - Y0) / (Y1 - Y0) * 1399)
plain = post[idx(180):idx(240)]; tone = plain.mean((0, 1)); fill = np.concatenate([plain, plain[::-1]] * (1400 // len(plain)))[:1400]
a0, a1 = idx(1340), 1400; dark = np.median(post[idx(1300):idx(1335)], (0, 1)) / tone; w = np.clip((np.arange(1400) - a0) / 14, 0, 1)[:, None, None]
post = post * (1 - w) + fill * dark * w  # շղթայի տեղը՝ նույն փայտով
save(warm(post, [1.12, 1.04, .94]), 'post', 88)
half(np.clip(.5 + fine(post.clip(0, 255).astype(np.uint8), 9) * 2.2, 0, 1), 'post-relief')
# Հարթ փայտ (կողեր, հետև, հիմք)
wood = im[800:936, 789:843]; wood = np.concatenate([wood, wood[:, ::-1]], 1); wood = np.concatenate([wood, wood[::-1]]); wood = cv2.resize(wood, (256, 640), interpolation=cv2.INTER_CUBIC).astype(np.float32)
wood *= (wood.mean() / ndi.gaussian_filter(wood.mean(2), 40, mode='wrap'))[..., None]; save(warm(wood, [1.12, 1.04, .94]), 'wood')
U = 1.3  # նկարի պիքսելներով (ամբողջական նկար)
# Դարակի վերևի ալիքաձև եզրը (դարակի կտրվածքի պիքսելներով)
LIP = [[0, 1475], [60, 1450], [150, 1435], [250, 1440], [295, 1465], [345, 1420], [390, 1455], [440, 1435], [550, 1445], [570, 1410], [640, 1415], [690, 1420], [720, 1455], [770, 1490], [830, 1470], [900, 1430], [960, 1410],
  [1040, 1425], [1090, 1445], [1125, 1410], [1160, 1440], [1230, 1415], [1290, 1405], [1360, 1430], [1420, 1475], [1480, 1480], [1540, 1450], [1575, 1405], [1620, 1410], [1660, 1420], [1690, 1395], [1720, 1425], [1830, 1430],
  [1870, 1460], [1920, 1405], [1970, 1445], [2020, 1425], [2100, 1420], [2212, 1450]]
lip = [[x, round(1290 + (y - 1290) / 1.5 - 1360, 1)] for x, y in LIP]
data = {'post': {'profile': [[round(float((q[2] - q[1]) / 2 / U), 2), round(float((1760 - q[0]) / U), 1)] for q in P], 'tex': [round((1760 - Y1) / U, 1), round((1760 - Y0) / U, 1)]},
  'foot': {'w': FW, 'h': FH, 'axis': 1507, 'floor': round(float(poly[:, 1].max()), 1), 'scale': .25, 'outline': [[round(float(x), 1), round(float(y), 1)] for x, y in o]},
  'board': {'w': 770, 'h': 485, 'shelf': [SW, SH], 'lip': lip, 'lipBottom': 155}}
json.dump(data, open(JS, 'w'), separators=(',', ':'))
print('ok', SW, SH, data['foot']['floor'])

# Ինչ է անում այս ֆայլը. պատրաստում է գրակալի նկարները, ռելիեֆներն ու չափերը. արդյունքը կարդում է app/vessels3d/models/lectern.ts-ը։
