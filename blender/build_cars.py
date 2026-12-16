"""Build every Paty Cars model and export it as GLB (plus optional preview renders).

Usage:
  blender --background --python blender/build_cars.py -- [--out models] [--preview previews] [ids...]
"""
import argparse
import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from coachwork import CARS, Coach


def build(cid, spec):
    return Coach(cid, spec).build()


def export(root, path):
    for ob in bpy.context.scene.objects:
        ob.select_set(False)
    root.select_set(True)
    for ch in root.children:
        ch.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_yup=False, export_extras=True,
                              export_apply=True, export_texcoords=True, export_normals=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)


def triangles(root):
    body = next(c for c in root.children if c.type == 'MESH')
    return sum(len(p.vertices) - 2 for p in body.data.polygons)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='models')
    ap.add_argument('--preview')
    ap.add_argument('ids', nargs='*')
    args = ap.parse_args(argv)
    os.makedirs(args.out, exist_ok=True)
    for cid in args.ids or CARS:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        root = build(cid, CARS[cid])
        export(root, os.path.join(args.out, f'{cid}.glb'))
        print(f'BUILT {cid}: {triangles(root)} triangles')
        if args.preview:
            import preview
            os.makedirs(args.preview, exist_ok=True)
            cam = preview.setup_studio()
            k = max(1.0, CARS[cid].length / 1.35)
            ty = CARS[cid].height * 0.45
            preview.render(os.path.join(args.preview, cid), cam, [
                ((4.2 * k, 3.4 * k, 4.6 * k), (0, ty, 0), '_front'),
                ((-4.0 * k, 3.0 * k, -4.6 * k), (0, ty, 0), '_back'),
                ((6.5 * k, 0.9, 0.0), (0, ty, 0), '_side'),
            ])


main()
