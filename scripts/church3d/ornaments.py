"""Քանդակազարդեր, որ կրկնվում են միջնադարյան վանքերում՝ քառաթև վարդյակ, շրջանակ, ութանկյուն, զույգ սյուներ։
Բոլոր կետերը պատին նայողի աջ և վեր են, մետրով։"""
import math

from church_details import front, grow, order
from church_kit import n, rad


def circle(r, x=0.0, z=0.0, count=16, turn=0.0):
    return [(x + r * math.cos(rad(turn + 360 * i / count)), z + r * math.sin(rad(turn + 360 * i / count))) for i in range(count)]


def quatrefoil(r, x=0.0, z=0.0, steps=5):
    """Քառաթև վարդյակի եզրագիծը. `r`՝ կենտրոնից մինչև թևի ծայրը։"""
    lobe, out = r * 0.42, []
    for k in range(4):
        cx, cz = (r - lobe) * math.cos(rad(90 * k)), (r - lobe) * math.sin(rad(90 * k))
        out += [(x + cx + lobe * math.cos(rad(90 * k + t)), z + cz + lobe * math.sin(rad(90 * k + t))) for t in [-110 + 220 * i / steps for i in range(steps + 1)]]
    return out


def box2(x0, z0, x1, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def rhomb(r, x=0.0, z=0.0):
    return [(x + r, z), (x, z + r), (x - r, z), (x, z - r)]


def loop(c, part, outer, inner, at, a, out, depth=0.05):
    """Փակ գոտի՝ երկու եզրագծի միջև։"""
    pieces = []
    for points, extra in ((outer, 0), (inner, 0.1)):
        front(c, part, points, *at, a, out + extra, depth + extra)
        pieces.append(c.solid[part].pop())
    c.solid[part].append(f"({pieces[0]} | cut({pieces[1]}))")


def frame(c, part, points, wide, at, a, out, depth=0.05):
    """Շրջանակ ուռուցիկ պատկերի շուրջը՝ `wide` մետր լայն։"""
    loop(c, part, grow(order(points), wide), points, at, a, out, depth)


def rosette(c, part, r, x, z, at, a, out=0.09):
    """Քառաթև վարդյակ՝ եզրագոտիով և փոքր միջուկով։"""
    steps = 5 if r > 0.52 else 3  # մանր վարդյակին քիչ կետն էլ հերիք է
    loop(c, part, quatrefoil(r, x, z, steps), quatrefoil(r * 0.74, x, z, steps), at, a, out)
    front(c, part, quatrefoil(r * 0.5, x, z, 3), *at, a, out * 0.6)


def bar(c, part, x0, z0, x1, z1, at, a, out=0.08):
    front(c, part, box2(min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1)), *at, a, out)


def pair(c, part, x, z0, z1, at, a, r=0.1, gap=0.3, arches=True):
    """Պատին կպած երկու բարակ սյուն՝ խարիսխով, խոյակով և կամարներով։"""
    for s in (-1, 1):
        u = x + s * gap / 2
        px, py = at[0] - u * math.sin(rad(a)), at[1] + u * math.cos(rad(a))
        c.solid[part].append(f"cyl({n(r)},{n(z1 - z0)},segs=10,at=({n(px)},{n(py)},{n((z0 + z1) / 2)}))")
        for z in (z0 - 0.03, z1 - 0.17):
            front(c, part, box2(u - r * 1.25, z, u + r * 1.25, z + 0.2), *at, a, r * 1.35)
    if arches:
        front(c, part, [(x - gap, z1), (x + gap, z1)] + [(x + gap * math.cos(rad(t)), z1 + 0.1 + gap * 0.9 * math.sin(rad(t))) for t in range(0, 181, 30)], *at, a, r * 1.1)


def relief_cross(c, part, x, z, h, at, a, out=0.1, flare=1.6):
    """Լայնացող թևերով մեծ խաչ պատի վրա. `z`՝ ներքևի ծայրը։"""
    w, t = h * 0.36, h * 0.055
    m = z + h * 0.66
    f = t * flare
    front(c, part, [(x - f, z), (x + f, z), (x + t, z + f), (x + t, m - t), (x + w - f, m - t), (x + w, m - f), (x + w, m + f), (x + w - f, m + t), (x + t, m + t), (x + t, z + h - f), (x + f, z + h), (x - f, z + h), (x - t, z + h - f), (x - t, m + t), (x - w + f, m + t), (x - w, m + f), (x - w, m - f), (x - w + f, m - t), (x - t, m - t), (x - t, z + f)], *at, a, out)


def rays(c, part, r0, r1, z, at, a, count=13, out=0.12):
    """Կամարի սեպաձև քարերի ատամնավոր գոտին։"""
    step = 180 / count
    p = lambda r, t: (r * math.cos(rad(t)), z + r * math.sin(rad(t)))
    for i in range(count):
        front(c, part, [p(r0, i * step + 1), p(r1, i * step + step / 2 - 3), p(r1, i * step + step / 2 + 3), p(r0, (i + 1) * step - 1)], *at, a, out)

# Ինչ է անում այս ֆայլը. քանդակազարդերի հավաքածու. օգտագործում են noravank.py-ը և մյուս վանքերի մոդելները։
