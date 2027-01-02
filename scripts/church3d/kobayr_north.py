"""Քոբայրի Կաթողիկեի հյուսիսի կողմը՝ մատուռ-ավանդատունը և փլված գավիթը (մեծ կամար, քանդակազարդ դուռ, մնացած սյուներ)։"""
import math

from akhtala import rich
from church_details import band, front, pitched
from church_kit import n, rad
from ornaments import bar, box2, frame, loop, circle
from vank import spot
from weave import arch_path, shaft, weave

WALL, N = "mixed_yard", -4.3


def sacristy(c):
    """Մատուռ-ավանդատունը՝ երկթեք տանիքով, արևմուտքից՝ հյուսկեն շրջանակով դուռ։"""
    x, half, y0, y1, eave = -7.1, 2.85, 0.35, 8.4, 5.4
    c.box(WALL, x, (y0 + y1) / 2, 2 * half, y1 - y0, -0.9, eave)
    pitched(c, half, eave, 2.5, y0, y1, "y", x, 0.26, 0.24, 0.2, "trim", WALL, roof="roof_red", ribs=0.72)
    for k, z0, z1 in ((0.34, -0.9, -0.1), (0.2, -0.12, 0.2), (0.1, 0.18, 0.42)):
        c.box("base", x - k / 2, (y0 + y1) / 2 + k / 2, 2 * half + k, y1 - y0 + k, z0, z1)
    north, east = (x - half, (y0 + y1) / 2), (x, y1)
    rich(c, north, 180, 0, 2.2, 0.34, 1.4, WALL)
    rich(c, east, 90, 0, 2.6, 0.34, 1.4, WALL)
    weave(c, "relief", [(-3.9, eave - 0.3), (3.9, eave - 0.3)], 0.26, 0.26, (*north, 0), 180, 0.1, 0.03)
    loop(c, "trim", circle(0.3, 0, 6.3, 12), circle(0.16, 0, 6.3, 12), (*east, 0), 90, 0.1)
    door(c, (-6.9, y0), -90)


def door(c, at, a):
    """Ավանդատան դուռը՝ լայն հյուսկեն եզրով և հանգուցավոր սյունիկներով։"""
    here = (*at, 0)
    c.cuts[WALL].append(c._slot(*at, 0.25, a, 1.0, 1.95, 0.5, False))
    c.solid["wood"].append(c._slot(*at, 0.23, a, 1.04, 1.99, 0.6, False, front=-0.3))
    for s in (-1, 1):
        weave(c, "relief", [(s * 0.72, 0.3), (s * 0.72, 2.3)], 0.32, 0.22, here, a, 0.1, 0.03)
        for u in (1.08, 1.26):
            shaft(c, at, a, s * u, 0.2, 2.75, 0.085, cap=0.24)
        for z in (0.75, 2.2):
            bar(c, "trim", s * 1.17 - 0.2, z, s * 1.17 + 0.2, z + 0.12, here, a, 0.14)
    weave(c, "relief", [(-0.88, 2.4), (0.88, 2.4)], 0.3, 0.22, here, a, 0.1, 0.03)
    frame(c, "trim", box2(-0.95, 0.2, 0.95, 2.66), 0.07, here, a, 0.14)
    for z in (2.76, 2.94):
        bar(c, "trim", -1.4, z, 1.4, z + 0.15, here, a, 0.24)


def gavit(c):
    """Գավիթը փլված է. պատին մնացել են մեծ կամարը, թաղի կտորը և եկեղեցու հարուստ դուռը, առջևում՝ սյուների բները։"""
    at, a = (N, -3.3), 180
    here = (*at, 0)
    c.box("base", -8.4, -4.3, 8.4, 9.4, -0.9, 0.04)
    for w, thick, out in ((7.0, 0.3, 0.3), (7.6, 0.34, 0.55)):  # պատի մեծ կամարը
        band(c, "trim", *at, 1.9, a, w, thick, out, 21)
    for s in (-1, 1):
        for u in (3.55, 3.85):
            shaft(c, at, a, s * u, 0.1, 1.9, 0.16, cap=0.28)
        bar(c, "trim", s * 3.75 - 0.5, 1.75, s * 3.75 + 0.5, 2.0, here, a, 0.5)
    portal(c, at, a)
    # թաղի մնացորդը՝ կամարից վերև և ավանդատան անկյունում
    for k in range(9):
        u = -4.1 + k
        low = 1.95 + math.sqrt(max(0.2, 4.2 ** 2 - min(abs(u), 4.1) ** 2))
        high = 6.4 + 0.35 * math.sin(k * 2.1)
        x, y = spot(at, a, u)
        deep = (0.9, 0.55, 0.5, 0.45, 0.55, 0.5, 0.8, 1.5, 2.2)[k]
        c.solid["patch_core"].append(f"(box({n(deep)},1.06,{n(high - low)}) | rot(0,0,{n(3 * math.sin(k * 1.7))}) | move({n(x - deep / 2 + 0.05)},{n(y)},{n((high + low) / 2)}))")
    for k in range(4):  # ավանդատան պատին կպած թաղի կրունկը
        c.solid["patch_core"].append(f"(box({n(1.5 - 0.3 * k)},{n(1.1 - 0.18 * k)},0.95) | rot(0,0,{n(6 * k)}) | move({n(-5.2)},{n(0.0 - 0.1 * k)},{n(3.6 + 0.85 * k)}))")
    for x, y, high in ((-8.0, -0.6, 2.6), (-8.0, -6.0, 2.6), (-8.2, -8.3, 2.5), (-11.6, -3.2, 1.3)):
        column(c, x, y, high)
    rubble(c)


def portal(c, at, a):
    """Եկեղեցու հյուսիսի դուռը՝ պարանահյուս և ժանյակե կամարներով։"""
    here = (*at, 0)
    c.cuts["walls"].append(c._slot(*at, 0.15, a, 1.25, 2.3, 1.3, False))
    front(c, "stone_plate", [(0.85 * math.cos(rad(k)), 2.66 + 0.85 * math.sin(rad(k))) for k in range(0, 181, 15)], *here, a, 0.05)
    for w, wide, out in ((1.72, 0.2, 0.12), (2.2, 0.24, 0.16)):
        weave(c, "relief", arch_path(w, 2.66, 0.2, 15), wide, 0.2, here, a, out, 0.028)
    for w, thick, out in ((1.86, 0.1, 0.18), (2.5, 0.2, 0.28)):
        band(c, "trim", *at, 2.66, a, w, thick, out, 15)
        for s in (-1, 1):
            bar(c, "trim", s * (w / 2 + thick / 2) - thick / 2, 0.1, s * (w / 2 + thick / 2) + thick / 2, 2.67, here, a, out)
    bar(c, "trim", -0.85, 2.45, 0.85, 2.66, here, a, 0.2)


def column(c, x, y, high):
    """Գավթի մնացած սյունը՝ չորս փնջով, հյուսկեն խոյակով։"""
    c.box("base", x, y, 1.15, 1.15, 0, 0.32)
    for dx, dy in ((0.24, 0.24), (-0.24, 0.24), (0.24, -0.24), (-0.24, -0.24)):
        c.drum("trim_ring", 0.27, 10, 0.3, high - 0.2, x + dx, y + dy)
    if high < 2:
        return
    c.box("trim", x, y, 1.0, 1.0, high - 0.5, high - 0.34)
    c.box("trim", x, y, 1.2, 1.2, high - 0.22, high + 0.12)
    for face, a in (((x - 0.6, y), 180), ((x, y - 0.6), -90)):
        weave(c, "relief", [(-0.52, high - 0.05), (0.52, high - 0.05)], 0.26, 0.2, (*face, 0), a, 0.06, 0.026)


def rubble(c):
    """Գավթի տեղում կուտակված քարերը։"""
    for i in range(34):
        k, m = (i * 31 % 17) / 17, (i * 23 % 19) / 19
        x, y = -6.2 - 8.0 * m, -4.6 - 7.2 * k
        if y > -6.5 and x > -8.8:
            continue
        c.solid[WALL].append(f"(box({n(0.55 + 0.6 * k)},{n(0.45 + 0.4 * m)},{n(0.4 + 0.35 * k)}) | rot({n(24 * m - 8)},{n(18 * k)},{n(61 * i)}) | move({n(x)},{n(y)},{n(0.2 + 0.3 * k)}))")

# Ինչ է անում այս ֆայլը. Քոբայրի մատուռ-ավանդատունը և գավթի ավերակը. կանչում է kobayr.py-ը։
