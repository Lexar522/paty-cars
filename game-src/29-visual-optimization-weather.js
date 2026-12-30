const shadowGeos88=new WeakMap(),shadowCars88=new WeakMap(),denseGeos88=new WeakMap();
// Geometry UUID creation must not consume the random stream shared by AI,
// props and gameplay physics. Extra dense/shadow variants use their own stream.
let geomRoll88=0x9e3779b9^(Date.now()>>>0);
function geometry88(){
 const previous=Math.random;
 try{Math.random=()=>{geomRoll88=(Math.imul(geomRoll88,1664525)+1013904223)>>>0;return geomRoll88/4294967296};return new THREE.BufferGeometry()}
 finally{Math.random=previous}
}
function indexedVariant88(g,ix,cache){
 if(!ix||ix.length>=(g.index?.count||g.attributes.position.count)){cache.set(g,g);return g}
 const q=geometry88();for(const [name,a] of Object.entries(g.attributes))q.setAttribute(name,a);
 q.setIndex(new THREE.BufferAttribute(ix,1));
 if(g.boundingBox)q.boundingBox=g.boundingBox.clone();
 if(g.boundingSphere)q.boundingSphere=g.boundingSphere.clone();
 cache.set(g,q);
 const release=()=>{q.dispose();cache.delete(g);g.removeEventListener('dispose',release)};
 g.addEventListener('dispose',release);return q
}
function denseVariant88(g){
 if(denseGeos88.has(g))return denseGeos88.get(g);
 return indexedVariant88(g,carLODData[lodGeometryKey(g)]?.[1],denseGeos88)
}
function shadowVariant88(g){
 if(shadowGeos88.has(g))return shadowGeos88.get(g);
 const k=lodGeometryKey(g);let ix=shadowTable88[k];
 if(typeof ix==='string'){ix=carLODIndex(ix,g.attributes.position.count);shadowTable88[k]=ix}
 return indexedVariant88(g,ix,shadowGeos88)
}
function prepareShadow88(c){
 if(c.player||shadowCars88.has(c))return;
 const list=[];
 c.v.body.traverse(o=>{
  if(o.isMesh&&o.material===SHADOWM&&o.castShadow&&o.geometry?.attributes.position){const g=o.geometry,q=shadowVariant88(g);if(q!==g)list.push({o,g,q})}
 });
 shadowCars88.set(c,list)
}
// When no stock index stream was found (custom rims), reconstruct the
// lathe with fewer angular slices using exact vertices from the original
// merged triangle sequence. Every spoke and all axial profile rows remain;
// only microscopic bolts may disappear at the distant tier. No mesh/normal/
// color reconstruction, remeshing library, or extra vertex buffers.
const rimIndex108=new WeakMap(),rimLODGeos108=[null,new WeakMap(),new WeakMap()];
function wheelFallbackIndex108(g,level){
 let rows=rimIndex108.get(g);
 if(!rows){rows=[null,undefined,undefined];rimIndex108.set(g,rows)}
 if(rows[level]!==undefined)return rows[level];
 const plan=wheelPlan108.get(g),nv=g.attributes.position.count;
 if(!plan||g.index||g.groups.length)return rows[level]=null;
 const ix=[];
 for(const p of plan){
  const {start,count,n,rows:r}=p;
  if(!n||!r){
   if(level===2&&p.micro)continue;
   for(let j=0;j<count;j++)ix.push(start+j);
   continue
  }
  const rings=Math.min(n,Math.max(level===1?10:7,Math.ceil(n*(level===1?.54:.32))));
  const slice=(a,b)=>{
   // Three r128 LatheGeometry emits s,a,l / a,o,l. Pick a
   // representative original nonindexed vertex for each grid corner.
   const last=b===r-1,row=last?b-1:b,col=a===n?a-1:a;
   return start+(col*(r-1)+row)*6+(a===n?(last?4:1):(last?2:0))
  };
  for(let i=0;i<rings;i++){
   const a=Math.round(i*n/rings),b=Math.round((i+1)*n/rings);
   for(let j=0;j<r-1;j++){
    const s=slice(a,j),v=slice(b,j),l=slice(a,j+1),o=slice(b,j+1);
    ix.push(s,v,l,v,o,l)
   }
  }
 }
 if(!ix.length||ix.length>=nv)return rows[level]=null;
 return rows[level]=(nv<=65536?new Uint16Array(ix):new Uint32Array(ix))
}
function wheelFallbackVariant108(g,level){
 const cache=rimLODGeos108[level];
 if(cache.has(g))return cache.get(g);
 return indexedVariant88(g,wheelFallbackIndex108(g,level),cache)
}
// Only the new economy tier—not the existing LOD—is restricted more
// tightly: preserve any damaged/airborne/critical car and all remote humans.
function economyBot108(c){
 return botLOD91(c)&&(!G.online||typeof NET!=='undefined'&&NET.role==='host')&&!c.net&&!c.dents?.length&&!(c.hp<c.maxHp*.8)&&!c.magT
}
const economy108={game:null,far:new WeakMap(),rim:0,tier:0,tri:0};
function economyLevel108(c,px,level){
 if(economy108.game!==G){economy108.game=G;economy108.far=new WeakMap()}
 if(!economyBot108(c)||level>=2){economy108.far.delete(c);return level}
 const d=Math.hypot(c.x-G.player.x,c.z-G.player.z),old=economy108.far.get(c)||false;
 // Existing LOD2 only had a modest size threshold. Allow it slightly
 // earlier for multiple healthy, distant bots; nearby cars stay unchanged.
 const dense=dense88.visible>=5,enter=dense?143:121,exit=dense?160:137;
 const atDistance=dense?7.5:10,far=old?(px<exit&&d>atDistance-1.6):(px<enter&&d>atDistance);
 economy108.far.set(c,far);
 if(far){economy108.tier++;return 2}
 return level
}
// Count actually in/near the camera bounds (not all off-screen participants).
// Use projected size in CSS pixels, with hysteresis so the quality setting
// doesn't oscillate at screen boundaries. Never adjust the player.
const dense88={game:null,active:false,visible:0,forced:0,shadows:0,sphere:new THREE.Sphere(),point:new THREE.Vector3(),low:new WeakMap()};
function denseMeasure88(){
 if(dense88.game!==G){dense88.game=G;dense88.active=false;dense88.low=new WeakMap()}
 let n=0;
 for(const c of G.cars){
  if(!c.g.visible||(!c.alive&&!c.wreck))continue;
  const r=Math.hypot(c.v.hl,c.v.hw,c.v.top)*(c.g.scale.x||1);
  dense88.sphere.center.copy(c.g.position);dense88.sphere.center.y+=c.v.top*.5;dense88.sphere.radius=r+.5;
  if(carView71.frustum.intersectsSphere(dense88.sphere))n++
 }
 dense88.visible=n;dense88.forced=0;dense88.shadows=0;economy108.rim=economy108.tier=economy108.tri=0;
 if(slowMo>0||G.auto||!G.player){dense88.active=false;return false}
 if(n>=4)dense88.active=true;else if(n<=2)dense88.active=false;
 return dense88.active
}
function budgetBot88(c,px,level){
 if(c===G.player||c.player||!c.alive||c.wreck||c.air||c.falling||c.carried||c.ufo||c.gs>1.5||(!dense88.active&&!botLOD91(c))){dense88.low.delete(c);return level}
 const d=Math.hypot(c.x-G.player.x,c.z-G.player.z),old=dense88.low.get(c)||false;
 const regular=botLOD91(c);
 const low=old?px<142&&d>(regular?3.1:3.7):px<(dense88.active?118:112)&&d>(regular?3.8:4.5);
 dense88.low.set(c,low);
 if(low&&level<2){dense88.forced++;return 2}
 return level
}
// Only regular, moving opponents receive a modest minimum LOD in matches.
// The player keeps every original render mesh, even in a wide overview.
function botLOD91(c){
 return !!G&&!G.auto&&['play','count','goal'].includes(G.state)&&slowMo<=0
   &&c!==G.player&&!c.player&&c.alive&&!c.wreck&&!c.air&&!c.falling&&!c.carried&&!c.ufo&&!(c.gs>1.5);
}
function swapShadow88(c,px,swaps,geos){
 if((!dense88.active&&!botLOD91(c))||c===G.player||c.player||!c.alive||c.wreck||c.air||c.falling||c.carried||c.ufo||c.gs>1.5||px>176||!renderer.shadowMap.enabled)return;
 prepareShadow88(c);
 for(const {o,g,q} of shadowCars88.get(c)||[]){if(o.geometry===g&&carLODVisible(o,c.g)){swaps.push(o);geos.push(g);o.geometry=q;dense88.shadows++}}
}

function carLODRender(draw){
 if(!G||RP.play||show.visible)return draw();
 cam.updateMatrixWorld(true);
 denseMeasure88();
 const swaps=carLODSwapObjects,geos=carLODSwapGeometries;
 try{
  for(const c of G.cars){
   if(!c.g.visible||(!c.alive&&!c.wreck))continue;
   if(c===G.player||c.player){c.renderLOD=0;continue}
   carLODPos.copy(c.g.position);carLODPos.y+=c.v.top*.5;
   carLODPos.applyMatrix4(cam.matrixWorldInverse);
   const radius=Math.hypot(c.v.hl,c.v.hw,c.v.top*.5)*(c.g.scale.x||1);
   const depth=-carLODPos.z-radius;
   const px=depth>0?innerHeight*cam.projectionMatrix.elements[5]*radius/depth:Infinity;
   swapShadow88(c,px,swaps,geos);
   if(!carLODData&&!economyBot108(c))continue;
   const distanceLevel=carLODLevel(c,px);
   // Keep the existing size hysteresis and dense/far budget. Only step regular
   // nearby opponents down by one tier; do not alter models or physics.
   const baseLevel=botLOD91(c)?Math.max(1,distanceLevel):distanceLevel,
     oldLevel=budgetBot88(c,px,baseLevel),level=economyLevel108(c,px,oldLevel);if(!level)continue;
   let list=carLODMeshes.get(c.v);
   if(!list){list=lodMeshes(c.v);carLODMeshes.set(c.v,list)}
   for(const o of list){
    // Dent simulation owns its full geometry. A detached/deformed panel does
    // not inherit a stale reduced mesh; a missing topology also stays full.
    if(!lodEligible(o)||!carLODVisible(o,c.g))continue;
    const g=o.geometry,base=carLODData&&baseLevel?carLODVariant(g,baseLevel):g;
    let lod=carLODData&&level>baseLevel?denseVariant88(g):base;
    // The existing offline simplifier wins when its approved stream is
    // present. The new fallback fills missing tuned-wheel entries only.
    if(lod===g&&economyBot108(c)&&wheelPlan108.has(g)){
      const q=wheelFallbackVariant108(g,level);
      if(q!==g){lod=q;economy108.rim++;economy108.tri+=((g.index?.count||g.attributes.position.count)-q.index.count)/3}
    }
    if(lod===g)continue;
    swaps.push(o);geos.push(g);o.geometry=lod
   }
  }
  return draw()
 }finally{for(let i=0;i<swaps.length;i++)swaps[i].geometry=geos[i];swaps.length=geos.length=0}
}

// Temporary visual blackout. Existing weather and baked shadows remain
// intact because base lighting is restored after every rendered frame.
// The lamps use the game's existing inexpensive roadLight geometry.
function blackoutStart82(E){
 E.dur=14;E.cars=new Map();
 E.head=glowMat(0xffeed3);E.tail=glowMat(0xff303c);
 for(const m of [E.head,E.tail]){m.toneMapped=false;m.opacity=.9}
 E.end=()=>blackoutEnd82(E);
}
function blackoutAttach82(E,c){
 const v=c.v,w=WXS?.beams?.find(q=>q.c===c),b=w?.b||roadLight(v);
 const oldBeam={material:b.material,visible:b.visible,scale:b.scale.clone()};
 b.material=b.material.clone();b.material.opacity=.72;b.material.toneMapped=false;
 const q={c,v,b,own:!w,oldBeam,lights:[],created:[],popup:v.popup?{x:v.popup.hinge.rotation.x,visible:v.popup.halos.visible}:null};
 let heads=0,tails=0;
 c.g.traverse(o=>{
  if(!o.isSprite)return;
  const front=o.material===GLOW.head,back=o.material===GLOW.tail;
  if(!front&&!back)return;
  if(front)heads++;else tails++;
  q.lights.push({o,material:o.material,scale:o.scale.clone(),visible:o.visible,front});
  o.material=front?E.head:E.tail
 });
 // Some imported models use built-in emissive geometry without a halo
 // (e.g. the Shelby tails). Use their original GLB anchor, or a conservative
 // fallback on the corners of the body if no anchor was supplied.
 const add=(front)=>{
  const glows=(GLB[v.id]?.glows||[]).filter(g=>g.kind===(front?'head':'tail'));
  const pts=glows.length>=2?glows.map(g=>g.pos):[-1,1].map(s=>new THREE.Vector3(s*v.hw*.66,Math.max(.32,v.top*.39),(front?1:-1)*(v.hl-.055)));
  for(const p of pts.slice(0,4)){const o=new THREE.Sprite(front?E.head:E.tail);o.position.copy(p);o.scale.setScalar(front?.43:.34);v.body.add(o);q.created.push({o,scale:o.scale.clone(),front})}
 };
 if(heads<2&&!v.popup)add(true);
 if(tails<2)add(false);
 E.cars.set(c,q);return q
}
function blackoutEnd82(E){
 if(E.ended82)return;E.ended82=true;
 for(const q of E.cars?.values()||[]){
  const {v,b,oldBeam}=q;
  b.material.dispose();b.material=oldBeam.material;b.visible=oldBeam.visible;b.scale.copy(oldBeam.scale);
  if(q.own)b.parent?.remove(b);
  for(const l of q.lights){l.o.material=l.material;l.o.scale.copy(l.scale);l.o.visible=l.visible}
  for(const l of q.created)l.o.parent?.remove(l.o);
  if(v.popup&&q.popup){v.popup.hinge.rotation.x=q.popup.x;v.popup.halos.visible=q.popup.visible}
 }
 E.cars?.clear();E.head?.dispose();E.tail?.dispose();
 document.body.classList.remove('blackout82')
}
function blackoutStrength82(E){const k=clamp(Math.min(E.t/.72,(E.dur-E.t)/.9),0,1);return k*k*(3-2*k)}
function blackoutDraw82(draw){
 const E=G?.ev;
 if(!E||E.kind!=='blackout'||E.done||E.ended82)return draw();
 const k=blackoutStrength82(E),lerp=(a,b)=>a+(b-a)*k;
 document.body.classList.toggle('blackout82',k>.35);
 E.head.opacity=lerp(.24,.98);E.tail.opacity=lerp(.18,.92);
 for(const c of G.cars){
  const q=E.cars.get(c)||blackoutAttach82(E,c),alive=c.alive&&!c.falling&&!c.wreck;
  if(q.v.popup&&alive)liftLights(q.v,Math.min(1,k*1.35));
  q.b.visible=alive&&!c.air&&k>.02&&(!q.v.popup||k>.58);q.b.material.opacity=.9*k;
  for(const l of q.lights){l.o.visible=alive&&l.visible;l.o.scale.copy(l.scale).multiplyScalar(lerp(1,l.front?2.0:1.75))}
  for(const l of q.created){l.o.visible=alive&&k>.02;l.o.scale.copy(l.scale).multiplyScalar(lerp(.65,1.3))}
 }
 // Reduce sky, direct light and reflections gradually. Keep a minimum of
 // soft ambient so walls/pits remain readable even on pre-existing night maps.
 const base={hemi:hemi.intensity,sun:sun.intensity,static:sunS.intensity,fill:toyFill76.intensity,exposure:renderer.toneMappingExposure,bloom:FX.comp.uniforms.bloom.value};
 try{
  hemi.intensity=lerp(base.hemi,Math.max(.025,base.hemi*.085));sun.intensity=base.sun*lerp(1,.038);sunS.intensity=base.static*lerp(1,.038);toyFill76.intensity=base.fill*lerp(1,.07);
  renderer.toneMappingExposure=base.exposure*lerp(1,.31);
  FX.comp.uniforms.bloom.value=lerp(base.bloom,Math.min(.22,base.bloom));
  return draw();
 }finally{
  hemi.intensity=base.hemi;sun.intensity=base.sun;sunS.intensity=base.static;toyFill76.intensity=base.fill;
  renderer.toneMappingExposure=base.exposure;FX.comp.uniforms.bloom.value=base.bloom
 }
}

function renderFX(){if(recovery93.lost)return;barn94View();bridgeRays95.update();lightShaft101.draw();return blackoutDraw82(()=>carCullRender(()=>carLODRender(renderSceneFX)))}
function renderSceneFX(){if(henLightActive94())henWaterTime94.value=performance.now()*.001;if(!mapGroups.toys.visible&&!henLightActive94()&&sunS.shadow.needsUpdate&&renderer.shadowMap.enabled&&sunS.castShadow){try{scene.updateMatrixWorld();renderer.shadowMap.render([sunS],scene,bakeCam)}catch(e){console.warn(e)}sunS.shadow.needsUpdate=false}
wetRoad101.update();
// The default framebuffer has native edge antialiasing. Keep arena grading out of the studio.
return occ102.draw(()=>{if(!show.visible&&HI()&&save.fx!==0&&!window.__nofx&&!fxOff){try{FX.render();return}catch(e){window.__nofx=true;console.warn(e)}}renderer.setRenderTarget(null);renderer.render(scene,cam)})}
// Planar, not environment-map, reflections for the flat rainy city streets.
// The real mirrored camera renders existing cars, walls and signs at a small
// resolution and a capped cadence. The primary framebuffer/physics are untouched.
const wetRoad101=(()=>{
 const mirror=new THREE.PerspectiveCamera(),clip=new THREE.Plane(),v=new THREE.Vector4(),q=new THREE.Vector4();
 const viewDir=new THREE.Vector3(),look=new THREE.Vector3(),roadFrustum=new THREE.Frustum(),pv=new THREE.Matrix4(),roadBox=new THREE.Box3();
 const bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const matrix={value:new THREE.Matrix4()},sample={value:null},amount={value:0},pixel={value:new THREE.Vector2(1,1)};
 const fallback=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1);fallback.needsUpdate=true;sample.value=fallback;
 const installed=new WeakSet(),size=new THREE.Vector2(),oldColor=new THREE.Color();
 let rt=null,owner=null,last=-Infinity,lastAspect=0,broken=false;
 const metrics={frames:0,calls:0,triangles:0,width:0,height:0,active:false,perfHeld:false};
 let qualityGame=null,qualityCap=0,qualitySample=null,qualityHold=true,good=0,bad=0,recovering=false;
 function qualityReady(){
  const cap=save.cap===1?30:60;
  if(qualityGame!==G||qualityCap!==cap){qualityGame=G;qualityCap=cap;qualitySample=lastMatchPerf91;qualityHold=true;good=bad=0;recovering=false}
  if(!G)return false;
  if(G.state==='pause'||G.state==='end')return !qualityHold;
  if(G.state!=='play')return false;
  const s=lastMatchPerf91;
  if(s&&s!==qualitySample&&s.target===cap){
   qualitySample=s;
   if(s.fps>=cap*.86){good++;bad=0;if(good>=(recovering?4:2)){qualityHold=false;recovering=false}}
   else{good=0;bad++;if(s.fps<cap*.72||bad>=2){qualityHold=true;recovering=true}}
  }
  return !qualityHold
 }
 function reset(){amount.value=0;metrics.active=false;sample.value=fallback;rt?.dispose();rt=null;last=-Infinity;lastAspect=0;owner=null;metrics.width=metrics.height=0}
 renderer.domElement.addEventListener('webglcontextlost',reset);
 function install(mat){
  if(installed.has(mat))return;installed.add(mat);
  const old=mat.onBeforeCompile,prior=mat.customProgramCacheKey();mat.onBeforeCompile=function(s,r){
   old.call(this,s,r);
   Object.assign(s.uniforms,{wrMatrix:matrix,wrSample:sample,wrAmount:amount,wrPixel:pixel});
   const mineral=s.fragmentShader.includes('vec4 bed=texture2D(grainAtlas')&&s.fragmentShader.includes('vec4 grain=texture2D(grainAtlas');
   s.vertexShader='varying vec4 wrProj; varying vec3 wrWorld; uniform mat4 wrMatrix;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 wrPoint=modelMatrix*vec4(transformed,1.);
    wrWorld=wrPoint.xyz;wrProj=wrMatrix*wrPoint;`);
   s.fragmentShader=`varying vec4 wrProj; varying vec3 wrWorld;
     uniform sampler2D wrSample; uniform float wrAmount; uniform vec2 wrPixel;
   `+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>',`#include <tonemapping_fragment>
    if(wrAmount>.001 && wrProj.w>0.){
     vec2 st=wrProj.xy/wrProj.w;
     float edge=smoothstep(.008,.04,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
     // Reuse existing terrain texture samples; no per-pixel procedural sin noise.
     float pool=${mineral?'smoothstep(-.22,.25,bed.r+.25*grain.g)':'0.48'};
     vec2 warp=${mineral?'grain.ba':'vec2(0.)'};
     st+=warp*wrPixel*1.9;
     vec4 ref=texture2D(wrSample,st)*.50;
     ref+=texture2D(wrSample,st+vec2(wrPixel.x*1.25,wrPixel.y*.9))*.25;
     ref+=texture2D(wrSample,st-vec2(wrPixel.x*1.25,wrPixel.y*.9))*.25;
     float grazing=pow(1.-clamp(normalize(cameraPosition-wrWorld).y,0.,1.),2.);
     // Patchy puddles and a subdued reflection even when viewed straight down.
     float strength=wrAmount*(.07+.45*pool+.14*grazing);
     gl_FragColor.rgb*=1.-wrAmount*(.06+.09*pool);
     vec3 reflected=sRGBToLinear(vec4(clamp(ref.rgb/max(ref.a,.035),0.,1.),1.)).rgb;
     gl_FragColor.rgb=mix(gl_FragColor.rgb,reflected,strength*edge*ref.a);
    }
    `);
  };
  mat.customProgramCacheKey=()=>prior+'|wet-planar101';mat.needsUpdate=true
 }
 function wetness(){
  if(!G||!WXS||RP.play||show.visible||G.map!=='ztown'&&G.map!=='zyard')return 0;
  if(G.ev?.kind==='blackout'&&!G.ev.done)return 0;
  if(WXS.kind==='rain')return 1;
  if(WXS.kind==='citySky'){
   const t=G.T%60,e=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
   return e(18,26)*(1-e(31,43))
  }
  return 0
 }
 function capture(road,now){
  // Reflection across horizontal y=0. Oblique clip rejects everything at/below
  // road level so the underworld, asphalt plane and its shadow decals cannot
  // occlude the mirrored camera even while the normal camera remains above.
  cam.updateMatrixWorld(true);
  mirror.position.copy(cam.position);mirror.position.y*=-1;
  cam.getWorldDirection(viewDir);viewDir.y*=-1;
  look.copy(mirror.position).add(viewDir);
  mirror.up.set(0,1,0).applyQuaternion(cam.quaternion);mirror.up.y*=-1;
  mirror.lookAt(look);mirror.layers.mask=cam.layers.mask;
  mirror.projectionMatrix.copy(cam.projectionMatrix);mirror.updateMatrixWorld(true);
  matrix.value.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  clip.setFromNormalAndCoplanarPoint(new THREE.Vector3(0,1,0),new THREE.Vector3(0,.035,0));
  clip.applyMatrix4(mirror.matrixWorldInverse);v.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
  const p=mirror.projectionMatrix.elements;
  q.set((Math.sign(v.x)+p[8])/p[0],(Math.sign(v.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
  const d=v.dot(q);if(!Number.isFinite(d)||Math.abs(d)<1e-5)return false;
  v.multiplyScalar(2/d);p[2]=v.x;p[6]=v.y;p[10]=v.z+1-.0004;p[14]=v.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();

  const target=renderer.getRenderTarget(),shadowAuto=renderer.shadowMap.autoUpdate,shadowNeed=renderer.shadowMap.needsUpdate,background=scene.background,alpha=renderer.getClearAlpha(),
   autoClear=renderer.autoClear,was=road.visible,oldAmount=amount.value,hidden=[];
  renderer.getClearColor(oldColor);
  const mute=o=>{if(o?.visible){o.visible=false;hidden.push(o)}};
  try{
   amount.value=0;road.visible=false;
   // Screen-space labels/rain and floating sprite glows are not mirrors.
   // Preserve neon sign faces and true car meshes, including moving obstacles.
   mute(WXS?.rain);mute(scene.children.find(o=>o.name==='rainLightScattering101'));
   for(const c of G.cars){
    mute(c.arrow);mute(c.dir?.hd);mute(c.dir?.st);
    for(const o of c.g.children)if(o.geometry?.type==='RingGeometry')mute(o);
    c.g.traverse(o=>{if(o.isSprite)mute(o)})
   }
   for(const p of parts)if(p.m?.isSprite)mute(p.m);
   scene.background=null;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
   renderer.autoClear=true;renderer.setClearColor(0,0);renderer.setRenderTarget(rt);
   renderer.clear(true,true,false);renderer.render(scene,mirror);
   metrics.frames++;metrics.calls=renderer.info.render.calls;metrics.triangles=renderer.info.render.triangles;
   last=now;return true
  }finally{
   renderer.setRenderTarget(target);renderer.setClearColor(oldColor,alpha);renderer.autoClear=autoClear;
   renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeed;scene.background=background;
   road.visible=was;amount.value=oldAmount;for(const o of hidden)o.visible=true
  }
 }
 function update(){
  const ready=qualityReady(),wet=wetness(),group=G&&mapGroups[G.map],mat=group?.userData.street;
  metrics.perfHeld=!ready;
  if(!ready||!wet||!mat||!HI()||save.fx===0||fxOff||broken||recovery93.blocked||document.hidden||window.__noPlanar101){
   if(owner||rt)reset();return
  }
  // Existing street floor is a continuous static plane on these two maps.
  let road=group.userData.planarRoad101;
  if(!road){road=group.children.find(o=>o.isMesh&&o.material===mat);if(!road)return;group.userData.planarRoad101=road}
  if(!road.visible||!group.visible||cam.position.y<.1){amount.value=0;metrics.active=false;return}
  pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);roadFrustum.setFromProjectionMatrix(pv);
  if(!roadFrustum.intersectsBox(roadBox.setFromObject(road))){amount.value=0;metrics.active=false;return}
  if(owner!==G){reset();owner=G;install(mat)}
  renderer.getDrawingBufferSize(size);
  const cap=save.gfx===2?(MOBILE?384:512):(MOBILE?288:384),
   ratio=Math.min(1,cap/Math.max(size.x,size.y)),w=Math.max(16,Math.round(size.x*ratio)),h=Math.max(16,Math.round(size.y*ratio));
  if(!rt||Math.abs(lastAspect-w/h)>.06||rt.width!==w||rt.height!==h){
   rt?.dispose();rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false});
   rt.texture.encoding=THREE.sRGBEncoding;rt.texture.generateMipmaps=false;sample.value=rt.texture;pixel.value.set(1/w,1/h);metrics.width=w;metrics.height=h;last=-Infinity;lastAspect=w/h
  }
  const now=performance.now(),interval=save.gfx===2?125:200;
  try{
   if(now-last>=interval&&!capture(road,now)){amount.value=0;metrics.active=false;return}
   amount.value=wet;metrics.active=true
  }catch(e){console.warn('Planar street reflection disabled',e);broken=true;reset()}
 }
 return {update,metrics,reset,get target(){return rt},get active(){return metrics.active},get strength(){return amount.value}}
})();

// ================= WEATHER: some derby matches get rain (slippery), fog or night with headlight beams =================
const WXM={grave:['night'],farm:['rain'],mill:['rain'],vine:['rain'],city:['rain','night'],parking:['rain','night'],bridge:['rain','night'],crater:['night'],ztown:['citySky'],zyard:['rain','fog','night']};
const WXT={rain:'🌧 Дощ: дорога слизька',fog:'🌫 Туман: суперників видно пізно',night:'🌙 Ніч: світять лише фари'};
let WXS=null;
function weatherEnd(){if(!WXS)return;if(WXS.street)WXS.street.emissiveIntensity=WXS.street.userData.base??.08;if(WXS.env!==undefined)scene.environment=WXS.env;if(WXS.rain){scene.remove(WXS.rain);WXS.rain.geometry.dispose();WXS.rain.material.dispose()}for(const {b,v} of WXS.beams){b.parent?.remove(b);liftLights(v,0)}WXS=null}
function weatherStart(){weatherEnd();if(!G||G.mode!=='derby'||G.tut||(typeof NET!=='undefined'&&NET&&NET.role))return;const opts=WXM[G.map];if(!opts)return;
  const kind=window.__wx!==undefined?window.__wx:G.map==='ztown'?'citySky':G.map==='grave'?'night':(Math.random()<.35?pick(opts):null);if(!kind)return;G.wx=kind;WXS={kind,beams:[]};
  if(kind==='citySky'){
    WXS.street=mapGroups.ztown.userData.street;
    WXS.warm=new THREE.Color(0xffd5b5);WXS.cool=new THREE.Color(0xb6cde2);
    scene.fog=new THREE.Fog(0x9b8272,85,190);
    const count=HI()?176:88,geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*6),3));
    WXS.drops=Array.from({length:count},()=>[rnd(-22,22),rnd(0,16),rnd(-22,22),rnd(17,23)]);
    WXS.rain=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xc9e6ff,transparent:true,opacity:0,depthWrite:false}));
    WXS.rain.frustumCulled=false;scene.add(WXS.rain);
    for(const c of G.cars){const b=roadLight(c.v);b.visible=false;WXS.beams.push({b,v:c.v,c})}
    weatherStep(0);return
  }
  if(kind==='rain'){hemi.intensity*=.7;sun.intensity*=.5;sunS.intensity*=.5;scene.fog=new THREE.Fog(0x5a6470,22,90);if(typeof FX!=='undefined'&&FX)FX.comp.uniforms.ex.value=Math.max(.98,FX.comp.uniforms.ex.value*.98);
    const N=HI()?700:350,pos=new Float32Array(N*6),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));WXS.drops=[];
    for(let i=0;i<N;i++)WXS.drops.push([rnd(-22,22),rnd(0,16),rnd(-22,22),rnd(22,30)]);
    WXS.rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xb8d0ff,transparent:true,opacity:.42,depthWrite:false}));WXS.rain.frustumCulled=false;scene.add(WXS.rain)}
  else if(kind==='fog'){hemi.intensity*=.9;sun.intensity*=.7;sunS.intensity*=.7;scene.fog=new THREE.Fog(0xc4c8d0,12,52);if(typeof FX!=='undefined'&&FX)FX.comp.uniforms.ex.value*=.95}
  else if(kind==='night'){
    if(isZ(G.map)){
      const grave=G.map==='grave';
      hemi.color.setHex(0xb5cdff);hemi.groundColor.setHex(grave?0x656f83:0x596687);hemi.intensity=grave?.94:.85;
      sun.color.setHex(grave?0xc1d4ff:0x9ebaff);sunS.color.copy(sun.color);const energy=grave?.78:.65;sun.intensity=energy*(1-SUNK);sunS.intensity=energy*SUNK;
      scene.fog=new THREE.Fog(grave?0x465a6e:0x152642,75,grave?124:135);
      WXS.street=mapGroups[G.map].userData.street;WXS.street.emissiveIntensity=1;
      if(typeof FX!=='undefined'&&FX)FX.comp.uniforms.ex.value=1.02
    }else{hemi.intensity*=.32;sun.intensity*=.22;sunS.intensity*=.22;scene.fog=new THREE.Fog(0x0c1024,30,120);if(typeof FX!=='undefined'&&FX)FX.comp.uniforms.ex.value*=.86}
    WXS.env=scene.environment;scene.environment=null;if(typeof FX!=='undefined'&&FX){FX.comp.uniforms.bloom.value=Math.max(FX.comp.uniforms.bloom.value,.8)}
    WXS.time=0;
    for(const c of G.cars){
      const v=c.v,b=roadLight(v);b.visible=!v.popup;
      WXS.beams.push({b,v,c});
    }}
  setTimeout(()=>{if(G&&G.wx===kind)feed(kind==='night'&&isZ(G.map)?'🌙 Ніч · тримайся освітлених вулиць':WXT[kind])},300)}
function weatherStep(dt){
  if(!WXS||!G)return;
  if(WXS.kind==='citySky'){
    // A passing cloud bank within one 60-second chase. Grip stays predictable.
    const t=G.T%60,ease=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
    const cloud=ease(6,23)*(1-ease(36,55)),wet=ease(18,26)*(1-ease(31,43));
    hemi.intensity=.86+cloud*.11;
    sun.color.copy(WXS.warm).lerp(WXS.cool,cloud);sunS.color.copy(sun.color);
    sun.intensity=(1.13-.36*cloud)*(1-SUNK);sunS.intensity=(1.13-.36*cloud)*SUNK;
    WXS.street.emissiveIntensity=.20+.38*cloud;WXS.street.roughness=.79-wet*.21;
    WXS.rain.visible=wet>.01;WXS.rain.material.opacity=.24*wet;
    for(const {b,v,c} of WXS.beams){liftLights(v,cloud);b.visible=cloud>.75&&c.alive&&!c.falling&&!c.air}
    if(!WXS.rain.visible)return
  }
  if(WXS.kind==='night'){
    const t=WXS.time=Math.min(1,WXS.time+dt/.48);
    for(const {b,v,c} of WXS.beams){
      liftLights(v,t*t*(3-2*t));
      b.visible=c.alive&&!c.falling&&!c.air&&(!v.popup||t>.76);
    }
    return;
  }
  if(!WXS.rain)return;const P=G.player||G.cars[0],cx=P?P.x:0,cz=P?P.z:0,A=WXS.rain.geometry.attributes.position.array;
  WXS.drops.forEach((d,i)=>{d[1]-=d[3]*dt;if(d[1]<0){d[1]+=16;d[0]=rnd(-22,22);d[2]=rnd(-22,22)}
    const x=cx+d[0],z=cz+d[2],j=i*6;A[j]=x;A[j+1]=d[1];A[j+2]=z;A[j+3]=x-.12;A[j+4]=d[1]+.9;A[j+5]=z-.05});WXS.rain.geometry.attributes.position.needsUpdate=true}
{const _sm=startMatch;startMatch=function(...a){weatherEnd();const r=_sm.apply(this,a);weatherStart();return r}}
{const _cm=clearMatch;clearMatch=function(...a){weatherEnd();return _cm.apply(this,a)}}


// Visible light scattering in rain. A camera-facing tapered volume proxy per
// source, batched into one depth-tested draw. No extra light / shadow / post pass.
// The strongest rain comes from weatherStart; citySky rain uses its live opacity.
function weatherWet101(){
 if(!WXS)return 0;
 if(WXS.kind==='rain')return 1;
 return WXS.kind==='citySky'&&WXS.rain?.visible?clamp(WXS.rain.material.opacity/.24,0,1):0
}
const lightShaft101=(()=>{
 const MAX=18,N=MAX*6,verts=[[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]];
 let mesh=null,lamps=[],state=null,next=0,cnt=0;
 const frustum=new THREE.Frustum(),pv=new THREE.Matrix4(),sphere=new THREE.Sphere();
 const A=new THREE.Vector3(),B=new THREE.Vector3(),side=new THREE.Vector3(),to=new THREE.Vector3(),tmp=new THREE.Vector3(),vec=new THREE.Vector3(),clr=new THREE.Color();
 const warm=new THREE.Color(0xffeed3).convertLinearToSRGB();
 function init(){
  const g=new THREE.BufferGeometry();
  for(const [name,size] of [['position',3],['uv',2],['beamColor',3],['strength',1]])g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(N*size),size).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0,0);
  const m=new THREE.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
   vertexShader:`attribute vec3 beamColor;attribute float strength;varying vec2 vUv;varying vec3 vCol;varying float vStrength;void main(){vUv=uv;vCol=beamColor;vStrength=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vUv;varying vec3 vCol;varying float vStrength;
    void main(){float edge=pow(max(0.,1.-abs(vUv.y)*abs(vUv.y)),2.6);float fall=smoothstep(0.,.09,vUv.x)*(1.-smoothstep(.48,1.,vUv.x));float attenuation=1./(1.+vUv.x*1.8);
      gl_FragColor=vec4(vCol,edge*fall*attenuation*vStrength);}`});
  mesh=new THREE.Mesh(g,m);mesh.name='rainLightScattering101';mesh.frustumCulled=false;mesh.renderOrder=3;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh)
 }
 function clear(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null}state=null;lamps=[];next=0;cnt=0}
 function collect(){
  const group=mapGroups[G.map];if(!group)return;
  group.updateMatrixWorld(true);
  // Only actual illuminated sprites: the four roof floodlights and cold
  // parking tubes. The ruined city has deliberately unlit street lamps.
  if(!['city','parking'].includes(G.map))return;
  group.traverse(o=>{
   if(!o.isSprite||!o.visible)return;
   o.getWorldPosition(A);
   const roof=G.map==='city'&&o.material===GLOW.lamp&&A.y>2&&A.y<4;
   const tube=G.map==='parking'&&o.scale.x>5&&o.scale.y>2&&A.y>5.3&&A.y<6.2;
   if(!roof&&!tube)return;
   const end=A.clone();end.y=.16;const k=roof?.42:.32;end.x*=1-k;end.z*=1-k;
   lamps.push({a:A.clone(),b:end,r:roof?3.9:2.7,col:o.material.color.clone().convertLinearToSRGB(),w:roof?.24:.19})
  })
 }
 function emit(a,b,ra,rb,color,strength){
  if(cnt>=MAX)return;
  sphere.center.copy(a).lerp(b,.5);sphere.radius=a.distanceTo(b)*.5+rb;
  if(!frustum.intersectsSphere(sphere))return;
  side.subVectors(b,a).normalize();
  to.subVectors(cam.position,sphere.center).normalize();side.cross(to);
  if(side.lengthSq()<.0001)return;side.normalize();
  const g=mesh.geometry,P=g.attributes.position.array,U=g.attributes.uv.array,C=g.attributes.beamColor.array,S=g.attributes.strength.array;
  for(let i=0;i<6;i++){
   const [t,x]=verts[i],j=cnt*6+i;
   tmp.copy(t?b:a).addScaledVector(side,(t?rb:ra)*x);
   // No overdraw under the floor from camera-facing ribbons.
   tmp.y=Math.max(.055,tmp.y);tmp.toArray(P,j*3);U[j*2]=t;U[j*2+1]=x;color.toArray(C,j*3);S[j]=strength
  }
  cnt++
 }
 function draw(){
  const wet=weatherWet101(),dark=G?.ev?.kind==='blackout'&&!G.ev.done;
  if(!G||!wet||dark||show.visible||RP.play||!HI()||save.fx===0||fxOff||window.__nofx||recovery93.lost||PR<.85){if(mesh)mesh.visible=false;return}
  if(state!==WXS){clear();state=WXS;collect()}
  if(!mesh)init();mesh.visible=true;
  const now=performance.now();if(now<next)return;next=now+33;cnt=0;
  cam.updateMatrixWorld(true);pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);
  const p=G.player;
  // Choose close lamps and cars first; effect remains visible from the actual
  // camera, not an unconditional full-map overlay.
  const d=o=>(o.a.x-(p?.x||0))**2+(o.a.z-(p?.z||0))**2;
  for(const q of lamps.slice().sort((a,b)=>d(a)-d(b)).slice(0,10))emit(q.a,q.b,.18,q.r,q.col,q.w*wet);
  const nearest=G.cars.filter(c=>c.alive&&!c.wreck&&!c.falling&&!c.air&&!c.v.popup).sort((a,b)=>(a.x-(p?.x||0))**2+(a.z-(p?.z||0))**2-((b.x-(p?.x||0))**2+(b.z-(p?.z||0))**2)).slice(0,4);
  for(const c of nearest){
   if(WXS.kind==='citySky'&&!WXS.beams.some(q=>q.c===c&&q.b.visible))continue;
   const v=c.v;c.g.updateMatrixWorld(true);
   const glows=(GLB[v.id]?.glows||[]).filter(o=>o.kind==='head');
   clr.copy(v.beamColor?new THREE.Color(v.beamColor).convertLinearToSRGB():warm);
   for(const s of [-1,1]){
    const anchor=glows.filter(o=>s*o.pos.x>0).sort((a,b)=>Math.abs(b.pos.x)-Math.abs(a.pos.x))[0]?.pos;
    A.set(anchor?.x??s*v.hw*.66,anchor?.y??Math.max(.35,v.top*.40),Math.max(v.hl-.04,anchor?.z??v.hl)+.06);
    B.copy(A).add(vec.set(s*.23,-.27,5.3));v.root.localToWorld(A);v.root.localToWorld(B);B.y=Math.max(.18,B.y);
    emit(A,B,.09,.92,clr,.37*wet)
   }
  }
  const g=mesh.geometry;g.setDrawRange(0,cnt*6);for(const attr of Object.values(g.attributes)){attr.updateRange.offset=0;attr.updateRange.count=cnt*6*attr.itemSize;attr.needsUpdate=true}
 }
 return {draw,clear,stats:()=>({visible:!!mesh?.visible,beams:cnt,lamps:lamps.length,vertices:mesh?.geometry.drawRange.count||0})}
})();
{const _weatherEnd101=weatherEnd;weatherEnd=function(){lightShaft101.clear();return _weatherEnd101()}}
