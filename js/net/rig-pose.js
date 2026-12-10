// [HORNCAM] js/net/rig-pose.js — braços por IK e mão girada para segurar a arma (usado pelo avatar remoto e pelo editor de pose)
const RS_V=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],RS_Q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()];
function rigBones(skin){const o={};skin.traverse(b=>{if(b.isBone)o[b.name.replace(/^.*_/,'').toLowerCase()+(/_L_/.test(b.name)?'L':/_R_/.test(b.name)?'R':'')]=b});
  return o.upperarmR&&o.forearmR&&o.handR&&o.upperarmL&&o.forearmL&&o.handL?o:null}
function rsRot(bone,from,to){
  const q=RS_Q[0].setFromUnitVectors(from,to);bone.getWorldQuaternion(RS_Q[1]);RS_Q[1].premultiply(q);
  bone.parent.getWorldQuaternion(RS_Q[2]).invert();bone.quaternion.copy(RS_Q[2].multiply(RS_Q[1]));bone.updateWorldMatrix(true,true)}
// torção extra do antebraço (rad) em torno do seu eixo: desfaz o "papel de bala" da malha
function rsTwist(fore,hand,ang){
  if(!ang)return;fore.getWorldPosition(RS_A);hand.getWorldPosition(RS_B);RS_B.sub(RS_A).normalize();
  RS_QT.setFromAxisAngle(RS_B,ang);fore.getWorldQuaternion(RS_QH).premultiply(RS_QT);fore.parent.getWorldQuaternion(RS_QG).invert();fore.quaternion.copy(RS_QG.multiply(RS_QH));fore.updateWorldMatrix(true,true)}
const RS_T=[null,null],RS_MISS=[0,0],RS_MV=new THREE.Vector3();
const RS_STRETCH=1.22; // o braço pode esticar até 22% para a mão nunca soltar da arma (giro rápido da câmera, arma longa): a escala só vale por quadro
function rsIK(top,mid,end,T,pole,bm,sw){
  if(top.userData.s0===undefined)top.userData.s0=top.scale.x;
  top.scale.setScalar(top.userData.s0);end.scale.setScalar(end.userData.h0===undefined?end.scale.x:end.userData.h0);top.updateWorldMatrix(true,true);
  {const a=top.getWorldPosition(RS_V[0]),b=mid.getWorldPosition(RS_V[1]),c=end.getWorldPosition(RS_V[2]),L=a.distanceTo(b)+b.distanceTo(c),dl=a.distanceTo(T),need=dl/((bm||.93)*L);
    if(end.userData.h0===undefined)end.userData.h0=end.scale.x;
    const st=need>1?Math.min(RS_STRETCH,need):1;
    if(st>1){top.scale.setScalar(top.userData.s0*st);end.scale.setScalar(end.userData.h0/st);top.updateWorldMatrix(true,true)} // a mão mantém o tamanho (só o braço estica)
    else end.scale.setScalar(end.userData.h0)}
  const S=top.getWorldPosition(RS_V[0]).clone(),E=mid.getWorldPosition(RS_V[1]).clone(),W=end.getWorldPosition(RS_V[2]).clone();
  const l1=S.distanceTo(E),l2=E.distanceTo(W),dv=T.clone().sub(S),dl=dv.length()||1e-3,d=Math.min(l1+l2-.002,(bm||.93)*(l1+l2),dl),dir=dv.divideScalar(dl);
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const pv=pole.clone().sub(S);pv.sub(dir.clone().multiplyScalar(pv.dot(dir))).normalize();if(sw)pv.applyAxisAngle(dir,sw);
  const nE=S.clone().add(dir.clone().multiplyScalar(a)).add(pv.multiplyScalar(h));
  rsRot(top,E.clone().sub(S).normalize(),nE.clone().sub(S).normalize());
  const E2=mid.getWorldPosition(RS_V[1]).clone(),W2=end.getWorldPosition(RS_V[2]).clone();
  rsRot(mid,W2.sub(E2).normalize(),T.clone().sub(E2).normalize())}
const RS_CURL={ax:'z',v:-1.0};
const RS_QH=new THREE.Quaternion(),RS_QG=new THREE.Quaternion(),RS_E=new THREE.Euler(),RS_QD=new THREE.Quaternion(),RS_QT=new THREE.Quaternion(),RS_A=new THREE.Vector3(),RS_B=new THREE.Vector3();
// mão girada em 3 eixos em relação à arma (base: dedos para a frente, -Z). O antebraço gira (torção) para acompanhar e o punho absorve o resto, como um braço de verdade.
function rsHand(h,fore,rg,rx,ry,rz,side,qx){
  rg.getWorldQuaternion(RS_QG);RS_E.set(rx,ry+side*Math.PI/2,rz,'YXZ');RS_QH.setFromEuler(RS_E);const Qh=RS_QG.multiply(RS_QH).clone();if(qx)Qh.premultiply(qx); // qx: giro extra em espaço do mundo (teste MW)
  // torção do antebraço: parte da rotação desejada que gira em torno do eixo cotovelo→punho
  h.getWorldQuaternion(RS_QD);RS_QD.invert().premultiply(Qh);          // delta = Qh * Qc^-1 (mundo)
  h.getWorldPosition(RS_A);fore.getWorldPosition(RS_B);RS_A.sub(RS_B).normalize();
  let th=2*Math.atan2(RS_QD.x*RS_A.x+RS_QD.y*RS_A.y+RS_QD.z*RS_A.z,RS_QD.w);th=Math.atan2(Math.sin(th),Math.cos(th));th=Math.max(-1.3,Math.min(1.3,th));
  RS_QT.setFromAxisAngle(RS_A,th);
  fore.getWorldQuaternion(RS_QH);RS_QH.premultiply(RS_QT);fore.parent.getWorldQuaternion(RS_QG).invert();fore.quaternion.copy(RS_QG.multiply(RS_QH));fore.updateWorldMatrix(true,true);
  h.parent.getWorldQuaternion(RS_QH).invert();h.quaternion.copy(RS_QH.multiply(Qh));h.updateWorldMatrix(true,true)}
// g: grupo do avatar (+X = direita, -Z = frente) · rg: grupo da arma (filho do ombro) · P: pose (pkPoseFor) · I: medidas da arma · T: tipo
const RS_VM={ax:1,cx:0}; // só o editor altera (proporção da tela escolhida); jogo e jogadores remotos ficam em ax=1
function rigHold(g,rg,bn,P,I,T,kick,rlp,fp){
  kick=kick||0;rlp=rlp||0;const long=T==='rifle'||T==='shotgun'||T==='sniper';
  if(!fp){rg.position.set(RS_VM.cx+(P.p[0]-RS_VM.cx)*RS_VM.ax,P.p[1],P.p[2]+.05*kick);rg.rotation.set(P.r[0]+.04*kick-.1*rlp,P.r[1],P.r[2]-.35*rlp)}
  g.updateMatrixWorld(true);if(fp)rg.updateMatrixWorld(true);
  // relógio levantado: fp.wo (PK_WATCH.ar) manda no braço esquerdo, misturado pela fração fp.w
  const wo=fp&&fp.wo&&fp.w>.001?fp.wo:null,wk=wo?Math.min(1,fp.w):0,mx=(a,b)=>a+(b-a)*wk;
  // ombros: deslocamento ajustável (P.sh = [Dx,Dy,Dz, Ex,Ey,Ez], metros no espaço do corpo; editor de pose)
  {const sh=P.sh;[[bn.upperarmR,0],[bn.upperarmL,3]].forEach(([b,o])=>{
    if(b.userData.p0===undefined)b.userData.p0=b.position.clone();
    b.position.copy(b.userData.p0);
    if(sh&&(sh[o]||sh[o+1]||sh[o+2])){b.updateWorldMatrix(true,false);const w0=b.getWorldPosition(RS_V[0]).clone(),z=g.localToWorld(RS_V[1].set(0,0,0)).clone();
      w0.add(g.localToWorld(RS_V[1].set(sh[o],sh[o+1],sh[o+2])).sub(z));b.position.copy(b.parent.worldToLocal(w0));b.updateWorldMatrix(false,true)}})
    // relógio levantado: o ombro esquerdo vai para um ponto fixo do espaço da câmera (igual no editor e no jogo, não importa onde o corpo está)
    if(wo&&wo.sc&&wo.cam){const b=bn.upperarmL;b.updateWorldMatrix(true,false);const w0=b.getWorldPosition(RS_V[0]).clone(),w1=wo.cam.localToWorld(new THREE.Vector3(wo.sc[0]*(wo.ax||1),wo.sc[1],wo.sc[2]));w0.lerp(w1,wk);b.position.copy(b.parent.worldToLocal(w0));b.updateWorldMatrix(false,true)}}
  const gl=(x,y,z)=>rg.localToWorld(RS_V[3].set(x,y,z)).clone();
  const TR=gl(P.rh[0],.05+P.rh[1],P.rh[2]);
  let f;
  if(T==='pistol')f=[-.03,.025,.035];
  else if(I.len>.7||long)f=[0,Math.max(.02,I.muzzleY-.04),Math.min(-.12,I.muzzleZ*.45)];
  else f=[-.012,.05,I.muzzleZ*.25];
  let TL=gl(f[0]+P.lh[0],f[1]+P.lh[1],f[2]+P.lh[2]);
  if(fp&&fp.so){const z=rg.localToWorld(new THREE.Vector3()),o=v=>rg.localToWorld(v.clone()).sub(z);TR.add(o(fp.so[0]));TL.add(o(fp.so[1]))} // 1ª pessoa: pontos da pose + erro de alcance do editor (a mão fica onde ficava no editor, sempre alcançável)
  if(fp&&fp.dl)TL.add(fp.dl);if(fp&&fp.dr)TR.add(fp.dr); // teste MW: deslocamento extra das mãos
  if(fp){if(fp.tl&&fp.w>.001){let q=fp.tl;if(fp.fo){const k=1-Math.min(1,fp.tl.distanceTo(fp.fo)/.15);if(k>0)q=fp.tl.clone().addScaledVector(TL.clone().sub(fp.fo),k)} // perto do ponto parado: usa o ponto da pose gravada (alcançável)
    TL.lerp(q,fp.w)}}
  else if(rlp>.05)TL.lerp(rg.parent.localToWorld(RS_V[3].set(-.14,-.34,-.18)).clone(),rlp); // bolsa do colete no corpo (espaço do ombro), alcançável por qualquer personagem
  const pol=(sx,e)=>g.localToWorld(new THREE.Vector3(sx*e[0],e[1],e[2])),bm=P.rc[0];
  // relógio levantado (fp.wo = PK_WATCH.ar: cotovelo/asa/torção/mão do braço esquerdo): mistura com a pose da arma conforme fp.w
  const sw=P.sw||[0,0],ellv=P.ell,swL=wo?mx(sw[1],wo.sw):sw[1],twL=wo?mx(P.tw[1],wo.tw):P.tw[1];
  rsIK(bn.upperarmR,bn.forearmR,bn.handR,TR,pol(1,P.el),bm,-sw[0]);rsIK(bn.upperarmL,bn.forearmL,bn.handL,TL,(wo&&wo.ep&&wo.cam)?pol(-1,ellv).lerp(wo.cam.localToWorld(new THREE.Vector3(wo.ep[0]*(wo.ax||1),wo.ep[1],wo.ep[2])),wk):pol(-1,ellv),bm,swL);
  rsTwist(bn.forearmR,bn.handR,P.tw[0]);rsTwist(bn.forearmL,bn.handL,twL);
  RS_T[0]=TR;RS_T[1]=TL;
  RS_MISS[0]=bn.handR.getWorldPosition(RS_MV).distanceTo(TR);RS_MISS[1]=bn.handL.getWorldPosition(RS_MV).distanceTo(TL); // quanto cada mão ficou longe do ponto da pose (braço curto demais)
  if(P.rh[6]||(fp&&fp.qr))rsHand(bn.handR,bn.forearmR,rg,P.rh[3],P.rh[4],P.rh[5],1,fp&&fp.qr);
  if(wo&&wo.hr&&wo.hr[3]&&wk>.6)rsHand(bn.handL,bn.forearmL,rg,wo.hr[0],wo.hr[1],wo.hr[2],1);else if(P.lh[6]||(fp&&fp.ql))rsHand(bn.handL,bn.forearmL,rg,P.lh[3],P.lh[4],P.lh[5],1,fp&&fp.ql);
  // dedos: [polegar, demais] em rad (negativo fecha)
  [[bn.handR,P.dr,fp&&fp.cr],[bn.handL,P.dl,fp&&fp.cl]].forEach(([h,d,c])=>h.traverse(f2=>{if(f2===h||!f2.isBone||!/Finger/.test(f2.name))return;
    if(f2.userData.rb===undefined)f2.userData.rb=f2.rotation[RS_CURL.ax];
    const th=/Finger0/.test(f2.name);f2.rotation[RS_CURL.ax]=f2.userData.rb+(th?d[0]:d[1])+(c?(th?c[0]:c[1]):0)}))}

// Capacete com a câmera no ombro direito (o mesmo da 1ª pessoa e dos outros jogadores): preso ao OSSO da cabeça do modelo 3D, então acompanha cada movimento dela.
// Cria em metros para um adulto de 1,78 m (frente = -Z, câmera na lateral esquerda); helmAttach põe o capacete na cabeça do personagem e prende no osso.
// posição da câmera do capacete em relação ao centro do capacete (metros; X<0 = esquerda, Z<0 = frente); ajustada no editor de pose (localStorage 'iod_helm')
const PK_HELM=[.1777,-.0623,.0031];try{const h=JSON.parse(localStorage.getItem('iod_helm')||'null');if(Array.isArray(h)&&h.length===3&&h.every(Number.isFinite))for(let i=0;i<3;i++)PK_HELM[i]=Math.max(-.5,Math.min(.5,h[i]))}catch(e){}
function helmUpdate(g){const u=g.userData,x=PK_HELM[0],y=PK_HELM[1],z=PK_HELM[2],sg=x<0?-1:1,w=Math.max(.02,Math.abs(x)-.1);
  u.arm.scale.x=w/.14;u.arm.position.set(sg*(.1+w/2),y,z+.02);u.cam.position.set(x,y,z);u.gl.position.set(x,y,z-.0256)}
function mkHelmet(){
  const g=new THREE.Group(),hm=new THREE.MeshStandardMaterial({color:0x1d201a,roughness:.75,metalness:.1}),gy=new THREE.MeshStandardMaterial({color:0x2c2e30,roughness:.6,metalness:.3}),lens=new THREE.MeshBasicMaterial({color:0x0b1418});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),hm);dome.scale.set(.125,.105,.14);dome.position.set(0,.025,0);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.118,.126,.03,20),hm);rim.position.set(0,-.045,-.005);rim.scale.z=1.1;
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.14,.025,.04),gy);
  const cam=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.05),gy);
  const gl=new THREE.Mesh(new THREE.CircleGeometry(.011,10),lens);gl.rotation.y=Math.PI;g.userData.arm=arm;g.userData.cam=cam;g.userData.gl=gl;helmUpdate(g);
  g.add(dome,rim,arm,cam,gl);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false}});return g}
const RS_HP=new THREE.Vector3(),RS_HQ=new THREE.Quaternion();
function helmAttach(hm,head,root,hs){
  root.updateMatrixWorld(true);head.getWorldPosition(RS_HP);root.getWorldQuaternion(RS_HQ);
  if(hm.parent)hm.parent.remove(hm);
  hm.position.copy(RS_HP);hm.position.y+=.11*hs;hm.quaternion.copy(RS_HQ);hm.scale.setScalar(hs);hm.updateMatrixWorld(true);
  head.attach(hm)}
