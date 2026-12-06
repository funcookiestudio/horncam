// [HORNCAM] js/world/map-sanatorio.js
// ===== MAPA: SANATÓRIO BLACKRIDGE (voxel destrutível: térreo + 1º pavimento + cobertura + entorno) =====
// Carregado no lugar de map-warehouse.js com #sanatorio. Porta o modelo low poly "Sanatório Blackridge" (planta em px, K = 0,0567 m/px)
// para o motor de voxels dos galpões: paredes de tijolo (fachada) e reboco (interior) destrutíveis, janelas com vidro quebrável, portas duplas
// com a tecla G (MAP.room.leaves), piso/laje destrutíveis, escada com degraus (MAP.groundAt) e luzes em pool (poucas PointLights perto do jogador).
// Fornece os mesmos globais que os outros mapas (WH vazio: luz em volume, apagão, fusíveis e comprimidos ficam inativos).
const decorHit=[],DECK={},DGRID=new Map();
const LAMPDEF=[],BRK=[],WH=[];
const SNT={id:'sanatorio',cx:0,cz:-114.4,W:84,D:50,k:.45,CZ:-110,K:.0567,leaves:[],nocad:true};
SNT.X=p=>(p-768)*SNT.K;SNT.Z=p=>SNT.CZ+(p-512)*SNT.K;
SNT.inside=(x,z)=>Math.abs(x)<42&&z>SNT.Z(5)&&z<SNT.Z(865);
SNT.yaw=s=>Math.atan2(s[0]-SNT.cx,s[1]-SNT.cz); // olha para o prédio
const SPAWN_LIST=[[-49,-150],[-49,-135],[-49,-120],[-49,-105],[-49,-90],[-46,-147],[-46,-132],[-46,-117],[-46,-102],[-46,-87],[-43,-144],[-43,-129],[-43,-114],[-43,-99],[-43,-84],[-40,-141],[-37,-147],[-37,-81],[-34,-87],[-31,-144],[-28,-150],[-28,-84],[-25,-141],[-22,-147],[-22,-81],[-19,-87],[-16,-144],[-13,-150],[-13,-84],[-10,-141],[-7,-147],[-7,-81],[-4,-87],[-1,-144],[2,-150],[2,-84],[5,-141],[8,-147],[8,-81],[11,-87],[14,-144],[17,-150],[17,-84],[20,-141],[23,-147],[23,-81],[26,-87],[29,-144],[32,-150],[32,-84],[35,-141],[38,-147],[38,-81],[41,-87],[44,-144],[44,-129],[44,-114],[44,-99],[44,-84],[47,-141],[47,-126],[47,-111],[47,-96],[47,-81],[-40.1,-137.3],[-40.1,-129.2],[-38.1,-133.2],[-38.1,-123],[-38.1,-104.7],[-36.1,-137.3],[-36.1,-129.2],[-36.1,-119],[-36.1,-104.7],[-36.1,-94.5],[-34,-133.2],[-34,-123],[-34,-112.8],[-34,-102.6],[-34,-92.4],[-32,-131.2],[-32,-116.9],[-32,-92.4],[-29.9,-131.2],[-29.9,-121],[-29.9,-108.8],[-27.9,-137.3],[-27.9,-129.2],[-27.9,-112.8],[-27.9,-96.5],[-25.9,-135.3],[-25.9,-127.1],[-25.9,-112.8],[-25.9,-94.5],[-23.8,-133.2],[-23.8,-119],[-23.8,-96.5],[-21.8,-133.2],[-21.8,-123],[-21.8,-112.8],[-21.8,-102.6],[-19.7,-137.3],[-19.7,-129.2],[-19.7,-119],[-19.7,-106.7],[-19.7,-92.4],[-17.7,-131.2],[-17.7,-112.8],[-15.6,-112.8],[-15.6,-98.5],[-13.6,-135.3],[-13.6,-121],[-13.6,-112.8],[-13.6,-102.6],[-13.6,-92.4],[-11.6,-125.1],[-11.6,-114.9],[-11.6,-96.5],[-9.5,-129.2],[-9.5,-116.9],[-9.5,-96.5],[-7.5,-129.2],[-7.5,-116.9],[-7.5,-108.8],[-7.5,-98.5],[-5.4,-131.2],[-5.4,-114.9],[-5.4,-106.7],[-5.4,-96.5],[-3.4,-133.2],[-3.4,-125.1],[-3.4,-110.8],[-3.4,-102.6],[-3.4,-92.4],[-1.4,-127.1],[-1.4,-116.9],[-1.4,-106.7],[-1.4,-96.5],[0.7,-133.2],[0.7,-121],[0.7,-110.8],[0.7,-102.6],[0.7,-92.4],[2.7,-129.2],[2.7,-119],[2.7,-106.7],[2.7,-96.5],[4.8,-125.1],[4.8,-112.8],[4.8,-104.7],[4.8,-94.5],[6.8,-131.2],[6.8,-121],[6.8,-112.8],[6.8,-104.7],[6.8,-94.5],[8.8,-121],[8.8,-112.8],[8.8,-104.7],[8.8,-94.5],[10.9,-129.2],[10.9,-119],[10.9,-98.5],[12.9,-135.3],[12.9,-104.7],[12.9,-94.5],[15,-108.8],[15,-98.5],[17,-137.3],[17,-129.2],[17,-119],[17,-106.7],[19.1,-133.2],[19.1,-121],[19.1,-108.8],[19.1,-92.4],[21.1,-131.2],[21.1,-121],[21.1,-106.7],[23.1,-135.3],[23.1,-127.1],[25.2,-133.2],[25.2,-123],[25.2,-112.8],[25.2,-92.4],[27.2,-131.2],[27.2,-121],[27.2,-102.6],[27.2,-92.4],[29.3,-131.2],[29.3,-116.9],[29.3,-102.6],[31.3,-137.3],[31.3,-129.2],[31.3,-112.8],[31.3,-98.5],[33.3,-137.3],[33.3,-129.2],[33.3,-119],[33.3,-106.7],[33.3,-92.4],[35.4,-131.2],[35.4,-108.8],[37.4,-137.3],[37.4,-129.2],[37.4,-108.8],[37.4,-98.5],[39.5,-137.3],[39.5,-129.2],[39.5,-116.9],[39.5,-102.6],[39.5,-92.4]].sort(()=>Math.random()-.5); // pontos livres (testados com collide) no pátio cercado, no corredor e nos quartos do térreo; embaralhado a cada carga
MAP.room=SNT; // contrato de mapa (core/map-contract.js)
(function buildSanatorio(){
  const K=SNT.K,XW=SNT.X,ZW=SNT.Z,TX=x=>x,TZ=z=>z,TR=r=>r,CZ=SNT.CZ;
  let SQ=11;const sr=()=>(SQ=(SQ*16807)%2147483647)/2147483647;
  const DEC={};
  function D(k,x,y,z,sx,sy,sz,col,ry){(DEC[k]=DEC[k]||[]).push([x,y,z,sx,sy,sz,col,ry||0])}
  function flushDec(){
    const BXG=new THREE.BoxGeometry(1,1,1),WHG=new THREE.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2),CYG=new THREE.CylinderGeometry(.5,.5,1,12),
      metal=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.25}),
      T={m:[BXG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85})],s:[BXG,metal],t:[WHG,metal],c:[CYG,metal],
        f:[BXG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92})],w:[BXG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95})],
        g:[BXG,new THREE.MeshStandardMaterial({color:0xaad0e0,roughness:.05,transparent:true,opacity:.3,depthWrite:false})],l:[BXG,new THREE.MeshBasicMaterial({color:0xfff2d6})]},
      o=new THREE.Object3D(),c=new THREE.Color();
    for(const k in DEC){const L=DEC[k];
      // lotes por célula espacial com frustum culling próprio (antes: 1 lote global com frustumCulled=false = ~480 mil triângulos/quadro)
      const parts=batchInstanced(T[k][0],T[k][1],L,b=>[b[0],b[1],b[2],Math.hypot(b[3],b[4],b[5])/2],
        (im,j,b)=>{o.position.set(b[0],b[1],b[2]);o.rotation.set(0,b[7],0);o.scale.set(b[3],b[4],b[5]);o.updateMatrix();im.setMatrixAt(j,o.matrix);im.setColorAt(j,c.setHex(b[6]))});
      for(const im of parts.ims){im.castShadow=k!='g'&&k!='l'&&k!='f'&&k!='w';im.receiveShadow=true;scene.add(im);
        if(k!='l'&&k!='f'&&k!='w')decorHit.push(im);
        if(k==='m'||k==='s'||k==='g')im.userData.decK=k}
      if(k!='l'&&k!='f'&&k!='w')wcRegister(T[k][0],L,parts.part);
      if(k==='m'||k==='s'||k==='g'){DECK[k]={part:parts.part,L};L.forEach((b,i)=>{const key=Math.floor(b[0]/4)+','+Math.floor(b[2]/4);let a=DGRID.get(key);if(!a)DGRID.set(key,a=[]);a.push([k,i]);
        // faixa de tinta no piso (comprida e fina): registra em TODAS as células que ela cobre, senão a explosão só a acharia pelo centro
        if(k==='s'&&b[4]<=.03&&b[1]<.2){const q=Math.round(b[7]/(Math.PI/2)),od=Math.abs(q)%2===1,ex=(od?b[5]:b[3])/2,ez=(od?b[3]:b[5])/2,
          cx0=Math.floor((b[0]-ex)/4),cx1=Math.floor((b[0]+ex)/4),cz0=Math.floor((b[2]-ez)/4),cz1=Math.floor((b[2]+ez)/4);
          if((cx1-cx0+1)*(cz1-cz0+1)<=400)for(let X=cx0;X<=cx1;X++)for(let Z=cz0;Z<=cz1;Z++){const kk=X+','+Z;if(kk===key)continue;let a2=DGRID.get(kk);if(!a2)DGRID.set(kk,a2=[]);a2.push([k,i])}}})}}}
  function sign(t,x,y,z,ry,w,h,bg,fg){const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w);const g=c.getContext('2d'),ls=t.split('\n');
    g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(5,5,c.width-10,c.height-10);g.fillStyle=fg;
    g.font='bold '+Math.floor(c.height/(ls.length+.9))+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
    ls.forEach((s,i)=>g.fillText(s,c.width/2,c.height*(i+1)/(ls.length+1),c.width-14));
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:texQ(new THREE.CanvasTexture(c)),roughness:.96,metalness:0,emissive:0x000000,emissiveIntensity:0,toneMapped:true}));m.position.set(TX(x),y,TZ(z));m.rotation.y=TR(ry);scene.add(m);return m}
  // reboco do interior (mesmo programa de voxel do concreto, com tom quente)
  VM.pl=mkVMat('float hy_=vWP.y-(vWP.y>3.4?3.5:.1),f_=ff_(vWP),a9_=1.-smoothstep(.3,.9,f_*9.),n9_=.5;if(a9_>.001)n9_=mix(.5,vn(vWP*9.),a9_);float st_=vn(vec3(vWP.x*2.7,vWP.y*.3,vWP.z*2.7)),gr_=smoothstep(.5,.85,st_)*.4;vec3 pc_=mix(vec3(.30,.40,.37),vec3(.82,.77,.64),smoothstep(1.2,1.26,hy_));pc_=mix(pc_,vec3(.2,.15,.1),(1.-smoothstep(.02,.05,abs(hy_-1.23)))*.8);pc_*=(.82+.3*n9_)*(1.-gr_*(.4+.6*smoothstep(1.,3.2,hy_)))*mix(.66,1.,smoothstep(0.,.5,hy_))*mix(1.,.8,smoothstep(2.7,3.3,hy_));diffuseColor.rgb*=pc_;','pl');
  VM.ew=mkVMat(BFR().replace('diffuseColor.rgb*=bc_*.9;','')+'float hh_=vWP.y,n1_=vn(vWP*1.3),n2_=vn(vWP*4.),n3_=vn(vWP*15.),pe_=smoothstep(.56,.74,n1_*.55+n2_*.45+(1.-smoothstep(0.,1.6,hh_))*.22+(1.-smoothstep(5.2,6.8,hh_))*0.);vec3 pt_=mix(vec3(.74,.68,.55),vec3(.58,.55,.45),n2_)*(.8+.4*n3_);float st_=vn(vec3(vWP.x*3.,vWP.y*.22,vWP.z*3.));pt_*=1.-smoothstep(.45,.9,st_)*.5;pt_*=mix(.5,1.,smoothstep(0.,1.3,hh_));pt_*=mix(1.,.8,smoothstep(4.5,6.8,hh_)*(1.-n1_));bc_=mix(pt_,bc_*.9,pe_);diffuseColor.rgb*=bc_;','e');
  VM.tile=mkVMat('vec2 tp_=vWP.xz*2.;vec2 cl_=floor(tp_),fr_=fract(tp_);float gt_=min(1.,step(fr_.x,.05)+step(fr_.y,.05)),ck_=mod(cl_.x+cl_.y,2.),hh_=h31(vec3(cl_.x,cl_.y,7.));vec3 tc_=mix(vec3(.62,.6,.54),vec3(.30,.36,.33),ck_)*(.8+.35*hh_);tc_=mix(tc_,vec3(.14,.13,.11),gt_);tc_*=.55+.7*vn(vWP*3.5);tc_*=.8+.3*vn(vWP*19.);diffuseColor.rgb*=tc_;','t');
  VM.pk=mkVMat('vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP)));vec3 kc_;if(fn_.y>.5){float pz_=vWP.z/.16,id_=floor(pz_),sm_=1.-smoothstep(.02,.08,fract(pz_)*(1.-fract(pz_))*4.);float hh_=h31(vec3(id_,floor(vWP.x/1.4+id_*.37),2.));kc_=mix(vec3(.22,.15,.09),vec3(.46,.32,.2),hh_)*(.75+.5*vn(vec3(vWP.x*3.,vWP.y,vWP.z*45.)));kc_*=1.-.6*sm_;}else{kc_=vec3(.62,.58,.5)*(.8+.35*vn(vWP*9.));}diffuseColor.rgb*=kc_;','k');
  const LV=[{y0:.1,y1:3.3,fy:0},{y0:3.5,y1:6.8,fy:3.4}]; // y0/y1 = base e topo das paredes; fy = altura do jogador (P.y) naquele andar
  const L0=LV[0],L1=LV[1],HD=2.3,WOOD=0x4a3524;
  const SOL=(lv,x0,x1,z0,z1)=>solids.push({minX:Math.min(x0,x1),maxX:Math.max(x0,x1),minZ:Math.min(z0,z1),maxZ:Math.max(z0,z1),fy:lv.fy});
  // ---------- paredes (voxels) ----------
  function wb(L,hz,fx,u1,u2,ya,yb,tt,ex){
    if((u2-u1)*K<.03||yb-ya<.03)return;
    const f=hz?ZW(fx):XW(fx),a=hz?XW(u1):ZW(u1),b=hz?XW(u2):ZW(u2),h=tt/2;
    if(hz)block(a,ya,f-h,b,yb,f+h,ex?'brick':'conc',ex?'ew':'pl',3,8,9);
    else block(f-h,ya,a,f+h,yb,b,ex?'brick':'conc',ex?'ew':'pl',9,8,3)}
  const DW=(k,hz,fx,u,y,len,h,th,col)=>hz?D(k,XW(u),y,ZW(fx),len,h,th,col):D(k,XW(fx),y,ZW(u),th,h,len,col);
  // portas duplas (folhas entram em MAP.room.leaves -> scenery-doors.js: tecla G, rede, colisão)
  const doorMat=new THREE.MeshStandardMaterial({color:0x5a4128,roughness:.8,metalness:0}),hMat=new THREE.MeshStandardMaterial({color:0x2a2a2a,roughness:.5,metalness:.6});
  function addDoor(L,hz,fx,q,w){
    const wm=w*K,lw=wm/2,cx=hz?XW(q):XW(fx),cz=hz?ZW(fx):ZW(q),n=SNT.leaves.length;
    const outer=new THREE.Group();outer.position.set(cx,L.y0,cz);outer.rotation.y=hz?0:-Math.PI/2;scene.add(outer);
    [-1,1].forEach((s,i)=>{
      const g=new THREE.Group();g.position.set(s*wm/2,0,0);outer.add(g);
      const m=new THREE.Mesh(new THREE.BoxGeometry(lw-.02,2.2,.05),doorMat);m.position.set(-s*lw/2,1.1,0);m.castShadow=m.receiveShadow=true;g.add(m);hitMeshes.push(m);
      const hd=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.12),hMat);hd.position.set(-s*(lw-.12),1.0,0);g.add(hd);
      const sol=hz?{minX:cx+(s<0?-wm/2:0),maxX:cx+(s<0?0:wm/2),minZ:cz-.07,maxZ:cz+.07,fy:L.fy}:{minX:cx-.07,maxX:cx+.07,minZ:cz+(s<0?-wm/2:0),maxZ:cz+(s<0?0:wm/2),fy:L.fy};
      solids.push(sol);
      SNT.leaves.push({g,sw:-s,hx:cx,hz:cz,cx,cz,sol,pi:n+(1-i)})})}
  function seg(L,a,b,c,d,ops,tt,ex){
    const hz=b==d,lo=Math.min(hz?a:b,hz?c:d),hi=Math.max(hz?a:b,hz?c:d),fx=hz?b:a,e=ex?5:2.5,s1=hi+e;
    const os=(ops||[]).map(([q,w,k])=>[q-w/2,q+w/2,k||'d',q,w]).sort((p,q)=>p[0]-q[0]);let cur=lo-e;
    for(const [p,p2,k,q,w] of os){
      wb(L,hz,fx,cur,p,L.y0,L.y1,tt,ex);
      if(k==='w'){const wm=w*K;
        wb(L,hz,fx,p,p2,L.y0,L.y0+.9,tt,ex);wb(L,hz,fx,p,p2,L.y0+2.4,L.y1,tt,ex);
        DW('m',hz,fx,q,L.y0+.85,wm+.12,.1,tt+.25,0x6d6a62); // peitoril
        DW('m',hz,fx,q,L.y0+1.65,.09,1.5,.1,WOOD);DW('m',hz,fx,q,L.y0+1.65,wm,.09,.1,WOOD); // caixilho em cruz
        if(sr()>.4)DW('g',hz,fx,q,L.y0+1.65,wm,1.5,.04,0xcfe8f2);        // 40% das janelas já estão sem vidro
        if(tt>.4&&sr()<.2)DW('m',hz,fx,q,L.y0+1.65,wm-.1,1.4,.12,0x4a3524)} // algumas tapadas com tábuas
      else{wb(L,hz,fx,p,p2,L.y0+HD,L.y1,tt,ex);addDoor(L,hz,fx,q,w)}
      cur=p2}
    wb(L,hz,fx,cur,s1,L.y0,L.y1,tt,ex)}
  // paredes internas (px): usadas para manter as janelas das fachadas longe das junções
  const IT=[[495,235,495,290],[1040,235,1040,290],[495,290,1040,290,[[770,44]]],[45,425,500,425,[[170,40],[410,40]]],[500,235,500,425],[1010,235,1010,425],[1010,425,1490,425,[[1090,40],[1290,46],[1440,40]]],[1170,235,1170,425],[1390,235,1390,425],[45,485,590,485,[[230,40],[470,40]]],[330,485,330,685,[[600,36]]],[590,485,590,685,[[600,36]]],[45,685,460,685,[[140,40],[280,40]]],[235,685,235,855,[[770,36]]],[945,485,1490,485,[[1040,40],[1200,34],[1330,46]]],[945,485,945,685,[[585,36]]],[1180,485,1180,685],[1220,485,1220,685],[1075,685,1490,685,[[1200,34]]],[1180,685,1180,855,[[770,36]]],[1375,685,1375,855,[[770,34]]],[1080,742,1140,742],[1080,798,1140,798]];
  const ROWS=[[45,500,235,425,5],[1010,1490,235,425,5],[45,590,485,685,6],[945,1490,485,685,6]];
  const U1=[[495,235,495,290],[1040,235,1040,290],[495,290,1040,290,[[770,44,'d']]],[500,235,500,425],[1010,235,1010,425],[590,485,590,685],[945,485,945,685],[45,685,460,685,[[272,40,'d']]],[1075,685,1490,685,[[1172,40,'d']]],[1080,742,1140,742],[1080,798,1140,798]];
  const WL1=U1.slice();ROWS.forEach(([x0,x1,y0,y1,n])=>{for(let i=1;i<n;i++)WL1.push([x0+i*(x1-x0)/n,y0,x0+i*(x1-x0)/n,y1])});
  // posições de janela: a cada ~64 px, deslocadas para fora de qualquer junção com parede interna (>=24 px) e de portas
  function ext(L,Q,extra,WL){Q.forEach((p,i)=>{const q=Q[(i+1)%Q.length],hz=p[1]==q[1],f=hz?p[1]:p[0],lo=Math.min(hz?p[0]:p[1],hz?q[0]:q[1]),hi=Math.max(hz?p[0]:p[1],hz?q[0]:q[1]),n=Math.floor((hi-lo)/64),ex=(extra||{})[i]||[],ops=ex.slice(),JN=[];
    WL.forEach(([a,b,c,d])=>{if(a==c){if(hz&&f>=Math.min(b,d)-7&&f<=Math.max(b,d)+7)JN.push(a)}else if(!hz&&f>=Math.min(a,c)-7&&f<=Math.max(a,c)+7)JN.push(b)});
    const ok=c=>c>lo+24&&c<hi-24&&!JN.some(j=>Math.abs(j-c)<24)&&!ex.some(e=>Math.abs(e[0]-c)<42)&&!ops.some(o=>o[2]==='w'&&Math.abs(o[0]-c)<34);
    for(let k=0;k<n;k++){const c0=lo+(k+.5)*(hi-lo)/n;for(const d of [0,12,-12,24,-24,36,-36])if(ok(c0+d)){ops.push([c0+d,23,'w']);break}}
    seg(L,p[0],p[1],q[0],q[1],ops,.55,true)})}
  const OUT=[[495,15],[1040,15],[1040,235],[1490,235],[1490,855],[1075,855],[1075,685],[460,685],[460,855],[45,855],[45,235],[495,235]];
  // ---------- pisos e laje (destrutíveis) ----------
  const FP=[[495,15,1040,235],[45,235,1490,685],[45,685,460,855],[1075,685,1490,855],[610,685,930,860]]; // retângulos da planta + varanda de entrada
  const HOLE=[1232,742,1302,798]; // vão da escada na laje
  const fl=(r,y0,y1,el,mk)=>{CUR_EL=el;block(XW(r[0]),y0,ZW(r[1]),XW(r[2]),y1,ZW(r[3]),'conc',mk,8,1,8);CUR_EL=null};
  FP.forEach(r=>fl(r,0,.1,'floor','tile'));
  [[495,15,1040,235],[45,235,1490,685],[45,685,238,855],[308,685,460,855],[238,685,308,792],[238,848,308,855],[1075,685,1232,742],[1075,798,1232,855],[1140,742,1232,798],[1372,685,1490,855],[1232,685,1302,855],[1302,685,1372,792],[1302,848,1372,855]].forEach(r=>fl(r,3.3,3.5,'slab','pk'));
  // ---------- TÉRREO ----------
  ext(L0,OUT,{5:[[715,36,'d']],6:[[770,46,'d']],7:[[715,36,'d']]},IT);
  IT.forEach(([a,b,c,d,o])=>seg(L0,a,b,c,d,(o||[]).map(e=>[e[0],e[1],'d']),.3,false));
  // ---------- 1º PAVIMENTO ----------
  ext(L1,OUT,{6:[[770,40,'d']]},WL1);
  U1.forEach(([a,b,c,d,o])=>seg(L1,a,b,c,d,o,.3,false));
  function row(x0,x1,y0,y1,n,wy,by,r){const w=(x1-x0)/n,dr=[];for(let i=0;i<n;i++){const c=x0+(i+.5)*w;dr.push([c,38,'d']);const sk=r&&(Math.abs(c-1172)<6||Math.abs(c-272)<6);if(!sk)bed(L1,c,by,r);cab(L1,c+32,r?677:243,1.1,.6,r,'wood');if(!sk)rug(L1,c,r?590:310,2.2,3,[0x5a3a2a,0x34473a,0x3d3f55][i%3]);if(i)seg(L1,x0+i*w,y0,x0+i*w,y1,[],.3,false)}seg(L1,x0,wy,x1,wy,dr,.3,false)}
  // ---------- mobiliário (decoração instanciada: tiros e explosões destroem; ver destructibles.js) ----------
  const M2={wood:['m',0x4a3524],iron:['s',0x1a1c1f],met:['s',0x757d84],por:['m',0xd0cec5],bed:['m',0xbdbbb0],slab:['m',0x6d6a62],green:['m',0x587563],red:['m',0x6a2a24],trunk:['m',0x3a2c20],glass:['g',0xcfe8f2],stone:['m',0x9d9a8e],moss:['f',0x3f5230]};
  const W8=[0xa8a396,0x9c978a,0xb1ab9c,0x8f8a7d,0x9d9a8e,0xa49c8b,0x77736a,0x626a55];
  function F(lv,px,py,w,h,d,m,y0,ry){const e=M2[m];D(e[0],XW(px),lv.y0+(y0||0)+h/2,ZW(py),w,h,d,e[1],ry||0)}
  function FC(lv,px,py,w,h,d,col,y0,ry,k){D(k||'m',XW(px),lv.y0+(y0||0)+h/2,ZW(py),w,h,d,col,ry||0)}
  function SS(lv,ox,oz,w,d,r){const c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r)),hx=(c*w+s*d)/2,hz=(s*w+c*d)/2;SOL(lv,ox-hx,ox+hx,oz-hz,oz+hz)}
  function G3(lv,ox,oz,r){const c=Math.cos(r),s=Math.sin(r);
    return{lv,ox,oz,r,b(m,lx,y,lz,w,h,d,ry){const e=M2[m];D(e[0],ox+lx*c+lz*s,lv.y0+y,oz-lx*s+lz*c,w,h,d,e[1],r+(ry||0))},
      sub(x,z,r2){return G3(lv,ox+x*c+z*s,oz-x*s+z*c,r+(r2||0))}}}
  const GP=(lv,px,py,r)=>G3(lv,XW(px),ZW(py),r||0);
  function bed(lv,x,y,r){const b=GP(lv,x,y,r);[-.45,.45].forEach(a=>[-.98,.98].forEach(d=>b.b('iron',a,.2,d,.06,.4,.06)));
    b.b('met',0,.42,0,1,.07,2.1);b.b('bed',0,.6,.05,.92,.2,1.9);b.b(['bed','green','red','met'][(sr()*4)|0],0,.74,.4,.94,.1,1.1);b.b('por',0,.78,-.78,.7,.14,.4);
    b.b('iron',0,.65,-1.04,1.04,.9,.07);b.b('iron',0,.5,1.04,1.04,.5,.07);b.b('wood',.8,.3,-.8,.45,.6,.45);b.b('por',.8,.62,-.8,.3,.06,.3);SS(lv,b.ox,b.oz,1.1,2.2,b.r)}
  function plant(lv,x,y){F(lv,x,y,.6,.5,.6,'slab');F(lv,x,y,.55,1.4,.55,'green',.5,.4)}
  function chair(par,x,z,r){const c=par.sub(x,z,r);c.b('wood',0,.46,0,.46,.05,.46);c.b('wood',0,.9,-.21,.46,.8,.05);[-.19,.19].forEach(a=>[-.19,.19].forEach(d=>c.b('wood',a,.22,d,.05,.44,.05)))}
  const chairAt=(lv,x,y,r)=>chair(GP(lv,x,y,0),0,0,r);
  function desk(lv,x,y,r){const b=GP(lv,x,y,r);b.b('wood',0,.76,0,2,.06,.9);b.b('wood',-.8,.37,0,.35,.72,.8);b.b('wood',.8,.37,0,.35,.72,.8);b.b('por',.3,.79,.1,.45,.015,.32);b.b('iron',-.6,.9,-.2,.18,.22,.18);chair(b,0,.9,Math.PI);SS(lv,b.ox,b.oz,2,.9,b.r)}
  const BK=['red','green','trunk','por','met'];
  function shelf(lv,x,y,len,r){const b=GP(lv,x,y,r);b.b('wood',-.2,1.1,0,.05,2.2,len);[-1,1].forEach(s=>b.b('wood',0,1.1,s*len/2,.45,2.2,.05));
    for(let i=0;i<4;i++){b.b('wood',0,.15+i*.65,0,.45,.04,len);if(i<3)for(let k=0;k<len*2;k++){const h=.2+sr()*.28;b.b(BK[(sr()*5)|0],0,.17+i*.65+h/2,-len/2+.25+k*.5,.28,h,.1+sr()*.12)}}SS(lv,b.ox,b.oz,.5,len,b.r)}
  function cab(lv,x,y,w,d,r,m){const b=GP(lv,x,y,r);b.b(m||'met',0,.9,0,w,1.8,d);b.b('iron',0,.9,d/2+.01,w*.96,1.7,.03);b.b('por',w*.3,1,d/2+.03,.05,.3,.04);SS(lv,b.ox,b.oz,w,d,b.r)}
  function sink(lv,x,y,r){const b=GP(lv,x,y,r);b.b('por',0,.85,0,.7,.1,.5);b.b('por',0,.4,-.05,.12,.8,.12);b.b('met',0,1.1,-.2,.06,.25,.06);b.b('glass',0,1.6,-.27,.55,.7,.03)}
  function wc(lv,x,y,r){const b=GP(lv,x,y,r);b.b('por',0,.2,.1,.4,.4,.55);b.b('por',0,.6,-.28,.38,.6,.2)}
  function iv(lv,x,y){const b=GP(lv,x,y,0);b.b('met',0,.9,0,.04,1.8,.04);b.b('met',0,1.8,0,.6,.04,.04);b.b('glass',.25,1.6,0,.12,.25,.06);b.b('met',0,.05,0,.5,.05,.5)}
  function gur(lv,x,y,r,sh){const b=GP(lv,x,y,r);b.b('met',0,.85,0,.7,.06,2);[-.3,.3].forEach(a=>[-.8,.8].forEach(d=>{b.b('met',a,.4,d,.05,.8,.05);b.b('iron',a,.05,d,.12,.1,.12)}));if(sh)b.b('por',0,.98,.1,.62,.18,1.6);SS(lv,b.ox,b.oz,.8,2,b.r)}
  function wch(lv,x,y,r){const b=GP(lv,x,y,r);b.b('wood',0,.5,0,.5,.06,.5);b.b('wood',0,.85,-.24,.5,.7,.05);[-.33,.33].forEach(a=>{const e=b.sub(a,0,0);D('t',e.ox,lv.y0+.3,e.oz,.05,.6,.6,0x1a1c1f,b.r)})}
  const LAMPS=[]; // lâmpadas do mapa: o pool de PointLights usa as mais próximas do jogador
  // iluminação desigual: zonas inteiras no escuro, corredor piscando, andar de cima quase apagado
  function zoneMode(lv,px,py,rr){if(lv.fy>1)return rr<.55?'dead':rr<.78?'bad':'on';
    if(px<330)return rr<.85?'dead':'bad';if(py>=425&&py<=485)return rr<.15?'dead':rr<.7?'bad':'on';if(py>=485&&py<=685&&px>330)return rr<.5?'dead':rr<.6?'bad':'on';
    return rr<.3?'dead':rr<.42?'bad':'on'}
  function lamp(lv,px,py,dead,on){const x=XW(px),z=ZW(py),top=lv.y1,bulb=top-1.1;D('s',x,top-.45,z,.02,.9,.02,0x1a1c1f);D('c',x,top-1.0,z,.7,.3,.7,0x1a1c1f);
    const rr=((Math.imul(Math.round(px)+7,73856093)^Math.imul(Math.round(py)+13,19349663)^Math.imul(lv.fy*10+3,83492791))>>>0)/4294967296,mode=on?'on':dead?'dead':zoneMode(lv,px,py,rr);
    D(mode==='dead'?'m':'l',x,bulb,z,.24,.2,.24,mode==='dead'?0x2a2620:0xfff2d6);LAMPS.push({x,y:bulb-.15,z,mode,ph:rr*50,keep:!!on})}
  function rug(lv,x,y,w,d,c,r){FC(lv,x,y,w,.02,d,c,.011,r||0,'f')}
  function barrel(x,y){D('c',XW(x),L0.y0+.45,ZW(y),.7,.9,.7,0x4a3524);SOL(L0,XW(x)-.35,XW(x)+.35,ZW(y)-.35,ZW(y)+.35)}
  function clock(lv,x,y){F(lv,x,y,.7,.7,.06,'por',2.15);F(lv,x,y,.05,.3,.03,'iron',2.4)}
  const FS=(lv,px,py,w,h,d,m,y0,ry)=>{F(lv,px,py,w,h,d,m,y0,ry);if(h>.5&&!y0)SS(lv,XW(px),ZW(py),w,d,ry||0)}; // caixa com colisão (móveis grandes)
  // ---------- mobiliário do térreo ----------
  const MB=[[620,80],[680,80],[855,80],[918,80],[620,205],[680,205],[855,205],[918,205]];
  MB.forEach(p=>{bed(L0,...p);bed(L1,...p)});[550,985].forEach(x=>{bed(L0,x,150,1.57);bed(L1,x,150,1.57)});
  [200,277,355,447].forEach(x=>bed(L0,x,285,0));FS(L0,100,325,1.2,2,2.4,'met');
  {D('c',XW(1290),L0.y0+.375,ZW(345),2.4,.75,2.4,0x4a3524);SOL(L0,XW(1290)-1.2,XW(1290)+1.2,ZW(345)-1.2,ZW(345)+1.2);
   for(let i=0;i<6;i++){const a=i*1.047;F(L0,1290+Math.cos(a)*36,345+Math.sin(a)*36,.45,.5,.45,'wood')}}
  FS(L0,1105,290,2.2,.8,1,'wood');FS(L0,1150,390,1.2,1.8,.6,'met');FS(L0,1440,320,1,.8,3.2,'por');FS(L0,1420,260,.5,1.8,2,'met');
  FS(L0,120,545,2.2,.8,1,'wood');FS(L0,125,630,1.8,.5,.6,'wood');FS(L0,265,560,.6,1.9,3,'met');bed(L0,200,640,0);
  shelf(L0,352,570,6,0);shelf(L0,568,550,5,Math.PI);FS(L0,465,650,4,1,.9,'wood');F(L0,465,650,4.2,.06,1.1,'wood',1);chairAt(L0,465,674,Math.PI);clock(L0,410,489);
  FS(L0,1000,550,.9,.9,2.1,'green');FS(L0,1150,505,3,1.4,.5,'met');FS(L0,1140,625,1,1,.8,'por');
  FS(L0,1360,625,.9,.9,2.4,'met');FS(L0,1250,570,.6,1.9,6,'met');FS(L0,1470,520,1.2,1,3,'met');
  for(let i=0;i<14;i++)F(L0,70+sr()*150,710+sr()*125,.7+sr()*.5,.5+sr()*.7,.7+sr()*.5,'wood',0,sr()*3); // caixotes do depósito
  [320,355,390].forEach(x=>{FS(L0,x,830,.8,.9,.8,'por');D('c',XW(x),L0.y0+.5,ZW(830)+.43,.5,.1,.5,0x1a1c1f)});
  FS(L0,770,415,4.4,1.1,.8,'wood');FS(L0,718,400,.8,1.1,2,'wood');FS(L0,822,400,.8,1.1,2,'wood');
  FS(L0,612,560,.9,.8,2.6,'red');FS(L0,926,570,.9,.8,2.6,'red');FS(L0,680,380,1,.8,1,'red');FS(L0,850,385,1,.8,1,'red');
  [[610,515],[610,650],[925,515],[925,650]].forEach(p=>plant(L0,...p));
  [[1400,708,0],[1455,708,0],[1400,812,Math.PI],[1455,812,Math.PI]].forEach(p=>wc(L0,p[0],p[1],p[2]));[710,810].forEach(y=>F(L0,1428,y,.05,1.8,1.8,'met',.2));sink(L0,1480,770,-1.57);
  for(let i=0;i<70;i++){const h=i<30;FC(L0,h?60+sr()*1400:520+sr()*480,h?432+sr()*48:300+sr()*380,.15+sr()*.4,.05+sr()*.15,.15+sr()*.4,W8[(sr()*8)|0],0,sr()*3,'f')} // entulho
  // detalhes do térreo
  iv(L0,650,125);iv(L0,885,125);iv(L0,650,250);wch(L0,770,238,.3);desk(L0,770,150,0);sink(L0,520,278,Math.PI);sink(L0,1012,278,Math.PI);clock(L0,700,293.5);
  iv(L0,240,320);iv(L0,420,320);desk(L0,340,395,Math.PI);sink(L0,60,405,Math.PI);cab(L0,470,330,2,.6,-1.57,'wood');
  rug(L0,1290,345,6.5,6.5,0x4a3a3a);shelf(L0,1184,330,4,0);chairAt(L0,1290,292,0);chairAt(L0,1105,312,Math.PI);shelf(L0,1020,330,4,0);
  [-1,1].forEach(s=>[300,340].forEach(y=>chairAt(L0,1440+s*17,y,-s*1.57)));
  chairAt(L0,120,568,Math.PI);sink(L0,150,672,Math.PI);iv(L0,215,625);wch(L0,95,640,.5);cab(L0,55,540,2.2,.6,1.57,'wood');
  iv(L0,975,545);gur(L0,1085,645,1.5);chairAt(L0,1060,560,1.57);
  gur(L0,1290,540,1.57,1);FS(L0,1405,590,.6,.85,.4,'met');sink(L0,1480,660,-1.57);
  [[80,740],[100,830],[210,790]].forEach(p=>barrel(...p));shelf(L0,52,780,5,0);bed(L0,205,725,1.57);
  F(L0,270,725,.8,.5,.6,'wood',0,.3);F(L0,270,725,.7,.12,.5,'por',.5,.3);FS(L0,425,725,1.8,.9,.9,'wood');F(L0,425,725,2,.05,1.1,'por',.9);sink(L0,450,815,-1.57);
  rug(L0,770,555,8,6.5,0x5a2a2a);[[715,645],[825,645]].forEach(p=>{FS(L0,p[0],p[1],2.6,.45,.5,'wood');F(L0,p[0],p[1]+4,2.6,.5,.08,'wood',.45)});chairAt(L0,770,395,0);
  for(let i=0;i<8;i++)chairAt(L0,60+sr()*1400,435+sr()*45,sr()*6.28);
  // ---------- 1º pavimento ----------
  row(45,500,235,425,5,425,265,0);row(1010,1490,235,425,5,425,265,0);row(45,590,485,685,6,485,650,Math.PI);row(945,1490,485,685,6,485,650,Math.PI);
  FS(L1,770,540,8,.8,1.2,'wood');for(let i=0;i<4;i++){chairAt(L1,720+i*28,515,0);chairAt(L1,720+i*28,565,Math.PI)}shelf(L1,602,520,8,0);shelf(L1,934,520,8,Math.PI);shelf(L1,512,400,5,0);shelf(L1,998,400,5,Math.PI);rug(L1,770,540,10,5,0x4a2f2f);plant(L1,545,665);plant(L1,990,665);
  // varanda sobre o pórtico (laje de pedra caminhável: MAP.groundAt) com guarda-corpo
  F(L1,770,772,18.2,.3,9.9,'slab',-.3);F(L1,770,858,18.2,.15,.15,'por',.95);F(L1,610,772,.15,.15,9.9,'por',.95);F(L1,930,772,.15,.15,9.9,'por',.95);
  for(let i=0;i<13;i++)F(L1,610+i*26.7,858,.14,1,.14,'por');
  SOL(L1,XW(610),XW(930),ZW(858)-.1,ZW(858)+.1);SOL(L1,XW(610)-.1,XW(610)+.1,ZW(685),ZW(860));SOL(L1,XW(930)-.1,XW(930)+.1,ZW(685),ZW(860));
  // ---------- pórtico de entrada ----------
  [660,735,805,880].forEach(x=>{D('c',XW(x),(.1+3.3)/2-.15,ZW(850),.9,3.0,.9,0xd0cec5);F(L0,x,850,1.2,.3,1.2,'por');F(L0,x,850,1.2,.3,1.2,'por',3.0);SS(L0,XW(x),ZW(850),.9,.9,0)});
  // ---------- luminárias (a luz real vem do pool; ver abaixo) ----------
  [[620,380],[920,380],[770,320],[770,600],[200,455],[420,455],[1100,455],[1330,455],[770,60],[770,220],[270,330],[1290,300],[1000,550],[1360,625],[770,560],[300,455],[1240,455],[770,160],[160,605],[450,600],[1060,600],[1350,610],[170,780],[340,780],[1280,780],[1430,770],[770,740]].forEach(p=>lamp(L0,p[0],p[1]));
  [[640,330],[900,330],[770,620],[770,520],[270,330],[1250,330],[320,585],[1215,585],[300,455],[1240,455],[770,150],[770,780]].forEach(p=>lamp(L1,p[0],p[1]));
  for(let i=0;i<5;i++){lamp(L1,45+(i+.5)*91,330);lamp(L1,1010+(i+.5)*96,330)}for(let i=0;i<6;i++){lamp(L1,45+(i+.5)*90.8,585);lamp(L1,945+(i+.5)*90.8,585)}
  // ---------- revisão: zonas livres (escadas, poço do elevador, varrimento das portas) e estruturas de circulação vertical ----------
  const STAIRS=[[1277,1],[333,-1]]; // [x da base (px), sentido]: a ponta alta encosta na parede do fundo; // px x da base de cada escada (sobem para +x, 19 degraus de 4,9 px); py 742..798
  const SH=[1080,742,1140,798]; // poço do elevador (px)
  const ZN=[];const zr=(x0,y0,x1,y1,lv)=>ZN.push({x0:Math.min(XW(x0),XW(x1)),x1:Math.max(XW(x0),XW(x1)),z0:Math.min(ZW(y0),ZW(y1)),z1:Math.max(ZW(y0),ZW(y1)),lv});
  STAIRS.forEach(([xl,dr])=>zr(Math.min(xl,xl+dr*95)-6,788,Math.max(xl,xl+dr*95)+6,852,L0));zr(SH[0]-6,SH[1]-4,SH[2]+30,SH[3]+4,L0);zr(SH[0]-6,SH[1]-4,SH[2]+30,SH[3]+4,L1);
  SNT.leaves.forEach(l=>{const lv=l.sol.fy>1?L1:L0,r=Math.max(l.sol.maxX-l.sol.minX,l.sol.maxZ-l.sol.minZ)+.3;ZN.push({x0:l.cx-r,x1:l.cx+r,z0:l.cz-r,z1:l.cz+r,lv})});
  const inZ=(x,z,y)=>ZN.some(q=>x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1&&y>q.lv.y0-.05&&y<q.lv.y0+1.95);
  for(const k of ['m','s','c','t','g','w'])if(DEC[k])DEC[k]=DEC[k].filter(b=>!inZ(b[0],b[2],b[1]));
  const leafSol=new Set(SNT.leaves.map(l=>l.sol));
  for(let i=solids.length-1;i>=0;i--){const q=solids[i];if(leafSol.has(q)||q.fy===undefined)continue;const lv=q.fy>1?L1:L0;if(inZ((q.minX+q.maxX)/2,(q.minZ+q.maxZ)/2,lv.y0+.5))solids.splice(i,1)}
  // escadas (degraus de 0,19 m: MAP.groundAt usa a mesma geometria), corrimãos e placas
  const railM=new THREE.MeshStandardMaterial({color:0x2a2d30,roughness:.5,metalness:.6});
  STAIRS.forEach(([sx,dr])=>{for(let i=0;i<19;i++){const x=sx+dr*(i*4.9+2.45),h=Math.min(3.4,.19*(i+1));
      FC(L0,x,820,.3,h,3.2,i%2?0xa88a64:0x9a7c58,0,0,'m');
      if(i%2===0)D('s',XW(x),L0.y0+h+.47,ZW(794),.05,.94,.05,0x2a2d30,0)}
    // corrimão inclinado só no lado aberto (norte); o lado sul encosta na parede da fachada
    const x0=XW(sx+dr*2.45),x1=XW(sx+dr*(18*4.9+2.45)),y0=L0.y0+.19+.94,y1=L0.y0+3.4+.94,len=Math.hypot(x1-x0,y1-y0),rl=new THREE.Mesh(new THREE.BoxGeometry(len,.05,.06),railM);
    rl.position.set((x0+x1)/2,(y0+y1)/2,ZW(794));rl.rotation.z=Math.atan2(y1-y0,x1-x0);scene.add(rl);hitMeshes.push(rl);
    lamp(L0,sx+dr*10,770,0,1);lamp(L0,sx+dr*60,780,0,1);lamp(L1,sx+dr*112,770,0,1);
    sign('ESCADA ▲\n2º ANDAR',XW(sx+dr*50),L0.y0+2.45,ZW(685)+.17,0,2.4,1,'#1d3a2a','#e6e2c8')});
  // elevador: cabine móvel (G dentro dela envia, G no botão chama), portinholas de poço que fecham quando a cabine não está no andar
  const EL={y:0,to:0},ecx=XW((SH[0]+SH[2])/2),ecz=ZW((SH[1]+SH[3])/2),gx=XW(SH[2]),gz0=ZW(SH[1]),gz1=ZW(SH[3]);
  const cabM=new THREE.MeshStandardMaterial({color:0x8a9096,roughness:.55,metalness:.5}),litM=new THREE.MeshBasicMaterial({color:0xfff2d6}),btnM=new THREE.MeshBasicMaterial({color:0xffb347});
  const ecab=new THREE.Group();scene.add(ecab);ecab.position.set(ecx,L0.y0,ecz);
  const ecb=(w,h,d,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m||cabM);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;ecab.add(q);return q};
  ecb(3.1,.08,2.9,0,-.04,0);ecb(.06,2.4,2.9,-1.55,1.2,0);ecb(3.1,2.4,.06,0,1.2,-1.45);ecb(3.1,2.4,.06,0,1.2,1.45);ecb(3.1,.06,2.9,0,2.43,0);ecb(.8,.02,.8,0,2.39,0,litM);ecb(.04,.3,.2,-1.52,1.1,.5,btnM);
  const cl=new THREE.PointLight(0xffe6b8,.9,6);cl.position.set(0,2.0,0);ecab.add(cl);
  const latM=new THREE.MeshStandardMaterial({color:0x3b3f43,roughness:.45,metalness:.7});
  const mkLat=()=>{const g=new THREE.Group(),W=Math.abs(gz1-gz0),H=2.2,nc=8,c=W/nc,nr=Math.round(H/c),cr=H/nr,dg=Math.hypot(c,cr),ang=Math.atan2(cr,c),im=new THREE.InstancedMesh(new THREE.BoxGeometry(.04,.035,dg),latM,nc*nr*2),m4=new THREE.Matrix4(),q=new THREE.Quaternion();let n=0;
    for(let i=0;i<nc;i++)for(let j=0;j<nr;j++)[1,-1].forEach(sg=>{q.setFromEuler(new THREE.Euler(-sg*ang,0,0));m4.compose(new THREE.Vector3(0,(j+.5)*cr,(i+.5)*c),q,new THREE.Vector3(1,1,1));im.setMatrixAt(n++,m4)});
    g.add(im);[0,H].forEach(y=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.08,.06,W),latM);r.position.set(0,y,W/2);g.add(r)});[0,W].forEach(z=>{const r=new THREE.Mesh(new THREE.BoxGeometry(.08,H,.06),latM);r.position.set(0,H/2,z);g.add(r)});
    return g};
  const mkGate=lv=>{const g=mkLat();g.position.set(gx,lv.y0,Math.min(gz0,gz1));scene.add(g);
    const sol={minX:gx-.12,maxX:gx+.12,minZ:Math.min(gz0,gz1),maxZ:Math.max(gz0,gz1),fy:lv.fy};solids.push(sol);return{g,sol,lv}};
  const GT=[mkGate(L0),mkGate(L1)],CG=mkLat();CG.position.set(gx-ecx-.07,0,Math.min(gz0,gz1)-ecz);ecab.add(CG);
  [L0,L1].forEach(lv=>{D('s',XW(1152),lv.y0+.55,ZW(730),.12,1.1,.12,0x2a2d30,0);D('l',XW(1152),lv.y0+1.12,ZW(730),.08,.1,.08,0xffb347,0)});
  lamp(L0,1165,770,0,1);lamp(L1,1165,770,0,1);
  sign('ELEVADOR ▲▼',XW(1135),L0.y0+2.45,ZW(685)+.17,0,2.4,.9,'#1d3a2a','#e6e2c8');
  const SG=(t,px,py,ry,dx,dz)=>sign(t,XW(px)+dx,L0.y0+2.5,ZW(py)+dz,ry,2.6,1.1,'#1d3a2a','#e6e2c8');
  SG('ESCADA ▲\nELEVADOR',1200,485,Math.PI,0,-.2);SG('◄ ESCADA',230,485,Math.PI,0,-.2);SG('ELEVADOR\nENTRADA',1075,700,-Math.PI/2,-.35,0);SG('ESCADA\nENTRADA',460,700,Math.PI/2,.35,0);
  // sequência: grades fecham -> cabine anda -> chega -> grades abrem
  EL.door=0;EL.st='idle';
  onFrame(dt=>{
    if(EL.st==='closing'){EL.door=Math.min(1,EL.door+dt*1.2);if(EL.door>=1)EL.st='moving'}
    else if(EL.st==='moving'){const d=EL.to-EL.y,st=1.4*dt;if(Math.abs(d)<=st){EL.y=EL.to;EL.st='opening'}else EL.y+=Math.sign(d)*st}
    else if(EL.st==='opening'){EL.door=Math.max(0,EL.door-dt*1.2);if(EL.door<=0)EL.st='idle'}
    ecab.position.y=L0.y0+EL.y;const dsc=.08+.92*EL.door;CG.scale.z=dsc;
    GT.forEach((o,i)=>{const here=Math.abs(EL.y-(i?3.4:0))<.12,sc=here?dsc:1;o.g.scale.z=sc;o.sol.fy=sc<.5?99:o.lv.fy})});
  SNT.use=()=>{if(EL.st!=='idle')return true;const px=P.pos.x/K+768,py=(P.pos.z-CZ)/K+512;let to=null;
    if(px>=SH[0]+2&&px<=SH[2]-2&&py>=SH[1]+2&&py<=SH[3]-2&&Math.abs(P.y-EL.y)<.9)to=EL.y>1.7?0:3.4;
    else if(Math.hypot(px-1152,py-730)*K<1.6){if(Math.abs(P.y)<1)to=0;else if(Math.abs(P.y-3.4)<1)to=3.4}
    if(to===null)return false;if(Math.abs(to-EL.y)>.05){EL.to=to;EL.st='closing'}return true};
  // ---------- fachada: cornija, hera, telhados, frontão, letreiro ----------
  const LR={y0:6.8},LG={y0:0};
  [L0,L1].forEach(lv=>{OUT.forEach((p,i)=>{const q=OUT[(i+1)%12],hz=p[1]==q[1],l=Math.abs(hz?q[0]-p[0]:q[1]-p[1])*K+.9;
    D('m',XW((p[0]+q[0])/2),lv.y1-.12,ZW((p[1]+q[1])/2),hz?l:.9,.24,hz?.9:l,0x9d9a8e,0)});
    }); // (sem trepadeiras)
  const slateM=new THREE.MeshStandardMaterial({color:0x3a3f46,roughness:.95,flatShading:true});
  function roofM(x1,y1,x2,y2,p,ax,nd){const w=(ax?y2-y1:x2-x1)*K+1.4,l=(ax?x2-x1:y2-y1)*K+1.4;
    const g=new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,p)]),{depth:l,bevelEnabled:false});g.translate(0,0,-l/2);
    const o=new THREE.Mesh(g,slateM);o.position.set(XW((x1+x2)/2),6.8,ZW((y1+y2)/2));if(ax)o.rotation.y=Math.PI/2;o.receiveShadow=true;scene.add(o);hitMeshes.push(o);
    for(let i=0;i<(nd||0);i++){const px=x1+(i+.5)*(x2-x1)/nd,zy=(y1+y2)/2+(y2-y1)/4,hy=p/2;F(LR,px,zy,1.8,1.7,1.7,'stone',hy-.3);F(LR,px,zy+15,.9,.9,.06,'iron',hy+.2)}}
  roofM(495,15,1040,290,4,1);roofM(460,290,1075,685,4.6,1);roofM(45,235,500,485,3.6,1,4);roofM(1010,235,1490,485,3.6,1,4);roofM(45,485,460,855,4,0);roofM(1075,485,1490,855,4,0);
  F(LR,560,330,1.6,.25,1.6,'slab',5.5);F(LR,980,330,1.6,.25,1.6,'slab',5.5);F(LR,560,330,1.2,5,1.2,'stone',.5);F(LR,980,330,1.2,5,1.2,'stone',.5);
  {const pd=new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-9.4,0),new THREE.Vector2(9.4,0),new THREE.Vector2(0,3.4)]),{depth:.9,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:0xa8a396,roughness:.95,flatShading:true}));
   pd.position.set(XW(770),6.8,ZW(685)-.35);pd.castShadow=false;scene.add(pd);hitMeshes.push(pd);
   sign('SANATÓRIO\nBLACKRIDGE',XW(770),6.8+.95,ZW(685)+.57,0,5.6,1.5,'#b5ae9b','#2a2723');
   F(LR,770,697,.2,1.3,.14,'slab',1.8);F(LR,770,697,.9,.2,.14,'slab',2.5)}
  // ---------- entorno: cascalho, poças, cerca com portão, placa, postes, árvores mortas, arbustos, floresta ----------
  const EZ=m=>CZ+m;
  {const gm=new THREE.Mesh(new THREE.PlaneGeometry(10,24),new THREE.MeshStandardMaterial({color:0x4a463d,roughness:1}));gm.rotation.x=-Math.PI/2;gm.position.set(0,.03,EZ(34.27));gm.receiveShadow=true;scene.add(gm);
   const wm=new THREE.MeshStandardMaterial({color:0x2b3b47,roughness:.1,metalness:.3});
   [[-2,29],[3,36],[-3.5,41],[1.5,25]].forEach(([x,z],i)=>{const p=new THREE.Mesh(new THREE.CircleGeometry(1.2+i*.3,10),wm);p.rotation.x=-Math.PI/2;p.position.set(x,.04,EZ(z));p.scale.x=1.6;scene.add(p)})}
  const fz=33,fe=52,BZ=-152; // cerca frontal até x=±52; laterais em x=±52 e fundo em z=BZ (mundo)
  const FM=0x8f8a7d,FI=0x1a1c1f,PIL=(x,z)=>{D('m',x,1.8,z,1.3,3.6,1.3,0x9c978a,0);D('m',x,4.1,z,.9,.9,.9,0x9c978a,.4);solids.push({minX:x-.65,maxX:x+.65,minZ:z-.65,maxZ:z+.65})};
  const RUN=(x0,z0,x1,z1)=>{const hz=z0===z1,lo=Math.min(hz?x0:z0,hz?x1:z1),hi=Math.max(hz?x0:z0,hz?x1:z1),f=hz?z0:x0;
    for(let u=lo;u<hi-.01;u+=18){const e=Math.min(hi,u+18),m=(u+e)/2,l=e-u;
      if(hz){D('m',m,.55,f,l,1.1,.6,FM,0);D('s',m,3.25,f,l,.1,.1,FI,0);D('s',m,1.3,f,l,.1,.1,FI,0)}else{D('m',f,.55,m,.6,1.1,l,FM,0);D('s',f,3.25,m,.1,.1,l,FI,0);D('s',f,1.3,m,.1,.1,l,FI,0)}}
    for(let u=lo;u<hi;u+=.4){if(hz)D('s',u,2.2,f,.05,2.2,.05,FI,0);else D('s',f,2.2,u,.05,2.2,.05,FI,0)}
    if(hz)solids.push({minX:lo,maxX:hi,minZ:f-.3,maxZ:f+.3});else solids.push({minX:f-.3,maxX:f+.3,minZ:lo,maxZ:hi})};
  [-1,1].forEach(s=>{RUN(s*4.9,EZ(fz),s*fe,EZ(fz));PIL(s*4.4,EZ(fz));
    const gl=G3(LG,s*3.75,EZ(fz),0);gl.b('iron',-s*1.875,2.7,0,3.75,.1,.1);gl.b('iron',-s*1.875,.6,0,3.75,.1,.1);gl.b('iron',-s*1.875,3.3,0,3.75,.1,.1);for(let u=.2;u<3.75;u+=.4)gl.b('iron',-s*u,1.85,0,.05,2.5,.05)}); // folhas do portão: FECHADO
  solids.push({minX:-3.75,maxX:3.75,minZ:EZ(fz)-.15,maxZ:EZ(fz)+.15}); // portão fechado: ninguém sai
  RUN(-fe,EZ(fz),-fe,BZ);RUN(fe,EZ(fz),fe,BZ);RUN(-fe,BZ,fe,BZ);
  [[-fe,EZ(fz)],[fe,EZ(fz)],[-fe,BZ],[fe,BZ],[-fe,(EZ(fz)+BZ)/2],[fe,(EZ(fz)+BZ)/2],[0,BZ],[-26,BZ],[26,BZ]].forEach(p=>PIL(p[0],p[1]));
  D('m',11.4,1.2,EZ(31.5),.18,2.4,.18,0x4a3524,0);D('m',15.6,1.2,EZ(31.5),.18,2.4,.18,0x4a3524,0);D('m',13.5,2.6,EZ(31.5),4.8,2.4,.1,0x4a3524,0);
  sign('SANATÓRIO\nBLACKRIDGE',13.5,2.6,EZ(31.57),0,4.6,2.2,'#b9b19c','#26231f');
  [-1,1].forEach((s,i)=>{D('s',s*7.5,1.6,EZ(29),.12,3.2,.12,0x1a1c1f,0);D('l',s*7.5,3.3,EZ(29),.3,.3,.3,0xfff2d6,0);LAMPS.push({x:s*7.5,y:3.3,z:EZ(29),mode:i?'bad':'on',ph:i*9})});
  D('l',XW(770),2.6,ZW(730),.3,.3,.3,0xffc27a,0);LAMPS.push({x:XW(770),y:2.6,z:ZW(730),mode:'on',ph:3}); // lanterna do pórtico
  for(let i=0;i<34;i++){const s=sr()<.5?-1:1,sz=.8+sr()*1.2;D('f',s*(9+sr()*30),.3,EZ(26+sr()*7),sz,.7*sz,sz,i%3?0x1d3125:0x587563,sr()*3)}
  const trunkM=new THREE.MeshStandardMaterial({color:0x3a2c20,roughness:1,flatShading:true}),UBx=new THREE.BoxGeometry(1,1,1);
  function dead(x,z,s){const d=new THREE.Group();d.position.set(x,0,EZ(z));d.scale.setScalar(s);
    const br=(a0,b0,c0,l,rz,ry,w)=>{const dx=-Math.sin(rz)*Math.cos(ry),dy=Math.cos(rz),dz=Math.sin(rz)*Math.sin(ry),o=new THREE.Mesh(UBx,trunkM);o.scale.set(w,l,w);o.position.set(a0+dx*l/2,b0+dy*l/2,c0+dz*l/2);o.rotation.set(0,ry,rz);d.add(o);return[a0+dx*l,b0+dy*l,c0+dz*l]};
    br(0,0,0,7,.08,1,.5);for(let i=0;i<18;i++){const e=br(0,2+sr()*5,0,2+sr()*3,.6+sr()*.7,sr()*6.28,.16);if(sr()<.7)br(e[0],e[1],e[2],1.5+sr()*2,.4+sr()*.9,sr()*6.28,.09)}
    scene.add(d);solids.push({minX:x-.5*s,maxX:x+.5*s,minZ:EZ(z)-.5*s,maxZ:EZ(z)+.5*s})}
  dead(-27,31,1.4);dead(33,36,1.1);
  {const LEAF=[0x2d5a2b,0x34662f,0x264d27,0x3a6b30,0x1f4426,0x426f33],WOOD2=[0x4b3626,0x5a4331,0x3f2e21],pk=a=>a[Math.floor(sr()*a.length)];
   const tree=(x,z)=>{const sc=.85+sr()*.7,ry=sr()*Math.PI,lc=pk(LEAF),wc=pk(WOOD2);
     if(sr()<.6){const th=2.4*sc;D('w',x,th/2,z,.4*sc,th,.4*sc,wc,ry);[[2.3,3.2,1.5],[3.5,2.4,1.4],[4.6,1.6,1.3],[5.5,.8,1.0]].forEach((q,i)=>D('f',x,q[0]*sc,z,q[1]*sc,q[2]*sc,q[1]*sc,lc,ry+i*.45))}
     else{const th=2.2*sc;D('w',x,th/2,z,.45*sc,th,.45*sc,wc,ry);D('f',x,3.3*sc,z,3.2*sc,2.6*sc,3.2*sc,lc,ry);D('f',x+.3*sc,4.9*sc,z-.2*sc,2.2*sc,1.8*sc,2.2*sc,pk(LEAF),ry+.6);D('f',x-.9*sc,3.8*sc,z+.7*sc,1.6*sc,1.5*sc,1.6*sc,pk(LEAF),ry+1.1)}
     solids.push({minX:x-.3,maxX:x+.3,minZ:z-.3,maxZ:z+.3})};
   for(let i=0;i<150;i++){const a=sr()*6.283,d=48+sr()*95,x=Math.cos(a)*d*1.1,z=Math.sin(a)*d;if((Math.abs(x)<50&&z>-38&&z<42)||(Math.abs(x)<24&&z>0))continue;tree(x,EZ(z))}}
  // ---------- clima de terror: luz de emergência, sangue e mensagens nas paredes, sons e quedas de energia ----------
  let BLK=1; // fator global das luzes (queda de energia)
  function redLamp(lv,px,py){const x=XW(px),z=ZW(py),top=lv.y1;D('c',x,top-.3,z,.35,.2,.35,0x1a1c1f);D('l',x,top-.5,z,.18,.14,.18,0xff2a1a);LAMPS.push({x,y:top-.6,z,mode:'pulse',ph:px*.37,col:0xff3322,keep:true})}
  [[770,455],[1200,470],[230,470],[1160,745],[770,330]].forEach(p=>redLamp(L0,p[0],p[1]));STAIRS.forEach(([xl,dr])=>redLamp(L0,xl+dr*30,775));
  const DKM={};const dkc=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
  const dkMat=c=>{const t=texQ(new THREE.CanvasTexture(c));return new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.5,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
  const rnd=(a,b)=>a+sr()*(b-a),bl=a=>'rgba('+(70+(sr()*40|0))+','+(6+(sr()*8|0))+','+(8+(sr()*8|0))+','+a+')';
  function dkSplat(g,w,h){const cx=w/2,cy=h*.35;for(let i=0;i<16;i++){g.fillStyle=bl(rnd(.55,.9));g.beginPath();g.arc(cx+rnd(-w*.22,w*.22),cy+rnd(-h*.12,h*.12),rnd(6,w*.1),0,7);g.fill()}
    for(let i=0;i<22;i++){g.fillStyle=bl(rnd(.5,.9));g.beginPath();g.arc(cx+rnd(-w*.45,w*.45),cy+rnd(-h*.3,h*.3),rnd(1.5,5),0,7);g.fill()}
    for(let k=0;k<6;k++){const x=cx+rnd(-w*.2,w*.2),y0=cy+rnd(0,h*.1),y1=rnd(h*.5,h*.95);g.strokeStyle=bl(.85);g.lineWidth=rnd(3,7);g.lineCap='round';g.beginPath();g.moveTo(x,y0);g.lineTo(x+rnd(-3,3),y1);g.stroke()}}
  function dkHand(g,w,h,m){g.save();if(m){g.translate(w,0);g.scale(-1,1)}g.fillStyle=bl(.88);g.beginPath();g.ellipse(w*.5,h*.66,w*.2,h*.19,.05,0,7);g.fill();
    [[-.17,.1,-.22],[-.06,.04,-.07],[.06,.03,.06],[.17,.09,.2]].forEach(([dx,dy,r],i)=>{g.save();g.translate(w*(.5+dx),h*(.52+dy));g.rotate(r);g.fillRect(-w*.04,-h*(.3+(i==1||i==2?.04:0)),w*.08,h*.32);g.beginPath();g.arc(0,-h*(.3+(i==1||i==2?.04:0)),w*.04,0,7);g.fill();g.restore()});
    g.save();g.translate(w*.3,h*.7);g.rotate(-1.0);g.fillRect(-w*.04,-h*.2,w*.08,h*.22);g.restore();
    g.strokeStyle=bl(.6);g.lineWidth=w*.08;g.lineCap='round';g.beginPath();g.moveTo(w*.5,h*.85);g.lineTo(w*.5+rnd(-w*.1,w*.1),h*.99);g.stroke();g.restore()}
  function dkDrag(g,w,h){g.lineCap='round';let y=h/2;for(let x=10;x<w-10;x+=6){y+=rnd(-4,4)*.6+Math.sin(x*.03)*1.5;g.strokeStyle=bl(.45+.4*(1-x/w));g.lineWidth=rnd(h*.18,h*.34)*(1-x/w*.5);g.beginPath();g.moveTo(x,y);g.lineTo(x+7,y+rnd(-2,2));g.stroke()}
    for(let i=0;i<7;i++){g.fillStyle=bl(.7);g.beginPath();g.arc(rnd(w*.6,w),y+rnd(-h*.3,h*.3),rnd(2,6),0,7);g.fill()}}
  function dkPool(g,w,h){const cx=w/2,cy=h/2;for(let i=0;i<22;i++){const a=sr()*6.3,r=rnd(0,w*.3);g.fillStyle=bl(rnd(.5,.85));g.beginPath();g.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.75,rnd(w*.06,w*.17),0,7);g.fill()}
    for(let i=0;i<10;i++){g.fillStyle=bl(.8);g.beginPath();g.arc(cx+rnd(-w*.48,w*.48),cy+rnd(-h*.48,h*.48),rnd(2,6),0,7);g.fill()}}
  function dkMsg(t){return dkc(512,160,(g,w,h)=>{g.save();g.translate(w/2,h*.45);g.rotate(rnd(-.05,.05));let fs=70;g.font='bold '+fs+'px "Courier New",monospace';const ls=t.split('\n');while(g.measureText(ls.reduce((a,b)=>a.length>b.length?a:b)).width>w-40&&fs>20){fs-=4;g.font='bold '+fs+'px "Courier New",monospace'}
      g.textAlign='center';g.textBaseline='middle';ls.forEach((l,i)=>{const y=(i-(ls.length-1)/2)*fs*1.05;g.fillStyle=bl(.92);g.fillText(l,0,y);g.strokeStyle=bl(.6);g.lineWidth=1.5;g.strokeText(l,0,y);
        for(let k=0;k<4;k++){const x=rnd(-w*.35,w*.35);g.strokeStyle=bl(.8);g.lineWidth=rnd(2,4);g.lineCap='round';g.beginPath();g.moveTo(x,y+fs*.35);g.lineTo(x+rnd(-1,1),y+fs*.35+rnd(10,h*.4));g.stroke()}});g.restore()})}
  function dkTally(g,w,h){g.strokeStyle='rgba(40,12,10,.9)';g.lineWidth=5;g.lineCap='round';for(let n=0;n<4;n++){const x0=14+n*w*.24;for(let i=0;i<4;i++){g.beginPath();g.moveTo(x0+i*13,h*.22+rnd(-3,3));g.lineTo(x0+i*13+rnd(-2,2),h*.78);g.stroke()}g.beginPath();g.moveTo(x0-8,h*.7);g.lineTo(x0+58,h*.3);g.stroke()}}
  const T_SPL=[0,1,2].map(()=>dkMat(dkc(256,256,dkSplat))),T_HL=dkMat(dkc(128,160,(g,w,h)=>dkHand(g,w,h,0))),T_HR=dkMat(dkc(128,160,(g,w,h)=>dkHand(g,w,h,1))),T_DR=[0,1].map(()=>dkMat(dkc(512,128,dkDrag))),T_PL=[0,1,2].map(()=>dkMat(dkc(256,256,dkPool))),T_TY=dkMat(dkc(256,96,dkTally));
  const MSG=['ELES AINDA ESTÃO AQUI','NÃO ME DEIXE AQUI','NÃO ABRA\nO QUARTO 7','ELE OUVE TUDO','SOCORRO','ACORDA\nACORDA\nACORDA','ELA SORRI À NOITE','NÃO DURMA','VOLTA PRA CAMA','O DOUTOR VOLTOU','ESTAMOS TODOS\nMORTOS','NINGUÉM SAI'];
  const T_MSG=MSG.map(t=>dkMat(dkMsg(t)));
  const dkPlane=(m,w,h,x,y,z,ry,rx,rz)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);q.position.set(x,y,z);q.rotation.set(rx||0,ry||0,rz||0);q.renderOrder=2;scene.add(q);return q};
  function wallSpot(WL){for(let t=0;t<14;t++){const w=WL[(sr()*WL.length)|0],hz=w[1]==w[3],ops=w[4]||[],lo=Math.min(hz?w[0]:w[1],hz?w[2]:w[3]),hi=Math.max(hz?w[0]:w[1],hz?w[2]:w[3]);if(hi-lo<70)continue;
      const u=rnd(lo+28,hi-28);if(ops.some(o=>Math.abs(o[0]-u)<o[1]/2+16))continue;if(w[0]>=1080&&w[0]<=1140&&w[1]>=742&&w[1]<=798)continue;
      const sd=sr()<.5?-1:1,f=hz?w[1]:w[0];return hz?{x:XW(u),z:ZW(f)+sd*.16,ry:sd>0?0:Math.PI}:{x:XW(f)+sd*.16,z:ZW(u),ry:sd>0?Math.PI/2:-Math.PI/2}}return null}
  [[L0,IT],[L1,WL1]].forEach(([lv,WL])=>{
    for(let i=0;i<14;i++){const p=wallSpot(WL);if(p)dkPlane(T_SPL[i%3],rnd(.9,1.7),rnd(.9,1.7),p.x,lv.y0+rnd(1.1,2.2),p.z,p.ry)}
    for(let i=0;i<9;i++){const p=wallSpot(WL);if(p){const n=1+(sr()*3|0);for(let k=0;k<n;k++)dkPlane(sr()<.5?T_HL:T_HR,.32,.4,p.x+(p.ry%Math.PI==0?k*.35+rnd(-.1,.1):0),lv.y0+rnd(1,1.8)+k*.08,p.z+(p.ry%Math.PI==0?0:k*.35+rnd(-.1,.1)),p.ry)}}
    for(let i=0;i<9;i++){const p=wallSpot(WL);if(p)dkPlane(T_MSG[(sr()*T_MSG.length)|0],rnd(1.5,2.1),rnd(.5,.7),p.x,lv.y0+rnd(1.3,1.9),p.z,p.ry)}
    for(let i=0;i<3;i++){const p=wallSpot(WL);if(p)dkPlane(T_TY,.9,.34,p.x,lv.y0+1.2,p.z,p.ry)}});
  const INB=SPAWN_LIST.filter(p=>{const px=p[0]/K+768,py=(p[1]-CZ)/K+512;return px>70&&px<1470&&py>40&&py<840});
  for(let i=0;i<9;i++){const p=INB[(sr()*INB.length)|0];dkPlane(T_DR[i%2],rnd(2.5,4),rnd(.55,.9),p[0],L0.y0+.012,p[1],0,-Math.PI/2,rnd(0,6.28))}
  for(let i=0;i<10;i++){const p=INB[(sr()*INB.length)|0];dkPlane(T_PL[i%3],rnd(1,2.1),rnd(1,2.1),p[0],L0.y0+.014,p[1],0,-Math.PI/2,rnd(0,6.28))}
  // sons ambientes sintetizados (rangidos, goteiras, portas ao longe, cadeira de rodas, gemidos) + quedas de energia
  function amb(kind,x,z){const A=typeof ac==='function'?ac():null;if(!A||A.state!=='running'||typeof MB==='undefined'||!MB)return;
    const old=SPOS;SPOS=x===undefined?null:{x,z,k:.1};const sp=spat(),a=sp?sp.a:1;
    try{const now=A.currentTime,out=g=>spOut(A,g),env=(g,v,t0,at,d)=>{g.gain.setValueAtTime(0,now+t0);g.gain.linearRampToValueAtTime(v*a,now+t0+at);g.gain.exponentialRampToValueAtTime(.0005,now+t0+d)};
      const osc=(ty,f0,f1,d,t0)=>{const o=A.createOscillator();o.type=ty;o.frequency.setValueAtTime(f0,now+t0);o.frequency.exponentialRampToValueAtTime(f1,now+t0+d);return o};
      const nz=d=>{const b=A.createBuffer(1,A.sampleRate*d|0,A.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;const n=A.createBufferSource();n.buffer=b;return n};
      const bp=(ty,fr,Q)=>{const f=A.createBiquadFilter();f.type=ty;f.frequency.value=fr;f.Q.value=Q||1;return f};
      if(kind==='creak'){const o=osc('sawtooth',140+Math.random()*80,60+Math.random()*30,1.1,0),f=bp('bandpass',420,9),g=A.createGain();o.connect(f);f.connect(g);env(g,.55,0,.15,1.2);out(g);o.start(now);o.stop(now+1.3)}
      else if(kind==='drip'){for(let i=0;i<3;i++){const t0=i*(.35+Math.random()*.4),o=osc('sine',2300,800,.07,t0),g=A.createGain();o.connect(g);env(g,.35,t0,.003,.12);out(g);o.start(now+t0);o.stop(now+t0+.15)}}
      else if(kind==='slam'){for(let i=0;i<2;i++){const t0=i*.28,n=nz(.4),f=bp('lowpass',i?180:300),g=A.createGain(),o=osc('sine',70,30,.3,t0),g2=A.createGain();n.connect(f);f.connect(g);env(g,.9*(i?.4:1),t0,.004,.35);out(g);o.connect(g2);env(g2,.9*(i?.4:1),t0,.004,.3);out(g2);n.start(now+t0);o.start(now+t0);o.stop(now+t0+.4)}}
      else if(kind==='wheel'){for(let i=0;i<4;i++){const t0=i*.33,o=osc('triangle',880,1250,.22,t0),f=bp('bandpass',1100,5),g=A.createGain();o.connect(f);f.connect(g);env(g,.28,t0,.03,.26);out(g);o.start(now+t0);o.stop(now+t0+.3)}}
      else if(kind==='moan'||kind==='cry'){const c=kind==='cry',o=osc('sawtooth',c?430:200,c?320:165,2.4,0),o2=osc('sawtooth',c?436:205,c?325:168,2.4,0),f=bp('bandpass',c?1100:650,c?4:2),g=A.createGain(),lf=A.createOscillator(),lg=A.createGain();lf.frequency.value=c?6.5:4.2;lg.gain.value=c?.5:.25;lf.connect(lg);lg.connect(g.gain);
        o.connect(f);o2.connect(f);f.connect(g);env(g,c?.16:.22,0,.6,2.6);out(g);o.start(now);o2.start(now);lf.start(now);o.stop(now+2.6);o2.stop(now+2.6);lf.stop(now+2.6)}
      else if(kind==='down'){const n=nz(1.4),f=bp('lowpass',900),g=A.createGain(),o=osc('sine',70,28,1.3,0),g2=A.createGain();f.frequency.setValueAtTime(900,now);f.frequency.exponentialRampToValueAtTime(60,now+1.3);n.connect(f);f.connect(g);env(g,.5,0,.02,1.4);out(g);o.connect(g2);env(g2,.7,0,.05,1.4);out(g2);n.start(now);o.start(now);o.stop(now+1.4)}
      else if(kind==='clunk'){const n=nz(.3),f=bp('lowpass',500),g=A.createGain(),o=osc('sine',95,45,.25,0),g2=A.createGain();n.connect(f);f.connect(g);env(g,.8,0,.003,.25);out(g);o.connect(g2);env(g2,.8,0,.003,.3);out(g2);n.start(now);o.start(now);o.stop(now+.35)}
    }catch(e){SNT.err=e.message}finally{SPOS=old}}
  SNT.amb=amb;const AMBT={t:5,bo:60+Math.random()*60,bt:0};
  onFrame(dt=>{if(typeof GS==='undefined'||GS.mode!=='play')return;const cp=camera.position;
    if(AMBT.bt>0){AMBT.bt-=dt;BLK=AMBT.bt>.8?0:(Math.sin(AMBT.bt*45)>0?.6:0);if(AMBT.bt<=0){BLK=1;amb('clunk')}}
    else{AMBT.bo-=dt;if(AMBT.bo<=0){AMBT.bo=70+Math.random()*90;AMBT.bt=2.4+Math.random()*2.2;amb('down')}}
    AMBT.t-=dt;if(AMBT.t>0)return;
    const c=INB.filter(p=>{const d=Math.hypot(p[0]-cp.x,p[1]-cp.z);return d>7&&d<30});if(!c.length){AMBT.t=2;return}
    const p=c[(Math.random()*c.length)|0],r=Math.random(),k=r<.22?'creak':r<.42?'drip':r<.58?'slam':r<.72?'wheel':r<.9?'moan':'cry';
    amb(k,p[0],p[1]);AMBT.t=7+Math.random()*10});
  // ---------- salas temáticas (térreo: eletrochoque, cela acolchoada, capela, sala infantil, arquivo; 1º andar: quartos) ----------
  const clr=(x0,y0,x1,y1,lv)=>{const a=Math.min(XW(x0),XW(x1)),b=Math.max(XW(x0),XW(x1)),c=Math.min(ZW(y0),ZW(y1)),d=Math.max(ZW(y0),ZW(y1));
    for(const k of ['m','s','c','t','g','w','f'])if(DEC[k])DEC[k]=DEC[k].filter(e=>!(e[0]>a&&e[0]<b&&e[2]>c&&e[2]<d&&e[1]>lv.y0-.05&&e[1]<lv.y0+1.95));
    for(let i=solids.length-1;i>=0;i--){const q=solids[i];if(leafSol.has(q)||q.fy===undefined||(q.fy>1)!==(lv.fy>1))continue;const mx=(q.minX+q.maxX)/2,mz=(q.minZ+q.maxZ)/2;if(mx>a&&mx<b&&mz>c&&mz<d)solids.splice(i,1)}};
  const plaque=(t,px,py,ry,dx,dz,lv)=>sign(t,XW(px)+dx,(lv||L0).y0+2.05,ZW(py)+dz,ry,1.2,.36,'#1c1a17','#b9b19c');
  const cable=(lv,x1,y1,x2,y2)=>{const ax=XW(x1),az=ZW(y1),bx=XW(x2),bz=ZW(y2);D('m',(ax+bx)/2,lv.y0+.02,(az+bz)/2,Math.hypot(bx-ax,bz-az),.03,.05,0x15151a,-Math.atan2(bz-az,bx-ax))};
  const T_SCR=dkMat(dkc(256,200,(g,w,h)=>{g.lineCap='round';for(let k=0;k<5;k++){const x0=40+k*34+rnd(-5,5);g.strokeStyle=k%2?'rgba(25,20,18,.8)':bl(.85);g.lineWidth=rnd(3,5);g.beginPath();g.moveTo(x0,18);g.quadraticCurveTo(x0+rnd(-14,14),h*.5,x0+rnd(-10,24),h-18);g.stroke()}}));
  const T_SOOT=dkMat(dkc(256,256,(g,w,h)=>{for(let i=0;i<40;i++){g.fillStyle='rgba(8,6,5,'+rnd(.12,.4)+')';g.beginPath();g.arc(w/2+rnd(-w*.3,w*.3),h*.7+rnd(-h*.2,h*.25)-i*2.5,rnd(10,w*.18),0,7);g.fill()}}));
  const T_DRAW=[0,1,2].map(i=>dkMat(dkc(256,192,(g,w,h)=>{g.fillStyle='#d8d0b8';g.fillRect(0,0,w,h);g.lineCap='round';g.lineWidth=4;const cs=['#b3201a','#2b4fa0','#d8a020','#1a1a1a'];
    g.strokeStyle=cs[i];g.strokeRect(70,90,110,70);g.beginPath();g.moveTo(60,92);g.lineTo(125,40);g.lineTo(190,92);g.stroke();
    for(let k=0;k<3;k++){g.strokeStyle=cs[(i+k+1)%4];const x=40+k*80,y=h*.5;g.beginPath();g.arc(x,y-30,12,0,7);g.moveTo(x,y-18);g.lineTo(x,y+20);g.moveTo(x-18,y-6);g.lineTo(x+18,y-6);g.moveTo(x,y+20);g.lineTo(x-12,y+46);g.moveTo(x,y+20);g.lineTo(x+12,y+46);g.stroke()}
    g.strokeStyle='#111';g.lineWidth=6;g.beginPath();g.moveTo(w*.45,h*.55);g.lineTo(w*.55,h*.85);g.stroke()})));
  const T_KID=['MAMÃE NÃO VOLTOU','BRINCA COMIGO','ELA ESTÁ NO ARMÁRIO'].map(t=>dkMat(dkMsg(t)));
  // R1 · sala de eletrochoque (x45..330, y485..685)
  clr(51,491,324,679,L0);
  FS(L0,170,590,2.3,.8,.95,'met');F(L0,170,590,2.4,.1,1.05,'bed',.8);[-.8,-.1,.6].forEach(d=>F(L0,170+d*17.6,590,.12,.03,1.1,'iron',.91));
  iv(L0,138,565);FS(L0,80,540,.9,1.4,.7,'met');[[.2,0xff3b1f],[0,0x34ff5a],[-.2,0xffd21f]].forEach(([dz,c])=>D('l',XW(80)+.37,L0.y0+1.1,ZW(540)+dz,.04,.06,.06,c));
  cable(L0,92,545,150,572);cable(L0,92,552,182,605);wch(L0,258,548,.3);FS(L0,95,640,1.5,.85,.6,'met');F(L0,90,640,.3,.04,.2,'por',.86,.4);F(L0,100,638,.2,.04,.15,'iron',.86,-.3);cab(L0,55,600,2.2,.6,1.57,'wood');
  dkPlane(T_PL[0],2.6,2.2,XW(170),L0.y0+.015,ZW(590),0,-Math.PI/2,.3);dkPlane(T_DR[0],3.4,.7,XW(215),L0.y0+.016,ZW(625),0,-Math.PI/2,.6);dkPlane(T_SOOT,1.6,1.6,XW(86),L0.y0+1.2,ZW(540)-.4,0);
  plaque('SALA 3\nTERAPIA',262,485,Math.PI,0,-.17);
  // R2 · cela acolchoada (x330..590, y485..685)
  clr(336,491,584,679,L0);
  function pad(hz,fx,u0,u1,gp,off){const L=Math.abs((hz?XW(u1)-XW(u0):ZW(u1)-ZW(u0))),n=Math.floor(L/1.15);for(let i=0;i<n;i++){const up=u0+(i+.5)*(u1-u0)/n;if(gp&&up>gp[0]&&up<gp[1])continue;if(sr()<.18)continue;
      const col=i%2?0x8a8574:0x77725f,uw=hz?XW(up):ZW(up);if(hz)D('m',uw,L0.y0+1.25,ZW(fx)+off,1.1,2.3,.08,col,0);else D('m',XW(fx)+off,L0.y0+1.25,uw,.08,2.3,1.1,col,0)}}
  pad(1,485,336,584,[448,492],.21);pad(1,685,336,584,null,-.21);pad(0,330,491,679,[576,624],.21);pad(0,590,491,679,[576,624],-.21);
  [[0x8a8574,0,1.3],[0x6f6a5c,.4,.8]].forEach(([c,r,w],i)=>FC(L0,440+i*6,585+i*10,w,.08,.55,c,0,r,'m'));FC(L0,455,590,.5,.08,.55,0x8a8574,0,1.2,'m');FC(L0,425,580,.9,.07,.25,0x8a8574,0,-.5,'m'); // camisa de força no chão
  [[343,540],[343,640],[577,540],[577,630]].forEach(([x,y])=>{D('s',XW(x),L0.y0+.5,ZW(y),.05,.12,.12,0x1a1c1f,0);D('s',XW(x),L0.y0+.2,ZW(y),.04,.3,.04,0x3a3d40,0)});
  [[330,520,1.57],[330,650,1.57],[470,485,0],[590,520,-1.57],[460,685,Math.PI]].forEach(([x,y,r])=>{const o=.26,px=XW(x)+(r==1.57?o:r==-1.57?-o:0),pz=ZW(y)+(r==0?o:r==Math.PI?-o:0);dkPlane(T_SCR,1.3,1,px,L0.y0+1.35,pz,r)});
  dkPlane(T_PL[1],1.8,1.8,XW(470),L0.y0+.015,ZW(600),0,-Math.PI/2,1.2);plaque('ISOLAMENTO',500,485,Math.PI,0,-.17);
  // R3 · capela (x945..1180, y485..685): bancos, altar, cruz invertida, velas
  clr(951,491,1174,679,L0);
  [995,1023,1051,1079,1107].forEach((x,i)=>[[520,565],[605,665]].forEach(([y0,y1])=>{if(sr()<.14)return;const m=(y0+y1)/2,l=(y1-y0)*K,j=sr()<.2?rnd(-.12,.12):0;FS(L0,x,m,.5,.45,l,'wood');F(L0,x-8,m,.08,.95,l,'wood',0,j)}));
  FS(L0,1160,585,.95,1,3,'por');F(L0,1160,585,1.05,.08,3.1,'stone',1);F(L0,1174,585,.12,2.3,.14,'wood',.9);F(L0,1174,585,.12,.14,1.3,'wood',1.35);
  [[1155,570],[1155,600],[1165,585]].forEach(([x,y],i)=>{F(L0,x,y,.07,.18,.07,'por',1.08);D('l',XW(x),L0.y0+1.3,ZW(y),.04,.05,.04,0xffb050,0);LAMPS.push({x:XW(x),y:L0.y0+1.35,z:ZW(y),mode:'candle',ph:i*2.1,col:0xffa040,keep:true})});
  dkPlane(T_PL[2],2.4,2.4,XW(1150),L0.y0+.015,ZW(585),0,-Math.PI/2,.9);dkPlane(T_MSG[3],1.9,.6,XW(1180)-.2,L0.y0+2.9,ZW(585),-Math.PI/2);plaque('CAPELA',1075,485,Math.PI,0,-.17);
  // R4 · sala infantil (x1010..1170, y235..425): mesinhas, brinquedos, desenhos, bonecas, cavalinho de balanço
  clr(1016,241,1164,419,L0);
  [[1050,290],[1110,290],[1050,350]].forEach(([x,y],i)=>{FS(L0,x,y,1.1,.5,.8,'wood',0,.1*i);[-1,1].forEach(d=>F(L0,x+d*22,y+(i%2?15:-15),.3,.3,.3,'green',0,d))});
  for(let i=0;i<22;i++)FC(L0,1025+sr()*130,255+sr()*160,.15+sr()*.12,.12+sr()*.1,.15+sr()*.12,[0xb3201a,0x2b4fa0,0xd8a020,0x3b7a3b][i%4],0,sr()*3,'m');
  FS(L0,1150,385,1.2,.7,.6,'wood');F(L0,1150,385,1.3,.06,.7,'wood',.7);dkPlane(T_KID[0],1.6,.5,XW(1010)+.21,L0.y0+1.4,ZW(300),Math.PI/2);dkPlane(T_KID[1],1.6,.5,XW(1090),L0.y0+1.5,ZW(235)+.3,0);dkPlane(T_KID[2],1.6,.5,XW(1170)-.21,L0.y0+1.3,ZW(380),-Math.PI/2);
  [[1010,350],[1010,390]].forEach(([x,y],i)=>dkPlane(T_DRAW[i],.7,.52,XW(x)+.2,L0.y0+1.5,ZW(y),Math.PI/2));[[1140,235]].forEach(([x,y])=>dkPlane(T_DRAW[2],.7,.52,XW(x),L0.y0+1.6,ZW(y)+.3,0));
  dkPlane(T_DR[1],2.2,.5,XW(1100),L0.y0+.016,ZW(390),0,-Math.PI/2,1.4);plaque('SALA DE\nCRIANÇAS',1125,425,0,0,.17);
  // R5 · arquivo morto (x1390..1490, y235..425)
  clr(1396,241,1484,419,L0);
  [1472,1404].forEach((x,k)=>[250,280,310,340,370].forEach(y=>{if(sr()<.1)return;FS(L0,x,y,.55,1.7,1,'met',0,0);F(L0,x+(k?5:-5),y,.02,.05,.9,'iron',1.0);F(L0,x+(k?5:-5),y,.02,.05,.9,'iron',1.35)}));
  for(let i=0;i<46;i++)FC(L0,1412+sr()*66,244+sr()*170,.3,.012,.4,i%5?0xd0cec5:0xb9b19c,0,sr()*3,'m');FS(L0,1440,300,1,.8,.6,'wood');F(L0,1440,300,.3,.06,.3,'iron',.8);
  dkPlane(T_MSG[11],1.8,.55,XW(1440),L0.y0+1.9,ZW(235)+.3,0);dkPlane(T_SOOT,1.4,1.4,XW(1490)-.3,L0.y0+1.2,ZW(300),-Math.PI/2);plaque('ARQUIVO\nMORTO',1468,425,0,0,.17);
  // 1º andar: quartos temáticos (centros x dos quartos: ver row())
  const cell=(x0,x1,y0,y1,n,i)=>{const w=(x1-x0)/n;return {c:x0+(i+.5)*w,x0:x0+i*w+6,x1:x0+(i+1)*w-6,y0:y0+6,y1:y1-6}};
  const cellClr=q=>clr(q.x0,q.y0,q.x1,q.y1,L1);
  // Q1 · a cadeira que olha para a parede (+ vigia)
  {const q=cell(45,500,235,425,5,1);cellClr(q);bed(L1,q.c,265,0);dkPlane(T_MSG[9],1.6,.5,XW(q.c),L1.y0+1.6,ZW(235)+.3,0);dkPlane(T_PL[0],1.6,1.6,XW(q.c),L1.y0+.015,ZW(340),0,-Math.PI/2,.4);plaque('QUARTO 2',q.c+32,425,Math.PI,0,-.17,L1)}
  // Q2 · quarto das fotos e bonecas
  {const q=cell(45,500,235,425,5,3);cellClr(q);bed(L1,q.c,265,0);for(let i=0;i<26;i++){const sd=sr()<.5,xx=sd?q.c+rnd(-30,30):(sr()<.5?q.x0-3:q.x1+3),yy=rnd(1,2.4);if(sd)D('m',XW(xx),L1.y0+yy,ZW(235)+.3,.22,.28,.01,0xd0cec5,rnd(-.2,.2));else D('m',XW(xx),L1.y0+yy,ZW(rnd(250,400)),.01,.28,.22,0xd0cec5,0)}
    for(let i=0;i<4;i++)FC(L1,q.c+rnd(-30,30),rnd(330,400),.04,.5,.04,0x1a1a1a,0,0,'m');plaque('QUARTO 4',q.c+32,425,Math.PI,0,-.17,L1)}
  // Q3 · quarto queimado
  {const q=cell(1010,1490,235,425,5,2);cellClr(q);bed(L1,q.c,265,0);[[q.c,235,0],[q.x0-6,330,Math.PI/2],[q.x1+6,320,-Math.PI/2]].forEach(([x,y,r],i)=>dkPlane(T_SOOT,2.2,2.2,XW(x)+(i==1?.17:i==2?-.17:0),L1.y0+1.3,ZW(y)+(i==0?.3:0),r));
    for(let i=0;i<30;i++)FC(L1,rnd(q.x0,q.x1),rnd(q.y0,q.y1),rnd(.2,.5),.03,rnd(.2,.5),0x1a1816,0,sr()*3,'m');FS(L1,q.c+20,350,1,.5,.8,'wood');plaque('QUARTO 9',q.c+34,425,Math.PI,0,-.17,L1)}
  // Q4 · cela com correntes
  {const q=cell(945,1490,485,685,6,1);cellClr(q);for(let i=0;i<4;i++){const x=q.c+rnd(-30,30),y=rnd(530,640);D('s',XW(x),L1.y0+2.2,ZW(y),.03,2.2,.03,0x3a3d40,0);D('s',XW(x),L1.y0+1.0,ZW(y),.18,.04,.18,0x3a3d40,0)}
    [[q.c-28,650],[q.c+28,650]].forEach(([x,y])=>{D('s',XW(x),L1.y0+.1,ZW(y),.3,.05,.05,0x3a3d40,.3);D('s',XW(x)+.15,L1.y0+.12,ZW(y),.14,.05,.14,0x1a1c1f,0)});bed(L1,q.c,650,Math.PI);dkPlane(T_DR[0],2.6,.6,XW(q.c),L1.y0+.016,ZW(580),0,-Math.PI/2,.2);dkPlane(T_SCR,1.3,1,XW(q.x1+6)-.17,L1.y0+1.3,ZW(600),-Math.PI/2);plaque('QUARTO 14',q.c+36,685,0,0,-.17,L1)}
  // ---------- itens e portas que se movem sozinhos ----------
  const MVM=(c,r=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:r<.5?.6:0});
  const bx=(g,w,h,d,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q};
  const cyl=(g,r,l,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,14),m);q.rotation.z=Math.PI/2;q.position.set(x,y,z);q.castShadow=true;g.add(q);return q};
  const MV=[],fw=new THREE.Vector3();
  const unseen=(x,y,z,minD)=>{camera.getWorldDirection(fw);const dx=x-camera.position.x,dy=y-camera.position.y,dz=z-camera.position.z,d=Math.hypot(dx,dy,dz);return d>=minD&&(dx*fw.x+dy*fw.y+dz*fw.z)/d<.35};
  const mkWheelchair=()=>{const g=new THREE.Group(),m=MVM(0x2a2d30,.4),c=MVM(0x4a3a2a,.9);bx(g,.5,.06,.5,0,.5,0,c);bx(g,.5,.55,.05,0,.8,-.25,c);[-1,1].forEach(s=>{cyl(g,.32,.04,s*.3,.32,-.05,m);bx(g,.04,.04,.45,s*.27,.7,0,m)});bx(g,.5,.04,.05,0,.1,.3,m);return g};
  const mkGurney=()=>{const g=new THREE.Group(),m=MVM(0x8a9096,.4);bx(g,.8,.08,2,0,.85,0,m);bx(g,.76,.1,1.9,0,.93,0,MVM(0xbdbbb0,.95));bx(g,.5,.02,.7,.1,.99,.3,MVM(0x4a0c0c,.9));[[-.35,-.9],[.35,-.9],[-.35,.9],[.35,.9]].forEach(([x,z])=>{bx(g,.05,.8,.05,x,.42,z,m);cyl(g,.07,.05,x,.07,z,m)});return g};
  const mkChairW=()=>{const g=new THREE.Group(),w=MVM(0x4a3524,.9);bx(g,.45,.05,.45,0,.45,0,w);bx(g,.45,.5,.05,0,.72,-.22,w);[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]].forEach(([x,z])=>bx(g,.04,.45,.04,x,.22,z,w));return g};
  const mkDoll=()=>{const g=new THREE.Group(),sk=MVM(0xd9c9b0,.8),dr=MVM([0x6a2a24,0x2b4a6a,0x7a7468][(sr()*3)|0],.95);bx(g,.16,.2,.1,0,.26,0,dr);const h=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),sk);h.position.y=.46;g.add(h);[-1,1].forEach(s=>{bx(g,.02,.025,.02,s*.03,.47,.075,MVM(0x111111,.5));bx(g,.05,.15,.05,s*.11,.24,0,sk);bx(g,.05,.14,.05,s*.04,.09,.02,sk)});return g};
  const mkHorse=()=>{const g=new THREE.Group(),w=MVM(0x6a4a2e,.9),r=MVM(0x3a2a1c,.9);bx(g,.8,.3,.3,0,.5,0,w);bx(g,.15,.4,.2,.42,.7,0,w);bx(g,.3,.15,.15,.6,.8,0,w);bx(g,.02,.04,.02,.38,.82,.1,MVM(0x111111,.5));[-1,1].forEach(s=>bx(g,1,.05,.05,0,.1,s*.15,r));[-1,1].forEach(s=>[-.3,.3].forEach(x=>bx(g,.04,.4,.04,x,.3,s*.15,w)));return g};
  const place=(g,px,py,y,ry)=>{g.position.set(XW(px),y,ZW(py));g.rotation.y=ry||0;scene.add(g);return g};
  // cadeira de rodas e maca que mudam de lugar quando ninguém olha
  const W1={g:place(mkWheelchair(),770,445,L0.y0,1),cd:12,rooms:true},W2={g:place(mkGurney(),600,455,L0.y0,Math.PI/2),cd:18};
  const WPTS=INB.filter(p=>{const py=(p[1]-CZ)/K+512;return py>432&&py<482}),WALL=INB;
  MV.push(W1,W2);
  // cadeira que olha para a parede do quarto 2 e vira para você; bonecas que viram a cabeça; cavalinho que balança
  const wch2=place(mkChairW(),136+0,335,L1.y0,Math.PI);const q1=cell(45,500,235,425,5,1);wch2.position.set(XW(q1.c),L1.y0,ZW(335));
  const dolls=[[1030,262],[1065,262],[1100,262],[1135,262],[1030,415]].map(([x,y],i)=>{const d=place(mkDoll(),x,y,L0.y0+(i<4?.28:0),i<4?0:Math.PI);return d});
  F(L0,1083,262,6,.28,.4,'wood');
  const horse=place(mkHorse(),1140,330,L0.y0,0.3);let hz={a:.04,f:1.7,cd:0};
  const tmp=new THREE.Vector3();let mvT=0,drT=14;
  onFrame(dt=>{if(typeof GS==='undefined'||GS.mode!=='play')return;const cp=camera.position,t=performance.now()/1000;mvT+=dt;
    if(wch2){const yw=Math.atan2(cp.x-wch2.position.x,cp.z-wch2.position.z);if(unseen(wch2.position.x,1,wch2.position.z,5)&&Math.hypot(cp.x-wch2.position.x,cp.z-wch2.position.z)<22)wch2.rotation.y=yw}
    for(const d of dolls){if(unseen(d.position.x,d.position.y+.4,d.position.z,3.5)){d.rotation.y=Math.atan2(cp.x-d.position.x,cp.z-d.position.z)}}
    const dh=Math.hypot(cp.x-horse.position.x,cp.z-horse.position.z),tg=dh<7?.3:.035;hz.cd-=dt;if(dh<7&&hz.a<.08&&hz.cd<=0){hz.cd=30;amb('creak',horse.position.x,horse.position.z)}hz.a+=(tg-hz.a)*Math.min(1,dt*(tg>hz.a?3:.4));horse.rotation.z=Math.sin(t*(dh<7?2.6:1.6))*hz.a;
    if(mvT>.6){mvT=0;for(const w of MV){w.cd-=.6;if(w.cd>0)continue;const pts=w===W2?WPTS:WALL;if(!pts.length)continue;
        for(let k=0;k<8;k++){const p=pts[(Math.random()*pts.length)|0],d=Math.hypot(p[0]-cp.x,p[1]-cp.z);if(d<8||d>32)continue;if(!unseen(w.g.position.x,.8,w.g.position.z,5)||!unseen(p[0],.8,p[1],5))break;
          w.g.position.set(p[0],w.g.position.y,p[1]);w.g.rotation.y=w===W2?(Math.random()<.5?0:Math.PI)+Math.PI/2*(Math.random()<.5?1:0):Math.random()*6.28;w.cd=14+Math.random()*20;if(Math.random()<.5)amb('wheel',p[0],p[1]);break}}}
    drT-=dt;if(drT<=0&&typeof doors!=='undefined'){drT=14+Math.random()*18;const c=doors.filter(d=>!d.broken&&!d.gate&&d.g&&Math.hypot(d.cx-cp.x,d.cz-cp.z)>9&&Math.hypot(d.cx-cp.x,d.cz-cp.z)<26&&unseen(d.cx,1.2,d.cz,5));
      if(c.length){const d=c[(Math.random()*c.length)|0],o=!d.open;setDoor(d,o,true);amb(o?'creak':'slam',d.cx,d.cz)}}});
  // pontos de nascimento: nunca dentro dos móveis novos
  for(let i=SPAWN_LIST.length-1;i>=0;i--){const p=SPAWN_LIST[i];if(solids.some(q=>(q.fy===0||q.fy===undefined)&&p[0]>q.minX-1.1&&p[0]<q.maxX+1.1&&p[1]>q.minZ-1.1&&p[1]<q.maxZ+1.1))SPAWN_LIST.splice(i,1)}
  // ---------- pool de luzes: só as lâmpadas acesas mais próximas (mesmo andar) viram PointLight ----------
  const NL=8,POOL=[];for(let i=0;i<NL;i++){const l=new THREE.PointLight(0xffc27a,0,15,1.7);scene.add(l);POOL.push({l,lamp:null,k:0,out:false})}
  let acc=1;
  onFrame(dt=>{const cp=camera.position;acc+=dt;
    if(acc>.2){acc=0;const cand=[];for(const lp of LAMPS){if(lp.mode==='dead')continue;if(Math.abs(lp.y-cp.y)>3.6&&lp.y>0&&lp.y<6.5&&cp.y>0)continue;const d=(lp.x-cp.x)**2+(lp.z-cp.z)**2;if(d<500)cand.push([d,lp])}
      cand.sort((a,b)=>a[0]-b[0]);const want=cand.slice(0,NL).map(c=>c[1]);
      for(const p of POOL)if(p.lamp&&!want.includes(p.lamp))p.out=true;
      for(const lp of want){if(POOL.some(p=>p.lamp===lp&&!p.out))continue;const fr=POOL.find(p=>!p.lamp||(p.out&&p.k<.03));if(fr){fr.lamp=lp;fr.out=false;fr.l.position.set(lp.x,lp.y,lp.z);fr.l.color.set(lp.col||0xffc27a)}}}
    const t=performance.now()/1000;
    for(const p of POOL){const tg=p.lamp&&!p.out?1:0;p.k+=(tg-p.k)*Math.min(1,dt*6);if(p.out&&p.k<.03){p.lamp=null;p.out=false;p.k=0}
      let f=1;if(p.lamp&&p.lamp.mode==='bad'){const s=Math.sin(t*23+p.lamp.ph),q=Math.sin(t*7.3+p.lamp.ph*2);f=s>.6?.12:(q>.4?.45+.4*Math.abs(Math.sin(t*41)):1)}
      if(p.lamp&&p.lamp.mode==='pulse')f=.45+.55*Math.abs(Math.sin(t*2.2+p.lamp.ph));else if(p.lamp&&p.lamp.mode==='candle')f=.7+.3*Math.sin(t*9+p.lamp.ph)*Math.sin(t*5.3+p.lamp.ph);p.l.intensity=1.5*p.k*f*BLK}});
  // ---------- altura do chão (MAP.groundAt, usada em player/update.js): escada em degraus, varanda e laje do 1º pavimento (destrutível) ----------
  function slabAt(x,z){for(const c of spatialQuery(spatialVoxels,x,x,z,z)){if(c.el!=='slab')continue;if(x<c.min.x||x>=c.max.x||z<c.min.z||z>=c.max.z)continue;
      if(!c.a)return true;const nx=c.n[0],ny=c.n[1],nz=c.n[2],ix=Math.min(nx-1,Math.floor((x-c.min.x)/c.vs)),iz=Math.min(nz-1,Math.floor((z-c.min.z)/c.vs));
      for(let iy=0;iy<ny;iy++)if(c.a[(iy*nz+iz)*nx+ix])return true;return false}return false}
  SNT.groundAt=(x,z,y)=>{let g=0;const t=y+.45,px=x/K+768,py=(z-CZ)/K+512;
    for(const [sx,dr] of STAIRS){const u=dr*(px-sx);if(u>=0&&u<=95&&py>=792&&py<=848){const h=Math.min(3.4,.19*(Math.min(18,Math.max(0,Math.floor((u-.35)/4.9)))+1));if(h<=t&&h>g)g=h}}
    if(px>=SH[0]+2&&px<=SH[2]-2&&py>=SH[1]+2&&py<=SH[3]-2&&EL.y<=t&&EL.y>g)g=EL.y
    if(t>=3.4&&((px>=610&&px<=930&&py>=685&&py<=860)||slabAt(x,z)))g=3.4;
    return g};
  MAP.groundAt=SNT.groundAt;
  flushDec();
})();
