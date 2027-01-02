"""Քոբայրավանքը՝ այնպես, ինչպես այսօր կանգնած է. Կաթողիկեն (12-րդ դար) կիսավեր է, հարավի պատն ու գմբեթարդը փլված են։
Ըստ Wikimedia Commons-ի լուսանկարների և OpenStreetMap-ի հիմքերի (2027-01-03)։ Բարձրությունները մոտավոր են (⚑)։"""
import math

from akhtala import rich
from church_details import along, front, order, pitched
from church_kit import Church, n, rad
from kobayr_north import gavit, sacristy
from kobayr_yard import belfry, mariamashen, refectory
from ornaments import bar, box2, frame
from vank import register, slit
from weave import shaft, weave

NORTH, SOUTH, WEST, EAST = -4.3, 6.1, -9.0, 8.8
MID, HALF, APSE, EAVE, RISE = 0.9, 5.2, 3.3, 9.8, 4.7  # APSE՝ որտեղից է սկսվում պահպանված արևելյան մասը
EXTRA = {
    "patch_core": (0.60, 0.56, 0.51), "aged_apse": (0.80, 0.77, 0.72), "mixed_yard": (0.68, 0.65, 0.61), "trim_ring": (0.62, 0.59, 0.56), "rib": (0.62, 0.58, 0.54), "roof_red": (0.64, 0.52, 0.48), "relief": (0.72, 0.69, 0.66),
    "braid": (0.68, 0.65, 0.62), "stone_plate": (0.74, 0.71, 0.66), "panel": (0.56, 0.44, 0.34), "wood": (0.48, 0.37, 0.28), "cross": (0.22, 0.20, 0.19), "base": (0.58, 0.55, 0.52),
}


def east_end(c):
    """Արևելյան մասը՝ խորանով, ճակտոնով և երկու հարկ պատուհաններով. արևմուտքից երևում է խորանի կիսաշրջանը։"""
    c.box("walls", MID, (APSE + EAST) / 2, 2 * HALF, EAST - APSE, 0, EAVE)
    pitched(c, HALF, EAVE, RISE, APSE, EAST, "y", MID, 0.24, 0.24, 0.22, "trim", ribs=0.8)
    c.cuts["walls"].append(f"cyl(3.6,8.6,segs=24,at=({MID},4.5,4.7))")
    c.cuts["walls"].append(f"sphere(3.6,segs=24,rings=12,at=({MID},4.5,9.0))")
    c.cuts["walls"].append(f"box(7.2,1.4,8.6,at=({MID},3.8,4.7))")
    at, a = (MID, EAST), 90
    here = (*at, 0)
    rich(c, at, a, 0, 5.0, 0.44, 1.9, "walls")
    for u in (-2.3, 2.3):
        slit(c, at, a, u, 5.2, 0.4, 1.5, "walls", False)
        for half, out in ((0.34, 0.08), (0.48, 0.16)):
            frame(c, "trim", box2(u - half, 5.0, u + half, 6.95), 0.13, here, a, out)
    for u in (-0.95, 0.95):
        slit(c, at, a, u, 8.5, 0.3, 0.9, "walls", False)
        frame(c, "trim", box2(u - 0.3, 8.35, u + 0.3, 9.55), 0.12, here, a, 0.1)
    for wide, out in ((0.2, 0.1), (0.1, 0.2)):  # խաչի երկար ոտքը՝ մինչև միջին պատուհանի հոնքը
        bar(c, "trim", -wide, 7.75, wide, 12.3, here, a, out)
        bar(c, "trim", -1.1, 11.1 - wide, 1.1, 11.1 + wide, here, a, out + 0.01)
    bar(c, "relief", -0.9, 7.5, 0.9, 7.72, here, a, 0.22)
    bar(c, "trim", -0.85, 4.3, 0.85, 4.6, here, a, 0.24)
    frame(c, "trim", box2(-0.8, 3.0, 0.8, 4.3), 0.16, here, a, 0.18)
    weave(c, "relief", [(-0.6, 3.66), (0.6, 3.66)], 0.9, 0.3, here, a, 0.1, 0.035, 3)
    bar(c, "trim", -1.05, 2.8, 1.05, 3.04, here, a, 0.26)
    for k in (-0.22, 0, 0.22):
        shaft(c, at, a, k, 0.3, 2.8, 0.11, cap=0.2)
    for s in (-1, 1):
        weave(c, "relief", [(s * HALF * 0.97, EAVE - 0.2), (0, EAVE + RISE - 0.45)], 0.24, 0.24, here, a, 0.1, 0.028)


def ragged(c, x, y, z0, z1, wide, deep, seed):
    """Փլված պատի ատամնավոր եզրը՝ տարբեր չափի քարերով։"""
    for i in range(int((z1 - z0) / 0.55)):
        k = ((i * 37 + seed * 53) % 17) / 17
        c.solid["patch_core"].append(f"(box({n(wide * (0.6 + 0.5 * k))},{n(deep * (0.7 + 0.6 * k))},0.66) | rot(0,0,{n(14 * k - 7)}) | move({n(x + 0.12 * k)},{n(y - 0.2 * k)},{n(z0 + 0.55 * i + 0.3)}))")


def nave(c):
    """Դահլիճը՝ հյուսիսի պատը ամբողջ բարձրությամբ, թաղի մնացորդով, արևմուտքինը՝ կիսով չափ, հարավինը՝ ցածր։"""
    c.box("walls", NORTH + 0.5, (WEST + APSE) / 2 + 0.05, 1.0, APSE - WEST + 0.1, 0, EAVE)
    c.box("walls", -1.7, WEST + 0.5, 4.6, 1.0, 0, 9.3)
    along(c, "walls", order([(NORTH, 9.2), (0.0, 9.2), (-0.9, 11.2), (-2.6, 11.0), (NORTH, EAVE)]), WEST, WEST + 1)
    ragged(c, 0.65, WEST + 0.5, 2.9, 9.4, 0.7, 0.9, 1)
    c.box("walls", 3.3, WEST + 0.5, 5.6, 1.0, 0, 3.0)
    c.box("walls", SOUTH - 0.5, (WEST + APSE) / 2, 1.0, APSE - WEST + 0.1, 0, 3.0)
    for i, x in enumerate((1.9, 3.5, 5.2)):
        c.box("patch_core", x, WEST + 0.5, 0.9 + 0.2 * (i % 2), 0.7, 2.9, 3.35 + 0.15 * i)
    ragged(c, SOUTH - 0.5, APSE - 0.1, 2.9, 9.6, 0.9, 0.9, 4)
    for s, y0, y1, reach in ((1, 1.3, APSE, 3.9), (2, -0.9, 1.35, 3.2), (3, -3.3, -0.85, 2.7), (4, -5.8, -3.25, 2.2), (5, WEST, -5.75, 2.6)):  # թաղի և տանիքի մնացորդը
        top = EAVE + RISE * reach / HALF
        c_in = [(NORTH + 0.9, EAVE - 1.6), (NORTH + 0.9 + reach * 0.3, EAVE - 0.3), (NORTH + reach, top - 0.55), (NORTH + reach, top), (NORTH, EAVE)]
        along(c, "patch_core", order(c_in), y0, y1)
        slab = reach * (0.95 if s in (1, 4) else 0.62)
        along(c, "roof", order([(NORTH - 0.24, EAVE - 0.24), (NORTH + slab, EAVE + RISE * slab / HALF - 0.02), (NORTH + slab, EAVE + RISE * slab / HALF + 0.2), (NORTH - 0.24, EAVE)]), y0, y1)
        for k in range(int((y1 - y0) / 0.8)):
            along(c, "rib", order([(NORTH - 0.28, EAVE - 0.05), (NORTH + slab - 0.05, EAVE + RISE * slab / HALF + 0.12), (NORTH + slab - 0.05, EAVE + RISE * slab / HALF + 0.31), (NORTH - 0.28, EAVE + 0.1)]), y0 + 0.4 + 0.8 * k, y0 + 0.5 + 0.8 * k)
    c.box("trim", NORTH - 0.08, (WEST + APSE) / 2, 0.3, APSE - WEST, EAVE - 0.5, EAVE - 0.28)
    at, a = (-2.7, WEST), -90  # արևմուտքի ցածր դուռը ժայռի կողքին
    c.cuts["walls"].append(c._slot(*at, 0.0, a, 1.1, 2.0, 1.3, False))
    for w, thick, out in ((1.7, 0.2, 0.16), (2.1, 0.14, 0.26)):
        front(c, "trim", arc(w / 2 + thick, w / 2, 2.1), *at, 0, a, out)
    front(c, "stone_plate", [(0.84 * math.cos(rad(k)), 2.02 + 0.84 * math.sin(rad(k))) for k in range(0, 181, 15)], *at, 0, a, 0.05)
    c.box("base", MID, (WEST + EAST) / 2, 2 * HALF + 0.5, EAST - WEST + 0.5, -0.9, 0.06)
    for i in range(12):  # փլված քարերը ներսում
        k = (i * 29 % 13) / 13
        c.solid["mixed_yard"].append(f"(box({n(0.7 + 0.5 * k)},{n(0.55 + 0.3 * k)},{n(0.5 + 0.3 * k)}) | rot({n(20 * k)},0,{n(50 * k + 20 * i)}) | move({n(-1.8 + 6.2 * ((i * 7 % 12) / 12))},{n(-7.0 + 8.5 * ((i * 5 % 12) / 12))},0.25))")


def arc(r1, r0, z):
    return [(r1 * math.cos(rad(k)), z + r1 * math.sin(rad(k))) for k in range(0, 181, 15)] + [(r0 * math.cos(rad(k)), z + r0 * math.sin(rad(k))) for k in range(180, -1, -15)]


def south_apse(c):
    """Հարավի կիսաշրջանը՝ սվաղված կլոր պատ, ներքևում՝ կամարակապ մուտք, վերևում՝ պատուհան։"""
    x, y = 8.3, -4.6
    c.drum("aged_apse", 2.5, 20, -0.9, 8.0, x, y)
    c.drum("trim", 2.66, 20, 7.8, 8.05, x, y)
    c.cone("patch_core", 2.6, 20, 8.0, 0.5, x, y, top=1.6)
    east = (x, y + 2.47)
    for z, w, h in ((0.05, 0.95, 1.9), (5.6, 0.4, 1.2)):
        c.cuts["aged_apse"].append(c._slot(*east, z, 90, w, h, 0.7))
        c.solid["dark"].append(c._slot(*east, z - 0.02, 90, w + 0.04, h + 0.04, 0.85, front=-0.45))
    front(c, "trim", arc(0.66, 0.5, 1.47), *east, 0, 90, 0.08)


def kobayr():
    c = Church((0.70, 0.67, 0.63), (0.62, 0.59, 0.56), roof=(0.68, 0.62, 0.57), masonry="mixed", nudge=0.0006)
    register(c, EXTRA)
    east_end(c)
    nave(c)
    south_apse(c)
    sacristy(c)
    gavit(c)
    mariamashen(c)
    belfry(c)
    refectory(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Քոբայրավանքի մոդելը, ինքը՝ Կաթողիկեն. կանչում է churches.py-ը։
