// [HORNCAM] js/player/watch-model.js — modelo 3D do smartwatch (pulseira NATO + caixa + visor), compartilhado pelo jogo (smartwatch.js) e pelo editor de pose (pose.html).
// watchModelBuild(fa,hd,tex,medeRaio): cria o grupo preso ao antebraço fa (osso) em direção à mão hd; medeRaio(g,pos) devolve o raio do pulso em metros (ou nada = padrão).
function watchModelBuild(fa,hd,tex,medeRaio){
  fa.updateWorldMatrix(true,false);const ws=new THREE.Vector3();fa.getWorldScale(ws);
  const v=hd.position.clone(),len=v.length(),a=v.clone().normalize(),g=new THREE.Group();
  g.scale.setScalar(1.7/(ws.x||1)); // volta para metros e deixa 1,7x maior (legível em tela pequena)
  g.position.copy(v.clone().multiplyScalar(.82));
  g.userData.q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),a);g.userData.a=a;
  const mk=(geo,col,o)=>new THREE.Mesh(geo,new THREE.MeshLambertMaterial(Object.assign({color:col},o||{})));
  const Rw=(medeRaio&&medeRaio(g,g.position))||.0446,sr=(Rw+.0015)/1.7; // raio da pulseira: pele + 1,8 mm (sem entrar no braço, sem folga)
  const strap=mk(new THREE.CylinderGeometry(sr,sr,.028,14,1,true),0x1c1e20,{side:THREE.DoubleSide});g.add(strap);
  for(const y of[-.007,.007]){const s=mk(new THREE.CylinderGeometry(sr*1.006,sr*1.006,.0045,14,1,true),0x8a8a7e,{side:THREE.DoubleSide});s.position.y=y;g.add(s)}
  const cs=mk(new THREE.CylinderGeometry(.0225,.0225,.012,16),0x6c727a);cs.rotation.x=Math.PI/2;cs.position.set(0,0,sr+.0065);g.add(cs);
  const bz=mk(new THREE.CylinderGeometry(.0205,.0205,.0135,16),0x15171a);bz.rotation.x=Math.PI/2;bz.position.set(0,0,sr+.0067);g.add(bz);
  const face=new THREE.Mesh(new THREE.CircleGeometry(.0185,24),new THREE.MeshBasicMaterial({map:tex||null,color:tex?0xffffff:0x0a2a1a,toneMapped:false}));face.position.set(0,0,sr+.0137);g.add(face);
  const cr=mk(new THREE.BoxGeometry(.006,.006,.006),0x9aa0a8);cr.position.set(.0235,0,sr+.0065);g.add(cr);
  g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false}});
  return {g,face,len,Rw}}

// Inclina o relógio inteiro (em torno do centro do mostrador) para o mostrador olhar para a câmera: com o antebraço quase apontado para a frente o giro do antebraço sozinho não deixa o visor de frente
// M = {g,face}; cp = posição da câmera; w = 0..1 (quanto do relógio está levantado). Usado igual pelo jogo e pelo editor.
const WT_MAX=.5; // inclinação máxima (rad ≈ 29°) do relógio em direção à câmera; mais que isso o relógio descola do pulso
const WT_N=new THREE.Vector3(),WT_T=new THREE.Vector3(),WT_X=new THREE.Vector3(),WT_X2=new THREE.Vector3(),WT_Q=new THREE.Quaternion(),WT_P=new THREE.Quaternion(),WT_I=new THREE.Quaternion();
function watchTilt(M,cp,w,maxA){
  const g=M.g;if(!g.userData.q0){g.userData.q0=g.quaternion.clone();g.userData.p0=g.position.clone()}
  g.quaternion.copy(g.userData.q0);g.position.copy(g.userData.p0);if(w<.01||!g.parent)return;
  g.parent.updateWorldMatrix(true,false);g.updateWorldMatrix(false,true);
  M.face.getWorldPosition(WT_X);WT_N.set(0,0,1).transformDirection(M.face.matrixWorld);WT_T.copy(cp).sub(WT_X).normalize();
  const ang=Math.acos(Math.max(-1,Math.min(1,WT_N.dot(WT_T))));if(ang<.002)return;
  const use=Math.min(ang,maxA||WT_MAX)*Math.min(1,w);WT_Q.setFromUnitVectors(WT_N,WT_T);WT_I.identity();WT_Q.copy(WT_I.slerp(WT_Q,use/ang));
  g.parent.getWorldQuaternion(WT_P);const loc=WT_P.clone().invert().multiply(WT_Q).multiply(WT_P);
  g.quaternion.premultiply(loc);g.updateWorldMatrix(false,true);
  M.face.getWorldPosition(WT_X2);g.position.add(g.parent.worldToLocal(WT_X.clone()).sub(g.parent.worldToLocal(WT_X2.clone())));g.updateWorldMatrix(false,true)}
