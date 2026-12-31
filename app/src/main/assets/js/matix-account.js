/* =====================================================================
   MATIX ACCOUNT (v1.0.3)
   - email on every account (private: stored only under /members, never on profiles)
   - one-time codes by email: verify email, reset a forgotten password, change email
     (1.2.5: 8 characters like ABCD-EFGH, stored as a salted PBKDF2 hash; 6-digit codes
      from the website and store apps 1.2.4 and older are still accepted)
   - sign in with username OR email
   - members from before 1.0.3 are asked to connect + verify an email
   - "My User" tab: profile, email, password, sign-out
   Email is sent with EmailJS (https://www.emailjs.com). The owner pastes the
   Service ID / Template ID / Public key in My User → Email sending, or fills MXA_EMAILJS below.
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
var MXA_EMAILJS={serviceId:'',templateId:'',publicKey:''};   /* optional: hard-code here instead of /config/emailjs */
var CODE_MIN=15, MAX_TRIES=5, RESEND_MS=45000;

/* ---------- tiny helpers ---------- */
function $(id){return D.getElementById(id);}
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function enc(s){return encodeURIComponent(s);}
function toast(m,k){try{W.toast(m,k);}catch(e){}}
function base(){return W.FB||'https://matix-1d538-default-rtdb.firebaseio.com';}
function fb(path,method,data){
  var o={method:method||'GET'};
  if(data!==undefined){o.headers={'Content-Type':'application/json'};o.body=JSON.stringify(data);}
  if(data!==undefined&&typeof W.mxCryptXform==='function'){data=W.mxCryptXform(base(),path,data,'enc');o.body=JSON.stringify(data);}
  return (window.mxDbUrl?window.mxDbUrl(base()+path+'.json'):Promise.resolve(base()+path+'.json')).then(function(u){return fetch(u,o);}).then(function(r){if(!r.ok)throw new Error('db '+r.status);return r.json();}).then(function(d){return typeof W.mxCryptXform==='function'?W.mxCryptXform(base(),path,d,'dec'):d;});
}
var get=function(p){return fb(p);},put=function(p,d){return fb(p,'PUT',d);},patch=function(p,d){return fb(p,'PATCH',d);},del=function(p){return fb(p,'DELETE');};
function normU(u){return typeof W.normUser==='function'?W.normUser(u):String(u||'').toLowerCase().replace(/[^a-z0-9_]/g,'');}
function normE(e){return String(e||'').trim().toLowerCase();}
function validEmail(e){return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(e)&&e.length<=120;}
function maskEmail(e){e=String(e||'');var i=e.indexOf('@');if(i<1)return e;var n=e.slice(0,i);return n.slice(0,Math.min(2,n.length))+'•••'+e.slice(i);}
async function sha(s){
  var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
  return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');
}
function emailKey(e){return sha('matix-email:'+normE(e));}
/* MAT-16: codes are 8 characters from an alphabet without look-alikes (no 0 O 1 I L), shown as ABCD-EFGH. */
var CODE_ABC='23456789ABCDEFGHJKMNPQRSTUVWXYZ', CODE_LEN=8, CODE_ITER=150000;
function newCode(){
  var out='',b=new Uint8Array(1),n=CODE_ABC.length,lim=256-(256%n);
  while(out.length<CODE_LEN){crypto.getRandomValues(b);if(b[0]<lim)out+=CODE_ABC.charAt(b[0]%n);}   /* no modulo bias */
  return out.slice(0,4)+'-'+out.slice(4);
}
/* what the person typed → the 8 code characters (lower case, spaces and the dash are fine) */
function normCode(c){return String(c||'').toUpperCase().replace(/[\s\-\u2010-\u2015]/g,'');}
function hex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');}
function unhex(h){var a=new Uint8Array((h||'').length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(h.substr(i*2,2),16);return a;}
/* slow hash: PBKDF2-SHA256 with a random 16-byte salt per code (about 150,000 rounds) */
async function codeHash2(code,u,purpose,saltHex,iter){
  var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code+':'+u+':'+purpose),'PBKDF2',false,['deriveBits']);
  var bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(saltHex),iterations:iter||CODE_ITER},k,256);
  return hex(bits);
}
function me(){return W.ME||normU(typeof W.getUser==='function'?W.getUser():'');}
function isOwnerNow(){try{return typeof W.isOwner==='function'&&W.isOwner();}catch(e){return false;}}

/* ---------- email sending (EmailJS) ---------- */
var CFG=null;
/* strict: a failed read rejects instead of looking like "email sending is off" (two-step sign-in needs to know) */
function loadCfg(force,strict){
  if(CFG&&!force&&emailReady())return Promise.resolve(CFG);   /* "off" is never remembered */
  return get('/config/emailjs').then(function(v){v=v||{};
    CFG={serviceId:MXA_EMAILJS.serviceId||v.serviceId||'',templateId:MXA_EMAILJS.templateId||v.templateId||'',publicKey:MXA_EMAILJS.publicKey||v.publicKey||''};
    return CFG;
  })['catch'](function(x){if(strict)throw x;CFG=CFG||{serviceId:MXA_EMAILJS.serviceId,templateId:MXA_EMAILJS.templateId,publicKey:MXA_EMAILJS.publicKey};return CFG;});
}
function emailReady(){return !!(CFG&&CFG.serviceId&&CFG.templateId&&CFG.publicKey);}
/* the subject is "<code> " + this text: with the code first, Gmail and phones can show their own Copy code button */
var PURPOSE={
  verify:{subject:'is your Matix code',message:'Use this code to verify your email for Matix.'},
  reset:{subject:'is your Matix password reset code',message:'Use this code to reset your Matix password. If you did not ask for this, you can ignore this email.'},
  change:{subject:'is your code to confirm your new Matix email',message:'Use this code to confirm this new email address for your Matix account.'},
  signin:{subject:'is your Matix sign-in code',message:'Use this code for two-step sign-in on Matix. If you did not try to sign in, ignore this email and change your password.'},
  alias:{subject:'is your code to confirm your Matix backup email',message:'Use this code to add this address as the backup email of your Matix account.'},
  test:{subject:'is your Matix test code',message:'Email sending works. This is a test code.'}
};
/* MAT-21: "purpose" (verify / reset / change / signin / alias / test) lets the EmailJS template use fixed text per purpose;
   subject and message are still sent so the current template and store apps 1.2.4 and older keep working. */
async function sendMail(to,user,code,purpose){
  await loadCfg();
  if(!emailReady())throw new Error('noservice');
  var p=PURPOSE[purpose]||PURPOSE.verify;
  var r=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({service_id:CFG.serviceId,template_id:CFG.templateId,user_id:CFG.publicKey,
      template_params:{purpose:PURPOSE[purpose]?purpose:'verify',to_email:to,email:to,to_name:user,username:user,code:code,passcode:code,subject:code+' '+p.subject,message:p.message,expires:String(CODE_MIN),app_name:'Matix'}})});
  if(!r.ok){var t='';try{t=await r.text();}catch(e){}throw new Error('send '+r.status+' '+t);}
  return true;
}

/* ---------- one-time codes (only a hash is stored) ---------- */
async function issueCode(u,purpose,to,extra){
  var path='/authCodes/'+enc(u);
  var cur=null;try{cur=await get(path);}catch(e){}
  if(cur&&cur.purpose===purpose&&cur.sentAt&&Date.now()-cur.sentAt<RESEND_MS&&(!extra||!extra.email||cur.email===extra.email))
    throw new Error('wait:'+Math.ceil((RESEND_MS-(Date.now()-cur.sentAt))/1000));
  var code=newCode();
  var salt=hex(crypto.getRandomValues(new Uint8Array(16)));
  /* v:2 record. No old "h" field: store apps 1.2.4 and older say "Wrong code" for it, and "Send a new code" there fixes it. */
  var rec={v:2,purpose:purpose,salt:salt,it:CODE_ITER,h2:await codeHash2(normCode(code),u,purpose,salt,CODE_ITER),exp:Date.now()+CODE_MIN*60000,sentAt:Date.now(),tries:0};
  if(extra)for(var k in extra)rec[k]=extra[k];
  await put(path,rec);
  try{await sendMail(to,u,code,purpose);}catch(e){try{await del(path);}catch(_){}throw e;}
  return true;
}
async function checkCode(u,purpose,code){
  var path='/authCodes/'+enc(u);
  var c=await get(path);
  if(!c||c.purpose!==purpose)return {err:'none'};
  if(Date.now()>c.exp){await del(path);return {err:'expired'};}
  if((c.tries||0)>=MAX_TRIES)return {err:'locked'};
  var good=false;
  if(c.v===2&&c.salt&&c.h2){
    /* 1.2.5 record: 8 characters, PBKDF2 */
    var k=normCode(code);
    good=k.length===CODE_LEN&&/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]+$/.test(k)&&await codeHash2(k,u,purpose,c.salt,c.it)===c.h2;
  }else if(c.h){
    /* old record (website, or store apps 1.2.4 and older): 6 digits, SHA-256 */
    var d=String(code||'').replace(/\D/g,'');
    good=d.length===6&&await sha(d+':'+u+':'+purpose)===c.h;
  }
  if(!good){await patch(path,{tries:(c.tries||0)+1});return {err:'wrong',left:MAX_TRIES-(c.tries||0)-1};}
  await del(path);return {ok:true,rec:c};
}
function codeErr(r){
  return r.err==='expired'?T('That code expired. Send a new one.'):r.err==='locked'?T('Too many wrong tries. Send a new code.'):
         r.err==='none'?T('No active code. Send a new one.'):T('Wrong code.')+(r.left>0?' '+T('Tries left:')+' '+r.left:'');
}
function sendErr(e){
  var m=String(e&&e.message||e);
  if(m.indexOf('wait:')===0)return T('Wait a moment before asking for another code')+' ('+m.slice(5)+'s).';
  if(m==='noservice')return T('Email sending is not set up yet. Ask the owner.');
  return T('Could not send the email. Check your connection and try again.');
}

/* ---------- account data ---------- */
/* One email can be on many accounts.
   /emailIndex/<hash> = one username (store apps 1.2.5 and older read only this: the first account that verified the email).
   /emailAccounts/<hash>/<user> = true: every account with this email, as main or as backup email. */
async function emailUsers(e){
  var k=await emailKey(e);
  var r=await Promise.all([get('/emailIndex/'+k),get('/emailAccounts/'+k)['catch'](function(){return null;})]);
  var o=typeof r[0]==='string'?[r[0]]:[];
  Object.keys(r[1]||{}).forEach(function(u){if(r[1][u]&&o.indexOf(u)<0)o.push(u);});
  return o.slice(0,40);
}
/* sign-in by email: the accounts on this email that this password opens; null = no account has it */
async function emailMatches(e,p){
  var l=await emailUsers(e);if(!l.length)return null;
  var ok=await Promise.all(l.map(function(u){return passOk(u,p);}));
  return l.filter(function(u,i){return ok[i];});
}
async function linkEmail(u,e){
  var k=await emailKey(e);
  if(typeof await get('/emailIndex/'+k)!=='string')await put('/emailIndex/'+k,u);
  var v={};v[u]=true;try{await patch('/emailAccounts/'+k,v);}catch(_){}   /* refused: the email still works, only the list of accounts on it misses this one */
}
async function unlinkEmail(u,e){
  try{
    var k=await emailKey(e),v={};v[u]=null;await patch('/emailAccounts/'+k,v);
    if(await get('/emailIndex/'+k)!==u)return;
    var next=(await emailUsers(e)).filter(function(x){return x!==u;})[0];
    if(next)await put('/emailIndex/'+k,next);else await del('/emailIndex/'+k);
  }catch(_){}
}
/* the backup email is stored scrambled like the main one (older apps don't know it and leave it alone) */
function mail2(m){var v=m&&m.email2;return typeof v==='string'&&v?normE(W.mxDec?W.mxDec(v):v):'';}
async function attachEmail(u,e){
  e=normE(e);
  var m=await get('/members/'+enc(u))||{},old=m.email?normE(m.email):'',two=mail2(m);
  if(old&&old!==e&&old!==two)await unlinkEmail(u,old);
  await linkEmail(u,e);
  var rec={email:e,emailVerified:true,emailVerifiedAt:Date.now()};if(two===e)rec.email2=null;
  await patch('/members/'+enc(u),rec);
}
async function attachBackup(u,e){
  e=normE(e);var m=await get('/members/'+enc(u))||{},old=mail2(m);
  if(old&&old!==e)await unlinkEmail(u,old);
  await linkEmail(u,e);
  await patch('/members/'+enc(u),{email2:W.mxEnc?W.mxEnc(e):e});
}
/* MAT-18: every password write goes through mxPassFields (app.html): passHash, plus the plain password while
   MX_KEEP_PLAIN_PASSWORD is true so store apps 1.2.4 and older can still sign in. */
async function passFields(u,p,extra){
  if(typeof W.mxLoadConfig==='function'){try{await W.mxLoadConfig();}catch(e){}}   /* 1.2.7 (43): the switch says whether the plain password is still written */
  if(typeof W.mxPassFields==='function')return W.mxPassFields(u,p,extra);
  var o={passHash:await W.mxPassHash(u,p),password:p};for(var k in (extra||{}))o[k]=extra[k];return o;
}
function passOk(u,p){return typeof W.verifyPassword==='function'?W.verifyPassword(u,p):Promise.resolve(false);}

/* ---------- shared card UI ---------- */
function codeInput(id){return '<input id="'+id+'" class="mxa-code" type="text" inputmode="text" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="11" placeholder="ABCD-EFGH">';}
function fld(label,id,type,ph,ac){return '<div class="mxa-fld"><label for="'+id+'">'+esc(T(label))+'</label><input id="'+id+'" type="'+(type||'text')+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+(ac?' autocomplete="'+ac+'"':'')+'></div>';}
function busy(btn,on,txt){if(!btn)return;btn.disabled=!!on;if(txt!==undefined)btn.textContent=txt;}
function onEnter(ids,btnId){ids.forEach(function(i){var n=$(i);if(n)n.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var b=$(btnId);if(b&&!b.disabled)b.click();}});});}

/* =====================================================================
   SIGN-IN SCREEN: email on create, username-or-email, forgot password
   ===================================================================== */
var gateCard=null;
function gateMain(){var a=$('gateAuth');return a?a.querySelector('.gate-card:not(#mxaGate)'):null;}
function patchGate(){
  var gu=$('gUser');if(!gu||$('gEmail'))return;
  var f=D.createElement('div');f.className='fld';f.id='gEmailFld';f.style.display='none';
  f.innerHTML='<label for="gEmail">'+esc(T('Email'))+'</label><input id="gEmail" type="email" autocomplete="email" placeholder="you@example.com">';
  gu.closest('.fld').after(f);
  var fg=D.createElement('div');fg.className='swap mxa-forgot';fg.id='gForgot';fg.innerHTML='<a id="gForgotA">'+esc(T('Forgot password?'))+'</a>';
  var er=$('gErr');if(er)er.after(fg);
  $('gForgotA').onclick=function(){showForgot();};
  gateCard=D.createElement('div');gateCard.className='gate-card mxa-card mxa-gcard';gateCard.id='mxaGate';gateCard.style.display='none';
  var main=gateMain();if(main)main.after(gateCard);
  $('gEmail').addEventListener('keydown',function(e){if(e.key==='Enter')$('gBtn').click();});
}
var _refreshGate=W.refreshGate;
W.refreshGate=function(){
  try{if(_refreshGate)_refreshGate();}catch(e){}
  patchGate();
  var join=W.authMode==='join';
  var lab=D.querySelector('label[for="gUser"]');if(lab)lab.textContent=T(join?'Username':'Username or email');
  var gu=$('gUser');if(gu)gu.placeholder=join?'yourname':T('yourname or you@example.com');
  if($('gEmailFld'))$('gEmailFld').style.display=join?'':'none';
  if($('gForgot'))$('gForgot').style.display=join?'none':'';
};
function showMainCard(){var m=gateMain();if(m)m.style.display='';if(gateCard){gateCard.style.display='none';gateCard.innerHTML='';}}   /* emptied too: the code form has the same ids as the one in My User */
function showGateCard(html){patchGate();var m=gateMain();if(m)m.style.display='none';gateCard.innerHTML=html;gateCard.style.display='';try{$('gate').scrollTop=0;}catch(e){}}

async function doJoinEmail(rawU,pass,email){
  var u=String(rawU||'').toLowerCase().replace(/[^a-z0-9_]/g,'');
  email=normE(email);
  if(!u||u.length<2)return 'short';
  if(u.length>24)return 'long';
  if(!pass||pass.length<6)return 'shortpass';
  if(!validEmail(email))return 'email';
  if(W.mxReservedName&&W.mxReservedName(u))return 'reserved';
  /* 1.2.6: /directory is public; /members can only be read while old apps are still allowed */
  var ex=typeof W.mxNameTaken==='function'?await W.mxNameTaken(u):await get('/members/'+enc(u)).catch(function(){return null;});
  if(ex)return 'taken';
  if(typeof W.setUser==='function')W.setUser(u);
  /* 1.2.6: Auth account + /authLinks first: the rules only allow the link before /members/<u> exists */
  if(W.mxAuth&&W.mxAuth.on){
    var c='off';try{c=await W.mxAuth.create(u,pass);}catch(e){}
    if(c==='taken'||c==='weak'){try{W.clearUser();}catch(e){}return c==='weak'?'shortpass':'taken';}
    if(c==='off'&&W.MX_LEGACY===false){try{W.clearUser();}catch(e){}return 'offline';}
  }
  var now=Date.now();
  await put('/members/'+enc(u),await passFields(u,pass,{joinedAt:now,testUser:true,email:email,emailVerified:false}));
  try{if(typeof W.fbDirectory==='function')await W.fbDirectory(u,now);}catch(e){}
  try{await put('/profiles/'+enc(u),{displayName:u,bio:'',updatedAt:now});}catch(e){}
  if(typeof W.setUser==='function')W.setUser(u);
  try{if(W.mxChatPass)W.mxChatPass(u,pass)['catch'](function(){});}catch(e){}   /* MAT-40: the account's chat key */
  return 'ok';
}
async function onGateBtn(){
  var b=$('gBtn'),e=$('gErr');e.textContent='';b.disabled=true;
  try{
    var u=$('gUser').value,p=$('gPass').value;
    if(W.authMode==='join'){
      var r=await doJoinEmail(u,p,$('gEmail')?$('gEmail').value:'');
      if(r==='ok'){
        var uu=me();var em=normE($('gEmail').value);
        W.mxGuest.carry(uu);   /* lessons done as a guest on this device */
        await loadCfg();
        if(emailReady()){try{await issueCode(uu,'verify',em,{email:em});LOCK_SENT=Date.now();}catch(x){}}
        W.enterApp();return;
      }
      e.textContent=T({short:'Username needs at least 2 English letters or numbers (a-z, 0-9, _).',shortpass:'Password too short (min 6).',reserved:'That username is reserved.',long:'Username can be up to 24 letters.',taken:'That username is already taken.',
        email:'Enter a real email address.',offline:'Could not create the account. Check your connection and try again.'}[r]||'Could not create account.');
    }else{
      var id=String(u||'').trim();
      if(id.indexOf('@')>0){
        var found=await emailMatches(id,p);
        if(!found||!found.length){e.textContent=T(found?'Wrong username/email or password.':'No account uses that email.');b.disabled=false;return;}
        id=found.length>1?await pickAccount(found):found[0];
        if(!id){b.disabled=false;return;}
      }
      var ok=await W.doSignIn(id,p);
      if(ok){W.enterApp();return;}
      if(W.mx2fa.back){W.mx2fa.back=false;b.disabled=false;return;}   /* "Back to sign in" on the two-step screen */
      e.textContent=T('Wrong username/email or password.');
    }
  }catch(err){e.textContent=T('Something went wrong. Check your connection and try again.');}
  b.disabled=false;
}

/* one email, several accounts: only the ones this password opens are shown */
function pickAccount(list){
  return new Promise(function(res){
    showGateCard('<div class="mxa-ic">👥</div><h2>'+esc(T('Which account?'))+'</h2><p class="mxa-sub">'+esc(T('This email has more than one account. Pick the one to open.'))+'</p>'
      +list.map(function(u,i){return '<button class="mxa-btn mxa-pick" data-i="'+i+'" style="margin-top:8px">@'+esc(u)+'</button>';}).join('')
      +'<button class="mxa-link" id="pkBack">← '+esc(T('Back to sign in'))+'</button>');
    gateCard.querySelectorAll('.mxa-pick').forEach(function(n){n.onclick=function(){showMainCard();res(list[+n.dataset.i]);};});
    $('pkBack').onclick=function(){showMainCard();res(null);};
  });
}

/* ---------- forgot password (username + email → code → new password) ---------- */
function showForgot(prefU){
  showGateCard('<div class="mxa-ic">🔑</div><h2>'+esc(T('Forgot your password?'))+'</h2>'
    +'<p class="mxa-sub">'+esc(T('Type your username and the email on your account. We will email you an 8-character code.'))+'</p>'
    +fld('Username','fgUser','text','yourname','username')+fld('Email','fgEmail','email','you@example.com','email')
    +'<button class="mxa-btn" id="fgSend">'+esc(T('Send reset code'))+'</button><div class="mxa-err" id="fgErr"></div>'
    +'<button class="mxa-link" id="fgBack">← '+esc(T('Back to sign in'))+'</button>');
  if(prefU)$('fgUser').value=prefU;
  $('fgBack').onclick=showMainCard;
  onEnter(['fgUser','fgEmail'],'fgSend');
  $('fgSend').onclick=async function(){
    var b=this,er=$('fgErr');er.textContent='';
    var u=normU($('fgUser').value),em=normE($('fgEmail').value);
    if(!u){er.textContent=T('Type your username.');return;}
    if(!validEmail(em)){er.textContent=T('Enter a real email address.');return;}
    busy(b,true,T('Sending…'));
    /* 1.2.8: the club's reset service checks the email and sends the code (a signed-out device cannot read the account) */
    var r=W.mxReset?await W.mxReset.start(u,em):{err:'off'};
    if(r.ok){showResetCode(u,em);return;}
    er.textContent=resetErr(r);busy(b,false,T('Send reset code'));
  };
}
/* what the reset service answered, as a message */
function resetErr(r){
  var e=r&&r.err;
  if(e==='off')return T('Resetting a password needs the club’s help for now. Ask the owner (or your teacher) for a new password.');
  if(e==='busy')return T('Too many tries. Wait a little and try again.');
  if(e==='short')return T('Password too short (min 6).');
  if(e==='input')return T('Enter a real email address.');
  if(e==='wrong'||e==='expired'||e==='locked'||e==='none')return codeErr(r);
  return T('Something went wrong. Check your connection and try again.');
}
function resetCodeHtml(em){
  return '<div class="mxa-ic">📬</div><h2>'+esc(T('Check your email'))+'</h2>'
    +'<p class="mxa-sub">'+esc(T('If the username and email match, we sent an 8-character code to'))+' <b>'+esc(maskEmail(em))+'</b>. '+esc(T('It works for 15 minutes.'))+'</p>'
    +'<div class="mxa-fld"><label for="rcCode">'+esc(T('Reset code'))+'</label>'+codeInput('rcCode')+'</div>'
    +fld('New password','rcPass','password','••••••••','new-password')+fld('Repeat new password','rcPass2','password','••••••••','new-password')
    +'<button class="mxa-btn" id="rcGo">'+esc(T('Change password'))+'</button><div class="mxa-err" id="rcErr"></div>'
    +'<button class="mxa-link" id="rcResend">'+esc(T('Send a new code'))+'</button>';
}
function wireResetCode(u,em,done,back){
  $('rcResend').onclick=async function(){var r=W.mxReset?await W.mxReset.start(u,em):{err:'off'};if(r.ok)toast(T('New code sent'),'ok');else $('rcErr').textContent=resetErr(r);};
  onEnter(['rcCode','rcPass','rcPass2'],'rcGo');
  $('rcGo').onclick=async function(){
    var b=this,er=$('rcErr');er.textContent='';
    var p1=$('rcPass').value,p2=$('rcPass2').value;
    if(!p1||p1.length<6){er.textContent=T('Password too short (min 6).');return;}
    if(p1!==p2){er.textContent=T('The two passwords are different.');return;}
    busy(b,true,T('Checking…'));
    /* 1.2.8: the reset service checks the code and sets the new password in Firebase Auth and /members, then signs every device out */
    var r=W.mxReset?await W.mxReset.finish(u,$('rcCode').value,p1):{err:'off'};
    if(!r.ok){er.textContent=resetErr(r);busy(b,false,T('Change password'));return;}
    /* signed in here (My User): this device was signed out too, so sign it in again with the new password */
    if(me()===u&&W.mxAuth&&W.mxAuth.on){try{await W.mxAuth.signIn(u,p1);}catch(_){}}
    try{if(W.mxChatPass)W.mxChatPass(u,p1)['catch'](function(){});}catch(_){}   /* MAT-40: chats keep opening (1.2.8: /chatVault) */
    done(r.rev||Date.now());
  };
}
function showResetCode(u,em){
  showGateCard(resetCodeHtml(em)+'<button class="mxa-link" id="rcBack">← '+esc(T('Back to sign in'))+'</button>');
  $('rcBack').onclick=showMainCard;
  wireResetCode(u,em,function(){
    showMainCard();
    if(W.authMode==='join'){W.authMode='signin';W.refreshGate();}
    $('gUser').value=u;$('gPass').value='';$('gErr').textContent='';
    try{$('gPass').focus();}catch(e){}
    toast(T('Password changed. Sign in with your new password.'),'ok');
  });
}

/* =====================================================================
   EMAIL LOCK: everyone needs a verified email to use the app
   ===================================================================== */
var LOCK_SENT=0,LOCK_ON=false;
function lockShell(html){
  var l=$('mxaLock');
  if(!l){l=D.createElement('div');l.id='mxaLock';l.setAttribute('role','dialog');l.setAttribute('aria-modal','true');D.body.appendChild(l);}
  l.innerHTML='<div class="mxa-card">'+html+'<button class="mxa-link mxa-out" id="lkOut">'+esc(T('Sign out'))+'</button></div>';
  D.documentElement.classList.add('mxa-locked');LOCK_ON=true;
  $('lkOut').onclick=function(){try{W.doSignOut();}catch(e){location.reload();}};
}
function unlock(){var l=$('mxaLock');if(l)l.remove();D.documentElement.classList.remove('mxa-locked');LOCK_ON=false;}
function lockConnect(u,isNew){
  lockShell('<div class="mxa-ic">✉️</div><h2>'+esc(T('Connect your email'))+'</h2>'
    +'<p class="mxa-sub">'+esc(T('Matix now uses email to keep accounts safe and to reset forgotten passwords. Your email stays private — other members never see it.'))+'</p>'
    +fld('Email','lkEmail','email','you@example.com','email')
    +'<button class="mxa-btn" id="lkSend">'+esc(T('Send code'))+'</button><div class="mxa-err" id="lkErr"></div>');
  onEnter(['lkEmail'],'lkSend');
  setTimeout(function(){try{$('lkEmail').focus();}catch(e){}},150);
  $('lkSend').onclick=async function(){
    var b=this,er=$('lkErr');er.textContent='';var em=normE($('lkEmail').value);
    if(!validEmail(em)){er.textContent=T('Enter a real email address.');return;}
    busy(b,true,T('Sending…'));
    try{
      await patch('/members/'+enc(u),{email:em,emailVerified:false});
      await issueCode(u,'verify',em,{email:em});LOCK_SENT=Date.now();
      lockCode(u,em);
    }catch(x){er.textContent=sendErr(x);busy(b,false,T('Send code'));}
  };
}
function lockCode(u,em){
  lockShell('<div class="mxa-ic">📬</div><h2>'+esc(T('Verify your email'))+'</h2>'
    +'<p class="mxa-sub">'+esc(T('We sent an 8-character code to'))+' <b>'+esc(maskEmail(em))+'</b>. '+esc(T('Type it here to start using Matix.'))+'</p>'
    +'<div class="mxa-fld"><label for="lkCode">'+esc(T('Verification code'))+'</label>'+codeInput('lkCode')+'</div>'
    +'<button class="mxa-btn" id="lkGo">'+esc(T('Verify'))+'</button><div class="mxa-err" id="lkErr"></div>'
    +'<div class="mxa-row"><button class="mxa-link" id="lkResend">'+esc(T('Send a new code'))+'</button><button class="mxa-link" id="lkOther">'+esc(T('Use a different email'))+'</button></div>');
  onEnter(['lkCode'],'lkGo');
  setTimeout(function(){try{$('lkCode').focus();}catch(e){}},150);
  $('lkOther').onclick=function(){lockConnect(u);};
  $('lkResend').onclick=async function(){$('lkErr').textContent='';try{await issueCode(u,'verify',em,{email:em});toast(T('New code sent'),'ok');}catch(x){$('lkErr').textContent=sendErr(x);}};
  $('lkGo').onclick=async function(){
    var b=this,er=$('lkErr');er.textContent='';busy(b,true,T('Checking…'));
    try{
      var r=await checkCode(u,'verify',$('lkCode').value);
      if(!r.ok){er.textContent=codeErr(r);busy(b,false,T('Verify'));return;}
      var target=normE(r.rec.email||em);
      await attachEmail(u,target);
      unlock();toast(T('Email verified ✓'),'ok');
      try{if(W.ACTIVE!=null&&typeof W.renderContent==='function'){var t=W.activeTab&&W.activeTab();if(t&&t.kind==='myuser')W.renderContent();}}catch(e){}
    }catch(x){er.textContent=T('Something went wrong. Check your connection and try again.');busy(b,false,T('Verify'));}
  };
}
var checking=false;
async function emailCheck(){
  var u=me();if(!u||checking||W.mxGuest.on)return;checking=true;
  try{
    await loadCfg();
    var m;try{m=await get('/members/'+enc(u));}catch(e){return;}   /* offline: never lock anyone out */
    m=m||{};
    if(m.email&&m.emailVerified){unlock();return;}
    if(!emailReady()){
      if(isOwnerNow())setTimeout(function(){toast(T('Email sending is not set up — open My User → Email sending.'),'err');},2500);
      return;   /* codes cannot be delivered yet, so nobody is locked out */
    }
    if(m.email&&!m.emailVerified){
      if(!LOCK_SENT||Date.now()-LOCK_SENT>CODE_MIN*60000){
        var c=null;try{c=await get('/authCodes/'+enc(u));}catch(e){}
        if(!c||c.purpose!=='verify'||Date.now()>c.exp){try{await issueCode(u,'verify',m.email,{email:normE(m.email)});LOCK_SENT=Date.now();}catch(e){}}
      }
      lockCode(u,m.email);
    }else lockConnect(u);
  }finally{checking=false;}
}

/* =====================================================================
   MY USER tab
   ===================================================================== */
function renderMyUser(c){
  var u=me();
  c.innerHTML='<div class="wrap mxa-me"><div class="page-title"><span class="emoji">👤</span>'+esc(T('My User'))+'</div>'
    +'<div class="page-sub">'+esc(T('Your profile, email, password and sign-in — all in one place.'))+'</div>'
    +'<div class="mxa-grid"><section class="card mxa-sec" id="muProfile"><div class="u-loading">'+esc(T('Loading…'))+'</div></section>'
    +'<section class="card mxa-sec" id="muAccount"><div class="u-loading">'+esc(T('Loading…'))+'</div></section></div>'
    +(isOwnerNow()?'<section class="card mxa-sec" id="muMail" style="margin-top:16px"></section>':'')+'</div>';
  Promise.all([get('/profiles/'+enc(u)).catch(function(){return null;}),get('/members/'+enc(u)).catch(function(){return null;}),loadCfg(true),
    get('/teachers/'+enc(u)).catch(function(){return null;}),get('/school_admins/'+enc(u)).catch(function(){return null;}),get('/student_of/'+enc(u)).catch(function(){return null;})]).then(function(res){
    if(!$('muProfile'))return;
    drawProfile(u,res[0]||{});drawAccount(u,res[1]||{},!!(res[3]||res[4]||isOwnerNow()),!!res[5]);
    if($('muMail'))drawMail();
  });
}
function drawProfile(u,pr){
  var box=$('muProfile');
  var st={emoji:pr.emoji||'',pic:(typeof W.profileImg==='function'?W.profileImg(pr):'')||''};
  box.innerHTML='<h3 class="mxa-h">🎨 '+esc(T('Profile'))+'</h3><div class="mxa-sub">'+esc(T('This is what the club sees on the Users page and next to your name.'))+'</div>'
    +'<div class="pf-prev"><div class="pf-av" id="muAv"></div><div><b id="muPrevName"></b><small class="sub">@'+esc(u)+'</small></div></div>'
    +'<label class="fl">'+esc(T('Display name'))+'</label><input id="muName" maxlength="28" value="'+esc(pr.displayName||'')+'" placeholder="'+esc(u)+'">'
    +'<label class="fl">'+esc(T('About you'))+'</label><textarea id="muBio" maxlength="180" placeholder="'+esc(T('one line about you'))+'">'+esc(pr.bio||'')+'</textarea>'
    +'<label class="fl">'+esc(T('Avatar emoji'))+'</label><div class="emoji-pick" id="muEmoji"></div>'
    +'<label class="fl">'+esc(T('Profile picture'))+'</label><input id="muFile" type="file" accept="image/*">'
    +'<button class="btn ghost sm" id="muDrop" style="margin-top:8px;'+(st.pic?'':'display:none')+'">'+esc(T('Remove my picture'))+'</button>'
    +'<label class="fl">'+esc(T('Favourite colour'))+'</label><input id="muColor" type="color" value="'+esc(pr.color||'#5b46c9')+'" style="height:40px;padding:3px">'
    +'<div class="err" id="muErr"></div><button class="btn block" id="muSave" style="margin-top:14px">'+esc(T('Save my profile'))+'</button>';
  function prev(){var a=$('muAv');if(!a)return;if(st.pic)a.innerHTML='<img src="'+esc(st.pic)+'" alt="">';else a.textContent=st.emoji||(W.initials?W.initials(u):u.slice(0,2).toUpperCase());
    $('muPrevName').textContent=$('muName').value||u;$('muDrop').style.display=st.pic?'':'none';}
  var ep=$('muEmoji');
  (W.PF_EMOJIS||['🧠','📐','🧮','🚀','🌟','🔥','🎯','🐱']).forEach(function(e){
    var b=D.createElement('button');b.className='em'+(e===st.emoji?' on':'');b.textContent=e;b.type='button';
    b.onclick=function(){st.emoji=st.emoji===e?'':e;ep.querySelectorAll('.em').forEach(function(n){n.classList.remove('on');});if(st.emoji)b.classList.add('on');prev();};
    ep.appendChild(b);
  });
  $('muName').oninput=prev;
  $('muFile').onchange=function(){var f=this.files&&this.files[0];if(!f)return;$('muErr').textContent=T('Shrinking your picture…');
    W.shrinkImage(f,256,function(d){if(!d){$('muErr').textContent=T('That image would not load. Try another one.');return;}st.pic=d;$('muErr').textContent='';prev();});};
  $('muDrop').onclick=function(){st.pic='';prev();toast(T('Picture removed — hit save'));};
  $('muSave').onclick=function(){
    var b=this;busy(b,true,T('Saving…'));
    patch('/profiles/'+enc(u),{displayName:($('muName').value||'').trim()||u,bio:($('muBio').value||'').trim(),emoji:st.emoji||null,profileImage:st.pic||null,color:$('muColor').value||null,updatedAt:Date.now()})
      .then(function(){busy(b,false,T('Save my profile'));toast(T('Profile saved'),'ok');try{W.loadAvatar();}catch(e){}try{W.USERS_CACHE=null;}catch(e){}})
      ['catch'](function(){busy(b,false,T('Save my profile'));$('muErr').textContent=T('Could not save. Check your connection and try again.');});
  };
  prev();
}
function drawAccount(u,m,staff,kid){
  var box=$('muAccount');var em=m.email||'',ver=!!m.emailVerified;
  box.innerHTML='<h3 class="mxa-h">🔐 '+esc(T('Account'))+'</h3>'
    +'<div class="mxa-kv"><span>'+esc(T('Username'))+'</span><b>@'+esc(u)+'</b></div>'
    +'<div class="mxa-kv"><span>'+esc(T('Email'))+'</span><b id="muEm">'+(em?esc(maskEmail(em)):'<i>'+esc(T('not connected'))+'</i>')+'</b>'
    +(em&&!m.parent?'<button class="mxa-mini" id="muEmShow">'+esc(T('Show'))+'</button>':'')+'<span class="mxa-chip '+(ver?'ok':'no')+'">'+esc(T(ver?'Verified':'Not verified'))+'</span></div>'
    +(em&&ver&&!(m.student||kid||m.parent)?'<div class="mxa-kv"><span>'+esc(T('Backup email'))+'</span><b>'+(mail2(m)?esc(maskEmail(mail2(m))):'<i>'+esc(T('not connected'))+'</i>')+'</b>'
      +'<button class="mxa-mini" id="muBe">'+esc(T(mail2(m)?'Change':'Add'))+'</button>'+(mail2(m)?'<button class="mxa-mini" id="muBeX">'+esc(T('Remove'))+'</button>':'')+'</div>'
      +'<p class="mxa-note">'+esc(T('For sign-in and password reset codes when you cannot open your main email.'))+'</p>':'')
    +(m.parent?'<p class="mxa-note">'+esc(T('Your parent made this account. Password reset codes go to your parent’s email.'))+'</p>'
      :'<p class="mxa-note">🔒 '+esc(T('Only you can see your email. It is never shown on your profile.'))+'</p>')
    +'<div class="mxa-btns">'+(m.parent?'':'<button class="btn" id="muChEm">✉️ '+esc(T(em?'Change email':'Connect email'))+'</button>')
    +'<button class="btn" id="muChPw">🔑 '+esc(T('Change password'))+'</button>'
    +'<button class="btn ghost" id="muForgot">'+esc(T('Forgot password?'))+'</button></div>'
    +(m.student||kid||m.parent?'':tfSection(u,m,staff)+kidsSection(m))
    +'<h3 class="mxa-h" style="margin-top:22px">🚪 '+esc(T('Sign out'))+'</h3>'
    +'<div class="mxa-btns"><button class="btn ghost" id="muOut">'+esc(T('Sign out'))+'</button><button class="btn ghost" id="muOutAll">'+esc(T('Sign out of all devices'))+'</button></div>';
  if($('muEmShow'))$('muEmShow').onclick=function(){var s=this.textContent===T('Show');$('muEm').textContent=s?em:maskEmail(em);this.textContent=T(s?'Hide':'Show');};
  if($('muChEm'))$('muChEm').onclick=function(){dlgEmail(u,em);};
  if($('muKid'))$('muKid').onclick=function(){dlgKid(u,em);};
  $('muChPw').onclick=function(){dlgPassword(u);};
  $('muForgot').onclick=function(){dlgForgot(u,em);};
  if($('muTf'))$('muTf').onclick=function(){if(m.twoFactor&&m.twoFactor.on===true)dlgTfOff(u,m);else dlgTfOn(u,m);};
  if($('muTfA'))$('muTfA').onclick=function(){if(m.twoFactor&&m.twoFactor.totp)dlgAppOff(u,m);else dlgAppOn(u,m);};
  if($('muBe'))$('muBe').onclick=function(){dlgBackup(u,em);};
  if($('muBeX'))$('muBeX').onclick=function(){dlgBackupOff(u);};
  $('muOut').onclick=function(){try{W.doSignOut();}catch(e){}};
  $('muOutAll').onclick=function(){try{W.doSignOutAll();}catch(e){}};
}
function drawMail(){
  var box=$('muMail');var c=CFG||{};
  if(!box)return;   /* MAT-35: the tab was closed while the settings were saving */
  box.innerHTML='<h3 class="mxa-h">📮 '+esc(T('Email sending (owner)'))+' <span class="mxa-chip '+(emailReady()?'ok':'no')+'">'+esc(T(emailReady()?'On':'Off'))+'</span></h3>'
    +'<p class="mxa-note">'+esc(T('Codes are emailed through a free EmailJS account. Paste its Service ID, Template ID and Public key. Until this is set, nobody is asked to verify.'))+'</p>'
    +'<div class="mxa-3"><div><label class="fl">Service ID</label><input id="mjS" value="'+esc(c.serviceId||'')+'" placeholder="service_xxxxxxx"></div>'
    +'<div><label class="fl">Template ID</label><input id="mjT" value="'+esc(c.templateId||'')+'" placeholder="template_xxxxxxx"></div>'
    +'<div><label class="fl">Public key</label><input id="mjK" value="'+esc(c.publicKey||'')+'" placeholder="xxxxxxxxxxxxxxx"></div></div>'
    +'<div class="mxa-btns" style="margin-top:12px"><button class="btn" id="mjSave">'+esc(T('Save'))+'</button><button class="btn ghost" id="mjTest">'+esc(T('Send me a test email'))+'</button></div><div class="err" id="mjErr"></div>';
  $('mjSave').onclick=function(){
    var v={serviceId:$('mjS').value.trim(),templateId:$('mjT').value.trim(),publicKey:$('mjK').value.trim(),updatedAt:Date.now(),by:me()};
    put('/config/emailjs',v).then(function(){return loadCfg(true);}).then(function(){toast(T('Saved'),'ok');drawMail();})['catch'](function(){if($('mjErr'))$('mjErr').textContent=T('Could not save. Check your connection and try again.');});
  };
  $('mjTest').onclick=async function(){
    var b=this;$('mjErr').textContent='';busy(b,true,T('Sending…'));
    try{var m=await get('/members/'+enc(me()))||{};if(!m.email)throw new Error('noemail');await sendMail(m.email,me(),newCode(),'test');toast(T('Test email sent to')+' '+maskEmail(m.email),'ok');}
    catch(x){if($('mjErr'))$('mjErr').textContent=String(x.message)==='noemail'?T('Connect your own email first (Account → Connect email).'):sendErr(x)+' '+String(x.message||'').slice(0,140);}
    busy(b,false,T('Send me a test email'));
  };
}

/* ---------- My User dialogs (reuse the app modal) ---------- */
function dlg(html){var mc=$('modalCard');mc.innerHTML='<button class="modal-x" id="mX">×</button>'+html;$('modal').classList.add('open');$('mX').onclick=function(){W.closeModal();};}
function refreshMe(){try{var t=W.activeTab&&W.activeTab();if(t&&t.kind==='myuser')W.renderContent();}catch(e){}}
function dlgEmail(u,cur){
  dlg('<h2>✉️ '+esc(T(cur?'Change email':'Connect email'))+'</h2><div class="mh-sub">'+esc(T('We will send a code to the new email to make sure it is yours.'))+'</div>'
    +(cur?'<label class="fl">'+esc(T('Current password'))+'</label><input id="deP" type="password" autocomplete="current-password">':'')
    +'<label class="fl">'+esc(T('New email'))+'</label><input id="deE" type="email" autocomplete="email" placeholder="you@example.com">'
    +'<div class="err" id="deErr"></div><button class="btn block" id="deGo" style="margin-top:14px">'+esc(T('Send code'))+'</button>');
  $('deGo').onclick=async function(){
    var b=this,er=$('deErr');er.textContent='';var em=normE($('deE').value);
    if(!validEmail(em)){er.textContent=T('Enter a real email address.');return;}
    if(cur&&normE(cur)===em){er.textContent=T('That is already your email.');return;}
    busy(b,true,T('Sending…'));
    try{
      if(cur&&!(await passOk(u,$('deP').value))){er.textContent=T('Wrong password.');busy(b,false,T('Send code'));return;}
      await issueCode(u,'change',em,{email:em});
      dlg('<h2>📬 '+esc(T('Check your email'))+'</h2><div class="mh-sub">'+esc(T('We sent an 8-character code to'))+' <b>'+esc(maskEmail(em))+'</b>.</div>'
        +'<label class="fl">'+esc(T('Code'))+'</label>'+codeInput('deC')+'<div class="err" id="deErr2"></div>'
        +'<button class="btn block" id="deOk" style="margin-top:14px">'+esc(T('Confirm new email'))+'</button>');
      $('deOk').onclick=async function(){
        var b2=this,e2=$('deErr2');e2.textContent='';busy(b2,true,T('Checking…'));
        try{var r=await checkCode(u,'change',$('deC').value);
          if(!r.ok){e2.textContent=codeErr(r);busy(b2,false,T('Confirm new email'));return;}
          await attachEmail(u,r.rec.email||em);W.closeModal();toast(T('Email changed ✓'),'ok');refreshMe();
        }catch(x){e2.textContent=T('Something went wrong. Check your connection and try again.');busy(b2,false,T('Confirm new email'));}
      };
    }catch(x){er.textContent=sendErr(x);busy(b,false,T('Send code'));}
  };
}
/* asks for the current password, then goes on */
function askPass(title,next){
  dlg('<h2>'+esc(T(title))+'</h2><label class="fl">'+esc(T('Current password'))+'</label><input id="tfP" type="password" autocomplete="current-password">'
    +'<div class="err" id="tfErr0"></div><button class="btn block" id="tfNext" style="margin-top:14px">'+esc(T('Continue'))+'</button>');
  onEnter(['tfP'],'tfNext');
  $('tfNext').onclick=async function(){
    var b=this,er=$('tfErr0');er.textContent='';busy(b,true,T('Checking…'));
    try{if(!(await passOk(me(),$('tfP').value))){er.textContent=T('Wrong password.');busy(b,false,T('Continue'));return;}await next();}
    catch(x){if(er)er.textContent=T('Something went wrong. Check your connection and try again.');busy(b,false,T('Continue'));}
  };
}
function dlgBackup(u,main){
  askPass('Backup email',function(){
    dlg('<h2>✉️ '+esc(T('Backup email'))+'</h2><div class="mh-sub">'+esc(T('We will send a code to the new email to make sure it is yours.'))+'</div>'
      +'<label class="fl">'+esc(T('Backup email'))+'</label><input id="dbE" type="email" autocomplete="email" placeholder="you@example.com">'
      +'<div class="err" id="dbErr"></div><button class="btn block" id="dbGo" style="margin-top:14px">'+esc(T('Send code'))+'</button>');
    onEnter(['dbE'],'dbGo');
    $('dbGo').onclick=async function(){
      var b=this,er=$('dbErr'),em=normE($('dbE').value);er.textContent='';
      if(!validEmail(em)){er.textContent=T('Enter a real email address.');return;}
      if(em===normE(main)){er.textContent=T('That is already your email.');return;}
      busy(b,true,T('Sending…'));
      try{await issueCode(u,'alias',em,{email:em});}catch(x){er.textContent=sendErr(x);busy(b,false,T('Send code'));return;}
      dlg('<h2>📬 '+esc(T('Check your email'))+'</h2><div class="mh-sub">'+esc(T('We sent an 8-character code to'))+' <b>'+esc(maskEmail(em))+'</b>.</div>'
        +'<label class="fl">'+esc(T('Code'))+'</label>'+codeInput('dbC')+'<div class="err" id="dbErr2"></div><button class="btn block" id="dbOk" style="margin-top:14px">'+esc(T('Verify'))+'</button>');
      onEnter(['dbC'],'dbOk');
      $('dbOk').onclick=async function(){
        var b2=this,e2=$('dbErr2');e2.textContent='';busy(b2,true,T('Checking…'));
        try{var r=await checkCode(u,'alias',$('dbC').value);
          if(!r.ok){e2.textContent=codeErr(r);busy(b2,false,T('Verify'));return;}
          await attachBackup(u,r.rec.email||em);W.closeModal();toast(T('Backup email saved'),'ok');refreshMe();
        }catch(x){e2.textContent=T('Something went wrong. Check your connection and try again.');busy(b2,false,T('Verify'));}
      };
    };
  });
}
function dlgBackupOff(u){
  askPass('Remove backup email',async function(){
    var old=mail2(await get('/members/'+enc(u)));
    await patch('/members/'+enc(u),{email2:null});if(old)await unlinkEmail(u,old);
    W.closeModal();toast(T('Backup email removed'),'ok');refreshMe();
  });
}
/* ---------- 1.3.1: a parent makes an account for a child, without an email for the child ----------
   The child signs in with a username and a password. The parent's own checked email is on the account, so reset
   codes go to the parent and every app and the website already know the account. Who the parent is stays private:
   only in /members/<child>/parent and /members/<parent>/kids. */
var KIDS_MAX=10;
function kidsSection(m){
  var ks=Object.keys(m.kids||{});
  return '<h3 class="mxa-h" style="margin-top:22px">'+esc(T('My children'))+'</h3>'
    +'<p class="mxa-note">'+esc(T('Parents can make an account for a child. The child needs no email, only a username and a password.'))+'</p>'
    +ks.map(function(k){return '<div class="mxa-kv"><span>'+esc(T('Child'))+'</span><b>@'+esc(k)+'</b></div>';}).join('')
    +(ks.length>=KIDS_MAX?'':m.email&&m.emailVerified?'<div class="mxa-btns"><button class="btn" id="muKid">'+esc(T('Add a child'))+'</button></div>'
      :'<p class="mxa-note">'+esc(T('Verify your own email first.'))+'</p>');
}
/* write with the new account's own token: only a member may write their own record */
function putAs(tok,path,d){
  if(typeof W.mxCryptXform==='function')d=W.mxCryptXform(base(),path,d,'enc');
  return fetch(base()+path+'.json?auth='+enc(tok),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(function(r){if(!r.ok)throw new Error('db '+r.status);});
}
async function makeKid(u,em,k,p){
  if(!k||k.length<2)return 'short';
  if(k.length>24)return 'long';
  if(!p||p.length<6)return 'shortpass';
  if(W.mxReservedName(k))return 'reserved';
  if(await W.mxNameTaken(k))return 'taken';
  var a=W.mxAuth&&W.mxAuth.on?await W.mxAuth.createFor(k,p):{r:'off'};
  if(a.r==='weak')return 'shortpass';
  if(a.r!=='ok')return a.r==='taken'?'taken':'offline';
  var now=Date.now(),rec=await passFields(k,p,{joinedAt:now,testUser:true,parent:u,parentOkAt:now,email:em,emailVerified:true,emailVerifiedAt:now});
  try{await putAs(a.tok,'/members/'+enc(k),rec);}catch(e){await putAs(a.tok,'/members/'+enc(k),rec);}   /* the name is ours now, so try twice */
  try{await putAs(a.tok,'/directory/'+enc(k),{joinedAt:now,testUser:true});}catch(e){}
  try{await putAs(a.tok,'/profiles/'+enc(k),{displayName:k,bio:'',updatedAt:now});}catch(e){}
  try{await putAs(a.tok,'/emailAccounts/'+await emailKey(em)+'/'+enc(k),true);}catch(e){}   /* only for signing in with the email */
  var v={};v[k]=true;try{await patch('/members/'+enc(u)+'/kids',v);}catch(e){}
  return 'ok';
}
function dlgKid(u,em){
  dlg('<h2>'+esc(T('Add a child'))+'</h2><p class="mxa-note">'+esc(T('Pick a username that is not your child’s real name. Write the password down: your child signs in with both.'))+'</p>'
    +'<label class="fl" for="dkU">'+esc(T('Username'))+'</label><input id="dkU" type="text" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false">'
    +'<label class="fl" for="dkP">'+esc(T('Password'))+'</label><input id="dkP" type="password" autocomplete="new-password">'
    +'<label class="fl" for="dkP2">'+esc(T('Repeat the password'))+'</label><input id="dkP2" type="password" autocomplete="new-password">'
    +'<label style="display:flex;gap:10px;align-items:flex-start;margin-top:14px;line-height:1.45"><input id="dkOk" type="checkbox" style="width:22px;height:22px;flex:none"><span>'+esc(T('I am the parent or guardian. My child may use the online parts of Matix, like chat, and I agree to the Terms of Use and Privacy Policy for my child.'))+'</span></label>'
    +'<div class="err" id="dkErr" role="alert"></div><button class="btn block" id="dkGo" style="margin-top:14px">'+esc(T('Create account'))+'</button>');
  $('dkGo').onclick=async function(){
    var b=this,er=$('dkErr'),k=$('dkU').value.toLowerCase().replace(/[^a-z0-9_]/g,''),p=$('dkP').value;er.textContent='';
    if(p!==$('dkP2').value){er.textContent=T('The two passwords are different.');return;}
    if(!$('dkOk').checked){er.textContent=T('Please tick the box first.');return;}
    busy(b,true,T('Saving…'));var r='offline';
    try{r=await makeKid(u,em,k,p);}catch(e){}
    if(r==='ok'){W.closeModal();refreshMe();W.customAlert(T('The account is ready. Your child signs in with this username:')+' '+k,null,{icon:'✓'});return;}
    er.textContent=T({short:'Username needs at least 2 English letters or numbers (a-z, 0-9, _).',shortpass:'Password too short (min 6).',reserved:'That username is reserved.',long:'Username can be up to 24 letters.',taken:'That username is already taken.',offline:'Could not create the account. Check your connection and try again.'}[r]);
    busy(b,false,T('Create account'));
  };
}
function dlgPassword(u){
  dlg('<h2>🔑 '+esc(T('Change password'))+'</h2>'
    +'<label class="fl">'+esc(T('Current password'))+'</label><input id="dpO" type="password" autocomplete="current-password">'
    +'<label class="fl">'+esc(T('New password'))+'</label><input id="dpN" type="password" autocomplete="new-password">'
    +'<label class="fl">'+esc(T('Repeat new password'))+'</label><input id="dpN2" type="password" autocomplete="new-password">'
    +'<div class="err" id="dpErr"></div><button class="btn block" id="dpGo" style="margin-top:14px">'+esc(T('Change password'))+'</button>');
  $('dpGo').onclick=async function(){
    var b=this,er=$('dpErr');er.textContent='';var n1=$('dpN').value,n2=$('dpN2').value;
    if(!n1||n1.length<6){er.textContent=T('Password too short (min 6).');return;}
    if(n1!==n2){er.textContent=T('The two passwords are different.');return;}
    busy(b,true,T('Saving…'));
    try{
      if(!(await passOk(u,$('dpO').value))){er.textContent=T('Wrong password.');busy(b,false,T('Change password'));return;}
      await setPassword(u,n1);W.closeModal();toast(T('Password changed ✓ Other devices were signed out.'),'ok');
    }catch(x){er.textContent=T('Something went wrong. Check your connection and try again.');busy(b,false,T('Change password'));}
  };
}
async function setPassword(u,p){
  var rev=Date.now();
  if(W.mxAuth&&W.mxAuth.on){try{await W.mxAuth.changePassword(u,p);}catch(e){}}
  await patch('/members/'+enc(u),await passFields(u,p,{passwordChangedAt:rev,sessionRev:rev}));
  try{W.setLocalSessionRev(u,rev);}catch(e){}
  try{if(W.mxChatPass)W.mxChatPass(u,p)['catch'](function(){});}catch(e){}   /* MAT-40: chats stay locked with the new password */
}
function dlgForgot(u,em){
  if(!em){W.customAlert(T('Connect an email first — the reset code is sent there.'),null,{icon:'✉️'});return;}
  (W.mxReset?W.mxReset.start(u,normE(em)):Promise.resolve({err:'off'})).then(function(r){
    if(!r.ok){W.customAlert(resetErr(r),null,{icon:'📡'});return;}
    dlg('<h2>🔑 '+esc(T('Reset your password'))+'</h2>'+resetCodeHtml(em).replace(/<div class="mxa-ic">.*?<\/div><h2>.*?<\/h2>/,''));
    wireResetCode(u,normE(em),function(rev){try{W.setLocalSessionRev(u,rev);}catch(e){}W.closeModal();toast(T('Password changed ✓ Other devices were signed out.'),'ok');});
  });
}

/* =====================================================================
   TWO-STEP SIGN-IN (MAT-33), opt-in, off by default
   /members/<u>/twoFactor = {on:true, since, backup:[{salt,h}], totp:{s,at,last,fails,failAt}}   (always PATCHed, never the whole member)
   - totp: an authenticator app (js/matix-totp.js), s = its scrambled key. With it the app code is asked first and no email
     is sent unless the member asks for one; it also works while email sending is off.
   - signing in: after the password and the ban check, a code is emailed (purpose "signin"), or a backup code is used.
     A right code is remembered on this device for 30 days (tied to "since", so turning it off and on asks again).
   - email sending off (/config/emailjs empty): nobody can turn it on, and members who have it are let in with a warning.
   Limits while the database is open (MAT-15): store apps 1.2.4 / 1.2.5 don't ask for the code, and anyone who can
   write to the database can remove the field. See FIREBASE_LOCKDOWN_PLAN.md.
   ===================================================================== */
var TF_DAYS=30,TF_CODES=8;
function tfKey(u){return 'mx_2fa_ok_'+u;}
function tfRemember(u,since){lsSet(tfKey(u),JSON.stringify({until:Date.now()+TF_DAYS*86400000,since:since||0}));}
function tfRemembered(u,tf){
  try{var v=JSON.parse(lsGet(tfKey(u))||'null');return !!v&&v.since===(tf.since||0)&&v.until>Date.now()&&v.until<=Date.now()+TF_DAYS*86400000;}catch(e){return false;}
}
function tfLeft(tf){var b=tf&&tf.backup;return b?Object.keys(b).filter(function(k){return b[k];}).length:0;}
async function tfMakeBackup(u){
  var codes=[],list=[];
  for(var i=0;i<TF_CODES;i++){
    var c=newCode(),salt=hex(crypto.getRandomValues(new Uint8Array(16)));
    codes.push(c);list.push({salt:salt,h:await codeHash2(normCode(c),u,'backup',salt)});
  }
  return {codes:codes,list:list};
}
/* a backup code works once. Wrong tries count on the same record as the emailed code (max MAX_TRIES). */
var TF_FAILS=0;
async function tfUseBackup(u,code){
  var cp='/authCodes/'+enc(u),bp='/members/'+enc(u)+'/twoFactor/backup';
  var rec=await get(cp);if(rec&&rec.purpose!=='signin')rec=null;
  if(TF_FAILS>=MAX_TRIES||(rec&&(rec.tries||0)>=MAX_TRIES))return {err:'locked'};
  var k=normCode(code),b=await get(bp)||{},hit=null;
  if(k.length===CODE_LEN)for(var i in b){if(b[i]&&b[i].salt&&await codeHash2(k,u,'backup',b[i].salt)===b[i].h){hit=i;break;}}
  if(hit===null){
    TF_FAILS++;
    if(rec)await patch(cp,{tries:(rec.tries||0)+1});
    return {err:'wrong',left:MAX_TRIES-Math.max(TF_FAILS,rec?(rec.tries||0)+1:0)};
  }
  await put(bp+'/'+hit,null);
  if(rec){try{await del(cp);}catch(e){}}
  return {ok:true,left:tfLeft({backup:b})-1};
}
/* a 6-digit code from the authenticator app. A code works once; 5 wrong ones = wait 15 minutes (or use another way). */
async function tfUseApp(u,code){
  var p='/members/'+enc(u)+'/twoFactor/totp',t=await get(p);if(!t||!t.s)return {err:'none'};
  var n=t.failAt&&Date.now()-t.failAt<CODE_MIN*60000?t.fails||0:0;
  if(n>=MAX_TRIES)return {err:'applocked'};
  var step=await W.mxTotp.check(W.mxDec?W.mxDec(t.s):t.s,code,t.last);
  if(!step){await patch(p,{fails:n+1,failAt:Date.now()});return {err:'wrong',left:MAX_TRIES-n-1};}
  await patch(p,{last:step,fails:null,failAt:null});return {ok:true};
}
/* which ways this member has: {app, to:[emails], backup} */
function tfWays(m,withBackup){
  var tf=m.twoFactor||{},to=[];
  if(emailReady()){if(m.email&&(m.emailVerified||!tf.totp))to.push(normE(m.email));if(mail2(m))to.push(mail2(m));}
  return {app:!!tf.totp,to:to,backup:withBackup};
}
/* the code form, shared by the sign-in screen and the My User dialogs */
function tfForm(go){
  return '<p class="mxa-sub" id="tfSub">'+esc(T('Sending…'))+'</p>'
    +'<div class="mxa-fld"><label for="tfCode" id="tfLab">'+esc(T('Code'))+'</label>'+codeInput('tfCode')+'</div>'
    +'<button class="mxa-btn" id="tfGo">'+esc(T(go))+'</button><div class="mxa-err" id="tfErr" role="alert"></div>'
    +'<div class="mxa-row" id="tfAlt" style="flex-wrap:wrap"></div>';
}
function tfWire(u,o,go,onOk){
  var way=o.app?'app':'mail',to=o.to[0]||'',sent='';
  function link(id,txt,fn){
    var b=D.createElement('button');b.type='button';b.className='mxa-link';b.id=id;b.textContent=T(txt);
    b.onclick=function(){$('tfErr').textContent='';$('tfCode').value='';fn();};$('tfAlt').appendChild(b);
  }
  function go2(w){way=w;paint();try{$('tfCode').focus();}catch(e){}}
  function mailTo(a){to=a;way='mail';if(sent===a)go2('mail');else send(true);}
  function paint(){
    if(!$('tfSub'))return;
    $('tfSub').innerHTML=way==='app'?esc(T('Type the 6-digit code your authenticator app shows for Matix.'))
      :way==='bk'?esc(T('Type one of the 8 backup codes you saved. Each one works once.'))
      :sent===to&&to?esc(T('We emailed a code to'))+' <b>'+esc(maskEmail(to))+'</b>. '+esc(T('It works for 15 minutes.')):esc(T('We could not email a code. Try again, or use a backup code.'));
    $('tfLab').textContent=T(way==='bk'?'Backup code':'Code');
    $('tfCode').placeholder=way==='app'?'123456':'ABCD-EFGH';$('tfCode').inputMode=way==='app'?'numeric':'text';
    $('tfAlt').innerHTML='';
    if(way==='mail'&&to)link('tfResend','Send a new code',function(){send(false);});
    if(o.app&&way!=='app')link('tfApp','Use your authenticator app',function(){go2('app');});
    if(o.to[0]&&(way!=='mail'||to!==o.to[0]))link('tfMail',o.app?'Email me a code':'Use the emailed code',function(){mailTo(o.to[0]);});
    if(o.to[1]&&(way!=='mail'||to!==o.to[1]))link('tfMail2','Send it to my backup email',function(){mailTo(o.to[1]);});
    if(o.backup&&way!=='bk')link('tfBk','Use a backup code',function(){go2('bk');});
  }
  async function send(first){
    if(!to){paint();return;}
    var a=to;if($('tfSub'))$('tfSub').textContent=T('Sending…');
    try{await issueCode(u,'signin',a,{email:a});sent=a;TF_FAILS=0;paint();if(!first)toast(T('New code sent'),'ok');}
    catch(x){
      /* asked again within 45 seconds: the code from before still works */
      if(first&&String(x&&x.message).indexOf('wait:')===0){sent=a;paint();return;}
      paint();if($('tfErr'))$('tfErr').textContent=sendErr(x);
    }
  }
  onEnter(['tfCode'],'tfGo');
  setTimeout(function(){try{$('tfCode').focus();}catch(e){}},150);
  $('tfGo').onclick=async function(){
    var b=this,er=$('tfErr'),v=$('tfCode').value,w=way;er.textContent='';if(!v)return;
    busy(b,true,T('Checking…'));
    try{
      var r=w==='app'?await tfUseApp(u,v):w==='bk'?await tfUseBackup(u,v):await checkCode(u,'signin',v);
      if(r.ok){TF_FAILS=0;await onOk(w==='bk'?r.left:null);return;}
      er.textContent=r.err==='applocked'?T('Too many wrong tries. Wait 15 minutes, or use another way.'):codeErr(r);
    }catch(x){er.textContent=T('Something went wrong. Check your connection and try again.');}
    busy(b,false,T(go));
  };
  if(way==='mail')send(true);else paint();
}
/* called by doSignIn (app.html) after the password and the ban check: true = go on, false = went back.
   A failed read rejects (the sign-in screen says "check your connection"): it never lets anyone skip the code. */
async function tfGate(u){
  var m=await get('/members/'+enc(u))||{},tf=m.twoFactor;
  if(!tf||tf.on!==true||tfRemembered(u,tf))return true;
  await loadCfg(true,true);
  if(!emailReady()&&!tf.totp){toast(T('Two-step sign-in is on, but Matix cannot send emails right now. You were let in with your password only.'),'err');return true;}
  return new Promise(function(res){
    showGateCard('<div class="mxa-ic">🛡️</div><h2>'+esc(T('Two-step sign-in'))+'</h2>'+tfForm('Sign in')
      +'<p class="mxa-sub">'+esc(T('None of these work for you? Ask the owner to turn two-step sign-in off.'))+'</p>'
      +'<button class="mxa-link" id="tfBack">← '+esc(T('Back to sign in'))+'</button>');
    $('tfBack').onclick=function(){W.mx2fa.back=true;showMainCard();res(false);};
    tfWire(u,tfWays(m,true),'Sign in',function(left){
      tfRemember(u,tf.since);showMainCard();
      if(left!==null)toast(T('Backup codes left:')+' '+left,left<3?'err':'ok');
      res(true);
    });
  });
}
W.mx2fa={gate:tfGate,back:false};

/* My User → Two-step sign-in. Student accounts made by a teacher don't get it. */
function tfSection(u,m,staff){
  var tf=m.twoFactor,on=!!(tf&&tf.on===true),app=on&&!!tf.totp,why='';
  if(!on){if(!m.email||!m.emailVerified)why='For email codes, connect and verify an email first.';else if(!emailReady())why='Email sending is off right now, so email codes cannot be turned on.';}
  /* the app can be removed only when email codes are left to use */
  var canApp=!on||!app||(m.email&&m.emailVerified&&emailReady());
  return '<h3 class="mxa-h" style="margin-top:22px">🛡️ '+esc(T('Two-step sign-in'))+' <span class="mxa-chip '+(on?'ok':'no')+'">'+esc(T(on?'On':'Off'))+'</span></h3>'
    +'<p class="mxa-note">'+esc(T('Asks for a code from your email or an authenticator app when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.'))+'</p>'
    +(on?'<div class="mxa-kv"><span>'+esc(T('Authenticator app'))+'</span><span class="mxa-chip '+(app?'ok':'no')+'">'+esc(T(app?'On':'Off'))+'</span></div>'
      +'<p class="mxa-note">'+esc(T('Backup codes left:'))+' <b>'+tfLeft(tf)+'</b>. '+esc(T('For new backup codes, turn it off and on again.'))+'</p>'
      :staff?'<p class="mxa-note">⭐ '+esc(T('You look after other people’s accounts, so we suggest turning this on.'))+'</p>':'')
    +(why?'<p class="mxa-note">'+esc(T(why))+'</p>':'')
    +'<div class="mxa-btns">'+(canApp?'<button class="btn'+(on?' ghost':'')+'" id="muTfA">📱 '+esc(T(!on?'Use an authenticator app':app?'Remove the authenticator app':'Add an authenticator app'))+'</button>':'')
    +'<button class="btn ghost" id="muTf"'+(why?' disabled':'')+'>'+(on?'':'✉️ ')+esc(T(on?'Turn off':'Use email codes'))+'</button></div>';
}
/* saves twoFactor (extra = the authenticator app, if that is how it was turned on) and shows the backup codes once */
async function tfStart(u,extra){
  var b=await tfMakeBackup(u),since=Date.now(),tf={on:true,since:since,backup:b.list};
  if(extra)tf.totp=extra;
  await patch('/members/'+enc(u),{twoFactor:tf});
  tfRemember(u,since);
  dlg('<h2>🛡️ '+esc(T('Two-step sign-in is on'))+'</h2><div class="mh-sub">'+esc(T('Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot get a code.'))+'</div>'
    +'<pre id="tfCodes" style="font:700 1.05rem/1.9 ui-monospace,monospace;text-align:center;user-select:all;-webkit-user-select:all;margin:14px 0">'+b.codes.map(esc).join('\n')+'</pre>'
    +'<div class="mxa-btns"><button class="btn ghost" id="tfCopy">📋 '+esc(T('Copy'))+'</button><button class="btn" id="tfDone">'+esc(T('I saved them'))+'</button></div>');
  $('tfCopy').onclick=function(){copyText(b.codes.join('\n'),$('tfCodes'));};
  $('tfDone').onclick=function(){W.closeModal();refreshMe();};
  refreshMe();
}
function copyText(t,node){
  function old(){try{var s=W.getSelection(),r=D.createRange();r.selectNodeContents(node);s.removeAllRanges();s.addRange(r);if(D.execCommand('copy'))toast(T('Copied'),'ok');}catch(e){}}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){toast(T('Copied'),'ok');},old);else old();
}
function dlgTfOn(u,m){
  dlg('<h2>🛡️ '+esc(T('Turn on two-step sign-in'))+'</h2>'+tfForm('Turn on'));
  tfWire(u,{app:false,to:[normE(m.email)],backup:false},'Turn on',function(){return tfStart(u,null);});
}
/* password → QR code and setup key → a code from the app */
function dlgAppOn(u,m){
  askPass('Authenticator app',function(){
    var s=W.mxTotp.newSecret();
    dlg('<h2>📱 '+esc(T('Authenticator app'))+'</h2><div class="mh-sub">'+esc(T('Open any authenticator app or browser extension and scan this code.'))+'</div>'
      +'<div id="tfQr" style="width:190px;height:190px;margin:14px auto;background:#fff;border-radius:12px;overflow:hidden"></div>'
      +'<div class="mh-sub">'+esc(T('Cannot scan it? Type this setup key in the app instead:'))+'</div>'
      +'<pre id="tfKey" style="font:700 .95rem/1.7 ui-monospace,monospace;text-align:center;white-space:pre-wrap;user-select:all;-webkit-user-select:all;margin:8px 0">'+esc(W.mxTotp.pretty(s))+'</pre>'
      +'<div class="mxa-btns" style="justify-content:center"><button class="btn ghost" id="tfKeyCopy">📋 '+esc(T('Copy setup key'))+'</button></div>'
      +'<label class="fl">'+esc(T('6-digit code from the app'))+'</label><input id="tfA" class="mxa-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456">'
      +'<div class="err" id="tfAErr" role="alert"></div><button class="btn block" id="tfAGo" style="margin-top:14px">'+esc(T('Turn on'))+'</button>');
    W.mxTotp.qr($('tfQr'),W.mxTotp.uri(u,s));
    $('tfKeyCopy').onclick=function(){copyText(s,$('tfKey'));};
    onEnter(['tfA'],'tfAGo');
    $('tfAGo').onclick=async function(){
      var b=this,er=$('tfAErr');er.textContent='';busy(b,true,T('Checking…'));
      try{
        var step=await W.mxTotp.check(s,$('tfA').value,0);
        if(!step){er.textContent=T('That code is not right. Check that the clock on your phone is set to automatic, then type the newest code.');busy(b,false,T('Turn on'));return;}
        var rec={s:W.mxEnc?W.mxEnc(s):s,at:Date.now(),last:step};
        if(m.twoFactor&&m.twoFactor.on===true){await patch('/members/'+enc(u)+'/twoFactor',{totp:rec});W.closeModal();toast(T('Authenticator app added'),'ok');refreshMe();}
        else await tfStart(u,rec);
      }catch(x){er.textContent=T('Something went wrong. Check your connection and try again.');busy(b,false,T('Turn on'));}
    };
  });
}
function dlgAppOff(u,m){
  askPass('Remove the authenticator app',function(){
    dlg('<h2>📱 '+esc(T('Remove the authenticator app'))+'</h2>'+tfForm('Remove'));
    tfWire(u,tfWays(m,true),'Remove',async function(){
      await patch('/members/'+enc(u)+'/twoFactor',{totp:null});
      W.closeModal();toast(T('Authenticator app removed'),'ok');refreshMe();
    });
  });
}
function dlgTfOff(u,m){
  askPass('Turn off two-step sign-in',function(){
    dlg('<h2>🛡️ '+esc(T('Turn off two-step sign-in'))+'</h2>'+tfForm('Turn off'));
    tfWire(u,tfWays(m,true),'Turn off',async function(){
      await patch('/members/'+enc(u),{twoFactor:null});
      try{localStorage.removeItem(tfKey(u));}catch(e){}
      W.closeModal();toast(T('Two-step sign-in is off'),'ok');refreshMe();
    });
  });
}

/* =====================================================================
   wiring
   ===================================================================== */
W.renderMyUser=renderMyUser;
W.mxaEmailCheck=emailCheck;
/* =====================================================================
   1.2.6 MOVE TO FIREBASE AUTH (MAT-22)
   - Members kept signed in from an older version have no Auth token on this device:
     they type their password once, and stay signed in as before.
   - Passwords under 6 characters: asked to choose a new one.
   While old apps are still allowed (/config/legacyOpen not false) both can wait ("Later",
   asked again the next day). Once the database is locked the password step cannot be skipped,
   because nothing loads without the token.
   ===================================================================== */
var AUTH_LATER='mx_auth_later_';
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function ssTake(k){try{var v=sessionStorage.getItem(k);sessionStorage.removeItem(k);return v;}catch(e){return null;}}
function authAsk(u,locked,done){
  lockShell('<div class="mxa-ic">🔐</div><h2>'+esc(T('Type your password once'))+'</h2>'
    +'<p class="mxa-sub">'+esc(T('Matix is making accounts safer. Type your password one time on this device, and you stay signed in as before.'))+'</p>'
    +fld('Password','auP','password','••••••••','current-password')
    +'<button class="mxa-btn" id="auGo">'+esc(T('Continue'))+'</button><div class="mxa-err" id="auErr"></div>'
    +'<div class="mxa-row"><button class="mxa-link" id="auForgot">'+esc(T('Forgot password?'))+'</button>'
    +(locked?'':'<button class="mxa-link" id="auLater">'+esc(T('Later'))+'</button>')+'</div>');
  onEnter(['auP'],'auGo');
  setTimeout(function(){try{$('auP').focus();}catch(e){}},150);
  function finish(){unlock();done();}
  if($('auLater'))$('auLater').onclick=function(){lsSet(AUTH_LATER+u,String(Date.now()));finish();};
  /* the reset screen lives on the sign-in page: sign out, and it opens there with the username filled in */
  $('auForgot').onclick=function(){try{sessionStorage.setItem('mx_open_forgot',u);}catch(e){}try{W.doSignOut();}catch(e){location.reload();}};
  $('auGo').onclick=async function(){
    var b=this,er=$('auErr'),p=$('auP').value;er.textContent='';if(!p)return;
    busy(b,true,T('Checking…'));
    var r='off';try{r=await W.mxAuth.signIn(u,p);}catch(e){}
    if(r==='ok'){try{if(W.mxChatPass)W.mxChatPass(u,p);}catch(e){}finish();return;}   /* 1.2.8: the same password also moves the chat keys to the account (no chat lock later) */
    if(r==='off'){er.textContent=T('Could not reach the server. Check your connection and try again.');busy(b,false,T('Continue'));return;}
    /* not moved to Firebase Auth yet: the old check still works while old apps are allowed */
    if(!locked&&await passOk(u,p)){try{W.mxAuth.link(u,p);}catch(e){}try{if(W.mxChatPass)W.mxChatPass(u,p);}catch(e){}finish();return;}
    er.textContent=T('Wrong password.');busy(b,false,T('Continue'));
  };
}
function shortAsk(u,done){
  lockShell('<div class="mxa-ic">🔑</div><h2>'+esc(T('Choose a longer password'))+'</h2>'
    +'<p class="mxa-sub">'+esc(T('Your password is shorter than 6 characters. Pick a new one with at least 6, so your account stays safe.'))+'</p>'
    +fld('New password','spN','password','••••••••','new-password')+fld('Repeat new password','spN2','password','••••••••','new-password')
    +'<button class="mxa-btn" id="spGo">'+esc(T('Change password'))+'</button><div class="mxa-err" id="spErr"></div>'
    +'<div class="mxa-row"><button class="mxa-link" id="spLater">'+esc(T('Later'))+'</button></div>');
  onEnter(['spN','spN2'],'spGo');
  function finish(){unlock();done();}
  $('spLater').onclick=finish;
  $('spGo').onclick=async function(){
    var b=this,er=$('spErr'),n1=$('spN').value,n2=$('spN2').value;er.textContent='';
    if(!n1||n1.length<6){er.textContent=T('Password too short (min 6).');return;}
    if(n1!==n2){er.textContent=T('The two passwords are different.');return;}
    busy(b,true,T('Saving…'));
    try{await setPassword(u,n1);toast(T('Password changed ✓ Other devices were signed out.'),'ok');finish();}
    catch(x){er.textContent=T('Something went wrong. Check your connection and try again.');busy(b,false,T('Change password'));}
  };
}
var authChecking=false;
/* MAT-46: this device was signed out everywhere (its Auth session was revoked): ask for the password again */
W.addEventListener('mx-auth-lost',function(e){if(e&&e.detail&&e.detail.u===me()){authChecking=false;try{lsSet(AUTH_LATER+me(),'0');}catch(_){}authCheck();}});
async function authCheck(){
  var u=me();
  if(!u||authChecking||!W.mxAuth||!W.mxAuth.on||W.mxGuest.on)return;
  authChecking=true;
  try{
    var legacy=typeof W.mxLoadConfig==='function'?await W.mxLoadConfig():true;
    var locked=legacy===false;
    var tried=ssTake('mx_auth_tried')===u;   /* just signed in with the password on this screen */
    if(!W.mxAuth.hasSession(u)&&!tried){
      var later=+lsGet(AUTH_LATER+u)||0;
      if(locked||Date.now()-later>86400000)await new Promise(function(res){authAsk(u,locked,res);});
    }
    if(ssTake('mx_short_pw')==='1')await new Promise(function(res){shortAsk(u,res);});
  }finally{authChecking=false;}
}
/* opened from "Forgot password?" on the password-once screen */
setTimeout(function(){var f=ssTake('mx_open_forgot');if(f&&!me()){try{showForgot(f);}catch(e){}}},400);
W.mxaAuthCheck=authCheck;
var _enter=W.enterApp;
W.enterApp=function(){var r=_enter.apply(this,arguments);setTimeout(function(){authCheck().then(emailCheck,emailCheck);},60);return r;};
/* members kept signed in are let in by app.html before this file loads (if(getUser())enterApp()), so the wrapper
   above never runs for them: check them here. (The email check keeps its old behaviour for them.) */
if(W.ME)setTimeout(function(){authCheck();},300);
function wireGate(){var b=$('gBtn');if(b)b.onclick=onGateBtn;patchGate();try{W.refreshGate();}catch(e){}}
wireGate();
if(me()&&$('app')&&$('app').style.display!=='none')setTimeout(emailCheck,300);
W.addEventListener('storage',function(){});
/* re-check when the app comes back to the foreground (e.g. after reading the email) */
D.addEventListener('visibilitychange',function(){if(!D.hidden&&me()&&LOCK_ON){/* keep lock; nothing to do */}});

/* ---------- translations (merged into the app's I18N table) ---------- */
var L={
ar:{'My User':'مستخدمي','Email':'البريد الإلكتروني','Username':'اسم المستخدم','Username or email':'اسم المستخدم أو البريد الإلكتروني','yourname or you@example.com':'اسمك أو you@example.com','Forgot password?':'نسيت كلمة المرور؟',
 'Enter a real email address.':'أدخل بريدًا إلكترونيًا صحيحًا.','That email is already used by another account.':'هذا البريد مستخدم في حساب آخر.','No account uses that email.':'لا يوجد حساب بهذا البريد.','Wrong username/email or password.':'اسم المستخدم/البريد أو كلمة المرور غير صحيحة.',
 'Something went wrong. Check your connection and try again.':'حدث خطأ. تحقّق من الاتصال وحاول مجددًا.','Forgot your password?':'نسيت كلمة المرور؟','Type your username and the email on your account. We will email you an 8-character code.':'اكتب اسم المستخدم والبريد المرتبط بحسابك. سنرسل لك رمزًا من 8 خانات.',
 'Send reset code':'أرسل رمز إعادة التعيين','Back to sign in':'العودة لتسجيل الدخول','Type your username.':'اكتب اسم المستخدم.','Sending…':'جارٍ الإرسال…','This account has no email connected yet. Ask the owner for help.':'لا يوجد بريد مرتبط بهذا الحساب بعد. اطلب المساعدة من المالك.',
 'That username and email do not match.':'اسم المستخدم والبريد غير متطابقين.','Check your email':'تحقّق من بريدك','We sent an 8-character code to':'أرسلنا رمزًا من 8 خانات إلى','It works for 15 minutes.':'صالح لمدة 15 دقيقة.','Reset code':'رمز إعادة التعيين',
 'New password':'كلمة المرور الجديدة','Repeat new password':'أعد كتابة كلمة المرور الجديدة','Change password':'تغيير كلمة المرور','Send a new code':'أرسل رمزًا جديدًا','New code sent':'تم إرسال رمز جديد','Password too short (min 6).':'كلمة المرور قصيرة جدًا (4 على الأقل).',
 'The two passwords are different.':'كلمتا المرور مختلفتان.','Checking…':'جارٍ التحقق…','Password changed. Sign in with your new password.':'تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.','Sign out':'تسجيل الخروج',
 'Connect your email':'اربط بريدك الإلكتروني','Matix now uses email to keep accounts safe and to reset forgotten passwords. Your email stays private — other members never see it.':'يستخدم ماتيكس الآن البريد الإلكتروني لحماية الحسابات وإعادة تعيين كلمات المرور المنسية. بريدك يبقى خاصًا — لا يراه الأعضاء الآخرون.',
 'Send code':'أرسل الرمز','Verify your email':'تحقّق من بريدك الإلكتروني','Type it here to start using Matix.':'اكتبه هنا لتبدأ باستخدام ماتيكس.','Verification code':'رمز التحقق','Verify':'تحقّق','Use a different email':'استخدم بريدًا آخر','Email verified ✓':'تم التحقق من البريد ✓',
 'That code expired. Send a new one.':'انتهت صلاحية الرمز. أرسل رمزًا جديدًا.','Too many wrong tries. Send a new code.':'محاولات خاطئة كثيرة. أرسل رمزًا جديدًا.','No active code. Send a new one.':'لا يوجد رمز فعّال. أرسل رمزًا جديدًا.','Wrong code.':'رمز خاطئ.','Tries left:':'المحاولات المتبقية:',
 'Wait a moment before asking for another code':'انتظر قليلًا قبل طلب رمز آخر','Email sending is not set up yet. Ask the owner.':'إرسال البريد غير مُعدّ بعد. اسأل المالك.','Could not send the email. Check your connection and try again.':'تعذّر إرسال البريد. تحقّق من الاتصال وحاول مجددًا.',
 'Your profile, email, password and sign-in — all in one place.':'ملفك الشخصي وبريدك وكلمة المرور وتسجيل الدخول — في مكان واحد.','Loading…':'جارٍ التحميل…','Profile':'الملف الشخصي','Account':'الحساب','not connected':'غير مربوط','Show':'إظهار','Hide':'إخفاء','Verified':'تم التحقق','Not verified':'لم يتم التحقق',
 'Only you can see your email. It is never shown on your profile.':'أنت وحدك ترى بريدك. لا يظهر أبدًا في ملفك الشخصي.','Change email':'تغيير البريد','Connect email':'ربط البريد','Sign out of all devices':'تسجيل الخروج من كل الأجهزة','Current password':'كلمة المرور الحالية','New email':'البريد الجديد',
 'We will send a code to the new email to make sure it is yours.':'سنرسل رمزًا إلى البريد الجديد للتأكد من أنه لك.','That is already your email.':'هذا بريدك الحالي بالفعل.','Wrong password.':'كلمة مرور خاطئة.','Code':'الرمز','Confirm new email':'تأكيد البريد الجديد','Email changed ✓':'تم تغيير البريد ✓',
 'Password changed ✓ Other devices were signed out.':'تم تغيير كلمة المرور ✓ وتم تسجيل الخروج من الأجهزة الأخرى.','Connect an email first — the reset code is sent there.':'اربط بريدًا أولًا — يُرسل رمز إعادة التعيين إليه.','Reset your password':'إعادة تعيين كلمة المرور',
 
 'Email sending (owner)':'إرسال البريد (المالك)','Save':'حفظ','Saved':'تم الحفظ','Send me a test email':'أرسل لي بريدًا تجريبيًا','Test email sent to':'تم إرسال بريد تجريبي إلى','On':'مفعّل','Off':'متوقف','Save my profile':'احفظ ملفي','Profile saved':'تم حفظ الملف الشخصي','Display name':'الاسم الظاهر','About you':'نبذة عنك','Avatar emoji':'رمز الصورة','Profile picture':'صورة الملف الشخصي','Favourite colour':'اللون المفضل','Remove my picture':'احذف صورتي'},
fr:{'My User':'Mon compte','Email':'E-mail','Username':"Nom d'utilisateur",'Username or email':"Nom d'utilisateur ou e-mail",'yourname or you@example.com':'tonnom ou toi@exemple.com','Forgot password?':'Mot de passe oublié ?',
 'Enter a real email address.':'Entre une vraie adresse e-mail.','That email is already used by another account.':'Cet e-mail est déjà utilisé par un autre compte.','No account uses that email.':"Aucun compte n'utilise cet e-mail.",'Wrong username/email or password.':'Nom d’utilisateur/e-mail ou mot de passe incorrect.',
 'Something went wrong. Check your connection and try again.':'Un problème est survenu. Vérifie ta connexion et réessaie.','Forgot your password?':'Mot de passe oublié ?','Type your username and the email on your account. We will email you an 8-character code.':"Tape ton nom d'utilisateur et l'e-mail de ton compte. Nous t'enverrons un code de 8 caractères.",
 'Send reset code':'Envoyer le code','Back to sign in':'Retour à la connexion','Type your username.':"Tape ton nom d'utilisateur.",'Sending…':'Envoi…','This account has no email connected yet. Ask the owner for help.':"Ce compte n'a pas encore d'e-mail. Demande de l'aide au propriétaire.",
 'That username and email do not match.':"Ce nom d'utilisateur et cet e-mail ne correspondent pas.",'Check your email':'Regarde tes e-mails','We sent an 8-character code to':'Nous avons envoyé un code de 8 caractères à','It works for 15 minutes.':'Il est valable 15 minutes.','Reset code':'Code de réinitialisation',
 'New password':'Nouveau mot de passe','Repeat new password':'Répète le nouveau mot de passe','Change password':'Changer le mot de passe','Send a new code':'Envoyer un nouveau code','New code sent':'Nouveau code envoyé','Password too short (min 6).':'Mot de passe trop court (min. 4).',
 'The two passwords are different.':'Les deux mots de passe sont différents.','Checking…':'Vérification…','Password changed. Sign in with your new password.':'Mot de passe changé. Connecte-toi avec le nouveau.','Sign out':'Se déconnecter',
 'Connect your email':'Associe ton e-mail','Matix now uses email to keep accounts safe and to reset forgotten passwords. Your email stays private — other members never see it.':"Matix utilise maintenant l'e-mail pour protéger les comptes et réinitialiser les mots de passe oubliés. Ton e-mail reste privé — les autres membres ne le voient jamais.",
 'Send code':'Envoyer le code','Verify your email':'Vérifie ton e-mail','Type it here to start using Matix.':'Tape-le ici pour commencer à utiliser Matix.','Verification code':'Code de vérification','Verify':'Vérifier','Use a different email':'Utiliser un autre e-mail','Email verified ✓':'E-mail vérifié ✓',
 'That code expired. Send a new one.':'Ce code a expiré. Envoie-en un nouveau.','Too many wrong tries. Send a new code.':'Trop d’essais. Envoie un nouveau code.','No active code. Send a new one.':'Aucun code actif. Envoie-en un nouveau.','Wrong code.':'Code incorrect.','Tries left:':'Essais restants :',
 'Wait a moment before asking for another code':'Attends un peu avant de demander un autre code','Email sending is not set up yet. Ask the owner.':"L'envoi d'e-mails n'est pas encore configuré. Demande au propriétaire.",'Could not send the email. Check your connection and try again.':"Impossible d'envoyer l'e-mail. Vérifie ta connexion et réessaie.",
 'Your profile, email, password and sign-in — all in one place.':'Ton profil, ton e-mail, ton mot de passe et ta connexion — au même endroit.','Loading…':'Chargement…','Profile':'Profil','Account':'Compte','not connected':'non associé','Show':'Afficher','Hide':'Masquer','Verified':'Vérifié','Not verified':'Non vérifié',
 'Only you can see your email. It is never shown on your profile.':'Toi seul vois ton e-mail. Il n’apparaît jamais sur ton profil.','Change email':"Changer d'e-mail",'Connect email':'Associer un e-mail','Sign out of all devices':'Se déconnecter de tous les appareils','Current password':'Mot de passe actuel','New email':'Nouvel e-mail',
 'We will send a code to the new email to make sure it is yours.':"Nous enverrons un code au nouvel e-mail pour vérifier qu'il est à toi.",'That is already your email.':'C’est déjà ton e-mail.','Wrong password.':'Mot de passe incorrect.','Code':'Code','Confirm new email':'Confirmer le nouvel e-mail','Email changed ✓':'E-mail changé ✓',
 'Password changed ✓ Other devices were signed out.':'Mot de passe changé ✓ Les autres appareils ont été déconnectés.','Connect an email first — the reset code is sent there.':"Associe d'abord un e-mail — le code y est envoyé.",'Reset your password':'Réinitialiser le mot de passe',
 
 'Email sending (owner)':"Envoi d'e-mails (propriétaire)",'Save':'Enregistrer','Saved':'Enregistré','Send me a test email':"M'envoyer un e-mail de test",'Test email sent to':'E-mail de test envoyé à','On':'Activé','Off':'Désactivé','Save my profile':'Enregistrer mon profil','Profile saved':'Profil enregistré','Display name':'Nom affiché','About you':'À propos de toi','Avatar emoji':'Emoji d’avatar','Profile picture':'Photo de profil','Favourite colour':'Couleur préférée','Remove my picture':'Supprimer ma photo'},
es:{'My User':'Mi usuario','Email':'Correo','Username':'Usuario','Username or email':'Usuario o correo','yourname or you@example.com':'tunombre o tu@ejemplo.com','Forgot password?':'¿Olvidaste la contraseña?',
 'Enter a real email address.':'Escribe un correo real.','That email is already used by another account.':'Ese correo ya lo usa otra cuenta.','No account uses that email.':'Ninguna cuenta usa ese correo.','Wrong username/email or password.':'Usuario/correo o contraseña incorrectos.',
 'Something went wrong. Check your connection and try again.':'Algo salió mal. Revisa tu conexión e inténtalo de nuevo.','Forgot your password?':'¿Olvidaste tu contraseña?','Type your username and the email on your account. We will email you an 8-character code.':'Escribe tu usuario y el correo de tu cuenta. Te enviaremos un código de 8 caracteres.',
 'Send reset code':'Enviar código','Back to sign in':'Volver a iniciar sesión','Type your username.':'Escribe tu usuario.','Sending…':'Enviando…','This account has no email connected yet. Ask the owner for help.':'Esta cuenta aún no tiene correo. Pide ayuda al dueño.',
 'That username and email do not match.':'El usuario y el correo no coinciden.','Check your email':'Revisa tu correo','We sent an 8-character code to':'Enviamos un código de 8 caracteres a','It works for 15 minutes.':'Sirve durante 15 minutos.','Reset code':'Código de restablecimiento',
 'New password':'Nueva contraseña','Repeat new password':'Repite la nueva contraseña','Change password':'Cambiar contraseña','Send a new code':'Enviar un código nuevo','New code sent':'Código nuevo enviado','Password too short (min 6).':'Contraseña demasiado corta (mín. 4).',
 'The two passwords are different.':'Las dos contraseñas son distintas.','Checking…':'Comprobando…','Password changed. Sign in with your new password.':'Contraseña cambiada. Inicia sesión con la nueva.','Sign out':'Cerrar sesión',
 'Connect your email':'Conecta tu correo','Matix now uses email to keep accounts safe and to reset forgotten passwords. Your email stays private — other members never see it.':'Matix ahora usa el correo para proteger las cuentas y restablecer contraseñas olvidadas. Tu correo es privado: los demás miembros nunca lo ven.',
 'Send code':'Enviar código','Verify your email':'Verifica tu correo','Type it here to start using Matix.':'Escríbelo aquí para empezar a usar Matix.','Verification code':'Código de verificación','Verify':'Verificar','Use a different email':'Usar otro correo','Email verified ✓':'Correo verificado ✓',
 'That code expired. Send a new one.':'Ese código caducó. Envía uno nuevo.','Too many wrong tries. Send a new code.':'Demasiados intentos. Envía un código nuevo.','No active code. Send a new one.':'No hay código activo. Envía uno nuevo.','Wrong code.':'Código incorrecto.','Tries left:':'Intentos restantes:',
 'Wait a moment before asking for another code':'Espera un momento antes de pedir otro código','Email sending is not set up yet. Ask the owner.':'El envío de correos aún no está configurado. Pregunta al dueño.','Could not send the email. Check your connection and try again.':'No se pudo enviar el correo. Revisa tu conexión e inténtalo de nuevo.',
 'Your profile, email, password and sign-in — all in one place.':'Tu perfil, correo, contraseña e inicio de sesión, todo en un lugar.','Loading…':'Cargando…','Profile':'Perfil','Account':'Cuenta','not connected':'sin conectar','Show':'Mostrar','Hide':'Ocultar','Verified':'Verificado','Not verified':'Sin verificar',
 'Only you can see your email. It is never shown on your profile.':'Solo tú ves tu correo. Nunca aparece en tu perfil.','Change email':'Cambiar correo','Connect email':'Conectar correo','Sign out of all devices':'Cerrar sesión en todos los dispositivos','Current password':'Contraseña actual','New email':'Correo nuevo',
 'We will send a code to the new email to make sure it is yours.':'Enviaremos un código al correo nuevo para comprobar que es tuyo.','That is already your email.':'Ese ya es tu correo.','Wrong password.':'Contraseña incorrecta.','Code':'Código','Confirm new email':'Confirmar correo nuevo','Email changed ✓':'Correo cambiado ✓',
 'Password changed ✓ Other devices were signed out.':'Contraseña cambiada ✓ Se cerró la sesión en otros dispositivos.','Connect an email first — the reset code is sent there.':'Conecta primero un correo: el código se envía allí.','Reset your password':'Restablecer contraseña',
 
 'Email sending (owner)':'Envío de correos (dueño)','Save':'Guardar','Saved':'Guardado','Send me a test email':'Enviarme un correo de prueba','Test email sent to':'Correo de prueba enviado a','On':'Activado','Off':'Desactivado','Save my profile':'Guardar mi perfil','Profile saved':'Perfil guardado','Display name':'Nombre visible','About you':'Sobre ti','Avatar emoji':'Emoji de avatar','Profile picture':'Foto de perfil','Favourite colour':'Color favorito','Remove my picture':'Quitar mi foto'}
};
var L2={ar:{"Email sending is not set up — open My User → Email sending.": "إرسال البريد غير مُعدّ — افتح مستخدمي ← إرسال البريد.", "This is what the club sees on the Users page and next to your name.": "هذا ما يراه أعضاء النادي في صفحة المستخدمين وبجانب اسمك.", "one line about you": "سطر واحد عنك", "Shrinking your picture…": "جارٍ تصغير صورتك…", "That image would not load. Try another one.": "تعذّر تحميل هذه الصورة. جرّب صورة أخرى.", "Picture removed — hit save": "تمت إزالة الصورة — اضغط حفظ", "Saving…": "جارٍ الحفظ…", "Could not save. Check your connection and try again.": "تعذّر الحفظ. تحقّق من اتصالك وحاول مجددًا.", "Codes are emailed through a free EmailJS account. Paste its Service ID, Template ID and Public key. Until this is set, nobody is asked to verify.": "تُرسل الرموز عبر حساب EmailJS مجاني. الصق Service ID وTemplate ID وPublic key. إلى أن يتم ذلك، لن يُطلب من أحد التحقق.", "Connect your own email first (Account → Connect email).": "اربط بريدك أولًا (الحساب ← ربط البريد)."},fr:{"Email sending is not set up — open My User → Email sending.": "L'envoi d'e-mails n'est pas configuré — ouvre Mon compte → Envoi d'e-mails.", "This is what the club sees on the Users page and next to your name.": "C'est ce que le club voit sur la page Utilisateurs et à côté de ton nom.", "one line about you": "une ligne sur toi", "Shrinking your picture…": "Réduction de ta photo…", "That image would not load. Try another one.": "Cette image ne se charge pas. Essaie-en une autre.", "Picture removed — hit save": "Photo retirée — enregistre", "Saving…": "Enregistrement…", "Could not save. Check your connection and try again.": "Impossible d'enregistrer. Vérifie ta connexion et réessaie.", "Codes are emailed through a free EmailJS account. Paste its Service ID, Template ID and Public key. Until this is set, nobody is asked to verify.": "Les codes sont envoyés via un compte EmailJS gratuit. Colle son Service ID, son Template ID et sa Public key. Tant que ce n'est pas fait, personne ne doit vérifier.", "Connect your own email first (Account → Connect email).": "Connecte d'abord ton propre e-mail (Compte → Connecter un e-mail)."},es:{"Email sending is not set up — open My User → Email sending.": "El envío de correos no está configurado — abre Mi usuario → Envío de correos.", "This is what the club sees on the Users page and next to your name.": "Esto es lo que el club ve en la página de Usuarios y junto a tu nombre.", "one line about you": "una línea sobre ti", "Shrinking your picture…": "Reduciendo tu foto…", "That image would not load. Try another one.": "Esa imagen no se pudo cargar. Prueba otra.", "Picture removed — hit save": "Foto quitada — pulsa guardar", "Saving…": "Guardando…", "Could not save. Check your connection and try again.": "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.", "Codes are emailed through a free EmailJS account. Paste its Service ID, Template ID and Public key. Until this is set, nobody is asked to verify.": "Los códigos se envían con una cuenta gratuita de EmailJS. Pega su Service ID, Template ID y Public key. Hasta entonces, nadie tiene que verificar.", "Connect your own email first (Account → Connect email).": "Conecta primero tu propio correo (Cuenta → Conectar correo)."}};
Object.keys(L2).forEach(function(l){L[l]=L[l]||{};Object.keys(L2[l]).forEach(function(k){L[l][k]=L2[l][k];});});
/* MAT-33 */
var L3={"ar": {"Two-step sign-in": "تسجيل الدخول بخطوتين", "We emailed a code to": "أرسلنا رمزًا إلى", "We could not email a code. Try again, or use a backup code.": "تعذّر إرسال الرمز. حاول مجددًا أو استخدم رمزًا احتياطيًا.", "Type one of the 8 backup codes you saved. Each one works once.": "اكتب أحد الرموز الاحتياطية الثمانية التي حفظتها. كل رمز يعمل مرة واحدة.", "Backup code": "رمز احتياطي", "Use a backup code": "استخدم رمزًا احتياطيًا", "Use the emailed code": "استخدم الرمز المرسل بالبريد", "No email and no backup codes? Ask the owner to turn two-step sign-in off.": "لا بريد ولا رموز احتياطية؟ اطلب من المالك إيقاف تسجيل الدخول بخطوتين.", "Two-step sign-in is on, but Matix cannot send emails right now. You were let in with your password only.": "تسجيل الدخول بخطوتين مفعّل، لكن ماتيكس لا يستطيع إرسال البريد الآن. دخلت بكلمة المرور فقط.", "Backup codes left:": "الرموز الاحتياطية المتبقية:", "For new backup codes, turn it off and on again.": "للحصول على رموز احتياطية جديدة، أوقفه ثم فعّله من جديد.", "Asks for an emailed code when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.": "يطلب رمزًا يُرسل بالبريد عند تسجيل الدخول على الموقع وفي أحدث إصدار من التطبيق. الإصدارات القديمة من التطبيق تطلب كلمة المرور فقط.", "You look after other people’s accounts, so we suggest turning this on.": "أنت تهتم بحسابات أشخاص آخرين، لذا ننصحك بتفعيله.", "Connect and verify an email first.": "اربط بريدًا إلكترونيًا وتحقّق منه أولًا.", "Email sending is off right now, so this cannot be turned on.": "إرسال البريد متوقف الآن، لذا لا يمكن تفعيله.", "Turn on": "تفعيل", "Turn off": "إيقاف", "Turn on two-step sign-in": "تفعيل تسجيل الدخول بخطوتين", "Turn off two-step sign-in": "إيقاف تسجيل الدخول بخطوتين", "Two-step sign-in is on": "تم تفعيل تسجيل الدخول بخطوتين", "Two-step sign-in is off": "تم إيقاف تسجيل الدخول بخطوتين", "Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot open your email.": "احفظ هذه الرموز الاحتياطية الثمانية الآن. تظهر مرة واحدة فقط. كل رمز يتيح لك الدخول مرة واحدة إذا لم تستطع فتح بريدك.", "I saved them": "لقد حفظتها", "Copy": "نسخ", "Copied": "تم النسخ", "Continue": "متابعة", "Sign in": "تسجيل الدخول"}, "fr": {"Two-step sign-in": "Connexion en deux étapes", "We emailed a code to": "Nous avons envoyé un code à", "We could not email a code. Try again, or use a backup code.": "Impossible d’envoyer un code. Réessaie, ou utilise un code de secours.", "Type one of the 8 backup codes you saved. Each one works once.": "Tape un des 8 codes de secours que tu as gardés. Chacun marche une seule fois.", "Backup code": "Code de secours", "Use a backup code": "Utiliser un code de secours", "Use the emailed code": "Utiliser le code reçu par e-mail", "No email and no backup codes? Ask the owner to turn two-step sign-in off.": "Plus d’e-mail ni de codes de secours ? Demande au propriétaire de désactiver la connexion en deux étapes.", "Two-step sign-in is on, but Matix cannot send emails right now. You were let in with your password only.": "La connexion en deux étapes est activée, mais Matix ne peut pas envoyer d’e-mails pour le moment. Tu es entré avec ton mot de passe seulement.", "Backup codes left:": "Codes de secours restants :", "For new backup codes, turn it off and on again.": "Pour de nouveaux codes de secours, désactive puis réactive.", "Asks for an emailed code when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.": "Demande un code reçu par e-mail quand tu te connectes sur le site et dans la dernière version de l’app. Les anciennes versions de l’app ne demandent que ton mot de passe.", "You look after other people’s accounts, so we suggest turning this on.": "Tu t’occupes des comptes d’autres personnes : nous te conseillons de l’activer.", "Connect and verify an email first.": "Associe et vérifie d’abord un e-mail.", "Email sending is off right now, so this cannot be turned on.": "L’envoi d’e-mails est désactivé pour le moment : impossible de l’activer.", "Turn on": "Activer", "Turn off": "Désactiver", "Turn on two-step sign-in": "Activer la connexion en deux étapes", "Turn off two-step sign-in": "Désactiver la connexion en deux étapes", "Two-step sign-in is on": "La connexion en deux étapes est activée", "Two-step sign-in is off": "La connexion en deux étapes est désactivée", "Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot open your email.": "Garde ces 8 codes de secours maintenant. Ils ne s’affichent qu’une fois. Chacun te permet de te connecter une fois si tu ne peux pas ouvrir ton e-mail.", "I saved them": "Je les ai gardés", "Copy": "Copier", "Copied": "Copié", "Continue": "Continuer", "Sign in": "Se connecter"}, "es": {"Two-step sign-in": "Inicio de sesión en dos pasos", "We emailed a code to": "Enviamos un código a", "We could not email a code. Try again, or use a backup code.": "No pudimos enviar un código. Inténtalo de nuevo o usa un código de respaldo.", "Type one of the 8 backup codes you saved. Each one works once.": "Escribe uno de los 8 códigos de respaldo que guardaste. Cada uno sirve una vez.", "Backup code": "Código de respaldo", "Use a backup code": "Usar un código de respaldo", "Use the emailed code": "Usar el código del correo", "No email and no backup codes? Ask the owner to turn two-step sign-in off.": "¿Sin correo y sin códigos de respaldo? Pide al dueño que desactive el inicio de sesión en dos pasos.", "Two-step sign-in is on, but Matix cannot send emails right now. You were let in with your password only.": "El inicio de sesión en dos pasos está activado, pero Matix no puede enviar correos ahora. Entraste solo con tu contraseña.", "Backup codes left:": "Códigos de respaldo restantes:", "For new backup codes, turn it off and on again.": "Para tener códigos nuevos, desactívalo y vuelve a activarlo.", "Asks for an emailed code when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.": "Pide un código por correo cuando inicias sesión en la web y en la app más nueva. Las versiones antiguas de la app solo piden tu contraseña.", "You look after other people’s accounts, so we suggest turning this on.": "Cuidas las cuentas de otras personas, así que te sugerimos activarlo.", "Connect and verify an email first.": "Conecta y verifica primero un correo.", "Email sending is off right now, so this cannot be turned on.": "El envío de correos está desactivado ahora, así que no se puede activar.", "Turn on": "Activar", "Turn off": "Desactivar", "Turn on two-step sign-in": "Activar el inicio de sesión en dos pasos", "Turn off two-step sign-in": "Desactivar el inicio de sesión en dos pasos", "Two-step sign-in is on": "El inicio de sesión en dos pasos está activado", "Two-step sign-in is off": "El inicio de sesión en dos pasos está desactivado", "Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot open your email.": "Guarda ahora estos 8 códigos de respaldo. Solo se muestran una vez. Cada uno te deja entrar una vez si no puedes abrir tu correo.", "I saved them": "Ya los guardé", "Copy": "Copiar", "Copied": "Copiado", "Continue": "Continuar", "Sign in": "Iniciar sesión"}};
Object.keys(L3).forEach(function(l){Object.keys(L3[l]).forEach(function(k){L[l][k]=L3[l][k];});});
/* MAT-33: authenticator app, backup email, several accounts on one email */
var L4={"ar": {"Which account?": "أي حساب؟", "This email has more than one account. Pick the one to open.": "لهذا البريد أكثر من حساب. اختر الحساب الذي تريد فتحه.", "Backup email": "بريد احتياطي", "Change": "تغيير", "Add": "إضافة", "Remove": "إزالة", "For sign-in and password reset codes when you cannot open your main email.": "لاستلام رموز الدخول ورموز كلمة المرور المنسية عندما لا يمكنك فتح بريدك الأساسي.", "Backup email saved": "تم حفظ البريد الاحتياطي", "Remove backup email": "إزالة البريد الاحتياطي", "Backup email removed": "تمت إزالة البريد الاحتياطي", "Type the 6-digit code your authenticator app shows for Matix.": "اكتب الرمز المكوّن من 6 أرقام الذي يعرضه تطبيق المصادقة لحساب Matix.", "Use your authenticator app": "استخدم تطبيق المصادقة", "Email me a code": "أرسل لي رمزًا بالبريد", "Send it to my backup email": "أرسله إلى بريدي الاحتياطي", "Too many wrong tries. Wait 15 minutes, or use another way.": "محاولات خاطئة كثيرة. انتظر 15 دقيقة أو استخدم طريقة أخرى.", "None of these work for you? Ask the owner to turn two-step sign-in off.": "لا تنفعك أي من هذه الطرق؟ اطلب من المالك إيقاف تسجيل الدخول بخطوتين.", "For email codes, connect and verify an email first.": "لرموز البريد، اربط بريدًا وتحقق منه أولًا.", "Email sending is off right now, so email codes cannot be turned on.": "إرسال البريد متوقف الآن، لذا لا يمكن تفعيل رموز البريد.", "Asks for a code from your email or an authenticator app when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.": "يطلب رمزًا من بريدك أو من تطبيق مصادقة عند تسجيل الدخول في الموقع وفي أحدث إصدار من التطبيق. الإصدارات القديمة تطلب كلمة المرور فقط.", "Authenticator app": "تطبيق المصادقة", "Use an authenticator app": "استخدام تطبيق مصادقة", "Remove the authenticator app": "إزالة تطبيق المصادقة", "Add an authenticator app": "إضافة تطبيق مصادقة", "Use email codes": "استخدام رموز البريد", "Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot get a code.": "احفظ رموز الاحتياط الثمانية الآن. تظهر مرة واحدة فقط. كل رمز يدخلك مرة واحدة إذا لم تتمكن من الحصول على رمز.", "Open any authenticator app or browser extension and scan this code.": "افتح أي تطبيق أو إضافة متصفح للمصادقة وامسح هذا الرمز.", "Cannot scan it? Type this setup key in the app instead:": "لا يمكنك مسحه؟ اكتب مفتاح الإعداد هذا في التطبيق:", "Copy setup key": "نسخ مفتاح الإعداد", "6-digit code from the app": "الرمز المكوّن من 6 أرقام من التطبيق", "That code is not right. Check that the clock on your phone is set to automatic, then type the newest code.": "هذا الرمز غير صحيح. تأكد من أن وقت هاتفك مضبوط تلقائيًا ثم اكتب أحدث رمز.", "Authenticator app added": "تمت إضافة تطبيق المصادقة", "Authenticator app removed": "تمت إزالة تطبيق المصادقة"}, "fr": {"Which account?": "Quel compte ?", "This email has more than one account. Pick the one to open.": "Cet e-mail a plusieurs comptes. Choisis celui à ouvrir.", "Backup email": "E-mail de secours", "Change": "Changer", "Add": "Ajouter", "Remove": "Retirer", "For sign-in and password reset codes when you cannot open your main email.": "Pour recevoir les codes de connexion et de mot de passe oublié quand tu ne peux pas ouvrir ton e-mail principal.", "Backup email saved": "E-mail de secours enregistré", "Remove backup email": "Retirer l’e-mail de secours", "Backup email removed": "E-mail de secours retiré", "Type the 6-digit code your authenticator app shows for Matix.": "Tape le code à 6 chiffres que ton app d’authentification affiche pour Matix.", "Use your authenticator app": "Utiliser ton app d’authentification", "Email me a code": "M’envoyer un code par e-mail", "Send it to my backup email": "L’envoyer à mon e-mail de secours", "Too many wrong tries. Wait 15 minutes, or use another way.": "Trop d’essais ratés. Attends 15 minutes, ou utilise un autre moyen.", "None of these work for you? Ask the owner to turn two-step sign-in off.": "Rien de tout cela ne marche ? Demande au propriétaire de désactiver la connexion en deux étapes.", "For email codes, connect and verify an email first.": "Pour les codes par e-mail, associe et vérifie d’abord un e-mail.", "Email sending is off right now, so email codes cannot be turned on.": "L’envoi d’e-mails est désactivé pour le moment : impossible d’activer les codes par e-mail.", "Asks for a code from your email or an authenticator app when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.": "Demande un code reçu par e-mail ou donné par une app d’authentification quand tu te connectes sur le site et dans la dernière version de l’app. Les anciennes versions de l’app ne demandent que ton mot de passe.", "Authenticator app": "App d’authentification", "Use an authenticator app": "Utiliser une app d’authentification", "Remove the authenticator app": "Retirer l’app d’authentification", "Add an authenticator app": "Ajouter une app d’authentification", "Use email codes": "Utiliser les codes par e-mail", "Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot get a code.": "Garde ces 8 codes de secours maintenant. Ils ne s’affichent qu’une fois. Chacun te permet de te connecter une fois si tu ne peux pas recevoir de code.", "Open any authenticator app or browser extension and scan this code.": "Ouvre n’importe quelle app ou extension d’authentification et scanne ce code.", "Cannot scan it? Type this setup key in the app instead:": "Impossible de le scanner ? Tape plutôt cette clé de configuration dans l’app :", "Copy setup key": "Copier la clé", "6-digit code from the app": "Code à 6 chiffres de l’app", "That code is not right. Check that the clock on your phone is set to automatic, then type the newest code.": "Ce code n’est pas bon. Vérifie que l’heure de ton téléphone est réglée automatiquement, puis tape le code le plus récent.", "Authenticator app added": "App d’authentification ajoutée", "Authenticator app removed": "App d’authentification retirée"}, "es": {"Which account?": "¿Qué cuenta?", "This email has more than one account. Pick the one to open.": "Este correo tiene más de una cuenta. Elige la que quieres abrir.", "Backup email": "Correo de respaldo", "Change": "Cambiar", "Add": "Añadir", "Remove": "Quitar", "For sign-in and password reset codes when you cannot open your main email.": "Para recibir los códigos de acceso y de contraseña olvidada cuando no puedes abrir tu correo principal.", "Backup email saved": "Correo de respaldo guardado", "Remove backup email": "Quitar el correo de respaldo", "Backup email removed": "Correo de respaldo quitado", "Type the 6-digit code your authenticator app shows for Matix.": "Escribe el código de 6 cifras que muestra tu app de autenticación para Matix.", "Use your authenticator app": "Usar tu app de autenticación", "Email me a code": "Enviarme un código por correo", "Send it to my backup email": "Enviarlo a mi correo de respaldo", "Too many wrong tries. Wait 15 minutes, or use another way.": "Demasiados intentos fallidos. Espera 15 minutos o usa otra opción.", "None of these work for you? Ask the owner to turn two-step sign-in off.": "¿Nada de esto te funciona? Pide al dueño que desactive el inicio de sesión en dos pasos.", "For email codes, connect and verify an email first.": "Para los códigos por correo, conecta y verifica primero un correo.", "Email sending is off right now, so email codes cannot be turned on.": "El envío de correos está desactivado ahora, así que no se pueden activar los códigos por correo.", "Asks for a code from your email or an authenticator app when you sign in on the website and in the newest app. Older versions of the app still only ask for your password.": "Pide un código de tu correo o de una app de autenticación cuando inicias sesión en la web y en la app más nueva. Las versiones antiguas de la app solo piden tu contraseña.", "Authenticator app": "App de autenticación", "Use an authenticator app": "Usar una app de autenticación", "Remove the authenticator app": "Quitar la app de autenticación", "Add an authenticator app": "Añadir una app de autenticación", "Use email codes": "Usar códigos por correo", "Save these 8 backup codes now. They are shown only once. Each one signs you in one time if you cannot get a code.": "Guarda estos 8 códigos de respaldo ahora. Solo se muestran una vez. Cada uno te deja entrar una vez si no puedes recibir un código.", "Open any authenticator app or browser extension and scan this code.": "Abre cualquier app o extensión de autenticación y escanea este código.", "Cannot scan it? Type this setup key in the app instead:": "¿No puedes escanearlo? Escribe esta clave de configuración en la app:", "Copy setup key": "Copiar la clave", "6-digit code from the app": "Código de 6 cifras de la app", "That code is not right. Check that the clock on your phone is set to automatic, then type the newest code.": "Ese código no es correcto. Comprueba que la hora de tu teléfono sea automática y escribe el código más nuevo.", "Authenticator app added": "App de autenticación añadida", "Authenticator app removed": "App de autenticación quitada"}};
Object.keys(L4).forEach(function(l){Object.keys(L4[l]).forEach(function(k){L[l][k]=L4[l][k];});});
/* 1.2.8: the reset service */
var L5={ar:{'Resetting a password needs the club’s help for now. Ask the owner (or your teacher) for a new password.':'إعادة تعيين كلمة المرور تحتاج إلى مساعدة النادي حاليًا. اطلب من المالك (أو من معلّمك) كلمة مرور جديدة.','Too many tries. Wait a little and try again.':'محاولات كثيرة. انتظر قليلًا وحاول مجددًا.','If the username and email match, we sent an 8-character code to':'إذا تطابق اسم المستخدم والبريد، أرسلنا رمزًا من 8 أحرف إلى'},
 fr:{'Resetting a password needs the club’s help for now. Ask the owner (or your teacher) for a new password.':'Pour l’instant, réinitialiser un mot de passe demande l’aide du club. Demande un nouveau mot de passe au propriétaire (ou à ton professeur).','Too many tries. Wait a little and try again.':'Trop d’essais. Attends un peu et réessaie.','If the username and email match, we sent an 8-character code to':'Si le nom d’utilisateur et l’e-mail correspondent, nous avons envoyé un code de 8 caractères à'},
 es:{'Resetting a password needs the club’s help for now. Ask the owner (or your teacher) for a new password.':'Por ahora, restablecer una contraseña necesita la ayuda del club. Pide una nueva contraseña al dueño (o a tu profesor).','Too many tries. Wait a little and try again.':'Demasiados intentos. Espera un poco y vuelve a intentarlo.','If the username and email match, we sent an 8-character code to':'Si el usuario y el correo coinciden, enviamos un código de 8 caracteres a'}};
Object.keys(L5).forEach(function(l){L[l]=L[l]||{};Object.keys(L5[l]).forEach(function(k){L[l][k]=L5[l][k];});});
/* 1.3.1: accounts for children */
var L6={
ar:{'My children':'أطفالي','Parents can make an account for a child. The child needs no email, only a username and a password.':'يمكن للأهل إنشاء حساب لطفل. لا يحتاج الطفل إلى بريد، فقط اسم مستخدم وكلمة مرور.','Child':'طفل','Add a child':'أضف طفلًا','Verify your own email first.':'تحقّق من بريدك أولًا.','Pick a username that is not your child’s real name. Write the password down: your child signs in with both.':'اختر اسم مستخدم ليس اسم طفلك الحقيقي. اكتب كلمة المرور: يسجّل طفلك الدخول بهما.','Password':'كلمة المرور','Repeat the password':'أعد كتابة كلمة المرور','I am the parent or guardian. My child may use the online parts of Matix, like chat, and I agree to the Terms of Use and Privacy Policy for my child.':'أنا الوالد أو الوصي. يمكن لطفلي استخدام أقسام ماتيكس على الإنترنت مثل الدردشة، وأوافق على شروط الاستخدام وسياسة الخصوصية نيابة عن طفلي.','Create account':'إنشاء حساب','Please tick the box first.':'ضع علامة في المربع أولًا.','The account is ready. Your child signs in with this username:':'الحساب جاهز. يسجّل طفلك الدخول باسم المستخدم هذا:','Your parent made this account. Password reset codes go to your parent’s email.':'أنشأ والدك هذا الحساب. تُرسل رموز إعادة تعيين كلمة المرور إلى بريد والدك.'},
fr:{'My children':'Mes enfants','Parents can make an account for a child. The child needs no email, only a username and a password.':'Les parents peuvent créer un compte pour un enfant. L’enfant n’a pas besoin d’e-mail, seulement d’un nom d’utilisateur et d’un mot de passe.','Child':'Enfant','Add a child':'Ajouter un enfant','Verify your own email first.':'Vérifiez d’abord votre e-mail.','Pick a username that is not your child’s real name. Write the password down: your child signs in with both.':'Choisissez un nom d’utilisateur qui n’est pas le vrai nom de votre enfant. Notez le mot de passe : votre enfant se connecte avec les deux.','Password':'Mot de passe','Repeat the password':'Répéter le mot de passe','I am the parent or guardian. My child may use the online parts of Matix, like chat, and I agree to the Terms of Use and Privacy Policy for my child.':'Je suis le parent ou le tuteur. Mon enfant peut utiliser les parties en ligne de Matix, comme le chat, et j’accepte les conditions d’utilisation et la politique de confidentialité pour mon enfant.','Create account':'Créer le compte','Please tick the box first.':'Cochez d’abord la case.','The account is ready. Your child signs in with this username:':'Le compte est prêt. Votre enfant se connecte avec ce nom d’utilisateur :','Your parent made this account. Password reset codes go to your parent’s email.':'Ton parent a créé ce compte. Les codes pour changer le mot de passe vont à l’e-mail de ton parent.'},
es:{'My children':'Mis hijos','Parents can make an account for a child. The child needs no email, only a username and a password.':'Los padres pueden crear una cuenta para un hijo. El niño no necesita correo, solo un usuario y una contraseña.','Child':'Hijo','Add a child':'Añadir un hijo','Verify your own email first.':'Verifica primero tu correo.','Pick a username that is not your child’s real name. Write the password down: your child signs in with both.':'Elige un usuario que no sea el nombre real de tu hijo. Apunta la contraseña: tu hijo entra con los dos.','Password':'Contraseña','Repeat the password':'Repite la contraseña','I am the parent or guardian. My child may use the online parts of Matix, like chat, and I agree to the Terms of Use and Privacy Policy for my child.':'Soy el padre, la madre o el tutor. Mi hijo puede usar las partes en línea de Matix, como el chat, y acepto los Términos de uso y la Política de privacidad por mi hijo.','Create account':'Crear cuenta','Please tick the box first.':'Marca primero la casilla.','The account is ready. Your child signs in with this username:':'La cuenta está lista. Tu hijo entra con este usuario:','Your parent made this account. Password reset codes go to your parent’s email.':'Tu padre o madre creó esta cuenta. Los códigos para cambiar la contraseña van a su correo.'}};
Object.keys(L6).forEach(function(l){Object.keys(L6[l]).forEach(function(k){L[l][k]=L6[l][k];});});
function mergeL(){try{if(!W.I18N)return;Object.keys(L).forEach(function(l){var d=W.I18N[l]||(W.I18N[l]={});Object.keys(L[l]).forEach(function(k){if(d[k]===undefined)d[k]=L[l][k];});});}catch(e){}}
mergeL();
try{W.refreshGate();}catch(e){}
try{if(W.ME&&$('nav'))W.renderNav();}catch(e){}
})();
