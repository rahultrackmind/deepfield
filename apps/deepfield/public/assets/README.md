# Explorer assets

| Folder | What | Source | Licence |
|---|---|---|---|
| `textures/*-4k.jpg`, `*-2k.jpg` | Planet, Sun, Moon, ring and Milky Way maps | Solar System Scope, made from NASA mission data — fetched by `tools/assets/fetch_assets.py` | CC BY 4.0 (credit "Solar System Scope") |
| `textures/moons/` | Maps of 21 moons and Pluto | NASA, `nasa/NASA-3D-Resources` | NASA media guidelines (not copyrighted; no endorsement) |
| `models/*.glb` | ISS, Hubble, Webb, Voyager, Apollo LM, Perseverance | NASA, `nasa/NASA-3D-Resources` (Draco-compressed glTF) | NASA media guidelines |
| `photos/` | One photo per body for the info panel | NASA Image and Video Library API — fetched by the script | NASA media guidelines; per-photo credit in `credits.json` |
| `vendor/draco/` | Draco mesh decoder | Google Draco via three.js | Apache 2.0 |

`credits.json` lists every file's source and is shown in the explorer's credits panel.
Re-fetch from the Actions tab ("Fetch imagery" → Run workflow) or locally with `python3 tools/assets/fetch_assets.py`.
