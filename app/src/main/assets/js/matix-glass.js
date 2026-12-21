/* =====================================================================
   1.2.8: Liquid Glass look for the Apple app (iPhone, iPad, Mac).
   The native parts of the Apple app (launch screen, "could not load", the in-app island) already use
   Apple's real Liquid Glass (MatixApp.swift). This gives the web screens inside it the same feel:
   the bottom menu, the top bar, the More menu, dialogs, toasts, Home tiles and cards become
   see-through glass with a soft blur and a light edge.
   - On only in the Apple app (the page is served from matix://). Android and the website look as before.
     To preview it anywhere: localStorage.setItem('mx_glass','1') and reload.
   - Off with High contrast (More → Easier to use) and with the system's "Reduce transparency".
   ===================================================================== */
(function(W,D){
'use strict';
var on=false;
try{on=location.protocol==='matix:'||localStorage.getItem('mx_glass')==='1';}catch(e){}
if(!on)return;
D.documentElement.classList.add('mx-glass');

var G='html.mx-glass body:not(.mx-hc) ';
var light='background:rgba(255,255,255,.56)!important;-webkit-backdrop-filter:blur(22px) saturate(180%)!important;backdrop-filter:blur(22px) saturate(180%)!important;'
  +'border:1px solid rgba(255,255,255,.7)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.85),inset 0 -1px 0 rgba(0,0,0,.04),0 10px 30px rgba(15,23,42,.14)!important;';
var dark='background:rgba(34,34,40,.5)!important;border-color:rgba(255,255,255,.16)!important;'
  +'box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -1px 0 rgba(0,0,0,.25),0 10px 30px rgba(0,0,0,.45)!important;';
var PANELS=['.lb-dock','#mxMore .mxmo-panel','.cc-modal .cc-box','.toast','.mxn-ask','#mxUpdCard'];
var TILES=['.mh-link','.mxmo-tile','.card','.mxa-sec','.mxs-row'];
function sel(list,pre){return list.map(function(s){return pre+s;}).join(',');}
var css=D.createElement('style');css.id='mxGlassCss';
css.textContent=''
  /* floating parts: the strongest glass */
  +sel(PANELS,G)+'{'+light+'}'
  +sel(PANELS,G.replace('body:not','body.dark:not'))+'{'+dark+'}'
  /* the dock: rounder, a little more see-through, and the current section as a glass pill */
  +G+'.lb-dock{border-radius:30px!important;background:rgba(255,255,255,.48)!important}'
  +G+'.lb-dock button.on,'+G+'.lb-dock button[aria-current]{background:rgba(255,255,255,.75)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 2px 8px rgba(15,23,42,.12)!important}'
  +'html.mx-glass body.dark:not(.mx-hc) .lb-dock button.on,html.mx-glass body.dark:not(.mx-hc) .lb-dock button[aria-current]{background:rgba(255,255,255,.14)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22)!important}'
  /* the top bar */
  +G+'.titlebar{background:rgba(255,255,255,.5)!important;-webkit-backdrop-filter:blur(22px) saturate(180%)!important;backdrop-filter:blur(22px) saturate(180%)!important;border-bottom:1px solid rgba(255,255,255,.6)!important}'
  +'html.mx-glass body.dark:not(.mx-hc) .titlebar{background:rgba(30,30,34,.5)!important;border-bottom-color:rgba(255,255,255,.12)!important}'
  /* the dimmed backdrop behind dialogs and the More menu: a little lighter, so the glass shows the page */
  +G+'.cc-modal{background:rgba(24,22,44,.28)!important}'
  +G+'#mxMore .mxmo-bg{background:rgba(24,22,44,.22)!important}'
  /* tiles and cards: lighter glass, so lists stay easy to read */
  +sel(TILES,G)+'{background:rgba(255,255,255,.62)!important;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);'
    +'box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 4px 16px rgba(15,23,42,.08)!important}'   /* each tile keeps its own border colour */
  +sel(TILES,G.replace('body:not','body.dark:not'))+'{background:rgba(40,40,46,.55)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 4px 16px rgba(0,0,0,.35)!important}'
  /* Home tiles: glass inside, but their own coloured ring stays */
  +G+'.mh-q{background:rgba(255,255,255,.6)!important;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}'
  +'html.mx-glass body.dark:not(.mx-hc) .mh-q{background:rgba(40,40,46,.55)!important}'
  /* buttons: glossy edge */
  +G+'.btn:not(.ghost):not(.danger){box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 2px 8px rgba(15,23,42,.14)!important}'
  /* the system's "Reduce transparency": solid again */
  +'@media (prefers-reduced-transparency: reduce){html.mx-glass *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'
    +sel(PANELS.concat(TILES),'html.mx-glass body ')+'{background:var(--card,#fff)!important}'
    +sel(PANELS.concat(TILES),'html.mx-glass body.dark ')+'{background:#222!important}}';
D.head.appendChild(css);
W.mxGlass={on:true};
})(window,document);
