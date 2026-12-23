// [HORNCAM] js/debug/debugger.js
// ===== DEPURADOR DE DESEMPENHO COMPLETO (PC e celular) =====
// Abrir: ?dbg=1 · tecla F2 · 5 toques rápidos no canto superior direito (depois o botão DBG fica salvo).
// Mede: tempo de quadro e picos, CPU por etapa e por tarefa de quadro, GPU (quando o aparelho permite), cena (triângulos por grupo, sombras, luzes),
// HUD/DOM (mutações por segundo, canvas 2D, CSS caro), memória/GC, tarefas longas e recompilações de shader.
// Tem testes A/B (liga/desliga sombras, pós, zumbis, HUD, luzes, grupos da cena...) e um AUTO-DIAGNÓSTICO que mede o ganho de cada um.
// "Copiar relatório" gera um texto completo para colar no chat.
(function(){
if(window.DBG)return;
const D=window.DBG={on:false,started:false};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ge=n=>{try{return(0,eval)(n)}catch(e){return undefined}};       // lê/escreve variáveis globais (let/const) por nome
const gs=(n,v)=>{window.__dbgv=v;try{(0,eval)(n+'=window.__dbgv')}catch(e){}};
const now=()=>performance.now();
// ---------- estado ----------
const S={};                 // tempo por função/tarefa: {avg,max,last,n}
let cur={};                 // tempo do quadro atual por nome
const H=[];                 // histórico de quadros {dt,cpu,ex}
const HN=300;
const spikes=[];            // quadros lentos
const prog={n:0,geo:0,tex:0};
let gpuEma=0,gpuAcc=0,gpuOK=false,fpsShown=0,exFrames=0,fpsT=now(),lastTime=-1,lastRaf=now();
let ltCount=0,ltMax=0,ltLog=[],heapLast=0,gcCount=0,gcLog=[];
const MUT={},C2={};let mutWin={},c2Win={},mutT=now();
let mode='m',tab='res',pre=null,panel=null,btn=null,gfx=null,lastUI=0,lastGfx=0,sceneInfo=null,sceneT=0,cssInfo=null,testState=null,testRes=null,testLog='';
const off={};              // estados dos testes A/B
// ---------- medição por função ----------
function add(name,ms){const s=S[name]||(S[name]={avg:0,max:0,last:0,n:0});s.last=ms;s.n++;s.avg+=(ms-s.avg)*.06;s.max=ms>s.max?ms:s.max*.996;cur[name]=(cur[name]||0)+ms}
function wrapGlobal(n,label){
  if(ge('typeof '+n)!=='function')return;const f=ge(n);if(f.__dbg)return;
  const w=function(){const t=now();try{return f.apply(this,arguments)}finally{add(label||n,now()-t)}};w.__dbg=1;gs(n,w)}
function wrapHooks(){
  const A=ge('FRAME_HOOKS');if(!A)return;
  for(let i=0;i<A.length;i++){const f=A[i];if(f.__dbg)continue;
    let nm=f.name&&f.name!=='tick'?f.name:'';const src=String(f).replace(/\s+/g,' ');
    if(!nm){const m=src.match(/ZOM|Z\.|TREEV|LOOT|SCOPE|FB\.|PK\.|NET\.|flash|lamp|dread|vulto|horror|post\.|moon|sky|water|grass|cloud/i);nm=(f.name||'hook')+(m?'~'+m[0]:'')}
    nm='gancho['+i+'] '+nm+' '+src.slice(0,38).replace(/[^\w(){}.,=>\[\]'$ ]/g,'');
    const w=function(dt){const t=now();try{return f.call(this,dt)}finally{add(nm,now()-t)}};w.__dbg=1;w.__orig=f;A[i]=w}}
const SECT=['update','netTick','fxVox','rebuildTick','visFrame','progWatch','horrorTick','lvTick','fxRender','ammoBoxTick','ecgTick','sanTick','lampTick','expo','lensTick','introTick','menuFrame','worldTick','finalizeVox','updateSpatialDiagnostics','perfReport'];
// ---------- GPU (consulta de tempo, quando o aparelho suporta) ----------
const SC={calls:0,tri:0,pts:0,lines:0};
function setupGPU(){
  let gl=null,ext=null;try{gl=renderer.getContext();ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch(e){}
  const orig=renderer.render.bind(renderer);let busy=false;const pend=[];
  renderer.render=function(s,c){
    if(busy)return orig(s,c);busy=true;let q=null;
    try{if(ext){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
      return orig(s,c)}
    finally{busy=false;if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);pend.push(q)}
      if(s===scene){const r=renderer.info.render;SC.calls=r.calls;SC.tri=r.triangles;SC.pts=r.points;SC.lines=r.lines}}}; // estatística só da passada da CENA (a do pós-processo zera os contadores)
  if(ext){D.pollGPU=()=>{while(pend.length){const q=pend[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;const dis=gl.getParameter(ext.GPU_DISJOINT_EXT);const ns=gl.getQueryParameter(q,gl.QUERY_RESULT);pend.shift();gl.deleteQuery(q);if(!dis)gpuAcc+=ns/1e6}};gpuOK=true}}
// ---------- canvas 2D e DOM ----------
function setupCanvas2D(){const P=CanvasRenderingContext2D.prototype;
  for(const m of['drawImage','fillRect','clearRect','putImageData','getImageData','fillText','strokeRect','fill','stroke']){const f=P[m];if(f.__dbg)continue;
    const w=function(){const k=((this.canvas&&(this.canvas.id||this.canvas.className))||'canvas')+'.'+m;c2Win[k]=(c2Win[k]||0)+1;return f.apply(this,arguments)};w.__dbg=1;P[m]=w}}
function elName(el){while(el&&el.nodeType!==1)el=el.parentNode;if(!el)return'?';let e=el,k=0;while(e&&!e.id&&e.parentElement&&k<4){e=e.parentElement;k++}
  const x=e.id?'#'+e.id:(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/)[0]:e.tagName.toLowerCase());return x+(e!==el?' › '+(el.id?'#'+el.id:el.tagName.toLowerCase()):'')}
function setupMut(){try{new MutationObserver(rs=>{for(const r of rs){if(r.target&&r.target.closest&&r.target.closest('#horncam-dbg'))continue;const k=elName(r.target)+' ['+r.type+(r.attributeName?':'+r.attributeName:'')+']';mutWin[k]=(mutWin[k]||0)+1}}).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true})}catch(e){}}
function setupLong(){try{new PerformanceObserver(l=>{for(const e of l.getEntries()){ltCount++;if(e.duration>ltMax)ltMax=e.duration;ltLog.push({t:+(e.startTime/1000).toFixed(1),ms:Math.round(e.duration)});if(ltLog.length>20)ltLog.shift()}}).observe({entryTypes:['longtask']})}catch(e){}}
// ---------- início ----------
function start(){
  if(D.started)return;D.started=true;
  for(const n of SECT)wrapGlobal(n);wrapHooks();setupGPU();setupCanvas2D();setupMut();setupLong();
  try{renderer.domElement.setAttribute('data-keep','1')}catch(e){}
  const st=document.createElement('style');st.textContent='body.dbgh>*:not([data-keep]):not(#horncam-dbg):not(#horncam-dbgbtn):not(script):not(style){display:none!important}';document.head.appendChild(st);
  requestAnimationFrame(loop)}
function loop(t){
  requestAnimationFrame(loop);
  const dt=t-lastRaf;lastRaf=t;const tm=ge('time'),ex=tm!==lastTime;lastTime=tm;
  if(D.pollGPU)D.pollGPU();
  const pt=ge('perfTimes')||{};
  if(ex){exFrames++;gpuEma+=(gpuAcc-gpuEma)*.1;gpuAcc=0}
  const rec={dt,cpu:ex?(pt.total||0):0,ex};H.push(rec);if(H.length>HN)H.shift();
  // picos: quadro real lento (>45 ms) ou CPU do quadro > 30 ms
  if(dt>45||(ex&&pt.total>30)){
    let top=[];for(const k in cur)top.push([k,cur[k]]);top.sort((a,b)=>b[1]-a[1]);
    const info=renderer.info,Zs=window.ZOM?ZOM.stats():null;
    const pg=(info.programs||[]).length,g=info.memory.geometries,tx=info.memory.textures;
    spikes.push({t:+(t/1000).toFixed(1),dt:Math.round(dt),cpu:+(pt.total||0).toFixed(1),scene:+(pt.scene||0).toFixed(1),post:+(pt.post||0).toFixed(1),top:top.slice(0,3).map(a=>a[0].slice(0,46)+' '+a[1].toFixed(1)+'ms').join(' | '),
      prog:pg-prog.n,geo:g-prog.geo,tex:tx-prog.tex,z:Zs?Zs.A+'/'+Zs.rigs:'',heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):0});if(spikes.length>40)spikes.shift()}
  {const info=renderer.info;prog.n=(info.programs||[]).length;prog.geo=info.memory.geometries;prog.tex=info.memory.textures}
  cur={};
  // GC (queda brusca do heap)
  if(performance.memory){const h=performance.memory.usedJSHeapSize/1048576;if(heapLast-h>4){gcCount++;gcLog.push({t:+(t/1000).toFixed(1),mb:Math.round(heapLast-h)});if(gcLog.length>15)gcLog.shift()}heapLast=h}
  // FPS (quadros executados por segundo)
  if(t-fpsT>=1000){fpsShown=Math.round(exFrames*1000/(t-fpsT));exFrames=0;fpsT=t;
    const w=(now()-mutT)/1000;mutT=now();for(const k in mutWin)MUT[k]=+(mutWin[k]/w).toFixed(1);for(const k in MUT)if(!(k in mutWin))delete MUT[k];mutWin={};
    for(const k in c2Win)C2[k]=+(c2Win[k]/w).toFixed(1);for(const k in C2)if(!(k in c2Win))delete C2[k];c2Win={};wrapHooks()}
  if(testState)testStep(t,dt,ex,pt);
  if(D.on&&t-lastUI>500){lastUI=t;render()}
  if(D.on&&tab==='res'&&t-lastGfx>120){lastGfx=t;graph()}
}
// ---------- cena ----------
function triOf(o){const g=o.geometry;if(!g)return 0;const n=g.index?g.index.count/3:(g.attributes.position?g.attributes.position.count/3:0);return n*(o.isInstancedMesh?o.count:1)}
function analyzeScene(){
  const out={groups:[],meshes:0,vis:0,inst:0,skin:0,lights:[],casters:0,castTri:0,tri:0,pts:0};
  scene.children.forEach((c,i)=>{const gI={name:(c.name||c.type)+'#'+i,obj:c,tri:0,m:0,inst:0};
    c.traverse(o=>{if(o.isLight){out.lights.push(o);return}if(o.isMesh||o.isInstancedMesh||o.isSkinnedMesh){out.meshes++;let v=true,p=o;while(p){if(!p.visible){v=false;break}p=p.parent}
      if(v){out.vis++;const t=triOf(o);gI.tri+=t;gI.m++;out.tri+=t;if(o.isInstancedMesh){out.inst++;gI.inst++}if(o.isSkinnedMesh)out.skin++;if(o.castShadow){out.casters++;out.castTri+=t}}}
      else if(o.isPoints||o.isLine){out.pts++}});
    if(c.isLight)out.lights.push(c);out.groups.push(gI)});
  out.groups.sort((a,b)=>b.tri-a.tri);return out}
function analyzeCSS(){
  const res=[];const W=innerWidth,Hh=innerHeight;let n=0;
  for(const el of document.querySelectorAll('body *')){if(el.closest('#horncam-dbg')||el.id==='horncam-dbgbtn')continue;if(++n>4000)break;const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')continue;
    const f=[];if(cs.filter!=='none')f.push('filter:'+cs.filter.slice(0,30));if(cs.backdropFilter&&cs.backdropFilter!=='none')f.push('backdrop-filter');if(cs.mixBlendMode!=='normal')f.push('blend:'+cs.mixBlendMode);
    if(cs.animationName!=='none')f.push('animação:'+cs.animationName);if(/\d{2,}px [^,]*$/.test(cs.boxShadow)&&cs.boxShadow!=='none'){const m=cs.boxShadow.match(/(\d+)px \d+px (\d+)px/);if(m&&+m[2]>=18)f.push('sombra '+m[2]+'px')}
    if(cs.willChange!=='auto')f.push('will-change');if(cs.position==='fixed'&&el.tagName!=='CANVAS'){const r=el.getBoundingClientRect();if(r.width*r.height>W*Hh*.5&&+cs.opacity>0)f.push('cobre '+Math.round(r.width*r.height/(W*Hh)*100)+'% da tela')}
    if(el.tagName==='CANVAS'){f.push('canvas '+el.width+'×'+el.height)}
    if(f.length)res.push((el.id?'#'+el.id:el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/)[0]:el.tagName.toLowerCase())+' → '+f.join(', '))}
  return{n:document.querySelectorAll('*').length,anims:document.getAnimations?document.getAnimations().length:0,list:res.slice(0,40)}}
// ---------- testes A/B ----------
const TESTS=[
 {id:'sh',name:'Sombras',on:()=>{renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=false},off:()=>{renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true}},
 {id:'post',name:'Pós-processamento',on:()=>gs('perfBypassPost',true),off:()=>gs('perfBypassPost',false)},
 {id:'zom',name:'Zumbis (lógica+corpos)',on:()=>{if(window.ZOM)ZOM.on=false},off:()=>{if(window.ZOM)ZOM.on=true},ok:()=>!!window.ZOM},
 {id:'hud',name:'HUD/DOM por cima do jogo',on:()=>document.body.classList.add('dbgh'),off:()=>document.body.classList.remove('dbgh')},
 {id:'lens',name:'Efeitos de lente (2D)',on:()=>{gs('lensEffectsEnabled',false);const c=$('lens');if(c)c.style.display='none'},off:()=>{gs('lensEffectsEnabled',true);const c=$('lens');if(c)c.style.display=''}},
 {id:'lights',name:'Luzes dinâmicas',on:()=>{D._lt=[];scene.traverse(o=>{if(o.isLight&&!o.isHemisphereLight&&!o.isAmbientLight&&o.visible){D._lt.push(o);o.visible=false}})},off:()=>{for(const o of D._lt||[])o.visible=true},slow:1},
 {id:'vox',name:'Voxels (paredes/chunks)',on:()=>{for(const c of vchunks)if(c.mesh)c.mesh.visible=false;for(const b of VBATCH)b.visible=false},off:()=>{for(const c of vchunks)if(c.mesh)c.mesh.visible=true;for(const b of VBATCH)b.visible=true},ok:()=>typeof vchunks!=='undefined'},
 {id:'gun',name:'Arma/braços',on:()=>{gun.visible=false},off:()=>{gun.visible=true}},
];
function groupTests(){const si=sceneInfo||analyzeScene();return si.groups.filter(g=>g.tri>0).slice(0,8).map(g=>({id:'g'+g.name,name:'Grupo '+g.name+' ('+Math.round(g.tri/1000)+'k tri)',on:()=>{g.was=g.obj.visible;g.obj.visible=false},off:()=>{g.obj.visible=g.was!==false}}))}
function toggle(t){if(off[t.id]){t.off();delete off[t.id]}else{t.on();off[t.id]=1}}
let seq=[],sIdx=0,sPhase=0,sT=0,sDt=[],sCpu=[],sGpu=[];
function runAuto(){
  if(testState)return;sceneInfo=analyzeScene();
  for(const k in off){const t=[...TESTS,...groupTests()].find(x=>x.id===k);if(t)t.off();delete off[k]}
  seq=[{id:'base',name:'LINHA DE BASE (tudo ligado)',on(){},off(){}},...TESTS.filter(t=>!t.ok||t.ok()),...groupTests()];sIdx=0;sPhase=0;sT=now();sDt=[];sCpu=[];sGpu=[];testRes=[];testState={};testLog='Fique parado olhando para a cena mais pesada. Rodando…'}
function testStep(t,dt,ex,pt){
  const cu=seq[sIdx];if(!cu){testState=null;testLog='Pronto.';mode='m';tab='ab';layout();render();toast('Simulação pronta! Toque em 📋 Copiar e cole no chat.');return}
  const warm=cu.slow?1800:700,meas=2600;
  if(sPhase===0){cu.on();sPhase=1;sT=t;sDt=[];sCpu=[];sGpu=[];testLog='Testando: '+cu.name+' ('+(sIdx+1)+'/'+seq.length+')'}
  else if(sPhase===1&&t-sT>warm){sPhase=2;sT=t;gpuEma=gpuEma}
  else if(sPhase===2){sDt.push(dt);if(ex){sCpu.push(pt.total||0);sGpu.push(gpuEma)}
    if(t-sT>meas){const m=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,srt=sDt.slice().sort((a,b)=>a-b);
      testRes.push({name:cu.name,dt:m(sDt),p95:srt[Math.floor(srt.length*.95)]||0,cpu:m(sCpu),gpu:m(sGpu),fps:sDt.length?1000/m(sDt):0});
      cu.off();sIdx++;sPhase=0}}}
// ---------- relatório ----------
function snapshot(){
  const L=[];const info=renderer.info;const dbgE=renderer.getContext().getExtension('WEBGL_debug_renderer_info');
  const gpuName=dbgE?renderer.getContext().getParameter(dbgE.UNMASKED_RENDERER_WEBGL):'n/d';
  L.push('=== RELATÓRIO DE DESEMPENHO · ISLAND OF THE DEAD ===');
  L.push('UA: '+navigator.userAgent);L.push('GPU: '+gpuName+' | núcleos: '+(navigator.hardwareConcurrency||'?')+' | RAM: '+(navigator.deviceMemory||'?')+' GB | DPR '+devicePixelRatio+' | tela '+innerWidth+'×'+innerHeight+' | canvas '+renderer.domElement.width+'×'+renderer.domElement.height);
  L.push('Mapa: '+((ge('MAP')||{}).id||'?')+' | OPT: '+JSON.stringify(ge('OPT')||{})+' | rede: '+(ge('NET')&&ge('NET').on?(ge('NET').host?'anfitrião':'cliente'):'solo'));
  const rs=H.slice(-120).filter(r=>r.ex);const dts=H.slice(-120).map(r=>r.dt).sort((a,b)=>a-b);const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
  L.push('FPS: '+fpsShown+' | intervalo médio '+mean(dts).toFixed(1)+' ms · p95 '+(dts[Math.floor(dts.length*.95)]||0).toFixed(1)+' · máx '+(dts[dts.length-1]||0).toFixed(0)+' | CPU/quadro '+mean(rs.map(r=>r.cpu)).toFixed(1)+' ms | GPU '+(gpuOK?gpuEma.toFixed(1)+' ms':'indisponível'));
  const pt=ge('perfTimes')||{};L.push('Etapas (ms): lógica '+(pt.logic||0).toFixed(1)+' · rede '+(pt.network||0).toFixed(1)+' · efeitos '+(pt.effects||0).toFixed(1)+' · iluminação '+(pt.lighting||0).toFixed(1)+' · cena(CPU) '+(pt.scene||0).toFixed(1)+' · pós(CPU) '+(pt.post||0).toFixed(1));
  L.push('Render (passada da cena): chamadas '+SC.calls+' · triângulos '+SC.tri+' · pontos '+SC.pts+' · linhas '+SC.lines+' | geometrias '+info.memory.geometries+' · texturas '+info.memory.textures+' · programas '+(info.programs||[]).length);
  if(performance.memory)L.push('Memória JS: '+Math.round(performance.memory.usedJSHeapSize/1048576)+' MB (limite '+Math.round(performance.memory.jsHeapSizeLimit/1048576)+') · coletas de lixo vistas: '+gcCount);
  L.push('Tarefas longas (>50 ms): '+ltCount+' (máx '+Math.round(ltMax)+' ms)');
  if(window.ZOM){const z=ZOM.stats();L.push('Zumbis: ativos(A) '+z.A+' · lógica(B) '+z.B+' · corpos '+z.rigs+' · vivos '+ZOM.st.alive+' · total '+z.total)}
  const si=sceneInfo||analyzeScene();L.push('Cena: meshes '+si.meshes+' (visíveis '+si.vis+', instanciados '+si.inst+', esqueléticos '+si.skin+') · luzes '+si.lights.length+' (com sombra '+si.lights.filter(l=>l.castShadow).length+') · casters de sombra '+si.casters+' ('+Math.round(si.castTri/1000)+'k tri) · tri visíveis ~'+Math.round(si.tri/1000)+'k');
  L.push('Grupos pesados: '+si.groups.slice(0,10).map(g=>g.name+' '+Math.round(g.tri/1000)+'k').join(' · '));
  const T=Object.keys(S).map(k=>[k,S[k]]).sort((a,b)=>b[1].avg-a[1].avg).slice(0,14);L.push('Tempo por função (média/máx ms):');for(const[k,s]of T)L.push('  '+k.slice(0,60)+' = '+s.avg.toFixed(2)+' / '+s.max.toFixed(1));
  const mu=Object.entries(MUT).sort((a,b)=>b[1]-a[1]).slice(0,8);if(mu.length){L.push('DOM mutações/s:');for(const[k,v]of mu)L.push('  '+k+' = '+v)}
  const cc=Object.entries(C2).sort((a,b)=>b[1]-a[1]).slice(0,8);if(cc.length){L.push('Canvas 2D chamadas/s:');for(const[k,v]of cc)L.push('  '+k+' = '+v)}
  if(cssInfo){L.push('DOM: '+cssInfo.n+' nós · animações CSS '+cssInfo.anims);for(const x of cssInfo.list.slice(0,15))L.push('  '+x)}
  if(spikes.length){L.push('Picos (quadro >45 ms):');for(const s of spikes.slice(-15))L.push('  t='+s.t+'s dt='+s.dt+'ms cpu='+s.cpu+' cena='+s.scene+' pós='+s.post+' | '+s.top+' | shaders+'+s.prog+' geom+'+s.geo+' tex+'+s.tex+' zumbis '+s.z+' heap '+s.heap+'MB')}
  if(ltLog.length)L.push('Tarefas longas: '+ltLog.map(x=>x.t+'s/'+x.ms+'ms').join(', '));
  if(testRes&&testRes.length){const b=testRes[0];L.push('TESTES A/B (ganho vs base: intervalo ms / CPU ms / GPU ms):');for(const r of testRes)L.push('  '+r.name+': '+r.fps.toFixed(0)+' FPS · int '+r.dt.toFixed(1)+' (p95 '+r.p95.toFixed(1)+') · cpu '+r.cpu.toFixed(1)+' · gpu '+r.gpu.toFixed(1)+(r===b?'':'  Δ '+(b.dt-r.dt).toFixed(1)+' / '+(b.cpu-r.cpu).toFixed(1)+' / '+(b.gpu-r.gpu).toFixed(1)))}
  return L.join('\n')}
// ---------- interface ----------
const col=ms=>ms>33?'#f55':ms>20?'#fa4':'#6f6';
function graph(){if(!gfx)return;const c=gfx,x=c.getContext('2d'),w=c.width,h=c.height;x.clearRect(0,0,w,h);x.fillStyle='#0a1a0e';x.fillRect(0,0,w,h);
  const mx=60,n=H.length,bw=w/HN;for(let i=0;i<n;i++){const r=H[i],v=Math.min(r.dt,mx);x.fillStyle=col(r.dt);x.fillRect(i*bw,h-v/mx*h,Math.max(1,bw-.2),v/mx*h);
    if(r.ex&&r.cpu>0){x.fillStyle='#6cf';const cv=Math.min(r.cpu,mx);x.fillRect(i*bw,h-cv/mx*h,Math.max(1,bw-.2),1.5)}}
  x.strokeStyle='#ffffff40';x.setLineDash([2,3]);for(const ms of[16.7,33.3]){const y=h-ms/mx*h;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}x.setLineDash([])}
function table(rows,head){return'<table style="width:100%;border-collapse:collapse;font-size:10px">'+(head?'<tr>'+head.map(h=>'<th style="text-align:left;color:#8cf;padding:1px 3px">'+h+'</th>').join('')+'</tr>':'')+rows.map(r=>'<tr>'+r.map(c=>'<td style="padding:1px 3px;border-top:1px solid #ffffff14;vertical-align:top">'+c+'</td>').join('')+'</tr>').join('')+'</table>'}
const bar=(v,m,c)=>'<span style="display:inline-block;height:6px;width:'+Math.min(60,Math.max(1,v/m*60))+'px;background:'+(c||'#6f6')+'"></span>';
function render(){
  if(!panel)return;const info=renderer.info,pt=ge('perfTimes')||{};let h='';
  {const rs0=H.slice(-60).filter(r=>r.ex),c0=rs0.reduce((x,y)=>x+y.cpu,0)/(rs0.length||1);panel.querySelector('#dbg-st').textContent=(testState?testLog.replace(/^Fique parado[^.]*\.\s*/,'')+' · ':'')+fpsShown+' FPS · CPU '+c0.toFixed(1)+' ms'}
  if(mode==='n')return;
  if(tab==='res'){
    const dts=H.slice(-120).map(r=>r.dt).sort((a,b)=>a-b),mean=dts.reduce((x,y)=>x+y,0)/(dts.length||1),rs=H.slice(-120).filter(r=>r.ex),cpu=rs.reduce((x,y)=>x+y.cpu,0)/(rs.length||1);
    const verdict=[];const gms=gpuOK?gpuEma:null;
    if(gms!==null&&gms>cpu*1.2&&mean>18)verdict.push('<b style="color:#fa4">Parece limitado pela GPU</b> (GPU '+gms.toFixed(1)+' ms > CPU '+cpu.toFixed(1)+' ms): veja sombras, pós, resolução, triângulos.');
    else if(cpu>13&&mean>18)verdict.push('<b style="color:#fa4">Parece limitado pela CPU</b> (CPU '+cpu.toFixed(1)+' ms/quadro): veja a aba Funções.');
    else if(mean>18&&cpu<8)verdict.push('<b style="color:#fa4">CPU folgada mas quadro lento</b>: provável GPU/compositor/DOM (teste "HUD" e "Pós" na aba Testes).');
    else if(mean<=18)verdict.push('<b style="color:#6f6">Quadro estável perto do limite de 60 FPS.</b>');
    h+='<div style="font-size:13px"><b style="color:'+col(mean)+'">'+fpsShown+' FPS</b> · intervalo '+mean.toFixed(1)+' ms (p95 '+(dts[Math.floor(dts.length*.95)]||0).toFixed(0)+', máx '+(dts[dts.length-1]||0).toFixed(0)+')</div>';
    h+='<canvas id="dbg-g" width="420" height="70" style="width:100%;height:70px;margin:3px 0"></canvas><div style="color:#9ab">barras = intervalo entre quadros · linha azul = CPU do quadro · tracejado 16,7/33 ms</div>';
    h+='<div>CPU/quadro <b>'+cpu.toFixed(1)+' ms</b> · GPU <b>'+(gpuOK?gpuEma.toFixed(1)+' ms':'indisp.')+'</b></div>'+verdict.map(v=>'<div style="margin:3px 0">'+v+'</div>').join('');
    h+='<div style="margin-top:4px">'+[['lógica',pt.logic],['rede',pt.network],['efeitos+tarefas',pt.effects],['iluminação',pt.lighting],['cena (envio CPU)',pt.scene],['pós (envio CPU)',pt.post]].map(([n,v])=>n+' '+bar(v||0,16)+' '+(v||0).toFixed(1)).join('<br>')+'</div>';
    h+='<div style="margin-top:4px">chamadas <b>'+SC.calls+'</b> · triângulos <b>'+Math.round(SC.tri/1000)+'k</b> · geom '+info.memory.geometries+' · tex '+info.memory.textures+' · shaders '+(info.programs||[]).length+'</div>';
    if(performance.memory)h+='<div>heap '+Math.round(performance.memory.usedJSHeapSize/1048576)+' MB · coletas de lixo '+gcCount+' · tarefas longas '+ltCount+' (máx '+Math.round(ltMax)+' ms)</div>';
    if(window.ZOM){const z=ZOM.stats();h+='<div>zumbis A '+z.A+' · B '+z.B+' · corpos '+z.rigs+' · pendentes '+ZOM.pending+'</div>'}
    h+='<div style="color:#9ab;margin-top:4px">canvas '+renderer.domElement.width+'×'+renderer.domElement.height+' · DPR '+devicePixelRatio+' · GPU timer '+(gpuOK?'sim':'não')+'</div>';
  }else if(tab==='fn'){
    const T=Object.keys(S).map(k=>[k,S[k]]).sort((a,b)=>b[1].avg-a[1].avg).slice(0,28);const mx=T.length?T[0][1].avg||1:1;
    h+='<div style="color:#9ab">média móvel / pico recente (ms). Funções do loop e ganchos por quadro. Somam CPU, não GPU.</div>'+table(T.map(([k,s])=>[esc(k.slice(0,64)),bar(s.avg,mx)+' '+s.avg.toFixed(2),s.max.toFixed(1)]),['função','média','pico']);
  }else if(tab==='sc'){
    if(!sceneInfo||now()-sceneT>2500){sceneInfo=analyzeScene();sceneT=now()}const si=sceneInfo;
    h+='<div>meshes '+si.meshes+' (visíveis '+si.vis+', instanciados '+si.inst+', esqueléticos '+si.skin+') · pontos/linhas '+si.pts+'<br>triângulos visíveis ~'+Math.round(si.tri/1000)+'k · <b>casters de sombra '+si.casters+' ('+Math.round(si.castTri/1000)+'k tri, desenhados de novo no mapa de sombra)</b></div>';
    h+='<div>luzes '+si.lights.length+': '+si.lights.map(l=>l.type.replace('Light','')+(l.castShadow?'*':'')+(l.visible?'':'(off)')).join(' ')+'<br><span style="color:#9ab">* projeta sombra · mapa '+(si.lights.find(l=>l.castShadow)&&si.lights.find(l=>l.castShadow).shadow?si.lights.find(l=>l.castShadow).shadow.mapSize.x+'px':'-')+'</span></div>';
    h+='<div style="margin-top:4px;color:#8cf">Grupos do mundo (toque para ocultar e ver o ganho):</div>'+table(si.groups.slice(0,16).map((g,i)=>['<a href="#" data-act="grp" data-i="'+i+'" style="color:'+(g.obj.visible?'#9f9':'#f88')+'">'+(g.obj.visible?'● ':'○ ')+esc(g.name)+'</a>',Math.round(g.tri/1000)+'k tri',g.m+' mesh'+(g.inst?' ('+g.inst+' inst)':'')]));
  }else if(tab==='hud'){
    if(!cssInfo)cssInfo=analyzeCSS();
    const mu=Object.entries(MUT).sort((a,b)=>b[1]-a[1]).slice(0,10),cc=Object.entries(C2).sort((a,b)=>b[1]-a[1]).slice(0,10);
    h+='<div><button data-act="css" style="'+bs+'">Reanalisar CSS</button> <button data-act="hudtoggle" style="'+bs+'">'+(off.hud?'Mostrar HUD':'Esconder HUD')+'</button></div>';
    h+='<div>nós DOM <b>'+cssInfo.n+'</b> · animações CSS <b>'+cssInfo.anims+'</b></div>';
    h+='<div style="color:#8cf;margin-top:4px">Elementos que mais mudam por segundo (mutações no DOM)</div>'+(mu.length?table(mu.map(([k,v])=>[esc(k),'<b>'+v+'</b>/s'])):'<div style="color:#9ab">nada mudando — bom</div>');
    h+='<div style="color:#8cf;margin-top:4px">Canvas 2D (chamadas por segundo)</div>'+(cc.length?table(cc.map(([k,v])=>[esc(k),'<b>'+v+'</b>/s'])):'<div style="color:#9ab">nenhuma</div>');
    h+='<div style="color:#8cf;margin-top:4px">CSS/elementos caros</div>'+(cssInfo.list.length?table(cssInfo.list.map(x=>[esc(x)])):'<div style="color:#9ab">nenhum encontrado</div>');
    h+='<div style="color:#9ab;margin-top:4px">Dica: no teste A/B "HUD" o jogo roda sem nenhum elemento por cima do canvas; se o FPS sobe, o peso está aqui.</div>';
  }else if(tab==='pk'){
    h+=spikes.length?table(spikes.slice().reverse().map(s=>['t='+s.t+'s','<b style="color:'+col(s.dt)+'">'+s.dt+' ms</b>','cpu '+s.cpu+' cena '+s.scene+' pós '+s.post,esc(s.top)+(s.prog?' <b style="color:#fa4">+'+s.prog+' shader</b>':'')+(s.geo>0?' +'+s.geo+' geom':'')+(s.tex>0?' +'+s.tex+' tex':'')+(s.z?' zumbis '+s.z:'')]),['quando','quadro','CPU','culpado provável']):'<div style="color:#9ab">Nenhum pico (&gt;45 ms) ainda. Jogue normalmente: spawn de zumbis, mira da sniper, tiro em árvore.</div>';
    if(ltLog.length)h+='<div style="margin-top:4px">tarefas longas: '+ltLog.map(x=>x.t+'s/'+x.ms+'ms').join(' · ')+'</div>';
    if(gcLog.length)h+='<div>coletas de lixo: '+gcLog.map(x=>x.t+'s/-'+x.mb+'MB').join(' · ')+'</div>';
    h+='<div style="margin-top:4px"><button data-act="clr" style="'+bs+'">Limpar picos</button></div>';
  }else if(tab==='ab'){
    h+='<div style="color:#9ab">Liga/desliga um item e olhe o FPS. Ou rode o auto-diagnóstico (≈'+Math.ceil((TESTS.length+9)*3.5)+' s): fique parado olhando para a cena que dá queda.</div>';
    h+='<div style="color:#9ab">▶ Simular (no topo) roda o auto-diagnóstico: o painel encolhe para você ver o jogo.</div>';
    if(testLog)h+='<div style="margin:3px 0;color:#fd6">'+esc(testLog)+'</div>';
    if(testRes&&testRes.length){const b=testRes[0];const rows=testRes.slice(1).map(r=>({r,g:b.dt-r.dt})).sort((a,c)=>c.g-a.g);
      h+=table([['<b>'+esc(b.name)+'</b>','<b>'+b.fps.toFixed(0)+'</b>',b.dt.toFixed(1),b.cpu.toFixed(1),b.gpu.toFixed(1),'']].concat(rows.map(({r,g})=>[esc(r.name),r.fps.toFixed(0),r.dt.toFixed(1),r.cpu.toFixed(1),r.gpu.toFixed(1),'<b style="color:'+(g>1.5?'#6f6':g>.5?'#fd6':'#9ab')+'">'+(g>=0?'−':'+')+Math.abs(g).toFixed(1)+' ms</b>'])),['teste','FPS','int ms','CPU','GPU','ganho']);
      h+='<div style="color:#9ab;margin-top:3px">ganho = quanto o intervalo de quadro cai ao desligar o item. Com o limite de 60 FPS, itens abaixo de 16,7 ms mostram pouco: compare CPU/GPU.</div>'}
    h+='<div style="margin-top:6px;color:#8cf">Manual:</div>';
    const all=[...TESTS.filter(t=>!t.ok||t.ok()),...groupTests()];D._all=all;
    h+=all.map((t,i)=>'<button data-act="tg" data-i="'+i+'" style="'+bs+';'+(off[t.id]?'background:#722;color:#fff':'')+'">'+(off[t.id]?'OFF ':'ON ')+esc(t.name.slice(0,26))+'</button>').join(' ');
  }else if(tab==='rp'){
    h+='<div><button data-act="dl" style="'+bs+'">Baixar .txt</button> <span style="color:#9ab">ou use 📋 Copiar no topo</span></div>';
    h+='<textarea id="dbg-ta" readonly style="width:100%;height:60%;min-height:140px;background:#050f08;color:#9fffb0;border:1px solid #284;font:9px monospace">'+esc(snapshot())+'</textarea>'}
  panel.querySelector('#dbg-body').innerHTML=h;gfx=panel.querySelector('#dbg-g');if(gfx)graph();
  for(const b of panel.querySelectorAll('[data-tab]'))b.style.background=b.dataset.tab===tab?'#264':'#123'}
const bs='background:#123;color:#cfe;border:1px solid #4a8;border-radius:5px;padding:6px 9px;margin:2px;font:11px monospace;min-height:30px';
function layout(){
  if(!panel)return;const land=innerWidth>innerHeight,st=panel.style;
  st.top=st.left=st.right=st.bottom=st.width=st.height='auto';
  if(mode==='l'){st.top=st.left='0';st.width='100vw';st.height='100dvh'}
  else if(mode==='n'){st.top='0';st.right='0';st.width=land?'min(62vw,520px)':'100vw'}
  else if(land){st.top=st.bottom='0';st.right='0';st.width='min(44vw,390px)'}
  else{st.left=st.right=st.bottom='0';st.height='50dvh'}
  panel.querySelector('#dbg-body').style.display=mode==='n'?'none':'block';
  const b=panel.querySelector('[data-act=size]');if(b)b.textContent=mode==='m'?'⤢':mode==='l'?'▾':'▴';
  panel.querySelector('#dbg-tabs').style.display=mode==='n'?'none':'flex'}
function toast(t){const m=panel&&panel.querySelector('#dbg-msg');if(m){m.textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>{m.textContent=''},6000)}}
function copyText(tx){
  const done=()=>toast('Relatório copiado! Cole no chat.');
  const fb=()=>{try{const ta=document.createElement('textarea');ta.value=tx;ta.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(ta);ta.focus();ta.select();const ok=document.execCommand('copy');ta.remove();if(ok){done();return}}catch(e){}
    tab='rp';mode='m';layout();render();const ta=panel.querySelector('#dbg-ta');if(ta){ta.removeAttribute('readonly');ta.focus();ta.select()}toast('Toque e segure no texto → Copiar.')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tx).then(done).catch(fb);else fb()}
function build(){
  if(panel)return;panel=document.createElement('div');panel.id='horncam-dbg';
  panel.style.cssText='position:fixed;z-index:2147483000;display:none;flex-direction:column;background:rgba(4,14,8,.94);color:#cfe;font:11px/1.45 monospace;box-sizing:border-box;border:1px solid #4a8;touch-action:pan-y;overscroll-behavior:contain';
  const B='background:#123;color:#cfe;border:1px solid #4a8;border-radius:5px;padding:7px 10px;margin:1px;font:700 12px monospace;min-height:34px';
  panel.innerHTML='<div style="flex:none;padding:3px;border-bottom:1px solid #4a8;background:#04100a">'+
    '<div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap"><button data-act="copy" style="'+B+';background:#264;color:#fff">📋 Copiar</button><button data-act="auto" style="'+B+';background:#235;color:#fff">▶ Simular</button><button data-act="size" style="'+B+'">⤢</button><button data-act="close" style="'+B+'">✕</button><span id="dbg-st" style="color:#6f6;font-weight:700;flex:1;min-width:90px"></span></div>'+
    '<div id="dbg-msg" style="color:#fd6;min-height:14px"></div>'+
    '<div id="dbg-tabs" style="display:flex;gap:2px;overflow-x:auto;white-space:nowrap">'+[['res','Resumo'],['fn','Funções'],['sc','Cena'],['hud','HUD'],['pk','Picos'],['ab','Testes'],['rp','Relatório']].map(([k,n])=>'<button data-tab="'+k+'" style="'+B+';padding:5px 8px;min-height:28px;font-size:11px">'+n+'</button>').join('')+'</div></div>'+
    '<div id="dbg-body" style="flex:1;overflow:auto;padding:5px;-webkit-overflow-scrolling:touch;min-height:0"></div>';
  document.body.appendChild(panel);layout();addEventListener('resize',layout);
  panel.addEventListener('click',e=>{const a=e.target.closest('[data-act],[data-tab]');if(!a)return;e.preventDefault();
    if(a.dataset.tab){tab=a.dataset.tab;if(tab==='hud'||tab==='rp')cssInfo=cssInfo||analyzeCSS();if(tab==='rp')sceneInfo=analyzeScene();render();panel.querySelector('#dbg-body').scrollTop=0;return}
    const act=a.dataset.act;
    if(act==='close')show(false);
    else if(act==='size'){mode=mode==='m'?'l':mode==='l'?'n':'m';layout();render()}
    else if(act==='copy'){if(!sceneInfo)sceneInfo=analyzeScene();if(!cssInfo)cssInfo=analyzeCSS();copyText(snapshot())}
    else if(act==='auto'){if(testState){toast('Já está rodando…');return}runAuto();mode='n';layout();render()}
    else if(act==='css'){cssInfo=analyzeCSS();render()}
    else if(act==='hudtoggle'){toggle(TESTS.find(t=>t.id==='hud'));render()}
    else if(act==='clr'){spikes.length=0;ltLog.length=0;gcLog.length=0;render()}
    else if(act==='grp'){const g=sceneInfo.groups[+a.dataset.i];g.obj.visible=!g.obj.visible;sceneInfo=analyzeScene();render()}
    else if(act==='tg'){toggle(D._all[+a.dataset.i]);render()}
    else if(act==='dl'){const b=new Blob([snapshot()],{type:'text/plain'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download='horncam-desempenho.txt';l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}});
  panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});panel.addEventListener('keydown',e=>e.stopPropagation())}
function show(v){start();build();D.on=v;panel.style.display=v?'flex':'none';layout();if(v){sceneInfo=null;cssInfo=null;render()}try{localStorage.setItem('horncam_dbg','1')}catch(e){}mkBtn()}
function mkBtn(){if(btn)return;btn=document.createElement('button');btn.id='horncam-dbgbtn';btn.textContent='DBG';
  btn.style.cssText='position:fixed;z-index:2147482999;top:4px;right:4px;font:700 10px monospace;padding:3px 6px;background:rgba(0,40,20,.7);color:#6f6;border:1px solid #4a8;border-radius:4px;opacity:.75';
  btn.addEventListener('click',e=>{e.stopPropagation();show(!D.on)});btn.addEventListener('pointerdown',e=>e.stopPropagation());document.body.appendChild(btn)}
D.open=()=>show(true);D.report=snapshot;D.auto=()=>{start();runAuto()};D.spikes=spikes;D.stats=S;
addEventListener('keydown',e=>{if(e.code==='F2'&&TEST.on){e.preventDefault();show(!D.on)}});
// 5 toques rápidos no canto superior direito
{let taps=[];addEventListener('pointerdown',e=>{if(TEST.on&&e.clientX>innerWidth-70&&e.clientY<70){const t=now();taps=taps.filter(x=>t-x<2000);taps.push(t);if(taps.length>=5){taps=[];show(!D.on)}}},true)}
let saved=false;try{saved=localStorage.getItem('horncam_dbg')==='1'}catch(e){}
if(/[?&]dbg=1/.test(location.search)||(saved&&TEST.on)){start();mkBtn();if(/[?&]dbg=1/.test(location.search))show(true)}
})();
