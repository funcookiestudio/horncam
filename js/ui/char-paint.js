// [HORNCAM] js/ui/char-paint.js — cores do personagem: pele, cabelo, camisa, calça e calçado
// Cada GLB usa UMA textura de paleta (16x16 quadradinhos de cor lisa). Cada vértice é classificado (pela cor do quadradinho + osso dominante)
// em pele / cabelo / camisa / calça / calçado e passa a apontar para quadradinhos livres da paleta; pintar a cor = preencher esses quadradinhos.
// A cor nova mantém o sombreado: cada quadradinho recebe a cor escolhida × (luminância dele / luminância média da peça).
const CP_PARTS=['pele','cabelo','camisa','calca','calcado'];
const CP_LABEL={pele:'PELE',cabelo:'CABELO',camisa:'CAMISA',calca:'CALÇA',calcado:'CALÇADO'};
const CP_SKIN=new Set(['fcdacd','fbcebd','fac8b5','ebb19c','d69a7d','9a542f','914f2f','854529']);
const CP_HAIR=new Set(['150d09','27201c','443e3b','dda863','e3b77d','eccea8','a63605','b5582f','cd8e73','d3d3d3','111213']);
const CP_CLOTH=['#f2f2f2','#1a1a1a','#6e7378','#a3282b','#d9772b','#e3c341','#3d8b4d','#2c7a8e','#1f4e9e','#5b3a8a','#8b5a2b','#d98fb0'];
const CP_COLORS={
  pele:['#fcdacd','#f4c7a8','#e8b48a','#d69a7d','#b5764f','#8d5524','#6b3f22','#4a2a17'],
  cabelo:['#150d09','#3b2a20','#6b4a32','#a0652f','#c8883f','#dda863','#eccea8','#a63605','#8d8d8d','#d3d3d3','#2c4f9e','#a3282b'],
  camisa:CP_CLOTH,
  calca:['#1c5176','#0f2a60','#1a1a1a','#443e3b','#6e7378','#8b5a2b','#c9b58a','#3d5a3b','#a3282b','#f2f2f2'],
  calcado:['#0a0a0a','#f2f2f2','#6b4a32','#a3282b','#1f4e9e','#e3c341','#3d8b4d','#6e7378']};
function cpGroup(n){return /Head|Neck|Hat/i.test(n)?'h':/Finger|Hand/i.test(n)?'m':/Pelvis|Thigh|Calf/i.test(n)?'p':/Foot|Toe/i.test(n)?'f':'t'}
const cpHex=a=>a.map(x=>x.toString(16).padStart(2,'0')).join('');
const cpLum=a=>.3*a[0]+.59*a[1]+.11*a[2];
function cpInit(o){
  if(o.userData.cp!==undefined)return o.userData.cp;
  o.userData.cp=null;const ms=[];o.traverse(m=>{if(m.isSkinnedMesh&&m.material&&m.material.map&&m.material.map.image)ms.push(m)});
  if(!ms.length)return null;
  const cv=document.createElement('canvas');cv.width=cv.height=256;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(ms[0].material.map.image,0,0,256,256);
  const px=(c,r)=>{const d=cx.getImageData(c*16+8,r*16+8,1,1).data;return[d[0],d[1],d[2]]};
  const cell=(u,v)=>[Math.max(0,Math.min(15,Math.floor(u*16))),Math.max(0,Math.min(15,Math.floor(v*16)))];
  const used=new Set();ms.forEach(m=>{const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++){const c=cell(uv.getX(i),uv.getY(i));used.add(c[0]+','+c[1])}});
  const free=[];for(let r=0;r<16;r++)for(let c=0;c<16;c++)if(!used.has(c+','+r))free.push({c,r});
  const pairs=new Map(),lum=CP_PARTS.map(()=>[0,0]);
  ms.forEach(m=>{
    const acc=/^acc_(?!hair)|stetho|glasses/i.test(m.name),hairM=/hair/i.test(m.name);if(acc)return;
    const g=m.geometry=m.geometry.clone(),uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,bn=m.skeleton.bones;
    for(let i=0;i<uv.count;i++){
      const [c,r]=cell(uv.getX(i),uv.getY(i)),rgb=px(c,r),h=cpHex(rgb);
      const W=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],I=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)];let b=0;for(let j=1;j<4;j++)if(W[j]>W[b])b=j;
      const gr=cpGroup(bn[I[b]]?bn[I[b]].name:'');let part=-1;
      if(hairM)part=1;else if(CP_SKIN.has(h))part=0;else if(gr==='h'&&CP_HAIR.has(h))part=1;else if(gr==='h'||gr==='m')part=-1;else if(gr==='p')part=3;else if(gr==='f')part=4;else part=2;
      if(part<0)continue;
      const key=part+'|'+c+','+r;let p=pairs.get(key);
      if(!p){const s=free.shift();if(!s)continue;p={part,rgb,slot:s,dc:s.c-c,dr:s.r-r};pairs.set(key,p)}
      uv.setXY(i,uv.getX(i)+p.dc/16,uv.getY(i)+p.dr/16);lum[part][0]+=cpLum(rgb);lum[part][1]++}
    uv.needsUpdate=true});
  const tex=ms[0].material.map.clone();tex.image=cv;tex.needsUpdate=true;
  ms.forEach(m=>{m.material=m.material.clone();m.material.map=tex});
  return o.userData.cp={cx,tex,pairs:[...pairs.values()],L0:lum.map(l=>l[1]?l[0]/l[1]:128)}}
function cpApply(o,cust){
  const d=cpInit(o);if(!d)return;
  d.pairs.forEach(p=>{let rgb=p.rgb;const t=cust&&cust[CP_PARTS[p.part]];
    if(/^#[0-9a-f]{6}$/i.test(t||'')){const T=[1,3,5].map(k=>parseInt(t.substr(k,2),16)),f=Math.max(.5,Math.min(1.45,cpLum(p.rgb)/Math.max(30,d.L0[p.part])));rgb=T.map(x=>Math.min(255,Math.round(x*f)))}
    d.cx.fillStyle='rgb('+rgb.join(',')+')';d.cx.fillRect(p.slot.c*16,p.slot.r*16,16,16)});
  d.tex.needsUpdate=true}
// escolhas salvas por personagem (localStorage) · formato de rede: "pele,cabelo,camisa,calca,calcado" em hex sem # ("-" = original)
function cpGet(f){try{return(JSON.parse(localStorage.getItem('iod_cust')||'{}'))[f]||{}}catch(e){return{}}}
function cpSave(f,cust){try{const a=JSON.parse(localStorage.getItem('iod_cust')||'{}');a[f]=cust;localStorage.setItem('iod_cust',JSON.stringify(a))}catch(e){}}
function cpPack(c){return CP_PARTS.map(k=>c&&/^#[0-9a-f]{6}$/i.test(c[k]||'')?c[k].slice(1).toLowerCase():'-').join(',')}
function cpUnpack(s){const o={};if(typeof s!=='string')return o;s.split(',').slice(0,5).forEach((v,i)=>{if(/^[0-9a-f]{6}$/.test(v))o[CP_PARTS[i]]='#'+v});return o}
