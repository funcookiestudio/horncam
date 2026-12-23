// [HORNCAM] js/net/network.js
// ---------- rede ----------
const NET_DEBUG=/[?&]debug=1/.test(location.search);
function netWarn(e){if(NET_DEBUG)console.warn('[net]',e)} // erros de rede só aparecem com ?debug=1
const NET_LOG_MAX=1200; // teto do histórico de eventos reenviado a quem entra (sem teto crescia sem limite)
function netLogPush(m){NET.log.push(m);if(NET.log.length>NET_LOG_MAX+100)NET.log.splice(0,NET.log.length-NET_LOG_MAX)}
const NET_RATE_MAX=240; // mensagens por segundo aceitas de cada conexão
const fin3=a=>Array.isArray(a)&&a.length===3&&Number.isFinite(a[0])&&Number.isFinite(a[1])&&Number.isFinite(a[2]);
const idx=(v,n)=>Number.isInteger(v)&&v>=0&&v<(n||4096),cnt=v=>v===undefined||(Number.isFinite(v)&&v>=0&&v<=5000),str=(v,n)=>typeof v==='string'&&v.length<=n,num=Number.isFinite;
const inMap=(x,z)=>Math.abs(x)<=6000&&Math.abs(z)<=6000;
// formato de cada mensagem (tipos, tamanhos, faixas). Tipo que não está aqui é descartado: mensagem nova precisa entrar nesta tabela.
const NET_FMT={
  st:m=>num(m.x)&&num(m.y)&&num(m.z)&&inMap(m.x,m.z)&&Math.abs(m.y)<3000&&num(m.yw)&&num(m.pt),
  sh:()=>true,
  vi:m=>fin3(m.p)&&fin3(m.n)&&fin3(m.d)&&cnt(m.c)&&cnt(m.b),sr:m=>fin3(m.p)&&fin3(m.n)&&fin3(m.d),
  di:m=>fin3(m.p)&&fin3(m.n)&&fin3(m.d)&&str(m.k,4)&&fin3(m.q)&&cnt(m.c),
  dh:m=>idx(m.i)&&fin3(m.p)&&fin3(m.n),pi:m=>fin3(m.p)&&fin3(m.n),
  bl:m=>fin3(m.p)&&fin3(m.n)&&num(m.r)&&m.r>0&&m.r<=12,
  dm:m=>str(m.to,80)&&num(m.n)&&m.n>0&&m.n<=250,
  kill:m=>str(m.v,80)&&(m.k==null||str(m.k,80)),
  dr:m=>idx(m.i),mg:m=>idx(m.i),lp:m=>idx(m.i),sl:m=>idx(m.i),pl:m=>idx(m.i),sw:m=>idx(m.w)&&idx(m.c,64),fb:m=>idx(m.w)&&idx(m.j,8),
  abq:m=>idx(m.i),ab:m=>idx(m.i)&&num(m.c),fzq:m=>idx(m.i),fz:m=>idx(m.i),fr:m=>idx(m.i),blk:m=>idx(m.wi)&&num(m.seed),
  cy:()=>true,zs:m=>Array.isArray(m.l)&&m.l.length<=120,zc:()=>true,zk:()=>true,zh:()=>true,zd:()=>true,zlq:()=>true,zlr:()=>true,
  join:m=>!!m.p&&str(m.p.id,80)&&str(m.p.n,12)&&idx(m.p.s,MAXP),leave:m=>str(m.id,80),
  vq:m=>str(m.k,8),vo:m=>str(m.k,8),vx:m=>str(m.k,8)&&vehSt(m.s),vs:m=>str(m.k,8)&&vehSt(m.s),va:m=>Array.isArray(m.l)&&m.l.length<=12,zv:m=>num(m.i)&&num(m.dx)&&num(m.dz)};
const vehSt=s=>Array.isArray(s)&&s.length===8&&s.every(num)&&inMap(s[0],s[2]); // veículo: x,y,z,direção,arfagem,rolagem,esterço,velocidade
function netValid(m){return !!m&&typeof m==='object'&&typeof m.t==='string'&&Object.prototype.hasOwnProperty.call(NET_FMT,m.t)&&NET_FMT[m.t](m)}
// quem pode mandar o quê (conferido pelo anfitrião ANTES de aplicar e repassar)
const NET_HOST_ONLY=new Set(['cy','zs','zc','zk','zd','zlr','ab','fz','fr','blk','bl','join','leave','vo','va']); // decisões do anfitrião: um convidado não pode mandar
const NET_TO_HOST=new Set(['abq','fzq','zlq','zh','zv','vq']);                                                    // pedidos ao anfitrião: não são repassados aos outros
const NET_WK={}; // últimas 2 armas vistas na mão de cada jogador (o dano não pode passar do que elas causam)
function netWeapon(id,k){if(typeof PK_BY==='undefined'||!Object.prototype.hasOwnProperty.call(PK_BY,k))return;const a=NET_WK[id]||(NET_WK[id]=[]);if(a[0]!==k){const i=a.indexOf(k);if(i>=0)a.splice(i,1);a.unshift(k);a.length=Math.min(a.length,2)}}
function netMaxDmg(id){let mx=60;for(const k of NET_WK[id]||[]){const b=window.BAL&&BAL.B[k];if(b)mx=Math.max(mx,Math.ceil(b.d*(b.hm||2.1))+1)}return mx} // 60 = soco
function netAllowed(m,from){
  if(NET_HOST_ONLY.has(m.t))return false;
  const r=NET.rem[from];
  switch(m.t){
    case 'st':if(m.wk)netWeapon(from,m.wk);return true;
    case 'dm':case 'zh':if(!r||r.dead)return false;if(m.t==='dm'&&(m.to===from||!NET.players[m.to]))return false;if(num(m.n))m.n=Math.min(m.n,netMaxDmg(from));return true;
    case 'kill':return m.v===from&&(m.k==null||!!NET.players[m.k]);   // cada um só anuncia a própria morte
    case 'sh':return !!r&&!r.dead;
    case 'vs':case 'vx':return !!window.VEH&&VEH.own&&VEH.own[m.k]===from;   // só quem está dirigindo move o veículo
  }
  return true}
NET.send=function(m){
  if(!NET.on)return;m.f=NET.id;
  if(NET.host){
    if(m.t==='vi'||m.t==='bl'||m.t==='sr'||m.t==='di')netLogPush(m);
    for(const id in NET.conns){const c=NET.conns[id];if(c.open)try{c.send(m);}catch(e){netWarn(e)}}
  }else if(NET.hc&&NET.hc.open){try{NET.hc.send(m);}catch(e){netWarn(e)}}
};
function sendState(){
  NET.send({t:'st',x:+P.pos.x.toFixed(2),y:+P.y.toFixed(2),z:+P.pos.z.toFixed(2),yw:+P.yaw.toFixed(3),pt:+P.pitch.toFixed(3),
    c:P.crouch?1:0,fl:flashOn?1:0,dd:PH.dead?1:0,ch:window.IOD_CHAR,cu:cpPack(window.IOD_CUST),wk:(typeof PK!=='undefined'&&PK.on&&!PH.dead)?PK.key:'',rl:(typeof PK!=='undefined'&&PK.on&&PK.rl)?1:0});
}
// mensagens vindas de qualquer jogador (já com m.f = id de quem enviou)
function handle(m){try{if(netValid(m))handleMsg(m)}catch(e){netWarn(e)}} // uma mensagem ruim não derruba as seguintes
function handleMsg(m){
  const f=m.f;
  switch(m.t){
    case 'st':{const r=NET.rem[f];if(r)applyState(r,m);break;}
    case 'cy':{if(window.ILHA_CICLO&&ILHA_CICLO.net&&NET.hc&&NET.hc.peer===m.f)ILHA_CICLO.net(m);break;} // hora do dia e relâmpagos: só valem os do anfitrião
    case 'sh':{const r=NET.rem[f];if(!r)break;if(NET.host&&window.ZOM&&ZOM.remShot)ZOM.remShot(r,m.s);if(m.s){SV=attn(r.cur.x,r.cur.z);nz(.08,.6,1400,.3,3,.3);tn(240,90,.05,.35);SV=1;break}r.mzT=.06;SV=attn(r.cur.x,r.cur.z);sfx('shot');SV=1;break;}
    case 'vi':{SV=attn(m.p[0],m.p[2]);voxFx(new V3(...m.p),new V3(...m.n),new V3(...m.d),m.c,m.b|0,m.s,false,m.mt);SV=1;break;}
    case 'di':{SV=attn(m.p[0],m.p[2]);decFx(m.k,m.q,m.p,m.n,m.d,m.c,m.s,false);SV=1;break;}
    case 'sr':{SV=attn(m.p[0],m.p[2]);steelFx(new V3(...m.p),new V3(...m.n),new V3(...m.d),false);SV=1;break;}
    case 'dh':{const d=doors[m.i];if(d&&!d.broken){SV=attn(m.p[0],m.p[2]);const P_=new V3(...m.p),N_=new V3(...m.n);doorBullet(d,P_,N_,m.s);propFx(P_,N_);SV=1}break;}
    case 'pi':{SV=attn(m.p[0],m.p[2]);propFx(new V3(...m.p),new V3(...m.n));SV=1;break;}
    case 'bl':{NET.lastBy=f;SV=Math.min(1,attn(m.p[0],m.p[2])*3);blast(new V3(...m.p),m.r,new V3(...m.n),m.s,false);SV=1;break;}
    case 'fb':if(typeof MOD.fbSet==='function')MOD.fbSet(m.w,m.j,m.s,false);break;
    case 'fzq':{if(NET.host&&typeof MOD.fuseTake==='function'){const f=FSP.items[m.i];if(f&&!f.got){MOD.fuseTake(m.i,true,m.f);NET.send({t:'fz',i:m.i,w:m.f})}}break;}   // anfitrião decide quem pega
    case 'zs':case 'zc':case 'zk':case 'zh':case 'zd':case 'zlq':case 'zlr':{if(window.ZOM&&ZOM.net)ZOM.net(m);break;}   // zumbis (anfitrião decide)
    case 'pl':if(typeof MOD.pillTake==='function')MOD.pillTake(m.i,true);break;
    case 'fz':{if(typeof MOD.fuseTake==='function')MOD.fuseTake(m.i,true,m.w);break;}
    case 'fr':{if(typeof MOD.fuseRespawn==='function')MOD.fuseRespawn(m.i);break;}
    case 'blk':{if(typeof blkStart!=='undefined')blkStart(m.wi,m.seed,true);break;}
    case 'sl':{if(typeof breakStreetLamp!=='undefined')breakStreetLamp(m.i,false);break;}
    case 'lp':{const L=lamps[m.i];if(L){SV=attn(L.p.position.x,L.p.position.z);breakLamp(m.i,false);SV=1;}break;}
    case 'sw':{const b=BRKW[m.w];if(b){SV=attn(b.x,b.z);setBreaker(m.w,m.c,!!m.v,false);SV=1}break;}
    case 'mg':{if(typeof MORG!=='undefined')MORG.set(m.i,!!m.o,true);break;}
    case 'dr':{const d=doors[m.i];if(d){SV=attn(d.hx,d.hz);setDoor(d,!!m.o);SV=1;}break;}
    case 'abq':{if(NET.host){const b=ABX[m.i];if(b&&abLeft(b)<=0){abOpen(m.i,false,AB_CD);NET.send({t:'ab',i:m.i,w:f,c:AB_CD});}}break;}
    case 'ab':{abOpen(m.i,m.w===NET.id,m.c);break;}
    case 'vq':case 'vo':case 'vx':case 'vs':case 'va':case 'zv':{if(window.VEH&&VEH.net)VEH.net(m);break;} // veículos (veiculos.js)
    case 'dm':{if(m.to===NET.id){NET.lastBy=f;hurt(m.n);}break;}
    case 'kill':{
      const v=NET.players[m.v],k=(m.k&&m.k!==m.v)?NET.players[m.k]:null;
      if(v)v.d++;if(k)k.k++;
      feed(k?k.n+' ▸ '+(v?v.n:'?'):(v?v.n+' morreu':''));refreshUI();break;}
    case 'join':{if(m.p&&m.p.id!==NET.id){addRemote(m.p);feed(m.p.n+' entrou');refreshUI();}break;}
    case 'leave':{removeRemote(m.id);break;}
  }
}
// ---- anfitrião: recebe dados de um cliente, processa e retransmite ----
function onConnData(conn,m){
  if(!m||typeof m!=='object')return;
  {const now=performance.now(),r=conn._rt||(conn._rt={t:now,c:0});if(now-r.t>1000){r.t=now;r.c=0}if(++r.c>NET_RATE_MAX)return} // excesso de mensagens por segundo é descartado
  if(m.t==='hi'){
    if(NET.players[conn.peer])return;
    if((m.mp||'galpao')!==window.MAPA){try{conn.send({t:'badmap',mp:window.MAPA});}catch(e){netWarn(e)}setTimeout(()=>{try{conn.close();}catch(e){netWarn(e)}},400);return;} // cada sala só aceita quem está no mesmo mapa
    const used=new Set(Object.values(NET.players).map(p=>p.s));let s=0;while(used.has(s))s++;
    if(s>=MAXP){try{conn.send({t:'full'});}catch(e){netWarn(e)}setTimeout(()=>{try{conn.close();}catch(e){netWarn(e)}},400);return;}
    const p={id:conn.peer,n:sanitize(m.n),s,k:0,d:0};
    NET.players[p.id]=p;NET.conns[p.id]=conn;
    try{conn.send({t:'init',you:s,pl:Object.values(NET.players),log:NET.log,dr:doors.map(d=>d.open?1:0),lm:lamps.map(L=>L.dead?1:0),sw:SW.map(a=>a.map(v=>v?1:0)),ab:ABX.map(b=>Math.ceil(abLeft(b))),pu:typeof PIL!=='undefined'?PIL.items.map(f=>f.got?1:0):[],fu:typeof FSP!=='undefined'?FSP.items.map(f=>f.got?1:0):[],fb:typeof FBX!=='undefined'?Object.keys(FBX.fz).map(k=>[+k,FBX.fz[k].slice()]):[]});}catch(e){netWarn(e)}
    if(window.VEH&&VEH.snap)try{conn.send(VEH.snap())}catch(e){netWarn(e)} // onde está cada veículo e quem dirige
    for(const id in NET.conns)if(id!==p.id)try{NET.conns[id].send({t:'join',p});}catch(e){netWarn(e)}
    addRemote(p);feed(p.n+' entrou');refreshUI();return;
  }
  if(!NET.players[conn.peer])return;
  if(!netValid(m)||!netAllowed(m,conn.peer)){netWarn('descartada: '+m.t);return} // inválida ou sem permissão: não aplica nem retransmite
  m.f=conn.peer;handle(m);if(NET_TO_HOST.has(m.t))return;
  if(m.t==='dm'){const c=NET.conns[m.to];if(c&&c.open)try{c.send(m)}catch(e){netWarn(e)}return} // dano: só para quem levou
  if(m.t==='vi'||m.t==='bl'||m.t==='sr'||m.t==='di')netLogPush(m);
  for(const id in NET.conns)if(id!==conn.peer&&NET.conns[id].open)try{NET.conns[id].send(m);}catch(e){netWarn(e)}
}
function dropConn(conn){
  const id=conn.peer;if(!NET.conns[id]&&!NET.players[id])return;
  delete NET.conns[id];delete NET_WK[id];
  if(NET.players[id]){for(const o in NET.conns)try{NET.conns[o].send({t:'leave',id});}catch(e){netWarn(e)}removeRemote(id);}
}
// ---- cliente: estado inicial enviado pelo anfitrião ----
function onInit(m,code){
  NET.host=false;NET.on=true;NET.code=code;NET.slot=m.you;NET.players={};
  m.pl.forEach(p=>{NET.players[p.id]=p;});
  DEFER=true;
  for(const e of m.log){
    if(e.t==='vi')voxFx(new V3(...e.p),new V3(...e.n),new V3(...e.d),e.c,e.b|0,e.s,true,e.mt);
    else if(e.t==='bl')blast(new V3(...e.p),e.r,new V3(...e.n),e.s,true);
    else if(e.t==='di')decFx(e.k,e.q,e.p,e.n,e.d,e.c,e.s,true);
    else if(e.t==='sr')steelFx(new V3(...e.p),new V3(...e.n),new V3(...e.d),true);
  }
  DEFER=false;DIRTY.forEach(rebuild);DIRTY.clear();
  m.dr.forEach((o,i)=>{if(doors[i])setDoor(doors[i],!!o,true);});
  (m.sw||[]).forEach((a,wi)=>a.forEach((v,ci)=>setBreaker(wi,ci,!!v,true)));
  (m.lm||[]).forEach((o,i)=>{if(o)breakLamp(i,true);});
  (m.ab||[]).forEach((c,i)=>{if(c>0)abOpen(i,false,c,true);});
  (m.pu||[]).forEach((g,i)=>{if(g&&typeof MOD.pillTake==='function')MOD.pillTake(i,true)});
  (m.fu||[]).forEach((g,i)=>{if(g&&typeof MOD.fuseTake==='function')MOD.fuseTake(i,true,-1)});
  (m.fb||[]).forEach(e=>e[1].forEach((st,j)=>{if(typeof MOD.fbSet==='function')MOD.fbSet(e[0],j,st,true)}));
  m.pl.forEach(p=>addRemote(p));
  spawnAt(SPAWNS[NET.slot%SPAWNS.length]);
  lobbyConnected();
}

