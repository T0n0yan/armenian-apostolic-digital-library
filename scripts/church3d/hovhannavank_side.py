"""Հովհաննավանքի գավիթը՝ տասներկու սյունով երդիկով, և հյուսիսի հին բազիլիկը։"""
from carved import panel
from church_details import band, front, pitched
from church_kit import rect
from ornaments import bar, box2, circle, frame
from vank import gabled_hall, lantern, portal, slit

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
    c.steps(rect(0, y, 2 * HX, 2 * HY), 2, 0.25, 0.4)
    gabled_hall(c, 0, y, HX, HY, 7.7, 3.4, part, ribs=1.4)
    c.drum("trim", 3.6, 12, 9.5, 11.0, 0, y)
    lantern(c, (0, y), 10.9, 3.15, 12, 2.7, 3.7, size=1.2, col=0.24)
    west = (0, y - HY)
    here = (*west, 0)
    portal(c, west, -90, 0, ((3.1, 4.5, 0.34, 0.26, "relief"),), (1.5, 2.75), 0.2, part)
    front(c, "braid", [(x, z) for x, z in circle(1.18, 0, 3.15, 20)[:11]], *here, -90, 0.06)
    frame(c, "braid", box2(-2.05, 0.2, 2.05, 5.3), 0.3, here, -90, 0.12)
    front(c, "trim", box2(-2.6, 5.75, 2.6, 6.0), *here, -90, 0.3)
    twin(c, west, -90, 0, 6.05, 0.95, 1.75, part)
    band(c, "braid", *west, 7.1, -90, 2.75, 0.42, 0.22, 15)
    for s in (-1, 1):
        bar(c, "braid", s * 1.58 - 0.21, 6.0, s * 1.58 + 0.21, 7.1, here, -90, 0.22)
        bar(c, "relief", s * 2.35 - 0.55, 7.05, s * 2.35 + 0.55, 7.25, here, -90, 0.2)
        for u in (4.1, 6.4):  # կույր կամարներ՝ բարձր և ցածր
            band(c, "relief", west[0] + s * u, west[1], 5.2, -90, 1.7, 0.2, 0.14)
            for k in (-0.95, 0.95):
                bar(c, "relief", s * u + k - 0.1, 0.5, s * u + k + 0.1, 5.2, here, -90, 0.12)
    for u, z in ((-4.1, 1.4), (4.1, 1.4), (6.4, 1.6)):
        panel(c, u, z, 0.85, 1.7, here, -90)
    south, north = (HX, y), (-HX, y)
    twin(c, south, 0, 5.4, 1.3, 0.75, 2.0, part)
    slit(c, south, 0, -0.3, 5.0, 0.4, 1.7, part)
    for a, at, places in ((180, north, (5.0, 7.2)), (0, south, (-6.9,))):
        for u in places:
            sign = -1 if a == 180 else 1
            band(c, "relief", at[0], at[1] + sign * u, 5.0, a, 1.5, 0.18, 0.14)
            for k in (-0.84, 0.84):
                bar(c, "relief", u + k - 0.09, 0.5, u + k + 0.09, 5.0, (*at, 0), a, 0.12)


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
    slit(c, west, -90, 0, 3.3, 0.32, 1.0, part)
    slit(c, (x, 10.3), 90, 0, 2.9, 0.34, 1.2, part)
    for u in (-6, 0, 6):
        slit(c, (x - 2.7, -3.4), 180, u, 2.9, 0.32, 1.1, part)

# Ինչ է անում այս ֆայլը. Հովհաննավանքի գավիթն ու բազիլիկը. կանչում է hovhannavank.py-ը։
