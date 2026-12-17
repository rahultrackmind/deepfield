"""
Clean up a NASA 3D model for the explorer and export it as a small, Draco-compressed GLB.

Runs inside Blender without a window:

    blender -b -P tools/blender/prepare_model.py -- IN OUT [options]
    # or, with the `bpy` module from PyPI:  python tools/blender/prepare_model.py IN OUT [options]

IN can be .glb/.gltf, .obj, .fbx, .dae, .stl or .3ds (NASA-3D-Resources uses all of these).

Options
  --drop PREFIX[,PREFIX]   delete objects whose name starts with a prefix (stray parts)
  --islands-far K          also delete objects whose centre is more than K × the model's
                           median object distance from the main body (default: off)
  --max-tris N             decimate so the whole model has at most N triangles
  --size-m METRES          scale so the longest side is METRES (real size in metres)
  --up z|y                 which axis is "up" in the source file (default: as imported)

The engine centres and scales every model at load time from catalog.ts, so --size-m is
only for keeping the file honest; the triangle budget is what matters for phones.
"""
import math
import os
import sys

import bpy
from mathutils import Vector


def args() -> dict:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    if len(argv) < 2:
        sys.exit(__doc__)
    opts = {"in": argv[0], "out": argv[1], "drop": [], "far": 0.0, "tris": 0, "size": 0.0, "up": ""}
    it = iter(argv[2:])
    for a in it:
        if a == "--drop":
            opts["drop"] = [p for p in next(it).split(",") if p]
        elif a == "--islands-far":
            opts["far"] = float(next(it))
        elif a == "--max-tris":
            opts["tris"] = int(next(it))
        elif a == "--size-m":
            opts["size"] = float(next(it))
        elif a == "--up":
            opts["up"] = next(it)
        else:
            sys.exit(f"unknown option {a}")
    return opts


def clear() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load(path: str) -> None:
    ext = os.path.splitext(path)[1].lower()
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == ".stl":
        bpy.ops.wm.stl_import(filepath=path)
    elif ext == ".dae":
        bpy.ops.wm.collada_import(filepath=path)
    elif ext == ".3ds":
        bpy.ops.import_scene.max3ds(filepath=path)
    else:
        sys.exit(f"cannot import {ext}")


def meshes() -> list:
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def world_centre(o) -> Vector:
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return sum(pts, Vector()) / 8


def tri_count() -> int:
    dg = bpy.context.evaluated_depsgraph_get()
    n = 0
    for o in meshes():
        m = o.evaluated_get(dg).to_mesh()
        n += sum(len(p.vertices) - 2 for p in m.polygons)
        o.evaluated_get(dg).to_mesh_clear()
    return n


def bounds() -> tuple:
    lo, hi = Vector((math.inf,) * 3), Vector((-math.inf,) * 3)
    for o in meshes():
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    return lo, hi


def main() -> None:
    o = args()
    clear()
    load(o["in"])
    print(f"imported {len(meshes())} meshes, {tri_count():,} triangles")

    for ob in list(bpy.context.scene.objects):
        if any(ob.name.startswith(p) for p in o["drop"]):
            print(f"  drop {ob.name}")
            bpy.data.objects.remove(ob, do_unlink=True)

    if o["far"] > 0 and len(meshes()) > 2:
        cs = {ob.name: world_centre(ob) for ob in meshes()}
        mid = sorted(cs.values(), key=lambda v: v.length)[len(cs) // 2]
        dists = sorted((c - mid).length for c in cs.values())
        median = dists[len(dists) // 2] or 1e-6
        for ob in meshes():
            if (cs[ob.name] - mid).length > o["far"] * median:
                print(f"  drop far part {ob.name}")
                bpy.data.objects.remove(ob, do_unlink=True)

    if o["up"] == "z":
        for ob in bpy.context.scene.objects:
            if ob.parent is None:
                ob.rotation_euler.rotate_axis("X", -math.pi / 2)

    if o["tris"]:
        total = tri_count()
        if total > o["tris"]:
            ratio = o["tris"] / total
            print(f"  decimate to {ratio:.3f} of {total:,} triangles")
            for ob in meshes():
                mod = ob.modifiers.new("decimate", "DECIMATE")
                mod.ratio = ratio
                mod.use_collapse_triangulate = True

    lo, hi = bounds()
    if o["size"]:
        k = o["size"] / max(hi - lo)
        for ob in bpy.context.scene.objects:
            if ob.parent is None:
                ob.scale *= k
                ob.location *= k
        bpy.context.view_layer.update()
        lo, hi = bounds()
    # centre the model on its bounding box
    c = (lo + hi) / 2
    for ob in bpy.context.scene.objects:
        if ob.parent is None:
            ob.location -= c

    common = dict(filepath=o["out"], export_format="GLB", export_apply=True, export_image_format="AUTO", export_yup=True)
    try:
        bpy.ops.export_scene.gltf(**common, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7)
    except Exception as e:  # noqa: BLE001 - the PyPI `bpy` build ships without the Draco library
        print(f"  Draco not available here ({type(e).__name__}); writing uncompressed. "
              "Compress afterwards with: npx @gltf-transform/cli draco OUT OUT")
        bpy.ops.export_scene.gltf(**common)
    print(f"wrote {o['out']}: {tri_count():,} triangles, {os.path.getsize(o['out']) / 1e6:.2f} MB, size {max(hi - lo):.2f} units")


if __name__ == "__main__":
    main()
