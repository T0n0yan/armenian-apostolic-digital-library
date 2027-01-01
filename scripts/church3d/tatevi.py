"""Տաթևի Սուրբ Պողոս-Պետրոս եկեղեցին (895-906), զանգակատունը, Սուրբ Գրիգորը, հարավային սրահը և Գավազան սյունը։
Wikimedia Commons-ի լուսանկարներից (2027-01-01), հիմքի չափերը՝ OpenStreetMap-ից, բարձրություններն ու Գավազանի տեղը մոտավոր են (⚑)։"""
import math

from church_details import along, hood, lean, order, pitched, rib
from church_kit import Church, n, rad, rect
from folded_roof import folded
from ornaments import circle, frame, loop, box2, relief_cross, rosette
from tatevi_parts import belltower, gallery, gavazan, grigor
from tatevi_tomb import niche_tops, tomb, yard

X, WEST, EAST = 7.2, -11.0, 12.6  # եկեղեցու կես լայնությունը և երկու ծայրը
ARM, SIDE, EAVE, RISE = 4.1, 8.9, 11.3, 3.7
EXTRA = {
    "aged_drum": None, "aged_tower": None, "aged_low": None, "relief": (0.78, 0.72, 0.65), "braid": (0.86, 0.78, 0.70), "lattice": (0.70, 0.63, 0.56),
    "stone_plate": (0.62, 0.55, 0.49), "rib": (0.56, 0.49, 0.42), "wood": (0.33, 0.20, 0.12), "panel": (0.42, 0.26, 0.15),
    "lichen": (0.62, 0.53, 0.43), "base": (0.56, 0.51, 0.46), "cross": (0.20, 0.17, 0.15),
}


def body(c):
    mid, long = (WEST + EAST) / 2, EAST - WEST
    c.steps(rect(0, mid, 2 * X, long), 2, 0.25, 0.35)
    c.box("walls", 0, mid, 2 * X, long, 0, SIDE)
    c.box("walls", 0, mid, 2 * ARM, long, 5, EAVE)
    c.box("walls", 0, 0, 2 * X + 0.3, 2 * ARM, 0, EAVE)
    pitched(c, ARM, EAVE, RISE, WEST, EAST, over=0.25, out=0.16, thick=0.24, edge="trim", ribs=1.2)
    pitched(c, ARM, EAVE + 0.04, RISE, -X - 0.15, X + 0.15, "x", over=0.25, out=0.2, thick=0.24, edge="trim", ribs=1.2)
    for s in (-1, 1):
        for start, end in ((WEST, -ARM), (ARM, EAST)):
            along(c, "walls", order([(s * (ARM - 0.1), 6), (s * X, 6), (s * X, SIDE), (s * (ARM - 0.1), 10.4)]), start, end)
            lean(c, (s * (ARM - 0.1), 10.45), (s * (X + 0.3), SIDE - 0.05), *((start - 0.15, end + 0.1) if start < 0 else (start - 0.1, end + 0.15)), 0.85)
            c.box("trim", s * (X + 0.05), (start + end) / 2, 0.22, end - start, SIDE - 0.3, SIDE - 0.06)


def dome(c):
    """Գլան թմբուկը՝ գոտիներով, նեղ պատուհաններով, քառակուսի վարդյակներով, ծալքավոր վեղարով։"""
    c.box("walls", 0, 0, 7.5, 7.5, 10, 15.3)
    c.solid["roof"].append("(cone(5.45,4.7,0.6,segs=4) | rot(0,0,45) | move(0,0,15.55))")
    r, top = 3.65, 22.0
    c.drum("aged_drum", r, 32, 15.2, top)
    for z in (17.35, 19.2, 21.7):
        c.drum("trim", r + 0.09, 32, z, z + 0.16)
    for i in range(16):
        a = 22.5 * i
        at = (r * math.cos(rad(a)), r * math.sin(rad(a)), 0)
        if i % 2 == 0:
            c.window(*at[:2], 15.9, a, 0.34, 1.25, False, "aged_drum")
            hood(c, *at[:2], 16.98, a, 0.34, 0.05, 0.1, 0.07, "relief")
            loop(c, "relief", circle(0.24, 0, 18.35, 8), circle(0.15, 0, 18.35, 8), at, a, 0.07)
        else:
            frame(c, "relief", box2(-0.22, 18.1, 0.22, 18.6), 0.07, at, a, 0.07)
    folded(c, 0, 0, top, r + 0.45, 6.2, 16, drop=0.55)
    for i in range(16):
        rib(c, 22.5 * i, r + 0.42, 0, 0.97, top + 0.02, 6.2, wide=0.16)
    c.cross(0, 0, 28.1, 1.9)


def fronts(c):
    """Հյուսիսի ու հարավի բարձր ճակտոնները և արևելքի երկու սրածայր խորշերը։"""
    for s, a in ((1, 0), (-1, 180)):
        at = (s * (X + 0.15), 0, 0)
        c.window(*at[:2], 9.3, a, 0.42, 1.5, False)
        frame(c, "relief", box2(-0.4, 9.15, 0.4, 11.0), 0.13, at, a, 0.09)
        for u in (-1.9, 1.9):
            c.window(at[0], u, 6.2, a, 0.4, 1.4, False)
            hood(c, at[0], u, 7.35, a, 0.4, 0.2, 0.13, 0.1, "relief")
        relief_cross(c, "relief", 0, 11.6, 1.9, at, a, 0.09)
        for y in (-7.8, 8.2):
            c.window(s * X, y, 5.4, a, 0.42, 1.4, False)
            hood(c, s * X, y, 6.55, a, 0.42, 0.2, 0.13, 0.1, "relief")
    at = (0, EAST, 0)
    c.window(0, EAST, 4.6, 90, 0.5, 1.7, False)
    hood(c, 0, EAST, 6.0, 90, 0.5, 0.35, 0.16, 0.12, "relief")
    relief_cross(c, "relief", 0, 9.2, 2.5, at, 90, 0.1)
    for u in (-2.75, 2.75):  # խորշի գլխին՝ քանդակազարդ աղեղ և վարդյակ
        c.niche(-u, EAST, 90, 1.5, 6.2, 1.1, 0.5)
        hood(c, -u, EAST, 6.1, 90, 1.5, 0.7, 0.28, 0.14, "lattice")
        rosette(c, "relief", 0.5, u, 7.9, at, 90, 0.1)


def tatevi():
    c = Church((0.73, 0.66, 0.59), (0.66, 0.59, 0.52), roof=(0.58, 0.51, 0.44), masonry="aged")
    for part in EXTRA:
        if part not in c.solid:
            c.solid[part], c.cuts[part] = [], []
    c.colors.update({key: color or c.colors["walls"] for key, color in EXTRA.items()})
    body(c)
    dome(c)
    fronts(c)
    belltower(c, WEST)
    gallery(c, X)
    grigor(c, X)
    gavazan(c, 15.5, -7.5)
    tomb(c, X)
    niche_tops(c, EAST)
    yard(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Տաթևի վանքի գլխավոր եկեղեցու մոդելը. կանչում է churches.py-ը։
