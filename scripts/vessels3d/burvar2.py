# Նոր բուրվառ (տիրոջ նկարներից, 2026-12-12)՝ design/vessels/sources/burvar2-front.jpg (առջևի տեսք, խաչով)։
# Արդյունքը նույն ձևով, ինչ հին բուրվառինը (build_assets.py-ի lathe_item). կափարիչ + աման (պտտման մարմիններ),
# խաչը՝ հարթ կտոր։ Շղթաները, զանգուլակները, ածուխը և ծուխը կոդում են (viewer.ts)։
# Ֆոնը հավասար մոխրագույն է, դիմակը՝ գույնով. շղթաները հանվում են «բացումով» (բարակ են)։
# Գործարկում՝ python -I scripts/vessels3d/burvar2.py design/vessels/sources public/vessels app/vessels3d/assets.json
import json, sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

SRC, OUT, JS = sys.argv[1:4]
UP = 2                       # մեծացնել, որ նախշի ռելիեֆը (bump) աստիճաններ չտա
LID = (442, 708)             # կափարիչ՝ գմբեթիկի գագաթից մինչև կարը (տողերը՝ բնօրինակ 1024 նկարում)
BOWL = (708, 985)            # աման՝ կարից մինչև ոտքի տակ
CROSS = (468, 308, 556, 446) # խաչ + գնդիկ (հարթ կտոր)
RIM = (684, 730, 158)        # կարի գոտին՝ օղակները (շղթաների ականջները) չհաշվել, շառավիղը՝ ձեռքով
FOOT = (930, 108)            # ոտքի տակի ստվերը չհաշվել
OPEN = (445, 690)            # կափարիչի ծակոտկեն մասը (գմբեթիկ + գմբեթ)
WIN = (505, 580)             # գմբեթիկի կամարները (բացվածքներ)
BELL = (505, 538, 11)         # գմբեթիկի զանգուլակ՝ կեռիկ (y0, y1) և շառավիղ
ARCH = 21                    # կենտրոնական կամարի կես լայնքը (սյուների ներսը)
DARK = 60                    # այսքանից մուգը՝ անցք (ոչ թե ստվեր)
# Նախշի գոտիներ՝ [y0, y1, պարբերություն°]. վերևի նկարից՝ կափարիչը 8 շերտ է (խաղող/հրեշտակ հերթով՝ 90°),
# գմբեթիկը՝ 8 կողմ, ամանը՝ 8 հրեշտակ (45°)։ None՝ ոտքի տերևների քանակը չափվում է։
# Վերջինը՝ որ տողերում չափել սիմետրիայի առանցքները (None՝ հարթ գոտի). տանիքը՝ կամարների չափով,
# ամանը՝ հրեշտակների դեմքերով (ներքևի նախշը խաբում է)։
BANDS = [(430, 503, 45, (503, 581)), (503, 581, 45, (503, 581)), (581, 684, 90, (581, 684)), (684, 708, 45, None),
         (708, 730, 45, None), (730, 862, 45, (733, 775)), (862, 912, 45, None), (912, 952, None, (912, 952)), (952, 990, 45, None)]

im = Image.open(f'{SRC}/burvar2-front.jpg').convert('RGB')
a = np.asarray(im).astype(np.float32)
bg = np.median(np.concatenate([a[:, :6], a[:, -6:]], 1), 1)[:, None, :]
fg = (np.abs(a - bg).max(2) > 22) | ((a.max(2) - a.min(2)) > 24)
fg = ndi.binary_closing(fg, iterations=1)
body = ndi.binary_opening(fg, structure=np.ones((9, 9)))
lab, n = ndi.label(body)
body = lab == (int(np.argmax(ndi.sum(body, lab, range(1, n + 1)))) + 1)
body = ndi.binary_fill_holes(body)

# առանցքը՝ ամանից
cs = [(np.nonzero(body[y])[0].min() + np.nonzero(body[y])[0].max()) / 2 for y in range(740, 840)]
ax = float(np.median(cs))


def profile(y0, y1, step=2):
    out = []
    for y in range(y0, y1 + 1, step):
        r = np.nonzero(body[y])[0]
        rad = float(min(ax - r.min(), r.max() - ax)) if len(r) else 0.0
        if RIM[0] <= y <= RIM[1]: rad = min(rad, RIM[2])
        if y >= FOOT[0]: rad = min(rad, FOOT[1])
        out.append([y, rad])
    arr = np.array(out)
    arr[:, 1] = ndi.gaussian_filter1d(ndi.median_filter(arr[:, 1], size=5, mode='nearest'), 1.0, mode='nearest')
    return arr


profs = [profile(*LID), profile(*BOWL)]
# տեքստուրա՝ մարմին + խաչ, թափանցիկ ֆոնով
alpha = body.copy()
x0, y0, x1, y1 = CROSS
alpha[y0:y1, x0:x1] |= fg[y0:y1, x0:x1]
alpha = ndi.binary_erosion(alpha, iterations=1)
R = max(p[:, 1].max() for p in profs)
pad = 8
box = (int(ax - R - pad), CROSS[1] - pad, int(ax + R + pad), BOWL[1] + pad)
# Կափարիչը ծակոտկեն է. անցքերը (մուգ բացվածքներ և ֆոնը գմբեթիկի կամարներում)՝ թափանցիկ (alpha 0),
# որ ներսը, ածուխը և ծուխը երևան։ Կենտրոնական կամարի զանգուլակը նկարից հանվում է (3D զանգուլակ է կոդում)։
L = a.mean(2)
lidrows = np.zeros_like(body); lidrows[OPEN[0]:OPEN[1]] = True
dark = ndi.binary_opening((L < DARK) & body & lidrows, iterations=1)
see = body & ~fg & lidrows
win = np.zeros_like(body); win[WIN[0]:WIN[1]] = True
w = ndi.binary_fill_holes(ndi.binary_closing((see | dark) & win, iterations=3)) & body & win
holes = dark | see | w
# կենտրոնական կամար (սյուների միջև)՝ ամբողջ տողը ծայրից ծայր, որ զանգուլակն ու շղթան չմնան
for y in range(WIN[0], WIN[1]):
    xs = np.nonzero(holes[y, int(ax) - ARCH:int(ax) + ARCH + 1])[0]
    if len(xs) > 1: holes[y, int(ax) - ARCH + xs[0]:int(ax) - ARCH + xs[-1] + 1] = True
lab, n = ndi.label(holes)
sizes = ndi.sum(holes, lab, range(1, n + 1))
holes = np.isin(lab, np.nonzero(sizes >= 6)[0] + 1)
alpha &= ~holes
im = im.copy(); px = np.asarray(im).copy()
# անցքերի եզրերի գույնը՝ մուգ (alphaTest-ի եզրին լուսավոր ֆոն չերևա)
px[ndi.binary_dilation(holes, iterations=2) & body & ~alpha] = (34, 31, 28)
im = Image.fromarray(px)
rgba = im.copy(); rgba.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
rgba = rgba.crop(box)
rgba = rgba.resize((rgba.width * UP, rgba.height * UP), Image.LANCZOS)
rgb = rgba.convert('RGB').filter(ImageFilter.UnsharpMask(2, 50, 2)); rgb.putalpha(rgba.getchannel('A'))
rgb.save(f'{OUT}/burvar.webp', quality=88, method=6)
t = rgb.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/burvar.webp', quality=82, method=6)

X0, Y0 = box[0], box[1]
s = UP


# Հայելային կրկնություն. ամեն գոտում նկարի առջևի [-P/2, P/2]-ը, հայելի գծերը՝ նախշի սիմետրիայի առանցքներում
# (կենտրոն և P/2). դրանք չափվում են նկարում (տեղային սիմետրիա), որ միացումները ճիշտ կպնեն։
def sym(y0, y1, x, w=10):
    x = int(round(x)); p = L[y0:y1, x - w:x]; q = L[y0:y1, x:x + w][:, ::-1]
    return np.abs(p - q).mean() / (p.std() + q.std() + 1)


def axis_near(y0, y1, x, span):
    xs = np.arange(int(x - span), int(x + span) + 1)
    return float(xs[int(np.argmin([sym(y0, y1, v) for v in xs]))])


rows_all = np.concatenate(profs)
def r_at(y): return float(np.interp(y, rows_all[:, 0], rows_all[:, 1]))


mirror = []
for b0, b1, P, cal in BANDS:
    c, kl, kr = ax, 0.96, 0.96
    if cal:
        cy0, cy1 = cal; r = r_at((cy0 + cy1) / 2)
        c = axis_near(cy0, cy1, ax, 5)
        if P is None:  # ոտքի տերևներ. մոտակա սիմետրիայի առանցքը
            xa = axis_near(cy0, cy1, c + 14, 7)
            n = round(360 / (2 * np.degrees(np.arcsin(min(0.99, (xa - c) / r)))))
            P = 360 / n
        h = np.sin(np.radians(P / 2)) * r
        xr = axis_near(cy0, cy1, c + h, 10); xl = axis_near(cy0, cy1, c - h, 10)
        kr, kl = (xr - c) / h, (c - xl) / h
    print(f'գոտի {b0}-{b1}: P={P:.2f} c={c:.1f} kL={kl:.3f} kR={kr:.3f}')
    band = [round((b0 - Y0) * s, 1), round((b1 - Y0) * s, 1), round(P, 4), round((c - X0) * s, 2), round(kl, 4), round(kr, 4)]
    if P == 90:
        # Գմբեթի հրեշտակը կողքից է նկարված (ասիմետրիկ). հայելին երկու գլուխ էր տալիս։ Այստեղ՝ ուղիղ կրկնություն
        # [-22.5°, 67.5°] պատուհանով (խաղողի շերտ + աջ հրեշտակի շերտը ամբողջությամբ), կարերը՝ հարթ կողերի վրա։
        # Հանգույցներ՝ [անկյուն, x] (կողերի կենտրոնները չափված են նկարում)։
        cy0, cy1 = cal; r = r_at((cy0 + cy1) / 2)
        knots = [(-22.5, axis_near(cy0, cy1, c - np.sin(np.radians(22.5)) * r * 1.08, 10)), (0, c),
                 (22.5, axis_near(cy0, cy1, c + np.sin(np.radians(22.5)) * r * 1.08, 10)),
                 # եզրի կողը սիմետրիայով չի չափվում (հեռանկար, շղթա). նկարում՝ x≈638 (r-ի 0.95-ը)
                 (67.5, c + 0.95 * r)]
        print('  կողեր', [(d, round(x - c, 1)) for d, x in knots], 'r', round(r, 1))
        # հանգույցները՝ տողի շառավղի մասով (x = cx + մաս·r), որ ամեն տողում ճիշտ լինեն
        band += [-22.5] + [v for d, x in knots for v in (d, round((x - c) / r, 4))]
    mirror.append(band)
data = {
    'tex': '/vessels/burvar.webp', 'w': rgb.width, 'h': rgb.height, 'axis': round((ax - X0) * s, 2),
    'parts': [[[round((y - Y0) * s, 1), round(r * s, 1), round((ax - X0) * s, 1)] for y, r in p] for p in profs],
    'flats': [[(x0 - X0) * s, (y0 - Y0) * s, (x1 - X0) * s, (y1 - Y0) * s]],
    # ամանի վերևը բաց է (կափարիչը բացելիս ածուխը երևա)
    'openParts': [1],
    # կափարիչը՝ դատարկ (ներքևը բաց), պատերը՝ անցքերով
    'hollowParts': [0], 'cutout': True,
    'mirror': mirror,
    # գմբեթիկի ներսի զանգուլակ՝ [կեռիկի վերև, կեռիկի ծայր, շառավիղ] (նկարից)
    'bell': [round((BELL[0] - Y0) * s), round((BELL[1] - Y0) * s), round(BELL[2] * s)],
}
assets = json.load(open(JS))
assets['burvar'] = data
json.dump(assets, open(JS, 'w'), ensure_ascii=False, separators=(',', ':'))
print('burvar', rgb.size, 'axis', round(ax, 1), 'R', round(R, 1))
