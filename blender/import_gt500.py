# Converts the Sketchfab Ford Mustang Shelby GT500 FBX (maya2sketchfab.fbx) into models/storm.glb.
# Run with the bpy module, then: gltf-pipeline -i storm.glb -o storm_d.glb -d. Prints the door hull for stormDoorEdge.
import bpy,bmesh,json,sys,math
from mathutils import Matrix,Vector
R=float(sys.argv[-1]) if sys.argv[-1].replace('.','').isdigit() else .15
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath='/tmp/must/source/maya2sketchfab.fbx')
S=.945;WX=1.0;CY=-2.304
DROP=['Wheel','Brake','Hub','arm','Tierod','Swaybar','Spring','Shock','Subframe','Halfshaft','Diff','Transmission','Steeringbox','Engine','Supercharger','Radiator','Strutbar','Exhaust.','Fueltank','Pedal','Gauges','Stalk','Screen','Shifter','Mirror.Int','Sunvisor','Rollcage','Badge','Steer','Stut','Wipers','Lowr','Dash','Seat']
MAP={'__':'','carpaint':'Paint','glossblack':'Gloss','leather':'Interior','seat':'Seat','rearlight':'Tail','tinted_glass':'Glass','light':'Head','mirror':'Chrome','orange':'Amber','white_gloss':'White','plate':'Steel','roll':'Dark','lambert1':'Black','tire':'Black','brake':'Steel'}
LOW={'Fender':.6,'Door':.45,'Hood':.4,'Body':.4,'Bumper':.35,'Trunk':.35,'Dash':.05,'Seat':.08,'Seats':.1,'Headlight.':.4,'Taillight.':.4,'Mirror':.35,'Wing':.3}
T=Matrix(((S*WX,0,0,0),(0,0,S,0),(0,-S,0,-CY*S*-1*-1),(0,0,0,1)))
# z_game = -(y - CY)*S = -S*y + S*CY
T=Matrix(((S*WX,0,0,0),(0,0,S,0),(0,-S,0,S*CY),(0,0,0,1)))
dg=bpy.context.evaluated_depsgraph_get()
keep=[];CAP={}
for o in list(bpy.data.objects):
    if o.type!='MESH':continue
    nm=o.name.replace('GT500.','')
    if any(d in nm for d in DROP) and not nm.startswith('ExhaustTip'):continue
    ev=o.evaluated_get(dg);me=bpy.data.meshes.new_from_object(ev)
    me.transform(T@o.matrix_world)
    if (T@o.matrix_world).determinant()<0: me.flip_normals()
    if nm.startswith('Fender'):
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    if nm in ('Hood','Door.L'):CAP[nm]=[(v.co.x,v.co.y,v.co.z) for v in me.vertices]
    n=bpy.data.objects.new('k_'+nm,me);bpy.context.scene.collection.objects.link(n)
    for i,m in enumerate(me.materials):
        nmm=MAP.get(m.name.split('.')[0],'Dark')
        if nmm=='Paint' and nm.startswith('Headlight'):nmm='Chrome'
        if nm=='Wing':nmm='Swing'
        mm=bpy.data.materials.get(nmm) or bpy.data.materials.new(nmm);me.materials[i]=mm
    r=R
    for k,v in LOW.items():
        if nm.startswith(k):r=v
    if len(me.polygons)>400:
        md=n.modifiers.new('d','DECIMATE');md.ratio=r;md.use_collapse_triangulate=True
    keep.append(n)
for o in list(bpy.data.objects):
    if o not in keep:bpy.data.objects.remove(o)
bpy.context.view_layer.update()
for o in keep:
    bpy.context.view_layer.objects.active=o
    for m in o.modifiers:bpy.ops.object.modifier_apply(modifier=m.name)
# join, merge by distance, clean normals
for o in keep:o.select_set(True)
bpy.context.view_layer.objects.active=keep[0];bpy.ops.object.join()
body=bpy.context.view_layer.objects.active;body.name='storm_body'
me=body.data
bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0015);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
for p in me.polygons:p.use_smooth=True
try:
    me.use_auto_smooth=True;me.auto_smooth_angle=math.radians(40)
except Exception:
    bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
xs=[v.co.x for v in me.vertices];ys=[v.co.y for v in me.vertices];zs=[v.co.z for v in me.vertices]
print('BB',min(xs),max(xs),min(ys),max(ys),min(zs),max(zs),'TRIS',len(me.polygons))
root=bpy.data.objects.new('car_storm',None);bpy.context.scene.collection.objects.link(root);body.parent=root
g=lambda x,y,z:(x*S*WX,z*S,-(y-CY)*S)
wr=.345*S;fx=.81*S*WX
H=CAP['Hood'];zs=[p[2] for p in H];z0,z1=min(zs),max(zs)
hwz=lambda zz:max(abs(p[0]) for p in H if abs(p[2]-zz)<.06)
LIDS=[[round(z0+.02,3),round(z1-.01,3),round(hwz(z0+.03),3),round(hwz(z1-.03),3)]]
D=CAP['Door.L'];mx=max(p[0] for p in D);P=sorted(set((round(p[2],3),round(p[1],3)) for p in D if p[0]>mx-.09))
def hull(pts):
    pts=sorted(pts)
    def cr(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[];up=[]
    for p in pts:
        while len(lo)>=2 and cr(lo[-2],lo[-1],p)<=0:lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up)>=2 and cr(up[-2],up[-1],p)<=0:up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
Hh=hull(P)
# simplify: drop points closer than .05 to previous
S2=[Hh[0]]
for p in Hh[1:]:
    if ((p[0]-S2[-1][0])**2+(p[1]-S2[-1][1])**2)**.5>.06:S2.append(p)
open('/tmp/must/door.json','w').write(json.dumps({'edge':S2,'mx':mx,'lids':LIDS}))
print('DOOR',len(S2),S2,'MX',mx,'LIDS',LIDS)
hood=[o for o in keep if o.name=='k_Hood'] if False else None
meta={"wheels":[[0.764,1.329,0.342,0.296,1],[0.764,-1.238,0.342,0.303,0]],"hw":0.93,"hl":2.288,"top":1.29,"driver":[0.305,0.505,-0.269],"sill":0.88,"prototype":"Shelby GT500 2020 S550 (Sketchfab)","cabin":[0.74,0.88,-1.47,0.642],"roof":{"y":1.29,"z":-0.296},"lids":LIDS}
root['paty']=json.dumps(meta);print('META',root['paty'])
for i,(k,p) in enumerate([('head',(.72,-4.36,.68)),('head',(-.72,-4.36,.68)),('tail',(.62,.06,.83)),('tail',(-.62,.06,.83))]):
    e=bpy.data.objects.new(f'glow_{k}_{i}',None);e.location=g(*p);e.parent=root;bpy.context.scene.collection.objects.link(e)
for ob in bpy.context.scene.objects:ob.select_set(False)
root.select_set(True)
for ch in root.children:ch.select_set(True)
bpy.ops.export_scene.gltf(filepath='/tmp/must/out/storm.glb',use_selection=True,export_yup=False,export_extras=True,export_apply=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',
  export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=7,export_draco_position_quantization=14,export_draco_normal_quantization=10)
