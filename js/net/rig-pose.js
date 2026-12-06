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
const RS_MISS=[0,0],RS_MV=new THREE.Vector3();
function rsIK(top,mid,end,T,pole,bm,sw){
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
function rsHand(h,fore,rg,rx,ry,rz,side){
  rg.getWorldQuaternion(RS_QG);RS_E.set(rx,ry+side*Math.PI/2,rz,'YXZ');RS_QH.setFromEuler(RS_E);const Qh=RS_QG.multiply(RS_QH).clone();
  // torção do antebraço: parte da rotação desejada que gira em torno do eixo cotovelo→punho
  h.getWorldQuaternion(RS_QD);RS_QD.invert().premultiply(Qh);          // delta = Qh * Qc^-1 (mundo)
  h.getWorldPosition(RS_A);fore.getWorldPosition(RS_B);RS_A.sub(RS_B).normalize();
  let th=2*Math.atan2(RS_QD.x*RS_A.x+RS_QD.y*RS_A.y+RS_QD.z*RS_A.z,RS_QD.w);th=Math.atan2(Math.sin(th),Math.cos(th));th=Math.max(-1.3,Math.min(1.3,th));
  RS_QT.setFromAxisAngle(RS_A,th);
  fore.getWorldQuaternion(RS_QH);RS_QH.premultiply(RS_QT);fore.parent.getWorldQuaternion(RS_QG).invert();fore.quaternion.copy(RS_QG.multiply(RS_QH));fore.updateWorldMatrix(true,true);
  h.parent.getWorldQuaternion(RS_QH).invert();h.quaternion.copy(RS_QH.multiply(Qh));h.updateWorldMatrix(true,true)}
// g: grupo do avatar (+X = direita, -Z = frente) · rg: grupo da arma (filho do ombro) · P: pose (pkPoseFor) · I: medidas da arma · T: tipo
function rigHold(g,rg,bn,P,I,T,kick,rlp,fp){
  kick=kick||0;rlp=rlp||0;const long=T==='rifle'||T==='shotgun'||T==='sniper';
  if(!fp){rg.position.set(P.p[0],P.p[1],P.p[2]+.05*kick);rg.rotation.set(P.r[0]+.04*kick-.1*rlp,P.r[1],P.r[2]-.35*rlp)}
  g.updateMatrixWorld(true);if(fp)rg.updateMatrixWorld(true);
  const gl=(x,y,z)=>rg.localToWorld(RS_V[3].set(x,y,z)).clone();
  const TR=gl(P.rh[0],.05+P.rh[1],P.rh[2]);
  let f;
  if(T==='pistol')f=[-.03,.025,.035];
  else if(I.len>.7||long)f=[0,Math.max(.02,I.muzzleY-.04),Math.min(-.12,I.muzzleZ*.45)];
  else f=[-.012,.05,I.muzzleZ*.25];
  let TL=gl(f[0]+P.lh[0],f[1]+P.lh[1],f[2]+P.lh[2]);
  if(fp){if(fp.tl&&fp.w>.001)TL.lerp(fp.tl,fp.w)}
  else if(rlp>.05)TL.lerp(gl(0,-.32,.12),rlp);
  const pol=(sx,e)=>g.localToWorld(new THREE.Vector3(sx*e[0],e[1],e[2])),bm=P.rc[0];
  const sw=P.sw||[0,0];rsIK(bn.upperarmR,bn.forearmR,bn.handR,TR,pol(1,P.el),bm,-sw[0]);rsIK(bn.upperarmL,bn.forearmL,bn.handL,TL,pol(-1,P.ell),bm,sw[1]);
  rsTwist(bn.forearmR,bn.handR,P.tw[0]);rsTwist(bn.forearmL,bn.handL,P.tw[1]);
  RS_MISS[0]=bn.handR.getWorldPosition(RS_MV).distanceTo(TR);RS_MISS[1]=bn.handL.getWorldPosition(RS_MV).distanceTo(TL); // quanto cada mão ficou longe do ponto da pose (braço curto demais)
  if(P.rh[6])rsHand(bn.handR,bn.forearmR,rg,P.rh[3],P.rh[4],P.rh[5],1);
  if(P.lh[6])rsHand(bn.handL,bn.forearmL,rg,P.lh[3],P.lh[4],P.lh[5],1);
  // dedos: [polegar, demais] em rad (negativo fecha)
  [[bn.handR,P.dr],[bn.handL,P.dl]].forEach(([h,d])=>h.traverse(f2=>{if(f2===h||!f2.isBone||!/Finger/.test(f2.name))return;
    if(f2.userData.rb===undefined)f2.userData.rb=f2.rotation[RS_CURL.ax];
    f2.rotation[RS_CURL.ax]=f2.userData.rb+(/Finger0/.test(f2.name)?d[0]:d[1])}))}
