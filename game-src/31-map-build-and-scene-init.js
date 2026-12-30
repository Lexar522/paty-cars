// merge static decor of every derby map (anything an animation moves or recolours stays separate)
const matKey=m=>[m.type,m.color&&m.color.getHex(),m.emissive&&m.emissive.getHex(),m.emissiveIntensity,m.map&&m.map.uuid,m.roughness,m.metalness,m.transparent,m.opacity,m.side,m.flatShading,m.depthWrite,m.blending,m.envMap&&m.envMap.uuid,m.clearcoat,m.alphaTest,m.polygonOffset].join('|');
function mergeDeep(g,top){g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),by=new Map(),subs=[],gone=new Set();
  const ok=o=>{if(!o.isMesh||Array.isArray(o.material)||o.isInstancedMesh||o.isSkinnedMesh||o.material.vertexColors||o.material.isShaderMaterial||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return false;
    const ga=o.geometry.attributes;return !!(ga&&ga.position&&ga.normal&&!ga.color&&!(o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length))};
  const walk=o=>{for(const c of o.children.slice()){if(c.userData.keep||!c.visible){if(!c.isMesh&&!c.isSprite)subs.push(c);continue}
      if(ok(c)){const k=matKey(c.material)+'|'+c.castShadow+'|'+c.receiveShadow+'|'+c.renderOrder;if(!by.has(k))by.set(k,[]);by.get(k).push(c);if(c.children.length)walk(c)}
      else if(!c.isSprite&&!c.isLight&&!c.isMesh)walk(c);else if(c.isMesh&&c.children.length)subs.push(c)}};
  walk(g);
  for(const list of by.values()){if(list.length<2)continue;const parts=list.map(o=>[o.geometry,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)]);
    const m=new THREE.Mesh(mergeG(parts),list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.renderOrder=list[0].renderOrder;if(top)m.userData.sectorSource=true;
    for(const o of list)gone.add(o);g.add(m)}
  for(const o of gone){for(const ch of o.children.slice())if(!gone.has(ch))g.attach(ch);o.parent&&o.parent.remove(o)}
  for(const c of subs)mergeDeep(c)}
// plain-coloured static parts that differ only in colour become one mesh per surface type: colour goes into vertex colours (far fewer draw calls)
function colorMerge(g,sectorSource=false){g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),by=new Map(),OBR=THREE.Object3D.prototype.onBeforeRender;
  const ok=o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||Array.isArray(o.material))return false;const m=o.material,ga=o.geometry.attributes;
    return m.type==='MeshStandardMaterial'&&!m.map&&!m.normalMap&&!m.roughnessMap&&!m.bumpMap&&!m.alphaMap&&!m.transparent&&!m.vertexColors&&!(m.emissive&&m.emissive.getHex())&&m.colorWrite!==false&&!m.polygonOffset&&!m.onBeforeCompile.toString().includes('sh')&&
      o.onBeforeRender===OBR&&ga.position&&ga.normal&&!ga.color&&!(o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length)};
  const walk=o=>{for(const c of o.children){if(c.userData.keep||!c.visible)continue;if(ok(c)){const m=c.material,k=[Math.round(m.roughness*5),Math.round(m.metalness*4),m.flatShading?1:0,m.side,m.envMapIntensity,c.renderOrder,c.castShadow,c.receiveShadow,c.layers.mask].join('|');if(!by.has(k))by.set(k,[]);by.get(k).push(c)}else walk(c)}};
  walk(g);let n=0;
  for(const list of by.values()){if(list.length<3)continue;let cnt=0;const gs=list.map(o=>{const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry;cnt+=q.attributes.position.count;return q});
    const pos=new Float32Array(cnt*3),nor=new Float32Array(cnt*3),col=new Float32Array(cnt*3),M=new THREE.Matrix4(),N=new THREE.Matrix3(),v=new THREE.Vector3();let off=0;
    list.forEach((o,i)=>{const q=gs[i],P=q.attributes.position,Nn=q.attributes.normal,c=o.material.color;M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M);
      for(let j=0;j<P.count;j++){v.fromBufferAttribute(P,j).applyMatrix4(M);pos.set([v.x,v.y,v.z],(off+j)*3);v.fromBufferAttribute(Nn,j).applyMatrix3(N).normalize();nor.set([v.x,v.y,v.z],(off+j)*3);col.set([c.r,c.g,c.b],(off+j)*3)}off+=P.count});
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const m0=list[0].material,mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:m0.roughness,metalness:m0.metalness,flatShading:m0.flatShading,side:m0.side,envMapIntensity:m0.envMapIntensity});
    const mm=new THREE.Mesh(geo,mat);mm.castShadow=list[0].castShadow;mm.receiveShadow=list[0].receiveShadow;mm.renderOrder=list[0].renderOrder;mm.layers.mask=list[0].layers.mask;if(sectorSource)mm.userData.sectorSource=true;g.add(mm);
    for(const o of list)o.parent&&o.parent.remove(o);n+=list.length-1}
  return n}
// Partition ONLY the broad, freshly merged, opaque static decoration meshes.
// Keep original material, world positions, triangle winding, colors and UVs;
// no simplifier and no mutable scene/physics state is involved. Each sector's
// own conservative bounding sphere is tested by Three for every render camera.
function sectorizeDecor(g){
 const size=24;
 for(const o of g.children.slice()){
  const geo=o.geometry,m=o.material;
  if(!o.userData.sectorSource||!o.isMesh||o.children.length||o.userData.keep||o.layers.mask!==32||!geo||geo.index||geo.groups.length||!m||Array.isArray(m)||m.transparent||m.alphaTest||m.polygonOffset||m.colorWrite===false||m.depthWrite===false)continue;
  const p=geo.attributes.position;if(!p||p.count<9000||p.count%3||geo.drawRange.start!==0||geo.drawRange.count!==Infinity)continue;
  if(Object.keys(geo.attributes).some(k=>geo.attributes[k].isInterleavedBufferAttribute||geo.attributes[k].count!==p.count))continue;
  geo.computeBoundingBox();const b=geo.boundingBox;
  if(Math.max(b.max.x-b.min.x,b.max.z-b.min.z)<44)continue;
  const cells=new Map(),add=(k,i)=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i)};
  // Long surfaces are kept together; never clip triangles at a cell edge.
  for(let i=0;i<p.count;i+=3){
   const x=p.getX(i),x1=p.getX(i+1),x2=p.getX(i+2),z=p.getZ(i),z1=p.getZ(i+1),z2=p.getZ(i+2);
   const wide=Math.max(x,x1,x2)-Math.min(x,x1,x2)>size*.8||Math.max(z,z1,z2)-Math.min(z,z1,z2)>size*.8;
   add(wide?'wide':sectorKey((x+x1+x2)/3,(z+z1+z2)/3,size),i);
  }
  const sparse=[];for(const [k,ids] of cells)if(k!=='wide'&&ids.length<150){sparse.push(...ids);cells.delete(k)}
  if(sparse.length){if(!cells.has('wide'))cells.set('wide',[]);cells.get('wide').push(...sparse)}
  if(cells.size<3||cells.size>40)continue;
  const pieces=[];
  for(const ids of cells.values()){
   const ng=new THREE.BufferGeometry();
   // A global order is immaterial for opaque solids; preserve it within sectors.
   ids.sort((a,b)=>a-b);
   for(const [key,a] of Object.entries(geo.attributes)){
    const n=a.itemSize,src=a.array,out=new src.constructor(ids.length*3*n);let off=0;
    for(const i of ids){const k=i*n;out.set(src.subarray(k,k+3*n),off);off+=3*n}
    ng.setAttribute(key,new THREE.BufferAttribute(out,n,a.normalized));
   }
   ng.computeBoundingBox();ng.computeBoundingSphere();
   const mesh=o.clone(false);mesh.geometry=ng;mesh.frustumCulled=true;
   mesh.userData.sector='decor';delete mesh.userData.sectorSource;
   pieces.push(mesh)
  }
  // Freshly merged geometry is private, not in the shared primitive cache.
  g.remove(o);pieces.forEach(mesh=>g.add(mesh));geo.dispose()
 }
}
// Conservatively skip invisible static decoration in the *primary* camera draw
// only. A proof must come from a tighter world AABB frustum or actual fully
// opaque rectangular cover, never from a collision proxy, a guessed depth, or
// a previous frame. Cars, moving props, sprites, open/transparent roofs, replay,
// baked/live shadow views and mirrored wet-road captures are not culled here.
const occ102=(()=>{
 const data=new WeakMap(),skip=new Map(),frustum=new THREE.Frustum(),vp=new THREE.Matrix4();
 // AABB refinement was measured on actual match camera positions. True solid
 // cover requires separate measured savings; don't scan boxes in all maps.
 const aabbMaps=new Set(['ztown','bridge','grave','crater','kitchen']),coverMaps=new Set([]);
 let active=false,stats={map:'',candidates:0,occluders:0,faces:0,aabb:0,covered:0,calls:0,triangles:0,aabbCalls:0,aabbTriangles:0,coveredCalls:0,coveredTriangles:0,ms:0};
 const matSafe=m=>!!m&&m.visible!==false&&!m.transparent&&m.opacity===1&&!m.alphaTest&&!m.alphaMap&&!m.displacementMap&&!m.clippingPlanes?.length&&m.depthWrite!==false&&m.colorWrite!==false&&!m.polygonOffset&&!m.stencilWrite&&(m.side===THREE.FrontSide||m.side===THREE.DoubleSide)&&(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshBasicMaterial);
 function stable(g,o){let p=o;for(;p&&p!==g;p=p.parent){if(!p.visible||p.userData.keep||p.userData.anim)return false}return p===g}
 function pose(g,o){const chain=[];for(let p=o;p;p=p.parent){chain.push([p,p.parent,p.position.clone(),p.quaternion.clone(),p.scale.clone(),p.matrix.clone()]);if(p===g)break}return chain}
 const unchanged=chain=>chain.every(([o,parent,p,q,s,m])=>o.visible&&o.parent===parent&&o.position.equals(p)&&o.quaternion.equals(q)&&o.scale.equals(s)&&o.matrix.equals(m));
 const shaderSafe=m=>m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile||/^arenaMineral2(?:-asphalt101)?$/.test(m.customProgramCacheKey());
 const corners=b=>{const out=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])out.push(new THREE.Vector3(x,y,z));return out};
 const triCount=g=>Math.floor((g.index?.count||g.attributes.position.count)/3);
 // Validate the exact geometry of a full axis-aligned local box, rather than
 // pretending every mesh's bounding box is filled. A complete face consists of
 // two triangles sharing its diagonal, with correct outward winding.
 function solidBox(g){
  if(g.type!=='BoxGeometry'||g.attributes.position?.count!==24||g.index?.count!==36||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
  g.computeBoundingBox();const b=g.boundingBox,lo=b.min.toArray(),hi=b.max.toArray(),p=g.attributes.position,seen=Array.from({length:6},()=>[]);
  if(hi.some((v,i)=>!Number.isFinite(v)||v-lo[i]<.08))return false;
  const bits=[];
  for(let i=0;i<24;i++){let bit=0;for(let j=0;j<3;j++){const v=[p.getX(i),p.getY(i),p.getZ(i)][j];if(Math.abs(v-hi[j])<1e-5)bit|=1<<j;else if(Math.abs(v-lo[j])>1e-5)return false}bits.push(bit)}
  for(let i=0;i<36;i+=3){
   const ia=g.index.getX(i),ib=g.index.getX(i+1),ic=g.index.getX(i+2),a=bits[ia],b=bits[ib],c=bits[ic],same=(~((a^b)|(a^c)))&7;
   if(same!==1&&same!==2&&same!==4)return false;
   const axis=Math.log2(same),side=(a&same)?1:0;
   const A=new THREE.Vector3().fromBufferAttribute(p,ia),B=new THREE.Vector3().fromBufferAttribute(p,ib),C=new THREE.Vector3().fromBufferAttribute(p,ic);
   if(B.sub(A).cross(C.sub(A)).getComponent(axis)*(side?1:-1)<=0)return false;
   seen[axis*2+side].push([a,b,c])
  }
  return seen.every(list=>{if(list.length!==2)return false;const a=list[0],b=list[1],shared=a.filter(x=>b.includes(x));return new Set([...a,...b]).size===4&&shared.length===2&&[3,5,6].includes(shared[0]^shared[1])})
 }
 function collectSources(g){
  const key=Object.keys(mapGroups).find(k=>mapGroups[k]===g),audit=window.__auditOcclusion102===true;
  if(!audit&&!aabbMaps.has(key)&&!coverMaps.has(key))return;
  g.updateMatrixWorld(true);const sources=[];
  if(audit||coverMaps.has(key))g.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!stable(g,o)||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;
   const mats=Array.isArray(o.material)?o.material:[o.material],geo=o.geometry;
   if(!mats.every(m=>matSafe(m)&&m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile)||!solidBox(geo))return;
   if(Array.isArray(o.material)&&(geo.groups.length!==6||geo.groups.some(q=>q.count!==6||!mats[q.materialIndex])))return;
   const m=o.matrixWorld.clone(),e=m.elements,lo=geo.boundingBox.min.toArray(),hi=geo.boundingBox.max.toArray();
   const w=[0,1,2].map(j=>(hi[j]-lo[j])*Math.hypot(e[j*4],e[j*4+1],e[j*4+2])),area=Math.max(w[0]*w[1],w[0]*w[2],w[1]*w[2]);
   if(area<4||Math.min(...w)<.15||!Number.isFinite(m.determinant())||m.determinant()<=0)return;
   const inv=m.clone().invert(),faces=[];
   for(let axis=0;axis<3;axis++)for(let side=0;side<2;side++){
    const u=(axis+1)%3,v=(axis+2)%3,f=side?hi[axis]:lo[axis],pts=[];
    for(const a of [lo[u],hi[u]])for(const b of [lo[v],hi[v]]){const P=[0,0,0];P[axis]=f;P[u]=a;P[v]=b;pts.push(new THREE.Vector3(...P).applyMatrix4(m))}
    faces.push({axis,side,u,v,f,pts})
   }
   sources.push({source:o,m,inv,lo,hi,area,faces,chain:null})
  });
  // Largest solid cover first, measured in world space; limit startup memory
  // and work per frame. Small columns are often behind the top-down camera.
  sources.sort((a,b)=>b.area-a.area);sources.length=Math.min(48,sources.length);
  data.set(g,{sources,targets:[],world:g.matrixWorld.clone(),chain:pose(g,g),aabb:audit||aabbMaps.has(key),cover:audit||coverMaps.has(key)})
 }
 function collectTargets(g){
  const row=data.get(g);if(!row)return;
  g.updateMatrixWorld(true);
  for(const s of row.sources)if(!s.source.parent)s.source=null;else s.chain=pose(g,s.source); // merged source's triangles are intact, but don't retain its old mesh
  g.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||!o.frustumCulled||!stable(g,o)||o.layers.mask!==32||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;
   const geo=o.geometry,m=o.material;if(!geo||Array.isArray(m)||!matSafe(m)||!shaderSafe(m)||m.isMeshBasicMaterial||geo.morphAttributes?.position?.length||geo.drawRange.start!==0||geo.drawRange.count!==Infinity)return;
   const tris=triCount(geo);if(tris<120)return;
   geo.computeBoundingBox();const b=geo.boundingBox.clone().applyMatrix4(o.matrixWorld);
   if(b.isEmpty()||!Number.isFinite(b.min.x+b.min.y+b.min.z+b.max.x+b.max.y+b.max.z))return;
   // Expand all faces: protects against float rounding near silhouettes.
   b.expandByScalar(.035);
   geo.computeBoundingSphere();const sphere=geo.boundingSphere.clone().applyMatrix4(o.matrixWorld);
   row.targets.push({o,b,sphere,corners:corners(b),m:o.matrixWorld.clone(),geo,tris,chain:pose(g,o)})
  });
  row.targets.sort((a,b)=>b.tris-a.tris);
  row.targets.length=Math.min(row.targets.length,160)
 }
 const cLocal=new THREE.Vector3(),vTemp=new THREE.Vector3();
 function collectFaces(row){
  const out=[],c=cam.position;
  for(const s of row.sources){
   if(s.source&&(!unchanged(s.chain)||!s.source.matrixWorld.equals(s.m)||!(Array.isArray(s.source.material)?s.source.material:[s.source.material]).every(m=>matSafe(m)&&shaderSafe(m))))continue;
   cLocal.copy(c).applyMatrix4(s.inv);
   const C=cLocal.toArray(),l=s.lo,h=s.hi;
   for(const f of s.faces){
    const sign=f.side?1:-1,axis=f.axis;
    if((C[axis]-f.f)*sign<.08)continue;
    let x0=1,y0=1,x1=-1,y1=-1,good=true;
    for(const pt of f.pts){vTemp.copy(pt).applyMatrix4(cam.matrixWorldInverse);if(vTemp.z>-cam.near-.08||vTemp.z<-cam.far+.08){good=false;break}
     vTemp.applyMatrix4(cam.projectionMatrix);x0=Math.min(x0,vTemp.x);x1=Math.max(x1,vTemp.x);y0=Math.min(y0,vTemp.y);y1=Math.max(y1,vTemp.y)}
    if(!good)continue;
    const area=Math.max(0,Math.min(1,x1)-Math.max(-1,x0))*Math.max(0,Math.min(1,y1)-Math.max(-1,y0));
    if(area>.024)out.push({s,f,C,sign,x0,x1,y0,y1,area})
   }
  }
  out.sort((a,b)=>b.area-a.area);out.length=Math.min(12,out.length);return out
 }
 function covered(target,face){
  const {s,f,C,sign}=face,axis=f.axis,u=f.u,v=f.v,margin=.055;
  // All eight world-AABB vertices must be strictly behind the same solid face.
  // Their rays intersect one convex rectangle strictly inside its perimeter.
  // Perspective projection preserves convexity for points behind this plane;
  // hence every point of the AABB, and every enclosed triangle, is covered.
  const e=s.inv.elements;
  for(const p of target.corners){
   const x=p.x,y=p.y,z=p.z;
   const P=[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];
   if((P[axis]-f.f)*sign> -margin)return false;
   const t=(f.f-C[axis])/(P[axis]-C[axis]);
   if(!(t>0&&t<1))return false;
   const U=C[u]+(P[u]-C[u])*t,V=C[v]+(P[v]-C[v])*t;
   if(U<s.lo[u]+margin||U>s.hi[u]-margin||V<s.lo[v]+margin||V>s.hi[v]-margin)return false
  }
  return true
 }
 function draw(fn){
  skip.clear();active=false;
  const t=performance.now(),g=G&&mapGroups[G.map],row=g&&data.get(g);
  stats={map:G?.map||'',candidates:row?.targets.length||0,occluders:row?.sources.length||0,faces:0,aabb:0,covered:0,calls:0,triangles:0,aabbCalls:0,aabbTriangles:0,coveredCalls:0,coveredTriangles:0,ms:0};
  if(!row||!row.targets.length||!g.visible||!g.matrixWorld.equals(row.world)||!unchanged(row.chain)||RP.play||show.visible||window.__noOcclusion102||renderer.clippingPlanes?.length||renderer.localClippingEnabled)return fn();
  cam.updateMatrixWorld(true);
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
  const faces=row.cover&&row.sources.length?collectFaces(row):[];stats.faces=faces.length;
  for(const target of row.targets){
   const {o,b,tris,sphere}=target;
   if(!frustum.intersectsSphere(sphere))continue;
   if(!unchanged(target.chain)||!o.matrixWorld.equals(target.m)||o.geometry!==target.geo||!matSafe(o.material)||!shaderSafe(o.material))continue;
   if(row.aabb&&!frustum.intersectsBox(b)){skip.set(o,'aabb');stats.aabb++;continue}
   if(faces.length&&tris>=500&&faces.some(f=>covered(target,f))){skip.set(o,'covered');stats.covered++}
  }
  stats.ms=performance.now()-t;
  if(!skip.size)return fn();
  const native=renderer.renderBufferDirect;
  renderer.renderBufferDirect=function(camera,world,geo,mat,o,group){
   const why=active&&camera===cam&&world===scene&&skip.get(o);
   if(why){const tris=Math.floor((group?.count??geo.index?.count??geo.attributes.position.count)/3);stats.calls++;stats.triangles+=tris;stats[why+'Calls']++;stats[why+'Triangles']+=tris;return}
   return native.call(this,camera,world,geo,mat,o,group)
  };
  active=true;try{return fn()}finally{active=false;skip.clear();renderer.renderBufferDirect=native}
 }
 return {collectSources,collectTargets,draw,get stats(){return stats},get inventory(){return Object.fromEntries(Object.entries(mapGroups).map(([k,g])=>[k,{sources:data.get(g)?.sources.length||0,targets:data.get(g)?.targets.length||0}]))}}
})();

// static look of the zombie maps
// Race-only circuits: sample the same centreline for asphalt, rails, grid and timing gates.
const circuits={};
function buildCircuit(key,night,points){
 // Round the control polygon before offsetting rails so hairpins keep a full lane.
 for(let j=0;j<2;j++)points=points.flatMap(([x,z],i)=>{const [u,v]=points[(i+1)%points.length];return [.25,.75].map(t=>[x+t*(u-x),z+t*(v-z)])});
 const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)),true);
 const len=curve.getLength(),n=80,width=6.25;
 function sample(distance,lateral=0){
   const u=((distance/len-.061)%1+1)%1,p=curve.getPointAt(u),v=curve.getTangentAt(u);
   return [p.x+lateral*v.z,p.z-lateral*v.x,Math.atan2(v.x,v.z)]
 }
 const g=mapGroups[key]=new THREE.Group();scene.add(g);g.visible=false;
 const grid=i=>sample(-3-5.3*Math.floor(i/2)-(i%2)*.9,i%2?2.45:-2.45);
 const count=Math.ceil(len/11),gates=Array.from({length:count},(_,i)=>sample(len*(i+1)/count).slice(0,2));
 const walls=[],line=Array.from({length:n},(_,i)=>sample(len*i/n));
 circuits[key]={grid,gates,sample,len,walls,line,width};
 FEAT[key]={sc:0,obst:[],walls:[],tele:[],fire:[],ramps:[],pend:[]};
 LIGHTS[key]=night?[0x9ebcff,0x353461,.94,0x99aaff,.82]:[0xfff9ed,0x8f9781,.89,0xffedcc,1.1];
 FOGS[key]=night?0x201344:0xb8dbf5;GRADE[key]=night?[[.01,0,.06],[0,.02,.04]]:[[0,0,0],[.02,.01,0]];
 const tex=canvasTex(1536,1536,(c,w,h)=>{
   c.fillStyle=night?'#191932':'#537747';c.fillRect(0,0,w,h);
   c.translate(w/2,h/2);c.scale(w/104,h/104);
   c.lineJoin='round';c.beginPath();line.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath();
   for(const [a,b] of [[15,night?'#51369b':'#b99f77'],[12.4,night?'#60eaff':'#ffffff'],[11.9,night?'#343650':'#50535c']]){
     c.lineWidth=a;c.strokeStyle=b;c.stroke()
   }
   c.setLineDash([1.7,2.4]);c.lineWidth=.11;c.strokeStyle='#ffffff75';c.stroke();c.setLineDash([]);
   for(let i=0;i<8;i++){
     const [x,z,a]=grid(i);c.save();c.translate(x,z);c.rotate(-a);c.strokeStyle='#ffffffbd';c.lineWidth=.12;c.strokeRect(-1.6,-1.96,3.2,3.92);c.restore()
   }
   const [x,z,a]=sample(0);c.save();c.translate(x,z);c.rotate(-a);
   for(let i=-10;i<10;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#ffffff':'#131525';c.fillRect(.6*i,.6*j,.61,.61)}
   c.restore();
   for(let i=6;i<len-3;i+=10){
     const [x,z,a]=sample(i);c.save();c.translate(x,z);c.rotate(-a);c.strokeStyle=night?'#88faff':'#ffcf51';c.lineWidth=.24;
     c.beginPath();c.moveTo(-1,-.5);c.lineTo(0,.35);c.lineTo(1,-.5);c.stroke();c.restore()
   }
 });
  arenaSurfaces.set(key,tex);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(104,104).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:tex,roughness:.8,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:night?.34:.07}));
 floor.receiveShadow=floor.userData.keep=true;g.add(floor);
 const colors=(night?[0x20e5ff,0xff298e]:[0xff3820,0xfff8ea]).map(color=>new THREE.MeshBasicMaterial({color})),dark=std(0x25283d);
 const add=(m,x,y,z,w,h,d,a=0)=>{const o=new THREE.Mesh(box(w,h,d),m);o.position.set(x,y,z);o.rotation.y=a;g.add(o)};
 for(const s of [-1,1])for(let i=0;i<n;i++){
   const [x1,z1]=sample(i*len/n,s*width),[x2,z2]=sample((i+1)*len/n,s*width);
   const x=(x1+x2)/2,z=(z1+z2)/2,a=Math.atan2(x2-x1,z2-z1),l=Math.hypot(x2-x1,z2-z1);
   walls.push({x1,z1,x2,z2,r:.27,solid:1,on:true,rail:true});
   add(dark,x,.35,z,.51,.7,l+.13,a);add(colors[night?+(s>0):i%2],x,.76,z,.54,.15,l+.08,a);
   if(i%4===0){
     add(dark,x,1.16,z,.22,2.32,.22);add(colors[i%8?0:1],x,2.45,z,.34,.44,.34);
   }
 }
 for(let i=0;i<4;i++)for(let j=-5;j<=5;j++){
   const a=i*Math.PI/2,x=43*Math.sin(a)+j*7*Math.cos(a),z=43*Math.cos(a)-j*7*Math.sin(a);
   if(night){
     const h=5+((i*7+j*j*3)%10);add(dark,x,h/2,z,6,h,5,a);
     for(let k=2;k<h;k+=2)add(colors[(j+5+i)%2],x-2.53*Math.sin(a),k,z-2.53*Math.cos(a),4.8,.29,.12,a)
   }else{
     for(let k=0;k<4;k++)add(k%2?dark:colors[1],x+k*Math.sin(a),.5+k*.6,z+k*Math.cos(a),6.95,1,1,a);
     add(colors[0],x,4.6,z,6.98,.26,5,a);add(dark,x,2.3,z,.2,4.6,.2)
   }
 }
}
if(RACE_ENABLED)buildCircuit('sprint',false,[[4,-19],[20,-19],[31,-11],[32,8],[21,19],[0,19],[-21,19],[-32,8],[-31,-11],[-20,-19]]);
if(RACE_ENABLED)buildCircuit('afterdark',true,[[5,-28],[24,-27],[33,-15],[22,0],[32,16],[22,29],[3,24],[-10,9],[-27,15],[-34,-2],[-24,-24],[-10,-28]]);

// The churchyard. Keep stonework fixed when the playable boundary moves.
{
 const g=mapGroups.grave=new THREE.Group();scene.add(g);g.visible=false;
 const stone=std(0x8c9398,{roughness:.91}),cap=std(0xb4b5ac,{roughness:.83}),slate=std(0x424957,{roughness:.93}),earth=std(0x3c453b),bark=std(0x40393e),iron=std(0x26242e,{roughness:.75,metalness:.22}),oak=std(0x814636),brass=std(0xcb9153),feather=std(0x19162d);
 const lit=c=>new THREE.MeshBasicMaterial({color:c}),amber=lit(0xffcd6a),ice=lit(0x5ffadb),red=lit(0xff483a);
 const put=(p,m,x,y,z)=>{p.add(m);m.position.set(x,y,z);return m},
  group=(p,x,y,z)=>put(p,new THREE.Group(),x,y,z),
  mesh=(p,geo,m,x,y,z)=>put(p,new THREE.Mesh(geo,m),x,y,z),
  brick=(p,m,x,y,z,w,h,d)=>mesh(p,box(w,h,d),m,x,y,z),
  gem=new THREE.DodecahedronGeometry(1,0),
  oval=(p,m,x,y,z,w,h,d)=>{const a=mesh(p,gem,m,x,y,z);a.scale.set(w,h,d);return a},
  cross=(p,x,y,z,m)=>{brick(p,m,x,y+1.35,z,.37,2.7,.37);brick(p,m,x,y+1.83,z,1.76,.36,.38)};
 const lamps=[],torches=[],halo=glowMat(0xff6922);
 function lantern(x,z,h){
   brick(g,iron,x,h/2,z,.17,h,.17);brick(g,brass,x,h,z,.64,.14,.64);
   mesh(g,cyl(.46,.22,.46,7),iron,x,h+.26,z);
   mesh(g,cyl(.47,.47,.085,7),brass,x,h+.48,z);
   torches.push([x,h+.5,z]);
   put(g,new THREE.Sprite(halo),x,h+.42,z).scale.setScalar(2.9);lamps.push([x,z])
 }
 // Fire pits share the collision centres of the damaging flames.
 for(const [x,z,r] of ZD.grave.fire){
   for(let j=0;j<10;j++){const a=j*Math.PI/5;oval(g,j%2?stone:slate,x+Math.sin(a)*r,.14,z+Math.cos(a)*r,.39,.25,.37)}
   for(let j=0;j<3;j++){const log=mesh(g,cyl(.19,.21,r*1.7,7),bark,x,.21+j*.14,z);log.rotation.set(0,j*1.08,1.57,'YXZ')}
   torches.push([x,.45,z]);put(g,new THREE.Sprite(halo),x,.78,z).scale.setScalar(5)
 }
 const limb=cyl(.52,1,1,6),up=new THREE.Vector3(0,1,0);
 function tree(x,z,size,angle){
   const t=group(g,x,0,z);t.scale.setScalar(size);t.rotation.y=angle;
   const branch=(a,b,r)=>{const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),p=mesh(t,limb,bark,...a);
     p.position.addScaledVector(d,.5);p.scale.set(r,d.length()+.12,r);p.quaternion.setFromUnitVectors(up,d.normalize())};
   branch([0,0,0],[-.55,2.3,.28],.75);branch([-.55,2.3,.28],[.22,4,0],.49);
   branch([.22,4,0],[-.65,5.55,.2],.32);branch([-.65,5.55,.2],[-.3,7,-.26],.15);
   for(let i=0;i<5;i++){
     const a=i*2.39+.22*Math.sin(angle+i*1.6),c=Math.cos(a),s=Math.sin(a),y=(i%2?4:2.26)+.24*Math.sin(angle+i),u=[1.82*c,y+.67,1.82*s],v=[2.21*c,y+2,2.21*s];
     branch([0,.6,0],[1.55*c,.08,1.55*s],.32);
     branch(i%2?[.22,4,0]:[-.55,2.3,.28],u,.28);branch(u,v,.18);
     branch(v,[3.2*c-.4*s,y+2.55,3.2*s+.4*c],.105);
     branch(u,[2.93*c+.76*s,y+.85,2.93*s-.76*c],.105)
   }
 }
 // Tall tapered evergreens punctuate the leafless ash trees outside the fence.
 // Only exterior trees, with no collision/route changes inside the arena.
 const cypressDark=std(0x253b38,{roughness:1}),cypressTip=std(0x344c44,{roughness:.95});
 const cypressLeaf=new THREE.ConeGeometry(1,1,7);
 function cypress(x,z,H,angle){
  const a=group(g,x,0,z);a.rotation.y=angle;
  mesh(a,cyl(.14,.28,H*.72,6),bark,0,H*.36,0);
  for(let i=0;i<5;i++){const f=i/5,w=(1.68-i*.205)*(1+.12*Math.sin(angle+i));
   mesh(a,cypressLeaf,i%2?cypressDark:cypressTip,.10*Math.sin(angle+i),H*(.42+.134*i),.08*Math.cos(angle+i)).scale.set(w,H*(.62-.05*i),w*.72)
  }
 }
 function raven(p,x,y,z){
   const a=group(p,x,y,z);a.rotation.y=x<0?-1.1:1.1;
   for(const s of [-1,1])brick(a,iron,.12*s,.13,0,.06,.27,.08);
   oval(a,feather,0,.47,0,.32,.38,.54).rotation.x=.42;
   oval(a,iron,0,.82,.29,.26,.27,.28);
   brick(a,feather,0,.32,-.59,.37,.11,.66).rotation.x=-.26;
   mesh(a,cyl(0,.13,.43,5),slate,0,.8,.67).rotation.x=1.57;
   for(const s of [-1,1])oval(a,red,.21*s,.88,.4,.05,.05,.05)
 }
 const shape=new THREE.Shape();[[-.46,-1.34],[.46,-1.34],[.84,.64],[.55,1.34],[-.55,1.34],[-.84,.64]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 const coffin=new THREE.ExtrudeGeometry(shape,{depth:.53,bevelThickness:.05,bevelSize:.055,bevelSegments:1}).rotateX(-Math.PI/2);
 function burial(p,x,z,turn,scale){
   const a=group(p,x,.46,z);a.rotation.y=turn;a.scale.setScalar(scale);
   mesh(a,coffin,oak,0,0,0);mesh(a,coffin,brass,0,.5,0).scale.set(1.05,.17,1.05);
   mesh(a,coffin,oak,0,.6,0).scale.set(.98,.15,.98);
   brick(a,brass,0,.72,-.18,.13,.07,1.62);brick(a,brass,0,.72,-.52,.88,.07,.14);
   for(const s of [-1,1])for(const d of [-.54,.48])brick(a,brass,s*(.7-d*.18),.27,d,.16,.12,.43)
 }
 let index=0;
 const R=surfaceSeed('abbey:stone');
 function course(roof){
  const t=canvasTex(512,512,c=>{
   c.fillStyle=roof?'#151d25':'#333633';c.fillRect(0,0,512,512);
   const h=roof?32:48+16;
   for(let j=0;j<512/h;j++)for(let i=-1;i<8;i++){
    const w=roof?64:128,x=i*w+j%2*w*.5,y=j*h,v=(roof?56:119)+(R()*40|0);
    c.fillStyle=roof?'rgb('+v+','+(v+9)+','+(v+15)+')':'rgb('+(v+8)+','+(v+6)+','+(v-4)+')';
    c.fillRect(x+2,y+2,w-4,h-4);c.fillStyle='#efe4c044';c.fillRect(x+3,y+3,w-7,3);
    c.fillStyle='#0c191c69';c.fillRect(x+2,y+h-7,w-4,5)
   }
   for(let j=0;j<21000;j++){c.fillStyle=j%3?'#131a1833':'#d5c19842';c.fillRect(R()*512,R()*512,1+R()*4,1+R()*3)}
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(roof?2:1.55,roof?1.2:1.1);
  return new THREE.MeshStandardMaterial({map:t,roughness:roof?.5:.91,metalness:roof?.22:0})
 }
 const ashlar=course(false),tiles=course(true),basalt=std(0x363c41),verdigris=std(0x497169,{metalness:.3}),ivory=std(0xc5bd9d);
 const litGlass=lit(0xffbf65);
 const lid=new THREE.MeshStandardMaterial({roughness:.94,map:canvasTex(256,512,c=>{
  c.fillStyle='#959388';c.fillRect(0,0,256,512);
  for(let i=0;i<1300;i++){
   c.fillStyle=i%3?'#3f403319':'#ded4b516';c.beginPath();c.arc(R()*256,R()*512,R()*13,0,6.29);c.fill()
  }
  c.strokeStyle='#4b4d45';c.lineWidth=4;c.strokeRect(9,9,238,494);c.strokeRect(19,19,218,474);
  // Incised borders and lettering with a faint opposite-edge highlight.
  c.font='bold 27px Georgia, serif';c.textAlign='center';c.fillStyle='#cecbb3';c.fillText('IN MEMORIAM',129,74);
  c.fillStyle='#5e5e53';c.fillText('IN MEMORIAM',128,72);
  for(let j=0;j<3;j++){c.fillStyle='#56594d88';c.fillRect(61+j*6,385+j*15,134-j*12,2)}
  for(let i=0;i<5;i++){c.beginPath();let x=R()*256,y=R()*512;c.moveTo(x,y);
   for(let j=0;j<10;j++){x+=R()*32-11;y+=R()*29-7;c.lineTo(x,y)}c.lineWidth=1.6;c.stroke()}
  const lichen=surfaceSeed('abbey:lichen');
  for(let i=0;i<36;i++){
   const x=i%2?lichen()*34:256-lichen()*34,y=lichen()*512;
   for(let j=0;j<30;j++){
    c.fillStyle=['#525c3599','#87905288','#393e2f80'][j%3];
    c.beginPath();c.arc(x+lichen()*30-15,y+lichen()*46-23,1+lichen()*5,0,6.29);c.fill()
   }
  }
 })});
 function vigil(p,x,y,z){
  const a=group(p,x,y,z);
  for(let i=0;i<3;i++){
   const h=.14+R()*.24,u=(i-1)*.23,v=i===1?.13:0;
   mesh(a,cyl(.077,.098,h,7),ivory,u,h*.5,v);oval(a,litGlass,u,h+.076,v,.048,.12,.048)
  }
  put(a,new THREE.Sprite(halo),0,.38,0).scale.setScalar(1.1)
 }
 const arch=(p,x,y,z,r,m)=>{
  for(let i=0;i<11;i++){
   const a=(i+.5)*Math.PI/11;
   brick(p,i===5?ivory:m,x+Math.cos(a)*r,y+Math.sin(a)*r,z,r*.276,.28,.32).rotation.z=a-Math.PI/2
  }
 };
 function spire(p,x,y,z,s){
  brick(p,stone,x,y+.31*s,z,.6*s,.62*s,.6*s);
  mesh(p,cyl(.03,.46*s,1.26*s,4),verdigris,x,y+1.24*s,z).rotation.y=Math.PI/4;
  oval(p,brass,x,y+1.91*s,z,.1,.13,.1)
 }
 function chapel(p){
  brick(p,ashlar,0,2.1,0,6.45,3.55,6.1);
  for(const s of [-1,1]){
   brick(p,cap,0,3.78,s*3.1,6.95,.27,.39);
   brick(p,tiles,s*1.82,5.04,0,4.59,.31,7.23).rotation.z=-s*.64;
   for(const z of [-3.46,-1.7,0,1.7,3.46])brick(p,verdigris,s*1.81,5.19,z,4.62,.135,.105).rotation.z=-s*.64;
   for(const z of [-2.84,0,2.84]){
    const x=3.36*s;brick(p,stone,x,2.05,z,.46,3.58,.65);
    brick(p,basalt,x,.77,z,.73,.92,.89);brick(p,cap,x,3.7,z,.72,.24,.89);
    spire(p,x,3.81,z,.79)
   }
   for(const z of [-1.46,1.46]){
    brick(p,iron,s*3.24,2.14,z,.1,2.18,1.24);
    for(let i=-1;i<=1;i++)brick(p,litGlass,s*3.3,2.16,z+.32*i,.08,1.62-.34*Math.abs(i),.18)
   }
   const ped=new THREE.Shape();ped.moveTo(-3.23,0);ped.lineTo(3.23,0);ped.lineTo(0,2.48);ped.closePath();
   const face=mesh(p,new THREE.ShapeGeometry(ped),stone,0,3.83,s*3.06);if(s<0)face.rotation.y=Math.PI;
   mesh(p,cyl(.69,.69,.15,18),iron,0,4.59,s*3.13).rotation.x=1.57;
   mesh(p,cyl(.52,.52,.16,18),litGlass,0,4.59,s*3.17).rotation.x=1.57;
   for(let i=0;i<4;i++)brick(p,iron,0,4.59,s*3.28,.074,1.1,.07).rotation.z=i*.785;
   brick(p,cap,s*1.29,1.56,3.16,.33,2.32,.42)
  }
  brick(p,verdigris,0,6.47,0,.32,.25,7.46);
  cross(p,0,6.34,-.6,ivory);
  brick(p,iron,0,1.39,3.13,2.44,2.06,.12);
  mesh(p,cyl(1.17,1.17,.14,18),iron,0,2.26,3.14).rotation.x=1.57;
  arch(p,0,2.27,3.24,1.29,cap);
  for(let i=-4;i<=4;i++)brick(p,ice,i*.242,1.7,3.23,.057,2.11-.052*i*i,.06);
  for(let j=0;j<3;j++)brick(p,j%2?stone:cap,0,.41+j*.11,3.89-j*.29,3.85-.24*j,.2,.39);
 }
 function tower(p){
  brick(p,ashlar,0,1.41,0,5.8,2.25,5.8);brick(p,cap,0,2.6,0,6.29,.34,6.29);
  for(const x of [-2.21,2.21])for(const z of [-2.21,2.21]){
   brick(p,stone,x,3.94,z,.69,2.72,.69);brick(p,cap,x,4.99,z,.91,.29,.91);spire(p,x,5.55,z,.83)
  }
  mesh(p,cyl(.81,1.29,1.65,16),brass,0,4.23,0);mesh(p,cyl(1.46,1.62,.31,16),brass,0,3.36,0);
  oval(p,iron,0,3.05,0,.36,.36,.36);
  brick(p,slate,0,5.36,0,5.98,.37,5.98);
  mesh(p,cyl(.45,4.36,2.73,4),verdigris,0,6.9,0).rotation.y=.7854;
  for(let i=0;i<4;i++){
   const q=group(p,0,0,0);q.rotation.y=i*1.5708;
   mesh(q,cyl(.92,.92,.1,24),iron,0,1.44,2.94).rotation.x=1.57;
   mesh(q,cyl(.81,.81,.11,24),litGlass,0,1.44,3).rotation.x=1.57;
   for(let j=0;j<12;j++){const a=j*Math.PI/6;brick(q,iron,.68*Math.sin(a),1.44+.68*Math.cos(a),3.08,.06,.17,.052).rotation.z=-a}
   brick(q,iron,.13,1.69,3.1,.08,.67,.06).rotation.z=-.49;brick(q,iron,-.16,1.48,3.1,.46,.085,.06)
  }
  spire(p,0,8.17,0,.57)
 }
 function headstone(p,x,z,i){
  const a=group(p,x,.32,z);a.rotation.z=(R()-.5)*.24;a.rotation.y=(R()-.5)*.24;
  const h=1.02+R()*.65;
  brick(a,basalt,0,.13,0,1.43,.25,.69);brick(a,stone,0,h*.5,0,1.05,h,.38);
  if(i%3)mesh(a,cyl(.525,.525,.38,16),stone,0,h,0).rotation.x=1.57;
  else brick(a,cap,0,h,0,1.2,.23,.49);
  brick(a,basalt,0,h-.16,.21,.095,.64,.04);brick(a,basalt,0,h-.04,.21,.47,.09,.04);
  // Contrasting recessed tablet and fine engraved name-lines.
  brick(a,cap,0,.53,.215,.64,.51,.025);
  for(let k=0;k<3;k++)brick(a,slate,0,.42+.12*k,.21,.52+.07*k,.046,.042);
  brick(a,ashlar,0,.09,1.19,1.29,.18,2);
  for(const d of [-.22,0,.22])oval(a,d?ivory:brass,.15+d,.33,1.66,.11,.14,.12)
 }
 for(const [x,z,w,d,,type] of ZD.grave.rects){
  const p=group(g,x,-.31,z);index++;
  // The retaining stones sit entirely within the existing solid rectangle,
  // making each previously invisible plot edge read as a physical obstacle.
  // No new colliders, footprints, heights for physics or route changes.
  for(const s of [-1,1]){
   brick(g,slate,x,.18,z+s*(d-.145),2*w-.28,.36,.25);
   brick(g,cap,x,.39,z+s*(d-.165),2*w-.28,.085,.29);
   brick(g,slate,x+s*(w-.145),.18,z,.25,.36,2*d-.54);
   brick(g,stone,x+s*(w-.165),.39,z,.29,.085,2*d-.54);
   for(const t of [-1,1]){brick(g,stone,x+s*(w-.32),.25,z+t*(d-.32),.46,.5,.46);
    brick(g,cap,x+s*(w-.32),.53,z+t*(d-.32),.49,.08,.49)}
  }
  if(type!=='vault')lantern(x-Math.sign(x)*(w-.31),z-Math.sign(z)*(d-.31),2.1);
  if(z>0)p.rotation.y=Math.PI;
  if(type==='chapel'){chapel(p);vigil(p,-1.44,.88,3.29);vigil(p,1.44,.88,3.29)}
  else if(type==='bell')tower(p);
  else if(type==='obelisk'){
   for(let j=0;j<3;j++)brick(p,j===1?stone:slate,0,.51+j*.37,0,2.97-j*.49,.38,2.97-j*.49);
   mesh(p,cyl(.52,1.14,3.47,4),stone,0,3.34,0).rotation.y=.785;
   mesh(p,cyl(.01,.65,.96,4),brass,0,5.49,0).rotation.y=.785;
   for(const s of [-1,1])brick(p,ice,0,3.28,.64*s,.13,2.37,.11).rotation.x=-s*.13;
   raven(p,.72,1.49,.72)
  }else{
   if(d>w)p.rotation.y+=Math.PI/2;
   const L=Math.max(w,d),D=Math.min(w,d);
   if(type==='grove'){
    tree(x,z,.81+R()*.23,index*2.39);
    for(const s of [-1,1])for(let j=0;j<2;j++)headstone(p,s*(1.68+1.76*j),-1.42+R()*.54,index+j);
    cross(p,-.8,.29,-1.8,cap);raven(p,-.8,2.99,-1.8)
   }else if(type==='vault'){
    const count=L<3?2:3;
    for(let j=0;j<count;j++){
     const a=group(p,(j-(count-1)*.5)*2*(L-.28)/count,.29,0);a.scale.z=D/2.5;
     a.rotation.y=.048*Math.sin(index+j);a.scale.y=.74+.25*R();
     brick(a,ashlar,0,.43,0,1.56,.86,3.99);brick(a,basalt,0,.89,0,1.7,.095,4.13);brick(a,lid,0,1.01,0,1.72,.17,4.21);
     for(const s of [-1,1])for(const t of [-1,1])mesh(a,cyl(.06,.06,.06,7),brass,s*.69,1.11,t*1.86);
     if(j===0)vigil(a,.05,1.1,1.62);

     brick(a,slate,0,1.139,0,.21,.12,2.69);brick(a,slate,0,1.139,-.51,1.18,.12,.19)
    }
   }else{
    const n=Math.floor(L*1.05);
    for(let j=0;j<=n;j++){
     const u=(2*j/n-1)*(L-.55),h=.89+R()**2*2.52;
     brick(p,ashlar,u,.31+h*.5,-.35,(2*L-1)/n-.08,h,1.17);
     brick(p,cap,u,h+.33,-.35,(2*L-1)/n,.17,1.28);

     oval(p,stone,u,.48,.69,.53,.34,.45).rotation.z=R()
    }
    if(L>4)burial(p,.06,1.06,1.57,.79);
    vigil(p,-L+.7,.35,.97)
   }
  }

 }

 // Plant in world coordinates so rotated masonry never rotates its bed.
 const verge=[],sow=surfaceSeed('abbey:verge');
 {
  const pos=[],rgb=[],root=new THREE.Color(0x302d1b);
  const tips=[0x92934e,0x697f42,0xb5a267,0x859752,0x526638].map(v=>new THREE.Color(v));
  for(const [x,z,w,d] of ZD.grave.rects){
   for(let j=0;j<9*(w+d);j++){
    const side=sow()*(w+d)<w,s=sow()<.5?-1:1,t=sow()*2-1;
    const corner=Math.max(0,Math.abs(t)*(side?w:d)-(side?w:d)+1.15);
    const inset=.15+sow()*.53+.48*corner*corner;
    const X=x+(side?t*(w-.24):s*(w-inset)),Z=z+(side?s*(d-inset):t*(d-.24));
    const size=.14+sow()**2*.26;
    verge.push([X,Z,size]);
    for(let i=0;i<8;i++){
     const a=sow()*6.283,b=.027+sow()*.033,h=size*(.5+sow()*.75);
     const u=Math.cos(a),v=Math.sin(a),px=X+u*sow()*.13,pz=Z+v*sow()*.13;
     const tip=tips[sow()*tips.length|0];
     pos.push(px-v*b,.01,pz+u*b,px+v*b,.01,pz-u*b,px+u*h*.68,h,pz+v*h*.68);
     rgb.push(root.r,root.g,root.b,root.r,root.g,root.b,tip.r,tip.g,tip.b)
    }
   }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  mesh(g,geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),0,0,0).userData.keep=true
 }

 for(let k=0;k<4;k++){
   const a=k*Math.PI/2,p=group(g,0,0,0);p.rotation.y=a;
   brick(p,stone,0,.46,GH-.24,2*GH,.92,.62);
   for(let i=0;i<2;i++)brick(p,iron,0,1.25+i*.88,GH-.24,2*GH,.13,.16);
   for(let j=-43;j<44;j++){
     brick(p,iron,j,1.68,GH-.24,.085,1.69,.085);mesh(p,cyl(.01,.17,.42,4),iron,j,2.65,GH-.24);
     if(j%8===0){
       brick(p,slate,j,1.53,GH-.24,.8,3.06,.82);
       lantern(Math.cos(a)*j+Math.sin(a)*(GH-.24),Math.cos(a)*(GH-.24)-Math.sin(a)*j,3.1)
     }
   }
   for(let i=-40;i<=40;i+=8){
     const X=i*Math.cos(a)+47*Math.sin(a),Z=47*Math.cos(a)-i*Math.sin(a);
     if((i/8+5)%3===1)cypress(X,Z,9.3+1.5*Math.cos(i),i+a);
     else tree(X,Z,1.2+.22*Math.sin(i),i+a)
   }
   // A farther, sparse silhouette line gives the abbey a layered horizon.
   for(let i=-35;i<=35;i+=14)cypress(i*Math.cos(a)+55*Math.sin(a),55*Math.cos(a)-i*Math.sin(a),11.1+2*Math.cos(i*.73+a),i+a)
 }
 // Bake a worn flagstone network and the moss-filled joints into one texture.
 const surface=canvasTex(2048,2048,(c,w,h)=>{
  const R=surfaceSeed('abbey:flagstones'),u=w/(GH*2);
  c.save();c.translate(w/2,h/2);c.scale(u,u);
  const disc=(x,z,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,z,r,0,6.284);c.fill()};
  const path=(pts,size,col)=>{
   c.lineWidth=size;c.strokeStyle=col;c.beginPath();for(const [x,z] of pts)c.lineTo(x,z);c.stroke()
  };
  c.lineCap=c.lineJoin='round';
  c.fillStyle='#353232';c.fillRect(-44,-44,88,88);
  for(let j=0;j<110;j++){
   const z=j*.82-44;
   for(let x=-46+R();x<44;){
    const l=.81+R()*.95,b=z+.025,t=R()*.11+.035;
    const X=x+l*.5,Z=b+.38,main=Math.min(Math.abs(X),Math.abs(Z))<3.12,
      ring=Math.min(Math.abs(Math.abs(X)-39.5),Math.abs(Math.abs(Z)-39.5))<2.32;
    // Polished processional lanes and the perimeter bypass stand out from
    // colder, rougher back alleys. Bed artwork is layered over these strokes.
    const v=(main||ring?108:75)+(R()*38|0);
    c.beginPath();c.moveTo(x+t,b);c.lineTo(x+l-.13,b+.03*R());c.lineTo(x+l-.05,b+t);c.lineTo(x+l-.06,b+.67);c.lineTo(x+l-.14,b+.75);c.lineTo(x+.09,b+.75);c.lineTo(x,b+.64);c.lineTo(x,b+t);c.closePath();
    c.fillStyle=main||ring?'rgb('+(v+5)+','+(v+4)+','+(v-8)+')':'rgb('+(v-5)+','+(v+2)+','+(v+4+(j%3)*2)+')';c.fill();
    c.strokeStyle='#26242796';c.lineWidth=.043;c.stroke();
    path([[x+.05,b+.57],[x+.05,b+t],[x+t,b+.055],[x+l-.17,b+.055]],.041,'#ded4b878');
    if(R()<.11)path([[x+l*.42,b],[x+l*.55,b+.21],[x+l*.36,b+.38],[x+l*.49,b+.75]],.054,'#3537339e');
    x+=l
   }
  }
  // Processional lanes are real open routes: the cross heads towards the
  // existing centre plaza, while edge paving leads to existing red portals.
  // Subtle twin cobblestone seams, not paint across collision plots.
  for(const s of [-1,1]){
   for(const q of [-3.02,3.02]){
    path([[q,s*8.15],[q,s*42]],.19,'#22282cbd');
    path([[s*8.15,q],[s*42,q]],.19,'#22282cbd');
    path([[q+s*.075,s*8.15],[q+s*.075,s*42]],.055,'#b3a48691');
    path([[s*8.15,q+s*.075],[s*42,q+s*.075]],.055,'#b3a48691')
   }
   for(const q of [37.08,41.92]){
    path([[-q,s*q],[q,s*q]],.22,'#363d3bd0');path([[s*q,-q],[s*q,q]],.22,'#363d3bd0');
    path([[-q,s*(q-.10)],[q,s*(q-.10)]],.055,'#b3a48699');
    path([[s*(q-.10),-q],[s*(q-.10),q]],.055,'#b3a48699')
   }
  }
  // Small mosaics follow the deterministic skeleton footpaths, outside plot
  // boundaries. They form entry/exit cues rather than an artificial road.
  for(const [a,b,d,e] of churchWalk)for(const side of [-1,1]){
   const dx=d-a,dz=e-b,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
   for(let i=0;i<=Math.floor(len/2.2);i++){const u=(i+.45)*2.2/len;if(u>=1)continue;
    const X=side*(a+dx*u),Z=side*(b+dz*u);
    if(ZD.grave.rects.some(([x,z,w,d])=>Math.abs(X-x)<w+.44&&Math.abs(Z-z)<d+.44))continue;
    path([[X-.23*nx,Z-.23*nz],[X+.23*nx,Z+.23*nz]],.13,'#b09a7368')
   }
  }
  // Keep garden edges coincident with the retaining stone and collision rectangle.
  for(const [x,z,w,d] of ZD.grave.rects){
   const radius=.45;
   function bed(pad){
    const l=x-w-pad,r=x+w+pad,t=z-d-pad,b=z+d+pad,a=radius+pad;
    c.beginPath();c.moveTo(l+a,t);c.arcTo(r,t,r,b,a);c.arcTo(r,b,l,b,a);
    c.arcTo(l,b,l,t,a);c.arcTo(l,t,r,t,a);c.closePath()
   }
   c.save();
   for(let j=8;j>=0;j--){
    bed(.07+j*.072);c.fillStyle=j>3?'#4436242e':'#43372868';c.fill()
   }
   bed(.04);c.fillStyle='#48543e';c.fill();c.clip();
   for(let k=0;k<32*w*d;k++){
    const X=x+(2*R()-1)*w,Z=z+(2*R()-1)*d;
    disc(X,Z,.05+R()**3*.62,['#2527164a','#9381422c','#28392252','#84895232'][k%4]);
    path([[X,Z],[X+R()*.17-.08,Z-R()*.17]],.046,'#96995173')
   }
   c.restore()
  }
  for(const [x,z,r] of verge){
   disc(x,z,r*.72,'#22231755');
   for(let k=0;k<10;k++){
    const X=x+(R()-R())*.46,Z=z+(R()-R())*.46;
    disc(X,Z,.037+R()*.081,['#322c258b','#74634293','#60692f8b','#292b2380'][k%4]);
    path([[X,Z],[X+R()*.19-.095,Z-.04-R()*.12]],.046,'#a09c5699')
   }
   if(R()<.12){
    disc(x+.03,z+.04,.105,'#20191599');disc(x,z,.09,'#6b6458');disc(x-.03,z-.03,.048,'#9b9481')
   }
  }
  // Concentric stone courses, brass compass inlay and eight worn spokes.
  disc(0,0,8.35,'#312f2d');
  for(let j=1;j<=9;j++){
   const n=j*6;
   for(let i=0;i<n;i++){
    const a=6.283185*(i+j*.35)/n;c.beginPath();c.arc(0,0,j*.9-.4,a+.009,a+6.283185/n);
    c.lineWidth=.84;c.strokeStyle=['#7a7467','#666666','#797b74','#565b59'][R()*4|0];c.stroke()
   }
  }
  for(const r of [2.4,6.7,8.12]){c.beginPath();c.arc(0,0,r,0,6.29);c.strokeStyle='#c9a564';c.lineWidth=.14;c.stroke()}
  for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(-.78,1);c.lineTo(0,i%2?7.25:5);c.lineTo(.78,1);c.fillStyle='#35383c';c.fill();c.strokeStyle='#b79860';c.lineWidth=.11;c.stroke()}
  disc(0,0,1.23,'#a58856');disc(0,0,1,'#363e42');
  for(let i=0;i<18000;i++)disc(R()*88-44,R()*88-44,.06+R()**4*.66,i%2?'#29261628':'#b8b59718');
  for(const [x,z,w,d] of ZD.grave.rects){

   for(let i=0;i<32;i++){
    const a=R()*6.28,b=.79+R()*.27,dx=x+Math.cos(a)*w*b,dz=z+Math.sin(a)*d*b;
    c.fillStyle=['#b0783dcc','#856233cc','#c69b52ab','#556233da'][i%4];c.beginPath();c.ellipse(dx,dz,.056+R()*.083,.042,R()*3,0,7);c.fill()
   }
  }
  c.restore()
 });

 const pools=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#000';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
   const glow=(x,z,r,core,mid)=>{
    const u=(x+GH)*w/(GH*2),v=(z+GH)*h/(GH*2),q=c.createRadialGradient(u,v,0,u,v,r);
    q.addColorStop(0,core);q.addColorStop(.48,mid);q.addColorStop(1,'#000');c.fillStyle=q;c.fillRect(u-r,v-r,2*r,2*r)
   };
   for(const [x,z] of lamps)glow(x,z,38,'#d78b47','#4c281d');
   for(const [x,z,r] of ZD.grave.fire)glow(x,z,34+r*4,'#e17732','#54291b');
   // Faint blue moon wash under central inlay, warm lanterns on its approaches.
   glow(0,0,46,'#63798a','#303d4d');
 });
  arenaSurfaces.set('grave',surface);
 const mat=g.userData.street=new THREE.MeshStandardMaterial({map:surface,emissive:0xffffff,emissiveMap:pools,roughness:.74});mat.userData.base=1;
 const top=mesh(g,new THREE.PlaneGeometry(GH*2,GH*2).rotateX(-Math.PI/2),mat,0,0,0);top.userData.keep=top.receiveShadow=true;
 brick(g,earth,0,-.7,0,148,1,148);
 // Animate one rig per walker but batch bones, sockets and eyes across the whole cemetery.
 const walkers=[],bats=[],rig=new THREE.Group(),bone=lit(0xc3bba4),hole=lit(0x191727);
 const flames=[],tip=cyl(.025,.35,1,6).translate(0,.5,0),orange=lit(0xff491a),gold=lit(0xffe684);
 for(const [x,y,z] of torches){
   const flame=group(rig,x,y,z);flames.push(flame);
   for(const s of [-1,1])mesh(flame,tip,orange,s*.15,0,0).rotation.z=s*.24;
   mesh(flame,tip,gold,0,0,0).scale.set(.8,1.24,.8);
   for(let j=0;j<2;j++)brick(flame,gold,0,1,0,.065,.09,.065)
 }
 for(let i=0;i<GRAVE_COUNT;i++){
   const b=group(rig,0,0,0),legs=[],arms=[];
   brick(b,bone,0,1.22,0,.12,.76,.14);brick(b,bone,0,.93,0,.48,.19,.27);
   for(let j=0;j<4;j++)brick(b,bone,0,1.24+j*.13,0,.5+j*.066,.078,.32);
   oval(b,bone,0,2,0,.35,.36,.33);brick(b,bone,0,1.8,.12,.41,.29,.41);
   for(const s of [-1,1]){
     oval(b,hole,s*.136,2,.259,.095,.105,.086);oval(b,red,s*.136,2,.337,.056,.06,.05);
     const l=group(b,s*.16,.92,0),a=group(b,s*.39,1.63,0);legs.push(l);arms.push(a);
     brick(l,bone,0,-.22,.04,.13,.48,.14);brick(l,bone,0,-.62,0,.1,.42,.13).rotation.x=.22;
     brick(l,bone,0,-.82,.066,.16,.13,.31);
     brick(a,bone,0,-.22,0,.12,.49,.12);brick(a,bone,0,-.53,.22,.11,.12,.55);
     brick(a,bone,0,-.54,.5,.18,.16,.18)
   }
   walkers.push({b,legs,arms})
 }
 const wing=new THREE.Shape();wing.moveTo(0,0);wing.lineTo(.55,.53);wing.lineTo(1.34,.27);
 wing.quadraticCurveTo(.85,.21,.8,-.19);wing.quadraticCurveTo(.46,.02,.32,-.4);wing.lineTo(0,-.21);
 const membrane=new THREE.ShapeGeometry(wing).rotateX(-Math.PI/2),leather=lit(0x1a1025);leather.side=THREE.DoubleSide;
 for(let i=0;i<14;i++){
   const b=group(rig,0,0,0),w=[];oval(b,leather,0,0,0,.18,.19,.39);
   for(const s of [-1,1]){
     const m=mesh(b,membrane,leather,0,0,0);m.scale.x=s;w.push(m);
     mesh(b,cyl(0,.1,.32,4),leather,.11*s,.14,-.24)
   }
   bats.push({b,w})
 }
 const batches=[];
 rig.traverse(o=>{if(!o.isMesh)return;let a=batches.find(a=>a.geo===o.geometry&&a.mat===o.material);
   if(!a){a={geo:o.geometry,mat:o.material,parts:[]};batches.push(a)}a.parts.push(o)});
 for(const a of batches){const m=a.m=new THREE.InstancedMesh(a.geo,a.mat,a.parts.length);m.frustumCulled=false;m.userData.keep=true;g.add(m)}
 // Low drifting fog is textured horizontal geometry, not camera-facing
 // discs that obscure cars. Its 18 wisps replace 26 separate sprite draws
 // with one instanced draw. All move below the chassis/roof and never cast.
 const mistR=surfaceSeed('abbey:groundfog114');
 const mistTex=canvasTex(128,64,(c,w,h)=>{
  const img=c.createImageData(w,h),p=img.data;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=(i+.5)/w*2-1,y=(j+.5)/h*2-1,fade=Math.max(0,1-x*x)**1.8*Math.max(0,1-y*y)**3.6,
     drift=.63+.22*Math.sin(9*x+3*y)+.12*Math.cos(17*x-7*y)+.06*Math.sin(27*x+13*y),
     v=Math.max(0,Math.min(1,fade*drift)),k=(j*w+i)*4;
   p[k]=194;p[k+1]=211;p[k+2]=221;p[k+3]=Math.round(235*v)
  }c.putImageData(img,0,0)
 });
 const mistMat=new THREE.MeshBasicMaterial({map:mistTex,color:0xa8becd,opacity:.31,transparent:true,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const mistN=18,mistMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),mistMat,mistN),mistPose=new THREE.Object3D();
 mistMesh.name='abbey-ground-mist114';mistMesh.frustumCulled=false;mistMesh.renderOrder=-1;mistMesh.userData.keep=true;mistMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.add(mistMesh);
 const mist=Array.from({length:mistN},(_,i)=>({x:36*Math.sin(i*4.12),z:38*Math.cos(i*2.27),w:16+mistR()*8,d:6+mistR()*5,a:mistR()*Math.PI,phase:mistR()*6.28}));
 let mistTick=-Infinity;
 function updateMist(t){
  const n=save.det===0?10:mistN;
  if(t>=mistTick&&t<mistTick+1/15&&mistMesh.count===n)return;mistTick=t;mistMesh.count=n;
  for(let i=0;i<n;i++){const q=mist[i],u=t*.17+q.phase;
   mistPose.position.set(q.x+4.4*Math.sin(u),.14+.09*(i%3)+.025*Math.cos(u),q.z+2.7*Math.cos(u*.77));
   mistPose.rotation.y=q.a+.13*Math.cos(u*.81);mistPose.scale.set(q.w,1,q.d);mistPose.updateMatrix();mistMesh.setMatrixAt(i,mistPose.matrix)
  }mistMesh.instanceMatrix.needsUpdate=true
 }
 updateMist(0);
 const boundary=group(g,0,0,0);boundary.userData.keep=true;
 const veil=canvasTex(8,128,(c,w,h)=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,'rgba(137,44,246,0)');a.addColorStop(.9,'rgba(182,46,242,.5)');a.addColorStop(1,'#ffb0fc');c.fillStyle=a;c.fillRect(0,0,w,h)});
 const curtain=new THREE.MeshBasicMaterial({map:veil,side:THREE.DoubleSide,transparent:true,depthWrite:false});
 const stripe=lit(0xff83e7),danger=new THREE.MeshBasicMaterial({color:0x591571,transparent:true,opacity:.46,depthWrite:false});
 const edges=[];
 for(let i=0;i<4;i++){const a=group(boundary,0,0,0);a.rotation.y=i*Math.PI/2;
   const side=group(a,0,0,0);edges.push(side);
   mesh(side,new THREE.PlaneGeometry(2,3.8),curtain,0,1.9,0);
   brick(side,stripe,0,.085,0,2,.08,.19);
   mesh(side,new THREE.PlaneGeometry(2,GH).rotateX(-Math.PI/2),danger,0,.065,GH/2)
 }
 mapAnim.push(t=>{
   if(!g.visible)return;
   const active=MP?.map==='grave',k=active?MP.k:1;boundary.visible=k<.999;
   const clock=active?G.T:t;
   flames.forEach((f,i)=>{
     const phase=t*7+i*2.77;
     f.scale.y=1.14+.24*Math.sin(phase)+.12*Math.cos(phase*2.3);
     f.rotation.z=.14*Math.sin(phase*.8);f.rotation.y=t*1.4+i;
     for(let j=0;j<2;j++){const u=(t*1.3+i*.37+j*.5)%1;
       f.children[3+j].position.set(.25*Math.sin(phase+j),.8+1.6*u,.24*Math.cos(phase));f.children[3+j].scale.setScalar(1-u)}
   });
   for(const e of edges){e.position.z=GH*k;e.scale.x=GH*k}
   walkers.forEach(({b,legs,arms},i)=>{
     const q=active?MP.walkers[i]:null,s=Math.sin(clock*5+i);
     const h=q||gravePath(i,clock,{});
     const left=(q?.until||0)-clock,rise=q?.until?clamp(-left/.6,0,1):1;
     b.scale.setScalar(left>0||mapEdge('grave',k,h.x,h.z)<.35?0:1);
     b.position.set(h.x,.07+.065*Math.abs(s)-2.5*(1-rise),h.z);
     b.rotation.y=h.a;
     legs[0].rotation.x=.57*s;legs[1].rotation.x=-.57*s;arms[0].rotation.x=.46*s-.28;arms[1].rotation.x=-.46*s-.28
   });
   bats.forEach(({b,w},i)=>{const p=t*(.48+i%3*.08)+i*2.39,r=6+i%4*2;
     b.position.set(21*Math.sin(i*1.7)+r*Math.sin(p),5.2+1.23*Math.sin(p*3),22*Math.cos(i*1.7)+r*Math.cos(p));
     b.rotation.y=p-Math.PI/2;b.rotation.z=.24*Math.sin(p);w[0].rotation.z=Math.sin(t*13+i)*.89;w[1].rotation.z=-w[0].rotation.z});
   rig.updateMatrixWorld(true);
   for(const {m,parts} of batches){for(let i=0;i<parts.length;i++)m.setMatrixAt(i,parts[i].matrixWorld);m.instanceMatrix.needsUpdate=true}
   halo.opacity=.79+.08*Math.sin(7*t)+.06*Math.sin(13*t)
 });
 mapAnim.push(decorAfterCamera(t=>{
   if(!g.visible)return;
   updateMist(t)
 },g))
}

// Dead City 110 — a new city, not a reskin of the old repeated roof tiles.
// The plan in ZD drives both the road artwork and collision map.
function buildDeadCity110(g,f){
 const H=58,R=surfaceSeed('deadcity110-boulevard'),P=2048;
 const roadSegments=TOWN_ROAD_SEGS110,plots=TOWN_PLOTS110;
 const ground=canvasTex(P,P,c=>{
   const scale=P/116; c.fillStyle='#504c43';c.fillRect(0,0,P,P);c.save();c.translate(P/2,P/2);c.scale(scale,scale);
   const rect=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x-w/2,z-d/2,w,d)};
   const path=(x,z,a,b,w,color)=>{c.lineWidth=w;c.strokeStyle=color;c.lineCap='butt';c.beginPath();c.moveTo(x,z);c.lineTo(a,b);c.stroke()};
   // Parcels below the street union. Nothing can paint over the asphalt by accident.
   for(const [x,z,w,d,k] of plots){rect(x,z,w,d,k);for(let n=0;n<100;n++){let px=x+(R()-.5)*w,pz=z+(R()-.5)*d;c.fillStyle=['#536d5055','#786b5355','#34483a55'][n%3];c.beginPath();c.ellipse(px,pz,.4+R()*2,.2+R()*.7,R()*3,0,6.29);c.fill()}}
   for(const [x,z,hw,hd] of f.rects){
     rect(x,z,hw*2+1.25,hd*2+1.25,'#91877a');rect(x,z,hw*2+.18,hd*2+.18,'#57534e');
     for(let u=-hw-.55;u<hw+.6;u+=.8){path(x+u,z-hd-.55,x+u,z-hd,.06,'#5d5a50');path(x+u,z+hd,x+u,z+hd+.55,.06,'#5d5a50')}
   }
   const circle=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()};
   // Union layers: first all pavements, then curbs, then all travelled surfaces.
   // Shared round caps/joins guarantee that no curbs cut across intersections.
   const network=(delta,color)=>{
     c.strokeStyle=color;c.lineCap='butt';c.lineJoin='round';
     for(const q of TOWN_ROADS110){c.beginPath();c.moveTo(...q.pts[0]);for(const pt of q.pts.slice(1))c.lineTo(...pt);if(q.closed)c.closePath();c.lineWidth=q.w+delta*2;c.stroke()}
     circle(TOWN_ROUND110.outer+delta,color);
   };
   network(.78,'#797b76');network(.18,'#a8a79a');network(0,'#343c42');
   // A proper circular traffic island. Roundabout entrance mouths have no
   // centre or edge markings through the island or on intersecting lanes.
   circle(TOWN_ROUND110.inner+.19,'#a4a59d');circle(TOWN_ROUND110.inner,'#62675d');
   for(let j=0;j<7;j++){c.lineWidth=.07;c.strokeStyle='#4b4d43a0';c.beginPath();c.arc(0,0,3.15+j*.14,0,6.283);c.stroke()}
   // Draw dashed markings only on open asphalt; skip all junctions and the
   // rail corridor. Validate the FULL mark, not only its starting point.
   const markSafe=(x,z,id)=>{
     if(Math.hypot(x,z)<13.3)return false;
     return !roadSegments.some(([a,b,d,e,w,k])=>k!==id&&laneDistance(x,z,a,b,d,e)<w/2+1.05);
   };
   const marking='#d7cfb6c4';
   for(const [x,z,a,b,w,id] of roadSegments){
     if(w<6)continue;const u=Math.hypot(a-x,b-z),dx=(a-x)/u,dz=(b-z)/u;
     for(let q=2.2;q+1.6<u-2.0;q+=4.2){
       const X=x+dx*q,Z=z+dz*q,X2=X+dx*1.6,Z2=Z+dz*1.6;
       if([0,.5,1].every(t=>markSafe(X+(X2-X)*t,Z+(Z2-Z)*t,id)))path(X,Z,X2,Z2,.12,marking);
     }
   }
   // Tangential traffic arrows in the roundabout and genuine zebra crossings
   // at the four entrance throats, kept clear of the tracks and merging lanes.
   for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;c.save();c.translate(Math.cos(a)*7.15,Math.sin(a)*7.15);c.rotate(a+Math.PI/2);
     path(-.5,0,.7,0,.16,'#d7cfb694');path(.2,-.33,.75,0,.16,'#d7cfb694');path(.2,.33,.75,0,.16,'#d7cfb694');c.restore()}
   for(const [x,z,rot,w] of [[-13,0,0,8.8],[13,0,0,8.8],[0,-13,Math.PI/2,10.8],[0,13,Math.PI/2,10.8]]){
     c.save();c.translate(x,z);c.rotate(rot);
     for(let i=-Math.floor(w/1.5);i<=Math.floor(w/1.5);i++)rect(0,i*.73,1.35,.38,'#d9d3c4cf');
     c.restore();
   }
   // Driveways are visually subordinate to the boulevard and lead exactly to
   // the actual ramps, not into walls; no fictitious centreline on a roof.
   for(const [x,z,a,w,l] of f.ramps){const dx=Math.sin(a),dz=Math.cos(a);
     path(x-dx*.75,z-dz*.75,x+dx*l,z+dz*l,w+.55,'#73716a');
     path(x-dx*.75,z-dz*.75,x+dx*l,z+dz*l,w+.10,'#444a4a');
     c.save();c.translate(x,z);c.rotate(-a);for(let j=-2;j<=2;j++)rect(j*.85,-.37,.43,.36,'#d9ae65');c.restore();
   }
   // Local parking spaces: never across the main road, matching prop locations.
   for(const [x,z,a] of TOWN110_BAYS){
     c.save();c.translate(x,z);c.rotate(a);rect(0,0,3.8,4.7,'#515759');path(-1.7,-2.1,-1.7,2.1,.13,'#c5c6b0');path(1.7,-2.1,1.7,2.1,.13,'#c5c6b0');path(-1.7,-2.1,1.7,-2.1,.13,'#c5c6b0');c.restore()
   }
   for(const [x,z,r,kind] of f.obst){if(kind==='metro')continue;
     c.fillStyle=kind==='tree'?'#6c7849':'#8d8272';c.beginPath();c.arc(x,z,r+.42,0,6.29);c.fill();
     c.strokeStyle='#b2a08a';c.lineWidth=.15;c.stroke()
   }
   // Dedicated tram corridor, platform and two hazard-free supply circles.
   for(const sign of [-1,1]){path(TOWN_TRAM.x+sign*.71,23,TOWN_TRAM.x+sign*.71,52,.21,'#1b2328');path(TOWN_TRAM.x+sign*.71,23,TOWN_TRAM.x+sign*.71,52,.07,'#b1aa9b')}
   for(let i=23;i<=52;i+=.8)path(3.2,i,5.4,i,.12,'#7f7062');
   for(const [i,z] of TOWN109.z.entries()){
     c.fillStyle='#244e4c';c.beginPath();c.arc(TOWN109.x,z,2.45,0,6.29);c.fill();c.strokeStyle='#aed9c3';c.lineWidth=.15;c.stroke();
     c.fillStyle='#d5ede0';c.textAlign='center';c.font='bold .67px Arial';c.fillText('EVAC 0'+(i+1),TOWN109.x,z-2.7);
     // Readable medical/supply symbol and interrupted safety ring centred on
     // the existing pickup; not a new hazard or collider.
     rect(TOWN109.x,z,.26,1.05,'#b8e3d3b0');rect(TOWN109.x,z,1.05,.26,'#b8e3d3b0');
     for(let k=0;k<12;k++){c.strokeStyle=k%2?'#94cbb9':'#bdcf9b';c.lineWidth=.11;c.beginPath();c.arc(TOWN109.x,z,2.14,k*Math.PI/6,k*Math.PI/6+.30);c.stroke()}
     rect(8.0,z,1.35,6.6,'#858983');path(7.32,z-3.25,7.32,z+3.25,.13,'#c5ad70')
   }
   // Patches and meandering cracks, not a uniform grey filter.
   for(let i=0;i<260;i++){
     let x=R()*112-56,z=R()*112-56;if(f.rects.some(r=>Math.abs(x-r[0])<r[2]&&Math.abs(z-r[1])<r[3]))continue;
     if(i%3===0){c.fillStyle=['#18232b40','#694c3939','#89908044'][i%3];c.beginPath();c.ellipse(x,z,.3+R()*1.7,.18+R()*.45,R()*6.28,0,6.29);c.fill()}
     else{c.strokeStyle='#20272d92';c.lineWidth=.045+R()*.05;c.beginPath();c.moveTo(x,z);for(let j=0;j<5;j++){x+=(R()-.5)*1.3;z+=(R()-.5)*1.2;c.lineTo(x,z)}c.stroke()}
   }
   for(let i=0;i<150;i++){const x=R()*108-54,z=R()*108-54;
     if(!townRoadClear110(x,z,.6)||f.rects.some(r=>Math.abs(x-r[0])<r[2]&&Math.abs(z-r[1])<r[3]))continue;
     for(let j=0;j<7;j++){const a=R()*6.28,rr=R()*.46;path(x,z,x+Math.cos(a)*rr,z+Math.sin(a)*rr,.06,['#7d8d52','#4a623d','#b2a05d'][j%3])}
   }
   // Edge puddles, drain grates, concrete seams and moss on abandoned parcels.
   for(const [x,z,a,b,w] of roadSegments){
     const u=Math.hypot(a-x,b-z),dx=(a-x)/u,dz=(b-z)/u;
     for(let q=6;q<u-5;q+=9.7){const side=q%2>.9?1:-1,X=x+dx*q-dz*side*(w*.39),Z=z+dz*q+dx*side*(w*.39);
       if(f.rects.some(r=>Math.abs(X-r[0])<r[2]+.5&&Math.abs(Z-r[1])<r[3]+.5)||Math.hypot(X,Z)<15||tramLane(X,Z,.7)||!markSafe(X,Z,roadSegments.find(q=>q[0]===x&&q[1]===z&&q[2]===a&&q[3]===b)?.[5]))continue;
       c.save();c.translate(X,Z);c.rotate(Math.atan2(dz,dx));
       c.fillStyle='#182a345e';c.beginPath();c.ellipse(0,0,.8+R()*1.25,.25+R()*.38,0,0,6.29);c.fill();
       c.strokeStyle='#b4c6cf46';c.lineWidth=.065;c.beginPath();c.ellipse(0,0,.9,.29,0,Math.PI,5.2);c.stroke();
       rect(.7,.5,.5,.27,'#272e31');for(let i=0;i<5;i++)rect(.53+i*.085,.5,.032,.2,'#8e9290');c.restore()
     }
   }
   for(const [x,z,r,k] of f.obst)if(k==='tree'||k==='rubble'){
     for(let i=0;i<125;i++){const a=R()*6.28,rr=r*.45+R()*r*1.6,X=x+Math.sin(a)*rr,Z=z+Math.cos(a)*rr;if(!townRoadClear110(X,Z,.3))continue;
       c.fillStyle=['#a9905188','#66834a90','#625c39a0'][i%3];c.beginPath();c.ellipse(X,Z,.13+R()*.22,.05+R()*.10,a,0,6.29);c.fill()
     }
   }
   c.strokeStyle='#e2c47b';c.lineWidth=.19;c.strokeRect(-56.8,-56.8,113.6,113.6);
   c.restore();texNoise(c,P,P,46000,.12)
 });
 arenaSurfaces.set('ztown',ground);
 const topMat=roadPBR101(new THREE.MeshStandardMaterial({map:ground,roughness:.79}),.48);
 const top=new THREE.Mesh(new THREE.PlaneGeometry(116,116),topMat);top.rotation.x=-Math.PI/2;top.receiveShadow=true;top.userData.keep=true;g.add(top);
 const base=std(0x514b45,{roughness:.98}),conc=std(0x9d9383,{roughness:.92}),steel=std(0x363f49,{roughness:.66,metalness:.28}),rust=std(0xa36748,{roughness:.86}),char=std(0x242b2d,{roughness:.95}),warm=std(0xa6a19a,{roughness:.91}),green=std(0x6b794b,{roughness:.93}),darkGreen=std(0x3e583e,{roughness:.95}),ivory=std(0xe2d6c1,{roughness:.84});
 const lit=new THREE.MeshBasicMaterial({color:0xffce80}),mint=new THREE.MeshBasicMaterial({color:0x9df6d4});
 const node=(p,x,y,z,a=0)=>{const n=new THREE.Group();n.position.set(x,y,z);n.rotation.y=a;p.add(n);return n};
 const mesh=(p,geo,m,x,y,z,cast=true)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast&&!m.isMeshBasicMaterial;o.receiveShadow=true;p.add(o);return o};
 const B=(p,m,x,y,z,w,h,d,cast=true)=>mesh(p,box(w,h,d),m,x,y,z,cast);
 const C=(p,m,x,y,z,r,h,n=12)=>mesh(p,cyl(r,r,h,n),m,x,y,z);
 const slab=(p,m,x,y,z,w,d)=>B(p,m,x,y,z,w,.16,d);
 B(g,base,0,-1.2,0,340,2,340,false);
 const outside=mesh(g,new THREE.PlaneGeometry(340,340).rotateX(-Math.PI/2),std(0xffffff,{map:canvasTex(512,512,c=>{
   c.fillStyle='#575b53';c.fillRect(0,0,512,512);
   for(let x=0;x<512;x+=44){c.fillStyle='#4a4b45';c.fillRect(x,0,2,512);c.fillRect(0,x,512,2);for(let z=0;z<512;z+=44){c.fillStyle='#67655b';c.fillRect(x+2,z+2,40,40);c.fillStyle='#626458';c.fillRect(x+4,z+4,36,36)}}
   texNoise(c,512,512,17000,.15)
 }),roughness:.96}),0,-.19,0,false);outside.userData.keep=true;

 // The architecture has separate materials per use, plus actual window frames,
 // weathered signage and roof silhouettes. Shared texture sets limit draw calls.
 const kinds=['depot','warehouse','garage','terminal','hospital','market','apartments','cinema','station'];
 const palettes=[['#ad896e','#705849','#c5b19a'],['#9b795a','#70503a','#c3ab85'],['#76908d','#465c5e','#b1c0b5'],['#a9a69a','#777e76','#dbccb2'],['#c4c6b8','#628486','#ccd3c8'],['#c9aa81','#a06749','#dcc9a3'],['#94928b','#73635d','#c5bdb0'],['#927778','#573f4b','#ce9e81'],['#a69b83','#605e55','#c1ae89']];
 const faceM=new Map(),roofM=new Map();
 function facade(type,span,h){
   const id=type+span+':'+h;if(faceM.has(id))return faceM.get(id);
   const k=kinds.indexOf(type),pal=palettes[k],r=surfaceSeed('dc110facade'+id);
   const map=canvasTex(512,256,c=>{
     c.fillStyle=pal[0];c.fillRect(0,0,512,256);
     const floors=Math.max(1,Math.round(h/3)),fh=256/floors,n=Math.max(3,Math.round(span/2.5)),bw=512/n;
     if(k===0||k===1||k===5||k===8){for(let y=0;y<256;y+=9)for(let x=-22;x<512;x+=25){c.fillStyle=[pal[0],pal[1]+'55',pal[2]+'72'][r()*3|0];c.fillRect(x+(y%18?12:0)+1,y+1,23,7)}}
     else{for(let x=0;x<512;x+=bw){c.fillStyle=pal[2];c.fillRect(x,0,4,256)}}
     for(let f=0;f<floors;f++){const yy=f*fh;c.fillStyle=pal[2];c.fillRect(0,yy,512,7);c.fillStyle=pal[1];c.fillRect(0,yy+fh-12,512,10);
       for(let i=0;i<n;i++){
         const x=i*bw+9,y=yy+fh*.21,w=bw-18,d=fh*.55;
         c.fillStyle='#252c31';c.fillRect(x-3,y-3,w+6,d+6);
         const grad=c.createLinearGradient(x,y,x+w,y+d);grad.addColorStop(0,'#899fa8');grad.addColorStop(.38,'#415565');grad.addColorStop(1,'#17282f');c.fillStyle=grad;c.fillRect(x,y,w,d);
         c.fillStyle=pal[2];c.fillRect(x+w/2-2,y,4,d);c.fillRect(x,y+d*.6,w,3);
         if(r()<.48){c.fillStyle='#152126';c.beginPath();c.moveTo(x+w*.08,y+d*.07);c.lineTo(x+w*.72,y+d*.37);c.lineTo(x+w*.45,y+d*.77);c.lineTo(x+w*.94,y+d*.92);c.lineTo(x+w*.04,y+d*.97);c.closePath();c.fill();c.strokeStyle='#b1c3c0';c.lineWidth=1;c.beginPath();c.moveTo(x+w*.3,y);c.lineTo(x+w*.72,y+d*.37);c.lineTo(x+w,y+d*.15);c.stroke()}
         if(r()<.22){c.strokeStyle='#9b7a56';c.lineWidth=10;c.beginPath();c.moveTo(x,y+d*.2);c.lineTo(x+w,y+d*.72);c.stroke()}
       }
     }
     // street-level shop/garage entrances and boards; fine dirt and rust over joints.
     if(['garage','depot','warehouse','terminal','market','station'].includes(type)){
       for(let i=0;i<3;i++){let x=34+i*166;c.fillStyle='#292f32';c.fillRect(x,128,112,112);c.fillStyle=pal[1];c.fillRect(x+4,133,104,104);
         for(let y=135;y<238;y+=8){c.fillStyle='#1f282d63';c.fillRect(x+4,y,104,2)}}
     }
     for(let i=0;i<320;i++){c.fillStyle=['#291c1655','#241e1b30','#d7c6a754'][i%3];c.fillRect(r()*512,r()*256,.5+r()*3,1+r()*10)}
     for(let i=0;i<18;i++){let x=r()*512,y=r()*256;c.strokeStyle='#413b3285';c.lineWidth=1.1;c.beginPath();c.moveTo(x,y);for(let j=0;j<5;j++){x+=(r()-.5)*12;y+=r()*10;c.lineTo(x,y)}c.stroke()}
     texNoise(c,512,256,5000,.13)
   });
   const m=std(0xffffff,{map,roughness:.86});faceM.set(id,m);return m
 }
 function roof(type,role){
   const id=type+role;if(roofM.has(id))return roofM.get(id);const k=kinds.indexOf(type),r=surfaceSeed('dc110roof'+id);
   const map=canvasTex(512,512,c=>{
     let primary=['#6d7372','#59473c','#445963','#6c6860','#8c958d','#805740','#666d71','#72565f','#5b686e'][k];
     c.fillStyle=primary;c.fillRect(0,0,512,512);
     for(let y=0;y<512;y+=64)for(let x=0;x<512;x+=64){c.fillStyle=r()<.5?'#16252c14':'#ead9b519';c.fillRect(x+2,y+2,60,60)}
     for(let i=0;i<170;i++){
       let x=r()*512,y=r()*512,q=4+r()*27;let gr=c.createRadialGradient(x,y,0,x,y,q);gr.addColorStop(0,['#263d2b88','#75452966','#22262b55'][i%3]);gr.addColorStop(1,'#263d2b00');c.fillStyle=gr;c.fillRect(x-q,y-q,q*2,q*2)
     }
     for(let i=0;i<38;i++){let x=r()*512,y=r()*512;c.strokeStyle='#22272995';c.lineWidth=1.8;c.beginPath();c.moveTo(x,y);for(let j=0;j<6;j++){x+=(r()-.5)*22;y+=(r()-.5)*22;c.lineTo(x,y)}c.stroke()}
     c.strokeStyle='#3e4543';c.lineWidth=7;c.strokeRect(10,10,492,492);
     c.strokeStyle='#c9bca1';c.lineWidth=3;c.strokeRect(18,18,476,476);
     // Keep the entire driveable deck clear; roof detail is flat to avoid false collision.
     // Flat roof services, cracked membranes and rust streaks, not identical pads.
     for(const edge of [30,422])for(let j=0;j<3;j++){
       const y=45+j*142;
       c.fillStyle='#242e34';c.fillRect(edge,y,58,66);
       c.fillStyle='#89979c';c.fillRect(edge+4,y+4,50,58);
       c.fillStyle='#3e4b50';for(let i=0;i<8;i++)c.fillRect(edge+7,y+7+i*6,44,2.4);
       c.strokeStyle='#aba9a4';c.lineWidth=2;c.strokeRect(edge+4,y+4,50,58);
     }
     if(role==='jump'||role==='land'){
       c.fillStyle='#303c44';c.fillRect(155,20,202,472);c.strokeStyle='#e7b66c';c.lineWidth=6;c.setLineDash([17,11]);c.strokeRect(167,27,178,457);c.setLineDash([]);
       c.fillStyle='#dfceaa';c.textAlign='center';c.font='bold 31px Arial';c.fillText(role==='jump'?'ПЕРЕХІД':'ПРИЗЕМЛЕННЯ',256,335);
       if(role==='jump'){for(let i=0;i<3;i++){c.beginPath();c.moveTo(194,109+i*54);c.lineTo(256,72+i*54);c.lineTo(318,109+i*54);c.lineWidth=12;c.strokeStyle='#f0bd69';c.stroke()}}
       else{c.beginPath();c.arc(256,203,68,0,6.29);c.lineWidth=7;c.strokeStyle='#e8bd7b';c.stroke();c.fillText('02',256,216)}
     }else if(type==='hospital'){
       c.fillStyle='#8c4b43';c.fillRect(226,162,60,188);c.fillRect(162,226,188,60);
     }else if(type==='market'||type==='terminal'){
       c.fillStyle='#353f42';for(let i=0;i<4;i++){c.fillRect(38+i*121,82,73,340);c.fillStyle='#708b91';c.fillRect(43+i*121,90,63,324);c.fillStyle='#353f42'}
       c.fillStyle='#d9c8a9';c.fillRect(183,225,146,62);c.fillStyle='#313b3d';c.font='bold 28px Arial';c.textAlign='center';c.fillText(type==='market'?'РИНОК':'02',256,266)
     }
     texNoise(c,512,512,12000,.09)
   });return roofM.set(id,std(0xffffff,{map,roughness:.9})).get(id)
 }
 const titles={depot:'ДЕПО 01',warehouse:'СКЛАД',garage:'АВТОСЕРВІС',terminal:'ТЕРМІНАЛ 02',hospital:'ЛІКАРНЯ',market:'КРИТИЙ РИНОК',apartments:'ЖИТЛОВИЙ КВАРТАЛ',cinema:'КІНОТЕАТР',station:'ВОКЗАЛ'};
 const signs=new Map();
 const sign=(p,type,x,y,z,a,w=5)=>{if(!signs.has(type)){const map=canvasTex(512,96,c=>{
   c.fillStyle=type==='hospital'?'#325c60':type==='cinema'?'#6e4750':'#333b40';c.fillRect(0,0,512,96);c.strokeStyle='#c9b38a';c.lineWidth=4;c.strokeRect(4,4,504,88);c.fillStyle='#f0dfb8';c.font='bold 40px Arial';while(c.measureText(titles[type]).width>474)c.font='bold '+(parseInt(c.font.match(/\d+/)[0])-2)+'px Arial';c.textAlign='center';c.fillText(titles[type],256,63);const r=surfaceSeed('sign'+type);for(let i=0;i<200;i++){c.fillStyle='#26232044';c.fillRect(r()*512,r()*96,r()*9,r()*3)}
 });signs.set(type,std(0xffffff,{map,roughness:.85}))}
 const n=node(p,x,y,z,a);mesh(n,new THREE.PlaneGeometry(w,.93),signs.get(type),0,0,0,false);return n};
 const lamps=[];
 for(const r of f.rects){
   const [x,z,hw,hd,h,st,role,a,type]=r,p=node(g,x,0,z);p.name='district '+type;
   const body=new THREE.BoxGeometry(hw*2,h,hd*2),m1=facade(type,2*hd,h),m2=facade(type,2*hw,h);
   mesh(p,body,[m1,m1,conc,char,m2,m2],0,h/2,0);
   // exact deck height, parapets below roof collision plane (no invisible wall).
   let roofMat=roof(type,role);
   if(hw!==hd&&role==='land'&&Math.abs(a-Math.PI)<.01){
     const map=roofMat.map.clone();map.center.set(.5,.5);map.rotation=Math.PI;map.needsUpdate=true;
     roofMat=roofMat.clone();roofMat.map=map
   }
   const deck=mesh(p,box(hw*2,.20,hd*2),[conc,conc,roofMat,conc,conc,conc],0,h+.10,0);deck.rotation.y=hw===hd?a-Math.PI:0;
   for(const j of [0,1,2,3]){
     const face=node(p,0,0,0,j*Math.PI/2),half=j%2?hd:hw,depth=j%2?hw:hd;
     B(face,char,0,.16,depth+.025,half*2,.24,.05);B(face,warm,0,h-.19,depth+.03,half*2,.18,.09);
     for(let u=-half+.35;u<half;u+=2.6){B(face,conc,u,h*.48,depth+.04,.13,h*.87,.10)}
     if(j===0||j===2){sign(face,type,0,h-.74,depth+.09,0,Math.min(half*1.6,6.9));B(face,steel,half-.65,h-.38,depth+.24,.48,.12,.43);B(face,lit,half-.65,h-.449,depth+.24,.38,.025,.32,false);lamps.push([x+(j===0?half-.65:-half+.65),z+(j===0?depth+1.7:-depth-1.7)])}
   }
   // Real low-profile service hardware along roof edges, outside launch corridor;
   // only 4cm high above the driving deck. Does not create a hidden collider.
   for(const sign of [-1,1])for(let j=0;j<3;j++){
     let X=sign*hw*.78,Z=(j-1)*hd*.56;
     B(p,steel,X,h+.229,Z,Math.min(1.28,hw*.22),.034,hd*.27,false);
     for(let u=-2;u<=2;u++)B(p,conc,X,h+.252,Z+u*.16,Math.min(1.23,hw*.21),.012,.045,false);
   }
   // Visible facade geometry, chipped cornices and boarding panels. All additions
   // remain within 10cm of the collision wall.
   for(const j of [0,1,2,3]){
     const face=node(p,0,0,0,j*Math.PI/2),half=j%2?hd:hw,depth=j%2?hw:hd;
     for(let u=-half+1.25;u<half-1.0;u+=2.6){
       B(face,warm,u,1.0,depth+.045,1.72,.085,.12);
       if(Math.round((u+half)*13)%5===0){const plank=B(face,rust,u,1.77,depth+.052,1.75,.115,.065);plank.rotation.z=.33}
       if(type==='apartments'){B(face,steel,u,2.77,depth+.04,1.75,.105,.10);}
     }
   }
   // Broken wall corners and exposed concrete braces strictly WITHIN footprint.
   if(type==='warehouse'||type==='garage'||type==='apartments'){
     for(const side of [-1,1])for(let i=0;i<7;i++){
       const q=B(p,i%2?rust:conc,side*(hw-.37),h-.27-i*.18,(i-3)*.51,.3,.2+.13*(i%3),.45);q.rotation.z=(R()-.5)*.24
     }
   }
 }
 // Small city landmarks. Collision circles match their visible footprint.
 for(const [x,z,r,k] of f.obst){
   const p=node(g,x,0,z);p.name=k;
   if(k==='metro'){
     C(p,conc,0,.2,0,r,.4,32);C(p,char,0,.44,0,r-.18,.12,32);
     for(let i=0;i<7;i++){const q=B(p,conc,0,.36+i*.05,-1.55+i*.45,3.6,.11, .43);q.receiveShadow=true}
     // two bent entrance arches around a shuttered station.
     for(const sx of [-1,1]){B(p,steel,sx*1.7,1.25,0,.17,2.15,3.4);B(p,conc,sx*1.85,.58,0,.4,.72,3.65)}
     B(p,steel,0,2.32,0,3.62,.17,3.65);B(p,rust,0,2.45,0,3.5,.10,3.48);
     const sm=std(0xffffff,{map:canvasTex(256,128,c=>{c.fillStyle='#203d47';c.fillRect(0,0,256,128);c.fillStyle='#e7d2a4';c.font='bold 50px Arial';c.textAlign='center';c.fillText('МЕТРО',128,55);c.font='bold 24px Arial';c.fillText('ЗАЧИНЕНО',128,95)}),roughness:.86});
     mesh(p,new THREE.PlaneGeometry(3.3,1.65).rotateX(-Math.PI/2),sm,0,2.506,0,false);
   }else if(k==='tree'){
     C(p,conc,0,.18,0,r,.36,20);C(p,darkGreen,0,.38,0,r-.2,.09,18);
     const bark=std(0x5c4836,{roughness:.96}),leaf=std(0x64784b,{roughness:.98});
     C(p,bark,0,1.6,0,.16,2.45,8);
     for(let j=0;j<8;j++){
       const a=j*2.399,rr=.55+R()*.70,yy=2.2+R()*.95,u=new THREE.Vector3(Math.cos(a)*rr,yy,Math.sin(a)*rr),v=new THREE.Vector3(0,1.3,0),d=u.clone().sub(v),m=u.clone().add(v).multiplyScalar(.5);
       const b=mesh(p,cyl(.035,.075,d.length(),7),bark,m.x,m.y,m.z);b.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
       for(let n=0;n<3;n++){const q=mesh(p,new THREE.IcosahedronGeometry(.40+R()*.27,1),n%3===0?darkGreen:n%3===1?green:leaf,u.x+(R()-.5)*.8,u.y+R()*.5,u.z+(R()-.5)*.8);q.scale.set(1.35,.76,1.2)}
     }
   }else if(k==='kiosk'){
     B(p,steel,0,.85,0,r*1.28,1.7,r*1.25);B(p,warm,0,1.76,0,r*1.47,.16,r*1.45);
     B(p,char,0,1.14,r*.633,r*1.08,.68,.045);for(let i=-2;i<=2;i++){const q=B(p,rust,i*.35,1.12,r*.66,.08,.72,.035);q.rotation.z=.12*i}
     B(p,conc,0,.17,0,r*1.38,.22,r*1.38)
   }else{
     // A ruined corner house, with open windows and exposed jagged slabs.
     // 2.64 x 2.64m fits inside the 2.1m circular contact footprint.
     B(p,conc,0,.17,0,2.6,.34,2.6);
     for(let f=0;f<2;f++){const y=.34+f*1.75;
       B(p,conc,0,y+.23,-1.18,2.54,.46,.20);
       for(const j of [-.99,0,.99])B(p,j===0?rust:conc,j,y+1.12,-1.18,.27,1.36,.21);
       B(p,conc,-1.18,y+.23,0,.22,.46,2.54);
       B(p,rust,-1.18,y+1.11,-.84,.22,1.33,.68);
       B(p,conc,-.59,y+1.70,-.31,1.35,.19,1.84);
       B(p,steel,-1.16,y+1.65,.78,.045,.58,.045).rotation.z=.34;
     }
     for(let i=0;i<12;i++){const a=R()*6.28,rr=(r-.55)*Math.sqrt(R()),sz=.28+R()*.55,hh=.24+R()*.46;const q=B(p,i%3===0?rust:conc,Math.cos(a)*rr,hh/2,Math.sin(a)*rr,sz,hh,sz*.7);q.rotation.set((R()-.5)*.38,R()*3.14,(R()-.5)*.6)}
     B(p,steel,-.15,.42,0,r*1.25,.3,.28).rotation.y=.8;
   }
 }
 // City skyline: broken apartment slabs with genuine missing sections and
 // exposed floors, outside physics boundary. Deliberately lower near camera.
 const skyline=std(0xffffff,{map:canvasTex(128,256,c=>{
   c.fillStyle='#8c8a83';c.fillRect(0,0,128,256);for(let r=0;r<6;r++)for(let j=0;j<4;j++){c.fillStyle='#534d4b';c.fillRect(j*32+4,r*42+6,24,29);c.fillStyle='#263743';c.fillRect(j*32+6,r*42+8,20,25);c.fillStyle='#a49d92';c.fillRect(j*32+17,r*42+8,2,25)}texNoise(c,128,256,1800,.13)
 }),roughness:.92});
 const outerFaces=[skyline,skyline,char,char,skyline,skyline];
 for(let k=0;k<4;k++){
   const p=node(g,0,0,0,k*Math.PI/2);
   B(p,conc,0,.55,57.5,116,1.1,1); // exact outer collider edge
   for(let i=0;i<9;i++){
     const x=-52+i*13,depth=7+R()*3,z=(k===0?78:65)+R()*4,h=k===0?4+R()*4:8+R()*12,w=9+R()*3;
     if(i%3===1){
       B(p,outerFaces,x-w*.26,h*.5,z,w*.45,h,depth,false);
       B(p,outerFaces,x+w*.24,h*.32,z,w*.48,h*.64,depth,false);
       for(let y=2.8;y<h*.88;y+=2.8){
         const q=B(p,conc,x+.8,y,z,w*.6,.22,depth*.76,false);q.rotation.y=.025;
         for(let j=0;j<4;j++)B(p,steel,x-w*.1+j*w*.2,y+.46,z-depth*.37,.075,.92,.07,false).rotation.z=(R()-.5)*.3
       }
     }else{
       B(p,outerFaces,x,h/2,z,w,h,depth,false);B(p,char,x,h+.08,z,w,.16,depth,false);B(p,steel,x,h+.45,z,2.5,.7,1.8,false)
     }
     if(k!==0&&i%2===0){const hh=13+R()*17;B(p,outerFaces,x+2,hh/2,85+R()*6,9,hh,8,false)}
   }
   for(let x=-48;x<=48;x+=16){B(p,steel,x,2.25,57.6,.16,3.4,.16);B(p,steel,x,3.96,56.9,.13,.14,1.45);B(p,lit,x,3.88,56.24,.39,.08,.38,false);lamps.push([x*Math.cos(k*Math.PI/2)+55*Math.sin(k*Math.PI/2),55*Math.cos(k*Math.PI/2)-x*Math.sin(k*Math.PI/2)])}
 }
 // Water beyond the southern rim, low industrial riverbank rather than closed wall.
 const canal=mesh(g,new THREE.PlaneGeometry(116,14).rotateX(-Math.PI/2),std(0x66869a,{roughness:.42,metalness:.12}),0,-.12,66,false);
 B(g,conc,0,.03,73.3,116,.43,1.3,false);
 for(const x of [-43,-20,17,40]){
   B(g,steel,x,.04,62,3.8,.18,6,false);B(g,conc,x,.17,63.9,4.1,.27,.25,false);
   for(const s of [-1,1])B(g,steel,x+s*1.8,.43,63.9,.15,.6,.15,false)
 }
 // Moving tram (original collision envelope and clock), plus its supply rewards.
 const tram=node(g,TOWN_TRAM.x,0,TOWN_TRAM.b);tram.userData.keep=true;g.userData.tram=tram;
 const orange=std(0xb76642,{roughness:.76,metalness:.14}),glass=std(0x3f596b,{roughness:.31,metalness:.3}),tramCream=std(0xd0c3aa,{roughness:.82});
 B(tram,steel,0,.38,0,1.88,.42,6.65);B(tram,orange,0,.91,0,2.16,.85,6.75);B(tram,tramCream,0,1.86,0,2.1,1.16,6.7);B(tram,steel,0,2.52,0,2.24,.25,6.8);
 for(const side of [-1,1]){
   for(let j=-3;j<=3;j++){B(tram,glass,side*1.057,1.95,j*.89,.045,.73,.68);B(tram,steel,side*1.08,1.95,j*.89,.018,.73,.055)}
   B(tram,glass,0,1.95,side*3.35,1.72,.84,.05);B(tram,lit,0,.86,side*3.39,1.29,.135,.04,false);
   for(const z of [-2.25,2.25]){const wheel=C(tram,char,side*.8,.33,z,.28,.16,12);wheel.rotation.z=Math.PI/2}
 }
 B(tram,steel,0,2.78,0,1.8,.23,1.4);B(tram,lit,0,2.91,2.12,.87,.045,.32,false);
 const tShadow=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,opacity:.65,depthWrite:false,color:0x11151c}));tShadow.position.y=.024;tShadow.scale.set(3.1,1,7.7);tram.add(tShadow);
 const pads=[];for(const z of TOWN109.z){const p=node(g,TOWN109.x,.045,z);p.userData.keep=true;const crate=node(p,0,0,0);crate.userData.keep=true;
 B(crate,darkGreen,0,.49,0,1.32,.81,.94);B(crate,steel,0,.93,0,1.38,.12,.98);B(crate,mint,0,1.003,0,.73,.02,.15,false);B(crate,mint,0,1.005,0,.15,.02,.64,false);
 const ring=mesh(p,new THREE.RingGeometry(1.84,2.02,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x62ffcc,transparent:true,opacity:.8,depthWrite:false}),0,.015,0,false);p.visible=false;pads.push({g:p,crate,ring})}
 const signal=mesh(g,new THREE.PlaneGeometry(3.35,12.8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(64,128,c=>{c.fillStyle='#ffa84c';for(let i=0;i<128;i+=16){c.fillRect(2,i,6,9);c.fillRect(56,i,6,9)}})}),TOWN_TRAM.x,.052,TOWN_TRAM.b,false);signal.visible=false;signal.userData.keep=true;
 g.userData.evac109={pads,signal};
 // Single texture for warm baked pools, no extra actual light or post-process.
 topMat.emissiveMap=canvasTex(512,512,c=>{c.fillStyle='#000';c.fillRect(0,0,512,512);c.globalCompositeOperation='lighter';c.translate(256,256);c.scale(512/116,512/116);
 for(const [x,z] of lamps){const a=c.createRadialGradient(x,z,0,x,z,3.8);a.addColorStop(0,'#dda463');a.addColorStop(.35,'#684321');a.addColorStop(1,'#000');c.fillStyle=a;c.fillRect(x-4,z-4,8,8)}
 });topMat.emissive.setHex(0xffffff);topMat.emissiveIntensity=.20;topMat.userData.base=.20;g.userData.street=topMat;
 // Bounded smoke only at collapsed properties. Shared map, four billboards.
 const smokeTex=canvasTex(96,96,c=>{for(let i=0;i<14;i++){const x=30+R()*36,y=28+R()*37,r=12+R()*21,grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#40352f72');grad.addColorStop(1,'#40352f00');c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r)}});
 const smoke=[];for(const [x,z] of [[-44,-40],[44,40],[-48,-65],[48,65]]){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,opacity:.58,depthWrite:false}));s.position.set(x,5,z);s.scale.set(4,7,1);s.userData.keep=true;g.add(s);smoke.push([s,x,z])}
 mapAnim.push(decorAfterCamera(t=>{if(!g.visible)return;for(const [s,x,z] of smoke){if(!decorCadence(s,t,x,5,z,10,5))continue;const q=(t*.15+(x+z+200)*.013)%1;s.position.set(x+q*1.7,3+q*6,z+q*.5);s.scale.set(2.9+q*2.2,4.2+q*3,1);s.material.opacity=.55*Math.sin(q*Math.PI)}},g));
 g.userData.city110={blocks:f.rects.length,roadSegments,plots,parking:TOWN110_BAYS};
}

for(const key of ZKEYS){if(key==='grave')continue;const g=new THREE.Group();scene.add(g);mapGroups[key]=g;g.visible=false;const town=key==='ztown',f=FEAT[key],S=40,ZH=zHalf(key),ZR=ZH-6;
  if(town){buildDeadCity110(g,f);continue}
  // ground: one painted texture (streets, sidewalks, markings, stains)
  const tex=canvasTex(town?2048:1024,town?2048:1024,(x,w,h)=>{const P=v=>(v+ZH)/(ZH*2)*w;x.fillStyle=town?'#494b47':'#6b675e';x.fillRect(0,0,w,h);
    blotch(x,w,h,60,town?['rgba(16,18,14,.22)','rgba(121,118,78,.17)']:['rgba(0,0,0,.14)','rgba(255,230,190,.06)'],20,90);texNoise(x,w,h,60000,.08);
    if(!town){x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;for(let i=1;i<16;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,h);x.stroke();x.beginPath();x.moveTo(0,i*64);x.lineTo(w,i*64);x.stroke()}}
    for(const r of f.rects){const pad=town?1.3:.6;x.fillStyle=town?'#747164':'#4d4a44';x.fillRect(P(r[0]-r[2]-pad),P(r[1]-r[3]-pad),(r[2]+pad)*2/(ZH*2)*w,(r[3]+pad)*2/(ZH*2)*h);
      if(town){x.strokeStyle='#5c5a55';x.lineWidth=3;x.strokeRect(P(r[0]-r[2]-pad),P(r[1]-r[3]-pad),(r[2]+pad)*2/(ZH*2)*w,(r[3]+pad)*2/(ZH*2)*h)}}
    if(town){
      const R=surfaceSeed('night:roads');
      x.save();x.translate(w/2,h/2);x.scale(w/(2*ZH),h/(2*ZH));
      function line(X,Z,A,B,color,l){x.strokeStyle=color;x.lineWidth=l;x.beginPath();x.moveTo(X,Z);x.lineTo(A,B);x.stroke()}
      for(let j=0;j<4;j++){
        x.rotate(Math.PI/2);
        x.setLineDash([1.5,1.35]);
        for(const [a,b,d] of [[5,51,0],[6,49,32],[9,48,51]])line(a,d,b,d,'#d7cda494',.14);
        x.setLineDash([]);
        for(let i=-4;i<=4;i++)line(6.6,i*.85,8.5,i*.85,'#d4d8db99',.43);
        for(let i=0;i<4;i++)line(7.5+i*1.6,27.7,7.5+i*1.6,30,'#dfdfdf88',.55);
        for(let i=0;i<5;i++){
          const a=15+i*2.7;
          line(a,46,a+.7,48.5,'#dfdfdf88',.095);line(a,46,a+2.7,46,'#dfdfdf88',.095)
        }
        for(const [X,Z] of [[20,-16],[20,-37],[41,-37]]){
          const d=X===41?6:7;
          for(let k=0;k<4;k++){
            x.save();x.translate(X,Z);x.rotate(k*Math.PI/2);
            for(let n=-d;n<=d;n++)line(n,d,n,d+1.3,'#21293470',.055);
            line(-d-1,d+1.13,d+1,d+1.13,'#e1d7bc99',.12);
            x.restore()
          }
        }
      }
      // Tiled pedestrian apron at each block, with tactile paving and curb cuts.
      for(const [X,Z,hw,hd] of f.rects){
        x.save();x.translate(X,Z);
        for(let q=0;q<4;q++){
          x.rotate(Math.PI/2);
          const d=q%2?hw:hd,t=q%2?hd:hw;
          x.fillStyle='#7b7b6c';x.fillRect(-t-.85,d+.05,2*t+1.7,1.12);
          for(let j=-t-.75;j<t+.85;j+=.55){
            x.fillStyle=(Math.round(j*2)%3===0?'#9b9d813d':'#3b3c2d5a');
            x.fillRect(j,d+.12,.51,.92);
            line(j,d+.12,j,d+1.04,'#3f465171',.035)
          }
          // Fallen plaster, shards and torn paper lie flat at the facade edge.
          for(let j=0;j<Math.ceil(t*6);j++){const px=(R()*2-1)*t,pz=d+.15+R()*.38,sz=.06+R()*.16;
            x.fillStyle=['#423d34a0','#b3a78a95','#918465a0','#5b615394'][j%4];x.beginPath();x.moveTo(px,pz);x.lineTo(px+sz,pz+sz*.4);x.lineTo(px+sz*.88,pz-sz*.6);x.lineTo(px-sz*.3,pz-sz*.2);x.closePath();x.fill()}
          line(-t-.9,d+1.15,t+.9,d+1.15,'#b2aa90ad',.16);
          // Creeping weeds stay on the sidewalk seam; all geometry stays flush.
          for(let n=0;n<Math.ceil(t*10);n++){
            const px=(R()*2-1)*t,pz=d+.87+R()*.38;
            if(R()>.45)continue;
            x.strokeStyle=['#687740b8','#414d2fa0','#8c8a4c88'][n%3];
            x.lineWidth=.065;
            for(let j=0;j<4;j++){x.beginPath();x.moveTo(px,pz);x.lineTo(px+(R()-.5)*.24,pz+(R()-.5)*.29);x.stroke()}
          }
          for(const j of [-t+.58,t-.58]){
            x.fillStyle='#ddba7399';x.fillRect(j-.4,d+.13,.8,.86);
            for(let a=0;a<3;a++)for(let b=0;b<3;b++){
              x.fillStyle='#5649369c';x.beginPath();x.arc(j-.25+a*.25,d+.27+b*.25,.055,0,6.29);x.fill()
            }
          }
        }
        x.restore()
      }
      // Granite rings around the clock, brass inlays and four tram approaches.
      for(let i=0;i<4;i++){
        x.rotate(Math.PI/2);
        for(const s of [-1,1]){
          const a=4.3+s*.67;
          line(a,6,a,54,'#181e29',.23);line(a,6,a,54,'#818792',.086);
        }
        for(let j=0;j<12;j++)line(3.32,8+j*4,5.32,8+j*4,'#1d242f85',.11)
      }
      // Broad plaza paving is flush with the road (no invisible curb).
      x.fillStyle='#64665b';x.beginPath();x.arc(0,0,6.86,0,6.29);x.fill();
      for(let j=0;j<12;j++){
        const n=8+j*5;
        for(let i=0;i<n;i++){
          x.beginPath();x.arc(0,0,.34+j*.61,(i+j*.3)*6.283/n,(i+1+j*.3)*6.283/n-.012);
          x.lineWidth=.577;x.strokeStyle=['#716753','#77776c','#525447','#686b5a'][(j%3===0?2:i%2?1:3)];x.stroke()
        }
      }
      for(const a of [2.62,5.08,5.94,6.87]){x.strokeStyle='#d2a967';x.lineWidth=.105;x.beginPath();x.arc(0,0,a,0,6.29);x.stroke()}
      for(let j=0;j<16;j++){
        x.rotate(Math.PI/8);x.beginPath();x.moveTo(-.56,2.78);x.lineTo(0,j%2?4.95:4.1);x.lineTo(.56,2.78);x.fillStyle=j%2?'#ce9656':'#385354';x.fill()
      }
      // Last evacuation line: red/white clearance stencils and distinct
      // numbered green supply bays on the west side. Flush with asphalt.
      for(let j=25;j<51;j+=1.3)for(const d of [-1,1]){
        x.fillStyle='#be6e4377';x.fillRect(4.3+d*1.55-.14,j,.28,.7);
      }
      for(let i=0;i<2;i++){
        const X=TOWN109.x,Z=TOWN109.z[i];x.save();x.translate(X,Z);
        x.fillStyle='#274d48a0';x.beginPath();x.arc(0,0,2.4,0,6.29);x.fill();
        x.lineWidth=.15;x.strokeStyle='#c2dfb6b5';x.stroke();
        x.fillStyle='#cde6bd';x.font='bold .67px Arial';x.textAlign='center';
        x.fillText('EVAC 0'+(i+1),0,-2.62);x.fillText('ЗАРЯД',0,2.91);
        x.fillStyle='#c4e7b5b0';x.beginPath();x.moveTo(.23,-1.34);x.lineTo(-.77,.16);x.lineTo(-.07,.16);x.lineTo(-.33,1.37);x.lineTo(.79,-.29);x.lineTo(.06,-.29);x.closePath();x.fill();x.restore()
      }
      // Two marked streetcar platforms, outside the running rail. No raised
      // curb in the racing lane and no prop in the train path.
      for(const [z,name] of [[TOWN_TRAM.a,'ЦЕНТР'],[TOWN_TRAM.b,'НАБЕРЕЖНА']]){
        x.fillStyle='#7d858b';x.fillRect(6.05,z-4.1,1.28,8.2);
        x.strokeStyle='#e7ba6c';x.lineWidth=.11;x.setLineDash([.38,.22]);
        x.strokeRect(6.12,z-4.02,1.12,8.04);x.setLineDash([]);
        x.save();x.translate(6.72,z+3.8);x.rotate(-Math.PI/2);
        x.font='bold .56px Arial';x.textAlign='left';x.fillStyle='#252b36';x.fillText('01  ·  '+name,0,0);x.restore();
      }
      for(const [X,Z,r,type] of f.obst.slice(1).filter(o=>o[3]!=='tram'&&o[3]!=='ruin')){
        x.fillStyle='#77757b';x.beginPath();x.arc(X,Z,r+.42,0,6.29);x.fill();x.strokeStyle='#aca190';x.lineWidth=.1;x.stroke();
        if(type==='tree')for(let j=0;j<74;j++){
          const a=R()*6.28,d=1+R()*2.2;
          x.fillStyle=['#cb903baf','#6c813599','#ad592aaf'][j%3];x.beginPath();x.ellipse(X+d*Math.cos(a),Z+d*Math.sin(a),.124,.059,a,0,6.29);x.fill()
        }
      }
      // Long-neglected streets: subsided patches, branching cracks, grit and moss.
      // No raised geometry, and leave the turquoise ramp/rail markings legible.
      const damaged=(a,b)=>f.ramps.some(([rx,rz])=>Math.hypot(a-rx,b-rz)<8)
          ||Math.abs(a-4.3)<1.8||Math.hypot(a,b)<7.2;
      for(let i=0;i<220;i++){
        const a=R()*112-56,b=R()*112-56;if(damaged(a,b))continue;
        const u=.4+R()*2.2,v=.2+R()*.65,k=R()*6.28;
        x.save();x.translate(a,b);x.rotate(k);
        x.fillStyle=['#24262253','#725c3d38','#8a836c4f','#20211e3d'][i%4];
        x.beginPath();for(let j=0;j<9;j++){const h=j*6.28/9,r=.7+R()*.5;j?x.lineTo(Math.cos(h)*u*r,Math.sin(h)*v*r):x.moveTo(Math.cos(h)*u*r,Math.sin(h)*v*r)}x.closePath();x.fill();
        x.restore();
      }
      for(let i=0;i<80;i++){
        const a=R()*108-54,b=R()*108-54;if(damaged(a,b))continue;
        const grad=x.createRadialGradient(a,b,0,a,b,1.5+R()*1.8);grad.addColorStop(0,'#26291e60');grad.addColorStop(1,'#38372a00');
        x.fillStyle=grad;x.fillRect(a-3,b-3,6,6);
      }
      for(let k=0;k<4;k++){
        x.save();x.rotate(k*Math.PI/2);
        // Faded quarantine road stencil along the outer bypass, outside launch areas.
        x.fillStyle='#b9a26875';x.font='bold 1.1px Arial';x.textAlign='center';
        x.fillText('КАРАНТИН  /  ЗОНА '+(k+1),-26,53.35);
        x.restore();
      }
      for(let i=0;i<460;i++){
        let a=R()*116-58,b=R()*116-58;
        for(let j=0;j<7;j++){const A=a+R()*1.1-.34,B=b+R()*1.2-.6;line(a,b,A,B,'#161b18ae',.076);if(j===3&&i%3===0){
          line(A,B,A+(R()-.5)*1.6,B+(R()-.5)*1.6,'#2628209a',.046);
          if(!damaged(A,B)){for(let t=0;t<5;t++){const u=A+(R()-.5)*.18,v=B+(R()-.5)*.16;line(u,v,u+(R()-.5)*.15,v+(R()-.5)*.18,'#62713ca8',.07)}}}
          a=A;b=B}
        if(i%4===0){
          x.fillStyle='#708fa22b';x.beginPath();x.ellipse(a,b,.6+R()*2,.18+R()*.42,R()*.5,0,6.29);x.fill()
        }
      }
      // Four abandoned properties sit directly next to the outer roof blocks.
      // Their square foundations are continuous with the existing building apron,
      // erasing any old road paint underneath. Keep the outer bypass open.
      for(const [X,Z,r,type,k] of f.obst)if(type==='ruin'){
        x.save();x.translate(X,Z);x.rotate(-k*Math.PI/2);
        x.fillStyle='#777064';x.fillRect(-2.95,-6.0,5.55,12.0);
        x.fillStyle='#827b6b';x.fillRect(-2.86,-5.88,5.33,11.76);
        for(let j=0;j<150;j++){const u=-2.7+R()*5.04,v=-5.72+R()*11.44;x.fillStyle=['#645b4c6b','#93897977','#4d473d55'][j%3];x.fillRect(u,v,.12+R()*.38,.09+R()*.28)}
        x.strokeStyle='#b3a68c';x.lineWidth=.11;x.beginPath();x.moveTo(-2.95,-6.0);x.lineTo(2.6,-6.0);x.lineTo(2.6,6.0);x.lineTo(-2.95,6.0);x.stroke();
        x.strokeStyle='#514a40';x.lineWidth=.055;for(let j=-2.6;j<2.6;j+=.55){x.beginPath();x.moveTo(j,5.52);x.lineTo(j,5.87);x.stroke();x.beginPath();x.moveTo(j,-5.52);x.lineTo(j,-5.87);x.stroke()}
        x.restore();
      }
      x.restore();
      // Tile one grain sample instead of issuing hundreds of thousands of paint calls.
      const grain=document.createElement('canvas');grain.width=grain.height=256;
      const ctx=grain.getContext('2d'),noise=ctx.createImageData(256,256);
      for(let i=0;i<noise.data.length;i+=4){
        noise.data[i]=noise.data[i+1]=noise.data[i+2]=R()<.5?255:0;
        noise.data[i+3]=R()*10
      }
      ctx.putImageData(noise,0,0);x.fillStyle=x.createPattern(grain,'repeat');x.fillRect(0,0,w,h)
    }
    else{x.fillStyle='rgba(255,200,40,.75)';for(const r of f.rects)if(r[5]==='c'){x.fillRect(P(r[0]-r[2]-.6),P(r[1]-r[3]-.6),(r[2]+.6)*2/(ZH*2)*w,4);x.fillRect(P(r[0]-r[2]-.6),P(r[1]+r[3]+.6)-4,(r[2]+.6)*2/(ZH*2)*w,4)}
      // Paint only the actual container gaps. The two-way forklift aisles stay maneuverable.
      x.save();x.translate(w/2,h/2);x.scale(w/(2*ZH),h/(2*ZH));
      for(const [a,b,c,d] of YARD_AISLES){
        const lo=Math.min(b,d),hi=Math.max(b,d),mid=(lo+hi)/2;
        x.fillStyle='rgba(22,25,25,.22)';x.fillRect(a-1.85,lo,3.7,hi-lo);
        for(const side of [-1,1]){
          x.strokeStyle='#c6a45c';x.lineWidth=.16;x.setLineDash([.65,.42]);x.beginPath();x.moveTo(a+side*1.72,lo);x.lineTo(a+side*1.72,hi);x.stroke();x.setLineDash([]);
          const end=side<0?lo+.5:hi-.5;
          x.strokeStyle='#d9c48e';x.lineWidth=.19;x.lineJoin='round';x.beginPath();
          x.moveTo(a-.54,end-side*.45);x.lineTo(a,end);x.lineTo(a+.54,end-side*.45);x.stroke()
        }
        x.fillStyle='#bba574';x.font='bold .67px Arial';x.textAlign='center';x.fillText('ПРОЇЗД',a,mid+.18);
      }
      x.restore();
      // hatched no-parking zones in front of the warehouses
      for(const r of f.rects)if(r[5]==='w'){const z0=P(r[1]+(r[1]>0?-r[3]-2.6:r[3])),x0=P(r[0]-r[2]),ww=r[2]*2/(ZH*2)*w,hh=2.6/(ZH*2)*h;x.save();x.beginPath();x.rect(x0,z0,ww,hh);x.clip();
        x.fillStyle='rgba(20,20,20,.25)';x.fillRect(x0,z0,ww,hh);x.strokeStyle='rgba(255,200,40,.8)';x.lineWidth=7;for(let k=-hh;k<ww;k+=22){x.beginPath();x.moveTo(x0+k,z0+hh);x.lineTo(x0+k+hh,z0);x.stroke()}x.restore()}
      // oil stains and rain puddles
      for(let i=0;i<26;i++){const px=Math.random()*w,py=Math.random()*h,r=6+Math.random()*16,g=x.createRadialGradient(px,py,0,px,py,r*1.6);g.addColorStop(0,'rgba(10,8,6,.55)');g.addColorStop(.6,'rgba(30,25,20,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-r*2,py-r*2,r*4,r*4)}
      for(let i=0;i<10;i++){const px=Math.random()*w,py=Math.random()*h;x.fillStyle='rgba(70,90,110,.28)';x.beginPath();x.ellipse(px,py,10+Math.random()*20,8+Math.random()*14,Math.random()*3,0,7);x.fill();
        x.strokeStyle='rgba(200,220,240,.25)';x.lineWidth=2;x.stroke()}
      x.strokeStyle='rgba(30,25,20,.5)';x.lineWidth=2;for(let i=0;i<30;i++){let px=Math.random()*w,py=Math.random()*h;x.beginPath();x.moveTo(px,py);for(let k=0;k<5;k++){px+=rnd(-14,14);py+=rnd(-14,14);x.lineTo(px,py)}x.stroke()}}
    // Continuous edge lines and chevrons around the new bypass.
    x.save();x.strokeStyle=town?'#c4d2e6':'#ffb838';x.globalAlpha=.72;x.lineWidth=3;
    const edge=ZR+3.1;x.strokeRect(P(-edge),P(-edge),P(edge)-P(-edge),P(edge)-P(-edge));
    x.translate(w/2,h/2);x.scale(w/(2*ZH),h/(2*ZH));x.lineWidth=.21;
    for(let k=0;k<4;k++){x.rotate(Math.PI/2);
      for(const d of [-24,-14,14,24])for(const i of [-.5,.5]){
        x.beginPath();x.moveTo(d+i-.45,ZR+2.25);x.lineTo(d+i,ZR+1.55);x.lineTo(d+i-.45,ZR+.85);x.stroke()}}
    x.restore();
    // zombie hand-prints / tyre scuffs
    x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=5;for(let i=0;i<25;i++){x.beginPath();const px=Math.random()*w,py=Math.random()*h,a=Math.random()*7;x.arc(px,py,30+Math.random()*60,a,a+1.2);x.stroke()}});
  arenaSurfaces.set(key,tex);
  const top=new THREE.Mesh(new THREE.PlaneGeometry(ZH*2,ZH*2),roadPBR101(new THREE.MeshStandardMaterial({map:tex,roughness:.92}),town?1:.7));top.rotation.x=-Math.PI/2;top.receiveShadow=true;top.userData.keep=true;g.add(top);
  // The ruined city continues visually into a fogged, non-playable terrain.
  // This underlay has no collision; the existing road barrier and arena bounds remain intact.
  const underSize=town?340:ZH*2+40;
  const under=new THREE.Mesh(box(underSize,2,underSize),std(town?0x393e36:0x3e3830,{roughness:1}));under.position.y=-1.2;g.add(under);
  if(town){
    // Low-detail distant blocks complete the city beyond the existing perimeter.
    // Two instanced draws, no physics or shadows; keep the waterfront horizon low.
    const R=surfaceSeed('town:distant-blocks'),slots=[],q=new THREE.Object3D();
    for(let k=0;k<4;k++)for(let i=-5;i<=5;i++){
      const a=k*Math.PI/2,x=i*15+(R()-.5)*3,z=k===0?90:78+R()*5;
      const floors=k===0?1:1+Math.floor(R()*3),h=floors*(2.85+R()*.3);
      slots.push({x:x*Math.cos(a)+z*Math.sin(a),z:z*Math.cos(a)-x*Math.sin(a),h,floors,w:8+R()*4,d:7+R()*4,a});
    }
    const wallTex=canvasTex(128,128,c=>{
      c.fillStyle='#cec9b6';c.fillRect(0,0,128,128);
      for(let y=0;y<3;y++)for(let x=0;x<5;x++){
        const by=y*128/3;c.fillStyle='#6b6d61';c.fillRect(x*25+5,by+10,15,22);
        c.fillStyle='#474c43';c.fillRect(x*25+7,by+12,11,18);
        c.strokeStyle='#acaa93';c.lineWidth=1.5;c.beginPath();c.moveTo(x*25+7,by+30);c.lineTo(x*25+18,by+12);c.stroke();
      }
      texNoise(c,128,128,1800,.13);
    });
    const farRoof=canvasTex(128,128,c=>{
      c.fillStyle='#b8b8a5';c.fillRect(0,0,128,128);
      c.strokeStyle='#777b70';c.lineWidth=2;for(let i=8;i<128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.stroke()}
      c.strokeStyle='#ded9c7';c.lineWidth=4;c.strokeRect(4,4,120,120);
      c.fillStyle='#70746a';c.fillRect(20,19,30,12);c.fillRect(77,83,27,19);
      texNoise(c,128,128,1600,.18);
    });
    const shellMat=std(0xffffff,{roughness:1,map:wallTex}),roofs=new THREE.InstancedMesh(box(1,1,1),std(0xffffff,{roughness:1,map:farRoof}),slots.length);
    for(let floors=1;floors<=3;floors++){
      const group=slots.filter(v=>v.floors===floors);if(!group.length)continue;
      const geo=new THREE.BoxGeometry(1,1,1),uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*floors/3);
      const shell=new THREE.InstancedMesh(geo,shellMat,group.length);group.forEach((v,i)=>{
        q.rotation.set(0,v.a,0);q.position.set(v.x,v.h/2-.2,v.z);q.scale.set(v.w,v.h,v.d);q.updateMatrix();shell.setMatrixAt(i,q.matrix);
        shell.setColorAt(i,new THREE.Color([0x989481,0x858b79,0x908679,0xa49b85][i%4]));
      });shell.instanceMatrix.needsUpdate=true;g.add(shell);
    }
    slots.forEach((v,i)=>{
      q.rotation.set(0,v.a,0);q.position.set(v.x,v.h-.14,v.z);q.scale.set(v.w+.25,.13,v.d+.25);q.updateMatrix();roofs.setMatrixAt(i,q.matrix);
      roofs.setColorAt(i,new THREE.Color([0x838579,0x7d7a6e,0x8c8a77][i%3]));
    });
    roofs.instanceMatrix.needsUpdate=true;g.add(roofs);

  }
  // building / container / warehouse materials (textures shared)
  const winTex=canvasTex(128,256,(x,w,h)=>{x.fillStyle=town?'#625d51':'#7a7166';x.fillRect(0,0,w,h);texNoise(x,w,h,3000,.12);
    for(let r=0;r<4;r++)for(let c=0;c<2;c++){const lit=Math.random()<(town?.04:.18),br=Math.random()<(town?.7:.25);x.fillStyle=lit?'#b8a478':br?'#171a18':'#2a3340';x.fillRect(c*64+14,r*64+14,36,32);
      if(br){x.strokeStyle=town?'#a3916d':'#666';x.lineWidth=town?4:1;x.beginPath();x.moveTo(c*64+14,r*64+14);x.lineTo(c*64+50,r*64+46);x.stroke();
        if(town){x.strokeStyle='#725b3c';x.beginPath();x.moveTo(c*64+14,r*64+46);x.lineTo(c*64+50,r*64+14);x.stroke()}}x.fillStyle='rgba(0,0,0,.35)';x.fillRect(c*64+12,r*64+46,40,4)}});
  winTex.wrapS=winTex.wrapT=THREE.RepeatWrapping;const WM={},winM=(rx,ry)=>{rx=Math.max(1,Math.round(rx));ry=Math.max(.25,Math.round(ry*4)/4);const k=rx+','+ry;if(!WM[k]){const t=winTex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);WM[k]=new THREE.MeshStandardMaterial({map:t,roughness:.85})}return WM[k]};
  const corr=col=>canvasTex(64,64,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);for(let i=0;i<16;i++){x.fillStyle=i%2?'rgba(0,0,0,.22)':'rgba(255,255,255,.12)';x.fillRect(i*4,0,2,h)}texNoise(x,w,h,600,.15)});
  const cCols=['#b8402e','#2f6fb3','#3a8a4a','#c98a2a','#6a6f78'],cTex=cCols.map(c=>{const t=corr(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}),wTex=corr('#8a9098');wTex.wrapS=wTex.wrapT=THREE.RepeatWrapping;
 const CM={},cMat=(i,rx)=>{rx=Math.round(rx);const k=i+','+rx;if(!CM[k]){const t=cTex[i].clone();t.needsUpdate=true;t.repeat.set(rx,1);CM[k]=new THREE.MeshStandardMaterial({map:t,roughness:.6,metalness:.3})}return CM[k]};
  const roofM=std(town?0x47483e:0x55585e,{roughness:.9}),acM=std(town?0x80766a:0xa8acb4,{metalness:.4,roughness:town?.82:.5}),dk=std(town?0x292d28:0x222226);
  const blob=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,color:0x080808,opacity:.6});
  // Storefront dimensions in world metres: 2.15m entrance, 1.65m display
  // windows, 0.75m sill. Buildings remain the same roof height for jumps.
  const fronts=new Map(),front=(zone,W,H)=>{
    const key=[zone,W,H].join(':');if(fronts.has(key))return fronts.get(key);
    const R=surfaceSeed('shopfront:scale:'+key);
    const map=canvasTex(768,256,c=>{
      const P=v=>v*768/W,Q=v=>256-v*256/H,px=v=>v*768/W,py=v=>v*256/H;
      const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(P(x),Q(y+h),px(w),py(h))};
      const stone=['#757d77','#9a7660','#a19c84','#82766b'][zone],frame=['#4a5656','#70604b','#6f705e','#554f4a'][zone];
      rect(0,0,W,H,stone);
      // Masonry and horizontal plaster joints follow 30cm courses.
      for(let y=.12;y<H;y+=.28)for(let x=-.36;x<W;x+=.60){
        if(zone===1||zone===3){rect(x+(Math.round(y/.28)%2)*.3,y,.578,.263,['#8c6a51','#94765e','#80634d','#a17d62'][R()*4|0])}
        else if(R()<.22)rect(x,y,.58,.035,'#5b635b55')
      }
      rect(0,0,W,.28,'#4e5048');rect(0,H-.22,W,.22,'#686555');
      // Concrete piers, cornice and lintels.
      for(const x of [.05,W-.28])rect(x,.25,.23,H-.47,'#b1aa91');
      rect(0,H-.40,W,.08,'#474941');
      const doorW=zone===0?1.52:1.16,doorX=(W-doorW)/2;
      const bayCount=W>=13?3:2,span=(W-doorW-.7)/2;
      const window=(x,w,j)=>{
        const y=.70,hh=1.58,kind=R();rect(x-.055,y-.08,w+.11,hh+.14,frame);
        rect(x,y,w,hh,'#252c29');
        const gr=c.createLinearGradient(P(x),Q(y+hh),P(x+w),Q(y));gr.addColorStop(0,'#7c898176');gr.addColorStop(.55,'#49544d');gr.addColorStop(1,'#202622');
        c.fillStyle=gr;c.fillRect(P(x+.045),Q(y+hh-.045),px(w-.09),py(hh-.09));
        rect(x+w/2-.022,y,.044,hh,'#4b5047');
        rect(x,y+.66,w,.045,'#4b5047');
        if(kind<.55){
          c.save();c.beginPath();c.rect(P(x),Q(y+hh),px(w),py(hh));c.clip();
          for(let k=0;k<4;k++){
            const by=y+.14+k*.37,sl=(R()-.5)*.24;
            c.strokeStyle=['#a38d6c','#79684f','#b29d7c'][k%3];c.lineWidth=py(.16);c.beginPath();c.moveTo(P(x-.04),Q(by));c.lineTo(P(x+w+.05),Q(by+sl));c.stroke();
            rect(x+.09,by-.012,.028,.028,'#352f27');rect(x+w-.12,by+sl-.012,.028,.028,'#352f27');
          }
          c.restore();
        }else if(kind<.85){
          c.fillStyle='#19201c';c.beginPath();c.moveTo(P(x+.13),Q(y+hh-.10));c.lineTo(P(x+w*.6),Q(y+hh-.14));c.lineTo(P(x+w*.35),Q(y+.66));c.lineTo(P(x+w*.9),Q(y+.4));c.lineTo(P(x+.2),Q(y+.12));c.closePath();c.fill();
          c.strokeStyle='#a7b3a5';c.lineWidth=1.2;c.beginPath();c.moveTo(P(x+w*.53),Q(y+hh));c.lineTo(P(x+w*.35),Q(y+.66));c.lineTo(P(x+.08),Q(y+.42));c.stroke();
        }
      };
      for(let side=0;side<2;side++)for(let j=0;j<bayCount;j++){
        const step=span/bayCount,wx=side?doorX+doorW+.23+j*step:.32+j*step;
        window(wx+.09,Math.min(1.70,step-.25),j);
      }
      // The entrance is clearly a full-height loading/people door, not a window.
      rect(doorX-.07,.035,doorW+.14,2.24,frame);rect(doorX,.10,doorW,2.15,'#2c3330');
      if(zone===2){for(let y=.15;y<2.22;y+=.12)rect(doorX+.03,y,doorW-.06,.032,'#65685d');rect(doorX+.05,.14,doorW-.1,.20,'#77776a')}
      else{
        rect(doorX+.075,1.05,doorW-.15,1.05,'#4c5751');rect(doorX+.08,1.07,doorW-.16,.045,'#a8b1a0');
        rect(doorX+doorW/2-.027,.12,.054,2.1,'#585b50');
        rect(doorX+doorW-.26,.94,.13,.045,'#a0a49a');
        rect(doorX+.09,.15,doorW-.18,.66,'#454940');
      }
      // Rust drips, cracks, peeling paint and rubble are surface detail only.
      for(let i=0;i<95;i++){const x=R()*W,y=R()*H,ww=.025+R()*.05,hh=.08+R()*.33;rect(x,y,ww,hh,['#383d3555','#56452e66','#bb9f763f'][i%3])}
      c.strokeStyle='#3a3b32a0';c.lineWidth=1.2;for(let i=0;i<18;i++){let x=R()*W,y=H-.2;c.beginPath();c.moveTo(P(x),Q(y));for(let k=0;k<4;k++){x+=(R()-.5)*.24;y-=R()*.16;c.lineTo(P(x),Q(y))}c.stroke()}
      texNoise(c,768,256,5200,.10)
    });
    const m=new THREE.MeshStandardMaterial({map,roughness:.89,emissiveIntensity:0});fronts.set(key,m);return m
  };
  const accent=(town?[0x537b7e,0x85533d,0x5b7462,0x71676e]:[0x4abacd,0xc0583e,0x259584,0x76569d]).map(v=>std(v,{roughness:town?.85:.56})),iv=std(town?0xb7ad93:0xe4ddca,{roughness:town?.9:.7});
  const gold=cg('townBulbDead',()=>std(0x85745a,{roughness:.92}));

  const decks={};
  function deckMat(kind,zone){
    const id=kind+zone;if(decks[id])return decks[id];
    const R=surfaceSeed('roofs:'+kind),color=kind==='jump'?'#e4d7ae':kind==='land'?'#c9aa72':'#bfa393';
    const map=canvasTex(512,512,c=>{
      c.fillStyle=['#354b49','#514337','#424d3f','#484653'][zone];c.fillRect(0,0,512,512);
      for(let i=0;i<8;i++)for(let j=0;j<8;j++){
        c.fillStyle=[['#53605a','#45594f','#53625f','#414e48'],['#68594e','#605149','#635147','#554941'],['#52604b','#4d5949','#53634d','#485446'],['#5b5963','#4d4b58','#61606b','#484b54']][zone][R()*4|0];c.fillRect(i*64+1,j*64+1,62,62)
      }
      for(let i=0;i<170;i++){
        c.fillStyle=i%2?'#22293820':'#d7e3eb0e';c.beginPath();c.arc(R()*512,R()*512,R()*42,0,6.29);c.fill()
      }
      // Rust leaks around HVAC and cracked tar; keep the runway symbols untouched.
      for(let i=0;i<75;i++){const px=R()*512,py=R()*512,r=8+R()*40,g=c.createRadialGradient(px,py,0,px,py,r);
        g.addColorStop(0,['#2a261a62','#92553554','#777b4764'][i%3]);g.addColorStop(1,'#493f3000');c.fillStyle=g;c.fillRect(px-r,py-r,r*2,r*2)}
      c.strokeStyle='#1e241db9';c.lineWidth=1.8;for(let i=0;i<40;i++){let x=R()*512,y=R()*512;c.beginPath();c.moveTo(x,y);for(let j=0;j<5;j++){x+=(R()-.5)*22;y+=(R()-.5)*22;c.lineTo(x,y)}c.stroke()}
      for(let i=0;i<110;i++){const a=i%4,px=a%2?R()*512:a===0?8+R()*18:486+R()*18,py=a%2?a===1?8+R()*18:486+R()*18:R()*512;
        c.fillStyle=['#6b773f9e','#998f5468','#2f392894'][i%3];c.fillRect(px,py,3+R()*8,1+R()*6)}
      // Recessed runway panels and a dim halo inside the illuminated rim.
      c.save();c.shadowColor=color;c.shadowBlur=0;c.strokeStyle='#756f60';c.lineWidth=4;
      c.strokeRect(10,10,492,492);c.restore();
      c.fillStyle='#09142865';c.fillRect(119,28,274,456);
      const wash=c.createRadialGradient(256,246,14,256,246,213);
      wash.addColorStop(0,'#00000000');wash.addColorStop(1,color+'00');c.fillStyle=wash;c.fillRect(0,0,512,512);
      c.strokeStyle='#94a2b3';c.lineWidth=3;c.setLineDash([15,10]);c.strokeRect(26,26,460,460);c.setLineDash([]);
      for(let i=0;i<4;i++){
        c.save();c.translate(256,256);c.rotate(i*Math.PI/2);
        c.fillStyle=color;c.fillRect(-240,-245,114,8);c.fillRect(-245,-240,8,114);
        for(let j=-4;j<=4;j++){c.fillStyle=j%2?'#c5c6bf':'#293544';c.fillRect(j*16-8,-251,16,6)}
        c.restore()
      }
      c.strokeStyle=color;c.fillStyle=color;c.lineWidth=9;
      if(kind==='jump'){
        c.shadowBlur=0;c.shadowColor=color;
        for(let i=0;i<3;i++){c.beginPath();c.moveTo(174,100+i*55);c.lineTo(256,50+i*55);c.lineTo(338,100+i*55);c.stroke()}
        c.font='900 48px Arial';c.textAlign='center';c.fillText('JUMP',256,290);c.font='900 23px Arial';c.fillText(['МЕДПУНКТ','ВОКЗАЛ','ЕЛЕКТРО','УКРИТТЯ'][zone],256,402);
        for(const x of [142,370])c.fillRect(x,36,5,353)
      }else{
        c.beginPath();c.arc(256,256,132,0,6.29);c.stroke();
        c.lineWidth=3;c.beginPath();c.arc(256,256,147,0,6.29);c.stroke();
        c.textAlign='center';c.font='900 156px Arial';c.fillText(kind==='pad'?'H':'02',256,310);
        if(kind==='pad'){c.fillStyle='#ead0aa';c.font='900 29px Arial';c.fillText('EVAC  '+ 'ABCD'[zone],256,404)}
        else{c.fillStyle='#dfd5ba';c.font='900 25px Arial';c.fillText('ПОСАДКА',256,427)}
      }
      c.shadowBlur=0;c.fillStyle=['#33494a','#624333','#3c5341','#55454d'][zone];
      for(const x of [35,411]){
        c.fillRect(x,36,66,402);c.fillStyle='#e7e4d9';
        c.font='900 43px Arial';c.textAlign='center';c.fillText('ABCD'[zone],x+33,91);
        if(zone===2)for(let i=0;i<8;i++){c.fillRect(x+10,118+i*12,46,3)}
        c.strokeStyle='#90a4b7';c.lineWidth=2;
        if(zone===2)for(let i=0;i<3;i++){c.beginPath();c.arc(x+33,240+48*i,17,0,6.29);c.fillStyle='#142034';c.fill();c.stroke();
          c.save();c.translate(x+33,240+48*i);c.fillStyle='#657486';
          for(let n=0;n<6;n++){c.rotate(Math.PI/3);c.fillRect(-2,1,6,13)}c.restore()}
        c.fillStyle=['#445c58','#79523b','#516a51','#61525b'][zone]
      }
      texNoise(c,512,512,22000,.11)
    });
    return decks[id]=new THREE.MeshStandardMaterial({map,roughness:.83,emissiveMap:map,emissive:0xffffff,emissiveIntensity:0})
  }
  let ci=0;for(const r of f.rects){const [x,z,hw,hd,h,st]=r,b=new THREE.Group();b.position.set(x,0,z);g.add(b);
    const sh=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),blob);sh.scale.set(hw*2+2.4,1,hd*2+2.4);sh.position.y=.02;sh.renderOrder=-1;b.add(sh);
    if(st==='b'){
      const zone=Math.floor(f.rects.indexOf(r)/3);
      const m=new THREE.Mesh(new THREE.BoxGeometry(hw*2,h,hd*2),front(zone,2*hw,h));m.position.y=h/2;m.castShadow=m.receiveShadow=true;b.add(m);
      // Low-profile service strips keep the centre of every landing clear.
      const rail=new THREE.Group();rail.rotation.y=r[7]-Math.PI;b.add(rail);
      const rib=(mat,X,Y,Z,W,H,D)=>{const a=new THREE.Mesh(box(W,H,D),mat);a.position.set(X,h+.21+Y,Z);rail.add(a);return a};
      for(const s of [-1,1]){
        const X=s*hw*.78;
        if(zone===0){
          for(let j=0;j<3;j++){
            const Z=(j-1)*hd*.51;
            rib(dk,X,.08,Z,1.57,.14,hd*.43);
            for(let u=-1;u<=1;u++)rib(accent[0],X+u*.44,.17,Z,.34,.06,hd*.39)
          }
        }else if(zone===1){
          for(let j=-1;j<=1;j++){
            const Z=j*hd*.52;rib(dk,X,.085,Z,1.54,.15,hd*.41);
            for(let k=0;k<5;k++)rib(acM,X,.2,Z+(k-2)*.38,1.39,.09,.19).rotation.x=.36
          }
        }else if(zone===2){
          for(let j=-1;j<=1;j+=2){
            const Z=j*hd*.62;rib(iv,X,.04,Z,1.69,.06,1.69);
            rib(accent[2],X,.09,Z,1.38,.05,.43);rib(accent[2],X,.095,Z,.43,.05,1.38)
          }
        }else{
          for(let j=-3;j<=3;j++){rib(dk,X,.056,j*1.14,1.45,.1,.79);rib(gold,X,.122,j*1.14,1.23,.04,.12)}
        }
      }
      // Collapsed HVAC housings, spalled masonry and bent reinforcing bars:
      // these low silhouettes stay on the existing outer service strips,
      // well clear of the central landing/jump corridor.
      const damage=surfaceSeed('town:roofwreck:'+x+':'+z),rubbleM=[0x736b5b,0x443d32,0x8e7961,0x714c39].map(c=>cg('townRubble:'+c,()=>std(c,{roughness:.98}))),
        rustRebar=cg('townRoofRebar',()=>std(0x594638,{roughness:.9,metalness:.22}));
      for(const s of [-1,1]){
        const X=s*(hw-.78),Z=(damage()<.5?-1:1)*(hd-1.08);
        for(let j=0;j<7;j++){
          const px=X+(damage()-.5)*.8,pz=Z+(damage()-.5)*1.5,w=.19+damage()*.36,d=.18+damage()*.42;
          rib(rubbleM[j%4],px,.055+damage()*.09,pz,w,.095+damage()*.15,d).rotation.y=(damage()-.5)*1.9
        }
        // Thin fragments of rebar sit at, or hang over, this same broken service corner.
        for(let j=0;j<3;j++){
          const m=rib(rustRebar,X-s*.18,.22,Z+(j-1)*.27,.048,.045,.58);
          m.rotation.set(.22+(damage()-.5)*.5,s*.4,(damage()-.5)*.3)
        }
        const lid=rib(acM,X-s*.17,.105,Z-.5,.78,.055,.62);lid.rotation.y=s*.37;lid.rotation.x=.15
      }
      // The top face and collision plane share the same elevation.
      const slab=new THREE.Mesh(box(hw*2,.2,hd*2),roofM);slab.position.y=h+.1;slab.receiveShadow=true;b.add(slab);
      const deck=new THREE.Mesh(new THREE.PlaneGeometry(hw*2,hd*2).rotateX(-Math.PI/2),deckMat(r[6],zone));
      deck.rotation.y=r[7]-Math.PI;deck.position.y=h+.211;deck.receiveShadow=true;b.add(deck);
      const trim=cg('routeDead'+r[6],()=>std(r[6]==='jump'?0xb0a38b:r[6]==='pad'?0x9b8270:0xa79364,{roughness:.96}));
      for(let j=0;j<4;j++){
        const side=new THREE.Group();side.rotation.y=j*Math.PI/2;b.add(side);
        const bar=(mat,X,Y,Z,W,H,D)=>{const a=new THREE.Mesh(box(W,H,D),mat);a.position.set(X,Y,Z);side.add(a)};
        const doorW=zone===0?1.52:1.16,doorX=(2*hw-doorW)/2;
        const frame=zone===1?iv:acM,fac=hd+.035;
        // Real facade joinery: 5cm frames, modest 12cm stone sills and plinth.
        bar(dk,0,.13,hd+.035,hw*2,.24,.07);
        bar(frame,0,2.25,fac,doorW+.15,.085,.075);
        for(const sig of [-1,1])bar(frame,sig*(doorW/2+.037),1.13,fac,.075,2.24,.075);
        const bayCount=hw>=6.5?3:2,span=(2*hw-doorW-.7)/2;
        for(let k=0;k<2;k++)for(let n=0;n<bayCount;n++){
          const step=span/bayCount,wx=(k?doorX+doorW+.23+n*step:.32+n*step)+.09-hw,w=Math.min(1.70,step-.25);
          bar(iv,wx+w/2,.67,hd+.05,w+.12,.09,.13);
          for(const sig of [-1,1])bar(frame,wx+w*(sig===-1?0:1),1.49,fac,.055,1.58,.055);
          bar(frame,wx+w/2,2.28,fac,w+.06,.055,.055);
        }
        // Keep decorative roof trims below the landing surface.
        bar(trim,0,h-.19,hd+.05,hw*2,.12,.11);
        for(const sig of [-1,1])bar(iv,sig*(hw-.16),h*.49,hd+.035,.20,h-.32,.07);
      }

    }
    else if(st==='c'){
      const colId=ci++%cTex.length,col=cCols[colId],longX=hw>hd,levels=h>3?2:1;
      const sideM=cg('containerSideReal'+colId,()=>new THREE.MeshStandardMaterial({roughness:.78,metalness:.26,map:canvasTex(512,216,c=>{
        c.fillStyle=col;c.fillRect(0,0,512,216);
        for(let i=0;i<20;i++){let x=i*25.6;c.fillStyle='#00000039';c.fillRect(x+2,9,6,199);c.fillStyle='#ffffff25';c.fillRect(x+8,9,2,199)}
        c.fillStyle='#24282b88';c.fillRect(0,0,512,9);c.fillRect(0,207,512,9);
        c.fillStyle='#e7e2ce';c.font='bold 14px Arial';c.fillText('CARGO',30,29);
        const R=surfaceSeed('container:wall:'+colId);for(let i=0;i<80;i++){c.fillStyle='#6f46354f';c.fillRect(R()*512,R()*216,1+R()*3,2+R()*12)}
      })}));
      const endM=cg('containerEndReal'+colId,()=>new THREE.MeshStandardMaterial({roughness:.78,metalness:.23,map:canvasTex(216,216,c=>{
        c.fillStyle=col;c.fillRect(0,0,216,216);
        for(const x of [0,108]){c.strokeStyle='#20272a';c.lineWidth=4;c.strokeRect(x+4,5,100,206);
          c.fillStyle='#ffffff18';c.fillRect(x+9,11,90,194);
          for(const j of [24,77]){c.fillStyle='#a1aaa5';c.fillRect(x+j,14,4,185);c.fillStyle='#555a58';for(const y of [16,49,164,193])c.fillRect(x+j-4,y,12,5)}
          c.fillStyle='#363e40';for(const y of [24,99,181])c.fillRect(x+5,y,13,9);
          c.fillStyle='#aaa9a1';c.fillRect(x+35,116,29,5);
        }
        c.fillStyle='#e5e0cc';c.font='bold 11px Arial';c.fillText('22G1',117,30);c.fillText('MAX GROSS',117,44);
        c.fillStyle='#cea649';c.fillRect(174,151,23,13);c.fillStyle='#353b3b';c.fillRect(5,2,10,10);c.fillRect(201,2,10,10);c.fillRect(5,204,10,10);c.fillRect(201,204,10,10)
      })}));
      const roof=cg('containerRoofReal'+colId,()=>new THREE.MeshStandardMaterial({roughness:.88,metalness:.25,map:canvasTex(512,216,c=>{c.fillStyle=col;c.fillRect(0,0,512,216);for(let i=0;i<22;i++){c.fillStyle='#00000030';c.fillRect(i*24,8,7,200);c.fillStyle='#ffffff22';c.fillRect(i*24+7,8,2,200)}c.strokeStyle='#25272888';c.lineWidth=6;c.strokeRect(4,4,504,208)})}));
      for(let l=0;l<levels;l++){
        // Geometry envelope is exactly the same 6 x 2.4m / 2.6m height.
        const m=new THREE.Mesh(new THREE.BoxGeometry(hw*2,2.5,hd*2),longX?[endM,endM,roof,roof,sideM,sideM]:[sideM,sideM,roof,roof,endM,endM]);
        m.position.y=1.25+l*2.6;m.castShadow=m.receiveShadow=true;b.add(m);
        const rim=new THREE.Mesh(box(hw*2+.06,.1,hd*2+.06),roof);rim.position.y=2.5+l*2.6;b.add(rim)
      }
    }
    else{const t=wTex.clone();t.needsUpdate=true;t.repeat.set(hw*1.4,1);const wmm=new THREE.MeshStandardMaterial({map:t,roughness:.7,metalness:.3}),m=new THREE.Mesh(new THREE.BoxGeometry(hw*2,h,hd*2),wmm);
      m.position.y=h/2;m.castShadow=m.receiveShadow=true;b.add(m);for(let i=-1;i<=1;i++){const dr=new THREE.Mesh(box(2.6,3,.1),std(0x3a3d44,{metalness:.5}));dr.position.set(i*4.5,1.5,(z>0?-1:1)*(hd+.05));b.add(dr)}
      const rf=new THREE.Mesh(box(hw*2+.6,.3,hd*2+.6),zCorrM(hw,hd));rf.position.y=h+.15;b.add(rf);
      const sky=cg('zSkyM',()=>std(0x9ad0f0,{metalness:.3,roughness:.15,emissive:0x1a3040,emissiveIntensity:.6}));for(let i=-1;i<=1;i++){const sl=new THREE.Mesh(box(.9,.12,hd*1.6),sky);sl.position.set(i*hw*.55,h+.33,0);b.add(sl);
        const fr=new THREE.Mesh(box(1.05,.08,hd*1.6+.15),dk);fr.position.set(i*hw*.55,h+.3,0);b.add(fr)}
      for(let i=0;i<2;i++){const v=new THREE.Mesh(cyl(.35,.35,.5,12),acM);v.position.set((i?1:-1)*hw*.8,h+.55,(i?-1:1)*hd*.6);b.add(v);const hat=new THREE.Mesh(new THREE.ConeGeometry(.45,.25,12),acM);hat.position.set(v.position.x,h+.9,v.position.z);b.add(hat)}}}
  // The near bank stays low so the chase camera can see cars along the waterfront.
  if(town){
    const R=surfaceSeed('town:canal');
    const water=canvasTex(1024,128,c=>{
      c.fillStyle='#354844';c.fillRect(0,0,1024,128);
      for(let i=0;i<4300;i++){
        c.fillStyle=i%3?'#263c322e':'#98ac9b35';
        c.fillRect(R()*1024,R()*128,2+R()*23,.5+R()*1.25)
      }
      for(const x of [-48,-32,-16,0,16,32,48])for(let i=0;i<210;i++){
        const d=R();c.fillStyle='rgba(255,209,127,'+(.44*(1-d))+')';
        c.fillRect(512+x*1024/116+(R()-R())*(7+24*d)-4,d*96,1+R()*11,.8)
      }
    });
    const canal=new THREE.Mesh(new THREE.PlaneGeometry(116,15).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:water,roughness:.43}));
    canal.position.set(0,-.12,ZH+7.5);g.add(canal);
    const quay=(mat,x,y,z,w,h,d)=>{const a=new THREE.Mesh(box(w,h,d),mat);a.position.set(x,y,ZH+z);g.add(a)};
    for(const z of [1.15,13.8]){
      quay(roofM,0,.03,z,116,.22,2.4);
      for(let i=-57;i<58;i+=3){
        quay(acM,i,.18,z,2.96,.14,2.36);
        quay(dk,i,.53,z,.13,.69,.13)
      }
      quay(dk,0,.85,z,116,.1,.1)
    }
    for(const x of [-40,-12,16,44]){
      quay(dk,x,.06,4,4,.22,3.8);
      for(let i=0;i<11;i++)quay(accent[1],x,.21,2.5+i*.32,3.94,.09,.29);
      for(const sx of [-1,1])quay(dk,x+sx*1.83,.42,5.6,.24,1,.24)
    }
  }
  // perimeter: tall wall of buildings (town) or fence with stacked containers (yard)
  for(let k=0;k<4;k++){const w=new THREE.Group();w.rotation.y=k*Math.PI/2;g.add(w);
    if(town){for(let i=-ZH;i<ZH;i+=7){const c=i+3.5;if((k===0&&([-42,38].some(v=>Math.abs(c-v)<5)))||(k===1&&Math.abs(c+13)<5)||(k===2&&([-34,16].some(v=>Math.abs(c-v)<5)))||(k===3&&Math.abs(c+12)<5))continue;const h=(k===0?[3,5,4,3,6]:[6,10,14,8,17])[((i+ZH)/7+k)%5],wm=winM(2,Math.max(1,Math.round(h/3))/4),m=new THREE.Mesh(box(7,h,4),wm);
      m.position.set(i+3.5,h/2,ZH+(k===0?17:3));w.add(m);const ruined=(Math.round((i+ZH)/7)+k)%4===0;
      const rf=new THREE.Mesh(box(ruined?4.6:7.05,.3,4.05),roofM);rf.position.set(i+(ruined?2.3:3.5),h+.1,m.position.z);w.add(rf);
      if(ruined){
        // Exterior skyline blocks already lie beyond the rim. Ruined parapets
        // and protruding steel create a recognizable broken silhouette there.
        const rm=cg('townSkyRubble',()=>std(0x776b59,{roughness:.95})),iron=cg('townSkyRebar',()=>std(0x5c4331,{roughness:.9,metalness:.2}));
        for(let j=0;j<5;j++){const b=new THREE.Mesh(box(.42+j*.06,.2+.15*(j%3),.42),rm);
          b.position.set(i+4.4+j*.48,h+.19,m.position.z+(j%2?.54:-.54));b.rotation.y=.27*j;w.add(b)}
        for(let j=0;j<3;j++){const b=new THREE.Mesh(box(.06,.68,.06),iron);b.position.set(i+5.1+j*.42,h+.42,m.position.z-1.55);b.rotation.z=.24*(j-1);w.add(b)}
      }}}
    else{const fm=new THREE.MeshBasicMaterial({map:cg('fenceT',()=>{const t=canvasTex(64,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='rgba(200,205,210,.9)';x.lineWidth=2;for(let i=-64;i<128;i+=10){x.beginPath();x.moveTo(i,0);x.lineTo(i+64,64);x.stroke();x.beginPath();x.moveTo(i+64,0);x.lineTo(i,64);x.stroke()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(30,1.2);return t}),transparent:true,alphaTest:.3,side:THREE.DoubleSide});
      const fe=new THREE.Mesh(new THREE.PlaneGeometry(ZH*2,3),fm);fe.position.set(0,1.5,ZH+.2);w.add(fe);for(let i=-ZH;i<=ZH;i+=4){const p=new THREE.Mesh(cyl(.07,.07,3.2,5),acM);p.position.set(i,1.6,ZH+.2);w.add(p)}
      for(let i=-ZH+3;i<ZH;i+=6.5){const m=new THREE.Mesh(box(6,2.5,2.4),cMat((i*7&255)%cTex.length,4));m.position.set(i,1.25+((i|0)%2?2.55:0),ZH+3);w.add(m)}}
    const sol=new THREE.Mesh(box(ZH*2+1,1.2,.6),std(town?0x55565c:0x9a958a,{roughness:.9}));sol.position.set(0,.6,ZH-.2);sol.castShadow=sol.receiveShadow=true;w.add(sol)}
  // Two-storey ruins: actual openings, fractured floors and exposed rebar.
  // Four playable-map ruins use their own circular collision footprint; larger
  // ruins replace peripheral skyline sections beyond the road barrier.
  if(town){
    const R=surfaceSeed('town:collapsed-buildings'),mat=[0x8d7b68,0x765647,0x544d42,0xa09885].map(c=>std(c,{roughness:.98})),
      rebar=std(0x584438,{roughness:.94,metalness:.18}),char=std(0x2d2925,{roughness:1});
    const masonry=canvasTex(64,64,c=>{c.fillStyle='#a89f90';c.fillRect(0,0,64,64);for(let y=0;y<64;y+=8)for(let x=-16;x<64;x+=16){c.fillStyle=['#a0998b','#bbad9b','#857d72','#b2a08a'][R()*4|0];c.fillRect(x+(y%16?8:0)+1,y+1,14,6)}texNoise(c,64,64,400,.14)});mat[1].map=masonry;mat[1].color.setHex(0x99715b);
    const B=(p,m,x,y,z,w,h,d)=>{const a=new THREE.Mesh(box(w,h,d),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a};
    const fires=[],smoke=[];
    function ruin(x,z,a,scale=1,burning=true){
      const q=new THREE.Group();q.position.set(x,0,z);q.rotation.y=a;q.scale.setScalar(scale);g.add(q);
      q.name='half-destroyed two-storey building';
      B(q,mat[2],0,.16,0,3.8,.31,3.8);
      // remaining rear and left walls: real window holes at both storeys
      for(let f=0;f<2;f++){
        const y=.32+f*2.35;
        for(const z of [-1.76]){
          B(q,mat[0],-.12,y+.23,z,3.46,.46,.24);
          B(q,mat[1],-.6,y+2.05,z,2.52,.38,.24);
          for(const px of [-1.65,-.48,.65])B(q,mat[0],px,y+1.12,z,.35,1.98,.24);
          for(const px of [-1.05,.08])B(q,mat[3],px,y+.53,z,.9,.13,.32);
        }
        B(q,mat[0],-1.77,y+.25,-.2,.25,.5,3.12);
        for(const pz of [-1.48,-.26,.92])B(q,mat[1],-1.77,y+1.18,pz,.26,1.94,.34);
        B(q,mat[0],-1.77,y+2.04,-.76,.25,.39,2.14);
      }
      // broken intermediate slab with jagged exposed edge, visible from chase camera
      for(let j=0;j<5;j++){
        const d=[2.92,2.65,2.05,1.48,.79][j];B(q,mat[3],-1.47+j*.68,2.58,-1.62+d/2,.67,.22,d);
        if(j<4)B(q,mat[2],-1.46+j*.68,4.99,-1.55+[1.92,1.22,.55,.3][j]/2,.67,.22,[1.92,1.22,.55,.3][j]);
        const r=B(q,rebar,-1.48+j*.68,2.61,-1.62+d+.13,.045,.045,.55);r.rotation.x=.25*(j%3-1);
      }
      // partial front facade / broken columns on the first floor
      B(q,mat[1],-1.36,1.13,1.60,.7,1.87,.28);
      B(q,mat[0],-.49,.54,1.62,1.02,.76,.29).rotation.z=-.13;
      B(q,mat[1],1.53,.61,-.58,.42,1.0,1.7);
      for(let j=0;j<5;j++){
        const h=.14+R()*.38;B(q,mat[j%3],.3+j*.26,1.04+h/2,-1.74,.26,h,.22);
        const u=B(q,rebar,-1.7+j*.24,4.92+R()*.19,-.55+j*.14,.045,.62,.045);u.rotation.z=(R()-.5)*.8;
      }
      // Exposed brick, chunks of concrete and a fallen beam stay in footprint.
      for(let j=0;j<25;j++){
        const px=(R()-.5)*3.25,pz=(R()-.5)*3.1,sz=.16+R()*.34,h=.12+R()*.30;
        const c=B(q,mat[j%4],px,.32+h/2,pz,sz,h,sz*(.7+R()*.65));c.rotation.set(R()*.38,R()*6.28,R()*.26)
      }
      B(q,mat[2],.54,.56,.52,.24,.31,2.30).rotation.y=.52;
      B(q,char,.65,.36,.15,1.45,.09,1.18);
      if(burning){
        q.updateMatrixWorld(true);const v=q.localToWorld(new THREE.Vector3(.65,.48,.15));fires.push([v.x,v.y,v.z,scale]);
        smoke.push([v.x,v.z,scale]);
      }
      return q;
    }
    for(const [x,z,r,type,k] of f.obst)if(type==='ruin')ruin(x,z,k*Math.PI/2,1,true);
    // More damaged houses on the edge, deliberately outside drivable streets.
    for(const [x,z,a] of [[-60,-12,1.57],[60,13,-1.57],[-16,-60,0],[34,-60,.5],[-42,74,3.14],[38,74,3.14]])ruin(x,z,a,1.18,true);
    // Animated, soft flame sprites and smoke, localized to the ruined lots.
    // No point lights, no per-frame mesh creation and no extra damage zones.
    const ft=canvasTex(96,128,c=>{
      for(let i=0;i<8;i++){const k=i/8,x=48+Math.sin(i*2.4)*12,y=100-i*4,gr=c.createRadialGradient(x,y,1,x,y,18+8*k);
        gr.addColorStop(0,'rgba(255,244,155,.96)');gr.addColorStop(.35,'rgba(255,164,45,.85)');gr.addColorStop(.7,'rgba(230,67,13,.44)');gr.addColorStop(1,'rgba(168,37,8,0)');
        c.save();c.translate(x,y);c.scale(.65,1.55);c.translate(-x,-y);c.fillStyle=gr;c.fillRect(x-30,y-30,60,60);c.restore();
      }
      const gr=c.createLinearGradient(0,8,0,118);gr.addColorStop(0,'rgba(255,95,16,0)');gr.addColorStop(.48,'rgba(255,117,16,.68)');gr.addColorStop(.88,'rgba(255,228,104,.87)');gr.addColorStop(1,'rgba(255,70,0,0)');
      c.fillStyle=gr;c.beginPath();c.moveTo(20,114);c.bezierCurveTo(8,76,45,71,35,22);c.bezierCurveTo(68,46,74,63,59,80);c.bezierCurveTo(90,64,78,111,66,119);c.closePath();c.fill();
    });
    const st=canvasTex(128,128,c=>{
      for(let j=0;j<14;j++){const x=49+R()*30,y=42+R()*44,r=17+R()*27,gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(21,19,17,.62)');gr.addColorStop(.55,'rgba(39,35,30,.36)');gr.addColorStop(1,'rgba(60,55,50,0)');c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r)}
    });
    const F=[],S=[];
    for(const [x,y,z,k] of fires)for(let j=0;j<3;j++){
      const a=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,transparent:true,opacity:.94,depthWrite:false}));a.userData.keep=true;a.name='ruin fire';g.add(a);F.push({a,x,y,z,k,j});
    }
    for(const [x,z,k] of smoke)for(let j=0;j<3;j++){
      const a=new THREE.Sprite(new THREE.SpriteMaterial({map:st,transparent:true,opacity:.7,depthWrite:false}));a.userData.keep=true;a.name='ruin smoke';g.add(a);S.push({a,x,z,k,j});
    }
    mapAnim.push(decorAfterCamera(t=>{if(!g.visible)return;
      for(const {a,x,y,z,k,j} of F){if(!decorCadence(a,t,x,y+1.3*k,z,2.4*k,1.15*k))continue;const f=.88+.16*Math.sin(t*7+j*2+x)+.11*Math.sin(t*13+j);a.position.set(x+(j-1)*.39*k,y+(1.05+.12*j)*k*f,z+Math.sin(j*2.4)*.37*k);a.scale.set(1.13*k*f,2.12*k*f,1);a.material.opacity=.83+.12*Math.sin(t*9+j+x)}
      for(const {a,x,z,k,j} of S){if(!decorCadence(a,t,x+.42*k,6.75*k,z+.26*k,6.4*k,2.12*k))continue;const d=((t*.18+j/3+(x+z+200)*.012)%1+1)%1;a.position.set(x+d*.85*k,(2.9+d*7.7)*k,z+d*.52*k);a.scale.set((1.45+d*1.75)*k,(2.15+d*2.10)*k,1);a.material.opacity=(.71-.24*d)*Math.sin(d*Math.PI)}
    },g));
    g.userData.ruins={count:10,fire:F.length,smoke:S.length};
  }
  // lighting without posts in the road: lamps hang on building walls, neon signs on shop fronts, light spills on the sidewalk
  const NW=town?['БАР','КАРАНТИН','КІНО','АПТЕКА','ПІЦА','МОТЕЛЬ','ЕВАКУАЦІЯ','КАВА','ЗАКРИТО','ГОТЕЛЬ','SOS','СУШІ','НЕ ВХОДИТИ','ЛОМБАРД','ПИВО','НЕБЕЗПЕКА']
    :['СКЛАД 1','СКЛАД 2','ДОК 3','ПОРТ','ВАНТАЖ','ВИХІД','ОБЕРЕЖНО','ЗОНА Б','КРАН 2','ДОК 7','ПАЛИВО','СТОП','ВАГА','КПП','ЦЕХ 4','24/7'];
  const NC=town?[0xff7798,0x44e4f0,0xffba57,0x45e6bd,0xff895d,0xc896ff]:[0xff2bd6,0x2bf3ff,0xffe23b,0x7cff4f,0xff4b3b,0xb066ff],NCS=NC.map(c=>'#'+c.toString(16).padStart(6,'0'));
  const atlas=canvasTex(1024,1024,(x,w,h)=>{x.clearRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';
    NW.forEach((s,i)=>{const cx=(i%2)*512+256,cy=Math.floor(i/2)*128+64,col=NCS[i%NC.length];let fs=86;x.font=`900 ${fs}px Arial Black,Arial,sans-serif`;
      while(x.measureText(s).width>440&&fs>30){fs-=4;x.font=`900 ${fs}px Arial Black,Arial,sans-serif`}
      x.lineJoin='round';x.shadowColor=col;x.shadowBlur=26;x.strokeStyle=col;x.lineWidth=12;x.strokeText(s,cx,cy);x.shadowBlur=10;x.lineWidth=6;x.strokeText(s,cx,cy);
      x.shadowBlur=0;x.fillStyle='#fff';x.fillText(s,cx,cy);x.strokeStyle=col;x.lineWidth=3;x.strokeRect(cx-250+6,cy-64+8,488,112)})});
  const deadAtlas=town?canvasTex(1024,1024,(c,w,h)=>{
    const R=surfaceSeed('town:dead-adverts');c.textAlign='center';c.textBaseline='middle';
    NW.forEach((s,i)=>{const u=(i%2)*512,v=(i>>1)*128;
      c.fillStyle=['#524d3f','#484c42','#685244','#545955'][i%4];c.fillRect(u+5,v+6,502,116);
      c.strokeStyle='#967351';c.lineWidth=5;c.strokeRect(u+11,v+12,490,104);let fs=76;c.font='900 '+fs+'px Arial';
      while(c.measureText(s).width>442&&fs>24)c.font='900 '+(fs-=4)+'px Arial';
      c.fillStyle=i%4?'#c3af87':'#cb955a';c.fillText(s,u+256,v+65);
      for(let j=0;j<95;j++){c.fillStyle=['#3c322980','#291f1b6c','#b28c5e52'][j%3];c.fillRect(u+9+R()*490,v+10+R()*107,1+R()*15,1+R()*5)}
      for(let j=0;j<7;j++){let x=u+R()*512,y=v+8;c.strokeStyle='#291e1a85';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+(R()-.5)*22,y+10+R()*44);c.stroke()}
    })
  }):null;
  const deadSignM=town?new THREE.MeshStandardMaterial({map:deadAtlas,roughness:.98,side:THREE.DoubleSide}):null;
  const neonM=new THREE.MeshBasicMaterial({map:atlas,fog:false,toneMapped:false,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),
    flk=[neonM.clone(),neonM.clone()],backM=std(0x15151a,{roughness:.6}),
    tubeM=NC.map(c=>new THREE.MeshBasicMaterial({color:c,fog:false})),pools=[];
  // World X/Z matches the painted road UVs. Bake all soft pools into one map per arena.
  const pool=(x,z,yaw,offset,rx,rz,color,power)=>pools.push([x+Math.sin(yaw)*offset,z+Math.cos(yaw)*offset,yaw,rx,rz,color,power]);
  let si=Math.floor(Math.random()*NW.length),fi=0;
  // sign: parent-local position, facing direction (yaw), word index, width; spill drops light on the ground in front of it
  const sign=(par,x,y,z,yaw,w,opt={})=>{const i=opt.i!=null?opt.i:si++%NW.length,c=i%NC.length,h=w/4,s=new THREE.Group();s.position.set(x,y,z);s.rotation.order='YXZ';s.rotation.y=yaw;if(opt.roll)s.rotation.z=opt.roll;if(opt.tilt)s.rotation.x=-opt.tilt;par.add(s);
    const bk=new THREE.Mesh(box(w+.16,h+.16,.1),backM);s.add(bk);
    const ge=new THREE.PlaneGeometry(w,h),uv=ge.attributes.uv,u0=(i%2)*.5,v1=1-Math.floor(i/2)/8,v0=v1-1/8;
    for(let k=0;k<uv.count;k++)uv.setXY(k,u0+uv.getX(k)*.5,v0+uv.getY(k)/8);
    const outage=town;
    const fl=opt.flick||(town&&i%5===1)||(Math.random()<.12&&fi<6);if(fl)fi++;
    const f=new THREE.Mesh(ge,outage?deadSignM:fl?flk[fi%2]:neonM);f.position.z=.06;f.renderOrder=2;s.add(f);
    if(!outage&&!opt.noSpill)pool(x,z,yaw,opt.sd||1.4,w*1.25,opt.sl||3.8,NC[c],.49);
    return s};
  const lamp=(par,x,y,z,yaw,col)=>{const l=new THREE.Group();l.position.set(x,y,z);l.rotation.y=yaw;par.add(l);
    const arm=new THREE.Mesh(box(.12,.12,.7),dk);arm.position.z=.35;l.add(arm);const hd=new THREE.Mesh(box(.5,.16,.34),dk);hd.position.set(0,-.05,.72);l.add(hd);
    const tint=col||(town?0xf5b972:0xd5f2ff),outage=town;
    const lens=new THREE.Mesh(box(.51,.095,.35),cg('streetLens'+tint+outage,()=>new THREE.MeshBasicMaterial({color:outage?0x36372b:tint,fog:false})));
    lens.position.set(0,-.14,.72);l.add(lens);
    const gl=new THREE.Sprite(cg('streetGlow'+tint,()=>Object.assign(glowMat(tint),{fog:false,opacity:.8})));
    gl.position.set(0,-.19,.88);gl.scale.setScalar(town?2.45:3);if(!outage)l.add(gl);
    if(!outage)pool(x,z,yaw,2.9,5.6,6.6,tint,town?.63:.59)};
  // Posts stay inside the perimeter barrier, with their heads facing the road.
  for(let k=0;k<4;k++)for(const d of (town?[-48,-32,-16,0,16,32,48]:[-28,-14,0,14,28])){
    const a=k*Math.PI/2,x=Math.sin(a)*(ZH-.32)+Math.cos(a)*d,z=Math.cos(a)*(ZH-.32)-Math.sin(a)*d;
    const post=new THREE.Mesh(cyl(.085,.14,4.6,6),dk);post.position.set(x,2.3,z);g.add(post);
    lamp(g,x,4.6,z,a+Math.PI)
  }
  // faces of a rect that look onto a street: [outward yaw, local offset to the face, face half length]
  const faces=r=>{const [x,z,hw,hd]=r,o=[];
    for(const [yaw,ox,oz,len] of [[0,0,hd,hw],[Math.PI,0,-hd,hw],[Math.PI/2,hw,0,hd],[-Math.PI/2,-hw,0,hd]]){
      const px=x+Math.sin(yaw)*(Math.abs(ox||oz)+1),pz=z+Math.cos(yaw)*(Math.abs(ox||oz)+1);
      if(f.rects.some(q=>q!==r&&Math.abs(px-q[0])<q[2]+.5&&Math.abs(pz-q[1])<q[3]+.5))continue;o.push([yaw,ox,oz,len])}return o};
  if(town){let bi=0;for(const r of f.rects){const [x,z,hw,hd,h]=r,fs=faces(r);bi++;
      const zone=Math.floor((bi-1)/3),id=[[2,6,14],[4,8,7],[3,1,15],[9,5,11]][zone][(bi-1)%3];
      for(const [yaw,ox,oz,len] of fs){
        sign(g,x+ox+Math.sin(yaw)*.16,Math.min(h-.42,2.89),z+oz+Math.cos(yaw)*.16,yaw,2.9,{i:id})
      }
      const face=fs[bi%fs.length],yaw=face[0];
      lamp(g,x+face[1]+Math.cos(yaw)*(face[3]-.8),2.85,z+face[2]-Math.sin(yaw)*(face[3]-.8),yaw);
      // Wall-mounted signal at the outer corner. Its support never intrudes into the drive lane.
      const signal=new THREE.Group(),lx=x+face[1]+Math.cos(yaw)*(face[3]-.45),lz=z+face[2]-Math.sin(yaw)*(face[3]-.45);
      signal.position.set(lx,1.98,lz);signal.rotation.y=yaw;g.add(signal);
      const shell=new THREE.Mesh(box(.35,.82,.16),dk);shell.position.z=.19;signal.add(shell);
      const off=new THREE.MeshBasicMaterial({color:0x393e3d}),on=new THREE.MeshBasicMaterial({color:bi%2?0x4aff95:0xff6047});
      for(let k=0;k<3;k++){
        const lens=new THREE.Mesh(cyl(.10,.10,.04,10),off);
        lens.rotation.x=Math.PI/2;lens.position.set(0,.25-k*.25,.292);signal.add(lens);
      }
    }
    // tall rooftop billboards on the outer ring of buildings, facing the arena
    for(let k=1;k<1;k++)for(let i=-ZH+7;i<ZH-3;i+=14){const a=k*Math.PI/2,lx=i+3,lz=ZH-.14,px=lx*Math.cos(a)+lz*Math.sin(a),pz=-lx*Math.sin(a)+lz*Math.cos(a);
      sign(g,px,rnd(4.2,5.6),pz,a+Math.PI,rnd(4.2,5.4),{sd:2.2,sl:3.5})}}
  else{// warehouses: big name over the doors, floodlights on the roof edge
    for(const r of f.rects.filter(q=>q[5]==='w')){const [x,z,hw,hd,h]=r,s=z>0?-1:1;
      sign(g,x,h-1.3,z+s*(hd+.08),s>0?0:Math.PI,6.4,{i:x<0?0:1,sd:2,sl:4});
      for(const dx of [-hw+1.2,hw-1.2])lamp(g,x+dx,h-.4,z+s*hd,s>0?0:Math.PI,0xfff4dc);
      sign(g,x+s*(hw+.08),2.8,z,s>0?Math.PI/2:-Math.PI/2,3.2,{})}
    // container stacks get dock numbers and warning signs
    let ci2=0;for(const r of f.rects.filter(q=>q[5]==='c')){if(ci2++%2){const [x,z,hw,hd,h]=r,yaw=hw>hd?(z<0?Math.PI:0):(x<0?-Math.PI/2:Math.PI/2);lamp(g,x+Math.sin(yaw)*hw,h-.25,z+Math.cos(yaw)*hd,yaw,0xffd798);continue}const [x,z,hw,hd,h]=r,fs=faces(r);if(!fs.length)continue;const [yaw,ox,oz]=fs[0];
      sign(g,x+ox+Math.sin(yaw)*.06,Math.min(h,2.6)-.7,z+oz+Math.cos(yaw)*.06,yaw,2.4,{})}
    // fence floodlights at the corners (outside the play area) and gate signs
    for(const side of [-1,1])for(const dz of [-1,1])lamp(g,side*4,7,dz, dz>0?0:Math.PI,0xffde96);
    for(let k=0;k<4;k++){const a=k*Math.PI/2,lz=ZH-.1;sign(g,lz*Math.sin(a)+(k%2?0:8)*Math.cos(a),2.4,lz*Math.cos(a)-(k%2?0:8)*Math.sin(a),a+Math.PI,3.4,{sd:1.6})}}
  top.material.emissiveMap=canvasTex(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
    ctx.translate(w/2,h/2);ctx.scale(w/(2*ZH),h/(2*ZH));
    for(const [x,z,a,rx,rz,col,power] of pools){
      ctx.save();ctx.translate(x,z);ctx.rotate(-a);ctx.scale(rx,rz);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1),rgb=[col>>16,(col>>8)&255,col&255].join(',');
      for(const [r,m] of [[0,1],[.28,.82],[.72,.24],[1,0]])grad.addColorStop(r,'rgba('+rgb+','+power*m+')');
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
    }
  });
  top.material.emissive.setHex(0xffffff);top.material.emissiveIntensity=town?0:.08;top.material.userData.base=top.material.emissiveIntensity;g.userData.street=top.material;
  mapAnim.push(t=>{if(!g.visible)return;const a=Math.sin(t*23)>.2||Math.sin(t*1.7)>-.6,b=(t*1.3%4)>.25||(t*9%1)<.5;flk[0].opacity=town?.79+.2*Math.sin(t*3)+(a?0:-.22):a?1:.12;flk[1].opacity=town?.83+.15*Math.sin(t*2.7)+(b?0:-.22):b?1:.15;});
  // landmarks that match the solid obstacles: fountain in the town square, crane legs in the yard
  if(town){
    const R=surfaceSeed('old-city:plaza'),bronze=std(0x7d7560,{roughness:.86,metalness:.25}),iron=std(0x3d4941,{roughness:.84}),cream=std(0xa69e82,{roughness:.92}),brick=std(0x795442,{roughness:.9});
    const mint=std(0x67796a,{roughness:.97}),amber=std(0xb6a17b,{roughness:.85});
    const add=(p,geo,m,x,y,z)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);p.add(a);a.castShadow=!m.isMeshBasicMaterial;a.receiveShadow=true;return a};
    const B=(p,m,x,y,z,w,h,d)=>add(p,box(w,h,d),m,x,y,z);
    const C=(p,m,x,y,z,r,h,n=12)=>add(p,cyl(r,r,h,n),m,x,y,z);
    const node=(p,x,y,z,a=0)=>{const b=new THREE.Group();b.position.set(x,y,z);b.rotation.y=a;p.add(b);return b};
    // Clock tower: the dial advances with the chase timer.
    const clock=node(g,0,0,0,Math.PI/4),hands=[];
    // A circular fountain frames the historic clock tower. The basin fits
    // the original 2.2-unit collision circle; the tower still shows its timer.
    C(clock,iron,0,.14,0,2.19,.28,32);
    C(clock,cream,0,.30,0,2.12,.16,32);
    C(clock,std(0x455b43,{metalness:.1,roughness:.77}),0,.39,0,2.025,.035,32);
    const rim=add(clock,new THREE.TorusGeometry(2.07,.105,8,40),cream,0,.47,0);rim.rotation.x=Math.PI/2;
    C(clock,iron,0,.53,0,1.48,.29,24);C(clock,bronze,0,.69,0,1.38,.08,24);
    const water=std(0x4a5e48,{metalness:.05,roughness:.6});
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,px=Math.sin(a)*1.8,pz=Math.cos(a)*1.8;
      C(clock,bronze,px,.43,pz,.085,.09,8);
      // Short arc of water from each nozzle toward the basin centre.
      const v=[];for(let j=0;j<=7;j++){const t=j/7,r=1.8-.39*t;v.push(new THREE.Vector3(Math.sin(a)*r,.49+.48*Math.sin(Math.PI*t),Math.cos(a)*r))}
      // Broken pumps: just stagnant shallow water, with a few small leaves inside the existing basin.
      if(i%3===0)add(clock,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v),8,.015,5,false),water,0,-.39,0);
      C(clock,std(0x777e43),Math.sin(a+.32)*1.93,.413,Math.cos(a+.32)*1.93,.084,.016,8)
    }
    B(clock,brick,0,2,0,1.9,3,1.9);
    for(const y of [.8,2.87,3.2,5.48])B(clock,bronze,0,y,0,2.35,.17,2.35);
    B(clock,iron,0,4.32,0,2.22,2.2,2.22);
    for(let i=0;i<4;i++){
      const side=node(clock,0,0,0,i*Math.PI/2);
      for(const s of [-1,1])B(side,cream,s*.91,1.87,.94,.18,1.92,.17);
      for(const x of [-.38,0,.38])B(side,amber,x,1.96,.97,.18,1.25,.04);
      const face=node(side,0,4.35,1.15);face.rotation.x=-.19;
      C(face,bronze,0,0,0,1.03,.22,24).rotation.x=1.57;
      C(face,amber,0,0,.13,.9,.06,24).rotation.x=1.57;
      for(let j=0;j<12;j++){const a=j*Math.PI/6;B(face,iron,.76*Math.sin(a),.76*Math.cos(a),.18,.065,.16,.03).rotation.z=-a}
      const hand=node(face,0,0,.21);hand.userData.keep=true;hands.push(hand);
      B(hand,iron,0,.31,0,.085,.67,.04);B(face,iron,-.2,.11,.21,.56,.11,.04).rotation.z=-.52
    }
    add(clock,cyl(.25,1.91,1.46,4),std(0x4f7062,{roughness:.9}),0,6.26,0).rotation.y=Math.PI/4;
    C(clock,bronze,0,7.36,0,.084,1);C(clock,amber,0,7.88,0,.16,.25);
    mapAnim.push(()=>{if(g.visible&&G)for(const h of hands)h.rotation.z=-G.T*Math.PI/30});
    const bark=std(0x604238),leaf=new THREE.PlaneGeometry(1,1);
    const rod=(p,m,a,b,r)=>{const u=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(u),mid=u.addScaledVector(d,.5);
      const o=C(p,m,mid.x,mid.y,mid.z,r,d.length(),7);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o};
    const foliage=[88,73,35,46,22,29].map(hue=>new THREE.MeshLambertMaterial({side:THREE.DoubleSide,alphaTest:.44,map:canvasTex(192,192,ctx=>{
      const random=surfaceSeed('leaves'+hue);
      for(let j=0;j<20;j++){
        const a=j*2.4,r=Math.sqrt(random())*65,x=96+r*Math.cos(a),y=96+r*Math.sin(a);
        for(let l=0;l<75;l++){
          const t=random()*6.28,d=random()*25;
          ctx.fillStyle='hsl('+(hue+random()*15-7)+','+(hue>60?28:37)+'%,'+(16+j*.82+random()*18)+'%)';
          ctx.beginPath();ctx.ellipse(x+d*Math.cos(t),y+d*Math.sin(t),3+random()*5,2+random()*2,t,0,6.29);ctx.fill()
        }
      }
    })}));
    for(let i=0;i<4;i++){
      const side=node(clock,0,0,0,i*Math.PI/2);
      for(let j=-3;j<=3;j++)rod(side,bronze,[j*.33,5.56,1.36],[j*.045,6.99,.18],.026);
      for(const x of [-.85,.85])B(side,cream,x,4.32,1.12,.075,2.1,.07);
      for(let j=0;j<8;j++)B(side,iron,0,1.48+j*.15,1.01,1.13,.034,.05)
    }
    C(clock,bronze,0,7.02,0,.32,.16);C(clock,iron,0,7.15,0,.21,.15);
    for(const [x,z,r,kind,i] of f.obst.slice(1).filter(o=>o[3]!=='tram')){
      if(kind==='ruin')continue;
      const p=node(g,x,0,z,i*Math.PI/2);
      C(p,iron,0,.14,0,r,.28,16);
      if(kind==='tree'){
        C(p,cream,0,.33,0,r-.09,.19,16);C(p,bark,0,.45,0,r-.2,.09);
        C(p,bark,0,1.61,0,.18,2.46,8);
        const hue=[0,2,4,0][i];
        for(let j=0;j<13;j++){
          const a=j*2.4,d=j<9?1.03:j<14?.67:.29,y=2.28+j*.114,dx=Math.cos(a)*d,dz=Math.sin(a)*d;
          rod(p,bark,[0,Math.min(2.72,y-1),0],[dx,y,dz],.052);
          if(j%5===0)continue;const frond=add(p,leaf,foliage[hue+j%2],dx,y,dz);
          frond.scale.set(1.95+R()*.31,1.8+R()*.35,1);frond.rotation.set(-.84-R()*.7,a,0,'YXZ');
        }
        // Small planters and flower beds are within the existing tree island.
        for(let k=0;k<15;k++){
          const a=k*2.4,rr=.56+R()*.49,px=Math.sin(a)*rr,pz=Math.cos(a)*rr;
          C(p,std(0x5f6740),px,.59,pz,.055,.26+R()*.14,5);
          C(p,std([0x937d41,0x665c39,0x928564][k%3]),px,.71,pz,.07,.07,5)
        }
        for(const s of [-1,1]){B(p,bronze,0,.6,s*1.17,1.48,.12,.43);for(const l of [-1,1])B(p,iron,l*.54,.36,s*1.17,.09,.55,.09)}
      }else{
        const tint=accent[i],base=i%2?brick:iron;
        B(p,base,0,.87,0,2.8,1.27,2.14);B(p,iron,0,1.85,0,2.59,1.12,1.95);
        for(const s of [-1,1]){
          B(p,cream,0,1.29,s*1.1,3.08,.12,.44);
          for(let j=-3;j<=3;j++)B(p,j%2?bronze:iron,j*.32,1.57,s, .2,.3+R()*.29,.14);
          for(const d of [-1,1])B(p,cream,s*1.26,1.85,d,.13,1.44,.14);
          for(let j=-4;j<=4;j++){if((j+s+i+8)%5===0)continue;const panel=B(p,j%2?tint:cream,j*.385,2.6-(j%3===0?.12:0),s*.76,.39,.14,1.65);panel.rotation.x=s*(.29+(j%3===0?.16:0));panel.rotation.z=j%4===0?.12:0}
        }
        for(const s of [-1,1]){
          for(let j=-4;j<=4;j++){
            const x=j*.385;
            B(p,j%2?tint:cream,x,2.29,s*1.52,.38,.19,.055);
            C(p,j%4?bronze:amber,x,2.13,s*1.46,.045,.085,6);
            for(const l of [-1,1])B(p,j%2?bronze:cream,x+l*.12,1.41,s*1.21,.095,.15,.1)
          }
          for(const d of [-1,1])rod(p,bronze,[d*1.29,1.69,s],[d*1.29,2.29,s*1.5],.038);
          for(let j=-6;j<=6;j++)B(p,bronze,j*.2,.82,s*1.075,.046,.83,.03)
        }
        B(p,bronze,0,2.9,0,3.48,.11,.14)
      }
    }
    // Vintage red and cream two-way streetcar, moving on the painted rails.
    // 2.2 wide, 6.9 long; the low round colliders closely follow its outline.
    const wornMetal=(color,key)=>new THREE.MeshStandardMaterial({roughness:.87,map:canvasTex(256,128,c=>{
      const R=surfaceSeed('town:worn-tram:'+key);c.fillStyle=color;c.fillRect(0,0,256,128);
      for(let i=0;i<170;i++){const x=R()*256,y=R()*128;c.fillStyle=['#6e483450','#393b2e44','#b2a08138'][i%3];c.fillRect(x,y,1+R()*9,1+R()*4)}
      for(let i=0;i<45;i++){const x=R()*256,y=R()*128,l=6+R()*35,g=c.createLinearGradient(x,y,x,y+l);g.addColorStop(0,'#4e302a90');g.addColorStop(1,'#5d403200');c.fillStyle=g;c.fillRect(x,y,1+R()*3,l)}
    })});
    const tram=node(g,TOWN_TRAM.x,0,TOWN_TRAM.b),tramRed=wornMetal('#884c40','red'),tramCream=wornMetal('#b5aa88','cream'),
      tramGlass=std(0x3d4744,{roughness:.65,metalness:.05}),tramRoof=wornMetal('#62635c','roof');
    tram.userData.keep=true;g.userData.tram=tram;
    // Keep this group outside the static merge and shadow bake; its contact
    // shadow travels with the model.
    const tramShadow=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),blob);
    tramShadow.scale.set(3.2,1,7.8);tramShadow.position.y=.024;tramShadow.renderOrder=-1;tram.add(tramShadow);
    B(tram,iron,0,.38,0,1.84,.36,6.55);
    B(tram,tramRed,0,.88,0,2.16,.83,6.75);
    B(tram,tramCream,0,1.87,0,2.10,1.18,6.75);
    B(tram,tramRoof,0,2.51,0,2.24,.24,6.83);
    for(const s of [-1,1]){
      B(tram,bronze,s*1.085,1.32,0,.035,.075,6.62);
      for(let j=-3;j<=3;j++){
        const z=j*.89;if(j===0)continue;
        B(tram,iron,s*1.059,1.94,z,.035,.77,.78);
        B(tram,tramGlass,s*1.081,1.95,z,.025,.66,.67);
        if(j%2===0)B(tram,cream,s*1.092,2.02,z,.024,.52,.034);
      }
      // Two-leaf central boarding door, 1.04m wide and 1.98m high.
      B(tram,iron,s*1.091,1.46,0,.055,1.98,1.04);
      for(const d of [-1,1]){B(tram,tramCream,s*1.122,1.46,d*.253,.037,1.91,.47);B(tram,tramGlass,s*1.144,1.96,d*.253,.022,.67,.34);B(tram,bronze,s*1.15,1.14,d*.115,.035,.16,.045);}
      B(tram,iron,s*1.09,.46,0,.14,.08,1.12);
      for(const z of [-2.15,2.15]){
        C(tram,iron,s*.73,.36,z,.30,.15,12).rotation.z=Math.PI/2;
        C(tram,bronze,s*.81,.36,z,.18,.04,10).rotation.z=Math.PI/2
      }
      B(tram,iron,0,1.94,s*3.395,1.65,.85,.04);
      for(const dx of [-.42,.42])B(tram,tramGlass,dx,1.95,s*3.423,.74,.72,.035);
      B(tram,iron,0,.42,s*3.43,1.73,.14,.12);
      for(const dx of [-.68,.68]){
        C(tram,bronze,dx,.88,s*3.42,.14,.08,12).rotation.x=Math.PI/2;
        C(tram,amber,dx,.88,s*3.47,.10,.035,10).rotation.x=Math.PI/2
      }
      B(tram,iron,0,2.38,s*3.395,.68,.22,.07);
      B(tram,amber,0,2.38,s*3.445,.54,.125,.02)
    }
    B(tram,iron,0,2.72,0,1.46,.13,1.8);
    for(const s of [-1,1]){
      rod(tram,iron,[s*.57,2.75,-.72],[s*.57,3.33,.13],.036);
      rod(tram,iron,[s*.57,3.33,.13],[s*.57,2.78,.93],.036)
    }
    B(tram,iron,0,3.36,.13,1.64,.07,.095);
    // Warm weathered destination sign on the roof, readable from the chase view.
    const routeSign=cg('town-tram-route',()=>new THREE.MeshBasicMaterial({map:canvasTex(256,96,c=>{
      c.fillStyle='#293038';c.fillRect(0,0,256,96);c.strokeStyle='#c5975b';c.lineWidth=5;c.strokeRect(3,3,250,90);
      c.fillStyle='#ffe0a2';c.textAlign='center';c.font='bold 36px Arial';c.fillText('01  EVAC',128,45);c.font='bold 22px Arial';c.fillText('ОСТАННІЙ РЕЙС',128,76)
    })}));
    const routePlate=add(tram,new THREE.PlaneGeometry(1.7,.638).rotateX(-Math.PI/2),routeSign,0,2.645,2.53);
    // Evacuation pack and warning strips. Shared static geometry, two
    // permanent roots controlled by match-clock state; no per-frame allocs.
    const padBoxes=[],evacCrate=std(0x68776a,{roughness:.7,metalness:.28}),
      evacTrim=std(0x343d39,{roughness:.82}),evacGlow=new THREE.MeshBasicMaterial({color:0xb6f8cf});
    for(const Z of TOWN109.z){
      const pg=node(g,TOWN109.x,.045,Z);pg.userData.keep=true;
      const crate=node(pg,0,0,0);crate.userData.keep=true;
      B(crate,evacCrate,0,.49,0,1.33,.81,.95);
      B(crate,evacTrim,0,.93,0,1.38,.12,.98);
      for(const s of [-1,1]){B(crate,evacTrim,s*.51,.51,0,.14,.86,.98);B(crate,evacGlow,s*.53,1.002,0,.10,.018,.56)}
      B(crate,evacGlow,0,1.005,0,.71,.025,.17);B(crate,evacGlow,0,1.007,0,.17,.025,.63);
      const ring=new THREE.Mesh(new THREE.RingGeometry(1.84,2.02,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x62ffcc,transparent:true,opacity:.8,depthWrite:false}));
      ring.position.y=.013;pg.add(ring);pg.visible=false;padBoxes.push({g:pg,crate,ring})
    }
    const warnTex=canvasTex(64,128,c=>{
      c.clearRect(0,0,64,128);c.fillStyle='#ffae44';
      for(let j=0;j<128;j+=16){c.fillRect(1,j,5,10);c.fillRect(58,j,5,10)}
      for(const j of [7,110]){c.beginPath();c.moveTo(12,j+9);c.lineTo(32,j);c.lineTo(52,j+9);c.lineTo(32,j+4);c.closePath();c.fill()}
    });
    const signal=new THREE.Mesh(new THREE.PlaneGeometry(3.35,12.8).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({map:warnTex,color:0xffffff,transparent:true,depthWrite:false}));
    signal.userData.keep=true;signal.position.set(TOWN_TRAM.x,.052,TOWN_TRAM.b);signal.visible=false;g.add(signal);
    g.userData.evac109={pads:padBoxes,signal};
    // Small moored launches outside the play boundary.
    for(const x of [-35,11,39]){
      const p=node(g,x,0,ZH+6,R()*.23);
      add(p,cyl(1,.74,.57,10),cream,0,.14,0).scale.set(3.35,1,1.15);
      add(p,cyl(.91,.91,.08,10),bronze,0,.45,0).scale.set(3.35,1,1.15);
      B(p,iron,.4,.87,0,2.38,.8,1.6);B(p,cream,.4,1.31,0,2.62,.12,1.83);
      for(const d of [-1,1]){
        for(let i=-1;i<=1;i++)B(p,amber,.4+i*.69,.86,d*.81,.57,.36,.04);
        for(let i=-2;i<=2;i++)C(p,cream,i,.65,d*.89,.027,.41,6);
        rod(p,cream,[-2,.85,d*.89],[2,.85,d*.89],.027);
        rod(p,cream,[-2,.85,d*.89],[-3,.76,0],.027);
        for(const i of [-1.6,1.53])add(p,new THREE.TorusGeometry(.23,.067,6,16),iron,i,.4,d*1.01)
      }
      B(p,iron,.65,1.4,0,.92,.07,1.12);B(p,mint,.65,1.45,0,.78,.03,.96);
      for(let i=-5;i<=5;i++)B(p,cream,-1.89+i*.156,.51,0,.135,.043,1.23);
      C(p,iron,-.5,1.82,0,.048,1);C(p,mint,-.5,2.34,0,.105,.15)
    }
  }
  else{const ye=std(0xe8b020,{metalness:.3,roughness:.5});for(const [x,z] of f.obst.filter(o=>o[2]<1))
      {const l=new THREE.Mesh(box(.8,7,.8),ye);l.position.set(x,3.5,z);l.castShadow=true;g.add(l)}
    for(const sx of [-1,1]){const bm=new THREE.Mesh(box(.6,.7,3),ye);bm.position.set(sx*4,7.2,0);bm.castShadow=true;g.add(bm)}
    const br=new THREE.Mesh(box(9,.8,.9),ye);br.position.set(0,7.8,0);br.castShadow=true;g.add(br);
    const hk=new THREE.Mesh(box(1.2,.5,.8),std(0x30343e));hk.position.set(rnd(-2,2),7.2,0);g.add(hk);const cb=new THREE.Mesh(cyl(.03,.03,4,4),MAT.dark);cb.position.set(hk.position.x,5,0);g.add(cb)}
  // loose props (barrels, crates, debris): positions only, they are built per match and can be pushed around

  floaters(g,6,town?0x2a3328:0x5a5048,ZH+14)}

{const ds=new Set(deco);field.traverse(o=>{if(ds.has(o))o.userData.keep=true});staticAO102.captures("soccer",field,[field],null,deco);mergeDeep(field)}
// baked contact shadows: a soft dark patch under everything that stands on the play mat
function bakeContact(g,gy){g.updateMatrixWorld(true);const bb=new THREE.Box3(),sz=new THREE.Vector3(),c=new THREE.Vector3(),add=[];
  const M=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,color:0x2a1408,opacity:.55,polygonOffset:true,polygonOffsetFactor:-2});
  g.traverse(o=>{if(!o.isMesh||!o.visible||o.material===M||o.isSprite)return;bb.setFromObject(o);bb.getSize(sz);bb.getCenter(c);
    if(bb.min.y<gy-.15||bb.min.y>gy+.35||sz.y<.25||sz.x>7||sz.z>7||sz.x*sz.z<.04)return;add.push([c.x,c.z,sz.x,sz.z])});
  const geo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),inv=new THREE.Matrix4().copy(g.matrixWorld).invert();
  for(const [x,z,w,d] of add){const m=new THREE.Mesh(geo,M);const v=new THREE.Vector3(x,gy+.015,z).applyMatrix4(inv);m.position.copy(v);m.scale.set(w*1.45+.5,1,d*1.45+.5);m.renderOrder=-1;g.add(m)}}
if(mapGroups.toys){bakeContact(mapGroups.toys,0);const bb=new THREE.Box3();mapGroups.toys.updateMatrixWorld(true);mapGroups.toys.traverse(o=>{if(o.isMesh&&bb.setFromObject(o).max.y<-1)o.receiveShadow=false})}for(const k of ['beach','city','bridge','crater'])if(mapGroups[k])bakeContact(mapGroups[k],0);
// One vertex-colour batch per parent. All dimensions below are in world units.
(function landscape(){
 const stone=new THREE.DodecahedronGeometry(1,0),blade=new THREE.ConeGeometry(1,1,4);
 function batch(parent,key,draw){
  const pieces=[],R=surfaceSeed(key),o=new THREE.Object3D();
  const part=(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
   pieces.push([geo,new THREE.Color(color),o.matrix.clone()])
  };
  draw(part,R);
  if(!pieces.length)return;
  const mesh=new THREE.Mesh(vcMerge(pieces),vcMat('landscape',{roughness:.92}));
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
 }
 for(const key of ['mill','farm','vine','grave'])batch(mapGroups[key],key,(part,R)=>{
  function tuft(x,z,tall){
   const palette=key==='grave'?[0x46432e,0x737042,0x575637]:[0x527034,0x869638,0xa9a846];
   for(let j=0;j<7;j++){
    const a=R()*6.28,h=(.23+R()*.38)*(tall?1.8:1);
    part(blade,palette[j%3],x+.17*Math.cos(a),h*.4,z+.17*Math.sin(a),.055,h,.09,R()*.6,a,R()*.55)
   }
   if(tall&&R()<.55){
    part(blade,0x757532,x,.49,z,.037,1.05,.037);
    part(stone,0x925332,x,1,z,.05,.22,.05)
   }
   const s=.09+R()*.28;
   part(stone,R()<.5?0x736d5b:0x99978c,x+.23,.015,z+.16,s,s*.62,s*.8,.2,R()*3)
  }
  if(key==='mill')for(let i=0;i<110;i++){
   const z=R()*38-19,s=i%2?1:-1;
   if(MBR.some(b=>Math.abs(z-b.z)<b.w/2+.5)||s>0&&z<-14)continue;
   tuft(mrx(z)+s*(MRW+.16+R()*.36),z,true)
  }
  if(key==='farm')for(let i=0;i<47;i++){
   const a=R()*6.28;tuft((FPOND.rx+.24)*Math.cos(a),(FPOND.rz+.24)*Math.sin(a),i%4===0)
  }
  if(key==='vine')for(const [a,z,b] of VSEGS)for(let x=a+.25;x<b;x+=.78)tuft(x,z+(R()-.5)*.8,false);
 });
 batch(beachTop,'tideline',(part,R)=>{
  for(let i=0;i<132;i++){
   const a=R()*6.28,r=islF(a)*(.9+.085*R()),s=.04+R()**3*.25;
   part(stone,[0xd2a97c,0x94684c,0xffebc3,0x997d6b][i%4],r*Math.cos(a),.008,r*Math.sin(a),s/BA,s*.45,s/BB)
  }
 });
 stone.dispose();blade.dispose()
})();
(function optimizeDecor(){const groups=Object.values(mapGroups),vis=groups.map(g=>g.visible);groups.forEach(g=>g.visible=true);
  for(const o of [derbyTop,beachTop,cityTop,toysTop,...bridgeHalves,...pbLaneArrows,pbPlunger.rod,pbPlunger.knob,...pbFunnels.flatMap(f=>[f.f,f.w,f.n])])if(o)o.userData.keep=true;
  const all=[];groups.forEach(g=>g.traverse(o=>{if(o!==g)all.push(o)}));
  const snap=o=>{const m=o.material&&!Array.isArray(o.material)?o.material:null;return o.position.toArray().concat(o.quaternion.toArray(),o.scale.toArray(),[o.visible?1:0]).map(v=>v.toFixed(4)).join(',')+(m?matKey(m)+(m.uniforms?'':''):'')};
  const s0=new Map(all.map(o=>[o,snap(o)]));
  for(const t of [1.3,4.7,9.1,15.2,23.9])for(const f of mapAnim)try{f(t,.016)}catch(e){}
  for(const o of all)if(snap(o)!==s0.get(o))o.userData.keep=true;
  // Capture AO lightmap sources before the static merge discards the original
  // contact transforms. Only same-platform casters participate in shrinkable maps.
  for(const [key,g] of Object.entries(mapGroups)){
    const roots=key==='crater'?[derbyTop]:key==='beach'?[beachTop]:key==='city'?[cityTop]:key==='toys'?[toysTop]:key==='bridge'?bridgeHalves:[g];
    if(key==='parking')staticAO102.captures(key,g,roots,[-PKX,PKX,-PKZ,PKZ],deco);
    else if(key==='beach'){const scale=beachTop.scale.clone();beachTop.scale.set(BA,1,BB);staticAO102.captures(key,g,roots,null,deco);beachTop.scale.copy(scale);beachTop.updateMatrixWorld(true)}
    else staticAO102.captures(key,g,roots,null,deco)
  }
  staticAO102.captures('bomb',bombArena,[bombArena],null,[...deco,bombWall,...bombLamps]);
  // everything static that is left after merging goes into the baked shadow: casts and receives, drawn only by the baked sun
  const mark=o=>{for(const c of o.children){if(c.userData.keep&&!c.userData.aoKeep102||c.isSprite||c.isLight)continue;
    if(c.isMesh&&!c.isInstancedMesh&&!c.isSkinnedMesh&&!Array.isArray(c.material)&&!c.material.isShaderMaterial&&!c.material.isMeshBasicMaterial&&!c.material.transparent&&c.material.colorWrite!==false){c.castShadow=true;c.receiveShadow=true;c.layers.set(5)}
    mark(c)}};
  groups.forEach((g,i)=>{occ102.collectSources(g);mergeDeep(g,1);colorMerge(g,true);mark(g);if(g===mapGroups.ztown||g===mapGroups.grave)sectorizeDecor(g);occ102.collectTargets(g);g.visible=vis[i]})})();
(function toyStaticRoom76(){
 const root=mapGroups.toys;
 function visit(o,furniture=false){
  if(o===toysTop||o===toysLegs||o===toysOld||o.userData.anim)return;
  furniture=furniture||o.name.startsWith('toy72:')&&!o.name.startsWith('toy72:window')&&!o.name.startsWith('toy72:trim');
  if(o.isMesh){
   const mat=o.material,solid=mat&&!Array.isArray(mat)&&!mat.transparent&&!mat.isMeshBasicMaterial&&!mat.isShaderMaterial;
   if(solid&&(furniture||(o.layers.mask&32))){
    o.layers.set(6);o.receiveShadow=true;
    // Back wall is decorative and has no physical window cutout. Treat it
    // and floor as receivers, not opaque walls blocking the evening sun.
    o.castShadow=furniture;
   }
  }
  for(const c of o.children)visit(c,furniture)
 }visit(root);
})();
bakeShadows();
$('load').remove();
ui('home');
try{applyGfx()}catch(e){console.warn(e)}
