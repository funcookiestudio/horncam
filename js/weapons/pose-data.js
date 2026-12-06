// [HORNCAM] js/weapons/pose-data.js — pose de cada arma na mão dos OUTROS jogadores (terceira pessoa)
// Cada arma pode ter ajustes: p [x,y,z] posição da arma (espaço do ombro) · r [x,y,z] rotação (rad)
//   rh/lh [dx,dy,dz,rx,ry,rz,ligado] mão direita/esquerda: deslocamento em relação ao ponto padrão (espaço da arma), rotação da mão (rad) e se a rotação vale
//   sw [d,e] ângulo da asa do cotovelo (rad; + = levanta/afasta do corpo, − = abaixa/aproxima) · el/ell [x,y,z] direção do cotovelo direito/esquerdo (x é o lado, positivo = para fora) · tw [d,e] torção extra dos antebraços (rad) · rc [fração] alcance máximo do braço (menor = cotovelo mais dobrado) · dr/dl [polegar,dedos] curva dos dedos
// Editor: pose.html (sliders + exportar). Ajustes feitos no editor ficam em localStorage 'iod_pose' e valem no jogo neste navegador; para valer para todos, exporte e cole aqui.
const PK_POSE={
  Mp5K:{p:[.06,-.205,-.16],r:[0,0,0],rh:[.06,.01,.085,-1.3666,.1234,-.0016,1],lh:[.17,-.035,-.4,.1234,-.9916,.3284,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[0,.985],dr:[.13,.685],dl:[.015,.805]},
  Glock17:{p:[.05,-.175,-.385],r:[0,0,0],rh:[.045,.005,.07,-1.6516,.1234,-.0016,1],lh:[.135,-.16,-.4,1.3634,-.1666,.9484,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[0,.985],dr:[.11,.685],dl:[-.005,.725]},
  Usp45:{p:[.05,-.175,-.385],r:[0,0,0],rh:[.045,-.03,.07,-1.6516,.1234,-.0016,1],lh:[.135,-.2,-.4,1.3634,-.1666,.9484,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[0,.985],dr:[.11,.685],dl:[-.005,.725]},
  Minigun:{p:[.185,-.605,-.36],r:[.015,.085,0],rh:[.175,.13,.3,-1.5566,.1634,-.2316,1],lh:[.2,.095,-.4,2.4134,-.1666,.1634,1],el:[.6,.55,.5],ell:[.6,.55,.5],tw:[0,0],rc:[.93],sw:[0,0],dr:[-.265,1],dl:[.145,.465]},
  Usp45_Silenced:{rh:[.045,-.03,.07,-1.6516,.1234,-.0016,1],lh:[.135,-.2,-.4,1.3634,-.1666,.9484,1]} // ajustada no editor: mãos 3 cm/4 cm mais baixas que o padrão de pistola
};
function pkPoseBase(t,I){
  const long=t==='rifle'||t==='shotgun'||t==='sniper';
  let p=[.1,-.2,-.32],r=[0,0,0];
  if(t==='pistol')p=[.05,-.17,-.45];
  else if(t==='smg')p=[.09,-.18,-.36];
  else if(long){p=[.14,-.17,Math.max(-.56,-.03-(I?I.rearZ:.4))];r=[.03,0,0]}
  else if(t==='minigun')p=[.12,-.4,-.3];
  if(t==='rifle')return {p:[.185,-.07,-.155],r:[.03,.02,.02],rh:[.055,-.01,.09,-1.5316,.2884,-.1216,1],lh:[-.005,.035,-.02,-.1216,-1.0766,-.2066,1],el:[.6,.55,.5],ell:[1.335,.4,-.505],tw:[0,-.145],rc:[.93],sw:[0,0],dr:[-.145,.645],dl:[-.36,.565]}; // pose ajustada no editor (AK47) para todos os fuzis de assalto
  if(t==='pistol')return {p:[.05,-.175,-.385],r:[0,0,0],rh:[.045,.005,.07,-1.6516,.1234,-.0016,1],lh:[.135,-.16,-.4,1.3634,-.1666,.9484,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[0,.985],dr:[.11,.685],dl:[-.005,.725]}; // pose ajustada no editor (Glock17) para todas as pistolas 
  if(t==='smg')return {p:[.06,-.205,-.16],r:[0,0,0],rh:[.06,.01,.085,-1.3666,.1234,-.0016,1],lh:[.17,-.035,-.4,.1234,-.9916,.3284,1],el:[.635,.55,.5],ell:[.555,.415,.365],tw:[0,.02],rc:[.92],sw:[0,.985],dr:[.13,.685],dl:[.015,.805]}; // pose ajustada no editor (MP5K) para todas as submetralhadoras
  return {p,r,rh:[0,0,0,0,0,0,0],lh:[0,0,0,0,0,0,0],el:[.6,.55,.5],ell:[.6,.55,.5],tw:[0,0],rc:[.93],sw:[0,0],dr:[-.6,-1],dl:[-.6,-1]}}
function pkPoseFor(key,t,I){
  const b=pkPoseBase(t,I),o=(PK_POSE[key]||{});let u={};
  try{const j=JSON.parse(localStorage.getItem('iod_pose')||'{}');u=j[key]||{}}catch(e){}
  for(const k of ['p','r','rh','lh','el','ell','tw','rc','sw','dr','dl']){const v=u[k]||o[k];if(v){const c=v.slice();if((k==='rh'||k==='lh')&&c.length<7){c.length=7;for(let i=0;i<7;i++)if(c[i]===undefined)c[i]=0}b[k]=c}}
  return b}
