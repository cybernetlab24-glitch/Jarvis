/* ARGUS Lite · studio musicale (fase 204): melodia e spartito, accordi, testi e rap, base ritmica, quaderno.
   Suona con il sintetizzatore del browser: nessun audio arriva da internet. Lo spartito lo disegna abcjs (MIT). */
(function(radice){
'use strict';
/* ================= TEORIA (senza pagina: si prova anche con node) ================= */
var IT={C:'Do',D:'Re',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'},BASE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
var DIESIS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],BEMOLLI=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
var ARM={C:0,G:1,D:2,A:3,E:4,B:5,'F#':6,F:-1,Bb:-2,Eb:-3,Ab:-4,Db:-5,Am:0,Em:1,Bm:2,'F#m':3,'C#m':4,'G#m':5,Dm:-1,Gm:-2,Cm:-3,Fm:-4,Bbm:-5,Ebm:-6};
var TONALITA=Object.keys(ARM);
function pc(n){return(BASE[n[0]]+(n[1]==='#'?1:n[1]==='b'?-1:0)+12)%12}
function nomiDi(ton){return ARM[ton]<0?BEMOLLI:DIESIS}
function chiaveDi(ton){var o={},n=ARM[ton]||0,d='FCGDAEB',i;for(i=0;i<Math.abs(n);i++)o[n>0?d[i]:d[6-i]]=n>0?1:-1;return o}
function italiano(n){return IT[n[0]]+(n[1]==='#'?'♯':n[1]==='b'?'♭':'')}
function leggiAccordo(s){var m=String(s||'').trim().match(/^([A-G])([#b]?)(maj7|m7|dim|m|7)?$/);if(!m)return null;return{r:pc(m[1]+m[2]),nome:m[1]+m[2],q:m[3]||'',int:{'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],dim:[0,3,6]}[m[3]||'']}}
function nomeAccordo(s){var a=leggiAccordo(s);return a?italiano(a.nome)+({'':'',m:' minore','7':' settima',m7:' minore 7',maj7:' maggiore 7',dim:' diminuito'}[a.q]):s}
/* i sette accordi della tonalità, con i nomi giusti (Fa♯ minore in Re, non Sol♭) */
function accordiDi(ton){var min=/m$/.test(ton),t=ton.replace('m',''),nomi=nomiDi(ton),sc=min?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],q=min?['m','dim','','m','m','','']:['','m','m','','','m','dim'];
  return sc.map(function(s,i){return nomi[(pc(t)+s)%12]+q[i]})}
var GRADI={M:['I','ii','iii','IV','V','vi','vii°'],m:['i','ii°','III','iv','v','VI','VII']};
function trasponiNome(n,k,nomi){return nomi[(pc(n)+k+120)%12]}
function trasponiTon(ton,k){var min=/m$/.test(ton),p=(pc(ton.replace('m',''))+k+120)%12;return TONALITA.filter(function(t){return /m$/.test(t)===min&&pc(t.replace('m',''))===p})[0]}
function trasponi(b,k){var ton=trasponiTon(b.ton,k),nomi=nomiDi(ton),c=JSON.parse(JSON.stringify(b));c.ton=ton;
  var alti=c.note.filter(function(n){return n.p!==null}).map(function(n){return n.p+k}),giu=alti.length&&Math.max.apply(0,alti)>88?-12:alti.length&&Math.min.apply(0,alti)<48?12:0;
  c.note.forEach(function(n){if(n.p!==null)n.p+=k+giu});c.accordi=c.accordi.map(function(a){var x=leggiAccordo(a);return trasponiNome(x.nome,k,nomi)+x.q});return c}
function midiDa(s){var m=String(s||'').trim().match(/^([A-Ga-g])([#b♯♭]?)(-?\d)$/);if(!m)return null;return 12*(+m[3]+1)+BASE[m[1].toUpperCase()]+(m[2]==='#'||m[2]==='♯'?1:m[2]?-1:0)}
function misura(b){return b.tempo==='3/4'?6:8}

/* chitarra: posizioni aperte e barré; ogni voce è controllata nelle prove (solo note dell'accordo) */
var APERTI={C:'x32010',D:'xx0232',E:'022100',G:'320003',A:'x02220',F:'133211',Am:'x02210',Dm:'xx0231',Em:'022000',C7:'x32310',D7:'xx0212',E7:'020100',G7:'320001',A7:'x02020',B7:'x21202',Am7:'x02010',Dm7:'xx0211',Em7:'020000',Cmaj7:'x32000',Fmaj7:'xx3210',Gmaj7:'320002',Amaj7:'x02120',Dmaj7:'xx0222'};
var FORME={E:{'':[0,2,2,1,0,0],m:[0,2,2,0,0,0],'7':[0,2,0,1,0,0],m7:[0,2,0,0,0,0],maj7:[0,2,1,1,0,null]},A:{'':[null,0,2,2,2,0],m:[null,0,2,2,1,0],'7':[null,0,2,0,2,0],m7:[null,0,2,0,1,0],maj7:[null,0,2,1,2,0],dim:[null,0,1,2,1,null]}};
function chitarra(s){var a=leggiAccordo(s);if(!a)return null;if(APERTI[s])return APERTI[s].split('').map(function(c){return c==='x'?null:+c});
  var tE=(a.r-4+12)%12||12,tA=(a.r-9+12)%12||12,f=FORME.E[a.q]&&tE<=tA?[FORME.E[a.q],tE]:[FORME.A[a.q],tA];return f[0].map(function(x){return x===null?null:x+f[1]})}

/* ---------- spartito in notazione ABC ---------- */
/* dopo una legatura che passa la stanghetta l'alterazione si riscrive sempre: così è chiaro a chi legge */
function altezza(p,b,stato,chiave,continua){var n=nomiDi(b.ton)[p%12],l=n[0],ott=Math.floor(p/12)-1,acc=n[1]==='#'?1:n[1]==='b'?-1:0,k=l+ott,ora=k in stato?stato[k]:(chiave[l]||0),s='';
  if(acc!==ora){s=acc===1?'^':acc===-1?'_':'=';stato[k]=continua?null:acc}
  if(ott>=5)s+=l.toLowerCase()+new Array(ott-4).join("'");else s+=l+new Array(5-ott).join(',');return s}
function abc(b){var M=misura(b),dove=[],chiave=chiaveDi(b.ton),min=/m$/.test(b.ton);
  var t='X:1\nT:'+(b.titolo||'Senza titolo').replace(/[\r\n%\\]/g,' ')+'\nM:'+b.tempo+'\nL:1/8\nQ:1/4='+b.bpm+'\nK:'+b.ton+'\n',pos=0,stato={},bat=0;
  function accordo(){return b.accordi.length?'"'+b.accordi[bat%b.accordi.length]+'"':''}
  t+=accordo();
  function pezzo(p,d,i,lega,continua){var da=t.length;t+=(p===null?'z':altezza(p,b,stato,chiave,continua))+(d>1?d:'')+(lega?'-':'');if(i>=0)dove.push([da,t.length,i]);pos+=d;
    if(pos===M){pos=0;stato={};bat++;return true}if(pos%2===0||d>1)t+=' ';return false}
  var SCRIVIBILI=[8,6,4,3,2,1];
  function metti(p,d,i){var tot=d;while(d>0){var q=Math.min(d,M-pos),x=SCRIVIBILI.filter(function(z){return z<=q})[0],resta=d-x,chiusa=pezzo(p,x,i,p!==null&&resta>0,d<tot);d=resta;if(chiusa&&(d>0||i>=0&&i<b.note.length-1))t+='|'+(bat%4===0?'\n':' ')+accordo()}}
  b.note.forEach(function(n,i){metti(n.p,n.d,i)});
  if(pos)metti(null,M-pos,-1);
  if(!b.note.length){var tot=Math.max(1,b.accordi.length);for(var k=0;k<tot;k++){t+='z'+M;bat++;if(k<tot-1)t+='| '+accordo()}}
  return{testo:t.replace(/\s+$/,'')+'|]\n',dove:dove}}

/* ---------- testo: sillabe e rime (stima: la metrica vera la decide chi canta) ---------- */
function sillabeParola(w){w=w.toLowerCase().replace(/[^a-zàèéìíòóùú]/g,'').replace(/([qg])u(?=[aeioàèéìòó])/g,'$1').replace(/(c|g|gl|sc)i(?=[aouàòóù])/g,'$1');if(!w)return 0;
  var g=w.match(/[aeiouàèéìíòóùú]+/g);if(!g)return 1;var n=0;
  g.forEach(function(v){var tot=1;for(var i=1;i<v.length;i++){var a=v[i-1],c=v[i],debA=/[iu]/.test(a),debC=/[iu]/.test(c);if(!debA&&!debC)tot++;else if(debA&&g.length===1&&v.length===2&&w.slice(-2)===v&&!/[àèéìíòóùú]/.test(v))tot++}n+=tot});return n}
function sillabe(r){return(r.replace(/['’]/g,'').match(/[A-Za-zÀ-ú]+/g)||[]).reduce(function(s,w){return s+sillabeParola(w)},0)}
function finale(r){var w=(r.toLowerCase().match(/[a-zà-ú]+/g)||[]).pop();if(!w)return'';if(/[àèéìíòóùú]$/.test(w))return w.slice(-1);var m=w.match(/[aeiou][^aeiou]*[aeiou]+$/)||w.match(/[aeiou][^aeiou]+$/);return m?m[0]:w}
function analizza(testo){var visti={},n=0,righe=String(testo||'').split('\n').map(function(r){var v=r.trim(),sez=/^[\[(].*[\])]$/.test(v);return{r:v,s:v&&!sez?sillabe(v):0,f:v&&!sez?finale(v):''}}),conta={};
  righe.forEach(function(x){if(x.f)conta[x.f]=(conta[x.f]||0)+1});
  righe.forEach(function(x){if(x.f&&conta[x.f]>1){if(!(x.f in visti))visti[x.f]=n++;x.rima=visti[x.f]}});return righe}

/* ---------- brano: sempre controllato, anche se arriva da Argo o dal quaderno ---------- */
var RITMI={'Rap classico':{bpm:90,cassa:'x......x..x.....',rullante:'....x.......x...',piatto:'x.x.x.x.x.x.x.x.'},Trap:{bpm:140,cassa:'x.....x....x....',rullante:'........x.......',piatto:'x.x.x.xxx.x.xxx.'},
  'Lo-fi':{bpm:78,cassa:'x.......x.x.....',rullante:'....x.......x..x',piatto:'x.x.x.x.x.x.x.x.'},Pop:{bpm:110,cassa:'x...x...x...x...',rullante:'....x.......x...',piatto:'..x...x...x...x.'},Metronomo:{bpm:90,cassa:'x...............',rullante:'................',piatto:'x...x...x...x...'}};
var VUOTA='................';
function num(x,a,z,d){x=Math.round(Number(x));return isFinite(x)&&x>=a&&x<=z?x:d}
function riga16(s){s=String(s||'').toLowerCase().replace(/[^x.]/g,'.').slice(0,16);return s+VUOTA.slice(s.length)}
function nuovo(){return{titolo:'',ton:'C',tempo:'4/4',bpm:90,note:[],accordi:[],testo:'',base:{cassa:VUOTA,rullante:VUOTA,piatto:VUOTA}}}
function pulito(x){x=x||{};var b=nuovo(),q=x.base||{};b.titolo=String(x.titolo||'').slice(0,80);b.ton=ARM[x.ton]===undefined?'C':x.ton;b.tempo=x.tempo==='3/4'?'3/4':'4/4';b.bpm=num(x.bpm,40,200,90);b.testo=String(x.testo||'').slice(0,8000);
  b.note=(Array.isArray(x.note)?x.note:[]).slice(0,400).map(function(n){return{p:n&&n.p!==null?num(n.p,36,96,null):null,d:num(n&&n.d,1,8,2)}});
  b.accordi=(Array.isArray(x.accordi)?x.accordi:[]).filter(leggiAccordo).slice(0,16).map(String);
  b.base={cassa:riga16(q.cassa),rullante:riga16(q.rullante),piatto:riga16(q.piatto)};return b}
function tonDa(s){s=String(s||'').trim().replace('♯','#').replace('♭','b');var m=s.match(/^([A-Ga-g][#b]?)\s*(m(?!aj)|min|minor)?/);if(!m)return'C';var t=m[1][0].toUpperCase()+(m[1][1]||'')+(m[2]?'m':'');if(ARM[t]!==undefined)return t;return TONALITA.filter(function(k){return /m$/.test(k)===!!m[2]&&pc(k.replace('m',''))===pc(t.replace('m',''))})[0]||'C'}
/* la melodia di Argo: ogni battuta viene portata alla durata giusta */
function daArgo(m){var b=nuovo();b.titolo=String(m.titolo||'').slice(0,80);b.ton=tonDa(m.tonalita);b.tempo=m.tempo==='3/4'?'3/4':'4/4';b.bpm=num(m.bpm,40,200,90);var M=misura(b),acc=[];
  (m.battute||[]).slice(0,16).forEach(function(x){var pos=0;(x.note||[]).forEach(function(n){var d=Math.min(num(n.ottavi,1,8,1),M-pos);if(d<1)return;var p=midiDa(n.nota);b.note.push({p:p!==null&&p>=36&&p<=96?p:null,d:d});pos+=d});if(pos<M)b.note.push({p:null,d:M-pos});acc.push(leggiAccordo(x.accordo)?String(x.accordo).trim():null)});
  if(acc.length&&acc.every(Boolean))b.accordi=acc;return b}
function durata(b){return b.note.reduce(function(s,n){return s+n.d},0)}
/* riassunto per Argo: solo quando lei chiede qualcosa in Musica */
function racconta(b){var r=[];if(b.titolo)r.push('Titolo: '+b.titolo);r.push('Tonalità '+b.ton+', '+b.tempo+', '+b.bpm+' bpm');if(b.accordi.length)r.push('Accordi (uno per battuta): '+b.accordi.join(' '));
  if(b.note.length){var n=nomiDi(b.ton),M=misura(b),pos=0,s='';b.note.slice(-120).forEach(function(x){s+=(x.p===null?'pausa':n[x.p%12]+(Math.floor(x.p/12)-1))+':'+x.d+' ';pos+=x.d;if(pos%M===0)s+='| '});r.push('Melodia (nota:ottavi): '+s)}
  if(/x/.test(b.base.cassa+b.base.rullante+b.base.piatto))r.push('Base in 16 passi: cassa '+b.base.cassa+' rullante '+b.base.rullante+' piatto '+b.base.piatto);
  if(b.testo.trim())r.push('Testo:\n'+b.testo.slice(0,3500));return r.length>1?r.join('\n').slice(0,6000):''}
var T={abc:abc,accordiDi:accordiDi,chitarra:chitarra,leggiAccordo:leggiAccordo,nomeAccordo:nomeAccordo,trasponi:trasponi,sillabe:sillabe,analizza:analizza,pulito:pulito,daArgo:daArgo,durata:durata,racconta:racconta,nuovo:nuovo,midiDa:midiDa,TONALITA:TONALITA,RITMI:RITMI,misura:misura,finale:finale};
if(typeof module==='object'&&module.exports){module.exports=T;return}

/* ================= SUONO ================= */
var ctx=null,uscita=null,rumore=null,corsa=null;
function audio(){if(!ctx){var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();uscita=ctx.createDynamicsCompressor();uscita.connect(ctx.destination);
  rumore=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.3),ctx.sampleRate);var d=rumore.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ctx.state!=='running')ctx.resume();return ctx}
function nota(p,quando,dura,vol,bus,tipo){var f=440*Math.pow(2,(p-69)/12),g=ctx.createGain(),fine=quando+Math.max(.12,dura)+.18;g.gain.setValueAtTime(.0001,quando);g.gain.exponentialRampToValueAtTime(vol,quando+.012);g.gain.exponentialRampToValueAtTime(vol*.45,quando+.18);g.gain.setValueAtTime(vol*.45,Math.max(quando+.18,fine-.18));g.gain.exponentialRampToValueAtTime(.0001,fine);g.connect(bus);
  [[1,1,tipo||'triangle'],[2,.22,'sine']].forEach(function(x){var o=ctx.createOscillator(),v=ctx.createGain();o.type=x[2];o.frequency.value=f*x[0];v.gain.value=x[1];o.connect(v);v.connect(g);o.start(quando);o.stop(fine+.02)})}
function accordo(s,quando,dura,vol,bus){var a=leggiAccordo(s);if(!a)return;nota(36+a.r,quando,dura,vol*1.3,bus);a.int.forEach(function(i,k){var p=52+((a.r+i-52)%12+12)%12;nota(p,quando+k*.012,dura,vol,bus)})}
function colpo(tipo,q,bus){var g=ctx.createGain();g.connect(bus);if(tipo==='cassa'){var o=ctx.createOscillator();o.frequency.setValueAtTime(150,q);o.frequency.exponentialRampToValueAtTime(42,q+.11);g.gain.setValueAtTime(.95,q);g.gain.exponentialRampToValueAtTime(.001,q+.28);o.connect(g);o.start(q);o.stop(q+.3);return}
  var s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),l=tipo==='piatto'?.05:.17;s.buffer=rumore;f.type='highpass';f.frequency.value=tipo==='piatto'?7500:1400;g.gain.setValueAtTime(tipo==='piatto'?.2:.5,q);g.gain.exponentialRampToValueAtTime(.001,q+l);s.connect(f);f.connect(g);s.start(q);s.stop(q+l+.02)}
function ferma(){if(corsa){clearInterval(corsa.timer);corsa.bus.gain.setTargetAtTime(0,ctx.currentTime,.02);var b=corsa.bus;setTimeout(function(){b.disconnect()},250);corsa=null}aggiornaSuona();segnaPasso(-1)}
/* un solo orologio per melodia, accordi e base: restano sempre insieme */
function suona(cosa,b){ferma();if(!audio())return avviso('Questo browser non può suonare.');A.zitta();
  var M=misura(b),passi=M*2,mel=cosa.mel&&b.note.length,acc=cosa.acc&&b.accordi.length,bas=cosa.base&&/x/.test(b.base.cassa+b.base.rullante+b.base.piatto);
  if(!mel&&!acc&&!bas){avviso('Non c\'è ancora niente da suonare.');return}
  var batt=Math.max(mel?Math.ceil(durata(b)/M):0,acc&&!mel?b.accordi.length:0),fine=batt?batt*passi:Infinity,ev={},pos=0;
  if(mel)b.note.forEach(function(n){if(n.p!==null)(ev[pos*2]=ev[pos*2]||[]).push(n);pos+=n.d});
  var bus=ctx.createGain();bus.connect(uscita);var c=corsa={bus:bus,k:0,t:ctx.currentTime+.08,cosa:cosa,b:b};
  function giro(){while(c.t<ctx.currentTime+.18){if(c.k>=fine){if(ctx.currentTime>c.t+.3)ferma();return}
    var s=60/b.bpm/4,q=c.t,pi=c.k%passi;
    if(ev[c.k])ev[c.k].forEach(function(n){nota(n.p,q,n.d*2*s*.95,.3,bus)});
    if(acc&&pi===0)accordo(b.accordi[(c.k/passi)%b.accordi.length],q,passi*s*.95,mel?.085:.13,bus);
    if(bas)['cassa','rullante','piatto'].forEach(function(x){if(b.base[x][pi]==='x')colpo(x,q,bus)});
    (function(p){setTimeout(function(){if(corsa===c)segnaPasso(bas?p:-1)},Math.max(0,(q-ctx.currentTime)*1000))})(pi);
    c.k++;c.t+=s}}
  c.timer=setInterval(giro,40);giro();aggiornaSuona()}

/* ================= STUDIO ================= */
var A=window.ARGO,$=function(i){return document.getElementById(i)},B,id=null,storia=[],scelta=-1,dura=2,salvato='',scheda='melodia';
function el(n,c,t){var e=document.createElement(n);if(c)e.className=c;if(t!==undefined)e.textContent=t;return e}
function tasto(t,f,c){var b=el('button',c,t);b.type='button';b.onclick=f;return b}
function avviso(t){$('sAvviso').textContent=t||''}
try{B=pulito(JSON.parse(A.leggi('brano')||'{}'));id=A.leggi('branoid')||null}catch(e){B=nuovo()}
salvato=A.leggi('branosalvato')||'';
function ricorda(){A.salva('brano',JSON.stringify(B));A.salva('branoid',id||'');A.salva('branosalvato',salvato)}
function daSalvare(){return JSON.stringify(B)!==(salvato||JSON.stringify(nuovo()))}
function cambia(f){storia.push(JSON.stringify([B,scelta]));if(storia.length>80)storia.shift();f();ricorda();disegna()}
function annulla(){if(!storia.length)return avviso('Non c\'è niente da annullare.');var s=JSON.parse(storia.pop());s[0].testo=B.testo;B=pulito(s[0]);scelta=s[1];ricorda();disegna()}

var SVG='http://www.w3.org/2000/svg';function sv(n,a,t){var e=document.createElementNS(SVG,n);for(var k in a)e.setAttribute(k,a[k]);if(t!==undefined)e.textContent=t;return e}
function disegnoChitarra(s){var f=chitarra(s),usati=f.filter(function(x){return x>0}),min=Math.min.apply(0,usati.length?usati:[1]),max=Math.max.apply(0,usati.length?usati:[1]),da=max>4?min:1,g=sv('svg',{viewBox:'0 0 120 138',width:120,height:138,role:'img','aria-label':'Chitarra, '+nomeAccordo(s)+': '+f.map(function(x){return x===null?'x':x}).join(' ')});
  for(var i=0;i<6;i++)g.appendChild(sv('line',{x1:22+i*16,x2:22+i*16,y1:26,y2:126,stroke:'#cdbdf0','stroke-width':1.3}));for(i=0;i<=4;i++)g.appendChild(sv('line',{x1:22,x2:102,y1:26+i*25,y2:26+i*25,stroke:'#cdbdf0','stroke-width':i===0&&da===1?4:1.3}));
  if(da>1)g.appendChild(sv('text',{x:3,y:43,fill:'#f6f2ff','font-size':13},da));
  f.forEach(function(x,k){if(!x)g.appendChild(sv('text',{x:22+k*16,y:18,'text-anchor':'middle',fill:'#f6f2ff','font-size':14},x===null?'×':'○'));else g.appendChild(sv('circle',{cx:22+k*16,cy:26+(x-da)*25+12.5,r:6.6,fill:'#f3a6ea'}))});return g}
function disegnoPiano(s){var a=leggiAccordo(s),su=a.int.map(function(i){return a.r+i}),g=sv('svg',{viewBox:'0 0 212 90',width:212,height:90,role:'img','aria-label':'Pianoforte, '+nomeAccordo(s)}),x=1,bianchi=[0,2,4,5,7,9,11],k;
  for(k=0;k<24;k++)if(bianchi.indexOf(k%12)>-1){g.appendChild(sv('rect',{x:x,y:1,width:15,height:88,rx:2,fill:su.indexOf(k)>-1?'#f3a6ea':'#fbf9ff',stroke:'#2a1e47'}));x+=15}
  x=1;for(k=0;k<24;k++){if(bianchi.indexOf(k%12)>-1)x+=15;else g.appendChild(sv('rect',{x:x-5,y:1,width:10,height:54,rx:2,fill:su.indexOf(k)>-1?'#c04bb3':'#1a1030',stroke:'#2a1e47'}))}return g}

/* la libreria degli spartiti si carica solo quando serve */
var carico=null;function conAbc(f){if(window.ABCJS)return f();if(!carico){carico=new Promise(function(ok,no){var s=document.createElement('script');s.src='abcjs-basic-min.js?v=6.7.3';s.onload=ok;s.onerror=function(){carico=null;no()};document.head.appendChild(s)})}carico.then(f,function(){avviso('Non riesco a caricare lo spartito. Controlla internet.')})}
function spartito(dove,b,tocca){conAbc(function(){var x=abc(b);window.ABCJS.renderAbc(dove,x.testo,{responsive:'resize',staffwidth:640,paddingtop:4,paddingbottom:4,add_classes:true,selectionColor:'#7c3aed',clickListener:tocca?function(e){if(e&&e.startChar>=0){var t=x.dove.filter(function(d){return e.startChar<d[1]&&e.endChar>d[0]})[0];if(t)tocca(t[2])}}:undefined});
  if(tocca&&scelta>=0){var v=0,ele=dove.querySelectorAll('.abcjs-note,.abcjs-rest');x.dove.forEach(function(d,i){if(d[2]===scelta&&ele[i])ele[i].classList.add('scelta')})}
  if(tocca&&scelta<0)dove.parentNode.scrollTop=1e6})}

function disegna(){
  $('sTitolo').value=B.titolo;$('sTon').value=B.ton;$('sTempo').value=B.tempo;$('sBpm').value=B.bpm;if($('sTesto').value!==B.testo)$('sTesto').value=B.testo;
  if(scelta>=B.note.length)scelta=-1;
  document.querySelectorAll('[data-sch]').forEach(function(x){var o=x.dataset.sch===scheda;x.classList.toggle('on',o);x.setAttribute('aria-pressed',o);$('sch_'+x.dataset.sch).hidden=!o});
  document.querySelectorAll('[data-dur]').forEach(function(x){var o=+x.dataset.dur===dura;x.classList.toggle('on',o);x.setAttribute('aria-pressed',o)});
  if(scheda==='melodia'){spartito($('spartito'),B,function(i){scelta=scelta===i?-1:i;if(scelta>=0&&B.note[i].p!==null&&audio())nota(B.note[i].p,ctx.currentTime,.3,.3,uscita);disegna()});
    $('sNota').textContent=scelta>=0?'Nota scelta: tocca un tasto per cambiarla.':B.note.length?'Tocca i tasti per aggiungere note, o una nota sullo spartito per cambiarla.':'Tocca i tasti del pianoforte: ogni nota finisce sullo spartito.'}
  if(scheda==='accordi')disegnaAccordi();if(scheda==='testo')disegnaTesto();if(scheda==='base')disegnaBase();
  $('sStato').textContent=daSalvare()?'Da salvare':id?'Salvato nel quaderno':''}
var visto='';
function disegnaAccordi(){var box=$('sDisp');box.textContent='';var G=GRADI[/m$/.test(B.ton)?'m':'M'];
  accordiDi(B.ton).forEach(function(a,i){var b=tasto('',function(){visto=a;if(audio())accordo(a,ctx.currentTime,1,.16,uscita);disegnaAccordi()},'acc'+(visto===a?' on':''));b.appendChild(el('b','',nomeAccordo(a)));b.appendChild(el('small','',a+' · '+G[i]));box.appendChild(b)});
  if(!visto||!leggiAccordo(visto))visto=accordiDi(B.ton)[0];
  var d=$('sDia');d.textContent='';d.appendChild(disegnoPiano(visto));d.appendChild(disegnoChitarra(visto));$('sVisto').textContent=nomeAccordo(visto)+' ('+visto+')';
  var g=$('sGiro');g.textContent='';if(!B.accordi.length)g.appendChild(el('p','nota','Il giro è vuoto: scegli un accordo e premi «Aggiungi al giro», oppure parti da uno pronto.'));
  B.accordi.forEach(function(a,i){var b=tasto(nomeAccordo(a)+' ×',function(){cambia(function(){B.accordi.splice(i,1)})});b.setAttribute('aria-label','Togli '+nomeAccordo(a)+' dal giro');g.appendChild(b)})}
function disegnaTesto(){var t=$('sRighe');t.textContent='';analizza(B.testo).forEach(function(x){var r=el('div','riga');r.appendChild(el('span','fine',x.r?x.r.split(/\s+/).slice(-2).join(' '):'\u00a0'));if(x.s)r.appendChild(el('span','sil',x.s+' sillabe'));if(x.rima!==undefined){var c=el('b','rima',String.fromCharCode(65+x.rima%26));c.style.background='hsl('+(x.rima*67+280)%360+',70%,78%)';r.appendChild(c)}t.appendChild(r)})}
function disegnaBase(){var g=$('sGriglia');g.textContent='';var n=misura(B)*2;g.style.gridTemplateColumns='86px repeat('+n+',minmax(20px,1fr))';[['cassa','Cassa'],['rullante','Rullante'],['piatto','Piatto']].forEach(function(x){g.appendChild(el('span','',x[1]));for(var i=0;i<n;i++)(function(i){var o=B.base[x[0]][i]==='x',b=tasto('',function(){cambia(function(){var s=B.base[x[0]].split('');s[i]=o?'.':'x';B.base[x[0]]=s.join('')});if(!o&&audio()&&!corsa)colpo(x[0],ctx.currentTime,uscita);if(corsa&&corsa.b!==B)corsa.b.base=B.base;var k=g.querySelector('[data-k="'+x[0]+i+'"]');if(k)k.focus()},'passo'+(o?' pieno':'')+(i%4===0?' forte':''));b.dataset.p=i;b.dataset.k=x[0]+i;b.setAttribute('aria-label',x[1]+', passo '+(i+1));b.setAttribute('aria-pressed',o);g.appendChild(b)})(i)})}
function segnaPasso(p){if(scheda!=='base'&&p>=0)return;document.querySelectorAll('#sGriglia .ora').forEach(function(x){x.classList.remove('ora')});if(p>=0)document.querySelectorAll('#sGriglia [data-p="'+p+'"]').forEach(function(x){x.classList.add('ora')})}
function aggiornaSuona(){if($('sSuona'))$('sSuona').textContent=corsa?'Ferma':'Suona tutto'}

/* pianoforte: due ottave, dal Do centrale */
(function(){var p=$('sPiano'),bianchi=[0,2,4,5,7,9,11],k,nb=0;for(k=60;k<=84;k++){var b=bianchi.indexOf(k%12)>-1,nome=DIESIS[k%12],t=el('button',b?'bianco':'nero');t.type='button';t.setAttribute('aria-label',italiano(nome)+' '+(Math.floor(k/12)-1));
  if(b){t.appendChild(el('span','',italiano(nome)));t.style.left=nb/15*100+'%';nb++}else t.style.left='calc('+nb/15*100+'% - 2.1%)';
  (function(k){t.onclick=function(){if(audio())nota(k,ctx.currentTime,dura*30/B.bpm,.32,uscita);inserisci(k)}})(k);p.appendChild(t)}})();
function inserisci(p){if($('sSolo').checked)return;avviso('');cambia(function(){if(scelta>=0){B.note[scelta].p=p;return}if(B.note.length>=400)return avviso('Il brano è molto lungo: salvalo e continua in uno nuovo.');B.note.push({p:p,d:dura})})}

var tonSel=$('sTon');TONALITA.forEach(function(t){var o=el('option','',nomeAccordo(t.replace('m',''))+(/m$/.test(t)?' minore':' maggiore'));o.value=t;tonSel.appendChild(o)});
$('sTon').onchange=function(){var v=this.value;visto='';cambia(function(){B.ton=v})};
$('sTempo').onchange=function(){var v=this.value;ferma();cambia(function(){B.tempo=v})};
$('sBpm').onchange=function(){var v=num(this.value,40,200,B.bpm);cambia(function(){B.bpm=v});if(corsa)corsa.b.bpm=v};
$('sTitolo').oninput=function(){B.titolo=this.value.slice(0,80);ricorda()};$('sTitolo').onchange=disegna;
$('sTesto').oninput=function(){B.testo=this.value.slice(0,8000);ricorda();disegnaTesto();$('sStato').textContent='Da salvare'};
document.querySelectorAll('[data-sch]').forEach(function(x){x.onclick=function(){scheda=x.dataset.sch;avviso('');disegna()}});
document.querySelectorAll('[data-dur]').forEach(function(x){x.onclick=function(){dura=+x.dataset.dur;if(scelta>=0)cambia(function(){B.note[scelta].d=dura});else disegna()}});
$('sPausa').onclick=function(){inserisci(null)};
$('sTogli').onclick=function(){if(!B.note.length)return;cambia(function(){B.note.splice(scelta>=0?scelta:B.note.length-1,1);scelta=-1})};
$('sAnnulla').onclick=annulla;
$('sSu').onclick=function(){visto='';cambia(function(){B=trasponi(B,1)})};$('sGiu').onclick=function(){visto='';cambia(function(){B=trasponi(B,-1)})};
$('sAggiungi').onclick=function(){if(B.accordi.length>=16)return avviso('Il giro può avere al massimo 16 accordi.');cambia(function(){B.accordi.push(visto)})};
$('sSvuota').onclick=function(){cambia(function(){B.accordi=[]})};
[['Solare','I V vi IV',[0,4,5,3],0],['Malinconico','vi IV I V',[5,3,0,4],0],['Anni 50','I vi IV V',[0,5,3,4],0],['Epico','i VI III VII',[0,5,2,6],1],['Notturno','i iv VI v',[0,3,5,4],1]].forEach(function(x){$('sPronti').appendChild(tasto(x[0],function(){cambia(function(){var min=/m$/.test(B.ton);if(x[3]!==(min?1:0)&&!B.note.length)B.ton=x[3]?'Am':'C';
  var t=/m$/.test(B.ton)===!!x[3]?B.ton:x[3]?tonDa(accordiDi(B.ton)[5]):accordiDi(B.ton)[2],l=accordiDi(t);B.accordi=x[2].map(function(i){return l[i]});visto=B.accordi[0]})}))});
Object.keys(RITMI).forEach(function(n){$('sRitmi').appendChild(tasto(n,function(){var r=RITMI[n];cambia(function(){B.base={cassa:r.cassa,rullante:r.rullante,piatto:r.piatto};if(!B.note.length)B.bpm=r.bpm});suona({base:true},B)}))});
$('sPulisciB').onclick=function(){ferma();cambia(function(){B.base=nuovo().base})};
$('sSuona').onclick=function(){avviso('');if(corsa)ferma();else suona({mel:true,acc:true,base:true},B)};
$('sSuonaGiro').onclick=function(){if(corsa)ferma();else suona({acc:true},B)};$('sSuonaBase').onclick=$('sBaseTesto').onclick=function(){if(corsa)ferma();else suona({base:true},B)};
$('sStampa').onclick=function(){document.body.classList.add('stampa');window.print();document.body.classList.remove('stampa')};

/* ---------- quaderno ---------- */
var occupato=false;
function chiama(d,f){if(occupato)return;occupato=true;avviso('Un attimo…');A.api(d).then(function(r){occupato=false;avviso('');if(!r.ok)return avviso(r.errore||'Qualcosa non ha funzionato.');f(r)},function(){occupato=false;avviso('Non riesco a collegarmi. Il brano resta salvato su questo computer.')})}
$('sSalva').onclick=function(){var inviato=JSON.stringify(B),era=B;chiama({azione:'quaderno',op:'salva',id:id,brano:JSON.parse(inviato)},function(r){if(B!==era&&JSON.stringify(B)!==inviato&&!id&&r.id)salvato='';id=r.id;salvato=inviato;ricorda();disegna();avviso(r.delicato?r.messaggio.replace(/\*\*/g,''):'Salvato nel quaderno.')})};
function sicura(){return !daSalvare()||window.confirm('Il brano aperto non è salvato nel quaderno. Vuoi lasciarlo?')}
function apri(b,i,s){ferma();B=pulito(b);id=i;salvato=s?JSON.stringify(B):'';storia=[];scelta=-1;visto='';ricorda();disegna()}
$('sNuovo').onclick=function(){if(sicura()){apri({},null);avviso('')}};
$('sQuaderno').onclick=function(){if(!$('sLista').hidden){$('sLista').hidden=true;return}chiama({azione:'quaderno',op:'lista'},function(r){var l=$('sLista');l.textContent='';l.hidden=false;if(!r.brani.length)l.appendChild(el('p','nota','Il quaderno è vuoto: salva il tuo primo brano.'));
  r.brani.forEach(function(x){var d=el('div','riga');d.appendChild(tasto(x.titolo,function(){if(!sicura())return;chiama({azione:'quaderno',op:'apri',id:x.id},function(q){apri(q.brano,q.id,true);l.hidden=true})}));d.appendChild(el('span','nota',x.t?new Date(x.t).toLocaleDateString('it-IT'):''));
    var c=tasto('Butta',function(){if(window.confirm('Buttare «'+x.titolo+'»?'))chiama({azione:'quaderno',op:'cestino',id:x.id},function(){d.remove();if(!l.children.length)l.hidden=true;if(id===x.id){id=null;salvato='';ricorda();disegna()}})});c.setAttribute('aria-label','Butta '+x.titolo);d.appendChild(c);l.appendChild(d)})})};

/* ---------- Argo ---------- */
function mostraStudio(s){if(s)scheda=s;A.zitta();$('studio').hidden=false;document.body.classList.add('instudio');avviso('');disegna();$('sChiudi').focus()}
function chiudi(){ferma();$('studio').hidden=true;document.body.classList.remove('instudio');$('apriStudio').focus()}
$('sChiudi').onclick=chiudi;$('apriStudio').onclick=function(){mostraStudio()};
$('sArgo').onclick=function(){chiudi();A.attivita({melodia:'melodia',accordi:'accordi',testo:'testo',base:'base'}[scheda])};
document.addEventListener('keydown',function(e){if($('studio').hidden)return;if(e.key==='Escape'){e.stopImmediatePropagation();chiudi()}else if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/^(TEXTAREA|INPUT)$/.test(e.target.tagName)){e.preventDefault();annulla()}},true);
window.addEventListener('pagehide',function(){if(corsa)ferma()});
window.MUSICA={brano:function(){return racconta(B)},ferma:function(){if(corsa)ferma()},
  /* quello che propone Argo si ascolta in chat; entra nel suo brano solo se lo sceglie lei, e si può annullare */
  proposta:function(d,m){var b=nuovo(),cosa={},q;b.bpm=B.bpm;b.ton=B.ton;
    if(m.melodia){b=daArgo(m.melodia);cosa.mel=true;q=el('div','foglio');d.appendChild(q);spartito(q,b)}
    var acc=(m.accordi||[]).map(function(x){return String(x).trim()}).filter(leggiAccordo);if(acc.length&&!b.accordi.length)b.accordi=acc;
    if(b.accordi.length){cosa.acc=true;q=el('div','diagrammi');b.accordi.filter(function(x,i,l){return l.indexOf(x)===i}).forEach(function(a){var f=el('figure');f.appendChild(disegnoChitarra(a));f.appendChild(el('figcaption','',nomeAccordo(a)));q.appendChild(f)});d.appendChild(el('p','',b.accordi.map(nomeAccordo).join(' – ')));d.appendChild(q)}
    if(m.base){b.base={cassa:riga16(m.base.cassa),rullante:riga16(m.base.rullante),piatto:riga16(m.base.piatto)};if(/x/.test(b.base.cassa+b.base.rullante+b.base.piatto)){cosa.base=true;if(!m.melodia)b.bpm=num(m.base.bpm,40,200,90)}}
    if(!cosa.mel&&!cosa.acc&&!cosa.base)return;
    var r=el('div','azioni');r.appendChild(tasto('Ascolta',function(){if(corsa&&corsa.b===b)ferma();else suona(cosa,b)}));
    r.appendChild(tasto('Metti nel mio brano',function(){cambia(function(){if(cosa.mel){B.note=b.note;B.ton=b.ton;B.tempo=b.tempo;B.bpm=b.bpm;if(!B.titolo)B.titolo=b.titolo}if(cosa.acc)B.accordi=b.accordi.slice();if(cosa.base){B.base=b.base;if(!cosa.mel&&!B.note.length)B.bpm=b.bpm}B=pulito(B);scelta=-1;visto=''});ferma();mostraStudio(cosa.mel?'melodia':cosa.acc?'accordi':'base');avviso('Fatto. Se non ti piace, premi Annulla.')}));d.appendChild(r)}};
})(typeof window==='undefined'?global:window);
