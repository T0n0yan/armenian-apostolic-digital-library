"""Հաղարծինի մյուս շենքերը՝ Սուրբ Գրիգորի գավիթը, փոքր գմբեթավոր եկեղեցիները, Կաթողիկեն և քանդված հին գավիթը։"""
from church_details import along, front, pitched
from church_kit import rect
from ornaments import box2, frame
from vank import ball, corner, crossed, gabled_hall, portal, round_drum, skylight, slit

OLD = (-9.0, 6.4, -21.5, -7.5)  # քանդված գավթի եզրերը՝ x0, x1, y0, y1


def gavit(c):
    """Սուրբ Գրիգորի գավիթը՝ ութանիստ երդիկով, և կողքի փոքր Կաթողիկեն։"""
    x, y, hx, hy, part = 18.55, -13.2, 7.95, 6.5, "mixed_gavit"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    gabled_hall(c, x, y, hx, hy, 4.9, 2.0, part, ribs=1.5)
    skylight(c, x, y, 2.6, 7.0)
    west = (x, y - hy)
    portal(c, west, -90, 0, ((2.9, 3.7, 0.3, 0.14, "braid"), (2.2, 3.3, 0.2, 0.22, "trim")), (1.3, 2.3), 0.15, part)
    frame(c, "relief", box2(-1.7, 0.15, 1.7, 4.1), 0.16, (*west, 0), -90, 0.08)
    for u in (-5, 5):
        slit(c, west, -90, u, 3.0, 0.32, 1.2, part)
    for u in (-3.3, 3.3):
        slit(c, (x - hx, y), 180, u, 2.9, 0.36, 1.3, part)
        slit(c, (x + hx, y), 0, u, 2.9, 0.36, 1.3, part)
    c.box(part, 12.5, -1.8, 4.1, 6.4, 0, 3.9)
    pitched(c, 2.05, 3.9, 1.4, -5.0, 1.4, "y", 12.5, 0.18, 0.12, 0.18, "trim", part, ribs=0.8)
    slit(c, (12.5, 1.4), 90, 0, 2.3, 0.28, 1.0, part)


def small_church(c, x, y, hx, hy, arm, eave, rise, base, top, cap):
    """Փոքր գմբեթավոր եկեղեցի՝ խաչաձև տանիքով։"""
    c.steps(rect(x, y, 2 * hx, 2 * hy), 1, 0.2, 0.3)
    crossed(c, (x, y), "walls", arm, hy, hx, eave, rise, ribs=1.4)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (x, y), "walls", sx, sy, arm - 0.1, hx, arm - 0.1, hy, eave - 0.1, eave - 1.1, 1.1)
    round_drum(c, (x, y), arm, base - 1.0, top, cap, "mixed_drum", 20, 0.25, 12, 90, (0.28, 1.0), 0.9, top - 1.8)
    for a, at in ((90, (x, y + hy)), (0, (x + hx, y)), (180, (x - hx, y)), (-90, (x, y - hy))):
        slit(c, at, a, 0, eave - 2.3, 0.28, 1.1)


def old_gavit(c):
    """Քանդված գավիթը եկեղեցու արևմուտքում՝ պատերի մնացորդներ, սյուներ և երկու կամար։"""
    x0, x1, y0, y1 = OLD
    part = "mixed_old"
    north = [(y0, 0), (y1, 0), (y1, 3.6), (y1 - 2.2, 3.6), (y1 - 3, 2.7), (y1 - 6, 2.9), (y1 - 7, 2.0), (y0 + 3, 2.2), (y0 + 2, 1.5), (y0, 1.6)]
    south = [(y0, 0), (y1, 0), (y1, 3.2), (y1 - 1.5, 3.2), (y1 - 2.4, 1.9), (y1 - 6.5, 1.7), (y1 - 7.4, 1.1), (y0, 1.2)]
    along(c, part, north, x0, x0 + 0.9, "x")
    along(c, part, south, x1 - 0.9, x1, "x")
    along(c, part, [(x0, 0), (x1, 0), (x1, 1.2), (1.6, 1.3), (1.6, 0.2), (-1.4, 0.2), (-1.4, 1.5), (-5, 2.1), (x0, 1.6)], y0, y0 + 0.9)
    c.box("base", (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - 0.2, y1 - y0, 0, 0.12)
    for x, y, h in ((-3.9, -11.6, 3.1), (1.6, -11.6, 2.9), (-3.9, -17.3, 2.2), (1.6, -17.3, 1.5)):  # սյուների մնացորդները
        c.box("trim", x, y, 1.15, 1.15, 0, 0.45)
        c.drum("relief", 0.4, 12, 0.4, h, x, y)
        if h > 2.5:
            c.box("trim", x, y, 1.1, 1.1, h - 0.3, h + 0.15)
    for x in (-6.45, 4.0):  # պատին կպած կամարները
        wide = 3.6 if x < 0 else 3.4
        c.solid["trim"].append(f"({c._slot(x, -11.1, 0.1, -90, wide + 0.9, 4.9, 0.1, front=0.8)} | cut({c._slot(x, -11.1, -1, -90, wide, 5.55, 0.9, front=1.5)}))")
    front(c, "stone_plate", box2(-0.5, 0.1, 0.5, 1.9), 5.0, y1 - 0.35, 0, -90, 0.15)
    ball(c, -8.5, y1 - 1, 3.7, 0.28, part)

# Ինչ է անում այս ֆայլը. Հաղարծինի կից շենքերը. կանչում է haghartsin.py-ը։
