"""Սևանավանքի երկու կանգուն եկեղեցիները (874)՝ Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Հիմքերը OpenStreetMap-ից են (15 × 13 մ և 11 × 9 մ)։ Իրենց միջև հեռավորությունը կրճատված է, որ երկուսն էլ մոտիկից երևան.
ուղղությունը իսկականն է՝ փոքրը մեծի հյուսիս-արևմուտքում է։ Բարձրությունները լուսանկարից են, մոտավոր են (⚑)։"""
import math

from church_kit import Church, n, rad
from sevanavank_yard import corner_porch, khachkars, yard
from vank import corner, crossed

BIG, SMALL = (7.2, -5.4), (-7.6, 6.2)
EXTRA = {
    "rubble_small": (0.90, 0.84, 0.74), "mixed_drum": (0.50, 0.38, 0.32), "basalt_base": (0.40, 0.36, 0.33), "rock": (0.47, 0.42, 0.34),
    "grass": (0.47, 0.44, 0.29), "relief": (0.66, 0.50, 0.31), "braid": (0.62, 0.46, 0.28), "wood": (0.36, 0.20, 0.11), "panel": (0.45, 0.27, 0.15),
    "rib": (0.44, 0.30, 0.24), "cross": (0.20, 0.17, 0.15),
}


def drum(c, at, r, z0, top, roof, windows=True):
    """Ութանիստ թմբուկը և սրածայր վեղարը, խարիսխի անկյուններում՝ փոքր բրգաձև տանիքներ։"""
    x, y = at
    flat = r * math.cos(rad(22.5))
    c.box("mixed_drum", x, y, 2 * flat + 0.1, 2 * flat + 0.1, z0 - 2.4, z0 + 0.55)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k = flat - 0.45
            c.solid["roof"].append(f"(cone(0.95,0.06,1.0,segs=4) | rot(0,0,45) | move({n(x + sx * k)},{n(y + sy * k)},{n(z0 + 1.0)}))")
    c.drum("mixed_drum", r, 8, z0, top, x, y)
    c.drum("trim", r + 0.12, 8, top - 0.1, top + 0.12, x, y)
    c.cone("roof", r + 0.32, 8, top + 0.1, roof, x, y)
    for i in range(0, 8, 2):
        a = 45 * i
        c.window(x + flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), top - 1.7, a, 0.32, 1.1, False, "mixed_drum")
    c.solid["rib"].append(f"sphere(0.24,segs=12,rings=8,at=({n(x)},{n(y)},{n(top + roof + 0.08)}))")
    c.cross(x, y, top + roof + 0.2, 1.1)


def windows(c, at, part, rows):
    for a, reach, u, z, w, h in rows:
        px = at[0] + reach * math.cos(rad(a)) - u * math.sin(rad(a))
        py = at[1] + reach * math.sin(rad(a)) + u * math.cos(rad(a))
        c.window(px, py, z, a, w, h, False, part)


def sevanavank():
    c = Church((0.74, 0.68, 0.58), (0.40, 0.35, 0.31), roof=(0.55, 0.35, 0.27), masonry="rubble")
    for part in EXTRA:
        if part not in c.solid:
            c.solid[part], c.cuts[part] = [], []
    c.colors.update(EXTRA)
    yard(c, BIG, SMALL)
    crossed(c, BIG, "walls", 3.3, 7.5, 6.5, 4.6, 2.5, edge="basalt_base")
    for sx in (-1, 1):
        corner(c, BIG, "walls", sx, 1, 3.2, 5.7, 3.2, 6.6, 4.9, 3.7)
    corner(c, BIG, "walls", 1, -1, 3.2, 5.4, 3.2, 6.2, 4.7, 3.5)
    drum(c, BIG, 3.0, 6.9, 10.6, 4.3)
    windows(c, BIG, "walls", ((90, 7.5, 0, 3.4, 0.36, 1.1), (-90, 7.5, 0, 4.4, 0.4, 1.1), (0, 6.5, 0, 3.6, 0.36, 1.1), (180, 6.5, 0, 3.6, 0.36, 1.1)))
    part = "rubble_small"
    crossed(c, SMALL, part, 2.75, 5.5, 4.6, 4.5, 2.1, edge="basalt_base")
    for sx, sy in ((1, 1), (-1, 1), (-1, -1)):
        corner(c, SMALL, part, sx, sy, 2.65, 4.3, 2.65, 4.9, 4.5, 3.6)
    corner_porch(c, SMALL, part)
    drum(c, SMALL, 2.35, 6.2, 8.6, 2.5)
    windows(c, SMALL, part, ((90, 5.5, 0, 3.2, 0.34, 1.0), (-90, 5.5, 0, 4.2, 0.3, 0.9), (0, 4.6, 0.9, 3.9, 0.3, 0.9), (180, 4.6, 0, 3.4, 0.34, 1.0)))
    khachkars(c, BIG)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Սևանավանքի երկու եկեղեցիների մոդելը. կանչում է churches.py-ը։
