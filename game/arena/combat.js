import {Vector2,Vector3} from "./three.js";
import {createWorld,pose} from "./world.js";

export function mountArena(root,game) {
  const find=s=>root.querySelector(s);
  const canvas=find("canvas"), panel=find(".arena-overlay"), title=find(".arena-title");
  const begin=find("[data-begin]"), message=root.parentElement.querySelector(".arena-message"), stick=find(".arena-stick");
  const world=createWorld(canvas);
  const {renderer,scene,camera,player,boss,warning,slash,spell,shock}=world;
  const p=player.body.position, b=boss.body.position;
  const direction=new Vector2(), stickInput=new Vector2(), dodgeDir=new Vector2();
  const target=new Vector3(),cameraTarget=new Vector3(),look=new Vector3();
  const keys=new Set(),moves=new Set(["KeyW","KeyS","KeyA","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]);
  const attacks={KeyJ:"strike",KeyK:"bolt",KeyL:"echo",Space:"dodge"};
  let mode="ready",elapsed=0,last=0,frame=0,stickId=null,stats;
  let swing=0,cooldown=0,dash=0,dashWait=0,boltWait=0,boltLife=0,shockLife=0;
  let enemyPhase="chase",enemyTime=0,enemyDelay=.5,attackIndex=0,range=0,combo=0;
  let audioContext, soundOn=false;
  function tone(from,to,duration,wave="sine"){
    if(!soundOn||audioContext?.state!=="running")return;
    const now=audioContext.currentTime, oscillator=audioContext.createOscillator(), gain=audioContext.createGain();
    oscillator.type=wave;oscillator.frequency.setValueAtTime(from,now);
    oscillator.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.10,now+.013);
    gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    oscillator.connect(gain).connect(audioContext.destination);oscillator.start(now);oscillator.stop(now+duration);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};
  }
  const soundButton=find("[data-sound]");
  soundButton.addEventListener("click",async ()=>{
    try{
      audioContext??=new AudioContext();await audioContext.resume();soundOn=!soundOn;
      soundButton.textContent=soundOn?"Sound on":"Sound off";soundButton.setAttribute("aria-pressed",String(soundOn));
      if(soundOn)tone(175,320,.16);
    }catch{soundButton.textContent="Sound unavailable";soundButton.disabled=true}
  });
  const expand=find("[data-expand]");
  if(!document.fullscreenEnabled)expand.hidden=true;
  expand.addEventListener("click",async ()=>{
    try{
      if(document.fullscreenElement===root)await document.exitFullscreen();
      else await root.requestFullscreen();
    }catch{message.textContent="Fullscreen is unavailable in this browser."}
  });
  document.addEventListener("fullscreenchange",()=>{expand.textContent=document.fullscreenElement===root?"Exit":"Expand";resize()});
  function resize(){
    const {width,height}=canvas.getBoundingClientRect();
    if(!width||!height)return;
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  function aim(actor,x,z){actor.rotation.y=Math.atan2(x,z)}
  function clampToFloor(v){
    const r=Math.hypot(v.x,v.z);if(r>9.4){v.x*=9.4/r;v.z*=9.4/r}
  }
  function poseCamera(dt){
    const narrow=camera.aspect<1.1;
    const focusX=p.x*.72+b.x*.28, focusZ=p.z*.72+b.z*.28;
    cameraTarget.set(focusX, narrow?7.9:4.9, focusZ+(narrow?12:9.1));
    camera.position.lerp(cameraTarget,1-Math.exp(-6*dt));
    look.set(focusX,1.1,focusZ-1.2);camera.lookAt(look);
  }
  function health(){
    stats=game.read();
    for(const [id,val,max] of [["hunter",stats.hp,stats.maxHp],["warden",stats.bossHp,stats.bossMaxHp]]){
      find("[data-health="+id+"]").value=val/max;
      find("[data-vital="+id+"]").textContent=val+" / "+max;
    }
  }
  function clearInput(){
    keys.clear();stickInput.set(0,0);stickId=null;
    stick.style.setProperty("--x","0px");stick.style.setProperty("--y","0px");
  }
  function show(next,heading,button){
    mode=next;root.dataset.mode=next;panel.hidden=next==="playing";
    title.textContent=heading;begin.textContent=button;
    find("[data-pause]").disabled=next!=="playing";
    find(".arena-input").hidden=next!=="playing";
    if(next!=="playing"){clearInput();cancelAnimationFrame(frame)}
  }
  function pause(){
    if(mode==="playing")show("paused","Encounter paused","Resume fight");
  }
  function finish(won){
    tone(won?260:130,won?660:44,.46);
    show("ended",won?stats.gate.place+" cleared":"Hunter down",won?"Replay this gate":"Try again");
    message.textContent=won?"+"+stats.clearXP+" XP · +"+stats.gate.gold+" gold · HP and MP restored":"Regroup and watch the attack circle.";
  }
  function hitBoss(amount){
    if(!game.hitBoss(amount))return;
    world.burst(b);health();if(stats.bossHp<=0)finish(true);
  }
  function action(name){
    if(mode!=="playing")return;
    const dx=b.x-p.x,dz=b.z-p.z,dist=Math.hypot(dx,dz);
    if(name==="echo"){
      const power=game.summon();
      if(power){tone(144,480,.38);world.burst(p);world.burst(b);hitBoss(power);message.textContent=mode==="ended"?message.textContent:"Shadow echo · "+power+" damage"}
    }
    if(name==="dodge" && dashWait<=0){
      dodgeDir.copy(direction);if(!dodgeDir.lengthSq())dodgeDir.set(-dx,-dz);
      if(!dodgeDir.lengthSq())dodgeDir.set(1,0);
      tone(190,55,.16,"triangle");dodgeDir.normalize();dash=.28;dashWait=.95;
    }
    if(name==="strike" && cooldown<=0 && dash<=0){
      tone(330,72,.13,"triangle");aim(player.body,dx,dz);swing=.36;cooldown=.40;combo=(combo+1)%3;
      if(dist<=2.95){hitBoss(9+stats.bladeBonus+stats.str+(combo===0?7:0));}
      else message.textContent="Close the distance for a blade strike.";
    }
    if(name==="bolt" && boltWait<=0){
      if(!game.cast()){message.textContent="Rift bolt needs 10 MP. Open the satchel for ether.";return}
      health();tone(190,680,.22);aim(player.body,dx,dz);boltWait=2.2;boltLife=1.3;
      spell.position.copy(p);spell.position.y=1.35;spell.visible=true;
    }
  }
  function enemy(dt,dist){
    const dx=p.x-b.x,dz=p.z-b.z;
    if(enemyPhase==="chase"){
      enemyDelay-=dt;aim(boss.body,dx,dz);
      if(dist>2.15){b.x+=dx/dist*stats.gate.speed*dt;b.z+=dz/dist*stats.gate.speed*dt}
      if(enemyDelay<=0 && (dist<3.25||enemyDelay < -2.4)){
        attackIndex++;
        const ranged=dist>4||attackIndex%3===0||stats.tier===1||stats.tier===4;
        target.copy(ranged?p:b);range=stats.gate.radius*(ranged?.82:1);
        enemyPhase="windup";enemyTime=stats.gate.wind+(ranged?.16:0);
        warning.position.set(target.x,.055,target.z);warning.visible=true;
        message.textContent=stats.gate.skill+" · leave the marked ground";
      }
    }else if(enemyPhase==="windup"){
      enemyTime-=dt;warning.scale.setScalar(range);
      if(stats.tier===4 && enemyTime>.45){
        target.lerp(p,1-Math.exp(-dt*4));warning.position.set(target.x,.055,target.z);
      }
      warning.material.opacity=.62+.34*Math.sin(elapsed*16);
      if(enemyTime<=0){
        tone(105,34,.32,"triangle");warning.visible=false;shock.position.copy(warning.position);shockLife=.38;
        shock.visible=true;world.burst(target);
        if(stats.tier===1){b.x=target.x;b.z=target.z;clampToFloor(b)}
        if(Math.hypot(p.x-target.x,p.z-target.z)<=range && dash<=0){
          const survived=game.hitHunter(attackIndex%3===0?25:18);
          health();message.textContent="Armor struck";
          if(!survived){finish(false);return;}
        }else message.textContent="Strike evaded";
        if((stats.tier===2||stats.tier===5)&&attackIndex%2===1){
          attackIndex++;target.copy(p);range*=.80;enemyTime=.76;warning.position.set(p.x,.055,p.z);
          warning.visible=true;message.textContent="Aftershock · keep moving";
        }else{enemyPhase="recover";enemyTime=stats.tier===4?.38:.67}
      }
    }else{
      enemyTime-=dt;
      if(enemyTime<=0){enemyPhase="chase";enemyDelay=.7}
    }
  }
  function step(now){
    if(mode!=="playing")return;
    const dt=Math.min(.055,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;
    direction.copy(stickInput);
    direction.x+=Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"));
    direction.y+=Number(keys.has("KeyS")||keys.has("ArrowDown"))-Number(keys.has("KeyW")||keys.has("ArrowUp"));
    if(direction.lengthSq()>1)direction.normalize();
    const rolling=dash>0,delta=rolling?dodgeDir:direction;
    p.x+=delta.x*(rolling?12:4.35)*dt;p.z+=delta.y*(rolling?12:4.35)*dt;clampToFloor(p);
    if(delta.lengthSq()>.02&&swing<=0)aim(player.body,delta.x,delta.y);
    dash=Math.max(0,dash-dt);dashWait-=dt;cooldown-=dt;boltWait-=dt;swing=Math.max(0,swing-dt);
    if(keys.has("KeyJ"))action("strike");
    if(mode!=="playing")return;
    slash.visible=swing>0;
    if(slash.visible){
      slash.position.copy(p);slash.position.y=1.25;
      slash.rotation.set(Math.PI/2-.3,0,-player.body.rotation.y+(.36-swing)*8);
    }
    if(boltLife>0){
      boltLife-=dt;targetBolt.set(b.x,1.75,b.z).sub(spell.position);
      const gap=targetBolt.length(),travel=dt*16;
      if(gap<travel+.4){boltLife=0;hitBoss(15+stats.int*2);}
      else spell.position.addScaledVector(targetBolt.normalize(),travel);
      spell.rotation.y+=dt*9;spell.visible=boltLife>0;
    }
    if(mode!=="playing")return;
    const dist=Math.hypot(p.x-b.x,p.z-b.z);
    enemy(dt,dist);clampToFloor(b);
    if(mode!=="playing")return;
    if(shockLife>0){shockLife-=dt;shock.scale.setScalar(range*(1.05-shockLife/.39));shock.visible=shockLife>0}
    pose(player,elapsed,direction.length(),swing>0?1-swing/.36:0,rolling?1-dash/.28:0);
    pose(boss,elapsed*.63,enemyPhase==="chase"&&dist>2.15?.8:0,enemyPhase==="windup"?.5:enemyPhase==="recover"?enemyTime/.67*.5:0,0);
    world.animate(elapsed,dt);poseCamera(dt);renderer.render(scene,camera);
    frame=requestAnimationFrame(step);
  }
  const targetBolt=new Vector3();
  function start(){
    if(mode!=="paused"){
      game.start();health();world.configure(stats.tier,stats.gate.color);p.set(-1.7,0,4.4);b.set(1.4,0,-3);
      aim(player.body,0,-1);aim(boss.body,0,1);
      enemyPhase="chase";enemyDelay=.7;attackIndex=0;combo=0;
      swing=dash=dashWait=boltLife=boltWait=cooldown=shockLife=0;
      for(const fx of [slash,spell,shock,warning])fx.visible=false;
      message.textContent="Close in with the blade or cast a rift bolt.";
    }
    health();resize();poseCamera(2);show("playing","","");
    last=performance.now();canvas.focus({preventScroll:true});frame=requestAnimationFrame(step);
  }
  function steer(e){
    const r=stick.getBoundingClientRect(),radius=r.width*.36;
    stickInput.set((e.clientX-r.left-r.width/2)/radius,(e.clientY-r.top-r.height/2)/radius);
    if(stickInput.lengthSq()>1)stickInput.normalize();
    stick.style.setProperty("--x",stickInput.x*radius+"px");stick.style.setProperty("--y",stickInput.y*radius+"px");
  }
  stick.addEventListener("pointerdown",e=>{if(stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(stickId);steer(e)});
  stick.addEventListener("pointermove",e=>{if(e.pointerId===stickId)steer(e)});
  stick.addEventListener("lostpointercapture",e=>{if(e.pointerId===stickId)clearInput()});
  root.querySelectorAll("[data-action]").forEach(button=>button.addEventListener("click",()=>action(button.dataset.action)));
  window.addEventListener("keydown",e=>{
    if(mode!=="playing"||!root.contains(document.activeElement))return;
    if(moves.has(e.code)||Object.hasOwn(attacks,e.code)||e.code==="Escape")e.preventDefault();
    if(moves.has(e.code)||e.code==="KeyJ")keys.add(e.code);
    if(!e.repeat&&attacks[e.code])action(attacks[e.code]);
    if(e.code==="Escape")pause();
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();pause();show("lost","Graphics paused","Reload arena");message.textContent="Your last combat checkpoint is saved."});
  begin.addEventListener("click",()=>mode==="lost"?location.reload():start());
  find("[data-pause]").addEventListener("click",pause);
  new ResizeObserver(resize).observe(canvas);
  // Switching modes keeps combat health and rewards consistent with the RPG.
  function leave(){pause();show("ready",game.read().gate.boss,"Start encounter")}
  return {start,leave,pause,refresh:health};
}
