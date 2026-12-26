"""Սուրբ Գրիգոր Լուսավորիչ տաճարի արևմտյան կողմը՝ երկու մատուռ, սրահ և զանգակատուն։"""
import math

from church_details import arch, band, bell, front
from lusavorich_parts import crown, hooded, iron_cross, portal, spot

COS8 = math.cos(math.pi / 8)
SIDE, BACK, FRONT = 8.9, -21.5, -53.0  # սրահի կես լայնությունը, սկիզբը և ճակատը
ROOF, TOWER, FACE, TOP = 14.2, 3.7, -54.3, 20.6  # սրահի տանիքը, զանգակատան կես լայնությունը, ճակատը և բարձրությունը


def chapel(c, x, y):
    at, flat = (x, y), 8.6
    c.drum("walls", flat / COS8, 8, 0, 13.7, x, y)
    c.drum("trim", (flat + 0.12) / COS8, 8, 13.3, 13.65, x, y)
    c.drum("roof", (flat + 0.4) / COS8, 8, 13.62, 13.9, x, y)
    c.frustum("roof", (flat + 0.4) / COS8, 4.3 / COS8, 8, 13.88, 2.6, x, y)
    c.drum("walls", 4.1 / COS8, 8, 13, 21, x, y)
    for a in range(0, 360, 45):
        c.window(*spot(a, 4.1, 0, at), 17.6, a, 0.95, 2.7, False, depth=0.45)
        if a % 90 and not (a in (45, 315) and x < 0) and not (a in (135, 225) and x > 0):  # սրահի կողմը փակ է
            hooded(c, a, flat, at, 4.4, 10.6, 1.5, ((1.0, 2.7), (5.6, 3.0)), 1.3)
    crown(c, 4.1, 20.9, 22.7, 25.3, at, 0.35, 0.3)
    iron_cross(c, 25.5, 2.9, at)
    a = -90
    portal(c, a, flat, 0, 1.7, 2.8, at)
    c.window(*spot(a, flat, 0, at), 5.7, a, 0.62, 2.9, False, depth=0.5)
    cross = [(-0.75, 0), (0.75, 0), (0.75, 0.8), (1.6, 0.8), (1.6, 2.9), (0.8, 2.9), (0.8, 3.7), (-0.8, 3.7), (-0.8, 2.9), (-1.6, 2.9), (-1.6, 0.8), (-0.75, 0.8)]
    front(c, "walls_relief", cross, *spot(a, flat, 0, at), 8.9, a, 0.3)
    out = 0 if x > 0 else 180
    for z in (1.0, 6.0):
        c.window(*spot(out, flat, 0, at), z, out, 0.5, 3.6, False, depth=0.45)
    c.drum("base", (flat + 0.25) / COS8, 8, 0, 0.35, x, y)


def hall(c):
    """Սրահը. արևմտյան մասը բաց է երկնքի տակ, մնացածը՝ հարթ տանիքով և ապակե լապտերով։"""
    c.box("walls", 0, (BACK + FRONT) / 2, 2 * SIDE, BACK - FRONT, 0, ROOF)
    c.cuts["walls"].append(f"box({2 * SIDE - 1.6:.3f},6.3,30,at=(0,{FRONT + 0.9 + 3.15:.3f},15.15))")
    c.cuts["walls"].append(f"box({2 * TOWER - 0.3:.3f},3,40,at=(0,{FRONT:.3f},19.9))")  # զանգակատան տեղը
    c.box("deck", 0, (BACK + FRONT + 7.2) / 2, 2 * SIDE - 1.4, BACK - FRONT - 8.6, ROOF - 0.5, ROOF - 0.25)
    c.cuts["walls"].append(f"box({2 * SIDE - 1.5:.3f},{BACK - FRONT - 8.7:.3f},1,at=(0,{(BACK + FRONT + 7.2) / 2:.3f},{ROOF + 0.13:.3f}))")
    for s in (-1, 1):
        for y in (FRONT + 2.9, FRONT + 5.2):
            c.box("walls_relief", s * 6.2, y, 5.4, 0.55, ROOF - 1.2, ROOF)
        x = s * 6.3
        c.cuts["walls"].append(c._slot(x, FRONT, 0.1, -90, 3.7, 2.7, 1.4))
        c.cuts["walls"].append(c._slot(x, FRONT, 4.3, -90, 3.7, 6.9, 1.4))
        c.box("walls_relief", x, FRONT + 0.45, 0.95, 0.8, 4.2, 6.3)
        a = 0 if s > 0 else 180
        c.cuts["walls"].append(c._slot(s * SIDE, FRONT + 4.1, 0.1, a, 2.7, 2.7, 1.4))
        c.cuts["walls"].append(c._slot(s * SIDE, FRONT + 4.1, 5.0, a, 2.7, 6.2, 1.4))
        c.window(x, FRONT + 7.2, 5.0, -90, 2.4, 5.0, False, depth=0.4)
        c.box("base", s * SIDE, (FRONT + BACK) / 2, 0.5, BACK - FRONT + 0.5, 0, 0.35)
    portal(c, -90, -FRONT - 7.2, 0, 3.4, 5.0)
    c.drum("trim", 3.6, 8, ROOF - 0.4, ROOF + 0.35, 0, -36)
    c.frustum("lantern", 3.4, 1.9, 8, ROOF + 0.34, 1.7, 0, -36)
    c.drum("trim", 2.0, 8, ROOF + 2.0, ROOF + 2.3, 0, -36)
    for i in range(8):  # լապտերի մետաղյա կողերը
        k = math.radians(22.5 + 45 * i)
        p = lambda r, z: f"({r * math.cos(k):.3f},{-36 + r * math.sin(k):.3f},{z:.3f})"
        c.solid["iron"].append(f"tube([{p(3.42, ROOF + 0.34)},{p(1.95, ROOF + 2.05)}],r=0.09)")


def tower(c):
    """Զանգակատունը մուտքի վրա՝ զույգ կամարներով, աստիճանավոր ճակատով և քարե խաչով։"""
    part, deep = "tower", 6.4
    middle = FACE + deep / 2
    c.box(part, 0, middle, 2 * TOWER, deep, 0, TOP)
    hollow = lambda z0, z1: c.cuts[part].append(f"box({2 * TOWER - 1.7:.3f},{deep - 1.7:.3f},{z1 - z0:.3f},at=(0,{middle:.3f},{(z0 + z1) / 2:.3f}))")
    hollow(0.1, 12.6)
    hollow(13.6, TOP + 1)
    sides = ((-90, 0, FACE), (90, 0, FACE + deep), (0, TOWER, middle), (180, -TOWER, middle))
    for a, x, y in sides:
        ux, uy = math.sin(math.radians(a)), math.cos(math.radians(a))
        for u in (-1.05, 1.05):
            c.cuts[part].append(c._slot(x - u * ux, y + u * uy, 14.6, a, 1.15, 4.4, 1.6))
    c.cuts[part].append(c._slot(0, FACE, 0.1, -90, 4.3, 6.6, 1.6))
    c.cuts[part].append(c._slot(0, FACE + deep, 0.1, 90, 4.3, 9.0, 1.6))
    for a, x in ((0, TOWER), (180, -TOWER)):
        c.cuts[part].append(c._slot(x, middle, 0.1, a, 3.0, 6.0, 1.6))
    # ճակատի աստիճանավոր շերտը և կամարի իրար մեջ մտած շրջանակները
    step = [(-TOWER, 0), (-TOWER, 10.6), (-3.2, 10.6), (-3.2, 11.5), (-2.75, 11.5), (-2.75, 12.4), (-2.3, 12.4), (-2.3, 13.7), (2.3, 13.7), (2.3, 12.4), (2.75, 12.4), (2.75, 11.5), (3.2, 11.5), (3.2, 10.6), (TOWER, 10.6), (TOWER, 0)][::-1]
    front(c, "walls_relief", step, 0, FACE, 0, -90, 0.4)
    c.cuts["walls_relief"].append(c._slot(0, FACE - 0.4, -0.1, -90, 5.9, 7.7, 0.41))
    c.cuts["walls_relief"].append(c._slot(0, FACE - 0.2, -0.1, -90, 5.1, 7.25, 1.0))
    arch(c, "trim", 0, FACE - 0.1, 0, -90, 4.7, 6.95, 0.24, 0.12)
    band(c, "trim", 0, FACE - 0.4, 4.7, -90, 5.9, 0.3, 0.12, 20)
    front(c, "trim", [(-2.0, 0), (2.0, 0), (2.0, 0.3), (-2.0, 0.3)], 0, FACE - 0.4, 14.0 - 0.45, -90, 0.5)
    bell(c, 0, middle, 16.0, 1.0, 14)
    c.box("wood", 0, middle, 2 * TOWER - 1.5, 0.3, 17.5, 17.8)
    # քարե խաչը՝ պատվանդանի վրա, ներքևում՝ երկու թև
    y = FACE + 0.75
    c.box("walls_relief", 0, y, 2.6, 1.3, TOP - 0.1, TOP + 0.7)
    stone = [(-0.45, 0), (0.45, 0), (0.45, 2.5), (1.5, 2.5), (1.5, 3.45), (0.45, 3.45), (0.45, 4.6), (-0.45, 4.6), (-0.45, 3.45), (-1.5, 3.45), (-1.5, 2.5), (-0.45, 2.5)]
    front(c, "walls_relief", stone, 0, y, TOP + 0.6, -90, 0.42, 0.42)
    for s in (-1, 1):
        front(c, "walls_relief", [(s * 0.3, 0), (s * 1.15, 0.1), (s * 1.3, 1.35), (s * 0.95, 1.1), (s * 0.3, 0.35)], 0, y, TOP + 0.6, -90, 0.3, 0.3)


def west(c):
    c.solid["bell"], c.cuts["bell"], c.colors["bell"] = [], [], (0.42, 0.33, 0.16)
    hall(c)
    tower(c)
    for s in (-1, 1):
        chapel(c, s * 16.9, -36.5)

# Ինչ է անում այս ֆայլը. կառուցում է տաճարի արևմտյան մասը. կանչում է lusavorich.py-ը։
