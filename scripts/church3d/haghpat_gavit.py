"""Հաղպատի մեծ գավիթը (ժամատունը)՝ ցածր տանիքով, մեջտեղում՝ սյունազարդ երդիկով, արևմուտքում՝ քանդակազարդ շքամուտքով։"""
from carved import panel, writing
from church_details import front, khachkar_cross
from church_kit import n, rect
from ornaments import bar, box2, circle, loop
from vank import lantern, portal, register, slit
from weave import arch_path, eyebrow, shaft, weave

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
    for d, z0, z1 in ((0.3, 0, 0.18), (0.22, 0.18, 0.32), (0.14, 0.32, 0.44), (0.19, 0.44, 0.52)):  # պատի ներքևի գոտիները
        c.prism("base", rect(MID, y, WIDE, LONG)(d), z0 - 0.01, z1)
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
    here = (*at, 0)
    for k in (-6.4, 6.1):
        eyebrow(c, at, a, k, 3.9, 0.34, 1.7, wall, 0.5, 0.17, 0.14)
    for k, z, w, h in ((-7.7, 1.0, 0.55, 1.1), (-4.9, 1.1, 0.6, 1.2), (-4.1, 1.0, 0.42, 0.85), (5.0, 0.9, 0.6, 1.2), (5.75, 1.0, 0.42, 0.9), (7.9, 1.1, 0.5, 1.0)):
        panel(c, k, z, w, h, here, a)
    for k, top in ((-6.6, 2.9), (6.9, 2.9), (-4.9, 3.1), (5.6, 3.2)):
        writing(c, "relief", k - 0.8, k + 0.8, top, 4, here, a, 0.03)
    x = MID + 1.0  # շքամուտքը մի քիչ դեպի հարավ է
    gate(c, (x, west), a, wall)


def gate(c, at, a, wall):
    """Գավթի շքամուտքը՝ իրար մեջ դրված կամարներ, լայն հյուսկեն գոտի, կողքերին՝ խորշիկներով որմնասյուներ։"""
    here, low = (*at, 0), 2.75  # կամարների սկիզբը
    ring = lambda w, thick, out, stone: (w, low - 0.3 + w / 2, thick, out, stone)
    portal(c, at, a, 0, (
        ring(6.1, 0.2, 0.3, "trim"), ring(5.66, 0.14, 0.2, "trim"), ring(5.4, 0.72, 0.05, "stone_plate"), ring(3.94, 0.16, 0.26, "trim"),
        ring(3.6, 0.2, 0.14, "trim"), ring(3.2, 0.12, 0.24, "trim"), ring(2.9, 0.34, 0.1, "trim"),
    ), (1.7, 2.35), 0.3, wall)
    weave(c, "relief", arch_path(4.68, low, 0.4), 0.66, 0.22, here, a, 0.13, 0.034, 2)
    front(c, "stone_plate", [(px, low + pz) for px, pz in circle(1.1, 0, 0, 24)[:13]], *here, a, 0.05)
    bar(c, "trim", -1.16, 2.62, 1.16, 2.78, here, a, 0.2)
    bar(c, "relief", -0.3, 2.85, 0.3, 3.68, here, a, 0.075)
    writing(c, "braid", -0.26, 0.26, 3.6, 4, here, a, 0.09, 0.1)
    for s in (-1, 1):
        shaft(c, at, a, s * 1.53, 0.42, 2.75, 0.09)
        loop(c, "relief", circle(0.17, s * 1.03, 0.62, 12), circle(0.1, s * 1.03, 0.62, 12), here, a, 0.16)
        pilaster(c, here, a, s * 2.98)
        for z0, z1, out in ((0.0, 0.2, 0.72), (0.2, 0.3, 0.64), (0.3, 0.4, 0.54), (0.4, 0.46, 0.6)):  # շքամուտքի երկու կողմի քարե նստարանը
            bar(c, "base", s * 1.05, z0, s * 3.9, z1, here, a, out)
    for k in (-0.43, 0.43):  # դռան երկու փեղկը՝ քանդակազարդ
        leaf = (at[0], at[1] + 0.4, 0)
        x = k * -1 / abs(k)
        bar(c, "panel", k - 0.36, 0.42, k + 0.36, 2.55, leaf, a, 0.03)
        weave(c, "wood", [(k, 1.75), (k, 2.5)], 0.6, 0.19, leaf, a, 0.06, 0.02, 2)
        front(c, "wood", [(k + px * 0.8, 0.75 + pz) for px, pz in khachkar_cross(0.62)], *leaf, a, 0.06)
        loop(c, "dark", circle(0.07, k + x * 0.24, 1.5, 10), circle(0.045, k + x * 0.24, 1.5, 10), leaf, a, 0.08)
    bar(c, "wood", -0.04, 0.35, 0.04, 2.6, (at[0], at[1] + 0.4, 0), a, 0.07)


def pilaster(c, here, a, x):
    """Կողքի որմնասյունը՝ իրար վրա շարված շրջանակներով, ներքևում՝ բրգաձև քարով, վերևում՝ խեցիով։"""
    bar(c, "trim", x - 0.36, 0.45, x + 0.36, 2.9, here, a, 0.2)
    for z0, z1 in ((1.25, 2.05), (2.17, 2.62)):
        loop(c, "stone_plate", box2(x - 0.28, z0, x + 0.28, z1), box2(x - 0.19, z0 + 0.09, x + 0.19, z1 - 0.09), here, a, 0.28)
    for k, out in ((0.26, 0.25), (0.18, 0.3), (0.09, 0.35)):
        front(c, "stone_plate", box2(x - k, 0.86 - k, x + k, 0.86 + k), *here, a, out)
    for z in (1.14, 2.07, 2.68):
        bar(c, "trim", x - 0.4, z, x + 0.4, z + 0.09, here, a, 0.27)
    front(c, "stone_plate", [(x + px, 2.77 + pz) for px, pz in circle(0.26, 0, 0, 16)[:9]], *here, a, 0.3)

# Ինչ է անում այս ֆայլը. Հաղպատի գավիթն ու շքամուտքը. կանչում է haghpat.py-ը։
