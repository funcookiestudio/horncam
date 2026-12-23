// [HORNCAM] js/ui/touch-extras.js
// Botões de toque extras: ENTRAR/SAIR de veículo + CÂMERA, ZOOM +/− da luneta, ATADURA e CALMANTE.
// (O segundo botão de FOGO, à esquerda, é só HTML: m4a1.js e touch-controls.js tratam todo .btn[data-a="fire"].)
(function(){
const $=s=>document.querySelector(s),bveh=$('#btn-veh'),bcam=$('#btn-cam'),zin=$('.btn[data-a="zin"]'),zout=$('.btn[data-a="zout"]'),
  band=$('.btn[data-a="band"]'),pill=$('.btn[data-a="pill"]'),lbl=$('#vehLbl');
if(!bveh)return;
const tap=(b,fn)=>b&&b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{fn()}catch(er){console.warn('[touch]',er)}});
tap(bveh,()=>{if(window.VEH&&VEH.toggle)VEH.toggle()});
tap(bcam,()=>{if(window.VEH&&VEH.cur)VEH.cam^=1});
tap(zin,()=>{if(typeof SCOPE!=='undefined'&&SCOPE.cur)scZoom(1)});
tap(zout,()=>{if(typeof SCOPE!=='undefined'&&SCOPE.cur)scZoom(-1)});
tap(band,()=>{if(window.VEH&&VEH.cur)return;if(window.LOOT&&LOOT.bandStart)LOOT.bandStart()});
tap(pill,()=>{if(window.VEH&&VEH.cur)return;if(typeof MOD!=='undefined'&&MOD.pillUse)MOD.pillUse()});
const st={};const setShow=(b,k,on)=>{if(st[k]!==on){st[k]=on;b.classList.toggle('show',on)}};
onFrame(()=>{
  if(typeof active==='undefined'||!active||GS.mode!=='play')return;
  const V=window.VEH,drv=!!(V&&V.cur),n=!!(V&&!drv&&V.near&&V.near()&&!PH.dead);
  setShow(bveh,'veh',drv||n);setShow(bcam,'cam',drv);
  const t=drv?'SAIR':'ENTRAR';if(lbl.textContent!==t)lbl.textContent=t;
  const sc=typeof SCOPE!=='undefined'&&SCOPE.cur&&typeof SC_DEF!=='undefined'&&SC_DEF[SCOPE.cur]&&SC_DEF[SCOPE.cur].z.length>1&&!drv;
  setShow(zin,'zi',!!sc);setShow(zout,'zo',!!sc)});
})();
