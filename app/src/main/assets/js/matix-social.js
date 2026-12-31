/* =====================================================================
   MATIX SOCIAL (v1.0.7)
   1. Math Chat end-to-end encryption
      - every user gets an ECDH P-256 key pair made on their own device
        (WebCrypto). The PRIVATE key never leaves the device unless the user
        makes a passphrase-locked backup in My User.
      - the public key is published at /e2eKeys/<user>/pub
      - each message is sealed with AES-256-GCM using a key from
        ECDH(my private, their public) -> HKDF-SHA-256. Firebase only ever
        stores {iv, ct} + the two public keys used, never the text.
      - if the other person has not opened 1.0.7 yet (no public key) the
        message falls back to the old scrambler (matix-crypt.js, which is
        NOT encryption: anyone with the code can undo it) and the chat says so.
   2. Friends: requests, accept / decline, remove, friends list, "Friends"
      tab, and an add-friend button in Math Chat.
      /friends/<u>/<v> = {at}   (both sides, once accepted)
      /friendReq/<to>/<from> = {at}
   3. Bottom menu: "My User" is in it, and My User → Bottom menu lets you
      pick and order what the menu shows (saved on this device).
   ===================================================================== */
(function(){
'use strict';
var W=window,D=document;
function $(id){return D.getElementById(id);}
function T(s){try{return typeof W.tr==='function'?W.tr(s):s;}catch(e){return s;}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function me(){return W.ME||null;}
function toast(m,k){try{W.toast(m,k);}catch(e){}}
function lsG(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsS(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}}
var SUB=(W.crypto&&W.crypto.subtle)||null;
var TE=new TextEncoder(),TD=new TextDecoder();

/* ---------- base64url ---------- */
function b64(buf){var b=new Uint8Array(buf),s='';for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function unb64(s){s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var r=atob(s),b=new Uint8Array(r.length);for(var i=0;i<r.length;i++)b[i]=r.charCodeAt(i);return b;}

/* =====================================================================
   1. END-TO-END ENCRYPTION
   ===================================================================== */
var EC={name:'ECDH',namedCurve:'P-256'};
/* MAT-40: chat keys belong to the ACCOUNT, not the phone.
   - /e2eKeys/<u>/acct holds the account's chat keys, locked (AES-GCM) with a key made from the account's
     Matix password (PBKDF2, 310 000 rounds). Nobody without the password can use them, on any device.
   - A phone opens them when the member types the password (sign-in, sign-up, password checks, or the
     lock screen in Math Chat). They stay open in sessionStorage until sign-out or until the app is closed.
   - The key a phone made before (localStorage mx_e2e_<u>, from 1.2.6 build 37 and older) moves into the
     account the first time it is opened there, so old chats keep opening; then it is removed from the phone.
   - Store apps 1.2.4 / 1.2.5 / 1.2.6 (37) still use their own phone key, as before.
   1.2.8 (44): no chat key to type any more. The account's keys are also kept scrambled in /chatVault/<u>,
   which only the member can read or write, in every stage of the rules: no owner, admin or teacher (the Firebase
   console still can). Where the database does not allow it yet (no Auth token, or rules without /chatVault),
   the password lock below keeps working as in 1.2.7. The app opens them by itself
   after sign-in, on any device. Accounts whose keys are only password-locked (/e2eKeys/<u>/acct) move there the
   next time the password is typed (sign-in), so their old chats keep opening; /acct is still kept for 1.2.7 and older. */
var E2E={user:null,priv:null,pubC:null,ready:null,pubs:{},shared:{},plain:{},keys:{},blob:null,state:'locked'};
var ITER=310000;
function compact(jwk){return jwk.x+'.'+jwk.y;}
function pubJwk(c){var p=String(c).split('.');return {kty:'EC',crv:'P-256',x:p[0],y:p[1],ext:true};}
function keyName(u){return 'mx_e2e_'+u;}        /* old: this phone's own key, in the clear */
function sessName(u){return 'mx_e2e_s_'+u;}     /* the account's keys while open in this app session */
function sessGet(u){try{return JSON.parse(sessionStorage.getItem(sessName(u))||'null');}catch(e){return null;}}
function sessSet(u,v){try{if(v)sessionStorage.setItem(sessName(u),JSON.stringify(v));else sessionStorage.removeItem(sessName(u));}catch(e){}}
function rand(n){return crypto.getRandomValues(new Uint8Array(n));}
/* a database read that tells "not there" (null) from "could not read" (throws) */
function dbGet(path){
  var u=typeof W.fbU==='function'?W.fbU(path):Promise.resolve(W.FB+path+'.json');
  return u.then(function(x){return fetch(x);}).then(function(r){if(!r.ok)throw new Error('db '+r.status);return r.json();});
}
function dbPut(path,v){return W.fbPut(path,v).then(function(r){if(r==null)throw new Error('save');return r;});}

async function newJwk(){var kp=await SUB.generateKey(EC,true,['deriveBits']);return SUB.exportKey('jwk',kp.privateKey);}
async function useBlob(blob){
  var keys={};
  var all=[blob.main].concat(blob.old||[]);
  for(var i=0;i<all.length;i++){var j=all[i];if(!j||!j.d||!j.x)continue;keys[compact(j)]=await SUB.importKey('jwk',j,EC,true,['deriveBits']);}
  E2E.keys=keys;E2E.shared={};E2E.blob=blob;E2E.pubC=compact(blob.main);E2E.priv=keys[E2E.pubC];
}
async function passRaw(pass,salt){
  var base=await SUB.importKey('raw',TE.encode(pass),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await SUB.deriveBits({name:'PBKDF2',salt:salt,iterations:ITER,hash:'SHA-256'},base,256));
}
function aesRaw(raw){return SUB.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);}
async function lockBlob(blob,raw,salt){
  var iv=rand(12),k=await aesRaw(raw);
  var ct=await SUB.encrypt({name:'AES-GCM',iv:iv},k,TE.encode(JSON.stringify(blob)));
  return {v:1,salt:b64(salt),iv:b64(iv),ct:b64(ct),pub:compact(blob.main),at:Date.now()};
}
async function openBlob(rec,pass){
  if(!rec||!rec.ct||!pass)return null;
  var salt=unb64(rec.salt),raw=await passRaw(pass,salt),k=await aesRaw(raw);
  try{var pt=await SUB.decrypt({name:'AES-GCM',iv:unb64(rec.iv)},k,unb64(rec.ct));return {blob:JSON.parse(TD.decode(pt)),raw:raw,salt:salt};}
  catch(e){return null;}
}
function hasKey(blob,j){var c=compact(j);return [blob.main].concat(blob.old||[]).some(function(x){return x&&compact(x)===c;});}
async function upload(u,blob,raw,salt){if(raw&&raw.length)await dbPut('/e2eKeys/'+u+'/acct',await lockBlob(blob,raw,salt));}
/* 1.2.8 (44): the account's keys, scrambled, in the member's own record */
function vaultPath(u){return '/chatVault/'+encodeURIComponent(u);}
function vaultPut(u,blob){return dbPut(vaultPath(u),W.mxEnc(JSON.stringify(blob)));}
function vaultDec(v){
  if(typeof v!=='string'||!W.mxIsEnc(v))return null;
  try{var b=JSON.parse(W.mxDec(v));return b&&b.main&&b.main.d?b:null;}catch(e){return null;}
}
/* the blob; null = no vault yet; undefined = the database does not let this device read it (then the password lock is used) */
async function vaultGet(u){
  var v;try{v=await dbGet(vaultPath(u));}catch(e){return undefined;}
  var b=vaultDec(v);if(b)return b;
  /* an early 1.2.8 test build kept it in /members/<u>/chatVault, which owners can read: move it */
  try{var old=vaultDec(await dbGet('/members/'+encodeURIComponent(u)+'/chatVault'));
    if(old){await vaultPut(u,old);await W.fbPut('/members/'+encodeURIComponent(u)+'/chatVault',null);return old;}}catch(e){}
  return null;
}
/* the account's keys are open: keep them for this app session, fold in this phone's old key, publish */
async function finish(u,blob,raw,salt,saved){
  var dev=null;try{dev=JSON.parse(lsG(keyName(u))||'null');}catch(e){}
  if(dev&&dev.priv&&dev.priv.d&&!hasKey(blob,dev.priv)){blob.old=(blob.old||[]).concat([dev.priv]);saved=false;}
  if(!saved)await upload(u,blob,raw,salt);
  try{await vaultPut(u,blob);}catch(e){}   /* not allowed here yet: the password lock above still holds the keys */
  lsS(keyName(u),null);
  sessSet(u,{blob:blob,raw:b64(raw),salt:b64(salt)});
  if(me()===u){E2E.user=u;E2E.plain={};await useBlob(blob);E2E.state='open';E2E.ready=Promise.resolve(true);}
  try{await publish(u,compact(blob.main));}catch(e){}   /* also right after sign-up, before the app has set ME */
  return 'ok';
}
/* "account u has this password": called with a password that was just checked or just set.
   opt.previous: the password before a reset; opt.fresh: start new keys (old messages stay locked). */
var PQ=Promise.resolve();
function chatPass(u,pass,opt){
  var p=PQ.then(function(){return chatPassNow(u,pass,opt||{});});
  PQ=p['catch'](function(){});
  return p;
}
async function chatPassNow(u,pass,opt){
  if(!SUB||!u||!pass)return 'off';
  var rec=await dbGet('/e2eKeys/'+u+'/acct'),cur=sessGet(u),salt,raw;
  if(rec&&rec.ct){
    var o=await openBlob(rec,pass);
    if(o){var added=await withPrev(u,pass,o.blob);return finish(u,o.blob,o.raw,o.salt,!added);}
    salt=rand(16);raw=await passRaw(pass,salt);
    /* the password changed while the chats were open here: lock them with the new one */
    if(cur&&cur.blob&&cur.blob.main)return finish(u,cur.blob,raw,salt,false);
    if(opt.previous){var o2=await openBlob(rec,opt.previous);if(!o2)return 'badprev';return finish(u,o2.blob,raw,salt,false);}
    if(opt.fresh){
      try{await dbPut('/e2eKeys/'+u+'/acctPrev',rec);}catch(e){}   /* kept, in case the old password turns up */
      return finish(u,{main:await newJwk(),old:[]},raw,salt,false);
    }
    if(me()===u)E2E.state='changed';
    return 'changed';
  }
  /* no account keys yet: this phone's key becomes the account's, so its chats keep opening */
  var dev=null;try{dev=JSON.parse(lsG(keyName(u))||'null');}catch(e){}
  salt=rand(16);raw=await passRaw(pass,salt);
  var blob=(cur&&cur.blob&&cur.blob.main)?cur.blob:{main:(dev&&dev.priv&&dev.priv.d)?dev.priv:await newJwk(),old:[]};
  return finish(u,blob,raw,salt,false);
}
W.mxChatPass=chatPass;
/* MAT-50: keys from the account's older locked copy (/e2eKeys/<u>/acctPrev, kept when new chats were started) that
   this password opens go into the account too, so messages from before open again. True when any key was added. */
async function withPrev(u,pass,blob){
  try{
    var prev=await dbGet('/e2eKeys/'+u+'/acctPrev');if(!prev||!prev.ct)return false;
    var o=await openBlob(prev,pass);if(!o||!o.blob)return false;
    var add=[o.blob.main].concat(o.blob.old||[]).filter(function(j){return j&&j.d&&!hasKey(blob,j);});
    if(!add.length)return false;
    blob.old=(blob.old||[]).concat(add);return true;
  }catch(e){return false;}
}

function loadKeys(u){
  if(!SUB||!u)return Promise.resolve(false);
  if(E2E.user===u&&E2E.ready)return E2E.ready;
  E2E.user=u;E2E.priv=null;E2E.pubC=null;E2E.keys={};E2E.shared={};E2E.plain={};E2E.blob=null;E2E.state='locked';
  E2E.ready=(async function(){
    var s=sessGet(u);
    if(!s||!s.blob||!s.blob.main){
      var b=await vaultGet(u);
      if(b===undefined)return false;   /* no vault access on this device yet: the password opens the chats, as in 1.2.7 */
      if(!b){
        /* no vault: keys locked with the password (typed once at the next sign-in), or no keys at all yet */
        if(await dbGet('/e2eKeys/'+u+'/acct'))return false;
        var dev=null;try{dev=JSON.parse(lsG(keyName(u))||'null');}catch(e){}
        b={main:(dev&&dev.priv&&dev.priv.d)?dev.priv:await newJwk(),old:[]};
        try{await vaultPut(u,b);}catch(e){return false;}
        lsS(keyName(u),null);
      }
      /* MAT-50: a key this phone made before (1.2.6 and older) opens its old messages: keep it in the account too */
      var dv=null;try{dv=JSON.parse(lsG(keyName(u))||'null');}catch(e){}
      if(dv&&dv.priv&&dv.priv.d&&!hasKey(b,dv.priv)){b.old=(b.old||[]).concat([dv.priv]);try{await vaultPut(u,b);lsS(keyName(u),null);}catch(e){}}
      s={blob:b,raw:'',salt:''};sessSet(u,s);
    }
    await useBlob(s.blob);E2E.state='open';
    await publish(u);
    return true;
  })()['catch'](function(e){console.warn('e2e keys',e);E2E.ready=null;return false;});
  return E2E.ready;
}
function publish(u,pubC){
  pubC=pubC||E2E.pubC;
  return W.fbGet('/e2eKeys/'+u+'/pub').then(function(cur){
    if(pubC&&cur!==pubC)return W.fbPut('/e2eKeys/'+u+'/pub',pubC).then(function(){W.fbPut('/e2eKeys/'+u+'/at',Date.now());});
  });
}
function theirPub(u){
  var c=E2E.pubs[u];
  if(c&&Date.now()-c.t<60000)return Promise.resolve(c.v);
  return W.fbGet('/e2eKeys/'+u+'/pub').then(function(v){v=(typeof v==='string'&&v.indexOf('.')>0)?v:null;E2E.pubs[u]={v:v,t:Date.now()};return v;});
}
async function aesFor(otherC,mineC){
  mineC=mineC||E2E.pubC;
  var id=mineC+'|'+otherC;
  if(E2E.shared[id])return E2E.shared[id];
  var other=await SUB.importKey('jwk',pubJwk(otherC),EC,false,[]);
  var bits=await SUB.deriveBits({name:'ECDH',public:other},E2E.keys[mineC],256);
  var hk=await SUB.importKey('raw',bits,'HKDF',false,['deriveKey']);
  var info=TE.encode('matix-chat-v1|'+[mineC,otherC].sort().join('|'));
  var k=await SUB.deriveKey({name:'HKDF',hash:'SHA-256',salt:TE.encode('matix-e2e'),info:info},hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  E2E.shared[id]=k;return k;
}
function aad(m){return TE.encode([m.from,m.to,m.type,m.at].join('|'));}
async function seal(msg,otherC){
  var k=await aesFor(otherC,E2E.pubC),iv=rand(12);
  var ct=await SUB.encrypt({name:'AES-GCM',iv:iv,additionalData:aad(msg)},k,TE.encode(msg.text));
  return {v:1,iv:b64(iv),ct:b64(ct),s:E2E.pubC,r:otherC};
}
async function open(m){
  var e=m.e2e;if(!e||!e.ct)return null;
  if(E2E.plain[e.ct]!==undefined)return E2E.plain[e.ct];
  if(E2E.state!=='open')return null;
  /* any of the account's keys (the current one, or an older phone's) */
  var mine=E2E.keys[e.s]?e.s:(E2E.keys[e.r]?e.r:null);
  if(!mine)return null;
  var other=mine===e.s?e.r:e.s;
  try{
    var k=await aesFor(other,mine);
    var pt=await SUB.decrypt({name:'AES-GCM',iv:unb64(e.iv),additionalData:aad(m)},k,unb64(e.ct));
    return (E2E.plain[e.ct]=TD.decode(pt));
  }catch(x){return null;}
}
/* decrypt a list of messages in place: m.text = plain text, m._lock = true when it cannot be opened here */
async function openAll(arr){
  if(E2E.user!==me())await loadKeys(me());else if(E2E.ready)await E2E.ready;
  for(var i=0;i<arr.length;i++){
    var m=arr[i];if(!m||!m.e2e||m.deleted)continue;
    var p=await open(m);
    if(p==null){m._lock=true;m.text='';}else{m.text=p;m._lock=false;}
    m._sealed=true;
  }
  return arr;
}
async function safetyCode(a,b){
  var h=await SUB.digest('SHA-256',TE.encode([a,b].filter(Boolean).sort().join('|')));
  var x=Array.prototype.map.call(new Uint8Array(h).slice(0,15),function(n){return ('00'+n).slice(-3);}).join('');
  return x.match(/.{5}/g).join(' ');
}

/* ---- passphrase backup: an extra copy of the account's current key, and a way to bring back an old phone's key ---- */
async function passKey(pass,salt){return aesRaw(await passRaw(pass,salt));}
async function backupKey(u,pass){
  var s=sessGet(u);if(!s||!s.blob||!s.blob.main)throw new Error('locked');
  var salt=rand(16),iv=rand(12);
  var k=await passKey(pass,salt);
  var ct=await SUB.encrypt({name:'AES-GCM',iv:iv},k,TE.encode(JSON.stringify(s.blob.main)));
  await W.fbPut('/e2eKeys/'+u+'/backup',{salt:b64(salt),iv:b64(iv),ct:b64(ct),at:Date.now()});
}
async function restoreKey(u,pass){
  var s=sessGet(u);if(!s||!s.blob||!s.blob.main)throw new Error('locked');
  var bk=await W.fbGet('/e2eKeys/'+u+'/backup');if(!bk||!bk.ct)throw new Error('nobackup');
  var k=await passKey(pass,unb64(bk.salt)),pt;
  try{pt=await SUB.decrypt({name:'AES-GCM',iv:unb64(bk.iv)},k,unb64(bk.ct));}catch(e){throw new Error('badpass');}
  var jwk=JSON.parse(TD.decode(pt)),blob=s.blob;
  if(!hasKey(blob,jwk))blob.old=(blob.old||[]).concat([jwk]);   /* the backed-up key opens its old messages too */
  await finish(u,blob,unb64(s.raw),unb64(s.salt),false);
}
/* sign-out: close the chats on this phone */
function closeChats(){
  try{for(var i=sessionStorage.length-1;i>=0;i--){var k=sessionStorage.key(i);if(k&&k.indexOf('mx_e2e_s_')===0)sessionStorage.removeItem(k);}}catch(e){}
  E2E.user=null;E2E.ready=null;E2E.keys={};E2E.priv=null;E2E.plain={};E2E.blob=null;E2E.state='locked';
}
W.mxChatClose=closeChats;

/* the lock screen: type the Matix password to open your chats */
var UNLOCK_OPEN=false;
function unlockDialog(done){
  var u=me();if(!u||!SUB||UNLOCK_OPEN)return;UNLOCK_OPEN=true;
  var changed=E2E.state==='changed';
  var ov=D.createElement('div');ov.className='mxe-lock';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  ov.innerHTML='<form class="mxe-box"><div class="mxe-ic">🔒</div><h2>'+esc(T('Your chats are locked'))+'</h2>'
    +'<p>'+esc(T('Your Math Chat messages belong to your account. Type your Matix password to open them on this device.'))+'</p>'
    +'<input id="mxeP" type="password" autocomplete="current-password" placeholder="'+esc(T('Your Matix password'))+'">'
    +'<div id="mxePrevW"'+(changed?'':' hidden')+'><p class="mxe-note">'+esc(T('Your password was changed. Type the password you had before, so your old chats open with the new one.'))+'</p>'
    +'<input id="mxePrev" type="password" autocomplete="off" placeholder="'+esc(T('Your previous password'))+'"></div>'
    +'<div class="err" id="mxeErr" role="alert"></div>'
    +'<button type="submit" class="btn" id="mxeGo">'+esc(T('Open my chats'))+'</button>'
    +'<button type="button" class="btn ghost" id="mxeX">'+esc(T('Not now'))+'</button>'
    +'<button type="button" class="mxe-link" id="mxeFresh"'+(changed?'':' hidden')+'>'+esc(T('I don\u2019t know my previous password: start new chats'))+'</button></form>';
  D.body.appendChild(ov);
  var f=ov.querySelector('form'),er=ov.querySelector('#mxeErr'),go=ov.querySelector('#mxeGo');
  function close(){UNLOCK_OPEN=false;ov.remove();}
  function showChanged(){ov.querySelector('#mxePrevW').hidden=false;ov.querySelector('#mxeFresh').hidden=false;}
  function after(res){
    if(res==='ok'||res==='fresh'){close();toast('🔓 '+T('Chats open'),'ok');try{if(W.MC&&W.MC.who)W.mcPull(true);}catch(e){}try{W.mcRefreshPreviews();}catch(e){}if($('muE2E'))drawE2ECard();if(done)done(true);return;}
    if(res==='changed'){showChanged();er.textContent=T('Your password was changed. Type your previous password too.');return;}
    if(res==='badprev'){er.textContent=T('That previous password is not right.');return;}
    er.textContent=T('Could not open your chats. Check your connection and try again.');
  }
  function run(opt){
    var p=ov.querySelector('#mxeP').value||'';er.textContent='';
    if(!p){er.textContent=T('Type your password.');return;}
    go.disabled=true;
    var check=typeof W.verifyPasswordOnly==='function'?W.verifyPasswordOnly:W.verifyPassword;
    Promise.resolve(check(u,p)).then(function(ok){
      if(!ok){er.textContent=T('Wrong password.');return;}
      return chatPass(u,p,opt).then(function(r){after(opt&&opt.fresh&&r==='ok'?'fresh':r);});
    })['catch'](function(){after('error');}).then(function(){go.disabled=false;});
  }
  f.onsubmit=function(e){e.preventDefault();var pv=ov.querySelector('#mxePrev').value||'';run(pv?{previous:pv}:{});};
  ov.querySelector('#mxeX').onclick=function(){close();if(done)done(false);};
  ov.querySelector('#mxeFresh').onclick=function(){
    var go2=function(){run({fresh:true});};
    if(W.customConfirm)W.customConfirm(T('Start new chats? Messages from before stay locked until you type your previous password.'),go2,{icon:'🔒'});else if(confirm(T('Start new chats? Messages from before stay locked until you type your previous password.')))go2();
  };
  setTimeout(function(){var i=ov.querySelector('#mxeP');if(i)i.focus();},50);
}
/* MAT-40: French for the chat lock */
if(W.trAdd)W.trAdd({"Older message":"Ancien message","This message is from before chats moved to your account, so it can't be opened here. New messages work as usual.":"Ce message date d’avant le passage des discussions à ton compte : il ne peut pas être ouvert ici. Les nouveaux messages marchent normalement."});
if(W.trAdd)W.trAdd({"Your chats are locked": "Tes conversations sont verrouillées", "Your Math Chat messages belong to your account. Type your Matix password to open them on this device.": "Tes messages Math Chat appartiennent à ton compte. Tape ton mot de passe Matix pour les ouvrir sur cet appareil.", "Your Matix password": "Ton mot de passe Matix", "Your password was changed. Type the password you had before, so your old chats open with the new one.": "Ton mot de passe a changé. Tape celui que tu avais avant, pour que tes anciennes conversations s’ouvrent avec le nouveau.", "Your previous password": "Ton ancien mot de passe", "Open my chats": "Ouvrir mes conversations", "Not now": "Pas maintenant", "I don’t know my previous password: start new chats": "Je ne connais pas mon ancien mot de passe : nouvelles conversations", "Chats open": "Conversations ouvertes", "Your password was changed. Type your previous password too.": "Ton mot de passe a changé. Tape aussi l’ancien.", "That previous password is not right.": "Cet ancien mot de passe n’est pas bon.", "Could not open your chats. Check your connection and try again.": "Impossible d’ouvrir tes conversations. Vérifie ta connexion et réessaie.", "Type your password.": "Tape ton mot de passe.", "Wrong password.": "Mot de passe incorrect.", "Start new chats? Messages from before stay locked until you type your previous password.": "Commencer de nouvelles conversations ? Les anciens messages restent verrouillés jusqu’à ce que tu tapes ton ancien mot de passe.", "Locked. Tap the lock bar above and type your password.": "Verrouillé. Touche la barre du cadenas en haut et tape ton mot de passe.", "Can't open this message with your account's chat key. If it came from an old phone, restore that phone's key in My User.": "Ce message ne s’ouvre pas avec la clé de ton compte. S’il vient d’un ancien téléphone, restaure la clé de ce téléphone dans Mon profil.", "Your chats are locked. Tap here and type your Matix password to open them.": "Tes conversations sont verrouillées. Touche ici et tape ton mot de passe Matix pour les ouvrir.", "Your chats are locked. Type your Matix password to open them on this device.": "Tes conversations sont verrouillées. Tape ton mot de passe Matix pour les ouvrir sur cet appareil.", "Math Chat messages are end-to-end encrypted. Your chat key belongs to your account and is locked with your Matix password, so your chats open on any device after you type it.": "Les messages Math Chat sont chiffrés de bout en bout. Ta clé appartient à ton compte et est verrouillée par ton mot de passe Matix : tes conversations s’ouvrent sur n’importe quel appareil après l’avoir tapé.", "Messages from an older phone that do not open? Back up that phone’s key with a passphrase in Matix on that phone, then restore it here. Use a passphrase that is NOT your Matix password.": "Des messages d’un ancien téléphone ne s’ouvrent pas ? Sauvegarde la clé de ce téléphone avec une phrase secrète dans Matix sur ce téléphone, puis restaure-la ici. Utilise une phrase secrète qui n’est PAS ton mot de passe Matix."},'fr');
W.MXE2E={load:loadKeys,openAll:openAll,backup:backupKey,restore:restoreKey,state:E2E,unlock:unlockDialog,pass:chatPass,close:closeChats};

/* ---- plug into Math Chat ---- */
function hookChat(){
  if(typeof W.mcSend!=='function'||W.mcSend.__e2e)return;
  var oldPreview=W.mcPreview;
  W.mcPreview=function(m){
    if(m&&m._lock)return '🔒 '+T('Older message');
    return oldPreview(m);
  };
  W.mcSend=function(type,text){
    var MC=W.MC;if(!MC.who)return;
    var u=MC.who,cid=W.mcId(me(),u),at=Date.now();
    text=String(text||'');if(text.length>1000){toast(T('Messages can be up to 1000 characters.'),'err');return false;}
    var msg={from:me(),to:u,type:type,text:text,at:at};
    var local={from:me(),to:u,type:type,text:text,at:at,_sealed:true};
    /* #32: shows as "sending…" at once, "Not sent, tap to retry" if it fails, and stays until the database has it */
    W.mcSendStart(cid,local);MC.msgs.push(local);W.mcPaint();
    if(navigator.onLine===false){W.mcSendFail(cid,local);return;}
    Promise.all([loadKeys(me()),theirPub(u)]).then(async function(r){
      var body=msg,sealed=false;
      /* MAT-40: chats locked on this device: open them first, never send this one unencrypted */
      if(SUB&&!r[0]&&r[1]){W.mcSendFail(cid,local);unlockDialog();return;}
      if(r[0]&&r[1]&&SUB){
        body={from:msg.from,to:msg.to,type:type,text:'',at:at,e2e:await seal(msg,r[1])};
        E2E.plain[body.e2e.ct]=text;sealed=true;
      }else local._sealed=false;
      var sent=await W.fbPost('/chats/'+cid+'/messages',body);
      if(!sent||!sent.name){W.mcSendFail(cid,local);return;}
      W.mcSendOk(cid,local);
      W.fbPut('/chatPing/'+u+'/'+me(), {at: at, name: W.mcName(me())});
      W.fbPut('/chats/'+cid+'/typing/'+me(),0);
      W.mcRead();
      W.fbPost('/notifications/'+u,{type:'chat',title:'💬 New message from '+W.mcName(me()),
        body:T('Open Math Chat to read it.'),
        at:at,from:me(),url:'/chat'});
      MC.last[u]=local;W.mcDrawList();
    })['catch'](function(){if(local._sending)W.mcSendFail(cid,local);});
  };
  W.mcSend.__e2e=1;
  W.mcPull=function(first){
    var MC=W.MC,u=MC.who;if(!u)return;
    var cid=W.mcId(me(),u);
    W.fbGet('/chats/'+cid+'/messages').then(function(o){
      /* offline, the read fails (null): keep what is on screen instead of emptying the chat */
      if(o===null&&MC.msgs.some(function(x){return x._k;}))return null;
      return openAll(W.mcArr(o));
    }).then(function(arr){
      if(!arr||MC.who!==u)return;
      arr=W.mcMergePend(cid,arr);
      var grew=arr.length!==MC.msgs.length;
      MC.msgs=arr;
      if(grew||first)W.mcPaint(first);
      if(arr.length){var last=arr[arr.length-1];MC.last[u]=last;if(last.from!==me()&&grew&&!first)W.mcRead();}
    });
    W.fbGet('/chatMeta/'+cid+'/read/'+u).then(function(r){MC.otherRead=r||0;});
    W.fbGet('/chats/'+cid+'/typing/'+u).then(function(t){
      MC.otherTyping=(typeof t==='number'&&t>1000000)?t:(t?Date.now():0);
      W.mcStatus();
    });
  };
  W.mcRefreshPreviews=function(){
    var MC=W.MC;
    W.mcPeople().slice(0,12).forEach(function(u){
      var cid=W.mcId(me(),u);
      W.fbGet('/chats/'+cid+'/messages').then(function(o){
        var arr=W.mcArr(o),last=arr.length?arr[arr.length-1]:null;
        return openAll(last?[last]:[]).then(function(){return arr;});
      }).then(function(arr){
        MC.last[u]=arr.length?arr[arr.length-1]:null;
        W.fbGet('/chatMeta/'+cid+'/read/'+me()).then(function(rd){
          rd=rd||0;var n=0;arr.forEach(function(m){if(m.from!==me()&&(m.at||0)>rd)n++;});
          MC.unread[u]=n;
          if(W.mcAlive()&&MC.who!==u)W.mcDrawList();
        });
      });
    });
  };
  W.mcDelete=function(k){
    var MC=W.MC;if(!MC.who||!k)return;
    W.fbPatch('/chats/'+W.mcId(me(),MC.who)+'/messages/'+k,{deleted:true,text:'',e2e:null}).then(function(){
      MC.msgs=MC.msgs.filter(function(x){return x._k!==k;});
      W.mcPaint(true);W.mcRefreshPreviews();
      toast('🗑️ '+T('Message deleted'));
    })['catch'](function(){toast(T('Could not delete — check your internet'),'err');});
  };
  var oldPaint=W.mcPaint;
  W.mcPaint=function(jump){
    var MC=W.MC;
    var locked=E2E.state!=='open';
    MC.msgs.forEach(function(m){if(m._lock)m.text='🔒 '+(locked?T('Locked. Tap the lock bar above and type your password.'):T("This message is from before chats moved to your account, so it can't be opened here. New messages work as usual."));});
    var r=oldPaint.apply(this,arguments);
    var box=$('mcMsgs');if(!box||!MC.who)return r;
    var b=box.querySelector('.mc-enc'),who=MC.who;
    if(b&&SUB&&E2E.state!=='open'){
      b.style.cursor='pointer';
      b.textContent='🔒 '+T('Your chats are locked. Tap here and type your Matix password to open them.');
      b.onclick=function(){unlockDialog();};
    }else if(b&&E2E.pubs[who]){
      b.style.cursor='pointer';
      var pub=E2E.pubs[who]&&E2E.pubs[who].v;
      b.textContent=pub&&E2E.pubC?('🔒 '+T('End-to-end encrypted. Only you and')+' '+W.mcName(who)+' '+T('can read these messages. Tap to verify.'))
        :('🔓 '+W.mcName(who)+' '+T('has not updated Matix yet, so messages to them are only scrambled, not end-to-end encrypted.'));
      b.onclick=function(){
        safetyCode(E2E.pubC,pub).then(function(code){
          W.customConfirm?W.customConfirm(T('Safety code for this chat')+':\n\n'+code+'\n\n'+T('Compare it with')+' '+W.mcName(who)+T("'s phone. If it matches, nobody is in the middle."),function(){},{icon:'🔒',okText:'OK'}):alert(code);
        });
      };
    }
    MC.msgs.forEach(function(m){if(m._lock)m.text='';});
    return r;
  };
  /* add-friend button in the chat header */
  var oldOpen=W.mcOpen;
  W.mcOpen=function(u){
    var r=oldOpen.apply(this,arguments);
    theirPub(u).then(function(){if(W.MC.who===u)W.mcPaint();});
    loadKeys(me()).then(function(ok){if(!ok&&SUB&&!ASKED){ASKED=true;unlockDialog();}});
    var top=D.querySelector('#mcMain .mc-top');
    if(top&&!$('mcFriendBtn')){
      var b=D.createElement('button');b.className='mc-callbtn';b.id='mcFriendBtn';b.title=T('Friends');
      top.insertBefore(b,$('mcCallBtn'));
      friendBtn(b,u);
    }
    return r;
  };
}

/* MAT-40: sign in / join / any password check opens the account's chats; sign-out closes them */
var ASKED=false;
function hookAuth(){
  ['doSignIn','doJoin'].forEach(function(n){
    var f=W[n];if(typeof f!=='function'||f.__e2e)return;
    W[n]=function(rawU,pass){return f.apply(this,arguments).then(function(r){
      if(r===true||r==='ok'){var u=typeof W.normUser==='function'?W.normUser(rawU):me();if(u&&pass)chatPass(u,pass)['catch'](function(){});}
      return r;
    });};
    W[n].__e2e=1;
  });
  var v=W.verifyPassword;
  if(typeof v==='function'&&!v.__e2e){
    W.verifyPasswordOnly=v;
    W.verifyPassword=function(u,pass){return v.apply(this,arguments).then(function(ok){
      if(ok&&u&&u===me()&&SUB)chatPass(u,pass)['catch'](function(){});
      return ok;
    });};
    W.verifyPassword.__e2e=1;
  }
  var c=W.clearUser;
  if(typeof c==='function'&&!c.__e2e){W.clearUser=function(){closeChats();return c.apply(this,arguments);};W.clearUser.__e2e=1;}
}

/* =====================================================================
   2. FRIENDS
   ===================================================================== */
var FR={mine:{},inbox:{},sent:{},t:0};
function frLoad(force){
  var u=me();if(!u)return Promise.resolve(FR);
  if(!force&&Date.now()-FR.t<8000)return Promise.resolve(FR);
  return Promise.all([W.fbGet('/friends/'+u),W.fbGet('/friendReq/'+u),W.fbGet('/friendSent/'+u)]).then(function(r){
    FR.mine=r[0]||{};FR.inbox=r[1]||{};FR.sent=r[2]||{};FR.t=Date.now();return FR;
  });
}
function frState(v){return FR.mine[v]?'friend':(FR.inbox[v]?'incoming':(FR.sent[v]?'sent':'none'));}
function frAdd(v){
  var u=me(),at=Date.now();if(!u||!v||u===v)return Promise.resolve();
  if(FR.inbox[v])return frAccept(v);
  FR.sent[v]={at:at};
  return Promise.all([W.fbPut('/friendReq/'+v+'/'+u,{at:at}),W.fbPut('/friendSent/'+u+'/'+v,{at:at}),
    W.fbPost('/notifications/'+v,{type:'friend',title:'🤝 '+name(u)+' '+T('wants to be your friend'),body:T('Open Friends to accept.'),at:at,from:u})])
    .then(function(){toast('🤝 '+T('Friend request sent to')+' '+name(v),'ok');});
}
function frAccept(v){
  var u=me(),at=Date.now();
  FR.mine[v]={at:at};delete FR.inbox[v];
  return Promise.all([W.fbPut('/friends/'+u+'/'+v,{at:at}),W.fbPut('/friends/'+v+'/'+u,{at:at}),
    W.fbPut('/friendReq/'+u+'/'+v,null),W.fbPut('/friendSent/'+v+'/'+u,null),
    W.fbPut('/learn/friends/'+u+'/'+v,true),W.fbPut('/learn/friends/'+v+'/'+u,true),
    W.fbPost('/notifications/'+v,{type:'friend',title:'🎉 '+name(u)+' '+T('accepted your friend request'),body:'',at:at,from:u})])
    .then(function(){toast('🎉 '+T('You and')+' '+name(v)+' '+T('are now friends'),'ok');});
}
function frDecline(v){
  var u=me();delete FR.inbox[v];
  return Promise.all([W.fbPut('/friendReq/'+u+'/'+v,null),W.fbPut('/friendSent/'+v+'/'+u,null)]);
}
function frCancel(v){
  var u=me();delete FR.sent[v];
  return Promise.all([W.fbPut('/friendReq/'+v+'/'+u,null),W.fbPut('/friendSent/'+u+'/'+v,null)]);
}
function frRemove(v){
  var u=me();delete FR.mine[v];
  return Promise.all([W.fbPut('/friends/'+u+'/'+v,null),W.fbPut('/friends/'+v+'/'+u,null),
    W.fbPut('/learn/friends/'+u+'/'+v,null),W.fbPut('/learn/friends/'+v+'/'+u,null)]);
}
var PROF={};
W.mxSocialProf=function(u,p){PROF[u]=p;};   /* MAT-59: a Rewards shop purchase updates this copy too */
function name(u){var p=PROF[u]||(W.MC&&W.MC.profiles&&W.MC.profiles[u]);return (p&&p.displayName)||u;}
function avatar(u){
  var p=PROF[u]||{};
  var pic=typeof W.profileImg==='function'?W.profileImg(p):(p.profileImage||p.photo||'');   /* MAT-55: photo, else the 3D avatar */
  var inner=pic?('<img src="'+esc(pic)+'" alt="">'):(p.emoji?esc(p.emoji):esc(name(u).charAt(0).toUpperCase()));
  return '<div class="mc-av'+(typeof W.mxFrameCls==='function'?W.mxFrameCls(p):'')+'"'+(p.color?' style="background:'+esc(p.color)+'"':'')+'>'+inner+'</div>';
}
function friendBtn(b,v){
  function paint(){
    var s=frState(v);
    b.textContent=s==='friend'?'🤝':(s==='incoming'?'✅':(s==='sent'?'⏳':'➕'));
    b.title=T(s==='friend'?'Friends':(s==='incoming'?'Accept friend request':(s==='sent'?'Request sent':'Add friend')));
  }
  frLoad().then(paint);paint();
  b.onclick=function(){
    var s=frState(v),p;
    if(s==='friend'){if(!confirm(T('Remove')+' '+name(v)+' '+T('from your friends?')))return;p=frRemove(v);}
    else if(s==='sent')p=frCancel(v);
    else p=frAdd(v);
    p.then(paint);paint();
  };
}
function renderFriends(c){
  var u=me();
  if(!u){c.innerHTML='<div class="empty" style="padding-top:110px"><div class="big">🤝</div>'+esc(T('Sign in to add friends.'))+'</div>';return;}
  c.innerHTML='<div class="wrap mxs-fr"><div class="page-title"><span class="emoji">'+W.mxNav('friends',24)+'</span>'+esc(T('Friends'))+'</div>'
    +'<div class="page-sub">'+esc(T('Add club members as friends, accept requests and jump into an encrypted chat.'))+'</div>'
    +'<input class="mc-search" id="frQ" placeholder="'+esc(T('Search the club…'))+'" style="width:100%;margin:6px 0 14px">'
    +'<div id="frBody"><div class="u-loading">'+esc(T('Loading…'))+'</div></div></div>';
  var q='';
  Promise.all([frLoad(true),(W.fbMembers?W.fbMembers():W.fbGet('/members')),W.fbGet('/profiles')]).then(function(r){
    var members=Object.keys(r[1]||{});
    PROF=r[2]||{};
    function row(v){
      var s=frState(v),btns;
      if(s==='friend')btns='<button class="btn sm" data-a="chat" data-u="'+esc(v)+'">💬 '+esc(T('Chat'))+'</button><button class="btn ghost sm" data-a="rm" data-u="'+esc(v)+'">'+esc(T('Remove'))+'</button>';
      else if(s==='incoming')btns='<button class="btn sm" data-a="ok" data-u="'+esc(v)+'">✅ '+esc(T('Accept'))+'</button><button class="btn ghost sm" data-a="no" data-u="'+esc(v)+'">'+esc(T('Decline'))+'</button>';
      else if(s==='sent')btns='<button class="btn ghost sm" data-a="cancel" data-u="'+esc(v)+'">⏳ '+esc(T('Cancel request'))+'</button>';
      else btns='<button class="btn sm" data-a="add" data-u="'+esc(v)+'">➕ '+esc(T('Add friend'))+'</button>';
      return '<div class="mxs-row">'+avatar(v)+'<div class="mxs-mid"><b>'+esc(name(v))+'</b><small>@'+esc(v)+'</small></div><div class="mxs-btns">'+btns+'</div></div>';
    }
    function sect(title,list,empty){
      return '<h3 class="mxa-h" style="margin:18px 0 8px">'+title+' <span class="mxs-n">'+list.length+'</span></h3>'
        +(list.length?list.map(row).join(''):'<div class="mxs-empty">'+esc(empty)+'</div>');
    }
    function draw(){
      var b=$('frBody');if(!b)return;
      var others=members.filter(function(v){return v!==u;});
      var match=function(v){return !q||v.indexOf(q)>-1||name(v).toLowerCase().indexOf(q)>-1;};
      var inc=Object.keys(FR.inbox).filter(match),fr=Object.keys(FR.mine).filter(match),sent=Object.keys(FR.sent).filter(match);
      var rest=others.filter(function(v){return frState(v)==='none'&&match(v);});
      b.innerHTML=(inc.length?sect('📨 '+esc(T('Friend requests')),inc,''):'')
        +sect('🤝 '+esc(T('Your friends')),fr,T('No friends yet — add someone below!'))
        +(sent.length?sect('⏳ '+esc(T('Waiting for them')),sent,''):'')
        +sect('👥 '+esc(T('Everyone in the club')),rest,T('Nobody matches that.'));
      b.querySelectorAll('button[data-a]').forEach(function(btn){
        btn.onclick=function(){
          var v=btn.dataset.u,a=btn.dataset.a,p;
          if(a==='chat'){W.openTab({kind:'chat',refId:v});return;}
          if(a==='add')p=frAdd(v);else if(a==='ok')p=frAccept(v);else if(a==='no')p=frDecline(v);
          else if(a==='cancel')p=frCancel(v);else if(a==='rm'){if(!confirm(T('Remove')+' '+name(v)+' '+T('from your friends?')))return;p=frRemove(v);}
          btn.disabled=true;Promise.resolve(p).then(draw);
        };
      });
    }
    if($('frQ'))$('frQ').oninput=function(){q=(this.value||'').toLowerCase().trim();draw();};
    draw();
  });
}
W.renderFriends=renderFriends;W.MXFriends={load:frLoad,add:frAdd,accept:frAccept,remove:frRemove,state:frState};

function hookTabs(){
  if(W.STATIC&&!W.findSection('friends'))W.STATIC.push({kind:'friends',icon:'🤝',name:'Friends'});
  var rc=W.renderContent;if(rc.__mxsoc)return;
  W.renderContent=function(){
    var t=W.activeTab&&W.activeTab();
    if(t&&t.kind==='friends'){var c=$('content');renderFriends(c);try{W.lxDockSync();}catch(e){}return;}
    if(t&&t.kind==='myuser'){var r0=rc.apply(this,arguments);setTimeout(addMyUserCards,0);return r0;}
    return rc.apply(this,arguments);
  };
  W.renderContent.__mxsoc=1;
}

/* =====================================================================
   3. BOTTOM MENU (customisable from My User)
   ===================================================================== */
var DOCK_KEY='matix_dock_items';
var DOCK_ALL=[
  {k:'home',i:'⌂',l:'Home'},{k:'learn',i:'🦉',l:'Learn'},{k:'games',i:'🎮',l:'Games'},
  {k:'search',i:'🔍',l:'Search'},{k:'messages',i:'🔔',l:'Inbox'},{k:'myuser',i:'👤',l:'My User'},
  {k:'chat',i:'🧮',l:'Math Chat'},{k:'friends',i:'🤝',l:'Friends'},
  {k:'points',i:'⭐',l:'Points'},{k:'ideas',i:'💡',l:'Ideas'},{k:'translate',i:'🌐',l:'Translator'},
  {k:'discussions',i:'💬',l:'Discussions'},{k:'users',i:'👥',l:'Users'},{k:'theme',i:'🎨',l:'Theme'},
  {k:'bugs',i:'🐞',l:'Bugs'}
];
var DOCK_DEFAULT=['home','learn','chat','myuser']; /* MAT-44: Home, Learn, Chat, Me + More (Inbox is in More, with a red dot when there is news) */
var DOCK_MAX=6;
function dockItems(){
  var v=null;try{v=JSON.parse(lsG(DOCK_KEY)||'null');}catch(e){}
  if(!Array.isArray(v)||!v.length)v=DOCK_DEFAULT.slice();
  return v.filter(function(k){return DOCK_ALL.some(function(a){return a.k===k;});}).slice(0,DOCK_MAX);
}
function dockBuild(){
  var dock=$('lbDock');if(!dock)return;
  dock.querySelectorAll('button[data-dock]').forEach(function(b){b.remove();});
  dockItems().forEach(function(k){
    var a=DOCK_ALL.filter(function(x){return x.k===k;})[0];
    var b=D.createElement('button');b.dataset.dock=k;
    b.innerHTML='<span>'+W.mxNav(a.k,22,a.i)+'</span><small>'+esc(T(a.l))+'</small>';
    b.onclick=function(){if(k==='search'){W.openPalette();return;}W.openTab({kind:k});};
    dock.appendChild(b);
  });
  try{W.lxDockSync();}catch(e){}
  try{W.mxBetaDecorate&&W.mxBetaDecorate();}catch(e){}
}
W.mxDockBuild=dockBuild;

function addMyUserCards(){
  var wrap=D.querySelector('.mxa-me');if(!wrap||$('muDock'))return;
  if(W.mxUpdate)W.mxUpdate.ownerCard(wrap);   /* owner only: App updates */
  var s1=D.createElement('section');s1.className='card mxa-sec';s1.id='muDock';s1.style.marginTop='16px';
  var s3=D.createElement('section');s3.className='card mxa-sec';s3.id='muFriends';s3.style.marginTop='16px';
  wrap.appendChild(s1);wrap.appendChild(s3);
  /* the full logo closes the page, after every card */
  if(!$('muLogo')){var lg=D.createElement('div');lg.id='muLogo';
    lg.innerHTML='<img class="d" src="svg/brand/matix-full-logo-dark.svg" alt="Matix the math club, by Ghadi"><img class="l" src="svg/brand/matix-full-logo-light.svg" alt="Matix the math club, by Ghadi">';
    wrap.parentNode.appendChild(lg);}
  drawDockCard();drawFriendsCard();   /* MAT-50: no "Encrypted chat" box any more: chats go with the account, no key to manage */
}
function drawDockCard(){
  var box=$('muDock');if(!box)return;
  var on=dockItems();
  var list=on.concat(DOCK_ALL.map(function(a){return a.k;}).filter(function(k){return on.indexOf(k)<0;}));
  box.innerHTML='<h3 class="mxa-h">'+W.mxNav('pin')+' '+esc(T('Bottom menu'))+'</h3><div class="mxa-sub">'
    +esc(T('Pick what shows in the mini bottom menu (up to'))+' '+DOCK_MAX+') '+esc(T('and use the arrows to change the order.'))+'</div>'
    +'<div class="mxs-dock">'+list.map(function(k,i){
      var a=DOCK_ALL.filter(function(x){return x.k===k;})[0],sel=on.indexOf(k)>-1;
      return '<div class="mxs-dk'+(sel?' on':'')+'"><label><input type="checkbox" data-k="'+k+'"'+(sel?' checked':'')+'> <span>'+W.mxNav(a.k,20,a.i)+'</span> '+esc(T(a.l))+'</label>'
        +(sel?'<span class="mxs-arr"><button type="button" data-up="'+k+'"'+(i===0?' disabled':'')+'>▲</button><button type="button" data-dn="'+k+'"'+(i===on.length-1?' disabled':'')+'>▼</button></span>':'')+'</div>';
    }).join('')+'</div>'
    +'<label class="mxs-dk on" style="margin-top:10px"><span><input type="checkbox" id="muDockAlways"'+((W.mxMenu&&W.mxMenu.always())?' checked':'')+'> '+esc(T('Always show the bottom menu'))+'</span></label>'
    +'<div class="mxa-btns" style="margin-top:12px"><button class="btn ghost sm" id="muDockReset">'+esc(T('Reset to default'))+'</button></div>';
  function save(v){lsS(DOCK_KEY,JSON.stringify(v));W.mxDockBuild();drawDockCard();}
  box.querySelectorAll('input[data-k]').forEach(function(cb){
    cb.onchange=function(){
      var v=dockItems(),k=cb.dataset.k;
      if(cb.checked){if(v.length>=DOCK_MAX){cb.checked=false;toast(T('The menu holds up to')+' '+DOCK_MAX+' '+T('items'),'err');return;}v.push(k);}
      else{if(v.length<=1){cb.checked=true;toast(T('Keep at least one item'),'err');return;}v=v.filter(function(x){return x!==k;});}
      save(v);
    };
  });
  box.querySelectorAll('button[data-up],button[data-dn]').forEach(function(b){
    b.onclick=function(){
      var v=dockItems(),k=b.dataset.up||b.dataset.dn,i=v.indexOf(k),j=b.dataset.up?i-1:i+1;
      if(i<0||j<0||j>=v.length)return;var t=v[i];v[i]=v[j];v[j]=t;save(v);
    };
  });
  if($('muDockReset'))$('muDockReset').onclick=function(){save(DOCK_DEFAULT.slice());toast(T('Bottom menu reset'),'ok');};
  if($('muDockAlways'))$('muDockAlways').onchange=function(){if(W.mxMenu)W.mxMenu.setAlways(this.checked);};
}
function drawE2ECard(){
  var box=$('muE2E');if(!box)return;var u=me();
  if(!SUB){box.innerHTML='<h3 class="mxa-h">🔒 '+esc(T('Encrypted chat'))+'</h3><p class="mxa-note">'+esc(T('This device does not support encryption.'))+'</p>';return;}
  if(E2E.user===u&&E2E.state!=='open'){
    box.innerHTML='<h3 class="mxa-h">🔒 '+esc(T('Encrypted chat'))+'</h3><div class="mxa-sub">'+esc(T('Your chats are locked. Type your Matix password to open them on this device.'))+'</div>'
      +'<div class="mxa-btns" style="margin-top:10px"><button class="btn" id="muUnlock">🔓 '+esc(T('Open my chats'))+'</button></div>';
    if($('muUnlock'))$('muUnlock').onclick=function(){unlockDialog();};
    return;
  }
  if(E2E.user!==u){loadKeys(u).then(function(){if(box.isConnected)drawE2ECard();});}
  box.innerHTML='<h3 class="mxa-h">🔒 '+esc(T('Encrypted chat'))+'</h3><div class="mxa-sub">'+esc(T('Math Chat messages are end-to-end encrypted. Your chat key belongs to your account and is locked with your Matix password, so your chats open on any device after you type it.'))+'</div>'
    +'<div class="mxa-kv"><span>'+esc(T('Your key code'))+'</span><b id="muKeyCode">…</b></div>'
    +'<p class="mxa-note">'+esc(T('Messages from an older phone that do not open? Back up that phone\u2019s key with a passphrase in Matix on that phone, then restore it here. Use a passphrase that is NOT your Matix password.'))+'</p>'
    +'<input id="muBkPass" type="password" placeholder="'+esc(T('Backup passphrase (8+ characters)'))+'" autocomplete="new-password">'
    +'<div class="mxa-btns" style="margin-top:10px"><button class="btn" id="muBk">💾 '+esc(T('Back up my key'))+'</button><button class="btn ghost" id="muRs">♻️ '+esc(T('Restore from backup'))+'</button></div><div class="err" id="muBkErr"></div>';
  loadKeys(u).then(function(){return safetyCode(E2E.pubC,null);}).then(function(c){if($('muKeyCode'))$('muKeyCode').textContent=c;});
  function pass(){var p=$('muBkPass').value||'';if(p.length<8){$('muBkErr').textContent=T('Use at least 8 characters.');return null;}$('muBkErr').textContent='';return p;}
  if($('muBk'))$('muBk').onclick=function(){var p=pass();if(!p)return;var b=this;b.disabled=true;
    loadKeys(u).then(function(){return backupKey(u,p);}).then(function(){toast('💾 '+T('Chat key backed up'),'ok');})
    ['catch'](function(){var er=$('muBkErr');if(er)er.textContent=T('Could not back up. Check your connection.');}).then(function(){b.disabled=false;});};
  if($('muRs'))$('muRs').onclick=function(){var p=pass();if(!p)return;var b=this;b.disabled=true;
    restoreKey(u,p).then(function(){toast('♻️ '+T('Chat key restored'),'ok');drawE2ECard();})
    ['catch'](function(e){var er=$('muBkErr');if(er)er.textContent=T(e.message==='nobackup'?'No backup found for your account yet.':(e.message==='badpass'?'That passphrase is wrong.':'Could not restore. Check your connection.'));})
    .then(function(){b.disabled=false;});};
}
function drawFriendsCard(){
  var box=$('muFriends');if(!box)return;
  frLoad(true).then(function(){
    /* MAT-38: My User may be gone (another tab, or drawn again) by the time the friends list arrives */
    if(!box.isConnected)return;
    var n=Object.keys(FR.mine).length,r=Object.keys(FR.inbox).length;
    box.innerHTML='<h3 class="mxa-h">🤝 '+esc(T('Friends'))+'</h3>'
      +'<div class="mxa-kv"><span>'+esc(T('Friends'))+'</span><b>'+n+'</b></div>'
      +'<div class="mxa-kv"><span>'+esc(T('Friend requests'))+'</span><b>'+r+'</b></div>'
      +'<div class="mxa-btns" style="margin-top:10px"><button class="btn" id="muFrOpen">🤝 '+esc(T('Open Friends'))+'</button></div>';
    var open=box.querySelector('#muFrOpen');if(open)open.onclick=function(){W.openTab({kind:'friends'});};
  });
}

/* ---------- styles ---------- */
var css=D.createElement('style');
css.textContent='.mxe-lock{position:fixed;inset:0;z-index:100010;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,8,30,.6)}'
 +'.mxe-box{width:100%;max-width:380px;background:var(--card,#fff);color:var(--text,#111);border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.35)}'
 +'.mxe-box h2{margin:0;font-size:1.25rem}.mxe-box p{margin:0;color:var(--muted,#555);line-height:1.45}.mxe-ic{font-size:2rem}.mxe-note{font-size:.9rem}'
 +'.mxe-box input{padding:11px 12px;border:1px solid var(--border,#ccc);border-radius:12px;font:inherit;background:var(--bg2,#fff);color:inherit}'
 +'.mxe-link{border:0;background:none;color:var(--brand,#8b5cf6);font:inherit;font-weight:700;cursor:pointer;text-decoration:underline;padding:4px 0}'
 +'.mxs-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--border);border-radius:14px;margin-bottom:8px;background:var(--card)}'
 +'.mxs-mid{flex:1;min-width:0;display:flex;flex-direction:column}.mxs-mid small{color:var(--muted)}'
 +'.mxs-btns{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}'
 +'.mxs-n{font-size:.75rem;color:var(--muted);font-weight:600}.mxs-empty{color:var(--muted);font-size:.88rem;padding:6px 2px}'
 +'.mxs-dock{display:flex;flex-direction:column;gap:6px;margin-top:10px}'
 +'.mxs-dk{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border:1px solid var(--border);border-radius:12px}'
 +'.mxs-dk.on{border-color:var(--mxa-accent,#5b8def)}.mxs-dk label{display:flex;align-items:center;gap:8px;cursor:pointer;flex:1}'
 +'.mxs-arr{display:flex;gap:4px}.mxs-arr button{width:30px;height:28px;border-radius:8px;border:1px solid var(--border);background:transparent;color:inherit}'
 +'.mxs-arr button:disabled{opacity:.3}'
 +'@media (max-width:520px){.mxs-row{flex-wrap:wrap}.mxs-btns{width:100%;justify-content:flex-start}}';
D.head.appendChild(css);

/* ---------- translations for the new strings ---------- */
(function(){
  var X={
   ar:{'Friends':'الأصدقاء','Add friend':'أضف صديقًا','Accept':'قبول','Decline':'رفض','Remove':'إزالة','Chat':'دردشة','Cancel request':'إلغاء الطلب','Friend requests':'طلبات الصداقة','Your friends':'أصدقاؤك','Waiting for them':'بانتظار الرد','Everyone in the club':'كل أعضاء النادي','Open Friends':'افتح الأصدقاء','Bottom menu':'القائمة السفلية','Reset to default':'إعادة الضبط','Encrypted chat':'دردشة مشفرة','Encrypted message':'رسالة مشفرة','Your key code':'رمز مفتاحك','Back up my key':'انسخ مفتاحي احتياطيًا','Restore from backup':'استعادة من النسخة الاحتياطية','Chat key backed up':'تم نسخ مفتاح الدردشة','Chat key restored':'تمت استعادة مفتاح الدردشة','My User':'حسابي','Inbox':'الوارد','Learn':'تعلّم','Counting & place value':'العد والقيمة المنزلية','Adding & subtracting':'الجمع والطرح','Times & dividing':'الضرب والقسمة','Time & shapes':'الوقت والأشكال','Sign in to add friends.':'سجّل الدخول لإضافة أصدقاء.','No friends yet — add someone below!':'لا أصدقاء بعد — أضف أحدًا بالأسفل!'},
   fr:{'Friends':'Amis','Add friend':'Ajouter en ami','Accept':'Accepter','Decline':'Refuser','Remove':'Retirer','Chat':'Discuter','Cancel request':'Annuler la demande','Friend requests':"Demandes d'ami",'Your friends':'Tes amis','Waiting for them':'En attente','Everyone in the club':'Tout le club','Open Friends':'Ouvrir Amis','Bottom menu':'Menu du bas','Reset to default':'Réinitialiser','Encrypted chat':'Chat chiffré','Encrypted message':'Message chiffré','Your key code':'Code de ta clé','Back up my key':'Sauvegarder ma clé','Restore from backup':'Restaurer la sauvegarde','Chat key backed up':'Clé sauvegardée','Chat key restored':'Clé restaurée','My User':'Mon compte','Inbox':'Boîte','Learn':'Apprendre','Counting & place value':'Compter et valeur de position','Adding & subtracting':'Additionner et soustraire','Times & dividing':'Multiplier et diviser','Time & shapes':"L'heure et les formes",'Sign in to add friends.':'Connecte-toi pour ajouter des amis.','No friends yet — add someone below!':"Pas encore d'amis — ajoutes-en un ci-dessous !"},
   es:{'Friends':'Amigos','Add friend':'Añadir amigo','Accept':'Aceptar','Decline':'Rechazar','Remove':'Quitar','Chat':'Chatear','Cancel request':'Cancelar solicitud','Friend requests':'Solicitudes de amistad','Your friends':'Tus amigos','Waiting for them':'Esperando respuesta','Everyone in the club':'Todo el club','Open Friends':'Abrir Amigos','Bottom menu':'Menú inferior','Reset to default':'Restablecer','Encrypted chat':'Chat cifrado','Encrypted message':'Mensaje cifrado','Your key code':'Código de tu clave','Back up my key':'Guardar mi clave','Restore from backup':'Restaurar copia','Chat key backed up':'Clave guardada','Chat key restored':'Clave restaurada','My User':'Mi cuenta','Inbox':'Bandeja','Learn':'Aprender','Counting & place value':'Contar y valor posicional','Adding & subtracting':'Sumar y restar','Times & dividing':'Multiplicar y dividir','Time & shapes':'La hora y las formas','Sign in to add friends.':'Inicia sesión para añadir amigos.','No friends yet — add someone below!':'Aún no tienes amigos: ¡añade a alguien abajo!'}
  };
  try{if(typeof W.I18N!=='object')return;Object.keys(X).forEach(function(l){var d=W.I18N[l]||(W.I18N[l]={});Object.keys(X[l]).forEach(function(k){if(d[k]===undefined)d[k]=X[l][k];});});}catch(e){}
})();

/* ---------- start ---------- */
function boot(){
  hookChat();hookAuth();hookTabs();W.mxDockBuild();
  if(me())loadKeys(me());
  /* friend requests show up as a red count on the Friends button */
  setInterval(function(){
    if(!me())return;
    frLoad().then(function(){
      var n=Object.keys(FR.inbox).length,b=D.querySelector('#lbDock button[data-dock="friends"] small');
      if(b)b.textContent=T('Friends')+(n?' ('+n+')':'');
    });
  },30000);
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);else boot();
})();
