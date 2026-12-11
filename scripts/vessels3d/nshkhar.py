# Հաղորդության հաց (նշխար). առջև (խաչով) + հետև (անցքերով), երկու կողմն էլ իրական լուսանկարից, ռելիեֆով
import json, sys, cv2, numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as ndi
WORK, IMG, OUT, JS = sys.argv[1:5]
def mask(f):
    m = np.asarray(Image.open(f'{WORK}/masks/{f}.png').convert('L')) > 128
    lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1))
    return ndi.binary_fill_holes(lab == int(np.argmax(sz)) + 1)
mf, mb = mask('nf'), mask('nb')
def bbox(m, pad=6):
    ys, xs = np.nonzero(m); H0, W0 = m.shape
    return (max(0, xs.min() - pad), max(0, ys.min() - pad), min(W0, xs.max() + pad), min(H0, ys.max() + pad))
bf, bb = bbox(mf), bbox(mb)
front = Image.open(f'{IMG}/nf.jpg').convert('RGB').crop(bf)
W, H = front.size
af = Image.fromarray((mf * 255).astype(np.uint8)).crop(bf)
# հետև. շրջել (հետևից նայելիս) և բերել առջևի չափին
# հետև. շրջել (հետևից նայելիս), գտնել պտույտը, որի դեպքում եզրագիծը լավագույնս համընկնում է առջևինին
bimg = ImageOps.mirror(Image.open(f'{IMG}/nb.jpg').convert('RGB'))
bmask = Image.fromarray(np.fliplr(mb).astype(np.uint8) * 255)
target = np.asarray(Image.fromarray((mf * 255).astype(np.uint8)).crop(bf)) > 128
best = (-1, 0)
for ang in range(-60, 61, 2):
    rm = np.asarray(bmask.rotate(ang, resample=Image.BILINEAR, expand=True)) > 128
    ys_, xs_ = np.nonzero(rm)
    c = Image.fromarray(rm.astype(np.uint8) * 255).crop((xs_.min() - 6, ys_.min() - 6, xs_.max() + 6, ys_.max() + 6)).resize((W, H))
    iou = (np.asarray(c) > 128)
    score = (iou & target).sum() / (iou | target).sum()
    if score > best[0]: best = (score, ang)
ang = best[1]
rm = np.asarray(bmask.rotate(ang, resample=Image.BILINEAR, expand=True)) > 128
ys_, xs_ = np.nonzero(rm)
cb = (xs_.min() - 6, ys_.min() - 6, xs_.max() + 6, ys_.max() + 6)
back = bimg.rotate(ang, resample=Image.BICUBIC, expand=True).crop(cb).resize((W, H), Image.LANCZOS)
print('back angle', ang, 'iou', round(best[0], 3))
# հետևի գույնը՝ առջևինին (նույն հացն է, տարբեր լույս). ամեն ալիքի միջինը և ցրվածությունը
fa = np.asarray(front).astype(np.float32); ba = np.asarray(back).astype(np.float32); tm = target
for k in range(3):
    f, b = fa[..., k][tm], ba[..., k][tm]
    ba[..., k] = (ba[..., k] - b.mean()) / (b.std() + 1e-3) * f.std() * 0.9 + f.mean()
back = Image.fromarray(np.clip(ba, 0, 255).astype(np.uint8))
s = min(1.0, 1600 / max(W, H)); size = (round(W * s), round(H * s))
def save(img, alpha, name):
    img = img.copy(); img.putalpha(alpha)
    img.resize(size, Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=88, method=6)
save(front, af, 'nshkhar'); save(back, af, 'nshkhar-back')
# ռելիեֆ. առջև՝ խորությունից (խաչ, եզր), հետև՝ լուսավորությունից (անցքերը մութ են)
d = np.asarray(Image.open(f'{WORK}/depthnf.png')).astype(np.float32) / 65535
d = d[bf[1]:bf[3], bf[0]:bf[2]]
hp = d - ndi.gaussian_filter(d, 50)
hp = np.clip((hp - np.percentile(hp, 3)) / (np.percentile(hp, 99.7) - np.percentile(hp, 3)), 0, 1)
L = np.asarray(front.convert('L')).astype(np.float32) / 255
fine = np.clip((L - ndi.gaussian_filter(L, 12)) * 3 + 0.5, 0, 1)
rf = ndi.gaussian_filter(hp * 0.8 + fine * 0.2, 1.2)
Lb = np.asarray(back.convert('L')).astype(np.float32) / 255
holes = np.clip(0.5 + (Lb - ndi.gaussian_filter(Lb, 10)) * 4, 0, 1)
rb = ndi.gaussian_filter(holes, 1.0)
half = (size[0] // 2, size[1] // 2)
for arr, name in ((rf, 'nshkhar-relief'), (rb, 'nshkhar-back-relief')):
    Image.fromarray((arr * 255).astype(np.uint8)).resize(half, Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=92)
cnts, _ = cv2.findContours((np.asarray(af) > 128).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cnts, key=cv2.contourArea)[:, 0, :].astype(float)
idx = np.linspace(0, len(c), 360, endpoint=False).astype(int)
c = np.stack([ndi.gaussian_filter1d(c[:, k], 10, mode='wrap') for k in (0, 1)], 1)[idx]
t = Image.open(f'{OUT}/nshkhar.webp'); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/nshkhar.webp', quality=82)
dj = json.load(open(JS))
dj['nshkhar'] = {'tex': '/vessels/nshkhar.webp', 'back': '/vessels/nshkhar-back.webp', 'relief': '/vessels/nshkhar-relief.webp',
  'backRelief': '/vessels/nshkhar-back-relief.webp', 'w': W, 'h': H, 'outline': [[round(float(x), 1), round(float(y), 1)] for x, y in c]}
json.dump(dj, open(JS, 'w'), separators=(',', ':'))
print('ok', W, H, len(c), size)
