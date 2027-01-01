"""Բուրթելաշենի չորս ճակատները՝ արևելքի քառաթև վարդյակները և խաչը, արևմուտքի երկկողմանի աստիճանը և երկու մուտքը։
Մուտքերի վերևի սուրբ պատկերները չեն կերտված. տեղում հարթ քար է, իսկական քանդակը լուսանկարներում է։"""
import math

from church_details import band, front, hood
from ornaments import bar, box2, circle, frame, loop, pair, rays, relief_cross, rhomb, rosette

R = "relief"


def opening(c, x, z, w, h, at, a, part="walls", arched=False, deep=0.5):
    """Մուգ բացվածք պատի մեջ։"""
    px, py = at[0] - x * math.sin(math.radians(a)), at[1] + x * math.cos(math.radians(a))
    c.cuts[part].append(c._slot(px, py, z, a, w, h, deep, arched))
    c.solid["dark"].append(c._slot(px, py, z - 0.02, a, w + 0.04, h + 0.04, deep + 0.15, arched, front=-deep + 0.08))


def east(c, low, up, floor):
    at, a = (0, low, 0), 90
    opening(c, 0, 1.75, 0.85, 1.3, at, a)
    frame(c, R, box2(-0.62, 1.55, 0.62, 3.3), 0.14, at, a, 0.05)
    frame(c, R, box2(-0.85, 1.32, 0.85, 3.52), 0.11, at, a, 0.1)
    for x, z in ((-1.72, 2.42), (1.72, 2.42), (0, 0.55), (0, 4.28)):  # չորս վարդյակը՝ շրջանակին միացած
        rosette(c, R, 0.56, x, z, at, a)
        for s in (-1, 1):
            if x:
                edge = 0.94 if x > 0 else -0.94
                bar(c, R, edge, z + s * 0.07 - 0.03, x - (0.5 if x > 0 else -0.5), z + s * 0.07 + 0.03, at, a)
            else:
                bar(c, R, s * 0.07 - 0.03, *((1.06, s * 0.07 + 0.03, 1.36) if z < 1 else (3.6, s * 0.07 + 0.03, 3.78)), at, a)
    for s in (-1, 1):
        bar(c, R, s * 0.07 - 0.03, 4.8, s * 0.07 + 0.03, floor - 0.1, at, a)
    at = (0, up, 0)
    frame(c, R, circle(1.3, 0, 7.0, 8, 22.5), 0.13, at, a, 0.1)
    rosette(c, R, 0.62, 0, 7.0, at, a)
    loop(c, R, circle(0.24, 0, 7.0), circle(0.15, 0, 7.0), at, a, 0.11)
    opening(c, 0, 9.3, 0.24, 1.15, at, a, "aged_up")
    relief_cross(c, R, 0, 8.45, 3.0, (0, up, 0), a, 0.07)
    c.cuts[R].append(f"box(0.24,0.8,1.15,at=(0,{up},9.875))")
    # աստիճանավոր մեծ շրջանակը՝ ցոկոլից մինչև ճակտոն
    for s in (-1, 1):
        for x0, z0, x1, z1 in ((1.75, 5.55, 1.87, 10.7), (1.15, 10.58, 1.87, 10.7), (1.15, 10.58, 1.27, 11.9), (0.0, 11.78, 1.27, 11.9)):
            bar(c, R, s * x0, z0, s * x1, z1, at, a, 0.1)
        for x in (2.25, 3.05):
            pair(c, R, s * x, 5.55, 9.5, at, a, 0.085, 0.27)
    front(c, R, circle(0.42, 0, 12.45, 14), *at, a, 0.06)
    loop(c, R, circle(0.5, 0, 12.45, 14), circle(0.4, 0, 12.45, 14), at, a, 0.12)


def stairs(c, low, floor, half):
    """Պատից դուրս եկող երկկողմանի աստիճանը՝ ներքևի երկու ծայրից մինչև վերևի դուռը։"""
    count, start, end = 15, half - 0.15, 0.75
    run, high = (start - end) / count, (floor - 0.25) / count
    for s in (-1, 1):
        for i in range(count):
            x, z = start - i * run, 0.25 + i * high
            c.box("trim", s * (x - run / 2 - 0.05), -low - 0.3, run + 0.14, 0.75, z - 0.2, z + high - 0.02)
            c.box("trim", s * (x - run / 2 - 0.12), -low - 0.14, run + 0.1, 0.42, z - 0.36, z - 0.1)
    c.box("trim", 0, -low - 0.3, 2 * end + 0.1, 0.8, floor - 0.22, floor + 0.06)


def doorway(c, at, a, z, h, w, part, teeth):
    """Քանդակազարդ մուտք՝ կամարաձև ճակատակալ քարով։"""
    opening(c, 0, z, w, h, at, a, part, deep=0.7)
    top = z + h
    frame(c, R, box2(-w / 2 - 0.02, z, w / 2 + 0.02, top), 0.13, at, a, 0.07)
    front(c, R, [(-0.95, top + 0.12)] + [(x, zz) for x, zz in circle(0.95, 0, top + 0.12, 24)[:13]], *at, a, 0.05)
    band(c, R, *at[:2], top + 0.12, a, 1.9, 0.16, 0.12, 15)
    if teeth:
        rays(c, R, 1.14, 1.34, top + 0.12, at, a, 15, 0.09)


def west(c, low, up, floor, half):
    at, a = (0, -low, 0), -90
    doorway(c, at, a, 0.02, 2.2, 1.2, "walls", True)
    for s in (-1, 1):
        pair(c, R, s * 1.5, 0.1, 2.25, at, a, 0.09, 0.26, False)
        bar(c, R, s * 1.3, 2.25, s * 1.72, 2.42, at, a, 0.14)
        bar(c, R, s * 1.56, 2.4, s * 1.68, 3.9, at, a, 0.09)
    bar(c, R, -1.68, 3.8, 1.68, 3.92, at, a, 0.09)
    frame(c, R, box2(-0.45, 4.15, 0.45, 4.7), 0.1, at, a, 0.09)
    stairs(c, low, floor, half)
    at = (0, -up, 0)
    doorway(c, at, a, floor + 0.08, 1.95, 1.1, "aged_up", False)
    for s in (-1, 1):
        pair(c, R, s * 1.5, 5.6, 7.7, at, a, 0.09, 0.26)
        pair(c, R, s * 2.75, 5.6, 9.6, at, a, 0.085, 0.27)
    relief_cross(c, R, 0, 8.95, 2.7, at, a)
    rosette(c, R, 0.34, 0, 12.5, at, a)


def sides(c, s, a, low, up, floor):
    """Հարավը և հյուսիսը՝ շրջանակած պատուհան շեղանկյուն քարերով, վերևում՝ խաչ և զույգ սյուներ։"""
    at = (s * low, 0, 0)
    opening(c, 0, 1.75, 0.5, 1.3, at, a, arched=True)
    for k, out in ((0.34, 0.05), (0.56, 0.1)):
        frame(c, R, box2(-0.3 - k, 1.5 - k, 0.3 + k, 3.25 + k), 0.13, at, a, out)
    hood(c, *at[:2], 2.85, a, 0.52, 0.06, 0.12, 0.09, R)
    for x, z in ((-1.38, 2.35), (1.38, 2.35), (0, 0.42), (0, 4.34)):
        loop(c, R, rhomb(0.42, x, z), rhomb(0.28, x, z), at, a, 0.09)
        front(c, R, rhomb(0.15, x, z), *at, a, 0.07)
    at = (s * up, 0, 0)
    opening(c, 0, 6.5, 0.55, 1.7, at, a, "aged_up")
    frame(c, R, box2(-0.38, 6.4, 0.38, 8.3), 0.13, at, a, 0.08)
    hood(c, *at[:2], 8.55, a, 0.6, 0.12, 0.13, 0.1, R)
    relief_cross(c, R, 0, 9.35, 2.5, at, a)
    for k in (-1, 1):
        for x in (1.35, 2.75):
            pair(c, R, k * x, 5.6, 8.9 if x < 2 else 9.5, at, a, 0.085, 0.27)
    rosette(c, R, 0.34, 0, 12.55, at, a)

# Ինչ է անում այս ֆայլը. Բուրթելաշենի ճակատների քանդակները. կանչում է noravank.py-ը։
