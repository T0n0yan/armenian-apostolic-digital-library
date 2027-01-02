"""Թեթևացնում է եկեղեցու GLB-ն առանց տեսքը փոխելու. հանում է ավելորդը (նորմալները կայքը ինքն է հաշվում, stone.ts)
և նույն կետի կրկնությունները։ Կանչում է churches.py-ը. արդեն թեթևացված ֆայլը չի փոխվում։
Գործարկել առանձին՝ python3 scripts/church3d/slim.py app/church3d/models/*.glb"""
import json, struct, sys

FLOAT, U16, U32 = 5126, 5123, 5125
WIDE = {U16: ("H", 2), U32: ("I", 4)}


def shown(corners):
    """Միայն այն եռանկյունները, որ կարող են երևալ։"""
    import numpy as np
    from hidden import visible

    kept = visible([np.array(points, float).reshape(-1, 3, 3) for points in corners])
    return [[point for i, stays in enumerate(keep) if stays for point in points[3 * i : 3 * i + 3]] for points, keep in zip(corners, kept)]


def slim(path, fresh=False):
    """`fresh`՝ մոդելը հենց նոր է կառուցվել. թաքնված երեսներն էլ ենք հանում (hidden.py)։"""
    data = open(path, "rb").read()
    head = struct.unpack("<I", data[12:16])[0]
    doc, blob = json.loads(data[20 : 20 + head]), data[28 + head :]

    def read(index, code, size):
        accessor = doc["accessors"][index]
        view = doc["bufferViews"][accessor["bufferView"]]
        start, step = view.get("byteOffset", 0) + accessor.get("byteOffset", 0), view.get("byteStride", size)
        return [tuple(round(value, 4) for value in struct.unpack_from("<" + code, blob, start + i * step)) for i in range(accessor["count"])]

    accessors, views, out = [], [], bytearray()

    def write(values, code, kind, component, target, **extra):
        views.append({"buffer": 0, "byteOffset": len(out), "byteLength": len(values) * struct.calcsize("<" + code), "target": target})
        accessors.append({"bufferView": len(views) - 1, "componentType": component, "count": len(values), "type": kind, **extra})
        for value in values:
            out.extend(struct.pack("<" + code, *value))
        out.extend(b"\0" * (-len(out) % 4))
        return len(accessors) - 1

    parts = [part for mesh in doc["meshes"] for part in mesh["primitives"]]
    corners = []  # ամեն մասի եռանկյունների գագաթները հերթով
    for part in parts:
        points = read(part["attributes"]["POSITION"], "3f", 12)
        code, size = WIDE[doc["accessors"][part["indices"]]["componentType"]]
        faces = [points[i] for (i,) in read(part["indices"], code, size)]
        # 0.1 միլիմետրի ճշտությամբ կլորացնելուց հետո (ավելի կոպիտը շրջում է բարակ եռանկյունները, պատին ճեղքի գծեր են երևում) գծի վերածված եռանկյունները չեն երևում
        corners.append([p for i in range(0, len(faces), 3) if len(set(faces[i : i + 3])) == 3 for p in faces[i : i + 3]])
    if fresh:
        corners = shown(corners)
    for part, points in zip(parts, corners):
        if points:
            place = {}
            order = [(place.setdefault(point, len(place)),) for point in points]
            low, high = [min(c) for c in zip(*place)], [max(c) for c in zip(*place)]
            small = len(place) < 65535
            part["attributes"] = {"POSITION": write(list(place), "3f", "VEC3", FLOAT, 34962, min=low, max=high)}
            part["indices"] = write(order, "H" if small else "I", "SCALAR", U16 if small else U32, 34963)
    # Ամբողջովին թաքնված մասը ֆայլից հանում ենք, թե չէ մոդելը չի բացվի
    empty = {id(part) for part, points in zip(parts, corners) if not points}
    for node in doc["nodes"]:
        if "mesh" in node and all(id(part) in empty for part in doc["meshes"][node["mesh"]]["primitives"]):
            del node["mesh"]
    for mesh in doc["meshes"]:
        for part in mesh["primitives"]:
            if id(part) in empty:
                part.update(attributes={"POSITION": 0}, indices=1)
    # Sculta-ն իր նշումներն է գրում ֆայլում (`extras`), կայքին դրանք պետք չեն
    for item in [doc, *doc["nodes"], *doc["meshes"], *parts]:
        item.pop("extras", None)
    doc.update(accessors=accessors, bufferViews=views, buffers=[{"byteLength": len(out)}])
    text = json.dumps(doc, ensure_ascii=False, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with open(path, "wb") as file:
        file.write(struct.pack("<4sII", b"glTF", 2, 28 + len(text) + len(out)))
        file.write(struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(out), b"BIN\0") + out)
    return len(data) // 1024, (28 + len(text) + len(out)) // 1024


if __name__ == "__main__":
    for name in sys.argv[1:]:
        print(name, "%d KB → %d KB" % slim(name))

# Ինչ է անում այս ֆայլը. փոքրացնում է եկեղեցիների դրսի մոդելների ֆայլերը. կանչում է churches.py-ը։
