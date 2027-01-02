"""Սաղմոսավանքը՝ Սուրբ Սիոն եկեղեցին (1215), գավիթը և գրատունը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքը OpenStreetMap-ի եզրագծից է (եկեղեցին՝ 12.2 × 12.1 մ, գավիթը՝ 16.2 × 15.2 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from church_kit import Church, rect
from pieces import standing
from ornaments import bar
from saghmosavank_side import gavit, library
from vank import corner, crossed, niches, register, round_drum, slit, turrets

X, Y, ARM = 6.1, 6.05, 3.7  # եկեղեցու կեսերը, կենտրոնը (0, 0)-ում է
EAVE, RISE = 9.6, 3.6
EXTRA = {
    "mixed_round": (0.80, 0.67, 0.55), "mixed_gavit": (0.68, 0.60, 0.52), "mixed_library": (0.72, 0.62, 0.52), "relief": (0.74, 0.65, 0.57),
    "braid": (0.84, 0.68, 0.58), "lattice": (0.90, 0.68, 0.57), "stone_plate": (0.66, 0.51, 0.43), "trim_bell": (0.66, 0.56, 0.48), "rib": (0.50, 0.47, 0.44),
    "wood": (0.44, 0.24, 0.14), "cross": (0.20, 0.17, 0.15), "base": (0.58, 0.53, 0.48),
}


def cross_window(c, at, a, u, z, h=1.3, part="walls"):
    """Նեղ պատուհան, վերևում՝ խաչի թևերի պես դուրս եկած քարեր։"""
    slit(c, at, a, u, z, 0.3, h, part)
    bar(c, "trim", u - 0.5, z + h * 0.62, u - 0.2, z + h * 0.62 + 0.16, (*at, 0), a, 0.12)
    bar(c, "trim", u + 0.2, z + h * 0.62, u + 0.5, z + h * 0.62 + 0.16, (*at, 0), a, 0.12)


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.2, 0.3)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=1.0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 8.9, 7.2, 1.0)
    c.box("walls", 0, 0, 6.0, 6.0, 9, 12.4)
    turrets(c, (0, 0), 4.1, 11.6, 1.0, 0.65)
    c.drum("trim", 3.5, 24, 12.9, 13.15)
    round_drum(c, (0, 0), 3.35, 12.2, 18.3, 4.3, "mixed_round", window=(0.32, 1.7), sill=15.0)
    for a in (0, 90, 180, 270):
        at = (3.32 if a == 0 else -3.32 if a == 180 else 0, 3.32 if a == 90 else -3.32 if a == 270 else 0)
        bar(c, "trim", -0.55, 16.55, 0.55, 16.72, (*at, 0), a, 0.12)
    east = (0, Y)
    niches(c, east, 90, (-2.7, 2.7), 0.66, 6.8, 1.3, hood=False, shade=True)
    cross_window(c, east, 90, 0, 6.2, 1.6)
    for u in (-4.6, 4.6):
        cross_window(c, east, 90, u, 5.3, 1.1)
        cross_window(c, east, 90, u, 1.6, 1.1)
    north = (-X, 0)
    niches(c, north, 180, (-2.6, 2.6), 0.66, 6.6, 1.3, hood=False, shade=True)
    cross_window(c, north, 180, 0, 6.2, 1.6)
    for u in (-4.6, 4.6):
        cross_window(c, north, 180, u, 4.6, 1.1)
    cross_window(c, (X, 0), 0, -0.3, 8.0, 1.3)


def saghmosavank():
    c = Church((0.74, 0.63, 0.52), (0.60, 0.53, 0.46), roof=(0.58, 0.54, 0.50), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c)
    library(c)
    standing(c, -9.6, 4.2, 1.5, 4.2, -90, 0.9)  # հյուսիսի մեծ խաչքարերը
    standing(c, -8.2, 2.2, 1.2, 2.6, -90, 1.0)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Սաղմոսավանքի դրսի մոդելը. կանչում է churches.py-ը։
