"""Original, badge-free road cars for Paty Cars. Blender axes: X across, Y up, Z forward.
Dimensions are in game units. All stations are drawn at final scale, rear to front.
The body is a ring loft. Each wheel opening is part of the rings, never a boolean.
"""
import json
from math import sin, cos, pi, sqrt, exp
from dataclasses import dataclass

import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from carkit import Surface, MATERIALS, Car, bm_box, bm_cyl, bm_tube, bm_sphere, trs, obj_from_bm, smooth



@dataclass
class Profile:
    name: str
    length: float  # half length
    width: float   # half width, excluding mirrors
    base: float
    belt: float
    height: float
    axle: tuple    # front z, rear z, radius, tyre section
    # Rear sill, rear header, front header, front sill, base & roof half widths
    glass: tuple
    # Width factor, centre height and fender crest at each end
    tail: tuple
    nose: tuple
    # Position and width of centre post, rear and front door shut lines
    doors: tuple
    flare: float = .03
    bend: float = .10
    crown: float = .04
    wheels_out: float = 0


CARS = {
    'bolt': Profile('911 Carrera (992)',2.102,.875,.126,.803,1.224,
        (1.165,-1.108,.322,.241),(-1.613,-.72,.123,.862,.709,.543),
        (.93,.724,.709),(.894,.483,.485),(-.516,.062,-.523,.684),.068,.183,.043),
    'storm': Profile('Mustang Fastback 1967',2.165,.855,.198,.867,1.245,
        (1.275,-1.205,.306,.214),(-1.786,-.795,-.181,.475,.741,.586),
        (.957,.852,.89),(.95,.801,.84),(-.727,.122,-.825,.414),.038,.077,.053),
    'gt': Profile('Ferrari F40',2.075,.928,.117,.764,1.083,
        (1.139,-1.158,.303,.266),(-1.67,-.59,.13,1.105,.697,.535),
        (.954,.775,.82),(.85,.433,.458),(-.48,.10,-.635,.707),.065,.16,.038),
    'cube': Profile('Golf II GTI',1.913,.809,.173,.914,1.347,
        (1.17,-1.16,.283,.194),(-1.831,-1.355,.23,.836,.728,.625),
        (.946,.932,.918),(.951,.785,.809),(-.397,.084,-.456,.742),.021,.067,.033),
    'spring': Profile('Mini Cooper Mk I',1.571,.74,.148,.891,1.345,
        (1.087,-.999,.254,.185),(-1.389,-1.057,.466,.791,.686,.599),
        (.91,.814,.82),(.91,.753,.822),(-.302,.069,-.332,.712),.019,.138,.042),
    'hatch': Profile('Delta HF Integrale',1.97,.866,.167,.927,1.363,
        (1.162,-1.181,.311,.235),(-1.855,-1.491,.197,.855,.73,.626),
        (.921,.889,.904),(.919,.762,.794),(-.147,.078,-1.082,.785),.078,.067,.028,.022),
    'magnet': Profile('Wrangler TJ',1.858,.856,.302,1.031,1.688,
        (1.105,-1.174,.374,.268),(-1.72,-1.644,.38,.691,.744,.712),
        (.917,1.016,1.033),(.916,.967,.988),(-.632,.089,-.72,.623),.091,.055,.018,.058),
    'dozer': Profile('F-150 Raptor',2.352,.966,.277,1.124,1.699,
        (1.46,-1.356,.391,.288),(-.845,-.755,.554,1.125,.854,.739),
        (.936,1.094,1.104),(.924,1.006,1.062),(-.061,.089,-.804,1.015),.064,.108,.038),
    'monster': Profile('F-250 lifted',2.201,.903,.865,1.517,2.046,
        (1.338,-1.285,.649,.54),(-.491,-.403,.399,.891,.813,.749),
        (.957,1.46,1.498),(.964,1.416,1.472),(-.35,.067,-.447,.849),.052,.07,.029,.322),
    'van': Profile('T1 Samba',2.064,.83,.234,1.075,1.864,
        (1.32,-.991,.298,.205),(-1.984,-1.803,1.704,1.993,.778,.693),
        (.919,1.072,1.081),(.902,1.074,1.079),(.832,.082,-.952,1.862),.014,.143,.083),
    'rod': Profile('1932 Ford Coupe',2.033,.699,.262,1.008,1.538,
        (1.348,-1.237,.349,.195),(-1.125,-.966,.112,.341,.647,.565),
        (.728,.721,.759),(.515,.946,.975),(-.731,.097,-.851,.233),.021,.096,.058,.176),
    'bug': Profile('Meyers Manx',1.61,.812,.334,.836,1.406,
        (.994,-.961,.342,.26),(-1.27,-.621,.157,.504,.683,.617),
        (.814,.779,.835),(.796,.599,.673),(-.83,.08,-.864,.392),.092,.165,.044,.052),
}


def lin(a,b,t):
    return a+(b-a)*t


def clamp(t):
    return max(0.,min(1.,t))


def ease(t):
    t=clamp(t)
    return t*t*(3-2*t)


def span(a,b,n):
    return [lin(a,b,i/n) for i in range(n+1)]


class Coach:
    def __init__(self, cid, p):
        self.id,self.p=cid,p
        self.car=Car(cid)
        self.L,self.W,self.B,self.Y,self.H=p.length,p.width,p.base,p.belt,p.height
        self.F,self.R,self.r,self.tw=p.axle
        self.D,self.C,self.A,self.S,self.xb,self.xt=p.glass
        self.axles=(self.F,self.R)
        self.track=self.W-self.tw/2-.022+p.wheels_out
        self.wheels=[[self.track,z,self.r,self.tw,int(z>0)] for z in self.axles]
        self.truck=cid in ('dozer','monster')
        self.boxy=cid in ('cube','hatch','magnet','monster','van','dozer')
        self.well=self.r+(.053 if self.boxy else .039)
        self.end_radius=(2.18 if cid=='bolt' else 1.65)*p.bend
        self.recess=None
        if self.truck:self.recess=(-self.L+.098,self.D-.065,self.Y-.238)
        if cid=='bug':self.recess=(-.693,.363,.586)
        # Keep the cockpit rim inside the glazing. The centre of the shell
        # drops to a footwell instead of continuing through the seats.
        self.tub=(self.D+.10,self.S-.071) if cid!='bug' else None
        self.sides=(-1,1)

    def box(self,m,pos,size,b=.0,rot=(0,0,0)):
        self.car.add(bm_box(*size,b),m,trs(pos,rot))

    def tube(self,m,pts,r=.008,loop=False):
        self.car.add(bm_tube(pts,r,closed=loop,res=6),m,sharp=65)

    def disc(self,m,pos,r,depth=.022,rot=(0,0,0),n=24):
        self.car.add(bm_cyl(r,r,depth,n),m,trs(pos,rot))

    def grid(self,name,rows,mat,sharp=46,closed=False):
        # Shared vertices along every row, including the mirrored centreline.
        bm=bmesh.new()
        mats=[]
        vs=[[bm.verts.new(p) for p in row] for row in rows]
        def face(points,material):
            if material not in mats:
                mats.append(material)
            f=bm.faces.new(points)
            f.material_index=mats.index(material)
        for i,(a,b) in enumerate(zip(vs,vs[1:])):
            for j in range(len(a) if closed else len(a)-1):
                k=(j+1)%len(a)
                face((a[j],a[k],b[k],b[j]),mat(i,j) if callable(mat) else mat)
        if closed:
            # Match the eight columns of the bonnet and floor. Continue the
            # same curvature around the end instead of putting a fan across it.
            assert len(vs[0])==28
            for end,row in ((-1,vs[0]),(1,vs[-1])):
                prev=[row[j] for j in range(-4,5)]
                width=self.shape(end*self.L)[0]
                ceiling=[v.co.y for v in prev]
                for j in range(5,11):
                    x,y,_=row[j].co
                    nxt=[row[-j]]
                    for u in (() if j==10 else (-.90,-.72,-.44,0,.44,.72,.90)):
                        z=end*(self.L-self.p.bend*(x*u/width)**4)
                        # Keep the cap below the local hood, including the valleys
                        # between raised wings. Blend back to the sill at the bottom.
                        t=clamp((y-self.B)/(ceiling[0]-self.B))
                        h=y+t*(ceiling[len(nxt)]-ceiling[0])
                        nxt.append(bm.verts.new((x*u,h,z)))
                    nxt.append(row[j])
                    if j==10:
                        nxt=[row[k] for k in range(18,9,-1)]
                    for k in range(8):
                        face((prev[k],prev[k+1],nxt[k+1],nxt[k]),'Paint')
                    prev=nxt
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
            assert all(e.is_manifold for e in bm.edges),name
            if bm.calc_volume(signed=True)<0:
                bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
        else:
            bm.normal_update()
            if isinstance(sharp,tuple):
                sharp,normal=sharp
                if sum(f.normal.dot(Vector(normal)) for f in bm.faces)<0:
                    bmesh.ops.reverse_faces(bm,faces=bm.faces[:])
        assert all(f.calc_area()>1e-10 for f in bm.faces),name
        assert all(len(f.verts)==4 for f in bm.faces),name
        # Fail at authoring time if two non-neighbouring faces cross.
        bm.faces.ensure_lookup_table()
        tree=BVHTree.FromBMesh(bm)
        for a,b in tree.overlap(tree):
            if a<b and set(bm.faces[a].verts).isdisjoint(bm.faces[b].verts):
                raise ValueError(f'{self.id} {name} has crossed faces {a}, {b}')
        ob=obj_from_bm(name,bm,mats)
        smooth(ob.data,sharp)
        self.car.shells.append(ob)
        return ob

    def shape(self,z):
        p=self.p
        front=z>=0
        end,anchor=(p.nose,self.S) if front else (p.tail,self.D)
        t=clamp((abs(z)-abs(anchor))/(self.L-abs(anchor)))
        t=t*(.36+.64*t)
        arch=max(exp(-((z-a)/(self.well*1.12))**2) for a in self.axles)
        w=self.W-p.flare*(1-arch)
        w=lin(w,self.W*end[0],ease((abs(z)-self.L+.43)/.43))
        y=lin(self.Y,end[1],t)
        crest=lin(self.Y-.016,end[2],t)+arch*(.017 if self.boxy else .049)
        if self.id=='rod':
            w=lin(.679,.357,ease((z-.147)/1.663)**.63) if z>=0 else lin(.679,.496,ease((-z-.831)/1.202))
            crest=y-.024
            if z<-.842:
                y+=.043*sin(pi*t)
                crest=y-.034
        if self.id=='magnet' and z>.72:
            w-=.083*sin(pi*clamp((z-.72)/(self.L-.72)))
        if self.id in ('bolt','gt','bug'):
            crest+=arch*(.069 if z>0 else .03)
            if z>0:y-=.042*sin(pi*t)
        if self.id=='van':
            y=self.Y
            crest=self.Y-.006
        if self.id=='bolt':
            # The 992 has full rear haunches and a low valley between the lamps.
            w=.771+.105*exp(-((z+1.178)/.685)**2)+.066*exp(-((z-1.19)/.638)**2)
            w=lin(w,p.width*end[0],ease((abs(z)-1.684)/.418))
            if front:
                t=clamp((z-.573)/1.529)
                y=self.Y-.32*t**1.41
                crest=.789+.084*exp(-((z-1.178)/.498)**2)-.299*ease((z-1.403)/.699)
            else:
                y=self.Y-.079*ease((-z-1.63)/.472)
                crest=y-.018+.098*exp(-((z+1.141)/.53)**2)
        if self.id=='spring':
            crest=lin(.872,end[2],t)+.017*arch
            if z>.76:y=.891-.138*((z-.76)/.811)**1.56
        return w,y,crest

    def opening(self,z):
        if self.id=='rod':return self.B
        dz=min(abs(z-a) for a in self.axles)
        if dz>self.well+1e-6:return self.B
        return max(self.B,self.r+sqrt(max(0,self.well**2-dz*dz)))

    def stations(self):
        points=span(-self.L,self.L,32)+[self.D,self.S]
        if self.id!='rod':
            for a in self.axles:
                rr=self.well
                points=[z for z in points if abs(z-a)>rr+.046]
                points.extend(a+rr*cos(pi*i/20) for i in range(21))
                points.extend([a-rr-.032,a+rr+.032])
        if self.tub:
            a,b=self.tub
            points=[z for z in points if min(abs(z-a),abs(z-b))>.006]
            points.extend([a,a+.034,b-.034,b])
        if self.recess:
            a,b,_=self.recess
            points=[z for z in points if abs(z-a)>.037 and abs(z-b)>.037]
            points.extend([a,a+.031,b-.031,b])
        ordered=sorted(set(round(z,7) for z in points))
        return [v for i,v in enumerate(ordered) if i==0 or v-ordered[i-1]>.002]

    def section(self,z):
        w,y,c=self.shape(z)
        low=self.opening(z)
        c=max(c,low+.058)
        # Work down from the hood centre, past the fender ridge to the sill.
        bow=self.p.bend*clamp((abs(z)-self.L+self.end_radius)/self.end_radius)**1.35
        def pt(x,h):
            inset=0
            if self.id=='bolt':
                # Roll the lower corners in toward the underbody.
                inset=clamp((abs(z)-1.51)/.563)*.112*clamp((.346-h)/.19)**2
            return (x,h,z-(1 if z>0 else -1)*(bow*(x/w)**4+inset))
        l=clamp((low-self.B)/.14)
        a=lin(.924,.974,l)
        y=max(y,low+.049)
        floor=y
        if self.recess:
            rear,front,bed=self.recess
            if rear+.009<z<front-.009:floor=max(bed,low+.037)
        inside=self.tub and self.tub[0]+.012<z<self.tub[1]-.012
        if inside:
            floor=max(self.B+.096,low+.049)
        # Keep a continuous shoulder above the hollow interior.
        crown=lin(y,c,.26) if inside or floor>=y else floor
        if self.id in ('bolt','spring') and not inside:
            crown=lin(y,c,.336 if self.id=='bolt' else .655)
        body=clamp((c-.037-low)/.377)
        contour=body*ease(min(z-self.R,self.F-z)/.51)
        belt=.025*contour
        return [pt(0,floor),pt((.621 if inside else .43)*w,floor-.001),pt(.69*w,crown),
                pt(.82*w,lin(y,c,.96 if self.id=='bolt' else .80)),pt(.899*w,c),pt(.962*w,c-.019),
                pt(.994*w,c-.037),pt(w+belt*.36,lin(low,c-.037,.84)),
                pt(.996*w-belt*.65,lin(low,c-.037,.66)),pt(.987*w-belt*.37,lin(low,c-.037,.31)),
                pt(w*a,low+.008),pt(w*(a-.047),low),pt(.72*w,low),pt(.43*w,low),pt(0,low)]

    def shell(self):
        zz=self.stations()
        rows=[]
        for z in zz:
            half=self.section(z)
            rows.append(half+[(-x,y,t) for x,y,t in half[-2:0:-1]])
        def material(i,j):
            if 11<=j<17:return 'Dark'
            if self.tub and min(j,27-j)<=1:
                if self.tub[0]<(zz[i]+zz[i+1])/2<self.tub[1]:return 'Interior'
            if self.recess and min(j,27-j)<=2:
                a,b,_=self.recess
                if a<.5*(zz[i]+zz[i+1])<b:return 'Dark'
            return 'Paint'
        self.grid('Body',rows,material,38,True)
        if self.id=='rod':return
        for hub in self.axles:
            # The lip shares the wheel opening's angular sampling.
            for side in self.sides:
                rows=[]
                r=self.well
                for z in [hub-r-.032]+[hub-r*cos(pi*i/20) for i in range(21)]+[hub+r+.032]:
                    x,y,station=self.section(z)[10]
                    sin_a=clamp((y-.008-self.r)/r)
                    dz=max(-1,min(1,(z-hub)/r))
                    h=.055 if self.boxy else .035
                    rows.append([(side*(x-.027),y-.006,station),(side*(x+.021),y-.003,station),
                                 (side*(x+.029),y+.009+sin_a*h*.42,station+dz*h*.42),
                                 (side*(x+.015),y+.009+sin_a*h,station+dz*h),
                                 (side*(x-.036),y+.008+sin_a*h*1.12,station+dz*h*1.12)])
                trim=self.id in ('cube','magnet','dozer','spring','monster')
                self.grid('Wheel lip',rows,'Trim' if trim else 'Paint',(44,(side,0,0)))

    def panel(self,end,x,y,w,h,mat,offset=.025,skew=0,steps=10):
        # Conform light lenses, valances and grilles to the rounded nose.
        W=self.shape(end*self.L)[0]
        def p(u,v):
            xx=x+w*u*.5+v*skew
            return xx,y+h*v*.5,end*(self.L+offset-self.p.bend*(xx/W)**4)
        self.grid('Fascia',[[p(u,v) for u in span(-1,1,steps)] for v in (-1,1)],mat,(55,(0,0,end)))

    def band(self,end,y,w,h,mat='Trim',depth=.083):
        W=self.shape(end*self.L)[0]
        rows=[]
        for x in span(-w/2,w/2,24):
            z=self.L-self.p.bend*(x/W)**4
            rows.append([(x,y+h*dy,end*(z+depth*dz)) for dy,dz in
                         ((.49,-.54),(.5,.46),(.36,.78),(-.33,.75),(-.5,.51),(-.5,-.51))])
        self.grid('Bumper',rows,mat,(40,(0,0,end)))

    def lamp(self,end,x,y,w,h,round_lamp=False,mat=None,skew=0):
        mat=mat or ('Head' if end>0 else 'Tail')
        W=self.shape(end*self.L)[0]
        for s in self.sides:
            z=end*(self.L-self.p.bend*(x/W)**4)
            if round_lamp:
                turn=(0,s*end*min(.42,4*self.p.bend*x**3/W**4),0)
                for m,r,b in [('Trim',w/2+.018,.025),('Chrome',w/2+.004,.043),(mat,w/2-.009,.056)]:
                    self.disc(m,(s*x,y,z+end*b),r,.022,turn)
            else:
                self.panel(end,s*x,y,w+.027,h+.026,'Gloss',.031,s*skew)
                self.panel(end,s*x,y,w,h,mat,.037,s*skew)
            if mat in ('Head','Tail') and w>.125:
                self.car.glow(mat.lower(),(s*x,y,z+end*.092))

    def grille(self,y,w,h,n=4,chrome=False,vertical=False):
        self.panel(1,0,y,w+.032,h+.032,'Chrome' if chrome else 'Trim',.022)
        self.panel(1,0,y,w,h,'Gloss',.029)
        for i in range(n):
            t=(i+1)/(n+1)-.5
            m='Chrome' if chrome else 'Dark'
            if vertical:self.panel(1,t*w,y,.012,h*.93,m,.039,steps=1)
            else:self.panel(1,0,y+t*h,w*.974,.012,m,.039)

    def plate(self,y):
        self.box('Black',(0,y,-self.L-.029),(.441,.134,.065),.009)
        # The texture expects the 0..1 UV square on the back of the car.
        bm=bmesh.new()
        f=bm.faces.new([bm.verts.new((x,y+dy,-self.L-.064)) for x,dy in
                        ((.208,-.055),(-.208,-.055),(-.208,.055),(.208,.055))])
        uv=bm.loops.layers.uv.new()
        for l,t in zip(f.loops,[(0,0),(1,0),(1,1),(0,1)]):l[uv].uv=t
        self.car.add(bm,'Plate')

    def canopy(self):
        # Each station consists of the pillar, window rubbers, side glass
        # and a crowned transverse arc. Panes share vertices with the roof.
        D,C,A,S=self.D,self.C,self.A,self.S
        Y,H=self.Y,self.H
        q=self.p.crown
        posts=[]
        if self.id=='van':
            posts=[(z,.052) for z in (-1.36,-.81,-.26,.29,.84,1.31)]
        else:
            posts=[self.p.doors[:2]]
        if self.id in ('storm','rod'):posts=[]
        back=D+min(.25,(C-D)*.28+.055)
        front=S-min(.122,(S-A)*.15+.032)
        if self.id=='gt': back=-.748
        if self.id=='storm':back=-1.047
        if self.id=='bolt':back=-1.169
        if self.id=='rod':back=-.799
        if self.id=='spring':back=-1.128
        if self.id=='monster':back=-.34
        if self.id=='magnet':back=-1.493
        r0=D+min(.026,(C-D)*.105)
        r1=C-min(.048,(C-D)*.13)
        f0=A+min(.043,(S-A)*.12)
        f1=S-min(.024,(S-A)*.09)
        cuts=[back,front,C,A,r1,f0]
        for z,w in posts:
            cuts.extend([z-w/2,z+w/2])
        cuts+=[r0,f1]
        zs=sorted(set([D,S]+[v for v in cuts if D<v<S]))
        lengths=[max(1,round((b-a)/.117)) for a,b in zip(zs,zs[1:])]
        zz=[z for a,b,n in zip(zs,zs[1:],lengths) for z in span(a,b,n)[:-1]]+[S]
        def dims(z):
            t=clamp(min((z-D)/(C-D),(S-z)/(S-A)))
            # The fastbacks have a continuous arc into the deck.
            r=(clamp((z-C)/(A-C))*2-1)**2
            bend=.26 if self.id in ('storm','bolt') else .09
            if self.id=='bolt':
                t+=.26*t**3*(1-t)
            height=lin(Y-.014,H-q*r,t)+(H-Y)*bend*t*(1-t)
            if self.id=='bolt':
                # Tangent-continuous roof peak and long rear screen.
                peak=-.275
                u=(z-peak)/((peak-D) if z<peak else (S-peak))
                height=H-(H-Y+.014)*abs(u)**(1.92 if z>peak else 1.77)
            if self.id=='spring':
                height=lin(Y-.014,H-q*r,t)+.051*t*(1-t)
            xb=self.xb-.028*(1-t)
            xt=lin(xb-.024,self.xt,t)
            return height,xb,xt
        rows=[]
        for z in zz:
            h,xb,xt=dims(z)
            rise=h-(Y-.055)
            lip=min(.036,rise*.14)
            bottom=min(.079,rise*.34)
            if self.id=='bolt':
                bottom=min(rise*.49,bottom+.079*ease((-z-.388)/.786)*ease((rise-.179)/.121))
            top=h-min(.058,rise*.33)
            def flank(y):
                u=(y-(Y-.055))/rise
                return lin(xb,xt,u)+.018*sin(pi*u)
            def side(y,inset=0):
                return (flank(y)-inset,y,z)
            half=[side(Y-.055),side(Y-.055+bottom-.01),side(Y-.055+bottom,.006),
                  side(top-.009,.006),side(top),side(h-lip*.52,.004)]
            for u in (1,.94,.76,.5,.25,0):
                half.append(((xt-.025)*u,h-lip*(.32*u*u+.68*u**8),z))
            rows.append(half+[(-x,y,t) for x,y,t in half[-2::-1]])
        def finish(i,j):
            z=(zz[i]+zz[i+1])/2
            j=min(j,21-j)
            roof='White' if self.id=='van' else 'Trim' if self.id=='magnet' else 'Paint'
            if j<5:
                if back<z<front:
                    if 1<=j<=3 and any(abs(z-m)<w/2 for m,w in posts):
                        return 'White' if self.id=='van' else 'Gloss'
                    if j==2:return 'Glass'
                    if j in (1,3):return 'Gloss'
                if self.id=='van':return 'White'
                if self.id=='magnet' and z<-.6:return 'Trim'
                return 'Paint'
            if j>5 and (r0<z<r1 or f0<z<f1):
                if self.id=='gt' and z<C:return 'Gloss'
                return 'Glass'
            if self.id=='van':return 'White'
            return roof if C<=z<=A else 'Paint'
        self.grid('Cabin',rows,finish,(42,(0,1,0)))
        for s in self.sides:
            # Fine continuous window surround.
            points=[(s*row[2][0],row[2][1],z) for row,z in zip(rows,zz) if back<=z<=front]
            points+=[(s*row[3][0],row[3][1],z) for row,z in reversed(list(zip(rows,zz))) if back<=z<=front]
            self.tube('Chrome' if self.id in ('rod','storm','spring') else 'Trim',points,.008,True)
        if self.id=='van':
            self.tube('White',[(0,row[11][1]+.01,z) for z,row in zip(zz,rows) if z>A],.025)
        if self.id=='gt':
            for z in span(D+.15,C-.15,7):
                h,_,xt=dims(z)
                self.box('Trim',(0,h+.004,z),(1.54*xt,.018,.052),.005,(-.29,0,0))
        if self.id=='storm':
            for s in self.sides:
                for z in span(-1.338,-1.099,6):
                    h,xb,xt=dims(z)
                    self.tube('Gloss',[(s*lin(xb,xt,t)+s*.021,lin(Y-.055,h,t),z+.036*t)
                                       for t in (.37,.65,.83)],.013)
        if self.truck:
            # Bed rail, cap, ribbed floor and tailgate release.
            z0,z1,bed=self.recess
            z0+=.048
            z1-=.048
            mid=(z0+z1)/2
            for x in span(-.59*self.W,.59*self.W,10):
                self.box('Trim',(x,bed+.006,mid),(.032,.023,z1-z0),.007)
            for s in self.sides:
                rail=[]
                for z in span(z0-.05,z1+.05,15):
                    w,_,crest=self.shape(z)
                    rail.append([(s*.773*w,crest-.053,z),(s*.801*w,crest+.006,z),
                                 (s*.89*w,crest+.007,z),(s*.929*w,crest-.042,z)])
                self.grid('Rail',rail,'Trim',(35,(0,1,0)))
            self.panel(-1,0,self.Y-.128,.247,.057,'Black',.029)

    def door_trim(self):
        post,_,rear,front=self.p.doors
        def rail(z,y,extra=.0):
            sec=self.section(z)
            for a,b in zip(sec[4:10],sec[5:11]):
                if a[1]>=y>=b[1]:
                    return lin(a[0],b[0],(a[1]-y)/max(.0001,a[1]-b[1]))+extra
            return sec[6][0]+extra
        for s in self.sides:
            if self.id!='bug':
                seams=[rear,front]
                if self.id in ('hatch','dozer','van'):seams.insert(1,post)
                if self.id=='van':
                    # Split cargo leaves are only on the passenger side.
                    seams=[-.807,-.259,post,front] if s<0 else [post,front]
                edges=[]
                for z in seams:
                    end=min(self.Y-.043,self.shape(z)[2]-.033)
                    bottom=self.B+.09
                    if end<=bottom:continue
                    pts=[]
                    for y in span(bottom,end,15):
                        # Wrap rear door cut lines around the wheel instead of slicing through it.
                        t=z
                        if self.id!='rod' and z<0 and y<self.r+self.well+.046:
                            t=max(z,self.R+sqrt(max(0,(self.well+.05)**2-max(0,y-self.r)**2)))
                            if self.id in ('hatch','van') and z==seams[0]:
                                t=max(t,z+(.273 if self.id=='hatch' else .193)*(1-ease((y-self.r)/.445)))
                        t+=(.032 if z==rear else -.032)*(1-ease((y-bottom)/.092))
                        t+=(.016 if z==front else -.009)*ease((y-self.Y+.21)/.15)
                        pts.append((s*rail(t,y,.003),y,t))
                    self.tube('Trim',pts,.006)
                    edges.append(pts[0])
                for a,b in zip(edges,edges[1:]):
                    y=self.B+.09
                    self.tube('Trim',[(s*rail(t,y,.002),y,t) for t in span(a[2],b[2],16)],.005)
                for z in seams[:-1]:
                    # The 1932 three-window coupe hinges from the rear.
                    if self.id=='rod':z=front-.146
                    elif self.id=='van' and z<-.6:z=-.357
                    else:z+=.136
                    y=self.Y-(.163 if self.id=='spring' else .104)
                    if self.id=='van':y=self.Y-.166
                    if self.id=='gt':y=self.Y-.071
                    if self.opening(z)+.04>y:continue
                    x=rail(z,y)
                    if self.id in ('gt','bolt'):
                        self.box('Trim',(s*x,y,z),(.014,.042,.098),.006)
                        self.box('Dark',(s*(x+.007),y+.009,z),(.008,.01,.084),.003)
                        continue
                    self.car.add(bm_sphere(1,14,7,(.017,.032,.091)),'Dark',trs((s*(x-.006),y,z)))
                    metal='Chrome' if self.id in ('spring','van','storm','rod') else 'Paint'
                    self.tube(metal,[(s*(x+off),y+.008,z+t) for off,t in
                                    ((.001,-.078),(.025,-.054),(.028,.052),(.001,.079))],.012)
                    self.car.add(bm_cyl(.011,.011,.014,10,'x'),'Steel',trs((s*(x+.009),y-.016,z-.074)))
                if self.id=='rod':
                    for h in (.512,.864):
                        self.car.add(bm_cyl(.014,.014,.078,12,'y'),'Chrome',
                                     trs((s*(rail(rear,h)+.009),h,rear)))
                    continue
                # Rocker panel between the wheel arches.
                z0,z1=self.R+self.well+.044,self.F-self.well-.044
                pts=span(z0,z1,13)
                lines=[]
                for z in pts:
                    x=rail(z,self.B+.078)
                    lines.append([(s*(x+dx),self.B+dy,z) for dx,dy in
                                  ((-.047,.089),(.012,.065),(.027,.018),(-.016,.005))])
                self.grid('Rocker',lines,'Trim' if self.id in ('cube','magnet','dozer','monster') else 'Paint',(44,(s,0,0)))
            z=self.S-({'bolt':.412,'gt':.42,'storm':.246}.get(self.id,.146))
            y=self.Y+.082
            x=self.shape(z)[0]+.051
            self.tube('Trim',[(s*(self.xb-.076),self.Y-.046,z),(s*(x-.025),y,z)],.021)
            if self.id in ('van','spring','rod'):
                self.disc('Chrome',(s*x,y,z),.075,.046)
            elif self.id in ('dozer','monster','magnet'):
                self.box('Trim',(s*x,y+.032,z),(.164,.162,.117),.036)
                self.box('Steel',(s*x,y+.032,z-.058),(.124,.127,.013),.006)
            else:
                self.car.add(bm_sphere(1,14,8,(.103,.054,.072)),'Trim' if self.id in ('cube','hatch') else 'Paint',trs((s*x,y,z)))
                self.box('Steel',(s*x,y,z-.059),(.128,.061,.009),.004)

    def bumper_pair(self,y,width,height,material='Trim'):
        for e in self.sides:
            self.band(e,y,width,height,material)
            for s in self.sides:
                w=self.shape(e*self.L)[0]
                self.box(material,(s*(w-.027),y,e*(self.L-self.p.bend-.041)),
                         (.092,height*.93,self.p.bend+.215),.026)

    def pipes(self,x,y,r=.043):
        for s in self.sides:
            self.disc('Steel',(s*x,y,-self.L+.01),r,.198)
            self.disc('Black',(s*x,y,-self.L-.091),r*.765,.009)

    def stripe(self,y,mat='Trim',size=.013):
        for side in self.sides:
            pts=[]
            for z in self.stations():
                if self.opening(z)>y-.024 or self.shape(z)[2]<y+.03:
                    if len(pts)>1:self.tube(mat,pts,size)
                    pts=[]
                    continue
                section=self.section(z)
                for a,b in zip(section[4:10],section[5:11]):
                    if a[1]>=y>=b[1]:
                        t=(a[1]-y)/max(.0001,a[1]-b[1])
                        pts.append((side*(lin(a[0],b[0],t)+.002),y,lin(a[2],b[2],t)))
                        break
            if len(pts)>1:self.tube(mat,pts,size)

    def shut_lines(self):
        # The runtime cuts at the same four coordinates as the stamped lines.
        # Keep the seal entirely on the fixed wing rather than slicing the tube.
        self.lids={
            'bolt':[(.876,2.041,.442,.375),(-1.623,-1.996,.468,.451)],
            'storm':[(.516,2.118,.592,.51)],
            'gt':[(1.13,2.02,.413,.335)],
            'cube':[(.858,1.883,.591,.514)],
            'spring':[(.821,1.542,.505,.415)],
            'hatch':[(.874,1.943,.551,.527)],
            'magnet':[(.728,1.827,.56,.47)],
            'dozer':[(1.15,2.29,.669,.573)],
            'monster':[(.916,2.145,.642,.528)]
        }.get(self.id,[])
        if not self.lids:return
        surface=Surface(self.car.shells[:1])
        for z0,z1,w0,w1 in self.lids:
            for side in self.sides:
                line=[]
                for t in span(0,1,32):
                    x=side*(lin(w0,w1,t)+.005)
                    z=lin(z0,z1,t)
                    hit=surface.top(x,z)
                    if hit:line.append((x,hit[0].y+.001,z))
                assert len(line)==33,(self.id,len(line))
                self.tube('Trim',line,.004)
        if self.id=='magnet':
            for side in self.sides:
                self.box('Trim',(side*.764,.913,1.56),(.048,.107,.041),.008)
        if self.truck:
            for side in self.sides:
                self.tube('Trim',[(side*(self.shape(self.D-.07)[0]-.009),y,self.D-.07)
                                   for y in (self.Y-.19,self.Y-.021)],.006)

    def bolt(self):
        # Elliptical recessed optics with four daylight elements per lens.
        for s in self.sides:
            rot=(-.777,s*.174,0)
            for m,r,b,depth in [('Paint',.158,-.049,.135),('Gloss',.141,.016,.018),
                                ('Chrome',.128,.024,.012),('Dark',.118,.032,.011)]:
                self.disc(m,(s*(.613+b*.124),.65+b*.702,1.805+b*.7),r,depth,rot,n=36)
            self.disc('Steel',(s*.618,.679,1.835),.057,.022,rot)
            self.disc('Head',(s*.619,.685,1.841),.042,.016,rot)
            for i in (-1,1):
                for j in (-1,1):
                    self.box('Head',(s*(.62+i*.064),.686+j*.044,1.842-j*.044-i*.01),(.046,.021,.017),.006,rot)
            self.car.glow('head',(s*.625,.719,1.88))
        # Layered nose and intake blades.
        self.band(1,.32,1.537,.309,'Paint',.066)
        self.band(1,.172,1.477,.044,'Gloss',.065)
        self.panel(1,0,.29,1.389,.196,'Gloss',.063)
        for h in (.245,.29,.335):
            self.panel(1,0,h,.786,.012,'Steel',.069)
        for s in self.sides:
            self.panel(1,s*.424,.294,.062,.21,'Paint',.074,s*.027)
            self.panel(1,s*.563,.407,.249,.032,'Head',.068)
            self.panel(1,s*.566,.29,.221,.012,'Steel',.072)
            self.panel(1,s*.718,.295,.052,.203,'Paint',.072,s*.019)
        # A continuous lens wraps into each quarter below the rear deck.
        self.panel(-1,0,.624,1.544,.073,'Gloss',.024,steps=44)
        self.panel(-1,0,.634,1.537,.023,'Tail',.034,steps=44)
        for s in self.sides:
            self.panel(-1,s*.608,.605,.298,.032,'Red',.038,steps=14)
            self.panel(-1,s*.661,.609,.117,.012,'White',.043)
            self.car.glow('tail',(s*.655,.625,-2.083))
        self.band(-1,.296,1.568,.252,'Trim',.073)
        self.panel(-1,0,.309,.683,.195,'Dark',.062)
        self.plate(.333)
        for s in self.sides:
            self.panel(-1,s*.584,.436,.247,.023,'Tail',.048)
            for m,r,off in [('Steel',.078,.025),('Gloss',.063,.039)]:
                self.disc(m,(s*.562,.272,-self.L-off),r,.061)
        # Vertical slats on the engine lid, split by the third brake light.
        for k in range(-10,11):
            x=k*.041
            self.tube('Red' if k==0 else 'Trim',[(x,self.shape(z)[1]+.009,z)
                        for z in span(-1.931,-1.658,9)],.012)
        for s in self.sides:
            self.box('Trim',(s*.746,.157,.021),(.068,.041,1.412),.015)

    def storm(self):
        self.panel(1,0,.61,1.447,.269,'Gloss')
        self.grille(.605,.901,.231,4,True)
        self.lamp(1,.602,.623,.201,.2,True)
        self.lamp(1,.334,.612,.131,.131,True)
        self.bumper_pair(.415,1.67,.074,'Chrome')
        self.lamp(1,.413,.303,.099,.056,mat='Amber')
        self.panel(-1,0,.647,1.46,.309,'Trim')
        for x in (.384,.498,.612):
            self.lamp(-1,x,.648,.071,.202)
        self.disc('Chrome',(0,.648,-self.L-.058),.084)
        self.plate(.302)
        self.pipes(.49,.216)
        self.stripe(.36,'Chrome',.009)

    def gt(self):
        # Keep the two pods in one hinged assembly, independent of the luggage lid.
        for name in ('Paint','Trim','Chrome','Head'):
            MATERIALS['Popup'+name]=MATERIALS[name]
        # Stow parts designed in the raised position about the rear cover edge.
        def stow(x,y,z):
            c,b=cos(.66),sin(.66)
            return (x,.635+c*(y-.635)-b*(z-1.5975),1.5975+b*(y-.635)+c*(z-1.5975))

        for s in self.sides:
            # Pop-up lamp covers and inset front air ducts.
            for x,z,w,h,m in ((.537,1.708,.271,.245,'Trim'),(.537,1.708,.252,.221,'Paint'),
                              (.283,1.304,.106,.236,'Gloss')):
                rows=[]
                for t in span(z-h/2,z+h/2,6):
                    ring=self.section(t)
                    def surface(u):
                        for a,b in zip(ring,ring[1:]):
                            if a[0]<=u<=b[0]:return lin(a[1],b[1],(u-a[0])/(b[0]-a[0]))
                    rows.append([(s*u,surface(u)+(.012 if m=='Paint' else .008),t)
                                 for u in span(x-w/2,x+w/2,6)])
                self.grid('Cover',rows,'PopupPaint' if m=='Paint' else m,(45,(0,1,0)))
                if m=='Paint':
                    # Close the sides, front and underside along the actual curved lid.
                    low=[[(x,y-.005-(i/6)*.127,z-(i/6)*.094) for x,y,z in row]
                         for i,row in enumerate(rows)]
                    self.grid('Base',low,'PopupTrim',(45,(0,-1,0)))
                    for j,n in [(0,-s),(-1,s)]:
                        self.grid('Cheek',[[a[j],b[j]] for a,b in zip(rows,low)],'PopupTrim',(45,(n,0,0)))
                    self.grid('Face',[rows[-1],low[-1]],'PopupTrim',(45,(0,0,1)))
            for x in (.479,.595):
                for mat,r,z in [('Trim',.055,1.836),('Chrome',.049,1.842),('Head',.041,1.849)]:
                    self.disc('Popup'+mat,stow(s*x,.627,z),r,.015,(.66,0,0),20)
            self.box('Paint',(s*.78,.936,-1.893),(.071,.353,.296),.021)
            self.grid('Intake', [[(s*(self.shape(z)[0]+.004),.463,z),
                                  (s*(self.shape(z)[0]+.002),.463+.204*t,z)]
                                 for t in span(.03,1,7) for z in [-.249-.49*t]],'Gloss',(47,(s,0,0)))
        self.box('Paint',(0,1.104,-1.903),(1.628,.063,.272),.023)
        self.lamp(1,.534,.334,.329,.096)
        self.lamp(1,.689,.334,.044,.082,mat='Amber')
        self.grille(.25,.622,.14,3)
        self.band(1,.145,1.638,.044,'Trim')
        self.panel(-1,0,.323,1.43,.107,'Trim')
        self.panel(-1,0,.57,1.576,.321,'Gloss')
        for x in (.504,.705):self.lamp(-1,x,.581,.16,.16,True)
        self.plate(.517)
        for x in (-.11,0,.11):
            self.disc('Chrome',(x,.251,-self.L),.049,.196)
            self.disc('Dark',(x,.251,-self.L-.102),.039,.014)


    def cube(self):
        self.panel(1,0,.628,1.39,.233,'Gloss')
        for k in range(5):self.panel(1,0,.555+k*.035,1.35,.012,'Dark',.028)
        self.panel(1,0,.74,1.345,.015,'Red',.03)
        for x,r in ((.548,.187),(.327,.143)):
            self.lamp(1,x,.633,r,r,True)
        self.bumper_pair(.387,1.555,.177)
        self.lamp(1,.575,.389,.166,.064,mat='Amber')
        self.lamp(1,.42,.26,.159,.059)
        self.panel(-1,0,.686,1.42,.235,'Trim')
        self.lamp(-1,.494,.648,.355,.107)
        self.lamp(-1,.494,.754,.352,.058,mat='Amber')
        self.plate(.668)
        self.stripe(.558,'Trim',.022)
        self.box('Trim',(0,self.H-.053,self.C-.027),(1.267,.046,.16),.015)

    def spring(self):
        # Rolled gutters and a slim overhanging roof.
        rows=[]
        for z in span(self.C-.048,self.A+.048,25):
            t=abs((2*z-self.A-self.C)/(self.A-self.C+.096))
            w=.633-.056*t**10
            h=self.H+.017-.043*t*t
            rows.append([(u*w,h-.045*u**6,z) for u in span(-1,1,16)])
        self.grid('Roof cap',rows,'Paint',(47,(0,1,0)))
        for row in rows:
            x,y,z=row[0]
            row.insert(0,(x+.01,y-.027,z))
            row.append((-x-.01,y-.027,z))
        self.grid('Roof edge',[[r[0],r[1]] for r in rows],'Paint',(50,(-1,0,0)))
        self.grid('Roof edge',[[r[-1],r[-2]] for r in rows],'Paint',(50,(1,0,0)))
        self.tube('Chrome',[r[0] for r in rows]+[r[-1] for r in reversed(rows)],.009,True)
        # The front grille has a tapered surround and curved chrome slats.
        def edge(v):return .389+.028*v-.026*v**8
        self.grid('Radiator', [[(edge(v)*u,.566+.148*v,self.L+.029-.017*u**4)
                                for u in span(-1,1,12)] for v in span(-1,1,12)],'Gloss',(47,(0,0,1)))
        for v in span(-1,1,10):
            self.tube('Chrome',[(u*edge(v),.566+.148*v,self.L+.037-.017*u**4) for u in span(-1,1,10)],.008)
        for s in self.sides:
            self.tube('Chrome',[(s*edge(v),.566+.148*v,self.L+.025) for v in span(-1,1,14)],.015)
            for y in (.369,.731):
                self.box('Chrome',(s*.716,y,.711),(.059,.046,.069),.008)
            self.box('Chrome',(s*.509,.347,self.L+.075),(.061,.164,.062),.022)
            self.box('Chrome',(s*.49,.347,-self.L-.075),(.061,.164,.062),.022)
        for s in self.sides:
            turn=(0,s*.381,0)
            self.disc('Paint',(s*.524,.687,self.L-.074),.136,.122,turn)
            self.car.add(bm_sphere(1,16,8,(.09,.09,.028)),'White',trs((s*.546,.687,self.L+.006),turn))
        self.lamp(1,.523,.687,.211,.211,True)
        self.lamp(1,.528,.49,.068,.068,True,'Amber')
        self.bumper_pair(.337,1.377,.068,'Chrome')
        self.lamp(-1,.52,.546,.098,.178)
        self.lamp(-1,.52,.668,.098,.051,mat='Amber')
        self.plate(.545)

        self.box('Chrome',(0,.703,-self.L-.032),(.121,.026,.057),.011)
        self.box('Chrome',(0,.764,self.L+.004),(.112,.028,.029),.008)

    def hatch(self):
        # Integrale Evo: squared wheel shoulders and a folded lower sill.
        for s in self.sides:
            for axle in self.axles:
                rows=[]
                for dz in span(-.512,.512,33):
                    z=axle+dz
                    x=self.shape(z)[0]
                    t=ease((.512-abs(dz))/.206)
                    low=max(self.opening(z)+.057,.267)
                    top=.796-.118*(abs(dz)/.512)**5
                    rows.append([(s*(x+dx),h,z) for dx,h in [
                        (-.066,low-.027),(.035*t-.012,low),(.036*t-.011,top-.045),
                        (.022*t-.01,top),(-.055,top+.033)]])
                self.grid('Pressed extension',rows,'Paint',(36,(s,0,0)))
            self.box('Paint',(s*.791,.228,0),(.103,.111,1.574),.022)
            self.box('Trim',(s*.802,.184,0),(.096,.028,1.599),.008)
        self.panel(1,0,.638,1.543,.268,'Gloss',.016)
        for x,r in ((.583,.209),(.343,.167)):
            self.lamp(1,x,.641,r,r,True)
        self.grille(.644,.402,.228,9,True,True)
        self.panel(1,0,.656,.049,.059,'Dark',.047)
        self.band(1,.365,1.626,.271,'Paint',.116)
        self.band(1,.218,1.638,.044,'Trim',.138)
        self.panel(1,0,.359,.716,.178,'Gloss',.095)
        for h in (.312,.358,.404):
            self.panel(1,0,h,.694,.009,'Steel',.099)
        for s in self.sides:
            self.panel(1,s*.579,.359,.323,.179,'Trim',.096)
            self.panel(1,s*.579,.398,.258,.047,'Amber',.1)
            self.panel(1,s*.579,.324,.218,.066,'Head',.103)
            for z in span(1.055,1.324,6):
                self.box('Trim',(s*.348,self.shape(z)[1]+.01,z),(.181,.014,.025),.004,(.094,0,0))
            self.box('Paint',(s*.553,self.H-.038,self.C-.028),(.055,.108,.151),.013)
        self.panel(-1,0,.677,1.51,.255,'Trim')
        self.lamp(-1,.567,.644,.311,.114)
        self.lamp(-1,.567,.745,.311,.064,mat='Amber')
        self.band(-1,.337,1.632,.234,'Paint')
        self.band(-1,.222,1.634,.054,'Trim')
        self.plate(.669)
        self.box('Paint',(0,self.H+.019,self.C-.089),(1.344,.047,.21),.014,(.174,0,0))
        self.disc('Steel',(-.526,.189,-self.L-.032),.057,.144)
        self.disc('Gloss',(-.526,.189,-self.L-.108),.043,.009)

    def magnet(self):
        for x in span(-.35,.35,7):
            self.box('Gloss',(x,.77,self.L+.026),(.073,.277,.033),.016)
        self.lamp(1,.546,.803,.197,.197,True)
        self.bumper_pair(.523,1.664,.153)
        self.band(1,.419,1.317,.123,'Trim')
        self.lamp(1,.623,.632,.121,.046,mat='Amber')
        self.lamp(-1,.593,.845,.154,.172)
        self.panel(-1,0,.573,.448,.151,'Trim',.014)
        self.plate(.573)
        for side in self.sides:
            for y in (.635,.936):
                self.box('Trim',(side*.794,y,.591),(.06,.069,.135),.008)
            self.box('Dark',(side*.815,.358,-.046),(.143,.082,1.264),.021)
            for z in span(.856,1.242,5):
                self.box('Trim',(side*.424,self.shape(z)[1]+.006,z),(.154,.018,.019),.005)
        for mat,r,depth,z in [('Black',.343,.206,.114),('Steel',.207,.034,.216),('Trim',.101,.043,.239)]:
            self.disc(mat,(0,.939,-self.L-z),r,depth,n=32)
        for i in range(5):
            self.disc('Dark',(.146*sin(2*pi*i/5),.939+.146*cos(2*pi*i/5),-self.L-.234),.032,.011,n=12)

    def dozer(self):
        self.grille(.77,.958,.386,5)
        self.panel(1,0,.772,.955,.111,'Trim',.044)
        for x in (-.139,0,.139):self.panel(1,x,.938,.058,.022,'Amber',.047)
        self.bumper_pair(.481,1.819,.183)
        for s in self.sides:
            for y in (.664,.884):self.panel(1,s*.677,y,.282,.052,'Head',.054)
            self.panel(1,s*.781,.771,.055,.213,'Head',.056)
            self.panel(1,s*.631,.77,.167,.133,'Gloss',.047)
            self.panel(1,s*.63,.77,.116,.084,'Head',.051)
            self.car.glow('head',(s*.635,.773,self.L+.13))
            self.box('Black',(s*.921,.34,.047),(.178,.069,1.869),.022)
        self.box('Trim',(0,1.092,1.482),(.834,.059,.361),.019,(.11,0,0))
        self.panel(1,0,.366,.799,.133,'Steel',.083)
        self.lamp(-1,.729,.839,.147,.372)
        for s in self.sides:self.panel(-1,s*.718,.811,.084,.093,'White',.043)
        self.plate(.653)
        self.pipes(.651,.317,.057)

    def monster(self):
        self.grille(1.196,.915,.341,4,True)
        self.lamp(1,.632,1.266,.256,.139)
        self.lamp(1,.631,1.106,.227,.072,mat='Amber')
        self.bumper_pair(.962,1.773,.106,'Chrome')
        self.lamp(-1,.715,1.242,.111,.276)
        self.plate(1.133)
        self.box('Black',(0,.912,0),(.828,.191,3.54),.046)
        for z in self.axles:
            self.car.add(bm_cyl(.091,.091,2.053,18,'x'),'Trim',trs((0,self.r,z)))
            self.car.add(bm_sphere(.164,18,10),'Steel',trs((0,self.r,z)))
            for s in self.sides:
                for dz in (-.105,.105):
                    self.tube('Steel',[(s*.833,.649,z+dz),(s*.522,1.217,z+dz)],.047)
                    self.tube('Dark',[(s*.667,.938,z+dz),(s*.522,1.217,z+dz)],.067)
                self.tube('Black',[(s*.768,.674,z),(s*.388,.88,.25*z)],.063)
        for s in self.sides:
            self.tube('Chrome',[(s*.769,.93,self.R+.71),(s*.847,.779,self.R+.731),
                                (s*.847,.779,self.F-.731),(s*.769,.93,self.F-.71)],.034)

    def van(self):
        # Split-screen Type 2: curved two-tone V and chrome bead.
        for s in self.sides:
            rows=[]
            for x in span(0,.728,20):
                z=self.L-self.p.bend*(x/.749)**4
                rows.append([(s*x,.562+.485*(x/.728)**.79,z+.023),(s*x,1.081,z+.023)])
            self.grid('Nose V',rows,'White',(47,(0,0,1)))
            self.tube('Chrome',[r[0] for r in rows],.011)
            self.box('White',(s*.804,1.028,.002),(.038,.068,3.655),.009)
        self.disc('Chrome',(0,.821,self.L+.041),.13)
        self.disc('Trim',(0,.821,self.L+.059),.096)
        self.lamp(1,.541,.603,.175,.175,True)
        self.lamp(1,.559,.943,.084,.084,True,'Amber')
        self.bumper_pair(.341,1.59,.094,'White')
        self.lamp(-1,.641,.679,.092,.183)
        self.plate(.709)
        for z in (-1.542,-.981,-.436,.116,.661):
            for side in self.sides:
                # Small skylights set into the rolled roof edge.
                h=self.H-self.p.crown*((z+.0495)/1.7535)**2
                self.box('Gloss',(side*.675,h-.021,z),(.048,.042,.307),.016,(0,0,side*.59))
        self.stripe(.981,'Chrome',.012)
        for s in self.sides:
            for y in span(.769,.944,6):
                self.box('Trim',(s*.818,y,-1.621),(.015,.012,.345),.005)

    def rod(self):
        # Full-fender three-window coupe. Separate running boards between the
        # sweeping front wings and rear mudguards, rolled outer beads.
        self.grille(.653,.499,.589,20,True,True)
        self.tube('Chrome',[(0,self.shape(z)[1]+.009,z) for z in span(.351,2.,18)],.009)
        self.bumper_pair(.288,1.62,.061,'Chrome')
        for s in self.sides:
            for a in self.axles:
                rows=[]
                front=a>0
                pts=[]
                if front:pts.extend([(.318,.363),(.46,.382),(.558,.417),(.643,.468),(.755,.545),(.849,.608)])
                else:pts.extend([(-1.886,.348),(-1.811,.394),(-1.748,.459)])
                start=-.31 if front else -.45
                stop=.366 if front else .406
                for d0 in span(start,stop,27):
                    t=d0/.48
                    pts.append((a+d0,.366+.438*sqrt(1-t*t)))
                if front:pts+= [(1.776,.579),(1.84,.522),(1.903,.448),(1.971,.34)]
                else:pts+= [(-.799,.55),(-.75,.478),(-.715,.423),(-.66,.368),(-.606,.351),(-.546,.348)]
                for z,h in pts:
                    w=.917-.051*clamp((abs(z)-1.578)/.42)
                    rows.append([(s*x,h+dy,z) for x,dy in
                                ((.526,-.056),(.601,-.005),(.713,.016),(w-.074,.009),
                                 (w-.012,-.018),(w,-.055),(w-.019,-.094),(w-.056,-.089))])
                self.grid('Swept fender',rows,'Paint',(54,(0,1,0)))
                self.tube('Chrome',[r[5] for r in rows],.009)
            self.box('Trim',(s*.741,.281,-.126),(.292,.055,1.229),.022)
            self.box('Chrome',(s*.889,.283,-.126),(.014,.028,1.227),.006)
            self.tube('Steel',[(s*.348,.504,1.684),(s*.688,.564,1.676)],.026)
            self.tube('Chrome',[(s*.344,.644,1.737),(s*.56,.75,1.778),(s*.586,.912,1.786)],.024)
            self.car.add(bm_sphere(1,20,12,(.116,.116,.147)),'Chrome',trs((s*.576,.938,1.767)))
            self.disc('Trim',(s*.576,.938,1.84),.115,.033)
            self.disc('Head',(s*.576,.938,1.866),.093,.022)
            self.car.glow('head',(s*.576,.938,1.919))
            self.tube('Steel',[(s*.264,.354,1.427),(s*.792,.349,1.348)],.042)
            self.tube('Steel',[(s*.464,.356,-1.237),(s*.79,.35,-1.237)],.056)
            for z in span(.654,1.396,18):
                w=self.shape(z)[0]
                self.tube('Trim',[(s*(w-.016),.563,z-.028),(s*(w+.006),.816,z)],.009)
            self.tube('Chrome',[(s*self.shape(z)[0],.868,z) for z in span(.348,1.943,24)],.011)
            self.tube('Steel',[(s*.363,.319,1.935),(s*.75,.304,1.899)],.037)
        self.lamp(-1,.39,.514,.114,.114,True)
        self.plate(.484)
        self.pipes(.314,.258)

    def bug(self):
        # Low fibreglass tub, raked screen and a single polished hoop.
        self.grid('Windscreen',[[(-x,h,z),(x,h,z)] for x,h,z in
                  ((.68,.814,.495),(.612,1.334,.252))],'Glass',(42,(0,0,1)))
        self.tube('Steel',[(-.68,.814,.495),(-.612,1.334,.252),(.612,1.334,.252),(.68,.814,.495)],.027,True)
        self.tube('Chrome',[(-.672,.796,-.643),(-.623,1.318,-.665),(-.556,1.405,-.665),
                            (.556,1.405,-.665),(.623,1.318,-.665),(.672,.796,-.643)],.038)
        for s in self.sides:
            self.tube('Steel',[(s*.603,1.319,-.665),(s*.536,.788,-1.366)],.027)
            self.car.add(bm_sphere(1,18,10,(.115,.115,.14)),'Steel',trs((s*.492,.841,1.418)))
            self.disc('Head',(s*.492,.841,1.485),.102)
            self.car.glow('head',(s*.492,.841,1.587))
            self.tube('Steel',[(s*.493,.698,1.398),(s*.492,.816,1.413)],.032)
            self.box('Seat',(s*.266,.893,-.471),(.381,.309,.135),.053,(-.13,0,0))
        self.tube('Steel',[(-.623,.448,1.468),(-.485,.447,1.698),(.485,.447,1.698),(.623,.448,1.468)],.036)
        self.lamp(-1,.459,.637,.131,.131,True)
        self.plate(.612)
        self.pipes(.294,.392,.052)

    def build(self):
        self.shell()
        if self.id!='bug':self.canopy()
        self.door_trim()
        self.shut_lines()
        getattr(self,self.id)()
        z=(self.A+self.C)*.5
        dx=.239 if self.id!='bug' else .253
        y=min(self.Y-.308,self.H-.643)
        if self.id=='van':z=1.145
        if self.id=='bug':z=-.231;y=.609
        if self.id=='gt':z=-.162
        if self.id=='bolt':z=-.274
        if self.id=='storm':z=-.45
        if self.id in ('hatch','cube','magnet','dozer'):z=self.A-.201
        if self.id=='rod':z=-.345
        if self.id=='spring':z=.047
        if self.id=='bug':y=.61
        # The game attaches the same moving wheel and seating system as the sedans.
        spec=dict(lids=self.lids,wheels=self.wheels,hw=max(self.W,self.track+self.tw*.5),
                  hl=self.L+.048,top=self.H,driver=[dx,y,z],
                  sill=self.section(0)[9][0],prototype=self.p.name,
                  cabin=[self.xb,self.Y,self.D,self.S],
                  roof=dict(y=self.H,z=(self.A+self.C)*.5) if self.id!='bug' else None)
        root=self.car.finish(json.dumps(spec))
        return root
