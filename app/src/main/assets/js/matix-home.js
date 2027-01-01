/* =====================================================================
   Matix Home (1.2.2): one clean screen.
   Greeting, your course progress (steps, points, streak), one big
   Find my level / Continue my course button, and big tiles for the rest.
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function course(){try{return JSON.parse(localStorage.getItem('mx_ml5_'+(W.ME||'guest'))||'null')||{};}catch(e){return {};}}

var UNITS=[['Basics of math','🔢',['arith','neg','ops'],'#ec4899'],['Fractions & decimals','🍕',['frac','dec'],'#f59e0b'],['Algebra & powers','🔍',['alg','pow'],'#6366f1'],['Shapes & data','📐',['geo','stat'],'#14b8a6']];
function unitsHtml(S){
  var nodes=S.course||[];
  return '<h2 class="mh-h">📚 '+E(T('Your units'))+'</h2><div class="mh-units">'+UNITS.map(function(u,i){
    var un=nodes.filter(function(n){return n.unit===i;}),d=un.filter(function(n){return (S.done||{})[n.id];}).length,p=un.length?Math.round(100*d/un.length):0;
    return '<button type="button" class="mh-unit" data-unit="'+i+'" style="--uc:'+u[3]+'"><span class="mh-uic">'+u[1]+'</span><small>'+E(T('Unit'))+' '+(i+1)+'</small><b>'+E(T(u[0]))+'</b>'
      +'<span class="mh-ubar"><i style="width:'+p+'%"></i></span><small>'+p+'%</small></button>';}).join('')+'</div>';
}
/* MAT-49: tips under the main button */
var TIPS_LEVEL=['It takes about 3 minutes.','No grades and no pressure: it only finds where you start.','Not sure? Pick your best guess. Matix adjusts as you go.','Every answer shows right away if it is right.','You can take it again any time in Math Learn.'];
var TIPS_COURSE=['One step a day keeps your streak going 🔥','Every chapter ends with a game. Win it to finish the chapter!','Stuck? Watch the lesson video, then try again.','Too easy or too hard? Take Find my level again in Math Learn.','Right answers give you ⭐ points to spend on themes.'];
(function(){
  var L={fr:{'Tip':'Astuce','All games':'Tous les jeux','Your course':'Ton parcours','Talk math':'Parle maths','Your crew':'Ta bande','Win rewards':'Gagne des cadeaux',
    'It takes about 3 minutes.':'Ça prend environ 3 minutes.','No grades and no pressure: it only finds where you start.':'Pas de notes, pas de stress : ça trouve juste par où commencer.','Not sure? Pick your best guess. Matix adjusts as you go.':'Pas sûr ? Choisis ta meilleure idée. Matix s’adapte en route.','Every answer shows right away if it is right.':'Chaque réponse montre tout de suite si elle est juste.','You can take it again any time in Math Learn.':'Tu peux le refaire quand tu veux dans Math Learn.',
    'One step a day keeps your streak going 🔥':'Une étape par jour garde ta série 🔥','Every chapter ends with a game. Win it to finish the chapter!':'Chaque chapitre finit par un jeu. Gagne-le pour finir le chapitre !','Stuck? Watch the lesson video, then try again.':'Bloqué ? Regarde la vidéo de la leçon, puis réessaie.','Too easy or too hard? Take Find my level again in Math Learn.':'Trop facile ou trop dur ? Refais « Trouver mon niveau » dans Math Learn.','Right answers give you ⭐ points to spend on themes.':'Les bonnes réponses donnent des ⭐ points pour des thèmes.'},
   ar:{'Tip':'نصيحة','All games':'كل الألعاب','Your course':'مسارك','Talk math':'تحدّث رياضيات','Your crew':'أصحابك','Win rewards':'اربح جوائز',
    'It takes about 3 minutes.':'يستغرق نحو 3 دقائق.','No grades and no pressure: it only finds where you start.':'لا علامات ولا ضغط: فقط يحدّد من أين تبدأ.','Not sure? Pick your best guess. Matix adjusts as you go.':'غير متأكد؟ اختر أفضل تخمين لك، وMatix يتكيّف معك.','Every answer shows right away if it is right.':'كل إجابة تُظهر فورًا إن كانت صحيحة.','You can take it again any time in Math Learn.':'يمكنك إعادته في أي وقت من Math Learn.',
    'One step a day keeps your streak going 🔥':'خطوة واحدة يوميًا تحافظ على سلسلتك 🔥','Every chapter ends with a game. Win it to finish the chapter!':'كل فصل ينتهي بلعبة. اربحها لتُنهي الفصل!','Stuck? Watch the lesson video, then try again.':'عالق؟ شاهد فيديو الدرس ثم حاول مجددًا.','Too easy or too hard? Take Find my level again in Math Learn.':'سهل جدًا أو صعب جدًا؟ أعد «اعرف مستواي» في Math Learn.','Right answers give you ⭐ points to spend on themes.':'الإجابات الصحيحة تعطيك نقاط ⭐ لشراء السمات.'},
   es:{'Tip':'Consejo','All games':'Todos los juegos','Your course':'Tu curso','Talk math':'Habla de mates','Your crew':'Tu pandilla','Win rewards':'Gana premios',
    'It takes about 3 minutes.':'Tarda unos 3 minutos.','No grades and no pressure: it only finds where you start.':'Sin notas ni presión: solo busca por dónde empezar.','Not sure? Pick your best guess. Matix adjusts as you go.':'¿No estás seguro? Elige lo que creas. Matix se adapta.','Every answer shows right away if it is right.':'Cada respuesta muestra al momento si es correcta.','You can take it again any time in Math Learn.':'Puedes repetirlo cuando quieras en Math Learn.',
    'One step a day keeps your streak going 🔥':'Un paso al día mantiene tu racha 🔥','Every chapter ends with a game. Win it to finish the chapter!':'Cada capítulo termina con un juego. ¡Gánalo para terminarlo!','Stuck? Watch the lesson video, then try again.':'¿Atascado? Mira el vídeo de la lección y vuelve a intentarlo.','Too easy or too hard? Take Find my level again in Math Learn.':'¿Muy fácil o muy difícil? Repite «Encontrar mi nivel» en Math Learn.','Right answers give you ⭐ points to spend on themes.':'Las respuestas correctas te dan ⭐ puntos para temas.'}};
  function merge(){try{if(!W.I18N)return;Object.keys(L).forEach(function(l){var d=W.I18N[l]||(W.I18N[l]={});Object.keys(L[l]).forEach(function(k){if(d[k]===undefined)d[k]=L[l][k];});});}catch(e){}}
  merge();setTimeout(merge,0);
})();
/* MAT-78: the games row is back on Home, for everyone (also before Find my level) */
function gamesHtml(){
  /* 1.3.0: every story game, the chapter games first */
  var list=(W.mxRunner&&W.mxRunner.list)||[];
  return list.map(function(g){var th=(W.mxRunner.themes[g.topic])||{sky:['#333','#555']};
    return '<button type="button" class="mh-game" data-play="'+E(g.id)+'" data-topic="'+E(g.topic)+'" style="background:linear-gradient(160deg,'+th.sky[0]+','+th.sky[1]+')"><span>'+(g.img?'<img alt="" src="'+g.img+'" style="width:1.3em;height:1.3em;object-fit:contain">':g.icon)+'</span><b>'+E(T(g.name))+'</b></button>';}).join('');
}
function topicLevel(t){var S=course();var v=(S.levels||{})[t];return Math.max(1,Math.min(3,v||1));}
function render(c){
  var S=course(),steps=(S.course||[]).length,done=Object.keys(S.done||{}).length,placed=!!S.placed&&steps>0;
  var pct=steps?Math.round(100*done/steps):0,greet='';try{greet=W.lbGreeting();}catch(e){}
  var tiles=[['learn','🦉','Math Learn','Your course'],['chat','🧮','Math Chat','Talk with friends'],
    ['friends','🤝','Friends','Add and see friends'],['messages','🔔','Inbox','News and replies'],['myuser','👤','My User','Profile and settings']];
  try{if(W.STATIC&&W.STATIC.some(function(s){return s.kind==='teacher';}))tiles.push(['teacher','🍎','Teacher','Classes and homework']);}catch(e){}
  /* MAT-44: a simpler Home. One card with the main button, four tiles, your units; everything else is in More. */
  c.innerHTML='<div class="mh mh-easy">'
    +'<section class="mh-hero">'
      +'<div class="mh-mascot" aria-hidden="true">🦉</div><div class="mh-hi">'+E(greet||T('Hi!'))+'</div>'
      +(placed?'<div class="mh-prog"><div class="mh-bar"><i style="width:'+pct+'%"></i></div><span>'+done+' / '+steps+'</span></div>'
        +'<div class="mh-stats"><span>⭐ <b>'+(S.xp||0)+'</b></span><span>🔥 <b>'+((S.streak&&S.streak.n)||0)+'</b></span></div>'
        :'<p>'+E(T('A few quick questions, then your own course with a game for every chapter.'))+'</p>')
      +'<button type="button" class="mh-go" id="mhGo">'+(placed?'🦉 '+E(T('Continue my course')):'🧭 '+E(T('Find my level')))+' →</button>'
      +'<button type="button" class="mh-tip" id="mhTip" aria-live="polite"><b>💡 '+E(T('Tip'))+'</b><span></span></button></section>'
    +'<div class="mh-stk" id="mhStk"></div>'   /* MAT-51: the animated "1 + 1 = ain’t 21 … MATIX!" sticker */
    +'<div id="mxhw" class="mxc-hw"></div>'
    +'<div class="mh-quick">'+[['learn','🦉','Math Learn','#f97316','Your course'],['chat','🧮','Math Chat','#0ea5e9','Talk math'],['friends','🤝','Friends','#22c55e','Your crew'],['points','⭐','Points','#f59e0b','Win rewards']].map(function(q){
        return '<button type="button" class="mh-q" data-k="'+q[0]+'" style="--qc:'+q[3]+'"><span>'+mxNav(q[0],24,q[1])+'</span><b>'+E(T(q[2]))+'</b><small>'+E(T(q[4]))+'</small></button>';}).join('')+'</div>'
    +'<h2 class="mh-h">🎮 '+E(T('Games'))+'<button type="button" class="mh-all" id="mhAllGames">'+E(T('All games'))+' ›</button></h2><div class="mh-row" id="mhGames">'+gamesHtml()+'</div>'
    +(placed?unitsHtml(S):'')
    +'<div id="lbFeat"></div>'
    +'<div class="mh-links"><button type="button" class="mh-link" id="mhMore">'+mxNav('more',18)+' '+E(T('More'))+'</button>'
      +'<button type="button" class="mh-link" id="mhAd">'+mxNav('play',18)+' '+E(T('Matix in 35 seconds'))+'</button>'
      +(W.isOwner&&W.isOwner()?'<button type="button" class="mh-link" id="lbFeatAdd">'+mxNav('plus',18)+' '+E(T('Featured'))+'</button>':'')+'</div>'
    +'</div>';
  c.querySelectorAll('[data-play]').forEach(function(b){b.onclick=function(){try{W.mxRunner.play(b.dataset.play,{L:topicLevel(b.dataset.topic)});}catch(e){}};});
  c.querySelectorAll('[data-vid]').forEach(function(b){b.onclick=function(){try{W.mxCourse.open(b.dataset.vid);}catch(e){}};});
  c.querySelectorAll('[data-unit]').forEach(function(b){b.onclick=function(){W.openTab({kind:'learn'});};});
  D.getElementById('mhAllGames').onclick=function(){W.openTab({kind:'games'});};
  D.getElementById('mhGo').onclick=function(){W.openTab({kind:'learn'});};
  (function stk(n){var b=D.getElementById('mhStk');if(!b)return;if(W.mxStickers)W.mxStickers.home(b);else if(n<20)setTimeout(function(){stk(n+1);},150);})(0);
  /* MAT-49: short tips about Find my level (or the course, once placed). Tap for the next one. */
  var tips=placed?TIPS_COURSE:TIPS_LEVEL,ti=Math.floor(Math.random()*tips.length),tipEl=D.getElementById('mhTip');
  function showTip(){var sp=tipEl&&tipEl.querySelector('span');if(sp){sp.textContent=T(tips[ti%tips.length]);tipEl.classList.remove('mh-pop');void tipEl.offsetWidth;tipEl.classList.add('mh-pop');}}
  showTip();if(tipEl)tipEl.onclick=function(){ti++;showTip();};
  D.getElementById('mhAd').onclick=openAd;
  D.getElementById('mhMore').onclick=function(){try{if(W.mxMenu)W.mxMenu.open(this);}catch(e){}};
  c.querySelectorAll('[data-findlevel]').forEach(function(b){b.onclick=function(){W.openTab({kind:'learn'});};});
  /* #26: 📝 homework from the teacher (students a teacher made); stays hidden for everyone else */
  try{if(W.mxArcade&&W.mxArcade.homework)W.mxArcade.homework(c);}catch(e){}
  /* MAT-44: Featured only when the owner picked something, as small chips (no big default posters) */
  try{if(typeof W.fbGet==='function')W.fbGet('/home/featured').then(function(o){
    var box=D.getElementById('lbFeat');if(!box||!box.isConnected)return;
    var list=Object.keys(o||{}).map(function(k){var it=o[k]||{};it._k=k;return it;}).sort(function(a,b){return (a.order||a.at||0)-(b.order||b.at||0);});
    if(!list.length){box.innerHTML='';return;}
    box.innerHTML='<h2 class="mh-h">⭐ '+E(T('Featured'))+'</h2><div class="mh-feat">'+list.map(function(it,i){return '<button type="button" class="mh-fchip" data-f="'+i+'"><span>'+E(it.icon||'⭐')+'</span><b>'+E(it.title||'')+'</b></button>';}).join('')+'</div>';
    box.querySelectorAll('[data-f]').forEach(function(b){b.onclick=function(){try{W.lbOpenTarget(list[+b.dataset.f].open);}catch(e){}};});
  });}catch(e){}
  if(D.getElementById('lbFeatAdd'))D.getElementById('lbFeatAdd').onclick=function(){try{W.lbFeatModal();}catch(e){}};
  c.querySelectorAll('.mh-q').forEach(function(b){b.onclick=function(){W.openTab({kind:b.dataset.k});};});
  c.querySelectorAll('.mh-tile').forEach(function(b){b.onclick=function(){W.openTab({kind:b.dataset.k});};});
}
W.renderHome=render;

/* the 35-second Matix ad: tall on phones, wide on tablets, unfolded foldables and Mac (like the lessons) */
function openAd(){
  if(D.getElementById('mhAdPl'))return;
  var tall=W.innerHeight>W.innerWidth*1.25,ov=D.createElement('div');ov.id='mhAdPl';ov.className='mh-adpl';
  ov.innerHTML='<button type="button" class="mh-adx" aria-label="'+E(T('Close'))+'">✕</button><video controls autoplay playsinline poster="vids/matix-ad/matix-ad.jpg" src="vids/matix-ad/matix-ad'+(tall?'-tall':'')+'.mp4"></video>';
  D.body.appendChild(ov);
  var v=ov.querySelector('video'),pushed=false;
  v.addEventListener('error',function(){if(/-tall\.mp4$/.test(v.getAttribute('src')||'')){v.src='vids/matix-ad/matix-ad.mp4';v.play().catch(function(){});}});
  function close(fromBack){try{v.pause();}catch(e){}ov.remove();W.removeEventListener('popstate',onPop);D.removeEventListener('keydown',onKey);if(!fromBack&&pushed){try{history.back();}catch(e){}}}
  function onPop(){pushed=false;close(true);}
  function onKey(e){if(e.key==='Escape')close(false);}
  try{history.pushState({mxad:1},'');pushed=true;}catch(e){}
  W.addEventListener('popstate',onPop);D.addEventListener('keydown',onKey);
  ov.querySelector('.mh-adx').onclick=function(){close(false);};
  v.addEventListener('ended',function(){close(false);});
  var p=v.play();if(p&&p.catch)p.catch(function(){});
}
W.mxOpenAd=openAd;

/* ---------- 🎮 3D avatar builder (My User); Math Learn chests unlock new parts ---------- */
function A3(){return W.mxAvatar3D;}
function IC(n,z){return W.mxIcon?W.mxIcon(n,z||18):'';}   /* MAT-60: drawn icons, no emoji */
var START={face:[0,1,2],skin:[0,1,2,3,4,5],hair:[0,1,2,7,8],hairColor:[0,1,2],shirt:[0,1,2],shirtStyle:[0,1,6],pants:[0,1],pantsStyle:[0,1],shoes:[0,1],hat:[0],extra:[0],held:[0,3,5]};
var AV={b:null,own:null};
function cfg(){return AV.b||(A3()?JSON.parse(JSON.stringify(A3().DEF)):{});}
function ownedDefault(){return JSON.parse(JSON.stringify(START));}
function loadAv(){
  if(!W.ME||typeof W.fbGet!=='function')return;
  W.fbGet('/profiles/'+encodeURIComponent(W.ME)).then(function(pr){pr=pr||{};
    if(pr.avatar3d)AV.b=Object.assign({},A3()?A3().DEF:{},pr.avatar3d);AV.own=pr.avatarItems3d||ownedDefault();
    Object.keys(START).forEach(function(k){if(!AV.own[k])AV.own[k]=START[k].slice();});
    AV.pr=pr;if(A3()&&A3().heal){var hl=A3().heal(AV.own,pr);AV.own=hl.own;if(hl.added)saveItems();}   /* MAT-61: bought items are always owned */
    var c=D.getElementById('content'),card=c&&c.querySelector('#mhAvCard');if(card){card.remove();addCard(c);}
    var cb=D.getElementById('mhCBody');if(cb&&cb.querySelector('#mhAvp')){cb.querySelector('#mhAvp').remove();addPicker(cb);}
  });
}
W.mxGameAvatar=function(){var src=A3()?A3().snapshot(cfg()):'';return src?{html:'<img class="mh-av3" alt="" src="'+src+'">',img:src}:{e:'🦉'};};
/* MAT-61: never save an old list of owned parts over a newer one (another page or device may have added items):
   read the saved list first and keep the union */
function withLatest(f){try{W.fbGet('/profiles/'+encodeURIComponent(W.ME)+'/avatarItems3d').then(function(it){if(A3()&&A3().mergeOwn)AV.own=A3().mergeOwn(it,AV.own);f();},function(){f();});}catch(e){f();}}
function saveItems(){withLatest(function(){try{W.fbPatch('/profiles/'+encodeURIComponent(W.ME),{avatarItems3d:AV.own});}catch(e){}});}
function save(){var c0=cfg();try{W.fbPatch('/profiles/'+encodeURIComponent(W.ME),{avatar3d:c0});}catch(e){}saveItems();}
var lastU=null;setInterval(function(){if(W.ME!==lastU){lastU=W.ME;loadAv();}},2000);
var CAT=[['face','face','Face'],['skin','skin','Skin'],['hair','hair','Hair'],['hairColor','color','Hair colour'],['shirtStyle','top','Top'],['shirt','color','Top colour'],['pantsStyle','bottoms','Bottoms'],['pants','color','Bottoms colour'],['shoes','shoes','Shoes'],['hat','hat','Hat'],['extra','extra','Extra'],['held','held','Held item']],cur='hair',VIEW=null;
var NAMES={matixcap:'Matix hat',matixtee:'Matix shirt',matixsuit:'Matix costume',matixbook:'Matix handbook',matixcape:'Matix cape',matixtrophy:'Matix trophy',pi:'π hero top',graph:'Graph paper top',symbols:'+ − × ÷ top',protractor:'Protractor crown',geohelm:'Geometry helmet',sliderule:'Slide-rule visor',abacus:'Abacus',setsquare:'Set square',eqstaff:'Equation staff',sigmahat:'Σ beanie',barhat:'Bar-chart cap',piehat:'Pie-chart beanie',axesband:'x–y axes band',pointer:'Pointer',whiteboard:'Mini whiteboard',chalk:'Chalk',numberline:'Number line',mathbook:'Math book',tape:'Measuring tape',dice:'Dice',pencil:'Pencil',ruler:'Ruler',compass:'Compass',magnifier:'Magnifier',gradcap:'Graduation cap',pihat:'π crown',bulb:'Idea bulb',calculator:'Calculator',orbit:'Number orbit',infinity:'∞ halo',santa:'Santa hat',antlers:'Antlers',elf:'Elf hat',snowflake:'Snowflake',none:'None',short:'Short',spiky:'Spiky',long:'Long',bun:'Bun',curly:'Curly',mohawk:'Mohawk',cap:'Cap',tophat:'Top hat',crown:'Crown',party:'Party',wizard:'Wizard',beanie:'Beanie',helmet:'Helmet',glasses:'Glasses',headphones:'Headphones',cape:'Cape',backpack:'Backpack',star:'Star',smile:'Smile',happy:'Happy',wink:'Wink',cool:'Cool',surprised:'Surprised',tongue:'Silly',afro:'Afro',ponytail:'Ponytail',pigtails:'Pigtails',buzz:'Buzz cut',sidepart:'Side part',tshirt:'T-shirt',hoodie:'Hoodie',jacket:'Jacket',striped:'Striped',tank:'Tank top',sweater:'Sweater',long:'Long',shorts:'Shorts',skirt:'Skirt',cowboy:'Cowboy',pirate:'Pirate',headband:'Headband',bunny:'Bunny ears',scarf:'Scarf',wings:'Wings',sunglasses:'Sunglasses',bowtie:'Bow tie'};
/* MAT-60: math classes: one tap puts on a whole math look (only the parts you own; the rest are shown as locked) */
function classMissing(cl,own){var O=A3().OPT,miss=0;Object.keys(cl.set).forEach(function(k){var i=O[k].indexOf(cl.set[k]);if(i>-1&&(own[k]||[]).indexOf(i)<0)miss++;});return miss;}
function classesHtml(own,c){if(!A3()||!A3().CLASSES)return '';
  return '<div class="mh-cls"><b>'+IC('classes',16)+' '+E(T('Math classes'))+'</b><div class="mh-clrow">'+A3().CLASSES.map(function(cl){var miss=classMissing(cl,own);
    return '<button type="button" data-cls="'+cl.id+'"><img alt="" src="'+A3().snapshot(A3().classCfg(cl,c),160)+'"><small>'+E(T(cl.name))+'</small>'+(miss?'<i>'+IC('lock',12)+' '+miss+'</i>':'')+'</button>';}).join('')+'</div></div>';}
function withOpt(c,i){var o=JSON.parse(JSON.stringify(c));o[cur]=i;return o;}
function pickerHtml(){
  var own=AV.own||(AV.own=ownedDefault()),opts=A3()?A3().OPT[cur]:[],c=cfg();
  return '<div class="mh-avp" id="mhAvp"><div class="mh-avtop"><div class="mh-3d" id="mh3d"></div><div><h3>'+IC('avatar',20)+' '+E(T('Your avatar'))+'</h3><p>'+E(T('You in every Matix game. Win chests in Math Learn to unlock more.'))+'</p><small>'+E(T('Drag to turn it around'))+'</small></div></div>'
    +classesHtml(own,c)+'<div class="mh-cats">'+CAT.map(function(k){return '<button type="button" data-cat="'+k[0]+'" class="'+(k[0]===cur?'on':'')+'">'+IC(k[1])+' '+E(T(k[2]))+'</button>';}).join('')+'</div>'
    +'<div class="mh-avs">'+opts.map(function(v,i){var have=own[cur].indexOf(i)>-1||!!(W.mxXmasHas&&W.mxXmasHas(cur,v)),col=v.charAt(0)==='#';
      return '<button type="button" data-i="'+i+'" class="'+(c[cur]===i?'on':'')+(have?'':' lock')+(col?' sw':'')+'"'+(col?' style="background:'+v+'"':'')+'>'+(have?(col?'':'<img alt="" src="'+A3().snapshot(withOpt(c,i),112)+'"><small>'+E(T(NAMES[v]||v))+'</small>'):IC('lock',22))+'</button>';}).join('')+'</div></div>';
}
function addCard(c){
  if(!c||c.querySelector('#mhAvCard')||!A3())return;
  var d=D.createElement('div');d.innerHTML='<div class="mh-avcard" id="mhAvCard"><img alt="" class="mh-avimg'+(A3().frameCls?A3().frameCls(AV.pr):'')+'" src="'+A3().snapshot(cfg())+'"><div><h3>'+IC('avatar',20)+' '+E(T('Your avatar'))+'</h3><p>'+E(T('You in every Matix game.'))+'</p>'+(A3().rewardsHtml?A3().rewardsHtml(AV.pr,T):'')+'</div><button type="button" class="mh-go" id="mhCust">'+IC('brush',18)+' '+E(T('Customize'))+'</button></div>';
  var card=d.firstChild;c.insertBefore(card,c.firstChild);card.querySelector('#mhCust').onclick=openCustom;
}
function openCustom(){
  var pg=D.getElementById('mhCustom');if(pg)pg.remove();
  pg=D.createElement('div');pg.id='mhCustom';pg.className='mh-custom';
  pg.innerHTML='<div class="mh-ctop"><button type="button" class="mh-back" id="mhBack">← '+E(T('My User'))+'</button><b>'+IC('brush',18)+' '+E(T('Customize'))+'</b></div><div class="mh-cbody" id="mhCBody"></div>';
  D.body.appendChild(pg);addPicker(pg.querySelector('#mhCBody'));
  pg.querySelector('#mhBack').onclick=function(){if(VIEW){VIEW.stop();VIEW=null;}pg.remove();var c=D.getElementById('content'),old=c&&c.querySelector('#mhAvCard');if(old){old.remove();addCard(c);}};
}
W.mxOpenCustomize=openCustom;
W.mxAvatarCfg=function(){return cfg();};   /* MAT-66: the New Year game builds the member's avatar in 3D */
W.mxAvatarReload=loadAv;   /* MAT-54: after a Rewards shop purchase, so a later save keeps the new item */
function addPicker(c){
  if(!c||c.querySelector('#mhAvp')||!A3())return;
  var d=D.createElement('div');d.innerHTML=pickerHtml();var box=d.firstChild;c.insertBefore(box,c.firstChild);
  if(VIEW)VIEW.stop();VIEW=A3().mount(box.querySelector('#mh3d'),cfg());
  box.querySelectorAll('[data-cls]').forEach(function(b){b.onclick=function(){
    var cl=A3().CLASSES.filter(function(x){return x.id===b.dataset.cls;})[0];if(!cl)return;var own=AV.own||(AV.own=ownedDefault()),O=A3().OPT,nc=cfg(),miss=0;
    Object.keys(cl.set).forEach(function(k){var i=O[k].indexOf(cl.set[k]);if(i<0)return;if((own[k]||[]).indexOf(i)>-1||(W.mxXmasHas&&W.mxXmasHas(k,cl.set[k])))nc[k]=i;else miss++;});
    AV.b=nc;save();VIEW.set(nc);
    try{W.toast(miss?T('Put on what you own. Win chests or use the Rewards shop for the rest.'):T('New look!'));}catch(e){}
    box.remove();addPicker(c);};});
  box.querySelectorAll('[data-cat]').forEach(function(b){b.onclick=function(){cur=b.dataset.cat;box.remove();addPicker(c);};});
  box.querySelectorAll('[data-i]').forEach(function(b){b.onclick=function(){
    if(b.classList.contains('lock')){var lv=A3().OPT[cur][+b.dataset.i];if(W.mxXmasEventOnly&&W.mxXmasEventOnly(cur,lv)){try{W.toast(T('Win it in the Christmas event'));}catch(e){}return;}if(W.mxShopOnly&&W.mxShopOnly(cur,lv)){try{W.toast(T('Get it in the Rewards shop (Points)'));}catch(e){}return;}try{W.toast(T('Win a chest in Math Learn to unlock this'));}catch(e){}return;}
    var nc=cfg();nc[cur]=+b.dataset.i;AV.b=nc;save();VIEW.set(nc);box.querySelectorAll('[data-i]').forEach(function(x){x.classList.toggle('on',x===b);});};});
}
/* 🎁 a chest unlocks one new part (Math Learn calls this when you pass a chapter test) */
W.mxChest=function(){
  if(!W.ME||!A3())return;var own=AV.own||(AV.own=ownedDefault()),locked=[],O=A3().OPT;
  Object.keys(O).forEach(function(k){O[k].forEach(function(v,i){if(own[k].indexOf(i)<0&&!(W.mxXmasEventOnly&&W.mxXmasEventOnly(k,v))&&!(W.mxShopOnly&&W.mxShopOnly(k,v)))locked.push([k,i]);});});   /* 🎄 event items only come from the event */
  var ov=D.createElement('div');ov.className='mh-chest';
  if(!locked.length){ov.innerHTML='<div class="mh-chbox"><div class="mh-chi">'+IC('gift',72)+'</div><h2>'+E(T('You have everything!'))+'</h2><button type="button" class="mh-go">OK</button></div>';D.body.appendChild(ov);ov.querySelector('.mh-go').onclick=function(){ov.remove();};return;}
  var it=locked[Math.floor(Math.random()*locked.length)];own[it[0]].push(it[1]);save();
  var prev=cfg();prev[it[0]]=it[1];var v=O[it[0]][it[1]],nm=v.charAt(0)==='#'?'':' '+T(NAMES[v]||v);
  ov.innerHTML='<div class="mh-chbox"><div class="mh-chi shake">'+IC('gift',72)+'</div><h2>'+E(T('Chest!'))+'</h2><div class="mh-reveal" hidden><img alt="" src="'+A3().snapshot(prev)+'" style="width:160px;height:160px"><p>'+E(T('New'))+' '+E(T(CAT.filter(function(c){return c[0]===it[0];})[0][2]))+E(nm)+'</p></div>'
    +'<button type="button" class="mh-go" id="mhOpen">'+E(T('Open'))+'</button></div>';
  D.body.appendChild(ov);
  var o=ov.querySelector('#mhOpen');
  o.onclick=function(){ov.querySelector('.mh-chi').remove();ov.querySelector('.mh-reveal').hidden=false;try{W.lxConfetti();}catch(e){}
    o.textContent=T('Wear it');o.onclick=function(){AV.b=prev;save();ov.remove();};
    var k=D.createElement('button');k.type='button';k.className='mh-later';k.textContent=T('Keep for later');k.onclick=function(){ov.remove();};o.parentNode.appendChild(k);};
};
var rc=W.renderContent;
if(typeof rc==='function'){W.renderContent=function(){var r=rc.apply(this,arguments);var t=null;try{t=W.activeTab();}catch(e){}
  if(t&&t.kind==='myuser'&&W.ME)setTimeout(function(){addCard(D.getElementById('content'));},50);return r;};}

var css=D.createElement('style');
css.textContent='.mh{max-width:760px;margin:0 auto;padding:16px 16px 120px}'
 +'.mh-hero{padding:28px 24px;border-radius:var(--r-xl);color:var(--mxa-hero-ink);background:var(--mxa-hero)}'
 +'.mh-hi{opacity:.9;font-weight:700}.mh-hero h1{margin:8px 0 12px;font-size:clamp(1.6rem,6vw,2.2rem);line-height:1.15}.mh-hero p{margin:0 0 16px;opacity:.92;line-height:1.45}'
 +'.mh-prog{display:flex;align-items:center;gap:12px;margin:8px 0}.mh-bar{flex:1;height:12px;border-radius:var(--r-pill);background:rgba(0,0,0,.2);overflow:hidden}.mh-bar i{display:block;height:100%;background:#fff;border-radius:var(--r-pill);transition:width .6s ease}'
 +'.mh-prog span{font-weight:800;white-space:nowrap}.mh-stats{display:flex;gap:16px;flex-wrap:wrap;margin:8px 0 16px;font-weight:700}'
 +'.mh-go{width:100%;min-height:60px;border:0;border-radius:var(--r-pill);background:#fff;color:var(--mxa-deep,#c2410c);font:inherit;font-size:var(--fs-xl);font-weight:900;cursor:pointer;transition:transform .18s cubic-bezier(.3,1.4,.5,1)}'
 +'.mh-go:hover{transform:translateY(-2px)}.mh-go:active{transform:scale(.97)}'
 +'.mh-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:20px}'
 +'.mh-tile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px;border-radius:var(--r-xl);border:1px solid var(--border,rgba(0,0,0,.08));background:var(--card,#fff);color:var(--text,inherit);font:inherit;text-align:left;cursor:pointer;transition:transform .18s cubic-bezier(.3,1.4,.5,1),box-shadow .2s}'
 +'.mh-tile:hover{transform:translateY(-3px);box-shadow:0 12px 24px -14px rgba(0,0,0,.35)}.mh-tile:active{transform:scale(.97)}'
 +'.mh-ic{font-size:var(--fs-3xl)}.mh-tile small{opacity:.65}.mh-foot{text-align:center;opacity:.6;margin-top:24px}'
 +'.mh-ad{position:relative;display:flex;align-items:center;gap:16px;width:100%;margin:16px 0 0;padding:12px;border:0;border-radius:var(--r-xl);background:#14151a;color:#fff;font:inherit;text-align:left;cursor:pointer;transition:transform .18s cubic-bezier(.3,1.4,.5,1)}'
 +'.mh-ad:active{transform:scale(.97)}.mh-ad img{width:132px;aspect-ratio:16/9;object-fit:cover;border-radius:var(--r-lg);flex:none}'
 +'.mh-adp{position:absolute;left:52px;top:50%;transform:translateY(-50%);width:44px;height:44px;border-radius:50%;background:var(--mxa-hero);color:var(--mxa-hero-ink);display:flex;align-items:center;justify-content:center;font-size:var(--fs-lg);box-shadow:0 4px 14px rgba(0,0,0,.4)}'
 +'.mh-adt{display:flex;flex-direction:column;gap:2px}.mh-adt b{font-size:var(--fs-lg)}.mh-adt small{opacity:.7}'
 +'.mh-adpl{position:fixed;inset:0;z-index:100010;background:#000;display:flex;align-items:center;justify-content:center;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}'
 +'.mh-adpl video{width:100%;height:100%;object-fit:contain;background:#000}'
 +'.mh-adx{position:absolute;z-index:1;top:calc(12px + env(safe-area-inset-top,0px));right:calc(12px + env(safe-area-inset-right,0px));width:48px;height:48px;border:0;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:var(--fs-xl);cursor:pointer}';
css.textContent+='.mh-avcard{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 0 16px;padding:16px;border-radius:var(--r-xl);background:var(--mxa-accent-soft)}.mh-avcard img{width:96px;height:96px}.mh-avcard h3{margin:0}.mh-avcard p{margin:4px 0 0;opacity:.75}.mh-avcard .mh-go{width:auto;margin-left:auto;padding:0 24px;min-height:52px;background:var(--mxa-hero);color:var(--mxa-hero-ink)}'
 +'.mh-custom{position:fixed;inset:0;z-index:100006;overflow:auto;background:var(--bg,#f8f6f2);color:var(--text,#14151a);padding:calc(12px + env(safe-area-inset-top,0px)) 16px 40px}.mh-ctop{display:flex;align-items:center;gap:12px;max-width:760px;margin:0 auto 12px}.mh-ctop b{font-size:var(--fs-xl)}.mh-back{border:0;border-radius:var(--r-pill);padding:12px 16px;background:var(--card,#fff);font:inherit;font-weight:800;cursor:pointer}.mh-cbody{max-width:760px;margin:0 auto}'
 +'.mh-custom .mh-3d{width:min(320px,80vw);height:min(320px,80vw)}.mh-custom .mh-avtop{flex-direction:column;text-align:center}'
 +'.mx-ic{display:inline-block;vertical-align:-.18em;flex:none}.mh-cats button .mx-ic{margin-right:2px}.mh-avs button.lock{display:grid;place-items:center;color:#a8a29e}'
 +'.mh-cls{margin:12px 0 8px}.mh-cls>b{display:flex;align-items:center;gap:8px;font-size:var(--fs-md);margin-bottom:8px}.mh-clrow{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory}'
 +'.mh-clrow button{position:relative;flex:0 0 104px;scroll-snap-align:start;border:0;border-radius:var(--r-lg);padding:8px 4px;background:linear-gradient(#fff,#ffedd5);box-shadow:0 4px 14px -6px rgba(124,45,18,.35);cursor:pointer;font-family:inherit}'
 +'.mh-clrow img{width:92px;height:92px;object-fit:contain}.mh-clrow small{display:block;font-weight:800;font-size:var(--fs-xs);color:#7c2d12}.mh-clrow i{position:absolute;top:6px;right:6px;display:flex;align-items:center;gap:2px;font-style:normal;font-size:var(--fs-xs);font-weight:900;color:#78716c;background:#fff;border-radius:var(--r-pill);padding:1px 8px}'
 +'.mh-3d{width:180px;height:180px;flex:none;border-radius:var(--r-xl);background:radial-gradient(circle at 50% 35%,rgba(255,255,255,.7),rgba(249,115,22,.15));touch-action:none}.mh-avs button.sw{border:3px solid rgba(255,255,255,.7)}.mh-avs button.sw.on{border-color:var(--mxa-accent)}.mh-avs{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))!important}.mh-avs button{font-size:var(--fs-xs)!important;font-weight:800;height:auto!important;min-height:64px;padding:4px!important}.mh-avs button img{width:76px;height:76px;object-fit:contain}.mh-avs button small{display:block}.mh-av3{width:100%;height:100%;object-fit:contain}'
 +'.mh-av{position:relative;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;flex:none;transform-style:preserve-3d;animation:mhTilt 4s ease-in-out infinite;background-image:radial-gradient(circle at 32% 26%,rgba(255,255,255,.75) 0,rgba(255,255,255,.18) 22%,transparent 45%),radial-gradient(circle at 70% 85%,rgba(0,0,0,.35),transparent 60%)!important;box-shadow:inset -6px -10px 18px rgba(0,0,0,.35),inset 6px 8px 14px rgba(255,255,255,.35),0 14px 18px -8px rgba(0,0,0,.45);text-shadow:0 4px 6px rgba(0,0,0,.3)}'
 +'.mh-av::after{content:"";position:absolute;left:15%;right:15%;bottom:-18%;height:12%;border-radius:50%;background:rgba(0,0,0,.25);filter:blur(4px);transform:translateZ(-1px)}'
 +'.mh-av i{text-shadow:0 3px 4px rgba(0,0,0,.35)}@keyframes mhTilt{0%,100%{transform:perspective(300px) rotateY(-10deg) rotateX(4deg)}50%{transform:perspective(300px) rotateY(10deg) rotateX(-4deg)}}'+'.mh-av i{position:absolute;font-style:normal;font-size:.55em}.mh-av i.h{top:-.35em;left:50%;transform:translateX(-50%)}.mh-av i.a{right:-.15em;bottom:-.1em}'
 +'.mh-avtop{display:flex;gap:16px;align-items:center;margin-bottom:12px}.mh-cats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.mh-cats button{border:0;border-radius:var(--r-pill);padding:8px 16px;background:var(--card,#fff);font:inherit;font-weight:800;cursor:pointer}.mh-cats button.on{background:var(--mxa-accent);color:var(--mxa-accent-ink)}'
 +'.mh-avs button.lock{opacity:.45}'
 +'.mh-chest{position:fixed;inset:0;z-index:100005;display:flex;align-items:center;justify-content:center;background:rgba(10,8,30,.7);padding:16px}.mh-chbox{width:min(380px,100%);padding:28px;border-radius:var(--r-xl);text-align:center;background:#fde68a;color:#3b1a00}'
 +'.mh-chi{font-size:5rem}.mh-chi.shake{animation:tgOops .8s ease infinite}.mh-reveal{display:flex;flex-direction:column;align-items:center;gap:8px;margin:8px 0}.mh-later{display:block;margin:12px auto 0;border:0;background:none;font:inherit;font-weight:800;cursor:pointer;color:#3b1a00}'
 +'.mh-avp{margin:0 0 16px;padding:20px;border-radius:var(--r-xl);background:var(--mxa-accent-soft)}.mh-avp h3{margin:0}.mh-avp p{margin:4px 0 12px;opacity:.75}'
 +'.mh-avs{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}.mh-avs button{height:64px;border-radius:var(--r-lg);border:2px solid transparent;background:var(--card,#fff);font-size:var(--fs-3xl);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .15s}'
 +'.mh-avs button small{font-size:var(--fs-xs);font-weight:800}.mh-avs button.on{border-color:var(--mxa-accent);transform:scale(1.06)}'
 /* Math Learn: the "Find your level" screen, modern */
 +'.mlv-intro .mlv-hero{border-radius:var(--r-xl)!important;background:var(--mxa-hero)!important;color:var(--mxa-hero-ink)!important}'
 +'.mlv-intro .mlv-hero *{color:var(--mxa-hero-ink)!important}.mlv-lvb{border-radius:var(--r-xl)!important;transition:transform .18s cubic-bezier(.3,1.4,.5,1)}.mlv-lvb:hover{transform:translateY(-3px)}.mlv-lvb.on{box-shadow:0 0 0 3px var(--mxa-accent)}'
 +'.mlv-chip{border-radius:var(--r-pill)!important;transition:transform .15s}.mlv-chip.on{background:var(--mxa-accent)!important;color:var(--mxa-accent-ink)!important}.mlv-go{border-radius:var(--r-pill)!important;background:var(--mxa-hero)!important;color:var(--mxa-hero-ink)!important;min-height:56px}'
 +'.mh-h{margin:28px 4px 12px;font-size:var(--fs-xl);display:flex;align-items:center;gap:8px}.mh-h small{font-size:var(--fs-sm);opacity:.6;font-weight:600}.mh-add{margin-left:auto;border:0;background:var(--card,#fff);border-radius:var(--r-pill);width:36px;height:36px;cursor:pointer}'
 +'.mh-quick{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:16px}.mh-q{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px;border:0;border-radius:var(--r-xl);background:var(--card,#fff);color:var(--text,inherit);font:inherit;cursor:pointer;box-shadow:inset 0 0 0 1px var(--mxa-line);transition:transform .18s cubic-bezier(.3,1.4,.5,1)}'
 +'.mh-q span{width:48px;height:48px;border-radius:var(--r-lg);display:flex;align-items:center;justify-content:center;background:var(--mxa-accent-soft);color:var(--mxa-accent)}.mh-q b{font-size:var(--fs-sm);text-align:center}.mh-q:hover{transform:translateY(-3px)}'
 +'.mh-club{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}'
 +'.mh-units{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}'
 +'.mh-unit{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px;border:0;border-radius:var(--r-xl);color:#fff;font:inherit;text-align:left;cursor:pointer;background:var(--uc);box-shadow:0 10px 22px -14px var(--uc);transition:transform .18s cubic-bezier(.3,1.4,.5,1)}'
 +'.mh-unit:hover{transform:translateY(-3px)}.mh-uic{font-size:var(--fs-3xl)}.mh-unit small{opacity:.85}.mh-ubar{width:100%;height:8px;border-radius:var(--r-pill);background:rgba(255,255,255,.3);overflow:hidden;margin-top:8px}.mh-ubar i{display:block;height:100%;background:#fff}'
 +'.mh-all{margin-left:auto;border:0;background:none;color:inherit;font:inherit;font-size:var(--fs-sm);font-weight:800;opacity:.75;cursor:pointer;min-height:44px;padding:0 8px}[dir=rtl] .mh-all{margin-left:0;margin-right:auto}'
 +'.mh-row{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 12px;scroll-snap-type:x mandatory;scrollbar-width:none}.mh-row::-webkit-scrollbar{display:none}'
 +'.mh-game{flex:0 0 140px;height:150px;scroll-snap-align:start;display:flex;flex-direction:column;justify-content:space-between;padding:16px;border:0;border-radius:var(--r-xl);color:#fff;font:inherit;text-align:left;cursor:pointer;transition:transform .18s cubic-bezier(.3,1.4,.5,1)}'
 +'.mh-game span{font-size:var(--fs-4xl)}.mh-game:hover{transform:translateY(-3px) rotate(-1deg)}'
 +'.mh-vid{flex:0 0 220px;scroll-snap-align:start;padding:0;border:0;border-radius:var(--r-xl);overflow:hidden;background:var(--card,#fff);color:var(--text,inherit);font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 20px -14px rgba(0,0,0,.4);transition:transform .18s}'
 +'.mh-vid img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}.mh-vid b{display:block;padding:12px 12px}.mh-vid:hover{transform:translateY(-3px)}'
 +'.mh-tip{display:flex;gap:16px;align-items:flex-start;margin-top:24px;padding:20px;border-radius:var(--r-xl);background:linear-gradient(135deg,rgba(250,204,21,.25),rgba(249,115,22,.18))}.mh-tip>span{font-size:var(--fs-3xl)}.mh-tip p{margin:4px 0 0;opacity:.85}'
 /* modern look for every page */
 +'#content .card,#content .lx-card,#content .mlv-card,#content .ds-card,#content .pg-card{border-radius:var(--r-xl)!important;box-shadow:0 10px 30px -18px rgba(0,0,0,.35)}'
 +'#content button,#content .btn,.mxm-btn{transition:transform .18s cubic-bezier(.3,1.4,.5,1),box-shadow .2s,background-color .2s,filter .2s}'
 +'#content .btn:hover,.mxm-btn:hover{transform:translateY(-2px)}#content button:active,#content .btn:active,.mxm-btn:active{transform:scale(.97)}'
 +'#content .btn,.mxm-btn{border-radius:var(--r-pill)}'
 +'#content input:not([type=checkbox]):not([type=radio]),#content textarea,#content select{border-radius:var(--r-lg)}'
 +'#content input:focus,#content textarea:focus,#content select:focus{outline:none;box-shadow:0 0 0 3px rgba(249,115,22,.35)}'
 +'#content h1{letter-spacing:-.02em}'
 +'#content{animation:mhIn .25s ease}@keyframes mhIn{from{opacity:.6;transform:translateY(6px)}}';
D.head.appendChild(css);
if(W.trAdd)W.trAdd({'Ready for today’s math?':'Prêt pour les maths du jour ?','Let’s find your level':'Trouvons ton niveau','steps':'étapes','day streak':'jours de suite',
  'A few quick questions, then your own course with a game for every chapter.':'Quelques questions rapides, puis ton propre parcours avec un jeu pour chaque chapitre.',
  'Continue my course':'Continuer mon parcours','Your course':'Ton parcours','Step-by-step help':'Aide étape par étape','Talk with friends':'Parle avec tes amis',
  'Add and see friends':'Ajoute et vois tes amis','News and replies':'Nouvelles et réponses','Profile and settings':'Profil et réglages','Classes and homework':'Classes et devoirs','Chapter games':'Jeux des chapitres','Watch a lesson':'Regarde une leçon','Tip of the day':'Astuce du jour','Everything else':'Tout le reste','Your units':'Tes unités','Game avatar':'Avatar de jeu','This is you in every Matix game.':'C’est toi dans tous les jeux Matix.','My picture':'Ma photo','Your avatar':'Ton avatar','Customize':'Personnaliser','You in every Matix game.':'Toi dans tous les jeux Matix.','Drag to turn it around':'Glisse pour le tourner','Skin':'Peau','Hair':'Cheveux','Hair colour':'Couleur des cheveux','Shirt':'T-shirt','Pants':'Pantalon','None':'Aucun','Short':'Courts','Spiky':'En pics','Long':'Longs','Bun':'Chignon','Curly':'Bouclés','Cap':'Casquette','Top hat':'Haut-de-forme','Crown':'Couronne','Party':'Fête','Wizard':'Sorcier','Beanie':'Bonnet','Helmet':'Casque','Glasses':'Lunettes','Headphones':'Casque audio','Cape':'Cape','Backpack':'Sac à dos','Star':'Étoile','You in every Matix game. Win chests in Math Learn to unlock more.':'Toi dans tous les jeux Matix. Gagne des 🎁 coffres dans Math Learn pour en débloquer plus.','Color':'Couleur','Face':'Visage','Hat':'Chapeau','Extra':'Extra','Held item':'Objet en main','Win a chest in Math Learn to unlock this':'Gagne un coffre dans Math Learn pour débloquer ça','Chest!':'Coffre !','Open':'Ouvrir','Wear it':'Le porter','Keep for later':'Garder pour plus tard','New':'Nouveau','You have everything!':'Tu as tout !','Learn, play and chat math':'Apprends, joue et parle maths','Ask AI':'Demande à l’IA','Points':'Points','Featured':'À la une','picked by the owner':'choisi par le propriétaire','The club':'Le club','Discussions':'Discussions','Your math chats with the club':'Tes discussions maths avec le club','Ideas':'Idées','Suggest what Matix builds next':'Propose la suite de Matix','Leaderboard':'Classement','Earn points, climb the ranks':'Gagne des points, monte au classement','Theme':'Thème','Make Matix yours':'Personnalise Matix'});
})();
