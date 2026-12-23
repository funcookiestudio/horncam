// [HORNCAM] js/core/map-contract.js
// ---------- Contrato entre o jogo e o mapa ativo ----------
// MAP.day   só no mapa de dia (ilha): { hemi } = intensidade da luz do céu; desliga neblina densa, lua, postes e sujeira
// MAP.id    'galpao' | 'autopsia' | 'sanatorio' | 'ilha' (vem de window.MAPA, definido em index.html)
// MAP.room  null nos galpões. Na sala de autópsia, o mapa preenche com { cx, cz, W, D, k, inside(x,z), yaw(spawn) }:
//           k = nível de luz da sala (0 a 1), inside = ponto dentro da sala, yaw = direção inicial do spawn.
// Mapas com andares (sanatório) também definem MAP.groundAt(x,z,y) -> altura do chão sob o jogador (player/update.js) e sólidos com `fy` (altura do andar).
// Quem precisa saber "estou numa sala fechada sem volume de luz?" consulta MAP.room, sem checar globais de mapa.
// DEBUG liga as teclas F3 a F10 e o painel de desempenho (?debug=1 ou ?perf=1).
const DEBUG=/[?&](debug|perf)=1/.test(location.search);
// MODO DE TESTE (OPÇÕES > MODO TESTE, salvo em 'iod_test'; ligado também com ?debug=1): libera as teclas de teste, os atalhos de veículo, o editor de pose e o botão DBG.
// Desligado (padrão), as teclas de teste não chegam a nenhum módulo: K dano · L cura · U sanidade/recarga vazia · Y O P animações da AK · M animações MW · N fusível · H apagão · J interferência.
const TEST={on:DEBUG,keys:/^Key[KLUYOPMNHJ]$/};
try{if(localStorage.getItem('iod_test')==='1')TEST.on=true}catch(e){}
TEST.set=v=>{TEST.on=!!v;try{localStorage.setItem('iod_test',v?'1':'0')}catch(e){}document.body.classList.toggle('test',TEST.on);const b=document.getElementById('opttest');if(b){b.textContent=TEST.on?'LIGADO':'DESLIGADO';b.classList.toggle('on',TEST.on)}};
{const v=TEST.on;document.body.classList.toggle('test',v);const b=document.getElementById('opttest');if(b){b.textContent=v?'LIGADO':'DESLIGADO';b.classList.toggle('on',v);b.addEventListener('click',()=>TEST.set(!TEST.on))}}
addEventListener('keydown',e=>{if(!TEST.on&&TEST.keys.test(e.code)&&e.target.tagName!=='INPUT')e.stopImmediatePropagation()},true);
const MAP={id:window.MAPA||'galpao',room:null};
