// ================= RULES =================
function feed(msg){const d=document.createElement('div');d.textContent=msg;$('feed').prepend(d);while($('feed').children.length>3)$('feed').lastChild.remove()}
let flashT=0;function flash(t,s,small){const el=$('banner');if(el.textContent!==t)el.textContent=t;
  el.classList.toggle('countdown',/^\d+$/.test(t));$('banner').classList.toggle('small',!!small);flashT=s}

// body damage: hard hits push the panels in around the contact point, and parts break off as health drops
const _dv=new THREE.Vector3(),_dm=new THREE.Matrix4();
function dent(c,px,pz,imp){if(!c||!c.v||!c.maxHp||c.shieldT>0||G.mode!=='derby'||imp<9||(c.dentT||0)>G.T||!c.alive||c.falling)return;c.dentT=G.T+.18;
  const a=c.a,dx=px-c.x,dz=pz-c.z,lx=dx*Math.cos(a)-dz*Math.sin(a),lz=dx*Math.sin(a)+dz*Math.cos(a),ll=Math.hypot(lx,lz)||1,nx=-lx/ll,nz=-lz/ll;  // inward push direction (body frame)
  const str=Math.min(.2,(imp-7)*.02),Rr=.5+Math.min(.25,imp*.012);scarImpact101(c,lx,lz,imp);
  for(const o of c.v.body.children){if(!o.visible||!o.isMesh||o.userData.nodent||!o.geometry.attributes.position)continue;
    if(!o.userData.dent){o.geometry=o.geometry.clone();o.userData.dent=1;o.userData.orig=o.geometry.attributes.position.array.slice();
      if(c.v.id==='storm'&&o.geometry.attributes.normal)o.userData.stockNormals=o.geometry.attributes.normal.array.slice();
      (c.dents||(c.dents=[])).push(o)}
    o.updateMatrix();_dm.copy(o.matrix).invert();const P=o.geometry.attributes.position,A=P.array,O=o.userData.orig;
    // contact point and push direction in the mesh's own space
    _dv.set(lx,0,lz).applyMatrix4(_dm);const cx=_dv.x,cz=_dv.z;_dv.set(nx,0,nz).transformDirection(_dm);const ux=_dv.x,uz=_dv.z;let ch=false;
    for(let i=0;i<A.length;i+=3){if(A[i+1]<.12)continue;const d=Math.hypot(A[i]-cx,A[i+2]-cz);if(d>=Rr)continue;const f=(1-d/Rr),k=f*f*str;
      let x=A[i]+ux*k,z=A[i+2]+uz*k;const ox=x-O[i],oz=z-O[i+2],od=Math.hypot(ox,oz);if(od>.3){x=O[i]+ox/od*.3;z=O[i+2]+oz/od*.3}A[i]=x;A[i+2]=z;A[i+1]-=k*.25;ch=true;
      // Inverse transpose of the local dent deformation. Keep the shading on
      // untouched panels instead of rebuilding normals on the entire car.
      if(o.userData.stockNormals&&d>1e-6&&od<=.3){
        const N=o.geometry.attributes.normal.array,gain=-2*f*str/(Rr*d),gx=(A[i]-ux*k-cx)*gain,gz=(A[i+2]-uz*k-cz)*gain;
        const t=(ux*N[i]-.25*N[i+1]+uz*N[i+2])/Math.max(.15,1+ux*gx+uz*gz);
        const a=N[i]-gx*t,b=N[i+1],e=N[i+2]-gz*t,len=Math.hypot(a,b,e)||1;
        N[i]=a/len;N[i+1]=b/len;N[i+2]=e/len
      }
    }
    if(ch){P.needsUpdate=true;if(o.userData.stockNormals)o.geometry.attributes.normal.needsUpdate=true;else o.geometry.computeVertexNormals()}}
  // Paint chips at health milestones. Major panels detach at the contact point.
  const lvl=c.hp<c.maxHp*.35?2:c.hp<c.maxHp*.65?1:0;if(lvl>(c.brk||0)){c.brk=lvl;const bx=c.x+(px-c.x)*.7,bz=c.z+(pz-c.z)*.7;
    for(let i=0;i<5;i++)spawn(pGeo.cube,c.v.paint,bx,.6,bz,c.vx*.3+rnd(-4,4)-nx*2,rnd(4,8),c.vz*.3+rnd(-4,4)-nz*2,rnd(1,1.6),{g:-22});
    if(c.player||Math.hypot(c.x-G.player.x,c.z-G.player.z)<14)SFX.crash&&SFX.crash(10)}}
window.__dent=(...a)=>dent(...a);
function undent(c){scarRestore101(c.v,null);restoreCoach(c);c.dentT=0;if(c.dents)for(const o of c.dents){const P=o.geometry.attributes.position;P.array.set(o.userData.orig);P.needsUpdate=true;
    if(o.userData.stockNormals){const n=o.geometry.attributes.normal;n.array.set(o.userData.stockNormals);n.needsUpdate=true}
    else o.geometry.computeVertexNormals()}c.brk=0}
function damage(c,amt,src){if(devSave82&&G?.devInv82&&G.player===c)return;if(G.mode!=='derby'||!c.alive||c.falling||G.state!=='play'||!c.maxHp||c.shieldT>0)return;if(MP&&MP.office&&MP.ofOT)amt*=3;else if(G.mk==='derby'&&G.T>110)amt*=G.T>140?3:2;c.hp-=amt;
  if(src&&src!==c&&src.name){c.hitBy=src;c.hitAt=G.T}
  if(c.player&&amt>3){hurtT=.35}
  if(src&&src.maxHp&&c.hp<c.maxHp*.22&&amt>5)c.hp=0; // a hard crash on a wrecked car throws the driver out
  if(c.hp<=0){c.hp=0;ejectDriver(c);if(!wreckStart(c)){explosion(c.x,c.z);c.v.paint.color.setHex(0x222222)}SFX.boom();if(c.player)buzz(120);shake=Math.max(shake,c.player?.5:.15);
    c.falling=true;c.boom=true;c.vy=12;c.vx*=.3;c.vz*=.3;eliminate(c,'wreck')}}
// bot speech bubbles: short lines over the car, rate-limited
const SAY={ko:['Бувай!','Хто наступний?','Легко!','Ще один!','Я тут бос!','Лети-лети!'],fall:['Аааа!','Не честно!','Я ще повернусь!','Ой-ой-ой!','Мамо!'],
  wreck:['Мій мотор!','Ну от...','Кхе-кхе'],ouch:['Ей!','Обережно!','Ну все, тримайся!','Ай!','За що?!'],start:['Бензин є, гальм нема!','СТО вже відкрито!','Поїхали, чемпіони!','Де ручник?','Бампер, тримайся!','Гараж нас чекає!'],win:['Перемога!','Я найкращий!']};
// Situational offline bot banter. Per-match memory, competitive but friendly.
const MEME_LINES={
  miss:['Таран пішов у відпустку?','Оце розгін! Куди?','Повітря теж ворог?','GPS, ти де?','Поворот сюжету!','Таран у паралельний світ!','Навіть асфальт ухилився!','Гальма? Не чув.','Це був тактичний промах.'],
  prop:['Парктронік відпочиває!','Перешкода перемогла!','Це не наскрізний проїзд!','Знайшов коротший шлях?','Бамперу потрібен чай!','О, геніальне паркування.','Це був тактичний стовп.'],
  hit:['Ой, КАСКО нема!','Бампер передає привіт!','Опа, новий тюнінг!','Ти мені винен фару!','Оце доставка!','Мій бампер у чаті!','Шиномонтаж уже чекає!'],
  ram:['Доставка без дзвінка!','Біп-біп, сюрприз!','Майстер паркування!','Підписка на рихтування!','Асфальт усе бачив!','Трошки підштовхнув!'],
  fall:['Парковка на мінус першому?','Короткий шлях униз!','Гравітація: 1–0!','Ліфт тут без кнопки!','Політ нормальний!','Оце екстремальна стоянка!'],
  wreck:['СТО сьогодні працює!','Мотор обрав вихідний!','Потрібен евакуатор?','Ой, це в кредит!','Бампер пішов у чат!'],
  boom:['Оце феєрверк!','Подарунок із сюрпризом!','Не та кнопка свята!','Бомба сказала: па-па!'],
  ko:['Нормально так відправив!','Оце був майстер-клас!','Бампер MVP!','Так, запишу собі!','Оце ти дав газу!'],
  comeback:['О, знову в строю!','Хто викликав ремонтника?','Друге життя під капотом!','СТО творить дива!','Повернення легенди?'],
  close:['Дистанція? Не чув!','Два авто, один танець!','Паркуємось разом?','Оце синхронний рух!','На танці записався?'],
  goal:['Гол із доставкою!','Табло аж кліпнуло!','Це удар, а не навіс!','Тепер табло прогріте.','М’яч знайшов адресу.','Сітка просить тайм-аут.','О, прокинулось табло!'],
  save:['Ворота на ручнику!','Сітка сьогодні суха.','М’яч не в списку.','Перепустку забув?','Вибив, як і планував.','Гол? Не сьогодні.','Пароль від воріт змінили.'],
  roof:['Паркування на даху?','Ліфт для слабких.','Талончик на дах маєш?','Тут паркомат є?','Так от де в’їзд!','Забронював місце згори.','На даху без черги!'],
  reverse:['Три рухи, як на іспиті.','Здав назад за планом.','Колона не поступилась.','Тісно, але проліз!','Тепер можна й виїхати.','Урок паркування пройдено.','Розворот без евакуатора.'],
  parked:['Хто припаркувався?!','Записку під двірник!','Власник уже біжить.','Європротокол у багажнику?','Навіть сигналізація вболіває!','Ну, тепер не засне.','Це було чути на першому.'],
  crate:['Посилку розпаковано.','Крихке. Було.','У коробки був план.','Розпаковка на швидкості.','Тепер це дрова!','Доставка по частинах.','А чек з коробки де?'],
  // Short, readable lines, whether or not a collision has just happened.
  idle:['Мій план — імпровізація!','Де тут кавомат?','Поворотники — DLC?','Я на техогляді. Майже.','Біп-біп, працюємо!','Я тут за атмосферу.','Гума ще думає.','Премія за хаос буде?','У мене все під контролем.','Двигун просить пригод.','Паркомат мене боїться.','Мій навігатор фантазує.','Настрій: газ до підлоги.','Мені б спочатку права.','Хто замовив таксі?','Я водій вихідного дня.','У кого є запаска?','Головне — зберігати стиль.','Це мій робочий маршрут.','У мене абонемент у СТО.','Тримайте каву, їду!','О, яка гарна гума.','Без плану теж план!','Швидкість є, думки десь!','План бездоганний. Десь.','Тут усі за правилами. Ага.','Виїзд? Я так і задумав.','Я майже професіонал.'],
  boost:['Турбо в чаті!','О, режим ракети!','Бензин із перчинкою!','Вітер відстає!','Хто натиснув швидку перемотку?'],
  shield:['О, броньований тариф!','Бампер під охороною.','Тепер у шоломі?','Щит увімкнено!','Забронював захист.'],
  giant:['Вау, велика машинка!','Потрібні ширші ворота.','Хто збільшив масштаб?','Паркувальне місце ×2.','Оце розмірчик!'],
  item:['Опа, трофей!','Знайшов собі подарунок.','Безкоштовна комплектація!','Хто залишив бонус?','Підбір за акцією!'],
  bombpass:['Посилка вже в тебе!','Гарячу картоплю передано.','Тримай, це не чай!','Кур’єр свою роботу зробив.','Доставка прямо в руки!','Пас із сюрпризом.'],
  flagcap:['Прапор доїхав додому!','Доставили без пошти.','Відмітка на табло!','Захоплення за планом.','Прапору потрібне крісло!'],
  henscore:['Курка припаркувалась!','Пернате таксі прибуло.','У курнику аншлаг!','Пастух на колесах!','Курку додому, будь ласка!'],
  infection:['Вітання у зеленій команді!','Ой, змінив комплектацію!','Зелений — новий чорний.','Тепер інший тариф!','Зомбі-тюнінг активовано.'],
  starpick:['Зірка в гаражі!','Опа, блискучий улов!','На червону доріжку!','Зірки самі не збираються.','Машинка із зірочкою!']
};
function memeState(){return G.meme||(G.meme={recent:[],family:{},last:-99,contact:-99,next:0,dash:null,near:null,nearSince:0,hp:null,low:false,roll:((Date.now()^0x9e3779b9)>>>0),reverseAt:null,ambientAt:10,spoken:new Set()})}
function memeOn(){return !!(G&&G.state==='play'&&!G.online&&!G.auto&&!G.tut&&G.player&&!(typeof NET!=='undefined'&&NET.role))}
function memeBot(c){return c&&G.cars.includes(c)&&!c.player&&c.alive&&!c.falling&&c.ai}
function memeDist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function memeEnemy(c){return G.mode!=='soccer'||c.team!==G.player.team}
function memeWitness(at,range=13,skip=null){let best=null,d=range;for(const c of G.cars){if(c!==skip&&memeBot(c)&&Math.abs((c.y||0)-(at.y||0))<3){const q=memeDist(c,at);if(q<d){best=c;d=q}}}return best}
// Chatter uses its own random stream, not the one used by driving or physics.
function memeRoll(m){m.roll=(Math.imul(m.roll,1664525)+1013904223)>>>0;return m.roll/4294967296}
function memeSay(c,event,chance=.55){if(!memeOn()||!memeBot(c)||!MEME_LINES[event])return false;const m=memeState(),t=G.T;
  if(t<4||t-m.last<6.2||t-(m.family[event]??-99)<13||t-(c.sayT??-99)<8||!chance||memeRoll(m)>=chance)return false;
  const pool=MEME_LINES[event].filter(v=>!m.recent.includes(v)&&!m.spoken.has(v));
  if(!pool.length)return false;
  const line=pool[Math.floor(memeRoll(m)*pool.length)];
  if(!say(c,line))return false;m.last=t;m.family[event]=t;m.recent.push(line);if(m.recent.length>18)m.recent.shift();return true
}
// Event actor has to be in the local action; use an actual nearby witness
// when the human caused it. No off-screen commentary from distant bots.
function memeAction(actor,event,chance=.7){
  if(!memeOn()||!actor||memeDist(actor,G.player)>15||Math.abs((actor.y||0)-(G.player.y||0))>=3)return false;
  const speaker=memeBot(actor)?actor:memeWitness(actor,12);
  return !!(speaker&&memeDist(speaker,G.player)<17&&memeSay(speaker,event,chance));
}
function memeAmbient(m,p,t){
  if(t<m.ambientAt)return false;
  // Do not queue speech while other events play. Try a fresh line much later.
  m.ambientAt=t+12+6*memeRoll(m);
  if(p.air||p.falling||t-(G.sayG??-99)<8||t-m.last<8)return false;
  let pool=G.cars.filter(c=>memeBot(c)&&!c.air&&memeDist(c,p)<13&&Math.abs((c.y||0)-(p.y||0))<2&&t-(c.sayT??-99)>=8);
  if(!pool.length)return false;
  pool.sort((a,b)=>(a.sayT??-99)-(b.sayT??-99));
  const oldest=pool[0].sayT??-99;
  pool=pool.filter(c=>(c.sayT??-99)<=oldest+.001);
  return memeSay(pool[Math.floor(memeRoll(m)*pool.length)],'idle',.85)
}
function memeSoccerGoal(team,sc){
  if(!memeOn()||G.mode!=='soccer')return;
  const p=G.player;
  // A local teammate celebrates even if the scorer was a human. Don't pick a rival from across the pitch.
  const mates=G.cars.filter(c=>memeBot(c)&&c.team===team&&memeDist(c,p)<17);
  let speaker=mates.find(c=>c===sc);
  if(!speaker)speaker=mates.reduce((near,c)=>!near||memeDist(c,p)<memeDist(near,p)?c:near,null);
  if(speaker)memeSay(speaker,'goal',.84)
}
function memeSoccerSave(c,b,oldX,oldZ,oldVx,oldVz){
  if(!memeOn()||G.mode!=='soccer'||!memeBot(c)||memeDist(c,G.player)>17)return;
  const own=c.team===0?1:-1,z0=F.L*own,depth=(z0-oldZ)*own,travel=depth/Math.max(.01,oldVz*own);
  const post=F.GH-b.r*.2;
  if(depth<.05||depth>5||oldVz*own<6||travel>.7||Math.abs(oldX+oldVx*travel)>=post)return;
  // Only react if the shot would have crossed between the posts and this touch sends it away or wide.
  const newTime=(z0-b.z)/b.vz;
  if(b.vz*own<=-.5||(newTime>0&&newTime<.9&&Math.abs(b.x+b.vx*newTime)>post+.22))memeSay(c,'save',.75)
}
function memeDashStart(p){if(!memeOn()||G.mode==='soccer'||G.mode==='bomb'||p.falling)return;const m=memeState();let best=null,d=10;
  const fx=Math.sin(p.a),fz=Math.cos(p.a);for(const c of G.cars){if(!memeBot(c)||!memeEnemy(c)||Math.abs(c.y-p.y)>1.1)continue;const q=memeDist(c,p);if(q>2&&q<d&&((c.x-p.x)*fx+(c.z-p.z)*fz)/q>.63){best=c;d=q}}
  m.dash=best?{at:G.T,target:best,hit:false}:null
}
function memeContact(atk,vic,imp){if(!memeOn()||!(atk.player||vic.player)||!memeEnemy(atk.player?vic:atk))return;const m=memeState();if(m.dash&&G.T-m.dash.at<1&&imp>5)m.dash.hit=true;
  if(imp<8)return;m.contact=G.T;
  if(imp>=13){if(atk.player&&memeBot(vic))memeSay(vic,'hit',.65);else if(vic.player&&memeBot(atk))memeSay(atk,'ram',.55)}
}
function memeProp(p,event='prop'){if(!memeOn()||p.falling)return;const w=memeWitness(p);if(w)memeSay(w,event,event==='prop'?.6:.85)}
function memeElim(c,how){if(!memeOn())return;const killer=how!=='boom'&&c.hitBy!==c&&G.T-c.hitAt<4&&G.cars.includes(c.hitBy)?c.hitBy:null;
  if(c.player){const speaker=memeBot(killer)?killer:memeWitness(c,16);if(speaker)memeSay(speaker,how==='boom'?'boom':how==='wreck'?'wreck':'fall',.8)}
  else if(killer&&killer.player){const speaker=memeWitness(c,15,c);if(speaker)memeSay(speaker,'ko',.75)}
}
function memeStep(){if(!memeOn())return;const m=memeState(),p=G.player,t=G.T;if(t<m.next)return;m.next=t+.20;
  if(!p.alive||p.falling){m.dash=null;m.near=null;m.hp=null;m.low=false;return}
  if(m.dash&&t-m.dash.at>.85){const a=m.dash;m.dash=null;if(!a.hit&&memeBot(a.target)&&Math.abs(a.target.y-p.y)<2&&memeDist(a.target,p)<14&&!p.air)memeSay(a.target,'miss',.8)}
  const ht=p.parkBackUntil;
  if(ht>t&&ht!==m.reverseAt&&p.vx*Math.sin(p.a)+p.vz*Math.cos(p.a)<-.8){
    m.reverseAt=ht;const q=memeWitness(p,9);if(q)memeSay(q,'reverse',.72)
  }
  const hp=p.maxHp?p.hp/p.maxHp:1;
  if(G.mode==='derby'){if(hp<.37)m.low=true;else if(m.low&&hp>.67&&m.hp!==null&&hp-m.hp>.12){m.low=false;const w=memeWitness(p);if(w)memeSay(w,'comeback',.75)}}m.hp=hp;
  memeAmbient(m,p,t);
  // A genuinely sustained side-by-side encounter, not an idle or distant player.
  if(t-m.contact<3||p.air||Math.hypot(p.vx,p.vz)<4){m.near=null;return}
  const w=memeWitness(p,5.5);
  if(!w||!memeEnemy(w)||w.air||Math.hypot(w.vx,w.vz)<4){m.near=null;return}
  if(m.near!==w){m.near=w;m.nearSince=t;return}
  if(t-m.nearSince>1.3){m.nearSince=t+3;memeSay(w,'close',.25)}
}

const bubbles=[];
// Speech is a screen-space billboard, like the opponent health tag. Measure
// actual glyphs, wrap on word boundaries and never pass a squeeze width to
// fillText. Render at 3x for crisp edges independently of game render scale.
function speechLayout105(text,viewport=innerWidth){
  const cv=document.createElement('canvas'),x=cv.getContext('2d');
  const font='700 14px Rubik,Arial,sans-serif',pad=10,limit=Math.min(224,Math.max(120,Math.floor(viewport*.65)))-pad*2;
  x.font=font;const words=String(text).trim().split(/\s+/),lines=[];let line='';
  const push=()=>{if(line){lines.push(line);line=''}};
  for(const word of words){
    const candidate=line?line+' '+word:word;
    if(x.measureText(candidate).width<=limit){line=candidate;continue}
    push();
    if(x.measureText(word).width<=limit){line=word;continue}
    // An unusually long unbroken word still fits without squeezing glyphs.
    for(const ch of Array.from(word)){if(line&&x.measureText(line+ch).width>limit)push();line+=ch}
  }
  push();if(!lines.length)lines.push('');
  const widths=lines.map(t=>x.measureText(t).width);
  const w=Math.max(52,Math.ceil(Math.max(...widths))+pad*2),row=17,body=lines.length*row+12,h=body+8,scale=3;
  cv.width=w*scale;cv.height=h*scale;x.scale(scale,scale);x.font=font;x.lineWidth=1.2;
  x.fillStyle='#f8fbff';x.strokeStyle='#15202de6';x.beginPath();const r=7,c=w/2;
  x.moveTo(r+.8,.8);x.arcTo(w-.8,.8,w-.8,body-.8,r);x.arcTo(w-.8,body-.8,r,body-.8,r);
  x.lineTo(c+6,body-.8);x.lineTo(c, h-1);x.lineTo(c-6,body-.8);
  x.arcTo(.8,body-.8,.8,.8,r);x.arcTo(.8,.8,w-.8,.8,r);x.closePath();x.fill();x.stroke();
  x.fillStyle='#17212b';x.textAlign='center';x.textBaseline='middle';
  lines.forEach((t,i)=>x.fillText(t,c,6+row*.5+i*row));
  return {cv,w,h,body,lines,widths,limit};
}
function speechPlace105(b){
  const c=b.c;
  // Anchor the tail above the fixed derby health tag; in other modes keep
  // a clear gap over the existing world-space nickname.
  const fixed=c.label?.material?.sizeAttenuation===false;
  const tagScale=clamp(innerWidth/390,.92,1.13),gap=fixed?28*tagScale+5:8;
  b.sp.position.set(c.x,(c.y||0)+(c.v?c.v.top:1.4)+(fixed?.78:1.6),c.z);
  const k=2/(Math.max(1,innerHeight)*Math.max(.01,Math.abs(cam.projectionMatrix.elements[5])));
  b.sp.scale.set(b.w*k,b.h*k,1);
  // Keep the entire line inside the viewport when the speaker is near an
  // edge. Offset the billboard anchor, not its glyphs; the bot remains
  // visible and the tail stays on its side of the screen.
  const ndc=speechPoint105.copy(b.sp.position).project(cam);
  const sx=(ndc.x+1)*innerWidth*.5,sy=(1-ndc.y)*innerHeight*.5,m=6;
  b.sp.visible=ndc.z>=-1&&ndc.z<=1&&sx>=0&&sx<=innerWidth&&sy>=0&&sy<=innerHeight;
  const cx=clamp(.5,(sx+b.w-innerWidth+m)/b.w,(sx-m)/b.w);
  const cy=clamp(-gap/b.h,(m+b.h-sy)/b.h,(innerHeight-m-sy)/b.h);
  b.sp.center.set(cx,cy);
}
const speechPoint105=new THREE.Vector3();
function speechCamera105(){if(!bubbles.length)return;cam.updateMatrixWorld(true);for(const b of bubbles)speechPlace105(b)}
function say(c,txt,force){if(!c||!G||!G.cars.includes(c)||(c.player&&!force)||G.auto&&!window.__sayTest)return;const now=G.T,local=memeOn()&&!c.player,m=local?memeState():null;
  if((c.sayT??-9)>now-(local?8:6)||(G.sayG??-9)>now-(local?6.2:3.8)||m&&m.spoken.has(txt))return;
  c.sayT=G.sayG=now;if(m)m.spoken.add(txt);
  const layout=speechLayout105(txt),t=new THREE.CanvasTexture(layout.cv);t.encoding=THREE.sRGBEncoding;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false,toneMapped:false}));sp.renderOrder=20;scene.add(sp);
  for(const b of bubbles)if(b.c===c)b.t=99;
  // Long replies get enough time to read without changing the existing rate limit.
  const hold=clamp(2+layout.lines.length*.45+String(txt).length*.018,2.4,3.8),b={c,sp,t:0,txt,w:layout.w,h:layout.h,hold};
  speechPlace105(b);bubbles.push(b);return true}
function stepBubbles(dt){for(let i=bubbles.length-1;i>=0;i--){const b=bubbles[i];b.t+=dt;speechPlace105(b);
  b.sp.material.opacity=b.t<.15?b.t/.15:b.t>b.hold?Math.max(0,1-(b.t-b.hold)/.3):1;
  if(b.t>b.hold+.3||!G){scene.remove(b.sp);b.sp.material.map.dispose();b.sp.material.dispose();bubbles.splice(i,1)}}}
// emotes: a big emoji pops over a car; the player picks one from the HUD, bots answer and react to knock-outs on their own
const emos=[],EMO_T={};
function emoTex(e){return EMO_T[e]||(EMO_T[e]=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(64,60,52,0,7);x.fill();x.beginPath();x.moveTo(52,108);x.lineTo(64,124);x.lineTo(76,108);x.fill();
  x.font='68px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,64);const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;return t})())}
function emote(c,e){if(!c||!G||!G.cars.includes(c)||!c.alive)return;if(!c.player&&(c.emoT||-9)>G.T-3)return;c.emoT=G.T;for(const b of emos)if(b.c===c)b.t=99;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:emoTex(e),transparent:true,depthTest:false}));sp.renderOrder=21;scene.add(sp);emos.push({c,sp,t:0});if(c.player)tone(880,.06,'sine',.03,1320)}
function stepEmos(dt){for(let i=emos.length-1;i>=0;i--){const b=emos[i];b.t+=dt;const c=b.c,k=b.t<.18?b.t/.18:1,pop=1+Math.sin(Math.min(1,b.t/.3)*Math.PI)*.35;
  b.sp.scale.setScalar(2.9*k*pop);b.sp.position.set(c.x,(c.y||0)+(c.v?c.v.top:1.4)+2.4+b.t*.25,c.z);b.sp.material.opacity=b.t>1.6?Math.max(0,1-(b.t-1.6)/.3):1;
  if(b.t>1.9||!G){scene.remove(b.sp);b.sp.material.dispose();emos.splice(i,1)}}}
const EMO_ANS={'😂':['😂','😡','🤡'],'😡':['😂','😡','👋'],'🤡':['😡','🤡','😂'],'👋':['👋','😂']};
function playerEmote(e){if(!G||!G.player)return;emote(G.player,e);$('emoBar').classList.add('hide');
  const P=G.player,near=G.cars.filter(o=>!o.player&&o.alive&&!o.falling&&Math.hypot(o.x-P.x,o.z-P.z)<22).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));
  const g=G;near.slice(0,2).forEach((o,i)=>{if(Math.random()<(i?.35:.75))setTimeout(()=>{if(G===g&&G.state==='play'&&memeBot(o)&&memeDist(o,P)<22){emote(o,pick(EMO_ANS[e]||['😂']));if(Math.random()<.35)say(o,pick(e==='👋'?['Біп-біп, колего!','Гарної дороги!','Покатаємось?']:e==='🤡'?['Цирк на колесах!','Клоун за кермом!','Мій номер наступний!']:e==='😡'?['Релакс, то бампер!','Спокійно, шеф!','Не кип’яти мотор!']:['Мем року!','Запиши на відео!','Далі буде!']))}},500+i*450+Math.random()*300)})}
$('emoBtn').onclick=e=>{e.stopPropagation();$('emoBar').classList.toggle('hide');$('emoBar').classList.remove('pulse');SFX.click()};
$('emoBar').onclick=e=>{const b=e.target.closest('button');if(b){e.stopPropagation();playerEmote(b.textContent)}};
let emoOfferT=0;function emoOffer(){const b=$('emoBar');b.classList.remove('hide');b.classList.add('pulse');clearTimeout(emoOfferT);emoOfferT=setTimeout(()=>b.classList.add('hide'),3000)}
// ghost: in a last-man-standing derby the knocked-out player floats on as a see-through car and can give the living a small shove
function ghostOk(){return G&&G.mode==='derby'&&!G.resp&&!G.tut&&!G.auto&&!(typeof NET!=='undefined'&&NET.role)}
const ghostM=new THREE.MeshBasicMaterial({color:0x9fd4ff,transparent:true,opacity:.3,depthWrite:false});
function ghostStart(){const p=G.player;const g=p.g.clone(true);g.traverse(o=>{if(o.isMesh||o.isSprite){if(o.isSprite||o.parent===g||o.material===SHADOWM||o.material===OUTLINEM){o.visible=false;return}o.material=ghostM;o.castShadow=false;o.receiveShadow=false}});g.visible=true;g.scale.setScalar(1);
  const gl=new THREE.Sprite(glowMat(0x5a9ad8));gl.material.opacity=.35;gl.scale.setScalar(3.4);gl.position.y=.6;g.add(gl);scene.add(g);
  inp.buffer=0;inp.abil=false;
  const edge=isZ(G.map)?zHalf(G.map)*MP.k-1:14;
  const x=clamp(p.x,-edge,edge),z=clamp(p.z,-edge,edge);G.ghost={g,x,z,vx:0,vz:0,a:p.a,cd:0,t:0};g.position.set(x,1.4,z);
  $('dashTxt').textContent='👻 ДУХ';$('hpWrap').classList.add('hide');$('ghostBtn').classList.remove('hide');flash('👻 Ти привид! Штовхай живих',1.8,true);tone(500,.5,'sine',.05,900)}
function ghostStep(dt,live){const h=G.ghost;h.t+=dt;h.cd-=dt;const ix=inp.x+((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)),iz=inp.z+((keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)),mg=Math.min(1,Math.hypot(ix,iz));
  if(mg>.12){h.vx+=ix/Math.max(1,Math.hypot(ix,iz))*26*mg*dt;h.vz+=iz/Math.max(1,Math.hypot(ix,iz))*26*mg*dt;h.a+=wrap(Math.atan2(ix,iz)-h.a)*Math.min(1,dt*6)}
  const k=Math.exp(-2.2*dt);h.vx*=k;h.vz*=k;const sp=Math.hypot(h.vx,h.vz);if(sp>12){h.vx*=12/sp;h.vz*=12/sp}const limit=isZ(G.map)?zHalf(G.map)*MP.k:40;
  h.x=clamp(h.x+h.vx*dt,-limit,limit);h.z=clamp(h.z+h.vz*dt,-limit,limit);
  h.g.position.set(h.x,1.3+Math.sin(h.t*2.4)*.25,h.z);h.g.rotation.set(Math.sin(h.t*1.7)*.08,h.a,Math.sin(h.t*2.1)*.08);
  if(!live)return;
  // ram: a short-range shove (weaker than a real dash) with its own cooldown; brushing a car nudges it a little
  const dash=inp.dash&&h.cd<=0;if(dash){h.cd=2.4;h.vx+=Math.sin(h.a)*9;h.vz+=Math.cos(h.a)*9;tone(300,.25,'sine',.05,700);for(let i=0;i<6;i++)puff(h.x,1,h.z,.8)}
  for(const c of G.cars){if(!c.alive||c.falling||c.player)continue;const dx=c.x-h.x,dz=c.z-h.z,d=Math.hypot(dx,dz)||1;
    if(dash&&d<4){const j=7/Math.sqrt(c.m);c.vx+=dx/d*j;c.vz+=dz/d*j;c.hitT=.3;c.hitBy=G.player;c.hitAt=G.T;if(Math.random()<.5)emote(c,pick(['😱','👻','😵']))}
    else if(d<2.2){const j=3*dt/Math.sqrt(c.m);c.vx+=dx/d*j*6;c.vz+=dz/d*j*6}}}
$('ghostBtn').onclick=e=>{e.stopPropagation();SFX.click();if(G&&G.state!=='end')finish(false)};
function setTiny(c,on){if(!!c.tiny===on)return;if(on&&c.giant)setGiant(c,false);c.tiny=on;const k=on?.62:1/.62;c.hw*=k;c.hl*=k;c.m=on?c.spec.m*.55:c.spec.m;c.I=c.m*((2*c.hw)**2+(2*c.hl)**2)/12;c.gs=on?.62:1}
// One active anomaly per arena. The HUD uses simulation time, including the warning.
const ANOM={
 blackout:['🌑 Темрява','Світло згасло! Фари й габарити увімкнено','Хто вимкнув світло?!'],
 ducks:['🦆 Качкозлива','З неба падають гумові качки','Кря!'],
 tiny:['🐜 Мікромобілі','Усі машини зменшились','Де мої колеса?!'],
 magnet:['🧲 Магніт','Усіх тягне до центру','Тримайтеся!'],
 pinata:['🪅 Піньята','Розбий її за 30 монет','Цукерки мої!'],
 ufo:['🛸 НЛО','Прибульці викрадають лідера','Мене не беріть!'],
 popcorn:['🍿 Попкорн','Три стрибки для всіх машин','Я кукурудза!'],
 bubbles:['🫧 Бульбашки','Лусни бульбашку й отримай щит','Мило в очах!'],
 disco:['🪩 Диско-турбо','На кольорових плитках — турбо','Газуй у ритм!'],
 gold:['🪙 Золотий дощ','Лови монети, поки не зникли','Я багатий!']
};
function nextAnomaly(){
 if(G.onlyBlackout82)return 'blackout';
 const count=G.cars.filter(c=>c.alive&&!c.falling).length;
 const options=Object.keys(ANOM).filter(k=>k!==G.lastAnomaly&&(k!=='ufo'||count>=3));
 return Object.hasOwn(ANOM,window.__ev)?window.__ev:pick(options)
}
function anomalyHUD(){
 const el=$('anomaly'),q=G.evq,e=G.ev,warn=q?.kind;
 const msg=warn?'⚠ Аномалія через '+Math.max(1,Math.ceil(q.at-G.T))+' с · '+ANOM[warn][0]:
   e&&!e.done?ANOM[e.kind][0]+' · '+Math.max(1,Math.ceil(e.dur-e.t))+' с':'';
 if(msg){
   const ratio=warn?(q.at-G.T)/3:1-e.t/e.dur;
   const value=clamp(ratio,0,1).toFixed(2);
   if(el.dataset.left!==value){el.dataset.left=value;el.style.setProperty?.('--left',value)}
 }
 if(el.textContent!==msg){el.textContent=msg;el.classList.toggle('warn',!!warn);el.hidden=!msg}
}
function anomalySpot(){
 // On large maps favour nearby lanes so the player sees the event too.
 const p=G.player;
 if(isZ(G.map)&&p?.alive&&!p.falling)for(let i=0;i<10;i++){
   const a=rnd(0,6.29),r=rnd(3,14),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
   if(!zIn(x,z,1.3)&&driveRoom(MP,x,z,null,true)>1.65)return [x,z]
 }
 return randomSpot()
}
function fieldAnomaly(E){
 const pop=E.kind==='popcorn',gold=E.kind==='gold',disco=E.kind==='disco';
 const group=E.group=new THREE.Group();scene.add(group);E.list=[];E.end=()=>scene.remove(group);
 E.dur=pop?8:gold?11:12;
 if(pop){
   E.beat=0;
   for(const c of G.cars){
     const m=new THREE.Mesh(cg('popRing',()=>new THREE.RingGeometry(.87,1,32).rotateX(-Math.PI/2)),cg('popLight',()=>new THREE.MeshBasicMaterial({color:0xffd64b})));
     group.add(m);E.list.push({c,m})
   }
   return
 }
 const n=gold?18:disco?8:11;
 for(let j=0;j<n*4&&E.list.length<n;j++){
   const spot=anomalySpot();if(!spot)continue;const [x,z]=spot;
   if(E.list.some(p=>Math.hypot(x-p.x,z-p.z)<(disco?3.5:1.55)))continue;
   const m=new THREE.Group();group.add(m);m.position.set(x,0,z);
   const add=(geo,mat)=>{const a=new THREE.Mesh(geo,mat);m.add(a);return a};
   if(disco){
     for(let i=0;i<4;i++){
       const tile=add(box(1.33,.055,1.33),cg('beat'+i,()=>new THREE.MeshBasicMaterial({color:[0xff267f,0x24d4fa,0xb66aff,0xffcf2e][i]})));
       tile.position.set(i%2?.71:-.71,.06,i<2?.71:-.71)
     }
   }else if(gold){
     add(cyl(.55,.55,.16,16),cg('rainCoin',()=>std(0xffbf22,{emissive:0x995100}))).rotation.x=Math.PI/2;
     add(box(.14,.66,.2),cg('rainStamp',()=>new THREE.MeshBasicMaterial({color:0xfff4a1})))
   }else{
     add(cg('soapBody',()=>new THREE.SphereGeometry(.87,16,10)),cg('soapBlue',()=>new THREE.MeshBasicMaterial({color:0x56deff,transparent:true,opacity:.35,depthWrite:false})));
     const rim=add(cg('soapRim',()=>new THREE.TorusGeometry(.84,.045,5,28)),cg('soapPink',()=>new THREE.MeshBasicMaterial({color:0xffa4ed})));rim.rotation.x=-1;
     add(cg('soapSpot',()=>new THREE.SphereGeometry(.15,8,6)),cg('soapWhite',()=>new THREE.MeshBasicMaterial({color:0xffffff}))).position.set(-.34,.72,.24)
   }
   E.list.push({x,z,m,delay:E.list.length*(gold?.31:.12),cd:0})
 }
}
function fieldStep(E){
 const t=E.t;
 if(E.kind==='popcorn'){
   const left=1.6+E.beat*2.35-t;
   for(const {m,c} of E.list){
     m.visible=left>0&&left<.85&&c.alive&&!c.falling&&!c.air;
     if(m.visible){m.position.set(c.x,c.y+.08,c.z);m.scale.setScalar(1.25+left*1.6)}
     if(left<=0&&c.alive&&!c.falling&&!c.air&&!c.onRamp&&!c.carried&&!c.leaf&&!c.ufo){
       c.air=true;c.y=Math.max(.06,c.y);c.vy=Math.sqrt(2*(G.grav||30)*1.75);
       shockRing(c.x,c.z,6)
     }
   }
   if(left<=0){tone(370+E.beat*100,.17,'sine',.055,1040);E.beat++}
   return
 }
 for(const p of E.list){
   const {x,z,m}=p,u=t-p.delay;
   m.visible=!p.used&&u>=0&&mapEdge(MP.map,MP.k,x,z)>(E.kind==='disco'?1.5:.6);
   if(!m.visible)continue;
   if(E.kind==='gold'){m.position.y=.9+Math.max(0,10-13*u*u)+.18*Math.sin(t*5+x);m.rotation.y=t*4+x}
   else if(E.kind==='bubbles'){m.position.y=1.15+.32*Math.sin(t*3+x);m.scale.setScalar(.94+.08*Math.sin(u*4))}
   else{m.rotation.y=Math.floor(u*2.4)*Math.PI/2;m.scale.setScalar(.94+.06*Math.cos(u*15))}
   if(p.cd>t)continue;
   for(const c of G.cars){
     if(!c.alive||c.falling||c.ufo||c.carried||Math.abs(c.y+1-m.position.y)>1.6||Math.hypot(x-c.x,z-c.z)>c.hw+(E.kind==='disco'?1.16:.57))continue;
     if(E.kind==='disco'){c.boostT=Math.max(c.boostT||0,1.8);p.cd=t+.6}
     else{
       p.used=true;m.visible=false;
       if(E.kind==='bubbles')c.shieldT=Math.max(c.shieldT||0,4);
       else if(c.player&&!G.auto)G.bonus=(G.bonus||0)+1
     }
     if(c.player){if(E.kind==='gold')SFX.coin();else tone(510,.11,'sine',.04,980)}
     sparks(x,z,4);break
   }
 }
}
function evStart(){
  const alive=G.cars.filter(c=>c.alive&&!c.falling),kind=G.evq?.kind||nextAnomaly();
  G.evq=null;G.lastAnomaly=kind;const E=G.ev={kind,t:0};
  const match=G;
  flash(ANOM[kind][1],1.6,true);commAt=G.T;
  for(let i=0;i<3;i++)setTimeout(()=>{if(G===match&&G.ev===E)tone(700+i*180,.12,'square',.035,900+i*180)},i*120);
  const b=pick(alive.filter(c=>!c.player));if(b)setTimeout(()=>{if(G===match&&G.ev===E)say(b,ANOM[kind][2])},700);
  if(kind==='blackout'){blackoutStart82(E);return}
  if(['popcorn','bubbles','disco','gold'].includes(kind)){fieldAnomaly(E);return}
  if(kind==='ducks'){
    E.dur=14;E.list=[];E.wave=0;
    const S=MP;
    E.rain=()=>{E.wave++;for(let i=0;i<(E.wave===1?8:7);i++){const s=anomalySpot();if(!s)continue;const K=PK.duck||PK.ball,{g,b:bb,hc,lr}=buildProp('duck',i);g.position.set(s[0],10,s[1]);S.root.add(g);
      const p={kind:'duck',K,hc,lr,x:s[0],z:s[1],y:9+rnd(0,8),vx:rnd(-1,1),vz:rnd(-1,1),vy:0,r:K.r,m:K.m,g,b:bb,spin:rnd(-3,3),tip:0,hx:s[0],hz:s[1],dead:false,fall:false,rt:0,roll:new THREE.Quaternion(),ev:1};S.props.push(p);E.list.push(p)}};
    E.rain();
    E.end=()=>{for(const p of E.list){p.g.parent&&p.g.parent.remove(p.g);const i=S.props.indexOf(p);if(i>=0)S.props.splice(i,1)}E.list=[]}}
  else if(kind==='pinata'){E.dur=19;const sp=anomalySpot()||[0,0];E.x=sp[0];E.z=sp[1];E.hp=4;E.cd=0;E.sw=0;E.swv=0;E.ax=1;E.az=0;
    const g=new THREE.Group(),pv=new THREE.Group();g.add(pv);const cols=[0xff3b5c,0xffd23f,0x4dc8ff,0x9dff3a,0xff8ac8,0xff8a3d,0xc86bff];
    const core=new THREE.Mesh(new THREE.SphereGeometry(.75,16,12),new THREE.MeshStandardMaterial({color:0xff5ab0,roughness:.7,emissive:0x2a0012}));core.position.y=-1.5;pv.add(core);
    const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.7,.7,0],[-.7,.7,0]];dirs.forEach((d,i)=>{const cn=new THREE.Mesh(new THREE.ConeGeometry(.28,.95,10),new THREE.MeshStandardMaterial({color:cols[i%cols.length],roughness:.6}));const v=new THREE.Vector3(...d).normalize();
      cn.position.set(0,-1.5,0).addScaledVector(v,.95);cn.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v);pv.add(cn);const tf=new THREE.Mesh(box(.1,.35,.02),new THREE.MeshBasicMaterial({color:cols[(i+3)%cols.length]}));tf.position.copy(cn.position).addScaledVector(v,.55);tf.position.y-=.2;pv.add(tf)});
    const rope=new THREE.Mesh(cyl(.03,.03,8,5),MAT.black);rope.position.y=3.3;pv.add(rope);pv.traverse(o=>{if(o.isMesh)o.castShadow=true});g.position.set(E.x,2.8,E.z);scene.add(g);E.g=g;E.pv=pv;
    const ring=new THREE.Mesh(new THREE.RingGeometry(1.4,1.6,32),new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.6,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(E.x,.05,E.z);scene.add(ring);E.ring=ring;
    const prev=MP.seek;E.prev=prev;MP.seek=c=>{if(!E.done&&!E.broke&&G.cars.indexOf(c)%3!==0){const dx=E.x-c.x,dz=E.z-c.z,d=Math.hypot(dx,dz)||1;if(d<16)return [dx/d,dz/d,d<4&&c.dashCd<=0]}return prev?prev(c):null};
    E.end=()=>{scene.remove(g);scene.remove(ring);if(MP)MP.seek=E.prev}}
  else if(kind==='tiny'){E.dur=10;for(const c of G.cars)setTiny(c,true);E.end=()=>{if(G)for(const c of G.cars)setTiny(c,false)}}
  else if(kind==='magnet'){E.dur=6.5;const g=new THREE.Group(),red=new THREE.MeshStandardMaterial({color:0xe8283c,roughness:.4,metalness:.3}),st=new THREE.MeshStandardMaterial({color:0xd8dde6,roughness:.25,metalness:.8});
    const u=new THREE.Mesh(new THREE.TorusGeometry(1.4,.45,10,20,Math.PI),red);g.add(u);for(const sx of [-1.4,1.4]){const a=new THREE.Mesh(box(.9,1.2,.9),red);a.position.set(sx,-.6,0);g.add(a);const t=new THREE.Mesh(box(.92,.5,.92),st);t.position.set(sx,-1.45,0);g.add(t)}
    g.rotation.x=Math.PI;g.position.set(0,7,0);g.scale.setScalar(1.3);scene.add(g);const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({color:0xff4060,transparent:true,opacity:.6,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.06;scene.add(ring);E.g=g;E.ring=ring;
    E.end=()=>{scene.remove(g);scene.remove(ring)}}
  else{E.dur=6;const order=alive.slice().sort((a,b)=>(b.kos||0)-(a.kos||0)||(b.hp/b.maxHp)-(a.hp/a.maxHp)),top=order[0];const tgt=pick(order.filter(c=>(c.kos||0)===(top.kos||0)&&Math.abs(c.hp/c.maxHp-top.hp/top.maxHp)<1e-8));E.c=tgt;E.to=randomSpot()||[0,0];
    const g=new THREE.Group(),hull=new THREE.MeshStandardMaterial({color:0xb8c4d6,roughness:.25,metalness:.85}),dome=new THREE.MeshStandardMaterial({color:0x7af0ff,roughness:.05,metalness:.1,transparent:true,opacity:.7,emissive:0x1a6a7a});
    const d=new THREE.Mesh(new THREE.SphereGeometry(2.4,24,10),hull);d.scale.y=.28;g.add(d);const t=new THREE.Mesh(new THREE.SphereGeometry(1.05,18,10,0,Math.PI*2,0,Math.PI/2),dome);t.position.y=.35;g.add(t);
    const lm=new THREE.MeshBasicMaterial({color:0xffe14d});for(let i=0;i<10;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),lm);const a=i/10*Math.PI*2;l.position.set(Math.cos(a)*2.2,-.05,Math.sin(a)*2.2);g.add(l)}
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.9,2.1,7,20,1,true),new THREE.MeshBasicMaterial({color:0x8affc8,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=-3.6;g.add(beam);E.beam=beam;
    g.position.set(tgt.x+18,14,tgt.z-10);scene.add(g);E.g=g;E.lm=lm;E.end=()=>{scene.remove(g);if(E.c&&E.c.ufo){E.c.ufo=false}}}}
function pinataBreak(E,c,x,z){fireworkBurst(x,z);for(let i=0;i<30;i++){const col=pick([0xff3b5c,0xffd23f,0x4dc8ff,0x9dff3a,0xff8ac8,0xffffff]);spawn(pGeo.cube,trailM[col]||(trailM[col]=new THREE.MeshBasicMaterial({color:col})),x,1.4,z,rnd(-6,6),rnd(3,9),rnd(-6,6),rnd(.9,1.4),{g:-18,s:1.3})}
  if(c.player&&!G.auto){G.bonus=(G.bonus||0)+30;flash('🪅 Піньяту розбито! +30',1.4,true);SFX.coin();buzz(50)}else{flash(`🪅 ${c.name} розбив піньяту!`,1.2,true);emote(c,'😎')}
  for(let i=0;i<3;i++)spawnPick()}
function evStep(dt,live){
  if(!live)return;
  if(G.evq){
    const q=G.evq;
    if(G.T<q.at-3||G.cars.filter(c=>c.alive&&!c.falling).length<2)return;
    if(!q.kind){q.kind=nextAnomaly();q.at=G.T+3}
    if(G.T>=q.at)evStart();
    return
  }
  const E=G.ev;if(!E||E.done)return;E.t+=dt;const T=E.t;
  if(E.group){
    fieldStep(E);
    if((E.kind==='bubbles'||E.kind==='gold')&&E.list.every(p=>p.used))E.dur=T
  }
  if(E.kind==='magnet'){const on=T<E.dur-.5;E.g.position.y=7+Math.sin(T*3)*.3;E.g.rotation.y=T*.8;const q=(T*1.4)%1;E.ring.scale.setScalar(1+(1-q)*14);E.ring.material.opacity=on?.6*q:0;
    if(on&&live)for(const c of G.cars){if(!c.alive||c.falling||c.air)continue;const d=Math.hypot(c.x,c.z)||1,a=Math.min(1,T/.8)*11/Math.sqrt(c.m);c.vx-=c.x/d*a*dt;c.vz-=c.z/d*a*dt}}
  if(E.kind==='ufo'){const c=E.c,g=E.g;g.rotation.y+=dt*2;E.lm.color.setHSL((T*.8)%1,1,.6);
    if(T<1.2){const k=T/1.2;g.position.x+=(c.x-g.position.x)*Math.min(1,dt*5);g.position.z+=(c.z-g.position.z)*Math.min(1,dt*5);g.position.y=14-k*5;E.beam.visible=false}
    else if(T<E.dur-.6&&c.alive&&!c.falling){if(!c.ufo){c.ufo=true;c.air=true;if(c.player){flash('🛸 Тебе викрали!',1.2,true);buzz(40)}else emote(c,'😱');tone(200,1.2,'sine',.05,900)}
      E.beam.visible=true;E.beam.material.opacity=.22+.08*Math.sin(T*12);const u=(T-1.2)/(E.dur-1.8);g.position.x+=(E.to[0]-g.position.x)*Math.min(1,dt*u*2.2);g.position.z+=(E.to[1]-g.position.z)*Math.min(1,dt*u*2.2);g.position.y=9;
      c.x=g.position.x;c.z=g.position.z;c.vx=c.vz=0;c.vy=0;c.y+=(4.6-c.y)*Math.min(1,dt*2.5);c.a+=dt*2.5;c.w=0}
    else{if(c.ufo){c.ufo=false;c.vy=0;E.beam.visible=false}g.position.y+=dt*16;g.position.x+=dt*10}}
  if(E.kind==='pinata'){
    if(!E.broke&&mapEdge(MP.map,MP.k,E.x,E.z)<1.1){
      const spot=anomalySpot();if(!spot){E.end();G.ev=null;G.evq={at:G.T+rnd(16,23)};return}
      [E.x,E.z]=spot;E.g.position.set(E.x,2.8,E.z);E.ring.position.set(E.x,.05,E.z)
    }
    E.cd-=dt;E.swv+=(-E.sw*9)*dt;E.swv*=Math.exp(-1.2*dt);E.sw+=E.swv*dt;E.pv.rotation.set(E.az*E.sw,T*.6,-E.ax*E.sw);E.ring.material.opacity=E.broke?0:.35+.25*Math.sin(T*6);
    const bx=E.x+E.ax*Math.sin(E.sw)*1.5,bz=E.z+E.az*Math.sin(E.sw)*1.5;
    if(!E.broke&&live&&E.cd<=0)for(const c of G.cars){if(!c.alive||c.falling)continue;const dx=bx-c.x,dz=bz-c.z,d=Math.hypot(dx,dz),sp=Math.hypot(c.vx,c.vz);if(d<c.hw+1&&sp>4){E.cd=.45;E.hp--;E.ax=dx/(d||1);E.az=dz/(d||1);E.swv+=sp*.35;c.vx*=.6;c.vz*=.6;
      for(let i=0;i<8;i++){const col=pick([0xff3b5c,0xffd23f,0x4dc8ff,0x9dff3a]);spawn(confGeo,trailM['x'+col]||(trailM['x'+col]=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide})),bx,1.4,bz,rnd(-3,3),rnd(2,5),rnd(-3,3),1,{g:-5})}
      tone(400+E.hp*80,.1,'square',.04,300);if(E.hp<=0){E.broke=c;pinataBreak(E,c,bx,bz)}break}}
    if(E.broke){E.g.position.y+=dt*3;E.pv.visible=false;if(T<E.dur-2)E.t=E.dur-2}else if(T>E.dur-2)E.g.position.y+=dt*6}
  if(E.kind==='ducks'&&E.wave<3&&T>=E.wave*2.7)E.rain();
  if(E.kind==='ducks'&&E.t>E.dur-1.2){const k=Math.max(.01,(E.dur-E.t)/1.2);for(const p of E.list)p.g.scale.setScalar(k)}
  if(T>=E.dur){E.done=true;if(E.end)E.end();G.ev=null;G.evq={at:G.T+(G.onlyBlackout82?rnd(25,36):rnd(16,23))}}}
// chickens: wander between the cars, run from them, burst into feathers when hit; a rare golden one pays coins
function vcGeo(parts){let pos=[],nor=[],col=[];for(const [g0,c,m] of parts){const g=g0.index?g0.toNonIndexed():g0.clone();if(m)g.applyMatrix4(m);const P=g.attributes.position,N=g.attributes.normal,C=new THREE.Color(c);
  for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(N.getX(i),N.getY(i),N.getZ(i));col.push(C.r,C.g,C.b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
const henGeo=()=>cg('henG',()=>{const M=(x,y,z,rx,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,0,0)),new THREE.Vector3(sx||1,sy||1,sz||1));
  return vcGeo([[new THREE.SphereGeometry(.3,12,9),0xf4f0e6,M(0,.42,0,0,1,.9,1.25)],[new THREE.SphereGeometry(.17,10,8),0xf4f0e6,M(0,.72,.28)],[new THREE.ConeGeometry(.07,.16,6),0xf0a020,M(0,.71,.47,Math.PI/2)],
    [new THREE.BoxGeometry(.06,.12,.18),0xe02a2a,M(0,.9,.27)],[new THREE.SphereGeometry(.05,6,5),0xe02a2a,M(0,.6,.4,0,1,1.4,1)],[new THREE.SphereGeometry(.17,8,6),0xe8e2d4,M(0,.55,-.36,-.6,.7,1,.6)],
    [new THREE.CylinderGeometry(.025,.025,.22,5),0xf0a020,M(.1,.11,0)],[new THREE.CylinderGeometry(.025,.025,.22,5),0xf0a020,M(-.1,.11,0)],[new THREE.SphereGeometry(.03,5,4),0x111111,M(.11,.76,.38)],[new THREE.SphereGeometry(.03,5,4),0x111111,M(-.11,.76,.38)]])});
const henM=()=>cg('henM',()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})),henGM=()=>cg('henGM',()=>new THREE.MeshStandardMaterial({vertexColors:true,color:0xffc83a,roughness:.25,metalness:.75,emissive:0x3a2600}));
const featherM=new THREE.MeshBasicMaterial({color:0xfffaf0,side:THREE.DoubleSide}),featherGM=new THREE.MeshBasicMaterial({color:0xffd23f,side:THREE.DoubleSide}),featherGeo=new THREE.PlaneGeometry(.36,.15);
// hens keep to the yard: map edge, round obstacles and every wall/fence segment block them (pens score the moment a hen is inside)
function henOk(S,x,z){if((S.hens&&henSolid94(S.map,x,z,.32))||mapEdge(S.map,S.k,x,z)<=1.2)return false;if(S.props)for(const p of S.props)if(!p.dead&&(p.kind==='hay'||p.kind==='rbale')&&p.y<1&&Math.hypot(p.x-x,p.z-z)<p.r+.25)return false;for(const o of (S.map!=='toys'&&S.obst?.length>=SPATIAL_MIN102?spatialNear102(S,'obst',x,z,.3):S.obst||[]))if(Math.hypot(o.x-x,o.z-z)<o.r+.3)return false;
  if(S.hens||G.chk)for(const w of (S.walls?.length>=SPATIAL_MIN102?spatialNear102(S,'walls',x,z,.32):S.walls||[])){if(!w.on)continue;const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((x-w.x1)*ux+(z-w.z1)*uz)/L2,0,1);if(Math.hypot(x-w.x1-ux*q,z-w.z1-uz*q)<w.r+.32)return false}return true}
function henSpot(prefer){const S=MP,A=S.hens.area,side=(x,z)=>S.map==='mill'?MSIDE(x,z):Math.sign(x),ok=(x,z)=>{
  if(Math.abs(x)>A[0]||Math.abs(z)>A[1]||henBarnReserve94(S.map,x,z,.7)||mapEdge(S.map,S.k,x,z)<2.2||!henOk(S,x,z)||driveRoom(S,x,z,null,true)<1.1)return false;
  if(S.hens.pens.some(p=>Math.hypot(x-p.gx,z-p.gz)<6.2))return false;
  if(G.chk&&(G.hens||[]).some(h=>!h.dead&&Math.hypot(x-h.x,z-h.z)<1.5))return false;
  return !G.cars.some(c=>c.alive&&Math.hypot(c.x-x,c.z-z)<2.5)};
  for(let n=0;n<100;n++){const x=rnd(-A[0],A[0]),z=rnd(-A[1],A[1]);if((!prefer||side(x,z)===prefer)&&ok(x,z))return [x,z]}
  for(const keep of [true,false])for(let z=-A[1]+1;z<A[1];z+=2)for(let x=-A[0]+1;x<A[0];x+=2)if((!keep||!prefer||side(x,z)===prefer)&&ok(x,z))return [x,z];return null}
function henSpawn(h){const S=MP,live=G.hens||[];let side=0;
  if(G.chk){const bal=live.reduce((n,q)=>q!==h&&!q.dead?n+(S.map==='mill'?MSIDE(q.x,q.z):Math.sign(q.x)):n,0);side=bal?-Math.sign(bal):Math.random()<.5?-1:1}
  const spot=S?.hens?henSpot(side):null;if(G.chk&&!spot){h.dead=true;h.home=null;h.rT=.5;h.g.visible=false;return}
  const s=spot||randomSpot()||[rnd(-8,8),rnd(-8,8)];h.x=s[0];h.z=s[1];h.a=rnd(0,6);h.vx=h.vz=h.kick=0;h.dead=false;h.tx=h.x;h.tz=h.z;h.wT=0;h.penned=-1;h.guide=null;h.guideAt=-99;
  h.gold=Math.random()<.14&&(!G.chk||!live.some(q=>q!==h&&q.gold&&!q.dead));for(const o of h.r.meshes)o.material=h.gold?henGM():henM();h.g.position.set(h.x,0,h.z);h.g.visible=true;h.home=null;h.g.scale.setScalar(.01);h.born=0}
// articulated hen: body with breast and layered tail, head on a neck pivot (comb, wattles, beak, eyes), two wings on shoulder hinges, two legs with toes.
// four breeds (white, brown, black, speckled); vertex colours keep every part one draw call
const HENBR=[{b:0xeeeae0,t:0xe2ddd0,w:0xe6e1d4,n:0xf2eee6},{b:0xa8582c,t:0x2a2420,w:0x8a4422,n:0xc8783a},{b:0x2a2a30,t:0x1a1e26,w:0x30323a,n:0x34343c},{b:0xb8b2a6,t:0x4a4640,w:0x9a948a,n:0xd0cabe,sp:1}];
// Small closed feather volume; reused by every hen, no extra runtime mesh.
const henFeather108=()=>cg('henFeather108',()=>{
 const g=new THREE.BufferGeometry(),pts=[0,0,.115,0,.04,.055,0,.04,-.07,0,0,-.145,0,-.04,-.07,0,-.04,.055,.016,0,-.02,-.016,0,-.02],ix=[];
 for(let i=0;i<6;i++)ix.push(i,6,(i+1)%6,i,(i+1)%6,7);
 g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();return g
});
function henParts(br){const B=HENBR[br],M=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(sx||1,sy||1,sz||1));
  const sph=(r,a,b)=>new THREE.SphereGeometry(r,a||12,b||9);
  const body=[[sph(.3),B.b,M(0,.46,-.02,0,0,0,1,.86,1.22)],[sph(.22),B.n,M(0,.5,.17,0,0,0,1,1.05,1)],[sph(.18,10,8),B.b,M(0,.42,-.24,0,0,0,1,.9,1)],[sph(.13,10,8),B.n,M(0,.68,.24,-.4,0,0,1,1.4,1)]];
  for(const [rx,ry,s] of [[-1.05,0,1],[-.8,.32,.85],[-.8,-.32,.85],[-1.3,.16,.8],[-1.3,-.16,.8]])body.push([sph(.16,8,6),B.t,M(Math.sin(ry)*.12,.7+s*.05,-.36,rx,ry,0,.35,1.6*s,.75)]);
  if(B.sp){const spot=cg('henSpot108',()=>new THREE.CircleGeometry(.05,7).scale(1,.66,1));
    // Pigment patches on the plumage, not dozens of floating mini-spheres.
    // Preserve the same random call count, and thus the match random stream.
    for(let k=0;k<34;k++){const v=new THREE.Vector3(rnd(-1,1),rnd(-.3,1),rnd(-1,1)).normalize(),n=new THREE.Vector3(v.x/.3,v.y/.258,v.z/.366).normalize();
      const at=new THREE.Vector3(v.x*.3*1.012,.46+v.y*.258*1.012,-.02+v.z*.366*1.012);
      body.push([spot,k%3?0x49443e:0x32302c,new THREE.Matrix4().compose(at,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),n),new THREE.Vector3(1,1,1))])}}

  const head=[[sph(.14,12,9),B.n,M(0,.08,.06)],[new THREE.ConeGeometry(.055,.15,6),0xe0a028,M(0,.06,.22,Math.PI/2)],
    [sph(.05,6,5),0xd82a24,M(0,.24,.12,0,0,0,.6,1.2,1)],[sph(.055,6,5),0xd82a24,M(0,.25,.04,0,0,0,.6,1.4,1)],[sph(.045,6,5),0xd82a24,M(0,.22,-.04,0,0,0,.6,1.2,1)],
    [sph(.04,6,5),0xd82a24,M(.025,-.03,.17,0,0,0,.7,1.5,.7)],[sph(.04,6,5),0xd82a24,M(-.025,-.03,.17,0,0,0,.7,1.5,.7)],
    [sph(.026,6,5),0x111111,M(.115,.11,.12)],[sph(.026,6,5),0x111111,M(-.115,.11,.12)],[sph(.01,4,3),0xffffff,M(.135,.12,.13)],[sph(.01,4,3),0xffffff,M(-.135,.12,.13)]];
  const wing=[[sph(.2,10,7),B.w,M(0,-.08,-.14,0,0,0,.28,.75,1.25)],[sph(.12,8,5),B.t,M(0,-.12,-.36,-.3,0,0,.22,.6,1)]];
  const feather=henFeather108(),light=new THREE.Color(B.w).lerp(new THREE.Color(0xffffff),.11),dark=new THREE.Color(B.w).lerp(new THREE.Color(B.t),.6).multiplyScalar(.86);
  for(const s of [-1,1])for(let i=0;i<3;i++)wing.push([feather,i===1?light:dark,M(s*(.055-i*.007),-.016-i*.051,-.13-i*.062,-.14-i*.13,0,0,1,.90,.94)]);

  const leg=[[new THREE.CylinderGeometry(.075,.05,.14,7),B.b,M(0,-.02,0)],[new THREE.CylinderGeometry(.022,.022,.24,5),0xe0a028,M(0,-.16,0)]];
  for(const a of [-.5,0,.5])leg.push([new THREE.BoxGeometry(.025,.02,.14),0xe0a028,M(Math.sin(a)*.05,-.28,Math.cos(a)*.06,0,a,0)]);leg.push([new THREE.BoxGeometry(.022,.02,.08),0xe0a028,M(0,-.28,-.05)]);
  return {body:vcGeo(body),head:vcGeo(head),wing:vcGeo(wing),leg:vcGeo(leg)}}
const henGeoB=br=>cg('henR'+br,()=>henParts(br));
function henRig(br){const P=henGeoB(br),m=henM(),root=new THREE.Group(),meshes=[];const add=(geo,par,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);par.add(o);meshes.push(o);return o};
  const body=add(P.body,root,0,0,0);body.castShadow=true;const hd=new THREE.Group();hd.position.set(0,.72,.26);root.add(hd);add(P.head,hd,0,0,0);
  const wl=new THREE.Group(),wr=new THREE.Group();wl.position.set(-.27,.6,.06);wr.position.set(.27,.6,.06);root.add(wl,wr);add(P.wing,wl,0,0,0);add(P.wing,wr,0,0,0);
  const ll=new THREE.Group(),lr=new THREE.Group();ll.position.set(-.1,.3,0);lr.position.set(.1,.3,0);root.add(ll,lr);add(P.leg,ll,0,0,0);add(P.leg,lr,0,0,0);
  return {root,hd,wl,wr,ll,lr,meshes,body}}
function hensInit(){G.hens=[];const n=G.chk?12:MP.map==='beach'||MP.map==='crater'?4:5;for(let i=0;i<n;i++){const g=new THREE.Group(),r=henRig(i%HENBR.length);g.add(r.root);g.scale.setScalar(1.5);scene.add(g);const h={g,b:r.body,r,t:rnd(0,9),ph:0};henSpawn(h);G.hens.push(h)}}
const SFXH={cluck(far){const k=far?.35:1;for(let i=0;i<3;i++)setTimeout(()=>tone(rnd(700,900),.07,'square',.035*k,rnd(1000,1300)),i*90);setTimeout(()=>tone(1100,.22,'sawtooth',.03*k,600),300)}};
function hensStep(dt,live){const S=MP;for(const h of G.hens){h.t+=dt;
  if(h.dead){h.rT-=dt;if(h.home){const q=h.home;q.t+=dt;const u=Math.min(1,q.t/.8),R=h.r;h.x=q.x0+(q.x1-q.x0)*u;h.z=q.z0+(q.z1-q.z0)*u;h.ph+=dt*19;
      // the caught hen trots happily into its coop, flapping, and disappears through the door
      h.g.position.set(h.x,Math.abs(Math.sin(u*Math.PI*3))*.35,h.z);h.g.rotation.set(0,Math.atan2(q.x1-q.x0,q.z1-q.z0),0);R.ll.rotation.x=Math.sin(h.ph)*.9;R.lr.rotation.x=-Math.sin(h.ph)*.9;R.wl.rotation.z=-.4-Math.abs(Math.sin(h.t*24));R.wr.rotation.z=.4+Math.abs(Math.sin(h.t*24));h.t+=dt;
      if(u>.85)h.g.scale.setScalar(1.5*Math.max(.01,(1-u)/.15));if(u>=1){h.home=null;h.g.visible=false}}if(h.rT<=0)henSpawn(h);continue}
  const hx0=h.x,hz0=h.z;let guide=null;
  if(h.born<1){h.born=Math.min(1,h.born+dt*3);h.g.scale.setScalar(1.5*h.born)}
  // nearest moving car: run from it
  let fx=0,fz=0,scare=0;for(const c of G.cars){if(!c.alive||c.falling||c.air)continue;const dx=h.x-c.x,dz=h.z-c.z,d=Math.hypot(dx,dz)||1,sp=Math.hypot(c.vx,c.vz);
    if(d<c.hw+.45&&sp>2.5&&live){if(G.chk){if(henOk(S,h.x+dx/d*.5,h.z+dz/d*.5)){h.x+=dx/d*.5;h.z+=dz/d*.5}h.kick=.5;h.kx=dx/d*Math.min(9,sp);h.kz=dz/d*Math.min(9,sp);if(Math.random()<.3)SFXH.cluck(true)}else{henHit(h,c,sp);break}}
    if(d<4.5&&sp>1.5){const w=(4.5-d)/4.5;fx+=dx/d*w;fz+=dz/d*w;if(w>scare)guide=c;scare=Math.max(scare,w)}}
  if(h.dead)continue;
  if(G.chk&&live&&guide){h.guide=guide;h.guideAt=G.T}
  // in the hens mode a scared hen veers away from fences and walls instead of cowering in a corner
  if(G.chk&&scare>0)for(const w of (S.walls?.length>=SPATIAL_MIN102?spatialNear102(S,'walls',h.x,h.z,2.2):S.walls||[])){if(!w.on)continue;const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((h.x-w.x1)*ux+(h.z-w.z1)*uz)/L2,0,1),ex=h.x-w.x1-ux*q,ez=h.z-w.z1-uz*q,d=Math.hypot(ex,ez)||1,k=w.r+2.2-d;if(k>0){fx+=ex/d*k*.6;fz+=ez/d*k*.6}}
  let vx,vz;if(h.kick>0){h.kick-=dt;vx=h.kx;vz=h.kz}else if(scare>0){const l=Math.hypot(fx,fz)||1;vx=fx/l*(G.chk?4.6:5.5);vz=fz/l*(G.chk?4.6:5.5);if(Math.random()<dt*2)SFXH.cluck(!G.player||Math.hypot(G.player.x-h.x,G.player.z-h.z)>12)}
  else{h.wT-=dt;let gp=null;if(G.chk&&G.pens)for(const P of G.pens)if(P.gx!=null&&(h.x-P.gx)*P.s<.5&&Math.hypot(h.x-P.gx,h.z-P.gz)<4.2){gp=P;break}
    // a hen that wanders up to an open gate smells the grain in the coop and trots in
    if(gp){h.tx=gp.hx;h.tz=gp.hz;h.wT=.5}else if(h.wT<=0){h.wT=rnd(1.5,4);const a=rnd(0,6),r=rnd(1.5,4);h.tx=h.x+Math.sin(a)*r;h.tz=h.z+Math.cos(a)*r}const [tx94,tz94]=barn94HerdTarget(S,h,h.tx,h.tz);const dx=tx94-h.x,dz=tz94-h.z,d=Math.hypot(dx,dz),sp=gp?2.2:1.3;vx=d>.3?dx/d*sp:0;vz=d>.3?dz/d*sp:0}
  const nx=h.x+vx*dt,nz=h.z+vz*dt;if(henOk(S,nx,nz)){h.x=nx;h.z=nz}else if(henOk(S,nx,h.z)){h.x=nx}else if(henOk(S,h.x,nz)){h.z=nz}else{h.wT=0;h.tx=h.x-vx;h.tz=h.z-vz}
  if(mapEdge(S.map,S.k,h.x,h.z)<0){h.dead=true;h.rT=G.chk?2:6;h.g.visible=false;continue}
  if(G.chk&&live)for(const P of G.pens){if(P.gx==null)continue;const a=(hx0-P.gx)*P.s,b=(h.x-P.gx)*P.s;
    if(a<=0&&b>0){const u=-a/(b-a),gateZ=hz0+(h.z-hz0)*u;if(Math.abs(gateZ-P.gz)<HENGATE-.25)h.penned=P.t}
    if(b<=0&&h.penned===P.t)h.penned=-1}
  if(G.chk&&live)for(const P of G.pens)if(P.rect?h.penned===P.t&&h.x>P.rect[0]&&h.x<P.rect[1]&&h.z>P.rect[2]&&h.z<P.rect[3]:Math.hypot(h.x-P.x,h.z-P.z)<P.r-.3){const pts=h.gold?3:1;G.hsc[P.t]+=pts;h.dead=true;h.rT=1.8;if(P.gx!=null)h.home={t:0,x0:h.x,z0:h.z,x1:P.x+P.s*.2,z1:P.z+.7};else h.g.visible=false;penScore(P,pts,h);if(G.hOver){G.hFinish();return}break}
  const mv=Math.hypot(vx,vz);if(mv>.1)h.a+=wrap(Math.atan2(vx,vz)-h.a)*Math.min(1,dt*10);
  // gait: legs swing with a phase that runs with the speed, wings flap when running or knocked, the head bobs while walking and pecks when idle
  const run=mv>3||h.kick>0,walk=mv>.1,R=h.r;h.ph+=dt*(run?19:walk?10:0);const sw=Math.sin(h.ph);
  const hop=run?Math.abs(sw)*.16:walk?Math.abs(sw)*.035:0;R.root.position.y=hop;R.root.rotation.set(run?.25:walk?.08:0,0,walk?sw*.07:0);
  R.ll.rotation.x=walk?sw*(run?.95:.55):0;R.lr.rotation.x=walk?-sw*(run?.95:.55):0;
  const flap=run?.35+Math.abs(Math.sin(h.t*24))*1.0:scare>0?.2:0;h.fl=(h.fl||0)+(flap-(h.fl||0))*Math.min(1,dt*14);R.wl.rotation.z=-.04-h.fl;R.wr.rotation.z=.04+h.fl;
  if(!walk){h.pk=(h.pk||0)-dt;if(h.pk<-2.2)h.pk=rnd(.4,1.2)}const peck=!walk&&scare<=0&&h.pk>0?Math.abs(Math.sin(h.pk*9))*1.1:0;
  R.hd.rotation.set(run?-.35:peck,scare>0&&!walk?Math.sin(h.t*7)*.6:0,0);R.hd.position.z=.26+(walk&&!run?Math.sin(h.ph*2)*.04:0);
  h.g.position.set(h.x,0,h.z);h.g.rotation.set(0,h.a,0)}}
const HENMAPS=['farm','mill','vine'];
function chkInit(){G.hsc=[0,0];G.hOver=false;G.hBlitz=save.hrule==='blitz';G.time=G.hBlitz?45:90;let A,B;const HD=MP.hens;if(HD){A=[HD.pens[0].x,HD.pens[0].z];B=[HD.pens[1].x,HD.pens[1].z]}else if(MP.map==='bridge'){A=[0,-17];B=[0,17]}else if(MP.map==='office'){A=[-20,0];B=[20,0]}else if(MP.map==='lab'){A=[-12,-8.5];B=[12,8.5]}else if(MP.map==='garage'){A=[-20,0];B=[20,-1]}else if(MP.map==='market'){A=[-21,-13];B=[21,14]}else if(MP.map==='build'){A=[-18,-13];B=[18,12]}else if(MP.map==='parking'){A=[-17,-10.8];B=[19.5,11.3]}else{const a=rnd(0,6.28);A=rayPoint(a,4.5,14);B=rayPoint(a+Math.PI,4.5,14)}
  const wood=std(0xb8864a,{roughness:.85}),straw=new THREE.MeshStandardMaterial({color:0xe8c868,roughness:1});
  G.pens=HD?HD.pens.map((P,t)=>{const g=new THREE.Group();// gate marker: team-coloured chevrons on the ground pointing into the pen
      const ch=new THREE.Mesh(cg('henChev',()=>{const sh=new THREE.Shape();sh.moveTo(-.55,-.5);sh.lineTo(0,.1);sh.lineTo(.55,-.5);sh.lineTo(.55,-.1);sh.lineTo(0,.5);sh.lineTo(-.55,-.1);sh.closePath();return new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2)}),new THREE.MeshBasicMaterial({color:TEAMC[t],transparent:true,opacity:.75,depthWrite:false}));
      for(let i=0;i<3;i++){const c=ch.clone();c.position.set(P.gx-P.s*(2.6-i*1.1),.04,P.gz);c.rotation.y=P.s<0?Math.PI/2:-Math.PI/2;c.renderOrder=-1;g.add(c)}
      xAdd(g);return Object.assign({},P,{r:3,t,g})}):[A,B].map(([x,z],t)=>{const r=2.9,g=new THREE.Group();g.position.set(x,0,z);const ring=new THREE.Mesh(new THREE.RingGeometry(r-.25,r,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:TEAMC[t],transparent:true,opacity:.9}));ring.position.y=.06;g.add(ring);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(r-.25,40).rotateX(-Math.PI/2),straw);disc.position.y=.04;disc.receiveShadow=true;g.add(disc);
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2;if(i%7===3||i%7===4)continue;const pst=new THREE.Mesh(box(.12,.7,.12),wood);pst.position.set(Math.sin(a)*r,.35,Math.cos(a)*r);pst.castShadow=true;g.add(pst);
      const a2=(i+1)/14*Math.PI*2;if((i+1)%7===3)continue;const len=2*r*Math.sin(Math.PI/14),rl=new THREE.Mesh(box(.06,.08,len),wood);rl.position.set(Math.sin((a+a2)/2)*r,.5,Math.cos((a+a2)/2)*r);rl.rotation.y=(a+a2)/2+Math.PI/2;g.add(rl)}
    const house=new THREE.Group();const hb=new THREE.Mesh(box(1.1,.8,.9),std(TEAMC[t],{roughness:.6}));hb.position.y=.4;house.add(hb);const rf=new THREE.Mesh(new THREE.ConeGeometry(.85,.55,4),std(0x8a3a2a));rf.position.y=1.07;rf.rotation.y=Math.PI/4;house.add(rf);
    const dr=new THREE.Mesh(box(.32,.42,.02),MAT.black);dr.position.set(0,.25,.46);house.add(dr);house.position.set(0,0,-1.2);house.traverse(o=>{if(o.isMesh)o.castShadow=true});g.add(house);xAdd(g);return {x,z,r,t,g}});
  G.cars.forEach((c,i)=>{c.team=i%2;c.hs=0;c.caught=0;c.hCount=0;if(!c.player){c.col=TEAMC[c.team];c.v.paint.color.setHex(c.col)}
    const rg=new THREE.Mesh(new THREE.RingGeometry(Math.max(c.hw,c.hl)+.2,Math.max(c.hw,c.hl)+.42,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:TEAMC[c.team],transparent:true,opacity:.75}));rg.position.y=.05;c.g.add(rg);
    const b=G.pens[c.team],[sx,sz]=unit(-b.x,-b.z),k=(i/2|0);if(b.gx!=null){place(c,b.gx-b.s*(4+Math.floor(k/2)*6.7),b.gz+(k%2?3.2:-3.2),b.s<0?Math.PI/2:-Math.PI/2);return}place(c,b.x+sx*(3.6+k*1.6)+(k%2?1.8:-1.8),b.z+sz*(3.6+k*1.6),Math.atan2(sx,sz))});
  G.hens=null;
  G.xspawn=c=>{const b=G.pens[c.team];if(b.gx!=null)return [b.gx-b.s*rnd(4,8),b.gz+rnd(-3.5,3.5)];return [b.x+rnd(-3,3)*.0+(-b.x)*.15,b.z+(-b.z)*.15]};
  G.osf=c=>others(c).filter(o=>o.team!==c.team);
  G.xhud=()=>`🐔 <span class="s0">Сині ${G.hsc[0]}</span> : <span class="s1">${G.hsc[1]} Червоні</span>${G.hOver?' · ОТ':''}`;
  G.hFinish=()=>{const [a,b]=G.hsc,p=G.player,res=Math.sign((a-b)*(p.team===0?1:-1));G.time=0;
    xEnd(res>0,a===b?'Нічия':a>b?'Перемога синіх!':'Перемога червоних!',`Очки за курей: ${a} : ${b}`,[[res>0?'Перемога':res===0?'Нічия':'Участь',res>0?60:res===0?25:10],[`Твої кури: ${p.hCount} (очок: ${p.caught})`,p.caught*8],[`Скинуто суперників: ${p.kos}`,p.kos*5]])};
  G.xstep=(dt,live)=>{if(!live)return;G.time-=dt;if(G.time>0)return;
    if(!G.hOver&&G.hsc[0]===G.hsc[1]){G.hOver=true;G.time=20;flash('🐔 Овертайм! Наступна курка вирішує',2,true);return}G.hFinish()};
  // bots: get behind a hen (on the far side from their own coop) and drive through it; every third bot hunts rivals instead
  // bots: get behind a hen (on the far side from the point it has to go to) and drive through it; every third bot hunts rivals instead.
  // on a hens map with a river the hen is first driven to the far end of a bridge, and cars route themselves over bridges (S.hens.nav / .hp)
  const HN=MP.hens&&MP.hens.nav,HP=MP.hens&&MP.hens.hp;
  G.xai=(c,os,ai)=>{const idx=G.cars.indexOf(c),P=G.pens[c.team];const go=(tx,tz,k,dash)=>{const pn=penNav(c,tx,tz);if(pn)[tx,tz]=pn;else if(HN)[tx,tz]=HN(c,tx,tz);const l=Math.hypot(tx-c.x,tz-c.z)||1;return [(tx-c.x)/l*k,(tz-c.z)/l*k,dash]};
    if(!G.hOver&&Math.floor(idx/2)%3===1){const o=os[0];if(o&&Math.hypot(o.x-c.x,o.z-c.z)<12){const d=Math.hypot(o.x-c.x,o.z-c.z);ai.target=o;return go(o.x,o.z,1,d<6&&c.dashCd<=0)}}
    const hp=h=>HP?HP(h,P):henHerd(h,P);
    let best=null,bd=1e9;for(const h of G.hens){if(h.dead)continue;const [qx,qz]=hp(h);const d=Math.hypot(h.x-c.x,h.z-c.z)+Math.hypot(h.x-qx,h.z-qz)*.5-(h.gold?6:0)-(c.hTgt===h?3:0)+(G.cars.some(o=>o!==c&&o.team===c.team&&o.alive&&o.hTgt===h)?6:0);if(d<bd){bd=d;best=h}}if(!best)return null;c.hTgt=best;
    const [PX,PZ]=hp(best);let [ux,uz]=unit(best.x-PX,best.z-PZ);
    // the spot behind the hen may be inside a tractor or a fence: swing round to the nearest free side and push it off the obstacle first
    if(!carFree(best.x+ux*2.4,best.z+uz*2.4))for(const a of [.5,-.5,1,-1,1.5,-1.5,2.1,-2.1]){const ca=Math.cos(a),sa=Math.sin(a),vx=ux*ca-uz*sa,vz=ux*sa+uz*ca;if(carFree(best.x+vx*2.4,best.z+vz*2.4)){ux=vx;uz=vz;break}}
    const bx=best.x+ux*2.4,bz=best.z+uz*2.4,db=Math.hypot(bx-c.x,bz-c.z);
    if(db>1.6&&Math.hypot(best.x-c.x,best.z-c.z)<db+.5){const sx=-uz,sz=ux,sd=(c.x-best.x)*sx+(c.z-best.z)*sz>0?1:-1;return go(best.x+ux*1.5+sx*sd*3,best.z+uz*1.5+sz*sd*3,.75,false)}
    // pushing: keep a steady distance behind the hen instead of ramming past it
    const dh=Math.hypot(best.x-c.x,best.z-c.z);if(db>1.6)return go(bx,bz,dh<5?.55:1,false);return go(PX,PZ,clamp((dh-1.6)*.45,.18,.7),false)}}
// where to drive a hen: a pen with a gate is entered from the front, so a hen beside the gate is first pushed out to the approach point
// cars that got into a pen, or behind its fence, leave through the gate / round the corner instead of pushing into the rails
function penNav(c,tx,tz){if(!G.pens)return null;for(const P of G.pens){if(P.gx==null)continue;const [a,b,z0,z1]=P.rect,inR=(x,z,m)=>x>a-m&&x<b+m&&z>z0-m&&z<z1+m;
    if(inR(c.x,c.z,0)){if(inR(tx,tz,0))return null;return Math.abs(c.z-P.gz)<1.6&&(c.x-P.gx)*P.s<1.6?[P.gx-P.s*3,P.gz]:[P.gx+P.s*1.2,P.gz]}
    const beside=(c.x-P.gx)*P.s>-1&&Math.abs(c.z-P.gz)>z1-P.gz-.2&&Math.abs(c.z-P.gz)<z1-P.gz+4;if(beside&&(tx-P.gx)*P.s<0){const sz=Math.sign(c.z-P.gz);return [P.gx-P.s*2.8,P.gz+sz*(z1-P.gz+2.2)]}}return null}
function carFree(x,z){const S=MP;if((S.hens&&henSolid94(S.map,x,z,1.1))||mapEdge(S.map,S.k,x,z)<1.4)return false;for(const o of (S.map!=='toys'&&S.obst?.length>=SPATIAL_MIN102?spatialNear102(S,'obst',x,z,1.1):S.obst||[]))if(Math.hypot(o.x-x,o.z-z)<o.r+1.1)return false;
  for(const w of (S.walls?.length>=SPATIAL_MIN102?spatialNear102(S,'walls',x,z,1.1):S.walls||[])){if(!w.on)continue;const ux=w.x2-w.x1,uz=w.z2-w.z1,L2=ux*ux+uz*uz||1,q=clamp(((x-w.x1)*ux+(z-w.z1)*uz)/L2,0,1);if(Math.hypot(x-w.x1-ux*q,z-w.z1-uz*q)<w.r+1.1)return false}return true}
function henHerd(h,P){if(P.gx==null)return [P.x,P.z];const front=(h.x-P.gx)*-P.s,lat=Math.abs(h.z-P.gz),zh=P.rect[3]-P.gz;if(front<.2&&lat>zh-.3)return [P.gx-P.s*2.6,P.gz+Math.sign(h.z-P.gz)*(zh+2.4)];if(front<.2||lat<1.3+front*.45)return [P.hx,P.hz];return [P.gx-P.s*Math.max(2.6,Math.min(6,front*.7)),P.gz]}
function penScore(P,pts,h){const k=h.guide;if(k&&k.team===P.t&&G.T-h.guideAt<6){k.caught+=pts;k.hCount++;k.hs=k.caught}
  for(let i=0;i<10;i++)spawn(featherGeo,featherM,P.x,.8,P.z,rnd(-2,2),rnd(3,5),rnd(-2,2),1.2,{g:-4});confetti(P.x,P.z,TEAMC[P.t]);
  if(k)memeAction(k,'henscore',.8);else if(G.player&&Math.hypot(G.player.x-P.x,G.player.z-P.z)<13)memeAction(G.player,'henscore',.6);
  const me=G.player&&P.t===G.player.team;SFXH.cluck(!me);if(me){SFX.coin();flash(`🐔 +${pts} у курник!${h.gold?' Золота!':''}`,.8,true)}else feed(`Червоні загнали курку (${G.hsc[1]})`);
  comm(me?pick(['Курка вдома!','Ще одна в курнику!','Пастух року!']):pick(['Червоні не дрімають!','Ще курка суперникам!']))}
function henHit(h,c,sp){h.dead=true;h.rT=8;h.g.visible=false;const near=c.player||(G.player&&Math.hypot(G.player.x-h.x,G.player.z-h.z)<14);SFXH.cluck(!near);
  for(let i=0;i<(h.gold?22:16);i++)spawn(featherGeo,h.gold?featherGM:featherM,h.x,.6,h.z,c.vx*.25+rnd(-3,3),rnd(2.5,6),c.vz*.25+rnd(-3,3),rnd(1.2,2),{g:-4});
  if(h.gold){for(let i=0;i<10;i++)spawn(pGeo.cube,pMat.spark,h.x,.8,h.z,rnd(-5,5),rnd(4,8),rnd(-5,5),rnd(.4,.8));if(c.player&&!G.auto){G.bonus=(G.bonus||0)+25;flash('🐔✨ Золота курка! +25',1.2,true);SFX.coin();buzz(30)}}
  else if(c.player&&!G.auto){if(Math.random()<.3)flash(pick(['🐔 Кудах!','🐔 Бідна курка!','🐔 Пір\'я летить!']),.7,true);const o=G.cars.find(q=>!q.player&&q.alive&&Math.hypot(q.x-h.x,q.z-h.z)<12);if(o&&Math.random()<.3)say(o,pick(['Не чіпай курку!','Курку за що?!','Ха, пір\'я!']))}}
