"""Հաղպատի Սուրբ Գրիգոր եկեղեցին (1005)՝ երկթեք տանիքով դահլիճ, սրածայր շքամուտքով, և հարավի ցածր կից շենքերը։"""
import math

from carved import eternity
from church_details import front, lean, along, order, pitched
from church_kit import rad, rect
from ornaments import bar, box2
from vank import ball
from weave import eyebrow, placed, shaft

HX, HY, EAVE, RISE = 4.85, 6.6, 5.6, 3.5
WALL = "mixed_grigor"


def pointed(w, h, lift, x=0.0, steps=6):
    """Սրածայր կամարի գիծը՝ աջից ձախ. `lift`՝ որքան է ծայրը կամարից վեր։"""
    r = w / 2
    side = [(r * math.cos(rad(90 * i / steps)) ** 0.9, (h - lift) * math.sin(rad(90 * i / steps)) + lift * (i / steps) ** 4) for i in range(steps)]
    return [(x + p, q) for p, q in side] + [(x, h)] + [(x - p, q) for p, q in side[::-1]]


def ogive(c, part, w, h, z, thick, at, a, out, lift=0.35):
    inner = pointed(w, h, lift)
    outer = pointed(w + 2 * thick, h + thick * 1.25, lift)
    front(c, part, [(x, z + q) for x, q in outer + inner[::-1]], *at, a, out)


def grigor(c):
    with placed(c, 12.4, -20.0, 15.6):
        c.steps(rect(0, 0, 2 * HX, 2 * HY), 2, 0.2, 0.3)
        c.box(WALL, 0, 0, 2 * HX, 2 * HY, 0, EAVE)
        pitched(c, HX, EAVE, RISE, -HY, HY, "y", 0, 0.28, 0.16, 0.2, "trim", WALL, ribs=0.7)
        ball(c, 0, -HY, EAVE + RISE + 0.3, 0.2)
        c.cross(0, -HY, EAVE + RISE + 0.45, 1.3)
        west, a, at = (0, -HY), -90, (0, -HY, 0)
        door(c, west, a)
        eyebrow(c, west, a, 0, 4.9, 0.3, 1.75, WALL, 0.25, 0.18)
        front(c, "relief", box2(-0.14, 7.05, 0.14, 7.6), *at, a, 0.06)
        for u, z in ((-2.45, 4.0), (2.45, 4.0), (-2.6, 1.9), (2.6, 1.9)):
            eyebrow(c, west, a, u, z, 0.2, 0.5, WALL, 0.28, 0.14, 0.14)
        eyebrow(c, (0, HY), 90, 0, 3.6, 0.35, 1.5, WALL)
        for s, turn in ((1, 0), (-1, 180)):
            for u in (-3.2, 2.4):
                eyebrow(c, (s * HX, 0), turn, u, 3.3, 0.22, 0.7, WALL, 0.22, 0.13, 0.12)
            bar(c, "trim", -0.22, 2.4, 0.22, 3.5, (s * HX, 0, 0), turn, 0.07)


def door(c, west, a):
    """Կրկնակի սրածայր կամարը՝ զույգ կիսասյուների վրա։"""
    at = (*west, 0)
    c.cuts[WALL].append(c._slot(*west, 0.3, a, 1.35, 2.25, 0.6, False))
    c.solid["wood"].append(c._slot(*west, 0.28, a, 1.39, 2.29, 0.75, False, front=-0.32))
    bar(c, "dark", 0.02, 0.32, 0.66, 2.5, (west[0], west[1] + 0.3, 0), a, 0.03)
    ogive(c, "trim", 2.0, 1.2, 2.62, 0.2, at, a, 0.15)
    ogive(c, "trim", 2.52, 1.5, 2.62, 0.24, at, a, 0.24)
    for s in (-1, 1):
        shaft(c, west, a, s * 1.1, 0.3, 2.68, 0.1)
        shaft(c, west, a, s * 1.4, 0.3, 2.68, 0.13)
        for i in range(3):  # թեմփանի ճառագայթաձև քարերի կարերը
            t = 90 + s * (18 + 26 * i)
            p = lambda r, k: (r * math.cos(rad(t)) + k * math.sin(rad(t)), 2.66 + r * 1.02 * math.sin(rad(t)) - k * math.cos(rad(t)))
            front(c, "relief", order([p(0.34, -0.02), p(0.34, 0.02), p(0.88, 0.02), p(0.88, -0.02)]), *at, a, 0.03)
    eternity(c, "relief", 0.2, 0, 3.4, at, a, 0.06, 8)
    c.box("base", 0, -HY - 0.35, 3.6, 0.8, -0.1, 0.28)


def annexes(c, church_wall):
    """Եկեղեցու հարավարևմտյան անկյան երկու ցածր շենքերը՝ դեպի հարավ թեք տանիքով։"""
    for part, x0, x1, y0, y1, low, high in (("walls", church_wall - 0.3, 9.2, -11.6, -4.95, 4.7, 6.5), ("walls", 9.0, 11.2, -12.4, -8.9, 2.5, 4.3)):
        along(c, part, order([(x0, -0.1), (x1, -0.1), (x1, low), (x0, high)]), y0, y1)
        lean(c, (x0, high + 0.03), (x1 + 0.22, low - 0.08), y0 - 0.1, y1 + 0.12, 0.55)
        bar(c, "trim", -(y1 - y0) / 2, low - 0.3, (y1 - y0) / 2, low - 0.12, (x1, (y0 + y1) / 2, 0), 0, 0.1)
    eyebrow(c, (7.9, -4.95), 90, 0, 1.9, 0.18, 0.5, "walls", 0.24, 0.13, 0.12)
    eyebrow(c, (7.9, -4.95), 90, 0, 3.7, 0.18, 0.5, "walls", 0.24, 0.13, 0.12)
    c.cuts["walls"].append(c._slot(10.1, -8.9, 0, 90, 1.2, 0.95, 0.4))
    c.solid["dark"].append(c._slot(10.1, -8.9, -0.02, 90, 1.24, 0.99, 0.5, front=-0.32))

# Ինչ է անում այս ֆայլը. Հաղպատի Սուրբ Գրիգորը և հարավի կից շենքերը. կանչում է haghpat.py-ը։
