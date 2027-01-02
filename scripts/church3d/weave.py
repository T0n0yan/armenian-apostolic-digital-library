"""Քարի հյուսվածքը և մոտիկից երևացող մանրամասները՝ ժապավեն կամարի երկայնքով, շեղանկյունների գոտի կլոր թմբուկին,
հոնքով պատուհան, կիսասյուն, քառանիստ վրանով անկյուն, և շենքի մի մասը թեք դնելը։"""
import math
from contextlib import contextmanager

from church_details import front, hood, order, rib
from church_kit import n, rad
from vank import spot


def arch_path(w, spring, z0, step=10):
    """Շքամուտքի ժապավենի միջին գիծը՝ ներքևից ձախ, կամարով, ներքև աջ. `w`՝ միջին գծերի հեռավորությունը։"""
    r = w / 2
    return [(-r, z0)] + [(r * math.cos(rad(180 - step * i)), spring + r * math.sin(rad(180 - step * i))) for i in range(round(180 / step) + 1)] + [(r, z0)]


def stations(path, cell):
    """Գծի վրա հավասար հեռու կետեր և ուղղությունը ամեն կետում։"""
    parts = [(p, q, math.dist(p, q)) for p, q in zip(path, path[1:]) if math.dist(p, q) > 1e-6]
    total = sum(d for *_, d in parts)
    count = max(2, round(total / cell))
    out, i, passed = [], 0, 0.0
    for k in range(count + 1):
        want = total * k / count
        while i < len(parts) - 1 and want > passed + parts[i][2]:
            passed += parts[i][2]
            i += 1
        (px, pz), (qx, qz), d = parts[i]
        t, dx, dz = (want - passed) / d, (qx - px) / d, (qz - pz) / d
        out.append((px + (qx - px) * t, pz + (qz - pz) * t, dx, dz))
    return out


def weave(c, part, path, wide, cell, at, a, out=0.1, thick=0.035, lanes=1):
    """Հյուսված գոտի. ամեն շարքում երկու ալիքաձև ժապավեն իրար վրայով են անցնում։"""
    points = stations(path, cell)
    lane = wide / lanes
    for row in range(lanes):
        mid = (row + 0.5) * lane - wide / 2
        for turn in (0, 1):
            left, right = [], []
            for i, (x, z, dx, dz) in enumerate(points):
                k = mid + (lane / 2 - thick * 1.5) * (1 if (i + turn + row) % 2 else -1)
                left.append((x - dz * (k + thick * 1.4), z + dx * (k + thick * 1.4)))
                right.append((x - dz * (k - thick * 1.4), z + dx * (k - thick * 1.4)))
            front(c, part, order(left + right[::-1]), *at, a, out - 0.02 * turn)


def teeth(c, part, path, wide, cell, at, a, out=0.1, rows=2):
    """Ատամնավոր գոտի՝ մանր եռանկյուն քարերի շարքերով։"""
    lane = wide / rows
    for row in range(rows):
        points = stations(path, cell)
        k0, k1 = row * lane - wide / 2 + lane * 0.1, (row + 1) * lane - wide / 2 - lane * 0.1
        for (x, z, dx, dz), (x2, z2, *_) in zip(points, points[1:]):
            mx, mz = (x + x2) / 2, (z + z2) / 2
            half = math.hypot(x2 - x, z2 - z) * 0.42
            low = [(mx - dz * k0 + s * dx * half, mz + dx * k0 + s * dz * half) for s in (-1, 1)]
            front(c, part, order([*low, (mx - dz * k1, mz + dx * k1)]), *at, a, out)


def drum_lattice(c, at, r, z, high, per=3, sides=24, part="braid", out=0.1, thick=0.035):
    """Շեղանկյունների քանդակազարդ գոտի կլոր թմբուկի շուրջը։"""
    flat, half = r * math.cos(math.pi / sides), r * math.sin(math.pi / sides)
    for i in range(sides):
        a = 360 * i / sides
        weave(c, part, [(-half, z + high / 2), (half, z + high / 2)], high, 2 * half / per, (at[0] + flat * math.cos(rad(a)), at[1] + flat * math.sin(rad(a)), 0), a, out, thick)


def eyebrow(c, at, a, u, z, w=0.35, h=1.3, part="walls", foot=0.32, thick=0.2, out=0.15, cross=False):
    """Նեղ պատուհան կամարաձև հոնքով, որի ծայրերը հորիզոնական են. `cross`՝ խաչաձև բացվածք։"""
    px, py = spot(at, a, u)
    c.window(px, py, z, a, w, h, False, part)
    hood(c, px, py, z + h - w / 2, a, w + 0.12, foot, thick, out)
    if cross:
        c.cuts[part].append(c._slot(px, py, z + h * 0.52, a, w * 3, w * 0.8, 0.45, False))
        c.solid["dark"].append(c._slot(px, py, z + h * 0.52 - 0.02, a, w * 3 + 0.04, w * 0.8 + 0.04, 0.6, False, front=-0.37))


def shaft(c, at, a, u, z0, z1, r=0.12, part="trim", cap=0.24):
    """Շքամուտքի կիսասյուն՝ խարիսխով և խոյակով։"""
    px, py = spot(at, a, u)
    c.solid[part].append(f"cyl({n(r)},{n(z1 - z0)},segs=12,at=({n(px)},{n(py)},{n((z0 + z1) / 2)}))")
    for z, high, k in ((z0, cap, 1.45), (z0 + cap, 0.07, 1.25), (z1 - cap - 0.09, 0.07, 1.25), (z1 - cap, cap, 1.5)):
        front(c, part, [(u - r * k, z), (u + r * k, z), (u + r * k, z + high), (u - r * k, z + high)], at[0], at[1], 0, a, r * k)


def tent(c, x, y, half, z0, z1, rise, part="walls", over=0.18, ribs=3):
    """Թմբուկի տակի քառակուսու անկյունը՝ քառանիստ վրանով, կողերով։"""
    c.box(part, x, y, 2 * half, 2 * half, z0, z1)
    c.box("trim", x, y, 2 * half + 0.16, 2 * half + 0.16, z1 - 0.16, z1 + 0.04)
    reach = half + over
    c.cone("roof", reach * math.sqrt(2), 4, z1, rise, x, y)
    for a in (0, 90, 180, 270):
        for k in range(ribs):
            off = reach * (2 * (k + 0.5) / ribs - 1) * 0.94
            rib(c, a, reach, off, max(0.14, 0.97 - abs(off) / reach), z1 + 0.03, rise, x, y, 0.11)


@contextmanager
def placed(c, x, y, turn):
    """Ինչ կառուցվում է ներսում՝ իր առանցքով, պտտվում է `turn` աստիճանով և դրվում (x, y)-ում։"""
    before = {id(bag): {k: len(v) for k, v in bag.items()} for bag in (c.solid, c.cuts)}
    yield
    for bag in (c.solid, c.cuts):
        for part, items in bag.items():
            start = before[id(bag)].get(part, 0)
            items[start:] = [f"({item} | rot(0,0,{n(turn)}) | move({n(x)},{n(y)},0))" for item in items[start:]]

# Ինչ է անում այս ֆայլը. մանրակրկիտ քանդակի և մանրամասների գործիքներ. օգտագործում են 2027-ի հունվարի վանքերի մոդելները։
