// ================= SAVE =================
const LEGACY_SAVE_KEY='pc_alpha_v1';
const SAVE_UID=TG&&TG.initDataUnsafe&&TG.initDataUnsafe.user&&String(TG.initDataUnsafe.user.id||'');
const SAVE_KEY=SAVE_UID&&/^\d+$/.test(SAVE_UID)?LEGACY_SAVE_KEY+'_tg_'+SAVE_UID:LEGACY_SAVE_KEY;
let saveTracker=null;
let devSave82=null;
const DEF={fps:0,music:1,nick:'Гравець',map:'random',coins:500,owned:['bolt'],sel:'bolt',paint:{},modes:['derby'],mode:'derby',bots:5,team:2,diff:1,sound:1,gfx:1,sh:2,fx:1,res:0,cap:0,det:1};
const LOCAL_PREV93=SAVE_KEY+'_previous93';
const local93={raw:null,blocked:false,state:'ok',notify:null};
function localStatus93(state){const changed=local93.state!==state;local93.state=state;if(changed&&local93.notify)local93.notify(state)}
function localObject93(o){return !!o&&typeof o==='object'&&!Array.isArray(o)}
const localNum93=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(n)&&n>=min&&n<=max;
const localStr93=s=>typeof s==='string'&&s.length<=512;
const localStrings93=a=>Array.isArray(a)&&a.length<=4096&&a.every(localStr93);
function localTree93(value,depth=0){
  if(depth>24)throw Error('Save nesting limit');
  if(value===null||typeof value==='boolean'||typeof value==='string'||Number.isFinite(value))return;
  if(!value||typeof value!=='object')throw Error('Invalid save value');
  for(const k of Object.keys(value)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Invalid save key');localTree93(value[k],depth+1)}
}
function localValidate93(value,complete=false){
  if(!localObject93(value))throw Error('Invalid save');
  localTree93(value);
  // Accept older saves missing optional fields, but never silently overwrite
  // a damaged record. Imports must be complete, not arbitrary JSON objects.
  if(complete&&(!Object.hasOwn(value,'coins')||!Array.isArray(value.owned)||!Array.isArray(value.modes)||!localObject93(value.paint)))throw Error('Incomplete save');
  const obj=k=>value[k]==null||localObject93(value[k]);
  const arr=k=>value[k]==null||localStrings93(value[k]);
  for(const k of ['paint','up','cos','pass','ach','q','daily','tune','mh'])if(!obj(k))throw Error('Invalid save field: '+k);
  for(const k of ['owned','retiredOwned','modes'])if(!arr(k))throw Error('Invalid save list: '+k);
  for(const k of ['nick','sel','mode','map','track','zmap','hmap','hrule','wkDone','cloudKnown','cloudOwner'])if(value[k]!=null&&!localStr93(value[k]))throw Error('Invalid save text: '+k);
  for(const k of ['coins','cups','cts'])if(value[k]!=null&&!localNum93(value[k]))throw Error('Invalid save number: '+k);
  const ranges={bots:[1,7],team:[2,3],diff:[0,2],gfx:[0,2],sh:[0,2],res:[0,7],ctl:[0,2],cap:[0,1],det:[0,1],fx:[0,1],music:[0,1],fps:[0,1],sound:[0,1],joyFix:[0,1],vib:[0,1],eng:[0,1]};
  for(const [k,[a,b]] of Object.entries(ranges))if(value[k]!=null){if(typeof value[k]==='boolean'&&a===0&&b===1)value[k]=+value[k];if(!Number.isInteger(value[k])||value[k]<a||value[k]>b)throw Error('Invalid settings: '+k);}
  if(value.paint&&Object.values(value.paint).some(v=>!Number.isInteger(v)||v<0||v>0xffffff))throw Error('Invalid paint');
  if(value.up&&Object.values(value.up).some(v=>!Array.isArray(v)||v.length!==4||v.some(x=>!Number.isInteger(x)||x<0||x>5)))throw Error('Invalid upgrade');
  if(value.cos&&(value.cos.own!=null&&!localStrings93(value.cos.own)||Object.entries(value.cos).some(([k,v])=>k!=='own'&&v!=null&&!localStr93(v))))throw Error('Invalid cosmetics');
  if(value.pass&&(value.pass.got!=null&&(!Array.isArray(value.pass.got)||value.pass.got.some(n=>!Number.isInteger(n)||!localNum93(n)))||value.pass.xp!=null&&!localNum93(value.pass.xp)))throw Error('Invalid pass');
  if(value.ach&&(value.ach.got!=null&&!localStrings93(value.ach.got)||value.ach.mw!=null&&!localStrings93(value.ach.mw)||value.ach.st!=null&&(!localObject93(value.ach.st)||Object.values(value.ach.st).some(n=>!Number.isFinite(n)))))throw Error('Invalid achievement');
  if(value.q&&(value.q.list!=null&&(!Array.isArray(value.q.list)||value.q.list.length>64||value.q.list.some(q=>!localObject93(q)||!localStr93(q.k)||!localNum93(q.p)||![0,1,true,false].includes(q.c)))||value.q.day!=null&&!localStr93(value.q.day)))throw Error('Invalid quest');
  if(value.daily&&(value.daily.last!=null&&!localStr93(value.daily.last)||value.daily.streak!=null&&!localNum93(value.daily.streak,0,7)))throw Error('Invalid daily reward');
  if(value.tune&&(value.tune.own!=null&&!localStrings93(value.tune.own)||value.tune.car!=null&&(!localObject93(value.tune.car)||Object.values(value.tune.car).some(t=>!localObject93(t)||Object.entries(t).some(([k,v])=>k==='ride'?!localObject93(v)||Object.values(v).some(n=>!Number.isFinite(n)):k==='panels'?v!=null&&(!localObject93(v)||Object.values(v).some(x=>!localStr93(x))):v!=null&&!localStr93(v))))))throw Error('Invalid tuning');
  // Normalise optional nested containers from older releases before any UI
  // reads them, without changing actual balances or entitlements.
  const out=Object.assign({},JSON.parse(JSON.stringify(DEF)),value);
  for(const k of ['coins','owned','modes','paint','nick','sel','mode','map','bots','team','diff','gfx','sh','res','cap','det','fx','music','fps','sound'])if(out[k]==null)out[k]=JSON.parse(JSON.stringify(DEF[k]));
  if(!Object.hasOwn(MODES,out.mode))out.mode='derby';
  if(out.map&&['__proto__','constructor','prototype'].includes(out.map))out.map='random';
  for(const k of ['hmap','zmap','track'])if(['__proto__','constructor','prototype'].includes(out[k]))out[k]='random';
  if(out.cos)out.cos.own=out.cos.own||[];
  if(out.ach){out.ach.got=out.ach.got||[];out.ach.mw=out.ach.mw||[];out.ach.st=out.ach.st||{}}
  if(out.pass){out.pass.got=out.pass.got||[];out.pass.xp=out.pass.xp||0}
  if(out.q&&out.q.list==null){delete out.q.day;out.q.list=[]}
  if(out.tune){out.tune.own=out.tune.own||[];out.tune.car=out.tune.car||{}}
  return out;
}
function localDecode93(raw,complete=false){if(typeof raw!=='string'||raw.length>524288)throw Error('Invalid save length');return localValidate93(JSON.parse(raw),complete)}
function localValidRaw93(raw){try{return raw!==null&&!!localDecode93(raw)}catch(_){return false}}
function localRead93(){
  let raw,previous;
  try{raw=localStorage.getItem(SAVE_KEY);local93.raw=raw}
  catch(_){local93.blocked=true;localStatus93('blocked');return null}
  if(localValidRaw93(raw))return raw;
  try{previous=localStorage.getItem(LOCAL_PREV93)}catch(_){local93.blocked=true;localStatus93('blocked');return null}
  if(localValidRaw93(previous)){localStatus93('recovered');return previous}
  if(raw!==null||previous!==null){local93.blocked=true;localStatus93('blocked');return null}
  // Keep the existing one-time legacy-to-Telegram migration. Never migrate
  // another Telegram account's primary or backup into this scope.
  if(SAVE_KEY!==LEGACY_SAVE_KEY){
    try{
      const marker=LEGACY_SAVE_KEY+'_tg_migrated',previousOwner=localStorage.getItem(marker);
      if(previousOwner&&previousOwner!==SAVE_UID)return null;
      const legacy=localStorage.getItem(LEGACY_SAVE_KEY);
      if(legacy!==null&&!localValidRaw93(legacy)){local93.blocked=true;localStatus93('blocked');return null}
      if(!previousOwner)localStorage.setItem(marker,SAVE_UID);
      return legacy;
    }catch(_){local93.blocked=true;localStatus93('blocked')}
  }
  return null;
}
function localWrite93(body,manual=false){
  if(local93.blocked&&!manual)return false;
  if(!localValidRaw93(body)){localStatus93(local93.blocked?'blocked':'error');return false}
  try{
    const before=localStorage.getItem(SAVE_KEY);
    if(!manual&&before!==local93.raw){local93.blocked=true;localStatus93('blocked');return false}
    if(before!==body){
      if(localValidRaw93(before)){
        // For a deliberate restore, refuse to overwrite if its undo snapshot
        // cannot be saved. Normal saves remain possible if only backup fails.
        try{localStorage.setItem(LOCAL_PREV93,before)}catch(e){if(manual)throw e;localStorage.setItem(SAVE_KEY,body);local93.raw=body;localStatus93('backupErr');return true}
      }
      localStorage.setItem(SAVE_KEY,body);
    }
    local93.raw=body;local93.blocked=false;localStatus93(!manual&&(local93.state==='recovered'||(before===body&&local93.state==='backupErr'))?local93.state:'ok');return true;
  }catch(_){localStatus93(local93.blocked?'blocked':'error');return false}
}
let save;
try{const raw=localRead93();save=raw?localDecode93(raw):JSON.parse(JSON.stringify(DEF));
  if(!raw&&!local93.blocked&&(SAVE_KEY===LEGACY_SAVE_KEY||localStorage.getItem(LEGACY_SAVE_KEY+'_tg_migrated')===SAVE_UID)){const old=+localStorage.getItem('pc_coins')||0;if(localNum93(old)&&localNum93(save.coins+old))save.coins+=old}}
catch(_){local93.blocked=true;localStatus93('blocked');save=JSON.parse(JSON.stringify(DEF))}
if(local93.state==='recovered'&&SAVE_KEY!==LEGACY_SAVE_KEY)save.localRestore93=1;
if(TG&&!save.tgNick){const u=TG.initDataUnsafe&&TG.initDataUnsafe.user;const n=u&&((u.first_name||'').trim()||u.username);if(n){if(!save.nick||save.nick==='Гравець')save.nick=n.slice(0,12);save.tgNick=1}}
if(save.tut==null&&(save.hintSeen||save.coins!==500||save.owned.length>1))save.tut=1;
// Retired cars are no longer selectable or spawned. Keep their old purchase
// records and customization data, and migrate a selected retired car safely.
function migrateRetiredCars(){
  const retired=new Set(['bug','spring','hatch']);
  const owned=Array.isArray(save.owned)?save.owned:['bolt'];
  const old=Array.isArray(save.retiredOwned)?save.retiredOwned:[];
  save.retiredOwned=[...new Set([...old,...owned.filter(id=>retired.has(id))])];
  save.owned=[...new Set(['bolt',...owned.filter(id=>Object.hasOwn(CAR,id))])];
  if(!Object.hasOwn(CAR,save.sel)||!save.owned.includes(save.sel))
    save.sel=save.owned.find(id=>id!=='bolt')||'bolt';
}
const persist=()=>{if(devSave82)return;migrateRetiredCars();if(saveTracker)saveTracker();try{localWrite93(JSON.stringify(save))}catch(_){localStatus93('error')}};
persist();
const paintOf=id=>save.paint[id]!=null?save.paint[id]:CAR[id].col;

// ================= AUDIO =================
let AC=null,FXM=null;
// Give overlapping one-shot sounds their own gentle peak compression. Music
// stays on its existing independent bus; the engine retains its own envelope.
function fxOut(a){
  if(FXM&&FXM.context===a)return FXM;
  const c=a.createDynamicsCompressor();c.threshold.value=-12;c.knee.value=12;
  c.ratio.value=5;c.attack.value=.003;c.release.value=.13;c.connect(a.destination);
  FXM=c;return c;
}
function ac(force){if(!save.sound&&!force)return null;if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(AC.state==='suspended')AC.resume();return AC}
function tone(f,t,type,vol,f2){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),n=a.currentTime;
  o.type=type||'square';o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+t);
  g.gain.setValueAtTime(vol||.1,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(fxOut(a));o.start(n);o.stop(n+t)}
let noiseBuf=null;
function noise(t,vol,freq){const a=ac();if(!a)return;if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),n=a.currentTime;s.buffer=noiseBuf;f.type='lowpass';f.frequency.setValueAtTime(freq,n);f.frequency.exponentialRampToValueAtTime(60,n+t);
  g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(f).connect(g).connect(fxOut(a));s.start(n);s.stop(n+t)}
const hitAudio={ctx:null,at:-Infinity,v:0};
const SFX={
  hit:v=>{const a=ac();if(!a)return;
    // Rapid wall contacts can emit one hit every physics tick. Allow a new,
    // distinctly harder impact through, but do not pile up identical scrapes.
    const n=a.currentTime;if(hitAudio.ctx===a&&n-hitAudio.at<.065&&v<hitAudio.v*1.35)return;
    hitAudio.ctx=a;hitAudio.at=n;hitAudio.v=v;noise(.14,Math.min(.55,v*.035),1200)},
  crash:(v,far)=>{const k=far?.4:1;noise(.12+Math.min(.18,v*.008),Math.min(.6,v*.038)*k,900+Math.min(1600,v*70));tone(150-Math.min(90,v*3),.16+Math.min(.12,v*.006),'triangle',Math.min(.3,v*.018)*k,45);
    if(v>13&&!far)setTimeout(()=>tone(rnd(900,1300),.09,'square',.035,rnd(500,700)),25)},
  skid:v=>{const a=ac();if(!a)return;if(!noiseBuf)noise(.01,.001,100);const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),n=a.currentTime;s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=1700+Math.random()*500;f.Q.value=4;
    g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+.03);g.gain.linearRampToValueAtTime(0,n+.14);s.connect(f).connect(g).connect(fxOut(a));s.start(n,Math.random()*.5);s.stop(n+.15)},
  dash:()=>tone(180,.18,'sawtooth',.05,420),
  boom:()=>{noise(.9,.8,500);tone(90,.7,'sine',.35,30)},
  goal:()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.28,'triangle',.14),i*90)),
  coin:()=>{tone(988,.08,'square',.06);setTimeout(()=>tone(1319,.18,'square',.06),80)},
  tick:()=>tone(1400,.04,'square',.05),
  fall:()=>tone(520,.7,'sine',.1,110),
  click:()=>tone(700,.04,'triangle',.06),
  pass:()=>tone(440,.12,'square',.07,880),
  reward:()=>[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>tone(f,.16,'triangle',.1),i*70)),
  up:()=>{tone(330,.12,'square',.06,660);setTimeout(()=>tone(660,.2,'triangle',.08,990),90)},
  win:()=>[523,659,784,1046,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.22,'triangle',.12),i*110)),
  lose:()=>[392,349,311,262].forEach((f,i)=>setTimeout(()=>tone(f,.3,'triangle',.09),i*160))};
const buzz=ms=>{if(save.vib===0)return;try{const H=TG&&TG.HapticFeedback&&TG.isVersionAtLeast&&TG.isVersionAtLeast('6.1')?TG.HapticFeedback:null;if(H){ms>=100?H.notificationOccurred('error'):H.impactOccurred(ms<18?'light':ms<45?'medium':'heavy')}else navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

