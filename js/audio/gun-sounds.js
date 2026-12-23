// [HORNCAM] js/audio/gun-sounds.js
// ---------- Sons de disparo e de cápsulas, prontos em memória ----------
// Cada arma tem o seu som, calculado uma vez (ao equipar) e guardado: tocar um tiro cria só 2 nós de áudio.
// Antes cada tiro montava ~7 nós + reverberação ao vivo, e as armas rápidas (MP5K, Uzi, P90, Kriss, Famas, Minigun) só tocavam o estouro a cada 3º tiro.
// Perfil: len duração · ck estalo [freq, decaimento, ganho] · bd corpo [freq, decaimento, ganho] · th soco grave [de, até, duração, ganho] · tl eco [duração, freq, ganho] · mc mecanismo (ferrolho) · v volume
var GSND=(function(){
const T={
  pistol:{len:.34,ck:[3600,26,.8],bd:[900,20,.9],th:[190,55,.09,.7],tl:[.3,900,.13],mc:.16,v:.62},
  smg:{len:.24,ck:[3900,34,.75],bd:[1050,27,.85],th:[175,65,.06,.55],tl:[.2,1000,.09],mc:.2,v:.55},
  rifle:{len:.42,ck:[4400,24,1],bd:[820,16,1],th:[160,45,.11,.85],tl:[.4,800,.17],mc:.12,v:.76},
  lmg:{len:.38,ck:[4000,22,.95],bd:[700,15,1.05],th:[140,42,.11,.95],tl:[.34,700,.16],mc:.16,v:.78},
  sniper:{len:.95,ck:[4200,15,1],bd:[560,8,1.15],th:[115,28,.24,1.2],tl:[.9,520,.3],mc:0,v:.98},
  shotgun:{len:.7,ck:[2900,15,.85],bd:[620,9,1.2],th:[125,30,.2,1.15],tl:[.62,560,.24],mc:0,v:.94},
  minigun:{len:.17,ck:[4200,38,.8],bd:[900,30,.9],th:[150,60,.05,.6],tl:[.13,900,.08],mc:.1,v:.46},
  sil:{len:.2,ck:[1500,40,.4],bd:[620,30,.8],th:[230,90,.05,.4],tl:[.12,600,.05],mc:.4,v:.27}};
// ajustes por arma: p = tom (maior = mais agudo/seco) · v = volume · l = duração
const K={Glock17:{p:1.08},M1911:{p:.9},Deagle:{p:.7,v:1.4,l:1.5},LugerP08:{p:1.15},Usp45:{t:'sil'},Mp5K:{p:1.05},Uzi:{p:.94},P90:{p:1.22},Kriss:{t:'sil',p:.92},Sten:{p:.84},PPHS:{p:1.1,v:1.06},
  AK47:{p:.86,v:1.06},M16A4:{p:1.1},G36:{p:1.04},ScarH:{p:.82,v:1.12,l:1.15},Famas:{p:1.16,l:.85},M1Garand:{p:.78,v:1.15,l:1.35},Spas12:{p:.95},AA12:{p:1.08,v:.86,l:.62},M249:{p:1.08},M60:{p:.86},
  L115:{p:1.08},Barrett:{p:.74,l:1.2},VSS:{t:'sil',p:.8,v:1.2}};
const SR=32000,NV=3,C={},VO=[];let casN=0;
// filtro de 2ª ordem (RBJ) aplicado no próprio vetor; bp = passa-banda
function flt(a,f,q,bp){const w=2*Math.PI*Math.min(f,SR*.45)/SR,cs=Math.cos(w),al=Math.sin(w)/(2*q),a0=1+al,b0=(bp?al:(1-cs)/2)/a0,b1=bp?0:(1-cs)/a0,b2=bp?-b0:b0,a1=-2*cs/a0,a2=(1-al)/a0;
  let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<a.length;i++){const x=a[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;a[i]=y}return a}
function noise(n,env){const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*env(i/SR);return a}
function add(o,a,g,at){const s=(at||0)*SR|0;for(let i=0;i<a.length&&i+s<o.length;i++)o[i+s]+=a[i]*g}
function finish(o,peak){let m=0;const n=o.length,f=Math.min(n,SR*.03|0);for(let i=0;i<n;i++){o[i]=Math.tanh(o[i]*1.6);if(i>=n-f)o[i]*=(n-i)/f;m=Math.max(m,Math.abs(o[i]))}if(m>0)for(let i=0;i<n;i++)o[i]*=peak/m;return o}
function synth(key){
  const k=K[key]||{},d=typeof PK_BY!=='undefined'&&PK_BY[key],t=T[k.t||(d&&d.t)||'rifle'],p=(k.p||1)*(1+(Math.random()-.5)*.04),l=k.l||1,o=new Float32Array(SR*t.len*l|0),n=o.length;
  add(o,flt(noise(n,x=>Math.exp(-x*t.ck[1]*1.6/l)),t.ck[0]*p,.8,true),t.ck[2]*1.7);
  add(o,flt(noise(n,x=>Math.exp(-x*t.bd[1]/l)),t.bd[0]*p,.7),t.bd[2]*2);
  {const m=t.th[2]*l*1.6*SR|0,a=new Float32Array(m);let ph=0;for(let i=0;i<m;i++){const u=i/m;ph+=2*Math.PI*t.th[0]*p*Math.pow(t.th[1]/t.th[0],u)/SR;a[i]=Math.sin(ph)*(1-u)*(1-u)}add(o,a,t.th[3]*.9)}
  {const m=t.tl[0]*l*SR|0,a=noise(m,x=>Math.min(1,x/.012)*Math.exp(-x*5/(t.tl[0]*l)));add(o,flt(a,t.tl[1]*p,.6),t.tl[2]*2.4,.022);add(o,a,t.tl[2]*.9,.075)}   // eco do ambiente
  if(t.mc)add(o,flt(noise(SR*.03|0,x=>Math.exp(-x*160)),2600*p,2.2,true),t.mc*1.8,Math.min(.045,t.len*.2));   // ferrolho
  return finish(o,Math.min(1,t.v*(k.v||1)))}
// cápsula: 'h' latão em piso duro (toque + tinido curto), 's' na terra (batida abafada), 'p' cartucho plástico de escopeta
function synthCas(ty){const o=new Float32Array(SR*(ty==='h'?.2:.09)|0),n=o.length,f=(ty==='h'?3300:ty==='p'?900:1300)*(1+(Math.random()-.5)*.35);
  add(o,flt(noise(SR*.012|0,x=>Math.exp(-x*300)),ty==='h'?2400:ty==='p'?700:900,.8),1.1);
  if(ty==='h')for(const[m,g,d]of[[1,.5,26],[1.52,.3,34],[2.21,.16,48]]){const a=new Float32Array(n),w=2*Math.PI*Math.min(f*m,14000)/SR;for(let i=0;i<n;i++)a[i]=Math.sin(w*i)*Math.exp(-i/SR*d);add(o,a,g);add(o,a,g*.35,.055+Math.random()*.03)}
  else add(o,flt(noise(n,x=>Math.exp(-x*70)),f,1.2,true),.8);
  return finish(o,ty==='h'?.2:ty==='p'?.2:.13)}
function buf(A,a){const b=A.createBuffer(1,a.length,SR);b.getChannelData(0).set(a);return b}
function bank(id,mk){const A=ac();if(!A)return null;let c=C[id];if(!c)c=C[id]=[buf(A,mk())];return c}
function fill(id,mk,n){const c=bank(id,mk);if(!c||c.q||c.length>=n)return;c.q=1;const go=()=>{c.push(buf(AC,mk()));if(c.length<n)setTimeout(go,60)};setTimeout(go,60)} // variações aos poucos, sem travar o quadro
function play(b,g,rate,max){const A=AC;if(!A||A.state!=='running')return null;const sp=spat(),s=A.createBufferSource(),G=A.createGain();s.buffer=b;s.playbackRate.value=rate;G.gain.value=g*(typeof SV==='number'?SV:1)*(sp?sp.a:1);s.connect(G);spOut(A,G);s.start();
  if(max){VO.push({s,G});s.onended=()=>{const i=VO.findIndex(v=>v.s===s);if(i>=0)VO.splice(i,1)};
    if(VO.length>max){const v=VO.shift(),t=A.currentTime;v.G.gain.setTargetAtTime(0,t,.012);v.s.stop(t+.06)}} // limite de tiros soando juntos
  return s}
const st={shots:0,cas:0};
return{st,T,K,synth,synthCas,
  prep(key){fill('g:'+key,()=>synth(key),NV);fill('c:h',()=>synthCas('h'),5);fill('c:s',()=>synthCas('s'),4);fill('c:p',()=>synthCas('p'),3)},
  shot(key,g){const id='g:'+key,c=bank(id,()=>synth(key));if(!c)return;fill(id,()=>synth(key),NV);st.shots++;play(c[Math.random()*c.length|0],g,1+(Math.random()-.5)*.03,isTouch?8:12)},
  casing(s){const ty=s.kind==='shotgun'?'p':s.hard?'h':'s',c=bank('c:'+ty,()=>synthCas(ty));if(!c)return;st.cas++;sndAt(s.m.position,()=>play(c[Math.random()*c.length|0],s.kind==='sniper'||s.kind==='lmg'?1.15:s.kind==='pistol'||s.kind==='smg'?.8:1,.92+Math.random()*.2))}};
})();
