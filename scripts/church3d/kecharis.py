"""Կեչառիսի վանքը՝ Սուրբ Գրիգոր Լուսավորիչը (1003) գավթով, Սուրբ Նշանը և Կաթողիկեն (1214), Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Հիմքերն ու իրար նկատմամբ տեղերը OpenStreetMap-ից են, բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from carved import standing, writing
from church_details import front
from church_kit import Church, rect
from kecharis_katoghike import katoghike, nshan
from ornaments import bar
from vank import ball, corner, crossed, gabled_hall, lantern, portal, register, round_drum
from weave import arch_path, eyebrow, shaft, teeth, tent

X, EAST, MID = 8.5, 17.5, 8.2  # Սուրբ Գրիգորի կես լայնությունը, արևելքը, գմբեթի կենտրոնը
LONG, ARM = 9.3, 4.3
EXTRA = {
    "mixed_gavit": (0.80, 0.72, 0.60), "mixed_round": (0.66, 0.57, 0.50), "mixed_south": (0.77, 0.69, 0.60), "mixed_nshan": (0.76, 0.68, 0.59), "pale": (0.75, 0.66, 0.58), "trim_ring": (0.70, 0.63, 0.55),
    "rib": (0.62, 0.57, 0.50), "roof_red": (0.72, 0.55, 0.44), "relief": (0.79, 0.72, 0.63), "braid": (0.80, 0.66, 0.57), "stone_plate": (0.62, 0.55, 0.49), "red_stone": (0.74, 0.56, 0.48), "portal_stone": (0.56, 0.55, 0.55),
    "wood": (0.50, 0.37, 0.27), "panel": (0.60, 0.46, 0.34), "cross": (0.20, 0.17, 0.15), "base": (0.60, 0.55, 0.48),
}


def grigor(c):
    """Սուրբ Գրիգոր Լուսավորիչը՝ լայն ու ցածր կլոր թմբուկով, երեք պատուհանով ճակտոնով։"""
    at = (0, MID)
    c.steps(rect(0, MID, 2 * X, 2 * LONG), 2, 0.2, 0.35)
    crossed(c, at, "walls", ARM, LONG, X, 9.5, 3.9, half_x=4.0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, "walls", sx, sy, ARM - 0.1, 7.1, 3.9, LONG, 9.0, 7.9, 0.75)
            corner(c, at, "walls", sx, sy, 6.9, X, 3.9, LONG - 0.35, 6.6, 5.7, 0.75)
            tent(c, sx * 3.3, MID + sy * 3.3, 1.35, 9, 13.0, 1.0)
    c.box("walls", 0, MID, 7.6, 7.6, 9, 13.2)
    drum(c)
    for a, s in ((0, 1), (180, -1)):
        here = (s * X, MID)
        for u in (-0.95, 0, 0.95):
            eyebrow(c, here, a, u, 8.2, 0.42, 1.35, foot=0.02, thick=0.16, out=0.12)
        for u in (-6.6, 6.6):
            eyebrow(c, here, a, u, 3.8, 0.26, 1.2, foot=0.05, thick=0.07, out=0.05)
    east = (0, MID + LONG)
    for u in (-0.95, 0, 0.95):
        eyebrow(c, east, 90, u, 6.6, 0.42, 1.6, foot=0.02, thick=0.16, out=0.12)
    for u in (-5.8, 5.8):
        eyebrow(c, east, 90, u, 3.6, 0.28, 1.2, foot=0.2, thick=0.13, out=0.1)
    grand_portal(c, (X, MID), 0)


def drum(c):
    """Թմբուկը՝ մուգ և վարդագույն քարերի հերթափոխ գոտիներով։"""
    r, top = 4.3, 18.2
    round_drum(c, (0, MID), r, 12.8, top, 4.8, every=90, ribs=30, window=(0.42, 1.5), size=1.6, turn=0)
    for z0, z1 in ((14.55, 14.95), (15.75, 16.2), (16.95, 17.35)):
        c.drum("pale", r + 0.025, 24, z0, z1, 0, MID)
    c.drum("trim", r + 0.12, 24, 13.15, 13.4, 0, MID)
    for a, x, y in ((0, r * 0.9914, 0), (90, 0, r * 0.9914), (180, -r * 0.9914, 0), (-90, 0, -r * 0.9914)):
        c.cuts["pale"].append(c._slot(x, MID + y, top - 2.7, a, 0.42, 1.5, 0.5))


def grand_portal(c, at, a):
    """Հարավի շքամուտքը՝ չորս աստիճան կամարով, եռակի կիսասյուներով, քանդակազարդ արտաքին գոտիով։"""
    here = (*at, 0)
    portal(c, at, a, 0, ((4.5, 5.0, 0.34, 0.42, "portal_stone"), (3.82, 4.66, 0.16, 0.3, "trim"), (3.3, 4.4, 0.3, 0.2, "portal_stone"), (2.66, 4.08, 0.2, 0.28, "trim"), (2.2, 3.85, 0.2, 0.14, "stone_plate")), (1.25, 2.55), 0.1)
    for path, wide in ((arch_path(4.16, 2.75, 2.7, 9), 0.22), (arch_path(3.0, 2.75, 2.7, 9), 0.18)):  # քանդակազարդ գոտիները
        teeth(c, "relief", path, wide, 0.2, here, a, 0.46 if wide > 0.2 else 0.24, 1)
    front(c, "stone_plate", half_disc(1.0, 2.75), *here, a, 0.06)
    writing(c, "relief", -0.7, 0.7, 3.45, 4, here, a, 0.08, 0.11)
    bar(c, "trim", -1.0, 2.64, 1.0, 2.82, here, a, 0.16)
    for s in (-1, 1):
        for u, r in ((1.22, 0.1), (1.48, 0.12), (1.78, 0.12), (2.05, 0.14)):
            shaft(c, at, a, s * u, 0.1, 2.75, r, "trim", 0.26)
        bar(c, "trim", s * 1.08, 2.52, s * 2.3, 2.78, here, a, 0.42)
    leaf = (at[0] - 0.33, at[1], 0)
    bar(c, "panel", -0.45, 0.35, 0.45, 2.4, leaf, a, 0.05)
    bar(c, "wood", -0.06, 0.6, 0.06, 2.2, leaf, a, 0.09)
    bar(c, "wood", -0.3, 1.6, 0.3, 1.72, leaf, a, 0.09)


def half_disc(r, z, step=15):
    """Կիսաշրջան՝ կամարի տակի դաշտը։"""
    return [(r * math.cos(math.radians(k)), z + r * math.sin(math.radians(k))) for k in range(0, 181, step)]


def gavit(c):
    """Գավիթը՝ ցածր ճակտոններով, կլոր երդիկով և սյունազարդ զանգատեղով։"""
    x, y, hx, hy, wall = 0, -9.3, 8.5, 8.2, "mixed_gavit"
    c.prism("base", rect(x, y, 2 * hx, 2 * hy)(0.35), -0.4, 0.05)
    c.prism("base", rect(x, y, 2 * hx, 2 * hy)(0.14), 0.0, 0.4)
    gabled_hall(c, x, y, hx, hy, 5.2, 3.0, wall, ribs=0.85)
    c.drum(wall, 2.9, 20, 6.5, 8.7, x, y)
    c.drum("trim", 3.02, 20, 8.5, 8.74, x, y)
    c.cone("roof", 3.25, 20, 8.7, 1.5, x, y, top=1.0)
    lantern(c, (x, y), 9.95, 0.95, 6, 1.45, 1.6, "trim", 1.0, 0.14)
    for a, at in ((0, (x + hx, y)), (180, (x - hx, y))):
        for u, z in ((-4.2, 3.7), (0, 4.3), (4.2, 3.5)):
            eyebrow(c, at, a, u, z, 0.26, 0.95, wall, 0.34, 0.16, 0.14)
        here = (*at, 0)
        front(c, "relief", half_disc(0.42, 5.75, 20), *here, a, 0.07)
        ball(c, at[0], at[1], 8.45, 0.16, "trim")
    west, a = (x, y - hy), -90
    for u in (-4.4, 4.4):
        eyebrow(c, west, a, u, 3.5, 0.28, 1.1, wall, 0.34, 0.16, 0.14)
    eyebrow(c, west, a, 0, 5.9, 0.3, 1.1, wall, 0.3, 0.16, 0.14)
    here = (*west, 0)
    portal(c, west, a, 0, ((3.0, 4.1, 0.24, 0.26, "trim"), (2.5, 3.85, 0.22, 0.14, "trim_ring")), (1.35, 2.5), 0.1, wall)
    front(c, "stone_plate", half_disc(1.03, 2.62), *here, a, 0.05)
    bar(c, "trim", -1.05, 2.5, 1.05, 2.68, here, a, 0.15)
    for s in (-1, 1):
        shaft(c, west, a, s * 0.98, 0.1, 2.6, 0.1)
        bar(c, "trim", s * 1.9, 0.1, s * 2.12, 5.2, here, a, 0.14)
    bar(c, "trim", -2.12, 5.0, 2.12, 5.2, here, a, 0.16)


def kecharis():
    c = Church((0.76, 0.67, 0.57), (0.66, 0.58, 0.50), roof=(0.66, 0.61, 0.53), masonry="mixed", nudge=0.0006)
    register(c, EXTRA)
    grigor(c)
    gavit(c)
    nshan(c)
    katoghike(c)
    for x, y, w, h, stone in ((13.5, -4.5, 0.9, 2.0, "stone_plate"), (16.5, -6.5, 1.0, 2.1, "stone_plate"), (20.5, -5.0, 0.8, 1.7, "stone_plate"), (24.4, 1.6, 1.15, 3.3, "red_stone")):
        standing(c, x, y, w, h, -90, 0.45, "base" if stone != "red_stone" else stone, "braid" if stone != "red_stone" else stone, stone)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Կեչառիսի վանքի մոդելը՝ Սուրբ Գրիգորն ու գավիթը. կանչում է churches.py-ը։
