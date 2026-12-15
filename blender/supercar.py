"""Dedicated wedge body for the Kometa supercar.

The shared body_shell lofts one rounded toy profile, which cannot make a sharp wedge. Here every
station has its own hand-placed cross-section (right half, bottom centre -> top centre):

  a (0, yb)          flat floor
  b (wmax-0.12, yb)  floor edge
  c (wmax, ybelt)    lower crease, widest point (rocker / side skirt line)
  d (wsh, ysh)       shoulder crease
  e (wpk, ypk)       fender crest over the wheel
  f (wv, yv)         valley edge where the low bonnet / engine deck starts
  g (0, yc)          centre line of bonnet / deck

so the fenders can rise above a low bonnet, with crisp creases between flat panels.
"""
import math

import bmesh
import shells
from mathutils import Vector

from carkit import apply_modifiers, bm_box, bm_cyl, obj_from_bm, trs

# z: yb, wmax, ybelt, wsh, ysh, wpk, ypk, wv, yv, yc
KEYS = [
    (1.54, 0.27, 0.50, 0.28, 0.48, 0.30, 0.40, 0.31, 0.26, 0.31, 0.31),
    (1.46, 0.22, 0.72, 0.27, 0.70, 0.36, 0.56, 0.42, 0.38, 0.37, 0.36),
    (1.24, 0.20, 0.86, 0.30, 0.84, 0.60, 0.60, 0.68, 0.44, 0.45, 0.42),
    (0.92, 0.20, 0.92, 0.33, 0.90, 0.74, 0.60, 0.80, 0.46, 0.50, 0.46),
    (0.62, 0.20, 0.90, 0.32, 0.88, 0.66, 0.60, 0.72, 0.48, 0.52, 0.50),
    (0.30, 0.20, 0.86, 0.31, 0.84, 0.56, 0.56, 0.60, 0.50, 0.53, 0.52),
    (0.00, 0.20, 0.85, 0.31, 0.83, 0.55, 0.54, 0.59, 0.50, 0.54, 0.53),
    (-0.30, 0.20, 0.89, 0.32, 0.87, 0.62, 0.58, 0.66, 0.50, 0.56, 0.55),
    (-0.60, 0.20, 0.96, 0.33, 0.94, 0.72, 0.60, 0.78, 0.48, 0.58, 0.57),
    (-0.92, 0.20, 0.98, 0.34, 0.97, 0.78, 0.60, 0.84, 0.48, 0.60, 0.58),
    (-1.22, 0.21, 0.96, 0.33, 0.94, 0.70, 0.60, 0.76, 0.48, 0.60, 0.59),
    (-1.46, 0.24, 0.88, 0.32, 0.86, 0.60, 0.60, 0.64, 0.46, 0.58, 0.58),
    (-1.54, 0.28, 0.80, 0.33, 0.78, 0.54, 0.56, 0.58, 0.42, 0.55, 0.55),
]


def _lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def _stations(keys, step=0.05):
    out = []
    for k0, k1 in zip(keys, keys[1:]):
        n = max(1, int(round((k0[0] - k1[0]) / step)))
        for i in range(n):
            out.append(_lerp(k0, k1, i / n))
    out.append(keys[-1])
    return out


def _ring(z, yb, wmax, ybelt, wsh, ysh, wpk, ypk, wv, yv, yc):
    half = [(0, yb), (wmax - 0.12, yb), (wmax, ybelt), (wsh, ysh), (wpk, ypk), (wv, yv), (0, yc)]
    left = [(-x, y) for x, y in reversed(half[1:-1])]
    return [(x, y, z) for x, y in half + left]


def wedge_shell(keys=None):
    keys = keys or KEYS
    bm = bmesh.new()
    rings = []
    for st in _stations(keys):
        rings.append([bm.verts.new(p) for p in _ring(*st)])
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    # nose and tail: a short chamfered rim, then a flat end panel
    for ring, d in ((rings[0], 1), (rings[-1], -1)):
        c = sum((v.co for v in ring), Vector()) / n
        inner = [bm.verts.new(c + (v.co - c) * 0.9 + Vector((0, 0, d * 0.03))) for v in ring]
        for i in range(n):
            j = (i + 1) % n
            f = (ring[i], ring[j], inner[j], inner[i])
            bm.faces.new(f if d < 0 else f[::-1])
        bm.faces.new(inner if d < 0 else inner[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bm('body', bm, ['Paint'])
    mod = ob.modifiers.new('bevel', 'BEVEL')
    mod.width = 0.014
    mod.segments = 2
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(18)
    mod.harden_normals = True
    apply_modifiers(ob)
    return ob


GAP = 0.04


def wells(wheels):
    """Round arches cut only from just inside the tyre outward, so no holes open on the fender crest."""
    out = []
    for x, z, r, w, _front in wheels:
        inner = x - w / 2 - 0.02
        depth = 3.0 - inner
        R = r * shells.ARCH_K + GAP
        for s in (-1, 1):
            cx = s * (inner + depth / 2)
            arch = bm_cyl(R, R, depth, 48, 'x')
            bmesh.ops.transform(arch, matrix=trs((cx, r, z)), verts=arch.verts)
            side = bm_box(depth, r + 1.0, 2 * R)
            bmesh.ops.transform(side, matrix=trs((cx, (r - 1.0) / 2, z)), verts=side.verts)
            out += [(arch, 'Dark'), (side, 'Dark')]
    return out


# front-engine sports coupe (Blyskavka): long low bonnet between raised front fenders, fastback
BOLT_KEYS = [
    (1.36, 0.30, 0.60, 0.32, 0.58, 0.42, 0.46, 0.46, 0.30, 0.46, 0.46),
    (1.28, 0.26, 0.74, 0.32, 0.72, 0.52, 0.56, 0.58, 0.38, 0.54, 0.52),
    (1.08, 0.25, 0.80, 0.34, 0.79, 0.66, 0.54, 0.74, 0.40, 0.60, 0.57),
    (0.80, 0.25, 0.84, 0.35, 0.82, 0.74, 0.53, 0.80, 0.40, 0.62, 0.60),
    (0.50, 0.25, 0.84, 0.35, 0.82, 0.70, 0.53, 0.75, 0.42, 0.64, 0.62),
    (0.20, 0.25, 0.82, 0.34, 0.80, 0.63, 0.60, 0.67, 0.50, 0.66, 0.65),
    (-0.20, 0.25, 0.82, 0.34, 0.80, 0.63, 0.60, 0.67, 0.50, 0.67, 0.66),
    (-0.50, 0.25, 0.84, 0.35, 0.82, 0.71, 0.55, 0.76, 0.42, 0.68, 0.67),
    (-0.82, 0.25, 0.86, 0.36, 0.84, 0.76, 0.53, 0.82, 0.42, 0.70, 0.69),
    (-1.12, 0.26, 0.84, 0.35, 0.82, 0.72, 0.53, 0.78, 0.42, 0.70, 0.70),
    (-1.30, 0.28, 0.78, 0.34, 0.76, 0.64, 0.54, 0.68, 0.40, 0.68, 0.68),
    (-1.38, 0.32, 0.70, 0.36, 0.68, 0.60, 0.50, 0.64, 0.36, 0.64, 0.64),
]


# muscle car (Burevii): long flat bonnet, straight high shoulder line, short deck, wide rear haunches
STORM_KEYS = [
    (1.50, 0.30, 0.74, 0.34, 0.72, 0.56, 0.60, 0.60, 0.40, 0.60, 0.60),
    (1.42, 0.27, 0.84, 0.34, 0.83, 0.66, 0.64, 0.72, 0.45, 0.70, 0.70),
    (1.00, 0.27, 0.88, 0.36, 0.87, 0.76, 0.60, 0.82, 0.48, 0.76, 0.75),
    (0.60, 0.27, 0.88, 0.36, 0.87, 0.78, 0.58, 0.84, 0.48, 0.77, 0.76),
    (0.20, 0.27, 0.88, 0.36, 0.87, 0.78, 0.60, 0.82, 0.50, 0.78, 0.77),
    (-0.30, 0.27, 0.90, 0.36, 0.89, 0.80, 0.58, 0.86, 0.50, 0.79, 0.78),
    (-0.92, 0.27, 0.94, 0.37, 0.93, 0.84, 0.54, 0.90, 0.46, 0.80, 0.80),
    (-1.30, 0.27, 0.92, 0.36, 0.91, 0.82, 0.56, 0.88, 0.46, 0.80, 0.80),
    (-1.46, 0.28, 0.86, 0.36, 0.84, 0.76, 0.60, 0.82, 0.46, 0.78, 0.78),
    (-1.50, 0.32, 0.80, 0.38, 0.78, 0.70, 0.56, 0.74, 0.42, 0.72, 0.72),
]


# compact crossover (Kubyk): upright nose, flat bonnet level with the fender tops, straight shoulder, vertical tail
CUBE_KEYS = [
    (1.40, 0.30, 0.72, 0.38, 0.70, 0.62, 0.64, 0.66, 0.60, 0.66, 0.66),
    (1.32, 0.27, 0.82, 0.36, 0.81, 0.72, 0.76, 0.75, 0.68, 0.74, 0.73),
    (1.12, 0.26, 0.85, 0.36, 0.85, 0.79, 0.81, 0.82, 0.74, 0.78, 0.78),
    (0.82, 0.26, 0.86, 0.36, 0.86, 0.80, 0.82, 0.84, 0.75, 0.80, 0.80),
    (0.50, 0.26, 0.86, 0.36, 0.86, 0.79, 0.82, 0.83, 0.76, 0.82, 0.82),
    (0.00, 0.26, 0.86, 0.36, 0.86, 0.79, 0.82, 0.83, 0.76, 0.82, 0.82),
    (-0.82, 0.26, 0.87, 0.36, 0.87, 0.80, 0.82, 0.84, 0.76, 0.82, 0.82),
    (-1.22, 0.26, 0.86, 0.36, 0.86, 0.79, 0.82, 0.83, 0.76, 0.82, 0.82),
    (-1.36, 0.28, 0.82, 0.37, 0.82, 0.76, 0.78, 0.81, 0.74, 0.81, 0.81),
    (-1.42, 0.33, 0.76, 0.40, 0.75, 0.72, 0.72, 0.78, 0.68, 0.79, 0.79),
]


# off-roader (Magnit): flat bonnet, vertical sides, crisp edges all round
MAGNET_KEYS = [
    (1.42, 0.34, 0.72, 0.42, 0.71, 0.66, 0.68, 0.70, 0.64, 0.70, 0.70),
    (1.34, 0.30, 0.82, 0.40, 0.82, 0.76, 0.78, 0.80, 0.72, 0.78, 0.78),
    (1.10, 0.30, 0.86, 0.40, 0.86, 0.82, 0.82, 0.85, 0.78, 0.82, 0.82),
    (0.82, 0.30, 0.87, 0.40, 0.87, 0.83, 0.83, 0.86, 0.79, 0.84, 0.84),
    (0.40, 0.30, 0.87, 0.40, 0.87, 0.83, 0.83, 0.86, 0.80, 0.86, 0.86),
    (-0.40, 0.30, 0.87, 0.40, 0.87, 0.83, 0.83, 0.86, 0.80, 0.86, 0.86),
    (-0.82, 0.30, 0.88, 0.40, 0.88, 0.84, 0.84, 0.87, 0.80, 0.86, 0.86),
    (-1.26, 0.30, 0.87, 0.40, 0.87, 0.83, 0.83, 0.86, 0.80, 0.86, 0.86),
    (-1.36, 0.32, 0.84, 0.41, 0.84, 0.80, 0.80, 0.84, 0.78, 0.85, 0.85),
    (-1.42, 0.36, 0.80, 0.44, 0.80, 0.76, 0.76, 0.80, 0.74, 0.82, 0.82),
]

# heavy pickup (Buldozer): tall square bonnet, slab sides, the bed is cut out later
DOZER_KEYS = [
    (1.74, 0.46, 0.88, 0.54, 0.87, 0.86, 0.84, 0.90, 0.80, 0.92, 0.92),
    (1.66, 0.42, 0.98, 0.52, 0.98, 0.96, 0.92, 1.00, 0.88, 0.98, 0.98),
    (1.40, 0.42, 1.04, 0.50, 1.04, 1.00, 0.98, 1.03, 0.94, 1.02, 1.02),
    (1.02, 0.42, 1.06, 0.50, 1.06, 1.00, 1.00, 1.04, 0.96, 1.04, 1.04),
    (0.50, 0.42, 1.06, 0.50, 1.06, 1.00, 1.00, 1.04, 0.96, 1.05, 1.05),
    (0.00, 0.42, 1.06, 0.50, 1.06, 1.00, 1.00, 1.04, 0.96, 1.05, 1.05),
    (-1.02, 0.42, 1.08, 0.50, 1.08, 1.01, 1.02, 1.05, 0.98, 1.05, 1.05),
    (-1.60, 0.42, 1.08, 0.50, 1.08, 1.00, 1.02, 1.04, 0.98, 1.04, 1.04),
    (-1.74, 0.46, 1.02, 0.54, 1.02, 0.96, 0.96, 0.98, 0.94, 1.00, 1.00),
]

# dune buggy tub (Zhuk): fibreglass tub with a raised scuttle, low sides, the wheels stay outside
BUG_KEYS = [
    (1.20, 0.42, 0.34, 0.46, 0.34, 0.52, 0.30, 0.56, 0.24, 0.56, 0.56),
    (1.10, 0.38, 0.46, 0.44, 0.46, 0.60, 0.40, 0.64, 0.30, 0.64, 0.64),
    (0.80, 0.36, 0.52, 0.42, 0.52, 0.66, 0.46, 0.70, 0.34, 0.70, 0.70),
    (0.50, 0.36, 0.56, 0.42, 0.56, 0.70, 0.50, 0.74, 0.38, 0.76, 0.76),
    (0.10, 0.36, 0.58, 0.42, 0.58, 0.62, 0.54, 0.66, 0.40, 0.66, 0.66),
    (-0.40, 0.36, 0.58, 0.42, 0.58, 0.60, 0.54, 0.64, 0.40, 0.64, 0.64),
    (-0.62, 0.38, 0.56, 0.44, 0.56, 0.58, 0.52, 0.62, 0.40, 0.62, 0.62),
    (-0.72, 0.42, 0.50, 0.46, 0.50, 0.54, 0.46, 0.56, 0.36, 0.56, 0.56),
]
