// [HORNCAM] js/core/frame-hooks.js
// ---------- Tarefas por quadro ----------
// Em vez de cada módulo abrir o seu próprio requestAnimationFrame (cada um com o seu dt e fora do limite de 60 FPS),
// registre `onFrame(dt=>{...})`. O tick (core/loop.js) chama todas, na ordem de registro, com o dt já limitado.
// Uma tarefa que lança erro é registrada uma vez no console e não derruba as outras nem o desenho do quadro.
const FRAME_HOOKS=[];
function onFrame(fn){FRAME_HOOKS.push(fn);return fn}
function runFrameHooks(dt){for(let i=0;i<FRAME_HOOKS.length;i++){const h=FRAME_HOOKS[i];try{h(dt)}catch(e){if(!h.bad){h.bad=true;console.error('[frame]',e)}}}}

// Funções públicas de módulos opcionais (fusíveis e pílulas): MOD.fbSet(...), MOD.pillTake(...). Quem chama sem o módulo carregado checa `typeof MOD.nome==='function'`.
const MOD={};
