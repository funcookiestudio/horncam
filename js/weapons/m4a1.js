// [HORNCAM] js/weapons/m4a1.js — estado da arma (W), entrada (mouse/botões), quadro da arma (tiro, mira, balanço) e capacete. Modelos e tiro por arma: pack.js
const W={ads:0,sp:0,aim:false,trig:false,cd:0,mag:30,res:120,rl:false,t:0,pt:0,empty:false,filled:false,rk:0,rz:0,fl:0,ly:0,lp:0};
const ammoEl=document.getElementById('ammo');
const updAmmo=()=>{if(typeof PK!=='undefined'){PK.hudS='';if(typeof pkAmmo==='function')pkAmmo()}};
let SV=1;
let AC; 
const ss=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
const cl=(v,m)=>Math.max(-m,Math.min(m,v));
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
  if(!W.trig)W.tl=false;
  if(W.trig&&W.bz>.5&&brkUse&&!W.tl&&!PH.dead){W.tl=true;useAct();} // na pose do painel, o clique (ou botão de atirar) também liga/desliga a chave sob a mira
  if(W.trig&&!PH.dead&&!sprint&&W.wp<.5&&!(W.bz>.5)){
    if(window.FIST&&FIST.on){fistPunch()}
    else if(!W.rl&&W.cd<=0&&(W.auto||!W.tl)){W.tl=true;if(W.mag>0)shoot();else if(W.res>0)reload();else{sfx('rel');W.cd=.25;}}
  }
  fl.visible=W.fl>0; fli.intensity=W.fl>0?4:0; fl.rotation.z=Math.random()*3;
  W.ads+=((W.aim&&!(window.FIST&&FIST.on)&&!W.rl&&!sprint&&W.wp<.5&&!(W.bz>.5)?1:0)-W.ads)*k(12);
  W.sp+=((sprint&&!W.rl?1:0)-W.sp)*k(8);
  W.ly+=(P.yaw-W.ly)*k(9); W.lp+=(P.pitch-W.lp)*k(9);
  W.rk*=Math.exp(-dt*14); W.rz*=Math.exp(-dt*12);
  fxTick(dt,sprint,sp);
  const a=0,s=W.sp,p=0; // mirar não move mais a arma/braços (W.ads só afeta precisão/zoom)
  const bX=Math.cos(P.bobT)*.012*amp*(1-a*.8),bY=-Math.abs(Math.sin(P.bobT))*.014*amp*(1-a*.7),br=0; // sem balanço de respiração parado (arma/relógio ficam firmes)
  gun.position.set(-.1*(1-.55*a)-.02*s+bX+cl((W.ly-P.yaw)*.25,.04),
    -.34+.115*a-.05*s+bY+br-P.landKick*1.2+cl((W.lp-P.pitch)*.25,.04),
    -.46+.05*a+.04*s+W.rz*(1-a*.5));
  gun.rotation.set(W.rk*1.5-.35*s+cl((W.lp-P.pitch)*.8,.12)+Math.sin(P.bobT*2)*.01*amp,
    .7*s+cl((W.ly-P.yaw)*.8,.15),
    .15*s);
  camera.rotation.x+=W.rk*.5;
  fxPost(dt,W.ads);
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
