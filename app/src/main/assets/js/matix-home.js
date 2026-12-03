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

function render(c){
  var S=course(),steps=(S.course||[]).length,done=Object.keys(S.done||{}).length,placed=!!S.placed&&steps>0;
  var pct=steps?Math.round(100*done/steps):0,greet='';try{greet=W.lbGreeting();}catch(e){}
  var tiles=[['learn','🦉','Math Learn','Your course'],['ai','✨','Matix AI','Step-by-step help'],['chat','🧮','Math Chat','Talk with friends'],
    ['friends','🤝','Friends','Add and see friends'],['messages','🔔','Inbox','News and replies'],['myuser','👤','My User','Profile and settings']];
  try{if(W.STATIC&&W.STATIC.some(function(s){return s.kind==='teacher';}))tiles.push(['teacher','🍎','Teacher','Classes and homework']);}catch(e){}
  c.innerHTML='<div class="mh">'
    +'<section class="mh-hero"><div class="mh-hi">'+E(greet||T('Hi!'))+'</div>'
      +'<h1>'+E(placed?T('Ready for today’s math?'):T('Let’s find your level'))+'</h1>'
      +(placed?'<div class="mh-prog"><div class="mh-bar"><i style="width:'+pct+'%"></i></div><span>'+done+' / '+steps+' '+E(T('steps'))+'</span></div>'
        +'<div class="mh-stats"><span>⭐ <b>'+(S.xp||0)+'</b> '+E(T('points'))+'</span><span>🔥 <b>'+((S.streak&&S.streak.n)||0)+'</b> '+E(T('day streak'))+'</span></div>'
        :'<p>'+E(T('A few quick questions, then your own course with a game for every chapter.'))+'</p>')
      +'<button type="button" class="mh-go" id="mhGo">'+(placed?'🦉 '+E(T('Continue my course')):'🧭 '+E(T('Find my level')))+' →</button></section>'
    +'<div class="mh-tiles">'+tiles.map(function(t){return '<button type="button" class="mh-tile" data-k="'+t[0]+'"><span class="mh-ic">'+t[1]+'</span><b>'+E(T(t[2]))+'</b><small>'+E(T(t[3]))+'</small></button>';}).join('')+'</div>'
    +'<p class="mh-foot">'+E(T('Made with'))+' ❤️ '+E(T('by'))+' <b>Matix the Math Club</b></p></div>';
  D.getElementById('mhGo').onclick=function(){W.openTab({kind:'learn'});};
  c.querySelectorAll('.mh-tile').forEach(function(b){b.onclick=function(){W.openTab({kind:b.dataset.k});};});
}
W.renderHome=render;

var css=D.createElement('style');
css.textContent='.mh{max-width:760px;margin:0 auto;padding:16px 16px 120px}'
 +'.mh-hero{padding:26px 22px;border-radius:28px;color:#fff;background:linear-gradient(135deg,#f97316,#ec4899 60%,#8b5cf6);box-shadow:0 18px 40px -18px rgba(236,72,153,.6)}'
 +'.mh-hi{opacity:.9;font-weight:700}.mh-hero h1{margin:6px 0 10px;font-size:clamp(1.6rem,6vw,2.2rem);line-height:1.15}.mh-hero p{margin:0 0 14px;opacity:.92;line-height:1.45}'
 +'.mh-prog{display:flex;align-items:center;gap:12px;margin:6px 0}.mh-bar{flex:1;height:12px;border-radius:99px;background:rgba(255,255,255,.3);overflow:hidden}.mh-bar i{display:block;height:100%;background:#fff;border-radius:99px;transition:width .6s ease}'
 +'.mh-prog span{font-weight:800;white-space:nowrap}.mh-stats{display:flex;gap:16px;flex-wrap:wrap;margin:6px 0 14px;font-weight:700}'
 +'.mh-go{width:100%;min-height:60px;border:0;border-radius:999px;background:#fff;color:#c2410c;font:inherit;font-size:1.2rem;font-weight:900;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.15);transition:transform .18s cubic-bezier(.3,1.4,.5,1)}'
 +'.mh-go:hover{transform:translateY(-2px)}.mh-go:active{transform:scale(.97)}'
 +'.mh-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:18px}'
 +'.mh-tile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px;border-radius:22px;border:1px solid var(--border,rgba(0,0,0,.08));background:var(--card,#fff);color:var(--text,inherit);font:inherit;text-align:left;cursor:pointer;transition:transform .18s cubic-bezier(.3,1.4,.5,1),box-shadow .2s}'
 +'.mh-tile:hover{transform:translateY(-3px);box-shadow:0 12px 24px -14px rgba(0,0,0,.35)}.mh-tile:active{transform:scale(.97)}'
 +'.mh-ic{font-size:2rem}.mh-tile small{opacity:.65}.mh-foot{text-align:center;opacity:.6;margin-top:22px}';
D.head.appendChild(css);
if(W.trAdd)W.trAdd({'Ready for today’s math?':'Prêt pour les maths du jour ?','Let’s find your level':'Trouvons ton niveau','steps':'étapes','day streak':'jours de suite',
  'A few quick questions, then your own course with a game for every chapter.':'Quelques questions rapides, puis ton propre parcours avec un jeu pour chaque chapitre.',
  'Continue my course':'Continuer mon parcours','Your course':'Ton parcours','Step-by-step help':'Aide étape par étape','Talk with friends':'Parle avec tes amis',
  'Add and see friends':'Ajoute et vois tes amis','News and replies':'Nouvelles et réponses','Profile and settings':'Profil et réglages','Classes and homework':'Classes et devoirs'});
})();
