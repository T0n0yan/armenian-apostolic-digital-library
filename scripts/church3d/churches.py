"""Իրական եկեղեցիների դրսի պարզեցված մոդելները («Եկեղեցու կառուցվածքը» էջը)։
Գրում է Sculta-ի սցենար, կառուցում է GLB-ն՝ public/church3d/types/<id>.glb։ Չափերը մոտավոր են (մետր)։
Գործարկել՝ python3 scripts/church3d/churches.py [id…]"""
import math, os, subprocess, sys

from church_kit import Church, n, p3, rad, rect
from churches_own import etchmiadzin, narekatsi
from slim import slim

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../public/church3d/types")
CLI = os.environ.get("SCULTA", "/home/claude/sculta/node_modules/sculta-3d/bin/sculta.mjs")
WORK = os.environ.get("SCULTA_WORK", "/tmp/church-types")


def hall_with_cross_roof(c, w, l, wall, arm, aisle_drop, cross_w, rise, cy=0):
    """Ուղղանկյուն մարմին՝ խաչաձև երկթեք տանիքով. խաչի թևերը բարձր են, անկյունները՝ ցածր (միաթեք)։"""
    low = wall - aisle_drop
    c.box("walls", 0, cy, w, l, 0, low)
    c.box("trim", 0, cy, w + 0.36, l + 0.36, low - 0.3, low)
    side = (w - arm) / 2
    for s in (-1, 1):  # կողային ցածր տանիքները՝ թեք
        pts = [(s * (w / 2 + 0.4), low), (s * (arm / 2 - 0.3), low), (s * (arm / 2 - 0.3), low + side * 0.42), (s * (w / 2 + 0.4), low + 0.25)]
        if s > 0:
            pts.reverse()
        shape = ",".join(f"({n(x)},{n(z)})" for x, z in pts)
        c.solid["roof"].append(f"(extrude2d([{shape}],{n(-l / 2 - 0.4)},{n(l / 2 + 0.4)}) | rot(90,0,0) | move(0,{n(cy)},0))")
    c.box("walls", 0, cy, arm, l - 0.02, low - 0.1, wall)
    c.box("walls", 0, 0, w - 0.02, cross_w, low - 0.1, wall)
    c.gable(0, cy, arm, l, wall, rise, "y")
    c.gable(0, 0, cross_w, w, wall, rise, "x")


def gayane():
    c = Church((0.72, 0.47, 0.38), roof=(0.50, 0.33, 0.27))
    w, l = 14.6, 22.5
    c.steps(rect(0, 0, w, l), 2)
    hall_with_cross_roof(c, w, l, 11.4, 6.6, 3.2, 6.6, 2.4)
    c.box("walls", 0, 0, 8.6, 8.6, 10.5, 14)
    c.box("trim", 0, 0, 8.9, 8.9, 13.7, 14.05)
    c.drum("walls", 4.5, 8, 14, 19)
    c.drum("trim", 4.75, 8, 18.7, 19.15)
    c.facets(4.5, 8, 15.4, 0.75, 2.2)
    c.cone("roof", 5.1, 8, 19.1, 4.8)
    c.cross(0, 0, 23.9)
    for s, a in ((1, 0), (-1, 180)):
        for y in (-7.6, 7.6):
            c.window(s * w / 2, y, 3.6, a)
        c.window(s * w / 2, 0, 7.6, a, 0.8, 2)
        c.door(s * w / 2, -0.2, a, 1.5, 3)
    for x in (-5, 0, 5):
        c.window(x, l / 2, 4, 90)
    c.window(0, l / 2, 9, 90, 0.7, 1.7)
    c.window(0, -l / 2, 8.6, -90, 0.8, 1.9)
    # արևմտյան սրահը՝ երեք կամարով, ծայրերում՝ փոքր մատուռներ (1683)
    y = -l / 2 - 2.6
    c.box("base", 0, y, 20, 6, -0.3, 0.05)
    c.box("walls", 0, y, 19.4, 5.2, 0, 6.6)
    c.box("trim", 0, y, 19.8, 5.5, 6.35, 6.7)
    c.gable(0, y, 5.2, 19.4, 6.7, 1.2, "x")
    for x in (-4.4, 0, 4.4):
        c.cuts["walls"].append(c._slot(x, y - 2.6, -0.2, -90, 3.4, 5.4, 4.6))
        c.solid["dark"].append(c._slot(x, y + 2.05, 0.05, -90, 3.38, 5.1, 0.3, front=0.0))
    for s in (-1, 1):
        c.window(s * 8.2, y - 2.6, 2.4, -90, 0.6, 1.8)
        c.belfry(s * 8.2, y, 7.6, 1.0, 6, 1.9, 1.7)
    return c


def mastara():
    c = Church((0.57, 0.31, 0.24), (0.42, 0.25, 0.21), roof=(0.40, 0.31, 0.27))
    s = 13.4
    half = s / 2
    c.steps(rect(0, 0, s + 3.4, s + 3.4), 2)
    c.box("walls", 0, 0, s, s, 0, 11.8)
    c.box("trim", 0, 0, s + 0.4, s + 0.4, 11.5, 11.9)
    c.solid["roof"].append(f"(cone({n((s + 0.8) / math.sqrt(2))},7.4,1.5,segs=4) | rot(0,0,45) | move(0,0,{n(11.9 + 0.75)}))")
    for a in (0, 90, 180, -90):
        ux, uy = math.cos(rad(a)), math.sin(rad(a))
        pts = [(half - 0.5, -3.7), (half + 1.2, -3.7), (half + 3.3, -1.6), (half + 3.3, 1.6), (half + 1.2, 3.7), (half - 0.5, 3.7)]
        c.prism("walls", [(x * ux - y * uy, x * uy + y * ux) for x, y in pts], 0, 8)
        c.prism("trim", [((x + (0.3 if x > half else 0)) * ux - y * 1.07 * uy, (x + (0.3 if x > half else 0)) * uy + y * 1.07 * ux) for x, y in pts], 7.7, 8.1)
        c.solid["roof"].append(f"(cone(4.4,0.5,2.4,segs=12) | move({n((half - 0.2) * ux)},{n((half - 0.2) * uy)},{n(8.1 + 1.15)}))")
        c.window((half + 3.3) * ux, (half + 3.3) * uy, 3.6, a, 0.9, 2.3)
        for k in (-1, 1):
            c.window(half * ux - 4.95 * k * uy, half * uy + 4.95 * k * ux, 4.2, a, 0.7, 1.9)
    c.door(-0.0, -half - 3.3, -90, 1.6, 2.8)
    c.drum("walls", 6.9, 8, 12, 17)
    c.drum("trim", 7.2, 8, 16.7, 17.15)
    c.facets(6.9, 8, 13.4, 1.0, 2.3)
    c.cone("roof", 7.6, 8, 17.1, 4.6)
    c.cross(0, 0, 21.7)
    return c


def hripsime():
    c = Church((0.60, 0.42, 0.34), (0.50, 0.35, 0.29), roof=(0.44, 0.34, 0.29))
    w, l = 17.8, 22.8
    c.steps(rect(0, 0, w, l), 3)
    c.box("walls", 0, 0, w, l, 0, 9)
    c.box("trim", 0, 0, w + 0.4, l + 0.4, 8.7, 9.1)
    c.solid["roof"].append(f"(extrude2d([{','.join(f'({n(x)},{n(y)})' for x, y in rect(0, 0, w + 0.8, l + 0.8)(0))}],9.1,9.5))")
    c.solid["roof"].append(f"loft([(9.45,[{','.join(f'({n(x)},{n(y)})' for x, y in rect(0, 0, w + 0.7, l + 0.7)(0))}]),(11,[{','.join(f'({n(x)},{n(y)})' for x, y in rect(0, 0, 10, 12)(0))}])])")
    for ax, size in (("x", w), ("y", l)):
        c.box("walls", 0, 0, *((size - 0.02, 8) if ax == "x" else (8, size - 0.02)), 8.6, 11.4)
        c.gable(0, 0, 8, size, 11.4, 2.3, ax)
    for s, a in ((1, 0), (-1, 180)):  # խոր եռանկյուն խորշերը, ամեն կողմում երկուական
        for y in (-5.6, 5.6):
            c.niche(s * w / 2, y, a, 2.5, 7.4, 2.3, 0.2)
        c.window(s * w / 2, 0, 4.6, a, 0.9, 2.5)
        c.window(s * w / 2, 0, 9.6, a, 0.7, 1.7)
        for y in (-9.4, 9.4):
            c.window(s * w / 2, y, 4, a, 0.65, 1.7)
    for s, a in ((1, 90), (-1, -90)):
        for x in (-4.9, 4.9):
            c.niche(x, s * l / 2, a, 2.3, 7.2, 2.1, 0.2)
        c.window(0, s * l / 2, 9.6, a, 0.7, 1.7)
    c.window(0, l / 2, 4.6, 90, 0.9, 2.5)
    c.box("walls", 0, 0, 12.4, 12.4, 10.5, 13.4)
    c.box("trim", 0, 0, 12.7, 12.7, 13.1, 13.5)
    c.drum("walls", 6.1, 16, 13.4, 18.2)
    c.drum("trim", 6.35, 16, 17.9, 18.4)
    c.facets(6.1, 16, 14.7, 0.75, 2.2, every=2, blind=(1.5, 3.4))
    c.cone("roof", 6.75, 16, 18.35, 5.4)
    c.cross(0, 0, 23.7, 1.8)
    for x in (-1, 1):  # թմբուկի չորս փոքր աշտարակները
        for y in (-1, 1):
            c.drum("trim", 1.0, 12, 13, 16.4, x * 5.3, y * 5.3)
            c.cone("roof", 1.2, 12, 16.35, 1.4, x * 5.3, y * 5.3)
    # արևմտյան զանգակատուն-գավիթը (1790)
    y = -l / 2 - 2.6
    c.box("base", 0, y, 6.2, 6, -0.9, 0.05)
    c.box("walls", 0, y, 5.4, 5.3, 0, 6.4)
    for a, x, yy in ((-90, 0, y - 2.65), (0, 2.7, y), (180, -2.7, y)):
        c.cuts["walls"].append(c._slot(x, yy, -0.2, a, 2.9, 4.9, 2))
        c.solid["dark"].append(c._slot(x, yy, 0.04, a, 2.88, 4.6, 2.2, front=-1.8))
    c.box("trim", 0, y, 5.8, 5.6, 6.1, 6.55)
    c.belfry(0, y, 7, 1.8, 6, 3, 2.6)
    return c


def zvartnots():
    c = Church((0.74, 0.57, 0.44), (0.60, 0.44, 0.34), roof=(0.45, 0.33, 0.27))
    c.steps(lambda d: c.ring(18.6 + d, 32), 5, 0.4, 0.7)
    def tier(r, z0, z1, sides):
        c.drum("walls", r, sides, z0, z1)
        c.drum("trim", r + 0.3, sides, z1 - 0.35, z1 + 0.1)
    # առաջին հարկ՝ կամարաշար զույգ կիսասյուներով, վերևում՝ կլոր պատուհաններ
    tier(17.4, 0, 11.6, 32)
    flat = 17.4 * math.cos(math.pi / 32)
    for i in range(32):
        a = 360 * i / 32
        x, y = flat * math.cos(rad(a)), flat * math.sin(rad(a))
        c.cuts["walls"].append(c._slot(x, y, 0.5, a, 2.5, 7.2, 0.3))
        c.round(x, y, 9.4, a, 0.62)
        if i % 8 == 0:
            if a != 90: c.door(x - 0.3 * math.cos(rad(a)), y - 0.3 * math.sin(rad(a)), a, 1.7, 3.8)
        elif i % 2 == 0:
            c.window(x - 0.3 * math.cos(rad(a)), y - 0.3 * math.sin(rad(a)), 3.2, a, 0.95, 2.6, False)
    pairs = [(17.45 * math.cos(rad(360 * (i + 0.5) / 32 + k)), 17.45 * math.sin(rad(360 * (i + 0.5) / 32 + k))) for i in range(32) for k in (-0.75, 0.75)]
    c.solid["trim"].append("cyl(0.2,6.2,segs=8,at=[" + ",".join(p3(x, y, 3.2) for x, y in pairs) + "])")
    c.frustum("roof", 18.1, 12.2, 32, 11.65, 3.2)
    tier(12.4, 13, 23, 32)
    c.facets(12.4, 32, 17.6, 0.95, 3, every=2, blind=(1.85, 5))
    c.frustum("roof", 13.1, 7, 32, 23.05, 3)
    tier(7.2, 24.5, 33.6, 16)
    c.facets(7.2, 16, 28.4, 0.95, 2.9, every=1, blind=(2.0, 4.6))
    c.cone("roof", 7.9, 16, 33.65, 7.6)
    c.cross(0, 0, 41.2, 2.6)
    return c


CHURCHES = {"etchmiadzin": etchmiadzin, "narekatsi": narekatsi, "gayane": gayane, "mastara": mastara, "hripsime": hripsime, "zvartnots": zvartnots}


def make(key):
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    source = os.path.join(WORK, f"{key}.sculta")
    with open(source, "w") as file:
        file.write(CHURCHES[key]().script())
    return subprocess.Popen(["node", CLI, "eval", "--strict", "--scene", "--out", os.path.join(OUT, f"{key}.glb"), "--render", os.path.join(WORK, f"{key}.png"), source], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)


if __name__ == "__main__":
    keys = sys.argv[1:] or list(CHURCHES)
    for key, job in [(key, make(key)) for key in keys]:
        text, _ = job.communicate(timeout=100)
        if job.returncode == 0:
            slim(os.path.join(OUT, key + ".glb"))
        print(f"== {key} [{job.returncode}] {os.path.getsize(os.path.join(OUT, key + '.glb')) // 1024 if os.path.exists(os.path.join(OUT, key + '.glb')) else 0} KB\n{text[-700:]}")

# Ինչ է անում այս ֆայլը. կառուցում է իրական եկեղեցու դրսի մոդելը. արդյունքը բացում է app/church3d/types-stage.tsx-ը։
