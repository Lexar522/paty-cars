// ================= BOT BRAINS =================
// Local driver, run at a limited rate: compare short trajectories rather than
// waiting for a head-on collision. No changes to vehicle speed, traction or physics.
function botRoadRoom(c,x,z){
  const m=MP.map,edge=G.mode==='bomb'?G.Rw-Math.hypot(x,z):G.mode==='soccer'?Math.min(F.W-Math.abs(x),F.L-Math.abs(z)):mapEdge(m,MP.k,x,z,false);
  let d=edge;
  if(MP.walls.length>=SPATIAL_MIN102)d=spatialNearest102(MP,'walls',x,z,d);else for(const w of MP.walls)if(w.on!==false)d=Math.min(d,laneDistance(x,z,w.x1,w.z1,w.x2,w.z2)-w.r);
  if(MP.map!=='toys'&&MP.obst.length>=SPATIAL_MIN102)d=spatialNearest102(MP,'obst',x,z,d);else for(const o of MP.obst)if(o.on!==false)d=Math.min(d,Math.hypot(x-o.x,z-o.z)-o.r);
  for(const p of MP.props||[])if(!p.dead&&!p.fall&&p.m>=1.15&&p.y<.7&&p.kind!=='xbarrel')d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r);
  for(const h of MP.haz||[])if(h.on&&h.d&&!c.kPass)d=Math.min(d,h.d(x,z));
  if(MP.train)for(const w of MP.train.wag)d=Math.min(d,Math.hypot(x-w.x,z-w.z)-w.r);
  return d
}
function botRouteExempt(c){return c.air||c.roof||c.onRamp||c.toyBridge80||c.kRun||MP.map==='bridge'||MP.map==='kitchen'||MP.lab||((MP.ramps||[]).some(r=>Math.hypot(r.x-c.x,r.z-c.z)<10))}
function parkingTraffic(c,angle,len){
  const fx=Math.sin(angle),fz=Math.cos(angle);
  const pace=clamp(Math.hypot(c.vx,c.vz),5,21),horizon=clamp(len/pace+.12,.34,.82);
  let crowd=0;
  for(const o of G.cars){
    if(o===c||o===c.ai.target||!o.alive||o.falling||o.air||o.roof||Math.abs((o.y||0)-(c.y||0))>.55)continue;
    const dx=o.x-c.x,dz=o.z-c.z,range=len+8;
    if(dx*dx+dz*dz>range*range)continue;
    const s=Math.sin(o.a||0),co=Math.cos(o.a||0);
    const align=Math.abs(fx*s+fz*co),cross=Math.abs(fz*s-fx*co);
    const l=c.hl+o.hl*align+o.hw*cross+.25,w=c.hw+o.hw*align+o.hl*cross+.23;
    const rx=(dx*fx+dz*fz)/l,rz=(dx*fz-dz*fx)/w;
    const u=(o.vx*fx+o.vz*fz-pace)/l,v=(o.vx*fz-o.vz*fx)/w;
    // Closest point of the relative approach, measured in vehicle extents.
    // A rival pulling away does not close the lane; a transverse rival can.
    const vv=u*u+v*v,t=vv>.00001?clamp(-(rx*u+rz*v)/vv,0,horizon):0;
    const separation=Math.hypot(rx+u*t,rz+v*t);
    if(separation<1.12)crowd=Math.max(crowd,clamp((1.12-separation)*1.25,0,1)*(1-.32*t/horizon));
  }
  return crowd
}
function parkingLead(c,t){
  const d=Math.hypot(t.x-c.x,t.z-c.z),speed=Math.hypot(t.vx,t.vz);
  if(speed<2.8||d<4)return .18;
  const max=clamp(d/(Math.max(7,Math.hypot(c.vx,c.vz)))*.68,.22,.85);
  for(const f of [1,.6,.32]){
    const n=max*f;
    if(parkEdge(t.x+t.vx*n,t.z+t.vz*n)>t.hw+.85&&parkEdge(t.x+t.vx*n*.5,t.z+t.vz*n*.5)>t.hw+.45)return n
  }
  return 0
}
function derbyBotRearClear(c,fx,fz,room){
  const sideways=c.hw*.82,limit=c.hl+1.18;
  // Check a short rear corridor, including both corners and other cars.
  for(const d of [c.hl+.18,limit])for(const side of [-sideways,0,sideways]){
    const x=c.x-fx*d+fz*side,z=c.z-fz*d-fx*side;
    if(room(x,z)<.28)return false;
    for(const o of G.cars){
      if(o===c||!o.alive||o.air||o.falling||o.roof)continue;
      const dx=x-o.x,dz=z-o.z,co=Math.cos(o.a||0),si=Math.sin(o.a||0);
      if(Math.abs(dx*co-dz*si)<o.hw+.24&&Math.abs(dx*si+dz*co)<o.hl+.24)return false;
    }
  }
  return true
}
function botRoad(c,ix,iz,dash,dt){
  const a=c.ai,mag=Math.min(1,Math.hypot(ix,iz)),sp=Math.hypot(c.vx,c.vz),fx=Math.sin(c.a),fz=Math.cos(c.a);
  if(mag<.13||botRouteExempt(c)){a.road=null;a.roadT=0;a.recover=0;a.blockT=0;return [ix,iz,dash]}
  let desire=Math.atan2(ix,iz),clear=c.hw+.22;
  const room=(x,z)=>botRoadRoom(c,x,z),now=room(c.x,c.z);
  // A persistent low-speed approach to a physical barrier needs a real reverse,
  // not a force applied outside the existing reverse gear.
  const nose=room(c.x+fx*(c.hl+.7),c.z+fz*(c.hl+.7));
  const blocked=nose<clear&&sp<1.6&&!G.cars.some(o=>o!==c&&o.alive&&Math.hypot(o.x-c.x-fx*1.8,o.z-c.z-fz*1.8)<2);
  const safeReverse=G.mode==='derby'&&G.mk==='derby'&&!G.online&&!G.tut;
  if(a.recover>0){
    // Recheck the corridor while backing off; an opponent can enter it.
    if(!safeReverse||derbyBotRearClear(c,fx,fz,room)){a.recover-=dt;a.roadT=0;return [-fx*.85,-fz*.85,false]}
    a.recover=0;a.blockT=0;a.roadT=0;c.revT=0;
  }
  a.blockT=blocked&&mag>.55?(a.blockT||0)+dt:Math.max(0,(a.blockT||0)-dt*2);
  if(a.blockT>.7){
    a.blockT=0;
    if(!safeReverse||derbyBotRearClear(c,fx,fz,room)){a.recover=.52;c.revT=0;return [-fx*.85,-fz*.85,false]}
    a.roadT=0;c.revT=0;
  }
  a.roadT=(a.roadT||0)-dt;
  if(!a.road||a.roadT<=0||Math.abs(wrap(desire-a.road.wanted))>.75){
    const len=Math.max(3,Math.min(7,2.1+sp*.36)),start=Math.min(1.3,len*.34);
    const path=(angle,L)=>{
      let low=Infinity,end=0;
      for(let j=1;j<=4;j++){const d=start+(L-start)*(j-1)/3,q=room(c.x+Math.sin(angle)*d,c.z+Math.cos(angle)*d);low=Math.min(low,q);end=q}
      return [low,end]
    };
    let best=null,score=-Infinity;
    const refined=parkingDerbyFeel();
    for(const d of [0,.45,-.45,.9,-.9,1.4,-1.4,2.05,-2.05]){
      const angle=desire+d,[low,end]=path(angle,len),turn=Math.abs(wrap(angle-c.a)),co=Math.min(2.5,low-clear),bad=Math.min(0,low-clear);
      const traffic=refined?parkingTraffic(c,angle,len):0;
      const points=Math.cos(d)*2.8+co*.48+bad*3.4+Math.min(2.2,end-now)*.28-turn*(.16+sp*.032)+(a.road&&Math.abs(wrap(angle-a.road.angle))<.38?.42:0)-traffic*2.7;
      if(points>score){score=points;best={angle,low,wanted:desire,traffic}}
    }
    const ahead=path(c.a,Math.max(3,Math.min(9,3+sp*.48)))[0],turn=Math.abs(wrap(best.angle-c.a));
    best.throttle=mag*(ahead<clear+.5&&sp>4?Math.max(.24,Math.min(.8,.35+Math.max(0,ahead)*.2)):1);
    if(turn>.85&&sp>5)best.throttle=Math.min(best.throttle,Math.max(.28,1-turn*.33));
    best.urgent=ahead<clear+.7&&sp>4;
    if(best.traffic>.48)best.throttle=Math.min(best.throttle,.64);
    best.safeDash=turn<.47&&ahead>clear+.65&&best.low>clear+.3&&best.traffic<.5;
    a.road=best;a.roadT=.13*Math.max(.8,a.ch.react)
  }
  const r=a.road,item=c.cakeN>0||c.rkN>0||c.gumN>0||c.banN>0||c.sprN>0;
  return [Math.sin(r.angle)*Math.min(mag,r.throttle),Math.cos(r.angle)*Math.min(mag,r.throttle),dash&&(item||r.safeDash)]
}
function steer(c,ix,iz,dash,dt){
  if((ix||iz)&&c.y<.6&&!c.air){[ix,iz]=botAvoid(c,ix,iz,dt);[ix,iz,dash]=botRoad(c,ix,iz,dash,dt)}
  const ai=c.ai,s=Math.min(1,Math.max(ai.road?.urgent ? .24 : 0,dt/ai.ch.react*1.2));ai.ix+=(ix-ai.ix)*s;ai.iz+=(iz-ai.iz)*s;
  // Reverse is an intentional maneuver rather than residual steering from a chase.
  if(ai.recover>0){ai.ix=ix;ai.iz=iz}
  drive(c,ai.ix,ai.iz,dash,dt)
}
const others=c=>G.cars.filter(o=>o!==c&&o.alive&&!o.falling);
function rival93(a,b){if(!a||!b||a===b)return false;if(G.zom)return !!a.zombie!==!!b.zombie;if(G.mode==='soccer'||G.flag||G.chk)return a.team!==b.team;return true}

function thinkDerby(c,dt){dt0=dt;
  const ai=c.ai,ch=ai.ch,os=G.osf?G.osf(c):others(c),M=MP.map,k=MP.k,E=(x,z,ng)=>mapEdge(M,k,x,z,ng);ai.t-=dt;ai.dodge-=dt;
  const refined=parkingDerbyFeel();
  const weak=c.hp<c.maxHp*.35&&!(os.length<2&&G.T>100);   // the last duel in overtime: no more running away
  if(ai.t<=0||!ai.target||!ai.target.alive||ai.target.falling||(G.osf&&!os.includes(ai.target))){
    ai.t=ch.react+.25+Math.random()*.3;let best=null,bs=1e9;
    for(const o of os){const d=Math.hypot(o.x-c.x,o.z-c.z),edge=1-clamp(E(o.x,o.z)/9,0,1);
      const off=Math.abs(wrap(Math.atan2(o.x-c.x,o.z-c.z)-c.a)),crowd=os.length>2?G.cars.filter(q=>q!==c&&q.alive&&q.ai&&q.ai.target===o).length:0;
      let sc=d-edge*8*ch.agg+(o===ai.target?-3:0)+Math.random()*3+(o.m-c.m)*2-(1-o.hp/o.maxHp)*4+off*1.15+crowd*(refined?4.6:2.7);
      if(d>5&&d<18&&M!=='bridge'&&M!=='kitchen'&&G.mode!=='soccer'&&botRoadRoom(c,c.x+(o.x-c.x)*.5,c.z+(o.z-c.z)*.5)<c.hw)sc+=2.5;
      if(M==='bridge'&&Math.sign(o.z)!==Math.sign(c.z))sc+=6;
      if(c.hitBy===o&&G.T-c.hitAt<3)sc-=6;if(sc<bs){bs=sc;best=o}}
    ai.target=best}
  let ix=0,iz=0,dash=false,cross=false;const t=ai.target;
  const fx=Math.sin(c.a),fz=Math.cos(c.a);
  // bridge: reach a target on the other half by jumping the gap from a ramp
  const goalZ=G.hill&&G.zone?G.zone.z:c.goalZ!=null?c.goalZ:(t&&t.z);
  if((t||G.hill||c.goalZ!=null)&&M==='bridge'&&Math.sign(goalZ)!==Math.sign(c.z)&&!c.air){const sd=Math.sign(c.z)||1;
    // Keep a chosen crossing through the funnel. Outer lanes bypass the pendulum swing.
    if(c.bridgeSide94!==sd||!Number.isFinite(c.bridgeLane94)||Math.abs(c.z)>14){c.bridgeSide94=sd;c.bridgeLane94=BRIDGE_LANES94.reduce((b,x)=>Math.abs(x-c.x)+(x===0?1.7:0)<Math.abs(b-c.x)+(b===0?1.7:0)?x:b,BRIDGE_LANES94[0])}
    const wx=c.bridgeLane94,err=c.x-wx;
    if(Math.abs(err)>1.15){const wz=sd*Math.min(11.6,bridgeLength94(MP.k)-1.5);ix=wx-c.x;iz=wz-c.z;const l=Math.hypot(ix,iz)||1;ix/=l;iz/=l;
      if(Math.abs(c.z)<10.7&&Math.abs(err)>1.15){iz=sd*.7;ix=-Math.sign(err)}}
    else{ix=-err*.3;iz=-sd;cross=Math.abs(c.z)<10.3;if(c.dashCd<=0&&Math.abs(c.z)<8.5&&Math.abs(wrap(Math.atan2(0,-sd)-c.a))<.25)dash=true}}
  else if(M==='kitchen'&&!c.air&&(c.kD=kitSteer(c,0,0))){ix=c.kD[0];iz=c.kD[1];if(c.kRun){cross=true;if(c.dashCd<=0&&Math.abs(wrap(Math.atan2(ix,iz)-c.a))<.25)dash=true}}
  else if(t&&!weak){const lead=refined?parkingLead(c,t):.35,px=t.x+t.vx*lead,pz=t.z+t.vz*lead;let [ox,oz]=edgeGrad(px,pz);ox=-ox;oz=-oz; // way "out" for the victim
    const tx=px-c.x,tz=pz-c.z,td=Math.hypot(tx,tz)||1,behind=(tx*ox+tz*oz)/td,duel=os.length<2||k<.55,near=c.hl+t.hl+1;
    if(behind>.45||td<(duel?6:near+.5)){ix=tx/td;iz=tz/td}
    else{const sx=px-ox*3.8-c.x,sz=pz-oz*3.8-c.z,sdd=Math.hypot(sx,sz)||1;ix=sx/sdd;iz=sz/sdd;
      const side=tx*iz-tz*ix;if(td<5.5){ix+=(side>0?-tz:tz)/td*.7;iz+=(side>0?tx:-tx)/td*.7}}
    const da=Math.abs(wrap(Math.atan2(tx,tz)-c.a)),safe=E(c.x+fx*6,c.z+fz*6)>1.5||behind>.8;
    if(td<6.5&&da<.3&&behind>(duel?-.3:.3)&&safe&&Math.random()<ch.agg*(os.length<2?10:6)*dt)dash=true;
    if(refined&&os.length>1&&lead>.27&&td>4&&td<11&&da<.31&&safe&&c.dashCd<=0&&Math.random()<ch.agg*2.6*dt)dash=true}
  else if(t&&weak){const dx=c.x-t.x,dz=c.z-t.z,d=Math.hypot(dx,dz)||1;const [gx,gz]=edgeGrad(c.x,c.z);ix=dx/d+gx*.8;iz=dz/d+gz*.8}
  // wedged somewhere (counter, shelf corner) while the target is far: wander to a random open spot for a bit
  if(!c.air){ai.lt=(ai.lt||0)+dt;if(ai.lt>2.5){const mv=ai.lx==null?9:Math.hypot(c.x-ai.lx,c.z-ai.lz);ai.lt=0;ai.lx=c.x;ai.lz=c.z;
      if(mv<1.8&&!(t&&Math.hypot(t.x-c.x,t.z-c.z)<c.hl+t.hl+1.5)){const q=randomSpot();if(q){ai.wx=q[0];ai.wz=q[1];ai.wT=1.8}}}
    if(ai.wT>0){ai.wT-=dt;const wx=ai.wx-c.x,wz=ai.wz-c.z,wl=Math.hypot(wx,wz)||1;if(wl<2)ai.wT=0;else if(!cross){ix=wx/wl;iz=wz/wl}}}
  // pinned nose to nose in a corner: back off for a moment, then come again with a run-up and a dash
  if(t&&!c.air&&!cross){const sp=Math.hypot(c.vx,c.vz),td=Math.hypot(t.x-c.x,t.z-c.z);ai.pin=(sp<1.6&&td<c.hl+t.hl+1.4)?(ai.pin||0)+dt:Math.max(0,(ai.pin||0)-dt*2);
    if(ai.pin>1.3){ai.pin=0;ai.back=.6+Math.random()*.4}
    if(ai.back>0){ai.back-=dt;const ux=(c.x-t.x)/(td||1),uz=(c.z-t.z)/(td||1);ix=ux+uz*.5;iz=uz-ux*.5;if(ai.back<=0)ai.charge=1.2}
    else if(ai.charge>0){ai.charge-=dt;if(td<7&&c.dashCd<=0&&Math.abs(wrap(Math.atan2(t.x-c.x,t.z-c.z)-c.a))<.35)dash=true}}
  // pickups: grab health when hurt, boosts when nearby
  if(!cross){let bp=null,bd=1e9;for(const p of MP.picks){const d=Math.hypot(p.x-c.x,p.z-c.z);const want=p.kind==='hp'?(c.hp<c.maxHp*.7?(weak?30:12):0):p.kind==='boost'?(c.boostT>0?0:8):p.kind==='shield'?(c.shieldT>0?0:9):(c.giant?0:10);if(d<want&&d<bd){bd=d;bp=p}}
    if(MP.evac109&&c.boostT<=1&&!c.zombie&&!c.air&&c.y<.55){
      const q=townSupplyPhase109(G.T),D=MP.evac109,x=TOWN109.x,z=TOWN109.z[q.i],d=Math.hypot(x-c.x,z-c.z);
      if(q.active&&D.claimed!==q.slot&&d<bd&&d<Math.min(10,(TOWN109.window-q.u)*4.5)&&botRoadRoom(c,(x+c.x)*.5,(z+c.z)*.5)>c.hw){bp={x,z};bd=d}
    }
    if(bp&&!(t&&Math.hypot(t.x-c.x,t.z-c.z)<4&&!weak)){ix=bp.x-c.x;iz=bp.z-c.z;const l=Math.hypot(ix,iz)||1;ix/=l;iz/=l}}
  for(const o of os){const dx=c.x-o.x,dz=c.z-o.z,d=Math.hypot(dx,dz)||1,sp=Math.hypot(o.vx,o.vz);
    if(d<6.5&&sp>9&&(o.vx*dx+o.vz*dz)/(sp*d)>.85){if(ai.dodge<=0&&ai.dodge>-.2)break;
      if(ai.dodge<-.2&&Math.random()<.75){ai.dodge=.45;let nx=-dz/d,nz=dx/d;const [gx,gz]=edgeGrad(c.x,c.z);if(nx*gx+nz*gz<0){nx=-nx;nz=-nz}
        ai.dx=nx;ai.dz=nz;if(Math.random()<.35&&c.dashCd<=0){c.a=wrap(c.a+clamp(wrap(Math.atan2(nx,nz)-c.a),-.6,.6));dash=true}}break}}
  if(ai.dodge>0&&!cross){ix=ai.dx;iz=ai.dz}
  // stars: grab the nearest star unless a rich rival is close
  if(G.stars&&!cross&&ai.dodge<=0){let bs=null,bd=1e9;for(const st of G.starL){if(st.y>1.5||st.cd>0)continue;const d=Math.hypot(st.x-c.x,st.z-c.z)-(st.y<.6?0:2);if(d<bd){bd=d;bs=st}}
    const rich=os.filter(o=>o.hs>=2).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
    const rd=rich?Math.hypot(rich.x-c.x,rich.z-c.z):1e9;
    if(bs&&(bd<rd*.8||bd<5)){ix=bs.x-c.x;iz=bs.z-c.z;const l=Math.hypot(ix,iz)||1;ix/=l;iz/=l}
    else if(rich&&rd<14){ai.target=rich;const rx=rich.x-c.x,rz=rich.z-c.z;ix=rx/rd;iz=rz/rd;if(rd<6&&Math.abs(wrap(Math.atan2(rx,rz)-c.a))<.3&&Math.random()<ch.agg*5*dt)dash=true}}
  // king of the hill: get into the zone, push rivals out of it
  if(G.hill&&G.zone&&!cross&&ai.dodge<=0){const Z=G.zone,zx=Z.x-c.x,zz=Z.z-c.z,zd=Math.hypot(zx,zz)||1;
    const rival=os.filter(o=>Math.hypot(o.x-Z.x,o.z-Z.z)<Z.r+1).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0];
    if(zd>Z.r*.75&&!(weak&&rival)){if(!(t&&Math.hypot(t.x-c.x,t.z-c.z)<3)){ix=zx/zd;iz=zz/zd}}
    else if(rival){ai.target=rival;const rx=rival.x-c.x,rz=rival.z-c.z,rd=Math.hypot(rx,rz)||1;ix=rx/rd+zx/zd*.3;iz=rz/rd+zz/zd*.3;
      if(rd<6&&Math.abs(wrap(Math.atan2(rx,rz)-c.a))<.35&&Math.random()<ch.agg*5*dt)dash=true}
    else{ix=zx/zd*.4+Math.sin(G.T+c.team)*.3;iz=zz/zd*.4+Math.cos(G.T+c.team)*.3}}
  if(G.xai&&!cross&&ai.dodge<=0){const r=G.xai(c,os,ai,ch,weak);if(r){ix=r[0];iz=r[1];dash=!!r[2];}}
  if(MP.seek&&!c.air){const r=MP.seek(c);if(r){ix=r[0];iz=r[1];dash=!!r[2]}}
  // hazards: fire, bumpers are fine, avoid fire zones (also ones about to light up)
  for(const f of MP.fires){if(!(f.on||f.warn)&&!(f.pulse))continue;const dx=c.x-f.x,dz=c.z-f.z,d=Math.hypot(dx,dz)||1,m=f.r+2.6;if(d<m){const w=(m-d)/m*2.5;ix+=dx/d*w;iz+=dz/d*w}}
  for(const p of MP.pend){const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)||1;if(d<4.5){ix+=dx/d*1.8;iz+=dz/d*1.8}}
  // toy train: step aside from wagons that are coming at us
  if(MP.train)for(const w of MP.train.wag){const dx=c.x-w.x,dz=c.z-w.z,d=Math.hypot(dx,dz)||1;if(d<4.2){const ap=(w.vx*dx+w.vz*dz)/d;if(ap>0||d<2.4){const s2=(4.2-d)/4.2*2.4;ix+=dx/d*s2;iz+=dz/d*s2}}}
  // props: run from lit explosive barrels; line up a barrel behind a rival and shove it into them
  if(MP.props&&!cross&&!c.air){for(const p of MP.props){if(p.dead||p.kind!=='xbarrel')continue;const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)||1;if(p.fuse&&d<6){ix+=dx/d*3;iz+=dz/d*3}}
    if(t&&!weak&&ai.dodge<=0&&!G.hill&&!G.stars&&ch.agg>.7){let bb=null,bsc=1e9;for(const p of MP.props){if(p.dead||p.fall||p.fuse||p.kind!=='xbarrel'||p.y>.3)continue;const dt2=Math.hypot(t.x-p.x,t.z-p.z),dc=Math.hypot(c.x-p.x,c.z-p.z);
        if(dt2<6&&dc<10&&dc>1.2){const sc=dt2+dc*.5;if(sc<bsc){bsc=sc;bb=p}}}
      if(bb){const ux=t.x-bb.x,uz=t.z-bb.z,ul=Math.hypot(ux,uz)||1,ax0=bb.x-ux/ul*1.5,az0=bb.z-uz/ul*1.5,ad=Math.hypot(ax0-c.x,az0-c.z);
        if(ad>1.1&&E(ax0,az0)>1.5){ix=(ax0-c.x)/ad;iz=(az0-c.z)/ad}else{ix=ux/ul;iz=uz/ul;if(c.dashCd<=0&&Math.abs(wrap(Math.atan2(ux,uz)-c.a))<.3&&E(c.x+fx*6,c.z+fz*6)>1.5)dash=true}}}}
  // edge fear, judged by where we will be in half a second
  const qx=c.x+c.vx*.5,qz=c.z+c.vz*.5,e=E(qx,qz,cross),margin=c.kPass&&M==='kitchen'?.75:Math.max(1.6,ch.care*(.35+.65*k)*(31/c.spec.acc)+c.hl*.3)*(weak?1.3:1);
  if(e<margin&&!c.air){const w=(margin-e)/margin*3,[gx,gz]=edgeGrad(qx,qz,cross);ix=ix*(1-Math.min(1,w*.5))+gx*w;iz=iz*(1-Math.min(1,w*.5))+gz*w;
    if(e<.6&&c.dashCd<=0&&fx*gx+fz*gz>.5)dash=true}
  if(c.air){ix=fx;iz=fz;dash=false}
  if(M==='ztown'&&c.zombie&&G.T>=c.zt&&!c.air&&ai.target?.roof&&ai.target.roof!==c.roof){
    const deck=ai.target.roof,a=deck[7],u=Math.sin(a),v=Math.cos(a);
    const r=MP.ramps.find(q=>q.a===a&&(deck[6]==='pad')===(Math.abs(q.x)>35||Math.abs(q.z)>35));
    if(r&&(!c.roof||c.roof[6]==='jump'&&c.roof[7]===a&&deck[6]==='land')){
      const along=(c.x-r.x)*u+(c.z-r.z)*v,side=(c.x-r.x)*v-(c.z-r.z)*u;
      const lined=c.roof||c.onRamp||along<1&&along>-8&&Math.abs(side)<1.9;
      const dx=r.x+u*(lined?along+5:-5)-c.x,dz=r.z+v*(lined?along+5:-5)-c.z;
      const length=Math.hypot(dx,dz)||1;
      ix=dx/length;iz=dz/length;dash=false
    }
  }
  // Seek the safe interior, preserving the existing obstacle-routing steer.
  if(arenaZoneActive109()&&G.toyZoneK108<1&&!c.air&&c.y<2){
    const k=G.toyZoneK108,pad=Math.min(3.2,Math.max(1.6,c.hl+.4)),
      px=c.x+c.vx*.55,pz=c.z+c.vz*.55,e=arenaZoneEdge109(px,pz),cur=arenaZoneEdge109(c.x,c.z);
    if(Math.min(e,cur)<pad){
      let [tx,tz]=arenaZoneTarget109(px,pz,k,pad);
      // A bridge gap or lunar pit is still a genuine hazard. Nearest viable
      // interior point on the same side takes priority over an abstract target.
      if(mapEdge(M,1,tx,tz)<.5){
        let best=Infinity,hit=null;
        for(let i=0;i<8;i++){const a=i*Math.PI/4,x=tx+Math.cos(a)*4,z=tz+Math.sin(a)*4;
          if(arenaZoneEdge109(x,z)<.6||mapEdge(M,1,x,z)<1.2)continue;
          if(M==='bridge'&&c.z*z<0)continue;
          const d=Math.hypot(x-c.x,z-c.z);if(d<best){best=d;hit=[x,z]}}
        if(hit)[tx,tz]=hit
      }
      let dx=tx-c.x,dz=tz-c.z;if(Math.hypot(dx,dz)<.75){dx=-c.x;dz=-c.z}
      const l=Math.hypot(dx,dz)||1,w=clamp((pad-Math.min(e,cur))/Math.max(.5,pad),.2,1);
      ix=ix*(1-w)+dx/l*w;iz=iz*(1-w)+dz/l*w;
      if(cur<0){ix=dx/l;iz=dz/l;ai.wT=0;ai.back=0;ai.charge=0}
      if(arenaZoneEdge109(c.x+fx*6,c.z+fz*6)<pad||cur<0)dash=false
    }
  }
  steer(c,ix,iz,dash,dt);
}

function soccerContest(o,px,pz,keeperDist){
  const x=px-o.x,z=pz-o.z,d=Math.hypot(x,z);
  if(!o.alive||o.falling||d>=Math.max(4.4,keeperDist+2.6))return false;
  // A role on the roster is not possession: an idle human gives cover priority back to the keeper.
  if(o.player&&!G.auto)return (o.throttle||0)>.23||((o.vx||0)*x+(o.vz||0)*z)/Math.max(1,d)>1.15;
  return true
}

function thinkSoccer(c,dt){
  const b=G.ball,ai=c.ai,ch=ai.ch;ai.t-=dt;
  const dir=c.team===0?-1:1,gz=dir*F.L,own=-gz,fx=Math.sin(c.a),fz=Math.cos(c.a);
  if(ai.t<=0){ai.t=.5+Math.random()*.6;ai.aim=rnd(-2.6,2.6)}
  const px=b.x+b.vx*.3,pz=b.z+b.vz*.3;let tx,tz,dash=false,slow=false;
  const bd=Math.hypot(px-c.x,pz-c.z);
  const danger=Math.abs(b.z-own)<13;
  // Offline keepers cover the goal instead of crowding the designated attacker.
  const keeper=!G.online&&c.role==='def';
  const pressing=c.role==='atk'||(c.role==='def'&&danger&&bd<8&&(!keeper||(
    b.y<1.6&&(b.z-c.z)*dir>1.2&&
    !G.cars.some(o=>o!==c&&o.team===c.team&&o.role==='atk'&&soccerContest(o,px,pz,bd))
  )));
  const guarding=keeper&&!pressing;
  if(pressing){
    let ux=ai.aim-px,uz=gz-pz;const ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;
    const cx=px-c.x,cz=pz-c.z,cd=Math.hypot(cx,cz)||1,align=(cx*ux+cz*uz)/cd;
    if(align>.72||(cd<2.8&&align>.25)){tx=px+ux*2.5;tz=pz+uz*2.5;
      const face=(fx*cx+fz*cz)/cd;if(face>.9&&align>.85&&cd<8&&Math.random()<ch.agg*5*dt)dash=true}
    else{tx=px-ux*2.8;tz=pz-uz*2.8;
      const ahead=(c.x-b.x)*ux+(c.z-b.z)*uz;
      if(ahead>-1.5){const sx=-uz,sz=ux,side=((c.x-b.x)*sx+(c.z-b.z)*sz)>=0?1:-1;tx=b.x+sx*side*3.4-ux*1.6;tz=b.z+sz*side*3.4-uz*1.6}}
  }else if(guarding){
    const depth=clamp((b.z-own)*dir*.33,1.7,F.GH+1.5);
    tz=own+dir*depth;
    const cross=b.vz*dir<-1.7?(tz-b.z)/b.vz:0;
    tx=clamp(cross>0&&cross<.85?b.x+b.vx*cross:b.x*.55,-F.GH+.55,F.GH-.55);
    slow=true;
  }else if(c.role==='def'){tx=b.x*.45;tz=own+(b.z-own)*.28;slow=true}
  else{tx=clamp(b.x+(c.x>b.x?6:-6),-F.W+3,F.W-3);tz=b.z-dir*7;slow=true}
  tx=clamp(tx,-F.W+1.2,F.W-1.2);tz=clamp(tz,-F.L+1.2,F.L-1.2);
  // stuck against a wall: back off towards the middle for a moment
  const sp=Math.hypot(c.vx,c.vz);
  // A parked keeper isn't stuck. The usual obstacle recovery still runs in steer().
  if(guarding){ai.stuck=ai.unstick=0}
  else{
    ai.stuck=sp<1.5&&ai.unstick<=0?ai.stuck+dt:0;ai.unstick-=dt;
    if(ai.stuck>1){ai.unstick=.8;ai.stuck=0}
    if(ai.unstick>0){tx=0;tz=c.z*.5}
  }
  let ix=tx-c.x,iz=tz-c.z;
  const dist=Math.hypot(ix,iz),d=dist||1;
  const mag=guarding?(dist<.72?0:Math.min(1,(dist-.45)/2.35)):slow?Math.min(1,d/4):1;
  steer(c,ix/d*mag,iz/d*mag,dash,dt);
}
function soccerRoles(){const b=G.ball;
  for(const t of [0,1]){const dir=t===0?-1:1,own=-dir*F.L,m=G.cars.filter(c=>c.team===t);
    if(!G.online&&Math.abs(b.z-own)<13){
      const cover=m.find(c=>c.role==='def'&&c.alive&&!c.falling&&(!c.player||G.auto));
      if(cover&&(cover.z-b.z)*dir<.9){
        const px=b.x+b.vx*.3,pz=b.z+b.vz*.3,bd=Math.hypot(cover.x-px,cover.z-pz);
        const first=m.find(c=>c!==cover&&c.role==='atk'&&soccerContest(c,px,pz,bd));
        if(first){m.forEach(c=>c.role=c===cover?'def':c===first?'atk':'sup');continue}
      }
    }
    const cost=c=>Math.hypot(c.x-b.x,c.z-b.z)+((c.z-b.z)*dir>0?5:0);
    m.sort((a,b2)=>cost(a)-cost(b2));m.forEach(c=>c.role='sup');m[0].role='atk';
    const rest=m.slice(1).sort((a,b2)=>Math.abs(a.z-own)-Math.abs(b2.z-own));if(rest[0])rest[0].role='def'}}

function thinkBomb(c,dt){
  const ai=c.ai,ch=ai.ch,h=G.holder,os=others(c),fx=Math.sin(c.a),fz=Math.cos(c.a);ai.t-=dt;ai.dodge-=dt;
  let ix=0,iz=0,dash=false;
  if(h===c){
    if(ai.t<=0||!ai.target||!ai.target.alive||ai.target.falling){ai.t=.4+Math.random()*.4;let best=null,bs=1e9;
      for(const o of os){const sc=Math.hypot(o.x-c.x,o.z-c.z)+(o.passCd>0?4:0)+Math.random()*2;if(sc<bs){bs=sc;best=o}}ai.target=best}
    const t=ai.target;if(t){const d0=Math.hypot(t.x-c.x,t.z-c.z),lead=Math.min(.8,d0/18);
      const px=t.x+t.vx*lead,pz=t.z+t.vz*lead,tx=px-c.x,tz=pz-c.z,td=Math.hypot(tx,tz)||1;ix=tx/td;iz=tz/td;
      if(td<7&&Math.abs(wrap(Math.atan2(tx,tz)-c.a))<.3&&Math.random()<ch.agg*6*dt)dash=true}
  }else if(h&&h.alive&&!h.falling){
    const dx=c.x-h.x,dz=c.z-h.z,d=Math.hypot(dx,dz)||1,ax=dx/d,az=dz/d;
    let tx=-az,tz=ax;if(tx*-c.x+tz*-c.z<0){tx=-tx;tz=-tz}
    const fear=d<9?1:d<14?.5:.15;ix=ax*fear+tx*(d<8?1.1:.3);iz=az*fear+tz*(d<8?1.1:.3);
    const sp=Math.hypot(h.vx,h.vz);
    if(d<7&&sp>9&&(h.vx*-dx+h.vz*-dz)/(sp*d)<-.85&&ai.dodge<-.2&&Math.random()<.8){ai.dodge=.4;ai.dx=tx;ai.dz=tz;
      if(c.dashCd<=0&&Math.random()<.5){c.a=wrap(c.a+clamp(wrap(Math.atan2(tx,tz)-c.a),-.6,.6));dash=true}}
    if(ai.dodge>0){ix=ai.dx;iz=ai.dz}
    if(d<4.5&&c.dashCd<=0&&(fx*ax+fz*az)>.6&&Math.random()<ch.agg*3*dt)dash=true;
  }else{ix=-c.x*.05;iz=-c.z*.05}
  const r=Math.hypot(c.x,c.z)||1,m=3.5+ch.care*.3;
  if(r>G.Rw-m){const w=(r-(G.Rw-m))/m*1.6;ix-=c.x/r*w;iz-=c.z/r*w}
  steer(c,ix,iz,dash,dt);
}

