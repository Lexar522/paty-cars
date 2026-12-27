// ================= TUNING: per-car spoilers, rims, body kits, paint finish, liveries, window tint, headlight colour =================
const TUNE=[
  {id:'rim_mesh',k:'rim',n:'Сітка',em:'🕸️',price:300},{id:'rim_turbo',k:'rim',n:'Турбіна',em:'🌀',price:400},{id:'rim_aero',k:'rim',n:'Аеро',em:'💿',price:350},
  {id:'rim_star',k:'rim',n:'Зірка',em:'⭐',price:450},{id:'rim_deep',k:'rim',n:'Глибокі',em:'🔘',price:600},{id:'rim_off',k:'rim',n:'Позашляхові',em:'⚙️',price:400},
  {id:'kit_street',k:'kit',n:'Стріт',em:'🛹',price:500},{id:'kit_race',k:'kit',n:'Гоночний',em:'🏁',price:800},{id:'kit_wide',k:'kit',n:'Широкі арки',em:'🦾',price:900},{id:'kit_rally',k:'kit',n:'Ралі',em:'🏔️',price:650},
  {id:'fin_metal',k:'fin',n:'Металік',em:'🪙',price:300},{id:'fin_matte',k:'fin',n:'Мат',em:'🌑',price:400},{id:'fin_pearl',k:'fin',n:'Перламутр',em:'🦪',price:600},{id:'fin_chrome',k:'fin',n:'Хром',em:'🪞',price:1200},
  {id:'liv_stripe',k:'liv',n:'Смуги',em:'🏎️',price:350},{id:'liv_two',k:'liv',n:'Два кольори',em:'🌗',price:300},{id:'liv_flame',k:'liv',n:'Полум\'я',em:'🔥',price:600},
  {id:'liv_check',k:'liv',n:'Шахівниця',em:'🏁',price:450},{id:'liv_round',k:'liv',n:'Номер',em:'⚪',price:400},
  {id:'tint_dark',k:'tint',n:'Темне',em:'🕶️',price:200},{id:'tint_mirror',k:'tint',n:'Дзеркальне',em:'🔷',price:450},
  {id:'led_ice',k:'led',n:'Крижані',em:'🧊',price:250},{id:'led_blue',k:'led',n:'Сині',em:'🔵',price:250},{id:'led_yel',k:'led',n:'Жовті',em:'🟡',price:250},{id:'led_pink',k:'led',n:'Рожеві',em:'🌸',price:300}];
const TUNEK={rim:'Диски',kit:'Обвіс',fin:'Фарба',liv:'Наклейки',tint:'Скло',led:'Фари'};
const tuneOf=id=>TUNE.find(t=>t.id===id);
const plainBody=id=>id==='bolt'||id==='gt'||id==='spring';
const LIVN={liv_stripe:1,liv_two:2,liv_flame:3,liv_check:4,liv_round:5};
const LEDC={led_ice:0xd8f4ff,led_blue:0x4a8cff,led_yel:0xffd23a,led_pink:0xff6ad8};
function ensureTune(){if(!save.tune)save.tune={own:[],car:{}}}
const tuneFor=id=>{ensureTune();return save.tune.car[id]||(save.tune.car[id]={})};
// rim shapes (same lip/hub as the stock wheel, different spokes)
const TCARB=()=>cg('tCarbon',()=>{
 const n=128,d=new Uint8Array(n*n*4),height=new Float32Array(n*n);
 // Alternating 2-over/2-under diagonal twill; each bundle has fine parallel fibres.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=x%16/16,b=y%16/16,warp=((Math.floor(x/16)+Math.floor(y/16))%4)<2;
  const u=warp?a:b,v=warp?b:a;
  height[y*n+x]=.62*Math.sin(Math.PI*u)**.7+.17*Math.sin(Math.PI*v)+.075*Math.cos(u*8*Math.PI);
  const k=(y*n+x)*4;d[k]=Math.round(72+109*height[y*n+x]);d[k+1]=Math.round(164-78*height[y*n+x]);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(y*n+x)*4;d[k+2]=128+Math.round(48*(height[y*n+(x+1)%n]-height[y*n+(x+n-1)%n]));
  d[k+3]=128+Math.round(48*(height[((y+1)%n)*n+x]-height[((y+n-1)%n)*n+x]));
 }
 const atlas=pbrTile101(d,n),m=std(0x24262a,{roughness:.36,metalness:.35,flatShading:false});
 m.customProgramCacheKey=()=> 'carbonTwill101';m.userData.carbon101=1;
 m.onBeforeCompile=s=>{
  s.uniforms.carbonAtlas101={value:atlas};
  s.vertexShader='varying vec3 carbonP101;varying vec3 carbonN101;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarbonP101=position;carbonN101=normal;');
  s.fragmentShader='varying vec3 carbonP101;varying vec3 carbonN101;uniform sampler2D carbonAtlas101;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 caN=abs(normalize(carbonN101));vec2 caP=caN.y>max(caN.x,caN.z)?carbonP101.xz:caN.x>caN.z?carbonP101.zy:carbonP101.xy;
    vec4 ca101=texture2D(carbonAtlas101,caP*5.5);diffuseColor.rgb*=mix(.60,1.24,ca101.r);
  `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.19+ca101.g*.39,.18,.65);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 caSlope=(ca101.ba-.5)*.8;vec3 caB=vec3(caSlope,0.);normal=normalize(normal+caB-normal*dot(caB,normal));`)
 };return m
});
// probe the body from above: top height at (x,z), body-local
function bodyProbe(v){const ms=[];v.body.traverse(o=>{if(o.isMesh&&o.material===v.paint&&(!v.popup||o.parent?.parent!==v.popup.hinge))ms.push(o)});v.root.updateMatrixWorld(true);
  const rc=new THREE.Raycaster(),o=new THREE.Vector3(),d=new THREE.Vector3(0,-1,0),bb=new THREE.Box3(),tb=new THREE.Box3();
  for(const m of ms){m.geometry.computeBoundingBox();tb.copy(m.geometry.boundingBox).applyMatrix4(m.matrix);bb.union(tb)}
  const top=(x,z)=>{o.set(x,6,z);v.body.localToWorld(o);rc.set(o,d);const h=rc.intersectObjects(ms,false)[0];if(!h)return null;return v.body.worldToLocal(h.point.clone()).y};
  return {ms,bb,top}}
// Garage units: track is the total axle change in cm; width is relative to stock.
const rideFields={
  camber:['Розвал',-10,3,.5,0,'°'],width:['Ширина колеса',85,125,1,100,'%'],
  track:['Колія',-4,12,1,0,' см'],height:['Кліренс',-3,8,1,0,' см'],
  spring:['Жорсткість пружин',70,145,5,100,'%'],damper:['Демпфування',60,140,5,100,'%']
};
function readRide(raw){
  const out={};
  for(const [field,[,min,max,step,base]] of Object.entries(rideFields)){
    for(const axle of ['height','spring','damper'].includes(field)?['']:['f','r']){
      const k=axle+field,val=raw?.[k];
      out[k]=Number.isFinite(val)?clamp(Math.round(val/step)*step,min,max):base;
    }
  }
  return out;
}
function fitRide(v,raw){
  const cfg=v.setup=readRide(raw);
  v.rideHeight=cfg.height/100;
  v.body.position.y=v.rideHeight;
  for(const w of v.wheels){
    const p=w.p,a=w.front?'f':'r',width=cfg[a+'width']/100;
    if(w.stockX==null)w.stockX=p.position.x;
    const sign=Math.sign(w.stockX),angle=-sign*cfg[a+'camber']*Math.PI/180;
    p.rotation.order='YXZ';p.rotation.z=angle;
    p.position.x=w.stockX+sign*cfg[a+'track']/200;
    p.scale.x=width;
    // Find the contact point on the curved shoulder, including the tread.
    const tyre=w.s.children[0].geometry.attributes.position;
    const sin=Math.abs(Math.sin(angle)),cos=Math.cos(angle);
    let extent=0;
    for(let i=0;i<tyre.count;i++){
      const radius=Math.hypot(tyre.getY(i),tyre.getZ(i));
      extent=Math.max(extent,radius*cos+Math.abs(tyre.getX(i))*width*sin);
    }
    w.contact=angle?extent:w.r;
    p.position.y=w.contact;
  }
  return v;
}
const ridePresets={
  'Стандарт':{},
  'Спорт':{height:-2,spring:125,damper:115,fcamber:-2,rcamber:-1.5,fwidth:106,rwidth:110,ftrack:2,rtrack:3},
  'Стенс':{height:-3,spring:140,damper:120,fcamber:-6,rcamber:-8,fwidth:109,rwidth:114,ftrack:5,rtrack:7},
  'Ралі':{height:6,spring:85,damper:90,fcamber:-1,rcamber:-1,fwidth:105,rwidth:105,ftrack:4,rtrack:4}
};
let ridePage=null,rideScroll=0,rideBounce=null;
function rideText(key,val){
  return (['track','height'].includes(key)&&val>0?'+':'')+String(val).replace('.',',')+rideFields[key][5];
}
function markRidePreset(cfg){
  for(const b of $('ridePresets').children){
    const same=JSON.stringify(readRide(ridePresets[b.textContent]))===JSON.stringify(cfg);
    b.setAttribute('aria-pressed',String(same));
  }
}
function drawRide(){
  const cfg=readRide(tuneFor(gSel).ride);
  const fields=ridePage?['camber','width','track']:['height','spring','damper'];
  $('rideName').textContent=CAR[gSel].n;
  for(const b of $('rideAxles').children)b.setAttribute('aria-pressed',String(b.dataset.axle===ridePage));
  $('rideRows').innerHTML=fields.map(key=>{
    const [label,min,max,step]=rideFields[key],val=cfg[ridePage+key];
    return `<label class="rideRow"><span>${label}</span><output>${rideText(key,val)}</output><input type="range" aria-label="${label}" aria-valuetext="${rideText(key,val)}" data-field="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="--pct:${100*(val-min)/(max-min)}%"></label>`;
  }).join('');
  $('rideHint').textContent=ridePage?'Колія змінює відстань між центрами коліс.':'Кліренс вказано відносно стандартного.';
  markRidePreset(cfg);
}
function rideView(axle){
  ridePage=axle;drawRide();spinV=0;spinT=performance.now();
  showSpin.rotation.y=axle==='f'?.22:axle==='r'?Math.PI-.22:1.28;
}
function saveRide(next){
  const t=tuneFor(gSel),cfg=readRide(next);
  if(JSON.stringify(cfg)===JSON.stringify(readRide()))delete t.ride;
  else t.ride=cfg;
  rideBounce=null;
  if(showCar?.id===gSel)fitRide(showCar,cfg);
  showCos=null;markRidePreset(cfg);
}
function leaveRide(){
  if(ridePage===null)return;
  persist();ridePage=null;rideBounce=null;
  if(showCar)showCar.body.position.y=showCar.rideHeight||0;
  $('garage').classList.remove('rideOpen');
  $('rideOpen').closest('.panel').scrollTop=rideScroll;
  spinV=0;spinT=performance.now();layoutDirty=true;
}
$('rideOpen').onclick=()=>{
  if(!save.owned.includes(gSel))return;
  resetInspection();SFX.click();
  const panel=$('rideOpen').closest('.panel');rideScroll=panel.scrollTop;
  $('garage').classList.add('rideOpen');panel.scrollTop=0;layoutDirty=true;
  rideView('f');
};
$('rideDone').onclick=()=>{SFX.click();leaveRide()};
$('rideAxles').onclick=e=>{const b=e.target.closest('button');if(b)rideView(b.dataset.axle)};
$('ridePresets').innerHTML=Object.keys(ridePresets).map(n=>`<button>${n}</button>`).join('');
$('ridePresets').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  saveRide(ridePresets[b.textContent]);persist();drawRide();SFX.click();
};
$('rideRows').oninput=e=>{
  const el=e.target,key=el.dataset.field;if(!key)return;
  const val=Number(el.value),text=rideText(key,val);
  el.previousElementSibling.textContent=text;el.setAttribute('aria-valuetext',text);
  el.style.setProperty('--pct',100*(val-el.min)/(el.max-el.min)+'%');
  saveRide({...readRide(tuneFor(gSel).ride),[ridePage+key]:val});
};
$('rideRows').onchange=()=>persist();
$('rideTest').onclick=()=>{
  if(!showCar)return;
  rideView('');
  rideBounce={y:-.025,speed:-.83,time:0};
};
function rideParams(id,cfg){
  const sport=['gt','bolt','e55'].includes(id),dirt=['dozer','magnet','monster','bug'].includes(id);
  const stiffness=(cfg?.spring??100)/100;
  return {rate:(sport?15.7:dirt?10.3:12.4)*Math.sqrt(stiffness),
    damping:(sport?.8:dirt?.66:.74)*(cfg?.damper??100)/100/Math.sqrt(stiffness),
    travel:(id==='e55'?.017:sport?.026:dirt?.047:.033)/stiffness};
}
function ridePreview(dt){
  if(!rideBounce||ridePage===null||!showCar)return;
  const b=rideBounce,{rate,damping,travel}=rideParams(showCar.id,showCar.setup);
  b.time+=dt;
  for(let t=Math.min(dt,.1);t>0;t-=1/120){
    const h=Math.min(t,1/120);
    b.speed-=h*(rate*rate*b.y+2*damping*rate*b.speed);
    b.y=clamp(b.y+h*b.speed,-travel,travel);
  }
  if(b.time>2)rideBounce=null;
  showCar.body.position.y=(showCar.rideHeight||0)+(rideBounce?b.y:0);
}
// E55 W210. The kit follows the stock bumper stations and the .341 wheel centres.
const aeroNames={kit_street:'Executive',kit_race:'DTM',kit_wide:'Widebody',kit_rally:'Ралі'};
const aeroZones=['front','sides','rear'];
function aeroParts(t){
  if(t.kit==='mix')return aeroZones.map(k=>Object.hasOwn(aeroNames,t.panels?.[k])&&t.panels[k]!=='kit_rally'?t.panels[k]:'');
  return aeroZones.map(()=>Object.hasOwn(aeroNames,t.kit)?t.kit:'');
}
const carreraNames={kit_street:'TECHART I',kit_race:'DarwinPRO GT3',kit_wide:'Stinger GTR',kit_rally:'Ралі'};
const mustangNames={kit_street:'Handling',kit_race:'Track Pack',kit_wide:'GT500SE',kit_rally:'Ралі'};
const mustangDetails={
  kit_street:'Handling Package · передні дефлектори, пороги й піднята кромка спойлера',
  kit_race:'Carbon Fiber Track Package · сплітери, дифузор та антикрило GT4',
  kit_wide:'Shelby GT500SE Wide Body · розширені арки, ширша колія й велике антикрило',
  kit_rally:'Ралі · додаткові фари та бризковики'
};
// S550 body coordinates, including the roll under the two bumper valances.
function mustangKit(zone,wide,race,sweep,block){
  const street=!wide&&!race;
  if(zone==='sides'){
    for(const s of [-1,1]){
      const rocker=[],rim=[];
      for(let i=0;i<=24;i++){
        const t=i/24,k=(2*t-1)**4,z=-.851+1.797*t;
        const x=(wide?.931:race?.907:.882)+k*(wide?.047:.031);
        const y=(wide?.111:race?.101:.117)+.02*k;
        const cross=a=>a.map(([w,h])=>[s*w,h,z]);
        rocker.push(cross([[.778,.21],[.827,.235],[x-.013,.173+(wide?.08:.027)*k],[x,y+.026],[.793,y+.008]]));
        rim.push(cross([[.795,y+.036],[x+.009,y+.034],[x+.024,y+.014],[x+.017,y-.005],[.801,y]]));
      }
      sweep(wide?0:1,rocker);sweep(1,rim);
      if(!wide){
        const end=[];
        for(let i=0;i<=9;i++){
          const t=i/9,z=-.812+(race?.328:.215)*t,x=(race?.947:.923)-.034*t;
          end.push([[x-.012,.133],[x,.13],[x,.15+(race?.113:.078)*(1-t)**2],[x-.022,.152+(race?.113:.078)*(1-t)**2]].map(([w,y])=>[s*w,y,z]));
        }
        sweep(1,end);continue;
      }
      for(const [zc,outer] of [[1.329,1.003],[-1.238,1.036]]){
        const arch=[],seal=[];
        for(let j=-1;j<=37;j++){
          const a=Math.PI*Math.max(0,Math.min(36,j))/36,c=Math.cos(a),u=Math.sin(a);
          const base=j<0||j>36,tip=Math.sign(zc)*c;
          const x=outer-.027*c*c-.032*Math.max(0,tip)**3-(base?.006:0);
          const r=.495-(zc>0?.054:.024)*u**2-(zc<0&&c>0?.055*c**4:0);
          const row=arr=>arr.map(([v,w])=>[s*(x+v),base?.154:.342+u*(w-.007),zc+c*(w-.007)]);
          arch.push(row([[-.177,.389],[-.016,.388],[0,.403],[-.006,.422],[-.05,r-.007],[-.156,r+.012]]));
          seal.push(row([[-.143,r-.001],[-.079,r-.001],[-.081,r+.004],[-.143,r+.011]]));
          if(j%5===3)block(2,.012,.014,.014,s*(x-.013),.342+.415*u,zc+.415*c);
        }
        sweep(0,arch);sweep(1,seal);
      }
    }
    return;
  }
  const front=zone==='front',dir=front?1:-1;
  const half=front?[[0,2.211],[.36,2.209],[.486,2.197],[.63,2.167],[.765,2.115],[.869,2.029],[.912,1.935],[.916,1.81],[.896,1.68]]:
    [[0,2.203],[.32,2.171],[.473,2.118],[.662,2.034],[.762,1.954],[.815,1.828],[.847,1.679],[.858,1.624]];
  const base=[],extension=[];
  for(const [x,z] of half.slice(1).reverse().map(([x,z])=>[-x,z]).concat(half)){
    const k=Math.abs(x)/half[half.length-1][0],h=(front?.105:.121)+k*k*.018;
    const out=(wide?.104:race?.058:.037)*k*k;
    const reach=front?(race?.156:wide?.147:.118):.057;
    const row=arr=>arr.map(([a,b,c])=>[x+Math.sign(x)*a,h+b,dir*(z+c)]);
    base.push(row([[out-.132*k,.058,-.118],[out,.05,reach*.72],[out+.007*k,.024,reach],[out,.002,reach-.012],[out-.13*k,.004,-.128]]));
    extension.push(row([[out-.147*k,.076,-.121],[out-.061*k,.068+(wide?.152:.092)*k**4,-.052],[out,.064+.015*k,reach*.44],[out,.035,reach*.5],[out-.135*k,.02,-.115]]));
  }
  sweep(1,base);sweep(wide?0:1,extension);
  if(front){
    for(const s of [-1,1]){
      if(race||street){
        const wick=[];
        for(let j=0;j<=9;j++){
          const t=j/9,x=.813-.21*t,z=2.018+.222*t,y=.142+.019*t;
          wick.push([[0,0],[.019,.008],[.024,.021+(.096-.075*t)*(race?1:.64)],[.004,.015+(.096-.075*t)*(race?1:.64)]].map(([a,b])=>[s*(x+a),y+b,z]));
        }
        sweep(1,wick);
      }
      const wing=[];
      for(let i=0;i<=10;i++){
        const t=i/10,x=(wide?.938:race?.895:.872)-.107*t*t,z=1.705+.319*t;
        const h=.155+(street?.18:wide?.205:.12)*(1-t)**1.5;
        wing.push([[x-.076,.129],[x,.13],[x,h],[x-.092,h+.011]].map(([w,y])=>[s*w,y,z]));
      }
      sweep(wide?0:1,wing);
    }
    return;
  }
  for(const s of [-1,1]){
    for(const x of (street?[.322]:race?[.106,.227,.348]:[.16,.326]))block(1,.018,.116,.255,s*x,.174,-2.14,.22);
    const fin=[];
    for(let i=0;i<=12;i++){
      const t=i/12,z=-1.636-.385*t,x=(wide?.945:race?.91:.893)-.143*t*t,y=.163+.033*t;
      fin.push([[x-.121,y],[x,y-.012],[x+.014,y+.025],[x-.04,y+.05+(street?.078:.018)*t],[x-.14,y+.055]].map(([w,h])=>[s*w,h,z]));
    }
    sweep(1,fin);
  }
  if(street){
    const lip=[];
    for(let i=-16;i<=16;i++){
      const t=i/16,z=-2.096+.096*t*t,y=.928-.021*t**4;
      lip.push([[-.036,0],[.061,-.028],[.062,-.01],[-.027,.023]].map(([h,d])=>[t*.701,y+h,z+d]));
    }
    sweep(1,lip);return;
  }
  const blade=[];
  for(let i=-18;i<=18;i++){
    const t=i/18,x=(wide?.873:.804)*t,z=-2.195+.048*t*t,y=(wide?1.204:1.168)+.019*t*t;
    blade.push([[-.033,.183],[-.018,-.064],[.014,-.073],[.021,.067],[.001,.185]].map(([h,d])=>[x,y+h,z+d]));
  }
  sweep(1,blade);
  for(const s of [-1,1]){
    block(1,.125,.043,.178,s*.427,.925,-2.023);
    block(1,.049,wide?.331:.296,.098,s*.427,wide?1.071:1.052,-2.049,-.212);
    block(1,.023,wide?.156:.126,.284,s*(wide?.872:.803),wide?1.228:1.188,-2.094,.12);
  }
}
// [sill half-width, sill Y, front Z/Y, rear Z/Y, corner sweep, wing mounting Z, type]
const gpFit={
 gp_compact:[.699,.20,1.79,.21,1.79,.27,.25,-1.34,'roof'],
 gp_coupe:[.856,.19,2.29,.19,2.30,.24,.169,-2.015,'deck'],
 gp_hatchback:[.86,.25,2.19,.25,2.20,.30,.264,-1.57,'roof'],
 gp_minivan:[.81,.21,2.27,.22,2.28,.21,.195,-1.91,'roof'],
 gp_offroad:[.922,.40,2.07,.39,1.85,.35,.095,0,'trail'],
 gp_pickup:[.765,.25,2.30,.28,2.305,.29,.118,-.75,'truck'],
 gp_sedan:[.855,.2,2.31,.27,2.29,.26,.226,-1.95,'deck'],
 gp_sport:[.95,.11,2.18,.117,2.12,.112,.242,0,'super'],
 gp_suv:[.85,.28,2.30,.305,2.255,.32,.151,-1.89,'roof'],
 gp_wagon:[.848,.2,2.31,.27,2.29,.265,.218,-1.76,'roof']
};
const gpNames={kit_street:'Стріт',kit_race:'Трек',kit_wide:'Widebody',kit_rally:'Ралі'};
// Styling references for the signature preset. Reuse the existing race unlock.
const gpStyle={
 gp_compact:['Swift Sport','Suzuki Swift Sport','чорна губа, короткий козирок і два круглі патрубки'],
 gp_coupe:['M3 Evo','BMW M3 E30 Sport Evolution','передня лопать, прямі пороги та двоярусне крило'],
 gp_hatchback:['Clubsport','Volkswagen Golf GTI Clubsport','червона лінія, бічні повітроводи та спойлер даху'],
 gp_minivan:['Modellista','Toyota Alphard Modellista','хромовані кути бампера, пороги та задня накладка'],
 gp_offroad:['Rubicon','Jeep Wrangler Rubicon','силові бампери, буксирні вушка й захист порогів'],
 gp_pickup:['Raptor','Ford F-150 Raptor','захист днища, підніжки й дуга над кузовом'],
 gp_sedan:['AMG Classic','Mercedes-Benz W124 AMG','глибокий фартух, прямі пороги та низький спойлер'],
 gp_sport:['GT Mk II','Ford GT Mk II','подвійні плавники, карбонові пороги та дифузор'],
 gp_suv:['Escalade-V','Cadillac Escalade-V','чорна нижня решітка, широкі пороги й чотири насадки'],
 gp_wagon:['RS Avant','Audi RS 6 Avant','кутові вставки, спойлер даху й овальні насадки']
};
function gpDetails(id){
 const type=gpFit[id][8],utility=type==='truck'||type==='trail';
 return {
  kit_street:utility?'Захист бамперів, підніжки й хромовані вставки':'Фігурна губа, пороги й хромовані вставки',
  kit_race:'За мотивами '+gpStyle[id][1]+' · '+gpStyle[id][2],
  kit_wide:'Розширені арки, ширша колія й накладки на бампери',
  kit_rally:'Додаткові фари на даху та задні бризковики'
 }
}
// Front and rear lower bumper sections in mm, sampled on the original FBX shell.
const gpContours={
 gp_compact:[[0,1830,52,1827,104,1824,156,1821,208,1818,260,1812,311,1804,361,1790,410,1772,454,1744,495,1712,532,1675,568,1637,599,1595,628,1552,657,1509,686,1466,715,1422],[0,1807,48,1806,95,1805,143,1803,191,1801,238,1800,286,1798,334,1796,381,1795,429,1792,476,1785,523,1776,569,1761,613,1745,644,1709,665,1666,685,1623,705,1580]],
 gp_coupe:[[0,2277,69,2274,137,2271,205,2266,274,2259,342,2251,408,2233,474,2215,540,2197,606,2177,665,2142,710,2091,745,2033,759,1965,771,1898,784,1831,797,1763,809,1696],[0,2325,72,2323,143,2320,215,2318,286,2315,357,2306,428,2293,497,2276,566,2256,634,2232,695,2196,746,2146,782,2084,802,2016,817,1946,822,1874,825,1802,828,1731]],
 gp_hatchback:[[0,2189,62,2184,125,2178,187,2172,249,2164,310,2153,371,2137,430,2118,490,2098,547,2073,597,2035,642,1992,684,1946,727,1900,769,1854,809,1806,848,1757,891,1714],[0,2220,63,2217,127,2214,190,2211,253,2208,316,2205,380,2200,442,2191,505,2179,565,2159,624,2136,681,2110,732,2072,769,2021,800,1966,830,1910,860,1855,892,1801]],
 gp_minivan:[[0,2315,62,2312,124,2310,187,2306,249,2302,311,2296,373,2290,435,2282,496,2269,555,2251,613,2227,670,2202,722,2168,761,2120,784,2062,798,2001,807,1940,819,1879],[0,2322,72,2317,143,2313,215,2308,286,2303,358,2297,430,2291,501,2282,570,2264,639,2245,706,2220,756,2170,772,2100,783,2030,793,1958,802,1887,811,1816,820,1745]],
 gp_offroad:[[0,2090,64,2090,128,2090,193,2090,257,2090,321,2087,385,2079,447,2065,509,2048,569,2026,629,2001,688,1976,747,1951,805,1925,863,1897,917,1863,937,1803,937,1739],[0,1894,63,1894,126,1894,189,1894,252,1894,315,1894,378,1894,441,1888,502,1872,563,1856,624,1840,685,1824,746,1808,806,1790,866,1769,915,1732,931,1672,931,1609]],
 gp_pickup:[[0,2305,57,2303,113,2302,170,2300,227,2298,283,2296,340,2294,396,2288,451,2275,505,2258,559,2240,613,2222,662,2195,699,2153,725,2103,747,2050,764,1996,773,1941],[0,2325,71,2325,143,2325,214,2325,286,2323,357,2319,428,2311,499,2302,569,2293,638,2274,682,2223,695,2153,704,2082,713,2011,721,1940,730,1869,738,1798,747,1727]],
 gp_sedan:[[0,2322,64,2318,129,2311,193,2305,257,2295,321,2285,383,2270,441,2241,498,2211,556,2181,613,2151,670,2121,722,2085,759,2032,794,1978,818,1918,842,1858,870,1800],[0,2325,71,2325,142,2324,213,2322,283,2318,354,2315,425,2311,495,2303,563,2282,630,2258,693,2226,737,2172,763,2106,786,2039,809,1972,831,1905,853,1838,878,1772]],
 gp_sport:[[0,2189,69,2180,138,2171,207,2160,275,2146,343,2131,411,2115,479,2099,547,2082,613,2063,676,2032,738,2001,795,1961,840,1907,867,1844,884,1776,895,1708,907,1640],[0,2148,56,2147,113,2146,169,2145,226,2144,282,2143,338,2141,395,2139,451,2136,507,2132,564,2128,620,2124,675,2114,728,2093,775,2062,819,2028,852,1982,885,1937]],
 gp_suv:[[0,2294,64,2291,128,2289,191,2287,255,2285,319,2283,383,2280,446,2276,508,2260,569,2241,629,2220,689,2199,745,2169,785,2120,813,2063,837,2003,856,1943,861,1880],[0,2289,71,2286,142,2284,213,2281,283,2277,354,2269,424,2259,494,2248,564,2236,634,2222,702,2203,757,2163,781,2096,794,2027,804,1956,813,1886,822,1816,828,1745]],
 gp_wagon:[[0,2322,63,2317,126,2311,190,2304,252,2295,315,2284,375,2264,433,2239,491,2211,547,2182,604,2153,660,2124,709,2087,746,2035,780,1982,804,1923,828,1864,856,1807],[0,2309,69,2308,139,2307,208,2306,278,2305,347,2304,417,2303,486,2299,551,2273,614,2245,675,2211,722,2160,755,2100,778,2034,798,1967,816,1901,835,1834,856,1767]],
};
function gpKit(id,zone,wide,race,sweep,block,parts){
 const [w,sill,nose,fy,tail,ry,bend,mount,kind]=gpFit[id],stock=passengerMesh(id.slice(3));
 const classic=id==='gp_sedan'||id==='gp_coupe',vip=id==='gp_minivan',gt=id==='gp_sport',hot=id==='gp_hatchback',suv=id==='gp_suv',avant=id==='gp_wagon',mini=id==='gp_compact';
 const [front,rear]=stock.w,utility=kind==='trail'||kind==='truck',street=!wide&&!race;
 const row=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const tube=(m,r,a,b)=>{
   const u=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(u),mid=u.addScaledVector(d,.5);
   const length=d.length(),mat=new THREE.Matrix4().compose(mid,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(1,1,1));
   parts[m].push([cyl(r,r,length,12),mat])
 };
 if(zone==='sides'){
   const start=rear[1]+rear[2]+.05,end=front[1]-front[2]-.05;
   for(const s of [-1,1]){
     const width=w+(wide?.07:utility?.066:race?.032:.019);
     const y=Math.max(.067,sill-(street?.036:.069));
     sweep(utility?1:0,row(14,t=>{
       const z=start+t*(end-start),lift=(2*t-1)**6,x=width+.006*lift;
       return [[w-.126,y+.037],[w-.097,sill+.105],[w+.006,sill+.084],[x,y+.05+.085*lift],[x-.01,y]].map(([X,Y])=>[s*X,Y,z])
     }));
     block(street?2:1,.048,.03,end-start+.018,s*(width-.014),y+.012,(start+end)/2);
     if(race){
       const mid=(start+end)/2,run=end-start;
       if(utility){
         tube(1,.044,[s*width,y+.067,start],[s*width,y+.067,end]);
         for(const t of [.18,.82])block(1,.22,.038,.09,s*(width-.085),y+.08,start+t*run)
       }else if(classic||vip||suv){
         block(suv?1:0,.085,.098,run,s*(width-.038),y+.074,mid);
         block(vip?2:1,.018,vip?.038:.021,run*.96,s*(width+.008),y+.067,mid);
         if(vip)for(const e of [-1,1])block(2,.021,.027,.207,s*(width+.009),y+.094,mid+e*(run/2-.104),e*-.26)
       }else{
         block(hot?4:1,.05,hot?.018:.036,run,s*(width+.012),y+.033,mid);
         if(gt||avant)for(const t of [.07,.15,.23])block(1,.044,.103,.044,s*width,y+.076,start+t*run,-.42)
       }
     }
     if(utility)for(let k=1;k<11;k++)block(2,.084,.013,.024,s*(width-.04),y+.086,start+(end-start)*k/11);
     if(wide)for(const [x,z,r,tw] of stock.w){
       const outer=Math.max(w+.078,x+tw*.5+.073);
       const low=Math.max(.083,sill-.022),stop=Math.asin(clamp((low-r)/(r+.058),-.65,.07));
       const angle=t=>stop+t*(Math.PI-2*stop);
       const arch=delta=>row(34,t=>{
         const a=angle(t);
         return [[w-.138,.022],[outer-.029,.009],[outer,.029],[outer-.013,.066],[w-.086,.112]].map(([l,b])=>[s*l,r+(r+b+delta)*Math.sin(a),z+(r+b+delta)*Math.cos(a)])
       });
       sweep(utility?1:0,arch(.04));
       sweep(1,row(34,t=>{
         const a=angle(t);
         return [[outer-.08,.048],[outer-.019,.048],[outer-.019,.066],[outer-.08,.066]].map(([l,b])=>[s*l,r+(r+b)*Math.sin(a),z+(r+b)*Math.cos(a)])
       }));
       for(let j=1;j<=7;j++){
         const a=angle(j/8),Y=r+(r+.091)*Math.sin(a),Z=z+(r+.091)*Math.cos(a);
         tube(2,.011,[s*(outer-.022),Y,Z],[s*(outer+.002),Y,Z])
       }
     }
   }
   return
 }
 const face=zone==='front',dir=face?1:-1,z0=face?nose:tail,y=Math.max(.065,(face?fy:ry)-(street?.045:.073));
 const path=gpContours[id][face?0:1],span=path[34]*.001;
 // Walk around both corners. Taper the blade into a vertical return at the wheel opening.
 const edge=t=>{
   const X=Math.abs(t)*span*1000;
   for(let j=2;j<path.length;j+=2)if(X<=path[j]){
     const f=(X-path[j-2])/Math.max(1,path[j]-path[j-2]);
     return (path[j-1]+f*(path[j+1]-path[j-1]))*.001
   }
   return path[35]*.001
 };
 const profile=(m,points)=>sweep(m,row(34,k=>{
   const j=Math.round(k*34)-17,i=Math.abs(j)*2,a=Math.max(0,i-2),b=Math.min(34,i+2);
   const x=path[i]*.001,z=path[i+1]*.001,dx=path[b]-path[a],dz=path[a+1]-path[b+1];
   const corner=Math.max(0,(i-20)/14),angle=i===0?0:Math.atan2(dz,dx)*(1-corner**4)+Math.PI/2*corner**4;
   const u=Math.sin(angle),v=Math.cos(angle);
   const flare=wide?corner**2*(Math.max(w+.078,Math.abs((face?front:rear)[0])+(face?front:rear)[3]*.5+.073)-span-.019):0;
   return points.map(([offset,h])=>{
     const d=offset>0?offset*(1-.68*corner):Math.max(-.112,offset)*(1-.39*corner);
     return [Math.sign(j)*(x+u*d+flare),y+h+.012*corner,dir*(z+v*d)]
   })
 }));
 profile(utility?1:0,[[-.102,.021],[-.094,.171],[-.008,.141],[.031,.076],[.032,.024],[-.038,.014]]);
 const reach=race?(utility?.051:classic||vip||suv?.063:gt?.137:mini?.079:.099):wide?.081:.058;
 profile(1,[[-.094,0],[reach-.012,0],[reach,.012],[reach-.009,.03],[-.082,.041]]);
 if(race){
   if(classic||vip)profile(0,[[-.018,.03],[.041,.028],[.043,.11],[-.004,.166],[-.054,.14]]);
   if(hot||vip||gt||classic)profile(hot?4:vip?2:1,[[reach-.026,.025],[reach+.004,.025],[reach+.002,vip?.064:.043],[reach-.022,vip?.064:.043]]);
   if(face&&(classic||mini||suv||hot||avant)){
     const half=classic?.37:suv?.46:.39;
     block(1,half*2,.128,.045,0,y+.144,edge(0)+.024);
     for(const h of [.11,.151,.193])block(classic?1:2,half*1.9,.009,.014,0,y+h,edge(0)+.046);
     if(hot)block(4,.78,.023,.021,0,y+.204,edge(0)+.032)
   }
   if(utility){
     block(1,w*1.77,.16,.199,0,y+.128,dir*(z0+.027));
     if(face){
       block(2,w*.91,.044,.306,0,y+.012,z0-.019,-.21);
       for(const x of [-.22,-.11,0,.11,.22])block(1,.041,.018,.118,x,y+.042,z0+.054,-.21)
     }
   }
   for(const s of [-1,1]){
     if(utility){
       const X=s*.315;
       parts[4].push([new THREE.TorusGeometry(.051,.016,7,16),M4(X,y+.097,dir*(z0+.144))]);
       block(1,.088,.039,.096,X,y+.143,dir*(z0+.121))
     }else if(vip){
       const band=row(18,t=>{
         const x=.29+t*.397,h=.065+.212*t**4;
         return [[.061,0],[.098,.004],[.099,.048],[.047,.048]].map(([u,b])=>[s*x,y+h+b,dir*(edge(x/span)+u)])
       });
       sweep(2,band);
       if(face)for(let k=0;k<3;k++)block(3,.042,.022,.038,s*(.535+k*.055),y+.164+k*.028,edge((.535+k*.055)/span)+.069)
     }else if(face&&(hot||avant||suv||classic||mini)){
       const x=span*.719,Z=edge(.719)+.026;
       const yaw=s*Math.atan2(edge(.719-.09/span)-edge(.719+.09/span),.18);
       block(1,.193,.111,.078,s*x,y+.134,Z,0,yaw);
       if(classic)block(3,.134,.048,.027,s*x+.042*Math.sin(yaw),y+.134,Z+.042*Math.cos(yaw),0,yaw);
       else for(let j=0;j<3;j++)block(avant?2:1,.175,.015,.033,s*x+.04*Math.sin(yaw),y+.101+j*.033,Z+.04*Math.cos(yaw),-.2,yaw)
     }
   }
 }
 if(street)profile(2,[[.016,.051],[.036,.051],[.036,.067],[.016,.067]]);
 for(const s of [-1,1]){
   if(face&&race&&gt){
     const x=span*.53;
     tube(2,.011,[s*x,y+.032,edge(.53)+.103],[s*(x-.051),y+.196,edge(.48)-.026]);
     for(let j=0;j<2;j++)block(1,.155,.018,.193,s*(span-.128),y+.135+.062*j,edge(.86)-.031,-.18,.68*s,.19*s)
   }
   if(!face&&race&&avant){
     const x=s*span*.651;
     for(const [m,r,z] of [[2,.094,-.126],[1,.075,-.13]]){
       parts[m].push([cyl(r,r,m===2?.18:.016,24),M4(x,y+.103,-edge(.65)+z+(m===2?.09:0),Math.PI/2,0,0,1.39,1,.76)])
     }
   }else if(!face&&!(race&&(utility||vip||gt))){
     const x=span*.66;
     for(const delta of (race&&(suv||classic)?[-.057,.057]:[0])){
       const X=s*(x+delta),Z=-edge(X/span)-.099;
       tube(suv&&race?1:2,mini&&race?.074:.051,[X,y+.097,Z+.245],[X,y+.097,Z]);
       tube(1,mini&&race?.06:.041,[X,y+.097,Z+.006],[X,y+.097,Z-.003])
     }
     if(!street&&!classic&&!gt&&!avant)for(const f of [.12,.29,.45])block(1,.023,.081,.194,span*f*s,y+.035,-edge(f)+.029,.13)
   }
 }
 if(face&&utility){
   for(const s of [-1,1])tube(street?2:1,.033,[s*.38,y+.075,z0-.03],[s*.38,y+.41,z0+.104]);
   tube(street?2:1,.034,[-.38,y+.41,z0+.104],[.38,y+.41,z0+.104]);
   if(!street)for(let i=-2;i<=2;i++)block(3,.095,.043,.055,i*.117,y+.35,z0+.103)
 }
 if(!face&&race&&(gt||avant))for(const f of [-.56,-.34,-.12,.12,.34,.56])block(1,.027,.092,.218,f,y+.043,-edge(f/span)+.031,.12);
 if(face||kind==='super'||kind==='trail')return;
 if(kind==='truck'){
   for(const s of [-1,1]){
     tube(1,.043,[s*.568,1.02,mount],[s*.49,1.435,mount]);
     tube(1,.038,[s*.49,1.435,mount],[s*.565,1.01,mount-.61])
   }
   tube(1,.045,[-.49,1.435,mount],[.49,1.435,mount]);return
 }
 const shell=new THREE.Mesh(stock.geo[0],MAT.black);
 const X=kind==='roof'?.415:.378;
 const hit=new THREE.Raycaster(new THREE.Vector3(X,3,mount),new THREE.Vector3(0,-1,0)).intersectObject(shell)[0];
 const base=hit?.point.y??stock.top-.1;
 if(race&&(id==='gp_sedan'||kind==='roof')){
   const deck=kind==='deck',W=w*(deck?.91:mini?.816:.88),reach=deck?.22:hot?.365:vip?.23:.298;
   sweep(hot||avant||suv?1:0,row(32,t=>{
     const x=t*2-1;
     return [[.085,-.087],[.089,.018],[-reach,.099],[-reach-.008,.034],[-.09,-.066]].map(([z,b])=>[x*W,base+b-.047*x*x,mount+z+.074*x*x])
   }));
   if(hot||avant)for(const sign of [-1,1])block(1,.04,.123,.27,sign*(W-.018),base+.015,mount-.132,-.19);
   return
 }
 if(race&&classic){
   for(const sign of [-1,1])block(0,.085,.249,.206,sign*.618,base+.076,mount-.013,-.27);
   block(0,1.318,.065,.201,0,base+.188,mount-.05,-.07);
   block(1,1.301,.034,.117,0,base+.222,mount-.153,-.19);
   return
 }
 const h=base+(race?(kind==='roof'?.146:.274):wide?.108:.059);
 const half=kind==='roof'?w*.83:w*(race?1.012:.903);
 for(const s of [-1,1]){
   block(1,.043,h-base+.062,.105,s*X,(base+h-.072)/2,mount);
   if(race)block(1,.024,.145,.283,s*half,h+.015,mount-.073,-.1)
 }
 sweep(race?1:0,row(22,t=>{
   const a=t*2-1;
   return [[.06,-.01],[.018,.029],[-.187,.058],[-.19,.029],[-.04,-.015]].map(([z,b])=>[a*half,h+b+.026*a*a,mount+z+.052*a*a])
 }))
}
const kitNames=id=>gpFit[id]?{...gpNames,kit_race:gpStyle[id][0]}:id==='storm'?mustangNames:id==='bolt'?carreraNames:aeroNames;
const hasKitEditor=id=>!!gpFit[id]||id==='storm'||id==='bolt'||id==='e55';
const kitCarName=id=>gpFit[id]?CAR[id].n:id==='storm'?'Mustang GT500':id==='bolt'?'911 Carrera':'E55 AMG';
const carreraDetails={
  kit_street:'За мотивами TECHART Aerokit I · передня губа, пороги й накладки навколо вихлопу',
  kit_race:'За мотивами DarwinPRO GT3 · сплітер, пороги, дифузор і крило на підвісних опорах',
  kit_wide:'TopCar Stinger GTR · адаптація з 992 Turbo S. Ширші крила, колія й карбонові вставки',
  kit_rally:'Ралі · додаткові фари та бризковики'
};
// 992.1 bumper and sill stations in bolt.glb body space
function carreraKit(zone,wide,race,sweep,block){
  const street=!wide&&!race;
  if(zone==='sides'){
    for(const s of [-1,1]){
      const sill=[],edge=[];
      for(let j=0;j<=24;j++){
        const t=j/24,z=-.681+1.421*t,k=(2*t-1)**4,r=(1-t)**5;
        const x=.84+(wide?.036:race?.015:0)+k*(wide?.044:.01)+r*.012;
        const row=a=>a.map(([w,y])=>[w*s,y,z]);
        sill.push(row([[.768,.209],[.812,.212],[x,.149+r*(wide?.158:.05)],[x,.121],[.764,.122]]));
        edge.push(row([[.781,.151],[x+.013,.139+r*.019],[x+.019,.114+r*.009],[x,.102],[.774,.112]]));
      }
      sweep(street||wide?0:1,sill);sweep(1,edge);
      if(race)block(1,.018,.104,.18,s*.871,.172,-.58,.29);
      if(!wide)continue;
      // Rounded returns along both arch openings, taper into bumper ends.
      for(const [z,x] of [[1.165,.903],[-1.108,.954]]){
        const arc=[];
        for(let i=-1;i<=37;i++){
          const a=Math.max(0,Math.min(36,i))*Math.PI/36,u=Math.sin(a),v=Math.cos(a);
          const base=i<0||i>36,ox=x-(v*Math.sign(z)>0?.045:.009)*v*v-(base?.015:0);
          arc.push([[ox-.14,.39],[ox-.012,.39],[ox,.404],[ox-.01,.437],[ox-.043,.46],[ox-.134,.469]].map(([w,r])=>[s*w,base?.133:.322+r*u,z+r*v]));
        }
        sweep(0,arc);
      }
      const intake=[];
      for(let j=0;j<=10;j++){
        const t=j/10;
        intake.push([[.81,.165],[.92-.053*t,.156],[.922-.058*t,.279-.106*t],[.802,.294-.106*t]].map(([x,y])=>[s*x,y,-.668+.315*t]));
      }
      sweep(1,intake);
    }
    return;
  }
  const front=zone==='front',dir=front?1:-1;
  const half=front?[[0,2.164],[.36,2.164],[.49,2.152],[.626,2.116],[.721,2.061],[.774,1.995],[.794,1.914],[.801,1.77],[.81,1.606]]:
    [[0,2.12],[.32,2.112],[.41,2.094],[.544,2.052],[.651,2.006],[.721,1.948],[.77,1.865],[.805,1.736],[.834,1.563]];
  const shell=[],rim=[];
  for(const [x,z] of half.slice(1).reverse().map(([x,z])=>[-x,z]).concat(half)){
    const k=Math.abs(x),f=Math.min(1,Math.max(0,(k-.36)/.39)),out=(wide?.059:race?.033:.014)*f;
    const h=(front?.113:.148)+(front?.016:-.028)*f;
    const depth=front?(race?.102:wide?.074:.036):.048;
    const row=a=>a.map(([w,y,d])=>[x+Math.sign(x)*w,y,dir*(z+d)]);
    shell.push(row([[out-.078*f,h+.077,-.109],[out,h+.055+f*(wide?.055:.012),.009],[out+.006*f,h+.016,.021],[out-.069*f,h,-.073]]));
    rim.push(row([[out-.082*f,h+.021,-.131],[out+.014*f,h+.028,depth*.83],[out+.023*f,h+.004,depth],[out+.01*f,h-.014,depth-.011],[out-.074*f,h-.009,-.126]]));
  }
  sweep(street?0:1,shell);sweep(1,rim);
  for(const s of [-1,1]){
    if(front){
      const blade=[];
      for(let j=0;j<=12;j++){
        const t=j/12,x=.46+.33*t,z=2.163-.152*t*t,y=.19+.022*t;
        blade.push([[0,0],[.02,-.023],[.064,.003],[.034,.022]].map(([d,b])=>[s*x,y+b,z+d]));
      }
      sweep(wide?1:0,blade);
      if(!street)block(1,.022,.122,.226,s*(wide?.862:.839),.191,1.868,-.21,s*-.07);
      else for(let j=0;j<3;j++)block(1,.028,.018,.157,s*.791,.251+j*.032,1.789,0,-s*.13);
    }else{
      const trim=[];
      for(let j=0;j<=22;j++){
        const a=j/22*Math.PI,x=.542+.133*Math.cos(a),y=.258+.103*Math.sin(a);
        trim.push([[0,-.013],[0,.113],[.02,.108],[.023,-.026]].map(([r,d])=>[s*(x+r*Math.cos(a)),y+r*Math.sin(a),-2.057+.47*(x-.542)+1.55*(x-.542)**2+d]));
      }
      sweep(street?0:1,trim);
      if(!street)for(const x of (wide?[.15,.307]:[.08,.218,.36]))block(1,.019,.113,.335,x*s,.147,-2.018,.16);
    }
  }
}
function aeroGeometry(zone,style,id){
  return cg(id+'kit:'+zone+style,()=>{
    const wide=style==='kit_wide',race=style==='kit_race',exec=style==='kit_street';
    const parts=[[],[],[],[],[]];
    const block=(i,w,h,d,...args)=>parts[i].push([box(w,h,d),M4(...args)]);
    // Closed cross-sections, including the returns into the stock body.
    function sweep(mat,rows){
      const shape=rows[0].length,pts=[];
      const tri=(a,b,c)=>pts.push(...a,...b,...c);
      for(let j=1;j<rows.length;j++){
        const a=rows[j-1],b=rows[j];
        for(let i=0;i<shape;i++){
          const k=(i+1)%shape;
          tri(a[i],a[k],b[k]);tri(a[i],b[k],b[i]);
        }
      }
      const a=rows[0],b=rows[rows.length-1];
      for(let i=1;i<shape-1;i++){tri(a[0],a[i+1],a[i]);tri(b[0],b[i],b[i+1])}
      // Orient the solid consistently after reflecting the left/right sections.
      let volume=0;
      for(let i=0;i<pts.length;i+=9){
        const [x,y,z,u,v,w,p,q,r]=pts.slice(i,i+9);
        volume+=x*(v*r-w*q)+y*(w*p-u*r)+z*(u*q-v*p);
      }
      if(volume<0)for(let i=0;i<pts.length;i+=9)for(let j=i;j<i+3;j++)[pts[j],pts[j+3]]=[pts[j+3],pts[j]];
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
      g.setAttribute('normal',new THREE.BufferAttribute(crease(g.attributes.position.array,.84),3));
      parts[mat].push([g]);
    }
    if(gpFit[id])gpKit(id,zone,wide,race,sweep,block,parts);
    else if(id==='storm')mustangKit(zone,wide,race,sweep,block);
    else if(id==='bolt')carreraKit(zone,wide,race,sweep,block);
    else if(zone==='sides'){
      for(const sign of [-1,1]){
        const rows=[],lip=[];
        for(let i=0;i<=16;i++){
          const t=i/16,z=-.817+1.674*t,k=Math.pow(2*t-1,4);
          const x=(wide?.955:race?.921:.898)+k*(wide?.022:.012),y=(exec?.19:.17)+.019*k;
          const row=arr=>arr.map(([a,b])=>[a*sign,b,z]);
          rows.push(row([[.825,.293],[.862,.32],[x-.014,.273+.042*k],[x,y+.029],[x-.014,y],[.805,y+.023]]));
          lip.push(row([[.855,y+.024],[x+.014,y+.018],[x+.019,y-.004],[x-.015,y-.013],[.851,y]]));
        }
        sweep(0,rows);sweep(exec?2:1,lip);
        if(race)block(1,.019,.084,.173,sign*.938,.226,-.718,.24);
        if(wide)for(const z of [-1.23,1.27]){
          const arc=[];
          for(let i=0;i<=32;i++){
            const a=(i/32)*Math.PI,c=Math.cos(a),s=Math.sin(a);
            arc.push([[.861,.37],[.975,.38],[.994,.401],[.976,.44],[.896,.482],[.847,.489]].map(([x,r])=>[x*sign,.377+r*s,z+r*c]));
          }
          sweep(0,arc);
          for(const d of [-1,1])block(0,.115,.132,.066,sign*.918,.283,z+d*.418);
        }
      }
    }else{
      const dir=zone==='front'?1:-1,span=wide?.973:race?.919:.898;
      const half=[[0,2.164],[.43,2.164],[span-.196,2.135]];
      for(let i=1;i<=9;i++){
        const a=i*Math.PI/18;half.push([span-.196+.196*Math.sin(a),1.956+.179*Math.cos(a)]);
      }
      half.push([span,1.737]);
      const rail=half.slice(1).reverse().map(([x,z])=>[-x,z]).concat(half);
      const shell=[],lip=[];
      for(let i=0;i<rail.length;i++){
        const [x,z]=rail[i],a=rail[Math.max(0,i-1)],b=rail[Math.min(rail.length-1,i+1)];
        const len=Math.hypot(b[1]-a[1],b[0]-a[0]),nx=(a[1]-b[1])/len,nz=(b[0]-a[0])/len;
        const row=pts=>pts.map(([u,y])=>[x+nx*u,y,dir*(z+nz*u)]);
        const end=Math.min(1,Math.max(0,(Math.abs(x)-.46)*2.5));
        const y=(exec?.185:.17)+.019*end;
        const reach=dir>0?(race?.133:wide?.074:.039):race?.06:.031;
        shell.push(row([[-.125,.242],[-.008,.245],[.013,.219],[.012,y],[-.11,y+.005]]));
        lip.push(row([[-.119,y+.012],[reach-.012,y+.012],[reach,y-.006],[reach-.016,y-.023],[-.118,y-.018]]));
      }
      sweep(0,shell);sweep(exec?0:1,lip);
      for(const s of [-1,1]){
        if(dir>0){
          if(exec){
            block(2,.313,.014,.026,s*.605,.396,2.147,0,s*.165);
            block(0,.037,.173,.07,s*.46,.309,2.138,0,0,s*.12);
          }else{
            block(0,.054,.188,.094,s*.46,.309,2.135,0,0,-s*.18);
            block(0,wide?.135:.091,.204,.152,s*(wide?.88:.823),.312,2.025,0,s*.46);
            if(race){
              block(1,.026,.13,.224,s*.804,.217,2.137,0,s*.24);
              block(2,.012,.207,.012,s*.337,.268,2.208,-.48);
            }else{
              for(let i=0;i<3;i++)block(1,.122,.015,.057,s*.825,.272+i*.045,2.106,0,s*.44);
            }
          }
        }else if(!exec){
          block(1,.67,.092,.043,s*.236,.237,-2.163);
          block(0,.142,.149,.078,s*.797,.268,-2.072,0,-s*.42);
        }
      }
      if(dir<0){
        if(exec)block(2,1.276,.012,.021,0,.393,-2.156);
        else for(let i=-2;i<=2;i++)block(1,.021,.112,.235,i*.151,.188,-2.112,-.16);
        // Keep the stock twin exits, extending them beyond the new valance.
        for(const x of [-.59,-.461]){
          parts[2].push([cyl(.06,.06,.105,18),M4(x,.261,-2.185,Math.PI/2)]);
          parts[1].push([cyl(.048,.048,.009,18),M4(x,.261,-2.237,Math.PI/2)]);
        }
      }
    }
    return parts.map(list=>list.length?mergeG(list):null);
  });
}
function fitAero(v,t,add){
  let coat=v.paint;
  if(gpFit[v.id]){
    coat=new THREE.MeshStandardMaterial({roughness:v.paint.roughness,metalness:v.paint.metalness});
    coat.color=v.paint.color;v.kitPaint=coat
  }
  const materials=[coat,TCARB(),MAT.chrome,MAT.head,cg('gpAccent',()=>std(0xde1824,{roughness:.37,metalness:.27}))];
  aeroParts(t).forEach((style,i)=>{
    if(!style)return;
    const zone=aeroZones[i];
    if(v.id==='storm'&&i===2){
      const stock=v.body.getObjectByName('shelbySwing');if(stock)stock.visible=false;
    }
    aeroGeometry(zone,style,v.id).forEach((g,j)=>{if(g)add(g,materials[j],0,v.id==='e55'?-.036:0,0).name=v.id+'-'+zone});
    if(i===1&&style==='kit_wide')for(const w of v.wheels){
      // A spacer belongs to the kit. Manual track adjustments remain relative to it.
      w.p.position.x+=Math.sign(w.p.position.x)*(v.id==='storm'?(w.front?.084:.105):v.id==='bolt'?(w.front?.054:.079):.063);
    }
  });
}
let kitDraft=null;
function kitConfig(parts){
  return parts.every(k=>k===parts[0])?{kit:parts[0],panels:null}:
    {kit:'mix',panels:Object.fromEntries(aeroZones.map((k,i)=>[k,parts[i]]))};
}
function kitBill(parts){
  const missing=[...new Set(parts)].filter(k=>k&&!save.tune.own.includes(k));
  return {missing,total:missing.reduce((n,k)=>n+tuneOf(k).price,0)};
}
function showKit(){
  const d=kitDraft;if(!d)return;
  const {missing,total}=kitBill(d.parts);
  const names=kitNames(d.id),title=k=>names[k]||'Заводський';
  const all=d.zone===-1;
  $('kitZones').innerHTML=['Усе','Перед','Пороги','Зад'].map((n,i)=>`<button data-zone="${i-1}" aria-pressed="${d.zone===i-1}">${n}</button>`).join('');
  $('kitOptions').innerHTML=['',...Object.keys(names)].filter(k=>all||k!=='kit_rally').map(k=>{
    const chosen=all?d.parts.every(v=>v===k):d.parts[d.zone]===k;
    const cost=k&&!save.tune.own.includes(k)?tuneOf(k).price+' 🪙':k?'У гаражі':'Без обвісу';
    return `<button data-kit="${k}" aria-pressed="${chosen}">${title(k)}<small>${cost}</small></button>`;
  }).join('');
  $('kitBuild').textContent=d.parts.every(k=>k===d.parts[0])?((gpFit[d.id]?gpDetails(d.id):d.id==='storm'?mustangDetails:d.id==='bolt'?carreraDetails:{
    kit_street:'Executive · плавні накладки й хромовані акценти',
    kit_race:'DTM · сплітер на тягах, пороги й дифузор',
    kit_wide:'Widebody · розширені арки та ширша колія',
    kit_rally:'Ралі · додаткові фари та бризковики'
  })[d.parts[0]]||'Заводський кузов '+kitCarName(d.id)):d.parts.map(title).join('  /  ');
  $('kitNote').textContent=d.parts.includes('kit_rally')&&!all?'Ралі — цілісний комплект. Вибір деталі зніме його повністю.':missing.length?'Купівля відкриває весь комплект кожного вибраного стилю.':'Порядок деталей — перед, пороги з арками, зад.';
  $('kitBuy').textContent=total?'Купити · '+total+' 🪙':'Застосувати';
  $('kitCompare').textContent=d.compare?'До проєкту':'Без обвісу';
  $('kitCompare').setAttribute('aria-pressed',String(d.compare));
  $('kitBuy').disabled=d.compare;
  setShowCar(d.id,showCol);
}
function closeKit(){
  if(!kitDraft)return;
  const d=kitDraft;kitDraft=null;
  $('garage').classList.remove('kitOpen');
  setShowCar(d.id,showCol);
  d.panel.scrollTop=d.scroll;spinV=0;spinT=performance.now();layoutDirty=true;
}
function openKit(){
  if(!hasKitEditor(gSel)||!save.owned.includes(gSel))return;
  resetInspection();
  const panel=$('kitOpen').closest('.panel');
  $('kitCar').textContent=kitCarName(gSel);
  kitDraft={id:gSel,panel,scroll:panel.scrollTop,parts:aeroParts(tuneFor(gSel)),zone:-1,compare:false};
  $('garage').classList.add('kitOpen');panel.scrollTop=0;layoutDirty=true;
  showSpin.rotation.y=.78;spinV=0;showKit();
}
$('kitOpen').onclick=openKit;
$('kitCancel').onclick=closeKit;
$('kitCompare').onclick=()=>{kitDraft.compare=!kitDraft.compare;showKit()};
$('kitZones').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  kitDraft.zone=Number(b.dataset.zone);
  showSpin.rotation.y=[.78,.41,Math.PI/2,2.7][kitDraft.zone+1];spinV=0;showKit();
};
$('kitOptions').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=kitDraft;d.compare=false;
  if(d.zone<0)d.parts.fill(b.dataset.kit);
  else{
    if(d.parts.includes('kit_rally'))d.parts.fill('');
    d.parts[d.zone]=b.dataset.kit;
  }
  showKit();
};
$('kitBuy').onclick=()=>{
  const d=kitDraft;if(!d||d.compare)return;
  const {missing,total}=kitBill(d.parts);
  if(total>save.coins){toast('Бракує '+(total-save.coins)+' монет');return}
  const install=()=>{
    if(kitDraft!==d||gSel!==d.id||kitBill(d.parts).total!==total||save.coins<total)return;
    const t=tuneFor(d.id),cfg=kitConfig(d.parts);
    save.coins-=total;save.tune.own.push(...missing);
    if(cfg.kit)t.kit=cfg.kit;else delete t.kit;
    if(cfg.panels)t.panels=cfg.panels;else delete t.panels;
    persist();closeKit();showCoins();renderTune();toast('Обвіс збережено для '+kitCarName(d.id));
  };
  if(total)confirmBox(missing.map(k=>kitNames(d.id)[k]).join(' + '),'Купити й установити за '+total+' монет?','Купити',install);
  else install();
};
// Keep the contrasting livery ink synchronized with the effective body paint.
function liveryContrast(P){
  const L=P?.userData?.L;
  if(!L||!L.uLiv.value)return;
  const c=P.color,lum=c.r*.3+c.g*.59+c.b*.11;
  L.uLc.value.setHex(lum>.55?0x16181c:0xf4f4f0);
}
function applyTune(v,t){
  // Ignore retired standalone wings without deleting purchase records.
  if(t?.sp){t={...t};delete t.sp}
  if(t?.ride&&!Object.keys(t).some(k=>k!=='ride'&&t[k]))return fitRide(v,t.ride);
  if(!t||!Object.values(t).some(Boolean))return v;const P=v.paint,pr=bodyProbe(v),bb=pr.bb;if(!pr.ms.length)return t.ride?fitRide(v,t.ride):v;
  const y0=bb.min.y,y1=bb.max.y,hl=v.hl,hw=v.hw,grp=new THREE.Group();v.body.add(grp);v.tuneG=grp;
  const add=(geo,m,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;grp.add(o);return o};
  // Mounts are in body space. Wheel centres never follow suspension travel here.
  const rear=v.wheels.find(w=>!w.front),front=v.wheels.find(w=>w.front);
  const nose=bb.max.z,tail=bb.min.z;
  const sill=(GLB[v.id]||isW210(v.id))?({bolt:.796,bug:.717,cube:.738,storm:.847,spring:.698,magnet:.733,
    dozer:.842,hatch:.824,gt:.851,rod:.66,van:.796,w210:.854,e55:.87,monster:.81}[v.id]||hw):hw*.93;
  const buggy=v.id==='bug'&&GLB.bug,roofY=buggy?1.435:v.roof?.y||v.top;
  const roofZ=buggy?-.65:v.roof?.z||0;
  const W=Math.min(hw*1.9,(bb.max.x-bb.min.x)*.92);
  if(v.id==='bolt'&&GLB.bolt&&aeroParts(t)[2]==='kit_race'){
    const wing=v.deckWing=new THREE.Group();grp.add(wing);
    const panel=(w,h,d,x,y,z,a=0)=>wing.add(add(box(w,h,d),TCARB(),x,y,z,a));
    const z=-1.945,y=(pr.top(.306,z)??.708)+.267;
    panel(1.49,.029,.212,0,y,z-.06,.12);
    panel(1.49,.025,.048,0,y+.021,z-.185,.34);
    for(const s of [-1,1]){
      const x=s*.306,b=pr.top(x,z)??y-.267,H=y-b+.071;
      panel(.084,.046,.128,x,b,z);
      panel(.033,Math.hypot(H,.094),.069,x,b+H/2,z+.047,Math.atan2(.094,H));
      panel(.034,.04,.177,x,y+.066,z+.021,.06);
      panel(.034,.064,.043,x,y+.03,z-.042);
      panel(.021,.116,.269,s*.744,y+.016,z-.074,.1);
    }
  }
  if((gpFit[v.id]||v.id==='e55'||(v.id==='bolt'&&GLB.bolt)||(v.id==='storm'&&GLB.storm))&&t.kit&&t.kit!=='kit_rally')fitAero(v,t,add);
  else if(t.kit&&front&&rear){
    const carbon=TCARB(),race=t.kit==='kit_race',wide=t.kit==='kit_wide';
    const y=y0+.031,from=rear.p.position.z+rear.r+.096,to=front.p.position.z-front.r-.115;
    // Chamfered splitter and diffuser blades. The inner edge overlaps the bumper.
    const blade=(width,z,dir,depth,height)=>{
      const geo=cg('blade22:'+dir,()=>{
        const sh=new THREE.Shape();
        sh.moveTo(-1,-.5);sh.lineTo(1,-.5);sh.lineTo(1,.16);sh.lineTo(.79,.48);sh.lineTo(0,.54);
        sh.lineTo(-.79,.48);sh.lineTo(-1,.16);sh.closePath();
        return new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateX(dir*Math.PI/2)
      });
      const m=add(geo,carbon,0,height,z);m.scale.set(width,.051,depth)
    };
    if(race||wide||t.kit==='kit_street'){
      const width=sill*(wide?1.09:1);
      blade(width,nose-.052,1,race?.32:.235,y+(v.id==='bolt'?.038:0));
      for(const s of [-1,1]){
        add(box(.14,.062,to-from),carbon,s*(sill-.023),y+.012,(from+to)/2);
        if(race||wide)add(box(.028,.032,to-from-.045),P,s*(sill+.037),y+.05,(from+to)/2);
      }
      if(race){
        blade(width*.92,tail+.079,-1,.335,y+.016);
        for(let i=-2;i<=2;i++)add(box(.022,.095,.284),carbon,i*width*.31,y+.028,tail+.052,-.15);
        for(const s of [-1,1])add(box(.03,.092,.183),carbon,s*width*.929,y+.059,nose-.057,0,s*.26);
      }
    }
    if(wide)for(const w of v.wheels){
      const s=Math.sign(w.p.position.x),outer=Math.abs(w.p.position.x)+w.w/2+.058;
      const inner=Math.min(outer-.09,sill-.067),r=w.r+.061;
      // Extruded arch with a flat mounting flange instead of a round tube.
      const geo=cg('flare22:'+r,()=>{
        const sh=new THREE.Shape();sh.absarc(0,0,r+.069,0,Math.PI,false);
        sh.absarc(0,0,r,Math.PI,0,true);sh.closePath();
        return new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,curveSegments:18}).translate(0,0,-.5).rotateY(Math.PI/2)
      });
      const arch=add(geo,carbon,s*(inner+outer)/2,w.r,w.p.position.z);
      arch.scale.x=outer-inner;
    }
    if(t.kit==='kit_rally'){
      for(const w of v.wheels)if(!w.front){
        const s=Math.sign(w.p.position.x),z=w.p.position.z-w.r-.078;
        const bottom=Math.max(.1,w.r*.46),top=Math.max(y0+.096,w.r*1.16);
        const x=Math.min(Math.abs(w.p.position.x),sill);
        add(box(Math.min(.39,w.w+.045),top-bottom,.034),carbon,s*x,(top+bottom)/2,z);
        add(box(.265,.055,.14),carbon,s*x,top,z+.023)
      }
      const z=buggy?roofZ:roofZ+Math.min(.245,(nose-roofZ)*.14),y=roofY+.055;
      const width=Math.min(W*.68,1.04);
      for(const s of [-1,1]){
        const x=s*width*.37,base=buggy||v.id==='van'?roofY-.02:pr.top(x,z)??roofY-.04;
        const h=Math.max(.082,y-base+.022);
        add(box(.065,h,.10),carbon,x,y-h/2,z)
      }
      add(box(width,.046,.078),carbon,0,y,z);
      for(let k=0;k<4;k++){
        const x=(k-1.5)*width/4;
        add(cyl(.071,.071,.084,16),carbon,x,y+.08,z,Math.PI/2);
        add(cyl(.055,.055,.014,16),MAT.head,x,y+.08,z+.043,Math.PI/2);
      }
    }
  }
  if(t.rim)for(const w of v.wheels){const s=w.s,g=rimGeo(w.r,w.w,t.rim,w.wst);w.rimCount=g.rim.index?.count||g.rim.attributes.position.count;if(s.children[1])s.children[1].geometry=wheelVC(g.rim,g.dark,null,false,v.paint?v.paint.color:new THREE.Color(0xffffff),g.rotor,false,g.brake)}
  if(t.fin&&P){const f=t.fin,set=(k,val)=>{if(k in P)P[k]=val};
    if(f==='fin_metal'){set('metalness',.7);set('roughness',.24)}
    else if(f==='fin_matte'){set('metalness',.05);set('roughness',.82);set('clearcoat',0);set('envMapIntensity',.35)}
    else if(f==='fin_pearl'){set('metalness',.35);set('roughness',.12);set('clearcoat',1);set('envMapIntensity',1.25);if(P.userData.rimU)P.userData.rimU.value=.55}
    else if(f==='fin_chrome'){v.chromeBase=true;set('metalness',1);set('roughness',.05);set('envMapIntensity',1.7);P.color.lerp(new THREE.Color(0xe8eef4),.6)}P.needsUpdate=true}
  if(v.kitPaint)for(const k of ['roughness','metalness','envMapIntensity'])v.kitPaint[k]=P[k];
  if(!plainBody(v.id)&&t.liv&&P.userData.L){const L=P.userData.L;L.uLiv.value=LIVN[t.liv]||0;L.uB.value.set(y0,y1,hl,hw);liveryContrast(P)}
  if(t.tint){const tm=cg('tTint_'+t.tint,()=>t.tint==='tint_dark'?new THREE.MeshStandardMaterial({color:0x0c1016,transparent:true,opacity:.9,roughness:.05,metalness:.6,envMapIntensity:1.2})
      :new THREE.MeshStandardMaterial({color:0x7a8ea8,roughness:.02,metalness:1,envMapIntensity:1.8}));v.body.traverse(o=>{if(o.isMesh&&o.material===MAT.glass)o.material=tm})}
  if(t.led){v.beamColor=LEDC[t.led];const col=LEDC[t.led],hm=cg('tLed'+t.led,()=>new THREE.MeshBasicMaterial({color:col})),gm=cg('tLedG'+t.led,()=>glowMat(col));
    v.root.traverse(o=>{if(o.isMesh&&(o.material===MAT.head||o.material===MAT.w210Head))o.material=hm;if(o.isSprite&&o.material===GLOW.head)o.material=gm})}
  return t.ride?fitRide(v,t.ride):v}
function randomTune(){const t={};for(const k of Object.keys(TUNEK))if(Math.random()<.35){const L=TUNE.filter(x=>x.k===k);t[k]=pick(L).id}return t}
const trailM={};
const trailPalette55={tr_fire:[0xff6026,0xffa329,0xffdb66],tr_spark:[0xffd57b,0xfff0bb,0xffaa47],
  tr_heart:[0xff3976,0xff80ad,0xffb5c8],tr_rain:[0xff5578,0xffa244,0xffeb68,0x66ee8b,0x4bddff,0x7878ff,0xff6bf2]};
function trailGeo55(id){return cg('trailGeo55:'+id,()=>{
  if(id==='tr_heart'){const sh=new THREE.Shape();sh.moveTo(0,-.17);sh.bezierCurveTo(-.34,.04,-.16,.27,0,.112);sh.bezierCurveTo(.16,.27,.34,.04,0,-.17);return new THREE.ShapeGeometry(sh,8).rotateX(-Math.PI*.23)}
  if(id==='tr_fire')return new THREE.IcosahedronGeometry(.15,0).scale(.7,1.45,.7);
  if(id==='tr_spark')return new THREE.OctahedronGeometry(.095).scale(.4,1.68,.4);
  return new THREE.OctahedronGeometry(.15).scale(.74,1.2,.74)
})}
function trailFx(c,dt){const t=c.cos&&c.cos.trail,L=trailPalette55[t];if(!L||c.falling||c.y>.5)return;
  const sp=Math.hypot(c.vx,c.vz);if(sp<5||Math.random()>dt*(t==='tr_fire'?36:26))return;
  const fx=Math.sin(c.a),fz=Math.cos(c.a),q=rnd(-.3,.3),x=c.x-fx*c.hl*1.03+fz*q,z=c.z-fz*c.hl*1.03-fx*q;
  const ix=Math.floor((G?.T??performance.now()/1000)*13+c.x*.2+c.z*.2),col=t==='tr_rain'?L[(ix%L.length+L.length)%L.length]:pick(L);
  const m=trailM[col]||(trailM[col]=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}));
  spawn(trailGeo55(t),m,x,.32,z,-c.vx*.12+rnd(-.45,.45),t==='tr_spark'?rnd(.6,1.3):rnd(.8,2),-c.vz*.12+rnd(-.45,.45),t==='tr_rain'?.65:t==='tr_heart'?.57:.42,{g:t==='tr_fire'?-1.8:-3.1,s:rnd(.85,1.3)})}

// ---- season pass (local for now) ----
const SEASON={n:'Сезон 1 · Дербі-лихоманка',end:new Date(2027,1,1)},XPT=120;
const PASS=[];for(let i=1;i<=25;i++){const cos=COS.find(c=>c.pass===i);PASS.push(cos?{cos:cos.id}:{c:i===25?1000:i%5===0?250:40+i*6})}
function ensurePass(){if(!save.pass)save.pass={xp:0,got:[]}}
const passTier=()=>Math.min(PASS.length,Math.floor(save.pass.xp/XPT));
const passReady=()=>{ensurePass();const t=passTier();for(let i=0;i<t;i++)if(!save.pass.got.includes(i))return true;return false};
function giveCos(id){ensureCos();if(save.cos.own.includes(id)){save.coins+=200;return'+200 монет (вже є)'}save.cos.own.push(id);return cosOf(id).em+' '+cosOf(id).n}
function renderPass(){ensurePass();const t=passTier(),days=Math.max(0,Math.ceil((SEASON.end-Date.now())/864e5));
  $('psSub').innerHTML=`${SEASON.n} · ще ${days} дн.<br>Рівень <b>${t}</b> з ${PASS.length} · ${save.pass.xp%XPT} / ${XPT} досвіду до наступного`;
  $('psBar').style.width=(t>=PASS.length?100:(save.pass.xp%XPT)/XPT*100)+'%';
  $('psList').innerHTML=PASS.map((r,i)=>{const got=save.pass.got.includes(i),ok=i<t;const lab=r.cos?cosOf(r.cos).em+' '+cosOf(r.cos).n:`${r.c}${coinHTML}`;
    return `<div class="ptier ${ok?'ok':''} ${got?'got':''}"><span class="pn">${i+1}</span><span class="pr">${lab}</span>${got?'<span>✔</span>':ok?`<button data-i="${i}">Забрати</button>`:'<span>🔒</span>'}</div>`}).join('')}
function claimTier(i){ensurePass();if(save.pass.got.includes(i)||i>=passTier())return;const r=PASS[i];save.pass.got.push(i);let msg;
  if(r.cos)msg=giveCos(r.cos);else{save.coins+=r.c;msg=`+${r.c} монет`}persist();showCoins();SFX.reward();toast(msg);renderPass();renderDots()}

// ---- league (local; an online leaderboard comes with accounts) ----
const LEAGUES=[['Бронза',0,'🥉'],['Срібло',300,'🥈'],['Золото',700,'🥇'],['Платина',1200,'💠'],['Діамант',2000,'💎'],['Легенда',3000,'👑']];
const leagueOf=c=>{let L=LEAGUES[0];for(const l of LEAGUES)if(c>=l[1])L=l;return L};
function renderRank(){const c=Math.max(0,Number(save.cups)||0),L=leagueOf(c),i=LEAGUES.indexOf(L),nx=LEAGUES[i+1];
  $('rkHead').innerHTML=`<div class="lg">${L[2]}</div><b>${L[0]}</b><div>🏆 ${c} кубків${nx?` · до ліги «${nx[0]}» ще ${nx[1]-c}`:''}</div>`;
  $('rkList').innerHTML=LEAGUES.map(([name,need,icon],k)=>`<div class="rk ${k===i?'me':k===i+1?'next':k<i?'passed':''}"><span>${icon}</span><b>${name}${k===i?' · твоя ліга':''}</b><i>${k<i?'✓':k===i?c+' 🏆':need+' 🏆'}</i></div>`).join('')}


// ---- daily reward: 7-day streak ----
const DAILY=[50,80,120,160,200,260,{c:400,cos:'gl_gold'}];
const dayStr=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
let dailyShown=false;
function dailyNext(){const d=save.daily||{last:'',streak:0},y=new Date();y.setDate(y.getDate()-1);if(d.last===today())return 0;return d.last===dayStr(y)?d.streak%7+1:1}
function renderDaily(){const n=dailyNext();$('dyList').innerHTML=DAILY.map((r,i)=>{const lab=typeof r==='number'?`${r}${coinHTML}`:`${r.c}${coinHTML}<br>⭐`;
  return `<div class="dday ${i+1<n?'past':''} ${i+1===n?'now':''}"><small>День ${i+1}</small><b>${lab}</b></div>`}).join('');$('dyGo').disabled=!n;$('dyGo').textContent=n?'Забрати':'Вже отримано сьогодні'}
$('dyGo').onclick=()=>{const n=dailyNext();if(!n)return;const r=DAILY[n-1];save.daily={last:today(),streak:n};let msg;
  if(typeof r==='number'){save.coins+=r;msg=`+${r} монет`}else{save.coins+=r.c;msg=`+${r.c} монет і ${giveCos(r.cos)}`}
  persist();showCoins();SFX.reward();toast(msg);close('mDaily');renderDots()};
$('dyClose').onclick=()=>{SFX.click();close('mDaily')};
function renderDots(){$('dDot').classList.toggle('hide',!dailyNext());$('pDot').classList.toggle('hide',!passReady());$('aDot').classList.toggle('hide',!achReady());homeRewardDot96()}

// match rewards: league cups and season xp (called from finish)
function progressAfter(won,place,total,kos,draw=false){ensurePass();
  const cupD=draw?0:place?Math.round(30-50*(place-1)/Math.max(1,total-1)):(won?25:-10);const before=save.cups||0;save.cups=Math.max(0,before+cupD);
  const t0=passTier(),xp=40+(won?60:0)+Math.min(60,(kos||0)*10);save.pass.xp+=xp;const up=passTier()>t0;
  const L0=leagueOf(before),L1=leagueOf(save.cups);if(L1!==L0&&L1[1]>L0[1])setTimeout(()=>{toast(`${L1[2]} Нова ліга: ${L1[0]}!`);SFX.reward()},900);
  if(up)setTimeout(()=>toast('🎫 Новий рівень сезону! Забери нагороду'),L1!==L0?2600:900);
  return [[`Кубки ${L1[2]}`,(cupD>=0?'+':'')+(save.cups-before)],['Досвід сезону','+'+xp]]}

// ---- garage: upgrades and style ----
function renderUp(){const own=save.owned.includes(gSel);if(!own){$('gUp').innerHTML='';$('gStyle').innerHTML='';$('gTune').innerHTML='';return}renderTune();
  const lv=upOf(gSel);
  $('gUp').innerHTML='<h3>Прокачка</h3>'+UPN.map(([n,em,d],i)=>{const l=lv[i],cost=upCost(gSel,l);
    return `<div class="uprow"><span class="ue">${em}</span><div class="un"><b>${n}</b><small>${d} +${l*3}%</small><div class="pips">${[0,1,2,3,4].map(k=>`<i class="${k<l?'on':''}"></i>`).join('')}</div></div>${l>=5?'<span class="umax">МАКС</span>':`<button data-u="${i}" ${save.coins<cost?'class="poor"':''}>+3% · ${cost}${coinHTML}</button>`}</div>`}).join('');
  ensureCos();
  $('gStyle').innerHTML='<h3>Стиль</h3><small class="gsn">Діє на будь-якій машинці</small>'+Object.entries(COSK).map(([k,kn])=>`<div class="ck"><small>${kn}</small><div class="citems">
    <button class="ci ${!save.cos[k]&&!cosPrev[k]?'on':''}" data-k="${k}" data-id="">✖<small>Немає</small></button>${COS.filter(c=>c.k===k).map(c=>{const own=save.cos.own.includes(c.id);
    return `<button class="ci ${save.cos[k]===c.id&&!cosPrev[k]?'on':''} ${cosPrev[k]===c.id?'prev':''} ${own?'':'lock'}" data-k="${k}" data-id="${c.id}">${k==='frame'?`<span class="fav ${c.id}">${c.em}</span>`:c.em}<small>${own?c.n:c.price?c.price+'🪙':c.pass?'Сезон, рів. '+c.pass:c.ach?'🏅 Досягнення':'Щоденна нагорода'}</small></button>`}).join('')}</div></div>`).join('')}
$('gUp').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.u,lv=upOf(gSel).slice(),cost=upCost(gSel,lv[i]);
  if(save.coins<cost){toast('Недостатньо монет');return}save.coins-=cost;lv[i]++;save.up=save.up||{};save.up[gSel]=lv;persist();SFX.up();toast(`${UPN[i][1]} ${UPN[i][0]}: рівень ${lv[i]}`);renderGarage()};
// tuning icons: chunky cartoon SVGs with outlines, gradients and glints, painted in the car's colour
const TIC=(()=>{const O='#120c22',A1='#6ff8ff',A2='#0b9fd6',W='#ffffff';
  const SIL={sport:'M4 27.5 Q3 22 8.5 20.5 L20 18.6 Q24.5 11 30.5 10 L41 10 Q46 10 50 15 L53 18.6 Q60 19.6 61 23 L61 27.5 Q61 30 58.5 30 L6.5 30 Q4 30 4 27.5 Z',
    box:'M4 27.5 L4 18 Q4 15 7 15 L15 15 L18 7.5 Q19 5.5 22 5.5 L44 5.5 Q47 5.5 49 8 L53 14.5 Q60 15.5 61 19 L61 27.5 Q61 30 58.5 30 L6.5 30 Q4 30 4 27.5 Z'};
  const WIN={sport:'M23 18.6 Q26.5 12.6 31 12 L40 12 Q44 12 47 15.6 L49 18.6 Z',box:'M17.6 15 L20 8.6 Q20.6 7.5 22.2 7.5 L43 7.5 Q45 7.5 46.2 9.2 L50 15 Z'};
  const PIL={sport:'M35.5 12 L35 18.6',box:'M33 7.5 L33 15'};
  const shape=id=>['bolt','storm','bug','gt','rod','hatch'].includes(id)?'sport':'box';
  const mix=(c,t,k)=>'#'+new THREE.Color(c).lerp(new THREE.Color(t),k).getHexString();
  const hx=c=>c.slice(1);
  const lin=(id,stops,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}"${a!=null?` stop-opacity="${a}"`:''}/>`).join('')}</linearGradient>`;
  const rad=(id,stops,cx=.35,cy=.3,r=.8)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}"${a!=null?` stop-opacity="${a}"`:''}/>`).join('')}</radialGradient>`;
  const DEFS=`${lin('tAcc',[[0,A1],[1,A2]])}${lin('tHl',[[0,W,.55],[.45,W,0]])}${lin('tGl',[[0,'#bfe8ff'],[.55,'#4a6db0'],[1,'#1d2550']])}${rad('tRim',[[0,'#ffffff'],[.6,'#b9c4d6'],[1,'#6c7890']],.4,.35,.75)}`;
  const svg=(b,vb='0 0 64 40')=>`<svg viewBox="${vb}" class="tic" aria-hidden="true"><defs>${DEFS}</defs><g stroke="${O}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${b}</g></svg>`;
  const shadow=(cx,cy,rx,ry)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity=".35" stroke="none"/>`;
  const wheel=x=>`<circle cx="${x}" cy="29" r="7.4" fill="${O}"/><circle cx="${x}" cy="29" r="6" fill="#2a2734"/><circle cx="${x}" cy="29" r="3.4" fill="url(#tRim)"/><circle cx="${x}" cy="29" r="1" fill="${O}" stroke="none"/>`;
  // car(c): body painted c; under: drawn below the body (e.g. stands), over: on top of the paint
  const car=(c,sh,over='',o={})=>{const g='tB'+hx(c);
    return `<defs>${lin(g,[[0,mix(c,'#fff',.35)],[.55,c],[1,mix(c,'#000',.45)]])}</defs>${shadow(32,36,28,2.6)}${o.under||''}
      <path d="${SIL[sh]}" fill="url(#${g})"/>${o.paint||''}<path d="${SIL[sh]}" fill="url(#tHl)" stroke="none"/>
      <path d="${WIN[sh]}" fill="${o.win||'url(#tGl)'}"/><path d="${PIL[sh]}" stroke-width="1.8"/>
      <path d="M${sh==='box'?'24 13.5 L28.5 8.4':'30 17.5 L34 12.6'}" stroke="#fff" stroke-width="1.4" opacity=".7"/>
      <path d="M58 21.5 L61 21.6 L61 23.5 L58 23.3 Z" fill="#fff6c8" stroke-width=".8"/><path d="M4.2 20 L6.5 20 L6.5 22.4 L4.2 22.4 Z" fill="#ff4058" stroke-width=".8"/>
      ${wheel(16)}${wheel(49)}${over}`};
  const ring=(n,f)=>Array.from({length:n},(_,k)=>f(k/n*Math.PI*2,k)).join('');
  const P=(a,r)=>[(20+Math.sin(a)*r).toFixed(2),(20-Math.cos(a)*r).toFixed(2)];
  const spk=(a,w,r0=3.5,r1=11,c='url(#tRim)')=>{const [x1,y1]=P(a,r0),[x2,y2]=P(a,r1);return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${O}" stroke-width="${w+1.6}"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c==='url(#tRim)'?'#dfe6f2':c}" stroke-width="${w}"/>`};
  const rim=(inner,o={})=>svg(`${shadow(20,37.5,15,2)}<circle cx="20" cy="20" r="18" fill="#1d1a26"/>${o.tread||ring(20,a=>{const [x,y]=P(a,17);return `<circle cx="${x}" cy="${y}" r="1.1" fill="#3a3646" stroke="none"/>`})}
    <circle cx="20" cy="20" r="14.6" fill="#2c2937"/><path d="M8 13 A13.5 13.5 0 0 1 20 6" fill="none" stroke="#fff" stroke-width="1.2" opacity=".25"/>
    <circle cx="20" cy="20" r="12.6" fill="url(#tRim)"/><circle cx="20" cy="20" r="11" fill="#2b303c"/>${inner}
    <circle cx="20" cy="20" r="3.6" fill="url(#tRim)"/><circle cx="20" cy="20" r="1.6" fill="url(#tAcc)" stroke-width=".8"/>`,'0 0 40 40');
  const sphere=(id,stops,extra='')=>svg(`<defs>${rad('tS'+id,stops)}</defs>${shadow(20,37,13,2.2)}<circle cx="20" cy="19" r="16" fill="url(#tS${id})" stroke-width="1.6"/>${extra}<ellipse cx="13.5" cy="11.5" rx="5" ry="3" fill="#fff" opacity=".75" stroke="none" transform="rotate(-30 13.5 11.5)"/><circle cx="25" cy="27" r="1.2" fill="#fff" opacity=".5" stroke="none"/>`,'0 0 40 40');
  const acc='fill="url(#tAcc)"';
  return (id,col,cid)=>{const c='#'+new THREE.Color(col).getHexString(),sh=shape(cid),bx=sh==='box';
    switch(id){
      case 'std':return svg(car(c,sh));
      case 'std_rim':return rim(ring(5,a=>spk(a,3)));
      case 'std_fin':return sphere('s'+hx(c),[[0,mix(c,'#fff',.6)],[.5,c],[1,mix(c,'#000',.55)]]);
      case 'rim_mesh':return rim(ring(12,a=>spk(a+.22,.9)+spk(a-.22,.9)));
      case 'rim_turbo':return rim(ring(12,a=>{const [x1,y1]=P(a,3.6),[x2,y2]=P(a+.55,8),[x3,y3]=P(a+.35,11.2);const d=`M${x1} ${y1} Q${x2} ${y2} ${x3} ${y3}`;return `<path d="${d}" fill="none" stroke="${O}" stroke-width="3.2"/><path d="${d}" fill="none" stroke="#dfe6f2" stroke-width="1.6"/>`}));
      case 'rim_aero':return rim(`<circle cx="20" cy="20" r="10.8" fill="url(#tRim)"/>`+ring(6,a=>{const [x,y]=P(a,7);return `<circle cx="${x}" cy="${y}" r="2.3" fill="#2b303c"/>`}));
      case 'rim_star':return rim(ring(5,a=>spk(a+.15,2)+spk(a-.15,2)));
      case 'rim_deep':return rim(`<circle cx="20" cy="20" r="10.2" fill="none" stroke="#dfe6f2" stroke-width="2.6"/><circle cx="20" cy="20" r="8.4" fill="#454c5a"/>`+ring(6,a=>spk(a,2.4,3.5,8)));
      case 'rim_off':return rim(ring(5,a=>spk(a,3.4))+ring(10,a=>{const [x,y]=P(a,11.6);return `<circle cx="${x}" cy="${y}" r=".9" fill="url(#tAcc)" stroke-width=".5"/>`}),{tread:ring(14,a=>`<rect x="17.5" y="0.3" width="5" height="4" rx="1" fill="#3a3646" transform="rotate(${(a*180/Math.PI).toFixed(1)} 20 20)"/>`)});
      case 'kit_street':return svg(car(c,sh,`<path d="M22.5 28.5 L43 28.5 L43 31 L22.5 31 Z" ${acc}/><path d="M55.5 28.5 L63 28.5 L62 31.2 L55 31.2 Z" ${acc}/>`));
      case 'kit_race':return svg(car(c,sh,`<path d="M22.5 28.5 L43 28.5 L43 31.3 L22.5 31.3 Z" ${acc}/><path d="M54.5 28.2 L64 28.8 L64 31.6 L54.5 31.2 Z" ${acc}/><path d="M1 27 L9 27 L8.4 31.4 L1.6 31.4 Z" ${acc}/><path d="M3 31.4 L3 33.6 M5 31.4 L5 33.6 M7 31.4 L7 33.6" stroke-width="1.2"/>`));
      case 'kit_wide':return svg(car(c,sh,[16,49].map(x=>`<path d="M${x-10} 27 Q${x-10} 18.5 ${x} 18.5 Q${x+10} 18.5 ${x+10} 27 L${x+7.8} 27 Q${x+7.8} 21 ${x} 21 Q${x-7.8} 21 ${x-7.8} 27 Z" ${acc}/>`).join('')));
      case 'kit_rally':{const rx=bx?20:29,ry=bx?2.6:6.6;return svg(car(c,sh,`<rect x="${rx}" y="${ry}" width="14" height="2.2" rx=".8" fill="#2a2734"/>`+[0,1,2].map(k=>`<circle cx="${rx+2.5+k*4.5}" cy="${ry-.6}" r="1.8" fill="#fff6c8"/>`).join('')+`<rect x="7" y="27" width="2.4" height="7.4" rx=".6" ${acc}/><rect x="40" y="27" width="2.4" height="7.4" rx=".6" ${acc}/>`))}
      case 'fin_metal':return sphere('m'+hx(c),[[0,'#fff'],[.15,mix(c,'#fff',.45)],[.6,c],[1,mix(c,'#000',.6)]],ring(10,(a,k)=>`<circle cx="${(20+Math.sin(a*2.3)*(3+k%4*3)).toFixed(1)}" cy="${(19+Math.cos(a*1.7)*(3+k%3*3.5)).toFixed(1)}" r=".75" fill="#fff" opacity=".85" stroke="none"/>`));
      case 'fin_matte':return sphere('t'+hx(c),[[0,mix(c,'#fff',.15)],[.75,c],[1,mix(c,'#000',.3)]]).replace('opacity=".75"','opacity=".18"');
      case 'fin_pearl':return sphere('p'+hx(c),[[0,'#fff'],[.25,mix(c,'#ffc8f0',.55)],[.55,c],[.8,mix(c,'#6fe0ff',.5)],[1,mix(c,'#000',.5)]]);
      case 'fin_chrome':return svg(`<defs>${lin('tCh',[[0,'#fff'],[.42,'#a9bdd8'],[.5,'#262c3a'],[.72,'#6e7a8c'],[1,'#e6edf6']])}</defs>${shadow(20,37,13,2.2)}<circle cx="20" cy="19" r="16" fill="url(#tCh)" stroke-width="1.6"/><ellipse cx="13.5" cy="10.5" rx="5" ry="2.6" fill="#fff" stroke="none" transform="rotate(-25 13.5 10.5)"/><path d="M27 6 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1 Z" fill="#fff" stroke="none"/>`,'0 0 40 40');
      case 'liv_stripe':return svg(car(c,sh,'',{paint:`<path d="M4.2 21.5 L61 21.5 L61 23.3 L4.2 23.3 Z M4.2 25 L61 25 L61 26.8 L4.2 26.8 Z" fill="#fff" stroke-width=".7"/>`}));
      case 'liv_two':return svg(`<clipPath id="tc2${sh}"><path d="${SIL[sh]}"/></clipPath>`+car(c,sh,'',{paint:`<rect x="0" y="23" width="64" height="9" fill="#f4f4f8" stroke="none" clip-path="url(#tc2${sh})"/><path d="M4 23 L61 23" stroke-width="1"/>`}));
      case 'liv_flame':return svg(car(c,sh,'',{paint:`<path d="M61 21.5 Q49 19.5 43 22 Q47.5 22.8 39 24.4 Q45.5 25 35 27.6 Q45.5 27 43.5 29 L61 29 Z" fill="#ff6a1a" stroke-width="1"/><path d="M61 23.2 Q53 22.2 47.5 24 Q51 24.6 44.5 26.6 L61 27.2 Z" fill="#ffd23f" stroke="none"/>`}));
      case 'liv_check':return svg(`<clipPath id="tc4${sh}"><path d="${SIL[sh]}"/></clipPath>`+car(c,sh,'',{paint:`<g clip-path="url(#tc4${sh})" stroke="none">${Array.from({length:30},(_,k)=>{const i=k%10,j=k/10|0;return (i+j)%2?'':`<rect x="${3+i*3}" y="${21+j*3}" width="3" height="3" fill="#fff"/>`}).join('')}</g>`}));
      case 'liv_round':return svg(car(c,sh,'',{paint:`<circle cx="33" cy="23.6" r="5.4" fill="#fff" stroke-width="1"/><text x="33" y="26.6" font-size="8" font-weight="900" text-anchor="middle" fill="${O}" stroke="none" font-family="Rubik,sans-serif">7</text>`}));
      case 'tint_dark':return svg(car(c,sh,`<path d="${WIN[sh]}" fill="none" stroke="url(#tAcc)" stroke-width="1.2"/>`,{win:'#0a0910'}));
      case 'tint_mirror':return svg(`<defs>${lin('tMr',[[0,'#f2fbff'],[.45,'#6fb6ff'],[1,'#9a6cff']],1,1)}</defs>`+car(c,sh,`<path d="${WIN[sh]}" fill="none" stroke="url(#tAcc)" stroke-width="1.2"/>`,{win:'url(#tMr)'}));
      default:if(id&&id.startsWith('led_')){const l='#'+new THREE.Color(LEDC[id]).getHexString(),g='tL'+hx(l);
        return svg(`<defs>${lin(g,[[0,l,.95],[1,l,0]],1,0)}${rad(g+'r',[[0,'#fff'],[.4,l],[1,l,0]],.5,.5,.5)}</defs><path d="M22 12 L64 1 L64 39 L22 28 Z" fill="url(#${g})" stroke="none"/>
          <rect x="3" y="10.5" width="21" height="19" rx="6" fill="#2a2734" stroke-width="1.6"/><rect x="5.5" y="13" width="16" height="14" rx="4" fill="#15131d"/>
          <rect x="7" y="15" width="13" height="3" rx="1.5" fill="${l}" stroke-width=".8"/><circle cx="10" cy="22.6" r="2.7" fill="url(#${g}r)" stroke-width=".8"/><circle cx="17" cy="22.6" r="2.7" fill="url(#${g}r)" stroke-width=".8"/>
          <path d="M8 13 L12 11.5" stroke="#fff" stroke-width="1" opacity=".5"/>`)}
        return ''}}})();
function renderTune(){ensureTune();const t=tuneFor(gSel);
  $('gTune').innerHTML='<h3>Тюнінг</h3><small class="gsn">Для цієї машинки · куплене діє на всіх</small>'+(hasKitEditor(gSel)?'<button class="kitBtn" data-editor="kit">Обвіси · '+(kitNames(gSel)[t.kit]||(t.kit==='mix'?'Свій набір':'Заводський'))+'</button>':'')+Object.entries(TUNEK).filter(([k])=>!hasKitEditor(gSel)||k!=='kit').filter(([k])=>k!=='liv'||!plainBody(gSel)).map(([k,kn])=>`<div class="ck"><small>${kn}</small><div class="citems">
    <button class="ci ${!t[k]&&!tunePrev[k]?'on':''}" data-k="${k}" data-id="">${TIC(k==='rim'?'std_rim':k==='fin'?'std_fin':'std',showCol,gSel)}<small>Стандарт</small></button>${TUNE.filter(c=>c.k===k).map(c=>{const own=save.tune.own.includes(c.id);
    return `<button class="ci r${c.price<=300?1:c.price<=600?2:3} ${t[k]===c.id&&!tunePrev[k]?'on':''} ${tunePrev[k]===c.id?'prev':''} ${own?'':'lock'}" data-k="${k}" data-id="${c.id}">${TIC(c.id,showCol,gSel)||c.em}${own?'':'<i class="tlk">🔒</i>'}<small>${own?c.n:c.n+'<br><b class="tpr">'+c.price+' 🪙</b>'}</small></button>`}).join('')}</div></div>`).join('')}
$('gTune').onclick=e=>{if(e.target.closest('[data-editor]')){openKit();return}const b=e.target.closest('.ci');if(!b)return;ensureTune();const k=b.dataset.k,id=b.dataset.id,t=tuneFor(gSel);SFX.click();
  if(!id||save.tune.own.includes(id)){delete tunePrev[k];if(id)t[k]=id;else delete t[k];persist();showCos=null;renderGarage();return}
  const c=tuneOf(id);if(tunePrev[k]!==id){tunePrev[k]=id;showCos=null;renderGarage();return}
  if(save.coins<c.price){toast('Недостатньо монет');return}
  confirmBox(c.em+' '+c.n,`Купити за ${c.price} монет?`,'Купити',()=>{save.coins-=c.price;save.tune.own.push(id);t[k]=id;delete tunePrev[k];persist();SFX.coin();showCos=null;renderGarage()})};
$('gStyle').onclick=e=>{const b=e.target.closest('.ci');if(!b)return;ensureCos();const k=b.dataset.k,id=b.dataset.id;SFX.click();
  if(!id||save.cos.own.includes(id)){delete cosPrev[k];save.cos[k]=id||null;persist();showCos=null;renderGarage();if(k==='boom'&&id&&show.visible)boomFx(show.position.x,show.position.z,id);if(k==='exh'&&id&&show.visible&&showCar)exhFx({x:show.position.x,z:show.position.z,a:showSpin.rotation.y,hl:showCar.hl},id);return}
  cosPrev[k]=id;showCos=null;renderGarage();document.querySelectorAll('#gStyle .ci').forEach(x=>x.classList.toggle('prev',!!x.dataset.id&&cosPrev[x.dataset.k]===x.dataset.id));
  const c=cosOf(id);if(k==='boom'&&show.visible)boomFx(show.position.x,show.position.z,id);if(k==='exh'&&show.visible&&showCar)exhFx({x:show.position.x,z:show.position.z,a:showSpin.rotation.y,hl:showCar.hl},id);if(!c.price){toast(c.pass?`Відкривається на ${c.pass} рівні сезону`:c.ach?'Нагорода за досягнення: '+achOf(c.ach).n:'Нагорода за 7 днів поспіль');return}
  if(save.coins<c.price){toast('Недостатньо монет');return}
  confirmBox(c.em+' '+c.n,`Купити за ${c.price} монет?`,'Купити',()=>{save.coins-=c.price;save.cos.own.push(id);save.cos[k]=id;delete cosPrev[k];persist();SFX.coin();showCos=null;renderGarage()})};

// ---- first-launch tutorial ----
let tutNext=false;
const TUT=['👈 Тягни пальцем у лівій частині екрана, щоб їхати','💥 Тепер натисни ТАРАН: це ривок уперед','🏁 Виштовхни обох суперників за край арени!'];
const TUT_KEYS=['Їдь із WASD або стрілками','Натисни пробіл, щоб зробити ривок уперед',TUT[2]];
function tutShow(){const t=G&&G.tut;$('tut').classList.toggle('hide',!t||t.step>2||t.hide);if(t){const step=Math.min(2,t.step);$('tutStep').textContent='Крок '+(step+1)+' із 3';$('tutTxt').textContent=(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0?TUT:TUT_KEYS)[step]}}
function tutTick(dt){const t=G&&G.tut;if(!t||G.state!=='play')return;const p=G.player;
  if(t.step===0&&Math.hypot(p.x-t.x0,p.z-t.z0)>6){t.step=1;SFX.reward();tutShow()}
  else if(t.step===1&&p.dashT>0){t.step=2;SFX.reward();tutShow();t.hideT=6}
  else if(t.step===2&&t.hideT!=null&&(t.hideT-=dt)<=0&&!t.hide){t.hide=true;tutShow()}}
$('tutSkip').onclick=e=>{e.stopPropagation();if(G&&G.tut){G.tut.step=2;G.tut.hide=true;tutShow()}save.tut=1;persist();SFX.click()};
