// [HORNCAM] js/player/flashlight.js
// ---------- Lanterna presa ao corpo (antes declarada em world/breaker-panels.js) ----------
const flash=new THREE.SpotLight(0xfff2d0,0,30,Math.PI/6,.5,1.2);
flash.position.set(0,0,0); flash.target.position.set(0,0,-1);
camera.add(flash); camera.add(flash.target);
let flashOn=false;
