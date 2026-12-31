/* =====================================================================
   Matix SVG layer
   1) Every icon/logo that used to be an inline SVG string now lives in its
      own file under assets/svg/. mxSvgTag(path, cls) returns the cached
      markup, or a same-size placeholder that is swapped for the real <svg>
      as soon as the file has loaded (CSS that targets "svg" keeps working).
   Only Matix's own artwork is bundled - no third-party image packs.
   ===================================================================== */
(function(){
  'use strict';
  var CACHE = Object.create(null), PENDING = Object.create(null);
  var PRELOAD = ["svg/brand/matix-tile.svg", "svg/brand/profile-badge.svg", "svg/social/discord.svg", "svg/social/github.svg", "svg/social/globe.svg", "svg/social/instagram.svg", "svg/social/link.svg", "svg/social/mail.svg", "svg/social/reddit.svg", "svg/social/user.svg", "svg/social/x.svg", "svg/social/youtube.svg", "svg/learn/abacus.svg", "svg/learn/arrowL.svg", "svg/learn/bolt.svg", "svg/learn/book.svg", "svg/learn/book2.svg", "svg/learn/books.svg", "svg/learn/box.svg", "svg/learn/brain.svg", "svg/learn/bulb.svg", "svg/learn/calendar.svg", "svg/learn/cart.svg", "svg/learn/chart.svg", "svg/learn/check.svg", "svg/learn/compass.svg", "svg/learn/cross.svg", "svg/learn/crown.svg", "svg/learn/divide.svg", "svg/learn/drop.svg", "svg/learn/equals.svg", "svg/learn/flame.svg", "svg/learn/fraction.svg", "svg/learn/gem.svg", "svg/learn/gift.svg", "svg/learn/graph.svg", "svg/learn/heart.svg", "svg/learn/heartOff.svg", "svg/learn/key.svg", "svg/learn/lock.svg", "svg/learn/map.svg", "svg/learn/medal.svg", "svg/learn/minus.svg", "svg/learn/num123.svg", "svg/learn/owl.svg", "svg/learn/page.svg", "svg/learn/pencil.svg", "svg/learn/people.svg", "svg/learn/pizza.svg", "svg/learn/plus.svg", "svg/learn/plusUser.svg", "svg/learn/protractor.svg", "svg/learn/puzzle.svg", "svg/learn/ruler.svg", "svg/learn/scales.svg", "svg/learn/seed.svg", "svg/learn/snow.svg", "svg/learn/sparkle.svg", "svg/learn/star.svg", "svg/learn/target.svg", "svg/learn/times.svg", "svg/learn/trash.svg", "svg/learn/trophy.svg"];
  function esc(v){ return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
  function clean(txt){
    var i = txt.indexOf('<svg'); if(i > 0) txt = txt.slice(i);
    return txt.replace(/<!--[\s\S]*?-->/g,'').trim();
  }
  function withClass(markup, cls){
    if(!cls) return markup;
    if(/^<svg[^>]*\sclass="/.test(markup)) return markup.replace(/^(<svg[^>]*\sclass=")/, '$1'+esc(cls)+' ');
    return markup.replace(/^<svg/, '<svg class="'+esc(cls)+'"');
  }
  function hydrateAll(root){
    var list = (root || document).querySelectorAll ? (root || document).querySelectorAll('.mx-svgf[data-svg]') : [];
    for(var i=0;i<list.length;i++) hydrate(list[i]);
  }
  function hydrate(ph){
    var src = ph.getAttribute('data-svg'), markup = CACHE[src];
    if(!markup){ load(src); return; }
    if(!ph.parentNode) return;
    var t = document.createElement('template');
    t.innerHTML = withClass(markup, ph.getAttribute('data-cls') || '');
    var svg = t.content.firstElementChild;
    if(svg) ph.parentNode.replaceChild(svg, ph);
  }
  function load(src){
    if(CACHE[src] || PENDING[src]) return PENDING[src];
    PENDING[src] = fetch(src).then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); })
      .then(function(txt){ CACHE[src] = clean(txt); delete PENDING[src];
        var ph = document.querySelectorAll('.mx-svgf[data-svg="'+src+'"]');
        for(var i=0;i<ph.length;i++) hydrate(ph[i]);
      })['catch'](function(){ delete PENDING[src]; });
    return PENDING[src];
  }
  window.mxSvgTag = function(src, cls){
    if(CACHE[src]) return withClass(CACHE[src], cls);
    load(src);
    return '<span class="mx-svgf'+(cls?' '+esc(cls):'')+'" data-svg="'+esc(src)+'" data-cls="'+esc(cls||'')+'" aria-hidden="true"></span>';
  };
  window.mxSvgLoad = load;
  window.mxSvgReady = function(){ return Promise.all(PRELOAD.map(load)); };
  PRELOAD.forEach(load);

  /* hydrate SVG placeholders that are added later by the app */
  var mo = new MutationObserver(function(muts){
    for(var i=0;i<muts.length;i++){
      var add = muts[i].addedNodes;
      for(var j=0;j<add.length;j++){
        var a = add[j];
        if(a.nodeType !== 1) continue;
        if(a.classList && a.classList.contains('mx-svgf')) hydrate(a);
        else if(a.querySelector && a.querySelector('.mx-svgf')) hydrateAll(a);
      }
    }
  });
  mo.observe(document.documentElement, {childList:true, subtree:true});
  function first(){ hydrateAll(document); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', first); else first();
})();

/* MAT-97: one set of line icons for every menu, the same on every phone and computer */
(function(W){
var P={
home:'<path d="M3 11l9-7 9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
learn:'<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
games:'<path d="M7 8h10a4 4 0 0 1 4 4l.6 4.2a2.3 2.3 0 0 1-4 1.8L15.5 16h-7l-2.1 2a2.3 2.3 0 0 1-4-1.8L3 12a4 4 0 0 1 4-4z"/><path d="M8 10.5v3M6.5 12h3M15.5 11h.01M17.5 13h.01"/>',
chat:'<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M12 8v6M9 11h6"/>',
friends:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.8 3.2-6 6.5-6s5.9 2.2 6.5 6"/><path d="M19 8v6M16 11h6"/>',
messages:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
myuser:'<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4.2 3.7-6.5 7.5-6.5s6.7 2.3 7.5 6.5"/>',
points:'<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>',
ideas:'<path d="M9 18h6M10 21h4M8.5 15a6 6 0 1 1 7 0c-.6.5-.5 1.5-.5 3H9c0-1.5.1-2.5-.5-3z"/>',
discussions:'<path d="M3 4h12v9H8l-3 3v-3H3zM18 9h3v9h-2v3l-3-3H10v-2"/>',
users:'<circle cx="8.5" cy="8" r="3.5"/><path d="M2 20c.6-3.8 3.2-6 6.5-6s5.9 2.2 6.5 6"/><path d="M15.5 4.7a3.5 3.5 0 0 1 0 6.6M18 14.5c2.2.8 3.6 2.7 4 5.5"/>',
translate:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.8 6 3.8 9s-.8 6-3.8 9c-3-3-3.8-6-3.8-9S9 6 12 3z"/>',
theme:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><path d="M7.5 12h.01M9.5 8h.01M14.5 8h.01"/>',
bugs:'<path d="M8 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM12 11v8M8 11H4M8 15H4M16 11h4M16 15h4M9 5L7.5 3.5M15 5l1.5-1.5"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
more:'<path d="M4 6h16M4 12h16M4 18h16"/>',
teacher:'<path d="M3 4h18v11H3zM12 15v5M8 20h8M7 8h6M7 11h4"/>',
school:'<path d="M3 20h18M5 20V10l7-5 7 5v10M10 20v-5h4v5M12 10h.01"/>',
changelog:'<path d="M6 3h9l4 4v14H6zM9 9h6M9 13h7M9 17h5"/>',
text:'<path d="M3 19L8 6l5 13M4.8 15h6.4M15 19l3-8 3 8M16 16.5h4"/>',
contrast:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
big:'<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M12 10v4M10 12h4"/>',
moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
motion:'<path d="M9 5v14M15 5v14"/>',
pin:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 15h16"/>',
edit:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
play:'<path d="M7 4l13 8-13 8z"/>',
plus:'<path d="M12 5v14M5 12h14"/>'
};
W.mxNav=function(k,z,other){z=z||20;return P[k]?'<svg class="mx-nav" viewBox="0 0 24 24" width="'+z+'" height="'+z+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[k]+'</svg>':(other||'');};
var TA={fr:'Réessayer',ar:'حاول مجددًا',es:'Reintentar'};
W.mxRetry=function(){var t='Try again';try{Object.keys(TA).forEach(function(l){var d=W.I18N&&(W.I18N[l]||(W.I18N[l]={}));if(d&&d[t]===undefined)d[t]=TA[l];});t=W.tr(t);}catch(e){}return '<button type="button" class="btn ghost mx-retry" data-mxretry="1">'+t+'</button>';};
var NB={fr:'Pas de connexion. Certaines choses peuvent manquer.',ar:'لا يوجد اتصال. قد تنقص بعض الأشياء.',es:'Sin conexión. Puede que falten cosas.'};
/* called after every read: false = the internet is off, true = it is back */
W.mxNet=function(ok){try{var n=document.getElementById('mxNet');if(ok){if(n)n.remove();return;}if(n||!document.body)return;
  var t='No connection. Some things may be missing.',l='en';try{l=W.getLang();}catch(e){}
  n=document.createElement('div');n.id='mxNet';n.setAttribute('role','status');n.innerHTML='<span>'+(NB[l]||t)+'</span>'+W.mxRetry();document.body.appendChild(n);}catch(e){}};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-mxretry]');if(b)try{W.renderContent();}catch(x){}});
})(window);
