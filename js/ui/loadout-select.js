// [HORNCAM] js/ui/loadout-select.js — tela de loadout: escolha exatamente 2 armas do pack (primária e secundária) antes de iniciar
// Resultado em window.IOD_LOADOUT (['AK47','Glock17']) e sessionStorage 'iod_load' (sobrevive ao reload de troca de mapa). Miniaturas vêm do próprio FBX (pack-data.js).
window.IOD_LOADOUT=null;try{const j=JSON.parse(sessionStorage.getItem('iod_load')||'null');if(Array.isArray(j)&&j.length===2&&j.every(k=>PK_BY[k]))window.IOD_LOADOUT=j}catch(e){}
const LO={el:null,sel:[],cb:null,back:null,ready:false,th:null};
const LO_T={pistol:'PISTOLA',smg:'SUBMETRALHADORA',rifle:'FUZIL',lmg:'METRALHADORA',sniper:'SNIPER',shotgun:'ESCOPETA',minigun:'MINIGUN'};
function loBuild(){
  if(LO.el)return;
  const el=LO.el=document.createElement('div');el.id='loadout';
  el.innerHTML='<div class="lo-top">LOADOUT · ESCOLHA 2 ARMAS</div><div class="lo-slots"><div class="lo-slot" data-s="0"><i>1 · PRIMÁRIA</i><b>—</b></div><div class="lo-slot" data-s="1"><i>2 · SECUNDÁRIA</i><b>—</b></div></div>'+
    '<div class="lo-grid"><div class="lo-load">CARREGANDO ARMAS…</div></div><div class="lo-act"><button type="button" id="lo-ok" disabled>CONFIRMAR</button><button type="button" id="lo-back">‹ VOLTAR</button></div>';
  document.body.appendChild(el);
  el.addEventListener('click',e=>{
    const c=e.target.closest('.lo-card');if(c){loToggle(c.dataset.k);return}
    const s=e.target.closest('.lo-slot');if(s){const k=LO.sel[+s.dataset.s];if(k)loToggle(k);return}
    if(e.target.closest('#lo-ok')){if(LO.sel.length!==2)return;window.IOD_LOADOUT=LO.sel.slice();try{sessionStorage.setItem('iod_load',JSON.stringify(LO.sel))}catch(x){}const cb=LO.cb;loClose();if(cb)cb();return}
    if(e.target.closest('#lo-back')){const b=LO.back;loClose();if(b)b()}});
  addEventListener('keydown',e=>{if(LO.el.classList.contains('on')&&e.code==='Escape'){const b=LO.back;loClose();if(b)b()}})}
function loStat(v){return '<span class="lo-bar">'+'<u></u>'.repeat(v)+'<u class="off"></u>'.repeat(5-v)+'</span>'}
function loRender(){
  const g=LO.el.querySelector('.lo-grid');g.innerHTML='';
  for(const d of PK_DEFS){if(!LO.th[d.k])continue;
    const c=document.createElement('div');c.className='lo-card';c.dataset.k=d.k;
    c.innerHTML='<img src="'+LO.th[d.k]+'" alt=""><div class="lo-n">'+d.n+'</div><div class="lo-t">'+LO_T[d.t]+' · '+d.cap+'</div><div class="lo-s"><em>DANO</em>'+loStat(d.d)+'<em>CADÊNCIA</em>'+loStat(d.r)+'<em>CONTROLE</em>'+loStat(d.c)+'</div>';
    g.appendChild(c)}
  loSync()}
function loSync(){
  LO.el.querySelectorAll('.lo-card').forEach(c=>{const i=LO.sel.indexOf(c.dataset.k);c.classList.toggle('on',i>=0);c.dataset.n=i>=0?i+1:''});
  LO.el.querySelectorAll('.lo-slot').forEach((s,i)=>{const k=LO.sel[i];s.querySelector('b').textContent=k?PK_BY[k].n:'—';s.classList.toggle('full',!!k)});
  LO.el.querySelector('#lo-ok').disabled=LO.sel.length!==2}
function loToggle(k){
  const i=LO.sel.indexOf(k);
  if(i>=0)LO.sel.splice(i,1);else{if(LO.sel.length>=2)LO.sel.shift(); // 3ª escolha troca a mais antiga: só 2 armas equipadas
    LO.sel.push(k)}
  loSync()}
function loadoutOpen(cb,back){
  loBuild();LO.cb=cb;LO.back=back;LO.el.classList.add('on');
  LO.sel=(window.IOD_LOADOUT||[]).slice();loSync();
  if(LO.ready){loRender();return}
  pkLoad().then(pk=>{LO.th=pkThumbs(pk,180);LO.ready=true;if(LO.el.classList.contains('on'))loRender()}).catch(e=>{console.error('loadout',e);LO.el.querySelector('.lo-load').textContent='ERRO AO CARREGAR AS ARMAS'})}
function loClose(){LO.el.classList.remove('on')}
