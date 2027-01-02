"""Հաղպատի մեծ գավիթը (ժամատունը)՝ ցածր տանիքով, մեջտեղում՝ սյունազարդ երդիկով, արևմուտքում՝ քանդակազարդ շքամուտքով։"""
from carved import panel, writing
from church_details import front
from church_kit import n, rect
from ornaments import bar, box2
from vank import lantern, portal, register, slit

X0, X1, LONG, TOP = -13.2, 5.5, 15.0, 7.2  # հյուսիսի և հարավի պատերը, երկարությունը, քիվը
MID, WIDE = (X0 + X1) / 2, X1 - X0


def hipped(c, x, y, sx, sy, z, tx, ty, rise):
    """Չորսթեք ցածր տանիք՝ վերևում կտրած։"""
    low = ",".join(f"({n(a)},{n(b)})" for a, b in rect(x, y, sx, sy)(0))
    high = ",".join(f"({n(a)},{n(b)})" for a, b in rect(x, y, tx, ty)(0))
    c.solid["roof"].append(f"loft([({n(z)},[{low}]),({n(z + rise)},[{high}])])")


def gavit(c, east):
    west = east - LONG
    y = (east + west) / 2
    wall = "mixed_gavit"
    register(c, {wall: (0.80, 0.76, 0.71)})
    c.steps(rect(MID, y, WIDE, LONG), 2, 0.2, 0.3)
    c.box(wall, MID, y + 0.2, WIDE, LONG + 0.4, 0, TOP)
    c.prism("base", rect(MID, y, WIDE, LONG)(0.14), 0, 0.55)
    for d, z0, z1 in ((0.12, TOP - 0.35, TOP - 0.1), (0.3, TOP - 0.12, TOP + 0.12)):
        c.prism("trim", rect(MID, y, WIDE, LONG)(d), z0, z1)
    hipped(c, MID, y, WIDE + 0.8, LONG + 0.8, TOP + 0.1, 9.4, 8.6, 1.3)
    c.box(wall, MID, y, 9, 8.2, 7.5, 9.1)
    c.prism("trim", rect(MID, y, 9, 8.2)(0.16), 8.95, 9.15)
    hipped(c, MID, y, 9.6, 8.8, 9.12, 2.9, 2.9, 1.5)
    lantern(c, (MID, y), 10.4, 1.35, 6, 2.0, 2.3)
    facade(c, wall, west)
    for a, at in ((0, (X1, y)), (180, (X0, y))):
        for u in (-4, 4):
            slit(c, at, a, u, 4.0, 0.35, 1.5, wall, False)


def facade(c, wall, west):
    at, a = (MID, west), -90
    u = 1.0  # շքամուտքը մի քիչ դեպի հարավ է
    portal(c, at, a, u, (
        (6.0, 6.1, 0.3, 0.24, "trim"), (5.35, 5.75, 0.72, 0.1, "braid"), (3.9, 5.0, 0.24, 0.2, "trim"),
        (3.3, 4.6, 0.3, 0.12, "relief"), (2.55, 4.15, 0.24, 0.22, "trim"),
    ), (1.5, 2.5), 0.25, wall)
    x = MID + u
    here = (x, west, 0)
    front(c, "stone_plate", box2(-1.02, 2.95, 1.02, 3.1), *here, a, 0.16)
    for k in (-0.37, 0.37):  # դռան երկու փեղկը
        for z in (0.4, 1.15, 1.9):
            front(c, "panel", box2(k - 0.27, z, k + 0.27, z + 0.6), x, west + 0.4, 0, a, 0.04)
    for s in (-1, 1):  # կամարի կրունկների գնդիկավոր խոյակները
        for z in (1.7, 2.6, 3.2):
            bar(c, "relief", s * 2.95 - 0.22, z, s * 2.95 + 0.22, z + 0.28, here, a, 0.32)
    for k in (-6.4, 6.1):
        slit(c, at, a, k, 4.0, 0.34, 1.5, wall, False)
        bar(c, "relief", k - 0.6, 5.55, k + 0.6, 5.72, (*at, 0), a, 0.12)
    for k, z, w, h in ((-7.7, 1.0, 0.55, 1.1), (-4.1, 1.1, 0.6, 1.2), (5.0, 0.9, 0.6, 1.2), (7.9, 1.1, 0.5, 1.0)):
        panel(c, k, z, w, h, (*at, 0), a)
    for k, top in ((-6.6, 2.9), (6.9, 2.9)):
        writing(c, "relief", k - 0.8, k + 0.8, top, 4, (*at, 0), a, 0.03)

# Ինչ է անում այս ֆայլը. Հաղպատի գավիթն ու շքամուտքը. կանչում է haghpat.py-ը։
