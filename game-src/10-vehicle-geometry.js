// ---------- car bodies modelled in Blender (blender/build_cars.py -> models/*.glb); the code-built bodies below stay as the fallback ----------
const GLB={},carModelUnavailable=new Set(),GLBM={Glass:MAT.glass,DRL:new THREE.MeshBasicMaterial({color:0xf1fbff}),Head:MAT.head,Tail:MAT.tail,Amber:MAT.amber,Plate:MAT.plate};
const GLBC={Carbon:[0x12141a,.33,.32],Band:[0x13141a,.31,.325],Housing:[0x181b24,.47,.23],Signal:[0xffbd78,.17,.28],MetalBlack:[0x464951,.61,.32],MeshWeave:[0x272b30,.32,.49],Reflector:[0xa2b9cb,.45,.28],Garnet:[0x630e20,.26,.24],Swing:[0x171820,.47,.29],Chrome:[0xd6e2ff,1,.18],Steel:[0x8a9099,.85,.35],Black:[0x0c0c10,0,.6],Trim:[0x111114,.2,.45],Gloss:[0x060608,.4,.12],Dark:[0x1a1a20,0,.8],Interior:[0x3b3540,0,.85],
  Seat:[0x1f1d24,0,.75],White:[0xf4f4f4,0,.35],Yellow:[0xffd23f,0,.3],Red:[0xff2a3a,.1,.35],Copper:[0xc87a30,.7,.3]};
// S550 headlamps. Three solid light guides and a recessed projector per side.
GLBM.Weave=std(0x161921,{metalness:.39,roughness:.33,flatShading:true});
GLBM.Slat=std(0x323742,{metalness:.56,roughness:.29,flatShading:true});
GLBM.BadgeSilver=std(0xe0e7f2,{metalness:.55,roughness:.27,flatShading:true,emissive:0x727581});
GLBM.BadgeBlack=std(0x080a0e,{metalness:.08,roughness:.56,flatShading:true});
GLBM.RearLED=new THREE.MeshBasicMaterial({color:0xff1925,toneMapped:false});
GLBM.Ruby=std(0x940611,{roughness:.23,metalness:.18,flatShading:true});
GLBM.RearInset=new THREE.MeshBasicMaterial({color:0x66030b,toneMapped:false});
GLBM.TriBar=new THREE.MeshBasicMaterial({color:0xe8f7ff});
GLBM.TriCore=new THREE.MeshBasicMaterial({color:0xfff9e7});
GLBM.Cover=std(0xb4cee4,{roughness:.12,metalness:.18,transparent:true,opacity:.115,depthWrite:false,envMapIntensity:1.35,flatShading:false});
GLBM.Optic=std(0x688ab3,{roughness:.08,metalness:.38,transparent:true,opacity:.39,depthWrite:false,envMapIntensity:1.6,flatShading:false});
GLBM.PanelGap=new THREE.MeshBasicMaterial({color:0x100e0b,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});
const glbMat=(n,paint)=>{if(n==='Paint')return paint;if(GLBM[n])return GLBM[n];const [c,mt,r]=GLBC[n]||[0x808080,0,.6];
  return GLBM[n]=std(c,{metalness:mt,roughness:r,flatShading:false,envMapIntensity:mt>.5?.95:.6})};
// Rebuild the GT500 body meshes once after Draco decoding. The source splits
// vertices at panel seams; averaging by index alone leaves sharp reflections.
function finishStormShell(g){
 const p=g.attributes.position,idx=g.index;
 if(!idx||!p||g.attributes.uv)return g;
 const points=[],byPosition=new Map(),remap=new Uint32Array(p.count);
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=x+','+y+','+z;
   if(!byPosition.has(k)){
     byPosition.set(k,points.length);points.push({x,y,z,groups:[]})
   }
   remap[i]=byPosition.get(k)
 }
 const bins=new Map(),radius=.115,cell=(x,y,z)=>x+64*y+4096*z;
 const nodes=[],indices=[];
 for(let i=0;i<idx.count;i+=3){
   const a=points[remap[idx.getX(i)]],b=points[remap[idx.getX(i+1)]],c=points[remap[idx.getX(i+2)]];
   const u=b.x-a.x,v=b.y-a.y,w=b.z-a.z,l=c.x-a.x,m=c.y-a.y,n=c.z-a.z;
   let x=v*n-w*m,y=w*l-u*n,z=u*m-v*l;
   const area=Math.sqrt(x*x+y*y+z*z);
   if(area<1e-10)continue;
   x/=area;y/=area;z/=area;
   // Split returns and true creases. Coincident smooth corners now share an index.
   for(const q of [a,b,c]){
     let group=q.groups.find(h=>x*h.x+y*h.y+z*h.z>.765);
     if(!group){
       group={x,y,z,q,k:nodes.length,sx:0,sy:0,sz:0};nodes.push(group);q.groups.push(group)
     }
     const weight=Math.sqrt(area);
     group.sx+=x*weight;group.sy+=y*weight;group.sz+=z*weight;
     indices.push(group.k)
   }
   // Sample at uniform surface density so narrow triangles and trim do not
   // dominate broad panels. A spatial hash bounds the local filtering work.
   const steps=Math.min(14,Math.max(1,Math.ceil(Math.sqrt(Math.max(u*u+v*v+w*w,l*l+m*m+n*n,(l-u)**2+(m-v)**2+(n-w)**2))/.046)));
   const mass=area/(steps*steps);
   for(let j=0;j<steps;j++)for(let k=0;k<steps-j;k++)for(let side=1;side<=(j+k+1<steps?2:1);side++){
     const t=(j+side/3)/steps,r=(k+side/3)/steps;
     const X=a.x+t*u+r*l,Y=a.y+t*v+r*m,Z=a.z+t*w+r*n;
     const key=cell(Math.floor(X/radius),Math.floor(Y/radius),Math.floor(Z/radius));
     let bucket=bins.get(key);if(!bucket){bucket=[];bins.set(key,bucket)}
     bucket.push(X,Y,Z,x,y,z,mass)
   }
 }
 const pos=[],nor=[];
 for(const h of nodes){
   const {x,y,z}=h.q,L=Math.hypot(h.sx,h.sy,h.sz)||1,nx=h.sx/L,ny=h.sy/L,nz=h.sz/L;
   const base=cell(Math.floor(x/radius),Math.floor(y/radius),Math.floor(z/radius));
   let X=nx*.00017,Y=ny*.00017,Z=nz*.00017;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
     const bin=bins.get(base+cell(i,j,k));if(!bin)continue;
     for(let q=0;q<bin.length;q+=7){
       const dx=bin[q]-x,dy=bin[q+1]-y,dz=bin[q+2]-z;
       const d=1-(dx*dx+dy*dy+dz*dz)/(radius*radius);if(d<=0)continue;
       const a=bin[q+3],b=bin[q+4],c=bin[q+5],dot=a*nx+b*ny+c*nz;
       if(dot<.69)continue;
       const plane=dx*a+dy*b+dz*c;
       const weight=bin[q+6]*d*d*Math.min(1,(dot-.69)*6)/(1+plane*plane*4800);
       X+=weight*a;Y+=weight*b;Z+=weight*c
     }
   }
   const len=Math.hypot(X,Y,Z)||1;
   pos.push(x,y,z);nor.push(X/len,Y/len,Z/len)
 }
 const out=new THREE.BufferGeometry();
 out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));out.setIndex(indices);return out
}
// Keep the factory mirror's real lens and signal, but shorten the
// exaggerated diagonal arm without changing its attachment to the door.
// Apply the same body-space deformation to each complete source component.
function fitStormMirror(g,material){
 if(!['Gloss','Chrome','Amber'].includes(material))return g;
 const p=g.attributes.position,n=g.attributes.normal,idx=g.index,count=idx?idx.count:p.count;
 const near=i=>Math.abs(p.getX(i))>.755&&p.getY(i)>.85&&p.getY(i)<1.035&&p.getZ(i)>.15&&p.getZ(i)<.52;
 const parent=Array.from({length:count/3},(_,i)=>i),by=new Map(),groups=new Map();
 function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(let i=0;i<count;i++){
   const k=idx?idx.getX(i):i,key=[p.getX(k),p.getY(k),p.getZ(k)].map(v=>Math.round(v*1e5)).join(','),f=Math.floor(i/3);
   if(by.has(key))parent[find(f)]=find(by.get(key));else by.set(key,f)
 }
 for(let i=0;i<count;i+=3){
   const f=find(i/3);if(!groups.has(f))groups.set(f,{valid:true,out:false,vertices:new Set()});
   const q=groups.get(f);
   for(let j=i;j<i+3;j++){const k=idx?idx.getX(j):j;q.vertices.add(k);if(!near(k))q.valid=false;if(Math.abs(p.getX(k))>.80)q.out=true}
 }
 for(const q of groups.values())if(q.valid&&q.out){
   for(const i of q.vertices){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sign(x),a=Math.abs(x);
     // Keep the entire inner mount unchanged. Move the housing a small
     // amount towards the forward sail, compressing its fore/aft overhang.
     const u=clamp((a-.78)/.09,0,1),t=u*u*(3-2*u),td=u>0&&u<1?6*u*(1-u)/.09:0;
     const X=s*(a-.04*t*(a-.78)),Y=.927+(y-.927)*(1+.06*t),Z=.39+(z-.39)*(1-.18*t)+.018*t;
     p.setXYZ(i,X,Y,Z);
     if(n){
       const ny=n.getY(i)/(1+.06*t),nz=n.getZ(i)/(1-.18*t);
       const nx=(n.getX(i)-s*td*(.06*(y-.927)*ny+(-.18*(z-.39)+.018)*nz))/(1-.04*(t+(a-.78)*td));
       const L=Math.hypot(nx,ny,nz)||1;n.setXYZ(i,nx/L,ny/L,nz/L);
     }
   }
 }
 p.needsUpdate=true;if(n)n.needsUpdate=true;return g;
}
function parseCarGlb(sc,id){sc.updateMatrixWorld(true);let spec=null;const parts=[],glows=[];
  sc.traverse(o=>{if(o.userData&&o.userData.paty)spec=JSON.parse(o.userData.paty);
    if(o.isMesh){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(id==='storm')fitStormMirror(g,o.material.name);parts.push({geo:id==='storm'&&['Paint','Gloss','Swing'].includes(o.material.name)?finishStormShell(g):g,mat:o.material.name})}
    else if(o.name.startsWith('glow_'))glows.push({kind:o.name.split('_')[1],pos:new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)})});
  if(!spec||!parts.length)throw new Error('car model has no body or spec');return {spec,parts,glows}}
// Download the selected car first. Leave room for Telegram and the map on mobile.
const carQueue=[],activeCars=new Set(),waitingCars=new Map();
// No speculative model work while driving or while the WebView is hidden.
// One background download leaves the other slot available for the visible car.
const carMenuWaiters=new Set(),carDecodeQueue=[];
let carDecoding=false;
const carMenuOpen=()=>screen!=='hud'&&!document.hidden&&!window.__fpsProbe91;
const carPriority=()=>showId||save.sel;
async function carMenuGate(){
  while(!carMenuOpen())await new Promise(resolve=>carMenuWaiters.add(resolve))
}
function wakeCarWork(){
  if(!carMenuOpen())return;
  for(const resolve of carMenuWaiters)resolve();
  carMenuWaiters.clear();pumpCarDecode();pumpCars()
}
function carDecode(id,run){
  return new Promise((resolve,reject)=>{carDecodeQueue.push({id,run,resolve,reject});pumpCarDecode()})
}
function pumpCarDecode(){
  if(carDecoding||!carMenuOpen()||!carDecodeQueue.length)return;
  const i=carDecodeQueue.findIndex(e=>e.id===carPriority());
  const task=carDecodeQueue.splice(i<0?0:i,1)[0];carDecoding=true;
  // The promise holds the single decode slot through postprocessing too.
  Promise.resolve().then(async()=>{await carMenuGate();return task.run()})
    .then(task.resolve,task.reject).finally(()=>{carDecoding=false;pumpCarDecode()})
}
async function carDeadline(run,onTimeout){
  let timer;
  try{return await Promise.race([Promise.resolve().then(run),new Promise((_,reject)=>{
    timer=setTimeout(()=>{onTimeout&&onTimeout();reject(Error('timeout'))},22000)
  })])}finally{clearTimeout(timer)}
}
let modelLibraries=null,dracoCar=null;
function modelScripts(){
  if(THREE.GLTFLoader&&THREE.DRACOLoader)return Promise.resolve();
  if(!modelLibraries){
    const script=name=>new Promise((resolve,reject)=>{
      if(THREE[name])return resolve();
      const el=document.createElement('script');
      el.src='https://unpkg.com/three@0.128.0/examples/js/loaders/'+name+'.js';
      el.onload=resolve;el.onerror=reject;document.head.appendChild(el)
    });
    modelLibraries=Promise.allSettled(['GLTFLoader','DRACOLoader'].map(script)).finally(()=>modelLibraries=null)
  }
  return modelLibraries
}
function showLoadedCar(id){
  if(carMenuOpen()&&showId===id)setShowCar(id,showCol)
}
async function loadBody({id,attempt}){
  const abort=new AbortController();
  try{
    await carMenuGate();
    if(!THREE.GLTFLoader||(id==='storm'&&!THREE.DRACOLoader))await carDeadline(modelScripts);
    await carMenuGate();
    const ver=id==='storm'?39:id==='bolt'?27:['gt','spring','hatch','cube','magnet','dozer','monster'].includes(id)?24:22;
    const path='models/'+id+'.glb?v='+ver;
    const url=attempt?new URL(path+'&retry='+Date.now(),'https://lexar522.github.io/paty-cars/').href:path;
    const data=await carDeadline(async()=>{
      // A fetch already in flight may finish, but no new parse starts in HUD.
      const res=await fetch(url,{signal:abort.signal,cache:attempt?'no-store':'default'});
      if(!res.ok)throw Error('HTTP '+res.status);
      const data=await res.arrayBuffer();
      if(data.byteLength<20||new DataView(data).getUint32(0,true)!==0x46546c67)throw Error('invalid glb');
      return data
    },()=>abort.abort());
    GLB[id]=await carDecode(id,async()=>{
      await carMenuGate();
      const ld=new THREE.GLTFLoader();
      if(id==='storm'){
        if(!dracoCar){
          dracoCar=new THREE.DRACOLoader();
          dracoCar.setDecoderPath((attempt?'https://unpkg.com/':'https://cdn.jsdelivr.net/npm/')+'three@0.128.0/examples/js/libs/draco/');
          if(attempt)dracoCar.setDecoderConfig({type:'js'})
        }
        ld.setDRACOLoader(dracoCar)
      }
      const g=await carDeadline(()=>new Promise((ok,fail)=>ld.parse(data,'',ok,fail)),()=>abort.abort());
      // Draco may have finished while playing. Defer the synchronous shell work.
      await carMenuGate();
      if(abort.signal.aborted)throw Error('cancelled');
      return parseCarGlb(g.scene,id)
    });
    carModelUnavailable.delete(id)
  }catch(e){
    if(id==='storm'&&dracoCar){dracoCar.dispose();dracoCar=null}
    if(attempt<2){
      waitingCars.set(id,setTimeout(()=>{
        waitingCars.delete(id);carQueue[carPriority()===id?'unshift':'push']({id,attempt:attempt+1});pumpCars()
      },attempt?2500:650))
    }else{carModelUnavailable.add(id);console.warn('Car unavailable',id,e)}
  }finally{
    activeCars.delete(id);pumpCars()
  }
  showLoadedCar(id)
}
function pumpCars(){
  if(!carMenuOpen())return;
  while(activeCars.size<2&&carQueue.length){
    const preferred=carPriority(),i=carQueue.findIndex(e=>e.id===preferred);
    // Keep at most one speculative job, and reserve the second slot for demand.
    if(i<0&&[...activeCars].some(id=>id!==preferred))return;
    const item=carQueue.splice(i<0?0:i,1)[0];
    if(GLB[item.id]||activeCars.has(item.id))continue;
    activeCars.add(item.id);loadBody(item)
  }
}
function retryBody(id){
  if(!CAR[id]||CAR[id].builtIn||GLB[id]||activeCars.has(id))return;
  clearTimeout(waitingCars.get(id));waitingCars.delete(id);
  const old=carQueue.findIndex(e=>e.id===id);if(old!==-1)carQueue.splice(old,1);
  carModelUnavailable.delete(id);carQueue.unshift({id,attempt:1});pumpCars();showLoadedCar(id)
}
function loadCarModels(){
  const cars=CARS.filter(c=>!c.builtIn).sort((a,b)=>Number(b.id===save.sel)-Number(a.id===save.sel));
  for(const {id} of cars)if(!activeCars.has(id)&&!GLB[id]&&!carQueue.some(q=>q.id===id))carQueue.push({id,attempt:0});
  pumpCars();
  $('carPreviewStatus').onclick=()=>{if(carModelUnavailable.has(showId))retryBody(showId)};
  window.addEventListener('online',()=>{
    for(const id of new Set([...carModelUnavailable,...waitingCars.keys()]))retryBody(id)
  });
  document.addEventListener('visibilitychange',()=>{
    if(carMenuOpen()){wakeCarWork();if(showId)showLoadedCar(showId)}
  })
}
// ---------- arenas modelled in Blender (models/map_<key>.glb): <key>_top shrinks with the arena, <key>_room stays; obst_*/wall_* nodes become colliders ----------
const MAPGLB={},mapTop=k=>k==='toys'?toysTop:null;
function parseMapGlb(key,sc){sc.updateMatrixWorld(true);const top=sc.getObjectByName(key+'_top'),room=sc.getObjectByName(key+'_room'),col=[],bb=new THREE.Box3(),sz=new THREE.Vector3(),c=new THREE.Vector3();
  if(!top&&!room)throw new Error('map model has no '+key+'_top/'+key+'_room');
  const found=[],isC=o=>/^(obst|wall)_/.test(o.name);sc.traverse(o=>{if(isC(o)&&!(o.parent&&isC(o.parent)))found.push(o)});
  for(const o of found){bb.setFromObject(o);bb.getSize(sz);bb.getCenter(c);const m=o.matrixWorld.clone();o.parent.remove(o);o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);
    const ob=new THREE.Group(),inner=o;ob.add(inner);m.decompose(inner.position,inner.quaternion,inner.scale);inner.position.x-=c.x;inner.position.z-=c.z;
    col.push({wall:o.name[0]==='w',x:c.x,z:c.z,hw:sz.x/2,hd:sz.z/2,obj:ob})}
  if(room)room.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  const legs=[];if(key==='toys'&&room){const ms=[];room.traverse(o=>{if(o.isMesh)ms.push(o)});
    for(const o of ms){let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);const P=g.attributes.position,N=g.attributes.normal,keep=[],q={};
      for(let i=0;i<P.count;i+=3){let inLeg=true,cx=0,cz=0;for(let j=0;j<3;j++){const x=P.getX(i+j),y=P.getY(i+j),z=P.getZ(i+j);cx+=x;cz+=z;if(Math.abs(Math.abs(x)-17)>2.2||Math.abs(Math.abs(z)-13)>2.2||y>-1.1||y<-17.5)inLeg=false}
        const key2=(cx>0?1:0)+(cz>0?2:0);(inLeg?(q[key2]=q[key2]||[]):keep).push(i)}
      if(!Object.keys(q).length)continue;
      const sub=(idx,dx,dz)=>{const pa=new Float32Array(idx.length*9),na=new Float32Array(idx.length*9);idx.forEach((i,n)=>{for(let j=0;j<3;j++){pa[n*9+j*3]=P.getX(i+j)-dx;pa[n*9+j*3+1]=P.getY(i+j);pa[n*9+j*3+2]=P.getZ(i+j)-dz;if(N){na[n*9+j*3]=N.getX(i+j);na[n*9+j*3+1]=N.getY(i+j);na[n*9+j*3+2]=N.getZ(i+j)}}});
        const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(pa,3));r.setAttribute('normal',new THREE.BufferAttribute(na,3));if(!N)r.computeVertexNormals();return r};
      const inv=new THREE.Matrix4().copy(o.matrixWorld).invert(),rest=sub(keep,0,0);rest.applyMatrix4(inv);o.geometry=rest;
      for(const k2 in q){const bx=(k2&1?1:-1)*17,bz=(k2&2?1:-1)*13,m=new THREE.Mesh(sub(q[k2],bx,bz),o.material);m.castShadow=true;m.receiveShadow=true;m.userData.bx=bx;m.userData.bz=bz;legs.push(m)}}}if(top)top.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.geometry.computeBoundingBox();const h=o.geometry.boundingBox.max.y-o.geometry.boundingBox.min.y;o.castShadow=h>.2}});
  for(const q of col)q.obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  return {top,room,col,legs}}
function applyMapGlb(key){const M=MAPGLB[key],g=mapGroups[key],T=mapTop(key);if(!M||!g)return;
  if(key==='toys'){toysOld.visible=false;toyImportedTop72(M);if(M.legs.length){toysLegs.children.slice().forEach(o=>toysLegs.remove(o));for(const m of M.legs){m.position.set(m.userData.bx*TOY_X*(MP&&MP.map==='toys'?MP.k:1),0,m.userData.bz*TOY_Z*(MP&&MP.map==='toys'?MP.k:1));toysLegs.add(m)}}const tex=T.userData.matTex;if(M.top)M.top.traverse(o=>{if(o.isMesh&&o.material&&o.material.name==='PlayMat'){o.material=toySurface74(new THREE.MeshStandardMaterial({map:tex,roughness:.95}),'cloth')}})}
  else for(const o of g.children)if(!o.userData.anim&&o!==T)o.visible=false;
  if(T){for(const o of T.children)o.visible=false;if(M.top)T.add(M.top)}else if(M.top)g.add(M.top);
  if(M.room&&key!=='toys')g.add(M.room)}
function loadMapModels(){if(!THREE.GLTFLoader)return;const ld=new THREE.GLTFLoader();
  if(THREE.DRACOLoader){const dr=new THREE.DRACOLoader();dr.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');ld.setDRACOLoader(dr)}
  for(const key of ['toys'])ld.load(`models/map_${key}.glb?v=1`,gl=>{try{MAPGLB[key]=parseMapGlb(key,gl.scene);applyMapGlb(key)}catch(e){console.warn('map model '+key+' not used',e)}},undefined,()=>{})}
// Doors: sill, belt, width to skin, window top, upper front/rear corners, shut lines.
const doorPlans={
  bolt:[.216,.803,.79,1.16,.124,-.509,[-.523,.684]],
  storm:[.204,.893,.867,1.28,.022,-.619,[-.675,.671]],
  gt:[.207,.764,.862,1.004,.17,-.529,[-.635,.707]],
  cube:[.263,.914,.791,1.281,.256,-.42,[-.456,.742]],
  spring:[.238,.891,.725,1.278,.459,-.31,[-.332,.712]],
  hatch:[.257,.927,.806,1.288,.205,-1.052,[-1.082,-.147,.785]],
  magnet:[.404,1.031,.768,1.593,.408,-.67,[-.72,.623]],
  dozer:[.382,1.124,.914,1.625,.572,-.72,[-.804,-.061,1.015]],
  monster:[.955,1.517,.858,1.966,.435,-.375,[-.447,.849]],
  van:[.324,1.075,.803,1.752,1.719,-.79,[-.807,-.259,.832,1.862]],
  rod:[.352,1.008,.673,1.45,.117,-.794,[-.851,.233]],
  w210:[.348,.942,.863,1.288,.248,-.705,[-.913,-.16,.762]],
  e55:[.348,.942,.863,1.288,.248,-.705,[-.913,-.16,.762]]
};
// Covers: hinge and latch z, start & end widths, hinge and cut heights, powertrain, bay lip.
const lidPlans={
  bolt:[[.876,2.041,.442,.375,.792,.474,'',.535],[-1.623,-1.996,.468,.451,.803,.68,'flat6',.652]],
  storm:[[.753,2.067,.689,.54,.905,.731,'V8',.724]],
  gt:[[1.13,2.02,.413,.335,.79,.379,'',.478],[-.704,-1.744,.536,.616,1.04,.662,'V8',.714]],
  cube:[[.858,1.883,.591,.514,.911,.731,'I4',.778]],
  spring:[[.821,1.542,.505,.415,.891,.706,'I4',.748]],
  hatch:[[.874,1.943,.551,.527,.926,.716,'I4',.77]],
  magnet:[[.728,1.827,.56,.47,1.033,.838,'I6',.908]],
  dozer:[[1.15,2.29,.669,.573,1.125,.892,'V6',.971]],
  monster:[[.916,2.145,.642,.528,1.52,1.19,'V8',1.291]],
  rod:[[.36,1.986,.463,.295,1.01,.836,'V8',.879]],
  van:[[-1.858,-2.18,.509,.509,.958,.418,'boxer',.676]],
  bug:[[.537,1.525,.46,.34,.847,.486,'',.628],[-.873,-1.57,.428,.39,.809,.477,'flat4',.635]],
  w210:[[.927,2.029,.593,.398,.964,.81,'I6',.871]],
  e55:[[.927,2.029,.593,.398,.964,.81,'V8',.871]]
};
// Convex hull of the GT500 (Sketchfab) door skin, in [z,y].
// The lower rear edge curls forward; the hinge side leans back at the belt.
const stormDoorEdge=[
  [-0.685,0.771], [-0.674,0.711], [-0.648,0.617], [-0.628,0.555], [-0.606,0.494], [-0.581,0.432],
  [-0.543,0.353], [-0.510,0.299], [-0.467,0.255], [-0.406,0.235], [-0.271,0.229], [-0.192,0.227],
  [-0.040,0.224], [0.266,0.219], [0.489,0.216], [0.570,0.216], [0.610,0.277], [0.643,0.542],
  [0.649,0.608], [0.652,0.688], [0.650,0.751], [0.642,0.843], [0.628,0.904], [0.586,0.913],
  [-0.656,0.936], [-0.671,0.895]
];
const stormDoorCut=stormDoorEdge.map(([z,y],i)=>{
  const [Z,Y]=stormDoorEdge[(i+1)%stormDoorEdge.length],dz=Z-z,dy=Y-y;
  const length=Math.hypot(dz,dy);
  return [0,dz/length,-dy/length,(dz*y-dy*z)/length];
});
// Body-space sill, belt, half width, roofline, door seams, rear arch relief,
// then hinge Z, nose Z, hood widths, pivot Y, cut floor, engine and bay rim.
const passengerPanels={
 compact:[.22,.967,.69,1.37,[-1.315,-.355,.73],.475,[1.22,1.66,.47,.36,.95,.635,'I4',.664]],
 coupe:[.23,.89,.84,1.34,[-.71,.89],0,[.91,2.14,.63,.54,.945,.81,'I6',.828]],
 hatchback:[.25,1.04,.824,1.44,[-1.28,-.391,.89],.31,[1.21,2.04,.59,.46,1.079,.795,'I4',.816]],
 minivan:[.285,1.143,.819,1.64,[-1.12,.18,1.08],.23,[1.59,2.19,.58,.47,1.16,.889,'V6',.92]],
 offroad:[.432,1.165,.8,1.58,[-.71,.602],.06,[.67,1.88,.512,.487,1.18,1.027,'I6',1.056]],
 pickup:[.36,1.014,.745,1.44,[-.595,.05,1.065],.06,[1.27,2.17,.54,.48,1.077,.938,'V8',.971]],
 sedan:[.21,.953,.85,1.37,[-1.27,-.319,.94],.322,[1.105,2.136,.604,.493,.975,.786,'V6',.819]],
 sport:[.15,.745,.822,1.05,[-.588,.815],0,[1.16,1.94,.459,.37,.796,.531,'',.562]],
 suv:[.36,1.15,.835,1.635,[-1.16,-.19,.946],.311,[1.119,2.19,.651,.571,1.254,1.036,'V8',1.066]],
 wagon:[.21,.953,.85,1.37,[-1.27,-.319,.94],.322,[1.105,2.136,.604,.493,.975,.786,'V6',.819]]
};
const passengerCabin={};
for(const [key,[sill,belt,w,cap,edges,wrap,hood]] of Object.entries(passengerPanels)){
 const id='gp_'+key,back=edges[0],front=edges[edges.length-1];
 doorPlans[id]=[sill,belt,w,cap,front,back,edges];
 lidPlans[id]=[hood];
 passengerCabin[id]=[w,belt,back,front];
}
// Orthographic profiles measured against the factory paint UVs at 200 px/m.
// Each row gives image height, trailing edge, leading edge. Keep both sides
// of a shared door seam coincident, including at the wheel arch.
const coachProfiles={
 compact:[
 [[95,37,229],[131,41,231],[155,51,231],[167,63,231],[171,86,231],[181,104,231],[199,119,231],[219,126,230],[241,132,230]],
 [[100,229,446],[118,230,449],[156,231,449],[205,231,445],[242,230,438]]],
 coupe:[[[120,166,418],[135,162,428],[154,159,433],[181,159,434],[245,163,430]]],
 hatchback:[
 [[81,40,231],[113,41,235],[121,48,236],[132,69,237],[146,88,239],[162,104,240],[182,116,241],[206,123,241],[231,128,241],[235,135,241]],
 [[88,232,460],[117,235,467],[142,239,471],[166,240,471],[199,241,468],[235,241,463]]],
 minivan:[
 [[65,120,339],[120,122,339],[181,125,338],[246,133,337]],
 [[68,339,530],[95,339,533],[177,338,532],[208,338,520],[246,337,511]]],
 offroad:[[[62,200,395],[81,200,399],[117,201,399],[183,229,399]]],
 pickup:[
 [[90,181,310],[155,184,311],[227,193,311]],
 [[92,310,513],[127,311,518],[164,311,518],[227,311,509]]],
 sedan:[
 [[98,77,249],[112,73,250],[148,74,250],[163,90,250],[184,103,251],[210,113,251],[241,118,251]],
 [[99,249,470],[114,250,478],[134,250,479],[197,251,479],[241,251,476]]],
 sport:[[[149,177,419],[154,179,428],[160,185,432],[174,197,434],[203,222,433],[226,243,430],[245,260,426]]],
 suv:[
 [[61,86,260],[90,80,260],[121,80,260],[137,100,260],[159,118,260],[186,130,260],[220,137,260]],
 [[66,260,480],[96,260,486],[130,260,488],[169,260,485],[220,260,478]]],
 wagon:[
 [[103,77,252],[150,77,252],[165,94,252],[187,108,253],[213,116,253],[241,120,253]],
 [[104,252,472],[119,252,480],[148,252,481],[241,253,478]]]
};
// Centreline distance and half-width, following the shoulders and rounded nose.
const bonnetProfiles={
 compact:[[1.21,.57],[1.45,.52],[1.565,.426],[1.592,.315],[1.601,0]],
 coupe:[[.93,.715],[1.53,.686],[1.97,.659],[2.075,.61],[2.126,.41],[2.139,0]],
 hatchback:[[1.215,.63],[1.76,.592],[1.95,.49],[2.01,.36],[2.046,0]],
 minivan:[[1.65,.71],[1.96,.663],[2.107,.604],[2.145,.53],[2.165,0]],
 offroad:[[.67,.445],[1.696,.428],[1.79,.402],[1.835,.33],[1.85,0]],
 pickup:[[1.316,.56],[1.93,.53],[2.105,.499],[2.16,.41],[2.182,0]],
 sedan:[[1.146,.649],[1.71,.535],[2.091,.434],[2.13,.37],[2.146,0]],
 sport:[[1.17,.458],[1.45,.389],[1.77,.346],[1.802,.32],[1.816,0]],
 suv:[[1.182,.638],[1.765,.601],[2.05,.56],[2.147,.49],[2.176,0]],
 wagon:[[1.146,.649],[1.71,.535],[2.091,.434],[2.13,.37],[2.146,0]]
};
// Piecewise linear clipping permits concave seams. Subdivide only triangles
// spanning a bend. Band boundaries are never exposed as panel returns.
function profileCut(d,rows,axis,lateral,depth){
 const first=rows[0],last=rows[rows.length-1];
 const plane=(a,b,c)=>{const f=[0,0,0,c];f[axis]=a;f[lateral]=b;return f};
 d.cut=[depth,plane(1,0,first[0]),plane(-1,0,-last[0])];
 const bounds=[...d.cut,plane(0,1,Math.min(...rows.map(r=>r[1]))),plane(0,-1,-Math.max(...rows.map(r=>r[2])))];
 const bands=rows.slice(1).map((r,i)=>{
   const q=rows[i],cuts=d.cut.slice();
   for(const j of [1,2]){
     const m=(r[j]-q[j])/(r[0]-q[0]),s=j===1?1:-1;
     cuts.push(plane(-s*m,s,s*(q[j]-m*q[0])))
   }
   return {end:r[0],cuts}
 });
 d.profile={axis,bounds,bands};
}
function fitCoach(id,plan){
 // The source bonnet shell was fused to the bumper. Its original separate
 // black underside provides the measured outline of the actual hinged leaf.
 if(id==='storm'){
   const d=plan.find(p=>!p.side),rows=[[.669,.718],[.72,.778],[.80,.801],[1.10,.795],[1.50,.777],[1.70,.755],[1.80,.735],[1.90,.707],[1.95,.661],[2,.616],[2.025,.574],[2.05,.46],[2.078,.335]].map(([z,w])=>[z,-w,w]);
   profileCut(d,rows,2,0,[0,1,.13,.925]);d.z=d.pivot[2]=rows[0][0];d.end=rows.at(-1)[0];return plan
 }
 const key=id.slice(3),doors=coachProfiles[key];
 if(!doors)return plan;
 for(const d of plan){
   if(!d.side){
     const rows=bonnetProfiles[key].map(([z,w])=>[z,-w,w]);
     d.left=rows[0][2];d.right=rows.at(-2)[2];d.z=d.pivot[2]=rows[0][0];d.end=rows.at(-1)[0];
     profileCut(d,rows,2,0,[0,1,0,d.floor]);continue
   }
   const rows=doors[d.front?doors.length-1:0].map(([y,l,r])=>[(300-y)/200,(l-300)/200,(r-300)/200]).reverse();
   const base=rows[0],top=rows.at(-1);
   d.y=base[0];d.h=top[0];d.lo=top[1];d.hi=top[2];d.wrap=base[1]-d.lo;
   if(!d.front)d.post=d.hi;
   d.pivot=[d.side*(d.w-.019),d.h,d.hi-.012];
   d.contour=rows.map(([y,l])=>[l,y]).concat(rows.slice().reverse().map(([y,l,r])=>[r,y]));
   profileCut(d,rows,1,2,[d.side,0,0,d.w*.574]);
 }
 return plan
}

function panelPlan(id){
  const plan=[],drop=id==='e55'?.036:0;
  if(doorPlans[id])for(const side of [-1,1]){
    const [base,belt,w,top,a,b,edges]=doorPlans[id],y=base-drop,h=belt-drop,cap=top-drop;
    for(let i=1;i<edges.length;i++){
      const front=i===edges.length-1,post=id==='van'?.016:.035;
      const lo=edges[i-1]+(i>1?post:0),hi=edges[i]-(front?0:post);
      if(id==='van'&&side===1&&!front)continue;
      const backHinge=id==='rod'||(id==='van'&&i===1);
      const back=i===1?Math.max(0,b-lo)/(cap-h):0,nose=front?Math.max(0,hi-a)/(cap-h):0;
      const cut=[[0,0,1,lo],[0,0,-1,-hi],[0,1,0,y],[0,-1,0,-cap],[side,0,0,w*.574]];
      if(nose)cut.push([0,-nose,-1,-hi-nose*h]);
      if(back)cut.push([0,-back,1,lo-back*h]);
      // Leave the wheel housings in the body, even on the cab-over T1.
      if(id==='bolt'){
        // Follow the swept trailing edge and rounded sill corners on the 992.
        cut.push([0,.086,1,lo+.058],[0,.31,1,lo+.13],[0,1,1,y+lo+.084],[0,.08,-1,-hi+.042],[0,1,-1,y-hi+.05]);
      }
      if(id==='van'&&front)cut.push([0,1,0,.701]);
      if(id==='monster')cut.push([0,1,-1.23,.158],[0,1,1.05,.593]);
      if(id==='dozer'&&front)cut.push([0,1,-.77,-.32]);
      if(id==='hatch'&&front)cut.push([0,1,-.68,-.226]);
      const wrap=i===1?(passengerPanels[id.slice(3)]?.[5]||{w210:.17,e55:.17,storm:.206,hatch:.286,van:.204,dozer:.087,rod:.04}[id]||0):0;
      if(wrap)cut.push([0,wrap/.43,1,lo+wrap+wrap*y/.43]);
      cut.push([0,1,1,y+lo+.033],[0,1,-1,y-hi+.029]);
      const inner=w-({rod:.11,storm:.12,gt:.165,w210:.148,e55:.148}[id]||.127);
      const low=id==='van'&&front?.701:y,contour=id==='storm'?stormDoorEdge:null;
      const shellCut=contour?[[side,0,0,w*.574],...stormDoorCut]:cut;
      plan.push({key:'door'+side+'_'+i,side,lo,hi,h,y:low,w,inner,cap,wrap,cut:shellCut,contour,front,post:!front?edges[i]:null,backHinge,
        pivot:[side*(w-.019),h,backHinge?lo+.024:hi-.024],
        swing:side*(backHinge?1:-1)*(id==='van'&&!front?1.32:front?1.039:.945)});
    }
  }
  for(const [i,lid] of lidPlans[id].entries()){
    const [z,end,left,right]=GLB[id]?.spec.lids?.[i]||lid;
    const [,,,,bottom,min,engine,lip]=lid;
    const dir=Math.sign(end-z),h=bottom-drop,floor=min-drop,m=(right-left)/(end-z),b=left-m*z;
    const cut=[[0,0,dir,z*dir],[0,0,-dir,-end*dir],[1,0,m,-b],[-1,0,m,-b],[0,1,0,floor]];
    if(id==='van')cut.push([0,-1,0,-h]);
    plan.push({key:dir>0?'bonnet':'deck',side:0,dir,z,end,left,right,h,floor,engine,cut,lip:lip-drop,
      pivot:[0,h,id==='van'?-2.057:z],swing:id==='van'?1.43:-dir*1.14});
  }
  return fitCoach(id,plan);
}
// The sloping window plane passes through some mirror housings. Keep
// connected hardware intact, including the stalk, lens and painted shell.
function mirrorSlots(id,plan,at,count){
  const front=plan.find(d=>d.front);
  if(!front)return null;
  const z=({w210:.662,e55:.662,bolt:.45,gt:.685,storm:.342}[id]??(passengerCabin[id]||GLB[id].spec.cabin)[3]-.146);

  const north=front.h,inner=front.w-.291,storm=id==='storm';
  const joints=new Map(),groups=[],link=new Map();
  // GT500 housing, lens and stalk are separate GLB components. Classify
  // each whole component in their measured common envelope before clipping.
  const near=storm?p=>Math.abs(p[0])>.704&&p[1]>.851&&p[1]<1.029&&p[2]>.156&&p[2]<.509
    :p=>Math.abs(p[2]-z)<.118&&Math.abs(p[0])>inner&&p[1]>north-.086&&p[1]<north+.229;
  const root=g=>g.parent?(g.parent=root(g.parent)):g;
  for(let i=0;i<count;i+=3){
    const a=at(i),b=at(i+1),c=at(i+2);
    if(!near(a)&&!near(b)&&!near(c))continue;
    let group={};groups.push([i,group]);
    for(const p of [a,b,c]){
      const key=Math.round(p[0]*1e5)+','+Math.round(p[1]*1e5)+','+Math.round(p[2]*1e5);
      const old=joints.get(key);
      if(old&&root(old)!==root(group))root(old).parent=root(group);
      joints.set(key,group);
    }
  }
  for(const [i,g] of groups){
    const r=root(g);
    for(let k=i;k<i+3;k++){
      const p=at(k);
      if(!near(p))r.skip=true;
      if(storm?Math.abs(p[0])>.773:Math.abs(p[0])>front.w-.055&&p[1]>=north+(isW210(id)?-.002:.024))r.side=Math.sign(p[0]);
    }
  }
  for(const [i,g] of groups){
    const r=root(g);
    if(!r.skip&&r.side)link.set(i,1+plan.findIndex(d=>d.front&&d.side===r.side));
  }
  return link;
}
// Clip a surface in body space. The same intersection point belongs to both
// edges, even across a sloping window or a long piece of trim.
// The FBX has separate window islands. A geometric test on each triangle
// can leave part of a curved pane fixed, or move a bit of windshield.
function passengerSlots(id,plan,at,count,glass){
 const parent=Array.from({length:count/3},(_,i)=>i),joints=new Map(),groups=new Map(),slots=new Map();
 function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(let i=0;i<count;i++){
   const p=at(i),key=p[0]+','+p[1]+','+p[2],f=Math.floor(i/3);
   if(joints.has(key))parent[find(f)]=find(joints.get(key));else joints.set(key,f)
 }
 for(let i=0;i<count;i+=3){
   const f=find(i/3);
   if(!groups.has(f))groups.set(f,{faces:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
   const g=groups.get(f);g.faces.push(i);
   for(let j=i;j<i+3;j++){const v=at(j);for(let n=0;n<3;n++){g.min[n]=Math.min(g.min[n],v[n]);g.max[n]=Math.max(g.max[n],v[n])}}
 }
 for(const {faces,min,max} of groups.values()){
   const side=Math.sign(min[0]+max[0]),z=(min[2]+max[2])*.5;
   const door=plan.find(d=>d.side===side&&d.front);
   let slot=0;
   if(glass){
     if(door&&min[0]*max[0]>0&&min[1]>door.h-.08&&max[1]>door.h+.11){
       const rear=plan.find(d=>d.side===side&&!d.front);
       const seam=rear?.hi;
       const target=rear&&z<seam?rear:door;
       // The sedan's little trailing quarter pane belongs to the fixed C
       // pillar. Its large moving rear pane is a separate island. The
       // previous sedan exemption moved both panes onto one hinge.
       const rearQuarter=id==='gp_sedan'&&rear&&min[2]<rear.lo-.10;
       if(!rearQuarter&&z>=target.lo-.025&&z<=target.hi+.025)slot=1+plan.indexOf(target)
     }
   }else{
     // Detached mirrors and their stalks must move as one, never get sliced by the belt.
     // Only an intact outboard mirror housing qualifies: the central
     // rear-view mirror and door handles never follow this rule. Compact's
     // low stalk extends 13 cm below the measured door cut, so include it.
     if(!door||min[0]*max[0]<=0||Math.max(Math.abs(min[0]),Math.abs(max[0]))<door.w+.025||
       min[1]<door.h-.175||max[1]>door.h+.32||max[2]-min[2]>.42||z<door.hi-.61||z>door.hi+.09)continue;
     slot=1+plan.indexOf(door)
   }
   for(const i of faces)slots.set(i,slot)
 }
 return slots
}
// The factory model contains eight independent glass panes, complete mirror
// hardware, an original hood underside/vents and an engine-bay shell. They
// must not be intersected by generic box cuts: only the fused paint shell
// needs clipping. Components are determined from welded positions, not
// unstable Draco vertex/face indices, and bounded in unmodified body space.
function stormCoachSlots(plan,at,count,painted,glass){
 const parent=Array.from({length:count/3},(_,i)=>i),joints=new Map(),groups=new Map(),slots=new Map();
 function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(let i=0;i<count;i++){
   const p=at(i),key=p.slice(0,3).map(v=>Math.round(v*1e5)).join(','),f=Math.floor(i/3);
   if(joints.has(key))parent[find(f)]=find(joints.get(key));else joints.set(key,f)
 }
 for(let i=0;i<count;i+=3){
   const f=find(i/3);if(!groups.has(f))groups.set(f,{faces:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
   const g=groups.get(f);g.faces.push(i);
   for(let j=i;j<i+3;j++){const v=at(j);for(let n=0;n<3;n++){g.min[n]=Math.min(g.min[n],v[n]);g.max[n]=Math.max(g.max[n],v[n])}}
 }
 const cover=1+plan.findIndex(d=>!d.side);
 for(const {faces,min,max} of groups.values()){
   const same=min[0]*max[0]>0,s=Math.sign(min[0]+max[0]),outer=Math.max(Math.abs(min[0]),Math.abs(max[0])),inner=Math.min(Math.abs(min[0]),Math.abs(max[0]));
   const door=1+plan.findIndex(d=>d.side===s&&d.front);
   let slot=-1; // generic side cut only; -2 also permits the bonnet contour
   if(glass){
     slot=same&&min[1]>.89&&max[1]>1.17&&min[2]>-.72&&max[2]<.40?door:0;
   }else if(same&&inner>.69&&outer>.72&&min[1]>.85&&max[1]<1.035&&min[2]>.15&&max[2]<.52){
     // Include the tiny inner mount (x=.702-.742), not just the housing.
     slot=door;
   }else if(painted&&min[0]<-.89&&max[0]>.89&&min[2]>.64&&min[2]<.73&&max[2]>2.14&&max[1]>.94&&max[1]<.98){
     // The painted hood and bumper are one welded component in this asset.
     // Apply the hood cut only here. The other full front component is the
     // engine bay/inner wings, and must remain fixed.
     slot=-2;
   }else if(painted&&same&&min[2]>.50&&max[2]>.9&&outer>.89){
     slot=0; // original standalone front wing, not a door
   }else if(!painted&&min[0]<-.78&&max[0]>.78&&min[2]>.64&&min[2]<.73&&max[2]>2.05&&max[1]>.94&&max[1]<.98&&min[1]>.65){
     slot=cover; // complete original stamped underside
   }else if(painted&&min[0]<-.45&&max[0]>.64&&min[2]>.77&&min[2]<.86&&max[2]>1.10&&max[2]<1.27&&min[1]>.76&&max[1]<.89){
     // The original cowl has duplicate facing sheets: a black top and a
     // painted underside that peeks through its decimated edges. Keep both
     // source surfaces, but match the visible underside to the cowl plastic.
     slot=-3;
   }else if(min[2]>1.17&&max[2]<1.85&&outer<.30&&min[1]>.82&&max[1]<.96){
     slot=cover; // central vent and its individual ribs
   }else if(same&&inner>.37&&outer<.46&&min[2]>1.90&&max[2]<1.98&&min[1]>.74&&max[1]<.79){
     slot=cover; // hood pins
   }
   for(const i of faces)slots.set(i,slot);
 }
 return slots
}
// These GLB bodies have separate, welded glass islands. Assign full panes
// to their actual door or the fixed cabin rather than chopping triangles at
// a rectangular door plane (which leaves spare glass/frames in the aperture).
const stockGlassIslands=new Set(['bolt','gt','cube','magnet','dozer','monster','van','rod','w210','e55']);
function stockGlassSlots(id,plan,at,count){
  const hardware=isW210(id)?mirrorSlots(id,plan,at,count):null;
  const parent=Array.from({length:count/3},(_,i)=>i),by=new Map(),groups=new Map(),slots=new Map();
  function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  for(let i=0;i<count;i++){
    const p=at(i),key=p.slice(0,3).map(v=>Math.round(v*1e5)).join(','),f=Math.floor(i/3);
    if(by.has(key))parent[find(f)]=find(by.get(key));else by.set(key,f);
  }
  for(let i=0;i<count;i+=3){
    const f=find(i/3);if(!groups.has(f))groups.set(f,{faces:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
    const r=groups.get(f);r.faces.push(i);
    for(let j=i;j<i+3;j++){const v=at(j);for(let n=0;n<3;n++){r.min[n]=Math.min(r.min[n],v[n]);r.max[n]=Math.max(r.max[n],v[n])}}
  }
  for(const {faces,min,max} of groups.values()){
    const s=Math.sign(min[0]+max[0]),z=(min[2]+max[2])*.5;
    const d=min[0]*max[0]>0?plan.find(p=>p.side===s&&z>=p.lo+.008&&z<=p.hi+.008&&
      min[1]>=p.h-.09&&max[1]>=p.h+.09&&Math.min(Math.abs(min[0]),Math.abs(max[0]))>p.w*.55):null;
    const slot=hardware?.get(faces[0])??(d?1+plan.indexOf(d):0);
    for(const i of faces)slots.set(i,slot);
  }
  return slots;
}

function coachSplit(geo,plan,painted,glass,id){
  const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv,idx=geo.index;
  let cutAway=false;const cowl=[];
  const bins=Array.from({length:plan.length+1},()=>[]),lip=plan.map(()=>[]);
  const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),uv?uv.getX(i):0,uv?uv.getY(i):0];
  const distance=(a,f)=>a[0]*f[0]+a[1]*f[1]+a[2]*f[2]-f[3];
  function emit(poly,slot){
    for(let i=2;i<poly.length;i++)bins[slot].push(poly[0],poly[i-1],poly[i]);
  }
  // A door and its window occupy different parts of the shell. Bound
  // metal at the beltline. Above it only the side pane may follow the hinge.
  const cutsByPart=plan.map(d=>{
    if(!d.side)return d.cut;
    if(glass){
      // Front edge of the sloped B-pillar in the 2020 GT500 GLB.
      const rear=d.contour?[0,.36,1,-.632+.36*.918]:[0,0,1,d.lo];
      return [rear,[0,0,-1,-d.hi],[d.side,0,0,d.w*.55],[0,1,0,d.h-.055]];
    }
    // The GT500's welded upper door belt reaches .918–.931 m. Cut
    // all the way to the actual lip, not through it at the old .879 seam.
    const belt=id==='storm'?[0,-1,0,-.95]:isW210(id)?[0,-1,-.029,-d.h-.019]:[0,-1,0,-d.h-.036];
    return [belt,...d.cut];
  });
  const firstCover=plan.findIndex(d=>!d.side);
  function sidePane(a,b,c){
    // Use the geometric normal. Averaged vertex normals on a curved
    // windscreen are not reliable at the edge next to an A-pillar.
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
    const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
    const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
    return nx*nx>ny*ny+nz*nz;
  }
  let cutLimit=plan.length;
  function partition(poly,start){
    next:for(let i=start;i<cutLimit;i++){
      let cuts=cutsByPart[i];
      const profile=plan[i].profile;
      if(profile&&!glass){
        const {axis,bounds,bands}=profile;
        for(const f of bounds)if(poly.every(v=>distance(v,f)<0))continue next;
        const u=poly.map(v=>v[axis]),lo=Math.min(...u),hi=Math.max(...u);
        for(let j=0;j<bands.length;j++){
          const {end,cuts:local}=bands[j];
          if(j===bands.length-1||hi<=end+1e-8){cuts=local;break}
          if(lo>=end-1e-8)continue;
          const low=[],high=[];
          let a=poly[poly.length-1];
          for(const b of poly){
            if((a[axis]<end&&b[axis]>end)||(a[axis]>end&&b[axis]<end)){
              const t=(end-a[axis])/(b[axis]-a[axis]),pt=a.map((v,k)=>v+(b[k]-v)*t);
              pt[axis]=end;low.push(pt);high.push(pt)
            }
            if(b[axis]<=end)low.push(b);
            if(b[axis]>=end)high.push(b);
            a=b
          }
          partition(low,i);partition(high,i);return
        }
      }
      for(const f of cuts){
        let outside=true;
        for(const v of poly)if(distance(v,f)>=0){outside=false;break}
        if(outside)continue next;
      }
      for(const f of cuts){
        const inside=[],rest=[];
        let a=poly[poly.length-1],da=distance(a,f);
        for(const b of poly){
          const db=distance(b,f);
          if((da<0)!==(db<0)){
            const t=da/(da-db),edge=a.map((v,k)=>v+(b[k]-v)*t);
            inside.push(edge);rest.push(edge);
          }
          (db<0?rest:inside).push(b);a=b;da=db;
        }
        if(rest.length>=3)partition(rest,i+1);
        if(inside.length<3)return;
        poly=inside;
      }
      const d=plan[i];
      if(d.side&&!glass){
        // Interior slopes and the floor belong to neither door. Stop the
        // door skin at the inner panel, tapering the cut under the window.
        const clipped=[],dist=v=>d.side*v[0]-d.inner+Math.max(0,v[1]-d.h+.078)*.49;
        let a=poly[poly.length-1],da=dist(a);
        for(const b of poly){
          const db=dist(b);
          if((da<0)!==(db<0))clipped.push(a.map((x,j)=>x+(b[j]-x)*da/(da-db)));
          if(db>=0)clipped.push(b);
          a=b;da=db;
        }
        // A whole interior wall can be inside the aperture with no triangle
        // assigned to a moving leaf. Keep its clipped remainder in that case.
        if(clipped.length<3){cutAway=true;return}
        poly=clipped;
      }
      if(painted||(glass&&!d.side))for(let k=0;k<poly.length;k++){
        const a=poly[k],b=poly[(k+1)%poly.length];
        if(cuts.some(f=>Math.abs(distance(a,f))<.00001&&Math.abs(distance(b,f))<.00001))lip[i].push([a,b,glass]);
      }
      emit(poly,i+1);return;
    }
    emit(poly,0);
  }
  const vertices=Array.from({length:p.count},(_,i)=>vertex(i));
  const at=k=>vertices[idx?idx.getX(k):k];
  const count=idx?idx.count:p.count,slots=id==='storm'?stormCoachSlots(plan,at,count,painted,glass):passengerCabin[id]?passengerSlots(id,plan,at,count,glass):glass&&stockGlassIslands.has(id)?stockGlassSlots(id,plan,at,count):mirrorSlots(id,plan,at,count);
  for(let i=0;i<count;i+=3){
    const tri=[at(i),at(i+1),at(i+2)],slot=slots?.get(i);
    if(id==='storm'){
      cutLimit=slot===-2?plan.length:firstCover;
      if(slot>=0){emit(tri,slot);continue}
      if(slot===-3){cowl.push(...tri);continue}
      partition(tri,slot===-2?firstCover:0);continue
    }
    // The Samba has two narrow dividers BETWEEN panes of the same
    // door (z=.29 for the cargo leaf, z=1.31 for the cab leaf).
    // Only the vertical white strip moves; the roof rail above and the
    // structural posts at the actual door seams remain on the body.
    if(id==='van'&&!glass&&tri.every(p=>Math.abs(p[0])>.69&&p[1]>=1.088)){
      const z=tri.reduce((sum,p)=>sum+p[2],0)/3,s=Math.sign(tri[0][0]);
      const post=[.29,1.31].find(q=>tri.every(p=>Math.abs(p[2]-q)<.027&&p[1]<(q<.5?1.800:1.751)));
      const d=post!=null&&plan.find(p=>p.side===s&&post>p.lo+.07&&post<p.hi-.07);
      if(d){emit(tri,1+plan.indexOf(d));continue}
    }
    if(slot!=null)emit(tri,slot);
    else if(glass&&!sidePane(...tri))partition(tri,firstCover);
    else partition(tri,0);
  }
  if(!cutAway&&!bins.slice(1).some(bin=>bin.length))return null;
  if(id==='storm'&&painted){
    // Through the open door the source's painted chassis ribs can show
    // through the rear carpet. Finish only the deeply inboard, fixed
    // cabin surfaces as charcoal trim; never recolor exterior or jamb.
    const remain=[];
    for(let i=0;i<bins[0].length;i+=3){
      const tri=bins[0].slice(i,i+3);
      const cabin=tri.every(p=>Math.abs(p[0])<.665&&p[1]>.24&&p[1]<.76&&p[2]>-1.45&&p[2]<.94)&&tri.some(p=>p[2]<-.42);
      (cabin?cowl:remain).push(...tri);
    }
    bins[0]=remain;
  }
  for(const v of cowl)bins[0].push(v);
  const pieces=bins.map((bin,k)=>{
    if(!bin.length)return null;
    const g=new THREE.BufferGeometry(),pos=[],normal=[],tex=[],indices=[],used=new Map();
    for(const v of bin){
      if(!used.has(v)){
        used.set(v,used.size);pos.push(v[0],v[1],v[2]);normal.push(v[3],v[4],v[5]);tex.push(v[6],v[7]);
      }
      indices.push(used.get(v));
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));g.setIndex(indices);
    if(k===0&&cowl.length){
      g.addGroup(0,indices.length-cowl.length,0);
      g.addGroup(indices.length-cowl.length,cowl.length,1);
      g.userData.stormCowl=true;
    }
    g.normalizeNormals();return g;
  });
  return {pieces,lip};
}

// Merge coloured mechanical details into a single draw per compartment.
function coachDetails(build){
  const parts=[];
  const block=(color,w,h,l,...t)=>parts.push([box(w,h,l),new THREE.Color(color),M4(...t)]);
  const disc=(color,r,d,...t)=>parts.push([cyl(r,r,d,12),new THREE.Color(color),M4(...t)]);
  const hose=(color,r,points)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    parts.push([new THREE.TubeGeometry(curve,10,r,6,false),new THREE.Color(color)]);
  };
  build(block,disc,hose);return vcMerge(parts);
}
function powerUnit(id,d){
  const type=d.engine,flat=type==='boxer'||type.startsWith('flat'),vee=type.startsWith('V');
  const steel=0x9ca6b7,iron=0x353942,black=0x11151c;
  const accent=({gt:0xb71218,rod:0x9c201b,bolt:0xd54d23,spring:0x236350,e55:0xb9c2ce,storm:0xad0d1d}[id]||0x535f70);
  const geo=cg('bay:'+id+d.key,()=>coachDetails((B,D,H)=>{
    B(black,2.025,.075,2.03,0,-.52,0);
    for(const s of [-1,1]){
      // GT500 already has stamped inner wings and bay cross-members.
      // Generic walls poke out of its front grille at inspection angles.
      if(id!=='storm'){
        B(iron,.065,.515,2.03,s*.99,-.288,0);
        B(iron,2.03,.49,.05,0,-.296,s*.998);
        B(black,.067,.056,2,s*.951,-.041,0);
      }
      if(!type)continue;
      D(iron,.153,.379,s*.823,-.248,-.48);
      D(steel,.093,.027,s*.823,-.051,-.48);
      D(black,.048,.031,s*.823,-.032,-.48);
    }
    if(!type){
      for(let j=-4;j<=4;j++)B(iron,.062,.025,1.72,j*.18,-.473,0);
      B(iron,1.89,.23,.18,0,-.355,-.872);return;
    }
    const count=type==='V6'||type==='flat6'?3:type==='boxer'||type==='flat4'?2:type==='I6'?6:4;
    B(iron,1.06,.289,1.25,0,-.313,.017);
    for(const s of [-1,1]){
      const x=s*(flat?.48:vee?.405:.211);
      B(steel,flat?.46:.31,.184,1.133,x,-.149,.033,0,0,s*(vee?.32:0));
      B(accent,flat?.42:.281,.072,1.094,x,-.034,.033,0,0,s*(vee?.32:0));
      for(let k=-1;k<=1;k++)B(steel,.019,.016,.785,x+k*.061,.012,.017);
      for(let j=0;j<count;j++){
        const z=-.43+.916*j/(count-1);
        D(black,.018,.022,x+s*.101,.023,z);
        H(steel,.034,[[x,-.145,z],[s*.589,-.155,z+.04],[s*.68,-.304,z+.071],[s*.694,-.44,z+.085]]);
      }
      H(black,.048,[[s*.21,-.092,.511],[s*.406,-.005,.695],[s*.678,-.08,.714],[s*.739,-.226,.802]]);
    }
    if(flat){
      D(iron,.283,.091,0,.002,0);D(steel,.236,.025,0,.051,0);
      for(let j=0;j<10;j++){const a=j*Math.PI/5;B(black,.067,.022,.15,.13*Math.sin(a),.068,.13*Math.cos(a),0,a)}
      D(0xc59655,.073,.04,0,.071,0);
    }else if(id==='storm'){
      B(iron,.57,.177,.86,0,-.013,.019);
      B(black,.51,.041,.752,0,.088,.015);
      for(let j=-4;j<=4;j++)B(steel,.017,.024,.668,j*.051,.112,.01);
      B(steel,.338,.024,.183,0,.128,.097);
      B(0x2353a3,.265,.012,.123,0,.146,.097);
      B(black,.315,.143,.232,0,-.012,.548);
    }else if(id==='rod'){
      D(steel,.385,.121,0,.027,-.035);D(black,.344,.025,0,.094,-.035);
      D(steel,.272,.024,0,.109,-.035);D(0xc59655,.041,.018,0,.132,-.035);
    }else{
      B(black,vee?.51:.182,.167,1.077,0,-.039,.042);
      if(vee)for(let k=0;k<count;k++)B(steel,.449,.044,.061,0,.054,-.348+.769*k/(count-1));
      else for(let j=0;j<count;j++)D(iron,.047,.05,0,.065,-.422+.944*j/(count-1));
    }
    B(black,.306,.264,.51,-.789,-.195,.214);
    B(iron,.311,.048,.52,-.789,-.051,.214);
    for(const side of [-1,1])D(side>0?0xe63321:steel,.047,.046,-.789,-.012,.219+side*.145);
    D(0xdcdccc,.127,.21,.805,-.143,.112);D(0x398bd3,.087,.048,.805,-.025,.112);
    B(iron,1.57,.348,.112,0,-.257,.901);
    for(let i=-9;i<=9;i++)B(steel,.026,.057,.118,i*.078,-.074,.901);
    D(0xe4b428,.057,.043,.35,.035,-.412);
    H(black,.064,[[-.52,-.074,-.312],[-.642,.017,-.671],[-.34,-.065,-.794],[.055,-.074,-.654]]);
  }));
  const fitted=cg('bayFit:'+id+d.key,()=>{
    if(id==='van'||d.left===d.right)return geo;
    const g=geo.clone(),p=g.attributes.position,w=Math.min(d.left,d.right);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),t=clamp(.5+p.getZ(i)*.5,0,1);
      const edge=(d.left+(d.right-d.left)*t)/w;
      p.setX(i,x*(1+(edge-1)*clamp((Math.abs(x)-.672)/.28,0,1)));
    }
    g.computeVertexNormals();return g;
  });
  const m=new THREE.Mesh(fitted,vcMat('bay',{roughness:.5,metalness:.33}));
  // Follow the taper to meet the fenders along the full edge.
  const width=Math.min(d.left,d.right),half=Math.abs(d.z-d.end)*.5;
  if(id==='van'){
    m.position.set(0,.676,-2.015);m.scale.set(.495,.613,.244);m.rotation.x=-Math.PI/2;
  }else{
    m.scale.set(width,.69,half);m.position.set(0,d.lip,(d.z+d.end)/2);
    if(d.dir<0)m.rotation.y=Math.PI;
  }
  m.name=type||'luggage';return m;
}
// Coordinates in body space. The outline of each card is clipped against
// the same planes as the steel skin, including the rear wheel cutout.
function cardPolygon(d){
  if(d.contour)return d.contour.map(([z,y])=>[Math.min(y,d.h),z]);
  let poly=[[d.y,d.lo],[d.h,d.lo],[d.h,d.hi],[d.y,d.hi]];
  for(const [x,y,z,k] of d.cut){
    if(x||!poly.length)continue;
    const points=[];
    let a=poly[poly.length-1],da=a[0]*y+a[1]*z-k;
    for(const b of poly){
      const db=b[0]*y+b[1]*z-k;
      if((da<0)!==(db<0))points.push(a.map((v,j)=>v+(b[j]-v)*da/(da-db)));
      if(db>=0)points.push(b);
      a=b;da=db;
    }
    poly=points;
  }
  return poly;
}
function trimBatch(){
  const p=[],col=[],palette=new Map();
  function face(c,a,b,d){
    if(!palette.has(c))palette.set(c,new THREE.Color(c));
    const k=palette.get(c);
    for(const v of [a,b,d]){p.push(v[0],v[1],v[2]);col.push(k.r,k.g,k.b)}
  }
  function quad(c,a,b,d,e){face(c,a,b,d);face(c,d,e,a)}
  function geo(){
    if(!p.length)return null;
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
  }
  return {face,quad,geo};
}
function carpetHeight(id){
  const y=doorPlans[id][0]-(id==='e55'?.036:0);
  return y+(id==='van'?.189:isW210(id)?.115:.079);
}
function cabinFrame(v){
  const doors=v.plan.filter(d=>d.side);
  if(!doors.length)return null;
  const {w,y,h,inner}=doors[0],id=v.id;
  const back=Math.min(...doors.map(d=>d.lo)),nose=Math.max(...doors.map(d=>d.hi));
  const steel=0x5d6570,rubber=0x10131a,vinyl=0x262933;
  return coachDetails((B,D,H)=>{
    const sill=carpetHeight(id),step=sill-y;
    // The carpet meets the thresholds on both sides. A higher cab floor
    // and an intermediate boarding step sit over the Samba front axle.
    B(vinyl,inner*2+.046,step+.026,nose-back+.044,0,y+step*.5-.013,(nose+back)*.5);
    if(passengerCabin[id]){
      // Replace the ends of the old shelf with a firewall and rear bulkhead.
      const rear={gp_sedan:-1.45,gp_wagon:-1.98,gp_compact:-1.47,gp_coupe:-1.48,gp_minivan:-1.91,gp_suv:-1.96,gp_hatchback:-1.82,gp_offroad:-1.49}[id]??back-.055;
      const front=lidPlans[id][0][0]-.028;
      const deep=back-rear;
      if(deep>0){
        B(vinyl,inner*2,.056,deep,0,h-.061,back-deep*.5);
        for(const sign of [-1,1])B(vinyl,.07,h-sill,deep,sign*(inner-.025),(h+sill)/2,back-deep*.5)
      }
      // Compact has a low, curved windscreen sill and a very short cowl.
      // Keep utility shelf/firewall under that glass, not at door-cut height.
      const compact=id==='gp_compact',dashTop=compact?.87:h;
      const shelfFront=compact?Math.min(front,1.10):front;
      B(rubber,inner*(compact?1.76:2),.046,shelfFront-nose+.25,0,dashTop-.046,(nose+shelfFront-.25)*.5);
      B(vinyl,inner*2,dashTop-sill,.058,0,(sill+dashTop)*.5,nose+.014);
      for(const d of doors){
        if(d.wrap<=0||d.profile)continue;
        B(vinyl,.081,h-sill,d.wrap,d.side*(inner-.034),(sill+h)*.5,d.lo+d.wrap*.5);
      }
    }
    for(const d of doors){
      const s=d.side,lo=d.lo+d.wrap,hi=d.hi,l=hi-lo,z=(lo+hi)*.5;
      const foot=Math.max(sill,d.y+.028);
      B(rubber,.139,foot-d.y+.045,l,s*(inner+.039),(foot+d.y-.045)*.5,z);
      B(steel,.075,.014,l*.84,s*(inner+.045),foot+.002,z);
      B(0x17181c,.013,.012,l*.76,s*(inner+.063),foot+.006,z);

      if(d.post!==null){
        // The imported roof and body already contain the structural B
        // pillar. A second tubular upright beside it looked like a loose
        // strut when the front and rear leaves were open.
        const dz=d.post;
        B(vinyl,.131,h-y,.061,s*(inner+.021),(h+y)/2,dz);

      }
      if(d.front){

        B(rubber,.38,.023,l*.318,s*.273,foot+.012,z+l*.215);
        B(vinyl,inner,.29,.085,s*inner/2,foot+.12,hi-.025);
        if(id==='van')B(vinyl,inner,.41,l,s*inner/2,.535,z);
      }
    }
    if(id!=='storm')B(vinyl,inner*1.9,(h-sill)*.83,.061,0,sill+(h-sill)*.409,back+.029);
  });
}
// GT500 uses frameless side glass. Its separate source pane ends 27–60 mm
// above the cut paint belt, and the generic door card does not seal that
// gap. Reconstruct the belt weatherstrip from the actual moving glass and
// painted door geometry; attach it to the same hinge, not the fixed cabin.
function stormWindowSeat(v,d,sections,index,skin){
  const s=d.side,glass=[],paint=[];
  for(const {i,meshes} of sections){
    const g=meshes[index+1];if(!g)continue;
    const src=v.skin[i],p=g.attributes.position,idx=g.index;
    const pt=k=>[p.getX(k),p.getY(k),p.getZ(k)];
    if(src.glass){
      const rim=new Map(),key=a=>a.map(x=>Math.round(x*1e5)).join(',');
      for(let j=0;j<idx.count;j+=3)for(let k=0;k<3;k++){
        const a=pt(idx.getX(j+k)),b=pt(idx.getX(j+(k+1)%3));
        if(Math.max(a[1],b[1])>.941)continue;
        const A=key(a),B=key(b),pair=A<B?A+';'+B:B+';'+A;
        if(!rim.delete(pair)&&A!==B)rim.set(pair,[a,b]);
      }
      glass.push(...rim.values());
    }else if(src.o.material===v.paint){
      for(let j=0;j<idx.count;j+=3){
        const t=[pt(idx.getX(j)),pt(idx.getX(j+1)),pt(idx.getX(j+2))];
        if(Math.max(...t.map(p=>p[1]))<.84)continue;
        for(let k=0;k<3;k++)paint.push([t[k],t[(k+1)%3]]);
      }
    }
  }
  if(!glass.length||!paint.length)return;
  function cross(edges,z){
    const out=[];
    for(const [a,b] of edges){
      if(z<Math.min(a[2],b[2])-1e-6||z>Math.max(a[2],b[2])+1e-6||Math.abs(b[2]-a[2])<1e-8)continue;
      const t=clamp((z-a[2])/(b[2]-a[2]),0,1);
      out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z]);
    }
    return out;
  }
  const ends=glass.flat().map(p=>p[2]),lo=Math.min(...ends),hi=Math.max(...ends);
  // Follow the bottom glass stations themselves as well as a fine, regular
  // sampling grid. The pane above the strip remains exactly as imported.
  const stations=[...new Set([...ends,...Array.from({length:41},(_,k)=>lo+(hi-lo)*k/40)])].sort((a,b)=>a-b);
  let prev=null,first=null;
  for(const z of stations){
    const gs=cross(glass,z),ps=cross(paint,z).filter(p=>p[1]>.84);
    if(!gs.length||!ps.length)continue;
    const g=gs.reduce((a,b)=>a[1]<b[1]?a:b);
    const x=Math.abs(g[0]),Y=g[1];
    const near=ps.filter(p=>Math.abs(p[0])>x+.004&&p[1]<=Y+.014&&p[1]>=Y-.043);
    const bank=near.length?near:ps;
    const y=Math.max(...bank.map(p=>p[1]));
    const out=bank.filter(p=>p[1]>=y-.009).reduce((a,b)=>a[0]*s>b[0]*s?a:b);
    const X=Math.abs(out[0]);
    const row=[
      [s*(X-.007),out[1]-.005,z],       // recessed under the real upper painted lip
      [s*(x+.009),Y-.004,z],            // sweep up to the outer rubber lip
      [s*(x+.004),Y+.007,z],            // overlap the lower edge of the glass
      [s*(x-.008),Y+.007,z],
      [s*(x-.014),Y-.010,z],
      [s*(d.inner-.024),Math.min(.878,Y-.031),z] // inner door card return
    ];
    if(prev)for(let k=0;k<row.length-1;k++)skin.quad(k===0?0x20242a:0x101419,prev[k],row[k],row[k+1],prev[k+1]);
    if(!first)first=row;
    prev=row;
  }
  // Close the two molded ends instead of leaving thin edges in close-up.
  for(const row of [first,prev])if(row)for(let k=1;k<row.length-1;k++)skin.face(0x171b21,row[0],row[k],row[k+1]);
}

function coachTrim(v,d,edges,sections,index){
  const skin=trimBatch(),body=trimBatch(),id=v.id,s=d.side;
  const black=0x10131a,seal=0x191d24,slate=0x303743,alloy=0x9ca8b6;
  if(s){
    const x=s*d.inner,poly=cardPolygon(d),h=d.h-d.y;
    // The Compact's glass begins at about .96; its painted door profile
    // rises higher near the pillar. The synthetic card must stay inside.
    const cardTop=id==='gp_compact'?Math.min(d.h,.918):d.h;
    const at=([y,z],depth=0)=>[x+s*(depth-(id==='storm'?clamp((y-d.h+.16)/.12,0,1)*.025:0)),Math.min(y,cardTop),z];
    const trim=({w210:0x94613a,bolt:0x80362c,rod:0x985732,spring:0x8e452b,gt:0x8d1d24,van:0xb29674,storm:0x24262e})[id]||0x404552;
    const mid=[(d.y+d.h)*.5,(d.lo+d.wrap+d.hi)*.5];
    const inset=poly.map(([y,z])=>[mid[0]+(y-mid[0])*.57,mid[1]+(z-mid[1])*.82]);
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length,a=poly[i],b=poly[j],A=inset[i],B=inset[j];
      skin.quad(seal,at(a),at(b),at(B),at(A));
      skin.quad(black,at(A),at(B),at(B,-.011),at(A,-.011));
      skin.face(trim,at(A,-.011),at(B,-.011),at(mid,-.011));
      const lip=p=>id==='storm'&&p[0]>d.h-.055?.030:.059;
      skin.quad(slate,at(a),at(b),at(b,lip(b)),at(a,lip(a)));
    }
    // Return the clipped rim all the way to the inner face. Separate
    // returns on the body remain when the door is torn from its hinges.
    for(const [a,b,glass] of edges){
      const high=glass;
      const back=p=>[high?p[0]-s*.023:x,p[1],p[2]];
      const A=back(a),B=back(b);
      skin.quad(high?black:slate,a,b,B,A);
      if(!high){
        if(id!=='storm')body.quad(seal,a,b,[x-s*.025,b[1],b[2]],[x-s*.025,a[1],a[2]]);
      }else{
        // The fixed rubber return sits just inside the glass aperture.
        const inset=p=>[p[0]-s*.021,p[1],p[2]];
        const edge=p=>[p[0]-s*.021,p[1]+(mid[0]-p[1])*.034,p[2]+(mid[1]-p[2])*.044];
        if(!passengerCabin[id]&&!stockGlassIslands.has(id)&&Math.max(a[1],b[1])>d.h+.061)body.quad(seal,inset(a),inset(b),edge(b),edge(a));
        const rim=p=>[p[0],p[1]+(d.h-p[1])*.031,p[2]+(mid[1]-p[2])*.044];
        skin.quad(black,a,b,rim(b),rim(a));
        skin.quad(black,A,B,rim(B),rim(A));
        skin.quad(slate,rim(A),rim(B),rim(b),rim(a));
      }
    }
    if(passengerCabin[id]){
      // Cap the whole door card, including the space below the window seal.
      const rail=(u,v,Y)=>[s*u,Y,v];
      const left=d.lo+.003,right=d.hi-.003,top=cardTop+.004;
      const outer=id==='gp_compact'?Math.min(d.w-.026,.61):d.w-.026;
      const A=rail(d.inner-.01,left,top),B=rail(d.inner-.01,right,top),
       C=rail(outer,right,top),D=rail(outer,left,top);
      const low=p=>[p[0],cardTop-.015,p[2]];
      skin.quad(seal,A,B,C,D);
      for(const [a,b] of [[A,B],[B,C],[C,D],[D,A]])skin.quad(black,a,b,low(b),low(a));
      for(const [a,b,isGlass] of edges){
        if(!isGlass||Math.max(a[1],b[1])>d.h+.088)continue;
        const foot=p=>[p[0]-s*.021,top-.004,p[2]];
        skin.quad(black,a,b,foot(b),foot(a))
      }
    }
    if(id==='storm')stormWindowSeat(v,d,sections,index,skin);
    const l=d.hi-d.lo-d.wrap,z=mid[1],y=mid[0];
    const furniture=coachDetails((B,D,H)=>{
      const flip=d.backHinge?-1:1;
      if(d.front&&!isW210(id)&&id!=='storm'&&!passengerCabin[id]&&(!stockGlassIslands.has(id)||id==='rod')){
        // The narrow end of the stalk sits in a small triangular sail.
        const cabin=passengerCabin[id]||GLB[id].spec.cabin;
        const mz=({bolt:.45,gt:.685,storm:.342}[id]??cabin[3]-.146);
        const anchor=Math.min(d.hi-.039,mz);
        H(black,.024,[[s*(cabin[0]-.076),d.h-.046,mz],[s*(d.inner+.052),d.h-.036,anchor]]);
        B(black,.055,.052,.088,s*(d.inner+.046),d.h-.033,anchor);
      }
      B(black,.053,.051,l*.51,x-s*.035,y-.015,z);
      B(slate,.05,.018,l*.48,x-s*.036,y+.012,z);
      B(black,.022,.051,l*.206,x-s*.019,y+h*.196,z+l*.245*flip);
      B(alloy,.027,.016,l*.153,x-s*.029,y+h*.2,z+l*.238*flip);
      B(black,.039,.049,l*.526,x-s*.018,y-h*.324,z-.056*l);
      B(alloy,.011,.009,l*.764,x-s*.003,d.h-.049,z);
      D(black,Math.min(.066,h*.123),.016,x-s*.01,y-h*.26,z+l*.299,0,0,Math.PI/2);
      D(slate,Math.min(.048,h*.093),.017,x-s*.015,y-h*.26,z+l*.299,0,0,Math.PI/2);
      if(id!=='storm')B(black,.038,.026,l-.029,x+s*.027,cardTop-.011,z);
    });
    return {moving:combineTrim(skin.geo(),furniture),fixed:body.geo()};
  }
  // The actual stamped cover forms its own underside, including compound
  // curves. An independent flat rectangular liner would show through it.
  if(id==='storm'){
    // The source includes the real underside and engine-bay perimeter.
    // Avoid projecting hundreds of synthetic black/red triangles through
    // both surfaces. Only cap the newly cut outer paint seam.
    for(const [a,b] of edges){
      if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.001)continue;
      const under=p=>[p[0],p[1]-.015,p[2]];
      skin.quad(seal,a,b,under(b),under(a));
    }
    // The stamped underside has a wider U-shaped aperture than the actual
    // louver opening. Line only its exposed painted backing; the real vent,
    // where the exterior has no sheet, remains open. This lining is part of
    // the bonnet leaf and does not touch the fixed engine compartment.
    const top=[],under=[];
    for(const {i,meshes} of sections){
      const g=meshes[index+1];if(!g)continue;
      const m=v.skin[i].o.material;if(m!==v.paint&&m!==GLBM.Gloss)continue;
      const p=g.attributes.position,pt=j=>{const k=g.index.getX(j);return [p.getX(k),p.getY(k),p.getZ(k)]};
      for(let j=0;j<g.index.count;j+=3){
        const a=pt(j),b=pt(j+1),c=pt(j+2);
        if(Math.max(a[2],b[2],c[2])<.98||Math.min(a[2],b[2],c[2])>1.53||Math.min(a[0],b[0],c[0])>.52||Math.max(a[0],b[0],c[0])<-.52)continue;
        const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
        if(Math.abs(det)<1e-8||m===v.paint&&det>=0)continue; // upward outer sheet only
        (m===v.paint?top:under).push([a,b,c,ux,uz,vx,vz,det]);
      }
    }
    const sample=(faces,x,z)=>{
      let y=-Infinity;
      for(const [a,b,c,ux,uz,vx,vz,det] of faces){
        const dx=x-a[0],dz=z-a[2],u=(dx*vz-dz*vx)/det,w=(ux*dz-uz*dx)/det;
        if(u>=-1e-5&&w>=-1e-5&&u+w<=1.00001)y=Math.max(y,a[1]+u*(b[1]-a[1])+w*(c[1]-a[1]));
      }
      return y
    };
    const cache=new Map(),probe=(x,z)=>{
      const key=x.toFixed(5)+','+z.toFixed(5);if(cache.has(key))return cache.get(key);
      const paint=sample(top,x,z),black=sample(under,x,z);
      const q=Number.isFinite(paint)&&!Number.isFinite(black)&&!(Math.abs(x)<.265&&z>1.245)?[x,paint-.018,z]:null;
      cache.set(key,q);return q
    };
    function boundary(a,b,good){
      let lo=a,hi=b;if(!good)[lo,hi]=[hi,lo];
      for(let i=0;i<5;i++){const m=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];if(probe(...m))lo=m;else hi=m}
      return probe(...lo)
    }
    function linerTri(t){
      const q=t.map(p=>probe(...p)),poly=[];
      if(!q.some(Boolean))return;
      for(let j=0;j<3;j++){
        const k=(j+1)%3;if(q[j])poly.push(q[j]);
        if(!!q[j]!==!!q[k]){const e=boundary(t[j],t[k],q[j]);if(e)poly.push(e)}
      }
      for(let i=2;i<poly.length;i++)skin.face(seal,poly[0],poly[i-1],poly[i]);
    }
    // A small conforming grid is generated once per model in panelCache.
    for(let i=0;i<42;i++)for(let j=0;j<22;j++){
      const x=-.504+i*.024,z=1.006+j*.024,A=[x,z],B=[x+.024,z],C=[x+.024,z+.024],D=[x,z+.024];
      linerTri([A,B,C]);linerTri([A,C,D]);
    }
    return {moving:skin.geo(),fixed:null}
  }
  const van=id==='van';
  const inner=p=>van?[p[0],p[1],p[2]+.025]:[p[0],p[1]-.027,p[2]];
  const deck=[],depth=van?.037:.047;
  for(const [a,b] of edges){
    const A=inner(a),B=inner(b);
    skin.quad(slate,a,b,B,A);
    const lip=p=>van?[p[0],p[1],p[2]+depth]:[p[0],Math.min(d.lip-.034,p[1]-depth),p[2]];
    body.quad(black,a,b,lip(b),lip(a));
  }
  for(const {i,meshes} of sections){
    const g=meshes[index+1];if(!g)continue;
    const src=v.skin[i].o;
    if(src.material!==v.paint&&!(id==='storm'&&src.material===GLBM.Band)&&!(id==='gt'&&d.dir<0))continue;
    const a=g.attributes.position,pt=j=>{const k=g.index.getX(j);return inner([a.getX(k),a.getY(k),a.getZ(k)])};
    for(let j=0;j<g.index.count;j+=3){
      const A=pt(j),B=pt(j+1),C=pt(j+2);
      skin.face(seal,A,C,B);deck.push([A,B,C]);
    }
  }
  // Pressed reinforcement follows the local height of the bonnet.
  // Project ribbons onto the already cut sheet, avoiding the vent cutouts.
  if(!van&&deck.length){
    const sample=(u,t)=>{
      const x=u*(d.left+(d.right-d.left)*t),z=d.z+(d.end-d.z)*t;
      let y=-Infinity;
      for(const [a,b,c] of deck){
        const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],det=bx*cz-bz*cx;
        if(Math.abs(det)<1e-8)continue;
        const s=((x-a[0])*cz-(z-a[2])*cx)/det,r=((z-a[2])*bx-(x-a[0])*bz)/det;
        if(s<-.00001||r<-.00001||s+r>1.00001)continue;
        y=Math.max(y,a[1]+s*(b[1]-a[1])+r*(c[1]-a[1]));
      }
      return isFinite(y)?[x,y-.012,z]:null;
    };
    function rib(x,z,X,Z,dx,dz){
      let prev=null;
      for(let j=0;j<=10;j++){
        const a=x+(X-x)*j/10,b=z+(Z-z)*j/10;
        const l=sample(a-dx,b-dz),r=sample(a+dx,b+dz);
        if(l&&r&&prev){
          const [L,R]=prev,edge=p=>[p[0],p[1]+.018,p[2]];
          skin.quad(0x515965,L,l,r,R);
          skin.quad(slate,L,l,edge(l),edge(L));
          skin.quad(slate,R,r,edge(r),edge(R));
        }
        prev=l&&r?[l,r]:null;
      }
    }
    for(const k of [-1,1]){
      rib(.828*k,.086,.828*k,.884,.043,0);
      rib(.733*k,.188,.09*k,.802,.041,0);
    }
    for(const t of [.112,.871])rib(-.82,t,.82,t,0,.023);
  }
  return {moving:skin.geo(),fixed:body.geo()};
}
function combineTrim(...geos){
  const g=new THREE.BufferGeometry();
  for(const key of ['position','normal','color']){
    const out=new Float32Array(geos.reduce((sum,o)=>sum+o.attributes[key].array.length,0));
    let offset=0;
    for(const geo of geos){const a=geo.attributes[key].array;out.set(a,offset);offset+=a.length}
    g.setAttribute(key,new THREE.BufferAttribute(out,3));
  }
  return g;
}
// Cars share immutable cut geometry. Masks, hinge transforms and paint belong
// to the individual car. Intact cars still use the original batched meshes.
const panelCache=new Map();
// The imported S550 body was an exterior-only shell around the door
// aperture. Build its stamped rear jamb from the actual shut-line cross
// sections, rather than a grey rectangular wall across the cabin. The
// geometry is cached, but the body material is per-car so it follows paint.
function stormRearJamb(v,sections){
  if(v.id!=='storm')return null;
  const metal=trimBatch(),rubber=trimBatch(),rings=[];
  for(const [index,d] of v.plan.entries()){
    if(!d.side)continue;
    const s=d.side,faces=[];
    for(const {i,meshes} of sections){
      if(v.skin[i].o.material!==v.paint)continue;
      for(const g of [meshes[0],meshes[index+1]]){
        if(!g)continue;
        const p=g.attributes.position,I=g.index,pt=j=>{const k=I.getX(j);return [p.getX(k),p.getY(k),p.getZ(k)]};
        for(let j=0;j<I.count;j+=3){
          const a=pt(j),b=pt(j+1),c=pt(j+2);
          if(Math.min(a[0]*s,b[0]*s,c[0]*s)<.55||Math.min(a[2],b[2],c[2])>-.38||Math.max(a[2],b[2],c[2])<-.73)continue;
          const uy=b[1]-a[1],uz=b[2]-a[2],vy=c[1]-a[1],vz=c[2]-a[2],det=uy*vz-uz*vy;
          if(Math.abs(det)>1e-8)faces.push({a,b,c,uy,uz,vy,vz,det})
        }
      }
    }
    function rear(y){
      let z=Infinity;
      for(let k=0;k<d.contour.length;k++){
        const [a,b]=d.contour[k],[c,e]=d.contour[(k+1)%d.contour.length];
        if(y<Math.min(b,e)||y>Math.max(b,e)||Math.abs(b-e)<1e-8)continue;
        z=Math.min(z,a+(c-a)*(y-b)/(e-b))
      }
      return z
    }
    function at(y,z){
      let X=-Infinity;
      for(const {a,b,c,uy,uz,vy,vz,det} of faces){
        const dy=y-a[1],dz=z-a[2],u=(dy*vz-dz*vy)/det,w=(uy*dz-uz*dy)/det;
        if(u<-.00001||w<-.00001||u+w>1.00001)continue;
        const x=s*(a[0]+u*(b[0]-a[0])+w*(c[0]-a[0]));
        if(x>.63&&x<.90)X=Math.max(X,x)
      }
      return X
    }
    const rows=[];
    for(let k=0;k<=36;k++){
      const y=.240+(.928-.240)*k/36,z=rear(y);
      if(!Number.isFinite(z))continue;
      let X=at(y,z-.003);
      if(!Number.isFinite(X))X=at(y,z+.003);
      if(!Number.isFinite(X))X=at(y,z-.012);
      if(!Number.isFinite(X))continue;
      // Rounded outer return, painted latch channel and recessed seal.
      const inner=Math.max(.660,X-.135),mid=Math.max(.682,X-.105);
      rows.push({y,z,X,points:[[s*(X-.003),y,z-.005],[s*(X-.024),y,z-.017],
        [s*mid,y,z-.022],[s*inner,y,z-.047],[s*(inner-.012),y,z-.060]]});
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1].points,b=rows[i].points;
      for(let k=0;k<4;k++){
        const batch=k<3?metal:rubber,color=k<3?0xffffff:0x151820;
        if(s>0)batch.quad(color,a[k],b[k],b[k+1],a[k+1]);
        else batch.quad(color,a[k+1],b[k+1],b[k],a[k]);
      }
    }
    // A compact latch striker sits inside the painted recess, not on the
    // exposed outer paint. It is attached to the fixed rear quarter.
    const q=rows.reduce((best,row)=>!best||Math.abs(row.y-.628)<Math.abs(best.y-.628)?row:best,null);
    if(q)rings.push([s*Math.max(.684,q.X-.080),q.y,q.z-.020]);
  }
  const paint=metal.geo(),seal=rubber.geo();
  const latch=rings.length?coachDetails((B,D,H)=>{for(const [x,y,z] of rings){
    B(0x282c33,.036,.067,.012,x,y,z+.004);
    B(0x8c939a,.023,.039,.020,x,y,z+.015);
    B(0x4c5258,.014,.025,.014,x,y,z+.025);
  }}):null;
  return {paint,seal:seal&&latch?combineTrim(seal,latch):seal||latch};
}

function cutCoach(v){
  const plan=v.plan,edges=plan.map(()=>[]),sections=[];
  for(const [i,src] of v.skin.entries()){
    const g=src.geo.clone().applyMatrix4(src.matrix),res=coachSplit(g,plan,src.o.material===v.paint||(v.id==='storm'&&src.o.material===GLBM.Band),src.glass,v.id);
    if(!res)continue;
    sections.push({i,meshes:res.pieces});
    res.lip.forEach((list,k)=>{for(const edge of list)edges[k].push(edge)});
  }
  // Rebuild moving seals from actual window boundaries. Shared triangle
  // edges cancel, so the frame follows curved glass without taking roof trim.
  for(const {i,meshes} of sections){
    if(v.id==='storm'||!v.skin[i].glass)continue;
    plan.forEach((d,j)=>{
      const g=meshes[j+1];if(!d.side||!g)return;
      const rim=new Map(),p=g.attributes.position;
      const point=k=>[p.getX(k),p.getY(k),p.getZ(k)];
      const key=a=>a.map(x=>Math.round(x*1e5)).join(',');
      for(let k=0;k<g.index.count;k+=3){
        for(let l=0;l<3;l++){
          const a=point(g.index.getX(k+l)),b=point(g.index.getX(k+(l+1)%3));
          if(!passengerCabin[v.id]&&(Math.min(a[1],b[1])<d.h-.055||Math.min(Math.abs(a[0]),Math.abs(b[0]))>d.w-.01))continue;
          const A=key(a),B=key(b),pair=A<B?A+';'+B:B+';'+A;
          if(!rim.delete(pair)&&A!==B)rim.set(pair,[a,b,true]);
        }
      }
      for(const edge of rim.values())edges[j].push(edge);
    });
  }
  const trim=plan.map((d,i)=>coachTrim(v,d,edges[i],sections,i));
  // Line the fixed pillars from their original triangles. This also covers
  // the inside faces seen through an open door, without projecting past the roof.
  const cell=cabinFrame(v),liner=trimBatch();
  if(cell)for(const src of v.skin){
    if(src.glass||src.o.material.transparent)continue;
    if(v.id==='storm'&&src.o.material!==v.paint)continue;
    const section=sections.find(q=>v.skin[q.i]===src);
    const cutBody=passengerCabin[v.id]||v.id==='storm'||stockGlassIslands.has(v.id);
    if(cutBody&&section&&!section.meshes[0])continue;
    const inBodySpace=cutBody&&!!section?.meshes[0];
    const g=inBodySpace?section.meshes[0]:src.geo,p=g.attributes.position,idx=g.index;
    const point=(i,q)=>{q.fromBufferAttribute(p,idx?idx.getX(i):i);return inBodySpace?q:q.applyMatrix4(src.matrix)};
    const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    const d=plan[0],back=passengerCabin[v.id]?.[2]??GLB[v.id]?.spec.cabin[2]??-1.36,front=passengerCabin[v.id]?.[3]??GLB[v.id]?.spec.cabin[3]??.9;
    for(let i=0;i<(idx?idx.count:p.count);i+=3){
      point(i,a);
      if(a.y<d.h-.057||a.z<back-.01||a.z>front+.01)continue;
      point(i+1,b);point(i+2,c);const s=Math.sign(a.x);
      if([a,b,c].some(q=>q.x*s<d.w*.59||q.y<d.h-.057||q.z<back-.01||q.z>front+.01))continue;
      if(Math.max(a.y,b.y,c.y)<d.h+.071)continue;
      const inner=q=>[q.x-s*.013,q.y-.006,q.z];
      liner.face(0x20232b,inner(a),inner(c),inner(b));
    }
  }
  const lining=liner.geo();
  return {sections,trim,cell:lining?combineTrim(cell,lining):cell,jamb:stormRearJamb(v,sections)};
}
function prepareCoach(v){
  if(v.rig||!v.plan)return v.rig;
  const key=v.id+':'+v.skin.map(s=>s.geo.attributes.position.count).join(',');
  if(!panelCache.has(key))panelCache.set(key,cutCoach(v));
  const {sections,trim,cell,jamb}=panelCache.get(key);
  const frame=new THREE.Group(),original=[];
  v.body.add(frame);frame.name='frame';
  if(cell)frame.add(new THREE.Mesh(cell,vcMat('cell',{roughness:.72,side:THREE.DoubleSide})));
  if(jamb?.paint){const m=new THREE.Mesh(jamb.paint,v.paint);m.name='stormPaintedJamb';frame.add(m)}
  if(jamb?.seal){const m=new THREE.Mesh(jamb.seal,vcMat('stormJambSeal',{roughness:.7,side:THREE.DoubleSide}));m.name='stormJambSeal';frame.add(m)}
  const leaves=v.plan.map((d,i)=>{
    const hinge=new THREE.Group(),leaf=new THREE.Group();
    hinge.name=d.key;hinge.position.set(...d.pivot);leaf.position.copy(hinge.position).negate();
    hinge.add(leaf);frame.add(hinge);
    leaf.add(new THREE.Mesh(trim[i].moving,vcMat('lining14',{roughness:.67,side:THREE.DoubleSide})));
    if(trim[i].fixed)frame.add(new THREE.Mesh(trim[i].fixed,vcMat('jam14',{roughness:.58,side:THREE.DoubleSide})));
    const bay=d.side?null:powerUnit(v.id,d);if(bay)frame.add(bay);
    return {hinge,leaf,bay,d};
  });
  for(const {i,meshes} of sections){
    const src=v.skin[i].o;
    original.push(src);
    meshes.forEach((geo,k)=>{
      if(!geo)return;
      const mat=v.skin[i].glass?cg('window14'+src.material.uuid,()=>{
        const m=src.material.clone();m.side=THREE.DoubleSide;m.depthWrite=!m.transparent;return m;
      }):src.material;
      const m=geo.userData.stormCowl?[mat,cg('stormCowlMat95',()=>std(0x171b22,{roughness:.78,metalness:.08}))]:mat;
      const mesh=new THREE.Mesh(geo,m);
      if(k)leaves[k-1].leaf.add(mesh);
      else frame.add(mesh);
    });
  }
  if(v.outline)original.push(v.outline);
  v.rig={frame,leaves,original};return v.rig;
}
function poseCoach(v,mask,amount=0){
  if(!v.plan||(!v.rig&&!amount&&!mask))return;
  const rig=prepareCoach(v),on=!!(mask||amount);
  if(v.deckWing){
    const parent=on?rig.leaves.find(p=>p.d.key==='deck').leaf:v.tuneG;
    if(v.deckWing.parent!==parent)parent.add(v.deckWing)
  }
  rig.frame.visible=on;
  if(v.closedCabin)v.closedCabin.visible=!on;
  for(const o of rig.original)o.visible=!on;
  if(!on)return;
  rig.leaves.forEach(({hinge,d,bay},i)=>{
    hinge.visible=!(mask&(1<<i));
    hinge.rotation[d.side?'y':'x']=amount*d.swing;
    if(bay)bay.visible=!!amount||!hinge.visible;
  });
}
let inspectCar=false,opening=0;
function resetInspection(){
  inspectCar=false;opening=0;
  if(showCar){liftLights(showCar,0);poseCoach(showCar,0);inspectionExtras(showCar,true)}
  $('gInspect').setAttribute('aria-pressed','false');
  $('gInspect').textContent='Огляд';
}
$('gInspect').onclick=()=>{
  if(!showCar||!showCar.plan)return;
  inspectCar=!inspectCar;
  $('gInspect').setAttribute('aria-pressed',String(inspectCar));
  $('gInspect').textContent=inspectCar?'Закрити':'Огляд';
  const rear=showCar.plan.some(p=>p.engine&&p.dir<0);
  resetOrbit();if(inspectCar){showSpin.rotation.y=rear?2.49:.65;spinV=0;spinT=performance.now()}
  SFX.click();
};
function inspectionExtras(v,visible){
  for(const o of [v.cosTop,v.cosGlow,v.driver?.g])if(o)o.visible=visible;
}
function stepInspection(dt){
  if(screen!=='garage'||!showCar)return;
  const next=clamp(opening+dt*(inspectCar?1.87:-2.3),0,1);
  if(next!==opening){
    opening=next;liftLights(showCar,next*next*(3-2*next));inspectionExtras(showCar,!opening);poseCoach(showCar,0,next*next*(3-2*next));
  }
}

// The F40 covers and their reflectors share a transverse hinge behind the lamps.
function fitPopups(body,parts,paint){
  const hinge=new THREE.Group(),tray=new THREE.Group();
  hinge.position.set(0,.635,1.5975);tray.position.copy(hinge.position).negate();
  hinge.add(tray);body.add(hinge);hinge.name='F40 popups';
  for(const p of parts)if(p.mat.startsWith('Popup'))tray.add(new THREE.Mesh(p.geo,glbMat(p.mat.slice(5),paint)));
  const halos=new THREE.Group();hinge.add(halos);halos.visible=false;
  for(const s of [-1,1]){
    const lamp=new THREE.Sprite(GLOW.head);lamp.scale.setScalar(.36);
    lamp.position.set(s*.537,-.008,.282).applyAxisAngle(new THREE.Vector3(1,0,0),.66);halos.add(lamp);
  }
  return {hinge,halos};
}
function liftLights(v,t){
  if(!v.popup)return;
  v.popup.hinge.rotation.x=-.66*t;
  v.popup.halos.visible=t>.84;
}
// Local +Z points forward. Each beam starts narrow at the bumper and
// fans out towards the far end. One additive draw per vehicle.
function roadLight(v){
  const x=v.popup ? .537 : Math.min(v.hw*.76,Math.max(.24,...(GLB[v.id]?.glows||[]).filter(g=>g.kind==='head').map(g=>Math.abs(g.pos.x)),v.hw*.52));
  const geo=cg('fans'+x,()=>{
    const pos=[],rgb=[],idx=[];
    for(const s of [-1,1])for(let i=0;i<=24;i++){
      const t=i/24,w=.185+1.41*t;
      for(let j=0;j<=12;j++){
        const u=j/6-1,k=pos.length/3,light=(1-u*u)**2*(1-t)**1.65*Math.min(1,t*13);
        pos.push(s*(x+.28*t)+w*u,0,t*6.4);rgb.push(light,light,light);
        if(i&&j)idx.push(k-14,k-1,k,k-14,k,k-13);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.setIndex(idx);return g;
  });
  const col=v.beamColor||0xfff1cc;
  const mat=cg('roadLight'+col,()=>new THREE.MeshBasicMaterial({color:col,vertexColors:true,transparent:true,opacity:.58,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const b=new THREE.Mesh(geo,mat);b.position.set(0,.052,v.hl-.06);b.renderOrder=2;
  v.root.add(b);return b;
}
function buildCar(id,color){

  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const paint=rimify(HI()?new THREE.MeshPhysicalMaterial({color,roughness:.31,metalness:.18,clearcoat:.70,clearcoatRoughness:.17,envMapIntensity:.80})
    :new THREE.MeshStandardMaterial({color,roughness:.28,metalness:.19,envMapIntensity:.76}),.095);
  const P=(geo,m,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;body.add(o);return o};
  const wheels=[];
  const wst=id==='e55'?'amg':id==='w210'?'classic':id==='bolt'?'carrera':['bug','monster','dozer','magnet'].includes(id)?'off':['spring','van','rod'].includes(id)?'steel':['hatch','cube'].includes(id)?'mesh':id==='storm'?'shelby':'std';
  const W=(x,z,r,w,front)=>{const G=wheelGeo(r,w,wst);for(const sx of [-1,1]){const p=new THREE.Group();p.position.set(x*sx,r,z);const s=new THREE.Group();s.scale.x=sx;p.add(s);
    const t=new THREE.Mesh(G.tyre,wst==='off'?MAT.tyreAT:MAT.tyreT);t.castShadow=false; // the car's shadow proxy already covers the wheels
    s.add(t);s.add(new THREE.Mesh(wheelVC(G.rim,G.dark,G.cap,wst==='off',paint.color,G.rotor,wst==='shelby',G.brake),vcMat('rim',{metalness:.65,roughness:.37,envMapIntensity:1.05})));
    if(wst!=='off'){const cal=new THREE.Mesh(G.cal,MAT.caliper);cal.scale.x=sx;cal.rotation.x=front?-.7:.7;p.add(cal)}
    root.add(p);wheels.push({p,s,r,front,w,wst,rimCount:G.rim.index?.count||G.rim.attributes.position.count})}};
  const glow=(m,x,y,z,s)=>{const g=new THREE.Sprite(m);g.position.set(x,y,z);g.scale.setScalar(s);body.add(g)};
  const lights=(hx,hy,hz,tx,ty,tz,hw,th)=>{for(const sx of [-1,1]){P(box(hw||.34,.13,.06),MAT.head,hx*sx,hy,hz);P(box(hw||.34,th||.11,.06),MAT.tail,tx*sx,ty,tz);
    glow(GLOW.head,hx*sx,hy,hz+.1,.55);glow(GLOW.tail,tx*sx,ty,tz-.08,.38)}};
  // small details shared by all models
  const D=o=>{
    if(o.plate)for(const [z,y,back] of o.plate){const pl=P(box(.44,.14,.025),MAT.plate,0,y,z);if(back)pl.rotation.y=Math.PI}
    if(o.grille){const [z,y,w]=o.grille;P(box(w,.2,.04),MAT.dark,0,y,z);for(let k=-1;k<=1;k++)P(box(w*.92,.025,.05),MAT.chrome,0,y+k*.06,z+.01)}
    if(o.mirror&&LST){let j=LST.findIndex(s=>s[7]);if(j<0)j=1;const st=LST[Math.max(0,j)],zz=st[0]-.08,bx=st[2]-.02,by=st[3];
      for(const sx of [-1,1]){P(box(.1,.035,.05),MAT.black,(bx+.04)*sx,by+.03,zz);
        P(cg('mirH2',()=>new THREE.SphereGeometry(1,12,8).scale(.075,.05,.035)),paint,(bx+.1)*sx,by+.07,zz);
        P(box(.12,.07,.01),MAT.glass,(bx+.1)*sx,by+.07,zz-.03)}}
    else if(o.mirror){const [x,y,z]=o.mirror;for(const sx of [-1,1]){P(box(.09,.03,.03),MAT.black,(x-.07)*sx,y-.03,z+.02,0,0,.35*sx);
      const hs=P(cg('mirH',()=>new THREE.SphereGeometry(1,12,8).scale(.045,.05,.11).translate(0,0,0)),paint,(x+.02)*sx,y,z,0,.25*sx);
      P(box(.012,.07,.15),MAT.glass,(x+.02)*sx,y,z-.045,0,.25*sx);P(box(.015,.02,.06),MAT.amber,(x+.065)*sx,y-.005,z+.02,0,.25*sx)}}
    if(o.cabin){const [w,h,l0,y,z0]=o.cabin,l=l0-.14,z=z0-.07;P(box(w,h,l),MAT.inner,0,y,z);const top=y+h/2;
      P(box(w*.68,.08,.2),MAT.seat,0,top+.01,z+l/2-.18);P(box(w*.6,.015,.04),MAT.chrome,0,top+.055,z+l/2-.25);
      P(box(.14,.06,.02),MAT.head,-w*.15,top+.04,z+l/2-.285);
      // dashboard detail: hood over the gauges, two dials, centre screen, console and door cards
      if(o.driver){const [dx,dy,dz]=o.driver,dz2=z+l/2-.24;P(box(.3,.05,.12),MAT.seat,dx,top+.075,dz2+.02);
        for(const k of [-1,1]){P(cyl(.04,.04,.012,14),MAT.white,dx+k*.065,top+.06,dz2-.035,Math.PI/2-.35);P(cyl(.046,.046,.01,14),MAT.chrome,dx+k*.065,top+.058,dz2-.03,Math.PI/2-.35)}
        P(box(.16,.1,.015),MAT.glass,0,top+.06,dz2-.04,-.35);P(box(.14,.08,.012),MAT.head,0,top+.06,dz2-.035,-.35);
        P(box(.12,.12,Math.min(.7,l*.4)),MAT.seat,0,dy+.06,dz-.05);P(box(.05,.05,.05),MAT.chrome,0,dy+.15,dz+.12);
        for(const sx of [-1,1])P(box(.03,h*.45,Math.min(.9,l*.5)),MAT.seat,sx*(w/2-.03),top-h*.2,dz)}
      if(o.driver){const [dx,dy,dz]=o.driver;P(box(.3,.42,.08),MAT.seat,-dx,dy+.2,dz-.16);P(box(.16,.12,.07),MAT.seat,-dx,dy+.46,dz-.17);P(box(.3,.08,.3),MAT.seat,-dx,dy+.02,dz)}
      if(l>1.6&&o.driver){const dy=o.driver[1];P(box(w*.8,.36,.1),MAT.seat,0,dy+.17,z-l/2+.22);for(const sx of [-1,1])P(box(.16,.1,.07),MAT.seat,sx*w*.25,dy+.4,z-l/2+.22)}}
    if(o.driver){const [x,y,z]=o.driver;driver=makeDriver(color);driver.g.position.set(x,y,z);body.add(driver.g);
      if(id!=='bug'){const sw=new THREE.Mesh(new THREE.TorusGeometry(.1,.018,5,14),MAT.black);sw.position.set(x,y+.3,z+.32);sw.rotation.x=-.5;body.add(sw);driver.wheel=sw}
      if(!isW210(id)){P(box(.32,.42,.08),MAT.seat,x,y+.2,z-.16);P(box(.16,.12,.07),MAT.seat,x,y+.46,z-.17)}}
    if(o.skirt){const [x,y,l]=o.skirt;for(const sx of [-1,1])P(box(.05,.07,l),MAT.black,(x+.01)*sx,y,0)}
    if(o.doors){const [x,zs,y0,y1,hz]=o.doors;for(const sx of [-1,1]){for(const z of zs)P(box(.008,y1-y0-.04,.012),MAT.dark,(x-.004)*sx,(y0+y1)/2,z);
      P(box(.02,.05,.15),MAT.black,(x+.002)*sx,y1-.1,hz);P(box(.02,.022,.12),MAT.chrome,(x+.012)*sx,y1-.1,hz);P(box(.008,.012,zs[0]-zs[zs.length-1]),MAT.dark,(x-.004)*sx,y0+.06,(zs[0]+zs[zs.length-1])/2)}}
    if(o.pillar){const [x,z,y0,y1]=o.pillar;for(const sx of [-1,1])P(box(.03,y1-y0,.08),paint,x*sx,(y0+y1)/2,z)}
    if(o.flare)for(const wh of wheels){if(wh.p.position.x<0)continue;const r=wh.r;
      // body-coloured fender lip (like a real wheel arch) + dark wheel-well liner behind it
      const lip=cg(`fl2${r}`,()=>{const ro=r+.105,ri=r+.035,sh=new THREE.Shape();sh.moveTo(ro+.05,0);sh.absarc(0,0,ro,0,Math.PI,false);sh.lineTo(-ro-.05,0);sh.lineTo(-ri,0);sh.absarc(0,0,ri,Math.PI,0,true);sh.lineTo(ro+.05,0);
        const g=new THREE.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:true,bevelThickness:.018,bevelSize:.015,bevelSegments:2,curveSegments:14});g.translate(0,0,-.025);g.rotateY(Math.PI/2);return g});
      const well=cg(`wl${r}`,()=>new THREE.CylinderGeometry(r+.04,r+.04,.16,16,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2));
      for(const sx of [-1,1]){
        }}
    if(o.ex)for(const [x,y,z] of o.ex){P(cyl(.06,.065,.2,18),MAT.chrome,x,y,z,Math.PI/2);P(cyl(.045,.045,.205,16),MAT.black,x,y,z-.005,Math.PI/2)}
    if(o.stack)for(const [x,y,z,h] of o.stack){P(cyl(.065,.065,h,14),MAT.steel,x,y,z);P(cyl(.085,.085,h*.45,14),MAT.black,x,y-h*.05,z);
      for(let k=0;k<3;k++)P(cyl(.09,.09,.025,14),MAT.chrome,x,y-h*.25+k*h*.2,z);P(cyl(.07,.07,.12,14),MAT.chrome,x,y+h/2+.02,z,-.5)}
    if(o.ant){const [x,y,z]=o.ant;P(cyl(.01,.014,.42,6),MAT.black,x,y+.21,z,-.2);P(cyl(.03,.035,.03,10),MAT.black,x,y+.01,z);P(new THREE.SphereGeometry(.025,8,6),MAT.tail,x,y+.42,z-.085)}
    if(o.wiper){const [y,z,w]=o.wiper;for(const sx of [-1,1]){P(box(w*.42,.018,.03),MAT.black,sx*w*.2-.05,y+.02,z-.03,-.5,0,sx*.12);P(cyl(.025,.025,.03,8),MAT.black,sx*w*.2-.05-w*.2,y+.01,z-.02)}}
    if(o.fuel){const [x,y,z]=o.fuel;P(cyl(.07,.07,.02,14),MAT.chrome,x,y,z,0,0,Math.PI/2);P(cyl(.05,.05,.025,12),MAT.black,x+.003,y,z,0,0,Math.PI/2)}
  };
  // body loft: B(stations) adds painted shell + glass
  let LST=null;
  // height of the body's top surface along the car, from the loft stations
  const surfY=z=>{const S=LST;if(!S)return 0;if(z>=S[0][0])return S[0][5];for(let j=0;j<S.length-1;j++){const a=S[j],b=S[j+1];if(z<=a[0]&&z>=b[0]){const t=(a[0]-z)/(a[0]-b[0]||1);return a[5]+(b[5]-a[5])*t}}return S[S.length-1][5]};
  const surfA=z=>Math.atan2(surfY(z+.05)-surfY(z-.05),.1);
  // paint stripe that lies on the body and follows its curve, skipping the glass
  const stripe=(x,z0,z1,w,m)=>{const S=LST,zs=[z0];for(const st of S)if(st[0]<z0&&st[0]>z1)zs.push(st[0]);zs.push(z1);const pos=[];
    const glassAt=z=>{for(let j=0;j<S.length-1;j++)if(z<=S[j][0]&&z>=S[j+1][0])return S[j][7];return 0};
    for(let i=0;i<zs.length-1;i++){const za=zs[i],zb=zs[i+1];if(glassAt((za+zb)/2))continue;const ya=surfY(za)+.007,yb=surfY(zb)+.007;
      pos.push(x-w/2,ya,za, x+w/2,ya,za, x+w/2,yb,zb, x-w/2,ya,za, x+w/2,yb,zb, x-w/2,yb,zb)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
    const o=new THREE.Mesh(g,m);o.receiveShadow=true;body.add(o);return o};
  const pendB=[];const B=(key,st)=>{LST=st;pendB.push([key,st])};
  const flushB=()=>{const ar=wheels.filter(w=>w.p.position.x>0).map(w=>({z:w.p.position.z,r:w.r,x:w.p.position.x,w:w.w||.3}));for(const [key,st] of pendB){const g=cg('L2'+key+id,()=>loft(st,ar,isW210(id)));P(g.paint,paint).userData.shell=1;P(g.glass,MAT.glass);if(g.trim.attributes.position.count)P(g.trim,MAT.trimR||(MAT.trimR=std(0x111114,{roughness:.45,flatShading:false})));if(g.dark)P(g.dark,paint).userData.shell=1;if(g.well)P(g.well,MAT.well||(MAT.well=std(0x16161c,{roughness:.9,flatShading:false})))}};
  const lamp=(x,y,z,w,h,m,rx)=>{for(const sx of [-1,1]){const f=m===MAT.head?1:-1;P(box(w+.04,h+.04,.04),MAT.black,x*sx,y,z-.012*f,rx||0);P(box(w,h,.05),m,x*sx,y,z,rx||0);
    P(box(w+.02,h+.02,.02),MAT.lens,x*sx,y,z+.03*f,rx||0);
    if(m===MAT.head){const r=Math.min(h*.42,.06);for(const k of [-1,1])if(w>h*1.6||k<0){const c=P(cyl(r,r,.03,14),MAT.chrome,x*sx+(w>h*1.6?k*w*.24:0),y,z+.022,Math.PI/2+(rx||0));
      P(cyl(r*.55,r*.55,.035,12),MAT.white,c.position.x,y,z+.026,Math.PI/2+(rx||0))}}
    else P(box(w*.9,.012,.055),MAT.black,x*sx,y,z,rx||0);
    glow(m===MAT.head?GLOW.head:GLOW.tail,x*sx,y,z+(m===MAT.head?.08:-.08),m===MAT.head?.5:.34)}};
  const wing=(y,z,w,ch,up,stand)=>{const pr=cg(`wg${w},${ch}`,()=>{const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(ch*.35,.06,ch,.012);s.lineTo(ch,-.005);s.quadraticCurveTo(ch*.4,.01,0,-.02);
      const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false,curveSegments:6});g.rotateY(Math.PI/2);g.translate(-w/2,0,0);return g});
    P(pr,MAT.black,0,y+up,z,-.06);for(const sx of [-1,1]){P(box(.025,.14,ch+.04),MAT.black,sx*w/2,y+up,z-ch/2);
      P(box(.04,up,.1),stand||MAT.black,sx*w*.32,y+up/2,z-ch*.55,-.15)}};
  let hw,hl,top,driver=null;
  // Interior dimensions in car space. Cache the static upholstery, binnacle and door
  // cards in a single vertex-coloured mesh. The wheel still turns with the driver.
  const cockpit=(xb,belt,back,front,x,y,z,steering=driver.wheel)=>{
    const cabin=cg('cockpit:'+id,()=>{
      const parts=[],merc=isW210(id),classic=id==='rod'||id==='spring',sport=['bolt','gt','e55','storm'].includes(id);
      const hides={bolt:0x793329,rod:0x8c5133,spring:0x984327,w210:0x9b754e,e55:0x444651,gt:0x9a2021,storm:0x26242a,van:0xb29674};
      const hide=hides[id]||0x494850,trim=merc||classic?0x653519:0x444a56,coal=0x14141b,metal=0xa7aeb6;
      const add=(g,c,...a)=>parts.push([g,new THREE.Color(c),M4(...a)]);
      const block=(c,w,h,l,...pos)=>add(box(w,h,l),c,...pos);
      const pad=(c,w,h,l,X,Y,Z,angle=0)=>add(cg('cushion',()=>{
        const g=new THREE.SphereGeometry(1,12,8),p=g.attributes.position;
        // A rounded rectangular cushion with softly bevelled edges.
        const f=v=>Math.sign(v)*Math.pow(Math.abs(v)<1e-6?0:Math.abs(v),.56);
        for(let i=0;i<p.count;i++)p.setXYZ(i,f(p.getX(i)),f(p.getY(i)),f(p.getZ(i)));
        g.computeVertexNormals();return g;
      }),c,X,Y,Z,angle,0,0,w/2,h/2,l/2);
      const dash=Math.min(front-.105,z+.55),rear=Math.max(back+.24,z-1.08),w=xb-.091;
      const bench=z-rear>.78&&!['bolt','gt','bug','storm'].includes(id);
      // Mount each seat on runners. The inspection frame already owns the carpet.
      const carpet=doorPlans[id]?carpetHeight(id):.586;
      const base=Math.max(.025,y-.094-carpet);
      if(doorPlans[id]){
        block(coal,.154,base+.075,.635,0,carpet+(base+.075)/2,z+.144);
        if(bench)block(coal,w*1.72,base,.36,0,carpet+base/2,rear+.19);
      }
      if(bench){
        pad(hide,w*1.87,.13,.43,0,y-.028,rear+.19);
        pad(hide,w*1.88,.373,.122,0,y+.147,rear,-.168);
      }
      for(const s of [-1,1]){
        const seat=s*x;
        if(doorPlans[id])for(const offset of [-.128,.128]){
          block(coal,.049,base,.354,seat+offset,carpet+base/2,z+.042);
          block(0x50545c,.055,.016,.393,seat+offset,carpet+.012,z+.042);
        }
        pad(hide,.423,.133,.443,seat,y-.049,z+.061,-.075);
        pad(coal,.421,.419,.103,seat,y+.169,z-.175,-.192);
        pad(hide,.372,.393,.111,seat,y+.178,z-.14,-.192);
        for(const t of [-1,1]){
          pad(sport?coal:hide,.09,.363,sport?.19:.142,seat+t*.171,y+.163,z-.097,-.19);
          pad(hide,.079,.114,.346,seat+t*.175,y+.005,z+.085,-.073);
          if(!classic)add(cyl(.009,.009,.105,8),metal,seat+t*.054,y+.371,z-.207);
        }
        if(!classic)pad(hide,.239,.142,.108,seat,y+.453,z-.213,-.12);
        for(let i=0;i<4;i++)block(trim,.264,.006,.008,seat,y+.08+.061*i,z-.061-.012*i,-.192);
        if(bench&&!classic)pad(hide,.219,.119,.104,s*w*.54,y+.371,rear-.025);
      }
      if(id==='storm'){
        // The GLB is an exterior shell. Close its cabin with opaque, fixed
        // floor and rear cargo trim instead of darkening the window glass.
        const rearDeck=back-.159,bulkhead=back+.49,deckHeight=belt-.10;
        block(coal,xb*1.82,.070,front-rearDeck+.11,0,carpet-.047,(front+rearDeck+.11)/2);
        block(coal,xb*1.73,deckHeight-carpet,.055,0,(carpet+deckHeight)/2,bulkhead);
        block(hide,xb*1.73,.062,bulkhead-rearDeck,0,deckHeight-.031,(bulkhead+rearDeck)/2);
        const firewall=front+.044,firewallTop=belt-.05;
        block(coal,xb*1.82,firewallTop-carpet,.063,0,(carpet+firewallTop)/2,firewall);
        for(const side of [-1,1]){
          block(hide,.047,.562,bulkhead-rearDeck,side*(xb-.109),carpet+.269,(bulkhead+rearDeck)/2);
        }
      }
      if(id==='bolt'){
        // Fixed cowl and firewall span the gap between the dash, jambs and carpet.
        const wall=.688,top=belt-.051;
        block(coal,1.35,top-carpet+.018,.104,0,(top+carpet-.018)/2,wall);
        block(0x21232a,1.31,.155,.405,0,top-.084,.548);
        pad(coal,1.316,.064,.444,0,top-.01,.559);
        block(coal,1.31,.058,.092,0,top-.026,.787);
        for(const s of [-1,1]){
          block(coal,.058,.342,.298,s*.636,carpet+.165,.534);
          pad(0x24242c,.09,.121,.373,s*.595,top-.082,.429);
          block(coal,.108,.45,.068,s*.663,carpet+.22,.716);
          block(trim,.29,.008,.021,s*.351,top+.023,.645);
        }
        block(coal,.19,.319,.344,0,carpet+.153,.45);
        block(0x262730,.304,.088,.192,-.365,top-.167,.289);
        block(metal,.077,.009,.009,-.365,top-.155,.19);
      }
      pad(coal,2*w,.174,.262,0,belt-.089,dash+.015);
      block(trim,w*1.91,.068,.026,0,belt-.097,dash-.115);
      for(const s of [-1,1]){
        block(coal,.112,.059,.023,s*w*.78,belt-.09,dash-.133);
        for(let i=-1;i<=1;i++)block(metal,.093,.004,.01,s*w*.78,belt-.09+i*.014,dash-.147);
      }
      const instrument=(X,Y,R)=>{
        for(const [color,f,d] of [[metal,1,0],[0x070810,.87,-.008]])
          add(cyl(R*f,R*f,.018,20),color,X,Y,dash-.142+d,Math.PI/2);
        block(0xf34527,.006,R*1.1,.005,X+.009,Y+.006,dash-.162,0,0,-.63);
      };
      const cluster=id==='spring'?0:x;
      pad(coal,.336,.105,.177,cluster,belt-.012,dash-.061);
      if(id==='spring')instrument(0,belt-.039,.076);
      else for(let j=-1;j<=1;j++)instrument(cluster+j*.089,belt-.05,j===0?.049:.036);
      block(coal,.155,.206,.091,0,belt-.213,dash-.11,-.18);
      for(let j=-1;j<=1;j++)add(cyl(.016,.016,.018,10),metal,j*.039,belt-.17,dash-.165,Math.PI/2);
      pad(coal,.18,.146,.645,0,y+.012,z+.144);
      block(trim,.133,.018,.261,0,y+.081,z+.201);
      add(cyl(.009,.019,.118,10),metal,0,y+.132,z+.176,-.165);
      pad(coal,.057,.05,.052,0,y+.191,z+.164);
      add(cyl(.036,.024,.149,10),coal,x,y+.276,z+.377,1.97);
      return vcMerge(parts);
    });
    const inside=P(cabin,vcMat('interior',{roughness:.72,metalness:.04}));
    inside.userData.keep=true;inside.userData.nodent=true;inside.castShadow=false;inside.name='interior';
    steering.geometry=cg('steering:'+id,()=>mergeG([[steering.geometry],
      [box(.185,.022,.021)],[box(.023,.1,.02),M4(0,-.05,0)],[cyl(.039,.039,.037,12),M4(0,0,0,Math.PI/2)]]));
  };
  const G=GLB[id];
  if(CAR[id].passenger){
    const s=passengerMesh(id.slice(3));for(const w of s.w)W(...w);
    hw=s.hw;hl=s.hl;top=s.top;
    // From inside the cabin the opposite body shell must still occlude the road.
    paint.side=THREE.DoubleSide;
    paint.map=s.tex.gpFailed?null:s.tex;
    const base=paint.onBeforeCompile,dark=id==='gp_suv';
    paint.onBeforeCompile=sh=>{
      base(sh);
      sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>', 'if(!gl_FrontFacing)gl_FragColor.rgb=vec3(.014,.019,.027);\n#include <tonemapping_fragment>');
      if(!paint.map)return;
      sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
        vec4 gpTex=texture2D(map,vUv);
        float gpHi=max(max(gpTex.r,gpTex.g),gpTex.b),gpLo=min(min(gpTex.r,gpTex.g),gpTex.b);
        float gpMask=${dark?'smoothstep(.055,.15,gpHi)*(1.-smoothstep(.42,.63,gpHi))':'smoothstep(.065,.21,gpHi-gpLo)'};
        diffuseColor.rgb=mix(mapTexelToLinear(gpTex).rgb,diffuseColor.rgb*(${dark?'0.85':'0.18'}+gpHi*gpHi*.94),gpMask);
      `)
    };
    paint.customProgramCacheKey=()=>!paint.map?'gpBare41':dark?'gpDark41':'gpColor41';
    for(let i=0;i<3;i++){
      const o=P(s.geo[i],[paint,s.lamps,MAT.glass][i]);o.userData.keep=true;
      o.userData.passengerSkin=i!==1;o.userData.shell=i===0;
      if(i===0)o.onBeforeRender=()=>{if(paint.map?.gpFailed){paint.map=null;paint.needsUpdate=true}}
    }
    const [w,belt,back,front]=passengerCabin[id],x=-w*.448,y=carpetHeight(id)+.163,z=front-(id==='gp_minivan'?.69:.64);
    const wheel=P(new THREE.TorusGeometry(.111,.017,7,22),MAT.black,x,y+.276,z+.377,-.41);
    cockpit(w,belt,back,front,x,y,z,wheel);wheel.userData.keep=true;
    const floor=P(box((w-.13)*2,.042,front-back),MAT.black,0,carpetHeight(id)-.032,(front+back)*.5);
    floor.userData.keep=true;floor.castShadow=false;
  }else
  if(G){const s=G.spec;for(const w of s.wheels)W(w[0],w[1],w[2],w[3],w[4]);
    for(const p of G.parts){if(p.mat.startsWith("Popup"))continue;const o=P(p.geo,glbMat(p.mat,paint));if(p.mat==='Cover'||p.mat==='Optic'){o.renderOrder=p.mat==='Cover'?3:2;o.castShadow=false;o.userData.keep=true}if(p.mat==='Swing'){o.userData.keep=true;o.name='shelbySwing'}if(p.mat==='PanelGap')o.castShadow=false;if(p.mat==='Paint')o.userData.shell=1}
    for(const g of G.glows)if(id!=='storm'||g.kind!=='tail')glow(GLOW[g.kind]||GLOW.head,g.pos.x,g.pos.y,g.pos.z,g.kind==='tail'?.236:id==='storm'?.154:.31);
    const [dx,dy,dz]=s.driver;driver=makeDriver(color);driver.g.position.set(dx,dy,dz);body.add(driver.g);
    const st=s.steer||[dx,dy+.3,dz+.32,-.5,.1],sw=new THREE.Mesh(new THREE.TorusGeometry(st[4],st[4]*.18,6,16),MAT.black);
    sw.position.set(st[0],st[1],st[2]);sw.rotation.x=st[3];body.add(sw);driver.wheel=sw;
    if(s.cabin)cockpit(...s.cabin,dx,dy,dz);
    hw=s.hw;hl=s.hl;top=s.top}
  else switch(id){
  case 'w210':
  case 'e55': {
    const amg=id==='e55';
    hw=.89;
    hl=2.14;
    top=1.396;
    const tyreWidth=amg?.245:.213;
    W(.746,1.27,.341,tyreWidth,1);
    W(.746,-1.23,.341,tyreWidth,0);
    B('w210',[
      [2.025,.225,.79,0.844,.68,0.906,0,0],
      [1.91,.212,.85,0.863,.71,0.926,0,0],
      [1.50,.225,.865,0.894,.72,0.947,0,0],
      [ .916,.225,.865,0.911,.73,0.964,0,0],
      [ .08,.225,.865,0.935,.73,0.967,0,0],
      [-.85,.225,.865,0.959,.73,0.987,0,0],
      [-1.415,.225,.858,0.978,.72,1.033,0,0],
      [-1.73,.225,.855,0.974,.72,1.028,0,0],
      [-1.92,.22,.844,0.955,.71,1.009,0,0],
      [-2.04,.225,.79,0.904,.70,0.949,0,0]
    ]);
    D({driver:[.29,.604,.019],ex:amg?[[-.59,.26,-2.072],[-.461,.26,-2.072]]:[[-.54,.274,-2.015]]});

    cockpit(.774,.934,-1.354,.89,.29,.604,.019);

    // Cross sections follow the window sills, pillars and crown of the roof.
    // Reuse the same corners on adjacent panels so the glass sits flush.
    const paintedPanels=[],glassPanels=[];
    const panel=(name,material,points,normal)=>{
      if(material===paint&&GC[id+':shell']) return;
      if(material===MAT.glass&&GC[id+':windows']) return;
      const geometry=cg(id+':'+name,()=>{
        const vertices=points.filter((p,i)=>points.indexOf(p)===i).map(p=>new THREE.Vector3(...p));
        const face=new THREE.Triangle(...vertices.slice(0,3));
        if(face.getNormal(new THREE.Vector3()).dot(new THREE.Vector3(...normal))<0) vertices.reverse();
        const tris=[];
        for(let i=1;i<vertices.length-1;i++) tris.push(vertices[0],vertices[i],vertices[i+1]);
        const geo=new THREE.BufferGeometry().setFromPoints(tris);
        geo.computeVertexNormals();
        return geo;
      });
      if(material===paint) paintedPanels.push([geometry]);
      else if(material===MAT.glass) glassPanels.push([geometry]);
      else P(geometry,material);
    };
    const up=[0,1,0];
    const front=[0,0,1];
    const section=(x,y,z)=>[[-x,y,z],[x,y,z]];
    const span=(name,mat,a,b,normal)=>panel(name,mat,[a[0],a[1],b[1],b[0]],normal);
    const edging=(a,b,radius=.012)=>{
      const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
      const center=start.clone().lerp(end,.5);
      const bar=P(cyl(radius,radius,start.distanceTo(end),6),MAT.black,center.x,center.y,center.z);
      bar.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());
    };
    // Longitudinal stations: z, centre height, half-width, crown, side-window height.
    // The windscreen, roof and rear glass share their edges with the pillars.
    const profile=[
      [.916,.967,.727,.004,0],
      [.783,1.055,.695,.009,.955],
      [.625,1.151,.659,.014,1.057],
      [.453,1.247,.622,.019,1.157],
      [.314,1.311,.592,.023,1.228],
      [.225,1.343,.589,.027,1.267],
      [.111,1.370,.594,.031,1.292],
      [-.02,1.387,.602,.034,1.308],
      [-.13,1.394,.605,.035,1.315],
      [-.192,top,.605,.035,1.317],
      [-.34,1.393,.603,.035,1.315],
      [-.492,1.382,.598,.034,1.306],
      [-.644,1.361,.589,.031,1.287],
      [-.766,1.332,.581,.027,1.254],
      [-.858,1.302,.578,.024,1.211],
      [-.903,1.285,.584,.022,1.188],
      [-1.052,1.219,.611,.017,1.104],
      [-1.219,1.132,.647,.012,1.011],
      [-1.357,1.060,.681,.006,0],
      [-1.415,1.035,.702,.002,0]
    ];
    const header=4,rearHeader=14;
    const crown=profile.map(([z,y,width,bow])=>Array.from({length:9},(_,j)=>{
      const t=j/4-1;
      return [width*t,y-bow*t*t,z];
    }));
    for(let i=1;i<crown.length;i++){
      const prev=crown[i-1],row=crown[i];
      const glass=i<=header||i>rearHeader;
      for(let j=0;j<8;j++){
        panel('canopy'+i+':'+j,glass?MAT.glass:paint,[prev[j],prev[j+1],row[j+1],row[j]],up);
      }
      if(glass){
        edging(prev[0],row[0],.009);
        edging(prev[8],row[8],.009);
      }
    }
    for(const i of [0,header,rearHeader,crown.length-1]){
      for(let j=0;j<8;j++) edging(crown[i][j],crown[i][j+1],.01);
    }

    // Bumpers wrap around both corners. Each row gives height, half-width and depth.
    function bumper(end,rows){
      const ring=([y,width,z])=>{
        const half=[[width,y,end*(amg?1.717:1.75)]];
        for(let i=0;i<=6;i++){
          const angle=i*Math.PI/12;
          half.push([width-.185+.185*Math.cos(angle),y,end*(z-.166+.145*Math.sin(angle))]);
        }
        half.push([.43,y,end*z]);
        return half.map(([x,y,z])=>[-x,y,z]).concat(half.reverse());
      };
      for(let j=1;j<rows.length;j++){
        const a=ring(rows[j-1]),b=ring(rows[j]);
        for(let k=0;k<a.length-1;k++){
          const side=Math.sign(a[k][0]+a[k+1][0]);
          panel('bumper'+end+':'+j+':'+k,rows[j][3],[a[k],a[k+1],b[k+1],b[k]],[side,0,end]);
        }
      }
    }
    for(const end of [-1,1]){
      if(amg){
        bumper(end,[[.203,.865,2.139],[.225,.882,2.165,MAT.black],[.242,.878,2.159,paint],
          [.267,.858,2.13,paint],[.398,.868,2.143,paint],[.471,.879,2.156,paint],
          [.509,.88,2.155,MAT.dark],[.565,.864,2.133,paint],[.612,.82,2.015,paint]]);
      }else bumper(end,[[.24,.804,2.082],[.266,.835,2.115,MAT.black],[.432,.856,2.135,paint],
        [.487,.871,2.146,MAT.black],[.536,.87,2.143,paint],[.551,.865,2.14,MAT.dark],
        [.578,.858,2.129,paint],[.612,.82,2.015,paint]]);
    }
    for(const side of [-1,1]){
      const index=side>0?1:0;
      const out=[side,0,0];
      const sidePanel=(key,mat,points)=>panel(key+side,mat,points,out);
      // Taper both ends of the window opening into the painted pillars.
      const rail=crown.map(row=>row[index*8]);
      const sill=profile.map(([z])=>[side*.788,.947-.029*z,z]);
      const glassTop=profile.map(([z,,,,y],i)=>{
        if(i===0||i>=18) return rail[i];
        if(i===1||i===17) return sill[i];
        return [side*(.788-.392*(y-sill[i][1])),y,z];
      });
      for(let i=1;i<profile.length;i++){
        const a=i-1;
        if(i<=18) sidePanel('pillar'+i,paint,[rail[a],rail[i],glassTop[i],glassTop[a]]);
        if(i>=2&&i<=17){
          const pillar=i===9||i===15;
          sidePanel('sideGlass'+i,pillar?MAT.black:MAT.glass,[glassTop[a],glassTop[i],sill[i],sill[a]]);
          edging(glassTop[a],glassTop[i],.01);
          edging(sill[a],sill[i],.011);
        }
        if(i===1||i>=18){
          const start=i===1||i===19?rail[a]:sill[a];
          sidePanel('base'+i,paint,[start,i===1?sill[i]:rail[i],sill[i],sill[a]]);
        }
        const foot=k=>[side*.816,sill[k][1]-.041,sill[k][2]];
        sidePanel('shoulder'+i,paint,[sill[a],sill[i],foot(i),foot(a)]);
      }
      // The seam follows the stamped side and curves around the rear arch.
      const surface=(z,y,offset=.003)=>{
        const belt=.937-.027*z,top=belt-.05;
        const x=sedanWidth(y,top);
        return [side*(x+offset),y,z];
      };
      const gap=(points,r=.006)=>{
        for(let i=1;i<points.length;i++)edging(points[i-1],points[i],r);
      };
      for(const z of [.762,-.16,-.913]){
        const rear=z<-.8,top=.887-.027*z;
        const points=[[side*.789,.946-.029*z,z],[side*.821,top+.047,z]];
        for(let i=0;i<=18;i++){
          const y=top-(top-.379)*i/18;
          const cut=rear?Math.max(z-.042*Math.sin(Math.PI*i/18),-1.23+Math.sqrt(Math.max(0,.485**2-(y-.341)**2))):z+.011*Math.sin(i/18*Math.PI);
          points.push(surface(cut,y,.005));
        }
        const foot=points[points.length-1][2],sign=rear?1:-1;
        if(z!==-.16)points.push(surface(foot+.015*sign,.355),surface(foot+.045*sign,.348));
        else points.push(surface(foot,.348));
        gap(points);
      }
      gap(Array.from({length:15},(_,j)=>surface(-.703+1.423*j/14,.348)));
      for(const z of [-.027,-.636]){
        const y=.786-.029*z,xx=Math.abs(surface(z,y)[0]);
        P(cg('handleDish',()=>new THREE.SphereGeometry(1,14,8).scale(.016,.031,.093)),MAT.black,side*(xx-.005),y,z);
        P(cg('handlePull',()=>new THREE.SphereGeometry(1,14,8).scale(.019,.016,.083)),paint,side*(xx+.012),y+.008,z);
        P(box(.009,.007,.123),MAT.chrome,side*(xx+.03),y+.011,z);
        P(cyl(.009,.009,.012,10),MAT.steel,side*(xx+.015),y,z-.082,0,0,Math.PI/2);
      }
      // Tapered rub strip and the folded return underneath the doors.
      const moulding=(name,rows)=>{
        for(let j=1;j<rows.length;j++){
          const [a,y,m]=rows[j-1],[b,h]=rows[j];
          sidePanel(name+j,m,[[a*side,y,-.816],[a*side,y,.858],[b*side,h,.858],[b*side,h,-.816]]);
        }
      };
      moulding('rub',[[.844,.541,MAT.dark],[.874,.534,MAT.chrome],[.878,.524,amg?paint:MAT.dark],
        [.878,.488,MAT.black],[.849,.479]]);
      moulding('sill',[[.835,.327,paint],[amg?.883:.861,.293,amg?paint:MAT.dark],
        [amg?.878:.856,amg?.242:.263,MAT.black],[.816,amg?.223:.253]]);
      P(box(.022,.035,.063),MAT.white,side*.868,.785,.86);
      P(box(.144,.043,.09),MAT.black,side*.831,.964,.674);
      P(cg('w210Mirror',()=>new THREE.SphereGeometry(1,16,10).scale(.123,.057,.078)),paint,side*.927,1.003,.662);
      P(box(.146,.057,.012),MAT.glass,side*.931,1.003,.612,0,-side*.12);
      for(const z of [1.27,-1.23]){
        const lip=amg?.918:.898;
        const arc=(step,radius,x)=>{
          const angle=step*Math.PI/24;
          return [side*x,.341+radius*Math.sin(angle),z+radius*Math.cos(angle)];
        };
        const bands=[[.367,.854],[.395,lip],[.409,lip-.002],[.449,.875],[.468,.86]];
        for(let j=0;j<24;j++){
          for(let k=1;k<bands.length;k++){
            const inner=bands[k-1],outer=bands[k];
            sidePanel('arch'+z+':'+j+':'+k,k===1?MAT.black:paint,
              [arc(j,...inner),arc(j+1,...inner),arc(j+1,...outer),arc(j,...outer)]);
          }
        }
      }
      // The larger outer lens follows the sweep of the wing.
      for(const [x,y,z,r] of [[.492,.749,2.043,.070],[.724,.788,2.011,.104]]){
        const yaw=side*.208;
        const socket=cg('w210Socket'+r,()=>new THREE.CylinderGeometry(r+.01,r+.019,.066,28)
          .rotateX(Math.PI/2).scale(1,1.165,1));
        P(socket,MAT.black,side*x,y,z-.017,-.15,yaw);
        const bezel=cg('w210Bezel'+r,()=>new THREE.TorusGeometry(r-.002,.006,6,28).scale(1,1.16,1));
        P(bezel,MAT.steel,side*x,y,z+.016,-.15,yaw);
        const lens=cg('w210Lens'+r,()=>new THREE.SphereGeometry(r,24,14).scale(1,1.16,.41));
        P(lens,MAT.w210Head||(MAT.w210Head=std(0xdde1e7,{roughness:.21,metalness:.29,flatShading:false})),side*x,y,z+.017,-.15,yaw);
      }
      glow(GLOW.head,side*.724,.788,2.099,.28);
      if(amg){
        P(box(.292,.128,.045),MAT.black,side*.619,.315,2.123,0,side*.165);
        P(cyl(.053,.056,.03,24),MAT.chrome,side*.64,.316,2.149,Math.PI/2);
        P(cyl(.042,.042,.032,24),MAT.white,side*.64,.316,2.152,Math.PI/2);
      }else{
        P(box(.175,.056,.034),MAT.black,side*.653,.321,2.118,0,side*.13);
        P(box(.139,.041,.018),MAT.steel,side*.653,.321,2.133,0,side*.13);
      }
      P(box(.358,.176,.045),MAT.tail,side*.592,.796,-2.036,0,-side*.106);
      for(const y of [.749,.822]) P(box(.357,.012,.014),MAT.dark,side*.592,y,-2.061,0,-side*.106);
      P(box(.202,.035,.014),MAT.white,side*.522,.795,-2.073,0,-side*.106);
      glow(GLOW.tail,side*.587,.807,-2.116,.31);
    }
    if(amg){
      // A shallow V runs through the surround, inset and three separate blades.
      const satin=MAT.e55Rail||(MAT.e55Rail=std(0xc9d2dd,{metalness:.48,roughness:.27,envMapIntensity:.88}));
      const edge=MAT.e55Edge||(MAT.e55Edge=std(0x87919e,{metalness:.56,roughness:.34}));
      const nose=(x,y,d=0)=>[x,y,2.11+(.917-y)*.166-Math.abs(x)*.162+d];
      const outside=[[0,.609],[.295,.609],[.321,.624],[.392,.887],[.38,.909],[.358,.917],[0,.917]];
      const inside=[[0,.631],[.282,.631],[.302,.642],[.364,.868],[.358,.879],[.345,.882],[0,.882]];
      for(const side of [-1,1]){
        const point=([x,y],d)=>nose(side*x,y,d);
        const outer=outside.map(q=>point(q,0)),inner=inside.map(q=>point(q,.002));
        const rear=outer.map(([x,y])=>[x,y,2.013]),well=inside.map(q=>point(q,-.014));
        for(let i=0;i<6;i++){
          const k='vgrille'+side+':'+i;
          span(k+'rim',satin,[outer[i],outer[i+1]],[inner[i],inner[i+1]],front);
          const normal=i===0?[0,-1,0]:i>=4?up:[side,0,0];
          span(k+'case',edge,[outer[i],outer[i+1]],[rear[i],rear[i+1]],normal);
          span(k+'bevel',edge,[inner[i],inner[i+1]],[well[i],well[i+1]],normal.map(x=>-x));
        }
        panel('vmesh'+side,MAT.black,well,front);
        for(const y of [.688,.75,.812]){
          const row=(dy,d)=>[nose(0,y+dy,d),nose(side*(.302+(y+dy-.642)*.274),y+dy,d)];
          span('vbar'+side+y,satin,row(-.006,.002),row(.006,.002),front);
          span('vbarTop'+side+y,edge,row(.006,.002),row(.01,-.013),up);
        }
        span('vpost'+side,satin,[nose(0,.625,.007),nose(side*.008,.625,.007)],
          [nose(0,.891,.007),nose(side*.008,.891,.007)],front);
        panel('vhood'+side,paint,[outer[6],outer[5],[side*.395,.917,2.046],[side*.422,.937,1.87],[0,.937,1.87]],up);
      }
    }else{
      // Slightly raked chrome grille, narrower along its bottom edge.
      const grille=(y,w,offset)=>section(w,y+.165,2.091-(y-.457)*.181+offset);
      // Clipped corners and a broad top rail under the bonnet.
      const grilleFace=(name,mat,rows,offset)=>{
        const sections=rows.map(([y,w])=>grille(y,w,offset));
        const outline=sections.map(row=>row[0]).concat(sections.reverse().map(row=>row[1]));
        panel(name,mat,outline,front);
      };
      grilleFace('surround',MAT.chrome,[[.45,.306],[.469,.331],[.708,.389],[.741,.379],[.75,.355]],0);
      grilleFace('slats',MAT.black,[[.474,.299],[.489,.316],[.697,.365],[.715,.35]],.006);
      for(const y of [.53,.59,.65]){
        const width=.316+(y-.489)*.236;
        span('bar'+y,MAT.steel,grille(y,width,.01),grille(y+.011,width+.003,.01),front);
      }
      span('divider',MAT.chrome,grille(.469,.006,.014),grille(.724,.006,.014),front);
      span('bonnetEdge',paint,grille(.752,.395,0),section(.422,.937,1.87),up);
    }
    span('bonnet',paint,section(.422,.937,1.87),section(.526,.955,1.42),up);
    span('bonnetRear',paint,section(.526,.955,1.42),section(.625,.969,.916),up);
    for(const side of [-1,1]){
      panel('crease'+side,paint,[[side*.395,.917,2.046],[side*.422,.937,1.87],
        [side*.514,.914,1.91],[side*.46,.912,2.01]],up);
      panel('ridge'+side,paint,[[side*.422,.937,1.87],[side*.526,.955,1.42],
        [side*.591,.937,1.42],[side*.514,.914,1.91]],up);
      panel('ridgeRear'+side,paint,[[side*.526,.955,1.42],[side*.625,.969,.916],
        [side*.703,.96,.916],[side*.591,.937,1.42]],up);
    }
    P(cyl(.012,.024,.036,10),MAT.chrome,0,.946,1.94);
    P(cg('w210Badge',()=>new THREE.TorusGeometry(.045,.005,5,20)),MAT.chrome,0,1.001,1.94);
    for(let i=0;i<3;i++){
      const angle=i*2*Math.PI/3;
      P(box(.007,.045,.009),MAT.chrome,-.022*Math.sin(angle),1.001+.022*Math.cos(angle),1.94,0,0,angle);
    }
    if(amg){
      P(box(.842,.133,.035),MAT.black,0,.307,2.147);
      for(const y of [.27,.307,.344]) P(box(.826,.009,.012),MAT.dark,0,y,2.168);
      P(box(1.32,.046,.103),paint,0,.997,-1.961,.11);
      P(box(1.31,.05,.029),MAT.black,0,.245,-2.15);
    }else{
      P(box(1.026,.082,.026),MAT.black,0,.303,2.133);
      P(box(.991,.009,.014),MAT.dark,0,.3,2.149);
    }
    P(box(.516,.152,.025),MAT.black,0,amg?.46:.42,amg?2.16:2.147);
    P(box(.762,.021,.028),MAT.chrome,0,.889,-2.054);
    const plate=cg(id+':plate',()=>new THREE.MeshStandardMaterial({map:canvasTexLazy(amg?'E55 AMG':'W210E'),roughness:.4}));
    P(box(.477,.135,.024),plate,0,amg?.46:.42,amg?2.171:2.155);
    P(box(.457,.137,.024),plate,0,.772,-2.055,0,Math.PI);
    const smoothPanels=(key,parts)=>cg(id+key,()=>{
      const geo=mergeG(parts);
      geo.setAttribute('normal',new THREE.BufferAttribute(crease(geo.attributes.position.array,Math.cos(.84)),3));
      return geo;
    });
    P(smoothPanels(':shell',paintedPanels),paint).userData.shell=1;
    P(smoothPanels(':windows',glassPanels),MAT.glass);
    break;
  }
  case 'bolt':
    B('bolt',[[1.34,.30,.64,.44,.5,.46,0,0],[1.26,.26,.76,.53,.62,.55,0,0],[.85,.26,.80,.63,.68,.65,0,0],[.42,.26,.80,.69,.66,.71,1,1],
      [-.12,.26,.80,.72,.58,1.04,1,0],[-.3,.26,.80,.72,.58,1.05,0,0],[-.38,.26,.80,.72,.58,1.05,1,0],[-.62,.26,.80,.73,.6,1.0,1,1],
      [-1.02,.26,.80,.75,.66,.79,0,0],[-1.25,.27,.78,.75,.68,.77,0,0],[-1.34,.32,.7,.67,.6,.69,0,0]]);
    lamp(.5,.5,1.27,.3,.08,MAT.head,-.45);lamp(.47,.63,-1.335,.36,.07,MAT.tail);P(box(.5,.04,.04),MAT.tail,0,.63,-1.34);
    P(box(.62,.1,.05),MAT.black,0,.36,1.33);P(box(1.3,.06,.1),MAT.black,0,.29,1.3);
    wing(.76,-.98,1.3,.3,.15);
    W(.7,.8,.36,.3,1);W(.72,-.82,.37,.34,0);
    D({wiper:[.71,.4,.9],fuel:[.81,.62,-.85],plate:[[1.335,.4],[-1.345,.45,1]],mirror:[.87,.75,.33],cabin:[1.36,.4,1.45,.48,-.3],driver:[.22,.48,-.22],doors:[.802,[.38,-.5],.36,.68,-.3],flare:.79,ex:[[.32,.33,-1.34],[-.32,.33,-1.34]],skirt:[.8,.3,1.1]});hw=.84;hl=1.34;top=1.06;break;
  case 'bug':{
    B('bug',[[1.14,.38,.46,.5,.42,.52,0,0],[.98,.36,.58,.62,.52,.64,0,0],[-.8,.36,.6,.68,.54,.7,0,0],[-1.02,.38,.52,.6,.46,.62,0,0]]);
    const T=(a,b,r,m)=>{const A=new THREE.Vector3(...a),Bv=new THREE.Vector3(...b),d=Bv.clone().sub(A),o=new THREE.Mesh(cyl(r||.045,r||.045,1,8),m||MAT.chrome);
      o.scale.y=d.length();o.position.copy(A).add(Bv).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.castShadow=true;body.add(o)};
    // seat and steering
    P(box(.52,.12,.5),MAT.black,0,.74,-.22);const bk=P(box(.52,.6,.12),MAT.black,0,1.02,-.48);bk.rotation.x=-.18;P(box(.3,.16,.1),MAT.black,0,1.4,-.53);
    const sw=P(new THREE.TorusGeometry(.15,.03,6,16),MAT.black,0,.98,.2);sw.rotation.x=-.55;T([0,.98,.2],[0,.7,.6],.03,MAT.dark);
    P(box(.5,.1,.06),MAT.dark,0,.72,.62);
    // roll cage
    const H=1.45,F=1.32;
    for(const sx of [-1,1]){T([.52*sx,.66,-.58],[.46*sx,H,-.58]);T([.46*sx,H,-.58],[.42*sx,F,.08]);T([.42*sx,F,.08],[.55*sx,.66,.55]);
      T([.46*sx,H,-.58],[.36*sx,.66,-1.0]);T([.55*sx,.66,.55],[.6*sx,.66,-.58],.04)}
    T([-.46,H,-.58],[.46,H,-.58]);T([-.42,F,.08],[.42,F,.08]);T([-.48,1.1,-.58],[.48,1.1,-.58],.035);
    for(const sx of [-1,1]){const l=P(cyl(.1,.1,.12,12),MAT.chrome,.24*sx,F+.1,.1,Math.PI/2);P(cyl(.08,.08,.02,12),MAT.head,.24*sx,F+.1,.165,Math.PI/2);
      glow(GLOW.head,.24*sx,F+.1,.25,.45);P(box(.04,.1,.04),MAT.dark,.24*sx,F+.04,.08)}
    // engine at the back
    P(box(.6,.34,.42),MAT.dark,0,.86,-.85);P(cyl(.14,.14,.1,12),MAT.chrome,0,1.08,-.85);for(let k=0;k<4;k++)P(box(.62,.03,.04),MAT.chrome,0,.78+k*.07,-.63);
    for(const sx of [-1,1])T([.18*sx,.78,-1.05],[.22*sx,.9,-1.25],.05);
    // front bumper and suspension arms
    T([-.6,.46,1.2],[.6,.46,1.2],.05);for(const sx of [-1,1])T([.5*sx,.46,1.2],[.4*sx,.62,.98],.04);
    for(const [x,z,y] of [[.76,.78,.34],[.8,-.66,.44]])for(const sx of [-1,1]){T([.45*sx,.5,z+.12],[x*.92*sx,y,z],.035,MAT.dark);T([.45*sx,.5,z-.12],[x*.92*sx,y,z],.035,MAT.dark)}
    lamp(.3,.52,1.12,.16,.08,MAT.head);lamp(.36,.6,-1.04,.14,.08,MAT.tail);
    W(.76,.78,.34,.3,1);W(.8,-.66,.44,.42,0);D({plate:[[-1.05,.5,1]],ant:[-.46,H,-.62],driver:[0,.72,-.2]});driver.wheel=sw;hw=.98;hl=1.2;top=1.5;break}
  case 'cube':
    B('cube',[[1.34,.3,.74,.55,.6,.57,0,0],[1.24,.28,.81,.66,.7,.68,0,0],[.85,.28,.82,.74,.72,.76,0,0],[.55,.28,.82,.78,.68,.8,1,1],
      [.02,.28,.82,.8,.65,1.34,1,0],[-.26,.28,.82,.8,.65,1.36,0,0],[-.34,.28,.82,.8,.65,1.36,1,0],[-1.02,.28,.82,.82,.66,1.34,0,1],
      [-1.24,.28,.82,.8,.66,1.22,0,0],[-1.34,.3,.78,.76,.62,1.12,0,0]]);
    lamp(.55,.62,1.3,.3,.13,MAT.head,-.3);lamp(.66,.85,-1.33,.14,.3,MAT.tail);
    P(box(1.66,.2,.12),MAT.black,0,.38,1.33);P(box(1.66,.2,.12),MAT.black,0,.38,-1.33);
    for(const sx of [-1,1]){P(box(.045,.04,1.0),MAT.steel,.5*sx,1.385,-.5);for(const z of [-.05,-.95])P(box(.06,.12,.08),MAT.black,.5*sx,1.32,z)}P(box(1.16,.035,.2),paint,0,surfY(-1.18)+.015,-1.18,surfA(-1.18)*-1);
    W(.74,.82,.38,.32,1);W(.74,-.82,.38,.32,0);
    D({wiper:[.8,.53,1.0],fuel:[.83,.7,-.75],plate:[[1.4,.4],[-1.4,.62,1]],grille:[1.33,.56,.5],mirror:[.89,.86,.44],cabin:[1.4,.5,2.0,.53,-.3],driver:[.25,.6,-.15],doors:[.822,[.52,-.3,-1.0],.36,.78,.2],flare:.8,ex:[[.5,.3,-1.36]],ant:[-.5,1.38,-.95],skirt:[.82,.3,1.1]});hw=.88;hl=1.36;top=1.38;break;
  case 'magnet':
    B('cube',[[1.34,.3,.74,.55,.6,.57,0,0],[1.24,.28,.81,.66,.7,.68,0,0],[.85,.28,.82,.74,.72,.76,0,0],[.55,.28,.82,.78,.68,.8,1,1],
      [.02,.28,.82,.8,.65,1.34,1,0],[-.26,.28,.82,.8,.65,1.36,0,0],[-.34,.28,.82,.8,.65,1.36,1,0],[-1.02,.28,.82,.82,.66,1.34,0,1],
      [-1.24,.28,.82,.8,.66,1.22,0,0],[-1.34,.3,.78,.76,.62,1.12,0,0]]);
    lamp(.5,.64,1.3,.36,.09,MAT.head,-.3);lamp(.66,.85,-1.33,.14,.3,MAT.tail);
    P(box(1.7,.22,.16),MAT.steel,0,.4,1.36);P(box(1.66,.2,.12),MAT.black,0,.38,-1.33);for(const sx of [-1,1])P(cyl(.09,.09,.06,14),MAT.amber,.62*sx,.42,1.44,Math.PI/2);
    {const mg=new THREE.Group();mg.position.set(0,1.88,-.45);mg.scale.setScalar(.85);body.add(mg);
     const u=new THREE.Mesh(new THREE.TorusGeometry(.42,.14,10,24,Math.PI),std(0xff2a3a,{roughness:.35}));u.rotation.z=Math.PI;u.castShadow=true;mg.add(u);
     for(const sx of [-1,1]){const tip=new THREE.Mesh(cyl(.15,.15,.3,14),MAT.chrome);tip.position.set(sx*.42,.15,0);mg.add(tip)}
     const base=new THREE.Mesh(cyl(.22,.26,.16,14),std(0xc87a30,{metalness:.7,roughness:.3}));base.position.set(0,-.6,0);mg.add(base)}
    {const bolt=cg('ltn',()=>canvasTex(128,64,(x)=>{x.fillStyle='#ffd23f';x.beginPath();x.moveTo(10,30);x.lineTo(60,18);x.lineTo(56,28);x.lineTo(118,14);x.lineTo(70,44);x.lineTo(74,34);x.lineTo(12,46);x.fill()}));
     for(const sx of [-1,1]){const d=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.8),new THREE.MeshBasicMaterial({map:bolt,transparent:true,depthWrite:false}));d.position.set(sx*.83,.58,-.2);d.rotation.y=sx*Math.PI/2;if(sx<0)d.scale.x=-1;body.add(d)}}
    W(.74,.82,.4,.34,1);W(.74,-.82,.4,.34,0);
    D({wiper:[.8,.53,1.0],fuel:[.83,.7,-.75],plate:[[1.4,.42],[-1.4,.62,1]],grille:[1.33,.56,.5],mirror:[.89,.86,.44],cabin:[1.4,.5,2.0,.53,-.3],driver:[.25,.6,-.15],doors:[.822,[.52,-.3,-1.0],.36,.78,.2],flare:.8,ex:[[.5,.3,-1.36]],skirt:[.82,.3,1.1]});hw=.88;hl=1.4;top=1.9;break;
  case 'spring':
    B('spr',[[1.02,.66,.56,.86,.46,.88,0,0],[.92,.62,.68,.96,.56,.98,0,0],[.5,.62,.72,1.02,.58,1.06,1,1],[.12,.62,.72,1.04,.52,1.42,1,0],[-.5,.62,.72,1.04,.52,1.42,1,1],
      [-.82,.62,.7,1.02,.58,1.1,0,0],[-1.02,.66,.58,.92,.48,.94,0,0]]);
    lamp(.36,.84,.97,.16,.11,MAT.head,-.3);lamp(.42,.88,-1.0,.14,.1,MAT.tail);
    P(box(1.3,.14,.12),MAT.black,0,.66,1.0);P(box(1.3,.14,.12),MAT.black,0,.66,-1.0);
    {const hx=cg('helix',()=>{const C=new THREE.Curve();C.getPoint=function(t,tg){tg=tg||new THREE.Vector3();const a=t*5*Math.PI*2;return tg.set(Math.cos(a)*.13,t*.42-.21,Math.sin(a)*.13)};return new THREE.TubeGeometry(C,80,.03,6,false)});
     for(const sx of [-1,1])for(const z of [.66,-.62]){const sp=new THREE.Mesh(hx,MAT.chrome);sp.position.set(.5*sx,.5,z);sp.castShadow=true;body.add(sp)}
     const big=new THREE.Mesh(hx,MAT.chrome);big.scale.set(1.4,1.1,1.4);big.position.set(0,1.66,-.2);body.add(big);
     const ball=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),std(0xffd23f,{roughness:.3}));ball.position.set(0,1.98,-.2);body.add(ball)}
    W(.74,.66,.36,.3,1);W(.74,-.62,.36,.3,0);
    D({wiper:[1.03,.48,.8],plate:[[-1.03,.8,1]],mirror:[.75,1.02,.42],cabin:[1.3,.36,1.2,.84,-.15],driver:[.22,.86,-.2],doors:[.725,[.42,-.45],.66,1.0,-.2]});hw=.8;hl=1.06;top=2.1;break;
  case 'storm': {
    // Match the loaded S550's stance even while the binary model is streaming.
    B('storm',[[2.17,.155,.787,.651,.66,.732,0,0],[1.936,.15,.87,.74,.744,.836,0,0],
      [1.32,.154,.903,.782,.752,.918,0,0],[.627,.155,.855,.863,.744,.895,1,1],
      [-.085,.152,.839,.853,.609,1.291,1,0],[-.387,.152,.846,.863,.61,1.32,1,0],
      [-.76,.154,.868,.911,.627,1.264,1,1],[-1.222,.16,.91,.935,.706,1.125,0,1],
      [-1.779,.16,.889,.879,.783,.964,0,0],[-2.15,.184,.793,.879,.748,.945,0,0]]);
    P(box(.872,.491,.084),MAT.black,0,.423,2.184);
    P(box(.932,.105,.112),MAT.dark,0,.408,2.183);
    P(box(1.691,.058,.259),MAT.black,0,.143,2.134);
    P(box(1.524,.219,.066),MAT.black,0,.767,-2.14);
    for(let i=0;i<6;i++){
      const z=1.043+.11*i;
      P(box(.523-.024*i,.034,.083),MAT.black,0,surfY(z)+.017,z,-surfA(z)-.17);
    }
    for(const sx of [-1,1]){
      stripe(.096*sx,2.168,-2.15,.164,MAT.black);
      P(box(.319,.13,.057),MAT.black,.61*sx,.632,2.168,0,0,.195*sx);
      P(box(.24,.239,.062),MAT.black,.633*sx,.307,2.166,0,0,.074*sx);
      P(box(.183,.031,.064),MAT.amber,.633*sx,.375,2.175,0,0,.155*sx);
      P(cyl(.043,.043,.039,14),MAT.head,.666*sx,.64,2.191,Math.PI/2);
      for(let j=0;j<3;j++){
        P(box(.023,.081,.013),MAT.white,(.502+j*.04)*sx,.618+.008*j,2.202,0,0,sx*.58);
        P(box(.063,.151,.044),MAT.tail,(.385+j*.13)*sx,.774,-2.173,0,0,-sx*.125);
      }
    }
    wing(.932,-1.993,1.486,.207,.158,MAT.black);
    W(.764,1.329,.342,.296,1);W(.764,-1.238,.342,.303,0);
    D({mirror:[.901,.954,.326],cabin:[1.442,.35,1.81,.511,-.252],driver:[.305,.514,-.269],ex:[[.51,.24,-2.108],[.645,.24,-2.108],[-.51,.24,-2.108],[-.645,.24,-2.108]],skirt:[.842,.172,1.74]});
    hw=.93;hl=2.288;top=1.321;break;
  }
  case 'dozer':
    B('dozer',[[1.70,.45,.84,.84,.78,.86,0,0],[1.62,.42,.92,.98,.86,1.0,0,0],[1.0,.42,.92,1.04,.86,1.06,1,1],[.62,.42,.92,1.06,.78,1.6,1,0],
      [.15,.42,.92,1.06,.78,1.62,0,0],[.07,.42,.92,1.06,.78,1.62,1,0],[-.35,.42,.92,1.06,.78,1.62,0,1],[-.42,.42,.92,1.06,.86,1.08,0,0],
      [-1.62,.42,.92,1.08,.86,1.1,0,0],[-1.70,.45,.88,1.02,.82,1.04,0,0]]);
    P(box(1.6,.06,1.12),MAT.black,0,1.11,-1.02);for(const sx of [-1,1])P(box(.1,.22,1.2),paint,.83*sx,1.2,-1.02);P(box(1.66,.22,.1),paint,0,1.2,-1.62);
    lamp(.6,.86,1.65,.28,.16,MAT.head);lamp(.8,.92,-1.705,.12,.3,MAT.tail);
    P(box(1.5,.08,.08),MAT.steel,0,1.02,1.78);P(box(1.76,.14,.16),MAT.steel,0,.55,1.74);for(const sx of [-1,1])P(box(.08,.5,.08),MAT.steel,.55*sx,.78,1.76);for(const sx of [-1,1])P(cyl(.1,.1,.06,14),MAT.head,.35*sx,1.02,1.83,Math.PI/2);
    P(box(1.2,.1,.14),MAT.black,0,1.68,.45);for(const sx of [-1,1])P(box(.05,.1,.05),MAT.black,.5*sx,1.6,.45);for(const x of [-.45,-.15,.15,.45])P(box(.2,.08,.04),MAT.head,x,1.68,.525);
    P(box(1.76,.18,.1),MAT.black,0,.5,-1.72);
    W(.86,1.02,.48,.4,1);W(.86,-1.02,.48,.4,0);
    D({wiper:[1.07,.98,1.1],plate:[[-1.72,.72,1]],grille:[1.66,.8,.8],mirror:[.99,1.12,.9],cabin:[1.58,.6,1.25,.74,.25],driver:[.27,.86,.3],doors:[.922,[.97,.12,-.38],.5,1.04,-.1],flare:.92,stack:[[.75,1.55,-.5,1.3]],skirt:[.92,.44,1.4]});hw=1.02;hl=1.76;top=1.66;break;
  case 'monster':
    P(box(1.2,.28,2.6),MAT.black,0,.85,0);
    B('mon',[[1.46,1.0,.8,1.28,.72,1.3,0,0],[1.38,.96,.86,1.4,.8,1.42,0,0],[.75,.96,.86,1.46,.8,1.48,1,1],[.38,.96,.86,1.48,.72,1.96,1,0],
      [-.42,.96,.86,1.48,.72,1.98,0,1],[-.47,.96,.86,1.48,.74,1.6,0,0],[-.53,.96,.86,1.48,.78,1.5,0,0],[-.58,.96,.86,1.48,.8,1.2,0,0],
      [-1.34,.96,.86,1.5,.8,1.2,0,0],[-1.39,.96,.86,1.5,.8,1.48,0,0],[-1.46,1.0,.82,1.44,.75,1.46,0,0]]);
    P(box(1.52,.02,.74),MAT.black,0,1.215,-.96);for(let k=-2;k<=2;k++)P(box(.04,.025,.74),MAT.dark,k*.3,1.23,-.96);
    for(const sx of [-1,1])for(const sz of [-1,1])P(cyl(.07,.07,.75,6),MAT.chrome,.66*sx,.98,1.05*sz,0,0,.55*sx);
    P(box(1.2,.1,.14),MAT.black,0,2.04,.1);for(const sx of [-1,1])P(box(.05,.1,.05),MAT.black,.5*sx,1.96,.1);for(const x of [-.45,-.15,.15,.45])P(box(.2,.08,.04),MAT.head,x,2.04,.175);
    lamp(.55,1.26,1.43,.26,.14,MAT.head);lamp(.72,1.3,-1.465,.12,.24,MAT.tail);
    W(1.05,1.05,.72,.6,1);W(1.05,-1.05,.72,.6,0);
    D({wiper:[1.49,.73,1.0],plate:[[-1.47,1.12,1]],grille:[1.44,1.2,.7],mirror:[.93,1.53,.46],cabin:[1.48,.5,1.2,1.22,.0],driver:[.25,1.28,.05],doors:[.862,[.4,-.4],1.02,1.46,-.25],stack:[[.5,1.8,-1.25,1.0],[-.5,1.8,-1.25,1.0]]});hw=1.36;hl=1.62;top=2.02;break;
  default:{const f=CAR[id].fb;P(box(f.hw*1.84,f.h,f.hl*1.94),paint,0,f.y+f.h/2,0);P(box(f.hw*1.5,f.top-f.y-f.h-.04,f.hl*.9),MAT.glass,0,(f.top+f.y+f.h)/2-.02,-.1);
    for(const w of f.w)W(...w);hw=f.hw;hl=f.hl;top=f.top;break}
  }
  flushB();
  if(id==='e55'){
    const drop=.036;
    for(const part of body.children) part.position.y-=drop;
    top-=drop;
  }
  const blob=new THREE.Mesh(cg('blob',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),HI()?carContact(id,hw,hl,wheels):blobMat);blob.scale.set(hw*2.9,1,hl*2.6);blob.position.y=.03;blob.renderOrder=-1;root.add(blob);
  if(driver&&driver.wheel)driver.wheel.userData.keep=true;
  // fewer draw calls: look-alike materials (e.g. the many near-blacks) become one shared material, so mergeStatic can join them
  for(const o of body.children){const m=o.material;if(!o.isMesh||!m||Array.isArray(m)||m===paint||(id==='storm'&&(m===GLBM.Band||m===GLBM.Carbon))||m.map||m.transparent||m.isShaderMaterial||!m.color||o.userData.keep)continue;
    const q=v=>Math.round(v*15),c=m.color,nb=c.r<.03&&c.g<.03&&c.b<.03&&!(m.emissive&&m.emissive.getHex()),k=nb?'nearblack|'+m.type+'|'+m.side:[m.type,q(c.r),q(c.g),q(c.b),Math.round((m.roughness||0)*4),Math.round((m.metalness||0)*4),m.emissive?m.emissive.getHex()>>4:0,m.flatShading?1:0,m.side,m.clearcoat?1:0].join('|');
    o.material=CANON[k]||(CANON[k]=m)}
  mergeStatic(body);
  const plan=(G&&G.spec.cabin||isW210(id)||passengerCabin[id])&&lidPlans[id]?panelPlan(id):null;
  const skin=plan?body.children.filter(o=>o.isMesh&&(o.userData.passengerSkin||(!CAR[id].passenger&&!o.userData.keep&&!o.material.vertexColors))).map(o=>{
    o.updateMatrix();return {o,geo:o.geometry,matrix:o.matrix.clone(),glass:o.material===MAT.glass};
  }):[];
  let outline=null;
  {const parts=[];for(const o of body.children)if(o.isMesh&&o.name!=='shelbySwing'&&o.castShadow&&!Array.isArray(o.material)&&o.geometry.attributes.normal){o.updateMatrix();let g=o.geometry;
     // heavy non-paint parts (merged trim, interior) cast their shadow as a bounding box: the shadow pass stays cheap, the silhouette barely changes
     if(g.attributes.position.count>700&&o.material!==paint){if(!g.boundingBox)g.computeBoundingBox();const bb=g.boundingBox,sz=new THREE.Vector3(),c=new THREE.Vector3();bb.getSize(sz);bb.getCenter(c);g=new THREE.BoxGeometry(Math.max(sz.x,.01),Math.max(sz.y,.01),Math.max(sz.z,.01)).translate(c.x,c.y,c.z)}
     parts.push([g,o.matrix]);o.castShadow=false}
   if(parts.length&&typeof wheels!=='undefined')for(const w of wheels){const t=w.s.children[0];if(t&&t.geometry){if(!t.geometry.boundingBox)t.geometry.computeBoundingBox();const bb=t.geometry.boundingBox,r=Math.max(bb.max.y,bb.max.z),hw=bb.max.x-bb.min.x;parts.push([cg('shTyre'+r.toFixed(2)+hw.toFixed(2),()=>new THREE.CylinderGeometry(r,r,hw,12).rotateZ(Math.PI/2).translate((bb.max.x+bb.min.x)/2,0,0)),new THREE.Matrix4().makeTranslation(w.p.position.x-body.position.x,w.p.position.y-body.position.y,w.p.position.z-body.position.z)])}} // tyres join the one shadow proxy
   if(parts.length){const geo=mergeG(parts),sh=new THREE.Mesh(geo,SHADOWM);sh.castShadow=true;sh.frustumCulled=false;body.add(sh);
     if(HI()&&window.__outline){const pp=[];const hasShell=body.children.some(o=>o.userData.shell);for(const o of body.children)if(o.isMesh&&o.material===paint&&(!hasShell||o.userData.shell))pp.push([o.geometry,o.matrix]);if(pp.length){const og=mergeG(pp);{const P=og.attributes.position,N=og.attributes.normal,acc=new Map();for(let i=0;i<P.count;i++){const k=P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3);const v=acc.get(k)||[0,0,0];v[0]+=N.getX(i);v[1]+=N.getY(i);v[2]+=N.getZ(i);acc.set(k,v)}
       for(let i=0;i<P.count;i++){const v=acc.get(P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3)),l=Math.hypot(v[0],v[1],v[2])||1;N.setXYZ(i,v[0]/l,v[1]/l,v[2]/l)}}const ol=new THREE.Mesh(og,OUTLINEM);ol.renderOrder=-.5;outline=ol;body.add(ol)}}}}
  let roof=CAR[id].passenger?{y:top,z:-.18}:isW210(id)?{y:top,z:-.24}:G&&G.spec.roof?{y:G.spec.roof.y,z:G.spec.roof.z}:null;if(!roof&&!G&&LST){let best=-1;for(let j=0;j<LST.length-1;j++){if(LST[j][7])continue;const m=Math.min(LST[j][5],LST[j+1][5]);if(m>best+.005){best=m;roof={y:m,z:(LST[j][0]+LST[j+1][0])/2}}}}
  const popup=id==='gt'&&G?.parts.some(p=>p.mat==='PopupPaint')?fitPopups(body,G.parts,paint):null;
  // The articulated frame disappears at zero opening. Batch the same interior
  // into one cached mesh for intact cars, including the first garage frame.
  let closedCabin=null;
  if(passengerCabin[id]){
    const interior=cg('closed-cabin:'+id,()=>{
      const v={id,plan};
      return combineTrim(cabinFrame(v),...plan.filter(d=>d.side).map(d=>coachTrim(v,d,[],[],0).moving))
    });
    closedCabin=P(interior,vcMat('cell',{roughness:.72,side:THREE.DoubleSide}));
    closedCabin.name='closedCabin';closedCabin.castShadow=false;closedCabin.userData.nodent=true
  }
  return {id,root,body,wheels,hw,hl,top,paint,driver,roof,skin,plan,outline,popup,closedCabin};
}

