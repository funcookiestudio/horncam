// [HORNCAM] js/world/casa-blackridge.js — "CASA COM PORÃO (NECROTÉRIO)" da Ilha Blackridge: casa de madeira em voxel (tábuas, telhado de telhas em degraus,
// varanda, janelas com moldura, chaminé de tijolo, cerca, galpão e porta do porão), no patamar 'casa' do mapa (-418, 125).
// Referência: foto aérea do mapa — casa de dois andares de tábuas bege, telhado escuro de duas águas com empena frontal, varanda na frente à direita,
// anexo baixo na lateral, chaminé, quintal de terra cercado e um galpão à esquerda.
// Tudo é feito com block() do voxel-system.js (chunks destrutíveis de 5 cm); colisão por `solids` (AABBs); o piso interno acompanha MAP.groundAt.
(function(){
if(window.MAPA!=='ilha'||typeof ILHA==='undefined'||typeof block!=='function')return;
const CX=-418,CZ=125,gnd=(x,z)=>ILHA.rawGround(x,z,300);
// ---------- terreno do lote ----------
let gmin=1e9,gmax=-1e9;for(let x=-20;x<=12;x+=2)for(let z=-12;z<=12;z+=2){const g=gnd(CX+x,CZ+z);gmin=Math.min(gmin,g);gmax=Math.max(gmax,g)}
const Y0=gmax,F0=.32,G0=F0+3.0,E1=G0+.2+2.7; // Y0 = nível do chão; F0 = piso térreo; G0 = topo das paredes do térreo; E1 = beiral
const FY=Y0+F0;
// ---------- materiais (mesmo programa de voxel das paredes; tábuas, telhas, piso, madeira velha) ----------
const GRM='float gy_=vWP.y-'+(Y0).toFixed(2)+';';
VM.wcl=mkVMat('vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP)));'+GRM+'float by_=vWP.y/.19,fy_=fract(by_),id_=floor(by_);float uw_=abs(fn_.x)>abs(fn_.z)?vWP.z:vWP.x;float jn_=floor((uw_+id_*1.7)/2.6);float tn_=h31(vec3(id_,jn_,5.));float gr_=vn(vec3(uw_*2.,vWP.y*38.,3.))*.55+vn(vec3(uw_*11.,vWP.y*95.,1.))*.45;vec3 c_=mix(vec3(.70,.62,.47),vec3(.58,.50,.37),tn_)*(.86+.24*gr_);c_*=mix(.35,1.,smoothstep(.02,.11,fy_));c_*=1.-.1*smoothstep(.86,1.,fy_);float st_=vn(vec3(vWP.x*.7,vWP.y*.33,vWP.z*.7));c_*=1.-.3*smoothstep(.5,.85,st_);c_*=mix(.5,1.,smoothstep(.0,1.5,gy_));c_=mix(c_,c_*vec3(.8,.95,.7),smoothstep(.55,.9,vn(vec3(vWP.x*1.6,vWP.y*1.2,vWP.z*1.6)))*(1.-smoothstep(.3,1.6,gy_))*.6);if(fn_.y>.5)c_=vec3(.36,.25,.16)*(.8+.4*gr_);diffuseColor.rgb*=c_;','wcl');
VM.wsd=mkVMat('vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP)));'+GRM+'float by_=vWP.y/.19,fy_=fract(by_),id_=floor(by_);float uw_=abs(fn_.x)>abs(fn_.z)?vWP.z:vWP.x;float jn_=floor((uw_+id_*1.7)/2.6);float tn_=h31(vec3(id_,jn_,5.));float gr_=vn(vec3(uw_*2.,vWP.y*38.,3.))*.55+vn(vec3(uw_*11.,vWP.y*95.,1.))*.45;vec3 c_=mix(vec3(.46,.36,.25),vec3(.36,.28,.19),tn_)*(.86+.24*gr_);c_*=mix(.35,1.,smoothstep(.02,.11,fy_));c_*=1.-.1*smoothstep(.86,1.,fy_);float st_=vn(vec3(vWP.x*.7,vWP.y*.33,vWP.z*.7));c_*=1.-.3*smoothstep(.5,.85,st_);c_*=mix(.5,1.,smoothstep(.0,1.5,gy_));c_=mix(c_,c_*vec3(.8,.95,.7),smoothstep(.55,.9,vn(vec3(vWP.x*1.6,vWP.y*1.2,vWP.z*1.6)))*(1.-smoothstep(.3,1.6,gy_))*.6);if(fn_.y>.5)c_=vec3(.36,.25,.16)*(.8+.4*gr_);diffuseColor.rgb*=c_;','wsd');
VM.wtr=mkVMat('vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP)));float gr_=vn(vec3(vWP.x*3.,vWP.y*30.,vWP.z*3.))*.5+vn(vWP*14.)*.5;vec3 c_=vec3(.22,.14,.095)*(.8+.45*gr_);c_*=1.-.25*smoothstep(.55,.9,vn(vWP*1.4));diffuseColor.rgb*=c_;','wtr');
VM.wsh=mkVMat('vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP)));float rx_=floor(vWP.x*4.2),rz_=floor(vWP.z*3.6),ry_=floor(vWP.y*3.6);float hh_=h31(vec3(rx_+rz_*.5,ry_,rz_));vec3 c_=mix(vec3(.17,.08,.07),vec3(.28,.12,.10),hh_);float fr_=fn_.y>.5?fract(vWP.z*3.6)*fract(vWP.z*3.6+.5):fract(vWP.y*3.6);fr_=fn_.y>.5?fract(vWP.z*3.6):fr_;c_*=mix(.5,1.,smoothstep(.03,.2,fr_));float fx_=fract(vWP.x*4.2+mod(rz_+ry_,2.)*.5);c_*=mix(.7,1.,smoothstep(.02,.1,fx_));c_=mix(c_,vec3(.2,.24,.14),smoothstep(.72,.92,vn(vWP*2.3))*.3);c_*=.82+.3*vn(vWP*22.);if(fn_.y<-.5)c_*=.55;diffuseColor.rgb*=c_;','wsh');
VM.wfl=mkVMat('vec3 fn_=normalize(cross(dFdx(vWP),dFdy(vWP)));vec3 c_;if(fn_.y>.5){float pz_=vWP.z/.17,id_=floor(pz_),sm_=1.-smoothstep(.02,.1,fract(pz_)*(1.-fract(pz_))*4.);float hh_=h31(vec3(id_,floor(vWP.x/1.6+id_*.37),2.));c_=mix(vec3(.30,.2,.12),vec3(.52,.37,.22),hh_)*(.78+.45*vn(vec3(vWP.x*3.,vWP.y,vWP.z*50.)));c_*=1.-.6*sm_;}else{c_=vec3(.3,.22,.15)*(.8+.4*vn(vWP*9.));}diffuseColor.rgb*=c_;','wfl');
VM.wfe=mkVMat('float gr_=vn(vec3(vWP.x*30.,vWP.y*2.5,vWP.z*30.))*.6+vn(vWP*9.)*.4;vec3 c_=mix(vec3(.22,.17,.12),vec3(.36,.29,.2),gr_)*(.75+.35*vn(vWP*3.));diffuseColor.rgb*=c_;','wfe');
VM.cbk=VMB; // tijolo da chaminé (mesmo programa de tijolo)
// ---------- utilidades ----------
const L2=(x,z)=>[CX+x,CZ+z];
function B(mk,col,x0,y0,z0,x1,y1,z1,tx,ty,tz){const n=vchunks.length;
  block(CX+Math.min(x0,x1),Y0+Math.min(y0,y1),CZ+Math.min(z0,z1),CX+Math.max(x0,x1),Y0+Math.max(y0,y1),CZ+Math.max(z0,z1),'wood',mk,tx||2.4,ty||2.4,tz||2.4);
  if(col!==undefined)for(let i=n;i<vchunks.length;i++)vchunks[i].dcode=col+2}
const SOL=(x0,z0,x1,z1)=>solids.push({minX:CX+Math.min(x0,x1),maxX:CX+Math.max(x0,x1),minZ:CZ+Math.min(z0,z1),maxZ:CZ+Math.max(z0,z1)});
const CW=0xcdb98f,CT=0x38251a,CS=0x6b3022,CF=0x6a4a2c; // cores dos destroços: tábua, moldura, telha, piso
// parede reta com aberturas: hz => ao longo de x em z=f; ops [[u1,u2,y1,y2]] (y relativo à base); gaps = trechos sem colisão (portas)
function wall(hz,f,a,b,yb,yt,th,mk,col,ops,gaps,tx,ty,tz){
  ops=(ops||[]).slice().sort((p,q)=>p[0]-q[0]);const h=th/2;
  const seg=(u0,u1,y0,y1)=>{if(u1-u0<.02||y1-y0<.02)return;if(hz)B(mk,col,u0,y0,f-h,u1,y1,f+h,tx||2.4,ty||2.4,tz||.4);else B(mk,col,f-h,y0,u0,f+h,y1,u1,tz||.4,ty||2.4,tx||2.4)};
  let u=a;for(const o of ops){seg(u,o[0],yb,yt);if(o[2]>0)seg(o[0],o[1],yb,yb+o[2]);if(o[3]<yt-yb)seg(o[0],o[1],yb+o[3],yt);u=o[1]}seg(u,b,yb,yt);
  // colisão: o vão da porta fica livre
  const g=(gaps||[]).slice().sort((p,q)=>p[0]-q[0]);let s=a;for(const q of g){if(q[0]>s)(hz?SOL(s,f-h,q[0],f+h):SOL(f-h,s,f+h,q[0]));s=q[1]}if(b>s)(hz?SOL(s,f-h,b,f+h):SOL(f-h,s,f+h,b))}
// janela: moldura escura + peitoril + vidro + travessas (hz: parede ao longo de x, dir = lado de fora ±1)
const GLM=new THREE.MeshStandardMaterial({color:0x1d2c30,roughness:.15,metalness:.1,transparent:true,opacity:.5,depthWrite:false});
function win(hz,f,u1,u2,y1,y2,dir,th){const t=.09,o=th/2+.05,w=u2-u1,hh=y2-y1;
  const bx=(a,b,c,d,e,g)=>hz?B('wtr',CT,a,b,f+dir*o*(c),d,e,f+dir*o*(g),1,1,.5):0;
  if(hz){const z0=f-th/2-.04,z1=f+th/2+.04;
    B('wtr',CT,u1-t,y1-t,z0,u2+t,y1+t,z1,2,.5,.5);B('wtr',CT,u1-t,y2-t,z0,u2+t,y2+t,z1,2,.5,.5);B('wtr',CT,u1-t,y1-t,z0,u1+t,y2+t,z1,.5,2,.5);B('wtr',CT,u2-t,y1-t,z0,u2+t,y2+t,z1,.5,2,.5);
    B('wtr',CT,(u1+u2)/2-.03,y1,f-.04,(u1+u2)/2+.03,y2,f+.04,.3,2,.3);B('wtr',CT,u1,(y1+y2)/2-.03,f-.04,u2,(y1+y2)/2+.03,f+.04,2,.3,.3);
    B('wtr',CT,u1-.14,y1-.1,dir>0?f+th/2:f-th/2-.14,u2+.14,y1-.02,dir>0?f+th/2+.14:f-th/2,2,.3,.3); // peitoril
    const gm=new THREE.Mesh(new THREE.BoxGeometry(w,hh,.03),GLM);gm.position.set(CX+(u1+u2)/2,Y0+(y1+y2)/2,CZ+f);scene.add(gm)}
  else{const x0=f-th/2-.04,x1=f+th/2+.04;
    B('wtr',CT,x0,y1-t,u1-t,x1,y1+t,u2+t,.5,.5,2);B('wtr',CT,x0,y2-t,u1-t,x1,y2+t,u2+t,.5,.5,2);B('wtr',CT,x0,y1-t,u1-t,x1,y2+t,u1+t,.5,2,.5);B('wtr',CT,x0,y1-t,u2-t,x1,y2+t,u2+t,.5,2,.5);
    B('wtr',CT,f-.04,y1,(u1+u2)/2-.03,f+.04,y2,(u1+u2)/2+.03,.3,2,.3);B('wtr',CT,f-.04,(y1+y2)/2-.03,u1,f+.04,(y1+y2)/2+.03,u2,.3,.3,2);
    B('wtr',CT,dir>0?f+th/2:f-th/2-.14,y1-.1,u1-.14,dir>0?f+th/2+.14:f-th/2,y1-.02,u2+.14,.3,.3,2);
    const gm=new THREE.Mesh(new THREE.BoxGeometry(.03,hh,w),GLM);gm.position.set(CX+f,Y0+(y1+y2)/2,CZ+(u1+u2)/2);scene.add(gm)}}
// telhado de duas águas em degraus (cada degrau é um bloco de telhas); ridgeX: cumeeira ao longo de x
function roof(ridgeX,u0,u1,v0,v1,yE,ov,ovU,d,h,T,col){
  const R=(uA,yA,vA,uB,yB,vB)=>ridgeX?B('wsh',col,uA,yA,vA,uB,yB,vB,2.4,1,d+.05):B('wsh',col,vA,yA,uA,vB,yB,uB,d+.05,1,2.4);
  const TR=(u,yA,vA,vB,yB)=>ridgeX?B('wtr',CT,u-.05,yA,vA,u+.04,yB,vB,.2,1,d+.05):B('wtr',CT,vA,yA,u-.05,vB,yB,u+.04,d+.05,1,.2);
  const half=(v1-v0)/2+ov,n=Math.ceil(half/d);
  for(let i=0;i<n;i++){const vs0=v0-ov+i*d,vs1=vs0+d,vn1=v1+ov-i*d,vn0=vn1-d,yt=yE+i*h+h,yb=yt-T;
    if(vs1>=vn0-.001){R(u0-ovU,yb,vs0,u1+ovU,yt,vn1);break}
    R(u0-ovU,yb,vs0,u1+ovU,yt,vs1);R(u0-ovU,yb,vn0,u1+ovU,yt,vn1);
    for(const uu of[u0-ovU,u1+ovU]){TR(uu,yb,vs0,vs1,yt+.05);TR(uu,yb,vn0,vn1,yt+.05)}}
  // empenas (triângulo em degraus, tábuas) nas duas pontas
  for(const uu of [u0,u1]){for(let i=0;i<64;i++){const va=v0+i*d,vb=v1-i*d;if(vb-va<.2)break;const y0=yE+i*h,y1=yE+i*h+h;
    ridgeX?B('wcl',CW,uu-.12,y0,va,uu+.12,y1,vb,.3,1,2.4):B('wcl',CW,va,y0,uu-.12,vb,y1,uu+.12,2.4,1,.3)}}}
// ================= FUNDAÇÃO (pedra) =================
const MX0=-5.5,MX1=3.5,MZ0=-3.5,MZ1=3.5;
B('conc',0x777570,MX0-.12,gmin-Y0-.8,MZ0-.12,MX1+.12,F0-.06,MZ1+.12,2.4,2.4,2.4); // bloco de pedra: tudo sólido sob o piso (sem vãos)
B('wfl',CF,MX0,F0-.06,MZ0,MX1,F0,MZ1,2.4,.1,2.4);
// anexo, cross-gable, varanda: fundações
B('conc',0x777570,3.5,gmin-Y0-.8,-1.8,6.2,F0-.06,2.2,2.4,2.4,2.4);B('wfl',CF,3.5,F0-.06,-1.8,6.2,F0,2.2,2.4,.1,2.4);
B('conc',0x777570,-5.0,gmin-Y0-.8,3.5,-1.0,F0-.06,5.2,2.4,2.4,2.4);B('wfl',CF,-5.0,F0-.06,3.5,-1.0,F0,5.2,2.4,.1,2.4);
// ================= PAREDES DO TÉRREO =================
const TH=.25;
// frente (z=3.5): porta em x 0.5..1.6; janela da varanda em x 2.3..3.2
wall(true,MZ1,-1.0,MX1,F0,G0,TH,'wcl',CW,[[.5,1.6,0,2.2],[2.3,3.2,.9,2.2]],[[.5,1.6]]);
// frente do cross-gable (z=5.2): janela grande (baía)
wall(true,5.2,-5.0,-1.0,F0,G0,TH,'wcl',CW,[[-4.3,-1.7,.8,2.25]],[]);
// laterais do cross-gable
wall(false,-5.0,3.5,5.2,F0,G0,TH,'wcl',CW,[[3.9,4.8,.9,2.2]],[]);wall(false,-1.0,3.5,5.2,F0,G0,TH,'wcl',CW,[],[]);
// frente, trecho à esquerda do cross-gable (z=3.5, x -5.5..-5.0): só parede
wall(true,MZ1,MX0,-5.0,F0,G0,TH,'wcl',CW,[],[]);
// fundos (z=-3.5): porta dos fundos x -3.0..-1.9; janelas
wall(true,MZ0,MX0,MX1,F0,G0,TH,'wcl',CW,[[-3.0,-1.9,0,2.2],[-5.0,-4.0,.9,2.2],[0,1.1,.9,2.2],[2.1,3.1,.9,2.2]],[[-3.0,-1.9]]);
// oeste (x=-5.5): duas janelas; chaminé ao centro
wall(false,MX0,MZ0,MZ1,F0,G0,TH,'wcl',CW,[[-2.7,-1.7,.9,2.2],[1.4,2.4,.9,2.2]],[]);
// leste (x=3.5): abertura para o anexo
wall(false,MX1,MZ0,MZ1,F0,G0,TH,'wcl',CW,[[.0,1.1,0,2.2]],[[.0,1.1]]);
// divisórias internas
wall(false,-1.0,MZ0,MZ1,F0,G0-.2,.14,'wcl',CW,[[.2,1.3,0,2.2]],[[.2,1.3]]);
wall(true,-.6,-1.0,MX1,F0,G0-.2,.14,'wcl',CW,[[1.2,2.3,0,2.2]],[[1.2,2.3]]);
// janelas (molduras e vidros)
win(true,MZ1,2.3,3.2,.9+F0,2.2+F0,1,TH);win(true,5.2,-4.3,-1.7,.8+F0,2.25+F0,1,TH);win(false,-5.0,3.9,4.8,.9+F0,2.2+F0,-1,TH);
win(true,MZ0,-5.0,-4.0,.9+F0,2.2+F0,-1,TH);win(true,MZ0,0,1.1,.9+F0,2.2+F0,-1,TH);win(true,MZ0,2.1,3.1,.9+F0,2.2+F0,-1,TH);
win(false,MX0,-2.7,-1.7,.9+F0,2.2+F0,-1,TH);win(false,MX0,1.4,2.4,.9+F0,2.2+F0,-1,TH);
// ================= PISO DO 2º ANDAR e PAREDES DO 2º ANDAR =================
B('wfl',CF,MX0,G0-.2,MZ0,MX1,G0,MZ1,2.4,.2,2.4);B('wfl',CF,-5.0,G0-.2,3.5,-1.0,G0,5.2,2.4,.2,2.4);
const U0=G0,U1=E1; // paredes de cima: G0..E1
wall(true,MZ1,-1.0,MX1,U0,U1,TH,'wcl',CW,[[.1,1.1,.7,2.0],[2.3,3.3,.7,2.0]],[]);
wall(true,5.2,-5.0,-1.0,U0,U1,TH,'wcl',CW,[[-4.0,-2.0,.7,2.0]],[]);
wall(false,-5.0,3.5,5.2,U0,U1,TH,'wcl',CW,[[3.9,4.8,.7,2.0]],[]);wall(false,-1.0,3.5,5.2,U0,U1,TH,'wcl',CW,[],[]);
wall(true,MZ1,MX0,-5.0,U0,U1,TH,'wcl',CW,[],[]);
wall(true,MZ0,MX0,MX1,U0,U1,TH,'wcl',CW,[[-4.6,-3.6,.7,2.0],[-1.0,0,.7,2.0],[1.6,2.6,.7,2.0]],[]);
wall(false,MX0,MZ0,MZ1,U0,U1,TH,'wcl',CW,[],[]);
wall(false,MX1,MZ0,MZ1,U0,U1,TH,'wcl',CW,[[-.5,.5,.7,2.0]],[]);
win(true,MZ1,.1,1.1,.7+U0,2+U0,1,TH);win(true,MZ1,2.3,3.3,.7+U0,2+U0,1,TH);win(true,5.2,-4,-2,.7+U0,2+U0,1,TH);win(false,-5.0,3.9,4.8,.7+U0,2+U0,-1,TH);
win(true,MZ0,-4.6,-3.6,.7+U0,2+U0,-1,TH);win(true,MZ0,-1,0,.7+U0,2+U0,-1,TH);win(true,MZ0,1.6,2.6,.7+U0,2+U0,-1,TH);win(false,MX1,-.5,.5,.7+U0,2+U0,1,TH);
// colisão do 2º andar não existe (sem escada): o piso fica só de fachada
// cantoneiras e faixa entre andares (madeira escura)
for(const [cx,cz] of [[MX0,MZ0],[MX1,MZ0],[MX0,MZ1],[MX1,MZ1],[-5.0,5.2],[-1.0,5.2]])B('wtr',CT,cx-.1,F0,cz-.1,cx+.1,E1,cz+.1,.3,2.4,.3);
B('wtr',CT,MX0-.06,G0-.14,MZ0-.06,MX1+.06,G0+.1,MZ0+.0,2.4,.3,.3);B('wtr',CT,MX0-.06,G0-.14,MZ1+.0,MX1+.06,G0+.1,MZ1+.06,2.4,.3,.3);
B('wtr',CT,MX0-.06,G0-.14,MZ0,MX0+.0,G0+.1,MZ1,.3,.3,2.4);B('wtr',CT,MX1+.0,G0-.14,MZ0,MX1+.06,G0+.1,MZ1,.3,.3,2.4);
B('wtr',CT,-5.06,G0-.14,5.2,-.94,G0+.1,5.26,2.4,.3,.3);
// ================= TELHADOS =================
roof(true,MX0,MX1,MZ0,MZ1,E1,.55,.45,.125,.14,.35,CS);                       // principal: cumeeira leste-oeste
roof(false,1.5,5.2,-5.0,-1.0,E1,.45,.45,.125,.14,.35,CS);                      // empena frontal (cross-gable): cumeeira norte-sul; entra no telhado principal
// ================= ANEXO (lateral direita, 1 andar) =================
wall(true,2.2,3.5,6.2,F0,F0+2.8,TH,'wcl',CW,[[4.4,5.4,.9,2.0]],[]);wall(true,-1.8,3.5,6.2,F0,F0+2.8,TH,'wcl',CW,[[4.4,5.4,.9,2.0]],[]);
wall(false,6.2,-1.8,2.2,F0,F0+2.8,TH,'wcl',CW,[[-.6,.6,.9,2.0]],[]);
win(true,2.2,4.4,5.4,.9+F0,2+F0,1,TH);win(true,-1.8,4.4,5.4,.9+F0,2+F0,-1,TH);win(false,6.2,-.6,.6,.9+F0,2+F0,1,TH);
B('wfl',CF,3.5,F0+2.8,-1.8,6.2,F0+3.0,2.2,2.4,.2,2.4);
roof(true,3.5,6.2,-1.8,2.2,F0+3.0,.4,.35,.125,.14,.35,CS);
// ================= VARANDA =================
B('wfl',CF,-.9,F0-.3,3.5,3.9,F0+.0,5.5,2.4,.3,2.4);                          // deck de tábuas
for(const px of [-.7,1.4,3.7])B('wtr',CT,px-.1,F0,5.3,px+.1,F0+2.7,5.5,.3,2.4,.3); // pilares
B('wtr',CT,3.7-.1,F0,3.6,3.7+.1,F0+2.7,3.8,.3,2.4,.3);
B('wtr',CT,-.9,F0+2.55,5.25,3.9,F0+2.75,5.55,2.4,.3,.4);                       // viga da frente
// guarda-corpo (corrimão + balaústres), vão da escada em x .2..1.7
const RAIL=(x0,x1)=>{B('wtr',CT,x0,F0+.95,5.3,x1,F0+1.05,5.45,2.4,.2,.2);B('wtr',CT,x0,F0+.1,5.3,x1,F0+.18,5.45,2.4,.2,.2);for(let x=x0+.1;x<x1;x+=.28)B('wtr',CT,x-.03,F0+.18,5.34,x+.03,F0+.95,5.4,.2,1,.2)};
RAIL(-.7,.2);RAIL(1.7,3.7);
B('wtr',CT,3.65,F0+.95,3.6,3.75,F0+1.05,5.45,.2,.2,2);for(let z=3.8;z<5.3;z+=.28)B('wtr',CT,3.69,F0+.18,z-.03,3.73,F0+.95,z+.03,.2,1,.2);
// degraus da escada da varanda
B('wfl',CF,.2,0,5.9,1.7,F0*.5,6.4,2.4,.4,.6);B('wfl',CF,.2,0,5.5,1.7,F0-.01,5.9,2.4,.4,.6); // dois degraus
// telhado da varanda (águas inclinadas contra a parede)
for(let i=0;i<6;i++){const z1=6.0-i*.4,z0=Math.max(3.6,z1-.4),yt=F0+2.78+i*.2;if(z1-z0<.02)continue;B('wsh',CS,-.85,yt-.35,z0,4.1,yt,z1,2.4,.6,.5)}
B('wtr',CT,-.85,F0+2.55,5.95,4.1,F0+2.8,6.05,2.4,.4,.2);
// ================= CHAMINÉ =================
B('cbk',0x5a2e20,-5.4,0,-.5,-4.65,E1+5.3,.5,.8,2.4,.8);
B('cbk',0x5a2e20,-5.5,E1+4.3,-.6,-4.55,E1+4.45,.6,1,.3,1);B('cbk',0x5a2e20,-5.45,E1+5.3,-.55,-4.6,E1+5.5,.55,1,.3,1);
// ================= PORTA DO PORÃO (alçapão inclinado, lado leste dos fundos) =================
B('conc',0x55534e,3.6,gmin-Y0-.3,-3.1,5.4,.4,-2.0,2.4,.5,2.4);
for(let i=0;i<4;i++)B('wfl',CF,3.7+i*.4,.4,-3.0,3.7+i*.4+.36,.4+.3-i*.06,-2.1,.5,.4,1.2);
SOL(3.6,-3.1,5.4,-2.0);
// ================= CERCA DO QUINTAL (estacas) =================
function fence(x0,z0,x1,z1,gap){const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),hx=Math.abs(dx)>Math.abs(dz),lo=hx?Math.min(x0,x1):Math.min(z0,z1),hi=hx?Math.max(x0,x1):Math.max(z0,z1),f=hx?z0:x0,CF2=0x4a3d2c;
  const inGap=u=>gap&&u>gap[0]-.05&&u<gap[1]+.05;
  const P=(u,w,h)=>{if(inGap(u))return;hx?B('wfe',CF2,u-w,0,f-w,u+w,h,f+w,.2,1.4,.2):B('wfe',CF2,f-w,0,u-w,f+w,h,u+w,.2,1.4,.2)};
  for(let u=lo;u<=hi+.01;u+=1.8)P(u,.07,1.35);                                  // mourões
  for(let u=lo+.1,k=0;u<hi;u+=.2,k++)P(u,.04,1.0+.1*((k*7919)%5)/4);          // estacas
  const sg=(a,b)=>{if(b-a<.05)return;if(hx){B('wfe',CF2,a,.3,f-.05,b,.42,f+.05,2.4,.2,.1);B('wfe',CF2,a,.8,f-.05,b,.92,f+.05,2.4,.2,.1);SOL(a,f-.08,b,f+.08)}
    else{B('wfe',CF2,f-.05,.3,a,f+.05,.42,b,.1,.2,2.4);B('wfe',CF2,f-.05,.8,a,f+.05,.92,b,.1,.2,2.4);SOL(f-.08,a,f+.08,b)}};
  if(gap){sg(lo,gap[0]);sg(gap[1],hi)}else sg(lo,hi)}
fence(-17,-10,8,-10);fence(-17,-10,-17,8);fence(8,-10,8,8);fence(-17,8,8,8,[.2,1.7]);
// ================= GALPÃO (canto noroeste do quintal, tábuas escuras e gastas) =================
{const sx0=-16.4,sx1=-13.2,sz0=-9.4,sz1=-6.2,sh=2.4;
  B('conc',0x55534e,sx0-.1,gmin-Y0-.5,sz0-.1,sx1+.1,.2,sz1+.1,2.4,.5,2.4);
  wall(true,sz1,sx0,sx1,.2,.2+sh,.2,'wsd',0x5a4630,[[-15.0,-14.0,0,2.0]],[[-15.0,-14.0]]);wall(true,sz0,sx0,sx1,.2,.2+sh,.2,'wsd',0x5a4630,[],[]);
  wall(false,sx0,sz0,sz1,.2,.2+sh,.2,'wsd',0x5a4630,[[-8.4,-7.4,.8,1.8]],[]);wall(false,sx1,sz0,sz1,.2,.2+sh,.2,'wsd',0x5a4630,[],[]);
  roof(true,sx0,sx1,sz0,sz1,.2+sh,.35,.3,.125,.15,.32,CS);
  win(false,sx0,-8.4,-7.4,1.0,1.8,-1,.2)}
// ================= TERRA BATIDA (quintal e caminho) =================
{const dm=new THREE.MeshStandardMaterial({color:0x5c4630,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  const patch=(x0,z0,x1,z1,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1-x0),.04,Math.abs(z1-z0)),dm);m.position.set(CX+(x0+x1)/2,Y0+(y||.02),CZ+(z0+z1)/2);m.receiveShadow=true;scene.add(m)};
  patch(-16.8,-9.8,7.8,7.8);patch(.1,5.9,1.8,8.2);patch(-1.5,8.0,3.5,16)}
// folhas de porta (abertas contra o batente)
B('wtr',CT,.5,F0,3.6,.57,F0+2.1,4.7,.3,2.4,1.2);B('wtr',CT,-3.0,F0,-3.4,-2.93,F0+2.1,-2.3,.3,2.4,1.2);
// rodapé interno
B('wtr',CT,-5.375,F0,MZ0+.12,-5.3,F0+.13,MZ1-.12,.2,.2,2.4);B('wtr',CT,-5.3,F0,MZ0+.125,-5.0,F0+.001,MZ0+.125,.2,.2,.2);
B('wtr',CT,MZ0+.0-.0,F0,MZ0+.125,MX1-.12,F0+.13,MZ0+.2,2.4,.2,.2);B('wtr',CT,MX1-.125,F0,MZ0+.12,MX1-.05,F0+.13,MZ1-.12,.2,.2,2.4);
// ================= MOBILIA do térreo (blocos de madeira) =================
B('wtr',CT,-5.2,F0,-3.3,-4.3,F0+1.0,-1.5,1,1.2,2);B('wtr',CT,-5.3,F0+1.0,-3.3,-4.2,F0+1.1,-1.5,1,.2,2); // cômoda
B('wfl',CF,-3.4,F0,-.4,-2.0,F0+.75,.9,1.6,.8,1.4);B('wfl',CF,-3.5,F0+.75,-.5,-1.9,F0+.82,1.0,1.8,.1,1.6);  // mesa
for(const [x,z] of [[-3.7,-.1],[-1.7,-.1],[-2.7,1.3],[-2.7,-.9]])B('wtr',CT,x-.22,F0,z-.22,x+.22,F0+.45,z+.22,.5,.6,.5);
B('wfl',CF,2.3,F0,-3.3,3.4,F0+.9,-2.4,1.2,1,1);B('wtr',CT,2.3,F0+.9,-3.3,3.4,F0+1.0,-2.4,1.2,.2,1);        // fogão/bancada
B('wtr',CT,0,F0,-3.3,1.9,F0+.9,-2.7,2,1,.7);
B('wfl',CF,-5.2,F0,1.6,-4.4,F0+.9,3.2,1,1,2);B('wtr',CT,-5.2,F0+.9,1.6,-4.4,F0+1.2,3.2,1,.4,2);                  // sofá
// ================= piso interno / altura =================
// o piso do térreo (FY) é um degrau acima do chão: groundAt devolve FY dentro da casa (suavizado pelo groundSmooth do mapa)
{const G=MAP.groundAt;MAP.groundAt=function(x,z,py){const g=G(x,z,py);
    if((x>CX+MX0&&x<CX+MX1&&z>CZ+MZ0&&z<CZ+MZ1)||(x>CX-5.0&&x<CX-1.0&&z>CZ+3.5&&z<CZ+5.2)||(x>CX+3.5&&x<CX+6.2&&z>CZ-1.8&&z<CZ+2.2)||(x>CX-.9&&x<CX+3.9&&z>CZ+3.5&&z<CZ+5.5))return Math.max(g,FY);
    if(x>CX+.2&&x<CX+1.7&&z>CZ+5.5&&z<CZ+6.4)return Math.max(g,z>CZ+5.9?Y0+F0*.5:FY);
    return g}}
window.CASA_BR={cx:CX,cz:CZ,y0:Y0,floor:FY,gmin,gmax};
})();
