/* =====================================================================
   UPDATE MATIX: the minimum-version page (Android and Apple apps only, not the website).
   At launch this reads /config/minVersion from Firebase and compares it with this app's
   build number (versionCode on Android, CURRENT_PROJECT_VERSION on Apple; js/matix-version.js).
     - empty, missing, 0 or not a number      nobody is blocked
     - 38                                     builds below 38 must update, on both platforms
     - {"android":38,"apple":37}              one number per platform (for when one store is slower)
   Apple only, the same idea as Google Play's in-app updates (Android has the real thing, MatixUpdate.kt):
   add "appleLatest" (newest build in the App Store) and "applePriority" (0 to 5) to the same value:
     {"android":38,"apple":37,"appleLatest":39,"applePriority":2}
     - priority 4 or 5                        full-screen "update available" page at each launch, with Not now
     - priority 0 to 3 (or none)              small card when nothing else is open, once a day at most
   Neither blocks anybody; only the minimum does.
   If the read fails, is slow or there is no network, the app opens as normal.
   Loaded in <head> and needs nothing else from the app, so it still works if a later script is broken.
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
var DB='https://matix-1d538-default-rtdb.firebaseio.com';
var PLAY='https://play.google.com/store/apps/details?id=com.matixmathclubappandroid.app';
var SITE='https://www.matixthemathclub.com/';
var WAIT=8000,AGAIN=6*3600*1000;
var last=0,busy=false,offered=false;

var L={
  ar:{h:'حدّث Matix',p:'هذا الإصدار من Matix لم يعد مدعومًا. حدّث التطبيق للمتابعة. حسابك ونقاطك محفوظة.',b:'حدّث الآن',n:'يتوفر تحديث',q:'نسخة جديدة من Matix جاهزة.',c:'ليس الآن'},
  fr:{h:'Mets Matix à jour',p:'Cette version de Matix n’est plus prise en charge. Mets l’application à jour pour continuer. Ton compte et tes points sont conservés.',b:'Mettre à jour',n:'Mise à jour disponible',q:'Une nouvelle version de Matix est prête.',c:'Plus tard'},
  es:{h:'Actualiza Matix',p:'Esta versión de Matix ya no es compatible. Actualiza la aplicación para continuar. Tu cuenta y tus puntos se conservan.',b:'Actualizar ahora',n:'Actualización disponible',q:'Hay una nueva versión de Matix lista.',c:'Ahora no'},
  en:{h:'Update Matix',p:'This version of Matix is no longer supported. Update the app to keep going. Your account and points are safe.',b:'Update now',n:'Update available',q:'A new version of Matix is ready.',c:'Not now'}
};
function lang(){var l='en';try{l=localStorage.getItem('matix_lang')||'en';}catch(e){}return L.hasOwnProperty(l)?l:'en';}

function platform(){
  if(location.protocol==='matix:')return 'apple';
  if(location.hostname==='appassets.androidplatform.net')return 'android';
  var w='';try{w=W.MX_VERSION.where();}catch(e){}
  return w==='Android app'?'android':/^(iPhone|iPad|Mac) app$/.test(w)?'apple':'';
}
function minimum(v,p){
  if(v&&typeof v==='object')v=v[p];
  if(typeof v==='string'&&/^\s*\d+\s*$/.test(v))v=+v;
  return typeof v==='number'&&isFinite(v)&&v>0?v:0;
}
function read(path){
  var c=W.AbortController?new AbortController():null,t;
  return Promise.race([
    fetch(DB+path+'.json',{cache:'no-store',signal:c?c.signal:undefined}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}),
    new Promise(function(_,no){t=setTimeout(function(){no(new Error('timeout'));if(c)c.abort();},WAIT);})
  ]).then(function(v){clearTimeout(t);return v;},function(e){clearTimeout(t);throw e;});
}

function page(){return D.getElementById('mxUpdate');}
function keys(e){var b=page();if(b&&!(b.contains(e.target)&&/^(Enter| |Tab)$/.test(e.key))){e.preventDefault();e.stopImmediatePropagation();}}
function show(p,soft){
  hideCard();
  if(page()){if(soft||!page().mxSoft)return;hide();}   /* a required update replaces the optional page */
  var t=L[lang()],b=D.createElement('div');
  b.id='mxUpdate';b.mxSoft=!!soft;b.setAttribute('role','alertdialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-labelledby','mxUpdH');b.setAttribute('aria-describedby','mxUpdP');
  b.dir=lang()==='ar'?'rtl':'ltr';
  b.innerHTML='<style>#mxUpdate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;overflow:auto;'
    +'padding:calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));background:#c2410c;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;text-align:center}'
    +'#mxUpdate .c{max-width:420px;margin:auto}#mxUpdate .l{font-size:40px;font-weight:900;letter-spacing:6px;margin-bottom:28px}'
    +'#mxUpdate h1{font-size:30px;line-height:1.2;margin:0 0 12px;color:#fff}#mxUpdate p{font-size:17px;line-height:1.5;margin:0 0 28px;color:#fff}'
    +'#mxUpdate a{display:block;background:#fff;color:#9a3412;border-radius:18px;padding:16px 24px;font-size:18px;font-weight:800;text-decoration:none}'
    +'#mxUpdate a:focus-visible{outline:3px solid #fff;outline-offset:3px}</style>'
    +'<div class="c"><div class="l" dir="ltr">MATIX</div><h1 id="mxUpdH">'+(soft?t.n:t.h)+'</h1><p id="mxUpdP">'+(soft?t.q:t.p)+'</p><a id="mxUpdGo" href="'+(p==='android'?PLAY:SITE)+'">'+t.b+'</a>'
    +(soft?'<button type="button" id="mxUpdNo" style="margin-top:14px;background:none;border:0;color:#fff;font:inherit;font-size:16px;font-weight:700;padding:12px 20px;cursor:pointer">'+t.c+'</button>':'')+'</div>';
  D.body.appendChild(b);
  if(soft)D.getElementById('mxUpdNo').onclick=hide;
  W.addEventListener('keydown',keys,true);
  try{D.getElementById('mxUpdGo').focus({preventScroll:true});}catch(e){}
  if(p==='apple')storeLink(D.getElementById('mxUpdGo'));
}
/* Apple: the App Store link (or TestFlight) the owner set on the website's store page; until it loads, the website */
function storeLink(a){
  read('/site/appstore').then(function(s){
    var l=String((s&&s.link)||''),f=String((s&&s.testflight)||'');
    if(/^https:\/\/(apps|itunes)\.apple\.com\/[^\s"'<>]+$/i.test(l))a.href=l;
    else if(/^https:\/\/testflight\.apple\.com\/join\/\w+$/i.test(f))a.href=f;
    else if(/^\w{4,20}$/.test(f))a.href='https://testflight.apple.com/join/'+f;
  }).catch(function(){});
}

/* the small card: waits until the app is loaded and no window, game, intro or tour is open */
function card(){return D.getElementById('mxUpdCard');}
function hideCard(){var c=card();if(c)c.remove();}
function somethingOpen(){
  if(D.documentElement.classList.contains('mx-booting'))return true;
  var l=D.querySelectorAll('.modal.open,.cc-modal.open,[role="dialog"],[aria-modal="true"],.mxi,.mxt');
  for(var i=0;i<l.length;i++){var r=l[i].getBoundingClientRect(),c=getComputedStyle(l[i]);if(r.width>0&&r.height>0&&r.bottom>0&&r.top<W.innerHeight&&c.visibility!=='hidden'&&+c.opacity>0)return true;}
  return false;
}
function softCard(){
  if(page()||card())return;
  if(somethingOpen()){setTimeout(softCard,3000);return;}
  try{var at=+localStorage.getItem('mx_update_asked')||0,ago=Date.now()-at;if(ago>=0&&ago<24*3600*1000)return;localStorage.setItem('mx_update_asked',String(Date.now()));}catch(e){}
  var t=L[lang()],c=D.createElement('div');
  c.id='mxUpdCard';c.setAttribute('role','dialog');c.setAttribute('aria-label',t.n);c.dir=lang()==='ar'?'rtl':'ltr';
  c.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(104px + env(safe-area-inset-bottom));z-index:99970;max-width:460px;margin:0 auto;box-sizing:border-box;background:#18181b;color:#fff;border:2px solid #f97316;border-radius:22px;padding:16px 18px;box-shadow:0 18px 50px rgba(0,0,0,.45);font-family:system-ui,-apple-system,sans-serif';
  var bt='flex:1;border:0;border-radius:14px;padding:12px;font:inherit;font-size:15px;font-weight:800;text-align:center;text-decoration:none;cursor:pointer;';
  c.innerHTML='<b style="font-size:18px">'+t.n+'</b><p style="font-size:15px;line-height:1.45;margin:4px 0 14px;color:#e4e4e7">'+t.q+'</p>'
    +'<div style="display:flex;gap:8px"><button type="button" style="'+bt+'background:#27272a;color:#d4d4d8">'+t.c+'</button><a href="'+SITE+'" style="'+bt+'background:#c2410c;color:#fff">'+t.b+'</a></div>';
  D.body.appendChild(c);
  c.querySelector('button').onclick=hideCard;
  var a=c.querySelector('a');a.addEventListener('click',function(){setTimeout(hideCard,300);});storeLink(a);
}
function offer(v,mine){
  if(offered||!v||typeof v!=='object'||mine>=minimum(v,'appleLatest'))return;
  offered=true;   /* once per launch */
  if(minimum(v,'applePriority')>=4)show('apple',true);else softCard();
}
function hide(){var b=page();if(!b)return;b.remove();W.removeEventListener('keydown',keys,true);}
function whenBody(f){if(D.body)f();else D.addEventListener('DOMContentLoaded',f);}

function check(){
  var p=platform(),mine=+(W.MX_VERSION&&W.MX_VERSION.build)||0;
  if(!p||!mine||busy)return;
  busy=true;
  read('/config/minVersion').then(function(v){
    busy=false;last=Date.now();
    var old=mine<minimum(v,p);
    whenBody(function(){if(old)show(p);else{if(page()&&!page().mxSoft)hide();if(p==='apple')offer(v,mine);}});
  },function(){busy=false;});   /* could not read: the app opens as normal, and it is tried again the next time Matix comes back on screen */
}
check();
/* the app can stay open for days: look again when it comes back, and right away if the page is showing (the minimum may have been lowered) */
D.addEventListener('visibilitychange',function(){if(D.visibilityState==='visible'&&(page()||Date.now()-last>AGAIN))check();});
})();
