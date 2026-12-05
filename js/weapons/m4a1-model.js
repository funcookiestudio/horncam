// [HORNCAM] js/weapons/m4a1-model.js — modelo e rig da M4A1/MK4: materiais, arma procedural, OBJ opcional, lança-granadas, lanterna da arma, cartucho, braços e polegar
// mkMag fica aqui (antes dependia de hoisting do arquivo único e é usada logo abaixo)
function mkMag(p){for(let i=0;i<4;i++)bx(.03,.036,.052,0,-.018-.034*i,-.0025*i*i,gry,p,i*.07);bx(.032,.008,.056,0,-.14,-.0225,blk,p,.21);}
// ---------- M4A1 ----------
camera.near=.03; camera.updateProjectionMatrix();
const rim=new THREE.PointLight(0xffffff,.5,2); rim.position.set(0,.1,.2); camera.add(rim);
const MT=(c,r=.55,m=.25)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const blk=MT(0x1a1a1a),gry=MT(0x2c2e30),glove=MT(0x23271f,.9,0),sleeve=MT(0x2b3a2b,.95,0);
const gun=new THREE.Group(); camera.add(gun);
// Geometria antiga de arma fica como fallback até o OBJ tático terminar de carregar.
const legacyWeapon=new THREE.Group(); gun.add(legacyWeapon);
let mk4WeaponLoaded=false;
function bx(w,h,d,x,y,z,mat,p=legacyWeapon,rx=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.x=rx;p.add(m);return m;}
function cy(r,l,x,y,z,mat,p=legacyWeapon){const g=new THREE.CylinderGeometry(r,r,l,14);g.rotateX(Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);p.add(m);return m;}
bx(.045,.07,.2,0,-.012,0,blk); bx(.05,.055,.27,0,.035,-.02,gry); bx(.026,.01,.27,0,.066,-.03,blk);
cy(.03,.3,0,.012,-.31,gry); cy(.008,.2,0,.014,-.55,blk); cy(.013,.07,0,.014,-.66,blk);
// MK4 Tactical OBJ: eixo longo original X convertido para o eixo de mira -Z do jogo.
// A caixa delimitadora centraliza o modelo e a escala o ajusta ao rig FPS existente.
const mk4Pivot=new THREE.Group(); mk4Pivot.name='MK4_Tactical_Model'; gun.add(mk4Pivot);
function loadMK4TacticalNow(){
  if(!THREE.MTLLoader||!THREE.OBJLoader){console.warn('Loaders OBJ/MTL indisponíveis; mantendo arma de fallback.');return;}
  const assetPath='assets/';
  const mtlLoader=new THREE.MTLLoader();
  // Three.js r128 MTLLoader usa setResourcePath() (setTexturePath não existe).
  // O caminho é relativo ao index.html, portanto funciona também no GitHub Pages.
  mtlLoader.setPath(assetPath);
  if(typeof mtlLoader.setResourcePath==='function') mtlLoader.setResourcePath(assetPath);
  mtlLoader.load('MK4 Tactical.mtl', materials=>{
    materials.preload();
    const objLoader=new THREE.OBJLoader(); objLoader.setMaterials(materials); objLoader.setPath(assetPath);
    objLoader.load('MK4 Tactical.obj', object=>{
      object.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(object), center=bounds.getCenter(new THREE.Vector3());
      object.rotation.y=-Math.PI/2;
      object.position.copy(center).negate().applyAxisAngle(new THREE.Vector3(0,1,0),-Math.PI/2);
      object.traverse(node=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=true;
        const mats=Array.isArray(node.material)?node.material:[node.material];
        mats.forEach(mat=>{if(mat.map){mat.map.anisotropy=ANISO;mat.map.minFilter=THREE.LinearMipmapLinearFilter;mat.map.magFilter=THREE.LinearFilter;}
          if(mat.bumpMap){mat.bumpMap.anisotropy=ANISO;mat.bumpScale=.035;} mat.needsUpdate=true;});
      }});
      mk4Pivot.add(object); mk4Pivot.scale.setScalar(.20); mk4Pivot.position.set(0,.018,-.12);
      legacyWeapon.visible=false; mk4WeaponLoaded=true;
      // calibra a boca do cano: pega os vértices mais à frente do modelo (no espaço da arma) e leva o clarão/traçante para o centro deles
      try{mk4Pivot.updateMatrixWorld(true);gun.updateMatrixWorld(true);
        const inv=new THREE.Matrix4().copy(gun.matrixWorld).invert(),vv=new THREE.Vector3(),MM=new THREE.Matrix4();let zMin=1e9,sx=0,sy=0,cn=0;
        const walk=cb=>object.traverse(nd=>{if(!nd.isMesh||!nd.geometry||!nd.geometry.attributes.position)return;const pa=nd.geometry.attributes.position;MM.multiplyMatrices(inv,nd.matrixWorld);
          for(let i=0;i<pa.count;i++){vv.fromBufferAttribute(pa,i).applyMatrix4(MM);cb(vv)}});
        walk(v=>{if(v.z<zMin)zMin=v.z});
        walk(v=>{if(v.z<zMin+.012){sx+=v.x;sy+=v.y;cn++}});
        if(cn)fl.position.set(sx/cn,sy/cn,zMin-.012);
      }catch(err){console.warn('Calibração da boca do cano falhou:',err)}
      // O carregador do OBJ substitui o carregador procedural; o grupo continua no rig para preservar a animação de recarga.
      mag.clear(); mag2.clear();
      console.info('MK4 Tactical carregada',bounds.getSize(new THREE.Vector3()));
    },undefined,error=>{console.error('Falha ao carregar MK4 Tactical OBJ:',error);legacyWeapon.visible=true;});
  },undefined,error=>{console.error('Falha ao carregar materiais MK4:',error);legacyWeapon.visible=true;});
}
// o modelo é opcional: só baixa os loaders (OBJ/MTL) se o arquivo existir no servidor; sem ele fica a arma procedural, sem requisições à toa
function loadMK4Tactical(){
  const get=u=>new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=u;sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)});
  fetch('assets/MK4 Tactical.obj',{method:'HEAD'}).then(r=>{if(!r.ok)throw 0;
    return get('js/vendor/MTLLoader.js').then(()=>get('js/vendor/OBJLoader.js'))})
    .then(loadMK4TacticalNow).catch(()=>{});
}
loadMK4Tactical();
// Lança-granadas tubular sob o cano: corpo, boca reforçada, anéis e conjunto de carregamento.
const glMat=MT(0x242729,.48,.72),glEdge=MT(0x45494a,.38,.78),glDark=MT(0x101213,.72,.35);
const launcher=new THREE.Group(); launcher.position.set(0,-.047,-.405); gun.add(launcher);
let launcherEquipped=true;
// O eixo do cilindro acompanha o cano principal (eixo Z, apontado para -Z).
const launcherHinge=new THREE.Group(); launcherHinge.position.z=-.165; launcher.add(launcherHinge);
const launcherTube=new THREE.Group(); launcherTube.position.z=.165; launcherHinge.add(launcherTube);
cy(.031,.34,0,0,0,glMat,launcherTube);
cy(.034,.018,0,0,-.164,glEdge,launcherTube);
cy(.025,.012,0,0,-.176,glDark,launcherTube);
cy(.034,.014,0,0,.165,glEdge,launcherTube);
// A extremidade traseira (+Z) é a entrada de recarga: aro aberto, sem tampa sólida.
const breechEntryRing=new THREE.Mesh(new THREE.TorusGeometry(.025,.0028,8,24),glDark);
breechEntryRing.position.set(0,0,.176); launcherTube.add(breechEntryRing);
// Trilhos de fixação e abraçadeiras ao redor do tubo.
for(const z of [-.115,.105]){cy(.036,.012,0,0,z,glEdge,launcherTube);}
const launcherRail=bx(.018,.018,.24,.037,.018,0,glDark,launcherTube); launcherRail.rotation.z=.08;
const launcherLatch=bx(.018,.026,.045,.037,-.006,.115,glEdge,launcherTube); launcherLatch.rotation.x=.18;
const iron=[bx(.012,.087,.012,0,.0615,-.5,blk),bx(.022,.014,.032,0,.025,-.5,blk),bx(.008,.03,.012,-.013,.08,.07,blk),bx(.008,.03,.012,.013,.08,.07,blk)];
cy(.019,.16,0,.025,.17,gry); bx(.04,.07,.09,0,0,.22,blk);
bx(.03,.085,.04,0,-.075,.075,blk,gun,-.35); bx(.04,.03,.07,0,-.045,-.04,blk);
// Lanterna tática acoplada ao lado do handguard; acompanha o estado da tecla 1.
const flashlightAttachment=new THREE.Group();flashlightAttachment.position.set(.052,.012,-.39);gun.add(flashlightAttachment); // lateral DIREITA do cano; sempre visível
const flashlightBody=new THREE.Mesh(new THREE.CylinderGeometry(.012,.014,.105,12),MT(0x171a1b,.42,.72));flashlightBody.rotation.x=Math.PI/2;flashlightBody.position.z=-.005;flashlightAttachment.add(flashlightBody);
const flashlightLens=new THREE.Mesh(new THREE.CircleGeometry(.010,16),new THREE.MeshBasicMaterial({color:0x3a4442,transparent:true,opacity:.9}));flashlightLens.position.z=-.059;flashlightAttachment.add(flashlightLens);
const flashlightRing=new THREE.Mesh(new THREE.TorusGeometry(.012,.002,6,16),MT(0x55595a,.35,.8));flashlightRing.position.z=-.059;flashlightAttachment.add(flashlightRing);
// A luz sai da lanterna da arma (acompanha recuo, mira e a pose de encosto); a luz parte um pouco à frente da lente
const FL_LENS=new THREE.Vector3(.052,.012,-.47);
gun.add(flash);gun.add(flash.target);flash.position.copy(FL_LENS);flash.target.position.set(FL_LENS.x,FL_LENS.y,-8);
const ch=bx(.026,.012,.035,0,.073,.115,blk);
const mag=new THREE.Group(); mag.position.set(0,-.05,-.07); mag.rotation.x=.12; gun.add(mag); mkMag(mag);
const cuff=MT(0x14161a,.8,0),pad=MT(0x1b1d1a,.7,.1);
function ball(c,r,s,mat,p){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),mat);m.position.fromArray(c);m.scale.set(s[0],s[1],s[2]);p.add(m);return m;}
function chain(pts,r,mat,p,tp=.9){let rr=r;const S=(c,q)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(q,10,8),mat);s.position.fromArray(c);p.add(s);};S(pts[0],rr);
  for(let i=1;i<pts.length;i++){const A=new THREE.Vector3().fromArray(pts[i-1]),B=new THREE.Vector3().fromArray(pts[i]),d=B.clone().sub(A),L=d.length(),r2=rr*tp;
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,rr,L,10),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());p.add(m);S(pts[i],r2);rr=r2;}}
const rh=new THREE.Group(); gun.add(rh);
ball([.008,-.075,.108],.028,[.85,1.5,.8],glove,rh);
ball([.02,-.05,.118],.02,[1.2,.7,1.4],pad,rh);
for(let i=0;i<3;i++){const y=-.062-.017*i,z=i*.005;chain([[.022,y,.1+z],[.022,y,.05+z],[0,y,.04+z],[-.017,y,.058+z]],.0088-.0004*i,glove,rh,.93);}
chain([[.022,-.05,.09],[.024,-.04,.05],[.026,-.031,.015]],.0085,glove,rh,.93);
chain([[-.01,-.045,.105],[-.024,-.04,.07],[-.03,-.03,.03]],.0095,glove,rh,.93);
chain([[.025,-.075,.14],[.032,-.085,.18]],.031,cuff,rh,1.02);
chain([[.032,-.085,.18],[.12,-.21,.54]],.034,sleeve,rh,1.15);
const LH=new THREE.Vector3(0,-.022,-.3);
const lh=new THREE.Group(); lh.position.set(0,-.075,-.355); gun.add(lh);
// Cartucho explosivo 40 mm: corpo cilíndrico, ogiva arredondada e base metálica.
const grenadeProp=new THREE.Group(); grenadeProp.position.set(-.16,-.22,-.20); grenadeProp.rotation.set(0,0,0); grenadeProp.visible=false; gun.add(grenadeProp);
const roundMat=MT(0x596247,.72,.22), brassMat=MT(0x887044,.32,.78), roundDark=MT(0x30352b,.62,.35);
const grenadeBody=new THREE.Mesh(new THREE.CylinderGeometry(.0185,.0195,.086,16,1),roundMat); grenadeBody.rotation.x=Math.PI/2; grenadeProp.add(grenadeBody);
const grenadeNose=new THREE.Mesh(new THREE.SphereGeometry(.0185,16,10,0,Math.PI*2,0,Math.PI/2),roundMat); grenadeNose.rotation.x=-Math.PI/2; grenadeNose.position.z=-.043; grenadeProp.add(grenadeNose);
const grenadeBase=new THREE.Mesh(new THREE.CylinderGeometry(.0195,.0195,.012,16),brassMat); grenadeBase.rotation.x=Math.PI/2; grenadeBase.position.z=.047; grenadeProp.add(grenadeBase);
const grenadeRim=new THREE.Mesh(new THREE.TorusGeometry(.019,.0028,6,16),brassMat); grenadeRim.position.z=.052; grenadeProp.add(grenadeRim);
const grenadeBand=new THREE.Mesh(new THREE.TorusGeometry(.019,.0015,5,16),roundDark); grenadeBand.position.z=.022; grenadeProp.add(grenadeBand);
const fg=new THREE.Group(); fg.position.set(0,.034,-.01); lh.add(fg);
ball([-.032,.01,0],.026,[.8,.8,1.7],glove,lh);
ball([-.03,.028,0],.02,[.9,.6,1.6],pad,lh);
[-.04,-.014,.012,.036].forEach((z,i)=>{const R=.0385,pts=[195,245,295,345,35].map(a=>[R*Math.cos(a*Math.PI/180),R*Math.sin(a*Math.PI/180),z]);chain(pts,.0085-.0006*i,glove,fg,.95);});
chain([[-.036,.02,.04],[-.04,.04,-.01],[-.036,.055,-.05]],.0095,glove,lh,.93);
chain([[-.034,0,.045],[-.04,-.012,.085]],.03,cuff,lh,1.02);
// O antebraço não fica mais rigidamente preso ao punho: os segmentos
// são atualizados em espaço da arma para o cotovelo acompanhar a mão.
const armShoulder=new THREE.Vector3(-.16,-.225,.105);
function makeArmBone(r1,r2){const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,1,12),sleeve);gun.add(m);return m;}
const upperArmBone=makeArmBone(.037,.033), foreArmBone=makeArmBone(.032,.027);
const elbowJoint=new THREE.Mesh(new THREE.SphereGeometry(.031,12,10),sleeve);gun.add(elbowJoint);
function poseArmBone(mesh,a,b){const d=b.clone().sub(a),len=d.length();mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());mesh.scale.set(1,len,1);}

// Polegar articulado visualmente: durante a inserção, a ponta encosta na base traseira do cartucho.
const loadingThumb=new THREE.Group(); loadingThumb.visible=false; lh.add(loadingThumb);
const thumbMat=glove;
const thumbRoot=new THREE.Mesh(new THREE.SphereGeometry(.0105,10,8),thumbMat); loadingThumb.add(thumbRoot);
const thumbLink=new THREE.Mesh(new THREE.CylinderGeometry(.0075,.010,1,10),thumbMat); loadingThumb.add(thumbLink);
const thumbTip=new THREE.Mesh(new THREE.SphereGeometry(.009,10,8),thumbMat); loadingThumb.add(thumbTip);
const mag2=new THREE.Group(); mag2.position.set(0,.042,-.01); mag2.rotation.x=.12; mag2.visible=false; lh.add(mag2); mkMag(mag2);
const fl=new THREE.Group(); fl.position.set(0,.014,-.71); fl.visible=false; gun.add(fl);
const fm=new THREE.MeshBasicMaterial({color:0xffc070,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
for(let i=0;i<2;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(.16,.16),fm);p.rotation.z=i*Math.PI/4;fl.add(p);}
const fli=new THREE.PointLight(0xffa040,0,10); fli.position.copy(fl.position); gun.add(fli); // luz fora do grupo do clarão: fica sempre na cena (intensidade 0) → nº de luzes constante, sem recompilar programas a cada tiro
