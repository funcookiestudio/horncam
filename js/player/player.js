// [HORNCAM] js/player/player.js
// ---------- Jogador ----------
const P={pos:new THREE.Vector3(0,0,87),vel:new THREE.Vector3(),vy:0,y:0,yaw:0,pitch:0,camYaw:0,camPitch:0,
  eye:1.7,bobT:0,bob:0,landKick:0,onGround:true,crouch:false,r:.38};
if(MAP.room){const s0=SPAWN_LIST[0];P.pos.set(s0[0],0,s0[1]);P.yaw=P.camYaw=MAP.room.yaw(s0)} // mapa da autópsia: começa dentro da sala
const input={f:0,s:0,sprint:false,jump:false};
const keys={};
let active=false;

addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(e.code==='KeyF') toggleLight();
  if(e.code==='KeyC') P.crouch=!P.crouch;
  if(e.code==='ControlLeft') P.crouch=true;
  if(e.code==='Space') e.preventDefault();
});
addEventListener('keyup',e=>{keys[e.code]=false; if(e.code==='ControlLeft')P.crouch=false;});
addEventListener('mousemove',e=>{
  if(document.pointerLockElement!==canvas||!active) return;
  const ss_=window.SC_SENS||1; P.yaw-=e.movementX*.0022*ss_; P.pitch=Math.max(-1.45,Math.min(1.45,P.pitch-e.movementY*.0022*ss_));
});
function toggleLight(){flashOn=!flashOn;try{nz(.012,.45,flashOn?3000:2300,2,1,0,'bandpass');tn(flashOn?1500:1100,flashOn?800:600,.02,.07,'square')}catch(e){}flash.intensity=flashOn?2.6:0;if(typeof flashlightLens!=='undefined')flashlightLens.material.color.setHex(flashOn?0xfff4d0:0x3a4442);document.getElementById('fl').textContent=flashOn?'ON':'OFF';if(typeof updAmmo==='function')updAmmo();}

