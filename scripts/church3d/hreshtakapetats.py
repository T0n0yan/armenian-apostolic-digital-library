"""Վաղարշապատի Սրբոց Հրեշտակապետաց եկեղեցին՝ Wikimedia Commons-ի լուսանկարներից (2027-01-01)։
Հիմքի չափը OpenStreetMap-ի եզրագծից է (մոտ 16 մ), բարձրությունները հաշված են լուսանկարից, մոտավոր են (⚑)։
Շրջանը 16 մաս է. 15-ը ծալքավոր նիստեր են, արևելյանը՝ խորանի ծավալը (hreshtakapetats_parts.py)։"""
import math

from church_details import front, khachkar_cross, shape
from church_kit import Church, n
from hreshtakapetats_door import entrance
from hreshtakapetats_parts import altar, emblem, side_door, turret
from lusavorich_parts import reach, spot

BAY, FLAT = 22.5, 7.85  # մեկ նիստի անկյունը և նրա հեռավորությունը կենտրոնից
HALF = FLAT * math.tan(math.radians(BAY / 2))
DEEP = 0.72  # ծալքի խորությունը նիստի մեջտեղում
SPRING, ARCH = 11.2, 0.95  # կամարի սկիզբը և բարձրությունը
VALLEY, PEAK = 12.35, 14.3  # ներքևի ատամնաշարի ցածր և բարձր կետերը
STEP, DRUM = 11.25, 7.5  # վերևի մասի մեկ քայլը և թմբուկի պատը
EAST = 90


def arc(half, low, high, count=8):
    """Կամարի կետերը՝ աջից ձախ։"""
    return [(half * math.cos(math.pi * i / count), low + high * math.sin(math.pi * i / count)) for i in range(count + 1)]


def fold(c, a):
    """Նիստի եռանկյուն ծալքը, որ վերևում հովհարի պես փակվում է կամարի տակ։"""
    low, top, out = 10.0, SPRING + ARCH, 0.4
    rows = [(-1, 1, 1), (low, 1, 1)]
    for i in range(1, 9):
        z = low + (top - low) * i / 8.0
        wide = 1 if z <= SPRING else math.sqrt(max(0, 1 - ((z - SPRING) / ARCH) ** 2))
        rows.append((z, max(0.03, wide), max(0.03, math.sqrt(max(0, 1 - ((z - low) / (top - low)) ** 2)))))
    def cut(wide, deep):
        w, d = (HALF - 0.01) * wide, DEEP * deep
        return [spot(a, t, u) for t, u in ((FLAT + out, -w), (FLAT + out, w), (FLAT, w), (FLAT - d, 0), (FLAT, -w))]
    c.cuts["walls"].append(f"loft([{','.join(f'({n(z)},{shape(cut(w, d))})' for z, w, d in rows)}])")


def gable(c, a):
    """Նիստի սրածայր ճակտոնը կամարի վրա և նրա բարակ քարե ծածկը։"""
    k = HALF + 0.03
    front(c, "walls", [(-k, SPRING + 0.05), (k, SPRING + 0.05), (k, VALLEY), (0, PEAK), (-k, VALLEY)], *spot(a, FLAT), 0, a, 0.13, 1.2)
    for s in (-1, 1):
        front(c, "roof", [(0, PEAK - 0.02), (s * (k + 0.03), VALLEY - 0.02), (s * (k + 0.03), VALLEY + 0.16), (0, PEAK + 0.16)], *spot(a, FLAT), 0, a, 0.26, 1.2)


def windows(c, a):
    """Երկու իրար վրա պատուհան՝ ներքևինը դեպի վար նեղացող։"""
    at = spot(a, DRUM)
    front(c, "walls", [(-0.27, 14.75), (0.27, 14.75), (0.44, 17.35), (-0.44, 17.35)], *at, 0, a, 0.3, 0.6, cut=True)
    front(c, "walls", [(-0.42, 17.85), (0.42, 17.85), (0.3, 18.65), (-0.3, 18.65)], *at, 0, a, 0.3, 0.6, cut=True)
    front(c, "trim", [(-0.75, 17.42), (0, 17.3), (0.75, 17.42), (0.75, 17.72), (0, 17.84), (-0.75, 17.72)], *at, 0, a, 0.1)


def crest(c, a):
    """Պատուհանների արանքի սյունը՝ սկավառակով, վրան կամար և վերևի ատամը։"""
    half = (DRUM + 0.15) * math.tan(math.radians(STEP / 2)) + 0.01
    at = spot(a, DRUM)
    front(c, "trim", [(-0.42, 14.6), (0.42, 14.6), (0.24, 18.5), (-0.24, 18.5)], *at, 0, a, 0.1)
    front(c, "trim", [(x * 1.0, z) for x, z in [(0.31 * math.cos(math.pi * i / 6), 18.75 + 0.31 * math.sin(math.pi * i / 6)) for i in range(12)]], *at, 0, a, 0.15)
    front(c, "walls", [(-half, 18.75), (-half, 22.0), (half, 22.0), (half, 18.75)] + arc(half - 0.03, 18.75, 0.62, 6), *at, 0, a, 0.16)


def roof(c, a):
    """Ծալքավոր վեղարի մեկ ծալքը՝ պատի ատամով։"""
    edge, tip, top = DRUM + 0.2, 0.5, 26.5
    k = math.tan(math.radians(STEP / 2))
    def cut(t, lift):
        part = (t - tip) / (edge - tip)
        return t * k + 0.012, top + lift - (top - 21.85) * part, top + lift - (top - 23.3) * part
    def wall(t):
        w, low, high = cut(t, 0)
        return [(-w, 20.5), (w, 20.5), (w, low), (0, high), (-w, low)]
    def plate(t):
        (w, low, high), (_, low1, high1) = cut(t, -0.02), cut(t, 0.16)
        return [(-w, low), (0, high), (w, low), (w, low1), (0, high1), (-w, low1)]
    reach(c, "walls", a, [(tip, wall(tip)), (edge, wall(edge))])
    reach(c, "roof", a, [(tip, plate(tip)), (edge + 0.14, plate(edge + 0.14))])


def hreshtakapetats():
    c = Church((0.71, 0.62, 0.61), (0.67, 0.585, 0.575), roof=(0.57, 0.49, 0.475), masonry="mixed", pane="glass")
    for part in ("mixed_altar", "bell", "rail", "carved"):
        c.solid[part], c.cuts[part] = [], []
    c.colors.update(glass=(0.20, 0.25, 0.29), base=(0.55, 0.51, 0.48), mixed_altar=c.colors["walls"], bell=(0.30, 0.24, 0.14), wood=(0.22, 0.07, 0.04), rail=(0.42, 0.15, 0.08), carved=(0.34, 0.27, 0.26))
    c.steps(lambda d: c.ring(8.25 + d, 16), 1, 0.25, 0.9)
    c.drum("walls", FLAT / math.cos(math.radians(BAY / 2)), 16, 0, VALLEY - 0.06)
    c.drum("walls", DRUM / math.cos(math.radians(STEP / 2)), 32, 12, 21.6, turn=STEP / 2)
    c.drum("glass", 7.1, 32, 14.5, 18.9, turn=STEP / 2)
    for i in range(16):
        a = i * BAY
        if a != EAST:
            fold(c, a)
            gable(c, a)
    for i in range(32):
        a = i * STEP
        if abs(a - EAST) > 24:
            windows(c, a)
        if abs(a + STEP / 2 - EAST) > 24:
            crest(c, a + STEP / 2)
        roof(c, a + STEP / 2)
    for a in (-BAY, 0, BAY):  # հարավային ճակտոնների խաչերը
        front(c, "trim", khachkar_cross(0.75), *spot(a, FLAT + 0.13), 12.6, a, 0.08)
    altar(c)
    entrance(c, -90, FLAT)
    side_door(c, FLAT, HALF, DEEP)
    emblem(c, -STEP / 2, DRUM)
    turret(c, 26.0)
    return c

# Ինչ է անում այս ֆայլը. կառուցում է Սրբոց Հրեշտակապետաց եկեղեցու դրսի մոդելը. կանչում է churches.py-ը։
