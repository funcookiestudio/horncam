// [HORNCAM] js/ui/flow.js — fluxo guiado do menu (painel #flow, embaixo, com o monitor do mapa aparecendo atrás)
// SOLO:        mapa → personagem → armas → jogo
// MULTIPLAYER: criar sala (mapa → código e jogadores) ou entrar (código) → personagem → armas → jogo
// O jogo carrega 1 mapa por vez: trocar de mapa recarrega a página e o fluxo continua sozinho (sessionStorage 'iod_resume').
const FL={el:document.getElementById('flow'),step:'',mode:'solo',map:null,stat:null,tm:0,code:''};
const FL_MAPS=[{id:'galpao',n:'GALPÕES',d:'O centro logístico. Corredores, prateleiras e galpões grandes.'},{id:'sanatorio',n:'SANATÓRIO',d:'Hospício abandonado de dois andares. Paredes destrutíveis, portas, escada e janelas.'},{id:'ilha',n:'ILHA',d:'A ilha Blackridge, de dia. Terreno aberto, rio, pontes e estradas de terra. Você começa numa estrada.'}];
const flClk=(el,fn)=>{el.onclick=fn};
const flMapName=id=>(FL_MAPS.find(m=>m.id===id)||{}).n||id;
const flNm=()=>document.getElementById('nm');
const _flSS=setStatus;setStatus=function(t){_flSS(t);if(FL.stat)FL.stat.textContent=t};
function flSteps(list,cur){return '<div class="fl-steps">'+list.map((t,i)=>(i?'<i>›</i>':'')+(i===cur?'<b>'+t+'</b>':'<span>'+t+'</span>')).join('')+'</div>'}
function flStepsFor(k){
  const solo=['MAPA','PERSONAGEM','ARMAS'],mp=['SALA','PERSONAGEM','ARMAS'];
  return flSteps(FL.mode==='solo'?solo:mp,k)}
function flRender(html,bind){FL.el.innerHTML=html;FL.stat=FL.el.querySelector('.fl-stat');FL.el.classList.add('on');ov.classList.add('fl');if(bind)bind(FL.el)}
function flClose(){FL.el.classList.remove('on');ov.classList.remove('fl');FL.step='';clearInterval(FL.tm)}
function flBack(){flClose();ov.classList.remove('pick');pickMap=null;mapBtns.forEach(b=>b.classList.remove('on'));if(typeof menuUnfocus==='function')menuUnfocus()}
function flOpen(w){
  if(NET.on){flRoom();return}     // já está numa sala: o caminho é pela sala
  if(w==='solo'){FL.mode='solo';flMap()}else flMp()}
// ---- multiplayer: criar ou entrar ----
function flMp(){
  FL.step='mp';FL.mode='mp';if(typeof menuUnfocus==='function')menuUnfocus();
  flRender(flStepsFor(0)+'<div class="fl-title">MULTIPLAYER</div><div class="fl-sub">Jogue com amigos na mesma sala. Um cria a sala e passa o código; os outros entram com ele.</div>'+
    '<div class="fl-lab">SEU NOME</div><input id="fl-nm" maxlength="12" placeholder="OPERADOR" autocomplete="off" value="'+(flNm().value||'')+'">'+
    '<div class="fl-cards"><button class="fl-card" data-a="host" type="button"><b>CRIAR SALA</b><small>Você escolhe o mapa e recebe um código para chamar os amigos.</small></button>'+
    '<button class="fl-card" data-a="join" type="button"><b>ENTRAR EM SALA</b><small>Digite o código de 4 letras que seu amigo passou.</small></button></div>'+
    '<div class="fl-act"><button class="fl-btn sec" data-a="back" type="button">‹ VOLTAR</button></div>',
    el=>{const nm=el.querySelector('#fl-nm');nm.addEventListener('input',()=>{flNm().value=nm.value;setPname()});['keydown','keyup'].forEach(ev=>nm.addEventListener(ev,e=>e.stopPropagation()));
      flClk(el,e=>{const a=e.target.closest('[data-a]');if(!a)return;flNm().value=nm.value;
        if(a.dataset.a==='back')flBack();else if(a.dataset.a==='host'){FL.mode='host';flMap()}else flJoin()})})}
function flJoin(auto){
  FL.step='join';FL.mode='join';
  flRender(flStepsFor(0)+'<div class="fl-title">ENTRAR EM SALA</div><div class="fl-sub">Digite o código que o anfitrião passou. O mapa muda sozinho para o da sala.</div>'+
    '<input id="fl-rc" maxlength="4" placeholder="CÓDIGO" autocomplete="off" autocapitalize="characters" value="'+(FL.code||'')+'">'+
    '<div class="fl-stat"></div><div class="fl-act"><button class="fl-btn pri" data-a="go" type="button">ENTRAR</button><button class="fl-btn sec" data-a="back" type="button">‹ VOLTAR</button></div>',
    el=>{const rc=el.querySelector('#fl-rc');['keydown','keyup'].forEach(ev=>rc.addEventListener(ev,e=>{e.stopPropagation();if(ev==='keydown'&&e.key==='Enter')go()}));
      const go=()=>{FL.code=rc.value.toUpperCase();document.getElementById('rc').value=FL.code;joinRoom();watch()};
      const watch=()=>{clearInterval(FL.tm);FL.tm=setInterval(()=>{if(FL.step!=='join'){clearInterval(FL.tm);return}if(NET.on){clearInterval(FL.tm);flRoom()}},400)};
      flClk(el,e=>{const a=e.target.closest('[data-a]');if(!a)return;if(a.dataset.a==='back'){netReset();flMp()}else go()});
      if(auto){rc.value=FL.code;go()}else rc.focus()})}
// ---- mapa (solo e criar sala) ----
function flMap(){
  FL.step='map';FL.map=window.MAPA;
  const host=FL.mode==='host';
  flRender(flStepsFor(0)+'<div class="fl-title">'+(host?'MAPA DA SALA':'ESCOLHA O MAPA')+'</div><div class="fl-sub">'+(host?'Todos na sala jogam neste mapa.':'Cada mapa é um monitor da sala de vigilância.')+'</div>'+
    '<div class="fl-cards">'+FL_MAPS.filter(m=>m.id==='ilha').map(m=>'<button class="fl-card'+(m.id===FL.map?' on':'')+'" data-m="'+m.id+'" type="button"><b>'+m.n+'</b><small>'+m.d+'</small></button>').join('')+'</div>'+
    '<div class="fl-act"><button class="fl-btn pri" data-a="go" type="button">'+(host?'CRIAR SALA':'CONTINUAR')+' ›</button><button class="fl-btn sec" data-a="back" type="button">‹ VOLTAR</button></div>',
    el=>{selectMap(FL.map);
      flClk(el,e=>{const c=e.target.closest('[data-m]');
        if(c){FL.map=c.dataset.m;el.querySelectorAll('.fl-card').forEach(x=>x.classList.toggle('on',x===c));selectMap(FL.map);return}
        const a=e.target.closest('[data-a]');if(!a)return;
        if(a.dataset.a==='back'){if(host)flMp();else flBack();return}
        if(FL.map!==window.MAPA){ // outro mapa: recarrega e continua daqui
          try{sessionStorage.setItem('iod_resume',FL.mode);sessionStorage.setItem('iod_pick',FL.map);location.hash=FL.map}catch(x){}location.reload();return}
        if(host)flHost();else flChar()})})}
// ---- criar sala (já no mapa certo) ----
function flHost(){
  FL.step='hosting';
  flRender(flStepsFor(0)+'<div class="fl-title">CRIANDO SALA…</div><div class="fl-stat">Conectando.</div><div class="fl-act"><button class="fl-btn sec" data-a="back" type="button">‹ VOLTAR</button></div>',
    el=>{flClk(el,e=>{if(e.target.closest('[data-a]')){netReset();flMp()}})});
  startHost(0);
  clearInterval(FL.tm);FL.tm=setInterval(()=>{if(FL.step!=='hosting'){clearInterval(FL.tm);return}if(NET.on){clearInterval(FL.tm);flRoom()}},400)}
// ---- sala: código, jogadores, continuar ----
function flRoom(){
  FL.step='room';clearInterval(FL.tm);
  const host=NET.host;
  flRender(flStepsFor(0)+'<div class="fl-title">SALA · '+flMapName(window.MAPA)+'</div>'+
    '<div class="fl-lab">CÓDIGO DA SALA'+(host?' (TOQUE PARA COPIAR)':'')+'</div><div class="fl-code" id="fl-code">'+NET.code+'</div>'+
    '<div class="fl-players" id="fl-pl"></div><div class="fl-stat">'+(host?'Passe o código aos amigos. Quando todos entrarem, continue.':'Conectado! Continue para escolher seu personagem.')+'</div>'+
    '<div class="fl-act"><button class="fl-btn pri" data-a="go" type="button">PERSONAGEM ›</button><button class="fl-btn sec" data-a="out" type="button">‹ SAIR DA SALA</button></div>',
    el=>{el.querySelector('#fl-code').onclick=()=>{try{navigator.clipboard.writeText(NET.code);FL.stat.textContent='Código copiado.'}catch(e){}};
      flClk(el,e=>{const a=e.target.closest('[data-a]');if(!a)return;if(a.dataset.a==='out'){netReset();flBack();setStatus('');return}flChar()})});
  const draw=()=>{const l=document.getElementById('fl-pl');if(!l||FL.step!=='room'){clearInterval(FL.tm);return}
    if(!NET.on){clearInterval(FL.tm);flMp();return}
    l.textContent='';Object.values(NET.players).sort((a,b)=>a.s-b.s).forEach(p=>{const d=document.createElement('div');if(p.id===NET.id)d.className='me';
      const n=document.createElement('b');n.textContent=p.n;const t=document.createElement('span');t.textContent=(p.s===0?'ANFITRIÃO':'')+(p.id===NET.id?(p.s===0?' · VOCÊ':'VOCÊ'):'');d.append(n,t);l.appendChild(d)})};
  draw();FL.tm=setInterval(draw,700)}
// ---- personagem → armas → jogo ----
function flChar(){
  FL.step='char';
  charOpen(()=>loadoutOpen(flStart,flChar))}
function flStart(){
  flClose();pickMap=window.MAPA;startMap()}
// ---- retomada depois de recarregar para trocar de mapa ----
(function(){
  let r=null,j=null;try{r=sessionStorage.getItem('iod_resume');j=sessionStorage.getItem('iod_join');sessionStorage.removeItem('iod_resume');sessionStorage.removeItem('iod_join')}catch(e){}
  if(!r&&!j)return;
  setTimeout(()=>{ov.classList.remove('pick');
    if(j){FL.mode='join';FL.code=j;flJoin(true)}
    else if(r==='solo'){FL.mode='solo';flChar()}
    else if(r==='host'){FL.mode='host';flHost()}},700)})();
