"""Հաղպատի Սուրբ Նշանը (976–991) մեծ գավթով և փոքր Սուրբ Աստվածածնով՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքերը OpenStreetMap-ից են (եկեղեցին՝ 13.4 × 16.2 մ, գավիթը՝ 18.7 × 14.8 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from church_kit import Church, rect
from haghpat_gavit import gavit
from haghpat_side import chapel, library, porch
from ornaments import box2, frame
from vank import corner, crossed, niches, recess, register, round_drum, slit, turrets

X, Y, ARM = 6.7, 8.1, 4.1  # կես չափերը և թևերի կես լայնությունը
EAVE, RISE = 9.6, 3.9
EXTRA = {
    "mixed_round": (0.74, 0.67, 0.59), "mixed_small": (0.72, 0.68, 0.63), "basalt_base": (0.62, 0.56, 0.50), "trim_ring": (0.64, 0.58, 0.52),
    "mixed_porch": (0.72, 0.65, 0.57), "rib": (0.64, 0.47, 0.38), "relief": (0.84, 0.78, 0.72), "braid": (0.95, 0.90, 0.84), "stone_plate": (0.66, 0.61, 0.56),
    "wood": (0.42, 0.22, 0.12), "panel": (0.52, 0.31, 0.18), "cross": (0.20, 0.17, 0.15), "base": (0.66, 0.62, 0.57),
}


def church(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.2, 0.35)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 9.5, 8.3)
    c.box("walls", 0, 0, 7.4, 7.4, 9, 13.4)
    turrets(c, (0, 0), 5.0, 12.5, 1.25, 0.85)
    round_drum(c, (0, 0), 4.0, 13, 18.3, 4.3, "mixed_round")
    for a, at in ((0, (X, 0)), (180, (-X, 0))):  # հարավ և հյուսիս՝ երկու խորշ, վերևում խաչաձև պատուհան
        niches(c, at, a, (-3.3, 3.3), 1.5, 5.9)
        slit(c, at, a, 0, 7.2, 0.35, 1.3)
        frame(c, "relief", box2(-0.55, 8.15, 0.55, 8.4), 0.05, (*at, 0), a, 0.08)
    recess(c, (X, 0), 0, -0.2, 3.3, 0.7, 1.5, 0.35, fill="dark")
    east = (0, Y)
    niches(c, east, 90, (-3.1, 3.1), 1.7, 7.0)
    slit(c, east, 90, 0, 6.2, 0.45, 1.8)
    recess(c, east, 90, 0, 10.4, 1.5, 1.5, 0.35)  # շինության հովանավորների քանդակի տեղը՝ պատկերը չի կերտված
    frame(c, "relief", box2(-0.75, 10.4, 0.75, 11.9), 0.14, (*east, 0), 90, 0.1)


def haghpat():
    c = Church((0.76, 0.69, 0.61), (0.68, 0.62, 0.55), roof=(0.72, 0.52, 0.42), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c, -Y)
    porch(c, Y)
    library(c)
    chapel(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հաղպատի Սուրբ Նշանի մոդելը. կանչում է churches.py-ը։
