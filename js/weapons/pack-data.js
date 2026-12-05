// [HORNCAM] js/weapons/pack-data.js — catálogo das armas do pack (Weapons.fbx), carregador do FBX e miniaturas para a tela de loadout
// Os modelos vêm deitados no eixo Z com o cano para +Z e unidades em cm; o jogo usa cano em -Z e metros (ver pack.js).
// Atributos: n nome · m malha · mg carregador (filho da malha) · L comprimento em metros · cap carregador · res reserva · rate tempo entre tiros (s)
// auto = rajada · rk coice · t tipo (pistol|smg|rifle|lmg|sniper|shotgun|minigun) · pel chumbos por tiro · d dano · r cadência · c controle (1-5, barras da tela de loadout)
const PK_DEFS=[
  {k:'Glock17',n:'GLOCK 17',m:'Glock17',mg:'Pistol_Magazine_2',L:.22,cap:17,res:85,rate:.11,auto:false,rk:.035,t:'pistol',pel:1,d:2,r:3,c:5},
  {k:'M1911',n:'M1911',m:'M1911',mg:'Pistol_Magazine',L:.23,cap:8,res:48,rate:.16,auto:false,rk:.05,t:'pistol',pel:1,d:3,r:2,c:4},
  {k:'Deagle',n:'DESERT EAGLE',m:'Deagle',mg:'Pistol_Magazine_3',L:.27,cap:7,res:35,rate:.3,auto:false,rk:.11,t:'pistol',pel:1,d:5,r:1,c:3},
  {k:'LugerP08',n:'LUGER P08',m:'LugerP08',mg:'LugerP08_Magazine',L:.23,cap:8,res:48,rate:.2,auto:false,rk:.05,t:'pistol',pel:1,d:3,r:2,c:3},
  {k:'Usp45',n:'USP .45 SILENC.',m:'Usp45_Silenced',mg:'Pistol_Magazine_4',L:.30,cap:12,res:60,rate:.14,auto:false,rk:.04,t:'pistol',pel:1,d:3,r:3,c:5},
  {k:'Mp5K',n:'MP5K',m:'Mp5K',mg:'Mp5K_Magazine',L:.40,cap:30,res:150,rate:.065,auto:true,rk:.02,t:'smg',pel:1,d:2,r:5,c:5},
  {k:'Uzi',n:'UZI',m:'Uzi',mg:'Uzi_Magazine',L:.45,cap:32,res:160,rate:.06,auto:true,rk:.022,t:'smg',pel:1,d:2,r:5,c:4},
  {k:'P90',n:'P90',m:'P90',mg:'P90_Magazine',L:.50,cap:50,res:200,rate:.068,auto:true,rk:.018,t:'smg',pel:1,d:2,r:5,c:5},
  {k:'Kriss',n:'KRISS VECTOR',m:'Kriss_Vector',mg:'Kriss_Vector_Magazine',L:.50,cap:25,res:150,rate:.05,auto:true,rk:.016,t:'smg',pel:1,d:2,r:5,c:4},
  {k:'Sten',n:'STEN',m:'Sten',mg:'StenMagazine',L:.76,cap:32,res:128,rate:.1,auto:true,rk:.026,t:'smg',pel:1,d:2,r:3,c:3},
  {k:'PPHS',n:'PPSH-41',m:'PPHS',mg:'PPHS_Magazine',L:.84,cap:71,res:213,rate:.075,auto:true,rk:.025,t:'smg',pel:1,d:3,r:4,c:5},
  {k:'AK47',n:'AK-47',m:'AK47',mg:'AK47_Magazine_Out',L:.88,cap:30,res:120,rate:.1,auto:true,rk:.032,t:'rifle',pel:1,d:4,r:3,c:3},
  {k:'M16A4',n:'M16A4',m:'M16A4',mg:'M16A4_Magazine',L:1.0,cap:30,res:120,rate:.085,auto:true,rk:.026,t:'rifle',pel:1,d:3,r:4,c:4},
  {k:'G36',n:'G36',m:'G36',mg:'G36_Magazine',L:.80,cap:30,res:120,rate:.085,auto:true,rk:.024,t:'rifle',pel:1,d:3,r:4,c:5},
  {k:'ScarH',n:'SCAR-H',m:'ScarH',mg:'ScarH_Magazine',L:.90,cap:20,res:100,rate:.095,auto:true,rk:.04,t:'rifle',pel:1,d:4,r:3,c:3},
  {k:'XM8',n:'XM8',m:'XM8',mg:'XM8_Magazine',L:.80,cap:30,res:120,rate:.08,auto:true,rk:.022,t:'rifle',pel:1,d:3,r:4,c:5},
  {k:'FN2000',n:'FN2000',m:'FN2000',mg:'FN2000_Magazine',L:.70,cap:30,res:120,rate:.075,auto:true,rk:.022,t:'rifle',pel:1,d:3,r:4,c:5},
  {k:'Famas',n:'FAMAS',m:'Famas',mg:'Famas_Magazine',L:.75,cap:25,res:100,rate:.07,auto:true,rk:.022,t:'rifle',pel:1,d:3,r:5,c:4},
  {k:'M1Garand',n:'M1 GARAND',m:'M1Garand',mg:null,L:1.1,cap:8,res:48,rate:.28,auto:false,rk:.07,t:'rifle',pel:1,d:4,r:2,c:3},
  {k:'Spas12',n:'SPAS-12',m:'Spas_12',mg:null,L:.95,cap:8,res:32,rate:.7,auto:false,rk:.1,t:'shotgun',pel:9,d:5,r:1,c:3},
  {k:'AA12',n:'AA-12',m:'AA12',mg:'AA12_Magazine_Out',L:.95,cap:20,res:60,rate:.18,auto:true,rk:.07,t:'shotgun',pel:8,d:4,r:3,c:3},
  {k:'M249',n:'M249',m:'M249',mg:'M249_Magazine',ex:['M249_Top'],L:1.0,cap:100,res:300,rate:.075,auto:true,rk:.02,t:'lmg',pel:1,d:3,r:4,c:5},
  {k:'M60',n:'M60',m:'M60',mg:'M60_Magazine',ex:['M60_Top'],L:1.1,cap:100,res:300,rate:.1,auto:true,rk:.03,t:'lmg',pel:1,d:4,r:3,c:5},
  {k:'Minigun',n:'MINIGUN',m:'Minigun',mg:null,ex:['Minigun_Front'],L:.5,oy:.09,cap:300,res:900,rate:.032,auto:true,rk:.012,t:'minigun',pel:1,d:2,r:5,c:5},
  {k:'L115',n:'L115 AWP',m:'L115_Awp',mg:'L115_Awp_Magazine',L:1.2,cap:5,res:30,rate:1.1,auto:false,rk:.14,t:'sniper',pel:1,d:5,r:1,c:3},
  {k:'Barrett',n:'BARRETT M82',m:'Barett',mg:'Barett_Magazine',L:1.3,cap:10,res:40,rate:.9,auto:false,rk:.2,t:'sniper',pel:1,d:5,r:1,c:3},
  {k:'VSS',n:'VSS VINTOREZ',m:'VSS_Sniper',mg:'VSS_Sniper_Magazine',L:.9,cap:20,res:80,rate:.12,auto:false,rk:.03,t:'sniper',pel:1,d:3,r:3,c:5}
];
const PK_BY=Object.fromEntries(PK_DEFS.map(d=>[d.k,d]));
const PK_PAL=[0x23272b,0x3a3f45,0x14161a,0x555b62,0x2d2418,0x6b4a2a]; // metal/polímero/madeira (o FBX vem todo cinza)
// ---- carregamento do FBX (dinâmico: fflate + NURBS + FBXLoader do vendor; no artefato o .fbx vira base64 em assets/b64/Weapons.js) ----
let _pkP=null;
function pkScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
function pkLoad(){
  if(_pkP)return _pkP;
  return _pkP=(async()=>{
    if(!THREE.FBXLoader)for(const f of ['fflate.min.js','NURBSUtils.js','NURBSCurve.js','FBXLoader.js'])await pkScript('js/vendor/'+f);
    const L=new THREE.FBXLoader();
    let g;
    try{g=await new Promise((a,b)=>L.load('assets/Weapons.fbx',a,undefined,b))}
    catch(e){await pkScript('assets/b64/Weapons.js');const b=atob(window.IOD_FBX),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);g=L.parse(u.buffer,'')}
    g.updateMatrixWorld(true);const by={};g.traverse(n=>{by[n.name]=n});
    const out={};for(const d of PK_DEFS)out[d.k]=pkBuild(d,by);
    return out})()}
// monta a arma (+ carregador separado) em coordenadas do jogo: cano em -Z, topo em +Y, metros, origem na base da empunhadura
function pkBuild(d,by){
  const w=by[d.m];if(!w)return null;
  const mats=(Array.isArray(w.material)?w.material:[w.material]).map((m,i)=>new THREE.MeshStandardMaterial({color:PK_PAL[i%PK_PAL.length],roughness:.55,metalness:.55}));
  const bake=o=>{o.updateWorldMatrix(true,false);const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.rotateY(Math.PI);return g};
  const gw=bake(w);gw.computeBoundingBox();const bb=gw.boundingBox.clone();
  const s=d.L/(bb.max.z-bb.min.z);
  const pa=gw.attributes.position,n=pa.count,ys=new Float32Array(n);for(let i=0;i<n;i++)ys[i]=pa.getY(i);
  const sorted=Array.from(ys).sort((a,b)=>a-b),yc=sorted[Math.floor(n*.03)];
  let gz=0,gc=0;for(let i=0;i<n;i++)if(ys[i]<=yc){gz+=pa.getZ(i);gc++}gz/=gc||1;
  const ax=(bb.max.x+bb.min.x)/2,ay=bb.min.y,az=gz;
  let fy=0,fc=0;const zf=bb.min.z+(bb.max.z-bb.min.z)*.04;for(let i=0;i<n;i++)if(pa.getZ(i)<=zf){fy+=pa.getY(i);fc++}
  const info={len:(bb.max.z-bb.min.z)*s,muzzleZ:(bb.min.z-az)*s,rearZ:(bb.max.z-az)*s,topY:(bb.max.y-ay)*s,muzzleY:((fc?fy/fc:(bb.max.y+bb.min.y)/2)-ay)*s,magPos:null,magBottom:0};
  const fix=g=>{g.translate(-ax,-ay,-az);g.scale(s,s,s);return g};
  const grp=new THREE.Group();
  const body=new THREE.Mesh(fix(gw),mats.length>1?mats:mats[0]);body.frustumCulled=false;grp.add(body);
  let mag=null;
  if(d.mg&&by[d.mg]){const gm=fix(bake(by[d.mg]));gm.computeBoundingBox();mag=new THREE.Mesh(gm,new THREE.MeshStandardMaterial({color:0x1c1f23,roughness:.6,metalness:.5}));mag.frustumCulled=false;grp.add(mag);info.magPos=gm.boundingBox.getCenter(new THREE.Vector3());info.magBottom=gm.boundingBox.min.y}
  const extra=[];
  for(const nm of d.ex||[]){const o=by[nm];if(!o)continue;const ge=fix(bake(o));ge.computeBoundingBox();const c=ge.boundingBox.getCenter(new THREE.Vector3());ge.translate(-c.x,-c.y,-c.z);
    const me=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({color:0x2e3338,roughness:.5,metalness:.65}));me.position.copy(c);me.frustumCulled=false;grp.add(me);extra.push(me)}
  return {grp,body,mag,extra,info}}
// ---- miniaturas (renderizadas uma vez, perfil de lado) ----
function pkThumbs(packs,size){
  const cv=document.createElement('canvas');cv.width=size*2;cv.height=size;
  const rd=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});rd.setSize(size*2,size,false);
  const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xdfe8ff,0x303030,1.25));const dl=new THREE.DirectionalLight(0xffffff,1.2);dl.position.set(4,3,2);sc.add(dl);
  const out={};
  for(const d of PK_DEFS){const p=packs[d.k];if(!p)continue;
    const g=p.grp.clone();const bb=new THREE.Box3().setFromObject(g),c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());g.position.sub(c);
    sc.add(g);const R=Math.max(sz.z/2*1.1,sz.y*1.05);const cam=new THREE.OrthographicCamera(-R,R,R/2,-R/2,-10,10);cam.position.set(5,0,0);cam.lookAt(0,0,0);
    rd.setClearColor(0,0);rd.render(sc,cam);out[d.k]=cv.toDataURL('image/png');sc.remove(g)}
  rd.dispose();return out}
