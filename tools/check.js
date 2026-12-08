#!/usr/bin/env node
// [HORNCAM] tools/check.js — verificação estática, sem navegador. Uso: npm install && npm run check [-- autopsia|sanatorio]
// Confere, na ordem de carga do index.html (com o mapa escolhido): erro de sintaxe, declaração global duplicada entre arquivos,
// nome usado sem declaração em lugar nenhum e símbolo global que ninguém usa. Sai com código 1 se achar erro de sintaxe, duplicata ou nome sem declaração.
const fs=require('fs'),path=require('path'),acorn=require('acorn'),walk=require('acorn-walk');
const root=path.join(__dirname,'..');
const mapa=process.argv[2]==='autopsia'?'autopsia':process.argv[2]==='sanatorio'?'sanatorio':process.argv[2]==='ilha'?'ilha':'galpao';
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const order=[...html.matchAll(/<script src="(js\/[^"+]+\.js)"/g)].map(m=>m[1]).filter(f=>!f.startsWith('js/vendor/')); // bibliotecas de terceiros ficam de fora
order.splice(order.indexOf('js/world/spatial-manager.js'),0,mapa==='autopsia'?'js/world/map-autopsy.js':mapa==='sanatorio'?'js/world/map-sanatorio.js':mapa==='ilha'?'js/world/map-ilha.js':'js/world/map-warehouse.js');
// nomes que o navegador/bibliotecas já fornecem
const builtins=new Set(Object.getOwnPropertyNames(globalThis));
`window document navigator location localStorage sessionStorage performance requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval THREE Peer AudioContext webkitAudioContext fetch URL URLSearchParams Image Audio Blob FileReader XMLHttpRequest WebSocket MediaRecorder screen history console alert confirm prompt getComputedStyle matchMedia devicePixelRatio innerWidth innerHeight addEventListener removeEventListener dispatchEvent Event CustomEvent KeyboardEvent MouseEvent TouchEvent PointerEvent OffscreenCanvas ImageData crypto MutationObserver ResizeObserver IntersectionObserver AbortController Notification caches self indexedDB atob btoa structuredClone queueMicrotask WebGLRenderingContext WebGL2RenderingContext HTMLElement HTMLCanvasElement DOMParser Path2D MediaStream speechSynthesis SpeechSynthesisUtterance orientation scrollTo open close focus blur OfflineAudioContext AudioBuffer Worker postMessage`.split(/\s+/).forEach(b=>builtins.add(b));
const names=p=>{const s=new Set();(function f(x){if(!x)return;if(x.type==='Identifier')s.add(x.name);else if(x.type==='ObjectPattern')x.properties.forEach(y=>f(y.value||y.argument));else if(x.type==='ArrayPattern')x.elements.forEach(f);else if(x.type==='AssignmentPattern')f(x.left);else if(x.type==='RestElement')f(x.argument)})(p);return s};
let erros=0;const decl=new Map(),files={};
for(const f of order){
  const src=fs.readFileSync(path.join(root,f),'utf8');let ast;
  try{ast=acorn.parse(src,{ecmaVersion:2022,locations:true})}catch(e){console.log('SINTAXE',f,e.message);erros++;continue}
  files[f]={src,ast};
  const add=(n,kind,line)=>{(decl.get(n)||decl.set(n,[]).get(n)).push({f,kind,line})};
  for(const st of ast.body){
    if(st.type==='VariableDeclaration')st.declarations.forEach(d=>names(d.id).forEach(n=>add(n,st.kind,st.loc.start.line)));
    else if(st.type==='FunctionDeclaration'||st.type==='ClassDeclaration')add(st.id.name,'function',st.loc.start.line);
  }
  walk.full(ast,n=>{if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&n.left.object.name==='window'&&!n.left.computed)add(n.left.property.name,'window',n.loc.start.line)});
}
// 1) duplicatas entre arquivos (const/let/function repetidos quebram o carregamento)
for(const [n,a] of decl){const fs_=new Set(a.filter(x=>x.kind!=='window').map(x=>x.f));if(fs_.size>1){console.log('DUPLICADO',n,a.map(x=>x.f+':'+x.line).join(' '));erros++}}
// 2) nomes sem declaração (escopo simplificado: tudo que é declarado dentro do próprio arquivo conta como local)
for(const f of order){if(!files[f])continue;const {ast}=files[f];const loc=new Set();
  walk.full(ast,n=>{if(n.type==='VariableDeclarator')names(n.id).forEach(x=>loc.add(x));
    if(/Function|Class/.test(n.type)){if(n.id)loc.add(n.id.name);(n.params||[]).forEach(p=>names(p).forEach(x=>loc.add(x)))}
    if(n.type==='CatchClause'&&n.param)names(n.param).forEach(x=>loc.add(x))});
  const vistos=new Set();
  walk.ancestor(ast,{Identifier(n,st,anc){const par=anc[anc.length-2];
    if(par&&((par.type==='MemberExpression'&&par.property===n&&!par.computed)||(par.type==='Property'&&par.key===n&&!par.computed&&!par.shorthand)||(par.type==='MethodDefinition'&&par.key===n)||/Labeled|Break|Continue/.test(par.type)))return;
    const nm=n.name;if(nm==='undefined'||nm==='arguments'||loc.has(nm)||builtins.has(nm)||decl.has(nm)||vistos.has(nm))return;
    // acesso protegido por typeof é intencional (módulo opcional)
    if(par&&par.type==='UnaryExpression'&&par.operator==='typeof')return;
    vistos.add(nm);console.log('SEM DECLARACAO',f+':'+n.loc.start.line,nm);erros++}});
}
// 3) símbolos globais sem nenhum uso (conta `...nome`, `typeof nome` e usos em outros arquivos e no HTML)
let todo=html;for(const f in files)todo+='\n'+files[f].src.split('\n').filter(l=>l.length<20000).join('\n');
const mortos=[];for(const [n,a] of decl){if(n.length<3||a.every(x=>x.kind==='window'))continue;
  const c=(todo.match(new RegExp('(?<![\\w$])'+n.replace(/\$/g,'\\$')+'(?![\\w$])','g'))||[]).length;if(c<=a.length)mortos.push(a[0].f+':'+a[0].line+' '+n)}
if(mortos.length){console.log('\nSEM USO ('+mortos.length+', só aviso):');mortos.sort().forEach(x=>console.log(' ',x))}
console.log('\nmapa:',mapa,'| scripts:',order.length,'| erros:',erros);
process.exit(erros?1:0);
