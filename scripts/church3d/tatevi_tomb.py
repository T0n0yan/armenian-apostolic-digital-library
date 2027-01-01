"""Տաթևի քանդակազարդ դամբարանը հարավային պատի տակ և արևելյան խորշերի գլխի զարդերը (Wikimedia Commons-ի լուսանկարներից)։"""
import math

from carved import panel, writing
from church_details import front, pitched
from church_kit import rad
from folded_roof import khachkar
from ornaments import bar, box2, circle, loop

T, R = "aged_low", "relief"


def tomb(c, x):
    """Գրիգոր Տաթևացու դամբարանը՝ երկթեք տանիքով, պատերին՝ խաչերի շարք, հյուսկեն գոտիներ և արձանագրություն։"""
    half, y0, y1, eave = 0.85, 0.5, 2.9, 2.0
    mid = x + 1.9 + half
    c.box(T, mid, (y0 + y1) / 2, 2 * half, y1 - y0, 0, eave)
    c.box("base", mid, (y0 + y1) / 2, 2 * half + 0.2, y1 - y0 + 0.2, -0.5, 0.22)
    pitched(c, half, eave, 0.95, y0, y1, mid=mid, over=0.14, out=0.1, thick=0.12, edge="trim", wall=T, ribs=0.45)
    west, south = ((mid, y0, 0), -90, half), ((mid + half, (y0 + y1) / 2, 0), 0, (y1 - y0) / 2)
    for (at, a, k), count in ((west, 3), (south, 5)):
        if a:  # հարավային կողմի գիրը շատ մանր է
            writing(c, R, -k + 0.1, k - 0.1, 0.58, 1, at, a, 0.04, 0.2)
        for z in (0.7, 1.72):
            front(c, "braid", box2(-k, z, k, z + 0.16), *at, a, 0.06)
        wide = 2 * k / count
        for i in range(count):
            panel(c, -k + wide * (i + 0.5), 0.9, wide * 0.84, 0.76, at, a, base=0.03)
    at, a = west[0], -90
    panel(c, 0, 1.94, 0.46, 0.7, at, a, base=0.03)
    for s in (-1, 1):
        loop(c, R, circle(0.13, s * 0.42, 2.13, 8), circle(0.08, s * 0.42, 2.13, 8), at, a, 0.07)
        bar(c, R, s * 0.78 - 0.05, 0.22, s * 0.78 + 0.05, 1.98, at, a, 0.09)
    for y in (y0 + 0.25, y1 - 0.6):  # տանիքի երկու փոքր տաղավարիկը
        c.drum("trim", 0.2, 6, 2.85, 3.2, mid, y)
        c.columns(mid, y, 0.13, 6, 3.15, 3.5, 0.035, "trim", 30, 6)
        c.cone("roof", 0.24, 6, 3.46, 0.42, mid, y)


def niche_tops(c, east):
    """Արևելյան խորշերի գլխին՝ արևի սկավառակ, փակող քարին՝ վահան, կամարի մեջ՝ խեցու ճառագայթներ։"""
    for u in (-2.75, 2.75):
        at, a = (0, east, 0), 90
        for i in range(8):
            t = 45 * i
            p = lambda r, d: (u + r * math.cos(rad(t + d)), 7.9 + r * math.sin(rad(t + d)))
            front(c, R, [p(0.52, -12), p(0.68, 0), p(0.52, 12)], *at, a, 0.08)
        front(c, R, [(u - 0.17, 7.22), (u, 6.98), (u + 0.17, 7.22), (u + 0.17, 7.4), (u - 0.17, 7.4)], *at, a, 0.24)
        for s in (-1, 1):
            loop(c, R, circle(0.16, u + s * 1.25, 6.62, 8), circle(0.09, u + s * 1.25, 6.62, 8), at, a, 0.1)


def yard(c):
    """Բակի երեք խաչքարը՝ Գավազանի մոտ։"""
    for i, (w, h) in enumerate(((0.7, 1.6), (0.6, 1.3), (0.75, 1.75))):
        khachkar(c, 13.6 + 1.0 * i, -9.95, -0.45, w, h + 0.3, -90)

# Ինչ է անում այս ֆայլը. Տաթևի դամբարանն ու մանր քանդակները. կանչում է tatevi.py-ը։
