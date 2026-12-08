// [HORNCAM] js/world/ual.js — animações do Universal Animation Library (Quaternius, CC0) aplicadas aos personagens "bip" do jogo.
// assets/ual.json guarda só a rotação dos ossos principais (24 fps). O retarget é por DELTA no espaço do modelo:
//   mundo_novo = (mundo_anim · mundo_repouso⁻¹) · mundo_repouso_do_alvo   (ambos os esqueletos repousam em T, olhando para +Z)
const UAL={data:null,cache:{},ready:null};
(function(){
const Q=()=>new THREE.Quaternion();
const MAP={pelvis:'Pelvis',spine_01:'Spine',spine_03:'Spine1',neck_01:'Neck',Head:'Head',
  clavicle_l:'L Clavicle',upperarm_l:'L UpperArm',lowerarm_l:'L Forearm',hand_l:'L Hand',thigh_l:'L Thigh',calf_l:'L Calf',foot_l:'L Foot',ball_l:'L Toe0',
  clavicle_r:'R Clavicle',upperarm_r:'R UpperArm',lowerarm_r:'R Forearm',hand_r:'R Hand',thigh_r:'R Thigh',calf_r:'R Calf',foot_r:'R Foot',ball_r:'R Toe0'};
UAL.ready=fetch('assets/ual.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{UAL.data=d;return d}).catch(()=>null);
const san=n=>THREE.PropertyBinding&&THREE.PropertyBinding.sanitizeNodeName?THREE.PropertyBinding.sanitizeNodeName(n):n.replace(/\s/g,'_');
// monta a tabela de ossos do alvo (uma vez por personagem) e devolve {rest mundo, lista em ordem de hierarquia}
function table(o){
  const D=UAL.data,ub=D.bones,byName={};ub.forEach((b,i)=>byName[b.n]=i);
  o.updateMatrixWorld(true);const qo=Q();o.getWorldQuaternion(qo);qo.invert();
  const wr=new Map(),W=b=>{let q=wr.get(b);if(!q){q=Q();b.getWorldQuaternion(q);q.premultiply(qo);wr.set(b,q)}return q};
  const list=[];
  for(const un in MAP){const b=o.getObjectByName(san('bip '+MAP[un]));if(b&&byName[un]!==undefined)list.push({u:byName[un],b,depth:0})}
  for(const t of list){let d=0,p=t.b;while(p&&p!==o){d++;p=p.parent}t.depth=d;t.W0=W(t.b).clone();
    let pp=t.b.parent;t.pm=null;while(pp&&pp!==o&&!list.some(x=>x.b===pp)){pp=pp.parent}t.par=pp&&pp!==o?pp:null;t.pw=t.b.parent?W(t.b.parent).clone():Q()}
  list.sort((a,b)=>a.depth-b.depth);
  // pai mapeado mais próximo (se há ossos não mapeados no meio, o mundo deles fica no repouso)
  for(const t of list){t.pi=-1;let p=t.b.parent;while(p&&p!==o){const k=list.findIndex(x=>x.b===p);if(k>=0){t.pi=k;break}p=p.parent}
    t.mid=null;/* ossos intermediários não mapeados: raro neste rig */}
  return list}
UAL.clip=function(o,key,name,loop){
  const D=UAL.data;if(!D||!D.clips[name])return null;const ck=key+'|'+name;if(UAL.cache[ck])return UAL.cache[ck];
  const c=D.clips[name],ub=D.bones,n=c.n,tl=table(o);
  // mundo de repouso da UAL
  const uw0=[];ub.forEach((b,i)=>{const q=new THREE.Quaternion(...b.r);uw0[i]=b.p>=0?uw0[b.p].clone().multiply(q):q});
  const tr=tl.map(()=>new Float32Array(n*4)),times=new Float32Array(n),qa=Q(),D_=Q(),tw=tl.map(()=>Q()),loc=Q();
  for(let f=0;f<n;f++){
    times[f]=f/c.f;
    const uw=[];ub.forEach((b,i)=>{let q;const a=c.t[i];if(a)q=qa.clone().set(a[f*4],a[f*4+1],a[f*4+2],a[f*4+3]);else q=new THREE.Quaternion(...b.r);uw[i]=b.p>=0?uw[b.p].clone().multiply(q):q});
    tl.forEach((t,k)=>{
      D_.copy(uw[t.u]).multiply(uw0[t.u].clone().invert());           // delta no espaço do modelo
      tw[k].copy(D_).multiply(t.W0);                                  // rotação mundo nova do osso alvo
      const pw=t.pi>=0?tw[t.pi]:t.pw;                                 // mundo do pai (novo se mapeado, repouso se não)
      loc.copy(pw).invert().multiply(tw[k]);
      tr[k][f*4]=loc.x;tr[k][f*4+1]=loc.y;tr[k][f*4+2]=loc.z;tr[k][f*4+3]=loc.w})}
  const tracks=tl.map((t,k)=>new THREE.QuaternionKeyframeTrack(t.b.name+'.quaternion',times,tr[k]));
  const cl=new THREE.AnimationClip("ual_"+name,(n-1)/c.f,tracks);return UAL.cache[ck]=cl};
})();
