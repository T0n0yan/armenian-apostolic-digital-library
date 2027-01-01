"""Գեղարդի վանքի Կաթողիկեն (1215) և գավիթը ժայռի տակ՝ Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Հիմքերը OpenStreetMap-ից են (եկեղեցին 10.6 × 15.1 մ, գավիթը 14.8 × 14.6 մ), բարձրություններն ու ժայռի ձևը մոտավոր են (⚑)։"""
import math

from church_details import along, band, front, hood, lean, order, pitched, rib
from church_kit import Church, n, rad, rect
from folded_roof import folded
from geghard_rock import belfry, rock
from geghard_south import south
from geghard_yard import yard
from ornaments import bar, box2, circle, frame, loop, relief_cross, rosette

X, Y, ARM, TALL = 7.5, 5.3, 3.6, 4.2  # կես չափերը, հարավային և արևելյան թևերի կես լայնությունը
EXTRA = {
    "aged_drum": None, "aged_gavit": None, "relief": (0.66, 0.60, 0.54), "braid": (0.72, 0.62, 0.55), "lattice": (0.58, 0.51, 0.46),
    "stone_plate": (0.44, 0.40, 0.37), "red_plate": (0.60, 0.45, 0.39), "rib": (0.46, 0.43, 0.40), "wood": (0.33, 0.20, 0.12), "panel": (0.42, 0.26, 0.15),
    "bell": (0.34, 0.27, 0.15), "rock": (0.60, 0.55, 0.48), "mixed_cap": (0.58, 0.44, 0.38), "cross": (0.20, 0.17, 0.15), "base": (0.46, 0.43, 0.40),
}


def body(c):
    c.steps(rect(0, 0, 2 * X, 2 * Y), 2, 0.25, 0.3)
    c.box("walls", 0, 0, 2 * X, 2 * Y, 0, 7.6)
    c.box("walls", 0, 0, 2 * X + 0.24, 2 * ARM, 0, 9.2)
    c.box("walls", 0, 0, 2 * TALL, 2 * Y + 0.24, 0, 9.2)
    pitched(c, TALL, 9.2, 3.9, -Y - 0.12, Y + 0.12, over=0.25, out=0.2, thick=0.28, edge="trim", ribs=0.95)
    pitched(c, ARM, 9.24, 3.5, -X - 0.12, X + 0.12, "x", over=0.25, out=0.2, thick=0.28, edge="trim", ribs=0.95)
    for s in (-1, 1):
        for start, end in ((-Y, -ARM + 0.05), (ARM - 0.05, Y)):
            along(c, "walls", order([(s * (TALL - 0.1), 5), (s * X, 5), (s * X, 7.5), (s * (TALL - 0.1), 9.0)]), start, end)
            lean(c, (s * (TALL - 0.1), 9.1), (s * (X + 0.28), 7.5), *((start - 0.14, end) if start < 0 else (start, end + 0.14)), 0.8)


def dome(c):
    """Գլան թմբուկը՝ շուրջը կամարազարդ գոտի զույգ սյուներով, բարձր ծալքավոր վեղարով։"""
    c.box("walls", 0, 0, 7.0, 7.0, 8, 12.3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            c.solid["roof"].append(f"(cone(1.5,0.06,1.5,segs=4) | rot(0,0,45) | move({n(sx * 2.45)},{n(sy * 2.45)},13.0))")
    r, top = 3.4, 18.3
    c.drum("aged_drum", r, 36, 12.2, top)
    for z, out in ((13.55, 0.14), (13.85, 0.08), (17.75, 0.1), (18.12, 0.2)):
        c.drum("trim", r + out, 36, z, z + 0.18)
    for i in range(12):  # տասներկու կամար, մեջընդմեջ՝ պատուհան կամ վարդյակ
        a = 30 * i
        at = (r * math.cos(rad(a)), r * math.sin(rad(a)), 0)
        band(c, "relief", *at[:2], 16.55, a, 1.2, 0.17, 0.12, 15)
        for u in (-0.69, 0.69):
            bar(c, "relief", u - 0.09, 14.0, u + 0.09, 16.58, at, a, 0.15)
        bar(c, "relief", -0.86, 16.45, -0.55, 16.62, at, a, 0.19)
        if i % 3 == 0:
            c.window(*at[:2], 14.5, a, 0.36, 1.8, False, "aged_drum")
        else:
            rosette(c, "relief", 0.27, 0, 16.5, at, a, 0.09)
            frame(c, "relief", box2(-0.25, 14.4, 0.25, 16.0), 0.07, at, a, 0.07)
    folded(c, 0, 0, top + 0.28, r + 0.5, 6.6, 20, drop=0.18)
    for i in range(20):
        rib(c, 18 * i, r + 0.46, 0, 0.97, top + 0.3, 6.6, wide=0.13)
    c.cross(0, 0, top + 6.8, 1.7)


def east(c):
    """Արևելյան պատը՝ երկու խոր եռանկյուն խորշով, պատուհանով և արևի ժամացույցով։"""
    at, a = (0, Y + 0.12, 0), 90
    c.window(0, at[1], 6.5, a, 0.62, 1.5, False)
    for k, out in ((0.12, 0.1), (0.3, 0.06)):
        frame(c, "relief", box2(-0.31 - k, 6.5 - k, 0.31 + k, 8.0 + k), 0.13, at, a, out)
    hood(c, 0, at[1], 8.5, a, 1.2, 0.25, 0.18, 0.15, "relief")
    loop(c, "relief", circle(0.45, 0, 8.75), circle(0.34, 0, 8.75), at, a, 0.12)
    front(c, "relief", circle(0.14, 0, 8.75, 10), *at, a, 0.1)
    for u in (-2.35, 2.35):
        c.niche(-u, at[1], a, 1.15, 7.3, 1.0, 0.3)
        hood(c, -u, at[1], 7.35, a, 1.15, 0.25, 0.16, 0.12, "relief")
    relief_cross(c, "relief", 0, 10.2, 1.5, at, a, 0.09)
    for x in (-5.8, 5.8):
        c.window(x, Y, 3.0, a, 0.36, 1.1, False)
        for z in (2.3, 6.1):
            bar(c, "relief", -x - 0.5, z, -x + 0.5, z + 0.16, (0, Y, 0), a, 0.16)


def gavit(c):
    """Արևմտյան գավիթը՝ ցածր տանիքով, պարզ պատերով։"""
    west, mid = -19.7, -12.4
    c.box("aged_gavit", 0, mid, 14.6, 14.8, -0.5, 7.1)
    c.box("trim", 0, mid, 15.0, 15.1, 6.9, 7.14)
    c.solid["roof"].append(f"loft([(7.12,[(-7.5,{n(west - 0.15)}),(7.5,{n(west - 0.15)}),(7.5,-5.35),(-7.5,-5.35)]),(8.5,[(-2,{n(mid - 2)}),(2,{n(mid - 2)}),(2,{n(mid + 2)}),(-2,{n(mid + 2)})])])")
    at, a = (0, west, 0), -90
    c.door(0, west, a, 1.6, 2.9, 0, "aged_gavit")
    for k, out in ((1.15, 0.12), (1.5, 0.07)):
        frame(c, "relief", box2(-k, 0, k, 4.3 + 0.35 * (k - 1.15) / 0.35), 0.16, at, a, out)
    for u in (-4.4, 4.4):
        c.window(-u, west, 3.4, a, 0.42, 1.4, True, "aged_gavit")
    for y in (-16.2, -12.4, -8.6):
        c.window(7.3, y, 3.8, 0, 0.42, 1.4, True, "aged_gavit")
    relief_cross(c, "relief", 0, 4.9, 1.5, at, a, 0.09)
    belfry(c, 0, mid, 8.4)


def geghard():
    c = Church((0.56, 0.52, 0.48), (0.52, 0.48, 0.44), roof=(0.50, 0.47, 0.43), masonry="aged")
    for part in EXTRA:
        if part not in c.solid:
            c.solid[part], c.cuts[part] = [], []
    c.colors.update({key: color or c.colors["walls"] for key, color in EXTRA.items()})
    body(c)
    dome(c)
    east(c)
    south(c, X + 0.12)
    gavit(c)
    rock(c)
    yard(c, X)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Գեղարդի վանքի մոդելը. կանչում է churches.py-ը։
