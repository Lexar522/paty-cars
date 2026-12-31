// Initial offline match, tutorial, rematch and dev sandbox use real stage
// transitions. Keep the synchronous startMatch() API for online networking.
let mapLoading84=false,loadLast84=-1;
const LOAD_MEMES84=[
 'Боти здають на права. Знову не здали. 🚗',
 'Проводимо техогляд. Молотком. 🔧',
 'GPS каже «поверни». Бот каже «та норм».',
 'Механік: це не дим, це спецефекти!',
 'Наливаємо 100-й. У холодильник. ⛽',
 'Бублик просить не бити в бампер. Ніхто не обіцяв.',
 'Ракета шукає педаль гальма. Безуспішно.',
 'Знімаємо ручник з арени. 🚦',
 'Турбо обіцяв їхати обережно. Записали.',
 'Шторм відмовився читати інструкцію. 🙃',
 'Комета: «я не врізався, я паркуюсь».',
 'Перевіряємо, чи кури мають страховку. 🐔',
 'Підкручуємо гайки. Куди поділася десята?',
 'Трамвай передає привіт. Не стій на рейках.',
 'Налаштовуємо дуже серйозну фізику дуже несерйозних машин.',
 'Завантажуємо таран. І запасний бампер. 💥'
];
function loadStage84(n,label){
 const el=$('mapLoad84');el.dataset.stage=String(n);
 $('load84Stage').textContent=n+' / 3  ·  '+label;
 el.querySelectorAll('.load84-bar span').forEach((s,i)=>s.classList.toggle('on',i<n));
}
function loadPaint84(){return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}
function loadJoke84(){
 let i=Math.floor(Math.random()*LOAD_MEMES84.length);
 if(i===loadLast84)i=(i+1)%LOAD_MEMES84.length;loadLast84=i;
 $('load84Joke').textContent=LOAD_MEMES84[i]
}
function loadName84(mk,map){
 const mode=MODES[mk]?.n||'Арена',name=(MAPS[map]||ZMAPS[map])?.n;
 return mode+(name?' · '+name:'')
}
async function loadMatch84(mk,auto=false,map,after){
 if(mapLoading84||NET.role)return false;
 const el=$('mapLoad84');mapLoading84=true;el.hidden=false;el.setAttribute('aria-busy','true');resetControls();
 $('load84Name').textContent=loadName84(mk,map);loadJoke84();loadStage84(1,'Готуємо заїзд');
 try{
  // Yield a full paint before synchronous construction; no fake percentages.
  await loadPaint84();
  await carLODWarm91();
  loadStage84(2,'Будуємо арену та готуємо машини');
  await loadPaint84();
  startMatch(mk,auto,map);
  $('load84Name').textContent=loadName84(G.mk,G.map);loadStage84(3,'Прогріваємо графіку');
  await loadPaint84();
  const now=performance.now();flushResize79();
  for(const c of G.cars)if(c.alive)updateCarVisual(c,.016);
  mapVisual(now/1000,.016);decorMapAnim(now/1000,.016);camera(.016,now);decorFlush(now/1000,.016);
  renderFX();hud(.016);
  await loadPaint84();
  if(after)after();
  resetControls();last=performance.now();acc=0;
  if(document.hidden&&G&&['play','count','goal'].includes(G.state))pause();
  return true
 }catch(err){
  console.error('Map preparation failed',err);
  try{if(devSave82)devEnd82();else ui('home')}catch(fail){console.error(fail)}
  toast('Не вдалося завантажити карту. Спробуй ще раз.');
  return false
 }finally{mapLoading84=false;el.hidden=true;el.setAttribute('aria-busy','false');last=performance.now();acc=0}
}

// WebGL loss is recoverable. Keep offline world/HP/timer and progress in RAM,
 // stop simulation and drawing until the user expressly resumes.
function gpuLost93(event){
 event.preventDefault();if(recovery93.lost)return;
 const q=recovery93,alreadyBlocked=q.blocked;q.lost=q.blocked=true;q.ready=false;q.count++;
 if(!alreadyBlocked){q.wasBlocked=inputBlocked;q.online=!!NET.role}
 // Drop render targets while the old context is still marked lost. Disposing
 // old target handles AFTER r128 reinitializes WebGL deletes stale GL objects.
 gpuTrack93.drop();FX.reset();for(const sh of [sun.shadow,sunS.shadow]){if(sh.map){sh.map.dispose();sh.map=null}sh.needsUpdate=true}
 resetControls();inputBlocked=true;
 if(fpsProbe91)fpsProbeStop91(performance.now(),'Перевірку перервано: графічний контекст втрачено.');
 if(RP.play?.mr&&RP.play.mr.state!=='inactive'){RP.play.mr.onstop=null;RP.play.mr.stop();RP.play.mr=null}
 if(NET.role){ // a stopped host cannot fairly continue an online round
   netLeave();closeAll();close('mOnline');confirmFn=null;ui('home');inputBlocked=true
 }
 $('gpuRecovery93').hidden=false;$('gpuContinue93').disabled=true;$('gpuReload93').hidden=true;
 $('gpuText93').textContent=q.online?'Онлайн-матч перервано. Відновлюємо графіку…':'Графічний контекст втрачено. Гру призупинено, відновлюємо 3D…';
 clearTimeout(q.timer);q.timer=setTimeout(()=>{if(q.lost){$('gpuText93').textContent='Графіка ще не відновилась. Зачекай або перезапусти гру. Збережений прогрес залишиться.';$('gpuReload93').hidden=false}},12000)
}
function gpuRestored93(){
 const q=recovery93;if(!q.lost)return;
 clearTimeout(q.timer);q.lost=false;
 if(!gpuTrack93.supported){$('gpuText93').textContent='Графіку відновлено, але цей браузер потребує перезапуску для безпечного заїзду.';$('gpuReload93').hidden=false;return}
 try{
   // r128 replaces internal WebGL state, so reattach the baked-shadow hook.
   installShadowHook76();renderer.shadowMap.enabled=save.sh!==0;renderer.shadowMap.type=THREE.PCFShadowMap;
   for(const sh of [sun.shadow,sunS.shadow])sh.needsUpdate=true;
   renderer.setRenderTarget(null);resize();flushResize79();
   renderer.info.reset();renderFX();if(renderer.getContext().isContextLost())throw Error('WebGL still lost');
   q.ready=true;q.restored++;$('gpuText93').textContent=q.online?'Графіку відновлено. Можна повернутися в меню.':'Графіку відновлено. Продовжуй з того самого місця.';
   $('gpuContinue93').disabled=false;$('gpuReload93').hidden=true
 }catch(err){
   console.warn('Graphics recovery failed',err);q.ready=false;$('gpuText93').textContent='Не вдалося відновити 3D. Перезапусти гру, щоб продовжити.';$('gpuReload93').hidden=false
 }
}
renderer.domElement.addEventListener('webglcontextlost',gpuLost93);
renderer.domElement.addEventListener('webglcontextrestored',gpuRestored93);
$('gpuContinue93').onclick=()=>{
 const q=recovery93;if(!q.ready||q.lost)return;
 q.blocked=q.ready=false;resetControls();inputBlocked=q.online?false:q.wasBlocked;last=performance.now();acc=0;
 perf.n=perf.t=perf.good=perf.bad=perf.slow=0;resetTiming93();$('gpuRecovery93').hidden=true
};
$('gpuReload93').onclick=()=>{persist();location.reload()};

// Home .96 navigation, deliberately shares the original render/selection/purchase handlers.
function homeRewardDot96(){if(!$('homeDot96'))return;$('homeDot96').classList.toggle('hide',!['dDot','qDot','pDot','aDot'].some(k=>!$(k).classList.contains('hide')))}
function homeTab96(tab){
 if(tab==='maps'&&!hasMaps())tab='modes';
 for(const b of document.querySelectorAll('[data-home-tab96]'))b.setAttribute('aria-pressed',String(b.dataset.homeTab96===tab));
 for(const p of document.querySelectorAll('[data-home-pane96]'))p.hidden=p.dataset.homePane96!==tab;
 mapPreview116.sync();
 requestAnimationFrame(()=>{const on=document.querySelector('#'+tab+' .on');if(on&&on.offsetParent)on.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})})
}
function homeSyncTabs96(){const b=document.querySelector('[data-home-tab96="maps"]');b.disabled=!hasMaps();if(b.disabled&&b.getAttribute('aria-pressed')==='true')homeTab96('modes')}
function homeClose96(focus=true){
 mapPreview116.stop();$('home').inert=false;
 for(const [id,trigger] of [['mHomeMatch96','homeMatchOpen96'],['mHomeProgress96','homeProgressOpen96']]){
  const el=$(id),b=$(trigger);if(el&&!el.classList.contains('hide')){el.classList.add('hide');b.setAttribute('aria-expanded','false');if(focus)b.focus({preventScroll:true})}
 }
}
function homeOpen96(id,trigger){homeClose96(false);open(id);$('home').inert=true;$(trigger).setAttribute('aria-expanded','true');if(id==='mHomeMatch96'){homeSyncTabs96();homeTab96('modes')}requestAnimationFrame(()=>$(id).querySelector('.homeSheetHead96 button').focus({preventScroll:true}));SFX.click()}
$('homeMatchOpen96').onclick=()=>homeOpen96('mHomeMatch96','homeMatchOpen96');
$('homeProgressOpen96').onclick=()=>homeOpen96('mHomeProgress96','homeProgressOpen96');
for(const id of ['homeMatchClose96','homeMatchDone96','homeProgressClose96','homeProgressDone96'])$(id).onclick=()=>{SFX.click();homeClose96()};
for(const b of document.querySelectorAll('[data-home-tab96]'))b.onclick=()=>{if(!b.disabled){SFX.click();homeTab96(b.dataset.homeTab96)}};
for(const id of ['toDaily','toQuests','toPass','toAch','hPass'])$(id).addEventListener('click',()=>homeClose96(false),{capture:true});
for(const id of ['mHomeMatch96','mHomeProgress96'])$(id).addEventListener('click',e=>{if(e.target===$(id))homeClose96()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&['mHomeMatch96','mHomeProgress96'].some(k=>!$(k).classList.contains('hide'))&&$('mConfirm').classList.contains('hide')){e.preventDefault();homeClose96()}});

requestAnimationFrame(frame);
})();
