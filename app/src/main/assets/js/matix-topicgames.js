/* =====================================================================
   Matix unit games (1.2.2) — every Math Learn unit has its own game.
   🔢 Banana Catch · 🍕 Pizza Maker · 💯 Cash Register · 🌡️ Thermometer
   🧩 Path Runner (matix-runner.js) · 🔍 Balance Scale · 📐 Grid Builder
   ⚡ Lava Jump · 📊 Asteroid Blaster
   Same rules everywhere: 10 rounds, 3 hearts, stars for hearts left.
   W.mxRunner.start({topic, L, onDone}) picks the unit's game.
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
if(!W.mxRunner)return;
var RUN=W.mxRunner.start,THEMES=W.mxRunner.themes,ROUNDS=10,HEARTS=3;
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function same(a,b){return W.MXML5?W.MXML5.same(a,b):String(a)===String(b);}
function money(x){return (Math.round(x*100)/100).toFixed(2);}

/* answer choices for a question from the course's question maker (n choices, right one at a random spot) */
function choices(q,n){
  n=n||3;var out=[String(q.a)];
  function add(x){x=String(x);if(out.length<n&&out.every(function(o){return !same(o,x);}))out.push(x);}
  (q.ch||[]).forEach(function(c){if(!same(c,q.a))add(c);});
  var a=String(q.a),m=a.match(/^(-?\d+)\/(\d+)$/),v=parseFloat(a);
  if(m){add((+m[1]+1)+'/'+m[2]);add(Math.max(1,+m[1]-1)+'/'+m[2]);add(m[1]+'/'+(+m[2]+1));}
  else if(!isNaN(v)){var d=(a.split('.')[1]||'').length,f=function(x){return d?x.toFixed(d):String(Math.round(x));};[1,-1,2,-2,10,v,-v].forEach(function(k,i){add(i===5?f(v*2):i===6?f(-v):f(v+k));});}
  return shuffle(out);
}

/* ---------- the shared game frame: top bar, question, stage, hearts, end screen ---------- */
function frame(opt,topic,game,help){
  var th=THEMES[topic],tp=(W.MXML5&&W.MXML5.BY[topic])||{emoji:''};
  close();
  var ov=D.createElement('div');ov.id='mxrnOv';ov.className='mxrn mxtg mxtg-'+game.id;ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',T(game.name));
  ov.style.setProperty('--sky1',th.sky[0]);ov.style.setProperty('--sky2',th.sky[1]);ov.style.setProperty('--ground',th.ground);ov.style.setProperty('--door',th.door);
  ov.innerHTML='<div class="mxrn-deco" aria-hidden="true">'+th.deco.concat(th.deco).map(function(e,i){return '<span style="left:'+(i*13+4)+'%;top:'+(8+(i*37)%28)+'%;animation-delay:-'+(i*1.7)+'s">'+e+'</span>';}).join('')+'</div>'
    +'<div class="mxrn-top"><button type="button" class="mxrn-x" id="tgX" aria-label="'+E(T('Quit'))+'">✕</button>'
    +'<div class="mxrn-tt"><b>'+game.icon+' '+E(T(game.name))+'</b><small id="tgStep">'+tp.emoji+' '+E(T(th.name))+'</small></div>'
    +'<div class="mxrn-hp" id="tgHp"></div><div class="mxrn-sc">⭐ <b id="tgSc">0</b></div></div>'
    +'<div class="mxrn-q" id="tgQ" aria-live="polite"></div><div class="mxtg-stage" id="tgStage"></div>'
    +'<div class="mxrn-help">'+E(T(help))+'</div><div class="mxrn-msg" id="tgMsg" hidden></div>';
  if(ART[game.id]){ov.style.background='linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.45)),url(arcade/img/'+ART[game.id]+') center/cover';ov.dataset.art=ART[game.id];}
  D.body.appendChild(ov);D.body.classList.add('mxrn-on');ov.tabIndex=-1;try{ov.focus();}catch(e){}
  var G={ov:ov,stage:ov.querySelector('#tgStage'),round:0,hearts:HEARTS,score:0,right:0,busy:false,timers:[],raf:0,done:false,onDone:opt.onDone,L:Math.max(1,Math.min(3,opt.L||1)),topic:topic};
  CUR=G;
  G.$=function(id){return ov.querySelector('#'+id);};
  G.later=function(f,ms){var t=setTimeout(function(){if(!G.done)f();},ms);G.timers.push(t);return t;};
  G.q=function(html){G.$('tgQ').innerHTML=html;};
  function paint(){G.$('tgHp').textContent='❤️'.repeat(G.hearts)+'🤍'.repeat(HEARTS-G.hearts);G.$('tgSc').textContent=G.score;G.$('tgStep').textContent=T('Round')+' '+Math.min(G.round+1,ROUNDS)+' / '+ROUNDS;}
  function flash(html,cls){var m=G.$('tgMsg');m.className='mxrn-msg '+cls;m.innerHTML=html;m.hidden=false;G.later(function(){m.hidden=true;},1300);}
  /* every game calls this once per round */
  G.answer=function(ok,rightText){
    if(G.busy||G.done)return;G.busy=true;cancelAnimationFrame(G.raf);
    if(ok){G.right++;G.score+=10+G.L*5;flash('✅ '+E(T('Yes!'))+' +'+(10+G.L*5),'ok');}
    else{G.hearts--;flash('❌ '+E(T('It was'))+' <b>'+E(rightText)+'</b>','no');}
    if(G.me){G.me.classList.remove('hop','oops');void G.me.offsetWidth;G.me.classList.add(ok?'hop':'oops');}
    G.round++;paint();
    G.later(function(){
      G.busy=false;
      if(G.hearts<=0)return end(false);
      if(G.round>=ROUNDS)return end(true);
      next();
    },ok?850:1500);
  };
  function next(){G.stage.innerHTML='';G.stage.onpointerdown=G.stage.onpointermove=null;G.key=null;game.round(G);}
  function end(won){
    G.done=true;cancelAnimationFrame(G.raf);G.timers.forEach(clearTimeout);
    var stars=won?(G.hearts>=3?3:G.hearts===2?2:1):0;
    var card=D.createElement('div');card.className='mxrn-end';
    card.innerHTML='<div class="mxrn-big">'+(won?game.icon+' 🏆':'💔')+'</div><h2>'+E(won?T('You won!'):T('Out of hearts!'))+'</h2>'
      +'<p>'+(won?'⭐'.repeat(stars)+'<span class="dim">'+'⭐'.repeat(3-stars)+'</span>':'')+'</p><p>'+G.right+' / '+G.round+' '+E(T('right'))+' · ⭐ '+G.score+'</p>'
      +'<div class="mxrn-bt"><button type="button" class="mxrn-b pri" id="tgAgain">↻ '+E(T('Play again'))+'</button><button type="button" class="mxrn-b" id="tgOk">'+E(T('Done'))+'</button></div>';
    ov.appendChild(card);
    if(won&&stars===3&&typeof W.lxConfetti==='function'){try{W.lxConfetti();}catch(e){}}
    var res={right:G.right,total:G.round,hearts:G.hearts,won:won,score:G.score};
    G.$('tgAgain').onclick=function(){var f=G.onDone;G.onDone=null;start({topic:topic,L:G.L,onDone:f});};
    G.$('tgOk').onclick=function(){var f=G.onDone;G.onDone=null;close();if(f)f(res);};
    try{G.$('tgOk').focus();}catch(e){}
  }
  G.$('tgX').onclick=function(){var f=G.onDone;G.onDone=null;close();if(f)f(null);};
  ov.addEventListener('keydown',function(e){if(e.key==='Escape')G.$('tgX').click();else if(G.key)G.key(e);});
  paint();
  /* the player's own avatar (from My User), reacting to every answer */
  G.me=D.createElement('div');G.me.className='tg-me';var av=W.mxGameAvatar?W.mxGameAvatar():{e:'🦉'};
  if(av.html){G.me.innerHTML=av.html;G.me.style.background='none';G.me.style.boxShadow='none';}else if(av.img)G.me.style.backgroundImage='url('+av.img+')';else G.me.textContent=av.e||'🦉';
  ov.appendChild(G.me);
  var lore=LORE[game.id];
  if(lore)playScenes(G,game.id,lore,next);else next();
  return G;
}
var CUR=null;
function close(){if(!CUR)return;var G=CUR;CUR=null;G.done=true;cancelAnimationFrame(G.raf);G.timers.forEach(clearTimeout);if(G.ov.parentNode)G.ov.remove();D.body.classList.remove('mxrn-on');}
function qHtml(q){return '<span class="p">'+(q.p||'')+'</span> <span class="b">'+(q.q||'')+'</span>';}
function gen(G){return W.MXML5.makeFresh(G.topic,G.L,G.seen||(G.seen={}));}

/* ---------- 🔢 Banana Catch: catch the falling right answer in the basket ---------- */
var CATCH={id:'catch',icon:'🐒',name:'Banana Catch',help:'Drag or tap to move the basket, or use ← →. Catch the right answer!',round:function(G){
  var q=gen(G),ch=choices(q,3),xs=shuffle([18,50,82]),bx=50,y=-12,t0=performance.now(),dur=Math.max(3800,7000-G.round*250);
  G.q(qHtml(q));
  G.stage.innerHTML=ch.map(function(c,i){return '<div class="tg-fall" style="left:'+xs[i]+'%"><span>🍌</span><b>'+E(c)+'</b></div>';}).join('')+'<div class="tg-basket" id="tgBasket">🧺</div>';
  var items=[].slice.call(G.stage.querySelectorAll('.tg-fall')),bk=G.$('tgBasket');
  function setB(x){bx=Math.max(8,Math.min(92,x));bk.style.left=bx+'%';}
  function fromEvent(e){var r=G.stage.getBoundingClientRect();setB((e.clientX-r.left)/r.width*100);}
  G.stage.onpointerdown=fromEvent;G.stage.onpointermove=function(e){if(e.buttons||e.pointerType==='touch')fromEvent(e);};
  G.key=function(e){if(e.key==='ArrowLeft'){setB(bx-12);e.preventDefault();}if(e.key==='ArrowRight'){setB(bx+12);e.preventDefault();}};
  setB(50);
  (function fall(now){
    y=-12+((now-t0)/dur)*90;
    items.forEach(function(it){it.style.top=y+'%';});
    if(y>=74){
      var best=-1,dist=99;xs.forEach(function(x,i){var d=Math.abs(x-bx);if(d<dist){dist=d;best=i;}});
      if(dist<=16){items[best].classList.add('got');G.answer(same(ch[best],q.a),q.a);}
      else G.answer(false,q.a);
      return;
    }
    G.raf=requestAnimationFrame(fall);
  })(t0);
}};

/* ---------- 🍕 Pizza Maker: top exactly the fraction asked ---------- */
var PIZZA={id:'pizza',icon:'🍕',name:'Pizza Maker',help:'Tap slices to add toppings, then serve the pizza.',round:function(G){
  var d,n,k=1,ask;
  if(G.L===1){d=pick([2,3,4,6,8]);n=ri(1,d-1);ask=T('Put toppings on')+' <b>'+n+'/'+d+'</b> '+T('of the pizza');}
  else if(G.L===2){d=pick([2,3,4]);n=ri(1,d-1);k=pick([2,3]);ask=T('This pizza has')+' '+(d*k)+' '+T('slices. Top')+' <b>'+n+'/'+d+'</b> '+T('of it');}
  else{d=pick([4,6,8]);var a=ri(1,d-2),b=ri(1,d-1-a);n=a+b;ask=T('Top')+' <b>'+a+'/'+d+' + '+b+'/'+d+'</b> '+T('of the pizza');}
  var slices=d*k,need=n*k,on={};
  G.q('🍕 '+ask);
  var svg='<svg viewBox="0 0 200 200" class="tg-pizza"><circle cx="100" cy="100" r="96" fill="#b45309"/>';
  for(var i=0;i<slices;i++){
    var a0=i/slices*2*Math.PI-Math.PI/2,a1=(i+1)/slices*2*Math.PI-Math.PI/2,big=(a1-a0)>Math.PI?1:0;
    var x0=100+88*Math.cos(a0),y0=100+88*Math.sin(a0),x1=100+88*Math.cos(a1),y1=100+88*Math.sin(a1),am=(a0+a1)/2;
    svg+='<g class="tg-slice" data-i="'+i+'"><path d="M100,100 L'+x0.toFixed(1)+','+y0.toFixed(1)+' A88,88 0 '+big+',1 '+x1.toFixed(1)+','+y1.toFixed(1)+' Z"/><text x="'+(100+55*Math.cos(am)).toFixed(1)+'" y="'+(100+55*Math.sin(am)+7).toFixed(1)+'" text-anchor="middle">🍅</text></g>';
  }
  svg+='</svg>';
  G.stage.innerHTML='<div class="tg-col">'+svg+'<div class="tg-count" id="tgCnt">0 / '+slices+'</div><button type="button" class="mxrn-b pri" id="tgServe">🍕 '+E(T('Serve!'))+'</button></div>';
  G.stage.querySelectorAll('.tg-slice').forEach(function(s){s.onclick=function(){var i=s.getAttribute('data-i');on[i]=!on[i];s.classList.toggle('on',on[i]);G.$('tgCnt').textContent=Object.keys(on).filter(function(x){return on[x];}).length+' / '+slices;};});
  G.$('tgServe').onclick=function(){var c=Object.keys(on).filter(function(x){return on[x];}).length;G.answer(c===need,need+' '+T('slices')+' ('+n+'/'+d+')');};
}};

/* ---------- 💯 Cash Register: type the answer on the till ---------- */
var TILL={id:'till',icon:'🧾',name:'Cash Register',help:'Type the amount on the keypad, then press OK.',round:function(G){
  var ask,ans,items=['🍎','🥖','🧃','🍫','🧀','🥛','📒','🖍️'];
  if(G.L===1){var a=ri(10,995)/100,b=ri(10,995)/100,ia=pick(items),ib=pick(items);ask=ia+' $'+money(a)+' + '+ib+' $'+money(b)+' = ?';ans=money(a+b);}
  else if(G.L===2){var p=pick([10,20,40,50,80,120,200]),pc=pick([10,20,25,50]);ask=pick(items)+' $'+p+' — '+pc+'% '+T('off')+'. '+T('New price?');ans=money(p*(100-pc)/100);}
  else{var c=ri(105,1895)/100,pay=c<5?5:c<10?10:20;ask=T('It costs')+' $'+money(c)+'. '+T('You pay')+' $'+pay+'. '+T('Change?');ans=money(pay-c);}
  var typed='';
  G.q('🛒 '+ask);
  G.stage.innerHTML='<div class="tg-col"><div class="tg-till">$<span id="tgTyped">0</span></div><div class="tg-keys">'
    +['7','8','9','4','5','6','1','2','3','.','0','⌫'].map(function(k){return '<button type="button" data-k="'+k+'">'+k+'</button>';}).join('')
    +'</div><button type="button" class="mxrn-b pri" id="tgOkBtn">✓ OK</button></div>';
  function show(){G.$('tgTyped').textContent=typed||'0';}
  function press(k){if(k==='⌫')typed=typed.slice(0,-1);else if(k==='.'){if(typed.indexOf('.')<0)typed+=(typed?'':'0')+'.';}else if(typed.length<7)typed+=k;show();}
  G.stage.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){press(b.getAttribute('data-k'));};});
  G.$('tgOkBtn').onclick=function(){G.answer(typed!==''&&Math.abs(parseFloat(typed)-parseFloat(ans))<0.001,'$'+ans);};
  G.key=function(e){if(/^[0-9.]$/.test(e.key))press(e.key);else if(e.key==='Backspace')press('⌫');else if(e.key==='Enter')G.$('tgOkBtn').click();};
}};

/* ---------- 🌡️ Thermometer: slide to the right temperature ---------- */
var THERMO={id:'thermo',icon:'🌡️',name:'Thermometer',help:'Drag the thermometer (or use ↑ ↓) to the answer, then check.',round:function(G){
  var ask,ans;
  if(G.L===1){var t=ri(-8,8),k=ri(2,9),up=Math.random()<.5;ans=up?t+k:t-k;ask=T('It is')+' '+t+'°C. '+T('It gets')+' '+k+'° '+T(up?'warmer':'colder')+'. '+T('Now?');}
  else if(G.L===2){var a=ri(-12,6),b=ri(-9,9),minus=Math.random()<.5;ans=minus?a-b:a+b;ask='('+a+') '+(minus?'−':'+')+' ('+b+') = ?';}
  else{var hi=ri(-3,12),lo=ri(-15,hi-3);ans=hi-lo;ask=T('Day')+': '+hi+'°C, '+T('night')+': '+lo+'°C. '+T('How many degrees colder is the night?');}
  if(ans<-20||ans>20)return THERMO.round(G);
  var val=0;
  G.q('❄️ '+ask);
  var ticks='';for(var v=20;v>=-20;v-=5)ticks+='<span style="top:'+((20-v)/40*100)+'%">'+v+'</span>';
  G.stage.innerHTML='<div class="tg-row"><div class="tg-thermo" id="tgTh"><div class="tg-ticks">'+ticks+'</div><div class="tg-tube"><i id="tgMerc"></i></div><div class="tg-bulb"></div></div>'
    +'<div class="tg-col"><div class="tg-read" id="tgRead">0°C</div><button type="button" class="mxrn-b pri" id="tgChk">✓ '+E(T('Check'))+'</button></div></div>';
  function set(v){val=Math.max(-20,Math.min(20,Math.round(v)));G.$('tgMerc').style.height=((val+20)/40*100)+'%';G.$('tgRead').textContent=val+'°C';}
  var th=G.$('tgTh');
  function fromEvent(e){var r=th.querySelector('.tg-tube').getBoundingClientRect();set(20-(e.clientY-r.top)/r.height*40);}
  th.onpointerdown=function(e){fromEvent(e);th.setPointerCapture&&th.setPointerCapture(e.pointerId);};th.onpointermove=function(e){if(e.buttons||e.pointerType==='touch')fromEvent(e);};
  G.key=function(e){if(e.key==='ArrowUp'){set(val+1);e.preventDefault();}if(e.key==='ArrowDown'){set(val-1);e.preventDefault();}if(e.key==='Enter')G.$('tgChk').click();};
  G.$('tgChk').onclick=function(){G.answer(val===ans,ans+'°C');};
  set(0);
}};

/* ---------- 🔍 Balance Scale: which weight is x? ---------- */
var SCALE={id:'scale',icon:'⚖️',name:'Balance Scale',help:'Pick the weight that makes the scale balance.',round:function(G){
  var x=ri(1,12),a=G.L===1?1:ri(2,5),b=ri(1,15),left,right;
  if(G.L===3&&Math.random()<.5){right=a*x-b;if(right<1)return SCALE.round(G);left=(a>1?a:'')+'x − '+b;}else{right=a*x+b;left=(a>1?a:'')+'x + '+b;}
  var ch=shuffle([x].concat(shuffle([x+1,x-1,x+2,x-2,x+3].filter(function(v){return v>0&&v!==x;})).slice(0,3)));
  G.q('🏰 '+T('Balance the scale')+': <b>'+left+' = '+right+'</b>');
  G.stage.innerHTML='<div class="tg-col"><div class="tg-scale" id="tgSc2"><div class="tg-beam" id="tgBeam"><div class="tg-pan l">'+left+'</div><div class="tg-pan r">'+right+'</div></div><div class="tg-post"></div></div>'
    +'<div class="tg-weights">'+ch.map(function(v){return '<button type="button" data-v="'+v+'">⚖️ x = '+v+'</button>';}).join('')+'</div></div>';
  G.stage.querySelectorAll('[data-v]').forEach(function(btn){btn.onclick=function(){
    var v=+btn.getAttribute('data-v'),lv=(left.indexOf('−')>-1)?a*v-b:a*v+b,tilt=lv===right?0:(lv>right?-12:12);
    G.$('tgBeam').style.transform='rotate('+tilt+'deg)';G.stage.querySelectorAll('[data-v]').forEach(function(x){x.disabled=true;});
    G.later(function(){G.answer(v===x,'x = '+x);},600);
  };});
}};

/* ---------- 📐 Grid Builder: draw a rectangle with the right area / perimeter ---------- */
var GRID={id:'grid',icon:'🏗️',name:'Grid Builder',help:'Tap one corner, then the opposite corner, to draw a building. Then build it.',round:function(G){
  var COLS=8,ROWS=6,w=ri(2,6),h=ri(2,5),A=w*h,P=2*(w+h),mode=G.L===1?'area':G.L===2?'per':'both',ask;
  ask=mode==='area'?T('Build a rectangle with area')+' <b>'+A+'</b>':mode==='per'?T('Build a rectangle with perimeter')+' <b>'+P+'</b>':T('Area')+' <b>'+A+'</b> '+T('and perimeter')+' <b>'+P+'</b>';
  G.q('🏙️ '+ask);
  var c1=null,c2=null,cells='';for(var r=0;r<ROWS;r++)for(var c=0;c<COLS;c++)cells+='<button type="button" class="tg-cell" data-r="'+r+'" data-c="'+c+'"></button>';
  G.stage.innerHTML='<div class="tg-col"><div class="tg-grid" style="grid-template-columns:repeat('+COLS+',1fr)">'+cells+'</div><div class="tg-read sm" id="tgGr">'+T('Tap two corners')+'</div><button type="button" class="mxrn-b pri" id="tgBuild">🏗️ '+E(T('Build'))+'</button></div>';
  var all=[].slice.call(G.stage.querySelectorAll('.tg-cell'));
  function paint(){
    all.forEach(function(el){var r=+el.dataset.r,c=+el.dataset.c,on=false;
      if(c1&&c2)on=r>=Math.min(c1.r,c2.r)&&r<=Math.max(c1.r,c2.r)&&c>=Math.min(c1.c,c2.c)&&c<=Math.max(c1.c,c2.c);else if(c1)on=r===c1.r&&c===c1.c;
      el.classList.toggle('on',on);});
    if(c1&&c2){var ww=Math.abs(c1.c-c2.c)+1,hh=Math.abs(c1.r-c2.r)+1;G.$('tgGr').textContent=ww+' × '+hh+' · '+T('area')+' '+(ww*hh)+' · '+T('perimeter')+' '+(2*(ww+hh));}
  }
  all.forEach(function(el){el.onclick=function(){var p={r:+el.dataset.r,c:+el.dataset.c};if(!c1||c2){c1=p;c2=null;}else c2=p;paint();};});
  G.$('tgBuild').onclick=function(){
    if(!c1||!c2)return;var ww=Math.abs(c1.c-c2.c)+1,hh=Math.abs(c1.r-c2.r)+1,a=ww*hh,p=2*(ww+hh);
    var ok=mode==='area'?a===A:mode==='per'?p===P:(a===A&&p===P);
    G.answer(ok,mode==='per'?(w+' × '+h+' ('+T('perimeter')+' '+P+')'):(w+' × '+h+' ('+T('area')+' '+A+')'));
  };
}};

/* ---------- ⚡ Lava Jump: tap the rock with the right answer before it sinks ---------- */
var LAVA={id:'lava',icon:'🌋',name:'Lava Jump',help:'Rocks pop out of the lava. Tap the one with the right answer!',round:function(G){
  var q=gen(G),ch=choices(q,4),holes='',k=0;
  G.q(qHtml(q));
  for(var i=0;i<6;i++)holes+='<div class="tg-hole" data-h="'+i+'"><button type="button" class="tg-rock" hidden></button></div>';
  G.stage.innerHTML='<div class="tg-holes">'+holes+'</div><div class="tg-bar"><i id="tgLava"></i></div>';
  var mine=G.round,hs=[].slice.call(G.stage.querySelectorAll('.tg-hole')),LIMIT=Math.max(6000,10000-G.round*300),t0=performance.now();
  function pop(){
    if(G.busy||G.done||G.round!==mine)return;
    var free=hs.filter(function(h){return h.firstChild.hidden;});if(!free.length)return G.later(pop,400);
    var h=pick(free),b=h.firstChild,val=k%3===2?q.a:ch[k%ch.length];k++;
    b.textContent=val;b.hidden=false;b.className='tg-rock up';
    b.onclick=function(){if(b.hidden)return;b.className='tg-rock hit';
      if(G.me){var r=b.getBoundingClientRect(),o=G.ov.getBoundingClientRect();G.me.style.left=(r.left-o.left+r.width/2)+'px';G.me.style.top=(r.top-o.top-30)+'px';G.me.classList.add('jumped');}
      var ok=same(val,q.a);G.answer(ok,q.a);
      if(!ok&&G.me)setTimeout(function(){G.me.classList.add('sink');},300);
      setTimeout(function(){if(G.me){G.me.classList.remove('jumped','sink');G.me.style.left='';G.me.style.top='';}},1300);};
    G.later(function(){b.hidden=true;},Math.max(1300,2100-G.round*60));
    G.later(pop,Math.max(500,900-G.round*30));
  }
  pop();
  (function tick(now){var p=(now-t0)/LIMIT;G.$('tgLava').style.width=Math.max(0,100-p*100)+'%';if(p>=1)return G.answer(false,q.a);G.raf=requestAnimationFrame(tick);})(t0);
}};

/* ---------- 📊 Asteroid Blaster: blast the drifting asteroid with the right answer ---------- */
var SPACE={id:'space',icon:'🚀',name:'Asteroid Blaster',help:'Tap the asteroid with the right answer to blast it!',round:function(G){
  var q=gen(G),ch=choices(q,4),t0=performance.now(),LIMIT=Math.max(6500,11000-G.round*300);
  G.q(qHtml(q));
  G.stage.innerHTML=ch.map(function(c){return '<button type="button" class="tg-ast"><span>☄️</span><b>'+E(c)+'</b></button>';}).join('')+'<div class="tg-ship">🚀</div><div class="tg-bar"><i id="tgFuel"></i></div>';
  var rocks=[].slice.call(G.stage.querySelectorAll('.tg-ast')).map(function(el,i){
    var r={el:el,x:ri(8,80),y:ri(6,60),vx:(Math.random()<.5?-1:1)*ri(4,9)/100,vy:(Math.random()<.5?-1:1)*ri(3,7)/100,v:ch[i]};
    el.onclick=function(){el.classList.add('boom');G.answer(same(r.v,q.a),q.a);};
    return r;
  });
  var last=t0;
  (function fly(now){
    var dt=Math.min(50,now-last);last=now;
    rocks.forEach(function(r){r.x+=r.vx*dt;r.y+=r.vy*dt;if(r.x<2||r.x>84)r.vx=-r.vx;if(r.y<2||r.y>66)r.vy=-r.vy;r.el.style.left=r.x+'%';r.el.style.top=r.y+'%';});
    var p=(now-t0)/LIMIT;G.$('tgFuel').style.width=Math.max(0,100-p*100)+'%';
    if(p>=1)return G.answer(false,q.a);
    G.raf=requestAnimationFrame(fly);
  })(t0);
}};

var LORE={
  catch:['The Number Jungle','The monkeys of the jungle dropped their bananas, and only the right numbers keep them strong. Catch the banana with the right answer before it hits the ground!'],
  pizza:['Pizza Land','Chef Tony’s pizzeria is packed tonight. Every order asks for a different fraction of toppings. Top it exactly right and the customers cheer!'],
  till:['Market Street','You run the busiest shop on Market Street. Customers are waiting: ring up the right total, sale price or change before the queue gets too long!'],
  thermo:['The Frozen Lake','A storm is freezing the lake. The penguins need the exact temperature to know when it is safe to skate. Slide the thermometer to save them!'],
  scale:['The Castle of X','The wizard locked the castle gate with a magic scale. Only the weight that makes both sides equal opens it. Find x and walk in!'],
  grid:['Shape City','Shape City needs new buildings. The mayor tells you the area or perimeter, and you draw the plan on the grid. Build the city!'],
  lava:['Volcano Peak','You are climbing Volcano Peak and the lava is rising! Rocks pop up out of the lava. Jump only onto the rock with the right answer, or you will fall in!'],
  space:['The Space Station','Asteroids are heading for the Matix space station. Each one carries a number. Blast the one with the right answer to keep the station safe!']};
var SCENES={
  catch:[['Deep in the Number Jungle…',[['🌴',15,40,'sway',5,0],['🌴',85,35,'sway',5,.3],['🐒',50,55,'bounce',4,.2]]],
         ['A storm shakes the trees. Bananas everywhere!',[['🌩️',50,20,'flash',4,0],['🍌',25,30,'fall',3,.2],['🍌',55,25,'fall',3,.5],['🍌',80,35,'fall',3,.8]]],
         ['Catch the right ones in your basket!',[['@',50,50,'bounce',4,0],['🧺',50,75,'slide',4,.3],['🍌',50,25,'fall',3,.6]]]],
  pizza:[['Pizza Land opens for dinner…',[['🏠',50,45,'rise',6,0],['🌙',80,20,'drift',3,.3]]],
         ['The orders pile up for Chef Tony!',[['👨‍🍳',30,55,'bounce',5,0],['🧾',60,35,'flyin',3,.3],['🧾',75,45,'flyin',3,.6],['🧾',65,60,'flyin',3,.9]]],
         ['Top each pizza with the exact fraction!',[['@',25,55,'bounce',4,0],['🍕',60,50,'spin',6,.3],['🍅',72,35,'fall',2.5,.7]]]],
  till:[['Morning on Market Street…',[['🏪',50,45,'rise',6,0],['☀️',80,20,'drift',3,.3]]],
        ['The queue is getting long!',[['🧍',20,60,'slide',3.5,0],['🧍',35,60,'slide',3.5,.2],['🧍',50,60,'slide',3.5,.4],['🛒',70,62,'slide',3,.6]]],
        ['Ring up the right amount!',[['@',30,55,'bounce',4,0],['🧾',65,50,'flyin',5,.3],['💰',80,35,'spin',3,.7]]]],
  thermo:[['The Frozen Lake…',[['🧊',30,60,'drift',4,0],['🐧',60,58,'bounce',4,.3],['🐧',75,60,'bounce',3,.5]]],
          ['A storm is freezing everything!',[['❄️',20,20,'fall',3,0],['❄️',50,15,'fall',3,.3],['❄️',80,25,'fall',3,.6],['🌬️',50,50,'slide',5,.4]]],
          ['Find the exact temperature to save them!',[['@',30,55,'bounce',4,0],['🌡️',65,50,'rise',6,.3]]]],
  scale:[['The Castle of X…',[['🏰',50,45,'rise',7,0],['🦇',75,20,'drift',2.5,.4]]],
         ['The wizard locks the gate with magic!',[['🧙',35,55,'bounce',5,0],['✨',60,40,'spin',3,.3],['🔒',70,55,'flash',4,.6]]],
         ['Balance the scale to find x and walk in!',[['@',25,55,'bounce',4,0],['⚖️',62,50,'sway',6,.3]]]],
  grid:[['Shape City is growing…',[['🏙️',50,45,'rise',7,0],['🏗️',80,40,'sway',4,.4]]],
        ['The mayor needs new buildings!',[['🧑‍💼',35,55,'bounce',5,0],['📐',65,40,'spin',3.5,.3],['📏',75,55,'flyin',3,.6]]],
        ['Draw each plan on the grid!',[['@',25,55,'bounce',4,0],['🏢',62,52,'rise',6,.3]]]],
  lava:[['You reach Volcano Peak…',[['🌋',50,50,'rise',8,0],['☁️',20,20,'drift',3,.2],['☁️',80,25,'drift',3,.5]]],
        ['The ground shakes. The lava is rising!',[['🌋',50,55,'shake',7,0],['🔥',30,75,'rise',4,.2],['🔥',50,80,'rise',4,.4],['🔥',70,75,'rise',4,.6]]],
        ['Jump onto the rock with the right answer!',[['🪨',30,65,'rise',4,0],['🪨',70,65,'rise',4,.2],['@',30,40,'jump',4,.5]]]],
  space:[['The Matix Space Station…',[['🛰️',50,45,'drift',6,0],['⭐',20,20,'flash',2,.2],['⭐',80,30,'flash',2,.5]]],
         ['Asteroids incoming!',[['☄️',20,20,'flyin',4,0],['☄️',75,15,'flyin',4,.3],['☄️',50,30,'flyin',4,.6]]],
         ['Blast the one with the right answer!',[['@',30,60,'bounce',4,0],['🚀',55,50,'flyin',5,.3],['💥',75,30,'flash',4,.8]]]]};
function playScenes(G,id,lore,done){
  var sc=SCENES[id]||[[lore[1],[]]],k=0,box=D.createElement('div');box.className='tg-cut';
  box.innerHTML='<div class="tg-cut-stage" id="tgCut"></div><div class="tg-cut-cap" id="tgCap"></div><div class="tg-cut-bt"><button type="button" class="mxrn-b" id="tgSkip">'+E(T('Skip'))+'</button><button type="button" class="mxrn-b pri" id="tgNext">'+E(T('Next'))+' ▶</button></div><div class="tg-cut-dots" id="tgDots"></div>';
  if(G.ov.dataset.art)box.style.background='linear-gradient(rgba(0,0,0,.1),rgba(0,0,0,.35)),url(arcade/img/'+G.ov.dataset.art+') center/cover';
  G.ov.appendChild(box);var tm=0;
  function end(){clearTimeout(tm);box.remove();done();}
  function show(){
    if(k>=sc.length)return end();
    var av=W.mxGameAvatar?W.mxGameAvatar():{e:'🦉'};
    G.$('tgCut').innerHTML=sc[k][1].map(function(a){var em=a[0]==='@'?(av.html||av.e):a[0];
      var sz=a[4];if(PIC[em]){em='<img alt="" src="arcade/img/'+PIC[em]+'" style="width:1em;height:1em;object-fit:contain">';sz*=1.8;}
      return '<span class="tg-act a-'+a[3]+'" style="left:'+a[1]+'%;top:'+a[2]+'%;font-size:'+sz+'rem;animation-delay:'+a[5]+'s">'+em+'</span>';}).join('');
    var cap=G.$('tgCap'),txt=T(sc[k][0]),n=0;cap.textContent='';
    (function type(){if(n<=txt.length){cap.textContent=txt.slice(0,n++);tm=setTimeout(type,28);}})();
    G.$('tgDots').innerHTML=sc.map(function(_,i){return '<i class="'+(i===k?'on':'')+'"></i>';}).join('');
    G.$('tgNext').textContent=k===sc.length-1?'▶ '+T('Start'):T('Next')+' ▶';
  }
  G.$('tgNext').onclick=function(){k++;show();};G.$('tgSkip').onclick=end;
  show();
}
/* real game art instead of emojis in the cutscenes, and a picture background for every world */
var PIC={'🐒':'sp_jungle.png','🧺':'basket.png','🍌':'fruit_lemon.png','🍕':'pizza.png','💰':'coin.png','🛒':'fruit_watermelon.png','🐧':'sp_arctic.png','🏰':'castle.png','🔒':'gate.png',
  '🏗️':'sp_robot.png','🌋':'sp_volcano.png','🪨':'stone.png','☄️':'asteroid0.png','🚀':'ship.png','🛰️':'ship.png','🌴':'sp_jungle.png','⭐':'star.png','🔥':'bolt.png','💥':'bomb.png'};
var ART={catch:'bg_jungle_s.jpg',pizza:'bg_table.jpg',till:'bg_market.jpg',thermo:'bg_arctic_s.jpg',scale:'bg_haunted_s.jpg',grid:'bg_road.jpg',lava:'bg_volcano_s.jpg',space:'bg_space.jpg'};
var GAMES={arith:CATCH,frac:PIZZA,dec:TILL,neg:THERMO,alg:SCALE,geo:GRID,pow:LAVA,stat:SPACE};
function start(opt){
  opt=opt||{};
  var g=GAMES[opt.topic];
  if(!g||!W.MXML5)return RUN(opt); /* 🧩 order of operations keeps the Path Runner */
  close();frame(opt,opt.topic,g,g.help);
}
W.mxRunner.start=start;
var stop0=W.mxRunner.stop;W.mxRunner.stop=function(){close();stop0();};
W.mxRunner.games=GAMES;

var css=D.createElement('style');
css.textContent='.tg-me{position:absolute;left:14px;bottom:calc(30px + env(safe-area-inset-bottom,0px));z-index:3;width:84px;height:84px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2.4rem;background:#fff center/cover no-repeat;box-shadow:0 6px 16px rgba(0,0,0,.35);transition:left .35s cubic-bezier(.3,1.4,.5,1),top .35s cubic-bezier(.3,1.4,.5,1)}'
 +'.tg-me.hop{animation:tgHop .5s ease}.tg-me.oops{animation:tgOops .5s ease}.tg-me.jumped{transform:translate(-50%,0)}.tg-me.sink{transition:top .6s ease-in;top:110%!important;opacity:.4}'
 +'@keyframes tgHop{40%{transform:translateY(-40px) scale(1.1)}}@keyframes tgOops{20%,60%{transform:translateX(-10px) rotate(-8deg)}40%,80%{transform:translateX(10px) rotate(8deg)}}'
 +'.tg-cut{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--sky1),var(--sky2) 70%,var(--ground) 70%)}'
 +'.tg-cut-stage{position:relative;flex:1;overflow:hidden}.tg-act{position:absolute;transform:translate(-50%,-50%);opacity:0;animation-fill-mode:both;animation-duration:1s;line-height:1}'
 +'.tg-act .mh-av{width:1.4em!important;height:1.4em!important;font-size:.7em!important}'
 +'.a-rise{animation-name:aRise}.a-fall{animation-name:aFall;animation-duration:1.4s}.a-bounce{animation:aIn .5s both,aBounce .8s .5s infinite alternate}.a-sway{animation:aIn .5s both,aSway 2s .5s infinite alternate ease-in-out}'
 +'.a-flash{animation:aIn .3s both,aFlash .9s .3s infinite}.a-drift{animation:aIn .6s both,aDrift 4s .6s infinite alternate ease-in-out}.a-slide{animation-name:aSlide}.a-flyin{animation-name:aFly}.a-spin{animation:aIn .5s both,aSpin 3s .5s infinite linear}'
 +'.a-shake{animation:aIn .3s both,aShake .25s .3s infinite}.a-jump{animation:aIn .3s both,aJump 1.2s .3s infinite}'
 +'@keyframes aIn{from{opacity:0;transform:translate(-50%,-50%) scale(.4)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}'
 +'@keyframes aRise{from{opacity:0;transform:translate(-50%,30%)}to{opacity:1;transform:translate(-50%,-50%)}}@keyframes aFall{from{opacity:0;transform:translate(-50%,-300%) rotate(-30deg)}to{opacity:1;transform:translate(-50%,-50%) rotate(10deg)}}'
 +'@keyframes aBounce{to{transform:translate(-50%,-70%)}}@keyframes aSway{from{transform:translate(-50%,-50%) rotate(-6deg)}to{transform:translate(-50%,-50%) rotate(6deg)}}@keyframes aFlash{50%{opacity:.3}}'
 +'@keyframes aDrift{to{transform:translate(-30%,-50%)}}@keyframes aSlide{from{opacity:0;transform:translate(-250%,-50%)}to{opacity:1;transform:translate(-50%,-50%)}}@keyframes aFly{from{opacity:0;transform:translate(150%,-250%) scale(.6)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}'
 +'@keyframes aSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}@keyframes aShake{0%,100%{transform:translate(-50%,-50%)}25%{transform:translate(-54%,-48%)}75%{transform:translate(-46%,-52%)}}'
 +'@keyframes aJump{0%,100%{transform:translate(-50%,-50%)}40%{transform:translate(80%,-160%)}70%{transform:translate(150%,-30%)}}'
 +'.tg-cut-cap{min-height:3.2em;margin:0 16px;padding:14px 18px;border-radius:18px;background:rgba(0,0,0,.6);color:#fff;font-weight:800;font-size:1.15rem;text-align:center}'
 +'.tg-cut-bt{display:flex;justify-content:center;gap:10px;margin:12px 0 6px}.tg-cut-dots{display:flex;justify-content:center;gap:6px;margin-bottom:calc(14px + env(safe-area-inset-bottom,0px))}.tg-cut-dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.4)}.tg-cut-dots i.on{background:#fff;width:22px;border-radius:99px}'
 +'.tg-story{z-index:5}.tg-lore{max-width:460px;line-height:1.55;font-size:1.05rem;opacity:.95}'
 +'.mxtg-stage{position:relative;flex:1;min-height:260px;margin-top:6px;display:flex;align-items:center;justify-content:center;touch-action:none}'
 +'.tg-col{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}.tg-row{display:flex;align-items:center;justify-content:center;gap:28px;width:100%}.tg-row .tg-col{width:auto}'
 /* catch */
 +'.tg-fall{position:absolute;top:-12%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;font-size:2.2rem;pointer-events:none}.tg-fall b{font-size:1.15rem;background:#fde047;color:#3f2d00;border-radius:12px;padding:2px 10px;box-shadow:0 3px 0 rgba(0,0,0,.25)}'
 +'.tg-fall.got{transform:translateX(-50%) scale(1.3)}.tg-basket{position:absolute;bottom:2%;transform:translateX(-50%);font-size:3.4rem;transition:left .08s linear}'
 /* pizza */
 +'.tg-pizza{width:min(66vw,300px);height:auto;filter:drop-shadow(0 8px 0 rgba(0,0,0,.25))}.tg-slice path{fill:#fbbf24;stroke:#b45309;stroke-width:2;cursor:pointer}.tg-slice text{font-size:22px;opacity:0;pointer-events:none}.tg-slice.on path{fill:#f97316}.tg-slice.on text{opacity:1}'
 +'.tg-count,.tg-read{font-weight:900;font-size:1.4rem;background:rgba(0,0,0,.35);padding:6px 16px;border-radius:99px}.tg-read.sm{font-size:1rem}'
 /* till */
 +'.tg-till{font:900 2.2rem/1 ui-monospace,monospace;background:#052e16;color:#4ade80;padding:12px 20px;border-radius:14px;min-width:220px;text-align:right;border:3px solid #14532d}'
 +'.tg-keys{display:grid;grid-template-columns:repeat(3,64px);gap:8px}.tg-keys button{height:56px;border-radius:14px;border:0;background:#fff;color:#14151a;font:900 1.4rem inherit;font-family:inherit;box-shadow:0 4px 0 rgba(0,0,0,.25);cursor:pointer}'
 /* thermometer */
 +'.tg-thermo{position:relative;height:min(46vh,320px);width:90px;display:flex;justify-content:center;touch-action:none;cursor:ns-resize}.tg-ticks{position:absolute;left:0;top:0;bottom:30px;width:34px}.tg-ticks span{position:absolute;right:0;transform:translateY(-50%);font-size:.75rem;font-weight:800}'
 +'.tg-tube{position:relative;margin-left:30px;width:22px;height:calc(100% - 30px);border-radius:12px;background:rgba(255,255,255,.85);overflow:hidden;display:flex;align-items:flex-end}.tg-tube i{display:block;width:100%;background:#ef4444;transition:height .05s}'
 +'.tg-bulb{position:absolute;bottom:0;left:calc(50% + 15px);transform:translateX(-50%);width:40px;height:40px;border-radius:50%;background:#ef4444;border:4px solid rgba(255,255,255,.85)}'
 /* scale */
 +'.tg-scale{position:relative;width:min(84vw,420px);height:150px}.tg-beam{position:absolute;left:0;right:0;top:20px;height:10px;background:#e5e7eb;border-radius:6px;transition:transform .5s cubic-bezier(.3,1.6,.5,1)}'
 +'.tg-pan{position:absolute;top:14px;width:42%;padding:10px 4px;border-radius:0 0 40px 40px;background:rgba(255,255,255,.92);color:#1e1b4b;text-align:center;font-weight:900;font-size:1.3rem}.tg-pan.l{left:0}.tg-pan.r{right:0}'
 +'.tg-post{position:absolute;left:50%;top:26px;bottom:0;width:12px;transform:translateX(-50%);background:#9ca3af;border-radius:6px}'
 +'.tg-weights{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.tg-weights button{min-height:52px;padding:0 18px;border-radius:14px;border:3px solid #fff;background:var(--door);color:#fff;font:900 1.15rem inherit;font-family:inherit;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}'
 /* grid */
 +'.tg-grid{display:grid;gap:4px;width:min(90vw,440px)}.tg-cell{aspect-ratio:1;border-radius:6px;border:0;background:rgba(255,255,255,.22);cursor:pointer;padding:0}.tg-cell.on{background:#fde047;box-shadow:inset 0 -4px 0 rgba(0,0,0,.2)}'
 /* lava */
 +'.tg-holes{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 14px;width:min(92vw,460px)}.tg-hole{position:relative;height:88px;border-radius:50%/40%;background:radial-gradient(#fb923c,#b91c1c 70%);box-shadow:inset 0 6px 12px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}'
 +'.tg-rock{min-width:78px;min-height:58px;padding:0 10px;border-radius:40% 45% 38% 42%;border:0;background:#57534e;color:#fff;font:900 1.15rem inherit;font-family:inherit;cursor:pointer;box-shadow:0 6px 0 #292524}.tg-rock.up{animation:tgUp .25s ease-out}.tg-rock.hit{background:#fde047;color:#14151a}'
 +'@keyframes tgUp{from{transform:translateY(30px) scale(.6)}}'
 +'.tg-bar{position:absolute;left:8%;right:8%;bottom:0;height:8px;border-radius:99px;background:rgba(0,0,0,.35);overflow:hidden}.tg-bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#fde047,#f97316)}'
 /* space */
 +'.tg-ast{position:absolute;display:flex;flex-direction:column;align-items:center;border:0;background:none;color:#fff;cursor:pointer;font-family:inherit;padding:0}.tg-ast span{font-size:3rem}.tg-ast b{margin-top:-14px;font-size:1.15rem;background:rgba(15,23,42,.85);border:2px solid #93c5fd;border-radius:12px;padding:2px 10px}'
 +'.tg-ast.boom span{transform:scale(1.6);opacity:.3}.tg-ship{position:absolute;bottom:6%;left:50%;transform:translateX(-50%) rotate(-45deg);font-size:2.8rem}';
D.head.appendChild(css);
if(W.trAdd)W.trAdd({'Banana Catch':'Attrape-banane','Pizza Maker':'Pizzaïolo','Cash Register':'Caisse','Thermometer':'Thermomètre','Balance Scale':'Balance','Grid Builder':'Bâtisseur','Lava Jump':'Saut de lave','Asteroid Blaster':'Chasse aux astéroïdes','Skip':'Passer','Next':'Suivant',
  'Round':'Manche','You won!':'Gagné !','Serve!':'Servir !','slices':'parts','Check':'Vérifier','Build':'Construire','Tap two corners':'Touche deux coins','area':'aire','perimeter':'périmètre','Area':'Aire','and perimeter':'et périmètre',
  'Put toppings on':'Garnis','of the pizza':'de la pizza','This pizza has':'Cette pizza a','slices. Top':'parts. Garnis','of it':'de celle-ci','Top':'Garnis','off':'de réduction','New price?':'Nouveau prix ?','It costs':'Ça coûte','You pay':'Tu paies','Change?':'Monnaie ?',
  'It is':'Il fait','It gets':'Il fait','warmer':'de plus','colder':'de moins','Now?':'Maintenant ?','Day':'Jour','night':'nuit','How many degrees colder is the night?':'De combien de degrés la nuit est-elle plus froide ?',
  'Balance the scale':'Équilibre la balance','Build a rectangle with area':'Construis un rectangle d’aire','Build a rectangle with perimeter':'Construis un rectangle de périmètre',
  'Drag or tap to move the basket, or use ← →. Catch the right answer!':'Glisse ou touche pour bouger le panier, ou ← →. Attrape la bonne réponse !','Tap slices to add toppings, then serve the pizza.':'Touche les parts pour les garnir, puis sers la pizza.',
  'Type the amount on the keypad, then press OK.':'Tape le montant puis appuie sur OK.','Drag the thermometer (or use ↑ ↓) to the answer, then check.':'Glisse le thermomètre (ou ↑ ↓) jusqu’à la réponse, puis vérifie.',
  'Pick the weight that makes the scale balance.':'Choisis le poids qui équilibre la balance.','Tap one corner, then the opposite corner, to draw a building. Then build it.':'Touche un coin, puis le coin opposé, pour dessiner un bâtiment. Puis construis-le.',
  'Rocks pop out of the lava. Tap the one with the right answer!':'Des rochers sortent de la lave. Touche celui avec la bonne réponse !','Tap the asteroid with the right answer to blast it!':'Touche l’astéroïde avec la bonne réponse pour le détruire !'});
})();
