/* =====================================================================
   1.2.8 (44), MAT-51: animated MATIX stickers.
   - Math Chat: a "MATIX" row at the top of the sticker picker. A sticker is sent as an ordinary sticker
     message whose text is a short English line (STK[].fb), so the message format does not change and
     older apps (1.2.7 and before) show that line. This app recognises the line and plays the animation,
     with the caption in the reader's language (English, French, Arabic, Spanish).
   - Home: the "1 + 1 = ain't 21 … MATIX!" sticker (tap it to play it again).
   - A sticker animates once when it arrives (and again when tapped). With Reduce motion (More → Easier to use,
     or the system setting) it shows its last picture without moving.
   ===================================================================== */
(function(W,D){
'use strict';
function lang(){var l='en';try{l=localStorage.getItem('matix_lang')||'en';}catch(e){}return /^(fr|ar|es)$/.test(l)?l:'en';}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function cap(o){return o[lang()]||o.en;}

var STK=[
  {id:'121',fb:'🧮 1 + 1 ain’t 21 … MATIX!',c:{en:'ain’t 21!',fr:'c’est pas 21 !',ar:'مش 21!',es:'¡no es 21!'},
    html:function(){return '<div class="stk-eq">1 + 1 = <span class="stk-21">21</span></div><div class="stk-cap stk-c1">'+E(cap(this.c))+'</div><div class="stk-big">MATIX!</div>';}},
  {id:'best',fb:'⭐ MATIX is the best!',c:{en:'is the best!',fr:'est le meilleur !',ar:'هو الأفضل!',es:'¡es lo mejor!'},
    html:function(){return '<div class="stk-word">'+'MATIX'.split('').map(function(ch,i){return '<i style="--i:'+i+'">'+ch+'</i>';}).join('')+'</div><div class="stk-cap">'+E(cap(this.c))+'</div><b class="stk-spark" aria-hidden="true">✨</b>';}},
  {id:'owl',fb:'🦉 Math time!',c:{en:'Math time!',fr:'C’est l’heure des maths !',ar:'وقت الرياضيات!',es:'¡Hora de mates!'},
    html:function(){return '<div class="stk-owle">🦉</div><div class="stk-ops" aria-hidden="true"><i>+</i><i>×</i><i>÷</i></div><div class="stk-cap">'+E(cap(this.c))+'</div>';}},
  {id:'nailed',fb:'✅ Nailed it!',c:{en:'Nailed it!',fr:'Trop fort !',ar:'أحسنت!',es:'¡Lo clavé!'},
    html:function(){return '<div class="stk-tick">✔</div><div class="stk-conf" aria-hidden="true">'+[0,1,2,3,4,5,6,7].map(function(i){return '<i style="--i:'+i+'"></i>';}).join('')+'</div><div class="stk-cap">'+E(cap(this.c))+'</div>';}},
  {id:'brain',fb:'🧠 Brain loading… 100%',c:{en:'Brain loading…',fr:'Cerveau en charge…',ar:'الدماغ يعمل…',es:'Cerebro cargando…'},
    html:function(){return '<div class="stk-braine">🧠</div><div class="stk-cap">'+E(cap(this.c))+'</div><div class="stk-bar"><i></i></div><div class="stk-pct">100%</div>';}},
  {id:'pi',fb:'🥳 π-rty time!',c:{en:'π-rty time!',fr:'C’est la fête π !',ar:'حفلة π!',es:'¡Fiesta π!'},
    html:function(){return '<div class="stk-lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="stk-pie">π</div><div class="stk-cap">'+E(cap(this.c))+'</div>';}},
  /* MAT-54: the bonus pack (Points → Rewards shop). Everyone sees them play; only owners have them in the picker. */
  {id:'gg',pack:2,fb:'🎮 GG! Good game!',c:{en:'Good game!',fr:'Bien joué !',ar:'لعبة رائعة!',es:'¡Buen juego!'},
    html:function(){return '<div class="stk-gge">🎮</div><div class="stk-ggt">GG!</div><div class="stk-cap">'+E(cap(this.c))+'</div>';}},
  {id:'divide',pack:2,fb:'➗ Divide and conquer!',c:{en:'Divide and conquer!',fr:'Diviser pour régner !',ar:'فرّق تَسُد!',es:'¡Divide y vencerás!'},
    html:function(){return '<div class="stk-dive">÷</div><div class="stk-cap">'+E(cap(this.c))+'</div>';}},
  {id:'zero',pack:2,fb:'😎 Zero problems!',c:{en:'Zero problems!',fr:'Zéro problème !',ar:'صفر مشاكل!',es:'¡Cero problemas!'},
    html:function(){return '<div class="stk-zeroe">0<span>😎</span></div><div class="stk-cap">'+E(cap(this.c))+'</div>';}}
];
var BY_FB={};STK.forEach(function(s){BY_FB[s.fb]=s;});

/* a sticker card. still = show the last picture (no animation). */
function card(s,still){
  return '<div class="stk stk-'+s.id+(still?' stk-still':'')+'" role="img" aria-label="'+E(s.fb)+'">'+s.html()+'</div>';
}
function replay(el){var k=el.querySelector('.stk');if(!k)return;k.classList.remove('stk-still');var p=k.parentNode,n=k.cloneNode(true);p.replaceChild(n,k);}

/* ---------- styles ---------- */
var css=D.createElement('style');css.id='mxStkCss';
css.textContent=''
  +'.stk{position:relative;width:170px;min-height:120px;padding:14px 12px;border-radius:22px;overflow:hidden;color:#fff;text-align:center;font-weight:900;line-height:1.1;'
    +'background:linear-gradient(135deg,#f97316,#ec4899 55%,#8b5cf6);box-shadow:0 8px 20px -10px rgba(236,72,153,.7);user-select:none;-webkit-user-select:none}'
  +'.stk-cap{font-size:.95rem;margin-top:6px}'
  /* 1: 1 + 1 = 21?  ain't 21!  MATIX! */
  +'.stk-121 .stk-eq{font-size:1.5rem}.stk-21{position:relative;display:inline-block}'
  +'.stk-21::after{content:"";position:absolute;left:-4px;right:-4px;top:50%;height:4px;border-radius:2px;background:#fde047;transform:rotate(-12deg)}'
  +'.stk-121 .stk-big{font-size:2rem;margin-top:4px;letter-spacing:1px;color:#fde047;text-shadow:0 3px 0 rgba(0,0,0,.18)}'
  +'.stk-121:not(.stk-still) .stk-21::after{animation:stkStrike .45s .7s both}'
  +'.stk-121:not(.stk-still) .stk-21{animation:stkWob .5s 1.1s both}'
  +'.stk-121:not(.stk-still) .stk-c1{animation:stkIn .4s 1.2s both}'
  +'.stk-121:not(.stk-still) .stk-big{animation:stkPop .55s 1.7s cubic-bezier(.3,1.6,.5,1) both}'
  /* 2: MATIX is the best */
  +'.stk-best .stk-word{font-size:2.2rem;letter-spacing:1px;margin-top:8px}.stk-best .stk-word i{display:inline-block;font-style:normal}'
  +'.stk-best:not(.stk-still) .stk-word i{animation:stkDrop .5s calc(var(--i)*.12s) cubic-bezier(.3,1.6,.5,1) both}'
  +'.stk-spark{position:absolute;top:8px;right:10px;font-size:1.4rem}.stk-best:not(.stk-still) .stk-spark{animation:stkSpin 1s .8s both}'
  /* 3: owl, math time */
  +'.stk-owle{font-size:3rem;display:inline-block;transform-origin:50% 90%}'
  +'.stk-ops i{position:absolute;font-style:normal;font-size:1.2rem;opacity:.8}.stk-ops i:nth-child(1){top:12px;left:14px}.stk-ops i:nth-child(2){top:22px;right:16px}.stk-ops i:nth-child(3){top:58px;left:20px}'
  +'.stk-owl:not(.stk-still) .stk-owle{animation:stkWave 1s 2 ease-in-out}'
  +'.stk-owl:not(.stk-still) .stk-ops i{animation:stkFloat 1.6s ease-in-out 2}'
  /* 4: nailed it */
  +'.stk-nailed{background:linear-gradient(135deg,#22c55e,#14b8a6)}.stk-tick{font-size:3rem}'
  +'.stk-nailed:not(.stk-still) .stk-tick{animation:stkPop .6s cubic-bezier(.3,1.6,.5,1) both}'
  +'.stk-conf i{position:absolute;top:40px;left:50%;width:8px;height:8px;border-radius:2px;background:hsl(calc(var(--i)*45),95%,60%);opacity:0;transform:rotate(calc(var(--i)*45deg)) translateY(-46px)}'
  +'.stk-nailed:not(.stk-still) .stk-conf i{animation:stkBurst .9s .2s ease-out both}'
  /* 5: brain loading */
  +'.stk-braine{font-size:2.6rem}.stk-bar{height:12px;margin:6px 8px 0;border-radius:99px;background:rgba(255,255,255,.3);overflow:hidden}.stk-bar i{display:block;height:100%;width:100%;border-radius:99px;background:#fde047}'
  +'.stk-pct{margin-top:4px;font-size:1.1rem;color:#fde047}'
  +'.stk-brain:not(.stk-still) .stk-bar i{animation:stkFill 1.6s .2s ease-out both}.stk-brain:not(.stk-still) .stk-pct{animation:stkPop .4s 1.8s both}'
  /* 6: pi party */
  +'.stk-pi{background:linear-gradient(135deg,#6366f1,#ec4899)}.stk-pie{font-size:3.2rem;display:inline-block;margin-top:6px}'
  +'.stk-lights{display:flex;justify-content:space-around;margin:-4px 0 2px}.stk-lights i{width:10px;height:10px;border-radius:50%;background:#fde047}'
  +'.stk-lights i:nth-child(2){background:#22d3ee}.stk-lights i:nth-child(3){background:#a3e635}.stk-lights i:nth-child(4){background:#f472b6}.stk-lights i:nth-child(5){background:#fb923c}'
  +'.stk-pi:not(.stk-still) .stk-pie{animation:stkDance .5s 4 ease-in-out}.stk-pi:not(.stk-still) .stk-lights i{animation:stkBlink .5s 4 calc(var(--d,0)*1s)}'
  +'.stk-lights i:nth-child(even){--d:.25}'
  /* bonus pack */
  +'.stk-gg{background:linear-gradient(135deg,#0ea5e9,#6366f1)}.stk-gge{font-size:2.4rem}.stk-ggt{font-size:1.9rem;color:#fde047}'
  +'.stk-gg:not(.stk-still) .stk-gge{animation:stkWave .6s 3}.stk-gg:not(.stk-still) .stk-ggt{animation:stkPop .5s .3s cubic-bezier(.3,1.6,.5,1) both}'
  +'.stk-divide{background:linear-gradient(135deg,#16a34a,#0ea5e9)}.stk-dive{font-size:3.4rem;display:inline-block}.stk-divide:not(.stk-still) .stk-dive{animation:stkSpin .9s cubic-bezier(.3,1.4,.5,1) both}'
  +'.stk-zero{background:linear-gradient(135deg,#8b5cf6,#ec4899)}.stk-zeroe{position:relative;display:inline-block;font-size:3.4rem}.stk-zeroe span{position:absolute;left:50%;top:38%;transform:translateX(-50%);font-size:1.3rem}'
  +'.stk-zero:not(.stk-still) .stk-zeroe span{animation:stkDrop .6s .3s cubic-bezier(.3,1.6,.5,1) both}'
  +'.stk-row .stk-gge,.stk-row .stk-dive,.stk-row .stk-zeroe{font-size:1.8rem}.stk-row .stk-ggt{font-size:1rem}'
  /* chat and picker */
  +'.mc-b.sticker.stk-host{background:none!important;box-shadow:none!important;padding:0!important;cursor:pointer}'
  +'.mc-b.sticker.stk-host .stk{width:150px;min-height:110px;font-size:.92em}'
  +'.stk-word,.stk-121 .stk-big,.stk-121 .stk-eq{white-space:nowrap}.mc-b.sticker.stk-host .stk-best .stk-word{font-size:1.8rem}.mc-b.sticker.stk-host .stk-121 .stk-big{font-size:1.55rem}.mc-b.sticker.stk-host .stk-121 .stk-eq{font-size:1.3rem}'
  +'.stk-row{display:flex;gap:8px;overflow-x:auto;padding:6px 2px 10px;margin-bottom:6px;border-bottom:1px solid var(--border,rgba(0,0,0,.08))}'
  +'.stk-row button{flex:0 0 auto;padding:0;border:0;background:none;cursor:pointer;border-radius:18px}'
  +'.stk-row .stk{width:96px;min-height:78px;padding:8px 6px;border-radius:16px;font-size:.6rem}.stk-row .stk-cap{font-size:.62rem}'
  +'.stk-row .stk-121 .stk-eq{font-size:.95rem}.stk-row .stk-121 .stk-big{font-size:1.2rem}.stk-row .stk-best .stk-word{font-size:1.3rem}'
  +'.stk-row .stk-owle,.stk-row .stk-tick,.stk-row .stk-braine{font-size:1.8rem}.stk-row .stk-pie{font-size:2rem}.stk-row .stk-ops,.stk-row .stk-conf,.stk-row .stk-spark{display:none}'
  /* Home */
  +'.mh-stk{display:flex;justify-content:center;margin:10px 0 2px}.mh-stk button{padding:0;border:0;background:none;cursor:pointer;border-radius:22px}'
  +'.mh-stk .stk{width:min(320px,86vw);min-height:0;padding:12px 16px;display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:12px;text-align:left}'
  +'.mh-stk .stk-121 .stk-eq{font-size:1.35rem;grid-column:1}.mh-stk .stk-121 .stk-c1{grid-column:1;margin-top:2px}.mh-stk .stk-121 .stk-big{grid-column:2;grid-row:1/3;font-size:2.3rem;text-align:center}'
  /* keyframes */
  +'@keyframes stkStrike{from{transform:rotate(-12deg) scaleX(0)}to{transform:rotate(-12deg) scaleX(1)}}'
  +'@keyframes stkWob{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}'
  +'@keyframes stkIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'
  +'@keyframes stkPop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}'
  +'@keyframes stkDrop{from{opacity:0;transform:translateY(-30px)}to{opacity:1;transform:none}}'
  +'@keyframes stkSpin{from{opacity:0;transform:scale(0) rotate(-180deg)}to{opacity:1;transform:none}}'
  +'@keyframes stkWave{0%,100%{transform:rotate(0)}25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}'
  +'@keyframes stkFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}'
  +'@keyframes stkBurst{0%{opacity:1;transform:rotate(calc(var(--i)*45deg)) translateY(0)}100%{opacity:0;transform:rotate(calc(var(--i)*45deg)) translateY(-60px)}}'
  +'@keyframes stkFill{from{width:0}to{width:100%}}'
  +'@keyframes stkDance{0%,100%{transform:rotate(-10deg) scale(1)}50%{transform:rotate(10deg) scale(1.12)}}'
  +'@keyframes stkBlink{0%,100%{opacity:1}50%{opacity:.25}}'
  /* Reduce motion: the last picture, no movement */
  +'body.no-motion .stk *,body.no-motion .stk{animation:none!important}'
  +'@media (prefers-reduced-motion:reduce){.stk *,.stk{animation:none!important}}';
D.head.appendChild(css);

/* ---------- Math Chat: the picker row ---------- */
function addRow(){
  var g=D.getElementById('mcGridS');if(!g||g.previousElementSibling&&g.previousElementSibling.classList.contains('stk-row'))return;
  var row=D.createElement('div');row.className='stk-row';
  STK.forEach(function(s){
    if(s.pack&&!(W.mxShop&&W.mxShop.owns('stk'+s.pack)))return;   /* bonus pack: only for those who got it in the Rewards shop */
    var b=D.createElement('button');b.type='button';b.title=s.fb;b.innerHTML=card(s,true);
    b.onclick=function(){try{W.mcSend('sticker',s.fb);if(W.mcTogglePick)W.mcTogglePick(null);}catch(e){}};
    row.appendChild(b);
  });
  g.parentNode.insertBefore(row,g);
}
/* ---------- Math Chat: show stickers as animations (only new ones play; tap one to play it again) ---------- */
var SEEN={who:null,n:0};
function decorate(){
  var box=D.getElementById('mcMsgs');if(!box)return;
  var who=(W.MC&&W.MC.who)||'';
  var list=box.querySelectorAll('.mc-b.sticker');
  if(SEEN.who!==who){SEEN.who=who;SEEN.n=list.length;}   /* opening a chat: the stickers already there do not all play at once */
  /* the bubbles are drawn in the same order as the sticker messages (the shown text can differ: "MATIX" becomes the logo) */
  var msgs=((W.MC&&W.MC.msgs)||[]).filter(function(m){return m&&m.type==='sticker';});
  for(var i=0;i<list.length;i++){
    var b=list[i];if(b.classList.contains('stk-host'))continue;
    var m=msgs.length===list.length?msgs[i]:null,del=b.querySelector('.mc-del'),s=m?BY_FB[String(m.text||'').trim()]:null;
    if(!s)continue;
    b.classList.add('stk-host');
    b.innerHTML=(del?del.outerHTML:'')+card(s,i<SEEN.n);
    b.onclick=function(e){if(e.target.closest('.mc-del'))return;replay(this);};
  }
  if(list.length>SEEN.n)SEEN.n=list.length;
}
var mo=new MutationObserver(function(){addRow();decorate();});
function watch(){if(D.body)mo.observe(D.body,{childList:true,subtree:true});else setTimeout(watch,50);}
watch();

/* ---------- Home ---------- */
W.mxStickers={list:STK,card:card,
  home:function(box){if(!box)return;var s=STK[0];box.innerHTML='<button type="button" title="'+E(s.fb)+'">'+card(s,false)+'</button>';box.firstChild.onclick=function(){replay(this);};}};
})(window,document);
