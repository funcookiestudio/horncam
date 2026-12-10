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
