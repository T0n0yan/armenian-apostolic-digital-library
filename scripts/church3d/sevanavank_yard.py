"""Սևանավանքի բակը՝ բլուրը, քարաշար պատերը, մուտքերը և պատին հենված խաչքարերը։"""
import math

from church_details import band, front, khachkar_cross, lean, order
from church_kit import n, rad
from ornaments import box2, circle, loop

STONES = ((1.5, 0.72, 1.45), (2.25, 0.66, 1.7), (2.95, 0.6, 1.3), (3.7, 0.74, 1.6), (4.45, 0.62, 1.35))


def yard(c, big, small):
    """Բլրի գագաթը՝ անհավասար եզրով, և ավերակների ցածր պատերը։"""
    edge = [(r * math.cos(rad(a)), r * 0.92 * math.sin(rad(a))) for a, r in zip(range(0, 360, 20), (20, 19, 18.4, 19, 19.6, 20, 21, 21.4, 20.6, 19.8, 18.8, 18, 18.8, 19.6, 20.4, 21.4, 21.6, 20.8))]
    c.prism("rock", [(x * 0.86, y * 0.86) for x, y in edge], -1.7, -0.75)
    c.prism("rock", [(x * 0.835, y * 0.835) for x, y in edge], -0.9, -0.3)
    c.prism("grass", [(x * 0.81, y * 0.81) for x, y in edge], -0.45, 0.02)
    for x, y, sx, sy, h in ((-1.6, -0.6, 0.8, 7.5, 0.9), (-5, -4.5, 7.4, 0.8, 0.9), (-8.5, -1.6, 0.8, 6.4, 0.75), (1.2, 3.4, 5.6, 0.8, 0.7)):
        c.box("walls", x, y, sx, sy, -0.1, h)
        c.box("basalt_base", x, y, sx + 0.14, sy + 0.14, h - 0.05, h + 0.1)
    for i in range(4):  # քարե արահետի աստիճանները
        c.box("basalt_base", 1.9 - 0.9 * i, -10.9, 0.95, 1.8, -0.1, 0.3 - 0.07 * i)


def corner_porch(c, at, part):
    """Փոքր եկեղեցու հարավարևմտյան անկյունը՝ կամարակապ մուտքով։"""
    x, y = at
    px, py = x + 3.5, y - 3.9
    c.box(part, px, py, 1.9, 2.5, 0, 3.9)
    lean(c, (x + 2.6, 4.55), (x + 4.7, 3.85), py - 1.4, y - 2.6, 0.7)
    face = (px, py - 1.25, 0)
    c.cuts[part].append(c._slot(*face[:2], 0, -90, 1.15, 2.7, 1.9))
    c.solid["dark"].append(c._slot(face[0], face[1] + 1.55, 0, -90, 1.17, 2.72, 0.2, front=0))
    band(c, "basalt_base", *face[:2], 2.12, -90, 1.15, 0.3, 0.06, 15)
    for s in (-1, 1):
        front(c, "basalt_base", box2(s * 0.72 - 0.15, 0, s * 0.72 + 0.15, 2.14), *face, -90, 0.06)


def khachkars(c, at):
    """Մեծ եկեղեցու արևմտյան դուռը և կողքին հենված խաչքարերը։"""
    x, y = at[0], at[1] - 7.5
    face, a = (x, y, 0), -90
    c.cuts["walls"].append(c._slot(x, y, 0.3, a, 1.1, 2.7, 0.6))
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.01, s * 0.56))
        front(c, "wood", box2(x0, 0.3, x1, 2.35), x, y + 0.3, 0, a, 0, 0.15)
        for z in (0.45, 1.05, 1.65):
            front(c, "panel", box2(x0 + 0.08, z, x1 - 0.08, z + 0.5), x, y + 0.3, 0, a, 0.05)
        front(c, "basalt_base", box2(s * 0.72 - 0.17, 0.3, s * 0.72 + 0.17, 2.46), *face, a, 0.07)
    front(c, "relief", box2(-0.58, 2.33, 0.58, 2.5), x, y + 0.3, 0, a, 0.06)
    front(c, "relief", circle(0.54, 0, 2.43, 16)[:9], x, y + 0.3, 0, a, 0.03, 0.1)
    band(c, "basalt_base", x, y, 2.45, a, 1.1, 0.34, 0.07, 15)
    c.box("basalt_base", x, y - 0.55, 2.2, 1.2, -0.1, 0.3)
    c.box("basalt_base", x, y - 1.0, 2.8, 1.2, -0.1, 0.14)
    for s in (-1, 1):
        for i, (u, w, h) in enumerate(STONES):
            if s > 0 and u > 2.9:
                continue
            stone(c, x + s * u, y - 0.2 - 0.05 * (i % 2), w, h)


def stone(c, x, y, w, h):
    """Պատին հենված խաչքար՝ հյուսկեն եզրով և խաչով։"""
    at, a = (x, y, 0), -90
    top = [(w / 2, h - 0.12), (w / 4, h), (-w / 4, h), (-w / 2, h - 0.12)]
    front(c, "braid", order([(-w / 2, -0.05), (w / 2, -0.05), *top]), *at, a, 0.1, 0.2)
    front(c, "rock", box2(-w / 2 + 0.1, 0.12, w / 2 - 0.1, h - 0.18), *at, a, 0.12)
    front(c, "relief", [(px, 0.3 + pz) for px, pz in khachkar_cross(h - 0.55)], *at, a, 0.17)
    loop(c, "relief", circle(0.12, 0, 0.23, 10), circle(0.06, 0, 0.23, 10), at, a, 0.17)

# Ինչ է անում այս ֆայլը. Սևանավանքի բակը, մուտքերն ու խաչքարերը. կանչում է sevanavank.py-ը։
