// ================= MUSIC (generated, one mood per location) + engine sound =================
const TRACKS={
  menu:{bpm:142},
  crater:{bpm:128,root:45,sc:[0,3,5,7,10],prog:[0,0,8,7],bass:'sawtooth',arp:'square',lead:'sawtooth',dr:1,cut:1400},
  beach:{bpm:112,root:55,sc:[0,2,4,7,9],prog:[0,5,7,5],bass:'triangle',arp:'triangle',lead:'square',dr:.8,cut:2600},
  city:{bpm:118,root:50,sc:[0,3,5,7,10],prog:[0,8,3,10],bass:'sawtooth',arp:'sawtooth',lead:'square',dr:1,cut:1600},
  bridge:{bpm:124,root:52,sc:[0,2,3,7,8],prog:[0,8,5,7],bass:'square',arp:'triangle',lead:'sawtooth',dr:1,cut:1500},
  pinball:{bpm:136,root:53,sc:[0,2,4,7,9],prog:[0,4,5,7],bass:'square',arp:'square',lead:'square',dr:1,cut:3000},
  toys:{bpm:108,root:60,sc:[0,2,4,7,9],prog:[0,5,9,7],bass:'triangle',arp:'sine',lead:'triangle',dr:.45,cut:3000},
  parking:{bpm:120,root:47,sc:[0,3,5,7,10],prog:[0,5,3,7],bass:'sawtooth',arp:'square',lead:'square',dr:1,cut:1500},
  office:{bpm:116,root:52,sc:[0,2,3,7,10],prog:[0,3,8,7],bass:'square',arp:'triangle',lead:'sawtooth',dr:.9,cut:2000},
  kitchen:{bpm:112,root:57,sc:[0,2,4,7,9],prog:[0,9,5,7],bass:'triangle',arp:'square',lead:'triangle',dr:.7,cut:2600},
  moon:{bpm:96,root:50,sc:[0,2,4,7,9],prog:[0,9,5,7],bass:'sine',arp:'triangle',lead:'sine',dr:.5,cut:2400},
  mill:{bpm:104,root:48,sc:[0,2,4,7,9],prog:[0,5,3,4],bass:'triangle',arp:'triangle',lead:'square',dr:1,cut:2000},
  vine:{bpm:100,root:45,sc:[0,2,4,5,7,9],prog:[0,3,4,0],bass:'triangle',arp:'triangle',lead:'triangle',dr:1,cut:2100},
  farm:{bpm:112,root:50,sc:[0,2,4,7,9],prog:[0,5,7,5],bass:'triangle',arp:'square',lead:'triangle',dr:1,cut:2200},
  build:{bpm:126,root:45,sc:[0,3,5,7,10],prog:[0,3,5,7],bass:'sawtooth',arp:'square',lead:'square',dr:1,cut:1700},
  market:{bpm:112,root:48,sc:[0,2,4,7,9],prog:[0,5,3,4],bass:'triangle',arp:'square',lead:'triangle',dr:1,cut:2200},
  garage:{bpm:118,root:43,sc:[0,3,5,7,10],prog:[0,5,3,7],bass:'sawtooth',arp:'square',lead:'square',dr:1,cut:1800},
  lab:{bpm:124,root:45,sc:[0,1,5,7,8],prog:[0,1,5,3],bass:'sawtooth',arp:'square',lead:'triangle',dr:1,cut:1400},
  soccer:{bpm:122,root:55,sc:[0,2,4,7,9],prog:[0,7,9,5],bass:'sawtooth',arp:'triangle',lead:'square',dr:1,cut:2200},
  bomb:{bpm:132,root:48,sc:[0,1,5,7,8],prog:[0,1,0,8],bass:'sawtooth',arp:'square',lead:'sawtooth',dr:1,cut:1300}};
const MUS={g:null,name:null,tr:null,step:0,t:0,timer:null,mel:null};
const mf=n=>440*Math.pow(2,(n-69)/12);
function musNote(a,dest,n,t,d,type,vol,cut){const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(mf(n),t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);
  if(cut){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;o.connect(f).connect(g)}else o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.02)}
function musDrum(a,dest,k,t,v){if(k==='kick'){const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(40,t+.12);
    g.gain.setValueAtTime(.9*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(dest);o.start(t);o.stop(t+.22);return}
  if(!noiseBuf){noiseBuf=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=noiseBuf;f.type=k==='hat'?'highpass':'bandpass';f.frequency.value=k==='hat'?7000:1800;
  const d=k==='hat'?.04:.14;g.gain.setValueAtTime((k==='hat'?.18:.45)*v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(dest);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
// COLLISION COURSE — original 32-bar E-minor electro/breakbeat score.
// Synthesized in Web Audio; no audio downloads, no gameplay music changes.
const menuRoots96=[40,40,36,38,40,40,43,38,40,36,43,38,40,36,43,38,36,38,40,38,36,38,40,38,40,40,36,38,40,43,36,38];
const menuBass96=[
 [[0,0,2.7],[3,0,1.3],[6,0,1.7],[8,12,1.6],[10,0,2.3],[14,7,1.5]],
 [[0,0,3.8],[5,0,1.6],[7,12,1.0],[9,0,2.5],[13,7,1.0],[15,10,.75]],
 [[0,0,2.6],[3,0,1.5],[6,7,1.1],[8,0,3.2],[12,12,1.5],[14,0,1.4]],
 [[0,0,2.8],[4,0,1.7],[7,5,1.0],[9,0,2.4],[12,7,1.6],[14,10,.65],[15,7,.65]]
];
const menuLead96=[
 [[0,7,3],[6,12,2],[9,14,2],[12,15,3]],
 [[0,14,4],[6,10,2],[10,7,2],[14,5,2]],
 [[0,3,3],[5,7,2],[8,12,3],[13,7,2]],
 [[0,10,3],[5,12,2],[9,14,2],[12,7,3]]
];
function menuVoice96(a,dest,n,t,d,type,vol,cut,attack=.014){
  const o=a.createOscillator(),g=a.createGain(),f=cut?a.createBiquadFilter():null;
  o.type=type;o.frequency.value=mf(n);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+Math.min(attack,d*.3));
  g.gain.exponentialRampToValueAtTime(Math.max(.001,vol*.60),t+d*.68);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  if(f){f.type='lowpass';f.Q.value=.72;f.frequency.setValueAtTime(cut*1.25,t);f.frequency.exponentialRampToValueAtTime(Math.max(80,cut*.72),t+d);o.connect(f);f.connect(g)}else o.connect(g);
  g.connect(dest);o.onended=()=>{o.disconnect();if(f)f.disconnect();g.disconnect()};o.start(t);o.stop(t+d+.016);
}
function menuBeat(a,out,step,t,sp){
  const b=step%16,bar=(step>>4)%32,root=menuRoots96[bar],drop=bar>=4&&bar<16||bar>=24,breakdown=bar>=16&&bar<20,build=bar>=20&&bar<24,fill=bar%4===3;
  const n=(pitch,d,type,v,hz,att)=>menuVoice96(a,out,pitch,t,d*sp,type,v,hz,att);
  // Kick and snare anchor a syncopated chase rhythm; the final build doubles.
  if(b===0||(!breakdown&&([6,8,11].includes(b)||(bar%2&&b===14))))musDrum(a,out,'kick',t,drop?.96:.78);
  if(b===4||b===12)musDrum(a,out,'snare',t,breakdown?.48:.93);
  if((fill||build)&&b>=13&&(!breakdown||b===15))musDrum(a,out,'snare',t,.28+(b-13)*.11);
  if(b%2===0||((drop||build)&&[7,13,15].includes(b)))musDrum(a,out,'hat',t,b%4===2?.76:b%2?.28:.40);
  // Real sub is paired with an upper harmonic voice so bass remains audible
  // on phone speakers. Leave a small release between offbeat notes.
  const riff=menuBass96[bar%4];
  for(const [at,iv,d] of riff)if(at===b&&(!breakdown||b===0||b===8)){
    const p=root+iv,amp=drop?1:breakdown?.60:.80;
    n(p,d,'sine',.235*amp,0,.012);
    n(p+12,d*.91,'sawtooth',.152*amp,drop?560:390,.012);
    if(drop&&[0,6,8,14].includes(b))n(p+12.055,d*.73,'triangle',.064,1250,.009);
  }
  // Dark trailer-style power chords and evolving offbeat synth stabs,
  // rather than a constant high-pitched arpeggio.
  if((drop&&[2,7,10,14].includes(b))||(!drop&&[0,8].includes(b))){
    for(const iv of [0,7,12])n(root+24+iv,drop?1.45:5.8,'sawtooth',drop?.026:.034,drop?1400:760,.027);
  }
  if(drop||build||bar<4){
    for(const [at,iv,d] of menuLead96[bar%4])if(at===b){
      const p=64+iv,amp=drop?.083:.057;
      n(p,d,'triangle',amp,2200,.018);
      n(p+.048,d*.84,'sawtooth',amp*.42,1800,.015);
      if(d>=3)menuVoice96(a,out,p,t+sp*2.7,sp*1.8,'triangle',.017,1400,.018);
    }
  }
  if(breakdown&&b===0)for(const iv of [0,7,12,15])n(root+24+iv,13.2,'triangle',.034,1750,.18);
  if(build&&b%4===0)n(root+12,1.4,'square',.045,850+(bar-20)*420+b*38,.01);
}
function musTick(){const a=AC;if(!a||!MUS.tr)return;const T=MUS.tr,sp=60/T.bpm/4;
  if(MUS.t<a.currentTime-.15)MUS.t=a.currentTime+.02;
  while(MUS.t<a.currentTime+.2){
    if(T===TRACKS.menu){menuBeat(a,MUS.g,MUS.step++,MUS.t,sp);MUS.t+=sp;continue}
    const s=MUS.step,t=MUS.t,bar=(s>>4)%4,ch=T.root+T.prog[bar],b=s%16;
    if(T.dr){if(b%4===0)musDrum(a,MUS.g,'kick',t,T.dr);if(b===4||b===12)musDrum(a,MUS.g,'snare',t,T.dr);if(b%2===0)musDrum(a,MUS.g,'hat',t,T.dr*(b%4?1:.6))}
    if(b%4===0||b===10)musNote(a,MUS.g,ch-12,t,sp*3,T.bass,.22,T.cut*.5);
    if(b%2===0){const tri=[0,4,7,12,7,4,0,7],iv=T.sc.includes(3)?[0,3,7,12,7,3,0,7]:tri;musNote(a,MUS.g,ch+12+iv[(b/2)%8],t,sp*1.6,T.arp,.06,T.cut)}
    const m=MUS.mel[s%64];if(m!=null)musNote(a,MUS.g,T.root+24+m,t,sp*(s%8===0?3.5:1.8),T.lead,.07,T.cut*1.3);
    MUS.step++;MUS.t+=sp}}
function playMusic(name){if(!save.music){stopMusic();return}if(MUS.name===name&&MUS.timer)return;const a=ac(true);if(!a)return;stopMusic();
  const T=TRACKS[name]||TRACKS.menu;MUS.name=name;MUS.tr=T;MUS.g=a.createGain();MUS.g.gain.value=0;MUS.g.gain.linearRampToValueAtTime(.32,a.currentTime+1.2);MUS.g.connect(a.destination);
  if(T!==TRACKS.menu){
    let seed=[...name].reduce((x,c)=>x*31+c.charCodeAt(0),5)>>>0;const r=()=>((seed=(seed*1103515245+12345)>>>0)%1e4)/1e4;
    const phrase=[];for(let i=0;i<16;i++)phrase.push(i%4===0||r()<.45?T.sc[Math.floor(r()*T.sc.length)]+(r()<.25?12:0):null);
    MUS.mel=[];for(let i=0;i<64;i++){const bar=i>>4;MUS.mel.push(bar===3&&i%16>=8?null:phrase[i%16]!=null?phrase[i%16]+(bar===2&&phrase[i%16]<12?0:0):null)}
  }
  MUS.step=0;MUS.t=a.currentTime+.08;musTick();MUS.timer=setInterval(musTick,60)}
function stopMusic(){if(MUS.timer){clearInterval(MUS.timer);MUS.timer=null}if(MUS.g&&AC){const g=MUS.g;g.gain.cancelScheduledValues(AC.currentTime);g.gain.setValueAtTime(g.gain.value,AC.currentTime);g.gain.linearRampToValueAtTime(0,AC.currentTime+.4);setTimeout(()=>g.disconnect(),600)}MUS.g=null;MUS.name=null}
function musicDuck(on){if(MUS.g&&AC){MUS.g.gain.cancelScheduledValues(AC.currentTime);MUS.g.gain.linearRampToValueAtTime(on?.1:.32,AC.currentTime+.3)}}
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else if(save.sound||save.music)AC.resume()});
// player's engine: pitch follows speed
const ENG={o:null};
function engineTick(){const p=G&&G.player,on=save.sound&&save.eng&&p&&!G.auto&&G.state==='play'&&p.alive&&!p.falling;
  if(!on){if(ENG.o){
    // Schedule teardown against the captured voice on the audio clock. A
    // resumed match must not stop its newly-created oscillators by mistake.
    const n=AC.currentTime,{o,o2,f,g}=ENG;ENG.o=ENG.o2=ENG.f=ENG.g=null;
    g.gain.cancelScheduledValues(n);g.gain.setTargetAtTime(0,n,.05);
    o.onended=()=>{try{o.disconnect();o2.disconnect();f.disconnect();g.disconnect()}catch(e){}};
    o.stop(n+.3);o2.stop(n+.3)
  }return}
  const a=ac();if(!a)return;if(!ENG.o){ENG.o=a.createOscillator();ENG.o2=a.createOscillator();ENG.f=a.createBiquadFilter();ENG.g=a.createGain();ENG.o.type='sawtooth';ENG.o2.type='square';ENG.o2.detune.value=-1200;
    ENG.f.type='lowpass';ENG.f.frequency.value=500;ENG.g.gain.value=0;ENG.o.connect(ENG.f);ENG.o2.connect(ENG.f);ENG.f.connect(ENG.g).connect(a.destination);ENG.o.start();ENG.o2.start()}
  const sp=Math.hypot(p.vx,p.vz),n=a.currentTime,f=48+sp*4.2+(p.dashT>0?35:0);ENG.o.frequency.setTargetAtTime(f,n,.06);ENG.o2.frequency.setTargetAtTime(f,n,.06);
  ENG.f.frequency.setTargetAtTime(380+sp*40,n,.08);ENG.g.gain.setTargetAtTime(.018+Math.min(.03,sp*.0016),n,.08)}
$('hPass').onclick=()=>{SFX.click();renderPass();open('mPass')};
$('toDaily').onclick=()=>{SFX.click();renderDaily();open('mDaily')};
$('toRank').onclick=()=>{SFX.click();renderRank();open('mRank')};$('rkClose').onclick=()=>{SFX.click();close('mRank')};$('rkProfile').onclick=()=>{SFX.click();close('mRank');setSettingsTab90('profile');renderSettings();open('mSettings')};
$('toPass').onclick=()=>{SFX.click();renderPass();open('mPass')};$('psClose').onclick=()=>{SFX.click();close('mPass')};
$('psList').onclick=e=>{const b=e.target.closest('button');if(b)claimTier(+b.dataset.i)};
$('sTg').onclick=e=>{if(TG&&TG.openTelegramLink){e.preventDefault();try{TG.openTelegramLink('https://t.me/Lexar_ko')}catch(_){location.href='https://t.me/Lexar_ko'}}};
$('sTut').onclick=()=>{SFX.click();if(!G&&!localCarReady())return;close('mSettings');tutNext=true;loadMatch84('derby',false,'crater')};
$('toSettings').onclick=()=>{SFX.click();setSettingsTab90('graphics');renderSettings();open('mSettings')};

let gSel='bolt',gTab='light';
function stats(id){const s=upSpec(specOf(id),save.owned.includes(id)?upOf(id):null);return [['Швидкість',(s.acc-22)/18],['Маса',s.m/2.5],['Керованість',(s.turn-4)/4.2],['Таран',(s.dash*Math.sqrt(s.m))/(20*Math.sqrt(2.4))]]}
function renderGarage(){showCoins();
  $('gTabs').innerHTML=Object.entries(CLASSES).map(([k,c])=>`<button class="${gTab===k?'on':''}" data-t="${k}">${c.n}</button>`).join('');
  $('gCars').innerHTML=CARS.filter(c=>c.cls===gTab).sort((a,b)=>Number(!!b.fresh)-Number(!!a.fresh)).map(c=>{const own=save.owned.includes(c.id);
    return `<button class="carc ${gSel===c.id?'on':''}" data-c="${c.id}"><b>${c.n}</b><small>${c.fresh?'<span class="gpNew">Нове</span>':''}${save.sel===c.id?'<span class="ok">✓ Обрано</span>':own?'Є в гаражі':c.passenger?'Безкоштовно':`${coinHTML}${c.price}`}</small></button>`}).join('');
  const c=CAR[gSel],own=save.owned.includes(gSel);
  $('kitOpen').classList.toggle('hide',!own||!hasKitEditor(gSel));
  $('rideOpen').classList.toggle('hide',!own);
  if(ridePage!==null){if(own)drawRide();else leaveRide()}
  $('gName').textContent=c.n+(c.fresh?' · Нове':'');$('gCls').textContent=CLASSES[c.cls].n;$('gDesc').textContent=c.d;
  $('gStats').innerHTML=stats(gSel).map(([n,v])=>`<div><span>${n}</span><i style="--v:${Math.round(clamp(v,.05,1)*100)}%"></i></div>`).join('');
  const cur=gPaint!=null&&gPaintFor===gSel?gPaint:paintOf(gSel);
  readPaint(cur);
  const a=$('gAct');
  if(!own){a.innerHTML=c.passenger?'Забрати безкоштовно':`Купити за ${c.price} ${coinHTML}`;a.disabled=save.coins<c.price}
  else if(save.sel===gSel&&cur===paintOf(gSel)){a.textContent='Обрано ✓';a.disabled=true}
  else{a.textContent=save.sel===gSel?'Зберегти колір':'Обрати';a.disabled=false}
  setShowCar(gSel,cur);renderUp();
}
let gPaint=null,gPaintFor=null;
$('gTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;SFX.click();gTab=b.dataset.t;gSel=CARS.find(c=>c.cls===gTab).id;gPaint=null;tunePrev={};cosPrev={};renderGarage()};
$('gCars').onclick=e=>{const b=e.target.closest('.carc');if(!b)return;SFX.click();gSel=b.dataset.c;gPaint=null;tunePrev={};cosPrev={};renderGarage()};
const sv=$('paintSV'),hue=$('paintHue'),hexBox=$('paintHex');
let paintH=0,paintS=0,paintV=1,paintPointer=null;
function rgbValue(h,s,v){
  const byte=n=>{
    const k=(n+h/60)%6;
    return Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1))));
  };
  return (byte(5)<<16)|(byte(3)<<8)|byte(1);
}
function displayPaint(c){
  const hex='#'+c.toString(16).padStart(6,'0').toUpperCase();
  hexBox.value=hex;hexBox.removeAttribute('aria-invalid');
  $('paintChip').style.background=hex;
  hue.value=paintH;
  sv.style.backgroundColor='hsl('+paintH+',100%,50%)';
  $('paintDot').style.left=paintS*100+'%';
  $('paintDot').style.top=(1-paintV)*100+'%';
  sv.setAttribute('aria-label','Насиченість '+Math.round(paintS*100)+'%, яскравість '+Math.round(paintV*100)+'%');
}
function readPaint(c){
  const r=c>>16,g=c>>8&255,b=c&255,hi=Math.max(r,g,b),d=hi-Math.min(r,g,b);
  if(d)paintH=60*((hi===r?(g-b)/d+6:hi===g?(b-r)/d+2:(r-g)/d+4)%6);
  paintS=hi?d/hi:0;paintV=hi/255;
  displayPaint(c);
}
function applyPaint(commit){
  const c=rgbValue(paintH,paintS,paintV);
  displayPaint(c);gPaint=c;gPaintFor=gSel;
  if(showCar&&showId===gSel){
    showCol=c;showCar.paint.color.setHex(c);
    if(showCar.chromeBase)showCar.paint.color.lerp(new THREE.Color(0xe8eef4),.6);
    liveryContrast(showCar.paint);
  }
  if(commit&&save.owned.includes(gSel)){save.paint[gSel]=c;persist()}
}
function pickSV(e,commit){
  const r=sv.getBoundingClientRect();
  paintS=clamp((e.clientX-r.left)/r.width,0,1);
  paintV=clamp(1-(e.clientY-r.top)/r.height,0,1);
  applyPaint(commit);
}
sv.onpointerdown=e=>{
  if(paintPointer!==null||e.button!==0)return;
  paintPointer=e.pointerId;sv.setPointerCapture(e.pointerId);pickSV(e,false);
};
sv.onpointermove=e=>{if(e.pointerId===paintPointer)pickSV(e,false)};
sv.onpointerup=e=>{if(e.pointerId===paintPointer){paintPointer=null;pickSV(e,true)}};
sv.onpointercancel=sv.onlostpointercapture=e=>{if(e.pointerId===paintPointer){paintPointer=null;applyPaint(true)}};
sv.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  paintS=clamp(paintS+((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.01,0,1);
  paintV=clamp(paintV+((e.key==='ArrowUp')-(e.key==='ArrowDown'))*.01,0,1);
  applyPaint(true);
};
hue.oninput=()=>{paintH=Number(hue.value);applyPaint(false)};
hue.onchange=()=>{paintH=Number(hue.value);applyPaint(true)};
hexBox.oninput=()=>{
  const val=hexBox.value.trim().replace(/^#/,'');
  if(!/^[a-f0-9]{6}$/i.test(val)){hexBox.setAttribute('aria-invalid','true');return}
  readPaint(parseInt(val,16));applyPaint(true);
};
hexBox.onfocus=()=>hexBox.select();
hexBox.onblur=()=>displayPaint(rgbValue(paintH,paintS,paintV));
hexBox.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')hexBox.blur()};
$('paintStock').onclick=()=>{readPaint(CAR[gSel].col);applyPaint(true)};
$('gAct').onclick=()=>{const c=CAR[gSel];
  if(c.passenger&&!save.owned.includes(gSel)){save.owned.push(gSel);if(gPaint!=null&&gPaintFor===gSel)save.paint[gSel]=gPaint;toast(c.n+' тепер твій!')}
  if(!save.owned.includes(gSel)){if(save.coins<c.price){toast('Недостатньо монет');return}
    confirmBox(c.n,`Купити ${CLASSES[c.cls].n.toLowerCase()} автомобіль за ${c.price} монет?`,'Купити',()=>{save.coins-=c.price;save.owned.push(gSel);save.sel=gSel;
      if(gPaint!=null&&gPaintFor===gSel)save.paint[gSel]=gPaint;persist();SFX.coin();toast(`${c.n} тепер твій!`);renderGarage()});return}
  save.sel=gSel;persist();SFX.click();renderGarage()};
$('gBack').onclick=()=>{SFX.click();if(kitDraft)closeKit();else if(ridePage!==null)leaveRide();else ui('home')};

const SET_PRESETS90={0:{sh:0,fx:0,res:1,det:0},2:{sh:1,fx:0,res:0,det:1},1:{sh:2,fx:1,res:0,det:1}};
function setSettingsTab90(tab){
  for(const p of document.querySelectorAll('#mSettings [data-settings90-panel]'))p.classList.toggle('hide',p.dataset.settings90Panel!==tab);
  for(const b of document.querySelectorAll('#mSettings [data-settings90-tab]')){const on=b.dataset.settings90Tab===tab;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
  $('settings90Scroll').scrollTop=0
}
function presetMatch90(){
  const p=SET_PRESETS90[save.gfx];
  return p&&Object.keys(p).every(k=>+save[k]===p[k])?+save.gfx:null
}
function renderSettings(){
  if(document.activeElement!==$('sNick'))$('sNick').value=save.nick||'Гравець';
  const p=presetMatch90();
  document.querySelectorAll('#mSettings .seg').forEach(s=>{const k=s.dataset.k,v=k==='gfx'?p:k==='gfxBase90'?(save.gfx===0?0:1):save[k];
    s.querySelectorAll('button').forEach(b=>{const on=v!==null&&+b.dataset.v===+v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
      // At basic scene level, bloom is not rendered. Keep the saved switch
      // value, but don't pretend it is independently available.
      if(k==='fx')b.disabled=save.gfx===0&&+b.dataset.v===1;
    })
  });
  const pr=PRcap(),prText=Math.round(pr*100)+'%',req=RES_SCALE90[save.res];
  $('sPreset90').textContent=p===null?'Власні параметри':({0:'Швидкість',2:'Баланс',1:'Якість'}[p]);
  $('sCap90').textContent=save.cap===1?'30':'60';
  $('sScale90').textContent=save.res===0?'Авто · до '+prText:prText;
  $('sShadow90').textContent=['Вимк.','Прості','Чіткі'][save.sh]||'—';
  $('sGlow90').textContent=save.gfx!==0&&save.fx!==0?'Увімк.':'Вимк.';
  $('sResNote90').textContent=save.res===0?'Авто може знижувати масштаб і світіння під навантаженням. До '+prText+' на цьому пристрої.':req&&pr<req?'Обрано '+Math.round(req*100)+'%, фізична межа пристрою: '+prText+'. Без автоадаптації.':'Фактичний масштаб: '+prText+'. Без автоадаптації.';
  $('sFxNote90').textContent=save.gfx===0?'Для світіння спочатку обери повну деталізацію.':save.res===0&&save.fx!==0?'В авто світіння може вимкнутися при просіданні FPS.':'';
  $('sFxNote90').classList.toggle('hide',!$('sFxNote90').textContent);matchPerfText91()
}
$('mSettings').onclick=e=>{
  const tab=e.target.closest('[data-settings90-tab]');if(tab){setSettingsTab90(tab.dataset.settings90Tab);SFX.click();return}
  if(e.target.closest('#sGfxReset90')){
    const keys=['gfx','sh','fx','res','cap','det','fps'];for(const k of keys)save[k]=DEF[k];persist();renderSettings();SFX.click();applyGfx();showFps();toast('Стандартну графіку відновлено');return
  }
  const b=e.target.closest('.seg button');if(!b||b.disabled)return;
  const k=b.parentNode.dataset.k,v=+b.dataset.v;
  if(k==='gfx'){save.gfx=v;Object.assign(save,SET_PRESETS90[v])}
  else if(k==='gfxBase90'){if(v===0)save.gfx=0;else if(save.gfx===0)save.gfx=1}
  else save[k]=v;
  persist();renderSettings();SFX.click();
  if(['gfx','gfxBase90','sh','fx','res','det'].includes(k))applyGfx();
  if(k==='fps')showFps();if(k==='ctl'||k==='joyFix')applyCtl();if(k==='vib'&&save.vib)buzz(30);if(k==='music'){if(save.music)playMusic(G?(G.mode==='derby'?G.map:G.mode):'menu');else stopMusic()}
};
function showFps(){$('fps').style.display=save.fps?'block':'none'}showFps();
if(save.ctl==null)save.ctl=1;if(save.vib==null)save.vib=1;if(save.joyFix==null)save.joyFix=0;if(save.eng==null)save.eng=0;applyCtl();
function resizeShadow(sh,n){
  if(sh.mapSize.x===n&&sh.mapSize.y===n)return false;
  sh.mapSize.set(n,n);if(sh.map){sh.map.dispose();sh.map=null}sh.needsUpdate=true;return true
}
function applyGfx(){if(show.visible)setStudioLighting(true);PR=PRcap();PRfail=99;fxOff=false;resize();
  const n=save.sh===2?(MOBILE?1536:2048):1024,nb=save.sh===2?2048:1536;
  resizeShadow(sun.shadow,n);const staticChanged=resizeShadow(sunS.shadow,nb);
  const se=save.sh!==0;if(staticChanged||se&&!renderer.shadowMap.enabled)setTimeout(bakeShadows,0);
  if(renderer.shadowMap.enabled!==se){renderer.shadowMap.enabled=se;scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)})}
  for(const g of crowd)g.visible=save.det!==0;if(G&&G.cars)for(const c of G.cars)detCar(c.v);
  clearSkids();if(showCar){const id=showId,col=showCol;showId=null;setShowCar(id,col)}}
$('sClose').onclick=()=>close('mSettings');
$('sNick').oninput=e=>{save.nick=e.target.value.trim().slice(0,12);persist()};$('sNick').onblur=e=>{if(!save.nick){save.nick='Гравець';persist()}e.target.value=save.nick};
$('sReset').onclick=()=>confirmBox('Скинути прогрес?','Машинки, режими і монети повернуться до початкових.','Скинути',()=>{const snd=save.sound;save=Object.assign({},DEF,{paint:{},owned:['bolt'],modes:['derby'],sound:snd});persist();close('mSettings');renderHome()});

function pause(){
  if(!G||!['play','count','goal'].includes(G.state))return;
  resetControls();inputBlocked=true;G.prev=G.state;G.state='pause';open('mPause');musicDuck(true)}
$('pauseBtn').onclick=()=>{SFX.click();pause()};
$('pResume').onclick=()=>{close('mPause');musicDuck(false);if(G?.state==='pause'){resetControls();G.state=G.prev;last=performance.now()}};
$('pRestart').onclick=()=>{
  if(!G||G.online)return;
  const {mk,map,tut}=G;
  close('mPause');musicDuck(false);tutNext=!!tut;loadMatch84(mk,false,map)
};
$('pExit').onclick=()=>{close('mPause');musicDuck(false);ui('home')};
$('eAgain').onclick=()=>{SFX.click();if(G?.tut?.first&&!G.online){playSelectedMatch();return}loadMatch84(G?G.mk:save.mode)};
$('eMenu').onclick=()=>{SFX.click();close('mEnd');ui('home')};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&fpsProbe91)fpsProbeStop91(performance.now(),'Тест перервано.');if(document.hidden&&G&&['play','count','goal'].includes(G.state))pause();last=performance.now();perf.n=perf.t=perf.good=perf.bad=perf.slow=0;resetTiming93()});

