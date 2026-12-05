// [HORNCAM] js/player/vulto.js — vulto = um dos personagens atuais (CHARS), sorteado a cada aparição, em silhueta escura
// vultoNew(): grupo vazio com .material (preto, transparente; quem usa controla .material.opacity). vultoRoll(g): sorteia outro personagem e põe nele.
function vultoNew(){
  const g=new THREE.Group();
  g.material=new THREE.MeshBasicMaterial({color:0x050505,transparent:true,opacity:0,depthWrite:false,fog:false});
  g.userData.tok=0;return g}
function vultoRoll(g){
  if(!g||typeof CHARS==='undefined'||typeof csLoader!=='function')return;
  const c=CHARS[Math.floor(Math.random()*CHARS.length)],tok=++g.userData.tok;
  csLoader().then(()=>csGLB(c.f)).then(gl=>{
    if(tok!==g.userData.tok)return;
    for(const k of g.children.slice())g.remove(k);
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);
    o.traverse(m=>{if(m.isMesh){m.material=g.material;m.renderOrder=5;m.frustumCulled=false}});
    const b=new THREE.Box3().setFromObject(o),h=(b.max.y-b.min.y)||1,s=(c.f==='little_boy_B'?1.2:c.f==='elder_Female_A'?1.62:1.8)/h;
    const w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;g.add(w);
    const clip=gl.animations.find(a=>/^idle_/.test(a.name))||gl.animations[0];
    if(clip){g.userData.mx=new THREE.AnimationMixer(o);g.userData.mx.clipAction(clip).play()}
  }).catch(e=>console.warn('vulto',e))}
function vultoStep(g,dt){const m=g&&g.userData.mx;if(m&&g.visible)m.update(dt)}
