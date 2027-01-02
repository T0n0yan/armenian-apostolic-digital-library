"""Հովհաննավանքի գավիթը՝ տասներկու սյունով երդիկով, և հյուսիսի հին բազիլիկը։"""
import math

from carved import panel
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2, circle, frame, loop
from vank import gabled_hall, lantern, portal, slit, spot
from weave import arch_path, eyebrow, shaft, teeth, weave

HX, HY = 9.3, 8.4


def twin(c, at, a, u, z, w, h, part):
    """Զույգ բացվածք՝ մեջտեղում սյունով։"""
    here = (*at, 0)
    for s in (-1, 1):
        slit(c, at, a, u + s * (w / 2 + 0.14), z, w, h, part, False)
    bar(c, "trim", u - 0.13, z, u + 0.13, z + h * 0.72, here, a, 0.12)
    bar(c, "relief", u - 0.26, z + h * 0.66, u + 0.26, z + h * 0.8, here, a, 0.16)


def gavit(c, east):
    y, part = east - HY, "tuff_gavit"
    for d, z0, z1 in ((0.6, -0.4, 0.0), (0.25, 0.0, 0.4)):
        c.prism("base", rect(0, y, 2 * HX, 2 * HY)(d), z0, z1)
    gabled_hall(c, 0, y, HX, HY, 7.7, 3.4, part, ribs=1.0)
    c.drum("trim", 3.6, 12, 9.5, 11.0, 0, y)
    lantern(c, (0, y), 10.9, 3.15, 12, 2.7, 3.7, size=1.2, col=0.24)
    west = (0, y - HY)
    gavit_door(c, west, -90, part)
    gavit_window(c, west, -90, part)
    here = (*west, 0)
    for s in (-1, 1):
        for i, u in enumerate((4.1, 6.15, 8.0)):  # կույր կամարաշարը
            top = (5.3, 4.9, 4.5)[i]
            w = 1.75 if i < 2 else 1.5
            for k, out in ((0, 0.16), (0.3, 0.09)):
                band(c, "relief", west[0] + s * u, west[1], top, -90, w - k, 0.15, out, 15)
            for side in (-1, 1):  # դռան կողմի կամարը սյուն չունի, քիվից կախված ծաղիկով է վերջանում
                shaft(c, west, -90, s * u + side * (w / 2 + 0.07), top - 0.5 if i == 0 and side == -s else 0.4, top, 0.09, "relief", 0.2)
    for u, z, w, h in ((-3.05, 1.5, 0.75, 1.5), (3.05, 1.5, 0.75, 1.5), (3.05, 3.15, 0.65, 0.75), (-3.05, 3.15, 0.55, 0.7), (4.1, 1.2, 0.85, 1.7), (-4.1, 1.2, 0.85, 1.7), (6.15, 1.5, 0.7, 1.2)):
        panel(c, u, z, w, h, here, -90)
    south, north = (HX, y), (-HX, y)
    twin(c, south, 0, 5.4, 1.3, 0.75, 2.0, part)
    for u in (4.95, 5.85):
        band(c, "trim", *spot(south, 0, u), 2.93, 0, 0.8, 0.12, 0.13, 18)
    bar(c, "trim", 4.3, 1.08, 6.5, 1.28, (*south, 0), 0, 0.2)
    slit(c, south, 0, -0.3, 5.0, 0.36, 1.7, part, False)
    frame(c, "trim", box2(-0.68, 4.85, 0.08, 6.9), 0.16, (*south, 0), 0, 0.12)
    for z0, z1, w in ((6.55, 6.75, 0.75), (6.98, 7.12, 0.66)):
        bar(c, "trim", -0.3 - w, z0, -0.3 + w, z1, (*south, 0), 0, 0.17)
    for a, at, places in ((180, north, (5.0, 7.2)), (0, south, (-6.9,))):
        for u in places:
            for k, out in ((0, 0.16), (0.3, 0.09)):
                band(c, "relief", *spot(at, a, u), 5.0, a, 1.55 - k, 0.15, out, 15)
            for k in (-0.85, 0.85):
                shaft(c, at, a, u + k, 0.4, 5.0, 0.09, "relief", 0.2)
    eyebrow(c, north, 180, 2.6, 4.8, 0.32, 1.6, part, 0.24, 0.15)
    for k in (-1.6, 1.6):
        c.box("base", west[0] + k * 2.6, west[1] - 1.3, 1.9, 0.5, 0, 0.5)  # դռան մոտի քարե նստարանները


def gavit_door(c, at, a, part):
    """Գավթի շքամուտքը՝ վարդյակներով ծածկված վարդագույն դաշտ, սյուներով շրջանակ, ծանր քիվ, հարթ թեմփան։"""
    here = (*at, 0)
    c.cuts["pink_plate"].append(c._slot(*at, 0, a, 2.5, 4.4, 0.5))
    front(c, "pink_plate", box2(-2.0, 0.3, 2.0, 5.5), *here, a, 0.07)
    for w, out, r in ((2.1, 0.16, 0.1), (2.42, 0.2, 0.11)):
        for s in (-1, 1):
            shaft(c, at, a, s * w, 0.3, 5.5, r, "relief", 0.28)
        bar(c, "relief", -w, 5.45, w, 5.6, here, a, out)
    for z0, z1, w, out in ((5.62, 5.78, 2.6, 0.24), (5.78, 5.98, 2.75, 0.38)):
        bar(c, "trim", -w, z0, w, z1, here, a, out)
    for i in range(13):
        for k in range(17):  # վարդյակների ցանցը՝ կամարից դուրս
            u, z = -1.8 + 0.3 * i, 0.6 + 0.3 * k
            if (abs(u) > 1.68) if z < 3.2 else math.hypot(u, z - 3.15) > 1.68:
                loop(c, "relief", circle(0.12, u, z, 8), circle(0.07, u, z, 8), here, a, 0.1)
    portal(c, at, a, 0, ((2.9, 4.6, 0.16, 0.2, "relief"), (2.6, 4.45, 0.13, 0.12, "relief"), (2.34, 4.32, 0.12, 0.16, "relief")), (1.5, 2.75), 0.2, part, leaf=False)
    for s in (-1, 1):
        for u in (1.0, 1.24, 1.46):
            shaft(c, at, a, s * u, 0.3, 3.15, 0.085, "relief", 0.22)
    front(c, "pink_smooth", [(x, z) for x, z in circle(1.14, 0, 3.15, 24)[:13]], *here, a, 0.05)
    bar(c, "relief", -0.95, 2.95, 0.95, 3.15, here, a, 0.1)
    weave(c, "relief", [(-0.9, 3.05), (0.9, 3.05)], 0.14, 0.14, here, a, 0.13, 0.016)
    c.solid["wood"].append(c._slot(*spot(at, a, -0.38), 0.23, a, 0.7, 2.7, 0.5, False, front=-0.22))
    panel(c, -0.38, 1.1, 0.42, 1.1, here, a, "wood", "wood", -0.2)
    c.box("base", at[0], at[1] - 0.6, 2.4, 1.0, -0.1, 0.22)


def gavit_window(c, at, a, part):
    """Գավթի մեծ պատուհանը՝ քանդակազարդ խոյակով սյուն, աստիճանաձև բարձակներ, ատամնավոր լայն կամար, դրսից՝ հարթ գլան։"""
    here = (*at, 0)
    for s in (-1, 1):
        slit(c, at, a, s * 0.56, 6.1, 0.85, 1.45, part, False)
        for z0, z1, w in ((7.15, 7.55, 0.3), (6.95, 7.2, 0.2), (6.1, 6.6, 0.18)):  # եզրերի բարձակները
            bar(c, "tuff_dark", s * 1.02 - (w if s > 0 else 0), z0, s * 1.02 + (0 if s > 0 else w), z1, here, a, 0.08)
    front(c, "tuff_dark", [(x, 7.5 + z) for x, z in circle(1.06, 0, 0, 24)[:13]], *here, a, 0.05)
    shaft(c, at, a, 0, 6.05, 7.5, 0.14, "relief", 0.16)
    for z0, w in ((7.12, 0.2), (7.24, 0.26), (7.36, 0.31)):
        bar(c, "relief", -w, z0, w, z0 + 0.13, here, a, w)
    teeth(c, "relief", arch_path(2.5, 7.45, 6.05), 0.38, 0.19, here, a, 0.13, 3)
    band(c, "relief", *at, 7.45, a, 2.92, 0.17, 0.26, 12)
    band(c, "relief", *at, 7.45, a, 3.26, 0.1, 0.18, 12)
    for s in (-1, 1):
        for k, out in ((1.545, 0.26), (1.68, 0.18)):
            bar(c, "relief", s * k - 0.07, 7.2, s * k + 0.07, 7.46, here, a, out)
        bar(c, "relief", s * 2.05 - 0.6, 7.2, s * 2.05 + 0.6, 7.36, here, a, 0.24)
        bar(c, "relief", s * 1.55 - 0.08, 6.0, s * 1.55 + 0.08, 7.2, here, a, 0.1)


def basilica(c):
    """Հյուսիսի հին եկեղեցին (4-րդ դարի հիմքով) և նրա արևմտյան կցված սենյակը՝ կարմիր թիթեղե տանիքներով։"""
    x, part = -11.9, "mixed_old"
    c.box(part, x, -3.4, 5.4, 27.4, 0, 5.0)
    pitched(c, 2.7, 5.0, 1.5, -17.1, 10.3, "y", x, 0.25, 0.2, 0.14, None, part, roof="metal")
    c.box(part, x - 0.4, -20.0, 6.0, 6.2, 0, 6.0)
    pitched(c, 3.1, 6.0, 1.7, -15.3, -9.0, "x", -20.0, 0.3, 0.2, 0.14, None, part, roof="metal")
    west = (x - 0.4, -23.1)
    c.cuts[part].append(c._slot(*west, 0.1, -90, 1.2, 2.1, 0.4, False))
    c.solid["wood"].append(c._slot(*west, 0.08, -90, 1.24, 2.14, 0.55, False, front=-0.25))
    frame(c, "trim", box2(-0.6, 0.1, 0.6, 2.2), 0.2, (*west, 0), -90, 0.08)
    for u in (-0.2, 0.2):
        bar(c, "trim", u - 0.03, 0.25, u + 0.03, 2.0, (*west, 0), -90, -0.2)
    front(c, "trim", box2(-0.95, 2.3, 0.95, 2.55), *west, 0, -90, 0.12)
    eyebrow(c, west, -90, 0, 3.3, 0.32, 1.0, part, 0.2, 0.16)
    eyebrow(c, (x, 10.3), 90, 0, 2.9, 0.34, 1.2, part, 0.2, 0.16)
    eyebrow(c, (x - 3.4, -20.0), 180, 0.5, 3.0, 0.32, 1.0, part, 0.2, 0.16)
    for u in (-6, 0, 6):
        eyebrow(c, (x - 2.7, -3.4), 180, u, 2.9, 0.32, 1.1, part, 0.2, 0.16)

# Ինչ է անում այս ֆայլը. Հովհաննավանքի գավիթն ու բազիլիկը. կանչում է hovhannavank.py-ը։
