// [HORNCAM] js/debug/profiler.js
// ===== Diagnóstico de desempenho por etapa (F4) e testes A/B =====
let perfDiagOn=false,perfBypassPost=false,perfVolLight=true,perfShadows=true,perfVoxelsVisible=true,perfReportTimer=0;
const perfTimes={logic:0,network:0,effects:0,lighting:0,scene:0,post:0,total:0};
const perfPanel=document.createElement('pre');
// opção FPS: o contador só aparece em jogo e quando ligado no painel de opções
Object.assign(OPT,{fps:false});try{const o=JSON.parse(localStorage.getItem('horncam_opt')||'{}');if(typeof o.fps==='boolean')OPT.fps=o.fps}catch(e){}
{const b=document.getElementById('optfps');if(b){const ui=()=>{b.textContent=OPT.fps?'LIGADO':'DESLIGADO';b.classList.toggle('on',OPT.fps)};ui();b.addEventListener('click',()=>{OPT.fps=!OPT.fps;ui();optApply()});document.getElementById('optbtn').addEventListener('click',ui)}}
perfPanel.id='horncam-perf-panel';
perfPanel.style.cssText='display:none;position:fixed;z-index:99999;left:12px;top:90px;max-width:min(560px,90vw);padding:12px;background:rgba(0,0,0,.88);color:#9fffb0;border:1px solid #4a8;border-radius:6px;font:12px/1.5 monospace;white-space:pre-wrap;pointer-events:none';
document.body.appendChild(perfPanel);
if(/[?&]perf=1/.test(location.search)){perfDiagOn=true;perfPanel.style.display='block';perfPanel.style.fontSize='10px';perfPanel.style.pointerEvents='none'} // ?perf=1: painel só de diagnóstico, visível no celular (não altera gráficos)
addEventListener('keydown',e=>{
 if(!DEBUG)return; // teclas de diagnóstico só com ?debug=1 (ou ?perf=1)
 if(e.code==='F4'){perfDiagOn=!perfDiagOn;perfPanel.style.display=perfDiagOn?'block':'none';e.preventDefault();}
 if(e.code==='F5'){perfVolLight=!perfVolLight;LVU.on.value=perfVolLight&&LV.ready?1:0;e.preventDefault();}
 if(e.code==='F6'){perfShadows=!perfShadows;renderer.shadowMap.enabled=perfShadows;if(!perfShadows){renderer.shadowMap.autoUpdate=false;}else{renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;}e.preventDefault();}
 if(e.code==='F7'){perfBypassPost=!perfBypassPost;e.preventDefault();}
 if(e.code==='F8'){perfVoxelsVisible=!perfVoxelsVisible;for(const c of vchunks)if(c.mesh)c.mesh.visible=perfVoxelsVisible;for(const b of VBATCH)b.visible=perfVoxelsVisible;e.preventDefault();}
 if(e.code==='Backslash'){const v=(post.uniforms.dbg.value+1)%5;post.uniforms.dbg.value=v;document.title='ISLAND OF THE DEAD · pós: '+['completo','sem distorção/aberração','sem scanlines/ruído','sem vinheta','sem brilho de lente'][v];console.log('[post] diag',['completo','sem distorção/aberração','sem scanlines/ruído','sem vinheta','sem brilho de lente'][v]);e.preventDefault();}
 if(e.code==='F10'){gun.visible=!gun.visible;e.preventDefault();} // diagnóstico: esconde a arma
 if(e.code==='F9'){lensEffectsEnabled=!lensEffectsEnabled;if(!lensEffectsEnabled){const cv=document.getElementById('lens');if(cv){const cx=cv.getContext('2d');cx.clearRect(0,0,cv.width,cv.height);}glareS=0;post.uniforms.glare.value=0;}e.preventDefault();}
});
function perfReport(dt){
 if(!perfDiagOn)return;perfReportTimer+=dt;if(perfReportTimer<.5)return;perfReportTimer=0;
 const r=renderer.info.render,mem=renderer.info.memory;
 let lightCount=0,meshCount=0;scene.traverse(o=>{if(o.isLight)lightCount++;if(o.isMesh||o.isInstancedMesh)meshCount++;});
 const f=x=>x.toFixed(2)+' ms';
 perfPanel.textContent='ISLAND OF THE DEAD / PERFIL DE DESEMPENHO (médias)\n'+
 'F5 luz das luminárias (volume): '+(perfVolLight?'LIGADA':'DESLIGADA')+' | F6 sombras: '+(perfShadows?'LIGADAS':'DESLIGADAS')+' | F7 pós-processo: '+(perfBypassPost?'IGNORADO':'ATIVO')+' | F8 voxels: '+(perfVoxelsVisible?'VISÍVEIS':'OCULTOS')+' | F9 efeitos lente: '+(lensEffectsEnabled?'ATIVOS':'DESLIGADOS')+'\n'+
 'CPU por quadro (amostra): '+f(perfTimes.total)+' | estimativa CPU: '+(perfTimes.total>0?(1000/perfTimes.total).toFixed(1):'--')+'\n'+
 'Lógica: '+f(perfTimes.logic)+' | rede: '+f(perfTimes.network)+' | efeitos: '+f(perfTimes.effects)+'\n'+
 'Iluminação: '+f(perfTimes.lighting)+' | render cena: '+f(perfTimes.scene)+' | pós: '+f(perfTimes.post)+'\n'+
 'Luzes na cena: '+lightCount+' | meshes: '+meshCount+' | lâmpadas: '+lamps.length+' | volume de luz: galpão '+(LV.ready?LV.wi+1:'-')+' · recálculos '+LV.stats.fulls+' · deltas '+LV.stats.deltas+' · último '+LV.stats.buildMs.toFixed(0)+' ms\n'+
 'Draw calls: '+r.calls+' | triângulos: '+r.triangles+' | geometrias: '+mem.geometries+' | texturas: '+mem.textures+'\n'+
 'Nota: amostras recentes; render mede submissão CPU, não GPU. Compare no mesmo ponto/câmera.';
}
function updateSpatialDiagnostics(dt){
  if(!spatialDiagOn)return;diagTimer-=dt;if(diagTimer>0)return;diagTimer=.25;
  const info=renderer.info,tri=info.render.triangles||0;
  let loaded=VBATCH.length,visible=0;for(const b of VBATCH)if(b.visible)visible++;for(const c of vchunks){if(c.mesh){loaded++;if(c.mesh.visible)visible++;}}
  const draw=info.render.calls||0;
  const mem=performance&&performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576)+' MB':'n/d';
  spdiagEl.textContent='ISLAND OF THE DEAD / SPATIAL DIAGNOSTICS\\n'+
    'FPS: '+fpsEl.textContent+'\\n'+
    'Voxel chunks mesh: '+loaded+' | visíveis: '+visible+'\\n'+
    'Células espaciais: sólidos '+spatialStats.solidCells+' / voxels '+spatialStats.voxelCells+'\\n'+
    'Candidatos colisão: sólidos '+spatialStats.solidCandidates+' / voxels '+spatialStats.voxelCandidates+'\\n'+
    'Raycasts: '+spatialStats.raycasts+' | objetos consultados acumulados: '+spatialStats.raycastObjects+'\\n'+
    'Draw calls: '+draw+' | triângulos: '+tri+'\\n'+
    'Geometrias: '+info.memory.geometries+' | texturas: '+info.memory.textures+' | heap: '+mem;
}
