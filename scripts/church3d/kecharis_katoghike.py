"""Կեչառիսի Կաթողիկեն՝ տասներկու կամարով թմբուկով, և նրա ու Սուրբ Գրիգորի միջև կանգնած փոքրիկ Սուրբ Նշանը։"""
import math

from church_details import band, front
from church_kit import rect
from ornaments import bar, pair, relief_cross
from vank import arcade, corner, crossed, niches, portal, recess, round_drum, slit, spot
from weave import eyebrow, shaft, tent

KX, KY, HX, HY = 28.2, 9.9, 4.9, 6.7  # Կաթողիկեի կենտրոնը և կես չափերը
NX, NY = 17.3, 13.15  # Սուրբ Նշանի կենտրոնը


def katoghike(c):
    wall, at, arm = "mixed_south", (KX, KY), 3.0
    c.steps(rect(KX, KY, 2 * HX, 2 * HY), 2, 0.2, 0.3)
    crossed(c, at, wall, arm, HY, HX, 9.3, 3.3, half_x=2.9)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, wall, sx, sy, arm - 0.1, HX, 2.8, HY, 7.2, 6.0, 0.7)
            tent(c, KX + sx * 2.25, KY + sy * 2.25, 1.0, 9, 11.9, 0.8, wall)
    c.box(wall, KX, KY, 5.3, 5.3, 9, 12.2)
    r, top = 2.95, 17.6
    round_drum(c, at, r, 11.9, top, 4.4, "mixed_round", every=0, ribs=24, size=1.4)
    c.drum("trim", r + 0.14, 24, 12.2, 12.5, KX, KY)
    arcade(c, at, r, 12.5, 16.7, 12, "trim_ring", 24, 0.07)
    for i in range(0, 12, 3):
        a = 30 * i
        flat = r * 0.9914
        px, py = KX + flat * math.cos(math.radians(a)), KY + flat * math.sin(math.radians(a))
        eyebrow(c, (px, py), a, 0, 13.6, 0.32, 1.4, "mixed_round", 0.12, 0.12, 0.1)
    west, east = (KX, KY - HY), (KX, KY + HY)
    here = (*west, 0)
    # արևմտյան ճակատը՝ մեծ կամար զույգ կիսասյուների վրա, մեջը՝ պատուհան և մուտք, վերևում՝ խաչ
    for w, thick, out in ((3.9, 0.16, 0.2), (3.6, 0.13, 0.12)):
        band(c, "trim", *west, 6.0, -90, w, thick, out, 12)
    for s in (-1, 1):
        pair(c, "trim", s * 1.97, 0.3, 6.0, here, -90, 0.1, 0.24, arches=False)
    eyebrow(c, west, -90, 0, 5.3, 0.4, 1.7, wall, 0.14, 0.14, 0.1)
    relief_cross(c, "trim", 0, 9.2, 2.3, here, -90, 0.12)
    portal(c, west, -90, 0, ((2.5, 3.6, 0.18, 0.2, "trim"), (2.14, 3.42, 0.2, 0.1, "trim_ring")), (1.05, 2.1), 0.1, wall)
    bar(c, "trim", -0.88, 2.2, 0.88, 2.36, here, -90, 0.13)
    for s in (-1, 1):
        shaft(c, west, -90, s * 0.84, 0.1, 2.3, 0.09)
        eyebrow(c, west, -90, s * 3.6, 3.9, 0.26, 0.9, wall, 0.3, 0.14, 0.12)
        niches(c, east, 90, (s * 2.35,), 1.15, 5.2, 0.7, hood=False, part=wall)
        band(c, "trim", *spot(east, 90, s * 2.35), 4.98, 90, 1.2, 0.2, 0.14, 15)
        for k in (-0.75, 0.75):
            bar(c, "trim", s * 2.35 + k - 0.09, 0.3, s * 2.35 + k + 0.09, 5.0, (*east, 0), 90, 0.12)
    stepped(c, (*east, 0), 90, 0, 6.2)
    slit(c, east, 90, 0, 6.5, 0.42, 1.8, wall, False)
    for a, s in ((0, 1), (180, -1)):
        side = (KX + s * HX, KY)
        stepped(c, (*side, 0), a, 0, 6.2)
        slit(c, side, a, 0, 6.5, 0.4, 1.7, wall, False)
        for u in (-4.7, 4.7):
            eyebrow(c, side, a, u, 3.6, 0.24, 0.9, wall, 0.24, 0.12, 0.1)
    recess(c, (KX - HX, KY), 180, 1.9, 0.1, 1.15, 2.4, 0.5, wall, "wood")
    band(c, "trim", *spot((KX - HX, KY), 180, 1.9), 2.5, 180, 1.3, 0.2, 0.16, 15)


def stepped(c, at, a, u, z):
    """Պատուհանի աստիճանաձև քանդակազարդ շրջանակը՝ խաչի տեսքով։"""
    side = [(0.5, z), (0.5, z + 1.9), (0.95, z + 1.9), (0.95, z + 2.6), (0.6, z + 2.6), (0.6, z + 3.1), (0.28, z + 3.1), (0.28, z + 3.6)]
    t = 0.14
    for s in (-1, 1):
        points = [(u + s * x, q) for x, q in side] + [(u, z + 3.6), (u, z + 3.6 - t)] + [(u + s * x, q) for x, q in reversed(inset(side, t))]
        front(c, "trim", points, *at, a, 0.15)


def inset(side, t):
    """Աստիճանաձև գծի ներսի զուգահեռը։"""
    out = []
    for i, (x, z) in enumerate(side):
        up = i % 2 == 1 and (i + 1 == len(side) or side[i + 1][0] < x)
        down = i % 2 == 0 and i and side[i - 1][0] > x
        wide = i % 2 == 0 and i and side[i - 1][0] < x
        before = i % 2 == 1 and i + 1 < len(side) and side[i + 1][0] > x
        out.append((x - t, z - t if up or down else z + t if wide or before else z))
    return out


def nshan(c):
    """Սուրբ Նշանը՝ փոքրիկ եկեղեցի, լայն կամարակապ շքամուտքով և կարմիր վեղարով։"""
    wall, at = "mixed_nshan", (NX, NY)
    c.steps(rect(NX, NY, 5.6, 8.3), 1, 0.3, 0.3)
    crossed(c, at, wall, 1.9, 4.15, 2.8, 6.3, 1.9, half_x=1.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, wall, sx, sy, 1.8, 2.8, 1.7, 4.15, 5.9, 5.2, 0.6)
    c.box(wall, NX, NY, 3.3, 3.3, 6, 8.4)
    r = 1.75
    round_drum(c, at, r, 8.0, 11.3, 2.7, "mixed_round", 18, 0.24, 18, every=0, size=1.1, roof="roof_red")
    arcade(c, at, r, 8.5, 10.7, 8, "trim_ring", 18, 0.06)
    for a in (0, 90, 180, -90):
        px, py = NX + r * 0.985 * math.cos(math.radians(a)), NY + r * 0.985 * math.sin(math.radians(a))
        eyebrow(c, (px, py), a, 0, 9.0, 0.24, 0.9, "mixed_round", 0.08, 0.1, 0.08)
    west = (NX, NY - 4.15)
    here = (*west, 0)
    portal(c, west, -90, 0, ((3.0, 4.1, 0.2, 0.3, "trim"), (2.6, 3.9, 0.18, 0.18, "trim_ring"), (2.1, 3.65, 0.16, 0.24, "trim")), (1.1, 2.2), 0.1, wall)
    front(c, "stone_plate", [(0.9 * math.cos(math.radians(k)), 2.6 + 0.9 * math.sin(math.radians(k))) for k in range(0, 181, 15)], *here, -90, 0.05)
    bar(c, "trim", -0.95, 2.3, 0.95, 2.46, here, -90, 0.15)
    for s in (-1, 1):
        for u in (0.95, 1.2, 1.42):
            shaft(c, west, -90, s * u, 0.1, 2.62, 0.09)
        bar(c, "trim", s * 0.85, 2.42, s * 1.56, 2.62, here, -90, 0.3)
    eyebrow(c, west, -90, 0, 5.5, 0.26, 1.0, wall, 0.1, 0.1, 0.08)
    eyebrow(c, (NX, NY + 4.15), 90, 0, 4.6, 0.3, 1.2, wall, 0.1, 0.1, 0.08)
    eyebrow(c, (NX + 2.8, NY), 0, 0, 4.8, 0.28, 1.1, wall, 0.1, 0.1, 0.08)

# Ինչ է անում այս ֆայլը. Կեչառիսի Կաթողիկեն և Սուրբ Նշանը. կանչում է kecharis.py-ը։
