// ================= CATALOG =================
const CLASSES={
  light: {n:'Легкий', m:1.24, acc:37.5,turn:7.6,grip:7.0,drag:2.3,dash:22.5,cd:.95,hp:106},
  medium:{n:'Середній',m:1.52,acc:31.5,turn:6.4,grip:6.6,drag:2.2,dash:19,cd:1.4,hp:115},
  heavy: {n:'Важкий', m:2.0, acc:26.5,turn:4.9,grip:7.0,drag:2.1,dash:17,cd:2.05,hp:130}};
const CARS=[
  {id:'bolt',   n:'911 Carrera',cls:'light', price:0,   col:0xdd9817,d:'Porsche 911 Carrera серії 992. Легке купе із заднім двигуном. Швидке й вертке.'},
  {id:'cube',   n:'Golf II GTI',    cls:'medium',price:700, col:0x821111,d:'Volkswagen Golf II GTI. Тридверний хетчбек зі збалансованими швидкістю й масою.'},
  {id:'storm',  n:'Mustang GT500',  cls:'medium',price:1000, col:0x327cac,d:'Ford Mustang Shelby GT500 (S550) з компресорним V8 об’ємом 5,2 л і карбоновим антикрилом. Найсильніший таран серед машин середнього класу.',t:{dash:20.5,m:1.62}},
  {id:'magnet', n:'Wrangler TJ',   cls:'medium',price:1600,col:0x465137,d:'Jeep Wrangler TJ. Магнітне поле притягує суперників до машини.',t:{ab:'magnet',abCd:6,m:1.62}},
  {id:'dozer',  n:'F-150 Raptor',cls:'heavy', price:1500,col:0x9c3d12,d:'Ford F-150 Raptor. Важкий пікап, який складно зрушити з місця.'},
  {id:'gt',     n:'F40',   cls:'light', price:1900,col:0xac0909,d:'Ferrari F40. Низький суперкар із двигуном за сидіннями. Найвища швидкість у грі.',t:{acc:40,dash:22.5,m:1.2,hp:100},fb:{hw:.92,hl:1.5,top:.96,y:.22,h:.3,w:[[.78,.92,.34,.32,1],[.8,-.92,.36,.36,0]]}},
  {id:'rod',    n:'Ford ’32',  cls:'medium',price:1700,col:0x701516,d:'Купе Ford 1932 року. Хот-род із потужним ривком і сильним тараном.',t:{dash:20,m:1.55,acc:31.5},fb:{hw:.98,hl:1.55,top:1.4,y:.36,h:.56,w:[[.74,1.05,.32,.24,1],[.8,-.85,.46,.46,0]]}},
  {id:'van',    n:'T1 Samba',cls:'heavy',price:1200,col:0x287676,d:'Volkswagen T1 Samba. Високий і важкий мікроавтобус, добре таранить.',t:{acc:26,turn:5.1,m:1.95},fb:{hw:.9,hl:1.52,top:1.95,y:.3,h:.74,w:[[.76,.95,.38,.32,1],[.76,-.9,.38,.32,0]]}},
  {id:'w210',n:'W210',cls:'medium',price:700,col:0x26314f,builtIn:true,
   d:'Класичний седан з чотирма круглими фарами. Добре тримає дорогу й витримує сильні удари.',t:{m:1.62,grip:7.3,acc:30,turn:6.1,hp:120}},
  {id:'e55',n:'E55 AMG',cls:'medium',price:2100,col:0x9ca6b2,builtIn:true,
   d:'Спортивна W210 з V8. Швидкий старт і потужний ривок, але повільніше входить у поворот.',t:{m:1.67,acc:34.5,turn:5.8,grip:7.6,dash:21,cd:1.55,hp:120}},
  {id:'monster',n:'F-250',   cls:'heavy', price:2200,col:0x1d345d,d:'Ford F-250 з піднятою підвіскою. Найважча й найширша машина в гаражі.',t:{m:2.0,acc:25.5,turn:4.7}}];
