"""Տեղերի վանք՝ Սուրբ Աստվածածին եկեղեցին և գավիթը։ Հիմքի չափերը՝ Ա. Հակոբյանի չափագրությունից (2013, «Վարձք» N 10, էջ 9),
բարձրությունները՝ հաշված տիրոջ լուսանկարներից (2026-12-27), տանիքներն ու արևելյան կողմը՝ վիդեոյից։ Հյուսիսային կողմը վիդեոյում
ստվերում է. պատուհանների տեղերը հատակագծից են, բարձրությունները՝ հարավային կողմի նման։"""
import math

from church_details import along, front, hood, lean, order, pitched, rib, shape
from church_kit import Church, n, p3, rad
from tegher_front import facade, khachkar

X, WEST, EAST = 5.28, -7.12, 6.74  # եկեղեցու կեսը և ծայրերը, մեծ գմբեթի կենտրոնը (0,0) է
ARM = 3.4  # խաչի թևերի կես լայնությունը
HALL, HW, HE, MID = 8.23, -20.66, -6.08, -13.05  # գավիթը և նրա վեղարի կենտրոնը
LOW, GABLE, WING = 5.1, 7.4, 3.3  # գավթի ցածր քիվը, ճակտոնի քիվը և կես լայնությունը
SIDES = ((1, 0), (-1, 180))


def church(c):
    along(c, "walls", [(-X, 0), (X, 0), (X, 5.5), (ARM, 6.4), (-ARM, 6.4), (-X, 5.5)], WEST, EAST)
    c.box("walls", 0, (WEST + EAST) / 2, 2 * ARM, EAST - WEST, 0, 7.8)
    c.box("walls", 0, 0, 2 * X, 2 * ARM, 0, 7.8)
    pitched(c, ARM, 7.8, 2.75, WEST, EAST, over=0.25, out=0.25, edge="trim", ribs=0.8)
    pitched(c, ARM, 7.8, 2.75, -X, X, "x", over=0.25, out=0.25, edge="trim", ribs=0.8)
    for s in (-1, 1):
        for y0, y1 in ((WEST + 0.1, -ARM), (ARM, EAST + 0.25)):
            lean(c, (s * (ARM - 0.1), 6.5), (s * (X + 0.32), 5.5), y0, y1, 0.8)
            c.box("trim", s * (X + 0.08), (y0 + y1) / 2, 0.3, y1 - y0 - 0.1, 5.22, 5.5)
        slope = [(s * ARM, 6.12), (s * (X + 0.3), 5.22), (s * (X + 0.3), 5.5), (s * ARM, 6.46)]
        along(c, "trim", order(slope), EAST - 0.1, EAST + 0.16)
    for d, z in ((0.32, 0.22), (0.16, 0.44)):
        c.prism("base", [(-X - d, WEST), (X + d, WEST), (X + d, EAST + d), (-X - d, EAST + d)], 0, z)


def lit(c, x, y, z, a, w, h, brow=True):
    """Նեղ պատուհան՝ քարե «հոնքով» կամ առանց։"""
    c.window(x, y, z, a, w, h, False)
    if brow:
        hood(c, x, y, z + h - w / 2, a, w + 0.16, 0.3, 0.15, 0.12)


def recess(c, x, y, a, h, w=0.8):
    """Եռանկյուն խորշը՝ վերևում կամարաձև։"""
    c.niche(x, y, a, w, h, 0.62, 0.44)


def openings(c):
    for s, a in SIDES:
        for y in (-2.3, 2.3):
            recess(c, s * X, y, a, 4.65)
        lit(c, s * X, 0, 5.3, a, 0.24, 1.9)
        lit(c, s * X, -4.35, 2.4, a, 0.18, 0.8)
        lit(c, s * HALL, -17.8, 2.75, a, 0.2, 1.1)
        lit(c, s * HALL, MID, 2.8, a, 0.26, 1.65)
        c.window(s * HALL, MID + 0.1, 7.7, a, 0.18, 0.4, False)
        lit(c, s * 3.9, EAST, 3.5, 90, 0.16, 0.7)
        lit(c, s * 6.25, HE, 2.9, 90, 0.16, 0.8)
    for x in (-2.35, 2.35):
        recess(c, x, EAST, 90, 5.3)
        front(c, "trim", [(x + p, z) for p, z in ((-0.62, 5.0), (-0.42, 5.0), (-0.42, 5.5), (0, 5.86), (0.42, 5.5), (0.42, 5.0), (0.62, 5.0), (0.62, 5.6), (0, 6.1), (-0.62, 5.6))], 0, EAST, 0, 90, 0.1)
    c.box("trim", 0, EAST + 0.03, 3.5, 0.16, 5.4, 5.6)
    lit(c, 0, EAST, 3.6, 90, 0.24, 1.5)
    front(c, "khach_red", [(-0.33, 0), (0.33, 0), (0.33, 0.62), (-0.33, 0.62)], 0, EAST, 2.3, 90, 0.04)


def hall(c):
    """Գավիթը. կենտրոնական ճակտոնը հարավում և հյուսիսում, կողքերին՝ մի աստիճան ցածր թեք տանիքներ։"""
    a, b = MID - WING, MID + WING
    along(c, "walls", [(HW, 0), (HE, 0), (HE, LOW), (b, 6.9), (a, 6.9), (HW, LOW)], -HALL, HALL, "x")
    pitched(c, WING, GABLE, 1.55, -HALL, HALL, "x", MID, over=0.25, out=0.26, edge="trim", ribs=0.85)
    for y0, z0, y1, z1, spans in ((b - 0.1, 6.95, HE + 0.3, LOW, ((-HALL - 0.26, HALL + 0.26),)), (a + 0.1, 6.95, HW, LOW, ((-HALL - 0.28, -HALL + 0.1), (-4.35, 0.03 - WING), (WING - 0.03, 4.35), (HALL - 0.1, HALL + 0.28)))):
        for x0, x1 in spans:
            along(c, "roof", order([(y0, z0), (y1, z1), (y1, z1 + 0.22), (y0, z0 + 0.22)]), x0, x1, "x")
            for k in range(round((x1 - x0) / 0.9) + 1 if x1 - x0 > 9 else 0):
                x = x0 + 0.1 + k * (x1 - x0 - 0.2) / round((x1 - x0) / 0.9)
                along(c, "rib", order([(y0, z0 + 0.18), (y1, z1 + 0.18), (y1, z1 + 0.32), (y0, z0 + 0.32)]), x - 0.08, x + 0.08, "x")
        for s in (-1, 1):  # քիվը ճակատին՝ տանիքի եզրի տակ
            along(c, "trim", order([(y0, z0 - 0.26), (y1, z1 - 0.26), (y1, z1 + 0.02), (y0, z0 + 0.02)]), *sorted((s * (HALL - 0.1), s * (HALL + 0.16))), "x")
    c.box("trim", 0, HE + 0.08, 2 * HALL + 0.2, 0.3, LOW - 0.26, LOW + 0.02)
    # արևմտյան ճակտոնը աշտարակների արանքում և արևելյան թևը՝ դեպի եկեղեցին
    c.box("walls", 0, (HW + MID) / 2, 2 * WING - 0.05, MID - HW, 0, GABLE)
    pitched(c, WING - 0.03, GABLE - 0.02, 1.53, HW, HE - 0.8, over=0.15, out=0.26, edge="trim", ribs=0.85)
    c.prism("base", [(-HALL - 0.18, HW - 0.18), (HALL + 0.18, HW - 0.18), (HALL + 0.18, HE + 0.18), (-HALL - 0.18, HE + 0.18)], 0, 0.24)
    c.box("base", 0, HW - 0.55, 2.6, 1.0, 0, 0.14)


def lantern(c):
    """Գավթի տասներկուանիստ վեղարը և վրայի վեցսյուն լապտերը։"""
    r = WING / math.cos(rad(15)) - 0.05
    c.drum("walls", r - 0.15, 12, 7, 9.5, 0, MID)
    c.drum("trim", r + 0.05, 12, 9.34, 9.56, 0, MID)
    c.frustum("roof", r + 0.22, 0.95, 12, 9.54, 1.55, 0, MID)
    for k in range(12):
        rib(c, 30 * k + 15, r + 0.22, 0, 0.72, 9.55, 2.1, 0, MID, 0.12)
    c.drum("trim", 1.0, 6, 11.0, 11.24, 0, MID)
    c.columns(0, MID, 0.68, 6, 11.2, 12.2, 0.11, "trim", 30, 6)
    c.columns(0, MID, 0.68, 6, 12.0, 12.2, 0.17, "trim", 30, 6)
    c.drum("walls", 0.86, 6, 12.18, 12.86, 0, MID)
    for k in range(6):
        a, flat = 60 * k, 0.86 * math.cos(rad(30))
        c.cuts["walls"].append(c._slot(flat * math.cos(rad(a)), MID + flat * math.sin(rad(a)), 11.9, a, 0.56, 0.66, 0.9))
    c.cone("roof", 1.02, 6, 12.84, 1.5, 0, MID)
    cross(c, 0, MID, 14.4, 0.68)


def cross(c, x, y, z, size):
    """Երկաթե խաչ՝ գնդիկի վրա, ծայրերին՝ երեքական կլոր ծաղիկ։"""
    c.cross(x, y, z, size, 8)
    r, mid = size * 0.062, z + size * 0.615
    tips = [(sx * size * k, dz) for sx in (-1, 1) for k, dz in ((0.31, r), (0.31, -r), (0.37, 0))] + [(-r, size * 0.36), (r, size * 0.36), (0, size * 0.42)]
    c.solid["cross"].append(f"sphere({n(r)},segs=5,rings=3,at=[{','.join(p3(x + dx, y, mid + dz) for dx, dz in tips)}])")


def cap(c, x, y, r, z, high, ribs):
    """Թմբուկի քիվը և կլոր վեղարը՝ քարե կողերով. ամեն երկրորդ կողը մինչև գագաթ չի հասնում։"""
    c.drum("trim", r + 0.08, 24, z - 0.34, z - 0.16, x, y)
    c.drum("trim", r + 0.17, 24, z - 0.18, z + 0.02, x, y)
    c.cone("roof", r + 0.3, 32, z, high, x, y)
    for k in range(ribs):
        rib(c, 360 * k / ribs, r + 0.32, 0, 0.62 if k % 2 else 0.94, z + 0.02, high, x, y, 0.13)


def tent(c, x, y, sx, sy, half, z, high):
    """Թմբուկի անկյունի փոքրիկ քարե վրանը։"""
    c.box("walls", x, y, 2 * half, 2 * half, z - 1.2, z)
    square = lambda k, d: shape(order([(x + sx * d + px * k, y + sy * d + py * k) for px, py in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
    c.solid["roof"].append(f"loft([({n(z - 0.02)},{square(half + 0.14, 0)}),({n(z + 0.12)},{square(half + 0.14, 0)}),({n(z + high)},{square(0.06, -half * 0.6)})])")


def dome(c):
    c.box("walls", 0, 0, 6.3, 6.3, 7, 9.6)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tent(c, sx * 2.45, sy * 2.45, sx, sy, 0.95, 9.7, 1.75)
    r = 3.33
    c.drum("walls", r + 0.05, 32, 9, 11.1)
    c.drum("mortar", r + 0.14, 32, 11.02, 11.2)
    c.drum("walls", r, 32, 11.1, 15.7)
    for a in (0, 90, 180, -90):
        x, y = (r - 0.02) * math.cos(rad(a)), (r - 0.02) * math.sin(rad(a))
        lit(c, x, y, 11.6, a, 0.24, 1.7)
    khachkar(c, r * math.cos(rad(-58)), r * math.sin(rad(-58)), 13.5, -58, 0.62, "khach_red")
    cap(c, 0, 0, r, 15.72, 5.6, 26)
    cross(c, 0, 0, 21.35, 1.3)


def tower(c, s):
    """Երկհարկ մատուռը գավթի անկյունում՝ չորս ճակտոնով և կլոր թմբուկով։"""
    x, y, hx, hy, r = s * 6.27, -18.38, 1.96, 2.28, 1.51
    c.box("walls", x, y, 2 * hx, 2 * hy, LOW - 0.1, 9.25)
    c.box("trim", x - s * 0.02, HW - 0.02, 2 * hx + 0.3, 0.36, LOW - 0.14, LOW + 0.1)
    for sx in (-1, 1):  # ցածր անկյունները՝ իրենց քիվով
        for sy in (-1, 1):
            cx, cy = x + sx * (hx - 0.42), y + sy * (hy - 0.42)
            c.box("trim", cx + sx * 0.03, cy + sy * 0.03, 1.06, 1.06, 9.05, 9.3)
            edge = lambda out, z: shape(order([(cx - sx * 0.6, cy - sy * 0.6), (cx + sx * out, cy - sy * 0.6), (cx + sx * out, cy + sy * out), (cx - sx * 0.6, cy + sy * out)]))
            c.solid["roof"].append(f"loft([(9.28,{edge(0.66, 0)}),(9.4,{edge(0.66, 0)}),(9.78,{edge(0.05, 0)})])")
            tent(c, x + sx * 1.02, y + sy * 1.02, sx, sy, 0.42, 10.75, 0.55)
    for axis, mid, half, a0, a1 in (("y", x, 1.4, y - hy, y + hy), ("x", y, 1.62, x - hx, x + hx)):
        pitched(c, half, 10.0, 1.2, a0, a1, axis, mid, over=0.16, out=0.16, thick=0.18, edge="trim")
    c.drum("walls", r, 24, 9, 14.1, x, y)
    for a in (0, 90, 180, -90):
        lit(c, x + (r - 0.02) * math.cos(rad(a)), y + (r - 0.02) * math.sin(rad(a)), 12.2, a, 0.15, 0.5, a == -90)
    lit(c, x, HW, 7.75, -90, 0.17, 0.6)
    lit(c, s * HALL, y, 7.75, 0 if s > 0 else 180, 0.17, 0.6)
    lit(c, x, y + hy, 8.0, 90, 0.17, 0.6)
    cap(c, x, y, r, 14.12, 2.6, 16)
    cross(c, x, y, 16.72, 0.88)


def tegher():
    c = Church((0.375, 0.40, 0.44), (0.335, 0.36, 0.395), roof=(0.36, 0.385, 0.43), masonry="black", pane="glass")
    extra = {"rib": (0.28, 0.295, 0.33), "khach": (0.34, 0.36, 0.39), "khach_red": (0.365, 0.328, 0.345), "mortar": (0.43, 0.44, 0.45), "knot": (0.36, 0.385, 0.43)}
    c.colors.update(extra, base=(0.35, 0.375, 0.41), cross=(0.17, 0.165, 0.165), glass=(0.13, 0.15, 0.18), wood=(0.38, 0.36, 0.345))
    for part in extra:
        c.solid[part], c.cuts[part] = [], []
    for build in (church, openings, hall, lantern, dome):
        build(c)
    for s in (-1, 1):
        tower(c, s)
    facade(c, HW)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Տեղերի վանքի դրսի մոդելը (արևմտյան ճակատը՝ tegher_front.py). կանչում է churches.py-ը։
