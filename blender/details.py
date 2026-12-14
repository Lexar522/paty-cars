"""Small parts that sit on the shell: lights, grille, plates, mirrors, handles, exhausts, wings..."""
import math

import bmesh
from mathutils import Vector

from carkit import FORWARD, arc_points, bm_box, bm_cyl, bm_sphere, bm_tube, frame, trs


def _toward(normal, axis, k=1.0):
    """Blend a surface normal toward a main axis so parts don't tilt wildly on curved corners."""
    return (Vector(normal) + Vector(axis) * k).normalized()


def lamp(car, surf, x, y, w, h, kind='Head', end=1, shape='rect', depth=0.07):
    """Pair of lamps on the nose (end=1) or tail (end=-1): black housing, glowing lens, chrome reflector."""
    axis = FORWARD * end
    for s in (-1, 1):
        hit = surf.front(s * x, y) if end > 0 else surf.back(s * x, y)
        if not hit:
            continue
        pos, nor = hit
        n = _toward(nor, axis, 1.2)
        base = frame(pos - n * 0.02, n)
        if shape == 'round':
            r = min(w, h) / 2
            car.add(bm_cyl(r + 0.02, r + 0.02, depth, 20), 'Trim', base)
            car.add(bm_cyl(r * 0.92, r * 0.92, depth + 0.015, 20), kind, base)
            car.add(bm_cyl(r * 0.45, r * 0.4, depth + 0.04, 14), 'Chrome', base)
        else:
            car.add(bm_box(w + 0.035, h + 0.035, depth, 0.015), 'Trim', base)
            car.add(bm_box(w, h, depth + 0.012, min(w, h) * 0.3, 3), kind, base)
            if kind == 'Head':  # twin projector lenses behind the glass
                for k in (-1, 1):
                    car.add(bm_cyl(h * 0.32, h * 0.28, depth + 0.024, 14), 'Chrome', base @ trs((k * w * 0.24, 0, 0)))
            else:  # light-bar line across the tail lamp
                car.add(bm_box(w * 0.9, 0.012, depth + 0.02), 'Black', base)
        car.glow(kind.lower(), pos + n * 0.08)


def grille(car, surf, y, w, h, slats=3, frame_mat='Gloss', mesh_mat='Black'):
    hit = surf.front(0, y)
    if not hit:
        return
    pos, nor = hit
    n = _toward(nor, FORWARD, 2)
    m = frame(pos - n * 0.025, n)
    car.add(bm_box(w + 0.05, h + 0.05, 0.06, 0.02), frame_mat, m)
    car.add(bm_box(w, h, 0.07, 0.015), mesh_mat, m)
    for k in range(slats):
        yy = -h / 2 + h * (k + 1) / (slats + 1)
        car.add(bm_box(w * 0.96, 0.018, 0.08, 0.006), frame_mat, m @ trs((0, yy, 0)))


def plate(car, surf, y, end=1):
    """Number plate with 0..1 UVs so the game can map its plate texture on it."""
    hit = surf.front(0, y) if end > 0 else surf.back(0, y)
    if not hit:
        return
    pos, nor = hit
    n = _toward(nor, FORWARD * end, 3)
    m = frame(pos + n * 0.005, n)
    car.add(bm_box(0.47, 0.16, 0.03, 0.01), 'Black', m)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new(p) for p in ((-0.22, -0.07, 0.017), (0.22, -0.07, 0.017), (0.22, 0.07, 0.017), (-0.22, 0.07, 0.017))]
    f = bm.faces.new(vs)
    # v runs top-down: the exporter flips it, and the game's canvas texture keeps flipY
    for loop, co in zip(f.loops, ((0, 1), (1, 1), (1, 0), (0, 0))):
        loop[uv].uv = co
    car.add(bm, 'Plate', m, sharp=10)


def bumper(car, surf, y, w, h, d, end=1, mat='Gloss', inset=0.04):
    hit = surf.front(0, y) if end > 0 else surf.back(0, y)
    if not hit:
        return
    z = hit[0].z - end * (d / 2 - inset)
    car.add(bm_box(w, h, d, min(h, d) * 0.45, 3), mat, trs((0, y, z)))


def mirrors(car, surf, y, z, mat='Paint'):
    """Door mirrors bolted to the door top: stalk, painted housing and a glass face looking back."""
    for s in (-1, 1):
        hit = None
        for k in range(12):  # slide back until the stalk reaches the door/pillar
            hit = surf.side(y, z - k * 0.04, s)
            if hit:
                z -= k * 0.04
                break
        if not hit:
            continue
        x = abs(hit[0].x)
        car.add(bm_box(0.1, 0.035, 0.05, 0.012), 'Black', trs((s * (x + 0.03), y, z)))
        housing = trs((s * (x + 0.11), y + 0.04, z), (0, s * 0.2, 0))
        car.add(bm_sphere(1, 14, 8, (0.085, 0.055, 0.045)), mat, housing)
        car.add(bm_box(0.13, 0.075, 0.012, 0.02), 'Glass', housing @ trs((0, 0, -0.035)))
        car.add(bm_box(0.05, 0.015, 0.012), 'Amber', housing @ trs((s * 0.04, -0.035, 0.02)))


def handles(car, surf, y, zs):
    for z in zs:
        for s in (-1, 1):
            hit = surf.side(y, z, s)
            if not hit:
                continue
            pos, nor = hit
            m = frame(pos, _toward(nor, Vector((s, 0, 0)), 2))
            car.add(bm_box(0.15, 0.045, 0.02, 0.01), 'Trim', m)
            car.add(bm_box(0.12, 0.022, 0.035, 0.01), 'Chrome', m)


def fuel_cap(car, surf, y, z, side=1):
    hit = surf.side(y, z, side)
    if hit:
        pos, nor = hit
        m = frame(pos, nor)
        car.add(bm_cyl(0.07, 0.07, 0.02, 18), 'Chrome', m)
        car.add(bm_cyl(0.05, 0.05, 0.03, 16), 'Trim', m)


def exhausts(car, surf, xs, y, r=0.055, length=0.22):
    for x in xs:
        hit = surf.back(x, y + r + 0.06) or surf.back(x, y + 0.2)
        z = (hit[0].z if hit else -1) - 0.02
        m = trs((x, y, z))
        car.add(bm_cyl(r, r * 1.08, length, 18), 'Chrome', m)
        car.add(bm_cyl(r * 0.72, r * 0.72, length + 0.01, 16), 'Black', m)


def wipers(car, surf, z, xs, length=0.42):
    """Wiper arms resting at the bottom of the windshield."""
    for x0 in xs:
        pts = []
        for i in range(5):
            x = x0 + length * i / 4
            hit = surf.top(x, z - 0.03 * i / 4)
            if hit:
                pts.append(hit[0] + hit[1] * 0.018)
        if len(pts) >= 2:
            car.add(bm_tube(pts, 0.012), 'Black', sharp=60)


def arch_lips(car, surf, wheels, mat='Paint', thick=0.028, flare=0.0):
    """Rolled lip tracing each arch edge: up the front side, over the tyre, down the back side."""
    from shells import WELL_GAP
    for wx, wz, r, w, _f in wheels:
        R = r + WELL_GAP + thick * 0.5
        path = [(0, y, wz + R) for y in (0.05, r * 0.35, r * 0.7)]
        path += arc_points((0, r, wz), R, 0, math.pi, 28)
        path += [(0, y, wz - R) for y in (r * 0.7, r * 0.35, 0.05)]
        for s in (-1, 1):
            pts = []
            for _x, y, z in path:
                hit = surf.side(y, z, s)
                if hit and abs(hit[0].x) > wx - w / 2:
                    pts.append((hit[0].x + s * (flare - 0.008), y, z))
                    continue
                if len(pts) >= 2:
                    car.add(bm_tube(pts, thick), mat, sharp=70)
                pts = []
            if len(pts) >= 2:
                car.add(bm_tube(pts, thick), mat, sharp=70)


def skirts(car, surf, z0, z1, y, mat='Black'):
    for s in (-1, 1):
        hit = surf.side(y + 0.06, (z0 + z1) / 2, s)
        if not hit:
            continue
        x = hit[0].x
        car.add(bm_box(0.06, 0.07, z0 - z1, 0.025), mat, trs((x - s * 0.01, y, (z0 + z1) / 2)))


def wing(car, surf, z, span, chord, up, stand_mat='Black', blade_mat='Black'):
    """Rear spoiler: aerofoil blade, end plates and two swan-neck stands."""
    hit = surf.top(0.3, z)
    y0 = hit[0].y if hit else 0.8
    y = y0 + up
    blade = bm_box(span, 0.035, chord, 0.015)
    car.add(blade, blade_mat, trs((0, y, z), (-0.08, 0, 0)))
    for s in (-1, 1):
        car.add(bm_box(0.022, 0.16, chord + 0.06, 0.008), blade_mat, trs((s * span / 2, y + 0.02, z)))
        car.add(bm_box(0.04, up + 0.04, 0.09, 0.012), stand_mat, trs((s * span * 0.3, y0 + up / 2, z - chord * 0.1), (-0.15, 0, 0)))


def stripe(car, surf, x0, x1, z0, z1, mat='White', step=0.05):
    """Paint stripe lying on top of the body; it stops where the shell turns into glass."""
    bm = bmesh.new()
    prev = None
    n = max(2, int(abs(z0 - z1) / step))
    for i in range(n + 1):
        z = z0 + (z1 - z0) * i / n
        a, b = surf.top(x0, z, True), surf.top(x1, z, True)
        if not a or not b:
            prev = None
            continue
        cur = (bm.verts.new(a[0] + a[1] * 0.012), bm.verts.new(b[0] + b[1] * 0.012))
        if prev:
            bm.faces.new((prev[0], prev[1], cur[1], cur[0]))
        prev = cur
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.y < 0:
            f.normal_flip()
    car.add(bm, mat, sharp=60)


def vents(car, surf, x, z, w, l, n=4, mat='Black'):
    """Louvred vents (hood/roof) placed on the surface, mirrored left/right."""
    for s in (-1, 1) if x else (1,):
        hit = surf.top(s * x, z)
        if not hit:
            continue
        pos, nor = hit
        m = frame(pos, nor, FORWARD)
        car.add(bm_box(w, l, 0.03, 0.01), mat, m)
        for k in range(n):
            car.add(bm_box(w * 0.9, 0.012, 0.04), 'Trim', m @ trs((0, -l / 2 + l * (k + 0.5) / n, 0.008)))


def scoop(car, surf, z, w, l, h, mat='Paint'):
    hit = surf.top(0, z)
    if not hit:
        return
    pos, nor = hit
    m = frame(pos, nor, FORWARD)
    car.add(bm_box(w, l, h * 2, 0.04, 3), mat, m)
    car.add(bm_box(w * 0.8, 0.03, h * 1.4, 0.01), 'Black', m @ trs((0, l / 2, h * 0.3)))


def antenna(car, surf, x, z, h=0.45):
    hit = surf.top(x, z)
    if hit:
        p = hit[0]
        car.add(bm_cyl(0.03, 0.035, 0.04, 12, 'y'), 'Black', trs(p))
        car.add(bm_tube([p, p + Vector((0, h, -0.08))], 0.008), 'Black', sharp=60)
        car.add(bm_sphere(0.025, 10, 6), 'Tail', trs(p + Vector((0, h, -0.08))))


def roof_rails(car, surf, x, z0, z1, mat='Steel'):
    for s in (-1, 1):
        a, b = surf.top(s * x, z0), surf.top(s * x, z1)
        if not a or not b:
            continue
        ya = a[0].y + 0.06
        yb = b[0].y + 0.06
        car.add(bm_tube([(s * x, ya, z0), (s * x, yb, z1)], 0.022), mat, sharp=60)
        for z, y in ((z0 - 0.04, a[0].y), (z1 + 0.04, b[0].y)):
            car.add(bm_box(0.06, 0.08, 0.09, 0.02), 'Black', trs((s * x, y + 0.03, z)))


def light_bar(car, y, z, w, n=4):
    car.add(bm_box(w, 0.1, 0.13, 0.03), 'Black', trs((0, y, z)))
    for k in range(n):
        x = -w / 2 + w * (k + 0.5) / n
        car.add(bm_box(w / n * 0.8, 0.065, 0.02, 0.012), 'Head', trs((x, y, z + 0.066)))
        car.glow('head', (x, y, z + 0.12))
    for s in (-1, 1):
        car.add(bm_box(0.05, 0.12, 0.05), 'Black', trs((s * w * 0.4, y - 0.08, z)))


def interior(car, cockpit, driver, belt, wheel_side=1):
    """Dashboard, seats and centre console visible through the glass (the game adds the driver)."""
    z0, z1, hw, floor = cockpit
    dx, dy, dz = driver
    car.add(bm_box(hw * 2 - 0.04, 0.14, 0.2, 0.04), 'Interior', trs((0, belt - 0.1, z0 - 0.12)))
    car.add(bm_box(0.32, 0.06, 0.12, 0.02), 'Seat', trs((dx, belt - 0.02, z0 - 0.2)))
    car.add(bm_box(0.12, 0.1, z0 - z1 - 0.5, 0.03), 'Seat', trs((0, floor + 0.08, (z0 + z1) / 2)))
    for x in (dx, -dx):
        car.add(bm_box(0.32, 0.08, 0.32, 0.03), 'Seat', trs((x, dy + 0.02, dz)))
        car.add(bm_box(0.32, 0.44, 0.09, 0.04, 3), 'Seat', trs((x, dy + 0.24, dz - 0.18), (-0.12, 0, 0)))
        car.add(bm_box(0.17, 0.12, 0.08, 0.03), 'Seat', trs((x, dy + 0.5, dz - 0.21), (-0.12, 0, 0)))


def tube_frame(car, segments, r=0.035, mat='Chrome'):
    for a, b in segments:
        car.add(bm_tube([a, b], r), mat, sharp=60)


def mirror_x(segs):
    """Duplicate (a, b) segments on the other side of the car."""
    out = []
    for a, b in segs:
        out.append((a, b))
        out.append(((-a[0], a[1], a[2]), (-b[0], b[1], b[2])))
    return out



def led_line(car, surf, y, half, end=1, kind='Head', r=0.02, n=16, lift=0.016):
    """Thin LED strip that follows the nose (end=1) or tail (end=-1) contour across the car."""
    pts = []
    for i in range(n + 1):
        x = -half + 2 * half * i / n
        hit = surf.front(x, y) if end > 0 else surf.back(x, y)
        if hit:
            pts.append(hit[0] + _toward(hit[1], FORWARD * end, 1.5) * lift)
    if len(pts) > 2:
        car.add(bm_tube([tuple(p) for p in pts], r, res=6), kind, sharp=80)


def side_strip(car, surf, y, z0, z1, mat='Chrome', r=0.016, n=18, lift=0.012):
    """Trim strip along both body sides at height y; skips samples that miss the body."""
    for sgn in (-1, 1):
        pts = []
        for i in range(n + 1):
            z = z0 + (z1 - z0) * i / n
            hit = surf.side(y, z, sgn)
            if hit and abs(hit[0].y - y) < 0.05:
                pts.append(tuple(hit[0] + hit[1] * lift))
            elif len(pts) > 1:
                car.add(bm_tube(pts, r), mat, sharp=60)
                pts = []
            else:
                pts = []
        if len(pts) > 1:
            car.add(bm_tube(pts, r), mat, sharp=60)
