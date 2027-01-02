"""Գոշավանքի երկու Սուրբ Գրիգորը՝ քանդակազարդ փոքրը (Լուսավորիչ, 1237–1241) և գմբեթավորը (1208–1241)։"""
from carved import eternity
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2, circle, frame, loop, rosette
from saghmosavank_side import pointed
from vank import corner, crossed, niches, portal, round_drum, slit, spot
from weave import arch_path, eyebrow, shaft, tent, weave

HALL = (10.85, -15.55, 3.35, 3.95)
DOMED = (12.6, 3.4, 4.5, 5.9)


def blind_arches(c, at, a, places, wide, z0, z1, part="relief"):
    """Կույր կամարաշար՝ զույգ բարակ սյուներով։"""
    for u in places:
        for k, out in ((0.24, 0.13), (0.52, 0.07)):
            band(c, part, *spot(at, a, u), z1 - wide / 2, a, wide - k, 0.12, out, 18)
    edges = sorted({round(u + s * wide / 2, 2) for u in places for s in (-1, 1)})
    for u in edges:
        for k in (-0.085, 0.085):
            shaft(c, at, a, u + k, z0, z1 - wide / 2, 0.065, part, 0.13)
        bar(c, part, u - 0.19, z1 - wide / 2 - 0.1, u + 0.19, z1 - wide / 2 + 0.05, (*at, 0), a, 0.15)


def carved_hall(c):
    x, y, hx, hy = HALL
    part = "mixed_grigor"
    for d, z0, z1 in ((0.75, -0.4, -0.15), (0.55, -0.15, 0.1), (0.32, 0.1, 0.26), (0.2, 0.26, 0.42)):  # ցոկոլի աստիճանները
        c.prism("base", rect(x, y, 2 * hx, 2 * hy)(d), z0 - 0.02, z1)
    c.box(part, x, y, 2 * hx, 2 * hy, 0, 5.2)
    pitched(c, hx, 5.2, 3.1, y - hy, y + hy, "y", x, 0.25, 0.2, 0.22, "trim", part, ribs=0.6)
    for s, turn in ((1, 0), (-1, 180)):
        bar(c, "trim", -hy, 4.98, hy, 5.14, (x + s * hx, y, 0), turn, 0.12)
    south, west, east, north = (x + hx, y), (x, y - hy), (x, y + hy), (x - hx, y)
    blind_arches(c, south, 0, [-3.15 + 1.26 * i for i in range(6)], 1.26, 0.42, 4.2)
    slit(c, south, 0, 0.63, 2.3, 0.26, 1.2, part, False)
    for u in (-2.5, 2.5):
        blind_arches(c, west, -90, [u], 1.2, 0.42, 3.95)
        blind_arches(c, east, 90, [u], 1.2, 0.42, 3.95)
    hall_door(c, west, -90, part)
    hall_window(c, west, -90, 4.75, part)
    eyebrow(c, north, 180, 1.0, 3.2, 0.26, 1.0, part, 0.2, 0.13, 0.1)
    here = (*east, 0)
    for u in (-0.24, 0.24):  # արևելյան զույգ պատուհանը՝ սյունիկներով, վերևում՝ կամար
        slit(c, east, 90, u, 3.3, 0.24, 1.0, part, False)
        band(c, "relief", *spot(east, 90, u), 4.18, 90, 0.3, 0.09, 0.14, 20)
    for u in (-0.48, 0, 0.48):
        shaft(c, east, 90, u, 3.25, 4.2, 0.06, "relief", 0.12)
    bar(c, "relief", -0.72, 3.02, 0.72, 3.2, here, 90, 0.14)
    for k in range(6):
        front(c, "relief", [(-0.6 + 0.24 * k - 0.11, 3.02), (-0.6 + 0.24 * k + 0.11, 3.02), (-0.6 + 0.24 * k, 2.84)], *here, 90, 0.1)
    hall_window(c, east, 90, 4.75, part, False)
    slit(c, east, 90, -2.5, 2.2, 0.2, 0.55, part, False)


def hall_window(c, at, a, z, part, hole=True):
    """Պատուհանի եռաթերթ կամարը և հյուսկեն շրջանակը։"""
    here = (*at, 0)
    if hole:
        slit(c, at, a, 0, z, 0.24, 1.15, part, False)
        frame(c, "stone_plate", box2(-0.2, z - 0.12, 0.2, z + 1.35), 0.24, here, a, 0.06)
        weave(c, "relief", [(-0.32, z - 0.3), (-0.32, z + 1.5)], 0.22, 0.14, here, a, 0.11, 0.022)
        weave(c, "relief", [(0.32, z - 0.3), (0.32, z + 1.5)], 0.22, 0.14, here, a, 0.11, 0.022)
        weave(c, "relief", [(-0.4, z + 1.47), (0.4, z + 1.47)], 0.2, 0.14, here, a, 0.11, 0.022)
    for s in (-1, 1):
        bar(c, "relief", s * 1.1 - 0.07, 4.05, s * 1.1 + 0.07, z + 0.85, here, a, 0.12)
        bar(c, "relief", s * 0.72, z + 0.75, s * 1.17, z + 0.9, here, a, 0.13)
    for w, out in ((1.3, 0.14), (1.62, 0.08)):
        band(c, "relief", *at, z + 1.25, a, w, 0.12, out, 15)
    for s in (-1, 1):
        bar(c, "relief", s * 0.72 - 0.07, z + 0.8, s * 0.72 + 0.07, z + 1.26, here, a, 0.14)


def hall_door(c, at, a, part):
    """Լուսավորչի եկեղեցու շքամուտքը՝ հյուսկեն շրջանակ, սրածայր կամար, ասեղնագործ թեմփան, երկու վարդյակ, սյունիկներ։"""
    here = (*at, 0)
    frame(c, "stone_plate", box2(-1.0, 0.2, 1.0, 3.5), 0.3, here, a, 0.08)
    weave(c, "relief", [(-1.15, 0.3), (-1.15, 3.5)], 0.26, 0.17, here, a, 0.14, 0.024)
    weave(c, "relief", [(1.15, 0.3), (1.15, 3.5)], 0.26, 0.17, here, a, 0.14, 0.024)
    weave(c, "relief", [(-1.28, 3.65), (1.28, 3.65)], 0.26, 0.17, here, a, 0.14, 0.024)
    for w, top, out in ((1.0, 3.5, 0.17), (1.32, 3.8, 0.2)):
        frame(c, "relief", box2(-w, 0.2, w, top), 0.06, here, a, out)
    frame(c, "trim", pointed(1.3, 2.72, 0, 0.2), 0.1, here, a, 0.24)
    frame(c, "stone_plate", pointed(1.5, 2.86, 0, 0.2), 0.16, here, a, 0.1)
    weave(c, "relief", arch_path(1.64, 2.15, 2.1, 12), 0.15, 0.12, here, a, 0.15, 0.018)
    c.cuts[part].append(c._slot(*at, 0.2, a, 1.16, 1.85, 0.5, False))
    c.solid["dark"].append(c._slot(*at, 0.18, a, 1.2, 1.9, 0.65, False, front=-0.4))
    front(c, "stone_plate", [(px, 2.1 + pz) for px, pz in circle(0.64, 0, 0, 20)[:11]], *here, a, 0.05)
    for r in (0.5, 0.33, 0.16):  # թեմփանի ժանյակը
        weave(c, "relief", [(-r, 2.13)] + [(px, 2.12 + pz) for px, pz in circle(r, 0, 0, 16)[8::-1]], 0.15, 0.1, here, a, 0.1, 0.016)
    bar(c, "trim", -0.66, 2.03, 0.66, 2.12, here, a, 0.13)
    for s in (-1, 1):
        shaft(c, at, a, s * 0.7, 0.2, 2.12, 0.075, "relief", 0.16)
        shaft(c, at, a, s * 0.88, 0.2, 2.12, 0.06, "relief", 0.16)
        eternity(c, "relief", 0.17, s * 0.62, 3.25, here, a, 0.07, 10)
    for z0, z1, w, out in ((3.86, 3.96, 1.45, 0.16), (3.96, 4.1, 1.6, 0.26)):
        bar(c, "trim", -w, z0, w, z1, here, a, out)


def domed(c):
    x, y, hx, hy = DOMED
    part = "mixed_drum"
    for d, z0, z1 in ((0.85, -0.5, -0.2), (0.6, -0.2, 0.08), (0.35, 0.08, 0.3), (0.15, 0.3, 0.45)):
        c.prism("base", rect(x, y, 2 * hx, 2 * hy)(d), z0 - 0.02, z1)
    crossed(c, (x, y), part, 2.5, hy, hx, 5.7, 2.1, ribs=0.75)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (x, y), part, sx, sy, 2.4, hx, 2.4, hy, 5.4, 4.3, 0.75)
            tent(c, x + sx * 1.35, y + sy * 1.35, 0.7, 5, 7.0, 0.5, part, 0.12, 2)
    round_drum(c, (x, y), 1.95, 6.6, 9.1, 3.3, part, 20, 0.35, 20, 0, size=0.95, roof="metal")
    flat = 1.95 * 0.9877
    for a, at in ((90, (x, y + flat)), (0, (x + flat, y)), (180, (x - flat, y)), (-90, (x, y - flat))):
        eyebrow(c, at, a, 0, 7.55, 0.26, 0.95, part, 0.18, 0.12, 0.11)
    west, south, east, north = (x, y - hy), (x + hx, y), (x, y + hy), (x - hx, y)
    domed_door(c, west, -90, part)
    eyebrow(c, west, -90, 0, 4.6, 0.28, 1.1, part, 0.22, 0.14)
    for a, at, place in ((0, south, 2.0), (180, north, 2.0), (90, east, 1.75)):
        here = (*at, 0)
        for u in (-place, place):
            px, py = spot(at, a, u)
            c.cuts[part].append(c._slot(px, py, 0.5, a, 0.75, 4.3, 0.45))  # նեղ ու բարձր խորշ
            c.solid["stone_plate"].append(c._slot(px, py, 0.48, a, 0.79, 4.34, 0.6, front=-0.4))
        slit(c, at, a, 0, 4.3, 0.26, 1.2, part, False)
        for w, out in ((0.24, 0.13), (0.38, 0.07)):
            frame(c, "relief", box2(-w, 4.15, w, 5.75), 0.1, here, a, out)
        for s in (-1, 1):
            eyebrow(c, at, a, s * 3.6, 3.0, 0.2, 0.55, part, 0.16, 0.11, 0.1)
        if a != 90:  # պատուհանի տակ՝ խաչաձև դասավորված քանդակ
            bar(c, "relief", -0.95, 3.72, 0.95, 3.95, here, a, 0.1)
            for s in (-1, 1):
                bar(c, "relief", s * 0.95 - 0.1, 3.3, s * 0.95 + 0.1, 3.95, here, a, 0.1)
            loop(c, "relief", circle(0.34, 0, 3.55, 16), circle(0.2, 0, 3.55, 16), here, a, 0.12)
            rosette(c, "relief", 0.18, 0, 3.55, here, a, 0.1)


def domed_door(c, at, a, part):
    """Գմբեթավոր Գրիգորի շքամուտքը՝ երեքական կիսասյուն, վրան՝ կլոր գլանաձև կամարներ և ծալքավոր հյուսվածք։"""
    here = (*at, 0)
    portal(c, at, a, 0, ((3.06, 3.68, 0.24, 0.08, "stone_plate"), (2.56, 3.43, 0.14, 0.24, "trim"), (2.26, 3.28, 0.12, 0.14, "trim"), (1.98, 3.14, 0.12, 0.2, "trim")), (1.15, 2.05), 0.3, part, leaf=False)
    weave(c, "relief", arch_path(2.82, 2.45, 0.5), 0.22, 0.2, here, a, 0.14, 0.022)
    for s in (-1, 1):
        for u, r in ((0.94, 0.09), (1.12, 0.07), (1.28, 0.1)):
            shaft(c, at, a, s * u, 0.35, 2.48, r)
        weave(c, "relief", [(s * 0.72, 0.5), (s * 0.72, 2.4)], 0.16, 0.14, here, a, 0.07, 0.018)
    front(c, "red_plate", [(px, 2.5 + pz) for px, pz in circle(0.84, 0, 0, 20)[:11]], *here, a, 0.05)
    bar(c, "relief", -0.84, 2.38, 0.84, 2.5, here, a, 0.1)
    c.solid["wood"].append(c._slot(at[0] - 0.36, at[1], 0.32, a, 0.42, 2.0, 0.5, False, front=-0.25))

# Ինչ է անում այս ֆայլը. Գոշավանքի երկու Սուրբ Գրիգոր եկեղեցիները. կանչում է goshavank.py-ը։
