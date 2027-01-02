"""Գոշավանքի գավիթը, երկհարկ գրատուն-զանգակատունը և քանդված սեղանատան պատը։"""
from church_details import along, band, front, pitched
from church_kit import n, rect
from ornaments import box2, circle, frame
from vank import corner, crossed, gabled_hall, portal, round_drum, skylight, spot
from weave import eyebrow, shaft, tent, weave

GAVIT = (-0.25, -14.05, 7.75, 7.25)
TOWER = (-14.5, -10.8, 4.8, 5.1)


def gavit(c):
    x, y, hx, hy = GAVIT
    part = "mixed_gavit"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    gabled_hall(c, x, y, hx, hy, 5.9, 2.0, part, ribs=0.9)
    skylight(c, x, y, 2.3, 8.0, 0.3, 0.9)
    c.cone("metal", 1.3, 8, 8.9, 1.5, x, y)
    c.cross(x, y, 10.5, 0.8)
    west = (x, y - hy)
    gavit_door(c, west, part)
    eyebrow(c, west, -90, 0, 5.35, 0.26, 0.85, part, 0.42, 0.14, 0.14)
    for u in (-4.6, 4.6):
        eyebrow(c, west, -90, u, 3.9, 0.3, 1.1, part, 0.18, 0.13, 0.1)
    for s, turn in ((1, 0), (-1, 180)):
        for u in (-4.4, 4.4):
            eyebrow(c, (x + s * hx, y), turn, u, 3.9, 0.3, 1.1, part, 0.2, 0.14, 0.12)
    apostles(c)


def gavit_door(c, west, part):
    """Շքամուտքը՝ հյուսկեն լայն շրջանակ, սյուների վրա հենված կամարներ, վերևում՝ ծանր քիվ։"""
    a, here = -90, (*west, 0)
    frame(c, "red_plate", box2(-1.5, 0.15, 1.5, 4.0), 0.44, here, a, 0.12)
    weave(c, "relief", [(-1.72, 0.3), (-1.72, 4.0)], 0.36, 0.24, here, a, 0.18, 0.032)
    weave(c, "relief", [(1.72, 0.3), (1.72, 4.0)], 0.36, 0.24, here, a, 0.18, 0.032)
    for w in (1.48, 1.96):
        frame(c, "trim", box2(-w, 0.15, w, 4.46 if w > 1.5 else 4.0), 0.08, here, a, 0.2)
    portal(c, west, a, 0, ((2.76, 3.66, 0.16, 0.26, "trim"), (2.4, 3.48, 0.14, 0.16, "trim"), (2.08, 3.3, 0.14, 0.22, "trim")), (1.4, 2.25), 0.15, part, leaf=False)
    for s in (-1, 1):
        shaft(c, west, a, s * 1.0, 0.15, 2.4, 0.08)
        shaft(c, west, a, s * 1.25, 0.15, 2.4, 0.1)
    front(c, "red_plate", [(px, 2.42 + pz) for px, pz in circle(0.9, 0, 0, 20)[:11]], *here, a, 0.05)
    front(c, "stone_plate", [(-0.2, 2.44), (0.2, 2.44), (0.12, 3.28), (-0.12, 3.28)], *here, a, 0.08)
    for z0, z1, w, out in ((4.5, 4.62, 2.05, 0.2), (4.62, 4.8, 2.2, 0.34)):
        front(c, "trim", box2(-w, z0, w, z1), *here, a, out)
    c.box("base", west[0], west[1] - 0.45, 3.0, 0.9, -0.1, 0.14)


def apostles(c):
    """Սրբոց Առաքելոց փոքր կրկնակի մատուռը՝ արևմուտքից երկու բաց կամարով, մեջտեղում՝ քանդակած սյուն։"""
    x, y, hx, hy = 9.6, -8.75, 2.1, 1.45
    c.steps(rect(x, y, 2 * hx, 2 * hy), 1, 0.22, 0.22)
    c.box("walls", x, y, 2 * hx, 2 * hy, 0, 2.7)
    pitched(c, hy, 2.7, 0.8, x - hx, x + hx, "x", y, 0.15, 0.12, 0.18, "trim", "walls", ribs=0.5)
    c.prism("trim", rect(x, y, 2 * hx, 2 * hy)(0.1), 2.52, 2.68)
    west = (x, y - hy)
    for u in (-0.75, 0.75):
        px, py = spot(west, -90, u)
        c.cuts["walls"].append(c._slot(px, py, 0.12, -90, 1.0, 2.15, 1.1))
        c.solid["dark"].append(c._slot(px, py, 0.1, -90, 1.04, 2.19, 1.25, front=-1.0))
        band(c, "trim", px, py, 1.78, -90, 1.04, 0.13, 0.14, 15)
    for u in (-1.34, 0, 1.34):
        shaft(c, west, -90, u, 0.05, 1.8, 0.11)


def bell_library(c):
    """Ներքևում՝ գրատունը, վերևում՝ խաչաձև եկեղեցի-զանգակատունը, արևմուտքից՝ բարձովի աստիճան։"""
    x, y, hx, hy = TOWER
    c.box("walls", x, y, 2 * hx, 2 * hy, 0, 6.0)
    low = ",".join(f"({n(a)},{n(b)})" for a, b in rect(x, y, 2 * hx, 2 * hy)(0.15))
    high = ",".join(f"({n(a)},{n(b)})" for a, b in rect(x, y, 6.8, 7.2)(0))
    c.solid["roof"].append(f"loft([(5.98,[{low}]),(6.9,[{high}])])")
    crossed(c, (x, y), "walls", 2.55, 3.6, 3.4, 10.4, 2.1, ribs=0.75)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (x, y), "walls", sx, sy, 2.45, 3.4, 2.45, 3.6, 9.9, 9.3, 0.7)
            tent(c, x + sx * 1.1, y + sy * 1.1, 0.6, 9, 11.45, 0.45, over=0.1, ribs=2)
    round_drum(c, (x, y), 1.6, 11.2, 13.5, 2.7, "mixed_drum", 20, 0.4, 20, 0, size=0.95, roof="metal")
    west = (x, y - 3.6)
    c.cuts["walls"].append(c._slot(*west, 7.0, -90, 1.1, 2.1, 0.6, False))
    c.solid["dark"].append(c._slot(*west, 6.98, -90, 1.14, 2.14, 0.75, False, front=-0.45))
    here = (*west, 0)
    for w, thick, out in ((1.3, 0.13, 0.16), (1.58, 0.14, 0.1)):  # դռան կամարը՝ կիսասյուներով, թեմփանը
        band(c, "trim", *west, 9.1, -90, w, thick, out, 15)
    front(c, "stone_plate", [(px, 9.1 + pz) for px, pz in circle(0.64, 0, 0, 16)[:9]], *here, -90, 0.04)
    for s in (-1, 1):
        shaft(c, west, -90, s * 0.74, 7.0, 9.15, 0.09)
    front(c, "trim", box2(-1.1, 6.86, 1.1, 7.0), *here, -90, 0.3)
    for s, turn in ((1, 0), (-1, 180)):
        eyebrow(c, (x + s * 3.4, y), turn, 0, 7.9, 0.5, 1.4, foot=0.22, thick=0.15)
    for u in (-0.5, 0.5):
        eyebrow(c, (x, y + 3.6), 90, u, 8.3, 0.28, 1.2, foot=0.1, thick=0.12)
    for z0, z1, out in ((0, 0.3, 0.35), (0.3, 0.6, 0.18)):
        c.prism("base", rect(x, y, 2 * hx, 2 * hy)(out), z0, z1)
    c.prism("trim", rect(x, y, 2 * hx, 2 * hy)(0.1), 5.7, 5.98)
    for i in range(7):  # պատից դուրս եկած աստիճանները
        c.box("trim", x + 1.0 + 0.5 * i, y - hy - 0.3, 0.55, 0.9, 5.7 - 0.72 * i, 6.0 - 0.72 * i)
    c.box("walls", -8.9, -11.3, 1.8, 7.6, 0, 3.4)  # նեղ անցումը գավթի և գրատան միջև
    c.cuts["walls"].append(c._slot(-8.9, -15.1, -0.1, -90, 1.2, 2.8, 1.2))
    c.solid["dark"].append(c._slot(-8.9, -15.1, -0.12, -90, 1.24, 2.82, 1.4, front=-1.1))


def ruins(c):
    """Քանդված սեղանատան պատը գրատան դիմաց։"""
    along(c, "mixed_old", [(-19.6, 0), (-9.9, 0), (-9.9, 3.0), (-11, 3.5), (-12.4, 4.1), (-13.8, 3.7), (-15.2, 4.3), (-16.8, 3.9), (-18, 3.2), (-19.6, 2.7)], -18.2, -16.9)
    along(c, "mixed_old", [(-26, 0), (-16.95, 0), (-16.95, 2.9), (-19, 2.6), (-21, 1.9), (-23.4, 1.4), (-26, 0.8)], -11.0, -9.9, "x")

# Ինչ է անում այս ֆայլը. Գոշավանքի գավիթը, գրատունը և ավերակը. կանչում է goshavank.py-ը։
