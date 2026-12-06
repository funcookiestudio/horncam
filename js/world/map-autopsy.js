// [HORNCAM] js/world/map-autopsy.js
// ===== MAPA SEPARADO: SALA DE AUTÓPSIA 8x10x3,4 m (carregado no lugar de map-warehouse.js com ?mapa=autopsia) =====
// Fornece os mesmos globais que o mapa dos galpões (WH vazio: o sistema de luz em volume, apagão, fusíveis, comprimidos etc. ficam inativos).
// Texturas procedurais com relevo (bump), UV em metros (a textura mantém a escala real em qualquer caixa), oclusão ambiente "assada" nos vértices
// e no chão (sombras de contato), e tudo fundido em poucas malhas por material (poucos draw calls). Luzes: PointLights fixas, sem sombra.
const decorHit=[],DECK={},DGRID=new Map();
const LAMPDEF=[],BRK=[],WH=[];
const AUT={cx:320,cz:-150,W:10,D:16,H:3.4,k:1,lamps:[]};
const SPAWN_LIST=[[AUT.cx-3,AUT.cz-1.6],[AUT.cx-3,AUT.cz+2.2],[AUT.cx+3,AUT.cz-3.6],[AUT.cx+2.8,AUT.cz+3.4]];
AUT.inside=(x,z)=>Math.abs(x-AUT.cx)<AUT.W/2+.25&&Math.abs(z-AUT.cz)<AUT.D/2+.25||(x-AUT.cx>-1.2&&x-AUT.cx<10.2&&z-AUT.cz<-6.3&&z-AUT.cz>-AUT.D/2-5.3); // + corredor da casa
AUT.yaw=s=>Math.atan2(s[0]-AUT.cx,s[1]-AUT.cz); // de frente para a mesa de autópsia (centro da sala)
MAP.room=AUT; // contrato de mapa (core/map-contract.js)
// gavetas do necrotério (parede das gavetas): abrir/fechar com G / botão USE; ver ammo-crates.js (worldTick/useAct) e network.js ('mg')
const TROL={list:[],
  tick(){const blk=(T,x,z)=>{for(const o of solids)if(o.minX<x+T.hx-.02&&o.maxX>x-T.hx+.02&&o.minZ<z+T.hz-.02&&o.maxZ>z-T.hz+.02)return true;
      for(const O of this.list)if(O!==T&&Math.abs(O.wx-x)<O.hx+T.hx-.02&&Math.abs(O.wz-z)<O.hz+T.hz-.02)return true;return false};
    for(const T of this.list){const cx=Math.max(T.wx-T.hx,Math.min(P.pos.x,T.wx+T.hx)),cz=Math.max(T.wz-T.hz,Math.min(P.pos.z,T.wz+T.hz));
      let dx=P.pos.x-cx,dz=P.pos.z-cz,d=Math.hypot(dx,dz);if(d>=P.r)continue;
      let pen;if(d>1e-4){pen=P.r-d;dx/=d;dz/=d}else{dx=P.pos.x-T.wx;dz=P.pos.z-T.wz;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;pen=P.r}
      if(pen<.0005)continue;
      const nx=T.wx-dx*pen,nz=T.wz-dz*pen; // empurra o carrinho para longe do jogador
      if(blk(T,nx,nz)){P.pos.x+=dx*pen;P.pos.z+=dz*pen;continue}
      T.wx=nx;T.wz=nz;T.g.position.x=nx-AUT.cx;T.g.position.z=nz-AUT.cz}}};
const MORG={items:[],bodies:[],use:-1,s0:0,
  set(i,o,quiet){const it=this.items[i];if(!it||it.o===(o?1:0))return;it.o=o?1:0;if(!quiet){doorSnd(o);NET.send({t:'mg',i,o:o?1:0})}},
  toggle(i){const it=this.items[i];if(it)this.set(i,!it.o)},
  tick(dt){if(this.dot)this.dot.visible=false;for(const it of this.items){
      const ta=it.o?1:0,ts=(it.o&&it.a>.9)?1.3:0; // abre: porta primeiro, depois a maca; fecha: maca recolhe, depois a porta
      if(it.s>.02&&!it.o||it.s>.02&&it.a<.7){}
      it.s+=(ts-it.s)*Math.min(1,dt*2.6);if(Math.abs(it.s-ts)<.004)it.s=ts;
      const da=(it.o||it.s<.05)?ta:1; // só fecha a porta com a maca já dentro
      it.a+=(da-it.a)*Math.min(1,dt*(it.o?4.5:3));if(Math.abs(it.a-da)<.004)it.a=da;
      it.dg.rotation.y=-it.a*1.57;it.tg.position.z=it.s;it.tg.visible=true}},
  target(){ // só a gaveta para a qual o jogador está MIRANDO (raio da câmera contra a frente da gaveta), alcance 1,9 m
    if(PH.dead)return null;let best=null,bd=1.9;const dir=camera.getWorldDirection(new THREE.Vector3());
    if(dir.x>-.02)return null; // a parede das gavetas fica no -X
    scene.updateMatrixWorld(true);
    for(let i=0;i<this.items.length;i++){const it=this.items[i];
      if(!it.w)it.w=it.dg.parent.localToWorld(new THREE.Vector3(it.sx,it.sy,-4.8+.2)); // centro da frente da gaveta, em coordenadas do mundo
      const t=(it.w.x-camera.position.x)/dir.x;if(t<=0||t>=bd)continue;
      if(Math.abs(camera.position.z+dir.z*t-it.w.z)>.42||Math.abs(camera.position.y+dir.y*t-it.w.y)>.37)continue;
      bd=t;best={i,dist:t}}
    return best},
  hint(t){const it=this.items[t.i];hint.textContent=(isTouch?'USE':'[G]')+(it.o?' FECHAR':' ABRIR')+' GAVETA';hint.style.display='block';useBtn.classList.add('show');this.use=t.i;
    if(!this.dot){this.dot=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true,opacity:.9}));this.dot.renderOrder=999;this.dot.frustumCulled=false;scene.add(this.dot)}
    // fechada: ponto na fechadura (puxador da porta); aberta: ponto na ponta da maca
    const lp=it.o?new THREE.Vector3(it.sx,it.sy-.22,-4.82+it.s+.06):new THREE.Vector3(it.sx+.36,it.sy,-4.76+.04);
    this.dot.position.copy(it.dg.parent.localToWorld(lp));this.dot.visible=true}};
(function buildAutopsy(){
  const W=AUT.W,D=AUT.D,H=AUT.H,CX=AUT.cx,CZ=AUT.cz,TH=THREE;
  const LUZ=Math.max(.2,Math.min(4,parseFloat(new URLSearchParams(location.search).get('luz'))||1)); // ?luz=1.5 ajusta o brilho das lâmpadas
  // ---------- texturas procedurais ----------
  const RNG=(s=>()=>((s=(s*1664525+1013904223)>>>0)/4294967296))(20260);
  const cvs=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
  const tx=c=>{const t=texQ(new TH.CanvasTexture(c));t.wrapS=t.wrapT=TH.RepeatWrapping;return t};
  const spk=(g,w,h,n,a,s=2,l=0)=>{for(let k=0;k<n;k++){const v=RNG()<.5?255:l;g.fillStyle=`rgba(${v},${v},${v},${RNG()*a})`;g.fillRect(RNG()*w,RNG()*h,s,s)}};
  const mkT=(w,h,col,bump,ts,bs)=>({map:tx(cvs(w,h,col)),bump:bump?tx(cvs(w,h,bump)):null,ts,bs:bs||1});
  const grey=(g,w,h,v)=>{g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,0,w,h)};
  function tileTex(base,grout,n,vr,ts,bs){ // azulejos: esmalte com reflexo, trincas, lascas, escorridos de sujeira
    const tiles=(g,w,h,bumpMode)=>{const s=w/n;
      if(bumpMode)grey(g,w,h,20);else{g.fillStyle=grout;g.fillRect(0,0,w,h)}
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=(RNG()-.5)*vr,x=i*s,y=j*s;
        if(bumpMode){g.fillStyle=`rgb(${200+(RNG()-.5)*30},${200},${200})`;g.fillRect(x+1.5,y+1.5,s-3,s-3);continue}
        const gr=g.createLinearGradient(x,y,x+s,y+s);
        gr.addColorStop(0,`rgb(${base[0]+v+11},${base[1]+v+11},${base[2]+v+11})`);gr.addColorStop(1,`rgb(${base[0]+v-9},${base[1]+v-9},${base[2]+v-9})`);
        g.fillStyle=gr;g.fillRect(x+1.5,y+1.5,s-3,s-3);
        g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+3,y+3,s*.55,2);g.fillRect(x+3,y+3,2,s*.4)}
      for(let k=0;k<n*n*.09;k++){const x=RNG()*w,y=RNG()*h;g.strokeStyle=bumpMode?'rgba(0,0,0,.8)':'rgba(0,0,0,.38)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(RNG()-.5)*s*.5,y+RNG()*s*.8);g.stroke()}
      for(let k=0;k<n*n*.06;k++){const x=(RNG()*n|0)*s+s-9,y=(RNG()*n|0)*s+s-9;g.fillStyle=bumpMode?'rgb(60,60,60)':'rgba(15,28,28,.65)';g.fillRect(x,y,7,7)}
      if(!bumpMode){for(let k=0;k<9;k++){const x=RNG()*w,l=RNG()*h*.8,gr=g.createLinearGradient(0,0,0,l);gr.addColorStop(0,'rgba(10,18,12,.16)');gr.addColorStop(1,'rgba(10,18,12,0)');g.fillStyle=gr;g.fillRect(x,0,1+RNG()*4,l)}
        spk(g,w,h,900,.12)}};
    return mkT(512,512,(g,w,h)=>tiles(g,w,h,false),(g,w,h)=>tiles(g,w,h,true),ts,bs)}
  function paintTex(c0,ts){ // tinta de parede: manchas, infiltração, bolhas e lascas
    return mkT(512,512,(g,w,h)=>{g.fillStyle=c0;g.fillRect(0,0,w,h);
      for(let k=0;k<60;k++){const x=RNG()*w,y=RNG()*h,r=20+RNG()*70,gr=g.createRadialGradient(x,y,0,x,y,r);const d=RNG()<.5;gr.addColorStop(0,d?'rgba(8,24,24,.12)':'rgba(190,240,230,.07)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
      for(let k=0;k<14;k++){const x=RNG()*w,l=60+RNG()*300,gr=g.createLinearGradient(0,0,0,l);gr.addColorStop(0,'rgba(40,30,12,0)');gr.addColorStop(1,'rgba(40,30,12,0)');g.fillStyle=gr;g.fillRect(x,0,2+RNG()*10,l)}
      spk(g,w,h,2500,.1,2)},
    (g,w,h)=>{grey(g,w,h,128);for(let k=0;k<300;k++){const v=100+RNG()*60;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.arc(RNG()*w,RNG()*h,1+RNG()*3,0,7);g.fill()}
      for(let k=0;k<6;k++){g.fillStyle='rgba(30,30,30,.7)';g.beginPath();g.ellipse(RNG()*w,RNG()*h,4+RNG()*14,3+RNG()*8,RNG()*3,0,7);g.fill()}},ts,.8)}
  function steelTex(v0,ts,bs){ // aço escovado
    const lines=(g,w,h,b)=>{for(let k=0;k<150;k++){const y=RNG()*h,x=RNG()*w,l=40+RNG()*260,a=RNG()*(b?.5:.16),c=RNG()<.5?255:0;g.strokeStyle=`rgba(${c},${c},${c},${a})`;g.lineWidth=.6+RNG()*1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y+(RNG()-.5)*2);g.stroke()}};
    return mkT(512,256,(g,w,h)=>{g.fillStyle=`rgb(${v0},${v0+8},${v0+12})`;g.fillRect(0,0,w,h);lines(g,w,h,false);
      for(let k=0;k<5;k++){const x=RNG()*w,gr=g.createLinearGradient(x,0,x+90,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,0,90,h)}
      spk(g,w,h,500,.18,2)},(g,w,h)=>{grey(g,w,h,128);lines(g,w,h,true)},ts,bs)}
  function woodTex(r,gc,b,ts){ // madeira: veios ondulados e nós
    return mkT(512,512,(g,w,h)=>{g.fillStyle=`rgb(${r},${gc},${b})`;g.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=2){const v=(RNG()-.5)*26;g.fillStyle=`rgba(${v>0?255:0},${v>0?220:0},${v>0?180:0},${Math.abs(v)/160})`;g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=32)g.lineTo(x,y+Math.sin(x*.02+y*.05)*2.2);g.lineTo(w,y+2);g.lineTo(0,y+2);g.fill()}
      for(let k=0;k<3;k++){const x=RNG()*w,y=RNG()*h;for(let r2=18;r2>2;r2-=4){g.strokeStyle=`rgba(40,22,8,${.12+.02*(18-r2)})`;g.lineWidth=1.4;g.beginPath();g.ellipse(x,y,r2*1.8,r2*.6,0,0,7);g.stroke()}}
      spk(g,w,h,600,.1)},(g,w,h)=>{grey(g,w,h,128);for(let y=0;y<h;y+=2){const v=128+(RNG()-.5)*70;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,w,2)}},ts,.9)}
  const T={};
  T.noise=mkT(128,128,(g,w,h)=>{g.fillStyle='#ebebeb';g.fillRect(0,0,w,h);spk(g,w,h,900,.16,1);spk(g,w,h,40,.35,2);for(let k=0;k<6;k++){g.strokeStyle='rgba(0,0,0,.12)';g.beginPath();g.moveTo(RNG()*w,RNG()*h);g.lineTo(RNG()*w,RNG()*h);g.stroke()}},
    (g,w,h)=>{grey(g,w,h,128);spk(g,w,h,1400,.5,1)},.5,.35);
  T.tile=tileTex([39,46,44],'#0e1517',10,14,1.2,1.0);
  T.tileD=tileTex([62,72,70],'#0e1517',12,16,1.2,1.0);
  T.tileB=tileTex([190,105,55],'#6a4a2c',6,22,.8,1.1);
  T.paint=paintTex('#154d41',2.0);
  T.steel=steelTex(165,.8,.3);T.dsteel=steelTex(92,.8,.3);T.table=steelTex(112,.8,.3);
  T.wood=woodTex(106,68,35,1.0);T.dwood=woodTex(61,38,20,1.0);
  T.floor=mkT(512,512,(g,w,h)=>{g.fillStyle='#454d56';g.fillRect(0,0,w,h);
      for(let k=0;k<70;k++){const x=RNG()*w,y=RNG()*h,r=14+RNG()*50,gr=g.createRadialGradient(x,y,0,x,y,r),d=RNG()<.55;gr.addColorStop(0,d?'rgba(8,20,22,.16)':'rgba(190,230,230,.07)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
      for(let k=0;k<90;k++){g.strokeStyle=`rgba(${RNG()<.5?'255,255,255':'0,0,0'},${RNG()*.07})`;g.lineWidth=1+RNG()*2;const x=RNG()*w,y=RNG()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(RNG()-.5)*70,y+(RNG()-.5)*70);g.stroke()}
      spk(g,w,h,3200,.09,2)},
    (g,w,h)=>{grey(g,w,h,150);spk(g,w,h,2500,.35,2)},2.0,.7);
  T.ceil=mkT(512,512,(g,w,h)=>{g.fillStyle='#07090a';g.fillRect(0,0,w,h);for(let i=0;i<2;i++)for(let j=0;j<2;j++){const v=(RNG()-.5)*8;g.fillStyle=`rgb(${24+v},${32+v},${36+v})`;g.fillRect(i*256+2,j*256+2,252,252)}
      for(let k=0;k<22;k++){const x=RNG()*w,y=RNG()*h,r=10+RNG()*40,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(70,52,24,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
      spk(g,w,h,300,.1,2)},(g,w,h)=>{grey(g,w,h,150);g.strokeStyle='rgb(30,30,30)';g.lineWidth=4;g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();spk(g,w,h,400,.15,2)},1.2,.9);
  T.board=mkT(512,256,(g,w,h)=>{g.fillStyle='#16423f';g.fillRect(0,0,w,h);for(let k=0;k<500;k++){g.fillStyle=`rgba(255,255,255,${RNG()*.05})`;g.fillRect(RNG()*w,RNG()*h,40+RNG()*40,2)}
      g.strokeStyle='#d8e6e0';g.lineWidth=2;g.fillStyle='#d8e6e0';g.font='20px cursive';g.fillText('Jane Doe',40,40);g.fillText('Sk4657',40,66);
      g.beginPath();g.arc(256,60,16,0,7);g.moveTo(256,76);g.lineTo(256,170);g.moveTo(256,92);g.lineTo(215,140);g.moveTo(256,92);g.lineTo(297,140);g.moveTo(256,170);g.lineTo(235,235);g.moveTo(256,170);g.lineTo(277,235);g.stroke();
      g.strokeStyle='rgba(216,230,224,.35)';for(let k=0;k<6;k++){g.beginPath();g.moveTo(340,60+k*24);g.lineTo(340+80+RNG()*90,60+k*24+(RNG()-.5)*4);g.stroke()}
      g.fillStyle='rgba(255,255,255,.13)';g.fillRect(0,h-8,w,8)},(g,w,h)=>{grey(g,w,h,128);spk(g,w,h,1500,.4,2)},[2.16,1.16],.4);
  T.cork=mkT(256,256,(g,w,h)=>{g.fillStyle='#a07c4f';g.fillRect(0,0,w,h);for(let k=0;k<1800;k++){g.fillStyle=`rgba(${RNG()<.5?'60,40,20':'190,150,100'},.25)`;g.fillRect(RNG()*w,RNG()*h,3,3)}
      for(let k=0;k<7;k++){const x=20+(k%6)*38,y=20+Math.floor(k/6)*50;g.fillStyle='#e8e0d0';g.fillRect(x,y,26,32);g.fillStyle=`rgb(${120+RNG()*80},40,35)`;g.fillRect(x+4,y+4,18,18);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+2,y+32,26,3);g.fillStyle='#c33';g.beginPath();g.arc(x+13,y+2,2.5,0,7);g.fill()}},
    (g,w,h)=>{grey(g,w,h,128);spk(g,w,h,2500,.6,3)},[1.25,1.1],1.2);
  // ---------- materiais ----------
  function MT(c,r,m,o,t){const mt=new TH.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o||{}));
    if(t&&t.map){mt.map=t.map;mt.userData.ts=t.ts;mt.userData.noAutoBump=true}return mt}
  const mat={
    wall:MT(0xffffff,.9,0,{emissive:0x0b3a2c,emissiveIntensity:.12},T.paint),wallTile:MT(0xffffff,.32,0,null,T.tile),brown:MT(0x6a6a6a,.85,0,null,T.tileB),tileD:MT(0xffffff,.32,0,null,T.tileD),
    floor:MT(0xffffff,.95,0,null,T.floor),stripe:MT(0x7f8a78,1.0),ceil:MT(0x0b1214,.95),beam:MT(0x040607,1.0,0),
    steel:MT(0x3e4547,.5,.1),dsteel:MT(0x4d5558,.4,.45),tableTop:MT(0x7a6c55,.35,.5),base:MT(0x232b2d,.8),
    white:MT(0xd9dedb,.5),cream:MT(0xc9c2a8,.6),yellow:MT(0xd8b414,.55),red:MT(0xb02a24,.45),green:MT(0x1f5a3a,.6),
    wood:MT(0x6a4423,.7),dwood:MT(0x3d2614,.7),glass:MT(0x9fd6d4,.1,.2,{transparent:true,opacity:.26,depthWrite:false},false),black:MT(0x141416,.6),
    blue:MT(0x1d3f7a,.5,.3),gcl:MT(0xbfc4c6,.5),wfr:MT(0x6b4a2a,.7),board:MT(0xffffff,.9,0,null,T.board),cork:MT(0xffffff,.95,0,null,T.cork),
    navy:MT(0x1c3070,.4,.4),tan:MT(0xa88a60,.7),tealc:MT(0x2f6f66,.6),tealc2:MT(0x3a8478,.5),paleb:MT(0xb7c9cc,.5),
    bright2:new TH.MeshBasicMaterial({color:0xe6ffff}),exit:new TH.MeshBasicMaterial({color:0xff2a1a}),tube:new TH.MeshBasicMaterial({color:0xe8fff0}),panel:new TH.MeshBasicMaterial({color:0xffffff})
  };
  Object.assign(mat,{doorD:MT(0x1d4649,.5),frame:MT(0x112a2d,.6),bright:new TH.MeshBasicMaterial({color:0xff7a2a}),cab:MT(0xd8d2b8,.6),cabg:MT(0x0d1516,.4,.2),wire:MT(0xcfd8d8,.3,.6),
    sanit:MT(0x2d5fb0,.5),tray:MT(0xd8561e,.5),cloth:MT(0x7fa89a,.9),cross:MT(0xe8f0ec,.6),rubber:MT(0x0c0d0e,.9),brass:MT(0x9a7a34,.4,.7),extg:MT(0xa81e18,.4,.3)});
  // ---------- construção (mesmas primitivas do esboço; UV em metros; oclusão nos vértices é aplicada no fundir) ----------
  const root=new TH.Group();root.position.set(CX,0,CZ);scene.add(root);
  let CUR=root,AUTOSOL=false;const solCand=[];
  function grp(x,y,z,ry,p=root){const g=new TH.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g}
  const ceilGroup=new TH.Group();root.add(ceilGroup);
  const boxUV=(geo,w,h,d,ts)=>{const uv=geo.attributes.uv,nm=geo.attributes.normal,tu=Array.isArray(ts)?ts[0]:ts,tv=Array.isArray(ts)?ts[1]:ts;
    for(let i=0;i<uv.count;i++){const ax=Math.abs(nm.getX(i)),ay=Math.abs(nm.getY(i));let a,b;
      if(ax>.5){a=d;b=h}else if(ay>.5){a=w;b=d}else{a=w;b=h}
      uv.setXY(i,uv.getX(i)*a/tu,uv.getY(i)*b/tv)}};
  function B(w,h,d,x,y,z,m,p=CUR,sol){const seg=h>.8?Math.min(8,Math.ceil(h/.35)):1,g=new TH.BoxGeometry(w,h,d,1,seg,1);boxUV(g,w,h,d,m.userData.ts||.5);
    const o=new TH.Mesh(g,m);o.position.set(x,y,z);p.add(o);if(AUTOSOL&&sol!==false)solCand.push(o);return o}
  function C(r,h,x,y,z,m,p=CUR,rt,s=14){const g=new TH.CylinderGeometry(r,r,h,s),ts=m.userData.ts||.5,uv=g.attributes.uv,ix=g.index;
    for(const gp of g.groups){for(let k=gp.start;k<gp.start+gp.count;k++){const i=ix.getX(k);if(gp.materialIndex===0)uv.setXY(i,uv.getX(i)*2*Math.PI*r/ts,uv.getY(i)*h/ts);else uv.setXY(i,uv.getX(i)*2*r/ts,uv.getY(i)*2*r/ts)}}
    const o=new TH.Mesh(g,m);o.position.set(x,y,z);if(rt)o.rotation.set(...rt);p.add(o);return o}
  const Z0=-W/2;
  // ===== casca =====
  B(W,.1,D,0,-.05,0,mat.floor);
  B(.3,.02,11,2.6,.006,0,mat.stripe);B(.3,.02,11,-4.1,.006,0,mat.stripe);B(3.6,.02,.3,0,.006,7.0,mat.stripe);B(3.6,.02,.3,0,.006,-6.0,mat.stripe);
  B(4.7,H,.1,-2.65,H/2,-D/2,mat.wall);B(3.5,H,.1,3.25,H/2,-D/2,mat.wall);B(1.8,H-2.5,.1,.6,(H+2.5)/2,-D/2,mat.wall);B(W,H,.1,0,H/2,D/2,mat.wall); // parede -z com vão do corredor (x=-0,3..1,5)
  {const zz=(a,b,y0,y1)=>B(.1,y1-y0,b-a,-W/2,(y0+y1)/2,(a+b)/2,mat.wall); // parede das gavetas com vãos reais (profundidade de 2 m para fora da sala)
   for(const [a,b] of[[-D/2,-1.26],[-.46,.42],[1.22,1.4],[2.2,D/2]])zz(a,b,0,H);
   for(const [a,b] of[[-1.26,-.46],[.42,1.22],[1.4,2.2]]){zz(a,b,0,.74);zz(a,b,1.40,1.62);zz(a,b,2.28,H)}}
  B(.1,H,D,W/2,H/2,0,mat.wall);
  // rodapé de borracha/aço e cantoneiras
  B(4.6,.11,.03,-2.65,.055,-D/2+.1,mat.base);B(3.4,.11,.03,3.25,.055,-D/2+.1,mat.base);B(W-.14,.11,.03,0,.055,D/2-.1,mat.base);B(.03,.11,D-.14,-W/2+.1,.055,0,mat.base);B(.03,.11,D-.14,W/2-.1,.055,0,mat.base);
  for(const sx of[-1,1])for(const sz of[-1,1])B(.05,H-.1,.05,sx*(W/2-.08),H/2,sz*(D/2-.08),mat.dsteel);
  // ===== teto, vigas e luminárias =====
  B(W,.1,D,0,H+.05,0,mat.ceil,ceilGroup);
  // tubulação aparente e eletroduto no teto
  C(.07,W,0,H-.26,-4.4,mat.dsteel,ceilGroup,[0,0,Math.PI/2],12);C(.045,W,0,H-.2,-4.25,mat.steel,ceilGroup,[0,0,Math.PI/2],10);
  for(let x=-3;x<=3;x+=2)B(.05,.2,.16,x,H-.2,-4.35,mat.dsteel,ceilGroup);
  const addL=(l,b)=>{AUT.lamps.push([l,b]);return l};
  // laje preta rebaixada sobre a mesa com 2 fileiras x 3 painéis QUADRADOS (0,62 m) embutidos do pé à cabeceira (x=-0,92/0/0,92), moldura grossa de 0,09 e painel recuado 0,06
  B(3.8,.12,3.0,0,H-.28,0,mat.beam,ceilGroup);B(3.8,.08,.12,0,H-.38,-1.44,mat.beam,ceilGroup);B(3.8,.08,.12,0,H-.38,1.44,mat.beam,ceilGroup);B(.12,.08,3.0,-1.84,H-.38,0,mat.beam,ceilGroup);B(.12,.08,3.0,1.84,H-.38,0,mat.beam,ceilGroup); // contorno da caixa rebaixada
  for(const z of[-.52,.52]){for(const x of[-.92,0,.92]){
    B(.80,.10,.09,x,H-.36,z-.355,mat.beam,ceilGroup);B(.80,.10,.09,x,H-.36,z+.355,mat.beam,ceilGroup);B(.09,.10,.62,x-.355,H-.36,z,mat.beam,ceilGroup);B(.09,.10,.62,x+.355,H-.36,z,mat.beam,ceilGroup);
    B(.62,.02,.62,x,H-.345,z,mat.panel,ceilGroup)}
    const l=new TH.PointLight(0xeaf6ff,1.2*LUZ,11,1.5);l.position.set(0,H-.55,z);root.add(l);addL(l,1.2*LUZ)}
  B(2.8,.05,.07,0,3.15,7.8,mat.tube,ceilGroup,false);B(.07,.05,2.8,4.0,3.15,-1.0,mat.tube,ceilGroup,false); // tubos contínuos de fundo e de lateral
  [[3.0,-2.6],[3.0,2.2],[-.5,3.9]].forEach(([x,z],i)=>{const al=i<2;
    if(i===0||i===2){const l=new TH.PointLight(0xd6ece0,.3*LUZ,9,1.2);l.position.set(x,H-.7,z);root.add(l);addL(l,.3*LUZ)}});
  // ===== disposição fiel ao esboço =====
  AUTOSOL=true;
  // ---- parede dos fundos (+x), oposta às gavetas: reproduzida da foto do set ----
  // (de quem olha para ela: bancada-pia de aço à esquerda, quadro-negro no centro, armários cinza-azulados, banco e quadro de cortiça à direita)
  const cw=grp(0,0,0,-Math.PI/2);CUR=cw;cw.position.z=.8;
  const gb=MT(0x9fd0c8,.2,0,{emissive:0x2a5a55}),dkg=MT(0x1d6a66,.8),grn=MT(0x2e8f5a,.6),pink=MT(0xd9606c,.5),gbl=MT(0x9aa8ae,.5,.2);
  // azulejo cinza-escuro até o forro de aço e faixa de revestimento sob a bancada
  // parede esquerda avança 0,8 m (recuo): quina no pilar alinhado ao da parede -z; à direita do pilar a parede fica no fundo
  B(11.05,H,.1,-.775,H/2,Z0+.80,mat.wall,cw,false);solCand.push({explicit:[W/2-1.05,W/2,-5.5,5.55]});
  B(.9,H,.8,4.25,H/2,Z0+2.7,mat.brown,cw);
  // parede +z fechando atrás do pilar (como o lado das gavetas); armários, lâmpada e janela ficam nela
  B(3.1,H,.1,3.45,H/2,5.55,mat.wall,root,false);B(3.1,2.15,.04,3.45,1.075,5.48,mat.brown,root,false);B(3.1,.05,.08,3.45,2.17,5.46,mat.steel,root,false);
  B(.1,H,2.45,-1.85,H/2,6.775,mat.wall,root,false);B(.04,2.15,2.4,-1.78,1.075,6.75,mat.tileD,root,false);B(.1,H,2.45,1.85,H/2,6.775,mat.wall,root,false);B(.04,2.15,2.4,1.78,1.075,6.75,mat.tileD,root,false);
  solCand.push({explicit:[1.9,5,5.5,5.6]},{explicit:[-1.9,-1.8,5.55,8]},{explicit:[1.8,1.9,5.55,8]},{explicit:[-1.9,-1.8,-6.55,-5.55]},{explicit:[1.8,1.9,-6.55,-5.55]});
  B(.95,2.1,.06,-4.15,1.05,5.5,mat.frame,root,false);B(.95,2.1,.06,-4.15,1.05,-5.5,mat.frame,root,false);C(.08,H,-4.9,H/2,-4.1,mat.steel,root,null,10); // vãos escuros ao lado das gavetas e poste cinza
  const cl=grp(0,0,.8,0,cw);CUR=cl;
  B(11.05,2.15,.04,-.775,1.075,Z0+.07,mat.tileD,CUR,false);B(11.05,.05,.08,-.775,2.17,Z0+.08,mat.steel,CUR,false);
  // painéis rebaixados altos com blocos de vidro (esq. e centro)
  for(const [px,pw] of[[-3.2,2.4],[-.15,1.5]]){B(pw,.85,.05,px,2.9,Z0+.07,dkg,CUR,false);for(let k=0;k<Math.floor(pw/.34);k++)B(.24,.24,.03,px-pw/2+.25+k*.34,2.92,Z0+.1,gb,CUR,false)}
  // relógio redondo
  C(.17,.04,-1.55,2.55,Z0+.1,mat.black,CUR,[Math.PI/2,0,0],24);C(.145,.05,-1.55,2.55,Z0+.11,mat.white,CUR,[Math.PI/2,0,0],24);B(.012,.12,.01,-1.55,2.59,Z0+.14,mat.black,CUR,false);B(.09,.012,.01,-1.5,2.55,Z0+.14,mat.black,CUR,false);
  // QUADRO-NEGRO grande com moldura de madeira
  B(2.3,1.35,.06,0,1.88,Z0+.09,mat.wfr,CUR,false);B(2.16,1.21,.02,0,1.88,Z0+.13,mat.board,CUR,false);B(2.2,.03,.07,0,1.2,Z0+.15,mat.dwood,CUR,false);
  for(let i=0;i<3;i++)B(.1-i*.02,.012,.02,-.4+i*.18,1.175,Z0+.16,mat.white,CUR,false);
  // lado esquerdo: prancheta, ferramentas penduradas, prateleira com galão e jarra, caixa de primeiros socorros, dispenser, tábua verde
  B(.3,.4,.015,-3.4,1.85,Z0+.09,mat.cream,CUR,false);B(.12,.03,.02,-3.4,2.05,Z0+.1,mat.dsteel,CUR,false);
  B(1.0,.03,.012,-4.2,1.75,Z0+.08,mat.dsteel,CUR,false);for(let k=0;k<5;k++)B(.025,.3+(k%2)*.1,.01,-4.6+k*.18,1.6,Z0+.09,mat.steel,CUR,false);
  B(1.0,.03,.2,-2.5,1.5,Z0+.17,mat.steel,CUR,false);C(.1,.32,-2.95,1.68,Z0+.17,mat.white,CUR,null,16);B(.2,.3,.12,-2.6,1.66,Z0+.15,pink,CUR,false);B(.08,.12,.08,-2.25,1.58,Z0+.15,mat.cream,CUR,false);
  B(.45,.3,.1,-2.35,1.15,Z0+.1,grn,CUR,false);B(.14,.03,.02,-2.35,1.17,Z0+.16,mat.cross,CUR,false);B(.03,.14,.02,-2.35,1.17,Z0+.16,mat.cross,CUR,false);
  B(.38,.52,.07,-1.65,1.55,Z0+.09,mat.white,CUR,false);B(.22,.14,.02,-1.65,1.6,Z0+.13,mat.red,CUR,false);B(.22,.14,.02,-1.65,1.4,Z0+.13,mat.blue,CUR,false);
  B(.4,.42,.02,-3.0,1.3,Z0+.12,MT(0x7ec24a,.6),CUR,false);
  // bancada-pia de aço à esquerda: 2 portas, tampo com 2 cubas e torneiras
  B(1.95,.9,.65,-3.8,.45,Z0+.4,mat.dsteel);B(.9,.78,.02,-4.3,.45,Z0+.73,mat.steel,CUR,false);B(.9,.78,.02,-3.3,.45,Z0+.73,mat.steel,CUR,false);B(.04,.2,.03,-3.78,.55,Z0+.75,mat.dsteel,CUR,false);
  B(2.0,.05,.62,-3.8,.93,Z0+.38,mat.steel,CUR,false);for(const bx of[-4.4,-3.8]){B(.5,.02,.38,bx,.955,Z0+.38,mat.black,CUR,false);C(.015,.3,bx,1.1,Z0+.14,mat.steel);B(.14,.02,.02,bx,1.25,Z0+.22,mat.steel,CUR,false)}
  C(.12,.12,-3.0,1.0,Z0+.35,MT(0x2f9dbf,.4),CUR,null,14);C(.1,.1,-2.82,.99,Z0+.38,MT(0x2f9dbf,.4),CUR,null,14);C(.09,.07,-2.45,1.0,Z0+.3,mat.cream,CUR,null,14);
  // balcão longo em prateleira de aço sobre suportes, com balança e tigelas
  B(3.5,.05,.5,-1.05,.93,Z0+.3,mat.steel,CUR,false);for(const bx of[-1.9,-.8,.4])B(.04,.3,.35,bx,.78,Z0+.2,mat.dsteel,CUR,false);
  B(.42,.1,.3,-1.5,1.0,Z0+.3,mat.dsteel,CUR,false);B(.34,.03,.24,-1.5,1.06,Z0+.3,mat.steel,CUR,false);C(.1,.06,-1.0,.98,Z0+.3,mat.white,CUR,null,16);C(.1,.04,-.75,.97,Z0+.3,mat.steel,CUR,null,16);C(.09,.04,-.4,.97,Z0+.34,mat.steel,CUR,null,16);
  B(.28,.02,.2,.15,.96,Z0+.3,mat.dsteel,CUR,false);B(.12,.16,.1,.45,1.02,Z0+.3,mat.yellow,CUR,false);
  // embaixo do balcão: lixeira branca, 5 baldes amarelos empilhados, carretel de mangueira, 4 botas brancas, bacia amarela, 2 galões, lixeira amarela
  C(.2,.5,-2.0,.25,Z0+.55,mat.white,CUR,null,16);
  for(let i=0;i<5;i++)C(.19,.2,-1.55,.12+i*.14,Z0+.5,mat.yellow,CUR,null,16);
  C(.28,.1,-2.55,.45,Z0+.28,mat.dsteel,CUR,[Math.PI/2,0,0],18);C(.25,.09,-2.55,.45,Z0+.34,grn,CUR,[Math.PI/2,0,0],16);
  for(let i=0;i<4;i++){C(.06,.45,-1.15+i*.17,.22,Z0+.6+(i%2)*.1,mat.white,CUR,null,10);B(.11,.07,.16,-1.15+i*.17,.04,Z0+.64+(i%2)*.1,mat.white,CUR,false)}
  C(.24,.16,-.4,.09,Z0+.8,mat.yellow,CUR,null,18);
  for(let i=0;i<2;i++)B(.24,.4,.2,.05+i*.26,.2,Z0+.55,mat.white,CUR,false);
  B(.5,.7,.45,.65,.35,Z0+.45,mat.yellow);
  // lado direito (depois do pilar, parede recuada): armários cinza-azulados com gavetas, tampo, planta, lâmpada de mesa laranja
  {const wf=MT(0x1b2326,.5);B(1.2,1.2,.05,3.9,1.75,5.45,wf,root,false);B(1.08,1.08,.03,3.9,1.75,5.42,MT(0xcfe9e4,.3,0,{emissive:0x4a7a78}),root,false);B(.04,1.08,.04,3.9,1.75,5.4,wf,root,false);B(1.08,.04,.04,3.9,1.75,5.4,wf,root,false)}
  CUR=grp(5.45,0,.55,Math.PI,root);
  B(1.6,.9,.62,1.75,.45,Z0+.4,gbl);for(let k=0;k<3;k++){B(.7,.25,.02,2.0,.2+k*.28,Z0+.72,mat.dsteel,CUR,false);B(.2,.03,.03,2.0,.28+k*.28,Z0+.74,mat.steel,CUR,false)}B(.7,.78,.02,1.4,.45,Z0+.72,mat.steel,CUR,false);
  B(1.7,.05,.66,1.75,.93,Z0+.38,mat.white,CUR,false);
  C(.07,.12,1.25,1.02,Z0+.3,mat.red,CUR,null,10);for(let k=0;k<5;k++){const l=B(.05,.34,.1,1.25,1.25,Z0+.3,mat.green,CUR,false);l.rotation.set(Math.sin(k)*.5,k*1.25,Math.cos(k)*.5)}
  C(.04,.3,1.95,1.1,Z0+.3,mat.black,CUR,null,8);const lp=B(.16,.1,.18,1.95,1.28,Z0+.3,mat.bright,CUR,false);lp.rotation.z=.4;
  const ol=new TH.PointLight(0xff8040,.6*LUZ,2.5,1.5);ol.position.set(1.95,1.3,Z0+.5);CUR.add(ol);addL(ol,.6*LUZ);
  // banco giratório preto (base de 5 pés) e quadro de cortiça em pé
  const sb=grp(2.95,0,4.3,0,root);C(.17,.06,0,.75,0,mat.black,sb,null,16);B(.3,.14,.04,0,1.0,-.18,mat.black,sb,false);C(.03,.45,0,.5,0,mat.dsteel,sb,null,8);
  for(let k=0;k<5;k++){const a=k*1.2566,l=B(.3,.03,.03,Math.cos(a)*.15,.1,Math.sin(a)*.15,mat.dsteel,sb,false);l.rotation.y=-a;C(.025,.03,Math.cos(a)*.3,.02,Math.sin(a)*.3,mat.black,sb,null,8)}
  const cb=new TH.Group();cb.position.set(1.75,0,Z0+1.2);cb.rotation.y=-.12;cl.add(cb);
  B(1.1,1.65,.07,0,1.55,0,mat.wfr,cb,false);B(.96,1.5,.02,0,1.55,.045,mat.cork,cb,false);B(.07,.8,.07,-.5,.4,0,mat.dsteel,cb,false);B(.07,.8,.07,.5,.4,0,mat.dsteel,cb,false);B(1.1,.3,.06,0,.8,0,mat.wood,cb,false);B(.06,.05,.6,.5,.03,0,mat.dsteel,cb,false);B(.06,.05,.6,-.5,.03,0,mat.dsteel,cb,false);
  // tripé com câmera: no canto do pé da mesa (x +2,3 / z -2,0 da sala), alto, com a câmera inclinada para baixo, de frente para a mesa (a imagem dela está no monitor da parede)
  const tr=new TH.Group();tr.position.set(2.3,0,-2.0);tr.scale.setScalar(1.22);tr.rotation.y=Math.atan2(-3.1,2.1);root.add(tr);
  for(let i=0;i<3;i++){const a=i*2.094+.4,dx=Math.cos(a),dz=Math.sin(a),R=.55,Ht=1.45,L=Math.hypot(R,Ht);
    const l=C(.014,L,dx*R/2,Ht/2,dz*R/2,mat.black,tr,null,8);l.quaternion.setFromUnitVectors(new TH.Vector3(0,1,0),new TH.Vector3(-dx*R/L,Ht/L,-dz*R/L));
    C(.022,.04,dx*R,.02,dz*R,mat.dsteel,tr,null,8);B(.03,.03,.03,dx*R*.5,Ht*.5,dz*R*.5,mat.dsteel,tr,false)}
  C(.05,.1,0,1.42,0,mat.dsteel,tr,null,10);C(.025,.16,0,1.52,0,mat.black,tr,null,8);B(.03,.35,.03,.12,1.5,0,mat.black,tr,false).rotation.z=.5;
  B(.16,.02,.16,0,1.61,0,mat.dsteel,tr,false);
  {const hd=new TH.Group();hd.position.set(0,1.7,0);hd.rotation.x=.42;tr.add(hd); // cabeça da câmera: inclinada ~24° para baixo
   B(.14,.16,.3,0,0,0,mat.black,hd,false);C(.055,.14,0,.01,.22,mat.dsteel,hd,[Math.PI/2,0,0],14);C(.045,.02,0,.01,.3,mat.glass,hd,[Math.PI/2,0,0],14)}
  B(.1,.07,.1,0,1.76,-.2,mat.black,tr,false);B(.03,.03,.2,0,1.8,0,mat.black,tr,false);
  // ---- parede à direita do corpo (+z): vitrine de vidro, bancada de madeira, microscópio, cortiça ----
  const mw=grp(0,0,0,Math.PI);CUR=mw;const Zm=-D/2;
    B(3.4,.9,.7,.2,.45,Zm+.45,mat.tealc);for(let i=0;i<6;i++){B(.5,.7,.02,-1.2+i*.55,.45,Zm+.81,mat.tealc2,CUR,false);B(.1,.02,.02,-1.2+i*.55,.6,Zm+.83,mat.steel,CUR,false)}B(3.5,.06,.76,.2,.93,Zm+.45,mat.wood,CUR,false);B(3.5,2.15,.04,.2,1.075,Zm+.07,mat.tileD,CUR,false);B(3.5,.05,.07,.2,2.17,Zm+.08,mat.steel,CUR,false);
  B(1.7,1.6,.02,-.8,1.8,Zm+.1,mat.bright2,CUR,false);B(1.7,1.6,.02,-.8,1.8,Zm+.3,mat.glass,CUR,false);
  for(const fx of[-1.65,-.8,.05])B(.05,1.7,.06,fx,1.8,Zm+.3,mat.steel,CUR,false);for(const fy of[1.0,2.6])B(1.7,.05,.06,-.8,fy,Zm+.3,mat.steel,CUR,false);
  B(.2,.05,.2,.9,.98,Zm+.5,mat.black,CUR,false);B(.1,.3,.08,.9,1.15,Zm+.45,mat.black,CUR,false);B(.1,.1,.22,.9,1.3,Zm+.52,mat.dsteel,CUR,false);C(.03,.04,.9,1.0,Zm+.56,mat.steel,CUR,[Math.PI/2,0,0],10);
  B(1.0,.04,.3,.2,1.2,Zm+.4,mat.steel,CUR,false);B(.5,.12,.2,.1,1.28,Zm+.4,mat.white,CUR,false);
  C(.015,.5,-1.5,1.2,Zm+.4,mat.black);B(.15,.1,.15,-1.45,1.5,Zm+.4,mat.black,CUR,false);
  B(.9,.8,.5,1.3,2.05,Zm+.3,mat.paleb,CUR,false);B(.25,.2,.2,1.1,2.55,Zm+.3,mat.yellow,CUR,false);
  B(1.3,1.1,.05,-1.3,2.0,Zm+.06,mat.wood,CUR,false);B(1.15,.95,.02,-1.3,2.0,Zm+.1,mat.cork,CUR,false);
  C(.15,.04,-.3,.62,Zm+1.3,mat.steel,mw,null,16);C(.02,.55,-.3,.3,Zm+1.3,mat.steel,mw);
  // tubos fluorescentes fixos na parede alta, lâmpada pendente de cúpula preta sobre a bancada
  B(1.0,.05,.06,-.8,2.85,Zm+.12,mat.tube,mw,false);B(1.0,.05,.06,-.8,2.95,Zm+.12,mat.tube,mw,false);
  // extintor de incêndio com placa
  B(.2,.2,.02,-1.6,1.55,Zm+.06,mat.red,mw,false);C(.07,.4,-1.6,1.2,Zm+.12,mat.extg,mw,null,14);C(.03,.08,-1.6,1.44,Zm+.12,mat.black,mw,null,8);
  // ---- parede atrás da cabeça (-x): PAREDE DAS GAVETAS, reproduzida da foto do set ----
  // revestimento de madeira (veio vertical), 3 módulos pretos com 2 portas de aço cada, grelhas de ventilação, painel de controle, pilares de azulejo marrom
  const fw=grp(.5,0,0,Math.PI/2);CUR=fw;const Z4=-W/2;
  const veneer=mkT(512,512,(g,w,h)=>{g.fillStyle='#452b16';g.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=2){const v=(RNG()-.5)*34;g.fillStyle=`rgba(${v>0?255:20},${v>0?200:10},${v>0?150:0},${Math.abs(v)/150})`;g.beginPath();g.moveTo(x,0);for(let y=0;y<=h;y+=32)g.lineTo(x+Math.sin(y*.03+x*.2)*1.6,y);g.lineTo(x+2,h);g.lineTo(x+2,0);g.fill()}
      g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,3,h);g.fillRect(w/2-1,0,3,h);spk(g,w,h,500,.08)},null,[1.8,3.4],1),
    wv=MT(0xffffff,.55,0,null,veneer),pane=MT(0x0c0d0e,.5,.2),stl=MT(0x454c4e,.5,.1);
  {const hw=H-.1,seg=(x0,x1,y0,y1)=>B(x1-x0,y1-y0,.06,(x0+x1)/2,(y0+y1)/2,Z4+.08,wv,CUR,false); // madeira, com vãos abertos para as gavetas
   for(const [a,b] of[[-3.2,-2.2],[-1.4,-1.22],[-.42,.46],[1.26,3.2]])seg(a,b,0,hw);
   for(const [a,b] of[[-2.2,-1.4],[-1.22,-.42],[.46,1.26]]){seg(a,b,0,.74);seg(a,b,1.40,1.62);seg(a,b,2.28,hw)}}
  B(6.4,.14,.07,0,.07,Z4+.09,mat.base,CUR,false);                          // rodapé escuro
  for(const cx of[-1.8,-.82,.86]){
    for(const q of[-1,1])B(.09,2.6,.08,cx+q*.445,1.3,Z4+.14,mat.black,CUR,false);   // módulo preto, com vãos abertos para as gavetas
    B(.8,.74,.08,cx,.37,Z4+.14,mat.black,CUR,false);B(.8,.22,.08,cx,1.51,Z4+.14,mat.black,CUR,false);B(.8,.32,.08,cx,2.44,Z4+.14,mat.black,CUR,false);
    B(1.1,.1,.34,cx,.05,Z4+.27,mat.black,CUR,false);                        // degrau escuro no pé
    for(const [y,h] of[[1.95,.74],[1.07,.74]]){
      for(const k of[-1,0,1])B(.035,.1,.04,cx-.44,y+k*h*.32,Z4+.2,mat.dsteel,CUR,false)}}                   // dobradiças
  for(const gx of[-2.9,0,1.8]){B(.38,.1,.02,gx,2.95,Z4+.12,mat.black,CUR,false);for(let k=0;k<4;k++)B(.34,.006,.01,gx,2.92+k*.02,Z4+.135,mat.dsteel,CUR,false)}
  // painel de controle à direita: moldura preta com display de chaves + caixa de comando com botões e botões giratórios
  B(.86,.82,.06,2.16,1.61,Z4+.13,mat.black,CUR,false);B(.72,.66,.02,2.16,1.61,Z4+.17,MT(0x8b9194,.5),CUR,false);
  for(let r=0;r<2;r++)for(let k=0;k<5;k++){B(.07,.05,.015,1.90+k*.13,1.75-r*.2,Z4+.185,MT(0xb8bcbc,.5),CUR,false);B(.035,.02,.012,1.90+k*.13,1.67-r*.2,Z4+.19,mat.black,CUR,false)}
  B(.6,.55,.07,2.16,1.0,Z4+.14,MT(0x9da3a6,.5),CUR,false);
  for(let r=0;r<3;r++)for(let k=0;k<4;k++){const c=[mat.gcl,mat.black][(r+k)%2];B(.06,.06,.015,1.98+k*.1,1.2-r*.1,Z4+.18,c,CUR,false)}
  C(.045,.03,2.10,.8,Z4+.18,mat.black,fw,[Math.PI/2,0,0],14);C(.045,.03,2.28,.8,Z4+.18,mat.black,fw,[Math.PI/2,0,0],14);
  // pilares de azulejo marrom nas pontas e armário de aço pequeno
  for(const q of[-1,1]){B(.9,H,.8,q*5.05,H/2,Z4+2.3+.4,mat.brown); // pilares a 2,3 m da parede das gavetas, encostados na parede lateral
    // trecho de parede lateral entre a parede das gavetas e o pilar; depois do pilar a parede recua 1 m (como no set)
    B(.1,H,3.1,q*5.55,H/2,-3.45,mat.wall,CUR,false);
    solCand.push({explicit:[-5,-1.9,q>0?-5.6:5.5,q>0?-5.5:5.6]})}
  B(.5,.75,.3,-2.5,1.25,Z4+.2,MT(0x6f777b,.5,.3),CUR,false);for(let k=0;k<3;k++)B(.42,.01,.02,-2.5,1.0+k*.22,Z4+.355,mat.black,CUR,false);
  {const wl=new TH.PointLight(0xdfffe8,.25*LUZ,6,1.4);wl.position.set(0,2.6,0);fw.add(wl);wl.position.set(0,2.6,Z4+2.8);addL(wl,.25*LUZ)}
  // ---- parede à esquerda do corpo (-z): estante de aço com suprimentos + porta dupla ----
  const lw=grp(0,0,0,0);CUR=lw;const Zl=-6.5; // parede -z recua só 1 m depois do pilar; a +z recua 2,5 m
  for(let i=0;i<4;i++)B(1.2,.04,.5,-1.15,.4+i*.55,Zl+.3,mat.steel,CUR,false);for(const sx of[-1.75,-.55])B(.04,2.4,.5,sx,1.2,Zl+.3,mat.steel);
  for(let i=0;i<4;i++){B(.4,.25,.3,-1.4+(i%2)*.5,.55+i*.55,Zl+.3,mat.white,CUR,false);B(.3,.2,.25,-.85,.52+i*.55,Zl+.3,mat.cream,CUR,false)}
  CUR=grp(4.6,0,Zl-Z0,0,lw); // (W-D)/2: leva o grupo, que usa Z0=-W/2, até a parede -z (-D/2)
  const dc=-4.0;B(.14,2.6,.14,dc-.96,1.3,Z0+.1,mat.frame,CUR,false);B(.14,2.6,.14,dc+.96,1.3,Z0+.1,mat.frame,CUR,false);B(2.05,.2,.14,dc,2.5,Z0+.1,mat.frame,CUR,false); // batente vazado (o vão precisa ficar aberto)B(2.3,.9,.4,dc,3.0,Z0+.2,mat.frame,CUR,false);
  B(.55,.2,.08,dc,2.75,Z0+.22,mat.base,CUR,false);B(.42,.1,.02,dc,2.75,Z0+.27,mat.exit,CUR,false);
  const exl=new TH.PointLight(0xff2010,.5*LUZ,3.5,1.5);exl.position.set(dc,2.6,Z0+.6);CUR.add(exl);addL(exl,.5*LUZ);
  B(.4,.7,.3,-3.15,.35,Z0+.4,mat.yellow);B(.45,.04,.35,-3.15,.03,Z0+.4,mat.white,CUR,false);
  // placa de risco biológico ao lado da porta
  B(.34,.34,.015,2.6,1.7,-5.49,mat.yellow,root,false);C(.1,.012,2.6,1.7,-5.48,mat.black,root,[Math.PI/2,0,0],3);
  CUR=root;
  // ---- arquivos de aço cinza e planta (set real) ----
  {const gm=MT(0x8c9599,.45,.4),fz=5.15; // lado +z (esquerda de quem olha para as gavetas), junto ao pilar
   for(let i=0;i<2;i++){const fx=-4.3+i*.8;B(.76,1.4,.6,fx,.7,fz,gm);for(let k=0;k<4;k++){B(.68,.28,.02,fx,.2+k*.33,fz-.31,mat.dsteel,root,false);B(.22,.04,.03,fx,.26+k*.33,fz-.33,mat.steel,root,false);B(.1,.05,.005,fx,.3+k*.33,fz-.325,mat.cream,root,false)}}
   const px=-4.3;C(.13,.2,px,1.5,fz,mat.red,root,null,12);for(let k=0;k<7;k++){const a=k*.9;const l=B(.06,.5,.14,px+Math.cos(a)*.1,1.8,fz+Math.sin(a)*.1,mat.green,root,false);l.rotation.set(Math.sin(a)*.5,a,Math.cos(a)*.5)}
   B(.45,.7,.5,-1.55,.35,5.15,mat.yellow)} // caixa amarela ao lado do pilar
  // ---- armário vermelho, coluna de azulejo marrom, TV na parede e painéis de luz em degraus (set real) ----
  {const fz=5.2,rx=3.7,rm=MT(0xb3261e,.4,.2); // armário vermelho: parede +z, longe da parede das gavetas
   B(.9,1.9,.55,rx,.95,fz,rm);B(.02,1.7,.02,rx,.95,fz-.285,mat.black,root,false);for(const q of[-1,1])B(.05,.3,.03,rx+q*.06,1.0,fz-.3,mat.steel,root,false);
   for(let k=0;k<3;k++)B(.1,.015,.02,rx-.3,1.6-k*.04,fz-.285,mat.black,root,false);
   B(.8,H,.9,2.3,H/2,-5.05,mat.brown);
   B(.06,.55,.9,-4.93,2.3,-4.6,mat.black,root,false);B(.01,.45,.8,-4.89,2.3,-4.6,MT(0x2a3a8a,.4,0,{emissive:0x1a2a70}),root,false);
   {const tx=new TH.TextureLoader().load('assets/cam-feed.jpg');tx.encoding=TH.sRGBEncoding;const sc=new TH.Mesh(new TH.PlaneGeometry(.8,.45),new TH.MeshBasicMaterial({map:tx,color:0xcfd8d6,fog:false}));sc.position.set(-4.883,2.3,-4.6);sc.rotation.y=Math.PI/2;root.add(sc)} // imagem da câmera do tripé
   }
  // parede -z falsa (recuo de 1 m depois do pilar; o recuo maior fica só do lado +z)
  B(1.6,H,.1,-1.1,H/2,-6.55,mat.wall,root,false);B(.4,H,.1,1.7,H/2,-6.55,mat.wall,root,false);B(1.8,H-2.5,.1,.6,(H+2.5)/2,-6.55,mat.wall,root,false);
  B(1.6,2.15,.04,-1.1,1.075,-6.48,mat.tileD,root,false);B(.4,2.15,.04,1.7,1.075,-6.48,mat.tileD,root,false);B(1.6,.05,.07,-1.1,2.17,-6.46,mat.steel,root,false);B(.4,.05,.07,1.7,2.17,-6.46,mat.steel,root,false);
  solCand.push({explicit:[-1.9,-.3,-6.6,-6.5]},{explicit:[1.5,1.9,-6.6,-6.5]}); // parede falsa com o vão da porta dupla (x=-0,3..1,5) aberto para o corredor
  B(.1,H,1.0,1.85,H/2,-6.05,mat.wall,root,false);B(.04,2.15,.9,1.78,1.075,-6.0,mat.tileD,root,false);
  B(3.1,H,.1,3.45,H/2,-5.55,mat.wall,root,false);B(3.1,2.15,.04,3.45,1.075,-5.48,mat.tileD,root,false);B(3.1,.05,.07,3.45,2.17,-5.46,mat.steel,root,false);
  solCand.push({explicit:[1.9,5,-5.6,-5.5]});
  B(.1,H,1.0,-1.85,H/2,-6.05,mat.wall,root,false);B(.04,2.15,.9,-1.78,1.075,-6.0,mat.tileD,root,false); // fecha o degrau entre a parede curta e a parede recuada (sem buraco para o vão atrás)
  // ---- mesa de autópsia: pedestal preto, aro escuro e bandeja de bronze com canais radiais até o ralo central (como no set) ----
  const Tb=new TH.Group();root.add(Tb);const bz=MT(0xa89a78,.25,.75),bzd=MT(0x6a6048,.3,.7);
  B(1.15,.62,.62,0,.31,0,mat.base,Tb);B(1.0,.1,.7,0,.05,0,mat.black,Tb,false);
  B(2.3,.2,.95,0,.72,0,MT(0x1a1c1d,.6),Tb,false);B(2.12,.02,.78,0,.825,0,bz,Tb,false);
  {const rm=MT(0x9a845a,.35,.5);B(2.3,.06,.05,0,.855,.45,rm,Tb,false);B(2.3,.06,.05,0,.855,-.45,rm,Tb,false);B(.05,.06,.95,1.15,.855,0,rm,Tb,false);B(.05,.06,.95,-1.15,.855,0,rm,Tb,false)}
  // friso central ao longo da mesa até o ralo na ponta (x=+.88) e frisos laterais inclinados em espinha, sempre dentro da bandeja (|x|<1.0, |z|<.34)
  B(1.0,.006,.016,-.5,.838,0,bzd,Tb,false); // friso longo até o pé da mesa
  for(let k=0;k<8;k++){const th=k*Math.PI/4,l=B(.32,.006,.014,Math.cos(th)*.16,.838,-Math.sin(th)*.16,bzd,Tb,false);l.rotation.y=th} // 8 frisos radiais saindo do ralo central
  C(.055,.012,0,.84,0,mat.black,Tb,null,16);
  // suporte de bandeja sobre rodinhas (haste cromada, bandeja de aço, 3 pés com rodas) e equipamento escuro com braço articulado
  {const g=grp(-3.6,0,3.0,0,root);C(.018,.95,0,.5,0,mat.steel,g,null,8);B(.5,.02,.34,0,.98,0,mat.steel,g,false);
   for(let k=0;k<3;k++){const a=k*2.094,l=B(.3,.025,.025,Math.cos(a)*.15,.05,Math.sin(a)*.15,mat.steel,g,false);l.rotation.y=-a;C(.025,.03,Math.cos(a)*.3,.03,Math.sin(a)*.3,mat.black,g,[Math.PI/2,0,0],8)}
   const e=grp(-4.5,0,3.5,0,root);B(.4,.5,.4,0,.25,0,mat.black,e);C(.015,.7,.1,.85,0,mat.black,e,null,6);B(.3,.03,.03,.2,1.2,0,mat.black,e,false);B(.12,.1,.12,.35,1.2,0,mat.dsteel,e,false);
   B(.18,.18,.18,-3.9,.09,4.6,MT(0xd8761e,.6),root,false)}
  // ---- carrinhos de tubo cromado com bandejas ----
  let TPOST=false;
  function trolley(x,z,ry=0,fm=mat.steel){const g=new TH.Group();g.position.set(x,0,z);g.rotation.y=ry;root.add(g);
    for(const dx of[-.42,.42])for(const dz of[-.28,.28])C(.017,.95,dx,.5,dz,fm,g,null,8);
    for(let i=0;i<3;i++){B(.88,.03,.58,0,.15+i*.35,0,fm,g,false);B(.88,.05,.02,0,.18+i*.35,.29,fm,g,false);B(.88,.05,.02,0,.18+i*.35,-.29,fm,g,false)}
    C(.02,.88,0,.98,-.28,fm,g,[0,0,Math.PI/2],8);for(const dx of[-.42,.42])B(.025,.025,.58,dx,.97,0,fm,g,false);
    for(const dx of[-.42,.42])for(const dz of[-.28,.28])C(.04,.03,dx,.04,dz,mat.black,g,[Math.PI/2,0,0],10);
    B(.5,.03,.3,-.1,.88,0,mat.tray,g,false);B(.2,.08,.15,.25,.9,.05,mat.yellow,g,false);B(.18,.06,.14,-.2,.92,0,mat.white,g,false);B(.6,.08,.4,0,.2,0,mat.cloth,g,false);B(.3,.05,.2,.1,.54,0,mat.white,g,false);C(.1,.06,-.2,.57,.05,mat.blue,g,null,12);
    for(let i=0;i<4;i++)B(.12,.008,.012,-.25+i*.04,.905,-.08+i*.03,mat.steel,g,false);
    if(!TPOST)solCand.push({explicit:[x-.5,x+.5,z-.38,z+.38]});return g}
  // (os 2 carrinhos ao lado da mesa são criados depois da fusão, para poderem ser empurrados)
  solCand.push({explicit:[-1.25,1.25,-.55,.55]}); // mesa
  // ===== corredor da casa (atrás da porta dupla): lambril de madeira escura, parede verde-escura, pendentes âmbar, lobby do elevador ao fundo =====
  CUR=root;AUTOSOL=false;
  {const zA=-D/2,zW=-6.55,zE=zA-4.5,xc=.6,Hc=2.5,xe=9.5,zi=zE+1.85,amb=new TH.MeshBasicMaterial({color:0xffc070}),
      wain=MT(0x2a1e16,.7),cime=MT(0x4a3524,.6),cpt=MT(0x2c3a40,.55),elv=MT(0x1f4a44,.45,.3),elf=MT(0x3a2a1c,.6),
      mir=new TH.MeshBasicMaterial({color:0x8fa9a8}),rim=MT(0xa8281a,.5);
    // piso e forro: trecho reto (z de zW a zE) + braço que vira à DIREITA (+x) olhando da sala para fora
    B(2.0,.1,zA-zE,xc,-.05,(zA+zE)/2,cpt);B(xe+.4,.1,2.0,(xe-.4)/2,-.05,zE+.9,cpt);
    B(2.0,.1,zW-zE,xc,Hc+.05,(zW+zE)/2,mat.ceil,root,false);B(xe+.4,.1,2.0,(xe-.4)/2,Hc+.05,zE+.9,mat.ceil,root,false);
    const wz=(x,z0,z1)=>{const l=z0-z1,c=(z0+z1)/2,sd=x<xc?-1:1;B(.1,1.2,l,x,.6,c,wain);B(.1,Hc-1.2,l,x,(1.2+Hc)/2,c,mat.wall);B(.06,.06,l,x-sd*.04,1.22,c,cime,root,false);B(.08,.12,l,x-sd*.04,.06,c,mat.base,root,false)};
    const wx=(z,x0,x1,sd)=>{const l=x1-x0,c=(x0+x1)/2;B(l,1.2,.1,c,.6,z,wain);B(l,Hc-1.2,.1,c,(1.2+Hc)/2,z,mat.wall);B(l,.06,.06,c,1.22,z+sd*.04,cime,root,false);B(l,.12,.08,c,.06,z+sd*.04,mat.base,root,false)};
    wz(-.35,zW,zE);            // parede esquerda do trecho reto (continua como parede do fundo do braço)
    wz(1.55,zW,zi);            // parede direita do trecho reto até o braço
    wx(zE-.05,-.4,xe+.1,1);    // parede do fundo (de frente para quem sai da sala) e lado externo do braço
    wx(zi,1.5,xe,-1);          // lado interno do braço
    // porta do elevador (fechada) no fim do braço, virada para -x
    B(.06,2.3,1.35,xe-.02,1.15,zE+.9,elf,root,false);B(.05,2.1,1.15,xe-.06,1.05,zE+.9,elv,root,false);B(.06,2.1,.02,xe-.09,1.05,zE+.9,mat.black,root,false);
    B(.05,.2,.12,xe-.06,1.3,zE+1.75,mat.steel,root,false);B(.03,.06,.06,xe-.09,1.3,zE+1.75,amb,root,false);
    // ESPELHO CONVEXO redondo na parede do fundo, na curva: mostra quem vem do outro lado
    {const mz=zE-.02,my=1.95,mx=xc+.05;
      const d=new TH.Mesh(new TH.SphereGeometry(.34,28,10,0,Math.PI*2,0,.55),mir);d.rotation.x=Math.PI/2;d.position.set(mx,my,mz-.01);d.scale.set(1,.35,1);root.add(d);
      const r=new TH.Mesh(new TH.TorusGeometry(.345,.03,8,28),rim);r.position.set(mx,my,mz+.0);root.add(r);
      B(.05,.05,.3,mx,my-.4,mz-.1,mat.steel,root,false);B(.06,.5,.04,mx,my-.55,mz-.03,mat.steel,root,false)}
    // pendentes âmbar (2 no trecho reto, 3 no braço) + arandelas
    const pend=(x,z)=>{C(.01,.35,x,Hc-.17,z,mat.black,root,null,5);C(.16,.1,x,Hc-.4,z,amb,root,null,14);const l=new TH.PointLight(0xffc070,.7*LUZ,6.5,1.6);l.position.set(x,Hc-.5,z);root.add(l)};
    pend(xc,zA-1.4);pend(xc,zA-3.4);for(let i=0;i<3;i++)pend(3.2+i*2.6,zE+.9);
    for(let i=0;i<2;i++)for(const sd of[-1,1]){B(.1,.2,.14,xc+sd*.9,1.6,zA-1.4-i*2,amb,root,false)}
    // sólidos
    solCand.push({explicit:[-.47,-.35,zE-.1,zW]},{explicit:[1.55,1.67,zi,zW]},{explicit:[-.47,xe+.15,zE-.15,zE-.05]},{explicit:[1.5,xe,zi,zi+.12]},{explicit:[xe,xe+.15,zE-.1,zi+.1]});
  }
  // ===== fundir tudo em poucas malhas por material (UV em metros + oclusão ambiente nos vértices) =====
  root.updateMatrixWorld(true);
  const sols=[],bb=new TH.Box3();
  for(const c of solCand){if(c.explicit){sols.push({minX:CX+c.explicit[0],maxX:CX+c.explicit[1],minZ:CZ+c.explicit[2],maxZ:CZ+c.explicit[3]});continue}
    bb.setFromObject(c);if(bb.min.y>.45||bb.max.y<.45)continue;const sx=bb.max.x-bb.min.x,sz=bb.max.z-bb.min.z;if(sx<.16||sz<.16)continue;if(sx>7||sz>9)continue;
    sols.push({minX:bb.min.x,maxX:bb.max.x,minZ:bb.min.z,maxZ:bb.max.z})}
  // paredes externas (a sala é fechada: o jogador não sai)
  sols.push({minX:CX-W/2-1,maxX:CX-W/2+.12,minZ:CZ-D/2-1,maxZ:CZ+D/2+1},{minX:CX+W/2-.12,maxX:CX+W/2+1,minZ:CZ-D/2-1,maxZ:CZ+D/2+1},
    {minX:CX-W/2-1,maxX:CX-.3,minZ:CZ-D/2-1,maxZ:CZ-D/2+.12},{minX:CX+1.5,maxX:CX+W/2+1,minZ:CZ-D/2-1,maxZ:CZ-D/2+.12},{minX:CX-W/2-1,maxX:CX+W/2+1,minZ:CZ+D/2-.12,maxZ:CZ+D/2+1});
  const buckets=new Map();root.traverse(o=>{if(!o.isMesh)return;let b=buckets.get(o.material);if(!b)buckets.set(o.material,b=[]);b.push(o)});
  const v=new TH.Vector3(),n=new TH.Vector3(),nm=new TH.Matrix3(),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  for(const [m,list] of buckets){let nv=0,ni=0;for(const o of list){nv+=o.geometry.attributes.position.count;ni+=o.geometry.index.count}
    const basic=!!m.isMeshBasicMaterial,P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),Cc=basic?null:new Float32Array(nv*3),I=new Uint32Array(ni);let vo=0,io=0;
    for(const o of list){const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,ix=g.index;nm.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();
        const k=vo+i;P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z;N[k*3]=n.x;N[k*3+1]=n.y;N[k*3+2]=n.z;U[k*2]=ua.getX(i);U[k*2+1]=ua.getY(i);
        if(Cc){let f=1;const y=v.y,side=Math.abs(n.y)<.6;
          if(side)f*=.85+.15*sm(0,.5,y);       // pé das paredes e dos móveis mais escuro
          if(side&&y>H-.5)f*=.92+.08*(1-sm(H-.5,H,y)); // junção com o teto
          if(n.y<-.5)f*=.8;                  // faces viradas para baixo
          Cc[k*3]=Cc[k*3+1]=Cc[k*3+2]=f}}
      for(let i=0;i<ix.count;i++)I[io+i]=ix.getX(i)+vo;vo+=pa.count;io+=ix.count;o.parent.remove(o)}
    const geo=new TH.BufferGeometry();geo.setAttribute('position',new TH.BufferAttribute(P,3));geo.setAttribute('normal',new TH.BufferAttribute(N,3));geo.setAttribute('uv',new TH.BufferAttribute(U,2));
    if(Cc){geo.setAttribute('color',new TH.BufferAttribute(Cc,3));m.vertexColors=true;m.needsUpdate=true}
    geo.setIndex(new TH.BufferAttribute(I,1));geo.computeBoundingSphere();geo.computeBoundingBox();
    const mesh=new TH.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=!basic&&!m.transparent;mesh.matrixAutoUpdate=false;scene.add(mesh);hitMeshes.push(mesh)}
  for(const s of sols)solids.push(s);
  // ===== gavetas do necrotério (fora da fusão: cada uma é independente). Abrem como no set: a PORTA gira na dobradiça da esquerda e depois a MACA desliza para a sala (+Z local = +X do mundo), pés para fora, com etiqueta no dedão. As 2 de baixo do bloco da esquerda têm corpos cobertos por lençol =====
  {const Z4=-W/2,fwd=grp(.5,0,0,Math.PI/2,root),lm=m=>{const c=m.clone();c.vertexColors=false;return c},
     stl=MT(0x454c4e,.5,.1),stS=lm(mat.steel),stD=lm(mat.dsteel),sheet=MT(0xc6ccc8,.95),sheetD=MT(0x9aa09c,.95),skin=MT(0x8c8984,.9),tag=MT(0xe8e8e0,.8);
   for(const cx of[-1.8,-.82,.86])for(const [y,h] of[[1.95,.74],[1.07,.74]]){
      // interior da gaveta: forro escuro (fundo, laterais, teto e piso) dentro do vão atrás da porta
      {const hh=h-.08,dp=2.1,zc=Z4+.05-dp/2,ci=MT(0x474f53,.6),ce=new TH.Color(0x1d2326);ci.emissive=ce; // vão real: caixa oca de 2,1 m para fora da sala (sem forro à frente)
       B(.8,hh,.02,cx,y,Z4+.05-dp,ci,fwd,false);B(.02,hh,dp,cx-.4,y,zc,ci,fwd,false);B(.02,hh,dp,cx+.4,y,zc,ci,fwd,false);
       B(.8,.02,dp,cx,y+hh/2,zc,ci,fwd,false);B(.8,.02,dp,cx,y-hh/2,zc,ci,fwd,false)}
      // porta: pivô na dobradiça esquerda (cx-.44); aberta ~100° para a sala
      const dg=new TH.Group();dg.position.set(cx-.44,0,Z4+.2);fwd.add(dg);
      B(.84,h,.05,.44,y,0,stl,dg,false);B(.8,h-.08,.012,.44,y,.03,stS,dg,false);
      B(.1,.035,.03,.44,y+h/2-.14,.04,stD,dg,false);B(.035,.12,.03,.8,y,.04,stD,dg,false);
      // maca: sobe do fundo da gaveta; só fica visível quando a porta já abriu
      const tg=new TH.Group();fwd.add(tg);      const ty=y-.26,tl=2.0,zf=Z4+.18;
      B(.7,.025,tl,cx,ty,zf-tl/2,stS,tg,false);B(.74,.04,.03,cx,ty+.02,zf,stD,tg,false);                 // maca + testeira
      B(.03,.05,tl,cx-.355,ty+.02,zf-tl/2,stD,tg,false);B(.03,.05,tl,cx+.355,ty+.02,zf-tl/2,stD,tg,false);
      if((cx===-1.8||cx===-.82)&&y<1.5){ // corpo (modelo de personagem, carregado em cadaver.js): pés para fora, etiqueta no dedão
        MORG.bodies.push({tg,x:cx,zf:zf-.1,top:ty+.0125,f:cx===-1.8?'casual_Male_G':'casual_Male_K',sheet:cx!==-1.8});
        const tg2=B(.055,.006,.11,cx-.1,ty+.2,zf-.05,tag,tg,false);tg2.rotation.z=.4}
      MORG.items.push({dg,tg,a:0,s:0,o:0,sx:cx+.0,sy:y});}}
  // ===== carrinhos empurráveis (um de cada lado da mesa): criados depois da fusão, com materiais sem cor de vértice =====
  {const keys=Object.keys(mat),saved={};for(const k of keys)saved[k]=mat[k];
   for(const k of keys)if(saved[k]&&saved[k].isMaterial){const c=saved[k].clone();c.vertexColors=false;mat[k]=c}
   TPOST=true;
   for(const [x,z,ry,nv] of[[-.2,1.25,0,0],[.2,-1.25,Math.PI,1]]){const g=trolley(x,z,ry,nv?mat.navy:mat.steel);TROL.list.push({g,wx:AUT.cx+x,wz:AUT.cz+z,hx:.47,hz:.32})}
   // maca de transporte com rodinhas (perto do pilar à esquerda do painel de gavetas): colchão, grades, cabeceira, rodízios; empurrável
   {const g=new TH.Group();g.position.set(-2.85,0,3.45);g.rotation.y=Math.PI/2;root.add(g);const st=mat.steel,ds=mat.dsteel,bk=mat.black,mt=MT(0x34443f,.95),pw=MT(0xc2cac6,.95);
    for(const q of[-1,1]){B(1.84,.045,.045,0,.7,q*.28,st,g,false);B(1.5,.03,.03,0,.26,q*.26,ds,g,false);B(1.1,.025,.02,.05,.99,q*.31,st,g,false); // longarinas, quadro baixo e grades laterais
      for(const x of[-.8,.8]){C(.02,.64,x,.37,q*.26,st,g,null,8);C(.035,.03,x,.06,q*.26,bk,g,[Math.PI/2,0,0],12);B(.03,.1,.03,x,.12,q*.26,ds,g,false)} // pernas, rodízios, garfos
      for(const x of[-.45,.55])B(.02,.2,.02,x,.89,q*.31,st,g,false)} // balaústres das grades
    for(const x of[-.85,0,.85])B(.04,.04,.56,x,.7,0,st,g,false);B(.04,.03,.52,-.8,.26,0,ds,g,false);B(.04,.03,.52,.8,.26,0,ds,g,false);
    B(1.8,.02,.56,0,.725,0,st,g,false);B(1.78,.08,.58,0,.78,0,mt,g,false);B(.36,.07,.5,-.68,.855,0,pw,g,false); // estrado, colchão e travesseiro
    B(.03,.2,.58,-.92,.82,0,st,g,false);B(.03,.2,.58,.92,.78,0,st,g,false); // cabeceira e peseira
    for(const q of[-1,1])B(.03,.42,.03,-.95,.97,q*.27,st,g,false);B(.03,.03,.57,-.95,1.19,0,st,g,false); // puxador na cabeceira
    TROL.list.push({g,wx:AUT.cx-2.85,wz:AUT.cz+3.45,hx:.36,hz:1.0})}
   TPOST=false;for(const k of keys)mat[k]=saved[k]}
  // ===== porta dupla do fundo: duas folhas independentes (fora da fusão), registradas no sistema de portas (tecla G) por scenery-doors.js =====
  AUT.leaves=[];
  {const zD=CZ+Zl+.18,xc=CX+.6,lm=m=>{const c=m.clone();c.vertexColors=false;return c},LM={doorD:lm(mat.doorD),wood:lm(mat.wood),dwood:lm(mat.dwood),black:lm(mat.black),steel:lm(mat.steel)};
    const mk=dir=>{const hx=xc+(dir>0?-.89:.89),g=new TH.Group();g.position.set(hx,0,zD);scene.add(g);const c=dir*.43;
      const add=(w,h,d,x,y,z,m)=>{const o=B(w,h,d,x,y,z,m,g,false);o.castShadow=o.receiveShadow=true;hitMeshes.push(o);return o};
      add(.86,2.4,.07,c,1.2,0,LM.doorD);add(.5,.9,.04,c,1.75,.04,LM.wood);add(.5,.8,.04,c,.55,.04,LM.wood);add(.5,.08,.05,c,1.18,.05,LM.black);
      add(.1,.8,.05,c,1.7,.07,LM.dwood);add(.04,.7,.05,c+dir*.36,1.1,.09,LM.steel);add(.03,.7,.03,c+dir*.36,1.1,.12,LM.steel);add(.86,.18,.03,c,.09,.05,LM.steel);
      const sol={minX:Math.min(hx,hx+dir*.86),maxX:Math.max(hx,hx+dir*.86),minZ:zD-.08,maxZ:zD+.08};solids.push(sol);
      return {g,sw:dir>0?1:-1,hx,hz:zD,cx:hx+dir*.43,cz:zD,sol}};
    const a=mk(1),b=mk(-1);a.pair=b;b.pair=a;AUT.leaves.push(a,b)}
  // ===== decalque no chão: sombras de contato dos móveis, escurecimento junto às paredes, ralo e mancha =====
  {const PX=64,cw2=W*PX,ch2=D*PX,c=document.createElement('canvas');c.width=cw2;c.height=ch2;const g=c.getContext('2d');
    const wx=x=>(x-(CX-W/2))*PX,wz=z=>(z-(CZ-D/2))*PX;
    for(const [x0,x1,z0,z1,ax,az] of [[0,cw2,0,.5*PX,0,1],[0,cw2,ch2-.5*PX,ch2,0,-1],[0,.5*PX,0,ch2,1,0],[cw2-.5*PX,cw2,0,ch2,-1,0]]){
      const gr=g.createLinearGradient(ax>0?0:ax<0?cw2:0,az>0?0:az<0?ch2:0,ax>0?.5*PX:ax<0?cw2-.5*PX:0,az>0?.5*PX:az<0?ch2-.5*PX:0);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x0,z0,x1-x0,z1-z0)}
    g.save();g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=14;g.shadowOffsetX=2000;g.fillStyle='#000';
    for(const s of sols){if(s.maxX-s.minX>6||s.maxZ-s.minZ>8)continue;g.fillRect(wx(s.minX)-2000,wz(s.minZ),(s.maxX-s.minX)*PX,(s.maxZ-s.minZ)*PX)}g.restore();
    // mancha escura escorrida sob a mesa até o ralo
    const sx=wx(CX+.2),sz=wz(CZ+.1);for(let k=0;k<5;k++){const r=10+RNG()*18,x=sx+(RNG()-.3)*70,z=sz+(RNG()-.5)*50,gr=g.createRadialGradient(x,z,0,x,z,r);gr.addColorStop(0,'rgba(60,14,10,.5)');gr.addColorStop(1,'rgba(60,14,10,0)');g.fillStyle=gr;g.fillRect(x-r,z-r,2*r,2*r)}
    const t=new TH.CanvasTexture(c);t.minFilter=TH.LinearFilter;t.generateMipmaps=false;
    const dm=new TH.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),dp=new TH.Mesh(new TH.PlaneGeometry(W,D),dm);
    dp.rotation.x=-Math.PI/2;dp.position.set(CX,.004,CZ);dp.renderOrder=1;scene.add(dp)}
  // o chão gigante do cenário (menu-scene.js) está exatamente em y=0, o mesmo plano do piso da sala: as duas superfícies brigavam (z-fighting) e davam a textura
  // rugosa que pisca quando a câmera se move. Na sala ele fica invisível (continua existindo para os tiros).
  if(typeof floor!=='undefined'&&floor.isMesh)floor.visible=false;
  // ===== luz ambiente e animação =====
  scene.add(new TH.HemisphereLight(0x9fd8c8,0x12362c,.6*LUZ));
  {const tl=new TH.PointLight(0xeaf6ff,.5*LUZ,3.5,1.5);tl.position.set(0,H-.6,0);root.add(tl);addL(tl,.5*LUZ); // luz sobre a mesa (brilho do bronze)
   const ol2=new TH.PointLight(0xff8a40,.4*LUZ,3,1.5);ol2.position.set(3.9,2.7,0);root.add(ol2);addL(ol2,.4*LUZ)} // faixa laranja no alto do quadro-negro
  const pC=mat.panel.color.clone(),tC=mat.tube.color.clone(); // painéis estáveis no surto de tensão; só as calhas piscam
  const lum=()=>{const k=Math.min(1,AUT.k);mat.panel.color.copy(pC).multiplyScalar(.3+.7*k);mat.tube.color.copy(tC).multiplyScalar(.3+.7*k*(1-AUT.fl))};
  AUT.surge=0;AUT.fl=0;let t0=performance.now(),nextSurge=1e15;
  onFrame(()=>{const now=performance.now();
    if(typeof active!=='undefined'&&!active)return;
    AUT.fl=0;                              // tubo do corredor com mau contato
    if(now>nextSurge){AUT.surge=.45+Math.random()*.5;nextSurge=now+25000+Math.random()*50000} // queda de tensão ocasional nas lâmpadas
    AUT.surge*=.9;if(AUT.surge<.01)AUT.surge=0;
    const L=AUT.lamps;if(L.length>=5){L[0][0].intensity=L[0][1]*(1-AUT.surge*(.6+.4*Math.random()));L[1][0].intensity=L[1][1]*(1-AUT.surge*(.6+.4*Math.random()));
      L[3][0].intensity=L[3][1]*(1-AUT.fl);}
    AUT.k=(1-AUT.surge)*(1-AUT.fl*.3);lum()});
})();
