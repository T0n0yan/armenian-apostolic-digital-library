"""Ախթալայի վանքի Սուրբ Աստվածածին եկեղեցին (13-րդ դար)՝ Wikimedia Commons-ի լուսանկարներից և չափագրությունից (2027-01-03)։
Հիմքը OpenStreetMap-ից է (22.2 × 36.6 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։ Գմբեթը չի պահպանվել, վրան ցածր ծածկ է։"""
import math

from akhtala_west import annex, chapel, porch
from church_details import band, front
from church_kit import Church, rad, rect
from ornaments import bar, circle, frame, box2, loop
from vank import ball, corner, crossed, register, slit, spot
from weave import arch_path, shaft, weave

CX, CY, X, Y, NAVE, ARM = 1.8, 3.8, 9.3, 14.5, 5.3, 5.0
EAVE, RISE, HIGH, LOW = 12.4, 4.0, 11.2, 8.5
EXTRA = {
    "mixed_porch": (0.74, 0.70, 0.63), "mixed_chapel": (0.72, 0.69, 0.64), "trim_ring": (0.62, 0.58, 0.53), "rib": (0.60, 0.53, 0.47), "roof_red": (0.66, 0.50, 0.45), "roof_metal": (0.68, 0.52, 0.48), "relief": (0.70, 0.66, 0.60),
    "braid": (0.68, 0.64, 0.60), "stone_plate": (0.66, 0.63, 0.58), "panel": (0.74, 0.50, 0.33), "wood": (0.66, 0.40, 0.27), "cross": (0.20, 0.18, 0.17), "base": (0.55, 0.52, 0.48),
}


def facade(c, at, a, windows=True):
    """Ճակատի վերևի քանդակը՝ մեծ խաչ, որի ոտքն իջնում է երկու պատուհանների արանքով։"""
    here = (*at, 0)
    for wide, out in ((0.34, 0.1), (0.2, 0.17), (0.07, 0.25)):
        k = 0.34 - wide
        bar(c, "trim", -wide, 7.1 + k, wide, 14.5 - k, here, a, out)
        bar(c, "trim", -2.1 + k, 12.0 + k, 2.1 - k, 12.68 - k, here, a, out + 0.01)
    bar(c, "trim", -0.62, 6.94, 0.62, 7.2, here, a, 0.2)
    front(c, "trim", circle(0.2, 0, 6.75, 10), *here, a, 0.18)
    for u in (-1.5, 1.5):
        rich(c, at, a, u, 7.7, 0.5, 2.1, "walls")
    bar(c, "relief", -0.22, 15.2, 0.22, 15.6, here, a, 0.12)


def rich(c, at, a, u, z, w, h, part):
    """Կամարակապ պատուհան՝ հյուսկեն եզրով, զույգ սյունիկով և կրկնակի կամարով։"""
    here = (*spot(at, a, u), 0)
    c.window(here[0], here[1], z, a, w, h, False, part)
    spring = z + h - w / 2
    weave(c, "relief", arch_path(w + 0.3, spring, z - 0.05, 15), 0.2, 0.18, here, a, 0.08, 0.022)
    for s in (-1, 1):
        for k in (0.44, 0.6):
            shaft(c, at, a, u + s * (w / 2 + k), z - 0.2, spring, 0.065, cap=0.18)
    for wide, thick, out in ((w + 0.66, 0.1, 0.13), (w + 0.95, 0.17, 0.2)):
        band(c, "trim", here[0], here[1], spring, a, wide, thick, out, 15)
    bar(c, "trim", -w / 2 - 0.72, z - 0.36, w / 2 + 0.72, z - 0.18, here, a, 0.18)


def stub(c):
    """Գմբեթի ցածր մնացորդը՝ քառակուսի հիմք կտրված անկյուններով, անկյուններին՝ վարդյակներ, վերևում՝ թիթեղյա ծածկ։"""
    cut = lambda k, d: [(CX + x, CY + y) for x, y in ((k - d, -k), (k, -k + d), (k, k - d), (k - d, k), (-k + d, k), (-k, k - d), (-k, -k + d), (-k + d, -k))]
    c.prism("walls", cut(4.5, 1.3), 11, 16.6)
    for k, z0, z1 in ((4.66, 16.3, 16.5), (4.82, 16.48, 16.74)):
        c.prism("trim", cut(k, 1.35), z0, z1)
    for a in (45, 135, 225, 315):
        d = 4.5 * math.sqrt(2) - 1.3 / math.sqrt(2)
        here = (CX + d * math.cos(rad(a)), CY + d * math.sin(rad(a)), 0)
        loop(c, "relief", circle(0.55, 0, 15.5, 14), circle(0.4, 0, 15.5, 14), here, a, 0.14)
        front(c, "relief", circle(0.2, 0, 15.5, 10), *here, a, 0.16)
    c.drum("walls", 4.3, 16, 16.6, 17.2, CX, CY)
    c.cone("roof_metal", 4.75, 16, 17.15, 1.5, CX, CY, top=0.12)
    for i in range(16):
        c.solid["roof_red"].append(f"(box(4.5,0.07,0.09) | rot(0,17.95,0) | move(2.4,0,17.93) | rot(0,0,{22.5 * i}) | move({CX},{CY},0))")
    ball(c, CX, CY, 18.75, 0.16)
    c.cross(CX, CY, 18.85, 1.3)


def side_doors(c):
    """Կողքի դռները՝ հարավինը լայն կամարով, հյուսիսայինը՝ ուղղանկյուն շրջանակով։"""
    for a, x, w, high in ((0, CX + X, 2.5, 4.6), (180, CX - X, 2.0, 4.2)):
        at = (x, -3.6)
        here = (*at, 0)
        c.door(*at, a, 1.3, 2.45, 0.1, "walls")
        front(c, "stone_plate", [(0.9 * math.cos(rad(k)), 2.66 + 0.9 * math.sin(rad(k))) for k in range(0, 181, 15)], *here, a, 0.07)
        spring = high - w / 2
        weave(c, "relief", arch_path(w - 0.25, spring, 0.2, 15), 0.22, 0.2, here, a, 0.1, 0.024)
        for s in (-1, 1):
            for k in (0.06, 0.26):
                shaft(c, at, a, s * (w / 2 + k), 0.1, spring, 0.1, cap=0.22)
        for wide, thick, out in ((w - 0.02, 0.16, 0.18), (w + 0.36, 0.18, 0.28)):
            band(c, "trim", *at, spring, a, wide, thick, out, 15)
        if a == 180:
            frame(c, "trim", box2(-1.75, 0.1, 1.75, 4.75), 0.16, here, a, 0.2)
        bar(c, "trim", -0.85, 2.5, 0.85, 2.66, here, a, 0.16)
        c.box("base", x + math.copysign(0.45, 1 if a == 0 else -1), -3.6, 1.1, 2.6, -0.3, 0.08)


def akhtala():
    c = Church((0.71, 0.67, 0.61), (0.61, 0.57, 0.52), roof=(0.68, 0.58, 0.51), masonry="mixed", nudge=0.0005)
    register(c, EXTRA)
    c.steps(rect(CX, CY, 2 * X, 2 * Y), 2, 0.22, 0.3)
    at = (CX, CY)
    crossed(c, at, "walls", NAVE, Y, X, EAVE, RISE, half_x=ARM, ribs=0.72)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, "walls", sx, sy, NAVE - 0.1, X, ARM - 0.1, Y, HIGH, LOW, 0.72)
    stub(c)
    facade(c, (CX, CY - Y), -90)
    facade(c, (CX, CY + Y), 90)
    facade(c, (CX + X, CY), 0)
    facade(c, (CX - X, CY), 180)
    for face, a, places in (((CX + X, CY), 0, (-11.5, 11.5)), ((CX - X, CY), 180, (-11.5, 9.0)), ((CX, CY + Y), 90, (-7.2, 7.2))):
        for u in places:
            slit(c, face, a, u, 5.2, 0.3, 1.5)
            loop(c, "relief", circle(0.3, u, 7.5, 12), circle(0.18, u, 7.5, 12), (*face, 0), a, 0.09)
    for s in (-1, 1):  # արևելքի կողքի պատուհանները
        rich(c, (CX, CY + Y), 90, s * 3.9, 2.6, 0.45, 1.8, "walls")
    rich(c, (CX, CY + Y), 90, 0, 2.6, 0.6, 2.3, "walls")
    side_doors(c)
    porch(c)
    chapel(c)
    annex(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Ախթալայի եկեղեցու մոդելը. կանչում է churches.py-ը, `rich` պատուհանը՝ նաև kobayr.py-ը։
