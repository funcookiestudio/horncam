// [HORNCAM] js/player/weapon-body.js
// ---------- Arma e corpo: parede, fôlego, inclinar, modo de tiro ----------
Object.assign(W,{bq:1,tired:false,wp:0,tl:false,auto:true,hs:false,hv:0,lean:0});
addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='KeyB')toggleMode();
});
document.querySelectorAll('.btn').forEach(b=>{const a=b.dataset.a;
  if(a==='lq'||a==='le'){const c=a==='lq'?'KeyQ':'KeyE';b.addEventListener('pointerdown',e=>{e.preventDefault();keys[c]=true;b.classList.add('on');});['pointerup','pointercancel','pointerleave'].forEach(v=>b.addEventListener(v,()=>{keys[c]=false;b.classList.remove('on');}));}
  if(a==='mode')b.addEventListener('pointerdown',e=>{e.preventDefault();toggleMode();});
});
// Arma encostando em parede/pilar/caixa: além do raio central, testa vários pontos da arma (boca do cano, meio do cano e laterais)
// em coordenadas da câmera (independentes da pose, sem oscilar). Quanto mais o cano entraria no objeto, mais a arma recua e sobe
// em direção ao peitoral do jogador (W.wp, 0..1.6).
const WC_PTS=[[-.1,-.34,1],[-.2,-.34,1],[.02,-.34,1],[-.1,-.24,1],[-.1,-.42,1],[-.1,-.34,.6],[-.2,-.3,.6]]; // x,y (câmera) e fração do comprimento do cano
// colisão da arma considera paredes/pilares (hitMeshes) E a decoração instanciada (prateleiras, caixas, mesas, empilhadeiras, paletes = decorHit)
function wcRay(){const a=spatialRaycast(rc,hitMeshes,false)[0],b=wcBoxes(rc.ray.origin,rc.ray.direction,rc.far);return b<(a?a.distance:Infinity)?{distance:b}:a}
const wcV=new THREE.Vector3(),wcT=new Float32Array(WC_PTS.length);let wcI=0;
function wallCheck(dt){camera.updateMatrixWorld(true);
  camera.getWorldDirection(vf);rc.set(camera.position,vf);rc.far=1.1;
  const h=wcRay();
  let t=h?Math.max(0,Math.min(1,(.95-h.distance)/.5)):0;
  const L=1.25; // alcance da boca do cano à frente do olho
  for(let n=0;n<2;n++){ // revezamento: 2 pontos por quadro (custo baixo no celular); os demais ficam em cache
    const q=WC_PTS[wcI];
    wcV.set(q[0],q[1],-L*q[2]);camera.localToWorld(wcV);wcV.sub(camera.position);
    const dist=wcV.length();wcV.multiplyScalar(1/dist);rc.set(camera.position,wcV);rc.far=dist;
    const hh=wcRay();
    wcT[wcI]=hh?(dist-hh.distance+.06)/.5:0;wcI=(wcI+1)%WC_PTS.length;}
  for(let i=0;i<wcT.length;i++)if(wcT[i]>t)t=wcT[i];
  rc.far=60;t=Math.min(1.6,t);
  W.wp+=(t-W.wp)*(1-Math.exp(-dt*(t>W.wp?20:9)));}
function fxPost(dt,a){
  const k=r=>1-Math.exp(-dt*r);
  wallCheck(dt); worldTick(dt); breakerHandTick(dt);
  const hb=a>.8&&(keys.ShiftLeft||keys.ShiftRight||input.sprint)&&W.bq>0&&!W.tired;
  if(hb){W.bq=Math.max(0,W.bq-dt/4.5);if(W.bq===0)W.tired=true;}else{W.bq=Math.min(1,W.bq+dt/(W.tired?5:3));if(W.bq>.35)W.tired=false;}
  const am=(hb?.12:1)*(1+W.ex*1.6+(W.tired?1.2:0))*a;
  W.hv+=((W.hs?1:0)-W.hv)*k(10);
  gun.position.x+=Math.sin(time*1.3)*.0016*am;
  gun.position.y+=(Math.sin(time*.9)*.0022+Math.sin(time*2.3)*.0008)*am-.018*W.hv*a;
  const wpe=W.wp*(1-W.bz); // perto de um painel a pose do painel substitui o recuo de parede
  gun.position.z+=.28*wpe;gun.position.y-=.05*wpe;gun.position.x+=.07*wpe;gun.rotation.x+=.55*wpe;gun.rotation.y+=.5*wpe;
  breakerGunPose(); // painel de disjuntores: coronha à direita, cano à esquerda, só na mão esquerda
  const want=(keys.KeyE?1:0)-(keys.KeyQ?1:0);let lim=1;
  if(want){vr.set(Math.cos(P.camYaw),0,-Math.sin(P.camYaw)).multiplyScalar(want);rc.set(new THREE.Vector3(P.pos.x,camera.position.y,P.pos.z),vr);rc.far=.7;
    const hh=wcRay();rc.far=60;if(hh)lim=Math.max(0,Math.min(1,(hh.distance-(want>0?.24:.1))/.3));}
  W.lean+=(want*lim-W.lean)*k(8);
  camera.position.x+=Math.cos(P.camYaw)*.3*W.lean;camera.position.z-=Math.sin(P.camYaw)*.3*W.lean;
  camera.rotation.z-=.2*W.lean;
}
