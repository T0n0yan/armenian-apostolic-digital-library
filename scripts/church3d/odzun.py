"""Օձունի գմբեթավոր բազիլիկը (6–7-րդ դարեր)՝ երեք կողմից սյունասրահով, Wikimedia Commons-ի լուսանկարներից (2027-01-03)։
Հիմքը OpenStreetMap-ից է (20 × 30.2 մ՝ սյունասրահի հետ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։"""
from carved import standing
from church_details import along, band, eaves, front, lean, order, pitched
from church_kit import Church, n, rect
from ornaments import bar
from vank import ball, corner, lantern, recess, register, spot
from weave import eyebrow, tent

X, WEST, EAST = 7.3, -12.3, 15.1  # եկեղեցու մարմինը՝ առանց սրահի
GX, GW = 10.0, -15.1  # սյունասրահի դրսի պատերը
NAVE, DOME = 4.4, 1.2  # միջին նավի կես լայնությունը, գմբեթի կենտրոնը
GALLERY = 4.5
EXTRA = {
    "mixed_gallery": (0.83, 0.69, 0.62), "mixed_drum": (0.80, 0.67, 0.57), "eave": (0.70, 0.50, 0.42), "rib": (0.62, 0.42, 0.34), "basalt": (0.34, 0.33, 0.33), "trim_ring": (0.70, 0.54, 0.46),
    "relief": (0.84, 0.70, 0.62), "braid": (0.46, 0.45, 0.44), "stone_plate": (0.36, 0.35, 0.35), "pink_plate": (0.85, 0.68, 0.61), "wood": (0.44, 0.27, 0.15), "cross": (0.20, 0.17, 0.15), "base": (0.60, 0.50, 0.44),
}


def body(c):
    """Երեք նավը՝ կողքերինը ցածր են, միջինը՝ բարձր, մեջտեղում՝ լայնական թևը։"""
    mid, long = (WEST + EAST) / 2, EAST - WEST
    c.steps(rect(0, mid, 2 * X, long), 2, 0.2, 0.3)
    c.box("walls", 0, mid, 2 * X, long, 0, 8.7)
    c.box("walls", 0, mid, 2 * NAVE, long, 8, 11.2)
    pitched(c, NAVE, 11.2, 2.3, WEST, EAST, "y", 0, 0.24, 0.16, 0.2, "trim", "walls", ribs=0.9)
    for s in (-1, 1):
        for y0, y1 in ((WEST, DOME - 3.4), (DOME + 3.4, EAST)):  # կողքի նավերի միաթեք տանիքը
            along(c, "walls", order([(s * X, 8.6), (s * X, 8.7), (s * (NAVE - 0.1), 9.75), (s * (NAVE - 0.1), 8.6)]), y0, y1)
            lean(c, (s * (NAVE - 0.1), 9.75), (s * (X + 0.22), 8.64), y0 - 0.12, y1 + 0.12, 0.9)
            y = (y0 + y1) / 2
            bar(c, "trim", -(y1 - y0) / 2, 8.42, (y1 - y0) / 2, 8.62, (s * X, y, 0), 0 if s > 0 else 180, 0.1)
            bar(c, "trim", -(y1 - y0) / 2, 10.92, (y1 - y0) / 2, 11.1, (s * NAVE, y, 0), 0 if s > 0 else 180, 0.12)
    c.box("walls", 0, DOME, 2 * X, 6.9, 0, 10.9)
    pitched(c, 3.45, 10.9, 2.2, -X, X, "x", DOME, 0.22, 0.14, 0.2, "trim", "walls", ribs=0.9)
    dome(c)
    openings(c)


def dome(c):
    """Ութանիստ թմբուկը՝ անկյուններում փոքր վրաններով, ցածր վեղարով։"""
    c.box("walls", 0, DOME, 6.9, 6.9, 10, 13.5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tent(c, sx * 2.75, DOME + sy * 2.75, 0.95, 11, 14.1, 0.75, ribs=2)
    r, top = 3.75, 18.1
    c.drum("mixed_drum", r, 8, 13, top, 0, DOME)
    for d, z0, z1 in ((0.08, top - 0.5, top - 0.36), (0.16, top - 0.18, top), (0.3, top - 0.02, top + 0.16)):
        c.drum("trim", r + d, 8, z0, z1, 0, DOME)
    c.cone("roof", r + 0.34, 8, top + 0.14, 4.3, 0, DOME)
    for i in range(24):
        reach = (r + 0.34) * (1 if i % 3 == 1 else 0.935)
        c.solid["rib"].append(f"(box(5.3,0.1,0.13) | rot(0,{47.2 if i % 3 == 1 else 48.5:.1f},0) | move({n(reach * 0.53)},0,{n(top + 2.22)}) | rot(0,0,{n(15 * i + 7.5)}) | move(0,{DOME},0))")
    flat = r * 0.9239
    for a, x, y in ((0, flat, 0), (90, 0, flat), (180, -flat, 0), (-90, 0, -flat)):
        eyebrow(c, (x, DOME + y), a, 0, 14.5, 0.5, 1.7, "mixed_drum", 0.22, 0.16, 0.1)
    ball(c, 0, DOME, top + 4.5, 0.26)
    c.cross(0, DOME, top + 4.65, 1.5)


def openings(c):
    west, east = (0, WEST), (0, EAST)
    eyebrow(c, west, -90, 0, 7.7, 0.95, 3.2, foot=0.12, thick=0.16, out=0.1)
    front(c, "pink_plate", [(-0.55, 5.9), (0.55, 5.9), (0.55, 6.5), (1.05, 6.5), (1.05, 7.5), (-1.05, 7.5), (-1.05, 6.5), (-0.55, 6.5)], *west, 0, -90, 0.03)
    for u in (-5.2, 5.2):
        eyebrow(c, west, -90, u, 6.2, 0.3, 1.3, foot=0.02, thick=0.04, out=0.03)
    eyebrow(c, east, 90, 0, 7.4, 0.75, 2.3, foot=0.16, thick=0.18, out=0.12)
    for u, z, w, h in ((-2.6, 9.3, 0.5, 1.5), (-5.3, 5.4, 0.35, 1.3), (5.3, 5.4, 0.35, 1.3), (0, 3.4, 0.45, 1.5)):
        eyebrow(c, east, 90, u, z, w, h, foot=0.14, thick=0.14, out=0.09)
    for s, a in ((1, 0), (-1, 180)):
        at = (s * X, 0)
        eyebrow(c, at, a, s * DOME, 8.2, 0.75, 2.6, foot=0.14, thick=0.18, out=0.11)
        for y in (-7.2, 7.6):
            eyebrow(c, at, a, s * y, 5.9, 0.6, 1.7, foot=0.1, thick=0.14, out=0.08)
        for y, w, h in ((-7.0, 1.5, 3.0), (DOME, 1.9, 3.3)):  # սյունասրահից ներս տանող դռները
            px, py = spot(at, a, s * y)
            c.door(px, py, a, w, h)
    c.door(0, WEST, -90, 1.9, 3.3)


def gallery(c):
    """Սյունասրահը՝ սնամեջ, հարավից ու հյուսիսից վեցական կամարով, արևմուտքից՝ մեկ մուտքով։"""
    wall = "mixed_gallery"
    plan = [(-GX, GW), (GX, GW), (GX, 10.4), (-GX, 10.4)]
    c.prism("base", [(-GX - 0.3, GW - 0.3), (GX + 0.3, GW - 0.3), (GX + 0.3, EAST + 0.1), (-GX - 0.3, EAST + 0.1)], -0.4, 0.06)
    c.prism(wall, plan, 0, GALLERY)
    for x in (-8.3, 8.3):
        c.cuts[wall].append(f"box(2.1,24.6,4.4,at=({x},-2.1,1.9))")
    c.cuts[wall].append("box(18.7,1.9,4.4,at=(0,-13.35,1.9))")
    c.box(wall, 0, GW + 0.5, 5.2, 1.0, GALLERY - 0.3, GALLERY + 0.5)  # մուտքի բարձրացող մասը
    c.cuts[wall].append(c._slot(0, GW, 0, -90, 2.5, 3.2, 1.0))
    band(c, "trim", 0, GW, 1.95, -90, 2.54, 0.2, 0.1, 15)
    for s, a in ((1, 0), (-1, 180)):
        at = (s * GX, 0)
        for i in range(6):
            y = -7.9 + 3.15 * i
            px, py = spot(at, a, s * y)
            c.cuts[wall].append(c._slot(px, py, 0, a, 2.25, 3.55, 1.1))
            band(c, "trim", px, py, 2.43, a, 2.29, 0.2, 0.08, 15)
            for e in (-1, 1):
                bar(c, "trim", e * 1.02, 2.24, e * 1.5, 2.44, (px, py, 0), a, 0.1)
        corner(c, (0, 0), wall, s, 1, X - 0.1, GX, 10.3, EAST, 7.0, 5.5, 0.9)  # արևելյան փակ մասը՝ թեք տանիքով
        recess(c, at, a, s * 12.9, 1.5, 0.3, 1.1, 0.3, wall, "dark")
    top = [(-GX, GW), (GX, GW), (GX, 10.3), (-GX, 10.3)]
    eaves(c, top, GALLERY + 0.34, (0, 1, 3), 0)
    c.prism("eave", [(-2.85, GW - 0.12), (2.85, GW - 0.12), (2.85, GW + 1.1), (-2.85, GW + 1.1)], GALLERY + 0.3, GALLERY + 0.7)
    c.prism("trim", [(-2.95, GW - 0.3), (2.95, GW - 0.3), (2.95, GW + 1.2), (-2.95, GW + 1.2)], GALLERY + 0.66, GALLERY + 0.84)


def belfries(c):
    """Արևելյան ճակատի ուսերի երկու զանգատեղը՝ սև բազալտե սյուներով։"""
    for s in (-1, 1):
        x, y = s * 6.0, EAST - 1.25
        c.box("walls", x, y, 2.2, 2.2, 8, 10.6)
        c.prism("trim", rect(x, y, 2.2, 2.2)(0.1), 10.45, 10.65)
        before = len(c.solid["trim"])
        lantern(c, (x, y), 10.55, 0.98, 6, 2.0, 2.3, "mixed_drum", 0.9, 0.15)
        pillars = [item for item in c.solid["trim"][before:] if item.startswith("cyl")]
        c.solid["trim"] = [item for item in c.solid["trim"] if item not in pillars]
        c.solid["basalt"] += pillars


def odzun():
    c = Church((0.80, 0.67, 0.57), (0.72, 0.58, 0.50), roof=(0.69, 0.52, 0.44), masonry="mixed", nudge=0.0006)
    register(c, EXTRA)
    body(c)
    gallery(c)
    belfries(c)
    for y, h in ((11.6, 2.6), (13.6, 2.3)):  # հարավարևելյան անկյան սև խաչքարերը
        standing(c, 12.6, y, 1.05, h, 0, 1.1, "stone_plate", "braid", "stone_plate")
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Օձունի տաճարի մոդելը. կանչում է churches.py-ը։
