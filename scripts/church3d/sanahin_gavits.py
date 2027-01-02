"""Սանահինի երկու գավիթը՝ եռանավը կամարաշար ճակատով (1211) և քառասյունը՝ լայն երդիկով (1181)։"""
from carved import panel, standing
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2
from vank import ball, slit, spot
from weave import eyebrow, tent

WALL = "mixed_gavit"
WEST = -26.7
NAVES = ((-26.0, -19.6, 4.9, 3.7), (-19.6, -15.0, 4.9, 2.9), (-15.0, -10.4, 4.9, 2.9))  # եզրերը, քիվը, ճակտոնի բարձրությունը
ARCHES = ((-24.55, 2.1), (-21.75, 2.1), (-18.95, 1.95), (-16.3, 1.95), (-13.65, 1.95), (-11.35, 1.5))  # կամարների կենտրոնը և լայնությունը


def north_gavit(c):
    """Սուրբ Աստվածածնի գավիթը՝ երեք զուգահեռ երկթեք տանիք, արևմուտքից՝ վեց կամար հաստ սյուների վրա։"""
    c.prism("base", rect(-18.2, -18, 15.6, 17.4)(0.35), -0.3, 0.05)
    c.box(WALL, -18.2, -18, 15.6, 17.4, 0, 4.9)
    for x0, x1, eave, rise in NAVES:
        mid = (x0 + x1) / 2
        pitched(c, (x1 - x0) / 2, eave, rise, WEST, -9.3, "y", mid, 0.02, 0.14, 0.2, "trim", WALL, ribs=0.85)
        ball(c, mid, WEST, eave + rise + 0.3, 0.16, "trim")
    at, a = (-18.2, WEST), -90
    here = (*at, 0)
    for x, w in ARCHES:
        u = x + 18.2  # նայողի համար աջը հարավն է
        spring = 2.7
        px, py = spot(at, a, u)
        c.cuts[WALL].append(c._slot(px, py, 0.1, a, w, spring + w / 2 - 0.1, 2.2))
        c.solid["dark"].append(c._slot(px, py, 0.08, a, w + 0.02, spring + w / 2 - 0.06, 2.4, front=-2.0))
        band(c, "trim", px, py, spring, a, w + 0.04, 0.26, 0.17, 15)
        band(c, "trim", px, py, spring, a, w + 0.62, 0.1, 0.1, 15)
    for left, right in zip(ARCHES, ARCHES[1:]):  # կամարների միջև կարճ ու հաստ սյուները
        x = (left[0] + left[1] / 2 + right[0] - right[1] / 2) / 2
        c.drum("trim_ring", 0.4, 12, 0.5, 2.3, x, WEST + 0.1)
        for r, z0, z1 in ((0.62, 0, 0.35), (0.52, 0.35, 0.55), (0.47, 2.2, 2.32), (0.58, 2.32, 2.75)):
            c.box("trim", x, WEST + 0.1, 2 * r, 2 * r, z0, z1)
    for x0, x1, eave, rise in NAVES:
        u = (x0 + x1) / 2 + 18.2
        eyebrow(c, at, a, u, eave + 0.35 * rise - 0.3, 0.3, 1.25, WALL, 0.28, 0.17)
    grand_khachkar(c, -24.5)
    standing(c, -10.9, WEST - 0.55, 1.0, 2.5, -90, 0.5, "trim", "red_stone", "red_stone")
    side, turn = (-26.0, -18), 180
    for u in (-5, 0, 5):
        slit(c, side, turn, u, 3.0, 0.3, 1.0, WALL)
    door = (-23.9, -9.3)  # հյուսիսային նավի դուռը՝ եկեղեցու կողքից
    c.cuts[WALL].append(c._slot(*door, 0, 90, 1.7, 2.6, 1.6))
    c.solid["dark"].append(c._slot(*door, -0.02, 90, 1.72, 2.62, 1.8, front=-1.4))
    band(c, "trim", *door, 1.75, 90, 1.74, 0.2, 0.14, 15)


def grand_khachkar(c, x):
    """Գրիգոր Տուտեորդու խաչքարը (1184)՝ կամարազարդ բարձր պատվանդանի վրա։"""
    y = WEST - 0.75
    at, a = (x, y - 0.5, 0), -90
    c.box("trim", x, y, 2.5, 1.0, 0, 1.55)
    for k, z0, z1 in ((0.18, -0.02, 0.3), (0.1, 1.35, 1.52), (0.22, 1.49, 1.68)):
        c.box("trim", x, y, 2.5 + 2 * k, 1.0 + 2 * k, z0, z1)
    for i in range(4):
        u = -0.9 + 0.6 * i
        front(c, "stone_plate", box2(u - 0.2, 0.36, u + 0.2, 1.06), *at, a, 0.03)
        band(c, "relief", x + u, y - 0.5, 1.03, a, 0.4, 0.05, 0.09, 20)
    for i in range(5):
        bar(c, "relief", -1.27 + 0.6 * i, 0.34, -1.13 + 0.6 * i, 1.05, at, a, 0.08)
    c.box("red_stone", x, y + 0.1, 1.25, 0.36, 1.66, 4.45)
    face = (x, y - 0.08, 0)
    panel(c, 0, 1.8, 1.17, 2.5, face, a, "red_stone", "braid", 0.05)
    bar(c, "red_stone", -0.7, 4.3, 0.7, 4.55, face, a, 0.2)


def south_gavit(c):
    """Ամենափրկչի գավիթը՝ խաչվող երկթեք տանիքներով, մեջտեղում՝ լայն կոնաձև երդիկ, անկյուններում՝ վրաններ։"""
    x, y, hx, hy = -1.7, -18.6, 7.6, 7.1
    c.prism("base", rect(x, y, 2 * hx, 2 * hy)(0.3), -0.3, 0.05)
    c.box(WALL, x, y, 2 * hx, 2 * hy, 0, 4.9)
    for k in (-1, 1):  # թևերը
        pitched(c, 4.7, 4.9, 2.9, *sorted((y + k * 2, y + k * hy)), "y", x, 0.05, 0.14, 0.2, "trim", WALL, ribs=0.85)
        pitched(c, 4.5, 4.87, 2.9, *sorted((x + k * 2, x + k * hx)), "x", y, 0.05, 0.14, 0.2, "trim", WALL, ribs=0.85)
        for j in (-1, 1):
            tent(c, x + k * 6.1, y + j * 5.7, 1.45, 4.4, 5.25, 0.8, WALL)
            tent(c, x + k * 3.5, y + j * 3.5, 1.5, 4.8, 7.1, 0.9, WALL)
    c.drum(WALL, 4.1, 24, 6, 8.0, x, y)
    c.drum("trim", 4.22, 24, 7.85, 8.05, x, y)
    c.cone("roof_red", 4.5, 28, 8.0, 2.6, x, y, top=1.75)
    c.drum("trim", 1.9, 24, 10.45, 10.68, x, y)
    c.drum("dark", 1.0, 16, 10.6, 10.72, x, y)
    for i in range(30):  # երդիկի կողերը
        c.solid["rib"].append(f"(box(3.55,0.1,0.14) | rot(0,43.4,0) | move(3.16,0,9.36) | rot(0,0,{i * 12}) | move({x},{y},0))")
    west, a = (x, y - hy), -90
    eyebrow(c, west, a, 0, 5.1, 0.32, 1.3, WALL, 0.26, 0.16)
    for u in (-4.6, 4.6):
        slit(c, west, a, u, 2.3, 0.28, 0.9, WALL)
    south = (x + hx, y)
    for u in (-3.4, 3.4):
        slit(c, south, 0, u, 2.6, 0.3, 1.1, WALL)
    eyebrow(c, south, 0, 0, 4.9, 0.32, 1.3, WALL, 0.26, 0.16)

# Ինչ է անում այս ֆայլը. Սանահինի երկու գավիթը և Տուտեորդու խաչքարը. կանչում է sanahin.py-ը։
