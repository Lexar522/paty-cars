// ================= END / REWARDS =================
function matchRank93(g=G,p=g.player){
  const s=p.hs||0,eps=.00501;
  const ahead=g.cars.filter(c=>(c.hs||0)>s+eps).length;
  const tied=g.cars.filter(c=>Math.abs((c.hs||0)-s)<=eps).length;
  return {place:ahead+1,won:ahead===0&&tied===1,draw:ahead===0&&tied>1,tied};
}
function progressionPlace93(g,won){
  // In objective team rounds, rank must reflect the team outcome, not the
  // player's individual number of flags/chickens/seconds as a human.
  if(g.mode==='soccer'||g.flag||g.chk||g.zom)return null;
  if(g.resp)return matchRank93(g).place;
  return won?1:g.cars.length-g.elim.indexOf(g.player);
}
function progressionDraw93(g){
  if(g.mode==='soccer')return g.score[0]===g.score[1];
  if(g.chk&&g.hsc)return g.hsc[0]===g.hsc[1];
  if(g.flag&&g.fs)return g.fs[0]===g.fs[1];
  return (g.hill||g.stars)&&matchRank93(g).draw;
}
function finish(won){
  if(!G||G.state==='end')return;rpFlush();
  const m=G.mode,p=G.player;G.state='end';
  let title,sub,rows=[],gain=0;
  if(m==='soccer'){const [a,b]=G.score,res=a>b?'win':a<b?'lose':'draw';
    title=res==='win'?'Перемога!':res==='lose'?'Поразка':'Нічия';sub=`Рахунок ${a} : ${b}`;
    const base=res==='win'?60:res==='draw'?25:5;rows=[[res==='win'?'Перемога':res==='draw'?'Нічия':'Участь',base],[`Твої голи: ${p.goals}`,p.goals*10]];gain=base+p.goals*10}
  else if(G.endR){const e=G.endR;won=e.won;title=e.title;sub=e.sub;rows=e.rows;gain=e.gain}
  else if(G.resp){const rank=matchRank93(),placeN=rank.place,order=G.cars.slice().sort((a,b)=>b.hs-a.hs);won=rank.won;
    title=won?(G.hill?'Ти Король гори!':'Зоряна перемога!'):rank.draw?'Нічия':'Час вийшов';sub=`${rank.tied>1?'Спільне місце':'Місце'} ${placeN} з ${order.length} · ${rank.draw?'однакові очки лідерів':`лідер ${order[0].player?'ти':order[0].name} (${order[0].hs|0})`}`;
    const base=rank.draw?25:[60,30,15][placeN-1]||5;rows=[[rank.draw?'Нічия':`Місце ${placeN}`,base],[G.hill?`Очки в зоні: ${p.hs|0}`:`Зірки: ${p.hs|0}`,(p.hs|0)*(G.hill?1:3)],[`Скинуто суперників: ${p.kos}`,p.kos*5]];gain=base+(p.hs|0)*(G.hill?1:3)+p.kos*5}
  else{const total=G.cars.length,placeN=won?1:total-G.elim.indexOf(p);
    title=won?'Перемога!':m==='bomb'?'Бабах!':'Ти впав';sub=`Місце ${placeN} з ${total}`;
    const win=[50,25,15][placeN-1]||10;const pl=won?'Перемога':placeN<=3?`${placeN}-е місце`:'Участь';
    if(m==='derby'){rows=[[pl,win],[`Скинуто суперників: ${p.kos}`,p.kos*10]];gain=win+p.kos*10}
    else{rows=[[pl,win],[`Пережито вибухів: ${G.survived}`,G.survived*10]];gain=win+G.survived*10}}
  if(G.bonus){rows.push(['Бонуси',G.bonus]);gain+=G.bonus}
  if(G.wk&&won&&!G.auto&&save.wkDone!==WK.key){rows.push(['🏆 Виклик тижня',300]);gain+=300;save.wkDone=WK.key}
  if(G.auto){G.result={title,sub,gain};return}
  if(m==='soccer')won=G.score[0]>G.score[1];
  questProgress(won);
  if(G.tut){save.tut=1;rows.push(['🎓 Навчання пройдено',150]);gain+=150;G.tut.hide=true;tutShow()}
  else{const total=G.cars.length,place=progressionPlace93(G,won);
    const pr=progressAfter(won,place,total,p.kos,progressionDraw93(G));rows.push(...pr.map(([a,b])=>[a,b]))}
  setTimeout(()=>won?SFX.win():SFX.lose(),250);
  save.coins+=gain;achAfter(won,gain);persist();showCoins();
  rows.push(['Разом монет',save.coins]);
  const firstLesson=!!G.tut?.first&&!G.online;
  $('eAgain').textContent=firstLesson?'Перший матч':'Ще раз';
  $('eTitle').textContent=title;$('eSub').textContent=sub+(firstLesson?' · Далі: '+selectedMatchLabel()+'. Нагороди вже зараховано.':'');$('eGain').textContent=gain;
  $('eRows').innerHTML=rows.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('');
  $('eReplay').classList.toggle('hide',!RP.best);open('mEnd');if(gain>0)SFX.coin();
}

// ================= UI =================
function showCoins(){document.querySelectorAll('.coins').forEach(e=>e.textContent=save.coins)}
let toastT=0;function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;toastT=2}
let screen='home';
function ui(s){if(s!=='home')homeClose96(false);if(s!=='home')homeCinema96.leave();if(s!==screen){if(screen==='home'||s==='home'){homeYaw=0;stopOrbit()}if(screen==='garage'||s==='garage')resetOrbit()}if(s!=='garage'){closeKit();leaveRide();resetInspection()}screen=s;if(s==='hud')$('carPreviewStatus').classList.add('hide');if(s!=='garage'){cosPrev={};tunePrev={};showCos=null}for(const id of ['home','garage','hud'])$(id).classList.toggle('hide',id!==s);
  if(s!=='hud'){clearMatch();setArena(null)}
  if(s==='home')renderHome();if(s==='garage')renderGarage();if(s!=='hud'){playMusic('menu');wakeCarWork()}layoutDirty=true}
const open=id=>$(id).classList.remove('hide'),close=id=>$(id).classList.add('hide');
function closeAll(){homeClose96(false);for(const id of ['mSettings','mConfirm','mPause','mEnd','mQuests','mDaily','mPass','mRank'])close(id)}
let confirmFn=null;function confirmBox(t,txt,yes,fn){$('cTitle').textContent=t;$('cText').textContent=txt;$('cYes').textContent=yes;confirmFn=fn;open('mConfirm')}
$('cYes').onclick=()=>{close('mConfirm');const f=confirmFn;confirmFn=null;f&&f()};$('cNo').onclick=()=>close('mConfirm');

const coinHTML='<span class="coin"></span>';
function renderHome(){if(!RACE_ENABLED&&save.mode==='race')save.mode='derby';requestAnimationFrame(()=>{const m=document.querySelector('#modes .mode.on');if(m){const row=m.parentNode;row.scrollLeft=Math.max(0,m.offsetLeft-row.offsetLeft-12);row.scrollTop=Math.max(0,m.offsetTop-row.offsetTop-8)}const c=document.querySelector('#maps .on');if(c)c.parentNode.scrollLeft=Math.max(0,c.offsetLeft-c.parentNode.offsetLeft-12)});showCoins();renderQDot();renderDots();ensurePass();{const c=save.cups||0,L=leagueOf(c);$('hLg').textContent=L[2];ensureCos();$('hLg').className='plg '+(save.cos.frame||'');$('hNick').textContent=save.nick||'Гравець';$('hCups').textContent='🏆 '+c+' · '+L[0];
    const t=passTier();$('hPassT').textContent=`🎫 Сезон · рівень ${t}`;$('hPassB').style.width=(t>=PASS.length?100:(save.pass.xp%XPT)/XPT*100)+'%'}
  if(!dailyShown&&save.tut&&dailyNext())dailyShown=true; // Daily reward is accessible under Progress; don't cover the home scene.
  const c=CAR[save.sel];$('hCar').textContent=c.n;$('hCls').textContent=CLASSES[c.cls].n+' клас';
  setShowCar(save.sel,paintOf(save.sel));
  $('modes').innerHTML=Object.entries(MODES).filter(([k])=>RACE_ENABLED||k!=='race').map(([k,m])=>{const own=save.modes.includes(k)||!m.price;
    return `<button class="mode ${save.mode===k?'on':''} ${own?'':'lock'}" data-m="${k}">${k==='weekly'?`<span class="wkb">${save.wkDone===WK.key?'✓ виконано':'+300'}</span>`:''}<span class="em">${m.em}</span><b>${m.n}</b>${own?`<small>${m.d}</small>`:`<span class="price">🔒 ${m.price}${coinHTML}</span>`}</button>`}).join('');renderMaps()}
const hasMaps=()=>['derby','hens','hill','stars','lava','weekly','race','flag','zombie'].includes(save.mode);
// ================= Map previews .116 =================
// Only the selected, actually visible map plays. Opening the mode tab/home/garage
// or hiding the document releases the decoder and cancels outstanding media loads.
// Posters are assigned only while browsing the Maps pane.
const mapPreview116=(()=>{
 const keys=new Set(['random','grave','crater','beach','city','ztown','bridge','pinball','toys','parking','office','lab','kitchen','garage','market','build','moon','farm','mill','vine','zyard']);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const root=()=>document.querySelector('#mHomeMatch96 .homeSheetScroll96');
 const pane=()=>document.querySelector('[data-home-pane96="maps"]');
 const allowed=()=>screen==='home'&&!document.hidden&&!$('mHomeMatch96').classList.contains('hide')&&!pane().hidden&&hasMaps();
 const path=(key,ext)=>'previews/v116/'+key+'.'+ext;
 let observer=null,video=null,playingCard=null,blocked=null;
 const noMotion=()=>reduced.matches||navigator.connection?.saveData===true||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
 function release(){
   const v=video;video=null;playingCard=null;
   if(v){v.pause();v.removeAttribute('src');v.load();v.remove()}
 }
 function stop(){if(observer){observer.disconnect();observer=null}release();blocked=null}
 function poster(card){
   const img=card.querySelector('img');if(!img||img.hasAttribute('src'))return;
   img.onerror=()=>{img.remove();};img.src=path(card.dataset.k,'jpg');
 }
 function visible(card){
   const a=card.getBoundingClientRect(),b=root().getBoundingClientRect();
   return a.height>0&&a.width>0&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>=Math.min(a.height*.35,36)&&a.right>b.left&&a.left<b.right;
 }
 function activate(card){
   if(!allowed()||!card||!keys.has(card.dataset.k)||!visible(card)||!card.classList.contains('on')||noMotion()){release();return}
   if(playingCard===card||blocked===card)return;
   release();poster(card);const v=document.createElement('video');video=v;playingCard=card;
   v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='none';
   v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;
   // Keep the poster visible until actual frames decode; Safari low-power mode
   // may reject autoplay, and missing media must never prevent map selection.
   const fail=()=>{if(video===v){blocked=card;release()}};
   v.addEventListener('playing',()=>{if(video===v)v.classList.add('mapReady116')});
   v.addEventListener('error',fail,{once:true});
   card.querySelector('.mapMedia116').prepend(v);
   v.src=path(card.dataset.k,'mp4');
   const p=v.play();if(p&&typeof p.catch==='function')p.catch(fail);
 }
 function refresh(){
   if(!allowed()){stop();return}
   const card=$('maps').querySelector('.on');
   if(card&&visible(card)){poster(card);activate(card)}else release();
 }
 function sync(){
   stop();if(!allowed())return;
   const cards=[...$('maps').querySelectorAll('button[data-k]')];
   if('IntersectionObserver' in window){
     observer=new IntersectionObserver(entries=>{
       if(!allowed())return;
       for(const entry of entries)if(entry.isIntersecting)poster(entry.target);
       refresh();
     },{root:root(),threshold:[0,.35,.8]});
     for(const card of cards)observer.observe(card);
   }else{for(const card of cards)poster(card)}
   refresh();
 }
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',sync);
 root().addEventListener('scroll',refresh,{passive:true});
 window.addEventListener('resize',refresh,{passive:true});
 if(reduced.addEventListener)reduced.addEventListener('change',sync);
 else if(reduced.addListener)reduced.addListener(sync);
 navigator.connection?.addEventListener?.('change',sync);
 return {has:key=>keys.has(key),sync,stop};
})();

const chosenMap=()=>save.mode==='hens'?(HENMAPS.includes(save.hmap)?save.hmap:'random'):save.mode==='zombie'?save.zmap||'random':save.mode==='race'?save.track||'random':save.map;
function playLabel(){const pick96=$('homeMode96'),m96=MODES[save.mode]||MODES.derby,mp96=hasMaps(),maps96=save.mode==='zombie'?ZMAPS:MAPS,id96=chosenMap();pick96.textContent=m96.em+' '+m96.n+(mp96?' · '+(maps96[id96]?.n||'Випадкова'):'');homeSyncTabs96();const first=!save.tut;const btn=$('play');btn.classList.toggle('intro',first);$('skipIntro').classList.toggle('hide',!first);
  if(first){btn.innerHTML='НАВЧАННЯ<small>Дербі · Кратер · 2 суперники</small>';return}
  const m=MODES[save.mode]||MODES.derby,mp=hasMaps(),maps=save.mode==='zombie'?ZMAPS:MAPS,id=chosenMap();$('play').innerHTML=`ГРАТИ<small>${m.em} ${m.n}${mp?' · '+(!maps[id]?'випадкова карта':maps[id].n):''}</small>`}
function renderMaps(){playLabel();const el=$('maps'),rules=$('henRules');rules.hidden=save.mode!=='hens';
  for(const b of rules.querySelectorAll('button')){const on=(save.hrule==='blitz'?'blitz':'classic')===b.dataset.hr;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}el.classList.toggle('hide',!hasMaps());
  mapPreview116.stop();el.innerHTML=[['random','🎲','Випадкова'],...(save.mode==='zombie'?ZKEYS:save.mode==='race'?raceTracks:save.mode==='hens'?HENMAPS:MAPKEYS).map(k=>[k,(MAPS[k]||ZMAPS[k]).em,{bridge:'Міст',toys:'Дитяча',city:'Дах міста'}[k]||(MAPS[k]||ZMAPS[k]).n])].map(([k,e,n])=>{const c=MAPC[k]||MAPC.random;return `<button data-k="${k}" class="mapc previewCard116 ${chosenMap()===k?'on':''}" aria-pressed="${chosenMap()===k}" style="--a:${c[0]};--b:${c[1]}"><span class="mapMedia116" aria-hidden="true">${mapPreview116.has(k)?'<img alt="" decoding="async" draggable="false">':''}<b class="mapEm116">${e}</b><i class="mapPlay116">▶</i></span><span class="mapTitle116"><span>${n}</span><i aria-hidden="true">✓</i></span></button>`}).join('');
  const on=el.querySelector('.on');if(on&&el.scrollWidth>el.clientWidth){const x=on.offsetLeft-el.clientWidth/2+on.offsetWidth/2;el.scrollTo({left:Math.max(0,x),behavior:el._init?'smooth':'auto'});el._init=1}mapPreview116.sync()}
const MAPC={sprint:['#ec5835','#3a4255'],afterdark:['#8436ae','#142841'],grave:['#407679','#271535'],random:['#5a3f9a','#2a1c48'],crater:['#ff6a1a','#4a1210'],beach:['#38c8e0','#e6c385'],city:['#6a4ab8','#1c1236'],ztown:['#4fc8c4','#27354b'],bridge:['#f08a5a','#5a2a4a'],pinball:['#ff5135','#102e48'],toys:['#ffb35a','#d8507a'],
  parking:['#5a6070','#1c1e24'],office:['#3a5a8a','#0d1424'],lab:['#3aff8a','#08140c'],kitchen:['#f0c890','#b86a4a'],garage:['#5a8ac8','#2a3440'],market:['#f04a4a','#d8d4cc'],build:['#ffc21a','#6a6a72'],farm:['#e8c048','#5a7834'],mill:['#6ab0d8','#5a7834'],vine:['#8a4ab0','#5a7834'],moon:['#9aa4c0','#05060c']};
$('maps').onclick=e=>{const b=e.target.closest('button');if(!b)return;SFX.click();const keyboard=e.detail===0,key=b.dataset.k;save[save.mode==='zombie'?'zmap':save.mode==='race'?'track':save.mode==='hens'?'hmap':'map']=key;persist();renderMaps();if(keyboard)$('maps').querySelector('.on')?.focus({preventScroll:true})};
$('henRules').onclick=e=>{const b=e.target.closest('button[data-hr]');if(!b||save.mode!=='hens')return;save.hrule=b.dataset.hr;SFX.click();persist();renderMaps()};
$('modes').onclick=e=>{const b=e.target.closest('.mode');if(!b)return;const k=b.dataset.m,m=MODES[k];if(!RACE_ENABLED&&k==='race')return;SFX.click();
  if(save.modes.includes(k)||!m.price){save.mode=k;persist();renderHome();return}
  if(save.coins<m.price){toast(`Потрібно ${m.price} монет. Вигравай у дербі!`);return}
  confirmBox(`Режим «${m.n}»`,`${m.d}. Купити за ${m.price} монет?`,'Купити',()=>{save.coins-=m.price;save.modes.push(k);save.mode=k;persist();SFX.coin();renderHome()})};
// The tutorial never replaces the player's chosen mode or arena. The result
// screen offers the same regular game the main menu would start.
function selectedMatchMode(){const k=save.mode;return MODES[k]&&(RACE_ENABLED||k!=='race')&&(save.modes.includes(k)||!MODES[k].price)?k:'derby'}
function selectedMatchLabel(){
  const k=selectedMatchMode(),m=MODES[k],maps=k==='zombie'?ZMAPS:MAPS;
  let id=k==='hens'?save.hmap:k==='zombie'?save.zmap:k==='race'?save.track:save.map;
  if(k==='weekly'&&WK.id==='lowg')id='moon';
  else if(k==='hens'&&!HENMAPS.includes(id)||k!=='race'&&raceTracks.includes(id)&&k!=='zombie'||k==='race'&&!raceTracks.includes(id))id='random';
  const mapped=['derby','hens','hill','stars','lava','weekly','race','flag','zombie'].includes(k);
  return m.n+(mapped?' · '+(maps[id]?.n||'випадкова карта'):'')
}
function localCarReady(){
  if(readyCar(save.sel))return true;
  if(carModelUnavailable.has(save.sel))retryBody(save.sel);
  toast('Завантажується 3D-модель авто. Спробуй ще раз за мить.');
  return false
}
function playSelectedMatch(){if(mapLoading84||!G&&!localCarReady())return;save.mode=selectedMatchMode();loadMatch84(save.mode)}
$('play').onclick=()=>{SFX.click();if(!localCarReady())return;if(!save.tut){tutNext=true;loadMatch84('derby',false,'crater');return}playSelectedMatch()};
$('skipIntro').onclick=()=>{if(save.tut||!localCarReady())return;SFX.click();save.tut=1;tutNext=false;persist();playSelectedMatch()};
$('toGarage').onclick=()=>{SFX.click();gSel=save.sel;gTab=CAR[save.sel].cls;ui('garage')};
// ---------- daily quests ----------
const QUESTS=[{k:'win',n:'Виграй {g} матчі',g:2,r:80},{k:'kos',n:'Скинь {g} суперників',g:8,r:70},{k:'top3',n:'Потрап у трійку {g} рази',g:3,r:60},
  {k:'play_hill',n:'Зіграй {g} матчі в «Король гори»',g:2,r:60,m:'hill'},{k:'hillpts',n:'Набери {g} очок у зоні',g:40,r:70,m:'hill'},
  {k:'play_bomb',n:'Зіграй {g} матчі в «Бомбу»',g:2,r:60,m:'bomb'},{k:'goals',n:'Забий {g} голи у футболі',g:3,r:70,m:'soccer'},
  {k:'derby_win',n:'Виграй дербі',g:1,r:60},{k:'play_stars',n:'Зіграй {g} матчі в «Збери зірки»',g:2,r:60,m:'stars'},{k:'play_toys',n:'Зіграй у «Дитячій кімнаті»',g:1,r:40},{k:'play_pinball',n:'Зіграй на «Пінболі»',g:1,r:40}];
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function ensureQuests(){const day=today();if(save.q&&save.q.day===day)return;let seed=[...day].reduce((a,ch)=>a*31+ch.charCodeAt(0),7)>>>0;const rnd2=()=>((seed=(seed*1103515245+12345)>>>0)%1e4)/1e4;
  const pool=QUESTS.filter(q=>!q.m||save.modes.includes(q.m)),list=[];while(list.length<3&&pool.length){const i=Math.floor(rnd2()*pool.length);list.push({k:pool[i].k,p:0,c:0});pool.splice(i,1)}
  save.q={day,list};persist()}
const qDef=k=>QUESTS.find(q=>q.k===k);
function questProgress(won){ensureQuests();const p=G.player,mk=G.mk,place=progressionPlace93(G,won);
  const add={win:won?1:0,kos:p.kos||0,top3:place&&place<=3&&(!G.resp||place+matchRank93(G).tied-1<=3)?1:0,play_hill:mk==='hill'?1:0,hillpts:G.hill?p.hs|0:0,play_bomb:mk==='bomb'?1:0,play_stars:mk==='stars'?1:0,goals:mk==='soccer'?p.goals:0,
    derby_win:mk==='derby'&&won?1:0,play_toys:G.map==='toys'?1:0,play_pinball:G.map==='pinball'?1:0};
  if(mk==='soccer')add.win=G.score[0]>G.score[1]?1:0;
  let done=0;for(const q of save.q.list){const d=qDef(q.k);if(!d||q.p>=d.g)continue;q.p=Math.min(d.g,q.p+(add[q.k]||0));if(q.p>=d.g)done++}
  persist();if(done)setTimeout(()=>toast('📋 Завдання виконано! Забери нагороду в меню'),600);renderQDot()}
function renderQDot(){ensureQuests();$('qDot').classList.toggle('hide',!save.q.list.some(q=>{const d=qDef(q.k);return d&&q.p>=d.g&&!q.c}));homeRewardDot96()}
function renderQuests(){ensureQuests();$('qSub').textContent='Оновлюються щодня. Виконуй і забирай монети!';
  $('qList').innerHTML=save.q.list.map((q,i)=>{const d=qDef(q.k);if(!d)return'';const f=Math.min(1,q.p/d.g);
    return `<div class="quest ${q.c?'done':''}"><b>${d.n.replace('{g}',d.g)}</b><div class="qb"><i style="width:${f*100}%"></i></div><div class="qr"><span>${q.p} / ${d.g} · ${d.r}${coinHTML}</span>${q.c?'<span>✔ Отримано</span>':f>=1?`<button data-i="${i}">Забрати</button>`:''}</div></div>`}).join('')}
$('qList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const q=save.q.list[+b.dataset.i],d=qDef(q.k);if(!d||q.c||q.p<d.g)return;q.c=1;save.coins+=d.r;persist();showCoins();SFX.coin();toast(`+${d.r} монет`);renderQuests();renderQDot()};
$('toQuests').onclick=()=>{SFX.click();renderQuests();open('mQuests')};$('qClose').onclick=()=>{SFX.click();close('mQuests')};
// ================= PROGRESSION: upgrades, cosmetics, season pass, league, daily reward =================
// ---- achievements ----
const ACH=[
  {id:'w1',n:'Перша перемога',d:'Виграй будь-який матч',st:'w',g:1,r:100},
  {id:'m25',n:'Завсідник',d:'Зіграй 25 матчів',st:'m',g:25,r:150},
  {id:'w10',n:'Переможець',d:'Виграй 10 матчів',st:'w',g:10,r:250},
  {id:'win50',n:'Чемпіон арени',d:'Виграй 50 матчів',st:'w',g:50,cos:'wh_gold'},
  {id:'ko50',n:'Таранщик',d:'Скинь 50 суперників',st:'ko',g:50,cos:'bm_stars'},
  {id:'ko200',n:'Гроза арени',d:'Скинь 200 суперників',st:'ko',g:200,r:500},
  {id:'gl20',n:'Бомбардир',d:'Забий 20 голів у футболі',st:'gl',g:20,cos:'fr_neon'},
  {id:'fl10',n:'Знаменосець',d:'Принеси 10 прапорів',st:'fl',g:10,r:300},
  {id:'rw5',n:'Гонщик',d:'Виграй 5 гонок',st:'rw',g:5,cos:'wh_neon'},
  {id:'zi15',n:'Нульовий пацієнт',d:'Зарази 15 машинок у режимі Зомбі',st:'zi',g:15,cos:'bm_slime'},
  {id:'zs3',n:'Вцілілий',d:'3 рази доживи людиною до кінця в режимі Зомбі',st:'zs',g:3,r:250},
  {id:'allm',n:'Майстер усіх режимів',d:'Виграй у кожному з 8 режимів',st:'allm',g:8,cos:'fr_rainbow'},
  {id:'cars4',n:'Колекціонер',d:'Збери 4 машинки',st:'cars',g:4,r:300},
  {id:'upmax',n:'Механік',d:'Прокачай будь-яку деталь до 5 рівня',st:'upm',g:1,r:200},
  {id:'cn5000',n:'Магнат',d:'Зароби 5000 монет у матчах',st:'cn',g:5000,cos:'fr_gold'}];
const achOf=id=>ACH.find(a=>a.id===id);
function ensureAch(){if(!save.ach)save.ach={st:{},got:[],mw:[]}}
function achVal(a){const st=save.ach.st;if(a.st==='allm')return save.ach.mw.length;if(a.st==='cars')return new Set([...save.owned,...(save.retiredOwned||[])]).size;
  if(a.st==='upm')return Object.values(save.up||{}).some(l=>l.some(x=>x>=5))?1:0;return st[a.st]|0}
const achReady=()=>{ensureAch();return ACH.some(a=>!save.ach.got.includes(a.id)&&achVal(a)>=a.g)};
function achAfter(won,gain){ensureAch();const p=G.player,mk=G.mk,st=save.ach.st,add=(k,v)=>{st[k]=(st[k]|0)+(v|0)};const before=ACH.filter(a=>achVal(a)>=a.g).length;
  add('m',1);if(won)add('w',1);add('ko',p.kos);add('cn',gain);if(mk==='soccer')add('gl',p.goals);if(G.flag)add('fl',p.caps);if(G.race&&won)add('rw',1);
  if(G.zom){add('zi',p.inf);if(!p.zombie)add('zs',1)}if(won&&!save.ach.mw.includes(mk))save.ach.mw.push(mk);
  if(ACH.filter(a=>achVal(a)>=a.g).length>before)setTimeout(()=>toast('🏅 Нове досягнення! Забери нагороду в меню'),1400);renderDots()}
function renderAch(){ensureAch();const visible=ACH.filter(a=>RACE_ENABLED||a.st!=='rw'||achVal(a)>=a.g||save.ach.got.includes(a.id)),n=save.ach.got.length;$('aSub').textContent=`Отримано ${n} з ${visible.length}. Деякі скіни можна здобути лише тут.`;
  $('aList').innerHTML=visible.map(a=>{const v=Math.min(a.g,achVal(a)),got=save.ach.got.includes(a.id),f=v/a.g;const rw=a.cos?cosOf(a.cos).em+' '+cosOf(a.cos).n:`${a.r}${coinHTML}`;
    return `<div class="quest ${got?'done':''}"><b>${got?'🏅':f>=1?'🎉':'🔒'} ${a.n}</b><small class="ad">${a.d}</small><div class="qb"><i style="width:${f*100}%"></i></div><div class="qr"><span>${a.g>1?v+' / '+a.g+' · ':''}${rw}</span>${got?'<span>✔ Отримано</span>':f>=1?`<button data-a="${a.id}">Забрати</button>`:''}</div></div>`}).join('')}
$('aList').onclick=e=>{const b=e.target.closest('button');if(!b)return;ensureAch();const a=achOf(b.dataset.a);if(!a||save.ach.got.includes(a.id)||achVal(a)<a.g)return;save.ach.got.push(a.id);
  let msg;if(a.cos)msg=giveCos(a.cos);else{save.coins+=a.r;msg=`+${a.r} монет`}persist();showCoins();SFX.reward();toast(msg);renderAch();renderDots()};
$('toAch').onclick=()=>{SFX.click();renderAch();open('mAch')};$('aClose').onclick=()=>{SFX.click();close('mAch')};
const UPN=[['Двигун','⚙️','швидкість'],['Шини','🛞','керованість'],['Броня','🛡️','міцність і маса'],['Таран','💥','сила ривка']];
const UPC=[100,200,350,550,800],UPK={light:1,medium:1.2,heavy:1.4};
const upCost=(id,l)=>UPC[l]==null?null:Math.round(UPC[l]*(UPK[CAR[id].cls]||1)/10)*10;
const upOf=id=>(save.up&&save.up[id])||[0,0,0,0];
function upSpec(s,lv){if(!lv)return s;s=Object.assign({},s);const k=i=>1+.03*(lv[i]||0);
  s.acc*=k(0);s.turn*=k(1);s.grip*=k(1);s.hp=Math.round(s.hp*k(2));s.m*=k(2);s.dash*=k(3);return s}
let botLv=null; // per match: bots get about as many upgrade levels as the player's car
function randLv(total){const lv=[0,0,0,0];let n=clamp(Math.round(total),0,20),guard=99;while(n>0&&guard--){const i=Math.random()*4|0;if(lv[i]<5){lv[i]++;n--}}return lv}

const COS=[
  {id:'tr_spark',k:'trail',n:'Іскри',em:'✨',price:300},{id:'tr_fire',k:'trail',n:'Вогняний слід',em:'🔥',price:600},
  {id:'tr_rain',k:'trail',n:'Веселка',em:'🌈',pass:5},{id:'tr_heart',k:'trail',n:'Сердечка',em:'💖',pass:20},
  {id:'top_ant',k:'top',n:'Антена',em:'📡',price:250},{id:'top_cone',k:'top',n:'Конус',em:'🚧',price:200},{id:'top_duck',k:'top',n:'Качечка',em:'🦆',price:400},
  {id:'top_horns',k:'top',n:'Роги',em:'😈',price:500},{id:'top_crown',k:'top',n:'Корона',em:'👑',pass:10},
  {id:'gl_cyan',k:'glow',n:'Бірюзова підсвітка',em:'💠',price:350},{id:'gl_pink',k:'glow',n:'Рожева підсвітка',em:'🌸',price:350},
  {id:'gl_lime',k:'glow',n:'Лаймова підсвітка',em:'🍀',pass:15},{id:'gl_gold',k:'glow',n:'Золота підсвітка',em:'⭐',daily:1},
  {id:'wh_black',k:'wheel',n:'Чорні диски',em:'⚫',price:300},{id:'wh_red',k:'wheel',n:'Червоні диски',em:'🔴',price:350},{id:'wh_gold',k:'wheel',n:'Золоті диски',em:'🟡',ach:'win50'},{id:'wh_neon',k:'wheel',n:'Неонові диски',em:'🔵',ach:'rw5'},
  {id:'bm_confetti',k:'boom',n:'Конфеті',em:'🎉',price:400},{id:'bm_hearts',k:'boom',n:'Сердечка',em:'💘',price:450},{id:'bm_stars',k:'boom',n:'Зорепад',em:'🌟',ach:'ko50'},{id:'bm_slime',k:'boom',n:'Зомбі-слиз',em:'🟢',ach:'zi15'},
  {id:'ex_rainbow',k:'exh',n:'Веселкова хмарка',em:'🌈',price:350},{id:'ex_confetti',k:'exh',n:'Конфеті',em:'🎊',price:400},{id:'ex_hearts',k:'exh',n:'Сердечка',em:'💕',price:400},
  {id:'hd_big',k:'head',n:'Великоголовий',em:'🤪',price:300},{id:'hd_huge',k:'head',n:'Голова-гігант',em:'🎃',price:550},
  {id:'fr_fire',k:'frame',n:'Вогняна рамка',em:'🔥',price:350},{id:'fr_ice',k:'frame',n:'Крижана рамка',em:'❄️',price:350},{id:'fr_neon',k:'frame',n:'Неонова рамка',em:'💠',ach:'gl20'},{id:'fr_gold',k:'frame',n:'Золота рамка',em:'🏅',ach:'cn5000'},{id:'fr_rainbow',k:'frame',n:'Веселкова рамка',em:'🌈',ach:'allm'}];
const COSK={trail:'Слід',top:'Прикраса',glow:'Підсвітка',wheel:'Диски',boom:'Ефект скидання',exh:'Вихлоп при ривку',head:'Фігурка на даху',frame:'Рамка профілю'};
const cosOf=id=>COS.find(c=>c.id===id);
const GLOWC={gl_cyan:0x3ee0e0,gl_pink:0xff5ac8,gl_lime:0x9dff3a,gl_gold:0xffc020};
function ensureCos(){if(!save.cos)save.cos={own:[],trail:null,top:null,glow:null}}
function topper(id){const g=new THREE.Group();
  const add=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o};
  const rubber=cg('topMount55',()=>std(0x252731,{roughness:.83}));
  const tint=cg('topBolt55',()=>std(0x85909b,{metalness:.75,roughness:.35}));
  if(id==='top_cone'){const c=new THREE.Mesh(new THREE.ConeGeometry(.22,.6,14),std(0xff6a1a));c.position.y=.3;g.add(c);const b=new THREE.Mesh(cyl(.15,.17,.1,14),MAT.white);b.position.y=.25;g.add(b);const s=new THREE.Mesh(box(.5,.05,.5),std(0xff6a1a));s.position.y=.025;g.add(s)}
  else if(id==='top_duck'){const y=std(0xffd23f,{roughness:.35,flatShading:false});const b=new THREE.Mesh(new THREE.SphereGeometry(.26,14,10),y);b.scale.set(1,.75,1.25);b.position.y=.2;g.add(b);
    const h=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),y);h.position.set(0,.47,.17);g.add(h);const bk=new THREE.Mesh(new THREE.ConeGeometry(.07,.18,8),std(0xff7a1a));bk.rotation.x=Math.PI/2;bk.position.set(0,.45,.37);g.add(bk);
    for(const sx of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.03,6,5),MAT.black);e.position.set(.08*sx,.52,.3);g.add(e)}}
  else if(id==='top_crown'){const gold=std(0xffc020,{metalness:.8,roughness:.25});const r=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.18,18,1,true),std(0xffc020,{metalness:.8,roughness:.25,side:THREE.DoubleSide}));r.position.y=.09;g.add(r);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2,s=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,6),gold);s.position.set(Math.sin(a)*.27,.27,Math.cos(a)*.27);g.add(s);
      const j=new THREE.Mesh(new THREE.SphereGeometry(.035,6,5),std(i%2?0xff3b5c:0x4d7cff));j.position.set(Math.sin(a)*.3,.1,Math.cos(a)*.3);g.add(j)}}
  else if(id==='top_horns'){const m=cg('hornCandy55',()=>std(0xbd1732,{roughness:.33,metalness:.22}));for(const sx of [-1,1]){
    add(cyl(.14,.17,.045,12),rubber,.29*sx,.015,.1);
    add(cyl(.103,.13,.033,12),tint,.29*sx,.048,.1);
    const geo=cg('hornArc55:'+sx,()=>{const p=[],ix=[],N=12,M=12;for(let i=0;i<=N;i++){const t=i/N,r=.114*Math.pow(1-t,1.05)+.001;
      for(let j=0;j<M;j++){const v=j/M*Math.PI*2;p.push(sx*(.29+.21*t*t)+Math.cos(v)*r,.062+.43*t,.1-.12*t*t+Math.sin(v)*r)}}
      for(let i=0;i<N;i++)for(let j=0;j<M;j++){const v=i*M+j,w=i*M+(j+1)%M;ix.push(v,v+M,w,w,v+M,w+M)}const geo=new THREE.BufferGeometry();geo.setIndex(ix);geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.computeVertexNormals();return geo});
    add(geo,m,0,0,0)}}
  else if(id==='top_ant'){
    add(cyl(.11,.14,.05,12),rubber,0,.022,0);
    add(cyl(.047,.065,.09,10),tint,0,.085,0);
    add(cg('antArc55',()=>new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,.1,0),new THREE.Vector3(0,.44,0),new THREE.Vector3(0,.87,-.16)),12,.016,8,false)),MAT.black,0,0,0);
    add(cg('antTip55',()=>new THREE.SphereGeometry(.072,12,8)),cg('antTipMat55',()=>std(0xff3559,{roughness:.3,emissive:0x9c112f,emissiveIntensity:.3})),0,.87,-.16)
  }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
const WHM={};const whMat=id=>WHM[id]||(WHM[id]=id==='wh_black'?std(0x15161a,{metalness:.7,roughness:.35}):id==='wh_red'?std(0xd8202e,{metalness:.6,roughness:.3}):id==='wh_gold'?std(0xffc020,{metalness:.9,roughness:.22}):new THREE.MeshStandardMaterial({color:0x40e8ff,emissive:0x20c8ff,emissiveIntensity:1.2,roughness:.3}));
// A soft rectangular pool at the chassis perimeter, with brighter side strips.
function underlight(v,id){
  const map=cg('underglow22',()=>{
    const w=96,h=192,data=new Uint8Array(w*h*4);
    for(let i=0;i<w*h;i++){
      const x=Math.abs((i%w+.5)/w-.5)*3.5,z=Math.abs(((i/w|0)+.5)/h-.5)*3;
      const a=x-.68,b=(z-.68)*1.95;
      const d=Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))-.19;
      const k=.74*Math.exp(-d*d*5)+.22*Math.exp(-d*d*85);
      data.set([255,255,255,Math.round(255*k)],i*4)
    }
    const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);
    tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;return tex
  });
  const mat=cg('glow22:'+id,()=>new THREE.MeshBasicMaterial({map,color:GLOWC[id],transparent:true,
    opacity:.87,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  const halo=new THREE.Mesh(cg('glowPl',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),mat);
  halo.scale.set(v.hw*3.5,1,v.hl*3);halo.position.y=.036;halo.renderOrder=-1;
  v.root.add(halo);v.cosGlow=halo
}
function rimFinish(w,id){
  const face=w.s.children[1];
  if(!face)return;
  if(!w.stockFace)w.stockFace={geo:face.geometry,mat:face.material};
  const {geo,mat}=w.stockFace;
  if(!id){face.geometry=geo;face.material=mat;return}
  // Only the spokes and rim are painted. Keep the recessed barrel and hub intact.
  face.geometry=cg('finish22:'+geo.uuid+id,()=>{
    const g=geo.clone(),c=g.attributes.color,col=whMat(id).color;
    for(let i=0;i<w.rimCount;i++)c.setXYZ(i,col.r,col.g,col.b);
    return g
  });
  face.material=cg('finishMat22:'+id,()=>{
    const m=mat.clone(),finish=whMat(id);
    m.metalness=finish.metalness;m.roughness=finish.roughness;
    if(id==='wh_neon'){m.emissive.setHex(0x10aaff);m.emissiveIntensity=.33}
    return m
  })
}
// Roof accessories are mounted to the actual painted shell, not its maximum height.
// Sample in body space so a tuned suspension or rotated preview does not move the mount.
function roofMounts(v,t,id){
  const parts=[];
  v.body.traverse(o=>{if(o.isMesh&&o.material===v.paint&&o.visible&&o.geometry?.attributes?.position)parts.push(o)});
  if(!parts.length)return;
  v.root.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(),p=new THREE.Vector3(),q=new THREE.Vector3(),d=new THREE.Vector3();
  const nominal=t.position.y+.01;
  function sample(x,z){
    p.set(x,nominal+.55,z);q.set(x,nominal-.55,z);
    v.body.localToWorld(p);v.body.localToWorld(q);d.copy(q).sub(p).normalize();ray.set(p,d);
    for(const h of ray.intersectObjects(parts,false)){
      const y=v.body.worldToLocal(h.point.clone()).y;
      // Do not attach to the dashboard or a lower body panel on an open car.
      if(y>=nominal-.36&&y<=nominal+.35)return y;
    }
    return null
  }
  if(id==='top_horns'&&t.children.length===6){
    for(let i=0;i<2;i++){
      const side=i?1:-1,y=sample(side*.29,t.position.z+.1);
      if(y===null)continue;
      const offset=y-.008-t.position.y;
      for(const o of t.children.slice(i*3,i*3+3))o.position.y+=offset
    }
  }else{
    const y=sample(t.position.x,t.position.z);
    if(y!==null)t.position.y=y-.008
  }
}
function dressCar(v,cos){if(!cos)return;
  for(const w of v.wheels)rimFinish(w,cos.wheel);
  if(v.cosTop){v.body.remove(v.cosTop);v.cosTop=null}if(v.cosGlow){v.root.remove(v.cosGlow);v.cosGlow=null}
  // Existing head cosmetics remain optional roof ornaments. No seated
  // character, arms, torso or parachute is created, even at high quality.
  if(v.cosHead){v.body.remove(v.cosHead);v.cosHead=null;v.cosHeadBob=null}
  if(cos.head==='hd_big'||cos.head==='hd_huge'){
    const q=cos.head==='hd_huge'?1.26:1,root=new THREE.Group(),bob=new THREE.Group(),headG=cg('bobRoof111',()=>vcMerge([
      [new THREE.SphereGeometry(.20,12,10),new THREE.Color(0xe0ac69),M4(0,.14,0)],
      [new THREE.SphereGeometry(.236,14,10,0,Math.PI*2,0,Math.PI*.6),new THREE.Color(0xffffff),M4(0,.16,0)]
    ]));
    root.name='roofBobble111';bob.scale.setScalar(q);bob.position.y=.24;
    const h=new THREE.Mesh(headG,vcMat('bobRoof111',{roughness:.5}));h.castShadow=true;bob.add(h);
    const visor=new THREE.Mesh(box(.32,.11,.06),MAT.glass);visor.position.set(0,.14,.18);bob.add(visor);
    const base=new THREE.Mesh(cyl(.10,.12,.042,12),MAT.black);base.position.y=.018;root.add(base);
    const spring=new THREE.Mesh(cg('bobRoofSpring111',()=>{const pts=[];for(let i=0;i<=36;i++){const t=i/36;pts.push(new THREE.Vector3(Math.cos(t*Math.PI*10)*.048,.04+t*.21,Math.sin(t*Math.PI*10)*.048))}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.012,5)}),MAT.chrome);root.add(spring,bob);
    // Separate from the normal topper, the voluntary ornament attaches behind it.
    root.position.set(0,(v.roof?v.roof.y:v.top)-.015,(v.roof?v.roof.z:0)-.46);roofMounts(v,root,'bob111');v.body.add(root);v.cosHead=root;v.cosHeadBob=bob
  }
  if(cos.top){const t=topper(cos.top);if(v.roof)t.position.set(0,v.roof.y-.01,v.roof.z);else if(v.id==='bug'&&GLB.bug)t.position.set(0,1.426,-.65);
    else t.position.set(0,v.top-.03,cos.top==='top_ant'?0:-.15);
    if(cos.top==='top_ant')t.position.z-=.16;roofMounts(v,t,cos.top);v.body.add(t);v.cosTop=t}
  if(GLOWC[cos.glow])underlight(v,cos.glow)}

