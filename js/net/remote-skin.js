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
    for(const k in r.act){r.act[k].play();r.act[k].setEffectLevel?0:0;r.act[k].weight=k==='i'?1:0}
  }).catch(e=>{console.warn('remote-skin',e);r.skinBusy=null})}
function rsUpdate(r,dt){
  if(!r.mx||!r.has)return;
  const alive=r.dead?0:1,sp=r.spd*alive,wk=Math.min(1,sp/.6),rn=Math.max(0,Math.min(1,(sp-3)/2));
  r.act.i.weight=1-wk;r.act.w.weight=wk*(1-rn);r.act.r.weight=wk*rn;
  r.mx.update(dt*(sp>.6?Math.max(.6,Math.min(1.6,sp/2.4)):1));
  r.skin.scale.y=r.skin.scale.x*(1-.3*r.cz);rsArms(r,dt)}
// ---- arma na mão (modelo real da arma equipada) + braços por IK ----
const RS_V=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],RS_Q=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()];
function rsGun(r,key){
  if(r.wkB===key)return;r.wkB=key;
  const clear=()=>{if(r.rg){r.ar.remove(r.rg);if(r.mz.parent===r.rg)r.ar.add(r.mz);r.rg=null}
    r.ar.children.forEach(c=>{if(c.isMesh&&c.userData.boxGun)c.visible=true})};
  if(!key){clear();return}
  pkLoad().then(pk=>{
    if(r.wkB!==key)return;const p=pk[key];if(!p)return;clear();
    const g=p.grp.clone();g.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=false}});
    const rg=new THREE.Group();rg.add(g);rg.position.set(.12,-.2,-.3);r.ar.add(rg);r.rg=rg;r.rgI=p.info;
    r.mz.position.set(0,p.info.muzzleY,p.info.muzzleZ-.04);rg.add(r.mz);
    // esconde as peças de caixa da arma antiga
    r.ar.children.forEach(c=>{if(c.isMesh&&c!==rg&&c.material!==undefined&&c.material.color&&c.material.color.getHex()!==SLOTCOL[r.slot%4]){c.userData.boxGun=1;c.visible=false}})
  }).catch(e=>console.warn('remote-gun',e))}
function rsRot(bone,from,to){
  const q=RS_Q[0].setFromUnitVectors(from,to);bone.getWorldQuaternion(RS_Q[1]);RS_Q[1].premultiply(q);
  bone.parent.getWorldQuaternion(RS_Q[2]).invert();bone.quaternion.copy(RS_Q[2].multiply(RS_Q[1]));bone.updateWorldMatrix(true,true)}
function rsIK(top,mid,end,T,pole){
  const S=top.getWorldPosition(RS_V[0]).clone(),E=mid.getWorldPosition(RS_V[1]).clone(),W=end.getWorldPosition(RS_V[2]).clone();
  const l1=S.distanceTo(E),l2=E.distanceTo(W),dv=T.clone().sub(S),dl=dv.length()||1e-3,d=Math.min(l1+l2-.002,Math.max(.08,dl)),dir=dv.divideScalar(dl);
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const pv=pole.clone().sub(S);pv.sub(dir.clone().multiplyScalar(pv.dot(dir))).normalize();
  const nE=S.clone().add(dir.clone().multiplyScalar(a)).add(pv.multiplyScalar(h));
  rsRot(top,E.clone().sub(S).normalize(),nE.clone().sub(S).normalize());
  const E2=mid.getWorldPosition(RS_V[1]).clone(),W2=end.getWorldPosition(RS_V[2]).clone();
  rsRot(mid,W2.sub(E2).normalize(),T.clone().sub(E2).normalize())}
function rsArms(r,dt){
  if(!r.rg||!r.skin||r.dead)return;
  const bn=r.bones||(r.bones=(()=>{const o={};r.skin.traverse(b=>{if(b.isBone)o[b.name.replace(/^.*_/,'').toLowerCase()+(/_L_/.test(b.name)?'L':/_R_/.test(b.name)?'R':'')]=b});return o})());
  const I=r.rgI;if(!bn.upperarmR||!bn.forearmR||!bn.handR||!bn.upperarmL||!bn.forearmL||!bn.handL)return;
  r.kick=Math.max(0,(r.kick||0)-dt*9);if(r.mzT>.045)r.kick=1;
  r.rlp=(r.rlp||0)+(((r.rl)?1:0)-(r.rlp||0))*Math.min(1,dt*8);
  const rg=r.rg;rg.position.set(.12,-.2,-.3+.05*r.kick);rg.rotation.x=.04*r.kick+(-.1*r.rlp);rg.rotation.z=-.35*r.rlp;
  r.g.updateMatrixWorld(true);
  const gl=(x,y,z)=>rg.localToWorld(RS_V[3].set(x,y,z)).clone();
  const TR=gl(0,.05,.0),fore=I.len>.7?gl(0,Math.max(.02,I.muzzleY-.04),I.muzzleZ*.55):gl(-.012,.05,I.muzzleZ*.25);
  const TL=r.rlp>.05?fore.lerp(gl(0,-.32,.12),r.rlp):fore;
  const pol=(sx)=>r.g.localToWorld(new THREE.Vector3(sx*.55,.85,.15));
  rsIK(bn.upperarmR,bn.forearmR,bn.handR,TR,pol(1));rsIK(bn.upperarmL,bn.forearmL,bn.handL,TL,pol(-1))}
{const _as=applyState;applyState=function(r,m){_as(r,m);if(m.ch)rsSet(r,m.ch);
  const k=typeof m.wk==='string'&&m.wk&&typeof PK_BY!=='undefined'&&PK_BY[m.wk]?m.wk:'';rsGun(r,k);r.rl=!!m.rl}}
{const _an=animRemote;animRemote=function(r,dt){_an(r,dt);rsUpdate(r,dt)}}
