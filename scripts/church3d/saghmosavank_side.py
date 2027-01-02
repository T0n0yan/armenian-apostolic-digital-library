"""Սաղմոսավանքի գավիթը՝ հյուսկեն շքամուտքով, երդիկի զանգատեղով, հարավի պատի սրահիկով և խաչքարերի խորշերով։"""
import math

from carved import panel
from church_details import band, front
from church_kit import rect
from ornaments import bar, box2, frame, relief_cross, rosette
from vank import gabled_hall, lantern, portal, skylight, spot
from weave import arch_path, eyebrow, shaft, weave

GAVIT = (-1.4, -13.65, 8.1, 7.6)  # կենտրոնը և կես չափերը
ARC = [(1, 0), (0.97, 0.3), (0.86, 0.55), (0.66, 0.75), (0.36, 0.9), (0, 1)]  # սրածայր կամարի կեսը


def pointed(w, h, x=0.0, z=0.0, rise=0.95):
    """Սրածայր կամարի եզրագիծը. `h`՝ մինչև ծայրը։"""
    k = w / 2
    spring = z + h - k * rise
    right = [(x + k * u, spring + k * rise * v) for u, v in ARC]
    return [(x - k, z), (x + k, z)] + right + [(2 * x - u, v) for u, v in right[-2::-1]]


def porch(c, at, a, u, w, r, spring, apex, deep, part):
    """Դռան կամ խաչքարի առջևի սրահիկ՝ երկու որմնասյուն, կամար և երկթեք քարե ծածկ։"""
    px, py = spot(at, a, u)
    here, half = (px, py, 0), w / 2
    arc = [(r * math.cos(math.radians(k)), spring + r * math.sin(math.radians(k))) for k in range(180, -1, -15)]
    eave = spring + r * 0.75
    front(c, part, [(-half, spring - 0.05), (-r, spring - 0.05), *arc, (r, spring - 0.05), (half, spring - 0.05), (half, eave), (0, apex), (-half, eave)], *here, a, deep, deep)
    for s in (-1, 1):
        mid = s * (r + half) / 2
        wide = (half - r) / 2
        front(c, part, box2(mid - wide, -0.1, mid + wide, spring), *here, a, deep, deep)
        for z0, z1, more in ((0, 0.35, 0.1), (spring - 0.28, spring - 0.14, 0.05), (spring - 0.14, spring, 0.1)):
            front(c, "trim", box2(mid - wide - more, z0, mid + wide + more, z1), *here, a, deep + more, deep)
    band(c, "trim", px, py, spring, a, 2 * r, 0.16, deep + 0.05, 15)
    top = [(-half - 0.2, eave - 0.12), (0, apex + 0.02), (half + 0.2, eave - 0.12)]
    front(c, "trim", [*top, (half + 0.2, eave + 0.12), (0, apex + 0.26), (-half - 0.2, eave + 0.12)], *here, a, deep + 0.18, deep + 0.15)


def lace(c, at, a, low, high, half, hole, center):
    """Շքամուտքի աստղազարդ դաշտը՝ սրածայր կամարի տակ, կլոր կամարից վեր։"""
    spring = high - half * 0.95
    z = low
    while z < high - 0.3:
        v = max(0, (z + 0.13 - spring) / (half * 0.95))
        u1, v1, u0, v0 = next((q[0], q[1], p[0], p[1]) for p, q in zip(ARC, ARC[1:]) if q[1] >= v)
        edge = half * (u0 + (u1 - u0) * (v - v0) / (v1 - v0)) - 0.06
        inner = math.sqrt(max(0, hole ** 2 - (z - 0.13 - center) ** 2)) + 0.03
        if inner < 0.1:
            weave(c, "relief", [(-edge, z), (edge, z)], 0.27, 0.19, at, a, 0.11, 0.024)
        elif edge - inner > 0.3:
            for s in (-1, 1):
                weave(c, "relief", [(s * inner, z), (s * edge, z)], 0.27, 0.19, at, a, 0.11, 0.024)
        z += 0.27


def gavit(c):
    x, y, hx, hy = GAVIT
    part = "mixed_gavit"
    for d, z0, z1 in ((0.5, -0.3, 0.05), (0.2, 0.05, 0.4)):
        c.prism("base", rect(x, y, 2 * hx, 2 * hy)(d), z0, z1)
    gabled_hall(c, x, y, hx, hy, 7.2, 2.7, part, ribs=0.85)
    skylight(c, x, y, 3.2, 10.0, 0.5, 2.0)
    lantern(c, (x, y), 12.2, 1.05, 6, 1.7, 1.9, "trim", 0.9, 0.15)
    west = (x, y - hy)
    gavit_door(c, west, -90, part)
    here = (*west, 0)
    panel(c, 0, 6.9, 0.95, 1.3, here, -90)
    for u, z, w, h in ((-2.9, 6.0, 0.7, 1.1), (2.9, 6.0, 0.6, 0.9)):
        panel(c, u, z, w, h, here, -90)
    band(c, "trim", *spot(west, -90, -2.9), 6.85, -90, 0.72, 0.1, 0.12, 20)
    c.box("base", *spot(west, -90, -2.9), 0.7, 0.35, 0, 0.3)
    front(c, "stone_plate", [(-3.2, 0.3), (-2.6, 0.3), (-2.62, 1.1), (-3.15, 1.15)], *here, -90, 0.3)
    south = (x + hx, y)
    porch(c, south, 0, -4.5, 2.5, 0.8, 2.6, 4.9, 1.35, part)
    panel(c, -4.5, 0.6, 1.2, 2.5, (*south, 0), 0)
    for u, w, z in ((-2.3, 1.15, 3.6), (-0.75, 0.9, 3.25)):  # հարավի պատի խաչքարերով խորշերը՝ սյունիկներով
        panel(c, u, 1.0, w * 0.86, z - 0.75, (*south, 0), 0)
        for k, out in ((0.06, 0.2), (0.34, 0.12)):
            band(c, "trim", *spot(south, 0, u), z, 0, w + k, 0.13, out, 18)
        for s in (-1, 1):
            shaft(c, south, 0, u + s * (w / 2 + 0.1), 0.9, z, 0.08, cap=0.16)
        bar(c, "trim", u - w / 2 - 0.25, 0.74, u + w / 2 + 0.25, 0.92, (*south, 0), 0, 0.26)
    north = (x - hx, y)
    for u in (-3.4, 3.4):
        eyebrow(c, north, 180, u, 4.6, 0.3, 1.3, part, 0.24, 0.13)
    relief_cross(c, "relief", 0, 5.2, 1.5, (*north, 0), 180)


def gavit_door(c, at, a, part):
    """Շքամուտքը՝ աստիճանաձև շրջանակ, սրածայր խորշ՝ աստղազարդով, ներսում՝ կլոր կամար, երեքական կիսասյուն, կիսաբաց դուռ։"""
    here = (*at, 0)
    for w, top, wide, part_of, out in ((2.22, 6.42, 0.22, "trim", 0.26), (2.02, 6.22, 0.2, "trim", 0.16), (1.9, 6.1, 0.12, "relief", 0.2)):
        frame(c, part_of, box2(-w, 0.25, w, top), wide, here, a, out)
    bar(c, "trim", -2.6, 6.62, 2.6, 6.8, here, a, 0.36)
    front(c, "pink_plate", pointed(3.1, 5.2, 0, 0.25), *here, a, 0.07)
    c.cuts["pink_plate"].append(c._slot(*at, 0, a, 2.0, 3.72, 0.5))
    frame(c, "trim", pointed(3.1, 5.2, 0, 0.25), 0.1, here, a, 0.16)
    frame(c, "braid", pointed(3.32, 5.33, 0, 0.25), 0.1, here, a, 0.11)
    lace(c, here, a, 2.75, 5.42, 1.55, 1.5, 2.45)
    for s in (-1, 1):  # կամարի ուսերի վարդյակները
        for u, z in ((1.3, 5.75), (1.62, 5.75), (1.46, 5.45)):
            rosette(c, "relief", 0.15, s * u, z, here, a, 0.1)
    portal(c, at, a, 0, ((2.66, 3.78, 0.16, 0.22, "trim"), (2.36, 3.63, 0.13, 0.3, "trim"), (2.06, 3.48, 0.13, 0.18, "trim")), (1.45, 2.5), 0.25, part, leaf=False)
    for s in (-1, 1):
        for u, r in ((0.88, 0.08), (1.08, 0.09), (1.3, 0.1)):
            shaft(c, at, a, s * u, 0.25, 2.5, r)
    front(c, "pink_plate", [(0.9 * math.cos(math.radians(k)), 2.72 + 0.72 * math.sin(math.radians(k))) for k in range(0, 181, 15)], *here, a, 0.05)
    for r in (0.26, 0.5):
        weave(c, "relief", arch_path(2 * r, 2.78, 2.76, 18), 0.18, 0.15, here, a, 0.09, 0.018)
    bar(c, "relief", -0.86, 2.66, 0.86, 2.78, here, a, 0.12)
    c.solid["wood"].append(c._slot(*spot(at, a, -0.36), 0.28, a, 0.66, 2.44, 0.5, False, front=-0.2))

# Ինչ է անում այս ֆայլը. Սաղմոսավանքի գավիթը, սրածայր կամարն ու դռան սրահիկը. կանչում են saghmosavank.py-ը, saghmosavank_library.py-ը և goshavank_grigor.py-ը։
