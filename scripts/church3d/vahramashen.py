"""Ամբերդի Վահրամաշեն եկեղեցին (1026)՝ Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Հիմքը OpenStreetMap-ից է (12.2 × 16 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from carved import writing
from church_details import band, front
from church_kit import Church, n, rad, rect
from folded_roof import khachkar, umbrella
from ornaments import bar, box2, frame, relief_cross
from vank import ball, corner, crossed, register, slit, spot
from weave import eyebrow, shaft, teeth, tent, weave

X, Y, ARM, SIDE, EAVE, LOW = 6.1, 8.0, 3.3, 3.1, 8.0, 6.2
R, SIDES, VALLEY, PEAK, APEX = 3.85, 12, 14.3, 15.6, 19.0
EXTRA = {
    "patch_drum": (0.70, 0.65, 0.60), "trim_ring": (0.62, 0.57, 0.52), "rib": (0.62, 0.59, 0.56), "relief": (0.72, 0.65, 0.58), "red_stone": (0.67, 0.52, 0.46), "stone_plate": (0.60, 0.55, 0.52),
    "braid": (0.68, 0.64, 0.61), "panel": (0.45, 0.33, 0.24), "cross": (0.20, 0.18, 0.17), "base": (0.58, 0.55, 0.52),
}


def dome(c):
    """Տասներկու նիստով թմբուկը՝ անկյուններին երեքական սյունիկներ, հովանոցաձև վեղար՝ ակոսավոր սալերով։"""
    c.box("walls", 0, 0, 6.6, 6.6, EAVE, 9.9)
    for r, z0, z1, part in ((R + 0.02, 8.5, 9.95, "patch_drum"), (R + 0.24, 9.9, 10.1, "trim"), (R + 0.14, 10.08, 10.26, "trim")):
        c.drum(part, r, 24, z0, z1)
    c.drum("patch_drum", R, SIDES, 10, VALLEY)
    umbrella(c, (0, 0), R, SIDES, VALLEY, PEAK, APEX, "patch_drum", trim="trim")
    flat, half = R * math.cos(math.pi / SIDES), R * math.sin(math.pi / SIDES)
    for i in range(SIDES):
        a = 30 * i
        here = (flat * math.cos(rad(a)), flat * math.sin(rad(a)))
        teeth(c, "relief", [(-half * 0.9, VALLEY - 0.3), (0, PEAK - 0.42), (half * 0.9, VALLEY - 0.3)], 0.13, 0.19, (*here, 0), a, 0.24, 1)
        for k in (-2.3, 0, 2.3):  # անկյան սյունիկները՝ հանգույցով և խոյակով
            c.solid["relief"].append(f"(cyl({n(0.1)},{n(VALLEY - 10.3)},segs=8,z0=10.25) | move({n(R + 0.03)},0,0) | rot(0,0,{n(a + 15 + k)}))")
        for z0, z1, r in ((10.25, 10.5, 0.27), (13.05, 13.2, 0.25), (VALLEY - 0.45, VALLEY - 0.2, 0.28)):
            c.solid["trim_ring"].append(f"(cyl({n(r)},{n(z1 - z0)},segs=10,z0={n(z0)}) | move({n(R - 0.02)},0,0) | rot(0,0,{n(a + 15)}))")
        if i % 3 == 0:
            slit(c, here, a, 0, 10.7, 0.36, 1.15, "patch_drum", False)
        grooves(c, a)
    ball(c, 0, 0, APEX + 0.12, 0.27)
    c.cross(0, 0, APEX + 0.3, 1.6)


def grooves(c, a):
    """Վեղարի ծալքի երկու կողմի փորված ակոսները՝ որպես բարակ ելուստներ։"""
    rim, low, flat = (R + 0.1), VALLEY + 0.2, R * math.cos(math.pi / SIDES) + 0.1
    on = lambda k, t, z: (k * math.cos(rad(t)), k * math.sin(rad(t)), z)
    top = (0, 0, APEX)
    for s in (-1, 1):
        edge, fold = on(rim, a + s * 15, low), on(flat, a, PEAK + 0.24)
        for t in (0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7):
            p, q = ([base[k] + (top[k] - base[k]) * (t + d) for k in range(3)] for base, d in ((fold, 0.0), (edge, 0.02)))
            points = [f"({n(v[0])},{n(v[1])},{n(v[2] + up)})" for m in (0.18, 0.9) for v in [[p[k] + (q[k] - p[k]) * m for k in range(3)]] for up in (-0.1, 0.05)]
            wide = [f"({n(v[0] + (top[0] - v[0]) * 0.028)},{n(v[1] + (top[1] - v[1]) * 0.028)},{n(v[2] + (top[2] - v[2]) * 0.028 + up)})" for m in (0.18, 0.9) for v in [[p[k] + (q[k] - p[k]) * m for k in range(3)]] for up in (-0.1, 0.05)]
            c.solid["rib"].append(f"hull([{','.join(points + wide)}])")


def west(c):
    """Արևմտյան շքամուտքը՝ խոր կամարակապ խորշ, կողքերին՝ երեքական սյուներ կարմիր խոյակներով։"""
    at, a = (0, -Y), -90
    here = (*at, 0)
    c.cuts["walls"].append(c._slot(*at, 0.55, a, 2.5, 4.75, 0.5))
    inner = (0, -Y + 0.5, 0)
    bar(c, "stone_plate", -1.15, 2.75, 1.15, 3.5, inner, a, 0.12)
    writing(c, "relief", -0.95, 0.95, 2.88, 3, inner, a, 0.15, 0.16)
    for half, top, out in ((1.1, 2.9, 0.16), (0.9, 2.74, 0.1), (0.74, 2.6, 0.05)):
        frame(c, "trim", box2(-half, 0.55, half, top), 0.17, inner, a, out)
    c.cuts["walls"].append(c._slot(0, -Y + 0.5, 0.55, a, 1.1, 1.95, 0.45, False))
    c.solid["dark"].append(c._slot(0, -Y + 0.5, 0.53, a, 1.14, 1.99, 0.6, False, front=-0.35))
    for w, thick, out in ((2.56, 0.26, 0.14), (3.1, 0.34, 0.24)):
        band(c, "trim", *at, 4.05, a, w, thick, out, 17)
    for s in (-1, 1):
        bar(c, "base", s * 1.66 - 0.5, 0.0, s * 1.66 + 0.5, 0.95, here, a, 0.5)
        for k in (-0.24, 0, 0.24):
            shaft(c, at, a, s * 1.66 + k, 0.95, 3.5, 0.15, cap=0.18)
        bar(c, "red_stone", s * 1.66 - 0.46, 3.5, s * 1.66 + 0.46, 3.74, here, a, 0.36)
        bar(c, "red_stone", s * 1.66 - 0.54, 3.72, s * 1.66 + 0.54, 4.02, here, a, 0.44)
        weave(c, "relief", [(s * 1.66 - 0.44, 3.86), (s * 1.66 + 0.44, 3.86)], 0.18, 0.2, here, a, 0.47, 0.022)
    c.box("base", 0, -Y - 0.5, 4.6, 1.0, -0.2, 0.5)
    c.box("base", 0, -Y - 1.1, 3.0, 0.6, -0.2, 0.2)
    slit(c, at, a, 0, 6.5, 0.3, 0.7, "walls", False)
    bar(c, "trim", -0.3, 7.0, 0.3, 7.14, here, a, 0.05)
    khachkar(c, 2.6, -Y - 0.6, 0.35, 0.75, 1.0, a)
    khachkar(c, -1.9, -Y - 1.2, -0.1, 0.6, 1.2, a, "red_stone", "red_stone", "relief")


def vahramashen():
    c = Church((0.64, 0.62, 0.60), (0.60, 0.56, 0.52), roof=(0.68, 0.65, 0.61), masonry="patch", nudge=0.0006)
    register(c, EXTRA)
    c.steps(rect(0, 0, 2 * X, 2 * Y), 3, 0.24, 0.32)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, 2.0, half_x=SIDE, ribs=0.6)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, SIDE - 0.1, Y, EAVE - 0.5, LOW, 0.6)
            tent(c, sx * 2.9, sy * 2.9, 1.05, EAVE, 10.5, 0.7)
    dome(c)
    west(c)
    for face, a in (((X, 0), 0), ((-X, 0), 180), ((0, Y), 90)):
        eyebrow(c, face, a, 0, 4.4, 0.3, 1.7, "walls", 0.34, 0.2, 0.16)
        relief_cross(c, "relief", 0, 7.3, 0.9, (*face, 0), a, 0.09)
        for u in (-5.3, 5.3) if a != 90 else (-4.6, 4.6):
            slit(c, face, a, u, 3.6, 0.2, 0.8, "walls", False)
    south = spot((X, 0), 0, -1.2)
    c.door(*south, 0, 0.95, 2.1, 0.12, "walls")
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Ամբերդի Վահրամաշեն եկեղեցու մոդելը. կանչում է churches.py-ը։
