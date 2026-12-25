"""Մաստարայի Սուրբ Հովհաննես՝ տիրոջ հատակագծից և լուսանկարներից (2026-12-25)։ Հիմքի չափերը հատակագծից են (մետր),
բարձրությունները՝ լուսանկարներից, մոտավոր։ Հյուսիսային կողմը լուսանկարներում չկա. ըստ հատակագծի՝ առանց բացվածքի (⚑)։"""
import math

from church_details import bell, eaves, front, grow, hood, khachkar_cross, shape
from church_kit import Church, n, rad

X, Y = 6.65, 6.95  # քառակուսի մարմնի կեսերը, գմբեթի կենտրոնը (0,0) է
LOW, TOP = 9.3, 9.85  # խորանների և անկյունների քիվը
EAST, WEST, SIDE = 10.66, 10.2, 9.23  # որքան է հասնում ամեն խորանը
DRUM, FACE = 6.35, 1.85  # թմբուկի նիստի հեռավորությունը և կես լայնությունը
BASE = "tuff_base"
HALLS = [(-X, 6.6), (X, 6.6), (X, 10.62), (-X, 10.62)]


def turned(points, a):
    ux, uy = math.cos(rad(a)), math.sin(rad(a))
    return [(p * ux - q * uy, p * uy + q * ux) for p, q in points]


def apse(c, a, wall, reach):
    """Բազմանիստ խորան՝ իր քիվով, հիմքով և ցածր տանիքով։"""
    line = [(wall - 0.6, -3.72), (wall, -3.72), (wall + (reach - wall) * 0.52, -3.1), (reach, -1.8), (reach, 1.8), (wall + (reach - wall) * 0.52, 3.1), (wall, 3.72), (wall - 0.6, 3.72)]
    points = turned(line, a)
    c.prism("walls", points, 0, LOW - 0.1)
    eaves(c, points, LOW, range(1, 6))
    plinth(c, points)
    top = turned([(6.2 + (p - 6.2) * 0.12, q * 0.3) for p, q in line], a)
    c.solid["roof"].append(f"loft([({n(LOW - 0.02)},{shape(grow(points, 0.3))}),({n(LOW + 0.1)},{shape(grow(points, 0.3))}),({n(LOW + 1.05)},{shape(top)})])")


def quad(x0, x1, y0, y1):
    x0, x1 = min(x0, x1), max(x0, x1)
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def plinth(c, points):
    for d, z0, z1 in ((0.55, 0, 0.32), (0.3, 0.3, 0.64)):
        c.prism(BASE, grow(points, d), z0, z1)


def body(c):
    square = [(-X, -Y), (X, -Y), (X, Y), (-X, Y)]
    c.prism("walls", square, 0, TOP - 0.1)
    eaves(c, square, TOP, range(4), gap=3.9)
    plinth(c, square)
    small = [(x * 0.8, y * 0.8) for x, y in square]
    c.solid["roof"].append(f"loft([({n(TOP - 0.02)},{shape(grow(square, 0.3))}),({n(TOP + 0.08)},{shape(grow(square, 0.3))}),({n(TOP + 0.75)},{shape(small)})])")
    for a, wall, reach in ((0, X, SIDE), (180, X, SIDE), (90, Y, EAST), (-90, Y, WEST)):
        apse(c, a, wall, reach)
    # արևելյան ցածր սենյակները՝ խորանի երկու կողմում
    c.prism("walls", HALLS, 0, 4.7)
    plinth(c, HALLS)
    for s in (-1, 1):
        room = lambda d, y: quad(s * 2.2, s * (X + d), 6.6, y)
        c.prism("trim", room(0.12, 10.74), 4.62, 4.8)
        c.solid["roof_moss"].append(f"loft([(4.79,{shape(room(0.1, 10.72))}),(4.86,{shape(room(0.1, 10.72))}),(5.55,{shape(room(-0.1, 6.98))})])")
        c.window(s * 4.9, 10.62, 2.9, 90, 0.22, 0.75, False)


def lit(c, x, y, z, a, w=0.46, h=1.4, brow="trim"):
    c.window(x, y, z, a, w, h, False)
    hood(c, x, y, z + h - w / 2, a, w + 0.5, 0.2, 0.22, 0.14, brow)


def arch(c, part, x, y, z, a, w, h, thick, out):
    """Կամարաձև շրջանակ. `w`, `h`՝ ներսի չափը։"""
    c.solid[part].append(f"({c._slot(x, y, z, a, w + 2 * thick, h + thick, 0.12, front=out)} | cut({c._slot(x, y, z - 1, a, w, h + 1, 0.6, front=1)}))")


def windows(c):
    lit(c, 5.05, -Y, 4.9, -90)
    lit(c, X, -4.75, 4.9, 0)
    lit(c, X, 5.25, 4.9, 0)
    lit(c, 5.0, Y, 5.75, 90, 0.7, 1.35)
    lit(c, SIDE, 0, 4.9, 0, h=1.6)
    # արևմտյան ճակատը՝ պատուհանը, վրան քանդակված կամարը արձանագրության քարով, վերևում՝ կույր կամարը
    lit(c, 0, -WEST, 4.6, -90, 0.48, 1.65, "carved")
    arch(c, "carved", 0, -WEST, 6.0, -90, 1.4, 1.95, 0.22, 0.17)
    front(c, "carved", [(-0.66, 0), (0.66, 0), (0.66, 0.55), (-0.66, 0.55)], 0, -WEST, 6.7, -90, 0.05)
    front(c, "carved", khachkar_cross(0.55), 0, -WEST, 7.27, -90, 0.08)
    c.cuts["walls"].append(c._slot(0, -WEST, 8.0, -90, 0.78, 0.62, 0.22))
    # արևելյան խորանի պատուհանը՝ բարձր կամարի տակ
    c.window(0, EAST, 3.6, 90, 0.46, 1.75, False)
    arch(c, "trim", 0, EAST, 5.0, 90, 1.1, 1.75, 0.16, 0.13)


def portal(c, a, reach, plaster):
    """Շքամուտք՝ զույգ սյուներով և լայն կամարով։"""
    spot = lambda out, side: turned([(reach + out, side)], a)[0]
    x, y = spot(0, 0)
    c.cuts["walls"].append(c._slot(x, y, 0.35, a, 1.75, 3.1, 0.4))
    c.cuts["walls"].append(c._slot(x, y, 0.35, a, 1.36, 2.15, 0.7, arch=False))
    c.cuts[BASE].append(c._slot(x, y, 0.35, a, 1.76, 2, 0.7, arch=False, front=1))
    front(c, "wood", [(-0.7, 0.33), (0.7, 0.33), (0.7, 2.55), (-0.7, 2.55)], *spot(-0.6, 0), 0, a, 0.05)
    for side in (-0.36, 0.36):  # փեղկերի շրջանակները
        for low, high in ((0.5, 1.05), (1.15, 2.35)):
            front(c, "panel", [(side - 0.24, low), (side + 0.24, low), (side + 0.24, high), (side - 0.24, high)], *spot(-0.55, 0), 0, a, 0.03)
    if plaster:
        front(c, "plaster", [(0.84 * math.cos(rad(k * 20)), 0.84 * math.sin(rad(k * 20))) for k in range(10)], *spot(-0.4, 0), 2.54, a, 0.03)
    arch(c, "trim", x, y, 2.5, a, 1.75, 0.95, 0.5, 0.36)
    arch(c, "carved", x, y, 2.5, a, 2.45, 1.3, 0.17, 0.44)
    for s in (-1, 1):
        for low, high, wide, part, out in ((0.0, 0.62, 0.62, BASE, 0.7), (2.32, 2.62, 0.6, "trim", 0.5), (0.6, 2.34, 0.5, "trim", 0.12)):
            front(c, part, [(s * 1.2 - wide / 2, low), (s * 1.2 + wide / 2, low), (s * 1.2 + wide / 2, high), (s * 1.2 - wide / 2, high)], x, y, 0, a, out)
        for side in (1.06, 1.36):
            cx, cy = spot(0.26, s * side)
            c.solid["trim"].append(f"cyl(0.115,1.76,segs=10,at=({n(cx)},{n(cy)},1.47))")


def dome(c):
    c.drum("walls", DRUM / math.cos(rad(22.5)), 8, 9, 11)
    c.frustum("walls", DRUM / math.cos(rad(22.5)), 6.5, 8, 10.98, 0.3)
    walls, crown = [], []
    for k in range(8):  # նիստերի արանքում՝ ուղղահայաց խորշեր
        ends = turned([(DRUM, -FACE), (DRUM, FACE)], 45 * k)
        crown += ends
        walls += ends + turned([(6.12, 0)], 45 * k + 22.5)
    c.prism("walls", walls, 10.9, 15.1)
    eaves(c, crown, 15.2, range(16))
    for k in range(8):
        x, y = turned([(DRUM, 0)], 45 * k)[0]
        lit(c, x, y, 10.75, 45 * k, 0.5, 1.6)
    c.prism("roof_ring", grow(crown, 0.12), 15.18, 15.5)
    c.solid["roof_moss"].append(f"loft([(15.48,{shape(grow(crown, -0.1))}),(16.75,{shape([(x * 0.62, y * 0.62) for x, y in crown])}),(18.1,{shape([(x * 0.07, y * 0.07) for x, y in crown])})])")
    c.cone("roof_ring", 0.75, 16, 17.98, 0.55)
    c.cross(0, 0, 18.6, 1.15)


def belfry(c):
    """Երկաթե փոքր զանգակատունը արևմտյան խորանի տանիքին։"""
    y, half = -8.35, 0.78
    for sx in (-1, 1):
        for sy in (-1, 1):
            c.box("iron", sx * half, y + sy * half, 0.11, 0.11, 9.3, 12.05)
    for z in (9.95, 12.0):
        for s in (-1, 1):
            c.box("iron", s * half, y, 0.07, 2 * half, z, z + 0.08)
            c.box("iron", 0, y + s * half, 2 * half, 0.07, z, z + 0.08)
    c.box("iron", 0, y, 2 * half, 0.09, 11.9, 12.02)
    c.cone("tin", 1.55, 4, 12.05, 0.62, 0, y, 45, 0.12)
    c.box("tin", 0, y, 2.2, 2.2, 11.99, 12.07)
    bell(c, 0, y, 11.08, 0.62)
    c.cross(0, y, 12.75, 0.55)


def mastara():
    c = Church((0.68, 0.54, 0.47), (0.50, 0.40, 0.36), roof=(0.55, 0.50, 0.46), masonry="tuff", pane="glass")
    extra = {BASE: (0.59, 0.46, 0.40), "carved": (0.56, 0.48, 0.42), "eave": (0.20, 0.14, 0.12), "plaster": (0.80, 0.74, 0.64), "panel": (0.42, 0.22, 0.10),
             "iron": (0.33, 0.18, 0.14), "tin": (0.42, 0.48, 0.50), "bell": (0.30, 0.27, 0.22), "roof_moss": (0.56, 0.52, 0.41), "roof_ring": (0.50, 0.37, 0.32)}
    c.colors.update(extra, wood=(0.62, 0.34, 0.14), cross=(0.62, 0.61, 0.58))
    for part in extra:
        c.solid[part], c.cuts[part] = [], []
    body(c)
    windows(c)
    portal(c, -90, WEST, False)
    portal(c, 0, SIDE, True)
    for i, d in enumerate((1.5, 1.1, 0.75)):  # արևմտյան մուտքի աստիճանները
        c.box(BASE, 0, -WEST - d / 2 + 0.2, 3.9 - i * 0.35, d + 0.4, 0, 0.12 * (i + 1) - 0.02)
    dome(c)
    belfry(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Մաստարայի Սուրբ Հովհաննեսի դրսի մոդելը. կանչում է churches.py-ը։
