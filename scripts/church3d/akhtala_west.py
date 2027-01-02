"""Ախթալայի եկեղեցու կից մասերը՝ արևմտյան բաց սրահը երկու ճակտոնով, հարավարևմտյան մատուռը՝ կույր կամարներով, հյուսիսի փոքր սենյակը։"""
import math

from arches import blind_arches
from church_details import along, band, front, order, pitched
from church_kit import rect
from folded_roof import khachkar
from ornaments import bar, box2, circle, loop, relief_cross
from vank import slit
from weave import arch_path, shaft, weave

BACK, WEST = -10.7, -18.1  # եկեղեցու արևմտյան պատը և սրահի ճակատը
BAYS = (-4.1, 1.75)
HALF, WIDE = 2.93, 4.5


def gable_lace(c, at, a, half, eave, rise):
    """Քիվի տակի հյուսկեն լայն գոտին ճակտոնի երկու թեքությամբ։"""
    on = lambda w: eave + rise * (1 - abs(w) / half) - 0.3
    weave(c, "relief", [(-half * 0.96, on(half * 0.96)), (0, on(0)), (half * 0.96, on(half * 0.96))], 0.36, 0.3, at, a, 0.12, 0.035)


def porch(c):
    """Սրահը՝ արևմուտքից երկու լայն կամար, հյուսիսից՝ մեկը, ներսում՝ եկեղեցու գլխավոր մուտքը։"""
    part, eave, rise = "mixed_porch", 5.5, 2.7
    left, right = BAYS[0] - HALF, BAYS[1] + HALF
    c.prism("base", rect((left + right) / 2, (WEST + BACK) / 2, right - left, BACK - WEST)(0.35), -0.45, 0.08)
    c.box(part, (left + right) / 2, (WEST + BACK) / 2 + 0.05, right - left, BACK - WEST + 0.1, 0, eave)
    for x in BAYS:
        pitched(c, HALF, eave, rise, WEST, BACK + 0.2, "y", x, 0.14, 0.24, 0.2, "trim", part, roof="roof_red", ribs=0.75)
        at = (x, WEST)
        here = (*at, 0)
        c.cuts[part].append(c._slot(*at, 0.08, -90, WIDE, 4.95, 6.95))
        spring = 5.03 - WIDE / 2
        for w, thick, out in ((WIDE + 0.06, 0.16, 0.1), (WIDE + 0.42, 0.2, 0.2)):
            band(c, "trim", *at, spring, -90, w, thick, out, 15)
        for s in (-1, 1):
            for k in (0.14, 0.36):
                shaft(c, at, -90, s * (WIDE / 2 + k), 0.1, spring, 0.13, cap=0.3)
        gable_lace(c, here, -90, HALF, eave, rise)
    c.cuts[part].append(c._slot(left, (WEST + BACK) / 2, 0.08, 180, WIDE, 4.95, right - left - 0.75))
    north = (left, (WEST + BACK) / 2)
    for w, thick, out in ((WIDE + 0.06, 0.16, 0.1), (WIDE + 0.42, 0.2, 0.2)):
        band(c, "trim", *north, 5.03 - WIDE / 2, 180, w, thick, out, 15)
    for s in (-1, 1):
        for k in (0.14, 0.36):
            shaft(c, north, 180, s * (WIDE / 2 + k), 0.1, 5.03 - WIDE / 2, 0.13, cap=0.3)
    ornate(c, (BAYS[0], WEST, 0))
    relief_cross(c, "relief", 0, 5.75, 1.35, (BAYS[1], WEST, 0), -90, 0.14)
    gate(c)
    for x in (BAYS[0] - 1.1, BAYS[0] + 1.1, BAYS[1] - 1.5, BAYS[1] + 1.5):  # նստարանները
        c.box("panel", x, BACK - 0.9, 1.7, 0.4, 0.45, 0.53)
        c.box("panel", x, BACK - 0.68, 1.7, 0.05, 0.62, 0.9)
        for s in (-0.7, 0.7):
            c.box("cross", x + s, BACK - 0.9, 0.07, 0.36, 0.05, 0.46)
    khachkar_outside(c)


def ornate(c, here):
    """Ձախ ճակտոնի զարդարուն խաչը՝ ծայրերին վարդյակներով։"""
    relief_cross(c, "relief", 0, 5.75, 1.6, here, -90, 0.12)
    for x, z in ((0, 7.38), (-0.66, 6.8), (0.66, 6.8), (0, 5.62)):
        loop(c, "trim", circle(0.17, x, z, 10), circle(0.08, x, z, 10), here, -90, 0.17)


def gate(c):
    """Գլխավոր մուտքը սրահի խորքում՝ երեք աստիճան կամարով։"""
    at = (BAYS[1], BACK)
    here = (*at, 0)
    c.door(*at, -90, 1.5, 2.7, 0.1, "walls")
    for w, thick, out in ((2.0, 0.18, 0.12), (2.6, 0.18, 0.24), (3.2, 0.18, 0.36)):
        band(c, "trim", *at, 2.9, -90, w, thick, out, 15)
        for s in (-1, 1):
            shaft(c, at, -90, s * (w / 2 + 0.06), 0.1, 2.9, 0.12, cap=0.24)
    weave(c, "relief", arch_path(2.35, 2.9, 0.2, 15), 0.2, 0.2, here, -90, 0.17, 0.024)


def khachkar_outside(c):
    """Սրահի առջև կանգնած բարձր խաչքարը՝ փորագրված պատվանդանով։"""
    x, y = -0.6, WEST - 3.2
    c.box("base", x, y, 2.2, 1.7, -0.4, -0.05)
    c.box("stone_plate", x, y, 1.25, 0.9, -0.1, 1.15)
    weave(c, "relief", [(-0.5, 0.65), (0.5, 0.65)], 0.6, 0.3, (x, y - 0.45, 0), -90, 0.06, 0.03, 2)
    c.box("trim", x, y, 1.4, 1.05, 1.1, 1.25)
    khachkar(c, x, y, 1.25, 1.0, 2.5, -90, "braid", "stone_plate", "relief", 0.3)


def chapel(c):
    """Հարավարևմտյան մատուռը՝ երեք կույր կամար արևմուտքից, չորսը՝ հարավից։"""
    part, x, half, eave, rise, west = "mixed_chapel", 8.25, 2.85, 5.0, 2.2, -18.3
    c.prism("base", rect(x, (west + BACK) / 2, 2 * half, BACK - west)(0.34), -0.45, 0.1)
    c.prism("base", rect(x, (west + BACK) / 2, 2 * half, BACK - west)(0.18), 0.05, 0.4)
    c.box(part, x, (west + BACK) / 2 + 0.05, 2 * half, BACK - west + 0.1, 0, eave)
    pitched(c, half, eave, rise, west, BACK + 0.2, "y", x, 0.3, 0.28, 0.2, "trim", part, roof="roof_red", ribs=0.75)
    at, a = (x, west), -90
    here = (*at, 0)
    gable_lace(c, here, a, half, eave, rise)
    for s in (-1, 1):
        blind_arches(c, at, a, sorted((s * 2.6, s * 1.0)), 3.0, 0.4, 0.09)
        for k in (0.86, 1.02):
            shaft(c, at, a, s * k, 3.1, 4.85, 0.075, cap=0.22)
    band(c, "trim", *at, 4.9, a, 1.62, 0.17, 0.2, 15)
    slit(c, at, a, 0, 3.9, 0.34, 1.35, part, False)
    weave(c, "relief", arch_path(0.66, 5.1, 3.75, 20), 0.2, 0.18, here, a, 0.09, 0.022)
    bar(c, "trim", -0.55, 3.55, 0.55, 3.7, here, a, 0.16)
    front(c, "stone_plate", [(0.62 * math.cos(math.radians(k)), 2.6 + 0.62 * math.sin(math.radians(k))) for k in range(0, 181, 15)], *here, a, 0.06)
    band(c, "trim", *at, 2.6, a, 1.24, 0.14, 0.14, 15)
    bar(c, "trim", -0.78, 2.44, 0.78, 2.6, here, a, 0.16)
    c.cuts[part].append(c._slot(*at, 0.4, a, 0.95, 1.95, 0.6, False))
    c.cuts["base"].append(c._slot(x, west - 0.18, 0.4, a, 0.95, 0.4, 0.6, False))
    c.solid["wood"].append(c._slot(*at, 0.38, a, 0.99, 1.99, 0.7, False, front=-0.3))
    side = (x + half, (west + BACK) / 2)
    places = [-3.5, -1.75, 0, 1.75, 3.5]
    blind_arches(c, side, 0, places, 3.35, 0.4, 0.09)
    for u in (-0.87, 0.87):
        slit(c, side, 0, u, 2.0, 0.3, 1.5, part, False)
        weave(c, "relief", arch_path(0.6, 3.35, 1.9, 20), 0.18, 0.18, (side[0], side[1] + u, 0), 0, 0.09, 0.022)
        bar(c, "trim", u - 0.5, 1.65, u + 0.5, 1.8, (*side, 0), 0, 0.15)
    weave(c, "relief", [(-3.7, 4.62), (3.7, 4.62)], 0.26, 0.24, (*side, 0), 0, 0.12, 0.03)


def annex(c):
    """Հյուսիսի փոքր կից սենյակը՝ միաթեք տանիքով։"""
    c.box("walls", -9.3, 5.5, 3.7, 3.3, -0.3, 3.0)
    along(c, "walls", order([(-11.1, 2.9), (-7.4, 2.9), (-7.4, 5.0), (-11.1, 3.1)]), 3.85, 7.15)
    along(c, "roof", order([(-11.45, 2.95), (-7.45, 5.0), (-7.45, 5.25), (-11.45, 3.2)]), 3.65, 7.35)
    c.cuts["walls"].append(c._slot(-9.0, 3.85, 0.1, -90, 0.9, 1.9, 0.4, False))
    c.solid["dark"].append(c._slot(-9.0, 3.85, 0.08, -90, 0.94, 1.94, 0.5, False, front=-0.3))

# Ինչ է անում այս ֆայլը. Ախթալայի սրահը, մատուռը և կից սենյակը. կանչում է akhtala.py-ը։
