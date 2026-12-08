// [HORNCAM] js/world/postes-ilha.js — postes de luz nas estradas da ilha (um lado só, espaçados), ligados por cabos.
// Tudo determinístico (mesmo resultado em todos os jogadores). Custo: 3 malhas instanciadas + 1 malha de cabos + 1 Points (halos) + 2 PointLights que seguem o jogador.
(function(){
if(window.MAPA!=='ilha'||typeof ILHA==='undefined'||!ILHA.dbg||!ILHA.dbg.ROADS)return;
const SP=62,H=9.2,TAU=Math.PI*2,V3=THREE.Vector3;
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const R=ILHA.dbg.ROADS,g=(x,z)=>ILHA.rawGround(x,z,400);
// ---- pontos de todas as estradas (para não pôr poste em cima de outra pista) ----
const hash=new Map(),HK=40,all=[];
const curves=R.map(([w,flat])=>{const pts=[];for(let i=0;i<flat.length;i+=2)pts.push(new V3(flat[i],0,flat[i+1]));const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');
  const n=Math.max(4,Math.round(c.getLength()/6)),sp=c.getSpacedPoints(n);for(const p of sp){const k=Math.floor(p.x/HK)+','+Math.floor(p.z/HK);let a=hash.get(k);if(!a)hash.set(k,a=[]);a.push([p.x,p.z,w])}return {c,w}});
const roadClear=(x,z)=>{const a=Math.floor(x/HK),b=Math.floor(z/HK);let m=1e9;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const L=hash.get(i+','+j);if(L)for(const[rx,rz,w]of L)m=Math.min(m,Math.hypot(x-rx,z-rz)-w/2)}return m};
// ---- posições ----
const poles=[],byRoad=[];
curves.forEach(({c,w},ri)=>{const len=c.getLength(),n=Math.floor(len/SP),list=[];if(n<1){byRoad.push(list);return}
  const off=w/2+2.4;
  for(let k=0;k<=n;k++){const u=Math.min(.999,(k+.5)/(n+1)),p=c.getPointAt(u),tg=c.getTangentAt(u);
    const nx=-tg.z,nz=tg.x,x=p.x+nx*off,z=p.z+nz*off,y=g(x,z);   // lado esquerdo da estrada, no sentido em que ela foi desenhada
    if(y<1.4||roadClear(x,z)<1.4)continue;
    if(window.CASA_BR&&x>CASA_BR.cx-24&&x<CASA_BR.cx+10&&z>CASA_BR.cz-12&&z<CASA_BR.cz+18)continue;
    const pl={x,y,z,yaw:Math.atan2(nz,-nx),tx:tg.x,tz:tg.z,ri,k};poles.push(pl);list.push(pl)}
  byRoad.push(list)});
if(!poles.length)return;
// ---- geometria do poste (local: +X aponta para a pista) ----
const parts=[];
const P=(geo,col,tx,ty,tz,rz)=>{const q=geo.toNonIndexed();if(rz)q.rotateZ(rz);q.translate(tx,ty,tz);const n=q.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=col[0];c[i*3+1]=col[1];c[i*3+2]=col[2]}q.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(q)};
const CON=[.56,.55,.52],DK=[.16,.16,.17];
P(new THREE.CylinderGeometry(.11,.17,H,8),CON,0,H/2,0);
P(new THREE.BoxGeometry(1.1,.1,.12),DK,0,H-.7,0);                     // travessa dos cabos (atravessa o poste, na direção da pista)
const arm=[[0,H-.1],[.55,H+.22],[1.35,H+.36],[2.1,H+.24],[2.62,H-.02]];
for(let i=0;i<arm.length-1;i++){const[a,b]=[arm[i],arm[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);P(new THREE.BoxGeometry(L+.05,.1,.1),DK,(a[0]+b[0])/2,(a[1]+b[1])/2,0,Math.atan2(dy,dx))}
P(new THREE.BoxGeometry(1.0,.16,.4),DK,2.72,H-.12,0,-.08);
const sg=new THREE.BufferGeometry(),np=parts.reduce((s,q)=>s+q.attributes.position.count,0),pos=new Float32Array(np*3),col=new Float32Array(np*3);let o=0;
for(const q of parts){pos.set(q.attributes.position.array,o*3);col.set(q.attributes.color.array,o*3);o+=q.attributes.position.count}
sg.setAttribute('position',new THREE.BufferAttribute(pos,3));sg.setAttribute('color',new THREE.BufferAttribute(col,3));sg.computeVertexNormals();
const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true});
const im=new THREE.InstancedMesh(sg,mat,poles.length),bm=new THREE.MeshBasicMaterial({color:0xffe6b0,fog:true}),
  bulb=new THREE.InstancedMesh(new THREE.BoxGeometry(.62,.07,.28),bm,poles.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new V3(0,1,0),one=new V3(1,1,1);
const hsh=(a,b)=>{const t=Math.sin(a*12.9898+b*78.233)*43758.5453;return t-Math.floor(t)};
poles.forEach(p=>p.ok=hsh(Math.round(p.x),Math.round(p.z))<.65); // nem todos os postes funcionam: lâmpada queimada/sem energia
const OKP=poles.filter(p=>p.ok),BP=new Float32Array(OKP.length*3);
poles.forEach((p,i)=>{q.setFromAxisAngle(Y,p.yaw);m4.compose(new V3(p.x,p.y-.25,p.z),q,one);im.setMatrixAt(i,m4);
  const bx=p.x+Math.cos(-p.yaw)*2.72,bz=p.z+Math.sin(-p.yaw)*2.72,by=p.y-.25+H-.24;p.bx=bx;p.by=by;p.bz=bz;
  m4.compose(new V3(bx,by,bz),q,one);bulb.setMatrixAt(i,m4);
  if(typeof solids!=='undefined')solids.push({minX:p.x-.22,maxX:p.x+.22,minZ:p.z-.22,maxZ:p.z+.22})});
OKP.forEach((p,i)=>{BP[i*3]=p.bx;BP[i*3+1]=p.by;BP[i*3+2]=p.bz});
const bc=new THREE.Color();poles.forEach((p,i)=>{bc.setScalar(p.ok?1:.1);bulb.setColorAt(i,bc)});bulb.instanceColor.needsUpdate=true;
for(const m of[im,bulb]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;scene.add(m)}
im.castShadow=false;im.receiveShadow=false;
// ---- cabos: 3 fios por vão, com catenária; fitas finas cruzadas (visíveis a distância, sem linhas de 1 px) ----
const spans=[],link=new Set(),key=(a,b)=>a<b?a+'_'+b:b+'_'+a,idx=new Map(poles.map((p,i)=>[p,i]));
for(const list of byRoad)for(let i=0;i+1<list.length;i++){const a=list[i],b=list[i+1];if(Math.hypot(a.x-b.x,a.z-b.z)<SP*1.7){spans.push([a,b]);link.add(key(idx.get(a),idx.get(b)))}}
// pontas de estrada ligam ao poste mais próximo de outra estrada (a energia passa de uma para outra)
byRoad.forEach((list,ri)=>{if(!list.length)return;for(const e of[list[0],list[list.length-1]]){let best=null,bd=130;for(const p of poles){if(p.ri===ri)continue;const d=Math.hypot(p.x-e.x,p.z-e.z);if(d<bd){bd=d;best=p}}
  if(best&&!link.has(key(idx.get(e),idx.get(best)))){link.add(key(idx.get(e),idx.get(best)));spans.push([e,best])}}});
const WS=[[-.5,H-.7,0],[.5,H-.7,0],[0,H-.15,0]];   // fios: (x local = lado da pista, altura, z local)
const wp=(p,w)=>{const c=Math.cos(-p.yaw),s=Math.sin(-p.yaw);return new V3(p.x+c*w[0]-s*w[2],p.y-.25+w[1],p.z+s*w[0]+c*w[2])};
const SEG=7,W=.03,cp=[],ci=[];
for(const[a,b]of spans){const d=Math.hypot(a.x-b.x,a.z-b.z),sag=Math.min(2.2,d*.025);
  for(const w of WS){const A=wp(a,w),B=wp(b,w);let prev=null;
    for(let s=0;s<=SEG;s++){const t=s/SEG,pt=new V3().lerpVectors(A,B,t);pt.y-=sag*4*t*(1-t);
      if(prev){const dx=pt.x-prev.x,dy=pt.y-prev.y,dz=pt.z-prev.z,L=Math.hypot(dx,dy,dz)||1;let hx=-dz/L,hz=dx/L; // perpendicular horizontal
        const hl=Math.hypot(hx,hz)||1;hx=hx/hl*W;hz=hz/hl*W;const b0=cp.length/3;
        cp.push(prev.x-hx,prev.y,prev.z-hz,prev.x+hx,prev.y,prev.z+hz,pt.x+hx,pt.y,pt.z+hz,pt.x-hx,pt.y,pt.z-hz,
                prev.x,prev.y-W,prev.z,prev.x,prev.y+W,prev.z,pt.x,pt.y+W,pt.z,pt.x,pt.y-W,pt.z);
        ci.push(b0,b0+1,b0+2,b0,b0+2,b0+3,b0+4,b0+5,b0+6,b0+4,b0+6,b0+7)}
      prev=pt}}}
if(cp.length){const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));cg.setIndex(ci);
  const cm=new THREE.Mesh(cg,new THREE.MeshBasicMaterial({color:0x0c0c0d,side:THREE.DoubleSide,fog:true}));cm.frustumCulled=false;scene.add(cm)}
// ---- halos (um draw call) e luz real nos 2 postes mais próximos ----
const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(BP,3));
const hm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{uO:{value:0},uPx:{value:700},uFd:{value:.0009},uC:{value:new THREE.Color(1,.82,.55)}},
  vertexShader:'uniform float uPx,uFd;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(.5,-mv.z);gl_PointSize=clamp(9.*uPx/d,2.,70.);float f=uFd*3.*d;vA=exp(-f*f)*smoothstep(1.5,9.,d);gl_Position=projectionMatrix*mv;}', // halo redondo: tamanho limitado (nada de quadrado gigante perto) e some na neblina
  fragmentShader:'uniform float uO;uniform vec3 uC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.4);gl_FragColor=vec4(uC*a*uO*vA,1.);}'});
Object.defineProperty(hm,'opacity',{get(){return hm.uniforms.uO.value},set(v){hm.uniforms.uO.value=v}});
const halo=new THREE.Points(hg,hm);halo.frustumCulled=false;scene.add(halo);
// poça de luz no chão sob cada lâmpada acesa: quad aditivo com queda radial (zero custo de iluminação; antes eram 2 PointLights que pesavam em TODO material)
const PQ=OKP.length,pp=new Float32Array(PQ*12),pu=new Float32Array(PQ*8),pi=[],PR=7.5;
OKP.forEach((p,i)=>{const gy=(typeof MAP!=='undefined'&&MAP.groundAt?MAP.groundAt(p.bx,p.bz,p.y+2):p.y)+.12;
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]];c.forEach((q,k)=>{pp.set([p.bx+q[0]*PR,gy,p.bz+q[1]*PR],i*12+k*3);pu.set([q[0],q[1]],i*8+k*2)});pi.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('uv',new THREE.BufferAttribute(pu,2));pg.setIndex(pi);
const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  uniforms:{uO:{value:0},uC:{value:new THREE.Color(1,.78,.5)},uFd:{value:.0009}},
  vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uO,uFd;uniform vec3 uC;varying vec2 vU;varying float vD;void main(){float r=length(vU);float a=pow(max(0.,1.-r),2.2)*.55;float f=uFd*vD;a*=exp(-f*f);gl_FragColor=vec4(uC*a*uO,1.);}'});
const pool=new THREE.Mesh(pg,pm);pool.frustumCulled=false;pool.renderOrder=3;scene.add(pool);
let acc=1,on=0;
onFrame(dt=>{
  const T=(typeof CY!=='undefined'?CY.t:18.5);on=T>=12?ss(17,17.12,T):1-ss(4.88,5,T); // acesas das 17h às 5h; entre 5h e 17h tudo apagado
  hm.opacity=.9*on;hm.uniforms.uPx.value=innerHeight*.9;if(scene.fog)hm.uniforms.uFd.value=scene.fog.density;bm.color.setRGB(.14+.86*on,.13+.75*on,.11+.56*on); // multiplicado pela cor por instância (queimados ficam escuros)
  pm.uniforms.uO.value=.9*on;pool.visible=on>.02;if(scene.fog)pm.uniforms.uFd.value=scene.fog.density});
window.POSTES={poles,spans:spans.length};
})();
