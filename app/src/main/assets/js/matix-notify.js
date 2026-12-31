(function(){
    'use strict';
    var W=window, D=document;
    var A=W.MatixAndroid||null;
    var allowed=false, lastUser=null;

    function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
    function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
    function send(o){if(A){try{A.postMessage(JSON.stringify(o));}catch(e){}}}

    function seenKey(){return 'mx_ping_seen_'+W.ME;}
    function seen(){return +(ls(seenKey())||0);}
    function setSeen(at){
        if(at>seen()){ls(seenKey(),String(at));send({t:'seen',at:at});}
    }

    function inChatWith(from){
        try{var t=W.activeTab();return !D.hidden&&t&&t.kind==='chat'&&W.MC&&W.MC.who===from;}catch(e){return false;}
    }

    function openChat(from){
        if(from==='matix-event'){setTimeout(function(){try{if(W.mxNyOpen)W.mxNyOpen();}catch(e){}},600);return;}   /* MAT-70: "The owner is on" */
        try{W.openTab({kind:'chat'});}catch(e){return;}
        setTimeout(function(){try{if(typeof W.mcOpen==='function')W.mcOpen(from);}catch(e){}},900);
    }

    function show(from,name){
        if(inChatWith(from))return;
        if(A){if(allowed)send({t:'notify',from:from,name:name});return;}
        if('Notification' in W&&Notification.permission==='granted'){
            var n=new Notification('🧮 '+name,{body:T('sent you a message in Math Chat'),tag:'chat:'+from});
            n.onclick=function(){W.focus();openChat(from);n.close();};
        }
    }

    function check(){
        if(!W.ME||typeof W.fbGet!=='function')return;
        if(!ls(seenKey())){setSeen(Date.now());return;}
        W.fbGet('/chatPing/'+W.ME).then(function(pings){
            if(!pings)return;
            var last=seen(),newest=last;
            Object.keys(pings).forEach(function(from){
                var p=pings[from]||{};
                if((p.at||0)>last){
                    if(W.mxSafety&&W.mxSafety.blocked(from))return;
                    show(from,p.name||from);
                    if(p.at>newest)newest=p.at;
                }
            });
            setSeen(newest);
        });
    }

    function webAllowed(){return 'Notification' in W&&Notification.permission==='granted';}
    function isAllowed(){return A?allowed:webAllowed();}

    function ask(){
        if(A){send({t:'ask'});return;}
        if('Notification' in W&&Notification.permission!=='denied'){
            Notification.requestPermission().then(function(){closePrompt();});
        }
    }

    function closePrompt(){var b=D.getElementById('mxNotifyAsk');if(b)b.remove();}

    function prompt(){
        if(!W.ME||(W.mxGuest&&W.mxGuest.on)||isAllowed()||D.getElementById('mxNotifyAsk'))return;
        /* one thing at a time: wait while another dialog, the intro or the tour is on screen */
        if(D.querySelector('.cc-modal.open,.mxt,.mxi,#mxUpdate,#mxUpdCard')){setTimeout(prompt,3000);return;}
        if(!A&&!('Notification' in W))return;
        if(!A&&Notification.permission==='denied')return;
        var later=+(ls('mx_notify_later')||0);
        if(Date.now()-later<7*24*3600*1000)return;
        var box=D.createElement('div');
        box.id='mxNotifyAsk';box.className='mxn-ask';box.setAttribute('role','dialog');box.setAttribute('aria-label',T('Notifications'));
        box.innerHTML='<div class="mxn-ic">🔔</div><div class="mxn-tx"><b>'+T('Get Math Chat notifications?')+'</b>'
            +'<span>'+T('Know when a friend sends you a message. We only show who wrote, never the message.')+'</span></div>'
            +'<div class="mxn-bt"><button type="button" class="mxm-btn pri" id="mxnYes">'+T('Allow')+'</button>'
            +'<button type="button" class="mxm-btn sec" id="mxnNo">'+T('Not now')+'</button></div>';
        D.body.appendChild(box);
        D.getElementById('mxnYes').onclick=ask;
        D.getElementById('mxnNo').onclick=function(){ls('mx_notify_later',String(Date.now()));closePrompt();};
    }

    if(A){
        A.onmessage=function(e){
            var m;try{m=JSON.parse(e.data);}catch(x){return;}
            if(m.t==='notify-state'){
                allowed=!!m.allowed;
                if(allowed)closePrompt();
            }
            if(m.t==='open-chat'&&m.from)openChat(m.from);
        };
        send({t:'hello'});
    }

    /* MAT-44: the question waits until Math Chat is opened (once per app session), instead of popping up after sign-in */
    var askedHere=false;
    setInterval(function(){try{var t=W.activeTab&&W.activeTab();if(W.ME&&!askedHere&&t&&t.kind==='chat'){askedHere=true;setTimeout(prompt,1500);}}catch(e){}},1500);
    function watchUser(){
        if(W.ME===lastUser)return;
        lastUser=W.ME||null;
        send({t:'user',u:lastUser||''});
        if(lastUser){check();askedHere=false;}
        else closePrompt();
    }

    var css=D.createElement('style');
    css.textContent='.mxn-ask{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9000;'
        +'width:min(460px,calc(100vw - 32px));display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:16px;border-radius:20px;'
        +'background:var(--card,#17182f);color:var(--text,var(--ink,#f5f6ff));border:1px solid rgba(139,92,246,.45);box-shadow:0 18px 50px -12px rgba(0,0,0,.5)}'
        +'.mxn-ic{font-size:2rem}.mxn-tx{flex:1;min-width:200px;display:flex;flex-direction:column;gap:4px}.mxn-tx span{opacity:.8;font-size:.92rem}'
        +'.mxn-bt{display:flex;gap:8px;width:100%;justify-content:flex-end}';
    css.textContent+='.mxn-ask .mxm-btn{min-height:44px;padding:0 20px;border-radius:999px;font:inherit;font-weight:800;cursor:pointer}.mxn-ask .mxm-btn.pri{background:var(--mxa-btn,#7c3aed);color:var(--mxa-btn-ink,#fff);border:0}';
    css.textContent+='.mxn-ask .mxm-btn.sec{color:inherit;background:transparent;border:1px solid var(--border,rgba(128,128,160,.45))}';
    D.head.appendChild(css);

    if(W.trAdd)W.trAdd({'Notifications':'Notifications','Get Math Chat notifications?':'Recevoir les notifications de Math Chat ?',
        'Know when a friend sends you a message. We only show who wrote, never the message.':'Sache quand un ami t’envoie un message. On montre seulement qui a écrit, jamais le message.',
        'Allow':'Autoriser','Not now':'Pas maintenant','sent you a message in Math Chat':'t’a envoyé un message dans Math Chat'});

    W.mxNotify={ask:ask,allowed:isAllowed,check:check};
    setInterval(watchUser,2000);
    setInterval(check,20000);
    D.addEventListener('visibilitychange',function(){if(!D.hidden)check();});
    watchUser();
})();
