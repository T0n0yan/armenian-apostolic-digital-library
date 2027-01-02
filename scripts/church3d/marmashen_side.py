"""Մարմաշենի հարավի փոքր եկեղեցին և հյուսիսի կիսավեր եկեղեցին։"""
import math

from arches import blind_arches
from carved import panel
from church_details import along, front, lean, order, pitched
from church_kit import rect
from ornaments import bar, box2, frame
from vank import corner, crossed, niches, portal, round_drum, slit
from weave import shaft

SX, SY, HX, HY = 16.1, 7.1, 3.7, 5.75  # հարավի եկեղեցու կենտրոնը և կես չափերը
NX, NY, NHX, NHY = -15.8, 2.6, 6.05, 8.7  # հյուսիսի ավերված եկեղեցին


def chapel(c):
    wall, at = "aged_south", (SX, SY)
    c.steps(rect(SX, SY, 2 * HX, 2 * HY), 1, 0.35, 0.3)
    crossed(c, at, wall, 2.4, HY, HX, 6.3, 1.75, half_x=2.3, ribs=0.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner(c, at, wall, sx, sy, 2.3, HX, 2.2, HY, 5.7, 4.9, 0.7)
    c.box(wall, SX, SY, 4.3, 4.3, 6, 8.3)
    round_drum(c, at, 2.05, 7.8, 11.0, 3.0, wall, 24, 0.28, 20, every=90, window=(0.28, 0.9), size=1.1, roof="roof_red")
    west, a = (SX, SY - HY), -90
    here = (*west, 0)
    portal(c, west, a, 0, ((1.95, 2.85, 0.14, 0.26, "trim"), (1.65, 2.7, 0.16, 0.14, "relief")), (1.05, 2.35), 0.0, wall, arched=True)
    for s in (-1, 1):
        for u in (0.72, 0.92):
            shaft(c, west, a, s * u, 0.0, 1.9, 0.08, cap=0.2)
    slit(c, west, a, 0, 3.9, 0.26, 1.0, wall, False)
    frame(c, "relief", box2(-0.42, 3.55, 0.42, 5.3), 0.24, here, a, 0.09)
    panel(c, 0, 5.6, 0.5, 0.85, here, a)
    for at_, turn in (((SX, SY + HY), 90), ((SX + HX, SY), 0), ((SX - HX, SY), 180)):
        slit(c, at_, turn, 0, 4.1, 0.28, 1.0, wall, False)
    for u in (-2.9, 2.9):
        slit(c, (SX, SY + HY), 90, u, 2.3, 0.25, 0.6, wall, False)


def ruin(c):
    """Կանգուն է արևելյան պատը՝ խորանով, կողքի պատերը աստիճանաբար ցածրանում են դեպի արևմուտք։"""
    wall = "aged_ruin"
    c.prism("base", rect(NX, NY, 2 * NHX, 2 * NHY)(0.4), -0.5, 0.05)
    east = NY + NHY
    c.box(wall, NX, east - 1.7, 2 * NHX, 3.4, 0, 6.9)
    pitched(c, 3.6, 7.9, 1.7, east - 3.0, east, "y", NX, 0.12, 0.12, 0.2, "trim", wall, ribs=0.9)
    for s in (-1, 1):
        along(c, wall, order([(NX + s * 3.5, 6), (NX + s * NHX, 6), (NX + s * NHX, 6.9), (NX + s * 3.5, 7.9)]), east - 3.2, east)
        lean(c, (NX + s * 3.5, 7.95), (NX + s * (NHX + 0.18), 6.95), east - 3.3, east + 0.1, 0.9)
        # պատի պատռված վերին եզրը
        edge = [(-NHY, 0), (east - NY - 3.2, 0), (east - NY - 3.2, 7.4), (4.3, 7.0), (4.0, 6.1), (2.6, 5.7), (2.2, 4.3), (0.6, 4.0), (0.1, 2.7), (-2.2, 2.3), (-2.9, 1.3), (-5.2, 1.0), (-5.6, 0.6), (-NHY, 0.5)]
        if s < 0:
            edge = [(y - (1.6 if 0 < z < 7.2 and y > -5 and y < 4.4 else 0), z * (0.9 if z < 7.2 else 1)) for y, z in edge]
        x0, x1 = sorted((NX + s * NHX, NX + s * (NHX - 1.1)))
        along(c, wall, order([(NY + y, z) for y, z in edge]), x0, x1, "x")
        c.box(wall, NX + s * 3.0, NY + 3.6, 1.1, 1.3, 0, 6.6 if s > 0 else 4.4)  # կանգուն մնացած մույթերը
        c.box("trim", NX + s * 3.0, NY + 3.6, 1.4, 1.6, 5.2 if s > 0 else 3.6, 5.5 if s > 0 else 3.9)
    c.box(wall, NX, NY - NHY + 0.5, 2 * NHX, 1.0, 0, 0.55)
    inside = (NX, east - 3.4)
    c.cuts[wall].append(c._slot(*inside, 0.5, -90, 4.3, 6.4, 2.2))  # խորանը՝ բաց ներսից
    for s in (-1, 1):
        c.cuts[wall].append(c._slot(NX + s * 4.1, east - 3.4, 0.4, -90, 1.5, 4.0, 1.8))
    front(c, "trim", [(r * math.cos(math.radians(k)), 4.75 + r * math.sin(math.radians(k))) for r, ks in ((2.5, range(0, 181, 15)), (2.17, range(180, -1, -15))) for k in ks], *inside, 0, -90, 0.12)
    face = (NX, east)
    blind_arches(c, face, 90, [-5.8, -4.0, -1.75, 1.75, 4.0, 5.8], 4.9, 0.3, 0.085)
    niches(c, face, 90, (-2.9, 2.9), 1.3, 5.2, 0.8, 0.3, hood=False, part=wall)
    slit(c, face, 90, 0, 3.3, 0.4, 1.7, wall, False)
    frame(c, "trim", box2(-0.5, 3.0, 0.5, 5.3), 0.14, (*face, 0), 90, 0.1)
    for u in (-4.9, 4.9):
        slit(c, face, 90, u, 2.6, 0.22, 0.8, wall, False)
    bar(c, "trim", -NHX, 6.55, -3.7, 6.75, (*face, 0), 90, 0.12)
    bar(c, "trim", 3.7, 6.55, NHX, 6.75, (*face, 0), 90, 0.12)

# Ինչ է անում այս ֆայլը. Մարմաշենի հարավի փոքր եկեղեցին և հյուսիսի ավերակը. կանչում է marmashen.py-ը։
