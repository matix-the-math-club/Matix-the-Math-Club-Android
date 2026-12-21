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
 /* MAT-47: the last row of Home (More, video, Featured) clears the floating bottom menu on every screen size */
 +'.mh.mh-easy{padding-bottom:calc(120px + env(safe-area-inset-bottom,0px))!important}'
 /* MAT-49: playful, matix-like Home and banners (light and dark; the Apple glass look sits on top) */
 +'.mh-hero{position:relative;overflow:hidden}'
 +'.mh-deco{position:absolute;inset:0;pointer-events:none}'
 +'.mh-deco i{position:absolute;font-style:normal;font-weight:900;color:rgba(255,255,255,.22);font-size:1.5rem;animation:mhFloat 6s ease-in-out infinite}'
 +'.mh-deco i:nth-child(1){top:6%;right:30%}.mh-deco i:nth-child(2){top:52%;right:5%;animation-delay:-1s;font-size:1.9rem}'
 +'.mh-deco i:nth-child(3){bottom:6%;left:44%;animation-delay:-2s}.mh-deco i:nth-child(4){top:10%;left:58%;animation-delay:-3s;font-size:1.2rem}'
 +'.mh-deco i:nth-child(5){bottom:26%;right:24%;animation-delay:-4s}.mh-deco i:nth-child(6){top:38%;left:70%;animation-delay:-5s;font-size:1.1rem}'
 +'.mh-deco i:nth-child(7){bottom:12%;right:48%;animation-delay:-2.5s;font-size:1.3rem}'
 +'.mh-mascot{position:absolute;top:10px;right:14px;font-size:2.6rem;line-height:1;animation:mhBob 3.2s ease-in-out infinite;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}'
 +'.mh-hero .mh-hi,.mh-hero p{position:relative;padding-right:58px}.mh-hero .mh-go,.mh-hero .mh-tip,.mh-hero .mh-prog,.mh-hero .mh-stats{position:relative}'
 +'.mh-tip{display:flex;gap:8px;align-items:flex-start;width:100%;margin-top:12px;padding:10px 12px;border:0;border-radius:16px;background:rgba(255,255,255,.2);color:#fff;font:inherit;font-size:.9rem;line-height:1.35;text-align:left;cursor:pointer}'
 +'.mh-tip b{white-space:nowrap;font-size:.85rem!important}.mh-tip span{flex:1;font-size:.88rem!important;font-weight:600!important;line-height:1.35!important;display:block;width:auto!important;height:auto!important;background:none!important}'
 +'.mh-pop{animation:mhPop .35s cubic-bezier(.3,1.4,.5,1)}'
 /* tiles: a tint of their colour, a tilted sticker icon, a bounce when pressed */
 +'.mh-q{background:var(--card,#fff);background:linear-gradient(180deg,color-mix(in srgb,var(--qc) 13%,var(--card,#fff)),var(--card,#fff))}'
 +'.mh-q span{transition:transform .25s cubic-bezier(.3,1.4,.5,1)}.mh-q:nth-child(odd) span{transform:rotate(-7deg)}.mh-q:nth-child(even) span{transform:rotate(7deg)}'
 +'.mh-q:hover span,.mh-q:focus-visible span{transform:rotate(0) scale(1.08)}.mh-q:active{transform:scale(.94)}'
 +'.mh-q small{display:block;font-size:.68rem;font-weight:700;color:var(--muted,#7d7a75);line-height:1.1}'
 /* Featured chips and the links: matix colours */
 +'.mh-fchip{border:0!important;box-shadow:inset 0 0 0 2px var(--fc)}.mh-fchip:nth-child(4n+1){--fc:#ec4899}.mh-fchip:nth-child(4n+2){--fc:#6366f1}.mh-fchip:nth-child(4n+3){--fc:#22c55e}.mh-fchip:nth-child(4n+4){--fc:#f59e0b}'
 +'.mh-fchip span{display:grid;place-items:center;min-width:36px;height:36px;border-radius:12px;background:var(--fc);font-size:1.2rem!important;transform:rotate(-6deg)}'
 +'.mh-easy .mh-link{font-weight:800;box-shadow:inset 0 0 0 2px var(--lc,rgba(0,0,0,.12))}#mhMore{--lc:#8b5cf6}#mhAd{--lc:#ec4899}#lbFeatAdd{--lc:#f59e0b}'
 +'.mh-easy .mh-h{font-weight:900}'
 /* the other main screens: their banners get the same floating math */
 +'.lb-ph,.mlv-hero,.mh-avcard{position:relative;overflow:hidden}'
 +'.lb-ph::after,.mlv-hero::after,.mh-avcard::after{content:"+ × ÷ = π √";position:absolute;right:-4px;bottom:-12px;font-size:2.4rem;font-weight:900;letter-spacing:6px;white-space:nowrap;opacity:.13;pointer-events:none;transform:rotate(-8deg)}'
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
 +'#content .page-title{display:flex!important;align-items:center;gap:10px;position:relative;overflow:hidden;padding:14px 16px;border-radius:22px;color:#fff!important;'
   +'background:linear-gradient(135deg,#0ea5e9,#6366f1 60%,#8b5cf6);box-shadow:0 12px 26px -16px rgba(99,102,241,.75);font-weight:900}'
 +'#content .page-title,#content .page-title :not(.emoji){color:#fff!important;-webkit-text-fill-color:#fff!important;-webkit-background-clip:border-box!important;background-clip:border-box!important}#content .page-title :not(.emoji){background:none!important}'
 +'#content .page-title::after{content:"+ × ÷ = π √";position:absolute;right:-4px;bottom:-12px;font-size:2.2rem;font-weight:900;letter-spacing:6px;opacity:.14;transform:rotate(-8deg);pointer-events:none}'
 +'#content .page-title .emoji{display:grid;place-items:center;min-width:42px;height:42px;border-radius:14px;background:rgba(255,255,255,.22);transform:rotate(-6deg)}'
 +'#content .page-sub{font-weight:600}'
 /* the Math Chat list heading: a small banner too */
 +'.mc-shead>b{display:block;padding:12px 14px;margin-bottom:8px;border-radius:18px;color:#fff;font-weight:900;background:linear-gradient(135deg,#0ea5e9,#6366f1 60%,#8b5cf6);box-shadow:0 10px 22px -16px rgba(99,102,241,.75)}'
 /* banners: rounder, the icon as a tilted sticker */
 +'#content .lb-ph{border-radius:24px!important}#content .lb-ph .ic{border-radius:14px;transform:rotate(-6deg)}'
 /* quick buttons under a banner, tabs and filters: colourful pills */
 +'.lb-qbtn{border-radius:99px!important;font-weight:800!important;box-shadow:inset 0 0 0 2px var(--pc,#f59e0b)!important;border:0!important}'
 +'.lb-qbtn:nth-child(3n+1){--pc:#f97316}.lb-qbtn:nth-child(3n+2){--pc:#8b5cf6}.lb-qbtn:nth-child(3n+3){--pc:#0ea5e9}'
 +'.lb-qbtn:active,.pt-seg:active{transform:scale(.94)}'
 +'.pt-seg{border-radius:99px!important;font-weight:800!important}.pt-seg.on{background:linear-gradient(135deg,#f97316,#ec4899)!important;color:#fff!important;border-color:transparent!important}'
 /* cards: rounder, with a coloured top edge */
 +'#content .card,#content .mxa-sec{border-radius:22px!important;box-shadow:inset 0 4px 0 var(--cc,#f97316),0 6px 18px -10px rgba(15,23,42,.18)!important}'
 +'#content .card:nth-of-type(5n+2),#content .mxa-sec:nth-of-type(5n+2){--cc:#0ea5e9}#content .card:nth-of-type(5n+3),#content .mxa-sec:nth-of-type(5n+3){--cc:#22c55e}'
 +'#content .card:nth-of-type(5n+4),#content .mxa-sec:nth-of-type(5n+4){--cc:#8b5cf6}#content .card:nth-of-type(5n+5),#content .mxa-sec:nth-of-type(5n+5){--cc:#ec4899}'
 +'#content .mxa-h,#content h2,#content h3{font-weight:900}'
 /* buttons: bouncy pills */
 +'#content .btn{border-radius:99px!important;font-weight:800;transition:transform .18s cubic-bezier(.3,1.4,.5,1)}#content .btn:active{transform:scale(.94)}'
 /* fields: rounder, an orange ring when typing */
 +'#content input[type=text],#content input[type=search],#content input[type=email],#content input[type=password],#content input:not([type]),#content textarea,#content select,#content .mc-search{border-radius:14px!important}'
 +'#content input:focus,#content textarea:focus,#content select:focus{outline:none!important;box-shadow:0 0 0 3px rgba(249,115,22,.35)!important;border-color:#f97316!important}'
 /* list rows: rounded, with a colour edge */
 +'.mc-row,.mxs-row,.idea-item,.pt-row,.u-card{border-radius:18px!important}'
 +'.mc-row{box-shadow:inset 4px 0 0 var(--rc,#0ea5e9)}.mxs-row{box-shadow:inset 4px 0 0 var(--rc,#22c55e)}.idea-item{box-shadow:inset 4px 0 0 #f59e0b}'
 +'.mc-row:nth-child(3n+2){--rc:#8b5cf6}.mc-row:nth-child(3n+3){--rc:#ec4899}.mxs-row:nth-child(3n+2){--rc:#f97316}.mxs-row:nth-child(3n+3){--rc:#0ea5e9}'
 +'.u-card{box-shadow:inset 0 4px 0 var(--rc,#8b5cf6),0 4px 14px -8px rgba(15,23,42,.2)!important}.u-card:nth-child(3n+2){--rc:#f97316}.u-card:nth-child(3n+3){--rc:#22c55e}'
 /* empty screens: the owl */
 +'#content .empty,#content .mxs-empty{text-align:center;font-weight:700;color:var(--muted,#7d7a75)}'
 +'#content .empty:not(:has(.big))::before,#content .mxs-empty::before{content:"🦉";display:block;font-size:2.4rem;margin-bottom:4px;animation:mhBob 3.2s ease-in-out infinite}'
 +'body.no-motion #content .empty::before,body.no-motion #content .mxs-empty::before{animation:none}'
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
