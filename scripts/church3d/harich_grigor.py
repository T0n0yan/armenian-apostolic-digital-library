"""Հառիճավանքի հին եկեղեցին՝ Սուրբ Գրիգորը (7-րդ դար), լայն կլոր գմբեթով, արևմուտքից՝ զանգատեղով սրահ, հարավից՝ կից մասեր։"""
from church_details import band, pitched
from church_kit import rect
from ornaments import bar, box2, frame
from saghmosavank_side import porch
from vank import corner, crossed, lantern, round_drum, slit
from weave import eyebrow, placed

WALL, RED = "patch_grigor", "patch_red"


def grigor(c):
    with placed(c, 6.4, -8.3, -16.9):
        at = (-1.2, 1.2)
        c.prism("base", [(-5.0, -4.9), (5.2, -4.9), (5.2, 7.3), (-5.0, 7.3)], -0.5, 0.2)
        crossed(c, at, WALL, 2.7, 5.9, 3.7, 6.5, 1.5, over=0.16, half_x=2.7, ribs=0.8)
        for sx in (-1, 1):
            for sy in (-1, 1):
                corner(c, at, WALL, sx, sy, 2.6, 3.7, 2.6, 5.5, 6.3, 5.7, 0.8)
        c.box(WALL, *at, 5.6, 5.6, 5, 8.3)
        round_drum(c, at, 3.5, 7.9, 11.6, 3.1, WALL, 24, 0.34, 24, every=90, window=(0.55, 1.5), size=1.5, sill=8.9, roof="roof_red")
        south_block(c)
        west_porch(c, at[0])
        east = (at[0], at[1] + 5.9)
        eyebrow(c, east, 90, 0, 3.6, 0.5, 1.7, WALL, 0.14, 0.16, 0.12)
        for u in (-2.9, 2.9):
            slit(c, east, 90, u, 2.9, 0.25, 0.9, WALL, False)


def south_block(c):
    """Հարավի բարձր կից մասը՝ երկթեք տանիքով, և նրա առջևի կարմիր քարով կիսավեր կամարը։"""
    c.box(WALL, 3.3, -0.2, 3.6, 8.6, 0, 7.6)
    pitched(c, 1.8, 7.6, 1.5, -4.5, 4.1, "y", 3.3, 0.18, 0.12, 0.2, "trim", WALL, ribs=0.85)
    for y in (-4.5, 4.1):
        a = -90 if y < 0 else 90
        slit(c, (3.3, y), a, 0, 7.5, 0.2, 0.6, WALL, False)
    south = (5.1, -0.2)
    c.box(RED, 5.05, -0.6, 0.5, 7.0, 0, 3.4)
    c.box(RED, 5.05, 0.4, 0.44, 3.2, 3.3, 4.6)
    porch(c, (5.25, -2.6), 0, 0, 3.4, 1.05, 3.5, 5.7, 1.9, RED)
    c.cuts[RED].append(c._slot(5.3, 2.2, 0.0, 0, 0.9, 1.5, 0.4))
    c.solid["dark"].append(c._slot(5.3, 2.2, -0.02, 0, 0.94, 1.54, 0.45, front=-0.3))
    slit(c, south, 0, 2.9, 4.9, 0.3, 1.2, WALL, False)


def west_porch(c, x):
    """Արևմտյան սրահը՝ երկու հաստ բազալտե սյան վրա, կարմիր ճակտոնով, վերևում՝ փոքր զանգատեղ։"""
    front_y, back = -8.0, -4.6
    for s in (-1, 1):
        px = x + s * 1.75
        for r, z0, z1, part in ((0.62, -0.3, 0.2, RED), (0.54, 0.2, 0.42, RED), (0.44, 0.4, 2.6, "basalt"), (0.5, 2.5, 2.66, RED)):
            c.drum(part, r, 14, z0, z1, px, front_y + 0.6)
        c.box(RED, px, front_y + 0.6, 1.2, 1.2, 2.64, 2.84)
        c.box(RED, px, front_y + 0.6, 1.36, 1.36, 2.82, 3.02)
        c.box(WALL, px, back + 0.25, 0.9, 0.7, 0, 3.0)
    c.box(RED, x, (front_y + back) / 2, 4.6, back - front_y, 3.0, 5.7)
    c.cuts[RED].append(c._slot(x, front_y, 2.0, -90, 2.5, 2.35, 3.2))
    for s, a in ((1, 0), (-1, 180)):
        c.cuts[RED].append(c._slot(x + s * 2.3, (front_y + back) / 2 + 0.1, 2.0, a, 1.7, 1.95, 1.3))
    for w, thick, out in ((2.54, 0.24, 0.1), (3.0, 0.12, 0.16)):
        band(c, "red_stone", x, front_y, 3.1, -90, w, thick, out, 15)
    pitched(c, 2.3, 5.7, 1.0, front_y, back, "y", x, 0.22, 0.16, 0.2, "red_stone", RED, ribs=0.8)
    here = (x, front_y, 0)
    bar(c, "marble", -0.85, 5.1, 0.85, 5.6, here, -90, 0.07)
    frame(c, "red_stone", box2(-0.97, 4.98, 0.97, 5.72), 0.12, here, -90, 0.12)
    c.door(x, back + 0.02, -90, 1.5, 2.8, 0.1, WALL)
    lantern(c, (x, front_y + 1.5), 6.15, 0.85, 6, 1.2, 1.5, RED, 0.8, 0.13)

# Ինչ է անում այս ֆայլը. Հառիճավանքի Սուրբ Գրիգոր եկեղեցին՝ սրահով. կանչում է harich.py-ը։
