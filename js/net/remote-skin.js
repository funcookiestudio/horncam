// [HORNCAM] js/net/remote-skin.js — os outros jogadores aparecem com o personagem (CityPeople) que cada um escolheu.
// A escolha vai junto no estado ('st' .ch = nome do arquivo); o boneco de caixas continua por baixo (colisão, lanterna, clarão do tiro).
function rsSet(r,f){
  if(!r||r.skinF===f||r.skinBusy===f||typeof CHARS==='undefined'||!CHARS.some(c=>c.f===f))return;
  r.skinBusy=f;
  csLoader().then(()=>csGLB(f)).then(gl=>{
    if(r.skinBusy!==f)return;r.skinF=f;
    if(r.skin){r.bodyG.remove(r.skin)}
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);
    o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true}});
    const b=csBox(o),h=(b.max.y-b.min.y)||1,s=(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/h;
    const w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;w.rotation.y=0;
    r.skin=w;r.bodyG.add(w);
    // esconde as caixas do corpo (fica a lanterna, o clarão e as peças da arma)
    r.bodyG.traverse(m=>{if(!m.isMesh||m.parent===w||w.children.includes(m))return;let q=m,in_=false;while(q){if(q===w){in_=true;break}q=q.parent}if(in_)return;
      if(m===r.bm||m===r.lamp||m.parent===r.mz)return;
      if(m.parent===r.ar&&m.material!==undefined&&m.material.color&&m.material.color.getHex()!==SLOTCOL[r.slot%4])return;
      m.visible=false});
    const mx=new THREE.AnimationMixer(o),F=re=>gl.animations.find(a=>re.test(a.name));
    const ci=F(/^idle_/)||gl.animations[0],cw=F(/basicWalk|slowWalk/i)||F(/jog/i)||ci,cr=F(/jog|running/i)||cw;
    r.mx=mx;r.act={i:mx.clipAction(ci),w:mx.clipAction(cw),r:mx.clipAction(cr)};
    for(const k in r.act){r.act[k].play();r.act[k].setEffectLevel?0:0;r.act[k].weight=k==='i'?1:0}
  }).catch(e=>{console.warn('remote-skin',e);r.skinBusy=null})}
function rsUpdate(r,dt){
  if(!r.mx||!r.has)return;
  const alive=r.dead?0:1,sp=r.spd*alive,wk=Math.min(1,sp/.6),rn=Math.max(0,Math.min(1,(sp-3)/2));
  r.act.i.weight=1-wk;r.act.w.weight=wk*(1-rn);r.act.r.weight=wk*rn;
  r.mx.update(dt*(sp>.6?Math.max(.6,Math.min(1.6,sp/2.4)):1));
  r.skin.scale.y=r.skin.scale.x*(1-.3*r.cz);r.skin.visible=!r.ghost||true}
{const _as=applyState;applyState=function(r,m){_as(r,m);if(m.ch)rsSet(r,m.ch)}}
{const _an=animRemote;animRemote=function(r,dt){_an(r,dt);rsUpdate(r,dt)}}
