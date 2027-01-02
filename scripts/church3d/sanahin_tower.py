"""Սանահինի զանգակատունը (13-րդ դար)՝ եռահարկ, չորս ճակտոնով, վեցասյուն զանգատեղով, արևմուտքից՝ մեծ կարմիր խաչով։"""
import math

from carved import panel
from church_details import front, khachkar_cross, order
from church_kit import n, rect
from haghpat_grigor import ogive, pointed
from ornaments import bar, box2, frame, rhomb
from vank import ball, gabled_hall, slit, spot
from weave import eyebrow, shaft, weave

X, Y, H = -29.5, -27.6, 3.5
WALL, EAVE, RISE = "mixed_tower", 12.6, 2.4


def tower(c):
    c.prism("base", rect(X, Y, 2 * H, 2 * H)(0.25), -0.3, 0.25)
    gabled_hall(c, X, Y, H, H, EAVE, RISE, WALL, ribs=0.8)
    for px, py in ((X, Y - H), (X, Y + H), (X - H, Y), (X + H, Y)):
        ball(c, px, py, EAVE + RISE + 0.28, 0.2, "trim")
    belfry(c)
    west_face(c)
    north, turn = (X - H, Y), 180
    c.door(X - H + 0.24, Y - 1.5, turn, 0.8, 1.7, 0.1, WALL)
    for u, z, w, h in ((0.3, 8.9, 0.28, 0.9), (0.2, 11.6, 0.75, 1.1)):
        eyebrow(c, north, turn, u, z, w, h, WALL, 0.2, 0.14, 0.1)
    for at, a in (((X, Y + H), 90), ((X + H, Y), 0)):
        eyebrow(c, at, a, 0, 11.4, 0.8, 1.25, WALL, 0.22, 0.16, 0.12)
        frame(c, "trim", box2(-0.85, 11.1, 0.85, 13.0), 0.12, (*at, 0), a, 0.1)
        slit(c, at, a, 0.3, 8.2, 0.28, 0.9, WALL)


def belfry(c):
    """Վեց սյունով զանգատեղը՝ կարմիր գոտիով և կարմիր վեղարով։"""
    z, r = EAVE + RISE - 0.5, 1.5
    c.drum(WALL, r + 0.05, 12, z - 1.6, z + 0.3, X, Y)
    c.drum("trim", r + 0.2, 12, z + 0.28, z + 0.52, X, Y)
    c.columns(X, Y, r * 0.84, 6, z + 0.5, z + 2.6, 0.18, "trim", 30, 8)
    for z0, z1 in ((z + 0.5, z + 0.72), (z + 2.3, z + 2.62)):
        c.columns(X, Y, r * 0.84, 6, z0, z1, 0.28, "trim", 30, 8)
    c.drum("mixed_round", r, 12, z + 2.55, z + 3.75, X, Y)
    for i in range(6):
        t = math.radians(60 * i)
        c.cuts["mixed_round"].append(c._slot(X + r * math.cos(t), Y + r * math.sin(t), z + 2.2, 60 * i, 0.95, 0.95, r * 0.75))
    c.drum("red_stone", r + 0.05, 12, z + 3.3, z + 3.6, X, Y)
    c.drum("trim", r + 0.16, 12, z + 3.7, z + 3.92, X, Y)
    c.cone("roof_red", r + 0.32, 18, z + 3.9, 2.7, X, Y)
    for i in range(18):
        c.solid["rib"].append(f"(box(3.0,0.08,0.1) | rot(0,{n(math.degrees(math.atan2(2.7, r + 0.32)))},0) | move({n((r + 0.32) * 0.54)},0,{n(z + 5.17)}) | rot(0,0,{20 * i}) | move({X},{Y},0))")
    ball(c, X, Y, z + 6.65, 0.2, "trim")
    c.cross(X, Y, z + 6.8, 1.3)


def west_face(c):
    at, a = (X, Y - H), -90
    here = (*at, 0)
    cross(c, here, a)
    eyebrow(c, at, a, 1.1, 8.0, 0.6, 1.1, WALL, 0.14, 0.18, 0.14)
    for u, z in ((-1.95, 7.7), (2.45, 7.9)):  # քարով փակված պատուհանները
        front(c, "stone_plate", [(u + px, z + pz) for px, pz in pointed(0.6, 1.0, 0.1)], *here, a, 0.03)
        ogive(c, "trim", 0.6, 1.0, z, 0.14, here, a, 0.12, 0.1)
    eyebrow(c, at, a, -0.35, 11.5, 0.75, 1.0, WALL, 0.18, 0.15, 0.1)
    panel(c, 0.3, 13.2, 0.55, 0.65, here, a)
    eyebrow(c, at, a, -0.7, 4.0, 0.3, 1.1, WALL, 0.34, 0.18, 0.15)
    door(c, at, a, 1.75)


def cross(c, here, a):
    """Կարմիր տուֆից խաչը՝ աստիճանաձև պատվանդանով, հյուսկեն երեսով և կրկնակի քարե շրջանակով։"""
    z0, h = 6.86, 3.97
    body = [(-0.62, z0), (0.62, z0), (0.62, z0 + 0.5), (0.16, z0 + 0.5), (0.16, z0 + 0.95), (0.3, z0 + 0.98), (0.14, z0 + 1.9), (0.1, z0 + 2.75), (0.78, z0 + 2.7), (0.86, z0 + 2.86), (0.78, z0 + 3.02), (0.1, z0 + 2.97), (0.12, z0 + h), (0, z0 + h + 0.12)]
    whole = body + [(-x, z) for x, z in body[-2:1:-1]]
    front(c, "red_stone", whole, *here, a, 0.14)
    for wide, out, stone in ((0.11, 0.1, "trim_ring"), (0.24, 0.05, "braid")):
        outline = [(-0.62 - wide, z0 - wide), (0.62 + wide, z0 - wide), (0.62 + wide, z0 + 0.5 + wide), (0.3 + wide, z0 + 0.5 + wide), (0.2 + wide, z0 + 1.9), (0.1 + wide, z0 + 2.7 - wide), (0.86 + wide, z0 + 2.68 - wide), (0.86 + wide, z0 + 3.04 + wide), (0.12 + wide, z0 + 3.0 + wide), (0.14 + wide, z0 + h + wide)]
        front(c, stone, outline + [(-x, z) for x, z in outline[:1:-1]], *here, a, out)
    weave(c, "braid", [(-0.55, z0 + 0.25), (0.55, z0 + 0.25)], 0.4, 0.14, here, a, 0.18, 0.022, 2)
    weave(c, "braid", [(0, z0 + 0.6), (0, z0 + 3.95)], 0.17, 0.15, here, a, 0.18, 0.022)
    weave(c, "braid", [(-0.74, z0 + 2.86), (0.74, z0 + 2.86)], 0.2, 0.15, here, a, 0.175, 0.022)


def door(c, at, a, u):
    """Շքամուտքը՝ ուղղանկյուն շրջանակում սրածայր կամար, վերևում՝ թեփուկաձև գոտի։"""
    px, py = spot(at, a, u)
    here = (px, py, 0)
    for half, top, wide, out in ((1.55, 4.75, 0.2, 0.24), (1.32, 4.5, 0.12, 0.14)):
        frame(c, "trim", box2(-half, 0.1, half, top), wide, here, a, out)
    for row in range(2):  # թեփուկները
        for i in range(8):
            x = -1.02 + 0.29 * i + 0.14 * (row % 2)
            if x < 1.1:
                front(c, "relief", [(x - 0.13, 4.22 - row * 0.22), (x + 0.13, 4.22 - row * 0.22), (x + 0.13, 4.1 - row * 0.22), (x, 4.0 - row * 0.22), (x - 0.13, 4.1 - row * 0.22)], *here, a, 0.08)
    c.cuts[WALL].append(c._slot(px, py, 0.15, a, 1.35, 2.15, 0.5, False))
    c.solid["wood"].append(c._slot(px, py, 0.13, a, 1.39, 2.19, 0.65, False, front=-0.3))
    leaf = (px, py + 0.3, 0)
    bar(c, "panel", -0.3, 0.3, 0.3, 2.1, leaf, a, 0.04)
    front(c, "wood", [(x * 0.9, 0.75 + z) for x, z in khachkar_cross(1.0)], *leaf, a, 0.07)
    for w, h, thick, out in ((1.45, 1.2, 0.14, 0.1), (1.72, 1.36, 0.2, 0.2)):
        ogive(c, "trim", w, h, 2.3, thick, here, a, out)
    for s in (-1, 1):
        for x, r in ((0.78, 0.07), (0.98, 0.09)):
            shaft(c, (px, py), a, s * x, 0.15, 2.34, r, cap=0.2)
        bird(c, here, a, s)
    c.box("base", px, py - 0.35, 2.4, 0.7, -0.1, 0.14)


def bird(c, here, a, s):
    """Կամարի ուսերի թռչունները։"""
    points = [(0, 0), (0.12, 0.05), (0.2, 0.22), (0.17, 0.4), (0.24, 0.48), (0.14, 0.52), (0.06, 0.44), (0.02, 0.28), (-0.06, 0.1)]
    front(c, "relief", order([(s * (0.93 + x), 3.05 + z) for x, z in points]), *here, a, 0.12)
    front(c, "relief", [(s * 0.99 + x, 3.0 + z) for x, z in rhomb(0.09)], *here, a, 0.09)

# Ինչ է անում այս ֆայլը. Սանահինի զանգակատունը և նրա կարմիր խաչը. կանչում է sanahin.py-ը։
