"""Սաղմոսավանքի գրատունը (1255)՝ խաչաձև պատուհանով, խաչքարերի շարքերով, զանգակատնով, և կողքի փոքր մատուռը։"""
from carved import panel
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2, circle, frame, loop
from saghmosavank_side import porch
from vank import lantern, spot
from weave import eyebrow

LIBRARY = (10.9, -6.5, 4.2, 7.1)


def trefoil_cross(c, z, at, a):
    """Ճակատի մեծ խաչը՝ կրկնակի գծով թևերով, ծայրերին՝ երեքական օղակներ, ներքևում՝ խաչաձև պատուհանի շրջանակը։"""
    low, mid, top, wide = z + 1.5, z + 2.55, z + 3.2, 0.95
    for k in (-0.085, 0.085):
        bar(c, "relief", k - 0.05, low, k + 0.05, top, at, a, 0.15)
        bar(c, "relief", -wide, mid + k - 0.05, wide, mid + k + 0.05, at, a, 0.14)
    for u, v in ((0, top + 0.12), (-wide - 0.12, mid), (wide + 0.12, mid)):
        for dx, dz in ((0, 0.14), (-0.14, 0), (0.14, 0), (0, -0.14)):
            loop(c, "relief", circle(0.13, u + dx, v + dz, 8), circle(0.06, u + dx, v + dz, 8), at, a, 0.13)
    cross = lambda d: [(px, z + pz) for px, pz in ((-0.5 - d, -d), (0.5 + d, -d), (0.5 + d, 0.5 - d), (0.95 + d, 0.5 - d), (0.95 + d, 1.0 + d), (0.5 + d, 1.0 + d), (0.5 + d, 1.45 + d), (-0.5 - d, 1.45 + d), (-0.5 - d, 1.0 + d), (-0.95 - d, 1.0 + d), (-0.95 - d, 0.5 - d), (-0.5 - d, 0.5 - d))]
    loop(c, "relief", cross(0.12), cross(0), at, a, 0.13)  # խաչաձև շրջանակը


def khachkars(c, at):
    """Պատի մեջ շարված վարդագույն խաչքարերը՝ ինչպես լուսանկարում են։"""
    for u, z, w, h in ((-3.55, 4.75, 0.6, 1.0), (-2.85, 4.7, 0.6, 1.1), (-2.15, 4.75, 0.6, 1.0), (-1.45, 4.75, 0.6, 1.0), (2.95, 4.7, 0.5, 0.9), (3.55, 4.7, 0.5, 0.9), (1.8, 6.75, 0.5, 0.95)):
        panel(c, u, z, w, h, at, -90)
    for u, z in ((-3.0, 3.15), (-1.98, 3.15), (2.15, 4.6)):
        panel(c, u, z, 0.68, 1.15, at, -90)
        if u < 0:
            for s in (-1, 1):
                bar(c, "trim", u + s * 0.42 - 0.06, z - 0.05, u + s * 0.42 + 0.06, z + 0.85, at, -90, 0.13)
            band(c, "trim", *spot(at, -90, u), z + 0.84, -90, 0.72, 0.12, 0.13, 18)


def library(c):
    x, y, hx, hy = LIBRARY
    part = "mixed_library"
    for d, z0, z1 in ((0.45, -0.3, 0.05), (0.18, 0.05, 0.35)):
        c.prism("base", rect(x, y, 2 * hx, 2 * hy)(d), z0, z1)
    c.box(part, x, y, 2 * hx, 2 * hy, 0, 7.0)
    pitched(c, hx, 7.0, 2.7, y - hy, y + hy, "y", x, 0.2, 0.14, 0.2, "trim", part, ribs=0.75)
    c.drum("trim", 1.95, 8, 8.5, 9.1, x, y - hy + 1.95)
    lantern(c, (x, y - hy + 1.95), 8.95, 1.65, 8, 2.4, 2.1, "trim_bell", 1.0, 0.19)
    west, east = (x, y - hy), (x, y + hy)
    here = (*west, 0)
    porch(c, west, -90, 0, 2.9, 0.95, 2.35, 4.35, 0.95, part)
    c.cuts[part].append(c._slot(*west, 0.2, -90, 1.35, 2.1, 0.4, False))
    c.solid["wood_light"].append(c._slot(*west, 0.18, -90, 1.39, 2.14, 0.6, False, front=-0.28))
    for u in (-0.33, 0.33):  # դռան երկաթե խաչերն ու ձողերը
        bar(c, "metal", u - 0.03, 1.35, u + 0.03, 2.0, here, -90, -0.24)
        bar(c, "metal", u - 0.15, 1.72, u + 0.15, 1.78, here, -90, -0.24)
        loop(c, "metal", circle(0.13, u, 1.28, 8), circle(0.08, u, 1.28, 8), here, -90, -0.24)
        for z in (0.45, 1.05):
            bar(c, "metal", u - 0.27, z, u + 0.27, z + 0.05, here, -90, -0.24)
    c.box("base", west[0], west[1] - 0.6, 1.7, 1.5, -0.1, 0.2)
    eyebrow(c, west, -90, 0, 4.75, 0.3, 1.2, part, 0.05, 0.1, 0.13, cross=True)
    trefoil_cross(c, 4.6, here, -90)
    khachkars(c, here)
    eyebrow(c, east, 90, -0.6, 5.3, 0.26, 1.0, part, 0.2, 0.12)
    eyebrow(c, east, 90, 0.9, 2.6, 0.24, 0.5, part, 0.06, 0.12)
    frame(c, "trim", box2(0.68, 2.45, 1.12, 3.2), 0.12, (*east, 0), 90, 0.1)
    for u in (-4.0, 2.2):
        eyebrow(c, (x + hx, y), 0, u, 3.6, 0.3, 1.2, part, 0.22, 0.13)
    chapel(c, part)


def chapel(c, part):
    """Եկեղեցու և գրատան արանքի փոքր մատուռը։"""
    c.box(part, 8.2, 2.35, 3.8, 3.7, 0, 3.6)
    c.prism("base", rect(8.2, 2.35, 3.8, 3.7)(0.15), -0.2, 0.3)
    pitched(c, 1.9, 3.6, 1.7, 0.5, 4.2, "y", 8.2, 0.16, 0.12, 0.2, "trim", part, ribs=0.7)
    eyebrow(c, (8.2, 4.2), 90, 0, 2.2, 0.24, 0.95, part, 0.14, 0.11, 0.12, cross=True)
    front(c, "trim", box2(-0.34, 2.04, 0.34, 2.18), 8.2, 4.2, 0, 90, 0.1)

# Ինչ է անում այս ֆայլը. Սաղմոսավանքի գրատունն ու փոքր մատուռը. կանչում է saghmosavank.py-ը։
