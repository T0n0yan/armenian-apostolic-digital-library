# Մասնատուփ «Սուրբ Էջմիածին» (masnatup2)՝ տիրոջ տված 4 նկարից. վերև (կափարիչ), ներքև, առջև, հետև։
# Աշխատել work/-ից. դիմակներ՝ masks/19..22.png (rm.py), խորություն՝ depth21.png, depth22.png (depth.py)։
# Ելք՝ public/vessels/masnatup2-*.webp և app/vessels3d/masnatup2.json
import json, sys, cv2, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
IMG, OUT, JS = sys.argv[1:4]
src = {'front': '19', 'back': '20', 'bottom': '21', 'top': '22'}
def mask(k, open_it=0):
    m = np.asarray(Image.open(f'masks/{src[k]}.png').convert('L')) > 128
    if open_it: m = ndi.binary_opening(m, iterations=open_it)
    lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1))
    return ndi.binary_fill_holes(lab == int(np.argmax(sz)) + 1)
def photo(k): return Image.open(f'{IMG}/masnatup2-{k}.jpg').convert('RGB')
def save(img, name, q=88):
    s = min(1.0, 1600 / max(img.size))
    if s < 1: img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    img.save(f'{OUT}/{name}.webp', quality=q, method=6)
    return img.size
def relief(k, m, box):
    d = np.asarray(Image.open(f'depth{src[k]}.png')).astype(np.float32) / 65535
    hp = d - ndi.gaussian_filter(d, 30)
    L = np.asarray(photo(k).convert('L')).astype(np.float32) / 255
    fine = L - ndi.gaussian_filter(L, 5)
    r = hp / (np.percentile(np.abs(hp[m]), 99) + 1e-6) * 0.35 + ndi.gaussian_filter(fine, 1.2) * 0.6
    r = ndi.gaussian_filter(r, 1.4)
    feather = np.clip(ndi.distance_transform_edt(m) / 18.0, 0, 1)  # եզրին՝ առանց տեղաշարժի (չքրքրվի)
    r = np.clip(0.5 + r * feather, 0, 1)
    return Image.fromarray((r * 255).astype(np.uint8)).crop(box)
data = {}
# --- վերև և ներքև (կափարիչի դեմքը և տակը) ---
for k, cut in (('top', 0), ('bottom', 80)):
    m = mask(k, open_it=0)
    m[:cut] = False
    core = ndi.binary_opening(m, iterations=14)  # առանց ծխնու և փականքի դուրս ցցված մասերի
    lab, n = ndi.label(core); sz = ndi.sum(core, lab, range(1, n + 1)); core = lab == int(np.argmax(sz)) + 1
    ys, xs = np.nonzero(core)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    img = photo(k).copy(); img.putalpha(Image.fromarray((core * 255).astype(np.uint8)))
    size = save(img.crop(box), f'masnatup2-{k}')
    rs = relief(k, core, box).resize((size[0] // 2, size[1] // 2), Image.LANCZOS)
    rs.save(f'{OUT}/masnatup2-{k}-relief.webp', quality=92)
    entry = {'tex': f'/vessels/masnatup2-{k}.webp', 'relief': f'/vessels/masnatup2-{k}-relief.webp', 'w': box[2] - box[0], 'h': box[3] - box[1]}
    if k == 'top':
        cnts, _ = cv2.findContours(core.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        c = max(cnts, key=cv2.contourArea)[:, 0, :].astype(float)
        c = np.stack([ndi.gaussian_filter1d(c[:, j], 3, mode='wrap') for j in (0, 1)], 1)
        idx = np.linspace(0, len(c), 360, endpoint=False).astype(int)
        entry['outline'] = [[round((x - box[0]) / entry['w'] - 0.5, 4), round((y - box[1]) / entry['w'] - 0.5 * entry['h'] / entry['w'], 4)] for x, y in c[idx]]
    data[k] = entry
# --- առջև. կափարիչի շերտ 178–290, մարմին 290–650 (x 51–1197) ---
FB = (51, 178, 1197, 650); FSPLIT = 290
front = photo('front')
# փականքի թիթեղը և ծխնին՝ առանձին 3D. նկարում՝ մաքրել (inpaint)
flap_poly = [(585, 298), (665, 298), (665, 336), (625, 374), (585, 336)]
fa = np.array(front)
hole = Image.new('L', front.size, 0); ImageDraw.Draw(hole).polygon(flap_poly, fill=255); ImageDraw.Draw(hole).rectangle((536, 268, 718, 300), fill=255)
hole = cv2.dilate(np.asarray(hole), np.ones((5, 5), np.uint8))
clean = Image.fromarray(cv2.inpaint(fa, hole, 9, cv2.INPAINT_TELEA))
fsz = save(clean.crop(FB), 'masnatup2-front')
flap = front.crop((580, 262, 720, 378)).copy()
fm = Image.new('L', front.size, 0); ImageDraw.Draw(fm).polygon(flap_poly, fill=255)
flap.putalpha(fm.crop((580, 262, 720, 378)))
flap.save(f'{OUT}/masnatup2-flap.webp', quality=90)
data['front'] = {'tex': '/vessels/masnatup2-front.webp', 'w': FB[2] - FB[0], 'h': FB[3] - FB[1], 'split': (FSPLIT - FB[1]) / (FB[3] - FB[1]),
  'flap': {'tex': '/vessels/masnatup2-flap.webp', 'box': [580, 262, 720, 378], 'poly': flap_poly}, 'origin': [FB[0], FB[1]]}
# --- կողքեր. առջևի եզրագոտիները (կափարիչի գոտիներ, կետազարդ շարքեր)՝ իրական պիքսելներով, հայելային կրկնությամբ (առանց կարի),
# զարդանախշի տեղերում՝ հարթ մուրճահարված արծաթ (ինչպես առջևի ֆոնը)։ Տողերը՝ առջևի տեքստուրայի (FB) կոորդինատներով։
fc = np.asarray(clean.crop(FB)).astype(np.float32)
TW = 128
tile = fc[:, 100:100 + TW].copy()
rng = np.random.default_rng(7)
def hammered(h, base, amp):
    n = ndi.gaussian_filter(rng.normal(0, 1, (h, TW)), 0.9, mode='wrap')
    n2 = ndi.gaussian_filter(rng.normal(0, 1, (h, TW)), 3, mode='wrap')
    return base[None, None, :] + ((n / n.std()) * amp + (n2 / n2.std()) * amp * 0.5)[..., None]
panel = fc[150:425, 60:-60].reshape(-1, 3); dark = panel[(panel.mean(1) > np.percentile(panel.mean(1), 35)) & (panel.mean(1) < np.percentile(panel.mean(1), 70))]
frieze = fc[40:80, 60:-60].reshape(-1, 3); fdark = frieze[(frieze.mean(1) > np.percentile(frieze.mean(1), 35)) & (frieze.mean(1) < np.percentile(frieze.mean(1), 70))]
for (y0, y1), px in (((40, 80), fdark), ((152, 424), dark)):
    tile[y0:y1] = hammered(y1 - y0, np.median(px, 0), 9)
side = np.concatenate([tile, tile[:, ::-1]], axis=1)
Image.fromarray(np.clip(side, 0, 255).astype(np.uint8)).save(f'{OUT}/masnatup2-side.webp', quality=88)
data['sideTex'] = '/vessels/masnatup2-side.webp'
# --- հետև. կափարիչ 252–332, մարմին 332–620 ---
BB = (55, 252, 1191, 620); BSPLIT = 332
save(photo('back').crop(BB), 'masnatup2-back')
data['back'] = {'tex': '/vessels/masnatup2-back.webp', 'w': BB[2] - BB[0], 'h': BB[3] - BB[1], 'split': (BSPLIT - BB[1]) / (BB[3] - BB[1])}
# --- պատ՝ ՄԵԿ անընդհատ գոտի ամբողջ տուփի շուրջը (առջև, կողքեր, հետև). տիրոջ որոշում, 2026-12-13։
# Զարդանախշը՝ հետևի նկարից. կենտրոնի շուշանից (x≈568) մինչև ծայրի շուշանը (x≈1085)՝ երկու ծայրն էլ սիմետրիայի առանցք են,
# ուստի հայելային կրկնելիս ամեն միացում ընկնում է շուշանի մեջտեղին (առանց կարի)։ Կլոր անկյան մասը (905–1085)՝ ձգված
# (նկարում կարճացած էր), լույսը՝ ըստ սյուների հավասարեցված։ Գոտիները (եզրեր, կետազարդ շարքեր)՝ նույն նկարից, առանց ծխնու։
bk = np.asarray(photo('back').crop(BB)).astype(np.float32)
def flatten_cols(a):
    lum = a.mean(2); col = ndi.gaussian_filter1d(lum.mean(0), 6)
    return np.clip(a * (lum.mean() / np.maximum(col, 1))[None, :, None], 0, 255)
orn = np.concatenate([bk[:, 568:905], np.asarray(Image.fromarray(bk[:, 905:1085].astype(np.uint8)).resize((240, bk.shape[0]), Image.LANCZOS)).astype(np.float32)], 1)
orn = flatten_cols(orn)
TWp = orn.shape[1]
def band(x0, rows):
    chunk = flatten_cols(bk[:, x0:x0 + 128])[rows]
    reps = int(np.ceil(TWp / 256)) + 1
    tile = np.concatenate([chunk, chunk[:, ::-1]] * reps, 1)[:, :TWp]
    return tile
wall = orn.copy()
for (r0, r1), x0 in (((0, 70), 700), ((70, 110), 960), ((110, 140), 700), ((322, bk.shape[0]), 700)):
    wall[r0:r1] = band(x0, slice(r0, r1))
# միացումները (ornament ↔ գոտի)՝ սահուն 4 տողով
for r in (140, 322):
    for k in range(-3, 4):
        w_ = (k + 4) / 8
        if r == 140: wall[r + k] = wall[r + k] * w_ + band(700, slice(r + k, r + k + 1))[0] * (1 - w_)
        else: wall[r + k] = wall[r + k] * (1 - w_) + band(700, slice(r + k, r + k + 1))[0] * w_
Image.fromarray(np.clip(wall, 0, 255).astype(np.uint8)).save(f'{OUT}/masnatup2-wall.webp', quality=90)
data['wall'] = {'tex': '/vessels/masnatup2-wall.webp', 'split': 95 / bk.shape[0], 'tileUnits': TWp / (bk.shape[1] / 100)}
# համամասնություններ՝ առջևի նկարից (լայնությունը = 1)
W = FB[2] - FB[0]
data['dims'] = {'lid': (FSPLIT - FB[1]) / W, 'body': (FB[3] - FSPLIT) / W, 'feet': 46 / W, 'depth': data['top']['h'] / data['top']['w']}
json.dump(data, open(JS, 'w'), separators=(',', ':'))
t = Image.open(f'{OUT}/masnatup2-top.webp'); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/masnatup2.webp', quality=84)
print(json.dumps(data['dims']), data['top']['w'], data['top']['h'], len(data['top']['outline']))
