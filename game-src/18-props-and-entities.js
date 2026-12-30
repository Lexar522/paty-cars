// ================= PROPS: loose objects (barrels, explosive barrels, crates, cones, tyre stacks, beach balls, toy bricks) =================
// kind: r = radius, m = mass, fr = ground friction, pop = how much a hit throws it up, bo = bounce
const PK={plane:{r:1.04,m:.29,fr:1.8,pop:.32,bo:.39},bot:{r:.67,m:.46,fr:3.1,pop:.12,bo:.22,tip:5},snowman:{r:.75,m:.4,fr:3,pop:.1,bo:.2},barrel:{r:.4,m:.5,fr:1.8,pop:.08,bo:.25},xbarrel:{r:.4,m:.5,fr:1.8,pop:.08,bo:.25},crate:{r:.55,m:.6,fr:3.4,pop:.12,bo:.2},cone:{r:.3,m:.12,fr:2.6,pop:.32,bo:.3},
  tyres:{r:.55,m:.7,fr:2.8,pop:.06,bo:.35},ball:{r:.55,m:.15,fr:.55,pop:.45,bo:.7},brick:{r:.5,m:.3,fr:3,pop:.2,bo:.3},
  duck:{r:.4,m:.12,fr:1.2,pop:.45,bo:.6},pin:{r:.26,m:.1,fr:2.2,pop:.3,bo:.4},cube:{r:.42,m:.2,fr:3,pop:.35,bo:.35},block:{r:.9,m:.9,fr:3.6,pop:.1,bo:.2},
  parked:{r:1.25,m:2.6,fr:5,pop:.02,bo:.1},cart:{r:.5,m:.2,fr:.8,pop:.22,bo:.55},
  stool:{r:.28,m:.08,fr:1.6,pop:.45,bo:.4},sofa:{r:1.05,m:1.2,fr:4.5,pop:.03,bo:.15},bean:{r:.45,m:.1,fr:1.6,pop:.5,bo:.6},cabinet:{r:.5,m:.6,fr:4,pop:.05,bo:.15},
  desk:{r:.95,m:1.1,fr:5,pop:.03,bo:.1},chair:{r:.38,m:.13,fr:.7,pop:.3,bo:.55},pc:{r:.34,m:.14,fr:3,pop:.4,bo:.3},cooler:{r:.36,m:.25,fr:2.6,pop:.2,bo:.3},plant:{r:.42,m:.3,fr:3,pop:.15,bo:.2},tree:{r:.55,m:.45,fr:3.2,pop:.08,bo:.15},copier:{r:.62,m:.8,fr:4.5,pop:.05,bo:.15},
  k_ts:{r:1.9,m:.9,fr:4,pop:.04,bo:.15},k_kt:{r:1.84,m:1.15,fr:3.6,pop:.025,bo:.12,tip:9},k_jr:{r:.9,m:.25,fr:2.4,pop:.15,bo:.3,tip:3.5},k_kb:{r:1.3,m:.6,fr:4,pop:.05,bo:.15,tip:7.5},k_mw:{r:4.55,hw:2.53,hl:3.74,m:4.2,fr:5,pop:0,bo:.04},
  k_pt:{r:1.1,m:.3,fr:3,pop:.1,bo:.25,tip:3.5},k_fb:{r:2.2,m:.5,fr:3.2,pop:.06,bo:.2},k_pm:{r:.7,m:.15,fr:2.2,pop:.2,bo:.35,tip:2.5},k_pan:{r:2.1,m:.5,fr:2,pop:.08,bo:.3},
  hay:{r:.36,m:.26,fr:3.2,pop:.34,bo:.22,tip:4.2},rbale:{r:1.02,m:.85,fr:.9,pop:.04,bo:.3}};
const PROPS={crater:[[-7,-7,'xbarrel'],[7,7,'xbarrel'],[8,-6,'barrel'],[-8,6,'barrel'],[-4.5,12.5,'crate'],[4.5,-12.5,'crate'],[12,6,'tyres'],[-12,-6,'tyres']],
  beach:[[0,4,'ball'],[-8,-6,'ball'],[10,1.5,'crate'],[-10.5,-1.5,'crate'],[3,-6,'barrel'],[-2.5,7,'cone'],[-1.8,7.6,'cone'],[6.5,-10.5,'tyres']],
  city:[[5,6.2,'cone'],[6.2,5,'cone'],[-5,-6.2,'cone'],[-6.2,-5,'cone'],[-11,-8,'xbarrel'],[11,8,'xbarrel'],[8,-8,'crate'],[-8,8,'crate'],[13,-4,'tyres'],[-13,4,'tyres'],[-3,-13,'barrel'],[3,13,'barrel']],
  bridge:[...[-1,1].flatMap(s=>[[s*4.5,s*13.4,'cone'],[s*5.0,s*14.1,'cone'],[-s*12,s*18.6,'tyres'],[s*12,s*20,'xbarrel'],[-s*4.5,s*18,'crate'],[s*4.3,s*38,'crate']])],
  toys:[[-8,4,'ball'],[8,-4,'ball'],[4.5,8,'brick'],[-4.5,-8,'brick'],[12,-8,'brick'],[-12,8,'brick'],[14,6,'brick'],[-14,-6,'brick'],
    [-11,11,'duck'],[-7.5,12,'duck'],[10,11.5,'duck'],[-15,1,'cube'],[15,-1,'cube'],[10,-12,'cube'],[-12,-11.5,'cube'],
    ...[[-4.5,4.8,1],[4.5,-4.8,-1]].flatMap(([cx,cz,d])=>[[0,-1],[-.5,0],[.5,0],[-1,1],[0,1],[1,1]].map(([a,b])=>[cx+a*.6,cz+b*.55*d,'pin']))]};
const PM={};
function propMats(){if(PM.ok)return PM;PM.ok=1;
  PM.wood=new THREE.MeshStandardMaterial({map:canvasTex(128,128,(x,w,h)=>{x.fillStyle='#9a6a38';x.fillRect(0,0,w,h);for(let i=0;i<4;i++){x.fillStyle=i%2?'#a8763f':'#8e602f';x.fillRect(0,i*32,w,30);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,i*32+30,w,2)}
    texNoise(x,w,h,2500,.12);x.strokeStyle='#5a3a1a';x.lineWidth=10;x.strokeRect(5,5,w-10,h-10);x.beginPath();x.moveTo(8,8);x.lineTo(w-8,h-8);x.stroke();x.fillStyle='#3a3a3a';for(const [a,b] of [[12,12],[w-12,12],[12,h-12],[w-12,h-12]]){x.beginPath();x.arc(a,b,3,0,7);x.fill()}}),roughness:.85});
  PM.steel=[0x2f5bd8,0x3a8a4a,0x6a6f78].map(c=>std(c,{metalness:.45,roughness:.4}));PM.rim=std(0x202024,{metalness:.5,roughness:.4});
  PM.haz=new THREE.MeshStandardMaterial({map:canvasTex(128,64,(x,w,h)=>{x.fillStyle='#d8281e';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.fillRect(0,22,w,20);x.fillStyle='#111';for(let i=-2;i<10;i++){x.beginPath();x.moveTo(i*16,42);x.lineTo(i*16+8,22);x.lineTo(i*16+16,22);x.lineTo(i*16+8,42);x.fill()}
    x.font='bold 14px sans-serif';x.fillStyle='#fff';x.textAlign='center';x.fillText('🔥',w/2,15)}),metalness:.35,roughness:.45});
  PM.cone=std(0xff6a1a,{roughness:.5});PM.white=std(0xf4f4f4,{roughness:.5});PM.rubber=std(0x1c1c20,{roughness:.9});
  PM.ball=new THREE.MeshStandardMaterial({map:canvasTex(256,128,(x,w,h)=>{const c=['#e8384a','#f7f3e8','#346fc4','#efc33d','#f7f3e8','#39a66d'];
    for(let i=0;i<6;i++){const a=i*w/6,b=(i+1)*w/6,g=x.createLinearGradient(a,0,b,0);g.addColorStop(0,'#1f22252c');g.addColorStop(.09,'#00000000');g.addColorStop(.89,'#00000000');g.addColorStop(1,'#20232838');x.fillStyle=c[i];x.fillRect(a,0,b-a+1,h);x.fillStyle=g;x.fillRect(a,0,b-a+1,h);
      x.fillStyle='#ffffff42';x.fillRect(a+2,0,.9,h)}
    for(const y of [2,h-2]){x.fillStyle='#efece3';x.fillRect(0,y-1,w,3)}
    x.fillStyle='#a5a29b';x.beginPath();x.ellipse(w*.582,h*.47,3,2,0,0,Math.PI*2);x.fill();x.fillStyle='#f0eee7';x.beginPath();x.ellipse(w*.582,h*.47,1.5,1.2,0,0,Math.PI*2);x.fill();
  }),roughness:.4});
  PM.brick=[0xff3b5c,0x4d7cff,0xffd23f,0x34d399].map(c=>std(c,{roughness:.35}));
  PM.duck=std(0xffd21a,{roughness:.3,flatShading:false});PM.beak=std(0xff7a10,{roughness:.4});PM.eye=std(0x111111,{roughness:.2});
  PM.pin=new THREE.MeshStandardMaterial({map:canvasTex(64,128,(x,w,h)=>{x.fillStyle='#f6f3ea';x.fillRect(0,0,w,h);x.fillStyle='#e0262f';x.fillRect(0,30,w,8);x.fillRect(0,44,w,8)}),roughness:.25});
  PM.cube=['#ff3b5c','#4d7cff','#34d399','#ffd23f'].map((c,i)=>new THREE.MeshStandardMaterial({map:canvasTex(128,128,(x)=>{x.fillStyle=c;x.fillRect(0,0,128,128);x.fillStyle='rgba(255,255,255,.92)';x.fillRect(14,14,100,100);
    x.fillStyle=c;x.font='bold 80px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('АБВГ'[i],64,70);x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=6;x.strokeRect(3,3,122,122)}),roughness:.5}));return PM}
function buildProp(kind,ci,map){const M=propMats(),g=new THREE.Group(),b=new THREE.Group();g.add(b);const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.castShadow=true;b.add(o);return o};
  if(kind==='barrel'||kind==='xbarrel'){b.add(drumTrim());add(cyl(.32,.32,.85,24),kind==='xbarrel'?M.haz:M.steel[ci%3],0,.43,0);for(const y of [.17,.69])add(cyl(.335,.335,.05,14),M.rim,0,y,0);add(cyl(.27,.27,.02,14),M.rim,0,.86,0);add(cyl(.05,.05,.04,8),M.rim,.15,.88,0)}
  else if(kind==='crate'){add(box(.85,.89,.85),M.wood,0,.45,0);b.add(crateFrame())}
  else if(kind==='snowman'){const sn=cg('snowM',()=>std(0xf4f8ff,{roughness:.9,flatShading:false})),bk=cg('snowBk',()=>std(0x15161a,{roughness:.6}));add(cg('snS1',()=>new THREE.SphereGeometry(.5,14,10)),sn,0,.45,0);add(cg('snS2',()=>new THREE.SphereGeometry(.36,14,10)),sn,0,1.08,0);add(cg('snS3',()=>new THREE.SphereGeometry(.26,12,9)),sn,0,1.55,0);
    const nose=add(cg('snN',()=>new THREE.ConeGeometry(.05,.26,8)),cg('snOr',()=>std(0xff7a1a)),0,1.55,.36);nose.rotation.x=Math.PI/2;for(const sx of [-1,1])add(cg('snE',()=>new THREE.SphereGeometry(.035,6,5)),bk,.09*sx,1.63,.22);for(const y of [.95,1.1,1.25])add(cg('snB',()=>new THREE.SphereGeometry(.04,6,5)),bk,0,y,.34);
    add(cyl(.2,.2,.04,14),bk,0,1.76,0);add(cyl(.14,.15,.26,14),bk,0,1.9,0);const sc=add(cg('snSc',()=>new THREE.TorusGeometry(.24,.06,6,16)),cg('snRed',()=>std(0xe8283c,{roughness:.8})),0,1.34,0);sc.rotation.x=Math.PI/2}
  else if(kind==='cone'){add(cyl(.05,.27,.72,14),M.cone,0,.4,0);add(cyl(.13,.19,.14,14),M.white,0,.42,0);add(box(.6,.06,.6),M.rubber,0,.03,0)}
  else if(kind==='tyres'){const t=cg('propTyre',()=>new THREE.TorusGeometry(.38,.16,8,16).rotateX(Math.PI/2));for(let i=0;i<3;i++){const o=add(t,M.rubber,0,.16+i*.31,0);o.rotation.y=i}}
  else if(kind==='ball'){add(cg('propBall',()=>new THREE.SphereGeometry(.55,16,12)),M.ball,0,.55,0)}
  else if(kind==='duck'){
    // Molded rubber toy: one shared vertex-colour draw, including the raised
    // wing outlines, split orange bill, glossy eye markings and swept tail.
    add(cg('duck108',()=>{const sp=(r,a,b)=>new THREE.SphereGeometry(r,a,b),M=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)),parts=[
      [sp(.34,14,10),0xffcf25,M(0,.25,0,0,0,0,1,.72,1.25)],[sp(.2,12,8),0xffdf36,M(0,.57,.20)],
      [sp(.14,8,6),0xf5bd18,M(0,.39,-.35,-.65,0,0,.72,.72,1.22)],
      [sp(.10,8,5),0xf69b21,M(0,.549,.405,0,0,0,1.13,.37,1.30)],
      [sp(.09,8,5),0xe57116,M(0,.508,.405,0,0,0,1.15,.22,1.28)]];
      for(const q of [-1,1])parts.push([sp(.15,8,5),0xf2bc1f,M(q*.282,.27,-.06,-.25,0,0,.38,.76,1.35)],
       [sp(.033,5,4),0xffef99,M(q*.100,.637,.348)],[sp(.026,5,4),0x17181a,M(q*.112,.641,.36)],[sp(.009,4,3),0xffffff,M(q*.124,.65,.377)]);
      return vcGeo(parts)}),cg('duckPaint108',()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32})),0,0,0)}
  else if(kind==='pin'){add(cg('pinG',()=>new THREE.LatheGeometry([[0,0],[.13,0],[.2,.14],[.23,.28],[.2,.44],[.12,.58],[.09,.66],[.11,.76],[.12,.84],[.08,.92],[0,.95]].map(([a,b])=>new THREE.Vector2(a,b)),14)),M.pin,0,0,0)}
  else if(kind==='cube'){add(box(.66,.66,.66),M.cube[ci%4],0,.33,0)}
  else if(kind==='block'){add(box(1.45,1.45,1.45),M.cube[ci%4],0,.725,0)}
  else if(kind==='parked'){const wreck=map==='ztown',suffix=wreck?'wreck':'',cols=wreck?[0x865848,0x596f70,0xb5ab91,0x45473c,0xa18b53,0x67724c]:[0xc0392b,0x2f6fd8,0xe8e8e8,0x2a2c30,0xf2c230,0x3a8a4a],
      bm=cg('pkCarM'+ci%6+suffix,()=>wreck?new THREE.MeshStandardMaterial({roughness:.92,map:canvasTex(128,128,c=>{
        const R=surfaceSeed('town:wreck'+ci%6);c.fillStyle='#'+cols[ci%6].toString(16).padStart(6,'0');c.fillRect(0,0,128,128);
        for(let i=0;i<195;i++){c.fillStyle=['#71452c8c','#ad744b58','#292e2558','#bcaa8a38'][i%4];c.fillRect(R()*128,R()*128,2+R()*7,1+R()*5)}
        for(let i=0;i<30;i++){const x=R()*128,y=R()*128;c.fillStyle='#4b3b2580';c.fillRect(x,y,1+R()*3,5+R()*16)}
      })}):std(cols[ci%6],{roughness:.3,metalness:.35})),gm=cg('pkCarG'+suffix,()=>std(wreck?0x39453e:0x1a2632,{roughness:wreck?.8:.1,metalness:wreck?.05:.5}));
    const ids=['cube','van','storm'].filter(i=>GLB[i]);if(ids.length){const id=ids[(ci*7+((Math.random()*5)|0))%ids.length],G0=GLB[id];
      // a real car model (same as the playable ones) scaled to a 3.9 m civilian car; glass kept dark so nobody sits inside
      const pm=cg('pkCarP'+ci%6+suffix,()=>std(cols[ci%6],{roughness:wreck?.85:.28,metalness:wreck?.1:.35,flatShading:false,envMapIntensity:wreck?.25:.8})),geo=cg('pkGlb'+id,()=>{const bb=new THREE.Box3();for(const q of G0.parts){q.geo.computeBoundingBox();bb.union(q.geo.boundingBox)}
        const k=3.9/(bb.max.z-bb.min.z),cz=(bb.max.z+bb.min.z)/2;return {k,parts:G0.parts.map(q=>({g:q.geo.clone().translate(0,0,-cz).scale(k,k,k),mat:q.mat})),wh:G0.spec.wheels.map(w=>[w[0]*k,(w[1]-cz)*k,w[2]*k,w[3]*k])}});
      for(const q of geo.parts)add(q.g,q.mat==='Glass'?gm:glbMat(q.mat,pm),0,0,0);
      for(const [wx,wz,r,ww] of geo.wh)for(const sx of [-1,1]){add(cg('pkWh'+r.toFixed(2),()=>cyl(r,r,ww,16).rotateZ(Math.PI/2)),M.rubber,wx*sx,r,wz);add(cg('pkHub'+r.toFixed(2),()=>cyl(r*.63,r*.63,.018,16).rotateZ(Math.PI/2)),M.rim,sx*(wx+ww*.49),r,wz)}}
    else{civilianDetail(add,bm,gm,wreck,ci)}}
  else if(kind==='desk'){const top=cg('ofDeskT',()=>new THREE.MeshStandardMaterial({roughness:.5,map:canvasTex(128,64,(x,w,h)=>{x.fillStyle='#d8bf96';x.fillRect(0,0,w,h);x.strokeStyle='rgba(120,80,40,.18)';for(let i=0;i<14;i++){x.beginPath();x.moveTo(0,Math.random()*h);x.bezierCurveTo(40,Math.random()*h,80,Math.random()*h,w,Math.random()*h);x.stroke()}})})),
      leg=cg('ofLeg',()=>std(0x2a2d34,{metalness:.6,roughness:.4})),scr=leg,
      gl=cg('ofScrG',()=>new THREE.MeshBasicMaterial({map:canvasTex(128,80,(x,w,h)=>{x.fillStyle='#0e1624';x.fillRect(0,0,w,h);x.fillStyle='#1e2a40';x.fillRect(0,0,w,10);
        for(let i=0;i<9;i++){x.fillStyle=pick(['#6ab0ff','#7cff9a','#ffcf6a','#ff7a8a','#c8d0e0']);x.fillRect(6+(i%3)*4,16+i*6,20+Math.random()*40,3)}x.strokeStyle='#3ad0ff';x.lineWidth=2;x.beginPath();x.moveTo(78,70);for(let i=0;i<8;i++)x.lineTo(78+i*6,70-Math.random()*40);x.stroke()})})),
      fab=cg('ofFab',()=>std(0x6a8a72,{roughness:1}));
    add(box(1.7,.42,.05),fab,0,1.0,-.43);
    add(box(1.7,.06,.85),top,0,.76,0);for(const sx of [-.78,.78])add(box(.06,.74,.75),leg,sx,.37,0);add(box(1.6,.4,.04),leg,0,.5,-.38);
    add(box(.7,.42,.04),leg,-.25,1.08,-.18);add(box(.64,.36,.01),gl,-.25,1.08,-.155);add(box(.1,.02,.14),leg,.2,.8,.12);add(box(.06,.2,.06),leg,-.25,.86,-.2);add(box(.5,.02,.16),leg,-.25,.8,.1);add(box(.32,.02,.42),top,.35,.8,-.05)}
  else if(kind==='chair'){const st=cg('ofChair'+ci%3,()=>std([0x30343c,0x3a5a8a,0x7a3a3a][ci%3],{roughness:.9})),leg=cg('ofLeg',()=>std(0x2a2d34,{metalness:.6,roughness:.4}));
    add(box(.55,.1,.55),st,0,.48,0);add(box(.5,.62,.06),leg,0,.88,-.27);add(box(.42,.5,.02),st,0,.9,-.24);for(const sx of [-.28,.28])add(box(.05,.05,.35),leg,sx,.68,-.02);add(cyl(.04,.04,.4,6),leg,0,.25,0);for(let i=0;i<5;i++){const a=i/5*Math.PI*2,o=add(box(.05,.04,.32),leg,Math.sin(a)*.14,.06,Math.cos(a)*.14);o.rotation.y=a}}
  else if(kind==='pc'){const c=cg('ofPC',()=>std(0x22252c,{roughness:.4,metalness:.3}));add(box(.24,.48,.5),c,0,.24,0);add(box(.02,.04,.04),cg('ofLED',()=>new THREE.MeshBasicMaterial({color:0x3aff8a})),.13,.4,.2);
    add(box(.6,.4,.05),c,0,.7,.05);add(box(.54,.34,.01),cg('ofScrG2',()=>new THREE.MeshStandardMaterial({color:0x10141a,emissive:0x2a8aff,roughness:.2})),0,.7,.08)}
  else if(kind==='cooler'){add(box(.42,.95,.42),cg('ofCool',()=>std(0xf0f0ec,{roughness:.4})),0,.48,0);add(cyl(.18,.18,.48,14),cg('ofBottle',()=>new THREE.MeshStandardMaterial({color:0x6ac8ff,transparent:true,opacity:.6,roughness:.05})),0,1.2,0);add(box(.08,.06,.06),cg('ofTap',()=>std(0x2f6fd8)),0,.7,.23)}
  else if(kind==='tree'){const pm=cg('ofTreePot',()=>std(0xe8e4dc,{roughness:.5})),lf=cg('ofLeaf',()=>std(0x4f9a4a,{roughness:.8,flatShading:true})),lf2=cg('ofLeaf2',()=>std(0x3a7a3a,{roughness:.8,flatShading:true}));add(cyl(.44,.36,.74,14),pm,0,.37,0);add(cyl(.05,.07,1.15,6),cg('ofTrunk',()=>std(0x6a4a30,{roughness:.9})),0,1.25,0);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2,d=i?.34:0;add(cg('ofCan',()=>new THREE.IcosahedronGeometry(.42,0)),i%2?lf:lf2,Math.sin(a)*d,(i?1.62:2.05),Math.cos(a)*d)}}
  else if(kind==='plant'){add(cyl(.26,.2,.45,12),cg('ofPot',()=>std(0x2a2c30,{roughness:.5})),0,.23,0);const lm=cg('ofLeaf',()=>std(0x4f9a4a,{roughness:.8,flatShading:true}));add(cg('ofBush',()=>new THREE.IcosahedronGeometry(.36,0)),lm,0,.72,0);add(cg('ofBush2',()=>new THREE.IcosahedronGeometry(.26,0)),lm,.12,.98,.05)}
  else if(kind==='stool'){const leg=cg('ofLeg',()=>std(0x2a2d34,{metalness:.6,roughness:.4}));add(cyl(.22,.22,.08,14),cg('ofStool',()=>std(0xb07040,{roughness:.6})),0,.78,0);add(cyl(.03,.03,.74,6),leg,0,.38,0);add(cyl(.2,.22,.03,12),leg,0,.02,0)}
  else if(kind==='sofa'){const sm=cg('ofSofa'+ci%3,()=>std([0x3a4a6a,0x6a3a4a,0x4a6a3a][ci%3],{roughness:.8}));add(box(2.2,.45,.9),sm,0,.3,0);add(box(2.2,.6,.25),sm,0,.7,-.35);for(const sx of [-1.02,1.02])add(box(.22,.55,.9),sm,sx,.45,0);
    for(const sx of [-.55,.55])add(box(1,.12,.7),cg('ofCush',()=>std(0xd8d0c0,{roughness:.9})),sx,.58,.05)}
  else if(kind==='bean'){add(cg('ofBeanG',()=>new THREE.SphereGeometry(.45,12,9).scale(1,.65,1)),cg('ofBean'+ci%4,()=>std([0xff6a3a,0xffd23f,0x3ac8ff,0xb36bff][ci%4],{roughness:.9})),0,.3,0)}
  else if(kind==='cabinet'){add(box(.8,1.2,.6),cg('ofCab',()=>std(0x8a929c,{metalness:.5,roughness:.4})),0,.6,0);for(let i=0;i<3;i++)add(box(.3,.04,.03),cg('ofCabH',()=>std(0x2a2c30)),0,.3+i*.38,.31)}
  else if(kind==='copier'){add(box(1,.9,.75),cg('ofCopy',()=>std(0xd8d8d2,{roughness:.5})),0,.45,0);add(box(.9,.06,.6),cg('ofCopyT',()=>std(0x3a3e46)),0,.93,0);add(box(.3,.02,.2),cg('ofCopyP',()=>new THREE.MeshBasicMaterial({color:0x3aff8a})),.3,.97,.25)}
  else if(kind==='cart'){
    const mm=cg('pkCartM',()=>std(0xa6acb2,{metalness:.7,roughness:.4}));
    // Lightweight open wire basket and frame. Hardware is merged by material later.
    for(const y of [.48,.63,.78,.94]){
      for(const s of [-1,1]){add(box(.026,.024,.91),mm,s*.30,y,0);add(box(.62,.024,.026),mm,0,y,s*.445)}
    }
    for(const s of [-1,1]){
      add(box(.055,.055,.94),mm,s*.30,.99,0);
      for(let i=0;i<8;i++)add(box(.025,.48,.026),mm,s*.30,.71,(i-3.5)*.117);
      for(let i=0;i<6;i++)add(box(.026,.48,.025),mm,(i-2.5)*.113,.71,s*.445);
      for(const z of [-.35,.35]){add(box(.042,.42,.045),mm,s*.25,.27,z);const wh=add(cyl(.07,.07,.045,10),M.rubber,s*.25,.075,z);wh.rotation.z=Math.PI/2}
      add(box(.04,.04,.74),mm,s*.25,.15,0);
    }
    for(let i=0;i<6;i++)add(box(.025,.025,.91),mm,(i-2.5)*.112,.48,0);
    add(box(.64,.06,.06),cg('pkCartH',()=>std(0xd83c3c)),0,1.1,-.5);
    for(const s of [-1,1])add(box(.04,.18,.04),mm,s*.30,1.03,-.47)
  }
  else if(kind==='bot'||kind==='plane')add(playPiece(kind),vcMat('paintedToys72',{roughness:.57,metalness:0,map:toyFabric72('paint'),color:0xf0e9dd,envMapIntensity:.33}),0,0,0);
  else if(kind==='hay'){// one mesh: the twine is painted into the straw texture
    add(cg('hayB',()=>box(1.2,.58,.7)),cg('hayM',()=>new THREE.MeshStandardMaterial({roughness:1,map:canvasTex(128,128,(x,w,h)=>{x.drawImage(FK.strawT.image,0,0,w,h);x.fillStyle='rgba(60,44,20,.35)';for(const u of [.25,.75])x.fillRect(u*w-3,0,7,h);x.fillStyle='#d8ccaa';for(const u of [.25,.75])x.fillRect(u*w-2,0,4,h)})})),0,.29,0)}
  else if(kind==='rbale'){add(cg('fkBale',()=>new THREE.CylinderGeometry(1,1,1.3,20,1,true).rotateZ(Math.PI/2)),FK.straw,0,1,0);add(cg('rbaleE',()=>mergeG([[new THREE.CircleGeometry(1,20),FK.MX(.65,0,0,0,Math.PI/2,0)],[new THREE.CircleGeometry(1,20),FK.MX(-.65,0,0,0,-Math.PI/2,0)]])),FK.strawEnd,0,1,0);
    add(cg('rbaleTw',()=>mergeG([[new THREE.TorusGeometry(1.01,.018,4,24).rotateY(Math.PI/2),FK.MX(-.3,0,0)],[new THREE.TorusGeometry(1.01,.018,4,24).rotateY(Math.PI/2),FK.MX(.3,0,0)]])),cg('hayTwM',()=>std(0xc8b890,{roughness:.8})),0,1,0)}
  else if(kind==='brick'){const m=M.brick[ci%4];add(box(1,.5,.5),m,0,.25,0);for(const x of [-.25,.25])for(const z of [-.12,.12])add(cyl(.09,.09,.1,10),m,x*1.5,.55,z*1.6)}
  if(kind.startsWith('k_')){const sub=new THREE.Group();kitObst(sub,kind.slice(2),1);sub.updateMatrix();for(const o of [...sub.children]){o.applyMatrix4(sub.matrix);o.castShadow=true;b.add(o)}}
  const HC={hay:[.29,.6],rbale:[1,1],plane:[.39,.31],bot:[1.05,.69],k_ts:[2.1,1.6],k_kt:[2.3,1.84],k_jr:[1.4,.8],k_kb:[2.7,1.2],k_mw:[2.185,2.53],k_pt:[2.6,.9],k_fb:[1.2,1.5],k_pm:[1.9,.6],k_pan:[.5,1.5],barrel:[.43,.33],xbarrel:[.43,.33],cone:[.36,.2],crate:[.45,.45],tyres:[.47,.47],ball:[.55,.55],brick:[.3,.3],duck:[.3,.3],pin:[.45,.2],cube:[.33,.33],block:[.725,.725],parked:[.7,.7],cart:[.55,.45],desk:[.6,.6],chair:[.55,.3],pc:[.45,.3],cooler:[.7,.25],plant:[.6,.3],tree:[1.1,.4],copier:[.5,.5],sofa:[.45,.45],bean:[.3,.3],cabinet:[.6,.3],stool:[.4,.25]}[kind]||[.4,.4];for(const o of b.children)o.position.y-=HC[0];b.position.y=HC[0];mergeStatic(b);const tiny=['chair','pc','bean','plant','cooler','cone','pin','duck','cart','stool'].includes(kind)&&MP&&MP.map==='office';b.children.forEach((o,i)=>o.castShadow=i===0&&!tiny);
  return {g,b,hc:HC[0],lr:HC[1]}}
// random layout every match: themed kinds per arena, placed away from hazards, features, cars and each other
const PPOOL={farm:['crate','barrel','tyres','crate','ball'],mill:['crate','barrel','crate','ball'],vine:['barrel','crate','barrel','crate'],moon:['crate','barrel','tyres','ball','crate','cone','xbarrel'],crater:['barrel','xbarrel','crate','tyres','barrel','crate'],beach:['ball','crate','barrel','cone','tyres','ball'],city:['cone','cone','xbarrel','crate','tyres','barrel'],
  bridge:['cone','cone','xbarrel','tyres','crate'],kitchen:['ball','duck','ball','duck','pin'],garage:['tyres','tyres','barrel','xbarrel','crate','cart','cone','cabinet'],market:['cart','cart','crate','ball','cone','crate','cart','ball'],build:['cone','cone','barrel','crate','tyres','xbarrel','cone','crate'],toys:['ball','brick','brick','duck','cube','cube'],
  grave:['crate','barrel','crate','xbarrel'],ztown:['barrel','crate','cone','xbarrel','tyres','barrel','crate'],zyard:['barrel','crate','xbarrel','tyres','crate','cone'],parking:['cone','cone','barrel','xbarrel','tyres','crate','cart'],lab:['barrel','barrel','xbarrel','xbarrel','crate','crate','cone','cart','chair','cabinet'],office:['chair','chair','pc','pc','plant','cooler','copier','crate','cabinet','bean'],soccer:['cone','cone','tyres','crate'],bomb:['barrel','xbarrel','crate','tyres','cone']};
// Distances in world units. Only queried when placing objects or choosing an exit.
// Match-local spatial index for fixed obstacle geometry. On/off state is
// deliberately not cached: windows, gates, shelves and walls can break or
// turn off during the same physics tick. Moving Toy Room clutter and tram
// colliders always remain in the original live scan.
const spatialMaps102=new WeakMap(),SPATIAL_MIN102=32,SPATIAL_COLLIDE_MIN102=60,SPATIAL_LEAF102=4,SPATIAL_EPS102=1e-8;
const spatialWallLimit102=S=>S.map==='lab'?48:S.map==='vine'?36:SPATIAL_COLLIDE_MIN102;
function spatialNode102(entries){
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(const p of entries){x0=Math.min(x0,p.x0);z0=Math.min(z0,p.z0);x1=Math.max(x1,p.x1);z1=Math.max(z1,p.z1)}
 const n={x0,z0,x1,z1};
 if(entries.length<=SPATIAL_LEAF102){n.entries=entries;return n}
 const axis=x1-x0>=z1-z0?'cx':'cz';entries.sort((a,b)=>a[axis]-b[axis]||a.i-b.i);
 const mid=entries.length>>>1;n.a=spatialNode102(entries.slice(0,mid));n.b=spatialNode102(entries.slice(mid));return n
}
function spatialIndex102(S,key){
 const list=S[key];if(!list||list.length<SPATIAL_MIN102||key==='obst'&&S.map==='toys')return null;
 let state=spatialMaps102.get(S);if(!state){state={};spatialMaps102.set(S,state)}
 let entry=state[key];if(entry&&entry.list===list&&entry.length===list.length)return entry;
 const wall=key==='walls',fixed=[],live=[];
 for(let i=0;i<list.length;i++){
  const p=list[i],r=p.r,x=wall?p.x1:p.x,z=wall?p.z1:p.z,u=wall?p.x2:x,v=wall?p.z2:z;
  // Degenerate/invalid bounds must not suppress the existing exact test.
  if((!wall&&(S.map==='toys'||p.tram))||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(u)||!Number.isFinite(v)||!Number.isFinite(r)||r<0||(wall&&x===u&&z===v)){live.push(i);continue}
  fixed.push({i,cx:(x+u)*.5,cz:(z+v)*.5,x0:Math.min(x,u)-r-SPATIAL_EPS102,z0:Math.min(z,v)-r-SPATIAL_EPS102,x1:Math.max(x,u)+r+SPATIAL_EPS102,z1:Math.max(z,v)+r+SPATIAL_EPS102})
 }
 const root=fixed.length>=SPATIAL_MIN102?spatialNode102(fixed):null;
 // In a physically dense pile, successive contacts repeatedly invalidate
 // the candidate region. Prefer the original loop there rather than
 // rebuilding a neighbourhood after almost every narrowphase correction.
 const dense=!!root&&(root.x1-root.x0)*(root.z1-root.z0)<fixed.length*8;
 entry={list,length:list.length,wall,live,root,dense};state[key]=entry;return entry
}
function spatialDistance102(q,x,z){
 const dx=x<q.x0?q.x0-x:x>q.x1?x-q.x1:0,dz=z<q.z0?q.z0-z:z>q.z1?z-q.z1:0;return dx*dx+dz*dz
}
// Exact signed minimum (not a truncated approximation). Descending the
// closer bound first usually tightens the search before reaching far limbs.
// A negative current minimum still traverses every box containing the point.
function spatialNearest102(S,key,x,z,d){
 const entry=spatialIndex102(S,key),list=S[key],wall=key==='walls';
 if(!entry?.root||!Number.isFinite(x)||!Number.isFinite(z)||Number.isNaN(d)){
  if(wall){for(const p of list)if(p.on!==false)d=Math.min(d,laneDistance(x,z,p.x1,p.z1,p.x2,p.z2)-p.r)}
  else{for(const p of list)if(p.on!==false)d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r)}return d
 }
 const metric=p=>wall?laneDistance(x,z,p.x1,p.z1,p.x2,p.z2)-p.r:Math.hypot(x-p.x,z-p.z)-p.r;
 for(const i of entry.live){const p=list[i];if(p.on!==false)d=Math.min(d,metric(p))}
 const visit=n=>{
  const limit=Math.max(0,d)+SPATIAL_EPS102;if(spatialDistance102(n,x,z)>limit*limit)return;
  if(n.entries){for(const q of n.entries){const p=list[q.i];if(p.on!==false)d=Math.min(d,metric(p))}return}
  if(spatialDistance102(n.a,x,z)<=spatialDistance102(n.b,x,z)){visit(n.a);visit(n.b)}else{visit(n.b);visit(n.a)}
 };visit(entry.root);return d
}
function spatialIds102(entry,x,z,pad,after,ids){
 ids.length=0;const r=Math.max(0,pad)+SPATIAL_EPS102,r2=r*r;
 for(const i of entry.live)if(i>after)ids.push(i);
 const visit=n=>{if(spatialDistance102(n,x,z)>r2)return;
  if(n.entries){for(const q of n.entries)if(q.i>after&&spatialDistance102(q,x,z)<=r2)ids.push(q.i);return}
  visit(n.a);visit(n.b)
 };visit(entry.root);ids.sort((a,b)=>a-b);return ids
}
function spatialNear102(S,key,x,z,pad){
 const entry=spatialIndex102(S,key);
 if(!entry?.root||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(pad))return S[key]||[];
 return spatialIds102(entry,x,z,pad,-1,[]).map(i=>entry.list[i])
}
// Collision resolution is ordered and can move a body into a later wall.
// Re-query from the first unvisited original index whenever a contact has
// moved the body; never revisit an earlier index, and never cache the pose.
// This preserves cascading translations, glass-break order and random calls.
function spatialOrdered102(S,key,body,kind){
 const entry=spatialIndex102(S,key);if(!entry?.root||entry.dense)return S[key];
 return spatialOrderedWalk102(S,key,body,kind,entry)
}
function* spatialOrderedWalk102(S,key,body,kind,entry){
 const list=entry.list,pad=()=>kind===1?body.hl+body.hw:kind===2?(body.K.hw?Math.max(body.K.hw,body.K.hl):body.r):body.r;
 let ids=[],after=-1,x=body.x,z=body.z,r=pad();
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)){yield* list;return}
 spatialIds102(entry,x,z,r,after,ids);let j=0,requeries=0;
 if(ids.length>Math.max(10,list.length*.25)){yield* list;return}
 while(j<ids.length){after=ids[j++];yield list[after];
  const p=pad();
  if(entry.length!==list.length||S[key]!==list||!Number.isFinite(body.x)||!Number.isFinite(body.z)||!Number.isFinite(p)){
   for(let i=after+1;i<S[key].length;i++)yield S[key][i];return
  }
  if(body.x!==x||body.z!==z||p!==r){
   if(++requeries>3){for(let i=after+1;i<list.length;i++)yield list[i];return}
   x=body.x;z=body.z;r=p;spatialIds102(entry,x,z,r,after,ids);j=0;
   if(ids.length>Math.max(10,(list.length-after-1)*.25)){for(let i=after+1;i<list.length;i++)yield list[i];return}
  }
 }
}
function laneDistance(x,z,ax,az,bx,bz){
  const u=bx-ax,v=bz-az,t=clamp(((x-ax)*u+(z-az)*v)/(u*u+v*v||1),0,1);
  return Math.hypot(x-ax-t*u,z-az-t*v)
}
function rampLane(r,x,z,pad){
  const u=Math.sin(r.a),v=Math.cos(r.a),dx=x-r.x,dz=z-r.z,t=dx*u+dz*v;
  return r.on!==false&&t>-4.5-pad&&t<r.len+7+pad&&Math.abs(dx*v-dz*u)<r.w*.43+pad
}
function driveRoom(S,x,z,exit,live=false){
  let d=mapEdge(S.map,S.k,x,z);
  if(S.map==='parking')d=Math.min(d,parkSolidDist111(x,z));
  if(S.map==='grave')for(const [a,b,w,h] of ZD.grave.rects)d=Math.min(d,Math.max(Math.abs(x-a)-w,Math.abs(z-b)-h));
  if(S.map==='office')d=Math.min(d,Math.max(Math.abs(x)-3,Math.abs(z)-2));
  if(S.pin)d=Math.min(d,11-z,13.6-Math.abs(x),z+20);
  if(S.walls.length>=SPATIAL_MIN102)d=spatialNearest102(S,'walls',x,z,d);else for(const w of S.walls)if(w.on!==false)d=Math.min(d,laneDistance(x,z,w.x1,w.z1,w.x2,w.z2)-w.r);
  if(S.map!=='toys'&&S.obst.length>=SPATIAL_MIN102)d=spatialNearest102(S,'obst',x,z,d);else for(const o of S.obst)if(o.on!==false)d=Math.min(d,Math.hypot(x-o.x,z-o.z)-o.r);
  for(const f of S.fires)if(f.g.visible)d=Math.min(d,Math.hypot(x-f.x,z-f.z)-f.r);
  for(const t of S.tele)if(t!==exit&&t.on)d=Math.min(d,Math.hypot(x-t.x,z-t.z)-1.2);
  for(const h of S.haz||[])if(h.on&&h.d)d=Math.min(d,h.d(x,z));
  if(S.spin&&S.spin.on!==false)d=Math.min(d,Math.hypot(x,z)-S.spin.hl);
  for(const p of S.pend)d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r);
  if(S.pin){
    for(const b of S.pin.bumps)d=Math.min(d,Math.hypot(x-b.x,z-b.z)-b.r);
    for(const b of S.pin.saucers)d=Math.min(d,Math.hypot(x-b.x,z-b.z)-1.2);
    for(const b of S.pin.slings){const u=Math.sin(b.a)*b.hl,v=Math.cos(b.a)*b.hl;
      d=Math.min(d,laneDistance(x,z,b.x-u,b.z-v,b.x+u,b.z+v)-b.hw)}
  }
  if(S.train)for(const w of S.train.wag)d=Math.min(d,Math.hypot(x-w.x,z-w.z)-w.r);
  if(S.toyBridge80)d=Math.min(d,toyBridgeClear80(S.toyBridge80,x,z));
  if(S.map==='kitchen'&&!S.props)for(const [a,b,r] of FEAT.kitchen.obst)d=Math.min(d,Math.hypot(x-a,z-b)-r);
  if(live)for(const p of S.props||[])if(!p.dead&&!p.fall&&p.y<1)d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r);
  return d
}
function startGrid(S,cars){
  const used=[];
  for(const c of cars){
    let best=null,score=-Infinity;
    // Keep the intended grid and orientation wherever the first stretch is clear.
    search:for(const radius of [0,1.6,3.2,4.8,6.4,8,10]){
      const n=radius?Math.ceil(radius*4):1;
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,x=c.x+radius*Math.sin(a),z=c.z+radius*Math.cos(a);
        if(S.map==='bridge'&&z*c.z<=0)continue;
        if(S.map==='kitchen'&&kitPiece(x,z)!==kitPiece(c.x,c.z))continue;
        let space=driveRoom(S,x,z);
        for(const p of used)space=Math.min(space,Math.hypot(p.x-x,p.z-z)-2.4);
        for(const r of S.ramps)if(rampLane(r,x,z,1.1)){
          const t=(x-r.x)*Math.sin(r.a)+(z-r.z)*Math.cos(r.a);
          if(t>-1.6&&t<r.len+1.6)space=Math.min(space,0)
        }
        if(space<1.6)continue;
        for(const turn of [0,.45,-.45,.9,-.9,1.4,-1.4,2,-2,Math.PI]){
          const dir=c.a+turn,u=Math.sin(dir),v=Math.cos(dir);
          let clear=2;
          for(const t of [1.5,3,4.5]){
            const px=x+t*u,pz=z+t*v;
            clear=Math.min(clear,driveRoom(S,px,pz));
            for(const p of used)clear=Math.min(clear,Math.hypot(px-p.x,pz-p.z)-1.45);
            if(clear<1)break
          }
          const q=Math.min(space,2.1)*3+clear*5-radius*.65-Math.abs(turn)*1.3;
          if(q>score){best=[x,z,dir];score=q}
          if(!radius&&!turn&&clear>=1.55&&space>=1.9)break search
        }
      }
      if(score>=12-radius*.65)break
    }
    if(best)place(c,...best);
    used.push(c)
  }
}
// Keep through routes clear while leaving side pockets for breakable cover.
const throughRoutes={
  grave:[[0,-35,0,35],[-34,0,34,0],[-21,-23,-15,-9],[21,23,15,9]],
  office:OFLANES,
  city:[[0,-15,0,-6.8],[0,6.8,0,15]],
  ztown:TOWN_ROAD_SEGS110.map(q=>q.slice(0,4)),
  garage:[[-19,4,19,4],[-7,-11,-7,2]],
  zyard:YARD_AISLES,
  market:[[-22,-3.75,22,-3.75],[-22,7.5,22,7.5],[0,6,0,17]],
  build:[[-13,-4.7,13,-4.7],[-2,5,3,5]],
  lab:[...LAB_RUNS,...LAB_SHIELD.map(([x,z])=>[x,z,x,z]),[-21,0,21,0],[-19.5,-15.5,19.5,-15.5],[-19.5,15.5,19.5,15.5],...[-1,1].flatMap(s=>[[s*8,-15.5,s*8,-7.2],[s*8,7.2,s*8,15.5],[s*11,-7.2,s*11,7.2],[s*21,-9,s*21,9]])],
  parking:PKLANES111,
  farm:[...[...FARM_LANES,...FARM_OUTER94].flatMap(henLaneSegs94),...henBarnDetour94('farm')],
  mill:[...MBR.map(b=>[mrx(b.z)-MRW-4,b.z,mrx(b.z)+MRW+4,b.z]),...MILL_LANES94.flatMap(henLaneSegs94),...henBarnDetour94('mill')],
  vine:[...VROWS.flatMap((z,i)=>[-1,1].map(s=>[s*vGap(i),z-2,s*vGap(i),z+2])),...VINE_LANES94.flatMap(henLaneSegs94),[-(VX+2.5),-24,-(VX+2.5),24],[VX+2.5,-24,VX+2.5,24],...henBarnDetour94('vine')],
  bridge:BRIDGE_LANES94.flatMap(x=>[[x,5.6,x,38],[x,-5.6,x,-38]])
};
function blockedLane(S,cars,x,z,r){
  if(S.map==='ztown'&&!townRoadClear110(x,z,r+.38))return true;
  if(S.map==='toys'&&toyPrintRoad108(x,z,r+.23,S.k||1))return true;
  if(S.hens&&(henBarnReserve94(S.map,x,z,r+.8)||henSolid94(S.map,x,z,r+.8)))return true;
  if(S.lab){
    if(LVENTS.some(([a,b])=>Math.hypot(a-x,b-z)<3.15+r))return true;
    if(LAB_LOOP.some(([a,b],i)=>laneDistance(x,z,a,b,...LAB_LOOP[(i+1)%4])<3.55+r))return true;
    if(Math.hypot(Math.abs(x)-8,Math.abs(z)-15.5)<3.15+r)return true;
  }
  if(isZ(S.map)&&S.map!=='ztown'&&Math.abs(Math.max(Math.abs(x),Math.abs(z))-(zHalf(S.map)-6))<1.65+r)return true;
  if(S.hens)for(const p of S.hens.pens)if(laneDistance(x,z,p.gx-p.s*8,p.gz,p.gx+p.s*2,p.gz)<2.7+r)return true;
  // The Office's loose-prop contact radius for long pickups exceeds their tyre width.
  const routeClear=S.map==='parking'?2.6:S.map==='office'||S.map==='zyard'?2.10:S.hens?1.75:1.55;
  for(const [a,b,c,d] of throughRoutes[S.map]||[])if(laneDistance(x,z,a,b,c,d)<routeClear+r)return true;
  for(const a of S.ramps)if(rampLane(a,x,z,r))return true;
  for(const c of cars)if(laneDistance(x,z,c.x,c.z,c.x+Math.sin(c.a)*4.5,c.z+Math.cos(c.a)*4.5)<1.25+r)return true;
  return false
}
function randomProps(S,mode){const key=mode==='derby'?S.map:mode,pool=PPOOL[key];if(!pool)return [];const out=[],cars=G.cars||[],zm=isZ(key),ZH=zHalf(key);
  const ok=(x,z,rr,nc)=>{if(mode==='soccer'){if(Math.abs(x)>F.W-2.2||Math.abs(z)>F.L-3||Math.hypot(x,z)<5.5||(Math.abs(z)>F.L-7&&Math.abs(x)<7))return false}
    else if(mode==='bomb'){if(Math.hypot(x,z)>RB-3.5||Math.hypot(x,z)<2.5)return false}
    else if(mapEdge(S.map,1,x,z,S.map!=='parking')<2.4+rr)return false;
    if(S.map==='parking'&&(parkSolidDist111(x,z)<rr+.35||nc!==3&&!pkPropClear112(x,z,rr+.1)))return false;
    // The broken bridge's generic bounds use noGap for obstacle avoidance; loose props must never spawn over its missing span or across the approach.
    if(key==='bridge'&&Math.abs(z)<12+rr)return false;
    if(key==='ztown'&&(tramLane(x,z,rr+1.25)||TOWN109.z.some(v=>Math.hypot(x-TOWN109.x,z-v)<TOWN109.radius+rr+1.3)))return false;
    if(zm&&FEAT[key].rects.some(r=>Math.abs(x-r[0])<r[2]+1.2+rr&&Math.abs(z-r[1])<r[3]+1.2+rr))return false;
    if(nc!==1)for(const c of cars)if(Math.hypot(c.x-x,c.z-z)<(nc===2?2.6:3.2+rr))return false;
    for(const o of S.obst)if(Math.hypot(o.x-x,o.z-z)<o.r+1.3+rr)return false;
    for(const w of S.walls){const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((x-w.x1)*ux+(z-w.z1)*uz)/L2,0,1);if(Math.hypot(x-w.x1-ux*q,z-w.z1-uz*q)<w.r+1.1+rr)return false}
    for(const f of S.fires)if(Math.hypot(f.x-x,f.z-z)<f.r+1.6+rr)return false;
    for(const t of S.tele)if(Math.hypot(t.x-x,t.z-z)<2.6+rr)return false;
    if(mode==='derby'&&blockedLane(S,cars,x,z,rr))return false;
    if(S.map==='parking'&&Math.hypot(x-PKROT111.x,z-PKROT111.z)<PKROT111.r+rr+1.05)return false;
    if(S.map==='parking'&&G.flag&&G.bases?.some(b=>Math.hypot(x-b.x,z-b.z)<3.2+rr))return false;
    if(S.pin&&driveRoom(S,x,z)<rr+1.1)return false;
    for(const p of S.pend)if(Math.abs(x-p.x0)<p.amp+2+rr&&Math.abs(z-p.z)<2.2+rr)return false;
    if(S.spin&&Math.hypot(x,z)<S.spin.hl+1.4+rr)return false;
    if(S.doors)for(const d of S.doors)if(Math.hypot(d.x-x,d.z-z)<4.6+rr)return false;
    if(S.train&&toyTrackDistance80(S.train.T,x,z)<1.7+rr)return false;
    if(S.toyBridge80&&toyBridgeClear80(S.toyBridge80,x,z)<rr+1.4)return false;
    for(let i=0;i<(nc===2&&ok.from!=null?ok.from:out.length);i++){const q=out[i];if(Math.hypot(q[0]-x,q[1]-z)<(q[3]||.7)+.8+rr)return false}return true};
  // how far a point is from the nearest wall, obstacle or edge: real things stand along walls, not in the middle of the floor
  const wallD=(x,z)=>{let d=mode==='soccer'?Math.min(F.W-Math.abs(x),F.L-Math.abs(z)):mode==='bomb'?RB-Math.hypot(x,z):mapEdge(S.map,1,x,z,1);
    if(zm)for(const r of FEAT[key].rects)d=Math.min(d,Math.max(Math.abs(x-r[0])-r[2],Math.abs(z-r[1])-r[3]));
    for(const w of S.walls){const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((x-w.x1)*ux+(z-w.z1)*uz)/L2,0,1);d=Math.min(d,Math.hypot(x-w.x1-ux*q,z-w.z1-uz*q)-w.r)}
    for(const o of S.obst)d=Math.min(d,Math.hypot(o.x-x,o.z-z)-o.r);return d};
  const spotWall=rr=>{let best=null,bs=1e9;for(let n=0;n<26;n++){const p=spot(rr);if(!p)break;const sc=Math.abs(wallD(p[0],p[1])-(2.6+rr))+Math.random()*.8;if(sc<bs){bs=sc;best=p}}return best};
  // a themed group: a line of cones parallel to the wall, a pack of barrels, a stack of crates, a row of carts...
  const GRP={cone:['line',3,5,.95],barrel:['pack',2,4,.84],xbarrel:['pack',1,2,.84],crate:['grid',2,4,1],tyres:['line',1,3,1.15],cart:['line',3,5,.95],brick:['pack',1,3,1.1],cube:['pack',2,3,.75],
    cabinet:['line',2,3,.84],chair:['pack',1,2,.9],plant:['line',1,2,1.1],cooler:['line',1,2,.75],copier:['line',1,1,1],pc:['line',1,2,.7],bean:['pack',2,3,1]};
  const group=kind=>{const g=GRP[kind]||['pack',1,1,1],rr=(PK[kind]||PK.barrel).r,nearWall=Math.random()<.75,p=nearWall?spotWall(rr):spot(rr);if(!p)return 0;
    const e=.4,gx=wallD(p[0]+e,p[1])-wallD(p[0]-e,p[1]),gz=wallD(p[0],p[1]+e)-wallD(p[0],p[1]-e),gl=Math.hypot(gx,gz)||1,ux=-gz/gl,uz=gx/gl,a0=Math.atan2(ux,uz);
    const n=ri(g[1],g[2]),d=g[3],pts=[];
    for(let i=0;i<n;i++){let ox,oz;if(g[0]==='line'){const t=(i-(n-1)/2)*d;ox=ux*t;oz=uz*t}else if(g[0]==='grid'){const c=i%2,r=i>>1,t=(c-.5)*d,v=r*d;ox=ux*t+gx/gl*v;oz=uz*t+gz/gl*v}else{const a=i/n*Math.PI*2+rnd(0,1),r=i?d*.62:0;ox=Math.sin(a)*r;oz=Math.cos(a)*r}pts.push([p[0]+ox+rnd(-.06,.06),p[1]+oz+rnd(-.06,.06)])}
    ok.from=out.length;let k=0;for(const [x,z] of pts)if(ok(x,z,rr,2)){out.push([x,z,kind,rr+.25,g[0]==='line'||kind==='crate'?a0+rnd(-.15,.15):undefined]);k++}ok.from=null;return k};
  const spot=rr=>{if(S.map==='parking'){for(let n=0;n<80;n++){const [x,z,hx,hz]=pick(PKPROP112);if(hx<=rr+.1||hz<=rr+.1)continue;const a=x+rnd(-hx+rr+.1,hx-rr-.1),b=z+rnd(-hz+rr+.1,hz-rr-.1);if(ok(a,b,rr))return [a,b]}return null}const L=zm?ZH-3:mode==='soccer'?F.W:mode==='bomb'?RB:key==='moon'?26:key==='toys'?PLAY_X:key==='kitchen'?32:key==='lab'?LX:key==='parking'?PKX:key==='office'||key==='garage'||key==='market'||key==='build'?22:S.hens?FAX-4:20;for(let n=0;n<80;n++){const x=rnd(-L,L),z=mode==='soccer'?rnd(-F.L,F.L):key==='lab'?rnd(-LZ,LZ):key==='toys'?rnd(-PLAY_Z,PLAY_Z):key==='parking'?rnd(-PKZ,PKZ):S.hens?rnd(-FAZ+3,FAZ-3):rnd(-L,L);if(ok(x,z,rr))return [x,z]}return null};
  const N=key==='office'?0:key==='kitchen'?ri(5,7):key==='lab'?ri(16,21):zm?ri(22,28):mode==='soccer'?ri(6,8):mode==='bomb'?ri(7,9):key==='toys'?ri(17,21):S.hens?ri(14,17):ri(10,13);
  if(key==='kitchen'&&mode==='derby')for(const [x,z,r,type] of FEAT.kitchen.obst){
    if(type==='fc')continue;
    const fixed=type==='mw'||type==='kt'||type==='ts';
    out.push([x,z,'k_'+type,r,fixed?0:rnd(-.5,.5)+(type==='pan'?rnd(0,6):0)]);
  }
  if(key==='toys'){
    for(const s of [-1,1]){
      const fixed=[[s*4.4*toyScale73,s*6.4*toyScale73,'plane',1.04,-s*1.22],[-s*4.4*toyScale73,s*6.4*toyScale73,'bot',.67,s>0?Math.PI:0]];
      for(const q of fixed){
        if(!G.toyCenter109){out.push(q);continue}
        const [x,z,kind,r,a]=q,sg=Math.sign(z);
        let placed=false;
        for(const dz of [0,-sg*2.7,sg*2.7,-sg*4.2,sg*4.2]){
          if(ok(x,z+dz,r)){out.push([x,z+dz,kind,r,a]);placed=true;break}
        }
        if(!placed){const p=spot(r);if(p)out.push([p[0],p[1],kind,r,a])}
      }
    }
    for(let i=0;i<6;i++){const p=spot(.9);if(p)out.push([p[0],p[1],'block',1])}
    for(let i=0,n=ri(1,2);i<n;i++){const p=spot(1.3);if(!p)continue;const d=Math.random()*Math.PI*2,c=Math.cos(d),sn=Math.sin(d);
      for(const [a,b] of [[0,-1],[-.5,0],[.5,0],[-1,1],[0,1],[1,1]]){const u=a*.6,v=b*.55;out.push([p[0]+u*c-v*sn,p[1]+u*sn+v*c,'pin',.3])}}}
  if(key==='office'){// a planned floor that changes every match: desk islands take random slots of the open-plan grid, the rest follows office logic
      const dOk=(x,z)=>ok(x,z,.75,2)&&cars.every(c=>Math.hypot(c.x-x,c.z-z)>2.6);
      const slots=shuffle([[-19.5,-6.5],[-13.5,-6.5],[-19.5,6.8],[-13.5,6.8],[19.5,-6.8],[13.5,-6.8],[19.5,6.5],[13.5,6.5],[-6.5,-8.8],[6.5,8.8],[-6.5,8.6],[6.5,-8.6]]);
      for(const [ix,iz] of slots.slice(0,ri(6,8))){const cols=Math.random()<.4?3:2,cx=(cols-1)/2;ok.from=out.length;
        for(let c=0;c<cols;c++)for(const a of [0,1]){if(Math.random()<.1)continue;const x=ix+(c-cx)*1.8,z=iz+(a?.5:-.5);if(!dOk(x,z))continue;out.push([x,z,'desk',.9,a?0:Math.PI]);
          const cz=z+(a?1.15:-1.15)+rnd(-.1,.3)*(a?1:-1);if(Math.random()<.92&&dOk(x,cz))out.push([x+rnd(-.2,.2),cz,'chair',.4,(a?Math.PI:0)+rnd(-.45,.45)])}ok.from=null}
      // print corner + water cooler at one or two of the four spots by the felt walls; filing cabinets along walls
      for(const [x,z,r] of shuffle([[-22.3,-2.5,Math.PI/2],[22.3,2.5,-Math.PI/2],[-8.6,-4.2,0],[8.6,4.2,Math.PI]]).slice(0,2)){if(ok(x,z,.6))out.push([x,z,'copier',.7,r]);const cx=x+(x<0?1.3:-1.3);if(ok(cx,z,.4))out.push([cx,z,'cooler',.4])}
      for(const row of shuffle([[[-9.6,3.85],[-8.7,3.85],[-7.8,3.85]],[[9.6,-3.85],[8.7,-3.85],[7.8,-3.85]],[[-14.4,-9.4],[-13.5,-9.4]],[[14.4,9.4],[13.5,9.4]]]).slice(0,ri(2,3)))
        for(const [x,z] of row.slice(0,ri(2,row.length)))if(ok(x,z,.45))out.push([x,z,'cabinet',.5,z>0?0:Math.PI]);
      // kitchen: coolers by the fridge, stools at the bar (some pulled out)
      for(const [x,z] of [[-22.8,18],[-21.9,18]])if(Math.random()<.8)out.push([x,z,'cooler',.4]);
      for(let i=0;i<4;i++)if(Math.random()<.85)out.push([-21.2+i*1.1+rnd(-.15,.15),13.7-rnd(0,.5),'stool',.3]);
      // lounge: three sofas around the rug, bean bags thrown about the front of it
      for(const [x,z,r] of [[-4.4,15.8,Math.PI/2],[4.4,15.8,-Math.PI/2],[0,18,Math.PI]])out.push([x,z,'sofa',1,r+rnd(-.1,.1)]);
      for(let i=0,n=ri(3,5);i<n;i++)out.push([rnd(-4.2,4.2),rnd(12.4,13.4),'bean',.5]);
      // meeting rooms: 6-8 chairs around each table, not perfectly tucked in
      for(const [cx,cz] of [[-19.8,-14.4],[19.8,14.4]]){const n=ri(6,8);for(let i=0;i<8;i++){if(i>=n&&Math.random()<.7)continue;const a=i/8*Math.PI*2,r=1+rnd(0,.12),px=cx+Math.sin(a)*2.55*r,pz=cz+Math.cos(a)*1.95*r;out.push([px,pz,'chair',.4,a+Math.PI+rnd(-.3,.3)])}}
      out.push([19.8+rnd(-.3,.3),-15.2,'chair',.4,Math.PI+rnd(-.3,.3)],[23.3,-13.6,'sofa',1,-Math.PI/2]);
      for(const [x,z] of [[-10.5,-15.9],[10.5,-15.9],[-10.5,16.7],[10.5,16.7]])if(Math.random()<.7)out.push([x+rnd(-.2,.2),z+rnd(-.2,.2),'stool',.3]);
      for(const [x,z] of [[-4.6,-4.6],[4.6,4.6],[-23.6,-8.6],[23.6,8.6],[-7.8,17.6],[7.8,17.6]])out.push([x+rnd(-.2,.2),z+rnd(-.2,.2),'tree',.6]);
      // plants: corners, doors, meeting rooms (a random half of the candidates)
      for(const [x,z] of shuffle([[-23.8,-9.3],[23.8,9.3],[-23.8,9.6],[23.8,-9.6],[-2.1,-12.3],[2.1,-12.3],[14.2,-17],[-14.2,17.3],[-24,-18.1],[24,18.1],[-16,-10.7],[16,10.7],[-24,-0.8],[24,.8]]).slice(0,ri(7,10)))if(ok(x,z,.4,1))out.push([x,z,'plant',.5])}
  if(key==='parking'){const bays=shuffle(PKBAY111.filter(b=>!b[3].startsWith('V')));let n=0;
    for(const [x,z,a] of bays){if(n>=6)break;if(ok(x,z,1.45,3)&&!out.some(q=>Math.abs(q[0]-x)<3.15&&Math.abs(q[1]-z)<4.2)){out.push([x,z,'parked',1.45,a]);n++}}
    for(const [x,z,kind,r,a] of [[-20.8,-17.5,'tyres',.65,0],[-26.7,-1.1,'cart',.5,Math.PI/2],[22,-18,'cone',.4,0],[26.3,17.4,'cart',.5,0]])if(ok(x,z,r,2))out.push([x,z,kind,r,a])}
  if(key==='ztown')for(const [x,z,a] of TOWN110_BAYS){
    if(ok(x,z,1.3))out.push([x,z,'parked',1.3,a]);
  }
  if(key==='ztown'&&G.zom){
    // Emergency debris near the stopped tram, not across the tram lanes or ramp approaches.
    for(const [x,z,kind,r] of [[9.8,37.5,'cone',.4],[10.4,39.0,'cone',.4],[10.8,42.6,'tyres',.6],[10.5,45,'crate',.65]])
      if(ok(x,z,r))out.push([x,z,kind,r])
  }
  // hay: the bale walls and round bales of the farm maps are loose props that scatter when hit
  if(S.map==='farm'){for(const z0 of [-11,11])for(let i=0;i<7;i++)for(const d of [-.36,.36])out.push([-3.75+i*1.25+rnd(-.05,.05),z0+d+rnd(-.03,.03),'hay',.36,rnd(-.06,.06)]);for(const [x,z] of [...FOBS.slice(0,4),...FNEWBALES94])out.push([x,z,'rbale',1.02,rnd(0,6)])}
  if(S.map==='mill')for(const [x,z] of [...MOBS.slice(4,6),...MNEWBALES94])out.push([x,z,'rbale',1.02,rnd(0,6)]);
  for(let i=0;i<N;){const kind=pick(pool),k=group(kind);i+=Math.max(1,k)}
  // Check hand-authored clusters and parked vehicles at their full collision radius too.
  return out.filter(([x,z,kind])=>(S.map!=='parking'||parkSolidDist111(x,z)>=(PK[kind]?.r||.7)+.35&&(kind==='parked'||pkPropClear112(x,z,(PK[kind]?.r||.7)+.1)))&&(mode!=='derby'||kind.startsWith('k_')||!blockedLane(S,cars,x,z,PK[kind]?.r||.7))).map(q=>q[4]!=null?[q[0],q[1],q[2],q[4]]:q.slice(0,3))}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1))}
function propsInit(S,list){S.props=[];S.plist=list;
  list.forEach(([x,z,kind,rot],i)=>{const K=PK[kind]||PK.barrel,{g,b,hc,lr}=buildProp(kind,i,S.map);g.position.set(x,0,z);g.rotation.y=rot!=null?rot:kind==='parked'?(Math.random()<.5?0:Math.PI)+rnd(-.08,.08):kind==='cart'?Math.PI/2:rnd(0,6);S.root.add(g);
    const p={kind,K,hc,lr,x,z,y:0,vx:0,vz:0,vy:0,r:K.r,m:K.m,g,b,spin:0,tip:0,hx:x,hz:z,dead:false,fall:false,rt:0,roll:new THREE.Quaternion()};
    if(kind==='parked'){p.lamps=[];for(const [sx,sz] of [[-.75,1.9],[.75,1.9],[-.75,-1.9],[.75,-1.9]]){const l=new THREE.Sprite(glowMat(0xffa020));l.position.set(sx,.75,sz);l.scale.setScalar(1.3);l.visible=false;g.add(l);p.lamps.push(l)}p.alarm=0}
    S.props.push(p)});if(S.train?.T.route){toyRobotInit89(S);toyRobotUpdate89(S,G?.T||0,S.k||1)}}
const _q=new THREE.Quaternion(),_ax=new THREE.Vector3();
function propKill(S,p,t){p.dead=true;p.g.visible=false;p.rt=t||12}
function propBoom(S,p){explosion(p.x,p.z);shake=Math.max(shake,.35);SFX.hit&&SFX.hit(10);propKill(S,p,15);
  for(const c of G.cars){if(!c.alive||c.falling)continue;const dx=c.x-p.x,dz=c.z-p.z,d=Math.hypot(dx,dz)||1;if(d>4.5)continue;const f=(4.5-d)/4.5;c.vx+=dx/d*f*16;c.vz+=dz/d*f*16;c.w+=(Math.random()-.5)*8*f;const by=p.lastBy&&p.lastBy!==c&&G.T-p.lastAt<6?p.lastBy:null;damage(c,22*f,by,'fire');if(by){c.hitBy=by;c.hitAt=G.T;c.hitByProp=true}if(c.player)buzz(80)}
  for(const q of S.props){if(q===p||q.dead)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;if(d>5)continue;const f=(5-d)/5*clamp(.5/q.m,.2,2.2);q.vx+=dx/d*f*14;q.vz+=dz/d*f*14;q.vy+=f*8;if(q.kind==='xbarrel'&&!q.fuse)q.fuse=.25}}
function propBreak(S,p){const m=propMats().wood;for(let i=0;i<10;i++)spawn(cg('plank',()=>new THREE.BoxGeometry(.5,.08,.14)),m,p.x+rnd(-.3,.3),.5,p.z+rnd(-.3,.3),p.vx*.4+rnd(-5,5),rnd(4,9),p.vz*.4+rnd(-5,5),rnd(.8,1.3),{g:-22});puff(p.x,.5,p.z,1.2);propKill(S,p,12)}
// Minimum translation from A to B. The microwave slides on its feet, aligned
// with the counter. The kettle has a round base. Cars use their oriented hull.
function propContact(a,b,car){
  const dx=b.x-a.x,dz=b.z-a.z,ar=car?Math.max(a.hw,a.hl)*.78:a.r;
  const special=b.K.hw||(!car&&a.K.hw)||(car&&b.kind==='k_kt');
  const radius=(special&&car?a.hw+a.hl:ar)+b.r;
  if(dx*dx+dz*dz>=radius*radius)return null;
  if(!special){
    const d=Math.hypot(dx,dz);
    return d>1e-6?[dx/d,dz/d,radius-d]:[1,0,radius];
  }
  const co=car?Math.cos(a.a):1,si=car?Math.sin(a.a):0;
  if(car&&b.K.hw){
    let best=Infinity,nx=0,nz=0;
    for(const [x,z] of [[1,0],[0,1],[co,-si],[si,co]]){
      const span=a.hw*Math.abs(co*x-si*z)+a.hl*Math.abs(si*x+co*z)+b.K.hw*Math.abs(x)+b.K.hl*Math.abs(z);
      const d=dx*x+dz*z,overlap=span-Math.abs(d);
      if(overlap<=0)return null;
      if(overlap<best){best=overlap;nx=d<0?-x:x;nz=d<0?-z:z}
    }
    return [nx,nz,best];
  }
  const flip=!car&&b.K.hw,box=car?a:flip?b.K:a.K,r=flip?ar:b.r;
  const x=dx*co-dz*si,z=dx*si+dz*co;
  let u=x-clamp(x,-box.hw,box.hw),v=z-clamp(z,-box.hl,box.hl);
  const d=Math.hypot(u,v);if(d>=r)return null;
  let depth=r-d;
  if(d>1e-6){u/=d;v/=d}
  else if(box.hw-Math.abs(x)<box.hl-Math.abs(z)){u=Math.sign(x)||1;v=0;depth=r+box.hw-Math.abs(x)}
  else{u=0;v=Math.sign(z)||1;depth=r+box.hl-Math.abs(z)}
  return [u*co+v*si,-u*si+v*co,depth];
}
function propStep(S,dt){const P=S.props,edgeOk=(x,z)=>!S.map||mapEdge(S.map,S.k,x,z,1)>-.05;
  for(const p of P){if(p.dead){if((p.rt-=dt)<=0){let near=false;for(const c of G.cars)if(c.alive&&Math.hypot(c.x-p.hx,c.z-p.hz)<(p.K.hw||p.kind==='k_kt'?p.r+c.hl+.4:3))near=true;
        if(p.K.hw||p.kind==='k_kt')for(const q of P)if(!q.dead&&!q.fall&&Math.hypot(q.x-p.hx,q.z-p.hz)<q.r+p.r)near=true;
        if(!near&&mapEdge(S.map,S.k,p.hx,p.hz,1)>1.5){Object.assign(p,{dead:false,fall:false,x:p.hx,z:p.hz,y:7,vx:0,vz:0,vy:0,tip:0,spin:0,fuse:0});p.roll.identity();p.b.rotation.set(0,0,0);p.b.position.y=p.hc;p.g.position.set(p.x,p.y,p.z);p.g.visible=true}else p.rt=1}continue}
    if(p.fuse&&(p.fuse-=dt)<=0){propBoom(S,p);continue}
    if(p.fall||p.y>1.2)continue;
    for(const c of G.cars){
      if(!c.alive||c.falling||c.y>(p.K.hw?4.37:p.kind==='k_kt'?(p.tip?3.68:4.5):.6))continue;
      const hit=propContact(c,p,true);if(!hit)continue;
      const [nx,nz,ov]=hit,mc=c.m||1.5,mr=p.m/mc,wp=mc/(mc+p.m);
      if(c.player&&parkingDerbyFeel()&&p.m>=1.2&&p.kind!=='xbarrel'&&!p.fuse&&Math.hypot(p.vx,p.vz)<1.6){
        const fx=Math.sin(c.a),fz=Math.cos(c.a);
        parkingBumperContact(c,nx,nz,(p.x-c.x)*fx+(p.z-c.z)*fz)
      }
      p.x+=nx*ov*wp;p.z+=nz*ov*wp;c.x-=nx*ov*(1-wp);c.z-=nz*ov*(1-wp);
      const rv=(c.vx-p.vx)*nx+(c.vz-p.vz)*nz;if(rv<=0)continue;
      {const cv=c.vx*nx+c.vz*nz,pv=-(p.vx*nx+p.vz*nz);if(cv>=pv){p.lastBy=c;p.lastAt=G.T}else if(pv>4&&p.m>=.3&&p.lastBy&&p.lastBy!==c&&G.T-p.lastAt<4&&G.mode!=='soccer'){c.hitBy=p.lastBy;c.hitAt=G.T;c.hitByProp=true}}// mass-based impulse: light things fly off and barely slow the car, heavy ones stop it and hardly move
      const e=.35+p.K.bo*.6,J=(1+e)*rv/(1/p.m+1/mc);p.vx+=nx*J/p.m;p.vz+=nz*J/p.m;c.vx-=nx*J/mc;c.vz-=nz*J/mc;c.w+=(Math.random()-.5)*Math.min(3,J*.4/mc);
      if(p.m>=1&&rv>8&&c.maxHp){panelImpact(c,p.x,p.z,rv);damage(c,(rv-8)*p.m*.9,null);if(c.player&&rv>13&&p.kind!=='parked'&&p.kind!=='crate')memeProp(c);if(c.player){shake=Math.max(shake,.25);buzz(40)}}
      if(!p.K.hw){
        p.spin+=(Math.random()-.5)*rv*2.4/(1+p.m*1.5);
        if(p.kind==='k_kt')p.spin=clamp(p.spin,-1.5,1.5);
      }
      if(rv>2.5)p.vy=Math.max(p.vy,rv*p.K.pop*(.8+Math.random()*.4));
      if(p.K.tip&&rv>p.K.tip&&!p.tip){
        p.tip=1e-3;p.tipY=Math.atan2(p.vx,p.vz);
        if(p.kind==='k_kt'){
          p.tipSign=nx*Math.sin(p.g.rotation.y)+nz*Math.cos(p.g.rotation.y)<0?-1:1;
          p.spin=clamp(p.spin,-1.2,1.2);
        }
      }
      if((p.kind==='barrel'||p.kind==='xbarrel'||p.kind==='cone'||p.kind==='pin'||p.kind==='plant'||p.kind==='tree'||p.kind==='cooler'||p.kind==='cabinet')&&rv>(p.kind==='cone'?2.5:p.kind==='pin'?1.6:p.kind==='plant'||p.kind==='tree'?3.2:p.kind==='cabinet'?5:6.5)&&!p.tip){p.tip=1e-3;p.tipY=Math.atan2(p.vx,p.vz)}
      if(p.kind==='pc'&&rv>6){sparks(p.x,p.z,10);if(c.player||Math.hypot(p.x-G.player.x,p.z-G.player.z)<12)SFX.crash(rv*.6,!c.player);propKill(S,p,14);break}
      if(p.kind==='cooler'&&rv>6){const wm=cg('ofDrop',()=>new THREE.MeshBasicMaterial({color:0x8ad0ff,transparent:true,opacity:.8}));for(let i=0;i<14;i++)spawn(pGeo.cube,wm,p.x,.8,p.z,rnd(-4,4),rnd(2,6),rnd(-4,4),rnd(.4,.8));if(S.oilAt&&S.oil.length<10)S.oilAt(p.x,p.z,1.4);propKill(S,p,20);break}
      if(p.kind==='parked'&&rv>2.5){
        if(!(p.alarm>0)&&Math.hypot(c.x-G.player.x,c.z-G.player.z)<16){
          SFXP.alarm();if(c.player&&rv>5)memeProp(c,'parked')
        }
        p.alarm=6
      }
      if(p.kind==='barrel'&&rv>8.5&&S.oilAt&&S.oil.length<9&&!p.spilt){p.spilt=1;S.oilAt(p.x,p.z,1.3)}
      if(p.kind==='crate'&&rv>9.5){propBreak(S,p);if(c.player)memeProp(c,'crate');break}
      if(p.kind==='hay'){if(rv>8.5){hayBurst(p.x,p.z,c,22);propKill(S,p,14);break}if(rv>3.5)hayBurst(p.x,p.z,c,4)}
      if(p.kind==='snowman'&&rv>4.5){snowBurst(p.x,p.z,c);propKill(S,p,999);break}
      if(p.kind==='xbarrel'&&rv>7.5){p.fuse=.05}
      if(rv>4&&c.player){SFX.hit(Math.min(6,rv*.5));buzz(15)}if(rv>3)puff(p.x,.4,p.z,.8)}}
  for(let i=0;i<P.length;i++){const a=P[i];if(a.dead||a.fall)continue;for(let j=i+1;j<P.length;j++){const b=P[j];if(b.dead||b.fall||Math.abs(a.y-b.y)>.9)continue;const hit=propContact(a,b,false);if(!hit)continue;
    const [nx,nz,ov]=hit,wa=b.m/(a.m+b.m),wb=a.m/(a.m+b.m);a.x-=nx*ov*wa;a.z-=nz*ov*wa;b.x+=nx*ov*wb;b.z+=nz*ov*wb;const rv=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
    if(rv>0){if(a.lastBy&&!b.lastBy||a.lastAt>(b.lastAt||-9)){b.lastBy=a.lastBy;b.lastAt=a.lastAt}else if(b.lastBy){a.lastBy=b.lastBy;a.lastAt=b.lastAt}const J=2*rv/(a.m+b.m)*.85;a.vx-=nx*J*b.m;a.vz-=nz*J*b.m;b.vx+=nx*J*a.m;b.vz+=nz*J*a.m;if(rv>8){if(a.kind==='xbarrel')a.fuse=a.fuse||.08;if(b.kind==='xbarrel')b.fuse=b.fuse||.08}
      if(rv>1.2)for(const q of [a,b])if(q.kind==='pin'&&!q.tip){q.tip=1e-3;q.tipY=Math.atan2(q.vx,q.vz);q.spin+=(Math.random()-.5)*4}}}}
  for(const p of P){if(p.dead)continue;
    p.x+=p.vx*dt;p.z+=p.vz*dt;p.vy-=25*(G&&G.grav?G.grav/30:1)*dt;p.y+=p.vy*dt;
    if(!p.fall&&p.y<=0){if(edgeOk(p.x,p.z)){p.y=0;p.vy=p.vy<-2.5?-p.vy*p.K.bo:0}else{p.fall=true}}
    if(p.fall&&p.y<(S.map==='toys'?-17:-10)){propKill(S,p,S.map==='toys'&&S.k<1?Infinity:10);continue}
    const ground=p.y<=.02&&!p.fall,fr=ground?(p.tip&&p.kind!=='cone'?p.K.fr*.45:p.K.fr):.15,k=Math.exp(-fr*dt);p.vx*=k;p.vz*=k;p.spin*=Math.exp(-(ground?3:.5)*dt);
    if(p.kind==='rbale'){const ya=p.g.rotation.y,ax=Math.cos(ya),az=-Math.sin(ya),va=p.vx*ax+p.vz*az,kk=ground?Math.exp(-6*dt):1;p.vx-=ax*va*(1-kk);p.vz-=az*va*(1-kk);p.spin*=Math.exp(-(ground?4:0)*dt)}
    // fire: explosive barrels go off, crates burn away
    if(S.fires)for(const f of S.fires)if(f.on&&Math.hypot(p.x-f.x,p.z-f.z)<f.r+.3){if(p.kind==='xbarrel'&&!p.fuse)p.fuse=.6;else if(p.kind==='crate'){propBreak(S,p);break}}
    if(p.dead)continue;
    if(p.y<1.2&&!p.fall){for(const w of (S.walls.length>=SPATIAL_MIN102&&S.walls.length>=spatialWallLimit102(S)?spatialOrdered102(S,'walls',p,2):S.walls)){if(!w.on)continue;const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((p.x-w.x1)*ux+(p.z-w.z1)*uz)/L2,0,1),qx=w.x1+ux*q,qz=w.z1+uz*q,dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz)||1,R=w.r+(p.K.hw?(Math.abs(ux)>Math.abs(uz)?p.K.hl:p.K.hw):p.r);
        if(d<R&&w.glass&&p.m>=.25&&-(p.vx*dx+p.vz*dz)/d>w.th*.85){glassBreak(S,w,p.vx,p.vz,Math.hypot(p.x-G.player.x,p.z-G.player.z)<12);continue}
        if(d<R){const nx=dx/d,nz=dz/d;p.x=qx+nx*R;p.z=qz+nz*R;const vn=p.vx*nx+p.vz*nz;if(vn<0){p.vx-=(1+p.K.bo)*vn*nx;p.vz-=(1+p.K.bo)*vn*nz}}}
      for(const o of (S.map!=='toys'&&S.obst.length>=SPATIAL_COLLIDE_MIN102?spatialOrdered102(S,'obst',p,0):S.obst)){if(o.on===false)continue;const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||1,R=o.r+p.r;if(d<R){const nx=dx/d,nz=dz/d;p.x=o.x+nx*R;p.z=o.z+nz*R;const vn=p.vx*nx+(p.vz-(o.tram?o.vz:0))*nz;if(vn<0){p.vx-=(1+p.K.bo)*vn*nx;p.vz-=(1+p.K.bo)*vn*nz}}}}
    if(p.y<1.2&&!p.fall){const bnc=(nx,nz)=>{const vn=p.vx*nx+p.vz*nz;if(vn<0){p.vx-=(1+p.K.bo)*vn*nx;p.vz-=(1+p.K.bo)*vn*nz}};
      if(G.mode==='bomb'){const R=G.Rw-p.r-.25,d=Math.hypot(p.x,p.z)||1;if(d>R){p.x*=R/d;p.z*=R/d;bnc(-p.x/R,-p.z/R)}}
      else if(G.mode==='soccer'){const X=F.W-p.r-.2,Z=F.L-p.r-.2;if(p.x>X){p.x=X;bnc(-1,0)}if(p.x<-X){p.x=-X;bnc(1,0)}if(p.z>Z){p.z=Z;bnc(0,-1)}if(p.z<-Z){p.z=-Z;bnc(0,1)}
        const b=G.ball;if(b&&b.y<1.6){const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz)||1,R=p.r+b.r;if(d<R){const nx=dx/d,nz=dz/d,ov=R-d,tm=p.m+b.mass;p.x+=nx*ov*b.mass/tm;p.z+=nz*ov*b.mass/tm;b.x-=nx*ov*p.m/tm;b.z-=nz*ov*p.m/tm;
          const rv=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz;if(rv>0){const J=2*rv/tm*.8;p.vx+=nx*J*b.mass;p.vz+=nz*J*b.mass;b.vx-=nx*J*p.m;b.vz-=nz*J*p.m;if(p.kind==='pin'||p.kind==='cone')if(!p.tip&&rv>2){p.tip=1e-3;p.tipY=Math.atan2(p.vx,p.vz)}}}}}}
    // look: position, yaw spin, tipping over, rolling, tumbling in the air
    if(p.lamps){if(p.alarm>0){p.alarm-=dt;const on=(G.T*3%1)<.5;for(const l of p.lamps)l.visible=on;if(on&&(G.T*3%1)<dt*3&&Math.hypot(p.x-G.player.x,p.z-G.player.z)<14)SFXP.alarm()}else if(p.lamps[0].visible)for(const l of p.lamps)l.visible=false}
    const sp=Math.hypot(p.vx,p.vz);p.g.position.set(p.x,p.y,p.z);p.g.rotation.y+=p.spin*dt;
    if(p.tip&&p.tip<1)p.tip=Math.min(1,p.tip+dt*5);
    if(p.K.hw){p.g.rotation.y=0;p.b.rotation.set(0,0,0);continue}
    if(p.kind==='k_kt'&&!p.tip){p.b.rotation.set(0,0,0);continue}
    if(p.kind==='k_kt'&&p.tip){
      // Rotate around the handle axis. Support the actual base rim at every angle.
      const a=p.tip*Math.PI/2;p.b.rotation.set(a*p.tipSign,0,0);
      p.b.position.y=p.hc*Math.cos(a)+p.lr*Math.sin(a);continue;
    }
    if(p.kind==='ball'||(p.tip&&p.kind!=='cone')){if(sp>.05){_ax.set(p.vz,0,-p.vx).normalize();const inv=p.g.quaternion.clone().invert();_ax.applyQuaternion(inv);_q.setFromAxisAngle(_ax,sp/p.r*dt*(p.kind==='ball'?1:.6));p.roll.premultiply(_q)}}
    if(p.kind==='rbale'){const ya=p.g.rotation.y;p.b.rotation.x+=(p.vx*Math.sin(ya)+p.vz*Math.cos(ya))*dt}
    else if(p.kind==='ball')p.b.quaternion.copy(p.roll);
    else if(p.tip){const e=p.tip*Math.PI/2;p.b.rotation.set(0,0,e);p.b.position.y=p.hc+(p.lr-p.hc)*p.tip;if(p.kind!=='cone'){p.b.quaternion.premultiply(p.roll)}}
    else if(!ground){p.b.rotation.x+=dt*p.spin*.6;p.b.rotation.z+=dt*sp*.4}else{p.b.rotation.x*=Math.exp(-dt*12);p.b.rotation.z*=Math.exp(-dt*12)}}}

// Match time keeps the visible patrol and its hit box together, including after a pause.
const GRAVE_COUNT=28;
function gravePath(i,t,q){
  const a=t*(.24+.022*(i%4))+i*2.39,s=Math.sin(a),c=Math.cos(a);
  if(i>=24){
    const u=t*.37+(i-24)*Math.PI/2,r=4.4+.68*Math.sin(a*2);
    q.x=r*Math.sin(u);q.z=r*Math.cos(u);q.a=u+Math.PI/2
  }else{
    const [x,z,b,d]=churchWalk[i%12],side=i<12?1:-1,u=.5+.5*s;
    q.x=side*(x+(b-x)*u);q.z=side*(z+(d-z)*u);
    q.a=Math.atan2(side*(b-x)*c,side*(d-z)*c)
  }
  return q
}
function graveHits(S){
  const t=G.T;
  for(let i=0;i<S.walkers.length;i++){
    const q=gravePath(i,t,S.walkers[i]);
    if(G.state!=='play'||(q.until&&t<q.until+.6)||mapEdge('grave',S.k,q.x,q.z)<.35)continue;
    for(const c of G.cars){
      if(!c.alive||c.falling||c.y>1.45||c.vx*c.vx+c.vz*c.vz<2.25)continue;
      const x=q.x-c.x,z=q.z-c.z;
      if(x*x+z*z>25)continue;
      const sn=Math.sin(c.a),cs=Math.cos(c.a);
      if(Math.abs(x*cs-z*sn)>c.hw+.28||Math.abs(x*sn+z*cs)>c.hl+.28)continue;
      q.until=t+5;
      const bone=cg('graveBone',()=>new THREE.MeshBasicMaterial({color:0xe4ddbb}));
      for(let j=0;j<10;j++){
        const geo=j===0?cg('graveSkull',()=>new THREE.DodecahedronGeometry(.31,0)):box(.12,j%2?.54:.38,.13);
        spawn(geo,bone,q.x,j?rnd(.45,1.7):2,q.z,c.vx*.34+rnd(-3,3),rnd(3,7),c.vz*.34+rnd(-3,3),rnd(1.05,1.8))
      }
      if(c.player){SFX.hit(7);buzz(12)}
      break
    }
  }
}

function mapStep(dt){ // after cars moved, before/after collisions
  const S=MP,k=S.k;
  if(S.walkers)graveHits(S);
  for(const c of G.cars){if(!c.alive||c.falling)continue;
    if(c.air||c.onRamp||S.ramps.length)rampStep(c,dt,c.rampPrev77);
    if(S.ramps.length){const q=c.rampSafe77||(c.rampSafe77={});q.x=c.x;q.z=c.z;q.a=c.a}
    // in the air: low barriers are jumped over, but tall solid walls (buildings, map boundary) still stop the car
    if(c.y>.6&&!c.leaf){if(S.tram&&c.y<2.45){const T=S.tram;circleHit(c,{x:TOWN_TRAM.x,z:clamp(c.z,T.z-TOWN_TRAM.half,T.z+TOWN_TRAM.half),r:TOWN_TRAM.r},0,T.v,.28)}for(const w of (S.walls.length>=SPATIAL_MIN102&&S.walls.length>=spatialWallLimit102(S)?spatialOrdered102(S,'walls',c,1):S.walls))if(w.on&&w.solid&&(!w.deck||c.y<w.deck-.02)){const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((c.x-w.x1)*ux+(c.z-w.z1)*uz)/L2,0,1);WP.x=w.x1+ux*q;WP.z=w.z1+uz*q;WP.r=w.r;circleHit(c,WP,0,0,.35)}continue}
    // teleports
    if(c.tpCd<=0)for(let i=0;i<S.tele.length;i++){const a=S.tele[i];if(!a.on)continue;if(Math.hypot(c.x-a.x,c.z-a.z)<(S.map==='grave'?1.85:1.2)){const b=S.tele[i^1];if(!b||!b.on)break;
      const sp=Math.hypot(c.vx,c.vz)||1;for(let n=0;n<12;n++){spawn(pGeo.cube,pMat.spark,c.x,.8,c.z,rnd(-5,5),rnd(2,6),rnd(-5,5),.5)}
      {// safe exit: keep the travel direction if there is room ahead, otherwise turn toward the open side (never straight off an edge)
        const d0=Math.atan2(c.vx,c.vz);let best=null,bs=-1e9;for(const o of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,Math.PI]){const d=d0+o,ex=Math.sin(d),ez=Math.cos(d);
          let m=3.2;
          for(const t of [1.9,3.3,4.7]){
            const x=b.x+ex*t,z=b.z+ez*t;
            m=Math.min(m,driveRoom(S,x,z,b,true));
            for(const other of G.cars)if(other!==c&&other.alive)m=Math.min(m,Math.hypot(x-other.x,z-other.z)-1.4)
          }
          const sc=Math.min(m,3.2)*10-Math.abs(o);if(sc>bs){bs=sc;best=d}}
        const ex=Math.sin(best),ez=Math.cos(best),sp2=Math.min(sp,9);c.x=b.x+ex*1.9;c.z=b.z+ez*1.9;c.vx=ex*sp2;c.vz=ez*sp2;c.a=best;c.w=0}c.tpCd=1.3;for(let n=0;n<12;n++)spawn(pGeo.cube,pMat.spark,b.x,.8,b.z,rnd(-5,5),rnd(2,6),rnd(-5,5),.5);
      if(c.player){SFX.pass();buzz(20)}break}}
    // fire
    for(const f of S.fires)if(f.on&&Math.hypot(c.x-f.x,c.z-f.z)<f.r+.4){damage(c,32*dt,null,'fire');c.burnT=.6}
    // obstacles
    for(const o of (S.map!=='toys'&&S.obst.length>=SPATIAL_COLLIDE_MIN102?spatialOrdered102(S,'obst',c,1):S.obst))if(o.on&&!o.tram)circleHit(c,o,0,0,.4);
    if(S.tram){const T=S.tram;circleHit(c,{x:TOWN_TRAM.x,z:clamp(c.z,T.z-TOWN_TRAM.half,T.z+TOWN_TRAM.half),r:TOWN_TRAM.r},0,T.v,.28)}
    for(const w of (S.walls.length>=SPATIAL_MIN102&&S.walls.length>=spatialWallLimit102(S)?spatialOrdered102(S,'walls',c,1):S.walls))if(w.on){
      if(w.rail&&(Math.abs(c.x-w.x1)>9||Math.abs(c.z-w.z1)>9))continue;
      const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz,q=clamp(((c.x-w.x1)*ux+(c.z-w.z1)*uz)/L2,0,1);WP.x=w.x1+ux*q;WP.z=w.z1+uz*q;WP.r=w.r;
      if(w.curb){const dx=WP.x-c.x,dz=WP.z-c.z,d=Math.hypot(dx,dz)||1;if(d<c.hl+1&&(c.vx*dx+c.vz*dz)/d>12.5)continue}
      const v0x=c.vx,v0z=c.vz,hv=circleHit(c,WP,0,0,.35);
      if(w.glass&&hv>2){if(hv>w.th){const near=c.player||(G.player&&Math.hypot(G.player.x-c.x,G.player.z-c.z)<14);glassBreak(S,w,v0x,v0z,near);c.vx=v0x*.8;c.vz=v0z*.8;if(c.player)buzz(40);continue}else if(hv>w.th*.5)glassCrack(S,w)}
      if(w.shelf&&hv>5.5&&!w.shelf.fall)shelfFall(S,w.shelf,c,v0x,v0z);
      if(w.rack&&!w.rack.dead&&hv>7.5)rackBlow(S,w.rack,c);
      if(w.tube&&!w.tube.dead&&hv>8){tubeBreak(S,w.tube,c,v0x,v0z);c.vx=v0x*.7;c.vz=v0z*.7;continue}
      if(w.bar&&hv>8.5){w.brk=15;w.on=false;sparks(WP.x,WP.z,12);SFX.crash(hv,!c.player);for(let i=0;i<8;i++)spawn(pGeo.cube,pMat.spark,WP.x,1,WP.z,rnd(-5,5),rnd(3,7),rnd(-5,5),rnd(.4,.8));if(c.player)flash('Шлагбаум зламано!',1,true)}
      if(hv>6&&c.player){SFX.hit(6);shake=.12}}
    if(S.oil){let o=!!S.wet;if(!o)for(const q of S.oil)if(q.by!==c&&Math.hypot(c.x-q.x,c.z-q.z)<q.r){o=true;break}c.oil=o;if(o&&c.slip>3&&Math.random()<dt*10)puff(c.x,.2,c.z,.5,true)}
    if(S.peels&&!c.air&&!(c.spinT>0))for(let i=S.peels.length-1;i>=0;i--){const q=S.peels[i];if((q.by===c&&G.T-q.t<1.2)||Math.hypot(c.x-q.x,c.z-q.z)>c.hw+.55)continue;
      q.m.parent&&q.m.parent.remove(q.m);S.peels.splice(i,1);if(c.shieldT>0)continue;c.spinT=1.5;c.spinD=Math.random()<.5?-1:1;c.hitBy=q.by;c.hitAt=G.T;SFXF.slip(!c.player);
      if(c.player){flash('🍌 Ой!',.8,true);buzz(30);shake=.2}else if(q.by&&q.by.player)flash('🍌 Влучив шкіркою!',.8,true)}
    if(S.tow)parkMechHit(S,c);
    if(S.train)for(const w of S.train.wag){const v=circleHit(c,w,w.vx,w.vz,.7);if(v>2){c.hitBy=w;c.hitAt=G.T;damage(c,v*.5,w)}}
    for(const p of S.pend){const v=circleHit(c,p,p.vx,0,.6);if(v>2){c.hitBy=p;c.hitAt=G.T;c.vx+=Math.sign(p.vx)*3;damage(c,v*.6,p)}}
    // pickups
    for(let i=S.picks.length-1;i>=0;i--){const p=S.picks[i];if(Math.hypot(c.x-p.x,c.z-p.z)<1.4){takePick(c,p);scene.remove(p.g);S.picks.splice(i,1)}}
  }
  if(S.props&&S.props.length&&!(typeof NET!=='undefined'&&NET.role==='client'))propStep(S,dt);
  if(S.pin)pinStep(dt);
  if(S.spin){const s=S.spin;s.w=s.wNow;for(const c of G.cars)if(c.alive&&!c.falling&&c.y<.6){const v0x=c.vx,v0z=c.vz;carCar(s,c);s.x=s.z=0;s.vx=s.vz=0;s.w=s.wNow;
      // hub post: solid core
      {const d=Math.hypot(c.x,c.z)||1,R=.75+c.hw;if(d<R){c.x=c.x/d*R;c.z=c.z/d*R;const vn=c.vx*c.x/d+c.vz*c.z/d;if(vn<0){c.vx-=1.5*vn*c.x/d;c.vz-=1.5*vn*c.z/d}}}
      const dv=Math.hypot(c.vx-v0x,c.vz-v0z);if(dv>2.5){c.hitBy=s;c.hitAt=G.T;c.hitByProp=false;c.hitT=Math.max(c.hitT,.35);if(dv>6){damage(c,(dv-6)*1.6,null);sparks(c.x,c.z,Math.min(10,dv|0));if(c.player){SFX.crash(dv);shake=Math.min(.35,dv*.03);buzz(dv>10?32:14)}}}}}
  if(S.ball){const b=S.ball;for(const c of G.cars)if(c.alive&&!c.falling)ballCar(c,b);
    b.x+=b.vx*dt;b.z+=b.vz*dt;const kk=Math.exp(-.35*dt);b.vx*=kk;b.vz*=kk;b.vy-=28*dt;b.y+=b.vy*dt;if(b.y<b.r){b.y=b.r;b.vy=b.vy<-2?-b.vy*.5:0}
    const e=mapEdge(S.map,k,b.x,b.z);if(e<b.r){const g=edgeGrad(b.x,b.z);b.x+=g[0]*(b.r-e);b.z+=g[1]*(b.r-e);const vn=b.vx*g[0]+b.vz*g[1];if(vn<0){b.vx-=1.8*vn*g[0];b.vz-=1.8*vn*g[1]}}}
}

// pinball extras: kicker saucers hold a car for a moment and shoot it back into play; rollover lanes light up, all three lit = bumper frenzy
function pinExtras(dt){const P=MP.pin;if(!P.saucers)return;
  for(const s of P.saucers){s.cd-=dt;
    if(s.car){const c=s.car;if(!c.alive||c.falling){s.car=null;continue}s.t-=dt;c.x+=(s.x-c.x)*Math.min(1,dt*12);c.z+=(s.z-c.z)*Math.min(1,dt*12);c.vx*=.5;c.vz*=.5;c.w=6;
      if(s.t<=0){const tx=rnd(-3,3)-s.x,tz=rnd(4,8)-s.z,l=Math.hypot(tx,tz)||1;c.vx=tx/l*19;c.vz=tz/l*19;c.w=rnd(-4,4);c.hitT=.35;c.scT=G.T+1.6;s.car=null;s.cd=1;s.flash=.4;
        SFX.tick();sparks(s.x,s.z,14);if(c.player){shake=.25;buzz(30)}}}
    else if(s.cd<=0)for(const c of G.cars)if(c.alive&&!c.falling&&!(c.scT>G.T)&&Math.hypot(c.x-s.x,c.z-s.z)<1.05){s.car=c;s.t=.75;SFX.tick();break}
    s.flash-=dt;const on=!!s.car,fl=Math.max(0,s.flash)/.4;s.ringM.emissiveIntensity=on?2+Math.sin(G.T*30):.4+fl*2;s.gl.scale.setScalar(on?3.4:2.2+fl*2)}
  let all=true;for(const L of P.lanes){if(!L.on&&(G.cars.some(c=>c.alive&&!c.falling&&Math.abs(c.x-L.x)<1&&Math.abs(c.z-L.z)<1)||
    P.ball.st==='play'&&Math.hypot(P.ball.x-L.x,P.ball.z-L.z)<1.07||
    P.mb?.balls.some(b=>b.t>=0&&Math.hypot(b.x-L.x,b.z-L.z)<1.25))){L.on=1;SFX.tick()}if(!L.on)all=false;
    L.m.emissiveIntensity=L.on?1.6+Math.sin(G.T*10)*.4:.15}
  if(all){P.points+=1500;for(const L of P.lanes)L.on=0;for(const b of P.bumps)b.flash=.6;P.frenzy=4;if(feed)feed('🎰 Усі лінії! Бампери скажені');}
  if(P.frenzy>0){P.frenzy-=dt;for(const b of P.bumps)if(b.flash<.1&&Math.random()<dt*3)b.flash=.25}}
function pinStep(dt){const P=MP.pin,gap=pbGap(MP.k);P.gap=gap;
  // flippers: flick up when a car is near the tip, or now and then
  for(const f of P.flips){f.px=f.sx*(gap+.35);f.pz=PB.bot-1.2;f.t-=dt;
    const tipx=f.px+Math.sin(f.ang)*3.4,tipz=f.pz+Math.cos(f.ang)*3.4;
    const nearBall=P.ball.st==='play'&&Math.hypot(P.ball.x-tipx,P.ball.z-tipz)<2.8||
      P.mb?.balls.some(b=>b.t>=0&&Math.hypot(b.x-tipx,b.z-tipz)<2.8);
    if(f.st===0&&f.t<=0&&(nearBall||G.cars.some(c=>c.alive&&!c.falling&&Math.hypot(c.x-tipx,c.z-tipz)<3.2)||f.t<-2.2)){f.st=1;f.hold=.25}
    let target=f.st?f.up:f.rest,old=f.ang,sp=f.st?16:7;f.ang+=clamp(wrap(target-f.ang),-sp*dt,sp*dt);
    if(f.st&&Math.abs(wrap(f.up-f.ang))<.01){f.hold-=dt;if(f.hold<=0){f.st=0;f.t=rnd(.4,1.2)}}
    f.w=wrap(f.ang-old)/dt;f.a=f.ang;f.x=f.px+Math.sin(f.ang)*f.hl;f.z=f.pz+Math.cos(f.ang)*f.hl;
    // linear velocity of the flipper centre from its rotation about the pivot
    f.vx=f.w*(f.z-f.pz);f.vz=-f.w*(f.x-f.px);
    for(const c of G.cars)if(c.alive&&!c.falling&&c.y<.6){const bx=c.vx,bz=c.vz;carCar(f,c);
      if(Math.hypot(c.vx-bx,c.vz-bz)>.5&&f.st){const d=Math.hypot(c.x-f.px,c.z-f.pz)||1;c.vx+=0;c.vz-=6+Math.abs(f.w)*.5;c.hitT=.6}}
    f.x=f.px+Math.sin(f.ang)*f.hl;f.z=f.pz+Math.cos(f.ang)*f.hl}
  for(const c of G.cars){if(!c.alive||c.falling)continue;
    // table walls (sides, top, funnels)
    let best=0,bp=null,bn=null;const fn=[];
    fn.push([1,0,PB.W],[-1,0,PB.W],[0,-1,-PB.top]);
    for(const sx of [-1,1]){const dx=sx*gap-sx*PB.W,dz=PB.bot-PB.fz,l=Math.hypot(dx,dz);let nx=dz/l*sx,nz=Math.abs(dx)/l;const off=nx*sx*PB.W+nz*PB.fz;fn.push([nx,nz,off])}
    for(const [nx,nz,off] of fn){best=0;bp=null;for(const p of corners(c)){const pen=p[0]*nx+p[1]*nz-off;if(pen>best){best=pen;bp=p}}if(bp)wallHit(c,bp[0],bp[1],-nx,-nz,best,.6)}
    // pop bumpers
    for(const b of P.bumps){const v=circleHit(c,b,0,0,.9);if(v>0||Math.hypot(c.x-b.x,c.z-b.z)<b.r+Math.min(c.hw,c.hl)+.05){const dx=c.x-b.x,dz=c.z-b.z,d=Math.hypot(dx,dz)||1;
      if((b.flash<=.05||P.frenzy>0)&&!(c.pbT>G.T)){let kx=dx/d,kz=dz/d;const ox=c.x,oz=c.z+2,ol=Math.hypot(ox,oz)||1;if(Math.abs(b.x)<5&&Math.abs(b.z)<6){kx=kx*.55+ox/ol*.45;kz=kz*.55+oz/ol*.45;const kl=Math.hypot(kx,kz)||1;kx/=kl;kz/=kl}const kick=P.frenzy>0?16:12;c.vx+=kx*kick;c.vz+=kz*kick;c.w+=rnd(-2,2);c.hitT=Math.max(c.hitT||0,.35);c.pbT=G.T+.7;c.hitBy=b;c.hitAt=G.T;P.points+=b.points;b.flash=.25;SFX.tick();if(c.player){SFX.hit(10);shake=.2;buzz(20)}sparks(b.x+dx/d*b.r,b.z+dz/d*b.r,8)}}}
    for(const sl of P.slings){const bx=c.vx,bz=c.vz;carCar(sl,c);sl.x=sl.g.position.x;sl.z=sl.g.position.z;sl.vx=sl.vz=sl.w=0;
      if(Math.hypot(c.vx-bx,c.vz-bz)>.3&&sl.flash<=0){c.vx+=-Math.sign(sl.x)*9;c.vz-=10;c.hitT=.5;sl.flash=.2;SFX.tick();if(c.player)shake=.15}}
  }
  for(const b of P.bumps)b.flash-=dt;for(const sl of P.slings)sl.flash-=dt;
  pinExtras(dt);
  pinBall(dt,gap);
  pinMbStep(MP,dt,gap);
  // drop targets along the side walls: knock them all down for a burst
  for(const t of P.targets){t.flash-=dt;if(t.down)continue;
    const hit=G.cars.some(c=>c.alive&&!c.falling&&Math.abs(c.z-t.z)<1.3&&Math.abs(c.x-t.x)<1.6)||(P.ball.st==='play'&&Math.abs(P.ball.z-t.z)<1.3&&Math.abs(P.ball.x-t.x)<1.4);
    if(hit){P.points+=250;t.down=1;t.flash=.3;SFX.tick();sparks(t.x,t.z,6)}}
  for(const sx of [-1,1]){const set=P.targets.filter(t=>t.sx===sx);
    if(set.every(t=>t.down)){if(!P.tReset[sx])pinLit(MP,sx);P.tReset[sx]+=dt;if(P.tReset[sx]>2.5){P.tReset[sx]=0;for(const t of set){t.down=0;t.flash=.4}}}}
}
function pinBall(dt,gap){const P=MP.pin,B=P.ball;
  if(B.st==='lane'){
    B.t+=dt;B.vx=B.vz=0;
    if(B.t<0){B.x=15.55;B.z=18+.8*clamp(1+B.t/2.5,0,1);B.y=.9;return}
    const travel=26*B.t;
    if(travel<34.05){B.x=15.55;B.z=18.8-travel;B.y=.9;return}
    const angle=Math.min(Math.PI*.61,(travel-34.05)/3.4);
    Object.assign(B,pinCurve(angle));
    if(angle>=Math.PI*.61){B.st='play';B.vx=-15*Math.sin(angle);B.vz=-15*Math.cos(angle);SFX.tick()}
    return
  }
  B.vz+=3.2*dt;B.x+=B.vx*dt;B.z+=B.vz*dt;const r=B.r;
  const refl=(nx,nz,pen,k)=>{B.x+=nx*pen;B.z+=nz*pen;const vn=B.vx*nx+B.vz*nz;if(vn<0){B.vx-=(1+(k||.9))*vn*nx;B.vz-=(1+(k||.9))*vn*nz}};
  if(B.x>PB.W-r)refl(-1,0,B.x-(PB.W-r));if(B.x<-PB.W+r)refl(1,0,-PB.W+r-B.x);if(B.z<PB.top+r)refl(0,1,PB.top+r-B.z);
  for(const sx of [-1,1]){const dx=sx*gap-sx*PB.W,dz=PB.bot-PB.fz,l=Math.hypot(dx,dz);const nx=dz/l*sx,nz=Math.abs(dx)/l,off=nx*sx*PB.W+nz*PB.fz;
    if(B.z>PB.fz-1){const pen=B.x*nx+B.z*nz-off+r;if(pen>0&&Math.abs(B.x)>gap-.2)refl(-nx,-nz,pen)}}
  for(const b of P.bumps){const dx=B.x-b.x,dz=B.z-b.z,d=Math.hypot(dx,dz)||1;if(d<b.r+r){refl(dx/d,dz/d,b.r+r-d,1);const sp=Math.hypot(B.vx,B.vz)||1,ns=Math.max(sp,13);B.vx*=ns/sp;B.vz*=ns/sp;P.points+=b.points;b.flash=.25;SFX.tick()}}
  for(const f of P.flips){const ex=f.px+Math.sin(f.ang)*4.2,ez=f.pz+Math.cos(f.ang)*4.2,sx=ex-f.px,sz=ez-f.pz,L2=sx*sx+sz*sz;
    const u=clamp(((B.x-f.px)*sx+(B.z-f.pz)*sz)/L2,0,1),qx=f.px+sx*u,qz=f.pz+sz*u,dx=B.x-qx,dz=B.z-qz,d=Math.hypot(dx,dz)||1;
    if(d<r+.4){refl(dx/d,dz/d,r+.4-d,.5);if(f.st){B.vz=-rnd(15,19);B.vx=-f.sx*rnd(2,6)}}}
  const sp=Math.hypot(B.vx,B.vz);if(sp>18){B.vx*=18/sp;B.vz*=18/sp}
  // hitting cars: damage, knockback and a bounce
  for(const c of G.cars){if(!c.alive||c.falling||c.y>1.5)continue;c.fbT=(c.fbT||0)-dt;
    const dx=B.x-c.x,dz=B.z-c.z;if(dx*dx+dz*dz>(c.hl+c.hw+r)**2)continue;
    const co=Math.cos(c.a),si=Math.sin(c.a),lx=dx*co-dz*si,lz=dx*si+dz*co,qx=clamp(lx,-c.hw,c.hw),qz=clamp(lz,-c.hl,c.hl),ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);
    if(d>=r)continue;let nlx=d>1e-4?ex/d:0,nlz=d>1e-4?ez/d:(Math.sign(lz)||1);const nx=nlx*co+nlz*si,nz=-nlx*si+nlz*co;
    refl(nx,nz,r-d+.02,.8);const bs=Math.max(10,Math.hypot(B.vx,B.vz));const s2=Math.hypot(B.vx,B.vz)||1;B.vx*=bs/s2;B.vz*=bs/s2;
    if(c.fbT<=0){c.fbT=.8;c.vx-=nx*13;c.vz-=nz*13;c.w+=rnd(-4,4);c.hitT=.7;c.burnT=1.2;damage(c,15,B);
      for(let i=0;i<10;i++)spawn(pGeo.cube,pMat.fire,B.x,.8,B.z,rnd(-6,6),rnd(3,8),rnd(-6,6),rnd(.3,.7));SFX.hit(12);if(c.player){shake=.35;buzz(40)}}}
  if(B.z>PB.bot+1.5){B.st='lane';B.t=-2}
}
function edgeGrad(x,z,noGap){const e=.25,m=MP.map,k=MP.k;let gx=mapEdge(m,k,x+e,z,noGap)-mapEdge(m,k,x-e,z,noGap),gz=mapEdge(m,k,x,z+e,noGap)-mapEdge(m,k,x,z-e,noGap);const l=Math.hypot(gx,gz);
  if(l<1e-4){const r=Math.hypot(x,z)||1;return [-x/r,-z/r]}return [gx/l,gz/l]}

function mapVisual(t,dt){groundShadows(MP);if(!MP)return;
  for(const tp of MP.tele){tp.disc.rotation.z=MP.map==='grave'?-t*.33:-t*2.5}
  for(const f of MP.fires){const on=f.on;for(const p of f.fl){p.s.visible=on||f.warn;const h=on?(1.3+Math.sin(t*9+p.ph)*.35)*f.r:.4;p.s.scale.set(h*.9,h*1.3,1);p.s.position.set(p.ox,h*.55+Math.sin(t*13+p.ph)*.08,p.oz)}
    if(MP.map==='toys')continue;
    if(on&&Math.random()<dt*12)spawn(pGeo.cube,pMat.fire,f.x+rnd(-f.r,f.r)*.6,.5,f.z+rnd(-f.r,f.r)*.6,rnd(-1,1),rnd(4,7),rnd(-1,1),rnd(.3,.6),{g:-2});
    if(on&&Math.random()<dt*4)puff(f.x,1.8,f.z,1,true)}
  for(const p of MP.picks){p.b.rotation.y+=dt*2;p.b.position.y=.9+Math.sin(t*3+p.x)*.15;p.g.visible=p.life>3||Math.sin(t*20)>0}
  if(MP.ball){const b=MP.ball;b.m.position.set(b.x,b.y,b.z);const sp=Math.hypot(b.vx,b.vz);if(sp>.01){v3.set(b.vz/sp,0,-b.vx/sp);b.m.rotateOnWorldAxis(v3,sp*dt/b.r)}}
  const k=MP.k;
  if(MP.map==='crater')derbyTop.scale.set(k,1,k);
  if(MP.map==='beach'){beachTop.scale.set(BA*k,1,BB*k);beachWater.uA.value=BA*k;beachWater.uB.value=BB*k}
  if(MP.map==='city')cityTop.scale.set(k*CITYS,1,k*CITYS);
  if(MP.map==='toys'&&!G.toyZone108)toyTableVisual73(k);
  if(MP.map==='bridge'){const L=bridgeLength94(k);for(const h of bridgeHalves)h.scale.z=(L-BRIDGE_GAP94)/(BRIDGE_Z94-BRIDGE_GAP94)}
  if(MP.pin){const P=MP.pin;pbLayout(pbGap(k));pinDisplay(P);
    for(const f of P.flips){f.g.position.set(f.px,0,f.pz);f.g.rotation.y=f.ang}
    for(const b of P.bumps){const fl=Math.max(0,b.flash)/.25;b.capM.emissiveIntensity=.35+fl*2;b.cap.scale.set(1+Math.min(fl,1)*.095,1,1+Math.min(fl,1)*.095);b.gl.scale.setScalar(b.r*(3+fl*3))}
    for(const sl of P.slings)sl.rub.material.emissiveIntensity=.2+Math.max(0,sl.flash)*8;
    const B=P.ball;B.g.position.set(B.x,B.y+Math.sin(t*8)*.05,B.z);B.shell.scale.setScalar(1+Math.sin(t*14)*.08);B.core.rotation.y+=dt*6;
    if(B.st==='play'||B.t>0){if(Math.random()<dt*40)spawn(pGeo.cube,pMat.fire,B.x+rnd(-.4,.4),B.y,B.z+rnd(-.4,.4),-B.vx*.15+rnd(-1,1),rnd(1,3),-B.vz*.15+rnd(-1,1),rnd(.25,.5),{g:-1});if(Math.random()<dt*6)puff(B.x,B.y+.4,B.z,.7,true)}
    for(let i=0;i<pbLaneArrows.length;i++)pbLaneArrows[i].material.opacity=B.st==='lane'?(.4+.6*((t*6-i)%3<1)):.35;
    const pull=B.st==='lane'&&B.t<0?clamp(1+B.t/2.5,0,1):0;const tip=19.03+pull*.8;
    pbPlunger.tip.position.z=pbPlunger.spring.position.z=tip;
    pbPlunger.spring.scale.z=21.65-tip;
    pbPlunger.rod.position.set(15.55,.88,tip+2.35);pbPlunger.knob.position.set(15.55,.88,tip+4.72);
    for(const tg of P.targets){const ty=tg.down?-.5:.45;tg.t.position.y+=(ty-tg.t.position.y)*Math.min(1,dt*14);tg.m.emissiveIntensity=.3+Math.max(0,tg.flash)*5}}
}
function mapSpawns(map,n){
  if(circuits[map])return Array.from({length:n},(_,i)=>circuits[map].grid(i));
  if(isZ(map)){const ZH=zHalf(map),f=FEAT[map],out=[];for(let t=0;t<400&&out.length<n;t++){const x=rnd(-ZH+4,ZH-4),z=rnd(-ZH+4,ZH-4);
    if(map==='ztown'&&tramLane(x,z,2.1))continue;
    if(map==='ztown'&&f.ramps.some(([rx,rz,a])=>Math.hypot(x-rx-3*Math.sin(a),z-rz-3*Math.cos(a))<5.4))continue;
    if(map==='grave'&&f.ramps.some(([rx,rz,a,w,l])=>Math.hypot(x-rx-.5*l*Math.sin(a),z-rz-.5*l*Math.cos(a))<4.5))continue;
    if(f.rects.some(r=>Math.abs(x-r[0])<r[2]+2&&Math.abs(z-r[1])<r[3]+2)||f.obst.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+2)||f.fire.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+3)||f.tele.some(o=>Math.hypot(o[0]-x,o[1]-z)<3))continue;
    if(out.some(o=>Math.hypot(o[0]-x,o[1]-z)<(t<300?12:6)))continue;out.push([x,z,rnd(0,6.28)])}while(out.length<n)out.push([rnd(-4,4),rnd(-4,4)]);return out}
  // random rotation of the spawn ring each match (checked against fire/teleports/palms), then shuffled order
  const F=FEAT[map]||{},bad=[...(F.fire||[]),...(F.tele||[]),...(F.palms||[]),...(F.obst||[]),...(map==='moon'?[...MPITS,...MPADS]:[])],rot=['crater','beach','toys','moon'].includes(map);let o0=0;
  if(rot)for(let t=0;t<30;t++){const o=Math.random()*Math.PI*2,pts=mapSpawns0(map,n,o);if(pts.every(p=>bad.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>3.2))){o0=o;break}}
  return shuffle(mapSpawns0(map,n,o0))}
function mapSpawns0(map,n,o0){const out=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2+o0;
  if(map==='pinball'){
    const [x,z,a]=[[-10.5,-12,0],[10.5,-12,0],[-4.7,8,Math.PI],[4.7,8,Math.PI],[-3.4,-16,.95],[3.4,-16,-.95],[-10,-4,1.4],[10,-4,-1.4]][i%8];
    out.push([x,z,a])}
  else if(map==='bridge'){const side=i%2?1:-1,row=i>>1,P=[[-8.5,31.5],[8.5,31.5],[0,35.5],[0,26.5],[-8.5,36.0]][row%5];out.push([P[0]*side,side*P[1],side>0?Math.PI:0])}
  else if(map==='beach')out.push([Math.sin(a)*15,Math.cos(a)*11.5]);
  else if(map==='moon')out.push([Math.sin(a)*16.5,Math.cos(a)*16.5]);
  else if(map==='city'){const r=14;out.push([Math.sin(a+.4)*r,Math.cos(a+.4)*r])}
  else if(map==='toys'){
    const slots=[[-9,-14],[9,14],[19,-7],[-19,7],[9,-14],[-9,14],[-19,-7],[19,7]];
    const [x,z]=slots[(i+2*Math.floor(o0*2/Math.PI))%8];out.push([x*toyScale73,z*toyScale73,Math.atan2(-x,-z)]);
  }
  else if(map==='kitchen'){
    const P=[[-3,-5,0],[6,5,Math.PI],[-16.5,-14.5,Math.PI/2],[4,-16,Math.PI/2],[12,-16,0],[24,-9,Math.PI],[23.5,15,-Math.PI/2],[24,-1,Math.PI]];
    const [x,z,a]=P[i%P.length];out.push([x*KITCHEN_SCALE,z*KITCHEN_SCALE,a])
  }
  else if(map==='build'){const P=[[-14,-4,Math.PI/2],[14,4,-Math.PI/2],[0,3,Math.PI],[-4,-13,0],[-12,13,Math.PI],[14,-5,0],[4,13,Math.PI],[-18,-12,0]];out.push(P[i%P.length])}
  else if(map==='market'){const P=[[-14,-8,0],[14,2,Math.PI],[-5,-3,Math.PI/2],[5,4,-Math.PI/2],[0,8.5,Math.PI],[-14,8.5,Math.PI],[14,-15,0],[-1,-15,0]];out.push(P[i%P.length])}
  else if(map==='garage'){const P=[[-20,-6,Math.PI/2],[20,6,-Math.PI/2],[-6,10,Math.PI],[4,-12,0],[-20,10,Math.PI],[22,-6,-Math.PI/2],[4,10,Math.PI],[-18,-14,0]];out.push(P[i%P.length])}
  else if(map==='lab'){const P=[[-27,-30,Math.PI/2],[27,30,-Math.PI/2],[-12,-6.5,Math.PI/2],[12,6.5,-Math.PI/2],[39,-22,0],[-39,22,Math.PI],[20,-13,Math.PI],[-20,13,0]];out.push(P[i%P.length])}
  else if(map==='office'){const P=[[-17,0,Math.PI/2],[17,0,-Math.PI/2],[0,-8,Math.PI],[0,8,0],[-11,15,Math.PI/2],[12,-12.8,-Math.PI/2],[-12.5,-11.5,0],[12.5,11.5,Math.PI]];out.push(P[i%P.length])}
  else if(map==='parking'){const P=[[-11,-8,Math.PI/2],[11,8,-Math.PI/2],[0,-15,0],[11,-8,-Math.PI/2],[-11,8,Math.PI/2],[0,15,Math.PI],[-21.5,0,0],[20.7,0,Math.PI]];out.push(P[i%P.length])}
  else out.push([Math.sin(a)*11,Math.cos(a)*11])}return out}

// ================= MATCH / ENTITIES =================
const CHARS=[{n:'хижак',agg:1,care:3.2,react:.18},{n:'обережний',agg:.6,care:5,react:.25},{n:'хитрий',agg:.8,care:4,react:.2},{n:'шалений',agg:1.2,care:2.6,react:.3}];
const DIFF=[{react:1.7,agg:.6,care:1.2,acc:.9},{react:1,agg:1,care:1,acc:1},{react:.7,agg:1.15,care:.95,acc:1.04}];
let G=null;

// low detail: reduce lamp glow sprites and wheel detailing; cabins stay empty.
function detCar(v){const on=save.det!==0;v.root.traverse(o=>{if(o.isSprite&&o.userData.lamp!==0)o.visible=on});
  // simple wheels: only tyre and rim, no hub cap / nuts / brake caliper
  for(const w of v.wheels||[]){const ms=[];(w.p||w).traverse(o=>{if(o.isMesh)ms.push(o)});const sc=o=>(o.material.map?1e9:0)+o.geometry.attributes.position.count;ms.sort((a,b)=>sc(b)-sc(a));ms.forEach((o,i)=>{if(i>=2)o.visible=on})}
  return v}
// Anchor both rows to one screen-facing sprite so the camera cannot overlap them.
function opponentHealth(c){
  const cv=document.createElement('canvas');cv.width=256;cv.height=112;
  const x=cv.getContext('2d'),tx=new THREE.CanvasTexture(cv);
  tx.encoding=THREE.sRGBEncoding;tx.generateMipmaps=false;tx.minFilter=THREE.LinearFilter;
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false,toneMapped:false}));
  tag.center.set(.5,0);tag.position.y=c.v.top+.78;tag.renderOrder=5;c.g.add(tag);c.label=tag;
  x.scale(4,4);x.textBaseline='middle';
  function rect(l,t,w,h,r,color){
    x.fillStyle=color;x.beginPath();x.moveTo(l+r,t);
    x.arcTo(l+w,t,l+w,t+h,r);x.arcTo(l+w,t+h,l,t+h,r);
    x.arcTo(l,t+h,l,t,r);x.arcTo(l,t,l+w,t,r);x.fill()
  }
  let last=-1,maximum=0,lastTint='';
  c.updateHealth=()=>{
    const k=2*clamp(innerWidth/390,.92,1.13)/(innerHeight*cam.projectionMatrix.elements[5]*Math.max(.01,c.g.scale.x));
    tag.scale.set(64*k,28*k,1);
    const hp=Math.max(0,Math.ceil(c.hp)),f=clamp(c.hp/c.maxHp,0,1);
    const tint=f>.6?'#42f5a5':f>.3?'#ffcf40':'#ff485a';
    if(last===hp&&maximum===c.maxHp&&lastTint===tint)return;
    last=hp;maximum=c.maxHp;lastTint=tint;
    x.clearRect(0,0,64,28);
    rect(0,0,64,28,7,'#344863ad');
    x.save();x.shadowColor='#081327eb';x.shadowBlur=5;x.shadowOffsetY=2;
    x.fillStyle='#fff';x.textAlign='center';x.font='bold 11px Rubik,sans-serif';
    x.fillText(c.name,32,8,57);
    rect(4,17,36,7,3.5,'#1c2a4199');
    if(f>0){const w=Math.max(2,36*f);rect(4,17,w,7,Math.min(w/2,3.5),tint)}
    x.fillStyle=f<=.3?'#ffb3af':'#fff';x.font='bold 10px Rubik,sans-serif';
    x.fillText(String(hp),51.5,21,19);x.restore();tx.needsUpdate=true
  };
  c.updateHealth()
}
function newCar(id,col,name,isP,team,ci){
  const v=detCar(applyTune(buildCar(id,col),isP?(ensureTune(),save.tune.car[id]):Math.random()<.45?randomTune():null)),spec=upSpec(specOf(id),isP?upOf(id):botLv&&botLv());
  const cos=isP?(ensureCos(),save.cos):Math.random()<.35?{trail:Math.random()<.5?pick(COS.filter(c=>c.k==='trail')).id:null,top:Math.random()<.5?pick(COS.filter(c=>c.k==='top')).id:null,glow:Math.random()<.3?pick(COS.filter(c=>c.k==='glow')).id:null,wheel:Math.random()<.4?pick(COS.filter(c=>c.k==='wheel')).id:null,boom:Math.random()<.4?pick(COS.filter(c=>c.k==='boom')).id:null,exh:Math.random()<.3?pick(COS.filter(c=>c.k==='exh')).id:null,head:null}:null;dressCar(v,cos);
  const d=DIFF[G&&G.tut?0:save.diff]||DIFF[1],ch0=CHARS[ci%CHARS.length];
  const ch={n:ch0.n,agg:ch0.agg*d.agg,care:ch0.care*d.care,react:ch0.react*d.react};
  const g=v.root;scene.add(g);
  const c={id,name,spec,v,g,player:isP,team,x:0,z:0,a:0,vx:0,vz:0,w:0,y:0,vy:0,hw:v.hw,hl:v.hl,m:spec.m,
    I:spec.m*((2*v.hw)**2+(2*v.hl)**2)/12,boost:isP?1:d.acc,
    alive:true,falling:false,dashCd:1,dashT:0,hitT:0,passCd:0,hp:spec.hp,maxHp:spec.hp,air:false,onRamp:null,tpCd:0,boostT:0,burnT:0,hitBy:null,hitAt:-9,kos:0,goals:0,
    ride:null,roll:0,pitch:0,slip:0,smokeT:0,tumX:0,tumZ:0,fallScale:1,
    ai:{t:0,target:null,ch,dodge:-1,dx:0,dz:0,ix:0,iz:0,aim:0,stuck:0,unstick:0}};
  c.col=col;c.cos=cos;c.ab=spec.ab||null;c.abCd=2;c.magT=0;
  if(!isP)prepareShadow88(c);
  if(c.ab==='magnet'){const mr=new THREE.Mesh(new THREE.TorusGeometry(1,.07,6,48),new THREE.MeshBasicMaterial({color:0x3ee0e0,transparent:true,opacity:0,depthWrite:false}));mr.rotation.x=Math.PI/2;mr.position.y=.35;g.add(mr);c.magRing=mr}
  if(isP||G.mode==='soccer'){
    const ringCol=G.mode==='soccer'?(team===0?0x4d7cff:0xff3b5c):0xffd23f;
    const ring=new THREE.Mesh(new THREE.RingGeometry(Math.max(v.hw,v.hl)+.2,Math.max(v.hw,v.hl)+.45,36),new THREE.MeshBasicMaterial({color:ringCol,transparent:true,opacity:isP?.9:.6,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
    if(isP){const Rr=Math.max(v.hw,v.hl)+.45,chev=(w,l,t)=>{const sh=new THREE.Shape();sh.moveTo(0,l);sh.lineTo(w,0);sh.lineTo(w-t,0);sh.lineTo(0,l-t*1.3);sh.lineTo(-w+t,0);sh.lineTo(-w,0);sh.closePath();return new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2).rotateY(Math.PI)};
      // where the car is pointing: a solid chevron at the front of the ring
      const hd=new THREE.Mesh(chev(.75,.8,.32),new THREE.MeshBasicMaterial({color:ringCol,transparent:true,opacity:.95,depthWrite:false}));hd.position.set(0,.05,Rr+.12);hd.renderOrder=1;g.add(hd);
      // where the stick points: a ghost double chevron that the car turns toward
      const st=new THREE.Group(),sm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
      const shm=new THREE.MeshBasicMaterial({color:0x140b26,transparent:true,opacity:0,depthWrite:false});for(const k of [0,1]){const q=new THREE.Group();q.position.set(0,0,Rr+.7+k*.62);const m=new THREE.Mesh(chev(.62,.68,.26),sm);m.position.y=.07;m.renderOrder=2;const d=new THREE.Mesh(chev(.72,.8,.36),shm);d.position.set(0,.055,-.06);d.renderOrder=1;q.add(d,m);st.add(q)}g.add(st);c.dir={hd,st,sm,shm}}
  }
  if(G.mode==='derby'&&!isP){opponentHealth(c);return c}
  if(G.mode==='derby'){const bg=new THREE.Sprite(new THREE.SpriteMaterial({color:0x111111,transparent:true,opacity:.7,depthTest:false}));bg.scale.set(1.7,.2,1);bg.position.y=v.top+.75;
    const fg=new THREE.Sprite(new THREE.SpriteMaterial({color:0x34d399,depthTest:false}));fg.scale.set(1.6,.12,1);fg.position.y=v.top+.75;fg.renderOrder=2;bg.renderOrder=1;g.add(bg,fg);c.hpBar=fg;c.hpBg=bg}
  {const txt=isP?(save.nick||'Гравець'):name,col=isP?'#ffd23f':G.mode==='soccer'?(team===0?'#8fb0ff':'#ff8a9c'):'#ffffff';
   const cv=document.createElement('canvas');cv.width=256;cv.height=64;const x=cv.getContext('2d');x.font='bold 34px Rubik,sans-serif';const w=Math.min(250,x.measureText(txt).width+28);
   x.fillStyle='rgba(20,10,40,.62)';const r=20,x0=128-w/2;x.beginPath();x.moveTo(x0+r,8);x.arcTo(x0+w,8,x0+w,56,r);x.arcTo(x0+w,56,x0,56,r);x.arcTo(x0,56,x0,8,r);x.arcTo(x0,8,x0+w,8,r);x.fill();
   x.fillStyle=col;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,128,33,236);const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;
   const lb=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false}));lb.scale.set(3.8,.95,1);lb.position.y=v.top+(G.mode==='derby'?1.15:.8);lb.renderOrder=3;g.add(lb);c.label=lb}
  if(isP){const ar=new THREE.Mesh(new THREE.ConeGeometry(.4,.7,4),new THREE.MeshBasicMaterial({color:0xffd23f}));ar.rotation.x=Math.PI;ar.position.y=v.top+(G.mode==='derby'?1.85:1.5);g.add(ar);c.arrow=ar}
  return c;
}
function place(c,x,z,a){c.moonPad114=null;c.revT=0;c.revGear92=false;c.revPhase92=0;c.revHold92=0;c.parkTurnHold=c.parkBackUntil=c.parkBackReady=0;c.parkNoseAt=c.parkRearAt=-10;c.toyBridge80=null;c.roof=null;c.ride=null;c.throttle=c.slopePitch=c.slopeRoll=c.sq=0;c.landing=0;c.onRamp=null;c.rampExit77=null;c.rampPrev77=null;c.rampSafe77=null;c.leaf=0;c.air=false;c.rampFlight=false;c.x=x;c.z=z;c.a=a==null?Math.atan2(-x,-z):a;c.vx=c.vz=c.w=0;c.y=0;c.vy=0}

// Collect only GPU objects (not vertex arrays or scene parent references).
// A shared cache or any still-attached scene object protects its resources.
function gpuResources(roots){
  const found={geo:new Set(),mat:new Set(),tex:new Set(),inst:new Set()};
  const seen=new Set();
  function visit(o){
    if(!o||typeof o!=='object'||seen.has(o)||ArrayBuffer.isView(o)||o instanceof ArrayBuffer)return;
    seen.add(o);
    if(o.isTexture){found.tex.add(o);return}
    if(o.isBufferGeometry||o.isGeometry){found.geo.add(o);return}
    if(o.isMaterial){found.mat.add(o);
      for(const v of Object.values(o))if(v?.isTexture)visit(v);
      if(o.uniforms)visit(o.uniforms);if(o.userData)visit(o.userData);
      return
    }
    if(o.isObject3D){o.traverse(n=>{
      // Three sprites share a library-owned geometry.
      if(n.isInstancedMesh)found.inst.add(n);
      if(!n.isSprite&&n.geometry)visit(n.geometry);
      if(n.material)visit(n.material);
    });if(o.isScene){visit(o.environment);visit(o.background)}return}
    if(o instanceof Map||o instanceof Set){for(const v of o.values())visit(v);return}
    if(Array.isArray(o)||Object.prototype.toString.call(o)==='[object Object]')
      for(const v of Object.values(o))visit(v)
  }
  for(const root of roots)visit(root);
  return found
}
function gpuShared(){
  // Model assets, reusable mesh/material caches and persistent particle parts.
  return [scene,GC,VCM,CANON,GLB,GLBM,MAPGLB,passengerCache,panelCache,arenaSurfaces,
    MAT,GLOW,PM,FK,WHM,wreckPalette,SHADOWM,OUTLINEM,pGeo,pMat,dustM,smokeM,darkSmokeM,
    smokeTex,blobTex,ringGeo,heartSprM,confGeo,trailM,arenaEnv,studioEnv,particleSpritePool]
}
function gpuRelease(before){
  if(!before)return;
  const keep=gpuResources(gpuShared());
  for(const kind of ['inst','geo','mat','tex'])for(const resource of before[kind]){
    if(keep[kind].has(resource))continue;
    // The disposable GPU allocation is separate from cached source data.
    try{resource.dispose()}catch(e){}
  }
}
function clearMatch(){
  const before=G||MP?gpuResources([scene]):null;
  clearMatchState();
  gpuRelease(before)
}
function clearMatchState(){if(G){if(RP.play){rpStopKeep();$('rpUI').classList.add('hide')}rpReset()}document.body.classList.remove('blackout82');resetControls();hurtT=shake=flashT=0;flashL.intensity=flashWant79=0;
  $('banner').textContent='';$('hurt').style.opacity=0;$('mapHint').classList.remove('on');
  xmasClear();if(G&&G.birds){for(const b of G.birds.all)scene.remove(b.g);G.birds=null}$('comm').classList.remove('on');$('cream').classList.remove('on');if(G&&G.hens){for(const h of G.hens)scene.remove(h.g);G.hens=null}if(G&&G.ev&&!G.ev.done&&G.ev.end)try{G.ev.end()}catch(e){}if(G&&G.ghost){scene.remove(G.ghost.g);G.ghost=null}$('ghostBtn').classList.add('hide');document.body.classList.remove('mir');mapClear();for(const b of bubbles)b.t=99;for(const b of emos)b.t=99;$('emoBar').classList.add('hide');if(typeof xClear==='function')xClear();if(!G)return;if(G.starL)for(const s of G.starL)scene.remove(s.g);for(const c of G.cars)scene.remove(c.g);if(G.ball)scene.remove(G.ball.m);if(G.bomb)G.bomb.parent&&G.bomb.parent.remove(G.bomb);
  for(const p of parts)retireParticle(p,false);parts.length=0;G=null}

const raceTracks=['sprint','afterdark'];
MAPS.sprint={n:'Автодром',em:'🏁'};MAPS.afterdark={n:'Неоновий порт',em:'🌃'};
// Match bots only use models that have finished loading, never small placeholder bodies.
function readyCar(id){return !!(CAR[id]&&(CAR[id].builtIn||GLB[id]))}
function pickReadyBot(){return pick(CARS.filter(c=>readyCar(c.id))).id}
function startMatch(mode,auto,forceMap,toyLayout=TOY_ROUTE80,bridge90=true,toyZone108=true,toyCenter109=true,arenaZone109=true){
  if(!RACE_ENABLED&&mode==='race'){mode='derby';forceMap=null}
  if(mode==='race')forceMap=raceTracks.includes(forceMap)?forceMap:raceTracks.includes(save.track)?save.track:pick(raceTracks);
  clearMatch();slowMo=0;slowC=null;toyCenter109=toyCenter109&&toyLayout===TOY_ROUTE80;toyLayout73(toyLayout,bridge90,toyCenter109);
  const mk=mode;if(XMODES.includes(mode))mode='derby';
  G={mode,mk,bridge90,toyCenter109,chk:mk==='hens',hill:mk==='hill',stars:mk==='stars',race:mk==='race',flag:mk==='flag',zom:mk==='zombie',resp:RESPM.includes(mk),lava:mk==='lava',wk:mk==='weekly'?WK.id:null,cars:[],T:0,state:'count',cd:3.2,R:R0,Rw:RB,shrinkMsg:false,elim:[],auto:!!auto,survived:0};
  if(tutNext&&!auto){G.tut={step:0,first:!save.tut};tutNext=false}
  {const pt=upOf(save.sel).reduce((a,b)=>a+b,0);botLv=()=>randLv(G.tut?0:pt+rnd(-2,2))}
  if(mk==='weekly'&&WK.id==='lowg')forceMap='moon';
  if(mk==='hens'&&!HENMAPS.includes(forceMap))forceMap=HENMAPS.includes(save.hmap)?save.hmap:pick(HENMAPS);
  G.map=mode==='derby'?(mk==='race'?forceMap:mk==='zombie'?(ZMAPS[forceMap]?forceMap:ZMAPS[save.zmap]?save.zmap:pick(ZKEYS)):MAPS[forceMap]&&!raceTracks.includes(forceMap)?forceMap:save.map==='random'||!MAPS[save.map]||raceTracks.includes(save.map)?pick(MAPKEYS):save.map):null;
  if(G.map==='moon')G.grav=11;
  // Stable physical table; the safe zone is independent of the arena radius.
  // Legacy hosts can explicitly request their original shrinking geometry.
  G.zoneRules109=arenaZone109===true;
  G.arenaZone109=G.zoneRules109&&arenaZoneEligible109(G.mk,G.map);
  G.toyZone108=G.map==='toys'&&G.mode==='derby'&&!G.resp&&(toyZone108===true||G.arenaZone109);
  // One separate scalar for the safe zone; physical arena radius remains R0.
  G.toyZoneK108=1;
  setArena(mode,G.map);MP=mapStart(G.map,mode);const nb=G.tut?2:save.bots,spots=mode==='derby'?mapSpawns(G.map,nb+1):null;
  const names=shuffle(NAMES.slice());
  const pid=save.sel;
  if(mode==='soccer'){
    const n=save.team;let k=0;
    for(let t=0;t<2;t++)for(let i=0;i<n;i++){const isP=t===0&&i===0;
      G.cars.push(newCar(isP?pid:pickReadyBot(),isP?paintOf(pid):(t===0?0x5b86ff:0xff4d6a),isP?'Ти':names[k++],isP,t,k))}
    G.score=[0,0];G.time=120;G.roleT=0;
    const bm=new THREE.Mesh(footballGeo(.9),footballM());
    bm.castShadow=true;scene.add(bm);G.ball={m:bm,x:0,z:0,y:.9,vx:0,vz:0,vy:0,r:.9,mass:.55,last:null};
    kickoff();
  }else{
    const n=(G.chk||G.flag)?Math.max(4,2*Math.floor((nb+1)/2)):nb+1;G.spO=Math.random()*Math.PI*2;
    for(let i=0;i<n;i++){const isP=i===0;const id=isP?pid:pickReadyBot();
      const col=isP?paintOf(pid):pick(PAINTS.filter(p=>p!==paintOf(pid)));
      const c=newCar(id,col,isP?'Ти':names[i],isP,i,i);G.cars.push(c);
      const a=i/n*Math.PI*2+G.spO,r=10.5;if(spots)place(c,spots[i][0],spots[i][1],spots[i][2]);else place(c,Math.sin(a)*r,Math.cos(a)*r)}
    if(mode==='bomb'){G.holder=null;G.bombT=0;G.nextBomb=1.2;G.bomb=bombMesh()}
    if(G.resp){G.time=90;G.goal=G.hill?30:15;for(const c of G.cars)c.hs=0}if(G.hill)G.zone=hillZone();if(G.stars){G.starL=[];G.starT=0}xInit()
  }
  if(mode==='derby'&&!G.race&&!G.zom&&!G.flag)startGrid(MP,G.cars);
  if(MP&&!(typeof NET!=='undefined'&&NET.role==='client'))propsInit(MP,randomProps(MP,mode));if(MP&&MP.root)decorEnv(MP.root);rpReset();G.xm=null;if(G.map!=='grave'&&XMAS()&&!G.tut&&!(typeof NET!=='undefined'&&NET.role))xmasInit();G.birds=null;if(G.mode==='derby'&&MP&&['beach','city','bridge','build','parking','farm','mill','vine'].includes(MP.map)&&!(typeof NET!=='undefined'&&NET.role))birdsInit();if(!G.chk)G.hens=null;if(!G.race&&!G.chk&&G.mode==='derby'&&!G.tut&&MP&&!isZ(MP.map)&&!['kitchen','toys','pinball','moon'].includes(MP.map)&&!(typeof NET!=='undefined'&&NET.role))hensInit();G.onlyBlackout82=G.mode!=='derby'||G.chk||G.allGiant;G.evq=!G.tut&&!(typeof NET!=='undefined'&&NET.role)?{at:G.onlyBlackout82?rnd(22,31):rnd(12,19)}:null;
  G.player=G.cars[0];if(G.chk)hensInit();
  {const el=$('mapHint');el.classList.remove('on');clearTimeout(el._t);if(!auto&&G.map&&FEAT[G.map]){save.mh=save.mh||{};const key=G.map+(G.map==='lab'?':ring':'')+(G.mk!==G.mode?':'+G.mk:'')+(G.chk&&HENMAPS.includes(G.map)?':yard94':'')+(G.arenaZone109?':zone109':G.toyZone108?':zone108':'');
    if(!G.tut&&(save.mh[key]||0)<3){save.mh[key]=(save.mh[key]||0)+1;persist();const f=FEAT[G.map],L=[];
      if(G.race)L.push('🏁 3 кола · їдь крізь золоті ворота');
      if(G.map==='ztown')L.push('Світла розмітка веде на дах','Трамвай курсує між зупинками','Тримай газ на JUMP для другого стрибка');
      if(G.map==='lab')L.push('⚠ Жовте кільце: за 3 с викид пари','🛡 Синє кільце після пари: щит на 3 с','⚡ Розгін за стрілками; зовнішнє кільце безпечніше');
      if(G.map==='grave')L.push('🪦 Світлі алеї ведуть до площі; червоні пентаграми — телепорти');
      if(G.map==='grave'&&!G.resp&&!G.arenaZone109)L.push('☠ Фіолетова межа звужується');
      if(G.arenaZone109||G.toyZone108)L.push('⚠ Через 15 с зона звужується, арена не руйнується. Поза зоною втрачаєш HP');
      if(G.map==='city')L.push('🚁 Вертоліт із магнітом: тисни ТАРАН, щоб вирватися','🏙️ На краю даху справжній обрив');
      if(G.map==='beach')L.push('🌊 Хвиля змітає машини: ховайся за замком','🏝️ Тримайся подалі від краю острова');
      if(G.map==='toys')L.push('🚂 Потяг і міст: стіл залишається на місці','🧸 Іграшки та трампліни на проїздах');
      if(G.map==='bridge')L.push('🌉 прогалина посередині, перестрибуй трамплінами');if(G.map==='farm')L.push('🐔 заганяй курей у свій курник через ворота','🦆 ставок посередині = виліт','🟫 у грязюці машинку заносить','🌾 скирти й трактор — укриття');if(G.map==='vine')L.push('🐔 заганяй курей у свій курник через ворота','🍇 ряди лози — довгі коридори, проходи лише в кількох місцях','🛣️ центральна алея веде просто до воріт');if(G.map==='mill')L.push('🐔 заганяй курей у свій курник через ворота','🌉 річку переїжджай мостами, вода = виліт','🐔 курку теж женуть через міст','🟫 мокрий берег слизький');if(G.map==='moon')L.push('🌙 низька гравітація: трампліни кидають далеко','🚀 Бічні катапульти спрямовують до центру','🕳️ провали й край плато = виліт');if(G.map==='build')L.push('🕳️ шахта ліфта й сходовий проріз = виліт','🏗️ кран розгойдує бадью з бетоном','🧱 краї без огорожі = обрив');if(G.map==='market')L.push('🛗 ескалатори біля перил = виліт','🚚 ворота складу відчиняються, за ними обрив','🛒 візки легко розлітаються');if(G.map==='garage')L.push('🕳️ оглядові ями = виліт','⬆️ підйомник кидає вгору, коли блимає','🚪 ворота відчиняються, за ними обрив');if(G.map==='pinball')L.push('🎯 Збивай бічні мішені','⚡ Запали три верхні лампи для турборежиму');if(G.map==='office')L.push('🪟 скло б\'ється від удару','🌃 розбиті вікна = вихід у прірву','💧 кулери розливають воду');if(G.map==='kitchen')L.push('🚰 мийка з водою = провалля','🔥 газова плита по черзі палає','🥖 дошки-трампліни: перестрибуй між стільницею й островом, підлога = виліт');if(G.map==='lab')L.push('☣ не падай у резервуари з кислотою','🧪 колби розбиваються й розливають отруту','💨 жовте кільце = зараз вирветься газ');if(G.map==='parking')L.unshift('🅿️ P2: кільцева дорога та перехрестя','↻ Сервісна платформа обертається','🚧 Шлагбаум на виїзді закривається');
      if(G.chk&&HENMAPS.includes(G.map))L.splice(2,0,'🚪 Сарай має наскрізний проїзд, дах стає прозорим');
      if(f.tele&&f.tele.length)L.push(G.map==='grave'?'🔴 Пентаграми телепортують':'🌀 телепорти');if(f.fire&&f.fire.length)L.push(G.map==='toys'?'🧱 лего-купи палять':'🔥 вогонь пече');
      if(f.ramps&&f.ramps.length&&G.map!=='bridge')L.push('🛹 трампліни');if(f.train)L.push('🚂 поїзд збиває');if(f.spin)L.push('🔄 вертушка, що блимає, розганяється');if(f.pend&&f.pend.length)L.push('⛓️ маятники');
      if(MP&&MP.props&&MP.props.length)L.push('📦 предмети штовхаються','💥 червоні бочки вибухають');
      const nm=(MAPS[G.map]||ZMAPS[G.map]||{}).n||'';el.innerHTML=`<b>${nm}</b><br>`+L.slice(0,3).map(t=>`<i>${t}</i>`).join('');el.classList.add('on');el._t=setTimeout(()=>el.classList.remove('on'),3100)}}}
  $('feed').textContent='';$('dashTxt').textContent=MODES[mk].btn;
  const ab=G.player.ab;$('abil').classList.toggle('hide',!ab);if(ab)$('abTxt').textContent=AB[ab].em+' '+AB[ab].n;
  $('hint').classList.toggle('hide',!!save.hintSeen||!!G.tut);
  ui('hud');closeAll();
  if(G.tut){G.tut.x0=G.player.x;G.tut.z0=G.player.z}tutShow();
  if(!auto)playMusic(mode==='derby'?G.map:mode);
}
// real football: truncated icosahedron projected on a sphere, 12 black pentagons + 20 white hexagons, recessed seams, glossy panels
function footballGeo(r){return cg('fbGeo'+r,()=>{const ico=new THREE.IcosahedronGeometry(1,0),pa=ico.attributes.position,V=[],F=[],key=v=>v.toArray().map(a=>a.toFixed(3)).join();const idx=new Map();
  for(let i=0;i<pa.count;i++){const v=new THREE.Vector3().fromBufferAttribute(pa,i),k=key(v);if(!idx.has(k)){idx.set(k,V.length);V.push(v)}}
  for(let i=0;i<pa.count;i+=3)F.push([0,1,2].map(j=>idx.get(key(new THREE.Vector3().fromBufferAttribute(pa,i+j)))));
  const L=(a,b,t)=>a.clone().lerp(b,t),panels=[];
  F.forEach(([a,b,c])=>{const A=V[a],B=V[b],C=V[c];panels.push({p:[L(A,B,1/3),L(A,B,2/3),L(B,C,1/3),L(B,C,2/3),L(C,A,1/3),L(C,A,2/3)],black:0})});
  V.forEach((A,i)=>{const nb=[];F.forEach(f=>{if(f.includes(i))for(const j of f)if(j!==i&&!nb.includes(j))nb.push(j)});const n=A.clone().normalize(),u=new THREE.Vector3().crossVectors(n,Math.abs(n.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0)).normalize(),w=new THREE.Vector3().crossVectors(n,u);
    const pts=nb.map(j=>L(A,V[j],1/3)).sort((p,q)=>Math.atan2(p.dot(w),p.dot(u))-Math.atan2(q.dot(w),q.dot(u)));panels.push({p:pts,black:1})});
  const pos=[],col=[],TS=[0,.5,.86,.93,1],SEG=4,cW=new THREE.Color(0xf6f6f2),cB=new THREE.Color(0x15151c),cS=new THREE.Color(0x3a3a42);
  for(const P of panels){const C=P.p.reduce((s,v)=>s.add(v),new THREE.Vector3()).multiplyScalar(1/P.p.length);
    const at=(e,a,t)=>{const p0=P.p[e],p1=P.p[(e+1)%P.p.length],q=L(L(p0,p1,a),C,1-t).normalize();return q.multiplyScalar(r*(t>.96?.972:t>.92?.988:1))};
    for(let e=0;e<P.p.length;e++)for(let s=0;s<SEG;s++)for(let k=0;k<TS.length-1;k++){const a0=s/SEG,a1=(s+1)/SEG,t0=TS[k],t1=TS[k+1],cc=k===3?cS:P.black?cB:cW;
      const v00=at(e,a0,t0),v10=at(e,a1,t0),v01=at(e,a0,t1),v11=at(e,a1,t1);
      for(const v of (k===0?[v00,v01,v11]:[v00,v01,v11,v00,v11,v10])){pos.push(v.x,v.y,v.z);col.push(cc.r,cc.g,cc.b)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const n=new Float32Array(pos.length);for(let i=0;i<pos.length;i+=3){const l=Math.hypot(pos[i],pos[i+1],pos[i+2]);n[i]=pos[i]/l;n[i+1]=pos[i+1]/l;n[i+2]=pos[i+2]/l}g.setAttribute('normal',new THREE.BufferAttribute(n,3));return g})}
const footballM=()=>cg('fbMat',()=>new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.42,clearcoat:.6,clearcoatRoughness:.25,envMapIntensity:.9}));
function ballTex(){return cg('balltex',()=>canvasTex(256,128,(x)=>{x.fillStyle='#fff';x.fillRect(0,0,256,128);x.fillStyle='#1a1a22';
  for(const [px,py] of [[32,64],[96,24],[96,104],[160,64],[224,24],[224,104],[0,10],[256,10],[0,118],[256,118]]){x.beginPath();for(let k=0;k<5;k++){const a=k/5*Math.PI*2;x.lineTo(px+Math.cos(a)*15,py+Math.sin(a)*15)}x.fill()}}))}
function bombMesh(){const g=new THREE.Group();
  const b=new THREE.Mesh(new THREE.SphereGeometry(.55,14,12),std(0x1a1a1f,{roughness:.4,metalness:.3}));g.add(b);
  const cap=new THREE.Mesh(cyl(.18,.18,.18,8),MAT.chrome);cap.position.y=.55;g.add(cap);
  const fuse=new THREE.Mesh(cyl(.04,.04,.35,5),std(0xc9a26b));fuse.position.set(.08,.75,0);fuse.rotation.z=-.4;g.add(fuse);
  const sp=new THREE.Mesh(new THREE.IcosahedronGeometry(.13,0),new THREE.MeshBasicMaterial({color:0xffe14a}));sp.position.set(.16,.92,0);g.add(sp);g.userData.spark=sp;
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.62,12,10),new THREE.MeshBasicMaterial({color:0xff3b1f,transparent:true,opacity:.0}));g.add(glow);g.userData.glow=glow;
  return g}

function kickoff(){if(G&&G.score)sbDraw(G.score[0],G.score[1]);
  const n=save.team,pos=n===2?[[-3,6],[4,10]]:[[0,6],[-7,8],[7,9]];
  const t0=G.cars.filter(c=>c.team===0),t1=G.cars.filter(c=>c.team===1);
  t0.forEach((c,i)=>place(c,pos[i][0],pos[i][1],Math.PI));
  t1.forEach((c,i)=>place(c,-pos[i][0],-pos[i][1],0));
  const b=G.ball;b.x=b.z=0;b.vx=b.vz=b.vy=0;b.y=b.r;b.last=null;
  G.state='count';G.cd=1.8;
}

