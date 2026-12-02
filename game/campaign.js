// Gate order also defines the six ranks and the portrait contact sheet.
const GATES = [
  {rank:"E",place:"Drowned Foundry",boss:"Bellkeeper",gift:"Brass Echo",hp:180,xp:150,gold:80,requires:[],color:"#8dddc8",speed:2.35,radius:3.1,wind:.94,skill:"Bell toll",story:"A bell rings under the flooded workers’ quarter. The rescue lift stops between floors. Someone below is pulling its cable.",ending:"The lift rises with four survivors. The bell's last note splits into two signals: ice beneath the river and fire beneath the rail yard."},
  {rank:"D",place:"White Ossuary",boss:"Rimehart",gift:"Frost Hound",hp:235,xp:200,gold:105,requires:[0],color:"#9fdfff",speed:3.7,radius:2.3,wind:.73,skill:"Antler rush",story:"Beneath the river, a beast of ice guards the names of hunters who never came home. Its tracks end at your feet.",ending:"Ice cracks around a ledger of missing crews. One name is still being written. A trail of violet pollen marks the page."},
  {rank:"C",place:"Cinder Crucible",boss:"Kiln Father",gift:"Cinder Hand",hp:300,xp:265,gold:135,requires:[0],color:"#ff905c",speed:1.95,radius:3.8,wind:1.14,skill:"Hammer fall",story:"The rail yard furnace has burned for eleven winters without fuel. Inside the gate, its smith is forging a second sun.",ending:"The furnace goes dark. In the cooling slag you find a brass map of the city, with a glasshouse cut out of its center."},
  {rank:"B",place:"Violet Conservatory",boss:"Veilwing",gift:"Dusk Moth",hp:370,xp:335,gold:170,requires:[1,2],color:"#d0a4ff",speed:3.2,radius:2.65,wind:.88,skill:"Dream siphon",story:"Every blossom holds a stolen memory. The gardener offers to return your childhood if you leave the sleeping crews behind.",ending:"The rescued crews wake. In every palm lies a grain of gold, warm enough to cast a shadow at midnight."},
  {rank:"A",place:"Heliograph Court",boss:"Gilt Arbiter",gift:"Sun Herald",hp:455,xp:440,gold:215,requires:[3],color:"#ffda86",speed:2.7,radius:3.3,wind:.82,skill:"Solar verdict",story:"Beyond the salt cliffs, a court of mirrors puts the city on trial. Break its verdict before the mirrors turn toward dawn.",ending:"The mirrors swing away from the city. For the first time you can see what has been hiding behind the moon."},
  {rank:"S",place:"The Unlit Meridian",boss:"Eclipse Regent",gift:"Night Regent",hp:570,xp:600,gold:300,requires:[4],color:"#fb839e",speed:3.55,radius:3.6,wind:.78,skill:"Black tide",story:"The last gate opens above your own street. The thing inside wears a crown made of the six bells that warned the city.",ending:"The crown falls silent. At first light the rescue lift runs again. This time the bell at its door rings just once, to welcome everyone home."}
];
const SUPPLIES = [
  {key:"potions",name:"Field tonic",effect:"Restore 45 HP",cost:30},
  {key:"ether",name:"Ether flask",effect:"Restore 30 MP",cost:25},
  {key:"seals",name:"Memory seal",effect:"Gain 60 XP",cost:55}
];
const currentGate = () => GATES[state.gate];
const accessible = index => GATES[index].requires.every(i=>state.clears[i]>0);
const art = i => "./gates/"+GATES[i].rank+".webp";
function syncCampaign(){
  const gate=currentGate();
  const map=$("gateMap");
  const key=[state.gate,...state.clears,state.dungeon.active].join("/");
  if(map.dataset.key!==key){
    map.dataset.key=key;
    map.innerHTML=GATES.map((g,i)=>{
      const open=accessible(i);
      const status=open?(state.clears[i]?"Cleared ×"+state.clears[i]:"Open"):"Clear "+g.requires.map(j=>GATES[j].rank).join(" + ");
      return '<button class="gate-card" data-gate="'+i+'" aria-pressed="'+(state.gate===i)+'" '+(!open||state.dungeon.active?'disabled':'')+'><img alt="" src="'+art(i)+'"><span><b>'+g.rank+' · '+g.place+'</b><small>'+status+'</small></span></button>';
    }).join("");
  }
  $("raidRank").textContent=gate.rank+"-RANK  /  "+gate.boss.toUpperCase();
  $("launchGate").textContent=state.dungeon.active?"Return to raid ↗":"Enter raid ↗";
  $("gateName").closest("article").style.setProperty("--dispatch-art",'url("'+art(state.gate)+'")');
  $("briefing").textContent=gate.story;
  $("gateName").textContent=gate.place;
  $("bossName").textContent=gate.boss;
  $("bossLore").textContent=gate.skill+" · "+gate.story;
  $("enemyLabel").textContent=gate.boss;
  $("dungeonReward").textContent="Clear reward · "+gate.xp+" XP minimum · "+gate.gold+" gold · full HP & MP";
  $("arena").style.setProperty("--gate-art",'url("'+art(state.gate)+'")');
  if($("arena").dataset.mode==="ready") document.querySelector(".arena-title").textContent=gate.boss;
  $("receipt").hidden=!state.dungeon.cleared;
  if(state.dungeon.cleared){
    $("receiptTitle").textContent=gate.place+" cleared";
    $("receiptBody").textContent=gate.ending;
    $("receiptStats").textContent=(state.clearXP?"+"+state.clearXP+" XP · +"+gate.gold+" gold · +"+(2+state.gate)+" shards · ":"")+ "Level "+state.level+" · HP "+state.hp+"/"+state.maxHp+" · MP "+state.mana+"/"+state.maxMana+" · "+gate.gift+" in legion";
  }
  $("scoutBtn").disabled=!!state.surveyed[state.gate]||state.dungeon.active;
  $("scoutBtn").textContent=state.surveyed[state.gate]?"Cache recovered":"Scout this gate";
  $("shadowBtn").disabled=!state.dungeon.active||!state.shadows.length||state.dungeon.echoUsed;
  document.querySelector("[data-action=echo]").disabled=$("shadowBtn").disabled;
  $("nextGateLive").hidden=!state.dungeon.cleared;
  $("withdraw").hidden=!state.dungeon.active;
  $("forgeInfo").textContent=state.shards+" shards · blade +"+state.temper+" · "+(2+state.temper)+" shards per upgrade";
  $("forgeBtn").disabled=state.shards<2+state.temper;
  $("journal").innerHTML=GATES.map((g,i)=>state.clears[i]?'<p><b>'+g.place+'</b> · '+g.ending+'</p>':"").join("")||"Your first field report will appear after a gate clear.";
  $("raidLifetime").textContent=state.totalXp.toLocaleString();
  $("raidLevel").textContent="Level "+state.level+" · "+state.xp+" / "+xpGoal()+" EXP to next level";
  $("raidMeter").max=xpGoal();$("raidMeter").value=state.xp;
  $("resultMeter").max=xpGoal();$("resultMeter").value=state.xp;
  $("resultExp").textContent=state.totalXp+" lifetime EXP · "+state.xp+" / "+xpGoal()+" towards level "+(state.level+1);
  $("liveResources").textContent="Lv "+state.level+"   ·   "+state.totalXp+" EXP total   ·   "+state.mana+"/"+state.maxMana+" MP";
}
function pickGate(i){
  if(!GATES[i]||!accessible(i)||state.dungeon.active)return;
  if(i!==state.gate){
    state.gate=i;state.dungeon={...defaults.dungeon,bossHp:GATES[i].hp,bossMaxHp:GATES[i].hp};
  }
  liveArena?.leave();save(true);render();
}
function supplyRows(){
  return SUPPLIES.map(item=>{
    const full=(item.key==="potions"&&state.hp>=state.maxHp)||(item.key==="ether"&&state.mana>=state.maxMana);
    return '<div class="supply-row"><div><b>'+item.name+'</b><small>'+item.effect+' · '+state[item.key]+' held</small></div><button class="btn" data-buy="'+item.key+'" '+(state.gold<item.cost?'disabled':'')+'>Buy · '+item.cost+' G</button><button class="btn btn-primary" data-use="'+item.key+'" '+(!state[item.key]||full?'disabled':'')+'>Use</button></div>';
  }).join("");
}
function supplyAction(key,buy){
  const item=SUPPLIES.find(s=>s.key===key);if(!item)return;
  if(buy){
    if(state.gold<item.cost)return;
    state.gold-=item.cost;state[key]++;
  }else{
    if(!state[key])return;
    if(key==="potions"){if(state.hp>=state.maxHp)return;state.hp=Math.min(state.maxHp,state.hp+45)}
    if(key==="ether"){if(state.mana>=state.maxMana)return;state.mana=Math.min(state.maxMana,state.mana+30)}
    if(key==="seals")addXP(60);
    state[key]--;
  }
  save(true);render();liveArena?.refresh();
  if($("satchel").open)renderSatchel();
}
function renderSatchel(){
  $("purse").textContent=$("liveResources").textContent+" · "+state.hp+"/"+state.maxHp+" HP · "+state.gold+" gold";
  $("supplies").innerHTML=supplyRows();
}
function openSatchel(){
  const resume=$("arena").dataset.mode==="playing";
  liveArena?.pause();
  const dialog=$("satchel");
  dialog.onclose=()=>{if(resume && $("arena").dataset.mode==="paused" && !$("tab-dungeon").hidden && !document.hidden)liveArena.start()};
  (document.fullscreenElement||document.body).append(dialog);
  renderSatchel();dialog.showModal();
}
function showPrologue(){
  document.querySelector(".legacy").hidden=state.awakened;
  $("closePrologue").hidden=!state.awakened;
  $("awakening").showModal();
}
function wireCampaign(){
  $("readPrologue").onclick=showPrologue;
  $("launchGate").onclick=()=>{
    if($("arena").hidden)chooseCombat(true);
    $("arena").scrollIntoView({block:"center"});
    if($("arena").dataset.mode!=="playing")entryButton.click();
  };
  document.addEventListener("click",e=>{
    const btn=e.target.closest("button");if(!btn)return;
    if(btn.hasAttribute("data-gate"))pickGate(Number(btn.dataset.gate));
    if(btn.hasAttribute("data-pack"))openSatchel();
    if(btn.dataset.buy)supplyAction(btn.dataset.buy,true);
    if(btn.dataset.use)supplyAction(btn.dataset.use,false);
    if(btn.dataset.legacy && !state.awakened){
      state.awakened=true;
      if(btn.dataset.legacy==="medic"){state.potions+=2;state.ether++}else{state.stats.str+=2;state.stats.agi++}
      save(true);render();$("awakening").close();
    }
  });
  $("forgeBtn").onclick=()=>{
    const cost=2+state.temper;if(state.shards<cost)return;
    state.shards-=cost;state.temper++;save(true);render();toast("Blade tempered · +3 damage");
  };
  $("nextGateLive").onclick=()=>$("gateReturn").click();
  $("withdraw").onclick=()=>{
    liveArena?.pause();
    if(!confirm("Leave this encounter? The boss will recover its HP. Your items and XP are kept."))return;
    liveArena?.leave();
    state.dungeon={...defaults.dungeon,bossHp:currentGate().hp,bossMaxHp:currentGate().hp};
    save(true);render();
  };
  $("scoutBtn").onclick=beginSurvey;
  $("shadowBtn").onclick=()=>{
    const damage=spendEcho();if(!damage)return;
    damageBoss(damage);
    if(state.dungeon.active)enemyTurn();
    save(true);render();
  };
  $("gateReturn").onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    $("gateMap").scrollIntoView({block:"center"});$("gateMap").querySelector("button:not(:disabled)")?.focus({preventScroll:true});
  };
  $("awakening").addEventListener("cancel",event=>{if(!state.awakened)event.preventDefault()});
  if(!state.awakened)showPrologue();
}


function spendEcho(){
  if(!state.dungeon.active||state.dungeon.echoUsed||!state.shadows.length)return 0;
  state.dungeon.echoUsed=true;
  return 24+state.shadows.length*8+state.stats.int;
}

// Three fixed routes per clue, shuffled on every scouting attempt.
function beginSurvey(){
  if(state.surveyed[state.gate]||state.dungeon.active)return;
  const tracks=["Footprints","Soot","Broken glass","Chalk","Thread","Ash"];
  const route=[...tracks];
  for(let i=route.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[route[i],route[j]]=[route[j],route[i]]}
  const clues=route.slice(0,3);let step=0;
  const dialog=$("survey");
  $("tracks").innerHTML=tracks.map(t=>'<button class="btn">'+t+'</button>').join("");
  $("trail").textContent=clues.join(" → ");
  $("trace").hidden=false;$("tracks").hidden=true;
  $("trace").onclick=()=>{$("trail").textContent="Retrace the scout’s three marks.";$("trace").hidden=true;$("tracks").hidden=false};
  $("tracks").onclick=e=>{
    if(!e.target.matches("button"))return;
    if(e.target.textContent!==clues[step]){
      step=0;$("trail").textContent="Lost the trail. Study the route again: "+clues.join(" → ");
      $("trace").hidden=false;$("tracks").hidden=true;return;
    }
    if(++step<3){$("trail").textContent=step+" of 3 marks found.";return}
    state.surveyed[state.gate]=true;state.shards++;state.ether++;addXP(30);
    save(true);render();dialog.close();toast("Supply cache · +1 shard, +1 ether, +30 XP");
  };
  dialog.showModal();
}
