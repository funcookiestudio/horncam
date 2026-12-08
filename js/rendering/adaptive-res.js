// [HORNCAM] js/rendering/adaptive-res.js — resolução dinâmica no celular: o jogo é desenhado numa textura menor (rt) e esticado na tela pelo filtro de câmera.
// Se o FPS cair abaixo de ~42 por 1,5 s a textura encolhe um pouco (mínimo 36% da tela); se sobrar folga (>56 FPS por 6 s) ela volta a crescer (máximo 55%, o padrão).
// Mesma geometria, árvores, sombras e luzes: só muda a quantidade de pixels, que é o gargalo da maioria dos celulares.
(()=>{
  if(typeof rt==='undefined'||typeof post==='undefined'||typeof onFrame!=='function')return;
  const mob=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<500;
  if(!mob)return;
  let k=.55,ema=1/60,last=performance.now(),lo=0,hi=0;
  const apply=()=>{const w=innerWidth,h=innerHeight;rt.setSize(Math.max(2,Math.floor(w*k)),Math.max(2,Math.floor(h*k)));post.uniforms.res.value.set(rt.width,rt.height)};
  addEventListener('resize',()=>setTimeout(()=>{if(k!==.55)apply()},60));
  onFrame(()=>{
    const now=performance.now(),dt=Math.min(.25,(now-last)/1000);last=now;
    if(typeof active==='undefined'||!active||document.hidden)return;
    ema+=(dt-ema)*.06;const fps=1/ema;
    if(fps<42){hi=0;lo+=dt;if(lo>1.5&&k>.37){k=Math.max(.36,k-.06);apply();lo=0;ema=1/46}}
    else if(fps>56){lo=0;hi+=dt;if(hi>6&&k<.55){k=Math.min(.55,k+.04);apply();hi=0}}
    else{lo=hi=0}
  });
  window.ADRES={k:()=>k};
})();
