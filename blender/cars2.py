"""Second batch of Paty Cars models (0.9.21): four archetypes drawn from real car types,
stylised for the game: a rally hot hatch, a mid-engine wedge supercar, a retro camper van
and a highboy hot rod. Same spec format as cars.py.
"""
import math

import bmesh

import details as d
import supercar
from carkit import arc_points, bm_box, bm_cyl, bm_sphere, bm_tube, frame, trs


def _fog_row(car, y, z, xs, r=0.07, mat='Head'):
    for x in xs:
        m = trs((x, y, z))
        car.add(bm_cyl(r + 0.018, r + 0.018, 0.07, 18), 'Gloss', m)
        car.add(bm_cyl(r, r, 0.08, 18), mat, m)
        car.add(bm_box(r * 1.6, 0.012, 0.09), 'Gloss', m)  # protective cross tape
        car.glow('head', (x, y, z + 0.08))


def _mudflaps(car, xs, z, y=0.3):
    for x in xs:
        car.add(bm_box(0.24, 0.26, 0.02, 0.01), 'Black', trs((x, y, z)))
        car.add(bm_box(0.18, 0.04, 0.025), 'Red', trs((x, y + 0.06, z)))


# ---------------------------------------------------------------- hatch: rally hot hatch
def hatch_details(car, s):
    d.lamp(car, s, 0.49, 0.56, 0.27, 0.105, 'Head', 1)
    d.led_line(car, s, 0.53, 0.62, 1)
    d.lamp(car, s, 0.59, 0.72, 0.19, 0.145, 'Tail', -1)
    d.led_line(car, s, 0.66, 0.6, -1, 'Tail')
    d.grille(car, s, 0.48, 0.62, 0.12, 2)
    d.bumper(car, s, 0.36, 1.6, 0.16, 0.16, 1)
    d.bumper(car, s, 0.38, 1.6, 0.16, 0.16, -1)
    nose = s.front(0, 0.36)
    fz = (nose[0].z if nose else 1.22) + 0.1
    _fog_row(car, 0.56, fz + 0.04, (-0.42, -0.16, 0.16, 0.42), 0.075)
    car.add(bm_box(1.16, 0.035, 0.06, 0.015), 'Gloss', trs((0, 0.56, fz - 0.01)))
    d.plate(car, s, 0.5, -1)
    d.exhausts(car, s, (0.42,), 0.3, 0.075, 0.26)
    # big roof wing over the hatch glass with end plates
    top = s.top(0, -0.95)
    y = top[0].y if top else 1.32
    car.add(bm_box(1.3, 0.04, 0.3, 0.015), 'Gloss', trs((0, y + 0.05, -1.08), (-0.12, 0, 0)))
    for sx in (-1, 1):
        car.add(bm_box(0.025, 0.14, 0.34, 0.01), 'Gloss', trs((sx * 0.65, y + 0.05, -1.08)))
    d.scoop(car, s, -0.45, 0.4, 0.4, 0.05)  # roof scoop
    d.vents(car, s, 0.3, 0.78, 0.16, 0.26, 3)
    d.mirrors(car, s, 0.86, 0.4, 'Gloss')
    d.handles(car, s, 0.72, (0.05,))
    d.wipers(car, s, 0.4, (-0.44, 0.02))
    d.arch_lips(car, s, HATCH['wheels'], 'Gloss', 0.05, 0.05)
    d.skirts(car, s, 0.38, -0.36, 0.3, 'Gloss')
    _mudflaps(car, (-0.72, 0.72), -1.06)
    for x in (0.14, -0.14):                                  # rally stripes over bonnet, roof and hatch
        d.stripe(car, s, x - 0.06, x + 0.06, 1.2, -1.2, 'Red')
    d.antenna(car, s, 0.3, -0.7, 0.3)


HATCH = dict(
    body=[(1.22, 0.30, 0.56, 0.66), (1.14, 0.27, 0.64, 0.78), (0.8, 0.27, 0.72, 0.82), (0.3, 0.27, 0.76, 0.84),
          (-0.4, 0.27, 0.78, 0.84), (-1.0, 0.27, 0.8, 0.83), (-1.14, 0.28, 0.79, 0.8), (-1.22, 0.32, 0.74, 0.72)],
    chamfer=0.3,
    wheels=[(0.72, 0.76, 0.36, 0.32, 1), (0.72, -0.74, 0.36, 0.32, 0)],
    cabin=dict(zA=.42, zB=-.03, zC=-.76, zD=-1.13, crown=.055, belt=0.8, roof=1.32, hwb=0.74, hwr=0.6, bpillar=0.48, roof_mat='Gloss'),
    cockpit=(0.25, -0.9, 0.52, 0.5),
    seams=(0.84, (0.36, -0.34), 0.34, 0.72),
    details=hatch_details,
    meta=dict(driver=[0.24, 0.58, -0.22], hw=0.86, hl=1.24, top=1.42, roof=dict(y=1.32, z=-0.5)),
)


# ---------------------------------------------------------------- gt: mid-engine wedge supercar
def gt_details(car, s):
    # slim headlamps set into the pointed nose, joined by an LED blade; full-width tail light bar
    d.lamp(car, s, 0.48, 0.33, 0.26, 0.04, 'Head', 1)
    d.led_line(car, s, 0.29, 0.62, 1)
    d.led_line(car, s, 0.5, 0.82, -1, 'Tail', 0.026)
    d.bumper(car, s, 0.23, 1.5, 0.04, 0.2, 1)                   # front splitter
    car.add(bm_box(1.3, 0.05, 0.3), 'Gloss', trs((0, 0.25, -1.4)))   # diffuser with fins
    for k in range(-3, 4):
        car.add(bm_box(0.02, 0.12, 0.28), 'Gloss', trs((k * 0.17, 0.3, -1.4)))
    d.plate(car, s, 0.44, -1)
    for x in (0.36, -0.36):                                     # twin exhausts through the diffuser
        car.add(bm_cyl(0.065, 0.065, 0.2, 18), 'Chrome', trs((x, 0.32, -1.5)))
        car.add(bm_cyl(0.045, 0.045, 0.22, 14), 'Black', trs((x, 0.32, -1.505)))
    # flush side intakes in front of the rear wheels
    for side in (-1, 1):
        hit = s.side(0.44, -0.28, side)
        if hit:
            m = frame(hit[0] - hit[1] * 0.01, hit[1])
            car.add(bm_box(0.36, 0.14, 0.03, 0.03), 'Trim', m)
            for k in range(3):
                car.add(bm_box(0.32, 0.01, 0.034), 'Paint', m @ trs((0, -0.045 + k * 0.045, 0)))
    # bonnet: two NACA ducts; tail: integrated ducktail lip
    d.vents(car, s, .23, 1.04, .18, .34, 3)
    d.vents(car, s, .26, -1.32, .23, .28, 5)
    top = s.top(0, -1.42)
    y0 = top[0].y if top else 0.62
    car.add(bm_box(1.5, 0.035, 0.16, 0.012), 'Paint', trs((0, y0 + 0.03, -1.44), (-0.32, 0, 0)))
    d.mirrors(car, s, 0.62, 0.3, 'Gloss')
    for side in (-1, 1):                                       # gloss-black sill band makes the body look thinner
        hit = s.side(0.3, 0, side)
        if hit:
            car.add(bm_box(0.05, 0.12, 0.96, 0.02), 'Gloss', trs((hit[0].x + side * 0.005, 0.29, 0.0)))


GT = dict(
    shell=supercar.wedge_shell,
    wells=supercar.wells,
    body=None,
    wheels=[(0.78, 0.92, 0.34, 0.32, 1), (0.8, -0.92, 0.36, 0.36, 0)],
    cabin=dict(zA=.71, zB=.04, zC=-.38, zD=-1.18, crown=.042, belt=0.57, roof=0.92, hwb=0.58, hwr=0.42, bpillar=None, roof_mat='Gloss'),
    cockpit=(0.55, -0.55, 0.5, 0.3),
    seams=(0.86, (0.42, -0.24), 0.33, 0.5),
    details=gt_details,
    meta=dict(driver=[0.2, 0.3, -0.02], hw=0.92, hl=1.5, top=0.94, roof=dict(y=0.92, z=-0.1)),
)


# ---------------------------------------------------------------- van: retro camper
def _surfboard(car, y, z):
    bm = bmesh.new()
    pts = [(0, 0.95), (0.16, 0.75), (0.22, 0.3), (0.2, -0.5), (0.12, -0.85), (0, -0.92)]
    ring = pts + [(-x, zz) for x, zz in reversed(pts[1:-1])]
    face = bm.faces.new([bm.verts.new((x, 0, zz)) for x, zz in ring])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, vec=(0, 0.05, 0), verts=[v for v in ext['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    car.add(bm, 'Yellow', trs((0, y, z), (0, 0, 0.0)), sharp=60)
    car.add(bm_box(0.05, 0.055, 1.6), 'Red', trs((0, y + 0.028, z)))


def van_details(car, s):
    d.lamp(car, s, 0.6, 0.62, 0.17, 0.17, 'Head', 1, 'round')
    d.lamp(car, s, 0.74, 0.72, 0.1, 0.26, 'Tail', -1)
    d.led_line(car, s, 0.5, 0.7, 1, 'Amber', 0.016)
    # Split windscreen and side window dividers
    d.tube_frame(car, [((0,1.12,1.42),(0,1.69,1.305))], .025, 'White')
    for z in (-.88,-.25,.41):
        d.tube_frame(car, d.mirror_x([((.858,1.125,z),(.803,1.67,z))]), .022, 'White')
    # V-shaped two-tone front panel and a big badge
    hit = s.front(0, 0.86)
    if hit:
        m = frame(hit[0] + hit[1] * 0.004, hit[1])
        for sx in (-1, 1):
            car.add(bm_box(0.72, 0.1, 0.012), 'White', m @ trs((sx * 0.33, 0.06, 0), (0, 0, -sx * 0.35)))
        car.add(bm_cyl(0.13, 0.13, 0.03, 24), 'Chrome', m @ trs((0, -0.08, 0.01)))
        car.add(bm_cyl(0.1, 0.1, 0.035, 24), 'White', m @ trs((0, -0.08, 0.012)))
    d.bumper(car, s, 0.36, 1.7, 0.1, 0.12, 1, 'Chrome')
    d.bumper(car, s, 0.38, 1.7, 0.1, 0.12, -1, 'Chrome')
    d.plate(car, s, 0.48, 1)
    d.plate(car, s, 0.56, -1)
    # roof rack with a surfboard
    for z in (-0.9, 0.5):
        car.add(bm_box(1.5, 0.04, 0.06), 'Steel', trs((0, 1.84, z)))
        for sx in (-1, 1):
            car.add(bm_box(0.05, 0.1, 0.05), 'Black', trs((sx * 0.72, 1.78, z)))
    for sx in (-1, 1):
        car.add(bm_tube([(sx * 0.74, 1.87, 0.7), (sx * 0.74, 1.87, -1.1)], 0.02), 'Steel')
    _surfboard(car, 1.88, -0.2)
    # spare wheel cover on the back door
    hit = s.back(0, 0.95)
    if hit:
        m = trs((0, 0.95, hit[0].z - 0.06))
        car.add(bm_cyl(0.27, 0.27, 0.12, 28), 'White', m)
        car.add(bm_cyl(0.2, 0.2, 0.14, 28), 'Paint', m)
    d.mirrors(car, s, 1.2, 1.1, 'Chrome')
    d.handles(car, s, 1.0, (0.6, -0.4))
    d.wipers(car, s, 1.44, (-0.4, 0.02), 0.4)
    d.arch_lips(car, s, VAN['wheels'], 'Gloss', 0.035)
    d.skirts(car, s, 0.5, -0.5, 0.32, 'Chrome')
    for side in (-1, 1):                                       # sliding-door rail
        hit = s.side(1.08, -0.2, side)
        if hit:
            car.add(bm_box(0.012, 0.03, 1.1), 'Chrome', trs((hit[0].x + side * 0.012, 1.08, -0.2)))


VAN = dict(
    body=[(1.5, 0.32, 1.02, 0.78), (1.44, 0.3, 1.12, 0.86), (1.2, 0.3, 1.15, 0.88), (0.0, 0.3, 1.17, 0.88),
          (-1.3, 0.3, 1.17, 0.88), (-1.44, 0.3, 1.13, 0.86), (-1.5, 0.34, 1.06, 0.8)],
    chamfer=0.25,
    wheels=[(0.76, 0.95, 0.38, 0.32, 1), (0.76, -0.9, 0.38, 0.32, 0)],
    cabin=dict(zA=1.42, zB=1.29, zC=-1.32, zD=-1.44, crown=.048, belt=1.15, roof=1.74, hwb=0.86, hwr=0.8, bpillar=0.86, roof_mat='White'),
    cockpit=(1.3, -1.3, 0.62, 0.66),
    seams=(0.88, (0.95, -0.2, -0.9), 0.36, 1.1),
    details=van_details,
    meta=dict(driver=[0.27, 0.74, 0.86], hw=0.9, hl=1.52, top=1.95, roof=dict(y=1.74, z=-0.2)),
)


# ---------------------------------------------------------------- rod: highboy hot rod
def rod_details(car, s):
    # chrome grille shell standing at the nose
    car.add(bm_box(0.55, 0.72, 0.12, 0.08, 3), 'Chrome', trs((0, 0.78, 1.5)))
    car.add(bm_box(0.45, 0.60, 0.14, 0.04), 'Black', trs((0, 0.78, 1.51)))
    for k in range(11):
        car.add(bm_box(0.012, 0.55, 0.15), 'Chrome', trs((-0.20 + k * 0.04, 0.78, 1.51)))
    # exposed V8 with a supercharger poking through the bonnet
    car.add(bm_box(0.42, 0.18, 0.6, 0.03), 'Red', trs((0, 0.92, 0.8)))
    car.add(bm_box(0.3, 0.2, 0.46, 0.04), 'Chrome', trs((0, 1.08, 0.8)))
    for k in range(5):
        car.add(bm_box(0.32, 0.015, 0.02), 'Steel', trs((0, 1.18, 0.62 + k * 0.09)))
    car.add(bm_box(0.36, 0.12, 0.2, 0.04), 'Gloss', trs((0, 1.22, 0.88)))     # scoop
    car.add(bm_box(0.3, 0.06, 0.012), 'Black', trs((0, 1.22, 0.985)))
    for sx in (-1, 1):                                          # headers sweeping out to side pipes
        for k in range(4):
            z = 0.62 + k * 0.12
            car.add(bm_tube([(sx * 0.4, 0.86, z), (sx * 0.56, 0.8, z + 0.02), (sx * 0.62, 0.56, z - 0.06), (sx * 0.62, 0.46, z - 0.2)], 0.028), 'Chrome', sharp=70)
        car.add(bm_tube([(sx * 0.62, 0.44, 0.4), (sx * 0.62, 0.44, -0.6)], 0.055), 'Chrome', sharp=70)
        car.add(bm_cyl(0.045, 0.045, 0.05, 14), 'Black', trs((sx * 0.62, 0.44, -0.62)))
    # headlamps on stalks and front axle
    for sx in (-1, 1):
        car.add(bm_tube([(sx * 0.3, 0.6, 1.4), (sx * 0.5, 0.82, 1.42)], 0.02), 'Chrome')
        m = trs((sx * 0.5, 0.9, 1.44))
        car.add(bm_sphere(0.12, 18, 10, (1, 1, 0.8)), 'Chrome', m)
        car.add(bm_cyl(0.095, 0.095, 0.08, 20), 'Head', trs((sx * 0.5, 0.9, 1.52)))
        car.glow('head', (sx * 0.5, 0.9, 1.6))
    car.add(bm_tube([(-0.74, 0.32, 1.05), (0, 0.42, 1.05), (0.74, 0.32, 1.05)], 0.035), 'Chrome', sharp=60)
    car.add(bm_tube([(-0.6, 0.46, -0.85), (0.6, 0.46, -0.85)], 0.045), 'Dark')
    # rear: tail lamps on the body sides, tank, no bumper
    for sx in (-1, 1):
        car.add(bm_cyl(0.07, 0.07, 0.06, 16), 'Tail', trs((sx * 0.42, 0.62, -1.47)))
        car.glow('tail', (sx * 0.42, 0.62, -1.52))
    car.add(bm_cyl(0.14, 0.14, 0.8, 18, 'x'), 'Chrome', trs((0, 0.46, -1.3)))
    car.add(bm_box(0.3, 0.1, 0.01), 'Plate', trs((0, 0.72, -1.475), (0, math.pi, 0)))
    car.add(bm_box(0.32, 0.12, 0.02), 'Black', trs((0, 0.72, -1.465)))
    # flame decals along the bonnet sides
    for side in (-1, 1):
        for k, (z, ln) in enumerate(((0.9, 0.55), (0.75, 0.75), (0.6, 0.6))):
            hit = s.side(0.62 + k * 0.06, z, side)
            if hit:
                m = frame(hit[0] + hit[1] * 0.004, hit[1])
                car.add(bm_box(ln, 0.05, 0.008, 0.02), 'Amber' if k == 1 else 'Yellow', m @ trs((side * ln * 0.3, 0, 0)))
    d.mirrors(car, s, 1.0, -0.12, 'Chrome')
    d.wipers(car, s, 0.02, (-0.3, 0.02), 0.32)


ROD = dict(
    body=[(1.46, 0.46, 0.76, 0.32), (1.38, 0.42, 0.84, 0.36), (0.9, 0.4, 0.86, 0.4), (0.3, 0.38, 0.9, 0.46),
          (0.0, 0.4, 0.94, 0.56), (-1.0, 0.4, 0.96, 0.56), (-1.25, 0.42, 0.93, 0.54), (-1.34, 0.46, 0.86, 0.5)],
    chamfer=0.18,
    wheels=[(0.74, 1.05, 0.32, 0.24, 1), (0.8, -0.85, 0.46, 0.46, 0)],
    body_wheels=False,
    cabin=dict(zA=.04, zB=-.09, zC=-.96, zD=-1.07, crown=.031, belt=0.96, roof=1.32, hwb=0.6, hwr=0.56, bpillar=None, roof_mat='Gloss'),
    cockpit=(0.0, -1.0, 0.5, 0.52),
    seams=None,
    details=rod_details,
    meta=dict(driver=[0.2, 0.62, -0.55], hw=0.98, hl=1.55, top=1.4, roof=dict(y=1.32, z=-0.55)),
)

CARS2 = dict(hatch=HATCH, gt=GT, van=VAN, rod=ROD)
