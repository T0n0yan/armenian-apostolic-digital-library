"""Մայր Տաճարը՝ լուսանկարներից (2026-12-24). չափերը մոտավոր են, քանդակները պարզեցված։"""
import math

from church_kit import Church, n, rad


def pavilion(c, part, cx, cy, w, z, wall, rise, open_w, open_h, over=0.3, base=0.0):
    """Չորս կողմից բաց կամարներով հարկ՝ չորս եռանկյուն ճակատով (զանգակատան երկրորդ հարկը, խորանների վրայի տնակները)։"""
    c.box(part, cx, cy, w, w, z, z + wall)
    for axis in ("x", "y"):
        c.gable(cx, cy, w, w, z + wall, rise, axis, over, 0.28, part)
    half = w / 2
    for a in (0, 90):  # մեկ միջանցիկ կամարը բացում է երկու դիմացի կողմը
        x, y = cx + half * math.cos(rad(a)), cy + half * math.sin(rad(a))
        c.cuts[part].append(c._slot(x, y, z + base, a, open_w, open_h, w + 1, front=1))
    e = 0.3
    for a in (0, 90, 180, -90):
        x, y = cx + half * math.cos(rad(a)), cy + half * math.sin(rad(a))
        c.solid["trim"].append(f"({c._slot(x, y, z + base + open_h * 0.45, a, open_w + 2 * e, open_h * 0.55 + e, 0.1, front=0.14)} | cut({c._slot(x, y, z + base - 1, a, open_w, open_h + 1, 0.5)}))")


def pediment(c, x, y, z, a, w=3.0):
    """Պատուհանների վրայի փոքր եռանկյուն ճակատը։"""
    half, h = w / 2, w * 0.3
    pts = [(-half, 0), (half, 0), (half, 0.16), (0, h + 0.16), (-half, 0.16)]
    shape = ",".join(f"({n(px)},{n(py)})" for px, py in pts)
    c.solid["trim"].append(f"(extrude2d([{shape}],-0.05,0.3) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({n(x)},{n(y)},{n(z)}))")


def etchmiadzin():
    c = Church((0.60, 0.50, 0.41), (0.52, 0.42, 0.34), roof=(0.56, 0.46, 0.37))
    c.colors["tower"] = (0.655, 0.535, 0.445)
    c.solid["tower"], c.cuts["tower"] = [], []
    s, top = 23, 11.6
    half = s / 2
    c.box("base", 0, 0, s + 1.2, s + 1.2, -0.5, 0.9)
    c.box("walls", 0, 0, s, s, 0, top)
    for z in (6.9, top - 0.35):
        c.box("trim", 0, 0, s + 0.36, s + 0.36, z, z + 0.32)
    # տանիքը ցածր է, պատերի հետևում. խաչի թևերը մի քիչ բարձր են
    c.solid["roof"].append(f"(cone({n((s + 0.5) / math.sqrt(2))},8,1.3,segs=4) | rot(0,0,45) | move(0,0,{n(top + 0.6)}))")
    for axis in ("x", "y"):
        c.gable(0, 0, 9, s - 0.2, top, 2.1, axis, 0.25, 0.25)
    for a in (0, 90, 180):  # հարավ, արևելք, հյուսիս՝ բազմանիստ խորաններ, վրան փոքր գմբեթիկներ
        ux, uy = math.cos(rad(a)), math.sin(rad(a))
        turn = lambda pts: [(x * ux - y * uy, x * uy + y * ux) for x, y in pts]
        pts = [(half - 0.5, -4.8), (half + 1.7, -4.8), (half + 4.3, -2.2), (half + 4.3, 2.2), (half + 1.7, 4.8), (half - 0.5, 4.8)]
        grow = lambda d: turn([(x + (d if x > half else 0), y * (1 + d / 4.8)) for x, y in pts])
        c.prism("base", grow(0.6), -0.5, 0.9)
        c.prism("walls", turn(pts), 0, 11)
        for z in (6.9, 10.75):
            c.prism("trim", grow(0.2), z, z + 0.32)
        px, py = half + 1.0, 0
        c.solid["roof"].append(f"(cone(4.9,2.2,0.9,segs=12) | move({n(px * ux)},{n(px * uy)},{n(11.5)}))")
        cx, cy = (half + 1.2) * ux, (half + 1.2) * uy
        pavilion(c, "walls", cx, cy, 4.1, 11.4, 1.6, 1.35, 2.2, 2.35)
        c.belfry(cx, cy, 15.1, 1.3, 6, 2.5, 2.3)
        for k in (-1, 1):
            x, y = half + 3.0, 3.5 * k
            c.window(x * ux - y * uy, x * uy + y * ux, 3.4, a + 45 * k, 0.75, 2.4)
            for shift in ((-0.7, 0.7) if a != 90 else ()):
                x, y = half, (8.3 + shift) * k
                c.window(x * ux - y * uy, x * uy + y * ux, 3.2, a, 0.75, 2.3, False)
            if a != 90:
                x, y = half + 0.05, 8.3 * k
                pediment(c, x * ux - y * uy, x * uy + y * ux, 6.0, a, 3.3)
        c.window((half + 4.3) * ux, (half + 4.3) * uy, 3.4, a, 0.85, 2.5)
    # արևելյան կցակառույցը՝ գանձատունը (1869)
    c.box("base", 0, half + 6.4, 21, 8.4, -0.5, 0.9)
    c.box("walls", 0, half + 6.4, 20, 7.6, 0, 9.6)
    c.box("trim", 0, half + 6.4, 20.4, 8, 9.3, 9.75)
    c.solid["roof"].append(f"(cone({n(20 / math.sqrt(2))},9,0.9,segs=4) | rot(0,0,45) | scale(1,0.4,1) | move(0,{n(half + 6.4)},{n(10.1)}))")
    for x in (-6.8, 0, 6.8):
        for shift in (-0.65, 0.65):
            c.window(x + shift, half + 10.2, 3.2, 90, 0.7, 2.3, False)
        pediment(c, x, half + 10.2, 6.0, 90, 3)
    # գլխավոր գմբեթը՝ 12 նիստ, կամարներ, լուսամուտներ և առաքյալների կլոր քանդակներ
    r, z = 5.4, 14
    c.box("walls", 0, 0, 10.2, 10.2, top, z)
    c.drum("trim", r + 0.25, 12, z - 0.3, z + 0.45)
    c.drum("walls", r, 12, z, z + 6.7)
    c.facets(r, 12, z + 1.1, 0.85, 2.3, blind=(2.15, 5.0))
    flat = r * math.cos(math.pi / 12)
    for i in range(12):
        a = 30 * i
        c.solid["trim"].append(f"(cyl(0.42,0.34,segs=16) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({n(flat * math.cos(rad(a)))},{n(flat * math.sin(rad(a)))},{n(z + 4.35)}))")
    c.columns(0, 0, r + 0.02, 12, z + 0.4, z + 6.4, 0.17, "trim", 15)
    c.drum("trim", r + 0.32, 12, z + 6.35, z + 6.95)
    c.cone("roof", r + 0.55, 12, z + 6.9, 9.4)
    c.cross(0, 0, z + 16.25, 2.1)
    # արևմտյան եռահարկ զանգակատունը (1654–1658)
    w, y = 9.4, -half - 6.6
    c.box("base", 0, y, w + 0.7, w + 0.7, -0.5, 0.35)
    c.box("tower", 0, y, w, w, 0, 10.6)
    c.cuts["tower"].append(f"box({n(w - 2.4)},{n(w - 2.4)},7.4,at=(0,{n(y)},3.9))")
    for a, x, yy in ((-90, 0, y - w / 2), (0, w / 2, y), (180, -w / 2, y)):
        c.cuts["tower"].append(c._slot(x, yy, 0.36, a, 3.3, 6.2, 1.6))
        c.solid["trim"].append(f"({c._slot(x, yy, 3.4, a, 4.9, 4.2, 0.1, front=0.2)} | cut({c._slot(x, yy, 0, a, 3.3, 6.56, 0.6)}))")
        for k in (-1, 1):  # կողային կույր կամարիկներ
            dx, dy = -math.sin(rad(a)) * 3.55 * k, math.cos(rad(a)) * 3.55 * k
            c.cuts["tower"].append(c._slot(x + dx, yy + dy, 1.2, a, 1.15, 3.8, 0.14))
    c.box("trim", 0, y, w + 0.3, w + 0.3, 8.5, 8.8)
    c.box("trim", 0, y, w + 0.6, w + 0.6, 10.4, 10.9)
    pavilion(c, "tower", 0, y, 7.9, 10.9, 4.6, 3.0, 4.5, 5.6, 0.35)
    c.belfry(0, y, 18.6, 2.75, 8, 3.9, 4.0)
    # տաճարի և զանգակատան միջև գտնվող մասը
    c.box("tower", 0, -half - 1.2, 7, 2.6, 0, 13.4)
    c.gable(0, -half + 0.4, 7, 5, 13.4, 2.1, "y", 0.3, 0.28, "tower")
    for k in (-1, 1):
        for shift in (-0.75, 0.75):
            c.window(k * (8.2 + shift), -half, 3.4 + (0.9 if shift < 0 else 0), -90, 0.7, 2.2, False)
        c.window(k * 3.5, -half - 1.2, 11.2, 0 if k > 0 else 180, 0.8, 2, True, "tower")
    return c


# Ինչ է անում այս ֆայլը. Մայր Տաճարի դրսի ձևը. կառուցում է churches.py-ը։
