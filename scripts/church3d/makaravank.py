"""Մակարավանքը՝ գլխավոր եկեղեցին (1205), գավիթը և հին եկեղեցին (10-րդ դար)՝ Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Հիմքերը OpenStreetMap-ից են (ամբողջը՝ 26 × 27 մ), կլոր մատուռի տեղը և բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from church_details import front, order
from church_kit import Church, rect
from haghpat_grigor import ogive
from makaravank_chapel import chapel
from carved import panel, writing
from ornaments import bar, box2, circle, frame
from vank import arcade, corner, crossed, gabled_hall, recess, register, round_drum, slit, spot
from weave import arch_path, eyebrow, shaft, tent, weave

CX, CY, X, Y, ARM = 8.45, -1.8, 5.95, 8.0, 3.5  # գլխավոր եկեղեցին
GX, GY, GHX, GHY = -4.7, -4.7, 7.2, 8.9  # գավիթը
OX, OY = -2.55, 9.0  # հին եկեղեցին
EXTRA = {
    "patch_gavit": (0.71, 0.63, 0.60), "patch_round": (0.71, 0.63, 0.59), "patch_old": (0.70, 0.60, 0.54), "patch_chapel": (0.72, 0.63, 0.59), "trim_ring": (0.60, 0.53, 0.51), "rib": (0.56, 0.49, 0.45), "roof_red": (0.66, 0.53, 0.46),
    "relief": (0.70, 0.64, 0.62), "braid": (0.72, 0.64, 0.61), "stone_plate": (0.66, 0.61, 0.60), "pale": (0.82, 0.77, 0.70), "green_stone": (0.58, 0.68, 0.64), "red_stone": (0.70, 0.52, 0.47), "wood": (0.58, 0.40, 0.26), "cross": (0.20, 0.17, 0.15), "base": (0.55, 0.50, 0.47),
}


def church(c):
    at = (CX, CY)
    c.steps(rect(CX, CY, 2 * X, 2 * Y), 2, 0.2, 0.35)
    crossed(c, at, "walls", ARM, Y, X, 9.0, 3.4, half_x=3.4, ribs=0.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, "walls", sx, sy, ARM - 0.1, X, 3.3, Y, 8.5, 7.2, 0.8)
            tent(c, CX + sx * 2.7, CY + sy * 2.7, 1.05, 9, 12.1, 0.8)
    c.box("walls", CX, CY, 6.2, 6.2, 9, 12.4)
    r, top = 3.45, 17.2
    round_drum(c, at, r, 12, top, 4.8, "patch_round", every=0, ribs=30, size=1.5)
    c.drum("trim", r + 0.14, 24, 12.35, 12.65, *at)
    arcade(c, at, r, 12.7, 16.2, 16, "relief", 24, 0.07)
    for a in (0, 90, 180, -90):
        px, py = CX + r * 0.9914 * math.cos(math.radians(a + 11.25)), CY + r * 0.9914 * math.sin(math.radians(a + 11.25))
        slit(c, (px, py), a + 11.25, 0, 13.6, 0.32, 1.5, "patch_round", False)
    west = (CX, CY - Y)
    carved_window(c, west, -90, 0, 7.2, "walls")
    for u in (-4.2, 4.2):
        eyebrow(c, west, -90, u, 4.6, 0.24, 0.9, foot=0.26, thick=0.14)
    church_gate(c, west, -90)
    for face, a in (((CX + X, CY), 0), ((CX - X, CY), 180), ((CX, CY + Y), 90)):
        carved_window(c, face, a, 0, 6.6, "walls")
        for u in (-5.6, 5.6) if a != 90 else (-4.4, 4.4):
            eyebrow(c, face, a, u, 3.9, 0.24, 1.0, foot=0.26, thick=0.14)
    south = (CX + X, CY, 0)
    shell(c, south, 0, 0, 9.35)
    dove(c, south, 0)


def carved_window(c, at, a, u, z, part):
    """Պատուհան կրկնակի քանդակազարդ շրջանակում։"""
    here = (*spot(at, a, u), 0)
    slit(c, at, a, u, z, 0.36, 1.5, part, False)
    frame(c, "trim", box2(-0.3, z - 0.12, 0.3, z + 1.62), 0.1, here, a, 0.06)
    frame(c, "trim", box2(-0.72, z - 0.45, 0.72, z + 1.98), 0.12, here, a, 0.15)
    for s in (-1, 1):
        weave(c, "relief", [(s * 0.44, z - 0.3), (s * 0.44, z + 1.8)], 0.22, 0.2, here, a, 0.1, 0.022)
    for k in (z - 0.24, z + 1.76):
        weave(c, "relief", [(-0.5, k), (0.5, k)], 0.18, 0.2, here, a, 0.1, 0.02)


def shell(c, at, a, u, z):
    """Խեցաձև զարդը պատուհանի վերևում։"""
    for i in range(7):
        t = [math.radians(90 + (i - 3) * 24 + k) for k in (-10, 10)]
        front(c, "relief", order([(u + 0.1 * math.cos(t[0]), z), (u + 0.62 * math.cos(t[0]), z + 0.42 * math.sin(t[0])), (u + 0.62 * math.cos(t[1]), z + 0.42 * math.sin(t[1])), (u + 0.1 * math.cos(t[1]), z)]), *at, a, 0.13)


def dove(c, at, a):
    """Պատուհանի տակի աղավնին՝ սափորի կողքին։"""
    front(c, "relief", order([(0.1, 5.95), (0.22, 5.9), (0.16, 5.75), (0.02, 5.45), (-0.15, 5.2), (-0.62, 5.0), (-0.66, 5.2), (-0.2, 5.55), (-0.02, 5.85)]), *at, a, 0.2)
    front(c, "relief", [(0.22, 4.95), (0.5, 4.95), (0.42, 5.1), (0.42, 5.4), (0.5, 5.55), (0.22, 5.55), (0.3, 5.4), (0.3, 5.1)], *at, a, 0.18)


def church_gate(c, at, a):
    """Եկեղեցու շքամուտքը՝ ուղղանկյուն շրջանակ, վերևում՝ կանաչավուն վեցանկյուն քարեր, հյուսկեն եզրերով դուռ։"""
    here = (*at, 0)
    for half, top, wide, out in ((1.75, 5.0, 0.24, 0.32), (1.5, 4.76, 0.22, 0.2)):
        frame(c, "trim", box2(-half, 0.15, half, top), wide, here, a, out)
    bar(c, "trim", -1.9, 4.96, 1.9, 5.16, here, a, 0.44)
    weave(c, "relief", [(-1.25, 4.45), (1.25, 4.45)], 0.18, 0.16, here, a, 0.1, 0.02)
    for row, count in ((4.1, 5), (3.82, 4)):
        for i in range(count):
            x = (i - (count - 1) / 2) * 0.5 * (1 if count == 5 else 1.35)
            if count == 5 or abs(x) > 0.8:
                front(c, "green_stone", circle(0.2, x, row, 6, 30), *here, a, 0.09)
    lunette(c, here, a, 2.0, 2.65, "green_stone")
    doorway(c, at, a, "walls", 1.2)
    for s in (-1, 1):
        shaft(c, at, a, s * 1.0, 0.15, 2.68, 0.1)
    c.box("base", at[0], at[1] - 0.5, 4.2, 1.0, -0.2, 0.14)


def lunette(c, here, a, w, z, stone):
    """Դռան կամարը՝ հյուսկեն գոտիով, մեջը՝ արձանագրություն։"""
    front(c, stone, [(w / 2 * math.cos(math.radians(k)), z + w / 2 * math.sin(math.radians(k))) for k in range(0, 181, 15)], *here, a, 0.05)
    writing(c, "relief", -0.28 * w, 0.28 * w, z + 0.34 * w, 3, here, a, 0.07, 0.1)
    weave(c, "relief", arch_path(w + 0.02, z, z - 0.02, 12), 0.17, 0.16, here, a, 0.14, 0.02)
    ogive(c, "trim", w + 0.26, w / 2 + 0.22, z, 0.2, here, a, 0.24, 0.12)
    weave(c, "relief", [(-w / 2, z + 0.02), (w / 2, z + 0.02)], 0.18, 0.15, here, a, 0.13, 0.02)


def doorway(c, at, a, part, w, h=2.45):
    """Դռան բացվածքը՝ փայտե շրջանակով և հյուսկեն քարե եզրերով։"""
    here = (*at, 0)
    c.cuts[part].append(c._slot(*at, 0.15, a, w, h - 0.15, 0.6, False))
    c.solid["dark"].append(c._slot(*at, 0.13, a, w + 0.04, h - 0.11, 0.75, False, front=-0.5))
    frame(c, "wood", box2(-w / 2 + 0.1, 0.15, w / 2 - 0.1, h - 0.02), 0.1, (at[0] - 0.3 * math.cos(math.radians(a)), at[1] - 0.3 * math.sin(math.radians(a)), 0), a, 0.06)
    for s in (-1, 1):
        weave(c, "relief", [(s * (w / 2 + 0.13), 0.2), (s * (w / 2 + 0.13), h)], 0.2, 0.17, here, a, 0.1, 0.022)


def gavit(c):
    """Գավիթը՝ լայն ճակտոնով, խաչվող տանիքներով, ութանիստ երդիկով։"""
    wall = "patch_gavit"
    c.prism("base", rect(GX, GY, 2 * GHX, 2 * GHY)(0.3), -0.4, 0.05)
    gabled_hall(c, GX, GY, GHX, GHY, 5.9, 3.4, wall, ribs=0.85)
    c.drum(wall, 3.0, 8, 6.5, 9.7, GX, GY)
    c.drum("trim", 3.14, 8, 9.5, 9.76, GX, GY)
    c.cone("roof", 3.35, 8, 9.72, 1.3, GX, GY, top=0.9)
    c.drum("dark", 0.6, 8, 10.98, 11.05, GX, GY)
    at, a = (GX, GY - GHY), -90
    here = (*at, 0)
    carved_window(c, at, a, 0, 6.1, wall)
    for u in (-4.3, 4.3):
        eyebrow(c, at, a, u, 4.0, 0.26, 1.2, wall, 0.4, 0.2, 0.18)
    # շքամուտքը՝ աստիճանաձև բարձրացող շրջանակով
    half, low, top = 1.55, 4.2, 5.15
    edge = [(half, 0.15), (half, low), (1.0, low), (1.0, top), (-1.0, top), (-1.0, low), (-half, low), (-half, 0.15)]
    inner = [(half - 0.24, 0.15), (half - 0.24, low - 0.24), (0.76, low - 0.24), (0.76, top - 0.24), (-0.76, top - 0.24), (-0.76, low - 0.24), (-half + 0.24, low - 0.24), (-half + 0.24, 0.15)]
    front(c, "trim", edge + inner[::-1], *here, a, 0.28)
    bar(c, "trim", -1.15, top - 0.04, 1.15, top + 0.16, here, a, 0.38)
    weave(c, "relief", [(-0.95, top - 0.14), (0.95, top - 0.14)], 0.14, 0.15, here, a, 0.34, 0.018)
    for s in (-1, 1):
        weave(c, "relief", [(s * (half + 0.12), 0.3), (s * (half + 0.12), low)], 0.2, 0.2, here, a, 0.1, 0.022)
        beast(c, here, a, s)
        for x in (0.86, 1.06):
            shaft(c, at, a, s * x, 0.15, 2.68, 0.09)
    lunette(c, here, a, 1.9, 2.65, "stone_plate")
    doorway(c, at, a, wall, 1.25)
    for u, w, h, stone in ((-6.3, 0.7, 1.5, "stone_plate"), (-5.3, 0.6, 1.0, "pale"), (-4.5, 0.55, 1.2, "stone_plate"), (-2.3, 0.75, 1.7, "stone_plate"), (2.3, 0.65, 1.25, "pale"), (3.15, 0.55, 1.0, "stone_plate"), (3.95, 0.6, 1.3, "pale"), (5.0, 0.7, 1.75, "stone_plate"), (6.1, 0.75, 1.7, "pale")):
        front(c, stone, box2(u - w / 2, 0, u + w / 2, h), *here, a, 0.3)  # պատի տակ շարված խաչքարերը
        panel(c, u, 0.04, w * 0.9, h * 0.94, (at[0], at[1] - 0.27, 0), a, stone, "braid")
    north = (GX - GHX, GY)
    for u in (-5.2, 0, 5.2):
        eyebrow(c, north, 180, u, 3.9, 0.28, 1.2, wall, 0.3, 0.16, 0.14)


def beast(c, here, a, s):
    """Պատուհանի երկու կողմի կենդանու քանդակը՝ ընդհանուր ուրվագծով։"""
    body = [(0, 0), (0.1, 0), (0.14, 0.2), (0.4, 0.22), (0.44, 0), (0.54, 0), (0.58, 0.3), (0.56, 0.44), (0.16, 0.46), (0.02, 0.62), (-0.14, 0.52), (-0.12, 0.38), (0, 0.32)]
    front(c, "relief", order([(s * (0.98 + x), 5.45 + z) for x, z in body]), *here, a, 0.2)


def old_church(c):
    """Հին եկեղեցին գավթի հետևում՝ ցածր, կլոր թմբուկով, կարմիր քարով։"""
    wall, at = "patch_old", (OX, OY)
    c.steps(rect(OX, OY, 9.1, 8.6), 1, 0.25, 0.3)
    crossed(c, at, wall, 2.6, 4.3, 4.55, 6.9, 2.4, half_x=2.3, ribs=0.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, wall, sx, sy, 2.5, 4.55, 2.2, 4.3, 5.9, 5.0, 0.7)
    c.box(wall, *at, 4.7, 4.7, 7, 9.3)
    round_drum(c, at, 2.3, 9.0, 12.0, 3.0, "patch_round", 20, 0.3, 20, every=90, window=(0.28, 1.0), size=1.2, roof="roof_red")
    for face, a in (((OX, OY + 4.3), 90), ((OX - 4.55, OY), 180)):
        eyebrow(c, face, a, 0, 5.9, 0.3, 1.1, wall, 0.22, 0.14, 0.12)
        recess(c, face, a, 0, 2.6, 0.35, 1.2, 0.3, wall, "dark")


def makaravank():
    c = Church((0.70, 0.60, 0.56), (0.58, 0.51, 0.49), roof=(0.60, 0.53, 0.49), masonry="patch", nudge=0.0006)
    register(c, EXTRA)
    church(c)
    gavit(c)
    old_church(c)
    chapel(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Մակարավանքի մոդելը. կանչում է churches.py-ը։
