"""Հաղարծինի մյուս շենքերը՝ Սուրբ Գրիգորի գավիթը, փոքր գմբեթավոր եկեղեցիները, Կաթողիկեն և քանդված հին գավիթը։"""
from church_details import along, front, pitched, rib
from church_kit import n, rect
from haghartsin_face import cross_window
from ornaments import bar, box2, frame
from vank import ball, corner, crossed, gabled_hall, portal, round_drum, skylight, slit
from weave import eyebrow, shaft, tent

OLD = (-9.0, 6.4, -21.5, -7.5)  # քանդված գավթի եզրերը՝ x0, x1, y0, y1


def gavit(c):
    """Սուրբ Գրիգորի գավիթը՝ ութանիստ երդիկով, և կողքի փոքր Կաթողիկեն։"""
    x, y, hx, hy, part = 18.55, -13.2, 7.95, 6.5, "mixed_gavit"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    gabled_hall(c, x, y, hx, hy, 4.9, 2.0, part, ribs=0.9)
    skylight(c, x, y, 3.1, 7.0, 0.5, 1.5)
    for k in range(16):  # երդիկի վրանի կողերը
        rib(c, 22.5 * k, 3.3, 0, 0.84, 7.56, 1.5, x, y, 0.11)
    hall_door(c, (x, y - hy), -90, part)
    cross_window(c, (x, y - hy), -90, 4.35, part, 0.8)
    for u in (-5.4, -3.2, 3.2, 5.4):
        eyebrow(c, (x, y - hy), -90, u, 3.0, 0.24, 0.75, part, 0.2, 0.13, 0.12)
    for s, turn in ((-1, 180), (1, 0)):
        eyebrow(c, (x + s * hx, y), turn, -0.8, 2.2, 0.62, 2.0, part, 0.2, 0.16)
        eyebrow(c, (x + s * hx, y), turn, -4.7, 2.9, 0.22, 0.6, part, 0.18, 0.12, 0.1)
        for k in range(4):  # մեծ պատուհանի երկաթյա ճաղերը
            bar(c, "cross", -1.05, 2.5 + 0.4 * k, -0.55, 2.53 + 0.4 * k, (x + s * (hx - 0.2), y, 0), turn, 0.02)
    c.box(part, 12.5, -1.8, 4.1, 6.4, 0, 3.9)
    pitched(c, 2.05, 3.9, 1.4, -5.0, 1.4, "y", 12.5, 0.18, 0.12, 0.18, "trim", part, ribs=0.8)
    slit(c, (12.5, 1.4), 90, 0, 2.3, 0.28, 1.0, part)


def hall_door(c, west, a, part):
    """Գավթի շքամուտքը՝ սրածայր կամար, զույգ կիսասյուներ, շուրջը՝ աստիճանավոր շրջանակ։"""
    here = (*west, 0)
    portal(c, west, a, 0, ((2.5, 3.45, 0.16, 0.12, "trim"), (2.1, 3.2, 0.16, 0.2, "trim")), (1.25, 2.25), 0.15, part)
    for wide, top, thick, out in ((1.72, 4.1, 0.1, 0.16), (1.5, 3.9, 0.12, 0.09)):
        frame(c, "relief", box2(-wide, 0.1, wide, top), thick, here, a, out)
    for s in (-1, 1):
        shaft(c, west, a, s * 0.97, 0.15, 2.4, 0.09)
    bar(c, "trim", -0.95, 2.36, 0.95, 2.48, here, a, 0.16)


def small_church(c, x, y, hx, hy, arm, eave, rise, base, top, cap, r=None):
    """Փոքր գմբեթավոր եկեղեցի՝ խաչաձև տանիքով։ `r`՝ թմբուկի շառավիղը։"""
    r = r or arm
    c.steps(rect(x, y, 2 * hx, 2 * hy), 1, 0.2, 0.3)
    crossed(c, (x, y), "walls", arm, hy, hx, eave, rise, ribs=0.75)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (x, y), "walls", sx, sy, arm - 0.1, hx, arm - 0.1, hy, eave - 0.1, eave - 1.1, 0.7)
            tent(c, x + sx * r * 0.66, y + sy * r * 0.66, r * 0.4, eave - 1, base + 0.15, 0.4, over=0.1, ribs=2)
    round_drum(c, (x, y), r, base - 1.0, top, cap, "mixed_drum", 20, 0.25, 20, 0, size=0.9)
    flat = r * 0.9877
    for a, at in ((90, (x, y + flat)), (0, (x + flat, y)), (180, (x - flat, y)), (-90, (x, y - flat))):
        eyebrow(c, at, a, 0, top - 1.8, 0.24, 0.95, "mixed_drum", 0.2, 0.12, 0.12)
    for a, at in ((0, (x + hx, y)), (180, (x - hx, y)), (-90, (x, y - hy))):
        eyebrow(c, at, a, 0, eave - 2.3, 0.26, 1.1, foot=0.2, thick=0.14)


def old_gavit(c):
    """Քանդված գավիթը եկեղեցու արևմուտքում՝ պատերի մնացորդներ, սյուներ և երկու կամար։"""
    x0, x1, y0, y1 = OLD
    part = "mixed_old"
    north = [(y0, 0), (y1, 0), (y1, 3.6), (y1 - 2.2, 3.6), (y1 - 3, 2.7), (y1 - 6, 2.9), (y1 - 7, 2.0), (y0 + 3, 2.2), (y0 + 2, 1.5), (y0, 1.6)]
    south = [(y0, 0), (y1, 0), (y1, 3.2), (y1 - 1.5, 3.2), (y1 - 2.4, 1.9), (y1 - 6.5, 1.7), (y1 - 7.4, 1.1), (y0, 1.2)]
    along(c, part, north, x0, x0 + 0.9, "x")
    along(c, part, south, x1 - 0.9, x1, "x")
    along(c, part, [(x0, 0), (x1, 0), (x1, 2.6), (3.2, 2.9), (2.4, 3.5), (-6.6, 3.6), (-7.2, 3.1), (x0, 3.2)], y0, y0 + 0.9)
    gate = (-1.3, y0 + 0.9)  # արևմտյան պատի դուռը և երկու կամարաձև պատուհանը
    c.cuts[part].append(c._slot(*gate, 0.1, 90, 1.2, 2.0, 0.6, False))
    c.solid["wood"].append(c._slot(*gate, 0.08, 90, 1.24, 2.04, 0.75, False, front=-0.4))
    for u in (-2.6, 2.6):
        slit(c, gate, 90, u, 1.3, 0.55, 1.25, part)
    c.box("base", (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - 0.2, y1 - y0, 0, 0.12)
    for x, y, h in ((-3.9, -11.6, 3.1), (1.6, -11.6, 2.9), (-3.9, -17.3, 2.4), (1.6, -17.3, 1.9)):
        column(c, x, y, h)
    for x in (-6.45, 4.0):  # սյուներից դեպի կողքի և արևելյան պատերը գցված կամարները
        wide = 3.6 if x < 0 else 3.4
        ruin_arch(c, x, -11.1, -90, wide)
    for x in (-3.5, 2.0):
        ruin_arch(c, x, -9.4, 0, 2.9)
    for x, y, r in ((-7.4, -19.4, 0.34), (-6.6, -19.9, 0.24), (4.6, -18.9, 0.3), (5.1, -14.2, 0.26), (-7.8, -13.6, 0.3)):  # ընկած քարեր
        c.solid[part].append(f"(box({n(r * 2)},{n(r * 1.5)},{n(r * 1.3)}) | rot(8,14,{n(r * 300)}) | move({n(x)},{n(y)},{n(r * 0.6)}))")
    front(c, "stone_plate", box2(-0.5, 0.1, 0.5, 1.9), 5.0, y1 - 0.35, 0, -90, 0.15)
    ball(c, -8.5, y1 - 1, 3.7, 0.28, part)


def column(c, x, y, h):
    """Գավթի կլոր սյունը՝ խարիսխով, օղակներով և դեպի վեր լայնացող խոյակով։"""
    c.box("trim", x, y, 1.15, 1.15, 0, 0.35)
    for r, z0, z1 in ((0.52, 0.34, 0.48), (0.46, 0.48, 0.58), (0.4, 0.5, h - 0.4)):
        c.drum("relief", r, 14, z0, z1, x, y)
    if h > 2.3:
        c.drum("relief", 0.47, 14, h - 0.62, h - 0.52, x, y)
        c.frustum("relief", 0.42, 0.62, 14, h - 0.42, 0.24, x, y)
        c.box("trim", x, y, 1.15, 1.15, h - 0.2, h + 0.15)
        c.solid["trim"].append(f"(cone(0.62,0.86,0.9,segs=4) | rot(0,0,45) | move({n(x)},{n(y)},{n(h + 0.55)}))")


def ruin_arch(c, x, y, a, wide):
    c.solid["trim"].append(f"({c._slot(x, y, 0.1, a, wide + 0.9, 4.9, 0.1, front=0.8)} | cut({c._slot(x, y, -1, a, wide, 5.55, 0.9, front=1.5)}))")

# Ինչ է անում այս ֆայլը. Հաղարծինի կից շենքերը. կանչում է haghartsin.py-ը։
