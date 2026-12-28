// ================= ARENAS =================
const R0=18,RMIN=4.5;
function rockBase(r,depth,col){const m=new THREE.Mesh(new THREE.ConeGeometry(r,depth,9),std(col||0x6b3f58,{roughness:1}));m.rotation.x=Math.PI;m.position.y=-depth/2-1;return m}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t}
// Surface patina is baked into the existing albedo once, on first use.
// Keep its random stream independent of the match and replay simulation.
const arenaSurfaces=new Map();
// Cached receiver-space ambient occlusion lightmaps. Static geometry is
// captured before merging, and each map is rasterized lazily on first entry.
// UV2 sticks to shrinking platforms. Native Three aoMap modulates indirect
// diffuse/specular only: direct sun, headlights, emission and dynamic shadows
// remain independent. No added render passes and no full-frame AO.
const staticAO102=(()=>{
 const records=new Map(),budget=2*1024*1024;let serial=0;
 const tmp=new THREE.Vector3(),bb=new THREE.Box3(),sz=new THREE.Vector3(),p=new THREE.Vector3();
 const existing=new Set(['beach','city','bridge','crater','parking','farm','mill','vine','toys','grave']);
 const intensity=k=>existing.has(k)?.38:k==='pinball'?.42:.72;
 const materials=o=>Array.isArray(o.material)?o.material:[o.material];
 function worldBox(o){
  const q=o.geometry;if(!q.boundingBox)q.computeBoundingBox();
  return bb.copy(q.boundingBox).applyMatrix4(o.matrixWorld)
 }
 function captures(key,group,roots,manualBounds=null,extraExclude=[]){
  const tex=arenaSurfaces.get(key),isFloorMat=m=>!!(tex&&m&&(m.map===tex||m.map?.image===tex.image)&&(m.isMeshStandardMaterial||m.isMeshLambertMaterial));
  if(!tex&&!manualBounds)return;
  group.updateMatrixWorld(true);
  const rec={key,tex,receivers:[],receiverSlots:new Map(),footprints:[],atlas:null,coverage:0,ms:0,texels:0,applied:0,materials:new Set(),seen:0};
  const bounds=new THREE.Box3().makeEmpty();
  // Only horizontal, textured floor surfaces at playing height. Existing
  // tiled artwork on vertical details or scenery is never treated as floor.
  for(const root of roots){
   root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.visible||!materials(o).some(isFloorMat))return;
    const b=worldBox(o);b.getSize(sz);
    if(b.max.y<-.18||b.max.y>.24||b.min.y> .12||sz.x<3||sz.z<3||sz.y>1.6)return;
    for(let n=o;n!==root&&n;n=n.parent)if(!n.visible||n.userData.anim)return;
    // Keep an exact receiver mesh (not merged into decor with unrelated UVs).
    // Top face materials of box/cylinder floors are already distinct.
    rec.receivers.push(o);rec.receiverSlots.set(o,materials(o).map((m,i)=>isFloorMat(m)?i:-1).filter(i=>i>=0));bounds.union(b);
    if(!o.userData.keep)o.userData.aoKeep102=true;
    o.userData.keep=true
   });
  }
  if(manualBounds)bounds.set(new THREE.Vector3(manualBounds[0],0,manualBounds[2]),new THREE.Vector3(manualBounds[1],0,manualBounds[3]));
  if(bounds.isEmpty())return;
  const [x0,x1,z0,z1]=[bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z];
  if(x1-x0<2||z1-z0<2)return;
  rec.bounds=[x0,x1,z0,z1];
  const excluded=new Set(extraExclude);
  // Dynamic objects marked by the normal scene optimizer or known gameplay
  // mechanisms are skipped, including descendants. The platform root itself
  // may shrink rigidly; objects baked into it shrink with the receiver.
  const scan=(o,root)=>{
   if(o!==root&&(!o.visible||o.userData.anim||o.userData.keep||excluded.has(o)))return;
   if(o.isMesh&&!rec.receivers.includes(o)&&!o.isSkinnedMesh&&!o.isInstancedMesh&&materials(o).every(m=>m&&!m.transparent&&!m.isShaderMaterial&&!m.isMeshBasicMaterial&&m.colorWrite!==false&&!m.alphaTest)){
    const b=worldBox(o);b.getSize(sz);
    // Ground-contact portion only: exclude elevated roofs, overhangs,
    // scenery below platform, flat decals, whole terrain, wide merged groups.
    if(b.min.y>=-.18&&b.min.y<=.20&&b.max.y>=.17&&sz.x*sz.z>.008&&
      (Math.max(sz.x,sz.z)<=15||Math.min(sz.x,sz.z)<.9&&Math.max(sz.x,sz.z)<70)&&sz.x*sz.z<100&&
      b.max.x>x0-.9&&b.min.x<x1+.9&&b.max.z>z0-.9&&b.min.z<z1+.9){
     // Use actual low-vertex contact footprint when the mesh is not gigantic.
     // This prevents a top overhang or sloped body from broadening the stamp.
     const a=o.geometry.attributes.position,y=b.min.y;let ax=b.min.x,bx=b.max.x,az=b.min.z,bz=b.max.z;
     if(a&&a.count<2400){
      let minx=Infinity,maxx=-Infinity,minz=Infinity,maxz=-Infinity;
      for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(p.y>Math.max(.22,y+.18))continue;minx=Math.min(minx,p.x);maxx=Math.max(maxx,p.x);minz=Math.min(minz,p.z);maxz=Math.max(maxz,p.z)}
      if(maxx-minx>.04&&maxz-minz>.04){ax=minx;bx=maxx;az=minz;bz=maxz}
     }
     const w=bx-ax,d=bz-az,h=sz.y,r=Math.min(1.05,Math.max(.28,.29+h*.09+Math.min(w,d)*.13));
     const peak=Math.min(.40,.27+h*.025);rec.footprints.push([ax,bx,az,bz,r,peak]);
    }
   }
   for(const c of o.children)scan(c,root);
  };
  roots.forEach(r=>scan(r,r));
  // Receiver coordinates are authored from actual initial world geometry,
  // not its original tiled albedo UV. The UV2 follows each moving platform
  // or half independently, with no map-space sampling drift.
  if(rec.footprints.length){
   for(const o of rec.receivers){
    const src=o.geometry,geo=src.clone(),a=geo.attributes.position,uv2=new Float32Array(a.count*2);
    for(let i=0;i<a.count;i++){tmp.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);uv2[2*i]=(tmp.x-x0)/(x1-x0);uv2[2*i+1]=1-(tmp.z-z0)/(z1-z0)}
    geo.setAttribute('uv2',new THREE.BufferAttribute(uv2,2));o.geometry=geo
   }
  }
  records.set(key,rec)
 }
 function trim(active){
  let live=[...records.values()].filter(r=>r.atlas),bytes=live.reduce((sum,r)=>sum+r.atlas.image.data.byteLength,0);
  for(const old of live.filter(r=>r!==active).sort((a,b)=>a.seen-b.seen)){
   if(bytes<=budget&&live.length<=3)break;
   const tex=old.atlas;bytes-=tex.image.data.byteLength;live=live.filter(r=>r!==old);
   for(const m of old.materials)if(m.aoMap===tex){m.aoMap=null;m.needsUpdate=true}
   old.materials.clear();old.applied=0;old.atlas=null;tex.dispose()
  }
 }
 function bake(rec){
  if(!rec||!rec.footprints.length)return null;
  rec.seen=++serial;if(rec.atlas)return rec.atlas;
  const t=performance.now(),[x0,x1,z0,z1]=rec.bounds;
  const n=Math.max(x1-x0,z1-z0)>70?512:256,sx=n/(x1-x0),sz=n/(z1-z0),field=new Uint8Array(n*n);
  // Max rather than additive blending: adjacent pieces of the same assembly
  // cannot accumulate into artificial black rectangles under dense scenery.
  for(const [a,b,c,d,r,peak] of rec.footprints){
   const u0=Math.max(0,Math.floor((a-r-x0)*sx)),u1=Math.min(n-1,Math.ceil((b+r-x0)*sx));
   const v0=Math.max(0,Math.floor((z1-d-r)*sz)),v1=Math.min(n-1,Math.ceil((z1-c+r)*sz));
   for(let j=v0;j<=v1;j++){const z=z1-(j+.5)/sz, dz=Math.max(c-z,z-d,0);
    for(let i=u0;i<=u1;i++){
     const x=x0+(i+.5)/sx,dx=Math.max(a-x,x-b,0),dist=Math.hypot(dx,dz);
     if(dist>=r)continue;const q=1-dist/r,val=Math.round(255*peak*q*q*(3-2*q)),k=j*n+i;
     if(val>field[k])field[k]=val
    }
   }
  }
  const bytes=new Uint8Array(n*n*4);let coverage=0,peak=0;
  for(let i=0;i<field.length;i++){const f=field[i];if(f>2)coverage++;peak=Math.max(peak,f);bytes[i*4]=bytes[i*4+1]=bytes[i*4+2]=255-f;bytes[i*4+3]=255}
  const ao=new THREE.DataTexture(bytes,n,n,THREE.RGBAFormat);ao.name='Baked indirect AO '+rec.key;ao.encoding=THREE.LinearEncoding;ao.wrapS=ao.wrapT=THREE.ClampToEdgeWrapping;ao.magFilter=THREE.LinearFilter;ao.minFilter=THREE.LinearMipmapLinearFilter;ao.generateMipmaps=true;ao.needsUpdate=true;
  rec.atlas=ao;rec.coverage=coverage/field.length;rec.peak=peak/255;rec.texels=n*n;rec.ms=performance.now()-t;trim(rec);return ao
 }
 function bind(m,r){
  if(!m||(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial)||m.aoMap&&m.aoMap!==r.atlas)return false;
  const ao=bake(r);if(!ao)return false;
  if(m.aoMap!==ao){m.aoMap=ao;m.aoMapIntensity=intensity(r.key);m.needsUpdate=true}
  r.materials.add(m);return true
 }
 function activate(key){
  const r=records.get(key);if(!r||!r.footprints.length)return;
  r.applied=0;
  for(const o of r.receivers)for(const i of r.receiverSlots.get(o))if(bind(materials(o)[i],r))r.applied++;
 }
 // Parking slabs have their existing authored full-deck UVs, no geometry
 // mutation or procedural changes to the collapsing zones are required.
 function parking(m){const r=records.get('parking'),ok=r&&bind(m,r);if(ok)r.applied=r.materials.size;return ok}
 // The match-owned zone merge preserves paint UV but historically discards
 // secondary UV. Reapply the same atlas coordinate to only its merged floors.
 function parkingFix(root){
  const r=records.get('parking');if(!r?.atlas)return;
  root.traverse(o=>{
   if(!o.isMesh||o.geometry.attributes.uv2||!o.geometry.attributes.uv||!materials(o).some(m=>m?.aoMap===r.atlas))return;
   const geo=o.geometry.clone();geo.setAttribute('uv2',geo.attributes.uv.clone());o.geometry=geo
  })
 }
 function stats(){return Object.fromEntries([...records].map(([key,r])=>[key,{receivers:r.receivers.length,footprints:r.footprints.length,baked:!!r.atlas,applied:r.applied,coverage:r.coverage,peak:r.peak||0,ms:r.ms,texels:r.texels}]))}
 return {captures,activate,parking,parkingFix,stats}
})();

function surfaceSeed(key){
 let n=617;
 for(const ch of key)n=Math.imul(n,31)+ch.charCodeAt(0);
 return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
 // Procedural material library (106). The existing packed mineral atlas is
// the only world-space grain sampler. Each map supplies a scale and physical
// response, rather than inheriting the same quartz texture on every floor.
// [kind, amount, macro frequency, fine X/Y frequencies, coarse/grain/roughness/relief responses, baked alpha]
const PROC_MAP106={
 grave:  ['stone', .76,.044,.33,.41, 1.16,.94,1.08,1.18,.25],
 crater: ['basalt',.83,.038,.29,.43, 1.23,1.06,1.12,1.28,.29],
 beach:  ['sand',  .61,.046,.26,.56, 1.03,1.02,.92,.78,.22],
 city:   ['concrete',.64,.055,.40,.48, .9,1.03,1,.95,.23],
 ztown:  ['asphalt',.38,.048,.29,.35, .78,.88,1.06,.81,.12],
 zyard:  ['asphalt',.69,.048,.30,.39, 1.05,1.04,1.1,1.08,.24],
 bridge: ['asphalt',.62,.052,.29,.34, 1,1,1,1,.18],
 pinball:['lacquer',.23,.072,.46,.74, .55,.65,.45,.38,.085],
 toys:   ['cloth', .32,.069,.46,.67, .68,1.05,.72,.68,.095],
 parking:['concrete',.59,.055,.37,.49,.93,1.08,.95,.92,.22],
 office: ['fabric',.35,.067,.40,.63,.66,.92,.66,.57,.11],
 lab:    ['resin', .24,.071,.48,.62,.56,.74,.50,.40,.085],
 kitchen:['ceramic',.27,.058,.46,.46,.66,.70,.53,.44,.085],
 garage: ['concrete',.64,.052,.39,.45,.95,1.11,1.02,1.06,.23],
 market: ['terrazzo',.32,.072,.44,.47,.68,.95,.58,.55,.105],
 build:  ['concrete',.78,.045,.30,.52,1.17,1.11,1.16,1.18,.27],
 moon:   ['regolith',.76,.036,.28,.36,1.18,1.08,1.08,1.17,.23],
 farm:   ['pasture',.86,.041,.33,.54,1.03,1.09,.94,1.02,.22],
 mill:   ['pasture',.85,.044,.30,.50,1.07,1.01,.92,.99,.22],
 vine:   ['soil', .86,.037,.31,.52,1.14,1.05,1.01,1.03,.22],
 soccer: ['turf', .78,.052,.40,.62,.81,1.16,.8,.82,.16],
 bomb:   ['plate',.63,.058,.43,.43,.91,1,.96,.96,.23],
 sprint: ['asphalt',.60,.052,.32,.38,.95,.97,1,.95,.19],
 afterdark:['asphalt',.61,.052,.31,.38,.95,1,1,.98,.19]
};
const procMap106=key=>PROC_MAP106[key]||PROC_MAP106.city;
// Generate a small *periodic* neutral tile and composite it into existing
// albedo, never add a GPU texture. Coarse/micro samples wrap exactly by lattice
// interpolation, and the directional weave/ripples are integer-periodic.
// Seeded locally so gameplay and object placement RNG remain unchanged.
function detailTile106(key){
 const profile=procMap106(key),kind=profile[0],N=128,R=surfaceSeed('proc106:'+key);
 const cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d'),img=c.createImageData(N,N),d=img.data;
 const grid=n=>Float32Array.from({length:n*n},()=>R()-.5);
 const g0=grid(4),g1=grid(16),g2=grid(64);
 const sample=(g,n,u,v)=>{
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,aa=a*a*(3-2*a),bb=b*b*(3-2*b),mask=n-1;
  const x0=i&mask,x1=(i+1)&mask,y0=(j&mask)*n,y1=((j+1)&mask)*n;
  return (g[y0+x0]*(1-aa)+g[y0+x1]*aa)*(1-bb)+(g[y1+x0]*(1-aa)+g[y1+x1]*aa)*bb
 };
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,co=sample(g0,4,u,v),mi=sample(g1,16,u,v),fine=sample(g2,64,u,v);
  let k;
  if(kind==='cloth'||kind==='fabric'){
   // Alternating crossing fibres, with irregular thread thickness.
   const a=Math.sin(u*Math.PI*64+co*.8),b=Math.sin(v*Math.PI*64+mi*.8);
   k=co*.38+mi*.28+fine*.22+(a*b)*.10+(a+b)*.05
  }else if(kind==='pasture'||kind==='soil'||kind==='turf'){
   const strand=sample(g2,64,u*2,v),tuft=sample(g1,16,u,v*2);
   k=co*.65+tuft*.38+strand*.48+fine*.18
  }else if(kind==='sand'){
   const rip=Math.sin((v*10+u*2+co*.27+mi*.06)*Math.PI*2);
   k=co*.46+mi*.31+fine*.62+rip*.14
  }else if(kind==='regolith'||kind==='basalt'||kind==='asphalt'){
   // Coarse deposits, small pitted grains and crushed aggregate.
   const pore=Math.max(0,Math.abs(fine)-.20);
   k=co*.62+mi*.46+fine*.74+(fine<0?-pore:pore*.4)
  }else if(kind==='terrazzo'){
   k=co*.32+mi*.36+fine*.68+(fine>.33?.14:fine<-.31?-.16:0)
  }else if(kind==='concrete'||kind==='stone'){
   const brush=sample(g1,16,u,v*3);
   k=co*.76+mi*.30+brush*.33+fine*.45
  }else if(kind==='plate'||kind==='lacquer'||kind==='resin'){
   k=co*.28+sample(g1,16,u,v*4)*.36+fine*.38
  }else{
   k=co*.43+mi*.40+fine*.32
  }
  const b=Math.max(36,Math.min(220,Math.round(128+k*112))),i=(y*N+x)*4;
  d[i]=d[i+1]=d[i+2]=b;d[i+3]=255
 }
 c.putImageData(img,0,0);return cv
}
 // Painted dirt and straw lanes are finished, not covered by the generic
 // decorative coloured flecks. Pixel-level texture remains soft after mips.
 function henSurfaceFinish94(key,tex){
  const c=tex.image.getContext('2d'),{width:w,height:h}=tex.image,R=surfaceSeed('hens-top-finish94:'+key),img=c.getImageData(0,0,w,h),d=img.data;
  for(let i=0;i<d.length;i+=4){const factor=d[i]>d[i+1]*1.015?1.12:.47;const grain=(R()-.5)*14*factor+(R()<.018?-10:0)*factor;
   d[i]+=grain;d[i+1]+=grain*.93;d[i+2]+=grain*.77
  }
  c.putImageData(img,0,0);tex.needsUpdate=true;arenaSurfaces.delete(key)
 }
function finishSurface(key,tex=arenaSurfaces.get(key)){
 if(!tex)return;
 if(key==='farm'||key==='mill'||key==='vine')return henSurfaceFinish94(key,tex);
 const c=tex.image.getContext('2d'),{width:w,height:h}=tex.image,R=surfaceSeed(key);
 c.save();c.setLineDash([]);c.setTransform(w/1024,0,0,h/1024,0,0);
 const natural=['farm','mill','vine','grave','soccer'].includes(key);
 const clean=['office','lab','market','kitchen','toys','pinball'].includes(key);
 const ellipse=(x,y,a,b,rot,col)=>{
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,rot,0,Math.PI*2);c.fill()
 };
 // Several scales of aggregate, mottling and dust.
 const noise=document.createElement('canvas'),p=noise.getContext('2d');
 c.globalCompositeOperation='overlay';
 // Retain broad mottling; replace the two generic high-frequency noise
 // passes with a material-specific periodic bake (same final canvas).
 for(const size of [8,36]){
  noise.width=noise.height=size;
  const pixels=p.createImageData(size,size),d=pixels.data;
  for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=R()*255;d[i+3]=255}
  p.putImageData(pixels,0,0);
  c.globalAlpha=(key==='ztown'?.059:clean?.042:key==='soccer'?.075:natural?.135:.105);
  c.drawImage(noise,0,0,1024,1024)
 }
 // Preserve the deterministic positions of all existing subsequent painted
 // details (inspection covers, scuffs, stripes). Advance the old local RNG.
 for(let i=0;i<143*143+512*512;i++)R();
 c.globalAlpha=procMap106(key)[9];
 c.fillStyle=c.createPattern(detailTile106(key),'repeat');c.fillRect(0,0,1024,1024);
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
 if(key==='ztown'){c.restore();tex.needsUpdate=true;arenaSurfaces.delete(key);return}
 if(key==='beach'){
  // Match the exact outline and UV scale used by the shrinking island.
  for(const [k,col] of [[.885,'#71432824'],[.93,'#71432836'],[.974,'#fff2c458']]){
   c.beginPath();c.rect(0,0,1024,1024);
   for(let i=0;i<=480;i++){
    const t=i*Math.PI/240,r=(islF(t)*k+.012*Math.sin(29*t)+.006*Math.sin(51*t))*1024/2.7;
    c[i?'lineTo':'moveTo'](512+r*Math.cos(t),512+r*Math.sin(t))
   }
   c.closePath();c.fillStyle=col;c.fill('evenodd')
  }
  for(let i=0;i<700;i++){
   const t=R()*6.283,r=islF(t)*(.87+R()*.12)*1024/2.7;
   ellipse(512+r*Math.cos(t),512+r*Math.sin(t),1+R()*3,.9,t+1.57,i%3?'#74452f66':'#fff6dbbd')
  }
 }else if(key==='moon'||key==='crater'||key==='bomb'){
  for(let i=0;i<68;i++){
   const x=R()*1024,y=R()*1024,r=3+R()**4*42;
   if(Math.hypot(x-512,y-512)<150&&key!=='moon')continue;
   const glow=c.createRadialGradient(x,y,0,x,y,r);
   for(const [p,col] of [[0,'#1b111333'],[.56,'#140c104d'],[.7,'#ffebc037'],[1,'#eee0cc00']])glow.addColorStop(p,col);
   ellipse(x,y,r,r,0,glow)
  }
 }else if(natural){
  const palette=key==='grave'?['#c78744','#96614a','#c3a061']:key==='vine'?['#c6af41','#8d5725','#9eb346']:key==='soccer'?['#68854d','#879066','#8c9a61']:['#688545','#d0b763','#b2c870'];
  for(let i=0;i<95;i++){
   const x=R()*1024,y=R()*1024;
   for(let j=0;j<19;j++){
    const a=R()*6.28,r=R()*36,u=x+r*Math.cos(a),v=y+r*Math.sin(a),l=1+R()*3;
    ellipse(u+1,v+1,l,1.3,a,key==='soccer'?'#20180622':'#2018064a');
    ellipse(u,v,l,1.1,a,palette[j%3]+(key==='soccer'?'55':'a0'))
   }
  }
 }else if(clean){
  // Scuffs in varnish, heel marks and fibres in the printed play mat.
  for(let i=0;i<280;i++){
   c.save();c.translate(R()*1024,R()*1024);c.rotate(R()*Math.PI);
   c.fillStyle=i%3?'#2a252012':'#ffffff35';
   for(let j=0;j<4;j++)c.fillRect(R()*6,R()*5,2+R()*(key==='toys'?5:15),.7);
   c.restore()
  }
  if(key==='toys'||key==='pinball'){
   c.setLineDash([6,4]);c.lineWidth=2;c.strokeStyle='#fff9dc96';
   c.strokeRect(12,12,1000,1000)
  }
 }else{
  const road=key==='bridge',heavy=['build','zyard'].includes(key);
  for(let i=0;i<(road?3:8);i++){
   c.save();c.translate(road?(i%2?375:124):R()*1024,road?0:R()*1024);
   c.rotate(road?0:R()*6.28);
   for(const side of [-1,1]){
    c.strokeStyle=heavy?'#34251642':'#15151b32';c.lineWidth=heavy?9:5;
    c.setLineDash(heavy?[3,3]:[]);c.beginPath();c.moveTo(side*15,0);
    c.quadraticCurveTo(side*15,100,side*15+(road?8:120),road?1024:225);c.stroke()
   }
   c.restore()
  }
  // Cast iron inspection covers with recess, lip, slots and fasteners.
  if(['city','ztown','zyard'].includes(key))for(const x of [126,898]){
   const y=x===126?388:636;
   for(const [r,t] of [[19,'#18191bb0'],[17,'#aba8a0'],[15,'#414349']])ellipse(x,y,r,r,0,t);
   for(let j=-2;j<=2;j++){
    c.fillStyle='#15171b';c.fillRect(x-9,y+j*4,18,2)
   }
   for(const s of [-1,1])ellipse(x+12*s,y,1,1,0,'#cac9bd')
  }
 }
 c.restore();tex.needsUpdate=true;arenaSurfaces.delete(key)
}

// --- derby: round platform over the abyss
const derbyArena=new THREE.Group();scene.add(derbyArena);
const derbyTop=new THREE.Group();derbyArena.add(derbyTop);
{const tex=canvasTex(1024,1024,(x)=>{const C=512;for(let i=10;i>0;i--){x.fillStyle=i%2?'#4a3a3c':'#403234';x.beginPath();x.arc(C,C,i*51.2,0,7);x.fill()}
  for(let i=0;i<9000;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,220,200':'0,0,0'},${Math.random()*.08})`;x.fillRect(Math.random()*1024,Math.random()*1024,3,3)}
  for(let i=0;i<260;i++){const a=Math.random()*7,r=Math.random()*500,rr=6+Math.random()*26;x.fillStyle=`rgba(${Math.random()<.5?'30,20,22':'90,70,70'},.35)`;x.beginPath();
    for(let k=0;k<6;k++){const b=k/6*Math.PI*2+Math.random()*.5;x.lineTo(C+Math.cos(a)*r+Math.cos(b)*rr,C+Math.sin(a)*r+Math.sin(b)*rr)}x.fill()}
  x.lineCap='round';x.lineJoin='round';for(let i=0;i<15;i++){let a=Math.random()*7,r=150+Math.random()*120,px=C+Math.cos(a)*r,py=C+Math.sin(a)*r;const pts=[[px,py]];
    for(let k=0;k<9;k++){r+=18+Math.random()*30;a+=(Math.random()-.5)*.25;px=C+Math.cos(a)*r;py=C+Math.sin(a)*r;if(r>505)break;pts.push([px,py])}
    for(const [w,c] of [[12,'rgba(255,80,0,.25)'],[5,'rgba(255,120,20,.9)'],[2,'rgba(255,230,120,1)']]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();pts.forEach(([u,v],j)=>j?x.lineTo(u,v):x.moveTo(u,v));x.stroke()}}
  x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;for(let k=0;k<24;k++){const a=k/24*Math.PI*2;x.beginPath();x.moveTo(C+Math.cos(a)*130,C+Math.sin(a)*130);x.lineTo(C+Math.cos(a)*510,C+Math.sin(a)*510);x.stroke()}
  for(const r of [130,256,384,500])for(let k=0;k<r/7;k++){const a=k/(r/7)*Math.PI*2;x.fillStyle='rgba(255,170,90,.4)';x.beginPath();x.arc(C+Math.cos(a)*(r-8),C+Math.sin(a)*(r-8),2.6,0,7);x.fill()}
  x.lineCap='round';for(let k=0;k<14;k++){const r=150+Math.random()*320,a=Math.random()*7,l=.4+Math.random()*.8;x.strokeStyle='rgba(10,30,40,.12)';x.lineWidth=9;
    for(const o of [-14,14]){x.beginPath();x.arc(C,C,r+o,a,a+l);x.stroke()}}
  x.strokeStyle='rgba(255,140,40,.75)';x.lineWidth=10;x.beginPath();x.arc(C,C,120,0,7);x.stroke();
  x.fillStyle='rgba(255,170,80,.6)';x.font='bold 90px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('★',C,C);
  x.font='bold 34px sans-serif';x.fillStyle='rgba(255,200,160,.22)';for(let k=0;k<4;k++){x.save();x.translate(C,C);x.rotate(k*Math.PI/2);x.fillText('LAVA CRATER',0,-300);x.restore()}});
 const sideTex=canvasTex(1024,32,(x)=>{x.fillStyle='#2a1e20';x.fillRect(0,0,1024,32);texNoise(x,1024,32,2000,.15);x.strokeStyle='rgba(255,110,20,.9)';x.lineWidth=2;
   for(let k=0;k<30;k++){const u=Math.random()*1024;x.beginPath();x.moveTo(u,0);x.lineTo(u+rnd(-8,8),12);x.lineTo(u+rnd(-8,8),32);x.stroke()}});sideTex.wrapS=THREE.RepeatWrapping;sideTex.repeat.set(4,1);
 const side=new THREE.MeshLambertMaterial({map:sideTex});
  arenaSurfaces.set('crater',tex);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(R0,R0,1,72),[side,new THREE.MeshLambertMaterial({map:tex}),side]);
 top.position.y=-.5;top.receiveShadow=true;derbyTop.add(top);
 for(let i=0;i<48;i++){const a=i/48*Math.PI*2;const b=new THREE.Mesh(box(2.3,.45,.6),new THREE.MeshLambertMaterial({color:i%2?0x2a2224:0xffb020}));
  b.position.set(Math.sin(a)*(R0-.2),.1,Math.cos(a)*(R0-.2));b.rotation.y=a+Math.PI/2;b.receiveShadow=true;derbyTop.add(b)}
 derbyTop.add(rockBase(R0*.98,16,0x2e2224));
 const neon=new THREE.Mesh(new THREE.TorusGeometry(R0+.02,.12,8,96),new THREE.MeshBasicMaterial({color:0xff6a10}));neon.rotation.x=Math.PI/2;neon.position.y=-.75;derbyTop.add(neon);
 const neon2=new THREE.Mesh(new THREE.TorusGeometry(R0-.95,.05,6,96),new THREE.MeshBasicMaterial({color:0xffc070}));neon2.rotation.x=Math.PI/2;neon2.position.y=.02;derbyTop.add(neon2);}
const deco=[];
function floaters(group,n,col,minD){for(let i=0;i<n;i++){const s=1+Math.random()*2.5;
  const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),std(col,{roughness:1}));
  const a=Math.random()*7,d=minD+Math.random()*24;m.position.set(Math.sin(a)*d,-6-Math.random()*20,Math.cos(a)*d);m.userData.p=Math.random()*7;group.add(m);deco.push(m)}
 const cm=new THREE.SpriteMaterial({map:glowTex,color:0xfff0f4,transparent:true,opacity:.55,depthWrite:false,fog:false});
 for(let i=0;i<22;i++){const c=new THREE.Sprite(cm);c.scale.set(14+Math.random()*16,9+Math.random()*8,1);const a=Math.random()*7,d=8+Math.random()*34;c.position.set(Math.sin(a)*d,-26-Math.random()*10,Math.cos(a)*d);group.add(c)}}

function island(group,x,y,z,s){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);group.add(g);deco.push(g);g.userData.p=Math.random()*7;
  const top=new THREE.Mesh(cyl(3,3.2,.6,9),std(0x5fbf5a,{roughness:1}));g.add(top);const rk=new THREE.Mesh(new THREE.ConeGeometry(3.1,4,9),std(0x7a4a68,{roughness:1}));rk.rotation.x=Math.PI;rk.position.y=-2.3;g.add(rk);
  for(let k=0;k<3;k++){const t=new THREE.Group();t.position.set(rnd(-1.8,1.8),.3,rnd(-1.8,1.8));const tr=new THREE.Mesh(cyl(.15,.2,1,5),std(0x7a4b2a));tr.position.y=.5;t.add(tr);
    const lf=new THREE.Mesh(new THREE.ConeGeometry(.9,1.8,6),std(k%2?0x2f9a4a:0x3fb55a));lf.position.y=1.7;t.add(lf);lf.castShadow=true;g.add(t)}
  const fp=new THREE.Mesh(cyl(.05,.05,2.4,4),MAT.chrome);fp.position.set(1.5,1.5,1.2);g.add(fp);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(1,.6),new THREE.MeshLambertMaterial({color:0xff3b5c,side:THREE.DoubleSide}));fl.position.set(2.0,2.4,1.2);g.add(fl);g.userData.flag=fl}


// --- bomb: walled round arena
const RB=17;
const bombArena=new THREE.Group();scene.add(bombArena);
let bombWall;
{const tex=canvasTex(512,512,(x)=>{x.fillStyle='#3a3542';x.fillRect(0,0,512,512);
  for(let i=0;i<2500;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.05})`;x.fillRect(Math.random()*512,Math.random()*512,2,2)}
  x.strokeStyle='rgba(255,210,63,.35)';x.lineWidth=4;for(const r of [60,140,220]){x.beginPath();x.arc(256,256,r,0,7);x.stroke()}
  x.fillStyle='#ff5a3c';x.beginPath();x.arc(256,256,26,0,7);x.fill();
  x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1.5;for(let k=0;k<9;k++){let px=Math.random()*512,py=Math.random()*512;x.beginPath();x.moveTo(px,py);for(let j=0;j<6;j++){px+=rnd(-22,22);py+=rnd(-22,22);x.lineTo(px,py)}x.stroke()}
  x.fillStyle='#2a2630';x.strokeStyle='#5a5466';x.lineWidth=3;for(const [mx,my] of [[150,370],[370,140]]){x.beginPath();x.arc(mx,my,18,0,7);x.fill();x.stroke();for(let j=-2;j<=2;j++){x.beginPath();x.moveTo(mx-13,my+j*6);x.lineTo(mx+13,my+j*6);x.stroke()}}
  x.fillStyle='rgba(255,255,255,.18)';x.font='bold 40px sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(let k=0;k<8;k++){x.save();x.translate(256,256);x.rotate(k*Math.PI/4);x.fillText(String(k+1),0,-178);x.restore()}
  x.fillStyle='rgba(0,0,0,.28)';for(let k=0;k<5;k++){x.beginPath();x.ellipse(rnd(80,430),rnd(80,430),rnd(14,30),rnd(8,16),rnd(0,3),0,7);x.fill()}});
 const side=new THREE.MeshLambertMaterial({color:0x2a2530});
  arenaSurfaces.set('bomb',tex);
 const f=new THREE.Mesh(new THREE.CylinderGeometry(RB+1.5,RB+1.5,1,72),[side,new THREE.MeshLambertMaterial({map:tex}),side]);
 f.position.y=-.5;f.receiveShadow=true;bombArena.add(f);
 const hz=canvasTex(256,32,(x)=>{x.fillStyle='#ffd23f';x.fillRect(0,0,256,32);x.fillStyle='#1a1a1a';for(let i=-2;i<12;i++){x.beginPath();x.moveTo(i*32,32);x.lineTo(i*32+16,32);x.lineTo(i*32+32,0);x.lineTo(i*32+16,0);x.fill()}});
 hz.wrapS=THREE.RepeatWrapping;hz.repeat.set(16,1);
 bombWall=new THREE.Mesh(new THREE.CylinderGeometry(RB+.3,RB+.3,.9,72,1,true),new THREE.MeshLambertMaterial({map:hz,side:THREE.DoubleSide}));
 bombWall.position.y=.45;bombArena.add(bombWall);
 bombArena.add(rockBase(RB+1.4,16,0x3b2f45));}
floaters(bombArena,10,0x4a3a55,RB+10);
{const brl=[std(0xd8323f,{roughness:.5,metalness:.3}),std(0xffd23f,{roughness:.5,metalness:.3}),std(0x2f5bd8,{roughness:.5,metalness:.3})],tyreG=new THREE.TorusGeometry(.42,.2,6,14).rotateX(Math.PI/2);
 for(let i=0;i<16;i++){const a=(i+.5)/16*Math.PI*2+rnd(-.05,.05),r=RB+1.0,g=new THREE.Group();g.position.set(Math.sin(a)*r,0,Math.cos(a)*r);bombArena.add(g);
   if(i%2){const n=2+(Math.random()*3|0);for(let k=0;k<n;k++){const t=new THREE.Mesh(tyreG,MAT.tyre);t.position.y=.2+k*.38;t.castShadow=true;g.add(t)}}
   else{const b=new THREE.Mesh(cyl(.38,.38,1.1,12),brl[i/2%3]);b.position.y=.55;b.castShadow=true;g.add(b);
     for(const y of [.25,.85]){const rg=new THREE.Mesh(cyl(.4,.4,.05,12),MAT.dark);rg.position.y=y;g.add(rg)}
     const lid=new THREE.Mesh(cyl(.3,.3,.03,10),MAT.dark);lid.position.y=1.11;g.add(lid)}}}
const bombLamps=[],lampMat=new THREE.MeshBasicMaterial({color:0xff3020});
for(let i=0;i<14;i++){const g=new THREE.Group();const post=new THREE.Mesh(cyl(.09,.12,1.3,6),std(0x222228));post.position.y=.65;g.add(post);
  const l=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),lampMat);l.position.y=1.4;g.add(l);const gl=new THREE.Sprite(GLOW.red);gl.position.y=1.4;gl.scale.setScalar(1.8);g.add(gl);
  g.userData.a=i/14*Math.PI*2;bombArena.add(g);bombLamps.push(g)}

// --- soccer field (stadium)
const F={W:15,L:24,GH:4.2,GD:3,C:4};
const field=new THREE.Group();scene.add(field);
let sbDraw=()=>{};
{const S=20;const tex=canvasTex(F.W*2*S,F.L*2*S,(x,w,h)=>{
   // mowing pattern: long bands plus faint cross bands, then grain
   for(let i=0;i<14;i++){x.fillStyle=i%2?'#4f6d3e':'#5b7a46';x.fillRect(0,i*h/14,w,h/14+1)}
   for(let i=0;i<8;i++)if(i%2){x.fillStyle='rgba(255,255,255,.035)';x.fillRect(i*w/8,0,w/8,h)}
   for(let i=0;i<9000;i++){x.fillStyle=Math.random()<.5?'rgba(37,53,24,.13)':'rgba(176,189,136,.09)';x.fillRect(Math.random()*w,Math.random()*h,2,2+Math.random()*3)}
   // wear in the goal mouths and centre
   for(const [cx,cy,r] of [[w/2,0,4*S],[w/2,h,4*S],[w/2,h/2,2.2*S]]){const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(120,110,60,.35)');g.addColorStop(1,'rgba(120,110,60,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2)}
   x.strokeStyle='rgba(255,255,255,.93)';x.fillStyle='rgba(255,255,255,.93)';x.lineWidth=.16*S;x.lineCap='round';
   const L=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()},dot=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()};
   const i0=.35*S,c=F.C*S;
   x.beginPath();x.moveTo(c+i0*.4,i0);x.lineTo(w-c-i0*.4,i0);x.lineTo(w-i0,c+i0*.4);x.lineTo(w-i0,h-c-i0*.4);x.lineTo(w-c-i0*.4,h-i0);x.lineTo(c+i0*.4,h-i0);x.lineTo(i0,h-c-i0*.4);x.lineTo(i0,c+i0*.4);x.closePath();x.stroke();
   L(i0,h/2,w-i0,h/2);x.beginPath();x.arc(w/2,h/2,5*S,0,7);x.stroke();dot(w/2,h/2,.3*S);
   for(const s of [0,1]){const y=s?h-i0:i0,dy=s?-1:1;
     x.strokeRect(w/2-8*S,s?y-6.5*S:y,16*S,6.5*S);x.strokeRect(w/2-4.6*S,s?y-2.6*S:y,9.2*S,2.6*S);dot(w/2,y+dy*4.6*S,.28*S);
     x.beginPath();if(s)x.arc(w/2,y-4.6*S,3.6*S,Math.PI+.75,2*Math.PI-.75);else x.arc(w/2,y+4.6*S,3.6*S,.75,Math.PI-.75);x.stroke()}
   x.save();x.translate(w/2,h/2);x.rotate(-Math.PI/2);x.font=`900 ${1.5*S}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.16)';x.fillText('HARD RUMBLE',0,0);x.restore();
   x.fillStyle='#3d5732';for(const [px,py,sx,sy] of [[0,0,1,1],[w,0,-1,1],[0,h,1,-1],[w,h,-1,-1]]){x.beginPath();x.moveTo(px,py);x.lineTo(px+sx*c,py);x.lineTo(px,py+sy*c);x.fill()}});
 const gdet=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const px=Math.random()*w,py=Math.random()*h,l=3+Math.random()*7,v=Math.random();x.strokeStyle=v<.5?`rgba(40,40,40,${.25+Math.random()*.25})`:`rgba(220,220,220,${.2+Math.random()*.25})`;x.lineWidth=1+Math.random();x.beginPath();x.moveTo(px,py);x.lineTo(px+rnd(-1.5,1.5),py-l);x.stroke()}});
 gdet.encoding=THREE.LinearEncoding;gdet.wrapS=gdet.wrapT=THREE.RepeatWrapping;
  arenaSurfaces.set('soccer',tex);
 const grassM=new THREE.MeshLambertMaterial({map:tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const turfDetail=(m,w,h,x,z)=>{m.onBeforeCompile=sh=>{sh.uniforms.turfSpan={value:new THREE.Vector2(w,h)};sh.uniforms.turfOrigin={value:new THREE.Vector2(x,z)};sh.uniforms.tDet={value:gdet};sh.fragmentShader='uniform vec2 turfSpan,turfOrigin;uniform sampler2D tDet;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=mix(vec3(1.),texture2D(tDet,(vUv*turfSpan+turfOrigin)).rgb*2.,.30)*mix(vec3(1.),texture2D(tDet,(vUv*turfSpan+turfOrigin)*vec2(7./30.,11./48.)+.37).rgb*2.,.15);')};};
 turfDetail(grassM,F.W*2,F.L*2,0,0);
 const top=new THREE.Mesh(new THREE.PlaneGeometry(F.W*2,F.L*2),grassM);top.rotation.x=-Math.PI/2;top.position.y=.03;top.receiveShadow=true;top.userData.keep=true;field.add(top);
 const roT=canvasTex(512,512,(x,w,h)=>{for(let i=0;i<16;i++){x.fillStyle=i%2?'#405b33':'#486239';x.fillRect(0,i*h/16,w,h/16+1)}for(let i=0;i<14000;i++){x.fillStyle=Math.random()<.5?'rgba(25,43,20,.16)':'rgba(145,164,119,.08)';x.fillRect(Math.random()*w,Math.random()*h,2,2+Math.random()*3)}});roT.wrapS=roT.wrapT=THREE.RepeatWrapping;roT.repeat.set(3,4);
 const base=new THREE.Mesh(box(F.W*2+18,1.2,F.L*2+9),[0,0,1,0,0,0].map(i=>i?new THREE.MeshLambertMaterial({map:roT}):new THREE.MeshLambertMaterial({color:0x3d5732})));base.position.y=-.6;base.receiveShadow=true;field.add(base);
 const rock=new THREE.Mesh(new THREE.ConeGeometry(F.L+6,18,8),std(0x5a6b7a,{roughness:1}));rock.rotation.x=Math.PI;rock.position.y=-10;rock.scale.x=.7;field.add(rock);
 const adTex=canvasTex(512,64,(x)=>{const ads=[['HARD RUMBLE','#1a0f2e','#ffd23f'],['ТУРБО','#ff3b5c','#fff'],['ГОЛ!','#2f5bd8','#fff'],['ШИНИ+','#34d399','#1a0f2e']];
   ads.forEach(([t,bg,fg],k)=>{x.fillStyle=bg;x.fillRect(k*128,0,128,64);x.fillStyle=fg;x.font='bold 26px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,k*128+64,33,116)})});
 adTex.wrapS=THREE.RepeatWrapping;
 const wallM=new THREE.MeshLambertMaterial({color:0xf2f2f7}),railM=[new THREE.MeshLambertMaterial({color:0x4d7cff}),new THREE.MeshLambertMaterial({color:0xff3b5c})];
 const wall=(x,z,len,rot,team)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;
   const w=new THREE.Mesh(box(len,.8,.4),wallM);w.position.y=.4;w.castShadow=w.receiveShadow=true;g.add(w);
   const at=adTex.clone();at.needsUpdate=true;at.repeat.set(Math.max(1,Math.round(len/10)),1);const am=new THREE.MeshBasicMaterial({map:at,color:0xe8e8e8});const sp=.03+Math.random()*.02;
   for(const sd of [-1,1]){const ad=new THREE.Mesh(new THREE.PlaneGeometry(len-.1,.62),am);ad.position.set(0,.42,sd*.205);if(sd<0)ad.rotation.y=Math.PI;ad.userData.keep=true;ad.onBeforeRender=()=>{at.offset.x=(performance.now()*.001*sp)%1};g.add(ad)}
   const r=new THREE.Mesh(box(len,.12,.46),railM[team]);r.position.y=.86;g.add(r);field.add(g)};
 const sideLen=F.L*2-F.C*2;wall(F.W+.2,0,sideLen,Math.PI/2,0);wall(-F.W-.2,0,sideLen,Math.PI/2,1);
 const endLen=F.W-F.C-F.GH;
 for(const s of [-1,1])for(const sz of [-1,1]){wall(s*(F.GH+endLen/2),sz*(F.L+.2),endLen,0,sz>0?0:1);
   const d=F.C*Math.SQRT2;wall(s*(F.W-F.C/2+.14),sz*(F.L-F.C/2+.14),d+.2,s*sz>0?Math.PI/4:-Math.PI/4,sz>0?0:1)}
 // goals: round white frame, back frame, real net (grid texture)
 const postM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.1}),frameM=new THREE.MeshLambertMaterial({color:0xd8dce6});
 const netTex=canvasTex(64,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=3;x.beginPath();x.moveTo(0,1.5);x.lineTo(w,1.5);x.moveTo(1.5,0);x.lineTo(1.5,h);x.stroke()});
 netTex.wrapS=netTex.wrapT=THREE.RepeatWrapping;
 const netM=(rx,ry)=>{const t=netTex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.2,side:THREE.DoubleSide,depthWrite:false})};
 for(const sz of [-1,1]){const gz=sz*F.L,col=sz>0?0x4d7cff:0xff3b5c,bz=gz+sz*F.GD;
   for(const sx of [-1,1]){const p=new THREE.Mesh(cyl(.17,.17,2.5,12),postM);p.position.set(sx*F.GH,1.25,gz);p.castShadow=true;field.add(p);
     const bp=new THREE.Mesh(cyl(.06,.06,1.2,6),frameM);bp.position.set(sx*F.GH,.6,bz);field.add(bp);
     const st=new THREE.Mesh(cyl(.05,.05,Math.hypot(F.GD,1.3),6),frameM);st.position.set(sx*F.GH,1.85,gz+sz*F.GD/2);st.rotation.x=sz*Math.atan2(F.GD,1.3)*-1;st.rotation.x=-sz*Math.atan2(F.GD,-1.3);field.add(st);
     const sn=new THREE.Mesh(new THREE.PlaneGeometry(F.GD,2.4),netM(F.GD*3,8));sn.rotation.y=Math.PI/2;sn.position.set(sx*F.GH,1.2,gz+sz*F.GD/2);field.add(sn);
     const ground=new THREE.Mesh(cyl(.05,.05,F.GD,6),frameM);ground.rotation.x=Math.PI/2;ground.position.set(sx*F.GH,.05,gz+sz*F.GD/2);field.add(ground)}
   const bar=new THREE.Mesh(cyl(.17,.17,F.GH*2+.34,12),postM);bar.rotation.z=Math.PI/2;bar.position.set(0,2.5,gz);bar.castShadow=true;field.add(bar);
   const bb=new THREE.Mesh(cyl(.06,.06,F.GH*2,6),frameM);bb.rotation.z=Math.PI/2;bb.position.set(0,1.2,bz);field.add(bb);
   const back=new THREE.Mesh(new THREE.PlaneGeometry(F.GH*2,2.4),netM(F.GH*6,8));back.position.set(0,1.2,bz);field.add(back);
   const roof=new THREE.Mesh(new THREE.PlaneGeometry(F.GH*2,F.GD+.2),netM(F.GH*6,F.GD*3));roof.rotation.x=Math.PI/2-sz*.38;roof.position.set(0,1.85,gz+sz*F.GD/2);field.add(roof);
   const goalT=canvasTex(Math.round(F.GH*2*S),F.GD*S,(x,w,h)=>{
     x.fillStyle=sz<0?'#5b7a46':'#4f6d3e';x.fillRect(0,0,w,h);
     for(let i=0;i<8;i++)if(i%2){const left=(i/8*F.W*2-F.W+F.GH)*S;x.fillStyle='rgba(255,255,255,.035)';x.fillRect(left,0,F.W*2/8*S,h)}
     const R=surfaceSeed('soccer-goal'+sz);for(let i=0;i<160;i++){x.fillStyle=R()<.5?'rgba(37,53,24,.13)':'rgba(176,189,136,.09)';x.fillRect(R()*w,R()*h,2,2+R()*3)}
     const cy=sz<0?h:0,r=4*S,g=x.createRadialGradient(w/2,cy,0,w/2,cy,r);g.addColorStop(0,'rgba(120,110,60,.35)');g.addColorStop(1,'rgba(120,110,60,0)');x.fillStyle=g;x.fillRect(0,0,w,h)
   });
   const goalM=new THREE.MeshLambertMaterial({map:goalT});
   turfDetail(goalM,F.GH*2,F.GD,F.W-F.GH,sz<0?F.L*2:-F.GD);
   const fl=new THREE.Mesh(new THREE.PlaneGeometry(F.GH*2,F.GD),goalM);fl.rotation.x=-Math.PI/2;fl.position.set(0,.05,gz+sz*F.GD/2);fl.receiveShadow=true;field.add(fl);
   const ns=new THREE.Mesh(new THREE.PlaneGeometry(F.GH*2,F.GD),(()=>{const t=netTex.clone();t.needsUpdate=true;t.repeat.set(F.GH*6,F.GD*3);return new THREE.MeshBasicMaterial({map:t,color:0x000000,transparent:true,opacity:.22,depthWrite:false})})());ns.rotation.x=-Math.PI/2;ns.position.set(.12,.07,gz+sz*(F.GD/2+.1));field.add(ns)}
 // scoreboards above both end stands, facing the pitch
 const sbC=document.createElement('canvas');sbC.width=512;sbC.height=160;const sbT=new THREE.CanvasTexture(sbC);sbT.encoding=THREE.sRGBEncoding;
 sbDraw=(a,b)=>{const x=sbC.getContext('2d');x.fillStyle='#0c0a18';x.fillRect(0,0,512,160);x.fillStyle='#1c1836';x.fillRect(8,8,496,144);
   x.font='900 30px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#8fb0ff';x.fillText('СИНІ',110,50);x.fillStyle='#ff8a9c';x.fillText('ЧЕРВОНІ',402,50);
   x.font='900 72px sans-serif';x.fillStyle='#ffd23f';x.fillText(`${a} : ${b}`,256,96);x.font='700 20px sans-serif';x.fillStyle='rgba(255,255,255,.55)';x.fillText('HARD RUMBLE ARENA',256,140,470);
   x.fillStyle='#4d7cff';x.fillRect(40,78,140,10);x.fillStyle='#ff3b5c';x.fillRect(332,78,140,10);sbT.needsUpdate=true};sbDraw(0,0);
 const sbM=new THREE.MeshBasicMaterial({map:sbT,toneMapped:false}),sbF=std(0x23232c,{metalness:.5,roughness:.5});
 for(const sz of [-1,1]){const g=new THREE.Group();g.position.set(0,0,sz*(F.L+14.5));g.rotation.y=sz>0?Math.PI:0;field.add(g);g.userData.keep=true;
   for(const sx of [-1,1]){const p=new THREE.Mesh(box(.5,9,.5),sbF);p.position.set(sx*5,4.5,0);g.add(p)}
   const fr=new THREE.Mesh(box(11.4,3.8,.5),sbF);fr.position.set(0,9.6,-.1);g.add(fr);
   const scr=new THREE.Mesh(new THREE.PlaneGeometry(10.8,3.4),sbM);scr.position.set(0,9.6,.16);g.add(scr)}
}
floaters(field,10,0x6a7d8c,F.L+10);
// corner flags (flutter in deco animation)
for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*(F.W-F.C-.3),z=sz*(F.L-.5);
  const pole=new THREE.Mesh(cyl(.05,.05,1.8,6),new THREE.MeshLambertMaterial({color:0xffd23f}));pole.position.set(x,.9,z);field.add(pole);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(.7,.45),new THREE.MeshLambertMaterial({color:sz>0?0x4d7cff:0xff3b5c,side:THREE.DoubleSide}));fl.position.set(x+.35,1.55,z);fl.userData.keep=true;field.add(fl);deco.push(Object.assign(fl,{userData:{p:Math.random()*7,flag:fl,keep:true}}))}
const crowd=[];
{const conc=std(0x8d95a8,{roughness:.95}),concD=std(0x5d6476,{roughness:.95}),glassM=new THREE.MeshLambertMaterial({color:0xbfe6ff,transparent:true,opacity:.35});
 const seatTex=(base,alt)=>{const t=canvasTex(64,32,(x,w,h)=>{x.fillStyle='#4a5060';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=i%2?base:alt;x.fillRect(i*8+1,3,6,h-8);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(i*8+1,h-6,6,3)}});t.wrapS=THREE.RepeatWrapping;return t};
 const seatM=[0,1].map(i=>{const t=seatTex(i?'#e0344f':'#3566e0',i?'#b82640':'#2a52b8');return len=>{const c=t.clone();c.needsUpdate=true;c.repeat.set(len/1.1,1);return new THREE.MeshLambertMaterial({map:c})}});
 const body=new THREE.BoxGeometry(.42,.5,.34).translate(0,.25,0),head=new THREE.SphereGeometry(.15,8,6).translate(0,.66,0);
 const teamC=[[0x4d7cff,0x2f5bd8,0xffffff,0x8fb0ff],[0xff3b5c,0xd8324f,0xffffff,0xff8a9c]],mix=[0xffd23f,0x34d399,0x222233,0xff8a3d,0xb36bff],skin=[0xf1c9a5,0xd9a47c,0xa86b45,0x6e4428];
 const P=(geo,m,x,y,z,ry)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;o.receiveShadow=true;field.add(o);return o};
 // one stand: tiers stepping up away from the pitch, seats on every tier, glass rail at the front, back wall; crowd on instanced meshes
 const stand=(cx,cz,ry,len,tiers,team,n)=>{const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=ry;field.add(g);const sm=seatM[team](len);
   const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;g.add(o)};
   for(let t=0;t<tiers;t++){const h=.5+t*.55,z=t*1.5;add(box(len,h,1.5),t%2?conc:concD,0,h/2,z);
     const s=new THREE.Mesh(new THREE.PlaneGeometry(len,1.1),sm);s.rotation.x=-Math.PI/2;s.position.set(0,h+.01,z+.1);g.add(s)}
   add(box(len,.55,.06),glassM,0,.78,-.72);
   const bh=.5+tiers*.55+1.6;add(box(len+.4,bh,.4),concD,0,bh/2,tiers*1.5-.55);
   const ad=new THREE.Mesh(box(len,.5,.05),railM2[team]);ad.position.set(0,bh-.3,tiers*1.5-.78);g.add(ad);
   const cg2=new THREE.Group();g.add(cg2);cg2.userData.keep=true;
   const bi=new THREE.InstancedMesh(body,new THREE.MeshLambertMaterial(),n),hi=new THREE.InstancedMesh(head,new THREE.MeshLambertMaterial(),n),m=new THREE.Matrix4(),c=new THREE.Color();
   let k=0;const per=Math.ceil(n/tiers);for(let t=0;t<tiers&&k<n;t++)for(let i=0;i<per&&k<n;i++){if(Math.random()<.12)continue;const x=-len/2+.5+Math.random()*(len-1);
     m.makeTranslation(x,.5+t*.55,t*1.5+.25+Math.random()*.15);bi.setMatrixAt(k,m);hi.setMatrixAt(k,m);
     const tc=teamC[team];c.setHex(Math.random()<.8?tc[Math.random()*tc.length|0]:mix[Math.random()*mix.length|0]);bi.setColorAt(k,c);c.setHex(skin[Math.random()*skin.length|0]);hi.setColorAt(k,c);k++}
   bi.count=hi.count=k;cg2.add(bi,hi);crowd.push(cg2);return g};
 const railM2=[new THREE.MeshBasicMaterial({color:0x4d7cff}),new THREE.MeshBasicMaterial({color:0xff3b5c})];
 // apron around the pitch and concrete concourse beyond
 {const ap=new THREE.Mesh(new THREE.PlaneGeometry(F.W*2+60,F.L*2+60),new THREE.MeshLambertMaterial({color:0x2a6e35}));ap.rotation.x=-Math.PI/2;ap.position.y=-.3;ap.receiveShadow=true;field.add(ap);
  const out=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshLambertMaterial({color:0x3a3f52}));out.rotation.x=-Math.PI/2;out.position.y=-.7;field.add(out)}
 // side stands (blue +x, red -x) and end stands behind the goals
 stand(F.W+2.3,0,Math.PI/2,F.L*2-4,5,0,260);stand(-F.W-2.3,0,-Math.PI/2,F.L*2-4,5,1,260);
 stand(0,F.L+4.7,0,F.W*2+2,4,0,150);stand(0,-F.L-4.7,Math.PI,F.W*2+2,4,1,150);
 // stadium shell: concourse ground under the stands, corner blocks with exit tunnels, roof canopies over the back rows with a light strip
 {const pv=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#8a8e98';x.fillRect(0,0,w,h);x.strokeStyle='rgba(50,54,62,.45)';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,h);x.stroke();x.beginPath();x.moveTo(0,i*32);x.lineTo(w,i*32);x.stroke()}texNoise(x,w,h,6000,.08)});pv.wrapS=pv.wrapT=THREE.RepeatWrapping;pv.repeat.set(12,14);
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(96,110),new THREE.MeshLambertMaterial({map:pv}));gr.rotation.x=-Math.PI/2;gr.position.y=-.02;gr.receiveShadow=true;field.add(gr);
  const shell=std(0x6a7080,{roughness:.9}),shellD=std(0x4a505e,{roughness:.9}),trim=new THREE.MeshBasicMaterial({color:0xffd23f});
  for(const sx of [-1,1])for(const sz of [-1,1]){const cx=sx*(F.W+7),cz=sz*(F.L+8.5);P(box(9.5,5.6,9),shell,cx,2.8,cz);P(box(9.7,.4,9.2),shellD,cx,5.7,cz);
    const tn=P(box(3,2.6,.2),std(0x15151c),cx-sx*1.2,1.3,cz-sz*4.52);P(box(3.4,.18,.25),trim,cx-sx*1.2,2.7,cz-sz*4.55);
    for(let k=0;k<3;k++)P(box(.9,.12,.9),trim,cx+sx*(k-1)*2.2,5.95,cz)}
  for(const sx of [-1,1]){const x=sx*(F.W+2.3+5.2),ry=0;const rf=P(box(4.2,.25,F.L*2-4),new THREE.MeshLambertMaterial({color:0xd8e2ee,transparent:true,opacity:.5,depthWrite:false}),x,6.2,0);rf.rotation.z=sx*.12;
    P(box(.2,.2,F.L*2-4),trim,x-sx*2.1,5.95,0);for(let z=-F.L+4;z<=F.L-4;z+=8){P(box(.25,6.2,.25),shellD,x+sx*1.6,3.1,z)}}
 }
 // dugouts on the red side: bench under a clear canopy
 for(const s of [-1,1]){const z=s*5,x=-F.W-1.25;P(box(.5,.35,3.2),std(0x2a2a33),x,.18,z);P(box(.08,.9,3.4),std(0x2a2a33),x-.3,.45,z);
   const cv=P(box(.9,.06,3.4),glassM,x,1.05,z);cv.rotation.z=-.15}
 // floodlight towers at the four corners
 for(const sx of [-1,1])for(const sz of [-1,1]){const g=new THREE.Group();g.position.set(sx*(F.W+9),0,sz*(F.L+4));field.add(g);
   const pole=new THREE.Mesh(cyl(.2,.35,13,8),std(0x9aa3b5,{metalness:.6,roughness:.4}));pole.position.y=6.5;pole.castShadow=true;g.add(pole);
   const head=new THREE.Group();head.position.y=13.2;g.add(head);head.lookAt(-sx*30,-6,-sz*30);
   head.add(Object.assign(new THREE.Mesh(box(3.2,1.8,.25),std(0x30343e)),{}));
   for(let r=0;r<2;r++)for(let k=0;k<4;k++){const l=new THREE.Mesh(box(.6,.6,.1),new THREE.MeshBasicMaterial({color:0xfff6dd}));l.position.set((k-1.5)*.75,(r-.5)*.8,.15);head.add(l)}
   for(let k=0;k<3;k++){const gl=new THREE.Sprite(GLOW.lamp);gl.position.set((k-1)*1,0,.5);gl.scale.setScalar(3);head.add(gl)}}
}

// --- showroom
const show=new THREE.Group();scene.add(show);
// Service bay. Two static batches for the steelwork and light strips, with
// a separate floor so the contact shadows follow the turntable.
{
  const steel=[],lights=[];
  const piece=(g,c,x,y,z,rx=0,ry=0,rz=0,lit=false)=>(lit?lights:steel).push([g,new THREE.Color(c).convertSRGBToLinear(),M4(x,y,z,rx,ry,rz)]);
  const beam=(c,w,h,l,...args)=>piece(box(w,h,l),c,...args);
  const led=(c,w,h,l,x,y,z,rx=0,ry=0,rz=0)=>beam(c,w,h,l,x,y,z,rx,ry,rz,true);
  const navy=0x202d3f,coal=0x101822,steelBlue=0x405266,silver=0x90a6b8,orange=0xe78b28,ice=0x99ecff;
  const floorTex=canvasTex(1024,1024,(x,w,h)=>{
    const g=x.createRadialGradient(512,512,50,512,512,580);
    g.addColorStop(0,'#677383');g.addColorStop(.33,'#46566b');g.addColorStop(.58,'#283647');g.addColorStop(1,'#111a28');
    x.fillStyle=g;x.fillRect(0,0,w,h);
    for(let i=0;i<=w;i+=96){
      x.fillStyle='#0c152276';x.fillRect(i,0,1,h);x.fillRect(0,i,w,1);
    }
    for(const i of [269,755]){
      const grad=x.createLinearGradient(0,215,0,584);
      grad.addColorStop(0,'#83deff44');grad.addColorStop(1,'#437ba000');
      x.fillStyle=grad;x.fillRect(i-4,212,8,372);x.fillRect(i-20,212,2,372);
    }
    for(let i=0;i<18000;i++){
      x.fillStyle=i%2?'#ffffff0d':'#00000014';
      x.fillRect((i*967.28)%1024,(i*i*13.771)%1024,1+i%3,1);
    }
  });
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,14).rotateX(-Math.PI/2),std(0xffffff,{map:floorTex,roughness:.48,metalness:.21}));
  floor.position.y=-.062;floor.receiveShadow=true;show.add(floor);
  const pad=new THREE.Mesh(cyl(2.92,2.95,.056,96),std(0x465366,{metalness:.28,roughness:.48}));
  pad.position.y=-.032;pad.receiveShadow=true;show.add(pad);
  function stripe(r,w,c,a,len,lit=true){
    piece(new THREE.RingGeometry(r,r+w,Math.max(4,Math.ceil(len*20)),1,a,len),c,0,.001,0,-Math.PI/2,0,0,lit);
  }
  stripe(2.79,.092,coal,0,Math.PI*2,false);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    stripe(2.816,.034,j%4===2?0xffb837:ice,a+.03,.724);
    for(let k=0;k<5;k++)stripe(2.64,.086,0x8999a7,a+k*.023,.009,false);
  }
  beam(navy,24,10,.21,0,4.92,-4.55);
  beam(coal,4.96,4.29,.19,0,2.05,-4.32);
  for(let j=0;j<23;j++){
    const u=Math.round(36+29*Math.sin(Math.PI*j/24));
    beam((u<<16)+((u+17)<<8)+(u+36),4.58,.157,.073,0,.095+j*.175,-4.18,-.045);
  }
  for(const s of [-1,1]){
    const x=2.49*s;
    beam(steelBlue,.262,4.53,.39,x,2.15,-4.11);
    beam(coal,.164,4.44,.07,x,2.16,-3.891);
    led(ice,.036,3.8,.038,x,.0+2.139,-3.839);
    beam(coal,.37,.878,.36,x,.389,-3.812);
    for(let j=0;j<4;j++)beam(orange,.342,.085,.011,x,.08+j*.19,-3.62,0,0,s*.276);
    beam(steelBlue,2.94,4.55,.085,s*4.167,2.22,-4.365);
    beam(coal,2.78,1.63,.068,s*4.134,2.125,-4.273);
    for(let k=0;k<10;k++)beam(navy,.23,1.598,.051,s*(2.942+.265*k),2.122,-4.2);
    led(0xc8eeff,2.5,.049,.097,s*4.145,2.916,-4.071);
    for(let k=0;k<4;k++){
      const z=-3.51+2.39*k;
      if(s===1&&z<0)beam(navy,13,.29,.257,0,4.58,z);
      beam(steelBlue,.229,4.75,.28,s*5.45,2.29,z);
      if(z<0)beam(steelBlue,4,.098,.339,s*2.345,4.242,z);
      if(z<0)led(0xf2fbff,3.93,.034,.22,s*2.345,4.18,z);
      beam(coal,.18,4.53,2.33,s*5.584,2.19,z+1.15);
      led(ice,.045,2.3,.069,s*5.28,1.83,z);
    }
    beam(steelBlue,.05,.035,6.42,3.22*s,-.044,.43);
    beam(orange,.082,.038,6.42,3.32*s,-.044,.43);
    for(let j=0;j<12;j++)beam(steelBlue,.24,.029,.045,s*3.67,-.05,-2.61+.526*j,0,s*.56);
  }
  // Tool chest, wall tools, twin wheel rack and workshop columns.
  beam(coal,2.16,1.088,.76,-3.893,.54,-3.658);
  beam(silver,2.226,.074,.817,-3.893,1.12,-3.658);
  for(let j=0;j<6;j++){
    beam(0xb64920,2.07,.15,.056,-3.893,.12+j*.169,-3.26);
    beam(silver,1.81,.023,.079,-3.893,.158+j*.169,-3.217);
  }
  for(let j=0;j<7;j++){
    const x=-3.038-j*.169;
    beam(silver,.044,.533-j*.035,.045,x,2.169,-4.033);
    piece(new THREE.TorusGeometry(.046,.014,5,12),silver,x,2.44-j*.018,-4.033);
  }
  for(let j=0;j<3;j++){
    beam(j===1?orange:steelBlue,.128,.294,.136,-4.188-.161*j,1.308,-3.642);
    beam(coal,.067,.05,.081,-4.188-.161*j,1.47,-3.642);
  }
  for(const x of [2.91,4.986])beam(steelBlue,.083,2.389,.075,x,1.14,-3.224);
  const rubber=new THREE.TorusGeometry(.282,.11,9,24);
  for(let j=0;j<2;j++){
    beam(steelBlue,2.209,.094,.839,3.964,.108+1.039*j,-3.628);
    for(let k=0;k<6;k++)piece(rubber,0x13181e,3.136+k*.326,.543+j*1.039,-3.624,0,Math.PI/2);
    beam(orange,.401,.064,.02,3.182,.105+j*1.039,-3.184);
  }
  beam(navy,12,.213,3.8,0,4.951,-2.62);
  beam(coal,5.27,.41,.432,0,4.128,-4.08);
  led(ice,4.799,.046,.039,0,3.89,-3.851);
  const brand=canvasTex(1024,192,(x,w,h)=>{
    x.fillStyle='#111d2a';x.fillRect(0,0,w,h);x.transform(1,0,-.17,1,18,0);
    x.fillStyle='#ffb52e';for(let j=0;j<3;j++)x.fillRect(49+j*41,38,25,116);
    x.font='italic 900 126px sans-serif';x.textAlign='center';x.fillStyle='#ecf7ff';x.fillText('HARD RUMBLE',579,141,732);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.71,.508),new THREE.MeshBasicMaterial({map:brand}));
  sign.position.set(0,3.165,-4.06);show.add(sign);
  show.add(new THREE.Mesh(vcMerge(steel),vcMat('garageSteel',{roughness:.62,metalness:.19})));
  show.add(new THREE.Mesh(vcMerge(lights),new THREE.MeshBasicMaterial({vertexColors:true})));
  const rim=new THREE.DirectionalLight(0xb6e5ff,.61);
  rim.position.set(1,4,-6);show.add(rim);
}
const showSpin=new THREE.Group();show.add(showSpin);
// Home-only underground club. Geometry is merged by wall sector and no
// extra render pass is added: the damp floor has deterministic baked neon
// reflections plus a roughness mask. Hero model/accessories are untouched.
const homeCinema96=(()=>{
 const bay=show.children.filter(c=>c!==showSpin),rim=bay.find(c=>c.isDirectionalLight),rimColor=rim?.color.clone(),rimPower=rim?.intensity;
 let root=null,owned=[],dust=null,beams=[],halo=[],haze=[],oldBg=null,clock=0,prev=0;
 const own=o=>{owned.push(o);return o},C=c=>new THREE.Color(c).convertSRGBToLinear(),skyColor=new THREE.Color(0x080c10);
 const seeds=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const accents=[0xff7048,0x55d7fa,0xb879ff,0x57cfa7];
 const rgb=['255,112,72','85,215,250','184,121,255','87,207,167'];
 const hex=['#ff7048','#55d7fa','#b879ff','#57cfa7'];
 const shades=['#d55336','#298fad','#8254c9','#299b83'];
 function create(){
  root=new THREE.Group();root.name='home104:underground-club';show.add(root);oldBg=scene.background;scene.background=skyColor;
  for(const c of bay)c.visible=!!c.isLight;
  if(rim){rim.color.setHex(0x86dfff);rim.intensity=.93}
  const wallZ=-22,wallHeight=8.6,span=44;
  const fixedMat=own(std(0xffffff,{vertexColors:true,roughness:.72,metalness:.18,envMapIntensity:.22})),brightMat=own(new THREE.MeshBasicMaterial({vertexColors:true}));
  // Concrete: bull floated surface, soft aggregate and restrained hand-scored
  // scratches. Puddles are shot through with four different neon colours.
  // Puddle silhouette and reflected lights occupy the same plane as the
  // material, so there is no coplanar flicker or mirrored car duplicate.
  const puddles=[];
  const rr=seeds(104771);
  for(let i=0;i<61;i++){
   const k=i%4,a=k*Math.PI/2,xx=(rr()-.5)*36,zz=-6-rr()*15;
   puddles.push({x:xx*Math.cos(a)-zz*Math.sin(a),z:xx*Math.sin(a)+zz*Math.cos(a),r:1.05+rr()*2.9,s:.35+rr()*.52,a:rr()*Math.PI,p:rr()*Math.PI*2});
  }
  puddles.push({x:-2.2,z:1.3,r:2.55,s:.54,a:.5,p:.7},{x:2.25,z:-1.6,r:2.8,s:.39,a:2.3,p:2.1},{x:0,z:5.7,r:2.1,s:.4,a:1.2,p:4.7});
  const floorTex=own(canvasTex(1024,1024,(c,w,h)=>{
   const r=seeds(10417),S=w/48,X=x=>w*.5+x*S,Y=z=>h*.5+z*S;
   c.fillStyle='#24282b';c.fillRect(0,0,w,h);
   // Larger mottling, concrete slab joints (not tiled square flooring).
   for(let i=0;i<530;i++){
    let x=r()*w,y=r()*h,rad=12+r()*89,v=i%2?'222,229,230':'2,6,9',g=c.createRadialGradient(x,y,0,x,y,rad);
    g.addColorStop(0,'rgba('+v+','+(.018+r()*.06)+')');g.addColorStop(1,'rgba('+v+',0)');c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)
   }
   for(let i=0;i<50000;i++){c.fillStyle=i%2?'#f0efdc12':'#00000022';c.fillRect(r()*w,r()*h,.5+r()*2,.5+r()*2)}
   for(let k=-4;k<=4;k++){
    const a=Y(k*5.2+.65),b=X(k*5.2+.65);
    c.fillStyle='#12191c';c.fillRect(0,a,w,1.9);c.fillRect(b,0,1.9,h);c.fillStyle='#77808022';c.fillRect(0,a+2,w,1);c.fillRect(b+2,0,1,h);
   }
   for(let i=0;i<45;i++){let x=r()*w,y=r()*h;c.strokeStyle='#10181c55';c.lineWidth=.5+r()*.8;c.beginPath();c.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.5)*12;y+=r()*11;c.lineTo(x,y)}c.stroke()}
   function shape(p){c.beginPath();for(let i=0;i<=42;i++){let t=i/42*Math.PI*2,rad=1+.14*Math.sin(t*5+p.p)+.07*Math.sin(t*9-p.p);let x=Math.cos(t)*rad*p.r,y=Math.sin(t)*rad*p.r*p.s;let xx=X(p.x+(x*Math.cos(p.a)-y*Math.sin(p.a))),yy=Y(p.z+(x*Math.sin(p.a)+y*Math.cos(p.a)));i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath()}
   // Natural feather from a clipped radial gradient; avoid allocating a
   // large intermediate blur surface for each puddle on mobile.
   for(const p of puddles){
    c.save();shape(p);c.clip();c.translate(X(p.x),Y(p.z));c.rotate(p.a);c.scale(p.r*S,p.r*p.s*S);
    const g=c.createRadialGradient(0,0,0,0,0,1.15);g.addColorStop(0,'rgba(12,25,33,.24)');g.addColorStop(.64,'rgba(12,25,33,.22)');g.addColorStop(.88,'rgba(12,25,33,.065)');g.addColorStop(1,'rgba(12,25,33,0)');c.fillStyle=g;c.fillRect(-1.2,-1.2,2.4,2.4);c.restore();
   }
   function pool(x,z,rX,rZ,col,alpha){c.save();c.translate(X(x),Y(z));c.scale(rX*S,rZ*S);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+col+','+alpha+')');g.addColorStop(.4,'rgba('+col+','+alpha*.49+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()}
   // Each wall's light spill and stretched reflected strips. A textured
   // reflection path fades into the centre, with a much fainter mirror image
   // of the overhead rails, so the floor reads wet without a second scene.
   for(let k=0;k<4;k++){
    c.save();c.translate(w/2,h/2);c.rotate(-k*Math.PI/2);c.translate(-w/2,-h/2);
    pool(-7,-12,7.8,11,rgb[k],.38);pool(7,-12,7.4,11,rgb[(k+1)%4],.29);
    pool(0,-19.2,12.5,4.1,rgb[k],.33);
    for(const a of [-1,1]){
     const col=rgb[a<0?k:(k+1)%4],x=a*6.45;
     // secondary reflection highlights are irregular broken streaks.
     for(let i=0;i<54;i++){const xx=X(x+(r()-.5)*1.5),yy=Y(-20.0+r()*13.7),lw=(.04+r()*.12)*S,ln=(.08+r()*1.7)*S;
      let al=(.09+r()*.115)*(1-(yy-Y(-20.0))/(Y(-5.3)-Y(-20.0)));const g=c.createLinearGradient(0,yy,0,yy+ln);g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(.21,'rgba('+col+','+al+')');g.addColorStop(.64,'rgba('+col+','+al*.42+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(xx,yy,lw,ln)}
     // bright reflection cores and soft fall-off, at the same x as fixture.
     let y=Y(-19.9),y2=Y(-7.3),g=c.createLinearGradient(0,y,0,y2);g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(.18,'rgba('+col+',.52)');g.addColorStop(.58,'rgba('+col+',.17)');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(X(x)-1.5,y,3.8,y2-y)
    }
    // Real parking/traffic markings in worn off-white paint.
    c.strokeStyle='#d5dad54b';c.lineWidth=2.1;c.setLineDash([12,6]);c.beginPath();c.moveTo(X(-18),Y(-15));c.lineTo(X(18),Y(-15));c.stroke();c.setLineDash([]);
    for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(X(i*5.5-2),Y(-19.5));c.lineTo(X(i*5.5-2),Y(-14.9));c.stroke()}
    c.fillStyle='#dbd4a554';c.beginPath();c.moveTo(X(0),Y(-12.2));c.lineTo(X(-.53),Y(-11.1));c.lineTo(X(-.18),Y(-11.2));c.lineTo(X(-.18),Y(-10.2));c.lineTo(X(.18),Y(-10.2));c.lineTo(X(.18),Y(-11.2));c.lineTo(X(.53),Y(-11.1));c.closePath();c.fill();
    c.restore()
   }
   // Overhead white lightbars reflected in the damp foreground, not a
   // neon circle. Centre pad is clean and has a barely worn stencil.
   pool(0,0,5.8,5.8,'197,212,230',.10);
   for(const x of [-4.6,4.6]){
    pool(x,0,1.15,8.5,x<0?'92,197,245':'246,134,91',.30);
    for(let j=0;j<48;j++){let z=(r()-.5)*16,w=.03+r()*.16;c.fillStyle=x<0?'#99d6ff37':'#ffaf8240';c.fillRect(X(x)+(r()-.5)*3,Y(z),w*S,(.08+r()*.6)*S)}
   }
   c.strokeStyle='#d3d9d854';c.lineWidth=2;c.setLineDash([13,9]);c.beginPath();c.arc(X(0),Y(0),3.7*S,0,Math.PI*2);c.stroke();c.setLineDash([]);
   for(let j=0;j<4;j++){c.save();c.translate(X(0),Y(0));c.rotate(j*Math.PI/2);c.fillStyle='#d9c09050';for(let i=-1;i<=1;i++)c.fillRect(i*.22*S-1,Y(3.76)-Y(0),2,.35*S);c.restore()}
   for(let i=0;i<14;i++){const a=r()*6.28,rad=(3.9+r()*4.6)*S;c.strokeStyle=i%2?'#070a0d4c':'#080a0d36';c.lineWidth=1.6+r()*1.2;c.beginPath();c.ellipse(w/2+(r()-.5)*68,h/2+(r()-.5)*81,rad,rad*(.62+r()*.32),a,0,.7+r()*1.8);c.stroke()}
  }));floorTex.anisotropy=4;
  const floorRough=own(canvasTex(512,512,(c,w,h)=>{
   const S=w/48,X=x=>w*.5+x*S,Y=z=>h*.5+z*S;
   c.fillStyle='#d5d5d5';c.fillRect(0,0,w,h);for(const p of puddles){
    c.save();c.beginPath();for(let i=0;i<=42;i++){let t=i/42*Math.PI*2,rad=1+.14*Math.sin(t*5+p.p)+.07*Math.sin(t*9-p.p);let x=Math.cos(t)*rad*p.r,y=Math.sin(t)*rad*p.r*p.s;let xx=X(p.x+(x*Math.cos(p.a)-y*Math.sin(p.a))),yy=Y(p.z+(x*Math.sin(p.a)+y*Math.cos(p.a)));i?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath();c.clip();c.translate(X(p.x),Y(p.z));c.rotate(p.a);c.scale(p.r*S,p.r*p.s*S);
    const g=c.createRadialGradient(0,0,0,0,0,1.15);g.addColorStop(0,'rgba(170,170,170,1)');g.addColorStop(.64,'rgba(170,170,170,1)');g.addColorStop(.88,'rgba(170,170,170,.15)');g.addColorStop(1,'rgba(170,170,170,0)');c.fillStyle=g;c.fillRect(-1.2,-1.2,2.4,2.4);c.restore();
   }
  }));floorRough.encoding=THREE.LinearEncoding;floorRough.anisotropy=2;
  const floorMat=own(std(0x727d83,{map:floorTex,roughnessMap:floorRough,roughness:.92,metalness:.035,envMapIntensity:.040}));
  const floor=new THREE.Mesh(own(new THREE.PlaneGeometry(48,48).rotateX(-Math.PI/2)),floorMat);floor.name='home104:wet-concrete';floor.position.y=-.045;floor.receiveShadow=false;root.add(floor);
  // One sealed ceiling above the camera. No shadows or lights are attached
  // to the roof, and invisible side walls are culled by Three.
  const roof=new THREE.Mesh(own(new THREE.PlaneGeometry(span,span).rotateX(Math.PI/2)),own(std(0x242b2f,{roughness:.95,metalness:.01,envMapIntensity:.04})));roof.position.y=wallHeight;root.add(roof);
  const ceiling=[],ceilingLit=[],P=(a,g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>a.push([g,C(c),M4(x,y,z,rx,ry,rz)]),B=(a,c,w,h,d,x,y,z,rx=0,ry=0,rz=0)=>P(a,box(w,h,d),c,x,y,z,rx,ry,rz);
  const gray=0x586371,coal=0x212a32,steel=0x75828a,black=0x152027,white=0xe5f2ee;
  for(let x=-18;x<=18;x+=6){B(ceiling,0x343b3e,.58,.68,span,x,wallHeight-.38,0);B(ceiling,0x657277,.35,.052,span,x,wallHeight-.755,0)}
  for(let z=-18;z<=18;z+=6){B(ceiling,0x394147,span,.40,.48,0,wallHeight-.96,z)}
  // Two parallel light rails visually frame the hero. All beams are static,
  // with a white strip set in a real housing and not floating in empty air.
  for(const s of [-1,1]){
   const x=s*4.6,accent=s<0?accents[1]:accents[0];
   for(let z=-18;z<=18;z+=6){
    B(ceiling,coal,.37,.15,4.8,x,wallHeight-1.10,z);
    B(ceilingLit,accent,.085,.043,4.60,x+s*.11,wallHeight-1.20,z);
    B(ceilingLit,white,.14,.043,4.60,x-s*.045,wallHeight-1.20,z);
   }
  }
  root.add(new THREE.Mesh(own(vcMerge(ceiling)),fixedMat),new THREE.Mesh(own(vcMerge(ceilingLit)),brightMat));
  // Shallow industrial concrete wall texture: panel seams, subtle
  // aggregate, old drill holes, water stains and faded horizontal stripe.
  const wallTexture=own(canvasTex(1024,256,(c,w,h)=>{
   const r=seeds(12331);let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#262d32');g.addColorStop(.2,'#444b4c');g.addColorStop(.73,'#383d40');g.addColorStop(1,'#1b2428');c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let i=0;i<12000;i++){c.fillStyle=i%2?'#b8bdbd0c':'#04090d1d';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}
   for(let i=0;i<100;i++){const x=r()*w,y=r()*h*.9,wd=.3+r()*1.3,ln=7+r()*37;c.fillStyle='#0e151921';c.fillRect(x,y,wd,ln)}
   c.fillStyle='#14191e';c.fillRect(0,193,w,3);c.fillStyle='#959a9926';c.fillRect(0,196,w,2);
   for(let x=0;x<w;x+=128){c.fillStyle='#252a2e';c.fillRect(x,0,1.5,h);c.fillStyle='#777b7b28';c.fillRect(x+2,0,1,h);for(let y of [15,123,238]){c.fillStyle='#192025';c.beginPath();c.arc(x+14,y,1.8,0,Math.PI*2);c.arc(x+114,y,1.8,0,Math.PI*2);c.fill()}}
   c.fillStyle='#f0eee21d';c.fillRect(0,171,w,4);c.fillStyle='#ffae6026';c.fillRect(0,176,w,3)
  }));wallTexture.anisotropy=4;
  const wallMat=own(std(0xb7bdc1,{map:wallTexture,roughness:.96,envMapIntensity:.04}));
  const glowPart=own(canvasTex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.82)');g.addColorStop(.14,'rgba(255,255,255,.31)');g.addColorStop(.4,'rgba(255,255,255,.085)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}));
  // Beam sprite has a narrow source and dissolving broad footprint. Both
  // the smoke and lamp overlays are alpha textures (no depth fog pass).
  const beamTex=own(canvasTex(96,256,(c,w,h)=>{
   const im=c.createImageData(w,h),p=im.data;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){let t=y/(h-1),wid=.035+.465*t,u=Math.abs(x/(w-1)-.5)/wid,edge=Math.max(0,1-u),a=Math.pow(edge,1.45)*(1-t)*Math.min(1,t*12),o=(y*w+x)*4;p[o]=p[o+1]=p[o+2]=255;p[o+3]=Math.min(255,Math.round(a*184))}
   c.putImageData(im,0,0)
  }));
  const hazeTex=own(canvasTex(256,128,(c,w,h)=>{const r=seeds(5031);for(let i=0;i<22;i++){const x=28+r()*200,y=28+r()*74,rad=16+r()*35,g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba(232,240,244,.10)');g.addColorStop(1,'rgba(232,240,244,0)');c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)}}));
  // Four distinct branded walls; a true closed room, not backdrop planes
  // pretending to move. All have separate cullable merged geometry.
  const names=[['HARD RUMBLE','UNDERGROUND','LEVEL B2   /   AFTER HOURS'],['PIT SERVICE','WORKSHOP','BAY 02   /   TOOLS & PARTS'],['MIDNIGHT CLUB','NIGHT SHIFT','BAY 03   /   MEMBERS ONLY'],['HARD RUMBLE','EXIT / GARAGE','BAY 04   /   DRIVE SAFE']];
  function signTexture(k){return own(canvasTex(768,256,(c,w,h)=>{
   c.scale(w/1024,h/320);w=1024;h=320;
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#121a20');g.addColorStop(1,'#070d12');c.fillStyle=g;c.fillRect(0,0,w,h);
   c.strokeStyle=shades[k];c.lineWidth=3;c.strokeRect(8,8,w-16,h-16);c.strokeStyle='#76939d30';c.strokeRect(14,14,w-28,h-28);
   c.save();c.translate(49,57);c.transform(1,0,-.20,1,16,0);c.fillStyle=hex[k];for(let j=0;j<3;j++)c.fillRect(j*45,0,25,114);c.restore();
   c.shadowColor=hex[k];c.shadowBlur=14;c.fillStyle='#eff4f5';c.font='italic 900 '+(names[k][0].length>11?74:88)+'px sans-serif';c.fillText(names[k][0],194,135,790);
   c.shadowBlur=9;c.fillStyle=hex[k];c.font='bold 44px sans-serif';c.fillText(names[k][1],199,197,780);
   c.shadowBlur=0;c.fillStyle='#a5bbc4';c.font='bold 24px sans-serif';c.fillText(names[k][2],199,246);
   c.fillStyle=hex[k];c.fillRect(25,285,w-50,3)
  }))}
  const dirSign=own(canvasTex(384,112,(c,w,h)=>{c.fillStyle='#172127';c.fillRect(0,0,w,h);c.strokeStyle='#728b91';c.lineWidth=2;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#e7e5df';c.font='bold 36px sans-serif';c.fillText('B2  PARKING',18,52);c.fillStyle='#ffab6b';c.font='bold 25px sans-serif';c.fillText('↔  KEEP CLEAR',18,87)}));
  const caution=own(canvasTex(256,64,(c,w,h)=>{c.fillStyle='#322e24';c.fillRect(0,0,w,h);c.fillStyle='#edb05b';for(let i=-1;i<12;i++){c.save();c.translate(i*26+9,0);c.transform(1,0,-.6,1,0,0);c.fillRect(0,0,13,h);c.restore()}}));
  // Shared small sign atlas: four labels per sector become one draw.
  // Leave padded borders between entries for mip filtering.
  const labelAtlas=own(canvasTex(512,256,(c,w,h)=>{
   c.fillStyle='#172127';c.fillRect(0,0,w,h);c.drawImage(dirSign.image,8,8,384,112);c.drawImage(caution.image,8,136,256,64)
  }));labelAtlas.anisotropy=4;
  const labelMat=own(new THREE.MeshBasicMaterial({map:labelAtlas}));
  function labelPart(w,h,rect,x,y,z){const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(rect[0]+u.getX(i)*rect[2])/512,(256-rect[1]-rect[3]+u.getY(i)*rect[3])/256);return [g,M4(x,y,z)]}
  const louvres=own(canvasTex(256,256,(c,w,h)=>{c.fillStyle='#29353c';c.fillRect(0,0,w,h);for(let i=0;i<h;i+=11){c.fillStyle='#11191e';c.fillRect(0,i,w,4);c.fillStyle='#83939859';c.fillRect(0,i+4,w,1)}}));
  const louvreMat=own(std(0x909da2,{map:louvres,roughness:.73,metalness:.22}));
  function makeSector(k){
   const section=new THREE.Group();section.name='home104:club-wall:'+k;section.rotation.y=k*Math.PI/2;root.add(section);
   const solid=[],bright=[],r=seeds(10491+k*131),accent=accents[k],accent2=accents[(k+1)%4];
   const wall=new THREE.Mesh(own(new THREE.PlaneGeometry(span,wallHeight)),wallMat);wall.position.set(0,wallHeight/2,wallZ);section.add(wall);
   // Continuous base curb, four concrete supports with pad/warning bands.
   B(solid,0x2a3235,span,.38,.43,0,.20,wallZ+.22);
   B(solid,0x576364,span,.065,.51,0,.40,wallZ+.22);
   for(let x of [-20,-13,-6.45,6.45,13,20]){
    B(solid,0x555f60,.68,wallHeight,.70,x,wallHeight/2,wallZ+.53);
    B(solid,0x3c4748,.88,.15,.93,x,wallHeight-.24,wallZ+.52);
    B(solid,coal,.86,.54,.91,x,.27,wallZ+.55);
    B(solid,0x7f694c,.76,.14,.84,x,.73,wallZ+.54);
    B(solid,0x1e272d,.79,.18,.89,x,1.00,wallZ+.54);
   }
   // Entry roller shutter beneath the illuminated sign, steel frame with
   // real ribs, recessed black border and illuminated vertical uprights.
   // End walls have actual shutters; the workshop and clubhouse have
   // distinct centres visible even through the narrow portrait camera.
   if(k===0||k===3){
    const shutter=new THREE.Mesh(own(new THREE.PlaneGeometry(8.7,4.25)),louvreMat);shutter.position.set(0,2.50,wallZ+.22);section.add(shutter);
    B(solid,steel,.23,4.65,.43,-4.49,2.5,wallZ+.38);B(solid,steel,.23,4.65,.43,4.49,2.5,wallZ+.38);
    B(solid,coal,9.3,.52,.65,0,4.76,wallZ+.49);B(solid,gray,9.05,.11,.73,0,4.50,wallZ+.50);
    B(solid,black,8.8,.19,.33,0,.35,wallZ+.39);
    for(const a of [-1,1])B(bright,a<0?accent:accent2,.055,3.91,.067,a*4.44,2.46,wallZ+.65);
    if(k===3){for(let j=-1;j<=1;j++){B(bright,0xcca466,.07,1.3,.035,j*1.35-.31,2.45,wallZ+.30,0,0,-.55);B(bright,0xcca466,.07,1.3,.035,j*1.35+.31,2.45,wallZ+.30,0,0,.55)}}
   }else if(k===1){
    // Visible in portrait: centre service workbench, drawers, pegboard,
    // a battery/tool rack and a compact pile of racing tyres.
    B(solid,black,8.9,4.24,.15,0,2.5,wallZ+.19);
    B(solid,0x30444e,7.44,1.07,1.05,0,.69,wallZ+.92);
    B(solid,steel,7.66,.114,1.14,0,1.28,wallZ+.92);
    for(let i=0;i<5;i++){for(let j=0;j<4;j++){const x=(i-2)*1.44;B(solid,(i===1||i===3)?0x9a4f35:0x435865,1.36,.205,.08,x,.32+j*.227,wallZ+1.49);B(solid,steel,.78,.042,.08,x,.35+j*.227,wallZ+1.56)}}
    B(solid,0x4b606a,7.42,2.38,.14,0,2.55,wallZ+.35);
    for(let i=0;i<14;i++){const x=-3.27+i*.50;B(solid,black,.20,.63+(i%4)*.11,.07,x,2.38,wallZ+.46);B(solid,steel,.07,.63+(i%4)*.11,.12,x,2.38,wallZ+.52);if(i%3===0)P(solid,cg('home104:wring',()=>new THREE.TorusGeometry(.117,.025,5,12)),steel,x,2.87,wallZ+.57);}
    B(solid,gray,7.62,.12,.58,0,3.94,wallZ+.66);B(bright,accents[1],7.28,.052,.075,0,3.86,wallZ+1.0);
    for(const a of [-1,1]){B(solid,0x31424c,.15,2.66,.20,a*3.84,2.55,wallZ+.65);for(let i=0;i<3;i++){B(solid,[0x9b4838,0x426576,0x586752][i],.44,.27,.39,a*(.48+i*.63),1.48,wallZ+1.03)}}
   }else{
    // Midnight club: tinted-glass door and lounge benches, silhouetted
    // window mullions against a dim backlit panel. No background car.
    B(solid,0x18202d,8.7,4.26,.19,0,2.5,wallZ+.18);
    B(solid,0x363744,4.0,3.98,.22,0,2.45,wallZ+.31);
    B(solid,0x273440,1.75,3.63,.18,-.93,2.42,wallZ+.47);B(solid,0x313140,1.75,3.63,.18,.93,2.42,wallZ+.47);
    B(solid,steel,.075,3.69,.13,0,2.42,wallZ+.64);
    for(let a of [-1,1]){B(solid,steel,.09,3.93,.19,a*2.00,2.45,wallZ+.53);B(solid,steel,.075,.53,.14,a*.27,2.2,wallZ+.66);
     B(bright,accents[2],.085,3.80,.075,a*2.15,2.49,wallZ+.65);
     B(solid,0x20323b,2.23,.56,.95,a*3.39,.48,wallZ+1.15);B(solid,0x42546d,2.24,.22,.85,a*3.39,.87,wallZ+1.15);B(solid,0x4e3d5b,2.24,.82,.16,a*3.39,1.32,wallZ+.78);
     B(solid,0x42505c,1.63,2.02,.08,a*3.35,2.91,wallZ+.34);for(let j=0;j<5;j++)B(bright,j%2?accents[2]:accents[1],.035,1.65,.04,a*3.35+(j-2)*.24,2.91,wallZ+.41);
    }
    B(bright,accents[2],4.40,.085,.075,0,4.42,wallZ+.65);B(solid,coal,4.4,.15,.25,0,.47,wallZ+.64);
   }
   for(const s of [-1,1]){
    B(solid,coal,.33,4.51,.22,s*6.45,3.11,wallZ+.94);
    B(bright,s<0?accent:accent2,.11,4.08,.071,s*6.45,3.11,wallZ+1.09);
    B(bright,s<0?accent:accent2,.065,.055,2.7,s*6.45,5.21,wallZ+1.23);
    B(solid,gray,.63,.24,.63,s*6.45,5.24,wallZ+1.1);
    // Industrial overhead duct & brackets.
    P(solid,cyl(.31,.31,12.7,10),0x52636c,s*6.35,7.47,wallZ+.82,0,0,Math.PI/2);
    for(let j=1;j<=6;j++){const x=s*(.9+j*1.73);B(solid,steel,.055,.69,.36,x,7.46,wallZ+.79);B(solid,coal,.12,.43,.65,x,7.91,wallZ+.66)}
    B(solid,black,2.0,.62,.56,s*10.4,6.56,wallZ+.72);
    for(let i=-5;i<=5;i++)B(solid,gray,.11,.46,.066,s*10.4+i*.16,6.56,wallZ+1.005);
    // Conduits and junction boxes; cable strips are actually attached to wall.
    P(solid,cyl(.042,.042,10,6),0x63737a,s*11.1,5.71,wallZ+.18,0,0,Math.PI/2);
    P(solid,cyl(.043,.043,2.85,6),0x63737a,s*8.15,4.30,wallZ+.18);
    B(solid,0x525a5c,.48,.56,.25,s*8.15,2.81,wallZ+.17);
    B(solid,0x282e33,.30,.05,.27,s*8.15,2.97,wallZ+.24);
    B(bright,0xd78e50,.065,.065,.04,s*8.15,2.83,wallZ+.33);
    // Accents stop at the pillar with a lit wall wash and low base strip.
    B(solid,black,9.3,.16,.28,s*13.8,1.38,wallZ+.28);
    B(bright,s<0?accent2:accent,9.0,.056,.055,s*13.8,1.42,wallZ+.45);
    B(solid,0x41494b,9.6,.38,.43,s*13.75,.65,wallZ+.70);
   }
   // Bright main sign at eye level, bolted into a real frame.
   B(solid,0x253139,9.5,2.77,.35,0,6.02,wallZ+.41);B(solid,0x51616a,9.9,.13,.43,0,7.45,wallZ+.42);
   B(bright,accent,9.45,.048,.045,0,4.62,wallZ+.65);
   const sign=new THREE.Mesh(own(new THREE.PlaneGeometry(9.25,2.67)),own(new THREE.MeshBasicMaterial({map:signTexture(k)})));sign.position.set(0,6.05,wallZ+.61);section.add(sign);
   const labels=[];
   for(const s of [-1,1]){
    labels.push(labelPart(2.42,.71,[8,8,384,112],s*10.25,3.76,wallZ+.26));
    labels.push(labelPart(.72,.20,[8,136,256,64],s*6.45,.74,wallZ+1.0));
   }
   section.add(new THREE.Mesh(own(mergeG(labels)),labelMat));for(const p of labels)p[0].dispose();
   const tyre=cg('home104:tyre',()=>new THREE.TorusGeometry(.36,.14,8,18));
   // Side 1 is a service wall: tool cabinet and stacked wheel rack.
   if(k===1||k===3){
    for(const s of [-1,1]){
     let x=s*11.35;
     B(solid,0x33434a,2.6,1.14,.86,x,.62,wallZ+1.85);
     B(solid,steel,2.72,.09,.96,x,1.25,wallZ+1.85);
     for(let j=0;j<5;j++){B(solid,k===1?0x864238:0x295a6a,2.46,.17,.082,x,.31+j*.195,wallZ+2.32);B(solid,steel,1.52,.029,.10,x,.335+j*.195,wallZ+2.38)}
     B(solid,0x1a2328,3.3,1.76,.11,x,2.28,wallZ+.52);
     for(let i=0;i<7;i++){const xx=x-1.14+i*.36;B(solid,steel,.059,.48+(i%3)*.10,.055,xx,2.32,wallZ+.61);P(solid,cg('home104:ring',()=>new THREE.TorusGeometry(.078,.021,5,12)),steel,xx,2.59+(i%3)*.04,wallZ+.68)}
    }
    for(let x of [-17.2,17.2]){
     for(let j=0;j<2;j++){B(solid,0x5c6e76,3.15,.095,.95,x,.20+j*1.04,wallZ+1.36);for(let i=0;i<6;i++)P(solid,tyre,0x151b20,x-1.24+i*.49,.67+j*1.05,wallZ+1.36,0,Math.PI/2)}
     for(let i of [-1,1])B(solid,0x414e56,.10,2.32,.10,x+i*1.64,1.21,wallZ+1.33);
    }
   }else{
    // Social/lounge side: wall-mounted vending cabinet, perforated lockers,
    // small industrial lounge counter. Nothing can be mistaken for a car.
    for(const s of [-1,1]){
     const x=s*11.5;B(solid,0x25333b,2.52,2.42,.74,x,1.28,wallZ+1.24);B(solid,0x53646d,2.52,.12,.85,x,2.55,wallZ+1.24);
     for(let i=0;i<3;i++){B(solid,0x354752,.76,2.12,.065,x+(i-1)*.81,1.27,wallZ+1.64);for(let j=0;j<4;j++)B(solid,0x142229,.40,.041,.045,x+(i-1)*.81,2.03+j*.10,wallZ+1.70);B(solid,steel,.077,.23,.095,x+(i-1)*.81+.22,1.25,wallZ+1.70)}
     B(solid,0x424f56,2.68,.17,1.11,x,0.12,wallZ+1.35);
     const xx=s*17.35;B(solid,black,1.5,2.20,.83,xx,1.14,wallZ+1.33);
     B(bright,s<0?accent:accent2,1.15,.26,.08,xx,2.06,wallZ+1.78);B(solid,0x435762,1.08,1.12,.05,xx,1.26,wallZ+1.78);
     for(let i=0;i<3;i++)for(let j=0;j<4;j++)B(solid,[0x6a483d,0x395b66,0x4c755e][(i+j)%3],.20,.22,.07,xx-.34+i*.34,.86+j*.24,wallZ+1.82);
    }
   }
   // Safety posts, cable trays, a red extinguisher, two stack tyres and
   // service cones toward the room edges. Leave central orbit radius empty.
   for(const s of [-1,1]){
    const x=s*(8.8+k*.24);P(solid,cyl(.056,.095,.6,12),0xba5633,x,.35,wallZ+4.0);P(solid,cyl(.085,.102,.11,12),0xd8c6b0,x,.37,wallZ+4.0);B(solid,0x332c27,.36,.065,.34,x,.039,wallZ+4.0);
    P(solid,cyl(.11,.11,.77,10),0xb74732,x+s*.98,.48,wallZ+3.65);P(solid,cyl(.111,.111,.17,10),0xd0b783,x+s*.98,.67,wallZ+3.65);
    for(let j=0;j<3;j++)P(solid,tyre,0x141b21,s*15.0,.21+j*.28,wallZ+4.45,Math.PI/2);
    P(solid,cyl(.11,.12,.74,10),0xc43b2c,s*13.6,.49,wallZ+1.10);B(solid,0x13181b,.16,.16,.16,s*13.6,.93,wallZ+1.10);B(solid,0xcacbc1,.17,.11,.02,s*13.6,.53,wallZ+1.24);
   }
   // Drain grate and floor-access utility panels, all above the concrete
   // enough to avoid z-fighting but flush with the ground.
   for(let x of [-14,14]){
    B(solid,0x273337,1.8,.027,.51,x,-.018,wallZ+4.7);for(let i=0;i<11;i++)B(solid,0x617078,.105,.038,.45,x+(i-5)*.155,-.008,wallZ+4.7);
   }
   // Corner pillar joins across the adjacent walls, closing diagonal view.
   B(solid,0x445151,.91,wallHeight,.91,wallZ+.63,wallHeight/2,wallZ+.63);
   B(solid,0x1c272f,1.15,.63,1.15,wallZ+.63,.31,wallZ+.63);
   section.add(new THREE.Mesh(own(vcMerge(solid)),fixedMat),new THREE.Mesh(own(vcMerge(bright)),brightMat));
   // Halo/spotlight from actual fixture; transparent soft-edged beam plane,
   // one visible per wall in low quality and completely static there.
   for(const [x,col] of [[-6.45,accent],[6.45,accent2]]){
    const q=new THREE.Sprite(own(new THREE.SpriteMaterial({map:glowPart,color:col,opacity:.50,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));q.position.set(x,3.11,wallZ+1.20);q.scale.set(1.65,5.15,1);section.add(q);halo.push(q);
    const b=new THREE.Mesh(own(new THREE.PlaneGeometry(4.0,5.65).translate(0,-2.825,0)),own(new THREE.MeshBasicMaterial({map:beamTex,color:col,opacity:.23,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})));b.position.set(x,5.25,wallZ+1.43);b.rotation.z=x<0?.29:-.29;b.userData.base=b.rotation.z;b.userData.low=x<0;section.add(b);beams.push(b);
   }
   const fog=new THREE.Sprite(own(new THREE.SpriteMaterial({map:hazeTex,color:accent,opacity:.24,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));fog.position.set(0,.82,wallZ+4.1);fog.scale.set(13,2.5,1);section.add(fog);haze.push(fog);
  }
  for(let k=0;k<4;k++)makeSector(k);
  const geo=own(new THREE.BufferGeometry()),arr=new Float32Array(20*3);
  geo.setAttribute('position',new THREE.BufferAttribute(arr,3).setUsage(THREE.DynamicDrawUsage));
  dust=new THREE.Points(geo,own(new THREE.PointsMaterial({color:0xc2d7de,map:glowPart,size:.075,transparent:true,opacity:.33,depthWrite:false,blending:THREE.AdditiveBlending})));dust.frustumCulled=false;root.add(dust);
  clock=0;prev=0;
 }
 function leave(){
  if(!root)return;
  show.remove(root);for(const r of owned)try{r.dispose()}catch(e){}
  scene.background=oldBg;oldBg=null;root=null;owned=[];dust=null;beams=[];halo=[];haze=[];
  for(const c of bay)c.visible=true;if(rim){rim.color.copy(rimColor);rim.intensity=rimPower}
 }
 function tick(dt,now){
  if(screen!=='home'||G||!show.visible){leave();return false}
  if(!root)create();
  // Broad neutral hero key, icy rim and soft warm reflected fill. Keep
  // actual car paint legible and avoid a purple wash over selected colours.
  hemi.color.setHex(0xd0e0ee);hemi.groundColor.setHex(0x3a424c);hemi.intensity=.39;sun.color.setHex(0xffe6d2);sun.intensity=.91;sunS.color.setHex(0x9fbade);sunS.intensity=.55;
  const calm=save.gfx===0||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(!calm)clock=(clock+dt*.25)%1000;
  if(dust)dust.visible=!calm&&save.fx!==0;for(const q of haze)q.visible=!calm&&save.fx!==0;
  if(calm)for(let i=0;i<beams.length;i++){beams[i].visible=!!beams[i].userData.low;beams[i].rotation.z=beams[i].userData.base}
  if(prev&&now>=prev&&now-prev<(calm?250:save.cap===1?100:75))return true;prev=now;
  for(let i=0;i<beams.length;i++){const q=beams[i];q.visible=!calm||!!q.userData.low;q.rotation.z=q.userData.base+(calm?0:Math.sin(clock*.39+i*1.7))*.035}
  for(let i=0;i<haze.length;i++){const q=haze[i];q.position.x=Math.sin(clock*.45+i)*1.1;q.material.opacity=.19+Math.sin(clock*.6+i)*.04}
  if(dust&&dust.visible){const a=dust.geometry.attributes.position.array;for(let i=0;i<20;i++){const ph=i*2.39996;const r=6.1+(i%5)*.83;a.set([Math.sin(ph+clock*.12)*r,.48+((i*37)%23)*.119+.16*Math.sin(clock*.61+ph),Math.cos(ph+clock*.12)*r],i*3)}dust.geometry.attributes.position.needsUpdate=true}
  return true
 }
 return {tick,leave,get active(){return !!root},get clock(){return clock},get stats(){return {active:!!root,cars:0,models:[],smoke:haze.filter(q=>q.visible).length,chaos:0,club:!!root,sectors:root?4:0,dust:!!dust?.visible,beams:beams.length,visibleBeams:beams.filter(q=>q.visible).length,wetFloor:!!root,renderPasses:0}}};
})();

let showCar=null,showId=null,showCol=null;
let showCos=null,tunePrev={};
let cosPrev={};const showCosOf=()=>Object.assign({},save.cos,cosPrev);
function setShowCar(id,col){
  const hasBody=CAR[id].builtIn||!!GLB[id];
  const pending=carQueue.findIndex(e=>e.id===id);
  if(pending>0)carQueue.unshift(carQueue.splice(pending,1)[0]);
  const status=$('carPreviewStatus');
  if(hasBody)status.classList.add('hide');
  else{
    const failed=carModelUnavailable.has(id);
    const label=failed?'Модель не завантажилась · Повторити':'Завантаження 3D-моделі…';
    status.disabled=!failed;status.style.pointerEvents=failed?'auto':'none';
    if(status.textContent!==label)status.textContent=label;
    status.classList.remove('hide');
  }
  ensureCos();const sc=showCosOf(),tn=Object.assign({},save.owned.includes(id)?tuneFor(id):{},tunePrev,kitDraft&&id===kitDraft.id?kitConfig(kitDraft.compare?['','','']:kitDraft.parts):{}),ck=JSON.stringify([sc.top,sc.glow,sc.wheel,sc.head,tn]);if(showCar&&showId===id&&showCol===col&&showCos===ck)return;resetInspection();if(showCar){const before=gpuResources([showCar.root]);showSpin.remove(showCar.root);gpuRelease(before)}
  if(showId!==id){
    if(screen==='garage')resetOrbit();
    showSpin.rotation.y=.927;
    spinV=0;
    spinT=performance.now();
  }
  showId=id;showCol=col;showCos=ck;pumpCarDecode();pumpCars();
  // Do not display a different, procedural body while the real showroom model loads.
  showCar=null;
  if(hasBody){showCar=applyTune(buildCar(id,col),tn);dressCar(showCar,sc);showSpin.add(showCar.root)}
  $('gInspect').disabled=!showCar?.plan;
}

const FOG={derby:0xe9707a,soccer:0x8cc4f0,bomb:0x5a2430};
// per-location light mood: sky colour, ground bounce, sky strength, sun colour, sun strength
const LIGHTS={moon:[0x9aa4c0,0x262630,.32,0xffffff,1.4],crater:[0xffc8a0,0xff5a20,.7,0xffd6b0,1.05],beach:[0xc3ddf2,0xa1866b,.58,0xffedcf,.84],city:[0xb0c3f4,0x58526a,.68,0xffdcb9,1.1],
  bridge:[0xc2d5e6,0x947758,.83,0xffc28e,1.88],pinball:[0xd8ebff,0x271933,.72,0xffefd6,1.1],toys:[0xe6edf8,0x8e7b65,.56,0xffeed9,1.10],parking:[0xc8d8ff,0x2a2c36,.6,0xeef4ff,.8],office:[0xdde6ff,0x2a2a3a,.62,0xfff0e0,.85],lab:[0xdce9fa,0x303c49,.68,0xffe6bc,.88],kitchen:[0xfff2e0,0x7a5a44,.45,0xfff0dc,.85],garage:[0xe8f0ff,0x4a4a52,.55,0xfff4e4,.9],market:[0xf4f8ff,0x5a5850,.62,0xfff8ec,.85],build:[0xd8e8ff,0x6a5a48,.55,0xffeed8,1.1],farm:[0xc6dbef,0x967447,.91,0xffd0a0,2.02],mill:[0xc7dbee,0x837455,.94,0xffd0a0,2.02],vine:[0xc6d8ed,0x94744d,.91,0xffcc98,2.06]};
// split toning per location: [shadow tint, highlight tint]
const GRADE={menu:[[.01,-.01,.04],[.03,.01,-.01]],moon:[[-.01,0,.04],[.02,.02,.01]],crater:[[.03,-.015,.02],[.04,.012,-.03]],beach:[[-.02,.01,.035],[.03,.02,-.02]],city:[[.01,-.02,.06],[.035,0,.02]],
  bridge:[[-.016,.005,.024],[.044,.023,-.01]],pinball:[[.03,-.02,.07],[.02,0,.03]],toys:[[.008,0,.012],[.020,.012,-.008]],parking:[[-.01,0,.04],[.02,.02,0]],office:[[-.02,0,.06],[.03,.015,-.01]],lab:[[-.012,.003,.022],[.025,.012,-.018]],kitchen:[[.02,0,.02],[.04,.02,-.02]],garage:[[-.01,0,.04],[.03,.02,-.01]],market:[[-.01,0,.03],[.03,.02,-.01]],build:[[.0,0,.035],[.04,.02,-.02]],farm:[[-.012,.003,.022],[.024,.012,-.018]],mill:[[-.018,.006,.028],[.024,.013,-.012]],vine:[[-.008,.003,.022],[.026,.012,-.022]],soccer:[[-.015,.01,.035],[.03,.02,-.01]],bomb:[[.03,-.02,.02],[.04,0,-.02]]};
// PATY Signature: forged enamel against weathered diorama materials,
 // copper key + blue-slate bounce. Map families keep their own visual identity.
const STYLE108={
 menu:[0xc4d8ec,0x697381,0xffe4c4,.08,.08,.025,1.02,0.04,.16],
 parking:[0xb6d5f1,0x536e82,0xffe2bf,.30,.32,.11,1.03,.10,.27],
 office:[0xc0d9eb,0x566879,0xffe2c7,.27,.25,.13,1.03,.10,.25],
 lab:[0xc5dce9,0x566879,0xffdeb1,.20,.25,.10,1.03,.08,.24],
 garage:[0xc2d7ed,0x666d79,0xffddbc,.30,.28,.13,1.05,.10,.25],
 market:[0xc7d9e8,0x707078,0xffe8cd,.25,.20,.12,1.04,.08,.22],
 build:[0xbdd5e8,0x7d7770,0xffc99b,.24,.25,.17,1.03,.11,.25],
 ztown:[0xbfd9e8,0x536579,0xffd5b5,.18,.20,.13,1.025,.06,.18],
 zyard:[0xb8cad0,0x716b64,0xffc99a,.26,.27,.17,1.06,.07,.24],
 bridge:[0xb3d1e5,0x74767e,0xffc39a,.28,.24,.10,1.025,.07,.24],
 farm:[0xbcd8ed,0x8c785f,0xffce9e,.20,.18,.10,1.035,.07,.24],
 mill:[0xb8d5e8,0x827264,0xffd0a4,.20,.20,.10,1.035,.075,.24],
 vine:[0xc1d4df,0x917563,0xffc895,.18,.19,.10,1.035,.075,.24],
 toys:[0xe6d9cd,0x8a706b,0xffca9b,.16,.17,.08,1.01,.08,.20],
 kitchen:[0xe6e1d6,0x8b7c77,0xffd5a5,.20,.15,.14,1.04,.08,.20],
 beach:[0xb7e3ed,0xb49b88,0xffdda0,.22,.21,.10,1.025,.08,.20],
 city:[0xb7cceb,0x576a89,0xffc49a,.30,.26,.12,1.055,.08,.26],
 pinball:[0xc0d8ff,0x4e476f,0xffd8bf,.16,.11,.08,1.07,.06,.24],
 grave:[0xaec8e3,0x606f83,0xd1e4ff,.19,.17,.05,1.04,.045,.24],
 crater:[0xffc6a9,0x705065,0xffcb95,.13,.23,.09,1.04,.06,.24],
 moon:[0xa8c6e7,0x3c465e,0xeaf0ff,.12,.17,.08,1.02,.08,.25],
 soccer:[0xcddef1,0x687d80,0xffe0b0,.18,.16,.10,1.02,.056,.17],
 bomb:[0xd0c2cf,0x63586e,0xffbc92,.20,.18,.10,1.04,.05,.22]
};
const style108Sky=new THREE.Color(),style108Ground=new THREE.Color(),style108Key=new THREE.Color();
function signatureGrade108(key){
 const p=STYLE108[key]||STYLE108.menu;
 // Last style step is after room/farm special light setup. Keep the shadow
 // projection and all existing lights, including zero-radiance baked sun.
 if(key!=='menu'){
  hemi.color.lerp(style108Sky.setHex(p[0]),Math.min(.62,p[3]*1.65));
  hemi.groundColor.lerp(style108Ground.setHex(p[1]),Math.min(.60,p[4]*1.55));
  const keyMix=Math.min(.48,p[5]*2.65);
  sun.color.lerp(style108Key.setHex(p[2]),keyMix);
  if(sunS.intensity>0)sunS.color.lerp(style108Key,keyMix);
  // Maintain the fill on dark and indoor arenas; outdoor dioramas gain a
  // stronger key-to-fill ratio, without adding lights.
  const day=['toys','farm','mill','vine','beach','bridge','build','soccer','kitchen'].includes(key);
  if(day)hemi.intensity*=.91;
  const energy=p[6]*(day?1.045:1.02);
  sun.intensity*=energy;sunS.intensity*=energy;
 }
 if(typeof FX!=='undefined'&&FX){
  const u=FX.comp.uniforms;
  u.con.value=Math.min(.42,u.con.value+p[7]*1.58);
  // Cool shadows, honeyed highlights; night/moon preserve cooler highlights.
  const cold=['moon','grave','lab'].includes(key);
  u.tSh.value.lerp(new THREE.Vector3(-.060,.033,.078),.55);
  u.tHi.value.lerp(new THREE.Vector3(cold?.012:.078,cold?.026:.033,cold?.045:-.042),.58);
  u.signature108.value.set(key==='menu'?0:1,p[8],cold?.72:1);
 }
}
// the PMREM environment works as a strong ambient on matte decor: keep it for glossy things, cut it on rough surfaces
// and keep albedo under real-world white (~.8): pure-white paint, tiles and counters only showed as flat burnt patches
const WHITE=.8,capC=c=>{const m=Math.max(c.r,c.g,c.b);if(m>WHITE)c.multiplyScalar(WHITE/m)};
const TLUM=new WeakMap();function texLum(t){const im=t&&t.image;if(!im||!(im.width>0))return 0;if(TLUM.has(t))return TLUM.get(t);let L=0;
  try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(im,0,0,16,16);const d=x.getImageData(0,0,16,16).data;for(let i=0;i<d.length;i+=4)L+=Math.max(d[i],d[i+1],d[i+2]);L/=256*255}catch(e){L=0}
  TLUM.set(t,L);return L}
// Orthographic canopy imprint, with a transparent border. Fade at the tide
// so it cannot hang over the water when the island shrinks.
function palmShade(tree){
 const mat=cg('palmSilhouette',()=>{
  const map=canvasTex(256,256,c=>{
   c.translate(128,128);c.fillStyle='#241b13';
   for(let i=0;i<10;i++){
    c.rotate(2.4);c.fillRect(0,-2,99,4);
    for(let j=1;j<=16;j++)for(const s of [-1,1]){
     const x=5*j,w=Math.sin(j*.17)*17;
     c.beginPath();c.moveTo(x,0);c.lineTo(x+17,s*w);c.lineTo(x+4,0);c.fill()
    }
   }
  });
  return new THREE.MeshBasicMaterial({map,transparent:true,opacity:.27,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 });
 const m=new THREE.Mesh(cg('palmShadeG',()=>new THREE.PlaneGeometry(5.5,5.5).rotateX(-Math.PI/2)),mat);
 const a=tree.rotation.y,origin=tree.children.find(o=>o.isGroup).position;
 const x=origin.x+3.45*Math.cos(a)+1.83*Math.sin(a),z=3.45*Math.sin(a)-1.83*Math.cos(a),d=Math.hypot(x,z);
 const rig=new THREE.Group(),stem=new THREE.Mesh(cg('palmStemGeometry',()=>new THREE.PlaneGeometry(.29,1).rotateX(-Math.PI/2)),cg('palmStemMat',()=>new THREE.MeshBasicMaterial({color:0x241b13,transparent:true,opacity:.22,depthWrite:false})));
 stem.position.set(x*.46,.017,z*.46);stem.rotation.y=Math.atan2(x,z);stem.scale.z=d*.92;
 m.position.set(x,.018,z);m.renderOrder=stem.renderOrder=-2;rig.add(stem,m);tree.add(rig);
 rig.userData.dx=x*Math.cos(a)+z*Math.sin(a);rig.userData.dz=z*Math.cos(a)-x*Math.sin(a);
 tree.userData.shade=rig
}
function liftKit(){
 return fitting('liftAssembly',part=>{
  for(const s of [-1,1]){
   const x=s*2.6;
   part(box(.48,5.25,.04),0x1d2b37,x,3.54,.51);
   for(const t of [-1,1]){
    part(cyl(.043,.043,5.45,8),0xabb7bd,x+.17*t,3.55,.55);
    part(box(.1,.085,5.15),0x25354b,.1,6.65,.24*t,0,Math.PI/2);
    for(const z of [-.67,.67])part(cyl(.061,.061,.07,6),0x626569,x+t*.48,.12,z)
   }
   for(let j=0;j<12;j++)part(box(.21,.055,.08),0x707c89,x,1.25+j*.38,.55);
   part(box(.7,.12,.87),0x1c3455,x,6.68,0);
   part(cyl(.22,.22,.46,12),0x495567,x,6.71,0,Math.PI/2);
   part(box(.43,.11,.41),0xe49e24,x,6.75,.32)
  }
 })
}
// Fabricated parts share vertex-colour geometry. One extra draw per assembly.
function fitting(id,build){
 const geo=cg('fitting/'+id,()=>{
  const parts=[],o=new THREE.Object3D();
  function piece(geo,tint,x,y,z,rx=0,ry=0,rz=0){
   o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();
   parts.push([geo,new THREE.Color(tint),o.matrix.clone()])
  }
  build(piece);return vcMerge(parts)
 });
 const mesh=new THREE.Mesh(geo,vcMat('hardware',{metalness:.24,roughness:.65}));
 mesh.castShadow=mesh.receiveShadow=true;return mesh
}
function crateFrame(){
 return fitting('slats',part=>{
  const oak=0xb48b60,iron=0x5e5950;
  for(const s of [-1,1])for(const t of [-1,1]){
   part(box(.073,.93,.073),oak,s*.427,.46,t*.427);
   part(box(.81,.074,.05),oak,0,.46+.4*s,.44*t);
   part(box(.05,.074,.81),oak,.44*t,.46+.4*s,0);
   part(box(.81,.034,.07),oak,0,.915,t*.41);
   for(const y of [.08,.82])part(box(.09,.065,.09),iron,s*.427,y,t*.427)
  }
  for(const s of [-1,1]){
   part(box(1.05,.08,.04),0xa47c51,0,.46,.437*s,0,0,-s*.785);
   part(box(.04,.08,1.05),0xa47c51,.437*s,.46,0,.785*s)
  }
  part(box(1.04,.03,.075),oak,0,.915,0,0,.785);
 })
}
function airGrille(){
 return fitting('grille',part=>{
  for(const r of [.22,.39,.56])part(new THREE.TorusGeometry(r,.012,4,24),0x8c9398,0,1.22,0,Math.PI/2);
  for(let i=0;i<5;i++)part(box(1.2,.018,.02),0xa2a6a8,0,1.24,0,0,i*Math.PI/5);
  for(const s of [-1,1]){
   for(let j=0;j<9;j++)part(box(1.49,.045,.086),0x515e69,0,.26+.076*j,s*.84,.28*s);
   for(const t of [-1,1])part(cyl(.047,.047,.05,6),0x606263,.72*s,1.11,.72*t)
  }
 })
}
function drumTrim(){
 return fitting('drum',part=>{
  for(const y of [.035,.842])part(new THREE.TorusGeometry(.317,.018,5,24),0x8c8a83,0,y,0,Math.PI/2);
  part(cyl(.036,.036,.03,8),0xb3ada0,-.17,.889,0);
  part(box(.095,.012,.02),0x89857c,.15,.885,0)
 })
}
// Grounding for movable props and cover. One shared draw, never baked into the floor.
const groundShade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
 new THREE.MeshBasicMaterial({map:blobTex,transparent:true,opacity:.83,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),512);
groundShade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
groundShade.count=0;groundShade.frustumCulled=false;groundShade.renderOrder=-3;scene.add(groundShade);
const shadePose=new THREE.Object3D();
// Static props stay still for most frames. Retain the last exact pose at each
// packed shadow index, including hidden slots, and only upload changed ranges.
const shadeCache=new Float64Array(512*5).fill(NaN);
function groundShadows(S){
 let n=0,first=512,last=-1;
 function imprint(x,z,w,d,a){
  if(n>=512)return;
  const i=n++,k=i*5;
  if(shadeCache[k]===x&&shadeCache[k+1]===z&&shadeCache[k+2]===w&&shadeCache[k+3]===d&&shadeCache[k+4]===a)return;
  shadeCache[k]=x;shadeCache[k+1]=z;shadeCache[k+2]=w;shadeCache[k+3]=d;shadeCache[k+4]=a;
  shadePose.position.set(x,.016,z);shadePose.rotation.y=a;shadePose.scale.set(w,1,d);
  shadePose.updateMatrix();groundShade.setMatrixAt(i,shadePose.matrix);
  first=Math.min(first,i);last=Math.max(last,i)
 }
 if(S){
  for(const p of S.props||[]){
   if(p.dead||p.fall||p.y>.32||!p.g?.visible)continue;
   const car=p.kind==='parked',r=p.r*3.25;
   imprint(p.x,p.z,car?3.1:r,car?5.8:r,p.g.rotation.y)
  }
  for(const o of S.obst||[]){
   if(o.on===false||o.sinking||o.g?.visible===false||!o.r||o.r>3)continue;
   const r=o.r*3.55;
   imprint(o.x,o.z,r,r,0)
  }
 }
 groundShade.count=n;
 if(last>=first){
  const attr=groundShade.instanceMatrix,range=attr.updateRange;
  // Three r128 clears updateRange.count after bufferSubData. Merge any
  // pending range if another update occurs before rendering the mesh.
  const lo=first*16,hi=(last+1)*16;
  if(range.count>0){const end=Math.max(hi,range.offset+range.count);range.offset=Math.min(lo,range.offset);range.count=end-range.offset}
  else {range.offset=lo;range.count=hi-lo}
  attr.needsUpdate=true
 }
}
// Repeated foliage stays instanced, but a very broad instance batch would
// submit every leaf even if only one corner of the map is on screen.
function sectorKey(x,z,size){return Math.floor(x/size+.5)+','+Math.floor(z/size+.5)}
function foliageSector(geo,material,matrices){
 // Three r128 culls using the geometry's local sphere, not an instance's
 // transform. A private aggregate box/sphere covers ALL transformed vertices.
 // It also works for the separate static shadow camera; never use main-camera
 // visibility to suppress shadow casters outside the picture.
 if(!geo.boundingBox)geo.computeBoundingBox();
 const g=geo.clone(),bounds=new THREE.Box3().makeEmpty(),b=new THREE.Box3();
 const batch=new THREE.InstancedMesh(g,material,matrices.length);
 matrices.forEach((m,i)=>{batch.setMatrixAt(i,m);bounds.union(b.copy(geo.boundingBox).applyMatrix4(m))});
 g.boundingBox=bounds;g.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
 batch.frustumCulled=true;batch.castShadow=batch.receiveShadow=true;batch.layers.set(5);
 batch.userData.sector='foliage';return batch
}
function groupForest(group){
 group.updateMatrixWorld(true);
 const inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),trees=new Map();
 group.traverse(o=>{if(o.userData.spray){if(!trees.has(o.geometry))trees.set(o.geometry,[]);trees.get(o.geometry).push(o)}});
 for(const [geo,list] of trees){
  const cells=new Map(),wholeTree94=!!list[0].userData.henTree94;
  list.forEach(o=>{const m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),e=m.elements;
   const k=wholeTree94?sectorKey(e[12],e[14],28):list.length>=20?sectorKey(e[12],e[14],24):'all';
   if(!cells.has(k))cells.set(k,[]);cells.get(k).push(m);o.parent.remove(o)});
  // Avoid tiny draw batches for isolated plants. Group scattered leftovers.
  const extras=[];if(!wholeTree94)for(const [k,mats] of cells)if(mats.length<4){extras.push(...mats);cells.delete(k)}
  if(extras.length)cells.set('sparse',extras);
  for(const mats of cells.values())group.add(foliageSector(geo,list[0].material,mats));
 }
}
// Tileable packed surface scan. R = broad deposits, G = grit, BA = height gradient.
// Periodic lattice interpolation keeps both height and slope continuous at tile edges.
function mineralTile(){return cg('mineralTile',()=>{
 const N=512,R=surfaceSeed('quartz'),data=new Uint8Array(N*N*4);
 const bed=new Float32Array(N*N),grit=new Float32Array(N*N);
 function octave(field,n,gain){
  const grid=Float32Array.from({length:n*n},()=>R()-.5),mask=n-1;
  for(let y=0;y<N;y++){
   let v=y*n/N,j=Math.floor(v),a=j*n,b=((j+1)&mask)*n;
   v-=j;v*=v*(3-2*v);
   for(let x=0;x<N;x++){
    let u=x*n/N,i=Math.floor(u),k=(i+1)&mask;
    u-=i;u*=u*(3-2*u);
    field[y*N+x]+=gain*((1-v)*(grid[a+i]*(1-u)+grid[a+k]*u)+v*(grid[b+i]*(1-u)+grid[b+k]*u))
   }
  }
 }
 for(const [n,g] of [[4,.78],[8,.58],[16,.36],[32,.25],[64,.17],[128,.11]])octave(bed,n,g);
 for(const [n,g] of [[32,.55],[64,.58],[128,.62],[256,.52],[512,.4]])octave(grit,n,g);
 const byte=v=>Math.min(255,Math.max(0,128+v*220));
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x;
  data[4*i]=byte(bed[i]);data[4*i+1]=byte(grit[i]);
  data[4*i+2]=byte(grit[y*N+((x+1)%N)]-grit[y*N+((x+N-1)%N)]);
  data[4*i+3]=byte(grit[(i+N)%(N*N)]-grit[(i+N*N-N)%(N*N)])
 }
 const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;
 t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
})}
// Cracks in asphalt are shallow recesses, not raised geometry. Tiles repeat seamlessly
// in metres, independent of atlas UVs, retaining existing road markings and macro texture.
function roadTile101(){return cg('pbrAsphalt101',()=>{
 const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),R=surfaceSeed('crack-relief101');x.fillStyle='#000';x.fillRect(0,0,n,n);
 for(let j=0;j<9;j++){
  const px=R()*n,py=R()*n,a=R()*6.283,pts=[[px,py]];let u=px,v=py,b=a;
  for(let k=0;k<8;k++){b+=(R()-.5)*1.4;const len=5+R()*13;u+=Math.cos(b)*len;v+=Math.sin(b)*len;pts.push([u,v])}
  const strokes=[pts];for(const k of [3,6]){
   const q=pts[k],branch=[q];let U=q[0],V=q[1],A=a+(k===3?1.1:-1.3);
   for(let z=0;z<4;z++){A+=(R()-.5)*1.1;U+=Math.cos(A)*(4+R()*8);V+=Math.sin(A)*(4+R()*8);branch.push([U,V])}strokes.push(branch)
  }
  for(let ox=-n;ox<=n;ox+=n)for(let oy=-n;oy<=n;oy+=n)for(const path of strokes){
   x.beginPath();path.forEach(([u,v],k)=>k?x.lineTo(u+ox,v+oy):x.moveTo(u+ox,v+oy));
   x.lineJoin=x.lineCap='round';x.lineWidth=2.65;x.strokeStyle='#626262';x.stroke();x.lineWidth=1.05;x.strokeStyle='#dddddd';x.stroke()
  }
 }
 const rgba=x.getImageData(0,0,n,n).data,d=new Uint8Array(n*n*4),height=new Float32Array(n*n);
 for(let i=0;i<n*n;i++){const crack=rgba[i*4]/255,grain=R();height[i]=grain*.10-crack*.8;d[i*4]=Math.round(crack*255);d[i*4+1]=Math.round(171+grain*43+crack*39)}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(y*n+x)*4;d[k+2]=128+Math.round(100*(height[y*n+(x+1)%n]-height[y*n+(x+n-1)%n]));
  d[k+3]=128+Math.round(100*(height[((y+1)%n)*n+x]-height[((y+n-1)%n)*n+x]));
 }
 return pbrTile101(d,n)
})}
function roadPBR101(m,k){m.userData.roadPBR101=k;return m}
// Full near/player texture detail; optional far terrain micro-grain only.
 // In WebGL2 gradients are evaluated before the varying branch to preserve mip
 // selection at its edge. WebGL1 retains the original shader without a branch.
const terrainLod102={focus:{value:new THREE.Vector4()},blend:{value:0},supported:renderer.capabilities.isWebGL2,active:false,bad:0,good:0,owner:null,sample:null};
const terrain106={
 key:null,profile:PROC_MAP106.city,
 params:{value:new THREE.Vector3(.62,0,0)},uv:{value:new THREE.Vector3(.052,.29,.29)},
 response:{value:new THREE.Vector4(1,1,1,1)}
};
function setTerrain106(key){
 const p=procMap106(key),meadow=['farm','mill','vine','soccer'].includes(key);
 terrain106.key=key;terrain106.profile=p;
 terrain106.params.value.set(p[1],meadow?1:0,key==='beach'?1:0);
 terrain106.uv.value.set(p[2],p[3],p[4]);
 terrain106.response.value.set(p[5],p[6],p[7],p[8])
}
const arenaSkin=new WeakMap();
function weatherMaterial(m,key){
 if(!m||(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial)||m.transparent||m.alphaTest||m.userData.keepCol||m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)return m;
 if(arenaSkin.has(m))return arenaSkin.get(m);
 // Private copy: materials used by vehicles and the showroom must stay unchanged.
 const out=m.clone();arenaSkin.set(m,out);arenaSkin.set(out,out);
 // One material may be shared by multiple map groups. Bind the active
 // profile as a shared uniform (no proliferation of clones or programs).
 const amount=m.roughness<.4?.4:1;
 const road=m.userData.roadPBR101||0,lod=terrainLod102.supported&&!road;out.customProgramCacheKey=()=> (road?'arenaMineral2-asphalt101':'arenaMineral2')+(lod?'-terrainLOD102':'')+'-profile106-signature108';
 out.onBeforeCompile=s=>{
  s.uniforms.grainAtlas={value:mineralTile()};
  s.uniforms.terrainK=terrain106.params;
  s.uniforms.terrainUV106=terrain106.uv;
  s.uniforms.terrainResponse106=terrain106.response;
  s.uniforms.materialScale106={value:amount};
  s.vertexShader='varying vec3 terrainPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nterrainPos=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 terrainPos; uniform sampler2D grainAtlas; uniform vec3 terrainK; uniform vec3 terrainUV106; uniform vec4 terrainResponse106; uniform float materialScale106;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 patchUV=terrainPos.xz+terrainPos.y*vec2(.73,.97);
    vec4 bed=texture2D(grainAtlas,patchUV*terrainUV106.x)-.5;
    vec4 grain=texture2D(grainAtlas,mat2(.8,.6,-.6,.8)*patchUV*terrainUV106.yz)-.5;
    float strength106=terrainK.x*materialScale106;
    float grit=dot(vec4(bed.rg*terrainResponse106.x,grain.rg*terrainResponse106.y),vec4(.54,.44,.28,.84));
    float luma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float pasture=terrainK.y*smoothstep(.01,.14,diffuseColor.g-diffuseColor.r);
    float chroma108=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
    float chromaKeep108=smoothstep(.035,.31,chroma108);
    vec3 surface=mix(vec3(luma),diffuseColor.rgb,mix(.68,.92,chromaKeep108));
    // Patina in the existing macro grain: cool mineral pores, warm raised dust.
    // It scales with rough/grain response, not an added texture or overlay.
    vec3 patina108=mix(vec3(.81,1.02,1.15),vec3(1.13,1.025,.85),smoothstep(-.28,.32,bed.r+.23*grain.g));
    surface=mix(surface,surface*patina108,(1.-chromaKeep108)*strength106*.38);
    surface=mix(surface,luma*mix(vec3(.64,1.03,.39),vec3(1.13,1.01,.57),smoothstep(-.32,.42,bed.r+.23*grain.g)),pasture*.72);
    float dune=sin(21.*patchUV.y+3.*patchUV.x+11.*bed.r+grain.r)*.058*terrainK.z;
    diffuseColor.rgb=max(vec3(.0),surface*(.96+strength106*(grit+dune))*(1.-.16*pasture));
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+strength106*terrainResponse106.z*(bed.r*.28+grain.g*.14-.06),.08,1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 slope=(bed.ba*.58+grain.ba*.83)*strength106*terrainResponse106.w;
    vec3 bumpDir=mat3(viewMatrix)*vec3(slope.x,slope.x*.73+slope.y*.97,slope.y);
    normal=normalize(normal+bumpDir-normal*dot(bumpDir,normal));`)
  if(lod){
   s.uniforms.terrainFocus102=terrainLod102.focus;
   s.uniforms.terrainBlend102=terrainLod102.blend;
   s.fragmentShader='uniform vec4 terrainFocus102;uniform float terrainBlend102;\n'+s.fragmentShader.replace('vec4 grain=texture2D(grainAtlas,mat2(.8,.6,-.6,.8)*patchUV*terrainUV106.yz)-.5;',`vec2 grainUV102=mat2(.8,.6,-.6,.8)*patchUV*terrainUV106.yz;
    vec4 grain;
    if(terrainBlend102<=.001){
      grain=texture2D(grainAtlas,grainUV102)-.5;
    }else{
      // Do not change nearby detail, road crack layer, texture markings,
      // base color or coarse relief. Only distant high-frequency grain fades.
      float terrainDist102=min(distance(terrainPos.xz,terrainFocus102.xy),distance(terrainPos.xz,terrainFocus102.zw));
      float grainKeep102=1.-terrainBlend102*smoothstep(14.,24.,terrainDist102);
      vec2 grainDx102=dFdx(grainUV102),grainDy102=dFdy(grainUV102);
      grain=vec4(0.);
      if(grainKeep102>.001)grain=(texture2DGradEXT(grainAtlas,grainUV102,grainDx102,grainDy102)-.5)*grainKeep102;
    }`);
  }
  if(road){
   s.uniforms.roadAtlas101={value:roadTile101()};s.uniforms.roadAmount101={value:road};
   s.fragmentShader='uniform sampler2D roadAtlas101;uniform float roadAmount101;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec4 road101=texture2D(roadAtlas101,terrainPos.xz*.078);float ink101=1.-smoothstep(.19,.57,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
    float roadK101=roadAmount101*ink101;diffuseColor.rgb*=1.-road101.r*.43*roadK101;
   `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,road101.g,roadK101*.45);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 roadSlope101=(road101.ba-.5)*roadK101*.9;vec3 roadBump101=mat3(viewMatrix)*vec3(-roadSlope101.x,0.,roadSlope101.y);
    normal=normalize(normal+roadBump101-normal*dot(roadBump101,normal));`)
  }
 };
 return out
}
function finishScenery(group,key){
 if(!group||group.userData.weathered)return;
 if(['farm','mill','vine'].includes(key))groupForest(group);
 group.userData.weathered=true;
 group.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.userData.anim)return;
  const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
  if(g.boundingSphere.radius<1.1)return;
  const coat=m=>{
   const copy=weatherMaterial(m,key);
   if(m===group.userData.street)group.userData.street=copy;
   return copy
  };
  o.material=Array.isArray(o.material)?o.material.map(coat):coat(o.material)
 })
}
function decorEnv(g,k){g.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const mt of ms){if(!mt||mt.envMapIntensity===undefined||mt.userData.envD)continue;mt.userData.envD=1;
  const r=mt.roughness===undefined?1:mt.roughness;mt.envMapIntensity*=k||(r>.55?.45:r>.3?.65:.85);
  if(mt.transparent||mt.userData.keepCol)continue;
  if(mt.map){const L=texLum(mt.map)*Math.max(mt.color.r,mt.color.g,mt.color.b);if(L>WHITE)mt.color.multiplyScalar(WHITE/L)}else capC(mt.color)}
  const ca=o.isMesh&&o.material&&o.material.vertexColors&&o.geometry.attributes.color;if(ca&&!o.geometry.userData.capd){o.geometry.userData.capd=1;const a=ca.array,n=ca.itemSize;
   for(let i=0;i<a.length;i+=n){const m=Math.max(a[i],a[i+1],a[i+2]);if(m>WHITE){const f=WHITE/m;a[i]*=f;a[i+1]*=f;a[i+2]*=f}}ca.needsUpdate=true}})}
// Snap focus in the light's orthogonal axes, not world X/Z. Camera
// translation inside one shadow texel no longer reprojects the shadow grid.
const toySunDir74=new THREE.Vector3(-4.2,9.5,-36).normalize(),toySunRight74=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),toySunDir74).normalize(),
 toySunUp74=new THREE.Vector3().crossVectors(toySunDir74,toySunRight74).normalize(),toySunFocus74=new THREE.Vector3();
function toyShadowFocus74(x,y,z){
 const sh=sun.shadow,c=sh.camera,dx=(c.right-c.left)/sh.mapSize.x,dy=(c.top-c.bottom)/sh.mapSize.y;
 const f=toySunFocus74.set(x,y,z),u=f.dot(toySunRight74),v=f.dot(toySunUp74);
 f.addScaledVector(toySunRight74,Math.round(u/dx)*dx-u).addScaledVector(toySunUp74,Math.round(v/dy)*dy-v);
 sun.target.position.copy(f);sun.position.copy(f).addScaledVector(toySunDir74,Math.hypot(4.2,9.5,36));
}
function setStudioLighting(active){
  scene.environment=active&&HI()?(studioEnv||(studioEnv=makeEnv(true))):arenaEnv;
  const sh=sun.shadow;
  sh.bias=active?-.00035:-.0016;
  sh.normalBias=active?.018:.11;
  sh.radius=active?4:2.2;
  const width=active?4:24,height=active?4:(innerHeight>innerWidth?30:24);
  Object.assign(sh.camera,{left:-width,right:width,top:height,bottom:-height});
  sh.camera.updateProjectionMatrix();
  if(active){
    hemi.color.setHex(0xf1f5ff);hemi.groundColor.setHex(0x667990);hemi.intensity=.58;
    sun.color.setHex(0xfffbf6);sun.intensity=.86;
    sunS.color.setHex(0xd0deff);sunS.intensity=.41;
  }
}
let henGradeSaved94=null;
function henGrade94(map){
 if(typeof FX==='undefined'||!FX)return;
 const u=FX.comp.uniforms;
 if(!map){
  if(henGradeSaved94){const g=henGradeSaved94;u.sat.value=g.sat;u.con.value=g.con;u.ex.value=g.ex;u.bloom.value=g.bloom;u.tSh.value.copy(g.sh);u.tHi.value.copy(g.hi);henGradeSaved94=null}
  return
 }
 if(!henGradeSaved94)henGradeSaved94={sat:u.sat.value,con:u.con.value,ex:u.ex.value,bloom:u.bloom.value,sh:u.tSh.value.clone(),hi:u.tHi.value.clone()};
 u.sat.value=1.025;u.con.value=.19;u.ex.value=.98;u.bloom.value=.16;
 u.tSh.value.set(...GRADE[map][0]);u.tHi.value.set(...GRADE[map][1])
}
const mapTextureBudget102=(()=>{
 let active=null,history=new Map(),evicted=0,bytesEvicted=0,last={removed:0,bytes:0,hidden:0};
 const mib=1024*1024;
 const isCanvas=t=>!!(t?.isCanvasTexture&&t.image&&typeof t.image.getContext==='function');
 const resident=t=>!!renderer.properties.get(t).__webglTexture;
 function bytes(t){const {width:w,height:h}=t.image;let n=w*h*4;
  if(t.generateMipmaps&&t.minFilter!==THREE.LinearFilter&&t.minFilter!==THREE.NearestFilter){
   // r128 WebGL1 rounds NPOT repeat/mips down and forbids NPOT mips otherwise.
   const pot=(x)=>(x&(x-1))===0;
   if(renderer.capabilities.isWebGL2||(pot(w)&&pot(h))){let a=w,b=h;while(a>1||b>1){a=Math.max(1,a>>1);b=Math.max(1,b>>1);n+=a*b*4}}
  }return n
 }
 function visit(next){if(next===active)return;
  if(active){history.delete(active);history.set(active,new Set([...gpuResources([active]).tex].filter(isCanvas)))}
  active=next;if(!next)return; // warm last map across menu/garage or instant rematch
  history.delete(next);if(!history.size)return;
  const maps=new Set([bombArena,field,...Object.values(mapGroups)]);
  // Everything outside inactive arena roots plus the incoming map is still owned.
  const keep=gpuResources(scene.children.filter(o=>!maps.has(o)||o===next)).tex;
  const cache=new Set();for(const refs of history.values())for(const t of refs)if(!keep.has(t)&&resident(t))cache.add(t);
  let hidden=0;for(const t of cache)hidden+=bytes(t);
  const limit=(MOBILE?24:64)*mib;let freed=0,count=0;
  if(hidden>limit){
   // Dispose only old GPU backing objects; canvas pixels and all UV/material
   // data remain intact. Three reuploads on the next loaded map's warm frame.
   // Oldest first, prefer complete cold maps rather than churning active tiles.
   for(const refs of history.values()){
    if(hidden-freed<=limit)break;
    for(const t of refs)if(cache.delete(t)){
     freed+=bytes(t);t.dispose();count++
    }
   }
  }
  evicted+=count;bytesEvicted+=freed;last={removed:count,bytes:freed,hidden:hidden-freed};
 }
 return {visit,metrics:()=>({evicted,bytesEvicted,last:{...last},visited:history.size})}
})();
function setArena(m,map){terrainLod102.blend.value=0;setTerrain106(m==='derby'?map:m);if(m)homeCinema96.leave();henGrade94(null);toyGrade74(false);groundShade.count=0;if(m)finishSurface(m==='derby'?map:m);for(const k in mapGroups)mapGroups[k].visible=m==='derby'&&k===map;bombArena.visible=m==='bomb';field.visible=m==='soccer';show.visible=!m;
  const L=m==='derby'?LIGHTS[map]:null;hemi.color.setHex(L?L[0]:0xfff0dd);hemi.groundColor.setHex(L?L[1]:0x5a3a7a);hemi.intensity=L?L[2]:.6;sun.color.setHex(L?L[3]:0xfff2e0);const SI=L?L[4]:1.15;sun.intensity=SI*(1-SUNK);sunS.color.copy(sun.color);sunS.intensity=SI*SUNK;
  setStudioLighting(!m);
  const toyLight=m==='derby'&&map==='toys';
  sunS.castShadow=true;toyFill76.visible=toyLight;
  if(toyLight){
    hemi.color.setHex(0xe5c6b0);hemi.groundColor.setHex(0xa57860);hemi.intensity=.54;
    sun.color.setHex(0xffc098);sun.intensity=1.70;sunS.color.setHex(0xb7c9ed);sunS.intensity=0;toyFill76.color.setHex(0xffd0ac);toyFill76.intensity=.30;
    sun.shadow.bias=-.0014;sun.shadow.normalBias=.155;sun.shadow.radius=2.7;
  }

  // less flat fill, more sun: the sky light and the studio reflections used to light the maps from every side, so shadows vanished and whites burned
  if(m){hemi.intensity*=.62;sun.intensity*=1.28;sunS.intensity*=1.28;const g=m==='derby'?mapGroups[map]:m==='bomb'?bombArena:field;if(g){finishScenery(g,m==="derby"?map:m);decorEnv(g);staticAO102.activate(m==="derby"?map:m)}}
  if(typeof FX!=='undefined'&&FX){FX.comp.uniforms.sat.value=toyLight?1.08:m?.91:1.14;FX.comp.uniforms.con.value=toyLight?.24:m?.16:.28;const gr=(m==='derby'&&GRADE[map])||(m&&GRADE[m])||GRADE.menu;FX.comp.uniforms.tSh.value.set(...gr[0]);FX.comp.uniforms.tHi.value.set(...gr[1]);FX.comp.uniforms.ex.value=m==='derby'?({ztown:1.04,crater:1.04,beach:.83,city:1.04,bridge:.96,pinball:.98,toys:.94,kitchen:.82,garage:.88,market:.84,build:.92,farm:.9,mill:.9,vine:.9,moon:.92,office:1.06,lab:1,parking:.89}[map]||.94):m?.92:1}
  if(typeof FX!=='undefined'&&FX)FX.comp.uniforms.bloom.value=m==='derby'?({ztown:.24,crater:.85,pinball:.95,city:.7,bridge:.15,beach:.08,toys:.1,parking:.55,office:.45,lab:.85,kitchen:.2,garage:.3,market:.25,build:.2,farm:.08,mill:.1,vine:.08,moon:.3}[map]||.5):m?.35:.5;
  if(toyLight)toyGrade74(true);
  if(m==='derby'&&henLightMap94(map)){
    // One directional radiance term with combined depth visibility. The
    // second light stays shadow-enabled at zero radiance; no third light.
    sun.intensity+=sunS.intensity;sunS.intensity=0;
    sun.shadow.bias=-.0008;sun.shadow.normalBias=.09;sun.shadow.radius=2.4;
    henShadowFocus94(0,0,0);
    henGrade94(map)
  }
  signatureGrade108(m==='derby'?map:m||'menu');
  mapTextureBudget102.visit(m==='derby'?mapGroups[map]:m==='bomb'?bombArena:m==='soccer'?field:null);document.body.className=m==='derby'?'map-'+map:(m||'');bakeShadows();scene.fog=m?new THREE.Fog(m==='derby'?FOGS[map]:FOG[m],85,190):null;clearSkids()}
// ---- skid marks: a ring buffer of dark quads on the ground
const SKN=700,skidIM=new THREE.InstancedMesh(new THREE.PlaneGeometry(.22,1).rotateX(-Math.PI/2),
  new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.26,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),SKN);
skidIM.count=0;skidIM.renderOrder=-2;skidIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(skidIM);
const skidPos=new Float32Array(SKN*2),skM=new THREE.Matrix4(),skQ=new THREE.Quaternion(),skV=new THREE.Vector3(),skS=new THREE.Vector3(1,1,1),skY=new THREE.Vector3(0,1,0);let skidI=0;
// A culled strip is invisible until overwritten by the circular queue. Keep
// its slot, but skip rewriting it on future arena-shrink checks.
const skidGone=new Uint8Array(SKN);
function skidDirty(i){
  const a=skidIM.instanceMatrix,r=a.updateRange,lo=i*16,hi=lo+16;
  if(r.count>0){const end=Math.max(hi,r.offset+r.count);r.offset=Math.min(lo,r.offset);r.count=end-r.offset}
  else {r.offset=lo;r.count=16}
  a.needsUpdate=true
}
function clearSkids(){skidIM.count=0;skidI=0;skidGone.fill(0)}
// continuous tyre tracks: each wheel lays a strip from where its last piece ended
function skidW(w,x,z){const now=G?G.T:0;if(w.t!=null&&now-w.t<.12){const dx=x-w.x,dz=z-w.z,d=Math.hypot(dx,dz);if(d<.3)return;
    if(d<1.6){skS.set(1,1,d);skid((x+w.x)/2,(z+w.z)/2,Math.atan2(dx,dz));skS.set(1,1,1)}}
  w.x=x;w.z=z;w.t=now}
function skid(x,z,a){if(!HI()||save.det===0)return;skQ.setFromAxisAngle(skY,a);skV.set(x,.03,z);skM.compose(skV,skQ,skS);skidIM.setMatrixAt(skidI,skM);
  skidPos[skidI*2]=x;skidPos[skidI*2+1]=z;skidGone[skidI]=0;skidDirty(skidI);skidI=(skidI+1)%SKN;skidIM.count=Math.min(SKN,skidIM.count+1)}
function cullSkids(R){skS.set(0,0,0);for(let i=0;i<skidIM.count;i++){if(!skidGone[i]&&Math.hypot(skidPos[i*2],skidPos[i*2+1])>R){skM.compose(skV.set(0,-50,0),skQ,skS);skidIM.setMatrixAt(i,skM);skidGone[i]=1;skidDirty(i)}}skS.set(1,1,1)}

