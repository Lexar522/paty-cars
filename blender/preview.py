"""Studio render of a finished car for quick visual review (not used by the game)."""
import math

import bpy
from mathutils import Matrix, Vector

from carkit import trs


def _engine(scene):
    for name in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        try:
            scene.render.engine = name
            return name
        except TypeError:
            continue
    return scene.render.engine


def setup_studio(size=(900, 640)):
    sc = bpy.context.scene
    _engine(sc)
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = False
    try:
        sc.view_settings.view_transform = 'AgX'
    except TypeError:
        sc.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('studio')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.62, 0.75, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
    sc.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.5
    sun.data.angle = math.radians(8)
    # game space is y-up: aim the sun down and slightly from the front-left
    sun.matrix_world = trs(rot=(math.radians(-60), math.radians(-30), 0))
    sc.collection.objects.link(sun)
    ground = bpy.data.meshes.new('ground')
    ground.from_pydata([(-20, 0, -20), (20, 0, -20), (20, 0, 20), (-20, 0, 20)], [], [(0, 3, 2, 1)])
    g = bpy.data.objects.new('ground', ground)
    mat = bpy.data.materials.new('groundmat')
    mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.35, 0.38, 0.42, 1)
    ground.materials.append(mat)
    sc.collection.objects.link(g)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 50
    sc.collection.objects.link(cam)
    sc.camera = cam
    return cam


def aim(cam, eye, target):
    """Look-at for a y-up world (Blender's to_track_quat assumes z-up)."""
    f = (Vector(target) - Vector(eye)).normalized()
    right = f.cross(Vector((0, 1, 0))).normalized()
    up = right.cross(f)
    m = Matrix((right, up, -f)).transposed().to_4x4()
    m.translation = Vector(eye)
    cam.matrix_world = m


def render(path, cam, views):
    """views: list of (eye, target, suffix)."""
    for eye, target, suffix in views:
        aim(cam, eye, target)
        bpy.context.scene.render.filepath = f'{path}{suffix}.png'
        bpy.ops.render.render(write_still=True)
