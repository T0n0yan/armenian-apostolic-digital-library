"""Մայր Տաճար Սուրբ Էջմիածին՝ տիրոջ պատկերներից (2026-12-25)։ Համամասնությունները հաշված են հինգ տեսքի և մեկ լուսանկարի
հեռանկարից միասին, մետրերը մոտավոր են, քանդակները՝ պարզեցված։ Գմբեթի կենտրոնը (0,0) է, հարավն ու հյուսիսը՝ նույն ձևով։"""
import math

from church_details import along, band, front, grow, pitched, spread
from church_kit import Church, n, p3, rad
from etchmiadzin_tower import small_tower, west_tower

X, WEST, ARM, OLD, EAST = 10.8, -10.0, 9.7, 13.4, 21.9  # պատերը, խաչի թևի, հին մասի և գանձատան ծայրերը
TOP, BELT = 10.5, 8.42  # պատի վերևը և միջին գոտին
HALL = [(-X, WEST), (X, WEST), (X, OLD), (-X, OLD)]
TREASURY = [(-X, OLD), (X, OLD), (X, EAST), (-X, EAST)]
APSE = [(X - 0.5, -3.8), (X + 1.9, -3.5), (X + 4.1, -1.5), (X + 4.1, 1.5), (X + 1.9, 3.5), (X - 0.5, 3.8)]
ROUND = [(-3.6, EAST - 0.3), (3.6, EAST - 0.3), (3.45, EAST + 0.7), (2.9, EAST + 1.6), (2.2, EAST + 2.2), (-2.2, EAST + 2.2), (-2.9, EAST + 1.6), (-3.45, EAST + 0.7)]
SIDES = ((1, 0), (-1, 180))


def plinth(c, points, high=1.45):
    c.prism("base", grow(points, 0.62), 0, 0.25)
    c.prism("base", grow(points, 0.45), 0.2, high - 0.25)
    c.solid["base"].append(f"loft([({n(high - 0.27)},{poly(grow(points, 0.45))}),({n(high)},{poly(grow(points, 0.03))})])")


def poly(points):
    return "[" + ",".join(f"({n(x)},{n(y)})" for x, y in points) + "]"


def body(c):
    c.prism("walls", [(-X, WEST), (X, WEST), (X, ARM), (-X, ARM)], 0, TOP - 0.1)
    along(c, "walls", [(ARM - 0.1, 0), (OLD, 0), (OLD, 10.1), (ARM - 0.1, 10.35)], -X, X, "x")
    c.prism("trim", grow(HALL, 0.13), BELT, BELT + 0.24)
    c.prism("trim", grow([(-X, WEST), (X, WEST), (X, ARM), (-X, ARM)], 0.14), TOP - 0.22, TOP)
    c.box("sheet", 0, (WEST + ARM) / 2, 2 * X - 0.3, ARM - WEST - 0.3, TOP - 0.1, TOP + 0.05)
    for axis, a, b in (("x", -X + 0.15, X - 0.15), ("y", WEST + 0.1, ARM + 0.1)):  # խաչի թևերը՝ մետաղե տանիքով
        pitched(c, 3.85, 11.1, 1.95, a, b, axis, 0, 0.3, 0.2, 0.16, "trim", roof="sheet", ribs=2.0)
    for points in (HALL, TREASURY, ROUND):
        plinth(c, points)
    # արևելյան մեծ թեք տանիքը՝ հին մասի և գանձատան վրա
    slope = lambda low, high: [(ARM + 0.1, 10.35 + low), (EAST + 0.25, 9.62 + low), (EAST + 0.25, 9.62 + high), (ARM + 0.1, 10.35 + high)]
    along(c, "sheet", slope(-0.03, 0.16), -X - 0.25, X + 0.25, "x")
    for x in spread(-X + 0.2, X - 0.2, 1.8):
        along(c, "rib", slope(0.12, 0.25), x - 0.05, x + 0.05, "x")


def lit(c, x, y, z, a, w=0.68, h=2.1, brow=False):
    c.window(x, y, z, a, w, h, False)
    if brow:
        band(c, "trim", x, y, z + h - w / 2, a, w + 0.3, 0.13, 0.07)


def walls(c):
    for s, a in SIDES:
        for x, z, h in ((4.6, 3.9, 2.15), (6.3, 6.1, 1.85), (8.1, 3.9, 2.15)):
            lit(c, s * x, WEST, z, -90, 0.68, h)
        for y, z, h in ((-8.1, 3.9, 2.15), (-4.7, 3.9, 2.15), (-6.35, 6.3, 1.75), (4.5, 3.0, 2.0), (8.3, 2.9, 2.0), (11.4, 2.9, 2.0), (6.4, 5.7, 1.95)):
            lit(c, s * X, y, z, a, 0.64, h)
        for y, w, z, h in ((6.2, 1.5, 8.75, 1.5), (4.95, 0.45, 8.95, 0.95), (7.45, 0.45, 8.95, 0.95)):  # վերևի եռամաս խորշը
            c.cuts["walls"].append(c._slot(s * X, y, z, a, w, h, 0.14))
        lit(c, s * X, 6.2, 8.8, a, 0.8, 1.2)
        band(c, "trim", s * X, 6.4, 2.3, a, 1.3, 0.14, 0.05)  # փակված հին դուռը
        porch(c, s, a)
        apse(c, s, a)
        small_tower(c, s * (X + 2.0), 0.2, 10.3)
    small_tower(c, 0, 11.3, 9.9, 0.45)


def porch(c, s, a):
    """Հարավային և հյուսիսային փոքր մուտքը՝ երկթեք քարե ծածկով։"""
    y, x0, x1 = -6.35, s * (X - 0.1), s * (X + 1.6)
    c.box("tower", (x0 + x1) / 2, y, abs(x1 - x0), 2.7, 0, 3.3)
    pitched(c, 1.35, 3.3, 1.55, min(x0, x1), max(x0, x1), "x", y, 0.2, 0.12, 0.16, "trim", "tower", roof="roof")
    for part in ("tower", "base"):
        c.cuts[part].append(c._slot(x1, y, 0.1, a, 1.3, 3.2, 1.2, front=1))
    band(c, "trim", x1, y, 2.65, a, 1.34, 0.2, 0.08)
    for k in (-1, 1):
        c.box("base", s * (X + 1.0), y + k * 1.1, 1.75, 0.95, 0, 1.4)
    c.box("wood", s * (X + 0.43), y, 0.1, 1.4, 0.1, 3.2)


def apse(c, s, a):
    pts = [(s * x, y) for x, y in APSE][::s]
    c.prism("walls", pts, 0, 10.3)
    plinth(c, pts)
    for z0, z1, d in ((BELT, BELT + 0.24, 0.13), (10.12, 10.36, 0.14)):
        c.prism("trim", grow(pts, d), z0, z1)
    lit(c, s * (X + 4.1), 0, 3.4, a, 0.85, 2.6)
    for y in (-0.95, 0.95):
        front(c, "dark", [(-0.06, 9.15), (0.06, 9.15), (0.06, 9.65), (-0.06, 9.65)], s * (X + 4.1), y, 0, a, 0.02)


def bay(c, x, y, a):
    """Գանձատան պատի մասը՝ զույգ պատուհան, վրան եռանկյուն ճակատ։"""
    ux, uy = -math.sin(rad(a)), math.cos(rad(a))
    for s in (-0.58, 0.58):
        c.window(x + ux * s, y + uy * s, 4.1, a, 0.62, 2.0, False, "patch_east")
        band(c, "trim", x + ux * s, y + uy * s, 5.79, a, 0.7, 0.14, 0.08)
    front(c, "trim", [(-1.35, 3.85), (1.35, 3.85), (1.35, 4.0), (-1.35, 4.0)], x, y, 0, a, 0.14)
    front(c, "trim", [(-1.45, 7.0), (1.45, 7.0), (1.45, 7.15), (0, 8.05), (-1.45, 7.15)], x, y, 0, a, 0.2)
    front(c, "trim", [(-0.95, 7.15), (0.95, 7.15), (0, 7.75)], x, y, 0, a, 0.3, cut=True)


def treasury(c):
    """Արևելյան գանձատունը (1869)՝ որմնասյուներով, կլոր պատուհաններով և միջին շքամասով։"""
    part = "patch_east"
    along(c, part, [(OLD - 0.1, 0), (EAST, 0), (EAST, 9.6), (OLD - 0.1, 10.1)], -X - 0.04, X + 0.04, "x")
    c.prism(part, ROUND, 0, 9.75)
    for points in (TREASURY, ROUND):
        for z, d in ((9.12, 0.16), (6.68, 0.14), (3.55, 0.08)):
            c.prism("trim", grow(points, d), z, z + 0.2)
    c.prism("trim", grow(ROUND, 0.2), 9.7, 9.95)
    for s, a in SIDES:
        bay(c, s * (X + 0.04), 17.7, a)
        bay(c, s * 6.9, EAST, 90)
        for y in (OLD + 0.4, EAST - 0.4):
            front(c, part, [(-0.34, 1.4), (0.34, 1.4), (0.34, 9.2), (-0.34, 9.2)], s * X, y, 0, a, 0.11)
        for x in (4.1, X - 0.4):
            front(c, part, [(-0.34, 1.4), (0.34, 1.4), (0.34, 9.2), (-0.34, 9.2)], s * x, EAST, 0, 90, 0.08)
        c.solid[part].append(f"cyl(0.32,7.7,segs=8,at={p3(s * 1.8, EAST + 2.3, 5.2)})")
        c.box("trim", s * 1.8, EAST + 2.3, 0.85, 0.75, 1.3, 1.7)
        c.box("trim", s * 1.8, EAST + 2.3, 0.85, 0.75, 6.6, 6.95)
        t = 90 - s * 50  # կլոր պատուհանը շրջանաձև մասի վրա
        c.round(s * 3.16, EAST + 1.18, 5.3, t, 0.42, part)
        c.solid["trim"].append(f"((cyl(0.6,0.2,segs=14) | cut(cyl(0.43,1,segs=14))) | rot(90,0,0) | rot(0,0,{n(t + 90)}) | move({p3(s * 3.16, EAST + 1.18, 5.3)[1:-1]}))")
    y = EAST + 2.2
    c.box("trim", 0, y + 0.1, 4.6, 0.7, 9.0, 9.4)
    c.window(0, y, 4.0, 90, 0.95, 2.7, False, part)
    band(c, "trim", 0, y, 6.2, 90, 1.15, 0.2, 0.1)
    band(c, "trim", 0, y, 7.1, 90, 2.5, 0.16, 0.12, 22.5)
    front(c, "trim", [(-0.85, 3.75), (0.85, 3.75), (0.85, 3.95), (-0.85, 3.95)], 0, y, 0, 90, 0.16)
    front(c, "plaque", [(-0.45, 1.9), (0.45, 1.9), (0.45, 3.25), (-0.45, 3.25)], 0, y, 0, 90, 0.05)
    for r, z0, z1 in ((0.42, 9.9, 10.3), (0.25, 10.25, 10.75), (0.33, 10.7, 10.9), (0.16, 10.85, 11.7)):
        c.solid["tower"].append(f"cyl({r},{n(z1 - z0)},segs=6,at={p3(0, y - 0.3, (z0 + z1) / 2)})")
    c.cross(0, y - 0.3, 11.75, 0.85, 6)


def dome(c):
    """Տասներկու նիստ. սրածայր և կլոր կամարներ, պտուտակավոր սյուների տեղ՝ հարթ սյուներ, առաքյալների կլոր քանդակներ։"""
    square = lambda h: poly([(-h, -h), (h, -h), (h, h), (-h, h)])
    c.solid["roof"].append(f"loft([(11.6,{square(5.6)}),(14.1,{square(3.9)})])")
    r = 4.25
    c.drum("patch_drum", r + 0.35, 12, 13.2, 14.2)
    c.drum("trim", r + 0.42, 12, 14.15, 14.5)
    c.drum("patch_drum", r, 12, 14.3, 19.8)
    flat = r * math.cos(math.pi / 12)
    outer = [(-1.02, 0), (-0.95, 0.55), (-0.62, 1.1), (0, 1.62), (0.62, 1.1), (0.95, 0.55), (1.02, 0)]
    inner = [(x * 0.8, z * 0.82) for x, z in outer]
    for i in range(12):
        a = 30 * i
        x, y = flat * math.cos(rad(a)), flat * math.sin(rad(a))
        c.window(x, y, 14.6, a, 0.76, 2.2, False, "patch_drum")
        band(c, "trim", x, y, 16.42, a, 1.16, 0.17, 0.07, 36)
        front(c, "knot", outer + inner[::-1], x, y, 17.2, a, 0.13)
        c.solid["trim"].append(f"(cyl(0.27,0.3,segs=7) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({p3(x, y, 17.75)[1:-1]}))")
    c.columns(0, 0, r - 0.02, 12, 14.4, 17.15, 0.15, "trim", 15, 5)
    c.columns(0, 0, r - 0.02, 12, 17.0, 17.3, 0.22, "trim", 15, 5)
    c.drum("knot", r + 0.08, 12, 18.98, 19.5)
    c.drum("trim", r + 0.3, 12, 19.68, 20.05)
    c.cone("roof", r + 0.5, 12, 20.0, 9.2)
    c.cross(0, 0, 29.3, 1.9, 7)


def etchmiadzin():
    c = Church((0.63, 0.55, 0.48), (0.60, 0.50, 0.43), roof=(0.65, 0.54, 0.46), masonry="aged", pane="glass")
    extra = {"tower": (0.68, 0.55, 0.46), "arcade": (0.64, 0.52, 0.43), "knot": (0.68, 0.57, 0.48), "patch_east": (0.66, 0.56, 0.48), "patch_drum": (0.62, 0.55, 0.47),
             "sheet": (0.68, 0.61, 0.56), "rib": (0.60, 0.51, 0.47), "rail": (0.40, 0.20, 0.15), "bell": (0.12, 0.13, 0.12), "plaque": (0.50, 0.33, 0.25)}
    c.colors.update(extra, base=(0.63, 0.52, 0.44), wood=(0.34, 0.20, 0.12), glass=(0.24, 0.27, 0.30))
    for part in extra:
        c.solid[part], c.cuts[part] = [], []
    body(c)
    walls(c)
    treasury(c)
    dome(c)
    west_tower(c, WEST)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Մայր Տաճարի դրսի մոդելը (զանգակատները՝ etchmiadzin_tower.py). կանչում է churches.py-ը։
