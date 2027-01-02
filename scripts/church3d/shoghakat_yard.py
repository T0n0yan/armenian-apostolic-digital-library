"""Շողակաթի բակի երկու խաչքարը (Wikimedia Commons-ի լուսանկարներից). եկեղեցուն մոտեցված են, որ միասին երևան։"""
from pieces import standing


def yard(c, west):
    standing(c, 7.6, west + 1.2, 0.9, 1.9, -90, 0.45, z=-0.4)
    standing(c, -7.6, west + 1.2, 0.8, 0.95, -90, 0.5, z=-0.4)

# Ինչ է անում այս ֆայլը. Շողակաթի բակի խաչքարերը. կանչում է shoghakat.py-ը։
