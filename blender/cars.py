"""The eight Paty Cars models.

Wheel positions, sizes and the hw/hl/top/driver values match the game's physics and
gameplay code, so only the look changes. Body stations are (z, y_bottom, y_top, half_width).
"""
import math

import bmesh

import details as d
import supercar
from carkit import arc_points, bm_box, bm_cyl, bm_sphere, bm_tube, frame, helix_points, trs


# ---------------------------------------------------------------- bolt
def bolt_details(car, s):
    d.lamp(car, s, 0.46, 0.456, 0.29, 0.075, 'Head', 1)
    d.lamp(car, s, 0.5, 0.56, 0.3, 0.05, 'Tail', -1)
    d.lamp(car, s, .57, .365, .12, .028, 'Amber', 1)
    d.led_line(car, s, 0.56, 0.64, -1, 'Tail')
    d.grille(car, s, 0.385, 0.53, 0.095, 2, 'Trim')
    d.bumper(car, s, 0.28, 1.36, 0.05, 0.16, 1)                       # front splitter
    d.bumper(car, s, 0.32, 1.2, 0.09, 0.14, -1)                       # rear diffuser
    for k in range(-2, 3):                                            # diffuser fins
        car.add(bm_box(0.02, 0.1, 0.18), 'Black', trs((k * 0.2, 0.3, -1.36)))
    d.plate(car, s, 0.46, -1)
    d.exhausts(car, s, (0.32, -0.32), 0.33)
    d.wing(car, s, -0.98, 1.32, 0.3, 0.16)
    d.mirrors(car, s, 0.795, 0.105, 'Gloss')
    d.handles(car, s, 0.6, (-0.3,))
    d.fuel_cap(car, s, 0.62, -0.85)
    d.wipers(car, s, 0.38, (-0.42, 0.02))
    d.vents(car, s, 0.22, 0.95, 0.16, 0.26, 3)
    d.skirts(car, s, 0.42, -0.46, 0.3)
    for side in (-1, 1):                                              # side air intakes
        hit = s.side(0.5, -0.62, side)
        if hit:
            m = frame(hit[0], hit[1])
            car.add(bm_box(0.26, 0.12, 0.06, 0.03), 'Black', m)
            for k in range(3):
                car.add(bm_box(0.24, 0.012, 0.07), 'Trim', m @ trs((0, -0.04 + k * 0.04, 0)))


BOLT = dict(
    shell=lambda: supercar.wedge_shell(supercar.BOLT_KEYS),
    wells=supercar.wells,
    body=None,
    wheels=[(0.7, 0.8, 0.36, 0.3, 1), (0.72, -0.82, 0.37, 0.34, 0)],
    cabin=dict(zA=0.46, zB=-0.04, zC=-0.54, zD=-1.14, crown=.062, belt=0.71, roof=1.04, hwb=0.64, hwr=0.48, bpillar=None, roof_mat='Gloss'),
    cockpit=(0.32, -0.8, 0.5, 0.4),
    seams=(0.8, (0.3, -0.4), 0.38, 0.6),
    details=bolt_details,
    meta=dict(driver=[0.22, 0.42, -0.22], hw=0.84, hl=1.34, top=1.06, roof=dict(y=1.04, z=-0.28)),
)


# ---------------------------------------------------------------- bug
def _mudguard(car, x, z, r, w, a0, a1, mat='Paint'):
    """Curved fender plate hugging the top of a wheel (buggies show their tyres)."""
    bm = bmesh.new()
    rows = []
    n = 20
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        row = []
        for rr in (r + 0.06, r + 0.078):
            for xx in (x - w / 2 - 0.015, x + w / 2 + 0.015):
                row.append(bm.verts.new((xx, r + math.sin(a) * rr, z + math.cos(a) * rr)))
        rows.append(row)  # [inner-left, inner-right, outer-left, outer-right]
    for p, q in zip(rows, rows[1:]):
        for i, j in ((0, 1), (3, 2), (2, 0), (1, 3)):
            bm.faces.new((p[i], p[j], q[j], q[i]))
    for row, flip in ((rows[0], False), (rows[-1], True)):
        f = bm.faces.new((row[0], row[1], row[3], row[2]))
        if flip:
            f.normal_flip()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    car.add(bm, mat, sharp=50)


def _coilover(car, top, bottom):
    """Chrome damper with a painted spring around it."""
    car.add(bm_tube([top, bottom], 0.025), 'Chrome')
    d_ = (bottom[0] - top[0], bottom[1] - top[1], bottom[2] - top[2])
    n = 40
    pts = []
    for i in range(n + 1):
        t = 0.15 + 0.6 * i / n
        a = i / n * 7 * 2 * math.pi
        c = (top[0] + d_[0] * t, top[1] + d_[1] * t, top[2] + d_[2] * t)
        pts.append((c[0] + math.cos(a) * 0.055, c[1], c[2] + math.sin(a) * 0.055))
    car.add(bm_tube(pts, 0.012), 'Red', sharp=80)


def bug_details(car, s):
    T = 0.042
    # roll cage: front hoop, main hoop, roof rails, braces and engine cage
    cage = d.mirror_x([
        ((0.5, 0.7, 0.36), (0.4, 1.3, 0.06)),          # A-pillar
        ((0.4, 1.3, 0.06), (0.42, 1.42, -0.5)),        # roof rail
        ((0.52, 0.62, -0.5), (0.42, 1.42, -0.5)),      # main hoop leg
        ((0.42, 1.42, -0.5), (0.3, 0.78, -1.12)),      # rear stay
        ((0.52, 0.66, -0.55), (0.3, 0.62, -1.12)),     # engine cage lower rail
        ((0.58, 0.5, 0.45), (0.6, 0.5, -0.42)),        # nerf bar
        ((0.58, 0.5, 0.45), (0.5, 0.6, 0.5)),
        ((0.6, 0.5, -0.42), (0.52, 0.62, -0.5)),
    ]) + [((-0.4, 1.3, 0.06), (0.4, 1.3, 0.06)), ((-0.42, 1.42, -0.5), (0.42, 1.42, -0.5)),
          ((-0.3, 0.78, -1.12), (0.3, 0.78, -1.12)), ((-0.3, 0.62, -1.12), (0.3, 0.62, -1.12)),
          ((-0.47, 1.0, -0.5), (0.42, 1.42, -0.5)), ((-0.46, 1.05, -0.5), (0.46, 1.05, -0.5))]
    # Sand rail door diagonals and upper X brace
    cage += d.mirror_x([((.58,.5,.45),(.48,.91,-.5)),
                         ((.4,1.3,.06),(-.42,1.42,-.5))])
    d.tube_frame(car, cage, T, 'Black')
    for p in ((0.4, 1.3, 0.06), (-0.4, 1.3, 0.06), (0.42, 1.42, -0.5), (-0.42, 1.42, -0.5)):
        car.add(bm_sphere(T * 1.25, 10, 6), 'Black', trs(p))           # welded joints
    # light bar on the front hoop
    car.add(bm_box(0.7, 0.07, 0.08, 0.02), 'Black', trs((0, 1.36, 0.08)))
    for x in (-0.27, -0.09, 0.09, 0.27):
        m = trs((x, 1.4, 0.12))
        car.add(bm_cyl(0.065, 0.065, 0.08, 16), 'Black', m)
        car.add(bm_cyl(0.055, 0.055, 0.09, 16), 'Head', m)
        car.glow('head', (x, 1.4, 0.2))
    # cockpit: bucket seat with bolsters and harness, dash with gauges, steering column
    car.add(bm_box(0.46, 0.1, 0.44, 0.04, 3), 'Seat', trs((0, 0.66, -0.22)))
    car.add(bm_box(0.46, 0.66, 0.1, 0.04, 3), 'Seat', trs((0, 0.98, -0.47), (-0.16, 0, 0)))
    for x in (-0.24, 0.24):
        car.add(bm_box(0.06, 0.5, 0.16, 0.03), 'Seat', trs((x, 0.95, -0.42), (-0.16, 0, 0)))
    for x in (-0.11, 0.11):
        car.add(bm_box(0.05, 0.56, 0.015), 'Red', trs((x, 1.0, -0.41), (-0.16, 0, 0)))
    car.add(bm_box(0.36, 0.05, 0.015), 'Red', trs((0, 0.78, -0.2)))
    car.add(bm_box(0.84, 0.16, 0.1, 0.04), 'Interior', trs((0, 0.8, 0.44), (0.35, 0, 0)))
    for x in (-0.12, 0.12):
        car.add(bm_cyl(0.045, 0.045, 0.03, 16), 'White', trs((x, 0.86, 0.4), (0.35, 0, 0)))
    car.add(bm_tube([(0, 0.98, 0.2), (0, 0.82, 0.44)], 0.025), 'Steel')
    # bonnet: spare tyre strapped on top, round headlights, skid plate, tube bumper with lights
    top = s.top(0, 0.8)
    ty = (top[0].y if top else 0.72) + 0.07
    car.add(bm_tube(arc_points((0, 0, 0), 0.2, 0, 2 * math.pi, 26), 0.075, closed=True), 'Black',
            trs((0, ty, 0.8), (0, 0, math.pi / 2)), sharp=80)
    car.add(bm_cyl(0.13, 0.13, 0.08, 18, 'y'), 'Steel', trs((0, ty, 0.8)))
    car.add(bm_box(0.06, 0.02, 0.58), 'Red', trs((0, ty + 0.08, 0.8)))
    d.lamp(car, s, 0.27, 0.55, 0.15, 0.15, 'Head', 1, 'round')
    car.add(bm_box(0.8, 0.04, 0.5, 0.015), 'Steel', trs((0, 0.37, 1.02), (0.4, 0, 0)))
    d.tube_frame(car, [((-0.6, 0.46, 1.24), (0.6, 0.46, 1.24)), ((-0.5, 0.62, 1.2), (0.5, 0.62, 1.2))]
                 + d.mirror_x([((0.5, 0.46, 1.24), (0.42, 0.62, 1.02)), ((0.5, 0.46, 1.24), (0.5, 0.62, 1.2))]), 0.04, 'Black')
    # suspension: A-arms and coilovers to every hub
    for x, z, y in ((0.76, 0.78, 0.34), (0.8, -0.66, 0.44)):
        hub = x - 0.17
        d.tube_frame(car, d.mirror_x([((0.42, 0.48, z + 0.14), (hub, y, z)), ((0.42, 0.48, z - 0.14), (hub, y, z))]),
                     0.028, 'Dark')
        for sx in (-1, 1):
            _coilover(car, (sx * 0.44, 0.78, z), (sx * hub, y + 0.04, z))
            car.add(bm_cyl(0.07, 0.07, 0.12, 14, 'x'), 'Steel', trs((sx * hub, y, z)))
    # fenders: small mudguards over the front tyres, wide flaps over the rear ones
    _mudguard(car, 0.76, 0.78, 0.34, 0.3, math.radians(25), math.radians(150))
    _mudguard(car, -0.76, 0.78, 0.34, 0.3, math.radians(25), math.radians(150))
    _mudguard(car, 0.8, -0.66, 0.44, 0.42, math.radians(45), math.radians(175))
    _mudguard(car, -0.8, -0.66, 0.44, 0.42, math.radians(45), math.radians(175))
    # rear engine: block, finned heads, twin air filters, fan shroud, upswept exhaust
    car.add(bm_box(0.42, 0.3, 0.4, 0.04), 'Dark', trs((0, 0.74, -0.86)))
    for sx in (-1, 1):
        for k in range(5):
            car.add(bm_box(0.12, 0.26, 0.022, 0.006), 'Steel', trs((sx * 0.27, 0.72, -0.72 - k * 0.07)))
        car.add(bm_cyl(0.11, 0.11, 0.1, 18, 'y'), 'Chrome', trs((sx * 0.13, 1.0, -0.86)))
        car.add(bm_cyl(0.075, 0.075, 0.11, 18, 'y'), 'Red', trs((sx * 0.13, 1.0, -0.86)))
    car.add(bm_cyl(0.14, 0.14, 0.12, 20), 'Black', trs((0, 0.82, -0.62)))
    car.add(bm_tube([(0.12, 0.62, -1.02), (0.2, 0.6, -1.16), (0.26, 0.74, -1.24), (0.28, 0.98, -1.26)], 0.04), 'Chrome')
    car.add(bm_tube([(-0.12, 0.62, -1.02), (-0.04, 0.6, -1.16), (0.16, 0.66, -1.22), (0.26, 0.74, -1.24)], 0.035), 'Chrome')
    car.add(bm_cyl(0.06, 0.07, 0.14, 16, 'y'), 'Chrome', trs((0.28, 1.04, -1.26)))
    for x in (-0.22, 0.22):                                                       # tail lights on the cage
        car.add(bm_cyl(0.055, 0.055, 0.05, 16), 'Tail', trs((x, 0.78, -1.16)))
        car.glow('tail', (x, 0.78, -1.22))
    car.add(bm_box(0.32, 0.12, 0.02), 'Black', trs((0, 0.66, -1.15)))
    car.add(bm_box(0.3, 0.1, 0.01), 'Plate', trs((0, 0.66, -1.162), (0, math.pi, 0)))
    # whip antenna with a flag
    car.add(bm_tube([(-0.38, 1.1, -0.98), (-0.44, 2.05, -1.12)], 0.008), 'Black')
    flag = bmesh.new()
    vs = [flag.verts.new(p) for p in ((-0.44, 2.04, -1.12), (-0.43, 1.9, -1.1), (-0.43, 1.97, -1.36))]
    flag.faces.new(vs)
    bmesh.ops.solidify(flag, geom=flag.faces[:], thickness=0.01)
    car.add(flag, 'Amber', sharp=20)


BUG = dict(
    shell=lambda: supercar.wedge_shell(supercar.BUG_KEYS),
    body=None,
    chamfer=0.6,
    wheels=[(0.76, 0.78, 0.34, 0.3, 1), (0.8, -0.66, 0.44, 0.42, 0)],
    body_wheels=False,
    cabin=None,
    cockpit=(0.46, -0.6, 0.47, 0.5),
    seams=None,
    details=bug_details,
    meta=dict(driver=[0, 0.72, -0.2], hw=0.98, hl=1.2, top=1.5, roof=None, steer=[0, 0.98, 0.2, -0.55, 0.15]),
)


# ---------------------------------------------------------------- cube
def cube_details(car, s):
    d.lamp(car, s, 0.53, 0.635, 0.19, 0.19, 'Head', 1, 'round')
    d.lamp(car, s, .32, .635, .135, .135, 'Head', 1, 'round')
    d.led_line(car, s, .735, .59, 1, 'Red', .015)
    d.lamp(car, s, 0.54, 0.66, 0.32, 0.13, 'Tail', -1)
    d.grille(car, s, 0.625, 0.45, 0.16, 3)
    d.bumper(car, s, 0.38, 1.64, 0.2, 0.16, 1)
    d.lamp(car, s, 0.62, 0.38, 0.09, 0.09, 'Head', 1, 'round', 0.05)    # fog lamps in the bumper
    d.vents(car, s, 0.3, 0.95, 0.2, 0.26, 3)
    d.side_strip(car, s, 0.5, 1.1, -1.1, 'Gloss', 0.018)
    d.bumper(car, s, 0.38, 1.64, 0.2, 0.16, -1)
    d.plate(car, s, 0.38, 1)
    d.plate(car, s, 0.6, -1)
    d.roof_rails(car, s, 0.52, -0.05, -0.95)
    car.add(bm_box(1.2, 0.04, 0.22, 0.02), 'Paint', trs((0, 1.37, -1.17)))   # roof spoiler
    d.mirrors(car, s, 0.86, 0.44, 'Gloss')
    d.handles(car, s, 0.68, (0.25, -0.45))
    d.fuel_cap(car, s, 0.7, -0.75)
    d.wipers(car, s, 0.43, (-0.46, 0.02))
    d.antenna(car, s, -0.5, -0.95)
    d.exhausts(car, s, (0.5,), 0.3)
    d.skirts(car, s, 0.4, -0.42, 0.32)
    car.add(bm_box(0.36, 0.035, 0.03, 0.01), 'Tail', trs((0, 1.33, -1.25)))   # third brake light


CUBE = dict(
    shell=lambda: supercar.wedge_shell(supercar.CUBE_KEYS),
    wells=supercar.wells,
    body=None,
    wheels=[(0.74, 0.82, 0.38, 0.32, 1), (0.74, -0.82, 0.38, 0.32, 0)],
    cabin=dict(zA=0.56, zB=.04, zC=-1.01, zD=-1.31, crown=.044, belt=0.8, roof=1.36, hwb=0.74, hwr=0.64, bpillar=0.5, roof_mat='Gloss'),
    chamfer=0.3,
    cockpit=(0.35, -1.0, 0.55, 0.5),
    seams=(0.84, (0.5, -0.32), 0.36, 0.74),
    details=cube_details,
    meta=dict(driver=[0.25, 0.6, -0.15], hw=0.88, hl=1.36, top=1.38, roof=dict(y=1.36, z=-0.55)),
)


# ---------------------------------------------------------------- storm
def storm_details(car, s):
    d.lamp(car, s, 0.55, 0.51, 0.17, 0.17, 'Head', 1, 'round')
    d.lamp(car, s, .34, .51, .115, .115, 'Head', 1, 'round')
    for x in (.39, .50, .61):
        d.lamp(car, s, x, .59, .063, .173, 'Tail', -1)
    d.grille(car, s, 0.5, 0.49, 0.16, 2, 'Gloss')
    d.bumper(car, s, 0.35, 1.56, 0.09, 0.12, 1)
    d.bumper(car, s, 0.37, 1.56, 0.09, 0.12, -1)
    d.plate(car, s, 0.44, -1)
    d.scoop(car, s, 0.62, 0.46, 0.5, 0.06)
    for x in (0.18, -0.18):
        d.stripe(car, s, x - 0.07, x + 0.07, 1.52, -1.52)
    d.wing(car, s, -1.22, 1.5, 0.32, 0.17, 'Paint', 'Paint')
    d.mirrors(car, s, 0.92, -0.07, 'Gloss')
    d.handles(car, s, 0.64, (-0.2,))
    d.fuel_cap(car, s, 0.66, -0.95, -1)
    d.exhausts(car, s, (0.42, -0.42), 0.32, 0.065)
    d.wipers(car, s, 0.08, (-0.45, 0.02))
    d.skirts(car, s, 0.5, -0.55, 0.3, 'Gloss')


STORM = dict(
    shell=lambda: supercar.wedge_shell(supercar.STORM_KEYS),
    wells=supercar.wells,
    body=None,
    wheels=[(0.76, 0.92, 0.38, 0.32, 1), (0.76, -0.92, 0.42, 0.4, 0)],
    cabin=dict(zA=.21, zB=-.26, zC=-.63, zD=-1.29, crown=.05, belt=0.86, roof=1.2, hwb=0.72, hwr=0.58, bpillar=0.6),
    cockpit=(0.05, -0.95, 0.55, 0.42),
    seams=(0.88, (0.12, -0.8), 0.4, 0.72),
    details=storm_details,
    meta=dict(driver=[0.24, 0.5, -0.35], hw=0.95, hl=1.5, top=1.2, roof=dict(y=1.2, z=-0.52)),
)


# ---------------------------------------------------------------- spring
def spring_details(car, s):
    coil = lambda: bm_tube(helix_points(0.13, 0.42, 5, 100), 0.03)
    for x in (-0.5, 0.5):
        for z in (0.66, -0.62):
            car.add(coil(), 'Chrome', trs((x, 0.5, z)))
    for z in (0.66, -0.62):                                           # axles under the springs
        car.add(bm_cyl(0.05, 0.05, 1.3, 12, 'x'), 'Dark', trs((0, 0.36, z)))
        car.add(bm_box(1.1, 0.06, 0.16, 0.02), 'Steel', trs((0, 0.3, z)))
    big = bm_tube(helix_points(0.18, 0.46, 5, 110), 0.04)
    car.add(big, 'Chrome', trs((0, 1.66, -0.2)))
    car.add(bm_sphere(0.2, 20, 12), 'Yellow', trs((0, 1.98, -0.2)))
    car.add(bm_cyl(0.22, 0.24, 0.05, 20, 'y'), 'Steel', trs((0, 1.44, -0.2)))
    d.lamp(car, s, 0.4, 0.84, 0.19, 0.19, 'Head', 1, 'round')
    d.grille(car, s, .83, .51, .16, 4, 'Chrome')
    d.side_strip(car, s, .975, .48, -.68, 'Chrome', .012)
    d.lamp(car, s, 0.42, 0.9, 0.14, 0.1, 'Tail', -1)
    d.bumper(car, s, 0.68, 1.3, 0.12, 0.12, 1, 'Chrome')
    d.bumper(car, s, 0.68, 1.3, 0.12, 0.12, -1, 'Chrome')
    d.side_strip(car, s, 0.84, 1.0, -1.0)
    d.plate(car, s, 0.82, -1)
    d.mirrors(car, s, 1.06, 0.45)
    d.handles(car, s, 0.95, (-0.15,))
    d.wipers(car, s, 0.44, (-0.4, 0.02))
    d.arch_lips(car, s, SPRING['wheels'], 'Paint', 0.03)


SPRING = dict(
    body=[(1.04, 0.66, 0.86, 0.6), (0.96, 0.62, 0.95, 0.68), (0.5, 0.6, 1.0, 0.72), (-0.3, 0.6, 1.02, 0.72),
          (-0.86, 0.62, 0.98, 0.68), (-1.04, 0.66, 0.9, 0.6)],
    wheels=[(0.74, 0.66, 0.36, 0.3, 1), (0.74, -0.62, 0.36, 0.3, 0)],
    cabin=dict(zA=.48, zB=.25, zC=-.57, zD=-.78, crown=.038, belt=1.0, roof=1.42, hwb=0.62, hwr=0.52, bpillar=0.5, roof_mat='White'),
    cockpit=(0.38, -0.65, 0.48, 0.8),
    seams=(0.72, (0.46, -0.48), 0.66, 0.96),
    details=spring_details,
    meta=dict(driver=[0.22, 0.86, -0.2], hw=0.8, hl=1.06, top=2.1, roof=dict(y=1.42, z=-0.15)),
)


# ---------------------------------------------------------------- magnet
def _lightning(car, s, side):
    hit = s.side(0.6, -0.2, side)
    if not hit:
        return
    pts = [(-0.5, -0.03), (-0.03, 0.08), (-0.07, 0.0), (0.5, 0.13), (0.07, -0.11), (0.1, -0.03)]
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x * -side, y, 0)) for x, y in pts])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=(0, 0, 0.012), verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    car.add(bm, 'Yellow', frame(hit[0] + hit[1] * 0.006, hit[1]), sharp=20)


def magnet_details(car, s):
    d.lamp(car, s, 0.55, 0.65, 0.21, 0.21, 'Head', 1, 'round')
    d.lamp(car, s, 0.69, 0.92, 0.12, 0.3, 'Tail', -1)
    for k in range(-3,4):
        hit = s.front(k*.108, .645)
        if hit:
            car.add(bm_box(.071,.215,.055,.023), 'Black', frame(hit[0], hit[1]))
    d.lamp(car, s, .69, .65, .065, .065, 'Amber', 1, 'round')
    d.led_line(car, s, 0.72, 0.56, -1, 'Tail')
    d.bumper(car, s, 0.42, 1.72, 0.22, 0.18, 1, 'Steel')
    d.bumper(car, s, 0.4, 1.68, 0.2, 0.16, -1)
    nose = s.front(0, 0.42)
    fz = (nose[0].z if nose else 1.4) + 0.04
    for x in (-0.62, 0.62):                                            # fog lamps in the bumper
        car.add(bm_cyl(0.085, 0.085, 0.06, 18), 'Amber', trs((x, 0.42, fz)))
        car.add(bm_cyl(0.1, 0.1, 0.05, 18), 'Trim', trs((x, 0.42, fz - 0.01)))
        car.glow('head', (x, 0.42, fz + 0.06))
    d.tube_frame(car, d.mirror_x([((0.42, 0.42, 1.55), (0.42, 0.82, 1.5)), ((0.42, 0.82, 1.5), (0.0, 0.84, 1.5))]), 0.035, 'Steel')
    d.plate(car, s, 0.44, 1)
    d.plate(car, s, 0.6, -1)
    d.roof_rails(car, s, 0.56, 0.1, -1.0)
    for z in (-0.1, -0.85):
        car.add(bm_tube([(-0.56, 1.47, z), (0.56, 1.47, z)], 0.02), 'Steel')
    # roof electromagnet: red horseshoe, chrome poles, copper base
    mg = trs((0, 1.88, -0.45), scale=(0.85, 0.85, 0.85))
    shoe = bm_tube([(x, y, 0) for _, y, x in arc_points((0, 0, 0), 0.42, math.pi, 2 * math.pi, 24)], 0.14, res=12)
    car.add(shoe, 'Red', mg)
    for x in (-0.42, 0.42):
        car.add(bm_cyl(0.15, 0.15, 0.3, 20, 'y'), 'Chrome', mg @ trs((x, 0.15, 0)))
    car.add(bm_cyl(0.22, 0.26, 0.16, 20, 'y'), 'Copper', mg @ trs((0, -0.6, 0)))
    car.add(bm_cyl(0.06, 0.06, 0.3, 10, 'y'), 'Steel', mg @ trs((0, -0.42, 0)))
    # spare wheel on the tailgate
    hit = s.back(0, 0.95)
    if hit:
        m = trs((0, 0.95, hit[0].z - 0.12))
        car.add(bm_tube(arc_points((0, 0, 0), 0.25, 0, 2 * math.pi, 28), 0.1, closed=True), 'Black',
                m @ trs(rot=(0, math.pi / 2, 0)), sharp=80)
        car.add(bm_cyl(0.17, 0.17, 0.16, 20), 'Paint', m)
    for side in (-1, 1):
        _lightning(car, s, side)
    d.mirrors(car, s, 0.92, 0.5)
    d.handles(car, s, 0.74, (0.3, -0.45))
    d.wipers(car, s, 0.48, (-0.5, 0.02))
    d.arch_lips(car, s, MAGNET['wheels'], 'Black', 0.04)
    d.skirts(car, s, 0.42, -0.42, 0.34)


MAGNET = dict(
    shell=lambda: supercar.wedge_shell(supercar.MAGNET_KEYS),
    wells=supercar.wells,
    body=None,
    chamfer=0.15,
    wheels=[(0.74, 0.82, 0.4, 0.34, 1), (0.74, -0.82, 0.4, 0.34, 0)],
    cabin=dict(zA=.53, zB=.33, zC=-1.18, zD=-1.3, crown=.012, belt=0.84, roof=1.4, hwb=0.76, hwr=0.7, bpillar=0.45),
    cockpit=(0.4, -1.05, 0.56, 0.5),
    seams=(0.85, (0.56, -0.25, -0.98), 0.38, 0.78),
    details=magnet_details,
    meta=dict(driver=[0.25, 0.6, -0.15], hw=0.88, hl=1.4, top=1.9, roof=dict(y=1.4, z=-0.5)),
)


# ---------------------------------------------------------------- dozer
def dozer_details(car, s):
    d.lamp(car, s, 0.61, 0.83, 0.26, 0.225, 'Head', 1)
    d.lamp(car, s, 0.82, 0.92, 0.12, 0.3, 'Tail', -1)
    d.grille(car, s, 0.78, 0.8, 0.26, 4)
    for x in (-.18, 0, .18):
        hit = s.front(x, .92)
        if hit:
            car.add(bm_box(.075,.032,.105,.009), 'Amber', frame(hit[0], hit[1]))
    d.led_line(car, s, 0.98, 0.7, -1, 'Tail')
    d.bumper(car, s, 0.55, 1.78, 0.16, 0.18, 1, 'Steel')
    d.bumper(car, s, 0.52, 1.78, 0.16, 0.16, -1)
    # kangaroo bar with spot lights
    bar = d.mirror_x([((0.55, 0.55, 1.78), (0.55, 1.04, 1.78)), ((0.55, 1.04, 1.78), (0.3, 1.1, 1.78))]) + \
        [((-0.3, 1.1, 1.78), (0.3, 1.1, 1.78)), ((-0.55, 0.8, 1.8), (0.55, 0.8, 1.8))]
    d.tube_frame(car, bar, 0.045, 'Steel')
    for x in (-0.35, 0.35):
        m = trs((x, 1.04, 1.84))
        car.add(bm_cyl(0.1, 0.1, 0.08, 18), 'Chrome', m)
        car.add(bm_cyl(0.085, 0.085, 0.09, 18), 'Head', m)
        car.glow('head', (x, 1.04, 1.92))
    d.light_bar(car, 1.7, 0.45, 1.2)
    # exhaust stack behind the cab
    car.add(bm_cyl(0.065, 0.065, 1.3, 16, 'y'), 'Chrome', trs((0.75, 1.55, -0.5)))
    car.add(bm_cyl(0.085, 0.085, 0.55, 16, 'y'), 'Black', trs((0.75, 1.3, -0.5)))
    car.add(bm_cyl(0.07, 0.07, 0.14, 16, 'y'), 'Chrome', trs((0.75, 2.22, -0.47), (0.5, 0, 0)))
    # bed: liner ribs, rails, tailgate handle and tow hitch
    for k in range(6):
        car.add(bm_box(0.05, 0.03, 1.05), 'Dark', trs((-0.6 + k * 0.24, 0.81, -1.07)))
    for x in (-0.86, 0.86):
        car.add(bm_tube([(x, 1.13, -0.52), (x, 1.13, -1.62)], 0.03), 'Steel')
    car.add(bm_box(0.3, 0.06, 0.04, 0.015), 'Chrome', trs((0, 0.98, -1.73)))
    car.add(bm_cyl(0.05, 0.05, 0.2, 12), 'Steel', trs((0, 0.42, -1.82)))
    car.add(bm_sphere(0.05, 12, 8), 'Chrome', trs((0, 0.48, -1.9)))
    d.plate(car, s, 0.74, -1)
    d.mirrors(car, s, 1.14, 0.9, 'Black')
    d.handles(car, s, 1.0, (0.55,))
    d.wipers(car, s, 0.92, (-0.55, 0.02), 0.5)
    d.arch_lips(car, s, DOZER['wheels'], 'Black', 0.05, 0.02)
    d.skirts(car, s, 0.5, -0.45, 0.5, 'Steel')


DOZER = dict(
    shell=lambda: supercar.wedge_shell(supercar.DOZER_KEYS),
    wells=supercar.wells,
    body=None,
    chamfer=0.15,
    wheels=[(0.86, 1.02, 0.48, 0.4, 1), (0.86, -1.02, 0.48, 0.4, 0)],
    cabin=dict(zA=.98, zB=.56, zC=-.33, zD=-.42, crown=.02, belt=1.06, roof=1.62, hwb=0.86, hwr=0.78, bpillar=0.5),
    cockpit=(0.8, -0.3, 0.62, 0.7),
    seams=(0.96, (0.97, 0.12, -0.38), 0.5, 1.0),
    bed=(-0.5, -1.62, 0.8, 0.78),
    details=dozer_details,
    meta=dict(driver=[0.27, 0.86, 0.3], hw=1.02, hl=1.76, top=1.66, roof=dict(y=1.62, z=0.16)),
)



def fender_band(x0, x1, cy, cz, r, t, a0, a1, n):
    """Solid wide fender: a box-section band bent over the wheel from x0 to x1."""
    bm = bmesh.new()
    rings = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        sa, ca = math.sin(a), math.cos(a)
        ring = [bm.verts.new((x, cy + sa * rr, cz + ca * rr)) for x, rr in ((x0, r), (x1, r), (x1, r + t), (x0, r + t))]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def fender_wall(xa, xb, cy, cz, r, wall_y, a0, a1, n):
    """Inner liner: closes the gap between a fender band and the body side below it."""
    bm = bmesh.new()
    cols = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n)
        y, z = cy + math.sin(a) * r, cz + math.cos(a) * r
        lo = min(wall_y, y)
        cols.append([bm.verts.new(v) for v in ((xa, lo, z), (xa, y, z), (xb, y, z), (xb, lo, z))])
    for a, b in zip(cols, cols[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(cols[0][::-1])
    bm.faces.new(cols[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

# ---------------------------------------------------------------- monster
def monster_details(car, s):
    car.add(bm_box(1.1, 0.26, 2.7, 0.04), 'Black', trs((0, 0.86, 0)))                   # chassis
    for z in (1.05, -1.05):
        car.add(bm_cyl(0.07, 0.07, 1.8, 14, 'x'), 'Dark', trs((0, 0.72, z)))               # axle
        car.add(bm_sphere(0.17, 16, 10), 'Steel', trs((0, 0.72, z)))                       # differential
        for sx in (-1, 1):
            for dz in (-0.18, 0.18):                                                       # twin shocks
                a, b = (sx * 0.4, 1.22, z + dz), (sx * 0.72, 0.74, z + dz)
                car.add(bm_tube([a, b], 0.05), 'Chrome')
                car.add(bm_tube([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2])], 0.07), 'Red')
    d.lamp(car, s, 0.6, 1.32, 0.12, 0.22, 'Tail', -1)
    d.grille(car, s, 1.2, 0.62, 0.2, 3, 'Chrome')
    d.tube_frame(car, d.mirror_x([((.46,1.73,-.51),(.46,1.38,-1.24))])
                 + [((-.46,1.73,-.51),(.46,1.73,-.51))], .034, 'Steel')
    d.tube_frame(car, [((-0.85, 1.02, 1.6), (0.85, 1.02, 1.6)), ((-0.85, 1.02, -1.6), (0.85, 1.02, -1.6))]
                 + d.mirror_x([((0.7, 1.02, 1.6), (0.6, 1.02, 1.4)), ((0.7, 1.02, -1.6), (0.6, 1.02, -1.4))]), 0.06, 'Black')
    d.light_bar(car, 2.06, 0.1, 1.2)
    for x in (-0.5, 0.5):                                                                   # twin stacks
        car.add(bm_cyl(0.07, 0.07, 1.0, 16, 'y'), 'Chrome', trs((x, 1.8, -1.25)))
        car.add(bm_cyl(0.075, 0.075, 0.12, 16, 'y'), 'Chrome', trs((x, 2.32, -1.22), (0.5, 0, 0)))
    for k in range(-2, 3):                                                                  # bed cover ribs
        car.add(bm_box(0.05, 0.03, 0.8), 'Dark', trs((k * 0.24, 1.33, -1.0)))
    car.add(bm_box(1.36, 0.04, 0.82, 0.015), 'Black', trs((0, 1.31, -1.0)))
    for x in (-1, 1):                                                                       # fender flares over the tyres
        for wz in (1.05, -1.05):
            car.add(fender_band(x * 0.6, x * 1.36, 0.72, wz, 0.86, 0.05, 30, 150, 20), 'Paint', sharp=50)
            car.add(fender_wall(x * 0.6, x * 0.66, 0.72, wz, 0.865, 1.0, 30, 150, 20), 'Paint', sharp=50)
            car.add(fender_band(x * 1.3, x * 1.44, 0.72, wz, 0.84, 0.1, 26, 154, 22), 'Gloss', sharp=50)   # black over-fender lip
            if wz < 0:                                                                           # mud flaps
                car.add(bm_box(0.5, 0.78, 0.03, 0.01), 'Black', trs((x * 1.05, 0.7, wz - 0.8)))
            for k in (-1, 0, 1):                                                                 # fender bolts
                a = math.radians(90 + k * 45)
                car.add(bm_sphere(0.028, 10, 6), 'Chrome', trs((x * 1.45, 0.72 + math.sin(a) * 0.9, wz + math.cos(a) * 0.9)))
    d.lamp(car, s, 0.48, 1.22, 0.22, 0.22, 'Head', 1, 'round')                                   # round spot lamps under the grille line
    d.scoop(car, s, 0.95, 0.46, 0.46, 0.09, 'Gloss')                                         # blower scoop
    for x in (0.17, -0.17):                                                                  # racing stripes
        d.stripe(car, s, x - 0.06, x + 0.06, 1.5, 0.78, 'Gloss')
    for x in (-1, 1):                                                                        # chrome side steps
        car.add(bm_tube([(x * 0.8, 0.98, 0.55), (x * 0.8, 0.98, -0.55)], 0.045), 'Chrome', sharp=60)
        for z in (0.45, -0.45):
            car.add(bm_box(0.1, 0.04, 0.05), 'Black', trs((x * 0.76, 0.98, z)))
    for x in (-0.62, 0.62):                                                                  # sport bar over the bed
        car.add(bm_tube([(x, 1.3, -0.68), (x, 1.86, -0.62), (x * 0.6, 1.9, -0.62)], 0.045), 'Gloss', sharp=60)
    car.add(bm_tube([(-0.38, 1.9, -0.62), (0.38, 1.9, -0.62)], 0.045), 'Gloss', sharp=60)
    for x in (-0.25, 0.25):
        car.add(bm_cyl(0.09, 0.09, 0.08, 18, 'z'), 'Trim', trs((x, 2.0, -0.6)))
        car.add(bm_cyl(0.075, 0.075, 0.09, 18, 'z'), 'Head', trs((x, 2.0, -0.61)))
    d.plate(car, s, 1.12, -1)
    d.mirrors(car, s, 1.56, 0.68, 'Black')
    d.handles(car, s, 1.38, (0.2,))
    d.wipers(car, s, 0.7, (-0.45, 0.02))


MONSTER = dict(
    body=[(1.48, 0.98, 1.26, 0.68), (1.4, 0.94, 1.36, 0.73), (0.8, 0.94, 1.44, 0.74), (0.0, 0.94, 1.46, 0.74),
          (-0.8, 0.94, 1.48, 0.74), (-1.4, 0.94, 1.48, 0.73), (-1.48, 0.98, 1.42, 0.69)],
    chamfer=0.15,
    wheels=[(1.05, 1.05, 0.72, 0.6, 1), (1.05, -1.05, 0.72, 0.6, 0)],
    body_wheels=False,
    cabin=dict(zA=.78, zB=.28, zC=-.45, zD=-.53, crown=.032, belt=1.46, roof=1.98, hwb=0.66, hwr=0.6, bpillar=0.5),
    cockpit=(0.62, -0.42, 0.52, 1.2),
    seams=(0.74, (0.62, -0.32), 1.02, 1.4),
    bed=(-0.6, -1.4, 1.26, 0.6),
    details=monster_details,
    meta=dict(driver=[0.25, 1.28, 0.05], hw=1.36, hl=1.62, top=2.02, roof=dict(y=1.98, z=0.0)),
)

CARS = dict(bolt=BOLT, bug=BUG, cube=CUBE, storm=STORM, spring=SPRING, magnet=MAGNET, dozer=DOZER, monster=MONSTER)
