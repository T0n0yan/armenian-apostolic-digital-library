"""Խոր Վիրապի Սուրբ Աստվածածին եկեղեցին՝ Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Հիմքի չափը OpenStreetMap-ի եզրագծից է (19.4 × 11.2 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from church_details import along, front, hood, khachkar_cross, lean, order, pitched
from church_kit import Church, n, rad, rect
from khor_virap_stones import stones, yard
from khor_virap_tower import tower
from ornaments import box2, circle, frame, loop, quatrefoil, rosette

X, Y = 5.6, 9.7  # պատերի կես չափերը
SIDE, ARM = 7.7, 3.9  # կողքի քիվը և խաչի թևի կես լայնությունը
R = "relief"


def body(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.3, 0.3)
    c.box("walls", 0, 0, 2 * X, 2 * Y, 0, SIDE)
    c.box("walls", 0, 0, 2 * ARM, 2 * Y, 5, 8.9)
    c.box("walls", 0, 0, 2 * X, 2 * ARM, 5, 8.9)
    pitched(c, ARM, 8.9, 2.3, -Y, Y, over=0.25, out=0.16, thick=0.2, edge="trim")
    pitched(c, ARM, 8.96, 3.1, -X - 0.02, X + 0.02, "x", over=0.25, out=0.18, thick=0.2, edge="trim")
    for s in (-1, 1):
        for t in (-1, 1):  # կողային ցածր տանիքները՝ թևից մինչև ծայրը
            start, end = sorted((t * (ARM - 0.1), t * (Y + 0.14)))
            lean(c, (s * (ARM - 0.1), 8.75), (s * (X + 0.25), SIDE - 0.1), start, end)
            c.box("trim", s * (X + 0.05), (start + end) / 2, 0.2, end - start, SIDE - 0.2, SIDE - 0.02)
            side = [(s * (ARM - 0.1), 6), (s * X, 6), (s * X, SIDE - 0.05), (s * (ARM - 0.1), 8.75)]
            along(c, "walls", order(side), *sorted((t * ARM, t * Y)))
    c.prism("pale", rect(0, 0, 2 * X, 2 * Y)(0.015), 5.35, 5.75)  # բաց քարերի գոտին, արևմուտքում՝ երկրորդն էլ
    c.box("pale", 0, -Y, 2 * X, 0.03, 3.95, 4.3)
    for s, a in ((1, 0), (-1, 180)):
        for u in (-2.2, 2.2):
            front(c, "pale", box2(u - 1.3, 8.2, u + 1.3, 8.75), s * (X + 0.02), 0, 0, a, 0.015)


def dome(c):
    """Տասներկու նիստանի թմբուկը՝ վարդյակներով, և խարիսխի չորս փոքր բրգաձև տանիքը։"""
    c.box("walls", 0, 0, 6.5, 6.5, 8, 11.3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            c.box("walls", sx * 2.5, sy * 2.5, 1.9, 1.9, 9, 11.35)
            square = lambda m, h: "[" + ",".join(f"({n(sx * m + px * h)},{n(sy * m + py * h)})" for px, py in ((-1, -1), (1, -1), (1, 1), (-1, 1))) + "]"
            c.solid["roof"].append(f"loft([(11.3,{square(2.55, 1.1)}),(11.45,{square(2.55, 1.1)}),(12.75,{square(2.0, 0.08)})])")
    r, top = 3.4, 16.5
    flat = r * math.cos(rad(15))
    c.drum("mixed_drum", r, 12, 11, top)
    c.drum("trim", r + 0.1, 12, top - 0.22, top - 0.02)
    c.drum("trim", r + 0.22, 12, top - 0.06, top + 0.12)
    c.cone("roof", r + 0.4, 12, top + 0.1, 4.9)
    for i in range(12):
        a = 30 * i
        at = (flat * math.cos(rad(a)), flat * math.sin(rad(a)), 0)
        if i % 3 == 0:
            c.window(*at[:2], 12.1, a, 0.5, 1.75, False, "mixed_drum")
            hood(c, *at[:2], 13.6, a, 0.5, 0.0, 0.1, 0.07)
        if i % 3 == 0:  # ծաղկաձև վարդյակը պատուհանի վրա
            for k in range(6):
                loop(c, R, circle(0.15, 0.2 * math.cos(rad(60 * k)), 14.5 + 0.2 * math.sin(rad(60 * k)), 8), circle(0.08, 0.2 * math.cos(rad(60 * k)), 14.5 + 0.2 * math.sin(rad(60 * k)), 8), at, a, 0.07 + 0.004 * k)
        elif i % 3 == 1:
            rosette(c, R, 0.32, 0, 14.4, at, a, 0.07)
        else:
            loop(c, R, circle(0.3, 0, 14.4), circle(0.22, 0, 14.4), at, a, 0.07)
            front(c, R, quatrefoil(0.21, 0, 14.4, 3), *at, a, 0.05)
    c.cross(0, 0, 21.45, 1.5)


def plaque(c, x, z, w, h, at, a, crosses=1):
    """Պատի մեջ դրված քանդակազարդ քարը՝ խաչերով։"""
    front(c, "braid", box2(x - w / 2, z, x + w / 2, z + h), *at, a, 0.05)
    frame(c, R, box2(x - w / 2, z, x + w / 2, z + h), 0.07, at, a, 0.08)
    for i in range(crosses):
        u = x + (i - (crosses - 1) / 2) * w / crosses
        front(c, R, [(u + px, z + 0.08 + pz) for px, pz in khachkar_cross(min(h - 0.16, 1.25 * w / crosses))], *at, a, 0.1)


def openings(c):
    for s, a in ((1, 0), (-1, 180)):
        at = (s * (X + 0.02), 0, 0)
        c.window(*at[:2], 7.0, a, 0.42, 1.15, False)
        plaque(c, 0, 10.0, 0.62, 1.05, at, a)
        for y in (-6.6, 6.6):
            c.window(s * X, y, 6.1, a, 0.36, 0.95, False)
    at = (0, Y, 0)
    c.window(*at[:2], 6.0, 90, 0.45, 1.35, False)
    plaque(c, 0, 7.85, 1.9, 1.15, at, 90, 3)
    for u in (-3.7, 3.7):
        c.window(-u, Y, 3.0, 90, 0.34, 0.95, False)
    plaque(c, 0, 9.55, 0.6, 0.95, at, 90)
    plaque(c, 0, 9.5, 0.6, 1.0, (0, -Y, 0), -90)
    plaque(c, 4.25, 6.1, 0.8, 1.2, (0, -Y, 0), -90)


def khor_virap():
    c = Church((0.72, 0.50, 0.38), (0.58, 0.42, 0.33), roof=(0.58, 0.43, 0.34), masonry="mixed", pane="glass")
    for part in ("mixed_drum", "pale", "relief", "braid", "basalt_porch", "basalt_ring", "bell", "sill", "rib", "iron", "panel", "sill_plate"):
        c.solid[part], c.cuts[part] = [], []
    c.colors.update(sill_plate=(0.52, 0.37, 0.29), mixed_drum=(0.74, 0.52, 0.40), pale=(0.76, 0.67, 0.56), relief=(0.66, 0.50, 0.40), braid=(0.64, 0.47, 0.37), basalt_porch=(0.40, 0.35, 0.31), basalt_ring=(0.42, 0.37, 0.33), bell=(0.30, 0.24, 0.14), sill=(0.34, 0.30, 0.27), rib=(0.44, 0.38, 0.33), base=(0.46, 0.38, 0.33), wood=(0.26, 0.15, 0.09), iron=(0.14, 0.12, 0.11), panel=(0.36, 0.22, 0.13), cross=(0.20, 0.17, 0.15))
    body(c)
    dome(c)
    openings(c)
    tower(c, -Y)
    stones(c, X, Y)
    yard(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Խոր Վիրապի գլխավոր եկեղեցու դրսի մոդելը. կանչում է churches.py-ը։
