"""Սանահինի մատենադարանը (1063)՝ ցածր վրանաձև տանիքով ու ութանիստ երդիկով, սրահով, և Սուրբ Գրիգորի կլոր մատուռը։"""
import math

from carved import standing
from church_details import band, front, lean, order
from church_kit import n, rect
from haghpat_gavit import hipped
from haghpat_grigor import ogive
from ornaments import bar
from vank import round_drum, spot
from weave import eyebrow

WALL = "mixed_library"
X, Y, HX, HY = -28.05, 9.25, 6.15, 5.35  # մատենադարանը՝ հարավի սրահով
CX, CY, R = -18.4, 14.95, 3.7  # մատուռը


def library(c):
    c.prism("base", rect(X, Y, 2 * HX, 2 * HY)(0.25), -0.3, 0.1)
    c.box(WALL, X, Y, 2 * HX, 2 * HY, 0, 4.9)
    for d, z0, z1 in ((0.08, 4.35, 4.5), (0.14, 4.6, 4.8), (0.26, 4.78, 4.98)):
        c.prism("trim", rect(X, Y, 2 * HX, 2 * HY)(d), z0, z1)
    x = X - 1.05  # երդիկը՝ սրահի հակառակ կողմում
    hipped(c, X, Y, 2 * HX + 0.6, 2 * HY + 0.6, 4.96, 4.6, 4.6, 1.5)
    hip_ribs(c)
    c.drum(WALL, 2.75, 8, 5.6, 7.75, x, Y)
    c.drum("red_stone", 2.79, 8, 7.05, 7.35, x, Y)
    c.drum("trim", 2.9, 8, 7.6, 7.82, x, Y)
    c.cone("roof", 3.15, 8, 7.8, 2.1, x, Y, top=1.25)
    for i in range(32):  # երդիկի կողերը
        c.solid["rib"].append(f"(box(2.5,0.09,0.12) | rot(0,47.8,0) | move(2.06,0,8.92) | rot(0,0,{n(11.25 * i)}) | move({n(x)},{n(Y)},0))")
    c.drum("trim", 1.34, 8, 9.82, 10.0, x, Y)
    c.drum("dark", 0.75, 8, 9.9, 10.04, x, Y)
    porch(c)
    for u in (-2.6, 1.2):
        eyebrow(c, (X - HX, Y), 180, u, 2.3, 0.3, 1.0, WALL, 0.24, 0.14, 0.12)
    for u in (-2.8, 2.0):
        eyebrow(c, (X, Y + HY), 90, u, 2.3, 0.3, 1.0, WALL, 0.24, 0.14, 0.12)


def hip_ribs(c):
    """Վրանաձև տանիքի քարե կողերը՝ քիվից վեր։"""
    for a, reach, wide, inner in ((0, HX, HY, 2.3), (180, HX, HY, 2.3), (90, HY, HX, 2.3), (270, HY, HX, 2.3)):
        run = reach + 0.3 - inner
        tilt = math.degrees(math.atan2(1.5, run))
        count = round(2 * wide / 0.75)
        for i in range(count + 1):
            off = -wide + 2 * wide * i / count
            part = min(1.0, (wide + 0.3 - abs(off)) / (wide + 0.3 - inner)) * 0.96
            long = part * math.hypot(run, 1.5)
            c.solid["rib"].append(f"(box({n(long)},0.12,0.14) | rot(0,{n(tilt)},0) | move({n(reach + 0.3 - run * part / 2)},{n(off)},{n(5.0 + 0.75 * part)}) | rot(0,0,{a}) | move({n(X)},{n(Y)},0))")


def porch(c):
    """Հարավի սրահը՝ զույգ լայն կամար կարճ սյան վրա, կողքերին՝ սրածայր պատուհաններ, արևմուտքից՝ բարձր մուտք։"""
    at, a = (X + HX, Y), 0
    for u in (-1.35, 1.35):
        px, py = spot(at, a, u)
        c.cuts[WALL].append(c._slot(px, py, 0.1, a, 2.15, 3.15, 1.7))
        c.solid["dark"].append(c._slot(px, py, 0.08, a, 2.17, 3.17, 1.85, front=-1.5))
        for w, thick, out in ((2.2, 0.16, 0.1), (2.52, 0.16, 0.2)):
            band(c, "trim", px, py, 2.16, a, w, thick, out, 15)
    for u in (-2.72, 0, 2.72):
        px, py = spot(at, a, u)
        c.drum("trim_ring", 0.27, 12, 0.3, 1.7, px - 0.05, py)
        for r, z0, z1 in ((0.38, 0, 0.35), (0.34, 1.6, 1.75), (0.42, 1.75, 2.18)):
            c.box("trim", px - 0.05, py, 2 * r, 2 * r, z0, z1)
    for u in (-4.3, 4.3):
        eyebrow(c, at, a, u, 1.9, 0.6, 1.3, WALL, 0.05, 0.05, 0.06)
        ogive(c, "trim", 0.9, 0.95, 2.55, 0.16, (*spot(at, a, u), 0), a, 0.14, 0.2)
        for s in (-1, 1):
            bar(c, "trim", s * 0.45, 1.75, s * 0.6, 2.6, (*spot(at, a, u), 0), a, 0.14)
        bar(c, "trim", -0.68, 1.6, 0.68, 1.78, (*spot(at, a, u), 0), a, 0.17)
    west, turn = (X + HX - 1.35, Y - HY), -90
    c.cuts[WALL].append(c._slot(*west, 0, turn, 2.0, 3.7, 1.8))
    c.solid["dark"].append(c._slot(*west, -0.02, turn, 2.02, 3.72, 2.0, front=-1.6))
    band(c, "trim", *west, 2.7, turn, 2.04, 0.26, 0.2, 15)
    c.box("trim", west[0] - 1.45, west[1] - 0.1, 0.75, 0.75, 0, 3.5)
    for z0, z1 in ((0, 1.1), (3.3, 3.55)):
        c.box("trim", west[0] - 1.45, west[1] - 0.1, 0.95, 0.95, z0, z1)
    lean(c, (X + HX - 2.6, 5.3), (X + HX + 0.35, 4.85), Y - HY - 0.25, Y - HY + 0.2)


def fan(c, r, z, at, a):
    """Կիսասյան վերևի հովհարը՝ դեպի վեր բացվող հինգ շերտ։"""
    for i in range(5):
        t = [math.radians(90 + (i - 2) * 24 + k) for k in (-10, 10)]
        front(c, "trim", order([(0.1 * math.cos(t[0]), z), (r * math.cos(t[0]), z + r * math.sin(t[0])), (r * math.cos(t[1]), z + r * math.sin(t[1])), (0.1 * math.cos(t[1]), z)]), *at, a, 0.15)


def chapel(c):
    """Կլոր մատուռը՝ խուլ խորշերով, հովհարաձև խոյակներով կիսասյուներով, կարմիր վեղարով։"""
    wall = "mixed_chapel"
    sides = 24
    for d, z0, z1 in ((0.45, -0.3, 0.02), (0.2, 0.02, 0.3)):
        c.drum("base", R + d, sides, z0, z1, CX, CY)
    c.drum(wall, R, sides, 0, 5.3, CX, CY)
    for d, z0, z1 in ((0.08, 4.85, 4.98), (0.16, 5.08, 5.24), (0.3, 5.22, 5.42)):
        c.drum("trim", R + d, sides, z0, z1, CX, CY)
    c.cone("trim", R + 0.25, sides, 5.4, 0.35, CX, CY, top=2.2)
    round_drum(c, (CX, CY), 2.05, 5.3, 8.1, 3.3, "mixed_round", 18, 0.28, 18, every=0, size=1.0, roof="roof_red")
    place = lambda a: (CX + R * 0.9914 * math.cos(math.radians(a)), CY + R * 0.9914 * math.sin(math.radians(a)))
    for a in (-90, 0, 90, 180):  # չորս խուլ բարձր խորշ
        px, py = place(a)
        c.cuts[wall].append(c._slot(px, py, 0.5, a, 0.72, 3.6, 0.5))
    for a in range(-22, 338, 45):  # կիսասյուները
        px, py = place(a)
        for k in (-0.11, 0.11):
            qx, qy = spot((px, py), a, k)
            c.solid["trim"].append(f"cyl(0.1,3.9,segs=10,at=({n(qx)},{n(qy)},2.2))")
        at = (px, py, 0)
        bar(c, "trim", -0.3, 0.2, 0.3, 0.45, at, a, 0.24)
        bar(c, "trim", -0.26, 3.95, 0.26, 4.15, at, a, 0.22)
        fan(c, 0.62, 4.15, at, a)
    for a in (45, 135):
        eyebrow(c, place(a), a, 0, 3.3, 0.2, 0.75, wall, 0.14, 0.12, 0.1)
    a = -47.5
    px, py = place(a)
    c.door(px - 0.05 * math.cos(math.radians(a)), py - 0.05 * math.sin(math.radians(a)), a, 0.95, 2.5, 0.25, wall)
    standing(c, CX + 3.2, CY - 5.6, 0.8, 1.8, 0, 0.4, "base", "relief", "stone_plate")

# Ինչ է անում այս ֆայլը. Սանահինի մատենադարանն ու Սուրբ Գրիգորի մատուռը. կանչում է sanahin.py-ը։
