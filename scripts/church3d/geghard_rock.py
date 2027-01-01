"""Գեղարդի ժայռը՝ վանքի հյուսիսում, փորված խաչքարերով, և գավթի տանիքի փոքր զանգատեղը։"""
import math

from church_details import bell, front, khachkar_cross
from church_kit import n, rad
from carved import ogee
from folded_roof import khachkar
from ornaments import box2, frame

# Ժայռի հիմքի եզրագիծը և ամեն շերտի բարձրությունն ու նեղացումը
EDGE = ((-7.1, 13.4), (-7.0, 10), (-7.2, 6.5), (-7.0, 3), (-7.1, -1), (-7.0, -5), (-7.1, -9), (-6.9, -13), (-7.1, -17), (-7.6, -20.5), (-10, -23), (-13.5, -24), (-17, -22.5), (-19.6, -19), (-20.4, -14), (-21.2, -9), (-20.6, -4), (-21.3, 1), (-20.2, 6), (-19, 10), (-16.5, 13.2), (-13, 13.6), (-10, 13.5))
LEVELS = ((-0.5, 1.0), (2.6, 0.97), (5.4, 0.93), (7.6, 0.83), (9.4, 0.74), (11.2, 0.58), (12.6, 0.44))
# Գագաթները՝ տեղ, շառավիղ, ստորոտ, բարձրություն, թեքություն, պտույտ
PEAKS = ((-13.5, -5.5, 4.6, 9, 9.6, 0.9, 10), (-15.2, 0.5, 4.4, 9, 10.6, -0.8, 40), (-12.2, 2.6, 3.0, 9, 6.0, 0.7, 75), (-14.2, -11.2, 4.2, 8, 7.4, 0.8, 25), (-11.2, -8.6, 2.6, 8, 5.4, 0.5, 60), (-13.4, 7.2, 3.4, 6, 6.2, -0.9, 15), (-13, -16.4, 3.6, 6, 5.6, 0.9, 50), (-17, -7, 3.4, 8, 5.6, -0.6, 5))


def rough():
    """Նույն պատահական թվերը ամեն անգամ։"""
    seed = 11
    while True:
        seed = seed * 16807 % 2147483647
        yield seed / 2147483647 - 0.5


def rock(c):
    """Մեկ ամբողջական ժայռ՝ ճեղքված, վերևում՝ սուր գագաթներով։"""
    noise, rings = rough(), []
    for z, size in LEVELS:
        wild = 0.5 if z < 0 else 1.5
        points = [(-13.6 + (x + 13.6) * size + wild * next(noise) * (0.45 if x > -8 else 1), -4.5 + (y + 4.5) * size + wild * next(noise)) for x, y in EDGE]
        rings.append(f"({n(z)},[{','.join(f'({n(px)},{n(py)})' for px, py in points[::-1])}])")
    c.solid["rock"].append(f"loft([{','.join(rings)}])")
    for x, y, r, z0, high, tilt, turn in PEAKS:
        layers = []
        for part, size in ((0, 1), (0.45, 0.8), (0.78, 0.46), (1, 0.1)):
            points = [(x + tilt * 1.6 * part + r * size * (0.85 + 0.5 * next(noise)) * math.cos(rad(turn + 60 * j)), y - tilt * part + r * size * (0.85 + 0.5 * next(noise)) * math.sin(rad(turn + 60 * j))) for j in range(6)]
            layers.append(f"({n(z0 + high * part)},[{','.join(f'({n(px)},{n(py)})' for px, py in points)}])")
        c.solid["rock"].append(f"loft([{','.join(layers)}])")
    carved(c)


def carved(c):
    """Ժայռի արևելյան երեսին փորված խաչքարերի շարքը՝ խորշի մեջ։"""
    y = 11.6
    c.cuts["rock"].append(f"box(20,6,30,at=(-13,{n(y + 3)},5))")  # հարթ տաշված երեսը
    c.cuts["rock"].append(f"box(5.7,1.1,3.35,at=(-11,{n(y + 0.1)},2.75))")
    for i, (w, h) in enumerate(((1.0, 2.5), (1.35, 3.1), (1.5, 3.2), (1.1, 2.9))):
        khachkar(c, -13.05 + 1.37 * i, y - 0.3, 1.12, w, h, 90)
    for i in range(4):
        u = 8.6 + 1.5 * i
        front(c, "stone_plate", box2(u, 4.55, u + 0.7, 5.35), 0, y, 0, 90, 0.03)
        front(c, "relief", [(u + 0.35 + px, 4.6 + pz) for px, pz in khachkar_cross(0.66)], 0, y, 0, 90, 0.08)

    door(c, y)


def door(c, y):
    """Քարայր մատուռի մուտքը՝ շրջանակով, վերևում՝ խոր խորշերի մեջ խաչքարեր, առջևում՝ հարթակ և աստիճաններ։"""
    at, a = (0, y, 0), 90
    c.box("base", -12.4, y + 0.5, 9.8, 1.3, -0.5, 1.08)
    for i in range(5):
        c.box("base", -7.35 + 0.34 * i, y + 0.55, 0.36, 1.1, -0.5, 0.9 - 0.2 * i)
    c.cuts["rock"].append(f"box(0.8,1.6,1.7,at=(-15.55,{n(y)},1.9))")
    c.solid["dark"].append(f"box(0.9,0.2,1.8,at=(-15.55,{n(y - 0.75)},1.9))")
    for k, out in ((0.02, 0.09), (0.2, 0.05)):
        frame(c, "relief", box2(15.15 - k, 1.08, 15.95 + k, 2.75 + k), 0.13, at, a, out)
    khachkar(c, -14.45, y - 0.05, 1.1, 0.72, 1.9, 90)
    for u, z in ((15.0, 3.35), (16.1, 3.2)):
        c.cuts["rock"].append(c._slot(-u, y, z, a, 0.78, 1.45, 0.35))
        front(c, "red_plate", ogee(0.7, 1.35, u, z + 0.03), 0, y - 0.35, 0, a, 0.05)
        front(c, "relief", [(u + px, z + 0.12 + pz) for px, pz in khachkar_cross(1.0)], 0, y - 0.35, 0, a, 0.13)


def belfry(c, x, y, z):
    """Վեցսյուն փոքր զանգատեղը՝ կարմիր տուֆից։"""
    c.drum("trim", 1.5, 6, z - 0.1, z + 0.35, x, y)
    c.columns(x, y, 1.15, 6, z + 0.3, z + 2.0, 0.17, "mixed_cap", 30, 8)
    c.drum("mixed_cap", 1.42, 6, z + 1.95, z + 2.9, x, y)
    inner = ",".join(f"({n(px)},{n(py)})" for px, py in c.ring(1.0, 6, x, y))
    c.cuts["mixed_cap"].append(f"extrude2d([{inner}],{n(z + 1.5)},{n(z + 2.75)})")
    flat = 1.42 * math.cos(rad(30))
    for i in range(6):
        a = 60 * i
        c.cuts["mixed_cap"].append(c._slot(x + flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), z + 1.4, a, 0.8, 1.05, 0.8))
    c.drum("trim", 1.56, 6, z + 2.84, z + 3.0, x, y)
    c.cone("roof", 1.75, 6, z + 2.98, 1.9, x, y)
    c.cross(x, y, z + 4.8, 0.9)
    bell(c, x, y, z + 1.35, 0.45, 12)
    c.box("bell", x, y, 1.9, 0.1, z + 1.9, z + 2.05)

# Ինչ է անում այս ֆայլը. Գեղարդի ժայռը, խաչքարերն ու զանգատեղը. կանչում է geghard.py-ը։
