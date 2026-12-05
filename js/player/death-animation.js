// [HORNCAM] js/player/death-animation.js
// ---------- animação de morte: lente quebra + perda de sinal ----------
const nosigEl=$('nosig'),DA={t:0,was:false,back:false,sig:0,vis:0,sh:0,dir:1};
let DR=0;
const RESP_DELAY=4,respBtn=document.getElementById('respbtn');
function doRespawn(){if(!PH.dead||DA.t<RESP_DELAY)return;respawn();respBtn.style.display='none';
  if(!isTouch&&canvas.requestPointerLock){try{canvas.requestPointerLock();}catch(e){}}}
respBtn.addEventListener('click',doRespawn);
addEventListener('keydown',e=>{if(e.code==='Enter'&&PH.dead&&respBtn.style.display==='block')doRespawn();});
function deathTick(dt){
  if(PH.dead&&!DA.was){
    DA.was=true;DA.back=false;DA.t=0;DA.sh=1;DA.dir=Math.random()<.5?-1:1;hurtV=1;aliveT=0;
    try{nz(.9,.6,8000,.7,.8,.3,'highpass');nz(.2,.8,300,1,2,.3);tn(70,28,.5,.6);tn(1200,90,1.2,.07,'square');}catch(e){}
  }
  if(!PH.dead&&DA.was){DA.was=false;DA.back=true;try{nz(.3,.4,6000,1,1.5,.1,'highpass');tn(400,1600,.25,.06,'square');}catch(e){}}
  {const rb=respBtn;
    if(PH.dead&&DA.t>=RESP_DELAY){if(rb.style.display!=='block'){rb.style.display='block';
        if(!isTouch&&document.pointerLockElement===canvas){unlockForResp=true;try{document.exitPointerLock();}catch(e){}}}}
    else if(rb.style.display!=='none')rb.style.display='none';
    if(PH.dead&&!NET.on){msgEl.textContent='ELIMINADO';msgEl.style.display='block';}}
  if(PH.dead){
    DA.t+=dt;
    let s=DA.t<.2?.25+.35*Math.random():Math.min(1,.3+(DA.t-.2)*.5);
    if(DA.t>.4&&DA.t<2.4&&Math.random()<dt*6)s=Math.max(s-.3,.2);   // falhas intermitentes
    if(DA.t>2.4)s=Math.random()>.12?1:.8;                          // sem sinal
    DA.sig+=(s-DA.sig)*(1-Math.exp(-dt*25));DA.vis=DA.sig;
  }else if(DA.back){
    DA.sig=Math.max(0,DA.sig-dt*1.2);DA.vis=DA.sig*(Math.random()>.2?1:.4);   // sinal voltando, tremendo
    if(DA.sig<=0){DA.back=false;DA.vis=0;}
  }
  post.uniforms.sig.value=DA.vis;
  if(DA.sh>.01){post.uniforms.shake.value+=DA.sh*40;DA.sh*=Math.exp(-dt*2.5);}
  DR+=((PH.dead?.5*DA.dir:0)-DR)*(1-Math.exp(-dt*3));
  nosigEl.style.display=DA.vis>.8&&(Math.floor(time*2.5)%2===0)?'block':'none';
}

