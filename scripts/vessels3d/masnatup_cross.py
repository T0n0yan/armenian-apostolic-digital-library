# Մասնատուփի գագաթի հայկական խաչ՝ տիրոջ տված նկարից (design/vessels/sources/masnatup-cross.jpg)։
# Արդյունք՝ public/vessels/masnatup-cross.webp, masnatup-cross-relief.webp, app/vessels3d/masnatup.json-ում «armCross»։
# Աշխատել work/-ից. դիմակը՝ masks/mcross.png (rm.py), խորությունը՝ depthmcross.png (depth.py)։
import json, sys, cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
IMG, OUT, JS = sys.argv[1:4]
CUT = 985  # ներքևի ոտիկը (օղակից ներքև)՝ կտրել
im = Image.open(f'{IMG}/masnatup-cross.jpg').convert('RGB')
m = np.asarray(Image.open('masks/mcross.png').convert('L')) > 128
m[CUT:] = False
lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1)); m = lab == int(np.argmax(sz)) + 1
ys, xs = np.nonzero(m)
box = (int(xs.min()) - 4, int(ys.min()) - 4, int(xs.max()) + 4, int(ys.max()) + 1)
alpha = Image.fromarray((ndi.gaussian_filter(m.astype(float), 0.7) * 255).astype(np.uint8))
rgba = im.copy(); rgba.putalpha(alpha); rgba = rgba.crop(box)
rgba.save(f'{OUT}/masnatup-cross.webp', quality=90, method=6)
d = np.asarray(Image.open('depthmcross.png')).astype(np.float32) / 65535
hp = d - ndi.gaussian_filter(d, 40)
L = np.asarray(im.convert('L')).astype(np.float32) / 255
fine = L - ndi.gaussian_filter(L, 6)
rel = hp / (np.percentile(np.abs(hp[m]), 99) + 1e-6) * 0.35 + fine * 2.2 + 0.5
rel = np.clip(ndi.gaussian_filter(rel, 0.8), 0, 1) * m
Image.fromarray((rel * 255).astype(np.uint8)).crop(box).save(f'{OUT}/masnatup-cross-relief.webp', quality=92)
cnts, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cnts, key=cv2.contourArea)[:, 0, :].astype(float)
c = np.stack([ndi.gaussian_filter1d(c[:, k], 1.5, mode='wrap') for k in (0, 1)], 1)[::3]
dj = json.load(open(JS))
dj['armCross'] = {'tex': '/vessels/masnatup-cross.webp', 'relief': '/vessels/masnatup-cross-relief.webp',
  'w': box[2] - box[0], 'h': box[3] - box[1], 'outline': [[round(x - box[0], 1), round(y - box[1], 1)] for x, y in c]}
json.dump(dj, open(JS, 'w'), separators=(',', ':'))
print('ok', box, len(c))
