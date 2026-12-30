// ================= RENDER =================
let hurtT=0,shake=0,layoutDirty=true,freeRect=null,freezeSpin=false;
// swipe to turn the car in the menu and garage, with inertia; slow auto-spin comes back after a pause
// Home orbits the hero in its fixed arena. Garage retains its original turntable.
let spinDrag=null,spinV=.5,spinT=0,homeYaw=0;
const orbit=$('gOrbit'),recenter=$('gCenter'),contacts=new Map();
const view3={zoom:1,x:0,y:0,pitch:0,manual:false};
let lastTap=null;
function stopOrbit(){
  contacts.clear();spinDrag=null;lastTap=null;spinV=0;spinT=performance.now();
}
function resetOrbit(){
  stopOrbit();
  Object.assign(view3,{zoom:1,x:0,y:0,pitch:0,manual:false});
  recenter.classList.add('hide');
}
function centerCar(){
  resetOrbit();
  const rear=inspectCar&&showCar?.plan?.some(p=>p.engine&&p.dir<0);
  showSpin.rotation.y=kitDraft?[.78,.41,Math.PI/2,2.7][kitDraft.zone+1]:
    ridePage!==null?(ridePage==='f'?.22:ridePage==='r'?Math.PI-.22:1.28):
    inspectCar?(rear?2.49:.65):.927;
}
recenter.onclick=centerCar;
function manualView(){
  view3.manual=true;
  recenter.classList.remove('hide');
  const label='↺  '+Number(view3.zoom.toFixed(1))+'×';
  if(recenter.textContent!==label)recenter.textContent=label;
}
function scaleCar(factor,x,y,dx=0,dy=0){
  const fr=freeRect;if(!fr)return;
  const z=clamp(view3.zoom*factor,1,3),k=z/view3.zoom;
  const limit=(v,size)=>clamp(v,-size*(z-1)*.47,size*(z-1)*.47);
  view3.x=limit(view3.x*k+(x-fr.x-fr.w/2)*(1-k)+dx,fr.w);
  view3.y=limit(view3.y*k+(y-fr.y-fr.h/2)*(1-k)+dy,fr.h);
  view3.zoom=z;spinV=0;manualView();
}
function pinch(){
  const [a,b]=contacts.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))};
}
orbit.onpointerdown=e=>{
  if(G||screen!=='garage'||e.button!==0||contacts.size>=2)return;
  e.preventDefault();orbit.setPointerCapture(e.pointerId);
  const x=e.clientX,y=e.clientY,t=performance.now();
  const p={id:e.pointerId,x,y,t,x0:x,y0:y,t0:t,tap:!contacts.size};
  contacts.set(p.id,p);spinDrag=p;spinV=0;spinT=t;
  if(contacts.size===2){lastTap=null;for(const q of contacts.values())q.tap=false}
};
orbit.onpointermove=e=>{
  const p=contacts.get(e.pointerId);if(!p)return;
  const old=contacts.size===2?pinch():null,now=performance.now();
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(p.tap&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<4)return;
  p.tap=false;p.x=e.clientX;p.y=e.clientY;
  if(old){
    const cur=pinch();
    scaleCar(cur.d/old.d,old.x,old.y,cur.x-old.x,cur.y-old.y);
  }else{
    const d=dx*.011/Math.sqrt(view3.zoom);
    showSpin.rotation.y+=d;
    view3.pitch=clamp(view3.pitch+dy*.006/Math.sqrt(view3.zoom),.065-orbitBase(),1.42-orbitBase());
    spinV=spinV*.35+.65*d/Math.max(.01,(now-p.t)/1000);
    manualView();
  }
  spinT=p.t=now;
};
function orbitBase(){return (ridePage===null?.286:.147)+opening*.213}
function endOrbit(e){
  const p=contacts.get(e.pointerId);if(!p)return;
  const now=performance.now();contacts.delete(p.id);spinT=now;
  spinDrag=contacts.values().next().value||null;
  if(spinDrag){spinDrag.t=now;spinV=0;return}
  spinV=e.type==='pointerup'&&now-p.t<85?clamp(spinV,-3,3):0;
  if(e.type==='pointerup'&&p.tap&&now-p.t0<280){
    if(lastTap&&now-lastTap.t<330&&Math.hypot(lastTap.x-p.x,lastTap.y-p.y)<30)centerCar();
    else lastTap={x:p.x,y:p.y,t:now};
  }else lastTap=null;
}
orbit.onpointerup=orbit.onpointercancel=orbit.onlostpointercapture=endOrbit;
orbit.addEventListener('wheel',e=>{
  e.preventDefault();scaleCar(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-240,240)*.00165),e.clientX,e.clientY);
},{passive:false});
for(const event of ['gesturestart','gesturechange'])orbit.addEventListener(event,e=>e.preventDefault(),{passive:false});
addEventListener('blur',stopOrbit);
addEventListener('orientationchange',resetOrbit);

addEventListener('pointerdown',e=>{if(G||screen!=='home')return;if(e.target.closest('button,.panel,.card,.modal,input,.rail,.bar,a,.ci'))return;spinDrag={id:e.pointerId,x:e.clientX,t:performance.now()};spinV=0;spinT=performance.now()});
addEventListener('pointermove',e=>{if(screen!=='home'||!spinDrag||e.pointerId!==spinDrag.id)return;const now=performance.now(),dx=e.clientX-spinDrag.x,d=dx*.011;homeYaw=(homeYaw-d)%(2*Math.PI);
  const dt=Math.max(.008,(now-spinDrag.t)/1000);spinV=spinV*.4+(d/dt)*.6;spinDrag.x=e.clientX;spinDrag.t=now;spinT=now});
const spinEnd=e=>{if(screen!=='home'||!spinDrag||e.pointerId!==spinDrag.id)return;if(performance.now()-spinDrag.t>120)spinV=0;spinV=clamp(spinV,-12,12);spinDrag=null;spinT=performance.now()};
addEventListener('pointerup',spinEnd);addEventListener('pointercancel',spinEnd);
const camT=new THREE.Vector3(),v3=new THREE.Vector3();
let lastW=0,lastH=0,resizePending79=true;function vpSize(){const el=document.documentElement;return [el.clientWidth||innerWidth,el.clientHeight||innerHeight]}
function resize(){resizePending79=true}
function flushResize79(){
 if(!resizePending79)return false;
 const [w,h]=vpSize();if(w<2||h<2)return false;
 resizePending79=false;
 const ratioChanged=Math.abs(renderer.getPixelRatio()-PR)>.001,sizeChanged=w!==lastW||h!==lastH;
 if(!ratioChanged&&!sizeChanged)return false;
 if(ratioChanged)renderer.setPixelRatio(PR);
 if(sizeChanged)renderer.setSize(w,h,false);
 lastW=w;lastH=h;cam.aspect=w/h;cam.updateProjectionMatrix();layoutDirty=true;return true
}
addEventListener('resize',resize);if(window.visualViewport)visualViewport.addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
if(TG)try{TG.onEvent('viewportChanged',resize);TG.onEvent('fullscreenChanged',()=>setTimeout(resize,50));TG.onEvent('safeAreaChanged',resize)}catch(e){}
setInterval(()=>{const [w,h]=vpSize();if(w!==lastW||h!==lastH)resize()},500);flushResize79();

// Fixed-step corner springs. Positive travel raises the body above the hub.
// Use world velocity differences, so rotating the car alone cannot create a force.
function suspension(c,dt){
  if(!(dt>0)||!c.v||!c.v.wheels.length)return;
  const wheels=c.v.wheels;
  if(!c.ride||c.ride.wheels!==wheels){

    const front=wheels.find(w=>w.front),rear=wheels.find(w=>!w.front);
    if(!front||!rear)return;
    const zf=front.p.position.z,zr=rear.p.position.z;
    c.ride={wheels,vx:c.vx,vz:c.vz,vy:0,air:false,grip:1,droop:0,
      base:zf-zr,mid:(zf+zr)*.5,track:Math.abs(front.p.position.x)+Math.abs(rear.p.position.x),
      ...rideParams(c.id,c.v.setup),
      corners:wheels.map(()=>({height:0,speed:0,spin:0,steer:0,load:1}))};
  }
  const r=c.ride,fx=Math.sin(c.a),fz=Math.cos(c.a);
  const ax=(c.vx-r.vx)/dt,az=(c.vz-r.vz)/dt;
  const longitudinal=clamp((ax*fx+az*fz)/32,-1,1);
  const lateral=clamp((ax*fz-az*fx)/38,-1,1);
  const forward=c.vx*fx+c.vz*fz,across=c.vx*fz-c.vz*fx;
  const landing=clamp((c.landing||(r.air&&!c.air?-r.vy:0))/12,0,1);
  c.landing=0;
  const impact=Math.max(landing,(c.sq||0)*.43);
  r.droop=c.air?1-(1-r.droop)*Math.exp(-14*dt):0;
  const steps=Math.ceil(dt*120),h=dt/steps;
  // Bicycle curvature, limited by steering lock. Inner front wheel turns more.
  const curvature=clamp(c.w*(forward<-.4?-1:1)/Math.max(3,Math.abs(forward)),-.49/r.base,.49/r.base);
  let heave=0,pitch=0,roll=0,grip=0;
  for(let i=0;i<wheels.length;i++){
    const wh=wheels[i],p=wh.p.position,q=r.corners[i],end=wh.front?1:-1,side=Math.sign(p.x);
    const target=c.air?0:r.travel*clamp(.65*longitudinal*end+.83*lateral*side,-.96,.96);
    q.speed-=impact*r.travel*39;
    for(let n=0;n<steps;n++){
      q.speed+=h*(r.rate*r.rate*(target-q.height)-2*r.damping*r.rate*q.speed);
      q.height+=q.speed*h;
      if(Math.abs(q.height)>r.travel){q.height=Math.sign(q.height)*r.travel;q.speed=0}
    }
    // A loaded tyre flattens slightly. Keep the tread planted and the rim rigid.
    q.load=c.air?0:clamp(1-.46*q.height/r.travel-.013*q.speed/r.travel,.28,1.8);
    const flex=wh.r*.019*q.load;
    wh.s.children[0].scale.set(1+.008*q.load,1-flex/wh.r,1-flex/wh.r);
    p.y=(wh.contact||wh.r)-flex-1.26*r.travel*r.droop;
    const lift=q.height-flex;
    heave+=lift;pitch+=end*lift;roll+=side*lift;
    // Load sensitivity reduces total lateral grip during weight transfer.
    grip+=Math.pow(q.load,.78);
    const angle=wh.front?Math.atan2(r.base*curvature,1-p.x*curvature):0;
    q.steer+=(angle-q.steer)*(1-Math.exp(-15*dt));
    wh.p.rotation.y=q.steer;
    if(c.air)q.spin*=Math.exp(-.6*dt);
    else q.spin=((forward-c.w*p.x)*Math.cos(q.steer)+(across+c.w*p.z)*Math.sin(q.steer))/(wh.r-flex);
    wh.s.rotation.x=(wh.s.rotation.x+q.spin*dt)%(Math.PI*2);
  }
  c.pitch=Math.atan2(pitch,2*r.base);
  c.roll=Math.atan2(roll,2*r.track);
  c.v.body.rotation.set(-c.pitch,0,c.roll);
  c.v.body.position.y=(c.v.rideHeight||0)+heave*.25-r.mid*Math.tan(c.pitch);
  r.grip=c.air?1:clamp(grip*.25,.87,1.04);
  r.vx=c.vx;r.vz=c.vz;r.vy=c.vy;r.air=c.air;c.sq=0;
}
function updateCarVisual(c,dt){
  const g=c.g;g.position.set(c.x,c.y,c.z);g.rotation.set(0,c.a,0,'YXZ');
  if(!c.falling){
    let pitch=0,roll=0;
    if(c.toyBridge80&&!c.air){
      const B=c.toyBridge80,u=(c.x-B.x*B.k)/B.k;if(B.wide90){const j=toyBridgeSample90(B,c,u);pitch=j.angle*Math.sin(c.a);roll=j.angle*Math.cos(c.a)}else if(Math.abs(u)>B.F){const a=Math.atan2(B.H,(B.L-B.F)*B.k),dir=-Math.sign(u)*Math.PI/2;pitch=a*Math.cos(dir-c.a);roll=a*Math.sin(dir-c.a)}
    }else if(c.onRamp&&!c.air){
      const q=rampSample(c,c.onRamp),angle=Math.atan2(q.r.h*q.progress,q.r.len);
      pitch=angle*Math.cos(q.r.a-c.a);roll=angle*Math.sin(q.r.a-c.a);
    }else if(c.leaf&&MP&&MP.bl){
      const dir=c.z>0?Math.PI:0;
      pitch=MP.bl.th*Math.cos(dir-c.a);roll=MP.bl.th*Math.sin(dir-c.a);
    }else if(c.air){
      const speed=c.vx*Math.sin(c.a)+c.vz*Math.cos(c.a);
      pitch=clamp(Math.atan2(c.vy,Math.max(9,Math.abs(speed)))*.68,-.22,.31)*(speed<0?-1:1);
    }
    const blend=1-Math.exp(-dt*(c.air?9:24));
    c.slopePitch=(c.slopePitch||0)+(pitch-(c.slopePitch||0))*blend;
    c.slopeRoll=(c.slopeRoll||0)+(roll-(c.slopeRoll||0))*blend;
    g.rotation.x=-c.slopePitch;g.rotation.z=c.slopeRoll;
  }
  if(c.v.cosGlow)c.v.cosGlow.visible=c.alive&&!c.falling&&!c.air&&!c.boom&&!c.carried&&!c.ufo;
  if(c.dir){const kx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),kz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0),ix=G.auto?0:inp.x+kx,iz=G.auto?0:inp.z+kz,m=Math.min(1,Math.hypot(ix,iz)),live=c.alive&&!c.falling;
    c.dir.hd.visible=live;const to=m>.15&&live?.35+.45*m:0;c.dir.sm.opacity+=(to-c.dir.sm.opacity)*Math.min(1,dt*12);c.dir.st.visible=c.dir.sm.opacity>.02;c.dir.shm.opacity=c.dir.sm.opacity*.45;
    if(m>.15)c.dir.st.rotation.y=wrap(Math.atan2(c.mirT>0?-ix:ix,iz)-c.a);const pl=1+.08*Math.sin(performance.now()/120);c.dir.st.children[1].scale.setScalar(pl)}
  if(c.falling){g.rotation.x=c.tumX;g.rotation.z=c.tumZ;if(c.boom)g.scale.setScalar(Math.max(.01,c.fallScale))}
  if(!c.boom){const gs=c.gs||1,cur=g.scale.x;if(Math.abs(cur-gs)>.002)g.scale.setScalar(cur+(gs-cur)*Math.min(1,dt*8))}
  if(c.shieldT>0&&!c.bubble){c.bubble=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshBasicMaterial({color:0x4dc8ff,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,depthWrite:false}));c.bubble.scale.set(c.v.hw*1.5,c.v.top*.75,c.v.hl*1.25);c.bubble.position.y=c.v.top*.35;g.add(c.bubble)}
  if(c.bubble){c.bubble.visible=c.shieldT>0&&!c.falling&&(c.shieldT>1.5||Math.sin(performance.now()/60)>0);c.bubble.material.opacity=.2+.08*Math.sin(performance.now()/150)}
  const fx=Math.sin(c.a),fz=Math.cos(c.a),fwd=c.vx*fx+c.vz*fz;
  if(c.player&&!G.auto&&c.alive&&!c.falling&&!c.air&&c.slip>4.5&&Math.abs(fwd)>4){c.skT=(c.skT||0)-dt;if(c.skT<=0){c.skT=.11;SFX.skid(Math.min(.09,(c.slip-4)*.012))}}
  if(!c.falling&&(c.slip>5||c.dashT>.2)&&(c.smokeT-=dt)<=0){c.smokeT=.06;if(carFxNear(c))puff(c.x-fx*c.hl,.3,c.z-fz*c.hl,.5)}
  if(!c.falling&&c.y===0&&(c.slip>3.2||(c.dashT>.15))&&Math.hypot(c.vx,c.vz)>3){if(!c.skW)c.skW=[{},{}];
    const rx=Math.cos(c.a),rz=-Math.sin(c.a),bx=c.x-fx*c.hl*.62,bz=c.z-fz*c.hl*.62;
    skidW(c.skW[0],bx-rx*c.hw*.82,bz-rz*c.hw*.82);skidW(c.skW[1],bx+rx*c.hw*.82,bz+rz*c.hw*.82);if(HI()&&(c.skidT=(c.skidT||0)-dt)<=0){c.skidT=.08;if(carFxNear(c))dust(bx,bz)}}
  // The wheel is a standalone interior part, independent of a character.
  const st=clamp(c.w*.12,-.6,.6);if(c.v.steeringWheel)c.v.steeringWheel.rotation.z=-st*2.2;
  if(c.v.cosHeadBob){const h=c.v.cosHeadBob,t=performance.now()/1000,sp=Math.hypot(c.vx,c.vz);
    h.rotation.z=-c.roll*2.2+Math.sin(t*9+c.x)*(.10+Math.min(.18,sp*.015));h.rotation.x=Math.sin(t*7.3+c.z)*.10+(c.hitT>0?Math.sin(t*28)*.22:0)}

  if(c.hpBar){const f=clamp(c.hp/c.maxHp,0,1);c.hpBar.scale.x=1.6*f;c.hpBar.material.color.setHex(f>.6?0x34d399:f>.3?0xffd23f:0xff3b5c);c.hpBar.visible=c.hpBg.visible=!c.falling}
  if(c.label)c.label.visible=!c.falling;
  if(c.updateHealth&&!c.falling)c.updateHealth();
  if(!c.falling&&c.boostT>0&&carFxNear(c)&&Math.random()<dt*40)spawn(pGeo.cube,pMat.fire,c.x-fx*c.hl,.45,c.z-fz*c.hl,-fx*6+rnd(-1,1),rnd(.5,2),-fz*6+rnd(-1,1),.25);
  if(!c.falling&&(c.burnT>0||(c.maxHp&&c.hp<c.maxHp*.3))&&carFxNear(c)&&Math.random()<dt*(c.burnT>0?25:8))puff(c.x,c.v.top*.8,c.z,.6,true);
  if(c.arrow)c.arrow.position.y=c.v.top+1.2+Math.sin(performance.now()/200)*.2;
}

// Long indoor lanes need a view based on actual motion, not the joystick or
// heading (during a skid/reverse the destination is along the velocity).
function routeCamActive(g,p){
  return !!(g&&p&&p.alive&&!p.falling&&!p.air&&p.y<.6&&!g.race&&!g.auto&&
    g.mode==='derby'&&['parking','office','garage','market','build'].includes(g.map));
}
function routeCamTarget(p,portrait){
  const speed=Math.hypot(p.vx,p.vz),look=clamp((speed-1)*.23,0,portrait?3.5:4.2);
  const ahead=look/Math.max(1,speed);
  return [p.x+p.vx*ahead,p.z+p.vz*ahead];
}
function camera(dt,now){
  if(RP.play)return; // replay owns its lens, view and shadow focus
  const w=innerWidth,h=innerHeight,t25=Math.tan(25*Math.PI/180);
  // The top-down camera needs a tighter near plane in *every* match,
  // including ghost/spectator views. Leave the low garage lens untouched.
  const tightDepth=G&&(G.mode==='soccer'||MP?.pin||isZ(G.map)||G.map==='toys');
  if(!G&&cam.near!==.8){cam.near=.8;cam.updateProjectionMatrix()}
  if(!G){ // showroom
    if(!layoutDirty&&(now-(camera.lt||0)>500||camera.lw!==w||camera.lh!==h)){layoutDirty=true}
    if(layoutDirty){layoutDirty=false;camera.lt=now;camera.lw=w;camera.lh=h;const p=document.querySelector(`#${screen} .panel`),bar=document.querySelector(`#${screen} .bar`);
      if(p){const r=p.getBoundingClientRect(),br=bar.getBoundingClientRect(),land=r.left>10;
        freeRect=land?{x:0,y:br.bottom,w:r.left,h:h-br.bottom}:{x:0,y:br.bottom,w:w,h:Math.max(120,r.top-br.bottom)}}}
    let fr=freeRect&&freeRect.w>=80&&freeRect.h>=80?freeRect:{x:0,y:0,w,h};if(!(w>0&&h>0))return;
    const status=$('carPreviewStatus');
    if(!status.classList.contains('hide')&&status.rect!==fr){
      status.rect=fr;
      status.style.left=(fr.x+fr.w/2)+'px';
      status.style.top=(fr.y+fr.h/2)+'px';
    }
    const garageView=screen==='garage';
    const cinema=homeCinema96.tick(dt,now);
    if(garageView&&orbit.rect!==fr){
      orbit.rect=fr;
      Object.assign(orbit.style,{left:fr.x+'px',top:fr.y+'px',width:fr.w+'px',height:fr.h+'px'});
      recenter.style.top=fr.y+6+'px';recenter.style.right=w-fr.x-fr.w+12+'px';
    }
    const scale=garageView?view3.zoom:1;
    cam.setViewOffset(w,h,w/2-(fr.x+fr.w/2+(garageView?view3.x:0))/scale,h/2-(fr.y+fr.h/2+(garageView?view3.y:cinema&&w<h?Math.min(48,fr.h*.078):0))/scale,w/scale,h/scale);
    stepInspection(dt);ridePreview(dt);
    const width=showCar?Math.hypot(showCar.hl*2,showCar.hw*2):5;
    const need=(width+.42+opening*.75);
    const vertical=showCar?showCar.top+1.68+opening*1.12+Math.max(0,showCar.top-1.6)*.73:3.3;
    const el=window.__el||clamp(orbitBase()+(garageView?view3.pitch:0)+(cinema?-.075:0),.065,1.42),focus=(showCar?Math.min(showCar.top*.53,.87+showCar.top*.06):.74)+opening*.155;
    // Keep the near wheels within the free area even in landscape.
    const r=width*.5+.1,sin=Math.sin(el),cos=Math.cos(el);
    const ground=(focus*cos+r*sin)*h/(t25*fr.h)*1.055+r*cos-focus*sin;
    const d=Math.max(ground,vertical*h/(2*t25*fr.h),need*1.1*w/(2*t25*cam.aspect*fr.w),5.65+opening*.8);
    const dz=isFinite(d)&&d>0?Math.min(d,60)*(window.__zoom||1)*(cinema?(w<h?.86:.91):1):12;
    // In the home menu the car is parked in world space; the actual camera
    // moves around it so foreground and background exhibit real parallax.
    if(cinema)showSpin.rotation.y=.927;
    if(!freezeSpin){if(spinDrag)spinV*=Math.exp(-dt*12);else{if(cinema)homeYaw=(homeYaw-spinV*dt)%(2*Math.PI);else showSpin.rotation.y+=spinV*dt;const idle=!(cinema&&(save.gfx===0||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))&&!(garageView&&view3.manual)&&!kitDraft&&ridePage===null&&!inspectCar&&(performance.now()-spinT)>3600;spinV+=((idle?.22:0)-spinV)*Math.min(1,dt*(idle?.8:garageView?8:2.2))}}
    const az=cinema?homeYaw:0,flat=Math.cos(el)*dz;
    cam.position.set(Math.sin(az)*flat,Math.sin(el)*dz+focus,Math.cos(az)*flat);cam.lookAt(0,focus,0);
    {const tr=showCosOf().trail;if(tr&&!inspectCar&&!opening&&showCar&&show.visible){const a=showSpin.rotation.y,sp=9,f={cos:{trail:tr},falling:false,y:0,a,hl:showCar.hl,x:show.position.x,z:show.position.z,vx:Math.sin(a)*sp,vz:Math.cos(a)*sp};trailFx(f,dt*1.4)}}
    sun.position.set(-10,16,12);sun.target.position.set(0,0,0);return}
  cam.clearViewOffset();
  {const p0=G.player,ft=50+(p0&&p0.dashT>0&&!G.auto?5:0)+(hitStop>0?-1.5:0);if(Math.abs(cam.fov-ft)>.02){cam.fov+=(ft-cam.fov)*Math.min(1,dt*(ft>cam.fov?14:5));cam.updateProjectionMatrix()}}
  const portrait=cam.aspect<1,p=G.player,pAlive=p.alive&&!p.falling;let tx=0,tz=0,span;
  if(G.mode==='soccer'){const b=G.ball;tx=clamp(p.x*.55+b.x*.45,-8,8);tz=clamp(p.z*.55+b.z*.45,-F.L+13,F.L-13);span=portrait?14:18}
  else{const zb=G.race||(G.map&&isZ(G.map)),parking=G.map==='parking',lab=G.map==='lab',toyXL=G.map==='toys'&&toyScale73>1,f=pAlive?(zb?1:lab?.96:parking?.92:toyXL?(portrait?.88:.75):portrait?.8:.55):0;tx=p.x*f+(pAlive?clamp(p.vx*.1,-1.8,1.8):0);tz=p.z*f+(pAlive?clamp(p.vz*.1,-1.8,1.8):0);span=(portrait?12:16)+(zb?2.5:parking?1.2:lab?1.7:toyXL?.7:0);
    if(routeCamActive(G,p)){[tx,tz]=routeCamTarget(p,portrait)}
    if(lab&&pAlive){const wx=LX-(portrait?9:13),wz=LZ-(portrait?13:9);tx=clamp(tx,-wx,wx);tz=clamp(tz,-wz,wz)}}
  if(MP?.pin){
    const overview=G.state==='count'?clamp(((G.cd||0)-.4)/1.8,0,1):0;
    tx=clamp(tx,-4.5,5)*(1-overview)+overview;
    tz=clamp(tz,-9,10)*(1-overview)-overview*2;
    span=(portrait?13:17)*(1-overview)+(portrait?19:24)*overview
  }
  // A modest closer driving view; keep the ball/arena overview, ghost,
  // replay and cinematic framing. Move the follow point slightly toward the
  // active player so a zoom does not crop the car at an edge of a large map.
  if(pAlive&&!G.auto&&slowMo<=0){
    const pinOverview=MP?.pin&&G.state==='count'?clamp(((G.cd||0)-.4)/1.8,0,1):0;
    const zoom=G.mode==='soccer'?.90:MP?.pin?1-.13*(1-pinOverview):.82;
    span*=zoom;
    if(G.mode!=='soccer'&&!MP?.pin){tx+=(p.x-tx)*(1-zoom);tz+=(p.z-tz)*(1-zoom)}
  }
  if(G.ghost&&!pAlive){const follow=isZ(G.map)?1:.8;tx=G.ghost.x*follow;tz=G.ghost.z*follow}
  if(slowMo>0&&slowC){const q=pAlive?p:slowC;tx=(slowC.x*2+q.x)/3;tz=(slowC.z*2+q.z)/3;span*=.78}
  camT.x+=(tx-camT.x)*Math.min(1,dt*(slowMo>0?5:3));camT.z+=(tz-camT.z)*Math.min(1,dt*(slowMo>0?5:3));
  const dist=portrait?span/(t25*cam.aspect):span/t25,hgt=dist*(portrait?.84:.9),back=dist*(portrait?.54:.44);
  if(G.map==='ztown'&&scene.fog){
    scene.fog.near=dist+12;scene.fog.far=dist+85
  }else if(G.map==='grave'&&scene.fog){scene.fog.near=dist-9;scene.fog.far=dist+35}
  else if(isZ(G.map)&&scene.fog&&G.wx==='night'){
    scene.fog.near=dist+5;scene.fog.far=dist+58
  }
  {
    // Close, layered vehicle panels can quantize to the same depth on mobile
    // (especially in the wider ghost view). Move the near plane forward,
    // without changing the lens framing, geometry, LOD, shadows or FX passes.
    // Preserve the established special-map limits; on other maps retain at
    // least 12m of overhead clearance for buildings, decorations and effects.
    const normalNear=Math.min(18,dist*.30,Math.max(.8,(hgt-12)/1.20));
    const near=Math.max(.8,tightDepth?(G.map==='toys'?Math.min(14,dist*.27):G.mode==='soccer'?Math.min(20,dist*.34,(hgt-(G.xm?.snow?.visible?23:17))/1.20):dist*.42):normalNear);
    if(cam.near!==near){cam.near=near;cam.updateProjectionMatrix()}
  }
  // Keep the impact readable without displacing the road on a phone.
  shake=Math.max(0,shake-dt);const sh=shake*(portrait?1.18:1.55);
  const lift=G.map==='ztown'&&pAlive?clamp(p.y,0,8)*.72:0;
  const pulse=G.parkingHit;
  let kick=0;
  if(pulse&&pulse.life>0){
    pulse.life=Math.max(0,pulse.life-dt);
    kick=(.04+.26*pulse.level)*Math.pow(pulse.life/(pulse.level>.46?.18:.10),2)
  }
  cam.position.set(camT.x+(Math.random()-.5)*sh+(pulse?.x||0)*kick,hgt+lift,camT.z+back+(Math.random()-.5)*sh+(pulse?.z||0)*kick);
  cam.lookAt(camT.x,lift,camT.z+1);
  const sc=sun.shadow.camera,sb=portrait?30:24;
  if(sc.top!==sb){sc.top=sb;sc.bottom=-sb;sc.left=-24;sc.right=24;sc.updateProjectionMatrix()}
  if(G.map==='toys')toyShadowFocus74(camT.x,0,camT.z);
  else if(henLightMap94(G.map))henShadowFocus94(camT.x,0,camT.z);
  else {sun.position.set(camT.x-17,21,camT.z+9);sun.target.position.set(camT.x,0,camT.z)}
  speechCamera105();
}

function showCooldown(id,ring,seconds,total,length){
  const button=$(id),left=Math.max(0,seconds||0),v=clamp(left/total,0,1);
  const number=left>0?(Math.ceil(left*10)/10).toFixed(1):'';
  if(button.dataset.wait!==number){button.dataset.wait=number;button.classList.toggle('cd',left>0)}
  const offset=(v*length).toFixed(1);
  if($(ring).getAttribute('stroke-dashoffset')!==offset)$(ring).setAttribute('stroke-dashoffset',offset)
}
function actionHUD(p,ghost){
  const button=$('dash'),txt=$('dashTxt');
  const action=ghost?'👻 ДУХ':MODES[G.mk].btn,active=[];
  let extra='';
  if(!ghost&&p.alive&&!p.falling){
    if(p.cakeN>0)extra='🎂 ТОРТ';
    else if(p.rkN>0)extra='🚀 РАКЕТА';
    else if(p.gumN>0)extra='🍬 ЖУЙКА ×'+p.gumN;
    else if(p.sprN>0||p.banN>0)extra=(p.sprN>0?'🦘 СТРИБОК':action)+(p.banN>0?'\n🍌 ×'+p.banN:'');
    if(p.shieldT>0)active.push('🛡 '+Math.ceil(p.shieldT)+' с');
    if(p.boostT>0)active.push('⚡ '+Math.ceil(p.boostT)+' с');
    if(p.mirT>0)active.push('🪞 Кермо навпаки · '+Math.ceil(p.mirT)+' с')
  }
  if(txt.textContent!==(extra||action))txt.textContent=extra||action;
  if(button.getAttribute('aria-label')!==txt.textContent)button.setAttribute('aria-label',txt.textContent);
  button.classList.toggle('hasItem',!!extra);
  const zone=toyZoneWarning108(p);if(!ghost&&zone)active.unshift(zone);
  const el=$('effects'),msg=active.join('  ·  ');el.classList.toggle('zoneDanger109',!ghost&&zone.startsWith('⚠'));if(el.textContent!==msg)el.textContent=msg
}
function hud(dt=1/60){
  anomalyHUD();
  const p=G.player,h=G.ghost;
  actionHUD(p,h);
  let info;
  if(G.mode==='soccer')info=`<span class="s0">Сині ${G.score[0]}</span> : <span class="s1">${G.score[1]} Червоні</span>`;
  else if(G.xhud)info=G.xhud();
  else if(G.resp){
    const lead=G.cars.reduce((a,b)=>b.hs>a.hs?b:a);
    info=`${G.hill?'👑':'⭐'} Ти <b>${p.hs|0}</b> · ${lead.player?'ти лідер':lead.name+' <b>'+(lead.hs|0)+'</b>'} / ${G.goal}`
  }else info='Живих: '+G.cars.filter(c=>c.alive&&!c.falling).length;
  if(G.hudInfo!==info){$('hInfo').innerHTML=info;G.hudInfo=info}
  const timed=G.mode==='soccer'||G.xhud||G.resp;
  const s=Math.max(0,timed?Math.ceil(G.time):Math.floor(G.T));
  if(G.hudTime!==s){
    $('hTime').textContent=`${s/60|0}:${String(s%60).padStart(2,'0')}`;G.hudTime=s;
    $('hTime').classList.toggle('urgent',!!timed&&!G.lava&&s<=10&&s>0)
  }
  $('hpWrap').classList.toggle('hide',G.mode!=='derby'||!!h);
  $('abil').classList.toggle('hide',!!h||!p.ab);
  if(p.ab&&!h)showCooldown('abil','abc',p.abCd,p.spec.abCd||6,239);
  if(G.mode==='derby'&&!h&&(G.hudHp!==p.hp||G.hudMax!==p.maxHp)){
    G.hudHp=p.hp;G.hudMax=p.maxHp;
    const f=clamp(p.hp/p.maxHp,0,1);$('hpFill').style.width=(f*100)+'%';$('hpFill').style.background=f>.6?'linear-gradient(90deg,#34d399,#7ef0b8)':f>.3?'linear-gradient(90deg,#ffb020,#ffd23f)':'linear-gradient(90deg,#ff2a3a,#ff6a7a)';const hp=Math.max(0,Math.ceil(p.hp))+' / '+p.maxHp;if($('hpTxt').textContent!==hp)$('hpTxt').textContent=hp}
  hurtT=Math.max(0,hurtT-dt);$('hurt').style.opacity=Math.min(.76,hurtT*1.9);
  showCooldown('dash','cdc',h?h.cd:p.dashCd,h?2.4:p.spec.cd,339.3);
  const tag=$('bombTag'),holder=G.mode==='bomb'&&G.holder;
  if(holder&&G.state==='play'){v3.set(holder.x,holder.v.top+1.6,holder.z).project(cam);tag.style.left=((v3.x+1)/2*innerWidth)+'px';tag.style.top=((1-v3.y)/2*innerHeight)+'px';
    tag.textContent='💣 '+Math.max(0,G.bombT).toFixed(1);tag.classList.toggle('me',holder.player);tag.classList.remove('hide')}else tag.classList.add('hide');
  if(G.bomb&&G.holder){const sp=G.bomb.userData.spark;sp.scale.setScalar(.7+Math.random()*.8);
    const u=clamp(1-G.bombT/4,0,1);G.bomb.userData.glow.material.opacity=u*(.35+.35*Math.sin(performance.now()/(60+200*(1-u))));G.bomb.scale.setScalar(1+u*.25*Math.abs(Math.sin(performance.now()/90)))}
}

let last=performance.now(),acc=0;const H=1/120;
// The idle probe uses the very same animation callbacks as the game, but
// makes no GPU submissions and runs no simulation during its 2 s sample.
let fpsProbe91=null,lastMatchPerf91=null;
const timing93={n:0,cpu:0,simulation:0,submit:0,longest:0,match:null};
function resetTiming93(){timing93.n=timing93.cpu=timing93.simulation=timing93.submit=timing93.longest=0}
function timingFrame93(start,submit,end,elapsed,simStart=start,simEnd=start){
 if(!G||G.state!=='play')return;
 if(timing93.match!==G){timing93.match=G;resetTiming93()}
 timing93.n++;timing93.cpu+=Math.max(0,submit-start);timing93.simulation+=Math.max(0,simEnd-simStart);timing93.submit+=Math.max(0,end-submit);
 timing93.longest=Math.max(timing93.longest,elapsed*1000)
}
// GPU timing covers renderFX (scene, shadows, optional reflection and postFX).
// At most one live query, sampled <=~1.3 Hz; poll at most 5 Hz. Never call
// finish, read a busy query, or mistake CPU submission time for GPU execution.
const gpuTimer102=(()=>{
 let gl=null,ext=null,api=null,pending=null,owner=null,next=0,status='очікування',samples=[];
 function discard(lost=false){
  if(pending&&!lost)try{if(pending.active)api.end();api.del(pending.q)}catch(e){}
  pending=null;
 }
 function init(){
  if(gl)return !!api;
  try{
   gl=renderer.getContext();
   if(renderer.capabilities.isWebGL2){
    ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if(ext)api={create:()=>gl.createQuery(),begin:q=>gl.beginQuery(ext.TIME_ELAPSED_EXT,q),end:()=>gl.endQuery(ext.TIME_ELAPSED_EXT),avail:q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE),result:q=>gl.getQueryParameter(q,gl.QUERY_RESULT),del:q=>gl.deleteQuery(q)}
   }else{
    ext=gl.getExtension('EXT_disjoint_timer_query');
    if(ext)api={create:()=>ext.createQueryEXT(),begin:q=>ext.beginQueryEXT(ext.TIME_ELAPSED_EXT,q),end:()=>ext.endQueryEXT(ext.TIME_ELAPSED_EXT),avail:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_AVAILABLE_EXT),result:q=>ext.getQueryObjectEXT(q,ext.QUERY_RESULT_EXT),del:q=>ext.deleteQueryEXT(q)}
   }
   status=api?'очікування':'не підтримується браузером'
  }catch(e){api=null;status='недоступний'}
  return !!api
 }
 function key(){return [save.gfx,save.sh,save.fx,save.cap,Math.round(PR*100),fxOff?1:0].join(':')}
 function reset(lost=false,renew=false){discard(lost);owner=null;samples=[];next=0;if(renew){gl=ext=api=null;status='очікування'}else if(api)status='очікування'}
 function start(g,now){
  if(g!==owner){discard();owner=g;samples=[];next=0;if(api)status='очікування'}
  if(!g||g.state!=='play'||RP.play||document.hidden){discard();return null}
  if(!init())return null;
  try{
   if(pending&&now-pending.polled>=200){
    pending.polled=now;
    // A disjoint timestamp invalidates any queued measurement and its display.
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){discard();samples=[];status='перервано (таймер GPU скинуто)';next=now+1200}
    else if(!pending.active&&api.avail(pending.q)){
     const ms=api.result(pending.q)/1e6,k=pending.key;discard();
     if(Number.isFinite(ms)&&ms>0){samples.push({ms,key:k,at:now});if(samples.length>8)samples.shift();status='готовий'}
    }else if(now-pending.at>3000){discard();samples=[];status='таймер не відповідає';next=now+1200}
   }
   if(!pending&&now>=next){
    // Avoid starting a query during a disjoint interval.
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){samples=[];status='перервано (таймер GPU скинуто)';next=now+1200;return null}
    const q=api.create();if(!q)throw Error('GPU query unavailable');
    pending={q,key:key(),at:now,polled:now,active:false};
    api.begin(q);pending.active=true;next=now+800;return pending
   }
  }catch(e){discard();api=null;samples=[];status='недоступний'}
  return null
 }
 function end(token){if(token&&token===pending&&api&&pending.active){try{api.end();pending.active=false}catch(e){discard();api=null;samples=[];status='недоступний'}}}
 function read(g,now){const a=g===owner?samples.filter(x=>x.key===key()&&now-x.at<=4500):[];return {ms:a.length?a.reduce((s,x)=>s+x.ms,0)/a.length:null,n:a.length,state:a.length?'готовий':status==='готовий'?'очікування':status}}
 return {start,end,read,reset};
})();
renderer.domElement.addEventListener('webglcontextlost',()=>gpuTimer102.reset(true,true));
renderer.domElement.addEventListener('webglcontextrestored',()=>gpuTimer102.reset(false,true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)gpuTimer102.reset()});

// Two *user-run*, stable, no-3D 30 Hz probes are enough to identify a
// callback ceiling (not a device diagnosis). Selected 60 stays selected;
// lower only the auto-quality decision budget, for a short visible session.
const browserCadence102={seen:0,last:0,until:0};
function cadenceReset102(){browserCadence102.seen=browserCadence102.last=browserCadence102.until=0}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cadenceReset102()});
function cadenceSample102(rate,p,now){
 const stable=rate>=27&&rate<=34&&p.intervals>20&&p.stable/p.intervals>=.9;
 if(!stable){cadenceReset102();return false}
 browserCadence102.seen=now-browserCadence102.last<=600000?browserCadence102.seen+1:1;
 browserCadence102.last=now;if(browserCadence102.seen>=2)browserCadence102.until=now+600000;
 return browserCadence102.until>now
}
function cadenceBudget102(cap,now=performance.now()){return cap===60&&browserCadence102.until>now?30:cap}

// Per-map/shared shader uniforms, no per-object material recompile or render
// pass. Only distant mineral texture micro-grain, never cars or PBR road maps.
function terrainLodStep102(dt){
 const t=terrainLod102;
 const profile=save.gfx+':'+save.res+':'+save.cap;
 if(t.owner!==G||t.profile!==profile){t.owner=G;t.profile=profile;t.sample=lastMatchPerf91;t.active=false;t.bad=t.good=0;t.blend.value=0}
 if(!t.supported||!G||G.state!=='play'||RP.play||!G.player){t.blend.value=0;return}
 // Balance/Speed explicitly choose lighter distant surfaces. For Quality
 // allow reduction only in Auto and after multiple poor samples.
 if(save.gfx===2||save.gfx===0){t.active=true;t.bad=t.good=0}
 else if(save.res){t.active=false;t.bad=t.good=0}
 else if(t.sample!==lastMatchPerf91&&lastMatchPerf91){
  t.sample=lastMatchPerf91;const b=t.sample.budget||t.sample.target;
  if(t.sample.fps<b*.88){t.good=0;if(++t.bad>=2){t.active=true;t.bad=0}}
  else if(t.sample.fps>=b*.97){t.bad=0;if(++t.good>=4){t.active=false;t.good=0}}
  else t.bad=t.good=0;
 }
 t.focus.value.set(G.player.x,G.player.z,camT.x,camT.z+1);
 // Smooth transition in time as well as world distance (no texture popping).
 const from=t.blend.value,want=t.active?1:0;const k=Math.max(0,Math.min(1,dt*2.7));
 t.blend.value=Math.abs(want-from)<.015?want:from+(want-from)*k
}
function fpsLod91(){return carLODData?'готовий':carLODState91==='unavailable'?'недоступний':'очікування'}
function fpsProbeStop91(now,reason){
 const p=fpsProbe91;if(!p)return;fpsProbe91=null;window.__fpsProbe91=false;last=now;wakeCarWork();
 const b=$('sFpsProbe91');b.disabled=false;b.textContent='Перевірити частоту';
 if(reason){$('sProbeResult91').textContent=reason;return}
 const rate=Math.round((p.n-1)*1000/Math.max(1,p.last-p.first));const limited=cadenceSample102(rate,p,now);
 $('sProbeResult91').textContent='Браузер без 3D: '+rate+' кадрів/с · ціль гри: '+(save.cap===1?30:60)+' FPS. '+(rate<35?'Можливе обмеження браузера або пристрою. '+(limited?'Два стабільні тести: Авто-якість оцінюється за 30 FPS; вибрана ціль не змінена.':'Повтори тест для перевірки стабільної частоти.'):'Якщо в матчі менше, перевіряємо навантаження гри.');
}
function fpsProbeFrame91(now){
 const p=fpsProbe91;if(!p)return false;
 if(document.hidden||$('mSettings').classList.contains('hide')||G&&G.state!=='end'){fpsProbeStop91(now,'Тест перервано.');return false}
 if(now-p.start<300)return true; // Allow older GPU submissions to drain.
 if(!p.n)p.first=now;else{const d=now-p.last;p.intervals++;if(d>=27&&d<=40)p.stable++}p.last=now;p.n++;
 if(now-p.first>=2000)fpsProbeStop91(now);
 return true
}
$('sFpsProbe91').onclick=()=>{
 if(fpsProbe91||document.hidden||G&&G.state!=='end')return;
 window.__fpsProbe91=true;fpsProbe91={start:performance.now(),first:0,last:0,n:0,intervals:0,stable:0};
 $('sFpsProbe91').disabled=true;$('sFpsProbe91').textContent='Вимірюємо…';$('sProbeResult91').textContent='Зачекай дві секунди, не закривай меню.'
};
// Optional real capability check; never selects WebGPU as game renderer.
// A late requestDevice after timeout is destroyed as well. No startup or
// per-frame adapter request, fingerprint logging, or persistent GPU device.
async function webGPUProbe102(){
 if(!navigator.gpu||typeof navigator.gpu.requestAdapter!=='function')return 'unsupported';
 let timer=0,ended=false,device=null;
 const work=(async()=>{
  const adapter=await navigator.gpu.requestAdapter();if(ended)return 'timeout';
  if(!adapter)return 'no-adapter';
  device=await adapter.requestDevice();
  if(ended){try{device?.destroy()}catch(e){}device=null;return 'timeout'}
  return device?'available':'no-device'
 })();
 try{return await Promise.race([work,new Promise(r=>timer=setTimeout(()=>r('timeout'),4500))])}
 catch(e){return 'denied'}
 finally{ended=true;clearTimeout(timer);if(device){try{device.destroy()}catch(e){}device=null}}
}
$('sWebGPU102').onclick=async()=>{
 if(document.hidden||G&&G.state!=='end'||$('sWebGPU102').disabled)return;
 const b=$('sWebGPU102'),r=$('sWebGPUResult102');b.disabled=true;b.textContent='Перевіряємо…';r.textContent='Перевірка адаптера і пристрою.';
 const result=await webGPUProbe102();
 const messages={available:'WebGPU доступний: пристрій створено й звільнено. Це не тест продуктивності.',unsupported:'WebGPU API недоступний у цьому браузері.', 'no-adapter':'Браузер не надав адаптер WebGPU.','no-device':'Пристрій WebGPU не створено.',denied:'WebGPU не вдалося ініціалізувати.',timeout:'Перевірка WebGPU не відповіла вчасно.'};
 r.textContent=(messages[result]||messages.denied)+' Гра продовжує працювати на WebGL.';b.disabled=false;b.textContent='Перевірити WebGPU'
};
function matchPerfText91(){
 const a=lastMatchPerf91;
 $('sMatchPerf91').textContent=a?'Останній матч · '+(a.map||'')+': '+a.fps+' / '+a.target+' FPS · '+a.scale+'% · LOD: '+a.lod+' · авто в кадрі: '+a.cars+(a.budget&&a.budget!==a.target?' · Авто-бюджет: '+a.budget+' FPS (без 3D)':''):'Останній матч: ще немає даних. LOD: '+fpsLod91();
 $('sFrame93').textContent=(a&&a.cpu!=null?'Симуляція: '+a.sim.toFixed(1)+' мс · візуальна підготовка CPU: '+Math.max(0,a.cpu-a.sim).toFixed(1)+' мс · передавання рендеру CPU: '+a.submit.toFixed(1)+' мс · GPU: '+(a.gpu!=null?a.gpu.toFixed(1)+' мс ('+a.gpuN+' вим.)':a.gpuState||'очікування')+' · дальні шейдери: '+(a.shaderLod?'LOD':'повні')+' · найдовший кадр: '+Math.round(a.longest)+' мс · довгих: '+a.slow+'. ':'')+'Втрата графіки за сеанс: '+recovery93.count+' · відновлено: '+recovery93.restored+'.';
}

function frame(now){
  requestAnimationFrame(frame);
  if(recovery93.blocked){last=now;return}
  if(fpsProbe91&&fpsProbeFrame91(now)){last=now;return}
  if(document.hidden&&!NET.role){last=now;return}
  if(mapLoading84){last=now;return}
  if(save.cap===1&&now-last<31)return;
  const elapsed=(now-last)/1000,dt=Math.min(.1,elapsed);last=now;
  const frameStart93=performance.now();
  const resized79=flushResize79();
  if(RP.play){acc=0;terrainLod102.blend.value=0;gpuTimer102.start(null,now);rpApply(dt);renderFX();perfTick(elapsed);if(toastT>0&&(toastT-=dt)<=0)$('toast').style.opacity=0;return}
  if(G?.state==='pause'){
    terrainLod102.blend.value=0;gpuTimer102.start(null,now);if(resized79){camera(dt,now);renderFX()}
    if(toastT>0&&(toastT-=dt)<=0)$('toast').style.opacity=0;
    return
  }
  const simStart102=performance.now();
  if(hitStop>0)hitStop-=dt;else if(G){acc+=dt*(slowMo>0?.28:1);if(slowMo>0)slowMo-=dt;let n=0;while(acc>=H&&n<20){step(H);acc-=H;n++}if(n>=20)acc=0}
  const simEnd102=performance.now();
  stepParts(dt);weatherStep(dt);memeStep();stepBubbles(dt);stepEmos(dt);stepRings(dt);localFlashStep79(dt);
  if(flashT>0){flashT-=dt;if(flashT<=0)$('banner').textContent=''}
  if(G&&G.state==='count'){const n=Math.ceil(G.cd);if(n>0)flash(String(n),.1)}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0}
  if(G){for(const c of G.cars){if(c.wreck)wreckVisual(c,dt);else if(c.alive){updateCarVisual(c,dt);if(c.cos?.trail&&carFxNear(c))trailFx(c,dt)}}tutTick(dt);
    if(G.ball){const b=G.ball;b.m.position.set(b.x,b.y,b.z);const sp=Math.hypot(b.vx,b.vz);if(sp>.01){v3.set(b.vz/sp,0,-b.vx/sp);b.m.rotateOnWorldAxis(v3,sp*dt/b.r)}}
    mapVisual(now/1000,dt);
    if(G.mode==='bomb'){bombWall.scale.set(G.Rw/RB,1,G.Rw/RB);const u=G.holder?clamp(1-G.bombT/5,0,1):0,on=Math.sin(now/(90+260*(1-u)))>0;
      lampMat.color.setHex(on?0xff3020:0x5a1410);GLOW.red.opacity=on?1:.15;bombLamps.forEach(l=>l.position.set(Math.sin(l.userData.a)*(G.Rw+.9),0,Math.cos(l.userData.a)*(G.Rw+.9)))}
    if(G.mode==='derby'&&!G.race&&!isZ(G.map)&&!G.zoneRules109&&!G.toyZone108&&(G.skidCull=(G.skidCull||0)-dt)<=0){G.skidCull=.5;cullSkids(G.R)}
    if(G.mode==='soccer'){const j=G.state==='goal'?Math.abs(Math.sin(now/120))*.5:Math.abs(Math.sin(now/400))*.04;crowd.forEach((g,i)=>g.position.y=i?j:Math.abs(Math.sin(now/120+1))*(G.state==='goal'?.5:.04))}
    hud(dt)}
  for(const m of deco){const f=m.userData.flag;if(f===m){m.rotation.y=Math.sin(now/260+m.userData.p)*.35;continue}
    m.position.y+=Math.sin(now/1000+m.userData.p)*.004;if(f)f.rotation.y=Math.sin(now/260+m.userData.p)*.4;else m.rotation.y+=.002}
  decorMapAnim(now/1000,dt);
  hillVisual(now/1000);
  camera(dt,now);
  rpRec(dt);rpApply(dt);
  decorFlush(now/1000,dt);
  terrainLodStep102(dt);
  const query102=gpuTimer102.start(G,performance.now());
  const submit93=performance.now();try{renderFX()}finally{gpuTimer102.end(query102)}const end93=performance.now();
  timingFrame93(frameStart93,submit93,end93,elapsed,simStart102,simEnd102);perfTick(elapsed);engineTick();
}

// ---------- post: bloom + colour grading (only on high graphics) ----------
var FX=(()=>{const W2=renderer.capabilities.isWebGL2;let rt=null,a=null,b=null,w=0,h=0,inkReady108=false;
  const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);quad.frustumCulled=false;qs.add(quad);
  const VS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  // Luminance alone misses saturated neon. Admit high chroma highlights,
  // but reject everyday paint and preserve detail in neutral whites.
  const bright=new THREE.ShaderMaterial({uniforms:{tD:{value:null},threshold:{value:.84}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D tD;uniform float threshold;varying vec2 vUv;
    void main(){vec3 c=texture2D(tD,vUv).rgb;float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));float l=dot(c,vec3(.299,.587,.114));
      float white=smoothstep(.90,1.,l);float neon=smoothstep(threshold,1.,hi)*smoothstep(.20,.64,hi-lo)*smoothstep(.21,.60,l);float k=max(white,neon*.82);
      gl_FragColor=vec4(c*k,1.);}`});
  const blur=new THREE.ShaderMaterial({uniforms:{tD:{value:null},dir:{value:new THREE.Vector2()}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D tD;uniform vec2 dir;varying vec2 vUv;
    void main(){vec3 c=texture2D(tD,vUv).rgb*.227;c+=(texture2D(tD,vUv+dir*1.38).rgb+texture2D(tD,vUv-dir*1.38).rgb)*.316;c+=(texture2D(tD,vUv+dir*3.23).rgb+texture2D(tD,vUv-dir*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}`});
  // One existing composite, with split toning protected at black and white,
  // smoother soft-knee bloom, and an independently blended rainy grade.
  const comp=new THREE.ShaderMaterial({uniforms:{tD:{value:null},tB:{value:null},sat:{value:1.14},con:{value:.28},ex:{value:1},bloom:{value:.75},tSh:{value:new THREE.Vector3()},tHi:{value:new THREE.Vector3()},wet101:{value:0},dark101:{value:0},signature108:{value:new THREE.Vector3(0,.25,1)},graphicPixel108:{value:new THREE.Vector2()},graphicInk108:{value:0}},vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D tD,tB;uniform float ex,sat,con,bloom,wet101,dark101;uniform vec3 tSh,tHi,signature108;uniform vec2 graphicPixel108;uniform float graphicInk108;varying vec2 vUv;
    void main(){vec4 tex=texture2D(tD,vUv);vec3 c=tex.rgb*ex;vec3 bl=texture2D(tB,vUv).rgb;
      float l=dot(c,vec3(.299,.587,.114));
      float chroma108=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
      float vivid108=smoothstep(.085,.42,chroma108);
      float style108=signature108.x*(1.-dark101);
      // Less saturated neutral scenery, richer enamel colours and safety markings.
      c=mix(vec3(l),c,sat*(1.-wet101*.065)*mix(1.,mix(.80,1.125,vivid108),style108));
      c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),con);
      float preserve=smoothstep(.012,.14,l)*(1.-smoothstep(.81,1.12,l));vec3 tone=mix(tSh,tHi,smoothstep(.12,.85,l));
      tone=mix(tone,vec3(-.018,.006,.036),wet101*.65);c+=tone*preserve*(1.-dark101)*mix(1.,1.-.69*vivid108,style108);
      // A deliberately strong copper/petrol split for neutral scenery;
      // vivid cars and hazard markings retain their identities.
      vec3 forge108=mix(vec3(.80,.97,1.12),vec3(1.105,1.015,.865),smoothstep(.22,.68,l));
      c=mix(c,c*forge108,style108*.64*(1.-.65*vivid108)*preserve);
      // Fine screen-space contour only at the optional highest preset,
      // in the existing composite. Two additional lookups, no new pass/RT.
      if(graphicInk108>.001){
        float gx=dot(texture2D(tD,vUv+vec2(graphicPixel108.x,0.)).rgb,vec3(.299,.587,.114))*ex;
        float gy=dot(texture2D(tD,vUv+vec2(0.,graphicPixel108.y)).rgb,vec3(.299,.587,.114))*ex;
        float boundary108=max(abs(l-gx),abs(l-gy));
        float e108=smoothstep(.09,.30,boundary108)*smoothstep(.035,.22,l)*(1.-smoothstep(.77,1.0,l));
        c=mix(c,c*vec3(.46,.58,.67),e108*graphicInk108*(1.-dark101));
      }
      // Screen blending and shoulder roll-off retain coloured halos without white clipping.
      vec3 halo=bl*bloom*(.64+.16*wet101);c=1.-(1.-c)*exp(-halo);
      vec2 d=vUv-.5;float rim108=smoothstep(.10,.51,dot(d,d));c*=1.-mix(dot(d,d)*.25,rim108*signature108.y*.23,style108);gl_FragColor=vec4(clamp(c,0.,1.),tex.a);}`});
  const mk=(W,H,ms)=>{const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:!!ms,stencilBuffer:false};const t=ms&&W2&&THREE.WebGLMultisampleRenderTarget&&window.__msaa?new THREE.WebGLMultisampleRenderTarget(W,H,o):new THREE.WebGLRenderTarget(W,H,o);
    t.texture.encoding=THREE.sRGBEncoding;if(ms&&t.samples!==undefined)t.samples=PR>=1.5?2:4;return t};
  const pass=(m,src,dst)=>{quad.material=m;m.uniforms.tD.value=src.texture;renderer.setRenderTarget(dst);renderer.render(qs,qc)};
  return {comp,reset(){for(const t of [rt,a,b])if(t)t.dispose();rt=a=b=null;w=h=0},render(){const sz=renderer.getDrawingBufferSize(new THREE.Vector2());if(sz.x<4||sz.y<4){renderer.setRenderTarget(null);renderer.render(scene,cam);return}
    if(sz.x!==w||sz.y!==h){w=sz.x;h=sz.y;[rt,a,b].forEach(t=>t&&t.dispose());rt=mk(w,h,true);a=mk(w>>2,h>>2);b=mk(w>>2,h>>2)}
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);
    const wet101=weatherWet101(),dark101=G?.ev?.kind==='blackout'&&!G.ev.done?blackoutStrength82(G.ev):0;
    comp.uniforms.wet101.value=wet101;comp.uniforms.dark101.value=dark101;
    const target108=save.cap===1?30:60;
    if(save.gfx!==2||dark101>.05||perf.fps<target108*.78)inkReady108=false;
    else if(perf.fps>target108*.95)inkReady108=true;
    comp.uniforms.graphicInk108.value=inkReady108?.70:0;
    comp.uniforms.graphicPixel108.value.set(Math.min(1.65,PR)/w,Math.min(1.65,PR)/h);
    bright.uniforms.threshold.value=dark101>.05?.90:wet101>.05||WXS?.kind==='night'||['city','pinball','lab'].includes(G?.map)?.78:.87;
    pass(bright,rt,a);for(let i=0;i<2;i++){blur.uniforms.dir.value.set((i+1)/(w>>2),0);pass(blur,a,b);blur.uniforms.dir.value.set(0,(i+1)/(h>>2));pass(blur,b,a)}
    quad.material=comp;comp.uniforms.tD.value=rt.texture;comp.uniforms.tB.value=a.texture;renderer.setRenderTarget(null);renderer.render(qs,qc)}}})();
let fxOff=false;
// Adapt to the selected frame-rate target, not a fixed 60 FPS.
const perf={n:0,t:0,fps:60,good:0,bad:0,cap:null,playing:false,slow:0};
function perfTick(dt){const cap=save.cap===1?30:60;
  const playing=!!G&&G.state==='play';
  if(perf.cap!==cap||document.hidden||perf.playing!==playing){
    perf.cap=cap;perf.playing=playing;perf.n=perf.t=perf.good=perf.bad=perf.slow=0;resetTiming93();
    if(document.hidden)return
  }
  // Simulation still clamps dt for stability; diagnostics use actual wall
  // time per rendered frame, so a long stall cannot masquerade as smooth FPS.
  if(!(dt>0)||!Number.isFinite(dt))return;
  perf.n++;perf.t+=dt;if(dt>2/cap)perf.slow++;
  if(perf.t<1.2)return;perf.fps=perf.n/perf.t;
  const slow=perf.slow;perf.n=perf.t=perf.slow=0;
  if(cap===60&&perf.fps>38&&browserCadence102.until>performance.now())cadenceReset102();
  const budget=cadenceBudget102(cap);
  if(playing){
   const gpu=gpuTimer102.read(G,performance.now()),map=MAPS[G.map]||ZMAPS[G.map]||MODES[G.mode];
   lastMatchPerf91={fps:Math.round(perf.fps),target:cap,budget,scale:Math.round(PR*100),lod:fpsLod91(),cars:dense88.visible,map:map?.n||G.map||G.mode,
    cpu:timing93.n?timing93.cpu/timing93.n:null,sim:timing93.n?timing93.simulation/timing93.n:null,submit:timing93.n?timing93.submit/timing93.n:null,longest:timing93.longest,slow,gpu:gpu.ms,gpuN:gpu.n,gpuState:gpu.state,shaderLod:terrainLod102.blend.value>.01}
  }
  resetTiming93();
  if(save.fps)$('fps').textContent=Math.round(perf.fps)+'/'+cap+' FPS · '+PR.toFixed(2)+'x'+(fxOff?' · без bloom':'')+(slow?' · '+slow+' ↘':'')+(playing&&!carLODData?(carLODState91==='unavailable'?' · LOD недост.':' · LOD…'):'');
  if(!playing||save.res){perf.good=perf.bad=0;return}
  if(perf.fps<budget*(53/60)){perf.good=0;if(++perf.bad<2)return;perf.bad=0;
    const lo=Math.min(PRcap(),HI()?1:.85);if(PR>lo+.01){PRfail=Math.min(PRfail,PR);PR=Math.max(lo,PR-.25);resize()}
    else if(HI()&&!fxOff&&perf.fps<budget*.75)fxOff=true;return}
  perf.bad=0;
  if(perf.fps>budget*.975){if(++perf.good>=4&&PR+.25<PRfail&&PR<PRcap()){perf.good=0;PR=Math.min(PRcap(),PR+.25);resize()}}
  else perf.good=0}
// the baked sun draws only the static decor (layer 5). three r128 tests shadow casters against the camera's layers, so the bake gets its own layer-5 camera;
// before this, cars standing anywhere at bake time were frozen into the map as dark blobs
const bakeCam=new THREE.Camera();bakeCam.layers.set(5);
function installShadowHook76(){
const manager=renderer.shadowMap;if(manager._toyBake76)return;
const nativeShadowRender76=manager.render.bind(manager);
manager._toyBake76=true;
manager.render=function(lights,world,view){
 const hens=henLightActive94(),toy=mapGroups.toys.visible;
 if(world!==scene||view===bakeCam||(!hens&&!toy))return nativeShadowRender76(lights,world,view);
 // Native renderBufferDirect requires the active WebGL render state. Bake
 // here, during the renderer's actual shadow stage, not before renderer.render.
 if(sunS.shadow.needsUpdate&&renderer.shadowMap.enabled)nativeShadowRender76([sunS],world,bakeCam);
 const mask=view.layers.mask;view.layers.disable(hens?5:6);
 try{return nativeShadowRender76(lights,world,view)}finally{view.layers.mask=mask}
};
}
installShadowHook76();
// Conservative camera bounds for whole car groups and transient emitters.
// The fixed-size opponent tags and cosmetic attachments need extra room.
// Keep actual shadows even if their source car is outside the main view.
const carView71={game:null,frustum:new THREE.Frustum(),matrix:new THREE.Matrix4(),sphere:new THREE.Sphere(),hidden:[],fxSkipped:0};
function carViewRadius(c,x,y,z,margin){
  const scale=Math.max(1,c.g?.scale.x||1,c.gs||1);
  const size=Math.hypot(c.hl||c.v?.hl||2.5,c.hw||c.v?.hw||1.2,(c.v?.top||2)+2);
  return size*scale+margin+.10*Math.hypot(x-cam.position.x,y-cam.position.y,z-cam.position.z)
}
function carViewIntersects(c,x,y,z,margin,frustum){
  const q=carView71.sphere;q.center.set(x,y+(c.v?.top||2)*.5,z);
  q.radius=carViewRadius(c,q.center.x,q.center.y,q.center.z,margin);
  return !Number.isFinite(q.radius)||frustum.intersectsSphere(q)
}
function carFxNear(c){
  // The earlier render supplied the current camera. Fail open on initial frame,
  // replay and player/cinematic shots; leave enough room for camera movement
  // and a particle's entire short life. Persistent tyre marks are not culled.
  if(!G||carView71.game!==G||RP.play||slowMo>0||c.player||c.falling||c.air)return true;
  const near=carViewIntersects(c,c.x,c.y,c.z,15,carView71.frustum);
  if(!near)carView71.fxSkipped++;
  return near
}
function carCullRender(draw){
  const st=carView71;
  st.game=null;
  if(!G||RP.play||show.visible)return draw();
  cam.updateMatrixWorld(true);
  st.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  st.frustum.setFromProjectionMatrix(st.matrix);st.game=G;
  let sf=null;
  if(renderer.shadowMap.enabled&&sun.castShadow){
    try{sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);
      sun.shadow.updateMatrices(sun);sf=sun.shadow.getFrustum()
    }catch(e){return draw()}
  }
  // Respect the live camera and light's own frustum, rather than deleting an
  // offscreen source which can cast a visible shadow onto the road.
  const hidden=st.hidden;hidden.length=0;
  try{
    for(const c of G.cars){
      const g=c.g;
      if(!g?.visible||c.player||!c.alive||c.falling||c.air||c.wreck||c.carried||c.ufo||c.magT>0||c.gs>1.5)continue;
      const p=g.position;
      if(carViewIntersects(c,p.x,p.y,p.z,9,st.frustum))continue;
      if(sf&&sf.intersectsSphere(st.sphere))continue;
      hidden.push(g);g.visible=false;
    }
    return draw()
  }finally{for(const g of hidden)g.visible=true;hidden.length=0}
}
// Stable topology key; includes all mesh positions and index data, independent of car paint.
const lodKeys=new WeakMap();
function lodGeometryKey(g){
 if(lodKeys.has(g))return lodKeys.get(g);
 const p=g.attributes.position,idx=g.index;
 let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<p.count;i++)for(let j=0;j<3;j++){const v=Math.round(p.array[i*3+j]*1e5);a=Math.imul(a^v,16777619);b=Math.imul(b+v,0x85ebca6b)^b>>>13}
 if(idx)for(let i=0;i<idx.count;i++){const v=idx.array[i];a=Math.imul(a^v,16777619);b=Math.imul(b+v,0x85ebca6b)^b>>>13}
 const k=p.count+":"+ (idx?.count||0)+":"+ (a>>>0).toString(36)+":"+ (b>>>0).toString(36);
 lodKeys.set(g,k);return k
}
function lodEligible(o){
 const g=o.geometry;
 return !!(o.isMesh&&!o.userData.dent&&!Array.isArray(o.material)&&o.material!==SHADOWM&&o.material!==OUTLINEM&&!o.castShadow&&!o.isSkinnedMesh&&!o.isInstancedMesh&&g?.attributes.position?.itemSize===3&&!g.attributes.position.isInterleavedBufferAttribute&&!g.morphAttributes?.position?.length&&(g.index?.count||g.attributes.position.count)>=180&&!g.groups.length&&g.drawRange.start===0&&g.drawRange.count===Infinity);
}
function lodMeshes(v){
 const list=[];
 v.body.traverse(o=>{if(lodEligible(o))list.push(o)});
 for(const w of v.wheels)w.p.traverse(o=>{if(lodEligible(o))list.push(o)});
 return list
}

// LOD uses precomputed index streams, not mesh generation during a match.
// Source positions, normals, UVs and vertex colors stay byte-for-byte unchanged.
let carLODData=null,carLODState91='pending',carLODPromise91=null;
const carLODPrep102={path:'waiting',metrics:null,cancelled:0};
function carLODPrepLabel102(path,metrics=null){
 carLODPrep102.path=path;carLODPrep102.metrics=metrics;
 const labels={waiting:'Підготовка LOD очікує меню.',worker:'LOD: підготовлено у Web Worker (фоновий потік).',menu:'LOD: сумісний режим — порціями в меню.',unavailable:'LOD недоступний; використовуються оригінальні моделі.'};
 $('sLODWorker102').textContent=labels[path]
}
async function carLODUnpack102(bytes){
 if(typeof DecompressionStream!=='function')throw Error('gzip unsupported');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Response(stream).text()
}
// Runs once on already-fetched optional data. Keep original fetch bytes on
// the main side for fallback, and transfer decoded typed-array buffers back
// (zero extra element-by-element reconstruction on the main thread).
const carLODWorkerSource102=()=>`${carLODIndex.toString()}\n${carLODUnpack102.toString()}\nself.onmessage=async e=>{try{
 const t0=performance.now(),text=await carLODUnpack102(e.data),t1=performance.now(),encoded=JSON.parse(text),t2=performance.now(),transfers=[];
 for(const [key,row] of Object.entries(encoded)){const count=Number(key.split(':',1)[0]);encoded[key]=row.map(str=>str?carLODIndex(str,count):null);for(const ix of encoded[key])if(ix)transfers.push(ix.buffer)}
 const t3=performance.now();self.postMessage({encoded,metrics:{unpack:t1-t0,parse:t2-t1,decode:t3-t2,rows:Object.keys(encoded).length,buffers:transfers.length}},transfers)
 }catch(e){self.postMessage({failed:true})}}`;
function carLODWorker102(bytes){
 if(typeof Worker!=='function'||typeof URL.createObjectURL!=='function')return Promise.resolve({kind:'fallback'});
 return new Promise(resolve=>{
  let worker=null,url=null,watch=0,timeout=0,done=false;
  const finish=result=>{
   if(done)return;done=true;clearInterval(watch);clearTimeout(timeout);document.removeEventListener('visibilitychange',check);
   try{worker?.terminate()}catch(e){}if(url)URL.revokeObjectURL(url);resolve(result)
  };
  const check=()=>{if(!carMenuOpen())finish({kind:'paused'})};
  try{
   url=URL.createObjectURL(new Blob([carLODWorkerSource102()],{type:'text/javascript'}));worker=new Worker(url);
   worker.onmessage=e=>{if(!carMenuOpen()){finish({kind:'paused'});return}const d=e.data;finish(d?.encoded&&!d.failed?{kind:'worker',encoded:d.encoded,metrics:d.metrics}:{kind:'fallback'})};
   worker.onerror=()=>finish({kind:'fallback'});worker.onmessageerror=()=>finish({kind:'fallback'});
   watch=setInterval(check,40);timeout=setTimeout(()=>finish({kind:'fallback'}),10000);document.addEventListener('visibilitychange',check);
   const copy=bytes.slice(0);worker.postMessage(copy,[copy]);check()
  }catch(e){finish({kind:'fallback'})}
 })
}
async function carLODMain102(bytes){
 // The previous incremental decoder remains a deterministic fallback; no
 // optional JSON parsing/index allocation continues during a match.
 await carMenuGate();const t0=performance.now(),unpacked=await carLODUnpack102(bytes),t1=performance.now();
 await carMenuGate();const p0=performance.now(),encoded=JSON.parse(unpacked),parse=performance.now()-p0;
 let decode=0;const entries=Object.entries(encoded);
 for(let i=0;i<entries.length;i+=6){
  await carMenuGate();const d0=performance.now();
  for(const [key,row] of entries.slice(i,i+6)){const count=Number(key.split(':',1)[0]);encoded[key]=row.map(str=>str?carLODIndex(str,count):null)}
  decode+=performance.now()-d0;await new Promise(resolve=>setTimeout(resolve,0))
 }
 return {encoded,metrics:{unpack:t1-t0,parse,decode,rows:entries.length,buffers:Object.values(encoded).reduce((n,r)=>n+r.filter(Boolean).length,0)}}
}
async function carLODLoad(){
 carLODState91='loading';
 try{
  await carMenuGate();
  // Give the selected external body first use of the network.
  for(let i=0;i<24&&!readyCar(carPriority())&&!carModelUnavailable.has(carPriority());i++){
   await new Promise(resolve=>setTimeout(resolve,250));await carMenuGate()
  }
  const response=await fetch('models/car-lod-v1.bin',{cache:'force-cache'});
  if(!response.ok)throw Error('LOD data '+response.status);
  const bytes=await response.arrayBuffer();
  await carMenuGate();
  let result=await carLODWorker102(bytes);
  // At most one restart after menu was closed while Worker was busy. If a
  // second match starts immediately, use the existing incremental fallback.
  if(result.kind==='paused'){carLODPrep102.cancelled++;await carMenuGate();result=await carLODWorker102(bytes)}
  if(result.kind==='paused')carLODPrep102.cancelled++;
  const path=result.kind==='worker'?'worker':'menu';
  if(path==='menu')result=await carLODMain102(bytes);
  await carMenuGate();carLODData=result.encoded;carLODState91='ready';carLODPrepLabel102(path,result.metrics)
 }catch(e){carLODState91='unavailable';carLODPrepLabel102('unavailable');console.warn('Car LOD unavailable',e)}
}
setTimeout(()=>{if(!carLODPromise91)carLODPromise91=carLODLoad()},250);
async function carLODWarm91(){if(carLODData||carLODState91==='unavailable'||!carMenuOpen())return;
 if(!carLODPromise91)carLODPromise91=carLODLoad();
 await Promise.race([carLODPromise91,new Promise(r=>setTimeout(r,850))])}
const carLODVariants=new WeakMap(),carLODMeshes=new WeakMap(),carLODPos=new THREE.Vector3(),carLODSwapObjects=[],carLODSwapGeometries=[];
function carLODIndex(str,count){
 const b=atob(str),out=[];let v=0,shift=0,prev=0;
 for(let i=0;i<b.length;i++){const n=b.charCodeAt(i);v|=(n&127)<<shift;shift+=7;
  if(n&128){if(shift>28)return null;continue}
  prev+=(v>>>1)^-(v&1);if(prev<0||prev>=count)return null;out.push(prev);v=0;shift=0
 }
 if(shift||!out.length||out.length%3)return null;
 return count>65536?new Uint32Array(out):new Uint16Array(out)
}
function carLODVariant(g,level){
 let variants=carLODVariants.get(g);
 if(!variants){
  variants=[g,null,null];carLODVariants.set(g,variants);
  // .68 disposes the original only if nothing else references it.
  // The shared attribute buffers have the same lifetime; release the
  // index-only variants when that original is released.
  const release=()=>{for(const q of variants.slice(1))if(q&&q!==g)q.dispose();carLODVariants.delete(g);g.removeEventListener('dispose',release)};
  g.addEventListener('dispose',release)
 }
 if(variants[level])return variants[level];
 const row=carLODData[lodGeometryKey(g)],ix=row?.[level-1];
 if(!ix||ix.length>=(g.index?.count||g.attributes.position.count))return variants[level]=g;
 const q=geometry88();
 for(const [k,a] of Object.entries(g.attributes))q.setAttribute(k,a);
 q.setIndex(new THREE.BufferAttribute(ix,1));
 if(g.boundingBox)q.boundingBox=g.boundingBox.clone();
 if(g.boundingSphere)q.boundingSphere=g.boundingSphere.clone();
 return variants[level]=q
}
function carLODLevel(c,px){
 const old=c.renderLOD??(px>=112?0:px>=64?1:2);
 let n=old;
 if(old===0){if(px<56)n=2;else if(px<98)n=1}
 else if(old===1){if(px>126)n=0;else if(px<56)n=2}
 else if(px>126)n=0;else if(px>74)n=1;
 // Keep the controlled car readable even during a very wide overview.
 if(c.player&&n===2)n=1;
 c.renderLOD=n;return n
}
function carLODVisible(o,root){for(let n=o;n;n=n.parent){if(!n.visible)return false;if(n===root)return true}return false}
// The depth-only shadow proxy is a normal Mesh for Three's shadow collector,
// but has neither color nor depth writes in the main pass. Do not send that
// inert draw to the GPU. Shadow pass uses MeshDepthMaterial, never SHADOWM.
const nativeCarDraw88=renderer.renderBufferDirect.bind(renderer);
const carSkip88={calls:0,tri:0};
renderer.renderBufferDirect=function(camera,world,geo,mat,o,group){
 if(mat===SHADOWM&&!mat.colorWrite&&!mat.depthWrite&&!mat.stencilWrite){
  carSkip88.calls++;carSkip88.tri+=Math.floor((group?.count??geo.index?.count??geo.attributes.position.count)/3);return
 }
 return nativeCarDraw88(camera,world,geo,mat,o,group)
};
// Position-only, error-bounded shadow proxy index streams generated offline.
// Original attributes are shared, original geometry never modified.
