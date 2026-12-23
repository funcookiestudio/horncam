// [HORNCAM] js/world/zombies.js — ZUMBIS da ilha.
// Visual: os mesmos personagens (assets/chars) pintados por shader: pele pálida, roupa suja e rasgada, ferimentos e sangue (sem textura nova).
// IA: não correm. Ouvem tiros (vão até o ÚLTIMO ponto ouvido), enxergam (cone + linha de visada) e lembram por pouco tempo:
//   ronda → alerta → investigar → procurar · perseguir (vê o jogador) → vai à última posição vista → procurar → esquece e volta a rondar.
// Desempenho: ~600 zumbis lógicos espalhados pela ilha (só em terra seca), mas só os ACT mais próximos têm corpo/animação/caixa de acerto.
//   Camada A (≤ACT_R m, no máx. ACT): malha + animação + acerto · B (≤SIM_R m): só a lógica, em 4 Hz · C (longe): parados, sem custo.
//   O número de zumbis ativos é o MESMO no PC e no celular.
// Multiplayer: o ANFITRIÃO roda a IA (alvo = jogador vivo mais próximo, inclusive os remotos) e manda ~8 retratos/s ('zs'); os clientes só desenham (interpolam) e mandam os acertos ('zh'). Morte: 'zk'. Dano em cliente: 'zd'. Revista: 'zlq'/'zlr'.
(function(){
if(typeof MAP==='undefined'||MAP.id!=='ilha')return;
const Z={list:[],rigs:[],free:{},N:600,ACT:20,ACT_R:105,SIM_R:320,ready:false,pending:0,st:{a:0,b:0,alive:0,rigs:0,kills:0},on:true};
window.ZOM=Z;Z.nextRig=0;
// pré-aquece: 1 corpo escondido + compila os shaders antes do primeiro zumbi aparecer
setTimeout(()=>{if(Z.rigs.length||Z.pending)return;Z.pending++;mkRig(0,{id:1}).then(rig=>{Z.pending--;rig.e=null;Z.rigs.push(rig);(Z.free[0]=Z.free[0]||[]).push(rig);rig.grp.visible=false;if(!Z.warm){Z.warm=1;try{renderer.compile(scene,camera)}catch(er){}}}).catch(()=>{Z.pending--})},2500);
const CORPSE_T=120,CORPSE_MAX=8; // corpo fica 2 min para ser revistado; no máximo 8 ao mesmo tempo
const V3=THREE.Vector3,TAU=Math.PI*2;
const VAR=[['casual_Male_G',1.78],['casual_Male_K',1.78],['casual_Female_G',1.7],['casual_Female_K',1.7],['Doctor_Male_B',1.8],['police_Female_A',1.74],['elder_Female_A',1.6],['worker_Male_constructor_B',1.82],['tradesperson_man',1.78]];
Z.VAR=VAR;
const WATER_Y=.95,MEM_SEE=10,MEM_HEAR=16,TURN=2.6;
// ---- util ----
function rng(s){let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const rnd=(a,b)=>a+Math.random()*(b-a),wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a},cl=(x,a,b)=>x<a?a:x>b?b:x;
const gnd=(x,z,py)=>ILHA.rawGround(x,z,py);
function inBounds(x,z){const b=MAP.bounds;return x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]}
function insideSolid(x,z,r){if(typeof spatialQuery==='undefined')return false;
  for(const b of spatialQuery(spatialSolids,x-r,x+r,z-r,z+r)){if(b.fy!==undefined)continue;const cx=cl(x,b.minX,b.maxX),cz=cl(z,b.minZ,b.maxZ);if(Math.hypot(x-cx,z-cz)<r)return true}return false}
// encosta: compara o chão em 8 direções, perto (3 m) e mais longe (9 m, pega barrancos e fundos de vala)
function flat(x,z,g){for(let k=0;k<8;k++){const a=k*Math.PI/4,sx=Math.sin(a),sz=Math.cos(a);
  if(Math.abs(gnd(x+sx*3,z+sz*3,g+1)-g)>1.1||Math.abs(gnd(x+sx*9,z+sz*9,g+4)-g)>3.2)return false}return true}
function okSpot(x,z){
  if(!inBounds(x,z))return false;const g=gnd(x,z,60);if(!(g>1.7&&g<140))return false;
  if(!flat(x,z,g))return false;
  return!insideSolid(x,z,1.2)}
// linha de visada: terreno e construções (sólidos largos) entre os olhos
function los(ax,ay,az,bx,by,bz){
  const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<3)return true;const n=Math.min(14,Math.ceil(L/4));
  for(let i=1;i<n;i++){const t=i/n,x=ax+dx*t,z=az+dz*t,y=ay+(by-ay)*t;
    if(gnd(x,z,y)+.15>y)return false;
    if(typeof spatialQuery!=='undefined')for(const b of spatialQuery(spatialSolids,x-.3,x+.3,z-.3,z+.3)){if(b.fy!==undefined)continue;if(b.maxX-b.minX<2&&b.maxZ-b.minZ<2)continue;if(x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ)return false}}
  return true}
const isNight=()=>{const t=window.ILHA_CICLO?ILHA_CICLO.t:12;return t<5.5||t>19.5};
// ---- carga do modelo (um arraybuffer por personagem; cada corpo é um parse novo, pois o esqueleto não é compartilhável) ----
const BUF={};
function zBuf(f){return BUF[f]||(BUF[f]=fetch('assets/chars/'+f+'.glb').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{if(b.byteLength<1000||new Uint32Array(b,0,1)[0]!==0x46546C67)throw 0;return b}).catch(()=>new Promise((res,rej)=>{
  const s=document.createElement('script');s.src='assets/chars/b64/'+f+'.js';
  s.onload=()=>{try{const b=atob(window.IOD_GLB[f]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);res(u.buffer)}catch(e){rej(e)}};s.onerror=rej;document.head.appendChild(s)})))}
function zGLB(f){return csLoader().then(()=>zBuf(f)).then(b=>new Promise((res,rej)=>new THREE.GLTFLoader().parse(b,'',res,rej)))}
// ---- shader de pele/roupa de zumbi (coordenadas da malha em pose de repouso: o desenho acompanha o corpo) ----
const VS_DECL='varying vec3 vZp;\n',FS_DECL=`varying vec3 vZp;uniform vec3 uSeed;uniform vec3 uSkin;uniform vec2 uBB;uniform vec4 uW[5];
float zh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float zn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(zh(i),zh(i+vec3(1,0,0)),f.x),mix(zh(i+vec3(0,1,0)),zh(i+vec3(1,1,0)),f.x),f.y),mix(mix(zh(i+vec3(0,0,1)),zh(i+vec3(1,0,1)),f.x),mix(zh(i+vec3(0,1,1)),zh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float zf(vec3 p){return zn(p)*.55+zn(p*2.1+3.7)*.3+zn(p*4.3+1.3)*.15;}
`,FS_USE=`{
 vec3 q=(vZp-vec3(0.,uBB.x,0.))/uBB.y;float hn=q.y;vec3 base=diffuseColor.rgb;
 float sk=1.-smoothstep(.05,.17,distance(base,uSkin));
 float n1=zf(q*6.+uSeed),n2=zf(q*14.+uSeed.zxy*1.7),n3=zf(q*3.+uSeed.yzx);
 base*=1.-.42*smoothstep(.3,.85,n1)*mix(1.,.55,hn);            // sujeira
 base=mix(base,base*vec3(.8,.9,.88),sk*.55);                    // pele acinzentada/esverdeada
 base=mix(base,base*vec3(.75,.55,.6),sk*smoothstep(.62,.8,n3)*.7); // hematomas
 float rip=smoothstep(.70,.745,n2)*(1.-sk);                      // roupa rasgada: aparece a carne por baixo
 float rim=(smoothstep(.63,.70,n2)-smoothstep(.70,.745,n2))*(1.-sk);
 vec3 flesh=mix(uSkin*.78,vec3(.34,.05,.05),.45+.3*n3);
 base=mix(base,base*.22,rim*.85);base=mix(base,flesh,rip);
 float hem=smoothstep(.2,.0,hn)*(1.-sk)*smoothstep(.55,.75,n2);  // barra da calça esfiapada
 base=mix(base,base*.3,hem*.8);
 float bm=smoothstep(.32,.62,hn)*(1.-smoothstep(.9,1.,hn))*.55+.08;     // sangue: escorrido, mais no tronco e queixo
 float bl=smoothstep(.66,.73,zf(vec3(q.x*10.,q.y*3.2,q.z*10.)+uSeed.yxz))*bm;
 base=mix(base,vec3(.30,.025,.03)*(.55+.9*n2),bl*.7);
 for(int i=0;i<5;i++){if(uW[i].w<=0.)continue;float d=distance(vZp,uW[i].xyz)/uW[i].w;
   float core=1.-smoothstep(.32,.58,d),ring=smoothstep(.45,.8,d)*(1.-smoothstep(.95,1.5,d)),halo=1.-smoothstep(.0,1.4,d);
   base=mix(base,vec3(.34,.04,.06),clamp(ring*.45+halo*.2,0.,1.));base=mix(base,vec3(.07,.0,.01),core);}
 diffuseColor.rgb=base;}
`;
function zShader(sh){const u=this.userData.zu;if(!u)return;
  sh.uniforms.uSeed=u.uSeed;sh.uniforms.uSkin=u.uSkin;sh.uniforms.uBB=u.uBB;sh.uniforms.uW=u.uW;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VS_DECL).replace('#include <begin_vertex>','#include <begin_vertex>\nvZp=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+FS_DECL).replace('#include <map_fragment>','#include <map_fragment>\n'+FS_USE)}
const SKINS=['#aeb7a6','#b8b4a2','#9fab9c','#c0b8a8','#a9b2b4'],SHIRT=['#5a5148','#3d4a45','#6b5d4f','#4a3f3a','#6a6f66','#52463a','#44505e'],PANTS=['#2b2f33','#3a3a34','#2a3340','#4a4338','#33302c'],SHOES=['#1a1a1a','#2a2420'],HAIR=['#2a2622','#3b3631','#595450','#1a1816'];
const pk=(a,r)=>a[Math.floor(r()*a.length)];
// ---- corpo (rig) ----
function mkRig(vi,e){
  const[f,H]=VAR[vi];
  return (typeof UAL!=='undefined'?UAL.ready:Promise.resolve()).then(()=>zGLB(f)).then(gl=>{
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);
    const bb=csBox(o),h=(bb.max.y-bb.min.y)||1,sc=H*1.05/h;
    const grp=new THREE.Group(),w=new THREE.Group();w.add(o);w.scale.setScalar(sc);w.position.y=-bb.min.y*sc;grp.add(w);
    o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true}});
    const mx=new THREE.AnimationMixer(o),F=re=>gl.animations.find(a=>re.test(a.name)),ci=F(/^idle_/)||gl.animations[0],cs=F(/slowWalk/i)||F(/basicWalk/i)||ci,cb=F(/basicWalk/i)||cs;
    const act={i:mx.clipAction(ci),s:mx.clipAction(cs),b:mx.clipAction(cb)};
    if(typeof UAL!=='undefined'&&UAL.data){try{ // animações do Universal Animation Library (retarget para este esqueleto)
      const C=(n)=>UAL.clip(o,f,n);if(C('idle')&&C('walkF')&&C('walk')){
        act.i=mx.clipAction(C('idle'));act.s=mx.clipAction(C('walkF'));act.b=mx.clipAction(C('walk'));
        act.a=mx.clipAction(C('jab'));act.c=mx.clipAction(C('cross'));
        act.h=mx.clipAction(C('hitC'));act.hh=mx.clipAction(C('hitH'));
        for(const k of['h','hh']){act[k].setLoop(THREE.LoopOnce,1);act[k].clampWhenFinished=true}}}catch(er){console.warn('ual',er)}}
    for(const k in act){act[k].play();act[k].weight=k==='i'?1:0}
    const rig={vi,grp,w,o,mx,act,bb,h,sc,bones:null,u:null,mats:[],px:null,e:null,t:Math.random()*10,vis:true,sh:true,sp:0};
    grp.visible=false;scene.add(grp);
    // faz a primeira cópia da textura (paleta) e prepara os materiais
    mkMats(rig);
    return rig}).then(rig=>{setLook(rig,e);return rig})}
function mkMats(rig){
  const u=rig.u={uSeed:{value:new V3()},uSkin:{value:new THREE.Color()},uBB:{value:new THREE.Vector2(rig.bb.min.y,rig.h)},uW:{value:[0,1,2,3,4].map(()=>new THREE.Vector4(0,0,0,0))}};
  cpApply(rig.o,{}); // cpInit: clona geometria/material e monta a paleta própria deste corpo
  rig.o.traverse(m=>{if(m.isSkinnedMesh&&m.material){m.material.userData.zu=u;m.material.onBeforeCompile=zShader;m.material.needsUpdate=true;rig.mats.push(m.material)}})}
// aparência do zumbi (determinística pelo id): cores sujas, semente do desenho, até 5 ferimentos em pontos reais da malha
function setLook(rig,e){
  const r=rng(e.id*7919+13),c={pele:pk(SKINS,r),camisa:pk(SHIRT,r),calca:pk(PANTS,r),calcado:pk(SHOES,r),cabelo:pk(HAIR,r)};
  cpApply(rig.o,c);
  const u=rig.u;u.uSeed.value.set(r()*40,r()*40,r()*40);u.uSkin.value.set(c.pele);
  let body=null;rig.o.traverse(m=>{if(m.isSkinnedMesh&&(!body||m.geometry.attributes.position.count>body.geometry.attributes.position.count))body=m});
  const pa=body.geometry.attributes.position,nw=3+Math.floor(r()*3);
  for(let i=0;i<5;i++){const W=u.uW.value[i];if(i>=nw){W.set(0,0,0,0);continue}const k=Math.floor(r()*pa.count);W.set(pa.getX(k),pa.getY(k),pa.getZ(k),rig.h*(.05+r()*.07))}
  rig.e=e;rig.look=e.id}
function disposeRig(rig){
  scene.remove(rig.grp);rig.mx.stopAllAction();
  rig.o.traverse(m=>{if(m.isSkinnedMesh){m.geometry.dispose();if(m.material){if(m.material.map)m.material.map.dispose();m.material.dispose()}if(m.skeleton&&m.skeleton.boneTexture)m.skeleton.boneTexture.dispose()}})}
// caixas de acerto (como as dos jogadores remotos): corpo, cabeça e pernas
const PXM=new THREE.MeshBasicMaterial({visible:false});
const PXG=[new THREE.BoxGeometry(.62,.8,.46),new THREE.BoxGeometry(.3,.32,.3),new THREE.BoxGeometry(.5,.8,.4)];
function addProx(rig){if(rig.px)return;const b=new THREE.Mesh(PXG[0],PXM),hd=new THREE.Mesh(PXG[1],PXM),lg=new THREE.Mesh(PXG[2],PXM);
  b.position.y=1.15;hd.position.y=1.66;lg.position.y=.4;
  b.userData.zb={rig,part:'b'};hd.userData.zb={rig,part:'h'};lg.userData.zb={rig,part:'l'};
  b.visible=hd.visible=lg.visible=false;rig.grp.add(b,hd,lg);rig.px=[b,hd,lg];hitMeshes.push(b,hd,lg)}
function delProx(rig){if(!rig.px)return;for(const m of rig.px){const i=hitMeshes.indexOf(m);if(i>=0)hitMeshes.splice(i,1);rig.grp.remove(m)}rig.px=null}
// ---- ciclo de vida dos corpos ----
function wantRig(e){
  if(e.rig||e.pend)return;
  const fl=Z.free[e.v];if(fl&&fl.length){const rig=fl.pop();bind(e,rig);return}
  const tot=Z.rigs.length+Z.pending;if(tot>=Z.ACT+8){ // sem vaga: descarta um corpo livre de outro tipo
    for(const k in Z.free)if(Z.free[k].length){const r=Z.free[k].pop();Z.rigs.splice(Z.rigs.indexOf(r),1);disposeRig(r);break}
    if(Z.rigs.length+Z.pending>=Z.ACT+8)return}
  if(Z.pending>0||performance.now()<Z.nextRig)return; // um corpo por vez, com intervalo: criar vários no mesmo quadro travava o jogo
  Z.nextRig=performance.now()+160;
  e.pend=true;Z.pending++;
  mkRig(e.v,e).then(rig=>{Z.pending--;e.pend=false;Z.rigs.push(rig);if(!Z.warm){Z.warm=1;try{renderer.compile(scene,camera)}catch(er){}}if(e.rm||(e.tier!=='A'&&!e.dead)){rig.e=null;(Z.free[rig.vi]=Z.free[rig.vi]||[]).push(rig);rig.grp.visible=false;return}bind(e,rig)})
   .catch(er=>{Z.pending--;e.pend=false;e.bad=(e.bad||0)+1;console.warn('zumbi',er)})}
function bind(e,rig){
  cutReset(rig);rig.prn=false;if(rig.wy0!==undefined){rig.w.position.y=rig.wy0;rig.w.position.z=0}if(rig.look!==e.id)setLook(rig,e);rig.e=e;e.rig=rig;rig.vis=true;rig.sp=0;
  if(!e.dead)addProx(rig);else delProx(rig);
  rig.grp.rotation.set(0,e.h,0);rig.grp.position.set(e.x,e.y,e.z);rig.grp.visible=true;rig.t=Math.random()*10;
  const dist=Math.hypot(e.x-P.pos.x,e.z-P.pos.z);rig.sh=dist<34;rig.o.traverse(m=>{if(m.isMesh)m.castShadow=rig.sh});
  for(const k in rig.act){rig.act[k].reset().play();rig.act[k].weight=k==='i'?1:0}}
function unbind(e){const rig=e.rig;if(!rig)return;e.rig=null;rig.e=null;delProx(rig);rig.grp.visible=false;rig.grp.rotation.set(0,0,0);rig.w.rotation.set(0,0,0);rig.grp.rotation.x=0;
  if(e.dead){Z.rigs.splice(Z.rigs.indexOf(rig),1);disposeRig(rig);return}
  (Z.free[rig.vi]=Z.free[rig.vi]||[]).push(rig)}
// ---- braços de zumbi: depois da animação, levanta os braços à frente (mistura por estado) ----
const AD=new V3(),AC=new V3(),AP=new V3(),AQ=new THREE.Quaternion(),AQ0=new THREE.Quaternion();
function armUp(rig,k,yaw,lift){
  if(!rig.bones)rig.bones=rigBones(rig.o)||0;const b=rig.bones;if(!b||k<.02)return;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  for(const s of['L','R']){
    const sg=s==='L'?1:-1,up=b['upperarm'+s],fo=b['forearm'+s],ha=b['hand'+s];
    up.getWorldPosition(AP);fo.getWorldPosition(AC);AC.sub(AP).normalize();
    AD.set(fx*.95+fz*sg*.18,lift,fz*.95-fx*sg*.18).normalize();
    AQ0.copy(up.quaternion);rsRot(up,AC,AD);AQ.copy(up.quaternion);up.quaternion.copy(AQ0).slerp(AQ,k);up.updateWorldMatrix(true,true);
    fo.getWorldPosition(AP);ha.getWorldPosition(AC);AC.sub(AP).normalize();
    AD.set(fx*.97+fz*sg*.08,lift*.55,fz*.97-fx*sg*.08).normalize();
    AQ0.copy(fo.quaternion);rsRot(fo,AC,AD);AQ.copy(fo.quaternion);fo.quaternion.copy(AQ0).slerp(AQ,k);fo.updateWorldMatrix(true,true)}}
// ---- RAGDOLL (boneco de pano): esqueleto em pontos (Verlet) com juntas de distância, gravidade e chão; os ossos do modelo seguem os pontos ----
// Cai mole: joelhos dobram, tronco desaba, cabeça e braços balançam pouco e param (amortecimento forte, sem quicar nem se debater).
const RDN=['pelvis','spine1','neck','head','thighL','thighR','calfL','calfR','footL','footR','upperarmL','upperarmR','forearmL','forearmR','handL','handR'];
const RDR=[.13,.15,.06,.12,.08,.08,.07,.07,.05,.05,.08,.08,.05,.05,.04,.04];   // raio de cada ponto (altura mínima sobre o chão)
const RDC=[[0,1,1],[1,2,1],[2,3,.9],[0,4,1],[0,5,1],[4,5,1],[4,6,1],[6,8,1],[5,7,1],[7,9,1],[1,10,1],[1,11,1],[10,11,1],[2,10,.9],[2,11,.9],[10,12,1],[12,14,1],[11,13,1],[13,15,1],[0,10,.5],[0,11,.5],[1,4,.5],[1,5,.5],[3,1,.25]];
const RA=[new V3(),new V3(),new V3(),new V3()],RQ=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()];
const RDM=[[4,8,.9],[5,9,.9],[0,6,.88],[0,7,.88],[10,14,.9],[11,15,.9],[1,12,.88],[1,13,.88]]; // distância mínima (fração do repouso): impede joelho/cotovelo de dobrar além de ~35° e membros de se enrolarem
const RDX=[[8,9,.42],[6,7,.34],[4,5,.3],[14,15,1.5]]; // distância MÁXIMA (m, para 1.8 m de altura): pernas não se abrem em tesoura; pés/joelhos ficam juntos como num corpo caído de verdade
function rdInit(r,e){
  const B={};r.o.traverse(b=>{if(b.isBone){B[b.name.replace(/^.*_/,'').toLowerCase()+(/_L_/.test(b.name)?'L':/_R_/.test(b.name)?'R':'')]=b}});
  for(const n of RDN)if(!B[n]){r.rd={off:true};return}
  r.grp.updateMatrixWorld(true);r.o.updateMatrixWorld(true);
  const p=RDN.map(n=>B[n].getWorldPosition(new V3())),q=p.map(v=>v.clone()),L=RDC.map(c=>p[c[0]].distanceTo(p[c[1]])),LM=RDM.map(c=>p[c[0]].distanceTo(p[c[1]])*c[2]),hs=Math.max(.5,(p[3].y-Math.min(p[8].y,p[9].y))/1.75),LX=RDX.map(c=>Math.max(c[2]*hs,0));
  const rg=rng(e.id*131+7),dh=e.dh!==undefined?e.dh:e.h+Math.PI,dx=Math.sin(dh),dz=Math.cos(dh),fx=Math.sin(e.h),fz=Math.cos(e.h);
  const y0=Math.min(p[8].y,p[9].y),hh=Math.max(.5,p[3].y-y0),dt=1/60,sp=2.1+rg()*.7,side=(rg()-.5)*.8;
  p.forEach((v,i)=>{const hf=Math.pow(cl((v.y-y0)/hh,0,1),1.25),vx=(dx*sp-dz*side)*hf,vz=(dz*sp+dx*side)*hf;q[i].set(v.x-vx*dt,v.y,v.z-vz*dt)});
  for(const i of[6,7]){p[i].x+=fx*.012;p[i].z+=fz*.012} // joelhos já levemente dobrados para a frente: eles cedem em vez de ficar duros
  p[3].x+=dx*.02;p[3].z+=dz*.02;
  r.rd={B,p,q,L,LM,LX,acc:0,t:0,calm:0,fr:false};
  if(e.dd>=1){for(let i=0;i<220&&!r.rd.fr;i++)rdSim(r,e);rdApply(r);r.rd.fr=true;rdDone(r,e)} // corpo que só aparece agora: já está caído
}
function rdSim(r,e){
  const R=r.rd,p=R.p,q=R.q,dt=1/60,g=9.8*dt*dt;let mv=0;
  for(let i=0;i<p.length;i++){const v=p[i],o=q[i];let vx=(v.x-o.x)*.97,vy=(v.y-o.y)*.985,vz=(v.z-o.z)*.97;
    const m=Math.hypot(vx,vy,vz);if(m>.07){const k=.07/m;vx*=k;vy*=k;vz*=k}
    o.copy(v);v.x+=vx;v.y+=vy-g;v.z+=vz}
  for(let it=0;it<8;it++){
    for(let k=0;k<RDC.length;k++){const c=RDC[k],a=p[c[0]],b=p[c[1]];let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;const d=Math.hypot(dx,dy,dz)||1e-6,f=(d-R.L[k])/d*.5*c[2];
      dx*=f;dy*=f;dz*=f;a.x+=dx;a.y+=dy;a.z+=dz;b.x-=dx;b.y-=dy;b.z-=dz}
    for(let k=0;k<RDM.length;k++){const c=RDM[k],a=p[c[0]],b=p[c[1]];let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;const d=Math.hypot(dx,dy,dz)||1e-6;if(d<R.LM[k]){const f=(d-R.LM[k])/d*.5;dx*=f;dy*=f;dz*=f;a.x+=dx;a.y+=dy;a.z+=dz;b.x-=dx;b.y-=dy;b.z-=dz}}
    for(let k=0;k<RDX.length;k++){const c=RDX[k],a=p[c[0]],b=p[c[1]];let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;const d=Math.hypot(dx,dy,dz)||1e-6;if(d>R.LX[k]){const f=(d-R.LX[k])/d*.35;dx*=f;dy*=f;dz*=f;a.x+=dx;a.y+=dy;a.z+=dz;b.x-=dx;b.y-=dy;b.z-=dz}}
    for(let i=0;i<p.length;i++){const v=p[i],gy=gnd(v.x,v.z,v.y+.6)+RDR[i];
      if(v.y<gy){v.y=gy;const o=q[i];o.y=v.y;o.x+=(v.x-o.x)*.4;o.z+=(v.z-o.z)*.4}}}  // chão: atrito forte, sem quique
  for(let i=0;i<p.length;i++)mv=Math.max(mv,p[i].distanceToSquared(q[i]));
  R.t+=dt;R.calm=mv<2e-7?R.calm+1:0;if(R.calm>25||R.t>3.2)R.fr=true}
function rdAim(b,c,P0,P1){b.getWorldPosition(RA[0]);c.getWorldPosition(RA[1]);RA[1].sub(RA[0]).normalize();RA[2].copy(P1).sub(P0).normalize();if(RA[2].lengthSq()>.5)rsRot(b,RA[1],RA[2])}
function rdTwist(b,axis,cur,tar){ // gira o osso em torno do eixo para alinhar o "esquerda→direita" atual ao simulado
  RA[0].copy(cur).addScaledVector(axis,-cur.dot(axis));RA[1].copy(tar).addScaledVector(axis,-tar.dot(axis));if(RA[0].lengthSq()<1e-6||RA[1].lengthSq()<1e-6)return;
  RA[0].normalize();RA[1].normalize();RA[3].crossVectors(RA[0],RA[1]);const ang=Math.atan2(axis.dot(RA[3]),RA[0].dot(RA[1]));
  RQ[0].setFromAxisAngle(axis,ang);b.getWorldQuaternion(RQ[1]).premultiply(RQ[0]);b.parent.getWorldQuaternion(RQ[2]).invert();b.quaternion.copy(RQ[2].multiply(RQ[1]));b.updateWorldMatrix(true,true)}
const RT=[new V3(),new V3(),new V3(),new V3()];
function rdApply(r){
  const R=r.rd,B=R.B,p=R.p;
  const pel=B.pelvis;pel.parent.updateWorldMatrix(true,false);pel.position.copy(pel.parent.worldToLocal(RT[0].copy(p[0])));pel.updateWorldMatrix(true,true);
  rdAim(pel,B.spine1,p[0],p[1]);
  {const ax=RT[1].copy(p[1]).sub(p[0]).normalize();B.thighL.getWorldPosition(RT[2]);B.thighR.getWorldPosition(RT[3]);RT[2].sub(RT[3]);rdTwist(pel,ax,RT[2],RT[3].copy(p[4]).sub(p[5]))}
  rdAim(B.spine1,B.neck,p[1],p[2]);
  {const ax=RT[1].copy(p[2]).sub(p[1]).normalize();B.upperarmL.getWorldPosition(RT[2]);B.upperarmR.getWorldPosition(RT[3]);RT[2].sub(RT[3]);rdTwist(B.spine1,ax,RT[2],RT[3].copy(p[10]).sub(p[11]))}
  rdAim(B.neck,B.head,p[2],p[3]);
  rdAim(B.thighL,B.calfL,p[4],p[6]);rdAim(B.calfL,B.footL,p[6],p[8]);rdAim(B.thighR,B.calfR,p[5],p[7]);rdAim(B.calfR,B.footR,p[7],p[9]);
  rdAim(B.upperarmL,B.forearmL,p[10],p[12]);rdAim(B.forearmL,B.handL,p[12],p[14]);rdAim(B.upperarmR,B.forearmR,p[11],p[13]);rdAim(B.forearmR,B.handR,p[13],p[15]);cutScales(r,r.e||{})}
function rdDone(r,e){const p=r.rd.p;e.cx=p[0].x;e.cz=p[0].z}
function rdStep(r,e,dt){
  if(!r.rd)rdInit(r,e);const R=r.rd;if(R.off||R.fr)return;
  R.acc+=Math.min(dt,.05);let n=0;while(R.acc>=1/60&&n<4&&!R.fr){R.acc-=1/60;rdSim(r,e);n++}
  if(n)rdApply(r);if(R.fr)rdDone(r,e)}
// ---- zumbis lógicos ----
let nid=1;
const ZM=new Map();Z.map=ZM;
function mkZ(x,z,wander,id,vv){const e={id:id||nid++,x,z,y:gnd(x,z,60),h:Math.random()*TAU,hp:100,st:'idle',tm:rnd(1,6),v:vv!==undefined?vv:Math.floor(Math.random()*VAR.length),spd:rnd(.85,1.15),tier:'C',rig:null,pend:false,
  tx:0,tz:0,hx:0,hz:0,hT:0,sx:0,sz:0,sT:0,at:0,sn:Math.random()*.3,acc:0,stun:0,stuck:0,mv:0,dead:false,dt:0,gr:rnd(4,12),sentry:Math.random()<.14,stareOK:false,turn:0,hx0:x,hz0:z};
  e.y=gnd(x,z,e.y+1);Z.list.push(e);ZM.set(e.id,e);return e}
function farSpot(minD){for(let i=0;i<60;i++){const b=MAP.bounds,x=rnd(b[0],b[1]),zz=rnd(b[2],b[3]);if(Math.hypot(x-P.pos.x,zz-P.pos.z)<minD||!okSpot(x,zz))continue;return[x,zz]}return null}
// reposição: aparece de 55 a 140 m do jogador, fora da vista e de preferência no meio do mato (parece que estavam escondidos)
function forestN(x,z){const g=ILHA.trees&&ILHA.trees.grid;if(!g)return 0;let n=0;const cx=Math.floor(x/8),cz=Math.floor(z/8);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const a=g.get((cx+i)+','+(cz+j));if(a)n+=a.length}return n}
const WD=new V3();
function woodSpot(){
  let bx=P.pos.x,bz=P.pos.z,solo=true;
  if(typeof NET!=='undefined'&&NET.on&&NET.host){const rs=Object.values(NET.rem||{}).filter(r=>r&&r.cur&&Number.isFinite(r.cur.x));const k=Math.floor(Math.random()*(rs.length+1));if(k<rs.length){bx=rs[k].cur.x;bz=rs[k].cur.z;solo=false}}
  camera.getWorldDirection(WD);let fb=null;
  for(let i=0;i<90;i++){const a=Math.random()*TAU,d=rnd(55,140),x=bx+Math.sin(a)*d,zz=bz+Math.cos(a)*d;
    if(!okSpot(x,zz))continue;const g=gnd(x,zz,60);
    const hidden=!los(bx,gnd(bx,bz,60)+1.7,bz,x,g+1.5,zz)||(solo&&(Math.sin(a)*WD.x+Math.cos(a)*WD.z)<.35&&d>60);
    if(!hidden&&d<110)continue;       // à vista e perto: descarta
    if(forestN(x,zz)>=9)return[x,zz];  // no meio do mato
    if(!fb)fb=[x,zz]}
  return fb}
let seedLeft=0,seedTry=0,spawnPts=null;
function seedStep(){
  if(!spawnPts){spawnPts=(typeof SPAWN_LIST!=='undefined'?SPAWN_LIST:[]).map(s=>[s[0],s[1]]);spawnPts.push([P.pos.x,P.pos.z]);seedLeft=Z.N}
  const b=MAP.bounds;let n=0;
  while(seedLeft>0&&n<260){n++;seedTry++;if(seedTry>60000){seedLeft=0;break}
    const x=rnd(b[0],b[1]),zz=rnd(b[2],b[3]);if(!okSpot(x,zz))continue;
    let near=false;for(const s of spawnPts)if(Math.hypot(s[0]-x,s[1]-zz)<90){near=true;break}if(near)continue;
    const g=1+Math.floor(Math.random()*Math.random()*6); // grupos: muitos sozinhos, alguns bandos
    for(let i=0;i<g&&seedLeft>0;i++){const px=x+rnd(-7,7),pz=zz+rnd(-7,7);if(i===0||okSpot(px,pz)){mkZ(i===0?x:px,i===0?zz:pz);seedLeft--}}}
  if(seedLeft<=0&&!Z.ready){Z.ready=true;zBuf(VAR[0][0]).catch(()=>{});setTimeout(()=>VAR.forEach(v=>zBuf(v[0]).catch(()=>{})),1500)}}
// ---- ruído (tiro, passos): quem está dentro do raio vai até o ponto ouvido ----
function noise(x,z,R){
  if(typeof NET!=='undefined'&&NET.on&&!NET.host)return; // cliente: quem ouve é o anfitrião
  for(const e of Z.list){if(e.dead)continue;const d=Math.hypot(e.x-x,e.z-z);if(d>R)continue;
    if(e.st==='chase'&&e.sT>MEM_SEE-1)continue; // já está vendo o jogador
    const j=d*.025;e.hx=x+rnd(-j,j);e.hz=z+rnd(-j,j);e.hT=MEM_HEAR;e.itm=d/1.2*1.8+10;
    if(e.st==='idle'||e.st==='wander'||e.st==='search'||e.st==='investigate'){if(e.st!=='investigate'){e.st='alert';e.tm=cl(d/343,.15,1.2)+rnd(.2,.7);e.turn=0}}}}
Z.noise=noise;
const SH_R={pistol:150,smg:190,shotgun:230,rifle:260,lmg:320,sniper:420,minigun:360};
{const _sh=shoot;shoot=function(){const m0=W.mag;_sh.apply(this,arguments);
  if(W.mag<m0&&Z.on&&(!NET.on||NET.host)&&typeof PK!=='undefined'&&PK.d){const d=PK.d;let R=SH_R[d.t]||220;if(typeof PK_SIL!=='undefined'&&PK_SIL[d.k])R=28;noise(P.pos.x,P.pos.z,R)}}}
// ---- acertos ----
{const _dh=dispatchHit;dispatchHit=function(h,dir){const zb=h.object&&h.object.userData&&h.object.userData.zb;if(zb&&zb.rig&&zb.rig.e){Z.hit(zb.rig.e,zb.part,h,dir);return}_dh(h,dir)}}
// ---- desmembramento: o osso cortado e seus filhos vão a escala ~0 (a malha some dali) e nasce uma peça solta (GORE.limb) + jorro no toco ----
const CUTS=[['head','neck',.2,.24,.22],['upperarmL','forearmL',.1,0,.1],['forearmL','handL',.085,0,.085],['upperarmR','forearmR',.1,0,.1],['forearmR','handR',.085,0,.085],['thighL','calfL',.15,0,.15],['calfL','footL',.12,0,.12],['thighR','calfR',.15,0,.15],['calfR','footR',.12,0,.12]];
const CP1=new V3(),CP2=new V3(),CP3=new V3();
function bonesOf(r){if(r.cb)return r.cb;const B={};r.o.traverse(b=>{if(b.isBone)B[b.name.replace(/^.*_/,'').toLowerCase()+(/_L_/.test(b.name)?'L':/_R_/.test(b.name)?'R':'')]=b});return r.cb=B}
function cutScales(r,e){ // reaplica depois do mixer/ragdoll (que mexem nos ossos)
  if(!e.cuts||!e.cuts.length)return;const B=bonesOf(r);for(const k of e.cuts)if(B[k])B[k].scale.setScalar(.001);r.cutd=true}
function cutReset(r){if(!r.cutd)return;const B=bonesOf(r);for(const k in B)B[k].scale.setScalar(1);r.cutd=false}
function cutPick(e,pt){const r=e.rig;if(!r)return null;const B=bonesOf(r);r.grp.updateMatrixWorld(true);let best=null,bd=.42;
  for(const c of CUTS){if(e.cuts&&e.cuts.includes(c[0]))continue;const a=B[c[0]],b=B[c[1]];if(!a||!b)continue;
    a.getWorldPosition(CP1);b.getWorldPosition(CP2);if(c[0]==='head'){CP2.copy(CP1);CP2.y+=.12;CP1.y-=.02}
    CP3.copy(CP1).add(CP2).multiplyScalar(.5);const d=CP3.distanceTo(pt);if(d<bd){bd=d;best=c[0]}}
  return best}
function cutDo(e,key,dir){const r=e.rig;(e.cuts||(e.cuts=[])).push(key);if(/thigh|calf/.test(key))e.spd=Math.max(.2,e.spd*.6); // sem perna: arrasta-se devagar
  if(!r)return;
  const B=bonesOf(r),c=CUTS.find(q=>q[0]===key);if(!B[key]||!c)return;r.grp.updateMatrixWorld(true);
  const a=B[key],b=B[c[1]];a.getWorldPosition(CP1);b.getWorldPosition(CP2);if(key==='head'){CP2.copy(CP1);CP2.y+=.16}
  const len=Math.max(.12,CP1.distanceTo(CP2)),mid=CP1.clone().add(CP2).multiplyScalar(.5),sk=r.u&&r.u.uSkin?r.u.uSkin.value:new THREE.Color(0xa08070);
  const dims=key==='head'?[.2,.24,.22]:[c[2],len,c[4]];
  GORE.limb(mid,dir||{x:Math.sin(e.h),z:Math.cos(e.h)},dims,/thigh|calf/.test(key)?new THREE.Color(0x35353b):sk,key==='head');
  // jorro no toco (acompanha o corpo, vivo ou ragdoll)
  const par=a.parent;if(par)GORE.spurt(()=>{par.getWorldPosition(CP3);if(key==='head'){CP3.copy(B.neck?B.neck.getWorldPosition(CP3):CP3)}else a.getWorldPosition(CP3);return CP3},dir||{x:0,z:0},key==='head'?3:2.4,key==='head'?60:50);
  cutScales(r,e)}
function cutRoll(e,part,pt,base,fatal,dir){ // decide e aplica; devolve true se cortou (o anfitrião avisa os clientes)
  if(!e.rig||!pt)return false;const lv=GORE.level;if(!lv)return false;
  const p=Math.min(1,Math.max(.12,base/60))*(fatal?1:.35)*(lv>=3?1.3:lv<=1?.7:1)*(part==='h'?1:.8);
  if(Math.random()>p)return false;const k=cutPick(e,pt);if(!k)return false;
  cutDo(e,k,dir);if(typeof NET!=='undefined'&&NET.on&&NET.host)NET.send({t:'zc',i:e.id,k});return true}
const NV=new V3();
Z.kill=function(e,dir){if(e.dead)return;e.hp=0;die(e,0,dir)}; // atropelamento (veiculos.js)
Z.hit=function(e,part,h,dir){
  if(e.dead)return;
  NV.copy(h.face?h.face.normal:dir).transformDirection(h.object.matrixWorld);
  for(let i=0;i<6;i++)deb1(h.point,NV,'blood',R2(.004,.01),3.2,.55);
  GORE.hit(h.point,dir,part==='h'?2:part==='l'?.8:1.2);
  const base=window.BAL_DMG||28;
  if(typeof NET!=='undefined'&&NET.on&&!NET.host){e.flin=1;NET.send({t:'zh',i:e.id,p:part,n:Math.min(200,Math.max(1,Math.round(base))),x:+h.point.x.toFixed(2),y:+h.point.y.toFixed(2),z:+h.point.z.toFixed(2)});return} // cliente: o anfitrião aplica o dano
  let dmg=part==='h'?(window.PUNCH?Math.round(base*1.7):9999):part==='l'?Math.round(base*.6):base;
  e.hp-=dmg;
  cutRoll(e,part,h.point,base,e.hp<=0,{x:dir.x,z:dir.z});
  e.sx=P.pos.x;e.sz=P.pos.z;e.sT=MEM_SEE;if(e.st!=='attack')e.st='chase';e.stun=part==='h'?.5:.28;e.flin=1;e.hitH=part==='h';
  if(e.hp<=0)die(e,part==='h'?1:0,dir)};
function die(e,head,dir){
  if(typeof NET!=='undefined'&&NET.on&&NET.host)NET.send({t:'zk',i:e.id,h:head?1:0});
  e.dead=true;e.st='dead';e.dd=0;e.dh=Math.atan2(dir.x,dir.z);Z.st.kills++;e.cor=CORPSE_T;
  {const D=Z.list.filter(q=>q.dead&&q.cor>0);if(D.length>CORPSE_MAX){D.sort((a,b)=>a.cor-b.cor);for(let i=0;i<D.length-CORPSE_MAX;i++)D[i].cor=0}}
  GORE.kill(e,head,dir);
  if(e.rig)delProx(e.rig);
  for(let i=0;i<(head?10:5);i++){if(e.rig)deb1(new V3(e.x,e.y+(head?1.65:1.2),e.z),new V3(rnd(-1,1),.5,rnd(-1,1)).normalize(),'blood',R2(.005,.012),3.5,.7)}}
// ---- movimento ----
function step(e,dx,dz,sp,dt){
  const L=Math.hypot(dx,dz);if(L<1e-3)return 0;
  const want=Math.atan2(dx,dz),da=wrap(want-e.h);e.h=wrap(e.h+cl(da,-TURN*dt,TURN*dt));
  const st=sp*dt*(.2+.8*Math.max(0,Math.cos(da)));
  let ok=false;const offs=[0,.7,-.7,1.4,-1.4];
  for(let k=0;k<5&&!ok;k++){const hh=e.h+offs[k]*(k?Math.sign(e.turn||1):0),nx=e.x+Math.sin(hh)*st,nz=e.z+Math.cos(hh)*st;
    if(!inBounds(nx,nz))continue;const gy=gnd(nx,nz,e.y+1);
    if(gy<WATER_Y||Math.abs(gy-e.y)>st*1.3+.3)continue;
    if(gnd(e.x+Math.sin(hh)*1.5,e.z+Math.cos(hh)*1.5,e.y+1.5)-e.y>.9)continue; // não sobe encosta íngreme
    if(insideSolid(nx,nz,.38)){continue}
    e.y+=(gy-e.y)*Math.min(1,dt*9+(dt>.1?1:0));e.x=nx;e.z=nz;ok=true;if(k)e.turn=offs[k]>0?1:-1}
  if(!ok){e.stuck+=dt;return 0}e.stuck=Math.max(0,e.stuck-dt*2);return st/dt}
function pickWander(e){
  for(let i=0;i<8;i++){const far=Math.random()<.22,d=far?rnd(60,170):rnd(8,32),a=Math.random()*TAU,x=e.x+Math.sin(a)*d,z=e.z+Math.cos(a)*d;
    if(!inBounds(x,z))continue;const g=gnd(x,z,e.y+30);if(g<WATER_Y+.4||!flat(x,z,g))continue;
    if(far){let bad=false;for(let k=1;k<5;k++){const t=k/5;if(gnd(e.x+(x-e.x)*t,e.z+(z-e.z)*t,e.y+30)<WATER_Y){bad=true;break}}if(bad)continue}
    e.tx=x;e.tz=z;return true}
  return false}
// ---- cérebro ----
function think(e,dt,TG,night){
  if(e.stun>0){e.stun-=dt;e.mv=0;return}
  let tg=null,bd=1e9;for(const q of TG){if(!q.alive)continue;const d=Math.hypot(q.x-e.x,q.z-e.z);if(d<bd){bd=d;tg=q}}
  const alive=!!tg;if(!tg)tg=TG[0];const P0=tg,flash=tg.fl;
  const dxp=P0.x-e.x,dzp=P0.z-e.z,dp=Math.hypot(dxp,dzp);
  // sentidos (4x por segundo, escalonados)
  e.sn-=dt;
  if(e.sn<=0){e.sn=.22+Math.random()*.08;
    if(alive){
      const crouch=tg.crouch,spd=tg.spd;
      let R=night?(flash?26:17):32;if(crouch)R*=.65;
      const fx=Math.sin(e.h),fz=Math.cos(e.h),cone=dp>1e-3?(fx*dxp+fz*dzp)/dp:1;
      const near=dp<(crouch?2.5:spd>3.4?13:spd>.5?6:3);        // passos / respiração
      let seen=false;
      if((dp<R&&(cone>.42||dp<4))||near){seen=los(e.x,e.y+1.6,e.z,P0.x,tg.y+(crouch?1.1:1.6),P0.z)||dp<2.2}
      if(seen){e.sx=P0.x;e.sz=P0.z;e.sT=MEM_SEE;e.seen=true;if(e.st!=='attack'&&e.st!=='chase'){e.st='chase';e.sentry=false}}
      else e.seen=false;
      if(e.sentry&&e.st==='idle'&&dp<62)e.stareOK=los(e.x,e.y+1.6,e.z,P0.x,tg.y+1.6,P0.z);else if(e.st==='stare'&&dp<75)e.stareOK=los(e.x,e.y+1.6,e.z,P0.x,tg.y+1.6,P0.z)}
    else{e.seen=false;e.stareOK=false}}
  if(e.sT>0&&!e.seen)e.sT-=dt;if(e.hT>0&&e.st!=='investigate')e.hT-=dt;
  switch(e.st){
  case'idle':
    e.mv=0;if(e.sentry){if(e.stareOK&&dp>26&&alive){e.st='stare';e.tm=rnd(4,9);break}e.h=wrap(e.h+Math.sin(e.id*3+e.tm)*dt*.03);e.tm=5;break}
    e.tm-=dt;if(e.tm<=0){if(pickWander(e)){e.st='wander';e.tm=40}else e.tm=rnd(2,5)}else e.h=wrap(e.h+Math.sin((e.id*13+e.tm)*.7)*dt*.25);break;
  case'stare':{ // parado, encarando o jogador de longe; depois de alguns segundos começa a andar até ele
    e.mv=0;e.tm-=dt;e.h=wrap(e.h+cl(wrap(Math.atan2(dxp,dzp)-e.h),-1.4*dt,1.4*dt));
    if(!alive||!e.stareOK||dp>75){e.st='idle';e.tm=3;break}
    if(dp<=26||e.tm<=0){e.st='chase';e.sentry=false;e.sx=P0.x;e.sz=P0.z;e.sT=MEM_SEE;e.seen=true}
    break}
  case'wander':{
    const d=Math.hypot(e.tx-e.x,e.tz-e.z);e.tm-=dt;
    if(d<2||e.tm<=0||e.stuck>1.6){e.st='idle';e.tm=rnd(2,9);e.stuck=0;e.mv=0;break}
    e.mv=step(e,e.tx-e.x,e.tz-e.z,.85*e.spd,dt);break}
  case'alert':
    e.mv=0;e.tm-=dt;{const w=Math.atan2(e.hx-e.x,e.hz-e.z);e.h=wrap(e.h+cl(wrap(w-e.h),-TURN*dt,TURN*dt))}
    if(e.tm<=0){e.st=e.hT>0?'investigate':'idle';e.stuck=0;e.itm=Math.hypot(e.hx-e.x,e.hz-e.z)/(1.35*e.spd)*1.8+10;if(e.st==='idle')e.tm=2}break;
  case'investigate':{
    const d=Math.hypot(e.hx-e.x,e.hz-e.z);
    if(d<2.5||e.stuck>1.8){e.st='search';e.tm=rnd(4,8);e.stuck=0;e.mv=0;break}
    e.itm-=dt;if(e.itm<=0){e.hT=0;e.st='wander';if(!pickWander(e)){e.st='idle';e.tm=3}break}
    e.mv=step(e,e.hx-e.x,e.hz-e.z,1.35*e.spd,dt);break}
  case'chase':{
    if(alive&&e.seen){const tx=P0.x,tz=P0.z;
      if(dp<1.35){e.st='attack';e.at=0;e.hitD=false;e.mv=0;break}
      e.mv=step(e,tx-e.x,tz-e.z,1.8*e.spd,dt)}
    else{ // não vê: vai à última posição vista, enquanto a memória durar
      const d=Math.hypot(e.sx-e.x,e.sz-e.z);
      if(e.sT<=0){e.st='wander';e.hT=0;if(!pickWander(e)){e.st='idle';e.tm=3}break}
      if(d<2.2||e.stuck>1.8){e.st='search';e.tm=Math.max(2,Math.min(e.sT,7));e.stuck=0;e.mv=0;break}
      e.mv=step(e,e.sx-e.x,e.sz-e.z,1.8*e.spd,dt)}
    break}
  case'search':
    e.mv=0;e.tm-=dt;e.h=wrap(e.h+Math.sin(e.id+e.tm*1.3)*dt*1.1);
    if(e.sT>0&&e.seen){e.st='chase';break}
    if(e.hT>1&&Math.hypot(e.hx-e.x,e.hz-e.z)>4){e.st='investigate';break}
    if(e.tm<=0||(e.sT<=0&&e.hT<=0)){e.st='wander';if(!pickWander(e)){e.st='idle';e.tm=3}}break;
  case'attack':{
    e.mv=0;e.at+=dt;const w=Math.atan2(dxp,dzp);e.h=wrap(e.h+cl(wrap(w-e.h),-TURN*1.6*dt,TURN*1.6*dt));
    if(!alive||dp>2.3){e.st=alive?'chase':'idle';e.tm=2;e.at=0;break}
    if(e.at>.55&&!e.hitD){e.hitD=true;if(dp<1.9){const dmg=Math.round(rnd(10,19)),k=2.4/Math.max(.5,dp),kx=dxp/Math.max(.5,dp)*k,kz=dzp/Math.max(.5,dp)*k;
      if(tg.local){hurt(dmg);P.vel.x+=kx;P.vel.z+=kz}else NET.send({t:'zd',to:tg.id,n:dmg,kx:+kx.toFixed(2),kz:+kz.toFixed(2)})}}
    if(e.at>1.35){e.at=0;e.hitD=false}
    break}}
}
// passos em estéreo: sndAt posiciona o som (lado e volume pela distância até o jogador local)
function fsnd(e,dt){const dp=Math.hypot(e.x-P.pos.x,e.z-P.pos.z);
  if(e.mv>.2){e.fs=(e.fs||0)+e.mv*dt;if(e.fs>=.8){e.fs-=.8;if(dp<62&&Z.gt<4){Z.gt++;sndAt({x:e.x,z:e.z},()=>nz(.11,.8,cl(300-dp*2.2,150,300)*rnd(.8,1.2),.7,4,0),.14)}}}}
Z.gt=0;
// ---- quadro ----
let tierT=0,initDone=false,respT=8,snapT=0;
// ---- multiplayer ----
const GONE=new Set(); // corpos que este cliente já removeu (não deixa o retrato do anfitrião ressuscitar o corpo)
const ST=['idle','wander','alert','investigate','chase','search','attack','stare','dead'];
function sendSnap(){
  const L=[];for(const e of Z.list){if(e.dm===undefined||e.dm>(e.dead?150:130))continue;if(e.dead&&e.cor<=0)continue;L.push(e)}
  if(L.length>90){L.sort((a,b)=>a.dm-b.dm);L.length=90}
  NET.send({t:'zs',l:L.map(e=>[e.id,+e.x.toFixed(1),+e.z.toFixed(1),+e.h.toFixed(2),e.dead?8:Math.max(0,ST.indexOf(e.st)),+(e.mv||0).toFixed(1),e.v,e.srch?1:0])})}
function cstep(e,dt){const k=1-Math.exp(-dt*9);e.x+=(e.nx-e.x)*k;e.z+=(e.nz-e.z)*k;e.h=wrap(e.h+wrap(e.nh-e.h)*k);
  if(e.tier==='A')e.y+=(gnd(e.x,e.z,e.y+1)-e.y)*Math.min(1,dt*9);e.at=e.st==='attack'?(e.at||0)+dt:0}
function markDead(e,fx){if(e.dead)return;e.dead=true;e.st='dead';e.dd=0;e.cor=CORPSE_T;Z.st.kills++;if(e.rig){delProx(e.rig);if(fx)GORE.kill(e,0,{x:Math.sin(e.dh!==undefined?e.dh:e.h+Math.PI),z:Math.cos(e.dh!==undefined?e.dh:e.h+Math.PI)});if(fx)for(let i=0;i<6;i++)deb1(new V3(e.x,e.y+1.4,e.z),new V3(rnd(-1,1),.5,rnd(-1,1)).normalize(),'blood',R2(.005,.012),3.5,.7)}}
function becomeClient(){if(Z.wasCL)return;Z.wasCL=true;for(const e of Z.list)if(e.rig)unbind(e);Z.list.length=0;ZM.clear()} // entrou como cliente: descarta os zumbis locais, vale o retrato do anfitrião
function applySnap(m){
  becomeClient();  if(!Array.isArray(m.l))return;const now=performance.now();
  for(const q of m.l){if(!Array.isArray(q)||q.length<8)continue;const[id,x,z,h,sc,mv,v,sr]=q;if(![id,x,z,h,sc,mv,v].every(Number.isFinite))continue;
    if(GONE.has(id))continue;
    let e=ZM.get(id);if(!e){e=mkZ(x,z,false,id,cl(v|0,0,VAR.length-1));e.nx=x;e.nz=z;e.nh=h;e.h=h;if(sc===8){e.dead=true;e.st='dead';e.dd=1;e.cor=CORPSE_T}}
    e.ls=now;e.nx=x;e.nz=z;e.nh=h;e.mv=mv;e.searched=!!sr;
    if(Math.hypot(e.nx-e.x,e.nz-e.z)>8){e.x=x;e.z=z;e.y=gnd(x,z,e.y+30)}
    if(sc===8){if(!e.dead)markDead(e,false);e.h=h}else if(!e.dead)e.st=ST[sc]||'idle';
    if(!e.dead&&e.tier!=='A')e.y=gnd(e.x,e.z,e.y+30)}
  for(const e of Z.list)if(e.ls!==undefined&&now-e.ls>2500&&!e.rm){e.rm=true;if(e.rig)unbind(e);Z.listDirty=true}}
// mensagens de rede (network.js repassa 'zs','zk','zh','zd','zlq','zlr' para cá)
Z.net=function(m){
  const host=NET.host;
  switch(m.t){
    case'zs':if(!host)applySnap(m);break;
    case'zc':if(!host){const e=ZM.get(m.i);if(e&&typeof m.k==='string'&&CUTS.some(q=>q[0]===m.k)&&!(e.cuts&&e.cuts.includes(m.k)))cutDo(e,m.k,null)}break;
    case'zk':if(!host){const e=ZM.get(m.i);if(e&&!e.dead)markDead(e,true)}break;
    case'zh':{if(!host)break;const e=ZM.get(m.i),r=NET.rem[m.f];if(!e||e.dead||!r||!Number.isFinite(m.n)||!['b','h','l'].includes(m.p))break;
      const dmg=m.p==='h'?9999:m.p==='l'?Math.round(m.n*.6):m.n;e.hp-=dmg;
      if(Number.isFinite(m.x)&&Number.isFinite(m.y)&&Number.isFinite(m.z)&&Math.hypot(m.x-e.x,m.z-e.z)<2.5){const dx0=e.x-r.cur.x,dz0=e.z-r.cur.z,L0=Math.hypot(dx0,dz0)||1;cutRoll(e,m.p,new V3(m.x,m.y,m.z),m.n,e.hp<=0,{x:dx0/L0,z:dz0/L0})}
      e.sx=r.cur.x;e.sz=r.cur.z;e.sT=MEM_SEE;if(e.st!=='attack')e.st='chase';e.stun=m.p==='h'?.5:.28;e.flin=1;e.hitH=m.p==='h';
      if(e.hp<=0){const dx=e.x-r.cur.x,dz=e.z-r.cur.z,L=Math.hypot(dx,dz)||1;die(e,m.p==='h'?1:0,{x:dx/L,z:dz/L})}break}
    case'zd':{if(m.to===NET.id&&Number.isFinite(m.n)&&m.n>0&&m.n<=40&&typeof hurt==='function'){NET.lastBy=null;hurt(m.n);if(Number.isFinite(m.kx)&&Number.isFinite(m.kz)){P.vel.x+=cl(m.kx,-4,4);P.vel.z+=cl(m.kz,-4,4)}}break}
    case'zlq':{if(!host)break;const e=ZM.get(m.i);let w=m.f;if(e){if(e.srch&&e.srch!==m.f)w=e.srch;else e.srch=m.f}NET.send({t:'zlr',i:m.i,w});break}
    case'zlr':{const e=ZM.get(m.i);if(!e)break;if(m.w===NET.id){if(window.LOOT&&LOOT.grant)LOOT.grant(e)}else e.searched=true;break}
  }};
Z.remShot=(r,s)=>{let R=220;const d=typeof PK_BY!=='undefined'&&r.wk&&PK_BY[r.wk];if(d)R=SH_R[d.t]||220;if(s)R=28;noise(r.cur.x,r.cur.z,R)};
function tick(dt){
  const MP=typeof NET!=='undefined'&&NET.on,CL=MP&&!NET.host;
  if(!Z.on||typeof GS==='undefined'||GS.mode!=='play'){if(Z.rigs.length)for(const r of Z.rigs)r.grp.visible=false;return}
  if(CL)becomeClient();
  if(!CL&&!initDone){if(typeof ILHA==='undefined'||!ILHA.rawGround)return;if(!Z.ready){seedStep();return}initDone=true}
  dt=Math.min(dt,.05);Z.gt=0;
  const P0=P.pos,alive=!PH.dead,night=isNight();
  // alvos: eu e, no anfitrião, os outros jogadores vivos
  const TG=Z.tg||(Z.tg=[]);TG.length=0;TG.push({id:MP?NET.id:'me',x:P0.x,z:P0.z,y:P.y,crouch:!!P.crouch,spd:Math.hypot(P.vel.x,P.vel.z),alive,fl:typeof flashOn!=='undefined'&&flashOn,local:true});
  if(MP&&NET.host)for(const id in NET.rem){const r=NET.rem[id];if(r&&r.has&&!r.dead)TG.push({id,x:r.cur.x,z:r.cur.z,y:r.cur.y,crouch:!!r.crouch,spd:r.spd||0,alive:true,fl:!!r.fl})}
  // camadas (5 Hz)
  tierT-=dt;
  if(tierT<=0){tierT=.2;Z.cand=Z.cand||[];const c=Z.cand;c.length=0;let nB=0;
    for(const e of Z.list){const d=Math.hypot(e.x-P0.x,e.z-P0.z);e.d=d;let dm=d;for(let i=1;i<TG.length;i++){const q=Math.hypot(e.x-TG[i].x,e.z-TG[i].z);if(q<dm)dm=q}e.dm=dm;if(d<Z.ACT_R&&!e.dead)c.push(e)}
    if(c.length>Z.ACT){c.sort((a,b)=>a.d-b.d);c.length=Z.ACT}
    for(const e of Z.list)e.tier='C';
    for(const e of c)e.tier='A';
    for(const e of Z.list){if(e.tier==='A')continue;if(e.dm<Z.SIM_R||e.st==='investigate'||e.st==='chase'||e.st==='alert'||e.st==='search'){e.tier='B';nB++}}
    Z.st.a=c.length;Z.st.b=nB;Z.st.rigs=Z.rigs.length;
    for(const e of Z.list){
      if(e.dead){if(!e.rig&&!e.pend&&e.d<60&&e.cor>0&&!(e.bad>2))wantRig(e);continue}if(e.tier==='A'){if(!e.rig&&!e.pend&&!(e.bad>2))wantRig(e)}
      else if(e.rig&&!e.dead)unbind(e)}
    // reposição: mantém a ilha povoada
    respT-=.2;if(!CL&&respT<=0){respT=4;let al=0;for(const e of Z.list)if(!e.dead)al++;Z.st.alive=al;
      if(al<Z.N){for(let q=0;q<(Z.N-al>20?3:1);q++){const s=woodSpot()||farSpot(170);if(s)mkZ(s[0],s[1])}}}
  }
  // lógica
  const cam=camera.position;let rm=false;
  for(const e of Z.list){
    if(e.rm){rm=true;continue}
    if(e.dead){
      if(e.rig){e.dd=Math.min(1,e.dd+dt*1.4);e.cor-=dt;if(e.cor<=0)e.rigWant=false}
      else{e.cor-=dt;e.dd=1} // sem corpo desenhado: quando aparecer, já está caído
      if(e.cor<=0){if(e.rig)unbind(e);e.rm=true;rm=true}
      continue}
    if(CL){cstep(e,dt);if(e.tier==='A')fsnd(e,dt);continue}
    if(e.tier==='A'){think(e,dt,TG,night);fsnd(e,dt)}
    else if(e.tier==='B'){e.dt+=dt;e.acc-=dt;if(e.acc<=0){const q=Math.min(e.dt,.4);e.acc=.25;e.dt=0;think(e,q,TG,night)}}}
  if(rm){for(const e of Z.list)if(e.rm){ZM.delete(e.id);if(e.dead&&CL)GONE.add(e.id)}Z.list=Z.list.filter(e=>!e.rm)}
  // separação entre os corpos ativos
  const A=CL?null:Z.cand;if(A)for(let i=0;i<A.length;i++){const a=A[i];if(a.dead)continue;for(let j=i+1;j<A.length;j++){const b=A[j];if(b.dead)continue;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<.8&&d>1e-4){const k=(.8-d)*.5/d;a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k}}}
  // corpos
  const fx=-Math.sin(P.camYaw),fz=-Math.cos(P.camYaw);
  for(const r of Z.rigs){const e=r.e;if(!e){continue}
    const dx=e.x-cam.x,dz=e.z-cam.z,d=Math.hypot(dx,dz),front=(dx*fx+dz*fz)/Math.max(d,.01);
    const show=d<7||front>-.35;r.grp.visible=show;if(!show)continue;
    r.t+=dt;
    if(e.dead){ // ragdoll: o corpo cai mole e para
      rdStep(r,e,dt);if(r.rd&&r.rd.off){const k=e.dd,ease=k*k*(3-2*k);r.grp.position.set(e.x,e.y+ease*.1,e.z);r.grp.rotation.set(0,e.h,0);r.w.rotation.x=-ease*Math.PI/2*.97;r.w.position.z=ease*-.1;for(const q in r.act)r.act[q].weight=q==='i'?1:0;r.mx.update(dt*(1-ease));cutScales(r,e)}
      continue}
    // anima
    const sp=e.mv,fast=e.st==='chase'||e.st==='attack';
    const wk=cl(sp/.6,0,1);
    r.sp+=(sp-r.sp)*Math.min(1,dt*6);const w2=cl(r.sp/.6,0,1);
    if(r.act.a){ // clipes UAL: ataque (soco) e reação a tiro por cima do andar
      const at=e.st==='attack'?1:0;r.aw=(r.aw||0)+(at-(r.aw||0))*Math.min(1,dt*8);const aw=r.aw,k1=1-aw;
      r.act.i.weight=(1-w2)*k1;r.act.s.weight=w2*(fast?0:1)*k1;r.act.b.weight=w2*(fast?1:0)*k1;
      r.act.a.weight=aw*(Math.sin(e.at*3.2)>0?1:0);r.act.c.weight=aw*(Math.sin(e.at*3.2)>0?0:1);   // alterna jab e cruzado
      r.act.a.timeScale=r.act.c.timeScale=1.1;
      const fl0=e.flin||0;
      if(fl0>.95&&!r.hitOn){r.hitOn=true;const h=e.hitH?r.act.hh:r.act.h;h.reset();h.play();r.hitA=h}
      if(fl0===0)r.hitOn=false;
      r.act.h.weight=r.act.hh.weight=0;r.hw=(r.hw||0)+((fl0>.35?.7:0)-(r.hw||0))*Math.min(1,dt*(fl0>.35?10:5)); // reação a tiro: entra e sai suave (antes entrava em peso 1 de uma vez e saía em 0,25 s = tremida)
      if(r.hitA)r.hitA.weight=0}  // clipe de reação desligado: sacudia o corpo (tremida); a reação agora é só o recuo do tronco abaixo
    else{r.act.i.weight=1-w2;r.act.s.weight=w2*(fast?0:1);r.act.b.weight=w2*(fast?1:0)}
    r.mx.update(dt*(w2>.05?cl(r.sp/(fast?1.4:.95),.5,1.5):.8));cutScales(r,e);
    if(e.cuts&&e.mv>.05&&((e.bt=(e.bt||0)-dt)<0)&&e.cuts.some(k=>/thigh|calf/.test(k))){e.bt=.45;GORE.pool(e.x,e.z,.2,.4,0,e.y)} // rastro de sangue
    // postura: curvado à frente, balançando; recua ao levar tiro
    const f0=e.flin||0;if(f0>0)e.flin=Math.max(0,f0-dt*2.4);
    r.px1=(r.px1||0)+dt*(1.2+r.sp);r.pz1=(r.pz1||0)+dt*(.9+r.sp*.5); // fase acumulada: tempo×velocidade fazia o balanço saltar quando a velocidade mudava (tremor ao levar tiro)
    r.fk=(r.fk||0)+(f0*f0-(r.fk||0))*(1-Math.exp(-dt*9)); // recuo entra e sai suave (entrava inteiro em 1 quadro: tremor ao levar tiro)
    r.grp.position.set(e.x,e.y,e.z);r.grp.rotation.set(0,e.h,0);
    r.w.rotation.x=.08+Math.sin(r.px1)*.025-r.fk*.16;r.w.rotation.z=Math.sin(r.pz1)*.045*(.3+w2);
    // sem perna: cai de bruços e se arrasta (as caixas de acerto deitam junto)
    {const lg=e.cuts&&e.cuts.some(k=>/thigh|calf/.test(k));e.crl=cl((e.crl||0)+(lg?dt*2.2:-dt*3),0,1);
      if(r.wy0===undefined)r.wy0=r.w.position.y;
      if(e.crl>0){const k=e.crl*e.crl*(3-2*e.crl);r.w.rotation.x=.08+(1.52-.08)*k+Math.sin(r.t*3.2)*.035*k;r.w.rotation.z=r.w.rotation.z*(1-k)+Math.sin(r.t*3.2)*.09*k;r.w.position.y=r.wy0+.15*k;r.w.position.z=.04*k}
      else if(r.w.position.z!==0){r.w.position.y=r.wy0;r.w.position.z=0}
      if(r.px){const pr=e.crl>.5;if(pr!==!!r.prn){r.prn=pr;const q=r.px,P0=pr?[[.85,.2],[1.5,.22],[.3,.2]]:[[0,1.15],[0,1.66],[0,.4]];for(let i=0;i<3;i++){q[i].position.set(0,P0[i][1],pr?P0[i][0]:0);q[i].rotation.x=pr?Math.PI/2:0}}}}
    r.grp.updateMatrixWorld(true);
    const lift=e.st==='attack'?.25+Math.abs(Math.sin(e.at*3.2))*.5:fast?.2:e.st==='alert'||e.st==='investigate'?.1:-.05;
    armUp(r,r.act.a?(e.st==='attack'?.22:fast?.6:e.st==='idle'||e.st==='wander'?.3:.5):e.st==='attack'?1:fast?.92:e.st==='idle'||e.st==='wander'?.35:.7,e.h,lift)}
  if(MP&&NET.host){snapT-=dt;if(snapT<=0){snapT=.125;sendSnap()}}
  // sombra só para os próximos (ajuste a cada 0.2 s junto da troca de camadas)
  if(tierT>.19)for(const r of Z.rigs){const e=r.e;if(!e)continue;const s=Math.hypot(e.x-P0.x,e.z-P0.z)<34;if(s!==r.sh){r.sh=s;r.o.traverse(m=>{if(m.isMesh)m.castShadow=s})}}
}
onFrame(tick);
// teste/depuração
Z.spawnAt=(x,z,n)=>{const out=[];for(let i=0;i<(n||1);i++)out.push(mkZ(x+i*1.2,z));return out};
Z.stats=()=>({total:Z.list.length,A:Z.st.a,B:Z.st.b,rigs:Z.rigs.length,kills:Z.st.kills});
})();
