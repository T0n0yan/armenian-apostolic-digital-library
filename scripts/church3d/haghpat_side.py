"""Հաղպատի կից շենքերը՝ արևելյան կամարակապ անցումը, գրատունը, հյուսիսային սրահը և փոքր Սուրբ Աստվածածին եկեղեցին։"""
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, circle
from vank import portal, round_drum, slit

PORCH = (-7.0, 5.6)  # անցման հյուսիսի և հարավի եզրերը


def porch(c, east):
    """Արևելյան անցումը՝ հարթ տանիքով, հարավից՝ լայն կամարով։"""
    x, y, wide, long = sum(PORCH) / 2, east + 3.1, PORCH[1] - PORCH[0], 6.2
    c.box("mixed_porch", x, y - 0.1, wide, long + 0.2, 0, 4.9)
    c.prism("trim", rect(x, y, wide, long)(0.2), 4.7, 5.0)
    at = (PORCH[1], y + 0.1)
    c.cuts["mixed_porch"].append(c._slot(*at, 0.25, 0, 4.1, 3.5, 5.5))
    c.solid["dark"].append(c._slot(*at, 0.23, 0, 4.15, 3.55, 5.7, front=-5.3))
    band(c, "trim", *at, 0.25 + 3.5 - 2.05, 0, 4.2, 0.4, 0.1, 15)
    c.box("base", x + 0.3, y + 0.1, wide, 4.05, 0, 0.27)


def library(c):
    """Գրատունը՝ երկթեք տանիքով, և նրա կողքի սրահը։"""
    c.box("walls", -10.8, 9.6, 5.6, 7.0, 0, 7.6)
    pitched(c, 3.5, 7.6, 2.0, -13.6, -8.0, "x", 9.6, 0.2, 0.15, 0.2, "trim", ribs=0.8)
    slit(c, (-10.8, 13.1), 90, 0, 5.2, 0.35, 1.2)
    c.box("walls", -9.6, -2.6, 6.0, 12.4, 0, 4.9)
    pitched(c, 3.0, 4.9, 1.9, -8.8, 3.6, "y", -9.6, 0.2, 0.15, 0.2, "trim", ribs=0.8)
    c.box("walls", -8.6, 4.9, 4.0, 3.0, 0, 4.2)


def chapel(c):
    """Խաթունաշեն Սուրբ Աստվածածինը՝ գավթի հյուսիսում։"""
    x, y, half, long, part = -18.6, -14.2, 2.9, 4.2, "mixed_small"
    c.steps(rect(x, y, 2 * half, 2 * long), 2, 0.2, 0.3)
    c.box(part, x, y, 2 * half, 2 * long, 0, 5.0)
    pitched(c, half, 5.0, 1.9, y - long, y + long, "y", x, 0.2, 0.15, 0.2, "trim", part, ribs=0.75)
    pitched(c, 2.3, 5.0, 1.75, x - half, x + half, "x", y + 0.3, 0.15, 0.15, 0.2, "trim", part, ribs=0.75)
    round_drum(c, (x, y + 0.3), 2.25, 6, 9.0, 2.5, over=0.25, ribs=16, window=(0.3, 1.1), sill=7.0, size=1.3)
    at, a = (x, y - long), -90
    portal(c, at, a, 0, ((2.6, 3.9, 0.3, 0.16, "braid"), (1.95, 3.45, 0.2, 0.22, "trim")), (1.15, 2.25), 0.2, part, leaf=False)
    here = (*at, 0)
    front(c, "stone_plate", [(px, pz) for px, pz in circle(0.76, 0, 2.72, 20)[:11]], *here, a, 0.06)
    bar(c, "relief", -1.5, 4.2, 1.5, 4.42, here, a, 0.14)
    slit(c, at, a, 0, 4.75, 0.28, 1.2, part, False)
    for s in (-1, 1):
        bar(c, "braid", s * 1.72 - 0.16, 0.5, s * 1.72 + 0.16, 4.2, here, a, 0.08)
    for s, turn in ((1, 0), (-1, 180)):
        slit(c, (x + s * half, y), turn, 0.3, 3.2, 0.3, 1.1, part)

# Ինչ է անում այս ֆայլը. Հաղպատի կից շենքերը. կանչում է haghpat.py-ը։
