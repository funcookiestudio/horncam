// [HORNCAM] js/weapons/mw-test.js — TESTE: animações de 1ª pessoa da AK-47 do pacote "MW19 Default Weapons" (Counter-Strike: Source), extraídas do .mdl para assets/anim/mw_ak47.json.
// Não troca de esqueleto: a animação vira (1) movimento da arma em relação à câmera (diferença para o quadro parado) e (2) deslocamento extra das mãos (a mão de apoio sai da arma na recarga).
// Teclas de teste (arma equipada, jogando): Y recarga · I inspecionar · O sacar · P disparo · U recarga com pente vazio. Só para avaliar; as animações do jogo continuam como estão.
const MWT={data:null,anim:null,t:0,last:0,on:true,game:true,rot:true,fing:true,gain:.8}; // rot: giro do punho · fing: dedos (teclas B e N ligam/desligam para comparar)
fetch('assets/anim/mw_ak47.json').then(r=>r.json()).then(j=>{MWT.data=j}).catch(()=>{});
MWT.play=function(n){if(!this.data||!this.data.a[n])return;this.anim=n;this.t=0;this.last=performance.now()};
addEventListener('keydown',e=>{if(e.repeat||typeof active==='undefined'||!active||GS.mode!=='play'||(window.VEH&&VEH.cur))return;
  if(e.code==='KeyM'){MWT.game=!MWT.game;return}if(e.code==='KeyB'){MWT.rot=!MWT.rot;return}if(e.code==='KeyN'){MWT.fing=!MWT.fing;return}
  const k={KeyY:'reload',KeyU:'reload_empty',KeyI:'inspect',KeyO:'draw_first',KeyP:'fire1'}[e.code];if(k)MWT.play(k)});
const MW_M=new THREE.Matrix4(),MW_I=new THREE.Matrix4(),MW_D=new THREE.Matrix4(),MW_W=new THREE.Matrix4(),MW_V=new THREE.Vector3(),MW_Q=new THREE.Quaternion(),MW_Q2=new THREE.Quaternion(),MW_S=new THREE.Vector3(1,1,1);
function mwG(a,f,out){const g=a.g,i=Math.min(g.length-1,Math.floor(f)),j=Math.min(g.length-1,i+1),u=f-Math.floor(f);
  const A=g[i],B=g[j];MW_V.set(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u,A[2]+(B[2]-A[2])*u);MW_Q.set(A[3],A[4],A[5],A[6]);MW_Q2.set(B[3],B[4],B[5],B[6]);MW_Q.slerp(MW_Q2,u);return out.compose(MW_V,MW_Q,MW_S)}
function mwP(arr,f,out){const i=Math.min(arr.length-1,Math.floor(f)),j=Math.min(arr.length-1,i+1),u=f-Math.floor(f),A=arr[i],B=arr[j];return out.set(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u,A[2]+(B[2]-A[2])*u)}
MWT.apply=function(gun,fp){
  fp.dl=fp.dr=fp.ql=fp.qr=fp.cl=fp.cr=null;if(!this.anim||!this.data)return;
  const now=performance.now(),dt=Math.min(.1,(now-this.last)/1000);this.last=now;const a=this.data.a[this.anim],n=a.g.length;
  this.t+=dt*this.data.fps[this.anim];if(this.t>=n-1){this.anim=null;return}
  const id=this.data.a.idle;
  mwG(id,0,MW_I);MW_I.invert();mwG(a,this.t,MW_M);MW_D.multiplyMatrices(MW_M,MW_I); // variação da arma em relação ao quadro parado (espaço da câmera)
  const cm=camera.matrixWorld,cq=camera.getWorldQuaternion(MW_Q2.clone());
  const hand=(k)=>{const h0=new THREE.Vector3(id[k][0][0],id[k][0][1],id[k][0][2]).applyMatrix4(MW_D),h=mwP(a[k],this.t,new THREE.Vector3());return h.sub(h0).applyQuaternion(cq)};
  fp.dl=hand('hl');fp.dr=hand('hr');
  // giro do punho e dedos: o que a animação faz além de acompanhar a arma (em espaço da câmera → mundo) e variação de fechamento dos dedos (polegar, demais) em relação ao quadro parado
  if(a.rq){const Dq=new THREE.Quaternion().setFromRotationMatrix(MW_D),cqi=cq.clone().invert(),fi=Math.min(a.rq.length-1,Math.floor(this.t)),fj=Math.min(a.rq.length-1,fi+1),u=this.t-Math.floor(this.t);
    const ex=(k)=>{const A=a[k+'q'][fi],B=a[k+'q'][fj],q=new THREE.Quaternion(A[0],A[1],A[2],A[3]).slerp(new THREE.Quaternion(B[0],B[1],B[2],B[3]),u),I=id[k+'q'][0],q0=new THREE.Quaternion(I[0],I[1],I[2],I[3]);
      const qe=q.multiply(q0.invert()).multiply(Dq.clone().invert()); // Q(f)·Q0⁻¹·Dq⁻¹
      return cq.clone().multiply(qe).multiply(cqi)};
    const cu=(k)=>{const A=a[k+'c'][fi],B=a[k+'c'][fj],I=id[k+'c'][0],g=this.gain;return [-Math.max(-1.3,Math.min(1.3,(A[0]+(B[0]-A[0])*u-I[0])*g)),-Math.max(-1.3,Math.min(1.3,(A[1]+(B[1]-A[1])*u-I[1])*g))]};
    if(this.rot)fp.qr=ex('r'),fp.ql=ex('l');if(this.fing)fp.cr=cu('r'),fp.cl=cu('l')}
  gun.updateMatrixWorld(true);MW_W.copy(cm).multiply(MW_D).multiply(new THREE.Matrix4().copy(cm).invert()).multiply(gun.matrixWorld);
  if(gun.parent)MW_W.premultiply(new THREE.Matrix4().copy(gun.parent.matrixWorld).invert());
  MW_W.decompose(gun.position,gun.quaternion,gun.scale);gun.updateMatrixWorld(true)};
