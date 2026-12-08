// [HORNCAM] js/ui/menu-scene.js
// ---------- Menu: sala de monitoramento escura. Fundo = imagem de referência; telas (ruído, glitch), REC, LEDs e a luz das TVs piscando são animados por cima. Passa pelo mesmo pós-processamento da câmera do jogador ----------
const menuScene=new THREE.Scene();menuScene.background=new THREE.Color(0x000000);
const menuCam=new THREE.PerspectiveCamera(40,1,.1,60);menuCam.position.set(0,0,7);
const TVW=1291,TVH=724;
const tvG=new THREE.Group(),tvIn=new THREE.Group();tvG.add(tvIn);menuScene.add(tvG); // tvIn: 1 unidade = 1 pixel da imagem (x p/ direita, y = -linha)
const tvImg=new Image(),bgTex=new THREE.Texture(tvImg);
bgTex.minFilter=bgTex.magFilter=THREE.LinearFilter;bgTex.generateMipmaps=false;
tvImg.onload=()=>{bgTex.needsUpdate=true};
tvImg.src='assets/menu-bg.jpg'; // imagem de fundo do menu (antes embutida em base64 nesta linha)
const bgMat=new THREE.MeshBasicMaterial({map:bgTex,color:0xeeeeee,depthTest:false,depthWrite:false});const BG_GAIN=2.5; // brilho da imagem de fundo (multiplicador; antes 1.0)
{const m=new THREE.Mesh(new THREE.PlaneGeometry(TVW,TVH),bgMat);m.position.set(TVW/2,-TVH/2,0);m.renderOrder=0;tvIn.add(m);}
{ // bordas de cima e de baixo da imagem esmaecem para o preto (aparecem no retrato e em telas quadradas)
  const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);
  gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.45,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,4,64);
  const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;
  const mt=new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false});
  [[0,0],[1,Math.PI]].forEach(([b,r])=>{const e=new THREE.Mesh(new THREE.PlaneGeometry(TVW,80),mt);e.position.set(TVW/2,b?-(TVH-40):-40,0);e.rotation.z=r;e.renderOrder=1;tvIn.add(e)});
}
const faceT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d');
  g.fillStyle='#050706';g.fillRect(0,0,128,96);
  const gr=g.createRadialGradient(64,44,4,64,48,40);gr.addColorStop(0,'#dfe3d6');gr.addColorStop(1,'#59604f');
  g.fillStyle=gr;g.beginPath();g.ellipse(64,48,23,37,0,0,6.2832);g.fill();
  g.fillStyle='#000';g.beginPath();g.ellipse(53,40,6,10,.15,0,6.2832);g.fill();g.beginPath();g.ellipse(75,40,6,10,-.15,0,6.2832);g.fill();
  g.beginPath();g.ellipse(64,70,6,13,0,0,6.2832);g.fill();
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(52,37,2,2);g.fillRect(74,37,2,2);
  g.fillStyle='rgba(0,0,0,.3)';for(let y=0;y<96;y+=3)g.fillRect(0,y,128,1);
  const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;return t})();
// telas: o shader amostra a própria imagem de fundo (feeds das câmeras) ou gera chiado (telas fora do ar)
const tvVS='varying vec2 vQ,vI;void main(){vQ=uv;vI=vec2(position.x/1291.,1.+position.y/724.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const tvFS=`varying vec2 vQ,vI;uniform sampler2D uBg,uFace,uOwn;uniform float uUseOwn;uniform float uT,uMode,uLv,uGl,uPh,uScare,uFps;uniform vec2 uRes;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 q=abs(vQ-.5)*2.;
  float e=pow(pow(q.x,5.)+pow(q.y,5.),.2);
  float m=1.-smoothstep(.84,1.,e);
  vec3 c;
  if(uMode<.5||uMode>2.5){
    float band=h(vec2(floor(vQ.y*uRes.y*.12),floor(uT*18.)));
    float dx=(band-.5)*uGl*.012*step(.55,band);
    vec2 uv=vec2(vI.x+dx,vI.y);
    if(uUseOwn>.5)uv=vec2(vQ.x+dx,1.-vQ.y);
    float ca=.0009*(1.+uGl*3.);
    if(uUseOwn>.5)c=vec3(texture2D(uOwn,uv+vec2(ca,0.)).r,texture2D(uOwn,uv).g,texture2D(uOwn,uv-vec2(ca,0.)).b);else c=vec3(texture2D(uBg,uv+vec2(ca,0.)).r,texture2D(uBg,uv).g,texture2D(uBg,uv-vec2(ca,0.)).b);
    float bar=fract(vQ.y-uT*.11+uPh);
    c*=1.+.2*smoothstep(0.,.05,bar)*(1.-smoothstep(.05,.22,bar));
    c*=.94+.06*sin(vQ.y*uRes.y*1.9+uT*6.);
    c+=(h(vQ*uRes+fract(uT)*91.)-.5)*(.012+.1*dot(c,vec3(.33))+uGl*.22);
    c*=uLv;
  }else{
    float fr=floor(uT*uFps);
    float v;
    if(uMode<1.5){
      vec2 p=vQ*uRes;
      float f1=h(floor(p*.8)+fr*vec2(17.,31.));
      vec2 pp=p*.15+fr*vec2(3.1,1.7),ii=floor(pp),ff=fract(pp);ff=ff*ff*(3.-2.*ff);
      float n2=mix(mix(h(ii),h(ii+vec2(1.,0.)),ff.x),mix(h(ii+vec2(0.,1.)),h(ii+vec2(1.,1.)),ff.x),ff.y);
      v=smoothstep(.06,1.,mix(f1,n2,.62));
    }else{
      float row=floor(vQ.y*uRes.y*.6);
      float rn=h(vec2(row,fr));
      float n=h(vec2(floor(vQ.x*uRes.x*(.03+.22*rn)+rn*50.),row+fr*3.));
      v=.2+.1*h(vec2(row*.5,fr))+.95*n*n*n*n;
    }
    c=vec3(.72,.82,1.)*v*uLv;
    c*=1.-.3*smoothstep(.5,1.,e);
    if(uScare>.5)c=texture2D(uFace,vQ).rgb*vec3(.85,.95,1.)*uLv*1.1;
  }
  gl_FragColor=vec4(c,m);
}`;
function tvQuad(c,mat){ // c = TLx,TLy,TRx,TRy,BRx,BRy,BLx,BLy em pixels da imagem
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([c[0],-c[1],0,c[2],-c[3],0,c[4],-c[5],0,c[6],-c[7],0],3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));
  g.setIndex([0,3,2,0,2,1]);
  const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=3;tvIn.add(m);return m}
// imagem própria da câmera da SALA DE AUTÓPSIA (desenhada aqui, original): parede de gavetas, mesa de aço e luminárias
const autCam=(()=>{const c=document.createElement('canvas');c.width=370;c.height=280;const g=c.getContext('2d');
  g.fillStyle='#16221f';g.fillRect(0,0,370,280);
  g.fillStyle='#0c1412';g.fillRect(0,0,370,34); // forro escuro
  g.fillStyle='#e8f0ea';[[60,10],[155,10],[250,10]].forEach(([x,y])=>g.fillRect(x,y,52,12)); // painéis de luz
  g.fillStyle='#1d2f2a';g.fillRect(0,34,370,150); // parede
  g.fillStyle='#2b3a38';g.fillRect(0,184,370,96); // piso
  g.fillStyle='#46514f'; // módulo de gavetas
  g.fillRect(20,70,150,114);g.strokeStyle='#10181a';g.lineWidth=2;
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){g.strokeRect(26+i*48,76+j*54,42,48);g.fillStyle='#8a9694';g.fillRect(44+i*48,96+j*54,6,3)}
  g.fillStyle='#6a1f1c';g.fillRect(205,60,6,150); // marca vermelha
  g.fillStyle='#aab4b2';g.beginPath();g.moveTo(190,200);g.lineTo(330,200);g.lineTo(350,226);g.lineTo(170,226);g.fill(); // mesa
  g.fillStyle='#5b6664';g.fillRect(200,226,8,40);g.fillRect(312,226,8,40);
  g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<280;y+=3)g.fillRect(0,y,370,1);
  const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t})();
// imagem própria da câmera do SANATÓRIO (desenhada aqui, original): fachada de noite, janelas acesas, cerca e portão
const snCam=(()=>{const c=document.createElement('canvas');c.width=370;c.height=280;const g=c.getContext('2d');
  const sk=g.createLinearGradient(0,0,0,150);sk.addColorStop(0,'#0b1117');sk.addColorStop(1,'#1c2a30');g.fillStyle=sk;g.fillRect(0,0,370,280);
  g.fillStyle='#10160f';g.fillRect(0,196,370,84); // gramado
  g.fillStyle='#262b2e';g.beginPath();g.moveTo(40,110);g.lineTo(150,110);g.lineTo(150,84);g.lineTo(220,84);g.lineTo(220,110);g.lineTo(330,110);g.lineTo(330,196);g.lineTo(40,196);g.fill(); // corpo do prédio
  g.fillStyle='#14181b';g.beginPath();g.moveTo(150,84);g.lineTo(185,56);g.lineTo(220,84);g.fill();g.beginPath();g.moveTo(34,112);g.lineTo(100,92);g.lineTo(150,112);g.fill();g.beginPath();g.moveTo(220,112);g.lineTo(270,92);g.lineTo(336,112);g.fill(); // telhados
  for(let i=0;i<10;i++)for(let j=0;j<2;j++){const x=52+i*27,y=122+j*36,on=((i*7+j*3)%5)<2;g.fillStyle=on?'#d9b36a':'#0d1114';g.fillRect(x,y,12,18)}
  g.fillStyle='#d9b36a';g.fillRect(179,166,12,26); // porta iluminada
  g.strokeStyle='#07090a';g.lineWidth=2;for(let x=10;x<360;x+=9){g.beginPath();g.moveTo(x,200);g.lineTo(x,226);g.stroke()}g.beginPath();g.moveTo(0,206);g.lineTo(370,206);g.moveTo(0,222);g.lineTo(370,222);g.stroke();
  g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<280;y+=3)g.fillRect(0,y,370,1);
  const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t})();
// o monitor da sala de autópsia mostra a mesma imagem da câmera do tripé da sala (assets/cam-feed.jpg); o desenho acima fica até a foto carregar
{const im=new Image();im.onload=()=>{const c=autCam.image,g=c.getContext('2d');g.save();g.translate(0,c.height);g.scale(1,-1);g.drawImage(im,150,0,960,720,0,0,c.width,c.height);g.restore();autCam.needsUpdate=true};im.src='assets/cam-feed.jpg'}
const TV_SCR=[ // m: 0 = câmera, 1 = chiado de pontos, 2 = chiado em linhas, 3 = NO SIGNAL
  {m:1,q:[244,101,353,102,352,188,246,183],r:[110,86],fps:22,b:.9,j:.2},
  {m:0,q:[433,123,615,138,618,263,437,259],r:[185,140],b:1,j:.05,ph:.3,map:'ilha'},   // monitor da ILHA (antes CH 02; a sala de autópsia continua em #autopsia)
  {m:3,q:[241,224,410,224,410,331,241,331],r:[170,107],b:1,j:.03,ph:.5},   // NO SIGNAL
  {m:0,q:[577,290,712,291,712,376,579,377],r:[135,86],b:1,j:.06,ph:.7,map:'sanatorio'},    // monitor do SANATÓRIO (antes CH 03)
  {m:0,q:[201,393,494,386,496,578,207,611],r:[293,215],b:1,j:.04,ph:.1,map:'galpao'},   // monitor dos GALPÕES (antes CH 01)
  {m:2,q:[583,433,766,426,768,562,586,577],r:[184,145],fps:26,b:.9,j:.2}   // linhas estouradas
];
for(const s of TV_SCR){
  s.mt=new THREE.ShaderMaterial({uniforms:{uBg:{value:bgTex},uFace:{value:faceT},uOwn:{value:s.map==='sanatorio'?snCam:autCam},uUseOwn:{value:s.map==='autopsia'||s.map==='sanatorio'?1:0},uT:{value:0},uMode:{value:s.m},uLv:{value:1},uGl:{value:0},uPh:{value:s.ph||0},uScare:{value:0},uFps:{value:s.fps||25},uRes:{value:new THREE.Vector2(s.r[0],s.r[1])}},
    vertexShader:tvVS,fragmentShader:tvFS,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
  tvQuad(s.q,s.mt);s.gl=0;s.lv=1;}
function radTex(sz,stops){const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d'),r=g.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);
  stops.forEach(([o,col])=>r.addColorStop(o,col));g.fillStyle=r;g.fillRect(0,0,sz,sz);const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t}
const glowT=radTex(64,[[0,'rgba(255,255,255,1)'],[.35,'rgba(255,255,255,.45)'],[1,'rgba(255,255,255,0)']]);
const dotT=radTex(32,[[0,'rgba(255,205,195,1)'],[.3,'rgba(255,40,40,1)'],[.55,'rgba(255,20,20,.5)'],[1,'rgba(255,0,0,0)']]);
function tvPlane(tex,x,y,w,h,col,blend,ro){
  const mt=new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,opacity:0,blending:blend,depthTest:false,depthWrite:false});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mt);m.position.set(x,-y,0);m.renderOrder=ro;tvIn.add(m);return mt}
// luz que cada tela joga no ambiente (pisca junto com a tela que a comanda): x, y, largura, altura, cor, opacidade base, índice da tela
const TV_GL=[
  [298,145,300,230,0x9db4e8,.10,0],[525,195,520,400,0x9db8ee,.09,1],[326,277,420,300,0x9db0e0,.04,2],[645,333,380,260,0x9fb9f0,.09,3],
  [350,498,780,560,0xa5bef5,.12,4],[675,502,460,360,0x9fb4e8,.08,5],[360,655,520,120,0x8fb0ff,.09,4],[900,200,520,640,0x8aa0d0,.035,1]
].map(([x,y,w,h,c,o,s])=>({mt:tvPlane(glowT,x,y,w,h,c,THREE.AdditiveBlending,2),o,s}));
const redG=tvPlane(glowT,480,160,1500,900,0xff2010,THREE.AdditiveBlending,6);
const TV_REC=[[481.7,405,18,0],[702.7,301.3,13,.5]].map(([x,y,s,ph])=>({mt:tvPlane(dotT,x,y,s,s,0xffffff,THREE.NormalBlending,7),ph}));
const TV_LED=[[354,200],[410.5,340.5],[714,389],[505.7,617.4],[768.5,575.7],[580,101]].map(([x,y],i)=>({mt:tvPlane(dotT,x,y,9,9,0xffffff,THREE.AdditiveBlending,7),i}));
// nomes dos mapas sobre os monitores (cobrem o 'CH 0x' da imagem): x,y = canto esquerdo/centro vertical em px da imagem
const TV_TAG={galpao:'GALPÕES',autopsia:'SALA DE AUTÓPSIA',sanatorio:'SANATÓRIO',ilha:'ILHA'};
function tvLabel(txt,x,y,fs,w,h){
  const c=document.createElement('canvas');c.width=w*3;c.height=h*3;const g=c.getContext('2d');
  g.fillStyle='rgba(6,10,14,.82)';g.fillRect(0,0,c.width,c.height);
  g.font='700 '+fs*3+'px "Courier New",monospace';g.textBaseline='middle';g.fillStyle='#dfe8f2';g.fillText(txt,5*3,c.height/2+3);
  const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;
  const mt=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.9,depthTest:false,depthWrite:false});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mt);m.position.set(x+w/2,-y,0);m.renderOrder=4;tvIn.add(m);return mt}
const TV_LBL=[
  {scr:4,mt:tvLabel(TV_TAG.galpao,208,414,19,112,26)},
  {scr:1,mt:tvLabel(TV_TAG.ilha,440,138,13,134,17)},
  {scr:3,mt:tvLabel(TV_TAG.sanatorio,574,301,9,76,13)} // cobre o 'CH 03'
];
const INTRO_TV={galpao:{cx:349.5,cy:492,w:260,scr:4},autopsia:{cx:525,cy:193,w:165,scr:1},sanatorio:{cx:645,cy:333,w:150,scr:3},ilha:{cx:525,cy:193,w:165,scr:1}}; // centro, largura de enquadramento e índice da tela de cada mapa
// foco do menu: ao escolher um mapa a câmera desliza até o monitor dele (suave, independente do FPS); MBASE = pose base da imagem inteira
let selMap=null;const MBASE={s:1,x:0,y:0},FOC={e:0,tgt:0,cx:0,cy:0,w:260,tx:0,ty:0,tw:260};
function menuFocus(id){const tv=INTRO_TV[id];if(!tv)return;selMap=id;
  if(FOC.tgt===0&&FOC.e<.01){FOC.cx=tv.cx;FOC.cy=tv.cy;FOC.w=tv.w}
  FOC.tx=tv.cx;FOC.ty=tv.cy;FOC.tw=tv.w;FOC.tgt=1}
function menuUnfocus(now){selMap=null;FOC.tgt=0;if(now)FOC.e=0}
function menuFocusTick(dt){
  const k=1-Math.exp(-dt*5);FOC.e+=(FOC.tgt-FOC.e)*k;FOC.cx+=(FOC.tx-FOC.cx)*k;FOC.cy+=(FOC.ty-FOC.cy)*k;FOC.w+=(FOC.tw-FOC.w)*k;
  if(FOC.tgt===0&&FOC.e<.003){FOC.e=0;tvG.scale.setScalar(MBASE.s);tvG.position.set(MBASE.x,MBASE.y,0);return}
  const a=menuCam.aspect,hh=Math.tan(20*Math.PI/180)*7,vw=Math.min(TVW,TVH*a);
  const Kf=Math.max(1.15,Math.min(3,.5*vw/FOC.w)),gs=MBASE.s*Kf,land=a>=1.15;
  const tx=-gs*FOC.cx+(land?-.3*hh*a:0),ty=gs*FOC.cy+(land?0:.3*hh),e=FOC.e*FOC.e*(3-2*FOC.e);
  tvG.scale.setScalar(MBASE.s+(gs-MBASE.s)*e);tvG.position.set(MBASE.x+(tx-MBASE.x)*e,MBASE.y+(ty-MBASE.y)*e,0)}
let menuScare=false,MENU_ON=false,nextDip=1.5,dipEnd=0;
function tvTick(t){
  const sc=false;menuScare=false; // sem susto: as telas fora do ar ficam só com chiado
  if(t>=nextDip){dipEnd=t+.06+Math.random()*.22;nextDip=dipEnd+2+Math.random()*5;}      // oscilação de energia: as luzes tremem juntas
  const dip=t<dipEnd?(Math.random()<.55?.2+Math.random()*.5:1.12):1;
  bgMat.color.setScalar((.9+.04*Math.sin(t*9)+(Math.random()-.5)*.05)*(.55+.45*dip)*BG_GAIN);
  for(let i=0;i<TV_SCR.length;i++){
    const s=TV_SCR[i],u=s.mt.uniforms,st=s.m===1||s.m===2;
    s.gl*=.86;if(!st&&Math.random()<.006)s.gl=1;
    let lv=s.b*(1+.05*Math.sin(t*(6+i*1.7)+i*2)+(Math.random()-.5)*(.06+s.j))*dip;
    if(sc)lv*=st?1.25:(Math.random()<.5?.35:1);
    if(s.map&&selMap)lv*=s.map===selMap?1.12:.55; // monitor do mapa escolhido fica mais vivo, o outro apaga
    s.lv=lv;u.uT.value=t;u.uLv.value=lv;u.uGl.value=s.gl+(sc&&!st?.7:0);u.uScare.value=sc&&st?1:0;
  }
  for(const l of TV_LBL)l.mt.opacity=Math.min(.95,.55+.4*TV_SCR[l.scr].lv)*(TV_SCR[l.scr].map&&selMap&&TV_SCR[l.scr].map!==selMap?.7:1);
  for(const g of TV_GL)g.mt.opacity=Math.max(0,g.o*TV_SCR[g.s].lv*(1+(Math.random()-.5)*.25));
  redG.opacity=sc?.2+Math.random()*.12:0;
  for(const r of TV_REC)r.mt.opacity=((t*.9+r.ph)%2<1)?1:0;
  for(const l of TV_LED)l.mt.opacity=((t*(1.2+l.i*.23)+l.i*.37)%1<.55)?.85:.2;
}
const MS={x:0,y:0,r:0};
function menuCamSway(t){ // fundo das TVs fica parado; só a interface balança (mão tremendo / respiração)
  menuCam.position.set(0,0,7);menuCam.rotation.set(0,0,0);
  const h=innerHeight,ppr=h/(2*Math.tan(20*Math.PI/180)),ppu=ppr/7,st=document.documentElement.style;
  const cx=.035*Math.sin(t*.7)+.01*Math.sin(t*3.1),cy=.025*Math.sin(t*1.1)+.008*Math.sin(t*4.3);
  const rx=.005*Math.sin(t*.9),ry=.006*Math.sin(t*.6),rz=.01*Math.sin(t*.4);
  MS.x=ry*ppr-cx*ppu;MS.y=rx*ppr+cy*ppu;MS.r=rz;
  st.setProperty('--mx',(ry*ppr-cx*ppu).toFixed(2)+'px');
  st.setProperty('--my',(rx*ppr+cy*ppu).toFixed(2)+'px');
  st.setProperty('--mr',(rz*57.2958).toFixed(3)+'deg');}
function fitMenuCam(a){menuCam.aspect=a;menuCam.updateProjectionMatrix();
  const hh=Math.tan(20*Math.PI/180)*7;let vw,cx,cy;
  // "cover": a imagem sempre preenche a tela (sem faixas pretas) em qualquer proporção
  vw=Math.min(TVW,TVH*a);                       // largura visível da imagem, em pixels da imagem
  const x0=a>=1.15?130:480;                      // paisagem: TVs à esquerda (UI à direita); retrato: foco nas TVs
  cx=Math.max(vw/2,Math.min(TVW-vw/2,a>=1.15?x0+vw/2:x0));cy=TVH/2;
  const gs=2*hh/(vw/a);
  tvG.scale.setScalar(gs);tvG.position.set(-gs*cx,gs*cy,0);MBASE.s=gs;MBASE.x=-gs*cx;MBASE.y=gs*cy;}
let menuWas=false;

scene.add(new THREE.HemisphereLight(0x8899aa, 0x222222, 0.35));

function noiseTex(base, amt, rep){
  const s=128, cv=document.createElement('canvas'); cv.width=cv.height=s;
  const g=cv.getContext('2d'), im=g.createImageData(s,s);
  for(let i=0;i<s*s;i++){const v=base+(Math.random()-.5)*amt; im.data[i*4]=v;im.data[i*4+1]=v;im.data[i*4+2]=v;im.data[i*4+3]=255;}
  g.putImageData(im,0,0); g.strokeStyle='rgba(0,0,0,.35)'; g.strokeRect(0,0,s,s);
  const t=texQ(new THREE.CanvasTexture(cv)); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep,rep); return t;
}
const H=8;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(840,580),new THREE.MeshStandardMaterial({map:(t=>{t.repeat.set(420,290);return t})(noiseTex(120,60,1)),color:0x7d8566,roughness:.95}));
floor.rotation.x=-Math.PI/2; floor.position.set(110,0,0); scene.add(floor);

const solids=[]; // AABBs {minX,maxX,minZ,maxZ}
const hitMeshes=[floor];
const PORTALS=[]; // portões de doca e portas de emergência (criados depois que o sistema de portas existe)
let seed=7; const rnd=()=> (seed=(seed*16807)%2147483647)/2147483647;

// ---------- Quadro da tela inicial (chamado por tick() em debug/profiler.js) ----------
// Mantém tudo que é só do menu fora do loop do jogo: HUD de câmera, capacete, TVs, balanço da câmera, pós-processamento e áudio do menu.
function menuFrame(dt,MENU){
  if(MENU!==menuWas){menuWas=MENU;if(MENU){hudReady=false;hudEl.classList.remove('on');}}
  hudEl.classList.toggle('on',hudReady||MENU);document.body.classList.toggle('menu',MENU);
  if(MENU){const tH=Math.tan(menuCam.fov*Math.PI/360)*menuCam.aspect;const k=2*Math.tan(20*Math.PI/180)*.15/innerHeight; // pixels da tela -> unidades no plano do capacete
    menuHelm.position.x=-(.8*tH*.15+.055)+MS.x*k;menuHelm.position.y=.02-MS.y*k;menuHelm.rotation.z=-MS.r;}
  MENU_ON=MENU;menuAudioTick(dt,MENU);post.uniforms.fk.value=MENU?.3:1;
  if(MENU){tvTick(time);if(!INTRO.on)menuFocusTick(dt);menuCamSway(time);post.uniforms.sig.value=menuScare?.25:0;post.uniforms.shake.value=0;introFrame();}
}
