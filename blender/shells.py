"""Main painted shells: the lofted lower body and the greenhouse (cabin with windows)."""
import math

import bmesh
import bpy
from mathutils import Vector

from carkit import apply_modifiers, bm_box, bm_cyl, boolean, obj_from_bm, smooth, trs

# Cross-section of the body (right half, bottom centre -> top centre) as (x, y) fractions of
# half-width / height. Flat panels joined by crisp creases give the stylised toy-car look:
# flat floor, lower chamfer, upright door, a sharp shoulder crease, chamfered top edge, crowned top.
PROFILE = [(0.0, 0.0), (0.45, 0.0), (0.82, 0.0), (1.0, 0.2), (1.02, 0.45), (1.0, 0.66),
           (0.95, 0.8), (0.78, 0.97), (0.45, 1.02), (0.0, 1.035)]
RING = 2 * len(PROFILE) - 2


def _ring(z, ybot, ytop, hw, chamfer):
    """Panelled cross-section; `chamfer` (0..1) widens the cut corners for softer cars."""
    h = ytop - ybot
    half = []
    for fx, fy in PROFILE:
        if 0 < fx < 1.0 and fy > 0.7:      # upper chamfer: pull the shoulder corner in
            fx -= chamfer * 0.25 * (fy - 0.7) / 0.35 * (1 if fx > 0.6 else 0.3)
        if fy == 0.0 and fx > 0.6:         # lower chamfer
            fx -= chamfer * 0.2
        half.append((hw * fx, ybot + h * fy))
    left = [(-x, y) for x, y in reversed(half[1:-1])]
    return [(x, y, z) for x, y in half + left]


def _resample(stations, step=0.1):
    """Catmull-Rom through the stations so the profile stays smooth between them."""
    out = []
    n = len(stations)
    for i in range(n - 1):
        p0, p1, p2, p3 = (stations[max(0, i - 1)], stations[i], stations[i + 1], stations[min(n - 1, i + 2)])
        k = max(1, round(abs(p1[0] - p2[0]) / step))
        for j in range(k):
            t = j / k
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t
                                     + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    out.append(stations[-1])
    return out


def _smoothstep(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def _fender_lift(x, y, z, hw, wheels, skin=0.1, fade=0.4, lift_in=0.05, hold=True):
    """Raise the outer shoulder so there is always bodywork over the tyres.

    The lift holds steady from the front arch to the rear one, so the side reads as one
    continuous shoulder line instead of separate bumps with a dip between them.
    """
    if not wheels:
        return 0.0
    need = max(2 * r for _x, _z, r, _w, _f in wheels) + skin - y
    if need <= 0:
        return 0.0
    lo = min(wz - r for _x, wz, r, _w, _f in wheels)
    hi = max(wz + r for _x, wz, r, _w, _f in wheels)
    out = max(lo - z, z - hi, 0.0)
    if not hold:  # separate haunches over each wheel with a dip between them (sports cars)
        out = min(max(abs(z - wz) - r * 0.9, 0.0) for _x, wz, r, _w, _f in wheels)
    if out >= fade:
        return 0.0
    k = 0.5 * (1 + math.cos(math.pi * out / fade))
    inner = min(wx - w / 2 for wx, _z, _r, w, _f in wheels)
    return need * k * _smoothstep(inner - 0.35 + lift_in, inner + lift_in, abs(x))


def body_shell(stations, wheels=(), chamfer=0.4, bevel=0.022, skin=0.1, lift_in=0.05, hold=True):
    """Loft (z, ybot, ytop, hw) stations front to back into one closed painted body.

    The section is made of flat panels with crisp creases (lightly bevelled), and the outer
    shoulder rises over the wheels so the wheel wells always have bodywork above them.
    """
    stations = _resample(stations)
    bm = bmesh.new()
    rings = []
    for z, yb, yt, hw in stations:
        pts = _ring(z, yb, yt, hw, chamfer)
        pts = [(x, y + (_fender_lift(x, y, z, hw, wheels, skin, lift_in=lift_in, hold=hold) if y > (yb + yt) / 2 else 0), z) for x, y, z in pts]
        rings.append([bm.verts.new(p) for p in pts])
    for a, b in zip(rings, rings[1:]):
        for i in range(RING):
            j = (i + 1) % RING
            bm.faces.new((a[i], a[j], b[j], b[i]))
    # nose and tail: a chamfered rim, then a flat end panel
    for ring, (z, yb, yt, hw), d in ((rings[0], stations[0], 1), (rings[-1], stations[-1], -1)):
        yc = (yb + yt) / 2
        inner = [bm.verts.new((v.co.x * 0.86, yc + (v.co.y - yc) * 0.86, z + d * 0.05)) for v in ring]
        for i in range(RING):
            j = (i + 1) % RING
            f = (ring[i], ring[j], inner[j], inner[i])
            bm.faces.new(f if d < 0 else f[::-1])
        f = bm.faces.new(inner if d < 0 else inner[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bm('body', bm, ['Paint'])
    mod = ob.modifiers.new('bevel', 'BEVEL')
    mod.width = bevel
    mod.segments = 2
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(22)
    mod.harden_normals = True
    apply_modifiers(ob)
    return ob


def cut(body, cutters):
    """cutters: list of (bmesh, material) carved out of the body in one exact boolean."""
    if not cutters:
        return body
    merged, mats = bmesh.new(), []
    for part, mat in cutters:
        if mat not in mats:
            mats.append(mat)
        for f in part.faces:
            f.material_index = mats.index(mat)
        me = bpy.data.meshes.new('tmp')
        part.to_mesh(me)
        part.free()
        merged.from_mesh(me)
        bpy.data.meshes.remove(me)
    boolean(body, obj_from_bm('cutters', merged, mats))
    return body


WELL_GAP = 0.045  # clearance between tyre and arch edge
ARCH_K = 1.0  # tyre radius factor (WSCALE): the arch hugs the smaller tyre but stays centred where the body is lowered to


def well_cutters(wheels):
    """Arch-shaped wheel wells: a round top over the tyre with straight sides down to the sill."""
    out = []
    for x, z, r, w, _front in wheels:
        inner = x - w / 2 - 0.07
        depth = 3.0 - inner
        R = r * ARCH_K + WELL_GAP
        for s in (-1, 1):
            cx = s * (inner + depth / 2)
            arch = bm_cyl(R, R, depth, 40, 'x')
            bmesh.ops.transform(arch, matrix=trs((cx, r, z)), verts=arch.verts)
            side = bm_box(depth, r + 1.0, 2 * R)
            bmesh.ops.transform(side, matrix=trs((cx, (r - 1.0) / 2, z)), verts=side.verts)
            out += [(arch, 'Dark'), (side, 'Dark')]
    return out


def seam_cutters(xside, zs, y0, y1, width=0.008, depth=0.025):
    """Thin vertical slabs that carve door shut lines into both sides."""
    out = []
    for z in zs:
        for s in (-1, 1):
            bm = bm_box(0.5, y1 - y0, width)
            bmesh.ops.transform(bm, matrix=trs((s * (xside - depth + 0.25), (y0 + y1) / 2, z)), verts=bm.verts)
            out.append((bm, 'Trim'))
    return out


def cockpit_cutter(z0, z1, hw, yfloor, ytop=5.0):
    bm = bm_box(hw * 2, ytop - yfloor, z0 - z1, 0.05)
    bmesh.ops.transform(bm, matrix=trs((0, (ytop + yfloor) / 2, (z0 + z1) / 2)), verts=bm.verts)
    return bm, 'Interior'


def cabin_shell(zA, zB, zC, zD, belt, roof, hwb, hwr, bpillar=0.5, pillar=0.055, bevel=0.035, sink=0.08, roof_mat=None, crown=0.025):
    """Greenhouse: windshield base zA -> roof front zB -> roof rear zC -> rear glass base zD.

    Windows are inset into the shell so the painted pillars and roof frame them.
    bpillar: fraction along the side where the B-pillar splits the side glass (None = one pane).
    """
    bm = bmesh.new()
    yb = belt - sink

    def side(s):
        base = [(zD, yb), (zA, yb)]
        top = [(zC, roof), (zB, roof)]
        if bpillar is not None:
            zb_base = zD + (zA - zD) * bpillar
            zb_top = zC + (zB - zC) * bpillar
            base.insert(1, (zb_base, yb))
            top.insert(1, (zb_top, roof))
        b = [bm.verts.new((s * hwb, y, z)) for z, y in base]
        t = [bm.verts.new((s * hwr, y, z)) for z, y in top]
        return b, t

    lb, lt = side(-1)
    rb, rt = side(1)
    windows = []
    for i in range(len(lb) - 1):  # side panes, left then right
        windows.append(bm.faces.new((lb[i], lb[i + 1], lt[i + 1], lt[i])))
        windows.append(bm.faces.new((rb[i], rt[i], rt[i + 1], rb[i + 1])))
    for i in range(len(lt) - 1):  # roof
        bm.faces.new((lt[i], lt[i + 1], rt[i + 1], rt[i]))
    windows.append(bm.faces.new((lb[-1], rb[-1], rt[-1], lt[-1])))  # windshield
    windows.append(bm.faces.new((lb[0], lt[0], rt[0], rb[0])))      # rear glass
    # the shell is open at the bottom, so orient every face away from the cabin centre explicitly
    bm.normal_update()  # new faces have no normal yet; inset needs them
    centre = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    for f in bm.faces:
        if f.normal.dot(f.calc_center_median() - centre) < 0:
            f.normal_flip()
    bm.normal_update()
    # inset the panes first, then round the original box edges so the cabin reads as one moulded piece
    outer = [e for e in bm.edges if not e.is_boundary]
    bmesh.ops.inset_individual(bm, faces=windows, thickness=pillar, depth=-0.012, use_even_offset=True)
    bmesh.ops.bevel(bm, geom=[e for e in outer if e.is_valid], offset=min(bevel, pillar * 0.8), segments=3,
                    profile=0.5, affect='EDGES', clamp_overlap=True)
    windows = [f for f in windows if f.is_valid]
    # close the open bottom for a moment so face normals can be made consistent, then drop the cap
    cap = bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)['faces']
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.delete(bm, geom=cap, context='FACES_ONLY')
    for f in bm.faces:
        f.material_index = 0
    for f in windows:
        f.material_index = 1
    mats = ['Paint', 'Glass']
    if roof_mat:  # contrasting roof panel ("floating roof")
        mats.append(roof_mat)
        win = set(windows)
        for f in bm.faces:
            if f not in win and f.normal.y > 0.55 and f.calc_center_median().y > roof - 0.05:
                f.material_index = 2
    # Bend the roof, glazing and trim together. Keep the belt and roof centre fixed.
    if crown:
        spans = [e for e in bm.edges if e.calc_length() > 0.26]
        bmesh.ops.subdivide_edges(bm, edges=spans, cuts=4, use_grid_fill=True)
        for v in bm.verts:
            x, y, z = v.co
            t = max(0, min(1, (y - yb) / (roof - yb)))
            mid = ((zA + zD) * (1-t) + (zB + zC) * t) / 2
            half = ((zA - zD) * (1-t) + (zB - zC) * t) / 2
            v.co.y -= crown * t * (0.65 * ((z-mid)/half)**2 + 0.35 * (x/hwr)**2)
        bm.normal_update()
    ob = obj_from_bm('cabin' , bm, mats)
    smooth(ob.data, 50)
    return ob
