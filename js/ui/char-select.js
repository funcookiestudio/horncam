// [HORNCAM] js/ui/char-select.js — tela de seleção de personagem (depois de escolher o mapa e clicar IR)
// Modelos GLB em assets/chars (CityPeople). Preview 3D próprio (renderer separado, só vive enquanto a tela está aberta).
// A escolha fica em window.IOD_CHAR (arquivo) e sessionStorage 'iod_char' (sobrevive ao reload de troca de mapa).
const CHARS=[
  {f:'casual_Male_G',n:'GREG',r:'CIVIL',s:'m'},{f:'casual_Male_K',n:'KYLE',r:'CIVIL',s:'m'},{f:'casual_Female_G',n:'GRACE',r:'CIVIL',s:'f'},{f:'casual_Female_K',n:'KELLY',r:'CIVIL',s:'f'},
  {f:'Doctor_Male_B',n:'DR. MILLER',r:'MÉDICO',s:'m'},{f:'police_Female_A',n:'OFFICER DAVIS',r:'POLICIAL',s:'f'},{f:'elder_Female_A',n:'MRS. CARTER',r:'APOSENTADA',s:'f'},{f:'little_boy_B',n:'BILLY',r:'GAROTO',s:'m'},
  {f:'worker_Male_constructor_B',n:'TOM WALKER',r:'OPERÁRIO',s:'m'},{f:'tradesperson_man',n:'JOE',r:'ENCANADOR',s:'m'}
];
window.IOD_CUST=null;window.IOD_CHAR=null;try{window.IOD_CHAR=sessionStorage.getItem('iod_char')}catch(e){}
if(!CHARS.some(c=>c.f===window.IOD_CHAR))window.IOD_CHAR=CHARS[0].f;
window.IOD_CUST=cpGet(window.IOD_CHAR);
const CS={el:null,rd:null,sc:null,cam:null,mx:null,cur:null,idx:0,raf:0,t0:0,cache:{},cb:null,ld:null,spin:0,drag:null,tok:0};
function csLoader(){
  if(CS.ld)return CS.ld;
  return CS.ld=new Promise((res,rej)=>{if(THREE.GLTFLoader)return res();const s=document.createElement('script');s.src='js/vendor/GLTFLoader.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
// tenta o .glb; se o servidor não serve .glb (prévia do artefato), usa o embrulho base64 em assets/chars/b64
function csGLB(f){const L=new THREE.GLTFLoader();
  return new Promise((res,rej)=>L.load('assets/chars/'+f+'.glb',res,undefined,()=>{
    const s=document.createElement('script');s.src='assets/chars/b64/'+f+'.js';
    s.onload=()=>{try{const b=atob(window.IOD_GLB[f]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);L.parse(u.buffer,'',res,rej)}catch(e){rej(e)}};s.onerror=rej;document.head.appendChild(s)}))}
function csBuild(){
  if(CS.el)return;
  const el=CS.el=document.createElement('div');el.id='charsel';
  el.innerHTML='<div class="cs-head"><div class="cs-id"><div class="cs-sub">ESCOLHA SEU PERSONAGEM</div><div class="cs-name"></div><div class="cs-role"></div></div><div class="cs-cnt"></div><button type="button" id="cs-back">‹ VOLTAR</button></div>'+
    '<div class="cs-main"><button type="button" class="cs-arr" data-d="-1">‹</button><div class="cs-view"><canvas></canvas><div class="cs-load">CARREGANDO…</div></div><button type="button" class="cs-arr" data-d="1">›</button></div>'+
    '<div class="cs-cust"><div class="cs-tabs"></div><div class="cs-sw"></div></div><div class="cs-list"></div><div class="cs-act"><button type="button" id="cs-ok">CONFIRMAR</button></div>';
  document.body.appendChild(el);
  const list=el.querySelector('.cs-list');
  CHARS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',c.n);b.dataset.i=i;list.appendChild(b)});
  el.addEventListener('click',e=>{
    const a=e.target.closest('.cs-arr');if(a){csSel((CS.idx+ +a.dataset.d+CHARS.length)%CHARS.length);return}
    const b=e.target.closest('.cs-list button');if(b){csSel(+b.dataset.i);return}
    const tb=e.target.closest('.cs-tabs button');if(tb){CS.tab=tb.dataset.p;csCust();return}
    const sw=e.target.closest('.cs-sw button');if(sw){const p=CS.tab||'pele',f=CHARS[CS.idx].f;if(sw.dataset.c)CS.cust[p]=sw.dataset.c;else delete CS.cust[p];cpSave(f,CS.cust);if(CS.cur)cpApply(CS.cur.children[0],CS.cust);csCust();return}
    if(e.target.closest('#cs-ok')){const f=CHARS[CS.idx].f;window.IOD_CHAR=f;window.IOD_CUST=Object.assign({},cpGet(f));try{sessionStorage.setItem('iod_char',f)}catch(x){}const cb=CS.cb;csClose();if(cb)cb();return}
    if(e.target.closest('#cs-back'))csClose()});
  const cv=el.querySelector('canvas');
  cv.addEventListener('pointerdown',e=>{CS.drag=e.clientX;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(CS.drag!=null){CS.spin+=(e.clientX-CS.drag)*.012;CS.drag=e.clientX}});
  cv.addEventListener('pointerup',()=>{CS.drag=null});
  addEventListener('keydown',e=>{if(!CS.el.classList.contains('on'))return;
    if(e.code==='ArrowLeft'||e.code==='KeyA')csSel((CS.idx-1+CHARS.length)%CHARS.length);
    else if(e.code==='ArrowRight'||e.code==='KeyD')csSel((CS.idx+1)%CHARS.length);
    else if(e.code==='Escape')csClose()});
  const rd=CS.rd=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rd.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const sc=CS.sc=new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xbfd0e8,0x222820,.9));
  const k=new THREE.DirectionalLight(0xfff0dd,1.1);k.position.set(2,3.5,3);sc.add(k);
  const r=new THREE.DirectionalLight(0x6f8fff,.7);r.position.set(-3,2,-2.5);sc.add(r);
  const fl=new THREE.Mesh(new THREE.CircleGeometry(.9,40),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35}));fl.rotation.x=-Math.PI/2;fl.position.y=.005;sc.add(fl);
  CS.cam=new THREE.PerspectiveCamera(30,1,.1,30);CS.cam.position.set(0,.9,5.6);CS.cam.lookAt(0,.84,0)}
function csSize(){const v=CS.el.querySelector('.cs-view'),w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;CS.rd.setSize(w,h,false);CS.cam.aspect=w/h;CS.cam.updateProjectionMatrix()}
function csCust(){
  const el=CS.el;if(!el)return;CS.tab=CS.tab||'pele';const cu=CS.cust||{};
  el.querySelector('.cs-tabs').innerHTML=CP_PARTS.map(p=>'<button type="button" data-p="'+p+'"'+(p===CS.tab?' class="on"':'')+'>'+CP_LABEL[p]+(cu[p]?'<i style="background:'+cu[p]+'"></i>':'')+'</button>').join('');
  el.querySelector('.cs-sw').innerHTML='<button type="button" class="orig'+(cu[CS.tab]?'':' on')+'" data-c="" aria-label="original">ORIG.</button>'+CP_COLORS[CS.tab].map(c=>'<button type="button" style="background:'+c+'"'+(cu[CS.tab]===c?' class="on"':'')+' data-c="'+c+'" aria-label="'+c+'"></button>').join('')}
function csSel(i){
  CS.idx=i;const c=CHARS[i],tok=++CS.tok;
  CS.el.querySelectorAll('.cs-list button').forEach((b,j)=>b.classList.toggle('on',j===i));
  CS.el.querySelector('.cs-name').textContent=c.n;CS.el.querySelector('.cs-role').textContent=c.r||'';CS.cust=cpGet(c.f);csCust();CS.el.querySelector('.cs-cnt').textContent=(i+1)+' / '+CHARS.length;
  if(CS.cur){CS.sc.remove(CS.cur);CS.cur=null;CS.mx=null}
  const ld=CS.el.querySelector('.cs-load');ld.style.display='block';
  const show=g=>{if(tok!==CS.tok)return;const o=g.scene;o.rotation.y=0;
    csFix(o);cpApply(o,CS.cust);
    const pv=new THREE.Group();pv.add(o);
    CS.sc.add(pv);CS.cur=pv;
    const clip=g.animations.find(a=>/^idle_/.test(a.name))||g.animations[0];
    if(clip){const cl=clip;
      CS.mx=new THREE.AnimationMixer(o);CS.mx.clipAction(cl).play()}
    ld.style.display='none'};
  if(CS.cache[c.f])return show(CS.cache[c.f]);
  csLoader().then(()=>csGLB(c.f)).then(g=>{CS.cache[c.f]=g;show(g)}).catch(e=>{console.error("char-select",e);if(tok===CS.tok)ld.textContent='ERRO AO CARREGAR'})}
// Os GLB exportam a malha deitada (Z-up) com os ossos em pé: acha a rotação (entre as 24 ortogonais) que casa a malha com o esqueleto, aplica na geometria e refaz os inversos de bind.
const CS_ROT=(()=>{const r=[],seen=new Set();for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a*Math.PI/2,b*Math.PI/2,c*Math.PI/2));const k=m.elements.map(x=>Math.round(x)).join();if(!seen.has(k)){seen.add(k);r.push(m)}}return r})();
function csFix(o){
  if(o.userData.fixed)return;o.userData.fixed=1;o.updateMatrixWorld(true);
  // a rotação é calculada UMA vez a partir da malha maior (corpo) e aplicada a todas (cabelo, óculos…), senão as peças pequenas casam errado com o esqueleto
  let body=null;o.traverse(m=>{if(m.isSkinnedMesh&&(!body||m.geometry.attributes.position.count>body.geometry.attributes.position.count))body=m});
  if(!body)return;
  const m=body,g=m.geometry,pa=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,bones=m.skeleton.bones;
  const bp=bones.map(b=>b.getWorldPosition(new THREE.Vector3())),n=pa.count,st=Math.max(1,Math.floor(n/400)),idx=[],dom=[];
  for(let i=0;i<n;i+=st){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=sw.array[i*4+k];if(w>bw){bw=w;bi=si.array[i*4+k]}}idx.push(i);dom.push(bi)}
  const v=new THREE.Vector3(),cb=new THREE.Vector3();idx.forEach((_,j)=>cb.add(bp[dom[j]]));cb.multiplyScalar(1/idx.length);
  let best=null,bs=1e9;
  for(const R of CS_ROT){const pts=idx.map(i=>v.fromBufferAttribute(pa,i).applyMatrix4(R).clone());const cv=new THREE.Vector3();pts.forEach(q=>cv.add(q));cv.multiplyScalar(1/pts.length);
    const t=cb.clone().sub(cv);let sc=0;pts.forEach((q,j)=>sc+=q.add(t).distanceTo(bp[dom[j]]));sc/=pts.length;if(sc<bs){bs=sc;best=R.clone().setPosition(t)}}
  o.traverse(k=>{if(!k.isSkinnedMesh)return;k.geometry.applyMatrix4(best);k.geometry.computeBoundingSphere();
    k.skeleton.calculateInverses();k.bind(k.skeleton,new THREE.Matrix4());k.frustumCulled=false;
    // sem brilho de plástico: material totalmente fosco
    (Array.isArray(k.material)?k.material:[k.material]).forEach(mt=>{if(mt){mt.roughness=1;mt.metalness=0;mt.envMapIntensity=0;mt.needsUpdate=true}})})}
// altura real do personagem (Box3.setFromObject erra em malha com esqueleto: usa a geometria já corrigida por csFix)
function csBox(o){const b=new THREE.Box3();o.traverse(m=>{if(m.isSkinnedMesh){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox)}});return b}
function csTick(t){
  if(!CS.el.classList.contains('on'))return;CS.raf=requestAnimationFrame(csTick);
  const dt=Math.min(.05,(t-CS.t0)/1000);CS.t0=t;
  if(CS.mx)CS.mx.update(dt);
  if(CS.cur){if(CS.drag==null)CS.spin+=dt*.5;CS.cur.rotation.y=CS.spin}
  CS.rd.render(CS.sc,CS.cam)}
function charOpen(cb){
  csBuild();CS.cb=cb;CS.el.classList.add('on');csSize();
  const i=CHARS.findIndex(c=>c.f===window.IOD_CHAR);CS.spin=0;csSel(i<0?0:i);
  CS.t0=performance.now();cancelAnimationFrame(CS.raf);CS.raf=requestAnimationFrame(csTick)}
function csClose(){CS.el.classList.remove('on');cancelAnimationFrame(CS.raf)}
addEventListener('resize',()=>{if(CS.el&&CS.el.classList.contains('on'))csSize()});
