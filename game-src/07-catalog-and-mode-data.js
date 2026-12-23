const passengerCars=[
 ['Compact','light',0x398ae1,37,8.1,'Коротка база для різких розворотів на тісних вулицях.'],
 ['Coupe','medium',0x254aba,34,6.6,'Дводверне купе зі швидким стартом.'],
 ['Hatchback','light',0xffbe24,36,7.7,'Маневрений хетчбек для міських погонь.'],
 ['Minivan','heavy',0xbb3040,27,5.1,'Довга база та висока маса для силової гри.'],
 ['Offroad','heavy',0x739449,29,5.7,'Короткий позашляховик на великих колесах.'],
 ['Pickup','heavy',0x367855,26,4.9,'Важкий пікап з відкритим кузовом для таранів.'],
 ['Sedan','medium',0xf3a419,32,6.4,'Седан із плавним розгоном і передбачуваним керуванням.'],
 ['Sport','light',0xdb2035,38,7.3,'Низький спорткар із різким прискоренням.'],
 ['SUV','heavy',0x343a48,28,5.3,'Високий кросовер для контактної боротьби.'],
 ['Wagon','medium',0x267bab,31,6.2,'Універсал із довгим кузовом і плавним поворотом.']
];
for(const [n,cls,col,acc,turn,d] of passengerCars)CARS.push({id:'gp_'+n.toLowerCase(),n,cls,col,t:{acc,turn},d,price:0,builtIn:true,passenger:true,fresh:true});
const passengerCache=new Map();
// passenger-v1 only: half-open triangle ranges of the baked window-height
// shelf, dummy seats and wheel, replaced by the full-depth cockpit.
const cabinProxyFaces={
compact:[3896, 4030, 4240, 4250, 4268, 4269, 4275, 4276, 4283, 4284, 4288, 4290, 4296, 4310, 4337, 4348, 4366, 4367, 4373, 4374, 4381, 4382, 4386, 4388, 4394, 4408, 4627, 4631],
coupe:[1497, 1516, 1540, 1543, 3042, 3061, 3085, 3088, 3420, 3536],
hatchback:[3346, 3480, 3658, 3667, 3682, 3684, 3689, 3691, 3698, 3701, 3706, 3707, 3714, 3716, 3720, 3723, 3755, 3764, 3779, 3781, 3786, 3788, 3795, 3798, 3803, 3804, 3811, 3813, 3817, 3820],
minivan:[3860, 3994, 4018, 4036, 4120, 4141, 4225, 4246],
offroad:[3222, 3356, 3934, 3936, 3942, 3944, 3961, 3962, 3963, 3965, 3972, 3973, 3977, 3982, 3997, 4010, 4016, 4018, 4035, 4036, 4037, 4039, 4046, 4047, 4051, 4056, 4071, 4082],
pickup:[3821, 3838, 3854, 3856, 3908, 3925, 3941, 3943, 3962, 4096],
sedan:[3666, 3669, 3670, 3676, 3679, 3680, 3705, 3816, 3856, 3859, 3860, 3866, 3869, 3870, 3895, 3920, 4310, 4316],
sport:[2538, 2541, 2545, 2556, 2576, 2579, 2583, 2594, 3220, 3300],
suv:[4212, 4243, 4275, 4276, 4338, 4369, 4401, 4402, 4403, 4537],
wagon:[3620, 3754, 3900, 3914, 3931, 3933, 3938, 3940, 3948, 3951, 3985, 3999, 4016, 4018, 4023, 4025, 4033, 4036],
};
function passengerMesh(key){
 if(passengerCache.has(key))return passengerCache.get(key);
 const src=PASSENGER[key],bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const geo=src.parts.map(({v,i},part)=>{
  const data=new DataView(bytes(v).buffer),count=data.byteLength/13,g=new THREE.BufferGeometry();
  const p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2);
  for(let j=0;j<count;j++){
   const off=j*13;
   for(let a=0;a<3;a++){p[j*3+a]=data.getInt16(off+a*2,true)/10000;n[j*3+a]=data.getInt8(off+6+a)/127}
   for(let a=0;a<2;a++)uv[j*2+a]=data.getUint16(off+9+a*2,true)/65535
  }
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));let indices=new Uint16Array(bytes(i).buffer);
  if(part===0){
    const mask=cabinProxyFaces[key],keep=new Uint8Array(indices.length/3).fill(1);
    for(let n=0;n<mask.length;n+=2)keep.fill(0,mask[n],mask[n+1]);
    indices=indices.filter((_,k)=>keep[Math.floor(k/3)])
  }
  g.setIndex(new THREE.BufferAttribute(indices,1));return g
 });
 const texture=data=>{
  const t=new THREE.TextureLoader().load('data:image/webp;base64,'+data,undefined,undefined,()=>{t.gpFailed=true});
  t.encoding=THREE.sRGBEncoding;return t
 };
 if(!passengerCache.has('lamps')){
  const tex=texture(PASSENGER.lights);
  passengerCache.set('lamps',new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.35,roughness:.2}))
 }
 const model={...src,geo,tex:texture(src.tex),lamps:passengerCache.get('lamps')};
 passengerCache.set(key,model);return model
}
const isW210=id=>id==='w210'||id==='e55';
const CAR=Object.fromEntries(CARS.map(c=>[c.id,c]));
const PAINTS=[0xffd23f,0xff3b5c,0x4d7cff,0x34d399,0xff8a3d,0xb36bff,0xf4f4f4,0x2b2b36,0x3ee0e0,0xff7bd0];
const MODES={
  derby:{n:'Дербі',em:'💥',price:0,  d:'Виштовхни всіх з арени',btn:'ТАРАН'},
  soccer:{n:'Футбол',em:'⚽',price:250,d:'Забий більше голів за 2 хвилини',btn:'УДАР'},
  bomb:{n:'Бомба',em:'💣',price:250, d:'Передай бомбу, поки не вибухнула',btn:'РИВОК'},
  hill:{n:'Король гори',em:'👑',price:250,d:'Тримайся в зоні сам. 30 очок = перемога',btn:'ТАРАН'},
  stars:{n:'Збери зірки',em:'⭐',price:250,d:'Збирай зірки й вибивай їх з інших. 15 = перемога',btn:'ТАРАН'},
  race:{n:'Гонка',em:'🏁',price:250,d:'3 кола через ворота. Таранити можна!',btn:'ТАРАН'},
  flag:{n:'Прапор',em:'🚩',price:250,d:'Вкради прапор і привези на базу. 3 = перемога',btn:'ТАРАН'},
  zombie:{n:'Зомбі',em:'🧟',price:250,d:'Тікай 60 с. Кого торкнувся зомбі, той теж зомбі',btn:'РИВОК'},
  lava:{n:'Лава',em:'🌋',price:250,d:'Арену заливає лава калюжа за калюжею. Останній живий перемагає',btn:'ТАРАН'},
  hens:{n:'Курячий переполох',em:'🐔',price:250,d:'Ферма, млин або виноградник: заганяй курей у свій курник через ворота. Команда з більшим уловом за 90 с перемагає',btn:'ТАРАН'}};
// weekly challenge: one special rule per calendar week, a win pays a bonus once a week
const WKS=[{id:'lowg',n:'Місячна гравітація',d:'стрибки вдвічі довші'},{id:'giant',n:'Гіганти',d:'усі машинки гігантські весь матч'},{id:'chaos',n:'Хаос',d:'підбирачки падають утричі частіше'},{id:'turbo',n:'Турбо',d:'усі на 30% швидші'}];
const WKN=Math.floor((Date.now()/864e5+3)/7),WK=Object.assign({key:WKS[WKN%WKS.length].id+'-'+WKN},WKS[WKN%WKS.length]);
MODES.weekly={n:'Виклик тижня',em:'🏆',price:0,d:`${WK.n}: ${WK.d}. Перемога = +300 раз на тиждень`,btn:'ТАРАН'};
const RACE_ENABLED=false;
const XMODES=['hill','stars','race','flag','zombie','lava','weekly','hens'],RESPM=['hill','stars','race','flag','zombie','hens'];
const AB={magnet:{n:'МАГНІТ',em:'🧲'},spring:{n:'СТРИБОК',em:'🦘'}};
const NAMES=['Рубі','Блю','Мята','Апельсин','Бузок','Сніжок','Тінь','Турбо','Гвинт','Шина','Ракета','Комета','Бублик','Шторм'];
const specOf=id=>Object.assign({},CLASSES[CAR[id].cls],CAR[id].t||{});

