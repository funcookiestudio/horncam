// [HORNCAM] js/ui/start-flow.js
// ---------- Fluxo da tela inicial: overlay #ov, boot da câmera, ajuda e captura do mouse ----------
// A tela inicial (sala de monitores, menu-scene.js) é separada do jogo (scene/camera). Estados em GS (core/game-state.js):
// menu -> intro (zoom na TV + chiado, ui/intro-transition.js) -> play (câmera do jogador).
const ov=document.getElementById('ov');
let aliveT=0,hudReady=false,unlockForResp=false,bootTm=0;
const hudEl=document.getElementById('hud'),bootEl=document.getElementById('boot');
// câmera desligada -> liga (abertura tipo CRT + sinal voltando), depois o HUD aparece
function startBoot(){
  aliveT=0;hudReady=false;hudEl.classList.remove('on');
  bootEl.classList.remove('go');void bootEl.offsetWidth;bootEl.classList.add('go');
  try{DA.back=true;DA.sig=1;DA.vis=1;}catch(e){}
  // som de iniciar removido
  clearTimeout(bootTm);bootTm=setTimeout(()=>{hudReady=true;bootEl.classList.remove('go');},1150);
}
function placeMapsel(){ // a escolha de mapa ocupa o lugar de INICIAR/MULTIPLAYER sem mexer no resto do menu
  const ms=document.getElementById('mapsel'),h=ov.querySelector('h1'),sb=document.getElementById('startbtn');
  ms.style.top=sb.offsetTop+'px';ms.style.left=h.offsetLeft+'px';ms.style.width=h.offsetWidth+'px'}
addEventListener('resize',()=>{if(ov.classList.contains('pick'))placeMapsel()});
if(ov.classList.contains('pick'))requestAnimationFrame(placeMapsel);
const mapGo=document.getElementById('mapgo'),mapBtns=[...document.querySelectorAll('#mapsel button[data-m]')];
let pickMap=null;
function selectMap(id){
  // em sala (multiplayer) o mapa é o da sala: trocar recarregaria a página e derrubaria a conexão
  if(id&&typeof NET!=='undefined'&&NET.on&&id!==window.MAPA){id=window.MAPA;try{setStatus('Você está numa sala de '+(id==='autopsia'?'SALA DE AUTÓPSIA':'GALPÕES')+'. Para jogar outro mapa, saia da sala (recarregue a página) e crie a sala nesse mapa.')}catch(x){}}
  pickMap=id;mapBtns.forEach(b=>b.classList.toggle('on',b.dataset.m===id));mapGo.disabled=!id;menuFocus(id)} // câmera vai ao monitor e IR fica ativo
function openPick(){charOpen(()=>loadoutOpen(startMap,openPick))} // personagem → loadout (VOLTAR no loadout reabre o personagem) → jogo
function startMap(){ // IR: o mapa já carregado começa; outro mapa recarrega a página (o jogo carrega 1 mapa por vez)
  if(pickMap===window.MAPA){
    // o pedido de captura do mouse precisa nascer do toque/clique do usuário; a transição roda depois
    if(!isTouch&&canvas.requestPointerLock)canvas.requestPointerLock();
    introBegin();return}
  try{sessionStorage.setItem('iod_pick',pickMap)}catch(x){}
  try{location.hash=pickMap}catch(x){}location.reload()}
if(window.IOD_SEL){selectMap(window.IOD_SEL);}
ov.addEventListener('click',e=>{
  if(GS.mode!=='menu')return;
  if(e.target.closest('#startbtn')){placeMapsel();ov.classList.add('pick');selectMap(NET.on?window.MAPA:'galpao');return} // INICIAR abre a escolha de mapa (um botão por monitor)
  if(e.target.closest('#mapback')){ov.classList.remove('pick');pickMap=null;mapBtns.forEach(b=>b.classList.remove('on'));mapGo.disabled=true;menuUnfocus();return}
  const mb=e.target.closest('#mapsel button[data-m]');if(mb){selectMap(mb.dataset.m);return}
  if(e.target.closest('#mapgo')&&pickMap)openPick(); // IR abre a seleção de personagem; CONFIRMAR inicia
});
{const hp=document.getElementById('help'),hs=v=>hp.classList.toggle('show',v);
  document.getElementById('helpbtn').addEventListener('click',()=>hs(true));
  document.getElementById('helpclose').addEventListener('click',()=>hs(false));
  hp.addEventListener('click',e=>{if(e.target===hp)hs(false);});
  addEventListener('keydown',e=>{if(e.code==='Escape')hs(false);});}
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas)unlockForResp=false;
  // Esc (o navegador solta o mouse) durante a partida: abre o painel de opções, sem voltar à tela inicial; FECHAR recaptura o mouse
  if(!isTouch&&document.pointerLockElement!==canvas&&!unlockForResp&&GS.mode==='play'&&active&&!(typeof PH!=='undefined'&&PH.dead)&&window.optOpen){window.optOpen(true);return}
  if(!isTouch&&document.pointerLockElement!==canvas&&!unlockForResp&&GS.mode!=='outro'){introCancel();GS.mode='menu';ov.style.display='flex';active=false;}
});
document.addEventListener('pointerlockerror',()=>{if(unlockForResp&&!PH.dead){unlockForResp=false;introCancel();GS.mode='menu';ov.style.display='flex';active=false;}});
