import * as T from "./three.js";

const steel = (color, metalness = .55, roughness = .4) =>
  new T.MeshStandardMaterial({color, metalness, roughness, flatShading:false});
function engravedMetal(){
  const c=document.createElement("canvas");c.width=c.height=256;
  const ctx=c.getContext("2d");
  ctx.fillStyle="#e4e4e1";ctx.fillRect(0,0,256,256);
  for(let i=0;i<1200;i++){
    const x=(i*113.37)%256,y=(i*67.71)%256;
    ctx.strokeStyle=i%4?"#cbcdca":"#f5f4ed";ctx.lineWidth=.45;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+i%9,y+1);ctx.stroke();
  }
  for(const y of [16,22,229,236]){
    ctx.strokeStyle="#949b95";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const light = color => new T.MeshBasicMaterial({color});
const iron = steel(0x384448), mantle = steel(0x18292c,.28,.78);
const silver = steel(0xa5bebe,.76), brass = steel(0xb58b61,.6);
const basalt = steel(0x3c4140,.32,.72), obsidian = steel(0x423b40,.5);
const etching=engravedMetal();
for(const mat of [iron,silver,brass,obsidian]){mat.map=etching;mat.bumpMap=etching;mat.bumpScale=.014}
const cyan = light(0x8af6e1), ember = light(0xff7754);
const box = new T.BoxGeometry(), gem = new T.OctahedronGeometry(1);
const sphere = new T.SphereGeometry(1,22,16);
const mail = new T.CylinderGeometry(.83,1,1,10);
const cylinder = new T.CylinderGeometry(1,1,1,16);
const cone = new T.ConeGeometry(1,1,6);
function part(parent, geo, mat, xyz, scale) {
  const m = new T.Mesh(geo,mat);
  m.position.set(...xyz); m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function joint(parent,x,y,z) {
  const g = new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
}
function blade(parent, boss) {
  const h = boss ? 1.95 : 1.35;
  part(parent, cylinder, iron,[0,-.12,0],[.055,.35,.055]);
  part(parent, box, brass,[0,-.3,0],[.38,.07,.1]);
  const edge = new T.Shape();
  edge.moveTo(-.09,0); edge.lineTo(.11,0); edge.lineTo(.16,-h*.74);
  edge.lineTo(-.03,-h); edge.lineTo(-.08,-h*.72); edge.closePath();
  part(parent,new T.ExtrudeGeometry(edge,{depth:.045,bevelEnabled:false}),silver,[0,-.31,0],[1,1,1]);
  part(parent,box,boss?ember:cyan,[.035,-.34-h*.36,.057],[.025,h*.68,.012]);
}
export function fighter(scene,boss) {
  const body = joint(scene,0,0,0), rig = joint(body,0,0,0);
  const armor = boss ? obsidian : iron, glow = boss ? ember : cyan;
  const size = boss ? 1.62 : 1; body.scale.setScalar(size);
  part(rig,sphere,armor,[0,1.52,0],[.36,.49,.23]);
  for(const side of [-1,1]) {
    const plate=part(rig,sphere,boss?brass:silver,[side*.155,1.68,.12],[.208,.16,.15]);
    plate.rotation.z=side*.17;
    const strap=part(rig,box,mantle,[side*.18,1.64,.245],[.043,.36,.022]);strap.rotation.z=side*.41;
  }
  part(rig,cylinder,mantle,[0,1.945,0],[.13,.21,.13]);
  part(rig,gem,boss?brass:silver,[0,1.62,.13],[.35,.30,.20]);
  part(rig,gem,glow,[0,1.62,.30],[.07,.14,.035]);
  part(rig,box,iron,[0,1.19,0],[.47,.14,.31]);
  for(let i=0;i<3;i++){
    part(rig,mail,armor,[0,1.27+i*.09,0],[.26+i*.025,.105,.19+i*.01]);
    part(rig,box,brass,[0,1.22+i*.09,.205+i*.01],[.24,.017,.023]);
  }
  part(rig,box,brass,[0,1.17,.18],[.115,.105,.045]);
  const head = joint(rig,0,2.05,0);
  part(head,sphere,armor,[0,.055,0],[.225,.295,.223]);
  for(const side of [-1,1]){
    const cheek=part(head,gem,silver,[side*.148,-.035,.137],[.083,.152,.069]);
    cheek.rotation.z=side*.25;
  }
  part(head,box,glow,[0,.09,.195],[.26,.04,.045]);
  for(const side of [-1,1]) {
    const horn=part(head,cone,boss?brass:iron,[side*.19,.3,0],[.07,boss?.68:.24,.08]);
    horn.rotation.z=-side*.42;
  }
  // Pleats widen towards a staggered hem, with an open front around the legs.
  const cloth=[], triangles=[], folds=16;
  for(let row=0;row<4;row++) for(let i=0;i<=folds;i++){
    const a=1.05+i/folds*(Math.PI*2-2.1), v=row/3;
    const ripple=1+v*.12*Math.cos(i*Math.PI);
    cloth.push(Math.sin(a)*(.36+v*.22)*ripple,
      -v*1.38+(row===3?.07*Math.cos(i*1.4):0),
      Math.cos(a)*(.21+v*.25)*ripple-v*.17);
    const n=row*(folds+1)+i;
    if(row<3&&i<folds)triangles.push(n,n+folds+1,n+1,n+1,n+folds+1,n+folds+2);
  }
  const clothMesh=new T.BufferGeometry();
  clothMesh.setAttribute("position",new T.Float32BufferAttribute(cloth,3));clothMesh.setIndex(triangles);clothMesh.computeVertexNormals();
  const fabric=steel(boss?0x40282d:0x244447,.12,.8);fabric.side=T.DoubleSide;
  const cape=part(rig,clothMesh,fabric,[0,1.84,-.08],[1,1,1]);
  cape.rotation.x=.16;
  const legs=[], arms=[];
  for(const side of [-1,1]) {
    const leg=joint(rig,side*.15,1.13,0);
    part(leg,sphere,armor,[0,-.28,0],[.157,.35,.167]);
    part(leg,gem,silver,[0,-.57,.07],[.13,.14,.12]);
    part(leg,mail,armor,[0,-.79,0],[.105,.44,.13]);
    part(leg,gem,silver,[0,-.78,.09],[.082,.24,.07]);
    part(leg,box,iron,[0,-1.01,.055],[.23,.15,.32]); legs.push(leg);
    const arm=joint(rig,side*.40,1.80,0);
    part(arm,sphere,boss?brass:silver,[0,-.035,0],[.24,.177,.218]);
    part(arm,sphere,armor,[0,-.29,0],[.126,.27,.143]);
    part(arm,box,iron,[0,-.51,.06],[.17,.22,.18]);
    part(arm,sphere,brass,[0,-.66,.11],[.11,.12,.12]);
    if(side===1) {
      const wrist=joint(arm,0,-.68,.11);wrist.rotation.x=-.65;wrist.rotation.z=.32;
      blade(wrist,boss);
    }
    if(boss){
      for(let k=0;k<3;k++) {
        const spike=part(arm,cone,iron,[side*(.04+k*.09),.14,.055-k*.06],[.07,.35+k*.08,.07]);
        spike.rotation.z=-side*(.18+k*.25);
      }
    }
    arms.push(arm);
  }
  return {body,rig,legs,arms,cape,head};
}
export function pose(f, time, speed, swing, dodge) {
  const cycle = time * 10;
  f.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(cycle+i*Math.PI)*.64*speed);
  f.arms[0].rotation.x=-.18-Math.sin(cycle)*.45*speed;
  f.arms[1].rotation.x=-.68+Math.sin(cycle)*.25*speed- Math.sin(swing*Math.PI)*2.25;
  f.arms[1].rotation.z=-.18-Math.sin(swing*2*Math.PI)*.94;
  f.rig.rotation.y=Math.sin(swing*Math.PI*2)*.50;
  f.rig.rotation.z=dodge*Math.PI*2;
  f.rig.position.y=.038*Math.sin(time*2.3)+Math.abs(Math.cos(cycle))*.06*speed;
  f.cape.rotation.x=.13+speed*.18+Math.sin(time*4)*.07;
}

function floorTexture() {
  const c=document.createElement("canvas"); c.width=c.height=512;
  const ctx=c.getContext("2d"), image=ctx.createImageData(512,512);
  let seed=4531;
  for(let y=0;y<512;y++) for(let x=0;x<512;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const seam=x%128<2 || (y+(Math.floor(x/128)%2)*64)%128<2;
    const v=seam?35:91+(seed>>>28)+8*Math.sin(.073*x+.02*y)+5*Math.cos(y*.1);
    const i=4*(y*512+x);
    image.data[i]=v*.85;image.data[i+1]=v;image.data[i+2]=v*.96;image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  ctx.lineWidth=1;
  for(let i=0;i<42;i++){
    const x=(i*151)%512,y=(i*83)%512;
    ctx.strokeStyle=i%2?"#78847e":"#384842";ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo(x+5,y+12);ctx.lineTo(x+12,y+16);ctx.lineTo(x+17,y+28);ctx.stroke();
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4);return t;
}
function ring(parent,r,tube,mat,x,y,z) {
  const m=part(parent,new T.TorusGeometry(r,tube,6,80),mat,[x,y,z],[1,1,1]);return m;
}
export function createWorld(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
  const scene=new T.Scene();scene.fog=new T.FogExp2(0x24373a,.029);
  const camera=new T.PerspectiveCamera(44,1,.1,100);
  const reflections=new T.TextureLoader().load(new URL("../gate.webp",import.meta.url).href);
  reflections.mapping=T.EquirectangularReflectionMapping;reflections.colorSpace=T.SRGBColorSpace;
  scene.environment=reflections;scene.environmentIntensity=1.15;
  scene.add(new T.HemisphereLight(0xc0e8ea,0x796d64,1.4));
  const key=new T.DirectionalLight(0xffcfaa,3.2);key.position.set(-7,14,6);key.castShadow=true;
  key.shadow.mapSize.set(1024,1024); Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13});
  key.shadow.normalBias=.025;scene.add(key);
  const rim=new T.DirectionalLight(0x78f6ec,3.3);rim.position.set(2,5,-9);scene.add(rim);
  const texture=floorTexture();
  const floor=part(scene,new T.CylinderGeometry(10.8,11.3,.8,64),new T.MeshStandardMaterial({map:texture,color:0x788888,metalness:.32,roughness:.57,bumpMap:texture,bumpScale:.065}),[0,-.42,0],[1,1,1]);
  floor.castShadow=false;
  for(const r of [3.5,7.4,10.05,10.4]) ring(scene,r,.022,r>10?brass:iron,0,.008,0).rotation.x=Math.PI/2;
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10,x=Math.sin(a),z=Math.cos(a);
    const tick=part(scene,box,i%5?brass:cyan,[x*9.9,.006,z*9.9],[.065,.02,.36]);tick.rotation.y=a;
  }
  const architecture=joint(scene,0,0,0);
  // Broken outer colonnade stays behind the actors and camera.
  for(let i=0;i<13;i++) {
    const a=(i-6)*.20, x=17*Math.sin(a),z=-17*Math.cos(a);
    const h=4+(i*7%6);
    part(architecture,box,basalt,[x,-5.5,z],[1.8,10,2.2]);
    part(architecture,box,iron,[x,.08,z],[2.1,.5,2.2]);
    part(architecture,box,basalt,[x,h*.5-1,z],[1.1,h,1.35]);
    part(architecture,box,iron,[x,h-1,z],[1.65,.55,1.7]);
    part(architecture,box,brass,[x,h*.48,z+.73],[.16,h*.65,.12]);
    if(i%3!==1) part(architecture,box,basalt,[x+.8,h-.65,z],[2.6,.52,1.5]).rotation.z=.08*i;
  }
  // Gothic ribs, recessed archivolts and a brazier gallery frame the far edge.
  const arches=new T.TorusGeometry(1.48,.19,7,20,Math.PI);
  const innerRib=new T.TorusGeometry(1.29,.055,6,20,Math.PI);
  const flames=[];
  for(let i=-3;i<=3;i++){
    const a=i*.23, x=15*Math.sin(a),z=-15*Math.cos(a);
    const bay=joint(scene,x,0,z);bay.rotation.y=-a;
    part(bay,arches,basalt,[0,3.75,0],[1,1.38,1]);
    part(bay,innerRib,brass,[0,3.72,.12],[1,1.36,1]);
    for(const side of [-1,1]){
      part(bay,cylinder,basalt,[side*1.43,1.84,0],[.23,3.8,.31]);
      part(bay,box,iron,[side*1.43,.18,0],[.72,.36,.70]);
      part(bay,box,brass,[side*1.43,3.62,0],[.59,.16,.61]);
    }
    if(i%2===0){
      part(bay,cylinder,iron,[0,1.46,.58],[.22,2.9,.22]);
      part(bay,mail,brass,[0,2.96,.58],[.50,.35,.50]);
      const fire=part(bay,gem,ember,[0,3.38,.58],[.22,.48,.20]);
      fire.castShadow=false;flames.push(fire);
    }
    // Fold each static bay into the same material batches as the towers.
    bay.updateMatrix();
    for(const child of [...bay.children]){
      if(flames.includes(child))continue;
      child.applyMatrix4(bay.matrix);architecture.add(child);
    }
  }
  // Batch stonework by material so the colonnade casts shadows in a few draws.
  for(const material of [basalt,iron,brass]){
    const pieces=architecture.children.filter(mesh=>mesh.material===material);
    const geometries=pieces.map(mesh=>{
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const combined=T.mergeGeometries(geometries);
    architecture.remove(...pieces);
    part(architecture,combined,material,[0,0,0],[1,1,1]);
    geometries.forEach(geometry=>geometry.dispose());
  }
  const gate=joint(scene,0,4.6,-11.6);gate.rotation.set(.16,0,-.35);
  for(let i=0;i<9;i++){
    const band=part(gate,new T.TorusGeometry(3.5,.31,5,10,.54),obsidian,[0,0,0],[1,1,1]);band.rotation.z=i*.699;
    const vein=part(gate,new T.TorusGeometry(3.3,.055,5,10,.51),ember,[0,0,.15],[1,1,1]);vein.rotation.z=i*.699;
  }
  const halo=ring(gate,3.35,.14,new T.MeshBasicMaterial({color:0xff5429,transparent:true,opacity:.12,depthWrite:false}),0,0,-.04);
  halo.castShadow=false;
  const shards=[];
  for(let i=0;i<34;i++){
    const a=i*2.39996,r=3.9+(i%5)*.22;
    const shard=part(gate,gem,i%7===0?ember:obsidian,[Math.cos(a)*r,Math.sin(a)*r,-.3+(i%3)*.5],[.08+(i%4)*.06,.2+(i%5)*.14,.16]);
    shard.rotation.z=a; shards.push(shard);
  }
  const dustGeo=new T.BufferGeometry(), points=[];
  for(let i=0;i<200;i++) points.push(Math.sin(i*57.32)*14,(i%29)*.26+.3,Math.cos(i*33.4)*13);
  dustGeo.setAttribute("position",new T.Float32BufferAttribute(points,3));
  const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xaccdc2,size:.042,transparent:true,opacity:.62,depthWrite:false}));
  scene.add(dust);
  const player=fighter(scene,false),boss=fighter(scene,true);
  // Gate regalia remain attached to the animated skeleton.
  const regalia=Array.from({length:6},()=>joint(boss.rig,0,0,0));
  for(const side of [-1,1]){
    const antler=joint(regalia[1],side*.16,2.32,0);
    antler.rotation.z=-side*.5;
    for(let i=0;i<4;i++){
      const tine=part(antler,cone,silver,[side*i*.085,i*.14,0],[.065,.44,.055]);
      tine.rotation.z=side*(i%2?-.6:.27);
    }
    const wing=part(regalia[3],sphere,steel(0x725489,.32,.43),[side*.69,1.77,-.24],[.38,.76,.065]);
    wing.rotation.z=-side*.72;
    const lower=part(regalia[3],gem,silver,[side*.57,1.14,-.30],[.27,.42,.04]);lower.rotation.z=side*.6;
    const pauldron=part(regalia[2],gem,obsidian,[side*.48,1.9,0],[.38,.39,.34]);
    pauldron.rotation.z=side*.34;
    part(regalia[2],box,ember,[side*.50,1.94,.28],[.15,.035,.03]);
  }
  ring(regalia[0],.36,.047,brass,0,2.28,-.13);
  ring(regalia[4],.65,.06,brass,0,2.16,-.34);
  for(let i=0;i<11;i++){
    const a=i*Math.PI*2/11;
    part(regalia[4],gem,brass,[.79*Math.cos(a),2.16+.79*Math.sin(a),-.34],[.055,.13,.055]).rotation.z=a-Math.PI/2;
    part(regalia[5],cone,obsidian,[.32*Math.cos(a),2.43,.28*Math.sin(a)],[.075,.44+(i%3)*.1,.075]);
  }
  const rifts=joint(scene,0,0,0), crystals=[];
  for(let i=0;i<18;i++){
    const a=(i-8.5)*.16, m=part(rifts,gem,silver,[12*Math.sin(a),.7,-12*Math.cos(a)],[.36,1.1+(i%4)*.6,.5]);
    m.rotation.z=.22*Math.sin(i);crystals.push(m);
  }
  let themed=-1;
  function configure(tier,color){
    if(themed===tier)return;themed=tier;
    regalia.forEach((group,i)=>group.visible=i===tier);
    rim.color.set(color);ember.color.set(color);
    floor.material.color.set(["#82938b","#a4c9da","#8d6856","#897989","#c6ab7c","#63586b"][tier]);
    scene.fog.color.set(["#273b3e","#8297a7","#613a2a","#473752","#9a8464","#352638"][tier]);
    boss.body.scale.set(1.48+tier*.065,1.57+tier*.075,1.48+tier*.065);
    crystals.forEach((m,i)=>{m.visible=tier!==0 && (tier!==4||i%2===0);m.rotation.x=tier*.10;m.scale.x=tier===2?.8:.36});
    warning.material.color.set(color);dust.material.color.set(color);
  }
  const warning=part(scene,new T.RingGeometry(.93,1,64),new T.MeshBasicMaterial({color:0xff593e,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false}),[0,.045,0],[1,1,1]);
  warning.rotation.x=-Math.PI/2;
  const slash=part(scene,new T.TorusGeometry(1.16,.065,5,30,2.96),cyan,[0,1,0],[1,1,1]);
  const spell=part(scene,gem,cyan,[0,1,0],[.28,.28,.62]);
  const shock=ring(scene,1,.05,ember,0,.07,0);shock.rotation.x=Math.PI/2;
  for(const fx of [slash,spell,shock,warning]){fx.visible=false;fx.castShadow=false}
  const sparks=[];
  for(let i=0;i<28;i++) {
    const m=part(scene,gem,i%3?ember:cyan,[0,0,0],[.045,.08,.045]);
    m.visible=false;m.castShadow=false;sparks.push({mesh:m,life:0,v:new T.Vector3()});
  }
  let cursor=0;
  function burst(pos){
    for(let i=0;i<11;i++){
      const s=sparks[cursor++%sparks.length],a=i*2.4;
      s.mesh.position.copy(pos);s.mesh.position.y+=1.1;
      s.v.set(Math.cos(a)*3,1+(i%4),Math.sin(a)*3);s.life=.42;s.mesh.visible=true;
    }
  }
  function animate(t,dt){
    flames.forEach((f,i)=>{f.scale.y=.48+.08*Math.sin(t*4+i);f.rotation.y=t*.6+i});
    dust.position.y=.23*Math.sin(t*.40);gate.rotation.z=-.35+Math.sin(t*.22)*.06;
    shards.forEach((s,i)=>{s.rotation.y=t*.3+i;s.position.z=.4*Math.sin(t+i)});
    for(const s of sparks) if(s.life>0){
      s.life-=dt;s.v.y-=8*dt;s.mesh.position.addScaledVector(s.v,dt);s.mesh.visible=s.life>0;
    }
  }
  return {configure,renderer,scene,camera,player,boss,warning,slash,spell,shock,burst,animate};
}
