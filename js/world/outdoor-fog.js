// [HORNCAM] js/world/outdoor-fog.js
// ---------- Neblina volumétrica falsa estilo Silent Hill, barata para celular ----------
// A névoa do three (FogExp2) passa a depender da POSIÇÃO NO MUNDO de cada pixel, não de onde a câmera está:
//  · fora dos galpões a névoa é densa, pálida, mais grossa rente ao chão e com manchas largas de densidade (rolos de neblina);
//  · dentro dos galpões continua escura e fina;
//  · de dentro do galpão, o exterior visto pelo portão aparece enevoado, e de fora a neblina engole os postes e as paredes.
// Custo: só duas contas por pixel (uma máscara sem loop pesado e dois senos); nada de sprites, nem passes extras, nem texturas.
(function(){
  const FB=WH.map(w=>[w.x,w.z,21,26]);if(MAP.room)FB.push([MAP.room.cx,MAP.room.cz,MAP.room.W/2+3.4,MAP.room.D/2+3.4]); // sala de autópsia conta como "dentro"
  const boxes=FB.map(b=>`vec4(${b[0].toFixed(1)},${b[1].toFixed(1)},${b[2].toFixed(1)},${b[3].toFixed(1)})`).join(',');
  const SC=THREE.ShaderChunk,ISL=MAP.id==='ilha';
  SC.fog_pars_vertex=`#ifdef USE_FOG
varying float fogDepth;varying vec3 fogW;
#endif`;
  SC.fog_vertex=`#ifdef USE_FOG
fogDepth=-mvPosition.z;fogW=cameraPosition+mvPosition.xyz*mat3(viewMatrix);
#endif`;
  SC.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;uniform float fogDensity;uniform vec4 uFL;uniform vec4 uFD;uniform vec4 uFG;uniform vec4 uFB;uniform sampler2D uFM;varying float fogDepth;varying vec3 fogW;
const vec4 FBX[${FB.length}]=vec4[${FB.length}](${boxes});
float fogInside(vec2 p){ // 1 dentro de algum galpão (borda suave de 3 m), 0 fora
  if(abs(p.y)<38.0)return 0.0; // faixa do pátio: nenhum galpão
  float m=0.0;
  for(int i=0;i<${FB.length};i++){vec4 b=FBX[i];vec2 d=abs(p-b.xy)-b.zw;float e=max(d.x,d.y);m=max(m,1.0-smoothstep(-3.0,0.0,e));}
  return m;}
#endif`;
  SC.fog_fragment=`#ifdef USE_FOG
{ ${ISL?`float ins=0.0;`:`float ins=fogInside(fogW.xz);
  if(ins>0.0)ins*=fogInside(cameraPosition.xz);`} // por fora, as paredes e o telhado dos galpões levam a neblina densa; a névoa fina só vale quando a câmera também está dentro
  ${ISL?`float lay=mix(1.45,.95,smoothstep(.0,90.0,fogW.y));float cl=1.0+.5*sin(fogW.x*.021+fogW.z*.013)*sin(fogW.z*.027-fogW.x*.011)+.22*sin(fogW.x*.061-fogW.z*.047);`:`float lay=mix(1.5,.6,smoothstep(.0,14.0,fogW.y));float cl=1.0+.32*sin(fogW.x*.037+fogW.z*.021)*sin(fogW.z*.043-fogW.x*.017);`} // ilha: a neblina cobre a ilha toda (a altura do terreno não a afina); bolsões largos mais densos
  float dOut=fogDensity*2.1*lay*cl;
  float dn=mix(dOut,fogDensity,ins);
  float fogFactor=1.0-exp(-dn*dn*fogDepth*fogDepth);
  if(uFL.w>0.0){vec3 fv=fogW-uFL.xyz;float fL=length(fv);float fb=smoothstep(.86,.97,dot(fv/max(fL,.01),uFD.xyz))*uFL.w;
    fogFactor*=1.0-.8*fb*(1.0-smoothstep(5.0,22.0,fL));} // o facho da lanterna rasga a neblina: dentro do cone a névoa some (menos perto, mais longe)
  ${ISL?`if(uFG.x>0.0){ // neblina rasteira: bancos que deslizam rente ao chão e vão subindo (uFG: x=densidade, y=altura do banco, z=tempo, w=velocidade)
    float hr=fogW.y-cameraPosition.y,lw=1.0-smoothstep(uFG.y*.25,uFG.y,hr);vec2 q=fogW.xz+vec2(.8,.6)*uFG.z*uFG.w;
    float n=.5+.5*sin(q.x*.017+sin(q.y*.011+uFG.z*.05)*1.7)*sin(q.y*.015-q.x*.006+uFG.z*.03)+.22*sin(q.x*.047+q.y*.039);
    float fm=texture2D(uFM,(fogW.xz-uFB.xy)*uFB.z).r,fk=max(fm,uFB.w*.85); // fm: densidade de mata neste ponto; uFB.w: a mesma, onde a câmera está
    lw=1.0-smoothstep(uFG.y*.25*(1.0+fk),uFG.y*(1.0+.7*fk),hr);
    float gd=uFG.x*lw*(.3+.7*smoothstep(.25,.95,n))*(1.0+4.2*fk);fogFactor=1.0-(1.0-fogFactor)*exp(-gd*fogDepth);}`:``}
  vec3 fc=mix(fogColor,vec3(.043,.067,.047),ins);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,fogFactor);}
#endif`;
  // uniformes COMPARTILHADOS da lanterna (objetos simples {x,y,z,w}: o three só copia por referência quando clona os uniformes dos materiais)
  const UFL={x:0,y:0,z:0,w:0},UFD={x:0,y:0,z:-1,w:.9},UFG={x:0,y:8,z:0,w:1};window.UFG=UFG;
  // ---- máscara de mata (ilha): textura 256² com a densidade de árvores; a neblina rasteira fica MUITO mais densa entre as árvores ----
  const UFB={x:0,y:0,z:1,w:0};window.UFB=UFB;let FMT=null,FMD=null,FN=256;
  if(ISL&&ILHA.trees&&ILHA.trees.TRE&&MAP.bounds){
    const bd=MAP.bounds,X0=bd[0],Z0=bd[2],SX=bd[1]-bd[0],SZ=bd[3]-bd[2],SZZ=Math.max(SX,SZ),cnt=new Float32Array(FN*FN);
    for(const t of ILHA.trees.TRE){const i=Math.floor((t.x-X0)/SZZ*FN),j=Math.floor((t.z-Z0)/SZZ*FN);if(i>=0&&j>=0&&i<FN&&j<FN)cnt[j*FN+i]+=1}
    for(let pass=0;pass<3;pass++){const o=cnt.slice();for(let j=1;j<FN-1;j++)for(let i=1;i<FN-1;i++){const k=j*FN+i;cnt[k]=(o[k]*2+o[k-1]+o[k+1]+o[k-FN]+o[k+FN])/6*1.35}}
    FMD=new Uint8Array(FN*FN);for(let k=0;k<FN*FN;k++){const v=Math.min(1,cnt[k]/1.1);FMD[k]=Math.round(v*v*(3-2*v)*255)}
    FMT=new THREE.DataTexture(FMD,FN,FN,THREE.LuminanceFormat,THREE.UnsignedByteType);FMT.minFilter=FMT.magFilter=THREE.LinearFilter;FMT.generateMipmaps=false;FMT.needsUpdate=true;
    FMT.clone=function(){return this}; // os materiais clonam uniformes: assim todos dividem a MESMA textura (um único upload)
    UFB.x=X0;UFB.y=Z0;UFB.z=1/SZZ;UFB.sz=SZZ;
  }

  for(const k in THREE.ShaderLib){const u=THREE.ShaderLib[k].uniforms;if(u&&u.fogDensity){u.uFL={value:UFL};u.uFD={value:UFD};u.uFG={value:UFG};u.uFB={value:UFB};u.uFM={value:FMT}}}
  onFrame(()=>{if(FMD&&typeof camera!=='undefined'){const i=Math.floor((camera.position.x-UFB.x)*UFB.z*FN),j=Math.floor((camera.position.z-UFB.y)*UFB.z*FN);UFB.w=(i>=0&&j>=0&&i<FN&&j<FN)?FMD[j*FN+i]/255:0}});
  // fundo: acompanha a cor da neblina de onde a câmera está
  const BGI=new THREE.Color(0x090d0a),BGO=new THREE.Color(0x14191a),OUT=new THREE.Color(0x151a17),tmp=new THREE.Color();
  let k=0;
  onFrame(dt=>{
    if(MAP.day)return; // mapa de dia (ilha): céu, neblina e alcance da câmera são do próprio mapa
    scene.fog.color.copy(OUT);
    if(typeof dust!=='undefined'){const U=dust.material.uniforms,on=typeof flashOn!=='undefined'&&flashOn&&typeof active!=='undefined'&&active;
      UFL.x=U.cp.value.x;UFL.y=U.cp.value.y;UFL.z=U.cp.value.z;UFL.w=on?1:0;UFD.x=U.cf.value.x;UFD.y=U.cf.value.y;UFD.z=U.cf.value.z;
      // e a neblina deixa o cone da lanterna mais visível (luz espalhada no ar): mais forte do lado de fora
      if(typeof beam!=='undefined'&&beam.material.uniforms.kf)beam.material.uniforms.kf.value=1+1.7*k}
    if(typeof active==='undefined'||!active){k=0;scene.background.copy(BGI);if(camera.far!==140){camera.far=140;camera.updateProjectionMatrix()}return}
    const cp=camera.position,out=!(typeof LREG!=='undefined'&&LREG.whAt(cp.x,cp.z)>=0)&&!(MAP.room&&MAP.room.inside(cp.x,cp.z));
    k+=((out?1:0)-k)*Math.min(1,dt*1.2);
    // com a neblina densa, o que passa de ~85 m já é névoa total: o alcance da câmera encolhe e a GPU deixa de desenhar o fundo (prédios, árvores, postes distantes)
    const far=140-55*k;if(Math.abs(camera.far-far)>.5){camera.far=far;camera.updateProjectionMatrix()}
    scene.background.copy(tmp.copy(BGI).lerp(BGO,k));
  });
})();
