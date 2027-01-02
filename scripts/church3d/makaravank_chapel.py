"""Մակարավանքի Սուրբ Աստվածածինը (1198)՝ փոքր բազմանիստ եկեղեցին, խեցաձև խորշերով, և նրա կից սենյակը՝ տանիքին խաչքարով։"""
import math

from church_details import band, front, order
from church_kit import rect
from folded_roof import khachkar
from ornaments import bar, box2, circle, frame, loop
from vank import portal, round_drum
from weave import eyebrow, shaft, weave

X, Y, R, SIDES, WALL = 13.2, 12.6, 3.25, 8, "patch_chapel"


def chapel(c):
    for d, z0, z1 in ((0.65, -0.3, 0.0), (0.3, 0.0, 0.3), (0.16, 1.55, 1.95)):
        c.drum("base" if z0 < 1 else WALL, R + d, SIDES, z0, z1, X, Y)
    c.drum(WALL, R + 0.1, SIDES, 0, 1.6, X, Y)
    c.drum(WALL, R, SIDES, 1.5, 5.6, X, Y)
    for d, z0, z1 in ((0.1, 5.2, 5.36), (0.26, 5.42, 5.66)):
        c.drum("trim", R + d, SIDES, z0, z1, X, Y)
    c.cone("roof", R + 0.55, SIDES, 5.6, 1.35, X, Y, top=1.9)
    for i in range(32):  # ստորին տանիքի կողերը
        c.solid["rib"].append(f"(box(2.0,0.1,0.13) | rot(0,35.4,0) | move({2.72 if i % 4 == 2 else 2.58},0,6.34) | rot(0,0,{11.25 * i}) | move({X},{Y},0))")
    round_drum(c, (X, Y), 1.8, 6.5, 9.0, 2.2, "patch_round", 20, 0.28, 18, every=90, window=(0.22, 0.8), size=1.0, sill=7.3, turn=45, roof="roof_red")
    flat = R * math.cos(math.pi / SIDES)
    for i in range(SIDES):
        a = 45 * i
        at = (X + flat * math.cos(math.radians(a)), Y + flat * math.sin(math.radians(a)))
        here = (*at, 0)
        if a == 270:
            door(c, at, -90)
        elif i % 2:
            scallop(c, at, a)
        else:
            eyebrow(c, at, a, 0, 3.0, 0.3, 1.25, WALL, 0.1, 0.13, 0.12)
            for s in (-1, 1):
                shaft(c, at, a, s * 0.36, 2.8, 4.1, 0.07, cap=0.14)
            bar(c, "trim", -0.55, 2.62, 0.55, 2.78, here, a, 0.14)
        for s in (-1, 1) if a != 270 else ():  # խորշերի կամարները միացնող գոտին
            bar(c, "trim", s * 0.66, 4.05, s * 1.26, 4.2, here, a, 0.13)
        loop(c, "relief", circle(0.2, 0.75, 4.75, 12), circle(0.1, 0.75, 4.75, 12), here, a, 0.1)


def scallop(c, at, a):
    """Խորշ՝ վերևում խեցիով։"""
    here = (*at, 0)
    c.niche(*at, a, 0.95, 2.45, 0.5, 2.2, WALL)
    band(c, "trim", *at, 4.17, a, 1.0, 0.16, 0.16, 15)
    for i in range(7):
        t = [math.radians(90 + (i - 3) * 25 + k) for k in (-9, 9)]
        front(c, "relief", order([(0.08 * math.cos(t[0]), 4.12), (0.48 * math.cos(t[0]), 4.12 + 0.48 * math.sin(t[0])), (0.48 * math.cos(t[1]), 4.12 + 0.48 * math.sin(t[1])), (0.08 * math.cos(t[1]), 4.12)]), *here, a, 0.05)


def door(c, at, a):
    here = (*at, 0)
    portal(c, at, a, 0, ((2.1, 3.5, 0.17, 0.24, "trim"), (1.76, 3.33, 0.2, 0.12, "relief")), (0.9, 2.2), 0.2, WALL, leaf=False)
    front(c, "stone_plate", [(0.68 * math.cos(math.radians(k)), 2.64 + 0.68 * math.sin(math.radians(k))) for k in range(0, 181, 15)], *here, a, 0.05)
    weave(c, "relief", [(-0.65, 2.52), (0.65, 2.52)], 0.2, 0.15, here, a, 0.13, 0.02)
    for s in (-1, 1):
        weave(c, "relief", [(s * 0.57, 0.3), (s * 0.57, 2.4)], 0.2, 0.17, here, a, 0.1, 0.02)
        for u in (0.79, 0.97):
            shaft(c, at, a, s * u, 0.2, 2.66, 0.08, cap=0.2)
    loop(c, "trim", circle(0.3, 0, 4.4, 14), circle(0.17, 0, 4.4, 14), here, a, 0.12)
    front(c, "dark", circle(0.17, 0, 4.4, 12), *here, a, 0.03)
    c.box("base", at[0], at[1] - 0.5, 2.6, 1.0, -0.3, 0.18)
    room(c)


def room(c):
    """Կից քառակուսի սենյակը՝ հարթ կտուրով, վերևում՝ պատվանդանի վրա խաչքար։"""
    x, y, w, d = X - 5.2, Y - 0.4, 3.7, 3.6
    c.prism("base", rect(x, y, w, d)(0.14), -0.3, 0.45)
    c.box(WALL, x, y, w, d, 0, 3.3)
    c.box(WALL, x + 2.1, y + 0.5, 1.2, 2.0, 0, 3.1)
    for k, z0, z1 in ((0.08, 2.95, 3.08), (0.16, 3.1, 3.26), (0.3, 3.24, 3.44)):
        c.prism("trim", rect(x, y, w, d)(k), z0, z1)
    at = (x, y - d / 2)
    c.cuts[WALL].append(c._slot(*at, 0.4, -90, 0.95, 1.75, 0.5, False))
    c.solid["dark"].append(c._slot(*at, 0.38, -90, 0.99, 1.79, 0.6, False, front=-0.35))
    frame(c, "relief", box2(-0.64, 0.4, 0.64, 2.34), 0.16, (*at, 0), -90, 0.08)
    c.box("trim", x + 0.1, y, 1.0, 0.7, 3.4, 3.9)
    khachkar(c, x + 0.1, y, 3.9, 0.85, 1.9, -90, "braid", "red_stone", "relief", 0.3)
    c.box("red_stone", x + 0.1, y + 0.05, 0.6, 0.5, 5.7, 6.0)

# Ինչ է անում այս ֆայլը. Մակարավանքի փոքր բազմանիստ եկեղեցին և կից սենյակը. կանչում է makaravank.py-ը։
