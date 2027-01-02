"""Հաղպատի Սուրբ Նշանը (976–991) մեծ գավթով և փոքր Սուրբ Աստվածածնով՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքերը OpenStreetMap-ից են (եկեղեցին՝ 13.4 × 16.2 մ, գավիթը՝ 18.7 × 14.8 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from church_kit import Church, rect
from haghpat_gavit import gavit
from haghpat_grigor import annexes, grigor
from haghpat_side import chapel, library, porch
from ornaments import bar, box2, frame
from vank import corner, crossed, niches, recess, register, round_drum, spot
from church_details import band, hood
from weave import drum_lattice, eyebrow, tent

X, Y, ARM = 6.7, 8.1, 4.1  # կես չափերը և թևերի կես լայնությունը
EAVE, RISE = 9.6, 3.9
EXTRA = {
    "mixed_round": (0.74, 0.67, 0.59), "mixed_small": (0.72, 0.69, 0.65), "mixed_grigor": (0.70, 0.66, 0.60), "basalt_base": (0.62, 0.56, 0.50), "trim_ring": (0.64, 0.58, 0.52),
    "mixed_porch": (0.72, 0.65, 0.57), "rib": (0.64, 0.47, 0.38), "relief": (0.77, 0.72, 0.66), "braid": (0.84, 0.79, 0.73), "stone_plate": (0.66, 0.61, 0.56),
    "wood": (0.42, 0.22, 0.12), "panel": (0.52, 0.31, 0.18), "cross": (0.20, 0.17, 0.15), "base": (0.66, 0.62, 0.57),
}


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.2, 0.35)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE)
    for sx in (-1, 1):  # թևերի արանքը՝ երկու աստիճան ցածրացող տանիքով
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, 5.35, ARM - 0.1, Y - 0.25, 10.9, 10.1, 0.7)
            corner(c, (0, 0), "walls", sx, sy, 5.2, X, ARM - 0.1, Y, 9.2, 8.3, 0.7)
            tent(c, sx * 2.95, sy * 2.95, 1.5, 9, 13.1, 1.15)
    c.box("walls", 0, 0, 7.4, 7.4, 9, 13.4)
    drum(c)
    for a, at in ((0, (X, 0)), (180, (-X, 0))):  # հարավ և հյուսիս՝ երկու խորշ, վերևում խաչաձև պատուհան
        deep_niches(c, at, a, (-3.3, 3.3), 1.6, 6.1)
        eyebrow(c, at, a, 0, 7.2, 0.3, 1.5, cross=True)
    recess(c, (X, 0), 0, -0.2, 3.3, 0.75, 1.6, 0.4, fill="dark")
    east = (0, Y)
    deep_niches(c, east, 90, (-3.1, 3.1), 1.8, 7.0)
    eyebrow(c, east, 90, 0, 6.0, 0.45, 2.0)
    patrons(c, (*east, 0), 90)


def deep_niches(c, at, a, places, w, h):
    """Եռանկյուն խորշեր՝ կրկնակի լայն հոնքով, ինչպես լուսանկարում է։"""
    niches(c, at, a, places, w, h, hood=False)
    for u in places:
        px, py = spot(at, a, u)
        z = 0.35 + h - w / 2
        band(c, "trim", px, py, z + 0.01, a, w + 0.06, 0.19, 0.08, 15)
        hood(c, px, py, z - 0.02, a, w + 0.44, 0.24, 0.22, 0.2)


def patrons(c, at, a):
    """Շինության հովանավորների քանդակի տեղը՝ խորշ շրջանակով. պատկերը չի կերտված։"""
    recess(c, (at[0], at[1]), a, 0, 10.3, 1.6, 1.6, 0.35)
    frame(c, "relief", box2(-0.8, 10.3, 0.8, 11.9), 0.14, at, a, 0.1)
    bar(c, "trim", -1.05, 10.0, 1.05, 10.17, at, a, 0.18)
    bar(c, "trim", -1.05, 12.04, 1.05, 12.2, at, a, 0.2)


def drum(c):
    """Կլոր թմբուկը՝ շեղանկյունների քանդակազարդ քիվով, չորս պատուհանով. արևմտյանը խաչաձև է։"""
    r, top = 4.0, 18.3
    round_drum(c, (0, 0), r, 13, top, 4.3, every=0, ribs=32)
    for grow, low, high in ((0.09, -1.5, -1.42), (0.13, -1.38, -1.26), (0.09, -1.2, -1.1), (0.03, -1.08, -0.68)):
        c.drum("trim", r + grow, 24, top + low, top + high)
    drum_lattice(c, (0, 0), r + 0.03, top - 1.08, 0.4)
    for a in (0, 90, 180, -90):
        flat = r * 0.9914
        at = {0: (flat, 0), 90: (0, flat), 180: (-flat, 0), -90: (0, -flat)}[a]
        eyebrow(c, at, a, 0, 14.6, 0.34, 1.6, "mixed_round", 0.34, 0.2, 0.17, cross=a == -90)


def haghpat():
    c = Church((0.76, 0.69, 0.61), (0.68, 0.62, 0.55), roof=(0.72, 0.52, 0.42), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c, -Y)
    porch(c, Y)
    library(c)
    chapel(c)
    grigor(c)
    annexes(c, X)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հաղպատի Սուրբ Նշանի մոդելը. կանչում է churches.py-ը։
