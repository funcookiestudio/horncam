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
  if(!MAP.room||MAP.room.nocad||CAD.g||typeof csGLB!=='function')return;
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
function cadSheet(bd,pts,off,L){ // lençol low poly que se ajusta ao corpo (malha de altura sobre a silhueta, caimento nas laterais), manchas de sangue no abdômen e no rosto, sino no tornozelo esquerdo
  const x0=bd.x,t0=bd.top,cs=.05,X0=x0-.42,Z0=bd.zf-.2,Z1=bd.zf-L-.05,nx=Math.round(.84/cs),nz=Math.ceil((Z0-Z1)/cs);
  const W=nx+1,hm=new Float32Array(W*(nz+1)).fill(-1);
  for(let i=0;i<pts.length;i+=3){const px=pts[i]+off[0],py=pts[i+1]+off[1],pz=pts[i+2]+off[2];
    const ix=Math.round((px-X0)/cs),iz=Math.round((Z0-pz)/cs);if(ix<0||ix>nx||iz<0||iz>nz)continue;const k=ix+iz*W;if(py>hm[k])hm[k]=py}
  const R=4,SL=.9,H=new Float32Array(W*(nz+1));let sd=7;const rnd=()=>((sd=(sd*1664525+1013904223)>>>0)/4294967296);
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){let h=t0+.02;
    for(let dj=-R;dj<=R;dj++)for(let di=-R;di<=R;di++){const ii=i+di,jj=j+dj;if(ii<0||ii>nx||jj<0||jj>nz)continue;const v=hm[ii+jj*W];if(v<0)continue;
      const y=v+.032-SL*Math.hypot(di,dj)*cs;if(y>h)h=y}
    h+=(rnd()-.5)*.007; // dobras leves
    if(i===0||i===nx)h=t0+.012+rnd()*.01;if(j===0)h=Math.min(h,t0+.03+rnd()*.02); // beiradas encostam na maca; a ponta dos pés cai
    H[i+j*W]=h}
  const pos=[],col=[],P=(i,j)=>[X0+i*cs,H[i+j*W],Z0-j*cs];
  const bl=[[x0+.02,bd.zf-.58*L,.12],[x0-.09,bd.zf-.5*L,.06],[x0+.1,bd.zf-.63*L,.05],[x0,bd.zf-.935*L,.1],[x0+.06,bd.zf-.9*L,.05]]; // abdômen (3 manchas) e rosto (2)
  const push=(a,b,c)=>{const cx=(a[0]+b[0]+c[0])/3,cz=(a[2]+b[2]+c[2])/3;let k=0;for(const q of bl){const d=Math.hypot(cx-q[0],cz-q[1]);if(d<q[2]*(.85+.3*((Math.sin(cx*97+cz*53)+1)/2)))k=Math.max(k,d<q[2]*.5?2:1)}
    const base=[.56,.58,.55],r=k===2?[.26,.03,.03]:k===1?[.38,.06,.06]:base,sh=.94+.06*Math.sin(cx*40+cz*31);
    for(const v of[a,b,c]){pos.push(...v);col.push(r[0]*sh,r[1]*sh,r[2]*sh)}};
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1);if((i+j)&1){push(a,c,b);push(b,c,d)}else{push(a,c,d);push(a,d,b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,side:THREE.DoubleSide,flatShading:true}));m.frustumCulled=false;bd.tg.add(m);
  const bell=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),new THREE.MeshStandardMaterial({color:0xc9a227,roughness:.35,metalness:.7}));
  bell.position.set(x0+.09,t0+.075,bd.zf-.15);bell.frustumCulled=false;bd.tg.add(bell);                       // sino (tornozelo esquerdo = +X da maca)
  const st=new THREE.Mesh(new THREE.BoxGeometry(.02,.02,.1),new THREE.MeshStandardMaterial({color:0xe8e0c8,roughness:.8}));st.position.set(x0+.09,t0+.07,bd.zf-.15);st.frustumCulled=false;bd.tg.add(st)}
function cadDrawers(){ // corpos nas gavetas do necrotério (MORG.bodies): deitados de costas, pés para a porta (+Z da maca)
  if(typeof MORG==='undefined'||typeof csGLB!=='function')return;
  for(const bd of MORG.bodies)csLoader().then(()=>csGLB(bd.f)).then(g=>{
    const o=g.scene;csFix(o);cadBuild(o);o.traverse(k=>{if(k.isMesh){k.castShadow=false;k.frustumCulled=false}});
    const b0=csBox(o),sc=1.66/(b0.max.y-b0.min.y);o.scale.setScalar(sc);o.position.y=-b0.min.y*sc;
    const h=new THREE.Group();h.add(o);h.rotation.set(-Math.PI/2,0,0);h.updateMatrixWorld(true);
    const bb=new THREE.Box3(),v=new THREE.Vector3(),pts=[];
    o.traverse(k=>{if(!k.isSkinnedMesh)return;k.skeleton.update();const n=k.geometry.attributes.position.count;
      for(let i=0;i<n;i++){k.boneTransform(i,v);v.applyMatrix4(k.matrixWorld);bb.expandByPoint(v);pts.push(v.x,v.y,v.z)}});
    const c=bb.getCenter(new THREE.Vector3());
    h.position.set(bd.x-c.x,bd.top-bb.min.y,bd.zf-bb.max.z);bd.tg.add(h);
    if(bd.sheet)cadSheet(bd,pts,[h.position.x,h.position.y,h.position.z],bb.max.z-bb.min.z)}).catch(e=>console.error('gaveta',e))}
cadInit();cadDrawers();
