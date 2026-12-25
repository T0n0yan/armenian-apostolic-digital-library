"""Ծիծեռնավանք՝ «Եռաստիճան տանիքով բազիլիկ» տեսակի օրինակը (2026-12-25)։ Համամասնությունները հաշված են տիրոջ լուսանկարների
հեռանկարից, լայնությունը (12 մ) ենթադրված է, ուրեմն մետրերը մոտավոր են։ Հարավային կողմի ներքևը՝ ⚑ (նկարում փակ է պարսպով)։"""
import math

from church_details import along, front, grow, order, pitched, spread
from church_kit import Church, rad

X, NAVE, WEST, EAST = 6.0, 3.0, -14.2, 14.2  # արտաքին պատերը, միջին նավի կես լայնությունը
B = 0.9  # պատի ներքևը՝ հիմքի վրա
LOW, SIDE, HIGH, TOP = B + 7.55, B + 8.85, B + 10.0, B + 11.6  # կողային քիվը, կողային տանիքի վերևը, միջին քիվը, կատարը
DARK = B + 3.5  # մինչև այստեղ պատը մուգ քարով է
HALL = [(-X, WEST), (X, WEST), (X, EAST), (-X, EAST)]


def body(c):
    along(c, "walls", [(-X, 0), (X, 0), (X, LOW), (NAVE, SIDE), (NAVE, HIGH - 0.5), (-NAVE, HIGH - 0.5), (-NAVE, SIDE), (-X, LOW)], WEST, EAST)
    pitched(c, NAVE, HIGH, TOP - HIGH, WEST, EAST, over=0.42, out=0.32, roof="tile")
    along(c, "tile_top", [(-0.16, TOP + 0.1), (0.16, TOP + 0.1), (0.1, TOP + 0.34), (-0.1, TOP + 0.34)], WEST - 0.3, EAST + 0.3)
    drop = (SIDE - LOW) / (X - NAVE) * 0.42
    for s in (-1, 1):  # կողային նավերի ցածր, միաթեք տանիքները
        along(c, "tile", order([(s * (NAVE - 0.05), SIDE), (s * (X + 0.42), LOW - drop), (s * (X + 0.42), LOW - drop + 0.22), (s * (NAVE - 0.05), SIDE + 0.24)]), WEST - 0.32, EAST + 0.32)
    c.prism("mixed_low", grow(HALL, 0.015), B - 0.1, DARK)
    c.prism("basalt_base", grow(HALL, 0.14), 0, B)
    for i in range(3):  # աստիճանները՝ երկու երկար կողմերին
        c.box("basalt_base", 0, 0, 2 * X + 2.3 - 0.7 * i, EAST - WEST + 0.4, 0, 0.3 * (i + 1) - 0.02)


def cornice(c, x, y, a, start, end):
    """Ատամնավոր քիվ՝ պատին նայողի ձախից աջ, `start`-ից `end` (հորիզոնական կամ թեք, ինչպես տանիքը)։"""
    (u0, z0), (u1, z1) = start, end
    k = (z1 - z0) / (u1 - u0)
    strip = lambda a0, a1, low, high: [(a0, z0 + k * (a0 - u0) + low), (a1, z0 + k * (a1 - u0) + low), (a1, z0 + k * (a1 - u0) + high), (a0, z0 + k * (a0 - u0) + high)]
    for part, low, high, out in (("trim", -0.15, 0.03, 0.27), ("eave", -0.4, -0.13, 0.05), ("trim", -0.47, -0.38, 0.09)):
        front(c, part, strip(u0, u1, low, high), x, y, 0, a, out)
    for at in spread(u0 + 0.12, u1 - 0.12, 0.48):
        front(c, "trim", strip(at - 0.1, at + 0.1, -0.41, -0.12), x, y, 0, a, 0.22)


def opening(c, x, y, z, a, w, h, arched=True):
    """Պատուհան՝ պատի բոլոր շերտերի միջով։"""
    c.window(x, y, z, a, w, h, False)
    c.cuts["walls_new"].append(c._slot(x, y, z, a, w, h, 0.3))
    if not arched:  # ուղղանկյուն՝ կամարի անկյուններն էլ ենք բացում
        for part in ("walls", "walls_new"):
            c.cuts[part].append(c._slot(x, y, z, a, w, h, 0.45, arch=False))
        c.solid["dark"].append(c._slot(x, y, z - 0.02, a, w + 0.04, h + 0.04, 0.6, arch=False, front=-0.37))


def door(c, x, y, a, wide, high):
    """Ուղղանկյուն մուտք՝ մեծ բարավորով և երկու քարե բռնակով վերևում։"""
    ux, uy, h = math.cos(rad(a)), math.sin(rad(a)), wide / 2
    c.cuts["mixed_low"].append(c._slot(x, y, B, a, wide, high, 0.8, arch=False))
    c.cuts["walls"].append(c._slot(x, y, B - 0.05, a, wide + 0.1, high + 0.1, 0.85, arch=False))  # լայն, որ երևա միայն մուգ շերտը
    front(c, "wood", [(-h - 0.05, B - 0.05), (h + 0.05, B - 0.05), (h + 0.05, B + high + 0.05), (-h - 0.05, B + high + 0.05)], x - 0.68 * ux, y - 0.68 * uy, 0, a, 0.05)
    front(c, "carved", [(-h - 0.4, B + high), (h + 0.4, B + high), (h + 0.4, B + high + 0.5), (-h - 0.4, B + high + 0.5)], x, y, 0, a, 0.05)
    for s in (-1, 1):
        front(c, "carved", [(s * (h + 0.2) - 0.14, B + high - 0.42), (s * (h + 0.2) + 0.14, B + high - 0.42), (s * (h + 0.2) + 0.14, B + high + 0.02), (s * (h + 0.2) - 0.14, B + high + 0.02)], x, y, 0, a, 0.24)


def pair(c, y, a, z, w, h, gap):
    """Զույգ պատուհան միջին նավի ճակատին, արանքում՝ սյունիկ։"""
    for s in (-1, 1):
        opening(c, s * gap / 2, y, z, a, w, h)
    c.columns(0, y + (0.02 if a > 0 else -0.02), 0, 1, z, z + h - w / 2, 0.07, "carved")


def ends(c):
    """Արևելյան և արևմտյան ճակատները՝ քիվերը, պատուհանները, վերանորոգված բաց քարերը (նայողի ձախ և աջ)։"""
    for y, a in ((WEST, -90), (EAST, 90)):
        cornice(c, 0, y, a, (-X, LOW), (-NAVE, SIDE))
        cornice(c, 0, y, a, (NAVE, SIDE), (X, LOW))
        cornice(c, 0, y, a, (-NAVE, HIGH), (0, TOP))
        cornice(c, 0, y, a, (0, TOP), (NAVE, HIGH))
    new = lambda y, a, pts: front(c, "walls_new", [(u, B + z) for u, z in pts], 0, y, 0, a, 0.012)
    new(WEST, -90, [(-X, 5.9), (-4.9, 5.9), (-4.9, 6.6), (-4.4, 6.6), (-4.4, 7.2), (-3.5, 7.2), (-3.5, 7.8), (-2.6, 7.8), (-2.6, 9.3), (-1.8, 9.3), (-1.8, 9.9), (-1, 9.9), (-1, 10.6), (1, 10.6), (1, 9.9), (2.2, 9.9), (2.2, 9.3), (2.95, 9.3), (2.95, 10), (0, 11.55), (-2.95, 10), (-2.95, 8.85), (-X, 7.5)])
    new(WEST, -90, [(3, 7.9), (4.5, 7.9), (4.5, 7.3), (5.1, 7.3), (5.1, 6.7), (X, 6.7), (X, 7.5), (3, 8.8)])
    pair(c, WEST, -90, B + 8.47, 0.34, 2.26, 0.66)
    new(EAST, 90, [(3, 7.8), (4.3, 7.8), (4.3, 6.6), (5, 6.6), (5, 6), (X, 6), (X, 7.5), (3, 8.8)])
    new(EAST, 90, [(-X, 7), (-4.4, 7), (-4.4, 7.5), (-3, 7.5), (-3, 8.8), (-X, 7.5)])
    new(EAST, 90, [(1.4, 10), (2.95, 9.1), (2.95, 10), (0, 11.55), (-2.95, 10), (-2, 10), (-1.2, 10.4), (0.6, 10.7)])
    pair(c, EAST, 90, B + 7.55, 0.42, 1.65, 0.68)
    opening(c, 0, EAST, B + 10.05, 90, 0.55, 0.5)
    front(c, "carved", [(-3.6, B + 7.2), (3.6, B + 7.2), (3.6, B + 7.36), (-3.6, B + 7.36)], 0, EAST, 0, 90, 0.09)
    for s in (-1, 1):
        opening(c, s * 3.93, WEST, B + 6.72, -90, 0.46, 1.35)
        opening(c, s * 3.78, EAST, B + 6.9, 90, 0.42, 0.85, False)
        opening(c, s * 3.6, EAST, B + 3.62, 90, 0.34, 1.15)


def sides(c):
    """Երկար կողմերը՝ չորսական պատուհան, հյուսիսից մեկ, հարավից երկու մուտք, վերևում՝ բաց քարեր։"""
    for a, s in ((0, 1), (180, -1)):
        flip = lambda y: s * y  # պատին նայողի աջը՝ հարավից արևելքն է, հյուսիսից՝ արևմուտքը
        cornice(c, s * X, 0, a, (WEST, LOW), (EAST, LOW))
        cornice(c, s * NAVE, 0, a, (WEST, HIGH), (EAST, HIGH))
        front(c, "walls_new", [(WEST, SIDE), (EAST, SIDE), (EAST, HIGH - 0.4), (WEST, HIGH - 0.4)], s * NAVE, 0, 0, a, 0.012)
        steps = [(WEST, 6.6), (-8, 6.6), (-8, 6.1), (-4.5, 6.1), (-4.5, 6.7), (1.5, 6.7), (1.5, 6.2), (6.5, 6.2), (6.5, 5.6), (11, 5.6), (11, 5), (EAST, 5)]
        front(c, "walls_new", [(flip(y), B + z) for y, z in steps] + [(flip(EAST), LOW - 0.4), (flip(WEST), LOW - 0.4)], s * X, 0, 0, a, 0.012)
        for y in (6.0, 0.9, -4.0, -9.3):
            opening(c, s * X, y, B + 5.15, a, 0.36, 1.75)
        for y in (5.5, -3.0, -10.5):
            opening(c, s * NAVE, y, SIDE + 0.3, a, 0.2, 0.42)
    door(c, -X, -3.7, 180, 1.5, 2.55)
    door(c, X, -3.6, 0, 1.4, 2.5)
    door(c, X, -11.5, 0, 1.4, 2.5)


def turret(c, y):
    """Փոքր վեցանիստ զանգակատունը կատարի վրա՝ արևելյան ծայրին մոտ։"""
    c.drum("turret", 0.66, 6, TOP - 0.5, TOP + 0.36, 0, y)
    c.drum("turret", 0.55, 6, TOP + 0.3, TOP + 1.42, 0, y)
    for a in (0, 60, 120):
        r = 0.48
        c.cuts["turret"].append(c._slot(r * math.cos(rad(a)), y + r * math.sin(rad(a)), TOP + 0.4, a, 0.29, 0.86, 1.3))
    c.drum("turret_cap", 0.68, 6, TOP + 1.38, TOP + 1.52, 0, y)
    c.frustum("turret_cap", 0.66, 0.42, 6, TOP + 1.5, 0.5, 0, y)
    c.frustum("turret_cap", 0.42, 0.07, 6, TOP + 1.98, 0.62, 0, y)
    c.box("eave", 0, y, 0.05, 0.05, TOP + 2.5, TOP + 3.15)
    c.box("eave", 0, y, 0.36, 0.05, TOP + 2.88, TOP + 2.93)


def tsitsernavank():
    c = Church((0.66, 0.57, 0.45), (0.76, 0.71, 0.63), masonry="patch")
    extra = {"walls_new": (0.80, 0.76, 0.69), "mixed_low": (0.46, 0.415, 0.365), "basalt_base": (0.50, 0.46, 0.41), "carved": (0.55, 0.48, 0.40), "eave": (0.33, 0.29, 0.25),
             "tile": (0.72, 0.41, 0.31), "tile_top": (0.62, 0.35, 0.26), "turret": (0.58, 0.44, 0.34), "turret_cap": (0.55, 0.49, 0.41)}
    c.colors.update(extra, wood=(0.32, 0.19, 0.12))
    for part in extra:
        c.solid[part], c.cuts[part] = [], []
    body(c)
    ends(c)
    sides(c)
    turret(c, EAST - 4.7)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Ծիծեռնավանքի դրսի մոդելը. կանչում է churches.py-ը։
