/* =====================================================================
   Matix safety (1.3.0): report, block and delete your own account.
   - ⋯ on every post, comment and chat message from someone else, and Report / Block on their profile and in the chat bar.
   - Reports go to the website's server (api/safety): only the club owners can read them (👑 Owner → Reports).
   - Blocks are private: /site_prefs/<me>/blocked/<them> = {at}. You stop seeing each other's requests, chats and calls here,
     and their posts are hidden from you. They are not told.
   - My User → "Delete my account" deletes everything at once, after you type your password.
   - Rude words in public posts and profiles are turned into stars.
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
function $(id){return D.getElementById(id);}
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function me(){return W.ME||null;}
function toast(m,k){try{W.toast(m,k);}catch(e){}}
function owner(){try{return W.isOwner();}catch(e){return false;}}
var enc=encodeURIComponent;

/* ---------- the server ---------- */
var API='https://api.matixthemathclub.com/api/safety/';
function call(ep,body){
  return W.mxAuth.token().then(function(t){
    if(!t)return {err:'auth'};
    return fetch((W.MX_SAFETY_API||API)+ep,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)})
      .then(function(r){return r.json().then(null,function(){return null;}).then(function(j){return r.status===429?{err:'busy'}:(!j||r.status>=500?{err:'off'}:j);});});
  })['catch'](function(){return {err:'off'};});
}
function why(r){return T(r.err==='busy'?'Too many tries. Wait a while and try again.':r.err==='auth'?'Please sign out, sign in again, and try once more.':'Could not reach Matix. Check your internet and try again.');}

/* ---------- blocked people ---------- */
var B={},BU=null;
function key(){return 'mx_blocked_'+me();}
function loadBlocks(){
  var u=me();if(!u){B={};BU=null;return Promise.resolve();}
  if(BU!==u){BU=u;try{B=JSON.parse(localStorage.getItem(key())||'{}')||{};}catch(e){B={};}}
  return W.fbGet('/site_prefs/'+enc(u)+'/blocked').then(function(o){
    /* offline and "nobody blocked" both read as null: only trust null when the rest of the account answers */
    if(o===null)return W.fbGet('/directory/'+enc(u)).then(function(d){if(d&&me()===u)setBlocks({});});
    if(me()===u&&typeof o==='object')setBlocks(o);
  })['catch'](function(){});
}
function setBlocks(o){B=o||{};try{localStorage.setItem(key(),JSON.stringify(B));}catch(e){}decorate();}
function blocked(u){return !!(u&&BU===me()&&Object.prototype.hasOwnProperty.call(B,u));}
function block(u){
  var m=me();if(!m||!u||u===m)return Promise.resolve(false);
  var v={at:Date.now()};
  return W.fbPut('/site_prefs/'+enc(m)+'/blocked/'+enc(u),v).then(function(r){
    if(r==null){toast(T('Could not save. Check your internet and try again.'),'err');return false;}
    var n=Object.assign({},B);n[u]=v;setBlocks(n);
    var P=function(p){return W.fbPut(p,null);};
    return Promise.all([W.MXFriends?W.MXFriends.remove(u):null,P('/friendReq/'+m+'/'+u),P('/friendSent/'+u+'/'+m),P('/friendReq/'+u+'/'+m),P('/friendSent/'+m+'/'+u),P('/chatPing/'+m+'/'+u)])
      ['catch'](function(){}).then(function(){
        if(W.MC){if(W.MC.friends)delete W.MC.friends[u];if(W.MC.who===u){W.MC.who=null;try{W.renderContent();}catch(e){}}}
        if(W.MXFriends)W.MXFriends.load(true);
        toast('🚫 '+T('You blocked')+' @'+u,'ok');decorate();drawBlockCard();return true;
      });
  });
}
function unblock(u){
  return W.fbDel('/site_prefs/'+enc(me())+'/blocked/'+enc(u)).then(function(r){
    if(!r||!r.ok){toast(T('Could not save. Check your internet and try again.'),'err');return;}
    var n=Object.assign({},B);delete n[u];setBlocks(n);
    toast(T('You unblocked')+' @'+u,'ok');drawBlockCard();
  });
}
function askBlock(u,after){
  W.customConfirm(T('Block')+' @'+u+'? '+T('You will not see them in the club, and they cannot chat with you or call you. They are not told. You can unblock them in My User.'),
    function(){block(u).then(function(ok){if(ok&&after)after();});},{icon:'🚫',okText:T('Block')});
}

/* ---------- small dialogs ---------- */
function dialog(html,label){
  var last=D.activeElement,w=D.createElement('div');w.className='mxsf-bg';
  w.innerHTML='<div class="mxsf-box" role="dialog" aria-modal="true" aria-label="'+esc(label)+'">'+html+'</div>';
  function close(){D.removeEventListener('keydown',k,true);w.remove();try{if(last&&last.isConnected)last.focus();}catch(e){}}
  function k(e){
    if(e.key==='Escape'&&!w.dataset.busy){e.stopPropagation();close();return;}
    if(e.key!=='Tab')return;
    var f=w.querySelectorAll('button:not([disabled]),input,textarea');if(!f.length)return;
    if(e.shiftKey&&D.activeElement===f[0]){e.preventDefault();f[f.length-1].focus();}
    else if(!e.shiftKey&&D.activeElement===f[f.length-1]){e.preventDefault();f[0].focus();}
  }
  w.addEventListener('click',function(e){if((e.target===w||e.target.closest('[data-x]'))&&!w.dataset.busy)close();});
  D.addEventListener('keydown',k,true);D.body.appendChild(w);
  var f=w.querySelector('input,textarea,button');if(f)f.focus();
  w.shut=close;return w;
}
/* it = {kind, user, ref, text} */
function menu(it){
  var w=dialog('<h3>@'+esc(it.user)+'</h3>'
    +'<button type="button" class="btn block" data-rep>🚩 '+esc(T('Report'))+'</button>'
    +'<button type="button" class="btn ghost block" data-blk>'+(blocked(it.user)?'✅ '+esc(T('Unblock')):'🚫 '+esc(T('Block')))+' @'+esc(it.user)+'</button>'
    +'<button type="button" class="btn ghost block" data-x>'+esc(T('Cancel'))+'</button>',T('Report or block')+' @'+it.user);
  w.querySelector('[data-rep]').onclick=function(){w.shut();report(it);};
  w.querySelector('[data-blk]').onclick=function(){w.shut();if(blocked(it.user))unblock(it.user);else askBlock(it.user);};
}
var WHY=[['rude','Rude or bad words'],['bully','Bullying or mean to someone'],['private','Asks for or shares private things'],['unsafe','Scary, unsafe or not for kids'],['spam','Spam or ads'],['other','Something else']];
function report(it){
  var w=dialog('<h3>🚩 '+esc(T('Report'))+' @'+esc(it.user)+'</h3>'
    +'<p>'+esc(T('What is wrong?'))+'</p><div role="radiogroup" aria-label="'+esc(T('What is wrong?'))+'">'
    +WHY.map(function(x,i){return '<label class="mxsf-r"><input type="radio" name="mxsfw" value="'+x[0]+'"'+(i?'':' checked')+'> '+esc(T(x[1]))+'</label>';}).join('')+'</div>'
    +'<textarea rows="2" maxlength="300" aria-label="'+esc(T('Want to tell us more? (optional)'))+'" placeholder="'+esc(T('Want to tell us more? (optional)'))+'"></textarea>'
    +(it.kind==='message'?'<p class="mxsf-n">🔒 '+esc(T('This one message is sent to the club owners so they can check it. The rest of your chat stays private.'))+'</p>':'')
    +(blocked(it.user)?'':'<label class="mxsf-r"><input type="checkbox" data-also> 🚫 '+esc(T('Block this person too'))+'</label>')
    +'<p class="mxsf-n">'+esc(T('They will not know who reported them. If you feel unsafe, tell a grown-up you trust.'))+'</p>'
    +'<div class="err" role="alert"></div><div class="mxsf-bt"><button type="button" class="btn ghost" data-x>'+esc(T('Cancel'))+'</button><button type="button" class="btn" data-go>'+esc(T('Send report'))+'</button></div>',T('Report')+' @'+it.user);
  var go=w.querySelector('[data-go]');
  go.onclick=function(){
    var also=w.querySelector('[data-also]');also=!!(also&&also.checked);
    go.disabled=true;w.querySelector('.err').textContent='';
    call('report',{kind:it.kind,user:it.user,ref:it.ref||'',text:String(it.text||'').slice(0,1000),why:w.querySelector('input[type=radio]:checked').value,note:w.querySelector('textarea').value.trim()}).then(function(r){
      if(!r.ok){go.disabled=false;w.querySelector('.err').textContent=why(r);return;}
      w.shut();toast('🚩 '+T('Thank you. The club owners will check it.'),'ok');
      if(also)block(it.user);
    });
  };
}

/* ---------- ⋯ buttons, and hiding blocked people ---------- */
function dots(it,cls){
  var b=D.createElement('button');b.type='button';b.className='mxsf-dots'+(cls?' '+cls:'');b.textContent='⋯';
  b.setAttribute('aria-label',T('Report or block')+' @'+it.user);b.title=T('Report or block');
  b.onclick=function(e){e.stopPropagation();e.preventDefault();menu(it);};
  return b;
}
function decorate(){
  if(!me())return;
  D.querySelectorAll('[data-sfby]').forEach(function(n){
    var u=n.dataset.sfby;if(!u||u===me())return;
    n.classList.toggle('mxsf-hide',blocked(u)&&n.dataset.sfk!=='message');
    if(n.querySelector(':scope > .mxsf-dots'))return;
    var it={kind:n.dataset.sfk,user:u,ref:n.dataset.sfref||''};
    if(it.kind==='message'){var m=((W.MC&&W.MC.msgs)||[]).filter(function(x){return x._k===n.dataset.sfm;})[0];it.text=m?m.text:'';}
    else{var t=n.querySelector('.txt,.bug-t,.tx');it.text=t?t.textContent:n.textContent;}
    n.appendChild(dots(it,it.kind==='message'?'in':''));
  });
  D.querySelectorAll('.u-card[data-u]').forEach(function(n){n.classList.toggle('mxsf-hide',blocked(n.dataset.u));});
  D.querySelectorAll('.mxs-fr .mxs-row').forEach(function(n){var b=n.querySelector('[data-u]');n.classList.toggle('mxsf-hide',!!b&&blocked(b.dataset.u));});
  var hero=D.querySelector('.u-hero');
  if(hero){
    var nm=hero.querySelector('.u-hero-name'),u=nm?((nm.textContent.match(/@([a-z0-9_]+)/)||[])[1]||''):'';
    var st=blocked(u)?'1':'0',old=hero.querySelector('.mxsf-hero');
    if(u&&u!==me()&&(!old||old.dataset.st!==st)){
      if(old)old.remove();
      var d=D.createElement('div');d.className='mxsf-hero';d.dataset.st=st;
      d.innerHTML='<button type="button" class="btn ghost sm" data-r>🚩 '+esc(T('Report'))+'</button><button type="button" class="btn ghost sm" data-b>'+(st==='1'?'✅ '+esc(T('Unblock')):'🚫 '+esc(T('Block')))+'</button>';
      d.querySelector('[data-r]').onclick=function(){report({kind:'member',user:u,text:''});};
      d.querySelector('[data-b]').onclick=function(){if(blocked(u))unblock(u);else askBlock(u);};
      hero.appendChild(d);
    }
  }
  var top=D.querySelector('#mcMain .mc-top');
  if(top&&W.MC&&W.MC.who&&!top.querySelector('.mxsf-dots'))top.appendChild(dots({kind:'member',user:W.MC.who,text:''},'bar'));
}

/* ---------- blocked people are out of chats, calls, requests and the inbox ---------- */
function hook(){
  function wrap(n,fn){var f=W[n];if(typeof f!=='function'||f.__sf)return;W[n]=function(){return fn.call(this,f,arguments);};W[n].__sf=1;}
  var not=function(u){return !blocked(u);};
  wrap('mcCanTalk',function(f,a){return not(a[0])&&f.apply(this,a);});
  wrap('mcPeople',function(f,a){return f.apply(this,a).filter(not);});
  wrap('dsPeople',function(f,a){return f.apply(this,a).filter(not);});
  wrap('msgVisible',function(f,a){return f.apply(this,a).filter(function(e){return not(e.user)&&not(e.from);});});
  wrap('mcOpen',function(f,a){if(blocked(a[0])){toast(T('You blocked this person. You can unblock them in My User.'),'err');return;}return f.apply(this,a);});
  /* rude words in tips and profiles (ideas and bugs are cleaned in box) */
  ['fbPost','fbPut','fbPatch'].forEach(function(n){wrap(n,function(f,a){a=Array.prototype.slice.call(a);if(/^\/(hints|profiles)(\/|$)/.test(a[0]))a[1]=clean(a[1],String(a[0]));return f.apply(this,a);});});
  if(W.OWNER_SECTIONS&&!W.findSection('reports'))W.OWNER_SECTIONS.push({kind:'reports',icon:'🚩',name:'Reports'});
  wrap('renderContent',function(f,a){
    var t=W.activeTab&&W.activeTab();
    if(t&&t.kind==='reports'){renderReports($('content'));try{W.lxDockSync();}catch(e){}return;}
    return f.apply(this,a);
  });
}

/* whole words only, so names of places and normal words stay as they are */
var BAD=new RegExp('(^|[^a-zà-ÿ])('+['fuck\\w*','motherfuck\\w*','shit\\w*','bullshit','bitch\\w*','asshole\\w*','bastards?','cunts?','dick(?:head)?s?','pussy','whores?','sluts?','fag(?:got)?s?','nigg(?:a|er)s?','retards?','retarded','porn\\w*','kys',
  'putain','merde','connards?','connasses?','salopes?','encul\\w*','nique\\w*','pute'].join('|')+')(?![a-zà-ÿ])','gi');
var FIELDS=['text','title','body','bio','about','displayName','comment','message'];
function stars(s){return s.replace(BAD,function(m,a,b){return a+b.charAt(0)+new Array(b.length).join('*');});}
function clean(d,path){
  if(typeof d==='string')return FIELDS.indexOf(path.split('/').pop())>=0?stars(d):d;
  if(!d||typeof d!=='object')return d;
  var o=null;FIELDS.forEach(function(k){if(typeof d[k]==='string'){var c=stars(d[k]);if(c!==d[k]){o=o||Object.assign({},d);o[k]=c;}}});
  return o||d;
}

/* ---------- 👑 Reports (owners) ---------- */
var KIND={idea:'Idea',bug:'Bug report',reply:'Reply to a bug',comment:'Profile comment',message:'Chat message',member:'Member'};
function renderReports(c){
  if(!owner()){c.innerHTML='<div class="empty">'+esc(T('Only the club owners can see this.'))+'</div>';return;}
  c.innerHTML='<div class="wrap"><div class="page-title"><span class="emoji">🚩</span>'+esc(T('Reports'))+'</div><div class="page-sub">'+esc(T('What members reported. Look at new ones within a day. Never tell anyone who sent a report.'))+'</div><div id="sfList"><div class="u-loading">'+esc(T('Loading…'))+'</div></div></div>';
  call('reports',{do:'list'}).then(function(r){
    var l=$('sfList');if(!l)return;
    if(!r.ok){l.innerHTML='<div class="empty">'+esc(why(r))+'</div>';return;}
    var a=r.reports.slice().sort(function(x,y){return (x.status==='open'?0:1)-(y.status==='open'?0:1)||y.at-x.at;});
    if(!a.length){l.innerHTML='<div class="empty"><div class="big">🎉</div>'+esc(T('No reports.'))+'</div>';return;}
    l.innerHTML=a.map(function(x){
      var y=WHY.filter(function(z){return z[0]===x.why;})[0],open=x.status==='open';
      return '<div class="card mxsf-rep'+(open?'':' done')+'" data-id="'+esc(x.id)+'"><b>'+esc(T(KIND[x.kind]||x.kind))+' · @'+esc(x.user)+'</b> <span class="mxsf-n">'+esc(T(y?y[1]:x.why))+' · '+esc(W.timeAgo(x.at))+(x.by?' · '+esc(T('from'))+' @'+esc(x.by):'')+'</span>'
        +(x.text?'<blockquote>'+esc(x.text)+'</blockquote>':'')+(x.note?'<p>📝 '+esc(x.note)+'</p>':'')
        +(open?'<div class="mxsf-bt">'+(x.ref?'<button type="button" class="btn sm danger" data-do="remove">🗑 '+esc(T('Delete the post'))+'</button>':'')
          +'<button type="button" class="btn ghost sm" data-ban="'+esc(x.user)+'">🚫 '+esc(T('Suspend'))+' / '+esc(T('Unban'))+'</button><button type="button" class="btn ghost sm" data-do="done">✅ '+esc(T('Done'))+'</button></div>'
          :'<p class="mxsf-n">'+(x.status==='removed'?'🗑 '+esc(T('Post deleted')):'✅ '+esc(T('Done')))+(x.doneBy?' · @'+esc(x.doneBy):'')+'</p>')+'</div>';
    }).join('');
    l.querySelectorAll('[data-ban]').forEach(function(b){b.onclick=function(){W.banToggle(b.dataset.ban);};});
    l.querySelectorAll('[data-do]').forEach(function(b){b.onclick=function(){
      var act=b.dataset.do,id=b.closest('[data-id]').dataset.id;
      function go(){b.disabled=true;call('reports',{do:act,id:id}).then(function(r2){if(!r2.ok){b.disabled=false;toast(why(r2),'err');return;}renderReports(c);});}
      if(act==='remove')W.customConfirm(T('Delete this post? This cannot be undone.'),go,{icon:'🗑️',okText:T('Delete')});else go();
    };});
  });
}

/* ---------- 💡 Ideas and 🐞 Bugs: private, only the club owners can read them (MAT-90) ---------- */
function box(c,kind){
  var bug=kind==='bug',own=owner(),seeds=W.IDEA_SEEDS||[];
  c.innerHTML='<div class="wrap"><div class="page-title"><span class="emoji">'+(bug?'🐞':'💡')+'</span>'+esc(T(bug?'Bugs':'Ideas'))+'</div>'
    +'<div class="page-sub">'+esc(T(bug?'Something broken or acting weird? Tell the club owners so they can fix it.':'What should Matix build next? Tell the club owners.'))+'</div>'
    +(bug||!seeds.length?'':'<div class="callout"><div class="ci">✨</div><div style="flex:1"><h3>'+esc(T('Need an idea?'))+'</h3><p id="ibSpark">'+esc(T('Press Spark for an idea to start with.'))+'</p></div><button type="button" class="btn ghost sm" id="ibSparkBtn">'+esc(T('Spark'))+'</button></div>')
    +'<div class="card"><label class="fl" for="'+(bug?'ibTitle':'ibText')+'">'+esc(T(bug?'Report a bug':'Share an idea'))+'</label>'
    +(bug?'<input id="ibTitle" maxlength="120" placeholder="'+esc(T('What is broken, in a few words'))+'">':'')
    +'<textarea id="ibText" rows="3" maxlength="1000"'+(bug?' style="margin-top:8px"':'')+' aria-label="'+esc(T(bug?'What happened just before it broke?':'Share an idea'))+'" placeholder="'+esc(T(bug?'What happened just before it broke?':'What should we build next?'))+'"></textarea>'
    +'<p class="mxsf-n" style="margin:8px 0 0">🔒 '+esc(T('Only the club owners can read this. Please do not write private things like your address or phone number.'))+'</p>'
    +'<div class="err" id="ibErr" role="alert"></div><button type="button" class="btn" id="ibSend" style="margin-top:10px;min-height:44px">'+esc(T('Send to the owners'))+'</button></div>'
    +(own?'<h2 style="font-size:1.15rem;font-weight:800;margin:22px 0 12px">👑 '+esc(T(bug?'Bug reports from members':'Ideas from members'))+'</h2><div id="ibList">'+esc(T('Loading…'))+'</div>':'')+'</div>';
  if($('ibSparkBtn'))$('ibSparkBtn').onclick=function(){var x=T(seeds[Math.floor(Math.random()*seeds.length)]);$('ibSpark').textContent='💡 '+x;$('ibText').value=x;};
  $('ibSend').onclick=function(){
    var b=this,er=$('ibErr'),tx=$('ibText'),ti=$('ibTitle'),main=bug?ti:tx;
    if(!main.value.trim()){er.textContent=T(bug?'Write what is broken first.':'Write an idea first.');main.focus();return;}
    er.textContent='';b.disabled=true;
    call('ideas',{do:'send',kind:kind,title:bug?stars(ti.value.trim()):'',text:stars(tx.value.trim())}).then(function(r){
      b.disabled=false;
      if(!r.ok){er.textContent=why(r);return;}
      tx.value='';if(ti)ti.value='';
      toast((bug?'🐞 ':'💡 ')+T('Sent to the club owners. Thank you!'),'ok');
      if($('ibList'))boxList(kind);
    });
  };
  if(own)boxList(kind);
}
function boxList(kind){
  var old=kind==='idea'&&W.IDEAS_FB?W.fbGet('/ideas',W.IDEAS_FB)['catch'](function(){return null;}):Promise.resolve(null);
  Promise.all([call('ideas',{do:'list',kind:kind}),old]).then(function(q){
    var l=$('ibList'),r=q[0],o=q[1]||{};if(!l)return;
    if(!r.ok){l.innerHTML='<div class="empty">'+esc(why(r))+'</div>';return;}
    var a=r.items,have={};a.forEach(function(x){if(x.old)have[x.id]=1;});
    /* ideas still only on the old ideas board (another database): they can be read and deleted, not marked */
    Object.keys(o).forEach(function(k){var v=o[k];if(v&&typeof v==='object'&&!have[k])a.push({id:k,board:true,by:v.by||v.author||'?',at:v.at||0,text:v.text||'',status:'open'});});
    if(!a.length){l.innerHTML='<div class="empty"><div class="big">🎉</div>'+esc(T('Nothing here yet.'))+'</div>';return;}
    l.innerHTML=a.map(function(x,i){
      var open=x.status==='open';
      return '<div class="card mxsf-rep'+(open?'':' done')+'" data-i="'+i+'"><b>@'+esc(x.by||'?')+'</b> <span class="mxsf-n">'+(x.at?esc(W.timeAgo(x.at)):'')+(open?'':' · ✅ '+esc(T('Done')))+'</span>'
        +'<blockquote>'+(x.title?'<b>'+esc(x.title)+'</b>'+(x.text?'\n':''):'')+esc(x.text||'')+'</blockquote><div class="mxsf-bt">'
        +'<button type="button" class="btn sm danger" data-a="remove">🗑 '+esc(T('Delete'))+'</button>'
        +(x.board?'':'<button type="button" class="btn ghost sm" data-a="'+(open?'done':'open')+'">'+(open?'✅ '+esc(T('Done')):'↩️ '+esc(T('Open again')))+'</button>')+'</div></div>';
    }).join('');
    l.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){
      var x=a[+b.closest('[data-i]').dataset.i],act=b.dataset.a;
      function go(){
        b.disabled=true;
        (x.board?W.fbDel('/ideas/'+x.id,W.IDEAS_FB).then(function(d){return d&&d.ok?{ok:true}:{err:'off'};}):call('ideas',{do:act,kind:kind,id:x.id,old:!!x.old})).then(function(r2){
          if(!r2.ok&&r2.err!=='none'){b.disabled=false;toast(why(r2),'err');return;}
          boxList(kind);
        });
      }
      if(act==='remove')W.customConfirm(T('Delete this? It cannot be undone.'),go,{icon:'🗑️',okText:T('Delete')});else go();
    };});
  });
}

/* ---------- My User: blocked people, delete my account ---------- */
function drawBlockCard(){
  var s=$('muBlocked');if(!s)return;
  var l=Object.keys(B).sort();
  s.innerHTML='<h3 class="mxa-h">🚫 '+esc(T('Blocked people'))+'</h3>'+(l.length?l.map(function(u){return '<div class="mxsf-row"><b>@'+esc(u)+'</b><button type="button" class="btn ghost sm" data-un="'+esc(u)+'">'+esc(T('Unblock'))+'</button></div>';}).join('')
    :'<p class="mxa-note">'+esc(T('You have not blocked anyone. To block someone, press ⋯ next to what they wrote, or open their profile.'))+'</p>');
  s.querySelectorAll('[data-un]').forEach(function(b){b.onclick=function(){b.disabled=true;unblock(b.dataset.un);};});
}
function myUser(){
  var wrap=D.querySelector('.mxa-me');if(!wrap||$('muBlocked'))return;
  var s=D.createElement('section');s.className='card mxa-sec';s.id='muBlocked';s.style.marginTop='16px';
  wrap.insertBefore(s,$('muPrivacy'));drawBlockCard();
}
function askDelete(){
  var u=me();if(!u)return;
  var w=dialog('<h3>🗑️ '+esc(T('Delete my account'))+'</h3><p><b>@'+esc(u)+'</b></p>'
    +'<p>'+esc(T('This deletes your account, profile, friends, points, scores, lessons done, posts and the chat messages you sent, from the apps and the website.'))+' <b>'+esc(T('It cannot be undone.'))+'</b></p>'
    +'<p data-tch hidden>'+esc(T('Your classes stay, without a teacher. Delete them first on the website if you do not want that.'))+'</p>'
    +'<div class="fld"><label for="sfPass">'+esc(T('Type your password to delete your account'))+'</label><input id="sfPass" type="password" autocomplete="current-password"></div>'
    +'<div class="err" role="alert"></div><div class="mxsf-bt"><button type="button" class="btn ghost" data-x>'+esc(T('Keep my account'))+'</button><button type="button" class="btn danger" data-go>'+esc(T('Delete forever'))+'</button></div>',T('Delete my account'));
  var go=w.querySelector('[data-go]'),er=w.querySelector('.err'),inp=w.querySelector('#sfPass');
  W.fbGet('/teachers/'+enc(u)).then(function(t){if(t)w.querySelector('[data-tch]').hidden=false;})['catch'](function(){});
  function stop(m){delete w.dataset.busy;go.disabled=false;go.textContent=T('Delete forever');er.textContent=m;}
  inp.onkeydown=function(e){if(e.key==='Enter')go.onclick();};
  go.onclick=function(){
    if(go.disabled)return;
    if(!inp.value){er.textContent=T('Type your password first.');inp.focus();return;}
    er.textContent='';go.disabled=true;go.textContent=T('Deleting…');w.dataset.busy='1';
    W.mxAuth.signIn(u,inp.value).then(function(r){
      if(r!=='ok'){stop(T(r==='no'?'That password is not right.':'Could not reach Matix. Check your internet and try again.'));return;}
      return call('delete-account',{confirm:u}).then(function(j){
        if(!j.ok){stop(j.err==='owner'?T('A club owner’s account cannot be deleted here.'):why(j));return;}
        return oldIdeas(u).then(function(){
          forget(u);w.shut();
          W.customAlert(T('Your account is deleted. Thank you for learning with Matix!'),function(){W.doSignOut();},{icon:'👋'});
        });
      });
    })['catch'](function(){stop(why({}));});
  };
}
/* ideas still on the old ideas board (another database, the server has no key for it) */
function oldIdeas(u){
  if(!W.IDEAS_FB)return Promise.resolve();
  return W.fbGet('/ideas',W.IDEAS_FB).then(function(o){
    return Promise.all(Object.keys(o||{}).filter(function(k){var v=o[k]||{};return String(v.by||v.author||'').toLowerCase()===u;}).map(function(k){return W.fbDel('/ideas/'+k,W.IDEAS_FB);}));
  })['catch'](function(){});
}
/* what this device saved for the account */
function forget(u){
  /* signed out now, also when the app is closed before OK is pressed */
  try{W.mxAuth.signOut(u);W.clearUser();localStorage.removeItem('mx_keep_user');}catch(e){}
  try{Object.keys(localStorage).forEach(function(k){if(k.length>u.length&&k.slice(-u.length)===u&&/[^a-z0-9]/.test(k.charAt(k.length-u.length-1)))localStorage.removeItem(k);});}catch(e){}
}

/* ---------- look ---------- */
var css=D.createElement('style');
css.textContent='.mxsf-hide{display:none!important}'
 +'.mxsf-dots{flex:none;align-self:flex-start;min-width:36px;min-height:36px;border:0;border-radius:10px;background:transparent;color:var(--muted);font:800 1.15rem/1 inherit;font-family:inherit;cursor:pointer}'
 +'.mxsf-dots:hover{background:var(--hover,rgba(128,128,160,.15))}.mxsf-dots:focus-visible{outline:3px solid #fbbf24;outline-offset:1px}'
 +'.bug-rep{position:relative}.bug-rep .mxsf-dots{min-height:28px;vertical-align:middle}'
 +'.mxsf-dots.in{position:absolute;top:50%;inset-inline-end:-40px;transform:translateY(-50%)}'
 +'.mxsf-dots.bar{align-self:center;width:38px;height:38px;border-radius:50%;background:var(--soft);color:var(--brand)}'
 +'.mxsf-hero{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}'
 +'.mxsf-bg{position:fixed;inset:0;z-index:100000;background:rgba(8,8,24,.6);display:flex;align-items:center;justify-content:center;padding:16px;padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}'
 +'.mxsf-box{width:100%;max-width:420px;max-height:100%;overflow:auto;background:var(--card,#fff);color:var(--text,#222);border:1px solid var(--border);border-radius:20px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.35)}'
 +'.mxsf-box h3{font-size:1.15rem;font-weight:800;margin:0 0 10px;overflow-wrap:anywhere}.mxsf-box p{margin:8px 0;font-size:.92rem;line-height:1.5}'
 +'.mxsf-box .btn.block{margin-top:8px;min-height:44px}.mxsf-box textarea{width:100%;box-sizing:border-box;margin-top:8px;border:1px solid var(--border);border-radius:10px;padding:10px;font:inherit;font-size:1rem;background:var(--bg);color:var(--text)}'
 +'.mxsf-r{display:flex;align-items:center;gap:10px;min-height:40px;font-size:.95rem;cursor:pointer}.mxsf-r input{width:20px;height:20px;flex:none;accent-color:var(--brand)}'
 +'.mxsf-n{color:var(--muted);font-size:.82rem!important}.mxsf-bt{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}.mxsf-box .mxsf-bt .btn{min-height:44px}'
 +'.mxsf-box .btn.danger,.mxsf-rep .btn.danger{background:#c62828!important;color:#fff!important;border-color:#c62828!important}'
 +'.mxsf-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border)}.mxsf-row:last-child{border:0}'
 +'.mxsf-rep{margin-bottom:12px}.mxsf-rep.done{opacity:.65}.mxsf-rep blockquote{margin:10px 0;padding:8px 12px;border-left:3px solid var(--brand);white-space:pre-wrap;overflow-wrap:anywhere}';
D.head.appendChild(css);

/* ---------- words ---------- */
if(W.trAdd){
  W.trAdd({'Report':'Signaler','Block':'Bloquer','Unblock':'Débloquer','Cancel':'Annuler','Report or block':'Signaler ou bloquer','What is wrong?':'Quel est le problème ?','Rude or bad words':'Gros mots ou propos grossiers','Bullying or mean to someone':'Harcèlement ou méchanceté','Asks for or shares private things':'Demande ou partage des choses privées','Scary, unsafe or not for kids':'Effrayant, dangereux ou pas pour les enfants','Spam or ads':'Spam ou publicité','Something else':'Autre chose','Want to tell us more? (optional)':'Tu veux en dire plus ? (facultatif)','This one message is sent to the club owners so they can check it. The rest of your chat stays private.':'Seul ce message est envoyé aux responsables du club pour vérification. Le reste de ta discussion reste privé.','Block this person too':'Bloquer aussi cette personne','They will not know who reported them. If you feel unsafe, tell a grown-up you trust.':'Cette personne ne saura pas qui l’a signalée. Si tu ne te sens pas en sécurité, parle à un adulte de confiance.','Send report':'Envoyer','Thank you. The club owners will check it.':'Merci. Les responsables du club vont vérifier.','You will not see them in the club, and they cannot chat with you or call you. They are not told. You can unblock them in My User.':'Tu ne verras plus cette personne dans le club, et elle ne pourra plus discuter avec toi ni t’appeler. Elle n’est pas prévenue. Tu peux la débloquer dans Mon compte.','You blocked':'Tu as bloqué','You unblocked':'Tu as débloqué','You blocked this person. You can unblock them in My User.':'Tu as bloqué cette personne. Tu peux la débloquer dans Mon compte.','Blocked people':'Personnes bloquées','You have not blocked anyone. To block someone, press ⋯ next to what they wrote, or open their profile.':'Tu n’as bloqué personne. Pour bloquer quelqu’un, appuie sur ⋯ à côté de son message ou ouvre son profil.','Delete my account':'Supprimer mon compte','This deletes your account, profile, friends, points, scores, lessons done, posts and the chat messages you sent, from the apps and the website.':'Cela supprime ton compte, ton profil, tes amis, tes points, tes scores, tes leçons faites, tes publications et les messages que tu as envoyés, dans les applis et sur le site.','It cannot be undone.':'C’est définitif.','Your classes stay, without a teacher. Delete them first on the website if you do not want that.':'Tes classes restent, sans enseignant. Supprime-les d’abord sur le site si tu ne veux pas cela.','Type your password to delete your account':'Tape ton mot de passe pour supprimer ton compte','Keep my account':'Garder mon compte','Delete forever':'Supprimer pour toujours','Type your password first.':'Tape d’abord ton mot de passe.','Deleting…':'Suppression…','That password is not right.':'Ce mot de passe n’est pas le bon.','Your account is deleted. Thank you for learning with Matix!':'Ton compte est supprimé. Merci d’avoir appris avec Matix !','Could not reach Matix. Check your internet and try again.':'Impossible de joindre Matix. Vérifie ta connexion et réessaie.','Could not save. Check your internet and try again.':'Impossible d’enregistrer. Vérifie ta connexion et réessaie.','Too many tries. Wait a while and try again.':'Trop d’essais. Attends un peu et réessaie.','Please sign out, sign in again, and try once more.':'Déconnecte-toi, reconnecte-toi et réessaie.'},'fr');
  W.trAdd({'Report':'إبلاغ','Block':'حظر','Unblock':'إلغاء الحظر','Cancel':'إلغاء','Report or block':'إبلاغ أو حظر','What is wrong?':'ما المشكلة؟','Rude or bad words':'كلمات سيئة','Bullying or mean to someone':'تنمّر أو إساءة لشخص','Asks for or shares private things':'يطلب أو ينشر أشياء خاصة','Scary, unsafe or not for kids':'مخيف أو خطير أو غير مناسب للأطفال','Spam or ads':'رسائل مزعجة أو إعلانات','Something else':'شيء آخر','Want to tell us more? (optional)':'هل تريد أن تخبرنا أكثر؟ (اختياري)','This one message is sent to the club owners so they can check it. The rest of your chat stays private.':'تُرسل هذه الرسالة فقط إلى مسؤولي النادي ليتحققوا منها. باقي محادثتك يبقى خاصًا.','Block this person too':'حظر هذا الشخص أيضًا','They will not know who reported them. If you feel unsafe, tell a grown-up you trust.':'لن يعرف من أبلغ عنه. إذا لم تشعر بالأمان، أخبر شخصًا كبيرًا تثق به.','Send report':'إرسال','Thank you. The club owners will check it.':'شكرًا. سيتحقق مسؤولو النادي من ذلك.','You will not see them in the club, and they cannot chat with you or call you. They are not told. You can unblock them in My User.':'لن تراه في النادي، ولن يستطيع محادثتك أو الاتصال بك، ولن يتم إخباره. يمكنك إلغاء الحظر من صفحة حسابي.','You blocked':'لقد حظرت','You unblocked':'لقد ألغيت حظر','You blocked this person. You can unblock them in My User.':'لقد حظرت هذا الشخص. يمكنك إلغاء الحظر من صفحة حسابي.','Blocked people':'الأشخاص المحظورون','You have not blocked anyone. To block someone, press ⋯ next to what they wrote, or open their profile.':'لم تحظر أحدًا. لحظر شخص، اضغط ⋯ بجانب ما كتبه أو افتح ملفه.','Delete my account':'حذف حسابي','This deletes your account, profile, friends, points, scores, lessons done, posts and the chat messages you sent, from the apps and the website.':'هذا يحذف حسابك وملفك وأصدقاءك ونقاطك ونتائجك ودروسك المنجزة ومنشوراتك ورسائل المحادثة التي أرسلتها، من التطبيقات والموقع.','It cannot be undone.':'لا يمكن التراجع عن ذلك.','Your classes stay, without a teacher. Delete them first on the website if you do not want that.':'تبقى صفوفك بلا معلّم. احذفها أولًا من الموقع إذا كنت لا تريد ذلك.','Type your password to delete your account':'اكتب كلمة المرور لحذف حسابك','Keep my account':'إبقاء حسابي','Delete forever':'حذف نهائي','Type your password first.':'اكتب كلمة المرور أولًا.','Deleting…':'جارٍ الحذف…','That password is not right.':'كلمة المرور غير صحيحة.','Your account is deleted. Thank you for learning with Matix!':'تم حذف حسابك. شكرًا لأنك تعلّمت مع Matix!','Could not reach Matix. Check your internet and try again.':'تعذّر الوصول إلى Matix. تحقق من الإنترنت وحاول مرة أخرى.','Could not save. Check your internet and try again.':'تعذّر الحفظ. تحقق من الإنترنت وحاول مرة أخرى.','Too many tries. Wait a while and try again.':'محاولات كثيرة. انتظر قليلًا ثم حاول.','Please sign out, sign in again, and try once more.':'سجّل الخروج ثم الدخول وحاول مرة أخرى.'},'ar');
  W.trAdd({'What should Matix build next? Tell the club owners.':'Que devrait créer Matix ensuite ? Dis-le aux responsables du club.','Something broken or acting weird? Tell the club owners so they can fix it.':'Quelque chose est cassé ou bizarre ? Dis-le aux responsables du club pour qu’ils le réparent.','Need an idea?':'Besoin d’une idée ?','Press Spark for an idea to start with.':'Appuie sur Étincelle pour avoir une idée de départ.','Spark':'Étincelle','Share an idea':'Partage une idée','Report a bug':'Signaler un bug','What is broken, in a few words':'Ce qui est cassé, en quelques mots','What happened just before it broke?':'Que s’est-il passé juste avant ?','What should we build next?':'Que devons-nous créer ensuite ?','Only the club owners can read this. Please do not write private things like your address or phone number.':'Seuls les responsables du club peuvent lire ceci. N’écris pas de choses privées comme ton adresse ou ton numéro de téléphone.','Send to the owners':'Envoyer aux responsables','Write an idea first.':'Écris d’abord une idée.','Write what is broken first.':'Écris d’abord ce qui est cassé.','Sent to the club owners. Thank you!':'Envoyé aux responsables du club. Merci !','Ideas from members':'Idées des membres','Bug reports from members':'Bugs signalés par les membres','Nothing here yet.':'Rien ici pour le moment.','Open again':'Rouvrir','Delete this? It cannot be undone.':'Supprimer ? C’est définitif.','Tell the club owners what Matix should build next.':'Dis aux responsables du club ce que Matix devrait créer ensuite.','Tell the club owners what Matix should build next':'Dis aux responsables du club ce que Matix devrait créer ensuite'},'fr');
  W.trAdd({'What should Matix build next? Tell the club owners.':'ماذا يجب أن يبني Matix بعد ذلك؟ أخبر مالكي النادي.','Something broken or acting weird? Tell the club owners so they can fix it.':'هل يوجد شيء معطّل أو غريب؟ أخبر مالكي النادي ليصلحوه.','Need an idea?':'تحتاج إلى فكرة؟','Press Spark for an idea to start with.':'اضغط «شرارة» لتحصل على فكرة تبدأ بها.','Spark':'شرارة','Share an idea':'شارك فكرة','Report a bug':'أبلغ عن خطأ','What is broken, in a few words':'ما المعطّل، بكلمات قليلة','What happened just before it broke?':'ماذا حدث قبل أن يتعطّل؟','What should we build next?':'ماذا نبني بعد ذلك؟','Only the club owners can read this. Please do not write private things like your address or phone number.':'مالكو النادي فقط يمكنهم قراءة هذا. من فضلك لا تكتب أشياء خاصة مثل عنوانك أو رقم هاتفك.','Send to the owners':'أرسل إلى المالكين','Write an idea first.':'اكتب فكرة أولاً.','Write what is broken first.':'اكتب ما المعطّل أولاً.','Sent to the club owners. Thank you!':'أُرسلت إلى مالكي النادي. شكراً!','Ideas from members':'أفكار الأعضاء','Bug reports from members':'أخطاء أبلغ عنها الأعضاء','Nothing here yet.':'لا شيء هنا بعد.','Open again':'فتح من جديد','Delete this? It cannot be undone.':'حذف؟ لا يمكن التراجع.','Tell the club owners what Matix should build next.':'أخبر مالكي النادي بما يجب أن يبنيه Matix بعد ذلك.','Tell the club owners what Matix should build next':'أخبر مالكي النادي بما يجب أن يبنيه Matix بعد ذلك'},'ar');
}

function boot(){
  hook();
  if(owner()){try{W.renderNav();}catch(e){}}
  var tm=null,seen=null;
  function tick(){if(me()!==seen){seen=me();loadBlocks();}myUser();decorate();}
  new MutationObserver(function(){if(tm)return;tm=setTimeout(function(){tm=null;tick();},120);}).observe(D.body,{childList:true,subtree:true});
  tick();
  setInterval(function(){if(me()&&!D.hidden)loadBlocks();},120000);   /* blocked on another device */
}
W.mxSafety={blocked:blocked,block:block,unblock:unblock,report:report,askDelete:askDelete,clean:stars,box:box};
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);else boot();
})();
