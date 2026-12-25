"""Հանում է այն եռանկյունները, որ ամբողջությամբ ուրիշ մասի մեջ են և երբեք չեն երևում (կամարի հետևը, պատի մեջ մտած սյունը)։
Աշխատում է միայն թարմ կառուցված մոդելի վրա, երբ մասերը դեռ փակ մարմիններ են։ Պետք է numpy։"""
import math

import numpy as np

STEP, OUT = 0.35, 0.004  # ստուգվող կետերի հեռավորությունը և որքան դուրս երեսից (մետր)


def samples(corners):
    """Եռանկյան վրա հավասար ցրված կետեր՝ եզրերից մի քիչ ներս։"""
    longest = max(np.linalg.norm(corners[i] - corners[i - 1]) for i in range(3))
    count = min(40, max(2, math.ceil(longest / STEP)))
    weights = np.array([(i, j, count - i - j) for i in range(count + 1) for j in range(count + 1 - i)]) / count
    return (weights * 0.98 + 0.02 / 3) @ corners


def inside(points, faces):
    """Որ կետերն են փակ մարմնի մեջ. յուրաքանչյուրից վեր ենք նայում և հաշվում հատած երեսները։"""
    order = np.argsort(points[:, 0])
    x, y, z = points[order].T
    turns = np.zeros(len(points), int)
    for a, b, c in faces:
        area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(area) < 1e-9:
            continue
        low, high = np.searchsorted(x, (min(a[0], b[0], c[0]), max(a[0], b[0], c[0])))
        px, py = x[low:high], y[low:high]
        u = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / area
        v = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / area
        above = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]) > z[low:high]
        turns[low:high] += np.where((u >= 0) & (v >= 0) & (u + v <= 1) & above, 1 if area > 0 else -1, 0)
    result = np.zeros(len(points), bool)
    result[order] = turns != 0
    return result


def visible(meshes):
    """`meshes`՝ ամեն մասի եռանկյունները (N×3×3)։ Վերադարձնում է, թե որոնք պահել։"""
    points, owner = [], []
    faces = [face for mesh in meshes for face in mesh]
    for i, face in enumerate(faces):
        normal = np.cross(face[1] - face[0], face[2] - face[0])
        found = samples(face) + normal / (np.linalg.norm(normal) or 1) * OUT
        points.append(found)
        owner.append(np.full(len(found), i))
    points, owner = np.concatenate(points) + (1.7e-5, 2.3e-5, 0), np.concatenate(owner)
    covered = np.zeros(len(points), bool)
    for mesh in meshes:
        covered |= inside(points, mesh)
    seen = np.zeros(len(faces), bool)
    seen[owner[~covered]] = True
    return np.split(seen, np.cumsum([len(mesh) for mesh in meshes])[:-1])

# Ինչ է անում այս ֆայլը. թեթևացնում է մոդելը՝ առանց տեսքը փոխելու. կանչում է slim.py-ը, երբ churches.py-ը նոր մոդել է կառուցում։
