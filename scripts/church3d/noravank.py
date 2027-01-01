"""Նորավանքի Սուրբ Աստվածածին (Բուրթելաշեն, 1339)՝ Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Ներքևի չափը OpenStreetMap-ի եզրագծից է (12.2 × 10 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from church_details import lean, pitched
from church_kit import Church, n, rad, rect
from noravank_front import east, sides, west
from noravank_yard import yard

LOW_X, LOW_Y, FLOOR = 5.0, 6.1, 5.3  # ներքևի հարկի կես չափերը և բարձրությունը
UP_X, UP_Y = 4.75, 5.85  # վերևի հարկը մի քիչ նեղ է
ARM, EAVE, RISE = 3.5, 11.0, 3.3  # խաչաձև թևերի կես լայնությունը, քիվը և ճակտոնը


def body(c):
    c.steps(rect(0, 0, 2 * LOW_X, 2 * LOW_Y), 3, 0.24, 0.38)
    c.box("walls", 0, 0, 2 * LOW_X, 2 * LOW_Y, 0, FLOOR)
    c.prism("trim", rect(0, 0, 2 * LOW_X, 2 * LOW_Y)(0.14), FLOOR - 0.16, FLOOR + 0.08)
    c.prism("trim", rect(0, 0, 2 * LOW_X, 2 * LOW_Y)(0.05), FLOOR, FLOOR + 0.24)
    c.box("aged_up", 0, 0, 2 * UP_X, 2 * UP_Y, FLOOR, 9.9)
    pitched(c, ARM, EAVE, RISE, -UP_Y - 0.03, UP_Y + 0.03, over=0.12, out=0.2, thick=0.2, edge="trim", wall="aged_up", ribs=0.75)
    pitched(c, ARM, EAVE - 0.04, RISE, -UP_X - 0.03, UP_X + 0.03, "x", over=0.12, out=0.2, thick=0.2, edge="trim", wall="aged_up", ribs=0.75)
    c.box("aged_up", 0, 0, 2 * UP_X + 0.06, 2 * ARM, FLOOR, EAVE)
    c.box("aged_up", 0, 0, 2 * ARM, 2 * UP_Y + 0.06, FLOOR, EAVE)
    for s in (-1, 1):  # անկյունների ցածր տանիքները
        for t in (-1, 1):
            start, end = sorted((t * (ARM - 0.1), t * (UP_Y + 0.25)))
            c.solid["aged_up"].append(f"box({n(UP_X - ARM + 0.1)},{n(UP_Y - ARM + 0.1)},1,at=({n(s * (UP_X + ARM - 0.1) / 2)},{n(t * (UP_Y + ARM - 0.1) / 2)},9.75))")
            lean(c, (s * (ARM - 0.15), 10.85), (s * (UP_X + 0.3), 10.05), start, end, 0.75)
        c.box("trim", s * (UP_X + 0.06), 0, 0.2, 2 * UP_Y + 0.2, 9.82, 10.02)


def rotunda(c):
    """Սյունազարդ գմբեթը՝ 12 սյունով, կամարներով և կոնաձև վեղարով։"""
    c.drum("aged_up", 3.15, 24, 12.2, 15.0)
    c.drum("trim", 3.32, 24, 14.1, 14.32)
    c.drum("trim", 3.38, 24, 14.9, 15.16)
    c.drum("dark", 2.1, 24, 15.1, 15.22)
    for z0, z1, r in ((15.1, 15.34, 0.34), (16.66, 16.98, 0.34)):
        c.columns(0, 0, 2.78, 12, z0, z1, r, "trim", 15, 8)
    c.columns(0, 0, 2.78, 12, 15.2, 16.9, 0.21, "trim", 15, 12)
    c.drum("aged_ring", 3.1, 24, 16.9, 18.35)
    c.cuts["aged_ring"].append(f"extrude2d([{','.join(f'({n(x)},{n(y)})' for x, y in c.ring(2.42, 24))}],16,18.1)")
    for i in range(12):
        a = 30 * i
        x, y = 3.1 * math.cos(rad(a)), 3.1 * math.sin(rad(a))
        c.cuts["aged_ring"].append(c._slot(x, y, 16.5, a, 1.08, 1.3, 1.2))
    c.drum("trim", 3.25, 24, 18.25, 18.45)
    c.drum("trim", 3.4, 24, 18.42, 18.62)
    c.cone("roof", 3.58, 24, 18.6, 4.5)
    for i in range(24):  # վեղարի քարե կողերը
        slope = math.degrees(math.atan2(4.5, 3.58))
        c.solid["rib"].append(f"(box(5.5,0.1,0.14) | rot(0,{n(slope)},0) | move(1.83,0,20.88) | rot(0,0,{n(15 * i + 7.5)}))")
    c.cross(0, 0, 23.2, 1.5)


def noravank():
    c = Church((0.80, 0.64, 0.46), (0.83, 0.69, 0.52), roof=(0.50, 0.42, 0.34), masonry="aged")
    for part in ("aged_up", "aged_ring", "rib", "relief", "braid", "stone_plate"):
        c.solid[part], c.cuts[part] = [], []
    wall = c.colors["walls"]
    c.colors.update(aged_up=wall, aged_ring=wall, rib=(0.44, 0.37, 0.30), braid=(0.96, 0.78, 0.58), stone_plate=(0.68, 0.53, 0.39), relief=(0.84, 0.68, 0.49), base=(0.62, 0.50, 0.37))
    body(c)
    rotunda(c)
    east(c, LOW_Y, UP_Y + 0.03, FLOOR)
    west(c, LOW_Y, UP_Y + 0.03, FLOOR, LOW_X)
    for s, a in ((1, 0), (-1, 180)):
        sides(c, s, a, LOW_X, UP_X + 0.03, FLOOR)
    yard(c, LOW_Y, UP_Y + 0.03, FLOOR)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Նորավանքի Բուրթելաշեն եկեղեցու դրսի մոդելը. կանչում է churches.py-ը։
