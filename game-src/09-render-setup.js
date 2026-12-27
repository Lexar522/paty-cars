// ================= THREE =================
// colours are written as sRGB hex; work in linear light and tone-map the output
{const sh=THREE.Color.prototype.setHex;THREE.Color.prototype.setHex=function(h){sh.call(this,h);return this.convertSRGBToLinear()}}
const HI=()=>save.gfx!==0;
// r128 recreates its WebGL managers on context restoration, but resources
// may retain old GPU-disposal callbacks. Release them during loss while GL
// handles are still invalid, not on the next match after restoration.
const gpuTrack93=(()=>{
 const supported=typeof WeakRef==='function'&&typeof FinalizationRegistry==='function';
 if(!supported)return {supported:false,drop(){}};
 let seen=new WeakMap();const refs=new Set(),gc=new FinalizationRegistry(ref=>refs.delete(ref));
 const native=THREE.EventDispatcher.prototype.addEventListener;
 THREE.EventDispatcher.prototype.addEventListener=function(type,listener){
  if(type==='dispose'&&(this.isBufferGeometry||this.isMaterial||this.isTexture||this.isWebGLRenderTarget)&&!seen.has(this)){
   const ref=new WeakRef(this);seen.set(this,ref);refs.add(ref);gc.register(this,ref,ref)
  }
  return native.call(this,type,listener)
 };
 return {supported:true,drop(){
  for(const ref of refs){const o=ref.deref();if(o)try{o.dispose()}catch(e){console.warn('Graphics cache release',e)}gc.unregister(ref)}
  refs.clear();seen=new WeakMap()
 }}
})();
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
const MOBILE=matchMedia('(pointer:coarse)').matches;
const RES_SCALE90={1:1,2:2,3:.75,4:1.25,5:1.5,6:1.75,7:.5};
const PRcap=()=>save.res===1?1:RES_SCALE90[save.res]?Math.min(devicePixelRatio||1,RES_SCALE90[save.res]):Math.min(devicePixelRatio||1,HI()?2:1.25);let PR=PRcap(),PRfail=99;
renderer.setPixelRatio(PR);
// Recover the same offline session if the WebGL context is reclaimed by the OS.
const recovery93={lost:false,blocked:false,ready:false,count:0,restored:0,wasBlocked:false,timer:null,online:false};
renderer.outputEncoding=THREE.sRGBEncoding;
// hue-preserving soft shoulder: everything below .55 (linear) stays as it was, brighter light rolls off toward white instead of clipping flat
// (ACES desaturated the cartoon colours; no tone mapping burned white floors and sand to a flat 255)
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/,
 `vec3 CustomToneMapping( vec3 color ){color*=toneMappingExposure;float m=max(color.r,max(color.g,color.b));if(m<=.48)return color;
  float t=.48+.52*(1.-exp(-(m-.48)/.52));vec3 c=color*(t/m);return mix(c,vec3(t),smoothstep(1.35,4.,m)*.40);}`);
renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=1;
// PATY Graphic Forge: sculpted ink-like edge falloff and deliberate two-stage
// light response on solid PBR materials. Keep texture detail, real specular
// reflections and emissive safety lights. No additional mesh or texture sample.
(function graphicForge108(){
 const anchor='gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
 const shade=`
 #ifdef TONE_MAPPING
 // Geometry normal is deliberately used for contours, not noisy normal maps.
 float gfView=abs(dot(geometryNormal,normalize(vViewPosition)));
 float gfRim=1.0-smoothstep(.12,.56,gfView);
 vec3 gfDiffuse=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
 vec3 gfSpec=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
 vec3 gfLum=vec3(.2126,.7152,.0722);
 float gfLevel=dot(gfDiffuse,gfLum)/max(.036,dot(diffuseColor.rgb,gfLum));
 // Soft transitions between three art-directed tonal regions. Unlike pure
 // cel shading, there are no hard quantization lines on wide/sunlit floors.
 float gfLadder=.57*smoothstep(.18,.43,gfLevel)+.43*smoothstep(.68,1.03,gfLevel);
 float gfChroma=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
 float gfNeutral=1.-smoothstep(.055,.32,gfChroma);
 vec3 gfTone=mix(vec3(.75,.91,1.115),vec3(1.10,1.025,.87),gfLadder);
 vec3 gfLit=gfDiffuse*mix(.83,1.16,gfLadder)*mix(vec3(1.),gfTone,.69*gfNeutral)+gfSpec*1.12;
 // A dark petrol-blue contour naturally forms on grazing silhouettes;
 // headlights, markers, windows and glowing transparent FX remain unchanged.
 float gfOpaque=smoothstep(.90,.99,diffuseColor.a);
 float gfBlackout=smoothstep(.38,.83,toneMappingExposure);
 float gfInk=gfRim*mix(.25,.43,1.-roughnessFactor)*gfOpaque;
 gfLit=mix(gfLit,gfLit*vec3(.46,.60,.69),gfInk);
 vec3 gfTarget=gfLit+totalEmissiveRadiance;
 outgoingLight=mix(outgoingLight,gfTarget,gfOpaque*gfBlackout);
 #endif
 `;
 for(const name of ['standard','physical']){
  const shader=THREE.ShaderLib[name];if(shader?.fragmentShader.includes(anchor)&&!shader.fragmentShader.includes('PATY_GF108')){
   shader.fragmentShader=shader.fragmentShader.replace(anchor,'// PATY_GF108\n'+shade+'\n'+anchor);
  }
 }
})();

renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
// Merge visibility of the two depth maps for a single key light. Three r128
// sorts shadowed directional lights first, in scene order. Only the playroom
// uses three directional lights with the second light's intensity set to zero.
(function toyInstallShadowShader76(){
 const c=THREE.ShaderChunk;
 const line='directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
 if(!c.lights_fragment_begin.includes(line))return;
 c.lights_fragment_begin=c.lights_fragment_begin.replace('DirectionalLightShadow directionalLightShadow;', 'DirectionalLightShadow directionalLightShadow; float toyVisibility76;').replace(line,`
 toyVisibility76=all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
 #if NUM_DIR_LIGHTS >= 2 && NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 0
  if(receiveShadow && all(equal(directionalLights[1].color,vec3(0.0)))){
   vec4 ts=vDirectionalShadowCoord[1];vec3 tc=ts.xyz/ts.w;tc.z+=directionalLightShadows[1].shadowBias;
   if(tc.x>=0.0&&tc.x<=1.0&&tc.y>=0.0&&tc.y<=1.0&&tc.z>=0.0&&tc.z<=1.0){
    vec2 h=vec2(2.4)/directionalLightShadows[1].shadowMapSize;
    float baked=.25*(texture2DCompare(directionalShadowMap[1],tc.xy+vec2(-h.x,-h.y),tc.z)+texture2DCompare(directionalShadowMap[1],tc.xy+vec2(h.x,-h.y),tc.z)+texture2DCompare(directionalShadowMap[1],tc.xy+vec2(-h.x,h.y),tc.z)+texture2DCompare(directionalShadowMap[1],tc.xy+h,tc.z));
    toyVisibility76=min(toyVisibility76,baked);
   }
  }
 #endif
 directLight.color *= toyVisibility76;
 `);
})();
// Project the actual back-wall window along the golden-hour light ray.
// The same mask illuminates paint, wheels, the printed mat and furniture;
// it uses existing material lighting, not a floating floor decal or post-pass.
(function toyWindowProjection78(){
 const c=THREE.ShaderChunk;
 c.common+='\n#if NUM_DIR_LIGHTS == 3\nvarying vec3 toyWorld78;\n#endif\n';
 c.worldpos_vertex+=`
 #if NUM_DIR_LIGHTS == 3
  vec4 toyWp78=vec4(transformed,1.0);
  #ifdef USE_INSTANCING
   toyWp78=instanceMatrix*toyWp78;
  #endif
  toyWorld78=(modelMatrix*toyWp78).xyz;
 #endif
 `;
 const line='directLight.color *= toyVisibility76;';
 if(!c.lights_fragment_begin.includes(line))return;
 const before='RE_Direct( directLight, geometry, material, reflectedLight );';
 const p=c.lights_fragment_begin.indexOf(line),q=c.lights_fragment_begin.indexOf(before,p);
 if(q<0)return;
 c.lights_fragment_begin=c.lights_fragment_begin.slice(0,q)+`
 #if NUM_DIR_LIGHTS == 3 && UNROLLED_LOOP_INDEX == 0
  if(all(equal(directionalLights[1].color,vec3(0.0)))){
   float rayT78=max(0.0,(toyWorld78.z+72.1)/36.0);
   vec2 win78=vec2(toyWorld78.x-4.2*rayT78+7.0,toyWorld78.y+9.5*rayT78-14.7);
   float wx78=1.0-smoothstep(12.1,14.7,abs(win78.x));
   float wy78=1.0-smoothstep(8.0,10.2,abs(win78.y));
   float mullion78=mix(.63,1.0,smoothstep(.35,.95,abs(win78.x)))*mix(.63,1.0,smoothstep(.33,.90,abs(win78.y)));
   float sunWindow78=wx78*wy78*mullion78;
   directLight.color*=mix(vec3(.96,.91,.85),vec3(1.45,1.29,1.10),sunWindow78);
  }
 #endif
 `+c.lights_fragment_begin.slice(q);
})();


document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(50,1,0.8,400);
const hemi=new THREE.HemisphereLight(0xfff0dd,0x5a3a7a,0.6);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2e0,1.15);
sun.castShadow=true;sun.shadow.mapSize.set(HI()&&!MOBILE?2048:1024,HI()&&!MOBILE?2048:1024);sun.shadow.bias=-0.0016;sun.shadow.normalBias=.11;
const flashL=new THREE.PointLight(0xff9a47,0,10.5,2);scene.add(flashL);
let flashWant79=0;
function localFlash79(x,y,z,power){flashL.position.set(x,y,z);flashWant79=Math.max(flashWant79,Math.min(2.1,power));}
function localFlashStep79(dt){flashWant79*=Math.exp(-dt*5.6);flashL.intensity+=(flashWant79-flashL.intensity)*(1-Math.exp(-dt*18));if(flashL.intensity<.004&&flashWant79<.004)flashL.intensity=flashWant79=0}

// studio-like environment for reflections on paint, glass and chrome
function makeEnv(studio=false){const es=new THREE.Scene(),g=new THREE.SphereGeometry(50,32,16),p=g.attributes.position,cols=[];
  const top=new THREE.Color(studio?0x737992:0x56788f),hor=new THREE.Color(studio?0x545365:0xc9ae90),bot=new THREE.Color(studio?0x130c20:0x303d48);
  for(let i=0;i<p.count;i++){const y=p.getY(i)/50,c=y>0?hor.clone().lerp(top,Math.pow(y,.5)):hor.clone().lerp(bot,Math.pow(-y,.35));cols.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  es.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const lb=(x,y,z,w,h,c,k)=>{const mt=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});mt.color.multiplyScalar(k);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mt);m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
  if(studio){
    // Wide overhead diffuser and narrow shoulder reflections, baked once.
    lb(-14,38,12,44,26,0xfffcf8,3.4);
    lb(35,12,-20,32,9,0xcddfff,2.7);
    lb(-39,9,-14,34,6,0xe6eaff,2.2);
    lb(16,8,40,28,5,0xffffff,1.35);
  }else{
  // PATY forged enamel: broad key, narrow copper strip, cool rim and long edge.
  lb(0,45,5,44,18,0xfff9ef,3.85);lb(-38,16,22,30,6,0xffc892,3.35);lb(36,12,-24,27,6,0xc0e6ff,3.1);lb(10,8,44,36,3.5,0xf5fbff,1.85);
  }
  const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromScene(es,.02);pm.dispose();
  es.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
  return rt.texture}
const arenaEnv=makeEnv();
let studioEnv;
scene.environment=arenaEnv;
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const blobTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,4,32,32,32);
  gr.addColorStop(0,'rgba(0,0,0,.6)');gr.addColorStop(.6,'rgba(0,0,0,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const glowMat=col=>new THREE.SpriteMaterial({map:glowTex,color:col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
const GLOW={head:glowMat(0xb0a070),tail:glowMat(0xc02030),red:glowMat(0xff3020),lamp:glowMat(0xfff6dd)};
// Contact patches stay under each axle without extra shadow passes.
function carContact(id,hw,hl,wheels){
  const key='contact:'+id+':'+wheels[0].p.position.z;
  return cg(key,()=>{
    const c=document.createElement('canvas');c.width=128;c.height=256;
    const ctx=c.getContext('2d');
    ctx.translate(64,128);ctx.scale(128/(hw*2.9),256/(hl*2.6));
    const patch=(x,z,w,h,alpha)=>{
      ctx.save();ctx.translate(x,z);ctx.scale(w,h);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,'rgba(9,4,19,'+alpha+')');
      grad.addColorStop(.58,'rgba(9,4,19,'+(alpha*.68)+')');
      grad.addColorStop(1,'rgba(9,4,19,0)');
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
    };
    patch(0,0,hw*1.35,hl*1.26,.72);
    for(const w of wheels)patch(w.p.position.x,w.p.position.z,w.w*.94,w.r*.94,.86);
    return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false});
  });
}
const blobMat=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false});
Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:90});
scene.add(sun,sun.target);sun.shadow.radius=2.2;
// baked shadows: a second sun with a fixed frustum over the whole arena renders static map geometry (layer 5) once per arena; the moving sun only draws cars, props and animated parts
const sunS=new THREE.DirectionalLight(0xfff2e0,.7);sunS.castShadow=true;sunS.shadow.autoUpdate=false;sunS.shadow.mapSize.set(2048,2048);sunS.shadow.bias=-0.0008;sunS.shadow.normalBias=.2;sunS.shadow.radius=4.5;
sunS.shadow.camera.layers.set(5);cam.layers.enable(5);scene.add(sunS,sunS.target);const toyFill76=new THREE.DirectionalLight(0xb7c9ed,.256);toyFill76.position.set(-17,21,9);toyFill76.visible=false;scene.add(toyFill76);
cam.layers.enable(6);
const SUNK=.50; // share of direct light that comes from the baked sun
const henLightMap94=k=>k==='farm'||k==='mill'||k==='vine'||k==='bridge';
function henLightActive94(){return !!(mapGroups.farm?.visible||mapGroups.mill?.visible||mapGroups.vine?.visible||mapGroups.bridge?.visible)}
// True low, warm western sun; 26 degrees above the horizon. Static and
// live casters must use exactly this direction, including cinematic replay.
const henSunDir94=new THREE.Vector3(-18,22,-42).normalize(),henSunRight94=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),henSunDir94).normalize();
const henSunUp94=new THREE.Vector3().crossVectors(henSunDir94,henSunRight94).normalize(),henSunFocus94=new THREE.Vector3();
function henShadowFocus94(x,y,z){
 const sh=sun.shadow,c=sh.camera,dx=(c.right-c.left)/sh.mapSize.x,dy=(c.top-c.bottom)/sh.mapSize.y;
 const f=henSunFocus94.set(x,y,z),u=f.dot(henSunRight94),v=f.dot(henSunUp94);
 f.addScaledVector(henSunRight94,Math.round(u/dx)*dx-u).addScaledVector(henSunUp94,Math.round(v/dy)*dy-v);
 sun.target.position.copy(f);sun.position.copy(f).addScaledVector(henSunDir94,42)
}
// maps whose decor reaches far out (city around, ground below): bake only the playing area so the shadow map keeps its detail
const BAKER={bridge:[0,0,65],ztown:[0,0,66],vine:[0,0,57],farm:[0,0,57],mill:[0,-1,57],moon:[0,0,30],build:[0,-1,30],market:[0,3,31],garage:[0,4,33]};
function bakeShadows(){let g=Object.values(mapGroups).find(o=>o.visible);
  if(g===mapGroups.toys){
   // Static room coordinates never scale with the arena. Only this light's
   // layer-6 camera can render them; no tabletop/vehicle can enter its depth map.
   bakeCam.layers.set(6);const cx=0,cy=-7,cz=-10,R=88;
   sunS.target.position.set(cx,cy,cz);sunS.position.copy(sunS.target.position).addScaledVector(toySunDir74,125);
   sunS.target.updateMatrixWorld();sunS.updateMatrixWorld();sunS.shadow.camera.layers.set(6);
   Object.assign(sunS.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:285});
   sunS.shadow.bias=-.00075;sunS.shadow.normalBias=.19;sunS.shadow.radius=2.4;
   sunS.shadow.camera.updateProjectionMatrix();sunS.shadow.needsUpdate=true;return
  }
  bakeCam.layers.set(5);sunS.shadow.camera.layers.set(5);sunS.shadow.bias=-.0008;sunS.shadow.normalBias=.2;sunS.shadow.radius=4.5;
try{if(!g)g=[field,bombArena,show].find(o=>o&&o.visible)}catch(e){}let cx=0,cz=0,R=30;
  const bk=g&&BAKER[Object.keys(mapGroups).find(k=>mapGroups[k]===g)];if(bk){[cx,cz,R]=bk}else if(g){const b=new THREE.Box3().setFromObject(g),lo=-48,hi=48;const x0=Math.max(lo,b.min.x),x1=Math.min(hi,b.max.x),z0=Math.max(lo,b.min.z),z1=Math.min(hi,b.max.z);if(x1>x0&&z1>z0){cx=(x0+x1)/2;cz=(z0+z1)/2;R=Math.max(12,Math.hypot(x1-x0,z1-z0)/2+2)}}
  const hen=henLightActive94(),d=hen?henSunDir94:(show.visible?new THREE.Vector3(14,10,-16):new THREE.Vector3(-17,21,9)).normalize(),dist=hen?140:70;
  if(hen){sunS.shadow.bias=-.00045;sunS.shadow.normalBias=.12;sunS.shadow.radius=3.0}
  sunS.position.set(cx+d.x*dist,d.y*dist,cz+d.z*dist);sunS.target.position.set(cx,0,cz);sunS.target.updateMatrixWorld();sunS.updateMatrixWorld();
  Object.assign(sunS.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:5,far:hen?300:140+R});sunS.shadow.camera.updateProjectionMatrix();sunS.shadow.needsUpdate=true}

const GC={};const cg=(k,f)=>GC[k]||(GC[k]=f());
const box=(w,h,d)=>cg(`b${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d));
const cyl=(r1,r2,h,n)=>cg(`c${r1},${r2},${h},${n}`,()=>new THREE.CylinderGeometry(r1,r2,h,n||10));
const std=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.05,flatShading:true,envMapIntensity:.6},o||{}));
const MAT={tyre:std(0x1a1a1f,{roughness:.92,flatShading:false,envMapIntensity:.3}),side:std(0x26262d,{roughness:.8}),rim:std(0xd0d8e8,{metalness:.9,roughness:.3,envMapIntensity:1}),
  glass:std(0x060b13,{roughness:.19,metalness:.32,envMapIntensity:.74,transparent:true,opacity:.51,flatShading:false}),
  dark:std(0x2a2a33,{roughness:.7}),barrel:std(0x8a93a3,{metalness:.85,roughness:.32,envMapIntensity:.9}),chrome:std(0xd6e2ff,{metalness:1,roughness:.18,envMapIntensity:.95}),white:std(0xffffff,{roughness:.35}),black:std(0x0c0c10,{roughness:.6}),plate:new THREE.MeshStandardMaterial({roughness:.4}),
  head:new THREE.MeshBasicMaterial({color:0xfff4b8}),tail:new THREE.MeshBasicMaterial({color:0xff2a3a}),
  steel:std(0x8a9099,{metalness:.85,roughness:.35}),inner:std(0x3b3540,{roughness:.85}),seat:std(0x1f1d24,{roughness:.75}),lens:std(0xffffff,{metalness:.2,roughness:.05,transparent:true,opacity:.35,envMapIntensity:1.5}),amber:new THREE.MeshBasicMaterial({color:0xffa630})};

MAT.plate.map=canvasTexLazy();
// The lathe UV runs from one bead to the other. The central 50% is
// the contact patch. Offset blocks leave four continuous water channels.
function tyreMaterial(off){
  const c=document.createElement('canvas');c.width=1024;c.height=128;
  const x=c.getContext('2d');
  x.fillStyle='#222226';x.fillRect(0,0,1024,128);
  x.fillStyle='#101014';x.fillRect(0,30,1024,68);
  for(const s of [-1,1]){
    for(const d of [38,42,55])x.fillRect(0,64+s*d,1024,1);
    const step=off?32:16;
    for(let i=-1;i<=1024/step;i++){
      const u=i*step+(s<0?step*.5:0);
      for(const [a,b,p] of (off?[[0,14,0],[16,38,12]]:[[0,8,0],[10,20,4],[22,34,8]])){
        const v=64+s*a,w=64+s*b,d=u+p,m=off?6:3;
        x.fillStyle=off?'#2a2a2c':'#26262a';
        x.beginPath();x.moveTo(d,v);x.lineTo(d+step-m,v);x.lineTo(d+step,w);x.lineTo(d+m,w);x.closePath();x.fill();
        x.fillStyle='#1a1a1e';x.fillRect(d+3,64+s*(a+4),step*.58,1);
      }
    }
  }
  const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({roughness:.88,envMapIntensity:.22,map,bumpMap:map,bumpScale:off?.039:.021});
}
MAT.tyreT=tyreMaterial(false);
MAT.tyreAT=tyreMaterial(true);
MAT.rimOff=std(0x7c8494,{metalness:.8,roughness:.34,envMapIntensity:.95});MAT.barrelOff=std(0x4f5664,{metalness:.7,roughness:.4});MAT.caliper=std(0xe0283c,{roughness:.4});
function canvasTexLazy(label='PC 2026'){const c=document.createElement('canvas');c.width=128;c.height=40;const x=c.getContext('2d');x.fillStyle='#f4f4f0';x.fillRect(0,0,128,40);
  x.fillStyle='#2f5bd8';x.fillRect(0,0,16,40);x.fillStyle='#ffd23f';x.fillRect(4,24,8,8);x.strokeStyle='#222';x.lineWidth=3;x.strokeRect(1.5,1.5,125,37);
  x.fillStyle='#16161c';x.font='bold 26px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(label,72,21);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
// side profile [ [along, up], ... ] extruded across the width
function prof(key,pts,w,bev){bev=bev==null?.06:bev;return cg('p'+key,()=>{
  const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));
  const d=w-bev*2,g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:1});
  g.rotateY(-Math.PI/2);g.translate(d/2,0,0);return g})}

// Lofted car shell. Station: [z, bottom, halfWidth, beltY, roofHalfWidth, roofY, sideGlass, topGlass] (flags are for the span to the next station)
// creased normals: smooth across gentle bends, keep hard edges (belt line, roof edge) crisp
const crease=(arr,cosT)=>{const n=arr.length/9,fn=new Float32Array(n*3),grp=new Map(),out=new Float32Array(arr.length);
  for(let t=0;t<n;t++){const o=t*9,ax=arr[o],ay=arr[o+1],az=arr[o+2],ux=arr[o+3]-ax,uy=arr[o+4]-ay,uz=arr[o+5]-az,vx=arr[o+6]-ax,vy=arr[o+7]-ay,vz=arr[o+8]-az;
    fn[t*3]=uy*vz-uz*vy;fn[t*3+1]=uz*vx-ux*vz;fn[t*3+2]=ux*vy-uy*vx;
    for(let c=0;c<3;c++){const k=arr[o+c*3].toFixed(4)+','+arr[o+c*3+1].toFixed(4)+','+arr[o+c*3+2].toFixed(4);let L=grp.get(k);if(!L)grp.set(k,L=[]);L.push(t)}}
  const nl=t=>Math.hypot(fn[t*3],fn[t*3+1],fn[t*3+2])||1;
  for(let t=0;t<n;t++){const o=t*9,l0=nl(t);for(let c=0;c<3;c++){const k=arr[o+c*3].toFixed(4)+','+arr[o+c*3+1].toFixed(4)+','+arr[o+c*3+2].toFixed(4);let x=0,y=0,z=0;
    for(const u of grp.get(k)){const d=(fn[t*3]*fn[u*3]+fn[t*3+1]*fn[u*3+1]+fn[t*3+2]*fn[u*3+2])/(l0*nl(u));if(d>=cosT){x+=fn[u*3];y+=fn[u*3+1];z+=fn[u*3+2]}}
    const l=Math.hypot(x,y,z)||1;out[o+c*3]=x/l;out[o+c*3+1]=y/l;out[o+c*3+2]=z/l}}return out};
// Normalized heights above the rocker and their offsets from nominal half-width.
const sedanSections=[[1,0],[.87,.018],[.80,.016],[.74,-.004],[.52,.005],[.397,.002],[.295,-.014],[.12,-.024],[0,-.021]];
function sedanWidth(y,top){
  const u=clamp((y-.295)/(top-.295),0,1);
  for(let i=1;i<sedanSections.length;i++){
    const [a,x]=sedanSections[i-1],[b,k]=sedanSections[i];
    if(u>=b)return .865+x+(k-x)*(a-u)/(a-b);
  }
  return .844;
}
function loft(st0,arch,sedan=false){
  let st=st0;
  if(arch&&arch.length){st=[];for(let j=0;j<st0.length-1;j++){const A=st0[j],Bs=st0[j+1],n=Math.max(1,Math.ceil(Math.abs(A[0]-Bs[0])/.05));
      for(let k=0;k<n;k++){const t=k/n;st.push([0,1,2,3,4,5].map(i=>A[i]+(Bs[i]-A[i])*t).concat([A[6],A[7]]))}}
    st.push(st0[st0.length-1].slice());
    for(const a of arch){const R=a.r+.06,F=R+.07;
      // fender bulge: where the body is lower than the wheel arch, lift the shoulder over the wheel (like real wheel arches)
      for(const s of st){const dz=s[0]-a.z;if(Math.abs(dz)>=F)continue;const need=a.r+Math.sqrt(F*F-dz*dz)+.03;if(s[3]<need&&!s[6])s[3]=need}
      // wheel well: only the side of the body is cut up over the wheel; the underbody stays, so the well is a closed pocket of the same skin
      for(const s of st){const dz=s[0]-a.z;if(Math.abs(dz)>=R)continue;const h=Math.min(a.r+Math.sqrt(R*R-dz*dz),s[3]-.14);s[8]=Math.max(s[8]||0,h);s[9]=Math.min(s[9]==null?9:s[9],a.x-a.w/2-.05)}}}
  const half=s=>{const [z,b,w,belt,rw,r]=s,p6y=Math.max(belt+.02,r-.05);
    const sb=s[8]!=null?Math.max(s[8],b+.07):b+.07,wi=s[9]!=null?Math.max(.1,Math.min(s[9],w)):w;
    const floor=sedan&&z> -1.279&&z<.811?Math.max(.451,sb+.015):r;
    const flank=sedan?sedanSections.slice(1).map(([t,d])=>[w+d*Math.min(1,(belt-.05-sb)*2.1),sb+t*(belt-.05-sb)]):[[w,sb]];
    return [[0,floor],[rw*.86,floor],[rw,p6y],[Math.max(rw+.01,Math.min(w*.9,rw+.05)),belt+.015],[w*.965,belt],[w,belt-.05],...flank,[wi,sb],[wi,b+.07],[Math.min(w*.9,wi-.02),b],[0,b]]};
  const HN=sedan?9+sedanSections.length:11,NH=2*(HN-1),ring0=s=>{const h=half(s),R=h.slice();for(let i=HN-2;i>=1;i--)R.push([-h[i][0],h[i][1]]);return R};
  // one solid skin: corners of the profile are rounded (corner cutting), so the shell reads as one piece, not flat panels
  const CH=.2,ring=s=>{const R=ring0(s),o=[];for(let k=0;k<NH;k++){const p=R[k],q=R[(k+1)%NH];o.push([p[0]+(q[0]-p[0])*CH,p[1]+(q[1]-p[1])*CH],[p[0]+(q[0]-p[0])*(1-CH),p[1]+(q[1]-p[1])*(1-CH)])}return o};
  // rounded nose and tail: the last few cm of each end curve inward and close the shell
  {const RR=.05,z0=st[0][0],z1=st[st.length-1][0],sF=Math.sign(z0-z1)||1;
    st=st.filter((s,i)=>i===0||i===st.length-1||(Math.abs(s[0]-z0)>=RR-1e-6&&Math.abs(s[0]-z1)>=RR-1e-6));
    st[0]=st[0].slice();st[0][0]=z0-sF*RR;const e=st.length-1;st[e]=st[e].slice();st[e][0]=z1+sF*RR}
  const S2=[],rings=[];{const ext=(s,dir,rev)=>{const R=ring(s),xs=R.map(p=>Math.abs(p[0])),ys=R.map(p=>p[1]),hw=Math.max(...xs)||1,y0=Math.min(...ys),y1=Math.max(...ys),cy=(y0+y1)/2,hh=(y1-y0)/2||1,out=[];
      for(const th of [Math.PI/8,Math.PI/4,3*Math.PI/8]){const dz=.05*Math.sin(th),ins=.05*(1-Math.cos(th));
        out.push([[s[0]+dir*dz].concat(s.slice(1,6),[0,0]),R.map(p=>[p[0]*(1-ins/hw),cy+(p[1]-cy)*(1-ins/hh)])])}
      return rev?out.reverse():out};
    const sF=Math.sign(st[0][0]-st[st.length-1][0])||1;
    for(const [m,r] of ext(st[0],sF,true)){S2.push(m);rings.push(r)}
    for(const s of st){S2.push(s);rings.push(ring(s))}
    for(const [m,r] of ext(st[st.length-1],-sF,false)){S2.push(m);rings.push(r)}}
  st=S2;
  const N=NH*2,buf={paint:[],glass:[],cap:[],trim:[],well:[]};
  const gO=(j,k)=>{k=(k+NH)%NH;return ((k===2||k===NH-3)&&st[j][6])||((k===0||k===NH-1)&&st[j][7])};
  const wO=k=>{k=(k+NH)%NH;const edge=HN-5;return k===edge||k===edge+1||k===NH-1-edge||k===NH-2-edge},wS=(j,m)=>{if(st[j][8]==null&&(!st[j+1]||st[j+1][8]==null))return false;m=(m+N)%N;const e=m>>1;return m%2?(wO(e)&&wO(e+1)):wO(e)};
  const gS=(j,m)=>{m=(m+N)%N;const e=m>>1;return m%2?(gO(j,e)&&gO(j,e+1)):gO(j,e)};
  const tri=(arr,a,b,c,mid)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3;
    if(nx*cx+ny*(cy-mid)<0)arr.push(...a,...c,...b);else arr.push(...a,...b,...c)};
  // one consistent winding for the whole shell
  const FL=(()=>{const j=st.length>>1,A=rings[j],Bq=rings[j+1],a=[A[0][0],A[0][1],st[j][0]],b=[A[1][0],A[1][1],st[j][0]],c=[Bq[1][0],Bq[1][1],st[j+1][0]];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];return (uz*vx-ux*vz)<0})();
  for(let j=0;j<st.length-1;j++){const A=rings[j],Bq=rings[j+1],za=st[j][0],zb=st[j+1][0];
    for(let k=0;k<N;k++){const k2=(k+1)%N,arr=gS(j,k)?buf.glass:wS(j,k)?buf.well:buf.paint;
      const a=[A[k][0],A[k][1],za],b=[A[k2][0],A[k2][1],za],c=[Bq[k2][0],Bq[k2][1],zb],d=[Bq[k][0],Bq[k][1],zb];
      const T=(p,q,r)=>FL?arr.push(...p,...r,...q):arr.push(...p,...q,...r);
      if(a[0]+b[0]+c[0]+d[0]<0){T(a,b,d);T(b,c,d)}else{T(a,b,c);T(a,c,d)}}}
  // rubber window frames: a thin dark strip along every edge where glass meets paint
  {const isG=(j,k)=>j>=0&&j<st.length-1&&gS(j,k);
   const P3=(j,k)=>{const r=rings[j][(k+N)%N];return [r[0],r[1],st[j][0]]},L=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t],D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])||1,FW=.04;
   const strip=(p,q,q2,p2,mid)=>{const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=p2[0]-p[0],vy=p2[1]-p[1],vz=p2[2]-p[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
     const cx=(p[0]+q[0])/2,cy=(p[1]+q[1])/2;if(nx*cx+ny*(cy-mid)<0){nx=-nx;ny=-ny;nz=-nz}const o=v=>[v[0]+nx*.007,v[1]+ny*.007,v[2]+nz*.007];
     tri(buf.trim,o(p),o(q),o(q2),mid);tri(buf.trim,o(p),o(q2),o(p2),mid)};
   for(let j=0;j<st.length-1;j++){const mid=(st[j][1]+st[j][5])/2;for(let k=0;k<N;k++){if(!isG(j,k))continue;const a=P3(j,k),b=P3(j,k+1),c=P3(j+1,k+1),d=P3(j+1,k);
     if(!isG(j,k-1)){const t=Math.min(.45,FW/D(a,b));strip(a,d,L(d,c,t),L(a,b,t),mid)}
     if(!isG(j,k+1)){const t=Math.min(.45,FW/D(a,b));strip(b,c,L(c,d,t),L(b,a,t),mid)}
     if(!isG(j-1,k)){const t=Math.min(1,FW/D(a,d));strip(a,b,L(b,c,t),L(a,d,t),mid)}
     if(!isG(j+1,k)){const t=Math.min(1,FW/D(a,d));strip(d,c,L(c,b,t),L(d,a,t),mid)}}}}
  // end caps are part of the same paint skin (closed, watertight)
  for(const [j,jn] of [[0,1],[st.length-1,st.length-2]]){const A=rings[j],z=st[j][0],out=Math.sign(z-st[jn][0]),ys=A.map(p=>p[1]),cy=(Math.min(...ys)+Math.max(...ys))/2;
    for(let k=0;k<N;k++){const k2=(k+1)%N,a=[0,cy,z],b=[A[k][0],A[k][1],z],c=[A[k2][0],A[k2][1],z];
      const nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(nz*out<0)buf.paint.push(...a,...c,...b);else buf.paint.push(...a,...b,...c)}}
  const mk=(arr,smooth)=>{const g=new THREE.BufferGeometry();
    if(smooth===2){g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.setAttribute('normal',new THREE.BufferAttribute(crease(arr,Math.cos(.62)),3));return g}
    if(smooth){const map=new Map(),pos=[],idx=[];for(let i=0;i<arr.length;i+=3){const k=arr[i].toFixed(4)+','+arr[i+1].toFixed(4)+','+arr[i+2].toFixed(4);
        let v=map.get(k);if(v===undefined){v=pos.length/3;map.set(k,v);pos.push(arr[i],arr[i+1],arr[i+2])}idx.push(v)}
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx)}
    else g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));
    g.computeVertexNormals();return g};
  return {paint:mk(buf.paint,2),glass:mk(buf.glass,2),dark:null,trim:mk(buf.trim,0),well:buf.well.length?mk(buf.well,2):null}}
const SKIN=[0xf1c27d,0xe0ac69,0xc68642,0x8d5524,0xffdbac];
function makeDriver(col){const g=new THREE.Group(),SU=new THREE.Color(0x24243a),AC=new THREE.Color(col),DK=MAT.dark.color,BK=MAT.black.color,SK=new THREE.Color(pick(SKIN)),WH=new THREE.Color(0xffffff),dm=vcMat('drv',{roughness:.5});
  // body, head and arms are each one vertex-coloured mesh: 5 draw calls per driver instead of 11
  g.add(new THREE.Mesh(vcMerge([[box(.3,.34,.2),SU,M4(0,.17,0)],[box(.31,.06,.21),AC,M4(0,.26,0)],[box(.28,.1,.36),DK,M4(0,.04,.2)]]),dm));
  const neck=new THREE.Group();neck.position.y=.36;g.add(neck);
  neck.add(new THREE.Mesh(vcMerge([[new THREE.SphereGeometry(.1,10,8),SK,M4(0,.08,0)],[new THREE.SphereGeometry(.118,12,8,0,Math.PI*2,0,Math.PI*.6),WH,M4(0,.09,0)],[box(.04,.02,.24),AC,M4(0,.205,0)]]),dm));
  const visor=new THREE.Mesh(box(.16,.055,.03),MAT.glass);visor.position.set(0,.08,.1);neck.add(visor);
  const arms=[];for(const sx of [-1,1]){const a=new THREE.Group();a.position.set(.15*sx,.3,0);g.add(a);a.add(new THREE.Mesh(cg('drvArm',()=>vcMerge([[box(.07,.07,.32),SU,M4(0,0,.15)],[box(.07,.07,.07),BK,M4(0,0,.32)]])),dm));a.rotation.x=.45;arms.push(a)}
  // parachute for when the driver gets ejected
  const chute=new THREE.Group();chute.visible=false;g.add(chute);
  const can=new THREE.Mesh(new THREE.SphereGeometry(.9,12,6,0,Math.PI*2,0,Math.PI*.45),new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));can.position.y=1.5;chute.add(can);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,l=new THREE.Mesh(cyl(.006,.006,1.4,3),MAT.white);l.position.set(Math.sin(a)*.35,.95,Math.cos(a)*.35);l.rotation.set(Math.cos(a)*.45,0,-Math.sin(a)*.45);chute.add(l)}
  return {g,neck,arms,chute}}
// merge simple geometries (with transforms) into one, so a wheel costs only a few draw calls
function mergeG(parts){const pos=[],nor=[],uv=[];for(const [g0,m] of parts){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m)g.applyMatrix4(m);
    const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv?g.attributes.uv.array:null;for(let i=0;i<P.length;i++){pos.push(P[i]);nor.push(N[i])}
    for(let i=0;i<P.length/3;i++){uv.push(U?U[i*2]:0,U?U[i*2+1]:0)}}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));out.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return out}
// merge parts that differ only in colour into one mesh with vertex colours (one draw call instead of several)
function vcMerge(parts){const g=mergeG(parts.map(p=>[p[0],p[2]||null])),C=new Float32Array(g.attributes.position.count*3);let o=0;
  for(const [g0,col] of parts){const n=g0.index?g0.index.count:g0.attributes.position.count;for(let i=0;i<n;i++){C[o++]=col.r;C[o++]=col.g;C[o++]=col.b}}
  g.setAttribute('color',new THREE.BufferAttribute(C,3));return g}
const VCM={};const vcMat=(k,o)=>VCM[k]||(VCM[k]=std(0xffffff,Object.assign({vertexColors:true,flatShading:false},o)));
// merge a group's direct static child meshes by material: far fewer draw calls
const SHADOWM=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
// cartoon silhouette: the car's merged body drawn once more, pushed out along normals, back faces only
const OUTLINEM=new THREE.MeshBasicMaterial({color:0x160b26,side:THREE.BackSide,fog:true,polygonOffset:true,polygonOffsetFactor:6,polygonOffsetUnits:6});
OUTLINEM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normalize(normal)*.02;')};
// Small shared, mipmapped linear material atlas. No sRGB conversion for physical data.
function pbrTile101(data,n){
 const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
function scratchTile101(){return cg('pbrScratch101',()=>{
 const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),R=surfaceSeed('impact-scratches101');x.fillStyle='#000';x.fillRect(0,0,n,n);
 // Scuffed clear coat under individual tapered primer/metal scratches.
 for(let j=0;j<13;j++){const a=14+R()*40,b=12+R()*104,len=28+R()*52,k=(R()-.5)*12;
  x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+len*.5,b+k*.35,a+len,b+k);x.lineWidth=2.2+R()*2.2;x.strokeStyle='rgb(75,75,75)';x.stroke();
  x.beginPath();x.moveTo(a+4,b);x.quadraticCurveTo(a+len*.5,b+k*.35,a+len-3,b+k);x.lineWidth=.85+R()*1.25;x.strokeStyle=j%3?'rgb(205,205,205)':'rgb(247,247,247)';x.stroke()
 }
 const d=x.getImageData(0,0,n,n).data;return pbrTile101(d,n)
})}
function scarSnapshot101(v){const U=v?.paint?.userData.scar101;return U?U.value.flatMap(q=>q.toArray()):null}
function scarRestore101(v,a){const U=v?.paint?.userData.scar101;if(U)U.value.forEach((q,i)=>a?q.fromArray(a,i*4):q.set(0,0,0,0))}
function scarImpact101(c,lx,lz,imp){const U=c.v.paint?.userData.scar101;if(!U)return;
 const r=Math.hypot(lx,lz)||1, a=U.value;
 // A second impact on the same panel reinforces the existing scar instead of flickering.
 const i=a.findIndex(q=>q.w>0&&Math.hypot(q.x-lx,q.y-lz)<.38);
 if(i>=0){a[i].w=Math.min(1,a[i].w+Math.max(.15,(imp-9)*.055));return}
 a[1].copy(a[0]);a[0].set(lx,lz,Math.atan2(lz/r,lx/r),Math.min(1,.48+(imp-9)*.06))
}
const scarGLSL101=`
 float scar101=0.;
 for(int j=0;j<2;j++){
  vec4 hit=scarHits101[j];
  if(hit.w>0.){
   vec2 p=lp.xz-hit.xy;vec2 tangent=vec2(-sin(hit.z),cos(hit.z));
   float u=dot(p,tangent)*.83+.5, v=(lp.y-.23)*1.48;
   float local=(1.-smoothstep(.42,.88,length(p)))*smoothstep(.1,.30,abs(ln.x)+abs(ln.z));
   if(local>.01&&u>0.&&u<1.&&v>0.&&v<1.)scar101=max(scar101,texture2D(scarAtlas101,vec2(u,v)).r*local*hit.w);
  }
 }
 float primer101=smoothstep(.22,.72,scar101);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-scar101*.17),vec3(.39,.405,.42),primer101*.77);
`;
// soft rim light so cars pop off the ground
function rimify(m,k){const rimU={value:k},L={uLiv:{value:0},uB:{value:new THREE.Vector4(0,1,1,1)},uLc:{value:new THREE.Color(0xffffff)}};m.userData.rimU=rimU;m.userData.L=L;const scars={value:[new THREE.Vector4(0,0,0,0),new THREE.Vector4(0,0,0,0)]};m.userData.scar101=scars;
  m.onBeforeCompile=sh=>{sh.uniforms.rimK=rimU;Object.assign(sh.uniforms,L);sh.uniforms.scarHits101=scars;sh.uniforms.scarAtlas101={value:scratchTile101()};
    sh.vertexShader='varying vec3 vLp;varying vec3 vLn;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLp=position;vLn=normal;');
    sh.fragmentShader='uniform vec4 scarHits101[2];uniform sampler2D scarAtlas101;uniform float rimK;uniform float uLiv;uniform vec4 uB;uniform vec3 uLc;varying vec3 vLp;varying vec3 vLn;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+LIV_GLSL+scarGLSL101).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.86,clamp(scar101*1.1,0.,1.));').replace('#include <emissivemap_fragment>',
  '#include <emissivemap_fragment>\n float rimF=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=mix(vec3(1.,.93,.85),diffuseColor.rgb,.6)*rimF*rimK;')};
  m.customProgramCacheKey=()=>'rimL-scar101';return m}
const LIV_GLSL=`
 vec3 lp=vLp,ln=normalize(vLn);float hh=(lp.y-uB.x)/max(.01,uB.y-uB.x),zz=lp.z/max(.1,uB.z),sd=step(.55,abs(ln.x)),lm=0.;vec3 lc=uLc;
 if(uLiv>.5&&uLiv<1.5){float ax=abs(lp.x);lm=step(.07,ax)*step(ax,.2)*step(.3,ln.y+abs(ln.z));}
 else if(uLiv>1.5&&uLiv<2.5){lm=step(.66,hh);}
 else if(uLiv>2.5&&uLiv<3.5){float tip=.75-(.5+.5*sin(hh*26.+1.3))*(.55+.45*sin(hh*9.+.4))*1.25;lm=sd*step(.1,hh)*step(hh,.8)*step(tip,zz);lc=mix(vec3(1.,.15,.02),vec3(1.,.9,.2),smoothstep(tip,tip+.9,zz));}
 else if(uLiv>3.5&&uLiv<4.5){vec2 q=floor(vec2(lp.z,lp.y)*7.);lm=sd*step(.1,hh)*step(hh,.36);lc=mix(vec3(.06),vec3(.96),mod(q.x+q.y,2.));}
 else if(uLiv>4.5){float d=length(vec2(lp.z+uB.z*.05,(hh-.48)*(uB.y-uB.x)));lm=sd*max(step(d,.25),step(abs(hh-.74),.018));lc=d<.2?vec3(.97):vec3(.06);}
 diffuseColor.rgb=mix(diffuseColor.rgb,lc,lm);`;
const CANON={};
function mergeStatic(g){const by=new Map();g.updateMatrix();
  for(const o of g.children.slice()){if(!o.isMesh||Array.isArray(o.material)||o.children.length||o.userData.keep||o.isInstancedMesh||o.isSkinnedMesh||o.material.vertexColors||o.material.isShaderMaterial)continue;
    const ga=o.geometry.attributes;if(!ga||!ga.position||!ga.normal||ga.color||o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length)continue;
    const k=o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow+'|'+o.renderOrder+'|'+(o.userData.shell?1:0);if(!by.has(k))by.set(k,[]);by.get(k).push(o)}
  for(const list of by.values()){if(list.length<2)continue;const parts=list.map(o=>{o.updateMatrix();return [o.geometry,o.matrix]});
    const m=new THREE.Mesh(mergeG(parts),list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.renderOrder=list[0].renderOrder;if(list[0].userData.shell)m.userData.shell=1;
    for(const o of list)g.remove(o);g.add(m)}}
const M4=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x||0,y||0,z||0),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(sx||1,sy||1,sz||1));
// .108: profile-aware index-only fallback for tuned bot rims. The
// handcrafted original meshes and their attributes are never changed.
// Metadata records only the order of the already merged parts.
const wheelPlan108=new WeakMap();
function mergeWheel108(parts){
 const result=mergeG(parts),plan=[];let start=0;
 for(const [g] of parts){
  const count=g.index?.count||g.attributes.position.count;
  const n=g.type==='LatheGeometry'?g.parameters?.segments:0;
  const rows=g.type==='LatheGeometry'?g.parameters?.points?.length:0;
  const lathe=n>0&&rows>=2&&count===n*(rows-1)*6&&g.attributes.position.count===(n+1)*rows;
  // Cylinder/circle parts here are the rim's tiny decorative bolt bodies/caps.
  plan.push({start,count,n:lathe?n:0,rows:lathe?rows:0,micro:g.type==='CylinderGeometry'||g.type==='CircleGeometry'});
  start+=count
 }
 if(start===result.attributes.position.count)wheelPlan108.set(result,plan);
 return result
}
function mergeWheelColors108(parts){
 const result=vcMerge(parts),plan=[];let start=0;
 for(const [g] of parts){
  const count=g.index?.count||g.attributes.position.count,sub=wheelPlan108.get(g);
  if(sub)for(const r of sub)plan.push({...r,start:start+r.start});
  else plan.push({start,count,n:0,rows:0,micro:false});
  start+=count
 }
 if(start===result.attributes.position.count)wheelPlan108.set(result,plan);
 return result
}
const wheelVC=(rim,dark,cap,off,pc,hardware,shelby=false,brake)=>cg('wvc'+Number(shelby)+rim.uuid+dark.uuid+(cap?cap.uuid:'')+(off?1:0)+(cap?pc.getHexString():'')+(brake?brake.uuid:''),()=>mergeWheelColors108([
  [rim,shelby?new THREE.Color(0xb7bdc7):(off?MAT.rimOff:MAT.rim).color],
  [dark,new THREE.Color(0x080a0e)],[hardware,new THREE.Color(shelby?0x424450:0x555962)],
  // Use a satin steel tone for the braking surface, independent of rim paint.
  ...(brake?[[brake,new THREE.Color(0xa7adb7)]]:[]),...(cap?[[cap,pc]]:[])
]));
const rimRadius=(r,st)=>r*(st==='shelby'?.745:st==='amg'?.792:st==='classic'?.675:st==='off'?.57:st==='steel'?.591:st==='retro'?.635:st==='mesh'?.675:.738);
// All axial dimensions are fractions of the tyre half-width. Only the
// outward face needs detailed spokes. The opposite wheel mirrors this mesh.
function rimGeo(r,w,style,fit){return cg('alloy4:'+r+':'+w+':'+style+':'+fit,()=>{
  const R=rimRadius(r,fit),h=w/2,paint=[],shadow=[],metal=[],brake=[],TAU=2*Math.PI;
  const deep=style==='rim_deep',rugged=style==='off'||style==='rim_off';
  const turn=(parts,profile,n=36)=>{
    const g=new THREE.LatheGeometry(profile.map(([u,x])=>new THREE.Vector2(u*R,x*h)),n);
    g.rotateZ(-Math.PI/2);parts.push([g,null]);
  };
  turn(shadow,[[.99,-.92],[.99,.91],[.92,.91],[.915,-.86],[0,-.86]]);
  turn(shadow,[[.996,-.9],[0,-.9]].reverse());
  turn(paint,[[1.008,.78],[1.008,.926],[.984,.94],[.948,.94],[.921,.902],[.91,deep?.53:.79]]);
  if(deep)turn(metal,[[.917,.86],[.891,.54],[.84,.49]]);
  turn(brake,[[.3,.205],[.745,.205],[.754,.24],[.725,.272],[.34,.272],[.3,.235]],32);
  turn(shadow,[[.27,.15],[.27,.51],[.23,.54]],20);
  turn(paint,[[.285,.41],[.283,.59],[.232,.677],[.106,.677],[.09,.635]],24);
  turn(metal,[[.11,.65],[.105,.697],[.085,.71],[0,.71]],16);
  turn(shadow,[[.073,.711],[0,.711]],14);
  function bolts(parts,count,u,x,size){
    const bolt=new THREE.CylinderGeometry(size*R,size*R,h*.04,6,1,true);
    const top=new THREE.CircleGeometry(size*R,6);
    for(let i=0;i<count;i++){
      const a=i*TAU/count,y=R*u*Math.cos(a),z=R*u*Math.sin(a);
      parts.push([bolt,M4(x*h,y,z,0,0,-Math.PI/2)],[top,M4((x+.02)*h,y,z,0,Math.PI/2)]);
    }
  }
  bolts(shadow,5,.178,.68,.042);bolts(metal,5,.178,.705,.025);
  if(rugged)bolts(metal,12,.954,.947,.031);
  // Loft tapered, chamfered sections along a swept centreline.
  function blade(angle,sections){
    const pos=[],idx=[];
    sections.forEach(([u,shift,b,x],i)=>{
      const a=angle+shift,c=Math.cos(a),s=Math.sin(a);
      for(const [k,d] of [[-.7,0],[.7,0],[1,.043],[.87,.15],[-.87,.15],[-1,.043]]){
        pos.push(h*(x-d),R*(u*c-k*b*s),R*(u*s+k*b*c));
      }
      if(i)for(let j=0;j<6;j++){
        const a=(i-1)*6+j,b=(i-1)*6+(j+1)%6;
        idx.push(a,a+6,b,b,a+6,b+6);
      }
    });
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();paint.push([g,null]);
  }
  const n=({shelby:5,carrera:5,amg:5,classic:8,mesh:15,steel:10,retro:5,off:6,rim_off:8,rim_mesh:10,rim_turbo:12,rim_star:5,rim_deep:6,rim_aero:7})[style]||5;
  for(let i=0;i<n;i++){
    const a=TAU*i/n;
    if(style==='shelby'){
      blade(a,[[.206,0,.12,.66],[.42,0,.122,.74],[.538,0,.058,.797]]);
      for(const sign of [-1,1])blade(a,[[.372,sign*.107,.076,.731],[.532,sign*.151,.057,.809],[.817,sign*.162,.046,.88],[.94,sign*.17,.061,.898]]);
    }else if(style==='carrera'||style==='rim_star'){
      const y=style==='carrera';
      blade(a,[[.215,0,.104,.65],[.365,0,.081,.692],[.46,0,.067,.75]]);
      for(const s of [-1,1])blade(a,[[.374,s*.075,.051,.69],[.54,s*(y?.143:.101),.046,.793],[.798,s*(y?.211:.114),.037,.853],[.949,s*(y?.245:.123),.052,.88]]);
    }else if(style==='rim_mesh'){
      for(const s of [-1,1])blade(a,[[.21,0,.03,.64],[.47,s*.184,.029,.74],[.68,s*.33,.026,.81+s*.031],[.945,s*.442,.03,.86]]);
    }else if(style==='rim_turbo'||style==='rim_aero'){
      const f=style==='rim_aero'?1.84:1;
      blade(a,[[.207,0,.052*f,.62],[.45,.12,.099*f,.766],[.74,.244,.114*f,.834],[.95,.275,.067*f,.88]]);
    }else if(style==='classic'||style==='steel'){
      blade(a,[[.204,0,.072,.63],[.52,0,.148,.765],[.76,0,.12,.823],[.93,0,.159,.853]]);
    }else if(deep){
      blade(a,[[.216,0,.082,.636],[.48,0,.068,.594],[.91,0,.085,.554]]);
    }else{
      const k=({amg:.153,retro:.16,mesh:.036,off:.127,rim_off:.091})[style]||.095;
      blade(a,[[.206,0,k*.73,.64],[.41,0,k,.737],[.793,0,k*.69,.834],[.947,0,k*.86,.884]]);
    }
  }
  return {rim:mergeWheel108(paint),dark:mergeWheel108(shadow),rotor:mergeWheel108(metal),brake:mergeWheel108(brake)};
})}
function wheelGeo(r,w,st,fit=st){return cg(`whl${r},${w},${st},${fit}`,()=>{const h=w/2,ri=rimRadius(r,fit);  // road wheels: bigger rims, lower-profile tyres like modern cars
  // Width-scaled shoulders avoid an inverted tread on narrow classic wheels.
  const sidewall=[[0,.94],[.17,1.005],[.49,1.026],[.74,1.008],[.89,.946],[.97,.846],[.992,.766]];
  const profile=sidewall.map(([a,b])=>[ri+(r-ri)*a,-h*b]);
  const prof=profile.concat([[r,-h*.668],[r,h*.668]],profile.slice().reverse().map(([a,b])=>[a,-b]));
  const tyre=new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(...p)),36);
  const uv=tyre.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const j=i%prof.length;
    uv.setY(i,j<6?j/24:j>9?1-(15-j)/24:.5+.25*prof[j][1]/(h*.766));
  }
  tyre.rotateZ(Math.PI/2);
  const cal=new THREE.BoxGeometry(h*.13,ri*(st==='shelby'?.31:.24),ri*(st==='shelby'?.51:.393));
  cal.translate(h*.358,ri*.618,0);
  return {tyre,...rimGeo(r,w,st,fit),cap:null,cal}
})}
