// [HORNCAM] js/ui/pose-editor.js — editor de pose (pose.html): personagem + arma, ajusta posição da arma, mãos e cotovelos como os outros jogadores veem
const ED={char:CHARS[0].f,key:'AK47',pose:null,g:null,ar:null,rg:null,skin:null,mx:null,I:null,T:'rifle',bn:null,kick:0,rlp:0,rl:false,anim:false,sk:false,hm:false,skh:null,skO:null,tok:0,cache:{},edits:{},cam:{az:Math.PI/2,el:.12,r:2.4,t:new THREE.Vector3(0,1.2,-.25)},drag:null,mk:null};
ED.edits=pkEdits();ED.pip=true;ED.wt=false;ED.wm='pc';
const $=id=>document.getElementById(id);
const rd=new THREE.WebGLRenderer({canvas:$('cv'),antialias:true});rd.setPixelRatio(Math.min(2,devicePixelRatio||1));
const sc=new THREE.Scene();sc.background=new THREE.Color(0x182224);
sc.add(new THREE.HemisphereLight(0xdfe8ff,0x303a38,1.0));const dl=new THREE.DirectionalLight(0xffffff,1.1);dl.position.set(2,4,3);sc.add(dl);
const gr=new THREE.GridHelper(6,12,0x3a4d4f,0x26343a);sc.add(gr);
const cam=new THREE.PerspectiveCamera(40,1,.05,50);
function size(){const c=$('cv'),w=c.clientWidth,h=c.clientHeight;rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size);
function placeCam(){const c=ED.cam;cam.position.set(c.t.x+Math.sin(c.az)*Math.cos(c.el)*c.r,c.t.y+Math.sin(c.el)*c.r,c.t.z+Math.cos(c.az)*Math.cos(c.el)*c.r);cam.lookAt(c.t)}
const cv=$('cv');
let HD=null;
// marcadores: 0 punho D · 1 punho E · 2 cotovelo D · 3 cotovelo E · 4 ombro D · 5 ombro E (clique seleciona; setas X/Y/Z movem)
function hdPick(e){if(!ED.mk||!ED.mk.visible)return -1;const r=cv.getBoundingClientRect();let best=-1,bd=18;
  ED.mk.children.forEach((m,i)=>{const p=m.position.clone().project(cam),x=(p.x+1)/2*r.width+r.left,y=(1-p.y)/2*r.height+r.top,d=Math.hypot(x-e.clientX,y-e.clientY);if(d<bd){bd=d;best=i}});return best}
function hdRay(e){const r=cv.getBoundingClientRect(),rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);return rc.ray}
// setas de orientação (gizmo) no marcador selecionado: vermelho X · verde Y · azul Z
const GZ=new THREE.Group(),GH=[];GZ.visible=false;sc.add(GZ);
[[0xff4040,0],[0x40ff60,1],[0x4080ff,2]].forEach(([c,i])=>{const m=new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true});
  const a=new THREE.Group(),sh=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.13,8),m),cn=new THREE.Mesh(new THREE.ConeGeometry(.02,.055,12),m),ht=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.24,8),new THREE.MeshBasicMaterial({visible:false}));
  sh.position.y=.08;cn.position.y=.175;ht.position.y=.12;sh.renderOrder=cn.renderOrder=20;a.add(sh,cn,ht);ht.userData.ax=i;GH.push(ht);
  if(i===0)a.rotation.z=-Math.PI/2;if(i===2)a.rotation.x=Math.PI/2;GZ.add(a)});
ED.sel=-1;
function gzAxis(i){const q=GZ.quaternion,v=new THREE.Vector3(i===0?1:0,i===1?1:0,i===2?1:0);return v.applyQuaternion(q)}
function gzPlace(){const i=ED.sel;GZ.visible=i>=0&&ED.mk&&ED.mk.visible&&!!ED.g;if(!GZ.visible)return;
  const m=ED.mk.children[i];GZ.position.copy(m.position);GZ.scale.setScalar(cam.position.distanceTo(m.position)*.5);
  (i===6?ED.helm:i<2?ED.rg:ED.g).getWorldQuaternion(GZ.quaternion);GZ.updateMatrixWorld(true);
  ED.mk.children.forEach((c,k)=>c.material.color.setHex(k===i?0xffffff:MK_COL[k]))}
const MK_COL=[0xff4040,0x40ff60,0xffa030,0xffd060,0x40c0ff,0x80e0ff,0xff40ff];
function axT(e,P0,A){const r=hdRay(e),w=P0.clone().sub(r.origin),b=A.dot(r.direction),d=A.dot(w),ee=r.direction.dot(w),den=1-b*b;return Math.abs(den)<1e-4?null:(b*ee-d)/den}
function applyMove(i,dv){const P=ED.pose,base=ED.mk.children[i].position;
  if(ED.wt&&i===1&&ED.helm){const q=new THREE.Quaternion();ED.helm.userData.cam.getWorldQuaternion(q);q.invert();const d=dv.clone().applyQuaternion(q),a=PK_WATCH[ED.wm];a[0]=Math.max(.05,Math.min(1,a[0]-d.z));a[1]=Math.max(-.8,Math.min(.8,a[1]+d.x));a[2]=Math.max(-.8,Math.min(.8,a[2]+d.y));return}
  if(ED.wt&&(i===5||i===3)&&ED.helm){const q=new THREE.Quaternion();ED.helm.userData.cam.getWorldQuaternion(q);q.invert();const d=dv.clone().applyQuaternion(q),t=i===5?PK_WATCH.ar.sc:PK_WATCH.ar.ep;t[0]+=d.x;t[1]+=d.y;t[2]+=d.z;return}
  if(i===6){if(!ED.helm)return;const h=ED.helm,a=h.worldToLocal(base.clone()),b=h.worldToLocal(base.clone().add(dv)),d=b.sub(a),L=[.5,.2,.3];for(let k=0;k<3;k++)PK_HELM[k]=Math.max(k===1?-.2:-.5,Math.min(k===1?.2:.5,PK_HELM[k]+d.getComponent(k)));helmUpdate(h);saveHelm();return}
  if(i<2){const rg=ED.rg,a=rg.worldToLocal(base.clone()),b=rg.worldToLocal(base.clone().add(dv)),h=i?P.lh:P.rh;for(let k=0;k<3;k++)h[k]=Math.max(-1.2,Math.min(1.2,h[k]+b.getComponent(k)-a.getComponent(k)))}
  else{const g=ED.g,a=g.worldToLocal(base.clone()),b=g.worldToLocal(base.clone().add(dv)),d=b.sub(a);
    if(i<4){const t=i===2?P.el:P.ell,sx=i===2?1:-1;t[0]+=sx*d.x;t[1]+=d.y;t[2]+=d.z}
    else{const o=(i-4)*3;P.sh[o]=Math.max(-.2,Math.min(.2,P.sh[o]+d.x));P.sh[o+1]=Math.max(-.2,Math.min(.2,P.sh[o+1]+d.y));P.sh[o+2]=Math.max(-.2,Math.min(.2,P.sh[o+2]+d.z))}}}
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);
  if(ED.sel>=0&&GZ.visible){const r=hdRay(e),rc=new THREE.Raycaster(r.origin,r.direction),h=rc.intersectObjects(GH,false)[0];
    if(h){const A=gzAxis(h.object.userData.ax),P0=GZ.position.clone(),s0=axT(e,P0,A);if(s0!==null){HD={A,P0,last:s0};return}}}
  const i=hdPick(e);
  if(i>=0){ED.sel=i;return}
  ED.drag=[e.clientX,e.clientY];ED.moved=0});
cv.addEventListener('pointermove',e=>{
  if(HD){const s=axT(e,HD.P0,HD.A);if(s===null)return;const ds=s-HD.last;HD.last=s;applyMove(ED.sel,HD.A.clone().multiplyScalar(ds));return}
  if(!ED.drag){cv.style.cursor=hdPick(e)>=0?'pointer':'';return}
  ED.moved+=Math.abs(e.clientX-ED.drag[0])+Math.abs(e.clientY-ED.drag[1]);
  ED.cam.az-=(e.clientX-ED.drag[0])*.01;ED.cam.el=Math.max(-1.2,Math.min(1.4,ED.cam.el+(e.clientY-ED.drag[1])*.008));ED.drag=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',()=>{if(HD){HD=null;if(ED.wt){saveWatch();if(ED.wsl)ED.wsl()}else save();buildSliders()}else if(ED.drag&&ED.moved<4)ED.sel=-1;ED.drag=null});
cv.addEventListener('wheel',e=>{e.preventDefault();ED.cam.r=Math.max(.5,Math.min(8,ED.cam.r*(1+Math.sign(e.deltaY)*.1)))},{passive:false});
// ---- relógio no pulso esquerdo (mesmo modelo do jogo: js/player/watch-model.js) ----
function edWatch(){ED.wg=null;const fa=ED.bn&&ED.bn.forearmL,hd=ED.bn&&ED.bn.handL;if(!fa||!hd||typeof watchModelBuild!=='function')return;
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#04080a';x.fillRect(0,0,128,128);x.strokeStyle='#3cdc78';x.lineWidth=7;x.beginPath();x.arc(64,64,58,0,Math.PI*2);x.stroke();x.fillStyle='#f2f6f4';x.font='bold 34px monospace';x.textAlign='center';x.textBaseline='middle';x.fillText('16:42',64,60);x.font='bold 11px monospace';x.fillStyle='#8fa59a';x.fillText('VIDA 100',64,88);
  const tex=new THREE.CanvasTexture(c),M=watchModelBuild(fa,hd,tex);fa.add(M.g);M.g.quaternion.copy(M.g.userData.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI));ED.wg=M}
// com o relógio levantado, gira o antebraço em torno do próprio eixo até o visor olhar para a câmera (igual ao jogo)
function edWatchRoll(){const M=ED.wg;if(!M||!ED.helm)return;watchTilt(M,ED.helm.userData.cam.position,0);const fa=ED.bn.forearmL,hd=ED.bn.handL,A0=fa.getWorldPosition(new THREE.Vector3()),A1=hd.getWorldPosition(new THREE.Vector3()).sub(A0).normalize();
  M.face.updateWorldMatrix(true,false);const X=M.face.getWorldPosition(new THREE.Vector3()),N=new THREE.Vector3(0,0,1).transformDirection(M.face.matrixWorld),T=ED.helm.userData.cam.getWorldPosition(new THREE.Vector3()).sub(X);
  N.addScaledVector(A1,-N.dot(A1));T.addScaledVector(A1,-T.dot(A1));if(N.lengthSq()<1e-6||T.lengthSq()<1e-6)return;
  const ang=Math.atan2(A1.dot(N.clone().cross(T)),N.dot(T)),qw=new THREE.Quaternion().setFromAxisAngle(A1,ang),pq=new THREE.Quaternion();fa.parent.getWorldQuaternion(pq);
  fa.quaternion.premultiply(pq.clone().invert().multiply(qw).multiply(pq));fa.updateMatrixWorld(true);watchTilt(M,ED.helm.userData.cam.getWorldPosition(new THREE.Vector3()),1)}
// ---- personagem ----
function loadChar(f){
  ED.char=f;const tok=++ED.tok;$('ld').style.display='flex';
  const done=gl=>{if(tok!==ED.tok)return;
    if(ED.g)sc.remove(ED.g);
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);const b=csBox(o),h=(b.max.y-b.min.y)||1,s=(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/h;
    const g=new THREE.Group(),w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;w.rotation.y=Math.PI;g.add(w);
    const ar=new THREE.Group();ar.position.set(0,1.36,0);g.add(ar);sc.add(g);ED.g=g;ED.ar=ar;ED.skin=w;ED.rg=null;
    const clip=gl.animations.find(a=>/^idle_/.test(a.name))||gl.animations[0];ED.mx=clip?new THREE.AnimationMixer(o):null;if(clip){ED.mx.clipAction(clip).play();ED.mx.update(0)}
    ED.bn=rigBones(w);edWatch();ED.skO=o;{let hd=null;o.traverse(n=>{if(n.isBone&&/_Head$/.test(n.name))hd=n});if(hd){ED.helm=mkHelmet();helmAttach(ED.helm,hd,g,w.scale.x)}else ED.helm=null}mkSkel();$('ld').style.display='none';loadGun(ED.key)};
  if(ED.cache[f])return done(ED.cache[f]);
  csLoader().then(()=>csGLB(f)).then(gl=>{ED.cache[f]=null;done(gl)}).catch(e=>{$('ld').textContent='ERRO: '+e})}
// o gltf não pode ser reaproveitado (esqueleto único): recarrega ao trocar de personagem
function loadGun(key){
  ED.key=key;const tok=++ED.tok2||(ED.tok2=1);
  pkLoad().then(pk=>{if(tok!==ED.tok2||!ED.ar)return;const p=pk[key];if(!p)return;
    if(ED.rg)ED.ar.remove(ED.rg);
    const g=p.grp.clone();g.traverse(m=>{if(m.isMesh)m.frustumCulled=false});
    const rg=new THREE.Group();rg.add(g);ED.ar.add(rg);ED.rg=rg;ED.I=p.info;ED.T=(PK_BY[key]||{}).t||'rifle';
    {const fg=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.012,.014,.105,12),new THREE.MeshBasicMaterial({color:0xffd24a,depthTest:false,transparent:true,opacity:.9}));b.rotation.x=Math.PI/2;b.renderOrder=999;fg.add(b);rg.add(fg);ED.fl=fg}
    ED.pose=pkPoseFor(key,ED.T,ED.I);if(!ED.pose.sh)ED.pose.sh=[0,0,0,0,0,0];buildSliders();upExport()})}
// ---- interface ----
const SL=[['GRUPO','ARMA NO CORPO'],['pos X','p',0,-.5,.5],['pos Y','p',1,-.7,.3],['pos Z','p',2,-1,.4],['rot X','r',0,-1.6,1.6],['rot Y','r',1,-1.6,1.6],['rot Z','r',2,-1.6,1.6],
  ['GRUPO','OMBRO DIREITO (ou use as setas)'],['X','sh',0,-.2,.2],['Y','sh',1,-.2,.2],['Z','sh',2,-.2,.2],
  ['GRUPO','OMBRO ESQUERDO'],['X','sh',3,-.2,.2],['Y','sh',4,-.2,.2],['Z','sh',5,-.2,.2],
  ['GRUPO','MÃO DIREITA (gatilho/empunhadura)'],['desl X','rh',0,-1.2,1.2],['desl Y','rh',1,-1.2,1.2],['desl Z','rh',2,-1.2,1.2],['rot X (dedos)','rh',3,-3.1416,3.1416],['rot Y','rh',4,-3.1416,3.1416],['rot Z','rh',5,-3.1416,3.1416],['USAR rotação','rh',6],['dedo polegar','dr',0,-2,1],['outros dedos','dr',1,-2,1],
  ['GRUPO','MÃO ESQUERDA (apoio)'],['desl X','lh',0,-1.2,1.2],['desl Y','lh',1,-1.2,1.2],['desl Z','lh',2,-1.2,1.2],['rot X (dedos)','lh',3,-3.1416,3.1416],['rot Y','lh',4,-3.1416,3.1416],['rot Z','lh',5,-3.1416,3.1416],['USAR rotação','lh',6],['dedo polegar','dl',0,-2,1],['outros dedos','dl',1,-2,1],
  ['GRUPO','COTOVELO DIREITO'],['asa: levantar/afastar (+) · abaixar/aproximar (−)','sw',0,-2.2,2.2],['lado X','el',0,-.3,1.5],['altura Y','el',1,-1,1.5],['frente/trás Z','el',2,-1,1.5],['torção antebraço','tw',0,-1.6,1.6],
  ['GRUPO','COTOVELO ESQUERDO'],['asa: levantar/afastar (+) · abaixar/aproximar (−)','sw',1,-2.2,2.2],['lado X','ell',0,-.3,1.5],['altura Y','ell',1,-1,1.5],['frente/trás Z','ell',2,-1,1.5],['torção antebraço','tw',1,-1.6,1.6],
  ['GRUPO','CAPACETE / CÂMERA (bolinha magenta na cabeça, ou use os controles)'],['lado X (+ = direita do personagem)','helm',0,-.5,.5],['altura Y','helm',1,-.2,.2],['frente/trás Z (− = frente)','helm',2,-.5,.3],
  ['GRUPO','LANTERNA (cilindro amarelo na arma)'],['lado X','fl',0,-.4,.4],['altura Y','fl',1,-.4,.5],['frente/trás Z','fl',2,-1,.6],
  ['GRUPO','DOBRA DOS COTOVELOS'],['alcance do braço (menor = mais dobrado)','rc',0,.5,1]];
function save(){ED.edits[ED.key]={p:ED.pose.p,r:ED.pose.r,rh:ED.pose.rh,lh:ED.pose.lh,el:ED.pose.el,ell:ED.pose.ell,tw:ED.pose.tw,rc:ED.pose.rc,sw:ED.pose.sw,dr:ED.pose.dr,dl:ED.pose.dl,sh:ED.pose.sh,fl:ED.pose.fl};try{localStorage.setItem('iod_pose',JSON.stringify(ED.edits));localStorage.setItem('iod_pose_v',PK_POSE_V)}catch(e){}upExport()}
function saveHelm(){try{localStorage.setItem('iod_helm',JSON.stringify(PK_HELM))}catch(e){}upExport()}
function saveWatch(){try{localStorage.setItem('iod_watch',JSON.stringify(PK_WATCH))}catch(e){}upExport()}
function upExport(){const t=$('ex');if(t)t.value=JSON.stringify(Object.assign({},ED.edits,{_helm:PK_HELM,_watch:PK_WATCH}),null,0)}
function flUp(){if(ED.fl&&ED.pose&&ED.pose.fl)ED.fl.position.set(ED.pose.fl[0],ED.pose.fl[1],ED.pose.fl[2])}
// seções do painel que podem ser ocultadas (clique no título; o estado fica salvo no navegador)
const FOLD=(()=>{try{return JSON.parse(localStorage.getItem('iod_pose_fold')||'{}')}catch(e){return {}}})();
function foldKey(h){return h.dataset.fk||(h.dataset.fk=h.textContent.replace(/^[▾▸]\s*/,'').trim())}
function foldApply(root){root.querySelectorAll('h2').forEach(h=>{const k=foldKey(h),c=!!FOLD[k];h.textContent=(c?'▸ ':'▾ ')+k;h.classList.toggle('fold',c);
  for(let n=h.nextElementSibling;n&&n.tagName!=='H2';n=n.nextElementSibling)n.style.display=c?'none':''})}
function foldSet(c){document.querySelectorAll('#pn h2').forEach(h=>{FOLD[foldKey(h)]=c});try{localStorage.setItem('iod_pose_fold',JSON.stringify(FOLD))}catch(e){};foldApply($('pn'))}
function buildSliders(){flUp();
  const box=$('sl');box.textContent='';
  for(const s of SL){
    if(s[0]==='GRUPO'){const h=document.createElement('h2');h.textContent=s[1];box.appendChild(h);continue}
    const [lab,k,i,mn,mx]=s,row=document.createElement('div');row.className='row';const A_=k==='helm'?PK_HELM:ED.pose[k];
    const l=document.createElement('label');l.textContent=lab;row.appendChild(l);
    if(mn===undefined){const c=document.createElement('input');c.type='checkbox';c.dataset.f=k;c.checked=!!A_[i];c.onchange=()=>{A_[i]=c.checked?1:0;save()};row.appendChild(c)}
    else{const r=document.createElement('input');r.type='range';r.min=mn;r.max=mx;r.step=.005;r.value=A_[i];const o=document.createElement('output');o.textContent=(+r.value).toFixed(2);
      r.oninput=()=>{A_[i]=+r.value;o.textContent=(+r.value).toFixed(2);if(k==='helm'){if(ED.helm)helmUpdate(ED.helm);saveHelm();return}
        if((k==='rh'||k==='lh')&&i>=3&&i<=5&&!ED.pose[k][6]){ED.pose[k][6]=1;const cb=box.querySelector('input[data-f="'+k+'"]');if(cb)cb.checked=true}  // mexeu na rotação: liga sozinho
        if(k==='fl')flUp();save()};row.append(r,o)}
    box.appendChild(row)}foldApply(box)}
function panel(){
  const p=$('pn');
  p.innerHTML='<h1>EDITOR DE POSE</h1><div class="hint">Arraste para girar a câmera · roda = zoom · clique numa bolinha (punho, cotovelo, ombro) e arraste as setas X (vermelha) Y (verde) Z (azul). Os ajustes valem no jogo (neste navegador) e podem ser exportados abaixo.</div>'+
   '<h2>PERSONAGEM</h2><select id="sc"></select><h2>ARMA</h2><select id="sw"></select>'+
   '<h2>CÂMERA</h2><div><button data-c="r">LADO DIR.</button><button data-c="l">LADO ESQ.</button><button data-c="f">FRENTE</button><button data-c="t">CIMA</button><button data-c="h">MÃO DIR.</button><button data-c="k">MÃO ESQ.</button></div>'+
   '<h2>RELÓGIO (pulso esquerdo levantado)</h2><div><button id="bwt">RELÓGIO LEVANTADO</button><button id="bwm">AJUSTAR: PC</button></div><div id="wsl"></div><div class="hint">BRAÇO (vale para PC e celular, medido a partir da câmera, igual no jogo): arraste as bolinhas do cotovelo e do ombro esquerdos ou use os controles. A rotação da mão liga sozinha ao mexer.</div><div id="asl"></div><div class="hint">Com o relógio levantado, arraste a bolinha da mão esquerda (ou use os controles) e veja o resultado em "VISÃO DA CÂMERA". Posição = onde a mão fica em relação à câmera.</div>'+
   '<h2>TESTE</h2><div><button id="bk">TIRO</button><button id="brl">RECARGA</button><button id="bg">PONTOS/SETAS</button><button id="ban">ANIMAÇÃO</button><button id="bpip" class="on">VISÃO DA CÂMERA</button><button id="basp">TELA 16:9</button><button id="bsk">ESQUELETO</button><button id="bhm">OCULTAR MALHA</button></div><div id="sl"></div>'+
   '<h2>EXPORTAR</h2><div><button id="bcp">COPIAR</button><button id="brs">RESETAR ESTA ARMA</button><button id="bra">LIMPAR TUDO</button></div><textarea id="ex" readonly></textarea><div class="hint">Cole o texto copiado no chat para eu gravar como padrão do jogo.</div>';
  p.insertAdjacentHTML('afterbegin','<div class="hint" style="margin:0 0 6px"><button id="bfo">OCULTAR TODAS AS SEÇÕES</button><button id="bfs">MOSTRAR TODAS</button></div>');
  $('bfo').onclick=()=>foldSet(true);$('bfs').onclick=()=>foldSet(false);
  p.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('h2');if(!h)return;const k=foldKey(h);FOLD[k]=!FOLD[k];try{localStorage.setItem('iod_pose_fold',JSON.stringify(FOLD))}catch(x){};foldApply(h.parentElement.id==='sl'?$('sl'):p)});
  foldApply(p);
  const sc_=$('sc');CHARS.forEach(c=>{const o=document.createElement('option');o.value=c.f;o.textContent=c.n;sc_.appendChild(o)});sc_.onchange=()=>loadChar(sc_.value);
  const sw=$('sw');PK_DEFS.forEach(d=>{const o=document.createElement('option');o.value=d.k;o.textContent=d.n+' ('+d.t+')';if(d.k===ED.key)o.selected=true;sw.appendChild(o)});sw.onchange=()=>loadGun(sw.value);
  const wsl=()=>{const b=$('wsl');b.textContent='';[['frente (+ = longe)',0,.05,1],['lado (+ = direita)',1,-.8,.8],['altura (+ = acima)',2,-.8,.8]].forEach(([lab,i,mn,mx])=>{const row=document.createElement('div');row.className='row';const l=document.createElement('label');l.textContent=lab;const r=document.createElement('input');r.type='range';r.min=mn;r.max=mx;r.step=.005;r.value=PK_WATCH[ED.wm][i];const o=document.createElement('output');o.textContent=(+r.value).toFixed(3);r.oninput=()=>{PK_WATCH[ED.wm][i]=+r.value;o.textContent=(+r.value).toFixed(3);saveWatch()};row.append(l,r,o);b.appendChild(row)})};
  const asl=()=>{const b=$('asl');b.textContent='';const A=PK_WATCH.ar;
    [['cotovelo X (câmera)',()=>A.ep[0],v=>A.ep[0]=v,-2,2],['cotovelo Y',()=>A.ep[1],v=>A.ep[1]=v,-2.5,1],['cotovelo Z (− = frente)',()=>A.ep[2],v=>A.ep[2]=v,-2,2],['asa do cotovelo',()=>A.sw,v=>A.sw=v,-2.2,2.2],['torção antebraço',()=>A.tw,v=>A.tw=v,-1.6,1.6],
     ['ombro X (câmera)',()=>A.sc[0],v=>A.sc[0]=v,-1,.3],['ombro Y (sobe o braço)',()=>A.sc[1],v=>A.sc[1]=v,-.8,.2],['ombro Z (− = frente)',()=>A.sc[2],v=>A.sc[2]=v,-.6,.6],
     ['mão rot X',()=>A.hr[0],v=>{A.hr[0]=v;A.hr[3]=1},-3.1416,3.1416],['mão rot Y',()=>A.hr[1],v=>{A.hr[1]=v;A.hr[3]=1},-3.1416,3.1416],['mão rot Z',()=>A.hr[2],v=>{A.hr[2]=v;A.hr[3]=1},-3.1416,3.1416]].forEach(([lab,get,set,mn,mx])=>{
      const row=document.createElement('div');row.className='row';const l=document.createElement('label');l.textContent=lab;const r=document.createElement('input');r.type='range';r.min=mn;r.max=mx;r.step=.005;r.value=get();const o=document.createElement('output');o.textContent=(+r.value).toFixed(2);r.oninput=()=>{set(+r.value);o.textContent=(+r.value).toFixed(2);saveWatch()};row.append(l,r,o);b.appendChild(row)})};
  {const o=wsl;ED.wsl=()=>{o();asl()}}ED.wsl();
  $('bwt').onclick=e=>{ED.wt=!ED.wt;e.target.classList.toggle('on',ED.wt);if(ED.wt){ED.pip=true;$('bpip').classList.add('on')}};
  $('bwm').onclick=e=>{ED.wm=ED.wm==='pc'?'tc':'pc';e.target.textContent='AJUSTAR: '+(ED.wm==='pc'?'PC':'CELULAR');ED.wsl();saveWatch()};
  p.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>camPreset(b.dataset.c));
  $('bk').onclick=()=>ED.kick=1;$('brl').onclick=e=>{ED.rl=!ED.rl;e.target.classList.toggle('on',ED.rl)};
  {const AS=[['16:9',16/9],['4:3',4/3],['1:1',1],['3:4',3/4],['9:16',9/16]];ED.asi=0;window.ED_ASP=16/9;$('basp').onclick=e=>{ED.asi=(ED.asi+1)%AS.length;window.ED_ASP=AS[ED.asi][1];e.target.textContent='TELA '+AS[ED.asi][0];ED.pip=true;$('bpip').classList.add('on')}}
  $('bpip').onclick=e=>{ED.pip=!ED.pip;e.target.classList.toggle('on',ED.pip)};
  $('bsk').onclick=e=>{ED.sk=!ED.sk;e.target.classList.toggle('on',ED.sk);mkSkel()};
  $('bhm').onclick=e=>{ED.hm=!ED.hm;e.target.classList.toggle('on',ED.hm);mkSkel()};
  $('ban').onclick=e=>{ED.anim=!ED.anim;e.target.classList.toggle('on',ED.anim)};
  $('bg').classList.add('on');$('bg').onclick=e=>{ED.mk.visible=!ED.mk.visible;e.target.classList.toggle('on',ED.mk.visible)};
  $('bcp').onclick=()=>{const t=$('ex');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}};
  $('brs').onclick=()=>{delete ED.edits[ED.key];try{localStorage.setItem('iod_pose',JSON.stringify(ED.edits));localStorage.setItem('iod_pose_v',PK_POSE_V)}catch(e){}loadGun(ED.key)};
  $('bra').onclick=()=>{ED.edits={};try{localStorage.removeItem('iod_pose')}catch(e){}loadGun(ED.key)}}
function camPreset(k){const c=ED.cam,t=c.t;
  if(k==='r'){c.az=Math.PI/2;c.el=.12;c.r=2.4;t.set(0,1.2,-.25)}
  else if(k==='l'){c.az=-Math.PI/2;c.el=.12;c.r=2.4;t.set(0,1.2,-.25)}
  else if(k==='f'){c.az=Math.PI;c.el=.1;c.r=2.6;t.set(0,1.2,-.25)}
  else if(k==='t'){c.az=Math.PI/2;c.el=1.35;c.r=2.6;t.set(0,1.2,-.25)}
  else if(k==='h'||k==='k'){const w=ED.rg?ED.rg.localToWorld(new THREE.Vector3(0,.05,0)):new THREE.Vector3(0,1.1,-.5);t.copy(w);c.az=k==='h'?Math.PI/2:-Math.PI/2;c.el=.1;c.r=.8}}
// ---- esqueleto: linhas dos ossos por cima de tudo; pode ocultar a malha para ver só os ossos ----
function mkSkel(){
  if(ED.skh){sc.remove(ED.skh);ED.skh=null}
  if(!ED.skO)return;
  ED.skO.traverse(m=>{if(m.isSkinnedMesh)m.visible=!ED.hm});
  if(ED.sk){const bones=[];ED.skO.traverse(b=>{if(b.isBone)bones.push(b)});
    const pairs=bones.filter(b=>b.parent&&b.parent.isBone).map(b=>[b.parent,b]);
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pairs.length*6),3));
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(bones.length*3),3));
    const col=bones.map(b=>/Hand|Forearm|UpperArm|Finger/.test(b.name)?[1,.85,.2]:[.3,1,.55]);
    const cl=new Float32Array(bones.length*3);col.forEach((c,i)=>cl.set(c,i*3));pg.setAttribute('color',new THREE.BufferAttribute(cl,3));
    const lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x66ffaa,depthTest:false,transparent:true}));
    const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:9,sizeAttenuation:false,vertexColors:true,depthTest:false,transparent:true}));
    lines.renderOrder=10;pts.renderOrder=11;lines.frustumCulled=pts.frustumCulled=false;
    const h=new THREE.Group();h.add(lines,pts);h.userData={bones,pairs,lg,pg};sc.add(h);ED.skh=h}}
function skelUpdate(){const h=ED.skh;if(!h)return;const {bones,pairs,lg,pg}=h.userData,v=new THREE.Vector3(),la=lg.attributes.position,pa=pg.attributes.position;
  pairs.forEach(([a,b],i)=>{a.getWorldPosition(v);la.setXYZ(i*2,v.x,v.y,v.z);b.getWorldPosition(v);la.setXYZ(i*2+1,v.x,v.y,v.z)});
  bones.forEach((b,i)=>{b.getWorldPosition(v);pa.setXYZ(i,v.x,v.y,v.z)});la.needsUpdate=pa.needsUpdate=true}
// ---- visão da câmera do capacete (como o jogador vê em primeira pessoa, FOV 80), num quadro no canto da tela ----
const fpc=new THREE.PerspectiveCamera(80,16/9,.05,60),pipEl=document.createElement('div');
pipEl.style.cssText='position:fixed;pointer-events:none;border:2px solid #ff40ff;box-sizing:border-box;display:none;z-index:5;color:#ff40ff;font:10px monospace;letter-spacing:.1em';pipEl.textContent=' VISÃO DA CÂMERA';document.body.appendChild(pipEl);
function pipRender(){
  const on=ED.pip&&ED.helm;pipEl.style.display=on?'block':'none';if(!on)return;
  const r=cv.getBoundingClientRect(),w0=Math.round(r.width*.46),asp=window.ED_ASP||16/9,w=Math.round(Math.min(w0,r.height*.55*asp)),h=Math.round(w/asp),x=Math.round(r.right-w-10),yTop=Math.round(r.bottom-h-10);
  pipEl.style.left=x+'px';pipEl.style.top=yTop+'px';pipEl.style.width=w+'px';pipEl.style.height=h+'px';
  ED.helm.updateMatrixWorld(true);ED.helm.userData.cam.getWorldPosition(fpc.position);ED.helm.getWorldQuaternion(fpc.quaternion);fpc.aspect=w/h;fpc.updateProjectionMatrix();
  const hv=ED.helm.visible,mv=ED.mk.visible,gv=GZ.visible,sv=ED.skh?ED.skh.visible:false;
  ED.helm.visible=false;ED.mk.visible=false;GZ.visible=false;if(ED.skh)ED.skh.visible=false;
  const vx=x-r.left,vy=r.bottom-yTop-h;rd.clearDepth();rd.setScissorTest(true);rd.setViewport(vx,vy,w,h);rd.setScissor(vx,vy,w,h);rd.render(sc,fpc);
  rd.setScissorTest(false);rd.setViewport(0,0,r.width,r.height);
  ED.helm.visible=hv;ED.mk.visible=mv;GZ.visible=gv;if(ED.skh)ED.skh.visible=sv}
// ---- laço ----
const clk=new THREE.Clock();
function mkMarkers(){const g=new THREE.Group();for(let k=0;k<7;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(k<2?.02:.026,12,10),new THREE.MeshBasicMaterial({color:MK_COL[k],depthTest:false}));m.renderOrder=9;g.add(m)}g.visible=true;sc.add(g);ED.mk=g}
function loop(){requestAnimationFrame(loop);const dt=Math.min(.05,clk.getDelta());
  if(ED.mx&&ED.anim)ED.mx.update(dt);
  if(ED.rg&&ED.bn&&ED.pose){RS_VM.ax=vmAx(null);{let cx=0;if(ED.helm){ED.helm.updateMatrixWorld(true);ED.g.updateMatrixWorld(true);cx=ED.g.worldToLocal(ED.helm.userData.cam.getWorldPosition(new THREE.Vector3())).x}RS_VM.cx=cx}ED.kick=Math.max(0,ED.kick-dt*9);ED.rlp+=((ED.rl?1:0)-ED.rlp)*Math.min(1,dt*8);
    if(ED.wt&&ED.helm){const P=ED.pose,k=ED.kick,rl=ED.rlp,a=PK_WATCH[ED.wm],cq=new THREE.Quaternion(),cp=new THREE.Vector3();ED.helm.updateMatrixWorld(true);ED.helm.userData.cam.getWorldPosition(cp);ED.helm.userData.cam.getWorldQuaternion(cq);
      ED.rg.position.set(RS_VM.cx+(P.p[0]-RS_VM.cx)*RS_VM.ax,P.p[1],P.p[2]+.05*k);ED.rg.rotation.set(P.r[0]+.04*k-.1*rl,P.r[1],P.r[2]-.35*rl);
      const tl=cp.clone().add(new THREE.Vector3(a[1]*RS_VM.ax,a[2],-a[0]).applyQuaternion(cq));rigHold(ED.g,ED.rg,ED.bn,ED.pose,ED.I,ED.T,k,rl,{tl,w:1,fo:null,wo:pkWatchCam(ED.helm.userData.cam)});ED.wtl=tl;edWatchRoll()}
    else rigHold(ED.g,ED.rg,ED.bn,ED.pose,ED.I,ED.T,ED.kick,ED.rlp);
    {let e=document.getElementById('ms');if(!e){e=document.createElement('div');e.id='ms';e.style.cssText='position:fixed;left:10px;top:10px;padding:6px 9px;background:#111819e0;border:1px solid #38494b;letter-spacing:.1em;pointer-events:none';document.body.appendChild(e)}
      const c=v=>v>.02?'#ff6a5a':'#8fdc9f',f=v=>(v*100).toFixed(1)+' cm';e.innerHTML='ALCANCE DAS MÃOS (erro até o ponto da pose)<br>direita <b style="color:'+c(RS_MISS[0])+'">'+f(RS_MISS[0])+'</b> · esquerda <b style="color:'+c(RS_MISS[1])+'">'+f(RS_MISS[1])+'</b><br><span style="opacity:.6">acima de 2 cm o braço não alcança: a mão não prende na arma (aproxime a arma do corpo ou a mão)</span>'}
    if(ED.mk.visible){const P=ED.pose,w=ED.bn.handR.getWorldPosition(new THREE.Vector3()),l=ED.bn.handL.getWorldPosition(new THREE.Vector3());ED.mk.children[0].position.copy(w);ED.mk.children[1].position.copy(l);ED.mk.children[2].position.copy(ED.bn.forearmR.getWorldPosition(new THREE.Vector3()));ED.mk.children[3].position.copy(ED.bn.forearmL.getWorldPosition(new THREE.Vector3()));ED.mk.children[4].position.copy(ED.bn.upperarmR.getWorldPosition(new THREE.Vector3()));ED.mk.children[5].position.copy(ED.bn.upperarmL.getWorldPosition(new THREE.Vector3()))}}
  if(ED.mk){const m6=ED.mk.children[6];if(m6){if(ED.helm){ED.helm.updateMatrixWorld(true);m6.visible=true;m6.position.copy(ED.helm.userData.cam.getWorldPosition(new THREE.Vector3()))}else m6.visible=false}}
  skelUpdate();placeCam();gzPlace();rd.render(sc,cam);pipRender()}
panel();mkMarkers();size();loadChar(ED.char);loop();
