# Խաչվառներ (նոր, 2026-12-16). տիրոջ նկարներից (design/vessels/sources/khachvar2-*.jpg)։
# Կտորը՝ նկարից կտրված (եզրաթելը՝ ալֆայով), հետևը՝ մաքուր թավիշ + եզրաթել, մնացածը (ձող, գնդիկներ, խաչ, պարաններ, ծոպեր)՝
# իսկական 3D, չափերը՝ նկարի պիքսելներով (տես viewer.ts, buildBanner)։
# python3 -I scripts/vessels3d/khachvar2.py design/vessels/sources public/vessels app/vessels3d/assets.json
import json, sys, cv2, numpy as np
from PIL import Image
from scipy import ndimage as ndi
IMG, OUT, JS = sys.argv[1:4]
CFG = {
  'khachelutyun': dict(cross=(690, 78, 812, 226), cap=[[222, 10], [228, 22], [240, 25], [250, 23], [288, 23], [292, 20]],
    pole=[750, 18, 222], rope=[[730, 250], [420, 436]], rod=[446, 13, 366, 1133], knob='ball', ball=21, sleeve=[428, 472]),
  'astvatsatsin': dict(cross=(708, 70, 800, 212), cap=[[208, 14], [214, 18], [226, 17], [312, 17], [318, 19]],
    pole=[752, 17, 208], rope=[[738, 212], [395, 472]], rod=[488, 13, 304, 1196], knob='cap', ball=17, sleeve=[470, 508]),
  'narekatsi': dict(ballTop=[757, 178, 32], cap=[[205, 14], [212, 18], [222, 12], [255, 15]],
    pole=[756, 15, 205], rope=[[757, 293], [335, 402]], rod=[412, 9, 268, 1219], knob='ball', ball=17, sleeve=[398, 432],
    tassels=[[318, 412, 470, 578], [1185, 412, 470, 578]], wood=True),
}

def mask_of(a):
    ch = a.max(2) - a.min(2); br = a.mean(2)
    m = ndi.binary_opening((ch > 22) | (br > 70), np.ones((3, 3)))
    lab, k = ndi.label(m)
    return lab == (int(np.argmax(ndi.sum(m, lab, range(1, k + 1)))) + 1)

back_src = np.asarray(Image.open(f'{IMG}/khachvar2-back.jpg').convert('RGB'))
velvet = Image.fromarray(back_src[560:1140, 470:720])  # հետևի թավիշը՝ առանց ձողի
d = json.load(open(JS))
for n, c in CFG.items():
    src = Image.open(f'{IMG}/khachvar2-{n}.jpg').convert('RGB'); a = np.asarray(src).astype(int)
    m = mask_of(a)
    s0, s1 = c['sleeve']
    rows = range(s1 + 150, s1 + 450)
    x0 = int(np.median([np.nonzero(m[y])[0].min() for y in rows])) - 10
    x1 = int(np.median([np.nonzero(m[y])[0].max() for y in rows])) + 10
    cloth = m.copy(); cloth[:s0] = False; cloth[:, :x0] = False; cloth[:, x1 + 1:] = False
    cloth = ndi.binary_fill_holes(cloth)
    # ձողը կտորի տակից՝ հանել (բացում + վերականգնում)
    big = ndi.binary_opening(cloth, structure=np.ones((61, 61)))
    cloth = cloth & ndi.binary_dilation(big, iterations=30)
    ys = np.nonzero(cloth.any(1))[0]; y1 = int(ys.max()) + 3
    box = (x0, s0, x1 + 1, y1)
    alpha = ndi.gaussian_filter(cloth.astype(float), 0.7)
    A = Image.fromarray((alpha * 255).astype(np.uint8)).crop(box)
    front = src.crop(box); front.putalpha(A)
    front.save(f'{OUT}/khachvar-{n}.webp', quality=88, method=6)
    # հետևը. թավիշ, իսկ եզրից 48px-ի մեջ ոսկեգույն պիքսելները (եզրաթելը)՝ առջևից
    cm = cloth[box[1]:box[3], box[0]:box[2]]
    edge = ndi.distance_transform_edt(cm) < 48
    fa = np.asarray(front.convert('RGB')).astype(int)
    gold = (fa[..., 0] > 110) & (fa[..., 1] > 80) & (fa[..., 0] - fa[..., 2] > 40)
    keep = ndi.binary_dilation(edge & gold, iterations=1) & edge
    bv = np.asarray(velvet.resize(front.size, Image.LANCZOS)).astype(int)
    bk = np.where(keep[..., None], fa, bv).astype(np.uint8)
    back = Image.fromarray(bk); back.putalpha(A); back.save(f'{OUT}/khachvar-{n}-back.webp', quality=84, method=6)
    # ցանկի նկար՝ ամբողջ խաչվառը
    yy, xx = np.nonzero(m); tb = (int(xx.min()), int(yy.min()), int(xx.max()) + 1, int(yy.max()) + 1)
    th = src.crop(tb); th.putalpha(Image.fromarray((m * 255).astype(np.uint8)).crop(tb))
    th.thumbnail((180, 180), Image.LANCZOS); th.save(f'{OUT}/thumbs/khachvar-{n}.webp', quality=84, method=6)
    e = {'tex': f'/vessels/khachvar-{n}.webp', 'back': f'/vessels/khachvar-{n}-back.webp', 'box': list(box),
         'pole': c['pole'], 'cap': c['cap'], 'rope': c['rope'], 'rod': c['rod'], 'knob': c['knob'], 'ball': c['ball'],
         'sleeve': c['sleeve'], 'wood': c.get('wood', False)}
    if 'cross' in c:  # խաչի եզրագիծը (դուրս՝ ծավալային)
        bx = c['cross']; cm2 = m[bx[1]:bx[3], bx[0]:bx[2]].astype(np.uint8)
        cm2 = cv2.morphologyEx(cm2, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        cnts, _ = cv2.findContours(cm2, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cc = cv2.approxPolyDP(max(cnts, key=cv2.contourArea), 0.8, True)[:, 0, :]
        e['cross'] = [[int(x + bx[0]), int(y + bx[1])] for x, y in cc]
        # խաչի մակերեսը՝ նկարից (նախշերով)
        ct = src.crop(bx); ct.save(f'{OUT}/khachvar-{n}-cross.webp', quality=90, method=6)
        e['crossTex'] = f'/vessels/khachvar-{n}-cross.webp'; e['crossBox'] = list(bx)
    if 'ballTop' in c: e['ballTop'] = c['ballTop']
    if 'tassels' in c: e['tassels'] = c['tassels']
    d[f'khachvar-{n}'] = e
    print(n, box, front.size, len(e.get('cross', [])))
json.dump(d, open(JS, 'w'), separators=(',', ':'))
