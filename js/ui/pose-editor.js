// [HORNCAM] js/ui/pose-editor.js — editor de pose (pose.html): personagem + arma, ajusta posição da arma, mãos e cotovelos como os outros jogadores veem
const ED={char:CHARS[0].f,key:'AK47',pose:null,g:null,ar:null,rg:null,skin:null,mx:null,I:null,T:'rifle',bn:null,kick:0,rlp:0,rl:false,anim:false,sk:false,hm:false,skh:null,skO:null,tok:0,cache:{},edits:{},cam:{az:Math.PI/2,el:.12,r:2.4,t:new THREE.Vector3(0,1.2,-.25)},drag:null,mk:null};
try{ED.edits=JSON.parse(localStorage.getItem('iod_pose')||'{}')}catch(e){}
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
function hdPick(e){if(!ED.mk||!(ED.mk.visible||ED.sk))return -1;const r=cv.getBoundingClientRect();let best=-1,bd=18;
  ED.mk.children.forEach((m,i)=>{const p=m.position.clone().project(cam),x=(p.x+1)/2*r.width+r.left,y=(1-p.y)/2*r.height+r.top,d=Math.hypot(x-e.clientX,y-e.clientY);if(d<bd){bd=d;best=i}});return best}
function hdRay(e){const r=cv.getBoundingClientRect(),rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);return rc.ray}
cv.addEventListener('pointerdown',e=>{const i=hdPick(e);cv.setPointerCapture(e.pointerId);
  if(i>=0){const m=ED.mk.children[i],n=new THREE.Vector3();cam.getWorldDirection(n);const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,m.position),hit=hdRay(e).intersectPlane(pl,new THREE.Vector3());HD={i,pl,off:hit?m.position.clone().sub(hit):new THREE.Vector3()};return}
  ED.drag=[e.clientX,e.clientY]});
cv.addEventListener('pointermove',e=>{
  if(HD){const hit=hdRay(e).intersectPlane(HD.pl,new THREE.Vector3());if(!hit)return;hit.add(HD.off);const P=ED.pose,i=HD.i,cur=ED.mk.children[i].position;
    if(i<2){const a=ED.rg.worldToLocal(cur.clone()),b=ED.rg.worldToLocal(hit.clone()),h=i?P.lh:P.rh;for(let k=0;k<3;k++)h[k]=Math.max(-.4,Math.min(.4,h[k]+b.getComponent(k)-a.getComponent(k)))}
    else{const l=ED.g.worldToLocal(hit.clone()),sx=i===2?1:-1,t=i===2?P.el:P.ell;t[0]=sx*l.x;t[1]=l.y;t[2]=l.z}
    return}
  if(!ED.drag){cv.style.cursor=hdPick(e)>=0?'grab':'';return}
  ED.cam.az-=(e.clientX-ED.drag[0])*.01;ED.cam.el=Math.max(-1.2,Math.min(1.4,ED.cam.el+(e.clientY-ED.drag[1])*.008));ED.drag=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',()=>{if(HD){HD=null;save();buildSliders()}ED.drag=null});
cv.addEventListener('wheel',e=>{e.preventDefault();ED.cam.r=Math.max(.5,Math.min(8,ED.cam.r*(1+Math.sign(e.deltaY)*.1)))},{passive:false});
// ---- personagem ----
function loadChar(f){
  ED.char=f;const tok=++ED.tok;$('ld').style.display='flex';
  const done=gl=>{if(tok!==ED.tok)return;
    if(ED.g)sc.remove(ED.g);
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);const b=csBox(o),h=(b.max.y-b.min.y)||1,s=(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/h;
    const g=new THREE.Group(),w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;w.rotation.y=Math.PI;g.add(w);
    const ar=new THREE.Group();ar.position.set(0,1.36,0);g.add(ar);sc.add(g);ED.g=g;ED.ar=ar;ED.skin=w;ED.rg=null;
    const clip=gl.animations.find(a=>/^idle_/.test(a.name))||gl.animations[0];ED.mx=clip?new THREE.AnimationMixer(o):null;if(clip){ED.mx.clipAction(clip).play();ED.mx.update(0)}
    ED.bn=rigBones(w);ED.skO=o;mkSkel();$('ld').style.display='none';loadGun(ED.key)};
  if(ED.cache[f])return done(ED.cache[f]);
  csLoader().then(()=>csGLB(f)).then(gl=>{ED.cache[f]=null;done(gl)}).catch(e=>{$('ld').textContent='ERRO: '+e})}
// o gltf não pode ser reaproveitado (esqueleto único): recarrega ao trocar de personagem
function loadGun(key){
  ED.key=key;const tok=++ED.tok2||(ED.tok2=1);
  pkLoad().then(pk=>{if(tok!==ED.tok2||!ED.ar)return;const p=pk[key];if(!p)return;
    if(ED.rg)ED.ar.remove(ED.rg);
    const g=p.grp.clone();g.traverse(m=>{if(m.isMesh)m.frustumCulled=false});
    const rg=new THREE.Group();rg.add(g);ED.ar.add(rg);ED.rg=rg;ED.I=p.info;ED.T=(PK_BY[key]||{}).t||'rifle';
    ED.pose=pkPoseFor(key,ED.T,ED.I);buildSliders();upExport()})}
// ---- interface ----
const SL=[['GRUPO','ARMA NO CORPO'],['pos X','p',0,-.5,.5],['pos Y','p',1,-.7,.3],['pos Z','p',2,-1,.4],['rot X','r',0,-1.6,1.6],['rot Y','r',1,-1.6,1.6],['rot Z','r',2,-1.6,1.6],
  ['GRUPO','MÃO DIREITA (gatilho/empunhadura)'],['desl X','rh',0,-.2,.2],['desl Y','rh',1,-.2,.2],['desl Z','rh',2,-.3,.3],['rot X (dedos)','rh',3,-3.1416,3.1416],['rot Y','rh',4,-3.1416,3.1416],['rot Z','rh',5,-3.1416,3.1416],['USAR rotação','rh',6],['dedo polegar','dr',0,-2,1],['outros dedos','dr',1,-2,1],
  ['GRUPO','MÃO ESQUERDA (apoio)'],['desl X','lh',0,-.2,.2],['desl Y','lh',1,-.2,.2],['desl Z','lh',2,-.4,.4],['rot X (dedos)','lh',3,-3.1416,3.1416],['rot Y','lh',4,-3.1416,3.1416],['rot Z','lh',5,-3.1416,3.1416],['USAR rotação','lh',6],['dedo polegar','dl',0,-2,1],['outros dedos','dl',1,-2,1],
  ['GRUPO','COTOVELO DIREITO'],['asa: levantar/afastar (+) · abaixar/aproximar (−)','sw',0,-2.2,2.2],['lado X','el',0,-.3,1.5],['altura Y','el',1,-1,1.5],['frente/trás Z','el',2,-1,1.5],['torção antebraço','tw',0,-1.6,1.6],
  ['GRUPO','COTOVELO ESQUERDO'],['asa: levantar/afastar (+) · abaixar/aproximar (−)','sw',1,-2.2,2.2],['lado X','ell',0,-.3,1.5],['altura Y','ell',1,-1,1.5],['frente/trás Z','ell',2,-1,1.5],['torção antebraço','tw',1,-1.6,1.6],
  ['GRUPO','DOBRA DOS COTOVELOS'],['alcance do braço (menor = mais dobrado)','rc',0,.5,1]];
function save(){ED.edits[ED.key]={p:ED.pose.p,r:ED.pose.r,rh:ED.pose.rh,lh:ED.pose.lh,el:ED.pose.el,ell:ED.pose.ell,tw:ED.pose.tw,rc:ED.pose.rc,sw:ED.pose.sw,dr:ED.pose.dr,dl:ED.pose.dl};try{localStorage.setItem('iod_pose',JSON.stringify(ED.edits))}catch(e){}upExport()}
function upExport(){const t=$('ex');if(t)t.value=JSON.stringify(ED.edits,null,0)}
function buildSliders(){
  const box=$('sl');box.textContent='';
  for(const s of SL){
    if(s[0]==='GRUPO'){const h=document.createElement('h2');h.textContent=s[1];box.appendChild(h);continue}
    const [lab,k,i,mn,mx]=s,row=document.createElement('div');row.className='row';
    const l=document.createElement('label');l.textContent=lab;row.appendChild(l);
    if(mn===undefined){const c=document.createElement('input');c.type='checkbox';c.dataset.f=k;c.checked=!!ED.pose[k][i];c.onchange=()=>{ED.pose[k][i]=c.checked?1:0;save()};row.appendChild(c)}
    else{const r=document.createElement('input');r.type='range';r.min=mn;r.max=mx;r.step=.005;r.value=ED.pose[k][i];const o=document.createElement('output');o.textContent=(+r.value).toFixed(2);
      r.oninput=()=>{ED.pose[k][i]=+r.value;o.textContent=(+r.value).toFixed(2);
        if((k==='rh'||k==='lh')&&i>=3&&i<=5&&!ED.pose[k][6]){ED.pose[k][6]=1;const cb=box.querySelector('input[data-f="'+k+'"]');if(cb)cb.checked=true}  // mexeu na rotação: liga sozinho
        save()};row.append(r,o)}
    box.appendChild(row)}}
function panel(){
  const p=$('pn');
  p.innerHTML='<h1>EDITOR DE POSE</h1><div class="hint">Arraste para girar a câmera · roda do mouse = zoom. Os ajustes valem no jogo (neste navegador) e podem ser exportados abaixo.</div>'+
   '<h2>PERSONAGEM</h2><select id="sc"></select><h2>ARMA</h2><select id="sw"></select>'+
   '<h2>CÂMERA</h2><div><button data-c="r">LADO DIR.</button><button data-c="l">LADO ESQ.</button><button data-c="f">FRENTE</button><button data-c="t">CIMA</button><button data-c="h">MÃO DIR.</button><button data-c="k">MÃO ESQ.</button></div>'+
   '<h2>TESTE</h2><div><button id="bk">TIRO</button><button id="brl">RECARGA</button><button id="bg">ALVOS</button><button id="ban">ANIMAÇÃO</button><button id="bsk">ESQUELETO</button><button id="bhm">OCULTAR MALHA</button></div><div id="sl"></div>'+
   '<h2>EXPORTAR</h2><div><button id="bcp">COPIAR</button><button id="brs">RESETAR ESTA ARMA</button><button id="bra">LIMPAR TUDO</button></div><textarea id="ex" readonly></textarea><div class="hint">Cole o texto copiado no chat para eu gravar como padrão do jogo.</div>';
  const sc_=$('sc');CHARS.forEach(c=>{const o=document.createElement('option');o.value=c.f;o.textContent=c.n;sc_.appendChild(o)});sc_.onchange=()=>loadChar(sc_.value);
  const sw=$('sw');PK_DEFS.forEach(d=>{const o=document.createElement('option');o.value=d.k;o.textContent=d.n+' ('+d.t+')';if(d.k===ED.key)o.selected=true;sw.appendChild(o)});sw.onchange=()=>loadGun(sw.value);
  p.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>camPreset(b.dataset.c));
  $('bk').onclick=()=>ED.kick=1;$('brl').onclick=e=>{ED.rl=!ED.rl;e.target.classList.toggle('on',ED.rl)};
  $('bsk').onclick=e=>{ED.sk=!ED.sk;e.target.classList.toggle('on',ED.sk);mkSkel()};
  $('bhm').onclick=e=>{ED.hm=!ED.hm;e.target.classList.toggle('on',ED.hm);mkSkel()};
  $('ban').onclick=e=>{ED.anim=!ED.anim;e.target.classList.toggle('on',ED.anim)};
  $('bg').onclick=e=>{ED.mk.visible=!ED.mk.visible;e.target.classList.toggle('on',ED.mk.visible)};
  $('bcp').onclick=()=>{const t=$('ex');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}};
  $('brs').onclick=()=>{delete ED.edits[ED.key];try{localStorage.setItem('iod_pose',JSON.stringify(ED.edits))}catch(e){}loadGun(ED.key)};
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
// ---- laço ----
const clk=new THREE.Clock();
function mkMarkers(){const g=new THREE.Group();for(const c of [0xff4040,0x40ff60,0x4080ff,0xffa030]){const m=new THREE.Mesh(new THREE.SphereGeometry(.024,12,10),new THREE.MeshBasicMaterial({color:c,depthTest:false}));m.renderOrder=9;g.add(m)}g.visible=false;sc.add(g);ED.mk=g}
function loop(){requestAnimationFrame(loop);const dt=Math.min(.05,clk.getDelta());if(ED.sk)ED.mk.visible=true;
  if(ED.mx&&ED.anim)ED.mx.update(dt);
  if(ED.rg&&ED.bn&&ED.pose){ED.kick=Math.max(0,ED.kick-dt*9);ED.rlp+=((ED.rl?1:0)-ED.rlp)*Math.min(1,dt*8);
    rigHold(ED.g,ED.rg,ED.bn,ED.pose,ED.I,ED.T,ED.kick,ED.rlp);
    {let e=document.getElementById('ms');if(!e){e=document.createElement('div');e.id='ms';e.style.cssText='position:fixed;left:10px;top:10px;padding:6px 9px;background:#111819e0;border:1px solid #38494b;letter-spacing:.1em;pointer-events:none';document.body.appendChild(e)}
      const c=v=>v>.02?'#ff6a5a':'#8fdc9f',f=v=>(v*100).toFixed(1)+' cm';e.innerHTML='ALCANCE DAS MÃOS (erro até o ponto da pose)<br>direita <b style="color:'+c(RS_MISS[0])+'">'+f(RS_MISS[0])+'</b> · esquerda <b style="color:'+c(RS_MISS[1])+'">'+f(RS_MISS[1])+'</b><br><span style="opacity:.6">acima de 2 cm o braço não alcança: a mão não prende na arma (aproxime a arma do corpo ou a mão)</span>'}
    if(ED.mk.visible){const P=ED.pose,w=ED.bn.handR.getWorldPosition(new THREE.Vector3()),l=ED.bn.handL.getWorldPosition(new THREE.Vector3());ED.mk.children[0].position.copy(w);ED.mk.children[1].position.copy(l);ED.mk.children[2].position.copy(ED.bn.forearmR.getWorldPosition(new THREE.Vector3()));ED.mk.children[3].position.copy(ED.bn.forearmL.getWorldPosition(new THREE.Vector3()))}}
  skelUpdate();placeCam();rd.render(sc,cam)}
panel();mkMarkers();size();loadChar(ED.char);loop();
