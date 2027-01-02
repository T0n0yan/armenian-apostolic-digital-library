#!/usr/bin/env python3
"""Սրբավայրերի լուսանկարները Wikimedia Commons-ից՝ R2։ Ցանկը՝ scripts/place-photos.json։

  SITE=https://staging.apostolic.am BUCKET=armenian-apostolic-library-media-staging python3 scripts/place-photos.py

Ամեն նկար՝ 1920 px WebP, բանալին `places/<id>/photo-wiki-N.webp` (N-ը ցանկի հերթականությունն է)։
Արդեն եղածը չի փոխվում։ Նկարը փոխելու համար ավելացրու նորը ցանկի վերջում. հինը տեղից չշարժես։
"""
import hashlib
import io
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

SIDE = 1920
QUALITY = 80
AGENT = {"User-Agent": "place-photos/1.0"}
ROOT = Path(__file__).resolve().parent.parent


def commons_url(name: str, width: int) -> str:
    """Commons-ի ֆայլի հասցեն անունից. մեծ նկարի՝ պատրաստի 1920 px տարբերակը։"""
    name = name.replace(" ", "_")
    digest = hashlib.md5(name.encode()).hexdigest()
    folder, quoted = f"{digest[0]}/{digest[:2]}", urllib.parse.quote(name)
    base = "https://upload.wikimedia.org/wikipedia/commons"
    return f"{base}/thumb/{folder}/{quoted}/{SIDE}px-{quoted}" if width > SIDE else f"{base}/{folder}/{quoted}"


def read(url: str) -> bytes:
    for attempt in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60) as answer:
                return answer.read()
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503) or attempt == 7:
                raise
            time.sleep(min(int(error.headers.get("retry-after") or 10), 90) + 2)
    raise RuntimeError(url)


def exists(site: str, key: str) -> bool:
    """Կա՞ արդեն (կայքի հասցեով). տեղը դեռ բազայում չլինի, պատասխանը «չկա» է, և նկարը նորից կդրվի։"""
    try:
        with urllib.request.urlopen(urllib.request.Request(f"{site}/place-media/{key.removeprefix('places/')}", headers=AGENT, method="HEAD"), timeout=30):
            return True
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return False
        raise


def webp(data: bytes, file: Path) -> None:
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    image.thumbnail((SIDE, SIDE))
    image.save(file, "WEBP", quality=QUALITY, method=6)


def put(bucket: str, key: str, file: Path) -> None:
    command = ["pnpm", "exec", "wrangler", "r2", "object", "put", f"{bucket}/{key}", "--file", str(file),
               "--content-type", "image/webp", "--remote"]
    for attempt in range(3):
        result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
        if result.returncode == 0:
            return
        time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"{key}: {(result.stdout + result.stderr)[-500:]}")


def main() -> int:
    site, bucket = os.environ["SITE"].rstrip("/"), os.environ["BUCKET"]
    places = json.loads((ROOT / "scripts/place-photos.json").read_text())
    jobs = [(f"places/{place}/photo-wiki-{number}.webp", photo)
            for place, photos in places.items() for number, photo in enumerate(photos, 1)]
    failed = []
    with tempfile.TemporaryDirectory() as folder:
        def one(job) -> None:
            key, photo = job
            try:
                if exists(site, key):
                    return
                file = Path(folder) / key.replace("/", "-")
                webp(read(commons_url(photo["file"], photo["width"])), file)
                put(bucket, key, file)
                print(key, file.stat().st_size // 1024, "KB", flush=True)
            except Exception as error:  # մեկ նկարի սխալը մյուսներին չի խանգարում, վերջում աշխատանքը կարմիր է
                failed.append(key)
                print("ՍԽԱԼ", key, error, flush=True)
        with ThreadPoolExecutor(3) as pool:
            list(pool.map(one, jobs))
    print(f"{len(jobs)} նկար, {len(failed)} սխալ")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())

# Ինչ է անում այս ֆայլը. ցանկի նկարները բերում է Commons-ից, սարքում WebP և դնում R2.
# աշխատեցնում է .github/workflows/place-photos.yml-ը, երբ փոխվում է scripts/place-photos.json-ը։
