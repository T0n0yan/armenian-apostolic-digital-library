"""Գոշավանքի գավիթը, երկհարկ գրատուն-զանգակատունը և քանդված սեղանատան պատը։"""
from church_details import along, band, front, pitched
from church_kit import n, rect
from ornaments import box2, frame
from vank import corner, crossed, gabled_hall, portal, round_drum, skylight, slit

GAVIT = (-0.25, -14.05, 7.75, 7.25)
TOWER = (-14.5, -10.8, 4.8, 5.1)


def gavit(c):
    x, y, hx, hy = GAVIT
    part = "mixed_gavit"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    gabled_hall(c, x, y, hx, hy, 5.9, 2.0, part, ribs=1.3)
    skylight(c, x, y, 2.3, 8.0, 0.3, 0.9)
    c.cone("metal", 1.3, 8, 8.9, 1.5, x, y)
    c.cross(x, y, 10.5, 0.8)
    west = (x, y - hy)
    here = (*west, 0)
    frame(c, "braid", box2(-1.5, 0.15, 1.5, 4.2), 0.32, here, -90, 0.16)
    portal(c, west, -90, 0, ((2.6, 3.5, 0.3, 0.24, "trim"), (2.05, 3.2, 0.2, 0.14, "relief")), (1.4, 2.25), 0.15, part, leaf=False)
    front(c, "trim", box2(-1.95, 4.5, 1.95, 4.75), *here, -90, 0.26)
    slit(c, west, -90, 0, 5.3, 0.26, 0.9, part)
    for u in (-4.6, 4.6):
        slit(c, west, -90, u, 3.9, 0.3, 1.1, part)
    for u in (-4, 4):
        slit(c, (x + hx, y), 0, u * 0.3, 3.9, 0.3, 1.1, part)
    c.box("walls", 9.5, -8.75, 4.0, 2.9, 0, 2.7)  # Սրբոց Առաքելոց փոքր մատուռը
    pitched(c, 1.45, 2.7, 0.8, 7.5, 11.5, "x", -8.75, 0.15, 0.12, 0.18, "trim", "walls", ribs=1.0)


def bell_library(c):
    """Ներքևում՝ գրատունը, վերևում՝ խաչաձև եկեղեցի-զանգակատունը, արևմուտքից՝ բարձովի աստիճան։"""
    x, y, hx, hy = TOWER
    c.box("walls", x, y, 2 * hx, 2 * hy, 0, 6.0)
    low = ",".join(f"({n(a)},{n(b)})" for a, b in rect(x, y, 2 * hx, 2 * hy)(0.15))
    high = ",".join(f"({n(a)},{n(b)})" for a, b in rect(x, y, 6.8, 7.2)(0))
    c.solid["roof"].append(f"loft([(5.98,[{low}]),(6.9,[{high}])])")
    crossed(c, (x, y), "walls", 2.55, 3.6, 3.4, 10.4, 2.1, ribs=1.1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (x, y), "walls", sx, sy, 2.45, 3.4, 2.45, 3.6, 9.9, 9.3, 1.1)
    round_drum(c, (x, y), 1.6, 11.2, 13.5, 2.7, "mixed_drum", 20, 0.4, 12, 0, size=0.95, roof="metal")
    west = (x, y - 3.6)
    c.cuts["walls"].append(c._slot(*west, 7.0, -90, 1.1, 2.1, 0.6, False))
    c.solid["dark"].append(c._slot(*west, 6.98, -90, 1.14, 2.14, 0.75, False, front=-0.45))
    band(c, "trim", *west, 9.1, -90, 1.4, 0.26, 0.15)
    slit(c, (x + 3.4, y), 0, 0, 7.9, 0.5, 1.4)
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
