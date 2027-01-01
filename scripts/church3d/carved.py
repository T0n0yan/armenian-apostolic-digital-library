"""Քանդակված քարեր՝ արձանագրություն, խաչազարդ սալ, հավերժության նշան, վեցանկյուն հյուսվածք, պատվանդանով խաչքար։
Կետերը պատին նայողի աջ և վեր են, մետրով։ Արձանագրությունների գծերը տառ չեն, միայն ցույց են տալիս՝ որտեղ գիր կա։"""
import math

from church_details import front, khachkar_cross, order
from church_kit import rad
from folded_roof import khachkar
from ornaments import bar, box2, circle, loop

R = "relief"


def writing(c, part, x0, x1, top, rows, at, a, out=0.05, size=0.13):
    """Արձանագրության տողեր՝ տարբեր երկարության կարճ գծերով։"""
    seed = 7
    for row in range(rows):
        x, z = x0, top - row * size * 1.45
        while x < x1 - 0.06:
            seed = seed * 16807 % 2147483647
            end = min(x1, x + 0.09 + 0.16 * (seed % 1000) / 1000)
            bar(c, part, x, z - size, end, z, at, a, out)
            x = end + 0.055


def ogee(w, h, x=0.0, z=0.0):
    """Սրածայր կամարով պատուհանիկի եզրագիծը։"""
    k = w / 2
    return [(x - k, z), (x + k, z), (x + k, z + h - w * 0.62), (x + k * 0.86, z + h - w * 0.36), (x + k * 0.5, z + h - w * 0.16), (x, z + h), (x - k * 0.5, z + h - w * 0.16), (x - k * 0.86, z + h - w * 0.36), (x - k, z + h - w * 0.62)]


def panel(c, x, z, w, h, at, a, plate="stone_plate", edge="braid", base=0.05):
    """Պատի մեջ դրված խաչազարդ սալ՝ հյուսկեն եզրով, կամարի տակ՝ խաչ։"""
    front(c, edge, box2(x - w / 2, z, x + w / 2, z + h), *at, a, base)
    iw, ih = w * 0.66, h * 0.84
    front(c, plate, ogee(iw, ih, x, z + h * 0.07), *at, a, base + 0.015)
    if w > 0.55:  # փոքր սալին եզրագիծը չի երևում, միայն ծանրացնում է
        loop(c, R, ogee(iw + 0.06 * w + 0.03, ih + 0.05 * h, x, z + h * 0.05), ogee(iw, ih, x, z + h * 0.07), at, a, base + 0.05)
    tall = min(ih * 0.84, iw * 1.5)
    front(c, R, [(x + px, z + h * 0.1 + pz) for px, pz in khachkar_cross(tall)], *at, a, base + 0.06)


def eternity(c, part, r, x, z, at, a, out=0.1, arms=6):
    """Հավերժության նշանը՝ պտտվող թերթերով։"""
    step = 360 / arms
    polar = lambda k, t: (x + k * r * math.cos(rad(t)), z + k * r * math.sin(rad(t)))
    for i in range(arms):
        ks = (0.14, 0.4, 0.7, 1.0)
        points = [polar(k, i * step + 62 * k) for k in ks] + [polar(k, i * step + 62 * k + step * 0.68) for k in ks[::-1]]
        front(c, part, order(points), *at, a, out)
    loop(c, part, circle(r * 1.2, x, z, 18), circle(r * 1.05, x, z, 18), at, a, out * 0.8)


def strip(c, part, p, q, wide, at, a, out):
    """Նեղ գոտի երկու կետի միջև։"""
    dx, dz = q[0] - p[0], q[1] - p[1]
    k = wide / 2 / math.hypot(dx, dz)
    front(c, part, order([(p[0] - dz * k, p[1] + dx * k), (q[0] - dz * k, q[1] + dx * k), (q[0] + dz * k, q[1] - dx * k), (p[0] + dz * k, p[1] - dx * k)]), *at, a, out)


def knot(c, part, r, x, z, at, a, sides=6, out=0.1):
    """Հյուսված աստղ բազմանկյուն շրջանակի մեջ. վեց կողմով՝ Շողակաթի ճակատինը։"""
    loop(c, part, circle(r, x, z, sides, 30), circle(r * 0.86, x, z, sides, 30), at, a, out)
    tip = circle(r * 0.9, x, z, sides, 30)
    for i in range(sides):
        strip(c, part, tip[i], tip[(i + 2) % sides], r * 0.13, at, a, out * 0.7 + 0.006 * i)


def standing(c, x, y, w, h, a, foot=0.5, stone="base", part="braid", plate="stone_plate", z=0.0):
    """Պատվանդանի վրա կանգնած խաչքար՝ քիվով, ներքևում՝ հավերժության նշան։"""
    turn = a % 180 == 0
    deep, wide = 0.75, w + 0.3
    c.box(stone, x, y, *((deep, wide) if turn else (wide, deep)), z - 0.15, z + foot)
    khachkar(c, x, y, z + foot, w, h, a, part, plate)
    at = (x, y, z + foot)
    front(c, part, box2(-w / 2 - 0.05, h - 0.16, w / 2 + 0.05, h + 0.08), *at, a, 0.2, 0.28)
    for u in (-0.3 * w, 0, 0.3 * w):
        front(c, R, circle(0.055 * w + 0.02, u, h - 0.04, 8), *at, a, 0.23)

# Ինչ է անում այս ֆայլը. քանդակված քարերի հավաքածու. օգտագործում են վանքերի բոլոր նոր մոդելները։
