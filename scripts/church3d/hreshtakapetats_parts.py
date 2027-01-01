"""Սրբոց Հրեշտակապետաց եկեղեցու մասերը՝ խորանի ծավալը զանգերով, երկու մուտքը, հարավային զարդը և գագաթի խաչերը։"""
import math

from church_details import bell, front, khachkar_cross, order, pitched
from lusavorich_parts import spot


def altar(c):
    """Արևելյան ուղղանկյուն ծավալը. վերևում՝ զանգերի բացվածքը, ներքևում՝ խաչաձև ճեղքը։"""
    part, end = "mixed_altar", 9.6
    c.box(part, 0, end / 2 + 1, 6, end - 2, 0, 19.7)
    pitched(c, 3, 19.6, 3.0, 3, end, over=0.1, out=0.1, thick=0.2, wall=part)
    c.cuts[part].append(f"box(3.8,4.4,3.9,at=(0,{end},16.6))")
    c.box("dark", 0, end - 2.25, 4, 0.2, 14.5, 18.7)
    for y in (end - 1.5, end - 0.8):
        c.box("bell", 0, y, 3.9, 0.12, 17.6, 17.75)
    for x, y, k in ((-1.2, end - 0.8, 0.5), (0, end - 0.8, 0.62), (1.2, end - 0.8, 0.5), (-0.6, end - 1.5, 0.7), (0.65, end - 1.5, 0.7)):
        bell(c, x, y, 17.6 - 1.4 * k, k, 14)
    front(c, part, [(-2.3, 13.1), (2.3, 13.1), (2.3, 14.3), (-2.3, 14.3)], 0, end, 0, 90, 0.35)
    for w, h, z in ((0.32, 4.8, 7.7), (2.0, 0.32, 11.0)):
        c.cuts[part].append(f"box({w},0.9,{h},at=(0,{end},{z + h / 2}))")
        c.box("dark", 0, end - 0.5, w + 0.05, 0.3, z - 0.03, z + h + 0.03)


def entrance(c, a, flat):
    """Գլխավոր մուտքը՝ սրածայր քարե ճակատով և փայտե դռներով։"""
    at = spot(a, flat)
    front(c, "mixed_altar", [(-1.5, 2.75), (1.5, 2.75), (1.5, 4.0), (0.12, 6.9), (-0.12, 6.9), (-1.5, 4.0)], *at, 0, a, 0.12, 0.95)
    front(c, "trim", khachkar_cross(1.3), *at, 7.05, a, 0.02, 0.8)
    c.cuts["walls"].append(c._slot(*at, 0.05, a, 2.8, 2.72, 1.1, False))
    for s in (-1, 1):
        door = lambda out, points: front(c, "wood", order([(s * u, z) for u, z in points]), *spot(a, flat - 0.55), 0, a, out, 0.4)
        door(0, [(0.02, 0.05), (1.42, 0.05), (1.42, 2.8), (0.02, 2.8)])
        for i in range(6):  # իրար մեջ նստած անկյունաձև ձողերը
            k = 0.12 + i * 0.21
            door(0.07, [(0.06, 1.4 + k), (k + 0.04, 1.4 + k), (k + 0.04, 1.49 + k), (0.06, 1.49 + k)])
            door(0.07, [(0.06, 1.4 - k), (k + 0.04, 1.4 - k), (k + 0.04, 1.31 - k), (0.06, 1.31 - k)])
            door(0.07, [(k + 0.04, 1.31 - k), (k + 0.13, 1.31 - k), (k + 0.13, 1.49 + k), (k + 0.04, 1.49 + k)])
    for i in range(3):
        front(c, "base", [(-2.3, -0.25), (2.3, -0.25), (2.3, 0.03 - i * 0.09), (-2.3, 0.03 - i * 0.09)], *at, 0, a, 0.8 + i * 0.4, 0.5)


def side_door(c, flat, half, deep):
    """Հարավային փոքր դուռը՝ ծալքի արևմտյան թեքության վրա, և հյուսիսային քանդակի սալը։"""
    turn = math.degrees(math.atan2(deep, half))
    at = spot(0, flat - deep / 2, -half / 2)
    c.cuts["walls"].append(c._slot(*at, 0.05, turn, 1.0, 2.6, 0.5, False))
    c.solid["wood"].append(c._slot(*at, 0.02, turn, 1.06, 2.66, 0.7, False, front=-0.35))
    for i in range(2):
        front(c, "base", [(-1.9, -0.25), (1.2, -0.25), (1.2, 0.03 - i * 0.12), (-1.9, 0.03 - i * 0.12)], *spot(0, flat), 0, 0, 0.6 + i * 0.4, 0.5)
    front(c, "trim", [(-1.45, 5.6), (1.45, 5.6), (1.45, 10.3), (0.35, 10.3), (0.35, 11.2), (-0.35, 11.2), (-0.35, 10.3), (-1.45, 10.3)], *spot(180, flat), 0, 180, 0.3, 0.9)


def emblem(c, a, flat):
    """Հարավային կողմի կլոր զարդը՝ խաչով, տակը՝ ճառագայթներ և ամպեր։"""
    at = spot(a, flat + 0.14)
    circle = lambda r, x, z, count=18, part=1.0: [(x + r * math.cos(2 * math.pi * part * i / count), z + r * math.sin(2 * math.pi * part * i / count)) for i in range(count + (part < 1))]
    front(c, "trim", circle(0.62, 0, 20.35), *at, 0, a, 0.08)
    front(c, "trim", khachkar_cross(0.8), *at, 19.98, a, 0.16)
    front(c, "trim", order([(x, 40.0 - z) for x, z in circle(0.85, 0, 20.0, 12, 0.5)]), *at, 0, a, 0.2)
    for i in range(9):
        t = math.pi * (1 + i / 8)
        front(c, "trim", circle(0.17, 0.9 * math.cos(t), 20.0 + 0.9 * math.sin(t), 8), *at, 0, a, 0.34)


def turret(c, z):
    """Գագաթի խաչաձև աշտարակը՝ չորս կողմից ոսկեգույն խաչերով։"""
    top = z + 3.7
    c.box("trim", 0, 0, 1.1, 1.1, z - 0.4, top - 0.35)
    for sx, sy in ((1.9, 0.42), (0.42, 1.9)):
        c.box("trim", 0, 0, sx, sy, z - 0.4, top)
    for a in (0, 90, 180, 270):
        at = spot(a, 0.95)
        front(c, "cross", [(-0.1, 1.0), (0.1, 1.0), (0.1, 3.75), (-0.1, 3.75)], *at, z, a, 0.08)
        front(c, "cross", [(-0.68, 2.55), (0.68, 2.55), (0.68, 2.73), (-0.68, 2.73)], *at, z, a, 0.08)
    c.cross(0, 0, top + 0.15, 1.7)
    for u, h in ((0, 1.7), (0.5, 1.02), (-0.5, 1.02)):  # խաչի ծայրերը
        c.box("cross", u, 0, 0.3, 0.16, top + 0.15 + h - 0.1, top + 0.15 + h + 0.1)

# Ինչ է անում այս ֆայլը. Սրբոց Հրեշտակապետաց եկեղեցու առանձին մասերը. կանչում է hreshtakapetats.py-ը։
