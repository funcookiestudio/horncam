// [HORNCAM] js/weapons/pack.js — armas do pack (Weapons.fbx): loadout de 2 armas (teclas 1 e 2, ou roda do mouse / botão ARMA), tiro, coice, recarga animada
// Dados e modelos em pack-data.js; a escolha vem da tela de loadout (window.IOD_LOADOUT). Não existem mais armas antigas: só estas 2 + lanterna.
//  · tiro: cadência, rajada/semi, coice, clarão no cano, 1 projétil (escopetas: 8-9 chumbos em leque); Minigun exige girar os canos (segurar o gatilho)
//  · recarga (R): o carregador sai, a mão esquerda busca outro no colete e encaixa; armas sem carregador separado (escopeta, Garand, Minigun) usam uma recarga inclinada
//  · troca: a arma desce e a outra sobe
var PK={on:false,slot:0,key:null,d:null,p:null,pack:null,ready:false,ammo:{},rl:false,rt:0,rT:2,rA:false,sw:-1,swTo:0,swd:false,store:null,vis:[],fl0:null,init:false,spin:0,rp:0,hudS:''};
function pkLH(v,rx,rz){
  lh.position.copy(v);lh.rotation.set(rx||0,0,rz||0);fg.rotation.set(0,0,0);
  const wr=v.clone().add(new THREE.Vector3(-.04,-.012,.085)),el=armShoulder.clone().lerp(wr,.53);el.x-=.025;el.y-=.028;el.z+=.012;
  poseArmBone(upperArmBone,armShoulder,el);poseArmBone(foreArmBone,el,wr);elbowJoint.position.copy(el)}
const wpnCur=()=>PK.key||0;
const pkPivot=new THREE.Group();pkPivot.visible=false;gun.add(pkPivot);
const PK_GRIP=new THREE.Vector3(0,-.12,.085); // base da empunhadura no espaço da arma (a mão direita fica em (0,-.075,.075))
const PK_POUCH=new THREE.Vector3(-.15,-.2,.1);
const PK_POUCH_MG=new THREE.Vector3(-.3,.33,.3); // minigun fica baixa no corpo: a bolsa fica perto do peito (a padrão ficava fora do alcance do braço)
const pkHas=()=>Array.isArray(window.IOD_LOADOUT)&&window.IOD_LOADOUT.length===2;
if(pkHas())pkLoad().then(pk=>{PK.pack=pk;PK.ready=true}).catch(e=>console.error('pack',e));
const _pk0={eject};
const pkT0=hs=>hs;
function pkAmmo(){const d=PK.d;if(!PK.on||!d)return;const t=(window.FIST&&FIST.on)?'PUNHOS | LUZ '+(flashOn?'ON':'OFF'):d.n+' '+W.mag+'/'+W.res+' | '+(d.auto?(W.auto?'AUTO':'SEMI'):'SEMI')+' | LUZ '+(flashOn?'ON':'OFF');if(PK.hudS!==t){PK.hudS=t;ammoEl.textContent=t}}
const PK_SIL={Usp45:1,Kriss:1,VSS:1}; // armas silenciadas: sem clarão e com tiro abafado
let sfxN=0;
function sfxPK(d){
  if(d.rate<.075&&(sfxN++%3)){tn(170,60,.07,.5);return} // cadência alta (minigun, SMG): o estouro completo a cada 3º tiro; nos outros, só o estalo
  if(PK_SIL[d.k]){nz(.08,.6,1400,.3,3,.3);tn(240,90,.05,.35);return}
  if(d.t==='shotgun'){nz(.42,1,1800,.7,2.4,.6);nz(.12,.9,5200,.8,3,.3);tn(120,30,.28,1);nz(.9,.5,500,.8,1.6,.8);return}
  if(d.k==='Usp45'){sfx('shot',.3);return}
  sfx('shot');
  if(d.t==='sniper'||d.t==='lmg'||d.k==='Deagle'){nz(.3,1,900,.7,2,.5);tn(90,28,.2,1)}}
function shoot(){
  if(!PK.on||(window.FIST&&FIST.on))return;
  const d=PK.d;if(PK.rl||PK.sw>=0||W.mag<=0)return;
  if(d.t==='minigun'&&PK.spin<.8)return;
  if(typeof MWT!=='undefined'&&MWT.game&&PK.key==='AK47'&&!PK.rl)MWT.play('fire1'); // AK-47: movimento do disparo do MW
  W.mag--;W.cd=d.rate;W.rk+=d.rk*.8;W.rz+=d.rk*1.3;W.fl=PK_SIL[d.k]?0:.05;W.bs++;
  P.pitch=Math.min(1.45,P.pitch+d.rk*.3);P.yaw+=(Math.random()-.5)*d.rk*.25;
  sfxPK(d);pkAmmo();NET.send(PK_SIL[d.k]?{t:'sh',s:1}:{t:'sh'});
  if(d.pel>1){const R=(d.t==='shotgun'&&d.k==='Spas12'?.15:.2)*(1-W.ads*.45),asp=innerHeight/innerWidth,a0=Math.random()*6.283,n=d.pel;
    for(let i=0;i<n;i++){if(i===0){hit(0,0);continue}const a=a0+(i-1)/(n-1)*6.283+(Math.random()-.5)*.5,r=R*(.45+.55*Math.random());hit(Math.cos(a)*r*asp,Math.sin(a)*r)}}
  else hit();
  if(d.t!=='minigun'||(W.bs%3===0))eject();
  if(W.mag===0)W.lock=true}
function reload(){
  if(!PK.on||(window.FIST&&FIST.on))return;
  const d=PK.d;if(PK.rl||PK.sw>=0||W.mag>=d.cap||W.res<=0||PH.dead)return;
  PK.rl=true;PK.rt=0;PK.rA=false;W.trig=false;PK.mwR=false;
  PK.rT=d.t==='pistol'?1.5:d.t==='smg'?1.8:d.t==='lmg'?3.6:d.t==='sniper'?2.6:d.t==='minigun'?3.5:d.p0?2:(PK.p&&PK.p.mag?2.1:2.4);
  if(typeof MWT!=='undefined'&&MWT.game&&MWT.data&&PK.key==='AK47'){const nm=W.mag<=0?'reload_empty':'reload';MWT.play(nm);PK.mwR=true;PK.mwE=MWT.data.a[nm].ev||{out:99,in:99};PK.rT=MWT.data.a[nm].g.length/MWT.data.fps[nm]}} // AK-47: recarga com a animação do MW (tecla M liga/desliga)
function toggleMode(){if(!PK.on)return;if(!PK.d.auto){feed(PK.d.n+': SÓ TIRO SEMI');return}W.auto=!W.auto;{const l=document.getElementById('modeLbl');if(l)l.textContent=W.auto?'AUTO':'SEMI'}sfx('rel');PK.hudS='';pkAmmo()}
eject=function(){_pk0.eject();if(PK.on){const s=shells[(shi-1+shells.length)%shells.length];s.m.scale.setScalar(PK.d.t==='shotgun'?2.6:PK.d.t==='sniper'?1.8:PK.d.t==='pistol'?.9:1.2)}};
// ---- equipar ----
function pkSave(){if(PK.key)PK.ammo[PK.key]={mag:W.mag,res:W.res,auto:W.auto}}
function pkApply(slot){
  const key=window.IOD_LOADOUT[slot],d=PK_BY[key],p=PK.pack&&PK.pack[key];if(!d||!p)return;
  if(PK.on)pkSave();
  while(pkPivot.children.length)pkPivot.remove(pkPivot.children[0]);
  pkPivot.add(p.grp);if(p.mag)p.mag.position.set(0,0,0);p.mag&&(p.mag.visible=true);
  const a=PK.ammo[key]||(PK.ammo[key]={mag:d.cap,res:d.res,auto:d.auto});
  if(window.FIST&&FIST.on)FIST.on=false;
  PK.on=true;PK.slot=slot;PK.key=key;PK.d=d;PK.p=p;PK.rl=false;PK.mwR=false;PK.spin=0;W.rl=false;if(typeof MWT!=='undefined'&&MWT.game&&key==='AK47')MWT.play('draw_first');else if(typeof MWT!=='undefined')MWT.anim=null;
  W.mag=a.mag;W.res=a.res;W.auto=d.auto?a.auto:false;
  pkPivot.visible=true;pkPivot.position.copy(PK_GRIP);
  {const f=pkPoseFor(key,d.t,p.info).fl,x=f[0]+PK_GRIP.x,y=f[1]+PK_GRIP.y+(d.oy||0),z=f[2]+PK_GRIP.z; // lanterna da arma (posição ajustada no editor de pose)
   flashlightAttachment.position.set(x,y,z);FL_LENS.set(x,y,z-.08);flash.position.copy(FL_LENS);flash.target.position.set(x,y,-8);if(typeof beam!=='undefined')beam.position.copy(FL_LENS)}
  PK.hudS='';pkAmmo();feed(d.n+' EQUIPADA')}
function pkSwitch(slot){
  if(!PK.ready||!pkHas()||PH.dead||PK.sw>=0||W.rl||PK.rl)return;
  if(PK.on&&PK.slot===slot)return;
  PK.sw=0;PK.swTo=slot;PK.swd=false;W.trig=false;W.aim=false;sfx('rel')}
addEventListener('keydown',e=>{if(e.repeat||!pkHas())return;
  if(e.code==='Digit1'||e.code==='Numpad1')pkSwitch(0);
  if(e.code==='Digit2'||e.code==='Numpad2')pkSwitch(1)},false);
addEventListener('wheel',e=>{if(e.shiftKey)return;if(!pkHas()||document.pointerLockElement!==canvas||!PK.on)return;pkSwitch(1-PK.slot)},{passive:true});
// botão ARMA (celular): alterna entre as 2 armas do loadout; o rótulo mostra a arma que entra
(function(){const b=document.querySelector('.btn[data-a="wswap"]');if(!b)return;
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(window.FIST&&FIST.on){fistSet(false);pkSwitch(0);return}if(PK.on){if(PK.slot===1)fistSet(true);else pkSwitch(1)}});
  setInterval(()=>{const l=b.querySelector('span');if(!l||!pkHas())return;const o=PK_BY[window.IOD_LOADOUT[PK.on?1-PK.slot:1]];const t=(window.FIST&&FIST.on)?(PK_BY[window.IOD_LOADOUT[0]]||{n:'ARMA'}).n:(PK.on&&PK.slot===1)?'PUNHOS':o?o.n:'ARMA';if(l.textContent!==t)l.textContent=t},400)})();
// ---- cores dos braços: manga e pele do personagem escolhido (amostradas da textura do GLB) ----
let pkCharDone=null;
function pkCharArms(){
  const f=window.IOD_CHAR;if(!f||pkCharDone===f||typeof csGLB!=='function')return;pkCharDone=f;
  csLoader().then(()=>csGLB(f)).then(g=>{
    let mesh=null;g.scene.traverse(n=>{if(n.isSkinnedMesh&&!mesh)mesh=n});if(!mesh)return;
    const mp=mesh.material.map,img=mp&&mp.image;if(!img)return;
    const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const cx=cv.getContext('2d');cx.drawImage(img,0,0);
    const geo=mesh.geometry,uv=geo.attributes.uv,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,bones=mesh.skeleton.bones;
    const acc={up:[0,0,0,0],fa:[0,0,0,0],hd:[0,0,0,0]};
    for(let i=0;i<uv.count;i++){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=sw.array[i*4+k];if(w>bw){bw=w;bi=si.array[i*4+k]}}
      const nm=(bones[bi]&&bones[bi].name)||'';const t=/Hand|Finger/i.test(nm)?'hd':/Fore/i.test(nm)?'fa':/UpperArm/i.test(nm)?'up':null;if(!t)continue;
      const u=Math.min(img.width-1,Math.max(0,Math.floor(uv.getX(i)*img.width))),v=Math.min(img.height-1,Math.max(0,Math.floor((1-uv.getY(i))*img.height)));
      const px=cx.getImageData(u,v,1,1).data,a=acc[t];a[0]+=px[0];a[1]+=px[1];a[2]+=px[2];a[3]++}
    const col=a=>a[3]?new THREE.Color(a[0]/a[3]/255,a[1]/a[3]/255,a[2]/a[3]/255).convertSRGBToLinear():null;
    const up=col(acc.up),fa=col(acc.fa),hd=col(acc.hd);
    if(up)sleeve.color.copy(up);if(hd)glove.color.copy(hd);
    if(fa){const m=sleeve.clone();m.color.copy(fa);foreArmBone.material=m}
    sleeve.needsUpdate=true}).catch(e=>console.error('arms',e))}
// ---- por quadro (chamado depois de weaponUpdate) ----
function pkUpdate(dt){
  if(!pkHas())return;
  if(!PK.ld){PK.ld=1;pkLoad().then(pk=>{PK.pack=pk;PK.ready=true}).catch(e=>console.error('pack',e))} // loadout confirmado nesta sessão (sem reload): carrega agora
  const k=r=>1-Math.exp(-dt*r),ss0=(a,b,t)=>ss(a,b,t);
  if(GS.mode==='play'){pkCharArms();
    if(PK.ready&&!PK.init&&!PH.dead){PK.init=true;pkApply(0)}}
  let dn=0;
  if(PK.sw>=0){PK.sw+=dt;if(!PK.swd&&PK.sw>=.26){PK.swd=true;pkApply(PK.swTo)}
    dn=PK.sw<.26?ss(0,.26,PK.sw):1-ss(.26,.64,PK.sw);if(PK.sw>=.64)PK.sw=-1;W.cd=Math.max(W.cd,.1)}
  if(!PK.on)return;
  const d=PK.d,p=PK.p,I=p.info;
  if(W.res>d.res*3)W.res=d.res*3;
  fl.position.set(0,I.muzzleY-.12,I.muzzleZ+PK_GRIP.z-.02);fl.scale.setScalar(d.t==='pistol'?1:d.t==='shotgun'||d.t==='sniper'?1.7:1.3);
  // Minigun: canos giram com o gatilho
  if(d.t==='minigun'){PK.spin+=((W.trig&&!PH.dead&&W.mag>0?1:0)-PK.spin)*k(W.trig?2.2:1.1);if(p.extra[0])p.extra[0].rotation.z+=dt*PK.spin*32}
  // recarga
  let lhv=null,rx=0,rz=0,magOff=0,magVis=true;
  const fore=new THREE.Vector3(0,I.muzzleY-.045,I.muzzleZ*.5).add(PK_GRIP);
  const pist=d.t==='pistol';
  if(pist)fore.set(-.012,.05,.0).add(PK_GRIP);
  PK.fore=fore; // ponto padrão da mão de apoio (a 1ª pessoa usa a diferença para a pose gravada, para a recarga sair e voltar da mesma posição da mão parada)
  if(PK.rl){
    PK.rt+=dt;const u=PK.rt/PK.rT;
    const magPos=(I.magPos?I.magPos.clone():new THREE.Vector3(0,.02,0));magPos.y=I.magBottom||magPos.y;magPos.add(PK_GRIP);
    if(p.mag){
      const out=ss(.14,.4,u),inn=ss(.56,.8,u);
      magVis=!(u>.42&&u<.54)||(typeof MWT!=='undefined'&&!!PK.mwR);magOff=u<.5?-.22*out:-.22*(1-inn);
      const magH=magPos.clone();magH.y+=magOff;magH.z+=u<.5?.03*out:0; // a mão acompanha o pente ao sacar e ao encaixar
      lhv=fore.clone().lerp(magPos,ss(0,.16,u)).lerp(magH,ss(.14,.2,u)).lerp(d.t==='minigun'?PK_POUCH_MG:PK_POUCH,ss(.4,.52,u)).lerp(magH,ss(.52,.72,u)).lerp(fore,ss(.82,1,u));
      if(!PK.mwR)p.mag.position.set(0,magOff,u<.5?.03*out:0);
      if((PK.mwR?MWT.t>=PK.mwE.out:u>=.42)&&!PK.rA){PK.rA=true;sfx('rel')}}
    else{ // sem carregador separado: mão leva munição à câmara/janela, arma inclina
      lhv=fore.clone().lerp(d.t==='minigun'?PK_POUCH_MG:PK_POUCH,ss(0,.3,u)).lerp(fore.clone().add(d.t==='minigun'?new THREE.Vector3(.01,.02,.04):new THREE.Vector3(.01,-.03,.2)),ss(.35,.7,u)).lerp(fore,ss(.8,1,u));
      if(u>=.5&&!PK.rA){PK.rA=true;sfx('ins')}}
    if(p.mag)p.mag.visible=magVis;
    if((PK.mwR?MWT.t>=PK.mwE.in:u>=.78)&&!PK.rB){PK.rB=true;const need=d.cap-W.mag,take=Math.min(need,W.res);W.mag+=take;W.res-=take;sfx('ins');pkAmmo()}
    if(PK.rt>=PK.rT){PK.rl=false;PK.mwR=false;PK.rB=false;if(p.mag){p.mag.position.set(0,0,0);p.mag.visible=true}pkAmmo()}
    rx=-.2;rz=-.28}
  else PK.rB=false;
  PK.rp+=((PK.rl?1:0)-PK.rp)*k(9);
  PK.lhv=lhv;pkLH(lhv||fore,rx*PK.rp,rz*PK.rp);
  if(PK.rl&&!PK.mwR){gun.rotation.z+=-.3*PK.rp;gun.rotation.x+=.18*PK.rp;gun.position.x+=.02*PK.rp;gun.position.y+=.04*PK.rp}
  // mira: leva a linha de mira para a altura da mira da MK4
  pkPivot.position.y=PK_GRIP.y+(d.oy||0);
  // pose do editor (pose.html) na 1ª pessoa: o quanto a posição da arma no corpo (p) foi mexida em relação à pose padrão do tipo desloca a arma na tela (some ao mirar)
  // fpd (pose-data): deslocamento da arma na tela (1ª pessoa) fixo, independente da altura da arma no corpo (p)
  if(PK._pk!==PK.key){PK._pk=PK.key;const P2=pkPoseFor(PK.key,d.t,I),po=P2.p,pb=pkPoseBase(d.t,I).p;PK._dp=P2.fpd||[po[0]-pb[0],po[1]-pb[1],po[2]-pb[2]];}
  {const k1=1;gun.position.x+=PK._dp[0]*k1;gun.position.y+=PK._dp[1]*k1;gun.position.z+=PK._dp[2]*k1}
  if(typeof SCOPE!=='undefined'&&SCOPE.ads>.001){SCOPE.ap=SCOPE.ads;gun.position.addScaledVector(SCOPE.tf,SCOPE.ads)}else if(typeof SCOPE!=='undefined')SCOPE.ap=0 // luneta: ao mirar com sniper, a lente vai para o centro da tela (scope.js)
  if(dn>0){gun.position.y-=.30*dn;gun.rotation.x-=.55*dn}
  PK._nomOK=dn<.01&&!PK.rl&&W.rk<.01&&Math.abs(W.rz)<.01; // arma parada (referência da pose na 1ª pessoa)
  if(window.FIST&&FIST.on)pkPivot.visible=false; // punhos: sem arma na mão
  pkAmmo()}
