// [HORNCAM] js/world/ilha-ciclo.js
// ===== ILHA: ciclo de 24 h (sol, lua, estrelas, céu, neblina, relâmpagos) + opções (liga/desliga, duração, hora) =====
// Carregado logo depois de map-ilha.js (usa seus globais: sky, SUN, SUNDIR, sunM, HAZE, sea, deep, SX, SY, ss, lerp). Só roda no mapa de dia.
(function(){
if(typeof MAP==='undefined'||!MAP.day||typeof ILHA==='undefined'||!ILHA.env)return;
const{sky,SUN,SUNDIR,sunM,HAZE,sea,deep,SX,SY,ss}=ILHA.env;
const CY={on:true,min:12,t:18.5}; // t = hora do dia (0..24); min = minutos reais para 24 h do jogo
try{const o=JSON.parse(localStorage.getItem('iod_ciclo')||'{}');if(typeof o.on==='boolean')CY.on=o.on;if(o.min>=1&&o.min<=120)CY.min=o.min;if(o.t>=0&&o.t<24)CY.t=o.t}catch(e){}
const isCl=()=>typeof NET!=='undefined'&&NET.on&&!NET.host; // convidado: a hora e os relâmpagos vêm do anfitrião
const bc=()=>{if(typeof NET!=='undefined'&&NET.on&&NET.host)NET.send({t:'cy',k:'s',h:+CY.t.toFixed(3),m:CY.min,o:CY.on?1:0})};
const save=()=>{if(isCl())return;bc();try{localStorage.setItem('iod_ciclo',JSON.stringify({on:CY.on,min:CY.min,t:+CY.t.toFixed(3)}))}catch(e){}};
window.ILHA_CICLO=CY;
const C=h=>new THREE.Color(h),cl01=x=>Math.max(0,Math.min(1,x));
// paletas: noite / entardecer / dia (dia já meio nublado e esverdeado: ilha menos "alegre")
const PAL={
 night:{top:C(0x04070d),mid:C(0x0a1019),haze:C(0x111821),hs:C(0x1c2a4a),hg:C(0x0a0e14),sun:C(0xaec4ff),sunI:0,hemi:.4,fog:.0016,vg:.85},
 dusk: {top:C(0x1f2340),mid:C(0x6a4448),haze:C(0x8a6048),hs:C(0x6a5870),hg:C(0x2a2218),sun:C(0xff9a55),sunI:.55,hemi:.42,fog:.0009,vg:.62},
 day:  {top:C(0x4f6e8c),mid:C(0x8aa0ae),haze:C(0xa3b4ba),hs:C(0xbccbd6),hg:C(0x6a6a54),sun:C(0xf2ead2),sunI:1.05,hemi:.8,fog:.00032,vg:.4}};
const cur={top:C(0),mid:C(0),haze:C(0),hs:C(0),hg:C(0),sun:C(0)};let curN={sunI:0,hemi:0,fog:0,vg:0};
function mixPal(a,b,k){for(const q of['top','mid','haze','hs','hg','sun'])cur[q].copy(a[q]).lerp(b[q],k);for(const q of['sunI','hemi','fog','vg'])curN[q]=a[q]+(b[q]-a[q])*k}
function palette(e){ // e = elevação do sol (-1..1)
 if(e>=.34)mixPal(PAL.day,PAL.day,0);
 else if(e>=.02)mixPal(PAL.dusk,PAL.day,ss(.02,.34,e));
 else if(e>=-.2)mixPal(PAL.night,PAL.dusk,ss(-.2,.02,e));
 else mixPal(PAL.night,PAL.night,0)}
// estrelas
const stars=new THREE.Points((()=>{const g=new THREE.BufferGeometry(),p=[];for(let i=0;i<900;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u);if(u<-.05)continue;p.push(Math.cos(a)*r*4400,u*4400,Math.sin(a)*r*4400)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g})(),
 new THREE.PointsMaterial({color:0xdfe8ff,size:2.1,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));
stars.renderOrder=-28;stars.frustumCulled=false;scene.add(stars);
// lua
const moon=new THREE.Mesh(new THREE.CircleGeometry(110,24),new THREE.MeshBasicMaterial({color:0xe8eeff,fog:false,depthWrite:false,transparent:true,opacity:0}));moon.renderOrder=-27;moon.frustumCulled=false;scene.add(moon);
const halo=new THREE.Mesh(new THREE.CircleGeometry(420,24),new THREE.MeshBasicMaterial({color:0x8fa6d8,fog:false,depthWrite:false,transparent:true,opacity:0}));halo.renderOrder=-28;halo.frustumCulled=false;scene.add(halo);
// nuvens de tempestade: camada espessa sobre a ilha (os relâmpagos acontecem dentro dela); textura de ruído sem emendas
const cloudTex=(()=>{const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);
  const L=[];for(let o=0;o<5;o++){const n=8<<o,a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=Math.random();L.push([n,a])}
  const sm=t=>t*t*(3-2*t);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0,amp=.5,tot=0;
    for(const[n,a]of L){const fx=x/N*n,fy=y/N*n,x0=Math.floor(fx)%n,y0=Math.floor(fy)%n,x1=(x0+1)%n,y1=(y0+1)%n,tx=sm(fx-Math.floor(fx)),ty=sm(fy-Math.floor(fy));
      v+=amp*((a[y0*n+x0]*(1-tx)+a[y0*n+x1]*tx)*(1-ty)+(a[y1*n+x0]*(1-tx)+a[y1*n+x1]*tx)*ty);tot+=amp;amp*=.55}
    v/=tot;const al=Math.max(0,Math.min(1,(v-.36)/.3)),i=(y*N+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=Math.round(255*v);im.data[i+3]=Math.round(255*al)}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const CLR=11000,cloudU={map:{value:cloudTex},uC:{value:new THREE.Color(0x777f86)},uOp:{value:.92},uTh:{value:.36},uOff:{value:new THREE.Vector2()}};
const clouds=new THREE.Mesh(new THREE.CircleGeometry(CLR,48),new THREE.ShaderMaterial({uniforms:cloudU,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,
  vertexShader:'varying vec2 vU;varying float vR;void main(){vU=uv;vR=length(position.xy)/'+CLR+'.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D map;uniform vec3 uC;uniform float uOp,uTh;uniform vec2 uOff;varying vec2 vU;varying float vR;void main(){vec4 t=texture2D(map,vU*5.+uOff);float f=1.-smoothstep(.45,.98,vR);float al=clamp((t.r-uTh)/.3,0.,1.);gl_FragColor=vec4(uC*(.5+.9*t.r),al*uOp*f);}'}));
clouds.rotation.x=-Math.PI/2;clouds.renderOrder=-26;clouds.frustumCulled=false;scene.add(clouds);
const WHITE=C(0xffffff),ORANGE=C(0xff8a50),BOLTC=C(0xdfe6ff),BOLTH=C(0xcfd8ff),S=new THREE.Vector3(),M=new THREE.Vector3(),tmp=new THREE.Color(),sp=sky.geometry.attributes.position,sc=sky.geometry.attributes.color;
const seaDay=C(0x2f7fa3),seaNight=C(0x081826),dpDay=C(0x174a68),dpNight=C(0x040b12);
// relâmpagos (noite e entardecer)
let bolt=0,nextBolt=20+Math.random()*30,boltT=0;
function thunder(){try{if(typeof nz==='function')nz(2.4,.55,240,1,2.2,.5,'lowpass',.6+Math.random()*2)}catch(e){}}
let skyT=0,sv=0,saveT=0;
function sunDir(t){const a=(t-6)/12*Math.PI;S.set(Math.cos(a)*.92,Math.sin(a),.38).normalize();return S}
function fmt(t){const h=Math.floor(t)%24,m=Math.floor((t%1)*60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
// ---- opções ----
{const g=id=>document.getElementById(id),rows=g('cyrows'),b=g('optcyc'),sm=g('optcycm'),smv=g('optcycmv'),sh=g('optcych'),shv=g('optcychv');
 if(rows&&b&&sm&&sh){rows.hidden=false;
  const ui=()=>{b.disabled=sm.disabled=sh.disabled=isCl();b.textContent=CY.on?'LIGADO':'DESLIGADO';b.classList.toggle('on',!CY.on);sm.value=CY.min;smv.textContent=CY.min+' MIN';sh.value=Math.round(CY.t*4);shv.textContent=fmt(CY.t)};
  ui();b.addEventListener('click',()=>{if(isCl())return;CY.on=!CY.on;ui();save()});
  sm.addEventListener('input',()=>{if(isCl()){ui();return}CY.min=+sm.value;ui();save()});
  sh.addEventListener('input',()=>{if(isCl()){ui();return}CY.t=(+sh.value)/4%24;ui();save();skyT=99});
  CY.ui=ui}}
const clk=document.getElementById('gclk');
let bcT=0;
CY.net=m=>{if(!isCl())return;if(m.k==='b'){bolt=1;boltT=0;setTimeout(thunder,0)}else if(m.k==='s'&&m.h>=0&&m.h<24){CY.t=m.h;CY.min=m.m>=1?m.m:CY.min;CY.on=!!m.o;if(CY.ui)CY.ui()}};
onFrame(dt=>{
 if(typeof camera==='undefined')return;
 if(typeof NET!=='undefined'&&NET.on&&NET.host&&(bcT+=dt)>4){bcT=0;bc()}
 if(CY.on&&typeof active!=='undefined'&&active)CY.t=(CY.t+dt*24/(CY.min*60))%24;
 const T=CY.t,Sd=sunDir(T),e=Sd.y;
 M.set(-Sd.x+.18,-Sd.y,-Sd.z).normalize();
 palette(e);
 const nightK=1-ss(-.2,.04,e);
 // luz direcional: sol (dia) ou lua (noite); a troca acontece com intensidade ~0 nos dois
 const sunI=curN.sunI*ss(0,.12,e),moonI=.34*ss(0,.12,-e)*(0.7+.3*(1-Math.abs(M.y-.6)));
 if(e>=0){SUNDIR.copy(Sd);SUN.color.copy(cur.sun);SUN.intensity=sunI}else{SUNDIR.copy(M);SUN.color.setHex(0x9db4ff);SUN.intensity=moonI}
 SX.set(0,1,0).cross(SUNDIR).normalize();SY.crossVectors(SUNDIR,SX);
 // relâmpago
 let lf=0;
 if((nightK>.35||e<.25)&&!isCl()){nextBolt-=dt;if(nextBolt<=0&&bolt<=0){bolt=1;boltT=0;nextBolt=25+Math.random()*60;setTimeout(thunder,0);if(typeof NET!=='undefined'&&NET.on)NET.send({t:'cy',k:'b'})}}
 if(bolt>0){boltT+=dt;const x=boltT;lf=Math.max(0,Math.sin(x*38)*Math.exp(-x*5))+(x>.28?Math.max(0,Math.sin((x-.28)*30)*Math.exp(-(x-.28)*7)):0);if(boltT>.9)bolt=0}
 // hemisfério, céu e neblina
 MAP.day.hemi=curN.hemi+lf*2.2;hemi.color.copy(cur.hs);hemi.groundColor.copy(cur.hg);
 if(lf>0)SUN.intensity+=lf*.8;
 tmp.copy(cur.haze).lerp(BOLTH,cl01(lf)*.7);HAZE.copy(tmp);scene.background.copy(tmp);scene.fog.color.copy(tmp);{const fh=T,fr=fh>=17?ss(17,18.5,fh):fh<6?1:1-ss(6,8,fh);scene.fog.density=curN.fog*(1-fr)+Math.max(curN.fog,.0021)*fr;if(window.UFG){const hh=fh<6?fh+24:fh,rise=ss(17,22,hh)*(1-ss(30,32,hh)); // banco rasteiro: nasce às 17h rente ao chão, sobe até ~14 m de madrugada, some às 6-8h
   UFG.x=fr*.014;UFG.y=2.5+11*rise;UFG.z=performance.now()/1000;UFG.w=1.6}} // neblina densa: sobe das 17h às 18:30, fica a noite toda e se dissipa das 6h às 8h
 
 if(typeof post!=='undefined'&&post.uniforms.vg)post.uniforms.vg.value=curN.vg;
 // gradiente do céu (a cada ~8 quadros)
 if(++skyT>=8){skyT=0;const col=sc.array;for(let i=0;i<sp.count;i++){const h=sp.getY(i)/4600;let c;
   if(h<0){tmp.copy(cur.haze)}else{tmp.copy(cur.haze).lerp(cur.mid,ss(0,.12,h)).lerp(cur.top,ss(.12,.7,h))}
   // brilho do pôr/nascer do sol perto do horizonte, do lado do sol
   const k=(1-ss(0,.35,e+.12))*ss(-.25,.05,e+.12)*(1-ss(0,.4,Math.abs(h)))*cl01((sp.getX(i)*Sd.x+sp.getZ(i)*Sd.z)/4600*1.6+.35);if(k>0)tmp.lerp(ORANGE,k*.55);
   if(lf>0.02)tmp.lerp(BOLTC,cl01(lf)*.6*(h>0?1:.5));
   col[i*3]=tmp.r;col[i*3+1]=tmp.g;col[i*3+2]=tmp.b}sc.needsUpdate=true}
 // nuvens: acompanham a câmera, cor do céu da hora (mais escuras que a névoa) e clareiam com o relâmpago
 clouds.position.set(camera.position.x,camera.position.y+1500-500*(T>=12?ss(17,19,T):1-ss(5,7,T)),camera.position.z);cloudU.uOff.value.x+=dt*.0007;cloudU.uOff.value.y+=dt*.0003;
 const st=T>=12?ss(17,19,T):1-ss(5,7,T); // tempestade: das 17h às 19h o céu fecha; volta ao normal das 5h às 7h
 tmp.copy(cur.haze).multiplyScalar(.72*(1-.4*st)).lerp(BOLTC,cl01(lf)*.85);cloudU.uC.value.copy(tmp);cloudU.uTh.value=.36-.2*st;cloudU.uOp.value=.92+.08*st;
 // corpos celestes
 const cp=camera.position;
 sunM.position.copy(cp).addScaledVector(Sd,4300);sunM.lookAt(cp);sunM.visible=e>-.12;sunM.material.color.copy(cur.sun).lerp(WHITE,.35*ss(.1,.4,e));
 moon.position.copy(cp).addScaledVector(M,4250);moon.lookAt(cp);halo.position.copy(cp).addScaledVector(M,4240);halo.lookAt(cp);
 const mv=cl01(ss(-.03,.2,M.y))*nightK;moon.material.opacity=mv*.8*(1-.7*st);halo.material.opacity=.12*mv*(1-.5*st);moon.visible=halo.visible=mv>.01;
 stars.position.copy(cp);stars.material.opacity=cl01(nightK*1.2)*.45*(1-.85*st);stars.visible=nightK>.02;stars.rotation.y=T*.02;
 // mar
 sea.material.color.copy(seaNight).lerp(seaDay,1-nightK);deep.material.color.copy(dpNight).lerp(dpDay,1-nightK);
 // lanterna rende mais à noite
 if(typeof flash!=='undefined'){flash.distance=30+45*nightK;if(typeof flashOn!=='undefined'&&flashOn)flash.intensity=2.6+2*nightK}
 if(clk){const tx=fmt(T);if(clk._t!==tx){clk._t=tx;clk.textContent=tx}}
 if((saveT+=dt)>8){saveT=0;save();if(CY.ui)CY.ui()}
});
})();
