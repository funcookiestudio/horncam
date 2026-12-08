// [HORNCAM] js/effects/gore.js — gore: sangue jorrando, poças no chão e pedaços de carne (tudo em malhas instanciadas: 3 draw calls)
// API: GORE.hit(pt,dir,power) · GORE.kill(e,head,dir) · GORE.spurt(getPos,dir,dur,rate) · GORE.pool(x,z,maxR,grow,delay) · GORE.setLevel(0..3)
const GORE=(()=>{
  const lvKey='iod_gore';let LV=isTouch?1:2;try{const s=localStorage.getItem(lvKey);if(s!==null&&+s>=0&&+s<=3)LV=+s}catch(e){}
  const M=[0,.5,1,1.6],mul=()=>M[LV];
  const CH=150,DR=260,PL=48,D=new THREE.Object3D(),gy=(x,z,y)=>{try{return ILHA.rawGround(x,z,y)}catch(e){return 0}};
  const chM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),CH);
  const drM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0x8a0c0c}),DR);
  const pg=new THREE.CircleGeometry(1,12);pg.rotateX(-Math.PI/2);
  const plM=new THREE.InstancedMesh(pg,new THREE.MeshBasicMaterial({color:0x4a0707,transparent:true,opacity:.88,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),PL);
  for(const m of [chM,drM,plM]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;scene.add(m)}
  chM.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CH*3),3);
  plM.renderOrder=1;
  const ch=[],dr=[],pl=[],sp=[],COL=[0x8a1a1a,0x6e1010,0xb08a7a,0xd8d2c0,0x2a2a2a,0x9a2a22].map(c=>new THREE.Color(c));
  const R=(a,b)=>a+Math.random()*(b-a);
  function addPool(x,z,maxR,grow,delay,y){if(pl.length>=PL)pl.shift();pl.push({x,z,y:gy(x,z,(y||0)+1.5)+.035,r:.05,mr:maxR,g:grow||2,d:delay||0,t:0,rot:Math.random()*6.28,sx:R(.8,1.2)})}
  function drop(x,y,z,vx,vy,vz,s){if(dr.length>=DR)dr.shift();dr.push({x,y,z,vx,vy,vz,s:s||R(.025,.05)})}
  function chunk(x,y,z,vx,vy,vz,s,dims,col){if(ch.length>=CH)ch.shift();const sx=dims?dims[0]:s*1.2,sy=dims?dims[1]:s*.8,sz=dims?dims[2]:s;const o={x,y,z,vx,vy,vz,s:1,sx,sy,sz,gh:Math.max(sx,sy,sz)*.5,c:col||COL[(Math.random()*COL.length)|0],rx:Math.random()*6,ry:Math.random()*6,wx:R(-9,9),wy:R(-9,9),rest:false,t:0};ch.push(o);return o}
  function limb(pos,dir,dims,col,head){const k=mul();if(!k)return; // sem peça inteira: o pedaço "explode" em voxels pequenos (miolos/carne/osso) e sangue
    const BR=[0xc98a8a,0xb86a72,0xd8d2c0,0x8a1a1a,0x6e1010].map(c=>new THREE.Color(c)),n=Math.round((head?16:11)*k);
    for(let i=0;i<n;i++){const c=head?(i%3===0?BR[0]:i%3===1?BR[1]:BR[(Math.random()*5)|0]):(i%3===0&&col?col:BR[2+((Math.random()*3)|0)]);
      const sz=R(.025,.055);chunk(pos.x+R(-.06,.06),pos.y+R(-.06,.06),pos.z+R(-.06,.06),dir.x*R(1,5)+R(-2,2),R(1,4.5),dir.z*R(1,5)+R(-2,2),0,[sz,sz*R(.8,1.3),sz],c)}
    for(let i=0;i<Math.round((head?22:14)*k);i++)drop(pos.x,pos.y,pos.z,dir.x*R(.5,4)+R(-2,2),R(.5,4),dir.z*R(.5,4)+R(-2,2))}
  function hit(pt,dir,power){const k=mul();if(!k)return;power=power||1;
    const n=Math.round((7+power*5)*k);
    for(let i=0;i<n;i++)drop(pt.x,pt.y,pt.z,dir.x*R(1,4.5)+R(-1.2,1.2),R(.5,3),dir.z*R(1,4.5)+R(-1.2,1.2));
    const c=Math.round((1+power*1.5)*k*(Math.random()<.7?1:0));
    for(let i=0;i<c;i++)chunk(pt.x,pt.y,pt.z,dir.x*R(1.5,4)+R(-1,1),R(1,3.5),dir.z*R(1.5,4)+R(-1,1),R(.04,.09));
    // respingo no chão à frente do tiro
    if(Math.random()<.5*k){const gx=pt.x+dir.x*R(.4,1.4),gz=pt.z+dir.z*R(.4,1.4);addPool(gx,gz,R(.12,.28),.4,.1,pt.y)}}
  function spurt(getPos,dir,dur,rate){if(!mul())return;sp.push({g:getPos,dx:dir.x,dz:dir.z,t:0,dur:dur||2,rate:rate||55,acc:0,ph:Math.random()*6})}
  function kill(e,head,dir){const k=mul();if(!k)return;const x=e.x,y=e.y,z=e.z,dx=dir.x||0,dz=dir.z||0;
    const hy=y+(head?1.62:1.2);
    for(let i=0;i<Math.round((head?26:16)*k);i++)drop(x,hy,z,dx*R(1,5)+R(-1.5,1.5),R(1,4.5),dz*R(1,5)+R(-1.5,1.5),R(.03,.06));
    for(let i=0;i<Math.round((head?9:5)*k);i++)chunk(x,hy,z,dx*R(1.5,5)+R(-1.5,1.5),R(1.5,4.5),dz*R(1.5,5)+R(-1.5,1.5),R(.05,.12));
    // jorro do pescoço / ferida enquanto o corpo cai
    spurt(()=>{const r=e.rig&&e.rig.rd;if(r&&r.p&&r.p[3]&&head)return r.p[3];if(r&&r.p&&r.p[1])return r.p[1];return null},{x:dx,z:dz},head?2.6:1.2,head?60:30);
    const c=()=>{const r=e.rig&&e.rig.rd;return r&&r.p&&r.p[0]?r.p[0]:null};
    // poça sob o corpo: nasce depois que ele cai e cresce devagar (acompanha o corpo caído)
    const R0=head?1.25:1,t0=performance.now();
    setTimeout(()=>{const p=c();addPool(p?p.x:x+dx*.5,p?p.z:z+dz*.5,R(.8,1.1)*R0*(.6+.4*k),7,0,y)},700)}
  function upd(dt){
    if(dt>.1)dt=.1;
    for(let i=sp.length-1;i>=0;i--){const s=sp[i];s.t+=dt;if(s.t>s.dur){sp.splice(i,1);continue}
      const p=s.g();if(!p)continue;const f=1-s.t/s.dur,pulse=.6+.4*Math.sin(s.t*9+s.ph);s.acc+=dt*s.rate*f*pulse*mul();
      while(s.acc>=1){s.acc--;drop(p.x,p.y,p.z,s.dx*R(.5,2)+R(-.8,.8),R(1.5,3.5)*(.5+f),s.dz*R(.5,2)+R(-.8,.8),R(.02,.045))}}
    let n=0;
    for(let i=dr.length-1;i>=0;i--){const d=dr[i];d.vy-=9.8*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
      const g=gy(d.x,d.z,d.y+1);
      if(d.y<g+.02){if(Math.random()<.55)addPool(d.x,d.z,R(.06,.16),.3,0,d.y);dr.splice(i,1)}}
    for(const d of dr){D.position.set(d.x,d.y,d.z);D.scale.set(d.s,d.s*(1+Math.min(2,Math.abs(d.vy)*.25)),d.s);D.rotation.set(0,0,0);D.updateMatrix();drM.setMatrixAt(n++,D.matrix)}
    drM.count=n;drM.instanceMatrix.needsUpdate=true;
    n=0;
    for(let i=ch.length-1;i>=0;i--){const c=ch[i];c.t+=dt;
      if(c.t>26){c.s*=1-dt*2;if(c.s<.05){ch.splice(i,1);continue}}
      if(!c.rest){c.vy-=9.8*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.rx+=c.wx*dt;c.ry+=c.wy*dt;
        const g=gy(c.x,c.z,c.y+1)+c.gh*c.s;
        if(c.y<g){c.y=g;if(c.vy<-.8){c.vy*=-.3;c.vx*=.55;c.vz*=.55;c.wx*=.5;c.wy*=.5;if(Math.random()<.5)addPool(c.x,c.z,R(.1,.2),.3,0,c.y)}else{c.vx=c.vy=c.vz=0;c.rest=true;addPool(c.x,c.z,R(.15,.3),2,0,c.y)}}}}
    for(const c of ch){D.position.set(c.x,c.y,c.z);D.scale.set(c.sx*c.s,c.sy*c.s,c.sz*c.s);D.rotation.set(c.rx,c.ry,0);D.updateMatrix();chM.setMatrixAt(n,D.matrix);chM.setColorAt(n,c.c);n++}
    chM.count=n;chM.instanceMatrix.needsUpdate=true;if(chM.instanceColor)chM.instanceColor.needsUpdate=true;
    n=0;
    for(let i=pl.length-1;i>=0;i--){const p=pl[i];if(p.d>0){p.d-=dt;continue}p.t+=dt;if(p.t<p.g)p.r=p.mr*Math.sqrt(p.t/p.g);else p.r=p.mr;
      if(p.t>70){p.r*=Math.max(0,1-(p.t-70)/10);if(p.t>80){pl.splice(i,1);continue}}}
    for(const p of pl){if(p.d>0)continue;D.position.set(p.x,p.y,p.z);D.scale.set(p.r*p.sx,1,p.r/p.sx);D.rotation.set(0,p.rot,0);D.updateMatrix();plM.setMatrixAt(n++,D.matrix)}
    plM.count=n;plM.instanceMatrix.needsUpdate=true}
  onFrame(upd);
  return{hit,kill,limb,spurt,pool:addPool,setLevel(v){LV=Math.max(0,Math.min(3,v|0));try{localStorage.setItem(lvKey,LV)}catch(e){}},get level(){return LV},_s:()=>({ch:ch.length,dr:dr.length,pl:pl.length,sp:sp.length})}
})();
