/* Tells the native app how a Math Learn round is going, so the iPhone can show it (and whether the last
   answer was correct) in the Dynamic Island. Android ignores these messages. It only reads what is already on screen. */
(function(){
    'use strict';
    var W=window, D=document, last='', on=false;
    function send(o){var A=W.MatixAndroid;if(A){try{A.postMessage(JSON.stringify(o));}catch(e){}}}
    function num(sel){var e=D.querySelector(sel);return e?(parseInt(e.textContent,10)||0):0;}
    setInterval(function(){
        var run=D.querySelector('.mlv-run');
        if(!run||D.hidden&&!on){
            if(on&&!run){on=false;last='';send({t:'live',on:false});}
            return;
        }
        var bar=D.getElementById('qBar'), title=D.getElementById('qTitle');
        var o={t:'live',on:true,
            title:(title&&title.textContent)||'Math Learn',
            progress:bar?(parseFloat(bar.style.width)||0)/100:0,
            points:num('#qPts'),streak:num('#qStk b'),stats:!!D.getElementById('qPts'),result:''};
        var fb=D.getElementById('qFb');
        if(fb&&!fb.hidden){if(fb.classList.contains('ok'))o.result='ok';else if(fb.classList.contains('no'))o.result='no';}
        var key=JSON.stringify(o);
        if(key!==last){last=key;on=true;send(o);}
    },1000);
})();
