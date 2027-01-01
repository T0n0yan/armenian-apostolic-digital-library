"""Տաթևի զանգակատան առաջին հարկը, հարավային կամարասրահը, Սուրբ Գրիգոր եկեղեցին և Գավազան սյունը։"""
import math

from church_details import band, front, khachkar_cross, pitched, spread
from church_kit import n, p3, rad
from folded_roof import khachkar
from ornaments import bar, box2, rays, relief_cross, rosette

T, R = "aged_tower", "relief"


def belltower(c, west, half=4.1, long=6.6, top=10.2):
    """Զանգակատունը՝ երեք կողմից խոր կամարներով, փնջված սյուներով և շթաքարե քիվով։"""
    y = west - long / 2
    c.box(T, 0, y + 0.05, 2 * half, long + 0.1, 0, top)
    c.box("base", 0, y - 0.1, 2 * half + 0.5, long + 0.3, -0.45, 0.35)
    c.cuts[T].append(f"box({n(2 * half - 1.9)},{n(long - 0.9)},8.2,at=(0,{n(y + 0.5)},4.45))")
    for a, px, py, w in ((-90, 0, y - long / 2, 3.5), (0, half, y, 2.9), (180, -half, y, 2.9)):
        at, spring, edge = (px, py, 0), 5.3, half if a == -90 else long / 2
        c.cuts[T].append(c._slot(px, py, 0.36, a, w, spring + w / 2 - 0.36, 1.6))
        for k in range(3):  # իրար մեջ նստած երեք կամար
            band(c, (R, "lattice", R)[k], px, py, spring, a, w + 0.02 + 0.5 * k, 0.26, 0.08 + 0.07 * k, 15)
        for s in (-1, 1):
            for k in range(3):
                u = s * (w / 2 + 0.14 + 0.25 * k)
                bar(c, R, u - 0.08, 0.35, u + 0.08, spring, at, a, 0.1 + 0.06 * k)
            lo, hi = sorted((s * (w / 2 - 0.02), s * (w / 2 + 0.86)))
            bar(c, R, lo, spring - 0.18, hi, spring + 0.06, at, a, 0.27)
            bar(c, R, lo, 0.35, hi, 0.95, at, a, 0.25)
            for k in range(3):  # անկյան փնջված սյուները մինչև քիվը
                u = s * (edge - 0.1 - 0.24 * k)
                bar(c, R, u - 0.08, 0.35, u + 0.08, top - 1.0, at, a, 0.18 - 0.05 * k)
        rosette(c, R, 0.32, 0, spring + w / 2 + 1.35, at, a, 0.09)
        for i, u in enumerate(spread(-edge + 0.2, edge - 0.2, 0.44)):  # շթաքարե քիվի կամարիկները
            front(c, R, [(u - 0.16, top - 0.42), (u + 0.16, top - 0.42), (u + 0.1, top - 0.72), (u, top - 0.86), (u - 0.1, top - 0.72)], *at, a, 0.2)
        bar(c, R, -edge - 0.05, top - 1.04, edge + 0.05, top - 0.88, at, a, 0.12)
    c.box("trim", 0, y, 2 * half + 0.56, long + 0.5, top - 0.44, top - 0.08)
    c.box("trim", 0, y, 2 * half + 0.8, long + 0.7, top - 0.12, top + 0.14)
    door(c, west)


def door(c, west):
    """Եկեղեցու արևմտյան դուռը՝ զանգակատան ներսում։"""
    at, a = (0, west - 0.05, 0), -90
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.01, s * 0.8))
        front(c, "wood", box2(x0, 0.36, x1, 3.2), *at, a, 0.1)
        for z in (0.5, 1.15, 1.8, 2.45):
            front(c, "panel", box2(x0 + 0.1, z, x1 - 0.1, z + 0.52), *at, a, 0.13)
        front(c, "braid", box2(s * 1.03 - 0.2, 0.36, s * 1.03 + 0.2, 3.5), *at, a, 0.14)
    band(c, "braid", *at[:2], 3.5, a, 1.66, 0.4, 0.14, 15)
    rays(c, R, 0.3, 0.78, 3.5, at, a, 9, 0.1)


def gallery(c, x):
    """Հարավային պատի տակ՝ չորս կամարով սրահը, մեջը՝ խաչքարեր։"""
    start, step = -9.6, 2.5
    c.box("aged_low", x + 0.85, start + 2 * step, 2.0, 4 * step + 0.7, -0.5, 4.1)
    c.box("trim", x + 0.9, start + 2 * step, 2.1, 4 * step + 0.9, 4.0, 4.22)
    face = x + 1.85
    for i in range(4):
        y = start + step * (i + 0.5)
        c.cuts["aged_low"].append(c._slot(face, y, 0.12, 0, 1.75, 3.1, 1.45))
        band(c, R, face, y, 2.34, 0, 1.75, 0.2, 0.07, 15)
        for k, (w, h) in enumerate(((0.62, 1.5), (0.5, 1.1))):
            khachkar(c, face - 1.32, y - 0.4 + 0.8 * k, 0.12, w, h if i % 2 else h + 0.2, 0)
    for i in range(5):
        front(c, R, box2(-0.2, 2.2, 0.2, 2.42), face, start + step * i, 0, 0, 0.13)


def grigor(c, x):
    """Սուրբ Գրիգորը՝ հարավային պատին կից երկթեք տանիքով եկեղեցին։"""
    mid, long, half = 7.6, 9.6, 3.1
    c.box("aged_low", x + half - 0.05, mid, 2 * half + 0.1, long, -0.5, 6.3)
    pitched(c, half, 6.3, 2.5, mid - long / 2, mid + long / 2, mid=x + half, over=0.2, out=0.14, thick=0.2, edge="trim", wall="aged_low", ribs=0.8)
    west, a = mid - long / 2, -90
    c.door(x + 4.45, west, a, 1.05, 2.3, 0, "aged_low")
    relief_cross(c, R, 0, 4.4, 1.7, (x + half, west, 0), a, 0.09)
    c.window(x + half, mid + long / 2, 3.2, 90, 0.4, 1.3, True, "aged_low")
    for y in (mid - 2.4, mid + 2.4):
        c.window(x + 2 * half, y, 3.0, 0, 0.42, 1.3, True, "aged_low")
    relief_cross(c, R, 0, 3.0, 1.7, (x + 2 * half, mid, 0), 0, 0.09)


def gavazan(c, x, y):
    """Գավազան սյունը՝ ութանիստ, գագաթին բացվածքներով խաչքար։"""
    c.drum("base", 2.5, 8, -0.5, 0.55, x, y)
    c.drum("trim", 2.66, 8, 0.5, 0.74, x, y)
    c.drum("base", 1.5, 8, 0.7, 1.15, x, y)
    c.drum("aged_low", 0.62, 8, 1.1, 7.6, x, y)
    for z in (1.1, 2.1, 2.6, 3.1, 3.6, 4.6):
        c.drum("trim", 0.68, 8, z, z + 0.14, x, y)
    c.drum("trim", 0.78, 8, 4.55, 4.8, x, y)
    for k, r in enumerate((0.74, 0.86, 0.98)):  # սյան գլխի լայնացող շթաքարերը
        c.drum("lichen", r, 16, 7.5 + 0.17 * k, 7.7 + 0.17 * k, x, y)
    c.solid["lichen"].append(f"(cone(0.6,0.3,0.8,segs=10) | move({n(x)},{n(y)},8.4))")
    c.solid["lichen"].append(f"sphere(0.33,segs=12,rings=8,at={p3(x, y, 8.95)})")
    at = (x, y - 0.1, 9.2)
    plate = [(-0.42, 0), (0.42, 0), (0.42, 1.0)] + [(0.42 * math.cos(rad(t)), 1.0 + 0.42 * math.sin(rad(t))) for t in range(20, 180, 20)] + [(-0.42, 1.0)]
    front(c, "lichen", plate, *at, -90, 0.05, 0.12)
    for side, py in ((-90, y - 0.1), (90, y)):
        front(c, R, [(px, 0.16 + pz) for px, pz in khachkar_cross(1.08)], x, py, 9.2, side, 0.11)

# Ինչ է անում այս ֆայլը. Տաթևի մյուս շինությունները. կանչում է tatevi.py-ը։
