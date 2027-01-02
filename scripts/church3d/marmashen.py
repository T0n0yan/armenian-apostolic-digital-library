"""Մարմաշենի վանքը՝ Կաթողիկե եկեղեցին (988–1029), հյուսիսի ավերված եկեղեցին և հարավի փոքրը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Տեղերը OpenStreetMap-ից են, Կաթողիկեի չափը (12.8 × 20 մ)՝ հայերեն Վիքիպեդիայից, բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from arches import blind_arches, rich_window
from carved import panel, standing, writing
from church_kit import Church, rect
from folded_roof import umbrella
from marmashen_side import chapel, ruin
from ornaments import bar, box2, circle, frame, loop
from vank import ball, corner, crossed, niches, register, slit, spot
from weave import eyebrow, teeth, tent

X, Y = 6.4, 10.0
NAVE, WING = 4.0, 5.5  # միջին նավի և լայնական թևի կես լայնությունները
R, VALLEY, PEAK, APEX = 4.15, 19.3, 20.8, 25.0
EXTRA = {
    "aged_drum": (0.82, 0.67, 0.57), "aged_south": (0.82, 0.69, 0.60), "aged_ruin": (0.80, 0.67, 0.58), "trim_ring": (0.74, 0.58, 0.49), "rib": (0.73, 0.58, 0.49), "roof_red": (0.78, 0.63, 0.53), "relief": (0.84, 0.69, 0.58), "braid": (0.82, 0.67, 0.57),
    "stone_plate": (0.76, 0.60, 0.51), "red_stone": (0.78, 0.60, 0.52), "wood": (0.58, 0.44, 0.35), "panel": (0.64, 0.50, 0.40), "cross": (0.20, 0.17, 0.15), "base": (0.64, 0.53, 0.47),
}


def church(c):
    for d, z0, z1 in ((1.5, -0.5, -0.2), (1.05, -0.2, 0.05), (0.6, 0.05, 0.3)):
        c.prism("base", rect(0, 0, 2 * X, 2 * Y)(d), z0 - 0.02, z1)
    crossed(c, (0, 0), "walls", NAVE, Y, X, 11.7, 2.9, half_x=WING, ribs=1.0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, NAVE - 0.1, X, WING - 0.1, Y, 11.3, 10.0, 1.0)
            tent(c, sx * 3.0, sy * 3.0, 1.1, 11, 14.4, 0.8)
    for a, at, wide in ((0, (X, 0), 2 * Y), (180, (-X, 0), 2 * Y)):  # անկյունների քիվը
        for s in (-1, 1):
            bar(c, "trim", s * WING, 9.72, s * wide / 2, 9.92, (*at, 0), a, 0.14)
            bar(c, "trim", s * WING, 9.44, s * wide / 2, 9.56, (*at, 0), a, 0.09)
    dome(c)
    south = ((X, 0), 0)
    for at, a in (south, ((-X, 0), 180)):
        blind_arches(c, at, a, [-9.75, -7.66, -5.57, -2.6, 2.6, 5.57, 7.66, 9.75], 7.5)
        niches(c, at, a, (-4.1, 4.1), 1.75, 8.15, 1.1, 0.35, hood=False)
        rich_window(c, at, a, 0, 5.6, 0.55, 2.5)
        for u in (-8.7, 8.7):
            slit(c, at, a, u, 4.3, 0.24, 1.0, cap=False)
    east = (0, Y)
    blind_arches(c, east, 90, [-6.15, -4.3, -2.0, 2.0, 4.3, 6.15], 7.5)
    niches(c, east, 90, (-3.15, 3.15), 1.4, 8.0, 0.9, 0.35, hood=False)
    slit(c, east, 90, 0, 5.3, 0.42, 2.0, cap=False)
    frame(c, "trim", box2(-0.55, 4.9, 0.55, 7.7), 0.2, (*east, 0), 90, 0.1)
    for u in (-5.2, 5.2):
        slit(c, east, 90, u, 3.8, 0.24, 0.9, cap=False)
    details(c, *south)
    west_face(c)


def details(c, at, a):
    """Հարավի ճակատի մեծ արձանագրությունը, վարդյակը և արևմտյան անկյան գրերը։"""
    here = (*at, 0)
    frame(c, "trim", box2(-2.15, 2.0, 2.15, 5.15), 0.07, here, a, 0.06)
    writing(c, "relief", -2.0, 2.0, 4.95, 12, here, a, 0.04)
    for r0, r1, out in ((0.55, 0.42, 0.12), (0.34, 0.22, 0.16), (0.13, 0.03, 0.18)):
        loop(c, "relief", circle(r0, -6.6, 5.2, 18), circle(r1, -6.6, 5.2, 18), here, a, out)
    writing(c, "relief", -9.4, -8.0, 7.2, 9, here, a, 0.035)
    writing(c, "relief", -7.3, -5.95, 7.2, 5, here, a, 0.035)


def west_face(c):
    at, a = (0, -Y), -90
    here = (*at, 0)
    blind_arches(c, at, a, [-6.15, -4.8, -3.45, -1.55, 1.55, 3.45, 4.8, 6.15], 7.5)
    slit(c, at, a, 0, 6.0, 0.4, 1.7, cap=False)
    frame(c, "trim", box2(-0.72, 5.5, 0.72, 8.2), 0.12, here, a, 0.16)
    for s in (-1, 1):
        teeth(c, "relief", [(s * 0.45, 5.7), (s * 0.45, 8.05)], 0.3, 0.2, here, a, 0.1)
    teeth(c, "relief", [(-0.55, 7.95), (0.55, 7.95)], 0.24, 0.2, here, a, 0.1, 1)
    # մուտքը՝ ուղղանկյուն, լայն քիվով
    c.cuts["walls"].append(c._slot(*at, 0.3, a, 1.35, 2.7, 0.6, False))
    c.solid["wood"].append(c._slot(*at, 0.28, a, 1.39, 2.74, 0.75, False, front=-0.35))
    frame(c, "trim", box2(-0.95, 0.3, 0.95, 3.25), 0.24, here, a, 0.18)
    front_cap = ((-1.25, 3.3, 1.25, 3.7, 0.2), (-1.4, 3.68, 1.4, 3.86, 0.3), (-1.5, 3.84, 1.5, 4.05, 0.42))
    for x0, z0, x1, z1, out in front_cap:
        bar(c, "trim", x0, z0, x1, z1, here, a, out)
    teeth(c, "relief", [(-1.15, 3.5), (1.15, 3.5)], 0.26, 0.2, here, a, 0.25, 1)
    panel(c, 2.5, 3.0, 0.75, 1.3, here, a)
    panel(c, -2.5, 3.0, 0.5, 0.7, here, a)
    eyebrow(c, at, a, 0, 11.2, 0.3, 1.0)
    for z0, z1, out in ((-0.1, 0.1, 1.2), (0.08, 0.3, 0.9)):
        bar(c, "base", -1.6, z0, 1.6, z1, here, a, out)


def dome(c):
    """Տասներկունիստ թմբուկը՝ եռակի սյուներով, և հովանոցաձև վեղարը։"""
    c.box("walls", 0, 0, 7.9, 7.9, 11.5, 14.6)
    for d, z0, z1 in ((0.28, 14.45, 14.7), (0.42, 14.68, 14.95), (0.22, 14.93, 15.2)):
        c.drum("trim", R + d, 24, z0, z1)
    c.drum("aged_drum", R, 12, 14.4, VALLEY)
    umbrella(c, (0, 0), R, 12, VALLEY, PEAK, APEX, "aged_drum")
    for k in (-3.1, 0, 3.1):
        c.columns(0, 0, R + (0.05 if not k else -0.02), 12, 15.2, VALLEY - 0.3, 0.12, "relief", 15 + k, 8)
        for z0, z1, r in ((15.2, 15.5, 0.18), (17.3, 17.45, 0.15), (VALLEY - 0.75, VALLEY - 0.6, 0.16)):
            c.columns(0, 0, R + (0.05 if not k else -0.02), 12, z0, z1, r, "relief", 15 + k, 8)
    c.columns(0, 0, R, 12, VALLEY - 0.5, VALLEY - 0.1, 0.34, "relief", 15, 8)
    flat = R * math.cos(math.radians(15))
    for i in range(0, 12, 3):
        a = 30 * i
        at = (flat * math.cos(math.radians(a)), flat * math.sin(math.radians(a)))
        slit(c, at, a, 0, 16.2, 0.34, 1.9, "aged_drum", False)
        frame(c, "relief", box2(-0.34, 16.0, 0.34, 18.35), 0.11, (*at, 0), a, 0.09)
    ball(c, 0, 0, APEX + 0.15, 0.28)
    c.cross(0, 0, APEX + 0.32, 1.7)


def marmashen():
    c = Church((0.86, 0.66, 0.52), (0.76, 0.60, 0.50), roof=(0.80, 0.67, 0.58), masonry="aged", nudge=0.0006)
    register(c, EXTRA)
    church(c)
    ruin(c)
    chapel(c)
    standing(c, 9.5, -14.5, 1.0, 2.6, -90, 0.6, "red_stone", "red_stone", "red_stone")
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Մարմաշենի վանքի մոդելը, գլխավորը՝ Կաթողիկեն. կանչում է churches.py-ը։
