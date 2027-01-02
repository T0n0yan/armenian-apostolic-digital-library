"""Խոր Վիրապի պատերի խաչազարդ սալերը և բակի խաչքարերը (Wikimedia Commons-ի լուսանկարներից)։
Բակի խաչքարերը իրականում պարսպի պատի տակ են. այստեղ մոտեցված են եկեղեցուն, որ միասին երևան։"""
from carved import panel, writing
from pieces import standing

R, PLATE = "relief", "sill_plate"


def stones(c, x, y):
    for s, a in ((1, 0), (-1, 180)):  # պատուհանի տակ՝ երեք խաչի շարքը, երկու կողքին՝ մեկական
        at = (s * (x + 0.02), 0, 0)
        for i in (-1, 0, 1):
            panel(c, i * 0.44, 6.2, 0.43, 0.55, at, a, PLATE, base=0.03)
        writing(c, R, -0.64, 0.64, 6.17, 1, at, a)
        for u in (-2.2, 2.2):
            panel(c, u, 5.95, 0.55, 0.85, at, a, PLATE)
    panel(c, -3.5, 6.1, 0.65, 0.7, (0, y, 0), 90, PLATE)


def yard(c):
    for px, w, h in ((-7.4, 0.85, 2.1), (-9.0, 1.0, 2.35), (-10.6, 0.85, 2.1)):
        standing(c, px, -11.0, w, h, -90, 0.5, z=-0.6)

# Ինչ է անում այս ֆայլը. Խոր Վիրապի քանդակազարդ քարերը. կանչում է khor_virap.py-ը։
