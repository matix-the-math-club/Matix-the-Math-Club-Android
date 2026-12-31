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
 +'.mh-easy .mh-links{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:20px 0 8px}'
 +'.mh-easy .mh-link{border:1px solid var(--border,rgba(0,0,0,.12));background:var(--card,#fff);color:inherit;border-radius:var(--r-pill);padding:12px 16px;min-height:44px;font:inherit;font-weight:700;cursor:pointer}'
 +'.mh-easy .mh-hero h1{display:none}'
 +'.mh-easy #mxaFeatNav{display:none!important}.mh-easy #lbFeat.mxa-row{display:block;overflow:visible}'
 +'.mh-feat{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mh-fchip{display:flex;align-items:center;gap:8px;min-height:48px;padding:8px 12px;border-radius:var(--r-lg);border:1px solid var(--border,rgba(0,0,0,.12));background:var(--card,#fff);color:inherit;font:inherit;text-align:left;cursor:pointer}.mh-fchip span{font-size:var(--fs-2xl)}.mh-fchip b{font-size:var(--fs-sm);line-height:1.2}'
 /* MAT-47: the last row of Home (More, video, Featured) clears the floating bottom menu on every screen size */
 +'.mh.mh-easy{padding-bottom:calc(120px + env(safe-area-inset-bottom,0px))!important}'
 /* MAT-49: playful, matix-like Home and banners (light and dark; the Apple glass look sits on top) */
 +'.mh-hero{position:relative;overflow:hidden}'
 +'.mh-mascot{position:absolute;top:10px;right:14px;font-size:var(--fs-4xl);line-height:1;animation:mhBob 3.2s ease-in-out infinite;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}'
 +'.mh-hero .mh-hi,.mh-hero p{position:relative;padding-right:60px}.mh-hero .mh-go,.mh-hero .mh-tip,.mh-hero .mh-prog,.mh-hero .mh-stats{position:relative}'
 +'.mh-tip{display:flex;gap:8px;align-items:flex-start;width:100%;margin-top:12px;padding:12px 12px;border:0;border-radius:var(--r-lg);background:rgba(0,0,0,.2);color:#fff;font:inherit;font-size:var(--fs-sm);line-height:1.35;text-align:left;cursor:pointer}'
 +'.mh-tip b{white-space:nowrap;font-size:var(--fs-sm)!important}.mh-tip>span{flex:1;font-size:var(--fs-sm)!important;font-weight:600!important;line-height:1.35!important;display:block;width:auto!important;height:auto!important;background:none!important}'
 +'.mh-pop{animation:mhPop .35s cubic-bezier(.3,1.4,.5,1)}'
 /* tiles: a tint of their colour, a tilted sticker icon, a bounce when pressed */
 +'.mh-q small{display:block;font-size:var(--fs-xs);font-weight:700;color:var(--muted,#7d7a75);line-height:1.1}'
 /* Featured chips and the links: matix colours */
 +'.mh-easy .mh-h{font-weight:900}'
 /* the other main screens: their banners get the same floating math */
 +'.lb-ph,.mlv-hero,.mh-avcard{position:relative;overflow:hidden}'
 +'.page-title .emoji,.lb-ph .ic{display:inline-block;animation:mhPop .5s cubic-bezier(.3,1.4,.5,1)}'
 +'@keyframes mhFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-7px) rotate(8deg)}}'
 +'@keyframes mhBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}'
 +'@keyframes mhPop{from{transform:scale(.88);opacity:.4}to{transform:scale(1);opacity:1}}'
 +'body.no-motion .mh-deco i,body.no-motion .mh-mascot,body.no-motion .mh-pop,body.no-motion .page-title .emoji{animation:none!important}'
 +'@media (prefers-reduced-motion:reduce){.mh-deco i,.mh-mascot,.mh-pop,.page-title .emoji,.lb-ph .ic{animation:none!important}}'
 /* MAT-52: one playful matix look on every page (light and dark; the Apple glass look sits on top) */
 /* a page with a colour banner does not repeat its title underneath */
 +'#content:has(.lb-ph) .page-title,#content:has(.lb-ph) .page-sub{display:none!important}'
 /* pages without a banner (Math Chat, Friends, My User…): their title becomes one */
 +'#content .page-title{display:flex!important;align-items:center;gap:12px;padding:12px 16px;border-radius:var(--r-lg);color:var(--mxa-ink)!important;background:var(--mxa-accent-soft);font-weight:800}'
 +'#content .page-title,#content .page-title :not(.emoji):not(.emoji *){-webkit-text-fill-color:currentColor!important}#content .page-title :not(.emoji):not(.emoji *){background:none!important}'
 +'#content .page-title .emoji{display:grid;place-items:center;width:44px;height:44px;flex:none;filter:none;border-radius:var(--r-md);background:var(--mxa-accent);color:var(--mxa-accent-ink)}'
 +'#content .page-sub{font-weight:600}'
 /* the Math Chat list heading: a small banner too */
 +'.mc-shead>b{display:block;padding:12px 16px;margin-bottom:8px;border-radius:var(--r-md);color:var(--mxa-ink);font-weight:800;background:var(--mxa-accent-soft)}'
 /* banners: rounder, the icon as a tilted sticker */
 +'#content .lb-ph{border-radius:var(--r-lg)!important}#content .lb-ph .ic{border-radius:var(--r-md);width:44px;height:44px}'
 /* quick buttons under a banner, tabs and filters: colourful pills */
 +'.lb-qbtn{display:inline-flex;align-items:center;gap:8px;min-height:44px;border-radius:var(--r-pill)!important;font-weight:700!important;border:1px solid var(--mxa-line2)!important;background:var(--mxa-panel)!important;color:var(--mxa-ink)!important;box-shadow:none!important}'
 +'.lb-qbtn:active,.pt-seg:active{transform:scale(.94)}'
 +'.pt-seg{border-radius:var(--r-pill)!important;font-weight:800!important}.pt-seg.on{background:var(--mxa-accent)!important;color:var(--mxa-accent-ink)!important;border-color:transparent!important}'
 /* cards: one corner size */
 +'#content .card,#content .mxa-sec{border-radius:var(--r-lg)!important}'
 +'#content .mxa-h,#content h2,#content h3{font-weight:900}'
 /* buttons: bouncy pills */
 +'#content .btn{border-radius:var(--r-pill)!important;font-weight:800;transition:transform .18s cubic-bezier(.3,1.4,.5,1)}#content .btn:active{transform:scale(.94)}'
 /* fields: rounder, a ring in the theme colour when typing */
 +'#content input[type=text],#content input[type=search],#content input[type=email],#content input[type=password],#content input:not([type]),#content textarea,#content select,#content .mc-search{border-radius:var(--r-lg)!important}'
 +'#content input:focus,#content textarea:focus,#content select:focus{outline:none!important;box-shadow:0 0 0 3px var(--mxa-accent-soft)!important;border-color:var(--mxa-accent)!important}'
 /* list rows: rounded */
 +'.mc-row,.mxs-row,.idea-item,.pt-row,.u-card{border-radius:var(--r-lg)!important}'
 /* empty screens: the owl */
 +'#content .empty,#content .mxs-empty{text-align:center;font-weight:700;color:var(--muted,#7d7a75)}'
 +'#content .empty:not(:has(.big))::before,#content .mxs-empty::before{content:"🦉";display:block;font-size:var(--fs-4xl);margin-bottom:4px;animation:mhBob 3.2s ease-in-out infinite}'
 +'body.no-motion #content .empty::before,body.no-motion #content .mxs-empty::before{animation:none}'
 +'@media (max-width:700px){'
   /* the tabs at the top behave like a browser: on phones the bottom menu does that job */
   +'#tbTabs{visibility:hidden}'
   /* Home */
   +'.mh{padding:12px 12px 110px!important}'
   +'.mh-hero{padding:16px 16px!important;border-radius:var(--r-xl)!important}'
   +'.mh-hero p{margin:0 0 12px!important;font-size:var(--fs-md)}'
   +'.mh-hero .mh-go,.mh-go{min-height:48px!important;font-size:var(--fs-md)!important}'
   +'.mh-quick{gap:8px!important;margin:12px 0!important}'
   +'.mh-q{padding:12px 4px!important;border-radius:var(--r-lg)!important}'
   +'.mh-q span{width:44px!important;height:44px!important;border-radius:var(--r-md)!important}'
   +'.mh-q b{font-size:var(--fs-xs)!important}.mh-q small{display:none}'
   +'.mh-h{font-size:var(--fs-md)!important;margin:16px 4px 8px!important}'
   +'.mh-units{gap:8px!important}.mh-unit{padding:12px!important;border-radius:var(--r-lg)!important}'
   /* every page: lighter page banners, cards and buttons */
   +'.lb-ph{padding:12px 16px!important;border-radius:var(--r-lg)!important;margin-bottom:12px!important;min-height:0!important}'
   +'.lb-ph h1{font-size:var(--fs-lg)!important;margin:0!important}.lb-ph p{font-size:var(--fs-sm)!important;margin:2px 0 0!important}.lb-ph .ic{font-size:var(--fs-2xl)!important}'
   +'.wrap{padding:16px 12px 100px!important}'
   +'.card{padding:16px!important;border-radius:var(--r-lg)!important}'
   +'.btn{padding:12px 16px!important;min-height:44px}'
   +'.page-title{font-size:var(--fs-xl)!important;margin-bottom:4px!important}.page-sub{font-size:var(--fs-sm)!important;margin-bottom:12px!important}'
   +'.mxa-sec{padding:16px!important;border-radius:var(--r-lg)!important}'
   /* Featured on Home: small cards in two columns instead of big posters */
   +'.mh-easy .lb-feat{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important;margin:12px 0!important}'
   +'.mh-easy .lb-card{min-height:0!important;height:auto!important;padding:12px!important;border-radius:var(--r-lg)!important;width:auto!important}'
   +'.mh-easy .lb-card .art,.mh-easy .lb-card .num,.mh-easy .lb-card .cta,.mh-easy .lb-card p{display:none!important}'
   +'.mh-easy .lb-card h3{font-size:var(--fs-md)!important;margin:4px 0 0!important}.mh-easy .lb-card .fic{font-size:var(--fs-2xl)!important;position:static!important}'
   /* Math Learn: a smaller banner and level buttons */
   +'.mlv-hero{padding:12px 16px!important;border-radius:var(--r-lg)!important;gap:12px!important;margin-bottom:12px!important}'
   +'.mlv-hero h1,.mlv-hero h2{font-size:var(--fs-lg)!important;margin:0 0 2px!important}.mlv-hero p{font-size:var(--fs-sm)!important;line-height:1.35!important;margin:0!important}'
   +'.mlv-hero img,.mlv-hero .mlv-owl{max-width:44px!important;max-height:44px!important;font-size:var(--fs-3xl)!important}'
   +'.mlv-card{padding:16px!important;border-radius:var(--r-lg)!important}.mlv-card h2,.mlv-card h3{font-size:var(--fs-lg)!important}'
   +'.mlv-lv{gap:8px!important}.mlv-lvb{padding:12px!important;border-radius:var(--r-lg)!important;min-height:0!important}'
   +'.mlv-lvb b{font-size:var(--fs-md)!important}.mlv-lvb span,.mlv-lvb small{font-size:var(--fs-sm)!important}'
   +'.mlv-chips{gap:8px!important}.mlv-chips button{padding:8px 12px!important;font-size:var(--fs-sm)!important;min-height:44px!important}'
   /* My User: a smaller avatar card */
   +'.mh-avcard{padding:12px 16px!important;border-radius:var(--r-lg)!important;min-height:0!important;margin:12px 12px!important}'
   +'.mh-avcard img{width:64px!important;height:64px!important}'
   +'.mh-avcard h2,.mh-avcard h3,.mh-avcard b{font-size:var(--fs-md)!important}.mh-avcard p{font-size:var(--fs-sm)!important;margin:2px 0!important}'
   +'.mh-avcard button,.mh-avcard .btn{min-height:44px!important;padding:8px 16px!important;font-size:var(--fs-sm)!important}'
   +'.mxa-me h1{font-size:var(--fs-xl)!important}'
   /* the More menu: small tiles, four in a row */
   +'#mxMore .mxmo-panel{padding:16px 16px 24px!important}'
   +'#mxMore .mxmo-head h2{font-size:var(--fs-xl)!important}#mxMore .mxmo-x{width:44px!important;height:44px!important}'
   +'#mxMore .mxmo-q{min-height:44px!important;padding:8px 12px!important;font-size:var(--fs-md)!important}'
   +'#mxMore .mxmo-grid{grid-template-columns:repeat(4,1fr)!important;gap:8px!important}'
   +'#mxMore .mxmo-tile{min-height:0!important;padding:8px 2px!important;border-radius:var(--r-md)!important;gap:2px!important}'
   +'#mxMore .mxmo-tile>span:first-child{font-size:var(--fs-2xl)!important}#mxMore .mxmo-l{font-size:var(--fs-xs)!important;line-height:1.15}'
   +'#mxMore h3{font-size:var(--fs-md)!important;margin:16px 0 8px!important}#mxMore .mxmo-set{min-height:44px!important;padding:8px 2px!important}'
   +'#mxMore .mxmo-seg button{width:44px!important;height:44px!important}'
   /* the bottom menu: a little slimmer */
   +'#lbDock{padding:4px!important}#lbDock button{min-height:44px!important;padding:4px 4px!important}'
 +'}';
D.head.appendChild(css);

/* MAT-97: page titles use the menu's line icon */
var rc0=W.renderContent;
if(typeof rc0==='function')W.renderContent=function(){var r=rc0.apply(this,arguments);try{var t=W.activeTab(),e=D.querySelector('#content .page-title .emoji'),i=t&&W.mxNav&&W.mxNav(t.kind,24);if(e&&i)e.innerHTML=i;}catch(x){}return r;};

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
