"""Իրական եկեղեցիների դրսի պարզեցված մոդելները («Եկեղեցու կառուցվածքը» էջը)։
Գրում է Sculta-ի սցենար, կառուցում է GLB-ն՝ app/church3d/models/<id>.glb։ Չափերը մոտավոր են (մետր)։
Գործարկել՝ python3 scripts/church3d/churches.py [id…]"""
import math, os, subprocess, sys

from akhtala import akhtala
from church_kit import Church, n, p3, rad, rect
from etchmiadzin import etchmiadzin
from gayane import gayane
from hreshtakapetats import hreshtakapetats
from hovhannavank import hovhannavank
from hripsime import hripsime
from goshavank import goshavank
from haghartsin import haghartsin
from haghpat import haghpat
from harich import harich
from geghard import geghard
from kecharis import kecharis
from khor_virap import khor_virap
from lusavorich import lusavorich
from karmravor import karmravor
from kobayr import kobayr
from makaravank import makaravank
from marmashen import marmashen
from mastara import mastara
from mkrtaran import mkrtaran
from narekatsi import narekatsi
from noravank import noravank
from odzun import odzun
from pieces import save
from saghmosavank import saghmosavank
from sanahin import sanahin
from vahramashen import vahramashen
from sevanavank import sevanavank
from shoghakat import shoghakat
from tatevi import tatevi
from slim import slim
from surb_khach import surb_khach
from tegher import tegher
from tsitsernavank import tsitsernavank

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../../app/church3d/models")
CLI = os.environ.get("SCULTA", "/home/claude/sculta/node_modules/sculta-3d/bin/sculta.mjs")
WORK = os.environ.get("SCULTA_WORK", "/tmp/church-types")


def zvartnots():
    c = Church((0.74, 0.57, 0.44), (0.60, 0.44, 0.34), roof=(0.45, 0.33, 0.27))
    c.steps(lambda d: c.ring(18.6 + d, 32), 5, 0.4, 0.7)
    def tier(r, z0, z1, sides):
        c.drum("walls", r, sides, z0, z1)
        c.drum("trim", r + 0.3, sides, z1 - 0.35, z1 + 0.1)
    # առաջին հարկ՝ կամարաշար զույգ կիսասյուներով, վերևում՝ կլոր պատուհաններ
    tier(17.4, 0, 11.6, 32)
    flat = 17.4 * math.cos(math.pi / 32)
    for i in range(32):
        a = 360 * i / 32
        x, y = flat * math.cos(rad(a)), flat * math.sin(rad(a))
        c.cuts["walls"].append(c._slot(x, y, 0.5, a, 2.5, 7.2, 0.3))
        c.round(x, y, 9.4, a, 0.62)
        if i % 8 == 0:
            if a != 90: c.door(x - 0.3 * math.cos(rad(a)), y - 0.3 * math.sin(rad(a)), a, 1.7, 3.8)
        elif i % 2 == 0:
            c.window(x - 0.3 * math.cos(rad(a)), y - 0.3 * math.sin(rad(a)), 3.2, a, 0.95, 2.6, False)
    pairs = [(17.45 * math.cos(rad(360 * (i + 0.5) / 32 + k)), 17.45 * math.sin(rad(360 * (i + 0.5) / 32 + k))) for i in range(32) for k in (-0.75, 0.75)]
    c.solid["trim"].append("cyl(0.2,6.2,segs=8,at=[" + ",".join(p3(x, y, 3.2) for x, y in pairs) + "])")
    c.frustum("roof", 18.1, 12.2, 32, 11.65, 3.2)
    tier(12.4, 13, 23, 32)
    c.facets(12.4, 32, 17.6, 0.95, 3, every=2, blind=(1.85, 5))
    c.frustum("roof", 13.1, 7, 32, 23.05, 3)
    tier(7.2, 24.5, 33.6, 16)
    c.facets(7.2, 16, 28.4, 0.95, 2.9, every=1, blind=(2.0, 4.6))
    c.cone("roof", 7.9, 16, 33.65, 7.6)
    c.cross(0, 0, 41.2, 2.6)
    return c


CHURCHES = {"etchmiadzin": etchmiadzin, "narekatsi": narekatsi, "surb-khach": surb_khach, "tsitsernavank": tsitsernavank, "gayane": gayane, "mastara": mastara, "hripsime": hripsime, "zvartnots": zvartnots, "lusavorich": lusavorich, "tegher": tegher, "hreshtakapetats": hreshtakapetats, "mkrtaran": mkrtaran, "noravank": noravank, "khor-virap": khor_virap, "shoghakat": shoghakat, "sevanavank": sevanavank, "tatevi": tatevi, "geghard": geghard,
            "haghpat": haghpat, "haghartsin": haghartsin, "saghmosavank": saghmosavank, "goshavank": goshavank, "hovhannavank": hovhannavank,
            "sanahin": sanahin, "odzun": odzun, "kecharis": kecharis, "marmashen": marmashen, "harich": harich, "makaravank": makaravank, "vahramashen": vahramashen, "karmravor": karmravor, "akhtala": akhtala, "kobayr": kobayr}


def make(key):
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    source = os.path.join(WORK, f"{key}.sculta")
    church = CHURCHES[key]()
    save(church, key)  # շարժվող խաչքարերը՝ առանձին
    with open(source, "w") as file:
        file.write(church.script())
    return subprocess.Popen(["node", CLI, "eval", "--strict", "--scene", "--out", os.path.join(OUT, f"{key}.glb"), "--render", os.path.join(WORK, f"{key}.png"), source], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)


if __name__ == "__main__":
    keys = sys.argv[1:] or list(CHURCHES)
    for key, job in [(key, make(key)) for key in keys]:
        text, _ = job.communicate(timeout=100)
        if job.returncode == 0:
            slim(os.path.join(OUT, key + ".glb"), fresh=True)
            subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "pack.mjs"), os.path.join(OUT, key + ".glb")], check=True)
        print(f"== {key} [{job.returncode}] {os.path.getsize(os.path.join(OUT, key + '.glb')) // 1024 if os.path.exists(os.path.join(OUT, key + '.glb')) else 0} KB\n{text[-700:]}")

# Ինչ է անում այս ֆայլը. կառուցում է իրական եկեղեցու դրսի մոդելը. արդյունքը բացում է app/church3d/types-stage.tsx-ը։
