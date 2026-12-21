/* =====================================================================
   1.2.8 (44), MAT-54: Points, remade.
   - "Ledger" is now just "Points" (the leaderboard).
   - Your balance on top, with a bar to the next reward.
   - A Rewards shop: buy right away (no waiting for the owner). The points come off /points/<you> (the same
     number as before: every balance is kept), and what you own is saved in /profiles/<you>:
       shop/<id>: true, nameColor, frame, emoji (math avatars), badges/<id>, title, avatarItems3d (3D items).
     The old "Admin / Manager for a week" rewards are gone (they gave real powers).
   - Colour themes bought here stay unlocked for good (app.html themeScore).
   The leaderboard shows name colours, frames, math avatars, badges and titles.
   ===================================================================== */
(function(W,D){
'use strict';
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function enc(s){return encodeURIComponent(s);}
function toast(m,k){try{W.toast(m,k);}catch(e){}}

var CATS=[['merch','crown','Matix merch'],['avatars','pi','Math avatar items'],['avatar3d','hat','More avatar items'],['style','color','Style'],['stickers','sticker','Stickers'],['more','medal','Badges and more']];
var SHOP=[
  /* Matix merch for the 3D avatar: lots of points, only from this shop, never from Math Learn chests */
  {id:'mx_hat',cat:'merch',i:'',t:'Matix hat',d:'The official Matix cap for your 3D avatar',c:400,a3:['hat','matixcap']},
  {id:'mx_shirt',cat:'merch',i:'',t:'Matix shirt',d:'A T-shirt with the Matix logo (any colour)',c:500,a3:['shirtStyle','matixtee']},
  {id:'mx_book',cat:'merch',i:'',t:'Matix handbook',d:'The Matix handbook to hold',c:600,a3:['held','matixbook']},
  {id:'mx_cape',cat:'merch',i:'',t:'Matix cape',d:'A black and pink cape with the logo on the back',c:700,a3:['extra','matixcape']},
  {id:'mx_trophy',cat:'merch',i:'',t:'Matix trophy',d:'A gold Matix trophy to hold',c:800,a3:['held','matixtrophy']},
  {id:'mx_costume',cat:'merch',i:'',t:'Matix costume',d:'The full Matix suit, from neck to shoes',c:1000,a3:['shirtStyle','matixsuit']},
  /* math items for the 3D avatar (only from this shop, never from Math Learn chests) */
  {id:'m_grad',cat:'avatars',i:'',t:'Graduation cap',d:'Math item for your 3D avatar',c:70,a3:['hat','gradcap']},
  {id:'m_pi',cat:'avatars',i:'',t:'π crown',d:'Math item for your 3D avatar',c:90,a3:['hat','pihat']},
  {id:'m_bulb',cat:'avatars',i:'',t:'Idea bulb',d:'Math item for your 3D avatar',c:70,a3:['hat','bulb']},
  {id:'m_calc',cat:'avatars',i:'',t:'Calculator',d:'Math item for your 3D avatar',c:60,a3:['extra','calculator']},
  {id:'m_orbit',cat:'avatars',i:'',t:'Number orbit',d:'Math item for your 3D avatar',c:90,a3:['extra','orbit']},
  {id:'m_inf',cat:'avatars',i:'',t:'∞ halo',d:'Math item for your 3D avatar',c:110,a3:['extra','infinity']},
  {id:'m_prot',cat:'avatars',i:'',t:'Protractor crown',d:'Math item for your 3D avatar',c:100,a3:['hat','protractor']},
  {id:'m_eqst',cat:'avatars',i:'',t:'Equation staff',d:'Math item for your 3D avatar',c:120,a3:['held','eqstaff']},
  {id:'h_wizard',cat:'avatar3d',i:'',t:'Wizard hat',d:'For your 3D avatar',c:80,a3:['hat','wizard']},
  {id:'h_crown',cat:'avatar3d',i:'',t:'Crown',d:'For your 3D avatar',c:80,a3:['hat','crown']},
  {id:'x_phones',cat:'avatar3d',i:'',t:'Headphones',d:'For your 3D avatar',c:80,a3:['extra','headphones']},
  {id:'color',cat:'style',i:'',ic:'color',t:'Name colour',d:'Your name in colour on the Points board',c:40,field:'nameColor',
    pick:[['#ec4899','Pink'],['#8b5cf6','Purple'],['#0ea5e9','Blue'],['#16a34a','Green'],['#f97316','Orange'],['#ca8a04','Gold']]},
  {id:'frame',cat:'style',i:'',ic:'ring',t:'Profile frame',d:'A ring around your avatar',c:60,field:'frame',pick:[['gold','Gold'],['rainbow','Rainbow'],['galaxy','Galaxy']]},
  {id:'stk2',cat:'stickers',i:'',ic:'sticker',t:'Bonus sticker pack',d:'3 more animated stickers in Math Chat',c:25},
  {id:'theme',cat:'more',i:'',ic:'swatch',t:'Colour themes',d:'The theme picker, unlocked for good',c:100},
  {id:'b_star',cat:'more',i:'',ic:'star',icc:'#f5b301',t:'Math Star badge',d:'Shown next to your name',c:150,badge:'🌟'},
  {id:'b_puzzle',cat:'more',i:'',ic:'puzzle',icc:'#8b5cf6',t:'Puzzle Pro badge',d:'Shown next to your name',c:150,badge:'🧩'},
  {id:'legend',cat:'more',i:'',ic:'crown',icc:'#ca8a04',t:'Club Legend title',d:'A title under your name',c:250,title:'Club Legend'}
];

/* ---------- what I own (my profile) ---------- */
var MY={},MY_FOR=null;
function me(){return W.ME||null;}
function load(force){
  var u=me();if(!u)return Promise.resolve(MY={});
  if(!force&&MY_FOR===u)return Promise.resolve(MY);
  return Promise.resolve(W.fbGet('/profiles/'+enc(u))).then(function(p){MY=p||{};MY_FOR=u;return MY;},function(){return MY;});
}
function owns(id){return !!(MY&&MY.shop&&MY.shop[id]);}
/* the parts every member starts with (same as START in matix-home.js), kept when a first item of that part is bought */
var A3_START={shirtStyle:[0,1,6],held:[0,3,5]};
function a3Index(x){try{return W.mxAvatar3D.OPT[x.a3[0]].indexOf(x.a3[1]);}catch(e){return -1;}}
/* the math items come only from this shop: Math Learn chests skip them, and the avatar picker says where to get them */
var SHOP_ONLY={hat:['gradcap','pihat','bulb','protractor','matixcap'],extra:['calculator','orbit','infinity','matixcape'],held:['eqstaff','matixbook','matixtrophy'],shirtStyle:['matixtee','matixsuit']};
W.mxShopOnly=function(k,v){return !!(SHOP_ONLY[k]&&SHOP_ONLY[k].indexOf(v)>-1);};
W.mxShop={owns:owns,load:load,list:SHOP};
(function wait(n){if(me())load();else if(n<60)setTimeout(function(){wait(n+1);},500);})(0);

/* ---------- styles ---------- */
var css=D.createElement('style');css.id='mxPtsCss';
css.textContent=''
  +'.ptx-hero{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:24px;color:#fff;margin-bottom:12px;'
    +'background:linear-gradient(135deg,#f59e0b,#f97316 50%,#ec4899);box-shadow:0 14px 30px -16px rgba(249,115,22,.7)}'
  +'.ptx-hero::after{content:"+ × ÷ = π";position:absolute;right:-6px;bottom:-12px;font-size:2.4rem;font-weight:900;letter-spacing:6px;opacity:.15;transform:rotate(-8deg);pointer-events:none}'
  +'.ptx-bal{display:grid;place-items:center;min-width:92px;padding:8px 10px;border-radius:20px;background:rgba(255,255,255,.2)}'
  +'.ptx-bal b{font-size:2rem;line-height:1}.ptx-bal small{font-size:.72rem;font-weight:800;opacity:.9}'
  +'.ptx-next{flex:1;min-width:0}.ptx-next h1{margin:0 0 4px;font-size:1.3rem}.ptx-next p{margin:0 0 8px;font-size:.88rem;opacity:.95}'
  +'.ptx-bar{height:10px;border-radius:99px;background:rgba(255,255,255,.3);overflow:hidden}.ptx-bar i{display:block;height:100%;border-radius:99px;background:#fde047}'
  +'.ptx-cat{margin:16px 2px 8px;font-size:1.02rem;font-weight:900}'
  +'.ptx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}'
  +'.ptx-item{display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 10px 12px;border-radius:20px;background:var(--card,#fff);text-align:center;'
    +'box-shadow:inset 0 0 0 2px var(--ic,#f59e0b),0 4px 12px rgba(15,23,42,.06)}'
  +'.ptx-item .em{font-size:2rem;line-height:1.1;min-height:2.3rem}.ptx-item b{font-size:.92rem}.ptx-item small{font-size:.74rem;color:var(--muted,#7d7a75);min-height:2em}'
  +'.ptx-cost{display:inline-block;padding:2px 10px;border-radius:99px;background:#fef3c7;color:#92400e;font-weight:900;font-size:.82rem}'
  +'body.dark .ptx-cost{background:#422006;color:#fde68a}'
  +'.ptx-item .btn{margin-top:4px;min-height:38px;padding:6px 14px;font-size:.86rem}.ptx-owned{color:#16a34a;font-weight:900;font-size:.85rem}'
  +'.ptx-picks{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px}.ptx-picks button{min-width:30px;height:30px;border-radius:99px;border:2px solid rgba(0,0,0,.08);cursor:pointer;font:inherit;font-size:.72rem;font-weight:800;padding:0 8px}'
  +'.ptx-picks button.on{outline:3px solid #f59e0b;outline-offset:1px}'
  +'.ptx-item:nth-child(5n+1){--ic:#f97316}.ptx-item:nth-child(5n+2){--ic:#0ea5e9}.ptx-item:nth-child(5n+3){--ic:#22c55e}.ptx-item:nth-child(5n+4){--ic:#8b5cf6}.ptx-item:nth-child(5n+5){--ic:#ec4899}'
  /* the leaderboard: avatars with frames, name colours, badges, titles */
  +'.ptx-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}'
  +'.ptx-av{overflow:hidden;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--card,#fff);font-size:1.05rem;flex:0 0 auto;box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)}'
  /* MAT-59: the same frames on every avatar (Users, Math Chat, friends, the side bar) */
  +'.mxf.mxf-gold{box-shadow:0 0 0 3px #f5b301,0 0 10px rgba(245,179,1,.6)!important}'
  +'.mxf.mxf-rainbow{box-shadow:0 0 0 2px #ef4444,0 0 0 4px #f59e0b,0 0 0 6px #22c55e,0 0 0 8px #8b5cf6!important}'
  +'.mxf.mxf-galaxy{box-shadow:0 0 0 3px #8b5cf6,0 0 12px rgba(139,92,246,.8)!important}'
  +'.mx-bdg{font-size:.9em;letter-spacing:1px}.mx-ttl{font-size:.74rem;font-weight:900;color:#ca8a04;margin:2px 0}'
  +'.ptx-av.f-gold{box-shadow:0 0 0 3px #f5b301,0 0 10px rgba(245,179,1,.6)}'
  +'.ptx-av.f-rainbow{box-shadow:0 0 0 3px transparent;background:linear-gradient(var(--card,#fff),var(--card,#fff)) padding-box,conic-gradient(#ef4444,#f59e0b,#22c55e,#0ea5e9,#8b5cf6,#ef4444) border-box;border:3px solid transparent}'
  +'.ptx-av.f-galaxy{background:radial-gradient(circle at 30% 30%,#6366f1,#1e1b4b);box-shadow:0 0 0 3px #8b5cf6,0 0 12px rgba(139,92,246,.7)}'
  +'.ptx-badges{margin-left:4px}.ptx-title{display:block;font-size:.72rem;font-weight:900;color:#ca8a04}'
  +'.pt-segs .pt-seg{font-weight:800}'
  /* the new balance card is this page's header: no second banner or quick buttons above it */
  +'#content:has(.ptx-hero) .lb-ph,#content:has(.ptx-hero) .lb-qact{display:none!important}';
D.head.appendChild(css);

/* ---------- the Points page ---------- */
var origMain=null;
function nextGoal(n){
  var todo=SHOP.filter(function(x){return !owns(x.id)&&x.c>n;}).sort(function(a,b){return a.c-b.c;})[0];
  return todo;
}
function paintPoints(){
  var b=D.getElementById('ptBody');if(!b)return;
  var n=W.ptScore(W.ME),goal=nextGoal(n),view=W.ptView;
  var segs=[['ledger','🏆 '+T('Points')],['earn','➕ '+T('How to earn')],['rewards','🎁 '+T('Rewards shop')]];
  try{if(W.isOwner()){var p=W.ptPendingCount();segs.push(['reqs','📥 '+T('Requests')+(p?' ('+p+')':'')]);}}catch(e){}
  var pct=goal?Math.max(3,Math.min(100,Math.round(100*n/goal.c))):100;
  b.innerHTML='<div class="ptx-hero"><div class="ptx-bal"><span>'+IC('star',30,'#fde047')+'</span><b>'+n+'</b><small>'+E(T('Your points'))+'</small></div>'
    +'<div class="ptx-next"><h1>'+E(T('Points'))+'</h1><p>'+(goal?E(T('Next reward:'))+' <b>'+E(T(goal.t))+'</b> · '+(goal.c-n)+' '+STAR()+' '+E(T('to go')):E(T('You can get anything in the shop!')))+'</p>'
    +'<div class="ptx-bar"><i style="width:'+pct+'%"></i></div></div></div>'
    +'<div class="pt-segs">'+segs.map(function(s){return '<button class="pt-seg'+(view===s[0]?' on':'')+'" data-v="'+s[0]+'">'+E(s[1])+'</button>';}).join('')+'</div><div id="ptMain"></div>';
  b.querySelectorAll('[data-v]').forEach(function(x){x.onclick=function(){W.ptView=x.getAttribute('data-v');W.ptOpen=null;W.paintPoints();};});
  W.paintPtMain();
}
var EARN=[['🦉','Do a step of your Math Learn course','+5 to +15 ⭐'],['🎁','Open the chests in Math Learn','bonus ⭐'],['✅','Finish a lesson','+10 ⭐'],
  ['📝','Create a lesson for the club','+20 ⭐'],['💡','Teach the club something new','+5 ⭐'],['🎄','Play the events the owner starts','big ⭐']];
function paintMain(){
  var m=D.getElementById('ptMain');if(!m)return;
  if(W.ptView==='rewards'){paintShop(m);return;}
  if(W.ptView==='earn'){
    m.innerHTML='<div class="ptx-grid">'+EARN.map(function(e){return '<div class="ptx-item"><span class="em">'+e[0]+'</span><b>'+E(T(e[1]))+'</b><span class="ptx-cost">'+E(e[2])+'</span></div>';}).join('')+'</div>'
      +'<p class="sub" style="margin-top:12px">'+E(T('The owner and managers can also give points for great work.'))+'</p>';
    return;
  }
  origMain.apply(this,arguments);
  if(W.ptView==='ledger'&&!W.ptOpen)decorate(m);
}
function decorate(m){
  m.querySelectorAll('.pt-row[data-u]').forEach(function(r){
    var u=r.getAttribute('data-u'),p=(W.PT&&W.PT.profiles&&W.PT.profiles[u])||{},who=r.querySelector('.pt-who');if(!who||r.querySelector('.ptx-av'))return;
    var av=D.createElement('span');av.className='ptx-av'+(/^(gold|rainbow|galaxy)$/.test(p.frame||'')?' f-'+p.frame:'');
    var pic=typeof W.profileImg==='function'?W.profileImg(p):'';   /* MAT-55: photo or 3D avatar */
    if(pic){var im=D.createElement('img');im.alt='';im.src=pic;av.appendChild(im);}
    else av.textContent=(typeof W.safeEmoji==='function'?W.safeEmoji(p.emoji):'')||String(W.ptNameOf(u)||u).charAt(0).toUpperCase();
    r.insertBefore(av,who);
    var t=who.firstChild;
    if(t&&t.nodeType===3&&/^#[0-9a-f]{6}$/i.test(p.nameColor||'')){var sp=D.createElement('span');sp.style.color=p.nameColor;sp.style.fontWeight='900';sp.textContent=t.textContent;who.replaceChild(sp,t);}
    var bd=W.mxBadgeIcons?W.mxBadgeIcons(p,14):'';   /* MAT-60: drawn badge icons */
    if(bd){var s=D.createElement('span');s.className='ptx-badges';s.innerHTML=bd;who.insertBefore(s,who.querySelector('small'));}
    if(typeof p.title==='string'&&p.title){var tt=D.createElement('span');tt.className='ptx-title';tt.innerHTML=IC('crown',12,'#ca8a04')+' '+E(T(p.title));who.appendChild(tt);}
  });
}
function paintShop(m){
  var n=W.ptScore(W.ME);
  m.innerHTML=CATS.map(function(c){
    return '<div class="ptx-cat">'+IC(c[1],18)+' '+E(T(c[2]))+'</div><div class="ptx-grid">'+SHOP.filter(function(x){return x.cat===c[0];}).map(function(x){
      var own=owns(x.id),can=n>=x.c,act='';
      if(x.pick)act='<div class="ptx-picks">'+x.pick.map(function(p){var on=MY[x.field]===p[0];
        return '<button type="button" data-pick="'+x.id+'" data-val="'+E(p[0])+'" class="'+(on?'on':'')+'" style="'+(x.field==='nameColor'?'background:'+p[0]+';color:#fff':'')+'" title="'+E(T(p[1]))+'">'+(x.field==='nameColor'?'':E(T(p[1])))+'</button>';}).join('')+'</div>';
      else if(own&&x.emoji)act=MY.emoji===x.emoji?'<span class="ptx-owned">✓ '+E(T('In use'))+'</span>':'<button class="btn sm" data-use="'+x.id+'">'+E(T('Use it'))+'</button>';
      else if(own)act='<span class="ptx-owned">✓ '+E(T('Yours'))+'</span>';
      else act='<button class="btn sm" data-buy="'+x.id+'"'+(can?'':' disabled')+'>'+(can?E(T('Get it')):E(T('Need'))+' '+(x.c-n)+' '+STAR())+'</button>';
      return '<div class="ptx-item"><span class="em">'+itemIc(x,56)+'</span><b>'+E(T(x.t))+'</b><small>'+E(T(x.d))+'</small>'
        +(own&&!x.pick?'':'<span class="ptx-cost">'+(own?'✓':x.c+' '+STAR())+'</span>')+act+'</div>';
    }).join('')+'</div>';
  }).join('');
  m.querySelectorAll('[data-buy]').forEach(function(b){b.onclick=function(){buy(byId(b.dataset.buy));};});
  m.querySelectorAll('[data-use]').forEach(function(b){b.onclick=function(){use(byId(b.dataset.use));};});
  m.querySelectorAll('[data-pick]').forEach(function(b){b.onclick=function(){var x=byId(b.dataset.pick);if(owns(x.id))use(x,b.dataset.val);else buy(x,b.dataset.val);};});
}
/* MAT-60: no emoji in the shop: avatar items show a 3D preview, the rest a drawn icon */
function IC(n,z,c){return W.mxIcon?W.mxIcon(n,z||18,c):'';}
var STAR=function(){return IC('star',14,'#f5b301');};
function itemIc(x,z){z=z||48;
  if(x.a3&&W.mxAvatar3D){var i=a3Index(x);if(i>-1){var cf=Object.assign({},W.mxAvatar3D.DEF);cf[x.a3[0]]=i;var src=(x.a3[0]==='held'||x.a3[0]==='extra'||x.a3[0]==='shirtStyle')?W.mxAvatar3D.snapshot(cf,160):W.mxAvatar3D.portrait(cf,120);if(src)return '<img alt="" src="'+src+'" style="width:'+z+'px;height:'+z+'px;object-fit:contain">';}}
  return IC(x.ic||'gift',z*.7,x.icc||'#7c3aed');}
function byId(id){return SHOP.filter(function(x){return x.id===id;})[0];}
function ask(msg,f){if(typeof W.customConfirm==='function')W.customConfirm(msg,f,{icon:'🎁',okText:T('Get it')});else if(W.confirm(msg))f();}
/* things I already own: switch them on (free) */
/* MAT-59: after a purchase or a change, every screen gets the new look straight away (no reload):
   the copies of my profile kept by Points, Users, Math Chat, Messages and Friends are updated, and the
   side bar avatar, the My User avatar card and the avatar builder are redrawn. */
function spread(u){
  var p=MY||{};
  try{if(W.PT&&W.PT.profiles)W.PT.profiles[u]=p;}catch(e){}
  try{if(W.MC&&W.MC.profiles)W.MC.profiles[u]=p;}catch(e){}
  try{if(W.msgProfiles&&typeof W.msgProfiles==='object')W.msgProfiles[u]=p;}catch(e){}
  try{W.USERS_CACHE=null;}catch(e){}
  try{if(W.mxSocialProf)W.mxSocialProf(u,p);}catch(e){}
  try{if(typeof W.loadAvatar==='function')W.loadAvatar();}catch(e){}
  try{if(W.mxAvatarReload)W.mxAvatarReload();}catch(e){}
  try{W.dispatchEvent(new CustomEvent('mx-profile-changed',{detail:{u:u}}));}catch(e){}
}
function use(x,val){
  var u=me();if(!u||!x)return;var up={};
  if(x.emoji)up.emoji=x.emoji;
  if(x.field&&val)up[x.field]=val;
  Promise.resolve(W.fbPatch('/profiles/'+enc(u),up)).then(function(r){if(r==null)throw 0;Object.keys(up).forEach(function(k){MY[k]=up[k];});spread(u);toast('✓ '+T('Saved'),'ok');W.paintPoints();})
    ['catch'](function(){toast(T('Could not save. Check your connection.'),'err');});
}
function buy(x,val){
  var u=me();if(!u||!x)return;
  ask(T('Get')+' '+T(x.t)+' '+T('for')+' '+x.c+' '+T('points')+'?',function(){
    Promise.resolve(W.fbGet('/points/'+enc(u))).then(function(v){
      var n=typeof v==='number'?v:(parseInt(v,10)||0);
      if(n<x.c){toast(T('Not enough points yet.'),'err');throw 'skip';}
      return Promise.resolve(W.fbPut('/points/'+enc(u),{'.sv':{increment:-x.c}})).then(function(r){if(r==null)throw 0;return typeof r==='number'?r:n-x.c;});
    }).then(function(left){
      /* MAT-59: read my profile again first, so avatar changes and chest items since the page opened are kept */
      return load(true).then(function(){return left;});
    }).then(function(left){
      var up={};up['shop/'+x.id]=true;
      if(x.emoji)up.emoji=x.emoji;
      if(x.field)up[x.field]=val||x.pick[0][0];
      if(x.badge)up['badges/'+x.id]=x.badge;
      if(x.title)up.title=x.title;
      if(x.a3){var ix=a3Index(x),own=(MY.avatarItems3d&&MY.avatarItems3d[x.a3[0]])||(A3_START[x.a3[0]]||[0]);own=own.slice();if(ix>-1&&own.indexOf(ix)<0)own.push(ix);up['avatarItems3d/'+x.a3[0]]=own;
        if(ix>-1){var cf=Object.assign({},(W.mxAvatar3D&&W.mxAvatar3D.DEF)||{},MY.avatar3d||{});cf[x.a3[0]]=ix;up.avatar3d=cf;}}   /* wear it straight away */
      return Promise.resolve(W.fbPatch('/profiles/'+enc(u),up)).then(function(){
        return load(true).then(function(){spread(u);if(W.PT&&W.PT.points)W.PT.points[u]=left;toast(T('It’s yours!')+' '+T(x.t),'ok');W.paintPoints();});
      });
    })['catch'](function(e){if(e!=='skip')toast(T('Could not save. Check your connection.'),'err');});
  });
}

/* plug in once the app's Points code is there */
(function hook(n){
  if(typeof W.paintPtMain!=='function'||typeof W.paintPoints!=='function'){if(n<80)setTimeout(function(){hook(n+1);},100);return;}
  if(W.paintPtMain.__mx)return;
  origMain=W.paintPtMain;
  W.paintPtMain=paintMain;W.paintPtMain.__mx=1;
  W.paintPoints=function(){load().then(paintPoints,paintPoints);};
})(0);

/* ---------- translations ---------- */
var L={fr:{'How to earn':'Comment gagner','Rewards shop':'Boutique de récompenses','Requests':'Demandes','Your points':'Tes points','Next reward:':'Prochaine récompense :','to go':'à gagner','You can get anything in the shop!':'Tu peux tout prendre dans la boutique ! 🎉',
  'Math avatar items':'Objets maths pour l’avatar','More avatar items':'Autres objets d’avatar','Math item for your 3D avatar':'Objet maths pour ton avatar 3D','Graduation cap':'Toque de diplômé','π crown':'Couronne π','Idea bulb':'Ampoule à idées','Calculator':'Calculatrice','Number orbit':'Orbite de nombres','∞ halo':'Auréole ∞','Get it in the Rewards shop (Points)':'À prendre dans la boutique de récompenses (Points)','Style':'Style','Stickers':'Stickers','Badges and more':'Badges et plus','Math avatar':'Avatar maths','For your 3D avatar':'Pour ton avatar 3D',
  'Wizard hat':'Chapeau de sorcier','Crown':'Couronne','Headphones':'Casque','Name colour':'Couleur du nom','Your name in colour on the Points board':'Ton nom en couleur sur le tableau des points','Profile frame':'Cadre de profil','A ring around your avatar':'Un anneau autour de ton avatar',
  'Bonus sticker pack':'Pack de stickers bonus','3 more animated stickers in Math Chat':'3 stickers animés de plus dans Math Chat','Colour themes':'Thèmes de couleur','The theme picker, unlocked for good':'Le choix du thème, débloqué pour toujours',
  'Math Star badge':'Badge Étoile des maths','Puzzle Pro badge':'Badge Pro des énigmes','Shown next to your name':'Affiché à côté de ton nom','Club Legend title':'Titre Légende du club','A title under your name':'Un titre sous ton nom','Club Legend':'Légende du club',
  'Get it':'Je le prends','Need':'Il faut','Yours':'À toi','In use':'Utilisé','Use it':'L’utiliser','Get':'Prendre','for':'pour','Not enough points yet.':'Pas encore assez de points.','It’s yours!':'C’est à toi !','Saved':'Enregistré',
  'Do a step of your Math Learn course':'Fais une étape de ton parcours Math Learn','Open the chests in Math Learn':'Ouvre les coffres dans Math Learn','Finish a lesson':'Termine une leçon','Create a lesson for the club':'Crée une leçon pour le club','Teach the club something new':'Apprends quelque chose de nouveau au club','Play the events the owner starts':'Joue aux événements lancés par le propriétaire','The owner and managers can also give points for great work.':'Le propriétaire et les responsables peuvent aussi donner des points pour du beau travail.',
  'Pink':'Rose','Purple':'Violet','Blue':'Bleu','Green':'Vert','Orange':'Orange','Gold':'Or','Rainbow':'Arc-en-ciel','Galaxy':'Galaxie'},
 ar:{'How to earn':'كيف تربح','Rewards shop':'متجر الجوائز','Requests':'الطلبات','Your points':'نقاطك','Next reward:':'الجائزة التالية:','to go':'متبقية','You can get anything in the shop!':'يمكنك أخذ أي شيء من المتجر! 🎉','Math avatar items':'أغراض رياضيات للأفاتار','More avatar items':'أغراض أفاتار أخرى','Get it in the Rewards shop (Points)':'احصل عليه من متجر الجوائز (النقاط)','Style':'الأسلوب','Stickers':'ملصقات','Badges and more':'شارات والمزيد','Get it':'خذها','Need':'تحتاج','Yours':'لك','In use':'مستخدم','Use it':'استخدمه','Colour themes':'سمات الألوان','Name colour':'لون الاسم','Profile frame':'إطار الملف','Bonus sticker pack':'حزمة ملصقات إضافية','Not enough points yet.':'لا تكفي النقاط بعد.','It’s yours!':'أصبحت لك!'},
 es:{'How to earn':'Cómo ganar','Rewards shop':'Tienda de premios','Requests':'Solicitudes','Your points':'Tus puntos','Next reward:':'Próximo premio:','to go':'para conseguirlo','You can get anything in the shop!':'¡Puedes conseguir todo en la tienda! 🎉','Math avatar items':'Objetos de mates para el avatar','More avatar items':'Más objetos de avatar','Get it in the Rewards shop (Points)':'Consíguelo en la tienda de premios (Puntos)','Style':'Estilo','Stickers':'Stickers','Badges and more':'Insignias y más','Get it':'Lo quiero','Need':'Faltan','Yours':'Tuyo','In use':'En uso','Use it':'Usarlo','Colour themes':'Temas de color','Name colour':'Color del nombre','Profile frame':'Marco de perfil','Bonus sticker pack':'Pack de stickers extra','Not enough points yet.':'Aún no tienes puntos suficientes.','It’s yours!':'¡Es tuyo!'}};
(function merge(){try{if(!W.I18N)return;Object.keys(L).forEach(function(l){var d=W.I18N[l]||(W.I18N[l]={});Object.keys(L[l]).forEach(function(k){if(d[k]===undefined)d[k]=L[l][k];});});}catch(e){}})();
})(window,document);
