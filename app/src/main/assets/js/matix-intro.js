/* First-time intro and tour.
   - Intro: the first time Matix is opened on a device, a few slides say what Matix is.
   - Tour: the first time someone signs in, a short walk through the main pages. It waits until nothing else is
     open (email check, a window, a game, the notification question), and hides while something opens on top.
   Both can be replayed: window.mxIntro() and window.mxTour(). */
(function(){
    'use strict';
    var W=window, D=document;
    function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
    function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
    function el(tag,cls,html){var e=D.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}

    var css=''
    +'.mxi{position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;align-items:center;justify-content:center;'
    +'background:radial-gradient(120% 90% at 50% 0%,#fb923c 0%,#f97316 38%,#c2410c 100%);color:#fff;padding:24px;'
    +'font-family:inherit;opacity:0;transition:opacity .35s}'
    +'.mxi.on{opacity:1}'
    +'.mxi-skip{position:absolute;top:max(16px,env(safe-area-inset-top));right:18px;background:rgba(255,255,255,.18);color:#fff;border:0;'
    +'border-radius:999px;padding:9px 16px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}'
    +'.mxi-card{width:100%;max-width:440px;text-align:center}'
    +'.mxi-emo{font-size:92px;line-height:1;margin-bottom:22px;display:inline-block;animation:mxiPop .5s cubic-bezier(.2,1.4,.4,1)}'
    +'.mxi-logo{font-size:44px;font-weight:900;letter-spacing:6px;margin-bottom:18px}'
    +'.mxi-h{font-size:30px;font-weight:800;line-height:1.15;margin:0 0 12px}'
    +'.mxi-p{font-size:17px;line-height:1.5;margin:0;opacity:.95}'
    +'.mxi-dots{display:flex;gap:8px;justify-content:center;margin:30px 0 22px}'
    +'.mxi-dots i{width:8px;height:8px;border-radius:99px;background:rgba(255,255,255,.4);transition:all .25s}'
    +'.mxi-dots i.on{width:26px;background:#fff}'
    +'.mxi-go{width:100%;max-width:440px;background:#fff;color:#c2410c;border:0;border-radius:18px;padding:17px;font:inherit;'
    +'font-size:18px;font-weight:800;cursor:pointer;box-shadow:0 10px 30px rgba(124,45,18,.35);transition:transform .12s}'
    +'.mxi-go:active{transform:scale(.97)}'
    +'@keyframes mxiPop{from{transform:scale(.4) rotate(-12deg);opacity:0}to{transform:none;opacity:1}}'
    /* tour */
    +'.mxt{position:fixed;left:12px;right:12px;bottom:calc(104px + env(safe-area-inset-bottom));z-index:99980;margin:0 auto;max-width:460px;'
    +'background:#18181b;color:#fff;border-radius:22px;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.45);'
    +'border:2px solid #f97316;transform:translateY(24px);opacity:0;transition:transform .3s,opacity .3s}'
    +'.mxt.on{transform:none;opacity:1}'
    +'.mxt-top{display:flex;align-items:center;gap:10px;margin-bottom:6px}'
    +'.mxt-emo{font-size:30px;line-height:1}'
    +'.mxt-h{font-size:18px;font-weight:800;flex:1}'
    +'.mxt-n{font-size:12px;font-weight:700;color:#fdba74}'
    +'.mxt-p{font-size:15px;line-height:1.45;margin:0 0 14px;color:#e4e4e7}'
    +'.mxt-row{display:flex;gap:8px}'
    +'.mxt-row button{flex:1;border:0;border-radius:14px;padding:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer}'
    +'.mxt-skip{background:#27272a;color:#d4d4d8}.mxt-next{background:#f97316;color:#fff}'
    +'@media(min-width:900px){.mxt{bottom:28px}}';
    var st=el('style');st.textContent=css;D.head.appendChild(st);

    /* ---------- Intro ---------- */
    var SLIDES=[
        {logo:1,h:'Welcome to Matix',p:'Sign in and math! A free math club where you learn, play and chat about math, from Grade 1 to college.'},
        {e:'🦉',h:'Math Learn',p:'Find your level, then follow your own course: a short video, exercises, and a game in every chapter.'},
        {e:'🎮',h:'Math games',p:'Jump over lava, fly rockets and race the clock. Every game is powered by math answers.'},
        {e:'💬',h:'Chat and friends',p:'Add friends and talk math in Math Chat. When you and your friend both have the latest Matix app, messages are end-to-end encrypted, so only the two of you can read them.'},
        {e:'🆘',h:'Need help?',p:'Stuck in a lesson? A help button gives you the steps in words.'},
        {e:'🧑‍🎨',h:'Your 3D avatar',p:'Build your own avatar, and win new hair, hats and outfits from chests as you learn.'}
    ];
    function intro(done){
        if(D.querySelector('.mxi'))return;
        var i=0, box=el('div','mxi');
        box.innerHTML='<button type="button" class="mxi-skip">'+T('Skip')+'</button><div class="mxi-card"></div>'
            +'<div class="mxi-dots">'+SLIDES.map(function(){return '<i></i>';}).join('')+'</div>'
            +'<button type="button" class="mxi-go"></button>';
        var card=box.querySelector('.mxi-card'), go=box.querySelector('.mxi-go'), dots=box.querySelectorAll('.mxi-dots i');
        function close(){
            ls('mx_intro_v1','1');box.classList.remove('on');
            setTimeout(function(){box.remove();if(typeof done==='function')done();},350);
        }
        function draw(){
            var s=SLIDES[i];
            card.innerHTML=(s.logo?'<div class="mxi-logo">MATIX</div>':'<div class="mxi-emo">'+s.e+'</div>')
                +'<h2 class="mxi-h">'+T(s.h)+'</h2><p class="mxi-p">'+T(s.p)+'</p>';
            for(var k=0;k<dots.length;k++)dots[k].className=k===i?'on':'';
            go.textContent=i===SLIDES.length-1?T("Let's go!"):T('Next');
        }
        go.onclick=function(){if(i<SLIDES.length-1){i++;draw();}else close();};
        box.querySelector('.mxi-skip').onclick=close;
        draw();D.body.appendChild(box);
        requestAnimationFrame(function(){box.classList.add('on');});
    }

    /* ---------- Tour ---------- */
    var STEPS=[
        {kind:'home',e:'🏠',h:'Home',p:'Your starting point: continue your course, jump into games and videos, and see the tip of the day.'},
        {kind:'learn',e:'🦉',h:'Math Learn',p:'Your course lives here. Start with "Find your level", then go unit by unit. Chapter tests open chests.'},
        {kind:'chat',e:'🧮',h:'Math Chat',p:'Private chats with your friends.'},
        {kind:'messages',e:'🔔',h:'Inbox',p:'Friend requests, club news and messages show up here.'},
        {kind:'myuser',e:'👤',h:'My User',p:'Your profile and your 3D avatar. Tap Customize to change your look.'}
    ];
    function tourKey(){return 'mx_tour_v1_'+(W.ME||'');}
    /* is another window on screen? */
    function busyScreen(){
        var l=D.querySelectorAll('.modal.open,.cc-modal.open,[role="dialog"],[aria-modal="true"],.mxi');
        for(var k=0;k<l.length;k++){
            var r=l[k].getBoundingClientRect(),c=getComputedStyle(l[k]);
            if(r.width>0&&r.height>0&&r.bottom>0&&r.top<W.innerHeight&&r.right>0&&r.left<W.innerWidth&&c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>0)return true;
        }
        return false;
    }
    function tour(){
        if(D.querySelector('.mxt')||D.querySelector('.mxi'))return;
        var i=0, card=el('div','mxt');
        var watch=setInterval(function(){if(!card.isConnected){clearInterval(watch);return;}card.style.display=busyScreen()?'none':'';},300);
        function close(){
            clearInterval(watch);
            ls(tourKey(),'1');card.classList.remove('on');
            setTimeout(function(){card.remove();},300);
            try{W.openTab({kind:'home'});}catch(e){}
        }
        function draw(){
            var s=STEPS[i];
            try{W.openTab({kind:s.kind});}catch(e){}
            card.innerHTML='<div class="mxt-top"><span class="mxt-emo">'+s.e+'</span><span class="mxt-h">'+T(s.h)+'</span>'
                +'<span class="mxt-n">'+(i+1)+' / '+STEPS.length+'</span></div><p class="mxt-p">'+T(s.p)+'</p>'
                +'<div class="mxt-row"><button type="button" class="mxt-skip">'+T(i?'Back':'Skip tour')+'</button>'
                +'<button type="button" class="mxt-next">'+T(i===STEPS.length-1?'Done':'Next')+'</button></div>';
            card.querySelector('.mxt-skip').onclick=function(){if(i){i--;draw();}else close();};
            card.querySelector('.mxt-next').onclick=function(){if(i<STEPS.length-1){i++;draw();}else close();};
        }
        draw();D.body.appendChild(card);
        requestAnimationFrame(function(){card.classList.add('on');});
    }
    function signedIn(){var a=D.getElementById('app');return !!(W.ME&&a&&a.style.display!=='none');}
    function maybeTour(){
        if(!signedIn()||ls(tourKey()))return;
        /* only from Home, and only when nothing else is open: ask again a little later */
        var t=null;try{t=W.activeTab&&W.activeTab();}catch(e){}
        if(busyScreen()||(t&&t.kind!=='home')){clearTimeout(maybeTour.t);maybeTour.t=setTimeout(maybeTour,1500);return;}
        tour();
    }

    W.mxIntro=intro;
    W.mxTour=tour;

    /* Start the tour the first time someone lands in the app after signing in. */
    var enter=W.enterApp;
    if(typeof enter==='function'&&!enter.__mxintro){
        W.enterApp=function(){var r=enter.apply(this,arguments);setTimeout(maybeTour,1200);return r;};
        W.enterApp.__mxintro=1;
    }
    function start(){
        if(!ls('mx_intro_v1'))intro(function(){setTimeout(maybeTour,600);});
        else setTimeout(maybeTour,1500);
    }
    if(D.readyState==='complete')setTimeout(start,300);else W.addEventListener('load',function(){setTimeout(start,300);});
})();
