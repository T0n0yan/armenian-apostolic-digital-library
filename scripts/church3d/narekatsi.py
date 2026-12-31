"""Արմավիրի Սուրբ Գրիգոր Նարեկացի (2014)՝ տիրոջ լուսանկարներից (2026-12-25)։
Արևմտյան ճակատը, հարավային զանգակատունը և արևելյան կողմը՝ նկարներից, հյուսիսային կողմը նկարում չկա (⚑ ենթադրված է)։ Չափերը մոտավոր են (մետր)։"""
import math

from church_details import bell, front, khachkar_cross, pitched
from church_kit import Church, n, p3, rad
from narekatsi_portal import portal

W, L, EAVE, RISE = 15.0, 23.0, 7.2, 4.7
WEST, SOUTH = -L / 2, W / 2
PORCH_Y, PORCH = 0.0, 5.2  # զանգակատունը հարավային պատի մեջտեղում է (տիրոջ ուղղումը, 2026-12-25)


def grille(c, x, y, a, gate):
    """Մետաղե ճաղեր կամարի մեջ՝ վերևը կամարաձև։ `gate`՝ դիմացի երկփեղկ դարպասը. մյուս կողմերը փակ են (տիրոջ նկարածով, 2026-12-26)։"""
    x, y = x - 0.4 * math.cos(rad(a)), y - 0.4 * math.sin(rad(a))
    top = lambda u: 1.95 + 0.8 * math.sqrt(max(0, 1 - (u / 1.3) ** 2))  # կամարաձև ձողի բարձրությունը
    bar = lambda u0, u1, z0, z1, thick=0.03: front(c, "iron", [(u0, z0), (u1, z0), (u1, z1), (u0, z1)], x, y, 0, a, thick, thick)
    for i in range(9):
        u = -1.16 + 0.29 * i
        if gate and i == 4:
            continue  # մեջտեղում փեղկերի ձողերն են
        front(c, "iron", [(u - 0.022, 0.08), (u + 0.022, 0.08), (u + 0.022, top(u) + 0.2), (u, top(u) + 0.32), (u - 0.022, top(u) + 0.2)], x, y, 0, a, 0.022, 0.022)
    for z in (0.22, 1.1):
        bar(-1.2, 1.2, z, z + 0.05)
    edge = [-1.2 + 0.3 * i for i in range(9)]
    front(c, "iron", [(u, top(u)) for u in edge] + [(u, top(u) + 0.06) for u in edge[::-1]], x, y, 0, a, 0.03, 0.03)
    if gate:
        for s in (-1, 1):  # երկու փեղկի միջնաձողերը և բռնակը
            bar(*sorted((s * 0.02, s * 0.075)), 0.08, top(0) + 0.1, 0.04)
            bar(*sorted((s * 0.09, s * 0.2)), 1.2, 1.26, 0.07)


def tower(c):
    """Հարավային մուտքը՝ երեք կողմից բաց կամարներով, ճաղերով փակված, վրան ութանիստ զանգակատունը. ներսում՝ եկեղեցու փայտե դուռը։"""
    x, half = SOUTH + PORCH / 2, PORCH / 2
    c.box("walls", x, PORCH_Y, PORCH, PORCH, 0, 5.4)
    c.box("base", x, PORCH_Y, PORCH + 0.35, PORCH + 0.35, 0, 0.95)
    pitched(c, half, 5.4, 1.75, SOUTH - 0.2, SOUTH + PORCH, "x", PORCH_Y, 0.3, 0.3, 0.16, "eave")
    inner = f"box({n(PORCH - 0.8)},{n(PORCH - 1.6)},5.4,at={p3(SOUTH + PORCH / 2 - 0.4, PORCH_Y, 2.3)})"
    sides = ((0, SOUTH + PORCH, PORCH_Y), (90, x, PORCH_Y + half), (-90, x, PORCH_Y - half))
    c.cuts["walls"].append(inner)
    c.cuts["base"].append(f"box({n(PORCH - 0.9)},{n(PORCH - 1.7)},5.4,at={p3(SOUTH + PORCH / 2 - 0.4, PORCH_Y, 2.3)})")
    for a, px, py in sides:  # հիմքի բացվածքը 5 սմ նեղ է, որ գորշ և կարմիր քարերը նույն հարթության վրա չլինեն
        c.cuts["walls"].append(c._slot(px, py, -0.4, a, 2.5, 4.6, 1.6))
        c.cuts["base"].append(c._slot(px, py, -0.4, a, 2.4, 4.6, 1.6))
        grille(c, px, py, a, gate=a == 0)
    c.box("portal", x, PORCH_Y, PORCH + 0.2, PORCH + 0.2, -0.05, 0.08)
    for a, px, py in sides:
        c.solid["trim"].append(f"({c._slot(px, py, 2.7, a, 3.4, 1.95, 0.1, front=0.07)} | cut({c._slot(px, py, -0.4, a, 2.5, 4.6, 0.6)}))")
    # փայտե դուռը՝ մուգ քարե կամարի տակ
    c.box("wood", SOUTH + 0.04, PORCH_Y, 0.14, 2.0, 0.08, 2.9)
    c.solid["panel"].append(f"box(0.1,0.56,0.58,at=[{','.join(p3(SOUTH + 0.12, PORCH_Y + s * 0.48, z) for s in (-1, 1) for z in (0.62, 1.5, 2.38))}])")
    c.solid["trim"].append(f"({c._slot(SOUTH, PORCH_Y, 0.08, 0, 2.8, 4.4, 0.1, front=0.2)} | cut({c._slot(SOUTH, PORCH_Y, -0.5, 0, 2.0, 4.58, 0.6)}))")
    front(c, "trim", khachkar_cross(0.75), SOUTH, PORCH_Y, 3.1, 0, 0.08)
    # զանգակատունը
    c.drum("walls", 2.05, 8, 5.2, 9.2, x, PORCH_Y)
    c.drum("trim", 2.22, 8, 9.0, 9.22, x, PORCH_Y)
    c.drum("trim", 2.36, 8, 9.2, 9.42, x, PORCH_Y)
    c.columns(x, PORCH_Y, 1.78, 8, 9.4, 10.95, 0.2, "trim", 22.5)
    at = ",".join(p3(x + 1.78 * math.cos(rad(22.5 + 45 * i)), PORCH_Y + 1.78 * math.sin(rad(22.5 + 45 * i)), z) for i in range(8) for z in (9.5, 10.85))
    c.solid["trim"].append(f"cyl(0.28,0.16,segs=10,at=[{at}])")
    # զանգի տակը բաց է. ներքևից՝ սրահից, զանգը երևում է (տիրոջ ուղղումը, 2026-12-26)
    shaft = f"extrude2d([{','.join(f'({n(px)},{n(py)})' for px, py in c.ring(1.52, 8, x, PORCH_Y))}],4.5,9.6)"
    for part in ("walls", "trim", "roof", "eave"):
        c.cuts[part].append(shaft)
    # մեծ զանգը՝ կախված գերանից
    c.box("wood", x, PORCH_Y, 0.2, 3.3, 10.72, 10.92)
    bell(c, x, PORCH_Y, 9.58)
    c.drum("walls", 2.12, 8, 10.9, 11.55, x, PORCH_Y)
    c.drum("trim", 2.3, 8, 11.5, 11.72, x, PORCH_Y)
    c.drum("eave", 2.5, 8, 11.7, 11.82, x, PORCH_Y)
    c.cone("roof", 2.48, 8, 11.8, 2.5, x, PORCH_Y)
    c.cross(x, PORCH_Y, 14.25, 1.3)


def narekatsi():
    c = Church((0.76, 0.43, 0.29), (0.70, 0.40, 0.27), roof=(0.66, 0.43, 0.35), masonry="patch", pane="glass")
    c.colors.update(base=(0.52, 0.53, 0.55), portal=(0.70, 0.63, 0.61), carved=(0.80, 0.73, 0.69), khach=(0.64, 0.38, 0.28), groove=(0.38, 0.22, 0.16), lattice=(0.78, 0.47, 0.35), braid=(0.78, 0.47, 0.35), wood=(0.46, 0.30, 0.19), panel=(0.22, 0.13, 0.08), oak=(0.53, 0.40, 0.30), oakacross=(0.53, 0.40, 0.30), bell=(0.72, 0.50, 0.20), iron=(0.17, 0.14, 0.13), eave=(0.36, 0.13, 0.10), cross=(0.60, 0.55, 0.48))
    for part in ("portal", "eave", "carved", "khach", "groove", "lattice", "braid", "oak", "oakacross", "panel", "bell", "iron"):
        c.solid[part], c.cuts[part] = [], []
    c.box("walls", 0, 0, W, L, 0, EAVE)
    c.box("base", 0, 0, W + 0.36, L + 0.36, 0, 0.95)
    c.box("base", 0, 0, W + 0.8, L + 0.8, 0, 0.4)
    pitched(c, W / 2, EAVE, RISE, -L / 2, L / 2, edge="eave")
    # արևելքում միջին մասը երկու փոքր աստիճանով դուրս է գալիս նույն տանիքի տակ
    for k, out in ((4.3, 0.5), (3.6, 1.15)):  # կատարը մի քանի մմ ցածր է, որ հարթությունները չհամընկնեն
        pitched(c, W / 2, EAVE - out * 0.02, RISE, L / 2 - 0.4, L / 2 + out, clip=k, over=0.3, edge="eave")
        c.box("walls", 0, L / 2 + out / 2 - 0.2, 2 * k, out + 0.4, 0, EAVE)
        c.box("base", 0, L / 2 + out / 2 - 0.2, 2 * k + 0.36, out + 0.76, 0, 0.95)
        c.box("base", 0, L / 2 + out / 2 - 0.2, 2 * k + 0.8, out + 1.2, 0, 0.4)
    for s in (-1, 1):  # քիվի ծայրերը ճակատներին
        for y, a in ((L / 2, 1), (-L / 2, -1)):
            c.box("trim", s * (W / 2 - 0.7), y + a * 0.12, 1.5, 0.3, EAVE - 0.42, EAVE - 0.05)
        c.box("trim", s * 3.1, L / 2 + 1.27, 1.2, 0.3, EAVE + RISE * (1 - 3.6 / (W / 2)) - 0.42, EAVE + RISE * (1 - 3.6 / (W / 2)) - 0.05)
        c.box("trim", s * (W / 2 + 0.1), 0, 0.3, L + 0.3, EAVE - 0.3, EAVE - 0.02)
        c.window(s * 5.9, L / 2, 3.9, 90, 0.6, 1.35)
        c.window(s * 5.8, -L / 2, 3.9, -90, 0.6, 1.35)
    c.window(0, L / 2 + 1.15, 3.9, 90, 0.6, 1.35)
    c.cuts["trim"].append(f"box({n(PORCH + 0.6)},{n(PORCH - 0.6)},3,at={p3(SOUTH + PORCH / 2, PORCH_Y, EAVE)})")
    # Զանգակատան երկու կողմում՝ երկուական միանման պատուհան. զանգակատնից մինչև պատի ծայրը հեռավորությունները հավասար են։
    gap = (L - PORCH) / 6
    for k in (-2, -1, 0, 1, 2):  # հյուսիսային պատին՝ հինգ պատուհան, իրարից և ծայրերից հավասար հեռու
        c.window(-SOUTH, k * L / 6, 2.6, 180, 0.8, 2.5)
    for s in (-1, 1):
        for k in (1, 2):
            y = PORCH_Y + s * (PORCH / 2 + k * gap)
            c.window(SOUTH, y, 2.6, 0, 0.8, 2.5)
    portal(c, WEST)
    tower(c)
    return c

# Ինչ է անում այս ֆայլը. Արմավիրի Նարեկացու դրսի ձևը (արևմտյան շքամուտքը՝ narekatsi_portal.py). կառուցում է churches.py-ը։
