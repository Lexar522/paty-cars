// Device-local access convenience for a static game, not server authentication.
const DEV_HASH82='5fda123ea34ba7c33446ef3ef472889536a6118b037d25f95e22b71aa729397d',DEV_LOCAL82='pc_dev_access_v1';
let devUnlocked82=false,devTaps82=0,devTapAt82=0,devPaused82=null,devSerial82=0;
try{devUnlocked82=localStorage.getItem(DEV_LOCAL82)===DEV_HASH82}catch(e){}
function devRefresh82(){
  $('sDev').hidden=!devUnlocked82;
  $('devHud82').hidden=!devSave82||screen!=='hud';
}
async function devUnlock82(key){
  if(typeof key!=='string'||key.length<20||key.length>100||!crypto.subtle)return false;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key.trim()));
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==DEV_HASH82)return false;
  devUnlocked82=true;try{localStorage.setItem(DEV_LOCAL82,DEV_HASH82)}catch(e){}
  devRefresh82();return true
}
function devOptions82(id,entries,selected){
  const el=$(id);el.replaceChildren();for(const [v,n] of entries){const o=new Option(n,v);el.add(o)}
  if(entries.some(([v])=>v===selected))el.value=selected
}
function devMaps82(){
  const mk=$('devMode82').value,map=$('devMap82').value||save.map;
  const keys=mk==='zombie'?ZKEYS:mk==='hens'?HENMAPS:mk==='weekly'&&WK.id==='lowg'?['moon']:['soccer','bomb'].includes(mk)?[]:MAPKEYS;
  devOptions82('devMap82',keys.length?keys.map(k=>[k,(MAPS[k]||ZMAPS[k]||{}).n||k]):[['','Арена режиму']],map)
}
function devStatus82(msg){$('devStatus82').textContent=msg}
function devLive82(){return !!(devSave82&&G&&!G.auto&&!G.online&&!RP.play&&(G.state==='play'||G.state==='count'||G.state==='pause'&&['play','count'].includes(G.prev)))}
function devBots82(){return devLive82()&&G.mk==='derby'&&!G.ev&&!G.evq?.kind}
function devRefreshPanel82(){
  $('devStatus82').textContent=devSave82?'Пісочниця · прогрес і монети не зберігаються':'Лише офлайн · окрема тимчасова копія профілю';
  $('devExit82').hidden=!devSave82;
  $('devLive82').hidden=!devLive82();
  $('devBotsLive82').hidden=!devBots82();
  const normal=devLive82()&&G.mode==='derby'&&!G.chk&&MP;
  $('devAnomalyWrap82').hidden=!devLive82()||(!normal&&!Object.hasOwn(ANOM,'blackout'));
  if(devLive82()){const sel=$('devAnom82');for(const opt of sel.options)opt.disabled=!normal&&opt.value!=='blackout';if(sel.selectedOptions[0]?.disabled)sel.value='blackout'}
  $('devInv82').textContent='Невразливість HP: '+(G?.devInv82?'увімк.':'вимк.');$('devHp82').textContent=devLive82()?'Гравців: '+G.cars.length+' · HP: '+Math.ceil(G.player.hp)+' / '+G.player.maxHp:'';
}
function devOpen82(){
  if(!devUnlocked82)return;
  if(NET.role||busy||cloud.busy){toast('Зачекай завершення синхронізації або вийди з онлайн-кімнати');return}
  if(G&&!devSave82&&!G.auto){toast('Відкрий меню розробника з головного меню');return}
  if(devSave82&&G&&['play','count','goal'].includes(G.state)){devPaused82=G;G.prev=G.state;G.state='pause';resetControls()}
  close('mSettings');
  devOptions82('devMode82',Object.entries(MODES).filter(([id])=>RACE_ENABLED||id!=='race').map(([id,m])=>[id,m.em+' '+m.n]),G?.mk||save.mode);
  devMaps82();if(G?.map&&Array.from($('devMap82').options).some(o=>o.value===G.map))$('devMap82').value=G.map;
  devOptions82('devCar82',CARS.map(c=>[c.id,c.n||c.name||c.id]),save.sel);
  $('devCount82').value=String(G&&!G.auto?Math.max(1,G.cars.length-1):Math.max(1,Math.min(7,save.bots)));
  devOptions82('devAnom82',Object.entries(ANOM).map(([id,a])=>[id,a[0]]),G?.ev?.kind);
  devRefreshPanel82();open('mDev82')
}
function devResume82(){close('mDev82');if(devPaused82&&G===devPaused82&&G.state==='pause'){G.state=G.prev;resetControls();last=performance.now()}devPaused82=null}
function devStart82(){
  if(!devUnlocked82||NET.role||busy||cloud.busy)return devStatus82('Заверши онлайн або синхронізацію');
  const car=$('devCar82').value,mk=$('devMode82').value,map=$('devMap82').value;
  if(!readyCar(car)){wakeCarWork();return devStatus82('Модель ще завантажується. Спробуй за кілька секунд.')}
  if(!devSave82){devSave82=save;save=JSON.parse(JSON.stringify(save));save.owned=CARS.map(c=>c.id);save.modes=Object.keys(MODES);save.coins=99999;save.tut=1}
  save.sel=car;save.mode=mk;save.map=map||save.map;save.bots=clamp(+$('devCount82').value||1,1,7);if(mk==='soccer')save.team=clamp(Math.round((save.bots+1)/2),2,3);
  tutNext=false;devPaused82=null;close('mDev82');loadMatch84(mk,false,map,devRefresh82)
}
function devEnd82(){
  if(!devSave82){close('mDev82');return}
  devPaused82=null;
  close('mDev82');closeAll();clearMatch();rpReset();
  save=devSave82;devSave82=null;musicDuck(false);tutNext=false;ui('home');devRefresh82()
}
function devAct82(fn){
  if(!devUnlocked82||!devLive82())return;
  devRefreshPanel82();fn();$('devHp82').textContent='Гравців: '+G.cars.length+' · HP: '+Math.ceil(G.player.hp)+' / '+G.player.maxHp
}
function devCleanEvent82(){
  if(G.ev){const E=G.ev;if(!E.done){E.done=true;if(E.end)E.end()}G.ev=null}
  G.evq=null
}
function devSpawn82(){
  if(!devBots82())return;if(G.cars.length>=8)return devStatus82('Не більше 8 машин');
  let s=null;for(let i=0;i<32&&!s;i++){const q=randomSpot();if(q&&driveRoom(MP,q[0],q[1],null,true)>3&&G.cars.every(c=>Math.hypot(c.x-q[0],c.z-q[1])>5))s=q}
  if(!s)return devStatus82('Немає безпечного місця для бота');
  const id=pickReadyBot(),k=100+(++devSerial82),c=newCar(id,pick(PAINTS),'Тест '+devSerial82,false,k,k);
  place(c,s[0],s[1]);G.cars.push(c);rpReset();updateCarVisual(c,0)
}
function devRemove82(){
  if(!devBots82()||G.cars.length<=2)return;
  const c=G.cars.slice(1).reverse().find(c=>c.alive&&!c.falling&&!c.wreck);if(!c)return;
  const before=gpuResources([scene]);scene.remove(c.g);G.cars.splice(G.cars.indexOf(c),1);
  for(const a of G.cars){if(a.ai?.target===c)a.ai.target=null;if(a.hitBy===c)a.hitBy=null}rpReset();gpuRelease(before);
}
$('devMode82').onchange=devMaps82;
$('sDev').onclick=devOpen82;
$('sBonus').remove();
$('devHud82').onclick=devOpen82;
$('devClose82').onclick=devResume82;
$('devExit82').onclick=devEnd82;
$('devStart82').onclick=devStart82;
$('devLock82').onclick=()=>{devEnd82();devUnlocked82=false;try{localStorage.removeItem(DEV_LOCAL82)}catch(e){}devRefresh82();toast('Меню розробника заблоковано')};
$('devAdd82').onclick=()=>devAct82(devSpawn82);
$('devRemove82').onclick=()=>devAct82(devRemove82);
$('devForce82').onclick=()=>devAct82(()=>{const kind=$('devAnom82').value;if(kind!=='blackout'&&(G.mode!=='derby'||G.chk||!MP))return;if(!Object.hasOwn(ANOM,kind)||G.cars.filter(c=>c.alive&&!c.falling).length<2)return;devCleanEvent82();G.evq={kind,at:G.T};evStart()});
$('devStop82').onclick=()=>devAct82(devCleanEvent82);
$('devInv82').onclick=()=>devAct82(()=>{G.devInv82=!G.devInv82;$('devInv82').textContent='Невразливість HP: '+(G.devInv82?'увімк.':'вимк.');devStatus82(G.devInv82?'Пошкодження HP вимкнені. Падіння з арени працюють.':'Пошкодження HP увімкнені')});
$('devHeal82').onclick=()=>devAct82(()=>{if(G.player.alive&&!G.player.falling){G.player.hp=G.player.maxHp;undent(G.player)}});
$('devShield82').onclick=()=>devAct82(()=>{G.player.shieldT=20});
$('devBoost82').onclick=()=>devAct82(()=>{G.player.boostT=15;G.player.dashCd=0;G.player.abCd=0});
$('devItemGo82').onclick=()=>devAct82(()=>{const c=G.player;if(c.alive&&!c.falling)takePick(c,{kind:$('devItem82').value,x:c.x,z:c.z})});
$('devFinish82').onclick=()=>{if(devLive82()){devResume82();finish(true)}};
document.querySelector('#mSettings .vno').parentElement.addEventListener('click',async()=>{
  if(Date.now()-devTapAt82>8000)devTaps82=0;devTapAt82=Date.now();
  if(++devTaps82<5)return;devTaps82=0;
  if(devUnlocked82)return devOpen82();
  $('devKey82').value='';$('devKeyStatus82').textContent='';open('mDevKey82');$('devKey82').focus()
});
$('devKeyCancel82').onclick=()=>{$('devKey82').value='';close('mDevKey82')};
$('devKeyGo82').onclick=async()=>{const key=$('devKey82').value;$('devKey82').value='';if(await devUnlock82(key)){close('mDevKey82');devOpen82()}else $('devKeyStatus82').textContent='Невірний ключ'};
function devHash82(){const h=location.hash;if(h.startsWith('#dev=')){const key=h.slice(5);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}devUnlock82(key).then(ok=>{if(ok)toast('Меню розробника доступне в налаштуваннях')})}}
addEventListener('hashchange',devHash82);devHash82();
{const old=finish;finish=function(...args){const result=old(...args);if(devSave82&&G?.state==='end')$('eSub').textContent+=' · Пісочниця: нагороди не зберігаються';return result}}
{const old=ui;ui=function(s){if(devSave82&&s!=='hud'){devEnd82();return}old(s);devRefresh82()}}
devRefresh82();

