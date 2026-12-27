"""Արմավիրի Սուրբ Գրիգոր Նարեկացի (2014)՝ տիրոջ լուսանկարներից (2026-12-25)։
Արևմտյան ճակատը, հարավային զանգակատունը և արևելյան կողմը՝ նկարներից, հյուսիսային կողմը նկարում չկա (⚑ ենթադրված է)։ Չափերը մոտավոր են (մետր)։"""
import math

from church_details import bell, front, khachkar_cross, pitched
from church_kit import Church, n, p3, rad

W, L, EAVE, RISE = 15.0, 23.0, 7.2, 4.7
WEST, SOUTH = -L / 2, W / 2
PORCH_Y, PORCH = 0.0, 5.2  # զանգակատունը հարավային պատի մեջտեղում է (տիրոջ ուղղումը, 2026-12-25)


def portal(c):
    """Գորշ քարե շքամուտքը՝ խաչքանդակով, սիրամարգներով, երկու սյունով և երկու խաչքարով։"""
    face = WEST - 0.55
    for k in (-1, 1):
        c.box("portal", k * 2.9, WEST - 0.2, 2.2, 0.7, 0, 8.3)
        c.box("base", k * 3.0, WEST - 0.25, 2.1, 0.8, 0, 0.95)
    c.box("portal", 0, WEST, 4, 0.4, 0, 8.3)  # խորքը, ուր քանդակներն են
    c.box("portal", 0, WEST - 0.2, 4, 0.7, 7.8, 8.3)
    c.box("portal", 0, WEST - 0.3, 8.3, 1.0, 8.3, 8.6)
    c.solid["portal"].append(f"loft([({n(8.58)},[(-4.15,{n(WEST - 0.8)}),(4.15,{n(WEST - 0.8)}),(4.15,{n(WEST + 0.2)}),(-4.15,{n(WEST + 0.2)})]),(8.95,[(-3.9,{n(WEST - 0.15)}),(3.9,{n(WEST - 0.15)}),(3.9,{n(WEST + 0.2)}),(-3.9,{n(WEST + 0.2)})])])")
    back = WEST - 0.2
    c.solid["portal"].append(f"box(0.2,0.4,0.42,at=[{','.join(p3(-1.53 + 0.34 * i, back - 0.12, 7.45) for i in range(10))}])")
    for k in (-1, 1):  # ծալքավոր շրջանակ
        for i in range(2):
            c.box("portal", k * (1.68 - 0.26 * i), back - 0.08 + 0.05 * i, 0.15, 0.3, 4.6, 7.05)
    # խաչքարը կենտրոնում
    for x, z, w, h in ((-0.6, 6.22, 0.14, 1.7), (0.6, 6.22, 0.14, 1.7), (0, 5.44, 1.3, 0.14), (0, 7.0, 1.3, 0.14)):
        c.box("carved", x, back - 0.04, w, 0.2, z - h / 2, z + h / 2)
    front(c, "carved", khachkar_cross(1.2), 0, back - 0.02, 5.6, -90, 0.16)
    for k in (-1, 1):  # խաչի տակի թևերը
        front(c, "carved", [(k * x, z) for x, z in ((0.05, 0), (0.3, 0.05), (0.4, 0.3), (0.34, 0.58), (0.27, 0.58), (0.29, 0.32), (0.2, 0.16))], 0, back - 0.02, 5.58, -90, 0.1)
    # սափորը և երկու սիրամարգը
    front(c, "carved", [(-0.12, 0), (0.12, 0), (0.24, 0.2), (0.2, 0.36), (0.07, 0.5), (0.07, 0.66), (0.13, 0.74), (-0.13, 0.74), (-0.07, 0.66), (-0.07, 0.5), (-0.2, 0.36), (-0.24, 0.2)], 0, back, 4.62, -90, 0.26)
    bird = [(0.29, 0.55), (0.37, 0.67), (0.48, 0.66), (0.53, 0.52), (0.6, 0.4), (0.82, 0.42), (1.2, 0.7), (1.33, 0.6), (1.08, 0.3), (1.5, 0.16), (1.52, 0.02), (0.9, 0.02), (0.55, 0.06), (0.36, 0.2), (0.34, 0.36), (0.41, 0.52)]
    for k in (-1, 1):
        front(c, "carved", [(k * x, z) for x, z in bird], 0, back, 4.62, -90, 0.2)
    c.box("portal", 0, back - 0.14, 3.6, 0.45, 4.32, 4.58)
    c.solid["portal"].append(f"box(0.09,0.12,0.12,at=[{','.join(p3(-1.7 + 0.2 * i, back - 0.32, 4.27) for i in range(18))}])")
    # դուռը. մեկ փեղկը փակ, մյուսը բաց
    c.cuts["portal"].append(f"box(2.1,2.2,2.9,at={p3(0, WEST, 2.05)})")
    c.cuts["walls"].append(f"box(2.1,2.4,2.9,at={p3(0, WEST + 0.6, 2.05)})")
    c.box("dark", 0, WEST + 0.75, 2.2, 0.1, 0.55, 3.55)
    c.box("wood", -0.55, WEST - 0.02, 1.0, 0.1, 0.62, 3.48)
    c.solid["panel"].append(f"box(0.6,0.12,0.6,at=[{','.join(p3(-0.55, WEST - 0.06, z) for z in (1.15, 2.05, 2.95))}])")
    for k in (-1, 1):
        x = k * 1.35
        c.solid["portal"].append(f"cyl(0.17,2.7,segs=12,at={p3(x, back - 0.22, 2.35)})")
        c.box("portal", x, back - 0.2, 0.46, 0.44, 3.6, 3.85)
        c.box("base", x, back - 0.2, 0.46, 0.44, 0.5, 1.05)
        # խաչքարերը շքամուտքի երկու կողմում
        x = k * 2.95
        c.box("base", x, face - 0.25, 0.8, 0.55, 0, 1.0)
        c.box("khach", x, face - 0.2, 0.6, 0.24, 1.0, 3.35)
        front(c, "khach", [(0.3 * math.cos(rad(30 * i)), 0.24 * math.sin(rad(30 * i))) for i in range(7)], x, face - 0.2, 3.34, -90, 0.12, 0.12)
        front(c, "khach", khachkar_cross(0.95), x, face - 0.2, 3.5, -90, 0.08, 0.08)
        front(c, "khach", khachkar_cross(0.72), x, face - 0.32, 2.35, -90, 0.05)
        c.box("khach", x, face - 0.33, 0.44, 0.06, 1.2, 2.2)
    c.box("portal", 0, back - 0.2, 3.5, 0.42, 3.85, 4.1)
    c.box("base", 0, WEST - 0.75, 4.4, 1.5, 0, 0.3)
    c.box("base", 0, WEST - 0.5, 3.6, 1.0, 0.25, 0.6)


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
    c.colors.update(base=(0.52, 0.53, 0.55), portal=(0.70, 0.63, 0.61), carved=(0.80, 0.73, 0.69), khach=(0.64, 0.38, 0.28), wood=(0.58, 0.34, 0.16), panel=(0.36, 0.19, 0.09), bell=(0.72, 0.50, 0.20), iron=(0.17, 0.14, 0.13), eave=(0.36, 0.13, 0.10), cross=(0.60, 0.55, 0.48))
    for part in ("portal", "eave", "carved", "khach", "panel", "bell", "iron"):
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
    portal(c)
    tower(c)
    return c

# Ինչ է անում այս ֆայլը. Արմավիրի Նարեկացու դրսի ձևը. կառուցում է churches.py-ը։
