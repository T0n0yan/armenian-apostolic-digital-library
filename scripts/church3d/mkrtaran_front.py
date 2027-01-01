"""Մատուռ-մկրտարանի հարավային կողմը՝ նախասրահը, փոքր կամարակապ աշտարակը, բակի պատը մուտքով և երկկամար սրահը։"""
import math

from church_details import band, front, khachkar_cross, shape
from church_kit import n
from lusavorich_parts import spot

WALL, FACE = 12.6, 16.6  # բակի պատի և սրահի ճակատի տեղը (մետր՝ գմբեթի կենտրոնից հարավ)


def arch_shape(w, h, count=20):
    """Կիսաշրջան կամարով բացվածքի ուրվագիծը՝ գետնից։"""
    r = w / 2
    return [(-r, -0.5), (r, -0.5)] + [(r * math.cos(math.pi * i / count), h - r + r * math.sin(math.pi * i / count)) for i in range(count + 1)]


def bell_arch(c, metal_cross):
    """Նախասրահը՝ դեպի գմբեթ բարձրացող տանիքով, վրան՝ չորս կողմից կամարակապ փոքր աշտարակը։"""
    plan = lambda x0, x1, w: [(x0, -w), (x1, -w), (x1, w), (x0, w)]
    c.prism("walls", plan(3, WALL - 0.2, 4.75), 0, 5.5)
    c.solid["roof"].append(f"loft([(5.4,{shape(plan(3, WALL - 0.1, 4.9))}),(5.65,{shape(plan(3, WALL - 0.1, 4.9))}),(9.3,{shape(plan(2.9, 5.6, 2.3))})])")
    x, half, eave = 8.3, 0.95, 10.2
    c.box("mixed_front", x, 0, 2 * half, 2 * half, 6.4, eave)
    for a in (0, 90):
        front(c, "mixed_front", [(px, z + 7.5) for px, z in arch_shape(0.95, 2.2, 12)], *spot(a, 1.3, 0, (x, 0)), 0, a, 0.2, 2.8, cut=True)
    c.solid["roof"].append(f"(cone({n(half * math.sqrt(2) + 0.02)},0.1,1.35,segs=4) | rot(0,0,45) | move({x},0,{n(eave + 0.66)}))")
    metal_cross(c, eave + 1.25, 1.6, (x, 0))


def wall(c):
    """Բակի հին պատը՝ մուգ և նարնջագույն քարերով, կամարաձև մուտքով և քարե շքամուտքով։"""
    c.box("basalt", WALL + 0.3, 0, 0.8, 22, 0, 4.7)
    c.box("base", WALL + 0.35, 0, 1.2, 22.2, 4.65, 4.95)
    at = (WALL + 0.7, 0)
    front(c, "basalt", arch_shape(4.0, 3.4), *at, 0, 0, 0.3, 0.5, cut=True)
    front(c, "dark", arch_shape(4.1, 3.45), *at, 0, 0, -0.38, 0.6)
    band(c, "trim", *at, 1.4, 0, 4.0, 0.16, 0.06, 15)
    for points in ([(-1.5, 0), (-1.05, 0), (-1.05, 2.9), (-1.5, 2.9)], [(1.05, 0), (1.5, 0), (1.5, 2.9), (1.05, 2.9)], [(-1.5, 2.45), (1.5, 2.45), (1.5, 2.9), (-1.5, 2.9)]):
        front(c, "wood_frame", points, *at, 0, 0, 0.7, 0.45)
    for s in (-1, 1):
        front(c, "wood", [(s * 0.02, 0.03), (s * 1.06, 0.03), (s * 1.06, 2.5), (s * 0.02, 2.5)], *at, 0, 0, -0.1, 0.25)
        for i in range(8):
            front(c, "wood", [(s * 0.12, 0.3 + i * 0.27), (s * 0.95, 0.3 + i * 0.27), (s * 0.95, 0.42 + i * 0.27), (s * 0.12, 0.42 + i * 0.27)], *at, 0, 0, -0.04, 0.1)
        c.box("base", WALL + 1.1, s * 5.2, 0.6, 3.2, 0.02, 0.5)  # նստարաններ


def portico(c):
    """Երկկամար սրահը՝ մեջտեղում խաչաձև ճեղքով, վերևում՝ ապակե ծածկով։"""
    at, top = (FACE, 0), 5.7
    front(c, "mixed_front", [(-7, 0), (7, 0), (7, top), (-7, top)], *at, 0, 0, 0.0, 0.8)
    front(c, "base", [(-7.05, top - 0.03), (7.05, top - 0.03), (7.05, top + 0.17), (-7.05, top + 0.17)], *at, 0, 0, 0.06, 0.92)
    for s in (-1, 1):
        here = spot(0, FACE, s * 3.4)
        front(c, "mixed_front", arch_shape(5.9, 4.5), *here, 0, 0, 0.3, 1.4, cut=True)
        band(c, "trim", *here, 1.55, 0, 5.9, 0.14, 0.06, 10)
        for i in range(11):  # վարդյակների շարքը
            u, z = 0.25 + i * 0.08, 2.45 + i * 0.165
            front(c, "trim", [(s * u + 0.085 * math.cos(math.pi * k / 4), z + 0.085 * math.sin(math.pi * k / 4)) for k in range(8)], *at, 0, 0, 0.07)
        front(c, "mixed_front", [(s * 6.35, 0), (s * 7.06, 0), (s * 7.06, 1.5), (s * 6.35, 1.5)], *at, 0, 0, 0.07, 0.95)
    front(c, "mixed_front", [(-0.5, 0), (0.5, 0), (0.5, 1.5), (-0.5, 1.5)], *at, 0, 0, 0.07, 0.95)
    for points in ([(-0.14, 2.0), (0.14, 2.0), (0.14, 5.4), (-0.14, 5.4)], [(-1.0, 4.25), (1.0, 4.25), (1.0, 4.5), (-1.0, 4.5)]):
        front(c, "mixed_front", points, *at, 0, 0, 0.3, 1.4, cut=True)
    for points in ([(-0.2, 1.95), (0.2, 1.95), (0.2, 5.45), (-0.2, 5.45)], [(-1.05, 4.2), (1.05, 4.2), (1.05, 4.55), (-1.05, 4.55)]):
        front(c, "dark", points, *at, 0, 0, -0.5, 0.6)  # ճեղքի խորքի մութը
    front(c, "trim", khachkar_cross(1.25), *at, 2.0, 0, -0.1, 0.25)
    c.solid["glass"].append(f"(box({n(FACE - WALL - 1.1)},13.4,0.08) | move({n((FACE + WALL) / 2)},0,4.9))")
    for y in (-6.6, -3.3, 0, 3.3, 6.6):
        c.box("dark", (FACE + WALL) / 2, y, FACE - WALL - 0.9, 0.12, 4.68, 4.84)
    c.box("base", FACE - 1.6, 0, 6.4, 16, -0.2, 0.02)

# Ինչ է անում այս ֆայլը. մատուռ-մկրտարանի մուտքի կողմը. կանչում է mkrtaran.py-ը։
