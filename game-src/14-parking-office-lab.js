// ================= PARKING: LEVEL P2 — abandoned urban mobility hub =================
// Whole layout is authored from one geometry/markings/prop dataset. Open
// circulation routes and corner garages remain solid; only outer edges fall.
const PKX=30,PKZ=23,PKS={B:0,A:0,C:0,lift:0}; // compatibility diagnostics only
const PKROT111={x:-22.3,z:13.6,r:3.85,period:18};
const PKBOOTH=[23,-12.1],PKSTAIR=[-26,-18.7];
// Central low service islands (solid rectangular walls, not decorative ghosts).
const PKISLAND111=[[-9.5,0,5.9,1.9],[9.5,0,5.9,1.9]];
// Closed rectangles have signed interiors. Segment distance alone would
// accept a point in the middle of a solid island for a small pickup.
const PKSOLID111=[...PKISLAND111,[...PKSTAIR,1.66,1.51],[-27.8,10.3,.8,1.24],[-27.8,18.5,.8,1.24],[...PKBOOTH,.92,.92]];
function parkSolidDist111(x,z){let d=1e9;for(const [a,b,hx,hz] of PKSOLID111){
 const dx=Math.abs(x-a)-hx,dz=Math.abs(z-b)-hz;
 d=Math.min(d,Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz)))}return d}

const PKCOL111=[[-16.3,-13.7],[-4.75,-13.7],[4.75,-13.7],[19.1,-13.7],
 [-16.3,18.75],[-4.75,13.7],[4.75,13.7],[19.1,13.7],[-27,2.4],[27,2.4]];
// North EV bays and south public parking. The exact
// same list is used for paint and parked civilian props, never on a road.
const PKBAY111=[
 ...[-12.6,-8.8,-5.0,5.0,8.8,12.6,16.4].map((x,i)=>[x,-18.3,0,i<3?'EV':'N'+(i+1)]),
 ...[-12.6,-8.8,-5,5,8.8,12.6,16.4,22.0].map((x,i)=>[x,18.3,Math.PI,'S'+(i+1)])
];
const PKLANES111=[[-27,-8,27,-8],[-27,8,27,8],[0,-20.3,0,20.3],[-21.5,-11,-21.5,7],[20.7,-9,20.7,10]];
const PKCLEAR111=[[[-21.5,-8],[-21.5,7]],[[-21.5,-8],[20.7,-8]],[[20.7,-8],[20.7,8]],[[20.7,8],[-21.5,8]],[[0,-20],[0,20]]];
const PKGAPS=[[ -26,-20,-1],[20,27,-1],[-28,-22,1],[24,29,1]];
const parkEdge=(x,z)=>Math.min(PKX-Math.abs(x),PKZ-Math.abs(z));
const pkBayClear108=(x,z)=>PKBAY111.some(b=>Math.abs(b[0]-x)<.05&&Math.abs(b[1]-z)<.05);
// The floor plan is derived from the exact world-space footprints of the
// existing structures. No independent, oversized rectangular "concrete islands".
const PKPAD112=[
 ...PKISLAND111.map(([x,z,hx,hz],i)=>({x,z,hx,hz,type:i?'plant':'island'})),
 ...PKCOL111.map(([x,z])=>({x,z,hx:.64,hz:.64,type:'pillar'})),
 {x:PKSTAIR[0],z:PKSTAIR[1],hx:1.8,hz:1.65,type:'stair'},
 {x:PKBOOTH[0],z:PKBOOTH[1],hx:.96,hz:.96,type:'booth'},
 ...[-12.6,-8.8,-5].map(x=>({x:x-.12,z:-21.6,hx:.72,hz:.38,type:'ev'})),
 ...[-12.7,-3.3].map(z=>({x:26.8,z,hx:.24,hz:.24,type:'gantry'})),
 ...[10.3,18.5].map(z=>({x:-27.8,z,hx:.8,hz:1.25,type:'shelf'})),
 ...[-27,27].flatMap(x=>[-20,20].map(z=>({x,z,hx:.16,hz:.16,type:'pole'})))
];
// Movable clutter begins in marked storage pockets, never in the middle of
// the paved lanes, island aprons or parked-car stalls. It remains movable.
const PKPROP112=[[-20.8,-17.5,2.9,3.4],[22,-18.0,2.35,3.15],[-26.7,-1.1,1.95,2.3],[26.6,-.4,1.9,2.35],[26.3,17.4,1.85,2.55]];
const pkPropClear112=(x,z,r=0)=>PKPROP112.some(([a,b,hx,hz])=>Math.abs(x-a)+r<=hx&&Math.abs(z-b)+r<=hz);
const PKLOWCAR112=[[-34,-21,0],[-34,-16,Math.PI],[-34,11,0],[34,-16,0],[34,18,Math.PI],[-16,26,Math.PI/2],[6,-26,Math.PI/2],[17,26,Math.PI/2]];
// Real curbs and their ground-side marks share these exact segments and gaps.
function pkKerbSegments112(){
 const out=[];
 for(const sign of [-1,1]){let x=-PKX+.2;for(const [a,b] of PKGAPS.filter(q=>q[2]===sign)){out.push([x,sign*(PKZ-.15),a,sign*(PKZ-.15)]);x=b}out.push([x,sign*(PKZ-.15),PKX-.2,sign*(PKZ-.15)])}
 for(const sign of [-1,1])out.push([sign*(PKX-.15),-PKZ+.2,sign*(PKX-.15),PKZ-.2]);return out;
}
const PKFLOOR=()=>cg('pkFloorP2112',()=>{const tex=canvasTex(PKX*64,PKZ*64,(c,w,h)=>{
 const X=x=>(x+PKX)*32,Z=z=>(z+PKZ)*32;const rect=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(X(x),Z(z),a*32,b*32)};
 const seg=(x,z,a,b,col,lw=3,dash=[])=>{c.strokeStyle=col;c.lineWidth=lw;c.setLineDash(dash);c.beginPath();c.moveTo(X(x),Z(z));c.lineTo(X(a),Z(b));c.stroke();c.setLineDash([])};
 const label=(x,z,t,size=30,col='#ece6db',a=0)=>{c.save();c.translate(X(x),Z(z));c.rotate(a);c.fillStyle=col;c.font='bold '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,0);c.restore()};
 const arrow=(x,z,a,col='#e7e5df',s=1)=>{c.save();c.translate(X(x),Z(z));c.rotate(a);c.scale(s,s);c.fillStyle=col;c.beginPath();c.moveTo(-44,-8);c.lineTo(13,-8);c.lineTo(13,-24);c.lineTo(43,0);c.lineTo(13,24);c.lineTo(13,8);c.lineTo(-44,8);c.closePath();c.fill();c.restore()};
 // One continuous asphalt/concrete driving slab, with specific marked pads
 // only where actual objects sit. A cosmetic apron is not a fake sidewalk.
 c.fillStyle='#656b6a';c.fillRect(0,0,w,h);
 // Parking groups lie entirely outside the 8.2 m traffic corridors.
 for(const [x,z,a,b,col] of [[-14.4,-22.3,10.8,7.85,'#526c67'],[3.6,-22.3,14.6,7.85,'#606867'],[-14.4,14.45,10.8,7.85,'#746857'],[3.6,14.45,20.15,7.85,'#746857'],[-29.1,9.3,11.1,12.95,'#465b66'],[24,-21.9,5.3,8.35,'#685f75']])rect(x,z,a,b,col);
 // Reserved utility staging areas are flat paint, not new obstacles.
 for(const [x,z,hx,hz] of PKPROP112)rect(x-hx,z-hz,hx*2,hz*2,'#777367');
 // Slab seams and material wear behind paint.
 for(let x=-30;x<31;x+=6)seg(x,-23,x,23,'rgba(44,40,32,.23)',2);
 for(let z=-23;z<24;z+=5.75)seg(-30,z,30,z,'rgba(44,40,32,.23)',2);
 blotch(c,w,h,140,['rgba(38,33,26,.17)','rgba(255,244,218,.13)','rgba(79,67,53,.13)'],16,180);texNoise(c,w,h,125000,.12);
 // Baked light pools; deliberately behind crisp functional markings.
 for(const [x,z,col] of [[-10,-9,'252,240,191'],[10,-9,'215,239,255'],[-10,9,'255,222,164'],[10,9,'255,225,172'],[-21,13,'177,223,246'],[23,-8,'217,198,255']]){
 const g=c.createRadialGradient(X(x),Z(z),0,X(x),Z(z),190);g.addColorStop(0,'rgba('+col+',.21)');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(X(x)-190,Z(z)-190,380,380)}
 // Lane lines split at intersections; central passage matches the 7.2m
 // physical gap between the islands, not an overlapping 8m painted road.
 for(const z of [-8,8])for(const [l,r] of [[-26,-22.5],[-19.8,-4.2],[4.2,19.1],[22.3,26]])seg(l,z,r,z,'#d7c78c',3,[37,32]);
 for(const x of [-21.5,20.7])seg(x,-3.75,x,3.75,'#d7c78c',3,[37,32]);
 for(const [u,v] of [[-20.3,-12.1],[-3.8,-2.9],[2.9,3.8],[12.1,20.3]])seg(0,u,0,v,'#d7c78c',3,[37,32]);
 for(const z of [-12.1,-3.9,3.9,12.1]){seg(-28,z,-25.1,z,'rgba(235,231,217,.73)',3);seg(-17.8,z,-3.6,z,'rgba(235,231,217,.73)',3);seg(3.6,z,17,z,'rgba(235,231,217,.73)',3);seg(24.4,z,28,z,'rgba(235,231,217,.73)',3)}
 for(const x of [-3.6,3.6]){seg(x,-22,x,-12.1,'#e1ddd1',3);seg(x,12.1,x,22,'#e1ddd1',3)}
 for(const [x,z,a] of [[-9,-8,0],[8,-8,0],[8,8,Math.PI],[-9,8,Math.PI],[0,-16,Math.PI/2],[0,15,-Math.PI/2],[-21.5,-1.7,Math.PI/2],[20.7,1.7,-Math.PI/2]])arrow(x,z,a);
 // All stalls, stop blocks, identifiers and actual parked cars share PKBAY111.
 for(const [x,z,a,n] of PKBAY111){const hw=1.4,hd=3.05;c.save();c.translate(X(x),Z(z));c.rotate(a);c.strokeStyle=n==='EV'?'#9ae7c3':'#d9d4c4';c.lineWidth=3;
 c.beginPath();c.moveTo(-hw*32,hd*32);c.lineTo(-hw*32,-hd*32);c.lineTo(hw*32,-hd*32);c.lineTo(hw*32,hd*32);c.stroke();
 if(n==='EV'){c.fillStyle='rgba(87,231,173,.14)';c.fillRect(-hw*32,-hd*32,hw*64,hd*64);c.font='bold 43px Arial';c.fillStyle='#8de9c3';c.textAlign='center';c.textBaseline='middle';c.fillText('⚡',0,0)}
 c.fillStyle='#e7e2d5';c.font='bold 20px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(n==='EV'?'ЗАРЯД':n,0,(hd-.42)*32);c.restore()}
 // Zebra crossings now lead from the public/EV aisle to the ends of the
 // actual raised islands, with painted pedestrian approaches on the slab.
 for(const [x,z,hx,hz] of PKISLAND111){
  const px=x+Math.sign(x)*(hx-1.25);
  for(const sign of [-1,1]){
   for(let q=4.22;q<12.0;q+=.72)rect(px-.72,sign*q-.17,1.44,.34,'#d8dbd2');
   seg(px-.72,sign*(hz+.23),px-.72,sign*4.05,'#c7c9bd',2,[9,7]);
   seg(px+.72,sign*(hz+.23),px+.72,sign*4.05,'#c7c9bd',2,[9,7]);
   seg(px-.72,sign*12.15,px-.72,sign*14.15,'#c7c9bd',2,[9,7]);
   seg(px+.72,sign*12.15,px+.72,sign*14.15,'#c7c9bd',2,[9,7]);
  }
 }
 for(const x of [-27,24.3]){seg(x,-10.7,x,-5.3,'#eee9d9',8);label(x+(x<0?1.35:-1.35),-8,'STOP',24,'#f5e8ce',x<0?Math.PI/2:-Math.PI/2)}
 for(const [x,z,hx,hz] of PKPROP112){
  c.strokeStyle='#c1ab72';c.lineWidth=3;c.setLineDash([12,8]);c.strokeRect(X(x-hx),Z(z-hz),hx*64,hz*64);c.setLineDash([]);
  for(const a of [-1,1])for(const b of [-1,1]){seg(x+a*(hx-.12),z+b*(hz-.12),x+a*(hx-.42),z+b*(hz-.12),'#d0b77a',4);seg(x+a*(hx-.12),z+b*(hz-.12),x+a*(hx-.12),z+b*(hz-.42),'#d0b77a',4)}
 }
 // Tight footprint marks, with only a narrow safety border. Both central
 // aprons are centered and identical; no offset rectangular background.
 for(const {x,z,hx,hz,type} of PKPAD112){
 const main=type==='island'||type==='plant',margin=main?.18:.12;
 rect(x-hx-margin,z-hz-margin,2*(hx+margin),2*(hz+margin),main?'#b8a769':'#ac9d65');
 rect(x-hx,z-hz,2*hx,2*hz,main?'#727777':'#4c5657');
 if(main){for(let dx=-hx+.7;dx<hx;dx+=.7)seg(x+dx,z-hz,x+dx,z+hz,'rgba(37,44,43,.18)',1)}
 }
 // Keep labels clear of physical columns and car stalls.
 label(-10.7,-14.05,'A · ЕНЕРГІЯ',29,'#b1eccb');label(12.4,14.05,'C · ПАРКУВАННЯ',27,'#f4dbb7');
 label(-22,19.8,'B · СЕРВІС',32,'#c6e7ea');label(26.5,-16.3,'D · ВИХІД',32,'#dbc5ee',Math.PI/2);
 for(const [i,[x,z,hx,hz]] of PKISLAND111.entries())label(x,z+(i?1:-1)*(hz+.73),i?'ТЕХНІЧНА ЗОНА':'ПІШОХІДНА ЗОНА',25,'#d8d5c8');
 label(0,0,'P2',64,'#e5e0cb');label(0,1.75,'HR HUB',20,'#d4d1c5');
 // The ring is centered precisely around the physical service rotor.
 {const t=PKROT111,R=t.r*32,cx=X(t.x),cz=Z(t.z);c.strokeStyle='#d2c17a';c.lineWidth=5;c.beginPath();c.arc(cx,cz,R+12,0,7);c.stroke();
 // Caution dashes precisely follow the rotating slab, not a fictional pit.
 for(let i=0;i<32;i++){const a=i*Math.PI/16;c.strokeStyle=i%2?'#313c43':'#e0bd72';c.lineWidth=6;c.beginPath();c.arc(cx,cz,R+5,a,a+Math.PI/21);c.stroke()}
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])arrow(t.x+Math.cos(a)*(t.r+1),t.z+Math.sin(a)*(t.r+1),a+Math.PI,'#a5e1e4',.5)}
 for(const [x,z] of [[-24.8,1.5],[24.8,1.5],[-27,-12],[25,8],[2,11],[-2,-11]]){rect(x-.7,z-.22,1.4,.44,'#364145');rect(x-.63,z-.16,1.26,.32,'#7c8584');for(let j=0;j<8;j++)rect(x-.61+j*.16,z-.15,.065,.30,'#313b40')}
 // Floor edge paint follows each actual curb and leaves every marked gap open.
 for(const [a,b,d,e] of pkKerbSegments112()){const horizontal=b===e,dx=horizontal?0:-Math.sign(a)*.28,dz=horizontal?-Math.sign(b)*.28:0;seg(a+dx,b+dz,d+dx,e+dz,'#c9a53b',6)}
 });finishSurface('parking',tex);return tex});
const PKROUGH=()=>cg('pkRoughP2112',()=>canvasTex(PKX*16,PKZ*16,(c,w,h)=>{c.fillStyle='#bebebe';c.fillRect(0,0,w,h);c.fillStyle='#8b8b8b';for(const z of [-8,8])c.fillRect(0,(z+PKZ-4)*8,w,64);blotch(c,w,h,31,['rgba(67,67,67,.7)','rgba(100,100,100,.5)'],4,24);texNoise(c,w,h,6000,.13)}));
const SFXP={siren(){tone(620,.32,'sawtooth',.045,980);setTimeout(()=>tone(980,.32,'sawtooth',.045,620),330)},alarm(){tone(1250,.09,'square',.03,1250)},rumble(){noise(.8,.3,160);tone(55,.7,'triangle',.2,30)},beep(){tone(1500,.06,'square',.03,1500)}};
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
// Open P2 level of a terraced concrete car park; no roof obscures play.
// Other decks, connection slopes and distant service buildings form the
// background, while all collision geometry is authored at the active level.
{const g=new THREE.Group();scene.add(g);mapGroups.parking=g;g.name='parkingP2';g.visible=false;
 const conc=std(0xa6a198,{roughness:.92}),edge=std(0x5c6366,{roughness:.79}),dark=std(0x303a44,{roughness:.85}),ink=std(0x222c36,{roughness:.85}),rail=std(0xb7b8ae,{roughness:.48,metalness:.4}),gr=std(0x36554e,{roughness:.78}),warm=std(0xaf8350,{roughness:.73}),purple=std(0x785b89,{roughness:.8});
 const lightA=new THREE.MeshBasicMaterial({color:0xc2ffe5}),lightC=new THREE.MeshBasicMaterial({color:0xffe6af}),lightD=new THREE.MeshBasicMaterial({color:0xdfbeff}),lightB=new THREE.MeshBasicMaterial({color:0xb8deff});
 const red=std(0x9c302a,{roughness:.78}),glass=std(0x375364,{roughness:.14,metalness:.36}),green=std(0x516e4d,{roughness:.95});
 const add=(par,geo,mat,x,y,z,rot=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=rot;par.add(m);return m};
 const bd=(par,w,h,d,m,x,y,z,a=0)=>add(par,box(w,h,d),m,x,y,z,a);
 const sign=(par,x,y,z,w,h,top,bot,col='#233646',a=0)=>{
   const tex=cg('pkSign111/'+top+'/'+bot,()=>canvasTex(512,160,(c,W,H)=>{c.fillStyle=col;c.fillRect(0,0,W,H);c.fillStyle='#dedbd0';c.fillRect(10,8,7,H-16);c.fillStyle='#f0eee3';c.font='900 48px Arial';c.textAlign='left';c.textBaseline='middle';c.fillText(top,36,55);c.font='bold 24px Arial';c.fillStyle='#d5dedf';c.fillText(bot,36,116)}));
   return add(par,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}),x,y,z,a)};
 const line=(par,x,y,z,w,d,m)=>bd(par,w,.065,d,m,x,y,z);
 const low=canvasTex(1248,976,(c,w,h)=>{const X=x=>(x+39)*16,Z=z=>(z+30.5)*16;
   c.fillStyle='#646966';c.fillRect(0,0,w,h);texNoise(c,w,h,27000,.13);
   const spots=[...PKLOWCAR112];
   const boxOf=([x,z,a])=>[x,z,Math.abs(Math.cos(a))*1.48+Math.abs(Math.sin(a))*2.45,Math.abs(Math.sin(a))*1.48+Math.abs(Math.cos(a))*2.45];
   for(const q of [...Array.from({length:11},(_,i)=>[-34,-26+i*5.2,0]),...Array.from({length:11},(_,i)=>[34,-26+i*5.2,0]),...Array.from({length:11},(_,i)=>[-27+i*5.2,26,Math.PI/2]),...Array.from({length:11},(_,i)=>[-27+i*5.2,-26,Math.PI/2])]){
    const [x,z,hx,hz]=boxOf(q);
    if(Math.abs(x)+hx>38.4||Math.abs(z)+hz>29.5||[-1,1].some(k=>Math.abs(x-k*35)<3.8+hx&&Math.abs(z-k*2)<10.9+hz)||spots.some(p=>{const [a,b,c,d]=boxOf(p);return Math.abs(a-x)<c+hx+.18&&Math.abs(b-z)<d+hz+.18}))continue;spots.push(q);
   }
   // Cars near the outer wall face along the aisle; rotate the bay with them.
   for(const [x,z,a] of spots){c.save();c.translate(X(x),Z(z));c.rotate(-a);c.strokeStyle='#c1c6bd';c.lineWidth=2;c.strokeRect(-1.48*16,-2.45*16,2.96*16,4.9*16);c.restore()}
   c.strokeStyle='#baa96d';c.lineWidth=2;c.setLineDash([25,20]);c.beginPath();c.moveTo(X(-28),Z(-20));c.lineTo(X(-28),Z(20));c.lineTo(X(28),Z(20));c.lineTo(X(28),Z(-20));c.closePath();c.stroke();c.setLineDash([]);
 });
 const floorM=new THREE.MeshStandardMaterial({map:low,roughness:.87,color:0x9a9d97});
 for(const y of [-5.2,-10.4]){const f=add(g,new THREE.PlaneGeometry(78,61).rotateX(-Math.PI/2),floorM,0,y,0);f.receiveShadow=true;
   bd(g,78,.6,61,edge,0,y-.33,0);
   for(const z of [-29.5,29.5]){bd(g,78,.8,.7,conc,0,y+.41,z);for(let x=-35;x<=35;x+=10){bd(g,1.0,4.7,1.2,conc,x,y+2.35,z);bd(g,4,.09,.3,lightB,x+3,y+4.4,z-.7*Math.sign(z))}}
   for(const x of [-38.4,38.4]){bd(g,.7,.75,60,edge,x,y+.4,0);for(let z=-24;z<=24;z+=8)bd(g,1.2,4.6,1.2,conc,x,y+2.3,z)}}
 // Two wide lower connection ramps join the P1 / P0 structure outside P2.
 for(const s of [-1,1]){const r=bd(g,7.3,.46,21.5,conc,s*35,-7.8,2*s);r.rotation.x=s*.235;for(const dx of [-3.6,3.6]){const a=bd(g,.25,.58,21.5,edge,s*35+dx,-7.5,2*s);a.rotation.x=s*.235}}
 const cars=[0x96383a,0x537a9c,0x9dadae,0x3e4547,0xa98b4d].map(c=>std(c,{roughness:.5,metalness:.25}));
 for(const y of [-5.2,-10.4])for(const [x,z,a] of PKLOWCAR112){const c=new THREE.Group();c.position.set(x,y,z);c.rotation.y=a;g.add(c);civilianDetail((geo,m,x,y,z)=>add(c,geo,m,x,y,z),cars[(Math.abs(x*7+z*11)|0)%5],glass,false,(Math.abs(x*7+z*11)|0)%2);mergeStatic(c)}
 // Perimeter frames, slatted guard panels and structural cross-beams. Low
 // at the viewing rim and no roof hanging over the gameplay area.
 for(const z of [-23.9,23.9]){bd(g,62,.45,.8,edge,0,-.12,z);
   for(let x=-29;x<=29;x+=7.25){bd(g,.46,1.5,.46,dark,x,.75,z);const l=Math.min(6.8,30.9-x);bd(g,l,.12,.17,rail,x+l/2,1.42,z);bd(g,l,.11,.14,edge,x+l/2,.74,z)}
 }
 for(const x of [-30.7,30.7]){bd(g,.8,.45,48,edge,x,-.12,0);for(let z=-20;z<=20;z+=6.7){bd(g,.44,1.45,.44,dark,x,.73,z);const l=Math.min(6.4,23.9-z);bd(g,.14,.12,l,rail,x,1.38,z+l/2)}}
 // Terrace silhouette at north and east; a warm concrete wall contrasts
 // electric green/blue zone accents. Skylight cutouts remain outside arena.
 for(const z of [-29.5,29.5]){bd(g,77,.7,1.2,conc,0,.4,z);for(const x of [-36,-18,0,18,36]){bd(g,1.8,5.9,1.7,conc,x,2.95,z);bd(g,1.8,.45,2,dark,x,5.85,z)}bd(g,77,.6,1.5,conc,0,5.9,z)}
 // Large P2 name and wayfinding at ends.
 bd(g,19,.58,1.8,ink,-10,5.4,-29.1);sign(g,-10,5.4,-28.15,17,1.65,'HARD RUMBLE  ·  HUB','P2 / МІСЬКИЙ ПАРКІНГ','#303a45');
 bd(g,17,.6,1.6,ink,17,5.5,-29.1);sign(g,17,5.45,-28.2,16,1.5,'ВИХІД →','D  ·  ВУЛИЦЯ / P1','#55435c');
 // Pillars have heavy steel protectors at wheel height and upper marker lamps.
 for(const [x,z] of PKCOL111){const m=z<0?gr:warm,li=z<0?lightA:lightC;bd(g,1.0,3.8,1.0,conc,x,1.9,z);bd(g,1.18,.24,1.18,edge,x,.12,z);bd(g,1.11,1.0,1.11,m,x,2.55,z);bd(g,1.15,.12,1.15,ink,x,.3,z);bd(g,1.1,.10,1.1,li,x,3.75,z);bd(g,.13,.8,.13,dark,x+.54,.85,z+.54);bd(g,.13,.8,.13,dark,x-.54,.85,z-.54)}
 // Two internal medians: west pedestrian/valet island and east plant room.
 for(const [i,[x,z,hx,hz]] of PKISLAND111.entries()){
   bd(g,hx*2,.48,hz*2,edge,x,.24,z);bd(g,hx*2-.25,.12,hz*2-.25,conc,x,.54,z);
   for(const sx of [-1,1]){bd(g,.42,.9,.42,dark,x+sx*(hx-.35),.96,z);bd(g,.45,.12,.45,i?lightC:lightA,x+sx*(hx-.35),1.42,z)}
   if(i===0){bd(g,4.2,.3,2.1,dark,x,.76,z);bd(g,3.9,.26,1.8,green,x,.98,z);for(let j=0;j<4;j++){const tx=x-1.6+j*1.07;add(g,cyl(.25,.33,.92,9),green,tx,1.4,z);add(g,cyl(.08,.11,.82,8),warm,tx,1.55,z)}
     for(const sx of [-3.8,3.8]){bd(g,.85,1.7,.73,ink,x+sx,1.45,z);bd(g,.65,.38,.07,lightA,x+sx,1.95,z+.4)}
   }else{bd(g,6.3,1.6,2.6,dark,x,1.4,z);bd(g,6.45,.22,2.7,rail,x,2.3,z);for(let j=0;j<5;j++)bd(g,.85,.58,.08,rail,x-2.6+j*1.3,1.65,z+1.35);bd(g,.11,.1,2.7,lightC,x-3.18,2.43,z);
     sign(g,x,1.12,z+1.37,3.4,.75,'VENT / D','ТЕХНІЧНА ЗОНА','#5b503f')}
 }
 // Street-entry ticket tower, small roof, directional portal and queuing.
 {const [x,z]=PKSTAIR;bd(g,3.3,3.2,3.0,conc,x,1.6,z);bd(g,3.6,.25,3.3,dark,x,3.32,z);bd(g,.06,2.2,1.3,glass,x+1.69,1.2,z);bd(g,.12,.34,1.7,lightA,x+1.75,2.8,z);sign(g,x+1.74,2.35,z,1.8,.65,'ВХІД','СХОДИ','#3d6555',Math.PI/2)}
 // Exit gate booth and overhead gantry, same physical footprint as barrier.
 {const [x,z]=PKBOOTH;bd(g,1.8,2.3,1.8,dark,x,1.15,z);bd(g,1.92,.17,1.92,purple,x,2.36,z);bd(g,1.72,.8,.08,glass,x,1.57,z+.93);bd(g,.08,.8,1.72,glass,x-.93,1.57,z);bd(g,1.8,.14,.18,lightD,x,2.5,z+.75);sign(g,x,2.12,z+.96,1.5,.38,'D / EXIT','ШЛАГБАУМ','#675172');
 for(const zz of [-12.7,-3.3])bd(g,.42,3.3,.42,ink,26.8,1.65,zz);bd(g,.5,.35,9.8,dark,26.8,3.28,-8);bd(g,.3,.08,9.5,lightD,26.8,3.05,-8);sign(g,26.8,3.77,-8,5.8,1.0,'ВИЇЗД →','D / P1','#66516f',Math.PI/2)}
 // Charging dispensers at the heads of EV bays, with protected cable trunks.
 for(const x of [-12.6,-8.8,-5.0]){bd(g,.85,1.55,.55,ink,x,.78,-21.6);bd(g,.72,.92,.07,gr,x,1.05,-21.29);bd(g,.44,.28,.05,lightA,x,1.22,-21.24);bd(g,.12,.75,.11,rail,x+.48,.53,-21.6);bd(g,.25,.48,.25,dark,x-.65,.24,-21.42)}
 // West service wall and tire shelves, with a bright blue industrial fascia.
 for(const [x,z] of [[-27.8,10.3],[-27.8,18.5]]){bd(g,1.5,2.2,2.4,dark,x,1.1,z);for(const h of [.4,1.12,1.85]){bd(g,1.6,.07,2.5,rail,x,h,z);for(const zz of [-.7,.6])add(g,cyl(.34,.34,.22,12).rotateZ(Math.PI/2),ink,x,h+.34,z+zz)}}
 bd(g,1.55,.12,5.7,lightB,-27.8,2.3,13.7);sign(g,-27.0,2.84,13.7,4.7,.92,'B · SERVICE','ШИНОМОНТАЖ','#425c70',Math.PI/2);
 // Overlook power pole, realistic drainage pipework and wall strips.
 for(const x of [-27,27])for(const z of [-20,20]){bd(g,.22,4.8,.22,dark,x,2.4,z);bd(g,2.6,.2,.4,edge,x,4.74,z);bd(g,2.4,.07,.29,z<0?lightA:lightC,x,4.57,z)}
 for(const z of [-29.5,29.5]){bd(g,74,.3,.33,red,0,2.35,z+(z<0?.95:-.95));for(let x=-32;x<=32;x+=16){bd(g,.25,2.0,.23,red,x,1.4,z+(z<0?.95:-.95));bd(g,8,.12,.25,lightB,x+4,5.5,z+(z<0?1:-1))}}
}
// The west side is a real, flush industrial vehicle turntable: its footprint
// is continuous concrete, unlike the old through-floor hole. Single rotating
// mesh and one emissive ring; no additional light, render pass or collider.
function parkRotorBuild111(S,par){
 const R=PKROT111.r,x=PKROT111.x,g=new THREE.Group(),deck=new THREE.Group();g.position.set(x,0,PKROT111.z);g.name='parking-rotor111';deck.name='rotor-deck111';g.add(deck);par.add(g);
 const tex=cg('pkRotorTop111',()=>canvasTex(512,512,(c,w,h)=>{
   const C=w/2; c.fillStyle='#485862';c.fillRect(0,0,w,h);
   const grd=c.createRadialGradient(C-60,C-70,16,C,C,C);grd.addColorStop(0,'#8596a0');grd.addColorStop(.8,'#465661');grd.addColorStop(1,'#293a42');c.fillStyle=grd;c.fillRect(0,0,w,h);
   // Bolted steel sectors and a pair of longitudinal tread rails. Everything
   // sits inside the drive surface, so there are no invisible obstructions.
   for(let i=0;i<12;i++){const a=i*Math.PI/6;c.save();c.translate(C,C);c.rotate(a);c.fillStyle=i%2?'#354751':'#52636d';c.beginPath();c.moveTo(0,0);c.arc(0,0,C-12,-.25,.25);c.closePath();c.fill();
     c.strokeStyle='#1d282e';c.lineWidth=2;c.beginPath();c.moveTo(0,17);c.lineTo(0,C-12);c.stroke();
     c.fillStyle='#a5b2b7';for(const r of [C-27,C-48,55]){c.beginPath();c.arc(0,r,3,0,Math.PI*2);c.fill()};c.restore()}
   for(const sx of [-1,1]){const xx=C+sx*70;c.fillStyle='#222e36';c.fillRect(xx-29,46,58,420);
    c.strokeStyle='#92a3ae';c.lineWidth=2;c.strokeRect(xx-29,46,58,420);
    for(let j=49;j<463;j+=12){c.strokeStyle=j%24===1?'#6a7b83':'#4b626e';c.lineWidth=2;c.beginPath();c.moveTo(xx-25,j);c.lineTo(xx+25,j+6);c.stroke()}}
   c.strokeStyle='#1b2832';c.lineWidth=18;c.beginPath();c.arc(C,C,C-14,0,Math.PI*2);c.stroke();
   c.strokeStyle='#e7b749';c.lineWidth=8;c.setLineDash([15,12]);c.beginPath();c.arc(C,C,C-15,0,Math.PI*2);c.stroke();c.setLineDash([]);
   c.fillStyle='#172930';c.beginPath();c.arc(C,C,50,0,Math.PI*2);c.fill();c.strokeStyle='#79d0d5';c.lineWidth=3;c.stroke();
   c.fillStyle='#a8e7e5';c.font='900 29px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('↻',C,C-8);c.font='bold 16px Arial';c.fillText('ROTOR',C,C+17);
   for(const z of [-1,1]){c.save();c.translate(C,C+z*163);if(z<0)c.rotate(Math.PI);c.strokeStyle='#ecf4e9';c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(-22,-7);c.lineTo(0,11);c.lineTo(22,-7);c.stroke();c.restore()}
   texNoise(c,w,h,15000,.12)
 }));
 const dm=cg('pkRotorMat111',()=>new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0x9ec8cf,emissiveIntensity:.23,roughness:.65,metalness:.38,envMapIntensity:.35}));
 const surface=new THREE.Mesh(cg('pkRotorDisk111',()=>new THREE.CircleGeometry(R,64).rotateX(-Math.PI/2)),dm);surface.position.y=.024;surface.receiveShadow=true;surface.userData.keep=true;deck.add(surface);
 // Two concentric rings: dark bearing housing and a clear phase signal.
 const race=new THREE.Mesh(cg('pkRotorRace111',()=>new THREE.RingGeometry(R,R+.18,64).rotateX(-Math.PI/2)),cg('pkRotorRaceMat111',()=>new THREE.MeshStandardMaterial({color:0x25383f,roughness:.6,metalness:.58})));
 race.position.y=.028;race.receiveShadow=true;g.add(race);
 const ringGeo=cg('pkRotorLed111',()=>{const parts=[];for(let i=0;i<16;i++){const a=i/16*2*Math.PI;
   parts.push([new THREE.RingGeometry(R+.19,R+.31,4,1,a,.28).rotateX(-Math.PI/2),new THREE.Matrix4()])}return mergeG(parts)});
 const ring=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:0x49aab0,toneMapped:false}));ring.position.y=.033;ring.userData.keep=true;g.add(ring);
 S.rotor111={g,deck,ring,t:0,phase:0,w:0};parkRotorVisual111(S,0)
}
// 18s cycle. Idle 5s, amber warning 2s, then 6s of alternating spinning
// including a gradual 0.6s acceleration and braking. Analytic angle matches
// replay/physics exactly and avoids accumulating drift from variable frame dt.
function parkRotorPose111(t){
 const cycle=Math.floor(Math.max(0,t)/PKROT111.period),u=Math.max(0,t)%PKROT111.period;
 const q=clamp(u-7,0,6),ramp=.6,maxW=.92,dir=cycle%2?-1:1;
 const integ=q<ramp?q*q/(2*ramp):q>6-ramp?5.4-(6-q)*(6-q)/(2*ramp):q-ramp*.5;
 const w=q<=0||q>=6?0:Math.min(1,q/ramp,(6-q)/ramp)*maxW*dir;
 return {a:(cycle%2?5.4*maxW:0)+dir*maxW*integ,w,phase:u>=7&&u<13?2:u>=5&&u<7?1:0}
}
function parkRotorVisual111(S,t){
 const R=S?.rotor111;if(!R)return null;const p=parkRotorPose111(t);
 R.deck.rotation.y=p.a;
 R.ring.material.color.setHex(p.phase===2?0x8bf6f2:p.phase===1?(Math.sin(t*13)>0?0xffc258:0x835926):0x49aab0);
 return p
}
function parkRotorOccupancy111(c){
 if(!c||!c.alive||c.falling||c.air||c.y>.16)return 0;
 const r=Math.hypot(c.x-PKROT111.x,c.z-PKROT111.z);
 return 1-clamp((r-(PKROT111.r-.9))/1.1,0,1)
}
function parkRotorTraction111(c,w,dt){
 const grip=parkRotorOccupancy111(c);if(!grip||!w||dt<=0)return false;
 const dx=c.x-PKROT111.x,dz=c.z-PKROT111.z,r=Math.hypot(dx,dz);
 // The only change is gradual tangential contact force plus mild yaw.
 // Cars retain their drive/dash and radial escape; no teleport, damage,
 // launch or locked movement, and no effect beyond the plate footprint.
 if(r>.001){const tx=dz/r,tz=-dx/r;
   const want=clamp(w*r-c.vx*tx-c.vz*tz,-5,5),push=want*(1-Math.exp(-2.2*grip*dt));
   c.vx+=tx*push;c.vz+=tz*push}
 c.w+=clamp(w-c.w,-1.7,1.7)*(1-Math.exp(-1.5*grip*dt));return true
}
function parkRotorUpdate111(S,dt,live,t){
 const R=S.rotor111;if(!R)return;
 const p=parkRotorVisual111(S,t),last=R.phase;R.phase=p.phase;R.w=p.w;R.t=t;
 if(!live)return;
 // Only an approaching/occupying player gets the warning, not the whole map.
 if(last!==p.phase&&p.phase===1&&G.player?.alive&&Math.hypot(G.player.x-PKROT111.x,G.player.z)<9){
   flash('⚠️ Ротор набирає оберти',1.25,true);SFXP.beep()
 }
 if(!p.w||G.online&&NET.role==='client')return;
 for(const c of G.cars)parkRotorTraction111(c,p.w,dt)
}
function parkStart(S){const root=S.root,tex=PKFLOOR(),fm=cg('pkFloorP2M111',()=>weatherMaterial(new THREE.MeshStandardMaterial({map:tex,roughness:.88,roughnessMap:PKROUGH(),envMapIntensity:.7}),'parking'));
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(PKX*2,PKZ*2).rotateX(-Math.PI/2),fm);if(staticAO102.parking(fm))floor.geometry.setAttribute('uv2',floor.geometry.attributes.uv.clone());floor.receiveShadow=true;root.add(floor);
 const side=new THREE.Mesh(box(PKX*2,.72,PKZ*2),cg('pkSide111',()=>std(0x69716e,{roughness:.91})));side.position.y=-.43;root.add(side);
 S.pk={floor};parkRotorBuild111(S,root);
 const wall=(x1,z1,x2,z2,r=.2,curb=false,g=new THREE.Group())=>{const w={x1,z1,x2,z2,r,g,on:true,solid:1};if(curb)w.curb=1;S.walls.push(w);return w};
 const rectWall=(x,z,hx,hz)=>{for(const [a,b,c,d] of [[x-hx,z-hz,x+hx,z-hz],[x+hx,z-hz,x+hx,z+hz],[x+hx,z+hz,x-hx,z+hz],[x-hx,z+hz,x-hx,z-hz]])wall(a,b,c,d,.16)};
 const obst=(x,z,r)=>S.obst.push({x,z,r,g:new THREE.Group(),on:true});
 for(const [x,z,r] of [...PKCOL111.map(([x,z])=>[x,z,.66]),[...PKBOOTH,1.3],[26.8,-12.7,.32],[26.8,-3.3,.32],[-27,-20,.28],[27,-20,.28],[-27,20,.28],[27,20,.28]])obst(x,z,r);
 for(const [x,z,hx,hz] of PKISLAND111)rectWall(x,z,hx,hz);
 rectWall(PKSTAIR[0],PKSTAIR[1],1.66,1.51);
 for(const x of [-12.6,-8.8,-5])obst(x,-21.6,.6);
 for(const z of [10.3,18.5])rectWall(-27.8,z,.8,1.24);
 // Low wheel stops and metal curbs at edges, gaps marked as exit lanes.
 const curbM=cg('pkP2Kerb111',()=>new THREE.MeshStandardMaterial({roughness:.73,map:canvasTex(128,16,(c)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#353b3b':'#d7c274';c.fillRect(i*16,0,16,16)}})}));
 const kerb=(x1,z1,x2,z2)=>{const L=Math.hypot(x2-x1,z2-z1),g=new THREE.Group(),m=new THREE.Mesh(box(L,.27,.25),curbM);m.position.set((x1+x2)/2,.135,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);g.add(m);root.add(g);wall(x1,z1,x2,z2,.18,true,g)};
 for(const q of pkKerbSegments112())kerb(...q);
 const m=cg('pkStopP2111',()=>std(0xe4c278,{roughness:.78})),pieces=[];
 for(const [x,z,a,n] of PKBAY111){if(n.startsWith('V'))continue;const zz=z+(z<0?-2.65:2.65);pieces.push([box(1.7,.12,.23),new THREE.Matrix4().makeTranslation(x,.06,zz)])}
 const stops=new THREE.Mesh(mergeG(pieces),m);stops.receiveShadow=true;root.add(stops);
 // Functional gate. It closes the exit lane but never both loop routes; bots
 // can detour around it, or break the arm at normal game collision thresholds.
 {const piv=new THREE.Group();piv.position.set(PKBOOTH[0],.95,PKBOOTH[1]+1);root.add(piv);
 const armM=cg('pkP2Arm111',()=>new THREE.MeshStandardMaterial({roughness:.52,map:canvasTex(256,16,c=>{for(let i=0;i<8;i++){c.fillStyle=i%2?'#b93c32':'#f2eee2';c.fillRect(i*32,0,32,16)}})}));
 const l=7.65,arm=new THREE.Mesh(box(.17,.17,l),armM);arm.position.z=l/2;piv.add(arm);const tip=new THREE.Sprite(glowMat(0xff3b3b));tip.position.set(0,.15,l-.1);tip.scale.setScalar(1.05);piv.add(tip);
 const w={x1:PKBOOTH[0],z1:PKBOOTH[1]+1.2,x2:PKBOOTH[0],z2:PKBOOTH[1]+1+l-.2,r:.22,g:new THREE.Group(),on:false,bar:1,piv,tip,arm,brk:0,ang:-1.45};piv.rotation.x=w.ang;S.walls.push(w);S.bar=w}
 // Existing oil grip hazard, but irregular semi-transparent surface rather
 // than a black apparent hole. Positions are off the marked primary routes.
  S.oil=[];const oilM=cg('pkOil111',()=>new THREE.MeshStandardMaterial({map:canvasTex(128,128,(x,w,h)=>{
    const g=x.createRadialGradient(58,64,5,64,64,62);g.addColorStop(0,'rgba(39,44,47,.87)');g.addColorStop(.58,'rgba(46,51,55,.8)');g.addColorStop(.83,'rgba(65,65,56,.56)');g.addColorStop(1,'rgba(65,65,56,0)');x.fillStyle=g;
    x.beginPath();for(let i=0;i<80;i++){const a=i/80*Math.PI*2,r=53+5*Math.sin(5*a)+2.5*Math.cos(9*a),xx=64+Math.cos(a)*r,yy=64+Math.sin(a)*r; i?x.lineTo(xx,yy):x.moveTo(xx,yy)}x.closePath();x.fill();x.save();x.clip();
    for(let i=0;i<5;i++){x.strokeStyle=['rgba(157,184,179,.34)','rgba(139,137,100,.32)','rgba(121,155,183,.27)'][i%3];x.lineWidth=1.5;x.beginPath();x.ellipse(62,64,19+i*7,11+i*5,-.4,.15,2.1);x.stroke()}x.restore()
  }),roughness:.22,metalness:.16,transparent:true,opacity:.93,depthWrite:false}));
  const oilAt=(x,z,r)=>{const m=new THREE.Mesh(cg('pkOilG',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),oilM);m.scale.set(r,1,r*rnd(.7,1));m.rotation.y=rnd(0,6);m.position.set(x,.025,z);m.renderOrder=-1;root.add(m);S.oil.push({x,z,r,m})};
  S.oilAt=oilAt;for(const [x,z] of [[-25,4],[25,14.2],[15.7,-3.7]])oilAt(x,z,rnd(1.0,1.4));
}
function parkUpdate(S,dt){const t=G.T,live=G.state==='play';parkRotorUpdate111(S,dt,live,t);
 const B=S.bar;if(B){const cyc=t%6;if(B.brk>0){B.brk-=dt;B.on=false;B.arm.visible=false;B.tip.visible=false}else{B.arm.visible=true;
 const closed=live&&cyc>=3.1,ta=closed?0:-1.45;B.ang+=(ta-B.ang)*Math.min(1,dt*(closed?7:4));B.piv.rotation.x=B.ang;B.on=closed&&B.ang>-.35;B.tip.visible=cyc>2.3&&cyc<3.1?Math.sin(t*20)>0:true}}
}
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
  const logo=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#14161c';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='900 68px Arial Black,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('HR INDUSTRIES',w/2,h/2+4,470);x.fillStyle='rgba(255,210,63,.35)';x.fillRect(40,h-18,w-80,4)});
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
// Read the actual world-space vent signals; reused by normal visual ticks
// and replay restore (the replay frame path intentionally skips mapAnim).
function labReactorVisual114(S){
  const u=mapGroups.lab?.userData;if(!u?.reactorEyes114)return;
  const state=[0,0];if(S?.map==='lab'&&S.vents)for(const v of S.vents){
    const i=v.status.indexOf(v.sign.material.map);if(i>=0)state[v.bank]=Math.max(i,state[v.bank])
  }
  for(let i=0;i<2;i++)if(u.reactorStates114[i]!==state[i]){
    u.reactorStates114[i]=state[i];u.reactorEyes114[i].material.color.setHex(LAB_COOL[state[i]])
  }
}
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
    // Sector-specific epoxy and edge bands use the actual four room bounds.
    // Paint is never an extra world surface, and carries no collider.
    const sector114=[
      [-LCX,-LCZ,-16,-9,'#667f76','#93c9a9','A1','БІОСЕКТОР','ЗРАЗКИ / БІОКОНТРОЛЬ',-25,-18.7],
      [16,-LCZ,LCX,-9,'#82736b','#f2bf75','B2','КАРАНТИН','ШЛЮЗ / КОНТЕЙНМЕНТ',25,-23.0],
      [-LCX,9,-16,LCZ,'#697c90','#97c8e3','C3','АРХІВ','ЗБЕРІГАННЯ / ДАНІ',-26,23.2],
      [16,9,LCX,LCZ,'#79788b','#c4b8f1','D4','ЕНЕРГОБЛОК','ЖИВЛЕННЯ / РЕЗЕРВ',25,18.1]
    ];
    for(const [x0,z0,x1,z1,tint,edge] of sector114){
      x.fillStyle=tint;x.fillRect(...RR(x0,z0,x1,z1));x.strokeStyle='rgba(20,33,40,.22)';x.lineWidth=1.5;
      for(let i=x0;i<=x1;i+=2){x.beginPath();x.moveTo(P(i),Q(z0));x.lineTo(P(i),Q(z1));x.stroke()}
      for(let j=z0;j<=z1;j+=2){x.beginPath();x.moveTo(P(x0),Q(j));x.lineTo(P(x1),Q(j));x.stroke()}
      x.strokeStyle=edge;x.lineWidth=8;x.strokeRect(...RR(x0+.44,z0+.44,x1-.44,z1-.44));
      x.strokeStyle='rgba(233,246,242,.23)';x.lineWidth=2;x.strokeRect(...RR(x0+.85,z0+.85,x1-.85,z1-.85));
    }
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
    // Exact equipment footprints. The short markings near the tube are outside
    // its circular base; the fume bench outline is oriented just like LBENCH.
    for(const [rx,rz,a] of LBENCH){
      x.save();x.translate(P(rx),Q(rz));x.rotate(-a);
      x.fillStyle='rgba(27,43,51,.66)';x.fillRect(-2.2*U,-.6*U,4.4*U,1.2*U);
      x.strokeStyle='#c0d5d4';x.lineWidth=2;x.strokeRect(-2.22*U,-.61*U,4.44*U,1.22*U);x.restore()
    }
    for(const [tx,tz] of LTUBES){x.strokeStyle='rgba(242,204,120,.85)';x.lineWidth=2.5;
      x.beginPath();x.arc(P(tx),Q(tz),1.2*U,0,Math.PI*2);x.stroke();
      for(let i=0;i<4;i++){const a=i*Math.PI/2;x.beginPath();x.moveTo(P(tx)+Math.cos(a)*1.24*U,Q(tz)+Math.sin(a)*1.24*U);x.lineTo(P(tx)+Math.cos(a)*1.55*U,Q(tz)+Math.sin(a)*1.55*U);x.stroke()}}
    for(const rx of [-32.3,32.3]){x.strokeStyle='#d5c397';x.lineWidth=3;x.beginPath();x.arc(P(rx),Q(0),1.4*U,0,Math.PI*2);x.stroke()}
    // Unified colored sector plaques, clear of the actual pits, benches and
    // dynamic vent signs. Smaller names sit within room boundaries.
    x.textAlign='center';x.textBaseline='middle';
    for(const [, , , , ,edge,id,title,sub,rx,rz] of sector114){
      const a=P(rx),b=Q(rz);x.fillStyle='rgba(19,31,42,.50)';x.fillRect(a-3.1*U,b-.74*U,6.2*U,1.48*U);
      x.fillStyle=edge;x.fillRect(a-3.1*U,b-.74*U,1.05*U,1.48*U);
      x.fillStyle='#19282b';x.font='800 16px Arial';x.fillText(id,a-2.57*U,b);
      x.fillStyle='#f0f3f0';x.font='800 17px Arial';x.fillText(title,a+.47*U,b-.16*U);
      x.fillStyle='#d1d9db';x.font='700 9px Arial';x.fillText(sub,a+.47*U,b+.36*U);
    }
    x.font='800 29px Arial';x.fillStyle='#b8d8dc';x.fillText('СЕКТОР 09 · ТЕХНІЧНИЙ ПЕРЕХІД',P(0),Q(-6.7));
    x.fillStyle='#efc15f';x.font='800 19px Arial';x.fillText('☣ НЕБЕЗПЕКА',P(0),Q(6.7));
    for(const s of [-1,1]){
      x.fillStyle='#15282c';x.fillRect(P(s*11.8)-1.9*U,Q(3.1)-.6*U,3.8*U,1.2*U);
      x.fillStyle='#f0c77e';x.font='800 15px Arial';x.fillText('МІСТ · РИЗИК',P(s*11.8),Q(3.1));
      x.font='800 19px Arial';x.fillStyle='#d0dbd9';x.fillText(s<0?'РЕАКТОР A':'РЕАКТОР B',P(s*32.8),Q(-s*3.2));
      for(const z of [-30,30]){
        x.save();x.translate(P(s*32),Q(z));x.rotate((z<0?0:Math.PI));x.fillStyle='rgba(151,213,198,.65)';
        x.beginPath();x.moveTo(15,0);x.lineTo(-8,-11);x.lineTo(-8,-4);x.lineTo(-18,-4);x.lineTo(-18,4);x.lineTo(-8,4);x.lineTo(-8,11);x.closePath();x.fill();x.restore()
      }
    }
    x.font='bold 23px Arial';x.fillStyle='#e7c56e';x.fillText('▶ ІНДУКЦІЙНИЙ ТРАНСПОРТ',P(0),Q(-17.7));x.fillText('ІНДУКЦІЙНИЙ ТРАНСПОРТ ◀',P(0),Q(17.7))});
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
  const wallM=std(0x94a9b5,{roughness:.62}),baseM=std(0x253741,{roughness:.65}),capM=std(0x4f8286,{metalness:.25,roughness:.48}),WH=2.1;
  const panelM=std(0x334a54,{metalness:.14,roughness:.68});
  for(const [x1,z1,x2,z2] of LSEG){const L=Math.hypot(x2-x1,z2-z1);if(L<.2)continue;const a=-Math.atan2(z2-z1,x2-x1),mx=(x1+x2)/2,mz=(z1+z2)/2;
    const w=new THREE.Mesh(box(L+.3,WH,.36),wallM);w.position.set(mx,WH/2,mz);w.rotation.y=a;w.castShadow=w.receiveShadow=true;g.add(w);
    const b=new THREE.Mesh(box(L+.32,.3,.4),baseM);b.position.set(mx,.15,mz);b.rotation.y=a;g.add(b);const c=new THREE.Mesh(box(L+.34,.08,.4),capM);c.position.set(mx,WH+.04,mz);c.rotation.y=a;g.add(c);
    // Flat service access panel inset along each partition. No wider than
    // the existing bottom bumper, and batched by the static mesh optimizer.
    const pa=new THREE.Mesh(box(Math.max(.12,L-.65),.37,.38),panelM);pa.position.set(mx,.67,mz);pa.rotation.y=a;g.add(pa)}
  const conc=std(0x6a7078,{roughness:.9}),pipeM=[std(0x3a8a3a,{metalness:.5,roughness:.4}),std(0xd8a020,{metalness:.5,roughness:.4}),std(0x8a9098,{metalness:.6,roughness:.35})];
  for(const [x,z,w,d] of [[0,-LZ-.4,LX*2+1.6,.8],[0,LZ+.4,LX*2+1.6,.8],[-LX-.4,0,.8,LZ*2],[LX+.4,0,.8,LZ*2]]){const m=new THREE.Mesh(box(w,3.2,d),conc);m.position.set(x,1.6,z);m.castShadow=m.receiveShadow=true;g.add(m);
    for(let k=0;k<3;k++){const along=w>d,pp=new THREE.Mesh(cyl(.13+k*.04,.13+k*.04,along?w:d,10),pipeM[k]);pp.rotation.set(along?0:Math.PI/2,0,along?Math.PI/2:0);pp.position.set(x+(along?0:Math.sign(x)*-.55),2.2+k*.36,z+(along?Math.sign(z)*-.55:0));g.add(pp)}}
  // Closed technical roofs: industrial ventilation built within the pre-existing
  // LBLK non-driveable volumes. Grilles share a single tiny cached texture;
  // their UV turns at 12 Hz only while the lab is visible, no added lights.
  const roofM=new THREE.MeshStandardMaterial({roughness:.78,map:canvasTex(512,128,(x,w,h)=>{
    x.fillStyle='#293c46';x.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=64){x.fillStyle=(i/64)%2?'#344853':'#30434e';x.fillRect(i+2,0,60,h);x.fillStyle='#1c2930';x.fillRect(i,0,2,h);x.fillStyle='#597078';x.fillRect(i+4,0,2,h)}
    x.strokeStyle='#20343c';x.lineWidth=4;x.strokeRect(3,3,w-6,h-6);
    x.fillStyle='#93b8b2';x.fillRect(0,9,w,3);x.fillRect(0,h-11,w,3);
  })});
  const fanTex=canvasTex(128,128,(x,w,h)=>{
    const C=w/2;x.translate(C,C);x.fillStyle='#17252b';x.fillRect(-C,-C,w,h);
    x.fillStyle='#344a51';x.beginPath();x.arc(0,0,C-5,0,7);x.fill();
    x.fillStyle='#1b2b32';x.beginPath();x.arc(0,0,C-11,0,7);x.fill();
    for(let i=0;i<5;i++){x.save();x.rotate(i*2*Math.PI/5);const gr=x.createLinearGradient(3,-9,45,17);gr.addColorStop(0,'#8da5a9');gr.addColorStop(1,'#42636c');x.fillStyle=gr;x.beginPath();x.moveTo(5,-9);x.bezierCurveTo(29,-17,48,-11,52,5);x.bezierCurveTo(47,20,20,21,5,9);x.closePath();x.fill();x.restore()}
    x.fillStyle='#b5c3c4';x.beginPath();x.arc(0,0,12,0,7);x.fill();x.fillStyle='#16272c';x.beginPath();x.arc(0,0,5,0,7);x.fill()
  });
  fanTex.center.set(.5,.5);
  const fanM=new THREE.MeshBasicMaterial({map:fanTex}),housingM=std(0x8c9fa7,{metalness:.5,roughness:.4});let fanAt=-1;
  for(const [cx,cz,hw,hd] of LBLK){const r=new THREE.Mesh(box(hw*2,.25,hd*2),roofM);r.position.set(cx,WH+.12,cz);r.receiveShadow=true;g.add(r);
    for(let i=-12;i<=12;i+=6){const u=new THREE.Mesh(box(2.2,.9,1.6),housingM);u.position.set(cx+i,WH+.7,cz+rnd(-.6,.6));u.castShadow=true;g.add(u);
      const fan=new THREE.Mesh(new THREE.CircleGeometry(.65,20).rotateX(-Math.PI/2),fanM);fan.position.set(cx+i,WH+1.157,u.position.z);g.add(fan)}
    const pp=new THREE.Mesh(cyl(.25,.25,hw*2,10),pipeM[0]);pp.rotation.z=Math.PI/2;pp.position.set(cx,WH+.45,cz+(cz<0?-hd+.6:hd-.6));g.add(pp)}
  mapAnim.push(t=>{if(!g.visible)return;const tick=Math.floor(t*12);if(fanAt===tick)return;fanAt=tick;fanTex.rotation=-tick*Math.PI/9});
  // Floor-safe roof-side legends improve orientation at every camera height.
  const legend=canvasTex(512,64,(x,w,h)=>{x.fillStyle='#182a30';x.fillRect(0,0,w,h);x.fillStyle='#c2d5d4';x.font='900 30px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('СЕРВІС · 09   /   HVAC',w/2,h/2);x.fillStyle='#7fa9a2';x.fillRect(6,5,w-12,2);x.fillRect(6,h-7,w-12,2)});
  const legendM=new THREE.MeshBasicMaterial({map:legend});
  for(const z of [-22.5,22.5]){const m=new THREE.Mesh(new THREE.PlaneGeometry(6.8,.85).rotateX(-Math.PI/2),legendM);m.position.set(0,WH+.256,z+(z<0?-2.25:2.25));if(z>0)m.rotation.y=Math.PI;g.add(m)}
  // ceiling lamps (glows) over rooms
  for(const [lx,lz] of [[-10,-6],[10,6],[0,-15.5],[0,15.5],[-25,-17],[25,-17],[-25,17],[25,17]]){const gl=new THREE.Sprite(glowMat(lx===0?0xb7e6ff:0xd8ffe8));gl.scale.setScalar(5);gl.material.opacity=.27;gl.position.set(lx,3.4,lz);g.add(gl)}
  const logo=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#18252c';x.fillRect(0,0,w,h);x.fillStyle='#d2a345';x.fillRect(0,0,18,h);x.fillRect(w-18,0,18,h);x.fillStyle='#dae9e9';x.font='900 54px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('HR / SECTOR 09',w/2,44);x.fillStyle='#9fb5bd';x.font='700 25px Arial';x.fillText('CONTAINMENT FACILITY',w/2,98)});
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
  // Distinct A/B circuit lights mirror the actual vent state, including replay:
  // rpLabApply109 restores the ring color, so read that rather than G.T or RNG.
  const reactorSteel=std(0x637b83,{metalness:.58,roughness:.43}),reactorSeal=std(0x172b32,{metalness:.18,roughness:.65}),reactorCopper=std(0xb48b4e,{metalness:.55,roughness:.46});
  const reactorEyes114=[],reactorStates114=[-1,-1];
  for(const s of [-1,1]){const cx=s*32.3;const vessel=new THREE.Mesh(cyl(1.17,1.26,2.65,20),reactorSteel);vessel.position.set(cx,1.33,0);vessel.castShadow=true;g.add(vessel);
    for(const y of [.22,.85,2.22,2.64]){const r=new THREE.Mesh(cyl(1.31,1.31,.18,20),reactorSeal);r.position.set(cx,y,0);g.add(r)}
    const cap=new THREE.Mesh(cyl(.62,1.16,.52,16),reactorSteel);cap.position.set(cx,2.98,0);g.add(cap);
    const eyeM=new THREE.MeshBasicMaterial({color:LAB_COOL[0]});
    const eye=new THREE.Mesh(cyl(1.24,1.24,.44,20,1,true),eyeM);eye.position.set(cx,1.82,0);eye.userData.keep=true;g.add(eye);reactorEyes114.push(eye);
    const topEye=new THREE.Mesh(cyl(.43,.43,.105,16),eyeM);topEye.position.set(cx,3.56,0);topEye.userData.keep=true;g.add(topEye);
    for(let i=0;i<6;i++){const a=i*Math.PI/3,h=new THREE.Mesh(cyl(.075,.075,2.15,8),reactorCopper);h.position.set(cx+Math.cos(a)*1.21,1.28,Math.sin(a)*1.21);g.add(h)}
    const top=new THREE.Mesh(cyl(.32,.43,.27,12),reactorCopper);top.position.set(cx,3.37,0);g.add(top)
  }
  g.userData.reactorEyes114=reactorEyes114;
  g.userData.reactorStates114=reactorStates114;
  mapAnim.push(()=>{if(g.visible)labReactorVisual114(typeof MP!=='undefined'?MP:null)});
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

