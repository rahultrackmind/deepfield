# Blender tools

Blender is used **offline**, to make and clean up assets. The explorer itself runs Three.js
in the browser; nothing here runs on the site.

| Script | What it does |
| --- | --- |
| `prepare_model.py` | Cleans a NASA 3D model: deletes stray parts, decimates to a triangle budget, centres it, sets real size, exports a Draco-compressed GLB. |
| `bake_planet.py` | Bakes a seamless procedural planet map (rocky, ice, gas, ocean, lava), plus an optional height map, in the same equirectangular layout as NASA's global mosaics. |

## Run them

With Blender installed (4.2 LTS or newer):

```bash
blender -b -P tools/blender/prepare_model.py -- in.glb out.glb --drop bendedtru,pCylinder --max-tris 60000 --size-m 109
blender -b -P tools/blender/bake_planet.py -- out.png --kind ice --seed 4 --size 2048 --height out-height.png
```

Or without the Blender app, using the `bpy` module from PyPI (Python 3.13 for Blender 5.x):

```bash
python3 -m venv .bpy && .bpy/bin/pip install bpy
.bpy/bin/python tools/blender/bake_planet.py out.png --kind gas
```

The PyPI build has no Draco library, so `prepare_model.py` cannot read Draco-compressed
files or write compressed ones there. Decode and re-encode with glTF Transform:

```bash
npx @gltf-transform/cli copy in.glb decoded.glb     # decode
.bpy/bin/python tools/blender/prepare_model.py decoded.glb out.glb --max-tris 150000
npx @gltf-transform/cli draco out.glb out.glb        # compress
```

## What was made with them

| File | Source | Change |
| --- | --- | --- |
| `assets/models/iss.glb` | NASA-3D-Resources, *International Space Station (ISS) (B)* | 7 stray truss parts removed (they floated 41 m above the station), 172k → 60k triangles, 477 KB → 241 KB |
| `assets/models/jwst.glb` | NASA-3D-Resources, *James Webb Space Telescope (A)* | 494k → 149k triangles, 4.7 MB → 2.9 MB |

Procedural maps are for worlds with no real imagery: the planned star-systems stage.
Every body in our Solar System uses real NASA-derived maps.
