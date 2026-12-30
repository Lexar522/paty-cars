// ================= GARAGE: a car workshop. Closed hall with inspection pits and hydraulic lifts; roller doors open one by one onto a loading apron with a drop =================
const GX=28,GZ=20,GA=9;   // hall half-width, half-depth, apron depth in front of the doors
const GPITS=[{x:-11,z:-4,hw:1.5,hd:5.2},{x:-3,z:-4,hw:1.5,hd:5.2}];
const GLIFTS=[{x:12,z:-9},{x:12,z:5}],GLHW=1.9,GLHD=3.3;
const GDOORS=[[-19,-11],[-4,4],[11,19]];
function garEdge(x,z){let e=Math.min(GX-Math.abs(x),GZ+GA-z,z+GZ);for(const p of GPITS){const d=Math.max(Math.abs(x-p.x)-p.hw,Math.abs(z-p.z)-p.hd);if(d<e)e=d}return e}
{const g=new THREE.Group();scene.add(g);mapGroups.garage=g;g.visible=false;
 const M=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o};
 const B=(x0,x1,y0,y1,z0,z1,m)=>M(box(x1-x0,y1-y0,z1-z0),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
 // epoxy floor with painted bays and a yellow walkway line; holes for the pits
 const GST=[...Array(14)].map(()=>[Math.random()*1024,Math.random()*1024,12+Math.random()*50,Math.random()]),GSC=[...Array(6)].map(()=>[Math.random()*1024,Math.random()*1024,80+Math.random()*160,Math.random()*6]);
 const wrapDo=(W,px,py,r,f)=>{for(const ox of [-W,0,W])for(const oy of [-W,0,W])if(px+ox>-r&&px+ox<W+r&&py+oy>-r&&py+oy<W+r)f(px+ox,py+oy)};
 const flDraw=(x,w,h,rough)=>{x.fillStyle=rough?'#6a6a6a':'#87909a';x.fillRect(0,0,w,h);
   if(!rough){const g2=x.createLinearGradient(0,0,w,h);g2.addColorStop(0,'rgba(255,255,255,.05)');g2.addColorStop(.5,'rgba(0,0,0,.04)');g2.addColorStop(1,'rgba(255,255,255,.05)');x.fillStyle=g2;x.fillRect(0,0,w,h);texNoise(x,w,h,30000,.035)}
   else texNoise(x,w,h,20000,.12);
   x.strokeStyle=rough?'#c8c8c8':'rgba(40,44,50,.55)';x.lineWidth=3;for(let i=0;i<4;i++){x.beginPath();x.moveTo(i*256+1,0);x.lineTo(i*256+1,h);x.stroke();x.beginPath();x.moveTo(0,i*256+1);x.lineTo(w,i*256+1);x.stroke()}
   if(!rough){x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=1;for(let i=0;i<4;i++){x.beginPath();x.moveTo(i*256+4,0);x.lineTo(i*256+4,h);x.stroke();x.beginPath();x.moveTo(0,i*256+4);x.lineTo(w,i*256+4);x.stroke()}}
   for(const [px,py,r,q] of GST)wrapDo(w,px,py,r,(X,Y)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,rough?'rgba(20,20,20,.75)':`rgba(30,26,22,${.35+q*.25})`);g.addColorStop(.7,rough?'rgba(30,30,30,.4)':'rgba(40,36,30,.18)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.ellipse(X,Y,r,r*(.6+q*.4),q*3,0,7);x.fill()});
   for(const [px,py,r,a] of GSC)wrapDo(w,px,py,r+40,(X,Y)=>{x.strokeStyle=rough?'rgba(200,200,200,.25)':'rgba(25,25,28,.09)';x.lineWidth=10;x.beginPath();x.arc(X,Y,r,a,a+.7);x.stroke()});
   if(!rough)for(let i=0;i<60;i++){x.fillStyle='rgba(220,224,230,.25)';x.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*3,2+Math.random()*2)}};
 const fl=canvasTex(1024,1024,(x,w,h)=>flDraw(x,w,h,0)),flR=canvasTex(1024,1024,(x,w,h)=>flDraw(x,w,h,1));flR.encoding=THREE.LinearEncoding;
  arenaSurfaces.set('garage',fl);
 for(const t of [fl,flR]){t.wrapS=t.wrapT=THREE.RepeatWrapping}
 {const sh=new THREE.Shape();sh.moveTo(-GX,GZ+GA);sh.lineTo(GX,GZ+GA);sh.lineTo(GX,-GZ);sh.lineTo(-GX,-GZ);sh.closePath();   // shape y = -z
   for(const p of GPITS){const h=new THREE.Path();h.moveTo(p.x-p.hw,-(p.z-p.hd));h.lineTo(p.x+p.hw,-(p.z-p.hd));h.lineTo(p.x+p.hw,-(p.z+p.hd));h.lineTo(p.x-p.hw,-(p.z+p.hd));h.closePath();sh.holes.push(h)}
   const ge=new THREE.ShapeGeometry(sh),pa=ge.attributes.position,uv=ge.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,pa.getX(i)/14,pa.getY(i)/14);ge.rotateX(-Math.PI/2);
   const f=M(ge,new THREE.MeshStandardMaterial({map:fl,roughnessMap:flR,roughness:.62,metalness:.15,envMapIntensity:1.1}),0,0,0);f.receiveShadow=true}
 // slab edge + apron lip with hazard paint, ground far below (street)
 const conc=std(0x9a9a9e,{roughness:.95});B(-GX,GX,-6,0,GZ+GA-.01,GZ+GA+.6,conc);B(GX-.01,GX+.6,-6,0,GZ,GZ+GA,conc);B(-GX-.6,-GX+.01,-6,0,GZ,GZ+GA,conc);
 const haz=canvasTex(256,32,(x,w,h)=>{for(let i=-2;i<18;i++){x.fillStyle=i%2?'#1a1a1a':'#ffc21a';x.beginPath();x.moveTo(i*16,0);x.lineTo(i*16+16,0);x.lineTo(i*16+16-h,h);x.lineTo(i*16-h,h);x.fill()}});haz.wrapS=THREE.RepeatWrapping;
 {const t=haz.clone();t.needsUpdate=true;t.repeat.set(14,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(GX*2,.8),new THREE.MeshStandardMaterial({map:t,roughness:.6}));m.rotation.x=-Math.PI/2;m.position.set(0,.02,GZ+GA-.4);g.add(m)}
 for(const s of [-1,1]){const t=haz.clone();t.needsUpdate=true;t.repeat.set(2.2,1);const m=new THREE.Mesh(new THREE.PlaneGeometry(GA,.8),new THREE.MeshStandardMaterial({map:t,roughness:.6}));m.rotation.set(-Math.PI/2,0,Math.PI/2);m.position.set(s*(GX-.4),.02,GZ+GA/2);g.add(m)}
 // painted lines: walkway along the back, bay lines between the pits and lifts
 const ln=std(0xffd23f,{roughness:.5});for(const [x0,x1,z0,z1] of [[-GX+1,GX-1,-15.2,-14.9],[-GX+1,GX-1,13.9,14.2],[-15,-14.7,-14,13],[6.8,7.1,-14,13],[18,18.3,-14,13]])B(x0,x1,0,.02,z0,z1,ln);
 // street below the apron
 const road=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#3a3c42';x.fillRect(0,0,w,h);texNoise(x,w,h,9000,.08);x.fillStyle='#e8e8e8';for(let i=0;i<4;i++)x.fillRect(i*64+8,124,40,8)});road.wrapS=road.wrapT=THREE.RepeatWrapping;road.repeat.set(10,1);
 {const r=new THREE.Mesh(new THREE.PlaneGeometry(260,26),new THREE.MeshStandardMaterial({map:road,roughness:.9}));r.rotation.x=-Math.PI/2;r.position.set(0,-6,GZ+GA+15);g.add(r)}
 B(-130,130,-6.2,-5.6,GZ+GA+.6,GZ+GA+2.4,std(0xb8b4ac));B(-130,130,-6.2,-5.6,GZ+GA+28,GZ+GA+32,std(0xb8b4ac));
 for(const [x,w,h,c] of [[-60,30,30,0xd8c8a8],[-24,26,40,0xb8c8d8],[8,22,26,0xe0b8a0],[40,34,34,0xc8d0c0],[78,30,28,0xd8b8b8]]){B(x-w/2,x+w/2,-6,h-6,GZ+GA+33,GZ+GA+45,std(c,{roughness:.9}));
   for(let r=0;r<Math.floor(h/6);r++)for(let k=-1;k<=1;k++)M(new THREE.PlaneGeometry(3,3.4),std(0x8ac0ea,{roughness:.1,emissive:0x203040}),x+k*w*.3,r*6-2,GZ+GA+32.95)}
 for(const [x,c] of [[-34,0xc0392b],[-20,0x2f6fd8],[22,0xe8e8e8],[48,0x2a2c30]]){const car=new THREE.Group();car.position.set(x,-6,GZ+GA+6);g.add(car);const b=new THREE.Mesh(box(4.4,1.2,2,.2),std(c,{roughness:.3,metalness:.3}));b.position.y=.9;car.add(b);const t=new THREE.Mesh(box(2.4,.9,1.8,.2),std(0x22303a,{roughness:.1}));t.position.set(-.2,1.9,0);car.add(t)}
 // walls: corrugated metal above a painted block base; front wall has three door openings
 const cor=canvasTex(256,128,(x,w,h)=>{const gr=x.createLinearGradient(0,0,16,0);gr.addColorStop(0,'#c8ccd2');gr.addColorStop(.5,'#8a9098');gr.addColorStop(1,'#c8ccd2');x.fillStyle=gr;for(let i=0;i<16;i++){x.save();x.translate(i*16,0);x.fillRect(0,0,16,h);x.restore()}texNoise(x,w,h,6000,.06)});cor.wrapS=cor.wrapT=THREE.RepeatWrapping;
 const blk=canvasTex(256,128,(x,w,h)=>{x.fillStyle='#4a6a8a';x.fillRect(0,0,w,h);x.strokeStyle='rgba(20,30,40,.35)';x.lineWidth=2;for(let r=0;r<4;r++){x.beginPath();x.moveTo(0,r*32);x.lineTo(w,r*32);x.stroke();for(let c=0;c<4;c++){x.beginPath();x.moveTo(c*64+(r%2)*32,r*32);x.lineTo(c*64+(r%2)*32,r*32+32);x.stroke()}}});blk.wrapS=blk.wrapT=THREE.RepeatWrapping;
 const wallSeg=(x0,z0,x1,z1,y0,y1)=>{const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(x1-x0,z1-z0)-Math.PI/2,cx=(x0+x1)/2,cz=(z0+z1)/2;
   const lo=Math.min(y1,4),parts=[];if(y0<lo)parts.push([y0,lo,blk,L/8,(lo-y0)/4]);if(y1>Math.max(y0,4))parts.push([Math.max(y0,4),y1,cor,L/6,(y1-Math.max(y0,4))/7]);
   for(const [a0,a1,tx,rx,ry] of parts){const t=tx.clone();t.needsUpdate=true;t.repeat.set(rx,ry);const m=new THREE.Mesh(box(L,a1-a0,.6),new THREE.MeshStandardMaterial({map:t,roughness:.6,metalness:tx===cor?.4:0}));m.position.set(cx,(a0+a1)/2,cz);m.rotation.y=a;g.add(m)}};
 wallSeg(-GX-.3,-GZ-.3,GX+.3,-GZ-.3,0,13);wallSeg(-GX-.3,-GZ,-GX-.3,GZ+.3,0,13);wallSeg(GX+.3,-GZ,GX+.3,GZ+.3,0,13);
 {let px=-GX-.6;for(const [a,b] of GDOORS){wallSeg(px,GZ+.3,a,GZ+.3,0,3.2);px=b}wallSeg(px,GZ+.3,GX+.6,GZ+.3,0,3.2)}   // front wall kept low so the camera sees over it
 // door frames + sign over the middle door
 const ylw=std(0xffc21a,{roughness:.5});for(const [a,b] of GDOORS){B(a-.35,a,0,3.6,GZ-.05,GZ+.7,ylw);B(b,b+.35,0,3.6,GZ-.05,GZ+.7,ylw)}
 {const t=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#1a2a4a';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='bold 74px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('АВТОСЕРВІС',w/2,h/2+4)});
   M(new THREE.PlaneGeometry(12,3),new THREE.MeshBasicMaterial({map:t}),0,10.4,-GZ+.05)}
 // back wall: workbenches, pegboard with tools, tool chests, compressor, tyre rack
 const wood=std(0xa8743a,{roughness:.7}),red=std(0xd8302c,{roughness:.35,metalness:.2}),dk=std(0x2a2c32,{roughness:.5}),steel=std(0xb8bec8,{metalness:.7,roughness:.3});
 for(const x of [-20,-6,8]){B(x-4,x+4,0,2.2,-GZ,-GZ+2,dk);B(x-4.2,x+4.2,2.2,2.5,-GZ,-GZ+2.2,wood);
   const pb=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#c8a878';c.fillRect(0,0,w,h);c.fillStyle='rgba(60,40,20,.5)';for(let i=0;i<32;i++)for(let j=0;j<16;j++)c.fillRect(i*8+3,j*8+3,2,2);
     c.fillStyle='#2a2c32';for(let i=0;i<7;i++){const tx=14+i*34;c.fillRect(tx,20,6,60);c.fillRect(tx-6,14,18,10)}c.fillStyle='#d8302c';c.fillRect(30,90,60,22);c.fillRect(150,88,70,26)});
   M(new THREE.PlaneGeometry(8,4),new THREE.MeshStandardMaterial({map:pb,roughness:.8}),x,5,-GZ+.02);
   M(box(1.6,.8,.9,.1),red,x+2.4,3,-GZ+1);M(cyl(.35,.35,.9,10),std(0x3a8a4a),x-2.5,2.95,-GZ+1)}
 for(const x of [-26,-14,1,15]){B(x-1.4,x+1.4,.25,4.2,-GZ,-GZ+1.8,red);B(x-1.45,x+1.45,4.2,4.4,-GZ-.02,-GZ+1.85,dk);B(x-1.3,x+1.3,4.4,4.55,-GZ+.15,-GZ+1.6,dk);for(let k=0;k<5;k++){B(x-1.35,x+1.35,.4+k*.75,.46+k*.75,-GZ+1.79,-GZ+1.84,steel);const hn=M(cyl(.045,.045,1.6,6),cg('gChrome',()=>std(0xe0e6f0,{metalness:.9,roughness:.2})),x,.78+k*.75,-GZ+1.92);hn.rotation.z=Math.PI/2}
   for(const sx of [-1,1])for(const sz of [.3,1.5]){const w=M(cyl(.14,.14,.12,10),dk,x+sx*1.15,.14,-GZ+sz);w.rotation.z=Math.PI/2}const lb=M(new THREE.PlaneGeometry(1.4,.3),cg('gLogo',()=>new THREE.MeshBasicMaterial({map:canvasTex(128,32,(c,w,h)=>{c.fillStyle='#1a1a1e';c.fillRect(0,0,w,h);c.fillStyle='#ffd23f';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('HR TOOLS',w/2,24,116)})})),x,4.05,-GZ+1.81)}
 {const tk=M(cyl(1.1,1.1,4,18),red,22,1.4,-GZ+2);tk.rotation.z=Math.PI/2;for(const sx of [-1,1]){const cp=M(new THREE.SphereGeometry(1.1,16,8,0,Math.PI*2,0,Math.PI/2),red,22+sx*2,1.4,-GZ+2);cp.rotation.z=-sx*Math.PI/2}
   M(box(2.4,1.2,1.4),dk,22.3,3.1,-GZ+2);M(cyl(.9,.9,.3,14),dk,21,4,-GZ+2);M(box(.3,1.3,1.6),cg('gGuard',()=>std(0xe8b030,{metalness:.3,roughness:.5})),23.7,3.1,-GZ+2);
   const ga=M(cyl(.28,.28,.08,16),cg('gGauge',()=>new THREE.MeshBasicMaterial({map:canvasTex(64,64,(c,w,h)=>{c.fillStyle='#f4f4f0';c.beginPath();c.arc(32,32,30,0,7);c.fill();c.strokeStyle='#1a1a1a';c.lineWidth=3;c.beginPath();c.arc(32,32,29,0,7);c.stroke();c.strokeStyle='#d8302c';c.beginPath();c.moveTo(32,32);c.lineTo(50,18);c.stroke()})})),20.6,2.8,-GZ+3.15);ga.rotation.x=Math.PI/2;
   for(const sx of [-1.4,1.4])for(const sz of [-.8,.8]){const w=M(cyl(.3,.3,.2,12),dk,22+sx,.3,-GZ+2+sz);w.rotation.x=Math.PI/2}
   const hs=M(new THREE.TorusGeometry(.45,.06,6,20),cg('gHose',()=>std(0xe8b030,{roughness:.5})),19.3,1.8,-GZ+.35);M(new THREE.TorusGeometry(.38,.06,6,20),hs.material,19.3,1.8,-GZ+.45)}
 const tyreG=new THREE.TorusGeometry(.85,.36,8,16).rotateX(Math.PI/2);const tyreM=std(0x1a1a1e,{roughness:.9});
 for(let k=0;k<4;k++)for(let j=0;j<4;j++)M(tyreG,tyreM,26.5-k*2.1+(j%2)*.2,.36+j*.72,-GZ+1.2);
 // left wall: oil drums, shelving with parts; right wall: tyre stacks and a covered car
 const drum=std(0x2f6fd8,{roughness:.4,metalness:.4}),drumR=std(0xd8302c,{roughness:.4,metalness:.4});
 for(const [x,z,m] of [[-26.6,-12,drum],[-26.6,-10.6,drumR],[-25.2,-11.3,drum],[-26.6,9,drumR],[-25.2,9.6,drum]]){M(cyl(.7,.7,2,18),m,x,1,z);for(const y of [.05,.68,1.32,1.95])M(cyl(.73,.73,.07,18),m,x,y,z);M(cyl(.62,.62,.02,18),cg('gDrumTop',()=>std(0x3a3e46,{metalness:.6,roughness:.4})),x,2.01,z);M(cyl(.09,.09,.06,8),cg('gChrome',()=>std(0xe0e6f0,{metalness:.9,roughness:.2})),x+.35,2.03,z+.2)}
 for(const z of [-2,4]){B(-GX,-GX+1.6,0,5,z-2.6,z-2.4,steel);B(-GX,-GX+1.6,0,5,z+2.4,z+2.6,steel);for(let k=0;k<4;k++){B(-GX,-GX+1.6,.8+k*1.3,.9+k*1.3,z-2.6,z+2.6,steel);for(let i=0;i<3;i++){const r=Math.random(),zz=z-1.6+i*1.6,yy=.9+k*1.3;if(r<.45)M(box(.9,.62,.9),cg('gCard',()=>new THREE.MeshStandardMaterial({roughness:.85,map:canvasTex(128,128,(c,w,h)=>{c.fillStyle='#b88a52';c.fillRect(0,0,w,h);texNoise(c,w,h,1500,.08);c.fillStyle='#d8b078';c.fillRect(0,56,w,16);c.fillStyle='#fff';c.fillRect(14,82,60,30);c.fillStyle='#222';for(let j=0;j<5;j++)c.fillRect(18,86+j*5,50-j*6,2)})})),-GX+.8,yy+.31,zz);
     else if(r<.75){for(let j=0;j<3;j++)M(cyl(.18,.18,.5,10),pick([cg('gCanA',()=>std(0x2f6fd8,{metalness:.5,roughness:.35})),cg('gCanB',()=>std(0xd8302c,{metalness:.5,roughness:.35})),cg('gCanC',()=>std(0xe8b030,{metalness:.5,roughness:.35}))]),-GX+.8+(j-1)*.4,yy+.25,zz+(j%2)*.25-.1)}
     else M(box(1,.5,1),cg('gBin',()=>std(0x2f6fd8,{roughness:.6})),-GX+.8,yy+.25,zz)}}}
 for(const z of [-14,-11,12,15])for(let j=0;j<5;j++)M(tyreG,tyreM,GX-1.4,.36+j*.72,z);
 {const cv=std(0x5a6a7a,{roughness:.95});const c=M(box(4,1.8,8,.6),cv,GX-3.6,1.1,-1);M(box(3.4,1.3,4,.6),cv,GX-3.6,2.3,-1.6)}
 // inspection pits: concrete walls, dark floor, steps at one end, hazard edges
 const pw=std(0x6a6e74,{roughness:.9}),pd=std(0x2a2c30,{roughness:.9});
 for(const p of GPITS){const x0=p.x-p.hw,x1=p.x+p.hw,z0=p.z-p.hd,z1=p.z+p.hd;B(x0-.3,x0,-6,0,z0,z1,pw);B(x1,x1+.3,-6,0,z0,z1,pw);B(x0,x1,-6,0,z0-.3,z0,pw);B(x0,x1,-6,0,z1,z1+.3,pw);B(x0,x1,-6.3,-6,z0,z1,pd);
   for(let k=0;k<6;k++)B(x0,x1,-6+k*.9,-5.6+k*.9,z1-(6-k)*.5,z1,pd);
   for(const [a,b,c,d,rot] of [[x0-.3,x0,z0-.3,z1+.3,1],[x1,x1+.3,z0-.3,z1+.3,1],[x0,x1,z0-.3,z0,0],[x0,x1,z1,z1+.3,0]]){const t=haz.clone();t.needsUpdate=true;t.repeat.set(rot?(d-c)/1.6:(b-a)/1.6,1);
     const m=new THREE.Mesh(new THREE.PlaneGeometry(rot?d-c:b-a,.5),new THREE.MeshStandardMaterial({map:t,roughness:.6}));m.rotation.set(-Math.PI/2,0,rot?Math.PI/2:0);m.position.set(rot?(a+b)/2:(a+b)/2,.03,(c+d)/2);g.add(m)}
   const tl=cg('gPitTile',()=>new THREE.MeshStandardMaterial({roughness:.35,map:(()=>{const t=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#e8eae6';c.fillRect(0,0,w,h);c.strokeStyle='#9aa0a4';c.lineWidth=3;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*32,0);c.lineTo(i*32,h);c.stroke();c.beginPath();c.moveTo(0,i*32);c.lineTo(w,i*32);c.stroke()}texNoise(c,w,h,1500,.06);c.fillStyle='rgba(60,50,40,.25)';c.fillRect(0,100,w,28)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);return t})()}));
   for(const sx of [-1,1])M(new THREE.PlaneGeometry(p.hd*2,4),tl,p.x+sx*(p.hw-.01),-2.2,p.z,sx<0?Math.PI/2:-Math.PI/2);
   const tb=cg('gTube',()=>new THREE.MeshBasicMaterial({color:0xf6faff}));for(const sx of [-1,1])B(p.x+sx*(p.hw-.08)-.05,p.x+sx*(p.hw-.08)+.05,-1.1,-.98,p.z-p.hd+.8,p.z+p.hd-1.5,tb);
   const lg=new THREE.Sprite(GLOW.lamp.clone());lg.material.opacity=.45;lg.scale.setScalar(1.3);lg.position.set(p.x,-1.3,p.z);g.add(lg);
   for(const sx of [-1,1])B(p.x+sx*p.hw-.06,p.x+sx*p.hw+.06,-.12,.04,p.z-p.hd,p.z+p.hd,cg('gAngle',()=>std(0x9aa2ac,{metalness:.8,roughness:.35})));
   {const jk=cg('gJack',()=>std(0xe8b030,{roughness:.45,metalness:.3}));B(p.x-.5,p.x+.5,-5.85,-5.55,p.z-1.6,p.z+.4,jk);B(p.x-.25,p.x+.25,-5.55,-4.9,p.z-.4,p.z,jk);M(cyl(.3,.3,.12,12),pd,p.x,-4.84,p.z-.2)}}
 // lift bases (the moving parts are built per match), light strips along the walls
 const hzM=(()=>{const t=haz.clone();t.needsUpdate=true;t.repeat.set(.6,1);return new THREE.MeshStandardMaterial({map:t,roughness:.6})})();
 for(const L of GLIFTS){const assembly=liftKit();assembly.position.set(L.x,0,L.z);g.add(assembly)}
 for(const L of GLIFTS){for(const s of [-1,1]){B(L.x+s*2.6-.35,L.x+s*2.6+.35,0,6.4,L.z-.5,L.z+.5,std(0x2f6fd8,{roughness:.4,metalness:.4}));B(L.x+s*2.6-.37,L.x+s*2.6+.37,0,.9,L.z-.52,L.z+.52,hzM);B(L.x+s*2.6-.6,L.x+s*2.6+.6,0,.08,L.z-.8,L.z+.8,pd)}
   B(L.x+2.95,L.x+3.4,1.6,2.6,L.z-.35,L.z+.35,cg('gCtl',()=>std(0xe8e8ea,{roughness:.4})));const bt=M(cyl(.09,.09,.06,10),cg('gBtnG',()=>new THREE.MeshBasicMaterial({color:0x3aff6a})),L.x+3.43,2.35,L.z);bt.rotation.z=Math.PI/2;const bt2=M(cyl(.09,.09,.06,10),cg('gBtnR',()=>new THREE.MeshBasicMaterial({color:0xff3a3a})),L.x+3.43,2.05,L.z);bt2.rotation.z=Math.PI/2;B(L.x-2.95,L.x+2.95,6.2,6.6,L.z-.4,L.z+.4,std(0x2f6fd8,{roughness:.4,metalness:.4}))}
 {const yl=cg('gJack',()=>std(0xe8b030,{roughness:.45,metalness:.3})),ch=cg('gChrome',()=>std(0xe0e6f0,{metalness:.9,roughness:.2})),hx=-24.5,hz=14.5;for(const sx of [-1,1])B(hx+sx*.7-.12,hx+sx*.7+.12,.1,.3,hz-2,hz+.4,yl);B(hx-.15,hx+.15,.1,3.6,hz+.1,hz+.4,yl);
   const bm=M(box(.25,.25,3.4),yl,hx,3.4,hz-1.2);bm.rotation.x=-.35;const ram=M(cyl(.1,.1,2.2,8),ch,hx,2.3,hz-.4);ram.rotation.x=-.5;
   for(const [a,b] of [[-.7,-2],[.7,-2],[-.7,.4],[.7,.4]]){const w=M(cyl(.14,.14,.1,10),pd,hx+a,.14,hz+b);w.rotation.z=Math.PI/2}
   M(cyl(.025,.025,1.4,4),ch,hx,3.4,hz-2.85);M(new THREE.TorusGeometry(.12,.03,5,10,Math.PI*1.4),pd,hx,2.65,hz-2.85)}
 const lt=new THREE.MeshBasicMaterial({color:0xf4f8ff});for(const [x0,x1,z0,z1] of [[-GX+2,GX-2,-GZ+.3,-GZ+.5],[-GX+.3,-GX+.5,-GZ+2,GZ-2],[GX-.5,GX-.3,-GZ+2,GZ-2]])B(x0,x1,11.6,12,z0,z1,lt);
}
function garageStart(S){const root=S.root;S.gar={doors:[],lifts:[],t:0,order:shuffle([0,1,2]),open:0};S.haz=[];
  const W=(x1,z1,x2,z2,r)=>{const w={x1,z1,x2,z2,r:r||.4,g:new THREE.Group(),on:true,solid:1};S.walls.push(w);return w};
  W(-GX,-GZ,GX,-GZ);W(-GX,-GZ,-GX,GZ);W(GX,-GZ,GX,GZ);
  {let px=-GX;for(const [a,b] of GDOORS){W(px,GZ,a,GZ);px=b}W(px,GZ,GX,GZ)}
  // workbenches, chests, drums, shelving, tyres and the covered car are solid
  for(const x of [-20,-6,8])W(x-4,-GZ+1.1,x+4,-GZ+1.1,1);for(const x of [-26,-14,1,15])W(x-1.4,-GZ+1,x+1.4,-GZ+1,.9);W(20.5,-GZ+2,26,-GZ+2,1.2);
  S.obst.push({x:-24.5,z:13.5,r:1.4,on:true},{x:-26.2,z:-11.3,r:1.6,on:true},{x:-26,z:9.3,r:1.3,on:true},{x:GX-1.4,z:-12.5,r:2.4,on:true},{x:GX-1.4,z:13.5,r:2.4,on:true});W(-GX+.8,-4.6,-GX+.8,6.6,.9);W(GX-3.6,-5,GX-3.6,3,2.1);
  for(const p of GPITS)S.haz.push({x:p.x,z:p.z,on:true,d:(px,pz)=>Math.max(Math.abs(px-p.x)-p.hw,Math.abs(pz-p.z)-p.hd)});
  // roller doors: closed at the start, roll up one by one
  const sl=canvasTex(128,128,(x,w,h)=>{for(let i=0;i<16;i++){x.fillStyle=i%2?'#c8ccd2':'#aab0b8';x.fillRect(0,i*8,w,8)}x.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<16;i++)x.fillRect(0,i*8+7,w,1)});
  for(const [a,b] of GDOORS){const m=new THREE.Mesh(box(b-a,3,.25),new THREE.MeshStandardMaterial({map:sl,roughness:.5,metalness:.5}));m.position.set((a+b)/2,1.5,GZ+.3);root.add(m);
    const w=W(a,GZ,b,GZ,.4);S.gar.doors.push({m,w,o:0,open:false})}
  // hydraulic lifts: pad goes up every 18 s and throws off whoever is parked on it
  const padT=canvasTex(128,256,(x,w,h)=>{x.fillStyle='#8a9098';x.fillRect(0,0,w,h);x.fillStyle='#2a2c32';for(let i=0;i<10;i++)x.fillRect(8,i*26+6,w-16,6);x.fillStyle='#ffc21a';x.fillRect(0,0,w,10);x.fillRect(0,h-10,w,10)});
  GLIFTS.forEach((L,i)=>{const pad=new THREE.Group();pad.position.set(L.x,0,L.z);root.add(pad);const p=new THREE.Mesh(box(GLHW*2,.3,GLHD*2),new THREE.MeshStandardMaterial({map:padT,roughness:.5,metalness:.4}));p.position.y=.15;p.castShadow=true;pad.add(p);
    pad.add(fitting('runways',part=>{
     for(const s of [-1,1]){
      part(box(.82,.09,6.32),0x2a3640,s*1.12,.34,0);
      for(let j=0;j<24;j++)part(box(.8,.04,.074),0x778389,s*1.12,.407,-2.9+j*.25);
      for(const t of [-1,1])part(box(.83,.14,.12),0xf3b22c,s*1.12,.375,t*3.1)
     }
    }));
    const ram=new THREE.Mesh(cyl(.35,.35,1,10),std(0xc8ccd4,{metalness:.8,roughness:.2}));ram.position.y=-.5;pad.add(ram);
    const ring=new THREE.Mesh(new THREE.RingGeometry(GLHD*.9,GLHD*1.05,4,1,Math.PI/4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffb020,transparent:true,opacity:0,depthWrite:false}));ring.scale.set(GLHW/GLHD*1.35,1,1);ring.position.set(L.x,.06,L.z);root.add(ring);
    const ws=[W(L.x-GLHW,L.z-GLHD,L.x+GLHW,L.z-GLHD,.3),W(L.x-GLHW,L.z+GLHD,L.x+GLHW,L.z+GLHD,.3),W(L.x-GLHW,L.z-GLHD,L.x-GLHW,L.z+GLHD,.3),W(L.x+GLHW,L.z-GLHD,L.x+GLHW,L.z+GLHD,.3)];for(const w of ws)w.on=false;
    S.obst.push({x:L.x-2.6,z:L.z,r:.6,on:true},{x:L.x+2.6,z:L.z,r:.6,on:true});
    const h={x:L.x,z:L.z,on:false,d:(px,pz)=>Math.max(Math.abs(px-L.x)-GLHW,Math.abs(pz-L.z)-GLHD)};S.haz.push(h);
    S.gar.lifts.push({x:L.x,z:L.z,pad,ram,ring,ws,h,t:i*9+4,y:0})})}
function garageUpdate(S,dt){const R=S.gar;if(!R)return;R.t+=dt;const T=G?G.T:0,play=G&&G.state==='play';
  // doors open at 40 / 75 / 105 s (from the start in modes where cars come back)
  const due=G&&G.resp?3:T>105?3:T>75?2:T>40?1:0;
  if(play&&due>R.open){const d=R.doors[R.order[R.open]];R.open++;d.open=true;d.w.on=false;flash(R.open===1?'🚪 Ворота відчиняються! За ними обрив':'🚪 Ще одні ворота відчинено',1.6,true);if(SFX.tick)SFX.tick()}
  for(const d of R.doors){if(d.open&&d.o<1){d.o=Math.min(1,d.o+dt*.6);d.m.position.y=1.5-d.o*1.4;d.m.scale.y=1-d.o*.95;if(d.o>=1)d.m.visible=false}}
  for(const L of R.lifts){L.t=(L.t+dt)%18;const t=L.t,warn=t>10&&t<11.5,rise=t>=11.5&&t<12.5,up=t>=12.5&&t<15.5,low=t>=15.5&&t<17;
    const ty=rise?(t-11.5)*3.4:up?3.4:low?3.4*(1-(t-15.5)/1.5):0;L.y=ty;L.pad.position.y=ty;L.ram.scale.y=Math.max(.01,ty);L.ram.position.y=-ty/2;
    L.ring.material.opacity=warn?(Math.sin(R.t*14)>0?.8:.15):0;L.h.on=warn||rise||up;for(const w of L.ws)w.on=up||low&&ty>1.2;
    if(rise&&G)for(const c of G.cars){if(!c.alive||c.falling||c.air)continue;if(Math.abs(c.x-L.x)<GLHW+.4&&Math.abs(c.z-L.z)<GLHD+.4){c.air=true;c.vy=12;c.y=Math.max(c.y,.1);const s=Math.sign(c.x-L.x)||1;c.vx+=s*9;c.vz+=(c.z-L.z)*1.2;c.hitT=.6;puff(c.x,.4,c.z,1.2);if(c.player){flash('⬆️ Підйомник!',.8);buzz(30)}}}}}
// ================= MARKET: a supermarket on the upper floor of a mall. Shelf aisles, checkouts, freezers; the escalators down to the atrium and the loading dock doors at the back are the drops =================
const MX=26,MZ=18,MG=6;   // hall half-width, half-depth, gallery depth in front of the shop
const MDOCK=[[-16.5,-11.5],[-2.5,2.5],[11.5,16.5]];      // loading dock doors in the back wall
const MESC=[[-17,-12],[-2.4,2.4],[12,17]];                       // escalator openings in the gallery railing
const MGOND=[];for(const x of [-18,-10,10,18])for(const [z0,z1] of [[-12.5,-6],[-1.5,4.5]])MGOND.push({x,z0,z1});
const MCHK=[-21,-15,-9,9,15,21];                         // checkout counters x, they run z 10.5..14
const MPAL=[[-4.5,3],[4.5,-2.5]];
const MFRONT=[[-26,-21.5],[21.5,26]];          // glass shop front segments at z = MZ
function mkEdge(x,z){return Math.min(MX-Math.abs(x),MZ+MG-z,z+MZ+1.2)}
const MKPAL=['#e53935','#1e88e5','#43a047','#fdd835','#fb8c00','#8e24aa','#00acc1','#f4f4f4','#6d4c41','#d81b60','#3949ab','#7cb342'];
const MKSHELF=v=>cg('mkShelf'+v,()=>{const t=canvasTex(512,256,(x,w,h)=>{x.fillStyle='#e9e6df';x.fillRect(0,0,w,h);const rows=4,rh=h/rows;
  for(let r=0;r<rows;r++){const y0=r*rh;x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,y0,w,rh*.12);let px=2;const big=(r+v)%3===0;
    while(px<w){const pw=big?22+Math.random()*26:10+Math.random()*16,ph=rh*(.45+Math.random()*.4),c=MKPAL[(Math.random()*MKPAL.length)|0];const n=1+((Math.random()*4)|0);
      for(let k=0;k<n&&px<w;k++){x.fillStyle=c;x.fillRect(px,y0+rh*.9-ph,pw-2,ph);x.fillStyle='rgba(255,255,255,.55)';x.fillRect(px+2,y0+rh*.9-ph*.62,pw-6,ph*.22);x.fillStyle='rgba(0,0,0,.15)';x.fillRect(px+pw-4,y0+rh*.9-ph,2,ph);px+=pw}px+=2}
    x.fillStyle='#cfd3d8';x.fillRect(0,y0+rh*.9,w,rh*.1);for(let i=0;i<w;i+=48){x.fillStyle=Math.random()<.25?'#ffd60a':'#ffffff';x.fillRect(i+6,y0+rh*.91,22,rh*.08)}}});return t});
{const g=new THREE.Group();scene.add(g);mapGroups.market=g;g.visible=false;
 const M=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o};
 const B=(x0,x1,y0,y1,z0,z1,m)=>M(box(x1-x0,y1-y0,z1-z0),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
 const P=(w,h,m,x,y,z,rx,ry)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,0);g.add(o);return o};
 const tx=(t,rx,ry)=>{const c=t.clone();c.needsUpdate=true;c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(rx,ry);return c};
 const sign=(txt,bg,fg,w,h,fs)=>new THREE.MeshBasicMaterial({map:canvasTex(w,h,(x)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font=`900 ${fs}px Arial`;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2+2)})});
 // floor: big glossy cream tiles in the shop, light stone in the gallery, steel plates at the dock doors
 const tile=canvasTex(256,256,(x,w,h)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const l=206+((Math.random()*12)|0);x.fillStyle=`rgb(${l},${l-6},${l-16})`;x.fillRect(i*64,j*64,64,64)}
   blotch(x,w,h,10,['rgba(120,110,90,.05)'],10,50);x.fillStyle='rgba(120,112,100,.5)';for(let i=0;i<=4;i++){x.fillRect(i*64-1,0,2,h);x.fillRect(0,i*64-1,w,2)}texNoise(x,w,h,3000,.03)});
  arenaSurfaces.set('market',tile);
 {const f=P(MX*2,MZ*2+.2,new THREE.MeshStandardMaterial({map:tx(tile,MX*2/4.8,MZ*2/4.8),roughness:.28,metalness:.02,envMapIntensity:.7}),0,0,0,-Math.PI/2);f.receiveShadow=true}
 // painted floor details: entrance mats, the walkway in front of the checkouts, a wet floor patch by the freezers is a prop
 const mat=std(0x2e3a46,{roughness:.95});for(const [a,b] of [[-19,-11],[-4,4],[11,19]])B(a+.4,b-.4,0,.012,MZ-2.4,MZ-.3,mat);
 const ston=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#d4d2cc';x.fillRect(0,0,w,h);texNoise(x,w,h,2500,.04);
   x.strokeStyle='rgba(150,150,150,.18)';for(let i=0;i<6;i++){x.beginPath();x.moveTo(Math.random()*w,0);x.bezierCurveTo(Math.random()*w,h/3,Math.random()*w,h*2/3,Math.random()*w,h);x.stroke()}x.fillStyle='rgba(110,106,100,.5)';x.fillRect(0,0,w,2);x.fillRect(0,0,2,h)});
 {const f=P(MX*2,MG,new THREE.MeshStandardMaterial({map:tx(ston,MX*2/3,MG/3),roughness:.2,metalness:.05}),0,0,MZ+MG/2,-Math.PI/2);f.receiveShadow=true}
 const plate=canvasTex(128,128,(x,w,h)=>{x.fillStyle='#8a9098';x.fillRect(0,0,w,h);x.strokeStyle='rgba(40,44,50,.5)';x.lineWidth=3;for(let i=-8;i<16;i++){x.beginPath();x.moveTo(i*16,0);x.lineTo(i*16+10,10);x.stroke();x.beginPath();x.moveTo(i*16+8,40);x.lineTo(i*16+18,30);x.stroke()}});
 for(const [a,b] of MDOCK){P(b-a,1.2,new THREE.MeshStandardMaterial({map:tx(plate,(b-a)/2,.6),roughness:.4,metalness:.6}),(a+b)/2,.01,-MZ-.6,-Math.PI/2)}
 // walls: white with a green brand band, wall signs above the departments; dock doors in the back wall
 const wallM=new THREE.MeshStandardMaterial({roughness:.8,map:tx(canvasTex(128,256,(x,w,h)=>{x.fillStyle='#f1efe9';x.fillRect(0,0,w,h);x.fillStyle='#2e9a4e';x.fillRect(0,h*.55,w,h*.1);x.fillStyle='#ffc21a';x.fillRect(0,h*.65,w,h*.03);
   x.fillStyle='#c9c5bb';x.fillRect(0,h*.9,w,h*.1);texNoise(x,w,h,1500,.04)}),1,1)});
 const wall=(x0,z0,x1,z1,h)=>{const L=Math.hypot(x1-x0,z1-z0),m=new THREE.Mesh(box(L,h,.6),wallM.clone());m.material.map=tx(wallM.map,L/4,1);m.position.set((x0+x1)/2,h/2,(z0+z1)/2);m.rotation.y=-Math.atan2(z1-z0,x1-x0);g.add(m)};
 wall(-MX-.3,-MZ,-MX-.3,MZ,8);wall(MX+.3,-MZ,MX+.3,MZ,8);{let px=-MX-.6;for(const [a,b] of MDOCK){wall(px,-MZ-.3,a,-MZ-.3,8);px=b}wall(px,-MZ-.3,MX+.6,-MZ-.3,8)}
 const ylw=std(0xffc21a,{roughness:.5}),dk=std(0x2a2c32,{roughness:.6}),steel=std(0xc4cad2,{metalness:.7,roughness:.3});
 for(const [a,b] of MDOCK){B(a-.3,a,0,4,-MZ-.7,-MZ+.1,ylw);B(b,b+.3,0,4,-MZ-.7,-MZ+.1,ylw);B(a-.3,b+.3,4,8,-MZ-.62,-MZ+.02,std(0xd8d6d0,{roughness:.8}));
   M(new THREE.PlaneGeometry(3.2,.8),sign('СКЛАД','#1a2a4a','#ffd23f',256,64,44),(a+b)/2,4.9,-MZ+.05);
   for(const s of [-1,1])M(box(.5,.9,.4),std(0x222428,{roughness:.9}),(s<0?a+.6:b-.6),.45,-MZ+.25)}
 // truck yard behind the dock, far below, with a trailer at one door
 {const y=-5;const yard=P(120,40,new THREE.MeshStandardMaterial({map:tx(canvasTex(128,128,(x,w,h)=>{x.fillStyle='#5a5c60';x.fillRect(0,0,w,h);texNoise(x,w,h,5000,.1);x.fillStyle='rgba(240,240,236,.7)';x.fillRect(0,60,w,4)}),12,4),roughness:.95}),0,y,-MZ-21,-Math.PI/2);
   const tr=new THREE.Group();tr.position.set(pick([-14,0,14]),y,-MZ-9);g.add(tr);const bx=new THREE.Mesh(box(4.2,4,12),std(0xe8e8e8,{roughness:.6}));bx.position.y=3.2;tr.add(bx);
   const st=new THREE.Mesh(box(4.25,.9,12.05),std(0x2e9a4e,{roughness:.5}));st.position.y=3.6;tr.add(st);for(const z of [-4,-2.6])for(const s of [-1,1]){const w=new THREE.Mesh(cyl(.6,.6,.5,12),MAT.tyre);w.rotation.z=Math.PI/2;w.position.set(s*1.7,.6,z);tr.add(w)}}
 // department signs on the walls
 for(const [t,x,z,ry,c] of [['ЗАМОРОЖЕНЕ',-MX+.02,-4,Math.PI/2,'#1e88e5'],['ВИПІЧКА ТА МОЛОЧНЕ',MX-.02,-4,-Math.PI/2,'#fb8c00'],['ОВОЧІ ТА ФРУКТИ',0,-MZ+.05,0,'#43a047']])
   M(new THREE.PlaneGeometry(t.length*.62,1.3),sign(t,c,'#fff',t.length*40,84,56),x,6.6,z,ry);
 // gondola shelving: metal core, product faces on both sides, overstock boxes on top, promo end caps
 const core=std(0xd9dde2,{metalness:.4,roughness:.45}),card=std(0xb88a58,{roughness:.9}),cap=std(0x2e9a4e,{roughness:.5});
 MGOND.forEach((q,i)=>{const L=q.z1-q.z0,cz=(q.z0+q.z1)/2;B(q.x-.75,q.x+.75,0,2.3,q.z0,q.z1,core);B(q.x-.82,q.x+.82,0,.18,q.z0,q.z1,dk);
   for(const s of [-1,1]){const m=new THREE.MeshStandardMaterial({map:tx(MKSHELF((i+(s>0?1:0))%3),L/3.2,1),roughness:.6});P(L,2.1,m,q.x+s*.76,1.2,cz,0,s*Math.PI/2)}
   for(let k=0;k<Math.floor(L/1.6);k++)if(Math.random()<.7){const h=.4+Math.random()*.5;B(q.x-.6,q.x+.6,2.3,2.3+h,q.z0+.2+k*1.6,q.z0+1.5+k*1.6,card)}
   for(const [ez,s] of [[q.z0,-1],[q.z1,1]]){B(q.x-.85,q.x+.85,0,1.4,ez+(s<0?-.6:0),ez+(s<0?0:.6),cap);const pm=new THREE.MeshStandardMaterial({map:MKSHELF((i+2)%3),roughness:.6});const p=P(1.6,1.2,pm,q.x,.75,ez+s*.61,0,s<0?Math.PI:0);
     M(new THREE.PlaneGeometry(1.5,.5),sign('-30%','#e53935','#fff',128,48,38),q.x,1.75,ez+s*.62,s<0?Math.PI:0)}});
 // hanging aisle signs (high, thin: they read from the camera without hiding the cars)
 [['1','Напої'],['2','Бакалія'],['3','Солодощі'],['4','Побут']].forEach(([n,t],i)=>{const x=[-18,-10,10,18][i];const m=sign(n+' · '+t,'#2e9a4e','#fff',256,64,34);
   for(const z of [-8.8,2.8]){const s=M(new THREE.PlaneGeometry(3.6,.9),m,x,6.2,z);s.rotation.x=-.5;s.material.side=THREE.DoubleSide;B(x-.02,x+.02,6.6,8,z-.02,z+.02,dk)}});
 // freezers along the left wall: chest freezers with glass tops full of ice cream
 const ice=canvasTex(256,128,(x,w,h)=>{x.fillStyle='#bfe4f6';x.fillRect(0,0,w,h);for(let i=0;i<60;i++){x.fillStyle=MKPAL[(Math.random()*MKPAL.length)|0];const px=Math.random()*w,py=Math.random()*h;x.fillRect(px,py,14+Math.random()*16,10+Math.random()*10)}
   x.fillStyle='rgba(230,248,255,.55)';x.fillRect(0,0,w,h);x.strokeStyle='#9aa4ae';x.lineWidth=6;x.strokeRect(0,0,w,h);x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.stroke()});
 const fz=std(0xf4f6f8,{roughness:.35});for(const [z0,z1] of [[-13,-3],[0,10]]){B(-MX,-MX+2,0,1,z0,z1,fz);B(-MX,-MX+2,0,.16,z0,z1,std(0x3a3e44));
   P(z1-z0,1.8,new THREE.MeshStandardMaterial({map:tx(ice,(z1-z0)/4,1),roughness:.08,metalness:.1,envMapIntensity:1.2}),-MX+1,1.01,(z0+z1)/2,-Math.PI/2).rotation.z=Math.PI/2}
 // upright fridges with lit glass doors along the right wall
 const frg=canvasTex(512,256,(x,w,h)=>{x.fillStyle='#1c2228';x.fillRect(0,0,w,h);for(let d=0;d<4;d++){const x0=d*128+6;x.fillStyle='#dff2ff';x.fillRect(x0,8,116,h-16);
     for(let r=0;r<5;r++){x.fillStyle='rgba(120,130,140,.6)';x.fillRect(x0,24+r*46,116,3);for(let k=0;k<9;k++){x.fillStyle=MKPAL[(Math.random()*MKPAL.length)|0];x.fillRect(x0+4+k*12.5,24+r*46-26,9,26)}}
     x.fillStyle='rgba(255,255,255,.25)';x.fillRect(x0+8,8,10,h-16);x.fillStyle='#9aa4ae';x.fillRect(x0+104,h/2-20,5,40)}});
 for(const [z0,z1] of [[-13,-3],[0,10]]){B(MX-1.3,MX,0,2.9,z0,z1,std(0x2a3038,{roughness:.5}));B(MX-1.4,MX,2.9,3.3,z0,z1,std(0xfb8c00,{roughness:.5}));
   P(z1-z0,2.6,new THREE.MeshStandardMaterial({map:tx(frg,(z1-z0)/5,1),emissive:0xffffff,emissiveMap:tx(frg,(z1-z0)/5,1),emissiveIntensity:.35,roughness:.1}),MX-1.31,1.4,(z0+z1)/2,0,-Math.PI/2)}
 // fruit and vegetable island: wooden crates tilted towards the shoppers
 const fruit=c=>cg('mkFruit'+c,()=>canvasTex(128,96,(x,w,h)=>{x.fillStyle='#6d4c2a';x.fillRect(0,0,w,h);const cols={0:['#ff8f00','#ffa726'],1:['#d32f2f','#e53935','#7cb342'],2:['#fdd835','#f9e04b'],3:['#43a047','#2e7d32'],4:['#8e24aa','#6a1b9a']}[c];
   for(let i=0;i<70;i++){const px=8+Math.random()*(w-16),py=8+Math.random()*(h-16),r=c===2?5:7+Math.random()*3;x.fillStyle=cols[(Math.random()*cols.length)|0];x.beginPath();c===2?x.ellipse(px,py,r*2,r,Math.random()*3,0,7):x.arc(px,py,r,0,7);x.fill();x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.arc(px-r*.3,py-r*.3,r*.3,0,7);x.fill()}
   x.strokeStyle='#4a3018';x.lineWidth=8;x.strokeRect(0,0,w,h)}));
 // promo pallets of bottled water in the open middle
 const pal=canvasTex(128,128,(x,w,h)=>{x.fillStyle='#cfe8f4';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle='#4aa8d8';x.beginPath();x.arc(8+i*16,8+j*16,6,0,7);x.fill();x.fillStyle='#e8f6ff';x.beginPath();x.arc(6+i*16,6+j*16,2,0,7);x.fill()}x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,0,w,h)});
 for(const [px,pz] of MPAL){B(px-.7,px+.7,0,.18,pz-.7,pz+.7,std(0xa8784a,{roughness:.9}));M(box(1.3,1.1,1.3),new THREE.MeshStandardMaterial({map:pal,roughness:.25}),px,.75,pz);M(new THREE.PlaneGeometry(1,.4),sign('1+1','#e53935','#fff',96,40,30),px,1.55,pz+.66)}
 const wd=std(0x8a5a30,{roughness:.8});B(-3.2,3.2,0,.75,-10.6,-7.4,wd);
 for(let i=0;i<4;i++)for(const s of [-1,1]){const c=new THREE.Mesh(box(1.5,.3,1.3),wd);c.position.set(-2.4+i*1.6,.95,-9+s*.75);c.rotation.x=s*.35;g.add(c);
   const t=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.2),new THREE.MeshStandardMaterial({map:fruit((i*2+(s>0?1:0))%5),roughness:.6}));t.position.set(-2.4+i*1.6,1.11,-9+s*.75);t.rotation.set(-Math.PI/2+s*.35,0,0);g.add(t)}
 M(new THREE.PlaneGeometry(2.6,.7),sign('СВІЖЕ','#43a047','#fff',192,52,36),0,2.3,-9).rotation.x=-.6;B(-.03,.03,0,2,-9.03,-8.97,dk);
 // checkouts: counter, black belt, till with screen, lane number on a pole, sweets rack
 const ctr=std(0xe8e6e0,{roughness:.5}),belt=std(0x16171a,{roughness:.7}),scr=std(0x0e1620,{roughness:.2,emissive:0x1a4a7a});
 MCHK.forEach((x,i)=>{B(x-.55,x+.55,0,1,10.5,14,ctr);B(x-.45,x+.45,1,1.04,10.6,12.6,belt);B(x-.6,x+.6,1,1.06,12.6,14,steel);
   B(x+.2,x+.6,1.06,1.4,12.8,13.4,dk);M(box(.5,.35,.05),scr,x+.4,1.6,13.1).rotation.x=-.3;
   B(x-.02,x+.02,1,4.2,13.8,13.84,dk);M(new THREE.PlaneGeometry(.8,.8),sign(String(i+1),'#2e9a4e','#fff',64,64,48),x,4.3,13.85).material.side=THREE.DoubleSide;
   B(x-1.4,x-.7,0,1.5,13.3,14,std(0xd81b60,{roughness:.5}));P(1.3,.6,new THREE.MeshStandardMaterial({map:MKSHELF(i%3),roughness:.6}),x-1.05,1,14.01)});
 // shop front: glass with steel frames, the brand sign over it; automatic doors are open gaps
 const gl=new THREE.MeshStandardMaterial({color:0xbfe0f0,roughness:.05,metalness:.2,transparent:true,opacity:.28});
 for(const [a,b] of MFRONT){M(box(b-a,2.8,.06),gl,(a+b)/2,1.4,MZ);for(let x=a;x<=b+.01;x+=Math.max(1,(b-a)/Math.round((b-a)/2.4)))B(x-.05,x+.05,0,2.9,MZ-.06,MZ+.06,steel);B(a,b,2.8,2.95,MZ-.08,MZ+.08,steel)}
 B(-MX,MX,2.95,3.35,MZ-.15,MZ+.15,std(0x2e9a4e,{roughness:.5}));for(const x of [-15,15])M(new THREE.PlaneGeometry(7.5,.38),sign('🛒 СУПЕРМАРКЕТ','#2e9a4e','#fff',640,32,26),x,3.15,MZ+.16);
 // gallery: benches, planters, glass railing with a steel handrail, escalators going down to the atrium
 const plant=std(0x3d8a3a,{roughness:.8}),pot=std(0x6a6e74,{roughness:.6});
 for(const x of [-6,6]){B(x-1.4,x+1.4,0,.45,MZ+3,MZ+3.6,std(0x9a6a3a,{roughness:.7}));B(x-1.4,x+1.4,0,.42,MZ+3,MZ+3.08,dk)}
 for(const x of [-9.5,9.5]){M(cyl(.6,.5,.9,12),pot,x,.45,MZ+2);const p=M(new THREE.SphereGeometry(.85,8,6),plant,x,1.5,MZ+2);p.scale.y=1.2}
 const rail=new THREE.MeshStandardMaterial({color:0xcfeaf4,roughness:.05,metalness:.2,transparent:true,opacity:.3});
 {let px=-MX;for(const [a,b] of MESC){M(box(a-px,1.1,.05),rail,(px+a)/2,.6,MZ+MG-.1);B(px,a,1.1,1.18,MZ+MG-.16,MZ+MG-.04,steel);px=b}M(box(MX-px,1.1,.05),rail,(px+MX)/2,.6,MZ+MG-.1);B(px,MX,1.1,1.18,MZ+MG-.16,MZ+MG-.04,steel)}
 B(-MX,MX,-1,0,MZ+MG-.02,MZ+MG+.3,std(0xe8e6e0,{roughness:.6}));
 const stepT=canvasTex(64,64,(x,w,h)=>{x.fillStyle='#3a3c42';x.fillRect(0,0,w,h);x.fillStyle='#8a9098';for(let i=0;i<8;i++)x.fillRect(i*8,0,3,h);x.fillStyle='#ffc21a';x.fillRect(0,0,w,5)});
 for(const [a,b] of MESC){const cx=(a+b)/2,L=Math.hypot(12,8),ang=Math.atan2(8,12),grp=new THREE.Group();grp.position.set(cx,-4,MZ+MG+6);grp.rotation.x=ang;g.add(grp);
   const st=new THREE.Mesh(new THREE.PlaneGeometry(b-a-.6,L),new THREE.MeshStandardMaterial({map:tx(stepT,1,L/.5),roughness:.5,metalness:.4}));st.rotation.x=-Math.PI/2;grp.add(st);
   for(const s of [-1,1]){const sd=new THREE.Mesh(box(.3,1,L),std(0xd8dce2,{metalness:.5,roughness:.35}));sd.position.set(s*(b-a)/2,.2,0);grp.add(sd);const hr=new THREE.Mesh(box(.14,.1,L),MAT.black);hr.position.set(s*(b-a)/2,.75,0);grp.add(hr)}
   B(a,b,-.3,0,MZ+MG,MZ+MG+.6,std(0x8a9098,{metalness:.6,roughness:.3}))}
 // the atrium below: floor with a fountain, the opposite gallery with shop fronts
 {const y=-8;const fl=P(140,40,new THREE.MeshStandardMaterial({map:tx(ston,30,9),roughness:.25}),0,y,MZ+MG+20,-Math.PI/2);
   M(cyl(5,5.4,.8,28),std(0xd8d4cc,{roughness:.5}),0,y+.4,MZ+MG+18);M(new THREE.CircleGeometry(4.6,28).rotateX(-Math.PI/2),std(0x3aa0c8,{roughness:.05,metalness:.3}),0,y+.75,MZ+MG+18);M(cyl(.5,.8,2.4,10),std(0xd8d4cc),0,y+1.6,MZ+MG+18);
   for(const [x,c] of [[-20,'#e53935'],[-8,'#1e88e5'],[8,'#8e24aa'],[20,'#fb8c00']]){M(cyl(.6,.5,.9,12),pot,x,y+.45,MZ+MG+10)}
}
 // gallery side ends: neighbour shop walls
 for(const s of [-1,1])B(s*MX-(s>0?0:.6),s*MX+(s>0?.6:0),0,8,MZ,MZ+MG+.3,std(0xe2ded6,{roughness:.8}));
 // wall lights
 const lt=new THREE.MeshBasicMaterial({color:0xf4f8ff});for(const [x0,x1,z0,z1] of [[-MX+2,MX-2,-MZ+.02,-MZ+.2],[-MX+.02,-MX+.2,-MZ+2,MZ-2],[MX-.2,MX-.02,-MZ+2,MZ-2]])B(x0,x1,7.4,7.7,z0,z1,lt);
}
function marketStart(S){const root=S.root;S.mk={doors:[],open:0,order:shuffle([0,1,2])};
  const W=(x1,z1,x2,z2,r,solid)=>{const w={x1,z1,x2,z2,r:r||.4,g:new THREE.Group(),on:true,solid:solid===0?0:1};S.walls.push(w);return w};
  W(-MX,-MZ,-MX,MZ+MG);W(MX,-MZ,MX,MZ+MG);{let px=-MX;for(const [a,b] of MDOCK){W(px,-MZ,a,-MZ);px=b}W(px,-MZ,MX,-MZ)}
  // railing with the two escalator gaps: low glass, a car in the air flies over it
  {let px=-MX;for(const [a,b] of MESC){W(px,MZ+MG-.1,a,MZ+MG-.1,.3,0);px=b}W(px,MZ+MG-.1,MX,MZ+MG-.1,.3,0)}
  for(const [a,b] of MFRONT)W(a,MZ,b,MZ,.3);
  // gallery corners beside the glass shop front: big planters fill the dead-end pockets where cars used to get stuck
  for(const sx of [-1,1]){const x0=sx*21.3,xc=sx*23.65;W(x0,MZ,x0,MZ+MG-.1,.5);S.obst.push({x:xc,z:MZ+3,r:2.4,on:true});
    const g=new THREE.Group();g.position.set(xc,0,MZ+3);root.add(g);const pm=cg('mkPlanter',()=>std(0xd8d2c4,{roughness:.8})),so=cg('mkSoil',()=>std(0x4a3424,{roughness:1})),lf=cg('mkLeaf',()=>std(0x2f8a3a,{roughness:.7})),lf2=cg('mkLeaf2',()=>std(0x4caf50,{roughness:.7})),tr=cg('mkTrunk',()=>std(0x7a5a3a,{roughness:.9}));
    const bx=new THREE.Mesh(box(4.6,.9,5.8),pm);bx.position.y=.45;bx.castShadow=bx.receiveShadow=true;g.add(bx);const sl=new THREE.Mesh(box(4.2,.05,5.4),so);sl.position.y=.9;g.add(sl);
    const rim=new THREE.Mesh(box(4.8,.12,6),cg('mkRim',()=>std(0x8a8478,{roughness:.6})));rim.position.y=.92;g.add(rim);
    for(const [px,pz,h] of [[-.8,-1.4,3.2],[.9,.8,2.6],[-.6,1.9,2.1]]){const t=new THREE.Mesh(cyl(.12,.18,h,7),tr);t.position.set(px,.9+h/2,pz);t.rotation.z=rnd(-.12,.12);t.castShadow=true;g.add(t);
      for(let i=0;i<7;i++){const a=i/7*Math.PI*2,l=new THREE.Mesh(new THREE.ConeGeometry(.28,1.9,4),i%2?lf:lf2);l.position.set(px+Math.cos(a)*.75,.9+h+.05,pz+Math.sin(a)*.75);l.rotation.set(Math.sin(a)*1.25,0,-Math.cos(a)*1.25);l.castShadow=true;g.add(l)}}
    for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(.3,.5),0),i%2?lf:lf2);b.position.set(rnd(-1.8,1.8),1.1,rnd(-2.4,2.4));g.add(b)}}
  for(const q of MGOND){W(q.x,q.z0-.5,q.x,q.z1+.5,.85)}
  for(const [z0,z1] of [[-13,-3],[0,10]]){W(-MX+1,z0,-MX+1,z1,1.05);W(MX-.65,z0,MX-.65,z1,.7)}
  for(const x of MCHK){W(x,10.5,x,14,.6);S.obst.push({x:x-1.05,z:13.65,r:.5,on:true})}
  W(-3.2,-9,3.2,-9,1.6);for(const [x,z] of MPAL)S.obst.push({x,z,r:.95,on:true});
  for(const x of [-22,-6,6,22])W(x-1.4,MZ+3.3,x+1.4,MZ+3.3,.35,0);for(const x of [-24.5,-9.5,9.5,24.5])S.obst.push({x,z:MZ+2,r:.65,on:true});
  // dock roller doors: closed at the start, roll up one by one
  const sl=canvasTex(128,128,(x,w,h)=>{for(let i=0;i<16;i++){x.fillStyle=i%2?'#d8dce2':'#b8bec6';x.fillRect(0,i*8,w,8)}x.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<16;i++)x.fillRect(0,i*8+7,w,1)});
  for(const [a,b] of MDOCK){const m=new THREE.Mesh(box(b-a,4,.25),new THREE.MeshStandardMaterial({map:sl,roughness:.5,metalness:.5}));m.position.set((a+b)/2,2,-MZ-.3);root.add(m);
    S.mk.doors.push({m,w:W(a,-MZ,b,-MZ,.4),o:0,open:false})}}
function marketUpdate(S,dt){const R=S.mk;if(!R)return;const T=G?G.T:0,play=G&&G.state==='play';
  const due=G&&G.resp?3:T>90?3:T>60?2:T>30?1:0;
  if(play&&due>R.open){const d=R.doors[R.order[R.open]];R.open++;d.open=true;d.w.on=false;flash(R.open===1?'🚚 Відчинились ворота складу! За ними обрив':'🚚 Ще одні ворота складу відчинено',1.6,true);if(SFX.tick)SFX.tick()}
  for(const d of R.doors){if(d.open&&d.o<1){d.o=Math.min(1,d.o+dt*.6);d.m.position.y=2-d.o*1.9;d.m.scale.y=1-d.o*.95;if(d.o>=1)d.m.visible=false}}}
// ================= MOON: a huge regolith plateau on the rim of a giant crater. Low gravity, ramps and launch pads to fly, two collapsed lava-tube skylights, a lunar base, a lander and a rover; meteorites crumble the edge =================
const MR=35,MRI=16,MPITS=[[-9,5,2.6],[10,-6,2.4]],MPADS=[[0,0],[-6,-13],[7,12.5]];let moonQv=1;
function moonRad(a){return MR*(1+.07*Math.sin(3*a+1)+.05*Math.sin(5*a+2.3)+.03*Math.sin(9*a+.5))}
const moonQ=k=>clamp(.57+.43*(k-.144)/.856,.57,1);
function moonEdge(x,z,k){let e=moonRad(Math.atan2(z,x))*moonQ(k==null?1:k)-Math.hypot(x,z);for(const p of MPITS){const d=Math.hypot(x-p[0],z-p[1])-p[2];if(d<e)e=d}return e}
const moonRing={};
function moonRingSet(q){const R=moonRing;if(!R.top||Math.abs(q-moonQv)<.002&&R.done)return;moonQv=q;R.done=1;const N=R.N,pt=R.top.geometry.attributes.position,ut=R.top.geometry.attributes.uv,pc=R.cl.geometry.attributes.position;
  for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=Math.max(MRI+.4,moonRad(a)*q),x=Math.cos(a)*r,z=Math.sin(a)*r;pt.setXYZ(i*2+1,x,0,z);ut.setXY(i*2+1,x/15,z/15);
    const j=R.jit[i];pc.setXYZ(i*3,x,0,z);pc.setXYZ(i*3+1,x*(1+j*.02)+Math.cos(a)*.6*j,-1.6-j*1.2,z*(1+j*.02)+Math.sin(a)*.6*j);pc.setXYZ(i*3+2,x*.96,-34,z*.96)}
  pt.needsUpdate=pc.needsUpdate=ut.needsUpdate=true;R.top.geometry.computeBoundingSphere();R.cl.geometry.computeVertexNormals();R.cl.geometry.computeBoundingSphere()}
const moonTex=cg('moonReg',()=>canvasTex(1024,1024,(x,W,H)=>{x.fillStyle='#8d8b88';x.fillRect(0,0,W,H);
  for(let i=0;i<40;i++){const px=Math.random()*W,py=Math.random()*H,r=80+Math.random()*200,c=['rgba(60,60,64,.2)','rgba(190,188,182,.18)','rgba(110,108,104,.22)'][i%3];for(const [ox,oy] of [[0,0],[W,0],[-W,0],[0,H],[0,-H],[W,H],[-W,-H],[W,-H],[-W,H]]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px+ox-r,py+oy-r,r*2,r*2)}}texNoise(x,W,H,60000,.12);
  // craters of all sizes: dark floor, lit rim on the sun side, shadowed rim opposite
  for(let i=0;i<95;i++){const r=i<5?50+Math.random()*60:i<22?12+Math.random()*24:2+Math.random()*7,cx=Math.random()*W,cy=Math.random()*H;
    for(const [ox,oy] of [[0,0],[W,0],[-W,0],[0,H],[0,-H]]){const px=cx+ox,py=cy+oy;if(px<-r*2||px>W+r*2||py<-r*2||py>H+r*2)continue;
      let g=x.createRadialGradient(px,py,0,px,py,r*1.5);g.addColorStop(0,'rgba(50,50,52,.38)');g.addColorStop(.6,'rgba(70,70,72,.2)');g.addColorStop(.7,'rgba(200,198,192,.32)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,r*1.5,0,7);x.fill();
      x.strokeStyle='rgba(235,232,225,.32)';x.lineWidth=Math.max(1,r*.1);x.beginPath();x.arc(px,py,r,Math.PI*.95,Math.PI*1.75);x.stroke();
      x.strokeStyle='rgba(30,30,34,.4)';x.beginPath();x.arc(px,py,r*.92,Math.PI*-.05,Math.PI*.75);x.stroke();
      if(r>30)for(let k=0;k<14;k++){const a=Math.random()*7,l=r*(1.6+Math.random()*1.6);x.strokeStyle='rgba(215,212,205,.12)';x.lineWidth=2+Math.random()*4;x.beginPath();x.moveTo(px+Math.cos(a)*r*1.1,py+Math.sin(a)*r*1.1);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}}}
  for(let i=0;i<500;i++){x.fillStyle=`rgba(${Math.random()<.5?'40,40,42':'210,208,200'},.5)`;const s=1+Math.random()*3;x.fillRect(Math.random()*W,Math.random()*H,s,s)}}));
  arenaSurfaces.set('moon',moonTex);
const moonBump=cg('moonBump',()=>{const t=moonTex.clone();t.encoding=THREE.LinearEncoding;t.needsUpdate=true;return t});
for(const t of [moonTex,moonBump]){t.wrapS=t.wrapT=THREE.RepeatWrapping}
const moonM=cg('moonM',()=>new THREE.MeshStandardMaterial({map:moonTex,bumpMap:moonBump,bumpScale:.06,roughness:.97,metalness:0}));
function moonRock(r,col){const g=new THREE.DodecahedronGeometry(r,2),p=g.attributes.position;const seed=Math.random()*10;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.18*Math.sin(x*3.1+seed)*Math.cos(z*2.7+seed)+.1*Math.sin(y*5+seed*2);p.setXYZ(i,x*n,Math.max(y*n*.72,-r*.15),z*n)}
  g.computeVertexNormals();const m=new THREE.Mesh(g,cg('moonRockM'+(col||0),()=>new THREE.MeshStandardMaterial({color:col||0x8a8884,map:moonTex,bumpMap:moonBump,bumpScale:.08,roughness:.95,flatShading:true})));m.castShadow=m.receiveShadow=true;return m}
// covers that block cars: boulder, habitat dome, lander, rover
function moonObst(g,t){
  if(t==='rk'){const a=moonRock(.95);a.position.y=.3;g.add(a);const b=moonRock(.35);b.position.set(.66,.1,.42);g.add(b);const c=moonRock(.27);c.position.set(-.6,.05,-.5);g.add(c);g.rotation.y=Math.random()*6;return}
  if(t==='dm'){ // white panelled habitat dome: ribs, a ring of lit windows, airlock with a round hatch, antenna mast, solar wing
    const wm=cg('mDomeW',()=>new THREE.MeshStandardMaterial({color:0xeeeef0,roughness:.45,metalness:.1,map:canvasTex(256,128,(x,W,H)=>{x.fillStyle='#eeeef0';x.fillRect(0,0,W,H);x.strokeStyle='rgba(90,95,110,.5)';x.lineWidth=2;
      for(let i=0;i<=16;i++){x.beginPath();x.moveTo(i*W/16,0);x.lineTo(i*W/16,H);x.stroke()}for(let j=1;j<6;j++){x.beginPath();x.moveTo(0,j*H/6);x.lineTo(W,j*H/6);x.stroke()}texNoise(x,W,H,1500,.08)})}));
    const d=new THREE.Mesh(new THREE.SphereGeometry(2.4,24,10,0,Math.PI*2,0,Math.PI/2),wm);d.castShadow=d.receiveShadow=true;g.add(d);
    const base=new THREE.Mesh(cyl(2.55,2.65,.35,24),cg('mBaseM',()=>std(0x7a7e88,{metalness:.5,roughness:.5})));base.position.y=.17;g.add(base);
    const win=new THREE.Mesh(new THREE.CylinderGeometry(2.24,2.32,.28,24,1,true),cg('mWin',()=>new THREE.MeshStandardMaterial({color:0x10202c,emissive:0x8fd8ff,emissiveIntensity:.9,roughness:.2})));win.position.y=1.05;g.add(win);
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2,f=new THREE.Mesh(box(.12,.34,.12),cg('mFrame',()=>std(0xd8d8dc))),r=2.3;f.position.set(Math.cos(a)*r,1.05,Math.sin(a)*r);g.add(f)}
    const al=new THREE.Mesh(box(1.15,1.5,1.25),wm);al.position.set(0,.75,1.95);al.castShadow=true;g.add(al);const ht=new THREE.Mesh(new THREE.TorusGeometry(.45,.08,8,20),cg('mHatch',()=>std(0x5a5e68,{metalness:.6})));ht.position.set(0,.8,2.59);g.add(ht);
    const hd=new THREE.Mesh(new THREE.CircleGeometry(.42,20),cg('mHatchD',()=>std(0x3a3e48,{metalness:.5})));hd.position.set(0,.8,2.585);g.add(hd);
    const lp=new THREE.Mesh(box(.3,.12,.06),cg('mLampG',()=>new THREE.MeshBasicMaterial({color:0x7aff9a})));lp.position.set(0,1.42,2.60);g.add(lp);
    const ms=new THREE.Mesh(cyl(.05,.05,1.8,6),MAT.chrome);ms.position.set(.8,3,0);g.add(ms);const bl=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),cg('mRedL',()=>new THREE.MeshBasicMaterial({color:0xff3030})));bl.position.set(.8,3.92,0);g.add(bl);
    const sw=new THREE.Group();sw.position.set(-1.05,2.15,-.25);g.add(sw);const pst=new THREE.Mesh(cyl(.07,.07,.55,6),MAT.dark);pst.position.y=.275;sw.add(pst);
    const pn=new THREE.Mesh(box(2.2,.06,1.25),cg('mSolar',()=>new THREE.MeshStandardMaterial({roughness:.25,metalness:.6,map:canvasTex(256,128,(x,W,H)=>{x.fillStyle='#1a2a5a';x.fillRect(0,0,W,H);x.strokeStyle='#9aa8c8';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*W/8,0);x.lineTo(i*W/8,H);x.stroke()}for(let j=0;j<=4;j++){x.beginPath();x.moveTo(0,j*H/4);x.lineTo(W,j*H/4);x.stroke()}x.fillStyle='rgba(120,160,255,.25)';x.fillRect(0,0,W,H/3)})})));pn.position.y=.67;pn.rotation.z=.28;pn.castShadow=true;sw.add(pn);return}
  if(t==='ld'){ // descent stage in gold foil, four splayed legs with pads, ladder, a stars-and-stripes-free flag of the game
    const foil=cg('mFoil',()=>new THREE.MeshStandardMaterial({color:0xd8a84a,metalness:.95,roughness:.32,envMapIntensity:1.3,map:canvasTex(256,256,(x,W,H)=>{x.fillStyle='#e0b050';x.fillRect(0,0,W,H);
      for(let i=0;i<220;i++){x.strokeStyle=`rgba(${Math.random()<.5?'255,240,190':'120,80,20'},${.25+Math.random()*.3})`;x.lineWidth=1+Math.random()*3;x.beginPath();const px=Math.random()*W,py=Math.random()*H;x.moveTo(px,py);x.lineTo(px+rnd(-30,30),py+rnd(-30,30));x.stroke()}})}));
    const body=new THREE.Mesh(cyl(1.25,1.25,1.1,8),foil);body.position.y=1.15;body.rotation.y=Math.PI/8;body.castShadow=true;g.add(body);
    const top=new THREE.Mesh(box(1.5,.9,1.3),cg('mAsc',()=>std(0xc8cad0,{metalness:.55,roughness:.4})));top.position.set(0,2.15,0);top.castShadow=true;g.add(top);
    const tw=new THREE.Mesh(box(.9,.5,.06),cg('mAscW',()=>new THREE.MeshStandardMaterial({color:0x101820,roughness:.1,metalness:.8})));tw.position.set(0,2.3,.66);g.add(tw);
    const dish=new THREE.Mesh(new THREE.SphereGeometry(.3,12,6,0,Math.PI*2,0,Math.PI/2.2),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));dish.position.set(.55,2.85,-.3);dish.rotation.x=-.8;g.add(dish);
    for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4,cx=Math.cos(a),cz=Math.sin(a),leg=new THREE.Mesh(cyl(.07,.07,1.9,6),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));leg.position.set(cx*1.6,.85,cz*1.6);leg.rotation.set(cz*.55,0,-cx*.55);g.add(leg);
      const pad=new THREE.Mesh(cyl(.35,.3,.08,12),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));pad.position.set(cx*2.05,.05,cz*2.05);g.add(pad);const st=new THREE.Mesh(cyl(.04,.04,1.3,5),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));st.position.set(cx*1.4,.75,cz*1.4);st.rotation.set(-cz*.9,0,cx*.9);g.add(st)}
    for(let k=0;k<5;k++){const r=new THREE.Mesh(box(.5,.04,.06),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));r.position.set(0,.25+k*.2,1.85-k*.05);g.add(r)}
    for(const sx of [-1,1]){const q=new THREE.Mesh(box(.18,.18,.18),MAT.dark);q.position.set(sx*.82,2.4,0);g.add(q)}
    const fp=new THREE.Mesh(cyl(.035,.035,2.4,6),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));fp.position.set(-1.4,1.2,1.25);g.add(fp);
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.7),cg('mFlag',()=>new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8,map:canvasTex(128,80,(x,W,H)=>{x.fillStyle='#2a5ad8';x.fillRect(0,0,W,H/2);x.fillStyle='#ffd23f';x.fillRect(0,H/2,W,H/2);x.fillStyle='#fff';x.font='bold 30px sans-serif';x.textAlign='center';x.fillText('🚗',W/2,H/2+11)})})));
    fl.position.set(-.85,2.05,1.25);g.add(fl);const fb=new THREE.Mesh(cyl(.02,.02,1.1,4),cg('mLeg',()=>std(0xb4b8c0,{metalness:.55,roughness:.4})));fb.rotation.z=Math.PI/2;fb.position.set(-.85,2.4,1.25);g.add(fb);return}
  if(t==='rv'){ // two-seat rover: open frame, wire wheels with fenders, high-gain dish
    const fr=cg('mRovF',()=>std(0xb8bcc4,{metalness:.7,roughness:.35})),dk=MAT.dark;
    const ch=new THREE.Mesh(box(1.5,.12,2.8),fr);ch.position.y=.7;ch.castShadow=true;g.add(ch);
    for(const sx of [-1,1])for(const sz of [-1,1]){const w=new THREE.Mesh(cyl(.42,.42,.3,14),cg('mRovW',()=>std(0x9a9488,{metalness:.6,roughness:.5,flatShading:false})));w.rotation.z=Math.PI/2;w.position.set(sx*.95,.42,sz*1.05);w.castShadow=true;g.add(w);
      const fe=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.36,12,1,true,0,Math.PI),cg('mRovFe',()=>std(0x2a5ad8,{side:THREE.DoubleSide})));fe.rotation.set(0,0,Math.PI/2);fe.position.set(sx*.95,.46,sz*1.05);g.add(fe)}
    for(const sz of [-.35,.45]){const s=new THREE.Mesh(box(.55,.5,.5),dk);s.position.set(sz>0?-.35:.35,.98,.1);g.add(s)}
    const con=new THREE.Mesh(box(.5,.35,.3),dk);con.position.set(0,1.05,.95);con.rotation.x=-.4;g.add(con);
    const mast=new THREE.Mesh(cyl(.03,.03,1,5),MAT.chrome);mast.position.set(.2,1.25,1.25);g.add(mast);const dsh=new THREE.Mesh(new THREE.SphereGeometry(.42,14,6,0,Math.PI*2,0,Math.PI/2.6),cg('mDish',()=>std(0xe8e8ea,{side:THREE.DoubleSide,metalness:.3})));dsh.position.set(.2,1.85,1.25);dsh.rotation.x=-1.1;g.add(dsh);
    g.rotation.y=.6;return}}
// static scenery: inner disk with two skylights, crumbling ring with a cliff, stars, the Earth, far ridges
{const g=new THREE.Group();scene.add(g);mapGroups.moon=g;g.visible=false;
 const sh=new THREE.Shape();for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;sh[i?'lineTo':'moveTo'](Math.cos(a)*MRI,-Math.sin(a)*MRI)}
 for(const p of MPITS){const h=new THREE.Path();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2;h[i?'lineTo':'moveTo'](p[0]+Math.cos(a)*p[2],-(p[1]+Math.sin(a)*p[2]))}sh.holes.push(h)}
 const dg=new THREE.ShapeGeometry(sh,1);dg.rotateX(-Math.PI/2);{const pa=dg.attributes.position,uv=dg.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,pa.getX(i)/15,pa.getZ(i)/15)}
 const disk=new THREE.Mesh(dg,moonM);disk.receiveShadow=true;g.add(disk);
 // ring top + cliff are rebuilt as the edge crumbles (moonRingSet), so they live outside the merged decor
 const N=160,tp=new Float32Array((N+1)*2*3),tu=new Float32Array((N+1)*2*2),ti=[],cp=new Float32Array((N+1)*3*3),ci=[],jit=[];
 for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,x=Math.cos(a)*MRI,z=Math.sin(a)*MRI;tp.set([x,0,z],i*6);tu.set([x/15,z/15],i*4);jit.push(Math.random());
   if(i<N){const a0=i*2,b0=a0+2;ti.push(a0,b0,a0+1,b0,b0+1,a0+1);const c0=i*3,d0=c0+3;ci.push(c0,d0,c0+1,d0,d0+1,c0+1,c0+1,d0+1,c0+2,d0+1,d0+2,c0+2)}}
 jit[N]=jit[0];
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(tp,3));tg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(tp.length).map((v,i)=>i%3===1?1:0),3));tg.setAttribute('uv',new THREE.BufferAttribute(tu,2));tg.setIndex(ti);
 const top=new THREE.Mesh(tg,moonM);top.receiveShadow=true;top.userData.keep=true;g.add(top);
 const cgm=new THREE.BufferGeometry();cgm.setAttribute('position',new THREE.BufferAttribute(cp,3));const cu=new Float32Array((N+1)*3*2);for(let i=0;i<=N;i++){cu.set([i/N*40,0,i/N*40,.08,i/N*40,1.4],i*6)}cgm.setAttribute('uv',new THREE.BufferAttribute(cu,2));cgm.setIndex(ci);
 const cl=new THREE.Mesh(cgm,cg('moonCliff',()=>new THREE.MeshStandardMaterial({color:0x6a6864,map:moonTex,bumpMap:moonBump,bumpScale:.12,roughness:1,side:THREE.DoubleSide})));cl.userData.keep=true;g.add(cl);
 Object.assign(moonRing,{N,top,cl,jit});moonRingSet(1);
 // skylights: dark shafts with a rocky lip
 for(const p of MPITS){const sh2=new THREE.Mesh(new THREE.CylinderGeometry(p[2],p[2]*.8,30,32,1,true),cg('mShaft',()=>new THREE.MeshStandardMaterial({color:0x2a2a2e,map:moonTex,roughness:1,side:THREE.BackSide})));sh2.position.set(p[0],-15,p[1]);g.add(sh2);
   // Inward fractured basalt layers in the real hole (no small invisible
   // blockers on the drivable lip). Low-poly batched wall strips replace 32
   // high-detail random rocks around the two holes.
   const v=[],c=[],ix=[],N=40,R=surfaceSeed('moon114:shaft:'+p[0]);
   const ridge=Array.from({length:N},()=>.65+.35*R());
   for(let j=0;j<4;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,k=ridge[i%N],r=p[2]*(j===0?1:j===1?.92+.04*k:j===2?.86+.02*k:.82),y=j===0?-.008:j===1?-.7-.35*k:j===2?-2.4-.8*k:-5.5;
      v.push(p[0]+r*Math.cos(a),y,p[1]+r*Math.sin(a));const col=new THREE.Color([0xa3a19b,0x74736d,0x4c4a4b,0x25272d][j]).multiplyScalar(.76+.24*k);c.push(col.r,col.g,col.b);
      if(j&&i){const b=j*(N+1)+i,q=b-(N+1);ix.push(q-1,b-1,q,q,b-1,b)}}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setIndex(ix);geo.computeVertexNormals();
   g.add(new THREE.Mesh(geo,cg('moon114:shaftM',()=>new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.98,flatShading:true}))));
   const lip=new THREE.Mesh(new THREE.RingGeometry(p[2],p[2]+.65,40),cg('mLip',()=>new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})));lip.rotation.x=-Math.PI/2;lip.position.set(p[0],.02,p[1]);g.add(lip);
   // Warning dashes painted on the existing ground, exactly following the
   // hole's circle, plus alternate subdued graphite for readability.
   const pv=[],pc=[];for(let i=0;i<24;i++){const a=i*2*Math.PI/24,b=a+Math.PI/24,ri=p[2]+.13,ro=p[2]+.66,co=new THREE.Color(i%2?0xf9df9e:0xffac35);const pt=(r,t)=>[p[0]+r*Math.cos(t),.085,p[1]+r*Math.sin(t)];
      for(const q of [pt(ri,a),pt(ri,b),pt(ro,a),pt(ro,a),pt(ri,b),pt(ro,b)]){pv.push(...q);pc.push(co.r,co.g,co.b)}}
   const paint=new THREE.BufferGeometry();paint.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));paint.setAttribute('color',new THREE.Float32BufferAttribute(pc,3));paint.computeVertexNormals();const warning=new THREE.Mesh(paint,cg('moon114:pitPaint',()=>new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.96,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})));warning.renderOrder=2;warning.userData.keep=true;warning.name='moon114:pit-warning';g.add(warning)
 }
 // tyre tracks and boot prints around the base
 {const tt=canvasTex(64,512,(x,W,H)=>{x.clearRect(0,0,W,H);for(const ox of [8,40]){for(let y=0;y<H;y+=8){x.fillStyle='rgba(40,40,44,.35)';x.fillRect(ox,y,16,5)}}});
  const tm=new THREE.MeshBasicMaterial({map:tt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  for(const [x,z,a,l] of [[-3,-8,.4,9],[4,8,2.1,10],[11,4,1.2,7],[-11,-1,-.3,8]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.3,l),tm);m.rotation.set(-Math.PI/2,0,a);m.position.set(x,.025,z);g.add(m)}}
 // stars all around below the rim, the Earth hanging over the void, far ridges fading into the dark
 {const n=1800,ps=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u),R=170;ps.set([Math.cos(a)*s*R,u*R*.8-40,Math.sin(a)*s*R],i*3)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(ps,3));const st=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false}));st.userData.keep=true;st.layers.set(0);g.add(st)}
 {const et=canvasTex(512,256,(x,W,H)=>{x.fillStyle='#1d4f9a';x.fillRect(0,0,W,H);blotch(x,W,H,30,['rgba(40,110,200,.6)','rgba(20,60,140,.5)'],30,90);
    for(let i=0;i<9;i++){x.fillStyle=['#3f8a3a','#7a7a3a','#4c9a44','#a8904a'][i%4];x.beginPath();const cx=Math.random()*W,cy=40+Math.random()*(H-80);for(let k=0;k<14;k++){const a=k/14*Math.PI*2,r=20+Math.random()*40;x.lineTo(cx+Math.cos(a)*r*1.4,cy+Math.sin(a)*r)}x.fill()}
    x.fillStyle='#f4f8ff';x.fillRect(0,0,W,14);x.fillRect(0,H-14,W,14);for(let i=0;i<60;i++){x.fillStyle=`rgba(255,255,255,${.3+Math.random()*.5})`;x.beginPath();x.ellipse(Math.random()*W,Math.random()*H,20+Math.random()*50,4+Math.random()*7,rnd(-.3,.3),0,7);x.fill()}});
  const e=new THREE.Mesh(new THREE.SphereGeometry(18,40,28),new THREE.MeshStandardMaterial({map:et,roughness:.7,fog:false,emissive:0x0a1830}));e.position.set(-38,-30,-95);e.rotation.set(.3,0,.4);e.castShadow=e.receiveShadow=false;e.userData.keep=true;g.add(e);mapAnim.push(t=>{e.rotation.y=t*.02});
  const at=new THREE.Sprite(glowMat(0x5aa8ff));at.material.fog=false;at.material.opacity=.7;at.scale.setScalar(52);at.position.copy(e.position);g.add(at)}
 // Coherent, low-poly stratified crater mountains: the outlying terrain
 // starts beyond the live rim. It never has a misleading driveable platform.
 {const R=surfaceSeed('moon114:farRidges'),mat=cg('moon114:ridgeMat',()=>new THREE.MeshStandardMaterial({color:0x686b72,roughness:.98,flatShading:true,vertexColors:true}));
  for(let i=0;i<12;i++){const a=(i+.3*(R()-.5))/12*Math.PI*2,r=66+R()*9,h=16+R()*18,m=new THREE.Mesh(strata(10+R()*6,h,141+i),mat);m.position.set(Math.cos(a)*r,-35+h/2,Math.sin(a)*r);m.rotation.y=R()*6;g.add(m)}}
}
// launch pads, lander dust, edge crumbling
function moonStart(S){const root=S.root;S.moon={pads:[],dT:0};moonRingSet(1);
  const rt=cg('mPadT',()=>canvasTex(256,256,(x,W,H)=>{x.clearRect(0,0,W,H);x.translate(W/2,H/2);for(let i=0;i<3;i++){x.strokeStyle=`rgba(120,230,255,${.9-i*.25})`;x.lineWidth=10-i*2;x.beginPath();x.arc(0,0,119-i*28,0,7);x.stroke()}
    x.fillStyle='rgba(160,240,255,.95)';for(let k=0;k<3;k++){x.save();x.rotate(k/3*Math.PI*2);x.beginPath();x.moveTo(0,-40);x.lineTo(18,-14);x.lineTo(-18,-14);x.fill();x.restore()}}));
  for(const [x,z] of MPADS){const g=new THREE.Group();g.position.set(x,0,z);root.add(g);
    const base=new THREE.Mesh(cyl(1.7,1.85,.048,28),cg('mPadB',()=>std(0x4a4e58,{metalness:.7,roughness:.35})));base.position.y=.024;base.receiveShadow=true;g.add(base);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=new THREE.Mesh(box(.18,.025,.4),cg('mPadY',()=>std(0xffd23f)));b.position.set(Math.cos(a)*1.55,.054,Math.sin(a)*1.55);b.rotation.y=-a;g.add(b)}
    const d=new THREE.Mesh(new THREE.CircleGeometry(1.45,32),new THREE.MeshBasicMaterial({map:rt,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));d.rotation.x=-Math.PI/2;d.position.y=.052;g.add(d);
    const gl=new THREE.Sprite(glowMat(0x6ad8ff));gl.scale.setScalar(4.5);gl.position.y=.5;g.add(gl);
    const P={x,z,g,d,gl,t:0,assist:Math.hypot(x,z)>1};
    // Side pads point back into the open central lane. Visual arrow and
    // launch use the same normalized radial vector; no new collider.
    if(P.assist){const tlen=Math.hypot(x,z);P.dx=-x/tlen;P.dz=-z/tlen;
      const pos=[-.34,.079,.12,.34,.079,.12,0,.079,-.47];
      const ar=new THREE.BufferGeometry();ar.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ar.computeVertexNormals();
      const cue=new THREE.Mesh(ar,cg('moon114:padAssist',()=>new THREE.MeshBasicMaterial({color:0xf9f1bd,side:THREE.DoubleSide,depthWrite:false})));cue.rotation.y=Math.atan2(-P.dx,-P.dz);cue.renderOrder=1;g.add(cue);
    }
    S.moon.pads.push(P);mapAnim.push(t=>{d.rotation.z=t*1.5;const k=P.t>0?1.6:1;gl.scale.setScalar((4+Math.sin(t*4)*.4)*k)})}}
function moonUpdate(S,dt){const M=S.moon;moonRingSet(moonQ(S.k));
  // Re-arm only after leaving the activation disc. A stationary car can
  // land on the centre pad without being trapped in an endless bounce.
  for(const c of G.cars){const q=c.moonPad114;if(q&&Math.hypot(c.x-q.x,c.z-q.z)>1.65)c.moonPad114=null}
  for(const P of M.pads){P.t=Math.max(0,P.t-dt);// The 11m setback is from the outer rim, not the nearby crater walls.
    // Previously the centre pad was disabled by a crater over 7m away.
    const rim=moonRad(Math.atan2(P.z,P.x))*moonQ(S.k)-Math.hypot(P.x,P.z);
    const on=rim>11&&MPITS.every(([x,z,r])=>Math.hypot(P.x-x,P.z-z)-r>1.8);P.g.visible=on;if(!on)continue;
    for(const c of G.cars){if(!c.alive||c.falling||c.air||c.carried||c.moonPad114===P||(c.padT||0)>G.T)continue;if(Math.hypot(c.x-P.x,c.z-P.z)>1.35)continue;
      const sp=Math.hypot(c.vx,c.vz),cap=6.5;if(sp>cap){c.vx*=cap/sp;c.vz*=cap/sp}
      if(P.assist){c.vx=c.vx*.22+P.dx*5.0;c.vz=c.vz*.22+P.dz*5.0;const v=Math.hypot(c.vx,c.vz);if(v>cap){c.vx*=cap/v;c.vz*=cap/v}}
      c.air=true;c.vy=15;c.y=Math.max(c.y,.1);c.onRamp=null;c.padT=G.T+1;c.moonPad114=P;P.t=.5;
      for(let n=0;n<10;n++)spawn(pGeo.cube,pMat.spark,P.x,.4,P.z,rnd(-4,4),rnd(5,10),rnd(-4,4),.6,{g:-8});puff(P.x,.3,P.z,1.6);if(c.player){SFX.dash();flash(P.assist?'🚀 Катапульта до центру!':'🚀 Катапульта!',.8);buzz(30)}}}
  if(G.state==='play'&&S.k<.999){M.dT-=dt;if(M.dT<=0){M.dT=.3;const a=Math.random()*Math.PI*2,r=moonRad(a)*moonQ(S.k);puff(Math.cos(a)*r,.3,Math.sin(a)*r,1.6,true);if(Math.random()<.3)spawn(pGeo.cube,pMat.debris,Math.cos(a)*r,.3,Math.sin(a)*r,rnd(-2,2),rnd(1,4),rnd(-2,2),1.2,{g:-6})}}}
// ================= BUILD: a construction site. Bare concrete floor of a building going up: open edges, lift shaft and stair openings, a tower crane swinging a concrete bucket, a mixer truck =================
const BX=24,BZ=18;
const BHOLES=[{x:-8,z:-.5,hw:3,hd:2},{x:6.5,z:6,hw:1.5,hd:3}];        // lift shaft, stair opening
const BCOLS=[[-16,-10],[-2,-10],[12,-10],[-16,10],[-2,10],[18,10],[-16,0],[16,0]];
const BFENCE=[[-24,-18,-14,-18],[-6,-18,10,-18],[17,-18,24,-18],[-24,18,-17,18],[-9,18,4,18],[12,18,24,18],[-24,-18,-24,-9],[-24,-2,-24,8],[24,-12,24,-3],[24,4,24,18]];
const BMIX={x:17,z:-14.6},BSTACK=[[-10,-13],[10,13.5],[20,-3],[-20,5]];
const BPUD=[...Array(8)].map(()=>[rnd(-21,21),rnd(-15,15),rnd(1.2,3),rnd(0,3)]).filter(([x,z])=>bdEdge(x,z)>2);
const BLAMP=[[21.5,-9],[-21.5,11]],BGEN=[-21.5,-15.5],BSPOOL=[[-6,15.2,.8],[-4.2,15.6,.6]],BTIMB=[2.5,15.6],BWB=[-14,8.5],BIBC=[22.6,1];
function bdEdge(x,z){let e=Math.min(BX-Math.abs(x),BZ-Math.abs(z));for(const h of BHOLES){const d=Math.max(Math.abs(x-h.x)-h.hw,Math.abs(z-h.z)-h.hd);if(d<e)e=d}return e}
{const g=new THREE.Group();scene.add(g);mapGroups.build=g;g.visible=false;
 const M=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;g.add(o);return o};
 const B=(x0,x1,y0,y1,z0,z1,m)=>M(box(x1-x0,y1-y0,z1-z0),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
 const tx=(t,rx,ry)=>{const c=t.clone();c.needsUpdate=true;c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(rx,ry);return c};
 // slab: fresh concrete with formwork board prints, chalk lines for the walls to come, dust and puddles; holes for the shaft and stairs
 const U=16,W2=BX*2*U,H2=BZ*2*U,PX=v=>(v+BX)*U,PZ=v=>(v+BZ)*U;
 const slabT=canvasTex(W2,H2,(x,w,h)=>{x.fillStyle='#a3a39d';x.fillRect(0,0,w,h);
   for(let i=0;i<w;i+=40){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${.02+Math.random()*.03})`;x.fillRect(i,0,40,h);x.fillStyle='rgba(0,0,0,.08)';x.fillRect(i,0,1.5,h)}
   blotch(x,w,h,60,['rgba(60,58,52,.12)','rgba(255,250,240,.08)','rgba(120,100,70,.08)'],20,120);texNoise(x,w,h,60000,.08);
   x.strokeStyle='rgba(30,80,200,.55)';x.lineWidth=2;x.setLineDash([10,6]);for(const [a,b,c,d] of [[-20,-14,-8,-14],[-20,-14,-20,4],[2,-14,20,-14],[2,-14,2,-4],[-12,6,-2,6],[10,12,20,12],[14,-6,14,6]]){x.beginPath();x.moveTo(PX(a),PZ(b));x.lineTo(PX(c),PZ(d));x.stroke()}x.setLineDash([]);
   x.fillStyle='rgba(200,40,40,.7)';x.font='bold 22px Arial';for(const [t,a,b] of [['СТІНА',-14,-13.4],['ВІКНО',8,-13.4],['ДВЕРІ',-7,6.6]])x.fillText(t,PX(a),PZ(b));
   for(const [px0,pz0,r0,a0] of BPUD){const px=PX(px0),py=PZ(pz0),r=r0*U,gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,'rgba(64,68,74,.55)');gr.addColorStop(.75,'rgba(64,68,74,.4)');gr.addColorStop(1,'rgba(64,68,74,0)');x.fillStyle=gr;x.beginPath();x.ellipse(px,py,r,r*.6,a0,0,7);x.fill()}
   // contact shadows: columns, brick pallets, the core, the mixer truck, timber
   const ao=(cx,cz,rx,rz,a)=>{const gr=x.createRadialGradient(PX(cx),PZ(cz),0,PX(cx),PZ(cz),Math.max(rx,rz)*U);gr.addColorStop(0,`rgba(20,20,18,${a})`);gr.addColorStop(1,'rgba(20,20,18,0)');x.save();x.translate(PX(cx),PZ(cz));x.scale(rx/Math.max(rx,rz),rz/Math.max(rx,rz));x.translate(-PX(cx),-PZ(cz));x.fillStyle=gr;x.fillRect(PX(cx)-Math.max(rx,rz)*U,PZ(cz)-Math.max(rx,rz)*U,Math.max(rx,rz)*2*U,Math.max(rx,rz)*2*U);x.restore()};
   for(const [cx,cz] of BCOLS)ao(cx,cz,1.3,1.3,.5);for(const [cx,cz] of BSTACK)ao(cx,cz,1.5,1.3,.45);ao(BMIX.x,BMIX.z,4.6,2,.4);ao(BTIMB[0],BTIMB[1],2.4,1,.35);ao(BGEN[0],BGEN[1],1.5,1,.4);ao(BIBC[0],BIBC[1],1.1,1.1,.35);
   // cement spill near the mixer, grey footprints of wheelbarrows
   x.fillStyle='rgba(190,188,180,.55)';x.beginPath();x.ellipse(PX(BMIX.x-4.6),PZ(BMIX.z+1),2*U,1*U,.3,0,7);x.fill();
   x.strokeStyle='rgba(60,50,40,.25)';x.lineWidth=6;for(let i=0;i<14;i++){x.beginPath();const px=Math.random()*w,py=Math.random()*h,a=Math.random()*7;x.arc(px,py,60+Math.random()*120,a,a+.8);x.stroke()}
   for(const q of BHOLES){x.fillStyle='rgba(30,28,24,.35)';x.fillRect(PX(q.x-q.hw-.4),PZ(q.z-q.hd-.4),(q.hw*2+.8)*U,(q.hd*2+.8)*U)}});
 {const sh=new THREE.Shape();sh.moveTo(-BX,BZ);sh.lineTo(BX,BZ);sh.lineTo(BX,-BZ);sh.lineTo(-BX,-BZ);sh.closePath();
   for(const q of BHOLES){const p=new THREE.Path();p.moveTo(q.x-q.hw,-(q.z-q.hd));p.lineTo(q.x+q.hw,-(q.z-q.hd));p.lineTo(q.x+q.hw,-(q.z+q.hd));p.lineTo(q.x-q.hw,-(q.z+q.hd));p.closePath();sh.holes.push(p)}
   const ge=new THREE.ShapeGeometry(sh),pa=ge.attributes.position,uv=ge.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,(pa.getX(i)+BX)/(BX*2),(pa.getY(i)+BZ)/(BZ*2));ge.rotateX(-Math.PI/2);
   const rT=canvasTex(W2/4,H2/4,(x,w,h)=>{const q=v=>v/4;x.fillStyle='rgb(235,235,235)';x.fillRect(0,0,w,h);texNoise(x,w,h,4000,.12);
     for(const [px0,pz0,r0,a0] of BPUD){x.fillStyle='rgb(40,40,40)';x.beginPath();x.ellipse(q(PX(px0)),q(PZ(pz0)),r0*U/4*.85,r0*U/4*.5,a0,0,7);x.fill()}});
  arenaSurfaces.set('build',slabT);
   const f=M(ge,new THREE.MeshStandardMaterial({map:slabT,roughness:1,roughnessMap:rT,envMapIntensity:1}),0,0,0);f.receiveShadow=true}
 const conc=std(0x9a9a94,{roughness:.95}),concD=std(0x6e6e6a,{roughness:.95}),reb=std(0x7a4a2a,{roughness:.6,metalness:.4}),orng=std(0xff6a1a,{roughness:.6}),ylw=std(0xffc21a,{roughness:.5,metalness:.3}),dk=std(0x2a2c30,{roughness:.7});
 // slab edge and the floors below (open frame with columns), rebar sticking out of the edge
 B(-BX,BX,-.5,0,BZ,BZ+.02,concD);B(-BX,BX,-.5,0,-BZ-.02,-BZ,concD);B(BX,BX+.02,-.5,0,-BZ,BZ,concD);B(-BX-.02,-BX,-.5,0,-BZ,BZ,concD);
 for(const y of [-4.2,-8.4]){B(-BX+.5,BX-.5,y-.4,y,-BZ+.5,-BZ+2.5,concD);B(-BX+.5,BX-.5,y-.4,y,BZ-2.5,BZ-.5,concD);B(-BX+.5,-BX+2.5,y-.4,y,-BZ+2.5,BZ-2.5,concD);B(BX-2.5,BX-.5,y-.4,y,-BZ+2.5,BZ-2.5,concD)}
 for(const [x,z] of BCOLS)B(x-.45,x+.45,-12,0,z-.45,z+.45,conc);
 {const rb=[];for(let x=-BX+1;x<BX;x+=1.4)for(const z of [-BZ,BZ])rb.push([x,z]);for(let z=-BZ+1;z<BZ;z+=1.4)for(const x of [-BX,BX])rb.push([x,z]);
   const parts=rb.map(([x,z])=>[new THREE.CylinderGeometry(.03,.03,.9,4),new THREE.Matrix4().compose(new THREE.Vector3(x,.25,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.abs(z)===BZ?Math.sign(z)*.5:0,0,Math.abs(x)===BX?-Math.sign(x)*.5:0)),new THREE.Vector3(1,1,1))]);
   M(mergeG(parts),reb,0,0,0)}
 // columns going up to the next floor with rebar cages on top
 for(const [x,z] of BCOLS){B(x-.45,x+.45,0,3.2,z-.45,z+.45,conc);for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])M(cyl(.035,.035,1.4,4),reb,x+sx*.3,3.9,z+sz*.3)}
 // lift shaft: concrete core on two sides, hazard frame; stair opening: the flight going down
 {const q=BHOLES[0],sh=std(0x3a3a3e,{roughness:.95});B(q.x-q.hw-.35,q.x+q.hw+.35,0,3.4,q.z-q.hd-.35,q.z-q.hd,conc);B(q.x-q.hw-.35,q.x-q.hw,0,3.4,q.z-q.hd,q.z+q.hd,conc);
   B(q.x-q.hw-.35,q.x+q.hw+.35,-12,0,q.z-q.hd-.35,q.z-q.hd,sh);B(q.x-q.hw-.35,q.x-q.hw,-12,0,q.z-q.hd,q.z+q.hd,sh);B(q.x-q.hw,q.x+q.hw+.35,-12,0,q.z+q.hd,q.z+q.hd+.35,sh);B(q.x+q.hw,q.x+q.hw+.35,-12,0,q.z-q.hd,q.z+q.hd,sh);
   B(q.x-q.hw,q.x+q.hw,-12,-11.8,q.z-q.hd,q.z+q.hd,dk);for(const [a,b] of [[-.5,.5]]){}}
 {const q=BHOLES[1];for(let k=0;k<10;k++)B(q.x-q.hw,q.x+q.hw,-4.2+k*.4,-4+k*.4,q.z-q.hd+k*.6,q.z-q.hd+k*.6+.6,conc)}
 const haz=canvasTex(128,16,(x,w,h)=>{for(let i=-2;i<12;i++){x.fillStyle=i%2?'#161616':'#ffc21a';x.beginPath();x.moveTo(i*16,0);x.lineTo(i*16+16,0);x.lineTo(i*16+16-h,h);x.lineTo(i*16-h,h);x.fill()}});
 for(const q of BHOLES)for(const [a,b,c,d,rot] of [[q.x-q.hw-.35,q.x+q.hw+.35,q.z-q.hd-.35,q.z-q.hd,0],[q.x-q.hw-.35,q.x+q.hw+.35,q.z+q.hd,q.z+q.hd+.35,0],[q.x-q.hw-.35,q.x-q.hw,q.z-q.hd,q.z+q.hd,1],[q.x+q.hw,q.x+q.hw+.35,q.z-q.hd,q.z+q.hd,1]]){
   const L=rot?d-c:b-a,m=new THREE.Mesh(new THREE.PlaneGeometry(L,.35),new THREE.MeshStandardMaterial({map:tx(haz,L/1.4,1),roughness:.6}));m.rotation.set(-Math.PI/2,0,rot?Math.PI/2:0);m.position.set((a+b)/2,.02,(c+d)/2);g.add(m)}
 // orange safety mesh fencing along part of the edges (gaps are where you fly off)
 const meshT=canvasTex(64,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='#ff6a1a';x.lineWidth=5;x.beginPath();for(let i=-64;i<128;i+=16){x.moveTo(i,0);x.lineTo(i+32,h);x.moveTo(i+32,0);x.lineTo(i,h)}x.stroke()});
 for(const [x1,z1,x2,z2] of BFENCE){const L=Math.hypot(x2-x1,z2-z1),a=-Math.atan2(z2-z1,x2-x1);const m=new THREE.Mesh(new THREE.PlaneGeometry(L,1.1),new THREE.MeshStandardMaterial({map:tx(meshT,L/1.2,1),transparent:true,alphaTest:.4,side:THREE.DoubleSide,roughness:.7}));
   m.position.set((x1+x2)/2,.6,(z1+z2)/2);m.rotation.y=a;g.add(m);for(let k=0;k<=Math.round(L/2.5);k++){const t=k/Math.max(1,Math.round(L/2.5));M(cyl(.05,.05,1.3,5),dk,x1+(x2-x1)*t,.65,z1+(z2-z1)*t)}}
 // tower crane: lattice mast from the ground, jib over the floor along x at z = -7, counter-jib with weights, cab
 {const CX=-21.5,CZ=-7,JY=17;const lat=std(0xf2c21a,{roughness:.5,metalness:.3});
   for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])B(CX+sx*.7-.08,CX+sx*.7+.08,-12,JY,CZ+sz*.7-.08,CZ+sz*.7+.08,lat);
   {const parts=[];for(let y=-12;y<JY;y+=1.4)for(const [ax,az,ry] of [[0,-.7,0],[0,.7,0],[-.7,0,Math.PI/2],[.7,0,Math.PI/2]])parts.push([new THREE.BoxGeometry(1.9,.07,.07),new THREE.Matrix4().compose(new THREE.Vector3(CX+ax,y+.7,CZ+az),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,ax||az?(y/1.4%2?.64:-.64):0)),new THREE.Vector3(1,1,1))]);M(mergeG(parts),lat,0,0,0)}
   B(CX-1,CX+1,JY,JY+1.6,CZ-1,CZ+1,lat);B(CX+.4,CX+1.6,JY-1.2,JY+.2,CZ+.8,CZ+2.2,std(0xe8e8e8,{roughness:.4}));M(box(1.1,.7,.05),std(0x6ab0e8,{roughness:.1,metalness:.4}),CX+1,JY-.6,CZ+2.21);
   B(CX,BX+2,JY+.2,JY+.35,CZ-.6,CZ+.6,lat);B(CX,BX+2,JY+1.3,JY+1.42,CZ-.1,CZ+.1,lat);
   {const parts=[];for(let x=CX;x<BX+2;x+=1.2)parts.push([new THREE.BoxGeometry(.06,1.4,.06),new THREE.Matrix4().compose(new THREE.Vector3(x+.3,JY+.8,CZ),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,.45)),new THREE.Vector3(1,1,1))]);M(mergeG(parts),lat,0,0,0)}
   B(CX-12,CX,JY+.2,JY+.4,CZ-.6,CZ+.6,lat);B(CX-11,CX-8,JY-1.6,JY+.2,CZ-.8,CZ+.8,concD);B(CX-.3,CX+.3,JY+1.6,JY+5,CZ-.3,CZ+.3,lat);
   M(cyl(.03,.03,Math.hypot(14,4.6),4),dk,CX+7,JY+3.3,CZ).rotation.z=Math.atan2(14,-3.4)+Math.PI/2;
   const sg=new THREE.Mesh(new THREE.PlaneGeometry(5,1),new THREE.MeshBasicMaterial({map:canvasTex(320,64,(x,w,h)=>{x.fillStyle='#1a2a4a';x.fillRect(0,0,w,h);x.fillStyle='#ffd23f';x.font='900 40px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('БУДМАЙСТЕР',w/2,h/2+2)}),side:THREE.DoubleSide}));sg.position.set(CX-9.5,JY-.6,CZ+.82);g.add(sg)}
 // concrete mixer truck with a turning drum
 {const t=new THREE.Group();t.position.set(BMIX.x,0,BMIX.z);t.rotation.y=Math.PI/2;g.add(t);const P=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);t.add(o);return o};
   // concrete mixer truck: cab-forward, revolving drum on pedestals, hopper and chute at the back, water tank, ladder
   const wh=std(0xf4f4f0,{roughness:.35,metalness:.1}),red=std(0xd8302c,{roughness:.35,metalness:.2}),gry=std(0x6a6e74,{roughness:.6,metalness:.4}),glass=std(0x22303a,{roughness:.08,metalness:.5}),blk=std(0x18191c,{roughness:.8}),chr=MAT.chrome,lamp=new THREE.MeshBasicMaterial({color:0xfff2c8}),amb=new THREE.MeshBasicMaterial({color:0xffa020}),grime=std(0x9a968c,{roughness:1});
   P(box(1.3,.35,7.4),blk,-.0,.85,-.2);for(const s of [-1,1])P(box(.14,.28,7.2),gry,s*.62,.85,-.2);                                  // chassis rails
   P(box(2.4,.2,1.7),blk,0,1.05,3.1);                                                                                                   // cab floor
   P(box(2.4,1.5,1.7),red,0,1.9,3.1);P(box(2.3,.5,1.5),red,0,2.85,2.95);P(box(2.36,.12,1.62),std(0xb82824),0,3.12,2.95);                  // cab body + roof
   const ws=P(box(2.1,.95,.06),glass,0,2.45,3.96);ws.rotation.x=-.08;for(const s of [-1,1]){P(box(.06,.75,.9),glass,s*1.21,2.4,3.2);P(box(.06,.9,.06),blk,s*1.3,2.5,3.95);P(box(.16,.28,.06),blk,s*1.38,2.5,4.0)} // windscreen, side windows, mirrors
   P(box(2.42,.42,.22),gry,0,1.1,4.02);for(const s of [-1,1]){P(box(.36,.2,.05),lamp,s*.85,1.28,4.14);P(box(.16,.12,.05),amb,s*1.08,1.28,4.14)}P(box(1.2,.42,.05),blk,0,1.75,3.97); // bumper, lights, grille
   for(const s of [-1,1])P(box(.1,.5,.4),blk,s*1.2,1.4,2.2);                                                                             // steps
   const ex=P(cyl(.09,.09,1.6,8),chr,-1.1,2.6,2.05);P(cyl(.24,.24,1.1,12),wh,.95,2.35,1.85).rotation.x=Math.PI/2;                         // exhaust stack, water tank
   for(const z of [3.05,-1.05,-2.55])for(const s of [-1,1]){const w=P(cyl(.55,.55,.42,14),MAT.tyre,s*1.12,.55,z);w.rotation.z=Math.PI/2;const hb=P(cyl(.28,.28,.44,10),gry,s*1.13,.55,z);hb.rotation.z=Math.PI/2}
   for(const s of [-1,1]){P(box(.5,.08,1.3),blk,s*1.12,1.15,3.05);P(box(.5,.08,2.6),blk,s*1.12,1.15,-1.8)}                              // mud wings
   P(cyl(.22,.22,.9,10),gry,.95,1.05,.9).rotation.x=Math.PI/2;                                                                          // fuel tank
   P(box(1.6,1.3,.35),gry,0,1.75,1.75);P(box(1.5,1.6,.3),gry,0,1.8,-3.55);                                                              // drum pedestals
   const drum=new THREE.Group();drum.position.set(0,2.75,-.9);drum.rotation.x=-.2;t.add(drum);
   const prof=[[.55,-2.6],[.75,-2.45],[1.25,-1.6],[1.42,-.6],[1.42,.3],[1.15,1.4],[.62,2.35],[.5,2.5]].map(([r,y])=>new THREE.Vector2(r,y));
   const dg=new THREE.LatheGeometry(prof,22).rotateX(Math.PI/2);const d=new THREE.Mesh(dg,wh);drum.add(d);
   const sp=[];for(let i=0;i<=60;i++){const u=i/60,z=-2.3+u*4.4,rr=(z<-.6?.75+(z+2.45)/1.85*.67:z<.3?1.42:1.42-(z-.3)/2.05*.8)+.03,a=u*Math.PI*4;sp.push(new THREE.Vector3(Math.cos(a)*rr,Math.sin(a)*rr,z))}
   drum.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp),120,.09,5,false),red));
   const ring=new THREE.Mesh(new THREE.TorusGeometry(1.43,.07,6,24),gry);ring.position.z=-.2;drum.add(ring);
   for(let i=0;i<5;i++){const dr=new THREE.Mesh(box(.12,.04,rnd(.4,.9)),grime);const a=rnd(-.6,.6);dr.position.set(Math.sin(a)*.6,-.55+Math.cos(a)*.0,2.3);dr.rotation.set(rnd(-.3,.3),0,a);drum.add(dr)}
   const hop=P(new THREE.CylinderGeometry(.75,.25,.8,10,1,true),std(0x8a8e94,{metalness:.5,roughness:.5,side:THREE.DoubleSide}),0,3.75,-3.65);hop.rotation.x=.25;
   const ch=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,2.2,10,1,true,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),std(0x8a8e94,{metalness:.5,roughness:.5,side:THREE.DoubleSide}));ch.position.set(0,2.6,-4.75);ch.rotation.x=.55;t.add(ch);
   for(const s of [-1,1])P(box(.06,2.6,.06),gry,s*.35,2.1,-3.9);for(let i=0;i<7;i++)P(box(.7,.05,.05),gry,0,1+i*.36,-3.9);                // ladder
   for(const s of [-1,1])P(box(.3,.16,.05),new THREE.MeshBasicMaterial({color:0xff2020}),s*.9,1.05,-3.95);
   mapAnim.push(tt=>{drum.rotation.z=tt*1.4})}
 // material stacks on the slab: brick pallets, rebar bundles, formwork panels, cement bags, site toilet
 const brick=new THREE.MeshStandardMaterial({roughness:.85,map:canvasTex(64,64,(x,w,h)=>{x.fillStyle='#b24a2e';x.fillRect(0,0,w,h);x.fillStyle='rgba(230,220,200,.6)';for(let r=0;r<8;r++){x.fillRect(0,r*8,w,1.5);for(let c=0;c<4;c++)x.fillRect(c*16+(r%2)*8,r*8,1.5,8)}})}),pal=std(0xa8784a,{roughness:.9});
 for(const [x,z] of BSTACK){B(x-.75,x+.75,0,.15,z-.6,z+.6,pal);M(box(1.4,1,1.1),brick,x,.66,z)}
 for(const [x,z,a] of [[-12,12.5,0],[2,-14,.2]]){const parts=[];for(let i=0;i<14;i++)parts.push([new THREE.CylinderGeometry(.05,.05,6,5),new THREE.Matrix4().compose(new THREE.Vector3((i%7-3)*.12,.1+(i>6?.1:0),0),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,0)),new THREE.Vector3(1,1,1))]);
   const m=M(mergeG(parts),reb,x,0,z);m.rotation.y=a+Math.PI/2}
 {const pw=std(0xc8a038,{roughness:.8});for(let k=0;k<6;k++)B(18.5,21.5,k*.12,k*.12+.1,6.5+k*.03,9.5+k*.03,pw)}
 {const bag=std(0xd8d0bc,{roughness:.9});for(let i=0;i<3;i++)for(let j=0;j<2;j++)M(box(.9,.25,.55),bag,-19+i*.95,.13+j*.26,14+(j?.25:0))}
 {const tl=std(0x2f6fd8,{roughness:.5});B(21.3,22.7,0,2.4,14.8,16.2,tl);B(21.2,22.8,2.4,2.55,14.7,16.3,std(0xe8e8e8))}
 // the city around: ground far below, site fence, a site office, other buildings
 const gy=-12;{const gr=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({map:tx(canvasTex(128,128,(x,w,h)=>{x.fillStyle='#7a6a54';x.fillRect(0,0,w,h);blotch(x,w,h,20,['rgba(60,50,40,.3)','rgba(150,140,120,.25)'],8,30);texNoise(x,w,h,6000,.1)}),40,40),roughness:1}));gr.rotation.x=-Math.PI/2;gr.position.y=gy;g.add(gr)}
 for(const [x,z,w,d,h,c] of [[-50,-30,24,20,30,0xd8c8a8],[0,-55,40,16,44,0xb8c8d8],[52,-28,22,22,26,0xe0b8a0],[55,25,24,30,34,0xc8d0c0],[-55,28,26,24,22,0xd8b8b8]]){B(x-w/2,x+w/2,gy,gy+h,z-d/2,z+d/2,std(c,{roughness:.9}))}
 {const cn=std(0x3a8a5a,{roughness:.6});B(-36,-30,gy,gy+2.6,-4,-1.5,cn);B(-36,-30,gy+2.6,gy+5.2,-4,-1.5,std(0x2f6fd8,{roughness:.6}))}
 const fT=canvasTex(320,96,(x,w,h)=>{x.fillStyle='#2e7a46';x.fillRect(0,0,w,h);x.fillStyle='#fff';let fs=44;x.font=`bold ${fs}px Arial`;while(x.measureText('БУДІВНИЦТВО').width>w*.84&&fs>10){fs-=2;x.font=`bold ${fs}px Arial`}x.textAlign='center';x.textBaseline='middle';x.fillText('БУДІВНИЦТВО',w/2,h/2+2);x.fillStyle='#ffc21a';x.fillRect(0,0,w,6);x.fillRect(0,h-6,w,6);x.beginPath();x.arc(8,h/2,4,0,7);x.arc(w-8,h/2,4,0,7);x.fill()});
 for(const [x1,z1,x2,z2] of [[-40,-34,40,-34],[40,-34,40,34],[40,34,-40,34],[-40,34,-40,-34]]){const L=Math.hypot(x2-x1,z2-z1),m=new THREE.Mesh(new THREE.PlaneGeometry(L,2.4),new THREE.MeshStandardMaterial({map:tx(fT,Math.max(1,Math.round(L/8)),1),side:THREE.DoubleSide,roughness:.8}));m.position.set((x1+x2)/2,gy+1.2,(z1+z2)/2);m.rotation.y=-Math.atan2(z2-z1,x2-x1);g.add(m)}
 // ---- more site life (0.9.57): scaffolding with green netting along the back, a material hoist, light towers, generator, cable drums, timber, wheelbarrow, water tank ----
 {const tube=std(0xb8bec6,{metalness:.7,roughness:.35}),plank=std(0xb88a4a,{roughness:.85}),net=new THREE.MeshStandardMaterial({color:0x2e7a46,transparent:true,opacity:.55,side:THREE.DoubleSide,roughness:.9});
   const parts=[],pl=[];for(let x=-20;x<=22;x+=2.5){for(const z of [-BZ-.4,-BZ-1.6])parts.push([new THREE.CylinderGeometry(.05,.05,14.8,5),new THREE.Matrix4().makeTranslation(x,-4.6,z)])}
   for(let y=-12;y<=2.2;y+=2){for(const z of [-BZ-.4,-BZ-1.6])parts.push([new THREE.CylinderGeometry(.04,.04,42,5),new THREE.Matrix4().compose(new THREE.Vector3(1,y+.9,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,Math.PI/2)),new THREE.Vector3(1,1,1))]);
     pl.push([new THREE.BoxGeometry(42,.06,1.1),new THREE.Matrix4().makeTranslation(1,y+.2,-BZ-1)])}
   M(mergeG(parts),tube,0,0,0);M(mergeG(pl),plank,0,0,0);const n=new THREE.Mesh(new THREE.PlaneGeometry(43,15),net);n.position.set(1,-4.8,-BZ-1.7);g.add(n)}
 {const hx=BX+1.6,hz=5;const ht=std(0xf2c21a,{roughness:.5,metalness:.3});for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])B(hx+sx*.8-.07,hx+sx*.8+.07,-12,6,hz+sz*.9-.07,hz+sz*.9+.07,ht);
   const cage=new THREE.Group();cage.position.set(hx,-5,hz);g.add(cage);const cm=std(0x9aa0a8,{metalness:.6,roughness:.4});const c1=new THREE.Mesh(box(1.4,2.2,1.6),cm);c1.position.y=1.1;cage.add(c1);
   mapAnim.push(t=>{cage.position.y=-11+(Math.sin(t*.25)*.5+.5)*11})}
 const lampM=std(0x2a2c30,{roughness:.6}),lampH=std(0xf0f0f0,{roughness:.3,emissive:0x707060});
 for(const [x,z] of BLAMP){B(x-.05,x+.05,0,5.2,z-.05,z+.05,lampM);for(const a of [0,2.1,4.2])M(cyl(.03,.03,1.6,4),lampM,x+Math.sin(a)*.4,.7,z+Math.cos(a)*.4).rotation.set(Math.cos(a)*.3,0,-Math.sin(a)*.3);
   for(let k=0;k<4;k++){M(box(.5,.4,.15),lampH,x-.75+k*.5,5.3,z);const gl=new THREE.Sprite(GLOW.lamp);gl.position.set(x-.75+k*.5,5.3,z+.3);gl.scale.setScalar(1.4);g.add(gl)}}
 {const gen=std(0xe8a020,{roughness:.45,metalness:.2});const [x,z]=BGEN;B(x-1,x+1,0,1.3,z-.6,z+.6,gen);B(x-1.05,x+1.05,.05,.25,z-.65,z+.65,dk);M(cyl(.06,.06,.6,6),dk,x+.6,1.6,z-.2);
   M(new THREE.PlaneGeometry(1,.3),new THREE.MeshBasicMaterial({map:canvasTex(128,40,(c,w,h)=>{c.fillStyle='#e8a020';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='bold 24px Arial';c.textAlign='center';c.fillText('⚡ 380V',w/2,28)})}),x,.9,z+.61);
   mapAnim.push(t=>{if(mapEffectVisible(g)&&Math.random()<.04)puff(x+.6,1.9,z-.2,.35,false)})}
 {const spool=std(0x9a6a3a,{roughness:.85}),cab=std(0x1a1a1c,{roughness:.6});for(const [x,z,r] of BSPOOL){const s=M(cyl(r,r,.9,14),spool,x,r,z);s.rotation.x=Math.PI/2;const c=M(cyl(r*.72,r*.72,.8,14),cab,x,r,z);c.rotation.x=Math.PI/2}}
 {const tw=std(0xc8a068,{roughness:.85});const [x,z]=BTIMB;for(let i=0;i<4;i++)for(let j=0;j<5;j++)B(x-1.8,x+1.8,.12+i*.2,.3+i*.2,z-.55+j*.23,z-.37+j*.23,tw);for(const dx of [-1.3,0,1.3])B(x+dx-.08,x+dx+.08,0,.12,z-.6,z+.6,tw)}
 {const [x,z]=BWB;const wb=new THREE.Group();wb.position.set(x,0,z);wb.rotation.y=.7;g.add(wb);const tr=new THREE.Mesh(new THREE.CylinderGeometry(.55,.35,.45,4,1).rotateY(Math.PI/4),std(0x2f8a4a,{roughness:.5,metalness:.3}));tr.scale.z=1.5;tr.position.y=.65;wb.add(tr);
   const w=new THREE.Mesh(cyl(.22,.22,.1,10),MAT.tyre);w.rotation.z=Math.PI/2;w.position.set(0,.22,.75);wb.add(w);for(const s of [-1,1]){const h=new THREE.Mesh(box(.05,.05,1.3),dk);h.position.set(s*.3,.55,-.6);wb.add(h)}}
 const tube2=std(0xb8bec6,{metalness:.7,roughness:.35});{const [x,z]=BIBC;B(x-.6,x+.6,0,.15,z-.6,z+.6,pal);M(box(1.1,1.05,1.1),std(0xeef2f4,{roughness:.3,transparent:false}),x,.7,z);const cg2=[];for(let k=0;k<4;k++)cg2.push([new THREE.BoxGeometry(1.2,.04,.04),new THREE.Matrix4().makeTranslation(0,.25+k*.3,.58)],[new THREE.BoxGeometry(1.2,.04,.04),new THREE.Matrix4().makeTranslation(0,.25+k*.3,-.58)],[new THREE.BoxGeometry(.04,.04,1.2),new THREE.Matrix4().makeTranslation(.58,.25+k*.3,0)],[new THREE.BoxGeometry(.04,.04,1.2),new THREE.Matrix4().makeTranslation(-.58,.25+k*.3,0)]);M(mergeG(cg2),tube2,x,0,z)}
 // warning board at the stairs
 {const sb=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1),new THREE.MeshBasicMaterial({map:canvasTex(140,100,(c,w,h)=>{c.fillStyle='#ffd23f';c.fillRect(0,0,w,h);c.strokeStyle='#111';c.lineWidth=6;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#111';c.font='900 22px Arial';c.textAlign='center';c.fillText('⚠ ОБЕРЕЖНО',w/2,40);c.font='bold 16px Arial';c.fillText('ПРОРІЗ У ПІДЛОЗІ',w/2,72)})}));sb.position.set(BHOLES[1].x,1.4,BHOLES[1].z-BHOLES[1].hd-.6);g.add(sb);B(BHOLES[1].x-.03,BHOLES[1].x+.03,0,.9,BHOLES[1].z-BHOLES[1].hd-.62,BHOLES[1].z-BHOLES[1].hd-.56,dk)}
 // ground level: excavator, dump truck, sand and gravel piles, stacked site cabins
 {const gy2=-12;const sand=std(0xd8b878,{roughness:1}),grav=std(0x8a8a86,{roughness:1});for(const [x,z,r,m] of [[30,-10,5,sand],[34,4,4,grav],[-32,14,4.5,sand]]){const c=M(new THREE.ConeGeometry(r,r*.55,10),m,x,gy2+r*.27,z);c.scale.z=.8}
   const ex=new THREE.Group();ex.position.set(30,gy2,-24);ex.rotation.y=-.6;g.add(ex);const yel=std(0xf2b81a,{roughness:.45});const P2=(geo,m,x,y,z,rx)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(rx)o.rotation.x=rx;ex.add(o)};
   P2(box(3,1,4.4),dk,0,.5,0);P2(box(3,1.4,3),yel,0,1.7,-.2);P2(box(1.3,1.3,1.3),std(0x22303a,{roughness:.1,metalness:.4}),.8,2.9,.5);P2(box(.5,.5,4.5),yel,-.5,3.6,2.4,-.6);P2(box(.45,.45,3.4),yel,-.5,3.2,5.2,1);P2(box(1.4,.9,.9),dk,-.5,1.4,6.2);
   const dt=new THREE.Group();dt.position.set(-30,gy2,-20);dt.rotation.y=.4;g.add(dt);const P3=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);dt.add(o)};P3(box(2.6,.6,8),dk,0,1,0);P3(box(2.6,2,2.2),std(0x2f6fd8,{roughness:.4}),0,2.3,3);P3(box(2.6,1.6,5),std(0x9a9a94,{roughness:.7}),0,2.1,-1.2);
   for(const z of [3,-1,-3])for(const s of [-1,1]){const w=new THREE.Mesh(cyl(.6,.6,.5,10),MAT.tyre);w.rotation.z=Math.PI/2;w.position.set(s*1.2,.6,z);dt.add(w)}
   const cab2=std(0xe8e8e8,{roughness:.6});for(const [x,z,y,c] of [[-36,-12,0,cab2],[-36,-12,2.6,std(0x3a8a5a,{roughness:.6})],[-36,-7,0,std(0x2f6fd8,{roughness:.6})]])B(x-3,x+3,gy2+y,gy2+y+2.6,z-1.25,z+1.25,c)}
}
function buildStart(S){const root=S.root;S.bd={};
  const W=(x1,z1,x2,z2,r,solid)=>{const w={x1,z1,x2,z2,r:r||.4,g:new THREE.Group(),on:true,solid:solid===0?0:1};S.walls.push(w);return w};
  for(const [x1,z1,x2,z2] of BFENCE)W(x1,z1,x2,z2,.2,0);
  for(const [x,z] of BCOLS)S.obst.push({x,z,r:.65,on:true});
  {const q=BHOLES[0];W(q.x-q.hw-.2,q.z-q.hd-.2,q.x+q.hw+.2,q.z-q.hd-.2,.3);W(q.x-q.hw-.2,q.z-q.hd-.2,q.x-q.hw-.2,q.z+q.hd+.2,.3)}
  W(BMIX.x-3.8,BMIX.z,BMIX.x+3.8,BMIX.z,1.25);
  for(const [x,z] of BSTACK)S.obst.push({x,z,r:.85,on:true});
  S.obst.push({x:22,z:15.5,r:.9,on:true},{x:-21.5,z:-7,r:1.1,on:true});
  for(const [x,z] of BLAMP)S.obst.push({x,z,r:.5,on:true});W(BGEN[0]-1,BGEN[1],BGEN[0]+1,BGEN[1],.7);for(const [x,z,r] of BSPOOL)S.obst.push({x,z,r:r+.1,on:true});W(BTIMB[0]-1.8,BTIMB[1],BTIMB[0]+1.8,BTIMB[1],.65,0);S.obst.push({x:BWB[0],z:BWB[1],r:.6,on:true},{x:BIBC[0],z:BIBC[1],r:.8,on:true});W(18.5,8,21.5,8,1.5,0);
  S.haz=S.haz||[];for(const q of BHOLES)S.haz.push({x:q.x,z:q.z,on:true,d:(px,pz)=>Math.max(Math.abs(px-q.x)-q.hw,Math.abs(pz-q.z)-q.hd)})}
