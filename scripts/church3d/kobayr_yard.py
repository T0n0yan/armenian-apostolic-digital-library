"""Քոբայրի մյուս շենքերը՝ Մարիամաշեն մատուռը, զանգակատուն-տապանատունը և սեղանատան պատերը։"""
import math

from akhtala import rich
from church_details import along, band, front, order, pitched
from church_kit import rad
from ornaments import bar, box2, circle, loop
from vank import lantern, slit
from weave import eyebrow, teeth

WALL = "mixed_yard"


def mariamashen(c):
    """Փոքր մատուռը՝ երկթեք տանիքով, հարավից կպած միաթեք սրահով։"""
    x, half, y0, y1 = 4.4, 1.9, 11.6, 18.5
    c.box("base", x + 1.2, (y0 + y1) / 2, 2 * half + 2.9, y1 - y0 + 0.5, -0.9, 0.05)
    c.box(WALL, x, (y0 + y1) / 2, 2 * half, y1 - y0, 0, 3.0)
    pitched(c, half, 3.0, 2.3, y0, y1, "y", x, 0.16, 0.2, 0.18, "trim", WALL, ribs=0.8)
    along(c, WALL, order([(x + half - 0.1, 0), (8.6, 0), (8.6, 2.1), (x + half - 0.1, 3.1)]), y0 + 0.15, y1 - 0.15)
    along(c, "roof", order([(x + half - 0.1, 3.1), (8.85, 2.0), (8.85, 2.2), (x + half - 0.1, 3.3)]), y0, y1)
    at, a = (x - 0.25, y0), -90
    here = (*at, 0)
    c.cuts[WALL].append(c._slot(*at, 0.05, a, 0.8, 1.75, 0.5, False))
    c.solid["dark"].append(c._slot(*at, 0.03, a, 0.84, 1.79, 0.6, False, front=-0.35))
    front(c, "stone_plate", [(0.5 * math.cos(rad(k)), 1.85 + 0.5 * math.sin(rad(k))) for k in range(0, 181, 15)], *here, a, 0.04)
    band(c, "trim", *at, 1.85, a, 1.0, 0.16, 0.1, 15)
    for s in (-1, 1):
        bar(c, "trim", s * 0.66 - 0.22, 1.5, s * 0.66 + 0.22, 1.84, here, a, 0.13)
    loop(c, "trim", circle(0.16, 0.25, 4.3, 10), circle(0.08, 0.25, 4.3, 10), here, a, 0.06)
    side = (7.5, y0 + 0.15)
    c.cuts[WALL].append(c._slot(*side, 0.05, a, 1.0, 1.85, 0.9))
    c.solid["dark"].append(c._slot(*side, 0.03, a, 1.04, 1.89, 1.0, front=-0.75))
    band(c, "trim", *side, 1.4, a, 1.1, 0.13, 0.08, 15)
    slit(c, (x, y1), 90, 0, 2.2, 0.24, 0.8, WALL, False)


def belfry(c):
    """Զանգակատուն-տապանատունը (1279)՝ ներքևում քառակուսի դամբարան, վերևում՝ սյունազարդ ռոտոնդա կարմրավուն տանիքով։"""
    x, y, half, top = -32.15, 1.7, 3.45, 5.6
    for k, z0, z1 in ((0.6, -0.9, -0.05), (0.4, -0.1, 0.16), (0.2, 0.14, 0.4)):
        c.box("base", x, y, 2 * half + k, 2 * half + k, z0, z1)
    c.box(WALL, x, y, 2 * half, 2 * half, 0, top)
    for k, z0, z1 in ((0.16, top - 0.24, top - 0.06), (0.36, top - 0.08, top + 0.16)):
        c.box("trim", x, y, 2 * half + k, 2 * half + k, z0, z1)
    c.cone("roof", 5.0, 4, top + 0.14, 0.5, x, y, top=3.6)
    lantern(c, (x, y), top + 0.45, 2.35, 7, 2.5, 2.3, "trim_ring", 1.5, 0.27)
    south, east = (x + half, y), (x, y + half)
    here = (*south, 0)
    slit_door(c, south)
    rich(c, south, 0, 0.55, 2.6, 0.3, 1.2, WALL)
    for face, a in ((east, 90), ((x - half, y), 180)):
        eyebrow(c, face, a, 0, 2.7, 0.3, 1.2, WALL, 0.2, 0.14, 0.12)
    bar(c, "trim", 1.5, 3.1, 2.3, 3.2, here, 0, 0.05)


def slit_door(c, at):
    """Դամբարանի դուռը՝ եռանկյուն ատամների լայն շրջանակով։"""
    u = -1.5
    here = (at[0], at[1] + u, 0)
    c.cuts[WALL].append(c._slot(here[0], here[1], 0.4, 0, 0.95, 1.75, 0.5, False))
    c.solid["dark"].append(c._slot(here[0], here[1], 0.38, 0, 0.99, 1.79, 0.6, False, front=-0.35))
    c.cuts["base"].append(c._slot(here[0] + 0.3, here[1], 0.3, 0, 0.95, 0.5, 0.5, False))
    front(c, "stone_plate", [(0.48 * math.cos(rad(k)), 2.24 + 0.48 * math.sin(rad(k))) for k in range(0, 181, 15)], *here, 0, 0.06)
    teeth(c, "relief", [(-0.86, 0.45), (-0.86, 3.04), (0.86, 3.04), (0.86, 0.45)], 0.34, 0.2, here, 0, 0.12, 2)
    for half in (0.62, 1.08):
        for s in (-1, 1):
            bar(c, "trim", s * half - 0.05, 0.4, s * half + 0.05, 2.2 + half, here, 0, 0.13)
        bar(c, "trim", -half - 0.05, 2.15 + half, half + 0.05, 2.25 + half, here, 0, 0.13)


def refectory(c):
    """Սեղանատունը՝ առանց տանիքի. պատի վերևը տաշած քար է, ներքևը՝ կոպիտ, հետևում հենված է ժայռին։"""
    x0, x1, y0, y1 = -35.3, -21.0, -18.6, -7.0
    for cx, cy, sx, sy, top in ((x1 - 0.5, (y0 + y1) / 2, 1.0, y1 - y0, 6.9), ((x0 + x1) / 2, y0 + 0.5, x1 - x0, 1.0, 7.1), ((x0 + x1) / 2, y1 - 0.5, x1 - x0, 1.0, 6.3)):
        c.box(WALL, cx, cy, sx, sy, 2.8, top)
        c.box("patch_core", cx, cy, sx + 0.1, sy + 0.1, -0.9, 2.86)
    c.box("patch_core", x0 + 0.5, (y0 + y1) / 2, 1.0, y1 - y0, -0.9, 4.6)
    at = (x1, (y0 + y1) / 2)
    eyebrow(c, at, 0, 0.4, 3.9, 0.55, 1.5, WALL, 0.14, 0.14, 0.1)
    for u in (-2.9, 4.1):
        slit(c, at, 0, u, 5.9, 0.26, 0.6, WALL, False)
    for i, (y, h) in enumerate(((-17.9, 1.3), (-17.0, 0.7), (-15.6, 0.35), (-12.4, 0.2), (-9.3, 0.3), (-8.0, 0.55))):  # անհավասար վերին շարքը
        c.box(WALL, x1 - 0.5, y, 0.96, 0.95 + 0.3 * (i % 3), 6.8, 6.9 + h)
    slit(c, ((x0 + x1) / 2, y1), 90, 1.8, 3.6, 0.3, 1.1, WALL, False)
    c.door(x1 - 3.0, y1, 90, 1.1, 2.1, 0.0, "patch_core")
    for i in range(16):  # բակի քարերը
        k, m = (i * 29 % 17) / 17, (i * 23 % 13) / 13
        c.solid[WALL].append(f"(box({0.5 + 0.5 * k:.3f},{0.45 + 0.4 * m:.3f},{0.35 + 0.3 * k:.3f}) | rot({20 * m:.2f},{16 * k:.2f},{53 * i}) | move({-25.5 + 6.0 * m:.3f},{-5.6 + 7.4 * k:.3f},{-0.5 + 0.2 * k:.3f}))")

# Ինչ է անում այս ֆայլը. Քոբայրի մատուռը, զանգակատունը և սեղանատունը. կանչում է kobayr.py-ը։
