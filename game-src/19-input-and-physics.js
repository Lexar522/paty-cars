// ================= INPUT =================
const inp={x:0,z:0,dash:false,abil:false,buffer:0};let joyId=null,jx=0,jy=0,JR=60;const keys={};
const CTLS=[.82,1,1.2];function applyCtl(){const k=CTLS[save.ctl]||1;JR=60*k;document.body.style.setProperty('--cs',k);document.body.classList.toggle('joyFix',!!save.joyFix)}
// Buffer only the final fraction of a cooldown, measured in simulation time.
function requestDash(){
  if(!G||G.state!=='play'||inputBlocked)return;
  const cd=G.ghost?G.ghost.cd:G.player.dashCd;
  if(cd>0&&cd<=.3)inp.buffer=.33;
  else if(!(cd>0)){inp.dash=true;inp.buffer=0}
}
function checkDash(dt){
  if(!(inp.buffer>0))return;
  const p=G.player;
  if(G.state!=='play'||inputBlocked||(!G.ghost&&(!p.alive||p.falling))){inp.buffer=0;return}
  inp.buffer-=dt;
  if((G.ghost?G.ghost.cd:p.dashCd)<=0){inp.dash=true;inp.buffer=0}
}
let inputBlocked=false;
addEventListener('keydown',e=>{
  if(!G||e.target?.closest?.('input,textarea,[contenteditable]'))return;
  if(e.code==='Escape'){if(!e.repeat&&!inputBlocked)pause();return}
  if(inputBlocked||!['play','count','goal'].includes(G.state))return;
  keys[e.code]=true;
  if(e.code==='Space'){if(!e.repeat)requestDash();e.preventDefault()}
  if((e.code==='KeyE'||e.code==='ShiftLeft')&&G.state==='play')inp.abil=true
});
addEventListener('keyup',e=>{keys[e.code]=false});
const joy=$('joy'),knob=$('knob');
addEventListener('pointerdown',e=>{ac(!!save.music);
  if(!G||inputBlocked||!['play','count','goal'].includes(G.state)||$('hud').classList.contains('hide'))return;
  if(e.target.closest('button,.modal,input')||joyId!==null||e.button>0)return;
  if(e.clientX>innerWidth*.62)return;
  joyId=e.pointerId;
  try{e.target.setPointerCapture?.(joyId)}catch{}
  if(save.joyFix){const r=$('joyG').getBoundingClientRect();jx=r.left+r.width/2;jy=r.top+r.height/2}else{const pad=JR+7;jx=clamp(e.clientX,pad,innerWidth-pad);jy=clamp(e.clientY,pad,innerHeight-pad)}
  joy.style.left=jx+'px';joy.style.top=jy+'px';joy.style.display='block';knob.style.transform='';document.body.classList.add('joyOn');
  if(save.joyFix)moveJoystick(e);
  if(!save.hintSeen){save.hintSeen=1;persist()}$('hint').classList.add('hide')});
// Only the first balance pass: standard offline Derby on the Parking deck.
function parkingDerbyFeel(){return G?.mk==='derby'&&G.map==='parking'&&!G.online&&!G.tut&&!G.auto}
function parkingStick(r){const u=clamp((r-.11)/.81,0,1);return u*(.53+.47*u)}
function moveJoystick(e){if(e.pointerId!==joyId)return;
  let dx=e.clientX-jx,dy=e.clientY-jy;let d=Math.hypot(dx,dy);
  if(d>JR*1.25&&!save.joyFix){const k=d-JR*1.25;jx+=dx/d*k;jy+=dy/d*k;joy.style.left=jx+'px';joy.style.top=jy+'px';dx=e.clientX-jx;dy=e.clientY-jy;d=JR*1.25}
  const kd=d>JR?JR/d:1;const cs=JR/60;knob.style.transform=`translate(${dx*kd/cs}px,${dy*kd/cs}px)`;
  const m=parkingDerbyFeel()?parkingStick(d/JR):d<JR*.1?0:Math.min(1,(d-JR*.1)/(JR*.7));inp.x=d?dx/d*m:0;inp.z=d?dy/d*m:0}
addEventListener('pointermove',moveJoystick);
function releaseJoy(){
  joyId=null;inp.x=inp.z=0;joy.style.display='none';knob.style.transform='';document.body.classList.remove('joyOn')
}
function resetControls(){
  releaseJoy();inp.dash=inp.abil=false;inp.buffer=0;inputBlocked=false;
  for(const key in keys)keys[key]=false
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])addEventListener(type,e=>{if(e.pointerId===joyId)releaseJoy()});
addEventListener('blur',()=>{const blocked=inputBlocked;resetControls();inputBlocked=blocked});
addEventListener('orientationchange',releaseJoy);
$('dash').addEventListener('pointerdown',e=>{e.preventDefault();requestDash()});
$('abil').addEventListener('pointerdown',e=>{e.preventDefault();if(!inputBlocked&&G?.state==='play'&&!G.ghost)inp.abil=true});

// ================= PHYSICS =================
const E_CAR=.7,RAM=7;
const rxn=(rx,rz,nx,nz)=>rz*nx-rx*nz;     // point velocity = v + w*(rz,-rx)
function impulse(C,j,nx,nz,rx,rz){C.vx+=j*nx/C.m;C.vz+=j*nz/C.m;C.w+=j*rxn(rx,rz,nx,nz)/C.I}

// Only assist a player's intentional turn after a slow, sustained contact.
function parkingBumperContact(c,nx,nz,localZ){
  const n=nx*Math.sin(c.a)+nz*Math.cos(c.a);
  if(n>.32&&localZ>c.hl*.43)c.parkNoseAt=G.T;
  if(n<-.32&&localZ<-c.hl*.43)c.parkRearAt=G.T
}
function parkingRearRoom(c,fx,fz){
  // Test the rear bumper and both corners; never back automatically over a lip
  // or into another car, even if the nose is touching a solid object.
  const w=c.hw*.91;
  for(const end of [.13,.88]){
    const x=c.x-fx*(c.hl+end),z=c.z-fz*(c.hl+end);
    for(const side of [-w,0,w]){
      const px=x+fz*side,pz=z-fx*side;
      if(parkEdge(px,pz)<.25||botRoadRoom(c,px,pz)<.15)return false;
      for(const o of G.cars){
        if(o===c||!o.alive||o.falling||o.air)continue;
        const dx=px-o.x,dz=pz-o.z,s=Math.sin(o.a),co=Math.cos(o.a);
        if(Math.abs(dx*co-dz*s)<o.hw+.32&&Math.abs(dx*s+dz*co)<o.hl+.32)return false
      }
    }
  }
  return true
}
function parkingNoseReverse(c,da,mag,dash,dt,fx,fz){
  const t=G.T,daAbs=Math.abs(da),rearTouch=(c.parkRearAt??-10)>t-.16;
  if(dash||c.dashT>0||c.gumT>0||c.spinT>0||c.air||c.y>.16||c.onRamp||mag<.24||daAbs<1.53||daAbs>=2.67||rearTouch){
    c.parkTurnHold=0;c.parkBackUntil=0;return false
  }
  if(c.parkBackUntil>t){
    const x=c.x-fx*(c.hl+.37),z=c.z-fz*(c.hl+.37),w=c.hw*.91;
    if(parkEdge(x+fz*w,z-fx*w)>.15&&parkEdge(x-fz*w,z+fx*w)>.15)return true;
    c.parkBackUntil=0;return false
  }
  const pressing=(c.parkNoseAt??-10)>t-.12&&daAbs>.56&&Math.hypot(c.vx,c.vz)<1.2;
  c.parkTurnHold=pressing?(c.parkTurnHold||0)+dt:0;
  if(c.parkTurnHold<.15||t<(c.parkBackReady||0))return false;
  if(!parkingRearRoom(c,fx,fz)){c.parkBackReady=t+.095;return false}
  c.parkTurnHold=0;c.parkBackUntil=t+.28;c.parkBackReady=t+.64;
  return true
}

function drive(c,ix,iz,dash,dt){
  c.throttle=0;
  const human=(c.player&&!G.auto)||!!c.net;
  if(c.air){if(human){c.revGear92=false;c.revPhase92=0;c.revHold92=0;c.revT=0}if(c.parkBackUntil){c.parkBackUntil=c.parkTurnHold=0}c.w*=Math.exp(-2.8*dt);return}
  if(c.mirT>0)ix=-ix;
  if(c.cakeT>0&&!c.player){const a=G.T*2.3+c.x;ix=Math.sin(a);iz=Math.cos(a*1.3)}
  if(c.gumT>0){const k=Math.exp(-7*dt);c.vx*=k;c.vz*=k;c.w*=k;if(c.gumG){const dx=c.gumG.x-c.x,dz=c.gumG.z-c.z;c.vx+=dx*6*dt;c.vz+=dz*6*dt}ix*=.15;iz*=.15;dash=false}
  if(c.spinT>0){c.w+=(c.spinD*12-c.w)*Math.min(1,10*dt);const k=Math.exp(-1.6*dt);c.vx*=k;c.vz*=k;c.slip=6;return}
  if(c.dashCd<=0&&(c.cakeN>0||c.rkN>0||c.gumN>0)){let use=dash;if(!c.player&&!use){const t=c.ai&&c.ai.target;if(t&&t.alive&&!t.falling){const dx=t.x-c.x,dz=t.z-c.z,d=Math.hypot(dx,dz),off=Math.abs(wrap(Math.atan2(dx,dz)-c.a));
      use=off<.35&&(c.rkN>0?d>5&&d<12:d<12)&&Math.random()<dt*3}else if(c.gumN>0&&Math.random()<dt*.3)use=true}
    if(use){if(c.cakeN>0)throwItem(c,'cake');else if(c.rkN>0)rocketGo(c);else throwItem(c,'gum');c.dashCd=.5;return}}
  if(c.banN>0&&dash&&c.dashCd<=0)dropPeel(c);else if(c.banN>0&&!c.player&&Math.random()<dt*.5)dropPeel(c);
  const s=c.spec,mag=Math.min(1,Math.hypot(ix,iz));
  if(dash&&c.dashCd<=0&&human){
    let a=c.a;
    if(mag>.3){const desired=Math.atan2(ix,iz),d=wrap(desired-a);
      a+=clamp(d,-.60,.60);
      // A deliberately backward dash is aligned with the command, not the
      // previous nose direction. It never gives thrust against the stick.
      if(Math.abs(wrap(desired-a))>Math.PI*.5)a=desired;
    }
    let best=null,bd=9;for(const o of G.cars)if(o!==c&&o.alive&&!o.falling&&(G.mode!=='soccer'||o.team!==c.team)){const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d<bd&&Math.abs(wrap(Math.atan2(dx,dz)-a))<.42&&(mag<=.3||Math.abs(wrap(Math.atan2(dx,dz)-Math.atan2(ix,iz)))<Math.PI*.5)){bd=d;best=o}}
    if(best)a=Math.atan2(best.x-c.x,best.z-c.z);if(a!==c.a)c.a=wrap(a);c.revGear92=false;c.revPhase92=0;c.revHold92=0;c.revT=0
  }
  const fx=Math.sin(c.a),fz=Math.cos(c.a);
  const feel=c.player&&parkingDerbyFeel(),dead=feel?.018:.12;
  const agility=feel?clamp((2.08-c.m)/1.08,0,1):0;
  let steerError=0,wt=0,parkingBack=false;const fwd0=c.vx*fx+c.vz*fz;
  if(mag>dead){const da=wrap(Math.atan2(ix,iz)-c.a),pw=s.acc*c.boost*(c.bombBoost||1)*(c.boostT>0?1.5:1)*mag;
    // reverse gear: stick pulled behind at low speed backs the car off (walls, corners), then it turns around as usual
    steerError=Math.abs(da);
    parkingBack=feel&&parkingNoseReverse(c,da,mag,dash,dt,fx,fz);
    if(human){
      c.revT=0;
      if(dash||Math.abs(da)<2.35){c.revPhase92=0;c.revHold92=0}
      if(!c.revPhase92&&Math.abs(da)>2.65&&fwd0<1.2&&!dash){c.revPhase92=1;c.revHold92=0}
      if(c.revPhase92===1){c.revHold92+=dt;if(c.revHold92>=.72||fwd0>2.2)c.revPhase92=2}
      c.revGear92=c.revPhase92===1;
    }else{
      if(c.revT==null)c.revT=0;
      if(Math.abs(da)>2.6&&fwd0<1.2&&c.revT<.9&&!dash)c.revT+=dt;else if(Math.abs(da)<2||c.revT>=.9)c.revT=Math.abs(da)<2?0:c.revT+dt;
    }
    if(parkingBack){
      c.revT=0;c.revGear92=false;c.revPhase92=0;c.revHold92=0;
      wt=clamp(da*5.4,-s.turn*.68,s.turn*.68);
      const push=clamp((fwd0+3.45)*5.5,0,Math.min(16.5,s.acc*.64));
      c.vx-=fx*push*dt;c.vz-=fz*push*dt;
    }else if(human?c.revGear92:(c.revT>0&&c.revT<.9)){const db=wrap(da-Math.PI);wt=clamp(db*7,-s.turn*.75,s.turn*.75);if(fwd0>-9){c.vx-=fx*pw*.65*dt;c.vz-=fz*pw*.65*dt}}
    else{const big=Math.abs(da)>1.1,tk=(.82+.18*Math.min(1,Math.abs(fwd0)/7))*(big?1.3:1); // sharp turns: tighter, handbrake-like
      const precision=feel?(.5+.5*clamp((mag-.05)/.55,0,1)):1;
      wt=clamp(da*(feel?8.3+agility*1.6:10),-s.turn*tk*precision,s.turn*tk*precision);
      c.throttle=mag*Math.max(0,Math.cos(da));
      // A sharp change of direction lifts the accelerator and brakes the
      // forward component. Small corrections, reverse and active boost stay intact.
      const turnBrake=feel&&!dash&&c.dashT<=0&&c.hitT<=0&&!(c.gumT>0)
        ?clamp((steerError-.96)/1.1,0,1)*clamp((fwd0-4.5)/7.5,0,1)*mag:0;
      const alignment=Math.cos(da),forwardScale=human?clamp((alignment+.06)/.43,0,1):1;
      const acc=pw*(.35+.65*Math.max(0,alignment))*forwardScale*(1-.55*turnBrake)-fwd0*3.1*turnBrake;
      c.vx+=fx*acc*dt;c.vz+=fz*acc*dt}}
  else{c.revT=0;if(human){c.revGear92=false;c.revPhase92=0;c.revHold92=0}if(feel){c.parkTurnHold=0;c.parkBackUntil=0}}
  const control=parkingBack?1:feel?clamp(1-c.hitT/.30,0,1):0;
  const yaw=mag>dead?12+agility*5:11+agility*5;
  const wallTurn93=!feel&&human&&mag>.24&&steerError>.95&&!dash&&!(c.dashT>0)&&!(c.gumT>0)&&!c.onRamp&&!c.roof&&!c.toyBridge80&&Math.hypot(c.vx,c.vz)<1.3&&
    (c.parkNoseAt??-10)>G.T-.12&&c.hitT<=.35;
  c.w+=(wt-c.w)*(feel?1-Math.exp(-(1.5+(yaw-1.5)*control)*dt):Math.min(1,(wallTurn93?8:c.hitT>0?1.5:mag>.12?12:7)*dt));
  if(dash&&c.sprN>0&&!c.air&&c.dashCd<=0){c.sprN--;c.air=true;c.vy=11.5;c.y=c.roof?c.y+.05:.05;c.vx+=fx*6;c.vz+=fz*6;c.dashCd=.6;puff(c.x,.3,c.z,1.2);if(c.player){SFX.dash();buzz(20)}return}
  if(dash&&c.dashCd<=0){c.vx+=fx*s.dash;if(c.player)buzz(15);c.vz+=fz*s.dash;c.dashCd=s.cd;c.dashT=.35;if(c.player)memeDashStart(c);
    if(c.player){shake=.15;SFX.dash()}
    for(let i=0;i<5;i++)spawn(pGeo.cube,pMat.fire,c.x-fx*c.hl,.5,c.z-fz*c.hl,-fx*8+rnd(-2,2),rnd(1,3),-fz*8+rnd(-2,2),.3);if(c.cos&&c.cos.exh)exhFx(c,c.cos.exh)}
  // tyre grip: lateral slide dies out, unless we just got hit
  const f=c.vx*fx+c.vz*fz,sx=c.vx-fx*f,sz=c.vz-fz*f;
  const roadGrip=s.grip*(c.ride?c.ride.grip:1)*(c.oil?.28:1)*(G.wx==='rain'?.78:1);
  // Catch a shallow slide when the stick comes back; sharp turns keep their drift.
  const catchGrip=mag<=dead?1:1-clamp((steerError-.26)/.95,0,1);
  const k=Math.exp(-(feel?.7+(roadGrip*(1+catchGrip*(.19+agility*.15))-.7)*control:c.hitT>0?.7:roadGrip)*dt);
  c.slip=Math.hypot(sx,sz);c.vx=fx*f+sx*k;c.vz=fz*f+sz*k;
  const dr=Math.exp(-s.drag*dt);c.vx*=dr;c.vz*=dr;
  if(human&&mag>dead&&!parkingBack&&!dash&&!(c.dashT>0)&&!(c.hitT>.18)&&!(c.gumT>0)&&!c.oil){
    const len=Math.hypot(ix,iz),ux=ix/len,uz=iz/len;
    const against=-(c.vx*ux+c.vz*uz);
    if(against>0){const brake=Math.min(against,s.acc*.95*mag*dt);c.vx+=ux*brake;c.vz+=uz*brake}
  }
}
function coast(c,dt){c.throttle=0;const k=Math.exp(-3*dt);c.vx*=k;c.vz*=k;c.w*=k}

function corners(C){const ca=Math.cos(C.a),sa=Math.sin(C.a),o=[];
  for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const lx=i*C.hw,lz=j*C.hl;o.push([C.x+lx*ca+lz*sa,C.z-lx*sa+lz*ca])}return o}

function parkingImpact(imp,rammed,nx,nz){
  const level=clamp((imp+(rammed?2:0)-5)/17,0,1),t=G.T,prev=G.parkingHit;
  if(prev&&t-prev.at<.10&&level<=prev.level+.10)return;
  const heavy=level>.46;
  if(heavy){
    noise(.11,.18+level*.13,2300);
    tone(153,.18,'triangle',.13+level*.09,53);
    tone(810,.063,'triangle',.046,310);
  }else noise(.055,.105+level*.14,1540);
  G.parkingHit={at:t,level,x:nx,z:nz,life:heavy?.18:.10};
  if(level>.18)buzz(heavy?32:12)
}

// Budget only secondary car-to-car particles during dense live fights.
// Keep player contacts, nearby collisions, severe distant cues, and the replay
// path intact. The density check exits immediately on the fourth local car.
function collisionFxReduced(g,A,B,x,z){
  if(!g||g.state!=='play'||g.auto||g.race||(typeof slowMo!=='undefined'&&slowMo>0)||!g.player?.alive||g.player.falling||
     (typeof RP!=='undefined'&&RP.play)||A.player||B.player||A===g.player||B===g.player)return false;
  const dx=x-g.player.x,dz=z-g.player.z;if(dx*dx+dz*dz<=100)return false;
  let n=0;
  for(const c of g.cars||[]){
    if(!c.alive||c.falling||Math.abs((c.y||0)-(A.y||0))>.9)continue;
    const dx=c.x-x,dz=c.z-z;if(dx*dx+dz*dz<=81&&++n>=4)return true;
  }
  return false
}
function collisionSparks(x,z,n,reduced){
  if(!reduced){sparks(x,z,n);return}
  // Consume the same four draws per spark as before. Dropped draws cannot
  // shift the gameplay's shared random stream (AI choices or collision effects).
  for(let i=0;i<n;i++){
    const vx=rnd(-7,7),vy=rnd(4,10),vz=rnd(-7,7),life=rnd(.4,.8);
    if(i<4)spawn(pGeo.cube,pMat.spark,x,.7,z,vx,vy,vz,life);else collisionFxGhost(life)
  }
}
function carCar(A,B){
  if(Math.abs((A.y||0)-(B.y||0))>.9)return;
  const dx=B.x-A.x,dz=B.z-A.z,rr=Math.sqrt(A.hl*A.hl+A.hw*A.hw)+Math.sqrt(B.hl*B.hl+B.hw*B.hw);
  if(dx*dx+dz*dz>rr*rr)return; // true bounding circles, including longer current vehicles' corners
  const ca=Math.cos(A.a),sa=Math.sin(A.a),cb=Math.cos(B.a),sb=Math.sin(B.a);
  const ax=[[ca,-sa],[sa,ca],[cb,-sb],[sb,cb]];
  let best=1e9,nx=0,nz=0,own=0;
  for(let i=0;i<4;i++){const x=ax[i][0],z=ax[i][1];
    const pa=A.hw*Math.abs(ca*x-sa*z)+A.hl*Math.abs(sa*x+ca*z);
    const pb=B.hw*Math.abs(cb*x-sb*z)+B.hl*Math.abs(sb*x+cb*z);
    const d=dx*x+dz*z,ov=pa+pb-Math.abs(d);if(ov<=0)return;
    if(ov<best){best=ov;const s=d<0?-1:1;nx=x*s;nz=z*s;own=i<2?0:1}}
  // contact point: deepest corner(s) of the other box
  const pts=own===0?corners(B):corners(A),sg=own===0?1:-1;
  let mn=1e9;const ks=pts.map(p=>{const k=sg*(p[0]*nx+p[1]*nz);if(k<mn)mn=k;return k});
  let px=0,pz=0,cn=0;pts.forEach((p,i)=>{if(ks[i]<mn+.15){px+=p[0];pz+=p[1];cn++}});px/=cn;pz/=cn;
  const ima=1/A.m,imb=1/B.m,corr=Math.max(0,best-.005)/(ima+imb);
  A.x-=nx*corr*ima;A.z-=nz*corr*ima;B.x+=nx*corr*imb;B.z+=nz*corr*imb;
  if(G.mode==='bomb')bombTouch(A,B);
  const rax=px-A.x,raz=pz-A.z,rbx=px-B.x,rbz=pz-B.z;
  const rvx=(B.vx+B.w*rbz)-(A.vx+A.w*raz),rvz=(B.vz-B.w*rbx)-(A.vz-A.w*rax),vn=rvx*nx+rvz*nz;
  if(vn>=0)return;
  // Judge a boost from the approach, not the rebound. A boosted car being
  // caught from behind, or merely sliding sideways, hasn't rammed anyone.
  const aIn=A.vx*nx+A.vz*nz,bIn=-(B.vx*nx+B.vz*nz);
  const aRam=A.dashT>0&&aIn>2&&sa*nx+ca*nz>.48&&vn<-3;
  const bRam=B.dashT>0&&bIn>2&&-sb*nx-cb*nz>.48&&vn<-3;
  const ra=rxn(rax,raz,nx,nz),rb=rxn(rbx,rbz,nx,nz);
  const j=-(1+E_CAR)*vn/(ima+imb+ra*ra/A.I+rb*rb/B.I);
  impulse(A,-j,nx,nz,rax,raz);impulse(B,j,nx,nz,rbx,rbz);
  const tx=-nz,tz=nx,vt=rvx*tx+rvz*tz,rta=rxn(rax,raz,tx,tz),rtb=rxn(rbx,rbz,tx,tz);
  const jt=clamp(-vt/(ima+imb+rta*rta/A.I+rtb*rtb/B.I),-.3*j,.3*j);
  impulse(A,-jt,tx,tz,rax,raz);impulse(B,jt,tx,tz,rbx,rbz);
  // ram: a dashing car hits harder, heavier cars hit harder
  const rammed=aRam||bRam;
  const ram=(at,vi,s)=>{const r=RAM*Math.sqrt(at.m/vi.m)*(vi.shieldT>0?.35:1);vi.vx+=s*nx*r;vi.vz+=s*nz*r;vi.w+=rnd(-2,2)};
  if(aRam){ram(A,B,1);A.dashT=0}
  if(bRam){ram(B,A,-1);B.dashT=0}
  const imp=-vn,ht=Math.min(.7,.25+imp*.025);A.hitT=Math.max(A.hitT,ht);B.hitT=Math.max(B.hitT,ht);
  const atk=aRam!==bRam?(aRam?A:B):((A.vx*nx+A.vz*nz)*A.m>-(B.vx*nx+B.vz*nz)*B.m?A:B),vic=atk===A?B:A;
  if(G.mode!=='soccer'||atk.team!==vic.team){vic.hitBy=atk;vic.hitAt=G.T;vic.hitByProp=false}
  if(G.xhit)G.xhit(A,B,atk,vic,imp);
  if(G.stars&&imp>8&&vic.hs>=1&&(vic.dropCd||0)<G.T){vic.dropCd=G.T+1;const n=Math.min(vic.hs|0,Math.max(1,Math.ceil(vic.hs/2)),5);vic.hs-=n;for(let i=0;i<n;i++)addStar(vic.x,vic.z,false);if(vic.player)flash(`-⭐${n}`,.6,true);SFX.tick()}
  if(imp>=10){
    panelImpact(A,px,pz,imp*clamp(Math.sqrt(B.m/A.m),.83,1.22));
    panelImpact(B,px,pz,imp*clamp(Math.sqrt(A.m/B.m),.83,1.22));
  }
  if(G.mode==='derby'&&imp>9){dent(vic,px,pz,imp);dent(atk,px,pz,imp*.6)}
  if(imp>17&&!G.auto&&G.mode==='derby')comm(pick(COMM.hit));
  if(imp>10&&!G.auto)for(const k of [atk,vic])if(k.cos&&k.cos.head&&Math.random()<.45)say(k,pick(SHOUT),true);
  if(imp>11&&!G.auto){if(!vic.player&&atk.player&&Math.random()<.3)emote(vic,pick(['😡','😵','😤']));else if(!atk.player&&vic.player&&Math.random()<.2)emote(atk,pick(['😂','😎']))}
  if(G.mode==='derby'&&imp>12){const dm=(imp-12)*.8*(rammed?1.4:1);if(vic.maxHp)damage(vic,dm*Math.sqrt(Math.min(4,atk.m/vic.m)),atk);if(atk.maxHp)damage(atk,dm*.25,null)}
  const reduced=imp>5&&collisionFxReduced(G,A,B,px,pz);
  if(imp>5){collisionSparks(px,pz,Math.min(14,imp|0),reduced);if(A.player||B.player){
      if(parkingDerbyFeel())parkingImpact(imp,rammed,A.player?-nx:nx,A.player?-nz:nz);
      else{shake=Math.min(.4,imp*.022);SFX.crash(imp);if(imp>7)buzz(imp>16?60:imp>11?32:14)}
    }
    else if(G.player&&imp>8&&Math.hypot(px-G.player.x,pz-G.player.z)<14)SFX.crash(imp,1)}
  if(imp>12)for(let i=0,n=Math.min(8,(imp-10)|0);i<n;i++){
    const x=px+rnd(-.3,.3),z=pz+rnd(-.3,.3),vx=rnd(-6,6)+(A.vx+B.vx)*.25,vy=rnd(4,9),vz=rnd(-6,6)+(A.vz+B.vz)*.25,life=rnd(.7,1.1);
    if(!reduced||i<2)spawn(pGeo.cube,i%3||!vic.v?pMat.debris:vic.v.paint,x,.6,z,vx,vy,vz,life,{g:-26});else collisionFxGhost(life)
  }
  memeContact(atk,vic,imp);
  if(imp>8){shockRing(px,pz,imp);A.sq=Math.max(A.sq||0,Math.min(1,imp/16));B.sq=Math.max(B.sq||0,Math.min(1,imp/16));if((A.player||B.player)&&imp>11&&!G.auto)hitStop=parkingDerbyFeel()?Math.min(.035,imp*.002):Math.min(.07,imp*.004)}
}

// push a car's corner off a static wall. (nx,nz) points back into the playing area
function wallHit(C,px,pz,nx,nz,pen,e){
  C.x+=nx*pen;C.z+=nz*pen;
  const rx=px-C.x,rz=pz-C.z,vx=C.vx+C.w*rz,vz=C.vz-C.w*rx,vn=vx*nx+vz*nz;if(vn>=0)return;
  const r=rxn(rx,rz,nx,nz),j=-(1+e)*vn/(1/C.m+r*r/C.I);impulse(C,j,nx,nz,rx,rz);
  const tx=-nz,tz=nx,vt=vx*tx+vz*tz,rt=rxn(rx,rz,tx,tz);impulse(C,clamp(-vt/(1/C.m+rt*rt/C.I),-.2*j,.2*j),tx,tz,rx,rz);
  if(-vn>6){sparks(px,pz,4);if(C.player){SFX.hit(-vn*.6);shake=Math.min(.25,-vn*.015)}}
}
// half planes: n outward, p·n <= off inside
const PL=[[1,0,F.W],[-1,0,F.W],[0,1,F.L],[0,-1,F.L]];
for(const sx of [-1,1])for(const sz of [-1,1])PL.push([sx/Math.SQRT2,sz/Math.SQRT2,(F.W+F.L-F.C)/Math.SQRT2]);
function fieldWalls(C){for(const [nx,nz,off] of PL){let best=0,bp=null;
  for(const p of corners(C)){const pen=p[0]*nx+p[1]*nz-off;if(pen>best){best=pen;bp=p}}
  if(bp)wallHit(C,bp[0],bp[1],-nx,-nz,best,.35)}}
function ringWall(C,R){let best=0,bp=null;for(const p of corners(C)){const pen=Math.hypot(p[0],p[1])-R;if(pen>best){best=pen;bp=p}}
  if(bp){const l=Math.hypot(bp[0],bp[1]);wallHit(C,bp[0],bp[1],-bp[0]/l,-bp[1]/l,best,.4)}}

function ballCar(C,b){
  const dx=b.x-C.x,dz=b.z-C.z,rr=C.hl+C.hw+b.r;if(dx*dx+dz*dz>rr*rr||b.y>C.v.top+b.r)return;
  const c=Math.cos(C.a),s=Math.sin(C.a),lx=dx*c-dz*s,lz=dx*s+dz*c;
  const qx=clamp(lx,-C.hw,C.hw),qz=clamp(lz,-C.hl,C.hl);let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez),nlx,nlz,pen;
  if(d>1e-5){if(d>=b.r)return;nlx=ex/d;nlz=ez/d;pen=b.r-d}
  else{const px=C.hw-Math.abs(lx),pz=C.hl-Math.abs(lz);if(px<pz){nlx=Math.sign(lx)||1;nlz=0;pen=px+b.r}else{nlx=0;nlz=Math.sign(lz)||1;pen=pz+b.r}}
  const nx=nlx*c+nlz*s,nz=-nlx*s+nlz*c,cpx=C.x+qx*c+qz*s,cpz=C.z-qx*s+qz*c;
  const banter=C.ai&&memeOn(),oldX=b.x,oldZ=b.z,oldVx=b.vx,oldVz=b.vz;
  const imb=1/b.mass,imc=1/C.m;b.x+=nx*pen*imb/(imb+imc);b.z+=nz*pen*imb/(imb+imc);C.x-=nx*pen*imc/(imb+imc);C.z-=nz*pen*imc/(imb+imc);
  const rx=cpx-C.x,rz=cpz-C.z,vcx=C.vx+C.w*rz,vcz=C.vz-C.w*rx,vn=(b.vx-vcx)*nx+(b.vz-vcz)*nz;
  b.last=C;if(vn>=0)return;
  const r=rxn(rx,rz,nx,nz),j=-(1+.85)*vn/(imb+imc+r*r/C.I);
  b.vx+=j*nx*imb;b.vz+=j*nz*imb;impulse(C,-j,nx,nz,rx,rz);
  if(C.dashT>0){b.vx+=nx*9;b.vz+=nz*9;b.vy=Math.max(b.vy,5);C.dashT=0}
  if(-vn>8)b.vy=Math.max(b.vy,Math.min(6,-vn*.25));
  if(-vn>6&&C.player){SFX.hit(-vn*.5)}
  if(banter&&-vn>2)memeSoccerSave(C,b,oldX,oldZ,oldVx,oldVz);
}
function ballStep(b,dt){
  b.x+=b.vx*dt;b.z+=b.vz*dt;const k=Math.exp(-.5*dt);b.vx*=k;b.vz*=k;
  b.vy-=28*dt;b.y+=b.vy*dt;if(b.y<b.r){b.y=b.r;b.vy=b.vy<-2?-b.vy*.45:0}
  const inMouth=Math.abs(b.x)<F.GH-b.r*.2;
  for(const [nx,nz,off] of PL){if(nz&&!nx&&inMouth)continue;
    const pen=b.x*nx+b.z*nz+b.r-off;if(pen>0&&!(Math.abs(b.z)>F.L-.1&&inMouth)){b.x-=nx*pen;b.z-=nz*pen;const vn=b.vx*nx+b.vz*nz;if(vn>0){b.vx-=1.75*vn*nx;b.vz-=1.75*vn*nz}}}
  for(const sx of [-1,1])for(const sz of [-1,1]){const px=sx*F.GH,pz=sz*F.L,dx=b.x-px,dz=b.z-pz,d=Math.hypot(dx,dz),m=b.r+.16;
    if(d<m&&d>0){const nx=dx/d,nz=dz/d;b.x=px+nx*m;b.z=pz+nz*m;const vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.7*vn*nx;b.vz-=1.7*vn*nz}}}
  if(Math.abs(b.z)>F.L){const lim=F.GH-b.r;if(Math.abs(b.x)>lim){b.x=Math.sign(b.x)*lim;b.vx*=-.5}
    const back=F.L+F.GD-b.r;if(Math.abs(b.z)>back){b.z=Math.sign(b.z)*back;b.vz*=-.4}}
}

