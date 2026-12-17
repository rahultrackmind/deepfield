"""
Bake a procedural planet surface into an equirectangular (2:1) texture with Blender.

    blender -b -P tools/blender/bake_planet.py -- OUT.png --kind rocky --seed 7 --size 2048
    # or, with the `bpy` module from PyPI:  python tools/blender/bake_planet.py OUT.png ...

Kinds
  rocky   cratered, mineral-coloured crust (Mercury-, Mars- or Moon-like)
  ice     bright ice shell with dark cracks (Europa-like)
  gas     banded clouds with turbulent edges (Jupiter-like)
  ocean   oceans, continents and polar caps (an Earth-like exoplanet)
  lava    dark crust with glowing fissures (Io-like / young world)

Options
  --seed N        changes the pattern
  --size W        texture width in pixels (height is W/2), default 2048
  --palette a,b,c,d   override the four colour-ramp stops (hex)
  --height OUT    also bake a greyscale height map for bump mapping

How it works: the material reads 3D noise at each point of a UV sphere, so the map has no
seam and no stretching at the poles once it is wrapped back onto a sphere. The colour is
baked through the sphere's UVs, which are already equirectangular, the same layout as
NASA's global mosaics. These maps are for worlds without real imagery (stage 2: other
star systems); every body in our Solar System uses real NASA-derived maps.
"""
import random
import sys

import bpy

PALETTES = {
    "rocky": ["#2b2420", "#6b5a4c", "#a08a74", "#d4c4b0"],
    "ice": ["#3a2c26", "#9d8f86", "#d9e2e8", "#f4f8fb"],
    "gas": ["#6e4a32", "#c79a6c", "#efe0c8", "#b5643c"],
    "ocean": ["#0b2447", "#1f4e79", "#4f6b3a", "#c9b98f"],
    "lava": ["#120c0a", "#3b2a24", "#ff5a1f", "#ffd27a"],
}


def args() -> dict:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    if not argv:
        sys.exit(__doc__)
    o = {"out": argv[0], "kind": "rocky", "seed": 1, "size": 2048, "palette": None, "height": None}
    it = iter(argv[1:])
    for a in it:
        key = a.lstrip("-")
        if key not in o:
            sys.exit(f"unknown option {a}")
        o[key] = next(it)
    o["seed"], o["size"] = int(o["seed"]), int(o["size"])
    if o["kind"] not in PALETTES:
        sys.exit(f"kind must be one of {', '.join(PALETTES)}")
    o["palette"] = o["palette"].split(",") if o["palette"] else PALETTES[o["kind"]]
    return o


def rgba(h: str) -> tuple:
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, 1.0)


class Graph:
    def __init__(self, mat):
        self.t = mat.node_tree
        self.t.nodes.clear()

    def n(self, kind: str, **props):
        node = self.t.nodes.new(kind)
        for k, v in props.items():
            if k in node.inputs:
                node.inputs[k].default_value = v
            else:
                setattr(node, k, v)
        return node

    def link(self, a, a_out, b, b_in):
        # pass a_out=None when `a` is already a socket, b=None when `b_in` is already a socket
        src = a if a_out is None else a.outputs[a_out]
        dst = b_in if b is None else b.inputs[b_in]
        self.t.links.new(src, dst)

    def mix(self):
        """Colour Mix node and its (factor, A, B, result) sockets: the node has one socket of
        each name per data type, so pick them by type rather than by name."""
        m = self.n("ShaderNodeMix", data_type="RGBA")
        pick = lambda socks, name, kind: next(x for x in socks if x.name == name and x.type == kind)  # noqa: E731
        return m, pick(m.inputs, "Factor", "VALUE"), pick(m.inputs, "A", "RGBA"), pick(m.inputs, "B", "RGBA"), pick(m.outputs, "Result", "RGBA")


def ramp(g: Graph, stops: list, palette: list):
    r = g.n("ShaderNodeValToRGB")
    el = r.color_ramp.elements
    el[0].position, el[1].position = stops[0], stops[-1]
    for pos in stops[1:-1]:
        el.new(pos)
    for e, col in zip(sorted(el, key=lambda x: x.position), palette):
        e.color = rgba(col)
    return r


def build(mat, o: dict):
    """Returns the colour output socket and a height (0..1) output socket."""
    g = Graph(mat)
    rnd = random.Random(o["seed"])
    off = (rnd.uniform(-500, 500), rnd.uniform(-500, 500), rnd.uniform(-500, 500))
    coord = g.n("ShaderNodeTexCoord")
    shift = g.n("ShaderNodeVectorMath", operation="ADD")
    shift.inputs[1].default_value = off
    g.link(coord, "Object", shift, 0)
    p = o["palette"]
    kind = o["kind"]

    if kind == "gas":
        # latitude bands, bent by large-scale turbulence
        warp = g.n("ShaderNodeTexNoise", **{"Scale": 3.0, "Detail": 6.0, "Roughness": 0.55})
        g.link(shift, 0, warp, "Vector")
        sep = g.n("ShaderNodeSeparateXYZ")
        g.link(coord, "Object", sep, "Vector")
        bend = g.n("ShaderNodeMath", operation="MULTIPLY_ADD")
        g.link(warp, "Fac", bend, 0)
        bend.inputs[1].default_value = 0.18
        g.link(sep, "Z", bend, 2)
        bands = g.n("ShaderNodeMath", operation="SINE")
        scale = g.n("ShaderNodeMath", operation="MULTIPLY")
        scale.inputs[1].default_value = 9.0 + rnd.uniform(-2, 3)
        g.link(bend, 0, scale, 0)
        g.link(scale, 0, bands, 0)
        to01 = g.n("ShaderNodeMapRange", **{"From Min": -1.0, "From Max": 1.0})
        g.link(bands, 0, to01, "Value")
        r = ramp(g, [0.0, 0.35, 0.7, 1.0], p)
        g.link(to01, "Result", r, "Fac")
        return r.outputs["Color"], to01.outputs["Result"]

    base = g.n("ShaderNodeTexNoise", **{"Scale": 1.6, "Detail": 12.0, "Roughness": 0.6, "Lacunarity": 2.1})
    g.link(shift, 0, base, "Vector")
    if kind == "ocean":
        r = ramp(g, [0.0, 0.47, 0.5, 0.62], p)
        land = r
        g.link(base, "Fac", land, "Fac")
        # polar caps
        sep = g.n("ShaderNodeSeparateXYZ")
        g.link(coord, "Object", sep, "Vector")
        absz = g.n("ShaderNodeMath", operation="ABSOLUTE")
        g.link(sep, "Z", absz, 0)
        cap = g.n("ShaderNodeMapRange", **{"From Min": 0.94, "From Max": 0.965})
        g.link(absz, 0, cap, "Value")
        _, fac, a, b, res = g.mix()
        g.link(cap, "Result", None, fac)
        g.link(land, "Color", None, a)
        b.default_value = rgba("#f2f6fa")
        return res, base.outputs["Fac"]

    # rocky, ice, lava: noise crust plus Voronoi cells (craters, cracks or fissures)
    cells = g.n("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE" if kind in ("ice", "lava") else "F1")
    cells.inputs["Scale"].default_value = 7.0 if kind != "rocky" else 14.0
    g.link(shift, 0, cells, "Vector")
    edge = g.n("ShaderNodeMapRange", **{"From Min": 0.0, "From Max": 0.05 if kind != "rocky" else 0.35})
    g.link(cells, "Distance", edge, "Value")
    crust = ramp(g, [0.25, 0.45, 0.6, 0.8], p if kind != "lava" else [p[0], p[1], p[1], p[1]])
    g.link(base, "Fac", crust, "Fac")
    _, fac, a, b, res = g.mix()
    g.link(edge, "Result", None, fac)
    # cell edges: dark crater floors (rocky), dark cracks (ice), glowing fissures (lava)
    a.default_value = rgba(p[0] if kind != "lava" else p[2])
    g.link(crust, "Color", None, b)
    height = g.n("ShaderNodeMath", operation="MULTIPLY")
    g.link(base, "Fac", height, 0)
    g.link(edge, "Result", height, 1)
    return res, height.outputs[0]


def bake(o: dict, height: bool) -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    scene.cycles.device = "CPU"
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1.0)
    sphere = bpy.context.active_object
    bpy.ops.object.shade_smooth()

    mat = bpy.data.materials.new("planet")
    if hasattr(mat, "use_nodes"):
        mat.use_nodes = True  # always on (and deprecated) from Blender 5.0
    sphere.data.materials.append(mat)
    colour, h = build(mat, o)
    g = Graph.__new__(Graph)
    g.t = mat.node_tree
    emit = g.n("ShaderNodeEmission")
    out = g.n("ShaderNodeOutputMaterial")
    g.link(h if height else colour, None, emit, "Color")
    g.link(emit, 0, out, "Surface")

    w = o["size"]
    img = bpy.data.images.new("bake", width=w, height=w // 2, float_buffer=False)
    img.colorspace_settings.name = "Non-Color" if height else "sRGB"
    tex = g.n("ShaderNodeTexImage")
    tex.image = img
    g.t.nodes.active = tex  # bake target

    scene.render.bake.margin = 4
    bpy.ops.object.bake(type="EMIT")
    path = o["height"] if height else o["out"]
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    print(f"wrote {path} ({w}×{w // 2})")


def main() -> None:
    o = args()
    bake(o, False)
    if o["height"]:
        bake(o, True)


if __name__ == "__main__":
    main()
