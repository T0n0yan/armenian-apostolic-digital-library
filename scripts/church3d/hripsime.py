"""Սուրբ Հռիփսիմե՝ տիրոջ լուսանկարներից (2026-12-25)։ Հարավային, արևմտյան և արևելյան կողմերը՝ նկարներից,
հյուսիսայինը նկարում չկա (⚑ հարավայինի նման է արված)։ Չափերը մոտավոր են (մետր)։"""
import math

from church_details import along, front, hood, khachkar_cross, pitched
from church_kit import Church, n, p3, rad, rect
from vagharshapat_stones import hripsime_stones

W, L = 17.7, 22.8  # հարավից հյուսիս, արևմուտքից արևելք
X, Y = W / 2, L / 2
LOW, EAVE = 7.7, 9.6  # անկյունների և խաչի թևերի պատերը
GROUND = -1.3


def body(c):
    """Խաչաձև մարմինը՝ չորս ճակտոնով, անկյուններում՝ ցածր միաթեք տանիքներով։"""
    along(c, "walls", [(-X, GROUND), (X, GROUND), (X, LOW), (5, 9.05), (-5, 9.05), (-X, LOW)], -Y, Y)
    for s in (-1, 1):
        pts = [(s * 4.9, 9.06), (s * (X + 0.35), LOW - 0.14), (s * (X + 0.35), LOW + 0.1), (s * 4.9, 9.32)]
        for k in (-1, 1):  # թևի ճակտոնի առջևով տանիքը չի անցնում
            along(c, "roof", pts if s < 0 else pts[::-1], *sorted((k * 5.5, k * (Y + 0.3))))
            c.box("trim", s * (X + 0.08), k * (Y + 5.75) / 2, 0.3, Y - 5.45, LOW - 0.36, LOW - 0.08)
        for y in (-Y, Y):  # քիվը ճակատային պատերին՝ թեք
            pts = [(s * 4.9, 8.75), (s * (X + 0.22), LOW - 0.36), (s * (X + 0.22), LOW - 0.1), (s * 4.9, 9.05)]
            along(c, "trim", pts if s < 0 else pts[::-1], y - 0.2, y + 0.2)
    c.box("walls", 0, 0, 10.1, L, 0, EAVE)
    c.box("walls", 0, 0, W, 11.2, 0, EAVE)
    pitched(c, 5.05, EAVE, 3.8, -Y, Y, edge="trim", out=0.25, over=0.3)
    pitched(c, 5.6, EAVE, 3.9, -X, X, "x", edge="trim", out=0.25, over=0.3)
    # աստիճանավոր հիմքը, հարավային դռան դիմաց կտրված
    for i in range(4):
        d = 1.25 - 0.3 * i
        c.prism("base", rect(0, 0, W, L)(d), GROUND, GROUND + 0.32 * (i + 1))
    c.cuts["base"].append(f"box(4,1.5,3,at={p3(X + 1.9, 0, 0)})")


def sides(c):
    """Խորշերը, պատուհանները և դռները։"""
    for s, a in ((1, 0), (-1, 180)):
        x = s * X
        for y in (-3.35, 3.35):
            c.niche(x, y, a, 2.4, 9.9, 2.1)
            c.cuts["walls"].append(c._slot(x - s * 1.5, y, 0, a, 0.8, 6.6, 1.0, front=0.4))
        c.window(x, 0, 4.6, a, 0.95, 2.8, False)
        hood(c, x, 0, 6.95, a, 1.35)
        for y in (-8.5, 8.5):
            c.window(x, y, 2.3, a, 0.8, 1.9, False)
            hood(c, x, y, 3.85, a, 1.2, 0.25, 0.26)
    # հարավային փոքր դուռը՝ աստիճանների մակարդակին, վրան խաչքանդակ
    c.cuts["walls"].append(c._slot(X, 0, GROUND, 0, 1.25, 3.3, 0.35))
    c.box("wood", X - 0.3, 0, 0.12, 0.95, GROUND, 0.75)
    c.box("trim", X - 0.26, 0, 0.16, 1.25, 0.72, 0.95)
    front(c, "trim", khachkar_cross(0.8), X, 0, 2.6, 0, 0.07)
    for x in (-2.75, 2.75):
        c.niche(x, Y, 90, 1.7, 9.2, 1.6)
    c.window(0, Y, 2.1, 90, 0.95, 2.6, False)
    hood(c, 0, Y, 4.25, 90, 1.35)
    for x0, x1 in ((-5.05, -3.6), (-1.9, 1.9), (3.6, 5.05)):  # գոտին արևելյան ճակատին
        c.box("trim", (x0 + x1) / 2, Y + 0.05, x1 - x0, 0.24, 7.55, 7.85)
    for x in (-3.3, 3.3):
        c.niche(x, -Y, -90, 1.6, 9.1, 1.6)
    for x in (-7, 7):
        for y, a in ((Y, 90), (-Y, -90)):
            c.window(x, y, 2.3, a, 0.75, 1.9, False)
            hood(c, x, y, 3.85, a, 1.15, 0.22, 0.26)
    c.box("wood", 0, -Y - 0.02, 1.4, 0.14, 0, 2.5)
    c.solid["trim"].append(f"({c._slot(0, -Y, 0, -90, 2.1, 3.7, 0.1, front=0.2)} | cut({c._slot(0, -Y, -0.6, -90, 1.4, 3.8, 0.6)}))")


def dome(c):
    """Տասնվեցանիստ գմբեթը՝ քառակուսի հիմքին, չորս անկյունում՝ կլոր աշտարակիկներ։"""
    c.box("walls", 0, 0, 12.4, 12.4, 8, 14.1)
    c.box("trim", 0, 0, 13.0, 13.0, 14.0, 14.3)
    teeth = [(s * 6.3, -6.05 + 0.55 * i) for s in (-1, 1) for i in range(23)]
    at = ",".join(p3(x, y, 13.88) + "," + p3(y, x, 13.88) for x, y in teeth)
    c.solid["trim"].append(f"box(0.24,0.24,0.28,at=[{at}])")
    c.drum("walls", 5.9, 16, 14.1, 19)
    flat = 5.9 * math.cos(math.pi / 16)
    for i in range(16):
        a = 22.5 * i
        if i % 4 != 2:
            x, y = flat * math.cos(rad(a)), flat * math.sin(rad(a))
            c.cuts["walls"].append(c._slot(x, y, 15.3, a, 1.35, 2.75, 0.16))
            c.window(x, y, 15.45, a, 0.95, 2.35, False)
            continue
        x, y = 6.15 * math.cos(rad(a)), 6.15 * math.sin(rad(a))
        c.solid["walls"].append(f"cyl(1.2,2.7,segs=20,at={p3(x, y, 15.55)})")
        c.solid["trim"].append(f"cyl(1.36,0.24,segs=20,at={p3(x, y, 16.95)})")
        c.cone("roof", 1.4, 20, 17.05, 0.4, x, y)
        c.box("dark", x + 1.17 * math.cos(rad(a)), y + 1.17 * math.sin(rad(a)), 0.26, 0.26, 15.6, 16.4)
    c.drum("trim", 6.08, 16, 18.65, 18.95)
    c.drum("trim", 6.32, 16, 18.9, 19.25)
    c.cone("roof", 6.5, 16, 19.2, 4.9)
    c.solid["cross"].append(f"sphere(0.38,segs=14,rings=8,at={p3(0, 0, 24.15)})")
    c.cross(0, 0, 24.5, 1.8)


def belfry(c):
    """Արևմտյան գավիթ-զանգակատունը՝ երեք մեծ կամարով, վրան ութանիստ, կամարներով տաղավար։"""
    w, d = 6.4, 5.6
    y = -Y - d / 2
    c.box("walls", 0, y, w, d, GROUND, 6.3)
    c.cuts["walls"].append(f"box({n(w - 1.7)},{n(d - 0.9)},6.4,at={p3(0, y + 0.42, GROUND + 3.4)})")
    for a, px, py in ((-90, 0, y - d / 2), (0, w / 2, y), (180, -w / 2, y)):
        c.cuts["walls"].append(c._slot(px, py, GROUND - 0.3, a, 3.7, 6.5, 1.6))
        hood(c, px, py, 3.05, a, 3.7, 0.55, 0.32, 0.12)
    c.box("base", 0, y, w + 0.3, d + 0.3, GROUND - 0.1, GROUND + 0.12)
    c.box("base", 0, -Y - 1.2, 3.0, 2.4, GROUND, -0.03)
    c.cuts["base"].append(f"box({n(w + 1)},0.8,2,at={p3(0, -Y - 1.9, 0.65)})")
    c.box("trim", 0, y, w + 0.36, d + 0.36, 6.15, 6.5)
    square = lambda k, l: "[" + ",".join(f"({n(px)},{n(y + py)})" for px, py in ((-k, -l), (k, -l), (k, l), (-k, l))) + "]"
    c.solid["roof"].append(f"loft([(6.45,{square(w / 2 + 0.35, d / 2 + 0.35)}),(7.5,{square(2.45, 2.45)})])")
    c.drum("trim", 2.6, 8, 7.4, 7.65, 0, y)
    c.drum("walls", 2.4, 8, 7.6, 11, 0, y)
    c.cuts["walls"].append(f"cyl(1.85,3.0,segs=16,at={p3(0, y, 9.15)})")
    flat = 2.4 * math.cos(math.pi / 8)
    for i in range(8):
        a = 45 * i
        c.cuts["walls"].append(c._slot(flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), 7.66, a, 1.3, 2.85, 1.0))
    c.columns(0, y, 2.22, 8, 7.6, 9.75, 0.25, "trim", 22.5)
    c.drum("trim", 2.58, 8, 10.85, 11.15, 0, y)
    c.cone("roof", 2.75, 8, 11.1, 3.7, 0, y)
    c.cross(0, y, 14.75, 1.4)


def hripsime():
    c = Church((0.71, 0.54, 0.40), (0.55, 0.43, 0.33), roof=(0.58, 0.49, 0.41), masonry="mixed", pane="glass")
    c.colors.update(base=(0.62, 0.49, 0.39), cross=(0.60, 0.55, 0.48))
    for build in (body, sides, dome, belfry):
        build(c)
    hripsime_stones(c, Y, GROUND)
    return c

# Ինչ է անում այս ֆայլը. Սուրբ Հռիփսիմեի դրսի ձևը. կառուցում է churches.py-ը։
