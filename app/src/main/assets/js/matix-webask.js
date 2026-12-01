(function(){
        'use strict';
        var W=window, D=document;
        var realFetch = W.fetch;
        
        var OURS = ['appassets.androidplatform.net','firebaseio.com','matixthemathclub.com','api.emailjs.com'];
        
        function isWeb(url){
            var host;
            try { host = new URL(String(url.url || url), location.href).hostname; }
            catch(e){ return false; }
            if (host === location.hostname) return false;
            var ours = OURS.some(function(h){ return host === h || host.endsWith('.' + h); });
            return !ours;
        }
        
        function ask(){
            return new Promise(function(done){
                var box = D.createElement('div');
                box.className = 'mxw-ask';
                box.innerHTML = '<div class="mxw-card"><div class="mxw-ic">🌐</div>'
                    + '<b>Matix AI wants to use the internet</b>'
                    + '<p>To answer you, Matix AI can look things up on websites like Wikipedia and Google. Allow it?</p>'
                    + '<div class="mxw-bt"><button class="mxm-btn pri" id="mxwYes">Allow</button>'
                    + '<button class="mxm-btn sec" id="mxwNo">Not now</button></div></div>';
                D.body.appendChild(box);
                D.getElementById('mxwYes').onclick = function(){ localStorage.setItem('mx_web_access','yes'); box.remove(); done(true); };
                D.getElementById('mxwNo').onclick  = function(){ localStorage.setItem('mx_web_access','no');  box.remove(); done(false); };
            });
        }
        
        var waiting = null;
        function allowed(){
            var v = localStorage.getItem('mx_web_access');
            if (v === 'yes') return Promise.resolve(true);
            if (v === 'no')  return Promise.resolve(false);
            if (!waiting) waiting = ask().then(function(ok){ waiting = null; return ok; });
            return waiting;
        }
        
        W.fetch = function(url, opts){
            if (!isWeb(url)) return realFetch.apply(this, arguments);
            var args = arguments, self = this;
            return allowed().then(function(ok){
                if (!ok) throw new Error('Web access is off');
                return realFetch.apply(self, args);
            });
        };
        
        var css = D.createElement('style');
css.textContent = '.mxw-ask{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,6,20,.6)}'
    + '.mxw-card{width:min(420px,100%);padding:22px;border-radius:22px;text-align:center;background:var(--card,#17182f);color:var(--text,var(--ink,#f5f6ff));border:1px solid rgba(139,92,246,.45)}'
    + '.mxw-ic{font-size:2.6rem}.mxw-card p{opacity:.85;line-height:1.5}.mxw-bt{display:flex;gap:10px;justify-content:center;margin-top:12px}';
css.textContent+='.mxw-card .mxm-btn{min-height:44px;padding:0 20px;border-radius:999px;font:inherit;font-weight:800;cursor:pointer}.mxw-card .mxm-btn.pri{background:var(--brand,#8b5cf6);color:#fff;border:0}';
    css.textContent+='.mxw-card .mxm-btn.sec{color:inherit;background:transparent;border:1px solid var(--border,rgba(128,128,160,.45))}';
    D.head.appendChild(css);

W.mxWebAccess = {
    get: function(){ return localStorage.getItem('mx_web_access'); },
    set: function(on){ localStorage.setItem('mx_web_access', on ? 'yes' : 'no'); }
};

        })();    
