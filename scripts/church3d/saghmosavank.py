"""Սաղմոսավանքը՝ Սուրբ Սիոն եկեղեցին (1215), գավիթը և գրատունը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Հիմքը OpenStreetMap-ի եզրագծից է (եկեղեցին՝ 12.2 × 12.1 մ, գավիթը՝ 16.2 × 15.2 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from carved import eternity, panel
from church_details import band, front, hood, khachkar_cross
from church_kit import Church, rect
from ornaments import bar, box2, frame, relief_cross, rosette
from pieces import standing
from saghmosavank_library import library
from saghmosavank_side import gavit, pointed
from vank import corner, crossed, niches, register, round_drum, spot
from weave import eyebrow, tent

X, Y, ARM = 6.1, 6.05, 3.7  # եկեղեցու կեսերը, կենտրոնը (0, 0)-ում է
EAVE, RISE = 9.6, 3.6
EXTRA = {
    "mixed_round": (0.80, 0.67, 0.55), "mixed_gavit": (0.68, 0.60, 0.52), "mixed_library": (0.72, 0.62, 0.52), "relief": (0.74, 0.65, 0.57),
    "braid": (0.84, 0.68, 0.58), "pink_plate": (0.80, 0.60, 0.50), "stone_plate": (0.66, 0.51, 0.43), "trim_bell": (0.66, 0.56, 0.48), "rib": (0.50, 0.47, 0.44),
    "wood": (0.44, 0.24, 0.14), "wood_light": (0.80, 0.68, 0.50), "metal": (0.22, 0.20, 0.19), "cross": (0.20, 0.17, 0.15), "base": (0.58, 0.53, 0.48),
}


def browed(c, at, a, u, z, w=0.3, h=1.3, part="walls", sides=False):
    """Նեղ պատուհան՝ կրկնակի հոնքով. `sides`՝ կողքերից էլ քանդակած գոտիներով։"""
    eyebrow(c, at, a, u, z, w, h, part, 0.24, 0.1, 0.17)
    hood(c, *spot(at, a, u), z + h - w / 2, a, w + 0.34, 0.2, 0.1, 0.1)
    if sides:
        for s in (-1, 1):
            bar(c, "trim", u + s * (w / 2 + 0.12) - 0.05, z, u + s * (w / 2 + 0.12) + 0.05, z + h - w / 2, (*at, 0), a, 0.12)
        bar(c, "trim", u - w / 2 - 0.3, z - 0.14, u + w / 2 + 0.3, z, (*at, 0), a, 0.14)


def deep_niches(c, at, a, places, w, h):
    """Բարձր ու նեղ խորշ՝ վերևում հովհարաձև գլխով։"""
    niches(c, at, a, places, w, h, 1.3, hood=False, shade=True)
    for u in places:
        px, py = spot(at, a, u)
        band(c, "trim", px, py, 0.35 + h - w / 2, a, w + 0.04, 0.09, 0.07, 18)


def church(c):
    for d, z0, z1 in ((0.7, -0.45, -0.15), (0.45, -0.15, 0.12), (0.2, 0.12, 0.42)):
        c.prism("base", rect(0, 0, 2 * X, 2 * Y)(d), z0 - 0.02, z1)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=0.75)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 8.9, 7.2, 0.75)
            tent(c, sx * 2.5, sy * 2.5, 1.15, 9, 12.1, 0.85)
    c.drum("trim", 3.55, 24, 12.7, 12.85)
    c.drum("trim", 3.45, 24, 12.85, 13.15)
    round_drum(c, (0, 0), 3.35, 12.2, 18.3, 4.3, "mixed_round", ribs=28, every=0)
    c.drum("trim", 3.42, 24, 17.75, 17.9)
    flat = 3.35 * 0.9914
    for a, at in ((0, (flat, 0)), (90, (0, flat)), (180, (-flat, 0)), (-90, (0, -flat))):
        browed(c, at, a, 0, 15.0, 0.32, 1.7, "mixed_round", True)
        for s in (-1, 1):  # պատուհանի կողքի մանր խաչերը
            relief_cross(c, "relief", s * 0.52, 15.75, 0.42, (*at, 0), a, 0.07)
    east, north = (0, Y), (-X, 0)
    for a, at, place, high in ((90, east, 2.7, 6.8), (180, north, 2.6, 6.6)):
        deep_niches(c, at, a, (-place, place), 0.66, high)
        browed(c, at, a, 0, 6.1, 0.32, 1.7, sides=True)
        for u in (-4.6, 4.6):
            browed(c, at, a, u, 5.3, 0.22, 0.85)
            browed(c, at, a, u, 1.5, 0.22, 0.95)
    browed(c, (X, 0), 0, -0.3, 8.0, 0.3, 1.3)


def memorials(c):
    """Հյուսիսի սրածայր կամարով մեծ խաչքար-հուշակոթողը և ցածր պատին դրված խաչքարը՝ երեսով դեպի արևմուտք։"""
    x, y, a = -10.2, 4.0, -90
    for d, z0, z1 in ((0.5, -0.1, 0.22), (0.25, 0.22, 0.5)):
        c.prism("base", rect(x, y + 0.4, 1.9, 0.9)(d), z0, z1)
    front(c, "mixed_gavit", pointed(1.9, 4.3), x, y, 0.45, a, 0, 0.85)
    here = (x, y, 0.45)
    for w, h, z, wide, out in ((1.62, 2.75, 1.38, 0.12, 0.14), (1.22, 2.45, 1.45, 0.1, 0.1)):
        frame(c, "trim", pointed(w, h, 0, z), wide, here, a, out)
    front(c, "stone_plate", pointed(1.2, 2.42, 0, 1.46), *here, a, 0.03)
    frame(c, "braid", box2(-0.32, 1.75, 0.32, 3.1), 0.14, here, a, 0.06)
    front(c, "relief", [(px, 1.95 + pz) for px, pz in khachkar_cross(1.05)], *here, a, 0.09)
    eternity(c, "relief", 0.17, 0, 1.72, here, a, 0.1, 8)
    for z0, z1 in ((0.12, 0.62), (0.78, 1.22)):  # պատվանդանի զարդարված երկու շարքը
        frame(c, "trim", box2(-0.72, z0, 0.72, z1), 0.07, here, a, 0.08)
    for i in range(10):
        rosette(c, "relief", 0.09, -0.56 + 0.28 * (i % 5), 0.25 + 0.24 * (i // 5), here, a, 0.06)
    for u in (-0.5, 0.5):
        panel(c, u, 0.82, 0.26, 0.36, here, a)
    c.box("mixed_gavit", -7.75, 4.4, 3.1, 0.9, -0.1, 1.5)
    c.box("trim", -7.75, 4.4, 3.2, 1.1, 1.42, 1.6)
    standing(c, -7.1, 4.4, 1.15, 2.1, a, 0.6, z=1.6)
    standing(c, -8.5, 2.2, 1.2, 2.6, a, 0.8)


def saghmosavank():
    c = Church((0.74, 0.63, 0.52), (0.60, 0.53, 0.46), roof=(0.58, 0.54, 0.50), masonry="mixed")
    register(c, EXTRA)
    church(c)
    gavit(c)
    library(c)
    memorials(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Սաղմոսավանքի դրսի մոդելը. կանչում է churches.py-ը։
