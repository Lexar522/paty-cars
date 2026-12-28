// ---------- abilities ----------
function useAbility(c){if(!c.ab||c.abCd>0||c.falling||c.air||!c.alive||G.state!=='play')return;c.abCd=c.spec.abCd||6;
  if(c.ab==='magnet'){c.magT=1.1;if(c.player||Math.hypot(c.x-G.player.x,c.z-G.player.z)<14)SFX.pass();if(c.player)flash('🧲 Магніт!',.6)}
  else if(c.ab==='spring'){c.air=true;c.springJ=true;c.vy=12.5;c.y=Math.max(c.y,.05);const fx=Math.sin(c.a),fz=Math.cos(c.a);c.vx+=fx*4;c.vz+=fz*4;puff(c.x,.3,c.z,1.2);SFX.dash();if(c.player)buzz(20)}}
function magnetStep(c,dt){c.magT-=dt;if(c.falling)return;
  for(const o of G.cars){if(o===c||!o.alive||o.falling||o.air)continue;const dx=c.x-o.x,dz=c.z-o.z,d=Math.hypot(dx,dz)||1;if(d>11||d<c.hl+o.hl)continue;
    const k=(1-d/11)*38*dt/o.m;o.vx+=dx/d*k;o.vz+=dz/d*k;o.hitT=Math.max(o.hitT,.15);o.hitBy=c;o.hitAt=G.T;
    if(Math.random()<dt*20)spawn(pGeo.cube,pMat.spark,o.x+rnd(-.5,.5),.8,o.z+rnd(-.5,.5),dx/d*6,rnd(1,3),dz/d*6,.3)}}
function springLand(c){c.springJ=false;let hit=0;
  for(const o of G.cars){if(o===c||!o.alive||o.falling||o.air)continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz)||1;if(d>4.4)continue;hit++;
    const k=(1-d/4.4)*20/o.m+4;o.vx+=dx/d*k;o.vz+=dz/d*k;o.w+=rnd(-5,5);o.hitT=.7;o.hitBy=c;o.hitAt=G.T;damage(o,6+16*(1-d/4.4),c)}
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;spawn(pGeo.cube,pMat.spark,c.x+Math.sin(a)*1.5,.4,c.z+Math.cos(a)*1.5,Math.sin(a)*9,rnd(2,4),Math.cos(a)*9,.45)}
  for(let i=0;i<6;i++)puff(c.x+rnd(-1.5,1.5),.4,c.z+rnd(-1.5,1.5),1.2);
  if(hit||c.player){SFX.hit(14);if(Math.hypot(c.x-G.player.x,c.z-G.player.z)<9)shake=Math.max(shake,.3)}if(c.player&&hit)flash('Бум!',.5)}
function botAbility(c,dt){if(!c.ab||c.abCd>0||Math.random()>dt*2.5)return;const t=c.ai&&c.ai.target;
  if(G.mode==='bomb'){const h=G.holder;if(c.ab==='spring'&&h&&h!==c&&Math.hypot(h.x-c.x,h.z-c.z)<4)useAbility(c);if(c.ab==='magnet'&&h===c)useAbility(c);return}
  if(!t||!t.alive||t.falling||!rival93(c,t))return;const d=Math.hypot(t.x-c.x,t.z-c.z);
  if(c.ab==='magnet'&&d<8&&d>3)useAbility(c);
  if(c.ab==='spring'&&d<4.8){const fx=Math.sin(c.a),fz=Math.cos(c.a);if(G.mode!=='derby'||mapEdge(G.map,G.R/R0,c.x+fx*4,c.z+fz*4)>2)useAbility(c)}}
// ---------- king of the hill ----------
const zoneGroup=(()=>{const g=new THREE.Group();g.visible=false;scene.add(g);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.22,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.05;g.add(disc);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.93,1,64),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.06;g.add(ring);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(1,1,2.2,48,1,true),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));wall.position.y=1.1;g.add(wall);
  const crown=new THREE.Group();crown.position.y=3.2;g.add(crown);const cm=std(0xffd23f,{metalness:.7,roughness:.25});
  const band=new THREE.Mesh(cyl(.5,.5,.3,16,true),cm);crown.add(band);for(let i=0;i<5;i++){const a=i/5*Math.PI*2,sp=new THREE.Mesh(new THREE.ConeGeometry(.14,.4,6),cm);sp.position.set(Math.sin(a)*.45,.33,Math.cos(a)*.45);crown.add(sp);
    const gem=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xff3b5c}));gem.position.set(Math.sin(a)*.5,0,Math.cos(a)*.5);crown.add(gem)}
  g.userData={disc,ring,wall,crown};return g})();
function hillZone(old){let best=null;for(let n=0;n<60;n++){const s=randomSpot();if(!s)continue;const [x,z]=s;if(mapEdge(MP.map,1,x,z,1)<4.2)continue;
    if(MP.spin&&Math.hypot(x,z)<MP.spin.hl+3.2)continue;if(MP.obst.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+3.4))continue;if(MP.fires.some(f=>Math.hypot(f.x-x,f.z-z)<f.r+3.4))continue;
    if((MP.map==='grave'||MP.map==='ztown')&&zIn(x,z,3.5))continue;
    if(MP.map==='ztown'&&(driveRoom(MP,x,z,null,true)<3.5||MP.ramps.some(r=>rampLane(r,x,z,3.3))))continue;if(MP.map==='bridge'&&Math.abs(z)<10.5)continue;if(old&&Math.hypot(old.x-x,old.z-z)<9)continue;best=[x,z];break}
  if(!best)best=MP.map==='bridge'?[-8.5,-31.5]:MP.map==='ztown'?[0,-40]:[4,4];
  return {x:best[0],z:best[1],r:3.3,t:18,owner:null}}
function hillStep(dt){const Z=G.zone;G.time-=dt;Z.t-=dt;
  if(Z.t<=0){G.zone=hillZone(Z);feed('Зона перемістилася!');if(!G.auto)flash('👑 Нова зона!',.8)}
  const inside=G.cars.filter(c=>c.alive&&!c.falling&&!c.air&&(MP.map!=='ztown'||c.y<.8)&&Math.hypot(c.x-Z.x,c.z-Z.z)<Z.r);
  Z.owner=inside.length===1?inside[0]:null;Z.cont=inside.length>1;
  if(Z.owner){const c=Z.owner;const before=c.hs|0;c.hs+=dt;if(c.player&&(c.hs|0)>before)SFX.tick()}
  const lead=G.cars.reduce((a,b)=>b.hs>a.hs?b:a);
  if(lead.hs>=G.goal||G.time<=0){G.time=Math.max(0,G.time);finish(matchRank93().won)}}
// ---------- collect the stars ----------
const starGeo=(()=>{const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.22:.5,a=i/10*Math.PI*2;i?sh.lineTo(Math.sin(a)*r,Math.cos(a)*r):sh.moveTo(Math.sin(a)*r,Math.cos(a)*r)}
  return new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:2}).translate(0,0,-.08)})();
const starMat=new THREE.MeshStandardMaterial({color:0xffd23f,emissive:0xff9a00,emissiveIntensity:.6,metalness:.4,roughness:.25});
function addStar(x,z,anywhere){let px=x,pz=z,vx=0,vz=0,vy=0,y=7;
  if(anywhere||x==null){const s=randomSpot();if(!s)return;px=s[0];pz=s[1]}else{const a=rnd(0,7),sp=rnd(4,8);vx=Math.sin(a)*sp;vz=Math.cos(a)*sp;vy=rnd(6,9);y=1}
  const g=new THREE.Group();const m=new THREE.Mesh(starGeo,starMat);m.scale.setScalar(1.7);m.castShadow=true;g.add(m);const gl=new THREE.Sprite(glowMat(0xffc020));gl.scale.setScalar(3.2);g.add(gl);scene.add(g);
  G.starL.push({x:px,z:pz,y,vx,vz,vy,g,m,cd:x!=null&&!anywhere?.6:0,ph:Math.random()*6})}
function starsStep(dt,live){const L=G.starL;if(live){G.starT-=dt;if(G.starT<=0&&L.length<8){G.starT=1.2;addStar()}}
  for(let i=L.length-1;i>=0;i--){const s=L[i];s.cd-=dt;s.vy-=22*dt;s.y+=s.vy*dt;s.x+=s.vx*dt;s.z+=s.vz*dt;
    if(s.y<.7){s.y=.7;s.vy=Math.abs(s.vy)>3?-s.vy*.35:0;s.vx*=.9;s.vz*=.9}
    if(s.y<=.75&&(mapEdge(MP.map,G.R/R0,s.x,s.z)<.8||(MP.map==='ztown'&&(zIn(s.x,s.z,.75)||driveRoom(MP,s.x,s.z,null,true)<.8)))){const p=randomSpot();if(p){s.x=p[0];s.z=p[1];s.y=7;s.vx=s.vz=0}}
    s.g.position.set(s.x,s.y+Math.sin(G.T*3+s.ph)*.12,s.z);s.m.rotation.y+=dt*3;
    if(!live||s.cd>0||s.y>1.6)continue;
    for(const c of G.cars){if(!c.alive||c.falling||c.y>1)continue;if(Math.hypot(c.x-s.x,c.z-s.z)<c.hl*.7+.8){c.hs++;memeAction(c,'starpick',.6);scene.remove(s.g);L.splice(i,1);
      if(c.player){SFX.coin();buzz(15)}for(let k=0;k<8;k++)spawn(pGeo.cube,pMat.spark,s.x,1,s.z,rnd(-4,4),rnd(3,6),rnd(-4,4),.4);break}}}
  if(live){G.time-=dt;const lead=G.cars.reduce((a,b)=>b.hs>a.hs?b:a);if(lead.hs>=G.goal||G.time<=0){G.time=Math.max(0,G.time);finish(matchRank93().won)}}}
function freeRespawn(c){
  let best=null,score=-Infinity;
  for(let i=0;i<12;i++){
    const p=randomSpot();if(!p)continue;
    let room=driveRoom(MP,...p,null,true);
    for(const o of G.cars)if(o!==c&&o.alive)room=Math.min(room,Math.hypot(o.x-p[0],o.z-p[1])-2);
    if(room>score){best=p;score=room}
    if(room>=2.2)break
  }
  return best
}
// Offline respawn should not put a player (or bot) inside a wall, rival,
 // active hazard, ramp, or the reception desk just because the random draw failed.
function safeRespawnRoom(c,x,z){
  const radius=Math.max(1.65,Math.hypot(c.hw,c.hl)/(c.giant?1.32:1)+.15);
  let room=driveRoom(MP,x,z,null,true)-radius;
  if(MP.ramps.some(r=>rampLane(r,x,z,radius)))return -Infinity;
  for(const o of G.cars)if(o!==c&&o.alive&&!o.falling&&o.y<1){
    room=Math.min(room,Math.hypot(o.x-x,o.z-z)-radius-Math.hypot(o.hw,o.hl)-.3);
  }
  return room;
}
function safeOfflineRespawn(c){
  let anchor=null,best=null,score=-Infinity;
  const consider=p=>{
    if(!p||!p.every(Number.isFinite))return false;
    const r=safeRespawnRoom(c,p[0],p[1]);if(r<0)return false;
    const q=r-(anchor?Math.hypot(p[0]-anchor[0],p[1]-anchor[1])*.35:0);
    if(q>score){best=p;score=q}return r>=.75;
  };
  if(G.xspawn){
    anchor=G.xspawn(c);if(consider(anchor))return best;
    for(let i=0;i<8;i++)if(consider(G.xspawn(c)))return best;
    if(anchor)for(const r of [2.4,4.8,7.2,9.6]){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        if(consider([anchor[0]+Math.sin(a)*r,anchor[1]+Math.cos(a)*r]))return best;
      }if(best)return best;
    }
    // Preserve team-side respawns instead of teleporting to the opposing side.
    return best;
  }
  for(let i=0;i<12;i++)if(consider(randomSpot()))return best;
  if(best)return best;
  // Bounded fallback without RNG; retry later if the arena is temporarily full.
  const bounds=isZ(MP.map)?[zHalf(MP.map),zHalf(MP.map)]:pickupBounds[MP.map]||[20,24];
  for(let z=-bounds[1]+3;z<bounds[1]-2;z+=4)for(let x=-bounds[0]+3;x<bounds[0]-2;x+=4)consider([x,z]);
  return best;
}
function respawn(c){
  const checked=!G.online&&!(typeof NET!=='undefined'&&NET.role)&&!G.race;
  const s=checked?safeOfflineRespawn(c):((G.xspawn&&G.xspawn(c))||freeRespawn(c)||[0,0]);
  if(!s){c.resT=.4;return}
  wreckLook(c,false);c.wreck=null;c.spinT=0;c.mirT=0;c.cakeT=0;c.gumT=0;if(c.player)$('cream').classList.remove('on');place(c,s[0],s[1]);
  setGiant(c,false);c.giantT=0;c.shieldT=1.5;
  Object.assign(c,{alive:true,falling:false,boom:false,fallScale:1,tumX:0,tumZ:0,air:false,springJ:false,onRamp:null,hp:c.maxHp,hitBy:null,resT:null,dashCd:.5});undent(c);
  c.g.visible=true;c.g.scale.setScalar(1);c.v.paint.color.setHex(c.col);if(c.v.chromeBase&&!G.flag&&!G.chk&&!c.zombie)c.v.paint.color.lerp(new THREE.Color(0xe8eef4),.6);
  const d=c.v.driver;if(d&&d.out){const i=flyers.findIndex(f=>f.d===d);if(i>=0){flyers.splice(i,1)}d.out=false;d.chute.visible=false;d.par.add(d.g);d.g.position.copy(d.home);d.g.rotation.copy(d.homeR);d.g.scale.setScalar(1)}
  for(let i=0;i<12;i++)spawn(pGeo.cube,pMat.spark,c.x,1,c.z,rnd(-4,4),rnd(3,7),rnd(-4,4),.5);if(c.player)flash('Знову в бій!',.6)}
// ================= EXTRA MODES: race, capture the flag, zombies =================
const xObjs=[];const xAdd=o=>{scene.add(o);xObjs.push(o);return o};
const xClear=()=>{for(const o of xObjs)scene.remove(o);xObjs.length=0};
const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l]};
const okSpot=(x,z,m)=>mapEdge(MP.map,1,x,z,1)>m&&!zIn(x,z,1.8)&&!MP.obst.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+2.2)&&!MP.fires.some(f=>Math.hypot(f.x-x,f.z-z)<f.r+2)&&!(MP.spin&&Math.hypot(x,z)<MP.spin.hl+2)&&!(MP.map==='bridge'&&Math.abs(z)<6.5);
// farthest safe point from the centre along a direction
function rayPoint(a,m,max){for(let r=max||16;r>2;r-=.5){const x=Math.sin(a)*r,z=Math.cos(a)*r;if(okSpot(x,z,m))return [x,z]}return [Math.sin(a)*3,Math.cos(a)*3]}
function xInit(){xClear();G.xstep=G.xhit=G.xfall=G.xai=G.osf=G.xspawn=G.xhud=null;G.endR=null;for(const c of G.cars)c.goalZ=null;
  if(G.race)raceInit();if(G.flag)flagInit();if(G.zom)zomInit();if(G.lava)lavaInit();if(G.wk)weeklyInit();if(G.chk)chkInit();const h=G.xhit;if(h)G.xhit=(A,B,a,v,i)=>{if(A.v&&B.v&&a&&v)h(A,B,a,v,i)}}
// ---------- lava: pools of lava open one by one; standing in lava burns, last car alive wins ----------
const lavaTex=canvasTex(128,128,(x,w,h)=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'#ffe27a');g.addColorStop(.45,'#ff7a1a');g.addColorStop(.8,'#c42a08');g.addColorStop(1,'#5a1004');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.strokeStyle='rgba(60,10,0,.55)';x.lineWidth=3;for(let i=0;i<14;i++){x.beginPath();let px=64,py=64;x.moveTo(px,py);const a=Math.random()*7;for(let k=0;k<5;k++){px+=Math.cos(a+rnd(-.6,.6))*12;py+=Math.sin(a+rnd(-.6,.6))*12;x.lineTo(px,py)}x.stroke()}});
function lavaInit(){G.lp=[];G.lavaT=9;G.time=0;MP.haz=MP.haz||[];const mat=new THREE.MeshBasicMaterial({map:lavaTex,transparent:true,depthWrite:false});
  const add=()=>{let s=null;for(let n=0;n<20&&!s;n++){const q=randomSpot();if(q&&mapEdge(MP.map,MP.k,q[0],q[1])>2.4&&!G.cars.some(c=>c.alive&&Math.hypot(c.x-q[0],c.z-q[1])<1.8)&&!G.lp.some(l=>Math.hypot(l.x-q[0],l.z-q[1])<l.r*.9))s=q}if(!s)return;
    const r=rnd(2.2,3.4)*(MP.map==='kitchen'?1.3:1),g=new THREE.Group();g.position.set(s[0],0,s[1]);MP.root.add(g);const d=new THREE.Mesh(cg('lavaD',()=>new THREE.CircleGeometry(1,32).rotateX(-Math.PI/2)),mat);d.position.y=.04;d.scale.setScalar(.01);d.renderOrder=-1;g.add(d);
    const ring=new THREE.Mesh(new THREE.RingGeometry(r-.15,r+.1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff3b1a,transparent:true,opacity:.8}));ring.position.y=.05;g.add(ring);
    const gl=new THREE.Sprite(glowMat(0xff6a20));gl.scale.setScalar(r*2.4);gl.position.y=.5;gl.visible=false;g.add(gl);
    const L={x:s[0],z:s[1],r,g,d,ring,gl,t:0,on:false};G.lp.push(L);MP.haz.push({x:L.x,z:L.z,on:true,d:(px,pz)=>Math.hypot(px-L.x,pz-L.z)-L.r*Math.min(1,L.t/2)});if(G.lp.length===1)feed('🌋 Лава прибуває!')};
  G.xhud=()=>{const n=G.cars.filter(c=>c.alive&&!c.falling).length;return `🌋 Лава <b>${G.lp.length}</b> · живих <b>${n}</b>`};
  G.xstep=(dt,live)=>{G.time=G.T;if(!live)return;G.lavaT-=dt;if(G.lavaT<=0){G.lavaT=Math.max(3.5,7-G.lp.length*.25);add()}
    for(const L of G.lp){L.t+=dt;const k=Math.min(1,Math.max(0,(L.t-1.6)/1.2));L.d.scale.setScalar(Math.max(.01,L.r*k));L.ring.material.opacity=L.t<1.6?.4+.4*Math.abs(Math.sin(L.t*9)):.5;L.on=k>.5;L.gl.visible=k>0;L.d.rotation.y+=dt*.15;
      if(!L.on)continue;for(const c of G.cars){if(!c.alive||c.falling||c.air||(MP.map==='ztown'&&c.y>.8)||Math.hypot(c.x-L.x,c.z-L.z)>L.r*k)continue;damage(c,45*dt);c.burnT=.6;if(Math.random()<dt*12)puff(c.x,.4,c.z,.6,true)}}}}
function weeklyInit(){G.xhud=null;if(G.wk==='lowg')G.grav=G.map==='moon'?10:13;
  if(G.wk==='giant'){G.allGiant=true;for(const c of G.cars){setGiant(c,true);c.giantT=1e9}}
  if(G.wk==='turbo')for(const c of G.cars){c.boost*=1.3;c.b0=c.boost}
  setTimeout(()=>{if(G&&G.wk)flash(`🏆 ${WK.n}`,1.6,true)},300)}
const xEnd=(won,title,sub,rows)=>{const gain=rows.reduce((a,r)=>a+r[1],0);G.endR={won,title,sub,rows,gain};finish(won)};

// ---------- race: gates in order, 3 laps ----------
function raceInit(){const pts=circuits[MP.map].gates;
  G.gates=pts.map(([x,z],i)=>{const g=new THREE.Group();g.position.set(x,0,z);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(4.65,.18,8,28,Math.PI),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5}));g.add(arch);
    for(const sx of [-1,1]){const p=new THREE.Mesh(cyl(.22,.26,.3,10),MAT.black);p.position.set(sx*4.65,.15,0);g.add(p)}
    const ln=new THREE.Mesh(new THREE.PlaneGeometry(9.3,.5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false}));ln.position.y=.04;g.add(ln);
    const cv=document.createElement('canvas');cv.width=cv.height=64;const x2=cv.getContext('2d');x2.fillStyle='#fff';x2.font='bold 44px Rubik,sans-serif';x2.textAlign='center';x2.textBaseline='middle';x2.fillText(String(i+1),32,34);
    const n=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));n.position.y=5.1;n.scale.setScalar(1.3);g.add(n);
    const [nx,nz]=pts[(i+1)%pts.length];const [px,pz]=pts[(i+pts.length-1)%pts.length];g.rotation.y=Math.atan2(nx-px,nz-pz);
    xAdd(g);return {x,z,g,arch}});
  G.laps=3;G.goal=G.gates.length*G.laps;G.time=150;for(const c of G.cars){c.hs=0;c.gi=0;c.gt=0}
  G.xstep=(dt,live)=>{const T=performance.now()/1000;
    G.gates.forEach((g,i)=>{const mine=i===G.player.gi%G.gates.length;g.arch.material.color.setHex(mine?0xffd23f:0xffffff);g.arch.material.opacity=mine?1:.4;g.g.scale.setScalar(mine?1+.05*Math.sin(T*6):.9)});
    if(!live)return;G.time-=dt;
    for(const c of G.cars){if(!c.alive||c.falling)continue;const g=G.gates[c.gi%G.gates.length];c.gt+=dt;
      if(!c.player&&c.gt>14&&!c.air){c.gt=0;const s=G.xspawn(c)||[g.x,g.z];place(c,s[0],s[1],Math.atan2(g.x-s[0],g.z-s[1]))}
      if(Math.hypot(c.x-g.x,c.z-g.z)<4.65){c.gi++;c.hs=c.gi;c.gt=0;
      if(c.player){SFX.coin();buzz(12);if(c.gi%G.gates.length===0&&c.gi<G.goal)flash(`Коло ${c.gi/G.gates.length+1} з ${G.laps}`,.9)}
      if(c.gi>=G.goal)return raceEnd(c)}}
    if(G.time<=0){G.time=0;raceEnd(null)}};
  const prog=c=>c.gi*100-Math.hypot(c.x-G.gates[c.gi%G.gates.length].x,c.z-G.gates[c.gi%G.gates.length].z);
  const raceEnd=w=>{const order=G.cars.slice().sort((a,b)=>prog(b)-prog(a)),p=G.player,pl=order.indexOf(p)+1,won=pl===1;
    xEnd(won,won?'Перший на фініші!':pl<=3?`${pl}-е місце`:'Гонку завершено',`Ворота ${p.gi} з ${G.goal} · переможець ${order[0].player?'ти':order[0].name}`,
      [[pl<=3?`${pl}-е місце`:'Участь',[60,30,15][pl-1]||10],[`Пройдено воріт: ${p.gi}`,p.gi*2],[`Скинуто суперників: ${p.kos}`,p.kos*5]])};
  G.xspawn=c=>{if(!c.gi)return circuits[MP.map].grid(G.cars.indexOf(c)).slice(0,2);const g=G.gates[(c.gi-1)%G.gates.length];return [g.x+rnd(-1,1),g.z+rnd(-1,1)]};
  G.osf=c=>others(c).filter(o=>Math.hypot(o.x-c.x,o.z-c.z)<5);
  G.xai=(c,os,ai,ch)=>{const g=G.gates[c.gi%G.gates.length];c.goalZ=g.z;const dx=g.x-c.x,dz=g.z-c.z,d=Math.hypot(dx,dz)||1;
    let dash=false;const da=Math.abs(wrap(Math.atan2(dx,dz)-c.a));const near=os.find(o=>Math.hypot(o.x-c.x,o.z-c.z)<3.5);
    if(near&&Math.random()<ch.agg*2*dt0&&c.dashCd<=0){const nx=near.x-c.x,nz=near.z-c.z;if(Math.abs(wrap(Math.atan2(nx,nz)-c.a))<.3)dash=true}
    else if(d>7&&da<.15&&c.dashCd<=0&&Math.random()<.5)dash=true;
    return [dx/d,dz/d,dash]};
  G.xhud=()=>{const p=G.player,L=G.gates.length,lead=G.cars.reduce((a,b)=>prog(b)>prog(a)?b:a);return `🏁 Коло <b>${Math.min(G.laps,(p.gi/L|0)+1)}/${G.laps}</b> · ворота <b>${p.gi%L+1}</b> · ${lead.player?'ти лідер':lead.name+' попереду'}`}}
let dt0=1/60;

// ---------- capture the flag ----------
const TEAMC=[0x4d7cff,0xff3b5c];
function flagInit(){let A,B;if(MP.map==='grave'){A=[0,-31];B=[0,31]}else if(MP.map==='ztown'){A=[-40,0];B=[40,0]}else if(MP.map==='bridge'){A=[0,-36.5];B=[0,36.5]}else if(MP.map==='parking'){A=[-17,-10.8];B=[19.5,11.3]}else if(MP.map==='office'){A=[-20,0];B=[20,0]}else if(MP.map==='lab'){A=[-12,-8.5];B=[12,8.5]}else if(MP.map==='garage'){A=[-21,0];B=[21,-1]}else if(MP.map==='market'){A=[-22,-15];B=[22,16]}else if(MP.map==='build'){A=[-19,-14];B=[19,13]}else{const a=rnd(0,6.28);A=rayPoint(a,4.5,MP.map==='moon'?21:14);B=rayPoint(a+Math.PI,4.5,MP.map==='moon'?21:14)}
  G.fs=[0,0];G.goal=3;G.time=150;
  G.bases=[A,B].map(([x,z],t)=>{const ring=new THREE.Mesh(new THREE.RingGeometry(2.6,3,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:TEAMC[t],transparent:true,opacity:.85}));ring.position.set(x,.06,z);xAdd(ring);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(2.6,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:TEAMC[t],transparent:true,opacity:.18,depthWrite:false}));disc.position.set(x,.05,z);xAdd(disc);return {x,z}});
  G.flags=[0,1].map(t=>{const g=new THREE.Group();const pole=new THREE.Mesh(cyl(.06,.06,2.6,8),MAT.chrome);pole.position.y=1.3;g.add(pole);
    const cloth=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.7),new THREE.MeshStandardMaterial({color:TEAMC[t],side:THREE.DoubleSide,emissive:TEAMC[t],emissiveIntensity:.25}));cloth.position.set(.58,2.2,0);g.add(cloth);
    const gl=new THREE.Sprite(glowMat(TEAMC[t]));gl.scale.setScalar(3);gl.position.y=1.6;g.add(gl);xAdd(g);return {t,g,cloth,carrier:null,x:G.bases[t].x,z:G.bases[t].z,home:true}});
  // teams: player's team 0 is blue, the bots alternate
  G.cars.forEach((c,i)=>{c.team=i%2;c.hs=0;c.caps=0;if(!c.player){c.col=TEAMC[c.team];c.v.paint.color.setHex(c.col)}
    const r=new THREE.Mesh(new THREE.RingGeometry(Math.max(c.hw,c.hl)+.2,Math.max(c.hw,c.hl)+.42,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:TEAMC[c.team],transparent:true,opacity:.75}));r.position.y=.05;c.g.add(r);
    const b=G.bases[c.team],[sx,sz]=unit(-b.x,-b.z),k=(i/2|0);const offset=k%2?1.8:-1.8;place(c,b.x+sx*(2+k*1.6)+(MP.map==='ztown'?sz*offset:offset),b.z+sz*(2+k*1.6)-(MP.map==='ztown'?sx*offset:0),Math.atan2(sx,sz))});
  if(MP.map==='parking')startGrid(MP,G.cars);
  const drop=(f,x,z)=>{f.carrier=null;f.home=false;f.x=x;f.z=z;f.dropT=G.T;if(mapEdge(MP.map,1,x,z,1)<1||(MP.map==='ztown'&&(zIn(x,z,.8)||driveRoom(MP,x,z,null,true)<.8)))home(f)};
  const home=f=>{f.carrier=null;f.home=true;f.x=G.bases[f.t].x;f.z=G.bases[f.t].z};
  G.xfall=c=>{for(const f of G.flags)if(f.carrier===c){home(f);feed(`Прапор ${f.t?'червоних':'синіх'} повернувся на базу`)}};
  G.xhit=(A,B,atk,vic,imp)=>{if(imp<7||atk.team===vic.team)return;for(const f of G.flags)if(f.carrier===vic){drop(f,vic.x,vic.z);feed(`${atk.name} вибив прапор у ${vic.name}`);if(vic.player)flash('Прапор вибили!',.8,true);SFX.tick()}};
  G.xspawn=c=>{const b=G.bases[c.team];return [b.x+rnd(-2,2),b.z+rnd(-2,2)]};
  G.osf=c=>others(c).filter(o=>o.team!==c.team);
  G.xstep=(dt,live)=>{const T=performance.now()/1000;
    for(const f of G.flags){if(f.carrier){const c=f.carrier;f.g.position.set(c.x,c.y+c.v.top*.5+.2,c.z)}else f.g.position.set(f.x,0,f.z);f.cloth.rotation.y=Math.sin(T*3+f.t)*.4}
    if(!live)return;G.time-=dt;
    for(const f of G.flags){if(f.carrier)continue;if(!f.home&&G.T-f.dropT>12){home(f);continue}
      for(const c of G.cars){if(!c.alive||c.falling||c.air||(MP.map==='ztown'&&c.y>.8))continue;if(Math.hypot(c.x-f.x,c.z-f.z)>1.9)continue;
        if(c.team===f.t){if(!f.home){home(f);feed(`${c.name} повернув свій прапор`);if(c.player)SFX.coin()}}
        else if(!G.flags.some(o=>o.carrier===c)){f.carrier=c;f.home=false;feed(`${c.name} схопив прапор!`);if(c.player){flash('Вези прапор на базу!',.9);SFX.coin();buzz(20)}else if(f.t===0)flash('Наш прапор вкрали!',.8,true)}
        break}}
    for(const f of G.flags){const c=f.carrier;if(!c)continue;const b=G.bases[c.team],own=G.flags[c.team];
      if(own.home&&(MP.map!=='ztown'||(!c.air&&c.y<.8))&&Math.hypot(c.x-b.x,c.z-b.z)<2.8){G.fs[c.team]++;c.caps++;c.hs=c.caps;memeAction(c,'flagcap',.85);home(f);feed(`${c.name} приніс прапор!`);flash(c.team===0?`Очко синім! ${G.fs[0]}:${G.fs[1]}`:`Очко червоним ${G.fs[0]}:${G.fs[1]}`,1.1,c.team!==0);
        if(c.team===0){SFX.goal();confetti(b.x,b.z,TEAMC[0])}}}
    if(G.fs[0]>=G.goal||G.fs[1]>=G.goal||G.time<=0){G.time=Math.max(0,G.time);const [a,b]=G.fs,res=a>b?1:a<b?-1:0,p=G.player;
      xEnd(res>0,res>0?'Перемога синіх!':res<0?'Перемога червоних':'Нічия',`Рахунок ${a} : ${b}`,[[res>0?'Перемога':res===0?'Нічия':'Участь',res>0?60:res===0?25:10],[`Твої прапори: ${p.caps}`,p.caps*20],[`Скинуто суперників: ${p.kos}`,p.kos*5]])}};
  G.xai=(c,os,ai,ch)=>{const my=G.flags.find(f=>f.carrier===c),own=G.flags[c.team],en=G.flags[1-c.team],b=G.bases[c.team],idx=G.cars.indexOf(c);
    const go=(x,z,dash)=>{c.goalZ=z;const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)||1;if(MP.map==='bridge'&&Math.sign(z)!==Math.sign(c.z))return null;
      return [dx/d,dz/d,dash&&d>6&&Math.abs(wrap(Math.atan2(dx,dz)-c.a))<.2&&c.dashCd<=0]};
    const ram=o=>{const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz)||1;ai.target=o;c.goalZ=o.z;if(MP.map==='bridge'&&Math.sign(o.z)!==Math.sign(c.z))return null;return [dx/d,dz/d,d<6&&Math.abs(wrap(Math.atan2(dx,dz)-c.a))<.3&&c.dashCd<=0]};
    if(my)return go(b.x,b.z,true);
    if(own.carrier)return ram(own.carrier);
    if(!own.home&&(Math.floor(idx/2)%3===2))return go(own.x,own.z,true);
    const defender=Math.floor(idx/2)%3===1;
    if(defender){const th=os.filter(o=>Math.hypot(o.x-b.x,o.z-b.z)<9).sort((p,q)=>Math.hypot(p.x-c.x,p.z-c.z)-Math.hypot(q.x-c.x,q.z-c.z))[0];if(th)return ram(th);
      const dx=b.x-c.x,dz=b.z-c.z;if(Math.hypot(dx,dz)>4)return go(b.x,b.z,false);return [Math.sin(G.T+idx)*.3,Math.cos(G.T+idx)*.3,false]}
    if(en.carrier&&en.carrier.team===c.team){const e=os.sort((p,q)=>Math.hypot(p.x-en.carrier.x,p.z-en.carrier.z)-Math.hypot(q.x-en.carrier.x,q.z-en.carrier.z))[0];if(e)return ram(e)}
    return go(en.x,en.z,true)};
  G.xhud=()=>`🚩 <b style="color:#8fb0ff">${G.fs[0]}</b> : <b style="color:#ff8a9c">${G.fs[1]}</b> · до ${G.goal}${G.flags.some(f=>f.carrier===G.player)?' · <b>вези на базу!</b>':''}`}

// ---------- zombies ----------
const ZCOL=0x7ad84a;
function zomInit(){G.time=60;const bots=G.cars.filter(c=>!c.player);const z0=pick(bots);
  for(const c of G.cars){c.hs=0;c.zombie=false;c.inf=0;c.b0=c.boost}
  const infect=(c,by)=>{if(c.zombie)return;c.zombie=true;if(by&&G.player)memeAction(c,'infection',.8);c.zt=G.T+(by?2:3.5);c.col=ZCOL;c.v.paint.color.setHex(ZCOL);c.boost=c.b0*(by?.92:1.08);
    const gl=new THREE.Sprite(glowMat(0x7aff4a));gl.scale.set(c.hw*4,c.hw*4,1);gl.position.y=.4;c.g.add(gl);c.zgl=gl;
    for(let i=0;i<14;i++)spawn(pGeo.cube,pMat.spark,c.x,1,c.z,rnd(-4,4),rnd(3,7),rnd(-4,4),.5);
    if(by){by.inf++;by.zt=G.T+4;feed(`${by.name} заразив ${c.name}`)}
    if(c.player){flash('Тебе заразили! Тепер лови інших',1.3,true);buzz(60)}else if(by&&by.player){SFX.coin();buzz(20)}};
  infect(z0,null);feed(`${z0.name} — перший зомбі!`);
  G.xhit=(A,B,atk,vic,imp)=>{if(imp<4||A.zombie===B.zombie)return;const z=A.zombie?A:B,h=A.zombie?B:A;if(h.shieldT>0||G.T<z.zt||atk!==z)return;infect(h,z)};
  G.osf=c=>c.zombie?others(c).filter(o=>!o.zombie):[];
  G.xstep=(dt,live)=>{if(!live)return;G.time-=dt;const nz=G.cars.filter(c=>c.zombie).length;for(const c of G.cars)if(!c.zombie){c.hs+=dt;c.boost=c.b0*(1+.07*nz)}
    const hum=G.cars.filter(c=>!c.zombie),p=G.player;
    if(!hum.length||G.time<=0){G.time=Math.max(0,G.time);const humWin=hum.length>0,won=humWin?!p.zombie:p.zombie;
      xEnd(won,humWin?(p.zombie?'Люди вистояли':'Ти вижив!'):(p.zombie?'Зомбі перемогли!':'Всіх заразили'),humWin?`Вижило ${hum.length} з ${G.cars.length}`:'Не лишилось жодної людини',
        [[won?'Перемога':'Участь',won?60:10],[`Протримався людиною: ${p.hs|0} с`,(p.hs|0)],[`Заразив: ${p.inf}`,p.inf*15]])}};
  G.xai=(c,os,ai,ch,weak)=>{if(c.zombie){if(G.T<c.zt)return [0,0,false];const h=os.slice().sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];if(!h)return null;
      const px=h.x+h.vx*.3,pz=h.z+h.vz*.3,dx=px-c.x,dz=pz-c.z,d=Math.hypot(dx,dz)||1;c.goalZ=h.z;ai.target=h;if(MP.map==='bridge'&&Math.sign(h.z)!==Math.sign(c.z))return null;
      return [dx/d,dz/d,d<7&&Math.abs(wrap(Math.atan2(dx,dz)-c.a))<.3&&c.dashCd<=0&&Math.random()<.6]}
    let fx=0,fz=0,close=1e9;for(const z of G.cars){if(!z.zombie||!z.alive||z.falling)continue;const dx=c.x-z.x,dz=c.z-z.z,d=Math.hypot(dx,dz)||1;close=Math.min(close,d);if(d<14&&G.T>=z.zt-1){fx+=dx/d*(14-d);fz+=dz/d*(14-d)}}
    c.goalZ=null;if(close>14)return [-c.x*.05+Math.sin(G.T*.7+c.team)*.5,-c.z*.05+Math.cos(G.T*.7+c.team)*.5,false];
    const [gx,gz]=edgeGrad(c.x,c.z),e=mapEdge(MP.map,MP.k,c.x,c.z);const w=e<5?(5-e)*.9:0;fx+=gx*w*3;fz+=gz*w*3;const l=Math.hypot(fx,fz)||1;
    return [fx/l,fz/l,close<4.5&&c.dashCd<=0&&Math.random()<.5]};
  G.xhud=()=>{const hum=G.cars.filter(c=>!c.zombie).length;return `🙂 <b>${hum}</b> · 🧟 <b>${G.cars.length-hum}</b>${G.player.zombie?' · <b style="color:#9aff6a">лови!</b>':' · тікай!'}`}}
function hillVisual(t){const on=!!(G&&G.hill&&G.zone);zoneGroup.visible=on;if(!on)return;const Z=G.zone,u=zoneGroup.userData;
  zoneGroup.position.set(Z.x,0,Z.z);zoneGroup.scale.set(Z.r,1,Z.r);const col=Z.owner?(Z.owner.player?0xffd23f:0xff3b5c):Z.cont?0xff8a3d:0xffffff;
  for(const m of [u.disc,u.ring,u.wall])m.material.color.setHex(col);u.disc.material.opacity=.18+.1*Math.sin(t*4);
  u.crown.scale.set(1/Z.r,1,1/Z.r);u.crown.rotation.y=t*1.5;u.crown.position.y=3+Math.sin(t*3)*.2;u.ring.material.opacity=Z.t<3?(Math.sin(t*16)>0?1:.2):.9}
function step(dt){
  if(!G)return;const live=G.state==='play',m=G.mode;
  if(live)G.T+=dt;if(G.tut&&G.tut.step<2)G.T=0;
  if(G.state==='count'){G.cd-=dt;if(G.cd<1.6&&!G.taunt){G.taunt=1;const bots=G.cars.filter(c=>!c.player);if(bots.length&&Math.random()<.5){G.sayG=-9;say(pick(bots),pick(SAY.start))}}if(G.cd<=0){G.state='play';flash('Вперед!',.7);const g=G;setTimeout(()=>{if(G===g&&G.mode==='derby')comm(pick(COMM.start),false,true)},1100)}}
  if(G.hill&&live)hillStep(dt);if(G.stars)starsStep(dt,live);if(G.xstep)G.xstep(dt,live);
  if(arenaZoneActive109()){if(live)toyZoneTick108(dt)}
  else if(!G.zoneRules109&&m==='derby'&&live&&!G.resp&&G.map!=='ztown'&&G.map!=='parking'){const toys=G.map==='toys',rmin=toys?R0*TOY_MIN:G.T>75?2.6:RMIN;if(G.T>15&&G.R>rmin){G.R=Math.max(rmin,G.R-(toys?TOY_RATE:.3)*dt);if(!G.shrinkMsg){G.shrinkMsg=true;if(MAPS[G.map].shrink)flash(toys?'Стіл звужується! Стережись краю':MAPS[G.map].shrink,1.6,true)}}}
  if(MP)mapUpdate(dt,G.R/R0);
  if(m==='bomb'){const alive=G.cars.filter(c=>c.alive&&!c.falling).length,tgt=clamp(6+1.7*alive,9,RB);if(G.Rw>tgt)G.Rw=Math.max(tgt,G.Rw-.8*dt);
    if(live){if(!G.holder){G.nextBomb-=dt;if(G.nextBomb<=0)giveBomb()}
      else{G.bombT-=dt;if(G.bombT<3&&(G.tick-=dt)<=0){G.tick=G.bombT<1.2?.15:.4;if(G.holder.player||Math.hypot(G.holder.x-G.player.x,G.holder.z-G.player.z)<10)SFX.tick()}
        if(G.bombT<=0)boom()}}}
  if(m==='soccer'){if(live){G.time-=dt;if((G.roleT-=dt)<=0){G.roleT=.3;soccerRoles()}if(G.time<=0){G.time=0;finish()}}
    if(G.state==='goal'){G.goalT-=dt;if(G.goalT<=0)kickoff()}}
  if(G.ghost)ghostStep(dt,live);if(MP&&MP.proj)projStep(dt);if(G.xm)xmasStep(dt,live);if(G.birds)birdsStep(dt,live);if(MP&&MP.gums)gumStep(dt);if(G.hens)hensStep(dt,live);if(G.evq||G.ev)evStep(dt,live);
  for(const c of G.cars){
    c.dashCd-=dt;c.dashT-=dt;c.hitT-=dt;c.passCd-=dt;c.tpCd-=dt;c.boostT-=dt;c.burnT-=dt;c.abCd-=dt;c.shieldT=(c.shieldT||0)-dt;c.giantT=(c.giantT||0)-dt;if(c.giant&&c.giantT<=0&&!G.allGiant)setGiant(c,false);if(c.sprN>0){c.sprT-=dt;if(c.sprT<=0)c.sprN=0}if(c.banN>0){c.banT-=dt;if(c.banT<=0)c.banN=0}if(c.itemT>0){c.itemT-=dt;if(c.itemT<=0){c.cakeN=0;c.rkN=0;c.gumN=0}}if(c.cakeT>0){c.cakeT-=dt;if(c.player&&c.cakeT<=0)$('cream').classList.remove('on')}if(c.gumT>0){c.gumT-=dt;if(c.gumT<=0&&c.gumG){c.gumG.str.visible=false;c.gumG=null}}if(c.mirT>0){c.mirT-=dt;if(c.player&&c.mirT<=0)document.body.classList.remove('mir')}if(c.player&&c.mirT>0&&!document.body.classList.contains('mir'))document.body.classList.add('mir');if(c.spinT>0)c.spinT-=dt;
    if(c.oilT>0){c.oilT-=dt;c.oilD-=dt;if(c.oilD<=0&&!c.air&&MP.oilAt){c.oilD=.28;const fx=Math.sin(c.a),fz=Math.cos(c.a);MP.oilAt(c.x-fx*(c.hl+.5),c.z-fz*(c.hl+.5),rnd(.8,1.15));const q=MP.oil[MP.oil.length-1];q.by=c;q.exp=G.T+10}};
    if(c.magT>0)magnetStep(c,dt);if(c.magRing){c.magRing.material.opacity=c.magT>0?.7:0;const q=(c.magT%.35)/.35;c.magRing.scale.setScalar(1+q*10)}
    if(!c.alive){if(G.resp&&live){c.resT=(c.resT==null?2.2:c.resT)-dt;if(c.resT<=0)respawn(c)}continue}
    if(c.falling){c.vy-=32*dt;c.y+=c.vy*dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.tumX+=dt*3;c.tumZ+=dt*2;
      if(c.boom){c.fallScale=Math.max(0,c.fallScale-dt*.9);if(!c.wreck&&Math.random()<dt*20)puff(c.x,c.y+.5,c.z,.8,true);if(c.fallScale<=0){c.alive=false;if(!c.wreck)c.g.visible=false}}
      else if(c.y<-28){c.alive=false;c.g.visible=false}continue}
    if(live){if(c.player&&!G.auto){const kx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),kz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);drive(c,inp.x+kx,inp.z+kz,inp.dash,dt);if(inp.abil)useAbility(c)}
      else if(G.tut&&G.tut.step<2)coast(c,dt);
      else{if(m==='derby')thinkDerby(c,dt);else if(m==='soccer')thinkSoccer(c,dt);else thinkBomb(c,dt);botAbility(c,dt)}}
    else coast(c,dt);
    if(MP?.ramps?.length){const q=c.rampPrev77||(c.rampPrev77={});q.x=c.x;q.z=c.z;q.a=c.a}
    c.w=clamp(c.w,-14,14);c.x+=c.vx*dt;c.z+=c.vz*dt;c.a=wrap(c.a+c.w*dt);
  }
  inp.dash=false;inp.abil=false;
  const cs=G.cars;if(MP)mapStep(dt);
  for(let i=0;i<cs.length;i++){const a=cs[i];if(!a.alive||a.falling)continue;
    for(let j=i+1;j<cs.length;j++){const b=cs[j];if(b.alive&&!b.falling&&Math.abs(a.y-b.y)<.7)carCar(a,b)}}
  // Props and car-car impulses can push a vehicle across the wall after
  // rampStep. Resolve the same solid shell once more without integrating Y.
  if(MP?.ramps?.length)for(const c of cs)if(c.alive&&!c.falling){rampShell77(c,0,c.rampSafe77);if(MP.toyBridge80)toyBridgeStep80(c,0,c.rampSafe77,true)}
  if(m==='soccer'){const b=G.ball;for(const c of cs)ballCar(c,b);ballStep(b,dt);for(const c of cs)fieldWalls(c);
    if(G.state==='play'&&Math.abs(b.z)>F.L+b.r){const team=b.z<0?0:1;G.score[team]++;sbDraw(G.score[0],G.score[1]);
      const sc=b.last&&b.last.team===team?b.last:null;if(sc)sc.goals++;
      memeSoccerGoal(team,sc);
      feed(sc?`${sc.name} забиває!`:`Гол команди ${team?'червоних':'синіх'}`);
      flash(team===0?'ГОЛ!':'Гол суперника',1.8,team!==0);SFX.goal();confetti(b.x,b.z,team?0xff3b5c:0x4d7cff);G.state='goal';G.goalT=2.4;if(team===0)buzz(60)}}
  if(m==='bomb')for(const c of cs)if(c.alive&&!c.falling)ringWall(c,G.Rw);
  if(m==='derby')for(const c of cs)if(c.alive&&!c.falling&&!c.air&&c.y<.05&&mapEdge(G.map,G.R/R0,c.x,c.z)<-.15){c.falling=true;c.vy=2;eliminate(c)}
  if(arenaZoneActive109()&&live)toyZoneDamage108(dt);
  if(m!=='soccer'&&G.state==='play'&&!G.resp){const left=cs.filter(c=>c.alive&&!c.falling);
    if(left.length<=1&&G.player.alive&&!G.player.falling){G.state='won';const g=G;setTimeout(()=>{if(G===g)finish(true)},slowMo>0?1900:800)}
    else if(G.auto&&left.length<=1){G.state='won';finish(false)}
    else if(G.ghost&&left.length<=1){G.state='won';const g=G;if(left[0])emote(left[0],'😎');setTimeout(()=>{if(G===g)finish(false)},1400)}}
}

