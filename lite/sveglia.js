/* ARGUS Lite — "Ehi Argo" (fase 206), lato pagina: microfono, insegnamento del richiamo, impostazioni.
   Il riconoscimento sta in sveglia/motore.js e gira dentro questo computer. Finché non sente il richiamo nessun suono esce da qui. */
(function(){
'use strict';
var A=window.ARGO,$=function(i){return document.getElementById(i)},AC=window.AudioContext||window.webkitAudioContext;
var SOGLIE={facile:2.6,normale:3.4,severa:4.2},ALTRE='Ehi Marco, il cargo va al largo. Il parco, un arco, la targa. Ehi amico, ciao papà, che ore sono?';
var info=null,op=null,pronto=null,acceso=false,flusso=null,ctx=null,fonte=null,nodo=null,riduci=null,prova=null,reg=null,finito=null,passo=null,eraAttenta=false,giro=0,ultimaInfo=0;
var possibile=!!(window.Worker&&window.WebAssembly&&window.DecompressionStream&&AC&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
function chiave(){return'sveglia_'+info.nome.toLowerCase()}
function modello(){try{var m=JSON.parse(A.leggi(chiave()));return m&&m.v===1&&m.w.length===288?m:null}catch(e){return null}}
function soglia(){return SOGLIE[A.leggi('sveglia_soglia')]||SOGLIE.normale}
/** Porta il suono del microfono a 16 kHz. */
function riduttore(sr){var r=sr/16000,av=new Float32Array(0),pos=0;return function(d){var t=new Float32Array(av.length+d.length),o=[],p=pos;t.set(av);t.set(d,av.length);
  while(p+r<=t.length){var a=Math.floor(p),b=Math.max(a+1,Math.floor(p+r)),s=0;for(var i=a;i<b;i++)s+=t[i];o.push(s/(b-a));p+=r}
  var k=Math.floor(p);av=t.slice(k);pos=p-k;return Float32Array.from(o)}}

/* ---------- motore ---------- */
function motore(){if(pronto)return pronto;
  pronto=new Promise(function(si,no){op=new Worker('sveglia/motore.js');op.onerror=function(){no(Error('motore'))};
    op.onmessage=function(e){var m=e.data;if(m.t==='pronta')si();if(m.t==='chiamata')chiamata();if(m.t==='passo'&&passo)passo(m.quanto);if(m.t==='imparato'&&finito)finito(m.modello);if(m.t==='errore'){console.error('sveglia:',m.testo);no(Error(m.testo));if(finito)finito({errore:'motore'})}};
    op.postMessage({t:'carica'})});
  pronto.catch(function(){if(op)op.terminate();op=null;pronto=null});return pronto}

/* ---------- microfono: uno solo, condiviso con la registrazione delle domande ---------- */
function apri(){if(flusso)return Promise.resolve();var g=++giro;
  return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(function(f){
    if(g!==giro){f.getTracks().forEach(function(x){x.stop()});throw Error('annullato')}
    flusso=f;ctx=new AC();fonte=ctx.createMediaStreamSource(f);nodo=ctx.createScriptProcessor(4096,1,1);riduci=riduttore(ctx.sampleRate);nodo.onaudioprocess=function(e){suono(e.inputBuffer.getChannelData(0))};fonte.connect(nodo);nodo.connect(ctx.destination);
    f.getTracks()[0].onended=function(){spegni('Il microfono si è scollegato.')};
    if(ctx.state!=='running'){ctx.resume();setTimeout(mostra,900)}})}
function chiudi(){giro++;if(nodo){nodo.onaudioprocess=null;nodo.disconnect();fonte.disconnect()}if(flusso)flusso.getTracks().forEach(function(x){x.onended=null;x.stop()});if(ctx&&ctx.state!=='closed')ctx.close();flusso=ctx=fonte=nodo=null;eraAttenta=false}
function sbloccaCtx(){if(ctx&&ctx.state==='suspended')ctx.resume().then(mostra)}
document.addEventListener('pointerdown',sbloccaCtx);document.addEventListener('keydown',sbloccaCtx);
function inOrario(){var h=new Date().getHours();return h>=Number(info.dalle)&&h<Number(info.alle)}
function attenta(){return acceso&&!reg&&(prova||($('svegliaP').hidden&&A.libera()))&&inOrario()}
function suono(d){
  if(A.registra(d,ctx))return;                                        // sta già registrando una domanda: il suono serve a quella
  var x=riduci(d);if(reg)return registra(x);
  var a=attenta();if(a!==eraAttenta){eraAttenta=a;if(a)op.postMessage({t:'modello',modello:modello(),soglia:soglia()});mostra()}      // riparte da zero: niente resti di prima
  if(a)op.postMessage({t:'suono',d:x},[x.buffer])}
function chiamata(){if(!attenta())return;if(prova)return prova();eraAttenta=false;bip();A.chiamata()}
function bip(){var o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.setValueAtTime(660,t);o.frequency.setValueAtTime(990,t+.08);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.22)}

/* ---------- acceso / spento ---------- */
function mostra(){var b=$('svegliaB');if(!info)return;b.hidden=!possibile||info.sveglia!=='sì'||info.microfono!=='sì';b.textContent='Ehi '+info.nome;b.classList.toggle('on',acceso);b.setAttribute('aria-pressed',acceso);
  b.title=acceso?'Ti ascolto solo per sentire il mio nome. Tocca per mettere in pausa.':'Chiamami a voce, senza toccare niente';
  A.attesa(!acceso?'':ctx&&ctx.state==='suspended'?'Tocca la pagina una volta, così posso sentirti':eraAttenta?'Pronta: chiamami «Ehi '+info.nome+'»':'')}
function accendi(){if(acceso)return;acceso=true;mostra();motore().then(apri).then(function(){A.salva('sveglia','1');mostra()}).catch(function(e){if(e&&e.message==='annullato')return;acceso=false;chiudi();mostra();
  A.dico(e&&(e.name==='NotAllowedError'||e.name==='SecurityError')?'Il microfono è bloccato. Consentilo nel browser e in Preferenze di Sistema, Sicurezza e Privacy, Microfono.':'«Ehi '+info.nome+'» non parte. Il pulsante del microfono funziona lo stesso.')})}
function spegni(t){acceso=false;A.annulla();chiudi();if(op)op.postMessage({t:'modello',modello:null});mostra();if(t)A.dico(t)}
$('svegliaB').onclick=function(){if(acceso){A.salva('sveglia','0');return spegni('In pausa: non ti ascolto più. Tocca «Ehi '+info.nome+'» per riaccendermi.')}
  if(modello())accendi();else apriPannello()};
$('svegliaI').onclick=function(){$('voceP').hidden=true;apriPannello()};

/* ---------- le insegna il richiamo ---------- */
function registra(x){reg.pezzi.push(x);reg.n+=x.length;var s=0;for(var i=0;i<x.length;i++)s+=x[i]*x[i];var e=10*Math.log10(s/x.length+1e-10);
  reg.piano=Math.min(reg.piano,e)+.02;if(reg.n<16000)return;                             // prima un secondo di stanza vuota: serve come confronto
  if(!reg.via){reg.via=true;$('sveT').textContent=reg.testo}
  if(e>Math.max(reg.piano+10,-58)){reg.voce++;reg.ultima=reg.n}
  if(reg.voce>=reg.minimo&&reg.n-reg.ultima>reg.pausa||reg.n>reg.massimo){var r=reg,t=new Float32Array(r.n),k=0;r.pezzi.forEach(function(p){t.set(p,k);k+=p.length});reg=null;r.fatto(r.voce>=r.minimo?t:null)}}
function chiediVoce(testo,o){return new Promise(function(si,no){$('sveT').textContent='Un attimo di silenzio…';annulla=no;reg={pezzi:[],n:0,piano:0,voce:0,ultima:0,testo:testo,minimo:o.minimo,pausa:o.pausa,massimo:o.massimo,fatto:si}})}
var annulla=null;
function pannello(t,b){$('sveT').textContent=t;$('sveB').textContent=b||'';$('sveB').hidden=!b}
function apriPannello(){A.zitta();$('svegliaP').hidden=false;$('sveH').textContent='Insegnami a riconoscere «Ehi '+info.nome+'»';$('sveS').value=A.leggi('sveglia_soglia')||'normale';$('sveL').hidden=!modello();
  pannello(modello()?'Mi hai già insegnato il richiamo. Se non ti sento bene possiamo rifarlo.':'Mi dirai quattro volte «Ehi '+info.nome+'» e poi leggerai una frase. Mettiti dove stai di solito, in una stanza tranquilla. Le registrazioni restano su questo computer e alla fine le butto: tengo solo dei numeri per riconoscerti.',modello()?'Rifacciamolo':'Iniziamo');$('sveB').onclick=lezione;$('sveB').focus()}
function lezione(){$('sveB').hidden=true;$('sveT').textContent='Mi preparo: la prima volta ci metto un po\'…';var es=[],n=0,g={};lezione.ora=g;
  var viva=function(){if(lezione.ora!==g)throw Error('annullato')};
  function uno(){viva();return chiediVoce((n+1)+' di 4. Di\': «Ehi '+info.nome+'»',{minimo:3,pausa:11000,massimo:112000}).then(function(d){viva();if(!d)return ancora();es.push(d);n++;return n<4?uno():null})}
  function ancora(){$('sveT').textContent='Non ti ho sentita, riproviamo.';return new Promise(function(s){setTimeout(s,1500)}).then(uno)}
  motore().then(apri).then(function(){sbloccaCtx();return uno()}).then(function(){return chiediVoce('Ultima cosa. Leggi: «'+ALTRE.replace('Marco',/marco/i.test(info.nome)?'Franco':'Marco')+'»',{minimo:12,pausa:24000,massimo:400000})}).then(function(d){viva();if(!d)throw Error('altre');
    return new Promise(function(si){finito=si;passo=function(q){$('sveT').textContent='Sto imparando… '+Math.round(q*100)+'%'};passo(0);op.postMessage({t:'insegna',esempi:es,altre:d,generici:info.nome.toLowerCase()==='argo'})})}).then(function(m){finito=passo=null;viva();
    if(m.errore)throw Error(m.errore);A.salva(chiave(),JSON.stringify(m));acceso=true;eraAttenta=false;A.salva('sveglia','1');mostra();$('sveL').hidden=false;
    prova=function(){prova=null;bip();pannello('Ti ho sentita! Da adesso, quando questa finestra è aperta, chiamami e poi parla.','Rifacciamolo');$('sveC').focus()};
    pannello('Fatto! Adesso prova: chiamami «Ehi '+info.nome+'»','Non mi senti? Rifacciamolo')})
  .catch(function(e){finito=passo=null;reg=null;if(e&&e.message==='annullato'||lezione.ora!==g)return;if(!acceso)chiudi();
    pannello(e&&(e.name==='NotAllowedError'||e.name==='SecurityError')?'Il microfono è bloccato: consentilo nel browser e in Preferenze di Sistema, Sicurezza e Privacy, Microfono.':e.message==='esempio'||e.message==='altre'?'Non ho sentito bene. Riproviamo in un posto più tranquillo, un po\' più vicino al computer.':'Qualcosa non ha funzionato. Controlla internet e riprova.','Riproviamo')})}
function chiudiPannello(){lezione.ora=null;reg=null;prova=null;$('svegliaP').hidden=true;if(!acceso)chiudi();eraAttenta=false;mostra();$('svegliaB').focus()}
$('sveC').onclick=chiudiPannello;
$('sveS').onchange=function(){A.salva('sveglia_soglia',this.value);eraAttenta=false};
$('sveL').onclick=function(){A.salva(chiave(),'');A.salva('sveglia','0');lezione.ora=null;prova=null;spegni();$('sveL').hidden=true;pannello('Ho dimenticato il richiamo e non ti ascolto più.','Insegnamelo di nuovo')};
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('svegliaP').hidden){e.stopPropagation();chiudiPannello()}});
window.addEventListener('pagehide',chiudi);

/* ---------- avvio e controllo di papà ---------- */
window.SVEGLIA={collega:function(i){info=i;if(info.sveglia!=='sì'||info.microfono!=='sì'){if(acceso)spegni()}else if(possibile&&A.leggi('sveglia')==='1'&&modello())accendi();mostra()},attiva:function(){return acceso&&!!flusso},flusso:function(){return ctx}};
setInterval(function(){if(!acceso)return;if(attenta()!==eraAttenta&&!inOrario())mostra();if(Date.now()-ultimaInfo<1800000)return;ultimaInfo=Date.now();
  A.api({azione:'info'}).then(function(r){if(r.ok&&(r.sveglia!=='sì'||r.microfono!=='sì')){info=r;spegni('Papà ha spento il richiamo a voce.')}else if(r.ok){info.dalle=r.dalle;info.alle=r.alle}},function(){})},60000);
if(A.info())window.SVEGLIA.collega(A.info());
})();
