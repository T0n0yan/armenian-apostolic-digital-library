"""Գմբեթավոր վանական եկեղեցիների ընդհանուր մասերը՝ խաչաձև ծավալ, անկյուններ, կլոր թմբուկ, սյունազարդ զանգատեղ, խորշեր, կամարակապ շքամուտք։"""
import math

from church_details import along, band, front, lean, order, pitched
from church_kit import n, rad
from ornaments import box2, circle


def register(c, colors):
    """Ավելացնում է եկեղեցու իր նյութերը՝ անուն → գույն։"""
    for part, color in colors.items():
        c.solid.setdefault(part, [])
        c.cuts.setdefault(part, [])
        c.colors[part] = color


def spot(at, a, u=0.0):
    """Պատի վրայի կետը՝ `u` մետր աջ նայողի համար։"""
    return at[0] - u * math.sin(rad(a)), at[1] + u * math.cos(rad(a))


def ball(c, x, y, z, r=0.17, part="rib"):
    c.solid[part].append(f"sphere({n(r)},segs=10,rings=6,at=({n(x)},{n(y)},{n(z)}))")


def crossed(c, at, part, half, long, wide, eave, rise, over=0.22, out=0.12, edge="trim", ribs=0.8, half_x=None):
    """Խաչաձև ծավալը՝ երկու հատվող երկթեք տանիքով։ `half`՝ երկար թևի կես լայնությունը, `half_x`՝ կողքի թևերինը։"""
    x, y = at
    side = half_x or half
    c.box(part, x, y, 2 * half, 2 * long, 0, eave)
    c.box(part, x, y, 2 * wide, 2 * side, 0, eave)
    pitched(c, half, eave, rise, y - long, y + long, "y", x, over, out, 0.2, edge, part, ribs=ribs)
    pitched(c, side, eave - 0.03, rise, x - wide, x + wide, "x", y, over, out, 0.2, edge, part, ribs=ribs)
    top = eave + rise + 0.25
    for px, py in ((x, y - long - 0.05), (x, y + long + 0.05), (x - wide - 0.05, y), (x + wide + 0.05, y)):  # տանիքի ծայրի քարե գնդերը
        ball(c, px, py, top)


def corner(c, at, part, sx, sy, x0, x1, y0, y1, high, low, ribs=0.8):
    """Թևերի արանքի ցածր անկյունը՝ թեք տանիքով։"""
    x, y = at
    start, end = sorted((y + sy * y0, y + sy * y1))
    outer, inner = x + sx * x1, x + sx * x0
    along(c, part, order([(inner, 0), (outer, 0), (outer, low), (inner, high)]), start, end)
    lean(c, (inner, high + 0.05), (outer + sx * 0.2, low), start, end, ribs)


def turrets(c, at, reach, z, half=1.1, rise=0.75, part="walls", deep=1.6):
    """Թմբուկի խարիսխի չորս անկյունը՝ փոքր երկթեք տանիքներով, շեղակի նայող։"""
    body = [(-half, -2.2), (half, -2.2), (half, 0), (0, rise), (-half, 0)]
    cover = [(-half - 0.15, -0.1), (0, rise - 0.02), (half + 0.15, -0.1), (half + 0.15, 0.1), (0, rise + 0.2), (-half - 0.15, 0.1)]
    for a in (45, 135, 225, 315):
        for target, pts, out in ((part, body, 0), ("roof", cover, 0.16)):
            shape = ",".join(f"({n(u)},{n(h)})" for u, h in order(pts))
            long, mid = deep + out, reach + (out - deep) / 2
            c.solid[target].append(f"(extrude2d([{shape}],{n(-long / 2)},{n(long / 2)}) | rot(90,0,0) | rot(0,0,{a + 90}) | move({n(at[0] + mid * math.cos(rad(a)))},{n(at[1] + mid * math.sin(rad(a)))},{n(z)}))")


def round_drum(c, at, r, z0, top, cap, part="mixed_round", sides=24, over=0.3, ribs=24, every=90, window=(0.4, 1.5), size=1.4, sill=None, turn=0, roof="roof"):
    """Կլոր թմբուկ՝ քիվով և կողավոր կոնաձև վեղարով, `every` աստիճանը մեկ նեղ պատուհան։"""
    x, y = at
    c.drum(part, r, sides, z0, top, x, y)
    for grow, low, high in ((0.1, -0.62, -0.46), (0.14, -0.2, 0.0), (0.26, -0.04, 0.16)):
        c.drum("trim", r + grow, sides, top + low, top + high, x, y)
    c.cone(roof, r + over, sides, top + 0.14, cap, x, y)
    slope = math.degrees(math.atan2(cap, r + over))
    long = math.hypot(cap, r + over) * 0.93
    for i in range(ribs):
        c.solid["rib"].append(f"(box({n(long)},0.11,0.15) | rot(0,{n(slope)},0) | move({n((r + over) * 0.535)},0,{n(top + 0.18 + cap * 0.465)}) | rot(0,0,{n(360 * i / ribs)}) | move({n(x)},{n(y)},0))")
    flat = r * math.cos(math.pi / sides)
    for i in range(round(360 / every) if every else 0):
        a = turn + every * i
        c.window(x + flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), sill or top - 2.7, a, *window, False, part)
    ball(c, x, y, top + cap + 0.1, 0.24)
    c.cross(x, y, top + cap + 0.25, size)


def arcade(c, at, r, z0, z1, count=16, part="relief", sides=24, col=0.07):
    """Թմբուկի կույր կամարաշարը՝ զույգ բարակ սյուներով. z1՝ կամարների գագաթը։"""
    x, y = at
    wide = 2 * r * math.sin(math.pi / count)
    spring = z1 - wide / 2
    for k in (-1.6, 1.6):
        c.columns(x, y, r, count, z0, spring + 0.05, col, part, 180 / count + k, 6)
    c.columns(x, y, r - 0.02, count, spring - 0.1, spring + 0.14, col * 2.6, part, 180 / count, 6)
    for i in range(count):
        a = 360 * i / count
        band(c, part, x + r * math.cos(rad(a)) * 0.988, y + r * math.sin(rad(a)) * 0.988, spring, a, wide - 0.3, 0.14, 0.1, 36)


def gabled_hall(c, x, y, hx, hy, eave, rise, part="walls", edge="trim", ribs=0.8):
    """Գավիթ՝ խաչվող երկթեք տանիքներով. ամեն ճակատը ճակտոնով է, ջուրը իջնում է անկյուններից։"""
    c.box(part, x, y, 2 * hx, 2 * hy, 0, eave)
    # տանիքը պատից դուրս չի գալիս կողքից, թե չէ ճակատի միջով հորիզոնական գիծ կանցնի
    pitched(c, hx, eave, rise, y - hy, y + hy, "y", x, -0.08, 0.14, 0.2, edge, part, ribs=ribs)
    pitched(c, hy, eave - 0.03, rise, x - hx, x + hx, "x", y, -0.08, 0.14, 0.2, edge, part, ribs=ribs)


def skylight(c, x, y, r, z, high=0.7, cap=1.3, part="trim"):
    """Գավթի երդիկի ութանիստ ցածր ծածկը։"""
    c.drum(part, r, 8, z - 1.2, z + high, x, y)
    c.cone("roof", r + 0.25, 8, z + high, cap, x, y, top=0.35)


def lantern(c, at, z, r=1.5, count=6, high=2.2, cap=2.4, part="trim_ring", size=1.0, col=0.17):
    """Սյունազարդ զանգատեղ՝ կամարներով. z՝ խարիսխի ներքևը, `high`՝ սյուների բարձրությունը։"""
    x, y = at
    turn = 180 / count
    c.drum("trim", r + 0.12, count, z, z + 0.4, x, y)
    c.drum("dark", r * 0.66, count, z + 0.3, z + 0.44, x, y)
    c.columns(x, y, r * 0.84, count, z + 0.3, z + 0.3 + high, col, "trim", turn, 8)
    for z0, z1 in ((z + 0.38, z + 0.6), (z + high, z + 0.35 + high)):
        c.columns(x, y, r * 0.84, count, z0, z1, col * 1.5, "trim", turn, 8)
    c.drum(part, r, count, z + 0.25 + high, z + 1.35 + high, x, y)
    c.cuts[part].append("extrude2d([" + ",".join(f"({n(px)},{n(py)})" for px, py in c.ring(r * 0.7, count, x, y)) + f"],{n(z + high)},{n(z + 1.2 + high)})")
    flat = r * math.cos(math.pi / count)
    wide = 2 * r * math.sin(math.pi / count) * 0.62
    for i in range(count):
        a = 360 * i / count
        c.cuts[part].append(c._slot(x + flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), z + high - 0.2, a, wide, 1.15, r * 0.7))
    c.drum("trim", r + 0.14, count, z + 1.28 + high, z + 1.48 + high, x, y)
    c.cone("roof", r + 0.34, count, z + 1.46 + high, cap, x, y)
    ball(c, x, y, z + 1.5 + high + cap, 0.17)
    c.cross(x, y, z + 1.6 + high + cap, size)


def niches(c, at, a, places, w, h, deep=0.7, z=0.35, hood=True, shade=False):
    """Եռանկյուն խորշեր պատի մեջ, վերևում՝ կամարաձև հոնք. `shade`՝ նեղ ու խոր խորշի մութը։"""
    for u in places:
        px, py = spot(at, a, u)
        c.niche(px, py, a, w, h, deep, z)
        if shade:
            c.solid["dark"].append(c._slot(px, py, z - 0.05, a, w, h, deep + 0.1, front=-0.5 * deep))
        if hood:
            band(c, "trim", px, py, z + h - w / 2, a, w + 0.1, 0.2, 0.12)


def slit(c, at, a, u, z, w=0.35, h=1.3, part="walls", cap=True):
    """Նեղ պատուհան՝ վրան հոնքով։"""
    px, py = spot(at, a, u)
    c.window(px, py, z, a, w, h, False, part)
    if cap:
        band(c, "trim", px, py, z + h - w / 2, a, w + 0.12, 0.16, 0.1)


def recess(c, at, a, u, z, w, h, deep=0.3, part="walls", fill="stone_plate"):
    """Ուղղանկյուն խորշ՝ մեջը հարթ քար։"""
    px, py = spot(at, a, u)
    c.cuts[part].append(c._slot(px, py, z, a, w, h, deep, False))
    c.solid[fill].append(c._slot(px, py, z - 0.02, a, w + 0.04, h + 0.04, deep + 0.15, False, front=-deep + 0.06))


def portal(c, at, a, u, rings, door, z=0.0, part="walls", arched=False, leaf=True):
    """Կամարակապ շքամուտք։ `rings`՝ դրսից ներս շարված (լայնություն, բարձրություն, հաստություն, դուրս գալը, նյութ), `door`՝ (լայնություն, բարձրություն)։"""
    x, y = spot(at, a, u)
    for w, h, thick, out, stone in rings:
        spring = z + h - w / 2
        band(c, stone, x, y, spring, a, w - 2 * thick, thick, out, 15)
        for s in (-1, 1):
            front(c, stone, box2(s * (w / 2 - thick / 2) - thick / 2, z, s * (w / 2 - thick / 2) + thick / 2, spring + 0.01), x, y, 0, a, out)
    w, h = door
    c.cuts[part].append(c._slot(x, y, z, a, w, h, 0.55, arched))
    c.solid["wood" if leaf else "dark"].append(c._slot(x, y, z - 0.02, a, w + 0.04, h + 0.04, 0.7, arched, front=-0.4))


def disc(c, part, r, u, z, at, a, out=0.1, count=14):
    front(c, part, circle(r, u, z, count), *at, a, out)

# Ինչ է անում այս ֆայլը. վանքերի մոդելների ընդհանուր մասերը. օգտագործում են sevanavank.py-ը և 2027-ի հունվարի նոր վանքերը (haghpat.py և մյուսները)։
