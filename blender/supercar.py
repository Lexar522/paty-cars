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


def _stations(step=0.05):
    out = []
    for k0, k1 in zip(KEYS, KEYS[1:]):
        n = max(1, int(round((k0[0] - k1[0]) / step)))
        for i in range(n):
            out.append(_lerp(k0, k1, i / n))
    out.append(KEYS[-1])
    return out


def _ring(z, yb, wmax, ybelt, wsh, ysh, wpk, ypk, wv, yv, yc):
    half = [(0, yb), (wmax - 0.12, yb), (wmax, ybelt), (wsh, ysh), (wpk, ypk), (wv, yv), (0, yc)]
    left = [(-x, y) for x, y in reversed(half[1:-1])]
    return [(x, y, z) for x, y in half + left]


def wedge_shell():
    bm = bmesh.new()
    rings = []
    for st in _stations():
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
        R = r + GAP
        for s in (-1, 1):
            cx = s * (inner + depth / 2)
            arch = bm_cyl(R, R, depth, 48, 'x')
            bmesh.ops.transform(arch, matrix=trs((cx, r, z)), verts=arch.verts)
            side = bm_box(depth, r + 1.0, 2 * R)
            bmesh.ops.transform(side, matrix=trs((cx, (r - 1.0) / 2, z)), verts=side.verts)
            out += [(arch, 'Dark'), (side, 'Dark')]
    return out
