// [HORNCAM] js/weapons/ballistics.js — balística: cada tiro é um projétil com velocidade de saída, arrasto, gravidade e tempo de voo.
// Substitui o tiro instantâneo (hit) de menu-sound.js. Dados por arma (pesquisa: velocidade de saída e alcance efetivo de cada cartucho):
//   v = velocidade de saída (m/s) · k = arrasto (1/m): a velocidade cai como v0·e^(−k·distância) · z = distância de mira (a luneta/mira cruza a trajetória aí, em m)
//   d = dano no corpo · e = alcance efetivo (m): depois dele o dano cai até 50% · hm = multiplicador de tiro na cabeça
(()=>{
const G=9.81,B={
  Glock17:{v:375,k:.0024,z:25,d:24,e:50},   M1911:{v:253,k:.0016,z:25,d:30,e:50},   Deagle:{v:440,k:.0013,z:50,d:48,e:80},
  LugerP08:{v:350,k:.0024,z:25,d:22,e:50},  Usp45:{v:290,k:.0016,z:25,d:28,e:45},
  Mp5K:{v:400,k:.0022,z:50,d:20,e:90},      Uzi:{v:400,k:.0022,z:50,d:19,e:80},      P90:{v:715,k:.0017,z:75,d:20,e:150},
  Kriss:{v:290,k:.0016,z:50,d:23,e:100},    Sten:{v:365,k:.0024,z:50,d:19,e:80},     PPHS:{v:488,k:.0019,z:50,d:22,e:100},
  AK47:{v:715,k:.0013,z:100,d:30,e:300},    M16A4:{v:900,k:.001,z:150,d:27,e:400},   G36:{v:870,k:.001,z:150,d:27,e:400},
  ScarH:{v:800,k:.0008,z:150,d:36,e:450},   Famas:{v:925,k:.001,z:150,d:26,e:350},   M1Garand:{v:853,k:.0007,z:150,d:42,e:500},
  Spas12:{v:400,k:.0065,z:25,d:11,e:35},    AA12:{v:400,k:.0065,z:25,d:10,e:35},
  M249:{v:915,k:.001,z:150,d:27,e:500},     M60:{v:853,k:.0008,z:150,d:33,e:600},    Minigun:{v:850,k:.0008,z:150,d:26,e:500},
  L115:{v:936,k:.0007,z:400,d:95,e:1500,hm:2.2}, Barrett:{v:853,k:.00055,z:300,d:110,e:1800,hm:2.2}, VSS:{v:290,k:.0012,z:150,d:40,e:400}};
const DEF={v:700,k:.0012,z:100,d:28,e:300};
function zeroAngle(b){ // ângulo de elevação para a trajetória cruzar a linha de mira em b.z (integra no plano vertical)
  let lo=0,hi=.06;
  for(let it=0;it<28;it++){const th=(lo+hi)/2;let x=0,y=0,vx=b.v*Math.cos(th),vy=b.v*Math.sin(th);const h=.002;
    for(let s=0;s<20000&&x<b.z;s++){const sp=Math.hypot(vx,vy);vy-=G*h;const f=Math.exp(-b.k*sp*h);vx*=f;vy*=f;x+=vx*h;y+=vy*h}
    if(y<0)lo=th;else hi=th}
  return(lo+hi)/2}
const spec=key=>{const b=B[key]||DEF;if(b.th===undefined)b.th=zeroAngle(b);return b};
window.BAL={B,spec};
const bullets=[],MAXB=90,brc=new THREE.Raycaster(),UP=new THREE.Vector3(0,1,0),ZZ=new THREE.Vector3(0,0,1);
const sg=new THREE.BoxGeometry(.03,.03,1),sm=new THREE.MeshBasicMaterial({color:0xffdc90,transparent:true,opacity:.85,depthWrite:false,fog:false,blending:THREE.AdditiveBlending});
const pool=[];for(let i=0;i<40;i++){const m=new THREE.Mesh(sg,sm);m.visible=false;m.frustumCulled=false;m.renderOrder=5;scene.add(m);pool.push(m)}
let count=0;BAL.n=()=>bullets.length;BAL.b=bullets;
window.hit=function(ox,oy){
  if(typeof PK==='undefined'||!PK.on||!PK.d)return;
  camera.updateMatrixWorld(true);const spr=(1-W.ads*.7)*.02*SGSP,d=PK.d,b=spec(d.k);
  brc.setFromCamera(ox===undefined?{x:(Math.random()-.5)*spr,y:(Math.random()-.5)*spr}:{x:ox,y:oy},camera);
  const dir=brc.ray.direction.clone().normalize(),right=new THREE.Vector3().crossVectors(dir,UP).normalize(),up=new THREE.Vector3().crossVectors(right,dir).normalize();
  dir.multiplyScalar(Math.cos(b.th)).addScaledVector(up,Math.sin(b.th)).normalize(); // elevação de mira
  if(bullets.length>=MAXB)bullets.shift();
  bullets.push({p:brc.ray.origin.clone().addScaledVector(dir,.4),v:dir.multiplyScalar(b.v),b,age:0,pen:0,o:brc.ray.origin.clone(),m:null,vis:(++count%2===0)&&b.v>330})};
const tg=[];
function dmgFor(bl){const dist=bl.p.distanceTo(bl.o),k=dist<=bl.b.e?1:Math.max(.5,1-.5*(dist-bl.b.e)/bl.b.e),sp=bl.v.length()/bl.b.v;
  return Math.max(1,Math.round(bl.b.d*k*Math.max(.55,Math.min(1,.55+.45*sp))))}
function impact(bl,h,dir){
  const bd=bl.pen<3?penBounds(h):null;
  window.BAL_DMG=dmgFor(bl);window.BAL_HM=bl.b.hm||2;
  dispatchHit(h,dir);window.BAL_DMG=0;
  if(!bd)return false;
  const P2=exitPoint(h.point,dir,bd);
  brc.set(P2.clone().addScaledVector(dir,.06),dir.clone().negate());brc.far=.25;
  const hx=spatialRaycast(brc,tg,false)[0];if(hx)dispatchHit(hx,dir.clone().negate());
  bl.p.copy(P2).addScaledVector(dir,.03);bl.v.multiplyScalar(.72);bl.pen++;return true}
function groundHit(p0,p1){ // terreno (ilha): o terreno não está na lista de acertos; confere a altura do chão
  const gf=MAP.id==='ilha'&&typeof ILHA!=='undefined'&&ILHA.rawGround;if(!gf)return null;
  const gy=gf(p1.x,p1.z,p1.y);if(!(p1.y<gy))return null;
  let a=0,c=1;for(let i=0;i<9;i++){const m=(a+c)/2,x=p0.x+(p1.x-p0.x)*m,y=p0.y+(p1.y-p0.y)*m,z=p0.z+(p1.z-p0.z)*m;if(y<gf(x,z,y))c=m;else a=m}
  return new THREE.Vector3(p0.x+(p1.x-p0.x)*c,p0.y+(p1.y-p0.y)*c,p0.z+(p1.z-p0.z)*c)}
const NV=new THREE.Vector3(0,1,0),T0=new THREE.Vector3(),T1=new THREE.Vector3(),T2=new THREE.Vector3(),SB=new THREE.Box3(),cand=[],tbx=[],BBC=new WeakMap();
// caixa de cada alvo no mundo (instanciados: união das instâncias, guardada; os demais: recalculada por quadro). null = sem caixa confiável (sempre testa)
function tBox(o){
  if(o.isSkinnedMesh||!o.geometry)return null;
  let c=BBC.get(o);if(!c){c={b:new THREE.Box3(),n:-1};BBC.set(o,c)}
  if(o.isInstancedMesh){
    if(c.n!==o.count){const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const m=new THREE.Matrix4(),t=new THREE.Box3(),u=new THREE.Box3();u.makeEmpty();
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);t.copy(g.boundingBox).applyMatrix4(m);u.union(t)}u.applyMatrix4(o.matrixWorld);c.b.copy(u);c.n=o.count}
    return c.b}
  const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingBox||g.boundingBox.isEmpty())return null;
  return c.b.copy(g.boundingBox).applyMatrix4(o.matrixWorld)}
onFrame(dt=>{
  if(!bullets.length){for(const m of pool)m.visible=false;return}
  dt=Math.min(dt,.05);tg.length=0;for(const o of hitMeshes)tg.push(o);if(typeof decorHit!=='undefined')for(const o of decorHit)tg.push(o);
  tbx.length=tg.length;for(let i=0;i<tg.length;i++)tbx[i]=tBox(tg[i]);
  let pi=0;
  for(let bi=bullets.length-1;bi>=0;bi--){const bl=bullets[bi];let dead=false;
    const sp0=bl.v.length(),n=Math.max(1,Math.ceil(sp0*dt/18)),h=dt/n;
    for(let s=0;s<n&&!dead;s++){
      T0.copy(bl.p);const p0=T0,sp=bl.v.length();bl.v.y-=G*h;bl.v.multiplyScalar(Math.exp(-bl.b.k*sp*h));
      T1.copy(p0).addScaledVector(bl.v,h);const p1=T1,L=T2.copy(p1).sub(p0).length();if(L<1e-6)continue;
      const dir=T2.divideScalar(L);
      // fase larga: só testa o raio contra objetos cuja caixa toca o trecho do voo (antes: TODOS os alvos, por bala, por quadro)
      SB.min.set(Math.min(p0.x,p1.x)-.08,Math.min(p0.y,p1.y)-.08,Math.min(p0.z,p1.z)-.08);SB.max.set(Math.max(p0.x,p1.x)+.08,Math.max(p0.y,p1.y)+.08,Math.max(p0.z,p1.z)+.08);
      cand.length=0;for(let ci=0;ci<tg.length;ci++){const bx=tbx[ci];if(bx===null||bx.intersectsBox(SB))cand.push(tg[ci])}
      brc.set(p0,dir);brc.far=L;const hh=cand.length?spatialRaycast(brc,cand,false)[0]:undefined;
      const gp=groundHit(p0,p1);
      if(hh&&(!gp||hh.distance<=gp.distanceTo(p0))){bl.p.copy(hh.point);BAL.last={o:hh.object.name||hh.object.type,ud:Object.keys(hh.object.userData||{}).join(','),d:+bl.p.distanceTo(bl.o).toFixed(1)};if(!impact(bl,hh,dir))dead=true;continue}
      if(gp){bl.p.copy(gp);BAL.last={ground:1,d:+bl.p.distanceTo(bl.o).toFixed(1)};const pp=[+gp.x.toFixed(3),+gp.y.toFixed(3),+gp.z.toFixed(3)];propFx(gp.clone(),NV.clone());NET.send({t:'pi',p:pp,n:[0,1,0]});dead=true;continue}
      bl.p.copy(p1)}
    bl.age+=dt;
    if(bl.v.length()<70||bl.age>12||bl.p.distanceTo(bl.o)>Math.min(5500,bl.b.e*5)||bl.p.y<-80)dead=true;
    if(dead){bullets.splice(bi,1);continue}
    if(bl.vis&&pi<pool.length){const m=pool[pi++],dist=bl.p.distanceTo(camera.position);
      if(dist<5){m.visible=false;pi--;continue}
      const len=Math.min(14,Math.max(1.6,bl.v.length()*.02)),w=1+dist*.0016;
      m.position.copy(bl.p).addScaledVector(bl.v.clone().normalize(),-len/2);m.quaternion.setFromUnitVectors(ZZ,bl.v.clone().normalize());m.scale.set(w,w,len);m.visible=true}}
  for(let i=pi;i<pool.length;i++)pool[i].visible=false});
})();
