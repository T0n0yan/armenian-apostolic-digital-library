"""Շողակաթի գավիթը՝ մեծ կամարով, հյուսածո գոտիներով, շթաքարե քիվով և խաչազարդ քարերով։"""
from carved import eternity, knot
from church_details import band, front, khachkar_cross, spread
from ornaments import bar, box2, circle, frame, loop, quatrefoil

P, R, HIGH, LEDGE = "mixed_porch", "relief", 6.5, 3.7


def front_wall(c, half, west, east):
    """Գավթի քառակուսի ծավալը. արևմուտքից բաց է կամարով, ներսում եկեղեցու դուռն է։"""
    mid, long = (west + east) / 2, east - west
    c.box(P, 0, mid, 2 * half, long + 0.1, 0, HIGH)
    c.box(P, 0, mid, 5.2, long, HIGH - 0.1, HIGH + 0.25)
    c.box("trim", 0, mid, 2 * half + 0.3, long + 0.3, HIGH - 0.12, HIGH + 0.08)
    c.cuts[P].append(f"box(6.6,{long - 1.9},4.9,at=(0,{mid + 0.1},2.65))")
    at = (0, west, 0)
    c.cuts[P].append(c._slot(0, west, 0.2, -90, 3.0, 4.6, 1.6))
    arch(c, at)
    for s in (-1, 1):
        wing(c, at, s)
        c.cuts[P].append(c._slot(s * half, mid, 1.1, 0 if s > 0 else 180, 0.8, 1.7, 2.6))
        band(c, R, s * half, mid, 2.38, 0 if s > 0 else 180, 0.8, 0.2, 0.07, 15)
    inner_door(c, east)


def arch(c, at):
    """Մեծ մուտքի շրջանակը՝ վանդակազարդ սյուներ, ոլորուն գոտի և կրկնակի կամար։"""
    a = -90
    for s in (-1, 1):
        front(c, "lattice", box2(s * 1.72 - 0.2, 0.25, s * 1.72 + 0.2, 3.3), *at, a, 0.07)
        bar(c, R, s * 2.02 - 0.07, 0.25, s * 2.02 + 0.07, 3.3, at, a, 0.14)
        for z in spread(0.5, 3.1, 0.22):  # ոլորուն սյան ակոսները
            front(c, R, [(s * 2.02 - 0.09, z), (s * 2.02 + 0.09, z + 0.1), (s * 2.02 + 0.09, z + 0.17), (s * 2.02 - 0.09, z + 0.07)], *at, a, 0.17)
        front(c, "braid", box2(s * 2.28 - 0.15, 0.25, s * 2.28 + 0.15, 3.3), *at, a, 0.06)
    band(c, "lattice", *at[:2], 3.3, a, 3.02, 0.38, 0.09, 15)
    band(c, R, *at[:2], 3.3, a, 3.8, 0.14, 0.15, 15)


def wing(c, at, s):
    """Մեծ կամարի կողքի պատը՝ պատուհան, շթաքարե քիվ, փոքր կամարի մեջ՝ խաչքար, և կլոր վարդյակ։"""
    a, x = -90, s * 3.85
    c.cuts[P].append(c._slot(x, at[1], 0.95, a, 0.84, 1.65, 1.5))
    c.solid["dark"].append(c._slot(x, at[1], 0.93, a, 0.9, 1.7, 0.55, front=-0.3))
    for thick, w, out, part in ((0.1, 0.86, 0.12, R), (0.26, 1.06, 0.07, "lattice")):
        band(c, part, x, at[1], 2.18, a, w, thick, out, 15)
        for t in (-1, 1):
            u = s * 3.85 + t * (w / 2 + thick / 2)
            front(c, part, box2(u - thick / 2, 0.95, u + thick / 2, 2.2), *at, a, out)
    front(c, "braid", box2(s * 5.25 - 0.14, 0.25, s * 5.25 + 0.14, 3.3), *at, a, 0.06)
    lo, hi = sorted((s * 1.98, s * 5.5))
    bar(c, R, lo, LEDGE - 0.14, hi, LEDGE + 0.08, at, a, 0.26)
    for i, u in enumerate(spread(lo + 0.16, hi - 0.16, 0.3)):  # շթաքարերի երկու շարքը
        front(c, R, [(u - 0.05, LEDGE - 0.42), (u + 0.05, LEDGE - 0.42), (u + 0.13, LEDGE - 0.2), (u + 0.13, LEDGE - 0.1), (u - 0.13, LEDGE - 0.1), (u - 0.13, LEDGE - 0.2)], *at, a, 0.15)
        front(c, R, circle(0.06, u, LEDGE - 0.44, 8), *at, a, 0.08)
    band(c, R, s * 4.0, at[1], LEDGE + 0.1, a, 1.7, 0.16, 0.12, 15)
    front(c, "braid", box2(s * 4.0 - 0.34, LEDGE + 0.08, s * 4.0 + 0.34, LEDGE + 0.72), *at, a, 0.07)
    front(c, R, [(s * 4.0 + px, LEDGE + 0.12 + pz) for px, pz in khachkar_cross(0.55)], *at, a, 0.11)
    for u in (s * 2.72, s * 5.2):
        front(c, R, box2(u - 0.3, LEDGE + 0.1, u + 0.3, LEDGE + 0.72), *at, a, 0.05)
        if abs(u) > 4:  # ծայրերում՝ վեցանկյուն հյուսված աստղը
            knot(c, R, 0.28, u, LEDGE + 0.41, at, a, 6, 0.1)
            continue
        loop(c, R, circle(0.28, u, LEDGE + 0.41), circle(0.23, u, LEDGE + 0.41), at, a, 0.1)
        if s > 0:  # աջում՝ ոլորուն շրջանը, ձախում՝ քառաթև հյուսվածքը
            eternity(c, R, 0.2, u, LEDGE + 0.41, at, a, 0.09, 8)
        else:
            front(c, R, quatrefoil(0.19, u, LEDGE + 0.41, 3), *at, a, 0.09)


def inner_door(c, east):
    """Եկեղեցու դուռը գավթի ներսում՝ ատամնազարդ կամարի տակ։"""
    at, a = (0, east - 0.95, 0), -90
    front(c, P, box2(-0.72, 0.2, 0.72, 2.5), *at, a, 0.04)
    for s in (-1, 1):
        x0, x1 = sorted((s * 0.01, s * 0.62))
        front(c, "wood", box2(x0, 0.2, x1, 2.4), *at, a, 0.08)
        for z in (0.35, 0.85, 1.35, 1.85):
            front(c, "panel", box2(x0 + 0.1, z, x1 - 0.1, z + 0.4), *at, a, 0.11)
        front(c, "braid", box2(s * 1.15 - 0.16, 0.2, s * 1.15 + 0.16, 3.2), *at, a, 0.1)
    band(c, "braid", *at[:2], 3.2, a, 1.98, 0.32, 0.1, 15)
    frame(c, R, box2(-0.72, 2.5, 0.72, 3.15), 0.08, at, a, 0.08)

# Ինչ է անում այս ֆայլը. Շողակաթի գավթի ճակատն ու քանդակները. կանչում է shoghakat.py-ը։
