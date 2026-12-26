"""Երևանի Սուրբ Գրիգոր Լուսավորիչ մայր տաճարը՝ տիրոջ լուսանկարներից (2026-12-26)։ Չափերը նկարներից հաշվված են, մոտավոր։
Գմբեթի կենտրոնը (0,0) է. արևմուտքում սրահն ու երկու մատուռն են (lusavorich_front.py)։"""
import math

from church_details import front, grow, shape
from church_kit import Church, n
from lusavorich_front import west
from lusavorich_parts import T8, crown, hooded, iron_cross, portal, reach, spot

H, WALL = 9.6, 1.2  # խաչի թևի կես լայնությունը և եզրի պատի հաստությունը
CORNER = 26.3  # եզրի պատերի վերևի ծայրը՝ գմբեթի տակ
EAVE = 14.7  # անկյունային ծավալների քիվը
ARMS = {0: (25.5, 16.0), 180: (25.5, 16.0), 90: (23.5, 16.0), -90: (22.3, 15.6)}  # կողմը՝ (որտեղ է վերջանում տանիքը, եզրի պատի բարձրությունն այնտեղ)


def dome(c):
    c.drum("walls", 9.0 / math.cos(math.pi / 8), 8, 24, 36.8)
    ring = [(x * H, y * H) for x, y in ((1, -T8), (1, T8), (T8, 1), (-T8, 1), (-1, T8), (-1, -T8), (-T8, -1), (T8, -1))]
    square = [(H, -H + 0.3), (H, H - 0.3), (H - 0.3, H), (-H + 0.3, H), (-H, H - 0.3), (-H, -H + 0.3), (-H + 0.3, -H), (H - 0.3, -H)]
    c.solid["roof"].append(f"loft([({n(CORNER - 0.42)},{shape(grow(square, -0.5))}),({n(CORNER - 0.35)},{shape(grow(square, -0.5))}),(29.0,{shape(grow(ring, -0.62))})])")
    c.drum("trim", 9.12 / math.cos(math.pi / 8), 8, 30.1, 30.45)
    for a in (0, 90, 180, 270):  # եզրի պատերի շարունակությունը՝ մինչև գմբեթի թմբուկը
        front(c, "walls", [(-H, 20), (H, 20), (H, CORNER + 0.3), (3.6, 29.5), (-3.6, 29.5), (-H, CORNER + 0.3)], *spot(a, H - 0.9), 0, a, 0.9, 0.05)
    for a in range(0, 360, 45):
        for u in (-1.75, 1.75):
            c.window(*spot(a, 9, u), 30.9, a, 1.15, 5.3, False, depth=0.7)
        front(c, "trim", [(-0.14, 0), (0.14, 0), (0.14, 0.9), (-0.14, 0.9)], *spot(a, 9), 38.1, a, 0.08)
    crown(c, 9.0, 36.7, 40.6, 46.2, over=0.55, thick=0.5)
    iron_cross(c, 46.6, 5.4)


def arm(c, a, end, low):
    """Խաչի թևը՝ դեպի գմբեթ բարձրացող երկթեք տանիք երկու եզրի պատերի արանքում։"""
    inner = H - WALL + 0.05
    def hall(side, ridge, down, drop):
        return [(-inner, down), (inner, down), (inner, side - drop), (0, ridge - drop), (-inner, side - drop)]
    def cover(side, ridge, drop=0.4):
        return [(-inner, side - drop), (0, ridge - drop), (inner, side - drop), (inner, side), (0, ridge), (-inner, side)]
    top, foot = (CORNER - 1.2, CORNER + 2.6), (low - 0.9, low + 2.0)
    reach(c, "walls", a, [(8.7, hall(*top, 0, 0.3)), (end, hall(*foot, 0, 0.3))])
    reach(c, "roof", a, [(8.7, cover(*top)), (end + (0.4 if a == -90 else 0), cover(*foot))])
    for s in (-1, 1):
        u = lambda z: [(min(s * H, s * (H - WALL)), 0), (max(s * H, s * (H - WALL)), 0), (max(s * H, s * (H - WALL)), z), (min(s * H, s * (H - WALL)), z)]
        reach(c, "walls", a, [(8.7, u(CORNER + 0.55)), (end + 0.3, u(low))])


def slit(c, a, t, u, z, h, w=0.75):
    c.window(*spot(a, t, u), z, a, w, h, False, depth=0.55)


def facade(c, a, end):
    """Թևի ծայրի աստիճանավոր ճակատը՝ մուտքով, պատուհանով և կույր կամարով։"""
    tower = lambda half, z: [(-half, 0), (half, 0), (half, z), (-half, z)]
    for half, z, out in ((7.7, 17.2, 2.2), (5.9, 18.3, 2.7), (4.4, 19.2, 3.3)):
        front(c, "walls", tower(half, z), *spot(a, end), 0, a, out, 1.0)
    t = end + 3.3
    c.cuts["walls"].append(c._slot(*spot(a, t), 1.0, a, 4.6, 12.6, 0.35))
    slit(c, a, t - 0.35, 0, 7.0, 3.6)
    for u in (-6.8, 6.8):
        slit(c, a, end + 2.2, u, 6.4, 5.2, 0.6)
    front(c, "trim", [(-1.5, 0), (1.5, 0), (0.5, 0.75), (-0.5, 0.75)], *spot(a, t), 15.6, a, 0.25)
    portal(c, a, t - 0.35, 0, 1.9, 3.3)


def corner(c, sx, sy):
    """Խաչի թևերի արանքի ծավալը՝ հովհարաձև տանիքով, որի գագաթը գմբեթի տակ է։"""
    flip = lambda pts: pts if sx * sy > 0 else pts[::-1]
    line = flip([(sx * 8.8, sy * 8.8), (sx * 19, sy * 8.8), (sx * 17.6, sy * 17.6), (sx * 8.8, sy * 19)])
    c.prism("walls", line, 0, EAVE)
    c.prism("trim", grow(line, 0.12), EAVE - 0.45, EAVE - 0.05)
    tip = [(sx * 9 + (x - sx * 9) * 0.03, sy * 9 + (y - sy * 9) * 0.03) for x, y in line]
    wide = grow(line, 0.4)
    c.solid["roof"].append(f"loft([({n(EAVE - 0.08)},{shape(wide)}),({n(EAVE + 0.2)},{shape(wide)}),({n(CORNER - 0.7)},{shape(tip)})])")
    slant = math.degrees(math.atan2(1.4, 8.8))
    a = (0 if sx > 0 else 180) + sx * sy * slant  # դեպի հարավ կամ հյուսիս նայող նիստը՝ խորշով
    hooded(c, a, 0, (sx * 18.3, sy * 13.4), 5.0, 11.9, 1.5, ((1.2, 2.6), (6.2, 3.0)), 1.5)
    b = (90 if sy > 0 else -90) - sx * sy * slant
    for z in (1.2, 6.4):
        c.window(sx * 13.4, sy * 18.3, z, b, 0.8, 3.0, False, depth=0.55)


def lusavorich():
    c = Church((0.78, 0.58, 0.42), (0.74, 0.54, 0.39), roof=(0.58, 0.46, 0.37))
    extra = {"iron": (0.13, 0.14, 0.17), "deck": (0.56, 0.44, 0.35), "lantern": (0.13, 0.34, 0.50)}
    for part in (*extra, "tower", "walls_relief"):
        c.solid[part], c.cuts[part] = [], []
    c.colors.update({part: tuple(color) for part, color in extra.items()}, base=(0.50, 0.44, 0.39), wood=(0.36, 0.19, 0.10), cross=(0.13, 0.14, 0.17))
    for part in ("tower", "walls_relief"):
        c.colors[part] = c.colors["walls"]
    dome(c)
    for a, (end, low) in ARMS.items():
        arm(c, a, end, low)
        if a != -90:
            facade(c, a, end)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, sx, sy)
    west(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Երևանի Սուրբ Գրիգոր Լուսավորիչ տաճարի դրսի մոդելը. կանչում է churches.py-ը։
