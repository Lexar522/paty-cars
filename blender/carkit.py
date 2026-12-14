"""Geometry helpers for building Paty Cars models in Blender.

Everything is authored directly in game space: x = right, y = up, z = forward.
The glTF export uses export_yup=False so these axes reach Three.js unchanged.
"""
import math

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

# name: (base colour RGBA, metallic, roughness, emission strength)
MATERIALS = {
    'Paint': ((0.9, 0.7, 0.1, 1), 0.3, 0.3, 0),
    'Glass': ((0.03, 0.05, 0.09, 1), 0.9, 0.05, 0),
    'Head': ((1.0, 0.95, 0.75, 1), 0, 0.2, 4),
    'Tail': ((1.0, 0.1, 0.15, 1), 0, 0.2, 3),
    'Amber': ((1.0, 0.6, 0.1, 1), 0, 0.2, 2),
    'Chrome': ((0.82, 0.86, 0.95, 1), 1.0, 0.16, 0),
    'Steel': ((0.45, 0.47, 0.5, 1), 0.85, 0.35, 0),
    'Black': ((0.012, 0.012, 0.016, 1), 0.0, 0.55, 0),
    'Trim': ((0.03, 0.03, 0.035, 1), 0.2, 0.35, 0),
    'Gloss': ((0.006, 0.006, 0.008, 1), 0.35, 0.12, 0),
    'Dark': ((0.05, 0.05, 0.06, 1), 0.0, 0.85, 0),
    'Interior': ((0.09, 0.08, 0.1, 1), 0.0, 0.8, 0),
    'Seat': ((0.04, 0.035, 0.05, 1), 0.0, 0.7, 0),
    'Plate': ((0.95, 0.95, 0.92, 1), 0.0, 0.4, 0),
    'White': ((0.95, 0.95, 0.95, 1), 0.0, 0.35, 0),
    'Yellow': ((1.0, 0.75, 0.05, 1), 0.0, 0.35, 0),
    'Red': ((0.9, 0.05, 0.08, 1), 0.1, 0.35, 0),
    'Copper': ((0.75, 0.42, 0.18, 1), 0.8, 0.3, 0),
}

FORWARD = Vector((0, 0, 1))
UP = Vector((0, 1, 0))


def material(name):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    color, metallic, rough, emit = MATERIALS[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = rough
    if emit:
        bsdf.inputs['Emission Color'].default_value = color
        bsdf.inputs['Emission Strength'].default_value = emit
    return mat


def obj_from_bm(name, bm, mats):
    """Turn a bmesh into an object; `mats` lists material names by face material_index."""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(material(m))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def apply_modifiers(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    return ob


def smooth(me, angle_deg=40):
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(angle_deg))


def flat_panels(ob, angle_deg=30):
    """Hard-surface shading: big flat panels stay flat, bevels carry the rounding."""
    smooth(ob.data, angle_deg)
    mod = ob.modifiers.new('wn', 'WEIGHTED_NORMAL')
    mod.mode = 'FACE_AREA'
    mod.keep_sharp = True
    mod.weight = 100
    apply_modifiers(ob)


def boolean(target, cutter, op='DIFFERENCE'):
    mod = target.modifiers.new('bool', 'BOOLEAN')
    mod.operation = op
    mod.object = cutter
    mod.solver = 'EXACT'
    mod.material_mode = 'TRANSFER'
    mod.use_self = True
    apply_modifiers(target)
    bpy.data.objects.remove(cutter)


# ---------- primitive bmeshes (local space) ----------

def bm_box(sx, sy, sz, bevel=0.0, segs=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(sx, sy, sz) * 0.45),
                        segments=segs, profile=0.5, affect='EDGES', clamp_overlap=True)
    return bm


def bm_cyl(r1, r2, depth, n=16, axis='z'):
    """Cylinder/cone centred on the origin; axis picks its length direction."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=depth)
    rot = {'z': Matrix(), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
    bmesh.ops.transform(bm, matrix=rot, verts=bm.verts)
    return bm


def bm_sphere(r, n=16, rings=10, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return bm


def bm_tube(points, radius, closed=False, res=8):
    """Round tube through 3D points (roll cages, bars, springs, arch lips)."""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = max(1, res // 4 - 1)
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (co[0], co[1], co[2], 1)
    sp.use_cyclic_u = closed
    ob = bpy.data.objects.new('tube', cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    bm = bmesh.new()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    return bm


def arc_points(center, radius, a0, a1, n):
    """Points on an arc in the car's side plane (x fixed); angle 0 points forward, pi/2 up."""
    cx, cy, cz = center
    return [(cx, cy + math.sin(a0 + (a1 - a0) * i / n) * radius, cz + math.cos(a0 + (a1 - a0) * i / n) * radius)
            for i in range(n + 1)]


def helix_points(radius, height, turns, n=90):
    return [(math.cos(t * turns * 2 * math.pi) * radius, t * height - height / 2,
             math.sin(t * turns * 2 * math.pi) * radius) for t in (i / n for i in range(n + 1))]


# ---------- placement ----------

def frame(pos, normal, up=UP):
    """Matrix placing local +z along `normal` at `pos`, keeping local +y near `up`."""
    n = Vector(normal).normalized()
    u = Vector(up)
    if abs(n.dot(u)) > 0.95:
        u = FORWARD
    x = u.cross(n).normalized()
    y = n.cross(x).normalized()
    m = Matrix((x, y, n)).transposed().to_4x4()
    m.translation = Vector(pos)
    return m


def trs(pos=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    return Matrix.LocRotScale(Vector(pos), Euler(rot).to_quaternion(), Vector(scale))


class Surface:
    """Ray casts against the finished shell (body + cabin) to stick details onto it."""

    def __init__(self, objects):
        dg = bpy.context.evaluated_depsgraph_get()
        self.trees = [(ob, BVHTree.FromObject(ob, dg)) for ob in objects]

    def cast(self, origin, direction, skip_glass=False):
        best = None
        for ob, tree in self.trees:
            loc, nor, face, dist = tree.ray_cast(Vector(origin), Vector(direction).normalized())
            if loc is not None and (best is None or dist < best[3]):
                best = (loc, nor, ob, dist, face)
        if best is None:
            return None
        loc, nor, ob, _dist, face = best
        if skip_glass:
            mat = ob.data.materials[ob.data.polygons[face].material_index]
            if mat and mat.name == 'Glass':
                return None
        return loc, nor

    def front(self, x, y):
        return self.cast((x, y, 10), (0, 0, -1))

    def back(self, x, y):
        return self.cast((x, y, -10), (0, 0, 1))

    def side(self, y, z, sign=1):
        return self.cast((sign * 10, y, z), (-sign, 0, 0))

    def top(self, x, z, skip_glass=False):
        return self.cast((x, 10, z), (0, -1, 0), skip_glass)


class Car:
    """Collects parts (bmesh + material) and joins them with the shells into one mesh."""

    def __init__(self, cid):
        self.id = cid
        self.parts = []
        self.glows = []
        self.shells = []

    def add(self, bm, mat, matrix=None, sharp=35):
        if matrix is not None:
            bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
        self.parts.append((bm, mat, sharp))
        return bm

    def pair(self, build, mat, matrix_fn, sharp=35):
        """Left/right copies: build() -> fresh bmesh, matrix_fn(side) -> placement or None."""
        for s in (-1, 1):
            m = matrix_fn(s)
            if m is not None:
                self.add(build(), mat, m, sharp)

    def glow(self, kind, pos):
        self.glows.append((kind, tuple(pos)))

    def finish(self, meta):
        """Join shells + parts into one object, add glow empties and a root carrying the spec."""
        root = bpy.data.objects.new(f'car_{self.id}', None)
        bpy.context.scene.collection.objects.link(root)
        root['paty'] = meta
        objs = list(self.shells)
        for i, (bm, mat, sharp) in enumerate(self.parts):
            ob = obj_from_bm(f'p{i}', bm, [mat])
            smooth(ob.data, sharp)
            objs.append(ob)
        body = join_objects(objs, f'{self.id}_body')
        body.parent = root
        for i, (kind, pos) in enumerate(self.glows):
            e = bpy.data.objects.new(f'glow_{kind}_{i}', None)
            e.location = pos
            e.parent = root
            bpy.context.scene.collection.objects.link(e)
        return root


def join_objects(objs, name):
    bpy.context.view_layer.update()
    for ob in bpy.context.scene.objects:
        ob.select_set(False)
    for ob in objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    ob.data.name = name
    merge_slots(ob)
    return ob


def merge_slots(ob):
    """Join leaves duplicate material slots; fold them so each material is one draw call."""
    me = ob.data
    names = [m.name for m in me.materials]
    uniq = list(dict.fromkeys(names))
    remap = [uniq.index(n) for n in names]
    idx = [remap[p.material_index] for p in me.polygons]
    me.materials.clear()
    for n in uniq:
        me.materials.append(material(n))
    me.polygons.foreach_set('material_index', idx)
