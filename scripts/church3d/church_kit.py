"""Եկեղեցիների դրսի մոդելների «աղյուսները»՝ պատ, տանիք, գմբեթ, պատուհան, զանգակատուն։
Չափերը մետրով են. առանցքներ՝ x՝ հարավ (+), y՝ արևելք (+), z՝ վեր։"""
import math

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
    def __init__(self, stone, stone2=None, roof=(0.42, 0.36, 0.31), masonry="walls", pane="dark", nudge=0.0):
        """`masonry`՝ պատի քարաշարի տեսակը (app/church3d/stone.ts), `pane`՝ ինչ է երևում պատուհանի մեջ (`dark` կամ `glass`), `nudge`՝ քանի մետրով է տարբերվում ամեն հաջորդ քանդակի խորությունը, որ մակերեսները իրար վրա չընկնեն։"""
        self.nudge = nudge
        self.masonry, self.pane = masonry, pane
        stone, roof, stone2 = calm(stone), calm(roof), stone2 and calm(stone2)
        self.colors = {"walls": stone, "trim": stone2 or tuple(c * 0.86 for c in stone), "roof": roof, "dark": (0.10, 0.075, 0.06), "cross": (0.86, 0.66, 0.26), "base": (0.33, 0.30, 0.28), "glass": (0.50, 0.60, 0.66), "wood": (0.44, 0.24, 0.10)}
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

    def gable(self, cx, cy, width, length, z0, rise, axis="y", over=0.45, thick=0.4, wall="walls"):
        """Երկթեք տանիք. `axis`՝ կատարի ուղղությունը, `width`՝ դրան ուղղահայաց։"""
        w = width / 2 + over
        turn = " | rot(0,0,90)" if axis == "x" else ""
        def body(half, low, top, long):
            pts = [(-half, low), (half, low), (half, top), (0, top + rise * half / (width / 2)), (-half, top)]
            shape = ",".join(f"({n(x)},{n(y)})" for x, y in pts)
            return f"(extrude2d([{shape}],{n(-long / 2)},{n(long / 2)}) | rot(90,0,0){turn} | move({n(cx)},{n(cy)},{n(z0)}))"
        self.solid["roof"].append(body(w, 0, thick, length + 2 * over))
        if wall:  # ճակտոնի պատը երևում է տանիքի տակից
            self.solid[wall].append(f"(extrude2d([({n(-width / 2)},-0.3),({n(width / 2)},-0.3),({n(width / 2)},0.02),(0,{n(rise + 0.02)}),({n(-width / 2)},0.02)],{n(-length / 2 - over * 0.55)},{n(length / 2 + over * 0.55)}) | rot(90,0,0){turn} | move({n(cx)},{n(cy)},{n(z0)}))")

    def cross(self, cx, cy, z, size=1.6, segs=10):
        t = size * 0.11
        self.box("cross", cx, cy, t, t, z - 0.4, z + size)
        self.box("cross", cx, cy, size * 0.62, t * 0.95, z + size * 0.56, z + size * 0.56 + t)
        self.solid["cross"].append(f"sphere({n(size * 0.13)},segs={segs},rings={segs * 3 // 5},at={p3(cx, cy, z)})")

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
        self.solid[self.pane].append(self._slot(x, y, z - 0.02, a, w + 0.04, h + 0.04, depth + 0.15, front=-depth + 0.08))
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

    def niche(self, x, y, a, w, h, depth, z=0.0, part="walls"):
        """Եռանկյուն խորշ պատի մեջ (հայկական ճարտարապետության հատկանիշ), վերևում՝ կամարաձև։"""
        ux, uy = math.cos(rad(a)), math.sin(rad(a))
        tx, ty = -uy, ux
        half = w / 2
        tri = [(x + tx * half + ux * 0.3, y + ty * half + uy * 0.3), (x - tx * half + ux * 0.3, y - ty * half + uy * 0.3), (x - tx * half, y - ty * half), (x - ux * depth, y - uy * depth), (x + tx * half, y + ty * half)]
        area = sum(tri[i][0] * tri[(i + 1) % 5][1] - tri[(i + 1) % 5][0] * tri[i][1] for i in range(5))
        if area < 0:
            tri.reverse()
        body = "extrude2d([" + ",".join(f"({n(px)},{n(py)})" for px, py in tri) + f"],{n(z)},{n(z + h)})"
        self.cuts[part].append(f"({body} | intersect({self._slot(x, y, z - 0.2, a, w + 0.02, h + 0.2, depth + 0.3, front=0.5)}))")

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

    def columns(self, cx, cy, r, count, z0, z1, cr=0.16, part="trim", turn=0, segs=10):
        at = ",".join(p3(cx + r * math.cos(rad(turn + 360 * i / count)), cy + r * math.sin(rad(turn + 360 * i / count)), (z0 + z1) / 2) for i in range(count))
        self.solid[part].append(f"cyl({n(cr)},{n(z1 - z0)},segs={segs},at=[{at}])")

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
            bundles = [f"union([{', '.join(solids[i:i + 400])}])" for i in range(0, len(solids), 400)]  # Sculta-ն մեկ անգամից 512 մարմին է միավորում
            lines.append(f"_{part}_raw = " + (bundles[0] if len(bundles) == 1 else f"union([{', '.join(bundles)}])"))
            cut = f" | cut(union([{', '.join(self.cuts[part])}]))" if self.cuts[part] else ""
            r, g, b = self.colors[part]
            shiny = "metallic=0.7,roughness=0.35" if part == "cross" else "roughness=0.92"
            lines.append(f'{part} = _{part}_raw{cut} | mat("{self.masonry if part == 'walls' else part}",color=({r:.3f},{g:.3f},{b:.3f}),{shiny}) | flat()')
        return "\n".join(lines) + "\n"


def rect(cx, cy, sx, sy):
    return lambda d: [(cx - sx / 2 - d, cy - sy / 2 - d), (cx + sx / 2 + d, cy - sy / 2 - d), (cx + sx / 2 + d, cy + sy / 2 + d), (cx - sx / 2 - d, cy + sy / 2 + d)]

# Ինչ է անում այս ֆայլը. Sculta-ի սցենար գրող «Church» դասը. օգտագործում են churches.py-ը և բոլոր եկեղեցիների ֆայլերը։
