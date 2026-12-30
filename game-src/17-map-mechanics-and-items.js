// ---------- PINBALL: light both target banks to start a MULTIBALL: three heavy steel balls roll down the table ----------
const mbTex=cg('mbTex',()=>canvasTex(256,128,(x,w,h)=>{x.fillStyle='rgba(0,0,0,0)';x.clearRect(0,0,w,h);x.fillStyle='#ffffff';x.font='bold 54px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('MULTI',w/2,44);x.font='bold 40px sans-serif';x.fillText('BALL',w/2,96)}));
function pinMbInit(S){const P=S.pin;P.mb={lit:{'-1':0,'1':0},balls:[],lamps:{},cd:0,n:0};
  for(const sx of [-1,1]){const m=new THREE.Mesh(cg('mbLampG',()=>new THREE.PlaneGeometry(3.4,1.7).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({map:mbTex,color:0x4a3a6a,transparent:true,depthWrite:false}));m.position.set(sx*11.4,.03,-7.4);m.renderOrder=-1;S.root.add(m);P.mb.lamps[sx]=m}}
function pinLit(S,sx){const M=S.pin.mb;if(!M||M.lit[sx]||M.balls.length)return;M.lit[sx]=1;SFX.coin();if(M.lit[-sx]){pinMulti(S)}else feed(`🎯 ${sx<0?'Ліві':'Праві'} мішені збиті: ще ${sx<0?'праві':'ліві'} для мультиболу`)}
function pinMulti(S){const M=S.pin.mb;M.lit={'-1':0,'1':0};M.n++;S.pin.points+=3000;flash('🎱 МУЛЬТИБОЛ!',1.8,true);feed('🎱 Мультибол: 3 кулі на столі');SFX.goal();shake=Math.max(shake,.3);
  const mat=cg('mbMat',()=>new THREE.MeshStandardMaterial({color:0xffffff,metalness:.85,roughness:.2,envMapIntensity:1.4,emissive:0x2a3040}));
  for(let i=0;i<3;i++){const g=new THREE.Mesh(cg('mbG',()=>new THREE.SphereGeometry(1,24,16)),mat);g.scale.setScalar(1.25);g.castShadow=true;S.root.add(g);
    M.balls.push({g,x:-6+i*6,z:PB.top+1.6,y:1.25,vx:rnd(-6,6),vz:rnd(3,6),r:1.25,t:-i*.5,name:'Сталева куля',team:-1,kos:0})}}
function pinMbStep(S,dt,gap){const P=S.pin,M=P.mb;if(!M)return;
  for(const sx of [-1,1]){const on=M.lit[sx]||M.balls.length;M.lamps[sx].material.color.setHex(on?(Math.sin(G.T*10)>0?0xffe060:0xff40a0):0x4a3a6a)}
  for(let i=M.balls.length-1;i>=0;i--){const B=M.balls[i];B.t+=dt;if(B.t<0){B.g.visible=false;continue}B.g.visible=true;
    B.vz+=4.2*dt;B.x+=B.vx*dt;B.z+=B.vz*dt;const r=B.r;
    const refl=(nx,nz,pen,k)=>{B.x+=nx*pen;B.z+=nz*pen;const vn=B.vx*nx+B.vz*nz;if(vn<0){B.vx-=(1+(k||.8))*vn*nx;B.vz-=(1+(k||.8))*vn*nz}};
    if(B.x>PB.W-r)refl(-1,0,B.x-(PB.W-r));if(B.x<-PB.W+r)refl(1,0,-PB.W+r-B.x);if(B.z<PB.top+r)refl(0,1,PB.top+r-B.z);
    for(const sx of [-1,1]){const dx=sx*gap-sx*PB.W,dz=PB.bot-PB.fz,l=Math.hypot(dx,dz);const nx=dz/l*sx,nz=Math.abs(dx)/l,off=nx*sx*PB.W+nz*PB.fz;
      if(B.z>PB.fz-1){const pen=B.x*nx+B.z*nz-off+r;if(pen>0&&Math.abs(B.x)>gap-.2)refl(-nx,-nz,pen)}}
    for(const b of P.bumps){const dx=B.x-b.x,dz=B.z-b.z,d=Math.hypot(dx,dz)||1;if(d<b.r+r){refl(dx/d,dz/d,b.r+r-d,1);const sp=Math.hypot(B.vx,B.vz)||1,ns=Math.max(sp,11);B.vx*=ns/sp;B.vz*=ns/sp;P.points+=b.points;b.flash=.25;SFX.tick()}}
    for(const f of P.flips){const ex=f.px+Math.sin(f.ang)*4.2,ez=f.pz+Math.cos(f.ang)*4.2,sx=ex-f.px,sz=ez-f.pz,L2=sx*sx+sz*sz;
      const u=clamp(((B.x-f.px)*sx+(B.z-f.pz)*sz)/L2,0,1),qx=f.px+sx*u,qz=f.pz+sz*u,dx=B.x-qx,dz=B.z-qz,d=Math.hypot(dx,dz)||1;
      if(d<r+.4){refl(dx/d,dz/d,r+.4-d,.5);if(f.st){B.vz=-rnd(14,17);B.vx=-f.sx*rnd(2,6)}}}
    for(let j=0;j<M.balls.length;j++){const o=M.balls[j];if(o===B||o.t<0)continue;const dx=B.x-o.x,dz=B.z-o.z,d=Math.hypot(dx,dz)||1;if(d<r+o.r)refl(dx/d,dz/d,(r+o.r-d)/2,.9)}
    const sp=Math.hypot(B.vx,B.vz);if(sp>16){B.vx*=16/sp;B.vz*=16/sp}
    for(const c of G.cars){if(!c.alive||c.falling||c.y>1.5)continue;c.mbT=(c.mbT||0)-dt;const v=circleHit(c,{x:B.x,z:B.z,r:r},B.vx,B.vz,.6);
      if(v>2){const d=Math.hypot(c.x-B.x,c.z-B.z)||1;if(c.mbT<=0){c.mbT=.6;c.vx+=(c.x-B.x)/d*9;c.vz+=(c.z-B.z)/d*9;c.hitBy=B;c.hitAt=G.T;damage(c,10,B);sparks(B.x,B.z,6);SFX.crash(10,!c.player);if(c.player){shake=.3;buzz(40)}}
        B.vx-=(c.x-B.x)/d*2;B.vz-=(c.z-B.z)/d*2}}
    B.g.position.set(B.x,B.y,B.z);if(sp>.01){v3.set(B.vz/sp,0,-B.vx/sp);B.g.rotateOnWorldAxis(v3,sp*dt/r)}
    if(B.z>PB.bot+2){S.root.remove(B.g);M.balls.splice(i,1);if(!M.balls.length)feed('🎱 Мультибол закінчився')}}}
// ---------- BRIDGE: bascule leaves at the gap rise and fall; raised leaves are ramps, cars on them roll back ----------
const BL={z0:2.5,z1:9,max:.3,first:10,cyc:24,up:3,hold:6,down:3};
const leafTex=()=>cg('leafTex',()=>canvasTex(512,192,(x,w,h)=>{x.fillStyle='#4a4e57';x.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=16)for(let j=0;j<h;j+=16){x.fillStyle=(i+j)%32?'rgba(255,255,255,.07)':'rgba(0,0,0,.12)';x.fillRect(i+3,j+3,10,10)}texNoise(x,w,h,9000,.1);blotch(x,w,h,10,['rgba(0,0,0,.2)','rgba(120,80,40,.12)'],10,40);
  for(let i=-2;i<w/22+2;i++){x.fillStyle=i%2?'#ffc21a':'#1c1c20';x.beginPath();x.moveTo(i*22,0);x.lineTo(i*22+22,0);x.lineTo(i*22+8,22);x.lineTo(i*22-14,22);x.fill()}
  x.fillStyle='#e8e8e8';for(let i=0;i<4;i++)x.fillRect(w/2-4,40+i*36,8,22);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,h-6,w,6)}));
function bridgeStart(S){const leaves=[],housing=[],lenses=[],m4=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z);
  const piece=(a,x,y,z,w,h,d)=>a.push([box(w,h,d),m4(x,y,z)]);
  const signal=new THREE.MeshBasicMaterial({color:0x426b4c});
  for(const sz of [-1,1]){const piv=new THREE.Group();piv.position.set(0,0,sz*BL.z1);S.root.add(piv);const L=BL.z1-BL.z0;
    const m=[std(0x3a3d44),std(0x3a3d44),new THREE.MeshStandardMaterial({map:leafTex(),roughness:.55,metalness:.35}),std(0x2a2c32),std(0x3a3d44),std(0x3a3d44)];
    const plate=new THREE.Mesh(box(BRIDGE_X94*2,.36,L),m);plate.position.set(0,-.12,-sz*L/2);plate.rotation.y=sz>0?0:Math.PI;plate.castShadow=plate.receiveShadow=true;piv.add(plate);
    const lip=new THREE.Mesh(box(BRIDGE_X94*2,.5,.3),std(0xffc21a,{roughness:.4}));lip.position.set(0,-.2,-sz*(L-.15));piv.add(lip);
    // Stiffened real bascule leaf: support ribs move with the existing pivot
    // and stay underneath the drive plane. A single merged draw per leaf.
    const rib=[];
    for(const x of [-10.5,-4.25,4.25,10.5])piece(rib,x,-.40,-sz*L/2,.32,.28,L-.1);
    for(const d of [1.0,3.35,5.75])piece(rib,0,-.43,-sz*d,25.6,.19,.24);
    const web=new THREE.Mesh(mergeG(rib),std(0x47535a,{roughness:.72,metalness:.27}));web.name='bridge114:leaf-ribs';piv.add(web);

    for(const sx of [-1,1]){const ram=new THREE.Mesh(cyl(.18,.18,1,8),MAT.chrome);ram.position.set(sx*10.5,0,0);S.root.add(ram);
      const lamp=new THREE.Sprite(glowMat(0xffa020));lamp.scale.setScalar(1.4);
      // A real signal outside the deck's physical boundary shares the actual
      // bascule warning/active phase, not a separately timed decoration.
      const lx=sx*(BRIDGE_X94+.30),lz=sz*(BL.z1+.83);
      piece(housing,lx,.20,lz,.16,1.5,.18);
      piece(housing,lx,1.00,lz,.40,.48,.42);
      piece(lenses,lx,1.03,lz,.42,.18,.44);
      lamp.position.set(lx,1.05,lz);lamp.visible=false;S.root.add(lamp);
      leaves.push({lamp,ramOnly:1,ram,sx,sz})}
    const drum=new THREE.Mesh(cyl(.35,.35,BRIDGE_X94*2+.1,12),std(0x2a2c32,{metalness:.6}));drum.rotation.z=Math.PI/2;drum.position.set(0,-.15,sz*BL.z1);S.root.add(drum);
    leaves.push({piv,sz})}
  const posts=new THREE.Mesh(mergeG(housing),std(0x3e494d,{roughness:.79,metalness:.26}));posts.name='bridge114:signal-posts';S.root.add(posts);
  const heads=new THREE.Mesh(mergeG(lenses),signal);heads.name='bridge114:signal-heads';S.root.add(heads);
  S.bl={leaves,signal,th:0,ph:'rest',t:BL.first,ramps:S.ramps.filter(r=>Math.abs(r.z)<BL.z1)}}
const leafH=(S,z)=>{const T=S.bl;if(!T||T.th<.005)return 0;const az=Math.abs(z);return az>=BL.z0&&az<=BL.z1?(BL.z1-az)*Math.tan(T.th):0};
function bridgeUpdate(S,dt){const T=S.bl,live=G.state==='play',t=G.T;let th0=T.th;
  const remote=G.online&&NET.role==='client';
  if(remote&&T.net94){[T.th,T.ph,T.t,T.warn]=T.net94;}
  if(live&&!remote){T.t-=dt;if(T.ph==='rest'&&T.t<=2&&!T.warn){T.warn=1;feed('🌉 Проліт розводиться!');if(G.player&&Math.abs(G.player.z)<14){flash('🌉 Міст розводиться!',1.2,true);SFXP.siren()}}
    if(T.t<=0){if(T.ph==='rest'){T.ph='up';T.t=BL.up;SFXP.rumble()}else if(T.ph==='up'){T.ph='hold';T.t=BL.hold}else if(T.ph==='hold'){T.ph='down';T.t=BL.down;SFXP.rumble()}else{T.ph='rest';T.t=BL.cyc-BL.up-BL.hold-BL.down;T.warn=0}}}
  const f=T.ph==='up'?1-T.t/BL.up:T.ph==='hold'?1:T.ph==='down'?T.t/BL.down:0;if(!remote)T.th=BL.max*(f*f*(3-2*f));const w=(T.th-th0)/Math.max(dt,.00001);
  if(T.signal)T.signal.color.setHex(T.warn||T.ph!=='rest'?(Math.sin(t*12)>0?0xffbb39:0x8b5424):0x426b4c);
  for(const L of T.leaves){if(L.piv){L.piv.rotation.x=L.sz*T.th;L.piv.scale.z=1/Math.cos(T.th)}else{const tipH=(BL.z1-BL.z0-1.2)*Math.sin(T.th);// hydraulic ram from deck to the underside of the leaf
      const zz=L.sz*(BL.z1-(BL.z1-BL.z0-1.2)*Math.cos(T.th));L.ram.position.set(L.sx*10.5,tipH/2-.2,zz);L.ram.scale.y=Math.max(.05,tipH+.2);L.ram.visible=T.th>.01;
      L.lamp.visible=(T.warn||T.ph!=='rest')&&Math.sin(t*12)>0}}
  for(const r of T.ramps)r.g.visible=T.th<.02;
  if(remote){for(const c of G.cars)c.leaf=!c.air&&T.th>.005&&c.y>.025&&Math.abs(c.z)>=BL.z0&&Math.abs(c.z)<=BL.z1?1:0;return}
  for(const c of G.cars){if(!c.alive||c.falling){c.leaf=0;continue}const az=Math.abs(c.z),on=az>=BL.z0-.05&&az<=BL.z1&&T.th>.005,h=on?leafH(S,c.z):0,sz=Math.sign(c.z)||1;
    if(c.carried)continue;
    if(c.air){
      c.leaf=0;
      if(on&&c.vy<0&&c.y<=h+.05&&c.y>=h+Math.min(-.18,c.vy*dt*2)){
        c.landing=-c.vy;c.y=h;c.air=false;c.rampFlight=false;c.vy=0;c.leaf=1;
        puff(c.x,.3+h,c.z,1);if(c.player){shake=.2;SFX.hit(6)}
        if(c.springJ)springLand(c);
        if(c.rkF){c.rkF=0;fireworkBurst(c.x,c.z)}
      }
      continue;
    }
    if(on){
      if(c.onRamp&&c.onRamp.g.visible)continue;
      if(c.onRamp&&c.y>h+.08){c.air=true;c.onRamp=null;c.vy=0;c.leaf=0;continue}
      c.onRamp=null;
      if(mapEdge(S.map,S.k,c.x,c.z,1)<-.15){c.air=true;c.vy=0;c.leaf=0;continue}c.y=h;c.leaf=1;// rolls back down towards the hinge; pushed up while the leaf is rising
      c.vz+=sz*(G.grav||30)*Math.sin(T.th)*dt*(1-.65*(c.throttle||0)*Math.max(0,-sz*Math.cos(c.a)));
      const fs=-sz*c.vz;// speed towards the gap
      if(az<=BL.z0+fs*dt&&fs>0)leaveRamp(c,Math.tan(T.th),fs,w*(BL.z1-az))}
    else if(c.leaf){c.leaf=0;if(c.y>.05&&!c.onRamp){c.air=true;c.vy=0}}}}
// ---------- CITY ROOF: a helicopter with an electromagnet grabs a car and drops it somewhere, sometimes past the edge ----------
const HELI={first:14,gap:[11,15],aim:2.6,lock:.7,hy:9,grabR:2.3,carry:3.2};
function heliModel(){const h=new THREE.Group(),hb=std(0x2a3a5c,{roughness:.35,metalness:.3}),st=std(0xffc21a,{roughness:.4}),hr=std(0x1c1c20);
  const M=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;h.add(o);return o};
  M(new THREE.SphereGeometry(1.25,16,12).scale(1,.85,1.6),hb,0,0,0);M(new THREE.SphereGeometry(1,14,10).scale(1,.75,1),MAT.glass,0,.2,1);M(box(2.3,.18,.5),st,0,-.35,0);
  const tail=M(cyl(.14,.38,4,8),hb,0,.15,-3.4);tail.rotation.x=Math.PI/2;M(box(.1,1.3,.8),st,0,.65,-5.3);M(box(1.6,.08,.5),hb,0,.2,-5.1);
  for(const sx of [-1,1]){M(box(.1,.1,3),hr,sx*1,-1.25,0);M(box(.08,.5,.08),hr,sx*1,-.95,.8);M(box(.08,.5,.08),hr,sx*1,-.95,-.8)}
  const rot=new THREE.Group();rot.position.y=1.2;h.add(rot);for(let i=0;i<2;i++){const bl=new THREE.Mesh(box(8.5,.05,.32),hr);bl.rotation.y=i*Math.PI/2;rot.add(bl)}
  const tr=new THREE.Group();tr.position.set(.2,.6,-5.3);h.add(tr);for(let i=0;i<2;i++){const bl=new THREE.Mesh(box(.04,1.5,.16),hr);bl.rotation.x=i*Math.PI/2;tr.add(bl)}
  const bc=new THREE.Sprite(GLOW.red);bc.scale.setScalar(1.6);bc.position.y=-1.3;h.add(bc);
  const lamp=new THREE.Sprite(glowMat(0xfff0c0));lamp.scale.setScalar(2.2);lamp.position.set(0,-.6,1.6);h.add(lamp);return {h,rot,tr,bc}}
function cityStart(S){const H=heliModel();H.h.visible=false;S.root.add(H.h);
  const mag=new THREE.Group(),mm=std(0x34363c,{metalness:.7,roughness:.35}),ys=std(0xffc21a);const d=new THREE.Mesh(cyl(1.05,1.05,.35,20),mm);mag.add(d);const s1=new THREE.Mesh(cyl(1.07,1.07,.1,20),ys);s1.position.y=.05;mag.add(s1);
  const hk=new THREE.Mesh(box(.2,.5,.2),mm);hk.position.y=.4;mag.add(hk);const mg=new THREE.Sprite(glowMat(0x60a0ff));mg.scale.setScalar(2.6);mg.position.y=-.3;mg.visible=false;mag.add(mg);mag.visible=false;S.root.add(mag);
  const cab=new THREE.Mesh(cg('heliCab',()=>new THREE.CylinderGeometry(.05,.05,1,5).translate(0,.5,0)),std(0x111114));cab.visible=false;S.root.add(cab);
  const ring=new THREE.Mesh(cg('heliRing',()=>new THREE.RingGeometry(.85,1,48).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.9,depthWrite:false}));ring.scale.setScalar(HELI.grabR);ring.position.y=.06;ring.visible=false;S.root.add(ring);
  const spot=new THREE.Mesh(cg('heliSpot',()=>new THREE.CircleGeometry(1,40).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({color:0xffe890,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}));spot.scale.setScalar(HELI.grabR);spot.position.y=.05;spot.visible=false;S.root.add(spot);
  const hz={x:0,z:0,on:false,d:(px,pz)=>Math.hypot(px-hz.x,pz-hz.z)-HELI.grabR-.4};S.haz=S.haz||[];S.haz.push(hz);
  S.heli={...H,mag,mg,cab,ring,spot,hz,st:'off',t:HELI.first,x:0,z:0,y:HELI.hy,a:0,my:7,tx:0,tz:0,name:'Вертоліт',team:-1,kos:0}}
function heliFly(R,tx,tz,sp,dt){const dx=tx-R.x,dz=tz-R.z,d=Math.hypot(dx,dz);if(d>.05){const v=Math.min(sp,d*2.2);R.x+=dx/d*v*dt;R.z+=dz/d*v*dt;R.a+=wrap(Math.atan2(dx,dz)-R.a)*Math.min(1,dt*2.5);R.tilt=Math.min(.25,v*.03)}else R.tilt=0;return d}
function cityUpdate(S,dt){const R=S.heli,live=G.state==='play',k=S.k,h=20*k,t=G.T;
  if(R.st==='off'){if(!live)return;R.t-=dt;if(R.t>0)return;
    const live2=G.cars.filter(c=>c.alive&&!c.falling&&!c.air);if(!live2.length){R.t=3;return}
    const tg=live2.sort((a,b)=>(b.kos||0)-(a.kos||0)+rnd(-1.2,1.2))[0];const a=rnd(0,6.283);R.x=Math.sin(a)*45;R.z=Math.cos(a)*45;R.y=HELI.hy+4;R.tgt=tg;R.st='in';R.h.visible=true;R.n=(R.n||0)+1;
    if(R.n===1)feed('🚁 Над дахом вертоліт з магнітом');if(tg.player){flash('🧲 Вертоліт полює на тебе!',1.5,true);buzz(30)}}
  const c=R.tgt;
  if(R.st==='in'){R.y+=(HELI.hy-R.y)*Math.min(1,dt);if(!c||!c.alive||c.falling){const n=G.cars.filter(q=>q.alive&&!q.falling&&!q.air);if(n.length)R.tgt=n[(Math.random()*n.length)|0];else R.st='out'}else if(heliFly(R,c.x,c.z,16,dt)<4){R.st='aim';R.ta=0;R.lx=c.x;R.lz=c.z}}
  else if(R.st==='aim'){R.ta+=dt;const lock=R.ta>HELI.aim-HELI.lock;if(!lock&&c&&c.alive&&!c.falling){R.lx+=(c.x+c.vx*.25-R.lx)*Math.min(1,dt*2.4);R.lz+=(c.z+c.vz*.25-R.lz)*Math.min(1,dt*2.4)}
    heliFly(R,R.lx,R.lz,14,dt);R.my=R.y-1.8-(lock?(R.ta-(HELI.aim-HELI.lock))/HELI.lock*4.6:0);
    if(((R.ta*5)|0)!==(((R.ta-dt)*5)|0)&&G.player&&Math.hypot(G.player.x-R.x,G.player.z-R.z)<10)SFX.tick();
    if(R.ta>=HELI.aim){let best=null,bd=HELI.grabR+.4;for(const q of G.cars){if(!q.alive||q.falling||q.air)continue;const d=Math.hypot(q.x-R.x,q.z-R.z);if(d<bd){bd=d;best=q}}
      if(best){R.held=best;best.air=true;best.vy=0;best.carried=1;best.wrig=0;R.st='lift';R.ta=0;SFX.dash();sparks(best.x,best.z,10);feed(`🧲 Вертоліт схопив ${best.player?'тебе':best.name}`);
        if(best.player){flash('🧲 Схопили! Тисни ТАРАН, щоб вирватися',1.6,true);buzz(80)}else if(Math.random()<.7)say(best,['Пустіть!','Аааа!','Я лечу!'][(Math.random()*3)|0]);
        // drop point: often a random spot, sometimes past the edge
        if(Math.random()<.4){const a=Math.atan2(best.z,best.x)+rnd(-.6,.6),r=h+2.2;R.dx=clamp(Math.cos(a)*30,-r,r);R.dz=clamp(Math.sin(a)*30,-r,r);R.over=1}
        else{let q=null;for(let n=0;n<20&&!q;n++){const s=randomSpot();if(s&&mapEdge(S.map,k,s[0],s[1])>3&&Math.hypot(s[0]-best.x,s[1]-best.z)>8)q=s}q=q||[0,0];R.dx=q[0];R.dz=q[1];R.over=0}}
      else{R.st='out';if(c&&c.player)flash('Промахнувся!',.8,true)}}}
  else if(R.st==='lift'||R.st==='carry'){const q=R.held;R.ta+=dt;
    if(R.st==='lift'){R.my=Math.min(R.y-2.2,R.my+dt*6);if(R.ta>.7){R.st='carry';R.ta=0}}else{R.my=R.y-2.2;heliFly(R,R.dx,R.dz,7.5,dt)}
    let rel=!q.alive||q.falling;if(!rel&&q.dashT>.25&&!q.wrigOn){q.wrigOn=1;q.wrig++;sparks(q.x,q.z,5);if(q.player)SFX.hit(6)}if(q.dashT<=.1)q.wrigOn=0;if(!q.player&&Math.random()<dt*.15)q.wrig++;
    if(q.wrig>=2&&R.st==='carry'){rel=true;if(q.player)flash('Вирвався!',.8,true)}
    if(R.st==='carry'&&Math.hypot(R.x-R.dx,R.z-R.dz)<.6)rel=true;if(R.ta>6)rel=true;
    if(!rel){q.x=R.x;q.z=R.z;q.y=R.my-.75;q.vx=q.vz=0;q.vy=0;q.w=Math.sin(t*3)*.6;q.hitBy=R;q.hitAt=G.T}
    else{q.carried=0;q.vy=-1;q.vx=(R.dx-R.x)*.4;q.vz=(R.dz-R.z)*.4;R.held=null;R.st='out';SFX.dash();if(R.over&&q.player)flash('Тримайся!',.8,true)}}
  else if(R.st==='out'){R.my=Math.min(R.y-1.8,R.my+dt*5);R.y+=dt*2;const a=Math.atan2(R.x,R.z);heliFly(R,Math.sin(a)*60,Math.cos(a)*60,15,dt);if(Math.hypot(R.x,R.z)>55){R.st='off';R.h.visible=false;R.t=rnd(...HELI.gap);R.tgt=null}}
  if(R.st!=='off'){R.h.position.set(R.x,R.y+Math.sin(t*1.7)*.15,R.z);R.h.rotation.set(R.tilt||0,R.a,0,'YXZ');R.rot.rotation.y=t*26;R.tr.rotation.x=t*32;R.bc.visible=(t*2%1)<.5;
    const aim=R.st==='aim';R.mag.visible=R.cab.visible=true;R.mag.position.set(R.x,R.my,R.z);R.mg.visible=aim&&R.ta>HELI.aim-HELI.lock||!!R.held;R.mg.material.opacity=.6+.4*Math.sin(t*20);
    R.cab.position.set(R.x,R.my+.5,R.z);R.cab.scale.set(1,Math.max(.1,R.y-.8-R.my-.5),1);
    R.ring.visible=R.spot.visible=aim;R.ring.position.x=R.spot.position.x=R.x;R.ring.position.z=R.spot.position.z=R.z;R.ring.material.color.setHex(R.ta>HELI.aim-HELI.lock?0xff3b30:0xffd23f);R.ring.material.opacity=.55+.45*Math.abs(Math.sin(t*(aim&&R.ta>HELI.aim-HELI.lock?18:7)));
    R.hz.on=aim&&R.ta>HELI.aim-HELI.lock-.3;R.hz.x=R.x;R.hz.z=R.z;if(G.player&&Math.random()<dt*3&&Math.hypot(G.player.x-R.x,G.player.z-R.z)<14)puff(R.x+rnd(-3,3),.3,R.z+rnd(-3,3),1,false)}
  else{R.mag.visible=R.cab.visible=R.ring.visible=R.spot.visible=false;R.hz.on=false}}
// ---------- PARKING: a tow truck takes away cars that stand still, a guard patrols the aisle on a cart ----------
const TOW={still:3.2,sp:7.5,drag:4.2,rest:5,len:3.5};
function towTruck(){const g=new THREE.Group(),y=std(0xf2b21c,{roughness:.35,metalness:.2}),dk=std(0x2a2c30,{roughness:.7}),gl=std(0x1a2a38,{roughness:.1,metalness:.5}),ch=std(0xb8bcc2,{metalness:.8,roughness:.3}),bl=new THREE.MeshBasicMaterial({color:0xff9a10});
  const M=(geo,m,x,yy,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,yy,z);o.castShadow=true;g.add(o);return o};
  M(box(1.9,.5,4.3),dk,0,.55,0);M(box(1.9,1.15,1.5),y,0,1.25,1.3);M(box(1.7,.5,.08),gl,0,1.55,2.06);M(box(1.92,.45,.9),gl,0,1.58,1.25);M(box(1.92,.35,.7),y,0,.95,1.95);
  M(box(1.9,.18,2.5),y,0,.88,-.9);M(box(.25,.6,2.3),dk,0,1.25,-.9).rotation.x=-.18;M(box(.16,.16,1.6),ch,0,1.6,-2.2).rotation.x=.6;M(box(1.2,.12,.18),dk,0,.62,-2.3);
  const hook=M(box(.1,.6,.1),ch,0,1,-2.6);const bar=M(box(1.6,.16,.22),dk,0,.95,2.25);const bk=M(box(.9,.14,.3),bl,0,1.9,1.1);
  for(const [x,z] of [[-.9,1.35],[.9,1.35],[-.9,-1.2],[.9,-1.2]]){
    const w=new THREE.Mesh(cyl(.42,.42,.32,16),dk);w.rotation.z=Math.PI/2;w.position.set(x,.42,z);g.add(w);
    const hub=M(cyl(.22,.22,.025,14),ch,x+Math.sign(x)*.17,.42,z);hub.rotation.z=Math.PI/2;
  }
  const trim=std(0x555d64,{roughness:.65,metalness:.3});
  M(box(1.12,.28,.05),dk,0,.93,2.302);
  for(let i=0;i<5;i++)M(box(1.02,.024,.03),ch,0,.83+i*.048,2.333);
  for(const s of [-1,1]){
    M(box(.03,.07,.45),dk,s*.97,1.37,1.31);M(box(.20,.15,.07),trim,s*1.04,1.59,1.82);
    M(box(.045,.035,.16),ch,s*.976,1.15,1.02);
    M(box(.055,.14,2.34),ch,s*.9,.98,-.9);
    M(box(.22,.15,.06),std(0xa12627,{roughness:.43}),s*.69,.75,-2.31);
    for(let i=0;i<5;i++)M(box(.065,.065,.17),y,s*.932,.65,-1.95+i*.48)
  }
  const badge=cg('tow52:name',()=>new THREE.MeshStandardMaterial({roughness:.65,transparent:true,map:canvasTex(256,64,c=>{c.clearRect(0,0,256,64);c.fillStyle='#363b3e';c.fillRect(0,0,256,64);c.fillStyle='#ffd260';c.font='bold 30px Arial';c.textBaseline='middle';c.textAlign='center';c.fillText('ЕВАКУАТОР',128,32)})}));
  const plate=M(new THREE.PlaneGeometry(1.2,.30),badge,0,1.12,2.357);

  for(const s of [-1,1]){M(box(.3,.18,.05),new THREE.MeshBasicMaterial({color:0xfff4d0}),s*.6,1.05,2.36)}
  const lt=new THREE.Sprite(glowMat(0xffa020));lt.scale.setScalar(2.2);lt.position.set(0,2,1.1);g.add(lt);return {g,bk,lt,hook}}
function guardCart(){
  // Compact electric security vehicle: still fits the 2.1m patrol-cart footprint.
  // All components are static except the flashing light; original motion and hit radius stay.
  const g=new THREE.Group(),paint=std(0xe4e6e5,{roughness:.36,metalness:.18}),
    dark=std(0x26323b,{roughness:.72}),glass=std(0x263b4a,{roughness:.16,metalness:.4}),
    blue=std(0x204b79,{roughness:.48}),metal=std(0xa6afb2,{roughness:.48,metalness:.65}),
    tire=std(0x181b1e,{roughness:.96});
  const M=(geo,m,x=0,y=0,z=0)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=true;g.add(a);return a};
  const hull=(id,pts,w,bevel=.035)=>cg('guard52:'+id,()=>{
    const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));s.closePath();
    return new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:2}).translate(0,0,-w/2).rotateY(-Math.PI/2)
  });
  M(hull('lower',[[-1.035,.25],[-1.02,.64],[-.84,.77],[.69,.75],[1.01,.60],[1.035,.29],[.80,.22],[-.80,.22]],1.14),paint);
  M(hull('canopy',[[-.89,.76],[-.78,1.43],[-.48,1.58],[.26,1.55],[.62,1.21],[.79,.76]],1.00,.025),glass);
  M(hull('roof',[[-.79,1.43],[-.5,1.61],[.28,1.58],[.51,1.43],[.38,1.40],[-.79,1.40]],1.045,.025),paint);
  for(const s of [-1,1]){
    M(box(.04,.67,.085),dark,s*.52,1.12,-.12);
    M(box(.05,.46,.085),paint,s*.51,1.30,.52).rotation.x=.46;
    M(box(.045,.15,1.67),blue,s*.606,.50,0);
    M(box(.024,.043,.125),dark,s*.635,.79,-.08);
    M(box(.055,.078,.14),paint,s*.61,1.05,.46);
    for(const z of [-.68,.67]){
      const wh=M(cyl(.255,.255,.17,16),tire,s*.56,.255,z);wh.rotation.z=Math.PI/2;
      const hub=M(cyl(.147,.147,.025,12),metal,s*.654,.255,z);hub.rotation.z=Math.PI/2;
      const cap=M(cyl(.055,.055,.025,8),dark,s*.669,.255,z);cap.rotation.z=Math.PI/2
    }
    M(box(.32,.11,.045),std(0xe4e5cf,{roughness:.35}),s*.36,.56,1.065);
    M(box(.29,.105,.04),std(0xb22e2d,{roughness:.46}),s*.36,.58,-1.067);
  }
  M(box(1.13,.14,.08),dark,0,.32,1.065);
  M(box(1.13,.14,.08),dark,0,.32,-1.065);
  M(box(.45,.09,.04),metal,0,.48,-1.075);
  const mark=cg('guard52:badge',()=>new THREE.MeshStandardMaterial({roughness:.68,transparent:true,map:canvasTex(256,96,c=>{
    c.clearRect(0,0,256,96);c.fillStyle='#244e78';c.fillRect(2,2,252,92);
    c.fillStyle='#f0f3f5';c.textAlign='center';c.textBaseline='middle';c.font='bold 34px Arial';c.fillText('ОХОРОНА',128,45);
    c.fillStyle='#95abc0';c.font='bold 16px Arial';c.fillText('PARKING SERVICE',128,76)
  })}));
  const roofBadge=M(new THREE.PlaneGeometry(.92,.35).rotateX(-Math.PI/2),mark,0,1.62,-.12);
  for(const s of [-1,1]){const badge=M(new THREE.PlaneGeometry(.75,.28),mark,s*.637,.56,-.1);badge.rotation.y=s*Math.PI/2}
  const beaconBase=M(box(.52,.064,.19),dark,0,1.67,-.1);
  const lb=M(box(.48,.105,.15),new THREE.MeshBasicMaterial({color:0x427dca}),0,1.755,-.1);
  // Merge all static parts by material (beacon has its own animated material).
  mergeStatic(g);return {g,lb}
}
function parkMechStart(S){const T=towTruck();T.g.visible=false;S.root.add(T.g);
  const cable=new THREE.Mesh(cg('towCab',()=>new THREE.CylinderGeometry(.04,.04,1,5).translate(0,.5,0).rotateX(Math.PI/2)),std(0x1a1a1a));cable.visible=false;S.root.add(cable);
  S.tow={...T,cable,st:'off',x:0,z:0,a:0,vx:0,vz:0,r:1.05,tgt:null,cd:12,name:'Евакуатор',team:-1,kos:0,parts:[{x:0,z:0,r:1.05,vx:0,vz:0},{x:0,z:0,r:1.05,vx:0,vz:0}]};
  const C=guardCart();S.root.add(C.g);S.guard={...C,u:rnd(0,105),x:0,z:0,vx:0,vz:0,r:.95,name:'Охоронець',team:-1,kos:0}}
// P2 dispatch vehicles follow the authored loop, not the former open central aisle.
function parkGuardPose111(d){
 const x=20.7,z=8,r=3.0,lx=2*(x-r),lz=2*(z-r),a=Math.PI*r/2,total=2*(lx+lz)+4*a;
 d=((d%total)+total)%total;
 const parts=[
 [lx,u=>[-x+r+u,-z]],[a,u=>[x-r+r*Math.sin(u/r),-z+r-r*Math.cos(u/r)]],
 [lz,u=>[x,-z+r+u]],[a,u=>[x-r+r*Math.cos(u/r),z-r+r*Math.sin(u/r)]],
 [lx,u=>[x-r-u,z]],[a,u=>[-x+r-r*Math.sin(u/r),z-r+r*Math.cos(u/r)]],
 [lz,u=>[-x,z-r-u]],[a,u=>[-x+r-r*Math.cos(u/r),-z+r-r*Math.sin(u/r)]]
 ];
 for(const [len,fn] of parts){if(d<=len)return fn(d);d-=len}return [-x+r,-z]
}
function parkTowRoom111(x,z,pad=1.25){
 if(parkSolidDist111(x,z)<pad)return false;
 for(const o of MP.obst)if(o.on!==false&&Math.hypot(x-o.x,z-o.z)<o.r+pad)return false;
 for(const w of MP.walls){if(!w.on||w.curb)continue;const dx=w.x2-w.x1,dz=w.z2-w.z1,L=dx*dx+dz*dz||1,q=clamp(((x-w.x1)*dx+(z-w.z1)*dz)/L,0,1);if(Math.hypot(x-w.x1-q*dx,z-w.z1-q*dz)<w.r+pad)return false}
 return true
}
function parkTowRay111(x,z,a,b,pad=1.25){const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/.75));for(let i=0;i<=n;i++){const t=i/n;if(!parkTowRoom111(x+(a-x)*t,z+(b-z)*t,pad))return false}return true}
const PKTOWCACHE111={map:null,t:-1,points:new Map()};
function towEdgeDir(x,z){
 const cache=PKTOWCACHE111,t=Math.floor(G.T*4);
 if(cache.map!==MP.root.uuid||cache.t!==t){cache.map=MP.root.uuid;cache.t=t;cache.points.clear()}
 const key=Math.round(x*2)+','+Math.round(z*2);if(cache.points.has(key))return cache.points.get(key);
 const dirs=[];for(let i=0;i<16;i++){const a=i/16*Math.PI*2,ex=Math.sin(a),ez=Math.cos(a);for(let d=1;d<PKX+PKZ;d+=.5)if(parkEdge(x+ex*d,z+ez*d)<0){dirs.push([ex,ez,d]);break}}
 dirs.sort((a,b)=>a[2]-b[2]);const best=dirs.find(([ex,ez,d])=>parkTowRay111(x,z,x+ex*(d+2),z+ez*(d+2),1.35))||null;
 cache.points.set(key,best);return best
}
function towDrive(R,tx,tz,sp,dt,back){const dx=tx-R.x,dz=tz-R.z,d=Math.hypot(dx,dz);if(d<.15){R.vx=R.vz=0;return d}
  let ux=dx/d,uz=dz/d;// steer around columns and pillars
  for(const o of MP.obst){if(!o.on)continue;const ox=R.x-o.x,oz=R.z-o.z,od=Math.hypot(ox,oz);if(od<o.r+2.2){const k=(o.r+2.2-od)/2.2*1.6;ux+=ox/od*k;uz+=oz/od*k}}
  const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;const v=Math.min(sp,d*2.5);R.vx=ux*v;R.vz=uz*v;const nx=R.x+R.vx*dt,nz=R.z+R.vz*dt;if(parkTowRoom111(nx,nz,1.12)){R.x=nx;R.z=nz}else R.vx=R.vz=0;
  const ta=back?Math.atan2(-ux,-uz):Math.atan2(ux,uz);R.a+=wrap(ta-R.a)*Math.min(1,dt*4);return d}
function parkMechUpdate(S,dt){const R=S.tow,live=G.state==='play',t=G.T;
  // who has been standing still for long
  for(const c of G.cars){if(!c.alive||c.falling||c.air){c.stillT=0;continue}c.stillT=Math.hypot(c.vx,c.vz)<1.3?(c.stillT||0)+dt:Math.max(0,(c.stillT||0)-dt*2)}
  R.cd-=dt;
  if(R.st==='off'&&live&&R.cd<=0){const c=G.cars.filter(c=>c.alive&&!c.falling&&c.stillT>TOW.still&&towEdgeDir(c.x,c.z)).sort((a,b)=>b.stillT-a.stillT)[0];
    if(c){const e=towEdgeDir(c.x,c.z);// drive in from the solid edge point farthest from the drop
      let s=null,bd=-1;for(let i=0;i<24;i++){const a=i/24*Math.PI*2,x=clamp(Math.sin(a)*36,-PKX+.8,PKX-.8),z=clamp(Math.cos(a)*36,-PKZ+.8,PKZ-.8);if(parkEdge(x*.97,z*.97)<.3)continue;const d=-(x*e[0]+z*e[1]);if(d>bd&&parkTowRay111(x*1.25,z*1.25,c.x-e[0]*TOW.len,c.z-e[1]*TOW.len,1.35)){bd=d;s=[x,z]}}
      if(s){R.tgt=c;R.st='in';R.x=s[0]*1.25;R.z=s[1]*1.25;R.a=Math.atan2(c.x-R.x,c.z-R.z);R.g.visible=true;R.t=0;feed('🚛 Евакуатор виїхав');if(c.player){flash('🚛 Евакуатор їде по тебе! Рушай!',1.6,true);buzz(40)}else if(Math.random()<.6)say(c,'Ой, евакуатор!')}}}
  if(R.st!=='off'){R.t+=dt;const c=R.tgt;
    if(R.st==='in'){const ok=c&&c.alive&&!c.falling&&R.t<13;const e=ok&&towEdgeDir(c.x,c.z);
      if(!ok||!e||c.stillT<.2&&R.t>1.5&&Math.hypot(c.vx,c.vz)>3){R.st='out';R.tgt=null}
      else{const px=c.x-e[0]*TOW.len,pz=c.z-e[1]*TOW.len,d=towDrive(R,px,pz,TOW.sp,dt);if(d<.6){R.a+=wrap(Math.atan2(-e[0],-e[1])-R.a)*Math.min(1,dt*5);if(Math.abs(wrap(Math.atan2(-e[0],-e[1])-R.a))<.12){R.st='tow';R.e=e;R.t=0;SFXP.beep();if(c.player){flash('🪝 Тебе зачепили! Тисни ТАРАН!',1.4,true);buzz(80)}}}}}
    else if(R.st==='tow'){const ok=c&&c.alive&&!c.falling;
      if(!ok||c.dashT>.25||R.t>9||!parkTowRay111(R.x,R.z,R.x+R.e[0]*4,R.z+R.e[1]*4,1.25)){if(ok&&c.dashT>.25){c.vx-=R.e[0]*4;c.vz-=R.e[1]*4;sparks(c.x,c.z,8);if(c.player)flash('Вирвався!',.8,true)}R.st='out';R.tgt=null;R.cd=TOW.rest}
      else{const e=R.e;R.vx=e[0]*TOW.drag;R.vz=e[1]*TOW.drag;R.x+=R.vx*dt;R.z+=R.vz*dt;R.a=Math.atan2(-e[0],-e[1]);
        const hx=R.x+e[0]*2.7,hz=R.z+e[1]*2.7,cx=hx+e[0]*c.hl,cz=hz+e[1]*c.hl;c.x+=(cx-c.x)*Math.min(1,dt*8);c.z+=(cz-c.z)*Math.min(1,dt*8);c.vx=R.vx;c.vz=R.vz;c.w*=.8;c.hitBy=R;c.hitAt=G.T;
        if(Math.random()<dt*6)sparks(hx,hz,1);
        if(parkEdge(c.x+e[0]*c.hl,c.z+e[1]*c.hl)<-.2){c.vx=e[0]*9;c.vz=e[1]*9;R.st='out';R.tgt=null;R.cd=TOW.rest;if(G.player&&Math.hypot(G.player.x-c.x,G.player.z-c.z)<16)SFX.crash(8,false)}}}
    else if(R.st==='out'){const e=towEdgeDir(R.x,R.z)||[Math.sign(R.x)||1,0,20];const ex=-R.x,ez=-R.z;// leave through the nearest outer side
      const tx=Math.abs(R.x)/PKX>Math.abs(R.z)/PKZ?Math.sign(R.x)*(PKX+6):R.x,tz=Math.abs(R.x)/PKX>Math.abs(R.z)/PKZ?R.z:Math.sign(R.z)*(PKZ+6);towDrive(R,tx,tz,TOW.sp,dt);
      if(Math.abs(R.x)>PKX+3||Math.abs(R.z)>PKZ+3||R.t>27){R.st='off';R.g.visible=false;R.cd=Math.max(R.cd,TOW.rest)}}
    R.g.position.set(R.x,0,R.z);R.g.rotation.y=R.a;R.lt.material.opacity=Math.sin(t*14)>0?1:.25;R.bk.material.color.setHex(Math.sin(t*14)>0?0xffb020:0x7a4a00);
    const fx=Math.sin(R.a),fz=Math.cos(R.a);R.parts[0].x=R.x+fx*1.1;R.parts[0].z=R.z+fz*1.1;R.parts[1].x=R.x-fx*1.1;R.parts[1].z=R.z-fz*1.1;for(const p of R.parts){p.vx=R.vx;p.vz=R.vz}
    if(R.st==='tow'&&c){const hx=R.x-fx*2.6,hz=R.z-fz*2.6,dx=c.x-hx,dz=c.z-hz,l=Math.hypot(dx,dz);R.cable.visible=true;R.cable.position.set(hx,.95,hz);R.cable.scale.set(1,1,Math.max(.1,l*.6));R.cable.lookAt(c.x,.5,c.z)}else R.cable.visible=false}
  // guard cart: loop around the central aisle, the light on the roof flashes
  const Q=S.guard;if(Q){Q.u+=dt*6.2;const [x,z]=parkGuardPose111(Q.u),[nx,nz]=parkGuardPose111(Q.u+.32);
    const ok=parkEdge(x,z,1)>.5;Q.vx=(x-Q.x)/dt;Q.vz=(z-Q.z)/dt;if(Math.hypot(Q.vx,Q.vz)>20){Q.vx=Q.vz=0}Q.x=x;Q.z=z;Q.on=ok;Q.g.visible=ok;Q.g.position.set(x,0,z);Q.g.rotation.y=Math.atan2(nx-x,nz-z);Q.lb.material.color.setHex(Math.sin(t*10)>0?0x2a6aff:0xff2a2a);
    if(ok&&live&&Math.random()<dt*.08){const p=G.cars.find(c=>c.alive&&!c.falling&&Math.hypot(c.x-x,c.z-z)<4);if(p&&!p.player)say(p,['Охорона!','Та я просто паркуюсь!','Не свисти!'][(Math.random()*3)|0])}}}
// collisions with the truck and the cart, and bots fleeing the truck
function parkMechHit(S,c){const R=S.tow;if(R&&R.st!=='off'&&c!==R.tgt)for(const p of R.parts){const v=circleHit(c,p,p.vx,p.vz,.5);if(v>2){c.hitBy=R;c.hitAt=G.T;damage(c,v*.35,R)}}
  const Q=S.guard;if(Q&&Q.on){const v=circleHit(c,Q,Q.vx,Q.vz,.6);if(v>2){c.hitBy=Q;c.hitAt=G.T;damage(c,v*.3,Q);if(c.player&&v>4)SFXP.alarm()}}}
function parkSeek(c){const R=MP.tow;if(!R||R.tgt!==c)return null;const dx=c.x-R.x,dz=c.z-R.z,d=Math.hypot(dx,dz)||1;const e=towEdgeDir(c.x,c.z)||[0,0];let ix=-e[0]+dz/d*.4,iz=-e[1]-dx/d*.4;const l=Math.hypot(ix,iz)||1;return [ix/l,iz/l,R.st==='tow'&&R.t>1.6&&c.dashCd<=0&&Math.random()<.05]}
// ---------- BEACH: tsunami every 30 s from one side; hide in the lee of a sand castle ----------
const TSU={first:20,every:30,sp:17,start:70,W:150};
// A wide rolling breaker that shares the ocean's turquoise palette and world-space
// ripple pattern. The front is still at local x=0, matching the existing collision.
function tsuGeo(){
  const profile=[[-15,.13],[-12,.18],[-9,.36],[-6.8,.82],[-4.8,1.43],[-3.0,2.25],[-1.85,3.04],[-1.0,3.63],[-.44,3.74],[.04,3.42],[.32,2.63],[.42,1.42],[.40,.16]],N=88,K=profile.length;
  const vertices=[],ix=[];
  for(let j=0;j<=N;j++){
    const z=(j/N-.5)*TSU.W;
    for(const [x,y] of profile)vertices.push(x,y,z);
    if(j<N)for(let k=0;k<K-1;k++){const a=j*K+k,b=a+K;ix.push(a,b,a+1,a+1,b,b+1)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(ix);geo.computeVertexNormals();return geo
}
function waveMaterial(u,wash=false){
  const vertex=`uniform float uT;varying vec3 vL,vP,vN;varying vec2 vW;
  void main(){vec3 p=position;vL=position;
    ${wash?'':'float tip=smoothstep(.18,2.4,p.y),edge=1.-smoothstep(53.,74.,abs(p.z));float pulse=sin(p.z*.24-uT*2.7)*.14+sin(p.z*.67+uT*3.1)*.08;p.y=.15+(p.y-.15)*edge*(1.+pulse*tip);p.x+=tip*(.46*sin(p.z*.18+uT*2.)+.18*sin(p.z*.7-uT*3.2));'}
    vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vW=w.xz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;
  }`;
  const fragment=`uniform float uT,uA,uB;varying vec3 vL,vP,vN;varying vec2 vW;${GLSL_NOISE}
    void main(){
      vec2 p=vW;vec2 qn=vec2(p.x/uA,p.y/uB);float qt=atan(qn.y,qn.x);
      float q=length(qn)/(1.+.11*sin(2.*qt+.7)+.08*cos(3.*qt-.4)+.05*sin(5.*qt+1.3));
      float n1=fbm(p*.18+vec2(uT*.08,uT*.05)),n2=fbm(p*.35-vec2(uT*.06,-uT*.09)),h=n1*.6+n2*.4;
      float longitudinal=1.-smoothstep(53.,74.,abs(vL.z));
      ${wash?`
      float trail=smoothstep(-14.8,-7.,vL.x)*(1.-smoothstep(-2.,.4,vL.x));
      float shore=(1.-smoothstep(.97,1.075,q));float foam=smoothstep(.30,.64,1.-cell(p*.43+vec2(uT*.4,-uT*.13)).x)*smoothstep(.28,.65,n2);
      vec3 col=mix(vec3(.33,.67,.64),vec3(.88,.96,.93),foam*.78);
      gl_FragColor=vec4(col,trail*shore*longitudinal*(.10+foam*.29));
      `:`
      float depth=smoothstep(1.1,2.6,q);
      vec3 col=mix(vec3(.27,.69,.65),vec3(.035,.22,.33),depth);
      vec3 V=normalize(cameraPosition-vP);
      vec3 N=normalize(vN+vec3((n1-.5)*.24,0.,(n2-.5)*.22));
      float fres=pow(1.-max(dot(N,V),0.),3.);
      float spec=pow(max(dot(reflect(-normalize(vec3(-.5,.8,.35)),N),V),0.),100.)*.64;
      float chop=vn(p*vec2(4.,15.)+vec2(.6,-.9)*uT);
      float crest=smoothstep(2.22,3.52,vL.y),front=clamp(1.+vL.x*.26,0.,1.);
      float bubbly=smoothstep(.24,.68,fbm(vec2(vL.z*.47+uT*.22,vL.x*1.25-uT*.65)));
      float fleck=smoothstep(.50,.83,1.-cell(vec2(vL.z*.75,vL.x*1.6)+uT*.35).x);
      float foam=max(crest*(.26+.57*bubbly),front*smoothstep(.52,.86,h)*.47)+fleck*crest*.25;
      col*=.85+h*.35;col+=vec3(.7,.85,1.)*fres*.25;
      col=mix(col,vec3(.68,.77,.8),.07+fres*.28);col+=(chop-.5)*.064+spec*(.4+chop);
      col=mix(col,vec3(.89,.97,.94),clamp(foam,0.,.95));
      float overSand=1.-smoothstep(.97,1.10,q);float wetEdge=smoothstep(.68,2.25,vL.y);float alpha=mix(.76,.88,crest)*longitudinal*mix(1.,.04+.9*wetEdge,overSand);
      gl_FragColor=vec4(col,alpha);
      `}
    }`;
  return new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,depthWrite:!wash,vertexShader:vertex,fragmentShader:fragment})
}
function beachStart(S){const g=new THREE.Group();g.visible=false;S.root.add(g);
  const u={uT:{value:0},uA:{value:BA},uB:{value:BB}};
  const w=new THREE.Mesh(cg('tsuRolling53',tsuGeo),waveMaterial(u));w.renderOrder=1;g.add(w);
  const wash=new THREE.Mesh(cg('tsuWash53',()=>new THREE.PlaneGeometry(15.2,TSU.W,1,1).rotateX(-Math.PI/2).translate(-7.3,1.085,0)),waveMaterial(u,true));
  wash.renderOrder=0;g.add(wash);
  // Visual shelter lane exactly matches tsuLee(): +/-1.75 laterally,
  // -0.3 to 5.6 behind cover. Clip the decal to the real land border;
  // static-safe-zone red wall remains independent of the wave.
  const lee=new THREE.ShaderMaterial({uniforms:{uA:u.uA,uB:u.uB,uAlpha:{value:0}},transparent:true,depthWrite:false,blending:THREE.NormalBlending,
    vertexShader:`varying vec2 vUV,vWorld;void main(){vUV=uv;vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`uniform float uA,uB,uAlpha;varying vec2 vUV,vWorld;void main(){vec2 q=vWorld/vec2(uA,uB);float a=atan(q.y,q.x);float r=1.+.11*sin(2.*a+.7)+.08*cos(3.*a-.4)+.05*sin(5.*a+1.3);if(length(q)>r)discard;
      float rear=1.-vUV.y;float side=abs(vUV.x-.5)*2.;float fade=smoothstep(0.,.07,rear)*(1.-smoothstep(.88,1.,rear))*(1.-smoothstep(.90,1.,side));
      float rim=smoothstep(.77,.90,side);float arrow=1.-smoothstep(.065,.13,abs(fract(rear*3.1-vUV.x*.34)-.5));
      float alpha=uAlpha*fade*(.60+.35*rim+.25*arrow);gl_FragColor=vec4(mix(vec3(.015,.35,.37),vec3(.34,1.,.92),max(rim,arrow*.72)),alpha);}`});
  const zones=S.obst.map(o=>{const m=new THREE.Mesh(cg('tsuLee114',()=>new THREE.PlaneGeometry(3.5,5.9).rotateX(-Math.PI/2).translate(0,0,2.65)),lee);m.position.set(o.x,.043,o.z);m.renderOrder=-1;m.visible=false;S.root.add(m);return {o,m}});
  S.tsu={g,t:TSU.first,on:false,s:0,dx:1,dz:0,id:0,lee,zones,u,sprayAcc:0}}
// how deep in the lee of a castle a point is (wave travels along d)
function tsuLee(S,x,z){const T=S.tsu;for(const o of S.obst){if(!o.on)continue;const rx=x-o.x,rz=z-o.z,al=rx*T.dx+rz*T.dz,lat=Math.abs(-rx*T.dz+rz*T.dx);if(al>-.3&&al<5.6&&lat<1.75)return o}return null}
function beachUpdate(S,dt){const T=S.tsu,live=G.state==='play';
  if(!T.on){if(!live)return;T.t-=dt;if(T.t>0)return;
    const a=Math.floor(Math.random()*4)*Math.PI/2+rnd(-.35,.35);T.dx=Math.sin(a);T.dz=Math.cos(a);T.s=-TSU.start;T.on=true;T.id++;T.t=TSU.every;T.warn=1;
    T.g.visible=true;T.g.rotation.y=Math.atan2(-T.dz,T.dx);
    for(const {o,m} of T.zones){m.visible=!!o.on;m.rotation.y=Math.atan2(T.dx,T.dz)}
    const dirN=Math.abs(T.dz)>Math.abs(T.dx)?(T.dz>0?'півночі':'півдня'):(T.dx>0?'заходу':'сходу');
    flash('🌊 Цунамі! Ховайся за замок',1.8,true);feed(`🌊 Хвиля з ${dirN}`);if(G.player)buzz(30)}
  T.s+=TSU.sp*dt;T.g.position.set(T.dx*T.s,-1.05,T.dz*T.s);
  const front=T.s,k=S.k;T.lee.uniforms.uAlpha.value=front<0?.54+.08*Math.sin(G.T*5):Math.max(.16,.62-front*.017);
  for(const {o,m} of T.zones){m.position.set(o.x,.043,o.z);m.visible=!!o.on}
  T.u.uT.value=beachWater?beachWater.uT.value:G.T;T.u.uA.value=BA*k;T.u.uB.value=BB*k;
  // Fine sea spray (white foam rather than generic smoke); time-based emission
  // remains the same on 30/60fps and uses far fewer transient sprites.
  if(front>-28&&front<28){
    T.sprayAcc+=dt*28;
    const foamM=cg('tsuSpray53',()=>new THREE.SpriteMaterial({map:canvasTex(64,64,c=>{
      const R=surfaceSeed('tsu:spray');for(let i=0;i<13;i++){const x=18+R()*28,y=18+R()*28,r=3+R()*13,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(239,252,250,.60)');g.addColorStop(1,'rgba(239,252,250,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
    }),transparent:true,opacity:.66,depthWrite:false}));
    while(T.sprayAcc>=1){T.sprayAcc-=1;const l=rnd(-26,26);spawn('spr',foamM,T.dx*(front-.7)-T.dz*l,2.4+rnd(-.3,.24),T.dz*(front-.7)+T.dx*l,T.dx*rnd(2,5),rnd(1.4,3.5),T.dz*rnd(2,5),rnd(.37,.72),{g:-7,s:rnd(.4,.9),grow:.65,fade:true})}
  }else T.sprayAcc=0;
  if(G.player&&!T.snd&&front>-30){T.snd=1;SFX.boom()}
  for(const c of G.cars){if(!c.alive||c.falling)continue;const cs=c.x*T.dx+c.z*T.dz,b=front-cs;if(b<-.3||b>9)continue;
    const o=tsuLee(S,c.x,c.z);if(o){if(c.tsuId!==T.id&&c.player){c.tsuId=T.id;flash('🏰 Сховався!',.8,true)}continue}
    const m=Math.sqrt(c.m||1.5),f=b<2.2?1:.35;c.vx+=T.dx*24*f/m*dt*3;c.vz+=T.dz*24*f/m*dt*3;c.slip=Math.max(c.slip||0,.6);
    if(c.tsuId!==T.id){c.tsuId=T.id;c.vx+=T.dx*7/m;c.vz+=T.dz*7/m;c.w+=rnd(-2,2);if(c.player){shake=Math.max(shake,.35);buzz(60)}}}
  if(S.props)for(const p of S.props){if(p.dead||p.fall)continue;const b=front-(p.x*T.dx+p.z*T.dz);if(b>-.3&&b<4&&!tsuLee(S,p.x,p.z)){const wk=clamp(.5/p.m,.25,2.5);p.vx=(p.vx||0)+T.dx*30*wk*dt;p.vz=(p.vz||0)+T.dz*30*wk*dt}}
  if(T.s>TSU.start){T.on=false;T.g.visible=false;T.snd=0;for(const z of T.zones)z.m.visible=false}}
// bots: when a wave is coming, run to the lee of the nearest castle
function beachSeek(c){const S=MP,T=S.tsu;if(!T||!T.on)return null;const cs=c.x*T.dx+c.z*T.dz;if(T.s-cs>0)return null;const eta=(cs-T.s)/TSU.sp;if(eta>4.5)return null;
  if(tsuLee(S,c.x,c.z))return [-T.dx*.25,-T.dz*.25];let best=null,bd=1e9;for(const o of S.obst){if(!o.on)continue;const px=o.x+T.dx*2,pz=o.z+T.dz*2,d=Math.hypot(px-c.x,pz-c.z);if(d<bd){bd=d;best=[px,pz]}}
  if(!best||bd>eta*11+2)return [-T.dx,-T.dz];const l=bd||1;return [(best[0]-c.x)/l,(best[1]-c.z)/l]}
// ---------- CRATER: volcano eruption (lava bombs with a warning shadow, cracks of lava for 10 s) ----------
const crackTex=canvasTex(256,256,(x,w,h)=>{const g=x.createRadialGradient(128,128,10,128,128,128);g.addColorStop(0,'rgba(20,8,6,.95)');g.addColorStop(.55,'rgba(30,12,8,.75)');g.addColorStop(1,'rgba(30,12,8,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  const line=(lw,col)=>{x.strokeStyle=col;x.lineWidth=lw;x.lineCap='round';x.lineJoin='round';for(let i=0;i<9;i++){let a=i/9*6.283+rnd(-.25,.25),r=8,px=128,py=128;x.beginPath();x.moveTo(px,py);
    while(r<112){r+=rnd(9,16);a+=rnd(-.35,.35);px=128+Math.cos(a)*r;py=128+Math.sin(a)*r;x.lineTo(px,py)}x.stroke()}};
  const st=Math.random;let s=7;Math.random=()=>((s=s*16807%2147483647)/2147483647);line(9,'rgba(255,80,10,.55)');s=7;line(4,'#ffb030');s=7;line(1.5,'#fff2a0');Math.random=st;
  const c=x.createRadialGradient(128,128,0,128,128,34);c.addColorStop(0,'#fff0a0');c.addColorStop(.5,'rgba(255,120,20,.9)');c.addColorStop(1,'rgba(255,60,0,0)');x.fillStyle=c;x.fillRect(0,0,w,h)});
const CR={first:18,gap:[6.5,9],R:2.7,crack:1.7,life:10};
function craterStart(S){S.cr={t:CR.first,b:[],k:[],n:0};const R=S.cr;
  R.shM=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.5,depthWrite:false});
  R.rgM=new THREE.MeshBasicMaterial({color:0xff3010,transparent:true,opacity:.8,depthWrite:false});
  R.rockM=new THREE.MeshStandardMaterial({color:0x2a1a16,roughness:1,emissive:0xff4a10,emissiveIntensity:.9});
  R.ckM=new THREE.MeshBasicMaterial({map:crackTex,transparent:true,depthWrite:false});
  R.gwM=glowMat(0xff6a20)}
function crBomb(S,x,z,delay){const R=S.cr,g=new THREE.Group();g.position.set(x,0,z);S.root.add(g);
  const sh=new THREE.Mesh(cg('crSh',()=>new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2)),R.shM.clone());sh.position.y=.06;sh.renderOrder=-1;g.add(sh);
  const rg=new THREE.Mesh(cg('crRg',()=>new THREE.RingGeometry(.9,1,40).rotateX(-Math.PI/2)),R.rgM.clone());rg.position.y=.07;rg.scale.setScalar(CR.R);g.add(rg);
  const rk=new THREE.Mesh(cg('crRk',()=>new THREE.DodecahedronGeometry(.75,0)),R.rockM);const gl=new THREE.Sprite(R.gwM);gl.scale.setScalar(3.2);rk.add(gl);S.root.add(rk);
  const T=1.8+(delay||0);R.b.push({x,z,g,sh,rg,rk,t:0,T,ox:x*.4+rnd(-6,6),oz:z*.4-26})}
function crImpact(S,B){const R=S.cr,{x,z}=B;S.root.remove(B.g);S.root.remove(B.rk);
  const near=G.player&&Math.hypot(G.player.x-x,G.player.z-z)<16;SFX.crash(14,!near);if(near){SFX.boom();shake=Math.max(shake,Math.hypot(G.player.x-x,G.player.z-z)<5?.55:.3);buzz(40)}
  for(let i=0;i<16;i++)spawn(pGeo.cube,pMat.spark,x,.6,z,rnd(-8,8),rnd(5,12),rnd(-8,8),rnd(.5,1));for(let i=0;i<5;i++)puff(x+rnd(-1,1),.5,z+rnd(-1,1),1.3,true);
  for(const c of G.cars){if(!c.alive||c.falling)continue;const dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz);if(d>CR.R+c.hl*.5)continue;const f=1-Math.min(1,d/(CR.R+c.hl*.5)),k=(5+11*f)/Math.sqrt(c.m||1.5),ux=d>.05?dx/d:Math.sin(c.a),uz=d>.05?dz/d:Math.cos(c.a);
    c.vx+=ux*k;c.vz+=uz*k;c.w+=rnd(-4,4)*f;c.slip=Math.max(c.slip||0,1);if(f>.35&&!c.air){c.air=true;c.vy=4+5*f;c.y=Math.max(c.y,.05)}damage(c,8+18*f,null,'fire');c.burnT=.8;c.hitAt=G.T;if(c.player){buzz(60);flash('🌋 Лавова бомба!',.9,true)}}
  if(S.props)for(const q of S.props){if(q.dead||q.fall)continue;const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,dz)||1;if(d>CR.R+1)continue;const f=(1-d/(CR.R+1))*clamp(.5/q.m,.2,2.2);q.vx+=dx/d*f*14;q.vz+=dz/d*f*14;q.vy+=f*9;if(q.kind==='xbarrel'&&!q.fuse)q.fuse=.3}
  const m=new THREE.Mesh(cg('crCk',()=>new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2)),R.ckM.clone());m.position.set(x,.05,z);m.rotation.y=rnd(0,6.283);m.scale.setScalar(.2);m.renderOrder=-1;S.root.add(m);
  const gl=new THREE.Sprite(R.gwM.clone());gl.position.set(x,.6,z);gl.scale.setScalar(CR.crack*3);S.root.add(gl);
  const K={x,z,m,gl,t:0,r:CR.crack,on:true,d:(px,pz)=>Math.hypot(px-x,pz-z)-K.r*.85};S.haz=S.haz||[];S.haz.push(K);R.k.push(K)}
function crTarget(S){// aim near a car (often the leader or the player), never over the edge
  const live=G.cars.filter(c=>c.alive&&!c.falling);const c=live.length?live[(Math.random()*live.length)|0]:null;
  for(let n=0;n<14;n++){let x,z;if(c&&n<9){const a=rnd(0,6.283),r=rnd(0,3.2);x=c.x+c.vx*.9+Math.sin(a)*r;z=c.z+c.vz*.9+Math.cos(a)*r}else{const q=randomSpot();if(!q)continue;[x,z]=q}
    if(mapEdge(S.map,S.k,x,z)>1.2&&!S.cr.b.some(b=>Math.hypot(b.x-x,b.z-z)<3.5)&&!S.cr.k.some(k=>Math.hypot(k.x-x,k.z-z)<2.6))return [x,z]}return null}
function craterUpdate(S,dt){const R=S.cr,live=G.state==='play';
  if(live){R.t-=dt;if(R.t<=0){const late=G.T>70?1:0,n=1+(Math.random()<.55?1:0)+late;R.t=rnd(...CR.gap)-late*1.5;
    if(R.n===0){flash('🌋 Вулкан прокинувся!',1.4,true);feed('🌋 Виверження: тікай від тіней')}R.n++;
    for(let i=0;i<n;i++){const q=crTarget(S);if(q)crBomb(S,q[0],q[1],i*.45)}}}
  for(let i=R.b.length-1;i>=0;i--){const B=R.b[i];B.t+=dt;const u=Math.min(1,B.t/B.T),s=CR.R*(.35+.65*u);
    B.sh.scale.setScalar(s);B.sh.material.opacity=.15+.5*u;B.rg.material.opacity=.4+.5*Math.abs(Math.sin(B.t*(6+u*10)));
    const v=Math.max(0,(B.t-(B.T-1.5))/1.5);B.rk.visible=v>0;B.rk.position.set(B.ox+(B.x-B.ox)*v,.4+26*(1-v*v),B.oz+(B.z-B.oz)*v);B.rk.rotation.x+=dt*5;B.rk.rotation.z+=dt*3;
    if(v>0&&Math.random()<dt*20)puff(B.rk.position.x,B.rk.position.y,B.rk.position.z,.7,true);
    if(B.t>=B.T){R.b.splice(i,1);crImpact(S,B)}}
  for(let i=R.k.length-1;i>=0;i--){const K=R.k[i];K.t+=dt;const grow=Math.min(1,K.t/.25),fade=Math.max(0,Math.min(1,(CR.life-K.t)/1.5));K.r=CR.crack*grow*(.4+.6*fade);
    K.m.scale.setScalar(CR.crack*1.3*grow);K.m.material.opacity=fade;K.gl.material.opacity=fade*(.6+.25*Math.sin(G.T*5+K.x));K.on=fade>.3;
    if(K.on&&live)for(const c of G.cars)if(c.alive&&!c.falling&&!c.air&&Math.hypot(c.x-K.x,c.z-K.z)<K.r+.3){damage(c,30*dt,null,'fire');c.burnT=.5;if(Math.random()<dt*8)puff(c.x,.4,c.z,.6,true)}
    if(Math.random()<dt*2*fade)spawn(pGeo.cube,pMat.spark,K.x+rnd(-1,1),.2,K.z+rnd(-1,1),rnd(-1,1),rnd(2,4),rnd(-1,1),.6);
    if(K.t>CR.life){S.root.remove(K.m);S.root.remove(K.gl);R.k.splice(i,1);S.haz.splice(S.haz.indexOf(K),1)}}}
// One shared vertex-colour mesh per toy design. Doors face the track.
function playPiece(kind){
  return cg('town:'+kind,()=>{
    const parts=[],cream=0xe6d7b8,red=0xb84d45,gold=0xd4a24d,sea=0x699e8b,blue=0x567da9,ink=0x344653,sky=0x91bbc3;
    const add=(g,c,...p)=>parts.push([g,new THREE.Color(c),M4(...p)]);
    const B=(c,w,h,d,...p)=>add(box(w,h,d),c,...p);
    const D=(c,r,h,...p)=>add(cyl(r,r,h,16),c,...p);
    const cone=(c,r,h,...p)=>add(cyl(.04,r,h,16),c,...p);
    if(kind==='plane'){
      D(gold,.225,1.35,0,.39,0,Math.PI/2);
      B(red,2.14,.095,.43,0,.4,.12);B(red,.92,.07,.29,0,.44,-.67);
      B(red,.085,.45,.27,0,.59,-.61,-.3);
      D(blue,.19,.28,0,.52,-.03,Math.PI/2);
      D(red,.185,.135,0,.39,.72,Math.PI/2);
      B(ink,.79,.07,.048,0,.39,.81,0,0,.45);
      D(cream,.072,.089,0,.39,.84,Math.PI/2);
      for(const s of [-1,1]){
        B(cream,.105,.1,.44,s*.83,.4,.12);
        D(ink,.148,.108,s*.25,.148,.22,0,0,Math.PI/2);
      }
    }else if(kind==='bot'){
      B(sea,.84,.73,.56,0,.77,0);B(ink,.54,.24,.46,0,1.16,0);
      B(cream,1.02,.58,.64,0,1.48,0);B(ink,.84,.39,.055,0,1.5,.326);
      B(ink,.055,.26,.055,0,1.89,0);D(red,.1,.136,0,2.047,0);
      B(gold,.57,.29,.06,0,.8,.29);
      for(const s of [-1,1]){
        B(ink,.25,.32,.32,s*.225,.31,0);B(red,.36,.19,.59,s*.225,.095,.08);
        D(blue,.142,.135,s*.55,1.48,0,0,0,Math.PI/2);
        B(cream,.196,.5,.27,s*.54,.875,0,0,0,s*.14);
        B(red,.25,.22,.33,s*.58,.56,0);
        D(sky,.093,.05,s*.212,1.5,.365,Math.PI/2);
        D(red,.055,.047,s*.139,.8,.341,Math.PI/2);
      }
    }else if(kind==='pine'){
      D(0xb46735,.33,1.15,0,.575,0);D(0x29866b,.84,.18,0,.09,0);
      for(let j=0;j<3;j++)cone([0x087864,0x24af77,0x87ce53][j],1.02-.17*j,1.32,0,1.25+j*.63,0);
    }else{
      const shop=kind==='shop',station=kind==='station',castle=kind==='castle';
      const wall=castle?0x9eabc5:station?0xd19668:shop?0x83a99b:0xe0bb73;
      const roof=station?0x174e84:castle?0x734dd8:red;
      B(cream,2.65,.18,2.22,0,.09,0);B(wall,2.45,1.68,2,0,1,0);
      B(cream,2.54,.12,2.08,0,1.79,0);
      if(castle){
        for(const s of [-1,1]){
          D(cream,.42,2.21,s*.96,1.105,.69);
          D(roof,.47,.16,s*.96,2.18,.69);cone(red,.55,.92,s*.96,2.71,.69);
          B(ink,.147,.45,.06,s*.96,1.68,1.11);
        }
        for(let i=-2;i<=2;i++)B(wall,.31,.38,1.98,i*.53,1.98,0);
        B(ink,.057,1.12,.057,0,2.65,0);B(gold,.64,.34,.075,.32,3.04,0);
      }else{
        const shape=new THREE.Shape();shape.moveTo(-1.23,0);shape.lineTo(1.23,0);shape.lineTo(0,.81);shape.closePath();
        add(new THREE.ExtrudeGeometry(shape,{depth:2,bevelEnabled:false}),wall,0,1.84,-1);
        for(const s of [-1,1]){
          B(roof,1.72,.16,2.42,s*.69,2.265,0,0,0,-s*.58);
          B(cream,.092,1.56,.09,s*1.18,1,.997);
        }
        B(roof,.19,.16,2.44,0,2.71,0);
        B(0xa44232,.37,.87,.38,.72,2.45,-.49);B(cream,.46,.115,.47,.72,2.9,-.49);
        D(ink,.272,.08,0,2.12,1.02,Math.PI/2);
        D(station?cream:sky,.213,.09,0,2.12,1.04,Math.PI/2);
        if(station){
          B(ink,.036,.158,.03,0,2.19,1.1);B(ink,.132,.036,.03,.056,2.12,1.1);
          B(blue,2.64,.11,.5,0,1.68,1.18,.15);
        }
      }
      for(const s of [-1,1]){
        if(!castle){
          B(cream,.56,.67,.08,s*.784,1,1.01);B(blue,.443,.546,.06,s*.784,1,1.062);
          B(cream,.045,.58,.027,s*.784,1,1.098);B(cream,.46,.044,.027,s*.784,1,1.098);
        }
        for(const z of [-.47,.47]){
          B(cream,.065,.69,.59,s*1.23,1,z);B(ink,.073,.55,.46,s*1.24,1,z);
          B(sky,.08,.43,.34,s*1.251,1,z);
        }
      }
      for(const s of [-1,1]){
        B(cream,.72,1.31,.1,0,.81,s*1.01);B(castle?0x994636:blue,.56,1.23,.1,0,.77,s*1.04);
        D(gold,.066,.096,.18,.77,s*1.099,Math.PI/2);
      }
      if(shop)for(let j=-4;j<=4;j++){
        B(j%2?cream:red,.28,.09,.66,j*.28,1.625,1.24,.32);
        B(j%2?cream:red,.28,.165,.074,j*.28,1.46,1.54);
      }
    }
    return vcMerge(parts);
  });
}
// Motorized toy bumper carousel: the two rubber-tipped arms have exactly the
// existing spinner hull (length adapts to shrink, width below 2*.36). Hub
// radius is .72, inside the original .75 physical post. Lighting/shrink and
// multiplayer state still use the same spinner angle, speed and warning.
function toyCarousel89(g){
 const P=[],Q=[];
 function add(list,geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
  list.push([geo,new THREE.Color(color),m])
 }
 const box1=box(1,1,1),cylinder=cyl(1,1,1,18),ell=cg('carousel89-oval',()=>new THREE.SphereGeometry(1,16,10)),round=cyl(1,1,1,12);
 const blue=0x346ab0,orange=0xe6a13a,plastic=0xd6e3e3,dark=0x2d3e4c,rubber=0x343b40;
 // Colored injection-moulded motor housing, circular base and raised rim.
 add(P,cylinder,dark,0,.065,0,.72,.13,.72);
 add(P,cylinder,orange,0,.15,0,.69,.08,.69);
 add(P,cylinder,blue,0,.31,0,.6,.28,.6);
 add(P,ell,blue,0,.46,0,.6,.22,.6);
 add(P,cylinder,plastic,0,.49,0,.43,.09,.43);
 add(P,cylinder,dark,0,.57,0,.32,.11,.32);
 add(P,cylinder,orange,0,.62,0,.28,.055,.28);
 for(let i=0;i<6;i++){
  const a=i/6*Math.PI*2;
  add(P,round,dark,Math.sin(a)*.5,.465,Math.cos(a)*.5,.047,.045,.047);
  add(P,box1,0x899aa5,Math.sin(a)*.5,.491,Math.cos(a)*.5,.035,.01,.009,0,a);
 }
 // Arm geometry is normalized to length 1; physics sets scale.x to twice
 // the live half-length. The z width is fixed and follows the original hull.
 add(Q,box1,blue,0,0,0,.88,.17,.48);
 add(Q,box1,plastic,0,.096,0,.83,.035,.42);
 for(const side of [-1,1]){
  const x=side*.28;
  add(Q,box1,orange,x,.12,0,.27,.065,.33);
  for(let i=0;i<3;i++)add(Q,box1,dark,x+side*(i-1)*.059,.158,0,.016,.018,.31,0,side*.4);
  // Rubber rollers at the ends, kept within the collision footprint,
  // with rounded caps and plastic wheel center.
  add(Q,round,rubber,side*.451,.025,0,.049,.33,.32);
  add(Q,round,dark,side*.451,-.129,0,.048,.032,.32);
  add(Q,round,dark,side*.451,.188,0,.048,.035,.32);
  add(Q,round,orange,side*.451,.214,0,.034,.027,.24);
  add(Q,round,plastic,side*.451,.233,0,.018,.014,.1);
 }
 const body=toyPaint74(P);body.name='toy89-carouseldrive';g.add(body);
 const bar=toyPaint74(Q);bar.name='toy89-paddedarm';bar.position.y=.43;g.add(bar);
 const cap=new THREE.Mesh(cg('carousel89-lamp',()=>new THREE.SphereGeometry(.18,12,8)),new THREE.MeshBasicMaterial({color:0xffae38}));
 cap.position.y=.79;cap.name='toy89-warning';g.add(cap);
 return {bar,cap}
}

function mapStart(map,mode){
  const anim0=mapAnim.length;
  const root=new THREE.Group();scene.add(root);
  const f=mode==='derby'?FEAT[map]:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[]};
  const S={map,mode,root,f,tele:[],fires:[],ramps:[],obst:[],pend:[],walls:[],spin:null,ball:null,palms:[],picks:[],pickT:3,k:1};
  if(map==='grave')S.walkers=Array.from({length:GRAVE_COUNT},(_,i)=>gravePath(i,0,{until:0}));
  if(circuits[map])for(const w of circuits[map].walls)S.walls.push({...w,g:new THREE.Group()});
  for(const [i,p] of f.tele.entries()){const seal=map==='grave',col=seal?0xff061d:f.tele.length>2?[0x3ee0e0,0xc07bff,0xffa040][i>>1]:i?0xc07bff:0x3ee0e0,g=new THREE.Group();root.add(g);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(seal?1.98:1.35,40),new THREE.MeshBasicMaterial({map:seal?sealTex:swirlTex,color:seal?0xffffff:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.04;g.add(disc);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(seal?1.96:1.4,seal?.045:.12,8,40),new THREE.MeshBasicMaterial({color:col}));ring.rotation.x=Math.PI/2;ring.position.y=.1;g.add(ring);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,3.5,24,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=1.75;g.add(beam);
    if(seal){beam.scale.set(1.5,.23,1.5);beam.position.y=.4;beam.material.opacity=.13;
      const base=new THREE.Mesh(cyl(1.96,1.96,.025,40),cg('sealBase',()=>std(0x25030c)));
      base.position.y=.014;g.add(base)}
    const gl=new THREE.Sprite(glowMat(col));gl.scale.setScalar(4);gl.position.y=.5;g.add(gl);
    if(map==='toys'||map==='bridge')g.position.set(p[0],0,p[1]);S.tele.push({bx:p[0],bz:p[1],x:p[0],z:p[1],g,disc,col,on:true})}
  for(const p of f.fire){const g=new THREE.Group();root.add(g);const sc=new THREE.Mesh(cg('blob',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),scorchM);sc.scale.set(p[2]*3,1,p[2]*3);sc.position.y=.03;g.add(sc);
    const fl=[];if(map==='toys'){sc.visible=false;const cols=[0xff3b5c,0xffd23f,0x4d7cff,0x34d399,0xffffff];for(let i=0;i<16;i++){const a=rnd(0,7),d=rnd(0,p[2]),b=new THREE.Group();b.position.set(Math.sin(a)*d,0,Math.cos(a)*d);b.rotation.set(Math.random()<.3?Math.PI/2:0,rnd(0,6),0);g.add(b);
        const m=std(cols[i%5],{roughness:.35}),L=Math.random()<.5?2:4;const bk=new THREE.Mesh(box(.5,.3,.25*L),m);bk.position.y=.15;bk.castShadow=true;b.add(bk);for(let k=0;k<L;k++)for(const sx of [-1,1]){const st=new THREE.Mesh(cyl(.08,.08,.08,10),m);st.position.set(sx*.12,.33,(k-(L-1)/2)*.25);b.add(st)}}
      const warn=new THREE.Mesh(new THREE.RingGeometry(p[2]+.1,p[2]+.3,32),new THREE.MeshBasicMaterial({color:0xff3b5c,transparent:true,opacity:.5}));warn.rotation.x=-Math.PI/2;warn.position.y=.03;g.add(warn)}
    else for(let i=0;i<7;i++){const s=new THREE.Sprite(fireM);g.add(s);fl.push({s,ox:rnd(-.6,.6)*p[2],oz:rnd(-.6,.6)*p[2],ph:Math.random()*7})}
    const vent=new THREE.Mesh(cyl(p[2]*.55,p[2]*.6,.12,10),std(0x2a2a2a,{metalness:.6}));vent.position.y=.06;if(p[3]&&map!=='kitchen')g.add(vent);
    if(map==='kitchen'){sc.visible=false;const cm=new THREE.MeshStandardMaterial({color:0x3a1810,emissive:0xff3a10,emissiveIntensity:0,roughness:.4});g.userData.coil=cm;
      cm.color.setHex(0x0a1a60);cm.emissive.setHex(0x3a7aff);cm.transparent=true;cm.opacity=.9;
      const cap=new THREE.Mesh(cyl(p[2]*.5,p[2]*.6,.16,20),std(0x1a1a1e,{metalness:.5,roughness:.4}));cap.position.y=.08;g.add(cap);const crn=new THREE.Mesh(cyl(p[2]*.3,p[2]*.3,.2,16),std(0x3a3a40,{metalness:.6}));crn.position.y=.12;g.add(crn);
      const fc=cg('gasFl',()=>new THREE.ConeGeometry(.09,.38,5).translate(0,.19,0));for(let k=0;k<16;k++){const a=k/16*Math.PI*2,t=new THREE.Mesh(fc,cm);t.position.set(Math.sin(a)*p[2]*.62,.12,Math.cos(a)*p[2]*.62);t.rotation.set(Math.cos(a)*.5,0,-Math.sin(a)*.5);g.add(t)}
      const gl=new THREE.Sprite(glowMat(0xff5a20).clone());gl.scale.setScalar(p[2]*3.2);gl.position.y=.3;g.add(gl);g.userData.gl=gl}
    if(map==='bridge'){const w=buildCar(pick(CARS).id,0x2a2422);w.root.rotation.y=rnd(0,6);w.root.rotation.z=.15;w.root.scale.setScalar(.95);g.add(w.root)}
    if(map==='beach'){for(let i=0;i<6;i++){const l=new THREE.Mesh(cyl(.08,.1,1.3,5),std(0x6b4a2a));const a=i/6*Math.PI*2;l.position.set(Math.sin(a)*.4,.25,Math.cos(a)*.4);l.rotation.set(Math.cos(a)*1.2,0,-Math.sin(a)*1.2);g.add(l)}
      for(let i=0;i<9;i++){const st=new THREE.Mesh(new THREE.DodecahedronGeometry(.25,0),std(0x8a8a8a));const a=i/9*Math.PI*2;st.position.set(Math.sin(a)*1.2,.1,Math.cos(a)*1.2);g.add(st)}}
    if(map==='bridge')g.position.set(p[0],0,p[1]);S.fires.push({bx:p[0],bz:p[1],x:p[0],z:p[1],r:p[2],pulse:!!p[3],ph:Math.random()*6,on:true,g,fl,warn:false})}
  for(const r of f.ramps){const [x,z,a,w,len,h]=r,g=new THREE.Group();root.add(g);g.position.set(x,0,z);g.rotation.y=a;
    // Paired approach markings stay attached to the moving ramp.
    if(map==='ztown'){
      // Canvas UP maps to local +Z, the same heading as the actual ramp.
      // Worn traffic paint, drawn on the existing lane with no collider or light.
      const ink=cg('deadCityLaunchPaint',()=>new THREE.MeshBasicMaterial({transparent:true,alphaTest:.02,depthWrite:false,map:canvasTex(128,192,(c)=>{
        c.lineJoin='round';c.lineCap='butt';
        function stroke(points,wide,col){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineWidth=wide;c.strokeStyle=col;c.stroke()}
        for(const p of [13,115])for(const y of [8,62,116]){const path=[[p,y],[p,y+36]];stroke(path,10,'rgba(39,34,29,.83)');stroke(path,5,'#c7ab73')}
        for(const y of [26,88]){const path=[[44,y+25],[64,y],[84,y+25]];stroke(path,13,'rgba(39,34,29,.86)');stroke(path,8,'#e0c995')}
        c.textAlign='center';c.font='bold 23px Arial,sans-serif';c.lineWidth=5;c.strokeStyle='#302c25';c.strokeText('ДАХ',64,165);c.fillStyle='#e5cfa5';c.fillText('ДАХ',64,165);
        const rng=surfaceSeed('deadCityLaunchPaint');c.globalCompositeOperation='destination-out';c.fillStyle='rgba(0,0,0,.4)';
        for(let i=0;i<200;i++)c.fillRect(rng()*128,rng()*192,1+rng()*3,1+rng());
      } )}));
      const lead=new THREE.Mesh(cg('deadCityLaunchPlane',()=>new THREE.PlaneGeometry(1,5.6)),ink);
      lead.rotation.x=-Math.PI/2;lead.rotation.z=Math.PI;lead.scale.x=w*.83;lead.position.set(0,.044,-3);lead.name='approach';lead.userData.keep=true;g.userData.keep=true;g.add(lead)
    }else if(map!=='toys'&&mapEdge(map,1,x-3*Math.sin(a),z-3*Math.cos(a))>1.8){
      const stripes=cg('jumpLead',()=>{
        const verts=[];
        for(const s of [-1,1])for(let i=0;i<3;i++){
          const x=s*.41,z=-.48-i*.87,l=x-.022,h=x+.022;
          verts.push(l,0,z,h,0,z,h,0,z-.53,l,0,z,h,0,z-.53,l,0,z-.53)
        }
        const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));return b
      });
      const lead=new THREE.Mesh(stripes,cg('leadInk',()=>new THREE.MeshBasicMaterial({color:0xffe393})));
      lead.scale.x=w;lead.position.y=.044;g.add(lead);g.userData.keep=true;lead.userData.keep=true;lead.name='approach'
    }
    const geo=prof('ramp'+len+h+w,[[0,.01],[len,h],[len,0]],w,0);const toys=map==='toys',kit=map==='kitchen';
    const top=kit?std(0xc89a62,{roughness:.7}):toys?std(0x536e9a,{roughness:.68,metalness:0}):std(0xffd23f,{roughness:.6}),side=toys?new THREE.MeshStandardMaterial({map:cg('pages',()=>canvasTex(64,64,(x)=>{x.fillStyle='#f4ecd8';x.fillRect(0,0,64,64);x.fillStyle='rgba(120,100,70,.35)';for(let i=0;i<32;i++)x.fillRect(0,i*2,64,1)})),roughness:.9}):std(0xd9a514,{roughness:.6});
    if(map==='ztown'||map==='grave'){top.color.setHex(0x50575a);side.color.setHex(0x353942)}
    const m=new THREE.Mesh(geo,[kit?cg('kitBoardSide',()=>std(0x9a6a3a,{roughness:.8})):side,top]);m.castShadow=m.receiveShadow=true;g.add(m);
    if(kit){ // long cutting board propped on a stack of cookbooks: white chevrons point up the slope, handle with a hole lies on the worktop
      const wood=cg('kBoard2',()=>new THREE.MeshStandardMaterial({roughness:.7,map:canvasTex(128,256,(x,W,H)=>{x.fillStyle='#d9a866';x.fillRect(0,0,W,H);
        for(let i=0;i<46;i++){x.strokeStyle=`rgba(${110+Math.random()*40|0},70,30,${.1+Math.random()*.15})`;x.lineWidth=1+Math.random()*2;x.beginPath();const px=Math.random()*W;x.moveTo(px,0);x.bezierCurveTo(px+rnd(-8,8),H*.3,px+rnd(-8,8),H*.7,px+rnd(-5,5),H);x.stroke()}
        x.lineJoin='round';for(let i=0;i<3;i++){const y=48+i*62;x.beginPath();x.moveTo(24,y);x.lineTo(64,y+40);x.lineTo(104,y);x.lineWidth=20;x.strokeStyle='rgba(60,30,10,.55)';x.stroke();x.lineWidth=12;x.strokeStyle='#fff8ec';x.stroke()}
        x.strokeStyle='rgba(80,45,15,.5)';x.lineWidth=6;x.strokeRect(3,3,W-6,H-6)})}));
      const sideW=cg('kBoardS',()=>std(0xa8743c,{roughness:.8}));
      const sl=Math.hypot(len,h),bd=new THREE.Mesh(box(w,.3,sl+.2,.1),[sideW,sideW,wood,sideW,sideW,sideW]);bd.rotation.x=-Math.atan2(h,len);bd.position.set(0,h/2+.1,len/2);bd.castShadow=bd.receiveShadow=true;g.add(bd);
      const hdl=new THREE.Mesh(box(w*.34,.16,1,.08),sideW);hdl.position.set(0,.08,-.4);g.add(hdl);const hole=new THREE.Mesh(new THREE.TorusGeometry(.2,.05,6,16),cg('kHole',()=>std(0x7a4a22)));hole.rotation.x=Math.PI/2;hole.position.set(0,.17,-.58);g.add(hole);
      const cov=[0x2f7ad8,0xd84a3a,0x34a86a],zf=len-1.35,bh=(h*zf/len-.17)/2;for(let i=0;i<2;i++){const bw=w*.92-i*.3,bd2=1.4-i*.1,ty=bh*i;
        const pg=new THREE.Mesh(box(bw-.2,bh-.12,bd2-.15),cg('kPages',()=>std(0xf6f0e0,{roughness:.9})));pg.position.set(rnd(-.1,.1),ty+bh/2,zf+bd2/2);g.add(pg);
        const c=std(cov[(Math.abs(Math.round(x*3+z))+i)%3],{roughness:.6});for(const yy of [ty+.03,ty+bh-.03]){const cv=new THREE.Mesh(box(bw,.07,bd2),c);cv.position.set(0,yy,zf+bd2/2);g.add(cv)}
        const sp=new THREE.Mesh(box(bw,bh,.08),c);sp.position.set(0,ty+bh/2,zf+bd2);g.add(sp)}
      m.visible=false;S.ramps.push({bx:x,bz:z,x,z,a,w,len,h,g,lead:g.getObjectByName('approach')});continue}
    const arrowStyle=toys?'toys':map==='ztown'||map==='grave'?map:'yellow';
    const arrowMat=cg('rampArrow102:'+arrowStyle,()=>new THREE.MeshBasicMaterial({transparent:true,map:canvasTex(64,128,c=>{
      if(arrowStyle==='ztown'||arrowStyle==='grave'){
       c.lineJoin='round';for(let j=0;j<3;j++){c.beginPath();c.moveTo(6,37+j*36);c.lineTo(32,14+j*36);c.lineTo(58,37+j*36);c.lineWidth=7;c.strokeStyle=arrowStyle==='ztown'?'#e7d4a0':'#efc980';c.stroke()}
      }else{
       c.fillStyle=toys?'#d7b864':'#ffd23f';c.fillRect(0,0,64,128);c.fillStyle=toys?'#38362d':'#1a1a1a';for(let i=0;i<3;i++){c.beginPath();c.moveTo(8,30+i*36);c.lineTo(32,10+i*36);c.lineTo(56,30+i*36);c.lineTo(56,42+i*36);c.lineTo(32,22+i*36);c.lineTo(8,42+i*36);c.fill()}
      }
    })}));
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(w*.6,Math.hypot(len,h)*.9),arrowMat);
    pl.rotation.x=-Math.PI/2-Math.atan2(h,len);pl.rotation.z=Math.PI;pl.position.set(0,h/2+.03,len/2);g.add(pl);
    const sl=Math.hypot(len,h);for(const sx of [-1,1]){const e=new THREE.Mesh(box(.12,.03,sl),map==='grave'?std(0xb39465):toys?std(0xffd23f):MAT.white);e.position.set(sx*(w/2-.08),h/2+.02,len/2);e.rotation.x=-Math.atan2(h,len);g.add(e)}
    const lip=new THREE.Mesh(box(w,.06,.14),toys?std(0xffd23f):std(0x1a1a1a));lip.position.set(0,h+.01,len-.07);g.add(lip);
    for(const sx of [-1,1]){const s=new THREE.Mesh(box(.12,h+.05,.12),MAT.dark);s.position.set(sx*w*.45,h/2,len-.1);g.add(s)}
    S.ramps.push({bx:x,bz:z,x,z,a,w,len,h,g,lead:g.getObjectByName('approach')})}
  if(map==='ztown'){
    const g=mapGroups.ztown.userData.tram,colliders=[-2.8,-.9,.9,2.8].map(dz=>({x:TOWN_TRAM.x,z:TOWN_TRAM.b+dz,r:TOWN_TRAM.r,on:true,tram:true,dz,vz:0}));
    S.tram={g,colliders,z:TOWN_TRAM.b,v:0};S.obst.push(...colliders);townTramUpdate(S,0);
    S.evac109={...mapGroups.ztown.userData.evac109,slot:-1,claimed:-1};townSupplyVisual109(S,0,-1)
  }
  for(const o of f.obst){if(f.z){S.obst.push({x:o[0],z:o[1],r:o[2],on:true});continue}const g=new THREE.Group();g.position.set(o[0],0,o[1]);root.add(g);
    if(map==='toys'){
      const village=o[3]!=='rocket'&&o[3]!=='rings';
      if(village)g.rotation.y=o[1]>0?Math.PI:0;
      const geo=village?playPiece(o[3]):toyStack72(o[3]);
      const toy=new THREE.Mesh(geo,vcMat('paintedToys72',{roughness:.57,metalness:0,map:toyFabric72('paint'),color:0xf0e9dd,envMapIntensity:.33}));toy.castShadow=toy.receiveShadow=true;g.add(toy);
      S.obst.push({x:o[0],z:o[1],bx:o[0],bz:o[1],r:o[2],br:o[2],g,toy:true,design:o[3]});continue
    }
    if(map==='bridge'){wreckTruck(g,o[1]>0?.5:-2.6);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    if(map==='crater'){basaltCluster(g);g.scale.setScalar(1.3);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    if(o[3]==='vt'){roofVents(g);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    if(o[3]==='pl'){roofPlanter(g);g.scale.setScalar(1.25);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    if(map==='kitchen'){if(o[3]!=='fc'){root.remove(g);continue}kitObst(g,o[3]);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}  // everything else on the worktops is a movable prop (randomProps)
    if(map==='moon'){moonObst(g,o[3]);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    if(map==='beach'){sandCastle(g);g.scale.set(.90,1.15,.90);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    if(map==='city'){roofAir114(g);S.obst.push({x:o[0],z:o[1],r:o[2],g});continue}
    g.add(airGrille());const ac=new THREE.Mesh(box(1.7,1.1,1.7),std(0xb8bcc6,{metalness:.4,roughness:.5}));ac.position.y=.55;ac.castShadow=true;g.add(ac);
    const fan=new THREE.Mesh(cyl(.6,.6,.08,16),MAT.dark);fan.position.y=1.12;g.add(fan);const bl=new THREE.Mesh(box(1.1,.04,.18),MAT.chrome);bl.position.y=1.17;g.add(bl);
    mapAnim.push(t=>{bl.rotation.y=t*12});S.obst.push({x:o[0],z:o[1],r:o[2],g})}
  S.oil=S.oil||[];S.oilAt=(x,z,r)=>{const m=new THREE.Mesh(cg('pkOilG',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),cg('pkOil',()=>new THREE.MeshStandardMaterial({color:0x0c0a08,roughness:.05,metalness:.6,transparent:true,opacity:.88})));m.scale.set(r,1,r*rnd(.7,1));m.rotation.y=rnd(0,6);m.position.set(x,.025,z);m.renderOrder=-1;root.add(m);S.oil.push({x,z,r,m})};
  if(f.park)parkStart(S);if(f.office)officeStart(S);if(f.lab)labStart(S);if(f.kitchen)kitchenStart(S);if(f.garage)garageStart(S);if(f.market)marketStart(S);if(f.build)buildStart(S);if(f.farm)farmStart(S);if(f.mill)millStart(S);if(f.vine)vineStart(S);if(S.hens)barn94Start(S);if(f.moon)moonStart(S);if(map==='crater'&&mode==='derby'&&!G.online&&!G.tut)craterStart(S);if(map==='beach'&&mode==='derby'&&!G.online&&!G.tut){beachStart(S);S.seek=beachSeek}if(map==='parking'&&mode==='derby'&&!G.online&&!G.tut){parkMechStart(S);S.seek=parkSeek}if(map==='city'&&mode==='derby'&&!G.online&&!G.tut)cityStart(S);if(map==='bridge'&&mode==='derby'&&!G.online&&!G.tut)bridgeStart(S);
  if(map==='city'){const conc=std(0xa8a49c,{roughness:.9}),dk=std(0x2a2c33,{roughness:.6}),met=std(0x9aa0aa,{metalness:.6,roughness:.4}),blob=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,color:0x101018,opacity:.55});
    const shadowBlob=(g,w,d)=>{const m=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),blob);m.scale.set(w,1,d);m.position.y=.02;m.renderOrder=-1;g.add(m)};
    // Two stair cores keep the established 1.55 m radius (all solid visible
    // footprint corners are inside it). Recessed-looking doors face inward.
    for(const [x,z] of [[-7,14.8],[7,-14.8]]){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=z>0?Math.PI:0;root.add(g);shadowBlob(g,3.8,3.5);
      g.add(fitting('roof114Stair',part=>{
        part(box(1.96,2.27,1.80),0x71838d,0,1.135,0);
        part(box(2.12,.18,1.96),0xb7c4c6,0,2.34,0);
        for(const q of [-1,1]){part(box(.14,2.13,1.7),0x5b6d79,q*.88,1.07,0);part(box(1.83,.08,.08),0x384950,0,.13,q*.894)}
        part(box(1.16,1.84,.045),0x354651,0,.92,.925);
        part(box(1.00,1.64,.065),0x536979,0,.85,.951);
        part(box(.08,.31,.06),0xd2c1a0,.35,.92,.999);
        part(box(.54,.17,.055),0x5d9f82,0,1.99,.951);
        part(box(1.68,.09,1.22),0x2d4d69,0,2.52,-.14,-.20);
        for(let i=-1;i<=1;i++)part(box(.026,.10,1.24),0x8faab6,i*.42,2.534,-.14,-.20);
        part(cyl(.10,.10,.85,8),0x8c9ea5,.73,2.75,-.58);
        part(cyl(.14,.14,.08,8),0x546a76,.73,3.2,-.58);
        part(cyl(.039,.039,.37,8),0xaaaeb1,-.60,2.61,.3);
        part(new THREE.SphereGeometry(.38,12,6,0,Math.PI*2,0,Math.PI/3),0xc0caca,-.60,2.76,.30,-.85,.3);
      }));
      const tx=cg('roof114ExitSign',()=>new THREE.MeshBasicMaterial({map:canvasTex(128,40,c=>{c.fillStyle='#255747';c.fillRect(0,0,128,40);c.fillStyle='#cfebdb';c.font='bold 24px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',64,21)})}));
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(.53,.165),tx);sign.position.set(0,1.99,.980);g.add(sign);
      S.obst.push({x,z,r:1.55,g})}
    // low floor grilles and cable trays: decor the cars drive over
    const grM=cg('cityGr',()=>std(0x5a5e68,{metalness:.6,roughness:.4}));
    for(const [x,z,a] of [[-17.5,-9,0],[17.5,9,0],[-10,17.5,1],[10,-17.5,1],[-17.5,5,0],[17.5,-5,0]]){const gg=new THREE.Group();gg.position.set(x,0,z);gg.rotation.y=a?Math.PI/2:0;root.add(gg);
      const fr=new THREE.Mesh(box(.9,.1,2.2),dk);fr.position.y=.05;gg.add(fr);for(let k=-4;k<=4;k++){const sl=new THREE.Mesh(box(.75,.04,.08),grM);sl.position.set(0,.11,k*.22);gg.add(sl)}}
    // exhaust stacks with steam
    for(const [x,z] of [[14.6,7],[-14.6,-7]]){const g=new THREE.Group();g.position.set(x,0,z);root.add(g);shadowBlob(g,2,2);
      const s=new THREE.Mesh(cyl(.5,.58,1.7,14),met);s.position.y=.85;s.castShadow=true;g.add(s);
      const band=new THREE.Mesh(cyl(.6,.6,.12,14),std(0xff3b5c));band.position.y=1.2;g.add(band);
      const hat=new THREE.Mesh(new THREE.ConeGeometry(.64,.4,14),std(0xc8ccd4,{metalness:.5,roughness:.35}));hat.position.y=1.95;g.add(hat);
      mapAnim.push(t=>{if(mapEffectVisible(g)&&Math.random()<.05)puff(x,2.2,z,.7,false)});S.obst.push({x,z,r:.65,g})}
  }
  if(f.blocks){const cols=['#ff3b5c','#4d7cff','#34d399','#ffd23f','#b36bff','#ff8a3d'],let_='АБВГҐДЕЄЖЗ';let n=0;
    const face=(ch,c)=>canvasTex(128,128,(x)=>{x.fillStyle=c;x.fillRect(0,0,128,128);x.fillStyle='rgba(255,255,255,.9)';x.fillRect(12,12,104,104);x.fillStyle=c;x.font='bold 84px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,64,70);x.strokeStyle='rgba(0,0,0,.15)';x.lineWidth=6;x.strokeRect(3,3,122,122)});
    for(const [x,z,r] of f.blocks){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rnd(0,6);root.add(g);const s=r*1.5;
      const mats=[0,1,2,3,4,5].map(i=>new THREE.MeshStandardMaterial({map:face(let_[(n+i)%let_.length],cols[(n+i)%6]),roughness:.5}));n+=2;
      const b=new THREE.Mesh(box(s,s,s),mats);b.position.y=s/2;b.castShadow=true;b.receiveShadow=true;g.add(b);S.obst.push({x,z,r,g})}}
  if(f.train){const T=f.train,g=new THREE.Group();root.add(g);g.add(toyRail74(T));
    const wag=[];
    for(let i=0;i<4;i++){const w=toyWagon74(i);g.add(w);wag.push({g:w,x:0,z:0,vx:0,vz:0,r:.95,ph:T.route?-i*2.15:-i*.2/toyScale73,name:'Іграшковий поїзд',team:-1,kos:0})}
    S.train={T,g,wag,u:0,sp:T.route?5.3:.32/toyScale73};if(T.route)S.toyBridge80=toyBridgeBuild80(root);
    for(const w of wag){
      const q=toyTrainPose80(T,w.ph);w.x=q.x;w.z=q.z;w.g.position.set(q.x,0,q.z);w.g.rotation.y=q.a;
    }}
  if(f.palms)for(const p of f.palms){const g=palm();g.position.set(p[0],0,p[1]);g.rotation.y=rnd(0,6);palmShade(g);root.add(g);S.obst.push({x:p[0],z:p[1],r:.55,g,palm:1})}
  // The village owns the playroom obstacles, also before the room GLB loads.
  if(mode==='derby'&&MAPGLB[map])for(const q of MAPGLB[map].col){
    if(map==='toys'&&!q.wall)continue;
    const o=q.obj.clone();o.position.set(q.x,0,q.z);root.add(o);
    if(q.wall){const L=Math.max(q.hw,q.hd),r=Math.min(q.hw,q.hd),ax=q.hw>=q.hd;S.walls.push({x1:q.x-(ax?L-r:0),z1:q.z-(ax?0:L-r),x2:q.x+(ax?L-r:0),z2:q.z+(ax?0:L-r),r,g:o,on:true})}
    else S.obst.push({x:q.x,z:q.z,r:Math.max(q.hw,q.hd)*.92,g:o})}
  if(map==='ztown'&&G&&G.zom){
    // A little smoke above the abandoned kiosk, off the tram line.
    let next=0;mapAnim.push(t=>{if(root.parent&&G&&G.state==='play'&&t>=next){next=t+.43;puff(42,1.8,30,.48,true)}})
  }
  if(f.rects){const r0=.45,add=(x1,z1,x2,z2,r)=>S.walls.push({x1,z1,x2,z2,r,g:new THREE.Group(),on:true,solid:1});
    for(const [x,z,hw,hd,h] of f.rects){const a=hw-r0,b=hd-r0;add(x-a,z-b,x+a,z-b,r0);add(x+a,z-b,x+a,z+b,r0);add(x+a,z+b,x-a,z+b,r0);add(x-a,z+b,x-a,z-b,r0);
      if(map==='ztown')for(const w of S.walls.slice(-4))w.deck=h+.2}
    const E=zHalf(map)-.5;add(-E,-E,E,-E,.5);add(E,-E,E,E,.5);add(E,E,-E,E,.5);add(-E,E,-E,-E,.5)}
  for(const w of f.walls||[]){const [x1,z1,x2,z2]=w,g=new THREE.Group(),len=Math.hypot(x2-x1,z2-z1);g.position.set((x1+x2)/2,0,(z1+z2)/2);g.rotation.y=Math.atan2(x2-x1,z2-z1);root.add(g);jersey(g,len);
    S.walls.push({x1,z1,x2,z2,r:.42,g,on:true})}
  for(const p of f.pend){const g=new THREE.Group();root.add(g);if(map==='bridge')g.position.set(p[0],0,p[1]);const crane=p[4]==='crane',PY=crane?17:9.2;
    if(crane){// concrete skip: yellow drum with a cone bottom and discharge gate, frame legs, 4 sling chains up to a hook block, twin hoist ropes
      const yl=std(0xf2b21c,{roughness:.5,metalness:.2}),st=std(0x5a5e64,{metalness:.6,roughness:.45}),cc=std(0x9a9890,{roughness:1}),chn=std(0x3a3c40,{metalness:.7,roughness:.4}),blk=std(0x1c1c20);
      const C=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
      C(new THREE.CylinderGeometry(1.05,1.05,1.1,16),yl,0,1.75,0);C(new THREE.CylinderGeometry(1.05,.38,.95,16),yl,0,.75,0);
      C(new THREE.TorusGeometry(1.05,.07,6,20).rotateX(Math.PI/2),st,0,2.3,0);C(new THREE.TorusGeometry(1.06,.05,6,20).rotateX(Math.PI/2),st,0,1.2,0);
      for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=C(box(.16,1.1,.06),blk,Math.sin(a)*1.06,1.75,Math.cos(a)*1.06);b.rotation.y=a;b.visible=i%2===0}
      const top=C(new THREE.CircleGeometry(.98,16).rotateX(-Math.PI/2),cc,0,2.2,0);top.castShadow=false;
      for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4,lg=C(box(.12,1.2,.12),st,Math.sin(a)*.85,.6,Math.cos(a)*.85);lg.rotation.set(Math.cos(a)*.18,0,-Math.sin(a)*.18)}
      C(cyl(.42,.42,.22,12),st,0,.22,0);const lever=C(box(.1,.1,1.1),blk,.55,.35,0);lever.rotation.y=.6;
      for(let i=0;i<3;i++)C(box(.09,rnd(.25,.5),.04),cc,rnd(-.6,.6),2.05,1.06).rotation.z=rnd(-.2,.2);      // dried concrete drips over the rim
      const HB=3.5;C(box(.55,.55,.35),yl,0,HB,0);C(cyl(.2,.2,.38,10),st,0,HB,0).rotation.x=Math.PI/2;const hk=C(new THREE.TorusGeometry(.14,.05,6,10,4.4),st,0,HB-.42,0);hk.rotation.z=Math.PI;
      for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4,lx=Math.sin(a)*1.02,lz=Math.cos(a)*1.02,dy=HB-.45-2.35,L=Math.hypot(lx,dy,lz);C(box(.1,.14,.1),st,lx,2.38,lz);
        const sl=C(cyl(.035,.035,L,5),chn,lx/2,2.35+dy/2,lz/2);sl.lookAt(new THREE.Vector3(0,HB-.45,0).add(g.position));sl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-lx,dy,-lz).normalize())}
      const chain=new THREE.Group();for(const o of [-.13,.13]){const r=new THREE.Mesh(cg('ropeG',()=>new THREE.CylinderGeometry(.035,.035,1,5)),std(0x2a2c30,{metalness:.7,roughness:.35}));r.position.x=o;chain.add(r)}root.add(chain);
      const tr=new THREE.Mesh(box(1.2,.5,1.3),std(0xf2c21a,{roughness:.5}));tr.position.set(p[0],PY+.1,p[1]);root.add(tr);const sh=new THREE.Mesh(cyl(.3,.3,1.25,10),st);sh.rotation.x=Math.PI/2;sh.position.set(p[0],PY-.25,p[1]);root.add(sh);
      S.pend.push({x0:p[0],z:p[1],amp:p[2],sp:p[3],x:p[0],vx:0,r:1.05,g,chain,py:PY,cy:HB+.25,name:'Кран',m:55});continue}
    const ball=new THREE.Mesh(new THREE.SphereGeometry(1.05,18,14),std(0x2b2b33,{metalness:.75,roughness:.32,flatShading:false}));ball.position.y=1.1;ball.castShadow=true;g.add(ball);
    const hook=new THREE.Mesh(cyl(.22,.3,.35,10),MAT.chrome);hook.position.y=2.25;g.add(hook);
    for(let i=0;i<6;i++){const sp=new THREE.Mesh(new THREE.ConeGeometry(.22,.45,6),std(0x3a3a44,{metalness:.6}));const a=i/6*Math.PI*2;sp.position.set(Math.sin(a)*1.05,1.1,Math.cos(a)*1.05);sp.rotation.set(Math.cos(a)*Math.PI/2,0,-Math.sin(a)*Math.PI/2);g.add(sp)}
    const chain=new THREE.Mesh(cyl(.07,.07,1,6),std(0x8a8a94,{metalness:.7,roughness:.4}));root.add(chain);gantry(root,p[1],PY,p[2],map==='bridge'?BRIDGE_X94+1.25:9.9);
    S.pend.push({x0:p[0],z:p[1],amp:p[2],sp:p[3],x:p[0],vx:0,r:1.05,g,chain,py:PY,name:'Маятник',m:50})}
  if(f.spin){const g=new THREE.Group();root.add(g);let bar,cap;
    if(map==='toys'){({bar,cap}=toyCarousel89(g))}
    else{
      const post=new THREE.Mesh(cyl(.5,.6,1.4,12),std(0x30343e,{metalness:.5}));post.position.y=.7;g.add(post);
      const bm=new THREE.MeshStandardMaterial({map:hazTex.clone(),roughness:.5});bm.map.needsUpdate=true;bm.map.repeat.set(4,1);
      bar=new THREE.Mesh(box(1,toys0(map)?.12:.6,.6),bm);bar.position.y=toys0(map)?.5:.6;bar.castShadow=true;g.add(bar);
      cap=new THREE.Mesh(new THREE.SphereGeometry(.4,10,8),new THREE.MeshBasicMaterial({color:0xff3020}));cap.position.y=1.5;g.add(cap)
    }
    S.spin={x:0,z:0,a:0,vx:0,vz:0,w:f.spin.w,hw:.36,hl:f.spin.hl,base:f.spin.hl,m:1e4,I:1e6,dashT:0,hitT:0,passCd:0,alive:true,name:map==='toys'?'Карусель':'Вертушка',team:-1,kos:0,g,bar,cap,w0:f.spin.w,wNow:f.spin.w,dir:1,ct:0}}
  if(f.pin){const P={bumps:[],slings:[],flips:[],points:0};S.pin=P;
    const capCols=[0xff352e,0x22bfff,0xffb620,0xff442a,0x25caff,0xffae15];
    PB.bump.forEach(([x,z,r],i)=>{const g=new THREE.Group();g.position.set(x,0,z);root.add(g);
      const base=new THREE.Mesh(cyl(r,r*1.05,.7,24),std(0xe8ecf4,{metalness:.6,roughness:.25,flatShading:false}));base.position.y=.35;base.castShadow=true;g.add(base);
      const capM=new THREE.MeshStandardMaterial({color:capCols[i],emissive:capCols[i],emissiveIntensity:.35,roughness:.3});
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(r*.85,r*1.1,.45,24),capM);cap.position.y=.95;g.add(cap);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(r+.05,.08,6,24),new THREE.MeshBasicMaterial({color:capCols[i]}));ring.rotation.x=Math.PI/2;ring.position.y=.4;g.add(ring);
      const gl=new THREE.Sprite(glowMat(capCols[i]));gl.position.y=1.2;gl.scale.setScalar(r*3);g.add(gl);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(.78*r,.054,8,32),MAT.chrome);
      rim.rotation.x=Math.PI/2;rim.position.y=1.18;g.add(rim);
      const badge=cg('pinBadge'+i,()=>new THREE.MeshBasicMaterial({map:canvasTex(128,128,c=>{
        c.fillStyle='#111627';c.fillRect(0,0,128,128);c.textAlign='center';c.font='bold 49px sans-serif';c.fillStyle='#fff5cd';c.fillText(i===2||i===5?'500':'100',64,82,108)
      })}));
      // Cylinder group 1 is the upper face. Print directly on it, without a second disc.
      cap.material=[capM,badge,capM];cap.rotation.y=Math.PI/2;
      P.bumps.push({x,z,r,g,cap,capM,gl,points:i===2||i===5?500:100,flash:0,name:'Бампер'})});
    for(const [x,z,a] of PB.sling){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=a;root.add(g);
      const w=new THREE.Mesh(box(.6,.9,4.4),std(0xffffff,{roughness:.4}));w.position.y=.45;w.castShadow=true;g.add(w);
      const rub=new THREE.Mesh(box(.68,.5,4.0),new THREE.MeshStandardMaterial({color:0xff2a3a,emissive:0xff2a3a,emissiveIntensity:.2}));rub.position.y=.45;g.add(rub);
      P.slings.push({x,z,a,hw:.3,hl:2.2,vx:0,vz:0,w:0,m:1e4,I:1e6,dashT:0,hitT:0,passCd:0,alive:true,name:'Рогатка',team:-1,kos:0,g,rub,flash:0})}
    for(const sx of [-1,1]){const g=new THREE.Group();root.add(g);
      // Rounded flipper with a continuous rubber band and an inset directional stripe.
      const blade=cg('pinBlade90',()=>{
        const sh=new THREE.Shape();sh.absarc(0,0,.49,Math.PI,0,true);
        sh.lineTo(.32,-3.86);sh.absarc(0,-3.86,.32,0,-Math.PI,true);sh.closePath();
        return new THREE.ExtrudeGeometry(sh,{depth:.67,curveSegments:9,bevelThickness:.045,bevelSize:.034,bevelSegments:2}).rotateX(-Math.PI/2)
      });
      const bar=new THREE.Mesh(blade,std(0xfff0cc,{roughness:.22}));bar.position.y=.12;g.add(bar);
      const rb=new THREE.Mesh(blade,std(0xe52029,{emissive:0x801015,roughness:.53}));
      rb.scale.set(1.13,.46,1.015);rb.position.y=.28;g.add(rb);
      const pv=new THREE.Mesh(cyl(.32,.33,.23,18),MAT.chrome);pv.position.y=.88;g.add(pv);
      for(let j=0;j<3;j++)for(const s of [-1,1]){
        const stripe=new THREE.Mesh(box(.096,.026,.29),MAT.black);
        stripe.position.set(s*.102,.842,1.63+j*.56);stripe.rotation.y=-s*.69;g.add(stripe)
      }
      const rest=Math.atan2(-sx*.96,.24),up=Math.atan2(-sx*.86,-.61);
      P.flips.push({sx,g,rest,up,ang:rest,t:rnd(0,2),st:0,x:0,z:0,a:rest,hw:.38,hl:2.1,vx:0,vz:0,w:0,m:1e4,I:1e6,dashT:0,hitT:0,passCd:0,alive:true,name:'Фліпер',team:-1,kos:0,px:sx*(pbGap(1)+.35),pz:PB.bot-1.2})}}
  if(f.pin){const P=S.pin;const fbM=new THREE.MeshStandardMaterial({color:0xe0ebff,metalness:.93,roughness:.12,envMapIntensity:1.75,emissive:0x391705});
    const bg=new THREE.Group();root.add(bg);const core=new THREE.Mesh(new THREE.SphereGeometry(.8,20,14),fbM);bg.add(core);
    const shell=new THREE.Mesh(new THREE.SphereGeometry(.95,20,14),new THREE.MeshBasicMaterial({color:0xff5a10,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}));bg.add(shell);
    const g1=new THREE.Sprite(glowMat(0xff7a20));g1.scale.setScalar(3.35);bg.add(g1);
    P.ball={g:bg,core,shell,x:15.55,z:18,y:.9,vx:0,vz:0,r:.9,st:'lane',t:-2.5,name:'Вогняна куля',team:-1,kos:0};
    P.targets=[];const tM=[0xffd23f,0x3ee0e0];
    for(const sx of [-1,1])for(let i=0;i<4;i++){const z=-5+i*1.3,m=new THREE.MeshStandardMaterial({color:tM[(sx+1)/2],emissive:tM[(sx+1)/2],emissiveIntensity:.3,roughness:.3});
      const t=new THREE.Mesh(box(.3,.9,1.05),m);t.position.set(sx*13.6,.45,z);t.castShadow=true;root.add(t);P.targets.push({x:sx*13.6,z,sx,t,m,down:0,flash:0})}
    P.tReset={'-1':0,'1':0};if(mode==='derby'&&!G.online&&!G.tut)pinMbInit(S);
    // kicker saucers in the side pockets
    P.saucers=[];for(const sx of [-1,1]){const x=sx*9.5,z=1.5,g=new THREE.Group();g.position.set(x,0,z);root.add(g);
      const hole=new THREE.Mesh(cyl(.95,.95,.04,24),new THREE.MeshBasicMaterial({color:0x05030c}));hole.position.y=.02;g.add(hole);
      const ringM=new THREE.MeshStandardMaterial({color:0xff4fd8,emissive:0xff4fd8,emissiveIntensity:.4,metalness:.5,roughness:.3});
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.14,8,28),ringM);ring.rotation.x=Math.PI/2;ring.position.y=.08;g.add(ring);
      const back=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,.7,24,1,true,Math.PI/2+(sx>0?0:Math.PI)-1.2,2.4),MAT.chrome);back.position.y=.35;g.add(back);
      const gl=new THREE.Sprite(glowMat(0xff4fd8));gl.position.y=.3;gl.scale.setScalar(2.2);g.add(gl);
      P.saucers.push({x,z,g,ringM,gl,car:null,t:0,cd:0,flash:0})}
    // three rollover lanes at the top, separated by chrome posts
    P.lanes=[];for(const x of [-3,0,3]){const m=new THREE.MeshStandardMaterial({color:0x3ee0e0,emissive:0x3ee0e0,emissiveIntensity:.15,roughness:.3});
      const l=new THREE.Mesh(cyl(.62,.62,.06,24),m);l.position.set(x,.03,-18.3);root.add(l);P.lanes.push({x,z:-18.3,m,on:0})}
    for(const x of [-4.5,-1.5,1.5,4.5]){const po=new THREE.Mesh(cyl(.16,.16,.9,10),MAT.chrome);po.position.set(x,.45,-18.3);root.add(po);const tp=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),MAT.chrome);tp.position.set(x,.92,-18.3);root.add(tp)}
    // chasing arrow inserts pointing at the saucers, star rollovers, chrome guide rails along the walls
    const arM=[0,1,2].map(i=>new THREE.MeshBasicMaterial({color:0xff4fd8,transparent:true,opacity:.25}));
    for(const sx of [-1,1])for(let i=0;i<3;i++){const sh=new THREE.Shape();sh.moveTo(0,.5);sh.lineTo(.45,-.1);sh.lineTo(.2,-.1);sh.lineTo(.2,-.45);sh.lineTo(-.2,-.45);sh.lineTo(-.2,-.1);sh.lineTo(-.45,-.1);sh.closePath();
      const a=new THREE.Mesh(new THREE.ShapeGeometry(sh),arM[i]);a.rotation.x=-Math.PI/2;a.rotation.z=sx>0?-Math.PI/2-.35:Math.PI/2+.35;a.position.set(sx*(5.2+i*1.3),.025,3.1-i*.5);root.add(a)}
    mapAnim.push(t=>{const k=Math.floor(t*6)%3;arM.forEach((m,i)=>m.opacity=i===k?.95:.25)});
    const stM=new THREE.MeshBasicMaterial({color:0xffd23f});for(const [x,z] of [[-10,-12],[10,-12],[-11,8],[11,8],[0,-7.5]]){const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.18:.42,a=i/10*Math.PI*2;sh[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}
      const st=new THREE.Mesh(new THREE.ShapeGeometry(sh),stM);st.rotation.x=-Math.PI/2;st.position.set(x,.025,z);root.add(st)}
    for(const sx of [-1,1]){const rl=new THREE.Mesh(cyl(.07,.07,30,8),MAT.chrome);rl.rotation.x=Math.PI/2;rl.position.set(sx*13.85,.85,-3);root.add(rl);
      for(let z=-17;z<=11;z+=4){const st=new THREE.Mesh(cyl(.05,.05,.85,6),MAT.chrome);st.position.set(sx*13.85,.42,z);root.add(st)}}}
  if(f.ball){const bm=new THREE.Mesh(new THREE.SphereGeometry(1.1,20,14),new THREE.MeshStandardMaterial({map:cg('bball',()=>canvasTex(256,128,(x)=>{const c=['#ff3b5c','#ffffff','#ffd23f','#ffffff','#4d7cff','#ffffff'];c.forEach((cc,i)=>{x.fillStyle=cc;x.fillRect(i*256/6,0,256/6+1,128)})})),roughness:.4}));
    bm.castShadow=true;root.add(bm);S.ball={m:bm,x:-3,z:-3,y:1.1,vx:0,vz:0,vy:0,r:1.1,mass:.35,last:null}}
  // anything the game logic holds a reference to may move: keep it separate, merge the rest
  {const seen=new Set(),mark=(v,d)=>{if(!v||typeof v!=='object'||seen.has(v)||d>4)return;seen.add(v);if(v.isObject3D){v.userData.keep=true;return}if(v.isMaterial||v.isTexture||v.isBufferGeometry)return;
     for(const k in v)mark(v[k],d+1)};for(const k in S)if(k!=='root')mark(S[k],0);
   const fresh=mapAnim.slice(anim0),all=[];root.traverse(o=>{if(o!==root)all.push(o)});const sn=o=>o.position.toArray().concat(o.quaternion.toArray(),o.scale.toArray(),[+o.visible]).map(v=>v.toFixed(4)).join();
   const s0=new Map(all.map(o=>[o,sn(o)]));for(const t of [1.3,4.7,9.1])for(const f of fresh)try{f(t,.016)}catch(e){}for(const o of all)if(sn(o)!==s0.get(o))o.userData.keep=true;
   mergeDeep(root);colorMerge(root);if(f.park)staticAO102.parkingFix(root)}
  // Match-owned callbacks capture meshes, materials and props. Keep their exact
  // identities separate from static arena animations so repeated matches do
  // not retain detached scenes or execute invisible effects indefinitely.
  S.matchAnimations=mapAnim.slice(anim0);
  if(G.arenaZone109||map==='toys'&&G.toyZone108)toyZoneBuild108(S);
  return S}
function mapClear(){if(!MP)return;
  if(MP.matchAnimations?.length){const owned=new Set(MP.matchAnimations);
    for(let i=mapAnim.length-1;i>=0;i--)if(owned.has(mapAnim[i]))mapAnim.splice(i,1);
    MP.matchAnimations.length=0
  }
  scene.remove(MP.root);for(const p of MP.picks)scene.remove(p.g);for(const q of MP.proj||[])scene.remove(q.m);MP=null}

const mpos=(o,k)=>MP.f.sc?[o.bx*k,o.bz*k]:[o.bx,o.bz];
// Use the replicated table radius as the clock. Pausing, spectating or
// joining late then gives the same poses without extra network messages.
let TOY_MIN=.4/toyScale73,TOY_RATE=.21*(1-TOY_MIN)/.6;
// Safe zone uses a separate scalar, never the physical table/track/deck k.
// One mesh, no dynamic geometry updates, no post-process or fullscreen mask.
// Only arenas with genuine historical arena shrink are eligible. Fixed
// arenas and respawning/objective modes keep their intended mechanics.
const ARENA_ZONES109=new Set(['grave','crater','beach','city','bridge','pinball','toys','moon','parking']);
function arenaZoneEligible109(mk,map){return mk!=='soccer'&&mk!=='bomb'&&!RESPM.includes(mk)&&ARENA_ZONES109.has(map)}
function arenaZoneActive109(){return !!(G?.arenaZone109||G?.toyZone108)}
function arenaZoneMin109(map=G?.map){
 if(map==='toys')return TOY_MIN;
 // Avoid an impossibly small last ring for long cars. The real map remains
 // fully driveable; the sensible final area makes the zone survivable.
 if(map==='crater')return 9/R0; // keep room beyond the fixed 4.2m spinner and pickup margin
 if(map==='city')return .35;
 if(map==='beach')return .27;
 if(map==='pinball')return .47;
 if(map==='parking')return .34; // keep the central drive open in the final zone
 if(map==='bridge')return BRIDGE_MIN94/BRIDGE_Z94;
 return 2.6/R0
}
function arenaZoneK109(t,map=G?.map){
 const min=arenaZoneMin109(map);
 if(map==='toys')return Math.max(min,1-Math.max(0,t-15)*TOY_RATE/R0);
 // Same 15s grace and ordinary/overtime cadence, including the previous
 // pause at RMIN before 75s; map-specific minimum prevents impossible duels.
 const r=Math.max(RMIN,R0-Math.max(0,Math.min(t,75)-15)*.3)-Math.max(0,t-75)*.3;
 return Math.max(min,Math.min(1,r/R0))
}
function arenaZoneDims109(map,k){
 switch(map){
  case 'toys':return [PLAY_X*k,PLAY_Z*k];
  case 'parking':return [PKX*k,PKZ*k];
  case 'city':return [20*k,20*k];
  case 'grave':return [GH*k,GH*k];
  case 'bridge':return [BRIDGE_X94,bridgeLength94(k)];
  case 'pinball':return [PB.W*k,Math.max(10,20*k)];
  case 'beach':return [BA*k,BB*k];
  case 'moon':return [MR*moonQ(k),MR*moonQ(k)];
  default:return [R0*k,R0*k]
 }
}
function arenaZoneRound109(map){return map==='crater'||map==='beach'||map==='moon'}
function arenaZoneOutline109(map,a){return map==='beach'?islF(a):map==='moon'?moonRad(a)/MR:1}
function arenaZoneEdge109(x,z,k=G?.toyZoneK108??1,map=G?.map){
 const [sx,sz]=arenaZoneDims109(map,k);
 if(!arenaZoneRound109(map))return Math.min(sx-Math.abs(x),sz-Math.abs(z));
 const u=x/sx,v=z/sz,r=Math.hypot(u,v),a=Math.atan2(v,u);
 return (arenaZoneOutline109(map,a)-r)*Math.min(sx,sz)
}
function toyZoneEdge108(x,z,k=G?.toyZoneK108??1){return arenaZoneEdge109(x,z,k)}
function arenaZoneTarget109(x,z,k=G?.toyZoneK108??1,pad=0,map=G?.map){
 const [sx,sz]=arenaZoneDims109(map,k);
 if(arenaZoneRound109(map)){
  const u=x/sx,v=z/sz,a=Math.atan2(v,u),r=Math.hypot(u,v),
    limit=Math.max(.12,arenaZoneOutline109(map,a)-pad/Math.min(sx,sz));
  if(r<=limit)return [x,z];
  return [x*limit/r,z*limit/r]
 }
 let ax=clamp(x,-Math.max(.5,sx-pad),Math.max(.5,sx-pad)),az=clamp(z,-Math.max(.5,sz-pad),Math.max(.5,sz-pad));
 // The broken bridge's real gap must never become a navigation destination.
 if(map==='bridge'&&Math.abs(az)<BRIDGE_GAP94+2.5)az=(z<0?-1:1)*(BRIDGE_GAP94+2.5);
 return [ax,az]
}
function toyZoneBuild108(S){
 const map=S.map,pos=[],rgb=[],wallPos=[],wallUv=[],dark=new THREE.Color(0x19151e),orange=new THREE.Color(0xff3d19),cream=new THREE.Color(0xffe786);
 // Each strip shares its true boundary coordinates with the solid floor stripe.
 // One batched transparent child; no extra lights, textures or render pass.
 const wallVert=(p,y,u,v)=>{wallPos.push(p[0],y,p[1]);wallUv.push(u,v)};
 const wallSeg=(a,b)=>{wallVert(a,0,0,0);wallVert(b,0,1,0);wallVert(b,1,1,1);wallVert(a,0,0,0);wallVert(b,1,1,1);wallVert(a,1,0,1)};
 const vert=(x,y,z,c)=>{pos.push(x,y,z);rgb.push(c.r,c.g,c.b)};
 const tri=(a,b,c,col)=>{for(const q of [a,b,c])vert(...q,col)};
 const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
 const v=(p,scale,y)=>[p[0]*scale,y,p[1]*scale];
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 // Thick, solid dark backing and saturated orange stripe; pale inward
 // arrowheads show which side is safe. Small upright reflectors make the
 // visual readable at oblique camera views. Depth-tested, no screen tint.
 const stripe=(a,b,f0,f1,y,col)=>quad(v(a,f0,y),v(b,f0,y),v(b,f1,y),v(a,f1,y),col);
 const side=(a,b,i)=>{
  wallSeg(a,b);
  stripe(a,b,.935,1,.12,dark);stripe(a,b,.967,.989,.132,orange);
  if(i%2===0){const p=mix(a,b,.18),q=mix(a,b,.82),m=mix(a,b,.5);tri(v(p,.965,.145),v(q,.965,.145),v(m,.923,.145),cream)}
  if(i%8===0){const p=mix(a,b,.24),q=mix(a,b,.54);quad(v(p,.98,.14),v(q,.98,.14),v(q,.98,.64),v(p,.98,.64),orange);quad(v(p,.98,.64),v(q,.98,.64),v(q,.98,.78),v(p,.98,.78),cream)}
 };
 if(arenaZoneRound109(map)){
  const n=96;let a=null;
  for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,r=arenaZoneOutline109(map,t),b=[Math.cos(t)*r,Math.sin(t)*r];if(a)side(a,b,i-1);a=b}
 }else{
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let j=0;j<4;j++){// bridge ends move inward, side edges remain real edges
   if(map==='bridge'&&j%2)continue;
   const a=corners[j],b=corners[(j+1)%4],n=j%2?24:32;
   for(let i=0;i<n;i++)side(mix(a,b,i/n),mix(a,b,(i+1)/n),i)
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new THREE.Mesh(geo,mat);mesh.name='arena-safe-zone109';mesh.userData.keep=true;mesh.visible=false;mesh.renderOrder=2;
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wallPos,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(wallUv,2));
 const wm=new THREE.ShaderMaterial({
  uniforms:{uStrength:{value:.90},uDetail:{value:1},uHot:{value:map==='crater'?1:0}},
  transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
  vertexShader:`varying vec2 vWall;void main(){vWall=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform float uStrength,uDetail,uHot;varying vec2 vWall;
   void main(){
    float h=vWall.y;
    float base=1.0-smoothstep(0.0,0.27,h);
    float crown=smoothstep(0.68,0.89,h)*(1.0-smoothstep(0.9,1.0,h));
    float body=smoothstep(0.02,0.13,h)*(1.0-smoothstep(0.75,1.0,h));
    // Broad soft translucent center + bright but slim upper/lower edges.
    // A very faint horizontal energy texture is removed on low/adaptive.
    float scan=0.0;if(uDetail>0.5)scan=0.025*(0.5+0.5*cos(h*42.0))*body;
    float alpha=min(0.65,uStrength*(0.27*body+0.38*base+0.56*crown+scan));
    vec3 hot=mix(vec3(1.0,0.025,0.008),vec3(1.0,0.045,0.22),uHot);
    vec3 edge=mix(vec3(1.0,0.51,0.14),vec3(1.0,0.35,0.43),uHot);
    vec3 col=mix(hot,edge,clamp(base*0.9+crown,0.0,1.0));
    col=mix(col,vec3(1.0,0.78,0.67),crown*0.68);
    gl_FragColor=vec4(col,alpha);
    #include <encodings_fragment>
   }`
 });
 const wall=new THREE.Mesh(wg,wm);wall.name='arena-safe-light-wall109';wall.userData.keep=true;wall.renderOrder=3;
 // Child inherits the exact arena boundary scale, visibility and replay pose.
 // Its height remains in world units independently of zone width/length.
 mesh.add(wall);S.lightWall109=wall;
 S.root.add(mesh);S.toyZoneMesh108=mesh;toyZoneVisual108(S,1)
}
function toyZoneVisual108(S,k=G?.toyZoneK108??1){
 const m=S?.toyZoneMesh108;if(!m)return;
 const [sx,sz]=arenaZoneDims109(S.map,k);
 m.visible=k<.99999;m.scale.set(sx,1,sz);
 const wall=S.lightWall109;
 if(wall){
  // Low and adaptive overload retain a readable 1.35m light wall,
  // but use fewer shaded pixels and remove the subtle horizontal texture.
  // Never gate by blackout: this boundary is essential gameplay information.
  const low=save.gfx===0||fxOff;
  const detail=low?0:1,high=save.gfx===2&&!low;
  if(wall.userData.detail109!==detail||wall.userData.high109!==high){
   wall.userData.detail109=detail;wall.userData.high109=high;
   wall.scale.y=low?1.35:high?2.15:1.90;
   wall.material.uniforms.uDetail.value=detail;
   wall.material.uniforms.uStrength.value=low?.82:high?.97:.92
  }
 }
}
function toyZoneTick108(dt){
 if(!arenaZoneActive109()||G.resp||G.state!=='play'||!MP)return;
 const k=G.toyZoneK108=arenaZoneK109(G.T,G.map);
 if(k>=1)return;
 if(!G.shrinkMsg){G.shrinkMsg=true;flash('Безпечна зона звужується! Поза межею втрачаєш HP',1.8,true)}
}
function toyZoneDamage108(dt){
 if(!arenaZoneActive109()||G.resp||G.state!=='play'||G.toyZoneK108>=1)return;
 for(const c of G.cars){
  if(!c.alive||c.falling)continue;
  const outside=arenaZoneEdge109(c.x,c.z)<0;
  let exposure=c.toyZoneClock108||0;
  if(!outside){c.toyZoneClock108=Math.max(0,exposure-dt*1.5);continue}
  exposure+=dt;
  if(exposure>=.5-1e-8){exposure=Math.max(0,exposure-.5);const old=c.hp,oldHurt=hurtT;
   c.toyZoneLoss108=true;try{damage(c,6,null)}finally{c.toyZoneLoss108=false}
   if(c.player&&c.hp<old)hurtT=Math.max(oldHurt,.12);
  }
  c.toyZoneClock108=exposure
 }
}
function toyZoneWarning108(p){
 if(!arenaZoneActive109()||G.resp||!p?.alive||p.falling||G.tut&&G.tut.step<2)return '';
 if(G.toyZoneK108>=1)return G.state==='play'&&G.T>=0?'Зона через '+Math.max(1,Math.ceil(15-G.T))+' с':'';
 if(arenaZoneEdge109(p.x,p.z)>=0)return G.toyZoneK108<=arenaZoneMin109()+1e-6?'Фінальна зона':'Зона звужується';
 const [x,z]=arenaZoneTarget109(p.x,p.z),dx=x-p.x,dz=z-p.z;
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
 const rate=G.mk==='derby'&&G.T>110?(G.T>140?36:24):12;
 return '⚠ ПОЗА ЗОНОЮ · '+arrow+' '+Math.max(1,Math.ceil(Math.hypot(dx,dz)))+' м · '+(p.shieldT>0?'🛡 Щит':'−'+rate+' HP/с')
}
function toyDrop(o,k,release,kind){
  const age=(release-k)*R0/TOY_RATE,g=o.g;
  const inner=kind==='rings'||kind==='rocket',rocket=kind==='rocket';
  const base=inner?Math.max(k,release):1;
  o.x=o.bx*base;o.z=o.bz*base;
  const wide=Math.abs(o.bx)/PLAY_X>Math.abs(o.bz)/PLAY_Z;
  const dx=wide?Math.sign(o.bx):0,dz=wide?0:Math.sign(o.bz);
  const duration=rocket?1.12:inner?2:1.55;
  o.on=age<0;g.visible=age<duration;
  if(!g.visible)return;
  const t=Math.max(0,age),warn=clamp(1+age/1.1,0,1);
  const wobble=age<0?.075*warn*Math.sin(age*22):0;
  let drift=0,lift=0,tilt=wobble;
  if(rocket){
    lift=17*t*t;drift=3*t*t;tilt+=.22*t;
    if(t>0&&t<.58&&Math.floor(t*20)!==o.smoke){
      o.smoke=Math.floor(t*20);puff(o.x+dx*drift,lift+.1,o.z+dz*drift,.78,false);
    }
  }else if(inner){
    // Spring the stacking toy clear of the track before it tumbles down.
    drift=8*t;lift=10*t-9*t*t;tilt+=5*t;
  }else{
    // Move the base beyond the wooden lip before gravity takes over.
    drift=3.8*t;lift=-13*Math.max(0,t-.27)**2;tilt+=Math.min(4.7,3.8*t*t);
  }
  g.position.set(o.x+dx*drift,lift,o.z+dz*drift);
  g.rotation.set(dz*tilt,o.homeYaw,-dx*tilt,'ZXY');
}
function playroomStep(S,k){
  for(const o of S.obst){
    const inner=o.design==='rocket'||o.design==='rings';
    // Keep the village in place while the edge approaches it.
    const edge=Math.max(Math.abs(o.bx)/PLAY_X,Math.abs(o.bz)/PLAY_Z);
    const release=inner?(o.design==='rocket' ? .695 : .63):edge+.012;
    o.homeYaw??=o.g.rotation.y;
    toyDrop(o,k,release,o.design);
  }
  for(const f of S.fires){
    f.homeYaw=0;toyDrop(f,k,Math.abs(f.bx)/PLAY_X+.012,'bricks');
    f.warn=false;
  }
  for(const p of S.tele){
    const size=clamp((k-.89)/.045,0,1);
    p.on=size>.66;p.g.visible=size>0;p.g.scale.setScalar(size);
  }
  for(const r of S.ramps){
    const release=r.bx ? .595 : .55,t=(release-k)*R0/TOY_RATE;
    const slide=clamp(t/1.05,0,1);
    const fold=clamp(-t/.95,0,1);
    r.baseHeight??=r.h;r.h=r.baseHeight*fold;
    r.on=t<0;r.g.visible=t<2.2;
    const d=r.len*(1-Math.max(k,release))+slide*slide*13;
    r.x=r.bx*Math.max(k,release)-Math.sin(r.a)*d;
    r.z=r.bz*Math.max(k,release)-Math.cos(r.a)*d;
    r.g.scale.y=Math.max(.035,fold);
    const fall=Math.max(0,t-1);
    r.g.position.set(r.x,-14*fall*fall,r.z);
    r.g.rotation.x=-fall*3;
  }
}
function mapUpdate(dt,k){ // move features with the shrinking arena; timers
  const S=MP;S.k=k;const t=G.T;if(arenaZoneActive109())toyZoneVisual108(S);
  if(S.tram){townTramUpdate(S,t);townSupplyUpdate109(S,t)}
  for(const o of S.obst)if(o.palm&&o.g.userData.lm){const shade=o.g.userData.shade;shade.visible=mapEdge('beach',k,o.x+shade.userData.dx,o.z+shade.userData.dz)>3;
    const gp=o.g.position;let near=false;for(const c of G.cars)if(c.alive&&Math.hypot(c.x-gp.x,c.z-gp.z)<3.4){near=true;break}
    for(const m of o.g.userData.lm){m.opacity+=((near?.3:1)-m.opacity)*Math.min(1,dt*8);m.depthWrite=m.opacity>.95}}
  if(S.map==='toys'){
    if(G.toyZone108){
      // These fixtures are static at full table size. No 120 Hz scaling or
      // global re-layout after the match starts; train/robots keep moving.
      if(!S.toyZoneStatic108){playroomStep(S,1);toyBridgeUpdate80(S,1);S.toyZoneStatic108=true}
      toyRobotUpdate89(S,t,1)
    }else{playroomStep(S,k);toyBridgeUpdate80(S,k);toyRobotUpdate89(S,t,k)}
  }
  else{
  for(const tp of S.tele){[tp.x,tp.z]=mpos(tp,k);tp.on=mapEdge(S.map,k,tp.x,tp.z)>(S.map==='grave'?2.2:1.4);tp.g.visible=tp.on;tp.g.position.set(tp.x,0,tp.z)}
  for(const fz of S.fires){[fz.x,fz.z]=mpos(fz,k);const ok=mapEdge(S.map,k,fz.x,fz.z)>.5;const cyc=(t+fz.ph)%6;fz.on=ok&&(!fz.pulse||cyc<3.5);fz.warn=ok&&fz.pulse&&cyc>5.2;fz.g.visible=ok;fz.g.position.set(fz.x,0,fz.z)}
  for(const r of S.ramps){[r.x,r.z]=mpos(r,k);r.g.position.set(r.x,0,r.z);r.g.visible=mapEdge(S.map,k,r.x,r.z,1)>0;
    if(r.lead){const back=S.map==='ztown'?5.8:2.8;r.lead.visible=mapEdge(S.map,k,r.x-back*Math.sin(r.a),r.z-back*Math.cos(r.a))>.25}}
  for(const o of S.obst){
    o.on=mapEdge(S.map,k,o.x,o.z)>-.3;if(!o.on&&o.g.visible&&!o.sinking){o.sinking=1}if(o.sinking){o.g.position.y-=dt*4;if(o.g.position.y<-6)o.g.visible=false}}
  }
  if(S.train){const R=S.train;if(R.T.route)R.u=G.T*R.sp;else R.u+=R.sp*dt;const kk=S.f.sc?k:1;R.g.scale.set(kk,1,kk);
    for(const w of R.wag){const q=toyTrainPose80(R.T,R.u+w.ph),x=q.x*kk,z=q.z*kk;w.vx=w.ready&&dt>0?(x-w.x)/dt:0;w.vz=w.ready&&dt>0?(z-w.z)/dt:0;w.ready=true;w.r=.95*kk;w.x=x;w.z=z;
      w.g.position.set(q.x,0,q.z);w.g.rotation.y=q.a;
      if(w.g.userData.ch&&Math.random()<dt*5)puff(x,1.9,z,.5,false)}}
  for(const p of S.pend){const nx=p.x0+Math.sin(t*p.sp)*p.amp;p.vx=(nx-p.x)/dt;p.x=nx;if(p.cy){// crane skip hangs along its ropes: tilt about the skip bottom (its collision spot), rope ends exactly on the hook block
      const th=Math.atan2(p.x-p.x0,p.py-.3),y0=p.py*(1-Math.cos(th))*.35;p.g.position.set(p.x,y0,p.z);p.g.rotation.z=th;p.hx=p.x-p.cy*Math.sin(th);p.hy=y0+p.cy*Math.cos(th)}
    else{p.g.position.set(p.x,0,p.z);const ang=Math.atan2(p.x-p.x0,p.py-2.4)*.9;p.g.rotation.z=ang;p.hx=p.x-2.4*Math.sin(ang);p.hy=2.4*Math.cos(ang)}
    if(p.chain){const dx=p.hx-p.x0,dy=p.hy-p.py,l=Math.hypot(dx,dy);p.chain.position.set(p.x0+dx/2,p.py+dy/2,p.z);p.chain.scale.set(1,l,1);p.chain.rotation.set(0,0,Math.atan2(dx,-dy))}}
  if(S.oil&&S.oil.length&&G)for(let i=S.oil.length-1;i>=0;i--){const q=S.oil[i];if(q.exp&&G.T>q.exp){q.m.parent&&q.m.parent.remove(q.m);S.oil.splice(i,1)}else if(q.exp&&q.exp-G.T<1.5)q.m.scale.setScalar(Math.max(.05,q.r*(q.exp-G.T)/1.5))}
  if(G&&G.mk==='derby'&&!S.office&&G.T>110&&!S.ot&&G.state==='play'){S.ot=1;flash('Овертайм! Удари вдвічі сильніші',1.8,true)}if(G&&G.mk==='derby'&&!S.office&&G.T>140&&S.ot===1&&G.state==='play'){S.ot=2;flash('Овертайм ×3! Удари втричі сильніші',1.8,true)}if(S.pk)parkUpdate(S,dt);if(S.office)officeUpdate(S,dt);if(S.lab)labUpdate(S,dt);if(S.gar)garageUpdate(S,dt);if(S.mk)marketUpdate(S,dt);if(S.kit)kitchenUpdate(S,dt);if(S.cr)craterUpdate(S,dt);if(S.tsu)beachUpdate(S,dt);if(S.tow)parkMechUpdate(S,dt);if(S.heli)cityUpdate(S,dt);if(S.bl)bridgeUpdate(S,dt);if(S.moon)moonUpdate(S,dt);
  for(const w of S.walls){if(w.rail||(S.map==='grave'&&w.solid)||w.fixture||w.bar||w.glass||w.shelf||w.door||w.tube)continue;const mx=(w.x1+w.x2)/2,mz=(w.z1+w.z2)/2;w.on=mapEdge(S.map,k,mx,mz)>-.6&&mapEdge(S.map,k,w.x1,w.z1)>-1.5&&mapEdge(S.map,k,w.x2,w.z2)>-1.5;if(!w.on){w.g.position.y-=dt*4;if(w.g.position.y<-8)w.g.visible=false}}
  if(S.spin){const s=S.spin;if(!G.online||NET.role==='host'){s.ct+=dt;const cy=s.ct%14;if(cy<dt&&s.ct>1&&((s.ct/14)|0)%2===0)s.dir=-s.dir;
      const tgt=s.w0*s.dir*(cy>11.5?2.3:1);s.wNow+=(tgt-s.wNow)*Math.min(1,dt*1.6);s.warn=cy>10&&cy<11.5}
    if(s.cap){const bl=s.warn?(Math.sin(G.T*28)>0?1.9:1):Math.abs(s.wNow)>Math.abs(s.w0)*1.5?1.5:1;s.cap.scale.setScalar(bl);if(s.warn&&!s.wt){s.wt=1;if(G.player&&Math.hypot(G.player.x,G.player.z)<s.hl+6)SFX.tick()}if(!s.warn)s.wt=0}
    s.a+=s.wNow*dt;s.hl=Math.max(1.5,s.base*k);s.g.rotation.y=s.a-Math.PI/2;s.bar.scale.x=s.hl*2;s.bar.material.map?.repeat.set(Math.max(1,Math.round(s.hl)),1)}
  // pickups
  if(G.state==='play'){S.pickT-=dt;if(S.pickT<=0&&S.picks.length<(G.wk==='chaos'?6:3)){S.pickT=rnd(4,7)/(G.wk==='chaos'?3:1);spawnPick()}}
  for(let i=S.picks.length-1;i>=0;i--){const p=S.picks[i];p.life-=dt;if(p.life<=0||(G.mode==='derby'&&mapEdge(S.map,k,p.x,p.z)<.8)||(arenaZoneActive109()&&G.toyZoneK108<1&&!(G.online&&NET.role==='client')&&arenaZoneEdge109(p.x,p.z)<.8)){scene.remove(p.g);S.picks.splice(i,1)}}
}
const pickupBounds={kitchen:[32,24],garage:[GX,GZ+GA],market:[MX,MZ+MG],build:[BX,BZ],office:[OX,OZ],lab:[LX,LZ],moon:[MR,MR],bridge:[BRIDGE_X94,BRIDGE_Z94],parking:[PKX,PKZ],toys:[PLAY_X,PLAY_Z],beach:[BA,BB],city:[20,20],crater:[R0,R0]};
function randomSpot(){
  const bounds=MP&&pickupBounds[MP.map]||[20,24],scale=arenaZoneActive109()?1:MP?.f?.sc?MP.k:1,zoneDims=arenaZoneActive109()?arenaZoneDims109(MP.map,G.toyZoneK108):null;
  for(let n=0;n<40;n++){let x,z;
  if(G.mode==='soccer'){x=rnd(-12,12);z=rnd(-19,19)}else if(G.mode==='bomb'){const a=rnd(0,7),r=rnd(0,G.Rw-3);x=Math.sin(a)*r;z=Math.cos(a)*r}
  else if(MP.map==='pinball'){x=rnd(-Math.min(12,zoneDims?.[0]??12),Math.min(12,zoneDims?.[0]??12));z=rnd(-Math.min(18,zoneDims?.[1]??18),Math.min(12,zoneDims?.[1]??12));if(MP.pin&&MP.pin.bumps.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+1.5))continue;if(MP.pin&&MP.pin.saucers&&MP.pin.saucers.some(q=>Math.hypot(q.x-x,q.z-z)<2.5))continue}
  else if(circuits[MP.map]){const tr=circuits[MP.map];[x,z]=tr.sample(Math.random()*tr.len,rnd(-3,3))}
  else if(MP.hens){const s=henSpot();if(s)return s;continue}
  else{const zb=isZ(MP.map),ZH=zHalf(MP.map)*MP.k;x=zb?rnd(-Math.min(ZH-3,zoneDims?.[0]??ZH-3),Math.min(ZH-3,zoneDims?.[0]??ZH-3)):rnd(-1,1)*(zoneDims?Math.min(bounds[0],zoneDims[0]):bounds[0]*scale);z=zb?rnd(-Math.min(ZH-3,zoneDims?.[1]??ZH-3),Math.min(ZH-3,zoneDims?.[1]??ZH-3)):rnd(-1,1)*(zoneDims?Math.min(bounds[1],zoneDims[1]):bounds[1]*scale);if(mapEdge(MP.map,MP.k,x,z)<2.5)continue;if(zb&&zIn(x,z,1.8))continue;}
  if(arenaZoneActive109()&&arenaZoneEdge109(x,z)<2.5)continue;
  if(MP.map==='ztown'&&(tramLane(x,z,1.7)||TOWN109.z.some(v=>Math.hypot(x-TOWN109.x,z-v)<TOWN109.radius+1.4)))continue;
  if(MP.lab&&(LVENTS.some(([a,b])=>Math.hypot(a-x,b-z)<3.15)||LAB_SHIELD.some(([a,b])=>Math.hypot(a-x,b-z)<2.4)||LAB_BOOST.some(([a,b,dx,dz])=>Math.abs((x-a)*dx+(z-b)*dz)<3.6&&Math.abs((x-a)*dz-(z-b)*dx)<1.9)))continue;
  if((G.mode==='derby'||MP.map==='parking')&&(driveRoom(MP,x,z,null,true)<1.25||(n<24&&MP.ramps.some(r=>rampLane(r,x,z,.45)))))continue;
  return [x,z]}return null}
function spawnPick(at){const s=at&&(!arenaZoneActive109()||arenaZoneEdge109(at[0],at[1])>=2.5)&&(MP.map!=='parking'||driveRoom(MP,at[0],at[1],null,true)>=.8)?at:randomSpot();if(!s)return;const r=Math.random(),net=typeof NET!=='undefined'&&NET.role;let kind=G.mode==='derby'&&!G.stars?(r<(G.T>100&&!G.resp?.08:.26)?'hp':r<.38?'boost':r<.48?'shield':r<.57?'giant':r<.64?'oil':r<.71?'spring':r<.78?'banana':r<.84?'mirror':r<.9?'cake':r<.95?'rocket':'gum'):(r<.22?'boost':r<.38?'shield':r<.52?'giant':r<.62?'oil':r<.7?'spring':r<.78?'banana':r<.84?'mirror':r<.9?'cake':r<.95?'rocket':'gum');
  if(net&&['banana','mirror','cake','rocket','gum'].includes(kind))kind='boost';
  const g=new THREE.Group();g.position.set(s[0],0,s[1]);scene.add(g);
  const b=kind==='cake'?new THREE.Mesh(cakeGeo(),cakeMaterial79()):new THREE.Mesh(box(.85,.85,.85),new THREE.MeshStandardMaterial({map:iconTex(kind),roughness:.35,emissive:{hp:0x330000,boost:0x332200,shield:0x002233,giant:0x220033,oil:0x111111,spring:0x113311,banana:0x332a00,mirror:0x002a2a,cake:0x331a2a,rocket:0x1a1033,gum:0x331a2a}[kind]}));if(kind==='cake')b.scale.setScalar(1.20);b.position.y=.9;b.castShadow=true;g.add(b);
  const PC={hp:0xff4060,boost:0xffd23f,shield:0x4dc8ff,giant:0xb36bff,oil:0x8a8a9a,spring:0x6ae06a,banana:0xffe14d,mirror:0x5af0f0,cake:0xff8ac8,rocket:0xff5a3a,gum:0xff6ab8}[kind];const gl=new THREE.Sprite(glowMat(PC));gl.scale.setScalar(2.6);gl.position.y=.9;g.add(gl);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,24),new THREE.MeshBasicMaterial({color:PC,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
  MP.picks.push({kind,x:s[0],z:s[1],g,b,life:16})}
function takePick(c,p){memeAction(c,({boost:'boost',shield:'shield',giant:'giant'})[p.kind]||'item',.62);if(p.kind==='hp'){c.hp=Math.min(c.maxHp,c.hp+45);undent(c)}else if(p.kind==='shield'){c.shieldT=6}else if(p.kind==='giant'){setGiant(c,true);c.giantT=6}else if(p.kind==='oil'){c.oilT=5;c.oilD=0}else if(p.kind==='spring'){c.sprN=1;c.sprT=14}else if(p.kind==='banana'){c.banN=3;c.banT=16}else if(p.kind==='cake'){c.cakeN=1;c.itemT=15}else if(p.kind==='rocket'){c.rkN=1;c.itemT=15}else if(p.kind==='gum'){c.gumN=2;c.itemT=15}
  else if(p.kind==='mirror'){for(const o of G.cars)if(o.alive&&!o.falling&&rival93(c,o)){o.mirT=4;if(o.player){flash('🪞 Кермо навпаки!',1.2,true);buzz(40)}if(!o.player&&Math.random()<.5&&typeof say==='function')try{say(o,pick(['Що з кермом?!','Ой, все навпаки!','Хто це зробив?!']))}catch(e){}}SFXF.mirror()}else{c.boostT=4}
  for(let i=0;i<14;i++)spawn(pGeo.cube,p.kind==='hp'?pMat.fire:pMat.spark,p.x,1,p.z,rnd(-4,4),rnd(3,7),rnd(-4,4),rnd(.4,.7));
  if(c.player){SFX.coin();flash({hp:'+45 здоров\'я',boost:'Прискорення!',shield:'🛡 Щит на 6 с',giant:'⬆ Гігант!',oil:'🛢 Олива: лишаєш калюжі позаду',spring:'🦘 Пружина: ТАРАН = стрибок',banana:'🍌 3 шкірки: ТАРАН кидає їх позаду',mirror:'🪞 Суперники керують навпаки!',cake:'🎂 Торт: ТАРАН кидає вперед',rocket:'🎆 Ракета: ТАРАН = політ!',gum:'🍬 Жуйка: ТАРАН кидає вперед'}[p.kind],.8,true)}}
// banana peel: a flat yellow star of peel flaps, dropped behind the car
const peelGeo=()=>cg('peelG',()=>{const gs=[];for(let i=0;i<4;i++){const g=new THREE.SphereGeometry(1,8,5);g.scale(.13,.05,.36);g.translate(0,.05,.3);g.rotateX(-.35);g.translate(0,0,0);g.rotateY(i*Math.PI/2+.3);gs.push(g)}
  const t=new THREE.CylinderGeometry(.11,.13,.16,8);t.translate(0,.08,0);gs.push(t);return mergeG(gs.map(g=>[g,null]))});
const peelMat=()=>cg('peelM',()=>new THREE.MeshStandardMaterial({color:0xf2cf3a,roughness:.55,emissive:0x2a2000}));
function dropPeel(c){const S=MP;if(!S||!S.root||c.banN<=0)return;c.banN--;S.peels=S.peels||[];if(S.peels.length>=10){const o=S.peels.shift();o.m.parent&&o.m.parent.remove(o.m)}
  const fx=Math.sin(c.a),fz=Math.cos(c.a),x=c.x-fx*(c.hl+.9),z=c.z-fz*(c.hl+.9);const m=new THREE.Mesh(peelGeo(),peelMat());m.position.set(x,.02,z);m.rotation.y=rnd(0,6);m.scale.setScalar(2);m.castShadow=true;S.root.add(m);
  S.peels.push({x,z,m,by:c,t:G.T});if(c.player){SFXF.drop();buzz(10)}}
function fireworkBurst(x,z){for(let i=0;i<34;i++){const col=pick([0xffd23f,0xff3b5c,0x4dc8ff,0x9dff3a,0xff8ac8]);const m=trailM[col]||(trailM[col]=new THREE.MeshBasicMaterial({color:col}));const a=Math.random()*6.28,b=Math.random()*1.4,sp=rnd(6,11);
  spawn(pGeo.cube,m,x,1.2,z,Math.cos(a)*Math.cos(b)*sp,Math.sin(b)*sp+3,Math.sin(a)*Math.cos(b)*sp,rnd(.6,1),{g:-10})}localFlash79(x,2.5,z,1.7);noise(.3,.2,900);tone(160,.3,'sine',.06,60)}
const SFXF={splat(far){const k=far?.35:1;noise(.18,.2*k,1400);tone(220,.15,'sine',.05*k,90)},stick(far){const k=far?.35:1;tone(260,.25,'sine',.05*k,140);setTimeout(()=>tone(180,.3,'sine',.04*k,320),150)},slip(far){const k=far?.35:1;tone(900,.35,'sine',.06*k,200);setTimeout(()=>tone(500,.2,'triangle',.04*k,900),120)},drop(){tone(300,.08,'square',.03,180)},
  mirror(){for(let i=0;i<4;i++)setTimeout(()=>tone(600+i*220,.09,'sine',.045,1400-i*200),i*60)}};
// ===== cake / gum projectiles and the firework rocket =====
// A small, real layered cake. One vertex-coloured mesh, no extra textures
// or per-frame parts. Collision dimensions and item rules are untouched.
const cakeGeo=()=>cg('cakeG79',()=>{
 const parts=[],add=(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>parts.push([geo,c,M4(x,y,z,rx,ry,rz,sx,sy,sz)]);
 const lat=(c,pts)=>add(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),20),c);
 // A thin chocolate base, sponge and strawberry filling.
 lat(0x87513a,[[0,-.17],[.414,-.17],[.446,-.15],[.446,-.125],[.414,-.113],[0,-.113]]);
 lat(0xe4ad73,[[0,-.115],[.411,-.115],[.425,-.10],[.425,-.025],[.411,-.018],[0,-.018]]);
 lat(0xcb654d,[[0,-.02],[.423,-.02],[.427,-.005],[.427,.024],[.423,.035],[0,.035]]);
 lat(0xecc087,[[0,.03],[.417,.03],[.425,.046],[.425,.119],[.413,.132],[0,.132]]);
 // Raspberry glaze with a truly rounded top and tiny drips over the side.
 lat(0xf6afbd,[[0,.126],[.416,.126],[.438,.143],[.447,.174],[.432,.202],[.405,.217],[.28,.224],[0,.224]]);
 const dollop=cg('cake79dollop',()=>new THREE.SphereGeometry(1,8,5));
 for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.sin(a),z=Math.cos(a);
  add(dollop,0xe688a0,x*.419,.133-(i%3)*.008,z*.419,0,a,0,.048,.077+(i%2)*.018,.032);
  add(dollop,0xfde5c7,x*.319,.234,z*.319,0,0,0,.066,.048,.066);
  add(dollop,0xcf3a44,x*.319,.275,z*.319,0,0,0,.025,.025,.025)
 }
 // A strawberry cap, green leaves and seeds read from an overhead view.
 add(dollop,0xd93e45,0,.26,0,0,0,0,.115,.10,.118);
 add(dollop,0xf16a61,0,.304,0,0,0,0,.080,.072,.082);
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5;add(dollop,0x709154,Math.sin(a)*.045,.372,Math.cos(a)*.045,0,a,-.24,.023,.011,.058)}
 for(let i=0;i<10;i++){const a=i*2.39996;add(dollop,0xf4cb81,Math.sin(a)*.090,.278+(i%3)*.024,Math.cos(a)*.090,0,a,0,.009,.012,.008)}
 return vcGeo(parts)
});
const cakeMaterial79=()=>cg('cake79material',()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:0,envMapIntensity:.30}));

const gumM=new THREE.MeshStandardMaterial({color:0xff6ab8,roughness:.35}),creamM=new THREE.MeshLambertMaterial({color:0xffe6c6}),cakeJam79=new THREE.MeshLambertMaterial({color:0xe98e9a}),cakeDrop79=cg('cake79dropgeo',()=>new THREE.IcosahedronGeometry(.12,0));
function aimDir(c){let a=c.a,best=null,bd=16;for(const o of G.cars)if(o!==c&&o.alive&&!o.falling&&(G.mode!=='soccer'||o.team!==c.team)){const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d<bd&&Math.abs(wrap(Math.atan2(dx,dz)-c.a))<.55){bd=d;best=o}}
  if(best){const t=bd/14;a=Math.atan2(best.x+best.vx*t-c.x,best.z+best.vz*t-c.z)}return [a,best?bd:9]}
function throwItem(c,kind){const S=MP;if(!S)return;S.proj=S.proj||[];if(kind==='cake')c.cakeN--;else c.gumN--;const [a,d]=aimDir(c),sp=kind==='cake'?14:9,T=Math.max(.35,Math.min(.9,d/sp)),fx=Math.sin(a),fz=Math.cos(a);
  const m=new THREE.Mesh(kind==='cake'?cakeGeo():cg('gumBall',()=>new THREE.SphereGeometry(.32,12,9)),kind==='cake'?cakeMaterial79():gumM);m.castShadow=true;scene.add(m);
  S.proj.push({kind,m,by:c,x:c.x+fx*(c.hl+.6),z:c.z+fz*(c.hl+.6),y:.9,vx:fx*sp+c.vx*.3,vz:fz*sp+c.vz*.3,vy:(G.grav||30)*T*.5-.9/T,t:0});tone(kind==='cake'?500:700,.12,'triangle',.04,kind==='cake'?300:1200);if(c.player)buzz(10)}
function projStep(dt){const S=MP,gr=G.grav||30;for(let i=S.proj.length-1;i>=0;i--){const q=S.proj[i];q.t+=dt;q.vy-=gr*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.m.position.set(q.x,q.y,q.z);q.m.rotation.x+=dt*(q.kind==='cake'?3:8);
    let hit=null;for(const c of G.cars)if(c!==q.by&&c.alive&&!c.falling&&Math.abs((c.y||0)+.6-q.y)<1.2&&Math.hypot(c.x-q.x,c.z-q.z)<c.hw+.5){hit=c;break}
    if(hit||q.y<=.15||q.t>3){scene.remove(q.m);S.proj.splice(i,1);
      if(q.kind==='cake'){for(let k=0;k<18;k++)spawn(cakeDrop79,k%4===0?cakeJam79:creamM,q.x,Math.max(.3,q.y),q.z,rnd(-4,4),rnd(2,6),rnd(-4,4),rnd(.5,.9),{s:rnd(.8,1.4)});SFXF.splat(!(hit&&hit.player));
        if(hit&&!(hit.shieldT>0)){hit.cakeT=3;hit.hitBy=q.by;hit.hitAt=G.T;if(hit.player){creamShow();buzz(40)}else{emote(hit,pick(['😵','🤢','😡']));if(q.by.player)flash('🎂 Влучив тортом!',.8,true)}}}
      else{const x=hit?hit.x:q.x,z=hit?hit.z:q.z;gumAt(x,z,q.by);if(hit&&!(hit.shieldT>0))gumStick(hit,S.gums[S.gums.length-1])}}}}
function creamShow(){
 const e=$('cream');
 // Four peripheral splashes, measured against the shorter screen side.
 // Keep the entire centre and controls visible even in landscape. Reuse
 // existing children so a repeat hit never forces the overlay to blink off/on.
 if(!e.children.length){
  const pos=[[2,24,17,13,16],[77,27,19,15,-26],[12,63,14,12,44],[83,62,15,12,-12]];
  for(const [x,y,w,h,ang] of pos){const d=document.createElement('i');d.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'vmin;height:'+h+'vmin;transform:rotate('+ang+'deg)';e.appendChild(d)}
 }
 e.classList.add('on');flash('🎂 Крем на склі!',1,true)
}
function gumAt(x,z,by){const S=MP;S.gums=S.gums||[];if(S.gums.length>=6){const o=S.gums.shift();S.root.remove(o.m);scene.remove(o.str)}
  const m=new THREE.Mesh(cg('gumPud',()=>new THREE.CircleGeometry(1,18).rotateX(-Math.PI/2)),cg('gumPM',()=>new THREE.MeshStandardMaterial({color:0xff6ab8,roughness:.25,transparent:true,opacity:.92})));m.position.set(x,.03,z);m.scale.set(1.2,1,1.2*rnd(.75,1));m.rotation.y=rnd(0,6);S.root.add(m);
  const str=new THREE.Mesh(cg('gumStr',()=>new THREE.CylinderGeometry(.06,.1,1,6).translate(0,.5,0).rotateX(Math.PI/2)),gumM);str.visible=false;scene.add(str);
  S.gums.push({x,z,m,str,by,exp:G.T+12})}
function gumStick(c,g){if(c.gumT>0)return;c.gumT=2;c.gumG=g;c.hitBy=g.by;c.hitAt=G.T;SFXF.stick(!c.player);if(c.player){flash('🍬 Прилип!',.8,true);buzz(30)}else if(Math.random()<.5)emote(c,pick(['😫','😡','🤪']))}
function gumStep(dt){const S=MP;for(let i=S.gums.length-1;i>=0;i--){const g=S.gums[i];if(G.T>g.exp){S.root.remove(g.m);scene.remove(g.str);S.gums.splice(i,1);continue}
    for(const c of G.cars)if(c.alive&&!c.falling&&!c.air&&!(c.gumT>0)&&!(c.gumCd>G.T)&&Math.hypot(c.x-g.x,c.z-g.z)<1.15&&!(c.shieldT>0)){gumStick(c,g);c.gumCd=G.T+3.5}}
  for(const c of G.cars){const g=c.gumG;if(!g||!(c.gumT>0))continue;const dx=c.x-g.x,dz=c.z-g.z,d=Math.hypot(dx,dz);g.str.visible=d>.4;if(d>.4){g.str.position.set(g.x,.15,g.z);g.str.lookAt(c.x,.35,c.z);g.str.scale.set(1/(1+d*.4),1/(1+d*.4),d)}}}
function rocketGo(c){c.rkN--;const [a,d]=aimDir(c);c.a=a;const fx=Math.sin(a),fz=Math.cos(a),T=28/(G.grav||30),v=clamp(d/T,6,14);c.air=true;c.springJ=true;c.rkF=1;c.vy=14;c.y=Math.max(c.y,.05);c.vx=fx*v;c.vz=fz*v;puff(c.x,.3,c.z,1.5);
  for(let i=0;i<4;i++)setTimeout(()=>tone(300+i*250,.15,'sawtooth',.04,800+i*250),i*60);if(c.player){shake=.25;buzz(30);flash('🎆 Феєрверк!',.7,true)}}
function setGiant(c,on){if(on&&c.tiny)setTiny(c,false);if(!!c.giant===on)return;c.giant=on;const k=on?1.32:1/1.32;c.hw*=k;c.hl*=k;c.m=on?c.spec.m*2.2:c.spec.m;c.I=c.m*((2*c.hw)**2+(2*c.hl)**2)/12;c.gs=on?1.35:1}

// collision of a car with a static or moving circle (palm, AC unit, wrecking ball)
function circleHit(C,o,vx,vz,e){
  const dx=o.x-C.x,dz=o.z-C.z,rr=C.hl+C.hw+o.r;if(dx*dx+dz*dz>rr*rr)return 0;
  const c=Math.cos(C.a),s=Math.sin(C.a),lx=dx*c-dz*s,lz=dx*s+dz*c,qx=clamp(lx,-C.hw,C.hw),qz=clamp(lz,-C.hl,C.hl);
  let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez),nlx,nlz,pen;
  if(d>1e-5){if(d>=o.r)return 0;nlx=ex/d;nlz=ez/d;pen=o.r-d}else{
    // Circle centre inside the car: exit through the closest face, not
    // unconditionally through a bumper. This avoids metre-scale sideways
    // contacts becoming longitudinal jumps (train, posts, prop overlaps).
    const mx=C.hw-Math.abs(lx),mz=C.hl-Math.abs(lz);
    if(mx<mz){nlx=Math.sign(lx)||1;nlz=0;pen=o.r+mx}
    else{nlx=0;nlz=Math.sign(lz)||1;pen=o.r+mz}
  }
  const cx=d>1e-5?qx:nlx?nlx*C.hw:qx,cz=d>1e-5?qz:nlz?nlz*C.hl:qz;
  const nx=nlx*c+nlz*s,nz=-nlx*s+nlz*c,px=C.x+cx*c+cz*s,pz=C.z-cx*s+cz*c; // n: car -> circle
  if(((C.player&&!G.auto)||C.net)&&Math.hypot(vx,vz)<.75)
    parkingBumperContact(C,nx,nz,cz);
  C.x-=nx*pen;C.z-=nz*pen;
  const rx=px-C.x,rz=pz-C.z,cvx=C.vx+C.w*rz,cvz=C.vz-C.w*rx,vn=(vx-cvx)*nx+(vz-cvz)*nz;if(vn>=0)return 0;
  const r=rxn(rx,rz,nx,nz),j=-(1+e)*vn/(1/C.m+r*r/C.I);impulse(C,-j,nx,nz,rx,rz);C.hitT=Math.max(C.hitT,.35);
  if(-vn>=10)panelImpact(C,px,pz,-vn);
  if(-vn>5){sparks(px,pz,6);if(C.player){SFX.hit(-vn);shake=Math.min(.3,-vn*.02)}}
  return -vn}

// Project the wheelbase onto the direction of the slope. At the toe only
// the leading axle climbs. Above the lip, keep the tangent until release.
function rampSample(c,r,x=c.x,z=c.z,a=c.a){
  const s=Math.sin(r.a),co=Math.cos(r.a),dx=x-r.x,dz=z-r.z;
  const u=dx*s+dz*co,v=dx*co-dz*s;
  const ray=a-r.a,span=Math.max(.25,(c.ride?c.ride.base*.5:c.hl*.56)*Math.abs(Math.cos(ray))+c.hw*.78*Math.abs(Math.sin(ray)));
  const progress=clamp((u+span)/(2*span),0,1);
  // A finite, continuous suspension support surface, including the open toe
  // and the exact lip. The same sampler is used at the previous physics pose.
  const height=r.h/r.len*clamp(u<span?span*progress*progress:u,0,r.len);
  return {r,s,co,u,v,span,progress,height,along:c.vx*s+c.vz*co};
}
function rampAt(c){
  for(const r of MP.ramps){
    if(r.on===false||!r.g.visible||Math.abs(c.x-r.x)>r.len+r.w||Math.abs(c.z-r.z)>r.len+r.w)continue;
    const q=rampSample(c,r);
    if(Math.abs(q.v)<r.w/2&&q.u>=-q.span&&q.u<=r.len)return q;
  }
  return null;
}
function leaveRamp(c,slope,speed,deckSpeed=0){
  // Resolve only the uphill component. Sideways momentum is preserved.
  c.vy=speed*slope+deckSpeed;
  c.onRamp=null;c.air=true;c.leaf=0;c.rampFlight=true;
  if(c.player&&speed>7)SFX.dash();
}
function townDeck(x,z){
  return ZD.ztown.rects.find(r=>Math.abs(x-r[0])<=r[2]&&Math.abs(z-r[1])<=r[3])
}
// Calibrate a marked city jump to the actual roof ahead, including
// the leading bumper of long cars. The old fixed launch velocity could
// clear the roof at the centre of a short car but hit its wall with a
// longer one. Keep natural sideways momentum: only a forward run on the
// marked lane gets this local trajectory, never a side exit.
// A zombie follows the same authored launch lane as a player. Resolve the
// actual accessible roof, not the old radial-map coordinate assumptions.
function townRampFor110(deck,ramps){
 const candidate=deck[6]==='land'?ZD.ztown.rects.find(r=>r[6]==='jump'&&r[7]===deck[7]):deck;
 if(!candidate)return null;
 return ramps.find(q=>{
   const a=q.a,u=Math.sin(a),v=Math.cos(a),dx=candidate[0]-q.x-u*q.len,dz=candidate[1]-q.z-v*q.len;
   const near=dx*u+dz*v-Math.abs(u)*candidate[2]-Math.abs(v)*candidate[3];
   const side=Math.abs(dx*v-dz*u),width=Math.abs(v)*candidate[2]+Math.abs(u)*candidate[3];
   return Math.abs(Math.sin(a-candidate[7]))<1e-5&&Math.cos(a-candidate[7])>.99&&near>0&&near<9&&side<width-.5
 })||null
}
function townLaunch(c,s,co,ox,oz,y,speed){
  const sideways=c.vx*co-c.vz*s,gravity=G.grav||30;
  const target=ZD.ztown.rects.map(r=>{
    const dx=r[0]-ox,dz=r[1]-oz,centre=dx*s+dz*co,lateral=dx*co-dz*s;
    const depth=Math.abs(s)*r[2]+Math.abs(co)*r[3],width=Math.abs(co)*r[2]+Math.abs(s)*r[3];
    return {r,centre,lateral,width,near:centre-depth};
  }).filter(d=>d.near>0&&d.near<9&&Math.abs(d.lateral)<d.width-.5)
    .sort((a,b)=>a.near-b.near)[0];
  if(!target)return false;
  const nose=c.hl*Math.abs(Math.sin(c.a)*s+Math.cos(c.a)*co)+c.hw*Math.abs(Math.sin(c.a)*co-Math.cos(c.a)*s);
  const clearance=Math.max(.35,target.near-nose-.16),rise=target.r[4]+.2-y;
  // Air drag in rampStep gives travel v*t/(1+k*v*t) integrated as log.
  // Choose the fastest trajectory that clears the leading wall and descends
  // near the centre of the roof, with headroom for the fixed physics tick.
  const fastest=clamp(speed,17.5,20);
  for(let forward=fastest;forward>=10;forward-=.25){
    const drag=.018*Math.hypot(forward,sideways)/forward;
    const time=d=>Math.expm1(drag*d)/(drag*forward);
    const landT=time(target.centre),edgeT=time(clearance);
    const vy=rise/landT+.5*gravity*landT;
    if(vy*edgeT-.5*gravity*edgeT*edgeT<rise+.14||vy>17)continue;
    if(Math.abs(target.lateral-sideways/forward*target.centre)>target.width-c.hw*.65)continue;
    c.vx+=s*(forward-speed);c.vz+=co*(forward-speed);c.vy=vy;return true;
  }
  return false;
}
function roofExit(c,r){
  const a=r[7],s=Math.sin(a),co=Math.cos(a),dx=c.x-r[0],dz=c.z-r[1];
  const speed=c.vx*s+c.vz*co;
  c.roof=null;c.air=true;c.rampFlight=true;c.vy=0;
  if(r[6]==='jump'&&dx*s+dz*co>=7&&Math.abs(dx*co-dz*s)<3.15&&speed>5){
    if(!townLaunch(c,s,co,c.x,c.z,c.y,speed)){
      const push=Math.max(0,17-speed);
      c.vx+=s*push;c.vz+=co*push;c.vy=clamp(174/Math.max(17,speed),6,10.2);
    }
    if(c.player)SFX.dash()
  }
}
// Treat the sides and high back of a ramp as a solid wedge against the
// complete oriented car hull, not the car's centre. The toe stays open.
function rampHull77(c,r,x=c.x,z=c.z,a=c.a){
 const s=Math.sin(r.a),co=Math.cos(r.a),dx=x-r.x,dz=z-r.z;
 const C=Math.cos(a-r.a),S=Math.sin(a-r.a),ac=Math.abs(C),as=Math.abs(S);
 const hl=c.hl+.045,hw=c.hw+.045;
 return {s,co,u:dx*s+dz*co,v:dx*co-dz*s,C,S,ac,as,hl,hw,du:hl*ac+hw*as,dv:hl*as+hw*ac}
}
// SAT against the horizontal cross-section of the actual solid wedge below
// the wheels. Using both car axes prevents false contact at rotated corners.
function rampOverlap77(q,r,y){
 const lo=Math.max(0,(Math.max(0,y)+.12)*r.len/Math.max(.001,r.h));
 if(lo>=r.len)return false;
 const a=(r.len-lo)*.5,b=r.w*.5,du=q.u-(lo+a),dv=q.v;
 return Math.abs(du)<a+q.du&&Math.abs(dv)<b+q.dv&&
  Math.abs(du*q.C+dv*q.S)<q.hl+a*q.ac+b*q.as&&
  Math.abs(-du*q.S+dv*q.C)<q.hw+a*q.as+b*q.ac
}
function rampPush77(c,r,q,side){
 // side: 1 right, -1 left, 0 lip/back. Resolve the whole hull and
 // remove only the inward normal velocity. Tangential drift remains.
 const nx=side?q.co*side:q.s,nz=side?-q.s*side:q.co;
 const pen=side?r.w*.5+q.dv-side*q.v:r.len+q.du-q.u;
 if(pen<=0)return false;
 c.x+=nx*(pen+.012);c.z+=nz*(pen+.012);
 const vn=c.vx*nx+c.vz*nz;
 if(vn<0){c.vx-=nx*vn*1.10;c.vz-=nz*vn*1.10;if(-vn>3)c.sq=Math.max(c.sq||0,.25)}
 return true
}
function rampShell77(c,dt,previous=null){
 if(!MP?.ramps?.length||c.ufo||c.carried||c.leaf||c.roof||c.falling)return 0;
 let hits=0;
 const old=previous||{x:c.x-c.vx*dt,z:c.z-c.vz*dt,a:c.a-(c.w||0)*dt};
 const y=c.air?Math.min(c.y,c.y+dt*(c.vy-.5*(G.grav||30)*dt)):c.y;
 for(const r of MP.ramps){
  if(r.on===false||!r.g.visible||r.h<.08)continue;
  const dx=c.x-r.x,dz=c.z-r.z,reach=r.len+r.w+c.hl+c.hw;
  if(Math.abs(dx)>reach||Math.abs(dz)>reach){if(c.rampExit77===r)c.rampExit77=null;continue}
  const q=rampHull77(c,r),b=r.w*.5;
  // A car legitimately rolling/jumping off its current ramp is allowed to
  // overhang the edge while already supported. Clear the exemption as soon
  // as the complete body has left, or immediately if it moves back in.
  if(c.rampExit77===r){
   const crossing=Math.abs(q.v)<b+q.dv&&q.u+q.du>0&&q.u-q.du<r.len;
   if(!crossing)c.rampExit77=null;
   else {const v=c.vx*q.co-c.vz*q.s,u=c.vx*q.s+c.vz*q.co;
    if((q.u>=r.len&&u>=-.05)||(Math.abs(q.v)>=b&&q.v*v>=-.05))continue;
    if(c.air&&q.u>=r.len-.25&&u>=-.05)continue;
    c.rampExit77=null}
  }
  if(c.onRamp===r)continue;
  if(!rampOverlap77(q,r,y))continue;
  const prev=rampHull77(c,r,old.x,old.z,old.a);
  // First wall crossed determines the response, even if a high-speed
  // impact or another car has shoved the centre already into the wedge.
  const sides=[];
  // The preceding pose's centre can be outside even after a collision has
  // pushed a rotated bumper into the face. The old full-hull-only test lost
  // which face was crossed in precisely that case (including airborne cars).
  if(q.v>=b||prev.v>=b-.04)sides.push([1,b+q.dv-q.v]);
  if(q.v<=-b||prev.v<=-b+.04)sides.push([-1,b+q.dv+q.v]);
  if(q.u>=r.len||prev.u>=r.len-.04)sides.push([0,r.len+q.du-q.u]);
  if(!sides.length){
    // Repair a genuinely embedded chassis after a large car/car or prop
    // impulse. Do not confuse a descending top contact or open toe with a
    // solid side: both the prior and the current support must be above it.
    const a=rampSample(c,r,old.x,old.z,old.a),b0=rampSample(c,r);
    if(a.height>c.y+.10&&b0.height>y+.10){
      sides.push([1,b+q.dv-q.v],[-1,b+q.dv+q.v],[0,r.len+q.du-q.u])
    }else continue
  }
  // A legitimate front approach has an open toe, not a blocking wall.
  // Entry from the side/back still blocks if a corner is well past the toe.
  sides.sort((a,b)=>a[1]-b[1]);
  if(rampPush77(c,r,q,sides[0][0]))hits++;
 }
 return hits
}

function rampStep(c,dt,previous=null){
  if(c.ufo||c.carried||c.leaf)return;
  if(toyBridgeStep80(c,dt,previous))return;
  const gravity=G.grav||30;
  const town=MP.map==='ztown';
  if(town&&c.roof){
    if(c.air)c.roof=null;
    else{
      if(townDeck(c.x,c.z)!==c.roof)roofExit(c,c.roof);
      return
    }
  }
  rampShell77(c,dt,previous);
  let q=rampAt(c);
  if(c.air){
    c.onRamp=null;
    const oldY=c.y;
    c.y+=dt*(c.vy-.5*gravity*dt);c.vy-=gravity*dt;
    // Drag mainly affects high-speed dash jumps. Keep low gravity on the Moon.
    if(c.rampFlight){
      const drag=Math.exp(-.018*Math.hypot(c.vx,c.vz)*dt);
      c.vx*=drag;c.vz*=drag;
    }
    // If the car reaches the tall back edge of an opposing landing ramp
    // below its lip, it cannot pass through the solid wedge.
    if(q&&q.along<0&&q.u-q.along*dt>=q.r.len){
      const t=dt-(q.u-q.r.len)/q.along;
      const atLip=oldY+(c.vy+gravity*(dt-.5*t))*t;
      if(atLip<q.r.h-.055){
        const retreat=q.r.len-q.u+rampHull77(c,q.r).du+.012;
        c.x+=q.s*retreat;c.z+=q.co*retreat;
        c.vx-=q.s*q.along*1.14;c.vz-=q.co*q.along*1.14;
        c.sq=.45;q=null;
        if(c.player)SFX.hit(6);
      }
    }
    // Relative vertical speed against the actual sampled surface, rather
    // than just forward velocity. Steering changes wheelbase projection and
    // hence ride height; a fast diagonal landing can otherwise miss contact.
    const tangent=q?q.along*q.progress*q.r.h/q.r.len:0;
    const prior=q&&previous?rampSample(c,q.r,previous.x,previous.z,previous.a):null;
    const priorHeight=q?(prior?prior.height:q.height-tangent*dt):0;
    const slopeSpeed=q&&dt>0?clamp((q.height-priorHeight)/dt,-34,34):tangent;
    const touchdown=q&&oldY>=priorHeight-.06&&c.y<=q.height&&c.vy<=slopeSpeed;
    const deck=town&&c.vy<=0&&townDeck(c.x,c.z);
    const landed=deck&&oldY>=deck[4]+.18&&c.y<=deck[4]+.2;
    if(landed||touchdown||c.y<=0){
      const impact=Math.max(0,(touchdown?slopeSpeed:0)-c.vy),fromRamp=c.rampFlight;
      c.y=landed?deck[4]+.2:touchdown?q.height:0;c.onRamp=touchdown?q.r:null;
      if(town)c.roof=landed?deck:null;
      c.air=false;c.vy=0;c.rampFlight=false;c.landing=impact;
      // Resolve the vertical landing load along the ramp normal, with bounded
      // damping. A sloping deck transfers some shock into downhill motion;
      // level ground scrubs only a small fraction of speed. Calibrated city
      // roof landings and spring effects keep their original trajectories.
      if(touchdown&&!landed){
        const slope=q.r.h*q.progress/q.r.len;
        const j=Math.min(4.5,impact*slope/(1+slope*slope)*.58);
        c.vx-=q.s*j;c.vz-=q.co*j;
      }else if(!landed&&!c.springJ&&fromRamp&&impact>3){
        const keep=1-clamp((impact-3)*.005,0,.06);
        c.vx*=keep;c.vz*=keep
      }

      if(c.player&&landed&&impact>5&&memeOn()){
        const w=memeWitness(c,15);if(w)memeSay(w,'roof',.8)
      }
      if(impact>3)puff(c.x,c.y+.21,c.z,clamp(impact*.07,.3,1));
      if(c.springJ)springLand(c);
      if(c.rkF){c.rkF=0;fireworkBurst(c.x,c.z)}
      if(c.player&&impact>4){shake=Math.max(shake,Math.min(.24,impact*.014));SFX.hit(Math.min(10,impact*.7))}
    }else if(c.rkF&&Math.random()<dt*40){
      const col=pick([0xffd23f,0xff3b5c,0x4dc8ff,0x9dff3a,0xffffff]);
      const m=trailM[col]||(trailM[col]=new THREE.MeshBasicMaterial({color:col}));
      spawn(pGeo.cube,m,c.x,c.y+.4,c.z,rnd(-1,1)-c.vx*.2,rnd(-1,1),rnd(-1,1)-c.vz*.2,.5,{g:-6});
    }
    return;
  }
  if(c.onRamp&&(!q||q.r!==c.onRamp)){
    const end=rampSample(c,c.onRamp),r=end.r;
    c.onRamp=null;
    if(r.on!==false&&r.g.visible&&end.u>=r.len&&end.along>0&&Math.abs(end.v)<=r.w/2){
      c.y=r.h;c.rampExit77=r;
      // Bridge jump strip: help a committed run-up, preserve drift and fast dashes.
      let launch=end.along;
      if(MP.map==='bridge'&&launch<15.2){
        const push=Math.min(15.2-launch,Math.max(0,launch-7)*1.6);
        c.vx+=end.s*push;c.vz+=end.co*push;launch+=push
      }
      leaveRamp(c,r.h/r.len,launch);
      if(town&&launch>3){
        const ox=r.x+end.s*r.len+end.co*end.v,oz=r.z+end.co*r.len-end.s*end.v;
        if(!townLaunch(c,end.s,end.co,ox,oz,r.h,launch)){
          const push=Math.max(0,17.5-launch);
          c.vx+=end.s*push;c.vz+=end.co*push;launch+=push;
          c.vy=clamp(220/launch,10.5,12.6);
        }
      }
      // Account for the fraction of this time step beyond the lip.
      const t=clamp((end.u-r.len)/end.along,0,dt);
      c.y+=t*(c.vy-.5*gravity*t);c.vy-=gravity*t;
      return;
    }
    // Rolling off a side edge is a drop, not a boosted jump. Sample the
    // exact crossing and retain the modest vertical tangent speed generated
    // by the tyres, so a diagonal exit does not freeze or pop vertically.
    if(c.y>.045){
      let t=0,q0=end;
      if(previous&&r.on!==false&&r.g.visible&&Math.abs(end.v)>r.w/2){
        const prev=rampSample(c,r,previous.x,previous.z,previous.a),dv=end.v-prev.v;
        if(Math.abs(dv)>1e-6&&Math.abs(prev.v)<=r.w/2+.03){
          const a=clamp((Math.sign(end.v)*r.w/2-prev.v)/dv,0,1);
          q0=rampSample(c,r,previous.x+(c.x-previous.x)*a,previous.z+(c.z-previous.z)*a,c.a);
          c.y=q0.height;t=(1-a)*dt
        }
      }
      c.rampExit77=r;c.air=true;c.vy=clamp(q0.along*q0.progress*r.h/r.len,-16,2.4);c.rampFlight=true;
      c.y=Math.max(0,c.y+t*(c.vy-.5*gravity*t));c.vy-=gravity*t;
      return;
    }
    c.y=0;
  }
  if(!q)return;
  const {r,u,v,s,co,height,progress}=q;
  if(!c.onRamp&&height>c.y+.165){
    // Slide along the vertical wall instead of snapping up from below.
    const fromBack=r.len-u<r.w*.5-Math.abs(v),sign=v<0?-1:1;
    rampPush77(c,r,rampHull77(c,r),fromBack?0:sign);return;
  }
  c.onRamp=r;c.y=height;
  // Lower gearing offsets part of the grade only under uphill throttle.
  const power=(c.throttle||0)*Math.max(0,Math.cos(c.a-r.a));
  const gravityAlong=gravity*r.h/Math.hypot(r.h,r.len)*progress*(1-.65*power);
  c.vx-=s*gravityAlong*dt;c.vz-=co*gravityAlong*dt;
}

