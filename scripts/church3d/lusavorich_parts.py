"""Լուսավորիչ տաճարի կրկնվող մասերը՝ ծալքավոր գմբեթածածկ, մետաղյա խաչ, փոքր մուտք, խորշ։"""
import math

from church_details import front, shape
from church_kit import n, rad

T8 = math.tan(math.pi / 8)


def reach(c, part, a, sections, at=(0, 0)):
    """Մարմին, որ ձգվում է կենտրոնից դեպի `a` կողմը. `sections`՝ (հեռավորություն, [(կողք, բարձրություն)…])։"""
    c.solid[part].append(f"(loft([{','.join(f'({n(t)},{shape(points)})' for t, points in sections)}]) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({n(at[0])},{n(at[1])},0))")


def spot(a, t, u=0.0, at=(0, 0)):
    """Տեղը՝ կենտրոնից `t` մետր դեպի `a` կողմը և `u` մետր կողքի վրա (նայողի աջ)։"""
    return at[0] + t * math.cos(rad(a)) - u * math.sin(rad(a)), at[1] + t * math.sin(rad(a)) + u * math.cos(rad(a))


def crown(c, flat, valley, peak, apex, at=(0, 0), over=0.5, thick=0.45):
    """Ծալքավոր գմբեթածածկ՝ ութ ճակտոնով. `flat`՝ նիստի հեռավորությունը, `valley`, `peak`՝ ճակտոնի ցածր և բարձր կետերը։"""
    def fold(t, lift):  # ծալքի կտրվածքը կենտրոնից t հեռու
        w = t * T8 + 0.012
        return w, apex + lift - (apex - valley) * t / flat, apex + lift - (apex - peak) * t / flat
    def plate(t, low, high):
        (w, side, ridge), (_, side1, ridge1) = fold(t, low), fold(t, high)
        return [(-w, side), (0, ridge), (w, side), (w, side1), (0, ridge1), (-w, side1)]
    for a in range(0, 360, 45):
        w0, s0, r0 = fold(0.03, 0)
        w1, s1, r1 = fold(flat, 0)
        reach(c, "walls", a, [(0.03, [(-w0, valley - 0.4), (w0, valley - 0.4), (w0, s0), (0, r0), (-w0, s0)]), (flat, [(-w1, valley - 0.4), (w1, valley - 0.4), (w1, s1), (0, r1), (-w1, s1)])], at)
        reach(c, "roof", a, [(0.03, plate(0.03, 0, thick)), (flat + over, plate(flat + over, 0, thick))], at)
        reach(c, "trim", a, [(flat * 0.8, plate(flat * 0.8, -thick, 0.03)), (flat + over * 0.55, plate(flat + over * 0.55, -thick, 0.03))], at)


def iron_cross(c, z, size, at=(0, 0)):
    """Մուգ մետաղյա խաչ՝ լայնացող ծայրերով, գնդի վրա։"""
    t = size * 0.045
    c.box("cross", *at, t * 2, t * 2, z - 0.5, z + size)
    c.box("cross", *at, t * 1.8, size * 0.5, z + size * 0.62, z + size * 0.62 + t * 2)
    for u, h, su, sh in ((0, size, 0.17, 0.05), (size * 0.25, size * 0.665, 0.05, 0.17), (-size * 0.25, size * 0.665, 0.05, 0.17)):
        c.box("cross", at[0], at[1] + u, t * 2.2, size * su, z + h - size * sh / 2, z + h + size * sh / 2)
    c.solid["cross"].append(f"sphere({n(size * 0.085)},segs=10,rings=6,at=({n(at[0])},{n(at[1])},{n(z + size * 0.12)}))")


def portal(c, a, t, u, w, h, at=(0, 0)):
    """Փոքր կամարաձև մուտք՝ աստիճանավոր շրջանակով։"""
    x, y = spot(a, t, u, at)
    c.cuts["walls"].append(c._slot(x, y, 0.15, a, w, h, 0.7))
    c.solid["wood"].append(c._slot(x, y, 0.1, a, w + 0.06, h + 0.08, 0.95, front=-0.55))
    c.solid["trim"].append(f"({c._slot(x, y, 0, a, w + 1.0, h + 0.55, 0.1, front=0.3)} | cut({c._slot(x, y, -0.5, a, w, h + 0.65, 0.6, front=1)}))")
    k, top = w / 2, h + 0.75
    front(c, "trim", [(-k - 0.9, top - 0.5), (-k - 0.9, top), (-k - 0.2, top), (-k - 0.2, top + 0.45), (-k * 0.5, top + 0.45), (-k * 0.5, top + 0.9), (k * 0.5, top + 0.9), (k * 0.5, top + 0.45), (k + 0.2, top + 0.45), (k + 0.2, top), (k + 0.9, top), (k + 0.9, top - 0.5), (k + 0.55, top - 0.5), (k + 0.55, top - 0.22), (-k - 0.55, top - 0.22), (-k - 0.55, top - 0.5)][::-1], x, y, 0, a, 0.36)


def hooded(c, a, t, at, w, top, deep, windows, cap):
    """Եռանկյուն խորշ՝ պատուհաններով, վերևում՝ քարե փոքր ճակտոն։ `windows`՝ (ներքև, բարձրություն)։"""
    x, y = spot(a, t, 0, at)
    c.niche(x, y, a, w, top, deep)
    turn = math.degrees(math.atan2(deep, w / 2))
    for s in (-1, 1):
        for z, h in windows:
            c.window(*spot(a, t - deep * 0.68, s * w * 0.16, at), z, a - s * turn, 0.62, h, False, depth=0.4)
    k = w * 0.42
    front(c, "trim", [(-k, 0), (k, 0), (0, cap)], x, y, top + 0.35, a, 0.35)
    front(c, "roof", [(-k - 0.3, -0.05), (-k + 0.25, -0.05), (0, cap - 0.12), (k - 0.25, -0.05), (k + 0.3, -0.05), (0, cap + 0.22)], x, y, top + 0.35, a, 0.6)

# Ինչ է անում այս ֆայլը. ընդհանուր մասեր. օգտագործում են lusavorich.py-ը և lusavorich_front.py-ը։
