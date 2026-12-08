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
const MAP={id:window.MAPA||'galpao',room:null};
