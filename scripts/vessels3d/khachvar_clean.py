# Խաչվառների մաքրում (khachvar2.py-ից հետո). 1) միջին լեզվակի տակից դուրս մնացած փայտի կտորը,
# 2) Նարեկացու եզրաթելի վրա կողքի ծոպի հետքը (եզրաթելը վերցվում է մի քիչ ներքևից),
# 3) հետևի երեսի եզրաթելը՝ ամբողջական (առաջ տեղ-տեղ կտրտված էր)։
# python3 -I scripts/vessels3d/khachvar_clean.py design/vessels/sources public/vessels app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
IMG, OUT, JS = sys.argv[1:4]
d = json.load(open(JS))

def cut_pole(alpha, cx, r):
    """Եզրաթելի ստորին եզրը փայտի երկու կողմերից՝ կորով շարունակել փայտի տեղում, դրանից ներքև՝ թափանցիկ։"""
    H, W = alpha.shape
    side = [x for x in range(int(cx - r - 34), int(cx + r + 35)) if abs(x - cx) > r + 6]
    low = np.array([np.nonzero(alpha[:, x] > 128)[0].max() for x in side], float)
    fit = np.poly1d(np.polyfit(np.array(side) - cx, low, 2)); rough = np.random.default_rng(3).normal(0, 1.6, W)
    for x in range(int(cx - r - 6), int(cx + r + 7)):
        y = fit(x - cx) + rough[x]
        k = np.clip(y - np.arange(H), 0, 1)
        alpha[:, x] = (alpha[:, x] * k).astype(np.uint8)

def cut_tassel(img, y0, y1, width, step, slope):
    """Ձախ եզրի width սյունը y0..y1 տողերում՝ step տող ներքևից (եզրը մի քիչ թեք է՝ slope)։"""
    src = img.copy().astype(float); H, W = img.shape[:2]
    for y in range(y0, y1):
        for x in range(width):
            sx = min(W - 1, int(round(x + step * slope))); new = src[y + step, sx]
            k = min(1, (width - x) / 5, (y - y0 + 1) / 8, (y1 - y) / 8)
            img[y, x] = np.round(src[y, x] * (1 - k) + new * k)

def make_back(front, velvet, name):
    """Հետևը՝ մաքուր թավիշ, եզրից ներս՝ առջևի եզրաթելն ու ժապավենը։"""
    H, W = front.shape[:2]; rgb = front[..., :3].astype(int)
    inside = np.pad(front[..., 3] > 128, ((60, 0), (1, 1))); inside[:60] = True  # վերևը եզր չէ
    inside[:130, 40:W - 38] = True
    inside[:, 0] = inside[:, -1] = False; inside[-1] = False
    dist = ndi.distance_transform_edt(inside)[60:, 1:-1]
    gold = (rgb[..., 0] > 105) & (rgb[..., 1] > 70) & (rgb[..., 0] - rgb[..., 2] > 35) & (dist < BAND[name])
    keep = ndi.binary_closing(np.pad(gold, 9), np.ones((9, 9)))[9:-9, 9:-9] & (dist < BAND[name])
    keep = ndi.binary_fill_holes(ndi.binary_opening(keep, np.ones((3, 3))))
    lab, n = ndi.label(keep); near = ndi.minimum(dist, lab, range(1, n + 1))
    keep = np.isin(lab, np.nonzero(near < 6)[0] + 1)  # միայն եզրին կպածը (ոչ ասեղնագործի կտորները)
    keep |= dist < 22
    k = ndi.gaussian_filter(keep.astype(float), 0.8)[..., None]
    return np.dstack([np.round(rgb * k + velvet * (1 - k)).astype(np.uint8), front[..., 3]])

BAND = {'khachelutyun': 39, 'astvatsatsin': 39, 'narekatsi': 44}
velvet_src = Image.open(f'{IMG}/khachvar2-back.jpg').convert('RGB').crop((470, 560, 720, 1140))
for name in ('khachelutyun', 'astvatsatsin', 'narekatsi'):
    e = d[f'khachvar-{name}']; x0, y0, x1, y1 = e['box']; cx, r, _ = e['pole']
    alpha = np.asarray(Image.open(f'{OUT}/khachvar-{name}.webp').convert('RGBA'))[..., 3].copy()
    front = np.dstack([np.asarray(Image.open(f'{IMG}/khachvar2-{name}.jpg').convert('RGB').crop((x0, y0, x1, y1))), alpha])
    cut_pole(alpha, cx - x0, r)
    front[..., 3] = alpha
    if name == 'narekatsi':
        cut_tassel(front, 92, 186, 34, 100, 0.043)
        cut_tassel(front[:, ::-1], 92, 186, 34, 100, 0.043)
    velvet = np.asarray(velvet_src.resize((x1 - x0, y1 - y0), Image.LANCZOS)).astype(int)
    back = make_back(front, velvet, name)
    Image.fromarray(front).save(f'{OUT}/khachvar-{name}.webp', quality=88, method=6)
    Image.fromarray(back).save(f'{OUT}/khachvar-{name}-back.webp', quality=88, method=6)
    print(name, 'ok')
