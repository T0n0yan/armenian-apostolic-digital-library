"""Հառիճավանքի Սուրբ Աստվածածին եկեղեցին (1201) և գավիթը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Հիմքերը OpenStreetMap-ից են (եկեղեցին գավթի հետ՝ 17.7 × 39 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from church_kit import Church, rect
from church_details import band, front
from folded_roof import umbrella
from haghpat_grigor import ogive, pointed
from harich_grigor import grigor
from kecharis_katoghike import stepped
from ornaments import bar, box2, circle, frame, loop, relief_cross
from vank import ball, corner, crossed, lantern, niches, register, slit, spot
from weave import eyebrow, shaft, teeth, tent

CX, MID, X, Y, ARM = -5.35, 17.0, 8.6, 10.8, 4.9  # եկեղեցու առանցքը, գմբեթի տեղը, կես չափերը
R, VALLEY, PEAK, APEX = 4.55, 20.2, 21.2, 26.0
GAVIT = (-5.35, -2.5, 8.85, 8.7)
EXTRA = {
    "patch_drum": (0.69, 0.58, 0.51), "patch_gavit": (0.78, 0.68, 0.58), "patch_grigor": (0.71, 0.59, 0.51), "patch_red": (0.68, 0.51, 0.46), "trim_ring": (0.62, 0.50, 0.43), "rib": (0.62, 0.50, 0.42), "roof_red": (0.68, 0.51, 0.43), "basalt": (0.56, 0.55, 0.54),
    "relief": (0.70, 0.57, 0.49), "braid": (0.72, 0.58, 0.50), "stone_plate": (0.58, 0.49, 0.44), "red_stone": (0.69, 0.53, 0.47), "marble": (0.90, 0.88, 0.84), "wood": (0.55, 0.39, 0.25), "panel": (0.70, 0.54, 0.36), "cross": (0.20, 0.17, 0.15), "base": (0.58, 0.49, 0.43),
}


def church(c):
    at = (CX, MID)
    c.steps(rect(CX, MID, 2 * X, 2 * Y), 2, 0.25, 0.4)
    crossed(c, at, "walls", ARM, Y, X, 11.6, 4.0, half_x=5.0, ribs=0.9)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, "walls", sx, sy, ARM - 0.1, X, 4.9, Y, 10.6, 9.1, 0.9)
            tent(c, CX + sx * 3.4, MID + sy * 3.4, 1.2, 11, 15.3, 0.9)
    dome(c)
    for a, face in ((180, (CX - X, MID)), (0, (CX + X, MID)), (90, (CX, MID + Y))):
        here = (*face, 0)
        stepped(c, here, a, 0, 7.0)
        slit(c, face, a, 0, 7.3, 0.4, 1.9, "walls", False)
        relief_cross(c, "relief", 0, 11.0, 3.0, here, a, 0.13)
        frame(c, "trim", box2(-0.5, 5.2, 0.5, 6.6), 0.1, here, a, 0.1)
        side = 5.6
        niches(c, face, a, (-side, side), 1.3, 7.4, 0.95, hood=False)
        for u in (-side, side):
            for w, thick, out in ((1.36, 0.16, 0.16), (1.72, 0.1, 0.1)):
                band(c, "trim", *spot(face, a, u), 7.1, a, w, thick, out, 15)
        for u in (-7.6, 7.6):
            if a == 90 and abs(u) > X - 0.5:
                continue
            eyebrow(c, face, a, u, 4.6, 0.3, 1.3, foot=0.26, thick=0.15)


def dome(c):
    """Քսաննիստ թմբուկը՝ բարակ սյունիկներով, վարդյակներով, մանրածալ վեղարով։"""
    at, sides = (CX, MID), 20
    c.box("walls", CX, MID, 8.8, 8.8, 11.5, 15.8)
    for d, z0, z1 in ((0.26, 15.6, 15.9), (0.4, 15.88, 16.12), (0.16, 16.1, 16.4)):
        c.drum("trim", R + d, sides, z0, z1, *at)
    c.drum("patch_drum", R, sides, 15.5, VALLEY, *at)
    umbrella(c, at, R, sides, VALLEY, PEAK, APEX, "patch_drum")
    for k in (-1.3, 1.3):
        c.columns(*at, R, sides, 16.35, VALLEY - 0.1, 0.075, "relief", 9 + k, 6)
    c.columns(*at, R, sides, VALLEY - 0.42, VALLEY - 0.1, 0.2, "relief", 9, 6)
    flat = R * math.cos(math.radians(9))
    for i in range(sides):
        a = 18 * i
        here = (CX + flat * math.cos(math.radians(a)), MID + flat * math.sin(math.radians(a)))
        if i % 5 == 0:
            slit(c, here, a, 0, 17.0, 0.34, 1.8, "patch_drum", False)
            frame(c, "relief", box2(-0.32, 16.8, 0.32, 19.1), 0.1, (*here, 0), a, 0.09)
        elif i % 2 == 0:
            loop(c, "relief", circle(0.44, 0, 18.9, 14), circle(0.32, 0, 18.9, 14), (*here, 0), a, 0.1)
            front(c, "relief", circle(0.18, 0, 18.9, 10), *here, 0, a, 0.13)
    ball(c, CX, MID, APEX + 0.15, 0.28)
    c.cross(CX, MID, APEX + 0.32, 1.7)


def gavit(c):
    """Գավիթը՝ հարթ կտուրով, ութանիստ երդիկով և սյունազարդ զանգատեղով։"""
    x, y, hx, hy = GAVIT
    wall, low = "patch_gavit", 7.5
    c.prism("base", rect(x, y, 2 * hx, 2 * hy)(0.35), -0.5, 0.05)
    c.prism("base", rect(x, y, 2 * hx, 2 * hy)(0.14), 0, 0.55)
    c.box(wall, x, y, 2 * hx, 2 * hy, 0, low)
    for d, z0, z1 in ((0.1, low - 0.3, low - 0.12), (0.26, low - 0.14, low + 0.14)):
        c.prism("trim", rect(x, y, 2 * hx, 2 * hy)(d), z0, z1)
    c.cone("roof", 12.3, 4, low + 0.12, 1.0, x, y, top=6.0)
    c.drum(wall, 3.9, 12, low, low + 1.5, x, y)
    c.drum("trim", 4.05, 12, low + 1.3, low + 1.55, x, y)
    c.cone("roof", 4.3, 12, low + 1.5, 2.0, x, y, top=1.15)
    for i in range(24):
        c.solid["rib"].append(f"(box(3.5,0.1,0.14) | rot(0,32.4,0) | move(2.72,0,{low + 2.58:.3f}) | rot(0,0,{15 * i}) | move({x},{y},0))")
    lantern(c, (x, y), low + 3.3, 1.1, 8, 1.6, 2.4, "patch_red", 1.0, 0.13)
    west, a = (x, y - hy), -90
    here = (*west, 0)
    for u in (-4.3, 3.5):  # նեղ պատուհաններ՝ հորիզոնական քարով
        slit(c, west, a, u, 3.9, 0.3, 2.0, wall, False)
        bar(c, "trim", u - 0.72, 5.95, u + 0.72, 6.2, here, a, 0.14)
        bar(c, "trim", u - 0.3, 6.15, u + 0.3, 6.35, here, a, 0.14)
    gate(c, west, a, 0.7, wall)
    north = (x - hx, y)
    for u in (-5.5, 0, 5.5):
        slit(c, north, 180, u, 3.9, 0.3, 1.7, wall, False)
        bar(c, "trim", u - 0.6, 5.7, u + 0.6, 5.9, (*north, 0), 180, 0.12)


def gate(c, at, a, u, wall):
    """Շքամուտքը՝ աստիճանաձև շրջանակ, սրածայր կամար, մեջը՝ գունավոր քարերի խճանկար, կողքերին՝ ոլորուն սյուներ։"""
    px, py = spot(at, a, u)
    here = (px, py, 0)
    for half, top, wide, out in ((2.25, 5.75, 0.26, 0.34), (1.98, 5.48, 0.2, 0.24), (1.78, 5.28, 0.14, 0.3)):
        frame(c, "trim", box2(-half, 0.1, half, top), wide, here, a, out)
    bar(c, "trim", -2.4, 5.72, 2.4, 5.92, here, a, 0.44)
    teeth(c, "relief", [(-2.1, 5.62), (2.1, 5.62)], 0.16, 0.2, here, a, 0.4, 1)
    for w, h, thick, out in ((2.02, 1.5, 0.2, 0.28), (2.44, 1.78, 0.14, 0.18)):
        ogive(c, "trim", w, h, 2.75, thick, here, a, out, 0.5)
    front(c, "stone_plate", [(x, 2.72 + z) for x, z in pointed(2.0, 1.48, 0.5)], *here, a, 0.05)
    for row in range(4):  # խճանկարի վեցանկյուն քարերը
        for i in range(-3, 4):
            x, z = 0.3 * i + 0.15 * (row % 2), 2.98 + 0.27 * row
            if abs(x) + 0.14 < 0.98 - row * 0.19 - (0.12 if row == 3 else 0):
                front(c, "red_stone" if (i + row) % 2 else "basalt", circle(0.135, x, z, 6, 30), *here, a, 0.09)
    c.cuts[wall].append(c._slot(px, py, 0.1, a, 1.5, 2.55, 0.6, False))
    c.solid["dark"].append(c._slot(px, py, 0.08, a, 1.54, 2.59, 0.75, False, front=-0.5))
    leaf = (px - 0.38, py + 0.3, 0)
    bar(c, "panel", -0.36, 0.12, 0.36, 2.6, leaf, a, 0.06)
    for z in (0.4, 1.05, 1.7):
        frame(c, "wood", box2(-0.27, z, 0.27, z + 0.5), 0.06, leaf, a, 0.1)
    bar(c, "trim", -0.95, 2.6, 0.95, 2.76, here, a, 0.14)
    for s in (-1, 1):
        for x, r in ((0.95, 0.09), (1.18, 0.11), (1.42, 0.1)):
            shaft(c, (px, py), a, s * x, 0.1, 2.8, r, cap=0.24)
        for k in range(9):  # ոլորուն սյան գոտիները
            bar(c, "relief", s * 1.18 - 0.13, 0.5 + 0.22 * k, s * 1.18 + 0.13, 0.57 + 0.22 * k, here, a, 0.14)


def harich():
    c = Church((0.66, 0.52, 0.44), (0.62, 0.50, 0.43), roof=(0.70, 0.55, 0.46), masonry="patch", nudge=0.0006)
    register(c, EXTRA)
    church(c)
    gavit(c)
    grigor(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հառիճավանքի մոդելը՝ եկեղեցին ու գավիթը. կանչում է churches.py-ը։
