"""Սուրբ Գայանեի և Սուրբ Հռիփսիմեի բակի խաչքարերն ու պատերի գրությունները (Wikimedia Commons-ի լուսանկարներից, Beko)։"""
from carved import panel, standing, writing
from church_details import front
from folded_roof import khachkar
from ornaments import circle, frame

R = "relief"
COLORS = {"relief": (0.72, 0.55, 0.44), "braid": (0.64, 0.45, 0.35), "stone_plate": (0.52, 0.37, 0.29)}


def parts(c):
    """Քանդակների քարերի գույները, եթե մոդելը դրանք չունի։"""
    for part, color in COLORS.items():
        c.colors.setdefault(part, color)
        c.solid.setdefault(part, [])
        c.cuts.setdefault(part, [])


def gayane_stones(c, side):
    """Հյուսիսային մատուռի քանդակազարդ սյունը և պատի սալը, հարավում՝ մեկ հիմքի վրա դրված երեք խաչքարը։"""
    parts(c)
    for s in (-1, 1):
        panel(c, -10.4 + s * 0.35, 0.6, 0.62, 0.85, (0, -14.16, 0), -90, base=0.03)
    x, y = -12.1 + 0.35 - 0.12, -12.0  # սյան հյուսկեն գունդը և շթաքարե խոյակը
    c.solid["braid"].append(f"sphere(0.27,segs=14,rings=8,at=({x:.3f},{y},1.52))")
    for k in range(3):
        c.drum(R, 0.17 + 0.05 * k, 8, 2.6 + 0.1 * k, 2.72 + 0.1 * k, x, y)
    c.box("base", side + 3.2, 4.8, 1.1, 4.2, -0.1, 0.4)
    for i, (w, h) in enumerate(((1.05, 1.7), (1.1, 2.15), (1.15, 1.85))):
        khachkar(c, side + 3.2, 3.5 + 1.28 * i, 0.38, w, h, 0)


def hripsime_stones(c, y, ground):
    """Դռան վերևի կիսաշրջան արձանագրությունը և բակի երեք խաչքարը։"""
    parts(c)
    at, a = (0, -y, 0), -90
    half = circle(0.95, 0, 3.05, 24)[:13]
    front(c, "stone_plate", half, *at, a, 0.05)
    frame(c, R, half, 0.14, at, a, 0.1)
    for row, k in enumerate((0.78, 0.7, 0.56, 0.36)):
        writing(c, R, -k, k, 3.27 + 0.19 * row, 1, at, a, 0.08)
    for px, py, w, h in ((7.4, -y - 3.4, 0.9, 2.0), (4.3, -y - 8.2, 1.05, 1.05), (-4.3, -y - 8.2, 1.0, 1.15)):  # մեկը ամբողջական է, աստիճանի կողքի երկուսը՝ կոտրված
        standing(c, px, py, w, h, a, 0.5, z=ground)

# Ինչ է անում այս ֆայլը. երկու եկեղեցու բակի քանդակազարդ քարերը. կանչում են gayane.py-ը և hripsime.py-ը։
