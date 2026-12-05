// [HORNCAM] js/player/vulto.js — vulto = um dos personagens atuais (CHARS), sorteado a cada aparição, em silhueta escura
// vultoNew(): grupo vazio com .material (preto, transparente; quem usa controla .material.opacity). vultoRoll(g): põe nele um personagem sorteado.
// Mantém 2 modelos já carregados de reserva (carregar na hora demora mais que a aparição, ~2 s).
const VUL={pool:[],busy:0,wait:[]};
function vultoFill(){
  if(typeof CHARS==='undefined'||typeof csLoader!=='function')return;
  while(VUL.pool.length+VUL.busy<2){
    VUL.busy++;const c=CHARS[Math.floor(Math.random()*CHARS.length)];
    csLoader().then(()=>csGLB(c.f)).then(gl=>{VUL.busy--;VUL.pool.push({c,gl});
      const w=VUL.wait.shift();if(w)vultoRoll(w)}).catch(e=>{VUL.busy--;console.warn('vulto',e)})}}
function vultoNew(){
  const g=new THREE.Group();
  g.material=new THREE.MeshBasicMaterial({color:0x050505,transparent:true,opacity:0,depthWrite:false,fog:false});
  vultoFill();return g}
function vultoRoll(g){
  const it=VUL.pool.shift();
  if(!it){if(!VUL.wait.includes(g))VUL.wait.push(g);vultoFill();return}
  const c=it.c,gl=it.gl;
  for(const k of g.children.slice())g.remove(k);
  const o=gl.scene;csFix(o);o.updateMatrixWorld(true);
  o.traverse(m=>{if(m.isMesh){m.material=g.material;m.renderOrder=5;m.frustumCulled=false}});
  const b=new THREE.Box3().setFromObject(o),h=(b.max.y-b.min.y)||1,s=(c.f==='little_boy_B'?1.2:c.f==='elder_Female_A'?1.62:1.8)/h;
  const w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;g.add(w);
  const clip=gl.animations.find(a=>/^idle_/.test(a.name))||gl.animations[0];
  g.userData.mx=clip?new THREE.AnimationMixer(o):null;if(clip)g.userData.mx.clipAction(clip).play();
  vultoFill()}
function vultoStep(g,dt){const m=g&&g.userData.mx;if(m&&g.visible)m.update(dt)}
