// [HORNCAM] js/core/loop.js
// ---------- Loop principal (tick): limite de 60 FPS, lógica, efeitos, tarefas onFrame, render e HUD ----------
const clock=new THREE.Clock(); let fpsAcc=0,fpsN=0,time=0;
const tsEl=document.getElementById('ts'),fpsEl=document.getElementById('fps'),spdEl=document.getElementById('spd');
const spdiagEl=document.getElementById('spdiag');let spatialDiagOn=false,diagTimer=0;
addEventListener('keydown',e=>{if(DEBUG&&e.code==='F3'){spatialDiagOn=!spatialDiagOn;spdiagEl.style.display=spatialDiagOn?'block':'none';e.preventDefault();}});
let tsLast='';
const p2=n=>String(n).padStart(2,'0');
// limite fixo de 60 quadros por segundo (PC e celular): acumula o tempo decorrido e só desenha quando completa 1/60 s (vale para 60, 90, 120, 144, 180 Hz...)
const FPS_CAP=60,FT_CAP=1000/FPS_CAP;let capLast=performance.now(),capAcc=FT_CAP;
function tick(){
  requestAnimationFrame(tick);
  {const nc=performance.now();capAcc+=nc-capLast;capLast=nc;if(capAcc<FT_CAP*.92)return;capAcc-=FT_CAP;if(capAcc>FT_CAP)capAcc=0}
  if(VOX_DEFER)finalizeVox(); // 1º quadro: todo o mapa já foi gerado; agrupa chunks intactos em lotes instanciados
  const frameStart=performance.now();
  const dt=Math.min(clock.getDelta(),.05); time+=dt;
  let t0=performance.now();if(active) update(dt);perfTimes.logic=performance.now()-t0;
  t0=performance.now();netTick(dt);perfTimes.network=performance.now()-t0;
  const idleMenu=!active&&(GS.mode==='menu'||GS.mode==='intro'); // menu/transição: o mundo não aparece, então não gasta CPU com ele
  t0=performance.now();if(!idleMenu)fxVox(dt);if(!idleMenu)rebuildTick();visFrame();progWatch();horrorTick(dt);if(active)lvTick(dt);if(!idleMenu)fxRender();if(!idleMenu)ammoBoxTick(dt);ecgTick(dt);if(typeof sanTick==='function')sanTick(dt);runFrameHooks(dt);perfTimes.effects=performance.now()-t0;
  t0=performance.now();expo(dt);{let on=0;for(const L of RL)if(!(L.off&&L.fz<=0))on++;AMB+=((RL.length?on/RL.length:1)-AMB)*(1-Math.exp(-dt*3));}
  hemi.intensity=MAP.day?MAP.day.hemi:(.04+.31*AMB)*EXPO; rim.intensity=(.15+.35*AMB)*EXPO;
  if(!idleMenu)lampTick(dt);perfTimes.lighting=performance.now()-t0;
  post.uniforms.time.value=time;post.uniforms.wr.value=(typeof WATCH!=='undefined')?Math.min(1,WATCH.r):0;
  t0=performance.now();
  // Acumula estatísticas dos dois passes (cena + pós-processamento), em vez de medir apenas o último.
  renderer.info.reset();
  introTick(dt);
  const MENU=!active&&ov.style.display!=='none';
  menuFrame(dt,MENU);
  if(MENU){renderer.setRenderTarget(rt);renderer.render(menuScene,menuCam);perfTimes.scene=performance.now()-t0;
    t0=performance.now();renderer.setRenderTarget(null);renderer.render(quadScene,quadCam);perfTimes.post=performance.now()-t0;}
  else if(perfBypassPost){renderer.setRenderTarget(null);renderer.render(scene,camera);perfTimes.scene=performance.now()-t0;perfTimes.post=0;}
  else{renderer.setRenderTarget(rt);renderer.render(scene,camera);perfTimes.scene=performance.now()-t0;
    t0=performance.now();renderer.setRenderTarget(null);renderer.render(quadScene,quadCam);perfTimes.post=performance.now()-t0;}
  updateSpatialDiagnostics(dt);perfReport(dt);
  lensTick(dt);
  perfTimes.total=performance.now()-frameStart;
  // HUD
  if(active&&!PH.dead)aliveT+=dt;
  let tsNew;
  if(MENU_ON){const d=new Date();tsNew=p2(d.getDate())+'/'+p2(d.getMonth()+1)+'/'+d.getFullYear()+'  '+p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds());}
  else{const t=Math.floor(aliveT);tsNew='TEMPO VIVO '+p2(t/3600|0)+':'+p2((t/60|0)%60)+':'+p2(t%60);}
  if(tsNew!==tsLast){tsLast=tsNew;tsEl.textContent=tsNew} // só mexe no DOM quando o texto muda (1x por segundo)
  fpsAcc+=dt;fpsN++; if(fpsAcc>.5){fpsEl.textContent=(OPT.fps&&GS.mode==='play')?Math.round(fpsN/fpsAcc)+' FPS':'';fpsAcc=fpsN=0;}
}
