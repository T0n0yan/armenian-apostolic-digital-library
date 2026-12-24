"""Սուրբ Գայանե՝ տիրոջ լուսանկարներից (2026-12-25). երևում են բոլոր չորս կողմերը։ Չափերը մոտավոր են (մետր)։
Եկեղեցին՝ խաչաձև տանիքով և ութանիստ գմբեթով, արևմուտքում՝ երեք կամարով սրահը, սրահի ծայրերին՝ երկու մատուռ։"""
import math

from church_details import along, front, hood, khachkar_cross, lean, pitched
from church_kit import Church, n, p3, rad

X, WEST, EAST = 8.6, -9.2, 13.3  # գմբեթի կենտրոնը (0,0) է
STEP = 8.9  # այստեղից արևելք ամեն ինչ կես մետր ցածր է
LOW, EAVE, RISE = 9.5, 11.1, 3.8
FRONT = WEST - 5.4
RED = "mixed_red"
CHAPEL_Y, CHAPEL = -12.0, 4.6
SIDES = ((1, 0), (-1, 180))


def body(c):
    low = lambda z: [(-X, 0), (X, 0), (X, z), (3.6, z + 1), (-3.6, z + 1), (-X, z)]
    along(c, "walls", low(LOW), WEST, STEP)
    along(c, "walls", low(LOW - 0.5), STEP - 0.1, EAST)
    c.box("walls", 0, (WEST + STEP) / 2, 7.3, STEP - WEST, 0, EAVE)
    c.box("walls", 0, 0, 2 * X, 6.9, 0, EAVE)
    c.box("walls", 0, (STEP + EAST) / 2, 7.3, EAST - STEP, 0, 10.2)
    pitched(c, 3.65, EAVE, RISE, WEST, STEP, over=0.3, out=0.22, edge="trim", ribs=0.95)
    pitched(c, 3.45, EAVE, RISE, -X, X, "x", over=0.3, out=0.22, edge="trim", ribs=0.95)
    pitched(c, 3.65, 10.2, 2.7, STEP, EAST, over=0.3, out=0.22, edge="trim", ribs=0.95)
    for s in (-1, 1):
        for y0, y1, z in ((WEST - 0.25, -3.6, LOW), (3.6, STEP + 0.12, LOW), (STEP + 0.12, EAST + 0.25, LOW - 0.5)):
            lean(c, (s * 3.5, z + 1.03), (s * (X + 0.35), z - 0.06), y0, y1, 0.95)
            c.box("trim", s * (X + 0.08), (y0 + y1) / 2, 0.3, y1 - y0 - 0.1, z - 0.34, z - 0.06)
    for i in range(3):  # աստիճանավոր հիմքը երեք կողմից, արևմուտքում սրահն է
        d = 1.15 - 0.36 * i
        c.prism("base", [(-X - d, WEST - 0.1), (X + d, WEST - 0.1), (X + d, EAST + d), (-X - d, EAST + d)], 0, 0.34 * (i + 1))


def windows(c):
    def lit(x, y, z, a, w, h, brow=True):
        c.window(x, y, z, a, w, h, False)
        if brow:
            hood(c, x, y, z + h - w / 2, a, w + 0.5, 0.26, 0.24)
    lit(0, WEST, 7.6, -90, 0.95, 2.9)
    for s, a in SIDES:
        x = s * X
        lit(x, 0, 7.4, a, 0.85, 2.6)
        lit(x, 10.3, 3.4, a, 0.75, 2.0)
        lit(x, 5.3, 4.3, a, 0.8, 2.3, s < 0)  # հարավային կողմում այս պատուհանը առանց հոնքի է
        lit(x, -6.2, 4.0, a, 0.65, 2.0, False)
        lit(s * 6, EAST, 3.4, 90, 0.7, 2.0)
        porch(c, s, a)
    c.cuts["walls"].append(c._slot(0, EAST, 4.8, 90, 1.0, 2.6, 0.1))
    hood(c, 0, EAST, 6.9, 90, 1.5, 0.26, 0.24)


def porch(c, s, a):
    """Հյուսիսային և հարավային մուտքերը՝ փոքր երկթեք տանիքով։"""
    y, x0, x1 = -0.5, s * (X - 0.1), s * (X + 1.6)
    c.box("walls", (x0 + x1) / 2, y, abs(x1 - x0), 3.0, 0, 4.7)
    pitched(c, 1.5, 4.7, 1.55, min(x0, x1), max(x0, x1), "x", y, 0.35, 0.2, 0.18, "trim", roof="roof_moss")
    c.cuts["walls"].append(c._slot(x1, y, 0.68, a, 1.9, 4.3, 1.55))
    c.solid["trim"].append(f"({c._slot(x1, y, 3.9, a, 2.5, 1.38, 0.1, front=0.1)} | cut({c._slot(x1, y, 0, a, 1.9, 4.98, 0.6)}))")
    c.box("base", s * (X + 1.1), y, 2.3, 3.4, 0, 0.36)
    c.box("base", s * (X + 0.9), y, 1.5, 3.2, 0, 0.7)
    c.cuts["walls"].append(c._slot(s * X, y, 0.7, a, 1.2, 2.9, 0.4))
    c.box("wood", s * (X - 0.32), y, 0.1, 1.3, 0.7, 3.55)
    for k in (-1, 1):
        c.box("trim", x1, y + k * 1.24, 0.24, 0.62, 3.72, 3.95)


def dome(c):
    c.box("walls", 0, 0, 8.3, 8.3, 9, 15.05)
    for sx in (-1, 1):
        for sy in (-1, 1):  # անկյունային փոքր բլոկները՝ իրենց տանիքով
            c.box("walls", sx * 3.0, sy * 3.0, 2.3, 2.3, 15, 16.1)
            square = lambda m, h: "[" + ",".join(f"({n(sx * m + px * h)},{n(sy * m + py * h)})" for px, py in ((-1, -1), (1, -1), (1, 1), (-1, 1))) + "]"
            c.solid["roof"].append(f"loft([(16.05,{square(3.05, 1.28)}),(16.22,{square(3.05, 1.28)}),(17.15,{square(2.45, 0.1)})])")
    r, z, eave, high = 4.28, 18.55, 4.68, 5.4
    c.drum("walls", r, 8, 15, z)
    c.drum("trim", r + 0.14, 8, z - 0.3, z - 0.05)
    c.drum("trim", r + 0.28, 8, z - 0.1, z + 0.12)
    c.cone("roof_dome", eave, 8, z + 0.1, high)
    flat, half = eave * math.cos(rad(22.5)), eave * math.sin(rad(22.5))
    for i in range(8):
        a = 45 * i
        if i % 2 == 0:
            wall = r * math.cos(rad(22.5))
            c.window(wall * math.cos(rad(a)), wall * math.sin(rad(a)), 15.5, a, 0.75, 1.8, False)
        for off in (-1.2, -0.4, 0.4, 1.2):  # քարե կողերը գմբեթի վրա
            rib(c, a, flat, off, 1 - abs(off) / half, z + 0.12, high)
        rib(c, a + 22.5, eave, 0, 0.985, z + 0.12, high)
    c.solid["cross"].append(f"sphere(0.36,segs=14,rings=8,at={p3(0, 0, z + high + 0.15)})")
    c.cross(0, 0, z + high + 0.5, 1.9)


def rib(c, a, reach, off, part, z, high):
    """Կող գմբեթի նիստի վրա՝ քիվից վեր։ `part`՝ բարձրության որ մասն է անցնում։"""
    long = part * math.hypot(reach, high)
    tilt = math.degrees(math.atan2(high, reach))
    c.solid["rib"].append(f"(box({n(long)},0.15,0.16) | rot(0,{n(tilt)},0) | move({n(reach * (1 - part / 2))},{n(off)},{n(z + high * part / 2)}) | rot(0,0,{n(a)}))")


def ring(c, x, y, z, a, w, band, deep=0.1, out=0.1, part="arch"):
    """Կամարի շրջանակը. z՝ կամարի սկիզբը, w՝ բացվածքը։"""
    c.solid[part].append(f"({c._slot(x, y, z, a, w + 2 * band, w / 2 + band + 0.02, deep, front=out)} | cut({c._slot(x, y, z - 1, a, w, w / 2 + 1, 0.8)}))")


def gallery(c):
    """Արևմտյան սրահը՝ երեք մեծ կամար, ներսում՝ դուռը և որմնանկարը։"""
    mid = (WEST + FRONT) / 2
    c.box(RED, 0, mid, 17.3, 5.4, 0, 6.5)
    c.cuts[RED].append(f"box(14.7,4.5,5.5,at={p3(0, WEST - 2.0, 2.87)})")
    c.box("arch", 0, FRONT + 0.3, 17.6, 0.9, 6.45, 6.66)
    for i in range(12):  # պարապետի մուգ քարերը
        c.box("base", -7.9 + 1.44 * i, FRONT, 0.62, 0.05, 5.95, 6.4)
    along(c, "roof", [(FRONT + 0.7, 6.4), (WEST + 0.1, 6.4), (WEST + 0.1, 7.25), (FRONT + 0.7, 6.6)], -8.75, 8.75, "x")
    for x in (-5.33, 0, 5.33):
        c.cuts[RED].append(c._slot(x, FRONT, 0.12, -90, 3.86, 4.7, 1.4))
        ring(c, x, FRONT, 2.88, -90, 3.86, 0.42)
    for x, w in ((-8.0, 1.5), (-2.665, 1.7), (2.665, 1.7), (8.0, 1.5)):
        c.box("arch", x, FRONT + 0.5, w, 1.24, 2.66, 2.9)
    for s in (-1, 1):
        c.box("arch", s * 2.665, FRONT - 0.2, 0.3, 0.6, 5.55, 5.8)
        c.box("khach", s * 8.0, FRONT - 0.3, 0.95, 0.6, 0, 0.95)
        c.box("khach", s * 8.0, FRONT - 0.2, 0.7, 0.3, 0.95, 2.25)
        front(c, "arch", khachkar_cross(0.95), s * 8.0, FRONT - 0.35, 1.12, -90, 0.05)
    c.cuts["walls"].append(c._slot(0, WEST, 0.12, -90, 1.5, 2.8, 0.5))
    c.cuts["base"].append(f"box(3.1,1.4,3,at={p3(0, WEST, 0.6)})")  # դռան առջև հիմքը բաց է
    c.box("wood", 0, WEST + 0.4, 1.6, 0.1, 0.1, 3.0)
    for x, w, z0, z1 in ((-1.25, 0.4, 0.12, 3.5), (1.25, 0.4, 0.12, 3.5), (0, 2.9, 3.15, 3.5)):
        c.box("arch", x, WEST - 0.08, w, 0.24, z0, z1)
    front(c, "fresco", [(1.75 * math.cos(rad(15 * i)), 1.75 * math.sin(rad(15 * i))) for i in range(13)], 0, WEST, 3.62, -90, 0.05)
    ring(c, 0, WEST, 3.62, -90, 3.5, 0.22, 0.05, 0.14)


def chapel(c, s, a):
    """Փոքր մատուռը սրահի ծայրին՝ վրան վեցասյուն տաղավարիկ։"""
    x0, x1, half = s * 8.5, s * 12.1, CHAPEL / 2
    west, east, mid = CHAPEL_Y - half, CHAPEL_Y + half, s * 10.4
    c.box(RED, (x0 + x1) / 2, CHAPEL_Y, 3.6, CHAPEL, 0, 4.5)
    pitched(c, half, 4.5, 1.15, min(x0, x1), max(x0, x1), "x", CHAPEL_Y, 0.2, 0.2, 0.16, "arch", RED, roof="roof_moss")
    for y, turn in ((west, -90), (east, 90)):
        c.cuts[RED].append(c._slot(mid, y, 0.5, turn, 2.3, 2.35, 0.14))
        ring(c, mid, y, 1.7, turn, 2.3, 0.2)
        c.box("arch", s * 11.95, y, 0.5, 0.2, 2.7, 2.9)
    for q in (0, 90, 180, 270):  # քառաթերթ անցքը
        px, pz = 0.17 * math.cos(rad(q)), 0.17 * math.sin(rad(q))
        front(c, "dark", [(px + 0.16 * math.cos(rad(30 * i)), pz + 0.16 * math.sin(rad(30 * i))) for i in range(12)], mid, west + 0.14, 2.05, -90, 0.02 + q * 0.00005)
    # ճակտոնի խոր կամարը. հյուսիսում՝ սյունով և խաչով, հարավում՝ փակ, փոքր խաչով
    c.cuts[RED].append(c._slot(x1, CHAPEL_Y, 1.25, a, 2.7, 3.15, 0.35))
    ring(c, x1, CHAPEL_Y, 3.05, a, 2.7, 0.2)
    for k in (-1, 1):
        c.box("arch", x1, CHAPEL_Y + k * 1.75, 0.2, 0.9, 2.86, 3.08)
    inner = x1 - s * 0.35
    if s < 0:
        front(c, "dark", [(1.3 * math.cos(rad(15 * i)), 0.2 + 1.1 * math.sin(rad(15 * i))) for i in range(13)], inner, CHAPEL_Y, 2.95, a, 0.03)
        for k in (-1, 1):
            ring(c, inner, CHAPEL_Y + k * 0.6, 2.75, a, 0.85, 0.16, 0.05, 0.16)
        c.solid["arch"].append(f"cyl(0.13,1.55,segs=10,at={p3(inner - 0.12, CHAPEL_Y, 2.05)})")
        front(c, "arch", khachkar_cross(0.8), inner, CHAPEL_Y, 3.3, a, 0.16)
    else:
        front(c, "dark", khachkar_cross(0.5), inner, CHAPEL_Y, 2.8, a, 0.02)
    finial(c, s * 12.0, CHAPEL_Y, 5.7)
    x, r = s * 9.55, 0.52
    c.drum("arch", 0.74, 6, 5.2, 5.86, x, CHAPEL_Y)
    c.columns(x, CHAPEL_Y, r, 6, 5.8, 7.0, 0.1, "khach", 30)
    c.drum("khach", 0.72, 6, 6.95, 7.45, x, CHAPEL_Y)
    c.cone("roof_dome", 0.88, 6, 7.4, 1.5, x, CHAPEL_Y)
    c.cross(x, CHAPEL_Y, 8.95, 0.6)


def finial(c, x, y, z):
    c.box("khach", x, y, 0.28, 0.28, z - 0.1, z + 0.5)
    c.cone("khach", 0.24, 4, z + 0.48, 0.2, x, y)


def gayane():
    c = Church((0.68, 0.48, 0.35), (0.50, 0.37, 0.28), roof=(0.55, 0.47, 0.39), masonry="mixed", pane="glass")
    c.colors.update({"base": (0.44, 0.35, 0.29), "cross": (0.60, 0.55, 0.48), RED: (0.70, 0.49, 0.38), "arch": (0.70, 0.55, 0.45), "khach": (0.58, 0.38, 0.29),
                     "rib": (0.60, 0.50, 0.41), "roof_dome": (0.63, 0.50, 0.40), "roof_moss": (0.56, 0.55, 0.49), "fresco": (0.72, 0.60, 0.47)})
    for part in c.colors:
        c.solid.setdefault(part, [])
        c.cuts.setdefault(part, [])
    for build in (body, windows, dome, gallery):
        build(c)
    for s, a in SIDES:
        chapel(c, s, a)
    finial(c, 0, WEST + 0.1, EAVE + RISE + 0.2)
    return c

# Ինչ է անում այս ֆայլը. Սուրբ Գայանեի դրսի ձևը. կառուցում է churches.py-ը։
