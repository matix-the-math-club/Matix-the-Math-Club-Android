/* =====================================================================
   Matix guest mode (1.3.1): use the app without an account.
   - The app opens straight away as "guest". Lessons, games, points and the New Year event work,
     and everything a guest does is saved only on this device (localStorage, mx_guest_db).
   - Every database call of a guest stops here: writes never leave the device, and only a few
     public things are read from the internet (the event, the app settings, the arcade top list).
   - Online pages (chat, users, ideas...) show one button: "Log in or create account".
   Whether this is a guest is decided once per page load. The button reloads the page on the sign-in
   screen, where guest mode is off and everything works as before.
   Loaded before the rest of the app.
   ===================================================================== */
(function(W){
'use strict';
var D=document,NAME='guest',KEY='mx_guest_db',GATE='mx_show_gate';
function ss(k){try{return sessionStorage.getItem(k);}catch(e){return null;}}
function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
var gate=!!(ss(GATE)||ss('mx_open_forgot'));
try{sessionStorage.removeItem(GATE);}catch(e){}
var ON=!gate&&!(ss('mx_user')||ss('matix_auth_user')||ls('mx_keep_user'));
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function login(){try{sessionStorage.setItem(GATE,'1');}catch(e){}location.reload();}
/* a new account made on this device keeps the lessons done as a guest */
function carry(u){
  ['mx_ml5_','mx_course_v1_'].forEach(function(p){try{var v=localStorage.getItem(p+NAME);if(v&&!localStorage.getItem(p+u))localStorage.setItem(p+u,v);}catch(e){}});
}
W.mxGuest={on:ON,name:NAME,login:login,carry:carry};

/* ---------- the guest's own small database ---------- */
var tree=null,tm=0;
var LIVE=/-(lobby|live|r-.*)$/;   /* who is where in the event right now: never saved */
function load(){if(!tree){try{tree=JSON.parse(ls(KEY)||'{}')||{};}catch(e){tree={};}}return tree;}
function flush(){
  clearTimeout(tm);tm=0;if(!tree)return;
  var o=Object.assign({},tree);
  if(o.eventPlays){var p={};Object.keys(o.eventPlays).forEach(function(k){if(!LIVE.test(k))p[k]=o.eventPlays[k];});o.eventPlays=p;}
  try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}
}
function obj(v){return !!v&&typeof v==='object';}
function own(o,k){return obj(o)&&Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined;}
function read(ks){var o=load();for(var i=0;i<ks.length;i++){o=own(o,ks[i]);if(o==null)return null;}return o;}
/* like the real database: null and empty things are not kept, and it fills in times and sums itself */
function value(v,old){
  if(v==null)return null;
  if(!obj(v))return v;
  if('.sv' in v){var s=v['.sv'];return s==='timestamp'?Date.now():obj(s)?(Number(old)||0)+(Number(s.increment)||0):null;}
  var o={},n=0;Object.keys(v).forEach(function(k){var x=value(v[k],own(old,k));if(x!=null){Object.defineProperty(o,k,{value:x,enumerable:true,writable:true,configurable:true});n++;}});
  return n?o:null;
}
function write(ks,v){
  if(!ks.length)return null;
  var path=[load()],i,o=path[0],last=ks[ks.length-1];
  v=value(v,read(ks));
  for(i=0;i<ks.length-1;i++){var x=own(o,ks[i]);if(!obj(x)){if(v==null)return null;x=o[ks[i]]={};}path.push(x);o=x;}
  if(v==null){delete o[last];for(i=path.length-1;i>0&&!Object.keys(path[i]).length;i--)delete path[i-1][ks[i-1]];}else o[last]=v;
  if(!(ks[0]==='eventPlays'&&LIVE.test(ks[1]||''))&&!tm)tm=setTimeout(flush,300);
  return v;
}
function answer(v){return new Response(JSON.stringify(v===undefined?null:v),{status:200,headers:{'Content-Type':'application/json'}});}
/* what a guest may read from the internet: the parts that are public for everybody */
function open(ks){return ['events','config','site','siteContent'].indexOf(ks[0])>-1||(ks[0]==='arcade'&&ks[1]==='top');}
if(ON){
  var MAIN='https://matix-1d538-default-rtdb.firebaseio.com/',real=W.fetch.bind(W);
  W.fetch=function(u,o){
    var url=String(u&&u.url||u),host=/^https:\/\/[^\/]+\.(firebaseio\.com|firebasedatabase\.app)\//.exec(url);
    if(!host)return real(u,o);
    var m=String(o&&o.method||'GET').toUpperCase();
    if(host[0]!==MAIN)return Promise.resolve(answer(null));   /* the old ideas board */
    try{
      var ks=url.slice(MAIN.length).split(/[?#]/)[0].replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent);
      if(m==='GET')return open(ks)?real(u,o):Promise.resolve(answer(read(ks)));
      var d=o&&o.body!=null?JSON.parse(o.body):null;
      if(m==='DELETE'){write(ks,null);return Promise.resolve(answer(null));}
      if(m==='POST'){var id='g'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);write(ks.concat(id),d);return Promise.resolve(answer({name:id}));}
      if(m==='PATCH'){Object.keys(d||{}).forEach(function(k){write(ks.concat(k.split('/').filter(Boolean)),d[k]);});return Promise.resolve(answer(d));}
      return Promise.resolve(answer(write(ks,d)));
    }catch(e){return Promise.reject(e);}
  };
  /* no open line to the database: the event then asks the guest's own database instead */
  try{W.EventSource=undefined;}catch(e){}
  W.addEventListener('pagehide',flush);
  D.addEventListener('visibilitychange',function(){if(D.hidden)flush();});
}

/* ---------- what a guest sees ---------- */
var ONLINE=['chat','friends','discussions','users','ideas','messages','bugs','myuser','private','page','teacher'];
var BTN='Log in or create account';
function card(c){
  c.innerHTML='<div class="wrap"><section class="card mxg-card"><div class="mxg-ic" aria-hidden="true">'+(W.mxNav?W.mxNav('myuser',40,''):'')+'</div><h1>'+E(T('You need an account for this page'))+'</h1>'
    +'<p>'+E(T('Chat, friends, ideas and the member list are online. Log in or make a free account to use them.'))+'</p>'
    +'<button type="button" class="btn mxg-in">'+E(T(BTN))+'</button>'
    +'<p class="mxg-n">'+E(T('Lessons, games and events work without an account. They are saved only on this device.'))+'</p></section></div>';
}
function bar(){
  var c=D.getElementById('content'),t=null;try{t=W.activeTab();}catch(e){}
  if(!c||!t||t.kind!=='home'||c.querySelector('.mxg-bar'))return;
  var d=D.createElement('section');d.className='mxg-bar';
  d.innerHTML='<div><b>'+E(T('You are a guest'))+'</b><span>'+E(T('Your progress is saved only on this device.'))+'</span></div><button type="button" class="btn mxg-in">'+E(T(BTN))+'</button>';
  c.insertBefore(d,c.firstChild);
}
function relabel(){
  ['tbSignOut','wsmSignOut','signOut'].forEach(function(id){
    var b=D.getElementById(id);if(!b)return;b.onclick=login;b.setAttribute('data-mxso','1');   /* app.html must not add its own sign-out here */
    var n=b.querySelector('.nm,[data-i18n]')||b;if(n.hasAttribute('data-i18n'))n.setAttribute('data-i18n',BTN);
    if(n!==b)n.textContent=T(BTN);b.title=T(BTN);b.setAttribute('aria-label',T(BTN));
  });
  var r=D.getElementById('sbRole');if(r)r.textContent=T('Guest');
}
function guestUi(){
  D.documentElement.classList.add('mx-guest');
  D.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.mxg-in'))login();});
  wrap();W.addEventListener('load',function(){wrap();setTimeout(wrap,1500);});
  var c=D.getElementById('content');if(c)new MutationObserver(bar).observe(c,{childList:true});
  bar();relabel();
}
/* the online pages: asked first, also when another file added its own page (Friends) after this one */
function wrap(){
  var rc=W.renderContent;if(rc.__mxg)return;
  W.renderContent=function(){
    var t=null;try{t=W.activeTab();}catch(e){}
    if(t&&ONLINE.indexOf(t.kind)>-1){card(D.getElementById('content'));try{W.highlightNav();}catch(e){}try{W.lxDockSync();}catch(e){}return;}
    var r=rc.apply(this,arguments);bar();return r;
  };
  W.renderContent.__mxg=true;
}
/* the sign-in screen: a way back to guest mode, and where parents make a child's account */
function gateUi(){
  var sw=D.getElementById('gSwap');if(!sw||D.getElementById('gGuest'))return;
  var p=D.createElement('p');p.id='gKidNote';p.className='mxg-kid';p.textContent=T('Parents: make your own account first. Then add your child in My User. Your child needs no email.');p.hidden=true;
  var b=D.createElement('button');b.type='button';b.id='gGuest';b.className='gate-back';b.textContent=T('Continue as a guest');b.onclick=function(){location.reload();};
  sw.after(p);var card=sw.parentNode;card.appendChild(b);
  var rg=W.refreshGate;W.refreshGate=function(){var r=rg.apply(this,arguments);p.hidden=W.authMode!=='join';return r;};
}
function boot(){if(ON)guestUi();else if(gate||!W.ME)gateUi();}

var css=D.createElement('style');
css.textContent='.mxg-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;max-width:860px;margin:0 12px 16px;padding:14px 16px;border:1px solid var(--border);border-radius:var(--r-lg,16px);background:var(--card)}'
 +'@media(min-width:884px){.mxg-bar{margin-left:auto;margin-right:auto}}.mxg-bar div{flex:1 1 200px;min-width:0}.mxg-bar div>b,.mxg-bar div>span{display:block}.mxg-bar div>span{color:var(--muted);font-size:var(--fs-sm,.88rem);margin-top:2px}'
 +'.mxg-in{min-height:44px}.mxg-card{max-width:520px;margin:32px auto;padding:32px 24px;text-align:center}.mxg-card h1{font-size:var(--fs-xl,1.4rem);margin:12px 0 8px}.mxg-card p{color:var(--muted);line-height:1.5;margin:0 0 20px}'
 +'.mxg-card .mxg-n{font-size:var(--fs-sm,.88rem);margin:20px 0 0}.mxg-ic{color:var(--mxa-accent)}'
 +'.mx-guest #tbSignOutAll,.mx-guest #mxmoCustom{display:none!important}'
 +'#gate .mxg-kid{color:var(--lg-dim);font-size:var(--fs-sm,.88rem);line-height:1.5;margin:12px 0 0}#gate #gGuest{min-height:44px}';
(D.head||D.documentElement).appendChild(css);
var WORDS={
fr:{'Log in or create account':'Se connecter ou créer un compte','You need an account for this page':'Il faut un compte pour cette page','Chat, friends, ideas and the member list are online. Log in or make a free account to use them.':'Le chat, les amis, les idées et la liste des membres sont en ligne. Connecte-toi ou crée un compte gratuit pour les utiliser.','Lessons, games and events work without an account. They are saved only on this device.':'Les leçons, les jeux et les événements marchent sans compte. Ils sont enregistrés seulement sur cet appareil.','You are a guest':'Tu es en mode invité','Your progress is saved only on this device.':'Ta progression est enregistrée seulement sur cet appareil.','Guest':'Invité','Parents: make your own account first. Then add your child in My User. Your child needs no email.':'Parents : créez d’abord votre compte. Ajoutez ensuite votre enfant dans Mon compte. Votre enfant n’a pas besoin d’e-mail.','Continue as a guest':'Continuer en invité'},
ar:{'Log in or create account':'سجّل الدخول أو أنشئ حسابًا','You need an account for this page':'تحتاج إلى حساب لهذه الصفحة','Chat, friends, ideas and the member list are online. Log in or make a free account to use them.':'الدردشة والأصدقاء والأفكار وقائمة الأعضاء تعمل عبر الإنترنت. سجّل الدخول أو أنشئ حسابًا مجانيًا لاستخدامها.','Lessons, games and events work without an account. They are saved only on this device.':'الدروس والألعاب والفعاليات تعمل بدون حساب، وتُحفظ على هذا الجهاز فقط.','You are a guest':'أنت ضيف','Your progress is saved only on this device.':'يُحفظ تقدّمك على هذا الجهاز فقط.','Guest':'ضيف','Parents: make your own account first. Then add your child in My User. Your child needs no email.':'للأهل: أنشئوا حسابكم أولًا، ثم أضيفوا طفلكم في صفحة مستخدمي. لا يحتاج طفلكم إلى بريد إلكتروني.','Continue as a guest':'المتابعة كضيف'},
es:{'Log in or create account':'Iniciar sesión o crear cuenta','You need an account for this page':'Necesitas una cuenta para esta página','Chat, friends, ideas and the member list are online. Log in or make a free account to use them.':'El chat, los amigos, las ideas y la lista de miembros están en línea. Inicia sesión o crea una cuenta gratis para usarlos.','Lessons, games and events work without an account. They are saved only on this device.':'Las lecciones, los juegos y los eventos funcionan sin cuenta. Se guardan solo en este dispositivo.','You are a guest':'Estás como invitado','Your progress is saved only on this device.':'Tu progreso se guarda solo en este dispositivo.','Guest':'Invitado','Parents: make your own account first. Then add your child in My User. Your child needs no email.':'Padres: creen primero su cuenta. Luego añadan a su hijo en Mi usuario. Su hijo no necesita correo.','Continue as a guest':'Continuar como invitado'}};
D.addEventListener('DOMContentLoaded',function(){if(W.trAdd)Object.keys(WORDS).forEach(function(l){W.trAdd(WORDS[l],l);});boot();});
})(window);
