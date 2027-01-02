"""Աշտարակի Կարմրավոր Սուրբ Աստվածածինը (7-րդ դար)՝ Wikimedia Commons-ի լուսանկարներից և հատակագծից (2027-01-03)։
Հիմքը OpenStreetMap-ից է (6.7 × 8.4 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from carved import writing
from church_details import band, pitched
from church_kit import Church, n, rad
from folded_roof import khachkar
from ornaments import bar, box2, frame, relief_cross
from vank import ball, register, slit
from weave import eyebrow, weave

X, Y, WEST, SIDE, EAVE, RISE = 3.35, 4.2, 2.0, 1.85, 3.9, 1.5
R, TOP = 2.3, 7.6
EXTRA = {
    "mixed_drum": (0.78, 0.65, 0.56), "trim_ring": (0.64, 0.50, 0.41), "rib": (0.60, 0.48, 0.40), "relief": (0.76, 0.60, 0.49), "stone_plate": (0.66, 0.54, 0.46), "red_stone": (0.72, 0.54, 0.47), "braid": (0.58, 0.52, 0.48),
    "tile": (0.84, 0.62, 0.52), "tile_top": (0.76, 0.54, 0.45), "wood": (0.42, 0.27, 0.21), "cross": (0.20, 0.18, 0.17), "base": (0.52, 0.47, 0.43),
}


def arms(c):
    """Խաչաձև ծավալը՝ կղմինդրե երկթեք տանիքներով, քիվի տակ՝ հյուսկեն գոտի։"""
    for half, end, axis in ((WEST, Y, "y"), (SIDE, X, "x")):
        pitched(c, half, EAVE, RISE, -end, end, axis, 0, 0.3, 0.26, 0.16, "trim", roof="tile")
        size = (2 * half, 2 * end)
        sx, sy = size if axis == "y" else size[::-1]
        c.box("walls", 0, 0, sx, sy, 0, EAVE - 0.5)
        c.box("base", 0, 0, sx + 0.12, sy + 0.12, -0.3, 0.95)
        c.box("base", 0, 0, sx + 0.3, sy + 0.3, -0.3, 0.16)
        for t in range(int((2 * end - 0.3) / 0.36)):  # կատարի կղմինդրները
            k = -end + 0.3 + 0.36 * t
            if abs(k) > 2.2:
                x, y, turn = (0, k, 0) if axis == "y" else (k, 0, 90)
                c.solid["tile_top"].append(f"(box(0.26,0.33,0.12) | rot(0,0,{turn}) | move({n(x)},{n(y)},{n(EAVE + RISE + 0.17)}))")
        for a in ((90, -90) if axis == "y" else (0, 180)):
            face = (0, math.copysign(end, a), 0) if axis == "y" else (end if a == 0 else -end, 0, 0)
            drop = lambda w: EAVE + RISE * (1 - w / half) - 0.2
            weave(c, "relief", [(-half * 0.97, drop(half * 0.97)), (0, drop(0)), (half * 0.97, drop(half * 0.97))], 0.17, 0.15, face, a, 0.1, 0.022)
            ball(c, face[0] * 1.03, face[1] * 1.03, EAVE + RISE + 0.26, 0.13, "trim")


def dome(c):
    """Ութանիստ թմբուկը քառակուսի հիմքի վրա՝ անկյուններում փոքր կղմինդրե տանիքներ, վերևում՝ կլորացող կղմինդրե ծածկ։"""
    side = 2.02
    c.box("mixed_drum", 0, 0, 2 * side, 2 * side, EAVE, 5.7)
    for sx in (-1, 1):
        for sy in (-1, 1):
            c.box("trim", sx * (side - 0.5), sy * (side - 0.5), 1.24, 1.24, 5.52, 5.72)
            edge = [(sx * (side + 0.18), sy * (side + 0.18)), (sx * (side - 1.15), sy * (side + 0.18)), (sx * (side + 0.18), sy * (side - 1.15))]
            points = [f"({n(x)},{n(y)},{z})" for x, y in edge for z in (5.7, 5.84)] + [f"({n(sx * 1.45)},{n(sy * 1.45)},6.42)"] + [f"({n(sx * k)},{n(sy * m)},5.8)" for k, m in ((0.9, 1.8), (1.8, 0.9))]
            c.solid["tile"].append(f"hull([{','.join(points)}])")
            for t in (0.2, 0.5, 0.8):
                x, y = sx * (side + 0.16 - 1.28 * t), sy * (side + 0.16 - 1.28 * (1 - t))
                for px, py in ((x, sy * (side + 0.14)), (sx * (side + 0.14), y)):
                    c.solid["tile_top"].append(f"hull([({n(px)},{n(py)},5.74),({n(px)},{n(py)},5.95),({n(px + 0.07)},{n(py - 0.07 * sx * sy)},5.86),({n(px - 0.07)},{n(py + 0.07 * sx * sy)},5.86),({n(sx * 1.47)},{n(sy * 1.47)},6.46)])")
    c.drum("mixed_drum", R, 8, 5.4, TOP)
    for d, z0, z1 in ((0.1, 7.3, 7.46), (0.2, 7.44, 7.6), (0.32, 7.58, 7.72)):
        c.drum("trim", R + d, 8, z0, z1)
    flat = R * math.cos(math.pi / 8)
    for a in (0, 90, 180, -90):
        eyebrow(c, (flat * math.cos(rad(a)), flat * math.sin(rad(a))), a, 0, 5.9, 0.34, 0.78, "mixed_drum", 0.12, 0.13, 0.1)
    rows = ((2.76, 7.7), (2.28, 8.22), (1.6, 8.68), (0.85, 9.02), (0.3, 9.2))
    for (r, z), (r2, z2) in zip(rows, rows[1:]):
        c.cone("tile", r, 24, z, z2 - z, 0, 0, top=r2)
    for i in range(24):  # կղմինդրի շարքերը՝ եզրից մինչև գագաթ
        for k, ((r, z), (r2, z2)) in enumerate(zip(rows[:3], rows[1:])):
            if k == 2 and i % 2:
                continue
            long, tilt = math.hypot(r - r2, z2 - z), math.degrees(math.atan2(z2 - z, r - r2))
            c.solid["tile_top"].append(f"(cyl({n(0.1 - 0.015 * k)},{n(long + 0.1)},segs=6) | rot(0,{n(90 + tilt)},0) | move({n((r + r2) / 2)},0,{n((z + z2) / 2 + 0.03)}) | rot(0,0,{n(15 * i + 7.5)}))")
    c.cone("rib", 0.4, 12, 9.1, 0.62, 0, 0, top=0.1)
    ball(c, 0, 0, 9.76, 0.13)
    c.cross(0, 0, 9.85, 0.95)


def west(c):
    """Արևմտյան մուտքը՝ կիսակլոր արձանագիր քարով, առջևում՝ աստիճաններ։"""
    at, a = (0, -Y), -90
    here = (*at, 0)
    c.door(*at, a, 1.0, 2.05, 0.16, "walls")
    c.cuts["base"].append(c._slot(0, -Y - 0.06, 0.17, a, 1.0, 1.9, 0.7, False))
    frame(c, "trim", box2(-0.68, 0.16, 0.68, 2.36), 0.13, here, a, 0.06)
    band(c, "stone_plate", *at, 2.4, a, 0.02, 0.86, 0.05, 17)
    band(c, "trim", *at, 2.4, a, 1.74, 0.18, 0.12, 17)
    writing(c, "relief", -0.6, 0.6, 2.5, 4, here, a, 0.07, 0.11)
    eyebrow(c, at, a, 0, 3.55, 0.36, 0.85, "walls", 0.14, 0.13, 0.1)
    for k, (wide, far) in enumerate(((5.4, 0.9), (5.0, 1.5), (2.3, 1.9), (2.3, 2.3), (2.3, 2.7))):
        c.box("base", 0, -Y - far / 2, wide, far, -0.9, 0.12 - 0.16 * (k + 1))
    c.box("base", 0, 0, 7.6, 2 * Y + 0.9, -0.9, -0.05)


def karmravor():
    c = Church((0.76, 0.64, 0.56), (0.66, 0.52, 0.43), masonry="mixed", nudge=0.0006)
    register(c, EXTRA)
    arms(c)
    dome(c)
    west(c)
    for face, a in (((X, 0), 0), ((-X, 0), 180), ((0, Y), 90)):
        eyebrow(c, face, a, 0, 2.45, 0.44, 1.1, "walls", 0.2, 0.15, 0.12)
        relief_cross(c, "relief", 0, 4.25, 0.4, (*face, 0), a, 0.06)
    writing(c, "relief", -0.9, 0.9, 1.5, 3, (X, 0, 0), 0, 0.03, 0.14)
    for x, y, h, stone in ((-7.2, 0.6, 2.2, "red_stone"), (-7.6, -2.6, 1.9, "braid")):  # բակի խաչքարերը
        c.box("base", x, y, 2.0, 1.5, -0.9, -0.2)
        c.box(stone, x, y, 1.5, 1.05, -0.25, 0.5)
        khachkar(c, x, y, 0.5, 0.95, h, -90, stone, stone, "relief", 0.3)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Աշտարակի Կարմրավոր եկեղեցու մոդելը. կանչում է churches.py-ը։
