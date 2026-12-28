// ================= ONLINE =================
// Online matches (P2P via PeerJS, the host's phone runs the match, empty slots are bots) and the player account
// (Telegram identity + Telegram CloudStorage save). Everything online lives in this block: the original game
// functions are wrapped by reassignment at the end of it, not edited.
var NET={role:null,phase:null};
const NET_INPUT_LEASE=750,NET_SNAPSHOT_GAP=750;
const NET_V=1,NET_PFX='patycars-v'+NET_V+'-',BOT_NAME='PartyCarBot';
const QS=new URLSearchParams(location.search);
const r2=v=>Math.round((+v||0)*100)/100;
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

/* ---------- account + cloud save (Telegram CloudStorage) ---------- */
const TGU=TG&&TG.initDataUnsafe&&TG.initDataUnsafe.user||null;
// CloudStorage is per Telegram user. A plain browser or an unsupported Telegram
// client must never report that its local progress has been backed up.
const CS=TGU&&tgv('6.9')&&TG.CloudStorage&&typeof TG.CloudStorage.getItems==='function'&&typeof TG.CloudStorage.setItem==='function'?TG.CloudStorage:null;
const LOCAL_ONLY=['gfx','fps','sound','cts','sh','fx','res','cap','det','ctl','joyFix','vib','eng','cloudKnown','cloudOwner','localRestore93'];
const cloud={state:CS?'load':'off',last:null,busy:false,loaded:false,remote:null,conflict:null,retryAt:0,lastSync:0,initialBody:null};
function cloudBody(o=devSave82||save){const out={};for(const k of Object.keys(o).sort())if(!LOCAL_ONLY.includes(k)&&!['__proto__','constructor','prototype'].includes(k))out[k]=o[k];return JSON.stringify(out)}
// Timeout also covers older clients that never call their callback.
function csCall(call){return new Promise((res,rej)=>{const timeout=setTimeout(()=>rej(Error('CloudStorage timeout')),9000);try{call((e,v)=>{clearTimeout(timeout);e?rej(e):res(v)})}catch(e){clearTimeout(timeout);rej(e)}})}
const csGet=async keys=>(await csCall(cb=>CS.getItems(keys,cb)))||{};
const csSet=(k,v)=>csCall(cb=>CS.setItem(k,v,cb));
function cloudHash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)}
const CLOUD_LIMIT=100;
function cloudKeys(m){return Array.from({length:m.n},(_,i)=>m.gen?'pc2_'+m.gen+'_'+i:'pc'+i)}
function cloudSafeN(n){return Number.isInteger(n)&&n>=1&&n<=CLOUD_LIMIT}
async function cloudMeta(){
  const m=await csGet(['pc2m','pcn','pct']);let newer=null,legacy=null;
  if(m.pcn){const n=Number(m.pcn),t=Number(m.pct||0);if(!cloudSafeN(n)||!Number.isFinite(t)||t<0)throw Error('Invalid legacy metadata');legacy={n,t,tag:'legacy:'+n+':'+t}}
  if(m.pc2m){const v=JSON.parse(m.pc2m);if(!v||!cloudSafeN(v.n)||!Number.isSafeInteger(v.t)||v.t<1||!/^[a-z0-9]+$/.test(v.gen)||!/^[a-f0-9]{1,8}$/.test(v.hash))throw Error('Invalid cloud metadata');newer={...v,tag:'v2:'+v.gen+':'+v.t}}
  return newer&&(!legacy||newer.t>=legacy.t)?newer:legacy;
}
function cloudValidate(c){
  if(!c||typeof c!=='object'||Array.isArray(c)||!Array.isArray(c.owned)||!Array.isArray(c.modes)||!Number.isFinite(c.coins)||c.coins<0)throw Error('Invalid cloud save');
  // Old saves may predate optional fields. Fill missing nested defaults while
  // preserving all present valid values, including the string race-track ID.
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v),arr=v=>Array.isArray(v);
  for(const k of ['paint','up','cos','pass','ach','q','daily','tune'])if(c[k]!=null&&!obj(c[k]))throw Error('Invalid cloud field: '+k);
  if(c.nick!=null&&typeof c.nick!=='string')throw Error('Invalid nickname');
  if(c.retiredOwned!=null&&!arr(c.retiredOwned))throw Error('Invalid retired cars');
  if(c.cos){if(c.cos.own==null)c.cos.own=[];else if(!arr(c.cos.own))throw Error('Invalid cosmetics')}
  if(c.pass){if(c.pass.got==null)c.pass.got=[];else if(!arr(c.pass.got))throw Error('Invalid season rewards');if(c.pass.xp==null)c.pass.xp=0;else if(!Number.isFinite(c.pass.xp))throw Error('Invalid season XP')}
  if(c.ach){for(const k of ['got','mw'])if(c.ach[k]==null)c.ach[k]=[];else if(!arr(c.ach[k]))throw Error('Invalid achievements');if(c.ach.st==null)c.ach.st={};else if(!obj(c.ach.st))throw Error('Invalid achievement stats')}
  if(c.q){if(c.q.list==null){delete c.q.day;c.q.list=[]}else if(!arr(c.q.list)||c.q.list.some(q=>!obj(q)))throw Error('Invalid quests')}
  if(c.tune){if(c.tune.own==null)c.tune.own=[];else if(!arr(c.tune.own))throw Error('Invalid tuning purchases');if(c.tune.car==null)c.tune.car={};else if(!obj(c.tune.car))throw Error('Invalid car tuning')}
  return localValidate93(c);
}
async function cloudRead(meta){if(!meta)return null;const keys=cloudKeys(meta),parts=await csGet(keys);if(keys.some(k=>typeof parts[k]!=='string'||!parts[k]))throw Error('Incomplete cloud save');const body=keys.map(k=>parts[k]).join('');if(meta.hash&&cloudHash(body)!==meta.hash)throw Error('Cloud save checksum mismatch');return cloudValidate(JSON.parse(body))}
const cloudTag=m=>m?m.tag:null;
function cloudSetState(state){cloud.state=state;renderAccountCards()}
function cloudApply(c,meta){
  // The chosen snapshot owns balances and currencies: never take max(coins)
  // (spending coins lowers them). Preserve old local car/mode unlock records.
  const keep={};for(const k of LOCAL_ONLY)if(save[k]!==undefined)keep[k]=save[k];
  const union=k=>[...new Set([...(Array.isArray(c[k])?c[k]:[]),...(Array.isArray(save[k])?save[k]:[])])];
  const incoming=JSON.parse(cloudBody(c));
  save=Object.assign({},DEF,incoming,keep,{owned:union('owned'),retiredOwned:union('retiredOwned'),modes:union('modes'),cts:meta.t,cloudKnown:meta.tag});
  cloudTrackBody=cloudBody();persist();showCoins();
  if(screen==='home'&&!G)renderHome();if(screen==='garage'&&!G)renderGarage();if(!$('mSettings').classList.contains('hide')&&document.activeElement!==$('sNick'))renderSettings();
  cloudTrackBody=cloudBody();persist();
}
let cloudTrackBody=null;
function cloudTrack(){if(!TGU||cloudTrackBody===null)return;const b=cloudBody();if(b!==cloudTrackBody){cloudTrackBody=b;save.cts=Math.max(Date.now(),(+save.cts||0)+1)} }
function cloudEqual(c,b){return !!c&&cloudBody(c)===b}
function cloudPause(meta,c){cloud.conflict={meta,save:c};cloudSetState('conflict')}
async function cloudLoad(){
  if(devSave82||local93.blocked||!CS||cloud.busy)return;cloud.busy=true;const start=cloudBody();if(cloud.initialBody===null)cloud.initialBody=start;cloudSetState('load');
  try{const meta=await cloudMeta(),c=await cloudRead(meta);const current=cloudBody();
    // Legacy/new installation: use previous latest-save semantics when no
    // revision is known. After a successful sync, divergent revisions require
    // an explicit choice rather than overwriting either side automatically.
    if(local93.blocked)return;
    if(save.localRestore93){if(!c||!cloudEqual(c,current)){cloudPause(meta,c);return}delete save.localRestore93}
    const known=save.cloudKnown||null,knownT=known?Number(known.split(':').pop())||0:0,dirtyDuring=current!==start||(!cloud.loaded&&cloud.initialBody!==current);
    if(!c&&save.cloudKnown){cloudPause(meta,c);return}
    if(c&&!cloudEqual(c,current)){
      const sameKnown=known===cloudTag(meta);
      if(dirtyDuring||(known&&!sameKnown&&(+save.cts||0)>knownT)){cloudPause(meta,c);return}
      if(!sameKnown&&(known||meta.t>(+save.cts||0)||(!known&&!(+save.cts||0)))){
        if(G){cloudPause(meta,c);return}
        try{localStorage.setItem(SAVE_KEY+'_cloudprevious',JSON.stringify(save))}catch(e){cloudPause(meta,c);return}
        cloudApply(c,meta);toast('Прогрес завантажено з Telegram');
      }
    }
    cloud.remote=meta;cloud.loaded=true;cloud.last=meta&&c?cloudBody(c):null;cloud.lastSync=meta?meta.t:0;
    save.cloudKnown=cloudTag(meta)||'';if(c&&cloudEqual(c,cloudBody()))save.cts=meta.t;cloudTrackBody=cloudBody();persist();cloudSetState('ok');
  }catch(e){cloud.retryAt=Date.now()+12000;cloudSetState('err');console.warn('cloud load',e)}
  finally{cloud.busy=false;renderAccountCards()}
}
async function cloudRemove(keys){if(keys.length&&typeof CS.removeItems==='function')try{await csCall(cb=>CS.removeItems(keys,cb))}catch(e){console.warn('cloud cleanup',e)}}
async function cloudPush(body){
  if(devSave82||local93.blocked||cloud.busy||!cloud.loaded||save.localRestore93)return;cloud.busy=true;cloudSetState('saving');let draft=null,committed=false,attemptCommit=false;
  try{
    const remote=await cloudMeta();if(cloudTag(remote)!==cloudTag(cloud.remote)){const c=await cloudRead(remote);if(c&&cloudEqual(c,body)){cloud.remote=remote;cloud.last=body;cloud.lastSync=remote.t;save.cloudKnown=remote.tag;persist();cloudSetState('ok');return}cloudPause(remote,c);return}
    // Each upload has unique chunk keys. Publish its small manifest LAST. A
    // failed/aborted chunk write cannot corrupt the last committed save.
    const parts=[];for(let i=0;i<body.length;){let j=Math.min(i+3500,body.length);if(j<body.length&&/[\uD800-\uDBFF]/.test(body[j-1])&&/[\uDC00-\uDFFF]/.test(body[j]))j--;parts.push(body.slice(i,j));i=j}const n=parts.length;if(!cloudSafeN(n))throw Error('Cloud save too large');
    const t=Math.max(Date.now(),+save.cts||0,(remote?remote.t:0)+1),gen=t.toString(36)+Math.random().toString(36).slice(2,12);
    draft={n,t,gen,hash:cloudHash(body),tag:'v2:'+gen+':'+t};const keys=cloudKeys(draft);
    for(let i=0;i<n;i++)await csSet(keys[i],parts[i]);
    const latest=await cloudMeta();if(local93.blocked)return;if(cloudTag(latest)!==cloudTag(remote)){cloudPause(latest,await cloudRead(latest));return}
    attemptCommit=true;await csSet('pc2m',JSON.stringify({n,t,gen,hash:draft.hash}));committed=true;
    cloud.remote=draft;cloud.last=body;cloud.lastSync=t;save.cloudKnown=draft.tag;save.cts=Math.max(+save.cts||0,t);persist();cloudSetState('ok');
    // Keep legacy pc* data untouched. Only prune the previously committed v2
    // generation after its replacement was confirmed and is still current.
    if(remote&&remote.gen)try{if(cloudTag(await cloudMeta())===draft.tag)await cloudRemove(cloudKeys(remote))}catch(e){console.warn('cloud cleanup check',e)};
  }catch(e){cloud.retryAt=Date.now()+12000;cloudSetState('err');console.warn('cloud save',e)}
  finally{if(draft&&!committed&&!attemptCommit)await cloudRemove(cloudKeys(draft));cloud.busy=false;renderAccountCards()}
}
function cloudTick(force=false){if(devSave82||local93.blocked||!CS||cloud.busy||cloud.state==='conflict'||(!force&&Date.now()<cloud.retryAt))return;
  // An unsuccessful read is not an empty cloud. Re-read before any write.
  if(!cloud.loaded||cloud.state==='err'){cloudLoad();return}
  const b=cloudBody();if(b!==cloud.last){cloudPush(b);return}if(force)cloudLoad();
}
async function cloudResolve(useRemote){const pending=cloud.conflict;if(devSave82||local93.blocked||!pending||G||cloud.busy)return;cloud.busy=true;
  try{const latest=await cloudMeta();if(cloudTag(latest)!==cloudTag(pending.meta)){cloudPause(latest,await cloudRead(latest));return}
    // The chosen cloud revision is still current. Preserve a local snapshot
    // before replacing it. No change if the backup cannot be stored.
    if(useRemote&&pending.save){try{localStorage.setItem(SAVE_KEY+'_cloudprevious',JSON.stringify(save))}catch(e){toast('Не вдалося створити резервну копію. Спробуй ще раз');return}cloudApply(pending.save,pending.meta)}
    delete save.localRestore93;cloud.remote=pending.meta;cloud.last=pending.save?cloudBody(pending.save):null;cloud.lastSync=pending.meta?pending.meta.t:0;cloud.loaded=true;cloud.conflict=null;save.cloudKnown=cloudTag(cloud.remote)||'';cloudTrackBody=cloudBody();persist();cloudSetState('ok');
  }catch(e){toast('Не вдалося перевірити хмару. Спробуй ще раз');console.warn('cloud conflict',e)}
  finally{cloud.busy=false;renderAccountCards()}
  if(!cloud.conflict)cloudTick(true)
}
function accountHTML(){
  const rawNick=String(save.nick||'Гравець'),nick=esc(rawNick),initial=esc((rawNick.trim()||'Гравець').slice(0,1).toUpperCase()),c=Math.max(0,Number(save.cups)||0),L=leagueOf(c);
  const name=TGU?esc([TGU.first_name,TGU.last_name].filter(Boolean).join(' ')||'Telegram'):'Гостьовий профіль';
  const sub=TGU?name+(TGU.username?' · @'+esc(TGU.username):''):'Можна грати онлайн без Telegram';
  let status='Лише на цьому пристрої',detail='Відкрий гру в Telegram, щоб зберігати прогрес у хмарі.',tone='local',action='';
  if(TGU&&!CS){status='Хмара недоступна';detail='Онови Telegram. Прогрес зберігається на пристрої.';tone='warn'}
  if(CS){if(cloud.state==='load'){status='Завантаження хмари…';detail='Перевіряємо збережений прогрес.';tone='wait'}
    else if(cloud.state==='saving'){status='Синхронізація…';detail='Зберігаємо зміни в Telegram.';tone='wait'}
    else if(cloud.state==='conflict'){status='Знайдено інше збереження';detail='Обери, який прогрес залишити. До вибору хмара не перезаписується.';tone='warn';const r=cloud.conflict&&cloud.conflict.save;action=`<div class="acc-choice"><button type="button" data-cloud="local">Цей пристрій · ${esc(save.coins)} монет</button>${r?`<button type="button" data-cloud="remote">Telegram · ${r.coins} монет</button>`:''}</div>`}
    else if(cloud.state==='err'){status='Зʼєднання з хмарою втрачено';detail='Синхронізацію повторимо після перевірки хмари.';tone='warn';action='<button type="button" class="acc-action" data-cloud="retry">Повторити</button>'}
    else{status=cloud.last===cloudBody()?'Синхронізовано':'Локально · очікує синхронізації';detail=cloud.lastSync?'Остання синхронізація: '+new Date(cloud.lastSync).toLocaleTimeString('uk-UA',{hour:'2-digit',minute:'2-digit'}):'Перший запис у хмару ще не завершено.';tone=cloud.last===cloudBody()?'ok':'wait';action='<button type="button" class="acc-action" data-cloud="retry">Перевірити</button>'}}
  if(local93.blocked&&CS){status='Хмару призупинено';detail='Спочатку віднови локальне збереження або підтверди поточний сеанс.';tone='warn';action=''}
  if(!TGU)action=`<button type="button" class="acc-action" data-cloud="telegram">Відкрити в Telegram ↗</button>`;
  return `<div class="acc-head"><span class="acc-avatar" aria-hidden="true">${initial}</span><div class="acc-name"><b>${nick}</b><small>${sub}</small></div><span class="acc-kind">${TGU?'TELEGRAM':'ГІСТЬ'}</span></div><div class="acc-stats"><span>${L[2]} ${L[0]} · ${c}</span><span>${save.owned.length} авто</span><span><span class="coin"></span>${esc(save.coins)}</span></div><div class="acc-sync ${tone}" role="status"><i aria-hidden="true"></i><div><b>${status}</b><small>${detail}</small></div></div>${action}${localBackHTML93()}`;
}
function renderAccountCards(){for(const id of ['sAcc','oAcc']){const el=$(id);if(!el)continue;const html=accountHTML();if(el.dataset.html!==html){el.dataset.html=html;el.innerHTML=html}}}
function accountAction(e){const b=e.target.closest('[data-local93]');if(b){SFX.click();localAction93(b.dataset.local93);return}const a=e.target.closest('[data-cloud]');if(!a)return;SFX.click();const k=a.dataset.cloud;if(k==='retry'){cloud.retryAt=0;cloudTick(true)}else if(k==='telegram'){const link='https://t.me/'+BOT_NAME;window.open(link,'_blank','noopener')}else if(!G){const local=k==='local';if(window.confirm(local?'Залишити прогрес цього пристрою та синхронізувати його з Telegram?':'Відновити прогрес із Telegram? Поточне збереження буде залишено в резервній копії на цьому пристрої.'))cloudResolve(!local)}}
function localBackHTML93(){
  let title='Збережено на пристрої',detail='Створи файл-копію на випадок очищення даних браузера.',tone='ok';
  if(local93.state==='recovered'){title='Відновлено попередню копію';detail='Основне збереження було пошкоджене або відсутнє.';tone='warn'}
  if(local93.state==='blocked'){title='Запис призупинено';detail='Старе збереження недоступне, пошкоджене або змінилося в іншій вкладці. Експортуй поточний сеанс перед відновленням.';tone='warn'}
  if(local93.state==='error'){title='Не вдалося записати прогрес';detail='Поточний прогрес поки в пам’яті. Експортуй копію або повтори запис.';tone='warn'}
  if(local93.state==='backupErr'){title='Прогрес записано, копія не оновлена';detail='Експортуй файл резервної копії.';tone='warn'}
  return `<div class="acc-sync ${tone}" role="status"><i aria-hidden="true"></i><div><b>${title}</b><small>${detail}</small></div></div><div class="acc-choice"><button type="button" data-local93="export">⬇ Файл-копія</button><button type="button" data-local93="import">⬆ Імпорт</button><button type="button" data-local93="previous">↶ Попередня копія</button></div>${local93.blocked?'<div class="acc-choice"><button type="button" data-local93="device">Завантажити з пристрою</button><button type="button" data-local93="session">Зберегти поточний сеанс</button></div>':local93.state==='error'||local93.state==='backupErr'?'<button type="button" class="acc-action" data-local93="retry">Повторити запис</button>':''}`;
}
function localCanRestore93(){if(devSave82||G||NET.role||cloud.busy||mapLoading84){toast('Заверши матч, пісочницю або синхронізацію');return false}return true}
async function localExport93(){
  if(devSave82){toast('Експорт у пісочниці вимкнено');return}
  try{
    const body=JSON.stringify(localValidate93(JSON.parse(JSON.stringify(save)),true));
    const name='paty-cars-backup-'+new Date().toISOString().slice(0,10)+'.json',file=new File([JSON.stringify({format:'patycars-backup',schema:1,owner:SAVE_KEY,savedAt:new Date().toISOString(),body,checksum:cloudHash(body)})],name,{type:'application/json'});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}))try{await navigator.share({files:[file],title:'Paty Cars · резервна копія'});return}catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a'),url=URL.createObjectURL(file);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('Файл резервної копії готовий');
  }catch(_){toast('Не вдалося створити файл копії')}
}
function localFileDecode93(raw){
  if(typeof raw!=='string'||raw.length>1048576)throw Error('Backup size');
  const f=JSON.parse(raw);
  if(!f||f.format!=='patycars-backup'||f.schema!==1||typeof f.body!=='string'||cloudHash(f.body)!==f.checksum)throw Error('Invalid backup');
  if(f.owner!==SAVE_KEY)throw Error('Інший профіль');
  return localDecode93(f.body,true)
}
function localRestore93(value,label){
  if(!localCanRestore93())return false;
  const incoming=localValidate93(value,true);
  const lost=local93.state==='error'||local93.blocked?' Незбережені зміни сеансу можуть бути втрачені (спочатку експортуй їх).':'';
  if(!window.confirm(label+'? '+incoming.coins+' монет, '+incoming.owned.length+' авто. Поточний запис залишимо як копію.'+lost))return false;
  // Restoring a historical save never rewinds the known cloud generation or
  // automatically pushes it over a newer remote save.
  delete incoming.cloudOwner;delete incoming.cloudKnown;delete incoming.cts;delete incoming.localRestore93;
  if(TGU){incoming.cloudKnown=save.cloudKnown||'';incoming.cts=Math.max(Date.now(),(+save.cts||0)+1);incoming.localRestore93=1}
  if(!localWrite93(JSON.stringify(incoming),true)){toast('Запис не виконано. Поточний прогрес не замінено.');return false}
  location.reload();return true
}
function localImport93(){
  if(!localCanRestore93())return;
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
  input.hidden=true;document.body.appendChild(input);input.addEventListener('cancel',()=>input.remove(),{once:true});
  input.addEventListener('change',async()=>{const f=input.files&&input.files[0];input.remove();if(!f)return;
    try{if(f.size>1048576)throw Error('Backup size');localRestore93(localFileDecode93(await f.text()),'Відновити файл резервної копії')}
    catch(e){toast(e.message==='Інший профіль'?'Копія належить іншому профілю':'Некоректний файл резервної копії')}
  },{once:true});input.click()
}
function localAction93(k){
  if(k==='export'){localExport93();return}
  if(k==='import'){localImport93();return}
  if(k==='retry'){persist();renderAccountCards();return}
  if(!localCanRestore93())return;
  try{
    if(k==='session'){localRestore93(JSON.parse(JSON.stringify(save)),'Зберегти поточний сеанс замість старого запису');return}
    const raw=k==='device'?localStorage.getItem(SAVE_KEY):localStorage.getItem(LOCAL_PREV93)||localStorage.getItem(SAVE_KEY+'_cloudprevious');
    if(raw===null){toast('Копію не знайдено');return}
    localRestore93(localDecode93(raw),k==='device'?'Завантажити з пристрою':'Відновити попередню копію');
  }catch(_){toast('Копія недоступна або пошкоджена')}
}
local93.notify=state=>{renderAccountCards();if(state==='blocked'||state==='error')toast('Прогрес не записано. Профіль → резервна копія.')};
setTimeout(()=>{if(local93.state==='recovered')toast('Відновлено попереднє збереження');else if(local93.state==='blocked'||local93.state==='error')toast('Прогрес не записано. Профіль → резервна копія.')},500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!devSave82&&local93.state==='error')persist()});
addEventListener('storage',e=>{if((e.key===SAVE_KEY||e.key===null)&&e.newValue!==local93.raw){local93.blocked=true;localStatus93('blocked')}});

// Start after the initial UI has created any default save fields. Mutations
// made while a cloud request is pending are marked newer before persisting.
if(TGU)setTimeout(()=>{cloudTrackBody=cloudBody();saveTracker=cloudTrack;if(CS){cloudLoad();setInterval(()=>{cloudTick();renderAccountCards()},2500);document.addEventListener('visibilitychange',()=>cloudTick(!document.hidden))}},0);

/* ---------- UI (injected, so the original HTML stays untouched) ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
#toOnline{background:linear-gradient(#7ff0f0,#3ee0e0);color:var(--ink);box-shadow:0 5px 0 #1d8c8c;font-size:19px}
#toOnline:active{box-shadow:0 2px 0 #1d8c8c}
/* account-only styling; shared card and button theme remains inherited */
.acc{--acc-line:#36526a;background:#132235;border:1px solid var(--acc-line);border-radius:16px;padding:12px;text-align:left;margin:8px 0 12px;color:#e5f1fb;line-height:1.35;overflow:hidden}
.acc-head{display:flex;align-items:center;gap:10px}.acc-avatar{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:12px;color:#ffc95f;background:#2c3542;border:1px solid #816839;font:20px "Russo One",sans-serif}.acc-name{flex:1;overflow:hidden}.acc-name>b{display:block;font-size:15px;overflow-wrap:anywhere}.acc small{display:block;color:#a6bbce;font-size:11px;line-height:1.35;overflow-wrap:anywhere}.acc-kind{font-size:10px;font-weight:700;letter-spacing:.3px;color:#8ce4ff;background:#18384b;border:1px solid #427b91;border-radius:6px;padding:3px 6px;flex:none}.acc-stats{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0 10px}.acc-stats>span{display:flex;align-items:center;gap:4px;padding:4px 7px;font-size:11px;font-weight:700;background:#0b1828;border-radius:7px;white-space:nowrap}.acc-stats .coin{width:12px;height:12px}.acc-sync{display:flex;gap:8px;align-items:flex-start;border-top:1px solid var(--acc-line);padding-top:9px;font-size:12px}.acc-sync>i{width:8px;height:8px;border-radius:50%;background:#a6bbce;flex:none;margin-top:4px}.acc-sync.ok>i{background:#45d5ad}.acc-sync.wait>i{background:#80dafa}.acc-sync.warn>i{background:#ffc95f}.acc-sync b{display:block;margin-bottom:3px;font-size:12px}.acc-action,.acc-choice button{display:block;width:100%;margin-top:8px;min-height:36px;border:1px solid #3b7289;background:#183448;color:#a3eaff;border-radius:9px;font:700 12px Rubik,sans-serif;padding:5px 8px}.acc-choice{display:grid;gap:5px;grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}.acc-choice button{min-height:44px;background:#302d27;border-color:#967137;color:#ffce6d}.acc-action:active,.acc-choice button:active{filter:brightness(.85)}
#mSettings #sNick{border-color:#3a5369!important;background:#132235!important}#mOnline #oModeTxt{font-size:12px;color:#b8cddd;margin:12px 0 3px;text-align:left}#mOnline #oModeTxt b{color:#f7d58d}#mOnline .onlineHint{font-size:11px;color:#a6bbce;margin:10px 0 0;text-align:left;line-height:1.45}#mOnline .ojoin input{background:#0b1828;border-color:#3a5369;letter-spacing:4px;font-size:21px}#mOnline .olist div{border-color:#36526a}#mOnline .olist .bot{color:#a6bbce}#mOnline #oStatus:empty{display:none}#mOnline #oStatus{font-size:12px;color:#ffce6d}#mOnline #oQuick[disabled],#mOnline #oCreate[disabled],#mOnline #oJoin[disabled]{opacity:.5;cursor:default}#mOnline .oModeRow{display:flex;align-items:center;justify-content:space-between;gap:5px;text-align:left;margin:12px 0 4px}#mOnline .oModeRow>span{font-size:12px;color:#b8cddd}#mOnline #oModeSelect{appearance:auto;border:1px solid #3a5369;background:#172a3d;color:#e5f1fb;font:700 12px Rubik,sans-serif;padding:8px;min-height:38px;border-radius:9px;min-width:0;max-width:65%}#mOnline #oCode{min-width:75px}#mOnline #oCopy{background:#183448;color:#a3eaff;min-height:34px;border:1px solid #427b91;border-radius:8px;font-size:12px;font-weight:700;padding:5px 11px;margin:5px 0}#mOnline #oProfile{background:none;color:#a3eaff;font:700 12px Rubik,sans-serif;border:0;text-decoration:underline;padding:6px;min-height:35px}#mRank .rk.next{color:#9fe9ff}#mRank .rk.passed{opacity:.72}#mRank #rkList .rk{align-items:center}#mRank .rk span{width:auto;min-width:22px}#mRank .rk i{font-style:normal;font-size:12px;white-space:nowrap}#mRank #rkProfile{min-height:40px}
#eReady:not([hidden]){display:block;color:#a6e5f8;background:#132a3c;border:1px solid #3f6277;border-radius:10px;padding:8px;margin:9px 0 4px;font-size:12px;line-height:1.35}
#mEnd #eAgain[aria-pressed=true]{background:#263b49;color:#e3f6ff;border-color:#528299;box-shadow:none}
.olist{text-align:left;margin:10px 0 2px}
.olist div{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 2px;border-bottom:1px solid #2e2150;font-weight:700}
.olist div small{font-weight:500}
.olist .me{color:var(--y)}.olist .bot{color:#8d7fb8;font-weight:500}
.ocode{font:38px/1.1 "Russo One",sans-serif;letter-spacing:8px;color:var(--y);margin:2px 0}
.ojoin{display:flex;gap:8px;margin-top:12px}.ojoin input{flex:1;min-height:52px;border-radius:14px;border:2px solid #5a4690;background:#140b26;color:#fff;font:24px "Russo One",sans-serif;text-align:center;letter-spacing:6px;text-transform:uppercase;width:0}
.ojoin .btn{margin-top:0;width:auto;padding:0 18px}
#oStatus{min-height:20px;color:#ffd23f;font-weight:700;margin:10px 0 0}
#netBadge{position:fixed;left:max(12px,var(--sa-left));top:calc(max(12px,var(--sa-top)) + 56px);font:700 12px Rubik,sans-serif;background:rgba(0,0,0,.45);padding:2px 8px;border-radius:8px;pointer-events:none;z-index:4}
</style>`);
$('play').insertAdjacentHTML('afterend','<button class="btn" id="toOnline">🌐 ОНЛАЙН</button>');
document.body.insertAdjacentHTML('beforeend',`<div class="modal hide" id="mOnline"><div class="card">
  <div id="oMenu"><h2>Онлайн</h2><div class="acc" id="oAcc"></div>
    <div class="turn107"><small id="oTurnHint108">🌐 Підключення автоматичне. Іноді потрібна швидка перевірка від Cloudflare.</small><label class="turnDirect108" for="oDirect108"><input id="oDirect108" type="checkbox" aria-describedby="oTurnHint108"> Лише пряме з’єднання (без ретранслятора)</label><small>Підходить не для всіх мереж.</small><div id="oTurnWidget108" aria-label="Перевірка мережі Cloudflare" hidden></div></div>
    <div class="oModeRow"><span>Режим онлайн</span><select id="oModeSelect" aria-label="Режим онлайн"></select></div><p id="oModeTxt"></p>
    <button class="btn" id="oQuick">⚡ Швидка гра</button>
    <button class="btn alt" id="oCreate">➕ Кімната для друзів</button>
    <div class="ojoin"><input id="oCode" maxlength="256" placeholder="КОД" aria-label="Код кімнати" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button class="btn alt" id="oJoin">Увійти</button></div><p class="onlineHint">Створи приватну кімнату для друзів або знайди швидку гру. Вільні місця займуть боти.</p><button type="button" id="oProfile">Редагувати профіль</button>
  </div>
  <div id="oLobby" class="hide"><h2 id="oTitle"></h2><div id="oCodeBox"></div><p id="oSub"></p><p id="oPing108" role="status" aria-live="polite" style="font-size:13px;font-weight:700;color:#b9ddf9;min-height:18px;margin:4px 0"></p><div class="olist" id="oList"></div>
    <button class="btn" id="oStart">Почати</button>
    <button class="btn alt" id="oInvite">📨 Запросити друга</button>
  </div>
  <div id="oStatus"></div>
  <button class="btn alt" id="oClose">Закрити</button>
</div></div><div id="netBadge" class="hide"></div>`);
{/* settings90 contains the original sAcc container directly */}

// Remove deprecated beta access from this browser. Relay credentials never use storage.
try{sessionStorage.removeItem('paty_turn_beta107')}catch(_){}
function oStatus(t){$('oStatus').textContent=t||''}
function openOnline(){if(devSave82){toast('Онлайн недоступний у пісочниці');return}renderOnline();open('mOnline')}
function renderOnline(){
  const inRoom=NET.role&&NET.phase;$('oMenu').classList.toggle('hide',!!inRoom);$('oLobby').classList.toggle('hide',!inRoom);
  $('oClose').textContent=inRoom?'Вийти з кімнати':busy?'Скасувати пошук':'Закрити';
  if(!inRoom){renderAccountCards();const k=selMode(),m=MODES[k],sel=$('oModeSelect');
    const options=Object.keys(MODES).filter(id=>save.modes.includes(id)&&onlineModeOK(id));
    const html=options.map(id=>`<option value="${id}">${MODES[id].em} ${MODES[id].n}</option>`).join('');if(sel.innerHTML!==html)sel.innerHTML=html;sel.value=k;
    $('oModeTxt').innerHTML=`Швидка гра: <b>${m.em} ${m.n}</b>. Кімнати за кодом можуть мати інший режим. Курячий переполох поки офлайн.`+(!['soccer','bomb'].includes(k)&&save.map!=='random'&&MAPS[save.map]&&!onlineMapKeys93().includes(save.map)?'<br>Обрана карта доступна лише офлайн. Для онлайн буде випадкова сумісна арена.':'');return}
  const L=NET.role==='host'?lobbyMsg():NET.lobby;if(!L)return;const m=MODES[L.mk];
  $('oTitle').textContent=L.quick?'Швидка гра':'Кімната';
  $('oCodeBox').innerHTML=L.quick?'':`<div class="ocode">${esc(L.code)}</div><small>Поділись кодом із другом</small><button type="button" id="oCopy">Копіювати код</button>`;
  $('oSub').innerHTML=`${m.em} <b>${m.n}</b> · гравців ${L.players.length} з ${L.cap}`+(L.cd>0?` · старт через ${L.cd} с`:'');
  let rows=L.players.map((p,i)=>`<div class="${i===L.me?'me':''}"><span>${i===0?'👑 ':''}${esc(p.nick)}${i===L.me?' (ти)':''}</span><small>${esc(CAR[p.car]?CAR[p.car].n:'')}</small></div>`);
  for(let i=L.players.length;i<L.cap;i++)rows.push('<div class="bot"><span>🤖 бот</span><small>вільне місце</small></div>');
  $('oList').innerHTML=rows.join('');
  pingRefresh108();const host=NET.role==='host';$('oStart').classList.toggle('hide',!host);
  $('oStart').textContent=L.players.length<L.cap?'Почати з ботами':'Почати';
  $('oInvite').classList.toggle('hide',!!L.quick);
  if(!host)oStatus(NET.phase!=='lobby'?'':L.quick?'Гра почнеться автоматично':'Чекаємо, поки 👑 почне гру…')}
$('toOnline').onclick=()=>{SFX.click();oStatus('');openOnline()};
$('oClose').onclick=()=>{SFX.click();cancelBusy();if(NET.role)netLeave();close('mOnline')};
$('oProfile').onclick=()=>{if(busy)return;SFX.click();close('mOnline');setSettingsTab90('profile');renderSettings();open('mSettings')};
$('oModeSelect').onchange=e=>{if(onlineModeOK(e.target.value)&&save.modes.includes(e.target.value)){onlineMode=e.target.value;renderOnline();SFX.click()}};
for(const id of ['sAcc','oAcc'])$(id).addEventListener('click',accountAction);
$('oCodeBox').addEventListener('click',async e=>{if(e.target.id!=='oCopy')return;const L=NET.role==='host'?lobbyMsg():NET.lobby;if(!L||!L.code)return;try{await navigator.clipboard.writeText(L.code);toast('Код скопійовано')}catch(_){toast('Код кімнати: '+L.code)}});

$('oQuick').onclick=()=>{SFX.click();quickMatch()};
$('oCreate').onclick=()=>{SFX.click();createRoom()};
// Accept the four-character code even if the mobile keyboard types visibly
// identical Ukrainian letters, or the user pastes the original invitation URL.
function roomCode107(raw){
  let s=String(raw||'').trim();
  if(/^https?:\/\//i.test(s)){try{const u=new URL(s);s=u.searchParams.get('room')||u.searchParams.get('startapp')||'';s=s.replace(/^r(?=[A-Za-z0-9]{4}$)/i,'')}catch(_){return ''}}
  s=s.normalize('NFKC').toUpperCase().replace(/[АВЕКМНРСТХУ]/g,c=>({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','Р':'P','С':'C','Т':'T','Х':'X','У':'Y'})[c]).replace(/[\s​-‍-]+/g,'');
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/.test(s)?s:''
}
$('oJoin').onclick=()=>{SFX.click();const c=roomCode107($('oCode').value);if(!c){oStatus('Введи 4 символи з коду кімнати або встав посилання.');return}$('oCode').value=c;joinRoom(c)};
$('oCode').oninput=e=>{const c=roomCode107(e.target.value);if(c)e.target.value=c};$('oCode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('oJoin').click()}};
$('oStart').onclick=()=>{SFX.click();if(NET.role==='host')hostStart()};
$('oInvite').onclick=()=>{SFX.click();invite()};
function invite(){const L=NET.role==='host'?lobbyMsg():NET.lobby;if(!L)return;
  if(L.quick){toast('Це швидка гра. Для друзів створи кімнату');return}
  const txt=`Го в Paty Cars! Кімната ${L.code}`;
  if(TG){const link=`https://t.me/${BOT_NAME}?startapp=r${L.code}`;try{TG.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(txt));return}catch(e){}}
  const link=location.origin+location.pathname+'?room='+L.code;
  if(navigator.share){navigator.share({title:'Paty Cars',text:txt,url:link}).catch(()=>{});return}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt+' '+link).then(()=>toast('Посилання скопійовано')).catch(()=>toast('Код кімнати: '+L.code));else toast('Код кімнати: '+L.code)}

/* ---------- PeerJS transport ---------- */
let peerLib=null;
function loadPeer(){if(window.Peer)return Promise.resolve();if(peerLib)return peerLib;
  const urls=['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];let i=0;
  return peerLib=new Promise((res,rej)=>{const next=()=>{if(i>=urls.length){peerLib=null;rej({type:'lib'});return}
    const s=document.createElement('script');s.src=urls[i++];s.onload=()=>window.Peer?res():next();s.onerror=next;document.head.appendChild(s)};next()})}
// Public relay requires fresh Cloudflare Turnstile verification; direct-only mode is explicit.
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}];
const TURN_ENDPOINT108='https://paty-cars-turn.lexar-uaco.workers.dev/ice';
const TURN_SITEKEY108='0x4AAAAAAHEtFedqzhOTtnDI';
let turnCache108=null,turnScript108=null;
function waitAbort108(p,signal){
 if(!signal)return p;
 if(signal.aborted)return Promise.reject({type:'cancelled'});
 return new Promise((resolve,reject)=>{
  const finish=(ok,v)=>{signal.removeEventListener('abort',cancel);(ok?resolve:reject)(v)};
  const cancel=()=>finish(false,{type:'cancelled'});
  signal.addEventListener('abort',cancel,{once:true});p.then(v=>finish(true,v),e=>finish(false,e))
 })
}
function turnApi108(){
 if(window.turnstile?.render&&window.turnstile?.execute)return Promise.resolve(window.turnstile);
 if(turnScript108)return turnScript108;
 turnScript108=new Promise((resolve,reject)=>{
  const script=document.createElement('script');let done=false;
  const finish=(ok,v)=>{if(done)return;done=true;clearTimeout(timer);script.onload=script.onerror=null;if(!ok)script.remove();(ok?resolve:reject)(v)};
  const timer=setTimeout(()=>finish(false,{type:'turn-check'}),20000);
  const loaded=()=>{try{const api=window.turnstile;if(!api)return finish(false,{type:'turn-check'});
   const ready=()=>api.render&&api.execute?finish(true,api):finish(false,{type:'turn-check'});
   if(typeof api.ready==='function')api.ready(ready);else ready()
  }catch(_){finish(false,{type:'turn-check'})}};
  script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.onload=loaded;script.onerror=()=>finish(false,{type:'turn-check'});document.head.appendChild(script)
 }).catch(e=>{turnScript108=null;throw e});
 return turnScript108
}
async function turnProof108(signal,guard){
 const api=await waitAbort108(turnApi108(),signal);guard();
 const host=$('oTurnWidget108');host.hidden=false;host.replaceChildren();
 return new Promise((resolve,reject)=>{
  let widget=null,done=false,timer;
  const clean=()=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);if(widget!==null)try{api.remove(widget)}catch(_){}host.replaceChildren();host.hidden=true};
  const finish=(ok,v)=>{if(done)return;done=true;clean();(ok?resolve:reject)(v)};
  const cancel=()=>finish(false,{type:'cancelled'}),bad=()=>finish(false,{type:'turn-check'});
  if(signal?.aborted){cancel();return}
  signal?.addEventListener('abort',cancel,{once:true});
  // Allow the user to solve an interactive Managed challenge themselves.
  timer=setTimeout(()=>finish(false,{type:'turn-check-timeout'}),90000);
  try{
   widget=api.render('#oTurnWidget108',{sitekey:TURN_SITEKEY108,action:'paty_turn',execution:'execute',appearance:'interaction-only',size:'compact',theme:'dark',language:'uk',retry:'never','refresh-expired':'never','refresh-timeout':'never','response-field':false,
    callback:token=>{if(typeof token==='string'&&token.length>=10&&token.length<=2048)finish(true,token);else bad()},
    'error-callback':()=>{bad();return true},'expired-callback':bad,'timeout-callback':()=>finish(false,{type:'turn-check-timeout'})});
   if(done){try{api.remove(widget)}catch(_){}return}
   api.execute('#oTurnWidget108');
   if(!done)requestAnimationFrame(()=>{if(!done&&!host.hidden)host.scrollIntoView({block:'nearest',behavior:'auto'})})
  }catch(_){bad()}
 })
}
async function relayICE108(access,guard){
 if(access.direct)return ICE;
 if(turnCache108&&Date.now()<turnCache108.exp)return turnCache108.servers;
 const signal=access.signal;
 const ac=new AbortController(),cancel=()=>ac.abort();let timeout;
 if(signal?.aborted)throw {type:'cancelled'};
 signal?.addEventListener('abort',cancel,{once:true});
 oStatus('Автоматична перевірка мережі…');
 try{
  // Exactly one fresh proof per mint; failed/expired proofs are not retried invisibly.
  const turnstileToken=await turnProof108(signal,guard);guard();
  oStatus('Отримуємо доступ до мережевого ретранслятора…');
  timeout=setTimeout(()=>ac.abort(),12000);
  const res=await fetch(TURN_ENDPOINT108,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({turnstileToken}),mode:'cors',credentials:'omit',cache:'no-store',signal:ac.signal});guard();
  if(res.status===400||res.status===401||res.status===403)throw {type:'turn-check'};
  if(res.status===429)throw {type:'turn-rate'};
  if(res.status===503)throw {type:'turn-disabled'};
  if(!res.ok)throw {type:'turn-offline'};
  const data=await res.json(), arr=data?.iceServers;guard();
  if(!Array.isArray(arr)||!arr.length||arr.length>8||!Number.isFinite(data.ttl)||data.ttl<180)throw {type:'turn-offline'};
  const servers=arr.map(q=>{
   const urls=typeof q?.urls==='string'?[q.urls]:q?.urls;
   if(!Array.isArray(urls)||!urls.length||urls.length>12||!urls.every(v=>typeof v==='string'&&/^(stuns?|turns?):(?:[a-z0-9-]+[.])*cloudflare[.]com(?::[0-9]+)?(?:[?]transport=(?:tcp|udp))?$/i.test(v)))throw {type:'turn-offline'};
   if(urls.some(v=>/^turns?:/i.test(v))){if(typeof q.username!=='string'||typeof q.credential!=='string'||!q.username||!q.credential)throw {type:'turn-offline'};return {urls,username:q.username,credential:q.credential}}
   return {urls};
  });
  if(!servers.some(q=>q.urls.some(v=>/^turns?:/i.test(v))))throw {type:'turn-offline'};
  const all=[...ICE,...servers];turnCache108={servers:all,exp:Date.now()+Math.min(600000,(data.ttl-120)*1000)};
  return all
 }catch(e){if(signal?.aborted||e?.type==='cancelled')throw {type:'cancelled'};if(typeof e?.type==='string'&&e.type.startsWith('turn-'))throw e;throw {type:'turn-offline'}}
 finally{clearTimeout(timeout);signal?.removeEventListener('abort',cancel)}
}
async function peerOpts(access,guard){const h=QS.get('peer');if(!h)return {debug:0,config:{iceServers:await relayICE108(access,guard),iceCandidatePoolSize:2}};const [host,port]=h.split(':');return {host,port:+port||9000,path:'/',secure:false,debug:0,config:{iceServers:[]}}}
async function newPeer(id,guard,access){const opts=await peerOpts(access,guard);guard();return new Promise((res,rej)=>{let done=false,p,timer;
  const fin=(ok,v)=>{if(done)return;done=true;clearTimeout(timer);access.signal?.removeEventListener('abort',cancel);if(!ok)try{p?.destroy()}catch(_){}(ok?res:rej)(v)};
  const cancel=()=>fin(false,{type:'cancelled'});
  try{p=id?new Peer(id,opts):new Peer(opts)}catch(e){fin(false,e);return}
  access.signal?.addEventListener('abort',cancel,{once:true});
  if(access.signal?.aborted){cancel();return}
  p.on('open',()=>fin(true,p));p.on('error',e=>fin(false,e));timer=setTimeout(()=>fin(false,{type:'timeout'}),12000)})}
function dial(peer,id,timeout=16000){return new Promise((res,rej)=>{let done=false,c,timer;
  const onErr=e=>{if(e&&e.type==='peer-unavailable'&&String(e.message||'').includes(id))fin(false,{type:'unavailable'});else if(['network','server-error','socket-error','disconnected'].includes(e?.type))fin(false,{type:'network'})};
  const onOpen=()=>fin(true,c),onError=e=>fin(false,{type:'dial',cause:e?.type||'channel'}),onClose=()=>fin(false,{type:'dial',cause:'closed'});
  const fin=(ok,v)=>{if(done)return;done=true;clearTimeout(timer);peer.off('error',onErr);
    if(c){c.off('open',onOpen);c.off('error',onError);c.off('close',onClose);if(!ok)try{c.close()}catch(_){}}
    (ok?res:rej)(v)};
  peer.on('error',onErr);try{c=peer.connect(id,{reliable:true,serialization:'json'})}catch(e){fin(false,e);return}
  if(done){try{c?.close()}catch(_){}return}if(!c){fin(false,{type:'dial'});return}
  c.on('open',onOpen);c.on('error',onError);c.on('close',onClose);timer=setTimeout(()=>fin(false,{type:'dial'}),timeout);
  if(c.open)onOpen()})}
// say hello to a host; resolves with its first answer: {t:'lobby'} or {t:'no'}
function hello(c){return new Promise((res,rej)=>{let done=false,timer;
  const h=d=>{if(d&&(d.t==='lobby'||d.t==='no'))fin(true,d)},lost=()=>fin(false,{type:'hello-closed'});
  const fin=(ok,v)=>{if(done)return;done=true;clearTimeout(timer);c.off('data',h);c.off('close',lost);c.off('error',lost);(ok?res:rej)(v)};
  c.on('data',h);c.on('close',lost);c.on('error',lost);timer=setTimeout(()=>fin(false,{type:'hello-timeout'}),8000);
  try{c.send({t:'hi',v:NET_V,rv:1,toyXL:1,toyRoute80:1,toyBridge90:1,toyZone108:1,arenaZone109:1,toyCenter109:1,bridge94:2,resume93:1,ping108:1,nick:save.nick||'Гравець',car:save.sel,col:paintOf(save.sel)})}catch(_){lost()}})}
function netErr(e){const t=e&&e.type;return t==='turn-check'?'Не вдалося пройти перевірку мережі. Спробуй ще раз або дозволь Cloudflare у браузері. Можна вибрати лише пряме з’єднання. [TURN]':t==='turn-check-timeout'?'Перевірка мережі не завершилася. Спробуй ще раз. [TURN]':t==='turn-disabled'?'Автоматичний ретранслятор ще не доступний. Спробуй пізніше або вибери лише пряме з’єднання. [TURN]':t==='turn-rate'?'Ліміт запитів до ретранслятора. Спробуй пізніше або вибери лише пряме з’єднання. [TURN]':t==='turn-offline'?'Не вдалося отримати доступ до ретранслятора. Перевір інтернет і спробуй знову. [TURN]':t==='version'?'Ця кімната має несумісну версію гри. Оновіть гру обидва.':t==='lib'?'Не вдалося завантажити онлайн-модуль. Перевір інтернет.':t==='unavailable'?'Кімнату не знайдено. Перевір код.':(t==='dial'||t==='webrtc')?'Не вдалося встановити з’єднання з кімнатою. Спробуйте автоматичне підключення або одну Wi‑Fi мережу. [RTC]':(t==='hello-timeout'||t==='hello-closed')?'З’єднання встановлено, але кімната не відповіла. Нехай господар залишиться в лобі. [LOBBY]':
  t==='network'||t==='server-error'||t==='socket-error'||t==='timeout'?'Немає зв\'язку з сервером гри. Спробуй ще раз.':t==='browser-incompatible'?'Цей браузер не підтримує онлайн-гру.':'Помилка з\'єднання. Спробуй ще раз.'}
const noTxt={full:'Кімната заповнена',started:'Гра вже йде, спробуй пізніше',version:'У друга інша версія гри. Оновіть гру обидва.'};
let busy=false,onlineMode=null,activeOp=null;
function busyUI(on){busy=on;for(const id of ['oQuick','oCreate','oJoin','oModeSelect','oCode','oProfile','oDirect108'])$(id).disabled=on;$('oClose').textContent=on?'Скасувати пошук':NET.role?'Вийти з кімнати':'Закрити'}
function cancelBusy(){const op=activeOp;if(!op)return;activeOp=null;op.controller.abort();for(const p of op.peers)try{p.destroy()}catch(_){}busyUI(false);oStatus('')}
async function withBusy(msg,fn){if(devSave82||busy||NET.role)return;const ctrl=new AbortController();const op={controller:ctrl,access:{direct:$('oDirect108').checked,signal:ctrl.signal},peers:new Set(),check(){if(activeOp!==this||ctrl.signal.aborted)throw {type:'cancelled'}},async peer(id){const p=await newPeer(id,()=>this.check(),this.access);if(activeOp!==this){try{p.destroy()}catch(_){}throw {type:'cancelled'}}this.peers.add(p);return p}};activeOp=op;busyUI(true);oStatus(msg);
  try{await fn(op)}catch(e){if(activeOp===op){console.warn(e);oStatus(netErr(e));netReset()}}finally{for(const p of op.peers)if(p!==NET.peer)try{p.destroy()}catch(_){}if(activeOp===op){activeOp=null;busyUI(false)}op.controller.abort()}}


/* ---------- rooms ---------- */
const CODE_CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCap=()=>save.mode==='soccer'?save.team*2:save.bots+1;
const onlineMapKeys93=()=>MAPKEYS.filter(k=>!['ztown','parking','office','lab','kitchen','garage','market','build','moon'].includes(k)&&!MAPS[k].hens);
function onlineModeOK(id){return Object.hasOwn(MODES,id)&&!['race','flag','zombie','hens'].includes(id)}
function selMode(){const id=onlineMode||save.mode;return save.modes.includes(id)&&onlineModeOK(id)?id:'derby'}
function createRoom(){withBusy('Створюємо кімнату…',async op=>{await loadPeer();op.check();const mk=selMode();
  for(let k=0;k<5;k++){const code=[...Array(4)].map(()=>pick([...CODE_CH])).join('');
    try{const p=await op.peer(NET_PFX+'r-'+code);op.check();startHost(p,code,false,mk);oStatus('');return}catch(e){if(e.type!=='unavailable-id')throw e}}
  throw {type:'network'}})}
function joinRoom(code){const normalized=roomCode107(code);if(!normalized){oStatus('Невірний код кімнати.');return}
  withBusy('Зв’язок із сервером гри…',async op=>{await loadPeer();op.check();const me=await op.peer();op.check();
  oStatus('Налагоджуємо зв’язок із '+normalized+'…');const id=NET_PFX+'r-'+normalized;let c;
  try{c=await dial(me,id)}catch(e){op.check();if(e.type!=='dial'||me.destroyed||me.disconnected)throw e;
    oStatus('Перша спроба не вдалася. Повторюємо один раз…');await new Promise(r=>setTimeout(r,350));op.check();c=await dial(me,id,12000)}
  op.check();oStatus('Чекаємо підтвердження кімнати '+normalized+'…');const r=await hello(c);op.check();
  if(r.t==='no'){oStatus(noTxt[r.why]||'Не вдалося увійти');return}if(!validLobby(r))throw {type:'version'};
  startClient(me,c,r);oStatus('')})}
function quickMatch(){const mk=selMode();withBusy('Шукаємо гру…',async op=>{await loadPeer();op.check();const me=await op.peer();
  for(let n=1,tries=0;n<=8&&tries<14;n++,tries++){const id=NET_PFX+'q-'+mk+'-'+n;let c;
    try{c=await dial(me,id);op.check();const r=await hello(c);op.check();if(r.t==='lobby'&&validLobby(r)){startClient(me,c,r);oStatus('');return}try{c.close()}catch(_){}}
    catch(e){if(c)try{c.close()}catch(_){}op.check();if(e.type!=='unavailable')continue;
      try{const hp=await op.peer(id);op.check();startHost(hp,null,true,mk);oStatus('');return}
      catch(e2){if(e2.type==='unavailable-id'){n--;continue}throw e2}}}
  throw {type:'network'}})}
function validLobby(d){return d&&d.t==='lobby'&&onlineModeOK(d.mk)&&Number.isInteger(d.cap)&&d.cap>=2&&d.cap<=8&&Array.isArray(d.players)&&d.players.length>0&&d.players.length<=d.cap&&d.players.every(p=>p&&typeof p.nick==='string')};

// The reconnect ticket is ephemeral, per seat and sent only to that peer.
// Old clients and insecure contexts without cryptographic randomness use the old path.
const NET_RESUME_GRACE93=15000,NET_RESUME_LIMIT93=11000;
function netTicket93(){try{const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')}catch(_){return null}}
const netTicketValid93=t=>typeof t==='string'&&/^[a-f0-9]{32}$/.test(t);
function netZero93(p){p.x=p.z=0;p.dash=p.ab=false;p.inputAt=performance.now()}
function hostPrune93(force=false){if(NET.role!=='host')return;
  const now=performance.now();NET.players=NET.players.filter(p=>!p.detached93||(!force&&p.detached93>now))}
function netReset(delay93=0){
  // Retire the session before destroying its transport; destroy can emit close
  // synchronously and a late callback must never tear down a later room.
  const old=NET;NET={role:null,phase:null};clearInterval(old.tick);if(!delay93)try{old.resumeConn93?.close()}catch(_){}
  const destroy=()=>{try{old.peer&&old.peer.destroy()}catch(e){}};if(delay93)setTimeout(destroy,delay93);else destroy()
  $('netBadge').classList.add('hide');$('pRestart').classList.remove('hide')}
function netLeave(){let flush93=0;if(NET.role==='client'){try{const c=NET.resumeConn93||NET.conn;if(c?.open){c.send({t:'bye'});flush93=150}}catch(e){}}netReset(flush93);renderOnline()}

// host
function startHost(peer,code,quick,mk){
  netReset();NET={role:'host',phase:'lobby',peer,code,quick,mk:mk||selMode(),players:[{nick:save.nick||'Гравець',car:save.sel,col:paintOf(save.sel)}],ev:[],pid:0,t0:performance.now(),qT:null};
  NET.cap=Math.min(8,NET.mk==='soccer'?save.team*2:save.bots+1);
  const room=NET;
  peer.on('connection',c=>{if(NET!==room){try{c.close()}catch(_){}return}
    c.on('data',d=>{if(NET===room)hostMsg(c,d)});
    c.on('close',()=>{if(NET===room)hostDrop(c,true)});c.on('error',()=>{if(NET===room)hostDrop(c,true)})});
  peer.on('disconnected',()=>{if(NET===room)try{peer.reconnect()}catch(e){}});
  NET.tick=setInterval(hostLobbyTick,500);renderOnline();open('mOnline')}
function lobbyMsg(me){return {t:'lobby',mk:NET.mk,cap:NET.cap,code:NET.code,quick:NET.quick,me:me||0,resumeTicket93:NET.players[me]?.ticket93||undefined,cd:NET.qT?Math.max(0,Math.ceil((NET.qT-performance.now())/1000)):0,
  players:NET.players.map(p=>({nick:p.nick,car:p.car}))}}
function hostBroadcastLobby(){NET.players.forEach((p,i)=>{if(p.conn&&p.conn.open)p.conn.send(lobbyMsg(i))});if(!$('mOnline').classList.contains('hide'))renderOnline()}
function hostLobbyTick(){if(NET.role!=='host')return;hostPrune93();pingTick108();if(NET.phase!=='lobby')return;
  if(NET.quick){const n=NET.players.length;
    if(n>=NET.cap&&(!NET.qT||NET.qT-performance.now()>3000))NET.qT=performance.now()+3000;
    else if(n>=2&&!NET.qT)NET.qT=performance.now()+12000;else if(n<2)NET.qT=null;
    if(NET.qT&&performance.now()>=NET.qT){hostStart();return}}
  hostBroadcastLobby()}
function hostMsg(c,d){if(!d||NET.role!=='host')return;
  if(d.t==='resume93'){hostResume93(c,d);return}
  const p=NET.players.find(q=>q.conn===c&&!q.detached93);
  if(d.t==='hi'){if(p)return;
    const no=why=>{try{c.send({t:'no',why})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},500)};
    if(d.v!==NET_V)return no('version');if(NET.phase!=='lobby')return no('started');if(NET.players.length>=NET.cap)return no('full');
    NET.players.push({conn:c,nick:String(d.nick||'Гравець').slice(0,12),car:Object.hasOwn(CAR,d.car)?d.car:'bolt',col:+d.col||0xffd23f,rv:d.rv===1,toyXL:d.toyXL===1,toyRoute80:d.toyRoute80===1,toyBridge90:d.toyBridge90===1,toyZone108:d.toyZone108===1,arenaZone109:d.arenaZone109===1,toyCenter109:d.toyCenter109===1,bridge94:d.bridge94===2,ticket93:d.resume93===1?netTicket93():null,pingCap108:d.ping108===1,x:0,z:0,d:0,a:0,dash:false,ab:false});
    SFX.coin();hostBroadcastLobby();return}
  if(!p)return;
  if(d.t==='ready'){if(NET.phase!=='end'||d.r!==NET.round||!p.rv||typeof d.on!=='boolean')return;
    p.ready=d.on;hostRematch();return}
  if(d.t==='in'){if(NET.phase!=='match'||(p.rv&&d.r!==NET.round))return;p.inputAt=performance.now();p.x=clamp(+d.x||0,-1.5,1.5);p.z=clamp(+d.z||0,-1.5,1.5);if(d.d>p.d){p.d=d.d;p.dash=true}if(d.a>p.a){p.a=d.a;p.ab=true}}
  else if(d.t==='p'&&Number.isFinite(d.c)&&d.c>=0)try{c.send({t:'P',c:d.c})}catch(_){}
  else if(d.t==='P'&&p.pingCap108){pingMeasure108(p,d.c);pingRefresh108()}
  else if(d.t==='bye')hostDrop(c)}
function hostResume93(c,d){
  if(NET.players.some(q=>q.conn===c))return;
  const p=netTicketValid93(d.ticket)&&d.r===NET.round&&NET.phase==='match'&&G&&NET.players.find(q=>q.ticket93===d.ticket&&q.car_&&(!q.detached93||q.detached93>performance.now()));
  if(!p){try{c.send({t:'resumeNo93'})}catch(_){}setTimeout(()=>{try{c.close()}catch(_){}},300);return}
  const prev=p.conn;p.conn=c;p.detached93=0;clearPing108(p);netZero93(p);p.car_.net=p;
  if(prev!==c)try{prev.close()}catch(_){}
  try{c.send({t:'resumeOK93',r:NET.round,d:p.d,a:p.a})}catch(_){hostDrop(c,true);return}
  feed(`${p.nick} повернувся до матчу`);showBadge()
}
function hostDrop(c,allowResume=false){if(NET.role!=='host')return;const i=NET.players.findIndex(q=>q.conn===c);if(i<0)return;const p=NET.players[i];
  if(p.detached93)return;
  if(allowResume&&p.ticket93&&p.car_&&G&&NET.phase==='match'){
    p.detached93=performance.now()+NET_RESUME_GRACE93;netZero93(p);p.car_.net=null;
    try{c.close()}catch(_){}feed(`${p.nick}: зв’язок втрачено, тимчасово бот`);showBadge();return
  }
  NET.players.splice(i,1);try{c.close()}catch(e){}
  if(p.car_&&G&&NET.phase==='match'){p.car_.net=null;feed(`${p.nick} вийшов, замість нього бот`)}
  if(NET.phase==='end')hostRematch();else hostBroadcastLobby();if(NET.phase==='match')showBadge()}


function rematchView(q){const msg=$('eReady'),b=$('eAgain');msg.hidden=false;b.removeAttribute('aria-pressed');
  if(!q||!q.ok){msg.textContent=q&&q.n===1?'Суперник вийшов. Можна повернутися до кімнати.':'Реванш недоступний у цій кімнаті. Можна повернутися до лобі.';b.textContent='У кімнату';return}
  b.setAttribute('aria-pressed',String(!!q.me));b.textContent=q.me?'Скасувати готовність':'Ще раз';
  msg.textContent=q.me?`Чекаємо на інших · готові ${q.ready}/${q.n}`:`Реванш у цій кімнаті · готові ${q.ready}/${q.n}`}
function hostRematch(){if(NET.role!=='host'||NET.phase!=='end')return;
  const P=NET.players,n=P.length,ok=n>1&&P.slice(1).every(p=>p.rv&&p.conn.open),ready=P.filter(p=>p.ready).length;
  const q={t:'readyState',r:NET.round,n,ok,ready};NET.readyState={...q,me:!!P[0].ready};
  for(const p of P.slice(1))if(p.conn.open)try{p.conn.send({...q,me:!!p.ready})}catch(_){}
  rematchView(NET.readyState);
  if(ok&&ready===n)hostStart(true)}
function toggleRematch(){const q=NET.readyState;if(NET.phase!=='end'||!q?.ok){close('mEnd');backToRoom();return}
  if(NET.role==='host'){const p=NET.players[0];p.ready=!p.ready;hostRematch();return}
  if(NET.conn?.open){const prev=q.me;q.me=!prev;
    try{NET.conn.send({t:'ready',r:NET.round,on:q.me});const local={...q,ready:Math.max(0,Math.min(q.n,q.ready+(q.me?1:-1)))};NET.readyState=local;rematchView(local)}catch(_){q.me=prev;hostGone()}}else hostGone()}
function hostStart(again=false){if(NET.role!=='host'||(again?NET.phase!=='end':NET.phase!=='lobby'))return;
  const mk=NET.mk,soccer=mk==='soccer',n=soccer?Math.max(2,NET.cap):Math.max(NET.cap,NET.players.length),half=n/2;
  // seats: host is seat 0; in football humans alternate between the teams
  const seat=[];NET.players.forEach((p,i)=>{seat.push(soccer?(i%2?half+(i>>1):(i>>1)):i)});
  const roster=Array(n).fill(null);NET.players.forEach((p,i)=>{if(i>0)roster[seat[i]]={nick:p.nick,car:p.car,col:p.col}});
  const bridgeOK=NET.players.slice(1).every(p=>p.bridge94===true),toyZoneOK=NET.players.slice(1).every(p=>p.toyZone108===true),zoneOK=NET.players.slice(1).every(p=>p.arenaZone109===true),NETMAPS=onlineMapKeys93().filter(k=>(k!=='bridge'||bridgeOK)&&(k!=='toys'||toyZoneOK));
  const requested=again&&NET.roundMap!=null?NET.roundMap:save.map;
  const map=mk==='soccer'||mk==='bomb'?null:(requested==='random'||!NETMAPS.includes(requested)?pick(NETMAPS):requested);
  const bridgeFallback=!!map&&requested==='bridge'&&!bridgeOK,toyFallback=!!map&&requested==='toys'&&!toyZoneOK,zoneFallback=!!map&&!zoneOK&&arenaZoneEligible109(mk,map);
  NET.roundMap=map;NET.round=(NET.round||0)+1;NET.readyState=null;resetControls();
  close('mOnline');close('mEnd');NET.phase='match';NET.qT=null;NET.ended=false;NET.over=false;NET.elimN=0;NET.ev=[];NET.lastSnap=0;
  const toyXL=map==='toys'&&NET.players.slice(1).every(p=>p.toyXL===true)?1:0;
  const toyRoute80=toyXL&&NET.players.slice(1).every(p=>p.toyRoute80===true)?1:0;
  const toyBridge90=toyRoute80&&NET.players.slice(1).every(p=>p.toyBridge90===true)?1:0;
  const toyZone108=map==='toys'&&toyZoneOK?1:0;
  const toyCenter109=toyZone108&&toyBridge90&&NET.players.slice(1).every(p=>p.toyCenter109===true)?1:0;
  const arenaZone109=zoneOK?1:0;
  netBuild({mk,map,n,roster,toyXL,toyRoute80,toyBridge90,toyZone108,toyCenter109,arenaZone109},0);
  G.cars[0].name=save.nick||'Гравець';
  NET.players.forEach((p,i)=>{p.ready=false;p.x=p.z=p.d=p.a=0;p.dash=p.ab=false;p.inputAt=performance.now();if(i>0){const c=G.cars[seat[i]];c.net=p;p.car_=c}});
  const full=G.cars.map(c=>({nick:c.name,car:c.id,col:c.col}));
  const ph=MP?MP.fires.map(f=>r2(f.ph)):[];
  NET.players.forEach((p,i)=>{if(i>0&&p.conn.open)p.conn.send({t:'start',r:NET.round,mk,map,n,roster:full,me:seat[i],ph,toyXL,toyRoute80,toyBridge90,toyZone108,toyCenter109,arenaZone109,bridge94:map==='bridge'?2:0})});
  showBadge();if(bridgeFallback)toast('Для нового мосту онови гру всім учасникам. Обрано сумісну карту.');if(toyFallback)toast('Для нової зони дитячої кімнати онови гру всім учасникам. Обрано сумісну карту.');else if(map==='toys'&&!toyCenter109)toast('Для нового центрального мосту онови гру всім учасникам. Використано сумісну карту.');if(zoneFallback)toast('У кімнаті старі версії: діють попередні правила арени. Оновіть гру, щоб грати з новими зонами.')}
// build a match from a roster; seat myIdx is this device's car
function netBuild(cfg,myIdx){
  const keep={bots:save.bots,team:save.team};
  if(cfg.mk==='soccer')save.team=cfg.n/2;else save.bots=cfg.n-1;
  try{tutNext=false}catch(e){} // never turn an online match into the tutorial
  try{startMatch(cfg.mk,false,cfg.map||undefined,cfg.toyRoute80===1?TOY_ROUTE80:cfg.toyXL===1?TOY_GROW:1,cfg.toyBridge90===1,cfg.toyZone108===1,cfg.toyCenter109===1,cfg.arenaZone109===1)}finally{save.bots=keep.bots;save.team=keep.team}
  for(let i=0;i<G.cars.length;i++){const r=cfg.roster[i];if(!r)continue;const o=G.cars[i],isMe=i===myIdx;
    const c=newCar(CAR[r.car]?r.car:'bolt',r.col,r.nick,isMe,o.team,i);c.x=o.x;c.z=o.z;c.a=o.a;c.name=r.nick;scene.remove(o.g);G.cars[i]=c}
  G.player=G.cars[myIdx];G.online=true;
  const ab=G.player.ab;$('abil').classList.toggle('hide',!ab);if(ab)$('abTxt').textContent=AB[ab].em+' '+AB[ab].n;
  $('pRestart').classList.add('hide')}
// Actual data-channel round trip: p/P echoes a local monotonic timestamp.
// No server RTT assumption, seed value, clock sync or unbounded probe list.
function clearPing108(p){p.pingPending108=null;p.pingAt108=-Infinity;p.pingValue108=null;p.pingSentAt108=-Infinity}
function pingSend108(p,c,now){
 if(!c?.open||now-(p.pingSentAt108??-Infinity)<2000)return;
 if(p.pingPending108!=null&&now-p.pingPending108<8000)return;
 p.pingPending108=now;p.pingSentAt108=now;
 try{c.send({t:'p',c:now})}catch(_){p.pingPending108=null}
}
function pingMeasure108(p,stamp){
 const now=performance.now(),sample=now-stamp;
 if(!Number.isFinite(stamp)||p.pingPending108!==stamp||sample<0||sample>8000)return false;
 p.pingPending108=null;
 p.pingValue108=Number.isFinite(p.pingValue108)&&now-(p.pingAt108??-Infinity)<8000?p.pingValue108*.7+sample*.3:sample;
 p.pingAt108=now;return true
}
function pingValid108(p,now){return Number.isFinite(p?.pingValue108)&&now-(p.pingAt108??-Infinity)<8000}
function pingInfo108(){
 const now=performance.now(),n=v=>Math.max(1,Math.round(v))+' мс';
 if(NET.role==='client'){const valid=!NET.reconnecting93&&NET.conn?.open&&pingValid108(NET,now);
  return {compact:valid?n(NET.pingValue108):'—',long:'Пінг до господаря: '+(valid?n(NET.pingValue108):'— (чекаємо вимірювання)')}}
 if(NET.role==='host'){
  const players=NET.players.filter(p=>p.conn?.open&&!p.detached93),measured=players.filter(p=>pingValid108(p,now));
  const worst=measured.length?Math.max(...measured.map(p=>p.pingValue108)):null;
  return {compact:worst===null?'—':n(worst),long:players.length?'Пінг гравців: '+(worst===null?'—':('до '+n(worst)))+(measured.length<players.length?' ('+measured.length+'/'+players.length+' виміряно)':''):'Пінг: — (немає підключених гравців)'}
 }
 return {compact:'—',long:'Пінг: —'}
}
function pingRefresh108(){
 if(!NET.role)return;
 const info=pingInfo108(),lobby=$('oPing108');if(lobby&&lobby.textContent!==info.long)lobby.textContent=info.long;
 const badge=$('netBadge');if(NET.phase==='match'&&!badge.classList.contains('hide')&&!NET.reconnecting93&&!NET.stalled){
  const txt='Пінг '+info.compact+(NET.role==='host'?' · хост':'');if(badge.textContent!==txt)badge.textContent=txt;badge.title=info.long
 }
}
function pingTick108(){
 const now=performance.now();
 if(NET.role==='host')for(const p of NET.players){if(p.pingCap108&&!p.detached93)pingSend108(p,p.conn,now)}
 else if(NET.role==='client'&&!NET.reconnecting93)pingSend108(NET,NET.conn,now);
 pingRefresh108()
}
function showBadge(){const b=$('netBadge');b.classList.remove('hide');const info=pingInfo108();b.textContent='Пінг '+info.compact+(NET.role==='host'?' · хост':'');b.title=info.long}


// host: per-tick work after the normal simulation step
function netOver(){const g=G;if(!g)return false;if(g.mode==='soccer')return g.time<=0;
  if(g.resp){const lead=g.cars.reduce((a,b)=>b.hs>a.hs?b:a);return lead.hs>=g.goal||g.time<=0}
  return g.cars.filter(c=>c.alive&&!c.falling).length<=1}
function hostAfter(){const g=G;
  if(g.elim.length>NET.elimN){for(let k=NET.elimN;k<g.elim.length;k++)for(const c of g.cars)if(c.alive&&!c.falling)c.surv=(c.surv||0)+1;NET.elimN=g.elim.length}
  if(!NET.over&&netOver()){NET.over=true;const g0=g;setTimeout(()=>{if(G===g0)hostEnd()},g.mode==='soccer'||g.resp?0:900)}
  const now=performance.now();if(now-NET.lastSnap>=50){NET.lastSnap=now;const s=snapshot();for(const p of NET.players)if(!p.detached93&&p.conn&&p.conn.open)try{p.conn.send(s)}catch(e){}}}
function snapshot(){const g=G,ci=c=>c?g.cars.indexOf(c):-1;
  const s={t:'s',r:NET.round,ts:performance.now(),T:r2(g.T),st:g.state,cd:r2(g.cd),R:r2(g.R),Rw:r2(g.Rw),el:g.elim.map(ci),
    c:g.cars.map(c=>[r2(c.x),r2(c.z),r2(c.a),r2(c.y),r2(c.vx),r2(c.vz),r2(c.w),
      (c.alive?1:0)|(c.falling?2:0)|(c.boom?4:0)|(c.air?8:0)|(c.giant?16:0)|(c.dashT>0?32:0)|(c.magT>0?64:0),
      Math.round(c.hp),r2(c.hs||0),c.kos|0,c.goals|0,r2(Math.max(0,c.shieldT||0)),r2(Math.max(0,c.boostT)),r2(Math.max(0,c.burnT)),r2(Math.max(0,c.abCd)),r2(c.slip),
      c.onRamp&&MP?MP.ramps.indexOf(c.onRamp):-1,r2(c.vy),r2(Math.max(0,c.dashCd)),c.lost||0,c.toyBridge80?1:0])};
  if(g.toyZone108)s.tzk108=Math.round(g.toyZoneK108*10000)/10000;
  if(g.arenaZone109)s.zk109=Math.round(g.toyZoneK108*10000)/10000;
  if(g.mode==='soccer'){const b=g.ball;s.b=[r2(b.x),r2(b.z),r2(b.y),r2(b.vx),r2(b.vz)];s.sc=g.score;s.tm=r2(g.time)}
  if(g.mode==='bomb'){s.h=ci(g.holder);s.bt=r2(g.bombT)}
  if(g.resp)s.tm=r2(g.time);
  if(g.hill&&g.zone){const Z=g.zone;s.z=[r2(Z.x),r2(Z.z),r2(Z.t),ci(Z.owner),Z.cont?1:0]}
  if(g.stars)s.sl=g.starL.map(q=>[r2(q.x),r2(q.z),r2(q.y)]);
  if(MP){const m={pk:MP.picks.map(p=>[p.nid||(p.nid=++NET.pid),p.kind,r2(p.x),r2(p.z),r2(p.life)])};
    if(MP.train)m.tu=r2(MP.train.u);if(MP.spin)m.sp=r2(MP.spin.a);if(MP.bl)m.bl94=[Math.round(MP.bl.th*1e4)/1e4,MP.bl.ph,r2(MP.bl.t),MP.bl.warn?1:0];
    if(MP.props&&MP.props.length){m.pl=MP.plsig||(MP.plsig=MP.plist.map(q=>[r2(q[0]),r2(q[1]),q[2]]));
      m.ps=MP.props.map(p=>{const q=p.b.quaternion;return p.dead?0:[r2(p.x),r2(p.z),r2(p.y),r2(p.g.rotation.y),r2(q.x),r2(q.y),r2(q.z),r2(q.w),r2(p.b.position.y)]})}
    if(MP.ball){const b=MP.ball;m.bb=[r2(b.x),r2(b.z),r2(b.y),r2(b.vx),r2(b.vz)]}
    if(MP.pin){const P=MP.pin,B=P.ball;m.pb=[r2(B.x),r2(B.z),r2(B.y),B.st==='lane'?0:1,r2(B.t),r2(B.vx),r2(B.vz)];
      m.pinScore=P.points;m.pinLanes=P.lanes.map(l=>l.on);m.pf=r2(P.frenzy||0);m.fl=P.flips.map(f=>r2(f.ang));m.tg=P.targets.map(t=>t.down?1:0);m.bf=P.bumps.map(b=>r2(Math.max(0,b.flash)));m.sf=P.slings.map(q=>r2(Math.max(0,q.flash)))}
    s.m=m}
  s.e=NET.ev.splice(0,80);return s}
function hostEnd(){if(NET.role!=='host'||NET.ended||!G)return;hostPrune93(true);NET.ended=true;NET.phase='end';const g=G;
  const win=g.mode!=='soccer'&&!g.resp?g.cars.find(c=>c.alive&&!c.falling):null;
  const res={t:'end',r:NET.round,el:g.elim.map(c=>g.cars.indexOf(c)),w:win?g.cars.indexOf(win):-1,sc:g.score||null,c:g.cars.map(c=>[r2(c.hs||0),c.kos|0,c.goals|0,c.surv|0])};
  const s=snapshot();for(const p of NET.players)if(p.conn&&p.conn.open)try{p.conn.send(s);p.conn.send(res)}catch(e){}
  localEnd(res);hostRematch()}
// both sides: show this device's result through the normal finish()
function localEnd(res){const g=G;if(!g||g.state==='end')return;
  g.elim=res.el.map(i=>g.cars[i]).filter(Boolean);res.c.forEach((a,i)=>{const c=g.cars[i];if(c){c.hs=a[0];c.kos=a[1];c.goals=a[2];c.surv=a[3]}});
  const me=g.player;g.survived=me.surv|0;if(res.w!==g.cars.indexOf(me)&&!g.elim.includes(me))g.elim.push(me);if(g.mode==='soccer'&&res.sc){g.score=res.sc.slice();if(me.team===1)g.score.reverse()}
  if(g.state==='won'||g.state==='goal')g.state='play';
  NET.final=true;try{finish(res.w===g.cars.indexOf(me))}finally{NET.final=false}
  if(!NET.round)rematchView(null);
  else if(NET.role==='client'){$('eReady').hidden=false;$('eReady').textContent='Перевіряю готовність кімнати…';$('eAgain').disabled=true}}

function backToRoom(){if(NET.role==='host'){hostPrune93(true);NET.phase='lobby';NET.ended=false;NET.players.forEach(p=>{p.car_=null;p.ready=false});ui('home');hostBroadcastLobby();openOnline()}
  else if(NET.role==='client'){NET.phase='lobby';ui('home');openOnline()}
  else ui('home')}

// client
function startClient(peer,conn,lobby){
  netReset();NET={role:'client',phase:'lobby',peer,conn,lobby,buf:[],off:null,rtt:120,dn:0,an:0,lastIn:0,inKey:'',hostGone:false};
  const room=NET;
  bindClient93(room,conn);
  peer.on('disconnected',()=>{if(NET===room)try{peer.reconnect()}catch(e){}});
  NET.tick=setInterval(pingTick108,1000);pingTick108();
  renderOnline();open('mOnline')}
function bindClient93(room,c){
  c.on('data',d=>{if(NET===room&&room.conn===c&&!room.reconnecting93)clientMsg(d)});
  const lost=()=>{if(NET===room&&room.conn===c)hostGone()};
  c.on('close',lost);c.on('error',lost)
}
function resumeAsk93(c,room,ms){return new Promise((resolve,reject)=>{
  let done=false,timer;
  const finish=(ok,v)=>{if(done)return;done=true;clearTimeout(timer);c.off('data',data);c.off('close',fail);c.off('error',fail);(ok?resolve:reject)(v)};
  const fail=()=>finish(false,{type:'closed'});
  const data=d=>{if(d?.t==='resumeNo93')finish(false,{type:'denied93'});else if(d?.t==='resumeOK93'&&d.r===room.round&&Number.isSafeInteger(d.d)&&d.d>=0&&Number.isSafeInteger(d.a)&&d.a>=0)finish(true,d)};
  c.on('data',data);c.on('close',fail);c.on('error',fail);timer=setTimeout(fail,ms);
  try{c.send({t:'resume93',r:room.round,ticket:room.lobby.resumeTicket93})}catch(_){fail()}
})}
async function reconnect93(room){
  const host=room.conn?.peer,until=performance.now()+NET_RESUME_LIMIT93;
  if(!host||room.peer.destroyed)return hostGone(true);
  const old=room.conn;room.reconnecting93=true;room.stalled=true;room.snapAt=-Infinity;clearPing108(room);
  room.buf=[];room.off=null;room.last=null;room.inKey='';room.lastIn=-Infinity;
  const blocked=inputBlocked;resetControls();inputBlocked=blocked;
  $('netBadge').textContent='⌛ Повертаємось у матч…';
  // If the old channel emitted an error but stayed open, do not send further input over it.
  try{old.close()}catch(_){}
  while(NET===room&&room.phase==='match'&&performance.now()<until){
    let c;
    try{
      if(room.peer.destroyed)break;
      if(room.peer.disconnected)try{room.peer.reconnect()}catch(_){}
      c=await dial(room.peer,host,Math.min(2800,Math.max(100,until-performance.now())));
      if(NET!==room){try{c.close()}catch(_){}return}
      room.resumeConn93=c;
      const data=await resumeAsk93(c,room,Math.min(1600,Math.max(100,until-performance.now())));
      if(NET!==room){try{c.close()}catch(_){}return}
      if(!c.open)throw {type:'closed'};
      room.conn=c;room.resumeConn93=null;room.dn=data.d;room.an=data.a;
      room.reconnecting93=false;room.resumeSnap93=true;bindClient93(room,c);pingTick108();
      const blocked=inputBlocked;resetControls();inputBlocked=blocked;
      $('netBadge').textContent='🌐 З’єднання відновлено · чекаємо дані';return
    }catch(e){try{c?.close()}catch(_){}if(NET!==room)return;room.resumeConn93=null;if(e?.type==='denied93')break}
    if(NET===room&&performance.now()<until)await new Promise(r=>setTimeout(r,350))
  }
  if(NET===room){room.reconnecting93=false;hostGone(true)}
}
function hostGone(final93=false){if(NET.role!=='client'||NET.hostGone)return;
  if(!final93&&NET.reconnecting93)return;
  if(!final93&&NET.phase==='match'&&G?.state!=='end'&&netTicketValid93(NET.lobby?.resumeTicket93)&&NET.round&&NET.conn?.peer&&!NET.peer.destroyed){void reconnect93(NET);return}
NET.hostGone=true;
  const inMatch=NET.phase==='match'&&G&&G.state!=='end';
  const code=NET.lobby&&!NET.lobby.quick&&/^[A-Z0-9]{4}$/.test(NET.lobby.code||'')?NET.lobby.code:'';
  const resultShown=G?.state==='end'&&!$('mEnd').classList.contains('hide');
  netReset();resetControls();
  // Legacy peers or an exhausted retry cannot resume the round. Keep the room
  // code in the online form for a manual retry if the host reopens the lobby.
  if(code)$('oCode').value=code;else $('oCode').value='';
  if(resultShown){$('eReady').hidden=false;$('eReady').textContent='Зв’язок із кімнатою втрачено.'+(code?' Код '+code+' збережено в меню онлайн.':'');$('eAgain').disabled=false;$('eAgain').removeAttribute('aria-pressed');$('eAgain').textContent='Грати офлайн';return}
  if(inMatch){closeAll();confirmFn=null;ui('home')}
  openOnline();oStatus((inMatch?'Зв’язок втрачено. Матч перервано. ':'Зв’язок із кімнатою втрачено. ')+(code?'Код збережено. Спробуй увійти, коли лобі відкриється.':'Можна почати новий пошук.'))}
function clientMsg(d){if(!d||NET.role!=='client')return;
  if(d.t==='lobby'){if(!validLobby(d))return;NET.lobby=d;if(NET.phase==='end'&&G&&G.state==='end'){}else if(NET.phase!=='match')NET.phase='lobby';if(!$('mOnline').classList.contains('hide'))renderOnline()}
  else if(d.t==='start'){if(Number.isInteger(d.r)&&d.r<=(NET.round||0))return;clientStart(d)}
  else if(d.t==='readyState'){if(NET.phase!=='end'||d.r!==NET.round||!Number.isInteger(d.n)||d.n<1||d.n>8||!Number.isInteger(d.ready)||d.ready<0||d.ready>d.n||typeof d.ok!=='boolean'||typeof d.me!=='boolean')return;NET.readyState=d;$('eAgain').disabled=false;rematchView(d)}
  else if(d.t==='s'){if(NET.phase==='match'&&G&&(!NET.round||d.r===NET.round))onSnap(d)}
  else if(d.t==='end'){if(G&&NET.phase==='match'&&(!NET.round||d.r===NET.round)){NET.phase='end';localEnd(d)}}
  else if(d.t==='p'&&Number.isFinite(d.c)&&d.c>=0)try{NET.conn.send({t:'P',c:d.c})}catch(_){}
  else if(d.t==='P'){if(pingMeasure108(NET,d.c)){NET.rtt=NET.pingValue108;pingRefresh108()}}}
function clientStart(d){if(d.map==='bridge'&&d.bridge94!==2){netLeave();close('mEnd');ui('home');openOnline();oStatus('Цей міст застарілий. Попроси господаря оновити гру.');return}close('mOnline');close('mEnd');NET.phase='match';NET.buf=[];NET.off=null;NET.me=d.me;NET.last=null;NET.snapAt=performance.now();NET.stalled=false;NET.round=d.r||0;NET.readyState=null;NET.dn=NET.an=NET.lastIn=0;NET.inKey='';resetControls();
  netBuild(d,d.me);if(MP&&d.ph)MP.fires.forEach((f,i)=>{if(d.ph[i]!=null)f.ph=d.ph[i]});
  if(MP)MP.pickT=1e9;showBadge();if(arenaZoneEligible109(d.mk,d.map)&&d.arenaZone109!==1)toast('Господар має стару версію арени. Оновіть гру, щоб грати з новими безпечними зонами.');else if(d.map==='toys'&&d.toyCenter109!==1)toast('Для нового центрального мосту онови гру всім учасникам. Використано сумісну карту.')}

function onSnap(s){const now=performance.now(),off=now-s.ts;
  // Old snapshots cannot steer a resumed match backwards. Reset interpolation
  // across a delivery gap; keep game time and score authoritative on the host.
  if(NET.last&&s.ts<=NET.last.ts)return;
  if(NET.stalled||now-NET.snapAt>NET_SNAPSHOT_GAP){NET.buf=[];NET.off=null;const blocked=inputBlocked;resetControls();inputBlocked=blocked;NET.stalled=false;showBadge()}
  NET.snapAt=now;NET.off=NET.off==null||off<NET.off?off:NET.off+(off-NET.off)*.02;
  NET.buf.push(s);if(NET.buf.length>40)NET.buf.shift();const g=G,prev=NET.last;NET.last=s;
  // global state
  if(g.state!=='end'){if(g.state==='count'&&s.st==='play')flash('Вперед!',.7);g.state=s.st==='end'?'play':s.st}
  g.cd=s.cd;g.R=(g.arenaZone109||g.toyZone108||g.zoneRules109)?R0:s.R;g.Rw=s.Rw;g.elim=s.el.map(i=>g.cars[i]).filter(Boolean);
  const zoneK109=g.arenaZone109?s.zk109:g.toyZone108?s.tzk108:NaN;
  if(arenaZoneActive109()&&Number.isFinite(zoneK109)){g.toyZoneK108=clamp(zoneK109,arenaZoneMin109(g.map),1);
    if(g.toyZoneK108<.999&&!g.shrinkMsg){g.shrinkMsg=true;flash('Безпечна зона звужується! Поза межею втрачаєш HP',1.8,true)}}
  if(!arenaZoneActive109()&&!g.zoneRules109&&g.mode==='derby'&&!g.resp&&s.R<R0-.01&&!g.shrinkMsg){g.shrinkMsg=true;flash(g.map==='toys'?'Стіл звужується! Стережись краю':MAPS[g.map].shrink,1.6,true)}
  if(s.sc){const my=g.player.team;for(const t of [0,1])if(s.sc[t]>g.score[t]){flash(t===my?'ГОЛ!':'Гол суперника',1.8,t!==my);SFX.goal();if(t===my)buzz(60)}g.score=s.sc.slice()}
  if(s.tm!=null)g.time=s.tm;
  if(g.mode==='bomb'){const h=s.h>=0?g.cars[s.h]:null;g.bombT=s.bt;
    if(h!==g.holder){const old=g.holder;g.holder=h;if(old)old.bombBoost=1;g.bomb.parent&&g.bomb.parent.remove(g.bomb);
      if(h){h.bombBoost=1.12;h.v.body.add(g.bomb);g.bomb.position.set(0,h.v.top+.45,0);if(old)SFX.pass();if(h===g.player){flash('Бомба в тебе!',.8,true);buzz(40)}}}}
  if(s.z&&g.zone){const Z=g.zone;if(Math.hypot(Z.x-s.z[0],Z.z-s.z[1])>1&&prev)flash('👑 Нова зона!',.8);Z.x=s.z[0];Z.z=s.z[1];Z.t=s.z[2];Z.owner=s.z[3]>=0?g.cars[s.z[3]]:null;Z.cont=!!s.z[4]}
  if(s.sl&&g.starL){const L=g.starL;while(L.length>s.sl.length){const q=L.pop();scene.remove(q.g)}while(L.length<s.sl.length){addStar(0,0,true)}
    s.sl.forEach((a,i)=>{const q=L[i];q.x=a[0];q.z=a[1];q.y=a[2];q.vx=q.vz=q.vy=0})}
  // cars: discrete state now, positions are interpolated in netClientStep
  s.c.forEach((a,i)=>{const c=g.cars[i];if(c)carState(c,a)});
  if(NET.resumeSnap93){NET.resumeSnap93=false;const c=g.player,a=s.c[NET.me];if(c&&a){c.x=a[0];c.z=a[1];c.a=a[2];c.y=a[3];c.vx=a[4];c.vz=a[5];c.w=a[6]}}
  if(s.m&&MP)mapState(s.m);
  for(const e of s.e||[]){
    if(e[0]==='f')feedRaw(e[1]);else if(e[0]==='c')confettiRaw(e[1],e[2],e[3]);else if(e[0]==='k')sparksRaw(e[1],e[2],Math.min(14,e[3]));
    else if(e[0]==='h'&&g.cars[e[1]]===g.player){SFX.hit(e[2]*1.4);shake=Math.min(.4,e[2]*.03);if(e[2]>7)buzz(25)}}}
function carState(c,a){const g=G,me=c===g.player,f=a[7],alive=!!(f&1),falling=!!(f&2),boom=!!(f&4);
  if(alive&&(!c.alive||(c.falling&&!falling))){respawn(c);c.x=a[0];c.z=a[1];c.a=a[2]}
  if(falling&&!c.falling){c.falling=true;c.boom=boom;c.vx=a[4];c.vz=a[5];
    if(boom){ejectDriver(c);const parked=wreckStart(c,a[0],a[1],a[3],a[2],a[4],a[5],g.mode!=='bomb');if(!parked||g.mode==='bomb')explosion(a[0],a[1]);if(!parked)c.v.paint.color.setHex(0x222222);SFX.boom();shake=Math.max(shake,me?.5:.15);if(me)buzz(120)}
    else if(me)SFX.fall();
    if(me&&!g.resp)setTimeout(()=>{if(G===g&&g.state!=='end'&&NET.phase==='match')flash('Ти вибув. Дивись, хто переможе!',2.2,true)},1200)}
  if(!alive&&c.alive){c.alive=false;if(!c.wreck)c.g.visible=false}
  c.air=!!(f&8);if(!!(f&16)!==!!c.giant){setGiant(c,!!(f&16));if(me&&f&16)flash('⬆ Гігант!',.8,true)}
  c.dashT=f&32?.3:0;c.magT=f&64?.5:0;
  if(me&&a[8]<c.hp-3)hurtT=.35;c.hp=a[8];
  if(me&&g.stars&&(a[9]|0)>(c.hs|0))SFX.coin();c.hs=a[9];c.kos=a[10];c.goals=a[11];
  if(me){if(a[12]>(c.shieldT||0)+1){flash('🛡 Щит на 6 с',.8,true);SFX.coin()}if(a[13]>c.boostT+1){flash('Прискорення!',.8,true);SFX.coin()}}
  c.shieldT=a[12];c.boostT=a[13];c.burnT=a[14];c.abCd=a[15];c.slip=a[16];c.onRamp=a[17]>=0&&MP?MP.ramps[a[17]]:null;c.vy=a[18];
  if(a.length>20)panelState(c,a[20],c.alive?18:0);c.toyBridge80=a[21]&&MP?.toyBridge80||null;
  if(!me)c.dashCd=a[19]}
function mapState(m){
  if(m.pk){const have=new Map(MP.picks.map(p=>[p.nid,p])),want=new Set(m.pk.map(a=>a[0]));
    for(let i=MP.picks.length-1;i>=0;i--){const p=MP.picks[i];if(!want.has(p.nid)){if(p.life>.3)for(let k=0;k<10;k++)spawn(pGeo.cube,pMat.spark,p.x,1,p.z,rnd(-4,4),rnd(3,7),rnd(-4,4),.5);scene.remove(p.g);MP.picks.splice(i,1)}}
    for(const a of m.pk){const p=have.get(a[0])||makePick(a[0],a[1],a[2],a[3]);p.life=a[4]+.6}}
  if(m.tu!=null&&MP.train)MP.train.u=m.tu;if(m.sp!=null&&MP.spin)MP.spin.a=m.sp;if(MP.bl&&Array.isArray(m.bl94)&&Number.isFinite(m.bl94[0])&&['rest','up','hold','down'].includes(m.bl94[1])&&Number.isFinite(m.bl94[2]))MP.bl.net94=[clamp(m.bl94[0],0,BL.max),m.bl94[1],clamp(m.bl94[2],0,BL.cyc),m.bl94[3]?1:0];
  if(m.pl&&(!MP.props||MP.props.length!==m.pl.length)){if(MP.props)for(const p of MP.props)MP.root.remove(p.g);propsInit(MP,m.pl)}
  if(m.ps&&MP.props)m.ps.forEach((a,i)=>{const p=MP.props[i];if(!p)return;if(!a){if(!p.dead&&p.kind==='xbarrel')explosion(p.x,p.z);p.dead=true;p.g.visible=false;return}
    p.dead=false;p.g.visible=true;[p.x,p.z,p.y]=a;p.g.position.set(a[0],a[2],a[1]);p.g.rotation.y=a[3];p.b.quaternion.set(a[4],a[5],a[6],a[7]).normalize();p.b.position.y=a[8]});
  if(m.pb&&MP.pin){const P=MP.pin,B=P.ball;[B.x,B.z,B.y]=m.pb;B.st=m.pb[3]?'play':'lane';B.t=m.pb[4];B.vx=m.pb[5];B.vz=m.pb[6];P.points=m.pinScore||0;P.frenzy=m.pf||0;
    if(m.pinLanes)P.lanes.forEach((l,i)=>{l.on=m.pinLanes[i];l.m.emissiveIntensity=l.on?1.7:.15});
    P.flips.forEach((f,i)=>{if(m.fl[i]!=null)f.ang=m.fl[i]});P.targets.forEach((t,i)=>{const d=!!m.tg[i];if(d&&!t.down)t.flash=.3;t.down=d?1:0});
    P.bumps.forEach((b,i)=>{b.flash=Math.max(b.flash,m.bf[i]||0)});P.slings.forEach((q,i)=>{q.flash=Math.max(q.flash,m.sf[i]||0)})}}
function makePick(nid,kind,x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  const b=new THREE.Mesh(box(.85,.85,.85),new THREE.MeshStandardMaterial({map:iconTex(kind),roughness:.35,emissive:{hp:0x330000,boost:0x332200,shield:0x002233,giant:0x220033}[kind]}));b.position.y=.9;b.castShadow=true;g.add(b);
  const PC={hp:0xff4060,boost:0xffd23f,shield:0x4dc8ff,giant:0xb36bff}[kind];const gl=new THREE.Sprite(glowMat(PC));gl.scale.setScalar(2.6);gl.position.y=.9;g.add(gl);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,24),new THREE.MeshBasicMaterial({color:PC,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
  const p={kind,x,z,g,b,life:100,nid};MP.picks.push(p);return p}

// client: one fixed step (120 Hz). Others are interpolated ~110 ms in the past, our own car is predicted.
const lerpA=(a,b,u)=>a+wrap(b-a)*u;
function netClientStep(dt){const g=G;if(!g)return;
  const stamp=performance.now();
  // A signaling socket may reconnect while the data channel is still open.
  // Stop predicting during a missing-snapshot gap rather than pretending the
  // connection is healthy. Do not retry inputs pressed during that gap.
  if(stamp-NET.snapAt>NET_SNAPSHOT_GAP){
    if(!NET.stalled){NET.stalled=true;const blocked=inputBlocked;resetControls();inputBlocked=blocked;
      $('netBadge').textContent='⚠ Затримка · чекаємо дані';NET.inKey='';NET.lastIn=-Infinity}
    inp.dash=inp.abil=false;inp.buffer=0;
    if(!NET.reconnecting93&&NET.conn?.open&&stamp-NET.lastIn>200){NET.lastIn=stamp;try{NET.conn.send({t:'in',r:NET.round,x:0,z:0,d:NET.dn,a:NET.an})}catch(_){}}
    return
  }
  if(!NET.last)return;const me=g.player,live=g.state==='play';
  // input
  if(inp.dash){NET.dn++}if(inp.abil){NET.an++;if(me.ab&&me.abCd<=0)me.abCd=me.spec.abCd||6}
  const kx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),kz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  const ix=clamp(inp.x+kx,-1.5,1.5),iz=clamp(inp.z+kz,-1.5,1.5),now=performance.now(),key=r2(ix)+','+r2(iz)+','+NET.dn+','+NET.an;
  if(NET.conn.open&&(key!==NET.inKey&&now-NET.lastIn>33||now-NET.lastIn>200)){NET.inKey=key;NET.lastIn=now;try{NET.conn.send({t:'in',r:NET.round,x:r2(ix),z:r2(iz),d:NET.dn,a:NET.an})}catch(_){}}
  // interpolation pair
  const rt=now-NET.off-110,B=NET.buf;let a=B[0],b=B[0],u=0;
  if(rt>=B[B.length-1].ts)a=b=B[B.length-1];
  else for(let i=B.length-1;i>0;i--){if(B[i-1].ts<=rt){a=B[i-1];b=B[i];u=clamp((rt-a.ts)/Math.max(1,b.ts-a.ts),0,1);break}}
  const ex=a===b?clamp((rt-a.ts)/1000,0,.15):0;
  g.T=a.T+(b.T-a.T)*u;
  g.cars.forEach((c,i)=>{const p=a.c[i],q=b.c[i];if(!p||!q)return;
    if(c.falling){c.tumX+=dt*3;c.tumZ+=dt*2;if(c.boom){c.fallScale=Math.max(0,c.fallScale-dt*.9);if(Math.random()<dt*20)puff(c.x,c.y+.5,c.z,.8,true)}}
    if(c===me&&live&&c.alive&&!c.falling)return;
    c.x=p[0]+(q[0]-p[0])*u+q[4]*ex;c.z=p[1]+(q[1]-p[1])*u+q[5]*ex;c.a=lerpA(p[2],q[2],u);c.y=p[3]+(q[3]-p[3])*u;c.vx=q[4];c.vz=q[5];c.w=q[6]});
  // own car: drive locally, then pull toward the host's view of it
  if(live&&me.alive&&!me.falling){me.dashCd-=dt;me.dashT-=dt;me.hitT-=dt;
    const L=NET.last.c[g.cars.indexOf(me)];
    if(!me.air)drive(me,ix,iz,inp.dash,dt);me.w=clamp(me.w,-14,14);me.x+=me.vx*dt;me.z+=me.vz*dt;me.a=wrap(me.a+me.w*dt);
    if(L){const age=clamp((now-NET.off-NET.last.ts+NET.rtt)/1000,0,.4),tx=L[0]+L[4]*age,tz=L[1]+L[5]*age,ta=L[2]+L[6]*age,err=Math.hypot(tx-me.x,tz-me.z);
      if(err>5){me.x=tx;me.z=tz;me.a=ta;me.vx=L[4];me.vz=L[5]}
      else{const k=Math.min(1,dt*(err>1.5?9:4)),kv=Math.min(1,dt*3);me.x+=(tx-me.x)*k;me.z+=(tz-me.z)*k;me.a=lerpA(me.a,ta,k*.8);me.vx+=(L[4]-me.vx)*kv;me.vz+=(L[5]-me.vz)*kv;me.w+=(L[6]-me.w)*kv}
      me.y=L[3];if(g.mode==='soccer')fieldWalls(me);else if(g.mode==='bomb')ringWall(me,g.Rw)}}
  else{me.dashCd-=dt}
  if(g.ball&&a.b&&b.b){const p=a.b,q=b.b,o=g.ball;o.x=p[0]+(q[0]-p[0])*u+q[3]*ex;o.z=p[1]+(q[1]-p[1])*u+q[4]*ex;o.y=p[2]+(q[2]-p[2])*u;o.vx=q[3];o.vz=q[4]}
  if(MP){if(MP.ball&&a.m&&b.m&&a.m.bb&&b.m.bb){const p=a.m.bb,q=b.m.bb,o=MP.ball;o.x=p[0]+(q[0]-p[0])*u;o.z=p[1]+(q[1]-p[1])*u;o.y=p[2]+(q[2]-p[2])*u;o.vx=q[3];o.vz=q[4]}
    MP.pickT=1e9;mapUpdate(dt,g.R/R0);
    if(MP.pin){const P=MP.pin,gap=pbGap(MP.k);P.gap=gap;for(const f of P.flips){f.px=f.sx*(gap+.35);f.pz=PB.bot-1.2}for(const q of P.bumps)q.flash-=dt;for(const q of P.slings)q.flash-=dt;for(const t of P.targets)t.flash-=dt}}
  if(g.starL)for(const q of g.starL){q.g.position.set(q.x,q.y+Math.sin(g.T*3+q.ph)*.12,q.z);q.m.rotation.y+=dt*3}
  inp.dash=false;inp.abil=false}

/* ---------- wrap the original game functions ---------- */
const feedRaw=feed,confettiRaw=confetti,sparksRaw=sparks;
feed=function(m){feedRaw(m);if(NET.role==='host'&&NET.phase==='match')NET.ev.push(['f',m])};
confetti=function(x,z,col){confettiRaw(x,z,col);if(NET.role==='host'&&NET.phase==='match')NET.ev.push(['c',r2(x),r2(z),col])};
sparks=function(x,z,n){sparksRaw(x,z,n);if(NET.role==='host'&&NET.phase==='match'&&n>=4)NET.ev.push(['k',r2(x),r2(z),n])};
{const raw=carCar;carCar=function(A,B){if(NET.role!=='host'||!(A.net||B.net))return raw(A,B);const ax=A.vx,az=A.vz,bx=B.vx,bz=B.vz;raw(A,B);
  for(const [C,x,z] of [[A,ax,az],[B,bx,bz]])if(C.net&&G){const d=Math.hypot(C.vx-x,C.vz-z);if(d>4&&(C.hitEv||-9)<G.T-.15){C.hitEv=G.T;NET.ev.push(['h',G.cars.indexOf(C),r2(d)])}}}}
function netDrive(c,dt){const p=c.net;
  // Release the last held joystick if packets stop. A delayed ability or dash
  // is never queued for later execution solely because the client was silent.
  if(performance.now()-p.inputAt>NET_INPUT_LEASE){p.x=p.z=0;p.dash=p.ab=false}
  drive(c,p.x,p.z,p.dash,dt);p.dash=false;if(p.ab){p.ab=false;useAbility(c)}}
{const d=thinkDerby,s=thinkSoccer,b=thinkBomb,ab=botAbility;
  thinkDerby=function(c,dt){if(c.net)return netDrive(c,dt);return d(c,dt)};
  thinkSoccer=function(c,dt){if(c.net)return netDrive(c,dt);return s(c,dt)};
  thinkBomb=function(c,dt){if(c.net)return netDrive(c,dt);return b(c,dt)};
  botAbility=function(c,dt){if(c.net)return;return ab(c,dt)}}
{const raw=step;step=function(dt){
  if(G)checkDash(dt);
  if(NET.role==='client'&&G&&G.online){if(NET.phase!=='match')return;netClientStep(dt)}
  else{raw(dt);if(NET.role==='host'&&G&&G.online&&NET.phase==='match')hostAfter()}
  if(G)for(const c of G.cars)if(c.alive&&!c.falling)suspension(c,dt);
}}
{const raw=finish;finish=function(won){
  if(G&&G.online&&!NET.final){if(NET.role==='host'&&netOver()&&!NET.over){NET.over=true;const g0=G;setTimeout(()=>{if(G===g0)hostEnd()},G.mode==='soccer'||G.resp?0:900)}
    else if(!NET.role&&G.state!=='end'){G.state='end';ui('home')}
    else if(G.player.falling&&!G.resp&&NET.role==='host')flash('Ти вибув. Дивись, хто переможе!',2.2,true);return}
  return raw(won)}}
{const raw=pause;pause=function(){if(G&&G.online){if(G.state!=='end'){resetControls();inputBlocked=true;open('mPause')}return}return raw()}}
{const r=$('pResume').onclick;$('pResume').onclick=()=>{if(G&&G.online){resetControls();close('mPause');return}r()}}
{const r=$('pExit').onclick;$('pExit').onclick=()=>{if(G&&G.online){close('mPause');netLeave();ui('home');return}r()}}
{const r=$('eAgain').onclick;$('eAgain').onclick=()=>{if(G&&G.online&&NET.role){SFX.click();toggleRematch();return}r()}}
{const r=$('eMenu').onclick;$('eMenu').onclick=()=>{if(G&&G.online&&NET.role)netLeave();r()}}
{const r=renderSettings;renderSettings=function(){r();renderAccountCards()}}
{const r=$('sNick').oninput,b=$('sNick').onblur;const sync=()=>{renderAccountCards();$('hNick').textContent=save.nick||'Гравець'};$('sNick').oninput=e=>{r(e);sync()};$('sNick').onblur=e=>{b(e);sync()}}

{const r=ui;ui=function(s){r(s);if(s!=='hud')$('netBadge').classList.add('hide');const b=$('eAgain');b.textContent='Ще раз';b.disabled=false;b.removeAttribute('aria-pressed');$('eReady').hidden=true}}
addEventListener('pagehide',()=>{if(NET.role==='client')try{NET.conn.send({t:'bye'})}catch(e){}});
// opened from an invite: t.me/<bot>?startapp=rCODE or ...?room=CODE
{const sp=String((TG&&TG.initDataUnsafe&&TG.initDataUnsafe.start_param)||QS.get('room')||'').toUpperCase().replace(/^R(?=[A-Z0-9]{4}$)/,'');
  if(/^[A-Z0-9]{4}$/.test(sp))setTimeout(()=>{openOnline();$('oCode').value=sp;oStatus('Кімната '+sp+'. Натисни Увійти.')},300)}
window.__net={get NET(){return NET},quickMatch,createRoom,joinRoom,hostStart,netLeave,cloud};
// test hooks (used for automated balance checks)
loadCarModels();loadMapModels();
window.__pc={henRig,sleighMesh,RP,rpStart,throwItem,rocketGo,crBomb,pinMulti,dropPeel,takePick,emote,playerEmote,henHit,PKS,TIC,TUNE,get MP(){return MP},scene,get cam(){return cam},say:(c,t)=>{say(c,t);return bubbles.map(b=>[b.t,b.sp.position.toArray(),b.c.name])},snapshot:()=>{NET.ev=NET.ev||[];return snapshot()},mapState:m=>mapState(m),spin:()=>showSpin.rotation.y,cam,updateCarVisual,buildCar,scene,renderer,startMatch,step,get G(){return G},save:()=>save,get MP(){return MP},mapEdge,get mapGroups(){return mapGroups},mapSpawns,ui,preview:(id,ang)=>{setShowCar(id,CAR[id].col);showSpin.rotation.y=ang;freezeSpin=true;layoutDirty=true}};

