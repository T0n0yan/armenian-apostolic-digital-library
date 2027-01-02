"""Խոր Վիրապի արևմտյան սյունազարդ զանգակատունը՝ մուգ քարից, երեք կողմից կամարներով, վրան՝ վեցանիստ զանգատեղը։"""
import math

from church_details import band, bell, front, order, pitched
from church_kit import n, rad
from ornaments import box2, rays, relief_cross

P, HALF, LEVEL = "basalt_porch", 2.75, 0.9  # քարի տեսակը, կես լայնությունը և հատակի բարձրությունը


def tower(c, west):
    y = west - HALF
    sides = ((0, HALF, y), (180, -HALF, y), (-90, 0, y - HALF))
    c.box(P, 0, y + 0.1, 2 * HALF, 2 * HALF + 0.2, 0, 7.2)
    pitched(c, HALF, 6.9, 1.95, y - HALF, west + 0.1, over=0.05, out=0.14, thick=0.2, wall=P, roof="sill")
    pitched(c, HALF, 6.86, 1.95, -HALF, HALF, "x", y, 0.05, 0.14, 0.2, wall=P, roof="sill")
    c.cuts[P].append(f"box({n(2 * HALF - 1.5)},{n(2 * HALF)},5.6,at=(0,{n(y + 0.75)},{n(LEVEL + 2.8)}))")
    for a, px, py in sides:
        at = (px, py, 0)
        c.cuts[P].append(c._slot(px, py, LEVEL, a, 2.9, 5.35, 1.6))
        for k, (thick, out) in enumerate(((0.14, 0.05), (0.3, 0.1))):  # կամարի երկու շարք գոտին
            w = 2.9 + 0.3 * k
            band(c, "rib", px, py, LEVEL + 3.9, a, w, thick, out, 15)
        for s in (-1, 1):
            front(c, "rib", box2(s * 1.58 - 0.09, LEVEL + 1.1, s * 1.58 + 0.09, LEVEL + 3.95), *at, a, 0.09)
            front(c, "rib", box2(s * 2.62 - 0.09, LEVEL + 1.1, s * 2.62 + 0.09, 6.9), *at, a, 0.08)
            relief_cross(c, "rib", s * 2.1, LEVEL + 1.45, 1.35, at, a, 0.08)
            front(c, "rib", box2(s * 2.1 - 0.3, LEVEL + 1.35, s * 2.1 + 0.3, LEVEL + 1.5), *at, a, 0.1)
            front(c, "rib", order([(s * 1.45, 0), (s * 2.86, 0), (s * 2.86, LEVEL + 0.95), (s * 2.78, LEVEL + 1.1), (s * 1.45, LEVEL + 1.1)]), *at, a, 0.12)
        front(c, "rib", [(-0.16, LEVEL + 5.25), (0.16, LEVEL + 5.25), (0.24, LEVEL + 5.85), (-0.24, LEVEL + 5.85)], *at, a, 0.16)  # կամարի փակող քարը
    floor(c, west, y)
    lantern(c, y + 0.05)
    entrance(c, west)


def floor(c, west, y):
    """Բարձր հատակը և արևմուտքից ու հարավից իջնող աստիճանները։"""
    c.box("base", 0, y, 2 * HALF - 0.1, 2 * HALF, 0, LEVEL)
    for i in range(5):
        d = 0.35 * (i + 1)
        c.box("base", 0, (west + y - HALF - d) / 2, 2 * (HALF + d), west - (y - HALF - d), -0.3, LEVEL - 0.19 * (i + 1))


def lantern(c, y):
    """Վեցսյուն զանգատեղը։"""
    c.box(P, 0, y, 3.5, 3.5, 7.2, 9.1)
    c.solid["sill"].append(f"(cone(2.7,1.7,0.55,segs=4) | rot(0,0,45) | move(0,{n(y)},9.3))")
    c.drum("rib", 1.72, 6, 9.3, 9.72, 0, y)
    c.drum("dark", 1.0, 6, 9.6, 9.75, 0, y)
    c.columns(0, y, 1.42, 6, 9.6, 11.9, 0.19, "rib", 30, 8)
    for z0, z1 in ((9.7, 9.95), (11.55, 11.95)):
        c.columns(0, y, 1.42, 6, z0, z1, 0.28, "rib", 30, 8)
    c.drum("basalt_ring", 1.68, 6, 11.85, 13.0, 0, y)
    inner = ",".join(f"({n(px)},{n(py)})" for px, py in c.ring(1.2, 6, 0, y))
    c.cuts["basalt_ring"].append(f"extrude2d([{inner}],11,12.85)")
    flat = 1.68 * math.cos(rad(30))
    for i in range(6):
        a = 60 * i
        c.cuts["basalt_ring"].append(c._slot(flat * math.cos(rad(a)), y + flat * math.sin(rad(a)), 11.3, a, 1.0, 1.25, 1))
    c.drum("rib", 1.84, 6, 12.9, 13.12, 0, y)
    c.cone("roof", 2.06, 6, 13.1, 2.5, 0, y, top=0.2)
    c.cone("rib", 0.34, 10, 15.35, 0.4, 0, y, top=0.18)
    c.solid["rib"].append(f"sphere(0.24,segs=12,rings=8,at=(0,{n(y)},15.85))")
    c.cross(0, y, 16.05, 1.1)
    bell(c, 0, y, 10.75, 0.62, 14)
    c.box("bell", 0, y, 2.4, 0.12, 11.55, 11.7)


def entrance(c, west):
    """Եկեղեցու դուռը՝ փորագիր կամարի տակ։"""
    at = (0, west, 0)
    c.cuts["walls"].append(c._slot(*at[:2], LEVEL, -90, 1.3, 2.35, 0.6, False))
    for s in (-1, 1):
        front(c, "wood", box2(min(s * 0.01, s * 0.67), LEVEL, max(s * 0.01, s * 0.67), LEVEL + 2.4), 0, west + 0.3, 0, -90, 0, 0.2)
        for z in (0.2, 0.75, 1.3, 1.85):
            front(c, "panel", box2(min(s * 0.1, s * 0.58), LEVEL + z, max(s * 0.1, s * 0.58), LEVEL + z + 0.42), 0, west + 0.3, 0, -90, 0.05)
        front(c, "braid", box2(s * 1.12 - 0.2, LEVEL, s * 1.12 + 0.2, LEVEL + 3.05), *at, -90, 0.08)
    band(c, "braid", *at[:2], LEVEL + 3.0, -90, 1.84, 0.4, 0.08, 15)
    rays(c, "relief", 0.7, 0.9, LEVEL + 3.0, at, -90, 11, 0.07)

# Ինչ է անում այս ֆայլը. Խոր Վիրապի զանգակատունն ու մուտքը. կանչում է khor_virap.py-ը։
