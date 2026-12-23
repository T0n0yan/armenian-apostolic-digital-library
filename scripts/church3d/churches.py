"""Իրական եկեղեցիների դրսի պարզեցված մոդելները («Եկեղեցու կառուցվածքը» էջի «Տեսակները»)։
Գրում է Sculta-ի սցենար, կառուցում է GLB-ն՝ public/church3d/types/<id>.glb։ Չափերը մոտավոր են (մետր)։
Առանցքներ՝ x՝ հարավ (+), y՝ արևելք (+), z՝ վեր։ Գործարկել՝ python3 scripts/church3d/churches.py [id…]"""
import math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../public/church3d/types")
CLI = os.environ.get("SCULTA", "/home/claude/sculta/node_modules/sculta-3d/bin/sculta.mjs")
WORK = os.environ.get("SCULTA_WORK", "/tmp/church-types")
rad = math.radians


def n(value):
    return f"{value:.3f}"


def p3(*v):
    return "(" + ",".join(n(x) for x in v) + ")"


def calm(color, k=0.3):
    """Տուֆի բնական գույնը՝ մի քիչ ավելի գորշ և բաց։"""
    gray = 0.3 * color[0] + 0.59 * color[1] + 0.11 * color[2]
    return tuple(min(1, (c + (gray - c) * k) * 1.04) for c in color)


class Church:
    def __init__(self, stone, stone2=None, roof=(0.42, 0.36, 0.31)):
        stone, roof, stone2 = calm(stone), calm(roof), stone2 and calm(stone2)
        self.colors = {"walls": stone, "trim": stone2 or tuple(c * 0.86 for c in stone), "roof": roof, "dark": (0.10, 0.075, 0.06), "cross": (0.86, 0.66, 0.26), "base": (0.33, 0.30, 0.28)}
        self.solid = {key: [] for key in self.colors}
        self.cuts = {key: [] for key in self.colors}

    # ---------- զանգվածներ ----------
    def box(self, part, cx, cy, sx, sy, z0, z1):
        self.solid[part].append(f"box({n(sx)},{n(sy)},{n(z1 - z0)},at={p3(cx, cy, (z0 + z1) / 2)})")

    def prism(self, part, points, z0, z1):
        self.solid[part].append("extrude2d([" + ",".join(f"({n(x)},{n(y)})" for x, y in points) + f"],{n(z0)},{n(z1)})")

    def ring(self, r, sides, cx=0, cy=0, turn=None):
        turn = 180 / sides if turn is None else turn
        return [(cx + r * math.cos(rad(turn + 360 * i / sides)), cy + r * math.sin(rad(turn + 360 * i / sides))) for i in range(sides)]

    def drum(self, part, r, sides, z0, z1, cx=0, cy=0, turn=None):
        self.prism(part, self.ring(r, sides, cx, cy, turn), z0, z1)

    def cone(self, part, r, sides, z0, h, cx=0, cy=0, turn=None, top=0.02):
        turn = 180 / sides if turn is None else turn
        self.solid[part].append(f"(cone({n(r)},{n(top)},{n(h)},segs={sides}) | rot(0,0,{n(turn)}) | move({n(cx)},{n(cy)},{n(z0 + h / 2)}))")

    def frustum(self, part, r0, r1, sides, z0, h, cx=0, cy=0):
        self.cone(part, r0, sides, z0, h, cx, cy, None, r1)

    def gable(self, cx, cy, width, length, z0, rise, axis="y", over=0.45, thick=0.4, wall=True):
        """Երկթեք տանիք. `axis`՝ կատարի ուղղությունը, `width`՝ դրան ուղղահայաց։"""
        w = width / 2 + over
        turn = " | rot(0,0,90)" if axis == "x" else ""
        def body(half, low, top, long):
            pts = [(-half, low), (half, low), (half, top), (0, top + rise * half / (width / 2)), (-half, top)]
            shape = ",".join(f"({n(x)},{n(y)})" for x, y in pts)
            return f"(extrude2d([{shape}],{n(-long / 2)},{n(long / 2)}) | rot(90,0,0){turn} | move({n(cx)},{n(cy)},{n(z0)}))"
        self.solid["roof"].append(body(w, 0, thick, length + 2 * over))
        if wall:  # ճակտոնի պատը երևում է տանիքի տակից
            self.solid["walls"].append(f"(extrude2d([({n(-width / 2)},-0.3),({n(width / 2)},-0.3),({n(width / 2)},0.02),(0,{n(rise + 0.02)}),({n(-width / 2)},0.02)],{n(-length / 2 - over * 0.55)},{n(length / 2 + over * 0.55)}) | rot(90,0,0){turn} | move({n(cx)},{n(cy)},{n(z0)}))")

    def cross(self, cx, cy, z, size=1.6):
        t = size * 0.11
        self.box("cross", cx, cy, t, t, z - 0.4, z + size)
        self.box("cross", cx, cy, size * 0.62, t * 0.95, z + size * 0.56, z + size * 0.56 + t)
        self.solid["cross"].append(f"sphere({n(size * 0.13)},segs=10,rings=6,at={p3(cx, cy, z)})")

    # ---------- բացվածքներ. `a`՝ որ կողմ է նայում պատը (աստիճան, 0՝ հարավ, 90՝ արևելք, 180՝ հյուսիս, -90՝ արևմուտք) ----------
    def _slot(self, x, y, z, a, w, h, depth, arch=True, front=0.6):
        """Կամարաձև մարմին՝ պատի մակերեսից `depth` դեպի ներս։ z՝ ներքևի եզրը։"""
        long = depth + front
        mid = (front - depth) / 2
        half = w / 2
        pts = [(-half, 0), (half, 0)]
        if arch:
            top = h - half
            pts += [(half * math.cos(rad(k * 22.5)), top + half * math.sin(rad(k * 22.5))) for k in range(0, 9)]
        else:
            pts += [(half, h), (-half, h)]
        shape = ",".join(f"({n(px)},{n(py)})" for px, py in pts)
        cx, cy = x + mid * math.cos(rad(a)), y + mid * math.sin(rad(a))
        return f"(extrude2d([{shape}],{n(-long / 2)},{n(long / 2)}) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({n(cx)},{n(cy)},{n(z)}))"

    def window(self, x, y, z, a, w=0.6, h=1.7, trim=True, part="walls", depth=0.45):
        self.cuts[part].append(self._slot(x, y, z, a, w, h, depth))
        self.solid["dark"].append(self._slot(x, y, z - 0.02, a, w + 0.04, h + 0.04, depth + 0.15, front=-depth + 0.08))
        if trim:
            e = 0.24
            self.solid["trim"].append(f"({self._slot(x, y, z + h * 0.35, a, w + 2 * e, h * 0.65 + e, 0.1, front=0.13)} | cut({self._slot(x, y, z - 1, a, w, h + 1, 0.5)}))")

    def door(self, x, y, a, w=1.7, h=3.2, z=0.0, part="walls"):
        self.window(x, y, z, a, w, h, False, part, 0.7)
        e = 0.42
        self.solid["trim"].append(f"({self._slot(x, y, z, a, w + 2 * e, h + e, 0.15, front=0.24)} | cut({self._slot(x, y, z - 0.6, a, w, h + 0.6, 0.6)}))")

    def round(self, x, y, z, a, r=0.45, part="walls"):
        for target, depth, front, radius in ((self.cuts[part], 0.4, 0.5, r), (self.solid["dark"], 0.55, -0.32, r + 0.03)):
            mid = (front - depth) / 2
            target.append(f"(cyl({n(radius)},{n(depth + front)},segs=20) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({n(x + mid * math.cos(rad(a)))},{n(y + mid * math.sin(rad(a)))},{n(z)}))")

    def niche(self, x, y, a, w, h, depth, z=0.0):
        """Եռանկյուն խորշ պատի մեջ (հայկական ճարտարապետության հատկանիշ), վերևում՝ կամարաձև։"""
        ux, uy = math.cos(rad(a)), math.sin(rad(a))
        tx, ty = -uy, ux
        half = w / 2
        tri = [(x + tx * half + ux * 0.3, y + ty * half + uy * 0.3), (x - tx * half + ux * 0.3, y - ty * half + uy * 0.3), (x - tx * half, y - ty * half), (x - ux * depth, y - uy * depth), (x + tx * half, y + ty * half)]
        area = sum(tri[i][0] * tri[(i + 1) % 5][1] - tri[(i + 1) % 5][0] * tri[i][1] for i in range(5))
        if area < 0:
            tri.reverse()
        body = "extrude2d([" + ",".join(f"({n(px)},{n(py)})" for px, py in tri) + f"],{n(z)},{n(z + h)})"
        self.cuts["walls"].append(f"({body} | intersect({self._slot(x, y, z - 0.2, a, w + 0.02, h + 0.2, depth + 0.3, front=0.5)}))")

    def facets(self, r, sides, z, w, h, cx=0, cy=0, every=1, first=0, blind=None, part="walls"):
        """Պատուհաններ թմբուկի նիստերին, `blind`՝ կույր կամարներ (լայնություն, բարձրություն)։"""
        flat = r * math.cos(math.pi / sides)
        for i in range(sides):
            a = 360 * i / sides
            x, y = cx + flat * math.cos(rad(a)), cy + flat * math.sin(rad(a))
            if blind:
                self.cuts[part].append(self._slot(x, y, z - 0.3, a, blind[0], blind[1], 0.14))
            if (i - first) % every == 0:
                self.window(x, y, z, a, w, h, not blind, part)

    def columns(self, cx, cy, r, count, z0, z1, cr=0.16, part="trim", turn=0):
        at = ",".join(p3(cx + r * math.cos(rad(turn + 360 * i / count)), cy + r * math.sin(rad(turn + 360 * i / count)), (z0 + z1) / 2) for i in range(count))
        self.solid[part].append(f"cyl({n(cr)},{n(z1 - z0)},segs=10,at=[{at}])")

    def belfry(self, cx, cy, z, r=1.3, count=6, h=2.4, cap=2.2):
        self.drum("trim", r * 1.12, count * 2, z - 0.5, z + 0.35, cx, cy)
        self.columns(cx, cy, r * 0.82, count, z + 0.3, z + h, 0.15 * r)
        self.drum("trim", r * 1.05, count * 2, z + h - 0.03, z + h + 0.4, cx, cy)
        self.cone("roof", r * 1.25, count * 2, z + h + 0.38, cap, cx, cy)
        self.cross(cx, cy, z + h + 0.3 + cap, 0.9)

    def steps(self, outline, count=2, height=0.3, tread=0.4):
        """Աստիճանավոր հիմք. outline(d)՝ ուրվագիծը d-ով լայնացրած։"""
        for i in range(count):
            self.prism("base", outline((count - i) * tread), -height * (count - i), 0.05 - height * i if i else 0.05 - height * (count - 1))

    # ---------- գրել ----------
    def script(self):
        lines = []
        for part, solids in self.solid.items():
            if not solids:
                continue
            lines.append(f"_{part}_raw = union([{', '.join(solids)}])")
            cut = f" | cut(union([{', '.join(self.cuts[part])}]))" if self.cuts[part] else ""
            r, g, b = self.colors[part]
            shiny = "metallic=0.7,roughness=0.35" if part == "cross" else "roughness=0.92"
            lines.append(f'{part} = _{part}_raw{cut} | mat("{part}",color=({r:.3f},{g:.3f},{b:.3f}),{shiny}) | flat()')
        return "\n".join(lines) + "\n"


def rect(cx, cy, sx, sy):
    return lambda d: [(cx - sx / 2 - d, cy - sy / 2 - d), (cx + sx / 2 + d, cy - sy / 2 - d), (cx + sx / 2 + d, cy + sy / 2 + d), (cx - sx / 2 - d, cy + sy / 2 + d)]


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


def yereruyk():
    c = Church((0.79, 0.55, 0.40), roof=(0.55, 0.30, 0.20))
    w, l = 16, 30
    c.steps(rect(0, 0, w + 7, l + 5), 5, 0.32, 0.5)
    c.box("walls", 0, 0, w, l, 0, 7)
    c.box("walls", 0, 0, 7.6, l - 0.02, 6.5, 10.6)
    c.gable(0, 0, 7.6, l, 10.6, 2.5)
    for s in (-1, 1):
        pts = [(s * (w / 2 + 0.5), 7), (s * 3.6, 7), (s * 3.6, 9.2), (s * (w / 2 + 0.5), 7.3)]
        if s > 0: pts.reverse()
        c.solid["roof"].append("(extrude2d([" + ",".join(f"({n(x)},{n(z)})" for x, z in pts) + f"],{n(-l / 2 - 0.4)},{n(l / 2 + 0.4)}) | rot(90,0,0))")
        c.box("walls", s * (w / 2 + 1.4), -l / 2 + 2.6, 5.4, 5.6, 0, 8.6)  # արևմտյան աշտարակները
        c.gable(s * (w / 2 + 1.4), -l / 2 + 2.6, 5.4, 5.6, 8.6, 1.4, "x")
        c.window(s * (w / 2 + 1.4), -l / 2 - 0.2, 4.6, -90, 0.8, 1.8)
        c.box("walls", s * (w / 2 + 1.2), l / 2 - 1.9, 4.6, 3.8, 0, 6.4)
        c.gable(s * (w / 2 + 1.2), l / 2 - 1.9, 4.6, 3.8, 6.4, 1.1, "x")
        a = 0 if s > 0 else 180
        for y in (-5.4, -1.2, 3, 7.2):
            c.window(s * w / 2, y, 3.2, a, 1.0, 2.2)
        for y in (-3.3, 5.1):
            c.door(s * w / 2, y, a, 1.4, 2.7)
        for y in (-9, -4.5, 0, 4.5, 9):
            c.window(s * 3.8, y, 9.15, a, 0.6, 1.1, False)
        # կողային սյունասրահը
        x = s * (w / 2 + 3.4)
        for i in range(6):
            c.solid["trim"].append(f"cyl(0.32,4.5,segs=12,at={p3(x, -8.2 + i * 3.6, 2.25)})")
        c.box("trim", x, 0.8, 0.9, 19.4, 4.45, 5.2)
        pts = [(s * (w / 2 + 4.1), 5.15), (s * (w / 2 - 0.1), 5.15), (s * (w / 2 - 0.1), 6.6), (s * (w / 2 + 4.1), 5.45)]
        if s > 0: pts.reverse()
        c.solid["roof"].append("(extrude2d([" + ",".join(f"({n(px)},{n(z)})" for px, z in pts) + "],-10.7,9.1) | rot(90,0,0))")
    c.door(0, -l / 2, -90, 2.2, 3.8)
    for x in (-1.6, 0, 1.6):
        c.window(x, -l / 2, 7.4, -90, 1.0, 2.3)
    c.window(0, l / 2, 4, 90, 0.9, 2.2)
    c.cross(0, -l / 2, 13.4, 1.5)
    return c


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


def aruch():
    c = Church((0.62, 0.33, 0.27), roof=(0.47, 0.28, 0.23))
    w, l = 17, 34.6
    c.steps(rect(0, 0, w, l), 3)
    c.box("walls", 0, 0, w, l, 0, 11.6)
    c.box("trim", 0, 0, w + 0.4, l + 0.4, 11.3, 11.7)
    c.gable(0, 0, w, l, 11.7, 3.6)
    c.box("walls", 0, -1, w - 0.02, 9.4, 11, 13.2)
    c.gable(0, -1, 9.4, w, 13.2, 2.4, "x")
    c.box("walls", 0, -1, 11.4, 11.4, 13, 16.2)
    c.box("trim", 0, -1, 11.8, 11.8, 15.9, 16.3)
    c.drum("walls", 5.9, 8, 16.2, 21.4, 0, -1)
    c.drum("trim", 6.2, 8, 21.1, 21.55, 0, -1)
    c.facets(5.9, 8, 17.6, 0.9, 2.4, 0, -1)
    c.cone("roof", 6.6, 8, 21.5, 5.6, 0, -1)
    c.cross(0, -1, 27.1, 1.8)
    for s, a in ((1, 0), (-1, 180)):
        for y in (-13.6, -7.6, 5.6, 11.4):
            c.window(s * w / 2, y, 6, a, 0.95, 2.6)
        c.door(s * w / 2, -1, a, 1.9, 3.8)
        c.window(s * w / 2, -1, 8, a, 1.0, 2.5)
        c.niche(s * 5.2, l / 2, 90, 2.0, 8.4, 1.8, 0.4)
    c.door(0, -l / 2, -90, 2.2, 4.2)
    for x in (-5, 5):
        c.window(x, -l / 2, 6.2, -90, 0.95, 2.5)
    c.window(0, -l / 2, 8, -90, 1.1, 2.7)
    for x in (-1.9, 0, 1.9):
        c.window(x, l / 2, 5, 90, 0.8, 2.5)
    return c


def etchmiadzin():
    c = Church((0.71, 0.45, 0.35), (0.62, 0.38, 0.30), roof=(0.47, 0.32, 0.27))
    s = 25
    half = s / 2
    c.steps(lambda d: [(x * (1 + d / 16), y * (1 + d / 16)) for x, y in c.ring(17.6, 12)], 2)
    c.box("walls", 0, 0, s, s, 0, 9.4)
    c.box("trim", 0, 0, s + 0.4, s + 0.4, 9.1, 9.5)
    # անկյունները ցածր են, խաչի թևերը՝ բարձր
    c.solid["roof"].append(f"(cone({n((s + 0.8) / math.sqrt(2))},9.6,1.5,segs=4) | rot(0,0,45) | move(0,0,{n(9.5 + 0.75)}))")
    for ax in ("x", "y"):
        size = (s - 0.02, 9.4) if ax == "x" else (9.4, s - 0.02)
        c.box("walls", 0, 0, size[0], size[1], 9, 12)
        c.gable(0, 0, 9.4, s, 12, 2.7, ax)
    for a in (0, 90, 180, -90):  # չորս խորանը՝ բազմանիստ
        ux, uy = math.cos(rad(a)), math.sin(rad(a))
        pts = [(half - 0.5, -4.7), (half + 1.6, -4.7), (half + 4.5, -2.1), (half + 4.5, 2.1), (half + 1.6, 4.7), (half - 0.5, 4.7)]
        turned = [(x * ux - y * uy, x * uy + y * ux) for x, y in pts]
        c.prism("walls", turned, 0, 9.2)
        wide = [((x + (0.35 if x > half else 0)) * ux - y * 1.07 * uy, (x + (0.35 if x > half else 0)) * uy + y * 1.07 * ux) for x, y in pts]
        c.prism("trim", wide, 8.9, 9.3)
        bx, by = (half + 0.2) * ux, (half + 0.2) * uy
        c.solid["roof"].append(f"(cone(5.4,1.0,2.2,segs=12) | move({n(bx)},{n(by)},{n(9.3 + 1.05)}))")
        for k in (-1, 1):
            px, py = half + 3.05, 3.4 * k
            c.window(px * ux - py * uy, px * uy + py * ux, 3.6, a + 42 * k, 0.8, 2.5)
            qx, qy = half, 8.6 * k
            c.window(qx * ux - qy * uy, qx * uy + qy * ux, 3.8, a, 0.9, 2.5)
        if a != -90:
            c.window((half + 4.5) * ux, (half + 4.5) * uy, 3.6, a, 0.9, 2.7)
            c.belfry((half + 0.8) * ux, (half + 0.8) * uy, 12.2, 1.7, 6, 3, 3.1)  # XVIII դարի զանգակատները
    c.box("walls", 0, 0, 10.4, 10.4, 11.5, 15.2)
    c.box("trim", 0, 0, 10.8, 10.8, 14.9, 15.3)
    c.drum("walls", 5.3, 12, 15.2, 21.6)
    c.drum("trim", 5.6, 12, 21.3, 21.8)
    c.facets(5.3, 12, 16.9, 0.75, 2.8, blind=(1.9, 4.2))
    c.cone("roof", 5.95, 12, 21.75, 8.2)
    c.cross(0, 0, 29.95, 2.2)
    # արևմտյան եռահարկ զանգակատունը (1654–1658)
    y = -half - 6.9
    c.box("base", 0, y, 8.8, 8.8, -0.6, 0.05)
    c.box("walls", 0, y, 8, 8, 0, 8.2)
    for a, x, yy in ((-90, 0, y - 4), (0, 4, y), (180, -4, y)):
        c.cuts["walls"].append(c._slot(x, yy, -0.2, a, 4.2, 6.6, 3.4))
        c.solid["dark"].append(c._slot(x, yy, 0.04, a, 4.18, 6.3, 3.6, front=-3.1))
    c.box("trim", 0, y, 8.4, 8.4, 7.9, 8.4)
    c.box("walls", 0, y, 6.4, 6.4, 8.3, 13.4)
    for a, x, yy in ((-90, 0, y - 3.2), (0, 3.2, y), (180, -3.2, y), (90, 0, y + 3.2)):
        c.cuts["walls"].append(c._slot(x, yy, 9.2, a, 2.7, 3.6, 1.6))
        c.solid["dark"].append(c._slot(x, yy, 9.2, a, 2.68, 3.58, 1.8, front=-1.4))
    c.box("trim", 0, y, 6.8, 6.8, 13.1, 13.6)
    c.belfry(0, y, 14, 2.5, 8, 4, 3.8)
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


def karmravor():
    c = Church((0.72, 0.38, 0.28), roof=(0.66, 0.24, 0.15))
    c.steps(rect(0, 0, 7.2, 8.2), 3, 0.25, 0.35)
    for size in ((3.7, 7.6), (6.6, 3.7)):
        c.box("walls", 0, 0, *size, 0, 5)
        c.box("trim", 0, 0, size[0] + 0.24, size[1] + 0.24, 4.78, 5.05)
    c.gable(0, 0, 3.7, 7.6, 5.05, 1.35, "y", 0.25, 0.22)
    c.gable(0, 0, 3.7, 6.6, 5.05, 1.35, "x", 0.25, 0.22)
    c.box("walls", 0, 0, 3.7, 3.7, 4.8, 6.6)
    c.box("trim", 0, 0, 3.9, 3.9, 6.4, 6.65)
    c.drum("walls", 1.95, 8, 6.6, 8.7)
    c.drum("trim", 2.1, 8, 8.5, 8.78)
    c.facets(1.95, 8, 7.15, 0.32, 0.95, every=2)
    c.frustum("roof", 2.3, 1.5, 8, 8.75, 0.95)
    c.cone("roof", 1.5, 8, 9.68, 0.85)
    c.cross(0, 0, 10.5, 0.8)
    c.door(0, -3.8, -90, 0.95, 2.1)
    c.window(0, -3.8, 3.2, -90, 0.38, 0.95)
    c.window(0, 3.8, 2.3, 90, 0.38, 1.1)
    for s, a in ((1, 0), (-1, 180)):
        c.window(s * 3.3, 0, 2.3, a, 0.38, 1.1)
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


CHURCHES = {"yereruyk": yereruyk, "gayane": gayane, "aruch": aruch, "etchmiadzin": etchmiadzin, "mastara": mastara, "hripsime": hripsime, "karmravor": karmravor, "zvartnots": zvartnots}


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
        print(f"== {key} [{job.returncode}] {os.path.getsize(os.path.join(OUT, key + '.glb')) // 1024 if os.path.exists(os.path.join(OUT, key + '.glb')) else 0} KB\n{text[-700:]}")

# Ինչ է անում այս ֆայլը. կառուցում է ութ իրական եկեղեցու դրսի մոդելը. արդյունքը բացում է app/church3d/types-stage.tsx-ը։
