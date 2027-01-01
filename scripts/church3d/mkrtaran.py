"""Մայր Աթոռի Սուրբ Վարդան և Սուրբ Հովհաննես Մկրտիչ մատուռ-մկրտարանը՝ տիրոջ և Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Հիմքը OpenStreetMap-ի եզրագծից է, բարձրությունները հաշված են լուսանկարներից, մոտավոր են, հյուսիսային կողմը՝ ⚑։
Գմբեթի կենտրոնը (0,0) է. մուտքը հարավում է (x+), գլխավոր ծավալը քառակուսի է՝ անկյուններով դեպի հարավ, արևելք, հյուսիս, արևմուտք։"""
import math

from church_details import front, shape
from church_kit import Church, n
from lusavorich_parts import reach, spot
from mkrtaran_front import bell_arch, portico, wall

C8 = math.cos(math.pi / 8)
HALF, EAVE = 7.1, 6.2  # քառակուսու կես կողմը և ցածր քիվը
OCTA, LOW, HIGH = 5.3, 9.9, 11.6  # ութանիստի հեռավորությունը, պատի սկիզբը և քիվը


def diamond(d, gap=0.1):
    """Քառակուսի՝ անկյուններով դեպի կողմերը. ամեն անկյունը երկու մոտ կետ է, որ տանիքը միանա ութանիստին։"""
    far, points = (HALF + d) * math.sqrt(2), []
    for a in (0, 90, 180, 270):
        for s in (-1, 1):
            points.append(spot(a, far - gap, s * gap))
    return points


def metal_cross(c, z, size, at=(0, 0)):
    """Գագաթի մետաղյա խաչը՝ չորս կողմից նույնը, ետևում՝ սրածայր նեղ շրջանակ։"""
    w, k = size * 0.3, size * 0.15
    for a in (0, 90):
        here = spot(a, 0, 0, at)
        front(c, "cross", [(-0.055, -0.3), (0.055, -0.3), (0.055, size), (-0.055, size)], *here, z, a, 0.055, 0.055)
        front(c, "cross", [(-w, size * 0.62), (w, size * 0.62), (w, size * 0.7), (-w, size * 0.7)], *here, z, a, 0.07, 0.07)
        for s in (-1, 1):
            front(c, "cross", [(0, 0), (s * k, size * 0.22), (s * k, size * 0.5), (s * k * 0.72, size * 0.5), (s * k * 0.72, size * 0.26), (0, size * 0.1)], *here, z, a, 0.03, 0.03)


def dome(c):
    """Քառակուսու վրա բարձրացող տանիքը, ութանիստ պատը, վեղարը՝ ապակե խաչերով, և սյունազարդ լապտերը։"""
    base = diamond(0)
    c.prism("walls", base, 0, EAVE)
    ring = c.ring((OCTA - 0.1) / C8, 8)
    top = [ring[(i - 1) % 8] for i in range(8)]
    wide = diamond(0.25)
    c.solid["roof"].append(f"loft([({n(EAVE - 0.05)},{shape(wide)}),({n(EAVE + 0.25)},{shape(wide)}),({n(LOW + 0.1)},{shape(top)})])")
    c.drum("walls", OCTA / C8, 8, EAVE - 1.3, HIGH)
    c.drum("roof", (OCTA + 0.35) / C8, 8, HIGH - 0.03, HIGH + 0.27)
    c.frustum("roof", (OCTA + 0.33) / C8, 1.5 / C8, 8, HIGH + 0.25, 3.3)
    line = lambda t: HIGH + 0.25 + 3.3 * (OCTA + 0.33 - t) / (OCTA + 0.33 - 1.5)
    plate = lambda t, w: [(-w, line(t) - 0.15), (w, line(t) - 0.15), (w, line(t) + 0.05), (-w, line(t) + 0.05)]
    for a in (0, 90, 180, 270):
        reach(c, "glass", a, [(2.1, plate(2.1, 0.13)), (4.7, plate(4.7, 0.13))])
        reach(c, "glass", a, [(2.85, plate(2.85, 0.75)), (3.1, plate(3.1, 0.75))])
    c.drum("walls", 1.58 / C8, 8, 14.8, 15.75)
    c.columns(0, 0, 1.42, 8, 15.7, 18.2, 0.2, "trim", 22.5, 12)
    c.drum("walls", 1.55 / C8, 8, 18.1, 18.75)
    c.drum("roof", 1.72 / C8, 8, 18.72, 19.0)
    c.cone("roof", 1.71 / C8, 8, 18.98, 1.35)
    metal_cross(c, 20.25, 1.9)


def tower(c):
    """Հյուսիս-արևմտյան բարձր ծավալը՝ բրգաձև տանիքով և փոքր լապտերով։"""
    a, deep, half, eave = 225, 11.4, 2.95, 10.6
    plan = lambda d, t0=3.0: [spot(a, t, u) for t, u in ((t0 - d, -half - d), (deep + d, -half - d), (deep + d, half + d), (t0 - d, half + d))]
    c.prism("mixed_tower", plan(0), 0, eave)
    mid = deep - half
    tip = [spot(a, mid + t, u) for t, u in ((-0.9, -0.9), (0.9, -0.9), (0.9, 0.9), (-0.9, 0.9))]
    low = plan(0.25, mid - half)
    c.solid["roof"].append(f"loft([({n(eave - 0.05)},{shape(low)}),({n(eave + 0.22)},{shape(low)}),({n(eave + 2.1)},{shape(tip)})])")
    at = spot(a, mid)
    c.drum("mixed_tower", 1.0 / C8, 8, eave + 1.6, eave + 2.6, *at)
    c.columns(*at, 0.93, 8, eave + 2.55, 15.1, 0.13, "trim", 22.5, 10)
    for b in (0, 90, 180, 270):  # սյուների արանքի քարե սալերը
        front(c, "mixed_tower", [(-0.3, 0), (0.3, 0), (0.3, 15.1 - eave - 2.5), (-0.3, 15.1 - eave - 2.5)], *spot(b, 0.86, 0, at), eave + 2.55, b, 0.03, 0.12)
    c.drum("mixed_tower", 0.98 / C8, 8, 15.05, 15.5, *at)
    c.drum("roof", 1.12 / C8, 8, 15.48, 15.68, *at)
    c.cone("roof", 1.11 / C8, 8, 15.66, 0.95, *at)
    metal_cross(c, 16.55, 1.6, at)
    for u in (-1.6, 1.6):
        c.window(*spot(a, deep, u), 3.2, a, 0.42, 4.6, False, "mixed_tower", 0.5)
    for b, s in ((a + 90, 1), (a - 90, -1)):
        c.window(*spot(a, 9.4, s * half), 3.2, b, 0.42, 4.6, False, "mixed_tower", 0.5)


def mkrtaran():
    c = Church((0.68, 0.60, 0.58), (0.66, 0.585, 0.565), roof=(0.63, 0.55, 0.52), masonry="mixed", pane="glass")
    for part in ("basalt", "mixed_front", "mixed_tower", "wood_frame"):
        c.solid[part], c.cuts[part] = [], []
    c.colors.update(glass=(0.24, 0.32, 0.36), base=(0.52, 0.49, 0.47), basalt=(0.47, 0.42, 0.385), mixed_front=c.colors["walls"], mixed_tower=c.colors["walls"], cross=(0.48, 0.52, 0.51), wood=(0.36, 0.17, 0.09), wood_frame=(0.42, 0.40, 0.39))
    dome(c)
    tower(c)
    bell_arch(c, metal_cross)
    wall(c)
    portico(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Մայր Աթոռի մատուռ-մկրտարանի դրսի մոդելը. կանչում է churches.py-ը։
