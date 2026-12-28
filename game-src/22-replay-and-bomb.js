// ===== best knock-out replay: the last seconds of car transforms are kept in a ring buffer; each KO scores itself and the best clip is replayed after the match =====
// Compact, stable list of the toy arena's moving visual roots. Replays
// must use the recorded table/track/train rather than the end-of-match world.
function rpToyNodes90(S){
 if(!S||S.map!=='toys')return null;
 const n=[],add=o=>{if(o?.isObject3D&&!n.includes(o))n.push(o)};
 add(S.train?.g);for(const w of S.train?.wag||[])add(w.g);
 add(S.toyBridge80?.g);add(S.spin?.g);add(S.spin?.bar);add(S.spin?.cap);add(S.toyZoneMesh108);
 for(const a of [S.ramps,S.obst,S.tele,S.fires,S.props])for(const q of a||[]){add(q.g);if(a===S.props)add(q.b)}
 for(const r of S.robots89||[]){add(r.g);add(r.pose);for(const o of r.legs)add(o);for(const o of r.arms)add(o)}
 return n
}
function rpToyCapture90(nodes,k){
 if(!nodes)return null;
 const a=new Float32Array(1+nodes.length*11);a[0]=k;
 for(let j=0,i=1;j<nodes.length;j++,i+=11){
  const o=nodes[j],p=o.position,q=o.quaternion,s=o.scale;
  a[i]=p.x;a[i+1]=p.y;a[i+2]=p.z;a[i+3]=q.x;a[i+4]=q.y;a[i+5]=q.z;a[i+6]=q.w;a[i+7]=s.x;a[i+8]=s.y;a[i+9]=s.z;a[i+10]=o.visible?1:0
 }
 return a
}
const _rpToyQ90=new THREE.Quaternion();
function rpToyApply90(nodes,a,b=a,u=0){
 if(!nodes||!a||!b)return;
 const mix=i=>a[i]+(b[i]-a[i])*u;
 toyTableVisual73(mix(0));
 for(let j=0,i=1;j<nodes.length;j++,i+=11){
  const o=nodes[j];
  o.position.set(mix(i),mix(i+1),mix(i+2));
  o.quaternion.set(a[i+3],a[i+4],a[i+5],a[i+6]).slerp(_rpToyQ90.set(b[i+3],b[i+4],b[i+5],b[i+6]),u);
  o.scale.set(mix(i+7),mix(i+8),mix(i+9));o.visible=!!a[i+10]
 }
}

// Lab replay stores vent lights/signs and moving bridge/doors as visual-only
// state. Simulation state, rewards and HP are never modified by playback.
function rpLabCapture109(S){
 if(!S?.lab)return null;const a=new Float32Array(S.vents.length*3+5+S.doors.length*3);let i=0;
 for(const v of S.vents){a[i++]=v.show||0;a[i++]=v.ring.material.opacity;a[i++]=v.disc.material.opacity}
 const b=S.brg.g;a[i++]=b.visible?1:0;a[i++]=b.position.y;a[i++]=b.rotation.x;a[i++]=b.rotation.z;a[i++]=0;
 for(const d of S.doors){a[i++]=d.pans[0].position.x;a[i++]=d.pans[1].position.x;a[i++]=d.open>.5?1:0}return a
}
function rpLabApply109(S,a,b=a,u=0){
 if(!S?.lab||!a||!b)return;let i=0;const m=j=>a[j]+(b[j]-a[j])*u;
 for(const v of S.vents){const show=a[i++]|0;v.sign.material.map=v.status[show];v.ring.material.color.setHex(LAB_COOL[show]);v.disc.material.color.setHex(LAB_COOL[show]);v.ring.material.opacity=m(i++);v.disc.material.opacity=m(i++)}
 const g=S.brg.g;g.visible=!!a[i++];g.position.y=m(i++);g.rotation.x=m(i++);g.rotation.z=m(i++);i++;
 for(const d of S.doors){d.pans[0].position.x=m(i++);d.pans[1].position.x=m(i++);d.lamp.material=a[i++]?cg('labDoorG',()=>0):cg('labDoorR',()=>0)}
}
const RP={buf:[],n:0,acc:0,pend:[],best:null,play:null,toyNodes:null};
function rpReset(){RP.buf=[];RP.n=0;RP.acc=0;RP.pend=[];RP.best=null;RP.play=null;RP.toyNodes=null}
function rpRec(dt){if(!G||G.auto||RP.play||!(G.state==='play'||G.state==='won'))return;RP.acc+=dt;if(RP.acc<1/30)return;
  if(MP?.map==='toys'&&!RP.toyNodes)RP.toyNodes=rpToyNodes90(MP);
  const toy=rpToyCapture90(RP.toyNodes,MP?.k||1);
  while(RP.acc>=1/30){RP.acc-=1/30;
  RP.buf.push({n:RP.n++,toy,z109:G.arenaZone109?G.toyZoneK108:null,lab109:rpLabCapture109(MP),town:MP?.evac109?[G.T,MP.evac109.claimed]:null,c:G.cars.map(c=>{const g=c.g;return [g.position.x,g.position.y,g.position.z,g.quaternion.x,g.quaternion.y,g.quaternion.z,g.quaternion.w,g.scale.x,g.visible&&(c.alive||c.wreck)?1:0,c.lost||0,c.wreck?1:0,scarSnapshot101(c.v)]})});
  if(RP.buf.length>220)RP.buf.shift();for(let i=RP.pend.length-1;i>=0;i--)if(RP.n>=RP.pend[i].end){rpTake(RP.pend[i]);RP.pend.splice(i,1)}}}
// Falling cars can remain marked visible below the deck until their fall finishes.
function rpSubject(a){return !!(a&&a[8]&&a[7]>.14&&a[1]>-.65&&a.slice(0,3).every(Number.isFinite))}
function rpTake(p){
  const frames=RP.buf.filter(f=>f.n>=p.start&&f.n<p.end);
  let start=0,end=0,grade=-Infinity,run=-1;
  for(let i=0;i<=frames.length;i++){
    const f=frames[i],valid=f&&(rpSubject(f.c[p.vi])||rpSubject(f.c[p.ki]));
    if(valid){if(run<0)run=i;continue}
    if(run<0)continue;
    const mark=p.mark??p.start+75, gap=Math.max(0,frames[run].n-mark,mark-frames[i-1].n);
    const rank=i-run-gap*2;
    if(i-run>=24&&rank>grade){start=run;end=i;grade=rank}
    run=-1
  }
  if(end>start){
    const clip=frames.slice(start,end);
    if(!clip.some(f=>rpSubject(f.c[p.vi])&&Math.abs(f.n-(p.mark??p.start+75))<=36))return;
    const personal=G?.cars[p.vi]===G?.player||G?.cars[p.ki]===G?.player;
    if(!RP.best||(personal&&!RP.best.personal)||(personal===RP.best.personal&&p.score>RP.best.score))RP.best=Object.assign({},p,{personal,frames:clip})
  }
}
function rpFlush(){for(const p of RP.pend){p.end=RP.n;rpTake(p)}RP.pend=[]}
function rpMark(c,how){if(!G||G.auto||G.mode!=='derby'||how==='boom')return;const k=c.hitBy&&G.T-c.hitAt<4&&c.hitBy!==c&&G.cars.includes(c.hitBy)?c.hitBy:null;
  const sp=Math.hypot(c.vx,c.vz),air=c.y>.4;let score=sp*1.2+(air?6:0)+(k?4:0)+(how==='wreck'?3:0)+(k&&k.player?7:0)+(c.player?3:0)+(c.hitByProp?4:0);
  const cap=k&&k.player?pick(['Ти — легенда!','Оце удар!','Нокаут року!']):c.hitByProp?'Влучний кидок!':how==='wreck'?pick(['Металобрухт!','Згорів дотла!']):air||sp>12?pick(['Політ року!','До побачення!','Хьюстон, у нас проблема!']):pick(['Бдищ!','Прощавай!','Оце так удар!']);
  RP.pend.push({start:RP.n-75,end:RP.n+40,mark:RP.n,score,vi:G.cars.indexOf(c),ki:k?G.cars.indexOf(k):-1,cap,who:(k?k.name+' → ':'')+c.name})}
function rpStart(rec){const b=RP.best;if(!b||!G)return;terrainLod102.blend.value=0;close('mEnd');$('hud').classList.add('hide');$('mapHint').classList.remove('on');
  if(G.ghost)G.ghost.g.visible=false;RP.play={t:0,b,rec,lens:[cam.near,cam.fov],toySaved:rpToyCapture90(RP.toyNodes,MP?.k||1),z109Saved:G.arenaZone109?G.toyZoneK108:null,shade:groundShade.visible,townSaved:MP?.evac109?[G.T,MP.evac109.claimed]:null,parts:[],saved:G.cars.map(c=>[c.g.visible,c.g.position.clone(),c.g.quaternion.clone(),c.g.scale.x,scarSnapshot101(c.v)])};
  RP.play.labSaved109=rpLabCapture109(MP);
  if(RP.play.toySaved||RP.play.labSaved109)groundShade.visible=false;
  // End-of-match particles and flying detached panels cannot be shown over
  // a scene from seconds earlier. Leave their state intact and restore it.
  for(const p of parts)if(p.m){RP.play.parts.push([p.m,p.m.visible]);p.m.visible=false}
  for(const f of flyers)if(f.g){RP.play.parts.push([f.g,f.g.visible]);f.g.visible=false}
  $('comm').classList.remove('on');$('banner').textContent='';flashT=0;toastT=0;$('toast').style.opacity=0;
  $('rpCap').textContent=b.cap;$('rpWho90').textContent=b.who;$('rpUI').classList.remove('hide');$('rpBtns').style.visibility=rec?'hidden':'visible';
  $('rpCap').style.animation='none';void $('rpCap').offsetWidth;$('rpCap').style.animation=''}
function rpStop(){const P=RP.play;if(!P)return;RP.play=null;if(P.mr&&P.mr.state!=='inactive')try{P.mr.stop()}catch(e){}
  rpRestore(P);$('rpUI').classList.add('hide');$('hud').classList.remove('hide');if(G&&G.ghost)G.ghost.g.visible=true;open('mEnd')}
function rpRestore(P){
  if(P.labSaved109)rpLabApply109(MP,P.labSaved109);
  if(P.townSaved&&MP?.evac109){townTramUpdate(MP,P.townSaved[0]);townSupplyVisual109(MP,...P.townSaved)}
  if(P.lens){[cam.near,cam.fov]=P.lens;cam.updateProjectionMatrix()}
  if(P.toySaved)rpToyApply90(RP.toyNodes,P.toySaved);if(P.z109Saved!=null&&MP?.map!=='toys')toyZoneVisual108(MP,P.z109Saved);groundShade.visible=P.shade;for(const [o,v] of P.parts)o.visible=v;
  G&&G.cars.forEach((c,i)=>{const s=P.saved[i];if(!s)return;scarRestore101(c.v,s[4]);poseCoach(c.v,c.lost||0);if(typeof wreckLook==='function')wreckLook(c,!!c.wreck);c.g.visible=s[0];c.g.position.copy(s[1]);c.g.quaternion.copy(s[2]);c.g.scale.setScalar(s[3])})
}
function rpApply(dt){const P=RP.play;if(!P||!G)return;P.t+=dt*.5;const F=P.b.frames,L=F.length;let i=Math.floor(P.t*30);
  if(i>=L){if(P.rec){P.rec=false;if(P.mr&&P.mr.state!=='inactive')P.mr.stop();$('rpBtns').style.visibility='visible'}P.t=0;P.cx=P.cy=P.cz=P.d=null;i=0}
  const f=F[i],f2=F[Math.min(L-1,i+1)],u=P.t*30-i;
  if(f.toy&&f2.toy)rpToyApply90(RP.toyNodes,f.toy,f2.toy,u);
  if(f.z109!=null&&f2.z109!=null&&MP?.map!=='toys')toyZoneVisual108(MP,f.z109+(f2.z109-f.z109)*u);
  if(f.town&&f2.town&&MP?.evac109){const t=f.town[0]+(f2.town[0]-f.town[0])*u;MP.tram.g.position.z=tramPose(t).z;townSupplyVisual109(MP,t,f.town[1])}
  if(f.lab109&&f2.lab109)rpLabApply109(MP,f.lab109,f2.lab109,u);
  G.cars.forEach((c,k)=>{const a=f.c[k],b=f2.c[k];if(!a)return;const g=c.g;scarRestore101(c.v,a[11]);poseCoach(c.v,a[9]||0);if(typeof wreckLook==='function')wreckLook(c,!!a[10]);g.visible=!!a[8]&&a[1]>-.65;g.position.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u);g.quaternion.set(a[3],a[4],a[5],a[6]);g.quaternion.slerp(_rpq.set(b[3],b[4],b[5],b[6]),u);g.scale.setScalar(a[7])});
  const vi=P.b.vi,ki=P.b.ki;
  const vp=rpSubject(f.c[vi])?G.cars[vi]?.g.position:null,kp=rpSubject(f.c[ki])?G.cars[ki]?.g.position:null;
  const subject=vp||kp;
  if(!subject)return;
  let x=subject.x,y=Math.max(0,subject.y)+.65,z=subject.z,d=18;
  if(vp&&kp){
    const gap=vp.distanceTo(kp);
    if(gap<14){
      const blend=.5*(1-clamp((gap-10)/4,0,1));
      x+=(kp.x-x)*blend;y+=(Math.max(0,kp.y)+.65-y)*blend;z+=(kp.z-z)*blend;
      d=Math.max(18,((gap*blend)+3.6)/(Math.tan(25*Math.PI/180)*Math.min(1,cam.aspect))*.99)
    }
  }
  // Chase a fast target with minimal lag and cut when switching to a distant survivor.
  const follow=1-Math.exp(-dt*12);
  if(P.cx==null||Math.hypot(P.cx-x,P.cy-y,P.cz-z)>5){P.cx=x;P.cy=y;P.cz=z;P.d=d}
  else {P.cx+=(x-P.cx)*follow;P.cy+=(y-P.cy)*follow;P.cz+=(z-P.cz)*follow;P.d=d>P.d?d:P.d+(d-P.d)*follow}
  const th=.6+P.t*.3,R=P.d*.47;
  // Replay sits much closer than Dead City/pinball's overhead camera. Leaving
  // its overhead near distance in place clips both cars but draws distant ground.
  if(cam.near!==2.6||cam.fov!==50){cam.near=2.6;cam.fov=50;cam.updateProjectionMatrix()}
  cam.position.set(P.cx+Math.sin(th)*R,P.cy+P.d*.88,P.cz+Math.cos(th)*R);cam.lookAt(P.cx,P.cy,P.cz);
  if(G?.map==='toys')toyShadowFocus74(P.cx,P.cy,P.cz);else if(henLightMap94(G?.map))henShadowFocus94(P.cx,P.cy,P.cz);else{sun.position.set(P.cx-17,21+P.cy,P.cz+9);sun.target.position.set(P.cx,P.cy,P.cz)}
}
const _rpq=new THREE.Quaternion();
// share: record the replay from the canvas, then hand the clip to the system share sheet (or Telegram / download as a fallback)
function rpShare(){const b=RP.best;if(!b)return;const txt=`${b.cap} ${b.who} — Paty Cars 🚗💥`,link='https://t.me/PartyCarBot';
  const cv=renderer.domElement,can=cv.captureStream&&window.MediaRecorder;
  const fallback=()=>{const u='https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(txt);const tg=window.Telegram&&Telegram.WebApp;if(tg&&tg.openTelegramLink)tg.openTelegramLink(u);else window.open(u,'_blank')};
  if(!can){fallback();return}
  let mime=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'].find(m=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m));
  let mr;try{mr=new MediaRecorder(cv.captureStream(30),mime?{mimeType:mime,videoBitsPerSecond:4e6}:undefined)}catch(e){fallback();return}
  const chunks=[];mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  mr.onstop=async()=>{const type=(mr.mimeType||mime||'video/webm').split(';')[0],ext=type.includes('mp4')?'mp4':'webm',file=new File([new Blob(chunks,{type})],'paty-cars-ko.'+ext,{type});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:txt});return}}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.appendChild(a);a.click();a.remove();toast('Відео збережено');setTimeout(fallback,600)};
  if(RP.play)rpStopKeep();
  rpStart(true);RP.play.mr=mr;rpApply(0);renderFX();
  try{mr.start()}catch(e){rpStopKeep();rpStart(false);fallback();return}
  toast('🎬 Записую повтор…')}
$('eReplay').onclick=()=>{SFX.click();rpStart(false)};$('rpBack').onclick=()=>{SFX.click();rpStop()};$('rpShare').onclick=()=>{SFX.click();rpShare()};
function rpStopKeep(){const P=RP.play;if(!P)return;RP.play=null;rpRestore(P)}
// commentator: short lines at the top of the screen about what just happened
let commT=0,commAt=-9;
function comm(t,big,force){if(!G||G.auto||G.tut)return;const now=G.T;if(!force&&now-commAt<2.6)return;commAt=now;const e=$('comm');e.textContent=(big?'':'🎙️ ')+t;e.classList.toggle('big',!!big);e.classList.add('on');clearTimeout(commT);commT=setTimeout(()=>e.classList.remove('on'),big?1800:2300);if(big)tone(660,.12,'square',.04,990)}
const COMM={start:['Поїхали! Хто ж залишиться останнім?','Двигуни ревуть, починаємо!','Арена чекає на героїв!'],ko:['%k скидає %v!','%v летить геть!','Прощавай, %v!','%k не жартує!'],pko:['Гравець у вогні!','Оце удар!','Ти скинув %v!','Майстер тарану!'],
  pfall:['Ой, гравця скинули!','Ех, не втримався!','%k тебе дістав!'],three:['Залишилось троє!','Троє на арені!'],duel:['Фінальна дуель!','Один на один!'],hit:['Оце був удар!','Бах! Аж іскри!','Металевий бутерброд!'],
  streak:[null,null,'ПОДВІЙНИЙ!','ПОТРІЙНИЙ!','МЕГА-KO!','НЕЗУПИННИЙ!']};
function commKO(c,k){if(!G||G.auto||G.mode!=='derby')return;const f=(arr)=>pick(arr).replace('%k',k?k.name:'').replace('%v',c.name);
  if(k){k.stk=G.T-(k.stkT??-99)<6?(k.stk||1)+1:1;k.stkT=G.T;if(k.stk>=2){comm((k.player?'':k.name+': ')+COMM.streak[Math.min(5,k.stk)],true,true);return}}
  if(c.player)comm(k?f(COMM.pfall):'Ой, гравця скинули!',false,true);else if(k&&k.player)comm(f(COMM.pko),false,true);else if(k)comm(f(COMM.ko));
  if(!G.resp){const left=G.cars.filter(o=>o!==c&&o.alive&&!o.falling).length;const g=G;setTimeout(()=>{if(G===g&&G.state==='play'){if(left===3)comm(pick(COMM.three),false,true);else if(left===2)comm(pick(COMM.duel),false,true)}},1400)}}
// birds: flocks of pigeons (gulls on the beach) peck around and take off when a car comes close; a cheeky gull steals pickups
// Shared compact geometry: distinguish a pigeon's broad wings and dark
// bars from a gull's long bright wings and black primary-feather tips.
const birdBodyG=gull=>cg('birdB'+gull,()=>{
 const W=gull?0xf0f1ec:0x969da8,H=gull?0xf9faf5:0x586673,beak=gull?0xe9a531:0x40434a,
  M=(x,y,z,rx=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,0,0)),new THREE.Vector3(sx,sy,sz));
 const sp=(r,a,b)=>new THREE.SphereGeometry(r,a,b),parts=[
  [sp(.16,10,7),W,M(0,.18,0,0,1,.85,1.55)],
  [sp(.125,8,6),gull?0xf8f8f0:0x4f7575,M(0,.23,.13,0,.94,1.06,1.13)],
  [sp(.10,8,6),H,M(0,.32,.20)],
  [new THREE.ConeGeometry(gull?.038:.026,gull?.14:.093,5),beak,M(0,.305,gull?.344:.318,Math.PI/2,1.08,.98,.62)],
  [sp(.021,5,4),gull?0x282e2e:0xcd8142,M(.072,.35,.258)],[sp(.021,5,4),gull?0x282e2e:0xcd8142,M(-.072,.35,.258)],
  [sp(.012,4,3),0x11151c,M(.087,.351,.264)],[sp(.012,4,3),0x11151c,M(-.087,.351,.264)]];
 // A tapered tail fan and webbed/toed feet cost only a handful of tris.
 const tail=new THREE.BufferGeometry();tail.setAttribute('position',new THREE.Float32BufferAttribute([-.085,.05,0,.085,.05,0,.12,0,-.24,.04,0,-.22,0,.008,-.25,-.04,0,-.22,-.12,0,-.24,0,.035,-.09],3));tail.setIndex([0,1,7,1,2,7,2,3,7,3,4,7,4,5,7,5,6,7,6,0,7]);tail.computeVertexNormals();parts.push([tail,gull?0xcbd1d7:0x414c5b,M(0,.16,-.18)]);
 for(const a of [-1,1]){
  const foot=gull?0xc68a42:0xa45b5e;
  parts.push([new THREE.CylinderGeometry(.010,.012,.09,4,1,true),foot,M(a*.07,.067,.034)],
   [new THREE.BoxGeometry(gull?.075:.047,.012,.10),foot,M(a*.07,.015,.065)]);
 }
 return vcGeo(parts)
});
const birdWingG=gull=>cg('birdW'+gull,()=>{
 const g=new THREE.BufferGeometry(),P=[],C=[],col=x=>new THREE.Color(x),upper=col(gull?0xe9ebed:0x697381),bar=col(gull?0xb7bdc3:0x303b4b),tip=col(gull?0x26303b:0x424e60),root=col(gull?0xf4f5f2:0x929aa4);
 const span=gull?.58:.48,base=[0,.012,.11],rear=[0,-.01,-.14],elbow=[span*.43,.14,.12],elbowBack=[span*.39,.11,-.18],wrist=[span*.73,.20,.034],wristBack=[span*.67,.16,-.15],end=[span,.24,-.064];
 const push=(p,c,s)=>{P.push(p[0]*s,p[1],p[2]);C.push(c.r,c.g,c.b)};
 for(const side of [-1,1]){
  const tri=(a,b,c,ac,bc,cc)=>{if(side<0){push(a,ac,side);push(c,cc,side);push(b,bc,side)}else{push(a,ac,side);push(b,bc,side);push(c,cc,side)}};
  tri(base,elbow,rear,root,upper,root);tri(elbow,elbowBack,rear,upper,bar,root);
  tri(elbow,wrist,elbowBack,upper,upper,bar);tri(wrist,wristBack,elbowBack,upper,bar,bar);
  tri(wrist,end,wristBack,upper,tip,bar);
  // Five small scalloped flight-feather tips: fewer than twenty tris per wing.
  const edge=[elbowBack,[span*.48,.114,-.244],[span*.53,.13,-.178],[span*.59,.145,-.232],[span*.62,.152,-.17],[span*.70,.175,-.213],[span*.73,.18,-.147],[span*.80,.193,-.17],[span*.83,.20,-.111],end];
  for(let i=0;i<edge.length-1;i++)tri(wrist,edge[i],edge[i+1],upper,i>3?tip:bar,i>3?tip:bar);
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g
});
const birdM=()=>cg('birdM',()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}));
function birdsInit(){const gull=MP.map==='beach',B={all:[],flocks:[],gull,thiefT:rnd(14,24)};G.birds=B;const nf=MP.map==='beach'||MP.map==='city'?2:1;
  for(let f=0;f<nf;f++){const s=randomSpot()||[0,0],F={x:s[0],z:s[1],st:'ground',t:0,birds:[]};B.flocks.push(F);
    for(let i=0;i<6;i++){const g=new THREE.Group(),b=new THREE.Mesh(birdBodyG(gull),birdM()),w=new THREE.Mesh(birdWingG(gull),birdM());w.position.y=.24;g.add(b,w);g.scale.setScalar(1.7);b.castShadow=true;scene.add(g);
      const o={g,w,f:F,ox:rnd(-1.6,1.6),oz:rnd(-1.6,1.6),x:0,y:0,z:0,a:rnd(0,6),ph:rnd(0,6),pk:rnd(0,3)};o.x=F.x+o.ox;o.z=F.z+o.oz;F.birds.push(o);B.all.push(o)}}}
function birdsStep(dt,live){const B=G.birds,S=MP;
  for(const F of B.flocks){F.t+=dt;
    if(F.st==='ground'){let scare=false;for(const c of G.cars)if(c.alive&&!c.falling&&Math.hypot(c.x-F.x,c.z-F.z)<4.2&&Math.hypot(c.vx,c.vz)>1.5){scare=true;break}if(G.ghost&&Math.hypot(G.ghost.x-F.x,G.ghost.z-F.z)<4)scare=true;
      if(scare){F.st='fly';F.t=0;const s=randomSpot()||[rnd(-10,10),rnd(-10,10)];F.tx=s[0];F.tz=s[1];if(G.player&&Math.hypot(G.player.x-F.x,G.player.z-F.z)<14){for(let i=0;i<4;i++)setTimeout(()=>noise(.08,.05,2400),i*50);if(B.gull)tone(1500,.18,'sawtooth',.025,1100)}}}
    else{const u=Math.min(1,F.t/3.2);if(u>=1){F.st='ground';F.t=0;F.x=F.tx;F.z=F.tz}}
    for(const o of F.birds){const fl=F.st==='fly';o.ph+=dt*(fl?22:0);
      if(fl){const u=Math.min(1,F.t/3.2),h=Math.sin(u*Math.PI)*(6+o.oz),tx=F.x+(F.tx-F.x)*u+o.ox,tz=F.z+(F.tz-F.z)*u+o.oz,ny=Math.max(0,h+Math.min(1,F.t*3)*.5*(1-u));o.a=Math.atan2(tx-o.x,tz-o.z)||o.a;o.x=tx;o.z=tz;o.y=ny;o.w.scale.set(1,Math.sin(o.ph)*1.6,1);o.g.rotation.set(0,o.a,0)}
      else{o.y=0;o.pk-=dt;if(o.pk<0){o.pk=rnd(1,3);o.a+=rnd(-1.5,1.5);o.ox=clamp(o.ox+rnd(-.4,.4),-1.8,1.8);o.oz=clamp(o.oz+rnd(-.4,.4),-1.8,1.8)}o.x+=(F.x+o.ox-o.x)*Math.min(1,dt*2);o.z+=(F.z+o.oz-o.z)*Math.min(1,dt*2);o.w.scale.set(.36,.25,1);o.g.rotation.set(Math.max(0,Math.sin(F.t*4+o.pk*3))*.5,o.a,0)}
      o.g.position.set(o.x,o.y,o.z)}}
  // the gull thief: swoops on the player's held item or a pickup on the ground
  if(B.gull&&live){if(!B.th){B.thiefT-=dt;if(B.thiefT<=0){B.thiefT=rnd(18,30);const P=G.player,held=P&&P.alive&&!P.falling&&(P.banN>0||P.cakeN>0||P.rkN>0||P.gumN>0||P.sprN>0);
      const tgt=held&&Math.random()<.6?{car:P}:MP.picks&&MP.picks.length?{pick:pick(MP.picks)}:null;if(tgt){const o=B.all[Math.floor(Math.random()*B.all.length)];B.th={o,tgt,t:0,x0:o.x,z0:o.z};o.f.birds.splice(o.f.birds.indexOf(o),1)}}}
    else{const T=B.th,o=T.o;T.t+=dt;const tg=T.tgt.car||T.tgt.pick,tx=tg.x,tz=tg.z;o.ph+=dt*22;o.w.scale.set(1,Math.sin(o.ph)*1.6,1);
      if(!T.got){const u=Math.min(1,T.t/1.6);o.x+=(tx-o.x)*Math.min(1,dt*3.5);o.z+=(tz-o.z)*Math.min(1,dt*3.5);o.y=Math.max(.8,7*(1-u)+.8);o.a=Math.atan2(tx-o.x,tz-o.z);
        const gone=T.tgt.pick&&!MP.picks.includes(T.tgt.pick);if(gone){T.got=1;T.t=0}else if(u>=1&&Math.hypot(tx-o.x,tz-o.z)<1.5){T.got=1;T.t=0;tone(1600,.2,'sawtooth',.04,1000);
          if(T.tgt.car){const P=T.tgt.car;P.banN=P.cakeN=P.rkN=P.gumN=P.sprN=0;flash('🐦 Чайка вкрала підбирачку!',1.2,true);buzz(30)}else{const q=T.tgt.pick;const i=MP.picks.indexOf(q);if(i>=0){scene.remove(q.g);MP.picks.splice(i,1)}T.carry=1;if(G.player&&Math.hypot(G.player.x-q.x,G.player.z-q.z)<12)flash('🐦 Чайка поцупила підбирачку!',1,true)}}}
      else{o.y+=dt*5;o.x+=Math.sin(o.a)*dt*8;o.z+=Math.cos(o.a)*dt*8;if(T.t>2.5){o.f.birds.push(o);o.x=o.f.x+o.ox;o.z=o.f.z+o.oz;B.th=null}}
      o.g.position.set(o.x,o.y,o.z);o.g.rotation.set(0,o.a,0)}}}
// ===== New Year season (10 Dec – 15 Jan): snow, snowmen, Santa's sleigh dropping gifts =====
const XMAS=()=>{if(window.__xmas!=null)return !!window.__xmas;const d=new Date(),m=d.getMonth(),n=d.getDate();return (m===11&&n>=10)||(m===0&&n<=15)};
const SNOWY=['beach','city','bridge','build','crater','moon0','farm','mill','vine'];
function hayBurst(x,z,c,n){const m=cg('hayBitM',()=>std(0xd8b860,{roughness:1})),gq=cg('hayBit',()=>new THREE.BoxGeometry(.34,.025,.05));for(let i=0;i<n;i++)spawn(gq,m,x+rnd(-.5,.5),rnd(.2,.7),z+rnd(-.35,.35),(c?c.vx*.35:0)+rnd(-3.5,3.5),rnd(2,6),(c?c.vz*.35:0)+rnd(-3.5,3.5),rnd(.9,1.6),{g:-7});if(n>8){puff(x,.5,z,1.5);noise(.18,.08,900)}}
function snowBurst(x,z,c){for(let i=0;i<22;i++)spawn(pGeo.cube,cg('snowM',()=>std(0xf4f8ff,{roughness:.9,flatShading:false})),x+rnd(-.4,.4),rnd(.4,1.6),z+rnd(-.4,.4),(c?c.vx*.4:0)+rnd(-4,4),rnd(2,7),(c?c.vz*.4:0)+rnd(-4,4),rnd(.6,1.1),{g:-20,s:rnd(1,2)});puff(x,.8,z,1.6);noise(.25,.12,500);
  if(c&&c.player&&!G.auto){flash(pick(['☃️ Бувай, сніговику!','☃️ Сніжний бах!','☃️ Хрусь!']),.8,true)}}
const snowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})();
function xmasInit(){const X=G.xm={};const out=G.mode!=='derby'||SNOWY.includes(MP&&MP.map)||isZ(G.map||'');
  if(out){const N=900,P=new Float32Array(N*3);for(let i=0;i<N;i++){P[i*3]=rnd(-30,30);P[i*3+1]=rnd(0,22);P[i*3+2]=rnd(-30,30)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
    X.snow=new THREE.Points(g,new THREE.PointsMaterial({map:snowTex,size:.45,transparent:true,depthWrite:false,opacity:.95}));X.snow.visible=G.map!=='ztown';X.snow.frustumCulled=false;scene.add(X.snow);X.sleighT=rnd(14,22)}
  if(G.mode==='derby'&&MP&&MP.root&&!['kitchen','toys','pinball','moon'].includes(MP.map)){for(let i=0;i<3;i++){for(let j=0;j<10;j++){const s=randomSpot();if(!s)break;
    if(!blockedLane(MP,G.cars,...s,1)){addProp(MP,'snowman',...s);break}}}}}
function addProp(S,kind,x,z){if(!S.props)return;const K=PK[kind],{g,b,hc,lr}=buildProp(kind,S.props.length);g.position.set(x,0,z);g.rotation.y=rnd(0,6);if(kind==='snowman')b.scale.setScalar(1.45);S.root.add(g);
  const p={kind,K,hc,lr,x,z,y:0,vx:0,vz:0,vy:0,r:K.r,m:K.m,g,b,spin:0,tip:0,hx:x,hz:z,dead:false,fall:false,rt:0,roll:new THREE.Quaternion()};S.props.push(p);return p}
// Santa's sleigh: curled sleigh body with gold trim and runners, Santa waving (coat with fur trim, belt, beard, hat), a sack of presents,
// four galloping reindeer in pairs with antlers and harness, Rudolph's glowing nose in front, bells. anim(t) moves legs, heads and the arm
function sleighMesh(){const g=new THREE.Group(),red=std(0xc81e2a,{roughness:.4,metalness:.1}),gold=std(0xe8b020,{metalness:.85,roughness:.28}),wood=std(0x5a321e,{roughness:.7}),fur=std(0xf2eee8,{roughness:1}),skin=std(0xe8b088,{roughness:.8}),blk=std(0x18181c,{roughness:.5}),
    deer=std(0x8a5a36,{roughness:.85}),deerL=std(0xd8c0a0,{roughness:.9}),ant=std(0xc8b088,{roughness:.8}),strap=std(0x6a1a1a,{roughness:.6});
  const P=(geo,m,x,y,z,par)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);(par||g).add(o);return o};
  // body: side profile extruded across, front curls up
  {const sh=new THREE.Shape();sh.moveTo(-1.25,.35);sh.lineTo(.9,.35);sh.quadraticCurveTo(1.35,.35,1.45,.85);sh.quadraticCurveTo(1.55,1.35,1.2,1.4);sh.quadraticCurveTo(1.0,1.38,1.05,1.15);sh.quadraticCurveTo(1.1,.95,.8,.9);sh.lineTo(-.6,.9);
    sh.quadraticCurveTo(-.75,1.6,-1.1,1.7);sh.quadraticCurveTo(-1.45,1.72,-1.35,1.3);sh.closePath();
    const eg=new THREE.ExtrudeGeometry(sh,{depth:1.3,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:2,curveSegments:10});eg.translate(0,0,-.65);eg.rotateY(-Math.PI/2);P(eg,red,0,0,0);
    for(const s of [-1,1]){const tr=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.25,.95],[-.6,.92],[.8,.92],[1.15,1.1]].map(([a,b])=>new THREE.Vector3(s*.72,b,a))),16,.035,5),gold);g.add(tr)}
    P(box(1.2,.12,1.4),std(0x2a5a2a,{roughness:.9}),0,.92,-.35)}
  // runners: curled gold rails on struts
  for(const s of [-1,1]){const pts=[[-1.6,.25],[-1.4,0],[1.3,0],[1.8,.2],[1.95,.55],[1.75,.75],[1.6,.55]].map(([z,y])=>new THREE.Vector3(s*.6,y,z));g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.05,6),gold));
    for(const z of [-.9,0,.9])P(cyl(.035,.035,.35,5),gold,s*.6,.18,z)}
  // Santa
  const sa=new THREE.Group();sa.position.set(0,.95,-.45);g.add(sa);
  P(new THREE.SphereGeometry(.5,14,10),red,0,.45,0,sa).scale.set(1,1.05,.9);P(new THREE.TorusGeometry(.43,.06,6,18).rotateX(Math.PI/2),blk,0,.4,0,sa);P(box(.16,.13,.05),gold,0,.4,.44,sa);
  P(box(.08,.6,.08),fur,0,.55,.45,sa);P(new THREE.TorusGeometry(.48,.07,6,18).rotateX(Math.PI/2),fur,0,.08,0,sa);
  const hd=new THREE.Group();hd.position.set(0,1.05,.02);sa.add(hd);P(new THREE.SphereGeometry(.24,12,10),skin,0,0,0,hd);P(new THREE.SphereGeometry(.07,8,6),std(0xe88a78,{roughness:.7}),0,-.02,.24,hd);
  const bd=P(new THREE.SphereGeometry(.26,12,10),fur,0,-.15,.1,hd);bd.scale.set(1,1.15,.75);for(const s of [-1,1]){P(new THREE.SphereGeometry(.035,6,5),blk,s*.09,.07,.21,hd);const m=P(new THREE.SphereGeometry(.08,8,6),fur,s*.08,-.07,.22,hd);m.scale.set(1.2,.6,.7)}
  P(new THREE.TorusGeometry(.23,.06,6,16).rotateX(Math.PI/2),fur,0,.16,0,hd);const hat=P(new THREE.ConeGeometry(.23,.55,12),red,0,.42,-.08,hd);hat.rotation.x=-.5;P(new THREE.SphereGeometry(.08,8,6),fur,0,.6,-.3,hd);
  const arm=new THREE.Group();arm.position.set(.42,.7,0);sa.add(arm);P(cyl(.1,.09,.55,8),red,0,.27,0,arm);P(new THREE.SphereGeometry(.1,8,6),std(0x1a1a1a,{roughness:.6}),0,.58,0,arm);P(new THREE.TorusGeometry(.1,.04,5,10).rotateX(Math.PI/2),fur,0,.48,0,arm);
  {const a2=P(cyl(.1,.09,.5,8),red,-.42,.5,.25,sa);a2.rotation.x=1.1;a2.rotation.z=.3}
  // sack with presents poking out
  {const sk=P(new THREE.SphereGeometry(.55,12,10),std(0x8a1a2a,{roughness:.9}),0,1.45,-1.05);sk.scale.set(1,1.1,.95);P(cyl(.18,.25,.3,10),std(0x8a1a2a,{roughness:.9}),0,2.05,-1.05);P(new THREE.TorusGeometry(.18,.04,5,10).rotateX(Math.PI/2),gold,0,1.98,-1.05);
    for(const [x,y,z,c,r] of [[.2,2.2,-.95,0x2a8a4a,.3],[-.2,2.15,-1.15,0x2a5ad8,-.4],[.05,2.3,-1.15,0xf0c020,.8]]){const b2=P(box(.3,.3,.3),std(c,{roughness:.5}),x,y,z);b2.rotation.set(r,r*.7,0)}}
  // reindeer: two pairs on traces, Rudolph leading
  const legs=[],heads=[];const reindeer=(x,z,ph,rud)=>{const d=new THREE.Group();d.position.set(x,.35,z);g.add(d);
    const b=P(new THREE.SphereGeometry(.42,12,9),deer,0,.9,0,d);b.scale.set(.75,.75,1.35);P(new THREE.SphereGeometry(.26,10,8),deerL,0,.78,.25,d).scale.set(.85,.8,1.2);
    const nk=P(cyl(.14,.2,.6,8),deer,0,1.3,.5,d);nk.rotation.x=.6;const hd=new THREE.Group();hd.position.set(0,1.62,.72);d.add(hd);heads.push([hd,ph]);
    const hh=P(new THREE.SphereGeometry(.18,10,8),deer,0,0,0,hd);hh.scale.set(.9,.9,1.3);P(new THREE.SphereGeometry(.11,8,6),deerL,0,-.05,.2,hd);
    P(new THREE.SphereGeometry(rud?.075:.05,8,6),rud?new THREE.MeshBasicMaterial({color:0xff2a20}):blk,0,-.02,.31,hd);if(rud){const gl=new THREE.Sprite(GLOW.red);gl.scale.setScalar(.9);gl.position.set(0,-.02,.34);hd.add(gl)}
    for(const s of [-1,1]){P(new THREE.SphereGeometry(.025,5,4),blk,s*.1,.06,.13,hd);const e=P(new THREE.ConeGeometry(.05,.16,5),deer,s*.13,.12,-.05,hd);e.rotation.z=-s*1.1;
      const pa=[];const A=(x0,y0,z0,x1,y1,z1)=>{const v=new THREE.Vector3(x1-x0,y1-y0,z1-z0),L=v.length();pa.push([new THREE.CylinderGeometry(.018,.025,L,4),new THREE.Matrix4().compose(new THREE.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()),new THREE.Vector3(1,1,1))])};
      A(s*.06,.12,-.02,s*.2,.45,-.12);A(s*.2,.45,-.12,s*.3,.62,-.02);A(s*.2,.45,-.12,s*.24,.6,-.25);A(s*.13,.3,-.07,s*.22,.38,.05);P(mergeG(pa),ant,0,0,0,hd)}
    P(new THREE.SphereGeometry(.09,6,5),deerL,0,1.05,-.6,d);
    for(const [lx,lz,o] of [[-.17,.38,0],[.17,.38,Math.PI],[-.17,-.38,Math.PI],[.17,-.38,0]]){const L=new THREE.Group();L.position.set(lx,.72,lz);d.add(L);P(cyl(.07,.045,.45,6),deer,0,-.22,0,L);const lo=new THREE.Group();lo.position.y=-.44;L.add(lo);P(cyl(.04,.035,.38,5),deer,0,-.19,0,lo);P(box(.08,.07,.1),blk,0,-.38,.02,lo);legs.push([L,lo,ph+o])}
    P(box(.86,.07,.08),strap,0,1.0,.15,d);const bl=P(new THREE.SphereGeometry(.06,6,5),gold,0,.88,.38,d);return d};
  reindeer(-.45,2.6,0);reindeer(.45,2.6,.5);reindeer(-.45,4.0,1);reindeer(.45,4.0,1.5);reindeer(0,5.4,2,1);
  // harness lines from the sleigh to the deer
  for(const s of [-1,1])P(cyl(.025,.025,4.2,4),strap,s*.45,1.35,3.4).rotation.x=Math.PI/2;P(cyl(.025,.025,1.6,4),strap,0,1.35,5.0).rotation.x=Math.PI/2;
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  g.userData.anim=t=>{for(const [L,lo,ph] of legs){const a=t*11+ph;L.rotation.x=Math.sin(a)*.7;lo.rotation.x=Math.max(0,Math.sin(a+1.2))*.9}for(const [h,ph] of heads)h.rotation.x=Math.sin(t*11+ph)*.12;arm.rotation.z=-.4+Math.sin(t*7)*.45;arm.rotation.x=-.2;hd.rotation.y=Math.sin(t*1.3)*.4};
  return g}
const giftGeo=()=>cg('giftG',()=>vcGeo([[new THREE.BoxGeometry(.7,.6,.7),0x2a9a4a,null],[new THREE.BoxGeometry(.72,.62,.14),0xe8283c,null],[new THREE.BoxGeometry(.14,.62,.72),0xe8283c,null],[new THREE.TorusGeometry(.12,.04,6,10),0xffd23f,new THREE.Matrix4().makeTranslation(-.1,.38,0)],[new THREE.TorusGeometry(.12,.04,6,10),0xffd23f,new THREE.Matrix4().makeTranslation(.1,.38,0)]]));
function xmasStep(dt,live){const X=G.xm;if(!X)return;
  if(X.snow?.visible){const P=G.player||G.cars[0],cx=G.ghost?G.ghost.x:P?P.x:0,cz=G.ghost?G.ghost.z:P?P.z:0,A=X.snow.geometry.attributes.position.array,t=performance.now()/1000;
    for(let i=0;i<A.length;i+=3){A[i+1]-=dt*(1.6+(i%7)*.12);A[i]+=Math.sin(t+i)*dt*.4;if(A[i+1]<0){A[i+1]=22;A[i]=cx+rnd(-30,30);A[i+2]=cz+rnd(-30,30)}else{if(A[i]-cx>30)A[i]-=60;else if(cx-A[i]>30)A[i]+=60;if(A[i+2]-cz>30)A[i+2]-=60;else if(cz-A[i+2]>30)A[i+2]+=60}}
    X.snow.geometry.attributes.position.needsUpdate=true}
  if(X.snow&&G.mode==='derby'&&live&&MP){if(!X.sl){X.sleighT-=dt;if(X.sleighT<=0){X.sleighT=rnd(30,42);const a=rnd(0,6),d=40,g=sleighMesh();scene.add(g);X.sl={g,x:-Math.sin(a)*d,z:-Math.cos(a)*d,dx:Math.sin(a),dz:Math.cos(a),t:0,drops:[rnd(.34,.4),rnd(.46,.54),rnd(.6,.66)],gifts:[],ho:0};g.rotation.y=a;g.scale.setScalar(1.25);
        flash('🎅 Санта летить з подарунками!',1.4,true);sleighBells()}}
    else{const S=X.sl;S.t+=dt;const u=S.t/6;S.x+=S.dx*dt*80/6;S.z+=S.dz*dt*80/6;S.g.position.set(S.x,11+Math.sin(S.t*3)*.4,S.z);S.g.rotation.z=Math.sin(S.t*2)*.06;S.g.userData.anim(S.t);
      // magic dust trail behind the sleigh; «Хо-хо-хо» over the arena
      if(Math.random()<dt*40)spawn(pGeo.cube,pMat.spark,S.x-S.dx*1.5+rnd(-.5,.5),10.6+rnd(-.3,.3),S.z-S.dz*1.5+rnd(-.5,.5),rnd(-.5,.5),rnd(-1,.2),rnd(-.5,.5),rnd(.25,.45),{g:-1});
      if(!S.ho&&u>.3){S.ho=1;flash('🎅 Хо-хо-хо!',1,true);for(let k=0;k<3;k++)setTimeout(()=>tone(150-k*10,.22,'sawtooth',.05,300),k*260)}
      if(S.drops.length&&u>=S.drops[0]){S.drops.shift();let tx=S.x+rnd(-3,3),tz=S.z+rnd(-3,3);if(mapEdge(MP.map,MP.k,tx,tz)<1.5){const sp=randomSpot();if(sp){tx=sp[0];tz=sp[1]}}
        const gg=new THREE.Group(),m=new THREE.Mesh(giftGeo(),vcMat('gift',{roughness:.5}));m.castShadow=true;m.material=vcMat('gift',{roughness:.5});const col=pick([0x2a9a4a,0x2a5ad8,0x9a2ad8,0xe8a020]);m.scale.setScalar(.9);gg.add(m);
        const ch=new THREE.Mesh(cg('chuteG',()=>new THREE.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2.4)),cg('chute'+col,()=>new THREE.MeshStandardMaterial({color:col,roughness:.6,side:THREE.DoubleSide})));ch.position.y=2.2;ch.scale.set(1.1,.8,1.1);gg.add(ch);
        const ln=[];for(const a of [0,1.57,3.14,4.71])ln.push([new THREE.CylinderGeometry(.012,.012,1.9,3),new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a)*.5,1.25,Math.sin(a)*.5),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a)*.32,0,-Math.cos(a)*.32)),new THREE.Vector3(1,1,1))]);gg.add(new THREE.Mesh(mergeG(ln),cg('chuteL',()=>new THREE.MeshBasicMaterial({color:0xeeeeee}))));
        // a ring on the ground shows where the present will land, so players can race for it
        const rg=new THREE.Mesh(cg('giftRingG',()=>new THREE.RingGeometry(.9,1.15,28).rotateX(-Math.PI/2)),cg('giftRing',()=>new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.8,depthWrite:false})));rg.position.set(tx,.06,tz);rg.renderOrder=-1;scene.add(rg);
        scene.add(gg);S.gifts.push({m:gg,rg,x:S.x,z:S.z,x0:S.x,z0:S.z,tx,tz,y:10.2,vy:-1,t:0})}
      for(let i=S.gifts.length-1;i>=0;i--){const q=S.gifts[i];q.t+=dt;q.vy=Math.max(q.vy-9*dt,-2.6);q.y+=q.vy*dt;const k=Math.min(1,q.t/3.6);q.x=q.x0+(q.tx-q.x0)*k;q.z=q.z0+(q.tz-q.z0)*k;
        q.m.position.set(q.x+Math.sin(q.t*2.2)*.25,q.y,q.z);q.m.rotation.set(Math.sin(q.t*2.2)*.12,q.t*.8,0);q.rg.scale.setScalar(1+Math.sin(q.t*6)*.08);
        if(q.y<=.3){scene.remove(q.m);scene.remove(q.rg);S.gifts.splice(i,1);
        if(mapEdge(MP.map,MP.k,q.x,q.z)>1){spawnPick([q.x,q.z]);for(let k=0;k<14;k++)spawn(pGeo.cube,pMat.spark,q.x,.6,q.z,rnd(-4,4),rnd(3,6),rnd(-4,4),.5);tone(1200,.12,'triangle',.04,1800)}}}
      if(u>1.1&&!S.gifts.length){scene.remove(S.g);X.sl=null}}}}
function sleighBells(){for(let i=0;i<14;i++)setTimeout(()=>{tone(rnd(2000,2600),.07,'triangle',.028,rnd(1700,2300));tone(rnd(2900,3300),.05,'sine',.015,2600)},i*95+(i%2)*30)}
function xmasClear(){const X=G&&G.xm;if(!X)return;if(X.snow)scene.remove(X.snow);if(X.sl){scene.remove(X.sl.g);for(const q of X.sl.gifts){scene.remove(q.m);if(q.rg)scene.remove(q.rg)}}G.xm=null}
const flyers=[];
function ejectDriver(c){const d=c.v.driver;if(!d||d.out)return;d.out=true;const g=d.g;if(!d.home){d.home=g.position.clone();d.homeR=g.rotation.clone();d.par=g.parent}scene.attach(g);
  flyers.push({d,g,vx:c.vx*.5+rnd(-3,3),vy:rnd(13,16),vz:c.vz*.5+rnd(-3,3),sx:rnd(-8,8),sz:rnd(-8,8),t:0});if(c.player)flash('Водій вилетів!',1,true)}
function stepFlyers(dt){for(let i=flyers.length-1;i>=0;i--){const f=flyers[i];f.t+=dt;
  if(f.vy<0&&f.t>.5&&!f.d.chute.visible){f.d.chute.visible=true;f.d.chute.scale.setScalar(.1)}
  if(f.d.chute.visible){f.d.chute.scale.setScalar(Math.min(1,f.d.chute.scale.x+dt*3));f.vy=Math.max(f.vy-30*dt,-3);f.vx*=Math.exp(-dt);f.vz*=Math.exp(-dt);
    f.g.rotation.x*=Math.exp(-dt*4);f.g.rotation.z*=Math.exp(-dt*4);f.g.rotation.y+=dt*.8;f.g.position.x+=Math.sin(f.t*2)*dt*.6}
  else{f.vy-=30*dt;f.g.rotation.x+=f.sx*dt;f.g.rotation.z+=f.sz*dt}
  f.g.position.x+=f.vx*dt;f.g.position.y+=f.vy*dt;f.g.position.z+=f.vz*dt;
  for(const a of f.d.arms)a.rotation.x=f.d.chute.visible?-2.6:-1.5+Math.sin(f.t*20)*.8;
  if(f.t>7||f.g.position.y<-30){scene.remove(f.g);flyers.splice(i,1)}}}
function eliminate(c,how){G.elim.push(c);memeElim(c,how);
  let msg=how==='boom'?`${c.name} вибухнув`:how==='wreck'?(c.toyZoneLoss108?`${c.name} вибув поза зоною`:`${c.name} згорів`):`${c.name} впав`;
  if(how!=='boom'&&c.hitBy&&G.T-c.hitAt<4&&rival93(c,c.hitBy)){if(c.hitBy.kos!=null&&G.cars.includes(c.hitBy)){c.hitBy.kos++;comboHit(c.hitBy);if(c.hitBy.cos&&c.hitBy.cos.boom)boomFx(c.x,c.z,c.hitBy.cos.boom)}msg=how==='wreck'?`${c.hitBy.name} знищив ${c.name}`:`${c.hitBy.name} скинув ${c.name}`;
    if(c.hitByProp){msg+=' предметом';if(c.hitBy.player&&!G.auto){G.bonus=(G.bonus||0)+15;flash('Влучно предметом! +15',1,true);SFX.coin()}}
    if(!c.hitBy.player&&Math.random()<.5)say(c.hitBy,pick(SAY.ko));if(!c.hitBy.player&&Math.random()<.5)emote(c.hitBy,pick(['😂','😎','🤡']));if(c.hitBy.player&&!G.auto)emoOffer()}
  if(!c.player&&how!=='boom'&&Math.random()<.4)say(c,pick(how==='wreck'?SAY.wreck:SAY.fall));if(!c.player&&Math.random()<.45)emote(c,pick(['😱','😭','😡']));
  rpMark(c,how);if(how!=='boom')commKO(c,c.hitBy&&G.T-c.hitAt<4&&rival93(c,c.hitBy)?c.hitBy:null);
  feed(msg);if(G.resp){G.elim.pop();if(c.player)SFX.fall();c.resT=null;if(G.xfall)G.xfall(c);if(G.stars&&c.hs>0){const n=c.hs|0;c.hs=0;for(let i=0;i<n;i++)addStar(null,null,true);if(c.player)flash(`Втрачено ⭐${n}`,.8,true)}return}
  if(!c.player&&G.mode==='derby'&&!G.auto){const left=G.cars.filter(o=>o!==c&&o.alive&&!o.falling);if(left.length===1&&left[0].player){slowMo=1.5;slowC=c;flash('ФІНАЛ!',1.2,true)}}
  if(c.player){SFX.fall();const g=G,gh=ghostOk();setTimeout(()=>{if(G===g&&G.state!=='end'){if(gh&&G.cars.filter(o=>o.alive&&!o.falling).length>=2)ghostStart();else finish(false)}},how==='boom'||how==='wreck'?1300:900)}
  else if(G.mode==='bomb'&&G.player.alive&&!G.player.falling)G.survived++}

function comboHit(k){if(!k.player||G.auto)return;G.combo=G.T-(G.lastKo??-99)<6?(G.combo||1)+1:1;G.lastKo=G.T;
  if(G.combo>=2){flash(['','','ПОДВІЙНИЙ ТАРАН! +10','ПОТРІЙНИЙ ТАРАН! +20','НЕЗУПИННИЙ! +30','ЛЕГЕНДА! +40'][Math.min(5,G.combo)],1.1);G.bonus=(G.bonus||0)+10*(G.combo-1);SFX.goal();confetti(k.x,k.z,0xffd23f);buzz(60)}}
function bombTouch(A,B){const h=G.holder;if(!h||G.state!=='play')return;
  let to=null;if(A===h)to=B;else if(B===h)to=A;if(!to||h.passCd>0||!to.alive||to.falling)return;
  G.holder=to;to.passCd=.7;h.passCd=.3;G.bomb.parent&&G.bomb.parent.remove(G.bomb);to.v.body.add(G.bomb);G.bomb.position.set(0,to.v.top+.45,0);
  h.bombBoost=1;to.bombBoost=1.12;to.ai.target=null;
  memeAction(h,'bombpass',.8);
  if(to.player||h.player)SFX.pass();if(to.player){flash('Бомба в тебе!',.8,true);buzz(40)}
}
// Offline Bomb uses a fair draw between rounds, never a repeated automatic
// assignment while another live car is available. Passes during play do not
// affect the draw, and the fuse still counts down normally.
function bombDraw(live){
  if(G.online||(typeof NET!=='undefined'&&NET.role))return pick(live);
  const counts=G.bombDrawCounts||(G.bombDrawCounts=new Map());
  const candidates=live.filter(c=>c!==G.bombDrawLast);
  const pool=candidates.length?candidates:live;
  const fewest=Math.min(...pool.map(c=>counts.get(c)||0));
  const c=pick(pool.filter(c=>(counts.get(c)||0)===fewest));
  counts.set(c,(counts.get(c)||0)+1);G.bombDrawLast=c;
  return c
}
function giveBomb(){const live=G.cars.filter(c=>c.alive&&!c.falling);if(live.length<2)return;
  const c=bombDraw(live);G.holder=c;c.bombBoost=1.12;G.bombT=rnd(13,18)*(live.length<=2?.75:1);G.tick=0;
  c.v.body.add(G.bomb);G.bomb.position.set(0,c.v.top+.45,0);c.ai.target=null;feed(`Бомба в ${c.player?'тебе':c.name}!`);
  if(c.player)flash('Бомба в тебе!',.9,true)}
function boom(){const h=G.holder;G.holder=null;h.bombBoost=1;G.bomb.parent&&G.bomb.parent.remove(G.bomb);
  explosion(h.x,h.z);if(!wreckStart(h,h.x,h.z,h.y,h.a,h.vx,h.vz,false))h.v.paint.color.setHex(0x222222);SFX.boom();shake=.5;if(h.player)buzz(120);
  for(const o of G.cars){if(o===h||!o.alive||o.falling)continue;const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz)||1;
    if(d<7){const k=(1-d/7)*16/o.m;o.vx+=dx/d*k;o.vz+=dz/d*k;o.w+=rnd(-4,4);o.hitT=.6}}
  ejectDriver(h);h.falling=true;h.boom=true;h.vy=15;h.vx*=.3;h.vz*=.3;eliminate(h,'boom');G.nextBomb=2.2}

