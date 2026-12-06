// [HORNCAM] js/world/cadaver.js — cadáver na mesa de autópsia (só no mapa da sala): a KELLY deitada de costas, braços ao lado do corpo, sem roupas
// (peças de roupa viram pele clara, sem detalhes anatômicos: é low poly), pele pálida e cabelo liso castanho-escuro. Usa o mesmo GLB e a mesma recoloração dos personagens.
const CAD={g:null,skin:'#9a9893',hair:'#2e1d12'};
function cadAim(bone,child,dir){ // gira o osso até o segmento osso→filho apontar para dir (mundo)
  bone.updateWorldMatrix(true,true);
  const a=bone.getWorldPosition(new THREE.Vector3()),b=child.getWorldPosition(new THREE.Vector3()),cur=b.sub(a).normalize();
  const dq=new THREE.Quaternion().setFromUnitVectors(cur,dir.clone().normalize());
  const wq=bone.getWorldQuaternion(new THREE.Quaternion()),pq=bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.copy(pq.invert().multiply(dq).multiply(wq))}
function cadBuild(o){
  const get=n=>{let r=null;o.traverse(k=>{if(k.name===n)r=k});return r};
  // 1) braços ao lado do corpo (em pé: para baixo e levemente para fora)
  for(const s of ['L','R']){
    const up=get('bip_'+s+'_UpperArm'),fo=get('bip_'+s+'_Forearm'),ha=get('bip_'+s+'_Hand');if(!up||!fo||!ha)continue;
    const out=(s==='L'?1:-1)*.12;
    cadAim(up,fo,new THREE.Vector3(out,-1,0));o.updateMatrixWorld(true);
    cadAim(fo,ha,new THREE.Vector3(out*.6,-1,.04));o.updateMatrixWorld(true)}
  o.traverse(k=>{if(k.isMesh&&/^acc_(?!hair)|stetho|glasses/i.test(k.name))k.visible=false}); // sem acessórios (cinto, óculos…)
  // 2) pele: roupas viram pele (cor chapada, sem estampa); cabelo escuro
  cpApply(o,{pele:CAD.skin,cabelo:CAD.hair,camisa:CAD.skin,calca:CAD.skin,calcado:CAD.skin});
  const d=o.userData.cp;if(d)d.pairs.forEach(p=>{if(p.part>=2){const T=[1,3,5].map(k=>parseInt(CAD.skin.substr(k,2),16));d.cx.fillStyle='rgb('+T.join(',')+')';d.cx.fillRect(p.slot.c*16,p.slot.r*16,16,16)}});
  if(d)d.tex.needsUpdate=true}
function cadInit(){
  if(!MAP.room||CAD.g||typeof csGLB!=='function')return;
  csLoader().then(()=>csGLB('casual_Female_K')).then(g=>{
    const o=g.scene;csFix(o);cadBuild(o);
    o.traverse(k=>{if(k.isMesh){k.castShadow=false;k.frustumCulled=false}});
    // deitada de costas: o rosto (+Z) vira para cima e a cabeça fica no lado do ralo (+X da mesa)
    const h=new THREE.Group();h.add(o);
    const b0=csBox(o),H=b0.max.y-b0.min.y,sc=1.66/H;o.scale.setScalar(sc);o.position.y=-b0.min.y*sc;
    h.rotation.set(-Math.PI/2,0,0);
    const pv=new THREE.Group();pv.add(h);pv.rotation.y=Math.PI/2; // cabeça do lado oposto ao ralo
    pv.position.set(MAP.room.cx,0,MAP.room.cz);scene.add(pv);
    pv.updateMatrixWorld(true);
    // apoia as costas na bandeja de bronze (topo em y≈0,84) e centraliza no comprimento da mesa
    const bb=new THREE.Box3(),v=new THREE.Vector3();
    o.traverse(k=>{if(!k.isSkinnedMesh)return;k.skeleton.update();const n=k.geometry.attributes.position.count;
      for(let i=0;i<n;i+=2){k.boneTransform(i,v);v.applyMatrix4(k.matrixWorld);bb.expandByPoint(v)}}); // caixa real da malha já deformada pelo esqueleto
    const c=bb.getCenter(new THREE.Vector3());
    pv.position.x+=MAP.room.cx-c.x-.22; // deslocado para a cabeceira (parede das gavetas, -X)
    pv.position.z+=MAP.room.cz-c.z;pv.position.y+=.852-bb.min.y;pv.updateMatrixWorld(true);
    CAD.g=pv;CAD.bb=bb}).catch(e=>console.error('cadaver',e))}
cadInit();
