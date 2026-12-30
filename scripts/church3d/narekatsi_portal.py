"""Արմավիրի Նարեկացու արևմտյան շքամուտքը՝ դուռը և երկու խաչքարը, տիրոջ մոտիկից նկարներով (2026-12-30)։"""
import math

from church_details import front, khachkar_cross, shape
from church_kit import n, p3, rad

STONE = 2.95  # խաչքարի միջնագծից մինչև դռան մեջտեղը. քանդակի նկարը (carving.ts) հաշված է այս թվով
CELL = STONE / 12  # քանդակի մեկ քառակուսին


def portal(c, west):
    """Գորշ քարե շքամուտքը՝ խաչքանդակով, սիրամարգներով, երկու սյունով և երկու խաչքարով։"""
    for k in (-1, 1):
        c.box("portal", k * 2.9, west - 0.2, 2.2, 0.7, 0, 8.3)
        c.box("base", k * 3.0, west - 0.25, 2.1, 0.8, 0, 0.95)
    c.box("portal", 0, west, 4, 0.4, 0, 8.3)  # խորքը, ուր քանդակներն են
    c.box("portal", 0, west - 0.2, 4, 0.7, 7.8, 8.3)
    c.box("portal", 0, west - 0.3, 8.3, 1.0, 8.3, 8.6)
    c.solid["portal"].append(f"loft([({n(8.58)},[(-4.15,{n(west - 0.8)}),(4.15,{n(west - 0.8)}),(4.15,{n(west + 0.2)}),(-4.15,{n(west + 0.2)})]),(8.95,[(-3.9,{n(west - 0.15)}),(3.9,{n(west - 0.15)}),(3.9,{n(west + 0.2)}),(-3.9,{n(west + 0.2)})])])")
    back = west - 0.2
    c.solid["portal"].append(f"box(0.2,0.4,0.42,at=[{','.join(p3(-1.53 + 0.34 * i, back - 0.12, 7.45) for i in range(10))}])")
    for k in (-1, 1):  # ծալքավոր շրջանակ
        for i in range(2):
            c.box("portal", k * (1.68 - 0.26 * i), back - 0.08 + 0.05 * i, 0.15, 0.3, 4.6, 7.05)
    # խաչքարը կենտրոնում
    for x, z, w, h in ((-0.6, 6.22, 0.14, 1.7), (0.6, 6.22, 0.14, 1.7), (0, 5.44, 1.3, 0.14), (0, 7.0, 1.3, 0.14)):
        c.box("carved", x, back - 0.04, w, 0.2, z - h / 2, z + h / 2)
    front(c, "carved", khachkar_cross(1.2), 0, back - 0.02, 5.6, -90, 0.16)
    for k in (-1, 1):  # խաչի տակի թևերը
        front(c, "carved", [(k * x, z) for x, z in ((0.05, 0), (0.3, 0.05), (0.4, 0.3), (0.34, 0.58), (0.27, 0.58), (0.29, 0.32), (0.2, 0.16))], 0, back - 0.02, 5.58, -90, 0.1)
    # սափորը և երկու սիրամարգը
    front(c, "carved", [(-0.12, 0), (0.12, 0), (0.24, 0.2), (0.2, 0.36), (0.07, 0.5), (0.07, 0.66), (0.13, 0.74), (-0.13, 0.74), (-0.07, 0.66), (-0.07, 0.5), (-0.2, 0.36), (-0.24, 0.2)], 0, back, 4.62, -90, 0.26)
    bird = [(0.29, 0.55), (0.37, 0.67), (0.48, 0.66), (0.53, 0.52), (0.6, 0.4), (0.82, 0.42), (1.2, 0.7), (1.33, 0.6), (1.08, 0.3), (1.5, 0.16), (1.52, 0.02), (0.9, 0.02), (0.55, 0.06), (0.36, 0.2), (0.34, 0.36), (0.41, 0.52)]
    for k in (-1, 1):
        front(c, "carved", [(k * x, z) for x, z in bird], 0, back, 4.62, -90, 0.2)
    c.box("portal", 0, back - 0.14, 3.6, 0.45, 4.32, 4.58)
    c.solid["portal"].append(f"box(0.09,0.12,0.12,at=[{','.join(p3(-1.7 + 0.2 * i, back - 0.32, 4.27) for i in range(18))}])")
    # երկու սյունը և վերնաքարը
    for k in (-1, 1):
        x = k * 1.35
        c.solid["portal"].append(f"cyl(0.17,2.7,segs=12,at={p3(x, back - 0.22, 2.35)})")
        c.box("portal", x, back - 0.2, 0.46, 0.44, 3.6, 3.85)
        c.box("base", x, back - 0.2, 0.46, 0.44, 0.5, 1.05)
    c.box("portal", 0, back - 0.2, 3.5, 0.42, 3.85, 4.1)
    c.box("base", 0, west - 0.75, 4.4, 1.5, 0, 0.3)
    c.box("base", 0, west - 0.5, 3.6, 1.0, 0.25, 0.6)
    door(c, west)
    for k, carving in ((-1, "lattice"), (1, "braid")):
        khachkar(c, k * STONE, west - 0.75, carving)

def door(c, west):
    """Փակ փայտե դուռը. կողքերին հինգական շրջանակ (երանիները), մեջտեղում կամար («Հայր մեր»)։ Տառերը դնում է app/church3d/inscriptions.ts-ը։"""
    c.cuts["portal"].append(f"box(2.1,2.2,2.9,at={p3(0, west, 2.05)})")
    c.cuts["walls"].append(f"box(2.1,2.4,2.9,at={p3(0, west + 0.6, 2.05)})")
    c.cuts["base"].append(f"box(2.1,2.2,0.9,at={p3(0, west, 1.05)})")  # պատի գորշ հիմքը չփակի դռան ներքևը
    c.box("panel", 0, west + 0.01, 2.1, 0.08, 0.6, 3.5)  # խորքը, երևում է արանքներից
    for k in (-1, 1):
        c.box("wood", k * 0.975, west - 0.06, 0.15, 0.16, 0.6, 3.5)
        c.box("wood", k * 0.683, west - 0.03, 0.415, 0.1, 0.62, 3.335)
        for i in range(5):  # շրջանակները
            z = 0.9 + 0.535 * i
            c.box("panel", k * 0.683, west - 0.08, 0.395, 0.016, z - 0.252, z + 0.252)  # մուգ ակոսը շրջանակի շուրջը
            frame = [(-0.186, -0.24), (0.186, -0.24), (0.186, 0.24), (-0.186, 0.24)]
            ring(c, frame, [(u - math.copysign(0.026, u), v - math.copysign(0.026, v)) for u, v in frame], k * 0.683, west - 0.08, z, 0.035)
    c.box("wood", 0, west - 0.06, 1.8, 0.16, 3.35, 3.5)
    c.box("wood", 0, west - 0.02, 0.93, 0.1, 0.62, 3.335)
    front(c, "panel", arch(0.425, 1.85), 0, west - 0.07, 0.84, -90, 0.008, 0.01)
    ring(c, arch(0.415, 1.85), arch(0.375, 1.81), 0, west - 0.07, 0.85, 0.035, 0.04)


def arch(half, straight):
    """Կամարաձև ուրվագիծ՝ ներքևի միջնակետից. `straight`՝ մինչև կամարի սկիզբը։"""
    return [(-half, 0), (half, 0)] + [(half * math.cos(rad(15 * i)), straight + half * math.sin(rad(15 * i))) for i in range(13)]


def ring(c, outer, inner, x, y, z, out, lift=0.0):
    """Ելնող շրջանակ՝ երկու ուրվագծի արանքում. `lift`՝ ներսինը որքան վերև է սկսվում։"""
    solid = lambda points, depth: f"(extrude2d({shape(points)},{n(-depth)},{n(depth)}) | rot(90,0,0) | move({n(x)},{n(y)},{n(z)}))"
    c.solid["wood"].append(f"({solid(outer, out)} | cut({solid([(u, v + lift) for u, v in inner], out + 0.1)}))")


# Խաչի և տերևի ուրվագծերի աջ կեսը՝ նկարից չափված (1 միավոր = UNIT մետր), ներքևից վեր
UNIT = 0.00078
CROSS = [(118, 300), (95, 480), (74, 640), (84, 678), (160, 665), (240, 622), (300, 560), (375, 620), (312, 720), (300, 780), (335, 880), (300, 915), (200, 830), (100, 802), (78, 825), (82, 960), (112, 1080), (178, 1130), (170, 1180), (105, 1135)]
LEAF = [(125, 0), (125, 52), (270, 62), (365, 125), (415, 240), (425, 420), (400, 560), (345, 540), (245, 430), (170, 352), (110, 345)]
BALLS = ((345, 598, 62), (340, 925, 70), (200, 1170, 72))
VEINS = (((190, 100), (300, 140), (365, 240), (380, 390), (380, 500)), ((285, 230), (308, 320), (322, 460)))


def strip(points, wide):
    """Բեկյալից՝ բարակ շերտ։"""
    left, right = [], []
    for i, (x, y) in enumerate(points):
        (ax, ay), (bx, by) = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]
        long = math.hypot(bx - ax, by - ay)
        dx, dy = (by - ay) / long * wide / 2, (ax - bx) / long * wide / 2
        left.append((x + dx, y + dy))
        right.append((x - dx, y - dy))
    return left + right[::-1]


def khachkar(c, x, y, carving):
    """Բարձր խաչքար. վերևում՝ գնդիկավոր ծայրերով խաչ, երկու կողքից ելնող տերևներով, ներքևում՝ կլոր և երկար հյուսկեն քանդակ։"""
    c.box("base", x, y - 0.05, 0.8, 0.55, 0, 0.66)
    side = [(0.3, 0.0), (0.27, 2.45), (0.255, 2.57), (0.215, 2.66), (0.15, 2.72), (0.07, 2.745)]
    front(c, "khach", side + [(-u, v) for u, v in side[::-1]], x, y, 0.64, -90, 0.12, 0.12)
    face = y - 0.12
    c.box(carving, x, face, 2 * CELL, 0.03, 5 * CELL, 11 * CELL)
    front(c, carving, [(0.155 * math.cos(rad(18 * i)), 0.155 * math.sin(rad(18 * i))) for i in range(20)], x, face, 12 * CELL, -90, 0.015)
    at = lambda points, k=1: [(k * u * UNIT, v * UNIT) for u, v in points]
    z = 3.37
    for half, thick in ((CROSS, 0.075), (LEAF, 0.06)):
        front(c, "khach", at(half) + at(half, -1)[::-1], x, y, z, -90, thick, thick)
    for k in (-1, 1):
        for u, v, r in BALLS:
            c.solid["khach"].append(f"sphere({n(r * UNIT)},segs=12,rings=7,at={p3(x + k * u * UNIT, y - 0.02, z + v * UNIT)})")
        # Տերևի տակի գալարը և երակները՝ մուգ ակոս, մեջը՝ ելնող շերտ
        for part, r, out in (("groove", 88, 0.064), ("khach", 66, 0.082), ("groove", 36, 0.086), ("khach", 22, 0.094)):
            front(c, part, [((k * 160 + r * math.cos(rad(24 * i))) * UNIT, (225 + r * math.sin(rad(24 * i))) * UNIT) for i in range(15)], x, y, z, -90, out, 0.02)
        for vein in VEINS:
            for part, wide, out in (("groove", 52, 0.064), ("khach", 26, 0.08)):
                front(c, part, at(strip(vein, wide), k), x, y, z, -90, out, 0.02)

# Ինչ է անում այս ֆայլը. Նարեկացու (Արմավիր) արևմտյան շքամուտքը, փակ դուռը և խաչքարերը. կանչում է narekatsi.py-ը։
