// [HORNCAM] js/pwa.js
// ---------- PWA: service worker, instalação, atualização, modo offline ----------
(function(){
  const standalone=()=>matchMedia('(display-mode: fullscreen), (display-mode: standalone), (display-mode: minimal-ui)').matches||navigator.standalone===true;
  const say=t=>{try{if(typeof feed==='function')feed(t)}catch(e){}};
  // service worker (só em https ou localhost)
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
    addEventListener('load',()=>{
      navigator.serviceWorker.register('sw.js').then(reg=>{
        const ask=w=>{if(!w)return;
          const ready=()=>{if(navigator.serviceWorker.controller)offerUpdate(w)};
          if(w.state==='installed')ready();else w.addEventListener('statechange',()=>{if(w.state==='installed')ready()})};
        ask(reg.waiting);reg.addEventListener('updatefound',()=>ask(reg.installing));
        setInterval(()=>reg.update().catch(()=>{}),60*60*1000);
      }).catch(err=>console.warn('[pwa] service worker:',err));
      let reloading=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading)return;reloading=true;location.reload()});
    });
  }
  // nova versão: aviso discreto; atualiza só quando o jogador toca (não derruba a partida)
  function offerUpdate(w){
    if(document.getElementById('pwa-upd'))return;
    const b=document.createElement('button');b.id='pwa-upd';b.type='button';b.textContent='NOVA VERSÃO · TOCAR PARA ATUALIZAR';
    b.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:40;padding:9px 14px;background:rgba(9,13,10,.92);color:#e0b04a;border:1px solid #e0b04a;font:12px monospace;letter-spacing:1px;cursor:pointer';
    b.addEventListener('click',()=>{w.postMessage('skipWaiting');b.textContent='ATUALIZANDO…'});
    document.body.appendChild(b);}
  // instalar (Chrome/Edge/Android) e dica para iOS
  let deferred=null;
  const row=document.getElementById('pwarow'),btn=document.getElementById('optinstall'),hint=document.getElementById('pwahint');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(row&&!standalone())row.hidden=false});
  if(btn)btn.addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;if(row)row.hidden=true});
  addEventListener('appinstalled',()=>{deferred=null;if(row)row.hidden=true;say('APP INSTALADO')});
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios&&!standalone()&&hint){hint.hidden=false}
  // app instalado: tela cheia deitada no celular, armazenamento persistente (progresso e opções não somem)
  if(standalone()){
    try{if(screen.orientation&&screen.orientation.lock&&matchMedia('(pointer:coarse)').matches)screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
  }
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  // ---- 1ª abertura: baixa mapa, armas, veículos e modelos dos personagens para o celular (depois abre sem baixar nada) ----
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
    const bar=document.createElement('div');bar.style.cssText='position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:40;min-width:230px;padding:7px 12px;background:rgba(9,13,10,.9);color:#cfd6c8;border:1px solid #3c4a3a;font:11px monospace;letter-spacing:1px;text-align:center;display:none;pointer-events:none';
    const fill=document.createElement('div');fill.style.cssText='height:3px;margin-top:5px;background:#e0b04a;width:0';const tx=document.createElement('div');bar.append(tx,fill);document.body.appendChild(bar);
    navigator.serviceWorker.addEventListener('message',e=>{const m=e.data;if(!m||m.t!=='pc')return;
      bar.style.display='block';tx.textContent='BAIXANDO DADOS DO JOGO · '+Math.round(m.done/m.total*100)+'%';fill.style.width=(m.done/m.total*100)+'%';
      if(m.end){tx.textContent=m.fail?'DADOS BAIXADOS (alguns falharam)':'DADOS NO CELULAR ✓';if(!m.fail)try{localStorage.setItem('iod_data',window.__pcv)}catch(e){}setTimeout(()=>bar.style.display='none',2500)}});
    const start=async()=>{
      try{const c=navigator.connection;if(c&&(c.saveData||/2g/.test(c.effectiveType||'')))return;if(!navigator.onLine)return;
        const r=await fetch('assets/precache.json',{cache:'no-cache'});if(!r.ok)return;const j=await r.json();window.__pcv=j.v;
        let seen=null;try{seen=localStorage.getItem('iod_data')}catch(e){}if(seen===j.v)return;
        const reg=await navigator.serviceWorker.ready;(reg.active||navigator.serviceWorker.controller).postMessage({t:'precache',v:j.v,files:j.files,bytes:j.bytes})}catch(e){}};
    addEventListener('load',()=>setTimeout(start,4000));
  }
  // ---- instalação: dica quando o navegador não oferece o botão (Android: menu ⋮ › Instalar app) ----
  {const h=document.getElementById('pwahint');
   const android=/android/i.test(navigator.userAgent),framed=window.top!==window.self;
   if(h&&!standalone()&&!ios){
     if(framed){h.hidden=false;h.textContent='Para instalar, abra o jogo direto no navegador (Chrome), não dentro de outro app/janela.'}
     else if(android){setTimeout(()=>{if(!deferred){h.hidden=false;h.textContent='Android: toque no menu ⋮ do Chrome › "Instalar app" (ou "Adicionar à tela inicial"). Precisa ser HTTPS e no Chrome.'}},4000)}}}
  // conexão
  addEventListener('offline',()=>say('SEM CONEXÃO · SÓ O MODO SOLO FUNCIONA'));
  addEventListener('online',()=>say('CONEXÃO RESTABELECIDA'));
})();
