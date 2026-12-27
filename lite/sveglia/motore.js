/* ARGUS Lite — "Ehi Argo" (fase 206): il riconoscimento del richiamo. Gira in un processo a parte della pagina, tutto dentro questo computer.
   Il suono non viene salvato né mandato da nessuna parte. Impronte vocali: modello di Google/openWakeWord (Apache 2.0) con ONNX Runtime (MIT). */
'use strict';
var DIM=96,K=3,TUTTO=DIM*K,FINESTRA=12640,PASSO=2560,mel=null,emb=null,banco=null,modello=null,ORT=null;

/** L'impronta (96 numeri) degli ultimi 0,8 secondi. */
async function impronta(d){var x=new Float32Array(FINESTRA),i;for(i=0;i<FINESTRA;i++)x[i]=d[i]*32767;
  var r=(await mel.run({[mel.inputNames[0]]:new ORT.Tensor('float32',x,[1,FINESTRA])}))[mel.outputNames[0]].data,y=new Float32Array(76*32);for(i=0;i<y.length;i++)y[i]=r[i]/10+2;
  return (await emb.run({[emb.inputNames[0]]:new ORT.Tensor('float32',y,[1,76,32,1])}))[emb.outputNames[0]].data.slice()}
/** Le ultime K impronte (una ogni 160 ms) che finiscono al campione «fine». */
async function impronteA(d,fine){var o=new Float32Array(TUTTO);for(var k=0;k<K;k++){var b=fine-(K-1-k)*PASSO;o.set(await impronta(d.subarray(b-FINESTRA,b)),k*DIM)}return o}
var BASE=FINESTRA+(K-1)*PASSO;

/** Primo e ultimo suono forte: {da, a} in campioni, oppure null. */
function parlato(d){var e=[],i,k;for(i=0;i+160<=d.length;i+=160){var s=0;for(k=0;k<160;k++)s+=d[i+k]*d[i+k];e.push(10*Math.log10(s/160+1e-10))}
  var max=Math.max.apply(0,e),piano=e.slice().sort(function(a,b){return a-b})[Math.floor(e.length*.15)],soglia=Math.max(max-27,piano+8,-60),a=-1,b=-1;
  for(i=0;i<e.length;i++)if(e[i]>soglia&&(e[i+1]>soglia||e[i-1]>soglia)){if(a<0)a=i;b=i}
  return a<0||max-piano<10?null:{da:a*160,a:(b+1)*160}}
/** Lo stesso suono in condizioni diverse: vicino, lontano con eco, con fruscio. */
function varianti(d){var c=[[1,.0005,0],[.4,.004,1],[.6,.015,0]],q=7;function caso(){q=q*16807%2147483647;return q/2147483647*2-1}
  return c.map(function(v){var o=new Float32Array(d.length);for(var i=0;i<d.length;i++){o[i]=d[i]*v[0]+caso()*v[1];if(v[2]){if(i>=900)o[i]+=d[i-900]*v[0]*.35;if(i>=2100)o[i]+=d[i-2100]*v[0]*.2}}return o})}
function sigma(x){return 1/(1+Math.exp(-x))}
/** Impara la differenza tra il richiamo e tutto il resto. pos, neg: file di vettori; pos = [vettore, peso]. */
function addestra(pos,neg){var mu=new Float32Array(TUTTO),sd=new Float32Array(TUTTO),S=[],i,j,n=neg.length,tot=0;
  neg.forEach(function(x){for(j=0;j<TUTTO;j++)mu[j]+=x[j]/n});neg.forEach(function(x){for(j=0;j<TUTTO;j++)sd[j]+=(x[j]-mu[j])*(x[j]-mu[j])/n});for(j=0;j<TUTTO;j++)sd[j]=Math.sqrt(sd[j])+1e-3;
  function z(x){var o=new Float32Array(TUTTO);for(var k=0;k<TUTTO;k++)o[k]=(x[k]-mu[k])/sd[k];return o}
  pos.forEach(function(p){tot+=p[1]});neg.forEach(function(x){S.push([z(x),0,.5/n])});pos.forEach(function(p){S.push([z(p[0]),1,.5*p[1]/tot])});
  var w=new Float64Array(TUTTO),m=new Float64Array(TUTTO),b=0,mb=0;
  for(var g=0;g<150;g++){var G=new Float64Array(TUTTO),gb=0;for(i=0;i<S.length;i++){var x=S[i][0],s=b;for(j=0;j<TUTTO;j++)s+=w[j]*x[j];var e=(sigma(s)-S[i][1])*S[i][2];if(Math.abs(e)<1e-9)continue;gb+=e;for(j=0;j<TUTTO;j++)G[j]+=e*x[j]}
    for(j=0;j<TUTTO;j++){m[j]=.9*m[j]+G[j]+.003*w[j];w[j]-=.12*m[j]}mb=.9*mb+gb;b-=.12*mb}
  var W=[];for(j=0;j<TUTTO;j++){W.push(+(w[j]/sd[j]).toFixed(5));b-=w[j]*mu[j]/sd[j]}
  return{v:1,w:W,b:+b.toFixed(4)}}
function punteggio(M,x){var s=M.b;for(var j=0;j<TUTTO;j++)s+=M.w[j]*x[j];return s}

/** banco.bin: intestazione JSON (una riga), poi impronte in byte. neg = file di impronte; pos = vettori già pronti di altre voci che dicono «Ehi Argo». */
function leggiBanco(buf){var u=new Uint8Array(buf),f=u.indexOf(10),h=JSON.parse(new TextDecoder().decode(u.subarray(0,f))),v=new Int8Array(buf.slice(f+1)),p=0,neg=[],pos=[],i;
  function vet(n){var o=new Float32Array(n);for(var k=0;k<n;k++)o[k]=v[p+k]*h.scala;p+=n;return o}
  h.file.forEach(function(n){var q=vet(n*DIM);for(i=0;i+K<=n;i++)neg.push(q.slice(i*DIM,(i+K)*DIM))});for(i=0;i<h.pos;i++)pos.push([vet(TUTTO),.3]);return{neg:neg,pos:pos}}
/** esempi: 4 volte il richiamo, ognuno con almeno 1,2 s di suono prima; altre: la frase con parole simili. */
async function insegna(esempi,altre,generici,dico){var pos=generici?banco.pos.slice():[],neg=banco.neg.slice(),i,k,c,p,V;
  for(i=0;i<esempi.length;i++){p=parlato(esempi[i]);if(!p||p.a-p.da<4000||p.a-p.da>32000||p.a<BASE)return{errore:'esempio',quale:i};
    V=varianti(esempi[i]);for(c=0;c<3;c++)for(k=0;k<4;k++)if(p.a-k*1280>=BASE)pos.push([await impronteA(V[c],p.a-k*1280),1]);if(dico)dico((i+1)/(esempi.length+2))}
  p=parlato(altre);if(!p||p.a-p.da<32000)return{errore:'altre'};
  V=varianti(altre);for(c=0;c<3;c++){var q=[],o;for(o=FINESTRA;o<=altre.length;o+=PASSO)q.push(await impronta(V[c].subarray(o-FINESTRA,o)));
    for(k=0;k+K<=q.length;k++){o=new Float32Array(TUTTO);for(i=0;i<K;i++)o.set(q[k+i],i*DIM);neg.push(o)}}
  if(dico)dico((esempi.length+1)/(esempi.length+2));return addestra(pos,neg)}

/** Ascolto continuo: le impronte si calcolano solo quando c'è una voce, così a riposo il computer non fatica. */
function Ascolto(M,soglia){var N=BASE+PASSO,an=new Float32Array(N),n=0,rumore=-60,voce=-1e9,coda=[],ultimo=0,muto=0,resto=new Float32Array(0);
  this.dai=async function(d){var t=new Float32Array(resto.length+d.length),o=0,meglio=null;t.set(resto);t.set(d,resto.length);
    for(;o+PASSO<=t.length;o+=PASSO){var x=t.subarray(o,o+PASSO);an.copyWithin(0,PASSO);an.set(x,N-PASSO);n+=PASSO;
      for(var i=0;i<PASSO;i+=320){var s=0;for(var k=0;k<320;k++)s+=x[i+k]*x[i+k];var e=10*Math.log10(s/320+1e-10);rumore+=(e-rumore)*(e<rumore?.2:.004);if(e>Math.max(rumore+9,-60))voce=n}
      if(n-voce>6400||n<BASE){coda=[];continue}
      if(ultimo!==n-PASSO)coda=[];                                   // la voce è appena ricominciata: rifaccio le impronte precedenti
      while(coda.length<K-1)coda.push(await impronta(an.subarray(N-FINESTRA-(K-1-coda.length)*PASSO,N-(K-1-coda.length)*PASSO)));
      coda.push(await impronta(an.subarray(N-FINESTRA)));coda=coda.slice(-K);ultimo=n;
      var q=new Float32Array(TUTTO);coda.forEach(function(c,i){q.set(c,i*DIM)});var p=punteggio(M,q);if(p>soglia&&n>muto){muto=n+32000;meglio=p}}
    resto=t.slice(o);return meglio}}

async function carica(base,prendi){
  ORT.env.wasm.numThreads=1;var o={executionProviders:['wasm']};
  ORT.env.wasm.wasmBinary=await prendi(base+'ort.bin',true);
  mel=await ORT.InferenceSession.create(new Uint8Array(await prendi(base+'mel.onnx')),o);emb=await ORT.InferenceSession.create(new Uint8Array(await prendi(base+'emb.onnx')),o)}

if(typeof module!=='undefined'&&module.exports)module.exports={usa:function(o,m,e,b){ORT=o;mel=m;emb=e;banco=b},insegna:insegna,Ascolto:Ascolto,leggiBanco:leggiBanco,parlato:parlato,impronteA:impronteA,impronta:impronta};
else if(typeof importScripts==='function'){
  var orecchio=null,fila=Promise.resolve(),arretrati=0;
  var prendi=async function(u,zip){var r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);if(!zip)return r.arrayBuffer();return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
  self.onmessage=function(ev){var m=ev.data;
    if(m.t==='suono'){if(!orecchio||arretrati>4)return;arretrati++}      // se il computer resta indietro salta un pezzo, non si accumula
    fila=fila.then(async function(){
      if(m.t==='carica'){importScripts('ort.js');ORT=self.ort;ORT.env.wasm.wasmPaths=new URL('./',self.location.href).href;await carica('',prendi);return self.postMessage({t:'pronta'})}
      if(m.t==='insegna'){if(!banco)banco=leggiBanco(await prendi('banco.bin'));var r=await insegna(m.esempi,m.altre,m.generici,function(q){self.postMessage({t:'passo',quanto:q})});return self.postMessage({t:'imparato',modello:r})}
      if(m.t==='modello'){modello=m.modello;orecchio=modello?new Ascolto(modello,m.soglia):null;return}
      if(m.t==='suono'){arretrati--;if(orecchio){var p=await orecchio.dai(m.d);if(p!==null)self.postMessage({t:'chiamata',p:p})}}
    }).catch(function(e){self.postMessage({t:'errore',testo:String(e&&e.message||e)})})}}
