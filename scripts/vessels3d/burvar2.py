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
# գմբեթիկի կամարների բացվածքները (ֆոնը մարմնի ներսում)՝ մուգ, ինչպես ստվերոտ ներսը
im = im.copy(); px = np.asarray(im).copy()
holes = body & ~fg
holes = ndi.binary_dilation(holes, iterations=1) & body
px[holes] = (34, 31, 28)
im = Image.fromarray(px)
rgba = im.copy(); rgba.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
rgba = rgba.crop(box)
rgba = rgba.resize((rgba.width * UP, rgba.height * UP), Image.LANCZOS)
rgb = rgba.convert('RGB').filter(ImageFilter.UnsharpMask(2, 50, 2)); rgb.putalpha(rgba.getchannel('A'))
rgb.save(f'{OUT}/burvar.webp', quality=88, method=6)
t = rgb.copy(); t.thumbnail((180, 180), Image.LANCZOS); t.save(f'{OUT}/thumbs/burvar.webp', quality=82, method=6)

X0, Y0 = box[0], box[1]
s = UP
data = {
    'tex': '/vessels/burvar.webp', 'w': rgb.width, 'h': rgb.height, 'axis': round((ax - X0) * s, 2),
    'parts': [[[round((y - Y0) * s, 1), round(r * s, 1), round((ax - X0) * s, 1)] for y, r in p] for p in profs],
    'flats': [[(x0 - X0) * s, (y0 - Y0) * s, (x1 - X0) * s, (y1 - Y0) * s]],
    # ամանի վերևը բաց է (կափարիչը բացելիս ածուխը երևա)
    'openParts': [1],
}
assets = json.load(open(JS))
assets['burvar'] = data
json.dump(assets, open(JS, 'w'), ensure_ascii=False, separators=(',', ':'))
print('burvar', rgb.size, 'axis', round(ax, 1), 'R', round(R, 1))
