"""Սաղմոսավանքի գավիթը՝ հյուսված զարդերով շքամուտքով և երդիկի զանգատեղով, և գրատունը՝ իր զանգակատնով։"""
from carved import panel
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2, frame, relief_cross
from vank import gabled_hall, lantern, portal, skylight, slit

GAVIT = (-1.4, -13.65, 8.1, 7.6)  # կենտրոնը և կես չափերը
LIBRARY = (10.9, -6.5, 4.2, 7.1)


def pointed(w, h, x=0.0, z=0.0, rise=0.95):
    """Սրածայր կամարի եզրագիծը. `h`՝ մինչև ծայրը։"""
    k = w / 2
    spring = z + h - k * rise
    arc = [(1, 0), (0.97, 0.3), (0.86, 0.55), (0.66, 0.75), (0.36, 0.9), (0, 1)]
    right = [(x + k * u, spring + k * rise * v) for u, v in arc]
    return [(x - k, z), (x + k, z)] + right + [(2 * x - u, v) for u, v in right[-2::-1]]


def gavit(c):
    x, y, hx, hy = GAVIT
    part = "mixed_gavit"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    gabled_hall(c, x, y, hx, hy, 7.2, 2.7, part, ribs=1.1)
    skylight(c, x, y, 3.2, 10.0, 0.5, 2.0)
    lantern(c, (x, y), 12.2, 1.05, 6, 1.7, 1.9, "trim", 0.9, 0.15)
    west = (x, y - hy)
    here = (*west, 0)
    # շքամուտքը՝ ուղղանկյուն շրջանակ, սրածայր խորշ՝ հյուսված զարդով, ներսում՝ կլոր կամար
    frame(c, "trim", box2(-2.15, 0.25, 2.15, 6.35), 0.3, here, -90, 0.2)
    frame(c, "relief", box2(-1.85, 0.25, 1.85, 6.05), 0.22, here, -90, 0.12)
    front(c, "lattice", pointed(3.1, 5.2, 0, 0.25), *here, -90, 0.07)
    c.cuts["lattice"].append(c._slot(*west, 0, -90, 2.0, 3.72, 0.5))
    frame(c, "braid", pointed(3.1, 5.2, 0, 0.25), 0.16, here, -90, 0.13)
    portal(c, west, -90, 0, ((2.5, 3.7, 0.24, 0.26, "trim"), (2.05, 3.45, 0.22, 0.16, "relief")), (1.45, 2.5), 0.25, part)
    panel(c, 0, 6.9, 0.95, 1.3, here, -90)
    for u, z, w, h in ((-2.9, 6.0, 0.7, 1.1), (2.9, 6.0, 0.6, 0.9)):
        panel(c, u, z, w, h, here, -90)
    south = (x + hx, y)
    for u in (-5.3, -3.6):  # հարավի պատի խաչքարերով խորշերը
        panel(c, u, 1.3, 1.2, 2.4, (*south, 0), 0)
        band(c, "trim", south[0], south[1] + u, 3.2, 0, 1.4, 0.2, 0.2)
    for u in (-3.4, 3.4):
        slit(c, (x - hx, y), 180, u, 4.6, 0.32, 1.4, part)
    relief_cross(c, "relief", 0, 5.2, 1.5, (x - hx, y, 0), 180)


def library(c):
    x, y, hx, hy = LIBRARY
    part = "mixed_library"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    c.box(part, x, y, 2 * hx, 2 * hy, 0, 7.0)
    pitched(c, hx, 7.0, 2.7, y - hy, y + hy, "y", x, 0.2, 0.14, 0.2, "trim", part, ribs=1.0)
    lantern(c, (x, y - hy + 1.75), 8.9, 1.65, 8, 2.4, 2.1, "trim_bell", 1.0, 0.17)
    west, east = (x, y - hy), (x, y + hy)
    here = (*west, 0)
    # մուտքի փոքր սրահը՝ երկթեք ծածկով
    portal(c, west, -90, 0, ((2.5, 3.1, 0.32, 0.5, "trim"),), (1.35, 2.1), 0.2, part)
    front(c, "trim", [(-1.5, 2.5), (-1.28, 2.5), (-1.28, 3.1), (0, 4.05), (1.28, 3.1), (1.28, 2.5), (1.5, 2.5), (1.5, 3.25), (0, 4.4), (-1.5, 3.25)], *here, -90, 0.55)
    relief_cross(c, "relief", 0, 6.0, 2.0, here, -90, 0.12)
    slit(c, west, -90, 0, 4.75, 0.34, 1.0, part, False)
    frame(c, "relief", box2(-0.5, 4.7, 0.5, 5.8), 0.14, here, -90, 0.09)
    for u in (-2.9, -2.0, 2.3):
        panel(c, u, 3.2 if u < 0 else 4.5, 0.7, 1.15, here, -90)
    slit(c, east, 90, -0.6, 5.3, 0.3, 1.1, part)
    for u in (-2.4, 1.4):
        slit(c, (x + hx, y), 0, u * 1.6, 3.6, 0.32, 1.3, part)
    # արևելյան փոքր մատուռը՝ եկեղեցու և գրատան արանքում
    c.box(part, 8.2, 2.35, 3.8, 3.7, 0, 3.6)
    pitched(c, 1.9, 3.6, 1.7, 0.5, 4.2, "y", 8.2, 0.16, 0.12, 0.2, "trim", part, ribs=1.0)
    slit(c, (8.2, 4.2), 90, 0, 2.2, 0.28, 0.9, part)
    bar(c, "trim", -0.45, 2.75, 0.45, 2.9, (8.2, 4.2, 0), 90, 0.1)

# Ինչ է անում այս ֆայլը. Սաղմոսավանքի գավիթն ու գրատունը. կանչում է saghmosavank.py-ը։
