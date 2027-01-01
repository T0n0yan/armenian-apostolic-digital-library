"""Սրբոց Հրեշտակապետաց եկեղեցու գլխավոր մուտքը՝ «ԱԾ ՍԷՐ Է» գրությամբ և փորագիր դռներով (տիրոջ լուսանկարից)։"""
from church_details import front, khachkar_cross, order
from church_kit import p3
from letters import GOD_IS_LOVE, engrave
from lusavorich_parts import spot

OUT = 0.12  # որքան է քարե ճակատը դուրս գալիս պատից


def entrance(c, a, flat):
    at = spot(a, flat)
    front(c, "mixed_altar", [(-1.5, 2.75), (1.5, 2.75), (1.5, 4.0), (0.12, 6.9), (-0.12, 6.9), (-1.5, 4.0)], *at, 0, a, OUT, 0.95)
    engrave(c, "mixed_altar", GOD_IS_LOVE, at, a, lambda x, y: ((x - 400) / 192, 2.75 + (575 - y) / 183), OUT)
    front(c, "carved", [(-1.35, 2.9), (1.45, 2.9), (1.45, 3.9), (-1.35, 3.9)], *at, 0, a, OUT - 0.04, 0.2)  # փորվածքի մուգ հատակը
    front(c, "trim", khachkar_cross(1.3), *at, 7.05, a, 0.02, 0.8)
    c.cuts["walls"].append(c._slot(*at, 0.05, a, 2.8, 2.72, 1.1, False))
    doors(c, a, flat - 0.55)
    for i in range(3):
        front(c, "base", [(-2.3, -0.25), (2.3, -0.25), (2.3, 0.03 - i * 0.09), (-2.3, 0.03 - i * 0.09)], *at, 0, a, 0.8 + i * 0.4, 0.5)


def doors(c, a, flat):
    """Երկու փեղկը. անկյունաձև ձողերը կենտրոնից բացվում են չորս կողմ և միասին խաչ են կազմում։"""
    edge, low, high, mid, count = 1.1, 0.07, 2.72, 1.4, 9
    wood = lambda part, out, points: front(c, part, order(points), *spot(a, flat), 0, a, out, 0.4)
    for s in (-1, 1):
        wood("wood", 0, [(s * 0.01, 0.05), (s * 1.42, 0.05), (s * 1.42, 2.8), (s * 0.01, 2.8)])
        wood("wood", 0.05, [(s * (edge + 0.02), 0.05), (s * 1.42, 0.05), (s * 1.42, 2.8), (s * (edge + 0.02), 2.8)])
        for end in (low, high):
            turn = 1 if end > mid else -1
            for i in range(count):
                x, z = 0.03 + i * 0.105, mid + turn * (0.03 + i * abs(end - mid) * 0.098)
                wide, tall = 0.062, turn * 0.066
                wood("rail", 0.06, [(s * x, z), (s * edge, z), (s * edge, z + tall), (s * (x + wide), z + tall), (s * (x + wide), end), (s * x, end)])
        x, y = spot(a, flat + 0.1, s * 0.13)
        c.solid["cross"].append(f"sphere(0.045,segs=12,rings=8,at={p3(x, y, 1.33)})")

# Ինչ է անում այս ֆայլը. Սրբոց Հրեշտակապետաց եկեղեցու մուտքը. կանչում է hreshtakapetats.py-ը։
