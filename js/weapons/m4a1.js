// [HORNCAM] js/weapons/m4a1.js — estado da arma (W), animações, recarga, tiro, entrada e capacete (o modelo fica em m4a1-model.js)
const W={ads:0,sp:0,aim:false,trig:false,cd:0,mag:30,res:120,rl:false,t:0,pt:0,empty:false,filled:false,rk:0,rz:0,fl:0,ly:0,lp:0};
// Camada procedural de animações cinematográficas da arma (sem substituir o rig existente).
const WA={inspectT:-1,switchT:-1,switchFrom:false,switchTo:true,grenadeKick:0,grenadeRecover:0};
const easeOut3=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
const ammoEl=document.getElementById('ammo');
const updAmmo=()=>{if(typeof RVL!=='undefined'&&RVL.on){ammoEl.textContent='REVÓLVER .357 '+W.mag+'/'+W.res+' | SEMI | LUZ '+(flashOn?'ON':'OFF');return}if(typeof SG!=='undefined'&&SG.on){ammoEl.textContent='WINCHESTER M12 '+W.mag+'/'+W.res+' | PUMP | LUZ '+(flashOn?'ON':'OFF');return}ammoEl.textContent='MK4 TACTICAL '+W.mag+'/'+W.res+' '+(W.auto?'AUTO':'SEMI')+(W.hs?' | HOLO':'')+' | LUZ '+(flashOn?'ON':'OFF')+' | GL '+(launcherEquipped?'ON':'OFF')+' | EXP '+blastAmmo+'/3'+(grenadeReady?' [PRONTO]':grenadeLoading?' [CARREGANDO]':'');};
let SV=1;
let AC; 
const ss=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
const cl=(v,m)=>Math.max(-m,Math.min(m,v));
const WP=[[0,0,0,0],[.3,0,0,0],[.6,0,-.07,.24],[.8,0,-.07,.24],[1,-.04,-.27,.15],[1.15,-.04,-.27,.15],[1.4,0,-.16,.24],[1.6,0,-.07,.24],[1.9,0,0,0]];
function wp(t){if(t>=1.9)return[0,0,0];for(let i=1;i<WP.length;i++){if(t<=WP[i][0]){const a=WP[i-1],b=WP[i],k=ss(a[0],b[0],t);return[0,1,2].map(j=>a[j+1]+(b[j+1]-a[j+1])*k);}}return[0,0,0];}
function reload(){if(W.rl||W.mag>=30||W.res<=0)return;W.rl=true;W.t=0;W.pt=0;W.empty=W.mag===0;W.filled=false;}
function shoot(){W.mag--;W.cd=.085;W.rk+=.02;W.rz+=.035;W.fl=.05;W.bk=1;W.bs++;W.bt=.3;
  const n=Math.min(W.bs,12);P.pitch=Math.min(1.45,P.pitch+.0025+n*.0004);P.yaw+=Math.sin(W.bs*.8)*.0028+(Math.random()-.5)*.0012;
  if(W.mag===0)W.lock=true; sfx('shot'); updAmmo(); eject(); NET.send({t:'sh'}); hit();}
addEventListener('mousedown',e=>{if(document.pointerLockElement!==canvas)return;if(e.button===0)W.trig=true;if(e.button===2)W.aim=true;});
addEventListener('mouseup',e=>{if(e.button===0)W.trig=false;if(e.button===2)W.aim=false;});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.code==='KeyR')reload();});
document.querySelectorAll('.btn').forEach(b=>{const a=b.dataset.a;
  if(a==='aim'||a==='fire'){const k=a==='aim'?'aim':'trig';b.addEventListener('pointerdown',e=>{e.preventDefault();W[k]=true;b.classList.add('on');});['pointerup','pointercancel','pointerleave'].forEach(v=>b.addEventListener(v,()=>{W[k]=false;b.classList.remove('on');}));}
  if(a==='reload')b.addEventListener('pointerdown',e=>{e.preventDefault();reload();});
});
function weaponUpdate(dt,sprint,sp,amp){
  const k=r=>1-Math.exp(-dt*r);
  W.cd-=dt; W.fl-=dt;
  let p=0,off=[0,0,0];
  if(WA.inspectT>=0){WA.inspectT+=dt;if(WA.inspectT>=3.05)WA.inspectT=-1;}
  if(WA.switchT>=0){
    WA.switchT+=dt;
    const q=Math.max(0,Math.min(1,WA.switchT/.52));
    const sc=WA.switchTo?easeOut3(q):1-easeOut3(q);
    launcher.scale.setScalar(Math.max(.001,sc));
    if(WA.switchT>=.52){WA.switchT=-1;launcher.visible=launcherEquipped;launcher.scale.setScalar(1);}
  }
  WA.grenadeKick*=Math.exp(-dt*8.5);
  WA.grenadeRecover=Math.min(1,WA.grenadeRecover+dt*2.8);
  if(grenadeLoading){grenadeLoadT+=dt;if(grenadeLoadT>=2.02){grenadeLoading=false;grenadeReady=true;grenadeProp.visible=false;launcherHinge.rotation.x=0;updAmmo();feed('CILINDRO FECHADO · LANÇA-GRANADAS PRONTO');}}
  // Quebra do conjunto: a traseira do cilindro baixa, a mão busca a carga,
  // introduz o cartucho na câmara e ergue o tubo até travar novamente.
  const loadT=grenadeLoadT;
  const breechOpen=ss(.02,.38,loadT)*(1-ss(1.62,1.98,loadT));
  // Abertura traseira com pequena pausa antes da mão iniciar a inserção.
  launcherHinge.rotation.x=.38*breechOpen;
  // Mede a entrada traseira diretamente na geometria do tubo. Assim, a boca
  // acompanha a rotação real da dobradiça, em vez de usar um ponto fixo aproximado.
  launcherTube.updateMatrixWorld(true); gun.updateMatrixWorld(true);
  const tubeWorldQ=new THREE.Quaternion(),gunWorldQ=new THREE.Quaternion();
  launcherTube.getWorldQuaternion(tubeWorldQ); gun.getWorldQuaternion(gunWorldQ);
  const tubeQGun=gunWorldQ.clone().invert().multiply(tubeWorldQ);
  const breechMouthGun=gun.worldToLocal(launcherTube.localToWorld(new THREE.Vector3(0,0,.176)));
  const breechAxisGun=new THREE.Vector3(0,0,1).applyQuaternion(tubeQGun).normalize();
  // A base traseira do cartucho fica a 52 mm do centro; encosta exatamente na boca.
  // Origem do cartucho fica 52 mm à frente da entrada: sua base (+Z) coincide com a boca traseira.
  const breechPos=breechMouthGun.clone().addScaledVector(breechAxisGun,-.052);
  const pull=ss(.34,.78,loadT),toBreech=ss(.82,1.30,loadT),insert=ss(1.30,1.60,loadT),returnGrip=ss(1.62,1.98,loadT);
  grenadeProp.visible=grenadeMode&&grenadeLoading&&loadT<1.68;
  const vestPos=new THREE.Vector3(-.16,-.22,-.20),handPos=new THREE.Vector3(-.115,-.135,-.31);
  grenadeProp.position.copy(vestPos).lerp(handPos,pull).lerp(breechPos,toBreech);
  grenadeProp.position.addScaledVector(breechAxisGun,-.090*insert);
  const handAmmoQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(.10*(1-toBreech),.12*(1-toBreech),-.22*(1-pull)*(1-toBreech)));
  grenadeProp.quaternion.copy(handAmmoQ).slerp(tubeQGun,toBreech);
  const grenadeReach=grenadeMode?(grenadeReady?0:ss(.34,.78,loadT)*(1-returnGrip)):0;
  if(W.rl){
    const T=W.empty?2.7:2.2; W.pt=W.t; W.t+=dt; const t=W.t;
    for(const [e,n] of [[.6,'rel'],[.95,'drop'],[1.6,'ins'],[2,'bolt'],[2.25,'bolt2']]) if(W.pt<e&&t>=e&&(!n.startsWith('bolt')||W.empty)) sfx(n);
    if(W.empty&&t>=2.2) W.lock=false;
    if(t>=1.6&&!W.filled){W.filled=true;W.res+=W.mag;W.mag=Math.min(30,W.res);W.res-=W.mag;updAmmo();}
    p=ss(0,.3,t)*(1-ss(T-.5,T,t)); off=wp(t);
    if(t<.6){mag.visible=true;mag.position.y=-.05;mag.rotation.x=.12;}
    else if(t<.95){mag.visible=true;mag.position.y=-.05-(t-.6)*(t-.6)*6;mag.rotation.x=.12+(t-.6)*3;}
    else if(t<1.6) mag.visible=false;
    else{mag.visible=true;mag.position.y=-.05;mag.rotation.x=.12;}
    mag2.visible=t>=1&&t<1.6;
    ch.position.z=.115+(W.empty?.07*(ss(1.95,2.15,t)-ss(2.2,2.4,t)):0);
    if(t>=T) W.rl=false;
  }else{mag.visible=true;mag.position.y=-.05;mag.rotation.x=.12;mag2.visible=false;ch.position.z=.115;}
  const reach=grenadeMode?(grenadeReady?0:grenadeReach):0;
  const handLoad=grenadeMode&&grenadeLoading;
  const handToVest=ss(.34,.78,loadT),handToTube=ss(.82,1.34,loadT),handReturn=ss(1.62,1.98,loadT);
  const gripBase=launcherEquipped?new THREE.Vector3(0,-.075,-.355):new THREE.Vector3(0,-.018,-.285);
  const baseLH=new THREE.Vector3(gripBase.x+off[0],gripBase.y+off[1]-.075*reach,gripBase.z+off[2]-.22*reach);
  if(handLoad){
    const vestHand=new THREE.Vector3(-.105,-.17,.20),loadHand=new THREE.Vector3(-.018,-.105,-.205);
    const moving=vestHand.clone().lerp(loadHand,handToTube).lerp(new THREE.Vector3(0,0,0),handReturn);
    baseLH.x+=moving.x*(1-handReturn);baseLH.y+=moving.y*(1-handReturn);baseLH.z+=moving.z*(1-handReturn);
    // A mão acompanha o cartucho e, ao terminar, firma-se sob o cilindro.
    lh.rotation.set(-.24*handToTube*(1-handReturn),.08*handToTube*(1-handReturn),-.30*handToVest*(1-handReturn));
  }else if(grenadeMode&&grenadeReady){baseLH.x+=-.012;baseLH.y+=-.012;baseLH.z+=-.035;lh.rotation.set(-.08,.02,-.10);fg.rotation.set(0,0,0);}
  else{lh.rotation.set(0,0,0);fg.rotation.set(0,0,0);}
  lh.position.copy(baseLH);
  // Cotovelo articulado: ombro permanece ancorado, enquanto o antebraço
  // acompanha a mão até o cartucho. O cotovelo dobra progressivamente na busca
  // ao colete e na aproximação do cilindro, evitando braço rígido/deslocado.
  const cuffWrist=lh.position.clone().add(new THREE.Vector3(-.04,-.012,.085));
  const elbow=armShoulder.clone().lerp(cuffWrist,.53);
  elbow.x-=.025+.018*handToTube;
  elbow.y-=.028+.025*handToVest;
  elbow.z+=.012;
  poseArmBone(upperArmBone,armShoulder,elbow);
  poseArmBone(foreArmBone,elbow,cuffWrist);
  elbowJoint.position.copy(elbow);
  // Atualiza a transformação da mão e mantém o cartucho apoiado na palma durante a retirada.
  gun.updateMatrixWorld(true);
  lh.updateMatrixWorld(true);
  const palmSocket=gun.worldToLocal(lh.localToWorld(new THREE.Vector3(-.018,.012,-.035)));
  const heldPos=vestPos.clone().lerp(palmSocket,pull);
  grenadeProp.position.copy(heldPos).lerp(breechPos,toBreech);
  grenadeProp.position.addScaledVector(breechAxisGun,-.090*insert);
  grenadeProp.quaternion.copy(handAmmoQ).slerp(tubeQGun,toBreech);
  // A palma acompanha fisicamente o cartucho: durante a aproximação e a inserção,
  // reposiciona a mão para que o centro da palma permaneça junto ao corpo da munição.
  if(handLoad && loadT>=.72 && loadT<1.68){
    gun.updateMatrixWorld(true);
    lh.updateMatrixWorld(true);
    grenadeProp.updateMatrixWorld(true);
    // Socket de empunhadura: o cartucho fica à frente da palma, apoiado
    // contra a lateral dos dedos, em vez de passar por baixo da mão.
    // O ponto (.004,.012,-.008) é a área de contato entre palma/dedos e corpo.
    const ammoGripSocket=new THREE.Vector3(.004,.012,-.008);
    const gripOffset=ammoGripSocket.clone().applyQuaternion(lh.quaternion);
    const grenadeCenterGun=gun.worldToLocal(grenadeProp.localToWorld(new THREE.Vector3(0,0,0)));
    const handTarget=grenadeCenterGun.sub(gripOffset);
    const handFollow=ss(.70,.88,loadT)*(1-ss(1.58,1.70,loadT));
    lh.position.lerp(handTarget,handFollow);
    lh.updateMatrixWorld(true);
    // Mantém a palma e os dedos fechados em torno do cartucho durante a pegada.
    const gripCurl=ss(.72,.90,loadT)*(1-ss(1.54,1.68,loadT));
    fg.rotation.x=-.18*gripCurl;
    fg.rotation.y=.10*gripCurl;
    const finalWrist=lh.position.clone().add(new THREE.Vector3(-.04,-.012,.085));
    const finalElbow=armShoulder.clone().lerp(finalWrist,.53);
    finalElbow.x-=.025+.018*handToTube;
    finalElbow.y-=.028+.025*handToVest;
    finalElbow.z+=.012;
    poseArmBone(upperArmBone,armShoulder,finalElbow);
    poseArmBone(foreArmBone,finalElbow,finalWrist);
    elbowJoint.position.copy(finalElbow);
  }
  // O polegar fica exatamente atrás da base do cartucho e avança com ele na fase de inserção.
  loadingThumb.visible=handLoad&&loadT>1.10&&loadT<1.76;
  if(loadingThumb.visible){
    const thumbStart=new THREE.Vector3(-.030,.018,.025);
    const rearWorld=grenadeProp.localToWorld(new THREE.Vector3(0,0,.052));
    const thumbEnd=lh.worldToLocal(rearWorld);
    thumbRoot.position.copy(thumbStart); thumbTip.position.copy(thumbEnd);
    const d=thumbEnd.clone().sub(thumbStart); thumbLink.position.copy(thumbStart).add(thumbEnd).multiplyScalar(.5);
    thumbLink.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());
    thumbLink.scale.set(1,d.length(),1);
  }
  const gt=W.rl?W.t:0,gr=W.rl?ss(.35,.55,gt)-ss(.65,.8,gt)+ss(.95,1.05,gt)-ss(1.6,1.8,gt):0,gs=1-.55*gr; fg.scale.set(gs,gs,1);
  if(!W.trig)W.tl=false;
  if(W.trig&&W.bz>.5&&brkUse&&!W.tl&&!PH.dead){W.tl=true;useAct();} // na pose do painel, o clique (ou botão de atirar) também liga/desliga a chave sob a mira
  if(W.trig&&!PH.dead&&!sprint&&W.wp<.5&&!(W.bz>.5)&&WA.inspectT<0&&WA.switchT<0){
    if(grenadeMode){if(!W.tl){W.tl=true;if(grenadeReady){if(throwBlast()){WA.grenadeKick=1;WA.grenadeRecover=0;grenadeMode=false;grenadeLoading=false;grenadeReady=false;grenadeProp.visible=false;grenadeLoadT=0;launcherHinge.rotation.x=0;lh.rotation.set(0,0,0);W.trig=false;W.tl=false;updAmmo();}}}}
    else if(!W.rl&&W.cd<=0&&(W.auto||!W.tl)){W.tl=true;if(W.mag>0)shoot();else if(W.res>0)reload();else{sfx('rel');W.cd=.25;}}
  }
  fl.visible=W.fl>0; fli.intensity=W.fl>0?4:0; fl.rotation.z=Math.random()*3;
  W.ads+=((W.aim&&!W.rl&&!sprint&&W.wp<.5&&!(W.bz>.5)&&WA.inspectT<0&&WA.switchT<0?1:0)-W.ads)*k(12);
  W.sp+=((sprint&&!W.rl?1:0)-W.sp)*k(8);
  W.ly+=(P.yaw-W.ly)*k(9); W.lp+=(P.pitch-W.lp)*k(9);
  W.rk*=Math.exp(-dt*14); W.rz*=Math.exp(-dt*12);
  fxTick(dt,sprint,sp);
  const a=W.ads,h=1-a,s=W.sp;
  const bX=Math.cos(P.bobT)*.012*amp*(1-a*.8),bY=-Math.abs(Math.sin(P.bobT))*.014*amp*(1-a*.7),br=Math.sin(time*1.6)*.002*(1-a*.5);
  // Pose exclusiva da recarga: a boca do cano aponta suavemente para a
  // esquerda e para cima no enquadramento do jogador. A pose desaparece
  // gradualmente ao concluir a animação.
  const launcherReloadPose=grenadeMode&&grenadeLoading
    ? ss(.08,.42,loadT)*(1-ss(1.72,2.02,loadT)) : 0;
  gun.position.set(-.1*(1-.55*a)+.08*p-.02*s+bX+cl((W.ly-P.yaw)*.25,.04)+.012*launcherReloadPose,
    -.34+.115*a+.15*p-.05*s+bY+br-P.landKick*1.2+cl((W.lp-P.pitch)*.25,.04)-.008*launcherReloadPose,
    -.46+.05*a+.04*s+W.rz*(1-a*.5));
  gun.rotation.set(W.rk*1.5+.22*p-.35*s+cl((W.lp-P.pitch)*.8,.12)+Math.sin(P.bobT*2)*.01*amp+.075*launcherReloadPose,
    .7*s+cl((W.ly-P.yaw)*.8,.15)+.12*launcherReloadPose,
    -.4*p+.15*s-.19*launcherReloadPose);

  // INSPEÇÃO (tecla I): arco de apresentação, giro lateral e retorno amortecido.
  if(WA.inspectT>=0){
    const it=WA.inspectT,enter=ss(0,.42,it),hold=ss(.42,.62,it)*(1-ss(2.35,2.95,it)),leave=ss(2.35,3.05,it);
    const pose=(enter*(1-leave));
    const wave=Math.sin(Math.min(1,it/2.95)*Math.PI);
    gun.position.x+=.012*pose+.025*wave;
    gun.position.y+=.105*pose+.025*hold;
    gun.position.z+=.075*pose;
    gun.rotation.x+=.34*pose+.045*Math.sin(it*3.2)*hold;
    gun.rotation.y+=.62*pose;
    gun.rotation.z+=-.24*pose;

    // Finalização da inspeção: gira a arma em torno do eixo do cano,
    // levando o pente para a direita do enquadramento antes de voltar ao idle.
    const magazineTurn=ss(2.35,2.62,it)*(1-ss(2.78,3.05,it));
    gun.rotation.z+=.95*magazineTurn;
  }

  // Transição de equipamento: pequena elevação e rotação coordenadas com a escala do lançador.
  if(WA.switchT>=0){
    const st=WA.switchT/.52,sw=Math.sin(Math.PI*Math.max(0,Math.min(1,st)));
    gun.position.y+=.035*sw;
    gun.position.x+=(WA.switchTo?-.025:.025)*sw;
    gun.rotation.x+=-.10*sw;
    gun.rotation.z+=(WA.switchTo?-.075:.075)*sw;
  }

  // Disparo do lançador: recuo mais forte que o tiro comum, seguido de recuperação elástica.
  if(WA.grenadeKick>.001){
    const kick=WA.grenadeKick;
    gun.position.z+=.105*kick;
    gun.position.y-=.035*kick;
    gun.rotation.x-=.24*kick;
    gun.rotation.z+=.035*kick;
    camera.rotation.x-=.035*kick;
  }
  camera.rotation.x+=W.rk*.5;
  fxPost(dt,a);
  const tH=Math.tan(camera.fov*Math.PI/360)*camera.aspect; helm.position.x=-(.8*tH*.15+.055);
}
// capacete: camera presa ao lado direito dele, casco aparece na borda esquerda
const helm=new THREE.Group(); camera.add(helm);
const hm=MT(0x1d201a,.75,.1);
const hs=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),hm); hs.scale.set(.055,.045,.11); helm.add(hs);
bx(.012,.022,.1,.05,.012,-.01,gry,helm); bx(.03,.025,.05,.03,-.035,-.05,blk,helm);
helm.position.set(-.25,.02,-.15);
// capacete também na câmera do menu (mesmo casco na borda esquerda, como na câmera do jogador)
const menuHelm=helm.clone(true);menuHelm.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshBasicMaterial({color:o.material.color.clone().multiplyScalar(1.9),transparent:true});o.renderOrder=100;}}); // transparent+renderOrder alto: desenha por último, por cima das TVs/brilhos/LEDs do menu (que são transparentes e depthTest:false)
menuScene.add(menuCam);menuCam.add(menuHelm);
