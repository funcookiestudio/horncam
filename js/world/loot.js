// [HORNCAM] js/world/loot.js — REVISTA DE CORPOS (ilha, solo).
// Segurar G (ou USE) por 1,5 s num zumbi morto. Médico: calmantes e bandagens · Policial: munição de uma das armas equipadas · Operário de construção: fusível (guardado para uso futuro).
// Andar, atirar ou levar dano cancela. V (ou tocar no contador) aplica bandagem: 3 s, +30 de vida.
(function(){
if(typeof MAP==='undefined'||MAP.id!=='ilha'||!window.ZOM)return;
const Z=window.ZOM,T_SEARCH=1.5,T_BAND=3,REACH=2.2,MAX_BAND=5,MAX_FUSE=4;
const LOOT=window.LOOT={band:0,fuses:0,tgt:null,s:null,b:null};
const KIND={Doctor_Male_B:'MÉDICO',police_Female_A:'POLICIAL',worker_Male_constructor_B:'OPERÁRIO'};
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const kind=e=>KIND[Z.VAR[e.v][0]]||'CIVIL';
// ---- sorteio (uma vez por corpo; o que não couber fica nele) ----
function roll(e){const k=kind(e),L=[];
  if(k==='MÉDICO'){if(Math.random()<.35)L.push({t:'pill',n:ri(1,3)});if(Math.random()<.4)L.push({t:'band',n:ri(1,2)})}
  else if(k==='POLICIAL'){if(Math.random()<.7){const lo=Array.isArray(window.IOD_LOADOUT)?window.IOD_LOADOUT:[];
    const key=lo.length?lo[ri(0,lo.length-1)]:null,d=key&&PK_BY[key];
    const n=d&&d.t==='sniper'?ri(2,5):Math.min(40,Math.max(1,Math.round((d?d.cap:30)*(.5+Math.random()*.5))));L.push({t:'ammo',n,key})}}
  else if(k==='OPERÁRIO'){if(Math.random()<.12)L.push({t:'fuse',n:1})}
  return L}
// ---- entrega: devolve quanto coube ----
function give(it){
  if(it.t==='pill'){const q=Math.min(it.n,PIL.max-PIL.have);PIL.have+=q;PIL.hud();return[q,'CALMANTE'+(q>1?'S':'')]}
  if(it.t==='band'){const q=Math.min(it.n,MAX_BAND-LOOT.band);LOOT.band+=q;hud();return[q,'BANDAGE'+(q>1?'NS':'M')]}
  if(it.t==='fuse'){const q=Math.min(it.n,MAX_FUSE-LOOT.fuses);LOOT.fuses+=q;hud();return[q,'FUSÍVEL']}
  const d=it.key&&PK_BY[it.key];
  if(!d){const q=Math.max(0,Math.min(it.n,120-W.res));W.res+=q;updAmmo();return[q,'MUNIÇÃO']}
  const cur=PK.on&&PK.key===it.key,a=cur?W:PK.ammo[it.key]||(PK.ammo[it.key]={mag:d.cap,res:d.res,auto:d.auto});
  const q=Math.max(0,Math.min(it.n,d.res*3-a.res));a.res+=q;if(cur){PK.hudS='';pkAmmo()}return[q,'MUNIÇÃO ('+d.n+')']}
// ---- mensagem no canto direito ----
const card=document.createElement('div');card.id='lootmsg';
card.style.cssText='position:fixed;right:16px;top:42%;z-index:6;font:700 13px/1.7 monospace;letter-spacing:2px;text-align:right;color:#e8e8df;text-shadow:0 0 6px #000,1px 1px 0 #000;background:rgba(0,0,0,.45);border-right:3px solid #d8b24a;padding:6px 10px;display:none;pointer-events:none;white-space:pre';
document.body.appendChild(card);
let cardT=0;
function msg(t){card.textContent=t;card.style.display='block';clearTimeout(cardT);cardT=setTimeout(()=>card.style.display='none',4000)}
function finish(e){
  if(!e.loot)e.loot=roll(e);
  const out=[],left=[];
  for(const it of e.loot){const[q,name]=give(it);if(q>0)out.push('+'+q+' '+name);if(q<it.n)left.push(Object.assign({},it,{n:it.n-q}))}
  e.loot=left;
  if(left.length)out.push('MOCHILA CHEIA');else{e.searched=true;e.cor=Math.min(e.cor,4)}
  msg('REVISTA · '+kind(e)+'\n'+(out.join('\n')||'NADA ENCONTRADO'));
  try{nz(.1,.3,2800,2,2,.06,'bandpass')}catch(er){}}
// ---- multiplayer: o anfitrião decide quem revistou o corpo (um só leva o que há nele) ----
function finishMP(e){
  if(typeof NET==='undefined'||!NET.on){finish(e);return}
  if(NET.host){if(e.srch&&e.srch!==NET.id){e.searched=true;msg('REVISTA · '+kind(e)+'\nJÁ REVISTADO');return}e.srch=NET.id;NET.send({t:'zlr',i:e.id,w:NET.id});finish(e)}
  else NET.send({t:'zlq',i:e.id})}
LOOT.grant=e=>{if(e.dead&&!e.searched||e.loot)finish(e);else msg('REVISTA · '+kind(e)+'\nJÁ REVISTADO')};
// ---- contadores e bandagem ----
function mkHud(bottom,color){const d=document.createElement('div');d.style.cssText='position:fixed;left:14px;bottom:'+bottom+'px;z-index:5;font:700 13px monospace;letter-spacing:2px;color:'+color+';text-shadow:0 0 6px #000;display:none';document.body.appendChild(d);return d}
const hB=mkHud(88,'#f0a0a0'),hF=mkHud(44,'#ffc860');
function hud(){hB.textContent='BANDAGENS '+'✚'.repeat(LOOT.band)+'  [V]';hB.style.display=LOOT.band?'block':'none';
  hF.textContent='FUSÍVEIS '+'▮'.repeat(LOOT.fuses);hF.style.display=LOOT.fuses?'block':'none'}
function bandStart(){if(LOOT.b||LOOT.s||PH.dead)return;if(LOOT.band<=0)return;if(PH.hp>=100){msg('VIDA CHEIA');return}LOOT.b={t:0,hp:PH.hp};try{nz(.3,.25,1800,1,2,.2,'bandpass')}catch(e){}}
LOOT.bandStart=bandStart; // usado pelo botão de toque e pelo relógio (bandStart é local deste arquivo)
hB.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();bandStart()});
addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyV'&&typeof active!=='undefined'&&active&&GS.mode==='play'&&!(window.VEH&&VEH.cur))bandStart()});
// ---- segurar para revistar ----
let touchHeld=false;
function start(){const e=LOOT.tgt;if(!e||LOOT.s||LOOT.b||PH.dead)return;LOOT.s={e,t:0,hp:PH.hp,mag:W.mag};Z.noise(e.x,e.z,12);try{nz(.4,.2,900,1,2,.3,'bandpass')}catch(er){}}
useBtn.addEventListener('pointerdown',()=>{touchHeld=true});
for(const n of['pointerup','pointercancel','pointerleave'])useBtn.addEventListener(n,()=>{touchHeld=false});
{const _u=useAct;useAct=function(){if(LOOT.s)return;if(LOOT.tgt){if(!keys.KeyG)touchHeld=true;start();return}_u()}}
function findCorpse(){
  if(PH.dead||Z.on===false)return null;
  const L0=Math.hypot(vf.x,vf.z);let best=null,bd=REACH;
  for(const e of Z.list){if(!e.dead||e.searched||!e.rig||e.cor<=0)continue;
    const dx=(e.cx!==undefined?e.cx:e.x-Math.sin(e.h)*.8)-P.pos.x,dz=(e.cz!==undefined?e.cz:e.z-Math.cos(e.h)*.8)-P.pos.z,d=Math.hypot(dx,dz); // o corpo cai de costas
    if(d<bd&&(L0<.3||d<.7||(vf.x*dx+vf.z*dz)/(L0*d)>.4)){bd=d;best=e}}
  return best}
const bar=n=>'█'.repeat(Math.round(n*10)).padEnd(10,'░');
function show(t,btn){hint.textContent=t;hint.style.display='block';useBtn.classList.toggle('show',btn)}
let last=performance.now();
{const _w=worldTick;worldTick=function(dt){_w(dt);
  const now=performance.now(),el=Math.min(.1,(now-last)/1000);last=now;
  const moving=Math.hypot(P.vel.x,P.vel.z)>.8;
  LOOT.tgt=findCorpse();
  if(LOOT.s){const s=LOOT.s;
    if(!(keys.KeyG||touchHeld)||moving||PH.dead||PH.hp<s.hp||W.mag<s.mag||s.e.cor<=0){LOOT.s=null}
    else{s.t+=el;s.e.cor=Math.max(s.e.cor,2);show('REVISTANDO '+bar(s.t/T_SEARCH),true);if(s.t>=T_SEARCH){LOOT.s=null;LOOT.tgt=null;finishMP(s.e);hint.style.display='none';useBtn.classList.remove('show')}return}}
  if(LOOT.b){const b=LOOT.b;
    if(PH.dead||PH.hp<b.hp||P.sprinting){LOOT.b=null;msg('BANDAGEM INTERROMPIDA')}
    else{b.t+=el;show('APLICANDO BANDAGEM '+bar(b.t/T_BAND),false);if(b.t>=T_BAND){LOOT.b=null;LOOT.band--;heal(30);hud();msg('BANDAGEM · VIDA +30')}return}}
  if(LOOT.tgt)show((isTouch?'SEGURE USE':'SEGURE [G]')+' REVISTAR '+kind(LOOT.tgt),true)}}
})();
