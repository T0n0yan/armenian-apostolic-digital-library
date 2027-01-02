"""Շարժվող քարերը՝ խաչքարեր և նրանց հիմքերը։ Մոդելի ֆայլի (GLB) մեջ չեն մտնում. գրվում են app/church3d/pieces/<id>.json-ում,
կայքը նկարում է իրենց տեղում (pieces-build.ts), իսկ տերը կարող է տեղը փոխել հենց 3D պատուհանում։"""
import json, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../app/church3d/pieces")


def put(c, kind, x, y, z, a, w, h, foot=0.0, deep=0.0, red=False):
    """`z`՝ քարի ներքևը, `a`՝ ուր է նայում, `foot`՝ պատվանդանի բարձրությունը, `deep`՝ հիմքի խորությունը։"""
    piece = {"kind": kind, **{key: round(value, 3) for key, value in dict(x=x, y=y, z=z, a=a, w=w, h=h, foot=foot, deep=deep).items() if value or key in "xyzawh"}}
    c.__dict__.setdefault("pieces", []).append({**piece, "red": True} if red else piece)


def khachkar(c, x, y, z, w, h, a, red=False):
    """Կանգնած խաչքար՝ հյուսկեն եզրով, խաչով և վարդյակով։"""
    put(c, "khachkar", x, y, z, a, w, h, red=red)


def standing(c, x, y, w, h, a, foot=0.5, red=False, z=0.0):
    """Պատվանդանի վրա կանգնած խաչքար՝ քիվով։"""
    put(c, "crowned", x, y, z, a, w, h, foot, red=red)


def slab(c, x, y, z, w, deep, h, a=-90):
    """Քարե հիմք, որի վրա մի քանի խաչքար է դրված։"""
    put(c, "slab", x, y, z, a, w, h, deep=deep)


def save(c, key):
    """Քարերը և նրանց գույները՝ ըստ եկեղեցու քարի։"""
    colors, wall = c.colors, c.colors["walls"]
    shade = lambda k: tuple(min(1, v * k) for v in wall)
    pick = lambda names, k: next((colors[name] for name in names if colors.get(name)), shade(k))
    palette = {"braid": pick(["braid"], 1.0), "plate": pick(["stone_plate", "sill_plate"], 0.76), "red": pick(["red_plate", "red_stone"], 0.84), "relief": pick(["relief"], 1.06), "base": pick(["basalt_base", "base"], 0.8)}
    os.makedirs(OUT, exist_ok=True)
    rows = ",\n    ".join(json.dumps(piece) for piece in c.__dict__.get("pieces", []))
    with open(os.path.join(OUT, f"{key}.json"), "w") as file:
        file.write("{\n  \"colors\": " + json.dumps({name: [round(v, 3) for v in color] for name, color in palette.items()}) + ",\n  \"pieces\": [" + (f"\n    {rows}\n  " if rows else "") + "]\n}\n")

# Ինչ է անում այս ֆայլը. հավաքում է շարժվող խաչքարերի ցանկը և գրում JSON-ով. կանչում են եկեղեցիների ֆայլերը և churches.py-ը։
