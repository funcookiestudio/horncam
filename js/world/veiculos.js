// [HORNCAM] js/world/veiculos.js — veículos PSX da ilha (carros R/B/Y, picape, van, caminhão): spawn em pontos fixos do mapa, direção arcade, atropela zumbis.
// G entra/sai (botão USAR no celular). Ao entrar a arma/punhos são guardados e voltam ao sair. W/S acelera/ré, A/D esterça, ESPAÇO freia, V troca a câmera.
(function(){
if(window.MAPA!=='ilha'){document.querySelectorAll('.vrow,#vehsec,#vehsec~.hint').forEach(e=>e.hidden=true);return}
const D={ // L = comprimento em metros; mx = vel. máx. (m/s); ac = aceleração; tr = esterço
  carR:{n:'CARRO VERMELHO',f:'Car_1_R',t:'Car_1_R_128x128_Color.png',L:4.3,mx:30,ac:9,tr:.62,sx:-130,sz:-635},
  carB:{n:'CARRO AZUL',f:'Car_1_B',t:'Car_1_B_128x128_Color.png',L:4.3,mx:30,ac:9,tr:.62,sx:523,sz:-241},
  carY:{n:'CARRO AMARELO',f:'Car_1_Y',t:'Car_1_Y_128x128_Color.png',L:4.3,mx:30,ac:9,tr:.62,sx:-657,sz:63},
  pick:{n:'PICAPE',f:'Pick_Up_1',t:'Pick_Up_1_128x128_Color.png',L:5.3,mx:26,ac:7.5,tr:.55,sx:674,sz:1009},
  van:{n:'VAN',f:'Van_1',t:'Van_1_128x128_Color.png',L:5.2,mx:24,ac:6.5,tr:.5,sx:987,sz:640},
  truck:{n:'CAMINHÃO',f:'Truck_1',t:'Truck_1_128x128_Color.png',L:7.6,mx:20,ac:5,tr:.42,sx:-983,sz:-520}};
const V=window.VEH={D,list:[],cur:null,ready:false,cam:0};
const TAU=Math.PI*2,cl=(x,a,b)=>x<a?a:x>b?b:x;
const SRC=['fflate.min.js','NURBSUtils.js','NURBSCurve.js','FBXLoader.js'];
function scr(u){return new Promise((a,b)=>{const s=document.createElement('script');s.src=u;s.onload=a;s.onerror=b;document.head.appendChild(s)})}
// separa as rodas (componentes conexos pequenos que tocam o chão) do resto da malha: cada roda vira um grupo com pivô no centro, para esterçar e girar
function splitWheels(g,mat){
  let m=null;g.traverse(o=>{if(o.isMesh&&!m)m=o});if(!m)return;
  const ge=m.geometry,P0=ge.attributes.position,NN=ge.attributes.normal,UV=ge.attributes.uv,ix=ge.index,N=P0.count;
  const T=ix?ix.count:N,tv=i=>ix?ix.getX(i):i;
  const par=new Int32Array(N),rep=new Int32Array(N),key=new Map();
  for(let i=0;i<N;i++){par[i]=i;const k=Math.round(P0.getX(i)*10)+','+Math.round(P0.getY(i)*10)+','+Math.round(P0.getZ(i)*10);if(key.has(k))rep[i]=key.get(k);else{key.set(k,i);rep[i]=i}}
  const f=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x};
  for(let i=0;i<T;i+=3){const a=rep[tv(i)],b=rep[tv(i+1)],c=rep[tv(i+2)];par[f(a)]=f(b);par[f(b)]=f(c)}
  const C=new Map();
  for(let i=0;i<N;i++){const r=f(rep[i]);let c=C.get(r);if(!c){c={n:0,mn:[1e9,1e9,1e9],mx:[-1e9,-1e9,-1e9]};C.set(r,c)}c.n++;const v=[P0.getX(i),P0.getY(i),P0.getZ(i)];for(let a=0;a<3;a++){if(v[a]<c.mn[a])c.mn[a]=v[a];if(v[a]>c.mx[a])c.mx[a]=v[a]}}
  const W=new Set();
  for(const[r,c]of C)if(c.n<=340&&c.mn[1]<=12&&c.mx[1]-c.mn[1]>60&&Math.abs(c.mx[0])+Math.abs(c.mn[0])>110)W.add(r);
  if(!W.size)return;
  const keep=[],per=new Map();
  for(let i=0;i<T;i+=3){const r=f(rep[tv(i)]);if(W.has(r)){(per.get(r)||per.set(r,[]).get(r)).push(i)}else keep.push(tv(i),tv(i+1),tv(i+2))}
  ge.setIndex(keep);
  let n=0;
  for(const[r,tr]of per){const c=C.get(r),cx=(c.mn[0]+c.mx[0])/2,cy=(c.mn[1]+c.mx[1])/2,cz=(c.mn[2]+c.mx[2])/2;
    const pos=[],nor=[],uv=[];
    for(const i of tr)for(let k=0;k<3;k++){const j=tv(i+k);pos.push(P0.getX(j)-cx,P0.getY(j)-cy,P0.getZ(j)-cz);if(NN)nor.push(NN.getX(j),NN.getY(j),NN.getZ(j));if(UV)uv.push(UV.getX(j),UV.getY(j))}
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(NN)wg.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));if(UV)wg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const grp=new THREE.Group();grp.name='wh'+n++;grp.position.set(cx,cy,cz);grp.userData.wheel=1;grp.userData.r=(c.mx[1]-c.mn[1])/2;
    const wm=new THREE.Mesh(wg,mat);grp.add(wm);m.add(grp)}}
let LP=null;const MOD={};
function loader(){return LP||(LP=(async()=>{if(!THREE.FBXLoader)for(const f of SRC)await scr('js/vendor/'+f);return new THREE.FBXLoader()})())}
async function model(k){
  if(MOD[k])return MOD[k];const d=D[k];
  return MOD[k]=(async()=>{
    const L=await loader();
    let g;
    try{g=await new Promise((a,b)=>L.load('assets/veh/'+d.f+'.fbx',a,undefined,b))}
    catch(e){await scr('assets/veh/'+d.f+'.js');const b=atob(window.IOD_VEH[d.f]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);g=L.parse(u.buffer,'')}
    const tex=await new Promise((a,b)=>new THREE.TextureLoader().load('assets/veh/'+d.t,a,undefined,b));
    tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.flipY=true;tex.encoding=THREE.sRGBEncoding;tex.needsUpdate=true;
    const mat=new THREE.MeshLambertMaterial({map:tex});
    g.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=false;o.receiveShadow=false;o.frustumCulled=true}});
    splitWheels(g,mat);g.updateMatrixWorld(true);
    let bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3());
    const s=d.L/Math.max(sz.z,sz.x);g.scale.multiplyScalar(s);g.updateMatrixWorld(true);
    bb=new THREE.Box3().setFromObject(g);sz=bb.getSize(new THREE.Vector3());const c=bb.getCenter(new THREE.Vector3());
    const root=new THREE.Group();g.position.set(-c.x,-bb.min.y,-c.z);root.add(g);
    root.updateMatrixWorld(true);const wh=[];
    root.traverse(o=>{if(o.userData.wheel){const p=o.getWorldPosition(new THREE.Vector3());wh.push({name:o.name,x:p.x,y:p.y,z:p.z,r:o.userData.r*s,front:p.z<0})}});
    if(wh.length&&wh.length<4){const fr=wh.filter(q=>q.front);for(const q of fr)wh.push({name:null,x:q.x,y:q.y,z:-q.z,r:q.r,front:false})}
    if(!wh.length){const hw=sz.x*.4,hl=sz.z*.33;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])wh.push({name:null,x:a*hw,y:.35,z:b*hl,r:.35,front:b<0})}
    return{root,wh,w:Math.min(sz.x,sz.z),l:Math.max(sz.x,sz.z),h:sz.y}})()}
function gnd(x,z,y){return MAP.groundAt?MAP.groundAt(x,z,y===undefined?99:y):0}
// ponto de nascimento: vértice da estrada, deslocado para o lado, alinhado com a pista
function anchor(sx,sz){
  const R=window.ILHA&&ILHA.dbg&&ILHA.dbg.ROADS;let best=null,bd=1e9;
  if(R)for(const[w,f]of R)for(let i=0;i<f.length;i+=2){const d=Math.hypot(f[i]-sx,f[i+1]-sz);if(d<bd){bd=d;best={f,i}}}
  if(!best)return{x:sx,z:sz,yaw:0};
  const f=best.f,i=best.i,a=i>0?i-2:i,b=i<f.length-2?i+2:i;let tx=f[b]-f[a],tz=f[b+1]-f[a+1];const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;
  const off=3.2; // metade da pista + folga: o veículo nasce na faixa da direita
  return{x:f[i]-tz*off,z:f[i+1]+tx*off,yaw:Math.atan2(-tx,-tz)}}
function place(v,x,z,yaw){v.x=x;v.z=z;v.yaw=yaw;v.y=gnd(x,z);v.vy=0;v.vx=v.vz=0;v.sp=0;v.st=0;v.pit=0;v.rol=0;v.air=0;v.yp=v.y;apply(v)}
function apply(v){v.g.position.set(v.x,v.y,v.z);v.g.rotation.set(v.pit,v.yaw,v.rol,'YXZ');
  for(const w of v.wh){if(!w.grp)continue;if(w.y0===undefined)w.y0=w.grp.position.y;w.grp.position.y=w.y0+w.dy/(v.g.children[0].scale.y||1);w.grp.rotation.set(w.spin,w.front?-v.st:0,0,'YXZ')}}
async function spawn(k,here){
  const d=D[k];if(!d)return;
  const m=await model(k);
  let v=V.list.find(q=>q.k===k);
  if(!v){const root=m.root.clone();root.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
    v={k,d,g:root,wh:m.wh.map(q=>({...q,grp:q.name?root.getObjectByName(q.name):null,dy:0,spin:0})),w:m.w,l:m.l,h:m.h,x:0,z:0,y:0,yaw:0,sp:0,st:0,pit:0,rol:0,vy:0,vx:0,vz:0,air:0,yp:0};
    {const F=v.wh.filter(q=>q.front),B=v.wh.filter(q=>!q.front);v.wbase=F.length&&B.length?Math.abs(F[0].z-B[0].z):v.l*.6;v.track=F.length?Math.abs(F[0].x)*2:v.w*.8}scene.add(root);V.list.push(v)}
  if(V.cur===v)exit(true);
  if(here){const yaw=P.yaw,fx=-Math.sin(yaw),fz=-Math.cos(yaw),x=P.pos.x+fx*(v.l*.5+3),z=P.pos.z+fz*(v.l*.5+3);place(v,x,z,yaw)}
  else if(!(v.placed&&mp())){const a=anchor(d.sx,d.sz);place(v,a.x,a.z,a.yaw)} // em sala, o veículo já posicionado não volta à origem
  v.placed=true;if(mp()&&V.nst[k]&&!V.cur)setSt(v,V.nst[k],true);
  return v}
// ---------- multiplayer: o anfitrião decide quem dirige; o motorista manda a posição 20x/s; os outros interpolam ----------
// vq pedido para dirigir · vo motorista definido · vs posição (motorista) · vx saiu (posição final) · va todos os veículos (para quem entra) · zv atropelamento (convidado -> anfitrião)
const mp=()=>typeof NET!=='undefined'&&NET.on,has=k=>Object.prototype.hasOwnProperty.call(D,k),veh=k=>V.list.find(q=>q.k===k),r2=(x,n)=>+x.toFixed(n);
V.own={};V.nst={};let sndT=0,pend=0;
const getSt=v=>[r2(v.x,2),r2(v.y,2),r2(v.z,2),r2(v.yaw,3),r2(v.pit,3),r2(v.rol,3),r2(v.st,2),r2(v.sp,1)];
function setSt(v,s,now){v.tg=s;if(!now&&Math.hypot(s[0]-v.x,s[2]-v.z)<15)return;v.x=s[0];v.y=v.yp=s[1];v.z=s[2];v.yaw=s[3];v.pit=s[4];v.rol=s[5];v.st=s[6];v.sp=s[7];v.vx=v.vz=v.vy=0;apply(v)}
function tagBack(id){const r=NET.rem[id];if(r&&r.vtag){r.vtag=null;r.g.add(r.tag);r.tag.position.y=2.1}}
function setOwn(k,id){const o=V.own[k];if(o&&o!==id)tagBack(o);if(id)V.own[k]=id;else delete V.own[k]}
V.snap=()=>({t:'va',f:NET.id,l:V.list.map(v=>[v.k,getSt(v),V.own[v.k]||null])});
function ask(v){
  if(!mp()){enter(v);return}
  if(NET.host){if(V.own[v.k])return;setOwn(v.k,NET.id);NET.send({t:'vo',k:v.k,w:NET.id});enter(v);return}
  const n=performance.now();if(pend>n)return;pend=n+800;NET.send({t:'vq',k:v.k})}
V.net=m=>{
  if(m.t==='va'){for(const q of m.l){if(!Array.isArray(q)||!has(q[0])||!vehSt(q[1]))continue;V.nst[q[0]]=q[1];setOwn(q[0],typeof q[2]==='string'?q[2]:null);const v=veh(q[0]);if(v)setSt(v,q[1],true)}return}
  if(m.t==='zv'){if(!NET.host||!window.ZOM)return;const e=ZOM.map.get(m.i);if(!e||e.dead)return;
    const k=Object.keys(V.own).find(q=>V.own[q]===m.f),v=k&&veh(k);if(!v||Math.hypot(v.x-e.x,v.z-e.z)>v.l+8)return;
    const L=Math.hypot(m.dx,m.dz)||1;ZOM.kill(e,{x:m.dx/L,z:m.dz/L});return}
  if(!has(m.k))return;const v=veh(m.k);
  if(m.t==='vq'){if(!NET.host||!v||V.own[m.k])return;const r=NET.rem[m.f];if(!r||r.dead||Math.hypot(r.cur.x-v.x,r.cur.z-v.z)>14||Object.values(V.own).includes(m.f))return;
    setOwn(m.k,m.f);NET.send({t:'vo',k:m.k,w:m.f})}
  else if(m.t==='vo'){setOwn(m.k,typeof m.w==='string'?m.w:null);if(m.w===NET.id){pend=0;if(v&&!V.cur&&!PH.dead&&GS.mode==='play')enter(v);else{setOwn(m.k,null);NET.send({t:'vx',k:m.k,s:v?getSt(v):(V.nst[m.k]||[0,0,0,0,0,0,0,0])})}}}
  else if(m.t==='vs'||m.t==='vx'){if(V.own[m.k]!==m.f)return;V.nst[m.k]=m.s;if(m.t==='vx'){m.s[7]=0;setOwn(m.k,null)}if(v)setSt(v,m.s)}};
// quem cai ou sai da sala larga o veículo onde estava
{const _r=removeRemote;removeRemote=function(id){for(const k in V.own)if(V.own[k]===id){setOwn(k,null);const v=veh(k);if(v&&v.tg)v.tg[7]=0}_r(id)}}
let remV=null; // veículo de outro jogador mais perto (som do motor)
onFrame(dt=>{
  remV=null;
  if(!mp()){for(const k in V.own)delete V.own[k];V.nst={};for(const v of V.list)v.tg=null;return}
  const c=V.cur;
  if(c){c.tg=null;sndT+=dt;if(sndT>=.05){sndT=0;const s=getSt(c);V.nst[c.k]=s;NET.send({t:'vs',k:c.k,s})}}
  let bd=70;const q=1-Math.exp(-dt*12);
  for(const v of V.list){if(v===c||!v.tg)continue;const s=v.tg,o=V.own[v.k];
    v.x+=(s[0]-v.x)*q;v.y+=(s[1]-v.y)*q;v.z+=(s[2]-v.z)*q;v.yaw+=Math.atan2(Math.sin(s[3]-v.yaw),Math.cos(s[3]-v.yaw))*q;v.pit+=(s[4]-v.pit)*q;v.rol+=(s[5]-v.rol)*q;v.st+=(s[6]-v.st)*q;v.sp=s[7];v.yp=v.y;v.vx=v.vz=v.vy=0;
    for(const w of v.wh)w.spin=(w.spin-v.sp*dt/Math.max(.2,w.r))%TAU;
    apply(v);
    if(o){const r=NET.rem[o];if(r){r.g.visible=false;if(r.vtag!==v){r.vtag=v;v.g.add(r.tag);r.tag.position.y=v.h+.6}} // motorista: esconde o boneco e põe o nome em cima do veículo
      const d=Math.hypot(v.x-P.pos.x,v.z-P.pos.z);if(d<bd){bd=d;remV=v;v.rd=d}}}});
V.spawn=spawn;
V.spawnAll=async()=>{for(const k in D)if(!veh(k))await spawn(k).catch(e=>console.warn('[veh]',k,e));V.ready=true};
// ---------- entrar / sair ----------
const SAVE={};
function enter(v){
  if(V.cur||PH.dead)return;V.cur=v;V.cam=V.cam||0;
  SAVE.fist=!!(window.FIST&&FIST.on);
  W.trig=false;W.aim=false;if(window.FIST){FIST.t=-1;FIST.done=true}
  v.occ=true;V.orb=0;V.lastYaw=P.yaw;ui('');
  try{feed('ENTROU: '+v.d.n)}catch(e){}}
function exit(quiet){
  const v=V.cur;if(!v)return;V.cur=null;v.occ=false;
  // sai pela esquerda; se o lado estiver bloqueado, tenta a direita
  const rx=Math.cos(v.yaw),rz=-Math.sin(v.yaw),off=v.w*.5+.9;let ok=false;
  for(const sg of[-1,1]){const x=v.x+rx*off*sg,z=v.z+rz*off*sg,g=gnd(x,z);if(g>-.4){P.pos.set(x,0,z);P.y=g;ok=true;break}}
  if(!ok){P.pos.set(v.x,0,v.z);P.y=v.y}
  if(mp()){v.sp=0;v.vx=v.vz=0;setOwn(v.k,null);NET.send({t:'vx',k:v.k,s:V.nst[v.k]=getSt(v)})}
  P.vel.set(0,0,0);P.vy=0;P.onGround=true;P.yaw=P.camYaw=v.yaw;P.pitch=P.camPitch=0;
  gun.visible=true;if(typeof pkPivot!=='undefined')pkPivot.visible=!(window.FIST&&FIST.on);
  if(window.FIST)FIST.cd=.4;if(typeof pkAmmo==='function')pkAmmo();
  if(!quiet)try{feed(window.FIST&&FIST.on?'PUNHOS':(PK&&PK.d?PK.d.n+' EQUIPADA':''))}catch(e){}}
V.exit=exit;
function near(){let b=null,bd=4.2;for(const v of V.list){if(V.own[v.k])continue;const d=Math.hypot(v.x-P.pos.x,v.z-P.pos.z)-v.l*.25;if(d<bd){bd=d;b=v}}return b}
function toggle(){if(V.cur){exit();return true}const v=near();if(v){ask(v);return true}return false}
V.toggle=toggle;V.near=near; // usados pelos botões de toque (touch-extras.js)
addEventListener('keydown',e=>{
  if(typeof active==='undefined'||!active||GS.mode!=='play')return;
  if(e.code==='KeyG'&&!e.repeat&&toggle()){e.stopImmediatePropagation();e.preventDefault();return}
  if(!V.cur)return;
  if(e.code==='KeyV'&&!e.repeat)V.cam^=1;
  if(/^(Digit[1-9]|Numpad[1-9]|KeyR|KeyF|KeyQ|KeyE|KeyC|KeyB|KeyX)$/.test(e.code)){e.stopImmediatePropagation()}},true);
{const _u=useAct;useAct=function(){if(toggle())return;_u()}}
// bloqueios enquanto dirige
{const _s=shoot;shoot=function(){if(V.cur)return;return _s.apply(this,arguments)}}
{const _r=reload;reload=function(){if(V.cur)return;return _r.apply(this,arguments)}}
if(typeof fistPunch==='function'){const _p=fistPunch;window.fistPunch=fistPunch=function(){if(V.cur)return;return _p.apply(this,arguments)}}
if(typeof fistSet==='function'){const _f=fistSet;window.fistSet=fistSet=function(on){if(V.cur)return;return _f.apply(this,arguments)}}
// ---------- física ----------
const _upd=update;
update=function(dt){
  if(!V.cur){_upd(dt);return}
  const v=V.cur,d=v.d;
  let th=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
  let sd=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
  const br=!!(keys.Space||input.jump);th=cl(th,-1,1);sd=cl(sd,-1,1);
  // o jogador fica parado enquanto o resto do update (armas, saúde, sons) segue normal
  const sv=[keys.KeyW,keys.KeyS,keys.KeyA,keys.KeyD,keys.ArrowUp,keys.ArrowDown,keys.ArrowLeft,keys.ArrowRight,keys.Space,joy.x,joy.y,input.jump,input.sprint,joy.run];
  keys.KeyW=keys.KeyS=keys.KeyA=keys.KeyD=keys.ArrowUp=keys.ArrowDown=keys.ArrowLeft=keys.ArrowRight=keys.Space=false;joy.x=joy.y=0;input.jump=false;input.sprint=false;joy.run=false;
  _upd(dt);
  keys.KeyW=sv[0];keys.KeyS=sv[1];keys.KeyA=sv[2];keys.KeyD=sv[3];keys.ArrowUp=sv[4];keys.ArrowDown=sv[5];keys.ArrowLeft=sv[6];keys.ArrowRight=sv[7];keys.Space=sv[8];joy.x=sv[9];joy.y=sv[10];input.jump=false;input.sprint=sv[12];joy.run=sv[13];
  drive(v,dt,th,sd,br);
  P.pos.x=v.x;P.pos.z=v.z;P.y=v.y;P.vel.set(0,0,0);P.vy=0;P.onGround=true;
  W.trig=false;W.aim=false};
function hitSolids(v,x,z,r){
  let hit=false;const q=spatialQuery(spatialSolids,x-r,x+r,z-r,z+r);
  for(const b of q){
    if(b.fy!==undefined&&Math.abs(v.y-b.fy)>1.7)continue;
    if(b.maxY!==undefined&&b.maxY<v.y+.25)continue;
    const cx=cl(x,b.minX,b.maxX),cz=cl(z,b.minZ,b.maxZ),dx=x-cx,dz=z-cz,dd=Math.hypot(dx,dz);
    if(dd<r){const p=dd>1e-4?(r-dd):r;if(dd>1e-4){v.x+=dx/dd*p;v.z+=dz/dd*p}else v.x+=r;hit=true}}
  return hit}
const GRAV=14;
function drive(v,dt,th,sd,br){
  const d=v.d,cy=Math.cos(v.yaw),sy=Math.sin(v.yaw);
  const fx=-sy,fz=-cy,rx=cy,rz=-sy;
  let vl=v.vx*fx+v.vz*fz,vt=v.vx*rx+v.vz*rz;
  const air=v.air>.12;
  if(!air){
    if(th>0)vl+=(vl<-1?d.ac*2.4:d.ac*Math.max(0,1-vl/d.mx))*th*dt;
    else if(th<0)vl-=(vl>1?d.ac*2.8:d.ac*.75*Math.max(0,1+vl/(d.mx*.3)))*-th*dt;
    else vl-=Math.sign(vl)*Math.min(Math.abs(vl),(1.6+Math.abs(vl)*.10)*dt);
    if(br)vl-=Math.sign(vl)*Math.min(Math.abs(vl),20*dt);
    vl-=Math.sign(vl)*vl*vl*.0018*dt;
    vl-=9.8*Math.sin(v.pit)*dt;
    vt+=9.8*Math.sin(v.rol)*dt*.6;
    const grip=br?1.6:(7+Math.min(6,Math.abs(vl)*.15));
    vt*=Math.exp(-grip*dt)}
  vl=cl(vl,-d.mx*.3,d.mx);
  const lim=d.tr/(1+Math.abs(vl)*.07);
  v.st+=(sd*lim-v.st)*(1-Math.exp(-dt*6));
  const yr=air?0:(vl/Math.max(2,v.wbase))*Math.tan(v.st);
  v.yaw=(v.yaw-yr*dt)%TAU;
  const cy2=Math.cos(v.yaw),sy2=Math.sin(v.yaw),fx2=-sy2,fz2=-cy2;
  v.vx=fx2*vl+cy2*vt;v.vz=fz2*vl-sy2*vt;
  const ox=v.x,oz=v.z;v.x+=v.vx*dt;v.z+=v.vz*dt;
  const r=v.w*.5,hl=Math.max(0,v.l*.5-r);let crash=false;
  for(const t of[-hl,0,hl])if(hitSolids(v,v.x+fx2*t,v.z+fz2*t,r))crash=true;
  const g0=gnd(v.x+fx2*hl,v.z+fz2*hl,v.y),g1=gnd(v.x-fx2*hl,v.z-fz2*hl,v.y);
  if(g0<-.45||g1<-.45){v.x=ox;v.z=oz;v.vx*=-.2;v.vz*=-.2;crash=true}
  if(crash){const s0=Math.hypot(v.vx,v.vz);v.vx*=.6;v.vz*=.6;
    if(s0>6&&!v.cd){try{nz(.2,.7,500,.6,3,.2);tn(90,40,.12,.5)}catch(e){}v.cd=.35;try{if(s0>14)hurt(Math.round((s0-12)*.9))}catch(e){}}}
  if(v.cd>0)v.cd-=dt;
  v.sp=v.vx*fx2+v.vz*fz2;
  let sum=0,fS=0,fN=0,bS=0,bN=0,lS=0,lN=0,rS=0,rN=0;
  for(const w of v.wh){
    const wx=v.x+w.x*cy2+w.z*sy2,wz=v.z-w.x*sy2+w.z*cy2,gh=gnd(wx,wz,v.y+1);w.gh=gh;sum+=gh;
    if(w.z<0){fS+=gh;fN++}else{bS+=gh;bN++}if(w.x<0){lS+=gh;lN++}else{rS+=gh;rN++}}
  const ty=sum/v.wh.length;
  const tp=Math.atan2((fS/(fN||1))-(bS/(bN||1)),Math.max(2,v.wbase)),trl=Math.atan2((rS/(rN||1))-(lS/(lN||1)),Math.max(1,v.track));
  v.vy-=GRAV*dt;v.y+=v.vy*dt;
  if(v.y<=ty){v.vy=cl((ty-v.yp)/Math.max(dt,1e-3),-14,14);v.y=ty;v.air=0;
    v.pit+=(tp-v.pit)*(1-Math.exp(-dt*22));v.rol+=(trl-v.rol)*(1-Math.exp(-dt*22))}
  else v.air+=dt;
  v.yp=ty;v.pit=cl(v.pit,-.6,.6);v.rol=cl(v.rol,-.45,.45);
  for(const w of v.wh){
    const want=cl(w.gh-(v.y+(-w.z)*Math.sin(v.pit)+w.x*Math.sin(v.rol)),-.18,.2);
    w.dy+=(want-w.dy)*(1-Math.exp(-dt*18));w.spin-=v.sp*dt/Math.max(.2,w.r);w.spin%=TAU}
  apply(v);
  if(window.ZOM&&Math.abs(v.sp)>3.5&&typeof ZOM.kill==='function'){
    const cx=v.x+fx2*v.l*.1,cz=v.z+fz2*v.l*.1,rr=v.l*.5+.4;
    for(const e of ZOM.list){if(e.dead)continue;const dx=e.x-cx,dz=e.z-cz;if(dx*dx+dz*dz>rr*rr)continue;
      const lx=dx*fx2+dz*fz2,ly=dx*cy2-dz*sy2;if(Math.abs(lx)<v.l*.5+.2&&Math.abs(ly)<v.w*.5+.35){if(mp()&&!NET.host){const n=performance.now();if(e.zvT>n)continue;e.zvT=n+700;NET.send({t:'zv',i:e.id,dx:+fx2.toFixed(3),dz:+fz2.toFixed(3)})}else ZOM.kill(e,{x:fx2,z:fz2});v.vx*=.94;v.vz*=.94;try{nz(.12,.8,260,.5,3,.1)}catch(e2){}}}}
  engine(v,th)}
// ---------- som do motor ----------
let EN=null;
function engine(v,th){
  try{const A=ac();if(!A)return;
    if(!EN){const o=A.createOscillator(),o2=A.createOscillator(),g=A.createGain(),f=A.createBiquadFilter();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=380;g.gain.value=0;
      o.connect(f);o2.connect(f);f.connect(g);g.connect(A.destination);o.start();o2.start();EN={o,o2,g,f}}
    const k=Math.abs(v.sp)/v.d.mx,vol=V.cur===v?(.05+.05*Math.abs(th)+.03*k):v===remV?(.05+.05*k)*Math.max(0,1-v.rd/70)**2:0;
    EN.o.frequency.value=38+k*95+Math.abs(th)*14;EN.o2.frequency.value=EN.o.frequency.value*.5;EN.f.frequency.value=260+k*520;
    EN.g.gain.value=vol*(typeof SV==='number'?SV:1)}catch(e){}}
// ---------- câmera, corpo escondido, aviso ----------
const hint=document.createElement('div');hint.style.cssText='position:fixed;left:0;right:0;bottom:34%;text-align:center;font:bold 14px Courier New,monospace;letter-spacing:2px;color:#e8e8e8;text-shadow:0 0 2px #000,0 0 5px #000,0 0 10px #000;pointer-events:none;z-index:4;display:none';document.body.appendChild(hint);
function ui(t){if(hint.textContent!==t){hint.textContent=t;hint.style.display=t?'block':'none'}}
const _cp=new THREE.Vector3(),_cq=new THREE.Vector3();
onFrame(dt=>{
  if(typeof active==='undefined'||!active||GS.mode!=='play'){if(EN)EN.g.gain.value=0;return}
  const v=V.cur;
  if(!v){if(remV)engine(remV,0);else if(EN)EN.g.gain.value=0;
    const n=near();ui(n&&!PH.dead?(isTouch?'':'G — ')+'ENTRAR ('+n.d.n+')':'');return}
  if(PH.dead){exit(true);return}
  ui(isTouch?'SAIR  ·  CÂMERA':'G — SAIR   ·   V — CÂMERA');
  gun.visible=false;if(typeof pkPivot!=='undefined')pkPivot.visible=false;
  if(FB.g)FB.g.visible=false;if(typeof FB_HELM!=='undefined')FB_HELM.visible=false;
  // órbita: o movimento do mouse gira a câmera em volta do carro e volta sozinho
  let dy=P.yaw-V.lastYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));V.orb=(V.orb||0)+dy;
  if(Math.abs(dy)<1e-4)V.orb*=Math.exp(-dt*1.6);V.orb=cl(V.orb,-2.6,2.6);
  const yaw=v.yaw+V.orb;P.yaw=P.camYaw=yaw;V.lastYaw=yaw;
  const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw);
  if(V.cam===0){
    const dist=v.l*.5+4.6+Math.abs(v.sp)*.05,hh=v.h+1.4-P.pitch*3;
    const cx=v.x+Math.sin(yaw)*dist,cz=v.z+Math.cos(yaw)*dist;
    const gy=gnd(cx,cz,v.y+3);const cy=Math.max(v.y+hh,gy+.7);
    camera.position.set(cx,cy,cz);camera.lookAt(v.x+fx*1.5,v.y+v.h*.7,v.z+fz*1.5);
  }else{ // capô/cabine
    const ex=v.x+fx*v.l*.05,ez=v.z+fz*v.l*.05;
    camera.position.set(ex,v.y+v.h*.82,ez);
    camera.rotation.order='YXZ';camera.rotation.set(P.camPitch*.6,yaw,0)}
  camera.updateMatrixWorld(true)});
// ---------- botões do painel de opções ----------
function bind(){
  for(const b of document.querySelectorAll('[data-veh]')){
    b.addEventListener('click',()=>{
      const k=b.dataset.veh;b.disabled=true;const t=b.textContent;b.textContent='...';
      spawn(k,false).then(v=>{if(v&&typeof feed==='function')feed(D[k].n+' NO MAPA');
        // teleporta o jogador para perto do veículo, para o teste ser rápido
        if(v&&typeof GS!=='undefined'){const ax=v.x-Math.cos(v.yaw)*(v.w*.5+2.2),az=v.z+Math.sin(v.yaw)*(v.w*.5+2.2);P.pos.set(ax,0,az);P.y=gnd(ax,az);P.vel.set(0,0,0);P.yaw=P.camYaw=v.yaw}
      }).catch(e=>console.warn('[veh]',e)).finally(()=>{b.disabled=false;b.textContent=t});
      const o=document.getElementById('opt');if(o&&o.classList)o.classList.remove('on')});}
  const all=document.getElementById('vehall');if(all)all.addEventListener('click',()=>{V.spawnAll()})}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',bind);else bind();
// spawn automático dos 6 veículos ao começar a partida (carrega os modelos aos poucos, em segundo plano)
let started=false;onFrame(()=>{if(started||typeof active==='undefined'||!active||GS.mode!=='play')return;started=true;setTimeout(()=>V.spawnAll(),2500)});
})();
