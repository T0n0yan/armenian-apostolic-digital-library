"""Հաղարծինի վանքը՝ Սուրբ Աստվածածինը (1281), Սուրբ Գրիգորն իր գավթով և Սուրբ Ստեփանոսը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքերն ու իրար նկատմամբ տեղերը OpenStreetMap-ից են (13 × 14.8 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from church_details import front
from church_kit import Church, rect
from haghartsin_side import gavit, old_gavit, small_church
from ornaments import box2, frame, rosette
from folded_roof import khachkar
from vank import arcade, corner, crossed, disc, niches, portal, register, round_drum, slit, turrets

X, Y, ARM = 6.5, 7.4, 3.7
EAVE, RISE = 8.9, 3.3
EXTRA = {
    "mixed_drum": (0.84, 0.79, 0.73), "mixed_round": (0.84, 0.79, 0.73), "mixed_gavit": (0.90, 0.83, 0.73), "relief": (0.80, 0.74, 0.66), "braid": (0.84, 0.79, 0.72),
    "stone_plate": (0.66, 0.62, 0.58), "mixed_old": (0.86, 0.78, 0.67), "rib": (0.50, 0.49, 0.48), "wood": (0.50, 0.32, 0.19), "cross": (0.20, 0.17, 0.15), "base": (0.74, 0.67, 0.57),
}


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.22, 0.35)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=1.3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 8.7, 7.1, 1.3)
    c.box("walls", 0, 0, 6.6, 6.6, 8, 12.2)
    turrets(c, (0, 0), 4.5, 11.3, 1.1, 0.7)
    round_drum(c, (0, 0), 3.55, 11.8, 17.6, 6.1, "mixed_round", ribs=16, window=(0.34, 1.7), sill=14.1)
    arcade(c, (0, 0), 3.56, 12.5, 16.9)
    west = (0, -Y)
    portal(c, west, -90, 0, ((2.9, 4.1, 0.3, 0.16, "braid"), (2.25, 3.75, 0.2, 0.24, "trim")), (1.35, 2.5), 0.2)
    window_frame(c, west, -90, 6.3)
    frame(c, "relief", box2(-1.7, 0.2, 1.7, 4.75), 0.2, (*west, 0), -90, 0.1)
    south = (X, 0)
    portal(c, south, 0, 0, ((2.9, 4.3, 0.34, 0.2, "braid"), (2.1, 3.85, 0.2, 0.3, "trim")), (1.25, 2.5), 0.2)
    frame(c, "braid", box2(-1.75, 0.2, 1.75, 4.9), 0.34, (*south, 0), 0, 0.14)
    window_frame(c, south, 0, 6.3)
    khachkar(c, X + 0.75, 3.3, 1.1, 0.95, 2.7, 0)
    c.box("base", X + 0.6, 3.3, 1.2, 1.4, 0, 1.1)
    north = (-X, 0)
    slit(c, north, 180, 0, 6.0, 0.36, 1.6)
    east = (0, Y)
    niches(c, east, 90, (-2.5, 2.5), 1.5, 7.2, 0.75)
    slit(c, east, 90, 0, 5.6, 0.36, 1.8)
    for z, r in ((4.75, 0.5), (3.6, 0.32)):  # պատուհանի տակի քանդակած վարդյակները
        disc(c, "relief", r, 0, z, (*east, 0), 90, 0.1)
        rosette(c, "braid", r * 0.72, 0, z, (*east, 0), 90, 0.17)
    for u in (-5.1, 5.1):
        slit(c, east, 90, u, 4.6, 0.3, 1.1)


def window_frame(c, at, a, z):
    """Ճակատի պատուհանը՝ կամարաձև շրջանակով, երկու կողմում և վերևում՝ վարդյակ։"""
    slit(c, at, a, 0, z, 0.36, 1.6)
    here = (*at, 0)
    frame(c, "relief", box2(-0.42, z - 0.25, 0.42, z + 1.9), 0.12, here, a, 0.09)
    for u, h in ((-1.15, z + 1.0), (1.15, z + 1.0), (0, z + 2.55)):
        rosette(c, "relief", 0.32, u, h, here, a)
    front(c, "relief", box2(-1.5, z - 0.9, 1.5, z - 0.76), *here, a, 0.1)


def haghartsin():
    c = Church((0.88, 0.81, 0.71), (0.76, 0.71, 0.64), roof=(0.60, 0.59, 0.57), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c)
    small_church(c, 19.05, -2.4, 4.45, 4.6, 2.2, 5.6, 1.9, 7.2, 10.0, 3.2)
    small_church(c, 14.5, 8.0, 3.4, 2.9, 1.5, 4.3, 1.4, 5.4, 7.9, 2.7)
    old_gavit(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հաղարծինի վանքի դրսի մոդելը. կանչում է churches.py-ը։
