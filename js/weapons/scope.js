// [HORNCAM] js/weapons/scope.js — luneta das snipers: o zoom acontece DENTRO da lente (imagem de uma 2ª câmera), a câmera do jogador não muda de zoom
//  · ao mirar (botão direito / MIRAR) a arma sobe até a lente da luneta ficar no centro da tela; o resto da tela continua em FOV normal
//  · a lente mostra a cena renderizada por uma câmera estreita (zoom real = Z×) numa textura pequena (PC 512 px, celular 320 px); só desenha enquanto você mira
//  · retículo desenhado na própria lente; tecla Z (ou toque longo na MIRA) alterna entre 2 níveis de zoom; a sensibilidade cai com o zoom
//  · desligar: localStorage iod_luneta = '0' (volta ao comportamento antigo: sem zoom)
const SCOPE={ads:0,tf:new THREE.Vector3(),zi:0,built:{},cur:null,sens:1,fr:0,on:true};
try{if(localStorage.getItem('iod_luneta')==='0')SCOPE.on=false}catch(e){}
// z = [zoom 1, zoom 2]; zone = faixa do eixo Z (cano) onde fica a luneta no modelo, para achar a ponta traseira da lente
const SC_DEF={L115:{z:[10,16,25],zone:[-.6,-.05]},Barrett:{z:[8,12,16],zone:[.18,.57]},VSS:{z:[8],zone:[-.4,-.05]}};
const SC_MOB=(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)||Math.min(innerWidth,innerHeight)<500;
// distância olho→lente ao mirar: ri/.2 (≈ lente com ~40% da altura da tela); define o tamanho da lente na tela
SCOPE.rt=new THREE.WebGLRenderTarget(SC_MOB?320:512,SC_MOB?320:512,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
SCOPE.cam=new THREE.PerspectiveCamera(5,1,.4,7000);
SCOPE.matGlass=new THREE.MeshBasicMaterial({color:0x0b1519});
SCOPE.matView=new THREE.MeshBasicMaterial({map:SCOPE.rt.texture,toneMapped:false});
const SC_BLACK=new THREE.MeshBasicMaterial({color:0x050505,side:THREE.DoubleSide}),SC_RED=new THREE.MeshBasicMaterial({color:0xe03020,side:THREE.DoubleSide});
// monta a lente (disco + aro + retículo) na ponta traseira da luneta do modelo
function scBuild(key){
  if(SCOPE.built[key])return SCOPE.built[key];
  const p=PK.p,d=SC_DEF[key],a=p.body.geometry.attributes.position,topY=p.info.topY;
  let zMax=-9;
  for(let i=0;i<a.count;i++){const z=a.getZ(i),y=a.getY(i);if(y>topY*.8&&z>=d.zone[0]&&z<=d.zone[1]&&z>zMax)zMax=z}
  // ponta traseira da luneta: no plano zMax, o topo (y máx) e a largura do tubo dão centro e raio da ocular
  let ym=-9;for(let i=0;i<a.count;i++){if(Math.abs(a.getZ(i)-(zMax-.002))<.006&&a.getY(i)>ym)ym=a.getY(i)}
  let x0=9,x1=-9;for(let i=0;i<a.count;i++){if(Math.abs(a.getZ(i)-(zMax-.002))<.006&&a.getY(i)>ym-.012){x0=Math.min(x0,a.getX(i));x1=Math.max(x1,a.getX(i))}}
  const r=Math.max(.014,(x1-x0)*.5),cx=(x0+x1)/2,cy=ym-r,ri=r*.84;
  const g=new THREE.Group();g.position.set(cx,cy,zMax+.002);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(ri,40),SCOPE.matGlass);g.add(disc);
  const ring=new THREE.Mesh(new THREE.RingGeometry(ri*.985,ri*1.55,40),SC_BLACK);ring.position.z=.0004;g.add(ring);
  const lw=ri*.014,seg=(w,h,x,y,m)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m||SC_BLACK);q.position.set(x,y,.0008);g.add(q)};
  seg(ri*.78,lw,ri*.55,0);seg(ri*.78,lw,-ri*.55,0);seg(lw,ri*.78,0,ri*.55);seg(lw,ri*.78,0,-ri*.55);   // cruz com abertura no centro
  seg(lw*1.2,ri*.1,0,-ri*.2);seg(lw*1.2,ri*.1,0,-ri*.38);seg(lw*1.2,ri*.1,0,-ri*.56);                    // marcas de queda
  const dot=new THREE.Mesh(new THREE.CircleGeometry(ri*.02,10),SC_RED);dot.position.z=.001;g.add(dot);
  g.traverse(o=>{o.frustumCulled=false});
  p.grp.add(g);
  if(!SCOPE.warm){SCOPE.warm=1;try{const rp=renderer.getRenderTarget();renderer.setRenderTarget(SCOPE.rt);renderer.compile(scene,SCOPE.cam);renderer.setRenderTarget(rp)}catch(er){}} // compila os shaders do alvo da lente ao equipar, não na 1ª mira
  return SCOPE.built[key]={g,disc,ri,r,dist:Math.max(.06,ri/.2)}}
const SC_V=new THREE.Vector3(),SC_Q=new THREE.Quaternion(),SC_T=new THREE.Vector3();
const scZoom=d=>{const n=SC_DEF[SCOPE.cur].z.length;SCOPE.zi=Math.max(0,Math.min(n-1,SCOPE.zi+d))};
addEventListener('keydown',e=>{if(e.code==='KeyZ'&&!e.repeat&&SCOPE.cur){const n=SC_DEF[SCOPE.cur].z.length;SCOPE.zi=(SCOPE.zi+1)%n}});
addEventListener('wheel',e=>{if(!e.shiftKey||!SCOPE.cur)return;e.preventDefault();scZoom((e.deltaY||e.deltaX)>0?-1:1)},{passive:false}); // Shift + scroll: troca o aumento da luneta
onFrame(dt=>{
  if(typeof PK==='undefined'||!SCOPE.on)return;
  const key=(PK.on&&PK.ready&&PK.p&&SC_DEF[PK.key]&&!(window.FIST&&FIST.on))?PK.key:null;
  if(!key){SCOPE.cur=null;SCOPE.ads=0;SCOPE.sens=1;window.SC_SENS=1;return}
  const def=SC_DEF[key],b=scBuild(key);SCOPE.cur=key;SCOPE.ads=W.ads;
  // posição: a arma é deslocada (pkUpdate usa SCOPE.tf×ads) até a lente ficar a SC_DIST do olho, no centro. Medida quando a arma está parada (sem recuo).
  if(gun.parent&&PK._nomOK){gun.updateWorldMatrix(true,true);b.g.updateWorldMatrix(true,false);SC_V.setFromMatrixPosition(b.g.matrixWorld);camera.worldToLocal(SC_V);
    SC_V.addScaledVector(SCOPE.tf,-(SCOPE.ap||0));SC_T.set(0,0,-b.dist);SCOPE.tf.copy(SC_T).sub(SC_V)}
  // zoom real: ângulo que a lente ocupa visto do olho ÷ aumento
  SCOPE.zi=Math.min(SCOPE.zi,def.z.length-1);const Z=def.z[SCOPE.zi],fov=2*Math.atan(b.ri/b.dist)*180/Math.PI/Z;
  const sc=1-SCOPE.ads*(1-1/Math.pow(Z,.7));SCOPE.sens+=(sc-SCOPE.sens)*(1-Math.exp(-dt*10));window.SC_SENS=SCOPE.sens;
  const show=SCOPE.ads>.4;b.disc.material=show?SCOPE.matView:SCOPE.matGlass;
  if(!show)return;
  if(SC_MOB&&(++SCOPE.fr&1))return;                        // celular: imagem da lente a cada 2 quadros
  // renderiza a visão da luneta (sem a arma, sem os braços) numa textura pequena
  const cam=SCOPE.cam;if(Math.abs(cam.fov-fov)>.001){cam.fov=fov;cam.updateProjectionMatrix()}
  camera.updateMatrixWorld(true);camera.matrixWorld.decompose(cam.position,SC_Q,SC_V);cam.quaternion.copy(SC_Q);
  const sm=renderer.shadowMap,au=sm.autoUpdate,nu=sm.needsUpdate,gv=gun.visible,fv=FB.g?FB.g.visible:false,hv=FB_HELM.visible;
  const hid=[];gun.traverse(o=>{if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.visible){o.visible=false;hid.push(o)}});if(FB.g)FB.g.visible=false;FB_HELM.visible=false; // a arma some, mas a lanterna (luz presa nela) continua iluminando a lente
  sm.autoUpdate=false;sm.needsUpdate=false;     // sombras já calculadas no quadro principal
  const rtPrev=renderer.getRenderTarget();renderer.setRenderTarget(SCOPE.rt);renderer.render(scene,cam);renderer.setRenderTarget(rtPrev);
  for(const o of hid)o.visible=true;if(FB.g)FB.g.visible=fv;FB_HELM.visible=hv;sm.autoUpdate=au;sm.needsUpdate=nu});
