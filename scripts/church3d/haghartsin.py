"""Հաղարծինի վանքը՝ Սուրբ Աստվածածինը (1281), Սուրբ Գրիգորն իր գավթով և Սուրբ Ստեփանոսը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքերն ու իրար նկատմամբ տեղերը OpenStreetMap-ից են (13 × 14.8 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from church_kit import Church, rect
from haghartsin_face import cross_window, east_face, south_face, sundial_wall, west_face
from haghartsin_side import gavit, old_gavit, small_church
from vank import arcade, corner, crossed, register, round_drum
from weave import eyebrow, tent

X, Y, ARM = 6.5, 7.4, 3.7
EAVE, RISE = 8.9, 3.3
EXTRA = {
    "mixed_drum": (0.84, 0.79, 0.73), "mixed_round": (0.84, 0.79, 0.73), "mixed_gavit": (0.90, 0.83, 0.73), "relief": (0.80, 0.74, 0.66), "braid": (0.84, 0.79, 0.72),
    "stone_plate": (0.66, 0.62, 0.58), "mixed_dark": (0.66, 0.64, 0.63), "mixed_old": (0.86, 0.78, 0.67), "rib": (0.50, 0.49, 0.48), "wood": (0.50, 0.32, 0.19), "cross": (0.20, 0.17, 0.15), "base": (0.74, 0.67, 0.57),
}


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.22, 0.35)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=0.85)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 8.7, 6.9, 0.85)
            tent(c, sx * 2.55, sy * 2.55, 1.35, 8, 11.6, 0.95)
    c.box("walls", 0, 0, 6.6, 6.6, 8, 12.1)
    drum(c)
    west_face(c, (0, -Y), -90)
    south_face(c, (X, 0), 0)
    cross_window(c, (-X, 0), 180, 5.6)
    for u in (-5.0, 5.0):
        eyebrow(c, (-X, 0), 180, u, 4.2, 0.3, 1.1)
    east_face(c, (0, Y), 90)


def drum(c):
    """Թմբուկը՝ զույգ սյուների կամարաշարով, ներքևում՝ քիվ և սյուների կլոր խարիսխներ։"""
    round_drum(c, (0, 0), 3.55, 11.8, 17.6, 6.1, "mixed_round", ribs=28, window=(0.34, 1.7), sill=14.1)
    arcade(c, (0, 0), 3.56, 12.75, 16.9)
    for grow, z0, z1 in ((0.22, 12.1, 12.24), (0.14, 12.24, 12.38), (0.2, 12.38, 12.5)):
        c.drum("trim", 3.55 + grow, 24, z0, z1)
    c.columns(0, 0, 3.6, 16, 12.5, 12.78, 0.2, "relief", 11.25, 8)


def haghartsin():
    c = Church((0.88, 0.81, 0.71), (0.76, 0.71, 0.64), roof=(0.60, 0.59, 0.57), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c)
    small_church(c, 19.05, -2.4, 4.45, 4.6, 2.2, 5.6, 1.9, 7.2, 10.0, 3.2)
    small_church(c, 14.5, 8.0, 3.4, 2.9, 1.7, 4.4, 1.5, 5.4, 8.6, 2.9, 1.5)
    sundial_wall(c, (14.5, 10.9), 90)
    old_gavit(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հաղարծինի վանքի դրսի մոդելը. կանչում է churches.py-ը։
