"""Շողակաթի եկեղեցին (Վաղարշապատ, 1694)՝ Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Հիմքի չափը OpenStreetMap-ի եզրագծից է (28.6 × 11.1 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from church_details import bell, pitched
from church_kit import Church, n, rad, rect
from ornaments import rosette
from shoghakat_front import front_wall
from shoghakat_yard import yard

X, Y, PORCH = 5.55, 14.3, -8.0  # կես լայնությունը, կես երկարությունը և գավթի արևելյան եզրը
TOP = 6.3  # պատերի քիվը
EXTRA = {
    "mixed_drum": (0.70, 0.52, 0.42), "mixed_porch": None, "mixed_ring": (0.70, 0.52, 0.42), "relief": (0.74, 0.58, 0.47),
    "braid": (0.70, 0.53, 0.43), "lattice": (0.70, 0.53, 0.43), "wood": (0.34, 0.20, 0.11), "panel": (0.42, 0.26, 0.15),
    "stone_plate": (0.55, 0.41, 0.34), "bell": (0.34, 0.27, 0.15), "base": (0.58, 0.45, 0.37), "cross": (0.20, 0.17, 0.15),
}


def body(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.2, 0.35)
    long, mid = Y - PORCH, (Y + PORCH) / 2
    c.box("walls", 0, mid, 2 * X, long, 0, TOP)
    pitched(c, X, TOP, 3.1, PORCH, Y, over=0.2, out=0.14, thick=0.2, edge="trim")
    c.box("walls", 0, 3, 2 * X + 0.3, 6.6, 0, 7.0)
    pitched(c, 3.3, 7.0, 2.35, -X - 0.15, X + 0.15, "x", 3, 0.15, 0.16, 0.2, edge="trim")
    for s, a in ((1, 0), (-1, 180)):  # հարավի և հյուսիսի նեղ պատուհանները
        c.window(s * (X + 0.15), 3, 6.2, a, 0.4, 1.2, False)
        for y in (-5, 9.5):
            c.window(s * X, y, 4.2, a, 0.36, 1.0, False)
        rosette(c, "relief", 0.28, 0, 8.35, (s * (X + 0.15), 3, 0), a, 0.07)
    c.door(X + 0.15, 3.0, 0, 1.1, 2.4)
    c.window(0, Y, 4.4, 90, 0.45, 1.3, False)
    for x in (-3.5, 3.5):
        c.window(x, Y, 2.8, 90, 0.34, 0.9, False)
    rosette(c, "relief", 0.3, 0, 7.6, (0, Y, 0), 90, 0.07)


def dome(c, y=3.0):
    """Ութանիստ թմբուկը՝ քառակուսի խարիսխի վրա։"""
    c.box("walls", 0, y, 5.9, 5.9, 7, 9.35)
    c.box("trim", 0, y, 6.1, 6.1, 9.2, 9.42)
    c.solid["roof"].append(f"(cone(4.35,3.5,0.75,segs=4) | rot(0,0,45) | move(0,{n(y)},9.77))")
    r, top = 3.0, 13.1
    flat = r * math.cos(rad(22.5))
    c.drum("mixed_drum", r, 8, 9.3, top, 0, y)
    c.drum("trim", r + 0.1, 8, top - 0.24, top - 0.02, 0, y)
    c.drum("trim", r + 0.22, 8, top - 0.06, top + 0.12, 0, y)
    c.cone("roof", r + 0.42, 8, top + 0.1, 4.3, 0, y)
    for i in range(8):
        a = 45 * i
        px, py = flat * math.cos(rad(a)), y + flat * math.sin(rad(a))
        if i % 2 == 0:
            c.window(px, py, 10.5, a, 0.62, 1.5, True, "mixed_drum")
        else:
            rosette(c, "relief", 0.3, 0, 11.7, (px, py, 0), a, 0.07)
    c.cross(0, y, top + 4.3, 1.4)


def belfry(c, y):
    """Վեցսյուն զանգատեղը գավթի վրա՝ եռաձիգ սյուներով։"""
    c.drum("trim", 2.1, 6, 6.6, 7.0, 0, y)
    c.drum("dark", 1.25, 6, 6.9, 7.05, 0, y)
    for k in (-7, 7):  # ամեն անկյունում՝ երկու կից սյուն
        c.columns(0, y, 1.72, 6, 6.95, 8.95, 0.17, "trim", 30 + k, 10)
    for z0, z1 in ((6.95, 7.15), (8.65, 9.0)):
        c.columns(0, y, 1.7, 6, z0, z1, 0.42, "trim", 30, 8)
    c.drum("mixed_ring", 2.05, 6, 8.9, 10.35, 0, y)
    inner = ",".join(f"({n(px)},{n(py)})" for px, py in c.ring(1.42, 6, 0, y))
    c.cuts["mixed_ring"].append(f"extrude2d([{inner}],8,10.2)")
    flat = 2.05 * math.cos(rad(30))
    for i in range(6):
        a = 60 * i
        c.cuts["mixed_ring"].append(c._slot(flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), 8.2, a, 1.2, 1.55, 1))
    c.drum("trim", 2.2, 6, 10.25, 10.47, 0, y)
    c.cone("roof", 2.42, 6, 10.45, 2.9, 0, y)
    c.cross(0, y, 13.3, 1.2)
    bell(c, 0, y, 8.1, 0.65, 14)
    c.box("bell", 0, y, 2.9, 0.12, 8.95, 9.1)


def shoghakat():
    c = Church((0.68, 0.50, 0.40), (0.64, 0.49, 0.40), roof=(0.52, 0.42, 0.34), masonry="mixed")
    for part in EXTRA:
        if part not in c.solid:
            c.solid[part], c.cuts[part] = [], []
    c.colors.update(EXTRA)
    c.colors["mixed_porch"] = c.colors["walls"]
    body(c)
    dome(c)
    front_wall(c, X, -Y, PORCH)
    belfry(c, (PORCH - Y) / 2)
    yard(c, -Y)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Շողակաթի եկեղեցու դրսի մոդելը. կանչում է churches.py-ը։
