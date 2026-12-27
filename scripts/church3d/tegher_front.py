"""Տեղերի վանքի արևմտյան ճակատը՝ շքամուտքը և վերևի խաչքարերը։ Տեղերն ու չափերը տիրոջ լուսանկարից են (2026-12-27)։"""
import math

from church_details import front, khachkar_cross
from church_kit import p3, rad

# (x, ներքևը, բարձրությունը, տեսակը). x՝ մեջտեղից աջ՝ պատին նայողի համար
CROSSES = (
    (0.0, 6.7, 0.47, ""), (1.06, 6.7, 0.47, ""),
    (-1.72, 5.74, 0.88, ""), (-0.69, 5.84, 0.74, "frame"), (-0.08, 5.84, 0.74, "frame"), (0.5, 5.84, 0.74, "frame red"), (1.6, 5.84, 0.78, ""),
    (-3.02, 5.72, 0.42, ""), (2.84, 5.8, 0.4, ""),
    (-1.4, 4.94, 0.75, "arch"), (-0.87, 4.96, 0.76, ""), (-0.39, 4.92, 0.83, ""), (0.13, 4.96, 0.71, "red"), (0.65, 4.92, 0.62, "arch red"), (1.29, 4.97, 0.73, "arch"), (1.94, 4.96, 0.73, ""),
    (2.2, 3.94, 0.42, ""),
)


def khachkar(c, x, y, z, a, h, part="khach"):
    """Խաչքանդակ պատի մեջ՝ խաչը և տակի արմավենու ճյուղերը։"""
    front(c, part, khachkar_cross(h), x, y, z, a, 0.05)
    if h > 0.6:
        w = h * 0.36
        for s in (-1, 1):
            front(c, part, [(s * px * w, pz * h) for px, pz in ((0.3, 0.0), (0.8, 0.03), (1.0, 0.15), (1.0, 0.34), (0.88, 0.2), (0.7, 0.1), (0.3, 0.06))], x, y, z, a, 0.045)


def outline(w, spring, top, steps=5):
    """Սրածայր կամարի ուրվագիծը (երկու շրջանի աղեղ)՝ ներքևից վեր և հետ։ `w`՝ լայնությունը, `spring`՝ կամարի սկիզբը, `top`՝ գագաթը։"""
    half, high = w / 2, top - spring
    r = (half * half + high * high) / (2 * half)
    right = [(half - r + r * math.cos(t), spring + r * math.sin(t)) for t in (math.asin(high / r) * i / steps for i in range(steps + 1))]
    return right + [(-px, pz) for px, pz in right[-2::-1]]


def portal(c, y):
    solid = lambda w, spring, top: [(-w / 2, 0.12), (w / 2, 0.12)] + outline(w, spring, top)
    front(c, "walls", solid(2.02, 2.2, 3.58), 0, y, 0, -90, 0.5, 0.42, cut=True)
    front(c, "base", solid(2.02, 2.2, 3.58), 0, y, 0, -90, 0.7, 0.42, cut=True)
    # կամարի լայն շրջանակը
    front(c, "trim", outline(2.72, 2.2, 3.98) + outline(2.0, 2.2, 3.56)[::-1], 0, y, 0, -90, 0.12)
    front(c, "khach", outline(2.2, 2.2, 3.7) + outline(1.94, 2.2, 3.52)[::-1], 0, y, 0, -90, 0.17)
    # քանդակազարդ ուղղանկյուն շրջանակը
    for part, x0, x1, top, out in (("trim", 1.56, 1.86, 4.45, 0.1), ("knot", 1.6, 1.82, 4.39, 0.16)):
        for s in (-1, 1):
            front(c, part, [(s * x0, 0.24), (s * x1, 0.24), (s * x1, top), (s * x0, top)], 0, y, 0, -90, out)
        front(c, part, [(-x1, top - (x1 - x0)), (x1, top - (x1 - x0)), (x1, top), (-x1, top)], 0, y, 0, -90, out + 0.004)
    for s in (-1, 1):  # սյունիկները՝ խարիսխով և խոյակով
        at = ",".join(p3(s * k, y - d, 1.2) for k, d in ((1.04, 0.02), (1.2, 0.07), (1.36, 0.07)))
        c.solid["trim"].append(f"cyl(0.075,1.8,segs=6,at=[{at}])")
        for z0, z1 in ((0.2, 0.42), (2.04, 2.24)):
            c.box("khach", s * 1.2, y - 0.05, 0.5, 0.26, z0, z1)
    # դուռը և վրան արձանագրության քարը
    inner = y + 0.42
    front(c, "walls", [(-0.98, 2.14)] + [(0.98, 2.14)] + outline(1.96, 2.2, 3.54), 0, inner, 0, -90, 0.06)
    for s in (-1, 1):
        c.box("trim", s * 0.84, inner - 0.02, 0.36, 0.2, 0.12, 2.16)
    c.box("wood", 0, inner + 0.02, 1.34, 0.1, 0.12, 2.16)
    for x in (-0.33, 0.33):
        for z0, z1 in ((0.3, 0.85), (0.97, 1.3), (1.42, 2.02)):
            c.box("panel", x, inner - 0.04, 0.44, 0.04, z0, z1)


def facade(c, y):
    c.colors["panel"], c.solid["panel"], c.cuts["panel"] = (0.33, 0.312, 0.30), [], []
    portal(c, y)
    for x, z, h, kind in CROSSES:
        part = "khach_red" if "red" in kind else "khach"
        khachkar(c, x, y, z, -90, h, part)
        w = h * 0.44
        if "frame" in kind:
            for s in (-1, 1):
                front(c, "trim", [(x + s * w, z - 0.05), (x + s * (w + 0.06), z - 0.05), (x + s * (w + 0.06), z + h + 0.09), (x + s * w, z + h + 0.09)], 0, y, 0, -90, 0.07)
            for low in (z - 0.08, z + h + 0.03):
                front(c, "trim", [(x - w, low), (x + w, low), (x + w, low + 0.06), (x - w, low + 0.06)], 0, y, 0, -90, 0.07)
        if "arch" in kind:
            curve = lambda r: [(x + r * math.cos(rad(30 * k)), z + h - w + 0.06 + r * math.sin(rad(30 * k))) for k in range(7)]
            front(c, "trim", [(x + w + 0.07, z - 0.04)] + curve(w + 0.07) + [(x - w - 0.07, z - 0.04), (x - w, z - 0.04)] + curve(w)[::-1] + [(x + w, z - 0.04)], 0, y, 0, -90, 0.07)
    front(c, "mortar", [(3.7, 2.25), (4.55, 2.25), (4.55, 2.68), (3.7, 2.68)], 0, y, 0, -90, 0.03)  # ցուցատախտակը

# Ինչ է անում այս ֆայլը. ավելացնում է Տեղերի վանքի շքամուտքը և խաչքարերը. կանչում է tegher.py-ը։
