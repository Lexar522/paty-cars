// ================= DERBY MAPS & ARENA ELEMENTS =================
const GH=44;
const MAPS={grave:{n:'Кладовище',em:'🪦',shrink:'☠ Туман наступає! Рухайся до центру'},crater:{n:'Кратер',em:'🌋',shrink:'Арена звужується!'},beach:{n:'Пляж',em:'🏝️',shrink:'Приплив! Острів меншає'},
  city:{n:'Дах міста',em:'🏙️',shrink:'Дах обвалюється!'},ztown:{n:'Мертве місто',em:'🏚️',shrink:''},bridge:{n:'Зламаний міст',em:'🌉',shrink:'Міст руйнується!'},
  pinball:{n:'Пінбол',em:'🎯',shrink:'Діра розширюється!'},toys:{n:'Дитяча кімната',em:'🧸',shrink:'Безпечна зона звужується!'},
  parking:{n:'Паркінг',em:'🅿️',shrink:''},office:{n:'Офіс',em:'🏢',shrink:''},lab:{n:'Лабораторія',em:'🧪',shrink:''},kitchen:{n:'Кухня',em:'🍳',shrink:''},garage:{n:'Автосервіс',em:'🔧',shrink:''},market:{n:'Супермаркет',em:'🛒',shrink:''},build:{n:'Будмайданчик',em:'🏗️',shrink:''},moon:{n:'Місяць',em:'🌙',shrink:'Метеорити кришать краї плато!'},
  farm:{n:'Ферма',em:'🐔',shrink:'',hens:1},mill:{n:'Млин біля річки',em:'🌾',shrink:'',hens:1},vine:{n:'Виноградник',em:'🍇',shrink:'',hens:1}};
const MAPKEYS=Object.keys(MAPS).filter(k=>!MAPS[k].hens);   // hens-only farms are not derby arenas
const FOGS={moon:0x05060c,crater:0x4a1a14,beach:0xa8e6f0,city:0x4a3a6e,bridge:0xc2b0a1,pinball:0x1a1040,toys:0xf3d9b0,parking:0x1c1e24,office:0x0d1424,lab:0x08140c,kitchen:0xb89a80,garage:0xa8c0d8,market:0xd8d4cc,build:0xb8c8d8,farm:0xd0bfa5,mill:0xc7bfae,vine:0xd6c0a1};
const TOY_GROW=1.25,TOY_ROUTE80=1.7,KITCHEN_SCALE=1.12;
let toyScale73=TOY_ROUTE80,PLAY_X=24*toyScale73,PLAY_Z=19*toyScale73,TOY_X=PLAY_X/18,TOY_Z=PLAY_Z/14;
// World-size constants, shared by collision, spawn grid, bascule leaf and rendering.
const BRIDGE_X94=13,BRIDGE_Z94=40,BRIDGE_GAP94=2.5,BRIDGE_LANES94=[-8.5,0,8.5],BRIDGE_MIN94=15.5;
const bridgeLength94=k=>Math.max(BRIDGE_MIN94,BRIDGE_Z94*k);
function mapEdge(map,k,x,z,noGap){switch(map){
  case 'beach':{const a=BA*k,b=BB*k,q=Math.hypot(x/a,z/b);return (islF(Math.atan2(z/b,x/a))-q)*Math.min(a,b)*.92}
  case 'city':{const h=20*k;return Math.min(h-Math.abs(x),h-Math.abs(z))}
  case 'toys':return Math.min(PLAY_X*k-Math.abs(x),PLAY_Z*k-Math.abs(z));
  case 'parking':return parkEdge(x,z,noGap);
  case 'office':return officeEdge(x,z);
  case 'lab':return labEdge(x,z);
  case 'kitchen':return kitEdge(x,z,noGap);
  case 'garage':return garEdge(x,z);
  case 'market':return mkEdge(x,z);
  case 'build':return bdEdge(x,z);
  case 'farm':return farmEdge(x,z);
  case 'mill':return millEdge(x,z);
  case 'vine':return vineEdge(x,z);
  case 'moon':return moonEdge(x,z,k);
  case 'pinball':return Math.min(20.4-z,14-Math.abs(x)+1,z+21);
  case 'bridge':{const e=Math.min(BRIDGE_X94-Math.abs(x),bridgeLength94(k)-Math.abs(z));return noGap?e:Math.min(e,Math.abs(z)-BRIDGE_GAP94)}
  case 'sprint':case 'afterdark':{
    const {line,width}=circuits[map];let d=1e6;
    for(let i=0,j=line.length-1;i<line.length;j=i++){
      const a=line[j],b=line[i],u=b[0]-a[0],v=b[1]-a[1],dx=x-a[0],dz=z-a[1],f=clamp((dx*u+dz*v)/(u*u+v*v),0,1);
      d=Math.min(d,(dx-f*u)**2+(dz-f*v)**2)
    }
    return width-Math.sqrt(d)}
  case 'grave':return GH*k-Math.max(Math.abs(x),Math.abs(z));
  case 'ztown':case 'zyard':return zHalf(map)-Math.max(Math.abs(x),Math.abs(z));
  default:return R0*k-Math.hypot(x,z)}}
const FEAT={
  crater:{sc:1,tele:[[-11.5,3],[11.5,-3]],fire:[[0,-10,1.5,1],[0,10,1.5,1]],spin:{hl:4.2,w:1.1},ramps:[],obst:[[7,-6,1.4],[-7,6,1.4]],pend:[]},
  beach:{sc:1,tele:[[-16,7],[14,-5.5]],fire:[[-5,-11,1.2,0],[8,10,1.2,0]],ramps:[],obst:[[6,-2,.95],[-5.5,2.5,.95],[-14,-8,.95],[15,6,.95]],palms:[[-12,-4],[11,-6.5],[2.5,8.5],[-8,11],[18,3],[-19,4],[6,-13]],ball:1,pend:[]},
  city:{sc:1,tele:[[-14.8,-14.8],[14.8,14.8]],fire:[[14.8,-14.8,1.4,1],[-14.8,14.8,1.4,1]],spin:{hl:3.6,w:-1.3},
    ramps:[[0,13,Math.PI,4,3,1.0],[0,-13,0,4,3,1.0]],obst:[[-13,0,1.0],[13,0,1.0],[-7.6,-6.5,1.4,'pl'],[7.6,6.5,1.4,'pl'],[7.6,-6.5,1.1,'vt'],[-7.6,6.5,1.1,'vt']],pend:[]},
  bridge:{sc:0,tele:[[-10.5,-36.2],[10.5,36.2]],fire:[[4.9,-17.8,1.3,0],[-4.9,17.8,1.3,0]],pend:[[0,-13.8,5.6,.9],[0,13.8,5.6,1.05]],
    // All three real jump strips share the original ramp length/height/launch physics.
    ramps:[...[-1,1].flatMap(s=>BRIDGE_LANES94.map(x=>[x,s*5.7,s>0?Math.PI:0,5.6,3.1,1.25]))],
    obst:[[4.4,34,2.1],[-4.4,-34,2.1],[-4.4,36,2.1],[4.4,-36,2.1]],
    walls:[...[-1,1].flatMap(z=>[...[-1,1].flatMap(x=>[[x*12.65,z*9.5,x*12.65,z*15.3],[x*12.65,z*22,x*12.65,z*38.8],[x*4.25,z*7.0,x*4.25,z*10.4]]),[-11.8,z*39.5,-3.3,z*39.5],[3.3,z*39.5,11.8,z*39.5]])]},
  pinball:{sc:0,tele:[[-11.7,-16.9],[11.6,6.6]],fire:[],ramps:[],obst:[],pend:[],pin:1},
  toys:{sc:1,tele:[[-20,-15],[20,15]],fire:[[20,-15,1.65,0],[-20,15,1.65,0]],spin:{hl:3.3,w:1.15},
    ramps:[[0,15.8,Math.PI,4.7,3.8,1.23],[0,-15.8,0,4.7,3.8,1.23],
           [-20.5,0,Math.PI/2,4.8,4,1.32],[20.5,0,-Math.PI/2,4.8,4,1.32]],
    obst:[[-8,-4.6,1.32,'rocket'],[8,4.6,1.32,'rocket'],[8,-4.6,1.35,'rings'],[-8,4.6,1.35,'rings'],
      ...[-1,1].flatMap(s=>[[s*14.75,s*13,1.56,'cottage'],[-s*14.75,s*13,1.58,'castle'],
        [s*4.85,s*15.3,1.56,'station'],[-s*4.85,s*15.3,1.56,'shop'],
        [s*21,s*10.8,1,'pine'],[-s*21,s*10.8,1,'pine']])],
    pend:[],ball:1,train:{a:15,b:10.5}},
  parking:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],park:1},
  office:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],office:1},
  lab:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],lab:1},
  garage:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],garage:1},
  market:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],market:1},
  build:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[[3,-7,8,.55,'crane']],build:1},
  farm:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],farm:1},
  mill:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],mill:1},
  vine:{sc:0,tele:[],fire:[],ramps:[],obst:[],pend:[],vine:1},
  moon:{sc:0,moon:1,tele:[[-23,9],[22,-11]],fire:[],pend:[],
    ramps:[[-1.5,5,-Math.PI/2,4.2,3.1,1.25],[-16.8,5,Math.PI/2,4.2,3.1,1.25],[2.2,-6,Math.PI/2,4.2,3.1,1.25],[17.8,-6,-Math.PI/2,4.2,3.1,1.25],[0,15,Math.PI,4.6,3.6,1.6],[0,-19,0,4.6,3.6,1.6]],
    obst:[[13,14,2.3,'ld'],[-12.5,-15,2.7,'dm'],[19,4,1.6,'rv'],[-21,-4,1.5,'rk'],[7,-21,1.4,'rk'],[24,10,1.3,'rk'],[-5,22,1.5,'rk'],[-19,16,1.4,'rk'],[15,-19,1.4,'rk']]},
  kitchen:{sc:0,tele:[[19,-17],[25.5,18]],fire:[[19.5,5.5,1.25,1],[24.5,5.5,1.25,1],[19.5,10.5,1.25,1],[24.5,10.5,1.25,1]],spin:{hl:3,w:1.1},
    ramps:[[6,-5.8,Math.PI,4.6,3.1,1.6],[0.5,-15.2,0,4.6,3.1,1.6],[9.8,-3,Math.PI/2,4.6,3.1,1.6],[19.2,-7,-Math.PI/2,4.6,3.1,1.6]],
    obst:[[11,-21.6,2.9,'ts'],[5.2,-21.7,1.84,'kt'],[-17.5,-22,1,'jr'],[-17.5,-19.4,.9,'jr'],[-8,-23.1,.8,'fc'],[16.2,-22.3,1.4,'kb'],[24.6,-19.8,4.55,'mw'],[19,17.6,1.2,'pt'],[-6,4.8,2.4,'fb'],[-10.5,6.5,.7,'pm'],[-9,-4.5,2.2,'pan']],pend:[],kitchen:1}};
// The source layout is never mutated. Expand anchors, not the toys, ramps,
 // car hulls or train wagons. Choose the same layout on both online peers.
const TOY_FEATURES_BASE=FEAT.toys;
// Printed street centres and half widths in the original 48 x 38 mat units.
// The same layout drives road paint and the host's initial loose-prop clearance.
// Side streets run BETWEEN the rocket stacks and the village, not under houses.
const TOY_PRINT_ROADS108=[
 [-23.0,0,23.0,0,2.52],[0,-18.0,0,18.0,2.52],
 [-11.5,-13.7,-11.5,13.7,1.52],[11.5,-13.7,11.5,13.7,1.52]
];
function toyPrintRoad108(x,z,r=0,k=1){
 const s=toyScale73*k;
 return TOY_PRINT_ROADS108.some(([a,b,c,d,hw])=>laneDistance(x,z,a*s,b*s,c*s,d*s)<hw*s+r)
   ||laneDistance(x,z,18*s,-3.4*s,18*s,0)<.875*s+r;
}
function toyFeatures73(scale,bridge90=true,center109=true){
 const b=TOY_FEATURES_BASE,move=rows=>rows.map(([x,z,...rest])=>[x*scale,z*scale,...rest]);
 const ramps=move(b.ramps),obst=move(b.obst);
 if(scale===TOY_ROUTE80){
   // Old peers keep their original bridge position and carousel. On the new
   // layout the right-edge jump ramp returns to the printed east-west road.
   if(!center109)ramps[3][1]=bridge90?-10.3:-7;
   return {...b,tele:move(b.tele),fire:move(b.fire),ramps,obst,train:toyRoute80(center109),spin:center109?null:{...b.spin}};
 }
 return {...b,tele:move(b.tele),fire:move(b.fire),ramps,obst,train:{a:b.train.a*scale,b:b.train.b*scale},spin:{...b.spin}};
}
FEAT.toys=toyFeatures73(toyScale73);
function toyLayout73(scale,bridge90=true,center109=true){
 toyScale73=scale===1?1:scale===TOY_ROUTE80?TOY_ROUTE80:TOY_GROW;PLAY_X=24*toyScale73;PLAY_Z=19*toyScale73;
 TOY_X=PLAY_X/18;TOY_Z=PLAY_Z/14;FEAT.toys=toyFeatures73(toyScale73,bridge90,center109);
 // Same physical final fighting area and approximately same collapse duration.
 TOY_MIN=.4/toyScale73;TOY_RATE=.21*(1-TOY_MIN)/.6;
 pickupBounds.toys=[PLAY_X,PLAY_Z];
 toyTableVisual73(1);
}
// Room geometry uses authoring units. Convert all gameplay anchors once.
for(const key of ['tele','fire','ramps','obst'])for(const q of FEAT.kitchen[key]){
  q[0]*=KITCHEN_SCALE;q[1]*=KITCHEN_SCALE;
  if(key==='ramps'){q[3]*=KITCHEN_SCALE;q[4]*=KITCHEN_SCALE;q[5]*=KITCHEN_SCALE}
  if(key==='fire')q[2]*=KITCHEN_SCALE;
}
const zRoofM=()=>cg('zRoofM',()=>new THREE.MeshStandardMaterial({roughness:.95,map:(()=>{const t=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#4a4a50';x.fillRect(0,0,w,h);texNoise(x,w,h,9000,.18);
  blotch(x,w,h,14,['rgba(0,0,0,.22)','rgba(120,120,130,.12)'],10,50);x.strokeStyle='rgba(20,20,24,.6)';x.lineWidth=3;for(let i=0;i<w;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}
  x.fillStyle='rgba(30,40,50,.35)';for(let i=0;i<3;i++){x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,14+Math.random()*20,8+Math.random()*10,Math.random()*3,0,7);x.fill()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t})()}));
const zCorrM=(hw,hd)=>cg('zCorr'+Math.round(hw)+'_'+Math.round(hd),()=>{const t=cg('zCorrT',()=>canvasTex(64,64,(x,w,h)=>{for(let i=0;i<w;i+=8){const g=x.createLinearGradient(i,0,i+8,0);g.addColorStop(0,'#5a5e66');g.addColorStop(.5,'#8a8e96');g.addColorStop(1,'#5a5e66');x.fillStyle=g;x.fillRect(i,0,8,h)}texNoise(x,w,h,400,.1)})).clone();
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(hw*2,1);t.needsUpdate=true;return new THREE.MeshStandardMaterial({map:t,metalness:.5,roughness:.5})});
// ================= ZOMBIE MAPS: big closed arenas with cover, alleys, jumps over barricades and teleports =================
const ZH=38,ZR=ZH-6;
const zHalf=m=>m==='grave'?GH:m==='ztown'?58:ZH;
const ZMAPS={grave:MAPS.grave,ztown:MAPS.ztown,zyard:{n:'Промзона',em:'🏗️'}},ZKEYS=Object.keys(ZMAPS);
const isZ=m=>!!ZMAPS[m];
// The bidirectional streetcar has its own straight, reserved line, with two
// platform stops. Its position and velocity derive from the match clock.
const TOWN_TRAM={x:4.3,a:28,b:47,dwell:3,travel:10,half:2.8,r:1.32};
function tramPose(t){
  const q=TOWN_TRAM,D=q.dwell,L=q.travel,period=2*(D+L),phase=((t%period)+period)%period;
  if(phase<D)return {z:q.b,v:0,station:1};
  if(phase<D+L){const u=(phase-D)/L,e=u*u*(3-2*u);return {z:q.b+(q.a-q.b)*e,v:(q.a-q.b)*6*u*(1-u)/L,station:-1}}
  if(phase<2*D+L)return {z:q.a,v:0,station:0};
  const u=(phase-2*D-L)/L,e=u*u*(3-2*u);return {z:q.a+(q.b-q.a)*e,v:(q.b-q.a)*6*u*(1-u)/L,station:-1}
}
const tramLane=(x,z,pad=0)=>Math.abs(x-TOWN_TRAM.x)<TOWN_TRAM.r+pad&&z>TOWN_TRAM.a-TOWN_TRAM.half-TOWN_TRAM.r-pad&&z<TOWN_TRAM.b+TOWN_TRAM.half+TOWN_TRAM.r+pad;
function townTramUpdate(S,t){
  if(!S.tram)return;
  const T=S.tram,q=tramPose(t);T.z=q.z;T.v=q.v;T.station=q.station;
  T.g.position.set(TOWN_TRAM.x,0,q.z);
  for(const o of T.colliders){o.x=TOWN_TRAM.x;o.z=q.z+o.dz;o.vz=q.v}
}
// City evacuation: the last streetcar constantly cycles between the two
// stations. A single shared supply beacon opens briefly on each arrival.
// These are drive-over rewards, not solid objects; tram collisions are unchanged.
const TOWN109={x:-3.8,z:[TOWN_TRAM.b,TOWN_TRAM.a+6.5],radius:2.05,window:5.2};
function townSupplyPhase109(t){
  const half=TOWN_TRAM.dwell+TOWN_TRAM.travel,slot=Math.floor(Math.max(0,t)/half),u=Math.max(0,t)-slot*half;
  return {slot,u,i:slot%2,active:u<TOWN109.window,warning:u>=half-2.7,next:(slot+1)%2}
}
function townSupplyVisual109(S,t,claimed){
  const D=S.evac109;if(!D)return;
  const q=townSupplyPhase109(t),h=.5+.5*Math.sin(t*7),P=tramPose(t);
  for(let i=0;i<2;i++){
    const p=D.pads[i],ready=q.active&&i===q.i&&claimed!==q.slot,soon=q.warning&&q.next===i;
    p.g.visible=ready||soon;p.crate.visible=ready;
    p.ring.material.color.setHex(ready?0x62ffcc:0xffae46);
    p.ring.material.opacity=ready?.72+.22*h:.34+.41*h;
    p.ring.scale.setScalar(1+(.085*h));p.crate.rotation.y=.16*Math.sin(t*2);
  }
  D.signal.visible=P.station===-1||q.u>TOWN_TRAM.dwell-1.6&&q.u<TOWN_TRAM.dwell;
  D.signal.position.z=P.z;D.signal.material.opacity=.19+.26*h;
}
function townSupplyUpdate109(S,t){
  const D=S.evac109;if(!D)return;
  const q=townSupplyPhase109(t);
  if(D.slot!==q.slot){D.slot=q.slot;if(G.state==='play'&&!G.tut&&t>1)feed('🚋 Евакуація: енергія на зупинці '+(q.i===0?'НАБЕРЕЖНА':'ЦЕНТР'))}
  // Deterministic closest eligible car; no benefits for ghosts, roof cars,
  // full/active boosts, or zombies. A player can pass straight through if
  // not interested. Exposed location is outside the actual rail corridor.
  if(q.active&&D.claimed!==q.slot&&G.state==='play'&&!G.tut){
    let best=null,dist=TOWN109.radius;
    for(const c of G.cars){
      if(!c.alive||c.falling||c.air||c.y>.55||c.zombie||c.boostT>1)continue;
      const d=Math.hypot(c.x-TOWN109.x,c.z-TOWN109.z[q.i]);
      if(d<dist){best=c;dist=d}
    }
    if(best){D.claimed=q.slot;best.boostT=Math.max(best.boostT,4);
      feed('⚡ '+best.name+' забрав аварійний заряд');if(best.player){SFX.coin();flash('⚡ Запас енергії! 4 с',1.2,true)}
    }
  }
  townSupplyVisual109(S,t,D.claimed)
}
// rect: [x,z,halfW,halfD,height,style]
// A single town plan for road surface, road markings, and prop exclusion.
const TOWN110_BAYS=[[-43,-12,0],[-43,-18,0],[-43,-24,0],[43,12,0],[43,18,0],[43,24,0],[-14,43,Math.PI/2],[14,-43,Math.PI/2]];
const TOWN_ROADS110=[
 // Four entries to a real roundabout, outer boulevard and two one-way service alleys.
 {id:'west',w:10.4,pts:[[-53,0],[0,0]]},{id:'east',w:10.4,pts:[[0,0],[53,0]]},
 {id:'north',w:13,pts:[[0,-53],[0,0]]},{id:'south',w:13,pts:[[0,0],[0,53]]},
 {id:'ring',w:6.4,closed:true,pts:[[-49,-53],[49,-53],[53,-49],[53,49],[49,53],[-49,53],[-53,49],[-53,-49]]},
 {id:'west-yard',w:4.7,pts:[[-53,-34.05],[-37,-34.05],[-13,-34.05],[0,-34.05]]},
 {id:'east-yard',w:4.7,pts:[[53,34.05],[37,34.05],[13,34.05],[0,34.05]]},
 {id:'west-lane',w:5.0,pts:[[-37,-53],[-37,-34.05],[-37,0]]},
 {id:'east-lane',w:5.0,pts:[[37,53],[37,34.05],[37,0]]},
 {id:'hospital-lane',w:4.8,pts:[[34.5,-53],[34.5,0]]},
 {id:'market-lane',w:4.8,pts:[[-34.5,53],[-34.5,0]]}
];
const TOWN_ROAD_SEGS110=TOWN_ROADS110.flatMap(q=>q.pts.slice(0,q.closed?undefined:-1).map(([x,z],i)=>{const [a,b]=q.pts[(i+1)%q.pts.length];return [x,z,a,b,q.w,q.id]}));
const TOWN_ROUND110={inner:4.15,outer:10.1};
const townRoadDistance110=(x,z)=>Math.max(TOWN_ROUND110.inner-Math.hypot(x,z),Math.min(Math.hypot(x,z)-TOWN_ROUND110.outer,...TOWN_ROAD_SEGS110.map(([a,b,c,d,w])=>laneDistance(x,z,a,b,c,d)-w/2)));
const townRoadClear110=(x,z,r=0)=>townRoadDistance110(x,z)>r;
const TOWN_PLOTS110=[
 [-24,-21,23,19,'#696b56'],[-24,-42.2,23,17,'#706c59'],[24,21,23,19,'#696b56'],[24,42.2,23,17,'#706c59'],
 [23,-24,22,31,'#827d6b'],[-23,24,22,31,'#827d6b'],[43,-26,13,48,'#706956'],[-43,26,13,48,'#706956'],
 [-43,-20,8.5,24,'#76796e'],[43,20,8.5,24,'#76796e']
];
const YARD_AISLES=[[-5.65,3.8,-5.65,10.4],[5.65,3.8,5.65,10.4],[-11.35,-3.8,-11.35,-9.6],[11.35,-3.8,11.35,-9.6]];
const ZD=(()=>{const T=[],rot=(p,k)=>{let [x,z]=p;for(let i=0;i<k;i++)[x,z]=[z,-x];return [x,z]};
  // DEAD CITY 110: two roof runs plus two different service districts.
  // The collision footprints are the plan. No scenery extends into the road.
  const tw=[],tr=[[-25,-5.7,Math.PI,5.6,6,2.85],[25,5.7,0,5.6,6,2.85],
    [6.9,-25,Math.PI/2,5.6,6,2.85],[-6.9,25,-Math.PI/2,5.6,6,2.85]];
  // Two industrial roof runs, hospital and market service ramps. Moving
  // launch toes outside the through streets removes blocked intersections.
  T.push([-25,-24,7,7,3.8,'b','jump',Math.PI,'depot'],
    [-25,-42.1,7,5,3.4,'b','land',Math.PI,'warehouse'],
    [25,24,7,7,3.8,'b','jump',0,'garage'],
    [25,42.1,7,5,3.4,'b','land',0,'terminal'],
    [24,-25,7,10,3.45,'b','pad',Math.PI/2,'hospital'],
    [-24,25,7,10,3.45,'b','pad',-Math.PI/2,'market'],
    [43,-39,4.7,8,4.6,'b','pad',0,'apartments'],
    [-43,39,4.7,8,4.6,'b','pad',Math.PI,'apartments'],
    [43,-14,4.7,6,3.1,'b','pad',0,'cinema'],
    [-43,14,4.7,6,3.1,'b','pad',Math.PI,'station']);
  const islands=[[0,0,3.1,'metro'],
    [-13,-14,1.8,'tree'],[13,14,1.8,'tree'],[-13,14,1.5,'kiosk'],[13,-14,1.5,'kiosk'],
    [-44,-40,2.1,'rubble'],[44,40,2.1,'rubble'],[-45,-7.7,1.35,'tree'],[45,7.7,1.35,'tree'],
    [-18,47,1.35,'tree'],[18,-47,1.35,'tree'],[16,42,1.6,'kiosk'],[-16,-42,1.6,'kiosk']];
  const Y=[[-12,-19,7.5,5,6,'w'],[12,19,7.5,5,6,'w']];
  for(const x of [-11.3,0,11.3])Y.push([x,7,3,1.2,x?2.6:5.2,'c']);for(const x of [-17,-5.7,5.7,17])Y.push([x,-7,3,1.2,(x>0)?2.6:5.2,'c']);
  Y.push([-25,6,1.2,3,2.6,'c'],[25,-6,1.2,3,5.2,'c'],[-26,-26,3,1.2,2.6,'c'],[26,26,3,1.2,2.6,'c'],[22,-24,1.2,3,5.2,'c'],[-22,24,1.2,3,5.2,'c'],[2,-25,3,1.2,2.6,'c'],[-2,25,3,1.2,2.6,'c']);
  return {
   ztown:{rects:T,walls:tw,ramps:tr,tele:[[-51,-51],[51,51],[51,-51],[-51,51],[0,-49],[0,49],[-49,0],[49,0]],fire:[[-47,-45,1.15,1],[47,45,1.15,1],[-11,36,1.1],[11,-36,1.1]],obst:islands},
   zyard:{rects:Y,walls:[[-6,-14,6,-14],[-30,14,-20,14],[20,-12,30,-12]],ramps:[[0,3.2,0,4.2,3,1.2],[0,-3.2,Math.PI,4.2,3,1.2],[-10,-10.6,Math.PI,4.2,3,1.2],[10,10.6,0,4.2,3,1.2]],
     tele:[[-ZR,-ZR],[ZR,ZR],[ZR,-ZR],[-ZR,ZR],[-ZR,0],[ZR,0]],fire:[[-20,0,1.3,1],[20,0,1.3,1],[0,-20,1.2,0],[0,20,1.2,0]],obst:[[-4,-1,.7],[4,-1,.7],[-4,1,.7],[4,1,.7]]}}})();
// The crypts and raised burial plots share their footprints with collision and spawn checks.
// Half-turn symmetry keeps the routes to both flags equivalent.
// Every footprint feeds the scenery, spawn checks, wall builder and bot routing.
const memorials=[
 [-29,-29,4.55,4.45,0,'chapel'],[-12,-32,5.1,2.7,0,'grove'],
 [10,-31,2.1,4.6,0,'ruin'],[28,-28,3.8,3.8,0,'bell'],
 [-33,-12,2.6,5.2,0,'grove'],[-20,-14,2.25,2.25,0,'obelisk'],
 [-10,-10,2.35,3.9,0,'vault'],[12,-12,4.6,2.55,0,'grove'],
 [25,-10,2.05,5.35,0,'ruin'],[35,-7,1.9,1.9,0,'obelisk'],
 [7,-22,2.5,1.45,0,'vault'],[-9,-23,3.25,1.45,0,'ruin']
];
const twin=items=>items.concat(items.map(([x,z,...rest])=>[-x,-z,...rest]));
ZD.grave={rects:twin(memorials),walls:[],obst:[],
 tele:[[-38,-38],[38,38],[-38,38],[38,-38],[-20,-23],[20,23],[19,-20],[-19,20]],
 fire:twin([[-30,-20,1.17,0],[17,-28,1.18,0],[-19,-4.5,1.26,0]]),
 ramps:[[0,16,Math.PI,4,3.4,1.15],[0,-16,0,4,3.4,1.15],[-25,0,Math.PI/2,4.3,4,1.28],[25,0,-Math.PI/2,4.3,4,1.28]]};
// Each pair of patrols sweeps a clear segment of an alley in both halves.
const churchWalk=[
 [-38,-30,-38,-9],[-30,-38,-5,-38],[6,-38,30,-38],[37,-29,37,-13],
 [-21,-34,-21,-27],[-26,-17,-26,-6],[-15,-18,-15,-7],[5,-17,16,-17],
 [20,-15,20,-7],[31,-19,31,-6],[-4,-27,-4,-12],[4,-34,4,-26]
];

LIGHTS.grave=[0xb7d4ff,0x6d7b8d,1.18,0xc3d7ff,.72];FOGS.grave=0x465a6e;GRADE.grave=[[0,.015,.045],[.01,.018,.02]];
for(const k of ZKEYS){const d=ZD[k];FEAT[k]={sc:0,z:1,tele:d.tele,fire:d.fire,ramps:d.ramps,obst:d.obst,pend:[],walls:d.walls,rects:d.rects}}
LIGHTS.ztown=[0xb3cce4,0x60666c,.85,0xffd5b5,1.22];LIGHTS.zyard=[0xd8c8a8,0x3a3020,.55,0xffd8a8,1.0];
FOGS.ztown=0x9b8272;FOGS.zyard=0x6a5a48;GRADE.ztown=[[-.012,.003,.035],[.033,.017,-.008]];GRADE.zyard=[[.02,0,-.01],[.04,.015,-.03]];
const zIn=(x,z,pad)=>{const f=FEAT[MP&&MP.map];if(!f||!f.rects)return false;for(const r of f.rects)if(Math.abs(x-r[0])<r[2]+pad&&Math.abs(z-r[1])<r[3]+pad)return true;return false};
// bots: steer around buildings and barriers instead of pushing into them
function zAvoid(c,ix,iz){return [ix,iz]} // folded into botAvoid (all maps)
// bots steer around walls, obstacles, heavy props and arena rims; a bot that is stuck backs off and turns away
function botAvoid(c,ix,iz,dt){if(c.roof||!MP||!G)return [ix,iz];let ax=0,az=0;const zm=isZ(MP.map),look=zm?2.4:2,big=zm?2.3:1.6;let px=c.x+ix*look,pz=c.z+iz*look;
  const push=(qx,qz,r,ux,uz,w)=>{const dx=px-qx,dz=pz-qz,d=Math.hypot(dx,dz)||1,R=r+big;if(d>=R)return;const s=(R-d)/R*(w||1);ax+=dx/d*s*2.2;az+=dz/d*s*2.2;
    if(ux!=null){const l=Math.hypot(ux,uz)||1,t=(ux*ix+uz*iz)>=0?1:-1;ax+=ux/l*t*s*1.6;az+=uz/l*t*s*1.6}else{const t=(dz*ix-dx*iz)>=0?1:-1;ax+=-dz/d*t*s*.9;az+=dx/d*t*s*.9}};
  for(const w of (MP.walls.length>=SPATIAL_MIN102?spatialNear102(MP,'walls',px,pz,big):MP.walls)){if(!w.on)continue;const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((px-w.x1)*ux+(pz-w.z1)*uz)/L2,0,1);push(w.x1+ux*q,w.z1+uz*q,w.r,ux,uz)}
  for(const o of (MP.map!=='toys'&&MP.obst.length>=SPATIAL_MIN102?spatialNear102(MP,'obst',px,pz,big):MP.obst))if(o.on!==false)push(o.x,o.z,o.r);
  if(MP.pin)for(const b of MP.pin.bumps)push(b.x,b.z,b.r+.4,null,null,1.2);
  if(MP.spin)push(0,0,MP.spin.hl*.55,null,null,Math.abs(MP.spin.wNow)>Math.abs(MP.spin.w0)*1.4?1:.5);
  if(MP.props)for(const p of MP.props)if(!p.dead&&!p.fall&&p.m>=.6)push(p.x,p.z,p.r,null,null,.7);
  if(MP.lab&&c.ai&&LNAV.N.length){[ix,iz]=labSteer(c,ix,iz,dt);px=c.x+ix*look;pz=c.z+iz*look}
  if(MP.haz&&!c.kPass)for(const h of MP.haz)if(h.on){const d=h.d(px,pz);if(d<1.6){const e=.3,gx=h.d(px+e,pz)-h.d(px-e,pz),gz=h.d(px,pz+e)-h.d(px,pz-e),gl=Math.hypot(gx,gz)||1,s=(1.6-d)/1.6*1.3;ax+=gx/gl*s*2.2;az+=gz/gl*s*2.2}}
  if(G.mode==='bomb'){const d=Math.hypot(px,pz),R=G.Rw-2.2;if(d>R){const s=Math.min(1.5,(d-R)/2);ax-=px/d*s*2;az-=pz/d*s*2}}
  if(G.mode==='soccer'){const X=F.W-1.6,Z=F.L-1.2;if(Math.abs(px)>X){ax-=Math.sign(px)*(Math.abs(px)-X)*.8}if(Math.abs(pz)>Z&&Math.abs(px)>F.GH){az-=Math.sign(pz)*(Math.abs(pz)-Z)*.8}}
  const x=ix+ax,z=iz+az,l=Math.hypot(x,z)||1,mag=Math.min(1,Math.hypot(ix,iz));return [x/l*mag,z/l*mag]}




// City 114: compact, believable utility hardware within the unchanged collision discs.
function roofVents(g){
  g.add(fitting('roof114HVAC',part=>{
    const shell=0x9aa7ad,edge=0x536571,dark=0x364750;
    part(cyl(1.02,1.04,.23,12),edge,0,.115,0);
    part(box(1.48,.57,.91),shell,0,.51,-.14);
    part(box(1.5,.075,.94),edge,0,.84,-.14);
    for(let i=0;i<8;i++){const x=-.60+i*.17;part(box(.10,.29,.04),dark,x,.52,-.61);part(box(.10,.26,.04),dark,x,.52,.33)}
    // two short bent conduits terminate on the common footprint.
    for(const x of [-.61,.61]){part(cyl(.13,.13,.5,10),shell,x,.48,.56);part(cyl(.19,.19,.12,10),edge,x,.28,.56)}
    part(cyl(.53,.53,.14,18),edge,0,.93,-.14);
    part(cyl(.44,.44,.03,18),dark,0,1.009,-.14);
    for(const x of [-.62,.62])for(const z of [-.48,.24])part(cyl(.044,.044,.035,6),dark,x,.90,z);
  }));
  const fan=fitting('roof114HVACFan',part=>{
    for(let i=0;i<3;i++)part(box(.09,.024,.72),0xadb8ba,0,0,0,0,i*Math.PI/3);
    part(cyl(.10,.10,.045,10),0x52636c,0,.01,0)
  });fan.position.set(0,1.04,-.14);g.add(fan);
  mapAnim.push(t=>{if(mapEffectVisible(g)){fan.rotation.y=t*11;if(Math.random()<.028)puff(g.position.x,1.19,g.position.z-.08,.37,false)}})
}
function roofPlanter(g){
  const pots=fitting('roof114Planter',part=>{
    part(cyl(1.02,1.04,.64,10),0x738780,0,.32,0);part(cyl(1.08,1.08,.14,10),0xb2b9a2,0,.68,0);
    part(cyl(.92,.92,.035,10),0x4d4838,0,.76,0);part(cyl(.085,.12,.87,8),0x69543a,0,1.16,0);
    for(const i of [-1,1])part(box(.10,.05,.80),0x435a53,i*.55,.08,0)
  });g.add(pots);
  // Canopy has an airy silhouette; base/branches stay within the 1.4m
  // world collider when this planter is scaled by the existing 1.25.
  for(const [x,y,z,r] of [[0,1.83,0,.51],[.17,2.1,.07,.37],[-.12,1.69,-.21,.29],[.46,.92,.40,.22],[-.47,.94,-.44,.22],[-.47,.92,.42,.18],[.46,.92,-.42,.19]]){
    const h=shrub(r);h.position.set(x,y,z);g.add(h)
  }
}
function roofAir114(g){
  g.add(fitting('roof114Air',part=>{
    const edge=0x566776,shell=0xa9b8c0,dark=0x394b59;
    part(cyl(.94,.96,.20,12),edge,0,.10,0);part(cyl(.78,.87,.80,12),shell,0,.57,0);
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2;part(box(.22,.37,.025),dark,.79*Math.sin(a),.59,.79*Math.cos(a),0,a)}
    part(cyl(.79,.79,.095,16),edge,0,1.01,0);part(cyl(.63,.63,.035,16),dark,0,1.07,0);
    for(const r of [.22,.42,.61])part(new THREE.TorusGeometry(r,.018,4,20),0x8e9da5,0,1.12,0,Math.PI/2);
    for(let i=0;i<5;i++)part(box(1.19,.018,.024),0x8798a0,0,1.13,0,0,i*Math.PI/5);
  }));
  const blade=fitting('roof114AirFan',part=>{for(let i=0;i<3;i++)part(box(.09,.025,1.12),0xadb8bd,0,0,0,0,i*Math.PI/3);part(cyl(.13,.13,.09,10),0x71838c,0,.015,0)});
  blade.position.y=1.095;g.add(blade);mapAnim.push(t=>{if(mapEffectVisible(g))blade.rotation.y=t*11})
}
// crater cover: cluster of hexagonal basalt columns with glowing lava seams
function basaltCluster(g){const m1=cg('basM1',()=>std(0x6a5450,{roughness:.85,flatShading:true})),m2=cg('basM2',()=>std(0x8a6c60,{roughness:.8,flatShading:true})),
  hot=cg('basHot',()=>new THREE.MeshBasicMaterial({color:0xff7a1a}));
  const C=[[0,0,.62,2.3],[.8,.35,.5,1.5],[-.7,.5,.5,1.8],[.25,-.8,.48,1.2],[-.55,-.55,.42,.9],[.75,-.5,.36,.7]];
  for(const [x,z,r,h] of C){const c=new THREE.Mesh(cyl(r,r*1.06,h,6),h>1.4?m1:m2);c.position.set(x,h/2,z);c.rotation.y=rnd(0,1);c.castShadow=true;c.receiveShadow=true;g.add(c);
    const cap=new THREE.Mesh(cyl(r*.9,r,.08,6),cg('basCap',()=>std(0xff8a3a,{emissive:0xff4a10,emissiveIntensity:.9,flatShading:true})));cap.position.set(x,h+.04,z);cap.rotation.y=c.rotation.y;g.add(cap)}
  for(let k=0;k<3;k++){const sm=new THREE.Mesh(box(.09,rnd(.8,1.6),.09),hot);const a=k*2.1+rnd(0,.5);sm.position.set(Math.sin(a)*.72,.6,Math.cos(a)*.72);sm.rotation.z=rnd(-.3,.3);g.add(sm)}
  const gl=new THREE.Sprite(cg('basGlow',()=>GLOW.red.clone()));gl.scale.setScalar(3.4);gl.position.y=.25;g.add(gl);
  const pts=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),cg('basBlob',()=>new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,color:0x0a0606,opacity:.6})));pts.scale.set(3.4,1,3.4);pts.position.y=.02;pts.renderOrder=-1;g.add(pts);
  mapAnim.push(t=>{gl.material.opacity=.7+Math.sin(t*2.2+g.position.x)*.25})}
// beach cover: sand castle with towers, flags and a moat ring
function sandCastle(g){const sm=cg('sandC',()=>std(0xe0bc7c,{roughness:1})),dk=cg('sandD',()=>std(0xc9a064,{roughness:1}));
  const base=new THREE.Mesh(cyl(.95,1.05,.45,10),dk);base.position.y=.22;base.castShadow=base.receiveShadow=true;g.add(base);
  const keep=new THREE.Mesh(box(.9,.8,.9),sm);keep.position.y=.85;keep.castShadow=true;g.add(keep);
  for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4,x=Math.sin(a)*.62,z=Math.cos(a)*.62;
    const t=new THREE.Mesh(cyl(.24,.28,1.1,8),sm);t.position.set(x,.75,z);t.castShadow=true;g.add(t);
    const c=new THREE.Mesh(new THREE.ConeGeometry(.3,.4,8),dk);c.position.set(x,1.5,z);g.add(c)}
  for(let k=0;k<4;k++){const b=new THREE.Mesh(box(.16,.14,.16),sm);b.position.set((k%2?.3:-.3),1.32,(k>1?.3:-.3));g.add(b)}
  const pole=new THREE.Mesh(cyl(.02,.02,.7,5),MAT.dark);pole.position.set(0,1.6,0);g.add(pole);
  const fl=new THREE.Mesh(box(.32,.2,.02),cg('flagR',()=>std(0xff3b5c)));fl.position.set(.17,1.85,0);g.add(fl);
  mapAnim.push(t=>{fl.rotation.y=Math.sin(t*3+g.position.x)*.4});
  const shell=new THREE.Mesh(new THREE.SphereGeometry(.12,8,5,0,Math.PI*2,0,Math.PI/2),cg('shellM',()=>std(0xffc0b0)));shell.scale.set(1,.5,1.3);shell.position.set(.7,.45,.45);g.add(shell)}
const PB={W:14,top:-20,bot:20,fz:13,bump:[[-6.4,-9.6,1.36],[6.4,-9.6,1.36],[0,-13.5,1.32],[-4.3,-2.8,1.16],[4.3,-2.8,1.16],[0,4.65,1.23]],sling:[[-8.6,10.5,-.62],[8.6,10.5,.62]]};
const pbGap=k=>G?.arenaZone109&&G.map==='pinball'?6:3.85+(1-k)/.75*4;

const mapGroups={crater:derbyArena};
const mapAnim=[];   // per-frame decor animations
// Camera-dependent cadence is restricted to opted-in ornamental animations.
// Construction scans call the original routines immediately, so merge/bake
// discovery still sees moving parts. Physics, warnings and replay never use
// a coarse clock. Deferred callbacks see the FINAL camera of this frame.
const decorDeferred=[],decorCadenceFrustum=new THREE.Frustum(),
  decorCadenceMatrix=new THREE.Matrix4(),decorCadenceSphere=new THREE.Sphere(),
  decorCadencePoint=new THREE.Vector3(),decorCadenceState=new WeakMap();
let decorCollect=false,decorCadenceActive=false,decorFocalPx=0,decorContext=null,decorEpoch=0;
function decorAfterCamera(fn,owner){
  function callback(t,dt){if(decorCollect){if(!owner||owner.visible)decorDeferred.push(callback)}else fn(t,dt)}
  return callback
}
function decorMapAnim(t,dt){
  decorDeferred.length=0;decorCollect=true;
  try{for(const f of mapAnim)f(t,dt)}finally{decorCollect=false}
}
function decorFlush(t,dt){
  if(!decorDeferred.length)return;
  // Only gameplay: no reduced rate when looking at showroom props or replays.
  const context=G&&!RP.play&&G.state==='play'?G:null;
  if(context!==decorContext){decorContext=context;decorEpoch++}
  decorCadenceActive=!!context;
  if(decorCadenceActive){
    cam.updateMatrixWorld(true);
    decorCadenceMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    decorCadenceFrustum.setFromProjectionMatrix(decorCadenceMatrix);
    decorFocalPx=innerHeight*Math.abs(cam.projectionMatrix.elements[5])*.5;
  }
  try{for(const f of decorDeferred)f(t,dt)}
  finally{decorCadenceActive=false;decorDeferred.length=0}
}
function decorCadence(o,t,x,y,z,bound,detail){
  // The fixed bound includes the complete motion path. A stale cosmetic
  // position cannot become visible while the conservative bound is offscreen.
  if(!decorCadenceActive)return true;
  let q=decorCadenceState.get(o);
  if(!q){q={next:0,band:-1,epoch:-1};decorCadenceState.set(o,q)}
  const fresh=q.epoch!==decorEpoch;
  decorCadenceSphere.center.set(x,y,z);
  decorCadenceSphere.radius=bound+2;
  if(!decorCadenceFrustum.intersectsSphere(decorCadenceSphere)){
    q.band=-1;q.epoch=decorEpoch;return false
  }
  // Estimate maximum projected size using the near face of the movement bound.
  decorCadencePoint.copy(decorCadenceSphere.center).applyMatrix4(cam.matrixWorldInverse);
  const px=2*detail*decorFocalPx/Math.max(.5,-decorCadencePoint.z-bound);
  // 20% hysteresis and immediate refresh when an object becomes larger/visible.
  const a=q.band===0?48:60,b=q.band<=1?22:28;
  const band=px>=a?0:px>=b?1:2;
  if(fresh||band<q.band||q.band<0||band===0||t+1e-6>=q.next||t<q.next-.3){
    q.band=band;q.next=t+(band===1?1/30:band===2?1/15:0);q.epoch=decorEpoch;return true
  }
  q.band=band;q.epoch=decorEpoch;return false
}
const GLSL_NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+17.3));float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return vec2(d1,d2);}`;
const VS_WORLD=`varying vec2 vW;varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
// molten lava: slowly flowing crust plates with glowing seams
const lavaU={uT:{value:0}};
const lavaMat=new THREE.ShaderMaterial({uniforms:lavaU,vertexShader:VS_WORLD,fragmentShader:`uniform float uT;varying vec2 vW;varying vec3 vP;${GLSL_NOISE}
 void main(){vec2 p=vW*.09;vec2 w=vec2(fbm(p+uT*.05),fbm(p+vec2(5.2,1.3)-uT*.04));p+=w*1.6+vec2(uT*.03,uT*.02);
  vec2 c=cell(p*1.6);float seam=smoothstep(.18,.0,c.y-c.x);float heat=fbm(p*2.5-uT*.15);
  float crust=smoothstep(.35,.75,heat)*(1.-seam);float pulse=.85+.15*sin(uT*2.+fbm(p*3.)*6.);
  vec3 hot=vec3(1.,.82,.35),mid=vec3(1.,.36,.04),dark=vec3(.18,.05,.03);
  vec3 col=mix(mid,hot,seam*pulse);col=mix(col,dark,crust*.85);col+=hot*pow(seam,3.)*.6;
  float d=length(vP.xz);col*=mix(1.15,.85,smoothstep(20.,70.,d));gl_FragColor=vec4(col,1.);}`});
// water: waves, glints, shore foam, depth tint (beach: elliptic island; river: flowing)
function waterMat(kind){const u={uT:{value:0},uA:{value:19},uB:{value:15}};
  const m=new THREE.ShaderMaterial({uniforms:u,transparent:true,vertexShader:VS_WORLD,fragmentShader:`uniform float uT,uA,uB;varying vec2 vW;varying vec3 vP;${GLSL_NOISE}
   void main(){vec2 p=vW${kind==='river'?'*.35':''};${kind==='river'?'p.x+=uT*1.2;':''}
    float n1=fbm(p*.18+vec2(uT*.08,uT*.05)),n2=fbm(p*.35-vec2(uT*.06,-uT*.09));float h=n1*.6+n2*.4;
    float ex=fbm((p+.7)*.18+vec2(uT*.08,uT*.05))*.6+fbm((p+.7)*.35-vec2(uT*.06,-uT*.09))*.4;float ez=fbm((p+vec2(0,.7))*.18+vec2(uT*.08,uT*.05))*.6+fbm((p+vec2(0,.7))*.35-vec2(uT*.06,-uT*.09))*.4;
    vec3 nrm=normalize(vec3((h-ex)*6.,1.,(h-ez)*6.));vec3 V=normalize(cameraPosition-vP);vec3 L=normalize(vec3(-.5,.8,.35));
    float spec=pow(max(dot(reflect(-L,nrm),V),0.),140.)*.9;float fres=pow(1.-max(dot(nrm,V),0.),3.);
    ${kind==='river'?'float shore=0.;float depth=.9;':'vec2 qn=vec2(vW.x/uA,vW.y/uB);float qt=atan(qn.y,qn.x);float q=length(qn)/(1.+.11*sin(2.*qt+.7)+.08*cos(3.*qt-.4)+.05*sin(5.*qt+1.3));float shore=1.-smoothstep(1.08,1.5,q);float depth=smoothstep(1.1,2.6,q);'}
    vec3 shallow=${kind==='river'?'vec3(.18,.34,.36),deep=vec3(.1,.25,.28)':'vec3(.19,.74,.66),deep=vec3(.022,.18,.31)'};vec3 col=mix(shallow,deep,depth);col*=.85+h*.35;col+=vec3(.7,.85,1.)*fres*.25;
    float caust=pow(1.-cell(p*.45+uT*.15).x,8.)*(1.-depth)*.16;col+=caust;
    ${kind==='river'?'':'float foamLine=(1.-smoothstep(.005,.057,abs(q-1.10-.03*sin(uT*1.3)-.15*(n1-.5))))*smoothstep(.22,.74,n2)+shore*smoothstep(.55,.75,n2)*.6;col=mix(col,vec3(1.),clamp(foamLine,0.,1.)*.85);'}
    float chop=vn(p*vec2(4.,15.)+vec2(.6,-.9)*uT);
    col=mix(col,vec3(.68,.77,.8),.07+fres*.28);
    col+=(chop-.5)*.064+spec*(.4+chop);gl_FragColor=vec4(col,.94);}`});m.userData.u=u;return m}
function flock(group,n,col,cx,cz,R,y,sz){const wm=new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide});
  const wg=cg('wing',()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.25, 0,0,.25, 1,0,0],3));g.computeVertexNormals();return g});
  for(let i=0;i<n;i++){const b=new THREE.Group();b.scale.setScalar(sz);group.add(b);const body=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6).scale(1,.8,2.2),wm);b.add(body);
    const L=new THREE.Mesh(wg,wm),Rw=new THREE.Mesh(wg,wm);Rw.scale.x=-1;b.add(L,Rw);const ph=Math.random()*7,rr=R*(.6+Math.random()*.5),sp=(.15+Math.random()*.1)*(i%2?1:-1),hy=y+Math.random()*4;
    mapAnim.push(t=>{if(!group.visible)return;const a=t*sp+ph;b.position.set(cx+Math.sin(a)*rr,hy+Math.sin(t*.7+ph)*1.2,cz+Math.cos(a)*rr);b.rotation.y=a+(sp>0?Math.PI/2:-Math.PI/2);
      const f=Math.sin(t*9+ph)*.7;L.rotation.z=f;Rw.rotation.z=-f})}}
// ---------- CRATER: lava lake and volcanic walls ----------
{const g=derbyArena;
 const lavaTex=canvasTex(256,256,(x)=>{x.fillStyle='#d83400';x.fillRect(0,0,256,256);
   for(let i=0;i<70;i++){const gr=x.createRadialGradient(0,0,0,0,0,1);const px=Math.random()*256,py=Math.random()*256,r=8+Math.random()*30;
     gr.addColorStop(0,Math.random()<.5?'rgba(255,230,90,.9)':'rgba(255,150,20,.8)');gr.addColorStop(1,'rgba(255,90,0,0)');
     for(const ox of [-256,0,256])for(const oy of [-256,0,256]){x.save();x.translate(px+ox,py+oy);x.scale(r,r*.7);x.fillStyle=gr;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}}
   x.strokeStyle='rgba(60,10,0,.55)';x.lineWidth=5;for(let i=0;i<30;i++){const pts=[[Math.random()*256,Math.random()*256]];for(let k=0;k<5;k++){const q=pts[pts.length-1];pts.push([q[0]+rnd(-25,25),q[1]+rnd(-25,25)])}
     for(const ox of [-256,0,256])for(const oy of [-256,0,256]){x.beginPath();pts.forEach(([u,v],j)=>j?x.lineTo(u+ox,v+oy):x.moveTo(u+ox,v+oy));x.stroke()}}});
 lavaTex.wrapS=lavaTex.wrapT=THREE.RepeatWrapping;lavaTex.repeat.set(16,16);
 const lava=new THREE.Mesh(new THREE.PlaneGeometry(260,260),lavaMat);lava.rotation.x=-Math.PI/2;lava.position.y=-9;g.add(lava);
 // glowing rim where the rock column enters the lava
 const rim=new THREE.Mesh(new THREE.RingGeometry(R0*.5,R0*1.25,64),new THREE.MeshBasicMaterial({map:glowTex,color:0xffe070,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
 rim.rotation.x=-Math.PI/2;rim.position.y=-8.8;g.add(rim);
 const under=new THREE.PointLight(0xff5a10,1.6,60,1.6);under.position.set(0,-6,0);g.add(under);
 // crater walls: jagged basalt ring with glowing seams
 const rockM=std(0x3a2a2c,{roughness:1}),rockM2=std(0x4d3634,{roughness:1}),seamM=new THREE.MeshBasicMaterial({color:0xff6a10});
 for(let i=0;i<34;i++){const a=i/34*Math.PI*2+rnd(-.05,.05),d=rnd(44,56),h=rnd(18,34),r=rnd(7,11);
   const m=new THREE.Mesh(strata(r,h,i),vcMat("basaltWall",{roughness:1,color:0x493934,flatShading:true}));m.position.set(Math.sin(a)*d,-9+h/2-2,Math.cos(a)*d);m.rotation.y=rnd(0,6);m.scale.x=rnd(.8,1.3);g.add(m);
   if(i%3===0){const sm=new THREE.Mesh(box(.5,h*.7,.5),seamM);sm.position.set(Math.sin(a)*(d-r*.55),-9+h*.35,Math.cos(a)*(d-r*.55));sm.rotation.set(rnd(-.2,.2),0,rnd(-.25,.25));g.add(sm)}}
 // basalt pillars and rocks sticking out of the lava
 for(let i=0;i<16;i++){const a=rnd(0,7),d=rnd(R0+5,40),h=rnd(2,7);const p=new THREE.Mesh(cyl(rnd(.8,2),rnd(1.5,3),h,6),i%2?rockM:rockM2);p.position.set(Math.sin(a)*d,-9+h/2-.5,Math.cos(a)*d);p.rotation.y=rnd(0,6);g.add(p);
   const gl=new THREE.Sprite(GLOW.red);gl.position.set(p.position.x,-8.6,p.position.z);gl.scale.setScalar(5);g.add(gl)}
 // lava bubbles
 const bubM=std(0xffb030,{emissive:0xff5a00,emissiveIntensity:.8}),bubs=[];
 for(let i=0;i<14;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),bubM);b.userData={x:0,z:0,t:rnd(0,3),T:rnd(1.5,3)};g.add(b);bubs.push(b)}
 // embers rising and smoke
 const emM=new THREE.SpriteMaterial({map:glowTex,color:0xffa040,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),ems=[];
 for(let i=0;i<60;i++){const e=new THREE.Sprite(emM);e.scale.setScalar(rnd(.25,.6));e.userData={a:rnd(0,7),d:rnd(R0+1,45),y:rnd(-9,12),v:rnd(1.5,4)};g.add(e);ems.push(e)}
 const smM=new THREE.SpriteMaterial({map:glowTex,color:0x2a1a1a,transparent:true,opacity:.35,depthWrite:false}),sms=[];
 for(let i=0;i<14;i++){const s=new THREE.Sprite(smM);s.userData={a:i/14*Math.PI*2,d:rnd(40,52),y:rnd(0,20)};g.add(s);sms.push(s)}
 mapAnim.push((t,dt)=>{if(!g.visible)return;dt=dt||.016;lavaU.uT.value=t;under.intensity=1.5+Math.sin(t*2.3)*.25+Math.sin(t*5.1)*.1;
   for(const b of bubs){const u=b.userData;u.t+=dt;if(u.t>u.T){u.t=0;const a=rnd(0,7),d=rnd(R0+2,42);u.x=Math.sin(a)*d;u.z=Math.cos(a)*d;u.s=rnd(.4,1.2)}
     const q=u.t/u.T;b.position.set(u.x,-9,u.z);b.scale.setScalar((u.s||.8)*Math.sin(q*Math.PI)*(q<.9?1:0))}
   for(const e of ems){const u=e.userData;u.y+=u.v*dt;if(u.y>14){u.y=-9;u.a=rnd(0,7);u.d=rnd(R0+1,45)}u.a+=dt*.05;e.position.set(Math.sin(u.a)*u.d,u.y,Math.cos(u.a)*u.d);e.material.opacity=1}
   for(const s of sms){const u=s.userData;u.y+=dt*1.2;if(u.y>26)u.y=0;const k=u.y/26;s.position.set(Math.sin(u.a)*u.d,8+u.y,Math.cos(u.a)*u.d);s.scale.setScalar(6+k*14)}});
}
function blotch(x,w,h,n,cols,rmin,rmax){for(let i=0;i<n;i++){const px=Math.random()*w,py=Math.random()*h,r=rmin+Math.random()*(rmax-rmin),g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,cols[i%cols.length]);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}}
function texNoise(x,w,h,n,a){for(let i=0;i<n;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${Math.random()*a})`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}}

// ---------- BEACH ----------
// the island is not round: a few harmonics give it bays and headlands (same function in the sea shader for the surf line)
const BA=25,BB=20,islF=t=>1+.11*Math.sin(2*t+.7)+.08*Math.cos(3*t-.4)+.05*Math.sin(5*t+1.3);
const islShape=(k,hole)=>{const sh=new THREE.Shape();for(let i=0;i<=120;i++){const t=i/120*Math.PI*2,f=islF(t)*k;i?sh.lineTo(f*Math.cos(t),-f*Math.sin(t)):sh.moveTo(f*Math.cos(t),-f*Math.sin(t))}
  if(hole){const h=new THREE.Path();for(let i=120;i>=0;i--){const t=i/120*Math.PI*2,f=islF(t)*hole;i<120?h.lineTo(f*Math.cos(t),-f*Math.sin(t)):h.moveTo(f*Math.cos(t),-f*Math.sin(t))}sh.holes.push(h)}return sh};
const beachTop=new THREE.Group();let beachWater=null;
{const g=new THREE.Group();scene.add(g);mapGroups.beach=g;g.add(beachTop);
 const sand=canvasTex(1024,1024,(x)=>{x.fillStyle='#e6c385';x.fillRect(0,0,1024,1024);texNoise(x,1024,1024,14000,.08);
   blotch(x,1024,1024,40,['rgba(255,240,200,.35)','rgba(200,160,100,.22)'],60,180);
   for(let i=0;i<140;i++){const y=Math.random()*1024,x0=Math.random()*1024,l=60+Math.random()*160,ph=Math.random()*6;x.strokeStyle=`rgba(170,130,80,${.12+Math.random()*.12})`;x.lineWidth=2;x.beginPath();
     for(let k=0;k<=12;k++){const u=x0+k*l/12;x.lineTo(u,y+Math.sin(k*.9+ph)*4)}x.stroke();x.strokeStyle='rgba(255,250,230,.18)';x.beginPath();for(let k=0;k<=12;k++){const u=x0+k*l/12;x.lineTo(u,y+3+Math.sin(k*.9+ph)*4)}x.stroke()}
   x.strokeStyle='rgba(140,105,60,.18)';x.lineWidth=9;x.setLineDash([6,5]);for(let i=0;i<3;i++){const a=Math.random()*6;x.beginPath();x.arc(512+rnd(-80,80),512+rnd(-80,80),200+i*90,a,a+1.6);x.stroke()}x.setLineDash([]);
   texNoise(x,1024,1024,20000,.06);
   for(let i=0;i<70;i++){x.fillStyle=['#ffffff','#f6b2a0','#e9e2d0','#c9b8a0'][i%4];x.beginPath();x.ellipse(Math.random()*1024,Math.random()*1024,3+Math.random()*4,2+Math.random()*2,Math.random()*3,0,7);x.fill()}
   x.fillStyle='rgba(90,70,40,.35)';for(let i=0;i<120;i++){x.fillRect(Math.random()*1024,Math.random()*1024,2,2)}
   // Natural wet-sand apron, concentric contours following the exact same
   // bays as the mesh and the wave shader. No second ground plane or UV drift.
   const outline=(k)=>{for(let i=0;i<=120;i++){const a=i/120*Math.PI*2,r=islF(a)*k*1024/2.7;x[i?'lineTo':'moveTo'](512+r*Math.cos(a),512+r*Math.sin(a))}};
   for(let i=0;i<12;i++){x.beginPath();outline(.83+i*.014);x.closePath();outline(1.13);x.closePath();x.fillStyle='rgba(121,82,45,.028)';x.fill('evenodd')}
   for(let i=0;i<5;i++){x.beginPath();outline(.985+i*.011);x.strokeStyle='rgba(255,235,194,.13)';x.lineWidth=1.6;x.stroke()}
   // Wind swept dry dune markings, subtle shadow/highlight pairs; these are
   // shallow sand texture marks, not a false collision-bearing raised mesh.
   const R=surfaceSeed('beach114:sand-ripples');
   for(let i=0;i<38;i++){const a=R()*Math.PI*2,r=islF(a)*(.65+.16*R())*1024/2.7,cx=512+Math.cos(a)*r,cy=512+Math.sin(a)*r;
     x.save();x.translate(cx,cy);x.rotate(a+Math.PI/2);for(let n=0;n<3;n++){const l=25+R()*30;const curve=dy=>{x.beginPath();x.moveTo(-l,n*5+dy);x.quadraticCurveTo(0,n*5+dy-5,l,n*5+dy);x.stroke()};x.strokeStyle='rgba(125,94,58,.21)';x.lineWidth=1.5;curve(0);x.strokeStyle='rgba(255,243,210,.26)';curve(2)}x.restore()}
   });
  arenaSurfaces.set('beach',sand);
 const tg=new THREE.ExtrudeGeometry(islShape(1),{depth:1.4,bevelEnabled:false,curveSegments:1});{const pa=tg.attributes.position,uv=tg.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,pa.getX(i)/2.7+.5,pa.getY(i)/2.7+.5)}
 tg.rotateX(-Math.PI/2);tg.translate(0,-1.4,0);
 const top=new THREE.Mesh(tg,[new THREE.MeshStandardMaterial({map:sand,roughness:1}),std(0xc9a46a,{flatShading:false})]);top.receiveShadow=true;beachTop.add(top);
 // A damp sloping beach connects the collision edge to the waterline.
 const bank=new THREE.BufferGeometry(),positions=[],colors=[],faces=[];
 for(let i=0;i<=120;i++){
  const t=i*Math.PI/60,r=islF(t),j=i*3;
  for(const [scale,y,tint] of [[1.000,0,0xd4b07b],[1.045+.006*Math.sin(t*17),-.32,0xc49b64],[1.109,-1.12,0x9d8a64]]){
   positions.push(r*scale*Math.cos(t),y,r*scale*Math.sin(t));
   colors.push(...new THREE.Color(tint).toArray())
  }
  if(i<120)for(const a of [j,j+1])faces.push(a,a+3,a+1,a+1,a+3,a+4)
 }
 bank.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 bank.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));bank.setIndex(faces);bank.computeVertexNormals();
 beachTop.add(new THREE.Mesh(bank,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48})));
 const foam=new THREE.Mesh(new THREE.ShapeGeometry(islShape(1.118,1.087),1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6}));foam.position.y=-.84;beachTop.add(foam);
 mapAnim.push(t=>{foam.scale.setScalar(1+Math.sin(t*1.3)*.012);foam.material.opacity=.16+Math.sin(t*1.3)*.08});
 {const towel=(c1,c2)=>canvasTex(64,128,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?c1:c2;x.fillRect(0,i*16,64,16)}x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<8;i++){x.fillRect(i*8+1,0,4,4);x.fillRect(i*8+1,124,4,4)}});
  const star=canvasTex(64,64,(x)=>{x.translate(32,32);x.fillStyle='#ff7a4a';x.beginPath();for(let i=0;i<10;i++){const r=i%2?11:30,a=i/10*Math.PI*2;x.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}x.fill();
    x.fillStyle='#ffd0a0';for(let i=0;i<5;i++){const a=i/5*Math.PI*2;for(let k=1;k<4;k++){x.beginPath();x.arc(Math.sin(a)*k*6,-Math.cos(a)*k*6,1.6,0,7);x.fill()}}});
  const flat=(tex,x,z,w,l,a)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w/BA,l/BB),new THREE.MeshLambertMaterial({map:tex,transparent:true}));m.rotation.set(-Math.PI/2,0,a);m.position.set(x/BA,.012,z/BB);m.receiveShadow=true;beachTop.add(m)};
  flat(towel('#ff3b5c','#ffffff'),-3.5,-10,1.3,2.4,.4);flat(towel('#4d7cff','#ffd23f'),11,2,1.3,2.4,-1.2);flat(towel('#3ec1d3','#ffffff'),-12,2.5,1.3,2.4,1.9);flat(towel('#7bd04f','#ff8a3d'),4,11,1.3,2.4,2.6);
  for(const [x,z,a] of [[-7,4,.3],[10,-9,1],[-14,-6,2],[15,8,.7],[1,-12,1.5],[-1,13,2.2]])flat(star,x,z,.8,.8,a);}
 const wt=canvasTex(256,256,(x)=>{x.fillStyle='#2ab7c9';x.fillRect(0,0,256,256);x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=2;
   for(let i=0;i<26;i++){const y=Math.random()*256,xx=Math.random()*256;x.beginPath();x.moveTo(xx,y);x.quadraticCurveTo(xx+14,y-5,xx+30,y);x.stroke()}});
 wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.repeat.set(30,30);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(500,500),waterMat('sea'));beachWater=water.material.userData.u;
 water.rotation.x=-Math.PI/2;water.position.y=-.9;g.add(water);mapAnim.push((t)=>{if(g.visible)beachWater.uT.value=t});
 const deep=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshBasicMaterial({color:0x0d5d7a}));deep.rotation.x=-Math.PI/2;deep.position.y=-6;g.add(deep);
 // boats, buoys, islets with parasols
 const boat=(x,z,a,col)=>{const b=new THREE.Group();b.position.set(x,-.85,z);b.rotation.y=a;g.add(b);
   const hull=new THREE.Mesh(prof('hull',[[-1.6,.0],[1.3,0],[2.0,.7],[-1.8,.7]],1.4,.05),std(0xffffff));b.add(hull);
   const deck=new THREE.Mesh(box(1.2,.08,3),std(0xb07a4a));deck.position.y=.7;b.add(deck);
   const mast=new THREE.Mesh(cyl(.05,.05,3.4,5),std(0xdddddd));mast.position.y=2.3;b.add(mast);
   const sail=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.9,-.2),new THREE.Vector3(0,3.9,-.1),new THREE.Vector3(0,1,-1.8)]),new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));b.add(sail);
   const p=Math.random()*7;mapAnim.push(t=>{b.position.y=-.85+Math.sin(t*1.3+p)*.12;b.rotation.z=Math.sin(t*1.1+p)*.06})};
 boat(-42,-14,.6,0xff3b5c);boat(44,12,-2.2,0x4d7cff);boat(10,-42,2.4,0xffd23f);
 for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.2,d=36+(i%3)*5,bu=new THREE.Mesh(new THREE.SphereGeometry(.4,10,8),std(i%2?0xff5a3c:0xffffff,{flatShading:false}));
   bu.position.set(Math.sin(a)*d,-.8,Math.cos(a)*d);g.add(bu);const p=i;mapAnim.push(decorAfterCamera(t=>{if(g.visible&&decorCadence(bu,t,bu.position.x,-.8,bu.position.z,1.3,.45))bu.position.y=-.8+Math.sin(t*2+p)*.12},g))}
 const islet=(x,z,s)=>{const i=new THREE.Mesh(new THREE.CylinderGeometry(s,s*1.15,.8,24),std(0xe6c385,{flatShading:false}));i.position.set(x,-.75,z);g.add(i);
   const pole=new THREE.Mesh(cyl(.05,.05,2,5),std(0xffffff));pole.position.set(x,.3,z);g.add(pole);
   const um=new THREE.Mesh(new THREE.ConeGeometry(1.3,.6,8),std(0xff3b5c));um.position.set(x,1.4,z);g.add(um);
   const bed=new THREE.Mesh(box(.7,.12,1.6),std(0x4d7cff));bed.position.set(x+1,-.25,z+.3);g.add(bed)};
 // Harbor lookout: a sculpted rocky headland separated by the actual sea.
 // All solid-looking scenery is strictly outside the driveable island.
 {const baseX=-36,baseZ=15,R=surfaceSeed('beach114:lookout');
  const rock=vcMat('beach114:coastalRock',{color:0x9a8b73,roughness:.91,flatShading:true});
  for(let i=0;i<5;i++){const a=2.4*i,r=1.4+R()*.9,m=new THREE.Mesh(strata(r,2.8+R()*1.5,114+i),rock);m.position.set(baseX+1.55*Math.cos(a),-.2,baseZ+1.55*Math.sin(a));g.add(m)}
  const white=std(0xece7da,{roughness:.82}), red=std(0xdb503c,{roughness:.75}),dark=std(0x243b48,{roughness:.62});
  for(let i=0;i<5;i++){const m=new THREE.Mesh(cyl(1.12-i*.105,1.22-i*.105,.88,12),i%2?red:white);m.position.set(baseX,1.8+i*.88,baseZ);g.add(m)}
  const balcony=new THREE.Mesh(cyl(1.18,1.18,.18,12),dark);balcony.position.set(baseX,6.0,baseZ);g.add(balcony);
  const glass=new THREE.Mesh(cyl(.64,.64,.78,10),std(0xffe6aa,{roughness:.35,emissive:0xd9a94c,emissiveIntensity:.42}));glass.position.set(baseX,6.52,baseZ);g.add(glass);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(1.05,.72,12),red);roof.position.set(baseX,7.19,baseZ);g.add(roof);
  const jetty=new THREE.Mesh(box(3,.28,4.4),std(0xb08a5a,{roughness:1}));jetty.position.set(baseX,-.12,baseZ-4.5);g.add(jetty);
  for(const x of [-1.22,1.22])for(const z of [-5.8,-3.3]){const post=new THREE.Mesh(cyl(.15,.16,1.1,6),dark);post.position.set(baseX+x,-.48,baseZ+z);g.add(post)}
 }
 islet(34,-32,2.5);islet(48,-6,2);
 flock(g,9,0xffffff,0,0,40,11,1.2);
}
// Terraced strata with a shared profile around each ring. The displaced perimeter
// runs through every layer so the spurs line up vertically.
function strata(r,h,seed){
 const R=surfaceSeed('rock'+seed),N=23,levels=14,pos=[],colors=[],ix=[];
 const ridge=Array.from({length:N},()=>.83+.28*R());
 for(let j=0;j<=levels;j++){
  const t=j/levels,lip=j%3===0?.89:1,band=.62+.34*R();
  for(let i=0;i<N;i++){
   const a=i*2*Math.PI/N,x=Math.cos(a),z=Math.sin(a);
   const taper=1-.39*t-.35*t**5;
   const d=r*taper*ridge[i]*lip*(.97+.08*R());
   pos.push(d*x+r*.1*t,h*(t-.5+.023*Math.sin(3*a+seed)+.015*R()),d*z);
   const c=band*(.8+.16*R()+t*.18);
   colors.push(c,c*(.94+.08*R()),c*(.87+.16*R()));
   if(j){const b=j*N+i,k=j*N+(i+1)%N;ix.push(b-N,b,k,k,k-N,b-N)}
  }
 }
 const end=pos.length/3;pos.push(0,h*.53,0);colors.push(1,.95,.8);
 for(let i=0;i<N;i++)ix.push(end,levels*N+(i+1)%N,levels*N+i);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return g
}
// Leaflets hang independently along a bent central rib. Quantise profiles for reuse.
function frondGeo(L,W,droop){
 L=Math.round(L*5)/5;droop=Math.round(droop*5)/5;
 return cg('feather'+L+':'+droop,()=>{
  const pos=[],colors=[],ix=[],R=surfaceSeed('frond'+L+droop);
  const point=(x,y,z,t)=>{pos.push(x,y,z);colors.push(t*.95,t,t*.78)};
  const Y=t=>1.45*t-(droop+1.04)*t*t;
  for(let i=0;i<=19;i++){
   const t=i/19,w=.025*(1-.8*t),j=pos.length/3;
   point(-w,Y(t),L*t,1.35);point(w,Y(t),L*t,1.35);
   if(i){const last=j-(i>2?12:2);ix.push(last,j,j+1,last,j+1,last+1)}
   if(i<2||i===19)continue;
   for(const s of [-1,1]){
    const b=pos.length/3,k=.57+R()*.68,q=W*(1.15+.45*R())*Math.sin(t*2.9),u=Y(t);
    point(0,u,L*t-.04,k*.7);point(0,u,L*t+.072,k*.7);
    point(s*q*.65,u-.11,L*t+.09,k);point(s*q*.6,u-.08,L*t+.2,k*1.1);
    point(s*q,u-.22-R()*.22,L*t+.32,k*1.4);
    ix.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4)
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return g
 })
}
const palmM={t1:std(0x856346),t2:std(0x59422e),l1:std(0x55722a,{vertexColors:true,side:THREE.DoubleSide}),l2:std(0x76923c,{vertexColors:true,side:THREE.DoubleSide}),nut:std(0x755a34)};
// Layered sprays instead of a single polygon shell for trees and shrubs.
function foliage(pine=false){return cg(pine?'spruceTips':'broadTips',()=>{
 const R=surfaceSeed(pine?'spruce':'oak'),pos=[],ix=[],col=[];
 for(let i=0;i<130;i++){
  const a=i*2.39996,t=R(),d=(pine?1-t:Math.sqrt(1-(2*t-1)**2))*(.46+.52*R());
  const x=d*Math.cos(a),z=d*Math.sin(a),y=2*t-1,b=pos.length/3;
  const w=(pine?.17:.21)*(.75+R()*.56),light=.38+.46*t+.33*R();
  for(const [u,v,k,f] of [[0,-.17,-w,.44],[-w,0,0,.79],[0,.12,0,1.06],[w,0,0,.86],[0,pine?-.19:.03,w*1.7,1.2]]){
   pos.push(x+Math.sin(a)*u+Math.cos(a)*k,y+v,z-Math.cos(a)*u+Math.sin(a)*k);
   col.push(light*f*(.77+.42*R()),light*f,light*f*.72)
  }
  ix.push(b,b+1,b+2,b,b+2,b+3,b+1,b+4,b+2,b+2,b+4,b+3)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g
})}
function shrub(r,pine=false){
 const m=new THREE.Mesh(foliage(pine),cg('spray'+pine,()=>std(pine?0x476547:0x72933e,{roughness:.89,side:THREE.DoubleSide,vertexColors:true})));
 m.userData.spray=true;m.scale.setScalar(r);m.castShadow=m.receiveShadow=true;return m
}
function palm(){const p=new THREE.Group();let y=0,x=0;const bend=rnd(.05,.1);
  for(let i=0;i<7;i++){const s=new THREE.Mesh(cyl(.2-i*.014,.24-i*.014,.66,8),i%2?palmM.t1:palmM.t2);s.position.set(x,y+.33,0);s.rotation.z=-bend*i;s.castShadow=true;p.add(s);
    const r=new THREE.Mesh(cyl(.25-i*.014,.22-i*.014,.08,8),palmM.t2);r.position.set(x+.03,y+.62,0);r.rotation.z=-bend*i;p.add(r);y+=.63;x+=bend*.6*i}
  const crown=new THREE.Group();crown.position.set(x,y,0);p.add(crown);const lm1=palmM.l1.clone(),lm2=palmM.l2.clone();lm1.transparent=lm2.transparent=true;p.userData.lm=[lm1,lm2];
  for(let i=0;i<9;i++){const l=new THREE.Mesh(frondGeo(rnd(2,2.5),.32,rnd(.4,1.4)),i%2?lm1:lm2);l.rotation.y=i/9*Math.PI*2+rnd(-.15,.15);l.rotation.x=rnd(-.45,.12);l.castShadow=true;crown.add(l)}
  for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),palmM.nut);c.position.set(Math.sin(i*1.7)*.2,-.18,Math.cos(i*1.7)*.2);crown.add(c)}
  return p}

// ---------- CITY (rooftop) ----------
const CITYS=20/17,cityTop=new THREE.Group();cityTop.scale.set(CITYS,1,CITYS);
{const g=new THREE.Group();scene.add(g);mapGroups.city=g;g.add(cityTop);
 // The artwork is authored in the same 40 x 40 m coordinates as the live physics.
 // All active deck structures below remain visually inside their original collision radii.
 const roof=canvasTex(1024,1024,(c)=>{
   const R=surfaceSeed('roof114:deck'),U=a=>(a+20)*25.6,P=25.6;
   const rect=(x,z,w,d,col)=>{c.fillStyle=col;c.fillRect(U(x-w/2),U(z-d/2),w*P,d*P)};
   const line=(a,b,color,width,dash=[])=>{c.strokeStyle=color;c.lineWidth=width*P;c.setLineDash(dash.map(d=>d*P));c.beginPath();c.moveTo(U(a[0]),U(a[1]));c.lineTo(U(b[0]),U(b[1]));c.stroke();c.setLineDash([])};
   const circ=(x,z,r,fill,stroke,width=.08)=>{c.beginPath();c.arc(U(x),U(z),r*P,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width*P;c.stroke()}};
   const label=(x,z,txt,size,col='#b8c2c6',a=0)=>{c.save();c.translate(U(x),U(z));c.rotate(a);c.fillStyle=col;c.font=`700 ${size*P}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,0);c.restore()};
   c.fillStyle='#414b55';c.fillRect(0,0,1024,1024);
   // Large weathered membrane panels with realistic seams, repaired patches and damp streaks.
   for(let z=0;z<10;z++)for(let x=0;x<8;x++){
     const v=67+R()*14|0;c.fillStyle=`rgb(${v},${v+9},${v+18})`;c.fillRect(x*128,z*102.4,128,102.4);
     c.fillStyle='#2d3640';c.fillRect(x*128,z*102.4,2,102.4);c.fillRect(x*128,z*102.4,128,2);
     if(R()<.25){c.fillStyle='#242e3880';c.fillRect(x*128+12,z*102.4+19,40+R()*64,35+R()*47)}
   }
   for(let i=0;i<130;i++){
     const x=R()*1024,z=R()*1024,r=7+R()*41,gg=c.createRadialGradient(x,z,0,x,z,r);
     gg.addColorStop(0,R()<.55?'#141c2370':'#b4bbc120');gg.addColorStop(1,'#00000000');c.fillStyle=gg;c.fillRect(x-r,z-r,r*2,r*2);
   }
   for(let i=0;i<9000;i++){c.fillStyle=R()<.52?'#c1d3df0b':'#08132016';c.fillRect(R()*1024,R()*1024,1+R()*4,1+R()*2)}
   // Drainage strip and non-barrier edge warning: no fictitious rim collision.
   for(const q of [-1,1]){
     rect(q*19.48,0,1.04,40,'#29343d');rect(0,q*19.48,40,1.04,'#29343d');
     line([q*18.6,-18.6],[q*18.6,18.6],'#cf954a',.19,[.85,.46]);line([-18.6,q*18.6],[18.6,q*18.6],'#cf954a',.19,[.85,.46]);
     for(let v=-16;v<=16;v+=4){rect(q*19.42,v,.55,1.15,'#1c252c');for(let i=-3;i<=3;i++)rect(q*19.42,v+i*.136,.46,.046,'#56626c');rect(v,q*19.42,1.15,.55,'#1c252c');for(let i=-3;i<=3;i++)rect(v+i*.136,q*19.42,.046,.46,'#56626c')}
     label(0,q*19.26,'DROP EDGE  /  70 M',.42,'#e1ba7a',q<0?0:Math.PI);
   }
   // Four real utility blocks, two planters, two stair cores and two exhausts.
   const pads=[...FEAT.city.obst,[-7,14.8,1.55,'stairs'],[7,-14.8,1.55,'stairs'],[14.6,7,.65,'exhaust'],[-14.6,-7,.65,'exhaust']];
   for(const [x,z,r,kind] of pads){
     const fill=kind==='pl'?'#465e56':'#36434d',size=(r+.25)*2;
     rect(x,z,size,size,fill);c.strokeStyle=kind==='pl'?'#769d89':'#a9b5b8';c.lineWidth=.07*P;c.setLineDash([.35*P,.22*P]);c.strokeRect(U(x-size/2),U(z-size/2),size*P,size*P);c.setLineDash([]);
     if(kind==='pl'||kind==='vt'||kind==='stairs')label(x,z+r+.55,kind==='pl'?'GREEN BAY':kind==='vt'?'HVAC':'STAIRS',.36,'#a8b8b8');
   }
   // Vent grills from the original match geometry. Paint flush frames exactly at their coordinates.
   for(const [x,z,a] of [[-17.5,-9,0],[17.5,9,0],[-10,17.5,1],[10,-17.5,1],[-17.5,5,0],[17.5,-5,0]]){rect(x,z,a?2.45:1.13,a?1.13:2.45,'#4e5860')}
   for(const [x,z] of FEAT.city.tele){circ(x,z,2.1,'#263c4b','#599ba7',.14);circ(x,z,1.83,null,'#8bcfdb',.08);label(x,z+2.55,'LINK',.47,'#88bdc2')}
   for(const [x,z,r] of FEAT.city.fire){circ(x,z,r+.27,'#563c32','#d3a268',.12);circ(x,z,r+.02,null,'#a87c50',.06);label(x,z+2.05,'EXHAUST',.41,'#dbad73')}
   // The center is the actual rotating arm hazard; the broad pale broken circle
   // and access markings attract attention without claiming helicopter safety.
   circ(0,0,5.25,'#313e46','#c39b61',.12);circ(0,0,4.7,null,'#d8dfe1',.18);circ(0,0,3.8,null,'#c89b5d',.08);
   for(let j=0;j<12;j++){const a=j*Math.PI/6;line([5.0*Math.sin(a),5.0*Math.cos(a)],[5.3*Math.sin(a),5.3*Math.cos(a)],'#d0aa72',.14)}
   label(0,0,'H',5.0,'#e6e9e9');label(0,5.77,'ROTOR ZONE',.43,'#d8bc89');label(0,-5.77,'ROTOR ZONE',.43,'#d8bc89',Math.PI);
   // Exact inward launch approaches; never guide cars over the fatal edge.
   for(const [x,z,a,w,len] of FEAT.city.ramps){
     const sign=Math.cos(a)>0?1:-1,start=z-sign*4.55;
     rect(x,(z+start)/2,w+.35,4.55,'#394e57');
     for(const q of [-1,1])line([x+q*(w/2+.18),start],[x+q*(w/2+.18),z],'#9cbbbe',.1);
     for(let i=1;i<=2;i++){const p=z-sign*(i*1.35);line([x-.74,p-sign*.46],[x,p],'#cfbe93',.17);line([x,p],[x+.74,p-sign*.46],'#cfbe93',.17)}
     label(0,start-.40*sign,'JUMP',.42,'#d8c49b',sign>0?0:Math.PI);
   }
   // Clear service loop between rotor and cover. Broken lane cues, not railings.
   for(const q of [-1,1]){
    line([q*10.9,-4.7],[q*10.9,4.7],'#9fbbbd',.07,[.55,.55]);
    const a=3.0*q;line([q*10.9-.5,a-q*.45],[q*10.9,a],'#d2dee0',.10);line([q*10.9,a],[q*10.9+.5,a-q*.45],'#d2dee0',.10);
    label(q*16.1,0,'SERVICE',.43,'#94acb3',q*Math.PI/2);
   }
 });
 // One small facade tile per architectural family; all repeat by real bay/floor size.
 const facade114=(kind)=>canvasTex(384,384,c=>{
   const R=surfaceSeed('roof114:facade'+kind),skin=['#384755','#56616b','#495650'][kind],frame=['#657582','#8b8c83','#79857b'][kind];
   c.fillStyle=skin;c.fillRect(0,0,384,384);
   for(let r=0;r<6;r++)for(let j=0;j<6;j++){
     const x=j*64,y=r*64;
     c.fillStyle='#212c36';c.fillRect(x+5,y+5,54,49);
     const night=R()<.24,colors=night?['#a48e6c','#cdb27e','#b9ac8b','#82a4aa']:['#233446','#354b60','#2c4050','#465a65'];
     const col=colors[R()*4|0];c.fillStyle=col;c.fillRect(x+9,y+8,46,43);
     const gr=c.createLinearGradient(x,y,x+64,y+64);gr.addColorStop(0,'#b5cede38');gr.addColorStop(.54,'#ffffff00');gr.addColorStop(.55,'#00000012');gr.addColorStop(1,'#00000055');c.fillStyle=gr;c.fillRect(x+9,y+8,46,43);
     c.fillStyle=frame;c.fillRect(x+30,y+7,2,45);c.fillRect(x+8,y+7,48,2);
     if(kind===1){c.fillRect(x+2,y,3,64);c.fillRect(x,y+53,64,7)}else if(kind===2){c.fillRect(x,y+52,64,4);c.fillStyle='#293932';c.fillRect(x,y+57,64,5)}else{c.fillStyle='#303940';c.fillRect(x,y+55,64,5)}
     if(night&&R()<.57){c.fillStyle='#413d32aa';c.fillRect(x+10+R()*25,y+40,5,10)}
   }
 });
 const face114=[0,1,2].map(k=>{const tex=facade114(k);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return new THREE.MeshLambertMaterial({map:tex,emissive:0x171b23})});
 const facM=face114[0],roofSideM=std(0x5c6973,{roughness:.9});
 // six floors and six window bays per texture tile. One floor ~3m, each
 // window module ~1.8m; no stretched rows on shorter neighboring buildings.
 const highriseGeo=(w,h,d,s=1)=>{
   const ge=new THREE.BoxGeometry(w,h,d),uv=ge.attributes.uv;
   for(let face=0;face<6;face++)if(face<2||face>=4){
     const u=Math.max(1,Math.round((face<2?d:w)*s/1.8))/6,v=Math.max(1,Math.round(h/3))/6;
     for(let i=face*4;i<face*4+4;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v)
   }
   return ge
 };
  arenaSurfaces.set('city',roof);
 const top=new THREE.Mesh(box(34,1.2,34),[roofSideM,roofSideM,new THREE.MeshStandardMaterial({map:roof,roughness:.9}),roofSideM,roofSideM,roofSideM]);top.position.y=-.6;top.receiveShadow=true;cityTop.add(top);
 const body=new THREE.Mesh(highriseGeo(34,70,34,CITYS),facM);body.position.y=-36.2;cityTop.add(body);
 // concrete parapet curb with hazard stripes (decor, the edge still drops)
 {const hz=canvasTex(256,32,x=>{for(let i=0;i<16;i++){x.fillStyle=i%2?'#1a1a1a':'#ffd23f';x.beginPath();x.moveTo(i*16,0);x.lineTo(i*16+16,0);x.lineTo(i*16,32);x.lineTo(i*16-16,32);x.fill()}});hz.wrapS=THREE.RepeatWrapping;hz.repeat.set(8,1);
  const cm=std(0xb0aca4,{roughness:.9}),hm=new THREE.MeshLambertMaterial({map:hz});
  for(const [x,z,r] of [[0,17.05,0],[0,-17.05,0],[17.05,0,1],[-17.05,0,1]]){const c=new THREE.Mesh(box(34.22,.28,.33),cm);c.position.set(x,-.14,z);if(r)c.rotation.y=Math.PI/2;c.receiveShadow=true;cityTop.add(c);
   const s=new THREE.Mesh(new THREE.PlaneGeometry(34.6,.2),hm);s.position.set(x*1.0097,-.14,z*1.0097);s.rotation.y=r?(x>0?Math.PI/2:-Math.PI/2):(z>0?0:Math.PI);cityTop.add(s)}}
 // Aviation/service fixtures are cantilevered off the deck (no in-lane posts).
 {const fixtures=[],air=new THREE.Object3D();
  const part=(geo,col,x,y,z,rx=0,ry=0,rz=0)=>{air.position.set(x,y,z);air.rotation.set(rx,ry,rz);air.scale.setScalar(1);air.updateMatrix();fixtures.push([geo,new THREE.Color(col),air.matrix.clone()])};
  for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
   const x=sx*20.8,z=sz*20.8,base=0x46525e;
   part(box(1.7,.45,.48),base,sx*20.1,-.65,z);part(box(.48,.45,1.7),base,x,-.65,sz*20.1);
   part(cyl(.14,.20,4.65,8),base,x,1.5,z);part(box(.65,.24,.68),0x6a7883,x,3.91,z);
   part(box(1.08,.24,.52),0x3c4651,x-sx*.35,3.63,z-sz*.35,0,Math.atan2(-sx,-sz),-.12);
   const l=new THREE.Sprite(GLOW.lamp);l.scale.setScalar(1.7);l.position.set(x-sx*.4,3.55,z-sz*.4);g.add(l);
   const b=new THREE.Sprite(GLOW.red);b.scale.setScalar(1.2);b.position.set(x,4.15,z);g.add(b);
  }
  const mm=new THREE.Mesh(vcMerge(fixtures),vcMat('roof114Fixtures',{roughness:.72,metalness:.2}));g.add(mm)
 }
 // Short, understated aviation sign is below the skyline and away from the driving deck.
 {const tx=canvasTex(768,128,c=>{c.fillStyle='#182936';c.fillRect(0,0,768,128);c.fillStyle='#ddaa68';c.fillRect(0,0,10,128);c.fillRect(758,0,10,128);c.fillStyle='#e3eef1';c.font='bold 54px sans-serif';c.textAlign='center';c.fillText('HARD RUMBLE',384,61);c.font='bold 25px sans-serif';c.fillStyle='#9bbec3';c.fillText('SKYLINE  /  ROOF  70',384,101)});
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(14,2.3),new THREE.MeshBasicMaterial({map:tx}));sign.position.set(0,1.64,-21.5);g.add(sign);
  const steel=std(0x4c5862,{metalness:.35,roughness:.7});for(const x of [-5.4,5.4]){const l=new THREE.Mesh(box(.22,3.9,.26),steel);l.position.set(x,.46,-21.65);g.add(l);const b=new THREE.Mesh(box(.3,.27,2.1),steel);b.position.set(x,-1.3,-20.71);g.add(b)}
 }
 // A coherent block layout and street canyon instead of random overlapping towers.
 // Everything sits BELOW road level of the arena and is visual-only.  Three
 // facade batches plus two small colour batches replace the many material groups.
 const district=new THREE.Group();district.name='roof114:skyline';district.userData.keep=true;g.add(district);
 const R=surfaceSeed('roof114:blocks'),front=[[],[],[]],tops=[],trim=[],O=new THREE.Object3D(),slots=[];
 const transform=(x,y,z,sy=1)=>{O.position.set(x,y,z);O.rotation.set(0,0,0);O.scale.set(1,sy,1);O.updateMatrix();return O.matrix.clone()};
 const structure=(geo,color,x,y,z,q=tops)=>q.push([geo,new THREE.Color(color),transform(x,y,z)]);
 const dark=[0x3a4651,0x535f68,0x455b53],con=[0x7d8b8e,0x89887c,0x758674],glass=[0x354c63,0x26495d,0x375355];
 for(const gz of [-2,-1,0,1,2])for(const gx of [-2,-1,0,1,2]){
   if(!gx&&!gz)continue;
   const x=gx*48,z=gz*48,kind=(gx*2+gz+11)%3,near=Math.abs(gx)<=1&&Math.abs(gz)<=1;
   // Streets between blocks are unobstructed; close roofs down 5.8 m or more.
   // The 26-30 m footprints leave at least 18 m of street/courtyard space.
   const w=24+R()*5,d=24+R()*5,topY=near?-8-R()*17:-15-R()*28,h=topY+71.2;
   const ge=highriseGeo(w,h,d);front[kind].push([ge,transform(x,topY-h/2,z)]);slots.push([x,z,w,d,topY]);
   structure(box(w+.42,.44,d+.42),dark[kind],x,topY+.04,z);
   structure(box(w*.68,.48,d*.67),con[kind],x,topY+.47,z);
   // Setback levels, stair penthouses, realistic warm roof hardware and solar arrays.
   if(near||R()<.38){
     const bx=x-w*.21,bz=z-d*.20;
     structure(box(w*.34,2.1,d*.28),con[kind],bx,topY+1.6,bz);
     structure(box(w*.37,.2,d*.31),dark[kind],bx,topY+2.72,bz);
     structure(box(w*.24,.12,d*.20),glass[kind],bx,topY+2.88,bz);
     for(let k=0;k<2;k++){
       const vx=x+w*(.19+k*.15),vz=z+d*.22;
       structure(box(2.2,.95,1.8),0x78838a,vx,topY+.94,vz);
       structure(box(1.9,.08,1.49),0x353e45,vx,topY+1.45,vz);
     }
   }
   if(near&&(gx+gz)%3===0){
     structure(cyl(1.44,1.44,2.05,9),0x899796,x+w*.24,topY+2.18,z-d*.24);
     structure(cyl(1.6,1.6,.18,9),0x4c5a63,x+w*.24,topY+3.26,z-d*.24);
     for(const i of [-1,1])for(const j of [-1,1])structure(box(.17,1.22,.17),dark[kind],x+w*.24+i*.8,topY+.72,z-d*.24+j*.8);
   }
   // Thin facade floor band just under the roof + restrained lit architectural strip.
   structure(box(w+.12,.34,.12),0xa8b5b4,x,topY-1.09,z-d/2-.07,trim);
   structure(box(w+.12,.34,.12),0xa8b5b4,x,topY-1.09,z+d/2+.07,trim);
   structure(box(.12,.34,d+.12),0x959fa0,x-w/2-.07,topY-1.09,z,trim);
   structure(box(.12,.34,d+.12),0x959fa0,x+w/2+.07,topY-1.09,z,trim);
 }
 for(let k=0;k<3;k++)district.add(new THREE.Mesh(mergeG(front[k]),face114[k]));
 district.add(new THREE.Mesh(vcMerge(tops),vcMat('roof114Tops',{roughness:.89,metalness:.04})));
 district.add(new THREE.Mesh(vcMerge(trim),vcMat('roof114Trim',{roughness:.82,metalness:.14})));
 district.userData.layout114=slots;
 // neon billboards hanging on the facade under the roof edge
 {const bb=(txt,c1,c2)=>canvasTex(512,128,(x)=>{const gr=x.createLinearGradient(0,0,512,0);gr.addColorStop(0,c1);gr.addColorStop(1,c2);x.fillStyle=gr;x.fillRect(0,0,512,128);
   x.fillStyle='#fff';x.font='bold 64px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,68,470);x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=6;x.strokeRect(6,6,500,116)});
  for(const [txt,c1,c2,a] of [['HARD RUMBLE','#ff3b5c','#ff8a3d',0],['TURBO','#4d7cff','#3ee0e0',Math.PI/2],['DERBY 24/7','#7b3bff','#ff4fd8',Math.PI],['NITRO','#ffd23f','#ff8a3d',-Math.PI/2]]){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(14,3.5),new THREE.MeshBasicMaterial({map:bb(txt,c1,c2)}));const d=17.25;m.position.set(Math.sin(a)*d,-3.6,Math.cos(a)*d);m.rotation.y=a;cityTop.add(m);
   const fr=new THREE.Mesh(box(14.4,3.9,.2),std(0x1a1c24));fr.position.set(Math.sin(a)*(d-.12),-3.6,Math.cos(a)*(d-.12));fr.rotation.y=a;cityTop.add(fr)}}
 // helicopter circling around the tower
 {const h=new THREE.Group();g.add(h);const hb=std(0xe8e8ee),hr=std(0x222228);
  const cab=new THREE.Mesh(new THREE.SphereGeometry(1,14,10).scale(1,.9,1.5),hb);h.add(cab);const gl=new THREE.Mesh(new THREE.SphereGeometry(.8,12,8).scale(1,.8,1),MAT.glass);gl.position.set(0,.15,.75);h.add(gl);
  const tail=new THREE.Mesh(cyl(.12,.3,3.4,8),hb);tail.rotation.x=Math.PI/2;tail.position.z=-2.8;h.add(tail);const fin=new THREE.Mesh(box(.08,1,.6),new THREE.MeshLambertMaterial({color:0xff3b5c}));fin.position.set(0,.4,-4.4);h.add(fin);
  for(const sx of [-1,1]){const sk=new THREE.Mesh(box(.08,.08,2.6),hr);sk.position.set(sx*.8,-1.05,0);h.add(sk)}
  const rot=new THREE.Group();rot.position.y=1;h.add(rot);for(let i=0;i<2;i++){const bl=new THREE.Mesh(box(7,.04,.25),hr);bl.rotation.y=i*Math.PI/2;rot.add(bl)}
  const tr=new THREE.Mesh(box(.04,1.2,.15),hr);tr.position.set(.15,.3,-4.4);h.add(tr);const bc=new THREE.Sprite(GLOW.red);bc.scale.setScalar(1.4);bc.position.y=-1.1;h.add(bc);
  mapAnim.push(t=>{if(!g.visible)return;const a=t*.18;h.position.set(Math.sin(a)*34,10+Math.sin(t*.7)*1.2,Math.cos(a)*34);h.rotation.y=a+Math.PI/2;h.rotation.z=.12;rot.rotation.y=t*25;tr.rotation.x=t*30;bc.visible=(t*2%1)<.5})}
 // City ground repeats the real 48m block grid. Lamps, crossings and median
 // markings live inside this one texture; no extra lights or sprite overdraw.
 const street=canvasTex(512,512,c=>{
   const P=512/48;c.fillStyle='#252d35';c.fillRect(0,0,512,512);
   c.fillStyle='#3b4347';c.fillRect(80,80,352,352);c.fillStyle='#343d42';c.fillRect(94,94,324,324);
   c.fillStyle='#576164';for(const q of [69,440]){c.fillRect(q,80,6,352);c.fillRect(80,q,352,6)}
   // The through-streets are on the tile edges where the blocks meet.
   c.fillStyle='#b9b7a5';for(let v=75;v<438;v+=35){c.fillRect(v,3,22,3);c.fillRect(v,506,22,3);c.fillRect(3,v,3,22);c.fillRect(506,v,3,22)}
   for(const q of [35,460])for(let i=0;i<6;i++){
     c.fillStyle='#a9a9a188';c.fillRect(10+i*8,q,5,13);c.fillRect(456+i*8,q,5,13);c.fillRect(q,10+i*8,13,5);c.fillRect(q,456+i*8,13,5);
   }
   const R=surfaceSeed('roof114:road');for(let i=0;i<4000;i++){c.fillStyle=R()<.55?'#11192317':'#d0d6df07';c.fillRect(R()*512,R()*512,2,2)}
 });
 street.wrapS=street.wrapT=THREE.RepeatWrapping;street.repeat.set(6,6);street.offset.set(.5,.5);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(288,288),new THREE.MeshLambertMaterial({map:street}));ground.rotation.x=-Math.PI/2;ground.position.y=-71.25;g.add(ground);
 // Distant animated traffic, six shared meshes (previously fourteen plus glows).
 // Four roads at x/z = +-24 are outside the central tower footprint.
 for(let i=0;i<6;i++){const car=new THREE.Mesh(box(1.3,.7,2.9),std([0xb56d50,0x989d9a,0x5a79a2,0xd3ca97][i%4]));const lane=i%2?1:-1,axis=i%3===0,offset=i*37,road=(i%2===0?-24:24)+lane*2.15;g.add(car);
   mapAnim.push(t=>{if(!g.visible)return;const s=((t*10*lane+offset)%288+288)%288-144;if(axis){car.position.set(s,-70.85,road);car.rotation.y=lane>0?Math.PI/2:-Math.PI/2}else{car.position.set(road,-70.85,s);car.rotation.y=lane>0?0:Math.PI}})
 }

}
flock(mapGroups.city,6,0x8a8a99,0,0,24,3,1.1);
// Playroom art: physical materials and soft furniture; all of this lies outside
// the tabletop playfield. No interaction geometry is changed.
// Material-local visual shading: reuse existing colour texture, no
// new full-screen passes or sampling loops. Works with bloom disabled.
function toySurface74(m,kind){
 if(!m||m.userData.toyShader74===kind)return m;
 m.userData.toyShader74=kind;m.userData.keepCol=true;
 m.customProgramCacheKey=()=> 'toy74_'+kind;
 m.onBeforeCompile=s=>{
  const wood=kind==='wood',fabric=kind==='cloth',paint=kind==='paint';
  if(wood||fabric||paint)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float toyTone=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    roughnessFactor=clamp(roughnessFactor ${wood?'-.12 + .15*(1.0-toyTone)':fabric?'-.045 + .06*(1.0-toyTone)':'-.055 + .07*(1.0-toyTone)'},.26,.98);
  `);
  if(fabric)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    float toyFuzz=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*.035*toyFuzz*toyFuzz;
  `);
 };
 m.needsUpdate=true;return m
}
// Sunlit airborne dust: one tiny point cloud, no physics, no per-particle
// JS animation, no extra render targets. Deterministic independent seed.
function toyDust75(root){
 const N=120,R=surfaceSeed('toy75dust'),p=[],sizes=[],phase=[],warm=[];
 for(let i=0;i<N;i++){
  // Most motes float above the table; another band is suspended near the
  // window and in the slanted orange shaft. Positions are in room units.
  const table=i%4!==0,x=table?(R()-.5)*53:-18+R()*38,z=table?-23+R()*43:-54+R()*42,y=table?2+R()*10:4+R()*20;
  p.push(x,y,z);sizes.push(1.65+R()*2.9);phase.push(R()*Math.PI*2);warm.push(table?.56+R()*.38:.86+R()*.14)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('moteSize',new THREE.Float32BufferAttribute(sizes,1));g.setAttribute('phase',new THREE.Float32BufferAttribute(phase,1));g.setAttribute('lit',new THREE.Float32BufferAttribute(warm,1));g.computeBoundingSphere();g.boundingSphere.radius+=2;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,
  uniforms:{clock:{value:0},pixel:{value:1}},
  vertexShader:`attribute float moteSize,phase,lit;uniform float clock,pixel;varying float glow;
   void main(){vec3 p=position;float t=clock*.34;p+=vec3(sin(t+phase)*.72,sin(t*.72+phase*1.6)*.43,cos(t*.83+phase)*.67);
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(moteSize*pixel*42.0/max(8.0,-mv.z),1.65*pixel,5.0*pixel);
    float k=max(0.0,(p.z+72.1)/36.0);vec2 ww=vec2(p.x-4.2*k+7.0,p.y+9.5*k-14.7);float beam=(1.0-smoothstep(11.0,15.0,abs(ww.x)))*(1.0-smoothstep(7.5,10.5,abs(ww.y)));glow=lit*(.60+.16*sin(t*1.35+phase)+.08*sin(t*.71+phase*3.1)+.26*beam);}`,
  fragmentShader:`varying float glow;void main(){float r=length(gl_PointCoord-.5)*2.0;float a=1.0-smoothstep(.22,1.0,r);vec3 col=mix(vec3(.94,.77,.50),vec3(1.,.97,.84),clamp(glow,0.,1.));gl_FragColor=vec4(col,a*clamp(glow*1.15,0.,.87));}`});
 const dust=new THREE.Points(g,m);dust.name='toy75:airborne-dust';dust.userData.keep=true;dust.userData.anim=1;dust.renderOrder=3;root.add(dust);
 mapAnim.push(t=>{if(!root.visible)return;m.uniforms.clock.value=t;m.uniforms.pixel.value=renderer.getPixelRatio();const count=save.det===0?32:HI()?N:64;if(g.drawRange.count!==count)g.setDrawRange(0,count)});
 return dust
}

function toyBeam74(){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  uniforms:{tint:{value:new THREE.Color(0xffbd83)},strength:{value:.17}},
  vertexShader:`varying vec2 beamUV;void main(){beamUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 tint;uniform float strength;varying vec2 beamUV;
  void main(){float edge=1.0-smoothstep(.15,.5,abs(beamUV.x-.5));float ends=smoothstep(.025,.25,beamUV.y)*(1.0-smoothstep(.72,1.0,beamUV.y));gl_FragColor=vec4(tint,edge*ends*strength);}`
 });
}
// Touch only the room's existing FX parameters and restore the previous
// values on exit. The material and light effects work in direct rendering.
let toySavedGrade74=null;
function toyGrade74(active){
 if(typeof FX==='undefined'||!FX)return;
 const u=FX.comp.uniforms;
 if(active){
  if(!toySavedGrade74)toySavedGrade74={sat:u.sat.value,con:u.con.value,ex:u.ex.value,bloom:u.bloom.value,sh:u.tSh.value.clone(),hi:u.tHi.value.clone()};
  u.sat.value=1.10;u.con.value=.18;u.ex.value=.94;u.bloom.value=.16;
  u.tSh.value.set(.012,-.002,.007);u.tHi.value.set(.025,.008,-.016);
 }else if(toySavedGrade74){
  const g=toySavedGrade74;u.sat.value=g.sat;u.con.value=g.con;u.ex.value=g.ex;u.bloom.value=g.bloom;u.tSh.value.copy(g.sh);u.tHi.value.copy(g.hi);toySavedGrade74=null
 }
}

function toyWood72(kind){
 return cg('toy72wood:'+kind,()=>{const floor=kind==='floor',R=surfaceSeed('toy72:'+kind),t=canvasTex(512,512,(c,W,H)=>{
   const n=floor?7:1,ph=H/n;
   for(let j=0;j<n;j++){
     const y=j*ph,shade=floor?(R()-.5)*22:0,base=floor?[181,136,92]:[201,164,119];
     const rgb=(d)=>'rgb('+base.map(k=>Math.round(k+shade+d)).join(',')+')';
     const joints=floor?[0,120+(j*97)%230,512]:[0,512];
     for(let q=0;q<joints.length-1;q++){const a=joints[q],b=joints[q+1],grad=c.createLinearGradient(0,y,0,y+ph);grad.addColorStop(0,rgb(-10));grad.addColorStop(.13,rgb(5));grad.addColorStop(.55,rgb(0));grad.addColorStop(1,rgb(-7));c.fillStyle=grad;c.fillRect(a,y,b-a,ph);
       if(floor&&q){c.fillStyle='rgba(61,42,28,.55)';c.fillRect(a,y,1.3,ph);c.fillStyle='rgba(255,235,197,.22)';c.fillRect(a+1.3,y,1,ph)}}
     c.save();c.beginPath();c.rect(0,y,W,ph);c.clip();
     for(let i=0;i<Math.floor(310/n);i++){
       const py=y+R()*ph,amp=.4+R()*3.8,phase=R()*6.28,alpha=.025+R()*.115;
       c.strokeStyle=i%4?'rgba(75,42,22,'+alpha+')':'rgba(255,240,204,'+alpha+')';c.lineWidth=.35+R()*.8;c.beginPath();
       for(let x=0;x<=W;x+=8){const yy=py+amp*Math.sin(x*.013+phase)+amp*.35*Math.sin(x*.052+phase*3);x?c.lineTo(x,yy):c.moveTo(x,yy)}c.stroke()
     }
     if(floor&&j%3===1){const x=90+R()*300,yy=y+ph*.58;for(let k=0;k<8;k++){c.strokeStyle='rgba(77,42,20,.10)';c.lineWidth=.7;c.beginPath();c.ellipse(x,yy,7+k*4,1.1+k*.7,.04,0,Math.PI*2);c.stroke()}}
     c.restore();
     if(floor){c.fillStyle='rgba(53,38,27,.56)';c.fillRect(0,y,W,1.5);c.fillStyle='rgba(255,246,214,.26)';c.fillRect(0,y+1.5,W,1)}
   }
   const data=c.getImageData(0,0,W,H);for(let i=0;i<data.data.length;i+=4){const d=(R()-.5)*7;for(let k=0;k<3;k++)data.data[i+k]+=d}c.putImageData(data,0,0);
 });t.wrapS=t.wrapT=THREE.RepeatWrapping;if(floor)t.repeat.set(6,6);(t.userData??={}).toySurface74='wood';return t})
}
function toyFabric72(kind){return cg('toy72fabric:'+kind,()=>{const R=surfaceSeed('toy72cloth:'+kind);
 const t=canvasTex(256,256,(c,W,H)=>{const a=c.createImageData(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let d=(R()-.5)*24+((x%4===0)?-17:4)+((y%4===0)?-18:4);if(kind==='fur')d=(R()-.5)*38+Math.sin(x*.11+y*.16)*10;const i=(y*W+x)*4;a.data[i]=a.data[i+1]=a.data[i+2]=Math.max(120,Math.min(255,222+d));a.data[i+3]=255}c.putImageData(a,0,0);
 if(kind==='quilt'){c.strokeStyle='rgba(79,94,105,.17)';c.lineWidth=2;for(let x=0;x<=256;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,256);c.stroke()}for(let y=0;y<=256;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke()}}
 });t.wrapS=t.wrapT=THREE.RepeatWrapping;(t.userData??={}).toySurface74='cloth';return t})}
function toyClothMat72(key,col,kind='linen'){return cg('toy72mat:'+key,()=>toySurface74(new THREE.MeshStandardMaterial({color:col,map:toyFabric72(kind),roughness:.92,metalness:0,envMapIntensity:.22}),'cloth'))}
function toyWoodMat72(key='oak'){return cg('toy72woodmat:'+key,()=>toySurface74(new THREE.MeshStandardMaterial({map:toyWood72(key==='floor'?'floor':'oak'),color:key==='dark'?0xc2a17a:0xffffff,roughness:key==='floor'?.52:.43,metalness:0,envMapIntensity:.42}),'wood'))}
function toyRound72(w,h,d,r){return cg('toy72round:'+w+','+h+','+d+','+r,()=>{
 const g=new THREE.BoxGeometry(1,1,1,4,4,4),p=g.attributes.position,n=g.attributes.normal;
 const half=[w/2,h/2,d/2],rr=Math.min(r,...half.map(x=>x*.94)),v=new THREE.Vector3(),a=new THREE.Vector3(),cl=new THREE.Vector3();
 for(let i=0;i<p.count;i++){
   const vals=[p.getX(i),p.getY(i),p.getZ(i)];for(let j=0;j<3;j++){const h=half[j],x=vals[j];vals[j]=Math.sign(x)*(Math.abs(x)>.4?h:Math.abs(x)>.1?h-rr:0)}
   v.set(...vals);cl.set(clamp(v.x,-half[0]+rr,half[0]-rr),clamp(v.y,-half[1]+rr,half[1]-rr),clamp(v.z,-half[2]+rr,half[2]-rr));a.copy(v).sub(cl);if(a.lengthSq()<1e-10)a.fromBufferAttribute(n,i);a.normalize();v.copy(cl).addScaledVector(a,rr);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,a.x,a.y,a.z);
 }p.needsUpdate=n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g
})}
// Apply grain to the actual imported table and legs (including the extracted
// legs which did not retain the model's original texture coordinates).
function toyWoodUV72(o,size=12){
 const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,U=new Float32Array(P.count*2);
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=Math.abs(N.getX(i)),ny=Math.abs(N.getY(i)),nz=Math.abs(N.getZ(i));if(ny>=nx&&ny>=nz){U[i*2]=x/size;U[i*2+1]=z/size}else if(nx>=nz){U[i*2]=(size===4?y:z)/size;U[i*2+1]=(size===4?z:y)/size}else{U[i*2]=(size===4?y:x)/size;U[i*2+1]=(size===4?x:y)/size}}
 g.setAttribute('uv',new THREE.BufferAttribute(U,2))
}
function toyImportedTop72(M){
 if(M.top)M.top.traverse(o=>{if(!o.isMesh)return;const name=o.material?.name;if(name==='WoodLight'||name==='Wood'){toyWoodUV72(o,15);o.material=toyWoodMat72(name==='Wood'?'dark':'oak')}else if(name==='White')o.material=toyClothMat72('fringe',0xe8dec9)});
 for(const o of M.legs||[]){toyWoodUV72(o,4);o.material=toyWoodMat72('oak')}
}
function toyWeave72(c,W,H){
 // Physical woven print, not a second graphic layer: preserve road markings.
 const R=surfaceSeed('toy72print'),d=c.getImageData(0,0,W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,gray=d.data[i]*.3+d.data[i+1]*.59+d.data[i+2]*.11,f=(R()-.5)*7+(x%3===0?-5:2)+(y%3===0?-5:2);
 for(let k=0;k<3;k++)d.data[i+k]=d.data[i+k]*.96+gray*.04+f*.7}c.putImageData(d,0,0);
 c.save();c.setLineDash([6,5]);c.strokeStyle='rgba(255,248,222,.78)';c.lineWidth=2;c.strokeRect(4,4,W-8,H-8);c.restore();
}
function toyRoom72(root){
 const O=toyWoodMat72('oak'),dark=toyWoodMat72('dark'),ivory=std(0xe9e1d3,{roughness:.74,metalness:0}),linen=toyClothMat72('ivory',0xe7dec8),blue=toyClothMat72('blanket',0x7895ab,'quilt'),pillow=toyClothMat72('pillow',0xf3eee6),seam=std(0x9ca8af,{roughness:1,metalness:0});
 // Separate static spatial clusters: merge them locally, and keep their own
 // bounds so an offscreen bed/shelf is not drawn as part of the entire room.
 const make=(name,x,z)=>{const g=new THREE.Group();g.name='toy72:'+name;g.position.set(x,-17.3,z);g.userData.keep=true;root.add(g);return g};
 const add=(g,geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=false;o.receiveShadow=false;o.layers.set(5);g.add(o);return o};
 const B=(g,m,w,h,d,x,y,z,r=0,ry=0)=>add(g,r?toyRound72(w,h,d,r):box(w,h,d),m,x,y,z,0,ry,0);
 const E=(g,m,x,y,z,sx,sy,sz)=>add(g,cg('toy72ellipse',()=>new THREE.SphereGeometry(1,18,12)),m,x,y,z).scale.set(sx,sy,sz);
 const contact=(x,z,w,d)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),cg('toy72contact',()=>new THREE.MeshBasicMaterial({map:blobTex,color:0x493326,transparent:true,opacity:.46,depthWrite:false})));m.position.set(x,-17.23,z);m.scale.set(w,1,d);root.add(m)};
 // Bed, mattress welting, quilt panels and rounded pillow. Real furniture
 // proportions relative to the table; placed beyond the driving edge.
 const bed=make('bed',65,-1);contact(65,-1,42,66);
 for(const x of [-15,15])for(const z of [-25,25])B(bed,dark,3.8,4,3.8,x,2,z,.36);
 B(bed,O,35,3.4,58,0,4.7,0,.58);
 B(bed,O,35.6,13,2.4,0,10,-29,.75);B(bed,O,35.6,5,2.4,0,5.7,29,.65);
 B(bed,linen,34,4.3,55,0,8.0,0,1.1);B(bed,pillow,34.2,.22,54.8,0,8.3,0,.1);
 B(bed,blue,34.1,1.8,39,0,10.6,8,1.05);
 // Soft quilt overhang (visible seam and stitching, not a floating block).
 for(const x of [-16.6,16.6])B(bed,blue,1.7,4.1,39,x,9.3,8,.75);
 B(bed,blue,33.8,3.1,1.8,0,9.6,27.2,.7);B(bed,seam,33.2,.10,.20,0,11.53,-10.6,.04);
 B(bed,pillow,26,4.0,12,0,11.1,-19,1.9);B(bed,linen,24.8,.14,.22,0,12.95,-13.5,.06);
 // Open shelving, book pages/spines, cloth bins with inset handles.
 const shelf=make('shelf',-43,-59);contact(-43,-59,32,14);
 for(const x of [-13.5,13.5])B(shelf,O,1.4,23,11,x,11.5,0,.25);
 B(shelf,dark,27,22,.65,0,11.5,-5.1,.12);
 for(const y of [1,8.5,16,23])B(shelf,O,28.5,1.3,11.5,0,y,0,.25);
 const books=[0xa75143,0x4a6f82,0x8c9b73,0xd3a34f,0x8c6b8e];
 for(let i=0;i<11;i++){const x=-10.8+i*1.72,y=17.0,h=4.4+(i%3)*.65,col=std(books[i%books.length],{roughness:.8,metalness:0});
   B(shelf,linen,1.35,h,4.4,x,y+h/2,1.4,.15);B(shelf,col,1.55,h+.2,.32,x,y+h/2,3.7,.1);B(shelf,col,.16,h+.2,4.6,x-.75,y+h/2,1.4,.04);
   B(shelf,ivory,.85,.16,.03,x,y+h*.76,3.9,.02)}
 for(let i=0;i<3;i++){const x=-8.8+i*8.8,mat=toyClothMat72('bin'+i,[0x9aafbc,0xc0a480,0x91a38c][i]);B(shelf,mat,7.8,5.7,8.7,x,4.55,.55,.42);B(shelf,dark,2.1,.62,.20,x,5.23,5.0,.19)}
 for(let i=0;i<3;i++){const x=-8+i*8;B(shelf,std([0x8a9b91,0xdaad67,0xad857d][i],{roughness:.76,metalness:0}),6.8,5.1,8,x,12,0,.48);B(shelf,ivory,3.8,1.5,.1,x,12.4,4.1,.12);B(shelf,dark,1.25,.36,.15,x,12.4,4.2,.12)}
 // Plush teddy, fabric muzzle and pads, subtle satin bow.
 const bear=make('bear',-56,27);bear.rotation.y=.55;contact(-56,27,18,18);
 const fur=toyClothMat72('fur',0xa47c57,'fur'),tan=toyClothMat72('tan',0xd8bf96,'fur'),eye=std(0x211c19,{roughness:.22,metalness:0,flatShading:false}),ribbon=std(0x914f4b,{roughness:.55,metalness:0,flatShading:false});
 E(bear,fur,0,6.1,0,5.5,6.5,4.9);E(bear,tan,0,5.8,3.7,3.5,4.1,1.8);E(bear,fur,0,14.4,0,4.9,4.8,4.4);
 for(const s of [-1,1]){E(bear,fur,s*3.8,17.8,0,1.8,2,1.35);E(bear,tan,s*3.8,17.8,.91,1.15,1.28,.6);E(bear,fur,s*5.25,7.6,.6,2.15,3.3,2.1);E(bear,fur,s*3.2,1.9,3.2,2.8,1.9,3);E(bear,tan,s*3.2,1.8,5.05,1.7,1.3,1.15);E(bear,eye,s*1.7,15.2,3.8,.41,.49,.35);E(bear,ribbon,s*.95,10.5,3.8,1.15,.62,.4)}
 E(bear,tan,0,13.2,3.7,2.2,1.6,1.6);E(bear,eye,0,13.7,4.98,.75,.49,.42);E(bear,ribbon,0,10.5,4.0,.45,.52,.45);
 // Floor building blocks, a plush cushion and a rubber ball. Keep the table
 // side clear; none of these are match props.
 const toys=make('floor-toys',43,36);contact(43,36,17,14);
 const colors=[0xb86a4d,0x728fac,0xbb9a50,0x74967b];
 for(let i=0;i<4;i++){const x=(i%2)*5.5-3,z=Math.floor(i/2)*5-2,s=4.5-((i%3)*.32),m=std(colors[i],{roughness:.58,metalness:0});B(toys,m,s,s,s,x,s/2,z,.27,.25+i*.25);B(toys,ivory,s*.65,.06,s*.65,x,s+.02,z,.08,.25+i*.25)}
 E(toys,toyClothMat72('cushion',0xbd8b91),-8,1.9,3,4.7,1.9,3.6);
 const ball=cg('toy72ballmat',()=>new THREE.MeshStandardMaterial({map:canvasTex(256,128,(c,W,H)=>{const C=['#9c5361','#e6d5aa','#6889a0','#d3ac5e'];for(let i=0;i<8;i++){c.fillStyle=C[i%4];c.fillRect(i*32,0,32,H);c.fillStyle='rgba(49,39,31,.32)';c.fillRect(i*32,0,1.2,H)}c.fillStyle='rgba(255,255,255,.16)';for(const y of [8,118])c.fillRect(0,y,W,2)}),roughness:.39,metalness:0}));
 E(toys,ball,1,4.1,10,4.1,4.1,4.1);
 // Window frame and folded curtains, well outside the tabletop.
 const wall=make('window',-7,-72.1);const glass=cg('toy72window',()=>new THREE.MeshBasicMaterial({map:canvasTex(256,128,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#7794c4');g.addColorStop(.55,'#e5a678');g.addColorStop(.8,'#f8ceb1');g.addColorStop(1,'#8e9b86');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#809a80';for(let i=0;i<6;i++)c.fillRect(i*48,H-19-(i%3)*8,36,45)})}));
 add(wall,new THREE.PlaneGeometry(29,20),glass,0,32,0);
 for(const x of [-15,0,15])B(wall,ivory,1.0,21,1,x,32,.5,.18);
 for(const y of [21.5,32,42.5])B(wall,ivory,31,1,1,0,y,.5,.18);B(wall,O,32,1.4,3,0,21,1.3,.28);
 const curtain=toyClothMat72('curtain',0xc8b7a5);for(const s of [-1,1])for(let i=0;i<5;i++){const x=s*(16+i*1.3);B(wall,curtain,1.6,24,1.6,x,32,2+(i%2)*.4,.65)}
 // Trim rails along the visible room edges.
 const trims=make('trim',0,0);B(trims,ivory,184,1.2,.7,0,.6,-72.6,.09);for(const s of [-1,1])B(trims,ivory,.7,1.2,142,s*91.5,.6,0,.09);
}

// Curved, moulded plastic stacking toys. A single shared vertex-colour mesh
// keeps the same original collider footprint and one draw per toy.
function toyStack72(kind){return cg('toy72stack:'+kind,()=>{
 const parts=[],add=(geo,col,...p)=>parts.push([geo,new THREE.Color(col),M4(...p)]);
 const lat=(c,pts)=>add(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),24),c,0,0,0);
 const B=(c,w,h,d,...p)=>add(box(w,h,d),c,...p);
 const D=(c,r,h,...p)=>add(cyl(r,r,h,18),c,...p);
 lat(0x456ba0,[[0,0],[1.21,0],[1.32,.06],[1.32,.17],[1.25,.23],[0,.23]]);
 if(kind==='rocket'){
   lat(0xe4d6bb,[[0,.23],[.96,.23],[1.02,.29],[1.02,.38],[.94,.43],[0,.43]]);
   lat(0xeeeadb,[[0,.43],[.72,.43],[.82,.52],[.85,.72],[.85,2.25],[.82,2.46],[.77,2.56],[0,2.56]]);
   lat(0xb54840,[[0,2.48],[.78,2.48],[.76,2.61],[.64,2.88],[.48,3.10],[.28,3.29],[.08,3.4],[0,3.43]]);
   lat(0x456ba0,[[.83,.72],[.87,.72],[.87,.92],[.83,.92]]);
   lat(0xb54840,[[.82,2.31],[.866,2.31],[.866,2.45],[.80,2.45]]);
   for(let j=0;j<3;j++){
     const a=j*Math.PI*2/3,si=Math.sin(a),co=Math.cos(a);
     // Three moulded fins, rounded window rings and inset glazing.
     const fin=new THREE.Shape();fin.moveTo(.66,.65);fin.lineTo(1.11,.45);fin.quadraticCurveTo(1.22,.43,1.22,.58);fin.lineTo(.79,1.47);fin.closePath();
     add(new THREE.ExtrudeGeometry(fin,{depth:.13,bevelEnabled:false}),0xb54840,0,0,0,0,a,0);
     const radial=(geo,c,r,y)=>add(geo,c,si*r,y,co*r,0,a,0);
     radial(new THREE.CylinderGeometry(.32,.32,.10,18).rotateX(Math.PI/2),0xcba65d,.81,1.68);
     radial(new THREE.CylinderGeometry(.25,.25,.12,18).rotateX(Math.PI/2),0x466481,.86,1.68);
     radial(new THREE.CylinderGeometry(.16,.16,.02,16).rotateX(Math.PI/2),0x9eb7c0,.93,1.70)
   }
 }else{
   lat(0xe3c68d,[[0,.21],[1.19,.21],[1.25,.28],[1.19,.36],[0,.36]]);
   D(0xd0a76b,.17,2.48,0,1.52,0);
   const C=[0xb64d47,0xd18c45,0xd1ae54,0x679878,0x537aad,0xa27ca7];
   for(let i=0;i<6;i++){
     const r=1.2-i*.144,y=.36+i*.365,ir=.22;
     lat(C[i],[[ir,y+.04],[r-.085,y+.01],[r-.025,y+.045],[r,y+.12],[r,y+.24],[r-.035,y+.31],[r-.10,y+.35],[ir,y+.33],[ir,y+.04]])
   }
   lat(0xd6ac53,[[0,2.55],[.23,2.55],[.26,2.64],[.24,2.76],[.12,2.81],[0,2.82]]);
 }
 return vcMerge(parts)
})}
// Combine static furniture pieces sharing a real material class; colors live
// in the vertex buffer so separate bins, book spines and wooden parts don't
// inflate the mobile draw-call count.
function toyBatch72(g){
 const by=new Map();g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
 for(const o of g.children.slice()){
   if(!o.isMesh||o.material.type!=='MeshStandardMaterial'||o.material.transparent||o.children.length)continue;
   const m=o.material,key=[m.map?.uuid||'flat',Math.round(m.roughness*4),Math.round(m.metalness*4),m.flatShading?1:0].join(':');
   if(!by.has(key))by.set(key,[]);by.get(key).push(o);
 }
 for(const list of by.values()){
   if(list.length<2)continue;
   const geo=vcMerge(list.map(o=>[o.geometry,o.material.color,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)])),m=list[0].material;
   const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:m.map,roughness:m.roughness,metalness:m.metalness,flatShading:m.flatShading,envMapIntensity:m.envMapIntensity});
   if(m.map?.userData?.toySurface74)toySurface74(mat,m.map.userData.toySurface74);const o=new THREE.Mesh(geo,mat);o.layers.set(5);o.castShadow=o.receiveShadow=false;g.add(o);for(const q of list)g.remove(q)
 }
}

// Detailed scale-model transport. Only the visual geometry is replaced.
function toyPaint74(parts,metal=false){
 const m=new THREE.Mesh(vcMerge(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:metal?.36:.48,metalness:metal?.5:.03,envMapIntensity:metal?.65:.34}));
 m.castShadow=true;m.receiveShadow=true;toySurface74(m.material,'paint');return m
}
// The larger room uses a closed winding railway with rounded corners and
// metre-based wagon spacing. Legacy clients keep exactly the old ellipse.
// Wind-up tabletop walkers are purely decorative. Independent cached poses
// never consume simulation RNG, add colliders, shadows or network state.
function toyRobotGeo89(palette,part){
 return cg('toy89:winder:'+palette+':'+part,()=>{
  const shell=[0x67998a,0xd99051,0x829cc4][palette],warm=0xddcfad,dark=0x344653,metal=0xa7a49a,accent=[0xc34f42,0x466d9b,0xc17b35][palette],eye=0xb9e8d6;
  const P=[],add=(g,col,x,y,z,rx=0,ry=0,rz=0)=>P.push([g,new THREE.Color(col),M4(x,y,z,rx,ry,rz)]);
  const b=(c,w,h,d,x,y,z)=>add(box(w,h,d),c,x,y,z),rounded=(c,w,h,d,r,x,y,z)=>add(toyRound72(w,h,d,r),c,x,y,z),cap=(c,r,h,x,y,z,rx=0,rz=0)=>add(cyl(r,r,h,10),c,x,y,z,rx,0,rz);
  if(part==='body'){
   rounded(shell,.61,.52,.43,.075,0,.81,0);b(dark,.48,.12,.37,0,.52,0);
   rounded(warm,.43,.25,.034,.035,0,.81,.229);b(dark,.28,.11,.015,0,.86,.252);
   for(const x of [-.11,0,.11])cap(x===0?accent:dark,.031,.015,x,.73,.254,Math.PI/2);
   cap(dark,.13,.12,0,1.10,0);
   rounded(warm,.67,.40,.48,.085,0,1.34,0);rounded(dark,.54,.24,.055,.026,0,1.36,.253);
   for(const x of [-.13,.13])cap(eye,.050,.022,x,1.38,.291,Math.PI/2);
   b(metal,.13,.018,.021,0,1.29,.288);
   for(const x of [-.35,.35])cap(accent,.097,.100,x,1.34,0,0,Math.PI/2);
   b(dark,.035,.23,.035,0,1.61,0);cap(accent,.075,.075,0,1.76,0);
   // brass wind-up key behind the painted chest
   cap(metal,.065,.16,0,.82,-.25,Math.PI/2);
   b(accent,.29,.12,.035,0,.82,-.345);for(const x of [-.13,.13])cap(accent,.063,.035,x,.82,-.347,Math.PI/2);
  }else if(part==='arm'){
   cap(metal,.077,.16,0,0,0,0,Math.PI/2);
   rounded(shell,.15,.25,.16,.03,0,-.17,0);cap(dark,.066,.14,0,-.32,0,0,Math.PI/2);
   rounded(warm,.19,.16,.20,.035,0,-.42,.015);
   for(const x of [-.053,.053])b(dark,.045,.065,.1,x,-.50,.055)
  }else{
   cap(metal,.074,.16,0,0,0,0,Math.PI/2);
   rounded(shell,.17,.28,.18,.035,0,-.20,0);
   b(dark,.15,.11,.16,0,-.35,0);
   rounded(accent,.24,.15,.40,.04,0,-.445,.065);
   b(dark,.23,.035,.37,0,-.52,.07)
  }
  return vcMerge(P)
 })
}
function toyRobotBuild89(i){
 const g=new THREE.Group(),pose=new THREE.Group();g.name='toy89:winder-'+i;g.add(pose);
 const m=cg('toy89:mat',()=>toySurface74(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.12,envMapIntensity:.30}),'paint'));
 const part=(kind,parent,x,y,z)=>{const a=new THREE.Mesh(toyRobotGeo89(i,kind),m);a.position.set(x,y,z);a.castShadow=false;a.receiveShadow=true;parent.add(a);return a};
 part('body',pose,0,0,0);
 const arms=[],legs=[];
 for(const sign of [-1,1]){
  const a=new THREE.Group(),l=new THREE.Group();a.position.set(sign*.39,.98,0);l.position.set(sign*.17,.54,0);pose.add(a,l);arms.push(a);legs.push(l);part('arm',a,0,0,0);part('leg',l,0,0,0)
 }
 const shade=new THREE.Mesh(cg('toy89:shadowGeo',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),cg('toy89:shadowMat',()=>new THREE.MeshBasicMaterial({map:blobTex,color:0x493326,transparent:true,opacity:.46,depthWrite:false})));
 shade.position.y=.038;shade.scale.set(.98,1,1.16);g.add(shade);
 return {g,pose,arms,legs,retire:0,stamp:-1}
}
function toyRobotPath89(p,a){return {x:p[0]+p[2]*Math.cos(a),z:p[1]+p[3]*Math.sin(a),yaw:Math.atan2(-p[2]*Math.sin(a),p[3]*Math.cos(a))}}
let toyRobotRng89=0x79a89f10;
function toyRobotScoped89(i){
 const previous=Math.random;
 try{Math.random=()=>{toyRobotRng89=(Math.imul(toyRobotRng89,1664525)+1013904223)>>>0;return toyRobotRng89/4294967296};return toyRobotBuild89(i)}
 finally{Math.random=previous}
}
function toyRobotTrack89(S,x,z){
 const segments=S.robotTrack89;let d2=Infinity;
 for(const o of segments){const dx=x-o.x,dz=z-o.z,t=clamp((dx*o.u+dz*o.v)*o.i,0,1),a=dx-o.u*t,b=dz-o.v*t;d2=Math.min(d2,a*a+b*b)}
 return Math.sqrt(d2)
}
function toyRobotStatic89(S,x,z,k,props){
 let d=Math.min(PLAY_X*k-Math.abs(x),PLAY_Z*k-Math.abs(z));
 // Spinner and rail are intentionally not crossed, including the complete
 // swept train route rather than only the current locomotive position.
 if(S.spin)d=Math.min(d,Math.hypot(x,z)-S.spin.base*k-.55);
 d=Math.min(d,toyRobotTrack89(S,x/k,z/k)*k-.95*k);
 const B=S.toyBridge80;if(B&&k>=.73)d=Math.min(d,Math.max(Math.abs(x-B.x*k)-B.L*k,Math.abs(z-B.z*k)-B.W*k/2));
 for(const o of S.obst){const inner=o.design==='rocket'||o.design==='rings',f=inner?Math.max(k,o.design==='rocket'?.695:.63):1;d=Math.min(d,Math.hypot(x-(o.bx??o.x)*f,z-(o.bz??o.z)*f)-o.r)}
 for(const o of S.fires)d=Math.min(d,Math.hypot(x-(o.bx??o.x),z-(o.bz??o.z))-o.r);
 for(const o of S.tele)d=Math.min(d,Math.hypot(x-(o.bx??o.x),z-(o.bz??o.z))-1.4);
 for(const r of S.ramps){const co=Math.cos(r.a),si=Math.sin(r.a),drift=r.len*(1-k),dx=x-r.bx*k+si*drift,dz=z-r.bz*k+co*drift,u=dx*si+dz*co,v=dx*co-dz*si;
  d=Math.min(d,Math.max(Math.abs(u-r.len/2)-r.len/2,Math.abs(v)-r.w/2))
 }
 if(props)for(const o of S.props||[])if(!o.dead&&!o.fall)d=Math.min(d,Math.hypot(x-(o.hx??o.x),z-(o.hz??o.z))-o.r);
 return d
}
function toyRobotInit89(S){
 if(S.robots89||!S.train?.T.route||!S.props)return;
 // Prefer open park pockets between house blocks, with a deterministic fallback
 // to other free pockets. Nothing is placed on tracks, ramps or bridges.
 const candidates=[[-18,0,2.2,3.0],[18,-24,2.0,1.5],[-18,24,2.0,1.5],[-18,-24,2.0,1.5],[18,26,2,1.2],[-32,-22,1.6,1.4],[32,22,1.6,1.4],[11,22,1.1,1.1],[-32,17,1.4,1.2],[-21,-7,1.4,1.4],[-20,6,1.4,1.4],[11,-21,1.3,1.3],[-32,5,1.2,1.2],[32,3,1.2,1.2]];
 // Compact routes in scarce free space are still real walking loops.
 for(let z=-26;z<=26;z+=6)for(let x=-32;x<=32;x+=7)candidates.push([x,z,1.5,1.25]);
 const result=[];S.robots89=result;
 const P=S.train.T.pts;S.robotTrack89=P.map((a,i)=>{const b=P[(i+1)%P.length],u=b[0]-a[0],v=b[1]-a[1];return {x:a[0],z:a[1],u,v,i:1/(u*u+v*v||1)}});
 const pathClear=(p,k,props)=>{let d=Infinity;for(let i=0;i<24;i++){const q=toyRobotPath89(p,i*Math.PI/12);d=Math.min(d,toyRobotStatic89(S,q.x,q.z,k,props));if(d<.78)return d}return d};
 for(const p of candidates){
  if(result.some(q=>Math.hypot(q.path[0]-p[0],q.path[1]-p[1])<8)||pathClear(p,1,true)<1.05)continue;
  const clear=pathClear(p,1,true);
  // A fixed route doesn't slide with the shrinking table. Calculate the
  // earliest clearance loss in advance; fold down to a point while it is
  // still comfortably far from the moving lip or railway.
  let retire=.70;for(let k=.98;k>=.70;k-=.02){if(pathClear(p,k,false)<1.05){retire=Math.min(.99,k+.035);break}}
  if(retire>.955)continue;const r=toyRobotScoped89(result.length);r.path=p;r.clear=clear;r.retire=retire;
  r.phase=result.length*2.08;r.speed=.41+result.length*.035;S.root.add(r.g);result.push(r);if(result.length===3)break
 }
}
function toyRobotUpdate89(S,t,k){
 if(!S.train?.T.route)return;
 if(!S.robots89)return;
 for(const r of S.robots89){
  const u=clamp((k-r.retire)/.038,0,1);
  if(u<=0){r.g.visible=false;continue}
  // Cheap visual cadence; no locomotion is written to the simulation.
  if(r.stamp>=0&&t>=r.stamp&&t-r.stamp<1/30&&Math.abs(k-r.lastK)<.005)continue;
  r.stamp=t;r.lastK=k;
  const q=toyRobotPath89(r.path,t*r.speed+r.phase),phase=t*10.8+r.phase,sw=Math.sin(phase),angle=sw*.34;
  let d=10;
  // Fold out of the picture if a player, AI or loose toy is about to
  // occupy this position. The robot never interferes with collision, input
  // or item collection and never clips through the car body.
  for(const c of G.cars||[])if(c.alive&&!c.falling&&c.y<1.6)d=Math.min(d,Math.hypot(q.x-c.x,q.z-c.z)-Math.hypot(c.hl,c.hw)-.48);
  for(const o of S.props||[])if(!o.dead&&!o.fall&&o.y<1.5)d=Math.min(d,Math.hypot(q.x-o.x,q.z-o.z)-o.r-.48);
  for(const w of S.train.wag)d=Math.min(d,Math.hypot(q.x-w.x,q.z-w.z)-w.r-.48);
  const a=clamp((d-.35)/1.05,0,1),v=u*a;
  r.g.visible=v>.04;if(!r.g.visible)continue;r.g.scale.setScalar(v);r.g.position.set(q.x,0,q.z);r.g.rotation.y=q.yaw;
  // Stiff, spring-driven gait with opposing arms, rounded planted feet,
  // and a small body rise so the soles don't pass through the rug.
  r.pose.position.y=.025+Math.max(0,.54*Math.cos(angle)+.265*Math.abs(Math.sin(angle))-.54);
  for(let i=0;i<2;i++){const s=i?1:-1;r.legs[i].rotation.x=s*angle;r.arms[i].rotation.x=-s*angle*.82}
 }
}

function toyRoute80(center109=false){
 // Single non-intersecting serpentine loop. The new inner north/south
 // straight runs precisely through the middle of the overpass at x=0.
 // The return arm stays outside the ramp toes and toy stacks.
 const P=center109?[[-28,-15],[0,-15],[0,12],[18,12],[18,-15],[28,-15],[28,18],[-28,18]]:[[-28,-15],[-7,-15],[-7,-6],[5,-6],[5,-15],[21,-15],[21,18],[7,18],[7,12],[-28,12]],pts=[];
 const approach=(v,t,d)=>{const l=Math.hypot(t[0]-v[0],t[1]-v[1]);return [v[0]+(t[0]-v[0])*d/l,v[1]+(t[1]-v[1])*d/l]};
 for(let i=0;i<P.length;i++){
  const p=P[i],a=approach(p,P[(i+P.length-1)%P.length],2.6),b=approach(p,P[(i+1)%P.length],2.6);
  for(let j=0;j<=16;j++){const t=j/16,q=1-t;pts.push([q*q*a[0]+2*q*t*p[0]+t*t*b[0],q*q*a[1]+2*q*t*p[1]+t*t*b[1]])}
 }
 const cum=[0];for(let i=1;i<=pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i%pts.length][0]-pts[i-1][0],pts[i%pts.length][1]-pts[i-1][1]));
 return {route:true,pts,cum,len:cum[cum.length-1]}
}
function toyRoutePoint80(T,d){
 d=((d%T.len)+T.len)%T.len;let lo=0,hi=T.pts.length;
 while(hi-lo>1){const i=(lo+hi)>>1;if(T.cum[i]<=d)lo=i;else hi=i}
 const a=T.pts[lo],b=T.pts[(lo+1)%T.pts.length],t=(d-T.cum[lo])/(T.cum[lo+1]-T.cum[lo]);
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
}
function toyRoutePose80(T,s){
 const [x,z]=toyRoutePoint80(T,s),a=toyRoutePoint80(T,s-.06),b=toyRoutePoint80(T,s+.06);
 return {x,z,a:Math.atan2(b[0]-a[0],b[1]-a[1])}
}
function toyTrainPose80(T,s){
 if(T.route)return toyRoutePose80(T,s);
 return {x:Math.sin(s)*T.a,z:Math.cos(s)*T.b,a:Math.atan2(Math.cos(s)*T.a,-Math.sin(s)*T.b)}
}
function toyTrackDistance80(T,x,z){
 if(!T.route)return Math.abs(Math.hypot(x/T.a,z/T.b)-1)*Math.min(T.a,T.b);
 let d=Infinity;for(let i=0;i<T.pts.length;i++){const a=T.pts[i],b=T.pts[(i+1)%T.pts.length];d=Math.min(d,laneDistance(x,z,...a,...b))}return d
}
const TOY_BRIDGE80={x:21,z:0,L:11,F:3.3,W:5.2,H:3.05};
function toyBridgeBuild80(root){
 const B={...TOY_BRIDGE80,x:G?.toyCenter109?0:TOY_BRIDGE80.x,wide90:G?.bridge90===true,g:new THREE.Group(),on:true,k:1};if(B.wide90)B.W=7.6;root.add(B.g);B.g.userData.keep=true;
 // A wooden toy railway overpass with painted driving panels and a raised,
 // steel-framed centre span. Use six shared materials so the existing map
 // merger can batch the construction by material, not by individual screw.
 const oak=toyWoodMat72('oak'),steel=std(0x465b63,{roughness:.54,metalness:.22,flatShading:false}),road=std(0x4e5659,{roughness:.91}),cream=std(0xe4d6aa,{roughness:.74}),rail=std(0xb77b35,{roughness:.62,metalness:.12}),nuts=std(0x858b88,{roughness:.44,metalness:.40});
 const add=(m,w,h,d,x,y,z,rz=0,shadow=true)=>{const o=new THREE.Mesh(box(w,h,d),m);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=shadow;o.receiveShadow=true;B.g.add(o);return o};
 const beam=(m,x0,y0,x1,y1,z,h,d,shadow=true)=>add(m,Math.hypot(x1-x0,y1-y0),h,d,(x0+x1)/2,(y0+y1)/2,z,Math.atan2(y1-y0,x1-x0),shadow);
 const side=B.W*.5,plateH=.24,h=B.H,F=B.F,L=B.L;
 const grade=(u)=>toyBridgeHeight80(B,u);
 // Reuse the proven physical road surface exactly. Solid approach wedges
 // close the visible gap beneath each slope, where physics already blocks
 // side entry. The central 6.6-unit span remains hollow.
 add(road,F*2,plateH,B.W,0,h-.12,0);
 for(const sign of [-1,1]){
  const run=L-F,a=Math.atan2(h,run),len=Math.hypot(h,run),center=sign*(L+F)/2;
  add(road,len,.18,B.W,center,h/2-.08,0,-sign*a);
  const s=new THREE.Shape();s.moveTo(sign*F,.015);s.lineTo(sign*L,.015);s.lineTo(sign*F,h-.17);s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:B.W-.11,bevelEnabled:false});geo.translate(0,0,-side+.055);
  const wedge=new THREE.Mesh(geo,oak);toyWoodUV72(wedge,12);wedge.castShadow=true;wedge.receiveShadow=true;B.g.add(wedge);
  // Longitudinal structural rails form the deck's exposed edge, flush above
  // its old underside; painted edge lines and panel joins read at game zoom.
  for(const zsign of [-1,1]){
   const z=zsign*(side-.08),w=zsign*(side-.23);
   beam(steel,sign*F,h-.145,sign*L,.015,z,.25,.13);
   beam(cream,sign*F,h+.017,sign*L,.017,w,.028,.075,false);
   // Continuous sloping edge guard with two slim horizontal bars.
   for(const y of [.27,.58]){const end=B.wide90?L-1.22:L;beam(rail,sign*F,h+y,sign*end,grade(end)+y,z,.095,.105);if(B.wide90)beam(rail,sign*end,grade(end)+y,sign*L,.035,z,.095,.105)}
   for(let i=1;i<=6;i++){
    const u=sign*(F+(L-F)*i/6),y=grade(u);
    if(!B.wide90||i<6){add(steel,.11,.62,.13,u,y+.31,z);add(nuts,.19,.055,.19,u,y+.025,z,0,false);add(cream,.14,.12,.15,u,y+.56,z,0,false)}
   }
   // Recessed-looking braces on the solid wooden approaches, with small
   // bolt heads. These parts never intrude into the underpass opening.
   for(let i=1;i<=3;i++){
    const u=sign*(F+(L-F)*i/4),y=grade(u);
    add(steel,.14,Math.max(.15,y-.22),.06,u,Math.max(.1,(y-.22)/2),z,0,false);
    add(nuts,.23,.055,.06,u,Math.max(.08,y-.31),z+zsign*.042,0,false);
   }
  }
  for(let i=0;i<5;i++){
    const u=sign*(F+.62+i*1.35),y=grade(u);
    add(cream,.66,.022,.10,u,y+.016,0,-sign*a,false);
  }
  // Existing piers are genuine colliders; steel shoes and a slim crosshead
  // make the same supports visually credible without enlarging the floor
  // footprint or reducing the central clearance.
  add(oak,.50,h-.24,.75,sign*2.15,(h-.24)/2,0);
  add(steel,.58,.15,.82,sign*2.15,.075,0);
  add(steel,.58,.17,.80,sign*2.15,h-.325,0);
  add(oak,.62,.22,B.W,sign*2.15,h-.31,0);
  // Crosshead detail lies in the existing beam volume, not in train space.
  add(steel,.65,.16,B.W-.05,sign*2.15,h-.29,0);
 }
 // Central span is a painted steel box girder. The bottom of these edge
 // members remains at the measured 2.81 clearance above the railway.
 for(const zsign of [-1,1]){
  const z=zsign*(side-.08),w=zsign*(side-.23);
  add(steel,F*2,plateH,.15,0,h-.12,z);
  add(cream,F*2,.028,.075,0,h+.017,w,0,false);
  for(const y of [.27,.58])beam(rail,-F,h+y,F,h+y,z,.095,.105);
  // Close the slope/deck transition without a visual fence break.
  for(let i=0;i<=6;i++){
   const u=-F+2*F*i/6;add(steel,.11,.62,.13,u,h+.31,z);
   add(nuts,.19,.055,.19,u,h+.025,z,0,false);
   add(cream,.14,.12,.15,u,h+.56,z,0,false);
  }
  for(const u of [-2.7,-1.7,-.7,.7,1.7,2.7]){
   add(nuts,.10,.085,.035,u,h-.12,z+zsign*.09,0,false)
  }
 }
 for(let i=-2;i<=2;i++)add(cream,.66,.022,.1,i*1.18,h+.016,0,0,false);
 // Small expansion seams across the toy deck: one continuous physical
 // driving surface, only markings on top (well beyond z-fighting bias).
 for(const sign of [-1,1])add(steel,.047,.016,B.W-.49,sign*F,h+.012,0,0,false);
 if(G?.toyCenter109){
   // A miniature bridge marker with railway symbol on the truss, not the road.
   const signTex=cg('toyCenter109-rail-sign',()=>canvasTex(192,96,(ctx,w,h)=>{
     ctx.fillStyle='#f0ce72';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#32434a';ctx.lineWidth=7;ctx.strokeRect(4,4,w-8,h-8);
     ctx.fillStyle='#30434a';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.fillText('RAIL',w/2,40);
     ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(62,53);ctx.lineTo(62,82);ctx.moveTo(130,53);ctx.lineTo(130,82);for(let z=55;z<=80;z+=8){ctx.moveTo(50,z);ctx.lineTo(142,z)}ctx.stroke();
   }));
   const m=cg('toyCenter109-rail-sign-m',()=>new THREE.MeshBasicMaterial({map:signTex,side:THREE.DoubleSide}));
   for(const sg of [-1,1]){const sign=new THREE.Mesh(cg('toyCenter109-rail-sign-g',()=>new THREE.PlaneGeometry(1.25,.625)),m);sign.position.set(0,h+.25,sg*(side+.01));sign.rotation.y=sg<0?Math.PI:0;B.g.add(sign)}
 }
 B.g.position.set(B.x,0,B.z);return B
}
function toyBridgeHeight80(B,u){return B.H*clamp((B.L-Math.abs(u))/(B.L-B.F),0,1)}
function toyBridgeUpdate80(S,k){
 const B=S.toyBridge80;if(!B)return;B.k=k;B.on=k>=.73;B.g.visible=k>.69;B.g.scale.set(k,1,k);B.g.position.set(B.x*k,-6*clamp((.73-k)/.04,0,1)**2,B.z*k);
}
function toyBridgeClear80(B,x,z){
 if(!B?.on)return Infinity;return Math.max(Math.abs(x-B.x*B.k)-B.L*B.k,Math.abs(z-B.z*B.k)-B.W/2*B.k)
}
function toyBridgeStep80(c,dt,previous,post=false){
 const B=MP?.toyBridge80;if(!B)return false;if(B.wide90)return toyBridgeStep90(B,c,dt,previous,post);
 const supported=c.toyBridge80===B;
 if(!B.on){if(supported){c.toyBridge80=null;c.air=true;c.vy=0}return false}
 const k=B.k,u=(c.x-B.x*k)/k,v=(c.z-B.z*k)/k;
 const du=(Math.abs(Math.sin(c.a))*c.hl+Math.abs(Math.cos(c.a))*c.hw)/k,dv=(Math.abs(Math.cos(c.a))*c.hl+Math.abs(Math.sin(c.a))*c.hw)/k;
 if(!supported&&(Math.abs(u)>B.L+du+1||Math.abs(v)>B.W/2+dv+1))return false;
 const old=previous||{x:c.x-c.vx*dt,z:c.z-c.vz*dt},pu=(old.x-B.x*k)/k,pv=(old.z-B.z*k)/k;
 const h=toyBridgeHeight80(B,u);
 if(supported&&!c.air&&Math.abs(u)<=B.L+.12){
   // Low guard rails hold full hull on the path (without stopping forward motion).
   const max=Math.max(.08,B.W/2-dv-.08);
   if(Math.abs(v)>max){const s=Math.sign(v);c.z=(B.z+s*max)*k;if(c.vz*s>0)c.vz*=-.12}
   c.y=h;c.onRamp=null;c.vy=0;return true
 }
 if(supported&&!c.air){c.toyBridge80=null;c.y=0;c.vy=0;return false}
 if(supported&&c.air)c.toyBridge80=null;
 // Airborne car can land on the deck but a ground car below it cannot snap up.
 if(!post&&c.air&&Math.abs(u)<B.L&&Math.abs(v)+dv<B.W/2&&c.vy<=0&&c.y>=h-.04&&c.y+c.vy*dt-.5*(G.grav||30)*dt*dt<=h){
   c.air=false;c.vy=0;c.y=h;c.onRamp=null;c.toyBridge80=B;c.rampFlight=false;return true
 }
 if(!c.air&&!post&&Math.abs(u)<B.L&&Math.abs(v)+dv<B.W/2&&h<.40&&Math.abs(pu)>Math.abs(u)&&Math.abs(pu)>B.L-.75){
   c.toyBridge80=B;c.y=h;c.onRamp=null;c.vy=0;return true
 }
 // Sloped ends are solid wedges. The middle is open from below, with
 // isolated piers; a player can follow the railway underneath.
 for(const sign of [-1,1]){
  const center=(B.x+sign*2.15)*k;
  if(c.y<B.H-.24)circleHit(c,{x:center,z:B.z*k,r:.42*k},0,0,.2);
  const r={x:(B.x+sign*B.L)*k,z:B.z*k,a:-sign*Math.PI/2,len:(B.L-B.F)*k,w:B.W*k,h:B.H};
  const q=rampHull77(c,r);if(rampOverlap77(q,r,c.y)){
   if(Math.abs(pv)>B.W/2-dv||Math.abs(q.v)>r.w/2||q.u>r.len-1e-4){rampPush77(c,r,q,Math.abs(q.v)>r.w/2||Math.abs(pv)>B.W/2-dv?Math.sign(q.v)||1:0)}
  }
 }
 return false
}

// The bridge is a continuous drivable surface, not a jump ramp.
// Sample both ends of the wheelbase so the leading wheels climb the toe
// before the car's centre enters, and the rear wheels leave naturally.
function toyBridgeSample90(B,c,u=(c.x-B.x*B.k)/B.k){
 const span=Math.max(.12,((c.ride?c.ride.base*.5:c.hl*.56)*Math.abs(Math.sin(c.a))+c.hw*.78*Math.abs(Math.cos(c.a)))/B.k);
 const a=toyBridgeHeight80(B,u-span),b=toyBridgeHeight80(B,u+span);
 return {span,h:(a+b)*.5,angle:Math.atan2(b-a,2*span*B.k)};
}
function toyBridgeStep90(B,c,dt,previous,post){
 const supported=c.toyBridge80===B;
 if(c.ufo||c.carried||c.leaf||c.falling)return false;
 if(!B.on){if(supported){c.toyBridge80=null;c.air=true;c.vy=0}return false}
 const k=B.k,u=(c.x-B.x*k)/k,v=(c.z-B.z*k)/k,half=B.W*.5;
 const du=(Math.abs(Math.sin(c.a))*(c.hl+.045)+Math.abs(Math.cos(c.a))*(c.hw+.045))/k;
 const dv=(Math.abs(Math.cos(c.a))*(c.hl+.045)+Math.abs(Math.sin(c.a))*(c.hw+.045))/k;
 if(!supported&&(Math.abs(u)>B.L+du+1||Math.abs(v)>half+dv+1))return false;
 const old=previous||{x:c.x-c.vx*dt,z:c.z-c.vz*dt,a:c.a};
 const pu=(old.x-B.x*k)/k,pv=(old.z-B.z*k)/k,sample=toyBridgeSample90(B,c,u);
 const max=Math.max(.04,half-dv-.08),within=Math.abs(v)<=max+.03;
 const setSupport=()=>{
   c.toyBridge80=B;c.y=sample.h;c.onRamp=null;c.vy=0;c.air=false;c.rampFlight=false;
   // At the guardrail, remove only the outward lateral velocity. Never
   // cancel longitudinal throttle or force a car to face a chosen direction.
   if(Math.abs(v)>max){
     const s=Math.sign(v);
     // A leading axle entering the low toe may overhang its edge, just
     // as on an ordinary ramp. Let inward motion finish the turn rather
     // than snapping the hull sideways before it has climbed.
     const limit=sample.h<.38&&c.vz*s<-.25?Math.max(max,half-.20):max;
     if(Math.abs(v)>limit){c.z=(B.z+s*limit)*k;if(c.vz*s>0)c.vz*=-.10}
   }
   return true
 };
 if(supported&&!c.air){
   if(Math.abs(u)<B.L+sample.span&&sample.h>.001)return setSupport();
   c.toyBridge80=null;c.y=0;c.vy=0;return false
 }
 if(supported&&c.air)c.toyBridge80=null;
 const h=sample.h;
 // Land from above only. Driving under the centre span cannot snap a car up.
 if(!post&&c.air&&Math.abs(u)<B.L&&within&&c.vy<=0&&c.y>=h-.04&&h>.02&&c.y+c.vy*dt-.5*(G.grav||30)*dt*dt<=h)return setSupport();
 // Accept entry from the open toe with a diagonal approach; a small
 // overlap at the very low edge is resolved inward rather than treating
 // it as a side-wall collision. No admission from the raised side or lip.
 const s=Math.sign(pu)||Math.sign(u)||1;
 const along=-s*c.vx,inward=(pu-u)*s>1e-5||(post&&Math.abs(pu-u)<.08&&Math.abs(pv-v)<.08&&along>.15),front=Math.abs(pu)>=B.L-sample.span-.22&&Math.abs(u)>=B.L-sample.span-.75;
 const toeV=v+c.vz/(Math.max(.001,along))*Math.max(0,Math.abs(u)-B.L);
 const normalFit=Math.abs(pv)<=max+.24&&Math.abs(v)<=max+.32;
 const converging=Math.abs(u)>=B.L-.35&&Math.abs(v)<=half+.33&&v*c.vz<0&&Math.abs(toeV)<half-(c.hw+.12)/k;
 const approach=front&&inward&&along>=Math.abs(c.vz)*.48&&(normalFit||converging);
 if(!c.air&&approach&&h>.001&&h<.65&&(!post||(Math.abs(pu-u)<.08&&Math.abs(pv-v)<.08)))return setSupport();
 if(!c.air&&approach&&h<=.001)return false;
 // Central railway remains open; only the real piers collide below deck.
 for(const sign of [-1,1]){
   const center=(B.x+sign*2.15)*k;
   if(c.y<B.H-.24)circleHit(c,{x:center,z:B.z*k,r:.42*k},0,0,.2);
   const r={x:(B.x+sign*B.L)*k,z:B.z*k,a:-sign*Math.PI/2,len:(B.L-B.F)*k,w:B.W*k,h:B.H};
   const q=rampHull77(c,r);if(!rampOverlap77(q,r,c.y))continue;
   const p=rampHull77(c,r,old.x,old.z,old.a??c.a),b=r.w*.5;
   // For genuine side entry resolve the side we came from, not the
   // opposite rail. Full SAT prevents going through the tall wedge.
   if(Math.abs(p.v)>b-p.dv+.025||Math.abs(q.v)>b){rampPush77(c,r,q,Math.sign(p.v)||Math.sign(q.v)||1)}
   else if(q.u>=r.len||p.u>=r.len)rampPush77(c,r,q,0);
   else if(q.u>0&&q.u<r.len&&c.y<toyBridgeHeight80(B,(c.x-B.x*k)/k)-.12){
     // Strong shove or an invalid lateral entry inside the solid slope.
     // Choose the closest exit, leaving the low/open toe available.
     const toe=q.u+q.du,side=b+q.dv-Math.abs(q.v),lip=r.len+q.du-q.u;
     if(toe<side&&toe<lip){c.x-=q.s*(toe+.012);c.z-=q.co*(toe+.012);const vn=c.vx*q.s+c.vz*q.co;if(vn>0){c.vx-=q.s*vn*1.10;c.vz-=q.co*vn*1.10}}
     else rampPush77(c,r,q,lip<side?0:Math.sign(q.v)||1)
   }
 }
 return false
}

function toyRail74(T){
 const group=new THREE.Group(),N=T.route?Math.ceil(T.len/.48):144;
 const pose=i=>toyTrainPose80(T,i/N*(T.route?T.len:Math.PI*2));
 // Continuous non-overlapping elliptical ribbons, with true track normals.
 const strip=(offset,width,y,m)=>{
  const P=[],U=[],I=[];for(let i=0;i<=N;i++){const q=pose(i),x=q.x,z=q.z,dx=Math.sin(q.a),dz=Math.cos(q.a),l=1;
   for(const side of [-1,1]){const r=offset+side*width*.5;P.push(x-r*dz/l,y,z+r*dx/l);U.push(side*.5+.5,i*.11)}
   if(i<N){const n=i*2;I.push(n,n+2,n+1,n+1,n+2,n+3)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals();
  // Width orientation gives down-facing normals; enforce the upper face.
  if(geo.attributes.normal.getY(0)<0){for(let i=0;i<I.length;i+=3)[I[i+1],I[i+2]]=[I[i+2],I[i+1]];geo.setIndex(I);geo.computeVertexNormals()}
  const o=new THREE.Mesh(geo,m);o.receiveShadow=true;group.add(o)
 };
 strip(0,1.30,.064,toyWoodMat72('oak'));
 // One instanced draw, like the former merged tie mesh, but the rail bed
 // retains a single indexed box instead of N non-indexed copies of its
 // positions, normals, UVs and vertex colors. The painted shader is local-
 // position independent; exact colors are supplied as instanceColor.
 const tieSource=box(1.12,.045,.18),tieGeo=tieSource.clone();
 const tieMat=new THREE.MeshStandardMaterial({roughness:.48,metalness:.03,envMapIntensity:.34});
 toySurface74(tieMat,'paint');
 const tie=new THREE.InstancedMesh(tieGeo,tieMat,N);
 const bounds=new THREE.Box3().makeEmpty(),b=new THREE.Box3(),color=new THREE.Color();
 if(!tieSource.boundingBox)tieSource.computeBoundingBox();
 for(let i=0;i<N;i++){
  const q=pose(i),m=M4(q.x,.091,q.z,0,q.a,0);
  tie.setMatrixAt(i,m);tie.setColorAt(i,color.setHex(i%3===0?0x725039:0x9b704b));
  bounds.union(b.copy(tieSource.boundingBox).applyMatrix4(m))
 }
 // r128 uses the geometry bounds; this is a private aggregate, not a
 // mutation of the cached box shared with other toys and their colliders.
 tieGeo.boundingBox=bounds;tieGeo.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
 tie.instanceMatrix.needsUpdate=true;tie.instanceColor.needsUpdate=true;
 tie.receiveShadow=true;tie.castShadow=false;tie.userData.instancedDecor101=true;group.add(tie);
 const rail=std(0x5d6164,{metalness:.65,roughness:.36,flatShading:false});
 for(const x of [-.32,.32])strip(x,.088,.128,rail);
 return group
}
function toyWagon74(i){
 const g=new THREE.Group(),P=[],Q=[];
 const a=(geo,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,metal=false)=>(metal?Q:P).push([geo,new THREE.Color(c),M4(x,y,z,rx,ry,rz,sx,sy,sz)]);
 const b=(c,w,h,d,x,y,z,rz=0,metal=false)=>a(box(w,h,d),c,x,y,z,0,0,rz,1,1,1,metal);
 const tube=(c,r,h,x,y,z,rx=0,rz=0,metal=false)=>a(cyl(r,r,h,18),c,x,y,z,rx,0,rz,1,1,1,metal);
 const dark=0x303438,gold=0xc39c58,red=0x992f29,cream=0xe5d6b7;
 b(dark,1.08,.22,1.86,0,.41,0);b(red,1.12,.11,1.88,0,.56,0);
 for(const z of [-.98,.98]){b(dark,.28,.14,.18,0,.42,z);for(const x of [-.39,.39])tube(0x55595a,.085,.12,x,.50,z,Math.PI/2,0,true)}
 for(const x of [-1,1])for(const z of [-.62,0,.62]){
  if(i!==0&&z===0)continue;
  tube(dark,.245,.11,x*.52,.255,z,0,Math.PI/2);
  tube(i===0?red:0x777e81,.19,.035,x*.587,.255,z,0,Math.PI/2,true);
  tube(gold,.063,.045,x*.612,.255,z,0,Math.PI/2,true);
  if(i===0)for(let k=0;k<6;k++){const t=k*Math.PI/3;b(0xb9503e,.025,.13,.025,x*.613,.255+Math.cos(t)*.075,z+Math.sin(t)*.075,0,true)}
 }
 if(i===0){
  // Steam locomotive: cast boiler, smokebox, brass bands, cab glazing,
  // flared stack, headlamp and running board.
  tube(0x31564b,.425,1.18,0,1.00,.26,Math.PI/2);
  tube(dark,.419,.27,0,1.00,.79,Math.PI/2);
  tube(dark,.345,.06,0,1.00,.955,Math.PI/2);
  for(const z of [-.06,.43])tube(gold,.432,.045,0,1,z,Math.PI/2,0,true);
  b(0x31564b,1.03,.82,.64,0,1.01,-.59);
  b(dark,1.18,.13,.83,0,1.52,-.59);
  for(const x of [-1,1]){
   b(gold,.028,.38,.38,x*.527,1.18,-.60);
   b(0x304656,.038,.29,.29,x*.55,1.18,-.60);
   b(dark,.08,.08,1.64,x*.53,.66,0);
   b(gold,.035,.045,1.22,x*.63,.27,0,0,true);
  }
  tube(dark,.14,.40,0,1.54,.70);a(cyl(.22,.14,.14,18),dark,0,1.79,.70);
  tube(gold,.155,.20,0,1.48,.13,0,0,true);
  tube(0x45473c,.16,.12,0,1.49,.96,Math.PI/2);
  tube(cream,.116,.025,0,1.49,1.037,Math.PI/2);
  b(red,1.04,.16,.17,0,.59,.96);
  for(const x of [-.36,.36])tube(gold,.045,.035,x,.59,1.056,Math.PI/2,0,true);
  g.userData.ch=true;
 }else{
  const c=[0,0x3a698b,0x577951,0x8e3834][i];
  b(c,1.01,.70,1.67,0,.99,0);
  b(cream,1.04,.10,1.69,0,1.31,0);
  // Rounded roof extends over the carriage; individual recessed-looking
  // window frames and glazing read from the overhead camera.
  a(cg('toy74coachRoof',()=>new THREE.CylinderGeometry(.61,.61,1.76,16,1,false,-Math.PI*.40,Math.PI*.80)),dark,0,1.25,0,-Math.PI/2);
  b(dark,1.13,.14,1.76,0,1.38,0);
  for(const x of [-1,1])for(const z of [-.53,0,.53]){
   b(cream,.025,.32,.38,x*.516,1.09,z);
   b(0x334651,.035,.245,.305,x*.537,1.09,z);
   b(gold,.026,.035,.38,x*.55,.91,z,0,true)
  }
  for(const z of [-.843,.843]){b(dark,.34,.47,.035,0,.98,z);b(cream,.20,.21,.045,0,1.12,z*1.03)}
 }
 g.add(toyPaint74(P),toyPaint74(Q,true));return g
}
function toyAircraft74(){
 const pl=new THREE.Group(),P=[],Q=[];
 const a=(geo,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,metal=false)=>(metal?Q:P).push([geo,new THREE.Color(c),M4(x,y,z,rx,ry,rz,sx,sy,sz)]);
 const ell=cg('toy74planeEll',()=>new THREE.SphereGeometry(1,20,12));
 const red=0xad302c,ivory=0xe8cb91,navy=0x344c61,dark=0x363738;
 const body=cg('toy74fuselage',()=>new THREE.LatheGeometry([[-2.15,0],[-2.02,.12],[-1.42,.22],[-.60,.36],[.18,.47],[.85,.49],[1.54,.44],[1.93,.34],[2.12,.12],[2.13,0]].map(([z,r])=>new THREE.Vector2(r,z)),24));
 a(body,red,0,0,0,Math.PI/2);
 // A genuinely tapered, cambered wing from six cross-sections, rather
 // than a box. Top and lower surfaces meet at leading/trailing edge.
 const wing=(sections)=>{const pos=[],idx=[];for(const [x,front,back,y] of sections){const L=front-back;pos.push(x,y,front,x,y+.095,front-L*.34,x,y+.015,back,x,y-.045,front-L*.38)}
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<4;j++){const v=i*4+j,n=i*4+(j+1)%4;idx.push(v,n,v+4,n,n+4,v+4)}idx.push(0,2,1,0,3,2);const n=4*(sections.length-1);idx.push(n,n+1,n+2,n,n+2,n+3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals();return g};
 const wg=wing([[-2.96,.28,-.48,.19],[-2.6,.64,-.63,.105],[-.45,.82,-.77,0],[.45,.82,-.77,0],[2.6,.64,-.63,.105],[2.96,.28,-.48,.19]]);
 a(wg,ivory,0,-.08,.37);
 const tg=wing([[-1.1,-1.34,-2.05,.08],[0,-1.19,-2.10,0],[1.1,-1.34,-2.05,.08]]);
 a(tg,ivory,0,.05,0);
 const fin=wing([[-.05,-1.42,-2.06,0],[.40,-1.51,-2.02,0],[.98,-1.88,-2.08,0]]);
 a(fin,red,0,.12,0,0,0,Math.PI/2);
 a(ell,navy,0,.405,.16,0,0,0,.29,.29,.64);
 a(ell,ivory,0,.36,-.46,0,0,0,.3,.065,.09);
 for(const s of [-1,1]){
  a(box(.055,.54,.055),dark,s*.47,-.39,.49,0,0,s*.48,1,1,1,true);
  a(cyl(.215,.215,.12,14),dark,s*.58,-.59,.48,0,0,Math.PI/2);
  a(cyl(.11,.11,.14,12),0xaeb0a9,s*.58,-.59,.48,0,0,Math.PI/2,1,1,1,true);
  a(box(.17,.024,.72),red,s*2.35,.055,.38,0,0,s*.06)
 }
 a(cyl(.18,.22,.29,16),0xbfc3bf,0,0,2.13,Math.PI/2,0,0,1,1,1,true);
 pl.add(toyPaint74(P),toyPaint74(Q,true));
 const prop=new THREE.Group();prop.position.z=2.31;
 const pm=std(0x534135,{roughness:.38,metalness:.05,flatShading:false});
 for(const s of [-1,1]){const blade=new THREE.Mesh(ell,pm);blade.position.x=s*.51;blade.scale.set(.57,.105,.046);blade.rotation.z=s*.16;prop.add(blade)}
 const cap=new THREE.Mesh(ell,std(0xc8cac0,{roughness:.3,metalness:.55}));cap.scale.set(.16,.16,.16);prop.add(cap);pl.add(prop);
 return {pl,prop}
}

// ---------- KIDS ROOM (play mat on a table) ----------
const toysTop=new THREE.Group(),toysOld=new THREE.Group(),toysLegs=new THREE.Group(),toyTableShadows73=[];
function toyTableVisual73(k){
 toysTop.scale.set(TOY_X*k,1,TOY_Z*k);
 for(const l of toysLegs.children)l.position.set(l.userData.bx*TOY_X*k,l.position.y,l.userData.bz*TOY_Z*k);
 for(const q of toyTableShadows73){if(q===toyTableShadows73[0])q.scale.set(58*toyScale73*k,1,46*toyScale73*k);else{q.position.x=q.userData.bx*TOY_X*k;q.position.z=q.userData.bz*TOY_Z*k}}
}toysOld.userData.keep=toysLegs.userData.keep=true; // legs follow the shrinking table top
 // toysOld: parts the Blender model replaces
{const g=new THREE.Group();scene.add(g);mapGroups.toys=g;g.add(toysTop);toysTop.scale.set(TOY_X,1,TOY_Z);g.add(toysOld);g.add(toysLegs);
 const mat=canvasTex(1024,800,(x)=>{x.fillStyle='#8cae73';x.fillRect(0,0,1024,800);texNoise(x,1024,800,9000,.05);
   // river and pond
   x.fillStyle='#79adc5';x.beginPath();x.moveTo(0,620);x.bezierCurveTo(200,560,300,720,520,680);x.bezierCurveTo(700,650,800,760,1024,700);x.lineTo(1024,760);x.bezierCurveTo(800,800,700,700,520,730);x.bezierCurveTo(300,770,200,610,0,680);x.fill();
   // Authored streets, plots, driveways and park greenery share exact
   // coordinates with FEAT.toys. Canvas top maps to world -Z.
   const U=u=>(u+24)*1024/48,V=v=>(v+19)*800/38,SU=1024/48,SV=800/38;
   const boxInk=(a,b,c,d,col)=>{x.fillStyle=col;x.fillRect(U(a),V(b),(c-a)*SU,(d-b)*SV)};
   const strip=(a,b,c,d,w,col,dash=[])=>{
     x.save();x.translate(U(0),V(0));x.scale(SU,SV);x.strokeStyle=col;
     x.lineWidth=w;x.lineCap='butt';x.lineJoin='round';x.setLineDash(dash);
     x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();x.restore();
   };
   // A grass/brick plot belongs to each real 3-D property, not an unrelated
   // second cartoon house. The front path turns toward the nearest street.
   const lots=TOY_FEATURES_BASE.obst.filter(o=>['cottage','castle','station','shop'].includes(o[3]));
   for(const [a,b,r,kind] of lots){
     const pad=r+.15,sg=Math.sign(a),sz=Math.sign(b),front=b-sz*pad,near=Math.abs(a)>10?sg*11.5:0;
     boxInk(a-pad,b-pad,a+pad,b+pad,'#d7cdb5');
     boxInk(a-pad+.16,b-pad+.16,a+pad-.16,b+pad-.16,kind==='station'||kind==='shop'?'#bab9af':'#a6b27c');
     strip(a,front,a,front-sz*.56,.53,'#e1d4b5');
     strip(a,front-sz*.56,near,front-sz*.56,.53,'#e1d4b5');
     // Printed miniature garden borders and door approaches hug their own
     // property. No road or duplicate painted house extends into adjacent lots.
     for(const side of [-1,1]){
       const edge=a+side*(pad-.27);
       strip(edge,b-pad+.35,edge,b+pad-.35,.10,'#eee0bc');
       if(kind==='cottage'||kind==='castle')for(let q=-1;q<=1;q++){
         x.fillStyle=q%2?'#e7bd53':'#d18b70';x.beginPath();x.ellipse(U(edge-side*.20),V(b+q*.53),.09*SU,.10*SV,0,0,6.29);x.fill();
       }
     }
     for(let q=-1;q<=1;q++)boxInk(a+q*.16-.045,front-sz*.27-.045,a+q*.16+.045,front-sz*.27+.045,'#b3a68e');
   }
   // The pine print sits under its physical tree, and soft grass patterns
   // remain only in the open lawn (never under roads, ramps or house pads).
   const R=surfaceSeed('toy108:plots');
   const blocked=(a,b,pad=.64)=>TOY_PRINT_ROADS108.some(([ax,az,bx,bz,hw])=>laneDistance(a,b,ax,az,bx,bz)<hw+pad)
      ||TOY_FEATURES_BASE.obst.some(([ox,oz,r])=>Math.hypot(a-ox,b-oz)<r+pad+.28);
   for(const [a,b,r,kind] of TOY_FEATURES_BASE.obst){
     if(kind==='pine'){
       x.fillStyle='#648953';x.beginPath();x.ellipse(U(a),V(b),r*SU*1.14,r*SV*1.14,0,0,Math.PI*2);x.fill();
     }
   }
   for(let i=0;i<35;i++){
     const a=R()*44-22,b=R()*34-17;if(blocked(a,b,.8)||b>10.2&&b<16.9)continue;
     x.fillStyle='#6b9b59';x.beginPath();x.ellipse(U(a),V(b),.65*SU,.65*SV,0,0,Math.PI*2);x.fill();
     x.fillStyle='#87b475';x.beginPath();x.ellipse(U(a-.12),V(b-.10),.28*SU,.28*SV,0,0,Math.PI*2);x.fill();
   }
   // Parking lot needs a driveway, clear stalls and a pedestrian link.
   // The northeast plot is free of a house/portal and is joined by a short
   // printed entrance to the main street. Keep its asphalt separate from grass.
   const pa=18.0,pb=-5.0;
   boxInk(pa-2.7,pb-1.6,pa+2.7,pb+1.6,'#a4a4a0');
   strip(pa,pb+1.6,pa,0,1.75,'#626568');
   for(let i=-2;i<=2;i++)strip(pa+i*.9,pb-1.48,pa+i*.9,pb-.41,.065,'#f4eedc');
   x.fillStyle='#f8efd9';x.font='bold 22px Arial';x.textAlign='center';x.fillText('P',U(pa),V(pb+.78));x.textAlign='start';
   // Single road network: shoulders first, then road surfaces. Draw no
   // dividing stripe through intersections or village lots.
   for(const [a,b,c,d,hw] of TOY_PRINT_ROADS108)strip(a,b,c,d,hw*2+.23,'#d6b774');
   for(const [a,b,c,d,hw] of TOY_PRINT_ROADS108)strip(a,b,c,d,hw*2,'#565d63');
   const paintLane=(a,b,c,d,hw)=>{
     const h=b===d,L=Math.hypot(c-a,d-b),u=(c-a)/L,v=(d-b)/L;
     // Keep centre/edge paint out of crosswalk intersections.
     let t=.35;
     while(t<L-.35){
       const A=a+t*u,B=b+t*v,T=Math.min(L-.35,t+.88),C=a+T*u,D=b+T*v,mid=(t+T)/2,X=a+mid*u,Z=b+mid*v;
       const cross=TOY_PRINT_ROADS108.some(([ax,az,bx,bz,w])=>(az===bz)!==h&&laneDistance(X,Z,ax,az,bx,bz)<w+.85);
       if(!cross){
         strip(A,B,C,D,.075,'#fff3d3');
         for(const s of [-1,1])strip(A-v*s*(hw-.12),B+u*s*(hw-.12),C-v*s*(hw-.12),D+u*s*(hw-.12),.065,'#e7bf60');
       }
       t+=1.72;
     }
   };
   for(const q of TOY_PRINT_ROADS108)paintLane(...q);
   // Zebra crossings immediately before the main / side junctions.
   for(const a of [-11.5,0,11.5])for(const s of [-1,1])for(let i=-2;i<=2;i++){
      const hw=a===0?2.16:1.26;
      boxInk(a+i*hw/2.5-.105,s*3.1-.29,a+i*hw/2.5+.105,s*3.1+.29,'#fff2dc');
   }
   x.strokeStyle='#ffd23f';x.lineWidth=14;x.strokeRect(7,7,1010,786);x.strokeStyle='#ff3b5c';x.lineWidth=5;x.setLineDash([18,14]);x.strokeRect(22,22,980,756);x.setLineDash([]);toyWeave72(x,1024,800)});
 const wood=(c1,c2,n)=>canvasTex(512,512,(x)=>{for(let i=0;i<n;i++){x.fillStyle=i%2?c1:c2;x.fillRect(0,i*512/n,512,512/n);x.fillStyle='rgba(0,0,0,.12)';x.fillRect(0,i*512/n,512,2);
   x.strokeStyle='rgba(90,50,20,.15)';x.lineWidth=2;for(let k=0;k<4;k++){x.beginPath();const y=i*512/n+rnd(6,512/n-6);x.moveTo(0,y);x.bezierCurveTo(170,y+rnd(-5,5),340,y+rnd(-5,5),512,y);x.stroke()}}});
 const tableM=toyWoodMat72('oak');
  arenaSurfaces.set('toys',mat);
 const rug=new THREE.Mesh(box(36,.12,28),[tableM,tableM,toySurface74(new THREE.MeshStandardMaterial({map:mat,roughness:.95}),'cloth'),tableM,tableM,tableM]);rug.position.y=-.06;toysTop.userData.matTex=mat;rug.receiveShadow=true;toysTop.add(rug);
 // fringe of the play mat
 for(const sx of [-1,1])for(let i=0;i<40;i++){const f=new THREE.Mesh(box(.5,.04,.08),std(0xfff0d0));f.position.set(sx*18.2,-.03,-13.6+i*.7);toysTop.add(f)}
 const top=new THREE.Mesh(box(39,1.2,31),tableM);top.position.y=-.72;top.receiveShadow=true;toysTop.add(top);
 const legM=toyWoodMat72('oak');
 for(const sx of [-1,1])for(const sz of [-1,1]){const l=new THREE.Mesh(box(2,16,2),legM);l.position.set(sx*17,-9.3,sz*13);l.userData.bx=sx*17;l.userData.bz=sz*13;l.userData.keep=true;toysLegs.add(l)}
 // room: floor, rug, walls, window, bed, shelf
 const floorT=toyWood72('floor');
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(220,220),toyWoodMat72('floor'));floor.rotation.x=-Math.PI/2;floor.position.y=-17.3;floor.receiveShadow=true;g.add(floor);
 const carpet=new THREE.Mesh(new THREE.CircleGeometry(42.5,48),new THREE.MeshStandardMaterial({map:canvasTex(256,256,(x)=>{const c=['#ac8482','#cab99c','#90a5a9','#a2a984','#baa9a0'];for(let i=10;i>0;i--){x.fillStyle=c[i%5];x.beginPath();x.arc(128,128,i*12.8,0,7);x.fill()}toyWeave72(x,256,256)}),roughness:1}));
 carpet.rotation.x=-Math.PI/2;carpet.position.y=-17.2;carpet.receiveShadow=true;g.add(carpet);carpet.material.color.setHex(0xe4ddce);
 const under=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,color:0x1a0c06,opacity:.75}));under.scale.set(58*toyScale73,1,46*toyScale73);under.position.y=-17.1;under.userData.keep=true;g.add(under);toyTableShadows73.push(under);for(const sx of [-1,1])for(const sz of [-1,1]){const lb=new THREE.Mesh(under.geometry,under.material);lb.scale.set(6,1,6);lb.userData.keep=true;lb.userData.bx=sx*17;lb.userData.bz=sz*13;lb.position.set(sx*17*TOY_X,-17.08,sz*13*TOY_Z);g.add(lb);toyTableShadows73.push(lb)}
 const wp=canvasTex(256,256,(x)=>{x.fillStyle='#d5dce0';x.fillRect(0,0,256,256);x.fillStyle='#c9d1d6';for(let i=0;i<8;i++)x.fillRect(i*32,0,16,256);x.fillStyle='#e2d9bf';x.font='28px sans-serif';for(let i=0;i<6;i++)x.fillText('★',rnd(0,230),rnd(20,250))});
 wp.wrapS=wp.wrapT=THREE.RepeatWrapping;wp.repeat.set(8,3);const wallM=new THREE.MeshLambertMaterial({map:wp});
 const back=new THREE.Mesh(new THREE.PlaneGeometry(220,70),wallM);back.position.set(0,17.7,-73);g.add(back);
 const left=new THREE.Mesh(new THREE.PlaneGeometry(220,70),wallM);left.rotation.y=Math.PI/2;left.position.set(-92,17.7,0);g.add(left);
 const right=left.clone();right.rotation.y=-Math.PI/2;right.position.x=92;g.add(right);
 // toy plane flying circles above the table
 {const {pl,prop}=toyAircraft74();g.add(pl);pl.name='toy74:aircraft';pl.userData.anim=1;pl.userData.keep=true;
  const str=new THREE.Mesh(cyl(.02,.02,30,4),std(0xffffff));str.userData.anim=1;g.add(str);
  mapAnim.push(t=>{if(!g.visible)return;const a=t*.35;pl.position.set(Math.sin(a)*14*toyScale73,7.5+Math.sin(t*1.1)*.6,Math.cos(a)*10*toyScale73);pl.rotation.set(0,Math.atan2(14*Math.cos(a),-10*Math.sin(a)),-.27);prop.rotation.z=t*40;
    const px=pl.position.x,py=pl.position.y+.45,pz=pl.position.z;
    str.position.set(px/2,(py+37.5)/2,pz/2);
    const dir=new THREE.Vector3(-px,37.5-py,-pz);str.scale.y=dir.length()/30;str.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize())})}
 // wind-up robot walking on the floor
 {const rb=new THREE.Group();g.add(rb);const mm=std(0xc0c8d8,{metalness:.7,roughness:.3});const bd=new THREE.Mesh(box(4,5,3),mm);bd.position.y=4.5;rb.add(bd);
  const hd=new THREE.Mesh(box(3,2.5,2.6),mm);hd.position.y=8.3;rb.add(hd);for(const sx of [-1,1]){const e=new THREE.Mesh(cyl(.35,.35,.2,12),new THREE.MeshBasicMaterial({color:0xff3020}));e.rotation.x=Math.PI/2;e.position.set(sx*.7,8.5,1.35);rb.add(e)}
  const legs=[];for(const sx of [-1,1]){const l=new THREE.Mesh(box(1.2,2.4,1.4),std(0x4d7cff));l.position.set(sx*1,1.2,0);rb.add(l);legs.push(l)}
  const key=new THREE.Mesh(box(.3,2,.3),std(0xffd23f));key.position.set(0,5,-1.8);rb.add(key);const ant=new THREE.Mesh(cyl(.08,.08,1.5,6),mm);ant.position.y=10.3;rb.add(ant);
  rb.traverse(o=>{if(o.isMesh)o.castShadow=true});rb.position.y=-17.3;rb.userData.anim=1;
  mapAnim.push(t=>{if(!g.visible)return;const a=t*.12;rb.position.x=-44+Math.sin(a)*12;rb.position.z=-41+Math.cos(a)*5;rb.rotation.y=a+Math.PI/2;
    legs[0].position.z=Math.sin(t*6)*.5;legs[1].position.z=-Math.sin(t*6)*.5;rb.position.y=-17.3+Math.abs(Math.sin(t*6))*.25;key.rotation.z=t*3})}
 // sunbeams from the window
 {const bm=toyBeam74();
  for(let i=0;i<3;i++){
    const x=-16+i*9,y=17.7+i*2.8,z=-71.5,fall=y+2.6,k=fall/9.5,ex=x+4.2*k,ez=z+36*k;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([x-3.4,y,z,x+3.4,y,z,ex-5.0,-2.6,ez,ex+5.0,-2.6,ez],3));// V follows height above the play mat; fade out before surface depth clips
    // this atmospheric quad. The separate projected sun lights the mat itself.
    const bottomV=-2.6/y;
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,0,bottomV,1,bottomV],2));geo.setIndex([0,2,1,1,2,3]);geo.computeBoundingSphere();
    const b=new THREE.Mesh(geo,bm);b.name='toy78:window-ray';g.add(b)
  }}
 toyDust75(g);
 toysOld.visible=false;toyRoom72(g);for(const q of g.children)if(q.name.startsWith("toy72:"))toyBatch72(q);
}
// ---------- BROKEN BRIDGE ----------
// Expanded broken crossing: realistic 26 m road deck, three distinct jump lanes.
const bridgeHalves=[];
// A steep, continuous river valley rather than isolated towers of rock.
const bridgeBank114=(x,side)=>20+2.8*Math.sin(x*.055+side*.6)+2.2*Math.sin(x*.149+side*1.1);
function bridgeWater94(){
 const u={uT:{value:0},uLight:{value:1}};
 const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:VS_WORLD,fragmentShader:`uniform float uT,uLight;varying vec2 vW;varying vec3 vP;
 void main(){vec2 p=vW;float a=sin(dot(p,vec2(.55,.18))+uT*.8),b=sin(dot(p,vec2(-.33,.79))-uT*.62),c=sin(dot(p,vec2(1.75,2.1))+uT*.94);
 vec3 N=normalize(vec3(.085*a+.045*b+.012*c,1.,.04*a-.10*b+.014*c));vec3 V=normalize(cameraPosition-vP),L=normalize(vec3(-18.,22.,-42.));float fres=pow(1.-clamp(dot(N,V),0.,1.),4.);float spec=max(dot(reflect(-L,N),V),0.);float shine=.55*pow(spec,42.)+.45*pow(spec,100.);
 float ripple=sin(dot(p,vec2(.12,1.35))+a*.45+b*.33+uT*.7);
 vec3 col=mix(vec3(.052,.15,.19),vec3(.18,.37,.38),.50+.10*a+.08*b+fres*.33);
 col+=vec3(.07,.12,.13)*max(0.,ripple)*.38;col+=vec3(1.,.76,.46)*shine*.54;
 // Eddies and white water are shaded in the same pass, tied to the actual bank.
 float side=sign(p.y),shore=20.+2.8*sin(p.x*.055+side*.6)+2.2*sin(p.x*.149+side*1.1);
 float edge=abs(abs(p.y)-shore);
 float wave=.70*a+.28*b+.22*c;
 float foam=(1.-smoothstep(.15,2.5,edge))*smoothstep(-.2,.82,wave);
 float channel=sin(.095*p.x+.44*p.y+uT*1.1+1.15*a);
 float rapids=pow(max(0.,channel),12.)*smoothstep(.48,.97,.50+.50*b)*.10;
 col=mix(col,vec3(.64,.77,.71),min(.68,.56*foam+rapids));
 // Soft haze above the distant water is part of the one existing water draw.
 col=mix(col,vec3(.37,.45,.44),.36*smoothstep(85.,190.,length(cameraPosition-vP)));
 gl_FragColor=vec4(col*uLight,1.);}`});m.userData.u=u;return m
}
{const g=new THREE.Group();scene.add(g);mapGroups.bridge=g;
 const rng=surfaceSeed('bridge94-asphalt'),asph=canvasTex(768,768,(c,w,h)=>{
  const im=c.createImageData(w,h),p=im.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let q=((x*29+y*17+(x*y)%127)%27)-13;const a=5*Math.sin(x*.027+y*.019)+3*Math.sin(x*.11-y*.042),i=(y*w+x)*4;const sh=Math.abs(x-w/2)>w*.448?7:0;const k=61+a+q*.61+sh;p[i]=k+4;p[i+1]=k+7;p[i+2]=k+9;p[i+3]=255}c.putImageData(im,0,0);
  for(let i=0;i<32;i++){const x=rng()*w,y=rng()*h,rx=24+rng()*65,ry=12+rng()*55,gr=c.createRadialGradient(x,y,0,x,y,Math.max(rx,ry));gr.addColorStop(0,'rgba(22,25,28,.15)');gr.addColorStop(1,'rgba(24,25,26,0)');c.save();c.translate(x,y);c.scale(1,ry/rx);c.fillStyle=gr;c.fillRect(-rx,-rx,2*rx,2*rx);c.restore()}
  for(const x of [65,703]){c.fillStyle='#cac6b6';c.fillRect(x-2,0,5,h)}
  for(const x of [258,510])for(let y=-10;y<h;y+=128){c.fillStyle='#d2cfc0';c.fillRect(x-2,y,4,73)}
  for(let i=0;i<27;i++){let x=rng()*w,y=rng()*h;c.strokeStyle=i%4?'rgba(26,27,27,.56)':'rgba(94,83,70,.55)';c.lineWidth=.9+rng()*1.5;c.beginPath();c.moveTo(x,y);for(let n=0;n<6;n++){x+=(rng()-.5)*23;y+=5+rng()*19;c.lineTo(x,y)}c.stroke()}
  for(let i=0;i<2500;i++){const x=rng()*w,y=rng()*h; if((Math.abs(x-65)<4||Math.abs(x-703)<4||Math.abs(x-258)<4||Math.abs(x-510)<4)&&rng()<.4){c.fillStyle='rgba(62,61,57,.76)';c.fillRect(x,y,1+rng()*3,1+rng()*4)}}
 });asph.wrapT=THREE.RepeatWrapping;asph.repeat.set(1,3*(BRIDGE_Z94-BRIDGE_GAP94)/25.5);arenaSurfaces.set('bridge',asph);
 const road=roadPBR101(new THREE.MeshStandardMaterial({map:asph,roughness:.89,metalness:.015}),.8),conc=std(0x8c8a83,{roughness:.93}),underM=std(0x56595d,{roughness:.92}),steel=std(0x3f5158,{roughness:.62,metalness:.35}),red=std(0x984f36,{roughness:.65,metalness:.28}),galv=std(0xb7bbb9,{roughness:.42,metalness:.38}),rust=std(0x6a4836,{roughness:.9}),cabM=std(0x2d3539,{roughness:.43,metalness:.64});
 const amber=std(0xc3a369,{emissive:0x7a471e,emissiveIntensity:.35,roughness:.55}),mark=std(0xc7c5b5,{roughness:.87});
 const deckM=[conc,conc,road,underM,conc,conc],L=BRIDGE_Z94-BRIDGE_GAP94;
 const put=(root,m,geo,x,y,z,rx=0,ry=0,rz=0,shadow=false)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);a.castShadow=shadow;a.receiveShadow=true;root.add(a);return a};
 const beam=(root,m,a,b,w=.15,h=w,shadow=false)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),D=B.clone().sub(A),o=put(root,m,box(w,D.length(),h),...(A.clone().add(B).multiplyScalar(.5).toArray()),0,0,0,shadow);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize());return o};
 const signs=canvasTex(384,128,(c,w,h)=>{c.fillStyle='#303c43';c.fillRect(0,0,w,h);c.lineWidth=5;c.strokeStyle='#d6c6a5';c.strokeRect(4,4,w-8,h-8);c.fillStyle='#f0dbab';c.font='bold 34px Arial';c.textAlign='center';c.fillText('ОБРИВ • 5 М',w/2,44);c.font='bold 25px Arial';c.fillText('ТРИ СМУГИ СТРИБКА',w/2,88)}),signM=new THREE.MeshStandardMaterial({map:signs,roughness:.75,metalness:.08});
 for(const sz of [-1,1]){
  const h=new THREE.Group();h.position.z=sz*BRIDGE_GAP94;g.add(h);bridgeHalves.push(h);
  put(h,deckM,box(BRIDGE_X94*2,1,L),0,-.5,sz*L/2);put(h,underM,box(20.8,1.65,L),0,-1.82,sz*L/2);
  for(const sx of [-1,1]){
   const x=sx*(BRIDGE_X94-.1);
   put(h,conc,box(.22,.15,L),x,.075,sz*L/2);
   for(let j=0;j<Math.floor(L/1.35);j++)put(h,j%3===0?amber:galv,box(.19,.035,.28),x,.17,sz*(j*1.35+.5));
   // Rusted underside truss, bolted transverse girders. Runs below the driving plane.
   for(const y of [-.98,-2.62])put(h,red,box(.38,.23,L),sx*11.2,y,sz*L/2);
   for(let i=0;i<18;i++){const a=sz*(i*L/18),b=sz*((i+1)*L/18);
    beam(h,red,[sx*11.2,-2.58,a],[sx*11.2,-1.02,b],.16,.19);put(h,steel,box(.18,1.62,.26),sx*11.2,-1.8,b);
    if(i%2===1){put(h,steel,box(22.7,.3,.28),0,-2.3,b);put(h,galv,box(.04,.40,.48),sx*11.4,-1.75,b)}
   }
   // Remains of the torn rail hang outside the actual deck; concrete rail collision is authored separately.
   for(const [a,b] of [[1.5,4.7],[15,17.4]]){const zz=sz*(a+b)/2;put(h,galv,box(.12,.10,b-a),x+sx*.22,.28,zz,.07*sz,0,sx*.72);put(h,rust,box(.12,.62,.1),x+sx*.30,.03,sz*a,0,0,sx*.42)}
  }
  // Jagged fracture below the top seam: never cosmetic collision islands in the jump gap.
  for(let i=0;i<13;i++){const x=-12+i*2;put(h,conc,box(1.35+rng()*.57,.53+rng()*.45,.45+rng()*.42),x,-.65,sz*(.12+rng()*.28),rng()*.3-.15,rng()*.28-.14,rng()*.4-.2);
   const q=put(h,rust,cyl(.036,.036,.75+rng()*.6,5),x,-.42,-sz*.24,sz*(Math.PI/2+rng()*.18),.1,0);}
  put(h,underM,box(4.4,.65,2.6),sz*3,-2.45,-sz*.4,sz*.8,.1,.04);
  // Four bronze expansion joint strips, embedded flush in the road.
  for(const Z of [6.9,14.4,22.4,30.4]){put(h,steel,box(25.3,.018,.13),0,.012,sz*Z);put(h,galv,box(25.3,.014,.028),0,.024,sz*(Z+.09))}
  // The actual six ramp approaches use lane-centered painted arrows and Roman
  // lane identifiers. Mesh is flush to the roadway, never a collider. Each
  // half is one vertex-colour draw; only faded road paint is added.
  {
   const P=[],C=[],add=(pts,col)=>{const tint=new THREE.Color(col);
    for(const i of [0,2,1,0,3,2]){const [x,z]=pts[i];P.push(x,.031,sz*z);C.push(tint.r,tint.g,tint.b)}};
   const quad=(x0,z0,x1,z1,col)=>add([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],col);
   for(let i=0;i<BRIDGE_LANES94.length;i++){
    const x=BRIDGE_LANES94[i],z=9.9;
    // Point exactly toward the gap. Broad arrows remain readable from the
    // normal elevated gameplay camera, not only cinematic side angles.
    for(const dz of [0,1.18]){
      const zz=z+dz;
      add([[x-1.42,zz+.62],[x,zz-.32],[x,zz+.10],[x-1.42,zz+1.03]],0xd7b56b);
      add([[x,zz-.32],[x+1.42,zz+.62],[x+1.42,zz+1.03],[x,zz+.10]],0xd7b56b)
    }
    const zz=18.0;
    for(let n=0;n<=i;n++)quad(x+(n-i*.5)*.49-.10,zz,x+(n-i*.5)*.49+.10,zz+.94,0xcccabb);
   }
   // The existing concrete end-rails have a central opening. A paint-only
   // hatched stop line makes the real deck end legible without inventing a wall.
   for(let x=-12;x<12;x+=1.2)add([[x,L-.35],[x+.48,L-.35],[x+.82,L-.78],[x+.34,L-.78]],0xc5a464);
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.computeVertexNormals();
   const paint=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide}));paint.name='bridge114:lane-paint';paint.userData.keep=true;paint.receiveShadow=true;h.add(paint)
  }
 }
 // Suspension towers and waterborne piers sit wholly beyond the expanded drivable road.
 const TY=18,X=14.75,pylonZ=24.2;
 for(const sz of [-1,1]){
  for(const sx of [-1,1]){
   put(g,red,box(1.75,TY+42,2),sx*X,(TY-42)/2,sz*pylonZ,0,0,0,true);
   for(const dx of [-.76,.76])put(g,steel,box(.13,TY+41,.16),sx*X+dx,(TY-42)/2,sz*(pylonZ+1.01));
   put(g,red,box(2.15,.62,2.4),sx*X,TY+.28,sz*pylonZ);put(g,galv,box(1.32,.56,1.35),sx*X,TY+.74,sz*pylonZ);
   put(g,underM,box(3.2,1.7,3.8),sx*X,-40.7,sz*pylonZ);
   const cy=z=>z>=pylonZ?TY+.9-(z-pylonZ)*(TY+7)/40:2.6+(TY+.9-2.6)*Math.pow((z-3.2)/(pylonZ-3.2),2);
   const pts=[];for(let z=64;z>=3.2;z-=1.4)pts.push(new THREE.Vector3(sx*X,cy(z),sz*z));pts.push(new THREE.Vector3(sx*(X-.3),1.2,sz*2.6),new THREE.Vector3(sx*(X-.7),-4,sz*2.2),new THREE.Vector3(sx*(X-.5),-9,sz*2.6));
   put(g,cabM,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.18,7),0,0,0,0,0,0,true);
   for(let z=4.5;z<=BRIDGE_Z94;z+=2.05){if(Math.abs(z-pylonZ)<1.4)continue;const top=cy(z);if(top<.8)continue;beam(g,cabM,[sx*X,top,sz*z],[sx*(BRIDGE_X94+.12),-.82,sz*z],.045,.045);put(g,steel,box(.35,.25,.43),sx*(BRIDGE_X94+.08),-.8,sz*z)}
   put(g,galv,new THREE.SphereGeometry(.34,8,6),sx*(X-.5),-9,sz*2.6);
  }
  for(const y of [-3.6,-14.5]){put(g,red,box(2*X,1.16,1.2),0,y,sz*pylonZ);for(const sx of [-1,1])beam(g,red,[sx*X,y-.5,sz*pylonZ],[sx*(X-6),y+3.1,sz*pylonZ],.26,.28)}
  // Subtle gantry signage faces arriving drivers; mounting posts are outside the driving deck.
  for(const sx of [-1,1]){put(g,steel,box(.12,4,.12),sx*(BRIDGE_X94+.45),2,sz*36);const sign=put(g,signM,box(3.15,1.05,.10),sx*(BRIDGE_X94+.7),3.7,sz*36,0,sz>0?Math.PI:0);sign.castShadow=false;put(g,amber,box(.31,.18,.19),sx*(BRIDGE_X94+.45),4.3,sz*36)}
 }
 const river=new THREE.Mesh(new THREE.PlaneGeometry(126,400),bridgeWater94());river.rotation.x=-Math.PI/2;river.rotation.z=Math.PI/2;river.position.y=-45;g.add(river);
 mapAnim.push(t=>{if(g.visible){const u=river.material.userData.u;u.uT.value=t;u.uLight.value=(G?.wx==='night'?.35:G?.wx==='rain'?.72:1)*(G?.ev?.kind==='blackout'&&!G.ev.done?1-.72*blackoutStrength82(G.ev):1)}});

 // The original eight waterborne pier locations are preserved. Reinforced
 // pier caps, bearing plates and abutments visually explain the span loads.
 for(const sz of [-1,1])for(const sx of [-1,1])for(const z of [11,33]){
  put(g,conc,cyl(1.45,1.85,44,10),sx*7.7,-24,sz*z);
  put(g,underM,box(4.4,.85,3.6),sx*7.7,-2.7,sz*z);
  put(g,conc,box(3.6,1.35,3.6),sx*7.7,-43.1,sz*z);
  put(g,steel,box(2.1,.28,2.1),sx*7.7,-2.12,sz*z);
 }
 for(const s of [-1,1]){
  put(g,underM,box(24.8,2.2,3.0),0,-3.85,s*38.0);
  for(const x of [-10.2,-4.65,4.65,10.2]){
   put(g,conc,box(2.1,8.7,3.5),x,-8.7,s*38.7);
   put(g,steel,box(1.75,.28,2.12),x,-2.47,s*38.7)
  }
  for(const sx of [-1,1]){
   // Independent suspension anchors and service catwalks are below/outside
   // the drivable deck. No overhead crossbeam can hide a player silhouette.
   put(g,conc,box(3.3,4.8,6.1),sx*15.0,-5.7,s*39.4);
   put(g,steel,box(2.4,.58,4.1),sx*15.0,-3.13,s*39.4);
   beam(g,red,[sx*14.75,-1.7,s*35.4],[sx*14.75,-5.4,s*39.4],.32,.37);
   for(const z of [s*37.7,s*41.2]){put(g,underM,box(.22,1.1,1.5),sx*15.95,-3.65,z);put(g,galv,box(.10,.18,.60),sx*16.1,-3.33,z)}
  }
 }
 // Continuous sediment beds, river terraces and a distant upland plateau.
 // 2 fixed low-vertex terrain chunks (no height-map texture or dynamic shadow
 // pass) fully replace the old dozens of disconnected cylindrical rock forms.
 {
 const stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98,flatShading:true});
 const R=surfaceSeed('bridge114-gorge');
 const bands=[0x604e40,0x836953,0x9b7758,0x574b43,0xac8966,0xc0a482,0x776451,0x9e8e70,0x65745a,0x65785d,0x536d61];
 const frac=[0,.10,.26,.30,.49,.58,.71,.76,1,1,1],off=[0,1.0,2.6,4.8,6.4,8.0,8.7,11.4,17.0,44.0,93.0];
 const K=frac.length,N=65,step=4.5;
 const top=(x,s)=>-11+16*(1-Math.exp(-x*x/1400))+4.5*Math.sin(x*.045+s*1.3)+2.2*Math.sin(x*.113-s*.8);
 const crestX=(x,s)=>x+Math.sin(x*.07+s)*1.5,bankMeshes={};
 for(const side of [-1,1]){
  const P=[],C=[],ix=[];
  for(let i=0;i<N;i++){
   const x=(i-(N-1)/2)*step,d=bridgeBank114(x,side),h=top(x,side),skew=Math.sin(x*.12+side)*2.1;
   for(let j=0;j<K;j++){
    const f=frac[j],crest=crestX(x,side),terrace=j>=9,noise=(R()-.5)*((j===0||j===K-1)?.2:1.55);
    const y=terrace?h+(j===9?1.4:11.0)+5.0*Math.sin(x*.06+side*j*.14):(-45.1+(h+45.1)*f);
    P.push(x+(crest-x)*f,y+noise,side*(d+off[j]+skew*f*.68));
    const tint=new THREE.Color(bands[j]).multiplyScalar(.92+.17*R()+.05*Math.sin(i*.65+j*.25));
    C.push(tint.r,tint.g,tint.b)
   }
  }
  for(let i=0;i<N-1;i++)for(let j=0;j<K-1;j++){
    const a=i*K+j,b=(i+1)*K+j,c=b+1,d=a+1;
    if(side>0)ix.push(a,c,b,a,d,c);else ix.push(a,b,c,a,c,d)
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.setIndex(ix);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,stone);mesh.name='bridge114:gorge-bank';mesh.receiveShadow=true;g.add(mesh);bankMeshes[side]=mesh
 }
 // Instanced talus, sparse native conifers on broad terraces, and bank scrub.
 // Far landscape is purely decorative and never touches the real deck or gap.
 const batches=[];
 function batch(geo,mat,items,name){
  const q=new THREE.InstancedMesh(geo,mat,items.length),o=new THREE.Object3D();
  for(let i=0;i<items.length;i++){
   const a=items[i];o.position.set(a.x,a.y,a.z);o.scale.set(a.sx,a.sy,a.sz);o.rotation.set(a.rx||0,a.ry||0,a.rz||0);o.updateMatrix();q.setMatrixAt(i,o.matrix);if(a.col!==undefined)q.setColorAt(i,new THREE.Color(a.col))
  }
  q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true;
  // r128 only has the geometry-level sphere for instancing; bounding the group
  // through one deliberately broad draw is cheaper and avoids cliff-edge pop.
  q.frustumCulled=false;q.name=name;q.receiveShadow=false;q.castShadow=false;g.add(q);batches.push(q)
 }
 const groundRay=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0)),groundHits=[];
 function groundAt(x,z,side){groundRay.ray.origin.set(x,60,z);groundHits.length=0;bankMeshes[side].raycast(groundRay,groundHits);return groundHits.length?Math.max(...groundHits.map(q=>q.point.y)):null}
 const rocks=[],trunks=[],needles=[],scrub=[],rockCols=[0x9b8064,0x887563,0xb09a7d,0x71675a],green=[0x526653,0x657552,0x73845d,0x536f60];
 for(const side of [-1,1]){
  for(let i=0;i<35;i++){
    const x=(R()-.5)*222,d=bridgeBank114(x,side),size=.8+3.1*R(),y=-45.25+size*.18,z=side*(d+(R()-.48)*6.5);
    rocks.push({x,y,z,sx:size,sy:size*(.65+R()*.38),sz:size*(.74+R()*.3),rx:(R()-.5)*.6,ry:R()*6.28,rz:(R()-.5)*.8,col:rockCols[i%4]})
  }
  for(let i=0;i<54;i++){
    const x=(R()-.5)*220,d=bridgeBank114(x,side),z=side*(d+18+R()*7),hh=1.5+2.9*R(),h=groundAt(x,z,side);
    if(Math.abs(x)<20||h===null)continue;
    const y=h-.24; // actual bank triangle under the trunk, never floating
    trunks.push({x,y:y+hh*.24,z,sx:hh*.07,sy:hh*.56,sz:hh*.07,ry:R()*6.28,col:0x5e4936});
    for(let k=0;k<2;k++)needles.push({x,y:y+hh*(.48+k*.29),z,sx:hh*(.33-k*.11),sy:hh*(.56-k*.13),sz:hh*(.33-k*.11),ry:R()*6.28,col:green[(i+k)%4]})
    if(i%3===0){const t=.55+R()*.75,hh=groundAt(x+2,z+side*1.6,side);if(hh!==null)scrub.push({x:x+2,y:hh-.06,z:z+side*1.6,sx:t,sy:t*.5,sz:t*.7,ry:R()*6.28,col:green[(i+2)%4]})}
  }
 }
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.98,flatShading:true});
 batch(new THREE.IcosahedronGeometry(1,1),material,rocks,'bridge114:river-talus');
 batch(new THREE.CylinderGeometry(.76,1,1,5),material,trunks,'bridge114:conifer-trunks');
 batch(new THREE.ConeGeometry(1,1,6),material,needles,'bridge114:conifer-crowns');
 batch(new THREE.IcosahedronGeometry(1,0),material,scrub,'bridge114:terrace-scrub');
 }
 // Under-deck inspection balconies, electrical conduits, tower access ladders,
 // joint plates and weathered maintenance shelters. Below the driving plane.
 const faded=std(0x8c8061,{roughness:.89}),paint=std(0x56696b,{roughness:.82,metalness:.18});
 for(const sz of [-1,1])for(const sx of [-1,1]){
  const X=sx*13.85,zz=sz*24.2;
  for(const z of [sz*13.3,sz*32.1]){
   put(g,underM,box(1.55,.18,4.4),X,-1.47,z);
   for(const k of [-1,1]){beam(g,steel,[sx*13,-2.55,z+k*1.65],[sx*14.5,-1.54,z+k*1.65],.13,.14);put(g,steel,box(.09,1,.09),sx*14.55,-.92,z+k*2.08)}
   put(g,galv,box(.09,.1,4.3),sx*14.55,-.4,z);
   put(g,steel,box(.07,.08,4.3),sx*14.55,-.91,z);
   put(g,paint,box(.65,.58,.9),X,-1.07,z+sz*1.4);
   put(g,galv,box(.72,.055,.95),X,-.75,z+sz*1.4);
   put(g,rust,box(.08,.27,.12),X+sx*.36,-.97,z+sz*1.4);
  }
  for(const y of [-.4,-12.1,-24.4]){
   put(g,steel,box(.88,.16,2.24),sx*14.74,y,zz);
   for(const z of [-.74,.74])put(g,galv,box(.034,.12,.15),sx*15.65,y+.09,zz+z)
  }
  for(const dz of [-.29,.29])put(g,steel,box(.07,16.9,.065),sx*15.68,7.36,zz+dz);
  for(let j=0;j<31;j++)put(g,galv,box(.07,.055,.58),sx*15.72,-.78+j*.52,zz);
  // Exposed pipework and bolt pattern follows the existing bridge side.
  for(const z of [sz*17.6,sz*34.7]){put(g,rust,box(.12,.12,7),sx*12.01,-2.11,z);put(g,steel,box(.2,.48,.31),sx*12.04,-2.08,z-1.6);put(g,steel,box(.2,.48,.31),sx*12.04,-2.08,z+1.6)}
  // Nighttime structural obstruction markers, bonded to the tower platform
  // outside the deck. The existing weather and blackout systems remain intact.
  put(g,steel,box(.32,.23,.32),sx*14.74,18.96,zz);
  put(g,amber,box(.20,.17,.20),sx*14.74,19.13,zz);
  put(g,steel,box(.37,.08,.37),sx*14.74,19.26,zz);

  put(g,faded,box(.18,.19,1.12),sx*15.67,1.65,zz);
 }
 flock(g,5,0x30332e,0,0,36,6,1.2);
}

// Canyon sunlight, aligned with the actual light and shadow direction.
// Six soft world-space shafts in one dynamic draw. Opaque bridge geometry
// depth-occludes them; tapered ends, never rectangular patches on the road.
const bridgeRays95=(()=>{
 const defs=[
  {p:new THREE.Vector3(-15,-9,-28),L:63,w:7.0,a:.205},
  {p:new THREE.Vector3(-7,-.3,-17),L:51,w:5.1,a:.18},
  {p:new THREE.Vector3(-2,-.4,8),L:57,w:6.7,a:.17},
  {p:new THREE.Vector3(-20,-18,14),L:66,w:9.1,a:.23},
  {p:new THREE.Vector3(11,-22,27),L:60,w:8.2,a:.24},
  {p:new THREE.Vector3(17,-23,-10),L:65,w:9.5,a:.19}
 ];
 const pos=new Float32Array(defs.length*12),uv=[],strength=[],ix=[];
 for(let i=0;i<defs.length;i++){uv.push(0,0,0,1,1,1,1,0);strength.push(...Array(4).fill(defs[i].a));const n=i*4;ix.push(n,n+1,n+2,n,n+2,n+3)}
 const geo=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(pos,3);pa.setUsage(THREE.DynamicDrawUsage);
 geo.setAttribute('position',pa);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('aStrength',new THREE.Float32BufferAttribute(strength,1));geo.setIndex(ix);
 const mat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  uniforms:{uDay:{value:1}},
  vertexShader:`attribute float aStrength; varying vec2 vUv; varying float vStrength;
   void main(){vUv=uv;vStrength=aStrength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;varying float vStrength;uniform float uDay;
   void main(){float t=vUv.x;float center=abs(vUv.y*2.-1.);
    float edge=pow(max(0.,1.-center),1.7);
    float gate=smoothstep(.02,.23,t)*(1.-smoothstep(.76,1.,t));
    float glow=edge*gate*vStrength*uDay;
    gl_FragColor=vec4(1.,.71,.39,glow);
   }`
 });
 const mesh=new THREE.Mesh(geo,mat);mesh.name='Bridge soft golden sun shafts';mesh.visible=false;mesh.frustumCulled=false;
 mesh.castShadow=mesh.receiveShadow=false;mesh.userData.keep=true;mesh.userData.anim=true;mesh.renderOrder=2;mapGroups.bridge.add(mesh);
 const D=henSunDir94.clone().negate(),eye=new THREE.Vector3(),side=new THREE.Vector3(),start=new THREE.Vector3(),end=new THREE.Vector3(),v=new THREE.Vector3();
 return {mesh,update(){
  const show=!!G&&G.map==='bridge'&&G.wx!=='night'&&G.wx!=='rain'&&save.det!==0&&save.gfx!==0;
  let day=1;const e=G?.ev;if(e?.kind==='blackout'&&!e.done)day=1-blackoutStrength82(e);
  mesh.visible=show&&day>.015;mat.uniforms.uDay.value=day;
  if(!mesh.visible)return;
  for(let i=0;i<defs.length;i++){const q=defs[i];
   // Target at 67% along ray, so beams reach toward the water below the deck.
   start.copy(q.p).addScaledVector(D,-q.L*.67);end.copy(q.p).addScaledVector(D,q.L*.33);
   eye.copy(cam.position).sub(q.p);side.crossVectors(D,eye);
   if(side.lengthSq()<.001)side.crossVectors(D,new THREE.Vector3(0,1,0));
   side.normalize();
   const j=i*12;
   v.copy(start).addScaledVector(side,-q.w*.18).toArray(pos,j);
   v.copy(start).addScaledVector(side,q.w*.18).toArray(pos,j+3);
   v.copy(end).addScaledVector(side,q.w*.6).toArray(pos,j+6);
   v.copy(end).addScaledVector(side,-q.w*.6).toArray(pos,j+9)
  }
  pa.needsUpdate=true
 }}
})();

// ---------- PINBALL TABLE ----------
// Turbo 88. The printed artwork and physical parts share table coordinates.
function pinPrint(c){
  c.scale(2,2);
  const gold='#ffc856',ice='#69ebff',red='#ff4146',cream='#fff0c8',ink='#090f22';
  const poly=(col,...v)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fill()};
  const line=(col,w,...v)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.stroke()};
  const ring=(x,y,r,col,w)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
  const text=(s,y,size,col)=>{c.font='italic bold '+size+'px sans-serif';c.textAlign='center';c.fillStyle=col;c.fillText(s,280,y,size===57?268:350)};
  const gr=c.createLinearGradient(0,0,0,800);
  ['#111832','#123457','#101c37','#34182d','#080f21'].forEach((col,i)=>gr.addColorStop(i/4,col));
  c.fillStyle=gr;c.fillRect(0,0,560,800);
  for(let i=0;i<80;i++){
    const a=i*Math.PI/40;
    poly('#ffffff08',280,378,280+610*Math.sin(a),378+610*Math.cos(a),280+610*Math.sin(a+.035),378+610*Math.cos(a+.035))
  }
  for(const s of [-1,1]){
    c.save();if(s>0){c.translate(560,0);c.scale(-1,1)}
    const col=s<0?red:ice;
    poly('#050d1c',0,0,111,0,31,147,31,360,78,428,23,560,0,571);
    for(let i=0;i<3;i++){
      const d=i*8;line([col,cream,gold][i],i?2:6,99+d,0,24+d,147,24+d,359,78+d,428,32+d,573,112+d,676,203+d,716);
      line([gold,red,cream][i],i?3:6,0,540+d,83,668+d,224,744+d);
      line('#40759a',2,96+d,6,194+d,113,194+d,147,255+d,222)
    }
    for(let j=0;j<12;j++)for(let i=0;i<3;i++)if((i+j)%2===0)poly('#bddbdf6b',i*10,548+j*11,i*10+10,548+j*11,i*10+10,559+j*11,i*10,559+j*11);
    for(let j=0;j<5;j++){const y=178+j*16;poly(col,55,y,95,y-7,86,y,53,y+7)}
    for(let j=0;j<4;j++){const y=300+j*26;poly(gold,15,y-7,33,y,15,y+7)}
    for(let j=0;j<3;j++){const y=459+j*39;poly(ink,146,y,169,y+17,145,y+12,135,y+19);line(cream,2,135,y+19,146,y,169,y+17)}
    poly(ink,0,661,198,800,0,800);
    line('#84444f',4,0,698,130,800);line(red,3,0,714,110,800);
    for(let j=0;j<8;j++)line('#a83839',4,13+13*j,716+10*j,5+13*j,726+10*j);
    c.restore()
  }
  // Dial with a sweep of illuminated rev marks.
  for(let i=0;i<65;i++){
    const a=(i/64*1.52-.76)*Math.PI;
    const r=i%4?99:92;
    line(i>51?red:i>38?gold:ice,i%4?1.4:3,280+r*Math.sin(a),248-r*Math.cos(a),280+104*Math.sin(a),248-104*Math.cos(a))
  }
  for(const [x,z,r] of [...PB.bump,[-9.5,1.5,1],[9.5,1.5,1]]){
    const u=280+x*20,v=400+z*20;
    ring(u,v,r*20+7,ink,18);ring(u,v,r*20+14,gold,2);ring(u,v,r*20+5,cream,2);
    for(let j=0;j<12;j++){const a=j*Math.PI/6;ring(u+Math.cos(a)*(r*20+10),v+Math.sin(a)*(r*20+10),1.2,ice,2)}
  }
  // Hand-drawn rear view of a widebody coupe at sunset.
  c.save();c.translate(280,422);
  for(let j=0;j<11;j++){const y=-77+j*7,q=Math.sqrt(78*78-y*y);c.fillStyle=j<4?gold:j<7?'#ff8b38':red;c.fillRect(-q,y,q*2,6-j*.29)}
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    poly(ink,-1,-27,46,-27,73,-7,106,-3,112,28,101,43,76,43,72,35,-1,35);
    poly('#cf202f',0,-25,45,-25,71,-5,104,-1,109,20,99,29,0,29);
    poly('#131c36',0,-21,42,-21,63,-5,0,-5);
    poly('#34738c',0,-21,42,-21,52,-13,4,-18);
    poly('#ff7043',0,-4,102,0,107,9,83,4,0,3);
    poly(ink,0,6,105,6,100,20,0,19);
    for(let k=0;k<2;k++){ring(78+18*k,13,5,red,4);ring(78+18*k,13,3,cream,1)}
    line(ice,2,112,17,107,-3,71,-7,45,-27,0,-27);
    line(gold,3,104,24,75,27,40,27);
    poly('#ee573b',40,33,49,33,87,55);poly(gold,40,33,49,33,68,46);
    line('#ff5f38',3,116,8,186,-9);line(gold,2,120,14,174,9);
    c.restore()
  }
  c.restore();
  text('HR  •  MOTOR CLUB',558,15,cream);
  for(const [y,col] of [[622,ink],[616,red],[612,cream]])text('TURBO 88',y,57,col);
  for(const y of [650,672,694])line(gold,6,249,y,280,y-13,311,y);
  text('D R A I N',787,17,red);
  for(const x of [220,280,340]){ring(x,34,16,ink,14);ring(x,34,19,cream,2)}
}
function pinCurve(a){
  const u=a/(Math.PI*.61);
  return {x:12.15+3.4*Math.cos(a),z:-15.25-3.4*Math.sin(a),y:.9+1.79*Math.sin(Math.PI*u)**2}
}
function pinDisplay(P){
  const tex=pbPlunger.dmd;
  const mode=P.mb?.balls.length?'MULTIBALL':P.frenzy>0?'TURBO':P.ball.st==='lane'?'LAUNCH':'SCORE';
  const num=String(P.points).padStart(7,'0'),key=mode+num;
  if(pbPlunger.last===key)return;
  pbPlunger.last=key;
  const c=tex.image.getContext('2d');
  c.fillStyle='#1f0a04';c.fillRect(0,0,640,112);
  c.fillStyle='#ff8c26';c.textBaseline='middle';c.font='bold 40px monospace';c.fillText(mode,16,58,224);
  c.font='bold 82px monospace';c.textAlign='right';c.fillText(num,622,60,365);c.textAlign='left';
  c.fillStyle='rgba(25,6,0,.68)';
  for(let i=0;i<640;i+=5)c.fillRect(i,0,1.4,112);
  for(let i=0;i<112;i+=5)c.fillRect(0,i,640,1.4);
  tex.needsUpdate=true
}
const pbFunnels=[],pbLaneArrows=[],pbPlunger={};
{const g=new THREE.Group();scene.add(g);mapGroups.pinball=g;
 const art=canvasTex(1120,1600,pinPrint);
  arenaSurfaces.set('pinball',art);
 const floor=new THREE.Mesh(box(28,1,40),[std(0x1a1040),std(0x1a1040),new THREE.MeshStandardMaterial({map:art,roughness:.35,metalness:.2}),std(0x1a1040),std(0x1a1040),std(0x1a1040)]);
 floor.position.set(0,-.5,0);floor.receiveShadow=true;g.add(floor);
 const legM=std(0x9aa3b5,{metalness:.7,roughness:.3});for(const sx of [-1,1])for(const sz of [-1,1]){const l=new THREE.Mesh(box(.94,30,.94),legM);l.position.set(1.2+sx*15,-18.9,sz*19);l.rotation.z=sx*.045;g.add(l)}
 const railM=std(0xd8dde8,{metalness:.8,roughness:.25}),neonP=new THREE.MeshBasicMaterial({color:0xff3926}),neonC=new THREE.MeshBasicMaterial({color:0x35dfff});
 for(const sx of [-1,1]){const w=new THREE.Mesh(box(.6,1.2,40),railM);w.position.set(sx*14.3,.6,0);w.castShadow=true;g.add(w);const n=new THREE.Mesh(box(.2,.1,40),sx<0?neonP:neonC);n.position.set(sx*14.3,1.25,0);g.add(n)}
 const tw=new THREE.Mesh(box(29.2,1.2,.6),railM);tw.position.set(0,.6,-20.3);g.add(tw);const tn=new THREE.Mesh(box(29,.1,.2),neonP);tn.position.set(0,1.25,-20.3);g.add(tn);
 for(const sx of [-1,1]){const f=new THREE.Group();g.add(f);const w=new THREE.Mesh(box(1,1.2,.6),railM);w.position.y=.6;w.castShadow=true;f.add(w);
   const n=new THREE.Mesh(box(1,.1,.2),sx<0?neonP:neonC);n.position.y=1.25;f.add(n);pbFunnels.push({f,sx,w,n})}
 // plunger lane on the right (the fire ball is launched from here)
 {const lane=new THREE.Mesh(box(1.9,1,40),std(0x150c34,{roughness:.4}));lane.position.set(15.55,-.5,0);g.add(lane);
  const ow=new THREE.Mesh(box(.5,1.2,40.6),railM);ow.position.set(16.75,.6,0);g.add(ow);const on=new THREE.Mesh(box(.15,.1,40.6),neonP);on.position.set(16.75,1.25,0);g.add(on);
  for(let i=0;i<9;i++){const a=new THREE.Mesh(new THREE.PlaneGeometry(.9,.6),new THREE.MeshBasicMaterial({map:cg('arrowT',()=>canvasTex(64,48,(x)=>{x.fillStyle='#ffb020';x.beginPath();x.moveTo(32,4);x.lineTo(60,40);x.lineTo(4,40);x.fill()})),transparent:true}));
    a.rotation.x=-Math.PI/2;a.position.set(15.55,.02,16-i*4);g.add(a);pbLaneArrows.push(a)}
  const rod=new THREE.Mesh(cyl(.14,.14,4.7,14),MAT.chrome);rod.rotation.x=Math.PI/2;rod.position.set(15.55,.6,20.6);g.add(rod);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.7,18,12),new THREE.MeshStandardMaterial({color:0xff2a3a,roughness:.3}));knob.position.set(15.55,.6,21.9);g.add(knob);
  pbPlunger.rod=rod;pbPlunger.knob=knob}
 // Powder-coated steel, chrome lockdown rail and a recessed coin door.
 const enamel=std(0x10213b,{metalness:.42,roughness:.36}),red=std(0xcf1c31,{metalness:.35,roughness:.32});
 const warm=new THREE.MeshBasicMaterial({color:0xffbc41}),white=new THREE.MeshBasicMaterial({color:0xfff0cc});
 const part=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);g.add(a);return a};
 const block=(w,h,l,m,...p)=>part(box(w,h,l),m,...p);
 // Recess the cabinet under the deck. Only the end aprons reach the playfield.
 block(34,3.91,45.6,enamel,1.2,-3.205,-.3);
 block(34,1.19,3.1,enamel,1.2,-.655,-21.55);
 block(34,1.19,2.5,enamel,1.2,-.655,21.25);
 for(const [x,s] of [[-15.31,-1],[17.71,1]]){
   block(1.38,6.3,45.9,red,x,-1.92,-.26);
   block(1.43,.2,46,railM,x,1.29,-.26);
   block(.62,.08,44,enamel,x,1.42,0);
   for(let z=-20;z<22;z+=4)part(cyl(.14,.14,.08,8),MAT.chrome,x,1.48,z);
   for(const y of [-.3,-3.9])block(.12,.22,44,warm,x+s*.7,y,0);
   for(const z of [11.4,14.4]){
     part(cyl(.85,.85,.32,20),MAT.black,x+s*.81,-1.4,z,0,0,Math.PI/2);
     part(cyl(.62,.7,.42,20),s>0?neonC:neonP,x+s*1.07,-1.4,z,0,0,s*-Math.PI/2)
   }
 }
 block(34,.52,1.25,railM,1.2,.18,22.47);
 block(32,.16,.17,red,1.2,.49,22.1);
 block(8.7,4.35,.32,MAT.chrome,1.2,-2.56,22.59);
 block(8.2,3.98,.32,MAT.black,1.2,-2.56,22.72);
 for(const x of [-.65,3.05]){
   block(1.64,1.82,.38,red,x,-1.92,22.85);
   block(.96,1.12,.15,warm,x,-1.88,23.09);
   block(.16,.84,.12,MAT.black,x,-1.85,23.2);
   block(1.42,.51,.26,enamel,x,-3.64,22.92)
 }
 part(cyl(.92,.92,.28,24),MAT.chrome,-10,-1.98,22.69,Math.PI/2);
 part(cyl(.71,.71,.36,24),neonP,-10,-1.98,22.89,Math.PI/2);
 // Apron with a recessed trough and illuminated edges.
 block(29,.13,2.1,MAT.black,0,-.21,21.08);
 for(const s of [-1,1]){
   block(6.7,.28,2.08,enamel,s*11,-.04,21.06);
   for(let i=0;i<5;i++)block(.43,.055,1.45,warm,s*(8.7+i*1.12),.12,21,.0,s*.44);
 }
 // Rail geometry and ball position use the same bend over the exit gate.
 for(const side of [-1,1]){
   const pts=[];
   for(let i=0;i<=36;i++){
     const a=i/36*Math.PI*.61,p=pinCurve(a);
     pts.push(new THREE.Vector3(p.x+side*.57*Math.cos(a),p.y-.72,p.z-side*.57*Math.sin(a)))
   }
   part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),36,.085,7,false),MAT.chrome,0,0,0);
 }
 const springPts=[];
 for(let i=0;i<=104;i++)springPts.push(new THREE.Vector3(.32*Math.cos(i*.604),.32*Math.sin(i*.604),i/104));
 pbPlunger.spring=part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts),108,.053,6,false),MAT.chrome,15.55,.88,19);
 pbPlunger.tip=part(cyl(.66,.66,.28,20),MAT.black,15.55,.88,19,Math.PI/2);
 pbPlunger.spring.userData.keep=pbPlunger.tip.userData.keep=true;
 block(2.33,1.68,.54,enamel,15.55,.72,21.87);
 part(cyl(.62,.62,.48,18),MAT.chrome,15.55,.88,22.36,Math.PI/2);
 // Backbox, speaker grilles, marquee and a separately updated score display.
 block(34.1,10.6,2.1,enamel,1.2,4.85,-23.32);
 block(33.8,.34,2.21,railM,1.2,10.2,-23.32);
 block(33,.18,.22,warm,1.2,9.76,-22.19);
 const sign=canvasTex(1024,160,c=>{
   c.fillStyle='#101321';c.fillRect(0,0,1024,160);
   for(let j=0;j<2;j++){c.save();if(j){c.translate(1024,0);c.scale(-1,1)}
     for(let i=0;i<6;i++)for(let k=0;k<5;k++)if((i+k)%2===0){
       c.fillStyle='#f6d79e';c.fillRect(i*31+12,3+k*31,31,31)
     }
     c.restore()}
   c.textAlign='center';c.font='italic bold 109px sans-serif';
   for(const [y,col] of [[130,'#bd1129'],[120,'#ffb329'],[114,'#fff5ce']]){c.fillStyle=col;c.fillText('TURBO 88',512,y,603)}
 });
 block(32.4,4.68,.12,new THREE.MeshBasicMaterial({map:sign}),1.2,7.19,-22.17);
 for(const s of [-1,1]){
   for(const r of [2.05,1.86,.75])part(cyl(r,r,.21,32),r===1.86?MAT.black:railM,1.2+s*13.4,2.39,-22.2+(2.1-r)*.18,Math.PI/2);
   for(let i=-4;i<=4;i++)block(2*Math.sqrt(3.76-i*i*.15),.13,.14,enamel,1.2+s*13.4,2.39+i*.38,-21.76);
 }
 pbPlunger.dmd=canvasTex(640,112,c=>{c.fillStyle='#160b07';c.fillRect(0,0,640,112)});
 pbPlunger.dmd.generateMipmaps=false;pbPlunger.dmd.minFilter=THREE.LinearFilter;
 const display=block(21,3.96,.14,new THREE.MeshBasicMaterial({map:pbPlunger.dmd,toneMapped:false}),1.2,2.38,-22.12);
 display.rotation.x=-.19;display.position.z=-21.8;
 // Dim arcade carpet far below the cabinet.
 const carpet=canvasTex(256,256,c=>{
   c.fillStyle='#110f21';c.fillRect(0,0,256,256);
   for(let i=0;i<32;i++){const x=i*71%256,y=i*113%256;c.strokeStyle=['#482740','#1b4456','#40303f'][i%3];
     c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+7,y-7);c.lineTo(x+15,y+2);c.stroke()}
 });
 carpet.wrapS=carpet.wrapT=THREE.RepeatWrapping;carpet.repeat.set(28,28);
 block(280,.4,280,new THREE.MeshBasicMaterial({map:carpet}),0,-34,0);
 {const bulbs=[];for(const sx of [-1,1])for(let i=0;i<18;i++){const m=new THREE.MeshBasicMaterial({color:0xffd23f});const b=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),m);b.position.set(sx*14.3,1.38,-18+i*2.1);g.add(b);bulbs.push({m,i,sx})}
  mapAnim.push(t=>{if(!g.visible)return;for(const b of bulbs){const on=((b.i+Math.floor(t*8))%6)<2;b.m.color.setHex(on?(b.sx<0?0xffc341:0x9dfaff):0x352438)}})}
}
function pbLayout(gap){for(const fu of pbFunnels){const x1=fu.sx*PB.W,z1=PB.fz,x2=fu.sx*gap,z2=PB.bot,l=Math.hypot(x2-x1,z2-z1);
  fu.f.position.set((x1+x2)/2+fu.sx*.25,0,(z1+z2)/2+.2);fu.f.rotation.y=Math.atan2(x2-x1,z2-z1)+Math.PI/2;fu.w.scale.x=l+.6;fu.n.scale.x=l+.6}}
// ---------- shared feature visuals ----------
const WP={x:0,z:0,r:.4};
const concM=std(0xc9c6bf,{roughness:.85}),concD=std(0x9e9b94,{roughness:.9}),hazR=std(0xe8323c,{roughness:.6}),hazW=std(0xf4f1ea,{roughness:.6});
const jerseyM=std(0xffffff,{roughness:.85,vertexColors:true});
function jersey(g,len){const parts=[],cols=[],C=new THREE.Color(),add=(geo,x,y,z,hex)=>{const m=new THREE.Matrix4().makeTranslation(x,y,z);parts.push([geo,m]);const n=(geo.index?geo.index.count:geo.attributes.position.count);C.setHex(hex);for(let k=0;k<n;k++)cols.push(C.r,C.g,C.b)};
  add(box(.84,.36,len),0,.18,0,0x9e9b94);add(box(.46,.52,len),0,.62,0,0xc9c6bf);
  const n=Math.max(2,Math.round(len/1.1));for(let i=0;i<n;i++)add(box(.48,.14,len/n*.92),0,.82,-len/2+(i+.5)*len/n,i%2?0xe8323c:0xf4f1ea);
  for(const e of [-1,1]){add(box(.86,.9,.14),0,.45,e*(len/2-.07),0xe8323c);add(box(.5,.12,.03),0,.6,e*(len/2+.01),0xffc040)}
  const geo=mergeG(parts);geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));const b=new THREE.Mesh(geo,jerseyM);b.castShadow=true;b.receiveShadow=true;g.add(b)}
function wreckTruck(g,ry){const w=new THREE.Group();w.rotation.set(0,ry,.06);g.add(w);const rust=std(0x8a4a2a,{roughness:.9}),paint=std(0x3b6aa0,{roughness:.55}),dk=std(0x2a2a30);
  const ch=new THREE.Mesh(box(1.7,.35,3.6),dk);ch.position.y=.55;w.add(ch);
  const cab=new THREE.Mesh(box(1.8,1.3,1.2),paint);cab.position.set(0,1.3,1.2);cab.rotation.z=.04;w.add(cab);const ws=new THREE.Mesh(box(1.6,.55,.05),std(0x1d2a33,{metalness:.5,roughness:.15}));ws.position.set(0,1.55,1.81);w.add(ws);
  const bed=new THREE.Mesh(box(1.9,.18,2.3),rust);bed.position.set(.1,.85,-.8);bed.rotation.z=-.08;w.add(bed);
  for(const sx of [-1,1]){const sd=new THREE.Mesh(box(.1,.5,2.3),rust);sd.position.set(sx*.95,1.15,-.8);sd.rotation.z=sx*.25;w.add(sd)}
  for(const [x,z] of [[-.9,1.2],[.9,1.2],[-.9,-1.2],[.9,-1.2]]){const wh=new THREE.Mesh(cyl(.42,.42,.32,12),MAT.black);wh.rotation.z=Math.PI/2;wh.position.set(x,.42,z);w.add(wh)}
  for(let i=0;i<3;i++){const cr=new THREE.Mesh(box(.7,.6,.7),std(0xb08850));cr.position.set(rnd(-.4,.4),1.25,-1.4+i*.75);cr.rotation.y=rnd(-.5,.5);w.add(cr)}
  const sc=new THREE.Mesh(cg('blob',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),scorchM);sc.scale.set(4.4,1,5);sc.position.y=.03;g.add(sc);
  w.traverse(o=>{if(o.isMesh)o.castShadow=true})}
function gantry(root,z,PY,amp,width=9.9){const g=new THREE.Group();g.position.set(0,0,z);root.add(g);const y=std(width>12?0x5c655f:0xffc21a,{roughness:.67,metalness:.36}),k=std(width>12?0x323d40:0x23232a);const X=width;
  for(const sx of [-1,1]){for(const [dx,dz] of [[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35]]){const p=new THREE.Mesh(box(.16,PY+.6,.16),y);p.position.set(sx*X+dx,(PY+.6)/2-1,dz);g.add(p)}
    for(let h=0;h<PY;h+=1.6)for(const dz of [-.35,.35]){const d=new THREE.Mesh(box(.08,1.9,.08),k);d.position.set(sx*X,h+.3,dz);d.rotation.z=.75*((h/1.6)%2?1:-1);g.add(d)}
    const foot=new THREE.Mesh(box(1.2,.3,1.2),concD);foot.position.set(sx*X,-.6,0);g.add(foot)}
  for(const [yy,dz] of [[PY-.1,-.3],[PY-.1,.3],[PY+.55,0]]){const c=new THREE.Mesh(box(X*2+.8,.16,.16),y);c.position.set(0,yy,dz);g.add(c)}
  for(let i=-6;i<=6;i++){const st=new THREE.Mesh(box(.07,.75,.07),k);st.position.set(i*1.5,PY+.22,0);st.rotation.z=i%2?.6:-.6;g.add(st)}
  const sign=new THREE.Mesh(box(4.4,.55,.06),hazR);sign.position.set(0,PY-.55,.32);g.add(sign);
  const pul=new THREE.Mesh(cyl(.35,.35,.3,14),MAT.chrome);pul.rotation.x=Math.PI/2;pul.position.set(0,PY-.05,0);g.add(pul);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true})}
const fireTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,40,2,32,36,30);
  gr.addColorStop(0,'rgba(255,215,120,.9)');gr.addColorStop(.3,'rgba(255,150,40,.75)');gr.addColorStop(.65,'rgba(230,60,10,.45)');gr.addColorStop(1,'rgba(255,40,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const fireM=new THREE.SpriteMaterial({map:fireTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.6});
const scorchM=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,color:0x000000});
// The two rings frame a five-pointed portal. Only the cemetery uses this texture.
const sealTex=canvasTex(256,256,c=>{
 c.translate(128,128);c.lineJoin='round';c.shadowColor='#ff0018';c.shadowBlur=12;
 c.strokeStyle='#ff2539';c.lineWidth=7;
 for(const radius of [119,94]){c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke()}
 for(let i=0;i<30;i++){
   c.rotate(Math.PI/15);c.fillStyle=i%3?'#ff263f':'#ffb39c';c.fillRect(-2,101,4,i%3?7:13)
 }
 c.beginPath();for(let i=0;i<5;i++){const a=i*4*Math.PI/5;c.lineTo(92*Math.sin(a),92*Math.cos(a))}
 c.closePath();c.lineWidth=11;c.stroke();c.strokeStyle='#ffaf92';c.lineWidth=3;c.stroke()
});
const swirlTex=canvasTex(128,128,(x)=>{x.translate(64,64);for(let i=0;i<5;i++){x.rotate(Math.PI*2/5);x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=6;x.beginPath();
  for(let t=0;t<1;t+=.05){const r=t*58,a=t*4;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.stroke()}});
const iconTex=kind=>cg('icon'+kind,()=>canvasTex(64,64,(x)=>{if(kind==='hp'){x.fillStyle='#fff';x.fillRect(0,0,64,64);x.fillStyle='#e8283c';x.fillRect(24,10,16,44);x.fillRect(10,24,44,16)}
  else if(kind==='shield'){x.fillStyle='#4dc8ff';x.fillRect(0,0,64,64);x.fillStyle='#fff';x.beginPath();x.moveTo(32,8);x.lineTo(52,16);x.quadraticCurveTo(52,44,32,56);x.quadraticCurveTo(12,44,12,16);x.closePath();x.fill();x.fillStyle='#4dc8ff';x.fillRect(29,18,6,26);x.fillRect(20,26,24,6)}
  else if(kind==='oil'){x.fillStyle='#3a3a44';x.fillRect(0,0,64,64);x.fillStyle='#0c0c10';x.beginPath();x.moveTo(32,8);x.quadraticCurveTo(52,36,46,46);x.arc(32,42,14,0,Math.PI);x.quadraticCurveTo(12,36,32,8);x.fill();x.fillStyle='rgba(255,255,255,.7)';x.beginPath();x.arc(26,40,4,0,7);x.fill()}
  else if(kind==='spring'){x.fillStyle='#4ac04a';x.fillRect(0,0,64,64);x.strokeStyle='#fff';x.lineWidth=6;x.beginPath();for(let i=0;i<=5;i++){x.lineTo(i%2?48:16,54-i*9)}x.stroke();x.fillStyle='#fff';x.fillRect(12,54,40,5)}
  else if(kind==='banana'){x.fillStyle='#ff9f2e';x.fillRect(0,0,64,64);x.fillStyle='#ffe14d';x.strokeStyle='#5a3a10';x.lineWidth=3;x.beginPath();x.moveTo(12,20);x.quadraticCurveTo(22,56,54,44);x.quadraticCurveTo(28,44,20,16);x.closePath();x.fill();x.stroke();x.fillStyle='#5a3a10';x.fillRect(9,14,8,7)}
  else if(kind==='cake'){x.fillStyle='#ff8ac8';x.fillRect(0,0,64,64);x.fillStyle='#fff3e0';x.fillRect(12,30,40,22);x.fillStyle='#8a4a2a';x.fillRect(12,40,40,5);x.fillStyle='#fff';x.beginPath();for(let i=0;i<5;i++)x.arc(16+i*8,30,5,Math.PI,0);x.fill();x.fillStyle='#e8283c';x.beginPath();x.arc(32,22,5,0,7);x.fill()}
  else if(kind==='rocket'){x.fillStyle='#3a2a6a';x.fillRect(0,0,64,64);x.save();x.translate(32,32);x.rotate(-.75);x.fillStyle='#e8283c';x.fillRect(-7,-18,14,28);x.fillStyle='#fff';x.beginPath();x.moveTo(-7,-18);x.lineTo(0,-28);x.lineTo(7,-18);x.fill();x.fillStyle='#ffd23f';x.beginPath();x.moveTo(-6,10);x.lineTo(0,24);x.lineTo(6,10);x.fill();x.restore();
    x.fillStyle='#ffd23f';for(const [a,b] of [[12,14],[50,12],[48,50],[10,46]]){x.beginPath();x.arc(a,b,2.5,0,7);x.fill()}}
  else if(kind==='gum'){x.fillStyle='#7ad0ff';x.fillRect(0,0,64,64);x.fillStyle='#ff6ab8';x.beginPath();x.arc(30,34,18,0,7);x.fill();x.fillStyle='#ffb0dc';x.beginPath();x.arc(24,28,6,0,7);x.fill();x.strokeStyle='#ff6ab8';x.lineWidth=4;x.beginPath();x.moveTo(44,24);x.quadraticCurveTo(54,14,50,6);x.stroke()}
  else if(kind==='mirror'){x.fillStyle='#2ec4c4';x.fillRect(0,0,64,64);x.fillStyle='#e8fbff';x.strokeStyle='#1a5a6a';x.lineWidth=4;x.beginPath();x.ellipse(32,30,15,20,0,0,7);x.fill();x.stroke();x.strokeStyle='rgba(120,200,230,.9)';x.lineWidth=3;x.beginPath();x.moveTo(24,30);x.lineTo(34,18);x.moveTo(27,38);x.lineTo(39,24);x.stroke();
    x.fillStyle='#fff';x.font='bold 15px sans-serif';x.textAlign='center';x.fillText('⇄',32,61)}
  else if(kind==='giant'){x.fillStyle='#b36bff';x.fillRect(0,0,64,64);x.fillStyle='#fff';x.beginPath();x.moveTo(32,6);x.lineTo(56,32);x.lineTo(42,32);x.lineTo(42,56);x.lineTo(22,56);x.lineTo(22,32);x.lineTo(8,32);x.closePath();x.fill()}
  else{x.fillStyle='#ffd23f';x.fillRect(0,0,64,64);x.fillStyle='#1a0f2e';x.beginPath();x.moveTo(36,6);x.lineTo(16,36);x.lineTo(30,36);x.lineTo(26,58);x.lineTo(48,26);x.lineTo(34,26);x.closePath();x.fill()}
  x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=4;x.strokeRect(2,2,60,60)}));
const hazTex=cg('haz',()=>{const t=canvasTex(256,32,(x)=>{x.fillStyle='#ffd23f';x.fillRect(0,0,256,32);x.fillStyle='#1a1a1a';for(let i=-2;i<12;i++){x.beginPath();x.moveTo(i*32,32);x.lineTo(i*32+16,32);x.lineTo(i*32+32,0);x.lineTo(i*32+16,0);x.fill()}});t.wrapS=THREE.RepeatWrapping;return t});

// ---------- per-match map state ----------
let MP=null;
