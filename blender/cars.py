"""The eight Paty Cars models.

Wheel positions, sizes and the hw/hl/top/driver values match the game's physics and
gameplay code, so only the look changes. Body stations are (z, y_bottom, y_top, half_width).
"""
import math

import bmesh

import details as d
from carkit import arc_points, bm_box, bm_cyl, bm_sphere, bm_tube, frame, helix_points, trs


# ---------------------------------------------------------------- bolt
def bolt_details(car, s):
    d.lamp(car, s, 0.5, 0.5, 0.3, 0.085, 'Head', 1)
    d.lamp(car, s, 0.5, 0.6, 0.34, 0.07, 'Tail', -1)
    d.grille(car, s, 0.36, 0.7, 0.1, 2, 'Trim')
    d.bumper(car, s, 0.28, 1.36, 0.05, 0.16, 1)                       # front splitter
    d.bumper(car, s, 0.32, 1.2, 0.09, 0.14, -1)                       # rear diffuser
    for k in range(-2, 3):                                            # diffuser fins
        car.add(bm_box(0.02, 0.1, 0.18), 'Black', trs((k * 0.2, 0.3, -1.36)))
    d.plate(car, s, 0.46, -1)
    d.exhausts(car, s, (0.32, -0.32), 0.33)
    d.wing(car, s, -0.98, 1.32, 0.3, 0.16)
    d.mirrors(car, s, 0.76, 0.33)
    d.handles(car, s, 0.6, (-0.3,))
    d.fuel_cap(car, s, 0.62, -0.85)
    d.wipers(car, s, 0.38, (-0.42, 0.02))
    d.vents(car, s, 0.28, 0.86, 0.18, 0.3, 4)
    d.arch_lips(car, s, BOLT['wheels'], 'Paint', 0.022, 0.075)
    d.skirts(car, s, 0.42, -0.46, 0.3)
    for side in (-1, 1):                                              # side air intakes
        hit = s.side(0.5, -0.62, side)
        if hit:
            m = frame(hit[0], hit[1])
            car.add(bm_box(0.26, 0.12, 0.06, 0.03), 'Black', m)
            for k in range(3):
                car.add(bm_box(0.24, 0.012, 0.07), 'Trim', m @ trs((0, -0.04 + k * 0.04, 0)))


BOLT = dict(
    body=[(1.36, 0.30, 0.50, 0.66), (1.28, 0.26, 0.56, 0.78), (1.0, 0.25, 0.62, 0.81), (0.5, 0.25, 0.68, 0.82),
          (0.0, 0.25, 0.72, 0.82), (-0.5, 0.25, 0.74, 0.82), (-1.0, 0.25, 0.76, 0.81), (-1.28, 0.27, 0.74, 0.78),
          (-1.36, 0.32, 0.68, 0.68)],
    wheels=[(0.7, 0.8, 0.36, 0.3, 1), (0.72, -0.82, 0.37, 0.34, 0)],
    cabin=dict(zA=0.45, zB=-0.1, zC=-0.42, zD=-1.05, belt=0.7, roof=1.04, hwb=0.68, hwr=0.52, bpillar=0.45),
    cockpit=(0.3, -0.75, 0.5, 0.4),
    seams=(0.82, (0.42, -0.5), 0.34, 0.62),
    details=bolt_details,
    meta=dict(driver=[0.22, 0.48, -0.22], hw=0.84, hl=1.34, top=1.06, roof=dict(y=1.04, z=-0.26)),
)


# ---------------------------------------------------------------- bug
def bug_details(car, s):
    H, F = 1.45, 1.32
    cage = d.mirror_x([
        ((0.52, 0.66, -0.58), (0.46, H, -0.58)), ((0.46, H, -0.58), (0.42, F, 0.08)),
        ((0.42, F, 0.08), (0.55, 0.66, 0.55)), ((0.46, H, -0.58), (0.36, 0.66, -1.0)),
        ((0.42, F, 0.08), (0.46, H, -0.58)),
    ]) + [((-0.46, H, -0.58), (0.46, H, -0.58)), ((-0.42, F, 0.08), (0.42, F, 0.08)),
          ((-0.48, 1.1, -0.58), (0.48, 1.1, -0.58)), ((-0.46, H, -0.58), (0.42, F, 0.08))]
    d.tube_frame(car, cage, 0.042, 'Chrome')
    # seat, harness and dash
    car.add(bm_box(0.52, 0.12, 0.5, 0.05, 3), 'Seat', trs((0, 0.74, -0.22)))
    car.add(bm_box(0.52, 0.62, 0.12, 0.05, 3), 'Seat', trs((0, 1.02, -0.48), (-0.18, 0, 0)))
    car.add(bm_box(0.3, 0.16, 0.1, 0.04), 'Seat', trs((0, 1.4, -0.53), (-0.18, 0, 0)))
    for x in (-0.12, 0.12):
        car.add(bm_box(0.05, 0.5, 0.02), 'Red', trs((x, 1.02, -0.4), (-0.18, 0, 0)))
    car.add(bm_box(0.6, 0.1, 0.08, 0.03), 'Interior', trs((0, 0.74, 0.6)))
    car.add(bm_tube([(0, 0.98, 0.2), (0, 0.7, 0.6)], 0.03), 'Steel')
    # light pods on the cage
    for x in (-0.24, 0.24):
        m = trs((x, F + 0.1, 0.12))
        car.add(bm_cyl(0.1, 0.1, 0.12, 18), 'Black', m)
        car.add(bm_cyl(0.085, 0.085, 0.13, 18), 'Head', m)
        car.add(bm_box(0.04, 0.1, 0.04), 'Black', trs((x, F + 0.03, 0.08)))
        car.glow('head', (x, F + 0.1, 0.25))
    # rear engine with cooling fins, air filter and exhaust pipes
    car.add(bm_box(0.6, 0.34, 0.42, 0.04), 'Dark', trs((0, 0.86, -0.85)))
    for k in range(5):
        car.add(bm_box(0.64, 0.025, 0.44, 0.008), 'Steel', trs((0, 0.74 + k * 0.06, -0.85)))
    car.add(bm_cyl(0.15, 0.15, 0.12, 20, 'y'), 'Chrome', trs((0, 1.1, -0.85)))
    car.add(bm_cyl(0.12, 0.12, 0.13, 20, 'y'), 'Red', trs((0, 1.1, -0.85)))
    for x in (-0.2, 0.2):
        car.add(bm_tube([(x, 0.78, -1.02), (x * 1.1, 0.86, -1.18), (x * 1.15, 0.92, -1.27)], 0.045), 'Chrome')
    # front tube bumper and suspension arms
    d.tube_frame(car, [((-0.6, 0.46, 1.2), (0.6, 0.46, 1.2))] + d.mirror_x([((0.5, 0.46, 1.2), (0.4, 0.62, 0.98))]), 0.05)
    for x, z, y in ((0.76, 0.78, 0.34), (0.8, -0.66, 0.44)):
        d.tube_frame(car, d.mirror_x([((0.45, 0.5, z + 0.12), (x * 0.92, y, z)), ((0.45, 0.5, z - 0.12), (x * 0.92, y, z))]),
                     0.035, 'Dark')
    d.lamp(car, s, 0.3, 0.5, 0.16, 0.08, 'Head', 1)
    d.lamp(car, s, 0.36, 0.56, 0.14, 0.08, 'Tail', -1)
    d.plate(car, s, 0.5, -1)
    d.antenna(car, s, -0.46, -0.62)
    # whip antenna sits on the cage instead of the body
    car.add(bm_tube([(-0.46, H, -0.62), (-0.5, H + 0.6, -0.72)], 0.008), 'Black')
    car.add(bm_box(0.14, 0.04, 0.02), 'Red', trs((-0.5, H + 0.58, -0.72)))


BUG = dict(
    body=[(1.16, 0.40, 0.52, 0.48), (1.0, 0.36, 0.62, 0.6), (0.5, 0.34, 0.68, 0.64), (-0.4, 0.34, 0.7, 0.66),
          (-0.8, 0.36, 0.68, 0.62), (-1.04, 0.40, 0.6, 0.5)],
    wheels=[(0.76, 0.78, 0.34, 0.3, 1), (0.8, -0.66, 0.44, 0.42, 0)],
    cabin=None,
    cockpit=(0.5, -0.62, 0.5, 0.55),
    seams=None,
    details=bug_details,
    meta=dict(driver=[0, 0.72, -0.2], hw=0.98, hl=1.2, top=1.5, roof=None, steer=[0, 0.98, 0.2, -0.55, 0.15]),
)


# ---------------------------------------------------------------- cube
def cube_details(car, s):
    d.lamp(car, s, 0.53, 0.63, 0.32, 0.13, 'Head', 1)
    d.lamp(car, s, 0.66, 0.9, 0.13, 0.3, 'Tail', -1)
    d.grille(car, s, 0.55, 0.52, 0.14, 3)
    d.bumper(car, s, 0.38, 1.64, 0.2, 0.16, 1)
    d.bumper(car, s, 0.38, 1.64, 0.2, 0.16, -1)
    d.plate(car, s, 0.38, 1)
    d.plate(car, s, 0.6, -1)
    d.roof_rails(car, s, 0.52, -0.05, -0.95)
    car.add(bm_box(1.2, 0.04, 0.22, 0.02), 'Paint', trs((0, 1.37, -1.17)))   # roof spoiler
    d.mirrors(car, s, 0.86, 0.44)
    d.handles(car, s, 0.68, (0.25, -0.45))
    d.fuel_cap(car, s, 0.7, -0.75)
    d.wipers(car, s, 0.43, (-0.46, 0.02))
    d.antenna(car, s, -0.5, -0.95)
    d.exhausts(car, s, (0.5,), 0.3)
    d.arch_lips(car, s, CUBE['wheels'], 'Black', 0.03, 0.08)
    d.skirts(car, s, 0.4, -0.42, 0.32)
    car.add(bm_box(0.36, 0.035, 0.03, 0.01), 'Tail', trs((0, 1.33, -1.25)))   # third brake light


CUBE = dict(
    body=[(1.38, 0.30, 0.58, 0.7), (1.3, 0.27, 0.66, 0.8), (0.9, 0.27, 0.76, 0.83), (0.4, 0.27, 0.8, 0.84),
          (-0.4, 0.27, 0.82, 0.84), (-1.1, 0.27, 0.82, 0.83), (-1.3, 0.28, 0.78, 0.8), (-1.38, 0.32, 0.72, 0.72)],
    wheels=[(0.74, 0.82, 0.38, 0.32, 1), (0.74, -0.82, 0.38, 0.32, 0)],
    cabin=dict(zA=0.5, zB=0.0, zC=-1.14, zD=-1.3, belt=0.8, roof=1.36, hwb=0.74, hwr=0.64, bpillar=0.5),
    cockpit=(0.35, -1.0, 0.55, 0.5),
    seams=(0.84, (0.5, -0.32), 0.36, 0.74),
    details=cube_details,
    meta=dict(driver=[0.25, 0.6, -0.15], hw=0.88, hl=1.36, top=1.38, roof=dict(y=1.36, z=-0.55)),
)


# ---------------------------------------------------------------- storm
def storm_details(car, s):
    d.lamp(car, s, 0.62, 0.54, 0.19, 0.19, 'Head', 1, 'round')
    d.lamp(car, s, 0.4, 0.54, 0.14, 0.14, 'Head', 1, 'round')
    d.lamp(car, s, 0.5, 0.62, 0.42, 0.085, 'Tail', -1)
    d.grille(car, s, 0.54, 0.5, 0.16, 2, 'Chrome')
    d.bumper(car, s, 0.35, 1.56, 0.09, 0.12, 1, 'Chrome')
    d.bumper(car, s, 0.37, 1.56, 0.09, 0.12, -1, 'Chrome')
    d.plate(car, s, 0.44, -1)
    d.scoop(car, s, 0.62, 0.46, 0.5, 0.06)
    for x in (0.18, -0.18):
        d.stripe(car, s, x - 0.07, x + 0.07, 1.52, -1.52)
    d.wing(car, s, -1.22, 1.5, 0.32, 0.17, 'Paint', 'Paint')
    d.mirrors(car, s, 0.82, 0.1)
    d.handles(car, s, 0.64, (-0.2,))
    d.fuel_cap(car, s, 0.66, -0.95, -1)
    d.exhausts(car, s, (0.42, -0.42), 0.32, 0.065)
    d.wipers(car, s, 0.08, (-0.45, 0.02))
    d.arch_lips(car, s, STORM['wheels'], 'Paint', 0.025, 0.08)
    d.skirts(car, s, 0.5, -0.55, 0.3, 'Chrome')


STORM = dict(
    body=[(1.5, 0.30, 0.56, 0.74), (1.42, 0.27, 0.64, 0.84), (0.9, 0.27, 0.72, 0.86), (0.2, 0.27, 0.74, 0.86),
          (-0.5, 0.27, 0.76, 0.86), (-1.1, 0.27, 0.78, 0.86), (-1.42, 0.28, 0.76, 0.84), (-1.5, 0.32, 0.7, 0.74)],
    wheels=[(0.76, 0.92, 0.38, 0.32, 1), (0.76, -0.92, 0.42, 0.4, 0)],
    cabin=dict(zA=0.15, zB=-0.32, zC=-0.72, zD=-1.08, belt=0.74, roof=1.08, hwb=0.7, hwr=0.58, bpillar=0.6),
    cockpit=(0.05, -0.95, 0.55, 0.42),
    seams=(0.86, (0.12, -0.8), 0.36, 0.7),
    details=storm_details,
    meta=dict(driver=[0.24, 0.5, -0.35], hw=0.95, hl=1.5, top=1.12, roof=dict(y=1.08, z=-0.52)),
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
    d.lamp(car, s, 0.36, 0.86, 0.16, 0.16, 'Head', 1, 'round')
    d.lamp(car, s, 0.42, 0.9, 0.14, 0.1, 'Tail', -1)
    d.bumper(car, s, 0.68, 1.3, 0.12, 0.12, 1)
    d.bumper(car, s, 0.68, 1.3, 0.12, 0.12, -1)
    d.plate(car, s, 0.82, -1)
    d.mirrors(car, s, 1.06, 0.45)
    d.handles(car, s, 0.95, (-0.15,))
    d.wipers(car, s, 0.44, (-0.4, 0.02))
    d.arch_lips(car, s, SPRING['wheels'], 'Paint', 0.025, 0.07)


SPRING = dict(
    body=[(1.04, 0.66, 0.86, 0.6), (0.96, 0.62, 0.95, 0.68), (0.5, 0.6, 1.0, 0.72), (-0.3, 0.6, 1.02, 0.72),
          (-0.86, 0.62, 0.98, 0.68), (-1.04, 0.66, 0.9, 0.6)],
    wheels=[(0.74, 0.66, 0.36, 0.3, 1), (0.74, -0.62, 0.36, 0.3, 0)],
    cabin=dict(zA=0.5, zB=0.15, zC=-0.45, zD=-0.78, belt=1.0, roof=1.42, hwb=0.62, hwr=0.52, bpillar=0.5),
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
    d.lamp(car, s, 0.52, 0.68, 0.34, 0.1, 'Head', 1)
    d.lamp(car, s, 0.69, 0.92, 0.12, 0.3, 'Tail', -1)
    d.grille(car, s, 0.6, 0.62, 0.18, 4)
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
    d.arch_lips(car, s, MAGNET['wheels'], 'Black', 0.04, 0.085)
    d.skirts(car, s, 0.42, -0.42, 0.34)


MAGNET = dict(
    body=[(1.4, 0.34, 0.66, 0.72), (1.32, 0.3, 0.76, 0.82), (0.9, 0.3, 0.82, 0.84), (0.3, 0.3, 0.84, 0.85),
          (-0.6, 0.3, 0.86, 0.85), (-1.25, 0.3, 0.86, 0.84), (-1.38, 0.34, 0.8, 0.76)],
    power=6.0,
    wheels=[(0.74, 0.82, 0.4, 0.34, 1), (0.74, -0.82, 0.4, 0.34, 0)],
    cabin=dict(zA=0.55, zB=0.2, zC=-1.2, zD=-1.3, belt=0.84, roof=1.4, hwb=0.76, hwr=0.7, bpillar=0.45),
    cockpit=(0.4, -1.05, 0.56, 0.5),
    seams=(0.85, (0.56, -0.25, -0.98), 0.38, 0.78),
    details=magnet_details,
    meta=dict(driver=[0.25, 0.6, -0.15], hw=0.88, hl=1.4, top=1.9, roof=dict(y=1.4, z=-0.5)),
)


# ---------------------------------------------------------------- dozer
def dozer_details(car, s):
    d.lamp(car, s, 0.6, 0.88, 0.28, 0.16, 'Head', 1)
    d.lamp(car, s, 0.82, 0.92, 0.12, 0.3, 'Tail', -1)
    d.grille(car, s, 0.78, 0.8, 0.26, 4)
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
    d.arch_lips(car, s, DOZER['wheels'], 'Black', 0.05, 0.09, 0.02)
    d.skirts(car, s, 0.5, -0.45, 0.5, 'Steel')


DOZER = dict(
    body=[(1.72, 0.45, 0.82, 0.82), (1.64, 0.42, 0.92, 0.94), (1.0, 0.42, 1.04, 0.96), (0.0, 0.42, 1.06, 0.96),
          (-1.0, 0.42, 1.08, 0.96), (-1.62, 0.42, 1.08, 0.95), (-1.72, 0.46, 1.02, 0.88)],
    power=6.0,
    wheels=[(0.86, 1.02, 0.48, 0.4, 1), (0.86, -1.02, 0.48, 0.4, 0)],
    cabin=dict(zA=0.95, zB=0.62, zC=-0.3, zD=-0.42, belt=1.06, roof=1.62, hwb=0.86, hwr=0.78, bpillar=0.5),
    cockpit=(0.8, -0.3, 0.62, 0.7),
    seams=(0.96, (0.97, 0.12, -0.38), 0.5, 1.0),
    bed=(-0.5, -1.62, 0.8, 0.78),
    details=dozer_details,
    meta=dict(driver=[0.27, 0.86, 0.3], hw=1.02, hl=1.76, top=1.66, roof=dict(y=1.62, z=0.16)),
)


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
    d.lamp(car, s, 0.5, 1.28, 0.24, 0.14, 'Head', 1)
    d.lamp(car, s, 0.6, 1.32, 0.12, 0.22, 'Tail', -1)
    d.grille(car, s, 1.2, 0.62, 0.2, 3)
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
            pts = arc_points((x * 0.98, 0.72, wz), 0.8, math.radians(20), math.radians(160), 18)
            car.add(bm_tube(pts, 0.05), 'Black', sharp=70)
            car.add(bm_box(0.34, 0.03, 0.06), 'Black', trs((x * 0.86, 1.48, wz)))
    d.plate(car, s, 1.12, -1)
    d.mirrors(car, s, 1.56, 0.68, 'Black')
    d.handles(car, s, 1.38, (0.2,))
    d.wipers(car, s, 0.7, (-0.45, 0.02))


MONSTER = dict(
    body=[(1.48, 0.98, 1.26, 0.68), (1.4, 0.94, 1.36, 0.73), (0.8, 0.94, 1.44, 0.74), (0.0, 0.94, 1.46, 0.74),
          (-0.8, 0.94, 1.48, 0.74), (-1.4, 0.94, 1.48, 0.73), (-1.48, 0.98, 1.42, 0.69)],
    power=6.0,
    wheels=[(1.05, 1.05, 0.72, 0.6, 1), (1.05, -1.05, 0.72, 0.6, 0)],
    body_wheels=False,
    cabin=dict(zA=0.75, zB=0.38, zC=-0.42, zD=-0.53, belt=1.46, roof=1.98, hwb=0.66, hwr=0.6, bpillar=0.5),
    cockpit=(0.62, -0.42, 0.52, 1.2),
    seams=(0.74, (0.62, -0.32), 1.02, 1.4),
    bed=(-0.6, -1.4, 1.26, 0.6),
    details=monster_details,
    meta=dict(driver=[0.25, 1.28, 0.05], hw=1.36, hl=1.62, top=2.02, roof=dict(y=1.98, z=0.0)),
)

CARS = dict(bolt=BOLT, bug=BUG, cube=CUBE, storm=STORM, spring=SPRING, magnet=MAGNET, dozer=DOZER, monster=MONSTER)
