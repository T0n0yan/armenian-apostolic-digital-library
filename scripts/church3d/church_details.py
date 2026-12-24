"""Մանրամասներ, որ կրկնվում են լուսանկարներից կառուցված եկեղեցիներում՝ քարե ճակտոն՝ բարակ տանիքով, հոնք պատուհանի վրա, խաչքար։"""
import math

from church_kit import n, rad


def shape(points):
    return "[" + ",".join(f"({n(x)},{n(y)})" for x, y in points) + "]"


def along(c, part, points, start, end, axis="y", cut=False):
    """Կտրվածքը (հորիզոնական, բարձրություն) ձգում է `start`-ից `end`։ axis="y"՝ կտրվածքը x-ով է, axis="x"՝ y-ով։"""
    lay = "rot(90,0,0)" if axis == "y" else "rot(90,0,0) | rot(0,0,90)"
    low, high = (-end, -start) if axis == "y" else (start, end)  # rot(90,0,0)-ն շրջում է երկարության ուղղությունը
    (c.cuts if cut else c.solid)[part].append(f"(extrude2d({shape(points)},{n(low)},{n(high)}) | {lay})")


def pitched(c, half, eave, rise, start, end, axis="y", mid=0.0, over=0.4, out=0.35, thick=0.22, edge=None, wall="walls", clip=None, roof="roof", ribs=0):
    """Քարե ճակտոն և վրան բարակ երկթեք տանիք։ `mid`՝ կատարի տեղը, `out`՝ որքան է դուրս գալիս ճակատից, `clip`՝ միայն միջին մասը (կես լայնությունը), `ribs`՝ քանի մետրը մեկ քարե կող տանիքի վրա։"""
    slope = rise / half
    k = clip or half
    side = eave + rise - slope * k
    along(c, wall, [(mid - k, eave - 1), (mid + k, eave - 1), (mid + k, side), (mid, eave + rise), (mid - k, side)], start, end, axis)
    def chevron(w, low, high):
        z = eave + rise - slope * w
        for s in (-1, 1):  # երկու թեք սալ, որ կատարին իրար ծածկում են
            pts = [(mid - s * 0.05, eave + rise + low), (mid + s * w, z + low), (mid + s * w, z + high), (mid - s * 0.05, eave + rise + high)]
            yield pts if s < 0 else pts
    for pts in chevron(k + over, -0.02, thick):
        along(c, roof, order(pts), start - out, end + out, axis)
    if ribs:
        for pts in chevron(k + over + 0.04, thick - 0.04, thick + 0.1):
            for at in spread(start - out + 0.1, end + out - 0.1, ribs):
                along(c, "rib", order(pts), at - 0.08, at + 0.08, axis)
    if edge:
        for pts in chevron(k + over + 0.05, -0.16, thick - 0.03):
            for a, b in ((start - out - 0.08, start - out + 0.04), (end + out - 0.04, end + out + 0.08)):
                along(c, edge, order(pts), a, b, axis)


def spread(start, end, step):
    """Հավասար հեռու տեղեր՝ երկու ծայրերը ներառյալ։"""
    count = max(1, round((end - start) / step))
    return [start + (end - start) * i / count for i in range(count + 1)]


def lean(c, inner, outer, start, end, ribs=0):
    """Միաթեք տանիք կողքի մասերին. `inner`, `outer`՝ (x, z) պատի մոտ և քիվի վրա։"""
    top = lambda low, high: order([(inner[0], inner[1] + low), (outer[0], outer[1] + low), (outer[0], outer[1] + high), (inner[0], inner[1] + high)])
    along(c, "roof", top(0, 0.22), start, end)
    for at in spread(start + 0.1, end - 0.1, ribs) if ribs else ():
        along(c, "rib", top(0.18, 0.32), at - 0.08, at + 0.08)


def order(points):
    area = sum(points[i][0] * points[(i + 1) % len(points)][1] - points[(i + 1) % len(points)][0] * points[i][1] for i in range(len(points)))
    return points if area > 0 else points[::-1]


def hood(c, x, y, z, a, w, foot=0.32, thick=0.2, out=0.16, part="trim"):
    """«Հոնք» պատուհանի վրա՝ կամար, որի ծայրերը հորիզոնական են։ z՝ կամարի սկիզբը, w՝ ներսի լայնությունը։"""
    r0, r1 = w / 2, w / 2 + thick
    arc = lambda r, ks: [(r * math.cos(rad(22.5 * k)), r * math.sin(rad(22.5 * k))) for k in ks]
    pts = [(r1 + foot, 0), (r1 + foot, thick)] + [(r1, thick)] + arc(r1, range(1, 8)) + [(-r1, thick), (-r1 - foot, thick), (-r1 - foot, 0)] + arc(r0, range(8, -1, -1))
    front(c, part, pts, x, y, z, a, out)


def front(c, part, points, x, y, z, a, out, depth=0.06, cut=False):
    """Հարթ պատկեր պատի վրա՝ `out` մետր դուրս եկած։ Կետերը՝ պատին նայողի աջ և վեր։"""
    cx, cy = x + (out - depth) / 2 * math.cos(rad(a)), y + (out - depth) / 2 * math.sin(rad(a))
    long = out + depth
    target = (c.cuts if cut else c.solid)[part]
    target.append(f"(extrude2d({shape(order(points))},{n(-long / 2)},{n(long / 2)}) | rot(90,0,0) | rot(0,0,{n(a + 90)}) | move({n(cx)},{n(cy)},{n(z)}))")


def khachkar_cross(h):
    """Խաչքարի խաչի ուրվագիծը՝ լայնացող ծայրերով, ներքևի ծայրը (0,0)-ում է։"""
    w, t, f = h * 0.34, h * 0.07, h * 0.13
    m = h * 0.62
    return [(-f, 0), (f, 0), (t, h * 0.14), (t, m - t), (w - h * 0.1, m - t), (w, m - f), (w, m + f), (w - h * 0.1, m + t), (t, m + t), (t, h * 0.88), (f, h), (-f, h), (-t, h * 0.88), (-t, m + t), (-w + h * 0.1, m + t), (-w, m + f), (-w, m - f), (-w + h * 0.1, m - t), (-t, m - t), (-t, h * 0.14)]

# Ինչ է անում այս ֆայլը. ընդհանուր մանրամասներ. օգտագործում են narekatsi.py-ը, hripsime.py-ը և gayane.py-ը։
