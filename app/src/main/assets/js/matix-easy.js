/* =====================================================================
   MAT-44 (1.2.8 beta): an easier, lighter Matix on phones.
   Loaded last, so it only adds styles and two small helpers on top of everything else:
   - no browser-style tab bar on phones (the bottom menu is the way around)
   - no floating ☰ bubble when the bottom menu is always shown
   - smaller padding, corners, headers and buttons on phones: less bulky everywhere
   - a red dot on More when there is something new in the Inbox (Inbox moved into More)
   Big touch targets stay at least 44 px high.
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
if(W.__mxEasy)return;W.__mxEasy=true;

var css=D.createElement('style');css.id='mxEasyCss';
css.textContent=''
 /* the bottom menu toggle is not needed while the menu is always on screen */
 +'body.mx-dock-always #mxDockToggle{display:none!important}'
 /* the red dot for news in the Inbox */
 +'#lbDock .mx-more{position:relative}#lbDock .mx-more.mx-dot::after{content:"";position:absolute;top:6px;right:16px;width:9px;height:9px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 2px var(--card,#fff)}'
 /* Home's short footer links */
 +'.mh-easy .mh-links{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:18px 0 8px}'
 +'.mh-easy .mh-link{border:1px solid var(--border,rgba(0,0,0,.12));background:var(--card,#fff);color:inherit;border-radius:999px;padding:10px 16px;min-height:44px;font:inherit;font-weight:700;cursor:pointer}'
 +'.mh-easy .mh-hero h1{display:none}'
 +'.mh-easy #mxaFeatNav{display:none!important}.mh-easy #lbFeat.mxa-row{display:block;overflow:visible}'
 +'.mh-feat{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mh-fchip{display:flex;align-items:center;gap:8px;min-height:48px;padding:8px 12px;border-radius:14px;border:1px solid var(--border,rgba(0,0,0,.12));background:var(--card,#fff);color:inherit;font:inherit;text-align:left;cursor:pointer}.mh-fchip span{font-size:1.4rem}.mh-fchip b{font-size:.9rem;line-height:1.2}'
 +'@media (max-width:700px){'
   /* the tabs at the top behave like a browser: on phones the bottom menu does that job */
   +'#tbTabs{visibility:hidden}'
   /* Home */
   +'.mh{padding:10px 12px 110px!important}'
   +'.mh-hero{padding:16px 16px!important;border-radius:20px!important;box-shadow:0 8px 20px -14px rgba(236,72,153,.6)!important}'
   +'.mh-hero p{margin:0 0 10px!important;font-size:.95rem}'
   +'.mh-hero .mh-go,.mh-go{min-height:48px!important;font-size:1.02rem!important;box-shadow:0 3px 0 rgba(0,0,0,.12)!important}'
   +'.mh-quick{gap:8px!important;margin:12px 0!important}'
   +'.mh-q{padding:10px 4px!important;border-radius:16px!important;border-width:2px!important}'
   +'.mh-q span{width:40px!important;height:40px!important;font-size:1.35rem!important;border-radius:12px!important}'
   +'.mh-q b{font-size:.8rem!important}'
   +'.mh-h{font-size:1.02rem!important;margin:16px 4px 8px!important}'
   +'.mh-units{gap:8px!important}.mh-unit{padding:12px!important;border-radius:16px!important}'
   /* every page: lighter page banners, cards and buttons */
   +'.lb-ph{padding:12px 14px!important;border-radius:16px!important;margin-bottom:12px!important;min-height:0!important}'
   +'.lb-ph h1{font-size:1.15rem!important;margin:0!important}.lb-ph p{font-size:.88rem!important;margin:2px 0 0!important}.lb-ph .ic{font-size:1.5rem!important}'
   +'.wrap{padding:14px 12px 100px!important}'
   +'.card{padding:14px!important;border-radius:14px!important}'
   +'.btn{padding:10px 16px!important;min-height:44px}'
   +'.page-title{font-size:1.3rem!important;margin-bottom:4px!important}.page-sub{font-size:.9rem!important;margin-bottom:12px!important}'
   +'.mxa-sec{padding:14px!important;border-radius:14px!important}'
   /* Featured on Home: small cards in two columns instead of big posters */
   +'.mh-easy .lb-feat{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important;margin:12px 0!important}'
   +'.mh-easy .lb-card{min-height:0!important;height:auto!important;padding:12px!important;border-radius:14px!important;width:auto!important}'
   +'.mh-easy .lb-card .art,.mh-easy .lb-card .num,.mh-easy .lb-card .cta,.mh-easy .lb-card p{display:none!important}'
   +'.mh-easy .lb-card h3{font-size:.95rem!important;margin:4px 0 0!important}.mh-easy .lb-card .fic{font-size:1.5rem!important;position:static!important}'
   /* Math Learn: a smaller banner and level buttons */
   +'.mlv-hero{padding:12px 14px!important;border-radius:16px!important;gap:10px!important;margin-bottom:12px!important}'
   +'.mlv-hero h1,.mlv-hero h2{font-size:1.15rem!important;margin:0 0 2px!important}.mlv-hero p{font-size:.88rem!important;line-height:1.35!important;margin:0!important}'
   +'.mlv-hero img,.mlv-hero .mlv-owl{max-width:44px!important;max-height:44px!important;font-size:2rem!important}'
   +'.mlv-card{padding:14px!important;border-radius:16px!important}.mlv-card h2,.mlv-card h3{font-size:1.1rem!important}'
   +'.mlv-lv{gap:8px!important}.mlv-lvb{padding:10px!important;border-radius:14px!important;min-height:0!important}'
   +'.mlv-lvb b{font-size:.95rem!important}.mlv-lvb span,.mlv-lvb small{font-size:.8rem!important}'
   +'.mlv-chips{gap:6px!important}.mlv-chips button{padding:6px 10px!important;font-size:.85rem!important;min-height:36px!important}'
   /* My User: a smaller avatar card */
   +'.mh-avcard{padding:10px 14px!important;border-radius:16px!important;min-height:0!important;margin:10px 12px!important}'
   +'.mh-avcard img{width:64px!important;height:64px!important}'
   +'.mh-avcard h2,.mh-avcard h3,.mh-avcard b{font-size:1rem!important}.mh-avcard p{font-size:.85rem!important;margin:2px 0!important}'
   +'.mh-avcard button,.mh-avcard .btn{min-height:40px!important;padding:8px 14px!important;font-size:.9rem!important}'
   +'.mxa-me h1{font-size:1.3rem!important}'
   /* the More menu: small tiles, four in a row */
   +'#mxMore .mxmo-panel{padding:14px 14px 24px!important}'
   +'#mxMore .mxmo-head h2{font-size:1.2rem!important}#mxMore .mxmo-x{width:40px!important;height:40px!important}'
   +'#mxMore .mxmo-q{min-height:42px!important;padding:8px 12px!important;font-size:.95rem!important}'
   +'#mxMore .mxmo-grid{grid-template-columns:repeat(4,1fr)!important;gap:6px!important}'
   +'#mxMore .mxmo-tile{min-height:0!important;padding:8px 2px!important;border-radius:12px!important;gap:2px!important}'
   +'#mxMore .mxmo-tile>span:first-child{font-size:1.4rem!important}#mxMore .mxmo-l{font-size:.72rem!important;line-height:1.15}'
   +'#mxMore h3{font-size:1rem!important;margin:14px 0 6px!important}#mxMore .mxmo-set{min-height:44px!important;padding:6px 2px!important}'
   +'#mxMore .mxmo-seg button{width:40px!important;height:40px!important}'
   /* the bottom menu: a little slimmer */
   +'#lbDock{padding:5px!important}#lbDock button{min-height:44px!important;padding:4px 4px!important}'
 +'}';
D.head.appendChild(css);

/* ---------- the red dot on More ---------- */
function me(){return W.ME||null;}
function seen(){try{return +(localStorage.getItem('mx_messages_seen_'+me())||0);}catch(e){return 0;}}
function paintDot(n){var m=D.querySelector('#lbDock .mx-more');if(m){m.classList.toggle('mx-dot',n>0);m.setAttribute('aria-label',(n>0?'('+n+') ':'')+(m.getAttribute('aria-label')||'').replace(/^\(\d+\) /,''));}}
var last=0,count=0;
function check(){
  if(!me()||typeof W.fbGet!=='function'||D.hidden)return;
  var t=null;try{t=W.activeTab&&W.activeTab();}catch(e){}
  if(t&&t.kind==='messages'){count=0;paintDot(0);return;}
  if(Date.now()-last<30000){paintDot(count);return;}
  last=Date.now();
  W.fbGet('/notifications/'+encodeURIComponent(me())).then(function(o){
    var s=seen();count=Object.keys(o||{}).filter(function(k){var v=o[k]||{};return (v.at||0)>s;}).length;paintDot(count);
  });
}
setInterval(check,3000);

/* ---------- the simple Home from the start ----------
   The app's first screen is drawn before js/matix-home.js has loaded, so it showed the older, bigger Home
   until you changed page. Draw Home again once, as soon as the new one is there. */
function freshHome(){
  var c=D.getElementById('content'),t=null;try{t=W.activeTab&&W.activeTab();}catch(e){}
  if(!c||!t||t.kind!=='home'||c.querySelector('.mh')||!c.querySelector('.lb-home'))return false;
  try{W.renderContent();}catch(e){}
  return true;
}
var tries=0,iv=setInterval(function(){if(freshHome()||++tries>40)clearInterval(iv);},250);
try{new MutationObserver(function(){freshHome();}).observe(D.getElementById('content')||D.body,{childList:true});}catch(e){}
})();
