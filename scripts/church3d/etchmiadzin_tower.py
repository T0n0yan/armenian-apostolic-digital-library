"""Մայր Տաճարի զանգակատները՝ արևմտյան եռահարկը (1654–1658) և խորանների վրայի փոքրերը։ Չափերը՝ տես etchmiadzin.py։"""
import math

from church_details import arch, band, bell, front, khachkar_cross, pitched
from church_kit import rad

TOWER_Y, TOWER = -17.0, 3.2  # արևմտյան զանգակատան կենտրոնը և կես լայնությունը
SIDES = ((-90, 0, -1), (0, 1, 0), (180, -1, 0))  # արևմուտք, հարավ, հյուսիս


def pavilion(c, cx, cy, half, z, eave, top, open_w, spring, edge=None):
    """Չորս կողմից բաց կամարներով հարկ՝ չորս ճակտոնով։ `spring`՝ որտեղից է սկսվում կամարը։"""
    c.box("tower", cx, cy, 2 * half, 2 * half, z, eave + 0.02)
    c.box("tower", cx, cy, 2.09 * half, 2.09 * half, spring - half * 0.1, spring)  # խոյակների գոտին
    for axis, mid, at in (("y", cx, cy), ("x", cy, cx)):
        pitched(c, half, eave, top - eave, at - half, at + half, axis, mid, 0.16, 0.16, 0.18, edge, "tower", roof="roof")
    for a in (0, 90, 180, 270):
        x, y = cx + half * math.cos(rad(a)), cy + half * math.sin(rad(a))
        high = spring + open_w / 2
        if a < 180:  # մեկ միջանցիկ կամարը բացում է երկու դիմացի կողմը
            c.cuts["tower"].append(c._slot(x, y, z, a, open_w, high - z, 2 * half + 1, front=1))
        # կողքի տանիքի քիվը ճակտոնի առջևով չի անցնում
        front(c, "roof", [(-half, eave - 0.5), (half, eave - 0.5), (half, eave - 0.03), (0, top - 0.03), (-half, eave - 0.03)], x, y, 0, a, 0.4, 0.02, cut=True)
        band(c, "knot", x, y, spring, a, open_w + 0.12, half * 0.11, 0.07, 22.5 if half > 2 else 30)


def gap(c, part, x, y, z, a, w, h, depth):
    """Փոքր կամարաձև բացվածք՝ քիչ կետերով, որ մոդելը թեթև մնա։"""
    r = w / 2
    arc = [(r * math.cos(rad(k)), h - r + r * math.sin(rad(k))) for k in (0, 45, 90, 135, 180)]
    front(c, part, [(-r, 0), (r, 0), *arc], x, y, z, a, 0.3, depth, cut=True)


def rotunda(c, cx, cy, z, r, count, spring, eave, top, cross):
    """Սյունազարդ տաղավարիկ՝ կամարներով և սրածայր վեղարով։"""
    c.box("tower", cx, cy, 1.5 * r, 1.5 * r, z - r * 0.55, z - r * 0.1)
    c.drum("trim", r * 1.02, count, z - r * 0.15, z + 0.06, cx, cy)
    c.columns(cx, cy, r * 0.84, count, z, spring, r * 0.1, "tower", 180 / count, 7 if r > 2 else 6)
    if r > 2:
        c.columns(cx, cy, r * 0.84, count, spring - r * 0.13, spring + 0.02, r * 0.15, "tower", 180 / count, 5)
    c.drum("arcade", r * 0.98, count, spring, eave, cx, cy)
    side = 2 * r * 0.98 * math.sin(math.pi / count)
    flat = r * 0.98 * math.cos(math.pi / count)
    for i in range(count):
        a = 360 * i / count
        gap(c, "arcade", cx + flat * math.cos(rad(a)), cy + flat * math.sin(rad(a)), spring - 0.5, a, side * 0.66, 0.5 + side * 0.36, r)
    c.drum("trim", r * 1.05, count, eave - 0.12, eave + 0.05, cx, cy)
    c.cone("roof", r * 1.12, count, eave + 0.02, top - eave, cx, cy)
    c.cross(cx, cy, top + 0.12, cross, 6)


def ground(c):
    """Առաջին հարկը՝ երեք կամարով, սյունիկներով և քանդակազարդ գոտիով։"""
    y = TOWER_Y
    c.box("base", 0, y, 2 * TOWER + 0.5, 2 * TOWER + 0.5, 0, 0.45)
    c.box("tower", 0, y, 2 * TOWER, 2 * TOWER, 0, 9)
    c.box("tower", 0, y, 2 * TOWER + 0.24, 2 * TOWER + 0.24, 3.9, 4.2)
    c.cuts["tower"].append(f"box(4.3,4.3,6.4,at=(0,{y},3.65))")
    c.cuts["base"].append(f"box(2.4,8,3,at=(0,{y - 2},1.65))")
    c.cuts["base"].append(f"box(8,2.4,3,at=(0,{y},1.65))")
    for a, dx, dy in SIDES:
        x, yy = dx * TOWER, y + dy * TOWER
        c.cuts["tower"].append(c._slot(x, yy, 0.12, a, 2.4, 5.3, 1.6, front=1))
        c.cuts["tower"].append(c._slot(x, yy, 0.12, a, 3.3, 5.75, 0.28, front=1))
        band(c, "knot", x, yy, 4.2, a, 3.34, 0.3, 0.07, 22.5)
        band(c, "trim", x, yy, 4.2, a, 4.3, 0.16, 0.12, 22.5)
        ux, uy = -math.sin(rad(a)), math.cos(rad(a))
        for s in (-1, 1):
            gap(c, "tower", x + ux * s * 2.45, yy + uy * s * 2.45, 1.0, a, 0.85, 2.5, 0.1)
            for off in (1.52, 3.06):
                px, py = x + ux * s * off - dx * 0.06, yy + uy * s * off - dy * 0.06
                c.solid["trim"].append(f"cyl(0.14,3.4,segs=5,at=({px:.3f},{py:.3f},2.2))")
    for part, d, z0, z1 in (("trim", 0.12, 7.0, 7.22), ("knot", 0.07, 7.2, 8.72), ("trim", 0.28, 8.7, 9.1)):
        c.box(part, 0, y, 2 * (TOWER + d), 2 * (TOWER + d), z0, z1)
    front(c, "wood", [(-1.05, 0.2), (1.05, 0.2), (1.05, 4.0), (-1.05, 4.0)], 0, y + 2.15, 0, -90, 0.06)
    arch(c, "knot", 0, y + 2.15, 0.2, -90, 2.1, 4.2, 0.35, 0.09)


def railing(c):
    """Երկրորդ հարկի մետաղե ճաղավանդակը։"""
    reach = 2.35
    for a, dx, dy in SIDES:
        x, y = dx * reach, TOWER_Y + dy * reach
        flat = lambda long: (0.05, long) if dx else (long, 0.05)
        for z in (9.24, 10.05):
            c.box("rail", x, y, *flat(2.9), z, z + 0.06)
        at = ",".join(f"({x + (0 if dx else k):.3f},{y + (k if dx else 0):.3f},9.675)" for k in [-1.2 + 0.4 * i for i in range(7)])
        c.solid["rail"].append(f"box(0.04,0.04,0.75,at=[{at}])")


def link(c, west):
    """Զանգակատան և տաճարի միջև գտնվող մասը՝ խաչով զույգ պատուհանը երկու կողմում։"""
    start, mid = TOWER_Y + TOWER - 0.1, -11.85
    c.box("walls", 0, (start + west) / 2, 7.5, west - start + 0.2, 0, 8.9)
    c.box("trim", 0, (start + west) / 2, 7.74, west - start + 0.2, 8.42, 8.66)
    c.box("base", 0, (start + west) / 2, 8.4, west - start + 0.2, 0, 1.3)
    c.box("tower", 0, mid, 6.2, 4.3, 8.8, 12.3)
    pitched(c, 2.15, 12.3, 1.95, -3.1, 3.1, "x", mid, 0.2, 0.2, 0.18, "trim", "tower", roof="roof")
    for a, s in ((0, 1), (180, -1)):
        x = s * 3.1
        c.window(x, mid, 9.85, a, 1.7, 2.5, False, "tower", 0.4)
        band(c, "knot", x, mid, 11.5, a, 1.76, 0.24, 0.08)
        c.box("trim", x - s * 0.12, mid, 0.18, 0.16, 9.85, 11.1)
        front(c, "trim", khachkar_cross(1.15), x - s * 0.12, mid, 11.05, a, 0.09, 0.09)
        for k in (-1, 1):
            band(c, "trim", x - s * 0.1, mid + k * 0.45, 10.9, a, 0.56, 0.13, 0.03, 60)


def west_tower(c, west):
    ground(c)
    pavilion(c, 0, TOWER_Y, 2.85, 9, 13.5, 15.9, 2.8, 12.0, "trim")
    railing(c)
    bell(c, 0, TOWER_Y - 1.2, 11.7, 0.75, 7)
    rotunda(c, 0, TOWER_Y, 16.3, 2.4, 8, 18.2, 19.5, 23.5, 1.5)
    link(c, west)


def small_tower(c, cx, cy, z, up=0.0):
    """Խորանի վրայի փոքր զանգակատունը (հարավ, հյուսիս, արևելք)։"""
    pavilion(c, cx, cy, 1.75, z, 12.3 + up, 13.6 + up, 2.0, 11.35 + up)
    rotunda(c, cx, cy, 13.95 + up, 1.42, 6, 15.4 + up, 16.25 + up, 18.9 + up, 1.0)

# Ինչ է անում այս ֆայլը. Մայր Տաճարի չորս զանգակատները. կանչում է etchmiadzin.py-ը։
