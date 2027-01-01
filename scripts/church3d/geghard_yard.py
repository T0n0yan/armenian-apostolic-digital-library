"""Գեղարդի բակի զույգ խաչքարերը և գավթի հարավային պատուհանի զարդը (Wikimedia Commons-ի լուսանկարներից)։"""
from carved import eternity, panel, standing
from ornaments import box2, frame

R = "relief"


def yard(c, x):
    for i, (y, h, plate) in enumerate(((5.9, 1.9, "stone_plate"), (7.15, 1.85, "red_plate"))):  # հարավարևելյան անկյան զույգ խաչքարը
        standing(c, x + 2.6, y, 0.95, h, 0, 1.5, plate=plate, z=-0.5)
        if not i:
            for u in (-0.27, 0.27):
                panel(c, u, 0.22, 0.46, 0.7, (x + 2.6 + 0.375, y, 0), 0, base=0.03)
    eternity(c, R, 0.3, 0, 5.75, (7.3, -12.4, 0), 0)  # գավթի հարավային միջին պատուհանի զարդը
    frame(c, R, box2(-0.32, 3.7, 0.32, 5.25), 0.12, (7.3, -12.4, 0), 0, 0.08)

# Ինչ է անում այս ֆայլը. Գեղարդի բակի և գավթի քանդակները. կանչում է geghard.py-ը։
