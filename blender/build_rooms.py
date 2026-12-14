"""Kids room map model: models/map_toys.glb.

Coordinates are game units (1 m), y up, origin at the centre of the play mat's top surface.
The file has two roots, as agreed with the game code:
  toys_top  - what the game scales with the arena: play mat (top at y=0, material PlayMat with
              0..1 UVs for the game's mat texture), table top, fringe, and the obst_* toy houses.
  toys_room - the static room around the table: legs, bed, teddy, blocks, crayons, ball,
              window and curtains, bookcase, wall shelf, toy chest, skirting.
Gameplay layout (ramps, train, teleports, spinner, plane, robot) stays in the game code.

Usage:
  blender --background --python blender/build_rooms.py -- [--out models] [--preview previews]
"""
import argparse
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import carkit  # noqa: E402
from carkit import bm_box, bm_cyl, bm_sphere, bm_tube, join_objects, obj_from_bm, smooth, trs  # noqa: E402

FLOOR = -17.3
# at most 12 materials on iPhone: every part picks one of these
carkit.MATERIALS.update({
    'Wood': ((0.62, 0.36, 0.17, 1), 0.0, 0.55, 0),
    'WoodLight': ((0.85, 0.6, 0.36, 1), 0.0, 0.5, 0),
    'White': ((0.95, 0.95, 0.94, 1), 0.0, 0.5, 0),
    'Red': ((0.95, 0.12, 0.2, 1), 0.0, 0.4, 0),
    'Yellow': ((1.0, 0.78, 0.15, 1), 0.0, 0.4, 0),
    'Blue': ((0.2, 0.42, 1.0, 1), 0.0, 0.45, 0),
    'Green': ((0.15, 0.78, 0.45, 1), 0.0, 0.45, 0),
    'Pink': ((1.0, 0.5, 0.68, 1), 0.0, 0.8, 0),
    'Fur': ((0.6, 0.38, 0.18, 1), 0.0, 0.9, 0),
    'FurLight': ((0.88, 0.7, 0.5, 1), 0.0, 0.9, 0),
    'Black': ((0.02, 0.02, 0.025, 1), 0.0, 0.5, 0),
    'PlayMat': ((1.0, 1.0, 1.0, 1), 0.0, 0.95, 0),
})
TOYS = ['Red', 'Yellow', 'Blue', 'Green', 'Pink']


class Parts:
    """Collects (bmesh, material, sharp-angle) and joins them into one named mesh object."""

    def __init__(self):
        self.items = []
        self.objects = []

    def add(self, bm, mat, matrix=None, sharp=35):
        if matrix is not None:
            bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
        self.items.append((bm, mat, sharp))

    def join(self, name):
        objs = list(self.objects)
        for i, (bm, mat, sharp) in enumerate(self.items):
            ob = obj_from_bm(f'{name}{i}', bm, [mat])
            smooth(ob.data, sharp)
            objs.append(ob)
        return join_objects(objs, name)


def lathe(profile, n=20):
    """Turned shape (legs, bed posts) from (radius, y) pairs around the y axis."""
    bm = bmesh.new()
    rings = [[bm.verts.new((math.cos(2 * math.pi * i / n) * r, y, math.sin(2 * math.pi * i / n) * r))
              for i in range(n)] for r, y in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], b[i], b[j], a[j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


# ---------------------------------------------------------------- toys_top
def play_mat(p):
    """Mat slab whose top face carries 0..1 UVs (image top = back edge, z = -14)."""
    bm = bm_box(36, 0.12, 28)
    bmesh.ops.translate(bm, vec=(0, -0.06, 0), verts=bm.verts)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv].uv = ((co.x + 18) / 36, (co.z + 14) / 28)
    p.add(bm, 'PlayMat', sharp=10)


def table_top(p):
    p.add(bm_box(39, 1.2, 31, 0.25, 3), 'WoodLight', trs((0, -0.72, 0)))
    p.add(bm_box(37.4, 0.3, 29.4, 0.1), 'Wood', trs((0, -1.4, 0)))
    for sx in (-1, 1):                                                      # mat fringe
        for i in range(40):
            p.add(bm_box(0.5, 0.04, 0.08), 'White', trs((sx * 18.2, -0.03, -13.6 + i * 0.7)))


def toy_house(roof):
    """Little wooden toy house (fits 2.2 x 2.2): walls, pitched roof, chimney, door and windows."""
    p = Parts()
    p.add(bm_box(1.9, 1.3, 1.9, 0.08, 2), 'WoodLight', trs((0, 0.65, 0)))
    bm = bmesh.new()
    pts = [(-1.15, 1.3), (1.15, 1.3), (0, 2.2)]
    front = [bm.verts.new((x, y, 1.1)) for x, y in pts]
    back = [bm.verts.new((x, y, -1.1)) for x, y in pts]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    p.add(bm, roof, sharp=20)
    p.add(bm_box(0.3, 0.6, 0.3, 0.04), 'Red' if roof != 'Red' else 'Yellow', trs((0.5, 2.0, -0.3)))
    for side in (1, -1):
        p.add(bm_box(0.45, 0.7, 0.06, 0.04), 'Wood', trs((0, 0.35, side * 0.96)))
        for x in (-0.55, 0.55):
            p.add(bm_box(0.36, 0.36, 0.06, 0.03), 'Blue', trs((x, 0.85, side * 0.96)))
            p.add(bm_box(0.42, 0.06, 0.08, 0.02), 'White', trs((x, 0.64, side * 0.97)))
    for side in (1, -1):
        p.add(bm_box(0.06, 0.36, 0.36, 0.03), 'Blue', trs((side * 0.96, 0.85, 0)))
    return p


# ---------------------------------------------------------------- toys_room
def table_legs(p):
    prof = [(0.75, -17.3), (0.95, -17.0), (0.95, -16.4), (0.7, -16.0), (0.62, -12), (0.8, -10.5), (0.62, -9.8),
            (0.75, -5), (0.95, -4.2), (0.95, -3.2), (1.05, -2.9), (1.05, -1.3)]
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.add(lathe(prof), 'Wood', trs((sx * 17, 0, sz * 13)), sharp=50)


def bed(p):
    x, z = 55, -6
    box = lambda pos, size, mat, bev=0.6: p.add(bm_box(*size, bev, 3), mat, trs((x + pos[0], FLOOR + pos[1], z + pos[2])))
    box((0, 5, 0), (36, 6, 60), 'White')
    for sx in (-1, 1):
        for sz in (-1, 1):
            box((sx * 16.5, 1, sz * 28), (2.4, 2.4, 2.4), 'WoodLight', 0.4)
    box((0, 14, -30), (38, 24, 2.2), 'White', 0.8)
    p.add(bm_cyl(19, 19, 2.2, 40), 'White', trs((x, FLOOR + 26, z - 30), scale=(1, 0.3, 1)))
    for k in range(-3, 4):
        box((k * 4.6, 15, -28.7), (2.2, 15, 0.6), 'Pink', 0.3)
    box((0, 11, 30), (38, 12, 2.2), 'White', 0.8)
    for sx in (-1, 1):
        for zz, h in ((-30, 28), (30, 18)):
            p.add(lathe([(1.4, 0), (1.4, h - 1), (1.9, h - 0.6), (1.2, h + 0.5), (0.3, h + 1.4)]), 'WoodLight',
                  trs((x + sx * 19, FLOOR, z + zz)), sharp=50)
    box((0, 10, 0), (34, 4, 57), 'White', 1.4)                                 # mattress
    box((0, 12.4, 8), (36, 1.4, 42), 'Blue', 0.6)                              # blanket
    p.add(bm_cyl(1.6, 1.6, 36, 18, 'x'), 'White', trs((x, FLOOR + 13.3, z - 12.8)))  # folded edge
    for k in range(5):
        for j in range(5):
            if (k + j) % 2:
                box((-14 + k * 7, 13.15, -9 + j * 8.4 + 4), (6, 0.2, 7.6), 'White', 0)
    p.add(bm_sphere(1, 24, 14, (13, 3, 6)), 'White', trs((x, FLOOR + 14.6, z - 22)), sharp=80)


def teddy(p):
    root = trs((-34, FLOOR, 22), (0, 0.7, 0))
    sph = lambda rad, mat, pos, sc=(1, 1, 1): p.add(bm_sphere(rad, 18 if rad > 1 else 10, 12 if rad > 1 else 6, sc), mat, root @ trs(pos), sharp=85)
    sph(7, 'Fur', (0, 7, 0), (1, 1.05, 0.9))
    sph(4.5, 'FurLight', (0, 7, 4), (1, 1.1, 0.5))
    sph(5.5, 'Fur', (0, 16.5, 0))
    for sx in (-1, 1):
        sph(2.0, 'Fur', (sx * 4.2, 20.5, 0), (1, 1, 0.7))
        sph(1.2, 'FurLight', (sx * 4.2, 20.6, 0.9), (1, 1, 0.4))
        sph(0.62, 'Black', (sx * 1.9, 17.8, 4.6))
        sph(0.2, 'White', (sx * 1.75, 18.05, 5.15))
        sph(2.6, 'Fur', (sx * 6.5, 10, 1), (1, 1.6, 1))
        sph(1.5, 'FurLight', (sx * 6.9, 6.6, 2.4), (1, 0.8, 0.5))
        sph(3.0, 'Fur', (sx * 3.5, 2.2, 4), (1, 0.8, 1.4))
        sph(1.7, 'FurLight', (sx * 3.5, 2.2, 8.0), (1, 1, 0.3))
        p.add(bm_sphere(1, 16, 10, (1.5, 1.1, 0.6)), 'Red', root @ trs((sx * 1.4, 12.2, 4.4), (0, 0, sx * 0.3)))
    sph(2.4, 'FurLight', (0, 15.5, 4.6), (1, 0.8, 0.8))
    sph(0.8, 'Black', (0, 16.4, 6.6), (1.2, 0.8, 0.8))
    sph(0.7, 'Red', (0, 12.2, 4.7))
    smile = [(math.sin(a) * 0.9, 15.5 - math.cos(a) * 0.5, 6.35) for a in (i / 8 * math.pi - math.pi / 2 for i in range(9))]
    p.add(bm_tube([root @ Vector(v) for v in smile], 0.08), 'Black')
    p.add(bm_tube([root @ Vector(v) for v in ((0, 15.8, 6.5), (0, 15.0, 6.45))], 0.08), 'Black')


def blocks(p):
    """Big wooden blocks on the floor: rounded cube with a raised colour panel on each face."""
    spots = [(30, 30, 6, 0.3, 0), (36, 26, 5, 1.1, 0), (33, 28, 4.5, 0.7, 0), (-40, -30, 6, 0.2, 0),
             (-28, -40, 5, 0.9, 0), (31, 29, 4, 0.5, 6)]
    for i, (x, z, s, a, lift) in enumerate(spots):
        m = trs((x, FLOOR + s / 2 + lift, z), (0, a, 0))
        p.add(bm_box(s, s, s, s * 0.08, 3), 'WoodLight', m)
        col = TOYS[i % len(TOYS)]
        for axis in range(3):
            for sgn in (-1, 1):
                pos = [0, 0, 0]
                pos[axis] = sgn * s / 2
                panel = [s * 0.74] * 3
                panel[axis] = 0.12
                dot = [s * 0.3] * 3
                dot[axis] = 0.16
                p.add(bm_box(*panel), col, m @ trs(pos))
                p.add(bm_box(*dot), 'White', m @ trs(pos))


def ball(p):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=18, radius=5)
    cols = ['Red', 'Yellow', 'Blue', 'Green', 'Red', 'Yellow']
    for f in bm.faces:
        c = f.calc_center_median()
        f.material_index = int((math.atan2(c.z, c.x) + math.pi) / (2 * math.pi) * 6) % 6
    ob = obj_from_bm('ball', bm, cols)
    ob.data.transform(trs((22, -12.3, 36), (0.4, 0.3, 0)))
    smooth(ob.data, 80)
    p.objects.append(ob)


def crayons(p):
    for i in range(5):
        col = TOYS[i]
        m = trs((-10 + i * 3.2, -16.6, 34 + i * 1.3), (0, (i * 0.37) % 1 - 0.5, 0))
        p.add(bm_cyl(0.7, 0.7, 11, 6), col, m)
        p.add(bm_cyl(0.74, 0.74, 7, 6), 'White', m)
        for zz in (1.8, -1.8):
            p.add(bm_cyl(0.76, 0.76, 0.4, 6), col, m @ trs((0, 0, zz)))
        p.add(bm_cyl(0.7, 0.06, 1.7, 12), col, m @ trs((0, 0, 6.35)))


def curtain(w=7.5, h=29, folds=5, depth=0.9, n=60):
    """Wavy curtain: a sine cross-section hanging down, gathered in at the tie-back."""
    bm = bmesh.new()
    rows = []
    for j in range(9):
        y = h / 2 - h * j / 8
        pinch = 1 - 0.45 * math.exp(-((y + 5) / 5) ** 2)
        rows.append([bm.verts.new(((i / n - 0.5) * w * pinch, y,
                                   math.sin(i / n * folds * 2 * math.pi) * depth * (0.6 + 0.4 * pinch)))
                     for i in range(n + 1)])
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.25)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def window(p):
    wx, wy, wz = -10, 14, -59.6
    bar = lambda pos, size: p.add(bm_box(*size, 0.25, 2), 'White', trs((wx + pos[0], wy + pos[1], wz + pos[2])))
    for sy in (-1, 1):
        bar((0, sy * 12.4, 0.4), (36, 1.6, 1.2))
    for sx in (-1, 1):
        bar((sx * 17.4, 0, 0.4), (1.6, 26.4, 1.2))
    bar((0, 0, 0.5), (34, 0.9, 0.8))
    bar((0, 0, 0.5), (0.9, 24, 0.8))
    bar((0, -13.6, 1.8), (40, 0.9, 4))                                        # sill
    for x in (-9, 9):                                                        # potted plants
        p.add(bm_cyl(1.1, 0.8, 2, 16, 'y'), 'Red', trs((wx + x, wy - 12.1, wz + 2.4)))
        p.add(bm_sphere(1.4, 14, 10), 'Green', trs((wx + x, wy - 10.3, wz + 2.4)))
    p.add(bm_cyl(0.35, 0.35, 50, 12, 'x'), 'Yellow', trs((wx, wy + 15.5, wz + 2)))
    for sx in (-1, 1):
        p.add(bm_sphere(0.9, 14, 10), 'Yellow', trs((wx + sx * 25.3, wy + 15.5, wz + 2)))
        p.add(curtain(), 'Pink', trs((wx + sx * 20, wy + 1, wz + 1.5)), sharp=80)
        p.add(bm_tube([(wx + sx * 20 - 3.6, wy - 4, wz + 2.8), (wx + sx * 20 + 3.6, wy - 4, wz + 2.8)], 0.45), 'Yellow')


def bookshelf(p):
    x, z = -72, -22
    p.add(bm_box(5, 26, 18, 0.4, 2), 'Wood', trs((x, FLOOR + 13, z)))
    for k in range(4):
        p.add(bm_box(4.6, 0.6, 16.6, 0.15), 'WoodLight', trs((x + 0.3, FLOOR + 1.2 + k * 7.6, z)))
    rnd = random.Random(7)
    for shelf in range(3):
        y0 = FLOOR + 1.5 + shelf * 7.6
        zz = z - 7.6
        while zz < z + (2 if shelf == 1 else 7.4):
            t, h = rnd.uniform(0.8, 1.6), rnd.uniform(4.6, 6.6)
            tilt = rnd.choice((0, 0, 0, 0.12))
            p.add(bm_box(3.4, h, t, 0.15), rnd.choice(TOYS + ['White']), trs((x + 0.6, y0 + h / 2, zz + t / 2), (tilt, 0, 0)))
            p.add(bm_box(3.45, 0.3, t + 0.02), 'Yellow', trs((x + 0.6, y0 + h * 0.7, zz + t / 2), (tilt, 0, 0)))
            zz += t + 0.08
    gy = FLOOR + 1.5 + 7.6                                                      # globe
    p.add(bm_cyl(1.2, 1.4, 0.5, 16, 'y'), 'Wood', trs((x + 0.6, gy + 0.25, z + 4.8)))
    p.add(bm_tube([(x + 0.6, gy + 0.5, z + 4.8), (x + 0.6, gy + 4.6, z + 4.8)], 0.12), 'Yellow')
    p.add(bm_sphere(2.0, 24, 14), 'Blue', trs((x + 0.6, gy + 2.7, z + 4.8)))
    p.add(bm_sphere(2.03, 12, 8, (1, 0.6, 1)), 'Green', trs((x + 0.6, gy + 3.2, z + 5.2), (0.3, 0, 0.2)))
    ty = FLOOR + 26.2                                                           # toy car on top
    p.add(bm_box(2.4, 1.2, 4.2, 0.4, 3), 'Red', trs((x + 0.5, ty + 1.2, z - 3)))
    p.add(bm_box(2.0, 1.0, 2.2, 0.35, 3), 'Blue', trs((x + 0.5, ty + 2.2, z - 3.2)))
    for sx in (-1, 1):
        for sz in (-1, 1):
            p.add(bm_cyl(0.6, 0.6, 0.5, 14, 'x'), 'Black', trs((x + 0.5 + sx * 1.2, ty + 0.6, z - 3 + sz * 1.3)))


def wall_shelf(p):
    p.add(bm_box(40, 1, 8, 0.25), 'WoodLight', trs((30, 4, -56)))
    for sx in (-1, 1):
        p.add(bm_box(1, 4, 6, 0.2), 'Wood', trs((30 + sx * 16, 2, -57)))
    for i in range(5):
        h = 3.5 + (i * 0.7) % 2
        m = trs((22 + i * 4.5, 4.5 + h / 2, -56), (0, (i % 3 - 1) * 0.15, 0))
        p.add(bm_box(3.5, h, 3.5, 0.35, 3), TOYS[i], m)
        p.add(bm_box(2.4, 0.4, 0.2, 0.08), 'White', m @ trs((0, h * 0.15, 1.78)))


def toy_chest(p):
    m = trs((34, FLOOR, -44), (0, 0.15, 0))
    p.add(bm_box(14, 9, 9, 0.6, 3), 'Red', m @ trs((0, 4.5, 0)))
    for k in (-1, 1):
        p.add(bm_box(14.2, 0.8, 9.2, 0.3), 'Yellow', m @ trs((0, 4.5 + k * 3.2, 0)))
    p.add(bm_box(14.4, 1.2, 9.4, 0.5, 3), 'Red', m @ trs((0, 10.8, -3.4)) @ trs(rot=(-0.55, 0, 0)) @ trs((0, 0, 3.6)))
    for sx in (-1, 1):
        p.add(bm_box(2.2, 2.2, 0.3, 0.2), 'Yellow', m @ trs((sx * 4.5, 6.5, 4.6)))
    p.add(bm_sphere(1.8, 16, 10), 'Green', m @ trs((-2.5, 9.4, 0)))
    p.add(bm_box(2.4, 2.4, 2.4, 0.3), 'Blue', m @ trs((3, 9.4, 0.5), (0.3, 0.4, 0)))


def skirting(p):
    p.add(bm_box(150, 2.2, 0.8, 0.2), 'White', trs((0, FLOOR + 1.1, -59.5)))
    for sx in (-1, 1):
        p.add(bm_box(0.8, 2.2, 120, 0.2), 'White', trs((sx * 74.5, FLOOR + 1.1, 0)))


# ---------------------------------------------------------------- assembly
def empty(name, parent=None):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    e.parent = parent
    return e


def build():
    top_root = empty('toys_top')
    top_root['paty'] = '{"map":"toys"}'
    top = Parts()
    play_mat(top)
    table_top(top)
    top.join('toys_top_mesh').parent = top_root
    for i, ((x, z), roof) in enumerate((((-5.5, -4), 'Red'), ((5.5, 4), 'Blue')), 1):
        house = toy_house(roof).join(f'obst_house_{i}')
        house.location = (x, 0, z)
        house.parent = top_root
    room_root = empty('toys_room')
    room = Parts()
    for part in (table_legs, bed, teddy, blocks, ball, crayons, window, bookshelf, wall_shelf, toy_chest, skirting):
        part(room)
    room.join('toys_room_mesh').parent = room_root
    return [top_root, room_root]


def export(roots, path):
    for ob in bpy.context.scene.objects:
        ob.select_set(False)
    for r in roots:
        r.select_set(True)
        for ch in r.children:
            ch.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_yup=False, export_extras=True,
                              export_apply=True, export_texcoords=True, export_normals=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12)


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='models')
    ap.add_argument('--preview')
    args = ap.parse_args(argv)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    roots = build()
    os.makedirs(args.out, exist_ok=True)
    export(roots, os.path.join(args.out, 'map_toys.glb'))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    tris = sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons)
    mats = {m.name for o in meshes for m in o.data.materials}
    print(f'BUILT toys room: {len(meshes)} meshes, {len(mats)} materials {sorted(mats)}, {tris} triangles')
    if args.preview:
        import preview
        os.makedirs(args.preview, exist_ok=True)
        cam = preview.setup_studio((1100, 700))
        cam.data.lens = 22
        cam.data.clip_end = 500
        ground = bpy.data.objects['ground']
        ground.location.y = FLOOR
        ground.scale = (4, 1, 4)
        preview.render(os.path.join(args.preview, 'toys_room'), cam, [
            ((38, 30, 62), (0, -8, -12), '_a'), ((-50, 18, 50), (10, -10, -20), '_b')])


main()
