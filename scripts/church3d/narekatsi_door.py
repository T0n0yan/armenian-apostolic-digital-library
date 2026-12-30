"""Արմավիրի Նարեկացու փակ կաղնե դուռը՝ տախտակները և շրջանակները, տիրոջ մոտիկից նկարներով (2026-12-31)։"""
from church_details import front
from church_kit import p3

# Նույն թվերն են app/church3d/narekatsi-door/door.ts-ում
FLOOR, TOP = 0.66, 3.25
PANEL_X, PANEL_LOW, PANEL_STEP = 0.743, 0.387, 0.448


def door(c, west):
    """Կողքերին հինգական շրջանակված տախտակ (երանիները), մեջտեղում՝ նեղ փեղկը։ Փորագրությունը դնում է app/church3d/narekatsi-door-ը։"""
    c.cuts["portal"].append(f"box(2.1,2.2,2.65,at={p3(0, west, 1.925)})")
    c.cuts["walls"].append(f"box(2.1,2.4,2.65,at={p3(0, west + 0.6, 1.925)})")
    c.cuts["base"].append(f"box(2.1,2.2,0.9,at={p3(0, west, 1.05)})")  # պատի գորշ հիմքը չփակի դռան ներքևը
    # Արանքների մուգ խորքը՝ առանձին շերտերով. մեկ մեծ տախտակը կջնջվեր, որովհետև գրեթե ամբողջը ծածկված է
    for k in (-1, 1):
        for x, wide in ((0.538, 0.012), (0.473, 0.01), (0.946, 0.012)):
            c.box("panel", k * x, west - 0.02, wide, 0.06, 0.6, TOP - 0.08)
    c.box("panel", 0, west - 0.02, 0.94, 0.06, 2.855, 2.869)
    c.box("panel", 0, west - 0.02, 1.9, 0.06, 3.14, 3.18)
    for k in (-1, 1):
        c.box("oak", k * 1.01, west - 0.07, 0.08, 0.18, 0.6, TOP)  # արտաքին շրջանակը՝ երկու աստիճանով
        c.box("oak", k * 0.962, west - 0.05, 0.03, 0.14, 0.6, TOP - 0.08)
        c.box("oak", k * 0.743, west - 0.02, 0.404, 0.1, FLOOR, 3.145)
        c.box("oak", k * 0.505, west - 0.02, 0.058, 0.1, FLOOR, 3.145)
        for i in range(5):
            panel(c, k * PANEL_X, west - 0.07, FLOOR + PANEL_LOW + PANEL_STEP * i, i % 2 == 0, i < 4)
    c.box("oakacross", 0, west - 0.07, 1.94, 0.18, TOP - 0.08, TOP)
    c.box("oakacross", 0, west - 0.05, 1.894, 0.14, TOP - 0.105, TOP - 0.08)
    c.box("oakacross", 0, west - 0.02, 0.94, 0.1, 2.866, 3.145)
    c.box("oak", 0, west - 0.02, 0.94, 0.1, FLOOR, 2.858)
    c.box("oakacross", 0, west - 0.05, 1.894, 0.16, 0.6, FLOOR - 0.005)


def panel(c, x, y, z, narrow, link):
    """Մեկ շրջանակ՝ չորս ձողով, մեջը՝ մագաղաթի պես գոգավոր եզրերով տախտակ։ `narrow`՝ կողքերն են գոգավոր, այլապես վերևն ու ներքևը։"""
    c.box("panel", x, y - 0.001, 0.362, 0.01, z - 0.21, z + 0.21)  # մուգ խորք՝ շրջանակի շուրջը և տախտակի տակ
    for k in (-1, 1):
        c.box("oak", x + k * 0.154, y - 0.01, 0.045, 0.056, z - 0.205, z + 0.205)
        c.box("oakacross", x, y - 0.008, 0.261, 0.052, z + k * 0.183 - 0.019, z + k * 0.183 + 0.019)
    if link:
        c.box("oakacross", x, y - 0.002, 0.27, 0.036, z + 0.208, z + 0.24)
    half, tall, bend = 0.122, 0.155, 0.012
    curve = [bend * (1 - (i / 3 - 1) ** 2) for i in range(7)]
    steps = [i / 3 - 1 for i in range(7)]
    if narrow:
        edge = [(half - b, tall * t) for b, t in zip(curve, steps)]
        points = edge + [(-u, v) for u, v in edge[::-1]]
    else:
        edge = [(half * t, tall - b) for b, t in zip(curve, steps)]
        points = [(u, -v) for u, v in edge] + edge[::-1]
    front(c, "oak", points, x, y, z, -90, 0.022, 0.01)

# Ինչ է անում այս ֆայլը. կառուցում է դռան տախտակները. կանչում է narekatsi_portal.py-ը։
