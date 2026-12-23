// [HORNCAM] js/world/trees-voxel.js — troncos de árvore DESTRUTÍVEIS (ilha), com o mesmo sistema de voxel das paredes e pilares dos galpões.
// As árvores seguem instanciadas (baratas). A que levar tiro (ou explosão) é convertida na hora:
//   · a instância some; no lugar entram o TRONCO em voxels (carvável, com a mesma escavação/estilhaços das paredes) e a COPA (malha própria);
//   · quando uma fatia do tronco some por completo, o tronco se parte: a parte de cima (copa + toco de cima) tomba para o lado do tiro e cai no chão;
//   · o tronco restante vira toco. A colisão do jogador e dos zumbis com a árvore inteira (caixa de 1,4 m) é removida quando ela cai.
// Multiplayer: a conversão e a queda são locais (cada jogador vê a árvore inteira até acertá-la); a sincronização vem depois.
(function(){
if(typeof ILHA==='undefined'||MAP.id!=='ilha'||typeof mkChunk==='undefined')return;
const V=THREE.Vector3,UPV=new V(0,1,0),VSZ=.12,BARK=0x2c231d; // mesma cor do tronco inteiro (troncos acinzentados do mapa, ~tr×.87): a casca não muda ao ser atingida
const SPEC=[{rt:.38,rb:.62,h:5.2},{rt:.32,rb:.55,h:4.2},{rt:.22,rb:.6,h:7.2}]; // 0 redonda · 1 pinheiro · 2 morta (cilindro do tronco, antes da escala)
const TR=()=>ILHA.trees;
const rad=(t,u)=>{const s=SPEC[t.type];return(s.rb+(s.rt-s.rb)*u)*(t.sx+t.sz)/2};
const crownGeo=t=>t.type===1?TR().pineC:t.type===2?TR().deadC:TR().roundC;
const falling=[];
const LOGM=new THREE.MeshStandardMaterial({color:BARK,roughness:1,flatShading:true});
// pré-aquece os programas de shader do tronco, da copa e do tronco caído (a 1ª árvore atingida compilava na hora e travava)
setTimeout(()=>{try{const g=new THREE.BoxGeometry(.01,.01,.01);g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(72).fill(1),3));
  const ms=[VM[decMat('m',BARK)],new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}),LOGM];
  for(const m of ms){const o=new THREE.Mesh(g,m);o.position.set(0,-500,0);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);o.userData.warm=1}
  renderer.compile(scene,camera)}catch(e){}},3500);
// ---- conversão: instância → tronco em voxels + copa ----
function convert(t){
  if(t.ch)return t.ch;
  const s=SPEC[t.type],H=s.h*t.sy,R0=rad(t,0)+.03;
  const c=mkChunk(new V(t.x-R0,t.y,t.z-R0),new V(t.x+R0,t.y+H,t.z+R0),'conc',decMat('m',BARK),VSZ);
  c.free=true;c.hard=.45;c.dcode=BARK+2;c.tree=t;c.frk=2.2; // faces recém-expostas (miolo) bem mais claras
  voxAlloc(c);
  {const nx=c.n[0],ny=c.n[1],nz=c.n[2],vs=c.vs,a=c.a;
   for(let iy=0;iy<ny;iy++){const r=rad(t,(iy+.5)/ny)+.02;
     for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const dx=c.min.x+(ix+.5)*vs-t.x,dz=c.min.z+(iz+.5)*vs-t.z;if(dx*dx+dz*dz>r*r)a[(iy*nz+iz)*nx+ix]=0}}}
  // tronco redondo: os vértices da casca vão para o círculo e a luz usa a normal radial; o miolo escavado segue em voxel
  c.shape=(P,N)=>{const h=c.n[1]*c.vs;for(let i=0;i<P.length;i+=3){const dx=P[i]-t.x,dz=P[i+2]-t.z,d=Math.hypot(dx,dz),r=rad(t,(P[i+1]-c.min.y)/h)+.02;
    if(d<1e-4||Math.abs(d-r)>c.vs*.75)continue;P[i]=t.x+dx/d*r;P[i+2]=t.z+dz/d*r;if(!N[i+1]){N[i]=dx/d;N[i+2]=dz/d}}};
  rebuild(c);
  spatialInsert(spatialVoxels,c,c.min.x,c.max.x,c.min.z,c.max.z);
  // a instância some; a copa passa a ser uma malha própria no mesmo lugar
  t.im.setMatrixAt(t.i,INST_ZERO);t.im.instanceMatrix.needsUpdate=true;
  const cm=new THREE.Mesh(crownGeo(t),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,color:t.cc}));
  const grp=new THREE.Group();grp.position.set(t.x,t.y,t.z);
  cm.quaternion.setFromEuler(new THREE.Euler(t.tx,t.yaw,t.tz));cm.scale.set(t.sx,t.sy,t.sz);cm.receiveShadow=true;cm.castShadow=true;
  grp.add(cm);scene.add(grp);t.cm=cm;t.grp=grp;t.ch=c;return c}
// ---- teste de raio contra troncos ainda inteiros (instâncias não estão na lista de acertos) ----
// Converter um tronco em voxels custa caro (travava ao atirar em rajada e até ao passar perto de uma árvore). Agora o tronco inteiro responde como um cilindro
// (acerto barato: faísca e fumaça) e só vira voxel com bala, perto do jogador, a partir do 2º acerto (1º se for escopeta ou arma de precisão), e no máximo uma árvore a cada 200 ms.
const CONV_R=isTouch?30:45,TOBJ=new THREE.Object3D();let convT=0;
function mayConvert(t){const n=performance.now();t.hits=(t.hits||0)+1;if(n<convT)return false;
  const k=typeof PK!=='undefined'&&PK.d?PK.d.t:'';if(t.hits<2&&k!=='shotgun'&&k!=='sniper')return false;
  if(Math.hypot(t.x-P.pos.x,t.z-P.pos.z)>CONV_R)return false;convT=n+200;return true}
const KEYS=new Set();
function hitTrees(o,d,L,objs,bullet){
  const grid=TR().grid;if(!grid)return null;let best=null,bt=null;
  const n=Math.max(1,Math.ceil(L/6));KEYS.clear();
  for(let i=0;i<=n;i++){const t=L*i/n;KEYS.add(Math.floor((o.x+d.x*t)/8)+','+Math.floor((o.z+d.z*t)/8))}
  const dx=d.x,dz=d.z,a=dx*dx+dz*dz;
  for(const k of KEYS){const A=grid.get(k);if(!A)continue;
    for(const t of A){if(t.ch)continue;
      const H=SPEC[t.type].h*t.sy,px=o.x-t.x,pz=o.z-t.z;
      let tt=a>1e-8?-(px*dx+pz*dz)/a:0;tt=Math.max(0,Math.min(L,tt));
      const qx=px+dx*tt,qz=pz+dz*tt,qy=o.y+d.y*tt-t.y;
      if(qy<-.1||qy>H)continue;
      if(qx*qx+qz*qz>Math.pow(rad(t,Math.min(1,Math.max(0,qy/H)))+.12,2))continue;
      // ponto de entrada no cilindro
      const r=rad(t,Math.min(1,Math.max(0,qy/H)))+.02,b=px*dx+pz*dz,cc=px*px+pz*pz-r*r,q=b*b-a*cc;if(cc<=0||q<0||a<1e-8)continue;
      const ti=(-b-Math.sqrt(q))/a;if(ti<0||ti>L||(best&&best.distance<=ti))continue;
      const y=o.y+d.y*ti;if(y<t.y-.1||y>t.y+H)continue;
      const p=new V(o.x+dx*ti,y,o.z+dz*ti);bt=t;best={distance:ti,point:p,object:TOBJ,face:{a:0,b:0,c:0,normal:new V((p.x-t.x)/r,0,(p.z-t.z)/r).normalize(),materialIndex:0},faceIndex:0}}}
  if(best&&bullet&&mayConvert(bt)){const c=convert(bt);if(c.mesh&&objs.indexOf(c.mesh)<0)objs.push(c.mesh);return null}
  return best}
{const _sr=spatialRaycast;spatialRaycast=function(rc,objs,rec){
  const th=TR()&&isFinite(rc.far)?hitTrees(rc.ray.origin,rc.ray.direction,Math.min(rc.far,90),objs,!!rc.bullet):null,hs=_sr(rc,objs,rec);
  if(th){let i=0;while(i<hs.length&&hs[i].distance<=th.distance)i++;hs.splice(i,0,th)}
  return hs}}
// ---- quebra: se alguma fatia do tronco ficou sem voxel, a parte de cima tomba ----
function sever(t){
  const c=t.ch;if(!c||t.fell||!c.a)return;
  const nx=c.n[0],ny=c.n[1],nzz=c.n[2],a=c.a,lay=nx*nzz;let ys=-1;
  for(let iy=0;iy<ny;iy++){let any=0;for(let i=iy*lay,e=i+lay;i<e;i++)if(a[i]){any=1;break}if(!any){ys=iy;break}}
  if(ys<0)return;
  t.fell=true;const vs=c.vs,H=SPEC[t.type].h*t.sy,cutH=Math.min(H,(ys+.5)*vs);
  a.fill(0,(ys+1)*lay);c.fr.fill(0,(ys+1)*lay);rebuild(c); // some a parte de cima do tronco; fica o toco
  const pv=new THREE.Group();pv.position.set(t.x,t.y+cutH,t.z);
  t.grp.remove(t.cm);t.cm.position.set(0,-cutH,0);pv.add(t.cm);
  if(H-cutH>.35){const s=SPEC[t.type],lg=new THREE.Mesh(new THREE.CylinderGeometry(rad(t,1),rad(t,cutH/H),H-cutH,10),LOGM);
    lg.position.set(0,(H-cutH)/2,0);lg.castShadow=true;pv.add(lg);t.lg=lg}
  scene.remove(t.grp);scene.add(pv);t.pv=pv;
  let dx=t.ld?t.ld[0]:Math.random()-.5,dz=t.ld?t.ld[1]:Math.random()-.5;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
  falling.push({t,pv,dx,dz,th:0,w:.12,cut:cutH,y0:t.y+cutH,age:0,hit:false});
  t.sd.minX=t.sd.maxX=t.sd.minZ=t.sd.maxZ=1e7; // a colisão da árvore inteira some (o toco continua sólido pelos voxels)
  tn(90,40,.5,.5,'sawtooth');nz(.5,.5,400,.6,2.5,.4)}
const AX=new V(),QQ=new THREE.Quaternion();
onFrame(dt=>{
  dt=Math.min(dt,.05);
  for(let i=falling.length-1;i>=0;i--){const f=falling[i];f.age+=dt;
    if(!f.hit){f.w+=dt*2.8*Math.sin(f.th+.3);f.th=Math.min(1.5,f.th+f.w*dt);
      AX.set(f.dz,0,-f.dx);QQ.setFromAxisAngle(AX,f.th);f.pv.quaternion.copy(QQ);
      const u=f.th/1.5;f.pv.position.y=f.y0-f.cut*u*u;
      if(f.th>=1.5){f.hit=true;f.age=0;const p=f.pv.position.clone().addScaledVector(new V(f.dx,0,f.dz),5);
        for(let k=0;k<5;k++)puff(p.clone().add(new V(R2(-2,2),R2(0,1.5),R2(-2,2))),UPV,R2(1.8,3.2),0xb4b09c,R2(2,3.4),.55,.2);
        nz(.9,1,150,.8,2,.9);tn(60,26,.5,.9);
        const dd=Math.hypot(P.pos.x-p.x,P.pos.z-p.z);if(dd<4&&typeof hurt==='function')hurt(35)}}
    else if(f.age>40){const k=Math.max(0,1-(f.age-40)/1.5);f.pv.scale.setScalar(k);if(k<=0){scene.remove(f.pv);f.pv.traverse(m=>{if(m.isMesh){m.material.dispose()}});falling.splice(i,1)}}}
  // explosões escavam sem passar pelo tiro: confere os troncos convertidos de vez em quando
  TRV.acc+=dt;if(TRV.acc>.4){TRV.acc=0;for(const t of TRV.list)if(!t.fell)sever(t)}});
const TRV={acc:0,list:[]};
{const _cv=convert;convert=function(t){const had=!!t.ch,c=_cv(t);if(!had)TRV.list.push(t);return c}}
// ---- ganchos: tiro e explosão ----
{const _d=dispatchHit;dispatchHit=function(h,dir){_d(h,dir);const c=h.object&&h.object.userData&&h.object.userData.chunk;if(c&&c.tree){c.tree.ld=[dir.x,dir.z];sever(c.tree)}}}
{const _b=decBlast;decBlast=function(pt,R,quiet){
  if(TR()&&TR().grid){const rr=R*3.7+1;for(let x=Math.floor((pt.x-rr)/8);x<=Math.floor((pt.x+rr)/8);x++)for(let z=Math.floor((pt.z-rr)/8);z<=Math.floor((pt.z+rr)/8);z++){const A=TR().grid.get(x+','+z);if(A)for(const t of A){if(!t.ch&&Math.hypot(t.x-pt.x,t.z-pt.z)<rr){const c=convert(t);t.ld=[t.x-pt.x,t.z-pt.z]}}}}
  _b(pt,R,quiet)}}
// multiplayer: o tiro de outro jogador chega como 'vi' (voxFx) na posição do impacto; a árvore ali ainda é instância, então converte antes de escavar (queda e dano ficam iguais nos dois lados)
{const _vf=voxFx;voxFx=function(pt,n,dir,cnt,br,seed,quiet,metal){
  try{const G=TR()&&TR().grid;if(G)for(let gx=Math.floor((pt.x-1.5)/8);gx<=Math.floor((pt.x+1.5)/8);gx++)for(let gz=Math.floor((pt.z-1.5)/8);gz<=Math.floor((pt.z+1.5)/8);gz++){const A=G.get(gx+','+gz);if(A)for(const t of A){if(t.ch)continue;
    const H=SPEC[t.type].h*t.sy,qy=pt.y-t.y;if(qy<-.2||qy>H+.2)continue;
    if(Math.hypot(pt.x-t.x,pt.z-t.z)<rad(t,Math.min(1,Math.max(0,qy/H)))+.35){t.ld=[dir.x,dir.z];convert(t)}}}}catch(e){}
  return _vf(pt,n,dir,cnt,br,seed,quiet,metal)}}
window.TREEV={convert,sever,falling,list:TRV.list};
})();
