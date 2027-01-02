"""Գոշավանքը՝ Սուրբ Աստվածածինը (1191–1196), գավիթը, երկու Սուրբ Գրիգորը և գրատուն-զանգակատունը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքերն ու իրար նկատմամբ տեղերը OpenStreetMap-ից են (եկեղեցին՝ 11 × 13.8 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from carved import standing
from church_kit import Church, rect
from goshavank_grigor import carved_hall, domed
from goshavank_side import bell_library, gavit, ruins
from ornaments import box2, frame
from vank import corner, crossed, niches, register, round_drum
from weave import eyebrow, tent

X, Y, ARM = 5.5, 6.9, 3.25
EAVE, RISE = 7.4, 2.9
EXTRA = {
    "mixed_round": (0.84, 0.71, 0.60), "mixed_drum": (0.79, 0.69, 0.60), "mixed_gavit": (0.84, 0.72, 0.62), "mixed_grigor": (0.77, 0.67, 0.58),
    "relief": (0.81, 0.71, 0.62), "braid": (0.94, 0.82, 0.73), "stone_plate": (0.70, 0.58, 0.50), "red_plate": (0.76, 0.60, 0.51), "wood": (0.42, 0.24, 0.15), "lattice": (0.86, 0.68, 0.58), "mixed_old": (0.84, 0.75, 0.62),
    "roof_new": (0.90, 0.80, 0.64), "metal": (0.40, 0.43, 0.46), "rib": (0.56, 0.49, 0.41), "cross": (0.20, 0.17, 0.15), "base": (0.60, 0.52, 0.45),
}


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.2, 0.3)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=0.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 7.2, 5.9, 0.8)
            tent(c, sx * 2.25, sy * 2.25, 1.15, 7, 9.5, 0.85)
    c.box("walls", 0, 0, 5.8, 5.8, 7, 9.9)
    round_drum(c, (0, 0), 3.1, 9.4, 13.8, 4.9, "mixed_round", ribs=30, every=0, roof="roof_new")
    for a in (0, 90, 180, -90):
        flat = 3.1 * 0.9914
        at = {0: (flat, 0), 90: (0, flat), 180: (-flat, 0), -90: (0, -flat)}[a]
        eyebrow(c, at, a, 0, 11.3, 0.32, 1.5, "mixed_round", 0.24, 0.16, 0.14)
    for a, at in ((0, (X, 0)), (180, (-X, 0))):
        eyebrow(c, at, a, 0, 5.6, 0.34, 1.4)
        niches(c, at, a, (-2.6, 2.6), 1.1, 5.0, 0.6)
    east = (0, Y)
    niches(c, east, 90, (-2.2, 2.2), 1.2, 5.6, 0.7)
    eyebrow(c, east, 90, 0, 4.6, 0.36, 1.6)
    frame(c, "relief", box2(-0.45, 4.3, 0.45, 6.75), 0.12, (*east, 0), 90, 0.08)
    for u in (-4.2, 4.2):
        eyebrow(c, east, 90, u, 3.4, 0.24, 0.8, foot=0.2, thick=0.13, out=0.1)


def goshavank():
    c = Church((0.82, 0.71, 0.62), (0.70, 0.60, 0.52), roof=(0.62, 0.55, 0.46), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c)
    carved_hall(c)
    domed(c)
    bell_library(c)
    ruins(c)
    c.box("base", -4.2, -22.0, 5.0, 1.5, -0.1, 0.28)  # խաչքարերի տակի երկար հարթակը
    for x, h, w in ((-5.9, 2.5, 1.1), (-4.2, 2.4, 1.2), (-2.8, 1.9, 0.8), (2.6, 1.8, 0.85), (3.9, 1.9, 0.9)):  # գավթի ճակատի խաչքարերը
        standing(c, x, -22.0, w, h, -90, 0.75)
    standing(c, 8.3, -20.0, 0.95, 2.1, -90, 1.0)  # Սուրբ Գրիգորի դռան կողքի նուրբ խաչքարը
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Գոշավանքի դրսի մոդելը. կանչում է churches.py-ը։
