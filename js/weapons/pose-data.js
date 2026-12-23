// [HORNCAM] js/weapons/pose-data.js — pose de cada arma na mão dos OUTROS jogadores (terceira pessoa)
// Cada arma pode ter ajustes: p [x,y,z] posição da arma (espaço do ombro) · r [x,y,z] rotação (rad)
//   rh/lh [dx,dy,dz,rx,ry,rz,ligado] mão direita/esquerda: deslocamento em relação ao ponto padrão (espaço da arma), rotação da mão (rad) e se a rotação vale
//   sw [d,e] ângulo da asa do cotovelo (rad; + = levanta/afasta do corpo, − = abaixa/aproxima) · el/ell [x,y,z] direção do cotovelo direito/esquerdo (x é o lado, positivo = para fora) · tw [d,e] torção extra dos antebraços (rad) · rc [fração] alcance máximo do braço (menor = cotovelo mais dobrado) · dr/dl [polegar,dedos] curva dos dedos
// Editor: pose.html (sliders + exportar). Ajustes feitos no editor ficam em localStorage 'iod_pose' e valem no jogo neste navegador; para valer para todos, exporte e cole aqui.
// Ajustes do editor ficam em localStorage 'iod_pose'. Cópias antigas (de antes da calibração das mãos) escondiam os padrões novos: só valem se a versão bater.
const PK_POSE_V='5';
function pkEdits(){try{if(localStorage.getItem('iod_pose_v')!==PK_POSE_V)return {};const e=JSON.parse(localStorage.getItem('iod_pose')||'{}');
  // migração única: todas as armas no corpo com altura (p.y) = -0.03, exceto a minigun (cópias salvas no editor também)
  if(localStorage.getItem('iod_pose_y03')!=='1'){for(const k in e){if(k!=='Minigun'&&e[k]&&Array.isArray(e[k].p)&&e[k].p.length>=3)e[k].p[1]=-0.03}localStorage.setItem('iod_pose',JSON.stringify(e));localStorage.setItem('iod_pose_y03','1')}
  return e}catch(e){return {}}}
const PK_POSE={
  Mp5K:{p:[0.13,-0.03,-0.205],r:[0,0,0],rh:[0.045,0.01,0.085,-1.3666,0.1234,-0.0016,1],lh:[-0.085,0.04,-0.145,-0.0766,-1.6466,0.4834,1],el:[0.635,0.55,0.5],ell:[0.555,0.415,0.365],tw:[0,0.02],rc:[0.92],sw:[0,0.985],dr:[0.13,0.685],dl:[0.105,0.445],sh:[0,0,0,-0.04,0.015,-0.025],fl:[0.035,0.175,-0.275]},
  Uzi:{p:[0.13,-0.03,-0.205],r:[0,0,0],rh:[0.045,-0.02,0.025,-1.3666,0.1234,-0.0016,1],lh:[-0.06,0.01,-0.055,0.0684,-1.0516,0.3284,1],el:[0.635,0.55,0.5],ell:[0.555,0.415,0.365],tw:[0,0.02],rc:[0.92],sw:[0,0.985],dr:[0.13,0.685],dl:[0.515,0.805],sh:[0,0,0,-0.04,0.015,-0.025],fl:[0.02,0.132,-0.21]},
  P90:{p:[0.13,-0.03,-0.205],r:[0,0,0],rh:[0.045,-0.02,0.085,-1.3666,0.1234,-0.0016,1],lh:[-0.085,-0.035,-0.055,0.8284,-0.9916,0.3284,1],el:[0.635,0.55,0.5],ell:[0.555,0.415,0.365],tw:[0,0.02],rc:[0.92],sw:[0,0.985],dr:[0.13,0.685],dl:[-0.43,0.805],sh:[0,0,0,-0.04,0.015,-0.025],fl:[0.025,0.11,-0.115]},
  Usp45:{p:[0.05,-0.03,-0.385],r:[0,0,0],rh:[0.045,-0.02,0.07,-1.6516,0.1234,-0.0016,1],lh:[-0.065,-0.04,-0.04,1.1884,-0.0666,0.9484,1],el:[0.635,0.55,0.5],ell:[0.555,0.415,0.365],tw:[0,0.02],rc:[0.92],sw:[0.115,0.115],dr:[0.11,1],dl:[-0.005,0.575],sh:[0,0,0,0,0,0]}, // pose do editor (enviada pelo usuário; o jogo compensa o alcance do braço sozinho)
  VSS:{p:[0.155,-0.03,-0.13],r:[0.03,0,0],rh:[0.055,-0.01,-0.045,0,0,0,0],lh:[-0.005,0.015,-0.075,0,-0.6616,0,1],el:[0.6,0.55,0.5],ell:[0.6,0.55,0.5],tw:[0,0],rc:[0.93],sw:[0,0],dr:[-0.025,0.48],dl:[0.355,0.905],sh:[0,0,0,0,0,0],fl:[0.02,0.13,-0.54]},
  Barrett:{p:[0.125,-0.03,-0.74],r:[0.03,0,0],rh:[0.025,0.065,0.555,-1.5566,0.0984,0.0684,1],lh:[0.065,0.04,-0.025,0.1634,-1.3216,0.0984,1],el:[0.6,0.55,0.5],ell:[0.6,0.55,0.5],tw:[0,0],rc:[0.93],sw:[0,0],dr:[0.24,0.765],dl:[-0.675,0.7],sh:[0,0,0,0,0,0]}, // pose do editor (enviada pelo usuário; o jogo compensa o alcance do braço sozinho)
  L115:{p:[0.21,-0.03,-0.165],r:[0.03,0,0],rh:[0.025,0,-0.015,-1.6516,-0.1966,0.1334,1],lh:[0.32,0,-0.48,0.0684,-1.1566,0.1334,1],el:[0.6,0.55,0.5],ell:[0.6,0.55,0.5],tw:[0,0],rc:[0.93],sw:[0,0],dr:[-0.09,0.765],dl:[-0.6,0.995],sh:[0,0,0,0,0,0]}, // pose do editor (enviada pelo usuário; o jogo compensa o alcance do braço sozinho)
  Kriss:{p:[0.13,-0.03,-0.205],r:[0,0,0],rh:[0.045,-0.02,0.085,-1.3666,0.1234,-0.0016,1],lh:[-0.085,-0.035,-0.055,0.8284,-0.9916,0.3284,1],el:[0.635,0.55,0.5],ell:[0.555,0.415,0.365],tw:[0,0.02],rc:[0.92],sw:[0,0.985],dr:[0.13,0.685],dl:[-0.61,0.805],sh:[0,0,0,-0.04,0.015,-0.025],fl:[0.025,0.115,-0.21]},
  Usp45_Silenced:{p:[.05,-0.03,-.385],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],rh:[.045,-.02,.07,-1.6516,.1234,-.0016,1],lh:[-.065,-.04,-.04,1.1884,-.0666,.9484,1]},
  G36:{fpd:[0,-.135,0],p:[.135,-0.03,-.255],r:[0,.02,.02],rh:[.045,.01,-.025,-1.5316,.2884,-.1216,1],lh:[-.04,.01,-.095,-.1216,-1.0766,-.2066,1],el:[.6,.55,.5],ell:[1.335,.4,-.505],tw:[0,-.145],rc:[.93],sw:[0,0],dr:[-.145,.645],dl:[-.53,.605]}, // pose ajustada no editor (enviada pelo usuário)
  ScarH:{fpd:[0,-.115,-.055],p:[.135,-0.03,-.31],r:[.03,.02,.02],rh:[.055,.005,.065,-1.5316,.2884,-.1216,1],lh:[-.015,.025,-.055,.0684,-1.0766,-.2066,1],el:[.6,.55,.5],ell:[1.335,.4,-.505],tw:[0,-.145],rc:[.93],sw:[0,0],dr:[-.145,.645],dl:[-.595,.78]}, // pose ajustada no editor (enviada pelo usuário)
  M16A4:{fpd:[0,0,0],p:[.135,-0.03,-.255],r:[.03,.02,.02],rh:[.055,-.01,.09,-1.5316,.2884,-.1216,1],lh:[-.105,.01,.1,-.1216,-1.0766,-.2066,1],el:[.6,.55,.5],ell:[1.335,.4,-.505],tw:[0,-.145],rc:[.93],sw:[0,0],dr:[-.145,.645],dl:[-.485,.565]}, // pose ajustada no editor (enviada pelo usuário)
  AK47:{fpd:[0,0,0],p:[0.135,-0.03,-0.255],r:[0.03,0.02,0.02],rh:[0.055,-0.01,0.09,-1.5316,0.2884,-0.1216,1],lh:[-0.085,0.015,0.09,-0.1216,-1.0766,-0.2066,1],el:[0.6,0.55,0.5],ell:[1.8121,-0.269,-0.505],tw:[0,-0.145],rc:[0.93],sw:[0.07,0],dr:[-0.09,0.645],dl:[-0.515,0.795],sh:[0,0,0,-0.122,-0.1725,0],fl:[0.01,0.132,-0.475]},
  Minigun:{p:[0.105,-0.58,-0.41],r:[0.015,0.085,0],rh:[0.04,0.315,0.43,-1.5566,0.1634,-0.2316,1],lh:[-0.015,0.355,0.065,2.7784,0.0684,0.1634,1],el:[0.6,0.55,0.5],ell:[0.835,0.91,0.54],tw:[0,0],rc:[0.93],sw:[-0.255,0.465],dr:[-0.075,0.825],dl:[0.145,1],sh:[0,0,0,-0.065,0.005,0]}, // pose do editor (enviada pelo usuário; o jogo compensa o alcance do braço sozinho)
};
// Calibração numérica: os pontos das mãos que o braço não alcançava (erro > 1 cm; o braço esticava até o limite e a mão só ficava perto da arma)
// foram regravados onde a mão realmente fica, no mesmo lugar visto pelos outros jogadores. Assim o ponto é alcançável e a 1ª pessoa (alcance maior) não desloca a mão.
const PK_REACH={
  Famas:{lh:[-.01,-.015,.1,-0.1216,-1.0766,-0.2066,1]},
  M1Garand:{lh:[-.01,-.015,.1,-0.1216,-1.0766,-0.2066,1]},
  Spas12:{lh:[-.01,-.015,.1,0,0,0,0]},
  AA12:{rh:[0.016,0.009,0.079,0,0,0,0],lh:[-.01,-.015,.1,0,0,0,0]},
  M249:{rh:[0.004,0.002,0.012,0,0,0,0],lh:[-.01,-.015,.1,0,0,0,0]},
  M60:{rh:[0.004,0.002,0.012,0,0,0,0],lh:[-.01,-.015,.1,0,0,0,0]},

};
for(const k in PK_REACH)PK_POSE[k]=Object.assign(PK_POSE[k]||{},PK_REACH[k]);
// Poses calibradas no editor com o personagem GREG (colar do editor: EXPORTAR). Valem sobre os padrões acima; ajustes salvos no navegador ('iod_pose') ainda têm prioridade.
const PK_GREG={
  Sten:{"p":[0.13,-0.03,0.01],"r":[0,0,0],"rh":[0.045,0.04,-0.14,-1.3666,0.1234,-0.0016,1],"lh":[-0.085,-0.035,-0.105,0.8284,-0.9916,0.3284,1],"el":[0.635,0.55,0.5],"ell":[0.555,0.415,0.365],"tw":[0,0.02],"rc":[0.92],"sw":[0,0.985],"dr":[0.13,0.685],"dl":[0.11,0.805],"sh":[0,0,0,-0.04,0.015,-0.025],"fl":[0.075,0.155,-0.49]},
  VSS:{"p":[0.155,-0.03,-0.13],"r":[0.03,0,0],"rh":[0.02,0.005,-0.06,0,0.3484,0,1],"lh":[-0.005,0.015,-0.075,0,-0.6616,0,1],"el":[0.6,0.55,0.5],"ell":[0.6,0.55,0.5],"tw":[0,0],"rc":[0.93],"sw":[0,0],"dr":[-0.025,0.48],"dl":[0.355,0.905],"sh":[0,0,0,0,0,0],"fl":[0.02,0.13,-0.54]},
  AK47:{"p":[0.135,-0.03,-0.255],"r":[0.03,0.02,0.02],"rh":[0.055,-0.01,0.09,-1.5316,0.2884,-0.1216,1],"lh":[-0.04,0.015,0.09,-0.1216,-1.0766,-0.2066,1],"el":[0.6,0.55,0.5],"ell":[1.8121,-0.269,-0.505],"tw":[0,-0.145],"rc":[0.93],"sw":[0.07,0],"dr":[-0.09,0.645],"dl":[-0.515,0.795],"sh":[0,0,0,-0.122,-0.1725,0],"fl":[0.01,0.132,-0.475]},
  Glock17:{"p":[0.05,-0.03,-0.385],"r":[0,0,0],"rh":[0.045,0.005,0.07,-1.6516,0.1234,-0.0016,1],"lh":[-0.065,-0.015,-0.03,1.1884,-0.0666,0.9484,1],"el":[0.635,0.55,0.5],"ell":[0.555,0.415,0.365],"tw":[0,0.02],"rc":[0.92],"sw":[0.115,0.115],"dr":[0.11,1],"dl":[-0.005,0.575],"sh":[0,0,0,0,0,0],"fl":[0.03,0.12,-0.135]},
  Deagle:{"p":[0.05,-0.03,-0.385],"r":[0,0,0],"rh":[0.045,0.005,0.07,-1.6516,0.1234,-0.0016,1],"lh":[-0.065,-0.015,-0.03,1.1884,-0.0666,0.9484,1],"el":[0.635,0.55,0.5],"ell":[0.555,0.415,0.365],"tw":[0,0.02],"rc":[0.92],"sw":[0.115,0.115],"dr":[0.11,1],"dl":[-0.005,0.575],"sh":[0,0,0,0,0,0],"fl":[0.02,0.13,-0.165]},
  LugerP08:{"p":[0.05,-0.03,-0.385],"r":[0,0,0],"rh":[0.045,0.005,0.07,-1.6516,0.1234,-0.0016,1],"lh":[-0.065,-0.015,-0.03,1.1884,-0.0666,0.9484,1],"el":[0.635,0.55,0.5],"ell":[0.555,0.415,0.365],"tw":[0,0.02],"rc":[0.92],"sw":[0.115,0.115],"dr":[0.11,1],"dl":[-0.005,0.575],"sh":[0,0,0,0,0,0],"fl":[0.02,0.11,-0.14]},
  Usp45:{"p":[0.05,-0.03,-0.385],"r":[0,0,0],"rh":[0.045,-0.02,0.07,-1.6516,0.1234,-0.0016,1],"lh":[-0.065,-0.04,-0.04,1.1884,-0.0666,0.9484,1],"el":[0.635,0.55,0.5],"ell":[0.555,0.415,0.365],"tw":[0,0.02],"rc":[0.92],"sw":[0.115,0.115],"dr":[0.11,1],"dl":[-0.005,0.575],"sh":[0,0,0,0,0,0],"fl":[0.02,0.09,-0.14]},
  PPHS:{"p":[0.13,-0.03,-0.085],"r":[0,0,0],"rh":[0.04,0.03,-0.085,-1.3666,0.1234,-0.0016,1],"lh":[-0.085,-0.035,-0.095,0.8284,-0.9916,0.3284,1],"el":[0.635,0.55,0.5],"ell":[0.555,0.415,0.365],"tw":[-0.385,0.02],"rc":[0.92],"sw":[0,0.985],"dr":[0.13,0.685],"dl":[0.21,0.85],"sh":[0,0,0,-0.04,0.015,-0.025],"fl":[0.02,0.145,-0.475]},
  M16A4:{"p":[0.135,-0.03,-0.255],"r":[0.03,0.02,0.02],"rh":[0.055,0.005,0.075,-1.5316,0.2884,-0.1216,1],"lh":[-0.105,0.01,0.1,-0.1216,-1.0766,-0.2066,1],"el":[0.6,0.55,0.5],"ell":[1.335,0.4,-0.505],"tw":[0,-0.145],"rc":[0.93],"sw":[0,0],"dr":[-0.145,0.645],"dl":[-0.485,0.565],"sh":[0,0,0,0,0,0],"fl":[0.045,0.132,-0.4]},
  G36:{"p":[0.135,-0.06,-0.165],"r":[0,0.02,0.02],"rh":[0.045,0.01,-0.025,-1.5316,0.2884,-0.1216,1],"lh":[-0.075,0.01,-0.095,-0.1216,-1.0766,-0.2066,1],"el":[0.6,0.55,0.5],"ell":[1.335,0.4,-0.505],"tw":[0,-0.145],"rc":[0.93],"sw":[0,0],"dr":[-0.145,0.645],"dl":[-0.53,0.605],"sh":[0,0,0,0,0,0],"fl":[0.025,0.17,-0.475]},
  ScarH:{"p":[0.135,-0.05,-0.225],"r":[0.03,0.02,0.02],"rh":[0.055,0.005,0.065,-1.5316,0.2884,-0.1216,1],"lh":[-0.075,0.04,0.005,0.0684,-1.0766,-0.2066,1],"el":[0.6,0.55,0.5],"ell":[1.335,0.4,-0.505],"tw":[0,-0.145],"rc":[0.93],"sw":[0,0],"dr":[-0.145,0.645],"dl":[-0.595,0.78],"sh":[0,0,0,0,0,0],"fl":[0.03,0.165,-0.34]},
  Famas:{"p":[0.135,-0.03,-0.255],"r":[0.03,0.02,0.02],"rh":[0.025,0.01,0.09,-1.5316,0.2884,-0.1216,1],"lh":[-0.085,0.025,0.1,-0.1216,-1.0766,-0.2066,1],"el":[0.6,0.55,0.5],"ell":[1.335,0.4,-0.505],"tw":[0,-0.145],"rc":[0.93],"sw":[0,0],"dr":[-0.145,0.645],"dl":[-0.61,0.98],"sh":[0,0,0,0,0,0],"fl":[0.025,0.125,-0.21]},
  M1Garand:{"p":[0.135,-0.015,-0.075],"r":[0.03,0.02,0.02],"rh":[0.04,0.025,-0.115,-1.5316,0.2884,-0.1216,1],"lh":[-0.085,0.01,0.025,-0.1216,-1.0766,-0.2066,1],"el":[0.6,0.55,0.5],"ell":[1.335,0.4,-0.505],"tw":[0,-0.145],"rc":[0.93],"sw":[0,0],"dr":[0.285,1],"dl":[-0.36,0.8],"sh":[0,0,0,0,0,0],"fl":[0.025,0.135,-0.565]},
  Spas12:{"p":[0.14,-0.23,-0.045],"r":[0.03,0,0],"rh":[0.04,0.04,0.085,-1.6466,-0.0416,-0.0016,1],"lh":[-0.075,0,-0.03,0,-1.2016,-0.1916,1],"el":[0.6,0.55,0.5],"ell":[0.6,0.55,0.5],"tw":[0,0],"rc":[0.93],"sw":[0,0],"dr":[-0.055,0.55],"dl":[-0.6,0.89],"sh":[0,0,0,0,0,0],"fl":[0.03,0.22,-0.59]},
  AA12:{"p":[0.14,-0.19,-0.36],"r":[0.03,0,0],"rh":[0.025,0.04,0.185,-1.6466,-0.0416,-0.0016,1],"lh":[-0.015,0.055,-0.03,0,-1.2016,-0.1916,1],"el":[0.6,0.55,0.5],"ell":[0.6,0.55,0.5],"tw":[0,0],"rc":[0.93],"sw":[0,0],"dr":[-0.34,1],"dl":[-0.79,0.89],"sh":[0,0,0,0,0,0],"fl":[0.03,0.22,-0.295]}
};
for(const k in PK_GREG)PK_POSE[k]=Object.assign(PK_POSE[k]||{},PK_GREG[k]);
function pkPoseBase(t,I){
  const long=t==='rifle'||t==='shotgun'||t==='sniper';
  let p=[.1,-.2,-.32],r=[0,0,0];
  if(t==='pistol')p=[.05,-.17,-.45];
  else if(t==='smg')p=[.13,-.04,-.205];
  else if(long){p=[.06,-.005,Math.max(-.66,-.13-(I?I.rearZ:.4))];r=[.03,0,0]}
  else if(t==='minigun')p=[.04,-.235,-.4];
  if(t==='rifle')return {fpd:[0,0,0],p:[.135,-0.03,-.255],r:[.03,.02,.02],rh:[.055,-.01,.09,-1.5316,.2884,-.1216,1],lh:[-.005,.035,-.02,-.1216,-1.0766,-.2066,1],el:[.6,.55,.5],ell:[1.335,.4,-.505],tw:[0,-.145],rc:[.93],sw:[0,0],dr:[-.145,.645],dl:[-.36,.565]}; // pose ajustada no editor (AK47) para todos os fuzis de assalto
  if(t==='pistol')return {p:[.05,-0.03,-.385],r:[0,0,0],rh:[.045,.005,.07,-1.6516,.1234,-.0016,1],lh:[-.065,-.015,-.03,1.1884,-.0666,.9484,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[.115,.115],dr:[.11,1],dl:[-.005,.575],sh:[0,0,0,0,0,0]}; // pose ajustada no editor (Glock17) para todas as pistolas e personagens
  if(t==='smg')return {p:[.13,-0.03,-.205],r:[0,0,0],rh:[.045,-.02,.085,-1.3666,.1234,-.0016,1],lh:[-.085,-.035,-.055,.8284,-.9916,.3284,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[0,.985],dr:[.13,.685],dl:[-.61,.805],sh:[0,0,0,-.04,.015,-.025]}; // pose ajustada no editor (Kriss) para todas as submetralhadoras
  return {p,r,rh:[0,0,0,0,0,0,0],lh:[0,0,0,0,0,0,0],el:[.6,.55,.5],ell:[.6,.55,.5],tw:[0,0],rc:[.93],sw:[0,0],dr:[-.6,-1],dl:[-.6,-1]}}
function pkPoseFor(key,t,I){
  const b=pkPoseBase(t,I),o=(PK_POSE[key]||{});let u={};
  {const j=pkEdits();u=j[key]||{}}
  if(!b.fl)b.fl=[.052,.132,-.475]; // lanterna no espaço da arma [x,y,z] (padrão: lado direito do cano)
  for(const k of ['p','r','rh','lh','el','ell','tw','rc','sw','dr','dl','fpd','sh','fl']){const v=u[k]||o[k];if(v){const c=v.slice();if((k==='rh'||k==='lh')&&c.length<7){c.length=7;for(let i=0;i<7;i++)if(c[i]===undefined)c[i]=0}b[k]=c}}
  return b}

// Pose do relógio levantado (1ª pessoa): ponto da mão esquerda em relação à câmera [frente, direita, cima] em metros. pc = teclado/mouse · tc = celular.
// Editor: pose.html > RELÓGIO (guarda em localStorage 'iod_watch'; para valer para todos, exporte e cole aqui).
const PK_WATCH={pc:[0.115,0.125,0.02],tc:[0.135,0.1,-0.025],ar:{ep:[0.125,-1.255,0.926],sc:[-0.385,-0.342,0.034],sw:2.2,tw:0.91,hr:[1.2434,-0.6116,1.6034,1]}}; // ar = braço esquerdo, tudo no espaço da CÂMERA (igual no editor e no jogo): ep ponto do cotovelo · sc ombro · sw asa · tw torção · hr mão [rotX,rotY,rotZ,ligado]
try{const w=JSON.parse(localStorage.getItem('iod_watch')||'null');if(w){if(Array.isArray(w.pc)&&w.pc.length===3)PK_WATCH.pc=w.pc.map(Number);if(Array.isArray(w.tc)&&w.tc.length===3)PK_WATCH.tc=w.tc.map(Number);if(w.ar&&Array.isArray(w.ar.ep)&&Array.isArray(w.ar.sc)&&Array.isArray(w.ar.hr))PK_WATCH.ar={ep:w.ar.ep.map(Number),sc:w.ar.sc.map(Number),sw:+w.ar.sw||0,tw:+w.ar.tw||0,hr:w.ar.hr.map(Number)}
  // migração única: relógio mais para a direita da tela (centralizar): mão (PC +10 cm, celular +8 cm) e ombro +10 cm nos ajustes já salvos
  if(w&&localStorage.getItem('iod_watch_dx')!=='1'){PK_WATCH.pc[1]+=.1;PK_WATCH.tc[1]+=.08;PK_WATCH.ar.sc[0]+=.1;localStorage.setItem('iod_watch',JSON.stringify(PK_WATCH))}
  localStorage.setItem('iod_watch_dx','1');
}}catch(e){}
// compensação de proporção da tela: FOV vertical fixo (80°) → janela mais estreita que 16:9 tem FOV horizontal menor; os deslocamentos laterais do viewmodel são multiplicados por ax (igual no jogo e no editor)
function vmAx(c){const a=(c&&c.aspect)||window.ED_ASP||16/9;return Math.min(1,a/(16/9))}
function pkWatchCam(c){Object.defineProperty(PK_WATCH.ar,'cam',{value:c,writable:true,configurable:true,enumerable:false});Object.defineProperty(PK_WATCH.ar,'ax',{value:vmAx(c),writable:true,configurable:true,enumerable:false});return PK_WATCH.ar} // ax: janela mais estreita que 16:9 encolhe o FOV horizontal; o deslocamento lateral é reduzido igual para o relógio cair no mesmo lugar da tela que no editor // câmera de referência (não entra no JSON salvo/exportado)
