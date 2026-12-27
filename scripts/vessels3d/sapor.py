# Սափոր. ասիմետրիկ պտտման մարմին (ծորակ) + բռնակ (կոնտուր՝ ծավալային կտորի համար)
import json, sys, cv2, numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage as ndi
WORK, IMG, OUT, JS = sys.argv[1:5]
im = Image.open(f'{IMG}/1.jpg').convert('RGB')
m = Image.open(f'{WORK}/masks/1.png').convert('L'); mb = np.asarray(m) > 128
H, W = mb.shape
ys = np.nonzero(mb.any(1))[0]; xs = np.nonzero(mb.any(0))[0]
top, bot = int(ys.min()), int(ys.max())
cs = []
for y in range(bot - 60, bot - 5):
    r = np.nonzero(mb[y])[0]; cs.append((r.min() + r.max()) / 2)
ax = float(np.median(cs))
opened = ndi.binary_opening(mb, structure=np.ones((3, 3)), iterations=30)
rows = []
for y in range(top + 2, bot - 1, 4):
    a = int(ax)
    def run(mask):
        row = mask[y]
        if not row[a]: return None
        l = r = a
        while l > 0 and row[l - 1]: l -= 1
        while r < W - 1 and row[r + 1]: r += 1
        return l, r
    raw = run(mb)
    if raw is None: continue
    op = run(opened)
    l, r = raw
    if op and (op[0] - l) > 25: l = op[0]  # բռնակը չհաշվել
    # կենտրոն և շառավիղ՝ բռնակից մաքրված դիմակից (եթե կա)
    if op: cx, rad = (op[0] + op[1]) / 2, (op[1] - op[0]) / 2
    else: cx, rad = (l + r) / 2, (r - l) / 2
    rows.append([y, rad, cx, r - cx])
arr = np.array(rows, float)
for k in (1, 2, 3):
    arr[:, k] = ndi.gaussian_filter1d(ndi.median_filter(arr[:, k], 5, mode='nearest'), 1.0, mode='nearest')
# Մարմինը կլոր է (ձախը = աջը), բռնակի կողմի պիքսելները չհաշվել։ Միայն շուրթում (պարանոցից վեր)
# աջը ծորակն է. ձախ կողմում շուրթը ավելի քիչ է լայնանում։
top_part = arr[:, 0] < arr[0, 0] + (arr[-1, 0] - arr[0, 0]) * 0.4
neck_i = int(np.argmin(np.where(top_part, arr[:, 1], 1e9)))
neck_r, neck_c = arr[neck_i, 1], arr[neck_i, 2]
out = []
for i in range(len(arr)):
    y, rad, cx, rr = arr[i]
    if i < neck_i:  # շուրթ. կենտրոնը՝ պարանոցինը, աջը՝ ծորակ
        rr = (cx + rad) - neck_c if rad > 0 else rr
        out.append([y, neck_r + (rr - neck_r) * 0.45, neck_c, rr])
    else:
        out.append([y, rad, cx, rad])
arr = np.array(out)
ax = float(np.median(arr[neck_i:, 2]))
# բռնակ = դիմակ՝ մարմնից ձախ
body = np.zeros_like(mb)
for y, rl, cx, rr in arr:
    y = int(y); body[y:y + 4, int(cx - rl - 3):int(cx + rr + 4)] = True
handle = mb & ~body
handle[:, int(ax):] = False
lab, n = ndi.label(handle)
sizes = ndi.sum(handle, lab, range(1, n + 1))
handle = lab == (int(np.argmax(sizes)) + 1)
thick_rows = [handle[y].sum() for y in range(H) if handle[y].sum() > 5]
# բռնակը միանում է մարմնին. միացման տեղերում 18px մտնում է մարմնի մեջ, որ արանք չմնա
handle = handle | (ndi.binary_dilation(handle, iterations=18) & mb & body)
# բռնակը միանում է մարմնին. մի քիչ ներս տանել, որ արանք չմնա
cnts, _ = cv2.findContours(handle.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cnts, key=cv2.contourArea)
c = cv2.approxPolyDP(c, 1.5, True)[:, 0, :]
thick = float(np.median(thick_rows))
pad = 10
box = (int(xs.min()) - pad, top - pad, int(xs.max()) + pad, bot + pad)
from PIL import ImageOps
crop = ImageOps.autocontrast(im.crop(box), cutoff=(0.5, 0.5), preserve_tone=True)
crop = ImageEnhance.Color(crop).enhance(0.85)
crop = ImageEnhance.Sharpness(crop).enhance(1.6)
crop.putalpha(m.crop(box))
crop.save(f'{OUT}/sapor.webp', quality=86, method=6)
t = crop.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/sapor.webp', quality=82, method=6)
X0, Y0 = box[0], box[1]
d = json.load(open(JS))
d['sapor'] = {'tex': '/vessels/sapor.webp', 'w': crop.width, 'h': crop.height, 'axis': round(ax - X0, 1),
  'parts': [[[round(y - Y0, 1), round(rl, 1), round(cx - X0, 1), round(rr, 1)] for y, rl, cx, rr in arr]],
  'flats': [], 'wrap': {'front': [-55, 40], 'strip': 12, 'reps': 5}, 'handle': [[int(x - X0), int(y - Y0)] for x, y in c], 'handleThick': round(thick, 1)}
json.dump(d, open(JS, 'w'), separators=(',', ':'))
print('ok', ax, len(arr), len(c), thick, crop.size)
