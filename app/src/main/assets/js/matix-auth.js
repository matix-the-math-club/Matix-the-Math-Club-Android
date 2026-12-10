/* =====================================================================
   Matix 1.2.5: Firebase Authentication (step 1 of locking the database).

   Every member gets a Firebase Auth account behind the scenes:
     email    = <username>@users.matixthemathclub.com  (never shown, never emailed)
     password = the member's own Matix password
   After sign-in, every database call carries ?auth=<token>, so the database
   rules can check who is writing (step 2, see firebase-rules.json).

   Old accounts move over by themselves: the first time they sign in with this
   version, their Auth account is made with the password they just typed.

   OFF until MX_FB_API_KEY is filled in (Firebase console → Project settings →
   General → Web API key). While it is empty, nothing here changes anything.
   ===================================================================== */
(function(W){
'use strict';
var MX_FB_API_KEY='';
var ON=!!MX_FB_API_KEY;
var IDT='https://identitytoolkit.googleapis.com/v1/accounts:';
var STS='https://securetoken.googleapis.com/v1/token?key=';
var DB='https://matix-1d538-default-rtdb.firebaseio.com';
var RT_KEY='mx_auth_rt_';
var mem={u:null,tok:null,exp:0,uid:null};

function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}}
function curUser(){try{return (typeof W.getUser==='function'&&W.getUser())||W.ME||null;}catch(e){return null;}}
function mail(u){return String(u)+'@users.matixthemathclub.com';}
function post(url,body){
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    .then(function(r){return r.json().then(function(j){if(!r.ok){var e=new Error((j&&j.error&&j.error.message)||('auth '+r.status));e.code=e.message;throw e;}return j;});});
}
function keep(u,j){
  mem.u=u;mem.tok=j.idToken||j.id_token;mem.uid=j.localId||j.user_id;
  mem.exp=Date.now()+((+(j.expiresIn||j.expires_in)||3600)-120)*1000;
  ls(RT_KEY+u,j.refreshToken||j.refresh_token);
}
/* a fresh token for the signed-in member, or null (then calls go out without one, as before) */
function token(){
  if(!ON)return Promise.resolve(null);
  var u=curUser();if(!u)return Promise.resolve(null);
  if(mem.u===u&&mem.tok&&Date.now()<mem.exp)return Promise.resolve(mem.tok);
  var rt=ls(RT_KEY+u);if(!rt)return Promise.resolve(null);
  return fetch(STS+MX_FB_API_KEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(rt)})
    .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error('refresh');return j;});})
    .then(function(j){keep(u,j);return mem.tok;})
    ['catch'](function(){return null;});
}
/* add the token to a database address */
W.mxDbUrl=function(url){
  if(!ON||String(url).indexOf('firebaseio.com')<0)return Promise.resolve(url);
  return token().then(function(t){return t?url+(url.indexOf('?')<0?'?':'&')+'auth='+encodeURIComponent(t):url;});
};
/* after the Matix password was checked: sign in to Firebase Auth, or make the Auth account */
function link(u,pass){
  if(!ON||!u||!pass)return Promise.resolve(false);
  return post(IDT+'signInWithPassword?key='+MX_FB_API_KEY,{email:mail(u),password:pass,returnSecureToken:true})
    .then(function(j){keep(u,j);return true;})
    ['catch'](function(e){
      if(e.code==='WEAK_PASSWORD'||/TOO_MANY/.test(e.code||''))return false;
      return post(IDT+'signUp?key='+MX_FB_API_KEY,{email:mail(u),password:pass,returnSecureToken:true})
        .then(function(j){keep(u,j);return true;})
        ['catch'](function(e2){
          /* EMAIL_EXISTS: the Auth password is an older one (a reset by code). WEAK_PASSWORD: under 6 letters.
             The member still uses Matix as before; they are asked to change their password. */
          ls('mx_auth_need_'+u,e2.code||'x');return false;
        });
    });
}
/* the member changed their password while signed in */
function changePassword(u,pass){
  if(!ON)return Promise.resolve(false);
  return token().then(function(t){
    if(!t)return link(u,pass);
    return post(IDT+'update?key='+MX_FB_API_KEY,{idToken:t,password:pass,returnSecureToken:true})
      .then(function(j){keep(u,j);ls('mx_auth_need_'+u,null);return true;})['catch'](function(){return false;});
  });
}
function signOut(u){u=u||mem.u;if(u)ls(RT_KEY+u,null);mem={u:null,tok:null,exp:0,uid:null};}
W.mxAuth={on:ON,link:link,changePassword:changePassword,signOut:signOut,token:token,
  needsNewPassword:function(u){return !!ls('mx_auth_need_'+(u||curUser()));}};
})(window);
