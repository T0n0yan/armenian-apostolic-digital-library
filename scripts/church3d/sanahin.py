"""Սանահինի վանքը՝ Ամենափրկիչ (966) և Սուրբ Աստվածածին եկեղեցիները, մեջտեղի միջանցքը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Հիմքերը OpenStreetMap-ից են (Ամենափրկիչը՝ 15.6 × 23.2 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from carved import standing
from church_details import along, band, front, hood, lean, order, pitched
from church_kit import Church, rect
from ornaments import bar, pair
from sanahin_gavits import north_gavit, south_gavit
from sanahin_library import chapel, library
from sanahin_tower import tower
from vank import corner, crossed, recess, register, round_drum, spot
from weave import eyebrow

X, Y, ARM = 7.8, 11.6, 3.9  # Ամենափրկչի կես չափերը և թևերի կես լայնությունը
EAVE, RISE = 9.0, 3.9
NORTH = (-16.2, -0.9)  # Սուրբ Աստվածածնի կենտրոնը
EXTRA = {
    "mixed_round": (0.72, 0.69, 0.64), "mixed_north": (0.69, 0.67, 0.63), "mixed_gavit": (0.70, 0.68, 0.65), "mixed_tower": (0.67, 0.67, 0.65), "mixed_library": (0.65, 0.65, 0.62), "mixed_chapel": (0.72, 0.70, 0.66),
    "trim_ring": (0.63, 0.62, 0.59), "rib": (0.66, 0.58, 0.49), "roof_red": (0.72, 0.54, 0.43), "relief": (0.71, 0.69, 0.65), "braid": (0.79, 0.66, 0.60), "stone_plate": (0.63, 0.62, 0.59),
    "red_stone": (0.70, 0.49, 0.42), "wood": (0.46, 0.33, 0.22), "panel": (0.58, 0.43, 0.29), "cross": (0.20, 0.17, 0.15), "base": (0.58, 0.57, 0.54),
}


def amenaprkich(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.2, 0.35)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 8.9, 7.3, 0.8)
            tiles = [(sx * (ARM - 0.1), 7), (sx * (X + 0.22), 7), (sx * (X + 0.22), 7.32), (sx * (ARM - 0.1), 9.0)]
            edge = sy * (Y + 0.06)
            along(c, "trim", order([(tiles[2][0], tiles[2][1] - 0.2), tiles[2], tiles[3], (tiles[3][0], tiles[3][1] - 0.2)]), edge - 0.1, edge + 0.1)
    c.box("walls", 0, 0, 7.5, 7.5, 9, 12.8)
    c.prism("trim", rect(0, 0, 7.5, 7.5)(0.14), 12.66, 12.86)
    round_drum(c, (0, 0), 3.85, 12.6, 15.9, 5.6, every=90, ribs=28, window=(0.4, 1.3), size=1.5)
    c.drum("trim", 3.95, 24, 12.84, 13.06)
    east_face(c)
    for a, at in ((0, (X, 0)), (180, (-X, 0))):
        eyebrow(c, at, a, 0, 9.6, 0.5, 1.5)
        for u in (-1.6, 1.6):
            eyebrow(c, at, a, u, 6.9, 0.46, 1.5)
        for u in (-7.6, 7.6):
            eyebrow(c, at, a, u, 4.3, 0.28, 1.1)
    eyebrow(c, (0, -Y), -90, 0, 9.3, 0.45, 1.6)
    recess(c, (X, 0), 0, 0, 2.6, 0.9, 1.5, 0.25)


def east_face(c):
    """Արևելյան ճակատը՝ զույգ կիսասյուների կամարաշար, մեջտեղինը լայն ու բարձր է։"""
    at, a = (0, Y), 90
    here = (*at, 0)
    lines = [-7.45, -5.55, -3.6, -1.6, 1.6, 3.6, 5.55, 7.45]
    for u in lines:
        high = abs(u) < 2
        pair(c, "trim", u, 0.3, 7.7 if high else 5.7, here, a, 0.1, 0.24, arches=False)
        for top in ((5.7, 7.7) if high else (5.7,)):
            bar(c, "trim", u - 0.3, top - 0.16, u + 0.3, top + 0.02, here, a, 0.24)
            bar(c, "relief", u - 0.26, top - 0.36, u + 0.26, top - 0.18, here, a, 0.2)
        bar(c, "trim", u - 0.3, 0.12, u + 0.3, 0.4, here, a, 0.25)
    for left, right in zip(lines, lines[1:]):
        mid, wide = (left + right) / 2, right - left
        big = wide > 3
        band(c, "trim", *spot(at, a, mid), 7.72 if big else 5.72, a, wide - 0.44, 0.22, 0.2, 15)
    eyebrow(c, at, a, 0, 6.3, 0.7, 2.0, foot=0.3, thick=0.26, out=0.2)
    for u in (-4.6, 4.6):
        eyebrow(c, at, a, u, 2.9, 0.32, 1.1, foot=0.3, thick=0.26, out=0.2)
    for u in (-6.5, 6.5):
        recess(c, at, a, u, 6.7, 0.26, 0.55, 0.3, fill="dark")
    recess(c, at, a, 0, 10.9, 0.3, 0.7, 0.3, fill="dark")
    hood(c, *spot(at, a, 0), 11.5, a, 0.5, 0.2, 0.16, 0.14)


def astvatsatsin(c):
    """Սուրբ Աստվածածինը՝ ցածր ու հարթ պատերով, կլոր թմբուկով և կարմիր վեղարով։"""
    x, y = NORTH
    wall = "mixed_north"
    c.steps(rect(x, y, 10.5, 15.2), 1, 0.25, 0.3)
    crossed(c, NORTH, wall, 2.9, 7.6, 5.25, 7.0, 2.6)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, NORTH, wall, sx, sy, 2.8, 5.25, 2.8, 7.6, 7.0, 5.7, 0.8)
    c.box(wall, x, y, 5.6, 5.6, 7, 9.9)
    round_drum(c, NORTH, 2.75, 9.6, 12.2, 4.4, every=90, ribs=22, window=(0.34, 1.0), size=1.3, roof="roof_red")
    east = (x, y + 7.6)
    eyebrow(c, east, 90, 0, 4.9, 0.55, 1.6, wall)
    for u in (-3.3, 3.3):
        eyebrow(c, east, 90, u, 3.1, 0.22, 0.8, wall, 0.2, 0.13, 0.1)
    eyebrow(c, (x - 5.25, y), 180, 0, 5.3, 0.45, 1.5, wall)
    for u in (-5.2, 5.2):
        eyebrow(c, (x - 5.25, y), 180, u, 3.2, 0.25, 0.9, wall, 0.22, 0.13, 0.1)


def academy(c):
    """Գրիգոր Մագիստրոսի ճեմարանը՝ երկու եկեղեցու միջև ընկած ծածկված միջանցքը, խաչքարերով։"""
    along(c, "mixed_gavit", order([(-11.1, 0), (-7.7, 0), (-7.7, 4.7), (-9.4, 5.9), (-11.1, 4.7)]), -9.6, 7.2)
    pitched(c, 1.7, 4.7, 1.2, -9.6, 7.1, "y", -9.4, 0.0, 0.12, 0.18, "trim", "mixed_gavit", ribs=0.8)
    east = (-9.4, 7.2)
    c.cuts["mixed_gavit"].append(c._slot(*east, 0, 90, 2.3, 3.7, 2.6))
    c.solid["dark"].append(c._slot(*east, -0.02, 90, 2.32, 3.72, 2.8, front=-2.4))
    band(c, "trim", *east, 2.55, 90, 2.34, 0.24, 0.16, 15)
    for u in (-0.52, 0.52):
        standing(c, -9.4 - u, 5.9, 0.8, 1.9, 90, 0.35, "base", "red_stone", "red_stone")
    c.box("mixed_gavit", -19.3, 8.6, 3.2, 3.6, 0, 3.3)  # Կյուրիկյանների տապանատունը՝ եկեղեցու հետևում
    lean(c, (-21.0, 4.0), (-17.5, 3.3), 6.7, 10.55, 0.8)
    along(c, "mixed_gavit", order([(-20.9, 3.2), (-17.7, 3.2), (-17.7, 3.35), (-20.9, 4.0)]), 6.8, 10.4)
    c.cuts["mixed_gavit"].append(c._slot(-17.7, 8.6, 0, 0, 1.0, 2.1, 0.5))
    c.solid["dark"].append(c._slot(-17.7, 8.6, -0.02, 0, 1.04, 2.14, 0.6, front=-0.35))


def sanahin():
    c = Church((0.71, 0.68, 0.64), (0.61, 0.60, 0.57), roof=(0.70, 0.62, 0.52), masonry="mixed", nudge=0.0006)
    register(c, EXTRA)
    amenaprkich(c)
    astvatsatsin(c)
    academy(c)
    south_gavit(c)
    north_gavit(c)
    tower(c)
    library(c)
    chapel(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Սանահինի վանքի մոդելը՝ եկեղեցիներն ու ճեմարանը. կանչում է churches.py-ը։
