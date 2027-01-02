"""Գոշավանքի երկու Սուրբ Գրիգորը՝ քանդակազարդ փոքրը (Լուսավորիչ, 1237–1241) և գմբեթավորը (1208–1241)։"""
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2, frame
from saghmosavank_side import pointed
from vank import corner, crossed, niches, round_drum, slit

HALL = (10.85, -15.55, 3.35, 3.95)
DOMED = (12.6, 3.4, 4.5, 5.9)


def blind_arches(c, at, a, places, wide, z0, z1, part="relief"):
    """Կույր կամարաշար՝ զույգ բարակ սյուներով։"""
    here = (*at, 0)
    for u in places:
        band(c, part, at[0] - u * (a == 90) + u * (a == -90), at[1] + u * (a == 0) - u * (a == 180), z1 - wide / 2, a, wide - 0.24, 0.14, 0.12)
    edges = sorted({round(u + s * wide / 2, 2) for u in places for s in (-1, 1)})
    for u in edges:
        for k in (-0.08, 0.08):
            bar(c, part, u + k - 0.05, z0, u + k + 0.05, z1 - wide / 2, here, a, 0.11)
        bar(c, part, u - 0.18, z1 - wide / 2 - 0.16, u + 0.18, z1 - wide / 2 + 0.04, here, a, 0.15)


def carved_hall(c):
    x, y, hx, hy = HALL
    part = "mixed_grigor"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 3, 0.2, 0.3)
    c.box(part, x, y, 2 * hx, 2 * hy, 0, 5.2)
    pitched(c, hx, 5.2, 3.1, y - hy, y + hy, "y", x, 0.25, 0.2, 0.22, "trim", part, ribs=1.0)
    south, west = (x + hx, y), (x, y - hy)
    blind_arches(c, south, 0, [-3.3 + 1.1 * i for i in range(7)], 1.1, 0.4, 4.3)
    slit(c, south, 0, 0, 2.5, 0.28, 1.2, part, False)
    for u in (-2.45, 2.45):
        blind_arches(c, west, -90, [u], 1.25, 0.4, 3.9)
    here = (*west, 0)
    frame(c, "braid", box2(-1.05, 0.2, 1.05, 3.55), 0.26, here, -90, 0.12)
    frame(c, "braid", pointed(1.5, 2.75, 0, 0.2), 0.2, here, -90, 0.2)
    front(c, "lattice", pointed(1.5, 2.75, 0, 0.2), *here, -90, 0.06)
    c.cuts["lattice"].append(c._slot(*west, 0, -90, 1.16, 2.05, 0.5, False))
    c.cuts[part].append(c._slot(*west, 0.2, -90, 1.16, 1.85, 0.5, False))
    c.solid["dark"].append(c._slot(*west, 0.18, -90, 1.2, 1.9, 0.65, False, front=-0.4))
    front(c, "trim", box2(-1.5, 3.85, 1.5, 4.05), *here, -90, 0.2)
    slit(c, west, -90, 0, 4.9, 0.26, 1.1, part, False)
    frame(c, "braid", box2(-0.22, 4.75, 0.22, 6.15), 0.2, here, -90, 0.08)
    for s in (-1, 1):  # պատուհանի եռաթերթ կամարը
        bar(c, "relief", s * 1.1 - 0.08, 4.05, s * 1.1 + 0.08, 5.6, here, -90, 0.12)
        bar(c, "relief", s * 1.1 - 0.08 - (0.25 if s > 0 else 0.25) * s, 5.5, s * 1.1 + 0.08, 5.66, here, -90, 0.12)
    band(c, "relief", *west, 6.0, -90, 1.5, 0.15, 0.12, 22.5)


def domed(c):
    x, y, hx, hy = DOMED
    part = "mixed_drum"
    c.steps(rect(x, y, 2 * hx, 2 * hy), 2, 0.2, 0.3)
    crossed(c, (x, y), part, 2.5, hy, hx, 5.7, 2.1, ribs=1.1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (x, y), part, sx, sy, 2.4, hx, 2.4, hy, 5.5, 4.4, 1.1)
    round_drum(c, (x, y), 1.95, 6.6, 9.1, 3.3, part, 20, 0.35, 12, 90, (0.28, 0.9), 0.95, 7.9, roof="metal")
    west, south, east = (x, y - hy), (x + hx, y), (x, y + hy)
    c.cuts[part].append(c._slot(*west, 0.1, -90, 1.1, 2.1, 0.5, False))
    c.solid["dark"].append(c._slot(*west, 0.08, -90, 1.14, 2.14, 0.65, False, front=-0.4))
    band(c, "trim", *west, 2.25, -90, 1.5, 0.24, 0.16)
    for a, at in ((-90, west), (0, south), (90, east)):
        slit(c, at, a, 0, 4.2, 0.3, 1.1, part)
    niches(c, south, 0, (-2.0, 2.0), 0.9, 3.9, 0.5)
    niches(c, east, 90, (-1.7, 1.7), 0.9, 4.0, 0.5)

# Ինչ է անում այս ֆայլը. Գոշավանքի երկու Սուրբ Գրիգոր եկեղեցիները. կանչում է goshavank.py-ը։
