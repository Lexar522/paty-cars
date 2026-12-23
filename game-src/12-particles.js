// ================= PARTICLES =================
// Impact state is authoritative on the host. One bit per physical panel lets
// late or dropped snapshots converge without resending individual fragments.
function panelState(c,mask,impulse=0){
  const v=c.v,old=c.lost||0;
  if(!v.plan||old===mask)return;
  c.lost=mask;
  poseCoach(v,mask);
  if(!impulse||!(mask&~old))return;
  const basis=new THREE.Quaternion().setFromEuler(new THREE.Euler(c.slopePitch?-c.slopePitch:0,c.a,c.slopeRoll||0,'YXZ'));
  const rotation=basis.clone().multiply(v.body.quaternion),scale=c.g.scale.x;
  const origin=new THREE.Vector3(c.x,c.y,c.z).add(v.body.position.clone().multiplyScalar(scale).applyQuaternion(basis));
  for(let i=0;i<v.plan.length;i++){
    if(!((mask&~old)&(1<<i)))continue;
    if(parts.length>230||parts.filter(p=>p.panel).length>=12)break;
    const {d,leaf}=v.rig.leaves[i],shell=new THREE.Group(),bits=leaf.clone();
    bits.position.set(0,0,0);bits.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(bits),centre=bounds.getCenter(new THREE.Vector3());
    const half=bounds.getSize(new THREE.Vector3()).multiplyScalar(.5*scale);
    bits.position.copy(centre).negate();shell.add(bits);
    shell.quaternion.copy(rotation);shell.scale.setScalar(scale);
    shell.position.copy(centre).multiplyScalar(scale).applyQuaternion(rotation).add(origin);
    const kick=clamp(impulse*.24,3,7),dir=new THREE.Vector3(d.side,0,d.dir||0).applyQuaternion(basis);
    const vel=new THREE.Vector3(c.vx*.48,c.vy*.35+kick,c.vz*.48).addScaledVector(dir,kick*.77);
    const spin=new THREE.Vector3((d.dir||.17)*5.3,d.side*3.4+1,d.side*6.9+.35);
    scene.add(shell);
    parts.push({panel:true,m:shell,vel,spin,half,scale,t:3.1,gravity:G.grav||30});
  }
}
function stepPanel(p,dt){
  const m=p.m,h=p.half,v=p.vel,w=p.spin;
  const n=Math.max(1,Math.ceil(dt*90)),t=dt/n;
  for(let i=0;i<n;i++){
    v.y-=p.gravity*t;m.position.addScaledVector(v,t);
    m.rotateX(w.x*t);m.rotateY(w.y*t);m.rotateZ(w.z*t);
    // Support height of the oriented bounding box against the arena floor.
    m.updateMatrix();
    const a=m.matrix.elements,y=(Math.abs(a[1])*h.x+Math.abs(a[5])*h.y+Math.abs(a[9])*h.z)/p.scale;
    if(m.position.y<y&&v.y<0&&(!MP||mapEdge(MP.map,MP.k,m.position.x,m.position.z)>0)){
      m.position.y=y;v.y=-v.y*.29;v.x*=.76;v.z*=.76;w.multiplyScalar(.69);
    }
  }
  if(p.t<.34)m.scale.setScalar(p.scale*clamp(p.t/.34,0,1));
}
function panelImpact(c,x,z,speed){
  if(speed<10||!c.v||!c.v.plan||!G||G.state!=='play'||!c.alive||c.falling||c.shieldT>0||NET.role==='client')return;
  const dx=x-c.x,dz=z-c.z,s=Math.sin(c.a),a=Math.cos(c.a);
  const local=(dx*a-dz*s)/c.hw,end=(dx*s+dz*a)/c.hl;
  const along=end*c.v.hl,side=Math.sign(local);
  const flank=Math.abs(local)>.72&&Math.abs(end)<.79;
  let best=-1,score=Infinity;
  c.stress=c.stress||[];
  c.panelTime=c.panelTime||[];
  c.v.plan.forEach((d,i)=>{
    if((c.lost||0)&(1<<i))return;
    if(flank?d.side!==side:d.dir!==Math.sign(end)||Math.abs(end)<.61)return;
    const gap=flank?Math.max(0,d.lo-along,along-d.hi):0;
    if(gap<score&&gap<.24){best=i;score=gap}
  });
  if(best<0||(c.panelTime[best]||0)>G.T)return;
  c.panelTime[best]=G.T+.24;
  const threshold=flank?18:20;
  const wear=(c.stress[best]||0)+Math.pow((speed-8)/(threshold-8),1.45);
  c.stress[best]=wear;
  if(wear>=1)panelState(c,(c.lost||0)|(1<<best),speed);
}
function restoreCoach(c){
  c.stress=null;c.panelTime=null;panelState(c,0);
}

const parts=[];
// Reuse the fading billboard and its private material without sharing opacity
// between live particles. A bounded pool keeps allocation churn off the frame.
const particleSpritePool=[],PARTICLE_POOL_MAX=96;
function takeParticleSprite(mat){
  const i=particleSpritePool.findIndex(p=>p.base===mat);
  if(i<0)return new THREE.Sprite(mat.clone());
  const m=particleSpritePool.splice(i,1)[0].m;
  m.material.opacity=mat.opacity;m.rotation.set(0,0,0);m.scale.setScalar(1);return m
}
function retireParticle(p,dispose=true){
  if(p.collisionGhost)return;
  scene.remove(p.m);
  if(p.poolBase&&particleSpritePool.length<PARTICLE_POOL_MAX){
    particleSpritePool.push({base:p.poolBase,m:p.m});return
  }
  if(dispose&&p.fade)p.m.material.dispose()
}
// Map emitters must be attached to a visible scene, not just locally visible.
// In particular, the startup decoration scan temporarily reveals every map.
function mapEffectVisible(o){
  if(!G)return false;
  for(let n=o;n;n=n.parent){if(!n.visible)return false;if(n===scene)return true}
  return false
}
const pGeo={cube:box(.16,.16,.16),puff:new THREE.IcosahedronGeometry(.5,0),ball:new THREE.SphereGeometry(1,12,10)};
const pMat={spark:new THREE.MeshBasicMaterial({color:0xffe08a}),fire:new THREE.MeshBasicMaterial({color:0xff7a2a}),debris:new THREE.MeshLambertMaterial({color:0x3a3d44})};
function spawn(geo,mat,x,y,z,vx,vy,vz,life,o){if(parts.length>260)return;o=o||{};
  const poolBase=geo==='spr'&&o.fade?mat:null;const m=poolBase?takeParticleSprite(mat):geo==='spr'?new THREE.Sprite(mat):new THREE.Mesh(geo,o.fade?mat.clone():mat);if(geo==='spr')m.material.rotation=Math.random()*6;m.position.set(x,y,z);if(o.s)m.scale.setScalar(o.s);scene.add(m);
  parts.push({m,vx,vy,vz,t:life,life,g:o.g==null?-25:o.g,grow:o.grow||0,fade:!!o.fade,o0:o.fade?mat.opacity:1,s0:o.s||1,poolBase})}
function collisionFxGhost(life){
  if(parts.length>260)return;
  // Match Three r128 Object3D/Mesh UUID construction without generating a mesh.
  for(let i=0;i<4;i++)Math.random();
  parts.push({collisionGhost:true,t:life})
}
function sparks(x,z,n){for(let i=0;i<n;i++)spawn(pGeo.cube,pMat.spark,x,.7,z,rnd(-7,7),rnd(4,10),rnd(-7,7),rnd(.4,.8))}
let hitStop=0,slowMo=0,slowC=null;
const ringGeo=new THREE.RingGeometry(.75,1,40).rotateX(-Math.PI/2),rings=[];
function shockRing(x,z,imp){if(rings.length>8)return;const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0xfff4d0,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));
  m.position.set(x,.08,z);m.scale.setScalar(.4);scene.add(m);rings.push({m,t:0,s:1.6+imp*.12})}
function stepRings(dt){for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt/.38;const e=1-Math.pow(1-Math.min(1,r.t),3);r.m.scale.setScalar(.4+e*r.s);r.m.material.opacity=.75*(1-r.t);
  if(r.t>=1){scene.remove(r.m);r.m.material.dispose();rings.splice(i,1)}}}
const DUSTC={moon:0xb0aea8,crater:0x6a4a44,beach:0xf0d9a8,city:0x9a9aa8,bridge:0x8a8a92,pinball:0x8a7ab8,toys:0xd8c8e8,parking:0x9a9aa2,office:0x8a90a0,lab:0x7a8a7a,kitchen:0xd8c8b0,garage:0x9a9a9e,market:0xb8b4ac,build:0xa89c88,farm:0x8a7454,mill:0x8a7454,vine:0x8a7454};const dustM={};
function dust(x,z){if(save.det===0)return;const k=(G&&G.map)||(G&&G.mode)||'x',col=DUSTC[k]||0xcab89a;const m=dustM[col]||(dustM[col]=new THREE.SpriteMaterial({map:smokeTex,color:col,transparent:true,opacity:.38,depthWrite:false}));
  spawn('spr',m,x+rnd(-.2,.2),.25,z+rnd(-.2,.2),rnd(-.4,.4),rnd(.3,.8),rnd(-.4,.4),rnd(.5,.8),{g:0,grow:1.4,fade:true,s:rnd(.5,.8)})}
const smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);
  gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.45,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const smokeM=new THREE.SpriteMaterial({map:smokeTex,color:0xd8d4d0,transparent:true,opacity:.42,depthWrite:false});
const darkSmokeM=new THREE.SpriteMaterial({map:smokeTex,color:0x3a3634,transparent:true,opacity:.5,depthWrite:false});
function puff(x,y,z,s,dark){spawn('spr',dark?darkSmokeM:smokeM,x,y,z,rnd(-.5,.5),rnd(.6,1.4),rnd(-.5,.5),rnd(.5,.9),{g:0,grow:dark?2.2:1.6,fade:true,s})}
const SHOUT=['Аааа!','Йой!','Моя голова!','Ух ти!','Тримайся!','Йо-хо!','Бдищ!','Ой-ой-ой!','Банзай!'];
const heartSprM=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d');x.fillStyle='#ff4f8f';x.beginPath();x.moveTo(32,56);x.bezierCurveTo(4,36,6,10,22,10);x.bezierCurveTo(28,10,32,16,32,20);x.bezierCurveTo(32,16,36,10,42,10);x.bezierCurveTo(58,10,60,36,32,56);x.fill();
  x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.arc(22,22,5,0,7);x.fill();const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;return new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false})})();
const confGeo=new THREE.PlaneGeometry(.22,.12);
// dash exhaust cosmetics: a puff of rainbow cubes, falling confetti or floating hearts out of the back
function exhFx(c,id){const fx=Math.sin(c.a),fz=Math.cos(c.a),x=c.x-fx*(c.hl+.2),z=c.z-fz*(c.hl+.2),bx=-fx*5,bz=-fz*5;
  if(id==='ex_hearts'){for(let i=0;i<9;i++)spawn('spr',heartSprM,x+rnd(-.3,.3),.6,z+rnd(-.3,.3),bx*.5+rnd(-1.5,1.5),rnd(1.5,3.5),bz*.5+rnd(-1.5,1.5),rnd(.8,1.2),{g:1.5,s:rnd(.4,.7),fade:true});return}
  for(let i=0;i<(id==='ex_confetti'?22:16);i++){const col=id==='ex_confetti'?pick([0xff3b5c,0xffd23f,0x4d7cff,0x3ee08a,0xff8a3d,0xc86bff]):new THREE.Color().setHSL(i/16,1,.55).getHex();
    const m=trailM['x'+col]||(trailM['x'+col]=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}));
    if(id==='ex_confetti')spawn(confGeo,m,x,.6,z,bx+rnd(-2.5,2.5),rnd(2,5),bz+rnd(-2.5,2.5),rnd(1,1.5),{g:-5});
    else spawn(pGeo.cube,m,x,.5,z,bx+rnd(-1.5,1.5)+Math.sin(i)*1.2,rnd(.5,2.5),bz+rnd(-1.5,1.5)+Math.cos(i)*1.2,rnd(.5,.8),{g:-2,s:1.4})}}
function boomFx(x,z,id){const N=id==='bm_confetti'?40:26;
  for(let i=0;i<N;i++){const col=id==='bm_confetti'?pick([0xff3b5c,0xffd23f,0x4d7cff,0x3ee08a,0xff8a3d]):id==='bm_hearts'?pick([0xff5a9a,0xff2a6a,0xffffff]):id==='bm_stars'?pick([0xffe680,0xffc020,0xffffff]):pick([0x7aff4a,0x3ed82a,0xb8ff6a]);
    const m=trailM[col]||(trailM[col]=new THREE.MeshBasicMaterial({color:col}));const a=Math.random()*6.28,sp=rnd(3,9);
    spawn(pGeo.cube,m,x,1,z,Math.sin(a)*sp,rnd(7,15),Math.cos(a)*sp,rnd(.8,1.4),{g:id==='bm_slime'?-22:-12,s:id==='bm_hearts'?1.5:id==='bm_stars'?1.3:1})}
  if(id==='bm_slime')for(let i=0;i<5;i++)puff(x+rnd(-1,1),.6,z+rnd(-1,1),1,false)}
function explosion(x,z){localFlash79(x,2.5,z,2.1);
  const fb=new THREE.MeshBasicMaterial({color:0xffb340,transparent:true,opacity:.9});
  spawn(pGeo.ball,fb,x,1,z,0,0,0,.45,{g:0,grow:9,fade:true,s:.6});
  for(let i=0;i<26;i++)spawn(pGeo.cube,i%2?pMat.fire:pMat.spark,x,1,z,rnd(-14,14),rnd(5,16),rnd(-14,14),rnd(.5,1));
  for(let i=0;i<10;i++)puff(x+rnd(-1.5,1.5),rnd(.5,2),z+rnd(-1.5,1.5),rnd(.8,1.6),true)}
// Burned cars remain visible as decorative wrecks; the simulation still removes
// them from collisions and respawns them on the existing schedule.
const wreckPalette=new Map();
function wreckMat(k,side,transparent=false){
  const key=k+'|'+side+'|'+transparent;
  if(!wreckPalette.has(key))wreckPalette.set(key,new THREE.MeshStandardMaterial({
    color:k===0?0x403631:k===1?0x292623:k===2?0x251e1a:0x413837,side,
    roughness:k===2?.8:.96,metalness:k===0?.12:.035,
    transparent,opacity:transparent?.79:1,depthWrite:!transparent
  }));
  return wreckPalette.get(key)
}
function wreckLook(c,on){
  if(on===!!c.wreckStyle)return;
  const v=c.v,g=c.g;
  if(on){
    const records=[],hidden=[],skip=new Set([v.cosTop,v.cosGlow,v.driver?.out?null:v.driver?.g,v.outline,c.bubble,c.magRing,c.hpBar,c.hpBg,c.label,c.arrow,c.dir?.hd,c.dir?.st]);
    const gKeep=new Set([v.body,...v.wheels.map(w=>w.p)]);
    for(const o of g.children)if(!gKeep.has(o)&&o.isMesh&&o.geometry?.type==='RingGeometry')skip.add(o);
    const hide=o=>{if(o?.visible){hidden.push(o);o.visible=false}};
    const tag=(o,tyre)=>{
      if(skip.has(o)||o.isSprite){hide(o);return}
      if(!o.isMesh||!o.material||Array.isArray(o.material)||o.material===v.paint||o.material.colorWrite===false)return;
      const m=o.material;
      if(m.isShaderMaterial||(m.transparent&&!m.depthWrite&&m!==MAT.glass)){hide(o);return}
      records.push([o,m]);o.material=wreckMat(tyre?2:m===MAT.glass||m.transparent?3:1,m.side,m===MAT.glass||m.transparent)
    };
    v.body.traverse(o=>tag(o,false));
    for(const w of v.wheels)w.p.traverse(o=>tag(o,true));
    for(const o of skip)hide(o);
    c.wreckStyle={records,hidden,col:v.paint.color.clone(),rough:v.paint.roughness,metal:v.paint.metalness};
    v.paint.color.setHex(0x403631);v.paint.roughness=.95;v.paint.metalness=.10;
  }else{
    const old=c.wreckStyle;c.wreckStyle=null;
    for(const [o,m] of old.records)o.material=m;
    for(const o of old.hidden)o.visible=true;
    v.paint.color.copy(old.col);v.paint.roughness=old.rough;v.paint.metalness=old.metal;
  }
}
function wreckSupport(x,z,y,ram){
  const B=MP?.toyBridge80;if(B?.on&&Math.abs(z-B.z*B.k)<B.W*B.k/2){
    const u=(x-B.x*B.k)/B.k,h=toyBridgeHeight80(B,u);if(Math.abs(u)<B.L&&h>.15&&y>=h-.18)return h
  }
  if(!G)return null;
  if(G.mode==='bomb')return Math.hypot(x,z)<G.Rw-.16?0:null;
  if(!MP||mapEdge(MP.map,MP.k,x,z)<-.15)return null;
  if(MP.map==='ztown'&&y>.6){const deck=townDeck(x,z);if(deck&&y>=deck[4]-.25)return deck[4]}
  if(ram&&ram.on!==false&&y>.15){
    const u=(x-ram.x)*Math.sin(ram.a)+(z-ram.z)*Math.cos(ram.a),v=(x-ram.x)*Math.cos(ram.a)-(z-ram.z)*Math.sin(ram.a);
    if(u>=0&&u<=ram.len&&Math.abs(v)<ram.w*.48)return ram.h*u/ram.len;
  }
  return 0
}
function wreckStart(c,x=c.x,z=c.z,y=c.y,a=c.a,vx=c.vx,vz=c.vz,burst=true){
  const surface=wreckSupport(x,z,y,c.onRamp);
  if(y<-.35||surface===null)return false;
  const yaw=Number.isFinite(a)?a:c.a,sp=Math.hypot(vx,vz)||1,slide=Math.min(.85,sp*.08);
  let mx=vx/sp*slide,mz=vz/sp*slide;
  const onRamp=c.onRamp||null;
  if(wreckSupport(x+mx,z+mz,y,onRamp)!==surface||surface>0){mx=mz=0}
  const hotX=x+Math.sin(yaw)*c.v.hl*.62,hotZ=z+Math.cos(yaw)*c.v.hl*.62;
  c.wreck={x,z,a:yaw,mx,mz,surface,ram:onRamp,t:0,smoke:0,nextCheck:.25,visible:true,
    startY:Math.max(surface,y),scale:c.gs||c.g.scale.x||1,lean:clamp(c.w*.045,-.22,.22)};
  wreckLook(c,true);
  if(!burst)return true;
  localFlash79(hotX,surface+1.55,hotZ,1.35);
  for(let i=0;i<13;i++)spawn(pGeo.cube,i%3?pMat.fire:pMat.spark,hotX,surface+.72,hotZ,
    rnd(-4.1,4.1),rnd(2.5,7.3),rnd(-4.1,4.1),rnd(.22,.5),{g:-15,s:rnd(.44,.9)});
  puff(hotX,surface+1,hotZ,.72,true);
  return true
}
function wreckVisual(c,dt){
  if(RP.play)return;
  const d=c.wreck,g=c.g;
  if(!d.visible){g.visible=false;return}
  d.t+=dt;
  const u=Math.min(1,d.t/.62),ease=1-(1-u)**3,x=d.x+d.mx*ease,z=d.z+d.mz*ease;
  if(d.t>=d.nextCheck){
    d.nextCheck=d.t+.28;
    if(wreckSupport(x,z,d.surface,d.ram)===null){d.visible=g.visible=false;return}
  }
  const arc=Math.sin(Math.PI*u),base=d.surface+(d.startY-d.surface)*(1-ease);
  g.position.set(x,base+.43*arc,z);
  g.rotation.set(-.21*arc,d.a+d.lean*ease,d.lean*arc,'YXZ');
  g.scale.setScalar(d.scale);g.visible=true;
  if(d.t>2.65)return;
  d.smoke-=dt;if(d.smoke>0)return;
  d.smoke=d.t<.62?.10:d.t<1.6?.19:.33;
  const bx=x+Math.sin(d.a)*c.v.hl*.52,bz=z+Math.cos(d.a)*c.v.hl*.52;
  puff(bx+rnd(-.19,.19),base+Math.max(.62,c.v.top*.55),bz+rnd(-.19,.19),d.t<1.3?.62:.44,true)
}
function confetti(x,z,col){const m=new THREE.MeshBasicMaterial({color:col});for(let i=0;i<40;i++)spawn(pGeo.cube,i%3?m:pMat.spark,x+rnd(-2,2),1.5,z+rnd(-1,1),rnd(-9,9),rnd(8,18),rnd(-9,9),rnd(1,1.6),{g:-18})}
function stepParts(dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.t-=dt;
  if(p.collisionGhost){if(p.t<=0)parts.splice(i,1);continue}
  if(p.panel){
    stepPanel(p,dt);
    if(p.t<=0){scene.remove(p.m);parts.splice(i,1)}
    continue;
  }
  p.vy+=p.g*dt;
  p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;
  if(p.grow)p.m.scale.multiplyScalar(1+p.grow*dt);if(p.fade)p.m.material.opacity=p.o0*Math.max(0,p.t/p.life);
  p.m.rotation.x+=dt*4;p.m.rotation.y+=dt*3;
  if(!p.grow&&!p.fade){p.m.scale.setScalar(p.s0*Math.min(1,p.t/p.life*1.8));if(p.g<-5&&p.m.position.y<.08&&p.vy<0){p.m.position.y=.08;p.vy*=-.3;p.vx*=.55;p.vz*=.55}}
  if(p.t<=0){retireParticle(p);parts.splice(i,1)}}}

