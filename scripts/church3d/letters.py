"""Քարի վրա փորագրված գիր՝ գծերով. ամեն գիծը կետերի շարք է՝ (x, y, լայնություն), լուսանկարի վրայից վերցրած։"""
import math

from church_details import front, order


def stroke(points):
    """Գծի եզրագիծը՝ ամեն կետում իր լայնությամբ։"""
    left, right = [], []
    for i, (x, y, w) in enumerate(points):
        ax, ay = points[max(0, i - 1)][:2]
        bx, by = points[min(len(points) - 1, i + 1)][:2]
        long = math.hypot(bx - ax, by - ay)
        px, py = (by - ay) / long * w / 2, -(bx - ax) / long * w / 2
        left.append((x + px, y + py))
        right.append((x - px, y - py))
    return left + right[::-1]


def engrave(c, part, strokes, at, a, place, out, deep=0.05):
    """Փորում է գծերը `part`-ի մեջ։ `place`՝ լուսանկարի կետից մետր, `out`՝ որքան է քարը դուրս գալիս պատից։"""
    for points in strokes:
        line = [place(x, y) for x, y in stroke(points)]
        front(c, part, order(line), *at, 0, a, out + 0.2, deep - out, cut=True)


def oval(cx, cy, rx, ry, start, end, wide, thin, count=9):
    """Կլոր գիծ՝ աջ կողմում հաստ, վերևում և ներքևում բարակ։ Անկյունները՝ աստիճանով։"""
    out = []
    for i in range(count):
        t = math.radians(start + (end - start) * i / (count - 1))
        out.append((cx + rx * math.cos(t), cy + ry * math.sin(t), thin + (wide - thin) * abs(math.cos(t))))
    return out


# «ԱԾ ՍԷՐ Է»՝ Սրբոց Հրեշտակապետաց եկեղեցու մուտքի վրա, հենց այդ լուսանկարի կետերով (y-ը դեպի վար)
E_TAILS = lambda x: [[(x, 384, 3), (x + 1, 402, 9), (x + 1, 507, 9)], [(x + 17, 453, 3), (x + 31, 457, 8), (x + 45, 466, 3)], [(x + 15, 507, 3), (x + 31, 513, 8), (x + 32, 523, 7), (x + 17, 531, 3)]]
GOD_IS_LOVE = [
    [(164, 396, 10), (165, 468, 9), (173, 494, 6), (187, 503, 5), (200, 494, 6), (208, 468, 9), (209, 396, 10)],
    [(203, 499, 4), (226, 497, 8), (258, 506, 3)],
    [(183, 381, 3), (220, 384, 7), (260, 379, 6), (298, 381, 7)],
    [(236, 396, 3), (256, 408, 9), (274, 414, 5)],
    [(276, 416, 4), (300, 409, 8), (324, 410, 10), (347, 418, 3)],
    oval(287, 461, 40, 43, -100, 250, 10, 5, 15),
    [(384, 396, 10), (385, 468, 9), (393, 494, 6), (406, 503, 5), (420, 494, 6), (428, 468, 9), (429, 396, 10)],
    *E_TAILS(460),
    [(521, 506, 10), (521, 424, 9), (527, 405, 6), (541, 398, 5), (555, 406, 7), (561, 424, 9), (561, 448, 9)],
    *E_TAILS(611),
]

# Ինչ է անում այս ֆայլը. փորագիր գրություններ. օգտագործում է hreshtakapetats_door.py-ը։
