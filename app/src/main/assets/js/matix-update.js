/* =====================================================================
   UPDATE MATIX (Android and Apple apps only, not the website).
   Updating is optional: when a newer version is out, a small card offers it once a day at most, and the More
   menu has an "Update Matix" button. Only the owner can make it required, in My User > App updates.
     - Android: Google Play says if there is a newer version and does the update (MatixUpdate.kt).
     - Apple: /site/update/appleLatest is the newest build in the App Store (the owner sets it in My User).
     - Required: /site/update/android and /site/update/apple, set by the owner's switch. Builds below that
       number get a full-screen page they cannot skip. Empty, missing or not a number = nobody is blocked.
   The build number is versionCode / CURRENT_PROJECT_VERSION (js/matix-version.js).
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
var last=0,busy=false,available=false;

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
function show(p){
  hideCard();
  if(page())return;
  var t=L[lang()],b=D.createElement('div');
  b.id='mxUpdate';b.setAttribute('role','alertdialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-labelledby','mxUpdH');b.setAttribute('aria-describedby','mxUpdP');
  b.dir=lang()==='ar'?'rtl':'ltr';
  b.innerHTML='<style>#mxUpdate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;overflow:auto;'
    +'padding:calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));background:#c2410c;color:#fff;font-family:system-ui,-apple-system,Roboto,sans-serif;text-align:center}'
    +'#mxUpdate .c{max-width:420px;margin:auto}#mxUpdate .l{font-size:40px;font-weight:900;letter-spacing:6px;margin-bottom:28px}'
    +'#mxUpdate h1{font-size:30px;line-height:1.2;margin:0 0 12px;color:#fff}#mxUpdate p{font-size:17px;line-height:1.5;margin:0 0 28px;color:#fff}'
    +'#mxUpdate a{display:block;background:#fff;color:#9a3412;border-radius:18px;padding:16px 24px;font-size:18px;font-weight:800;text-decoration:none}'
    +'#mxUpdate a:focus-visible{outline:3px solid #fff;outline-offset:3px}</style>'
    +'<div class="c"><div class="l" dir="ltr">MATIX</div><h1 id="mxUpdH">'+t.h+'</h1><p id="mxUpdP">'+t.p+'</p><a id="mxUpdGo" href="'+(p==='android'?PLAY:SITE)+'">'+t.b+'</a>'
    +'</div>';
  D.body.appendChild(b);
  W.addEventListener('keydown',keys,true);
  try{D.getElementById('mxUpdGo').focus({preventScroll:true});}catch(e){}
  wire(D.getElementById('mxUpdGo'),true);
}
/* the Update button. Android: Google Play updates right here (the app opens the Play Store if that does not work).
   Apple: the App Store. */
function tell(o){try{if(W.MatixAndroid&&platform()==='android'){W.MatixAndroid.postMessage(JSON.stringify(o));return true;}}catch(e){}return false;}
function wire(a,must){
  if(platform()==='apple'){storeLink(a);return;}
  a.addEventListener('click',function(e){if(tell({t:'update',must:!!must}))e.preventDefault();});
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
    +'<div style="display:flex;gap:8px"><button type="button" style="'+bt+'background:#27272a;color:#d4d4d8">'+t.c+'</button><a href="'+(platform()==='android'?PLAY:SITE)+'" style="'+bt+'background:#c2410c;color:#fff">'+t.b+'</a></div>';
  D.body.appendChild(c);
  c.querySelector('button').onclick=hideCard;
  var a=c.querySelector('a');a.addEventListener('click',function(){setTimeout(hideCard,300);});wire(a);
}
/* a newer version is out (Android: Google Play said so, through MainActivity) */
function found(){available=true;whenBody(softCard);}
/* the same button in the More menu, for people who closed the card */
function menuButton(box){
  if(!available||!box)return;
  var a=D.createElement('a');a.id='mxUpdMenu';a.href=platform()==='android'?PLAY:SITE;a.textContent='⬆️ '+L[lang()].h;
  a.style.cssText='display:block;background:#c2410c;color:#fff;border-radius:14px;padding:14px;margin:0 0 12px;text-align:center;font-weight:800;text-decoration:none';
  box.insertBefore(a,box.firstChild?box.firstChild.nextSibling:null);wire(a);
}

/* ---------- owner only: My User > App updates ---------- */
/* MAT-53: the versions the owner can pick from in My User → App updates (add each new build here) */
var VERSIONS=[{b:43,n:'1.2.7',tag:'production'},{b:44,n:'1.2.8',tag:'beta'}];
function ownerCard(wrap){
  var own=false;try{own=W.isOwner();}catch(e){}
  if(!own||!wrap||D.getElementById('muUpdate'))return;
  var V=W.MX_VERSION,s=D.createElement('section');s.className='card mxa-sec';s.id='muUpdate';s.style.marginTop='16px';wrap.appendChild(s);
  function say(m,k){try{W.toast(m,k);}catch(e){}}
  function ask(m,f,l){if(typeof W.customConfirm==='function')W.customConfirm(m,f,{okText:l});else if(W.confirm(m))f();}
  function save(key,val,ok){
    Promise.resolve(W.fbPut('/site/update/'+key,val)).then(function(){return read('/site/update');}).then(function(u){
      if(((u&&u[key])||null)!==val)throw new Error('not saved');
      say(ok,'ok');read('/config/oldAppNotice').then(function(n){draw(u,n);},function(){draw(u);});
    }).catch(function(){say('Could not save. Check your connection.','err');});
  }
  /* MAT-53: pick the version people must be on, per platform. It is still saved as a build number in
     /site/update/<platform>, so 1.2.6 and 1.2.7 understand it as before. Add each new build to VERSIONS. */
  function opts(cur){
    var list=VERSIONS.slice();
    if(!list.some(function(v){return v.b===V.build;}))list.push({b:V.build,n:V.name,tag:''});
    if(cur&&!list.some(function(v){return v.b===cur;}))list.unshift({b:cur,n:'',tag:''});
    list.sort(function(x,y){return x.b-y.b;});
    return '<option value="">'+'Optional (nobody has to update)'+'</option>'+list.map(function(v){
      return '<option value="'+v.b+'"'+(v.b===cur?' selected':'')+'>'+(v.n?v.n+' ('+v.b+')':'build '+v.b)+(v.tag?' · '+v.tag:'')+'</option>';}).join('');
  }
  function row(key,name,u){
    var n=minimum(u,key);
    return '<div class="mxa-kv"><span>'+name+'</span><span class="mxa-chip '+(n?'ok':'no')+'">'+(n?'Must be on '+label(n)+' or newer':'Optional')+'</span></div>'
      +'<div class="mxa-btns"><select class="mxu-pick" data-pick="'+key+'" aria-label="'+name+'">'+opts(n)+'</select>'
      +'<button type="button" class="btn" data-save="'+key+'">Save</button></div>';
  }
  function label(b){var v=VERSIONS.filter(function(x){return x.b===b;})[0];return v?v.n+' ('+b+')'+(v.tag==='beta'?' beta':''):'build '+b;}
  function draw(u,cfg){
    var l=minimum(u,'appleLatest'),b=V.build,note=(cfg&&typeof cfg==='string')?cfg:'';
    s.innerHTML='<h3 class="mxa-h">⬆️ App updates</h3><p class="mxa-note">You have Matix '+V.name+' (build '+b+'). Pick the version people must be on. Anyone on an older version sees a page they cannot skip until they update (1.2.6 and newer).</p>'
      +row('android','Android',u)+row('apple','iPhone, iPad and Mac',u)
      +'<h3 class="mxa-h" style="margin-top:18px">Store apps 1.2.4 and 1.2.5</h3><p class="mxa-note">They have no update page of their own: they get a "please update" notice from the website.</p>'
      +'<div class="mxa-btns"><select class="mxu-pick" id="muOldPick" aria-label="Notice for 1.2.4 and 1.2.5"><option value="">Off</option><option value="soft"'+(note==='soft'?' selected':'')+'>Soft: a card once a day</option><option value="hard"'+(note==='hard'?' selected':'')+'>Hard: they must update</option></select>'
      +'<button type="button" class="btn" id="muOldSave">Save</button></div>'
      +'<h3 class="mxa-h" style="margin-top:18px">Update button on Apple</h3><p class="mxa-note">Android finds new versions by itself. For Apple, press this when build '+b+' is in the App Store, and people on older versions will see the Update button.</p>'
      +'<div class="mxa-btns">'+(l>=b?'<span class="mxa-chip ok">On for build '+l+'</span><button type="button" class="btn ghost" id="muUpdOff">Turn off</button>':'<button type="button" class="btn ghost" id="muUpdOn">Build '+b+' is in the App Store</button>')+'</div>';
    s.querySelectorAll('[data-save]').forEach(function(x){x.onclick=function(){
      var k=x.dataset.save,and=k==='android',sel=s.querySelector('[data-pick="'+k+'"]'),v=sel&&sel.value?+sel.value:null;
      if(!v){save(k,null,'Updating is optional');return;}
      var ver=VERSIONS.filter(function(z){return z.b===v;})[0],beta=ver&&ver.tag==='beta';
      ask('Everyone on '+(and?'Android':'iPhone, iPad and Mac')+' below '+label(v)+' is locked out until they update.'
        +(beta?' This is a BETA build: people who are not in the beta cannot get it, so they would all be locked out.':' Only do this when it is live for everyone in the '+(and?'Play Store (production)':'App Store')+'.'),
        function(){save(k,v,'Saved: '+label(v)+' or newer');},beta?'Lock out non-beta users':'Save');
    };});
    var oldS=D.getElementById('muOldSave');
    if(oldS)oldS.onclick=function(){
      var v=D.getElementById('muOldPick').value||null;
      Promise.resolve(W.fbPut('/config/oldAppNotice',v)).then(function(){say(v?'Notice for old apps: '+v:'Notice for old apps is off','ok');},function(){say('Could not save. Check your connection.','err');});
    };
    var on=D.getElementById('muUpdOn'),off=D.getElementById('muUpdOff');
    if(on)on.onclick=function(){save('appleLatest',b,'Update button is on');};
    if(off)off.onclick=function(){save('appleLatest',null,'Update button is off');};
  }
  s.innerHTML='<h3 class="mxa-h">⬆️ App updates</h3><p class="mxa-note">Loading…</p>';
  Promise.all([read('/site/update'),read('/config/oldAppNotice')['catch'](function(){return null;})]).then(function(r){draw(r[0],r[1]);},function(){s.querySelector('p').textContent='Could not load. Check your connection.';});
}
function hide(){var b=page();if(!b)return;b.remove();W.removeEventListener('keydown',keys,true);}
function whenBody(f){if(D.body)f();else D.addEventListener('DOMContentLoaded',f);}

function check(){
  var p=platform(),mine=+(W.MX_VERSION&&W.MX_VERSION.build)||0;
  if(!p||!mine||busy)return;
  busy=true;
  read('/site/update').then(function(v){
    busy=false;last=Date.now();
    var old=mine<minimum(v,p);
    whenBody(function(){if(old){show(p);return;}hide();
      if(p==='apple'){available=mine<minimum(v,'appleLatest');if(available)softCard();}else tell({t:'update-check'});});
  },function(){busy=false;if(p==='android')tell({t:'update-check'});});   /* could not read: the app opens as normal, and it is tried again the next time Matix comes back on screen */
}
W.mxUpdate={found:found,menuButton:menuButton,ownerCard:ownerCard};
check();
/* the app can stay open for days: look again when it comes back, and right away if the page is showing (the minimum may have been lowered) */
D.addEventListener('visibilitychange',function(){if(D.visibilityState==='visible'&&(page()||Date.now()-last>AGAIN))check();});
})();
