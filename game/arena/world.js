import * as T from "./three.js";

const steel = (color, metalness = .55, roughness = .4) =>
  new T.MeshStandardMaterial({color, metalness, roughness, flatShading:true});
const light = color => new T.MeshBasicMaterial({color});
const iron = steel(0x384448), mantle = steel(0x18292c,.28,.78);
const silver = steel(0xa5bebe,.76), brass = steel(0xb58b61,.6);
const basalt = steel(0x3c4140,.32,.72), obsidian = steel(0x423b40,.5);
const cyan = light(0x8af6e1), ember = light(0xff7754);
const box = new T.BoxGeometry(), gem = new T.OctahedronGeometry(1);
const sphere = new T.SphereGeometry(1,10,8);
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
  part(rig,gem,armor,[0,1.55,0],[.45,.57,.27]);
  part(rig,gem,boss?brass:silver,[0,1.62,.13],[.35,.30,.20]);
  part(rig,gem,glow,[0,1.62,.30],[.07,.14,.035]);
  part(rig,box,iron,[0,1.19,0],[.47,.14,.31]);
  for(let i=0;i<3;i++){
    part(rig,mail,armor,[0,1.27+i*.09,0],[.26+i*.025,.105,.19+i*.01]);
    part(rig,box,brass,[0,1.22+i*.09,.205+i*.01],[.24,.017,.023]);
  }
  part(rig,box,brass,[0,1.17,.18],[.115,.105,.045]);
  const head = joint(rig,0,2.05,0);
  part(head,gem,armor,[0,.05,0],[.255,.34,.24]);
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
    part(leg,gem,armor,[0,-.28,0],[.17,.35,.18]);
    part(leg,gem,silver,[0,-.57,.07],[.13,.14,.12]);
    part(leg,mail,armor,[0,-.79,0],[.105,.44,.13]);
    part(leg,gem,silver,[0,-.78,.09],[.082,.24,.07]);
    part(leg,box,iron,[0,-1.01,.055],[.23,.15,.32]); legs.push(leg);
    const arm=joint(rig,side*.40,1.80,0);
    part(arm,gem,boss?brass:silver,[0,-.035,0],[.25,.22,.26]);
    part(arm,gem,armor,[0,-.29,0],[.13,.28,.15]);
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
  const floor=part(scene,new T.CylinderGeometry(10.8,11.3,.8,64),new T.MeshStandardMaterial({map:texture,color:0x788888,metalness:.37,roughness:.57}),[0,-.42,0],[1,1,1]);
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
    dust.position.y=.23*Math.sin(t*.40);gate.rotation.z=-.35+Math.sin(t*.22)*.06;
    shards.forEach((s,i)=>{s.rotation.y=t*.3+i;s.position.z=.4*Math.sin(t+i)});
    for(const s of sparks) if(s.life>0){
      s.life-=dt;s.v.y-=8*dt;s.mesh.position.addScaledVector(s.v,dt);s.mesh.visible=s.life>0;
    }
  }
  return {renderer,scene,camera,player,boss,warning,slash,spell,shock,burst,animate};
}
