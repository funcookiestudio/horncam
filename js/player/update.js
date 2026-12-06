// [HORNCAM] js/player/update.js
let spdLast='';
// ---------- Atualização do jogador: entrada, movimento, colisão, câmera e arma (chamada por tick() em core/loop.js) ----------
function update(dt){
  // entrada
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
  let s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
  if(PH.dead){f=0;s=0;}
  const m=Math.hypot(f,s); if(m>1){f/=m;s/=m;}
  const sprint=(keys.ShiftLeft||keys.ShiftRight||input.sprint||joy.run)&&!P.crouch&&f>0;P.sprinting=!!sprint;
  const jump=(keys.Space||input.jump)&&!PH.dead; input.jump=false;
  const speed=(P.crouch?1.7:(sprint?6.2:3.4))*(1-W.ads*.4);
  // velocidade com aceleração
  const sin=Math.sin(P.yaw),cos=Math.cos(P.yaw);
  const tx=(-sin*f+cos*s)*speed,tz=(-cos*f-sin*s)*speed;
  const a=1-Math.exp(-dt*(P.onGround?10:2));
  P.vel.x+=(tx-P.vel.x)*a; P.vel.z+=(tz-P.vel.z)*a;
  P.pos.x+=P.vel.x*dt; collide(); P.pos.z+=P.vel.z*dt; collide();
  // pulo/gravidade
  if(jump&&P.onGround&&!P.crouch){P.vy=5.2;P.onGround=false;}
  P.vy-=15*dt; P.y+=P.vy*dt;
  const gy=MAP.groundAt?MAP.groundAt(P.pos.x,P.pos.z,P.y):0; // mapas com andares/escada (sanatório); nos demais é 0
  if(P.y<=gy){ if(!P.onGround&&P.vy<-3) P.landKick=Math.min(.12,-P.vy*.014); P.y=gy;P.vy=0;P.onGround=true; }
  else if(P.onGround){ if(P.y-gy<.45&&P.vy<=0){P.y=gy;P.vy=0}else P.onGround=false }
  const sp=Math.hypot(P.vel.x,P.vel.z);
  // altura (câmera no peito)
  const targetEye=PH.dead?.35:P.crouch?1.2:1.7; P.eye+=(targetEye-P.eye)*(1-Math.exp(-dt*10));
  // balanço de caminhada
  const moving=P.onGround?Math.min(1,sp/3.4):0;
  P.bobT+=dt*sp*(sprint?1.9:2.3);
  P.bob+=(moving-P.bob)*(1-Math.exp(-dt*8));
  P.landKick*=Math.exp(-dt*7);
  // câmera com atraso (corpo gira, câmera no peito segue)
  P.camYaw+=(P.yaw-P.camYaw)*(1-Math.exp(-dt*9));
  P.camPitch+=(P.pitch-P.camPitch)*(1-Math.exp(-dt*12));
  const amp=(sprint?1.7:1)*P.bob;
  const bobY=Math.abs(Math.sin(P.bobT))*.07*amp-P.landKick;
  const swayX=Math.cos(P.bobT)*.045*amp+.12;
  const lagRoll=(P.yaw-P.camYaw)*.6;
  camera.position.set(P.pos.x+Math.cos(P.camYaw)*swayX,P.y+P.eye+bobY,P.pos.z-Math.sin(P.camYaw)*swayX);
  // tilt ao mirar: suavemente inclina a camera para a direita
  if(P.aimTilt===undefined)P.aimTilt=0;
  P.aimTilt+=(-0.055*W.ads-P.aimTilt)*(1-Math.exp(-dt*8));
  camera.rotation.order='YXZ';
  camera.rotation.y=P.camYaw;
  const wk=wakeCam(dt);
  camera.rotation.x=P.camPitch+Math.sin(P.bobT*2)*.012*amp-P.landKick*.8+wk.p;
  camera.rotation.z=Math.cos(P.bobT)*.02*amp+lagRoll+P.aimTilt+DR+wk.r;
  {const nf=camera.fov+((sprint?86:80)+wk.f-camera.fov)*(1-Math.exp(-dt*6));if(Math.abs(nf-camera.fov)>.002){camera.fov=nf;camera.updateProjectionMatrix()}} // só recalcula a projeção quando o FOV muda de fato
  weaponUpdate(dt,sprint,sp,amp);if(typeof pkUpdate==='function')pkUpdate(dt);
  post.uniforms.shake.value=amp+P.landKick*10+W.rk*20+BSH*25;
  {const sm=P.crouch?'CROUCH':sprint?'SPRINT':sp>.5?'WALK':'IDLE';if(sm!==spdLast){spdLast=sm;spdEl.textContent=sm}}
}
