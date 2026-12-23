// [HORNCAM] js/player/smartwatch.js — smartwatch no pulso esquerdo do personagem em 1ª pessoa (apps: STATUS, ITENS, ARMA, MAPA, VEÍCULO).
// O relógio é preso ao osso do antebraço esquerdo (corpo de fp-body.js). O mostrador é um canvas 256x256 usado como textura, redesenhado a ~9 Hz
// com o pulso levantado e a 1 Hz com ele baixo. Levantar o pulso: segurar T (PC) ou tocar RELÓGIO (celular); a mão esquerda sai da arma e a
// antebraço gira até o mostrador olhar para a câmera. Em combate (atirar/mirar/recarregar) o pulso desce sozinho.
// Apps (WATCH.apps): cada um tem draw(ctx), tap(x,y) e key(code). Trocar: setas ←/→ ou roda do mouse (PC), tocar nas bordas do mostrador (celular). ITENS: ↑/↓ escolhe, Enter usa (PC) ou toque na linha (celular).
const WATCH={tgt:0,r:0,roll:Math.PI,g:null,face:null,bone:null,cv:null,cx:null,tex:null,last:0,tr:performance.now(),app:0,sel:0,apps:[],
  vis:new THREE.Vector3(),k:(()=>{const a=(typeof isTouch!=='undefined'&&isTouch)?PK_WATCH.tc:PK_WATCH.pc;return{fwd:a[0],right:a[1],up:a[2]}})()};
{ // ---------- mostrador ----------
  const cv=document.createElement('canvas');cv.width=cv.height=256;WATCH.cv=cv;WATCH.cx=cv.getContext('2d');
  WATCH.tex=new THREE.CanvasTexture(cv);WATCH.tex.minFilter=THREE.LinearFilter;WATCH.tex.generateMipmaps=false}
const wcol=v=>v>66?'#4cff6a':v>33?'#ffd23a':'#ff4040';
function wTime(){const T=window.ILHA_CICLO?ILHA_CICLO.t:null;let h,m;
  if(T!==null&&T!==undefined&&isFinite(T)){h=Math.floor(T)%24;m=Math.floor((T%1)*60)}else{const d=new Date();h=d.getHours();m=d.getMinutes()}
  return[h,m]}
// app 0: STATUS (hora, vida com ECG e BPM, sanidade)
WATCH.apps.push({n:'STATUS',draw(c){
  const hp=Math.max(0,PH.hp),dead=PH.dead,sv=typeof SAN!=='undefined'?Math.max(0,Math.min(100,SAN.v)):100,[h,m]=wTime(),
    col=dead?'#ff3030':wcol(hp),bpm=dead?0:Math.round(60+(1-hp/100)*95),tt=performance.now()/1000;
  c.fillStyle='#04080a';c.fillRect(0,0,256,256);
  // anel de vida
  c.lineWidth=10;c.strokeStyle='#14201a';c.beginPath();c.arc(128,128,118,0,Math.PI*2);c.stroke();
  c.strokeStyle=col;c.lineCap='round';c.beginPath();c.arc(128,128,118,-Math.PI/2,-Math.PI/2+Math.PI*2*hp/100);c.stroke();
  if(WATCH.al&&Math.floor(tt*3)%2){c.strokeStyle='#ff3a2a';c.lineWidth=14;c.beginPath();c.arc(128,128,112,0,Math.PI*2);c.stroke();c.fillStyle='#ff5a40';c.font='bold 13px "Courier New",monospace';c.textAlign='center';c.fillText(WATCH.al,128,236)}
  // hora
  c.fillStyle='#f2f6f4';c.font='bold 62px "Courier New",monospace';c.textAlign='center';c.textBaseline='middle';
  c.fillText((h<10?'0':'')+h+(Math.floor(tt)%2?' ':':')+(m<10?'0':'')+m,128,92);
  c.font='bold 18px "Courier New",monospace';c.fillStyle='#8fa59a';c.fillText((h>=5&&h<18?'DIA':'NOITE')+'  ·  VIDA '+Math.round(hp),128,130);
  // ECG
  c.lineWidth=3;c.strokeStyle=col;c.lineJoin='round';c.beginPath();
  for(let i=0;i<=120;i++){const x=44+i*1.3,p=((tt*bpm/60-i/120*1.6)%1+1)%1,v=dead?0:(typeof ecgW==='function'?ecgW(p):0);const y=160-v*32;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
  c.font='bold 16px "Courier New",monospace';c.fillStyle=col;c.fillText(dead?'SEM SINAL':bpm+' BPM',128,184);
  // sanidade
  c.fillStyle='#14201a';c.fillRect(72,200,112,8);c.fillStyle=wcol(sv);c.fillRect(72,200,112*sv/100,8);
  c.font='bold 13px "Courier New",monospace';c.fillStyle='#8fa59a';c.fillText('SAN '+Math.round(sv),128,220)}});
// app 1: ITENS (atadura, calmante, fusível). ↑/↓ escolhe, Enter usa; no celular, tocar na linha usa.
const W_ROWS=()=>[['ATADURA',window.LOOT?LOOT.band:0,5,'#f0a0a0'],['CALMANTE',typeof PIL!=='undefined'?PIL.have:0,typeof PIL!=='undefined'?PIL.max:12,'#9ad0ff'],['FUSÍVEL',typeof FSP!=='undefined'?FSP.have:0,typeof FSP!=='undefined'?FSP.max:3,'#ffc860']];
function wUse(i){
  if(i===0){if(window.LOOT&&LOOT.bandStart)LOOT.bandStart()}
  else if(i===1){if(typeof MOD!=='undefined'&&MOD.pillUse)MOD.pillUse()}
  else if(typeof feed==='function')feed('FUSÍVEL: USE NA CAIXA DE FUSÍVEIS ([G])')}
WATCH.apps.push({n:'ITENS',
  draw(c){c.fillStyle='#04080a';c.fillRect(0,0,256,256);const R=W_ROWS();
    c.textBaseline='middle';c.textAlign='center';c.font='bold 15px "Courier New",monospace';c.fillStyle='#8fa59a';c.fillText('ITENS',128,34);
    R.forEach((r,i)=>{const y=62+i*46,sel=i===WATCH.sel;
      if(sel){c.fillStyle='rgba(255,255,255,.12)';c.fillRect(22,y,212,40)}
      c.textAlign='left';c.font='bold 17px "Courier New",monospace';c.fillStyle=r[1]>0?r[3]:'#4a5650';c.fillText(r[0],32,y+13);
      c.textAlign='right';c.fillStyle=r[1]>0?'#f2f6f4':'#4a5650';c.fillText(r[1]+'/'+r[2],226,y+13);
      const n=Math.min(r[2],12),w=Math.min(14,176/n);for(let k=0;k<n;k++){c.fillStyle=k<r[1]?r[3]:'#1c2622';c.fillRect(32+k*(w+1.5),y+27,w,5)}});
    c.textAlign='center';c.font='bold 11px "Courier New",monospace';c.fillStyle='#6f8379';c.fillText(isTouch?'TOQUE NA LINHA PARA USAR':'↑↓ ESCOLHE · ENTER USA',128,212)},
  tap(x,y){const i=Math.floor((y-62)/46);if(i>=0&&i<3){WATCH.sel=i;wUse(i);WATCH.last=0}},
  key(k){if(k==='ArrowUp')WATCH.sel=(WATCH.sel+2)%3;else if(k==='ArrowDown')WATCH.sel=(WATCH.sel+1)%3;else if(k==='Enter')wUse(WATCH.sel);else return false;WATCH.last=0;return true}});
// app 2: ARMA (munição, modo de tiro, lanterna). Tocar na linha / Enter alterna o modo.
WATCH.apps.push({n:'ARMA',
  draw(c){c.fillStyle='#04080a';c.fillRect(0,0,256,256);c.textBaseline='middle';c.textAlign='center';
    const on=typeof PK!=='undefined'&&PK.on&&PK.d,fist=window.FIST&&FIST.on,d=on?PK.d:null;
    c.font='bold 15px "Courier New",monospace';c.fillStyle='#8fa59a';c.fillText(fist?'PUNHOS':d?d.n:'SEM ARMA',128,34);
    if(d&&!fist){const lo=W.mag<=Math.max(2,Math.round((d.cap||30)*.2));c.font='bold 64px "Courier New",monospace';c.fillStyle=lo?'#ff5a40':'#f2f6f4';c.fillText(String(W.mag),128,92);
      c.font='bold 20px "Courier New",monospace';c.fillStyle='#9fb4aa';c.fillText('RESERVA '+W.res,128,136);
      c.font='bold 17px "Courier New",monospace';c.fillStyle='#ffd23a';c.fillText('MODO  '+(d.auto?(W.auto?'AUTO':'SEMI'):'SEMI'),128,170)}
    c.font='bold 17px "Courier New",monospace';c.fillStyle=(typeof flashOn!=='undefined'&&flashOn)?'#ffe28a':'#5d6b64';c.fillText('LUZ  '+((typeof flashOn!=='undefined'&&flashOn)?'LIGADA':'DESLIGADA'),128,200)},
  tap(x,y){if(y>150&&y<186){if(typeof toggleMode==='function')toggleMode()}else if(y>=186&&y<222){if(typeof toggleLight==='function')toggleLight()}WATCH.last=0},
  key(k){if(k==='Enter'){if(typeof toggleMode==='function')toggleMode();WATCH.last=0;return true}return false}});
// app 3: MAPA + bússola (norte para cima, centrado no jogador; limites da ilha e veículos como pontos)
const W_BEAR=()=>{let b=-P.yaw*180/Math.PI;b=((b%360)+360)%360;return b};
WATCH.apps.push({n:'MAPA',
  draw(c){c.fillStyle='#04080a';c.fillRect(0,0,256,256);c.textBaseline='middle';c.textAlign='center';
    const b=W_BEAR(),dir=['N','NE','L','SE','S','SO','O','NO'][Math.round(b/45)%8];
    c.font='bold 22px "Courier New",monospace';c.fillStyle='#f2f6f4';c.fillText(dir+' '+String(Math.round(b)%360).padStart(3,'0')+'°',128,24);
    const cx=128,cy=130,R=80,k=R/240,px=P.pos.x,pz=P.pos.z;
    c.save();c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.clip();c.fillStyle='#0c1612';c.fillRect(cx-R,cy-R,R*2,R*2);
    const B=(typeof MAP!=='undefined'&&MAP.bounds)||null;
    if(B){const x0=cx+(B[0]-px)*k,x1=cx+(B[1]-px)*k,y0=cy+(B[2]-pz)*k,y1=cy+(B[3]-pz)*k;c.fillStyle='#14281d';c.fillRect(x0,y0,x1-x0,y1-y0);c.strokeStyle='#3a6a52';c.lineWidth=2;c.strokeRect(x0,y0,x1-x0,y1-y0)}
    c.strokeStyle='rgba(255,255,255,.07)';c.lineWidth=1;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(cx+i*R/2,cy-R);c.lineTo(cx+i*R/2,cy+R);c.moveTo(cx-R,cy+i*R/2);c.lineTo(cx+R,cy+i*R/2);c.stroke()}
    if(window.VEH&&VEH.list)for(const v of VEH.list){const x=cx+(v.x-px)*k,y=cy+(v.z-pz)*k;c.fillStyle=VEH.cur===v?'#ffffff':'#ffc860';c.fillRect(x-2.5,y-2.5,5,5)}
    c.restore();c.strokeStyle='#8fa59a';c.lineWidth=2;c.beginPath();c.arc(cx,cy,R,0,Math.PI*2);c.stroke();
    c.save();c.translate(cx,cy);c.rotate(b*Math.PI/180);c.fillStyle='#ff5a40';c.beginPath();c.moveTo(0,-9);c.lineTo(6,7);c.lineTo(0,4);c.lineTo(-6,7);c.closePath();c.fill();c.restore();
    c.font='bold 13px "Courier New",monospace';c.fillStyle='#8fa59a';c.fillText('N',cx,cy-R-9);
    c.font='bold 12px "Courier New",monospace';c.fillStyle='#6f8379';c.fillText('X '+Math.round(px)+'  Z '+Math.round(pz),128,222)}});
// app 4: VEÍCULO (velocidade, combustível, bateria, temperatura). Combustível/bateria/temperatura são só mostrados (simulados, sem efeito no jogo).
function wVS(v){return v.ws||(v.ws={fuel:100,bat:100,temp:30})}
WATCH.apps.push({n:'VEÍCULO',
  draw(c){c.fillStyle='#04080a';c.fillRect(0,0,256,256);c.textBaseline='middle';c.textAlign='center';
    const v=window.VEH&&VEH.cur;c.font='bold 15px "Courier New",monospace';c.fillStyle='#8fa59a';c.fillText(v?v.d.n:'VEÍCULO',128,32);
    if(!v){c.font='bold 16px "Courier New",monospace';c.fillStyle='#5d6b64';c.fillText('FORA DE VEÍCULO',128,112);c.font='bold 12px "Courier New",monospace';c.fillText(isTouch?'USE O BOTÃO ENTRAR':'[G] ENTRA NO VEÍCULO',128,136);return}
    const S=wVS(v),kmh=Math.round(Math.abs(v.sp)*3.6);
    c.font='bold 62px "Courier New",monospace';c.fillStyle='#f2f6f4';c.fillText(String(kmh),128,84);c.font='bold 14px "Courier New",monospace';c.fillStyle='#9fb4aa';c.fillText('KM/H'+(v.sp<-.5?'  RÉ':''),128,122);
    const bar=(y,l,val,col,txt)=>{c.textAlign='left';c.font='bold 13px "Courier New",monospace';c.fillStyle='#9fb4aa';c.fillText(l,34,y);c.textAlign='right';c.fillStyle='#f2f6f4';c.fillText(txt,222,y);c.fillStyle='#1c2622';c.fillRect(34,y+9,188,6);c.fillStyle=col;c.fillRect(34,y+9,188*Math.max(0,Math.min(1,val)),6)};
    bar(142,'COMBUSTÍVEL',S.fuel/100,S.fuel<15?'#ff5a40':'#ffc860',Math.round(S.fuel)+'%');
    bar(170,'BATERIA',S.bat/100,'#9ad0ff',(11.8+S.bat*.026).toFixed(1)+'V');
    bar(198,'TEMPERATURA',(S.temp-30)/90,S.temp>105?'#ff5a40':'#8fd8a0',Math.round(S.temp)+'°C')}});
// simulação leve dos instrumentos + atualização automática ao entrar/sair do veículo
let wLastV=null,wPrevApp=0;
onFrame(dt=>{const v=window.VEH&&VEH.cur;
  if(v){const S=wVS(v),k=Math.min(1,Math.abs(v.sp)/v.d.mx);S.fuel=Math.max(0,S.fuel-(.012+.07*k)*dt);S.bat=Math.min(100,S.bat+(k>.05?.5:-.02)*dt);S.temp+=((72+28*k)-S.temp)*(1-Math.exp(-dt*.05))}
  else if(window.VEH&&VEH.list)for(const q of VEH.list)if(q.ws&&q.ws.temp>31)q.ws.temp+=(30-q.ws.temp)*(1-Math.exp(-dt*.02));
  if(v!==wLastV){if(v){wPrevApp=WATCH.app===4?0:WATCH.app;WATCH.app=4}else if(WATCH.app===4)WATCH.app=wPrevApp;wLastV=v;WATCH.last=0}
  const dd=WATCH.dash;if(dd){const on=!!v&&GS.mode==='play';dd.style.display=on?'block':'none';if(on&&performance.now()-(WATCH.dl||0)>100){WATCH.dl=performance.now();wDraw();dd.getContext('2d').drawImage(WATCH.cv,0,0,dd.width,dd.height)}}});
// ao dirigir o relógio não aparece em 1ª pessoa: o app VEÍCULO vira um painel redondo na tela
{const d=document.createElement('canvas');d.width=d.height=150;d.style.cssText='position:fixed;right:max(14px,2.5vw);bottom:max(96px,14vh);width:150px;height:150px;border-radius:50%;border:3px solid #55655d;background:#04080a;box-shadow:0 0 14px #000;z-index:6;display:none;pointer-events:none';document.body.appendChild(d);WATCH.dash=d}
function wDraw(){const n=WATCH.apps.length,a=WATCH.apps[WATCH.app]||WATCH.apps[0],c=WATCH.cx;try{a.draw(c)}catch(e){}
  for(let i=0;i<n;i++){c.fillStyle=i===WATCH.app?'#ffffff':'#3a4a44';c.beginPath();c.arc(128+(i-(n-1)/2)*14,234,i===WATCH.app?3.2:2.4,0,Math.PI*2);c.fill()}
  WATCH.tex.needsUpdate=true}
WATCH.go=function(d){const n=this.apps.length;this.app=(this.app+d+n)%n;this.last=0;try{tn(1300,1000,.03,.04)}catch(e){}};
// raio do antebraço no ponto do relógio: vértices da pele (já deformados pelos ossos) a menos de 1,2 cm ao longo do eixo; vale para qualquer personagem
function wArmR(fa,hd,center){
  const ax=hd.getWorldPosition(new THREE.Vector3()).sub(fa.getWorldPosition(new THREE.Vector3())).normalize(),v=new THREE.Vector3(),rs=[];
  FB.g.updateMatrixWorld(true);
  FB.g.traverse(o=>{if(!o.isSkinnedMesh||!o.geometry.attributes.position)return;o.skeleton.update();const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);o.boneTransform(i,v);v.applyMatrix4(o.matrixWorld).sub(center);const al=v.dot(ax);
      if(Math.abs(al)<.012){v.addScaledVector(ax,-al);const r=v.length();if(r<.09)rs.push(r)}}});
  if(rs.length<8)return .034;rs.sort((x,y)=>x-y);return rs[Math.min(rs.length-1,Math.floor(rs.length*.95))]}
// ---------- modelo (preso ao antebraço esquerdo) ----------
function wBuild(){
  const fa=FB.bn.forearmL,hd=FB.bn.handL;if(!fa||!hd)return;
  if(WATCH.g&&WATCH.g.parent)WATCH.g.parent.remove(WATCH.g);
  FB.g.updateMatrixWorld(true);const ws=new THREE.Vector3();fa.getWorldScale(ws);
  fa.updateWorldMatrix(true,false);
  const M=watchModelBuild(fa,hd,WATCH.tex,(g,pos)=>wArmR(fa,hd,fa.localToWorld(pos.clone())));const g=M.g,face=M.face,len=M.len;WATCH.armR=M.Rw;
  fa.add(g);WATCH.g=g;WATCH.face=face;WATCH.bone=fa;WATCH.len=len;wSetRoll(WATCH.roll)}
function wSetRoll(r){WATCH.roll=r;if(!WATCH.g)return;const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r);WATCH.g.quaternion.copy(WATCH.g.userData.q).multiply(q);WATCH.g.userData.q0=null}
// ---------- levantar o pulso: alvo da mão esquerda (chamado de fp-body.js antes do IK) ----------
const W_FW=new THREE.Vector3(),W_RT=new THREE.Vector3(),W_UP=new THREE.Vector3(),W_A0=new THREE.Vector3(),W_A1=new THREE.Vector3(),W_N=new THREE.Vector3(),W_T=new THREE.Vector3(),W_X=new THREE.Vector3();
WATCH.arm=function(fp){
  const now=performance.now(),dt=Math.min(.1,(now-this.tr)/1000);this.tr=now;
  const want=this.tgt&&!W.trig&&!W.aim&&!PK.rl&&!PH.dead?1:0;
  this.r+=(want-this.r)*(1-Math.exp(-dt*9));if(this.r<.003)this.r=0;if(want&&this.r>.997)this.r=1;
  if(this.r>.01&&!(fp.tl&&fp.w>.01)){
    camera.updateMatrixWorld(true);const e=camera.matrixWorld.elements;W_RT.set(e[0],e[1],e[2]);W_UP.set(e[4],e[5],e[6]);W_FW.set(-e[8],-e[9],-e[10]);
    fp.wo=pkWatchCam(camera);fp.tl=camera.position.clone().addScaledVector(W_FW,this.k.fwd).addScaledVector(W_RT,this.k.right*(fp.wo.ax||1)).addScaledVector(W_UP,this.k.up);fp.w=this.r;fp.fo=null;fp.wo=pkWatchCam(camera)}};
// celular: o mostrador (não a mão) fica num ponto fixo na frente da câmera: mede onde ele está e desloca o braço inteiro (a partir do ombro, fora da tela) o que faltar. Vale para qualquer personagem, arma e tela.
const W_FP=new THREE.Vector3(0,-.035,-.13),W_FE=new THREE.Vector3(),W_FO=new THREE.Vector3();
function wCenter(){if(!isTouch)return;const b=FB.bn.upperarmL,w=WATCH.r*WATCH.r;if(!b||!b.parent)return;
  camera.updateMatrixWorld(true);WATCH.face.updateWorldMatrix(true,false);WATCH.face.getWorldPosition(W_FE);W_FO.copy(W_FP);camera.localToWorld(W_FO).sub(W_FE).multiplyScalar(w);
  b.getWorldPosition(W_FE).add(W_FO);b.position.copy(b.parent.worldToLocal(W_FE));b.updateWorldMatrix(false,true)}
onFrame(dt=>{
  if(!FB.bn||!FB.g||typeof FB.bn.forearmL==='undefined'){if(WATCH.g)WATCH.g.visible=false;return}
  if(WATCH.bone!==FB.bn.forearmL)wBuild();
  if(!WATCH.g)return;
  WATCH.g.visible=FB.g.visible;if(!FB.g.visible)return;
  const now=performance.now();if(now-WATCH.last>(WATCH.r>.1?110:1000)){WATCH.last=now;wDraw()}
  if(WATCH.r>.02&&WATCH.face){ // gira o antebraço em torno do próprio eixo até o mostrador olhar para a câmera
    const fa=FB.bn.forearmL,hd=FB.bn.handL;wCenter();watchTilt(WATCH,camera.position,0); // tira a inclinação do quadro anterior antes de calcular o giro do antebraço
    // o mostrador está fora do eixo do antebraço: girar muda a direção até a câmera, então uma única volta não chega; repete até convergir (o editor converge quadro a quadro, o jogo recomeça a pose a cada quadro)
    for(let it=0;it<8;it++){fa.getWorldPosition(W_A0);hd.getWorldPosition(W_A1);W_A1.sub(W_A0).normalize();
      WATCH.face.updateWorldMatrix(true,false);WATCH.face.getWorldPosition(W_X);W_N.set(0,0,1).transformDirection(WATCH.face.matrixWorld);W_T.copy(camera.position).sub(W_X);
      W_N.addScaledVector(W_A1,-W_N.dot(W_A1));W_T.addScaledVector(W_A1,-W_T.dot(W_A1));
      if(!(W_N.lengthSq()>1e-6&&W_T.lengthSq()>1e-6))break;
      const ang=Math.atan2(W_A1.dot(W_N.clone().cross(W_T)),W_N.dot(W_T))*(it?1:WATCH.r);if(Math.abs(ang)<.002)break;FB_AX.copy(W_A1);fbBend(fa,ang)}
    watchTilt(WATCH,camera.position,WATCH.r);wCenter();
    // endireita o texto: gira só o mostrador em torno da própria normal até o "cima" do canvas coincidir com o "cima" da tela
    camera.updateMatrixWorld(true);const ce=camera.matrixWorld.elements;W_UP.set(ce[4],ce[5],ce[6]);
    WATCH.face.updateWorldMatrix(true,false);W_N.set(0,0,1).transformDirection(WATCH.face.matrixWorld);W_T.set(0,1,0).transformDirection(WATCH.face.matrixWorld);
    W_UP.addScaledVector(W_N,-W_UP.dot(W_N)).normalize();W_T.addScaledVector(W_N,-W_T.dot(W_N)).normalize();
    const er=Math.atan2(W_N.dot(W_T.clone().cross(W_UP)),W_T.dot(W_UP));WATCH.face.rotation.z+=er*Math.min(1,dt*14)}
  else if(WATCH.face){WATCH.face.rotation.z*=.85;if(WATCH.g)watchTilt(WATCH,camera.position,0)}});
// ---------- controles ----------
addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&typeof active!=='undefined'&&active&&GS.mode==='play')WATCH.tgt=1;
  if(WATCH.r>.3&&WATCH.tgt&&!(window.VEH&&VEH.cur)){
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){WATCH.go(e.code==='ArrowRight'?1:-1);e.preventDefault();e.stopImmediatePropagation();return}
    const ap=WATCH.apps[WATCH.app];if(ap&&ap.key&&ap.key(e.code)){e.preventDefault();e.stopImmediatePropagation()}}},true);
addEventListener('keyup',e=>{if(e.code==='KeyT')WATCH.tgt=0});
addEventListener('blur',()=>{WATCH.tgt=0});
addEventListener('wheel',e=>{if(!WATCH.tgt||WATCH.r<.3||e.shiftKey)return;e.preventDefault();e.stopPropagation();if(!WATCH.wl||performance.now()-WATCH.wl>120){WATCH.wl=performance.now();WATCH.go(e.deltaY>0?1:-1)}},{capture:true,passive:false});
{const b=document.querySelector('.btn[data-a="watch"]');if(b)b.addEventListener('pointerdown',e=>{e.preventDefault();WATCH.tgt^=1;b.classList.toggle('on',!!WATCH.tgt)})}
// celular: tocar no mostrador (raio da câmera até o visor -> coordenadas do canvas): bordas trocam de app, o resto vai para o app
const W_RC=new THREE.Raycaster(),W_V2=new THREE.Vector2();
addEventListener('touchstart',e=>{
  if(typeof active==='undefined'||!active||WATCH.r<.7||!WATCH.face)return;
  for(const t of e.changedTouches){
    W_V2.set(t.clientX/innerWidth*2-1,-(t.clientY/innerHeight)*2+1);camera.updateMatrixWorld(true);WATCH.face.updateWorldMatrix(true,false);W_RC.setFromCamera(W_V2,camera);
    const h=W_RC.intersectObject(WATCH.face,false)[0];if(!h||!h.uv)continue;
    const x=h.uv.x*256,y=(1-h.uv.y)*256;e.preventDefault();e.stopPropagation();
    if(x<56)WATCH.go(-1);else if(x>200)WATCH.go(1);else{const ap=WATCH.apps[WATCH.app];if(ap&&ap.tap)ap.tap(x,y)}
    return}},{capture:true,passive:false});

// ---------- interface: "SÓ RELÓGIO" (padrão) ou "CLÁSSICO" (ECG/EEG/identificação na tela) ----------
WATCH.hud=(()=>{try{return localStorage.getItem('horncam_hud')==='c'?'c':'w'}catch(e){return'w'}})();
function wHudApply(){document.body.classList.toggle('hudw',WATCH.hud==='w');const b=document.getElementById('opthud');if(b){b.textContent=WATCH.hud==='w'?'SÓ RELÓGIO':'CLÁSSICO';b.classList.toggle('on',WATCH.hud==='w')}}
{const b=document.getElementById('opthud');if(b)b.addEventListener('click',()=>{WATCH.hud=WATCH.hud==='w'?'c':'w';try{localStorage.setItem('horncam_hud',WATCH.hud)}catch(e){}wHudApply()});wHudApply()}
// ---------- alertas: vida baixa / munição baixa (o relógio pisca e vibra; no modo "só relógio" também aparece um aviso pequeno, pois o relógio fica fora da tela quando abaixado) ----------
function wAlert(){if(typeof PH==='undefined'||PH.dead||GS.mode!=='play')return'';if(PH.hp<30)return'VIDA BAIXA';
  if(typeof PK!=='undefined'&&PK.on&&PK.d&&!(window.FIST&&FIST.on)&&typeof W!=='undefined'){if(W.mag<=0&&W.res<=0)return'SEM MUNIÇÃO';if(W.mag<=Math.max(2,Math.round((PK.d.cap||30)*.2))&&W.res>0)return'MUNIÇÃO BAIXA'}return''}
{const el=document.createElement('div');el.id='walert';document.body.appendChild(el);let prev='';
  onFrame(dt=>{const a=wAlert();WATCH.al=a;
    if(a!==prev){if(a){try{tn(900,640,.09,.05)}catch(e){}if(a==='VIDA BAIXA'&&navigator.vibrate)try{navigator.vibrate([90,60,90])}catch(e){}WATCH.last=0}prev=a}
    el.textContent=a;el.style.display=(a&&WATCH.hud==='w'&&WATCH.r<.5)?'block':'none';
    })}
