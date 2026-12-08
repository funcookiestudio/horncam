// [HORNCAM] js/net/remote-skin.js — os outros jogadores aparecem com o personagem (CityPeople) que cada um escolheu.
// A escolha vai junto no estado ('st' .ch = nome do arquivo); o boneco de caixas continua por baixo (colisão, lanterna, clarão do tiro).
function rsSet(r,f){
  if(!r||r.skinF===f||r.skinBusy===f||typeof CHARS==='undefined'||!CHARS.some(c=>c.f===f))return;
  r.skinBusy=f;
  csLoader().then(()=>csGLB(f)).then(gl=>{
    if(r.skinBusy!==f)return;r.skinF=f;
    if(r.skin){r.bodyG.remove(r.skin)}
    const o=gl.scene;csFix(o);o.updateMatrixWorld(true);r.skinO=o;cpApply(o,cpUnpack(r.cuS));
    o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true}});
    const b=csBox(o),h=(b.max.y-b.min.y)||1,s=(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/h;
    const w=new THREE.Group();w.add(o);w.scale.setScalar(s);w.position.y=-b.min.y*s;w.rotation.y=Math.PI;   // o GLB olha para +Z e o avatar para -Z

    r.skin=w;r.bodyG.add(w);
    // esconde as caixas do corpo (fica a lanterna, o clarão e as peças da arma)
    r.bodyG.traverse(m=>{if(!m.isMesh||m.parent===w||w.children.includes(m))return;let q=m,in_=false;while(q){if(q===w){in_=true;break}q=q.parent}if(in_)return;
      if(m===r.bm||m===r.lamp||m.parent===r.mz)return;
      if(m.parent===r.ar&&m.material!==undefined&&m.material.color&&m.material.color.getHex()!==SLOTCOL[r.slot%4])return;
      m.visible=false});
    const mx=new THREE.AnimationMixer(o),F=re=>gl.animations.find(a=>re.test(a.name));
    const ci=F(/^idle_/)||gl.animations[0],cw=F(/basicWalk|slowWalk/i)||F(/jog/i)||ci,cr=F(/jog|running/i)||cw;
    r.mx=mx;r.act={i:mx.clipAction(ci),w:mx.clipAction(cw),r:mx.clipAction(cr)};
    {let hd=null;o.traverse(n=>{if(n.isBone&&/_Head$/.test(n.name))hd=n});if(hd){mx.update(0);r.g.updateMatrixWorld(true);if(!r.helm)r.helm=mkHelmet();helmAttach(r.helm,hd,r.g,(f==='little_boy_B'?1.2:f==='elder_Female_A'?1.62:1.78)/1.78)}} // capacete com câmera preso à cabeça do modelo
    for(const k in r.act){r.act[k].play();r.act[k].setEffectLevel?0:0;r.act[k].weight=k==='i'?1:0}
  }).catch(e=>{console.warn('remote-skin',e);r.skinBusy=null})}
function rsUpdate(r,dt){
  if(!r.mx||!r.has)return;
  const alive=r.dead?0:1,sp=r.spd*alive,wk=Math.min(1,sp/.6),rn=Math.max(0,Math.min(1,(sp-3)/2));
  r.act.i.weight=1-wk;r.act.w.weight=wk*(1-rn);r.act.r.weight=wk*rn;
  r.mx.update(dt*(sp>.6?Math.max(.6,Math.min(1.6,sp/2.4)):1));
  r.skin.scale.y=r.skin.scale.x*(1-.3*r.cz);rsArms(r,dt)}
// ---- arma na mão (modelo real da arma equipada) + braços por IK ----
function rsGun(r,key){
  if(r.wkB===key)return;r.wkB=key;
  const clear=()=>{if(r.rg){r.ar.remove(r.rg);if(r.mz.parent===r.rg)r.ar.add(r.mz);r.rg=null}
    r.ar.children.forEach(c=>{if(c.isMesh&&c.userData.boxGun)c.visible=true})};
  if(!key){clear();return}
  pkLoad().then(pk=>{
    if(r.wkB!==key)return;const p=pk[key];if(!p)return;clear();
    const g=p.grp.clone();g.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=false}});
    const rg=new THREE.Group();rg.add(g);rg.position.set(.12,-.2,-.3);r.ar.add(rg);r.rg=rg;r.rgI=p.info;r.rgT=(PK_BY[key]||{}).t||'rifle';
    r.mz.position.set(0,p.info.muzzleY,p.info.muzzleZ-.04);rg.add(r.mz);
    // esconde as peças de caixa da arma antiga
    r.ar.children.forEach(c=>{if(c.isMesh&&c!==rg&&c.material!==undefined&&c.material.color&&c.material.color.getHex()!==SLOTCOL[r.slot%4]){c.userData.boxGun=1;c.visible=false}})
  }).catch(e=>console.warn('remote-gun',e))}
function rsArms(r,dt){
  if(!r.rg||!r.skin||r.dead)return;
  const bn=r.bones||(r.bones=rigBones(r.skin));if(!bn)return;
  r.kick=Math.max(0,(r.kick||0)-dt*9);if(r.mzT>.045)r.kick=1;
  r.rlp=(r.rlp||0)+(((r.rl)?1:0)-(r.rlp||0))*Math.min(1,dt*8);
  rigHold(r.g,r.rg,bn,pkPoseFor(r.wkB,r.rgT,r.rgI),r.rgI,r.rgT,r.kick,r.rlp)}
{const _as=applyState;applyState=function(r,m){_as(r,m);if(typeof m.cu==='string'&&r.cuS!==m.cu){r.cuS=m.cu;if(r.skinO)cpApply(r.skinO,cpUnpack(m.cu))}if(m.ch)rsSet(r,m.ch);
  const k=typeof m.wk==='string'&&m.wk&&typeof PK_BY!=='undefined'&&PK_BY[m.wk]?m.wk:'';rsGun(r,k);r.rl=!!m.rl}}
{const _an=animRemote;animRemote=function(r,dt){_an(r,dt);rsUpdate(r,dt)}}
