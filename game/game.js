const KEY = "venom-hunter-system-v1";
const RANKS = [
  {name:"E-RANK",letter:"E",xp:0},
  {name:"D-RANK",letter:"D",xp:100},
  {name:"C-RANK",letter:"C",xp:250},
  {name:"B-RANK",letter:"B",xp:500},
  {name:"A-RANK",letter:"A",xp:900},
  {name:"S-RANK",letter:"S",xp:1500}
];
const QUESTS = [
  {id:"commit",icon:"⌘",title:"SHIP A BUILD",desc:"Finish a useful coding task and push a commit to one of your repositories.",reward:40,gold:15},
  {id:"debug",icon:"⌁",title:"ELIMINATE A BUG",desc:"Reproduce, isolate and fix one issue in a project.",reward:35,gold:12},
  {id:"review",icon:"⌕",title:"SCOUT THE CODE",desc:"Review a pull request, inspect an unfamiliar codebase or improve documentation.",reward:30,gold:10},
  {id:"learn",icon:"✧",title:"ACQUIRE A SKILL",desc:"Spend focused time learning a tool, language or engineering concept.",reward:30,gold:10},
  {id:"deploy",icon:"↗",title:"DEPLOY THE GATE",desc:"Deploy a project, improve its monitoring or verify a production workflow.",reward:50,gold:20}
];
const defaults = {
  level:1,xp:0,totalXp:0,gold:100,statPoints:0,
  stats:{str:5,agi:5,int:5,vit:5},
  hp:100,maxHp:100,mana:50,maxMana:50,potions:2,
  quests:{},shadows:[], gate:0, combatPaid:[0,0,0,0,0,0], surveyed:[], clears:[0,0,0,0,0,0], clearXP:0, awakened:false, ether:1, seals:0, shards:0, temper:0,
  dungeon:{active:false,cleared:false,bossHp:180,bossMaxHp:180,turn:0,echoUsed:false}
};
function clone(value){return JSON.parse(JSON.stringify(value));}
let lastSave=null;
function load(){
  try{
    lastSave=localStorage.getItem(KEY);
    const saved=JSON.parse(lastSave);
    if(!saved)return clone(defaults);
    const restored = clone(defaults);
    function restoreNumbers(target, source) {
      for (const key of Object.keys(target)) {
        if (typeof target[key] !== "number") continue;
        const value = source?.[key];
        if (!Number.isSafeInteger(value) || value < 0) continue;
        target[key] = value;
      }
    }
    restoreNumbers(restored, saved);
    restoreNumbers(restored.stats, saved.stats);
    restoreNumbers(restored.dungeon, saved.dungeon);
    if (!restored.level || !restored.maxHp || !restored.maxMana || !restored.dungeon.bossMaxHp) return clone(defaults);
    restored.hp = Math.min(restored.hp, restored.maxHp);
    restored.mana = Math.min(restored.mana, restored.maxMana);
    restored.xp = Math.min(restored.xp, 99 + (restored.level - 1) * 50);
    restored.dungeon.active = saved.dungeon?.active === true && restored.dungeon.bossHp > 0;
    restored.dungeon.cleared = saved.dungeon?.cleared === true && !restored.dungeon.active;
    for (const quest of QUESTS) {
      if (saved.quests?.[quest.id] === true) restored.quests[quest.id] = true;
    }
    restored.surveyed=GATES.map((g,i)=>saved.surveyed?.[i]===true);
    restored.dungeon.echoUsed=saved.dungeon?.echoUsed===true;
    restored.awakened = saved.awakened === true;
    const legacyClear = saved.dungeon?.cleared || (Array.isArray(saved.shadows)&&saved.shadows.some(s=>s?.name==="IGRIS"));
    restored.clears = GATES.map((g,i)=>{
      const count=saved.clears?.[i];
      return Number.isSafeInteger(count)&&count>=0 ? count : Number(i===0 && !!legacyClear);
    });
    if(!GATES[restored.gate] || !GATES[restored.gate].requires.every(i=>restored.clears[i]))restored.gate=0;
    if(!Array.isArray(saved.clears) && restored.dungeon.cleared){restored.hp=restored.maxHp;restored.mana=restored.maxMana}
    restored.shadows=GATES.filter((g,i)=>restored.clears[i]).map(g=>({name:g.gift,title:g.rank+"-rank echo"}));
    restored.dungeon.bossMaxHp=GATES[restored.gate].hp;
    restored.dungeon.bossHp=Math.min(restored.dungeon.bossHp,restored.dungeon.bossMaxHp);
    restored.combatPaid = GATES.map((gate,i)=>{
      const paid = saved.combatPaid?.[i];
      if(Number.isSafeInteger(paid) && paid >= 0) return Math.min(paid,Math.floor(gate.hp/4));
      return restored.dungeon.active && restored.gate===i ? Math.floor((gate.hp-restored.dungeon.bossHp)/4) : 0;
    });
    const earnedThroughLevel=25*(restored.level-1)*(restored.level+2)+restored.xp;
    if(Number.isSafeInteger(earnedThroughLevel)) restored.totalXp=Math.max(restored.totalXp,earnedThroughLevel);
    return restored;
  }catch(_){return clone(defaults);}
}
let state=load();
const $=id=>document.getElementById(id);
function save(silent){
  try{
    if(localStorage.getItem(KEY)!==lastSave){
      queueMicrotask(syncSavedHunter);
      return;
    }
    const snapshot=JSON.stringify(state);
    localStorage.setItem(KEY,snapshot);
    lastSave=snapshot;
    if(!silent)toast("PROGRESS SAVED LOCALLY");
  }
  catch(_){toast("SAVE FAILED — CHECK BROWSER STORAGE");}
}
function toast(message){
  const el=$("toast");el.textContent=message;el.classList.add("show");
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2300);
}
function xpGoal(){return 100+(state.level-1)*50;}
function rankIndex(){let i=0;RANKS.forEach((r,n)=>{if(state.totalXp>=r.xp)i=n;});return i;}
function addXP(amount){
  state.xp+=amount;state.totalXp+=amount;
  while(state.xp>=xpGoal()){
    state.xp-=xpGoal();state.level+=1;state.statPoints+=2;
    state.maxHp+=5;state.maxMana+=3;state.hp=state.maxHp;state.mana=state.maxMana;
    logBattle("LEVEL UP — YOU REACHED LEVEL "+state.level+". +2 ATTRIBUTE POINTS.");
  }
}
function logBattle(message){
  const el=$("battleLog");const p=document.createElement("p");const label=document.createElement("span");label.textContent="SYSTEM ";p.append(label,document.createTextNode(message));el.prepend(p);
  while(el.children.length>8)el.removeChild(el.lastChild);
}
function render(){
  const r=RANKS[rankIndex()];
  $("levelValue").textContent=String(state.level).padStart(2,"0");
  $("xpValue").textContent=state.xp;$("xpGoal").textContent=xpGoal();
  $("xpBar").style.width=Math.min(100,state.xp/xpGoal()*100)+"%";
  $("rankBadge").textContent=r.letter;$("rankName").textContent=r.name+" HUNTER";
  $("goldValue").textContent=state.gold;$("pointsValue").textContent=state.statPoints;
  $("questValue").textContent=Object.values(state.quests).filter(Boolean).length;
  const remaining = QUESTS.filter(quest => !state.quests[quest.id]).length;
  $("questTabCount").textContent = String(remaining).padStart(2, "0");
  $("questAvailability").textContent = remaining + " AVAILABLE";
  $("totalXp").textContent=state.totalXp;
  renderAttributes();renderQuestLists();renderRanks();renderShadows();renderDungeon();renderInventory();syncCampaign();
}
function renderAttributes(){
  const labels={str:"STR",agi:"AGI",int:"INT",vit:"VIT"};
  $("attributeList").innerHTML=Object.keys(labels).map(key=>{
    const value=state.stats[key];const max=30;
    return '<div class="attribute-row"><span class="attribute-name">'+labels[key]+'</span><div class="attribute-track"><div class="attribute-fill" style="width:'+Math.min(100,value/max*100)+'%"></div></div><span class="attribute-value">'+value+'</span><button class="plus-btn" data-stat="'+key+'" aria-label="Increase '+labels[key]+'" '+(state.statPoints<1?'disabled':'')+'>+</button></div>';
  }).join("");
}
function renderQuestLists(){
  const mini=QUESTS.slice(0,3);
  $("overviewQuests").innerHTML=mini.map(q=>{
    const done=!!state.quests[q.id];
    return '<div class="mini-quest '+(done?'done':'')+'"><b>'+(done?'✓ ':'')+q.title+'</b><small>'+(done?'CLAIMED':'+'+q.reward+' XP')+'</small></div>';
  }).join("");
  $("questBoard").innerHTML=QUESTS.map(q=>{
    const done=!!state.quests[q.id];
    return '<article class="quest-card '+(done?'complete':'')+'"><div class="quest-icon">'+q.icon+'</div><div><h3>'+q.title+'</h3><p>'+q.desc+'</p></div><div class="quest-reward">+'+q.reward+' XP<br>+'+q.gold+' G</div><button class="btn '+(done?'btn-ghost':'btn-primary')+'" data-quest="'+q.id+'" '+(done?'disabled':'')+'>'+(done?'CLEARED':'CLAIM')+'</button></article>';
  }).join("");
}
function renderRanks(){
  const current=rankIndex();
  $("rankTrack").innerHTML=RANKS.map((r,i)=>{
    return '<div class="rank-step '+(i===current?'current':i<current?'unlocked':'')+'"><strong>'+r.letter+'</strong><span>'+r.name+'</span><span>'+r.xp+' XP</span></div>';
  }).join("");
}
function renderShadows(){
  if(!state.shadows.length){$("overviewShadows").innerHTML='<div class="empty-state">NO SHADOW UNITS YET.<br>DEFEAT THE DUNGEON BOSS TO RECRUIT YOUR FIRST SOLDIER.</div>';return;}
  $("overviewShadows").innerHTML=state.shadows.map(s=>'<div class="shadow-unit"><div class="shadow-icon">♜</div><div><b>'+s.name+'</b><small>'+s.title+' · SHADOW LEGION</small></div></div>').join("");
}
function renderDungeon(){
  const d=state.dungeon;
  $("bossHpText").textContent=Math.max(0,d.bossHp)+" / "+d.bossMaxHp;
  $("bossHpBar").style.width=Math.max(0,d.bossHp/d.bossMaxHp*100)+"%";
  $("hpText").textContent=state.hp+" / "+state.maxHp;$("hpBar").style.width=state.hp/state.maxHp*100+"%";
  $("manaText").textContent=state.mana+" / "+state.maxMana;$("manaBar").style.width=state.mana/state.maxMana*100+"%";
  $("potionCount").textContent=state.potions+" LEFT";
  $("dungeonStatus").innerHTML="<i></i> "+(d.cleared?"BOSS DEFEATED":d.active?"COMBAT ACTIVE":"GATE OPEN");
  $("startDungeonBtn").textContent=d.active?"ENCOUNTER IN PROGRESS →":d.cleared?"REOPEN DUNGEON →":"INITIALIZE ENCOUNTER →";
  $("startDungeonBtn").disabled=d.active;
  $("attackBtn").disabled=!d.active||d.bossHp<=0;
  $("skillBtn").disabled=!d.active||d.bossHp<=0||state.mana<15;
  $("potionBtn").disabled=!d.active||state.potions<1||state.hp>=state.maxHp;
}
function renderInventory(){
  $("inventoryGrid").innerHTML=supplyRows();
}
function completeQuest(id){
  const q=QUESTS.find(item=>item.id===id);if(!q||state.quests[id])return;
  state.quests[id]=true;state.gold+=q.gold;addXP(q.reward);save(true);render();toast("QUEST CLEARED · +"+q.reward+" XP");
}
function allocate(key){
  if(state.statPoints<1)return;
  state.stats[key]+=1;state.statPoints-=1;
  if(key==="vit"){state.maxHp+=4;state.hp+=4;}
  if(key==="int"){state.maxMana+=3;state.mana+=3;}
  save(true);render();toast(key.toUpperCase()+" INCREASED");
}
function startDungeon(){
  const d=state.dungeon;if(d.active)return;
  if(d.cleared){d.bossHp=d.bossMaxHp;d.cleared=false;}
  if(state.hp<25){state.hp=Math.min(state.maxHp,state.hp+35);toast("EMERGENCY RECOVERY · +35 HP");}
  d.active=true;d.echoUsed=false;d.turn=0;logBattle("ENCOUNTER INITIALIZED. "+currentGate().boss+" IS HOSTILE.");render();save(true);
}
function enemyTurn(){
  const d=state.dungeon;if(!d.active)return;
  const base=8+state.gate*3+Math.floor(Math.random()*10);
  const damage=Math.max(3,base-Math.floor(state.stats.vit/3));
  state.hp=Math.max(0,state.hp-damage);
  state.mana=Math.max(0,Math.min(state.maxMana,state.mana+(state.gate===3?-8:5)));
  logBattle(currentGate().boss+" STRIKES FOR "+damage+" DAMAGE.");
  if(state.hp<=0){
    d.active=false;d.bossHp=d.bossMaxHp;state.hp=Math.max(1,Math.ceil(state.maxHp*.35));
    logBattle("YOU WERE DEFEATED. RECOVERY PROTOCOL RESTORED 35% HP. BOSS RESET.");
    toast("DUNGEON FAILED · REGROUP AND TRY AGAIN");
  }
}
// The per-gate watermark survives retreats, defeat, reloads and combat-mode changes.
function damageBoss(damage){
  const d=state.dungeon;
  if(!d.active || d.bossHp<=0)return false;
  d.bossHp=Math.max(0,d.bossHp-damage);
  d.turn++;
  const earned=Math.floor((d.bossMaxHp-d.bossHp)/4);
  const gain=earned-state.combatPaid[state.gate];
  if(gain>0){
    state.combatPaid[state.gate]=earned;
    addXP(gain);
    logBattle("+"+gain+" combat EXP · "+state.totalXp+" lifetime");
  }
  if(!d.bossHp)winDungeon();
  return true;
}
function winDungeon(){
  const d=state.dungeon, g=currentGate();
  if(!d.active)return;
  d.active=false;d.cleared=true;d.bossHp=0;
  state.clearXP=Math.max(g.xp,xpGoal()-state.xp);
  addXP(state.clearXP);state.gold+=g.gold;state.shards+=2+state.gate;
  state.hp=state.maxHp;state.mana=state.maxMana;
  if(!state.clears[state.gate])state.shadows.push({name:g.gift,title:g.rank+"-rank echo"});
  state.clears[state.gate]++;
  state.combatPaid[state.gate]=0;
  logBattle(g.place+" cleared · +"+state.clearXP+" XP · +"+g.gold+" gold · full recovery");
  toast("Gate cleared · level "+state.level+" · HP & MP restored");

}
function playerAttack(skill){
  const d=state.dungeon;if(!d.active||d.bossHp<=0)return;
  let damage;
  if(skill){
    if(state.mana<15)return;
    state.mana-=15;damage=state.stats.int*4+Math.floor(Math.random()*13)+8;
    const critical=Math.random()<Math.min(.35,state.stats.agi*.01);if(critical)damage*=2;
    logBattle("MANA STRIKE "+(critical?"CRITICAL ":"")+"DEALS "+damage+" DAMAGE.");
  }else{
    damage=state.temper*3+state.shadows.length*2+state.stats.str*2+Math.floor(Math.random()*10)+5;
    const critical=Math.random()<Math.min(.35,state.stats.agi*.01);if(critical)damage*=2;
    logBattle("BASIC ATTACK "+(critical?"CRITICAL ":"")+"DEALS "+damage+" DAMAGE.");
  }
  damageBoss(damage);
  if(d.active)enemyTurn();
  save(true);render();
}
function usePotion(){
  if(!state.dungeon.active||state.potions<1||state.hp>=state.maxHp)return;
  state.potions-=1;const restored=Math.min(45,state.maxHp-state.hp);state.hp+=restored;
  logBattle("HEALTH POTION USED. +"+restored+" HP.");enemyTurn();save(true);render();
}
document.addEventListener("click",event=>{
  const tab=event.target.closest("[data-tab]");
  if (tab) {
    const name = tab.dataset.tab;
    const view = $("tab-" + name);
    if (!view) return;
    if (name !== "dungeon") liveArena?.pause();
    document.querySelectorAll(".tab").forEach(button => {
      const selected = button.dataset.tab === name;
      button.classList.toggle("active", selected);
      if (selected) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    document.querySelectorAll(".tab-view").forEach(panel => {
      panel.classList.toggle("active", panel === view);
      panel.hidden = panel !== view;
    });
    if (!tab.classList.contains("tab")) {
      view.tabIndex = -1;
      view.focus({preventScroll:true});
      view.scrollIntoView({block:"start"});
    }
    return;
  }
  const quest=event.target.closest("[data-quest]");if(quest){completeQuest(quest.dataset.quest);return;}
  const stat=event.target.closest("[data-stat]");if(stat){allocate(stat.dataset.stat);return;}

});
$("startDungeonBtn").addEventListener("click",startDungeon);
$("attackBtn").addEventListener("click",()=>playerAttack(false));
$("skillBtn").addEventListener("click",()=>playerAttack(true));
$("potionBtn").addEventListener("click",usePotion);
$("saveBtn").addEventListener("click",()=>save(false));
$("resetBtn").addEventListener("click",()=>{
  if(!confirm("Reset all Hunter System progress stored in this browser? This cannot be undone."))return;
  liveArena?.leave();
  state=clone(defaults);save(true);showPrologue();$("battleLog").innerHTML="<p><span>SYSTEM</span> Save data cleared. New hunter initialized.</p>";render();toast("SYSTEM RESET COMPLETE");
});
let liveArena;
let loadingArena = false;
const arenaRoot = $("arena");
const entryButton = arenaRoot.querySelector("[data-begin]");
const arenaMessage = document.querySelector(".arena-message");
function chooseCombat(live) {
  liveArena?.leave();
  arenaRoot.hidden = !live;
  $("tactical").hidden = live;
  arenaMessage.hidden = !live;
  document.querySelector(".arena-help").hidden = !live;
  $("realMode").setAttribute("aria-pressed", String(live));
  $("classicMode").setAttribute("aria-pressed", String(!live));
}
$("realMode").addEventListener("click", () => chooseCombat(true));
$("classicMode").addEventListener("click", () => chooseCombat(false));
entryButton.addEventListener("click", async () => {
  if (liveArena || loadingArena) return;
  loadingArena = true;
  entryButton.disabled = true;
  entryButton.textContent = "Opening gate…";
  try {
    const {mountArena} = await import("./arena/combat.js");
    liveArena = mountArena(arenaRoot, {
      start: startDungeon,
      read: () => ({...state.stats,hp:state.hp,maxHp:state.maxHp,...state.dungeon,
        gate:currentGate(),tier:state.gate,totalXP:state.totalXp,level:state.level,mana:state.mana,clearXP:state.clearXP,
        bladeBonus:state.temper*3+state.shadows.length*2}),
      summon: spendEcho,
      cast() {
        if(state.mana<10)return false;
        state.mana-=10;save(true);syncCampaign();return true;
      },
      hitBoss(damage) {
        if(!damageBoss(damage))return false;
        save(true); render();
        return true;
      },
      hitHunter(damage) {
        if(state.gate===3)state.mana=Math.max(0,state.mana-8);
        state.hp = Math.max(0, state.hp - Math.max(3, damage + 2*state.gate - Math.floor(state.stats.vit / 3)));
        const survived = state.hp > 0;
        if (!survived) {
          state.dungeon.active = false;
          state.dungeon.bossHp = state.dungeon.bossMaxHp;
          state.hp = Math.ceil(state.maxHp * .35);
        }
        save(true); render();
        return survived;
      }
    });
    if (!arenaRoot.hidden && !$("tab-dungeon").hidden && !document.hidden) liveArena.start();
    else liveArena.leave();
  } catch (error) {
    console.error("Arena initialization failed", error);
    arenaMessage.textContent = "3D graphics could not start. Try again or select Turn-based to continue.";
    entryButton.textContent = "Retry 3D arena";
  } finally {
    entryButton.disabled = false;
    loadingArena = false;
  }
});
render();

function syncSavedHunter(){
  if(localStorage.getItem(KEY)===lastSave)return;
  state=load();
  liveArena?.leave();
  render();
  if($("satchel").open)renderSatchel();
  if(state.awakened && $("awakening").open)$("awakening").close();
  if(!state.awakened && !$("awakening").open)showPrologue();
}
window.addEventListener("storage",event=>{
  if(event.storageArea===localStorage && (event.key===KEY||event.key===null))syncSavedHunter();
});
wireCampaign();
if (location.hash === "#dungeon") {
  document.querySelector(".tab[data-tab=dungeon]").click();
  $("tab-dungeon").scrollIntoView({block:"start"});
}
