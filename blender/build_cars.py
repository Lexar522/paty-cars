"""Build every Paty Cars model and export it as GLB (plus optional preview renders).

Usage:
  blender --background --python blender/build_cars.py -- [--out models] [--preview previews] [ids...]
"""
import argparse
import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import shells  # noqa: E402
from carkit import Car, Surface, flat_panels  # noqa: E402
from cars import CARS  # noqa: E402
from cars2 import CARS2  # noqa: E402

CARS.update(CARS2)


WSCALE = dict(bolt=0.88, cube=0.88, storm=0.88, spring=0.88, magnet=0.88, hatch=0.88, gt=0.88, van=0.88, dozer=0.92)


def build(cid, spec):
    car = Car(cid)
    wheels = spec['wheels']
    body_wheels = wheels if spec.get('body_wheels', True) else ()
    if spec.get('shell'):
        body = spec['shell']()
    else:
        body = shells.body_shell(spec['body'], body_wheels, chamfer=spec.get('chamfer', 0.4), skin=spec.get('skin', 0.1), lift_in=spec.get('lift_in', 0.05), hold=spec.get('hold', True))
    cutters = spec['wells'](body_wheels) if spec.get('wells') else shells.well_cutters(body_wheels)
    if spec.get('seams'):
        cutters += shells.seam_cutters(*spec['seams'])
    z0, z1, hw, floor = spec['cockpit']
    cutters.append(shells.cockpit_cutter(z0, z1, hw, floor))
    if spec.get('bed'):
        bz0, bz1, bfloor, bhw = spec['bed']
        cutters.append(shells.cockpit_cutter(bz0, bz1, bhw, bfloor))
    shells.cut(body, cutters)
    flat_panels(body)
    car.shells.append(body)
    if spec.get('cabin'):
        cabin = shells.cabin_shell(**spec['cabin'])
        flat_panels(cabin, 40)
        car.shells.append(cabin)
    surf = Surface(car.shells)
    if spec.get('cabin'):
        import details
        details.interior(car, spec['cockpit'], spec['meta']['driver'], spec['cabin']['belt'])
    spec['details'](car, surf)
    meta = json.loads(json.dumps(spec['meta']))
    # realistic proportions: smaller wheels, body lowered so the arches stay centred on them (the arch gap grows a little, like on a real car)
    ws = WSCALE.get(cid, 1.0)
    drop = sum(w[2] for w in wheels) / len(wheels) * (1 - ws)
    meta['wheels'] = [[w[0], w[1], round(w[2] * ws, 4), w[3], w[4]] for w in wheels]
    if drop:
        meta['driver'][1] -= drop
        meta['top'] -= drop
        if meta.get('roof'):
            meta['roof']['y'] -= drop
        if meta.get('steer'):
            meta['steer'][1] -= drop
    root = car.finish(json.dumps(meta))
    if drop:
        from mathutils import Matrix
        for ch in root.children:
            if ch.type == 'MESH':
                ch.data.transform(Matrix.Translation((0, -drop, 0)))
            else:
                ch.location.y -= drop
    return root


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
            k = max(1.0, CARS[cid]['meta']['hl'] / 1.35)
            ty = CARS[cid]['meta']['top'] * 0.45
            preview.render(os.path.join(args.preview, cid), cam, [
                ((4.2 * k, 3.4 * k, 4.6 * k), (0, ty, 0), '_front'),
                ((-4.0 * k, 3.0 * k, -4.6 * k), (0, ty, 0), '_back'),
                ((6.5 * k, 0.9, 0.0), (0, ty, 0), '_side'),
            ])


main()
