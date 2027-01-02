"""Հովհաննավանքը՝ Սուրբ Կարապետ եկեղեցին (1216–1221), սյունազարդ երդիկով գավիթը և հին բազիլիկը՝ Wikimedia Commons-ի լուսանկարներից (2027-01-02)։
Ընդհանուր չափը OpenStreetMap-ի եզրագծից է (39.8 × 18.6 մ), մասերի չափերն ու բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
import math

from carved import eternity
from church_details import band, front
from church_kit import Church, n, rad, rect
from hovhannavank_side import basilica, gavit
from ornaments import bar, box2, circle, frame, loop, relief_cross, rhomb
from vank import ball, corner, crossed, niches, register, slit, spot
from weave import eyebrow, teeth, weave

X, Y, ARM = 9.3, 11.5, 5.4
EAVE, RISE = 12.3, 4.6
EXTRA = {
    "tuff_drum": (0.84, 0.70, 0.60), "tuff_gavit": (0.77, 0.68, 0.60), "mixed_old": (0.66, 0.58, 0.48), "pink_plate": (0.76, 0.52, 0.42), "pink_smooth": (0.84, 0.66, 0.56), "tuff_dark": (0.66, 0.58, 0.52), "relief": (0.80, 0.63, 0.53), "braid": (0.88, 0.70, 0.59),
    "stone_plate": (0.62, 0.46, 0.38), "trim_ring": (0.66, 0.53, 0.45), "rib": (0.52, 0.45, 0.40), "metal": (0.40, 0.27, 0.25), "wood": (0.46, 0.29, 0.18),
    "cross": (0.20, 0.17, 0.15), "base": (0.54, 0.49, 0.44),
}


R, VALLEY, PEAK, APEX = 5.15, 24.6, 26.5, 30.5  # թմբուկը և վեղարը. ատամների ներքևն ու վերևը, գագաթը


def cap(c):
    """Վեղարը՝ ինչպես իրականում է. ամեն նիստը վերևում ճակտոն է, ճակտոններից դեպի գագաթ գնում են սուր ծալքեր։"""
    flat, half = R * math.cos(rad(15)), R * math.sin(rad(15))
    spot3 = lambda r, a, z: f"({n(r * math.cos(rad(a)))},{n(r * math.sin(rad(a)))},{n(z)})"
    for i in range(12):
        a = 30 * i
        at = (flat * math.cos(rad(a)), flat * math.sin(rad(a)), 0)
        left, right = spot3(R + 0.1, a - 15.3, VALLEY + 0.2), spot3(R + 0.1, a + 15.3, VALLEY + 0.2)
        c.solid["roof"].append(f"hull([(0,0,{n(APEX)}),{left},{spot3(flat + 0.1, a, PEAK + 0.24)},{right},(0,0,{n(VALLEY - 0.5)})])")
        c.solid["rib"].append(f"hull([(0,0,{n(APEX + 0.04)}),(0,0,{n(APEX - 0.3)}),{spot3(flat + 0.2, a - 0.9, PEAK + 0.24)},{spot3(flat + 0.2, a + 0.9, PEAK + 0.24)},{spot3(flat + 0.2, a, PEAK + 0.36)}])")
        front(c, "tuff_drum", [(-half, VALLEY - 0.15), (half, VALLEY - 0.15), (half, VALLEY), (0, PEAK), (-half, VALLEY)], *at, a, 0.13, 0.3)
        for low, high, out, part in ((-0.02, 0.26, 0.34, "relief"), (-0.2, 0.0, 0.22, "relief")):  # ճակտոնի կրկնակի քիվը
            for s in (-1, 1):
                front(c, part, [(s * half * 1.03, VALLEY + low), (0, PEAK + low), (0, PEAK + high), (s * half * 1.03, VALLEY + high)][::s], *at, a, out, 0.3)


def dome(c):
    """Տասներկունիստ թմբուկը՝ անկյուններում զույգ սյուներով, և ծալքավոր վեղարը։"""
    c.box("walls", 0, 0, 10.6, 10.6, 12, 17.4)
    c.prism("trim", rect(0, 0, 10.6, 10.6)(0.25), 17.2, 17.55)
    c.cone("roof", 5.6 * math.sqrt(2), 4, 17.5, 4.0)  # քառակուսու անկյունների թեք ծածկը
    for d, z in ((0.3, 17.9), (0.5, 18.3), (0.28, 18.65), (0.1, 19.0)):
        c.drum("trim", 5.15 + d, 24, z, z + 0.37)
    c.drum("tuff_drum", R, 12, 18.2, VALLEY, turn=15)
    cap(c)
    flat = 5.15 * math.cos(rad(15))
    for i in range(24):  # խարիսխի ատամնավոր գոտին
        a = 15 * i
        side = 5.46 * math.cos(rad(7.5))
        teeth(c, "relief", [(-0.7, 18.48), (0.7, 18.48)], 0.3, 0.28, (side * math.cos(rad(a)), side * math.sin(rad(a)), 0), a, 0.09, 1)
    for k in (-2.1, 2.1):
        c.columns(0, 0, 5.13, 12, 19.2, 24.2, 0.13, "relief", 15 + k, 8)
        for z0, z1, r in ((19.2, 19.45, 0.2), (20.9, 21.05, 0.17), (23.85, 24.0, 0.17)):  # խարիսխ և օղակներ
            c.columns(0, 0, 5.13, 12, z0, z1, r, "relief", 15 + k, 8)
    c.columns(0, 0, 5.1, 12, 24.1, 24.45, 0.34, "relief", 15, 8)
    for i in range(12):
        a = 30 * i
        at = (flat * math.cos(rad(a)), flat * math.sin(rad(a)), 0)
        if i % 3 == 0:
            slit(c, at[:2], a, 0, 21.0, 0.3, 2.3, "tuff_drum", False)
            frame(c, "relief", box2(-0.34, 20.85, 0.34, 23.5), 0.14, at, a, 0.1)
            for s in (-1, 1):
                weave(c, "relief", [(s * 0.41, 20.95), (s * 0.41, 23.4)], 0.13, 0.16, at, a, 0.13, 0.016)
        else:  # կլոր զարդը՝ քառակուսի շրջանակի մեջ, երկար ցողունով
            frame(c, "relief", box2(-0.42, 22.5, 0.42, 23.34), 0.1, at, a, 0.12)
            loop(c, "relief", circle(0.38, 0, 22.92, 14), circle(0.31, 0, 22.92, 14), at, a, 0.1)
            eternity(c, "relief", 0.29, 0, 22.92, at, a, 0.1, 8)
            bar(c, "relief", -0.07, 20.2, 0.07, 22.4, at, a, 0.09)
    ball(c, 0, 0, APEX + 0.15, 0.3)
    c.cross(0, 0, APEX + 0.35, 1.6)


def great_cross(c, at, a):
    """Ճակատի մեծ խաչազարդը՝ պատուհանով, քառակուսի հանգույցներով, վարդյակներով և մինչև ցոկոլը իջնող ցողունով։"""
    here = (*at, 0)
    slit(c, at, a, 0, 8.6, 0.36, 2.5, "walls", False)
    for w, z0, z1, wide, out in ((0.3, 8.45, 11.3, 0.09, 0.12), (0.72, 8.1, 11.7, 0.1, 0.14)):
        frame(c, "relief", box2(-w, z0, w, z1), wide, here, a, out)
    for s in (-1, 1):
        weave(c, "relief", [(s * 0.55, 8.15), (s * 0.55, 11.65)], 0.24, 0.24, here, a, 0.1, 0.028)
    for z in (6.9, 12.5, 13.5):  # քառակուսի հանգույցները
        frame(c, "relief", box2(-0.42, z - 0.36, 0.42, z + 0.36), 0.1, here, a, 0.14)
        loop(c, "relief", rhomb(0.34, 0, z), rhomb(0.2, 0, z), here, a, 0.11)
    for k in (-0.09, 0.09):
        for z0, z1 in ((0.5, 6.45), (7.35, 8.0), (11.8, 12.05), (13.95, 15.3)):
            bar(c, "relief", k - 0.05, z0, k + 0.05, z1, here, a, 0.12)
        bar(c, "relief", -0.72, 14.65 + k - 0.05, 0.72, 14.65 + k + 0.05, here, a, 0.11)
    for u, v in ((0, 15.42), (-0.85, 14.65), (0.85, 14.65)):  # խաչի եռաթերթ ծայրերը
        for dx, dz in ((0, 0.15), (-0.15, 0), (0.15, 0)):
            loop(c, "relief", circle(0.14, u + dx, v + dz, 8), circle(0.06, u + dx, v + dz, 8), here, a, 0.12)
    for u in (-1.65, 1.65):
        loop(c, "relief", rhomb(0.62, u, 10.2), rhomb(0.44, u, 10.2), here, a, 0.12)
        loop(c, "relief", circle(0.33, u, 10.2, 12), circle(0.24, u, 10.2, 12), here, a, 0.15)
        eternity(c, "relief", 0.22, u, 10.2, here, a, 0.12, 6)
        bar(c, "relief", u - math.copysign(0.86, u), 10.13, u - math.copysign(0.6, u), 10.27, here, a, 0.1)


def church(c):
    for d, z0, z1 in ((0.95, -0.5, -0.15), (0.6, -0.15, 0.15), (0.25, 0.15, 0.5)):
        c.prism("base", rect(0, 0, 2 * X, 2 * Y)(d), z0 - 0.02, z1)
    crossed(c, (0, 0), "walls", ARM, Y, X, EAVE, RISE, ribs=0.9)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, (0, 0), "walls", sx, sy, ARM - 0.1, X, ARM - 0.1, Y, 10.8, 8.9, 0.9)
    for a, at in ((0, (X, 0)), (90, (0, Y))):
        great_cross(c, at, a)
        niches(c, at, a, (-5.0, 5.0), 1.25, 8.6, 1.3, hood=False, shade=True)
        for u in (-5.0, 5.0):
            band(c, "trim", *spot(at, a, u), 0.35 + 8.6 - 0.625, a, 1.3, 0.14, 0.1, 18)
    eyebrow(c, (-X, 0), 180, 0, 9.5, 0.4, 2.2)
    west = (0, -Y, 0)
    slit(c, (0, -Y), -90, 0, 12.6, 0.36, 1.5, "walls", False)
    frame(c, "relief", box2(-0.35, 12.45, 0.35, 14.3), 0.12, west, -90, 0.12)
    relief_cross(c, "relief", 0, 14.55, 1.5, west, -90, 0.12)
    for u in (-1.15, 1.15):
        loop(c, "relief", circle(0.3, u, 13.2, 12), circle(0.2, u, 13.2, 12), west, -90, 0.12)
    for a, at in ((0, (X, 0)), (90, (0, Y))):
        for u in (-7.4, 7.4):
            eyebrow(c, at, a, u, 6.3, 0.28, 1.1, foot=0.26, thick=0.15)
            eyebrow(c, at, a, u, 3.0, 0.26, 1.0, foot=0.2, thick=0.14, cross=True)


def hovhannavank():
    c = Church((0.77, 0.67, 0.59), (0.64, 0.53, 0.45), roof=(0.60, 0.52, 0.45), masonry="tuff")
    register(c, EXTRA)
    church(c)
    dome(c)
    gavit(c, -Y)
    basilica(c)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Հովհաննավանքի դրսի մոդելը. կանչում է churches.py-ը։
