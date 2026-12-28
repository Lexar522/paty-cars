// ================= PARKING: multi-storey car park, floor collapses zone by zone, car lift, barrier, oil, parked cars =================
// zones: B = west (x<-9) with a repair hole and a ramp over it; A = north rows (z<-4), C = south rows (z>4); main drive |z|<4; lift on the east
const PKS={B:0,A:0,C:0,lift:0};
// The deck has 64% more floor, a 10m main aisle plus two 4m side aisles.
const PKX=23,PKZ=18,PKCUT=-11,PKAISLE=5;
const PKH={x:-16.5,hw:2.5,hd:2.5},PKL={x:18.5,hw:2,hd:3},PKCOL=[-8.75,-3.75,7.25,12.25],PKCOLZ=9.6;
const PKBAYS=[-8.75,-6.25,-3.75,-1.25,4.75,7.25,9.75,12.25],PKROWS=[[5.3,9.3],[13.2,17.4]],PKVISROWS=[[5.1,9.8],[12.8,17.6]],PKBOOTH=[14,-6.3],PKSTAIR=[-20.7,-15.8];
function parkEdge(x,z,noGap){let e=Math.min(PKX-Math.abs(x),PKZ-Math.abs(z));
  if(PKS.B===2)e=Math.min(e,x-PKCUT);else if(!noGap)e=Math.min(e,Math.max(Math.abs(x-PKH.x)-PKH.hw,Math.abs(z)-PKH.hd));
  if(PKS.A===2)e=Math.min(e,Math.max(PKCUT-x,z+PKAISLE));if(PKS.C===2)e=Math.min(e,Math.max(PKCUT-x,PKAISLE-z));
  if(PKS.lift)e=Math.min(e,Math.max(Math.abs(x-PKL.x)-PKL.hw,Math.abs(z)-PKL.hd));return e}
const pkBayClear108=(x,z)=>Math.abs(Math.abs(z)-PKCOLZ)>2.9||!PKCOL.some(c=>Math.abs(c-x)<.05);
const PKFLOOR=()=>cg('pkFloor',()=>{const tex=canvasTex(PKX*64,PKZ*64,(x,w,h)=>{const P=v=>(v+PKX)*32,Q=v=>(v+PKZ)*32;
  x.fillStyle='#868780';x.fillRect(0,0,w,h);blotch(x,w,h,90,['rgba(0,0,0,.1)','rgba(255,250,240,.06)','rgba(60,50,40,.08)'],20,140);texNoise(x,w,h,110000,.09);
  // power-trowel swirls of the polished slab
  x.strokeStyle='rgba(255,255,255,.035)';x.lineWidth=3;for(let i=0;i<160;i++){const px=Math.random()*w,py=Math.random()*h,r=14+Math.random()*30;x.beginPath();x.arc(px,py,r,Math.random()*7,Math.random()*7+2.5);x.stroke()}
  // expansion joints
  x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;for(let i=-PKX;i<=PKX;i+=6){x.beginPath();x.moveTo(P(i),0);x.lineTo(P(i),h);x.stroke()}for(let i=-PKZ;i<=PKZ;i+=6){x.beginPath();x.moveTo(0,Q(i));x.lineTo(w,Q(i));x.stroke()}
  // oil stains and tyre marks
  for(let i=0;i<30;i++){const px=Math.random()*w,py=Math.random()*h,r=6+Math.random()*26;const g=x.createRadialGradient(px,py,1,px,py,r);g.addColorStop(0,'rgba(20,18,16,.45)');g.addColorStop(1,'rgba(20,18,16,0)');x.fillStyle=g;x.beginPath();x.ellipse(px,py,r,r*.7,Math.random()*3,0,7);x.fill()}
  x.strokeStyle='rgba(20,20,22,.3)';x.lineWidth=7;for(let i=0;i<22;i++){x.beginPath();const px=Math.random()*w,py=Math.random()*h,a=Math.random()*7;x.arc(px,py,40+Math.random()*120,a,a+.9);x.stroke()}
  // painted bays: accessible (blue) and electric charging (green)
  const bay=(bx,z0,z1,col,ic)=>{x.fillStyle=col;x.fillRect(P(bx-1.25),Q(Math.min(z0,z1)),80,Math.abs(z1-z0)*32);x.fillStyle='rgba(255,255,255,.85)';x.font='bold 54px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(ic,P(bx),Q((z0+z1)/2))};
  bay(4.75,-5.1,-9.8,'rgba(40,110,210,.75)','♿');bay(9.75,-5.1,-9.8,'rgba(40,110,210,.75)','♿');bay(-6.25,12.8,17.6,'rgba(40,170,90,.7)','⚡');bay(-3.75,12.8,17.6,'rgba(40,170,90,.7)','⚡');
  // zone colour strips at the edge of each row, parking bays, numbers
  x.fillStyle='rgba(220,60,60,.55)';x.fillRect(P(PKCUT),Q(-PKZ),P(PKX)-P(PKCUT),10);x.fillStyle='rgba(60,190,90,.55)';x.fillRect(P(PKCUT),Q(PKZ)-10,P(PKX)-P(PKCUT),10);
  x.strokeStyle='#eeeeea';x.lineWidth=4;x.fillStyle='#eeeeea';x.font='bold 24px Arial';x.textAlign='center';x.textBaseline='middle';let n=1;
  for(const s of [-1,1])for(const [z0,z1] of PKVISROWS){for(const bx of PKBAYS){
    if(!pkBayClear108(bx,s*(z0+z1)/2)){
      // Service pocket around the concrete column. This is intentionally
      // not a parking place; the existing collision/column stays unchanged.
      const ax=P(bx-1.16),az=Q(Math.min(s*z0,s*z1)),ww=2.32*32,hh=(z1-z0)*32;
      x.save();x.beginPath();x.rect(ax,az,ww,hh);x.clip();
      x.fillStyle='rgba(56,58,56,.37)';x.fillRect(ax,az,ww,hh);
      x.strokeStyle='rgba(242,192,60,.72)';x.lineWidth=5;
      for(let j=-hh;j<ww;j+=20){x.beginPath();x.moveTo(ax+j,az+hh);x.lineTo(ax+j+hh,az);x.stroke()}
      x.restore();continue
    }x.beginPath();x.moveTo(P(bx-1.25),Q(s*z0));x.lineTo(P(bx-1.25),Q(s*z1));x.lineTo(P(bx+1.25),Q(s*z1));x.lineTo(P(bx+1.25),Q(s*z0));x.stroke();
    x.fillStyle='rgba(238,238,234,.7)';x.fillText((s<0?'A':'C')+(n++%40+1),P(bx),Q(s*(z0<6?z0+.8:z1-.7)))}}
  // Wide main boulevard, two clear parallel bypasses and the central perpendicular cross aisle.
  x.setLineDash([40,30]);x.strokeStyle='#f2d22e';x.lineWidth=5;
  for(const az of [0,-11.25,11.25]){x.beginPath();x.moveTo(P(PKCUT),Q(az));x.lineTo(P(az===0?16:21),Q(az));x.stroke()}
  x.beginPath();x.moveTo(P(1.75),Q(-17));x.lineTo(P(1.75),Q(-5.3));x.moveTo(P(1.75),Q(5.3));x.lineTo(P(1.75),Q(17));x.stroke();x.setLineDash([]);
  x.fillStyle='rgba(240,240,236,.75)';
  for(const [ax,az,d,rot=0] of [[-6,-2.5,1],[5,-2.5,1],[-4,2.5,-1],[7,2.5,-1],[-7,-11.3,1],[8,-11.3,1],[-7,11.3,-1],[8,11.3,-1],[1.75,-7.2,1,-Math.PI/2],[1.75,7.2,1,Math.PI/2]]){x.save();x.translate(P(ax),Q(az));x.rotate(rot);x.scale(d,1);x.beginPath();x.moveTo(-40,-8);x.lineTo(14,-8);x.lineTo(14,-22);x.lineTo(44,0);x.lineTo(14,22);x.lineTo(14,8);x.lineTo(-40,8);x.fill();x.restore()}
  // zone letters
  x.font='900 150px Arial Black,Arial';x.fillStyle='rgba(240,240,236,.18)';x.fillText('A',P(18.8),Q(-12));x.fillText('C',P(18.8),Q(12));x.fillText('B',P(-17),Q(-8));
  // zone B: repair works, orange hatch around the hole
  x.fillStyle='rgba(255,140,30,.85)';const hz=(x0,z0,x1,z1)=>{x.save();x.beginPath();x.rect(P(x0),Q(z0),P(x1)-P(x0),Q(z1)-Q(z0));x.clip();x.fillStyle='#f29a1e';x.fillRect(P(x0),Q(z0),P(x1)-P(x0),Q(z1)-Q(z0));x.fillStyle='#1c1c1c';for(let i=-60;i<60;i++){x.beginPath();x.moveTo(P(x0)+i*24,Q(z0));x.lineTo(P(x0)+i*24+12,Q(z0));x.lineTo(P(x0)+i*24+12-200,Q(z0)+200);x.lineTo(P(x0)+i*24-200,Q(z0)+200);x.fill()}x.restore()};
  hz(PKH.x-PKH.hw-.7,-PKH.hd-.7,PKH.x+PKH.hw+.7,-PKH.hd);hz(PKH.x-PKH.hw-.7,PKH.hd,PKH.x+PKH.hw+.7,PKH.hd+.7);hz(PKH.x-PKH.hw-.7,-PKH.hd,PKH.x-PKH.hw,PKH.hd);hz(PKH.x+PKH.hw,-PKH.hd,PKH.x+PKH.hw+.7,PKH.hd);
  x.strokeStyle='rgba(242,154,30,.9)';x.lineWidth=8;x.strokeRect(P(-PKX+.4),Q(-PKZ+.4),P(PKCUT-.2)-P(-PKX+.4),Q(PKZ-.4)-Q(-PKZ+.4));
  // edge gaps without kerb: yellow-black bands; lift pit frame
  for(const [g0,g1,s] of PKGAPS){hz(g0,s<0?-PKZ:PKZ-.7,g1,s<0?-PKZ+.7:PKZ)}
  hz(PKL.x-PKL.hw-.5,-PKL.hd-.5,PKL.x+PKL.hw+.5,-PKL.hd);hz(PKL.x-PKL.hw-.5,PKL.hd,PKL.x+PKL.hw+.5,PKL.hd+.5);
  x.font='bold 34px Arial';x.fillStyle='#ffd23f';x.save();x.translate(P(PKL.x-PKL.hw-1.3),Q(0));x.rotate(-Math.PI/2);x.fillText('ЛІФТ',0,0);x.restore();
  // zebra crossing from the stair core, drains on the drive
  x.fillStyle='rgba(240,240,236,.8)';for(let z=-4.5;z<4.6;z+=.7)x.fillRect(P(PKCUT+.6),Q(z),1.5*32,.35*32);
  for(const [dx,dz] of [[-1.5,4.55],[8,-4.55],[3,4.55]]){x.fillStyle='#2a2a2c';x.fillRect(P(dx-.5),Q(dz-.18),32,11.5);x.fillStyle='#55575a';for(let i=0;i<6;i++)x.fillRect(P(dx-.45)+i*5.2,Q(dz-.14),2.2,9)}
  // hatched walkway in front of the stair door
  x.save();x.beginPath();x.rect(P(PKSTAIR[0]+1.5),Q(PKSTAIR[1]-1.2),1.8*32,2.4*32);x.clip();x.strokeStyle='rgba(240,240,236,.7)';x.lineWidth=5;for(let i=-10;i<10;i++){x.beginPath();x.moveTo(P(PKSTAIR[0]+1.5)+i*16,Q(PKSTAIR[1]-1.2));x.lineTo(P(PKSTAIR[0]+1.5)+i*16+80,Q(PKSTAIR[1]+1.2));x.stroke()}x.restore();
  // light pools under the ceiling lamps and contact shadows (columns, kerbs, booth, stair core)
  const pool=(px,pz,r,a)=>{const g=x.createRadialGradient(P(px),Q(pz),0,P(px),Q(pz),r*32);g.addColorStop(0,`rgba(255,248,226,${a})`);g.addColorStop(.6,`rgba(255,248,226,${a*.4})`);g.addColorStop(1,'rgba(255,248,226,0)');x.fillStyle=g;x.fillRect(P(px-r),Q(pz-r),r*64,r*64)};
  for(const cx of PKCOL){for(const s of [-1,1]){pool(cx+.2,s*7.9,4.4,.2);pool(cx+1.2,s*14.5,3.4,.12)}pool(cx+2.5,0,3.4,.1)}for(const s of [-1,1])pool(PKH.x,s*8.5,3.6,.14);
  const ao=(px,pz,r,a)=>{const g=x.createRadialGradient(P(px),Q(pz),r*10,P(px),Q(pz),r*32);g.addColorStop(0,`rgba(10,10,12,${a})`);g.addColorStop(1,'rgba(10,10,12,0)');x.fillStyle=g;x.fillRect(P(px-r),Q(pz-r),r*64,r*64)};
  for(const cx of PKCOL)for(const s of [-1,1])ao(cx,s*PKCOLZ,1.4,.55);ao(...PKBOOTH,1.8,.5);for(let i=0;i<4;i++)ao(PKSTAIR[0]-1.5+i,PKSTAIR[1]+1.5,1,.35);for(let i=0;i<4;i++)ao(PKSTAIR[0]+1.5,PKSTAIR[1]-1.5+i,1,.35);
  const edge=(x0,y0,x1,y1)=>{const g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(10,10,12,.35)');g.addColorStop(1,'rgba(10,10,12,0)');x.fillStyle=g;x.fillRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0)||w,Math.abs(y1-y0)||h)};
  edge(0,0,0,26);edge(0,h,0,h-26);edge(0,0,26,0);edge(w,0,w-26,0)});finishSurface('parking',tex);return tex});
// roughness: polished drive and wet patches shine, the rest is matte
const PKROUGH=()=>cg('pkRough',()=>canvasTex(PKX*16,PKZ*16,(x,w,h)=>{const P=v=>(v+PKX)*8,Q=v=>(v+PKZ)*8;x.fillStyle='rgb(215,215,215)';x.fillRect(0,0,w,h);
  const g=x.createLinearGradient(0,Q(-PKAISLE),0,Q(PKAISLE));g.addColorStop(0,'rgba(120,120,120,0)');g.addColorStop(.3,'rgba(120,120,120,.6)');g.addColorStop(.7,'rgba(120,120,120,.6)');g.addColorStop(1,'rgba(120,120,120,0)');x.fillStyle=g;x.fillRect(P(PKCUT),Q(-PKAISLE),P(PKX)-P(PKCUT),PKAISLE*16);
  blotch(x,w,h,26,['rgba(60,60,60,.7)','rgba(90,90,90,.6)'],5,26);texNoise(x,w,h,6000,.15)}));
// column concrete: formwork seams, tie holes, grime at the base, zone band with the letter
const PKCOLM=s=>cg('pkCol'+s,()=>new THREE.MeshStandardMaterial({roughness:.85,map:canvasTex(64,256,(x,w,h)=>{x.fillStyle='#bdbbb4';x.fillRect(0,0,w,h);texNoise(x,w,h,2500,.12);x.fillStyle='rgba(0,0,0,.08)';for(let i=0;i<4;i++)x.fillRect(0,i*64,w,2);x.fillStyle='rgba(40,36,30,.35)';for(let i=0;i<3;i++)for(let j=0;j<2;j++){x.beginPath();x.arc(16+j*32,30+i*64,2.5,0,7);x.fill()}const gg=x.createLinearGradient(0,h-60,0,h);gg.addColorStop(0,'rgba(30,26,20,0)');gg.addColorStop(1,'rgba(30,26,20,.35)');x.fillStyle=gg;x.fillRect(0,h-60,w,60);x.fillStyle=s<0?'#d83c3c':'#3cb85a';x.fillRect(0,150,w,60);
    x.fillStyle='#fff';x.font='bold 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(s<0?'A':'C',w/2,182);x.fillStyle='#e8c21e';for(let i=0;i<4;i++){x.fillRect(0,232+i*6,w,3)}})}));
const PKGAPS=[[.2,3.6,-1],[18,21.4,-1],[.2,3.6,1],[-19.8,-16.4,1]];
const SFXP={siren(){tone(620,.32,'sawtooth',.045,980);setTimeout(()=>tone(980,.32,'sawtooth',.045,620),330)},alarm(){tone(1250,.09,'square',.03,1250);setTimeout(()=>tone(940,.09,'square',.03,940),120)},
  rumble(){noise(1.1,.45,160);tone(55,.9,'triangle',.25,30)},beep(){tone(1500,.06,'square',.03,1500)}};
// 3.90m x 1.84m road car silhouette, shared by decorative parking levels
// and parked props when a full game asset has not loaded. All geometry is
// cached and kept inside the existing model envelope.
function civilianDetail(add,bm,gm,wreck,variant=0){
  const profile=(name,pts,width,bev)=>cg('roadDecor/'+name,()=>{
    const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));s.closePath();
    return new THREE.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:bev,bevelThickness:bev,curveSegments:2}).translate(0,0,-width/2).rotateY(-Math.PI/2)
  });
  const shell=profile('body',[[-1.85,.30],[-1.88,.60],[-1.62,.79],[-.95,.87],[.65,.85],[1.44,.78],[1.84,.64],[1.87,.35],[1.65,.25],[-1.65,.25]],1.62,.075);
  add(shell,bm,0,0,0);
  const wagon=variant%2===1,tail=wagon?-1.42:-.99;
  const cap=profile(wagon?'wagonGlass':'sedanGlass',[[tail,.84],[wagon?-1.27:-.66,1.31],[-.36,1.38],[.32,1.35],[.88,.84]],1.37,.025);
  add(cap,gm,0,0,0);
  const roof=profile(wagon?'wagonRoof':'sedanRoof',[[wagon?-1.31:-.69,1.29],[-.38,1.39],[.24,1.38],[.39,1.31],[.27,1.31],[-.38,1.34],[wagon?-1.31:-.69,1.25]],1.40,.035);
  add(roof,bm,0,0,0);
  const rubber=cg('civilRubber',()=>std(0x282b2a,{roughness:.98})),metal=cg('civilMetal'+wreck,()=>std(wreck?0x68675f:0x9ca5a9,{roughness:.5,metalness:.7})),dk=cg('civilTrim',()=>std(0x242727,{roughness:.82}));
  for(const s of [-1,1]){
    for(const z of [-1.22,1.18]){
      add(cg('civilWheel',()=>cyl(.32,.32,.24,16).rotateZ(Math.PI/2)),rubber,s*.78,.32,z);
      add(cg('civilHub',()=>cyl(.20,.20,.02,16).rotateZ(Math.PI/2)),metal,s*.91,.32,z);
      add(cg('civilCap',()=>cyl(.065,.065,.025,10).rotateZ(Math.PI/2)),dk,s*.925,.32,z);
    }
    // Side window frames, mirrors, handles, and body seams.
    add(box(.035,.46,.075),dk,s*.705,1.12,-.18);
    add(box(.065,.09,.16),bm,s*.855,.91,.63);
    add(box(.027,.035,.15),metal,s*.891,.78,-.31);
    add(box(.021,.45,.025),dk,s*.888,.58,-.58);
    add(box(.021,.08,2.1),dk,s*.886,.30,0);
    add(box(.33,.125,.065),cg('civilHead'+wreck,()=>std(wreck?0x9b9985:0xe9e9d8,{roughness:.42})),s*.60,.63,1.885);
    add(box(.34,.12,.065),cg('civilTail'+wreck,()=>std(wreck?0x6d3430:0xc52c2c,{roughness:.48})),s*.60,.63,-1.89);
  }
  add(box(1.48,.13,.09),dk,0,.37,1.9);add(box(1.48,.13,.09),dk,0,.37,-1.9);
  add(box(.78,.16,.04),dk,0,.58,1.91);
  add(box(.38,.09,.025),metal,0,.45,-1.945);
}
// static backdrop: lower level seen through the hole and over the edges, outer walls, pipes, exit signs
{const g=new THREE.Group();scene.add(g);mapGroups.parking=g;g.visible=false;
  const low=canvasTex(512,512,(x,w,h)=>{x.fillStyle='#4a4c52';x.fillRect(0,0,w,h);texNoise(x,w,h,20000,.1);x.strokeStyle='rgba(230,230,225,.5)';x.lineWidth=3;
    for(let i=0;i<16;i++){x.beginPath();x.moveTo(i*32,60);x.lineTo(i*32,180);x.stroke();x.beginPath();x.moveTo(i*32,330);x.lineTo(i*32,450);x.stroke()}x.setLineDash([20,14]);x.strokeStyle='rgba(240,210,50,.6)';x.beginPath();x.moveTo(0,256);x.lineTo(w,256);x.stroke()});
  low.wrapS=low.wrapT=THREE.RepeatWrapping;low.repeat.set(3,3);
  const lf=new THREE.Mesh(new THREE.PlaneGeometry(120,100),new THREE.MeshStandardMaterial({map:low,roughness:.9,color:0x8a8a94}));lf.rotation.x=-Math.PI/2;lf.position.y=-7;g.add(lf);
  const conc=std(0x8a8c90,{roughness:.95}),dk=std(0x2a2c30,{roughness:.7}),pipe=std(0xb8402e,{roughness:.5,metalness:.3}),duct=std(0x9aa0a8,{metalness:.5,roughness:.4});
  // lower level columns and a few parked cars with lights on
  for(let x=-30;x<=30;x+=10)for(let z=-24;z<=24;z+=12){if(Math.abs(x)<PKX+1&&Math.abs(z)<PKZ+1&&!(Math.abs(x-PKH.x)<4&&Math.abs(z)<4))continue;const c=new THREE.Mesh(box(1,7,1),conc);c.position.set(x,-3.5,z);g.add(c)}
  const bodyM=[0xc0392b,0x2f6fd8,0xe8e8e8,0x222428,0xf2c230].map(c=>std(c,{roughness:.35,metalness:.3})),glass=std(0x1c2a36,{roughness:.15,metalness:.4});
  for(const [x,z,a] of [[-26,-6,0],[-26,3,0],[26,-8,Math.PI],[26,5,Math.PI],[-8,-20,Math.PI/2],[6,-20,Math.PI/2],[-4,20,-Math.PI/2],[10,20,-Math.PI/2],[PKH.x,.5,0],[PKL.x,-1,0]]){
    const c=new THREE.Group();c.position.set(x,-7,z);c.rotation.y=a;g.add(c);civilianDetail((geo,m,x,y,z)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);c.add(a);return a},pick(bodyM),glass,false,(Math.abs(x*7+z*11)|0)%2);mergeStatic(c);
    if(Math.random()<.6)for(const sx of [-.6,.6]){const l=new THREE.Sprite(GLOW.head);l.position.set(sx,.6,2.05);l.scale.setScalar(1.4);c.add(l)}}
  // outer shell: walls with mall banners, ceiling beams only at the rim, pipes and ducts
  const bn=canvasTex(1024,256,(x,w,h)=>{const L=[['#ff2b6a','МЕГА РОЗПРОДАЖ -70%'],['#2b8cff','КІНО · 3 ПОВЕРХ'],['#ffb02b','ФУД-КОРТ'],['#7a3bff','ВИХІД ДО ТЦ →']];L.forEach(([c,s],i)=>{x.fillStyle=c;x.fillRect(i*256,0,256,h);x.fillStyle='#fff';x.font='900 30px Arial';x.textAlign='center';x.textBaseline='middle';
    const ws=s.split(' ');let line='',y=h/2-30*(Math.ceil(ws.length/2)-1)/1.2;const lines=[];for(const wd of ws){if((line+' '+wd).length>11){lines.push(line);line=wd}else line=(line?line+' ':'')+wd}lines.push(line);lines.forEach((l,j)=>x.fillText(l,i*256+128,h/2+(j-(lines.length-1)/2)*36))})});
  for(let k=0;k<4;k++){const ax=k%2,L=ax?56:72,D=ax?30:24,w=new THREE.Group();w.rotation.y=k*Math.PI/2;g.add(w);
    const wall=new THREE.Mesh(box(L,16,1),conc);wall.position.set(0,-1,D);w.add(wall);
    for(let i=-1;i<=1;i++){const b=new THREE.Mesh(new THREE.PlaneGeometry(6,1.5),new THREE.MeshBasicMaterial({map:bn}));const u=((i+1+k)%4)/4;const uv=b.geometry.attributes.uv;for(let j=0;j<uv.count;j++)uv.setX(j,u+uv.getX(j)*.25);
      b.position.set(i*16,3.4,D-.55);b.rotation.y=Math.PI;w.add(b)}
    const beam=new THREE.Mesh(box(L,1,1.2),conc);beam.position.set(0,6.5,D-2);w.add(beam);
const p2=new THREE.Mesh(box(L,.9,.9),duct);p2.position.set(0,6.2,D-3.2);w.add(p2)}
  // exit signs and cold tube lights on the walls
  const ex=canvasTex(256,96,(x,w,h)=>{x.fillStyle='#0c8a3c';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 44px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('🏃 ВИХІД',w/2,h/2+2)});
  for(const [x,z,a] of [[-30,-10,Math.PI/2],[30,10,-Math.PI/2],[0,-23.4,0],[-20,23.4,Math.PI]]){const s=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.9),new THREE.MeshBasicMaterial({map:ex}));s.position.set(x*(Math.abs(x)>29?.98:1),4.6,z);s.rotation.y=a;g.add(s)}
  const tube=new THREE.MeshBasicMaterial({color:0xe8f4ff});for(let k=0;k<4;k++){const ax=k%2,L=ax?56:72,D=ax?30:24,w=new THREE.Group();w.rotation.y=k*Math.PI/2;g.add(w);
    for(let i=-L/2+6;i<L/2-4;i+=10){const t=new THREE.Mesh(box(2.4,.14,.14),tube);t.position.set(i,5.9,D-1.6);w.add(t);const gl=new THREE.Sprite(glowMat(0xd8ecff));gl.position.set(i,5.7,D-1.8);gl.scale.set(6,2.2,1);w.add(gl)}}
  // ---- static structure (baked into the shadow map): columns, booth, stair core, pay machine ----
  {const stM=new THREE.MeshStandardMaterial({roughness:.6,map:cg('pkStripeT',()=>canvasTex(32,128,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#161616':'#f0c419';x.fillRect(0,i*16,w,16)}}))}),
      red=std(0xc8201e,{roughness:.35,metalness:.2}),blk=std(0x1e1f22,{roughness:.7}),alu=std(0x9aa0a8,{metalness:.5,roughness:.4});
    const capM=(s,n)=>new THREE.MeshStandardMaterial({roughness:.8,map:canvasTex(64,64,(x,w,h)=>{x.fillStyle='#b4b2ac';x.fillRect(0,0,w,h);texNoise(x,w,h,400,.12);x.fillStyle=s<0?'#d83c3c':'#3cb85a';x.beginPath();x.arc(32,32,24,0,7);x.fill();
      x.fillStyle='#fff';x.font='bold 22px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText((s<0?'A':'C')+n,32,33)})});
    let n=1;for(const s of [-1,1])for(const cx of PKCOL){const c=new THREE.Group();c.position.set(cx,0,s*PKCOLZ);g.add(c);const m=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);c.add(o);return o};
      m(box(1.1,4.2,1.1),PKCOLM(s),0,2.1,0);m(box(1.1,.06,1.1),capM(s,n++%4+1),0,4.23,0);m(box(1.3,.28,1.3),stM,0,.14,0);
      for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])m(box(.12,1.1,.12),stM,sx*.56,.83,sz*.56);
      m(cyl(.1,.1,.46,10),red,.28,.95,-s*.64);m(cyl(.035,.035,.1,6),blk,.28,1.23,-s*.64);m(box(.34,.05,.06),blk,.28,.68,-s*.6);
      const lmp=new THREE.Mesh(box(.7,.1,.25),cg('pkTube',()=>new THREE.MeshBasicMaterial({color:0xeef6ff})));lmp.position.set(0,3.9,s*-.62);c.add(lmp);
      const sg=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),cg('pkFireS',()=>new THREE.MeshBasicMaterial({map:canvasTex(64,64,(x,w,h)=>{x.fillStyle='#c8201e';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('🧯',32,36)})})));sg.position.set(.28,1.55,-s*.565);sg.rotation.y=s<0?0:Math.PI;c.add(sg)}
    // stair core in the corner of zone B: cover to hide behind, it stays standing when B falls
    {const c=new THREE.Group();c.position.set(PKSTAIR[0],0,PKSTAIR[1]);g.add(c);const m=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);c.add(o);return o};
      const wallT=new THREE.MeshStandardMaterial({roughness:.85,map:canvasTex(128,128,(x,w,h)=>{x.fillStyle='#d6d2c8';x.fillRect(0,0,w,h);texNoise(x,w,h,1500,.1);x.fillStyle='#3a8a5a';x.fillRect(0,h-34,w,10);x.fillStyle='#4a4c50';x.fillRect(0,h-24,w,24)})});
      m(box(3,3.6,3),wallT,0,1.8,0);m(box(3.2,.22,3.2),blk,0,3.71,0);m(box(1,.5,.8),alu,-.5,4.07,.4);m(cyl(.25,.25,.6,10),alu,.8,4.1,-.7);
      m(box(.06,2.3,1.3),std(0x8a9098,{metalness:.6,roughness:.35}),1.52,1.15,-.3);m(box(.07,.08,1.45),blk,1.53,2.34,-.3);m(box(.035,.06,.24),alu,1.57,1.04,-.04);m(box(.025,.19,.38),glass,1.57,1.79,-.3);m(box(.04,1.6,.5),std(0x3a5a78,{roughness:.1,metalness:.3}),1.53,1.3,.95);
      const ex=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.4),new THREE.MeshBasicMaterial({map:canvasTex(256,96,(x,w,h)=>{x.fillStyle='#0c8a3c';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('СХОДИ ↑',w/2,h/2+2)})}));ex.position.set(1.54,2.7,-.3);ex.rotation.y=Math.PI/2;c.add(ex);
      const pm=new THREE.Group();pm.position.set(1.95,0,1.05);c.add(pm);const q=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);pm.add(o)};
      q(box(.6,1.5,.45),std(0x2b6cc4,{roughness:.4}),0,.75,0);q(box(.5,.35,.04),std(0x0a1220,{roughness:.1,emissive:0x0a2a4a}),0,1.15,.24);q(box(.66,.1,.5),std(0xe8e8e8),0,1.52,0)}
    {const b=new THREE.Group();b.position.set(PKBOOTH[0],0,PKBOOTH[1]);g.add(b);const hm=std(0xe8e4da,{roughness:.6}),gl=std(0x6ab0e8,{roughness:.1,metalness:.3,transparent:true,opacity:.7});
    const h=new THREE.Mesh(box(1.6,2.3,1.6),hm);h.position.y=1.15;h.castShadow=true;b.add(h);for(const [x,z,a] of [[0,.81,0],[.81,0,Math.PI/2]]){const w=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.8),gl);w.position.set(x,1.5,z);w.rotation.y=a;b.add(w)}
    const rf=new THREE.Mesh(box(1.9,.18,1.9),std(0x3a3c44));rf.position.y=2.4;b.add(rf);
    const boothDoor=new THREE.Mesh(box(.95,2.10,.055),std(0x6d7579,{roughness:.7,metalness:.3}));boothDoor.position.set(0,1.05,-.823);b.add(boothDoor);const dg=new THREE.Mesh(box(.64,.74,.025),glass);dg.position.set(0,1.62,-.854);b.add(dg);const hand=new THREE.Mesh(box(.14,.04,.06),alu);hand.position.set(.32,1.03,-.87);b.add(hand);
    for(const [x,z,a] of [[0,.815,0],[.815,0,Math.PI/2]]){const f=new THREE.Group();f.position.set(x,1.50,z);f.rotation.y=a;b.add(f);for(const d of [-1,1]){const v=new THREE.Mesh(box(.045,.86,.04),alu);v.position.x=d*.61;f.add(v);const q=new THREE.Mesh(box(1.24,.045,.04),alu);q.position.y=d*.41;f.add(q)}const mid=new THREE.Mesh(box(.035,.80,.04),alu);f.add(mid)}const post=new THREE.Mesh(box(.4,1,.4),std(0xd83c3c));post.position.set(PKBOOTH[0],.5,PKBOOTH[1]+1);g.add(post)}
  }
  floaters(g,4,0x55585e,30)}
function parkStart(S){const root=S.root;PKS.B=PKS.A=PKS.C=0;PKS.lift=0;
  const tex=PKFLOOR(),fm=cg('pkFloorM',()=>weatherMaterial(new THREE.MeshStandardMaterial({map:tex,roughness:1,roughnessMap:PKROUGH(),envMapIntensity:.9}),'parking')),side=cg('pkSide',()=>std(0x6a6c70,{roughness:.95})),reb=cg('pkReb',()=>std(0x7a4a2a,{roughness:.6,metalness:.4}));
  const slab=(par,x0,x1,z0,z1)=>{const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,ge=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),p=ge.attributes.position,uv=ge.attributes.uv;
    for(let i=0;i<p.count;i++)uv.setXY(i,(cx+p.getX(i)+PKX)/(2*PKX),1-(cz+p.getZ(i)+PKZ)/(2*PKZ));if(staticAO102.parking(fm))ge.setAttribute("uv2",uv.clone());const m=new THREE.Mesh(ge,fm);m.position.set(cx,0,cz);m.receiveShadow=true;par.add(m);
    const s=new THREE.Mesh(box(w,.7,d),side);s.position.set(cx,-.43,cz);par.add(s);return m};
  const Z={};for(const k of ['B','A','C','D'])(Z[k]=new THREE.Group(),root.add(Z[k]));
  slab(Z.B,-PKX,PKCUT,-PKZ,-PKH.hd);slab(Z.B,-PKX,PKCUT,PKH.hd,PKZ);slab(Z.B,-PKX,PKH.x-PKH.hw,-PKH.hd,PKH.hd);slab(Z.B,PKH.x+PKH.hw,PKCUT,-PKH.hd,PKH.hd);
  slab(Z.A,PKCUT,PKX,-PKZ,-PKAISLE);slab(Z.C,PKCUT,PKX,PKAISLE,PKZ);slab(Z.D,PKCUT,PKL.x-PKL.hw,-PKAISLE,PKAISLE);slab(Z.D,PKL.x+PKL.hw,PKX,-PKAISLE,PKAISLE);slab(Z.D,PKL.x-PKL.hw,PKL.x+PKL.hw,-PKAISLE,-PKL.hd);slab(Z.D,PKL.x-PKL.hw,PKL.x+PKL.hw,PKL.hd,PKAISLE);
  // rebar sticking out of the hole rim, warning tape posts around it
  for(let i=0;i<10;i++){const r=new THREE.Mesh(cyl(.03,.03,rnd(.6,1.2),4),reb),a=i<5;r.position.set(a?PKH.x-PKH.hw+rnd(.2,4.8):PKH.x+(i%2?-1:1)*(PKH.hw-.05),-.35,a?(i%2?-1:1)*(PKH.hd-.05):rnd(-2.3,2.3));r.rotation.set(rnd(-.8,.8),0,rnd(-.8,.8));Z.B.add(r)}
  const tapeM=cg('pkTape',()=>new THREE.MeshBasicMaterial({map:canvasTex(128,16,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#111':'#ffcf1a';x.fillRect(i*16,0,16,16)}}),side:THREE.DoubleSide}));
  {const pts=[[PKH.x-PKH.hw-.6,-PKH.hd-.6],[PKH.x+PKH.hw+.6,-PKH.hd-.6],[PKH.x+PKH.hw+.6,PKH.hd+.6],[PKH.x-PKH.hw-.6,PKH.hd+.6]];
    for(let i=0;i<4;i++){const [ax,az]=pts[i],[bx,bz]=pts[(i+1)%4];const p=new THREE.Mesh(cyl(.05,.05,1,6),MAT.dark);p.position.set(ax,.5,az);Z.B.add(p);
      if(i===2)continue; // the ramp side stays open
      const L=Math.hypot(bx-ax,bz-az),t=new THREE.Mesh(new THREE.PlaneGeometry(L,.14),tapeM);t.position.set((ax+bx)/2,.85,(az+bz)/2);t.rotation.y=-Math.atan2(bz-az,bx-ax);Z.B.add(t)}}
  // columns: zone colour band, letter and number
  for(const s of [-1,1])for(const cx of PKCOL)S.obst.push({x:cx,z:s*PKCOLZ,r:.66,g:new THREE.Group(),on:true});
  // stair core (solid box) and its pay machine
  {const [x0,x1,z0,z1]=[PKSTAIR[0]-1.5,PKSTAIR[0]+1.5,PKSTAIR[1]-1.5,PKSTAIR[1]+1.5];for(const [a,b,c,d] of [[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]])S.walls.push({x1:a,z1:b,x2:c,z2:d,r:.2,g:new THREE.Group(),on:true,solid:1});
    S.obst.push({x:PKSTAIR[0]+1.95,z:PKSTAIR[1]+1.05,r:.45,g:new THREE.Group(),on:true})}
  // wheel stops at the head of every bay (one merged mesh per row zone, they fall with the floor) and two speed bumps on the drive
  {const wsM=cg('pkWS',()=>std(0xd8d4ca,{roughness:.8})),wsY=cg('pkWSY',()=>std(0xe8c21e,{roughness:.6}));
    for(const [k,s] of [['A',-1],['C',1]]){const P1=[],P2=[];for(const bx of PKBAYS)for(const row of PKROWS){if(!pkBayClear108(bx,s*(row[0]+row[1])/2))continue;const zh=row[1]-.55;
        P1.push([new THREE.BoxGeometry(1.5,.13,.24),new THREE.Matrix4().makeTranslation(bx,.065,s*zh)]);for(const sx of [-.5,.5])P2.push([new THREE.BoxGeometry(.22,.135,.245),new THREE.Matrix4().makeTranslation(bx+sx,.066,s*zh)])}
      const a=new THREE.Mesh(mergeG(P1),wsM),b=new THREE.Mesh(mergeG(P2),wsY);a.receiveShadow=b.receiveShadow=true;Z[k].add(a,b)}
    const bm=cg('pkBump',()=>new THREE.MeshStandardMaterial({roughness:.6,map:canvasTex(16,256,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#161616':'#f0c419';x.fillRect(0,i*32,16,32)}})}));
    for(const bx of [-5.5,8]){const m=new THREE.Mesh(cg('pkBumpG',()=>{const g=new THREE.BoxGeometry(.5,.07,PKAISLE*2-.4),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*6);return g}),bm);m.position.set(bx,.04,0);m.receiveShadow=true;m.material.map.wrapT=THREE.RepeatWrapping;Z.D.add(m)}}
  // kerbs: solid low walls except the four marked gaps; a hard hit (>9) jumps the kerb
  const kM=cg('pkKerb',()=>new THREE.MeshStandardMaterial({roughness:.7,map:canvasTex(128,16,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#1c1c1c':'#e8c21e';x.fillRect(i*16,0,16,16)}})}));
  const kerb=(x1,z1,x2,z2)=>{const g=new THREE.Group(),L=Math.hypot(x2-x1,z2-z1),m=new THREE.Mesh(box(L,.32,.3),kM);m.position.set((x1+x2)/2,.16,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);g.add(m);root.add(g);
    m.material.map.wrapS=THREE.RepeatWrapping;S.walls.push({x1,z1,x2,z2,r:.2,g,on:true,curb:1})};
  for(const s of [-1,1]){const gs=PKGAPS.filter(q=>q[2]===s).map(q=>[q[0],q[1]]).sort((a,b)=>a[0]-b[0]);let x0=-PKX+.2;for(const [a,b] of gs){kerb(x0,s*(PKZ-.15),a,s*(PKZ-.15));x0=b}kerb(x0,s*(PKZ-.15),PKX-.2,s*(PKZ-.15))}
  for(const s of [-1,1])kerb(s*(PKX-.15),-PKZ+.2,s*(PKX-.15),PKZ-.2);
  // lift: platform with yellow lamps, drops for 4 s every 24 s
  {const g=new THREE.Group();g.position.set(PKL.x,0,0);root.add(g);const pm=cg('pkLift',()=>new THREE.MeshStandardMaterial({roughness:.5,metalness:.5,map:canvasTex(128,192,(x,w,h)=>{x.fillStyle='#5a5e66';x.fillRect(0,0,w,h);
      x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2;for(let i=0;i<w;i+=8){x.beginPath();x.moveTo(i,0);x.lineTo(i+8,h);x.stroke()}x.strokeStyle='#ffcf1a';x.lineWidth=10;x.strokeRect(5,5,w-10,h-10);x.fillStyle='rgba(255,207,26,.9)';x.font='bold 30px Arial';x.textAlign='center';x.save();x.translate(w/2,h/2);x.rotate(Math.PI/2);x.fillText('▼ ЛІФТ ▼',0,0);x.restore()})}));
    const p=new THREE.Mesh(box(PKL.hw*2-.1,.3,PKL.hd*2-.1),pm);p.position.y=-.15;p.receiveShadow=true;g.add(p);const lamps=[];
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const l=new THREE.Sprite(glowMat(0xffc020));l.position.set(PKL.x+sx*(PKL.hw+.35),.5,sz*(PKL.hd+.35));l.scale.setScalar(1.8);root.add(l);lamps.push(l);
      const b=new THREE.Mesh(cyl(.14,.16,.35,8),cg('pkLampB',()=>std(0xffb020,{emissive:0x553300})));b.position.set(l.position.x,.18,l.position.z);root.add(b)}
    const sh=new THREE.Mesh(box(PKL.hw*2,7,PKL.hd*2),cg('pkShaft',()=>std(0x2a2c30,{roughness:.9,side:THREE.BackSide})));sh.position.set(PKL.x,-3.6,0);root.add(sh);
    S.lift={g,lamps,y:0}}
  // security booth and barrier arm across the main drive (closed half of every 6 s)
  {S.obst.push({x:PKBOOTH[0],z:PKBOOTH[1],r:1.05,g:new THREE.Group(),on:true});
    const piv=new THREE.Group();piv.position.set(PKBOOTH[0],.95,PKBOOTH[1]+1);root.add(piv);
    const armM=cg('pkArm',()=>new THREE.MeshStandardMaterial({roughness:.5,map:canvasTex(256,16,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#d83c3c':'#f4f4f0';x.fillRect(i*32,0,32,16)}})}));
    const armLen=PKAISLE*2;const arm=new THREE.Mesh(box(.16,.16,armLen),armM);arm.position.z=armLen/2;piv.add(arm);const tip=new THREE.Sprite(glowMat(0xff3b3b));tip.position.set(0,.15,armLen-.1);tip.scale.setScalar(1.1);piv.add(tip);
    const w={x1:PKBOOTH[0],z1:PKBOOTH[1]+1.2,x2:PKBOOTH[0],z2:PKBOOTH[1]+1+armLen-.2,r:.22,g:new THREE.Group(),on:true,bar:1,piv,tip,arm,brk:0,ang:0};S.walls.push(w);S.bar=w}
  // oil puddles: almost no grip
  S.oil=[];const oilM=cg('pkOil',()=>new THREE.MeshStandardMaterial({color:0x0c0a08,roughness:.05,metalness:.6,transparent:true,opacity:.88}));
  const oilAt=(x,z,r)=>{const m=new THREE.Mesh(cg('pkOilG',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),oilM);m.scale.set(r,1,r*rnd(.7,1));m.rotation.y=rnd(0,6);m.position.set(x,.025,z);m.renderOrder=-1;root.add(m);S.oil.push({x,z,r,m})};
  S.oilAt=oilAt;for(const [x,z] of [[rnd(-7,9),rnd(-3.2,3.2)],[pick([-6.25,7.25,12.25]),rnd(14.5,16)*pick([-1,1])],[rnd(-21,-14),rnd(8,12)*pick([-1,1])]])oilAt(x,z,rnd(1.1,1.6));
  // emergency lights per zone (off until a collapse warning) and crack overlays
  const cr=cg('pkCrack',()=>canvasTex(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='rgba(20,16,12,.95)';x.lineCap='round';const br=(px,py,a,l,wd)=>{if(l<6||wd<.6)return;x.lineWidth=wd;x.beginPath();x.moveTo(px,py);const nx=px+Math.cos(a)*l,ny=py+Math.sin(a)*l;x.lineTo(nx,ny);x.stroke();br(nx,ny,a+rnd(-.6,.6),l*.75,wd*.75);if(Math.random()<.45)br(nx,ny,a+rnd(-1.4,1.4),l*.55,wd*.6)};
    for(let i=0;i<7;i++)br(rnd(40,216),rnd(40,216),rnd(0,7),rnd(30,60),5)}));
  const ZB={B:[-PKX,PKCUT,-PKZ,PKZ],A:[PKCUT,PKX,-PKZ,-PKAISLE],C:[PKCUT,PKX,PKAISLE,PKZ]};S.pk={Z,warn:{},crack:{},em:{},ph:0,order:[Math.random()<.5?'A':'C'],t:0};S.pk.order.push(S.pk.order[0]==='A'?'C':'A');
  for(const k in ZB){const [x0,x1,z0,z1]=ZB[k],cm=new THREE.MeshBasicMaterial({map:cr,transparent:true,opacity:0,depthWrite:false}),g=new THREE.Group();Z[k].add(g);
    for(let i=0;i<5;i++){const m=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),cm);const s=rnd(4,7);m.scale.set(s,1,s);m.position.set(rnd(x0+2,x1-2),.03,rnd(z0+2,z1-2));m.rotation.y=rnd(0,6);g.add(m)}
    S.pk.crack[k]=cm;const em=[];for(let i=0;i<3;i++){const l=new THREE.Sprite(glowMat(0xff2020));l.position.set(x0+(x1-x0)*(i+.5)/3,3.2,(z0+z1)/2);l.scale.setScalar(6);l.visible=false;root.add(l);em.push(l)}S.pk.em[k]=em}}
function parkUpdate(S,dt){const t=G.T,live=G.state==='play',P=S.pk;
  // zone collapse: only in classic derby, B first, then A or C, then the other row; 5 s warning each
  if(live&&G.mode==='derby'&&!G.resp){const plan=[['B',40],[P.order[0],78],[P.order[1],108]];
    for(const [k,at] of plan){if(PKS[k]===0&&t>at-5){PKS[k]=1;P.ph=0;flash(`⚠️ Зона ${k==='B'?'B (ремонт)':k} обвалюється!`,1.8,true);SFXP.siren()}
      if(PKS[k]===1){P.crack[k].opacity=Math.min(1,(t-(at-5))/4);for(const l of P.em[k]){l.visible=Math.sin(t*12)>0}
        if(Math.random()<dt*6){const z=P.Z[k];puff(k==='B'?rnd(-PKX+1,PKCUT-1):rnd(PKCUT+1,PKX-1),.3,k==='B'?rnd(-PKZ+1,PKZ-1):k==='A'?rnd(-PKZ+1,-PKAISLE-1):rnd(PKAISLE+1,PKZ-1),1.2,false)}
        if(((t*.8)|0)!==((t*.8-dt*.8)|0))SFXP.siren();
        if(t>=at){PKS[k]=2;S.oil=S.oil.filter(q=>{if(parkEdge(q.x,q.z,1)<0){q.m.visible=false;return false}return true});SFXP.rumble();shake=Math.max(shake,.45);P.Z[k].userData.vy=0;for(const l of P.em[k])l.visible=false}}
      if(PKS[k]===2){const z=P.Z[k];if(z.visible){z.userData.vy=(z.userData.vy||0)+22*dt;z.position.y-=z.userData.vy*dt;z.rotation.x+=(k==='A'?-1:k==='C'?1:0)*dt*.08;z.rotation.z+=(k==='B'?1:0)*dt*.08;if(z.position.y<-30)z.visible=false}}}
    if(PKS.A===2&&S.bar)S.bar.dead=1}
  // car lift
  const L=S.lift;if(L){const cyc=live?t%24:0,warn=cyc>17&&cyc<20,down=cyc>=20&&cyc<23.6;const was=PKS.lift;PKS.lift=down?1:0;if(PKS.lift&&!was)SFXP.rumble();
    const ty=down?-6.6:0;L.y+=(ty-L.y)*Math.min(1,dt*(down?3:2.2));L.g.position.y=L.y;for(const l of L.lamps)l.visible=warn?Math.sin(t*16)>0:down;
    if(warn&&((t*4)|0)!==((t*4-dt*4)|0)&&G.player&&Math.hypot(G.player.x-PKL.x,G.player.z)<9)SFXP.beep()}
  // barrier: open 3 s (arm up), closed 3 s; blinks before it drops; a hard hit snaps it for 15 s
  const B=S.bar;if(B){if(B.dead){B.on=false;B.piv.visible=false}else{const cyc=t%6;if(B.brk>0){B.brk-=dt;B.on=false;B.arm.visible=false;B.tip.visible=false}else{B.arm.visible=true;
      const closed=live&&cyc>=3.1,ta=closed?0:-1.45;B.ang+=(ta-B.ang)*Math.min(1,dt*(closed?7:4));B.piv.rotation.x=B.ang;B.on=closed&&B.ang>-.35;B.tip.visible=cyc>2.3&&cyc<3.1?Math.sin(t*20)>0:true}}}}
// ================= OFFICE: open-space floor of a skyscraper at night; every glass wall breaks, the facade too (and then you can fly out) =================
const OX=25,OZ=19; // half size of the floor
const OFR=[ // inner glass walls [x1,z1,x2,z2] (split into panes), door gaps are simply missing parts
  [-15,-18.7,-15,-10],[-24.7,-10,-20.6,-10],[-18.2,-10,-15,-10],
  [15,18.7,15,10],[24.7,10,20.6,10],[18.2,10,15,10],
  [15,-18.7,15,-15.9],[15,-13.5,15,-11],[15,-11,24.7,-11],
  [-6.5,-18.7,-6.5,-13],[6.5,-18.7,6.5,-13],[-6.5,-13,-1.3,-13],[1.3,-13,6.5,-13],
  [-15,11,-15,18.7],[-24.7,11,-19.2,11],
  [-10,7.15,-10,11],[10,-11,10,-7.15], // keep the two reception bypass throats open
  [-13,-3.2,-8.2,-3.2],[8.2,3.2,13,3.2],[-3.2,7.2,-3.2,10],[3.2,-9.8,3.2,-7.2],                          // glass along the oak walkways
  [-23.5,-3.2,-17.5,-3.2],[16.5,-3.2,23.5,-3.2],[17.5,3.2,23.5,3.2],[-23.5,3.2,-16.5,3.2],[-3.2,-9.8,-3.2,-7.2],[3.2,7.2,3.2,9.8], // the walkway cross, with gaps to drive through
  ...[[-10.5,-15.6,1],[10.5,-15.6,1],[-10.5,16.4,-1],[10.5,16.4,-1]].flatMap(([cx,cz,s])=>[[cx-1.2,cz-1.2,cx-1.2,cz+1.2],[cx+1.2,cz-1.2,cx+1.2,cz+1.2],[cx-1.2,cz-s*1.2,cx+1.2,cz-s*1.2]])]; // phone booths, open towards the floor
const OFS=[[8.2,-3.2,12.5,-3.2],[-12.5,3.2,-8.2,3.2],[-23.2,-6,-23.2,-3],[23.2,3,23.2,6]]; // solid acoustic walls with art
const OFCORE=[-3,3,-2,2];
const OFLOOP={x:5.3,z:5.1,round:1.55,wing:13.6,half:1.33};
const OFLANES=(()=>{
  const {x,z,wing}=OFLOOP;
  return [[-22,0,-x,0],[x,0,22,0],[-x,-z,-x,z],[x,-z,x,z],[-wing,-z,wing,-z],[-wing,z,wing,z]];
})();
function officeEdge(x,z){return Math.min(OX-Math.abs(x),OZ-Math.abs(z))}
const SFXO={glass(v,far){const k=far?.35:1;noise(.25,Math.min(.5,.12+v*.025)*k,5200);for(let i=0;i<4;i++)setTimeout(()=>tone(rnd(2400,4200),.07,'triangle',.04*k,rnd(1800,3000)),i*35+rnd(0,25))},
  crack(){tone(2800,.05,'square',.025,1900);noise(.06,.08,4000)},wind(){noise(1.2,.18,500)}};
{const g=new THREE.Group();scene.add(g);mapGroups.office=g;g.visible=false;
  // carpet tiles, walkways, kitchen lino
  // floor: carpet tiles, oak walkways, walnut in the director's office, terrazzo kitchen, raised floor in the server room, light pools from the ceiling lamps
  const tex=canvasTex(2048,1556,(x,w,h)=>{const U=w/(OX*2),P=v=>(v+OX)*U,Q=v=>(v+OZ)*U,RR=(x0,z0,x1,z1)=>[P(x0),Q(z0),P(x1)-P(x0),Q(z1)-Q(z0)];
    const carpet=(x0,z0,x1,z1,base,var_)=>{const [px,py,pw,ph]=RR(x0,z0,x1,z1),t=.6*U;x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();x.fillStyle=base;x.fillRect(px,py,pw,ph);
      for(let i=0;i*t<pw+t;i++)for(let j=0;j*t<ph+t;j++){const tx=px+i*t,ty=py+j*t;x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${Math.random()*var_*.6})`;x.fillRect(tx,ty,t,t);
}
      x.restore()};
    const planks=(x0,z0,x1,z1,cols,along)=>{const [px,py,pw,ph]=RR(x0,z0,x1,z1),pwd=.2*U;x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();
      const L=along?pw:ph,W=along?ph:pw;for(let r=0;r*pwd<W+pwd;r++){let o=-Math.random()*1.5*U;while(o<L){const len=(1.2+Math.random()*1.2)*U,c=pick(cols);x.fillStyle=c;
        if(along)x.fillRect(px+o,py+r*pwd,len-1,pwd-1);else x.fillRect(px+r*pwd,py+o,pwd-1,len-1);
        x.strokeStyle='rgba(60,30,10,.12)';x.lineWidth=1;for(let k=0;k<3;k++){const q=Math.random()*pwd;x.beginPath();if(along){x.moveTo(px+o,py+r*pwd+q);x.bezierCurveTo(px+o+len*.3,py+r*pwd+q+2,px+o+len*.6,py+r*pwd+q-2,px+o+len,py+r*pwd+q)}else{x.moveTo(px+r*pwd+q,py+o);x.bezierCurveTo(px+r*pwd+q+2,py+o+len*.3,px+r*pwd+q-2,py+o+len*.6,px+r*pwd+q,py+o+len)}x.stroke()}o+=len}}x.restore()};
    const herring=(x0,z0,x1,z1,cols)=>{const [px,py,pw,ph]=RR(x0,z0,x1,z1),a=.12*U,b=.6*U;x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();
      for(let i=-4;i*b<pw+b*2;i++)for(let j=-4;j*a*2<ph+b*2;j++){for(const k of [0,1]){x.save();x.translate(px+i*b*.7+(k?a:0),py+j*a*2+i*a*.6);x.rotate(k?-Math.PI/4:Math.PI/4);x.fillStyle=pick(cols);x.fillRect(0,0,b,a-1);x.restore()}}x.restore()};
    carpet(-OX,-OZ,OX,OZ,'#3a404c',.06);
    const way=['#ad8256','#bd9264','#a17a50','#bd9060'];
    planks(-OX,-1.33,-OFLOOP.x,1.33,way,1);planks(OFLOOP.x,-1.33,OX,1.33,way,1);
    planks(-1.33,-13,1.33,-OFLOOP.z,way,0);planks(-1.33,OFLOOP.z,1.33,OZ,way,0);
    // The oak follows the passable route rather than running into the reception desk.
    {const {x:a,z:b,round:r,wing:c,half}=OFLOOP;
      const trace=()=>{x.beginPath();x.moveTo(P(-a+r),Q(-b));
        x.arcTo(P(a),Q(-b),P(a),Q(b),r*U);x.arcTo(P(a),Q(b),P(-a),Q(b),r*U);
        x.arcTo(P(-a),Q(b),P(-a),Q(-b),r*U);x.arcTo(P(-a),Q(-b),P(a),Q(-b),r*U);x.closePath()};
      x.strokeStyle='#e2bc8b';x.lineWidth=(half*2+.10)*U;trace();x.stroke();
      x.strokeStyle='#ad8359';x.lineWidth=half*2*U;trace();x.stroke();
      x.strokeStyle='#bb9164';x.lineWidth=(half*2-.18)*U;trace();x.stroke();
      for(const side of [-1,1])for(const axis of [-1,1]){
        const lo=Math.min(side*(a-r),side*c),hi=Math.max(side*(a-r),side*c),mid=axis*b;
        planks(lo,mid-half,hi,mid+half,way,1);
        x.strokeStyle='#d5b58c';x.lineWidth=U*.07;
        for(const z of [mid-half,mid+half]){x.beginPath();x.moveTo(P(lo),Q(z));x.lineTo(P(hi),Q(z));x.stroke()}
      }
    }
    carpet(-24.8,-18.8,-15,-10,'#24304a',.05);carpet(15,10,24.8,18.8,'#24304a',.05);planks(15,-18.8,24.8,-11,['#5a3a24','#64422a','#4e321e'],1);
    {const [px,py,pw,ph]=RR(-24.8,11,-15,18.8);x.fillStyle='#b8b0a2';x.fillRect(px,py,pw,ph);for(let i=0;i<9000;i++){x.fillStyle=pick(['#7a7468','#9a9284','#5a5248','#b09070','#d8d2c8']);const r=Math.random()*2.2+.5;x.fillRect(px+Math.random()*pw,py+Math.random()*ph,r,r)}}
    {const [px,py,pw,ph]=RR(-6.5,-18.8,6.5,-13),t=.6*U;x.fillStyle='#8e959e';x.fillRect(px,py,pw,ph);for(let i=0;i*t<pw;i++)for(let j=0;j*t<ph;j++){x.strokeStyle='rgba(0,0,0,.3)';x.strokeRect(px+i*t,py+j*t,t,t);if((i+j)%3===0){x.fillStyle='rgba(0,0,0,.25)';for(let a=2;a<t-2;a+=5)for(let b2=2;b2<t-2;b2+=5)x.fillRect(px+i*t+a,py+j*t+b2,1.5,1.5)}}}
    herring(-6.5,12,6.5,18.8,['#c8a070','#b88f5e','#d2aa7a','#a98050']);
    // lounge rug
    {x.save();x.translate(P(0),Q(15.6));x.fillStyle='#d8cbb0';x.fillRect(-4*U,-2.6*U,8*U,5.2*U);x.strokeStyle='#8a6a48';x.lineWidth=U*.18;x.strokeRect(-3.7*U,-2.3*U,7.4*U,4.6*U);x.fillStyle='rgba(138,106,72,.3)';for(let i=-3;i<=3;i++){x.beginPath();x.arc(i*U,0,U*.35,0,7);x.fill()}x.restore()}
    // meeting room rugs under the tables
    for(const [cx,cz] of [[-19.8,-14.4],[19.8,14.4]]){x.fillStyle='rgba(20,28,44,.55)';x.fillRect(P(cx-3.4),Q(cz-2.4),6.8*U,4.8*U)}
    // labels in brushed steel letters
    x.font=`600 ${U*.55|0}px Arial`;x.fillStyle='rgba(220,226,235,.5)';x.textAlign='center';x.fillText('ПЕРЕГОВОРНА 1',P(-19.8),Q(-10.8));x.fillText('ПЕРЕГОВОРНА 2',P(19.8),Q(18.2));x.fillText('ДИРЕКТОР',P(19.8),Q(-11.8));x.fillText('СЕРВЕРНА',P(0),Q(-13.6));
    // ceiling lamp light pools and a darker band along the windows
    for(let lx=-OX+2.5;lx<OX;lx+=5)for(let lz=-OZ+2.5;lz<OZ;lz+=5){const g=x.createRadialGradient(P(lx),Q(lz),0,P(lx),Q(lz),U*2.6);g.addColorStop(0,'rgba(255,246,226,.16)');g.addColorStop(1,'rgba(255,246,226,0)');x.fillStyle=g;x.fillRect(P(lx)-U*3,Q(lz)-U*3,U*6,U*6)}
    for(const [x0,y0,x1,y1,ww,hh] of [[0,0,0,U*1.5,w,U*1.5],[0,h,0,h-U*1.5,w,-U*1.5]]){const g=x.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'rgba(20,40,80,.35)');g.addColorStop(1,'rgba(20,40,80,0)');x.fillStyle=g;x.fillRect(x0,y0,ww,hh)}
    for(const [x0,x1,ww] of [[0,U*1.5,U*1.5],[w,w-U*1.5,-U*1.5]]){const g=x.createLinearGradient(x0,0,x1,0);g.addColorStop(0,'rgba(20,40,80,.35)');g.addColorStop(1,'rgba(20,40,80,0)');x.fillStyle=g;x.fillRect(x0,0,ww,h)}
  });
  arenaSurfaces.set('office',tex);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(OX*2,OZ*2).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:tex,roughness:.9}));fl.receiveShadow=true;g.add(fl);
  const conc=std(0x7a7e86,{roughness:.9}),dark=std(0x1c2230,{roughness:.6}),alu=std(0xb8c0c8,{metalness:.7,roughness:.3}),oakT=std(0xb88a58,{roughness:.55});
  const slab=new THREE.Mesh(box(OX*2+.6,1,OZ*2+.6),conc);slab.position.y=-.68;g.add(slab);
  // the tower below us: glass curtain wall with lit windows, and the city far below
  const tw=canvasTex(256,512,(x,w,h)=>{x.fillStyle='#0d1628';x.fillRect(0,0,w,h);for(let r=0;r<32;r++)for(let c=0;c<8;c++){const on=Math.random()<.35;x.fillStyle=on?(Math.random()<.7?'#ffe2a0':'#bfe0ff'):'#18243a';x.fillRect(c*32+3,r*16+3,26,10)}});
  tw.wrapS=tw.wrapT=THREE.RepeatWrapping;
  const twM=(rx,ry)=>{const t=tw.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshBasicMaterial({map:t})};
  const below=new THREE.Mesh(box(OX*2+.4,60,OZ*2+.4),[twM(5,6),twM(5,6),dark,dark,twM(6,6),twM(6,6)]);below.position.y=-31;g.add(below);
  const city=canvasTex(1024,1024,(x,w,h)=>{x.fillStyle='#070b16';x.fillRect(0,0,w,h);x.strokeStyle='rgba(255,190,90,.55)';x.lineWidth=4;for(let i=0;i<14;i++){x.beginPath();x.moveTo(0,i*76+rnd(-20,20));x.lineTo(w,i*76+rnd(-20,20));x.stroke();x.beginPath();x.moveTo(i*76+rnd(-20,20),0);x.lineTo(i*76+rnd(-20,20),h);x.stroke()}
    for(let i=0;i<5000;i++){x.fillStyle=['#ffd89a','#ffffff','#9ad0ff','#ff9a6a'][i%4];x.globalAlpha=Math.random()*.8;x.fillRect(Math.random()*w,Math.random()*h,2,2)}x.globalAlpha=1});
  const cp=new THREE.Mesh(new THREE.PlaneGeometry(500,500).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:city}));cp.position.y=-62;g.add(cp);
  for(let i=0;i<22;i++){const a=i/22*Math.PI*2+rnd(-.1,.1),d=rnd(58,105),hw=rnd(5,10),hh=rnd(30,75),b=new THREE.Mesh(box(hw*2,hh,hw*2),twM(Math.round(hw/2),Math.round(hh/16)));
    b.position.set(Math.sin(a)*d,-62+hh/2,Math.cos(a)*d);g.add(b);if(Math.random()<.5){const l=new THREE.Sprite(glowMat(0xff3030));l.position.set(b.position.x,-62+hh+1,b.position.z);l.scale.setScalar(3);g.add(l)}}
  // core: lifts and stairs (solid), meeting tables, kitchen units, coffee machine
  const [cx0,cx1,cz0,cz1]=OFCORE,core=new THREE.Mesh(box(cx1-cx0,1.2,cz1-cz0),std(0x5a3e2a,{roughness:.5}));core.position.set((cx0+cx1)/2,.6,(cz0+cz1)/2);core.castShadow=true;g.add(core);
  const cr=new THREE.Mesh(box(cx1-cx0+.3,.08,cz1-cz0+.3),std(0xa89a88,{roughness:.4}));cr.position.set(0,1.24,0);g.add(cr);
  for(const [x,z] of [[-1.6,-.4],[1.4,.5]]){const m=new THREE.Mesh(box(.6,.4,.05),dark);m.position.set(x,1.5,z);g.add(m)}const fl2=new THREE.Mesh(cyl(.3,.25,.5,10),std(0xe8e4da));fl2.position.set(2.3,1.5,-1.3);g.add(fl2);
  const sg=canvasTex(256,64,(x,w,h)=>{x.fillStyle='#14305a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 34px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('РЕСЕПШН',w/2,h/2)});
  for(const s of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.6),new THREE.MeshBasicMaterial({map:sg}));m.position.set(0,.75,s*(cz1+.02));m.scale.setScalar(.7);if(s<0)m.rotation.y=Math.PI;g.add(m)}
  const wood=std(0x6a4a30,{roughness:.5}),tabTop=std(0x9a7048,{roughness:.35});
  for(const [x,z] of [[-19.8,-14.4],[19.8,14.4]]){const t=new THREE.Mesh(cyl(1.25,1.25,.1,28),tabTop);t.scale.set(1.5,1,1);t.position.set(x,.78,z);t.castShadow=true;g.add(t);const l=new THREE.Mesh(cyl(.25,.4,.75,12),alu);l.position.set(x,.38,z);g.add(l);
    const scr=new THREE.Mesh(box(3,1.7,.08),dark);scr.position.set(x,1.6,z<0?-18.6:18.6);g.add(scr);const sc=new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.5),new THREE.MeshBasicMaterial({color:0x3a7aff}));sc.position.set(x,1.6,z<0?-18.55:18.55);if(z>0)sc.rotation.y=Math.PI;g.add(sc)}
  const kit=std(0xf0ece4,{roughness:.5});const k1=new THREE.Mesh(box(.9,1,5.6),kit);k1.position.set(-24.2,.5,15.4);k1.castShadow=true;g.add(k1);const k2=new THREE.Mesh(box(.95,.06,5.7),std(0x2a2a2e,{roughness:.2}));k2.position.set(-24.2,1.02,15.4);g.add(k2);
  for(const [vz,vc] of [[12.2,0xd8283c],[13.5,0x2f6fd8]]){const vend=new THREE.Mesh(box(1.1,2.1,1),std(vc,{roughness:.4}));vend.position.set(-24.1,1.05,vz-.6);vend.castShadow=true;g.add(vend)}
  const bar=new THREE.Mesh(box(4.4,1,.8),kit);bar.position.set(-19.6,.5,14.6);bar.castShadow=true;g.add(bar);const bt=new THREE.Mesh(box(4.5,.06,.9),std(0x2a2a2e,{roughness:.2}));bt.position.set(-19.6,1.02,14.6);g.add(bt);
  const rk=std(0x1a1c22,{roughness:.4,metalness:.4}),led=cg('ofLedM',()=>new THREE.MeshBasicMaterial({color:0x3aff8a})),ledR=cg('ofLedR',()=>new THREE.MeshBasicMaterial({color:0xff4a3a}));
  const pp=new THREE.Mesh(box(2.8,.08,1.5),std(0x2a7a4a,{roughness:.4}));pp.position.set(0,.76,15.6);pp.castShadow=true;g.add(pp);const net=new THREE.Mesh(box(.04,.16,1.6),std(0xf4f4f0));net.position.set(0,.88,15.6);g.add(net);
  for(const sx of [-1.1,1.1])for(const sz of [-.6,.6]){const l=new THREE.Mesh(box(.06,.72,.06),alu);l.position.set(sx,.36,15.6+sz);g.add(l)}
  // big director desk
  const dd=new THREE.Mesh(box(3,.8,1.2),wood);dd.position.set(19.8,.4,-16.6);dd.castShadow=true;g.add(dd);
  // pillars between facade bays and light glows on the ceiling line
  for(let x=-OX;x<=OX;x+=10)for(const s of [-1,1]){const p=new THREE.Mesh(box(.6,3.4,.6),conc);p.position.set(x,1.7,s*OZ);g.add(p)}
  for(let z=-OZ;z<=OZ;z+=9.5)for(const s of [-1,1]){const p=new THREE.Mesh(box(.6,3.4,.6),conc);p.position.set(s*OX,1.7,z);g.add(p)}
  // solid acoustic walls: felt panels, framed prints
  {const felt=std(0x5a6a7a,{roughness:1}),frame=std(0x1a1a1e),arts=[0,1,2].map(i=>new THREE.MeshBasicMaterial({map:canvasTex(96,128,(x,w,h)=>{x.fillStyle=['#f2e8d8','#1c2a3a','#e8d0c0'][i];x.fillRect(0,0,w,h);for(let k=0;k<5;k++){x.fillStyle=pick(['#ff5a3a','#2f6fd8','#ffd23f','#3a8a4a','#111']);if(i===1){x.beginPath();x.arc(rnd(10,86),rnd(10,118),rnd(8,26),0,7);x.fill()}else x.fillRect(rnd(0,70),rnd(0,100),rnd(10,40),rnd(10,40))}})}));
    for(const [x1,z1,x2,z2] of OFS){const L=Math.hypot(x2-x1,z2-z1),a=-Math.atan2(z2-z1,x2-x1),w=new THREE.Mesh(box(L,2.4,.3),felt);w.position.set((x1+x2)/2,1.2,(z1+z2)/2);w.rotation.y=a;w.castShadow=true;g.add(w);
      const cap=new THREE.Mesh(box(L+.04,.06,.34),oakT);cap.position.set((x1+x2)/2,2.42,(z1+z2)/2);cap.rotation.y=a;g.add(cap);
      for(const sd of [-1,1])for(let k=0;k<Math.floor(L/2.2);k++){const u=(k+.5)/Math.floor(L/2.2)-.5,px=(x1+x2)/2+(x2-x1)*u,pz=(z1+z2)/2+(z2-z1)*u,nx=Math.sin(a)*sd*.17,nz=Math.cos(a)*sd*.17;
        const fr2=new THREE.Mesh(box(.86,1.1,.03),frame);fr2.position.set(px+nx,1.4,pz+nz);fr2.rotation.y=a;g.add(fr2);const ar=new THREE.Mesh(new THREE.PlaneGeometry(.74,.98),arts[(k+sd+3)%3]);ar.position.set(px+nx*1.12,1.4,pz+nz*1.12);ar.rotation.y=a+(sd<0?Math.PI:0);g.add(ar)}}}
  // ---- interior design: reception logo, bookshelf walls, big plants, kitchen, lounge, director's office, wall screens
  const white=std(0xf2efe8,{roughness:.35}),oak=oakT,blk=std(0x202228,{roughness:.4,metalness:.3});
  const logo=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#14161c';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='900 68px Arial Black,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('PATY CORP',w/2,h/2+4);x.fillStyle='rgba(255,210,63,.35)';x.fillRect(40,h-18,w-80,4)});
  for(const s2 of [-1,1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.85),new THREE.MeshBasicMaterial({map:logo}));m.position.set(0,.62,s2*2.03);if(s2<0)m.rotation.y=Math.PI;g.add(m)}
  const slat=new THREE.MeshStandardMaterial({roughness:.6,map:canvasTex(128,64,(x,w,h)=>{x.fillStyle='#5a3a22';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=8){x.fillStyle=i%16?'#a87848':'#b88a58';x.fillRect(i,0,6,h)}})});
  for(const s2 of [-1,1]){const fw=new THREE.Mesh(box(6.2,.04,.04),slat);fw.position.set(0,1.27,s2*2.05);g.add(fw)}
  const books=cg('ofBooksM',()=>new THREE.MeshStandardMaterial({roughness:.8,map:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#3a2a1c';x.fillRect(0,0,w,h);for(let r=0;r<4;r++){let px=4;while(px<w-6){const bw=6+Math.random()*10,bh=36+Math.random()*20;x.fillStyle=pick(['#c0392b','#2f6fd8','#e8e2d6','#3a8a4a','#f2c230','#6a3a8a','#222','#d87a3a']);x.fillRect(px,r*64+62-bh,bw-1,bh);px+=bw;if(Math.random()<.08)px+=14}x.fillStyle='#b88a58';x.fillRect(0,r*64+60,w,4)}})}));
  const potM=std(0xe8e4dc,{roughness:.5}),leaf=std(0x4f9a4a,{roughness:.8,flatShading:true}),leaf2=std(0x3a7a3a,{roughness:.8,flatShading:true});
  const bigPlant=(x,z,s3)=>{const p=new THREE.Mesh(cyl(.42*s3,.34*s3,.7*s3,14),potM);p.position.set(x,.35*s3,z);p.castShadow=true;g.add(p);
    const soil=new THREE.Mesh(cyl(.38*s3,.38*s3,.02,14),cg('ofSoil',()=>std(0x3a2a1a,{roughness:1})));soil.position.set(x,.7*s3,z);g.add(soil);
    const tr=new THREE.Mesh(cyl(.05,.07,1.1*s3,6),cg('ofTrunk',()=>std(0x6a4a30,{roughness:.9})));tr.position.set(x,1.2*s3,z);g.add(tr);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2+rnd(-.3,.3),d=i?.32:0,c=new THREE.Mesh(cg('ofCan',()=>new THREE.IcosahedronGeometry(.42,0)),i%2?leaf:leaf2);c.position.set(x+Math.sin(a)*d*s3,(i?1.55:1.95)*s3+rnd(-.1,.1),z+Math.cos(a)*d*s3);c.rotation.set(rnd(0,3),rnd(0,3),0);c.scale.setScalar(s3*(i?.9:1.05));c.castShadow=true;g.add(c)}};
  // kitchen: fridge and coffee machine on the counter, pendant-free warm light pool
  const fr=new THREE.Mesh(box(1,2.1,.9),std(0xd8dcde,{metalness:.6,roughness:.25}));fr.position.set(-24.1,1.05,18.1);fr.castShadow=true;g.add(fr);
  const cm=new THREE.Mesh(box(.45,.5,.4),blk);cm.position.set(-24.1,1.3,16.2);g.add(cm);for(const [cx2,cz2] of [[-19.6,14.6]]){const fb=new THREE.Mesh(cyl(.06,.06,.3,8),std(0xd83c3c));fb.position.set(cx2-1.2,1.2,cz2);g.add(fb)}
  // lounge: coffee table, floor lamps; director: sofa corner, bookcase, globe; meeting rooms: whiteboards
  const ct=new THREE.Mesh(cyl(.7,.7,.06,20),oak);ct.position.set(0,.42,17.4);g.add(ct);
  for(const [x,z] of [[-6,18.2],[6,18.2]]){const lp=new THREE.Mesh(cyl(.03,.03,1.8,6),blk);lp.position.set(x,.9,z);g.add(lp);const sh=new THREE.Mesh(cyl(.25,.35,.35,14,1,true),std(0xfff0d0,{emissive:0x6a5a30,side:THREE.DoubleSide}));sh.position.set(x,1.8,z);g.add(sh);const gl=new THREE.Sprite(glowMat(0xffe0a0));gl.position.set(x,1.7,z);gl.scale.setScalar(2.4);g.add(gl)}

  const globe=new THREE.Mesh(new THREE.SphereGeometry(.32,16,12),std(0x3a7aaa,{roughness:.4}));globe.position.set(23.3,1.1,-17.6);g.add(globe);const gst=new THREE.Mesh(cyl(.05,.2,.8,8),oak);gst.position.set(23.3,.4,-17.6);g.add(gst);
  const wb=canvasTex(256,128,(x,w,h)=>{x.fillStyle='#f8f8f4';x.fillRect(0,0,w,h);x.strokeStyle='#2f6fd8';x.lineWidth=3;x.strokeRect(20,20,60,30);x.strokeRect(120,60,70,34);x.beginPath();x.moveTo(80,35);x.lineTo(120,77);x.stroke();x.strokeStyle='#d83c3c';x.beginPath();x.moveTo(30,110);for(let i=0;i<8;i++)x.lineTo(30+i*26,110-Math.random()*40);x.stroke();x.fillStyle='#222';x.font='bold 16px Arial';x.fillText('Q4 ПЛАН',150,30)});
  for(const [x,z,a] of [[-24.5,-14.4,Math.PI/2],[24.5,14.4,-Math.PI/2]]){const b2=new THREE.Mesh(new THREE.PlaneGeometry(3.6,1.6),new THREE.MeshStandardMaterial({map:wb,roughness:.3}));b2.position.set(x,1.5,z);b2.rotation.y=a;g.add(b2)}
  floaters(g,3,0x2a3448,40)}
function officeStart(S){const root=S.root;
  const panes=[];const split=(x1,z1,x2,z2,n,th,outer)=>{for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n;panes.push({x1:x1+(x2-x1)*a,z1:z1+(z2-z1)*a,x2:x1+(x2-x1)*b,z2:z1+(z2-z1)*b,th,outer})}};
  for(const s of [-1,1]){split(-OX+.3,s*(OZ-.25),OX-.3,s*(OZ-.25),16,10.5,1);split(s*(OX-.25),-OZ+.3,s*(OX-.25),OZ-.3,11,10.5,1)}
  for(const [x1,z1,x2,z2] of OFR){const L=Math.hypot(x2-x1,z2-z1);split(x1,z1,x2,z2,Math.max(1,Math.round(L/2.6)),5,0)}
  const gtex=cg('ofGlassT',()=>{const t=canvasTex(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='rgba(190,225,255,.22)';x.fillRect(0,0,w,h);
      const g=x.createLinearGradient(0,0,w,h);g.addColorStop(.2,'rgba(255,255,255,0)');g.addColorStop(.35,'rgba(255,255,255,.22)');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(.6,'rgba(255,255,255,.12)');g.addColorStop(.66,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
      x.fillStyle='rgba(240,248,255,.62)';x.fillRect(0,h*.5,w,h*.1);x.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<w;i+=6)x.fillRect(i,h*.47,3,3);for(let i=3;i<w;i+=6)x.fillRect(i,h*.62,3,3)});t.encoding=THREE.sRGBEncoding;return t});
  const gm=new THREE.MeshStandardMaterial({map:gtex,color:0xffffff,transparent:true,roughness:.05,metalness:.5,envMapIntensity:1.6,depthWrite:false});
  const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,2.6,.07),gm,panes.length);im.renderOrder=3;root.add(im);const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3(),C=new THREE.Color();
  const fr=cg('ofFrame',()=>std(0x9aa4ae,{metalness:.7,roughness:.35})),rails=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.1,.12),fr,panes.length*2),mulls=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,2.8,.12),fr,panes.length);root.add(rails,mulls);
  panes.forEach((p,i)=>{const L=Math.hypot(p.x2-p.x1,p.z2-p.z1),a=-Math.atan2(p.z2-p.z1,p.x2-p.x1);p.i=i;p.L=L;p.a=a;Q.setFromAxisAngle(V.set(0,1,0),a);M4.compose(V.set((p.x1+p.x2)/2,1.4,(p.z1+p.z2)/2),Q,SC.set(L-.04,1,1));im.setMatrixAt(i,M4);
    im.setColorAt(i,C.setHex(p.outer?0x9adcff:0xc8f0ff));
    [.06,2.75].forEach((y,k)=>{M4.compose(V.set((p.x1+p.x2)/2,y,(p.z1+p.z2)/2),Q,SC.set(L,1,1));rails.setMatrixAt(i*2+k,M4)});M4.compose(V.set(p.x1,1.4,p.z1),Q,SC.set(1,1,1));mulls.setMatrixAt(i,M4);
    S.walls.push(Object.assign(p,{r:.12,g:new THREE.Group(),on:true,glass:1,hp:1}))});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;S.glass={im,panes,M4,Q,V,SC,C,broken:0,rails,mulls};
  // solid core and the static furniture
  const [x0,x1,z0,z1]=OFCORE,sol=(a,b,c,d)=>S.walls.push({x1:a,z1:b,x2:c,z2:d,r:.45,g:new THREE.Group(),on:true,solid:1});
  sol(x0+.45,z0+.45,x1-.45,z0+.45);sol(x0+.45,z1-.45,x1-.45,z1-.45);sol(x0+.45,z0+.45,x0+.45,z1-.45);sol(x1-.45,z0+.45,x1-.45,z1-.45);
  S.obst.push({x:-19.8,z:-14.4,r:1.55,on:true},{x:19.8,z:14.4,r:1.55,on:true},{x:0,z:15.6,r:1.35,on:true});sol(-24.2,11.2,-24.2,17.9);sol(18.8,-16.6,20.8,-16.6);sol(-21.4,14.6,-17.8,14.6);
  // server racks: live, shock whoever touches them; a hard ram blows one (arcs for a while, then dead)
  cg('ofElec',()=>new THREE.MeshBasicMaterial({color:0x9ae8ff}));S.racks=[];{const rk=cg('ofRack',()=>std(0x1a1c22,{roughness:.4,metalness:.4})),led=cg('ofLedM',()=>new THREE.MeshBasicMaterial({color:0x3aff8a})),ledR=cg('ofLedR',()=>new THREE.MeshBasicMaterial({color:0xff4a3a})),
      vent=cg('ofVent',()=>std(0x2a2e36,{metalness:.6,roughness:.5}));
    for(const sx of [-1,1])for(const rz of [-17.2,-15.2]){const g=new THREE.Group();g.position.set(sx*3.2,0,rz);root.add(g);const r=new THREE.Mesh(box(3.4,2.2,.8),rk);r.position.y=1.1;r.castShadow=true;g.add(r);
      for(let k=-1;k<=1;k++){const v=new THREE.Mesh(box(1,2,.02),vent);v.position.set(k*1.12,1.1,.41);g.add(v)}const leds=[];
      for(let i=0;i<12;i++){const l=new THREE.Mesh(box(.07,.05,.02),i%3?led:ledR);l.position.set(rnd(-1.6,1.6),rnd(.3,2),.43);g.add(l);leds.push(l)}
      const w={x1:sx*3.2-1.3,z1:rz,x2:sx*3.2+1.3,z2:rz,r:.45,g:new THREE.Group(),on:true,solid:1};S.walls.push(w);
      const rack={x:sx*3.2,z:rz,g,leds,w,arc:0,dead:false,zap:0};w.rack=rack;S.racks.push(rack)}}
  S.arcL=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(16*6),3)),new THREE.LineBasicMaterial({color:0x9ae8ff}));S.arcL.frustumCulled=false;S.arcL.visible=false;root.add(S.arcL);
  // bookshelves: a hard hit topples them; whoever is under gets crushed, books fly everywhere
  S.shelves=[];{const books=cg('ofBooksM',()=>std(0x6a4a30)),oak=cg('ofOakS',()=>std(0xb88a58,{roughness:.55}));
    for(const [x,z,a] of [[-24,4.5,Math.PI/2],[24,-4.5,Math.PI/2],[19.8,-18.3,0],[-8.6,-12.6,0],[8.6,12.6,Math.PI]]){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=a;root.add(g);
      const m=new THREE.Mesh(box(4,1.9,.48),[oak,oak,oak,oak,books,books]);m.position.y=.95;m.castShadow=true;g.add(m);
      const ca=Math.cos(a),sa=Math.sin(a),w={x1:x-ca*1.75,z1:z+sa*1.75,x2:x+ca*1.75,z2:z-sa*1.75,r:.3,g:new THREE.Group(),on:true,solid:1};S.walls.push(w);
      const sh={x,z,a,g,m,w,fall:0,dir:0};w.shelf=sh;S.shelves.push(sh)}}
  for(const [x1,z1,x2,z2] of OFS)S.walls.push({x1,z1,x2,z2,r:.3,g:new THREE.Group(),on:true,solid:1});

  S.obst.push({x:0,z:17.4,r:.75,on:true},{x:-24.1,z:18.1,r:.7,on:true});
  // slippery water puddles (from broken coolers)
  S.oil=[];const wm=cg('ofWater',()=>new THREE.MeshStandardMaterial({color:0x9ad8ff,roughness:.02,metalness:.3,transparent:true,opacity:.45}));
  S.oilAt=(x,z,r)=>{const m=new THREE.Mesh(cg('pkOilG',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),wm);m.scale.set(r,1,r*rnd(.7,1));m.rotation.y=rnd(0,6);m.position.set(x,.02,z);m.renderOrder=-1;root.add(m);S.oil.push({x,z,r,m})};
  S.office=1;S.ofMsg=0}
// break a pane: shards, sound, open the wall; returns true
function glassBreak(S,p,vx,vz,loud){const G2=S.glass;if(!p.on)return false;p.on=false;G2.M4.makeScale(0,0,0);G2.im.setMatrixAt(p.i,G2.M4);G2.im.instanceMatrix.needsUpdate=true;G2.broken++;
  for(const k of [0,1])G2.rails.setMatrixAt(p.i*2+k,G2.M4);G2.rails.instanceMatrix.needsUpdate=true;if(Math.random()<.7){G2.mulls.setMatrixAt(p.i,G2.M4);G2.mulls.instanceMatrix.needsUpdate=true}
  {const bg=cg('ofBarG',()=>new THREE.BoxGeometry(.9,.08,.1)),fm=cg('ofFrame',()=>0);for(let i=0;i<6;i++){const t=rnd(-.5,.5);spawn(bg,fm,(p.x1+p.x2)/2+(p.x2-p.x1)*t,rnd(.2,2.7),(p.z1+p.z2)/2+(p.z2-p.z1)*t,vx*rnd(.2,.5)+rnd(-3,3),rnd(2,6),vz*rnd(.2,.5)+rnd(-3,3),rnd(1,1.6),{g:-22})}}
  const mx=(p.x1+p.x2)/2,mz=(p.z1+p.z2)/2,sm=cg('ofShardM',()=>new THREE.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.8})),sg=cg('ofShard',()=>new THREE.PlaneGeometry(.28,.2));
  for(let i=0;i<(HI()?26:12);i++){const t=rnd(-.5,.5);spawn(sg,sm,mx+(p.x2-p.x1)*t,rnd(.3,2.4),mz+(p.z2-p.z1)*t,vx*rnd(.2,.6)+rnd(-3,3),rnd(1,5),vz*rnd(.2,.6)+rnd(-3,3),rnd(.7,1.3),{g:-20})}
  const far=!loud;SFXO.glass(Math.hypot(vx,vz),far);if(!far)shake=Math.max(shake,.2);
  if(p.outer){SFXO.wind();const pm=cg('ofPaper',()=>new THREE.MeshBasicMaterial({color:0xf4f4ee,side:THREE.DoubleSide}));for(let i=0;i<10;i++)spawn(cg('ofPaperG',()=>new THREE.PlaneGeometry(.3,.4)),pm,mx+rnd(-1.5,1.5),rnd(.5,2),mz+rnd(-1.5,1.5),Math.sign(mx)*(Math.abs(mx)>OX-1?rnd(4,9):0)+rnd(-1,1),rnd(1,4),Math.sign(mz)*(Math.abs(mz)>OZ-1?rnd(4,9):0)+rnd(-1,1),rnd(1.5,2.5),{g:-4})}
  return true}
function shelfFall(S,sh,by,vx,vz){sh.fall=1e-3;sh.w.on=false;const nx=Math.sin(sh.a),nz=Math.cos(sh.a);sh.dir=(vx*nx+vz*nz)>=0?1:-1;sh.by=by;
  // pivot on the bottom edge on the side it falls to
  const piv=new THREE.Group();piv.position.set(sh.x+nx*sh.dir*.24,0,sh.z+nz*sh.dir*.24);piv.rotation.y=sh.a;S.root.add(piv);piv.attach(sh.m);sh.piv=piv;
  const near=Math.hypot(sh.x-G.player.x,sh.z-G.player.z)<14;if(near){SFX.crash(9,false);shake=Math.max(shake,.25)}
  const bm=['#c0392b','#2f6fd8','#e8e2d6','#3a8a4a','#f2c230'].map((c,i)=>cg('ofBook'+i,()=>new THREE.MeshBasicMaterial({color:c}))),bg=cg('ofBookG',()=>new THREE.BoxGeometry(.25,.32,.08));
  for(let i=0;i<(HI()?22:12);i++)spawn(bg,pick(bm),sh.x+rnd(-1.6,1.6)*Math.cos(sh.a),rnd(.4,1.8),sh.z-rnd(-1.6,1.6)*Math.sin(sh.a),nx*sh.dir*rnd(2,7)+rnd(-2,2),rnd(2,6),nz*sh.dir*rnd(2,7)+rnd(-2,2),rnd(1.2,2),{g:-20})}
function rackShock(S,r,c,dt){if(c.zapT>0)return;c.zapT=.25;damage(c,7,null,'fire');const dx=c.x-r.x,dz=c.z-r.z,d=Math.hypot(dx,dz)||1;c.vx+=dx/d*4;c.vz+=dz/d*4;r.zap=.25;r.zc=c;
  const em=cg('ofElec',()=>new THREE.MeshBasicMaterial({color:0x9ae8ff}));for(let i=0;i<8;i++)spawn(pGeo.cube,em,c.x+rnd(-.5,.5),.8,c.z+rnd(-.5,.5),rnd(-5,5),rnd(2,6),rnd(-5,5),rnd(.2,.4));
  if(c.player){buzz(30);flash('⚡ Струм!',.5,true);tone(90,.18,'sawtooth',.06,60);noise(.12,.15,3000)}}
function rackBlow(S,r,by){r.dead=true;r.arc=4;for(const l of r.leds)l.visible=false;explosion(r.x,r.z+.6);sparks(r.x,r.z+.6,20);if(Math.hypot(r.x-G.player.x,r.z-G.player.z)<14){SFX.crash(12,false);shake=Math.max(shake,.35)}}
function glassCrack(S,p){if(p.cr)return;p.cr=1;S.glass.im.setColorAt(p.i,S.glass.C.setHex(0xffffff));S.glass.im.instanceColor.needsUpdate=true;SFXO.crack()}
function officeUpdate(S,dt){
  // shelves toppling: crush whatever is in the strip they land on
  for(const sh of S.shelves||[])if(sh.fall&&sh.fall<1){sh.fall=Math.min(1,sh.fall+dt*(1.2+sh.fall*5));sh.piv.rotation.set(sh.fall*Math.PI/2*sh.dir,sh.a,0,'YXZ');
    if(sh.fall>=1){const nx=Math.sin(sh.a)*sh.dir,nz=Math.cos(sh.a)*sh.dir,lx=Math.cos(sh.a),lz=-Math.sin(sh.a);puff(sh.x+nx*1,.3,sh.z+nz*1,2.2,false);
      for(const c of G.cars){if(!c.alive||c.falling)continue;const dx=c.x-sh.x,dz=c.z-sh.z,u=dx*nx+dz*nz,v=dx*lx+dz*lz;if(u>-.3&&u<2.3&&Math.abs(v)<2.2){damage(c,28,sh.by&&sh.by!==c?sh.by:null);if(sh.by&&sh.by!==c){c.hitBy=sh.by;c.hitAt=G.T}c.vx+=nx*7;c.vz+=nz*7;if(c.player){buzz(60);flash('Стелаж впав на тебе!',.8,true)}}}
      if(Math.hypot(sh.x-G.player.x,sh.z-G.player.z)<14)SFX.crash(11,false)}}
  // racks: idle sparks, arcing after a blow, shocks around a blown rack
  let arcing=null;for(const r of S.racks||[]){if(!r.dead){if(Math.random()<dt*.8)spawn(pGeo.cube,cg('ofElec',()=>0),r.x+rnd(-1.6,1.6),rnd(.4,2),r.z+.45,rnd(-1,1),rnd(1,2),rnd(.5,2),rnd(.15,.3));for(const l of r.leds)if(Math.random()<dt*4)l.visible=!l.visible}
    if(r.zap>0){r.zap-=dt;arcing={r,c:r.zc}}
    if(r.arc>0){r.arc-=dt;if(Math.random()<dt*20)spawn(pGeo.cube,cg('ofElec',()=>0),r.x+rnd(-1.6,1.6),rnd(.3,2.2),r.z+rnd(-.6,.6),rnd(-4,4),rnd(2,5),rnd(-4,4),rnd(.2,.4));
      for(const c of G.cars)if(c.alive&&!c.falling&&Math.abs(c.x-r.x)<2.9&&Math.abs(c.z-r.z)<1.8){rackShock(S,r,c,dt);arcing={r,c}}}}
  for(const r of S.racks||[])if(!r.dead)for(const c of G.cars)if(c.alive&&!c.falling&&Math.abs(c.x-r.x)<1.7+c.hw+.35&&Math.abs(c.z-r.z)<.4+c.hl*.8+.35)rackShock(S,r,c,dt);
  for(const c of G.cars)if(c.zapT>0)c.zapT-=dt;
  if(S.arcL){S.arcL.visible=!!arcing;if(arcing&&arcing.c){const P=S.arcL.geometry.attributes.position,a=arcing.r,b=arcing.c;let px=a.x+rnd(-1,1),py=1.6,pz=a.z+.4;
      for(let i=0;i<16;i++){const t=(i+1)/16,nx=a.x+(b.x-a.x)*t+rnd(-.35,.35),ny=1.6+(.6-1.6)*t+rnd(-.3,.3),nz=a.z+.4+(b.z-a.z-.4)*t+rnd(-.35,.35);P.setXYZ(i*2,px,py,pz);P.setXYZ(i*2+1,nx,ny,nz);px=nx;py=ny;pz=nz}P.needsUpdate=true}}if(G.mode==='derby'&&!G.resp&&G.state==='play'){const t=G.T;
    // late game: wind blows out a facade window every 2 s so nobody can hide forever
    if(t>135&&!S.wet){S.wet=1;flash('Спрацювали спринклери! Підлога слизька',1.8,true);const m=new THREE.Mesh(new THREE.PlaneGeometry(OX*2,OZ*2).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x9ad8ff,roughness:.02,metalness:.4,transparent:true,opacity:0}));m.position.y=.015;m.renderOrder=-1;S.root.add(m);S.wetM=m}
    if(S.wet){S.wetM.material.opacity=Math.min(.35,S.wetM.material.opacity+dt*.2);if(Math.random()<dt*25&&G.player){const wm=cg('ofDrop',()=>new THREE.MeshBasicMaterial({color:0x8ad0ff,transparent:true,opacity:.8}));spawn(pGeo.cube,wm,G.player.x+rnd(-12,12),6,G.player.z+rnd(-9,9),0,-8,0,rnd(.5,.8),{g:-10})}}
    if(t>140&&!S.ofOT){S.ofOT=1;flash('Овертайм! Удари втричі сильніші',1.8,true)}
    if(t>100){S.ofWind=(S.ofWind||0)-dt;if(S.ofWind<=0){S.ofWind=2;const L=S.glass.panes.filter(p=>p.outer&&p.on);if(L.length){const p=pick(L);glassBreak(S,p,0,0,false)}if(!S.ofMsg2){S.ofMsg2=1;flash('Вітер вибиває вікна!',1.6,true)}}}if(t>30){const th=Math.max(4.8,10.5-(t-30)*.085);for(const p of S.glass.panes)if(p.outer)p.th=th;
    if(!S.ofMsg){S.ofMsg=1;flash('Вікна тріщать! Скло слабшає',1.6,true)}}}}
// ================= LAB: underground research complex. Main hall with a big toxic basin and a bridge, reactor wings with basins,
// four labs, two service corridors with conveyors, automatic sliding doors between rooms. Basins have sheer drops (fall in = out).
// Containment tubes spill poison when rammed, gas vents, the bridge gives way, basins overflow late in the match =================
const LX=44,LZ=34;
const LCX=34,LCZ=26; // original room cores, connected by the new outer bypass
const LAB_LOOP=[[-39,-30],[39,-30],[39,30],[-39,30]];
const LAB_BOOST=[[-15,-30,1,0],[39,-12,0,1],[15,30,-1,0],[-39,12,0,-1]];
const LAB_SHIELD=[[-25,-25.5],[25,25.5]];
const LAB_RUNS=[
  ...LAB_LOOP.map(([x,z],i)=>[x,z,...LAB_LOOP[(i+1)%4]]),
  [-39,-15.5,-12,-15.5],[39,15.5,12,15.5],
  ...[-1,1].flatMap(s=>[[s*39,0,s*34,0],[s*39,-14,s*31,-14],[s*39,14,s*31,14],[s*25,-30,s*25,-23],[s*25,30,s*25,23]])
];
const LPITS=[{x:0,z:0,hw:8,hd:5,big:1},{x:-26,z:0,hw:4,hd:4.5},{x:26,z:0,hw:4,hd:4.5},{x:26,z:-18,hw:3,hd:3},{x:-26,z:18,hw:3,hd:3}];
const LBLK=[[0,-22.5,16,3.5],[0,22.5,16,3.5]];
const LBR={on:1,hw:2.2};
const LDOORS=[[-16,0,1],[16,0,1],[-8,-12,0],[8,-12,0],[-8,12,0],[8,12,0],[-16,-15.5,1],[16,-15.5,1],[-16,15.5,1],[16,15.5,1],[-25,-9,0],[25,-9,0],[-25,9,0],[25,9,0]];
const LDW=2.3;
const LWL=[[-16,-26,-16,26],[16,-26,16,26],[-16,-26,16,-26],[-16,26,16,26],[-16,-12,16,-12],[-16,12,16,12],[-16,-19,16,-19],[-16,19,16,19],[-34,-9,-16,-9],[16,-9,34,-9],[-34,9,-16,9],[16,9,34,9]];
const LSEG=(()=>{const out=[];for(const [x1,z1,x2,z2] of LWL){const vert=x1===x2,lo=vert?Math.min(z1,z2):x1,hi=vert?Math.max(z1,z2):x2;
  const cuts=LDOORS.filter(d=>vert?(d[2]===1&&d[0]===x1&&d[1]>lo&&d[1]<hi):(d[2]===0&&d[1]===z1&&d[0]>lo&&d[0]<hi)).map(d=>vert?d[1]:d[0]).sort((a,b)=>a-b);
  let a=lo;for(const c of cuts){out.push(vert?[x1,a,x1,c-LDW]:[a,z1,c-LDW,z1]);a=c+LDW}out.push(vert?[x1,a,x1,hi]:[a,z1,hi,z1])}return out})();
const LTUBES=[[12.5,-8.5],[-12.5,8.5],[-30.5,-13],[-20,-22],[30.5,13],[20,22]];
const LVENTS=[[0,-8.5],[0,8.5],[-26,-7],[26,7]];
// Alternating coolant circuits: six seconds safe, three seconds warning, four
// seconds purge, five seconds recovery. The recovery pad is single-use per vent.
function labCoolStage(t){const cycle=Math.floor(Math.max(0,t)/18),p=Math.max(0,t)%18;return {cycle,bank:cycle%2,phase:p<6?0:p<9?1:p<13?2:3}}
const LAB_COOL=[0x517584,0xffb84b,0xff6549,0x68d9f3];
const LBELT=[{z:-15.5,x0:-5,x1:5,dir:1},{z:15.5,x0:-5,x1:5,dir:-1}];
const LBENCH=[[-29,-25.1,0],[29,25.1,Math.PI],[20,-25.1,0],[-20,25.1,Math.PI],[-33.1,-20.8,Math.PI/2],[33.1,20.8,Math.PI/2]];
const boxOut=(x,z,p)=>Math.hypot(Math.max(0,Math.abs(x-p.x)-p.hw),Math.max(0,Math.abs(z-p.z)-p.hd));
function labEdge(x,z){let e=Math.min(LX-Math.abs(x),LZ-Math.abs(z));
  for(const b of LBLK){const d=Math.max(Math.abs(x-b[0])-b[2],Math.abs(z-b[1])-b[3]);if(d<e)e=d}
  for(const p of LPITS){let d=Math.max(Math.abs(x-p.x)-p.hw,Math.abs(z-p.z)-p.hd);if(p.big&&LBR.on&&Math.abs(x-p.x)<p.hw+1)d=Math.max(d,LBR.hw-Math.abs(z-p.z));if(d<e)e=d}return e}
// ---- bot navigation: coarse grid for line of sight + waypoint graph (door sides, basin corners)
const LNAV={g:null,W:LX*4,H:LZ*4,N:[],D:null};
function labLos(ax,az,bx,bz){const g=LNAV.g;if(!g)return true;const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.4);for(let i=0;i<=n;i++){const t=i/n,d=t*L;if(d<.9||L-d<.9)continue;
    const ci=((ax+(bx-ax)*t+LX)*2)|0,cj=((az+(bz-az)*t+LZ)*2)|0;if(ci<0||cj<0||ci>=LNAV.W||cj>=LNAV.H||g[cj*LNAV.W+ci])return false}return true}
function labNavBuild(S){const W=LNAV.W,H=LNAV.H,g=new Uint8Array(W*H),ws=S.walls.filter(w=>!w.door&&!w.brail&&!w.tube&&(w.on||w.door));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=-LX+(i+.5)*.5,z=-LZ+(j+.5)*.5;let b=labEdge(x,z)<1.1;
    if(!b)for(const w of ws){const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((x-w.x1)*ux+(z-w.z1)*uz)/L2,0,1);if(Math.hypot(x-w.x1-ux*q,z-w.z1-uz*q)<w.r+.85){b=true;break}}g[j*W+i]=b?1:0}
  LNAV.g=g;const N=[];for(const [x,z,ax] of LDOORS){if(ax)N.push([x-2.8,z],[x+2.8,z]);else N.push([x,z-2.8],[x,z+2.8])}
  for(const p of LPITS)for(const sx of [-1,1])for(const sz of [-1,1])N.push([p.x+sx*(p.hw+2),p.z+sz*(p.hd+2)]);
  for(const [x,z] of LAB_LOOP)N.push([x,z],[x,z*.72],[x*.86,z]);
  for(const s of [-1,1])N.push([s*38,0],[s*36,13],[s*36,-13],[s*25,30],[s*25,-30]);
  const ok=N.filter(([x,z])=>{const ci=((x+LX)*2)|0,cj=((z+LZ)*2)|0;return ci>=0&&cj>=0&&ci<W&&cj<H&&!g[cj*W+ci]});LNAV.N=ok;const n=ok.length,D=new Float32Array(n*n).fill(1e9);
  for(let a=0;a<n;a++){D[a*n+a]=0;for(let b=a+1;b<n;b++)if(labLos(ok[a][0],ok[a][1],ok[b][0],ok[b][1])){const d=Math.hypot(ok[a][0]-ok[b][0],ok[a][1]-ok[b][1]);D[a*n+b]=D[b*n+a]=d}}
  for(let k=0;k<n;k++)for(let a=0;a<n;a++){const dak=D[a*n+k];if(dak>=1e9)continue;for(let b=0;b<n;b++){const s=dak+D[k*n+b];if(s<D[a*n+b])D[a*n+b]=s}}LNAV.D=D}
function labNav(c,gx,gz){if(labLos(c.x,c.z,gx,gz))return null;const N=LNAV.N,n=N.length,D=LNAV.D,vc=[],vg=[];
  for(let i=0;i<n;i++){const q=N[i],dc=Math.hypot(q[0]-c.x,q[1]-c.z);if(dc>1.8&&labLos(c.x,c.z,q[0],q[1]))vc.push([i,dc]);if(labLos(gx,gz,q[0],q[1]))vg.push([i,Math.hypot(q[0]-gx,q[1]-gz)])}
  let best=1e9,bi=-1;for(const [a,da] of vc)for(const [b,db] of vg){const s=da+D[a*n+b]+db;if(s<best){best=s;bi=a}}return bi<0?null:N[bi]}
// kitchen: island and worktops are separate pieces; a bot whose goal is on the other piece drives to a cutting-board ramp and jumps across
const kitPiece=(x,z)=>Math.abs(x)<=13.2*KITCHEN_SCALE&&Math.abs(z)<=9.2*KITCHEN_SCALE?1:0;
function kitSteer(c,ix,iz){const t=c.ai&&c.ai.target;let gx=null,gz=null;
  if(G.zone){gx=G.zone.x;gz=G.zone.z}else if(t&&t.alive&&!t.falling){gx=t.x;gz=t.z}
  if(gx==null&&G.starL&&G.starL.length){let bd=1e9;for(const q of G.starL){const d=Math.hypot(q.x-c.x,q.z-c.z);if(d<bd){bd=d;gx=q.x;gz=q.z}}}
  c.kRun=false;c.kPass=false;if(gx==null||c.air)return null;const my=kitPiece(c.x,c.z);if(kitPiece(gx,gz)===my){c.kR=null;
    // same back worktop but the sink is between us: go round it along the front passage
    if(!my&&c.z<-11*KITCHEN_SCALE&&gz<-11*KITCHEN_SCALE&&(c.x-KS.x)*(gx-KS.x)<0&&Math.abs(gx-KS.x)>KS.hw-1){const sc=Math.sign(c.x-KS.x),inX=Math.abs(c.x-KS.x)<KS.hw+1.5,tx=inX?KS.x-sc*(KS.hw+1.6):KS.x+sc*(KS.hw+.9),tz=-13.15*KITCHEN_SCALE,dx=tx-c.x,dz=(tz-c.z)*2.5,l=Math.hypot(dx,dz)||1;c.kPass=true;return [dx/l,dz/l]}
    return null}
  if(!c.kR||kitPiece(c.kR.x,c.kR.z)!==my){let bd=1e9;c.kR=null;for(const R of MP.ramps){if(kitPiece(R.x,R.z)!==my)continue;const d=Math.hypot(R.x-c.x,R.z-c.z)+Math.hypot(R.x-gx,R.z-gz)*.5;if(d<bd){bd=d;c.kR=R}}}
  const R=c.kR;if(!R)return null;const ux=Math.sin(R.a),uz=Math.cos(R.a),rx=c.x-R.x,rz=c.z-R.z,al=rx*ux+rz*uz,lat=rx*uz-rz*ux;
  if(al>-3.2&&al<R.len+.5&&Math.abs(lat)<R.w*.35){c.kRun=true;return [ux-lat*uz*.25,uz+lat*ux*.25]}
  const ax=R.x-ux*3.4-c.x,az=R.z-uz*3.4-c.z,l=Math.hypot(ax,az)||1;if(l<1)return [ux,uz];return [ax/l,az/l]}
function labSteer(c,ix,iz,dt){c.navT=(c.navT||0)-dt;if(c.navT<=0){c.navT=.3;const cand=[],t=c.ai&&c.ai.target;if(t&&t.alive&&!t.falling)cand.push([t.x,t.z]);if(G.zone)cand.push([G.zone.x,G.zone.z]);
    if(G.gates&&G.gates.length){const q=G.gates[c.gi%G.gates.length];if(q)cand.push([q.x,q.z])}for(const p of MP.picks)cand.push([p.x,p.z]);if(G.starL)for(const s of G.starL)cand.push([s.x,s.z]);if(G.flags){for(const f of G.flags)cand.push([f.x,f.z]);for(const b of G.bases)cand.push([b.x,b.z])}
    // Bots may choose the same charged pad as the player, only if locally reachable.
    if(MP.vents&&c.hp<c.maxHp*.85&&c.shieldT<=0&&G.T>=(c.labCoolAt||0)){
      let best=null,dd=7;for(const v of MP.vents){const d=Math.hypot(v.x-c.x,v.z-c.z);if(v.phase===3&&!v.used&&d<dd&&labLos(c.x,c.z,v.x,v.z)){best=v;dd=d}}
      if(best){c.navP=null;c.labCoolGoal=best;c.navT=.3;const l=dd||1;return [(best.x-c.x)/l,(best.z-c.z)/l]}
    }
    c.labCoolGoal=null;const il=Math.hypot(ix,iz)||1;let goal=null,bd=.6;for(const q of cand){const dx=q[0]-c.x,dz=q[1]-c.z,l=Math.hypot(dx,dz)||1,dot=(dx*ix+dz*iz)/l/il;if(dot>bd){bd=dot;goal=q}}
    c.navP=goal?labNav(c,goal[0],goal[1]):null}
  if(c.labCoolGoal){const v=c.labCoolGoal;if(v.phase===3&&!v.used&&c.shieldT<=0){const dx=v.x-c.x,dz=v.z-c.z,l=Math.hypot(dx,dz)||1;return [dx/l,dz/l]}c.labCoolGoal=null;}
  if(c.navP){const dx=c.navP[0]-c.x,dz=c.navP[1]-c.z,l=Math.hypot(dx,dz);if(l<1.2){c.navT=0;return [ix,iz]}return [dx/l,dz/l]}return [ix,iz]}
const toxU={uT:{value:0}};
const TOX_FS=`uniform float uT,uO;varying vec2 vW;varying vec3 vP;${GLSL_NOISE}
 void main(){vec2 p=vW*.32;vec2 w=vec2(fbm(p+uT*.1),fbm(p+vec2(3.1,7.7)-uT*.08));p+=w*1.3;
  vec2 c=cell(p*1.4+vec2(uT*.06,-uT*.05));float bub=smoothstep(.13,.0,c.x)*(.55+.45*sin(uT*3.+c.y*23.));float rim=smoothstep(.09,.0,c.y-c.x);
  float n=fbm(p*2.1-uT*.18);vec3 deep=vec3(.025,.22,.15),mid=vec3(.20,.68,.39),hot=vec3(.70,.94,.46);
  vec3 col=mix(deep,mid,smoothstep(.25,.8,n));col+=hot*rim*.30+hot*bub*.54;col*=.9+.14*sin(uT*2.2+n*6.);gl_FragColor=vec4(col,uO);}`;
const toxMat=op=>new THREE.ShaderMaterial({uniforms:{uT:toxU.uT,uO:{value:op==null?1:op}},transparent:op!=null,depthWrite:op==null,vertexShader:VS_WORLD,fragmentShader:TOX_FS});
const toxSmokeM=new THREE.SpriteMaterial({map:smokeTex,color:0x9aff6a,transparent:true,opacity:.3,depthWrite:false});
const toxDropM=new THREE.MeshBasicMaterial({color:0x8aff3a});
const SFXL={splash(far){const k=far?.35:1;noise(.5,.22*k,700);tone(180,.3,'sine',.05*k,60);setTimeout(()=>noise(.3,.1*k,1800),120)},
  hiss(far){noise(.7,far?.04:.1,5200)},creak(){tone(70,.6,'sawtooth',.05,45);noise(.4,.12,500)},door(far){noise(.35,far?.03:.08,2600);tone(420,.12,'sine',far?.01:.025,300)}};
{const g=new THREE.Group();scene.add(g);mapGroups.lab=g;g.visible=false;
  const U=23,P=v=>(v+LX)*U,Q=v=>(v+LZ)*U,RR=(x0,z0,x1,z1)=>[P(x0),Q(z0),P(x1)-P(x0),Q(z1)-Q(z0)];
  const tex=canvasTex(LX*2*U,LZ*2*U,(x,w,h)=>{
    x.fillStyle='#4c5258';x.fillRect(0,0,w,h);
    // main hall: polished concrete slabs
    for(let i=-16;i<16;i+=4)for(let j=-12;j<12;j+=4){const v=Math.random()*12-6;x.fillStyle=`rgb(${92+v},${98+v},${104+v})`;x.fillRect(P(i)+1,Q(j)+1,4*U-2,4*U-2)}
    // reactor wings: diamond steel plate
    for(const s of [-1,1]){x.fillStyle='#4a4f56';x.fillRect(...RR(s<0?-LCX:16,-9,s<0?-16:LCX,9));x.strokeStyle='rgba(150,158,168,.35)';x.lineWidth=2;
      for(let i=0;i<18*U;i+=12)for(let j=0;j<18*U;j+=12){const bx=P(s<0?-LCX:16)+i,by=Q(-9)+j;x.beginPath();if(((i+j)/12)%2){x.moveTo(bx,by);x.lineTo(bx+6,by+6)}else{x.moveTo(bx+6,by);x.lineTo(bx,by+6)}x.stroke()}}
    // labs: white clean-room tiles
    for(const [x0,z0,x1,z1] of [[-LCX,-LCZ,-16,-9],[16,-LCZ,LCX,-9],[-LCX,9,-16,LCZ],[16,9,LCX,LCZ]]){x.fillStyle='#8e9ca4';x.fillRect(...RR(x0,z0,x1,z1));x.strokeStyle='rgba(120,130,140,.45)';x.lineWidth=2;
      for(let i=x0;i<=x1;i++){x.beginPath();x.moveTo(P(i),Q(z0));x.lineTo(P(i),Q(z1));x.stroke()}for(let j=z0;j<=z1;j++){x.beginPath();x.moveTo(P(x0),Q(j));x.lineTo(P(x1),Q(j));x.stroke()}}
    // corridors: blue-grey epoxy, centre line
    for(const s of [-1,1]){const z0=s<0?-19:12,z1=s<0?-12:19;x.fillStyle='#35424b';x.fillRect(...RR(-16,z0,16,z1));x.setLineDash([30,24]);x.strokeStyle='rgba(240,240,230,.5)';x.lineWidth=4;x.beginPath();x.moveTo(P(-16),Q(s*15.5));x.lineTo(P(16),Q(s*15.5));x.stroke();x.setLineDash([]);
      x.strokeStyle='rgba(242,200,40,.8)';x.lineWidth=5;for(const zz of [z0+.4,z1-.4]){x.beginPath();x.moveTo(P(-16),Q(zz));x.lineTo(P(16),Q(zz));x.stroke()}}
    blotch(x,w,h,90,['rgba(0,0,0,.1)','rgba(255,255,255,.04)','rgba(60,90,40,.07)'],20,120);texNoise(x,w,h,140000,.06);
    // A continuous high-grip bypass, with matching wayfinding at the four doors from the old wings.
    const trace=(inset)=>{x.beginPath();x.moveTo(P(-39+inset+3.8),Q(-30+inset));
      x.lineTo(P(39-inset-3.8),Q(-30+inset));x.quadraticCurveTo(P(39-inset),Q(-30+inset),P(39-inset),Q(-30+inset+3.8));
      x.lineTo(P(39-inset),Q(30-inset-3.8));x.quadraticCurveTo(P(39-inset),Q(30-inset),P(39-inset-3.8),Q(30-inset));
      x.lineTo(P(-39+inset+3.8),Q(30-inset));x.quadraticCurveTo(P(-39+inset),Q(30-inset),P(-39+inset),Q(30-inset-3.8));
      x.lineTo(P(-39+inset),Q(-30+inset+3.8));x.quadraticCurveTo(P(-39+inset),Q(-30+inset),P(-39+inset+3.8),Q(-30+inset));x.closePath();x.stroke()};
    x.strokeStyle='#303c43';x.lineWidth=7.1*U;trace(0);
    x.strokeStyle='rgba(77,174,157,.74)';x.lineWidth=3.5;trace(-3.43);trace(3.43);
    x.strokeStyle='rgba(199,226,223,.36)';x.lineWidth=3;x.setLineDash([26,23]);trace(0);x.setLineDash([]);
    for(const s of [-1,1])for(const z of [-14,14]){
      x.strokeStyle='rgba(142,215,201,.59)';x.lineWidth=4;
      for(const dz of [-1.6,1.6]){x.beginPath();x.moveTo(P(s*35),Q(z+dz));x.lineTo(P(s*38),Q(z+dz));x.stroke()}
    }
    x.font='800 24px Arial';x.fillStyle='rgba(162,226,216,.72)';x.textAlign='center';x.textBaseline='middle';
    x.fillText('ЗОВНІШНІЙ ОБ’ЇЗД',P(0),Q(-32.5));x.fillText('КІЛЬЦЕ · БЕЗПЕЧНИЙ ОБ’ЇЗД',P(0),Q(32.5));
    for(const s of [-1,1])for(const z of [-21,21]){x.save();x.translate(P(s*42.1),Q(z));x.rotate(s*Math.PI/2);x.fillText(s>0?'СЕКТОР СХІД':'СЕКТОР ЗАХІД',0,0);x.restore()}
    // Route to the central service bridge. End the paint before the grate begins.
    x.strokeStyle='rgba(185,235,239,.63)';x.lineWidth=4.5;
    for(const s of [-1,1]){
      for(const zz of [-1.65,1.65]){x.beginPath();x.moveTo(P(s*9.15),Q(zz));x.lineTo(P(s*14.4),Q(zz));x.stroke()}
      for(const xx of [10.25,12.25,14.25]){x.beginPath();x.moveTo(P(s*(xx+.36)),Q(-.46));x.lineTo(P(s*(xx-.36)),Q(0));x.lineTo(P(s*(xx+.36)),Q(.46));x.stroke()}
    }
    // Diegetic floor wayfinding: black/yellow hazard borders, matte epoxy,
    // a blue coolant duct stripe and sector identifiers, not luminous clutter.
    x.lineWidth=5;x.strokeStyle='#739ca7';x.setLineDash([14,10]);
    for(const z of [-8.5,8.5]){x.beginPath();x.moveTo(P(-6),Q(z));x.lineTo(P(6),Q(z));x.stroke()}
    x.setLineDash([]);x.font='800 28px Arial';x.fillStyle='#dde5e4';
    for(const [a,b,t] of [[-11,-9.6,'01 · КОНТУР А'],[11,9.6,'02 · КОНТУР А'],[-26,-5.7,'03 · КОНТУР Б'],[26,5.7,'04 · КОНТУР Б']])x.fillText(t,P(a),Q(b));
    // basins: glow halo + hazard band
    for(const p of LPITS){const cx=P(p.x),cz=Q(p.z),R=Math.max(p.hw,p.hd)+4;const gr=x.createRadialGradient(cx,cz,Math.min(p.hw,p.hd)*U,cx,cz,R*U);gr.addColorStop(0,'rgba(88,190,126,.25)');gr.addColorStop(1,'rgba(88,190,126,0)');x.fillStyle=gr;x.fillRect(cx-R*U,cz-R*U,R*2*U,R*2*U);
      x.save();x.beginPath();x.rect(...RR(p.x-p.hw-.9,p.z-p.hd-.9,p.x+p.hw+.9,p.z+p.hd+.9));x.rect(...RR(p.x-p.hw,p.z-p.hd,p.x+p.hw,p.z+p.hd));x.clip('evenodd');x.fillStyle='#f2c22e';x.fillRect(...RR(p.x-p.hw-1,p.z-p.hd-1,p.x+p.hw+1,p.z+p.hd+1));
      x.fillStyle='#16181a';for(let i=-80;i<80;i++){const bx=P(p.x-p.hw-1)+i*22;x.beginPath();x.moveTo(bx,Q(p.z-p.hd-1));x.lineTo(bx+11,Q(p.z-p.hd-1));x.lineTo(bx+11-400,Q(p.z-p.hd-1)+400);x.lineTo(bx-400,Q(p.z-p.hd-1)+400);x.fill()}x.restore();
      for(let i=0;i<30;i++){const a=Math.random()*7,d=(Math.max(p.hw,p.hd)+1+Math.random()*2)*U,r=4+Math.random()*12;x.fillStyle=`rgba(${100+Math.random()*60},${200+Math.random()*55},60,${.12+Math.random()*.2})`;x.beginPath();x.ellipse(cx+Math.cos(a)*d*p.hw/Math.max(p.hw,p.hd),cz+Math.sin(a)*d*p.hd/Math.max(p.hw,p.hd),r,r*.6,a,0,7);x.fill()}}
    // door thresholds
    for(const [dx,dz,ax] of LDOORS){x.save();x.translate(P(dx),Q(dz));if(ax)x.rotate(Math.PI/2);x.fillStyle='#f2c22e';x.fillRect(-LDW*U,-.45*U,LDW*2*U,.9*U);x.fillStyle='#16181a';for(let i=-LDW*U;i<LDW*U;i+=16)x.fillRect(i,-.45*U,8,.9*U);x.restore()}
    // vents
    for(const [vx,vz] of LVENTS){x.fillStyle='rgba(242,194,46,.85)';x.beginPath();x.arc(P(vx),Q(vz),1.9*U,0,7);x.arc(P(vx),Q(vz),1.6*U,0,7,true);x.fill();x.fillStyle='#202326';x.beginPath();x.arc(P(vx),Q(vz),1.2*U,0,7);x.fill();
      x.strokeStyle='#5a6068';x.lineWidth=4;for(let i=-4;i<=4;i++){const hh=Math.sqrt(Math.max(0,1.44-(i*.26)**2))*U;x.beginPath();x.moveTo(P(vx+i*.26),Q(vz)-hh);x.lineTo(P(vx+i*.26),Q(vz)+hh);x.stroke()}}
    // room names
    x.textAlign='center';x.textBaseline='middle';x.font='900 64px Arial Black,Arial';x.fillStyle='rgba(30,36,44,.28)';
    for(const [t,a,b] of [['БІОСЕКТОР',-25,-21.5],['КАРАНТИН',25,-23.2],['АРХІВ',-25,23.2],['ЕНЕРГОБЛОК',25,21.5]])x.fillText(t,P(a),Q(b));
    x.fillStyle='rgba(240,240,230,.16)';x.fillText('РЕАКТОР А',P(-25),Q(-6.7));x.fillText('РЕАКТОР Б',P(25),Q(6.7));x.font='900 80px Arial Black,Arial';x.fillText('КОНТУР ОХОЛОДЖЕННЯ',P(0),Q(-10.2));
    x.font='bold 40px Arial';x.fillStyle='rgba(242,194,46,.6)';x.fillText('СЕКТОР B ▶',P(-11),Q(-15.5));x.fillText('◀ СЕКТОР C',P(11),Q(15.5))});
  const sh=new THREE.Shape();sh.moveTo(-LX,-LZ);sh.lineTo(LX,-LZ);sh.lineTo(LX,LZ);sh.lineTo(-LX,LZ);sh.lineTo(-LX,-LZ);
  for(const p of LPITS){const hp=new THREE.Path();hp.moveTo(p.x-p.hw,-(p.z-p.hd));hp.lineTo(p.x-p.hw,-(p.z+p.hd));hp.lineTo(p.x+p.hw,-(p.z+p.hd));hp.lineTo(p.x+p.hw,-(p.z-p.hd));hp.lineTo(p.x-p.hw,-(p.z-p.hd));sh.holes.push(hp)}
  const fg=new THREE.ShapeGeometry(sh),pa=fg.attributes.position,uv=fg.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,(pa.getX(i)+LX)/(2*LX),(pa.getY(i)+LZ)/(2*LZ));fg.rotateX(-Math.PI/2);
  arenaSurfaces.set('lab',tex);
  const floor=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({map:tex,roughness:.7,metalness:.15}));floor.receiveShadow=true;g.add(floor);
  // basins: sheer concrete drop that glows towards the poison, bubbling surface
  const shaftT=cg('labShaft2',()=>canvasTex(64,128,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#5a6066');gr.addColorStop(.15,'#3a4044');gr.addColorStop(.6,'#2c4a2a');gr.addColorStop(1,'#8aff4a');x.fillStyle=gr;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(0,0,0,.3)';for(let i=0;i<h;i+=20)x.fillRect(0,i,w,2);x.fillStyle='rgba(150,255,90,.35)';for(let i=0;i<14;i++)x.fillRect(Math.random()*w,h*.3+Math.random()*h*.7,2,8+Math.random()*24)}));
  const shaftM=new THREE.MeshBasicMaterial({map:shaftT,side:THREE.DoubleSide}),rimM=std(0xb8bcc2,{metalness:.7,roughness:.3});
  for(const p of LPITS){for(const [ox,oz,L,a] of [[0,-p.hd,p.hw*2,0],[0,p.hd,p.hw*2,Math.PI],[-p.hw,0,p.hd*2,Math.PI/2],[p.hw,0,p.hd*2,-Math.PI/2]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(L,1.3),shaftM);m.position.set(p.x+ox,-.65,p.z+oz);m.rotation.y=a;g.add(m)}
    const l=new THREE.Mesh(new THREE.PlaneGeometry(p.hw*2,p.hd*2).rotateX(-Math.PI/2),toxMat());l.position.set(p.x,-1.2,p.z);g.add(l);
    for(const [ox,oz,w2,d2] of [[0,-p.hd,p.hw*2+.16,.16],[0,p.hd,p.hw*2+.16,.16],[-p.hw,0,.16,p.hd*2],[p.hw,0,.16,p.hd*2]]){const r=new THREE.Mesh(box(w2,.1,d2),rimM);r.position.set(p.x+ox,.03,p.z+oz);g.add(r)}
    const gl=new THREE.Sprite(glowMat(0x7aff3a));gl.scale.setScalar(Math.max(p.hw,p.hd)*3);gl.position.set(p.x,-.4,p.z);gl.material.opacity=.3;g.add(gl)}
  mapAnim.push((t,dt)=>{toxU.uT.value=t;if(!g.visible||!G||G.state==='menu')return;dt=dt||.016;for(const p of LPITS){const A=p.hw*p.hd;if(Math.random()<dt*A*.08){spawn('spr',toxSmokeM,p.x+rnd(-p.hw,p.hw)*.8,-1.6,p.z+rnd(-p.hd,p.hd)*.8,rnd(-.3,.3),rnd(1,1.8),rnd(-.3,.3),rnd(1.4,2.2),{g:0,grow:1.4,fade:true,s:2.2})}
    if(Math.random()<dt*A*.25){const bx=p.x+rnd(-p.hw,p.hw)*.85,bz=p.z+rnd(-p.hd,p.hd)*.85;for(let i=0;i<3;i++)spawn(pGeo.cube,toxDropM,bx,-1.15,bz,rnd(-1,1),rnd(2,4),rnd(-1,1),rnd(.4,.7),{g:-14})}}});
  // walls: white lab partitions with a teal top line; outer concrete with pipes
  const wallM=std(0xc0cbd0,{roughness:.62}),baseM=std(0x303840,{roughness:.65}),capM=std(0xd2a345,{metalness:.25,roughness:.48}),WH=2.1;
  for(const [x1,z1,x2,z2] of LSEG){const L=Math.hypot(x2-x1,z2-z1);if(L<.2)continue;const a=-Math.atan2(z2-z1,x2-x1),mx=(x1+x2)/2,mz=(z1+z2)/2;
    const w=new THREE.Mesh(box(L+.3,WH,.36),wallM);w.position.set(mx,WH/2,mz);w.rotation.y=a;w.castShadow=w.receiveShadow=true;g.add(w);
    const b=new THREE.Mesh(box(L+.32,.3,.4),baseM);b.position.set(mx,.15,mz);b.rotation.y=a;g.add(b);const c=new THREE.Mesh(box(L+.34,.08,.4),capM);c.position.set(mx,WH+.04,mz);c.rotation.y=a;g.add(c)}
  const conc=std(0x6a7078,{roughness:.9}),pipeM=[std(0x3a8a3a,{metalness:.5,roughness:.4}),std(0xd8a020,{metalness:.5,roughness:.4}),std(0x8a9098,{metalness:.6,roughness:.35})];
  for(const [x,z,w,d] of [[0,-LZ-.4,LX*2+1.6,.8],[0,LZ+.4,LX*2+1.6,.8],[-LX-.4,0,.8,LZ*2],[LX+.4,0,.8,LZ*2]]){const m=new THREE.Mesh(box(w,3.2,d),conc);m.position.set(x,1.6,z);m.castShadow=m.receiveShadow=true;g.add(m);
    for(let k=0;k<3;k++){const along=w>d,pp=new THREE.Mesh(cyl(.13+k*.04,.13+k*.04,along?w:d,10),pipeM[k]);pp.rotation.set(along?0:Math.PI/2,0,along?Math.PI/2:0);pp.position.set(x+(along?0:Math.sign(x)*-.55),2.2+k*.36,z+(along?Math.sign(z)*-.55:0));g.add(pp)}}
  // closed technical rooms between corridors and the outer wall: roofs with machinery
  const roofM=new THREE.MeshStandardMaterial({roughness:.8,map:canvasTex(256,64,(x,w,h)=>{x.fillStyle='#2e3338';x.fillRect(0,0,w,h);x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2;for(let i=0;i<w;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}})});
  for(const [cx,cz,hw,hd] of LBLK){const r=new THREE.Mesh(box(hw*2,.25,hd*2),roofM);r.position.set(cx,WH+.12,cz);r.receiveShadow=true;g.add(r);
    for(let i=-12;i<=12;i+=6){const u=new THREE.Mesh(box(2.2,.9,1.6),std(0xa8b0b8,{metalness:.5,roughness:.4}));u.position.set(cx+i,WH+.7,cz+rnd(-.6,.6));u.castShadow=true;g.add(u);const fan=new THREE.Mesh(cyl(.55,.55,.06,14),std(0x1a1c20));fan.position.set(cx+i,WH+1.17,u.position.z);g.add(fan)}
    const pp=new THREE.Mesh(cyl(.25,.25,hw*2,10),pipeM[0]);pp.rotation.z=Math.PI/2;pp.position.set(cx,WH+.45,cz+(cz<0?-hd+.6:hd-.6));g.add(pp)}
  // ceiling lamps (glows) over rooms
  for(const [lx,lz] of [[-10,-6],[10,-6],[-10,6],[10,6],[0,-15.5],[0,15.5],[-25,-17],[25,-17],[-25,17],[25,17],[-30,0],[30,0]]){const gl=new THREE.Sprite(glowMat(0xd8ffe8));gl.scale.setScalar(5);gl.material.opacity=.35;gl.position.set(lx,3.4,lz);g.add(gl)}
  const logo=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#18252c';x.fillRect(0,0,w,h);x.fillStyle='#d2a345';x.fillRect(0,0,18,h);x.fillRect(w-18,0,18,h);x.fillStyle='#dae9e9';x.font='900 54px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('PATY / SECTOR 09',w/2,44);x.fillStyle='#9fb5bd';x.font='700 25px Arial';x.fillText('CONTAINMENT FACILITY',w/2,98)});
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(6,1.5),new THREE.MeshBasicMaterial({map:logo}));m.position.set(0,1.3,12.2);g.add(m);const m2=m.clone();m2.position.set(0,1.3,-12.2);m2.rotation.y=Math.PI;g.add(m2)}
  // conveyors in the corridors
  const beltT=cg('labBelt',()=>{const t=canvasTex(128,128,(x,w,h)=>{x.fillStyle='#24262a';x.fillRect(0,0,w,h);x.fillStyle='#2e3136';for(let i=0;i<w;i+=16)x.fillRect(i,0,8,h);x.fillStyle='#f2c22e';x.beginPath();x.moveTo(20,20);x.lineTo(70,64);x.lineTo(20,108);x.lineTo(44,108);x.lineTo(94,64);x.lineTo(44,20);x.fill()});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t});
  for(const b of LBELT){const L=b.x1-b.x0,t=beltT.clone();t.needsUpdate=true;t.repeat.set(L/2.6,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(L,2.6).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:t,roughness:.8}));m.position.set((b.x0+b.x1)/2,.03,b.z);if(b.dir<0)m.rotation.y=Math.PI;m.receiveShadow=true;g.add(m);
    mapAnim.push(tt=>{t.offset.x=-tt*4/2.6});for(const s of [-1,1]){const fr=new THREE.Mesh(box(L+.6,.12,.2),std(0xf2c22e,{roughness:.5}));fr.position.set((b.x0+b.x1)/2,.06,b.z+s*1.42);g.add(fr)}
    for(const ex of [b.x0-.3,b.x1+.3]){const r=new THREE.Mesh(cyl(.25,.25,2.8,14),rimM);r.rotation.x=Math.PI/2;r.position.set(ex,.05,b.z);g.add(r)}}
  // lab benches with fume hoods and glowing flasks
  const white=std(0xe8ecee,{roughness:.4}),glassM=new THREE.MeshStandardMaterial({color:0xcff0ff,transparent:true,opacity:.28,roughness:.05,metalness:.4,depthWrite:false}),fl=[0x8aff3a,0x4ad8ff,0xff4ad8,0xffd23a].map(c=>new THREE.MeshBasicMaterial({color:c}));
  for(const [x,z,a] of LBENCH){const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=a;g.add(b);const top=new THREE.Mesh(box(4.2,.9,1),white);top.position.y=.45;top.castShadow=true;b.add(top);
    const hood=new THREE.Mesh(box(1.6,1.1,.9),glassM);hood.position.set(-1.1,1.45,-.05);b.add(hood);const hc=new THREE.Mesh(box(1.7,.12,1),white);hc.position.set(-1.1,2.05,-.05);b.add(hc);
    for(let i=0;i<6;i++){const f=new THREE.Mesh(cyl(.06+Math.random()*.06,.12,.3+Math.random()*.2,8),fl[i%4]);f.position.set(.2+i*.32,1.05,rnd(-.25,.25));b.add(f)}}
  // Reactor vessels stay entirely inside their existing 1.4m collision radius.
  const reactorSteel=std(0x576a75,{metalness:.58,roughness:.43}),reactorSeal=std(0x18272f,{metalness:.18,roughness:.65}),reactorCopper=std(0xb48b4e,{metalness:.55,roughness:.46});
  for(const s of [-1,1]){const cx=s*32.3;const vessel=new THREE.Mesh(cyl(1.17,1.26,2.65,20),reactorSteel);vessel.position.set(cx,1.33,0);vessel.castShadow=true;g.add(vessel);
    for(const y of [.22,.85,2.22,2.64]){const r=new THREE.Mesh(cyl(1.31,1.31,.18,20),reactorSeal);r.position.set(cx,y,0);g.add(r)}
    const cap=new THREE.Mesh(cyl(.62,1.16,.52,16),reactorSteel);cap.position.set(cx,2.98,0);g.add(cap);
    const eye=new THREE.Mesh(cyl(1.24,1.24,.31,20,1,true),new THREE.MeshBasicMaterial({color:0x68afbd}));eye.position.set(cx,1.85,0);g.add(eye);
    for(let i=0;i<6;i++){const a=i*Math.PI/3,h=new THREE.Mesh(cyl(.075,.075,2.15,8),reactorCopper);h.position.set(cx+Math.cos(a)*1.21,1.28,Math.sin(a)*1.21);g.add(h)}
    const top=new THREE.Mesh(cyl(.32,.43,.27,12),reactorCopper);top.position.set(cx,3.37,0);g.add(top)
  }
  // Existing roofs: isolated ventilation banks with routed conduits. No new solid
  // objects on playable floor, no shadow lights, screen-space passes or emitters.
  const duct=std(0x5b6971,{metalness:.48,roughness:.49});
  for(const z of [-22.5,22.5]){const m=new THREE.Mesh(box(26,.28,.7),duct);m.position.set(0,3.2,z);g.add(m);
    for(const x of [-10,-5,0,5,10]){const p=new THREE.Mesh(box(.32,.36,2.5),duct);p.position.set(x,3.2,z);g.add(p)}}

  const outF=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),std(0x1c2024,{roughness:1}));outF.position.y=-1.38;g.add(outF);
  // Junction hardware is inset into the outside wall, above the running surface.
  const gateM=std(0x334049,{metalness:.44,roughness:.43}),edgeM=std(0x4ca39b,{emissive:0x235c56,roughness:.42});
  for(const s of [-1,1]){
    for(const x of [-32,-8,8,32]){
      const cab=new THREE.Mesh(box(2.8,1.2,.3),gateM);cab.position.set(x,1.43,s*(LZ-.04));g.add(cab);
      const l=new THREE.Mesh(box(2.15,.095,.34),edgeM);l.position.set(x,1.75,s*(LZ-.115));g.add(l);
    }
    for(const z of [-27,-9,9,27]){
      const cab=new THREE.Mesh(box(.3,1.4,2.4),gateM);cab.position.set(s*(LX-.04),1.48,z);g.add(cab);
      const l=new THREE.Mesh(box(.34,.095,1.9),edgeM);l.position.set(s*(LX-.115),1.85,z);g.add(l);
    }
  }
  floaters(g,4,0x2a3a2a,46)}

