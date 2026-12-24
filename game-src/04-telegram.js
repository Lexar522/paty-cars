// ================= TELEGRAM =================
const VER='0.9.97.100',VER_D='23.12.2026';document.querySelectorAll('.vno').forEach(e=>e.textContent=`Альфа ${VER} · ${VER_D}`);
addEventListener('error',e=>{try{const v=document.querySelector('.ver');if(v&&!v.dataset.err){v.dataset.err=1;v.textContent='Помилка: '+String(e.message||e).slice(0,90)}}catch(_){}});
const TG=(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData)?Telegram.WebApp:null;
const tgv=v=>{try{return TG.isVersionAtLeast(v)}catch(e){return false}};
if(TG){
  try{TG.ready();TG.expand()}catch(e){}
  if(tgv('6.1'))try{TG.setHeaderColor('#101c2a');TG.setBackgroundColor('#101c2a')}catch(e){}
  if(tgv('7.7'))try{TG.disableVerticalSwipes()}catch(e){}
  if(tgv('8.0')&&/^(android|ios)$/.test(TG.platform))try{TG.requestFullscreen()}catch(e){}
}
if(!window.THREE){$('load').textContent='Не вдалося завантажити 3D. Перевір інтернет.';return}

