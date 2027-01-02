"""Ծալքավոր (հովանոցաձև) վեղարը՝ Տաթևի և Գեղարդի մոդելների համար։"""
import math

from church_details import front
from church_kit import n, rad


def folded(c, x, y, z, r, high, folds, part="roof", drop=0.5, face="trim"):
    """Ծալքավոր վեղար. ամեն ծալքի տակ՝ քարե եռանկյուն, որ քիվը ատամնաձև դառնա։"""
    def star(big, small):
        ring = []
        for i in range(2 * folds):
            a, k = rad(180 * i / folds), small if i % 2 else big
            ring.append(f"({n(x + k * math.cos(a))},{n(y + k * math.sin(a))})")
        return "[" + ",".join(ring) + "]"
    c.solid[part].append(f"loft([({n(z)},{star(r, r * 0.91)}),({n(z + high)},{star(0.07, 0.05)})])")
    half = r * math.sin(rad(180 / folds)) * 0.92
    for i in range(folds):
        a = 360 * i / folds
        at = (x + (r - 0.34) * math.cos(rad(a)), y + (r - 0.34) * math.sin(rad(a)), z)
        front(c, face, [(0, -drop), (half, 0.05), (-half, 0.05)], *at, a, 0.3, 0.3)


# Ինչ է անում այս ֆայլը. ծալքավոր վեղար. կանչում են tatevi.py-ը և geghard.py-ը։
