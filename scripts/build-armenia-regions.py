#!/usr/bin/env python3
"""Մարզերի սահմանները OpenStreetMap-ից → app/utils/armenia-regions.ts (պարզեցված)։

Գործարկել մեկ անգամ (կամ երբ սահմանները պետք է թարմացնել).
    python3 scripts/build-armenia-regions.py [ներբեռնված.json]
Առանց ֆայլի՝ ներբեռնում է Overpass-ից։ Data © OpenStreetMap contributors, ODbL.
"""
import json
import sys
import time
import urllib.parse
import urllib.request

QUERY = '[out:json][timeout:150];area["ISO3166-1"="AM"][admin_level=2]->.a;rel(area.a)[boundary=administrative][admin_level=4];out geom;'
OUT = "app/utils/armenia-regions.ts"
TOLERANCE = 0.004  # աստիճան (~400 մ). բավական է մարզի ուրվագծի համար, ֆայլը թեթև է մնում


def fetch():
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    for wait in (0, 20, 40, 80, 160):
        time.sleep(wait)
        try:
            request = urllib.request.Request("https://overpass-api.de/api/interpreter", body, {"User-Agent": "apostolic-map-build"})
            with urllib.request.urlopen(request, timeout=200) as response:
                return json.load(response)
        except Exception as error:  # noqa: BLE001
            print("Overpass:", error, file=sys.stderr)
    sys.exit("Overpass-ը չպատասխանեց")


def join_rings(ways):
    """Ճանապարհները (ways) միացնում է փակ օղակների։"""
    pieces = [[(p["lat"], p["lon"]) for p in way] for way in ways if len(way) > 1]
    rings = []
    while pieces:
        ring = pieces.pop(0)
        while ring[0] != ring[-1]:
            for index, piece in enumerate(pieces):
                if piece[0] == ring[-1]:
                    ring += piece[1:]
                elif piece[-1] == ring[-1]:
                    ring += piece[::-1][1:]
                elif piece[-1] == ring[0]:
                    ring = piece[:-1] + ring
                elif piece[0] == ring[0]:
                    ring = piece[::-1][:-1] + ring
                else:
                    continue
                pieces.pop(index)
                break
            else:
                break  # չփակվող մաս. թողնում ենք ինչպես կա
        if len(ring) >= 4:
            rings.append(ring)
    return rings


def simplify(points, tolerance):
    """Douglas–Peucker։"""
    if len(points) < 3:
        return points
    (ax, ay), (bx, by) = points[0], points[-1]
    dx, dy = bx - ax, by - ay
    length = (dx * dx + dy * dy) ** 0.5
    best, index = 0.0, 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        distance = abs(dy * px - dx * py + bx * ay - by * ax) / length if length else ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
        if distance > best:
            best, index = distance, i
    if best <= tolerance:
        return [points[0], points[-1]]
    return simplify(points[: index + 1], tolerance)[:-1] + simplify(points[index:], tolerance)


def main():
    data = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else fetch()
    regions = {}
    for element in data["elements"]:
        code = element["tags"].get("ISO3166-2", "").replace("AM-", "")
        ways = [m["geometry"] for m in element.get("members", []) if m.get("type") == "way" and m.get("role") == "outer" and m.get("geometry")]
        rings = []
        for ring in join_rings(ways):
            # Փակ օղակը կիսում ենք երկու մասի, որ Douglas–Peucker-ը սկիզբ/վերջ ունենա։
            half = len(ring) // 2
            small = simplify(ring[: half + 1], TOLERANCE)[:-1] + simplify(ring[half:], TOLERANCE)
            if len(small) >= 4:
                rings.append([[round(lat, 4), round(lon, 4)] for lat, lon in small])
        if code and rings:
            regions[code] = rings
            print(code, len(rings), sum(len(r) for r in rings), file=sys.stderr)
    with open(OUT, "w") as file:
        file.write("/**\n * Հայաստանի մարզերի սահմանները (OpenStreetMap, admin_level=4, պարզեցված)՝ [լայնություն, երկայնություն]\n")
        file.write(" * օղակներով, ISO 3166-2:AM կոդով։ Ստեղծում է scripts/build-armenia-regions.py-ը. ձեռքով չփոխել։\n")
        file.write(" * Data © OpenStreetMap contributors, ODbL.\n */\n")
        file.write("export const ARMENIA_REGIONS: Record<string, Array<Array<[number, number]>>> = ")
        file.write(json.dumps(regions, separators=(",", ":")))
        file.write(";\n")


main()
