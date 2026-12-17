#!/usr/bin/env python3
"""
Download the imagery Deepfield's 3D explorer uses and prepare web-sized copies.

  python3 tools/assets/fetch_assets.py            # everything
  python3 tools/assets/fetch_assets.py textures   # surface maps only
  python3 tools/assets/fetch_assets.py photos     # NASA photos only

Runs in GitHub Actions (.github/workflows/assets.yml), which commits the results,
and on any machine with Python 3.9+ and Pillow (pip install pillow).

Sources
- Surface maps: Solar System Scope (https://www.solarsystemscope.com/textures/),
  CC BY 4.0, made from NASA mission data. Attribution is kept in credits.json.
- Photos: NASA Image and Video Library API (https://images.nasa.gov), NASA media
  are generally not copyrighted; credits come from each item's metadata.
- Moon maps of the outer planets and the spacecraft models are not fetched here:
  they come from nasa/NASA-3D-Resources and are committed directly.
"""
import io
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "apps/deepfield/public/assets"
SSS = "https://www.solarsystemscope.com/textures/download/"
UA = {"User-Agent": "Deepfield asset fetcher (github.com/rahultrackmind/deepfield)"}

# name -> (source file, sizes to produce, mode)
TEXTURES = {
    "sun": ("8k_sun.jpg", [4096, 2048], "RGB"),
    "mercury": ("8k_mercury.jpg", [4096, 2048], "RGB"),
    "venus-surface": ("8k_venus_surface.jpg", [4096, 2048], "RGB"),
    "venus-atmosphere": ("2k_venus_atmosphere.jpg", [2048], "RGB"),
    "earth-day": ("8k_earth_daymap.jpg", [4096, 2048], "RGB"),
    "earth-night": ("8k_earth_nightmap.jpg", [4096, 2048], "RGB"),
    "earth-clouds": ("8k_earth_clouds.jpg", [4096, 2048], "L"),
    "earth-specular": ("8k_earth_specular_map.tif", [2048], "L"),
    "moon": ("8k_moon.jpg", [4096, 2048], "RGB"),
    "mars": ("8k_mars.jpg", [4096, 2048], "RGB"),
    "jupiter": ("8k_jupiter.jpg", [4096, 2048], "RGB"),
    "saturn": ("8k_saturn.jpg", [4096, 2048], "RGB"),
    "saturn-ring": ("8k_saturn_ring_alpha.png", [2048], "RGBA"),
    "uranus": ("2k_uranus.jpg", [2048], "RGB"),
    "neptune": ("2k_neptune.jpg", [2048], "RGB"),
    "milky-way": ("8k_stars_milky_way.jpg", [4096, 2048], "RGB"),
}

# Photos for the explorer's wiki panel: whole-disk views. A pinned NASA id wins (checked by eye:
# search results often pick close-ups or projections); otherwise the first
# search result whose title contains every `must` word and none of the `not` words.
# "local": photo committed by hand (credit recorded in credits.json), never re-fetched.
NOT_ALWAYS = ["conference", "briefing", "artist", "illustration", "concept", "logo", "poster", "animation", "infographic", "model", "mission patch"]
PHOTOS = {
    "sun": {"q": ["Solar Dynamics Observatory sun full disk", "SDO sun", "sun ultraviolet SDO"], "must": ["sun"], "not": ["eclipse", "sunset", "sunrise", "earth", "astronaut", "station"]},
    "mercury": {"id": "GSFC_20171208_Archive_e001545", "q": ["MESSENGER Mercury global color mosaic", "Mercury MESSENGER", "Mercury enhanced color"], "must": ["mercury"], "not": ["transit", "launch", "rocket", "team"]},
    "venus": {"id": "PIA00072", "q": "Venus Mariner 10 global", "must": ["venus"], "not": ["transit"]},
    "earth": {"id": "as17-148-22727", "q": "Blue Marble Apollo 17", "must": ["earth"]},
    "moon": {"local": True},
    "mars": {"q": ["Mars Hubble Space Telescope", "Mars Viking global mosaic"], "must": ["mars"], "not": ["rover", "helicopter", "perseverance", "curiosity", "launch", "sample"]},
    "jupiter": {"id": "PIA04866", "q": ["Jupiter Juno global", "Jupiter Hubble Space Telescope", "Jupiter Cassini"], "must": ["jupiter"], "not": ["launch", "spacecraft", "comet"]},
    "saturn": {"q": "Saturn Cassini global mosaic", "must": ["saturn"], "not": ["rocket", "launch", "v "]},
    "uranus": {"q": "Uranus Voyager 2", "must": ["uranus"]},
    "neptune": {"id": "PIA01492", "title": "Neptune from Voyager 2", "q": ["Neptune Voyager 2 full disk", "Neptune Voyager", "Neptune Great Dark Spot"], "must": ["neptune"], "not": ["false color", "haze"]},
    "pluto": {"id": "PIA19857", "q": "Pluto New Horizons enhanced color", "must": ["pluto"]},
}


def ok_title(title: str, spec: dict) -> bool:
    t = title.lower()
    return all(w in t for w in spec.get("must", [])) and not any(w in t for w in spec.get("not", []) + NOT_ALWAYS)


def get(url: str, tries: int = 3) -> bytes:
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001 - report and retry any network error
            print(f"  retry {k + 1} {url}: {e}")
            time.sleep(3 * (k + 1))
    raise RuntimeError(f"failed: {url}")


def textures(credits: dict) -> None:
    d = OUT / "textures"
    d.mkdir(parents=True, exist_ok=True)
    for name, (src, sizes, mode) in TEXTURES.items():
        print(f"texture {name} <- {src}")
        try:
            im = Image.open(io.BytesIO(get(SSS + src)))
            im = im.convert(mode)
            for w in sizes:
                h = w // 2 if name != "saturn-ring" else max(1, round(im.height * w / im.width))
                out = im.resize((w, h), Image.LANCZOS) if im.width != w else im
                suffix = f"{w // 1024}k"
                if mode == "RGBA":
                    out.save(d / f"{name}-{suffix}.png", optimize=False)
                else:
                    out.save(d / f"{name}-{suffix}.jpg", quality=86, progressive=True)
            credits["textures"][name] = {
                "source": SSS + src,
                "credit": "Solar System Scope, based on NASA mission data",
                "license": "CC BY 4.0",
            }
        except Exception as e:  # noqa: BLE001 - keep going; the engine falls back to plain colours
            print(f"  SKIPPED {name}: {e}")


def photos(credits: dict) -> None:
    d = OUT / "photos"
    d.mkdir(parents=True, exist_ok=True)
    api = "https://images-api.nasa.gov"
    for body, spec in PHOTOS.items():
        print(f"photo {body}")
        if spec.get("local"):
            print("  kept local photo")
            continue
        try:
            item = None
            if "id" in spec:
                res = json.loads(get(f"{api}/search?nasa_id={urllib.parse.quote(spec['id'])}"))
                items = res["collection"]["items"]
                item = items[0] if items else None
            queries = spec["q"] if isinstance(spec["q"], list) else [spec["q"]]
            for q in queries:
                if item is not None:
                    break
                res = json.loads(get(f"{api}/search?media_type=image&q={urllib.parse.quote(q)}"))
                for it in res["collection"]["items"]:
                    if ok_title(it["data"][0].get("title", ""), spec):
                        item = it
                        break
            if item is None:
                # never keep a stale photo that no longer passes the filters
                print("  no match")
                (d / f"{body}.jpg").unlink(missing_ok=True)
                credits["photos"].pop(body, None)
                continue
            meta = item["data"][0]
            nasa_id = meta["nasa_id"]
            files = json.loads(get(f"{api}/asset/{urllib.parse.quote(nasa_id)}"))["collection"]["items"]
            hrefs = [f["href"] for f in files]
            pick = next((h for h in hrefs if "~medium.jpg" in h), None) or next((h for h in hrefs if h.endswith(".jpg")), None)
            if not pick:
                print("  no jpg")
                continue
            im = Image.open(io.BytesIO(get(pick.replace("http://", "https://")))).convert("RGB")
            im.thumbnail((1280, 1280))
            im.save(d / f"{body}.jpg", quality=84, progressive=True)
            credits["photos"][body] = {
                "title": spec.get("title") or meta.get("title", ""),  # some NASA titles are only the id
                "nasa_id": nasa_id,
                "center": meta.get("center", ""),
                "date": (meta.get("date_created") or "")[:10],
                "credit": meta.get("secondary_creator") or meta.get("photographer") or "NASA",
                "page": f"https://images.nasa.gov/details/{urllib.parse.quote(nasa_id)}",
            }
        except Exception as e:  # noqa: BLE001
            print(f"  SKIPPED {body}: {e}")


def main() -> None:
    what = sys.argv[1:] or ["textures", "photos"]
    OUT.mkdir(parents=True, exist_ok=True)
    cpath = OUT / "credits.json"
    credits = json.loads(cpath.read_text()) if cpath.exists() else {}
    credits.setdefault("textures", {})
    credits.setdefault("photos", {})
    if "textures" in what:
        textures(credits)
    if "photos" in what:
        photos(credits)
    cpath.write_text(json.dumps(credits, indent=2, ensure_ascii=False) + "\n")
    print("done")


if __name__ == "__main__":
    main()
