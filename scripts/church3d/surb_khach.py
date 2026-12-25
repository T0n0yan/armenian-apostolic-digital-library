"""Ապարանի Սուրբ Խաչ (Քասաղի բազիլիկա)՝ «Բազիլիկ» տեսակի օրինակը (2026-12-25)։ Տիրոջ լուսանկարներից, չափերը հաշվված են
դրանցից և մոտավոր են (մետր)։ Հյուսիսային ավանդատան տեղը՝ 1918-ի լուսանկարից (Ստրժիգովսկի), այսօրվա տեսքը՝ ⚑։"""
import math

from church_details import along, arch, eaves, front, grow, hood, khachkar_cross, pitched, shape
from church_kit import Church, n, rad

X, WEST, EAST = 6.8, -10.4, 10.4  # սրահի պատերը
B, EAVE, RISE = 0.85, 8.35, 3.75  # պատի ներքևը՝ հիմքի վրա, քիվը, տանիքի բարձրությունը
APSE_TOP = 9.2
BASE = "basalt_base"
HALL = [(-X, WEST), (X, WEST), (X, EAST), (-X, EAST)]
APSE = [(-4.3, EAST - 0.6), (4.3, EAST - 0.6), (4.3, EAST + 1.9), (1.9, EAST + 4.3), (-1.9, EAST + 4.3), (-4.3, EAST + 1.9)]
ROOM = [(-X - 3.4, 1.8), (-X + 0.1, 1.8), (-X + 0.1, EAST - 0.03), (-X - 3.4, EAST - 0.03)]


def plinth(c, points):
    for i in range(3):
        c.prism(BASE, grow(points, 0.95 - 0.3 * i), 0, 0.283 * (i + 1))


def body(c):
    c.prism("walls", HALL, 0, EAVE - 0.3)
    pitched(c, X, EAVE, RISE, WEST, EAST, over=0.42, out=0.3, edge="trim", roof="tile")
    along(c, "tile_top", [(-0.17, EAVE + RISE + 0.1), (0.17, EAVE + RISE + 0.1), (0.1, EAVE + RISE + 0.36), (-0.1, EAVE + RISE + 0.36)], WEST - 0.28, EAST + 0.28)
    eaves(c, HALL, EAVE - 0.16, (0, 1, 3))
    # հնգանիստ խորանը՝ մի քիչ բարձր քիվով, մեջտեղում՝ գոտի
    c.prism("walls", APSE, 0, APSE_TOP - 0.1)
    eaves(c, APSE, APSE_TOP, ())
    for d, z0, z1 in ((0.07, 5.62, 5.76), (0.15, 5.74, 5.9), (0.09, 5.88, 6.02)):
        c.prism("carved", grow(APSE, d), z0, z1)
    edge = grow(APSE, 0.42)
    peak = [(x * 0.03, EAST + 0.1 + (y - EAST) * 0.03) for x, y in edge]
    c.solid["tile"].append(f"loft([({n(APSE_TOP - 0.03)},{shape(edge)}),({n(APSE_TOP + 0.17)},{shape(edge)}),({n(EAVE + RISE - 0.35)},{shape(peak)})])")
    # հյուսիսային ցածր ավանդատունը
    c.prism("walls", ROOM, 0, 4.6)
    along(c, "tile", [(-X - 3.8, 4.45), (-X + 0.05, 6.15), (-X + 0.05, 6.37), (-X - 3.8, 4.67)], 1.45, EAST + 0.3)
    along(c, "walls", [(-X - 3.4, 4.5), (-X + 0.05, 4.5), (-X + 0.05, 6.2), (-X - 3.4, 4.66)], 1.8, EAST - 0.03)
    c.window(-X - 1.8, EAST - 0.03, 3.0, 90, 0.4, 1.0, False)
    for points in (HALL, APSE, ROOM):
        plinth(c, points)
    # քարե խաչը արևմտյան ճակտոնի գագաթին
    c.box("khach", 0, WEST, 0.42, 0.42, EAVE + RISE, EAVE + RISE + 0.62)
    front(c, "khach", khachkar_cross(1.05), 0, WEST, EAVE + RISE + 0.58, -90, 0.13, 0.13)


def lit(c, x, y, z, a, w=0.75, h=2.45):
    """Նեղ պատուհան՝ երկշերտ կամարով, կամարի ծայրերին՝ կարճ հորիզոնական քարեր։"""
    c.cuts["walls"].append(c._slot(x, y, z - 0.02, a, w + 0.3, h + 0.17, 0.12))
    c.window(x, y, z, a, w, h, False)
    spring = z + h - w / 2
    arch(c, "carved", x, y, spring - 0.05, a, w + 0.34, w / 2 + 0.22, 0.18, 0.1)
    hood(c, x, y, spring, a, w + 0.68, 0.42, 0.17, 0.17, "carved")


def portal(c, x, y, a, wide, high, door, leaf):
    """Մուտք՝ պայտաձև կամարի տակ. `wide`, `high`՝ խորշի չափը, `door`՝ բացվածքի (լայնություն, բարձրություն)։"""
    ux, uy = math.cos(rad(a)), math.sin(rad(a))
    c.cuts["walls"].append(c._slot(x, y, B, a, wide, high, 0.22))
    c.cuts["walls"].append(c._slot(x, y, B, a, door[0], door[1], 0.85, arch=False))
    half, w, h = wide / 2, door[0] / 2, B + door[1]
    front(c, "wood" if leaf else "dark", [(-w - 0.05, B - 0.05), (w + 0.05, B - 0.05), (w + 0.05, h + 0.05), (-w - 0.05, h + 0.05)], x - 0.72 * ux, y - 0.72 * uy, 0, a, 0.05)
    front(c, "trim", [(-half + 0.02, h), (half - 0.02, h), (half - 0.02, h + 0.5), (-half + 0.02, h + 0.5)], x, y, 0, a, 0.02, 0.24)
    spring = B + high - half
    arch(c, "carved", x, y, spring - 0.35, a, wide, half + 0.35, 0.32, 0.17)
    for s in (-1, 1):
        front(c, "carved", [(s * (half + 0.17) - 0.16, B), (s * (half + 0.17) + 0.16, B), (s * (half + 0.17) + 0.16, spring - 0.33), (s * (half + 0.17) - 0.16, spring - 0.33)], x, y, 0, a, 0.05)


def facades(c):
    for y, z in ((-6.5, 3.85), (1.3, 3.5), (7.5, 3.05)):  # հարավային երեք պատուհանը՝ դեպի արևելք ցածրացող
        lit(c, X, y, B + z, 0)
    portal(c, X, -3.2, 0, 2.05, 3.87, (1.3, 2.4), True)
    portal(c, X, 3.5, 0, 2.05, 3.8, (1.65, 2.35), True)
    front(c, "plaster", [(-0.58, 0), (0.58, 0), (0.58, 0.62), (-0.58, 0.62)], X, 0.35, B + 1.65, 0, 0.07)
    for y in (-4.75, -1.7, 1.95, 5.05):  # մույթերի մնացորդները մուտքերի մոտ
        c.box(BASE, X + 0.35, y, 0.8, 0.55, 0.8, 1.45)
    lit(c, 0, WEST, B + 4.3, -90, 0.6, 1.9)
    portal(c, 0, WEST, -90, 1.9, 3.75, (0.95, 2.45), True)
    y = EAST + 4.3
    c.cuts["carved"].append(c._slot(0, y, 3.75, 90, 1.12, 2.86, 0.3, front=0.6))
    lit(c, 0, y, 3.75, 90, 0.8, 2.7)


def surb_khach():
    c = Church((0.54, 0.51, 0.47), (0.33, 0.30, 0.28), masonry="basalt", pane="glass")
    extra = {BASE: (0.52, 0.48, 0.43), "carved": (0.50, 0.46, 0.41), "eave": (0.13, 0.11, 0.10), "khach": (0.24, 0.21, 0.19), "plaster": (0.62, 0.58, 0.50),
             "tile": (0.72, 0.43, 0.32), "tile_top": (0.60, 0.35, 0.26)}
    c.colors.update(extra, wood=(0.32, 0.19, 0.12))
    for part in extra:
        c.solid[part], c.cuts[part] = [], []
    body(c)
    facades(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Ապարանի Սուրբ Խաչ բազիլիկի դրսի մոդելը. կանչում է churches.py-ը։
