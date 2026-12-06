// [HORNCAM] js/player/fp-body.js — corpo completo do personagem em primeira pessoa (como Call of Duty)
// O mesmo modelo que os outros jogadores veem, preso à câmera: tronco e pernas aparecem ao olhar para baixo, a cabeça fica no modelo (vista de dentro ela não aparece, só a sombra)
// e os braços usam o IK e as poses do editor (pose.html) para segurar a arma da mão. Só com armas do loadout (pack.js).
// A lanterna continua saindo da arma. Os braços de caixa antigos ficam escondidos enquanto o corpo está ativo.
const FB={g:null,w:null,mx:null,act:null,bn:null,head:null,sp0:null,sp1:null,f:null,busy:null,hh:1.55,hid:false,cz:0,fp:{tl:null,w:0}};
const FB_AX=new THREE.Vector3(),FB_Q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()],FB_V=new THREE.Vector3();
function fbLoad(f){
  if(FB.f===f||FB.busy===f||typeof CHARS==='undefined'||!CHARS.some(c=>c.f===f))return;FB.busy=f;
  csLoader().then(()=>csGLB(f)).then(gl=>{
    if(FB.busy!==f)return;FB.f=f;if(FB.g)scene.remove(FB.g);
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);cpApply(o,window.IOD_CUST||cpGet(f));
    o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true;m.receiveShadow=false}});
    const b=csBox(o),h=(b.max.y-b.min.y)||1,s=(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/h;
    const w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;w.rotation.y=Math.PI;
    const g=new THREE.Group();g.add(w);g.visible=false;scene.add(g);
    FB.g=g;FB.w=w;FB.bn=rigBones(w);FB.head=FB.sp0=FB.sp1=null;
    o.traverse(n=>{if(!n.isBone)return;if(/_Head$/.test(n.name))FB.head=n;else if(/_Spine$/.test(n.name))FB.sp0=n;else if(/_Spine1$/.test(n.name))FB.sp1=n});
    const mx=new THREE.AnimationMixer(o),F=re=>gl.animations.find(a=>re.test(a.name));
    const ci=F(/^idle_/)||gl.animations[0],cw=F(/basicWalk|slowWalk/i)||F(/jog/i)||ci,cr=F(/jog|running/i)||cw;
    FB.mx=mx;FB.act={i:mx.clipAction(ci),w:mx.clipAction(cw),r:mx.clipAction(cr)};
    for(const k in FB.act){FB.act[k].play();FB.act[k].weight=k==='i'?1:0}
    mx.update(0);g.updateMatrixWorld(true);if(FB.head)FB.hh=Math.max(.8,FB.head.getWorldPosition(FB_V).y);
    FB.warm=0;fbWarm()
  }).catch(e=>{console.warn('fp-body',e);FB.busy=null})}
// capacete na cabeça (calota + suporte da câmera no lado direito): a câmera do jogo fica na lateral dele
const FB_HELM=new THREE.Group();
{const hm=new THREE.MeshStandardMaterial({color:0x1d201a,roughness:.75,metalness:.1}),gy=new THREE.MeshStandardMaterial({color:0x2c2e30,roughness:.6,metalness:.3});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),hm);dome.scale.set(.125,.105,.14);dome.position.set(0,.025,.0);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.118,.126,.03,20),hm);rim.position.set(0,-.045,-.005);rim.scale.z=1.1;
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.03,.025,.07),gy);arm.position.set(.13,.0,-.03);
  const cam=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.05),gy);cam.position.set(.15,.0,-.06);
  FB_HELM.add(dome,rim,arm,cam);FB_HELM.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false}});FB_HELM.visible=false;scene.add(FB_HELM)}
const FB_HQ=new THREE.Quaternion(),FB_HE=new THREE.Euler();
// Pré-aquecimento: o programa de shader do corpo/capacete (MeshStandard com 15 luzes) só era compilado no 1º quadro da partida = trava na transição.
// Agora compila durante a tela de loadout (as duas variantes de luzes, como em shader-warmup.js) e sobe as texturas para a GPU.
function fbWarm(){
  if(!FB.g||FB.warm)return;FB.warm=1;
  setTimeout(()=>{try{
    camera.updateMatrixWorld(true);const on=fl.visible;
    renderer.compile(scene,camera);fl.visible=!on;renderer.compile(scene,camera);fl.visible=on;
    if(renderer.initTexture)FB.g.traverse(o=>{if(o.isMesh&&o.material&&o.material.map)renderer.initTexture(o.material.map)});
  }catch(e){console.warn('fbWarm',e)}},500)}
// carrega o corpo assim que o personagem é confirmado (tela de loadout), em vez de na 1ª tela da partida
{const _lo=loadoutOpen;loadoutOpen=function(){try{if(window.IOD_CHAR)fbLoad(window.IOD_CHAR)}catch(e){}return _lo.apply(this,arguments)}}
function fbBend(bone,ang){
  if(!bone||!ang)return;bone.getWorldQuaternion(FB_Q[0]);FB_Q[1].setFromAxisAngle(FB_AX,ang);FB_Q[0].premultiply(FB_Q[1]);
  bone.parent.getWorldQuaternion(FB_Q[2]).invert();bone.quaternion.copy(FB_Q[2].multiply(FB_Q[0]));bone.updateWorldMatrix(true,true)}
const FB_QQ=new THREE.Quaternion(),FB_E=new THREE.Euler(),FB_M=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()],FB_V3=new THREE.Vector3(),FB_V4=new THREE.Vector3();
const FB_PROC=()=>[rh,lh,upperArmBone,foreArmBone,elbowJoint];
onFrame(dt=>{
  const play=GS.mode==='play'&&active&&typeof pkHas==='function'&&pkHas();
  if(play&&window.IOD_CHAR)fbLoad(window.IOD_CHAR);
  const ok=!!(play&&FB.g&&FB.mx&&FB.bn&&PK.on&&PK.p&&PK.d&&!PH.dead);
  if(FB.g)FB.g.visible=ok;FB_HELM.visible=ok;
  if(!ok){if(FB.hid){FB.hid=false;FB_PROC().forEach(o=>o.visible=true);helm.visible=true}return}
  FB.hid=true;FB_PROC().forEach(o=>o.visible=false);helm.visible=false;
  const g=FB.g,sp=Math.hypot(P.vel.x,P.vel.z)*(P.onGround?1:0),wk=Math.min(1,sp/.6),rn=Math.max(0,Math.min(1,(sp-3)/2));
  FB.act.i.weight=1-wk;FB.act.w.weight=wk*(1-rn);FB.act.r.weight=wk*rn;
  FB.mx.update(dt*(sp>.6?Math.max(.6,Math.min(1.6,sp/2.4)):1));
  // altura: a cabeça fica um pouco abaixo da câmera (agachar encolhe o corpo)
  g.scale.y=Math.max(.55,Math.min(1.1,(P.eye-.12)/FB.hh));
  g.position.set(P.pos.x,P.y,P.pos.z);g.rotation.y=P.camYaw;g.updateMatrixWorld(true);
  // tronco acompanha a mira
  FB_AX.set(Math.cos(P.camYaw),0,-Math.sin(P.camYaw));
  const pit=Math.max(-1.3,Math.min(1.3,P.camPitch));fbBend(FB.sp0,pit*.45);fbBend(FB.sp1,pit*.35);
  g.updateMatrixWorld(true);
  // alinha: a cabeça (escondida) fica logo atrás da câmera, o peito aparece ao olhar para baixo
  if(FB.head){FB.head.getWorldPosition(FB_V);
    const bk=.1+.32*Math.max(0,-pit)/1.2; // olhando para baixo a cabeça recua e sai do campo de visão
    const sd=.15; // a câmera fica na lateral direita do capacete
    g.position.x+=camera.position.x+Math.sin(P.camYaw)*bk-Math.cos(P.camYaw)*sd-FB_V.x;g.position.z+=camera.position.z+Math.cos(P.camYaw)*bk+Math.sin(P.camYaw)*sd-FB_V.z;g.updateMatrixWorld(true)}
  if(FB.head){FB.head.getWorldPosition(FB_V);FB_HELM.position.set(FB_V.x,FB_V.y+.11*g.scale.y,FB_V.z);
    FB_HE.set(pit*.8,P.camYaw,0,'YXZ');FB_HELM.quaternion.setFromEuler(FB_HE);FB_HELM.scale.setScalar(1)}
  // braços por IK até a arma
  camera.updateMatrixWorld(true);
  const p=PK.p,I=p.info,T=PK.d.t,P0=pkPoseFor(PK.key,T,I),Pf=Object.assign({},P0,{rc:[.99]});
  // minigun: a arma fica presa ao corpo exatamente como no editor de pose (ombro + p/r da pose); o enquadramento da arma vira o do corpo
  if(T==='minigun'&&gun.parent){
    g.updateMatrixWorld(true);pkPivot.updateMatrix();
    FB_E.set(P0.r[0],P0.r[1],P0.r[2]);FB_M[0].compose(FB_V3.set(P0.p[0],1.36+P0.p[1],P0.p[2]),FB_QQ.setFromEuler(FB_E),FB_V4.set(1,1,1));
    FB_M[1].multiplyMatrices(g.matrixWorld,FB_M[0]).multiply(FB_M[2].copy(pkPivot.matrix).invert()); // mundo da arma
    gun.parent.updateMatrixWorld(true);FB_M[1].premultiply(FB_M[2].copy(gun.parent.matrixWorld).invert());
    FB_M[1].decompose(gun.position,gun.quaternion,gun.scale);gun.updateMatrixWorld(true)}
  const fp=FB.fp;fp.w=0;fp.tl=null;
  if(PK.rl&&PK.lhv&&PK.rp>.01){fp.tl=gun.localToWorld(PK.lhv.clone());fp.w=PK.rp}
  rigHold(g,p.grp,FB.bn,Pf,I,T,0,0,fp)});
