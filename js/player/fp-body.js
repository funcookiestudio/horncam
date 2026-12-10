// [HORNCAM] js/player/fp-body.js — corpo completo do personagem em primeira pessoa (como Call of Duty)
// O mesmo modelo que os outros jogadores veem, preso à câmera: tronco e pernas aparecem ao olhar para baixo, a cabeça fica no modelo (vista de dentro ela não aparece, só a sombra)
// e os braços usam o IK e as poses do editor (pose.html) para segurar a arma da mão. Só com armas do loadout (pack.js).
// A lanterna continua saindo da arma. Os braços de caixa antigos ficam escondidos enquanto o corpo está ativo.
const FB={g:null,w:null,mx:null,act:null,bn:null,head:null,sp0:null,sp1:null,f:null,busy:null,hh:1.55,hid:false,cz:0,fp:{tl:null,w:0}};
const FB_AX=new THREE.Vector3(),FB_Q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()],FB_V=new THREE.Vector3();
function fbLoad(f){
  if(FB.f===f||FB.busy===f||typeof CHARS==='undefined'||!CHARS.some(c=>c.f===f))return;FB.busy=f;
  csLoader().then(()=>csGLB(f)).then(gl=>{
    if(FB.busy!==f)return;FB.f=f;scene.attach(FB_HELM);if(FB.g)scene.remove(FB.g);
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
    mx.update(0);g.updateMatrixWorld(true);if(FB.head)FB.hh=Math.max(.8,FB.head.getWorldPosition(FB_V).y);if(FB.head)FB.hp0=FB.head.position.clone();if(FB.head)FB.hq0=FB.head.getWorldQuaternion(new THREE.Quaternion()).premultiply(g.quaternion.clone().invert());if(FB.head)helmAttach(FB_HELM,FB.head,g,(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/1.78);
    // posição da câmera do EDITOR no espaço do corpo (cabeça em repouso + suporte do capacete): a pose da arma é gravada em relação ao corpo, então no jogo ela é convertida para a câmera por este ponto,
    // e não pela câmera real (cuja altura/recuo em relação ao corpo muda com a escala do corpo) → arma e mãos ficam idênticas ao editor
    FB.edCam=null;if(FB.head){const hm=mkHelmet();helmAttach(hm,FB.head,g,s);g.updateMatrixWorld(true);hm.userData.cam.getWorldPosition(FB_V);FB.edCam=g.worldToLocal(FB_V.clone());FB.head.remove(hm);if(FB.bn.upperarmL)FB.shY=FB.bn.upperarmL.getWorldPosition(FB_V).y}
    FB.warm=0;fbWarm()
  }).catch(e=>{console.warn('fp-body',e);FB.busy=null})}
// capacete na cabeça (calota + suporte da câmera no lado direito): a câmera do jogo fica na lateral dele
const FB_SHMIN=.32,FB_REACH=.86; // fração do comprimento do braço (ombro→mão) na 1ª pessoa
const FB_HELM=mkHelmet();FB_HELM.visible=false;scene.add(FB_HELM); // preso ao osso da cabeça do modelo em fbLoad (helmAttach)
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
function fbLockHead(g,pit){
  if(FB.head&&FB.hq0){
    const bk=-PK_HELM[2]+.36*Math.max(0,-pit)/1.2,sd=PK_HELM[0]; // câmera exatamente no suporte do capacete (15 cm à ESQUERDA, 6 cm à frente do centro da cabeça)
    FB_V.set(camera.position.x+Math.sin(P.camYaw)*bk-Math.cos(P.camYaw)*sd,camera.position.y-(.11+PK_HELM[1])*g.scale.y,camera.position.z+Math.cos(P.camYaw)*bk+Math.sin(P.camYaw)*sd);
    FB.head.parent.updateWorldMatrix(true,false);FB.head.position.copy(FB.head.parent.worldToLocal(FB_V.clone()));
    FB_HE.set(pit*.8,0,0,'YXZ');FB_QQ.setFromEuler(FB_HE);FB_QQ.premultiply(g.quaternion).multiply(FB.hq0);
    FB.head.parent.getWorldQuaternion(FB_Q[2]).invert();FB.head.quaternion.copy(FB_Q[2].multiply(FB_QQ));FB.head.updateWorldMatrix(true,true);
  }
}
onFrame(dt=>{
  const play=GS.mode==='play'&&active&&typeof pkHas==='function'&&pkHas();
  if(play&&window.IOD_CHAR)fbLoad(window.IOD_CHAR);
  const ok=!!(play&&FB.g&&FB.mx&&FB.bn&&PK.on&&PK.p&&PK.d&&!PH.dead);
  if(FB.g)FB.g.visible=ok;FB_HELM.visible=ok;
  if(!ok){if(FB.hid){FB.hid=false;FB_PROC().forEach(o=>o.visible=true);helm.visible=true}return}
  FB.hid=true;FB_PROC().forEach(o=>o.visible=false);helm.visible=false;
  const g=FB.g,sp=Math.hypot(P.vel.x,P.vel.z)*(P.onGround?1:0),wk=Math.min(1,sp/.6),rn=Math.max(0,Math.min(1,(sp-3)/2));
  FB.act.i.weight=1-wk;FB.act.w.weight=wk*(1-rn);FB.act.r.weight=wk*rn;
  // parado: a animação idle do corpo (respiração/balanço) fica congelada no 1º quadro, com arma ou relógio levantado; só andar/correr anima o corpo
  // O mixer só reescreve um osso quando o valor da animação muda; congelada, ele para de reescrever e as curvaturas (coluna, antebraço do relógio, IK) acumulavam
  // quadro a quadro (corpo se contorcendo). Parado: tira uma foto da pose do idle e restaura todos os ossos a cada quadro antes das curvaturas.
  if(sp<.15){
    if(!FB.snap){FB.act.i.weight=1;FB.act.w.weight=0;FB.act.r.weight=0;FB.act.i.time=0;FB.mx.update(1e-4);
      FB.snap=[];FB.g.traverse(n=>{if(n.isBone)FB.snap.push([n,n.position.clone(),n.quaternion.clone(),n.scale.clone()])})}
    else for(const b of FB.snap){b[0].position.copy(b[1]);b[0].quaternion.copy(b[2]);b[0].scale.copy(b[3])}
  }else{FB.snap=null;FB.mx.update(dt*(sp>.6?Math.max(.6,Math.min(1.6,sp/2.4)):1))}
  // altura: a cabeça fica um pouco abaixo da câmera (agachar encolhe o corpo)
  const ued=FB.edCam&&!(typeof PH!=='undefined'&&PH.dead),sy=ued?1:Math.max(.55,Math.min(1,(P.eye-.12)/FB.hh));g.scale.set(1,sy,1); // agachado: o corpo mantém o tamanho e desce junto com a câmera (a arma e os braços ficam como no editor; as pernas afundam no chão) // braços com o mesmo comprimento do editor (senão o alcance muda e a mão/relógio saem do lugar); só agachar encolhe
  g.position.set(P.pos.x,P.y+(ued?camera.position.y-(P.y+sy*FB.edCam.y):0),P.pos.z);g.rotation.y=P.camYaw; // o corpo sobe até o ponto da câmera do editor coincidir com a câmera (ombro→câmera igual ao editor)
  g.updateMatrixWorld(true);
  // tronco acompanha a mira
  FB_AX.set(Math.cos(P.camYaw),0,-Math.sin(P.camYaw));
  const pit=Math.max(-1.3,Math.min(1.3,P.camPitch));fbBend(FB.sp0,pit*.45);fbBend(FB.sp1,pit*.35);
  if(FB.head&&FB.hp0)FB.head.position.copy(FB.hp0); // desfaz a trava de cabeça do quadro anterior: o corpo se alinha pela cabeça animada, sem acumular deslocamento
  g.updateMatrixWorld(true);
  // alinha: a cabeça (escondida) fica logo atrás da câmera, o peito aparece ao olhar para baixo
  if(FB.head&&FB.edCam){const ld=.32*Math.max(0,-pit)/1.2,W=g.localToWorld(FB.edCam.clone()); // o ponto onde o editor põe a câmera (no corpo) vai exatamente para a câmera (olhando para baixo o corpo recua)
    g.position.x+=camera.position.x+Math.sin(P.camYaw)*ld-W.x;g.position.z+=camera.position.z+Math.cos(P.camYaw)*ld-W.z;g.updateMatrixWorld(true)}
  else if(FB.head){FB.head.getWorldPosition(FB_V);
    const bk=-PK_HELM[2]+.32*Math.max(0,-pit)/1.2; // (sem o +4 cm antigo: o corpo fica a mesma distância da câmera que no editor) olhando para baixo a cabeça recua e sai do campo de visão
    const sd=PK_HELM[0]; // a câmera fica na lateral esquerda do capacete
    g.position.x+=camera.position.x+Math.sin(P.camYaw)*bk-Math.cos(P.camYaw)*sd-FB_V.x;g.position.z+=camera.position.z+Math.cos(P.camYaw)*bk+Math.sin(P.camYaw)*sd-FB_V.z;g.updateMatrixWorld(true)}
  // cabeça e capacete travados na câmera: a animação de andar/correr balançava a cabeça 6-12 cm e a levava para a frente da lente, e o capacete (objeto solto) não acompanhava.
  // Agora a cabeça fica num ponto fixo atrás da câmera, com a orientação da câmera, e o capacete é posto exatamente nela.
  fbLockHead(g,pit);
  // braços por IK até a arma
  camera.updateMatrixWorld(true);
  if(window.FIST&&FIST.on&&typeof fistArms==='function'){fistArms(g);return} // punhos: guarda e socos (fists.js)
  const p=PK.p,I=p.info,T=PK.d.t,P0=pkPoseFor(PK.key,T,I),Pf=P0; // mesma pose (e alcance) do editor
  // a arma e o corpo ficam EXATAMENTE como no editor de pose: a arma sai do ombro (1,36 m do corpo) com a posição/rotação p,r da pose, e esse enquadramento (calculado uma vez por arma, em relação à câmera) vira a posição da arma na tela.
  // As animações do jogo (recuo, balanço, recarga, troca) continuam: valem a diferença em relação à pose parada.
  if(gun.parent){
    if(FB.edKey!==PK.key||FB.edG!==g){FB.edKey=PK.key;FB.edG=g;FB.nom=null;FB.Ecam=null;FB.sm=null;FB.t0=performance.now();FB.rs=0}
    // refaz a referência da pose 0,7 s e 3 s depois de equipar (no início do jogo a 1ª medida saía deslocada; trocar de arma corrigia). Só quando a arma está parada, no mesmo quadro.
    {const age=performance.now()-(FB.t0||0);if(PK._nomOK&&((FB.rs===0&&age>700)||(FB.rs===1&&age>3000))){FB.rs++;FB.nom=null;FB.Ecam=null;FB.sm=null}}
    gun.scale.set(1,1,1);gun.updateMatrix(); // escala volta ao normal a cada quadro (a pose do editor pode trazer escala)
    if(!FB.nom&&PK._nomOK)FB.nom=gun.matrix.clone();
    if(FB.nom){
      if(!FB.Ecam){g.updateMatrixWorld(true);pkPivot.updateMatrix();
        FB_E.set(P0.r[0],P0.r[1],P0.r[2]);FB_M[0].compose(FB_V3.set(P0.p[0],1.36+P0.p[1],P0.p[2]),FB_QQ.setFromEuler(FB_E),FB_V4.set(1,1,1));
        FB_M[1].multiplyMatrices(g.matrixWorld,FB_M[0]).multiply(FB_M[2].copy(pkPivot.matrix).invert()); // mundo da arma no editor
        FB_E.set(0,P.camYaw,0);FB_M[2].compose(FB.edCam?g.localToWorld(FB.edCam.clone()):camera.position,FB_QQ.setFromEuler(FB_E),FB_V4.set(1,1,1)); // câmera sem inclinação (só o giro)
        FB.Ecam=FB_M[1].premultiply(FB_M[2].invert()).clone()}
      FB_M[0].copy(gun.matrix).multiply(FB_M[1].copy(FB.nom).invert()).multiply(FB.Ecam); // animação × pose do editor
      FB_M[0].decompose(gun.position,gun.quaternion,gun.scale);gun.updateMatrixWorld(true)}}
  {const ax=vmAx(camera);if(ax<.999&&gun.parent){gun.position.x*=ax;gun.updateMatrixWorld(true)}} // proporção da tela: arma (e as mãos presas a ela) no mesmo ponto da tela que no editor
  FB.dd=0;const fp=FB.fp;fp.w=0;fp.tl=null;
  fp.fo=null;if(PK.rl&&PK.lhv&&PK.rp>.01&&!(typeof MWT!=='undefined'&&MWT.game&&MWT.anim)){fp.tl=gun.localToWorld(PK.lhv.clone());fp.w=PK.rp;fp.fo=PK.fore?gun.localToWorld(PK.fore.clone()):null}
  if(typeof MWT!=='undefined'&&MWT.apply)MWT.apply(gun,fp); // teste das animações MW (mw-test.js)
  if(typeof WATCH!=='undefined'&&WATCH.arm)WATCH.arm(fp); // smartwatch (smartwatch.js): levantar o pulso leva a mão esquerda até a frente da câmera
  // Erro de alcance do editor: se a pose do editor pede uma mão fora do alcance do braço, no editor a mão fica onde o braço chega (não no ponto gravado).
  // Medimos esse erro uma vez por arma, com a arma exatamente na pose do editor, e o corpo passa a levar a mão até (ponto + erro), então a mão fica igual ao editor.
  if(!FB.sm&&FB.Ecam&&p.grp){const sv=gun.matrix.clone(),f0={w:0,tl:null,fo:null},rg=p.grp;
    FB_M[0].copy(FB.Ecam).decompose(gun.position,gun.quaternion,gun.scale);gun.updateMatrixWorld(true);
    rigHold(g,rg,FB.bn,Pf,I,T,0,0,f0);
    const m=(h,t)=>rg.worldToLocal(h.getWorldPosition(FB_V3).clone()).sub(rg.worldToLocal(t.clone()));
    FB.sm=[m(FB.bn.handR,RS_T[0]),m(FB.bn.handL,RS_T[1])];
    sv.decompose(gun.position,gun.quaternion,gun.scale);gun.updateMatrixWorld(true)}
  fp.so=FB.sm||null;
  rigHold(g,p.grp,FB.bn,Pf,I,T,0,0,fp);
  // giro rápido: a arma balança em relação ao corpo e o braço já esticado não alcança. O corpo (invisível, só braços) acompanha a mão de apoio até 25 cm, então a mão não solta da arma.
  if(!window.FB_NODD){const rg=p.grp,z0=rg.localToWorld(FB_V4.set(0,0,0)).clone(),sm=FB.sm||[FB_V4.set(0,0,0).clone(),FB_V4.clone()],
    sw=[rg.localToWorld(sm[0].clone()).sub(z0),rg.localToWorld(sm[1].clone()).sub(z0)],
    eL=RS_T[1].clone().sub(FB.bn.handL.getWorldPosition(FB_V3)),eR=RS_T[0].clone().sub(FB.bn.handR.getWorldPosition(FB_V3));
    if(eL.length()>.0015||eR.length()>.0015){const dd=eR.length()>eL.length()?eR:eL;
    dd.clampLength(0,.8);FB.dd=dd.length();g.position.add(dd);g.updateMatrixWorld(true);rigHold(g,p.grp,FB.bn,Pf,I,T,0,0,fp)}}
  fbLockHead(g,pit)});
