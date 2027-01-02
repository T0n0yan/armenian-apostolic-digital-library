"""Հովհաննավանքը՝ Սուրբ Կարապետ եկեղեցին (1216–1221), սյունազարդ երդիկով գավիթը և հին բազիլիկը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Ընդհանուր չափը OpenStreetMap-ի եզրագծից է (39.8 × 18.6 մ), մասերի չափերն ու բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from church_kit import Church, rad, rect
from folded_roof import folded
from hovhannavank_side import basilica, gavit
from ornaments import bar, box2, circle, frame, loop, relief_cross, rhomb
from vank import ball, corner, crossed, disc, niches, register, slit

X, Y, ARM = 9.3, 11.5, 5.4
EAVE, RISE = 12.3, 4.6
EXTRA = {
    "tuff_drum": (0.84, 0.70, 0.60), "mixed_face": (0.80, 0.66, 0.56), "tuff_gavit": (0.77, 0.68, 0.60), "mixed_old": (0.66, 0.58, 0.48), "relief": (0.80, 0.63, 0.53), "braid": (0.88, 0.70, 0.59),
    "stone_plate": (0.62, 0.46, 0.38), "trim_ring": (0.66, 0.53, 0.45), "rib": (0.52, 0.45, 0.40), "metal": (0.40, 0.27, 0.25), "wood": (0.46, 0.29, 0.18),
    "cross": (0.20, 0.17, 0.15), "base": (0.54, 0.49, 0.44),
}


def dome(c):
    """Տասներկունիստ թմբուկը՝ անկյուններում զույգ սյուներով, և ծալքավոր վեղարը։"""
    c.box("walls", 0, 0, 10.6, 10.6, 12, 18.2)
    c.prism("trim", rect(0, 0, 10.6, 10.6)(0.25), 17.95, 18.3)
    for d, z in ((0.5, 18.3), (0.28, 18.65), (0.1, 19.0)):
        c.drum("trim", 5.15 + d, 24, z, z + 0.37)
    c.drum("tuff_drum", 5.15, 12, 18.8, 25.2, turn=15)
    folded(c, 0, 0, 25.0, 5.75, 5.2, 12, drop=0.9, face="mixed_face")
    flat = 5.15 * math.cos(rad(15))
    for k in (-2.1, 2.1):
        c.columns(0, 0, 5.13, 12, 19.2, 24.5, 0.13, "relief", 15 + k, 8)
    c.columns(0, 0, 5.1, 12, 24.35, 24.75, 0.34, "relief", 15, 8)
    for i in range(12):
        a = 30 * i
        at = (flat * math.cos(rad(a)), flat * math.sin(rad(a)), 0)
        if i % 3 == 0:
            slit(c, at[:2], a, 0, 21.0, 0.34, 2.3, "tuff_drum", False)
        else:  # կլոր զարդը՝ քառակուսի շրջանակի մեջ, երկար ցողունով
            frame(c, "relief", box2(-0.42, 22.5, 0.42, 23.34), 0.1, at, a, 0.1)
            disc(c, "relief", 0.3, 0, 22.92, at, a, 0.1, 10)
            bar(c, "relief", -0.06, 20.2, 0.06, 22.4, at, a, 0.08)
    ball(c, 0, 0, 30.35, 0.3)
    c.cross(0, 0, 30.55, 1.6)


def great_cross(c, at, a):
    """Ճակատի մեծ խաչազարդը՝ պատուհանով, վարդյակներով և երկար ցողունով։"""
    here = (*at, 0)
    slit(c, at, a, 0, 8.6, 0.4, 2.5, "walls", False)
    frame(c, "braid", box2(-0.55, 8.3, 0.55, 11.7), 0.26, here, a, 0.12)
    for z in (6.9, 12.3, 13.4):
        frame(c, "relief", box2(-0.3, z - 0.3, 0.3, z + 0.3), 0.2, here, a, 0.12)
    bar(c, "relief", -0.09, 0.8, 0.09, 6.4, here, a, 0.1)
    bar(c, "relief", -0.09, 7.4, 0.09, 8.1, here, a, 0.1)
    relief_cross(c, "relief", 0, 13.9, 1.9, here, a, 0.14)
    for u in (-1.65, 1.65):
        loop(c, "relief", rhomb(0.55, u, 10.2), rhomb(0.32, u, 10.2), here, a, 0.12)
        loop(c, "braid", circle(0.3, u, 10.2, 10), circle(0.16, u, 10.2, 10), here, a, 0.15)


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.25, 0.4)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=1.3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 10.8, 8.9, 1.3)
    for a, at in ((0, (X, 0)), (90, (0, Y))):
        great_cross(c, at, a)
        niches(c, at, a, (-5.0, 5.0), 1.25, 8.6, 1.3, hood=False, shade=True)
    slit(c, (-X, 0), 180, 0, 9.5, 0.4, 2.2)
    slit(c, (0, -Y), -90, 0, 12.6, 0.4, 1.6, "walls", False)
    for u in (-8.2, 8.2):
        slit(c, (X, 0), 0, u, 6.3, 0.3, 1.2)


def hovhannavank():
    c = Church((0.77, 0.67, 0.59), (0.64, 0.53, 0.45), roof=(0.60, 0.52, 0.45), masonry="tuff")
    register(c, EXTRA)
    church(c)
    dome(c)
    gavit(c, -Y)
    basilica(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հովհաննավանքի դրսի մոդելը. կանչում է churches.py-ը։
