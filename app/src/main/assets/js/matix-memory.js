/* =====================================================================
   Matix memory helper (Google Play background memory limits, Feb 2027).
   When the page is hidden (app in the background, tab switched) it lets go
   of the heavy things and puts them back when the page is shown again,
   without reloading anything or losing the user's place:
     - lesson videos: paused, their decoder released, brought back at the
       same second (paused, so nothing starts playing by itself);
       live call videos (srcObject) are never touched;
     - the 3D avatar's spare snapshot renderer (WebGL) and its picture cache;
     - anything else can listen to the 'matix:hidden' / 'matix:shown' events.
   Game loops use requestAnimationFrame, which the browser stops while the
   page is hidden; matix-games.js also skips its updates while hidden.
   The Android app calls mxMemory.trim() from onTrimMemory, mxMemory.restore()
   from onResume, and mxMemory.busy() before pausing the page's timers;
   browsers and iPhone use visibilitychange.
   ===================================================================== */
(function(W,D){
'use strict';
var saved=[],trimmed=false;
function fire(n){try{W.dispatchEvent(new Event(n));}catch(e){}}
function trim(){
  if(trimmed)return;trimmed=true;
  try{
    [].forEach.call(D.querySelectorAll('video'),function(v){
      if(v.srcObject)return;                 /* a live call: leave it alone */
      var src=v.getAttribute('src');if(!src)return;
      var rec={v:v,src:src,t:v.currentTime||0};
      try{v.pause();}catch(e){}
      saved.push(rec);
      try{v.removeAttribute('src');v.load();}catch(e){}
    });
  }catch(e){}
  try{if(W.mxAvatar3D&&W.mxAvatar3D.trim)W.mxAvatar3D.trim();}catch(e){}
  fire('matix:hidden');
}
function restore(){
  if(!trimmed)return;trimmed=false;
  var list=saved;saved=[];
  list.forEach(function(r){
    var v=r.v;
    if(!v||!v.isConnected||v.getAttribute('src'))return;  /* closed, or something already set a new video */
    try{
      v.addEventListener('loadedmetadata',function once(){v.removeEventListener('loadedmetadata',once);try{v.currentTime=r.t;}catch(e){}});
      v.src=r.src;v.load();
    }catch(e){}
  });
  fire('matix:shown');
}
D.addEventListener('visibilitychange',function(){if(D.hidden)trim();else restore();});
/* true while a Math Chat call is on (the Android app then keeps the page's timers running in the background) */
function busy(){try{return !!((W.CALL&&W.CALL.pc)||(W.MXCALL&&W.MXCALL.pc));}catch(e){return false;}}
W.mxMemory={trim:trim,restore:restore,busy:busy};
})(window,document);
