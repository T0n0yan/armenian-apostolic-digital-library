"""Գեղարդի բակի զույգ խաչքարերը և գավթի հարավային պատուհանի զարդը (Wikimedia Commons-ի լուսանկարներից)։"""
from carved import eternity
from ornaments import box2, frame
from pieces import standing

R = "relief"


def yard(c, x):
    for y, h, red in ((5.9, 1.9, False), (7.15, 1.85, True)):  # հարավարևելյան անկյան զույգ խաչքարը
        standing(c, x + 2.6, y, 0.95, h, 0, 1.5, red, z=-0.5)
    eternity(c, R, 0.3, 0, 5.75, (7.3, -12.4, 0), 0)  # գավթի հարավային միջին պատուհանի զարդը
    frame(c, R, box2(-0.32, 3.7, 0.32, 5.25), 0.12, (7.3, -12.4, 0), 0, 0.08)

# Ինչ է անում այս ֆայլը. Գեղարդի բակի և գավթի քանդակները. կանչում է geghard.py-ը։
