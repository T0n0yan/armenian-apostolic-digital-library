"""Հաղարծինի եկեղեցիների չորս ճակատները՝ քար առ քար լուսանկարներից. շքամուտքեր, խաչքարեր, զույգ պատուհաններ, արևային ժամացույց։"""
import math

from carved import eternity, panel, writing
from church_details import band, front
from church_kit import rad
from folded_roof import khachkar
from ornaments import bar, box2, circle, frame, loop, rosette
from vank import niches, portal, recess, slit, spot
from weave import arch_path, eyebrow, shaft, teeth


def west_face(c, at, a):
    """Արևմտյան ճակատը՝ պատուհանը եռակի կամարով, կողքերին՝ քառաթև վարդյակներ, վերևում՝ երկու խաչքար։"""
    here = (*at, 0)
    portal(c, at, a, 0, ((2.5, 3.75, 0.16, 0.22, "trim"), (2.14, 3.55, 0.14, 0.12, "trim")), (1.35, 2.5), 0.2)
    for s in (-1, 1):
        shaft(c, at, a, s * 1.1, 0.2, 2.7, 0.1)
    frame(c, "relief", box2(-1.62, 0.15, 1.62, 4.55), 0.14, here, a, 0.1)
    frame(c, "relief", box2(-1.84, 0.1, 1.84, 4.78), 0.1, here, a, 0.18)
    bar(c, "stone_plate", -2.1, 4.9, 2.1, 5.08, here, a, 0.34)
    z = 6.3
    slit(c, at, a, 0, z, 0.34, 1.6, cap=False)
    for w, thick, out in ((0.44, 0.1, 0.08), (0.66, 0.1, 0.15), (0.9, 0.13, 0.1)):
        c.solid["trim"].append(f"({c._slot(*at, z - 0.3, a, w + 2 * thick, 1.9 + w / 2 + thick, 0.05, front=out)} | cut({c._slot(*at, z - 0.5, a, w, 2.1 + w / 2, 0.4)}))")
    bar(c, "trim", -0.75, z - 0.5, 0.75, z - 0.3, here, a, 0.22)
    for s in (-1, 1):
        rosette(c, "relief", 0.36, s * 1.4, z + 1.0, here, a, 0.13)
        bar(c, "trim", s * 0.6, z + 0.93, s * 1.12, z + 1.07, here, a, 0.1)
        bar(c, "trim", s * 0.85, z - 0.5, s * 1.9, z - 0.34, here, a, 0.14)
        panel(c, s * 2.3, 8.2, 0.8, 1.5, here, a)
        eternity(c, "relief", 0.24, s * 2.3, 7.86, here, a, 0.08, 8)
        frame(c, "relief", box2(s * 2.3 - 0.46, 7.5, s * 2.3 + 0.46, 9.8), 0.1, here, a, 0.1)
    panel(c, 0, 8.75, 0.62, 0.85, here, a)


def south_face(c, at, a):
    """Հարավային ճակատը՝ ատամնավոր գոտիներով շքամուտք, կրնկակալ քարեր, արձանագրություններ և մեծ խաչքար։"""
    here = (*at, 0)
    portal(c, at, a, 0, ((2.7, 4.0, 0.36, 0.08, "stone_plate"), (1.94, 3.6, 0.14, 0.2, "trim")), (1.25, 2.5), 0.2)
    teeth(c, "relief", arch_path(2.34, 2.85, 2.5), 0.32, 0.16, here, a, 0.16, 2)
    for s in (-1, 1):
        shaft(c, at, a, s * 0.9, 0.2, 2.85, 0.1)
        shaft(c, at, a, s * 1.14, 0.2, 2.85, 0.09)
        bar(c, "stone_plate", s * 1.5, 0.2, s * 2.02, 4.95, here, a, 0.08)
        bar(c, "relief", s * 2.9 - 0.42, 3.25, s * 2.9 + 0.42, 3.42, here, a, 0.42)  # պատից դուրս եկող կրնկակալ քարը
        bar(c, "trim", s * 2.9 - 0.36, 2.95, s * 2.9 + 0.36, 3.26, here, a, 0.3)
        writing(c, "relief", s * 3.05 - 0.9, s * 3.05 + 0.9, 2.7, 6, here, a, 0.02)
    bar(c, "stone_plate", -1.5, 4.44, 1.5, 4.95, here, a, 0.08)
    teeth(c, "relief", [(-1.76, 0.3), (-1.76, 4.7), (1.76, 4.7), (1.76, 0.3)], 0.44, 0.17, here, a, 0.17, 3)
    frame(c, "trim", box2(-2.02, 0.15, 2.02, 4.96), 0.1, here, a, 0.2)
    writing(c, "relief", -1.2, 1.2, 4.35, 2, here, a, 0.03, 0.12)
    eternity(c, "relief", 0.13, 0, 2.95, here, a, 0.1, 6)
    cross_window(c, at, a, 6.3)
    x, y = spot(at, a, 4.1)
    khachkar(c, x + 0.75, y, 1.3, 1.3, 2.8, 0)
    for deep, wide, z0, z1 in ((1.5, 1.7, 0, 0.25), (1.3, 1.5, 0.25, 0.95), (1.5, 1.7, 0.95, 1.2), (1.2, 1.4, 1.2, 1.35)):
        c.box("base", x + 0.6, y, deep, wide, z0, z1)
    c.box("trim", x + 0.72, y, 0.6, 1.25, 4.05, 4.3)


def cross_window(c, at, a, z, part="walls", k=1.0):
    """Խաչի ձևով դասավորված պատուհան՝ շրջանակը վերև է բարձրանում, երկու թևերին վարդյակներ են. `k`՝ չափը։"""
    here = (*at, 0)
    slit(c, at, a, 0, z, 0.34 * k, 1.5 * k, part, False)
    w, h = 0.36 * k, 1.75 * k
    frame(c, "relief", box2(-w, z - 0.15, w, z + h), 0.12 * k, here, a, 0.1)
    frame(c, "relief", box2(-w, z + h + 0.3 * k, w, z + h + 1.15 * k), 0.12 * k, here, a, 0.1)
    rosette(c, "relief", 0.24 * k, 0, z + h + 0.72 * k, here, a, 0.1)
    for s in (-1, 1):
        bar(c, "relief", s * w, z + h - 0.1, s * 1.15 * k, z + h + 0.18 * k, here, a, 0.13)
        bar(c, "relief", s * 0.93 * k, z + h - 0.5 * k, s * 1.15 * k, z + h, here, a, 0.11)
        rosette(c, "relief", 0.3 * k, s * 0.95 * k, z + 0.15 * k, here, a, 0.12)
    bar(c, "trim", -0.8 * k, z - 0.42, 0.8 * k, z - 0.26, here, a, 0.14)


def east_face(c, at, a):
    """Արևելյան ճակատը՝ երկու խորշ, արանքը մուգ քարով, զույգ պատուհան կլոր լուսանցույցով, կողքերին՝ խաչաձև պատուհաններ։"""
    here = (*at, 0)
    niches(c, at, a, (-2.5, 2.5), 1.3, 7.4, 0.75)
    for u0, u1, z0, z1 in ((-1.8, 1.8, 1.95, 3.25), (-1.8, 1.8, 3.9, 5.2), (-1.8, -0.6, 5.2, 5.85), (0.55, 1.8, 5.2, 5.85), (-1.8, -1.1, 5.85, 7.15), (1.15, 1.8, 5.85, 6.5)):
        bar(c, "mixed_dark", u0, z0, u1, z1, here, a, 0.012)
    for u in (-0.55, 0.55):
        slit(c, at, a, u, 6.0, 0.34, 2.0)
        c.solid["trim"].append(f"({c._slot(*spot(at, a, u), 5.9, a, 0.62, 2.25, 0.05, front=0.07)} | cut({c._slot(*spot(at, a, u), 5.8, a, 0.36, 2.25, 0.4)}))")
    c.round(*at, 8.55, a, 0.17)
    loop(c, "trim", circle(0.32, 0, 8.55, 14), circle(0.18, 0, 8.55, 14), here, a, 0.1)
    recess(c, at, a, 0, 9.5, 1.0, 1.0, 0.16)  # եկեղեցու մանրակերտով քանդակի տեղը՝ պատկերը չի կերտված
    frame(c, "relief", box2(-0.5, 9.5, 0.5, 10.5), 0.09, here, a, 0.08)
    for u in (-5.0, 5.0):
        slit(c, at, a, u, 4.9, 0.24, 1.2, cap=False)
        bar(c, "stone_plate", u - 0.45, 5.75, u - 0.13, 6.25, here, a, 0.12)
        bar(c, "stone_plate", u + 0.13, 5.75, u + 0.45, 6.25, here, a, 0.12)
        bar(c, "stone_plate", u - 0.45, 6.12, u + 0.45, 6.35, here, a, 0.14)


def sundial_wall(c, at, a):
    """Սուրբ Ստեփանոսի արևելյան պատը՝ խեցաձև խորշեր, իրար կապող քիվ, պատուհանի տակ՝ վարդյակ և արևային ժամացույց։"""
    here = (*at, 0)
    top = 3.05
    for s in (-1, 1):
        u = s * 1.32
        niches(c, at, a, (u,), 0.5, top, 0.32, 0.25, hood=False)
        x, y = spot(at, a, u)
        for w, thick, out in ((0.5, 0.1, 0.1), (0.72, 0.09, 0.17)):
            band(c, "trim", x, y, top, a, w, thick, out, 20)
        for t in (-52, -18, 18, 52):  # խեցու թերթերը
            p = lambda r, d: (u + r * math.sin(rad(t + d)), top - 0.04 + r * math.cos(rad(t + d)))
            front(c, "relief", [p(0.02, 0), p(0.24, 15), p(0.28, 0), p(0.24, -15)], *here, a, 0.04)
        bar(c, "trim", s * 0.42, top - 0.02, s * 0.87, top + 0.1, here, a, 0.14)
    slit(c, at, a, 0, top + 0.3, 0.2, 0.9, cap=False)
    for w, out in ((0.15, 0.12), (0.25, 0.07)):
        frame(c, "trim", box2(-w, top + 0.28, w, top + 1.3), 0.08, here, a, out)
    band(c, "trim", *at, top + 0.02, a, 0.62, 0.1, 0.12, 20)
    eternity(c, "relief", 0.15, 0, top + 0.1, here, a, 0.1, 8)
    front(c, "stone_plate", box2(-0.52, 2.3, 0.52, 2.85), *here, a, 0.04)
    front(c, "relief", [(px, 2.78 + pz) for px, pz in circle(0.34, 0, 0, 20, 180)[:11]], *here, a, 0.07)
    for k in range(9):  # ժամերի գծերը
        t = 180 + 22.5 * k
        front(c, "trim", [(r * math.cos(rad(t)) - q * math.sin(rad(t)), 2.76 + r * math.sin(rad(t)) + q * math.cos(rad(t))) for r, q in ((0.08, -0.01), (0.31, -0.01), (0.31, 0.01), (0.08, 0.01))], *here, a, 0.09)
    panel(c, 0, 1.75, 0.5, 0.45, here, a)
    writing(c, "relief", -0.95, 0.95, 1.65, 7, here, a, 0.02, 0.1)
    for s in (-1, 1):
        writing(c, "relief", s * 0.65 - 0.3, s * 0.65 + 0.3, 2.2, 3, here, a, 0.02, 0.1)

# Ինչ է անում այս ֆայլը. Հաղարծինի ճակատների քանդակները. կանչում են haghartsin.py-ը և haghartsin_side.py-ը։
