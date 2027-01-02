"""Ծալքավոր (հովանոցաձև) վեղարը՝ Տաթևի, Գեղարդի և հետո կառուցված վանքերի մոդելների համար։"""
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


def umbrella(c, at, r, sides, valley, peak, apex, face, trim="relief", roof="roof"):
    """Հովանոցաձև վեղարը՝ ինչպես իրականում է. ամեն նիստը վերևում ճակտոն է, ճակտոններից դեպի գագաթ գնում են սուր ծալքեր։"""
    step = 180 / sides
    flat, half = r * math.cos(rad(step)), r * math.sin(rad(step))
    spot3 = lambda k, a, z: f"({n(at[0] + k * math.cos(rad(a)))},{n(at[1] + k * math.sin(rad(a)))},{n(z)})"
    mid = lambda z: f"({n(at[0])},{n(at[1])},{n(z)})"
    for i in range(sides):
        a = 2 * step * i
        here = (at[0] + flat * math.cos(rad(a)), at[1] + flat * math.sin(rad(a)), 0)
        left, right = spot3(r + 0.1, a - step - 0.3, valley + 0.2), spot3(r + 0.1, a + step + 0.3, valley + 0.2)
        c.solid[roof].append(f"hull([{mid(apex)},{left},{spot3(flat + 0.1, a, peak + 0.24)},{right},{mid(valley - 0.5)}])")
        c.solid["rib"].append(f"hull([{mid(apex + 0.04)},{mid(apex - 0.3)},{spot3(flat + 0.2, a - 0.9, peak + 0.24)},{spot3(flat + 0.2, a + 0.9, peak + 0.24)},{spot3(flat + 0.2, a, peak + 0.36)}])")
        front(c, face, [(-half, valley - 0.15), (half, valley - 0.15), (half, valley), (0, peak), (-half, valley)], *here, a, 0.13, 0.3)
        for low, high, out in ((-0.02, 0.26, 0.34), (-0.2, 0.0, 0.22)):  # ճակտոնի կրկնակի քիվը
            for s in (-1, 1):
                front(c, trim, [(s * half * 1.03, valley + low), (0, peak + low), (0, peak + high), (s * half * 1.03, valley + high)][::s], *here, a, out, 0.3)

# Ինչ է անում այս ֆայլը. ծալքավոր վեղար. կանչում են tatevi.py-ը, geghard.py-ը, hovhannavank.py-ը և 2027-ի հունվարի վանքերը։
