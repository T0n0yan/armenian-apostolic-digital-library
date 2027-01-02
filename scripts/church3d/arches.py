"""Պատի կույր կամարաշարը՝ զույգ կիսասյուներով, և շքեղ պատուհանը. երևում է Մարմաշենի, Սանահինի և այլ եկեղեցիների ճակատներին։"""
from church_details import band
from ornaments import bar, pair
from vank import spot
from weave import eyebrow, shaft


def blind_arches(c, at, a, lines, spring, foot=0.3, r=0.1, part="trim", cap="relief", out=0.2, thick=0.2):
    """`lines`՝ սյուների տեղերը պատի վրա, `spring`՝ կամարների սկիզբը. կամարի բարձրությունը գալիս է լայնությունից։"""
    here = (*at, 0)
    for u in lines:
        pair(c, part, u, foot + 0.1, spring, here, a, r, 2.4 * r, arches=False)
        bar(c, part, u - 3 * r, foot - 0.16, u + 3 * r, foot + 0.14, here, a, out + 0.06)
        bar(c, cap, u - 2.7 * r, spring - 0.36, u + 2.7 * r, spring - 0.17, here, a, out)
        bar(c, part, u - 3.1 * r, spring - 0.16, u + 3.1 * r, spring + 0.03, here, a, out + 0.05)
    for left, right in zip(lines, lines[1:]):
        x, y = spot(at, a, (left + right) / 2)
        band(c, part, x, y, spring + 0.02, a, right - left - 2 * thick, thick, out, 15)
        band(c, cap, x, y, spring + 0.02, a, right - left - 2 * thick - 0.16, 0.09, out * 0.6, 15)


def rich_window(c, at, a, u, z, w, h, part="walls"):
    """Պատուհան՝ կողքերին երեքական սյունիկով, վերևում՝ լայն հոնքով, ներքևում՝ քիվով։"""
    eyebrow(c, at, a, u, z, w, h, part, 0.0, 0.08, 0.06)
    top = z + h - w / 2
    for s in (-1, 1):
        for k in (0.16, 0.36, 0.54):
            shaft(c, at, a, u + s * (w / 2 + k), z - 0.1, top, 0.065, cap=0.13)
    px, py = spot(at, a, u)
    for k, thick, out in ((0.36, 0.1, 0.13), (1.02, 0.18, 0.22)):
        band(c, "trim", px, py, top + 0.02, a, w + k, thick, out, 15)
    for s in (-1, 1):
        bar(c, "trim", u + s * (w / 2 + 0.5), top, u + s * (w / 2 + 1.05), top + 0.16, (*at, 0), a, 0.2)
    bar(c, "trim", u - w / 2 - 0.85, z - 0.26, u + w / 2 + 0.85, z - 0.1, (*at, 0), a, 0.24)

# Ինչ է անում այս ֆայլը. կույր կամարաշար և շքեղ պատուհան. կանչում են sanahin.py-ը, marmashen.py-ը և մյուս նոր վանքերը։
