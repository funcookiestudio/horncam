// [HORNCAM] js/weapons/fists.js — desequipar a arma e lutar com os punhos (tecla 3; no celular o botão ARMA tem um 3º estado "PUNHOS").
// Os braços do corpo em 1ª pessoa fazem guarda e socam alternando as mãos (IK até pontos na frente da câmera); o soco acerta os zumbis a até ~1,9 m.
const FIST={on:false,t:-1,h:0,cd:0,done:true,T:.36,HIT:.13,DMG:18};window.FIST=FIST;
function fistSet(on){
  on=!!on;if(FIST.on===on)return;
  if(on&&(!PK.ready||!PK.on||PH.dead||PK.sw>=0||PK.rl||W.rl))return;
  FIST.on=on;FIST.t=-1;FIST.cd=.2;W.trig=false;W.aim=false;PK.hudS='';
  if(typeof pkPivot!=='undefined')pkPivot.visible=!on;
  if(typeof pkAmmo==='function')pkAmmo();
  feed(on?'PUNHOS':(PK.d?PK.d.n+' EQUIPADA':''));
  if(!on){const b=FB.bn;if(b)['upperarmR','upperarmL'].forEach(n=>{if(b[n]&&b[n].userData.p0)b[n].position.copy(b[n].userData.p0)})}}
window.fistSet=fistSet;
addEventListener('keydown',e=>{if(e.repeat||typeof active==='undefined'||!active||GS.mode!=='play')return;
  if(e.code==='Digit3'||e.code==='Numpad3')fistSet(!FIST.on);
  else if(FIST.on&&(e.code==='Digit1'||e.code==='Numpad1'||e.code==='Digit2'||e.code==='Numpad2'))fistSet(false)},true);
function fistPunch(){
  if(FIST.cd>0||FIST.t>=0||PH.dead)return;
  FIST.t=0;FIST.h^=1;FIST.done=false;FIST.cd=.44;
  try{nz(.09,.45,700,.8,2,.25)}catch(e){}}
window.fistPunch=fistPunch;
const FR=new THREE.Raycaster(),FD=new THREE.Vector3(),FO=new THREE.Vector3();
function fistHit(){
  camera.updateMatrixWorld(true);let best=null;
  for(const ox of[0,-.07,.07]){FR.setFromCamera({x:ox,y:-.02},camera);FR.far=1.9;
    const hs=spatialRaycast(FR,hitMeshes,false);for(const h of hs){if(h.object&&h.object.userData&&h.object.userData.zb&&h.object.userData.zb.rig&&h.object.userData.zb.rig.e&&!h.object.userData.zb.rig.e.dead){if(!best||h.distance<best.distance){best=h;FD.copy(FR.ray.direction)}break}}}
  if(!best)return;
  const zb=best.object.userData.zb,e=zb.rig.e;
  window.BAL_DMG=FIST.DMG;window.PUNCH=true;try{dispatchHit(best,FD.clone())}finally{window.BAL_DMG=0;window.PUNCH=false}
  e.x+=FD.x*.3;e.z+=FD.z*.3; // empurrão
  try{nz(.12,.8,260,.8,2,.5);tn(95,40,.12,1)}catch(er){}
  W.rk+=.25;P.pitch=Math.min(1.45,P.pitch+.01)}
onFrame(dt=>{
  if(!FIST.on)return;
  FIST.cd-=dt;
  if(FIST.t>=0){FIST.t+=dt;if(!FIST.done&&FIST.t>=FIST.HIT){FIST.done=true;fistHit()}if(FIST.t>=FIST.T)FIST.t=-1}
  if(PH.dead)fistSet(false)});
// braços: chamado por fp-body.js no lugar do IK da arma
const FC=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
function fistArms(g){
  const b=FB.bn;if(!b)return;const m=camera.matrixWorld.elements,Rr=FC[0].set(m[0],m[1],m[2]),U=FC[1].set(m[4],m[5],m[6]),F=FC[2].set(-m[8],-m[9],-m[10]),cp=camera.position,ax=vmAx(camera);
  const t=FIST.t>=0?Math.min(1,FIST.t/FIST.T):0,e=FIST.t>=0?Math.sin(Math.PI*Math.pow(t,.8)):0,bob=Math.sin(performance.now()*.0016)*.006;
  [['upperarmR','forearmR','handR',1,1],['upperarmL','forearmL','handL',-1,0]].forEach(([a,f,h,sx,idx])=>{
    if(b[a].userData.p0!==undefined)b[a].position.copy(b[a].userData.p0);
    const hit=FIST.t>=0&&FIST.h===idx,k=hit?e:-.08*e;
    const T=new THREE.Vector3().copy(cp).addScaledVector(F,.40+.52*k).addScaledVector(Rr,sx*ax*(.17-.07*k*(hit?1:0))).addScaledVector(U,-.17+.10*k+bob*sx);
    const pole=new THREE.Vector3().copy(cp).addScaledVector(Rr,sx*ax*.6).addScaledVector(U,-.55).addScaledVector(F,-.1);
    rsIK(b[a],b[f],b[h],T,pole,.93,0);
    b[h].traverse(f2=>{if(f2===b[h]||!f2.isBone||!/Finger/.test(f2.name))return;if(f2.userData.rb===undefined)f2.userData.rb=f2.rotation[RS_CURL.ax];f2.rotation[RS_CURL.ax]=f2.userData.rb+(/Finger0/.test(f2.name)?-.9:-1.4)})});
}
window.fistArms=fistArms;
