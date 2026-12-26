import { raidCommand } from './systems/raids.js'
import { journeyPage, expeditionHud } from './ui/journey.js'
import { legacyPage,legacyClick } from './ui/legacy.js'
import { raidsPage,raidsClick } from './ui/raids.js'
import { forgeClick } from './ui/tempering.js'
import { showForecast } from './ui/forecast.js'
import { adminPanel,adminNavigate,adminNumber,adminSearch } from './ui/admin.js'
import { adminDraft } from './systems/admin.js'
import { drawTools } from './ui/tools.js'
import { openFinder,finderResults } from './ui/finder.js'
import { toolClick,orderSelect,clearTools,updateOrders } from './ui/organizer.js'
import { paceTracker } from './ui/pace.js'
import { investigate } from './systems/world.js'
import { earnTitles,wearTitle } from './systems/achievements.js'
import { upgradeWaiting } from './systems/equipment.js'
import { collectionBook,outfitPreview } from './ui/collections.js'
let pendingOutfit
import { gearBook } from './ui/armory.js'
import { drawHall,reviewProject } from './ui/hall.js'
import { deliverOrder,purchaseProject } from './systems/highmere.js'
let hallSkill='mining',hallWing='orders'
import { guildPage } from './ui/professions.js'
import { talentPage } from './ui/mastery.js'
import { openForge,selectPattern,drawForge } from './ui/smithing.js'
import { debugPanel,debugEdit,debugFilter } from './ui/debug.js'
import { clearTimers,paintTimers } from './ui/timers.js'
import { balance } from './core/formulas.js'
import { openMine,drawMine,selectVein } from './ui/mining.js'
import { openCity,drawCity,cityClick,tradeClick } from './ui/city.js'
import { lootTable } from './ui/loot.js'
import { classPicker } from './ui/classes.js'
import { setSheet,closeSheet,drawInventory,drawEquipment,resetInventory,inventoryClick,inventoryFilter } from './ui/inventory.js'
import { openRunes,drawRunes,runeClick } from './ui/enchanting.js'
import { sparePrompt } from './ui/qualities.js'
import { drawHud,lootLog } from './ui/hud.js'
import { createBus } from './core/events.js'
import { createGame } from './core/game.js'
import { SAVE_KEY, fresh, restore, encodeSave, decodeSave } from './core/save.js'
import { catchUp } from './systems/offline.js'
import { el, icon, toast, modal,drawBookPage } from './ui/common.js'
import { routeCards, updateTimer, showAdventure, welcome } from './ui/adventure.js'
import { navigation,updateSidebar,skillReport,markPlace,skillGroups } from './ui/sidebar.js'
import { drawStage,updateStage } from './ui/stage.js'
import { beginnerPage,drawFirstSteps,hideSteps } from './ui/beginner.js'
import { skillsPage } from './ui/board.js'
import { quartermaster,dungeonCards,selectDifficulty } from './ui/dungeons.js'
import { patchNotes, journal, settings, exportBox, importBox, resetBox } from './ui/pages.js'

import { renderHunts, updateFight, selectMap, viewingMap } from './ui/hunts.js'

import { questAction,claimRegion,newlyReady } from './systems/quests.js'
import { questBadge } from './ui/quests.js'
import { openFishing,drawFishing } from './ui/fishing.js'
import { packFish } from './core/formulas.js'
import { openTimber,drawTimber } from './ui/timber.js'
import { openBench,drawBench,potionPicker } from './ui/apothecary.js'
import { openKitchen,drawKitchen,mealPicker } from './ui/cooking.js'
const data=globalThis.IthraData
const bus=createBus()
const pace=paceTracker()
bus.on('sample',sample=>{if(!recovering)pace.record(sample,data,state.role)})
bus.on('queue',next=>{
  dirty=true
  if(!recovering)toast(!next?'Queue complete':state.running?'Next · '+data.actions[next].name:'Queue stopped · Check requirements')
})
let state,game,lastFrame,lastSave,hidden=false,recovering=false,blocked=false
let hourly=false,rawSave=null,historyRows=[],page='home',dirty=true

let discipline='mining'
let toolKey='mining'
let lastSkill='hunts',shop='quests',held=0
function hudSkillKey(){
  if(['raids','journey','legacy'].includes(page))return 'adventuring'
  if(page==='hall'&&hallWing==='orders')return hallSkill
  if(page==='guild')return discipline
  if(page==='dungeons'||page==='hunts'&&data.actions[state.active]?.region&&state.running)return 'wayfinding'
  return {hunts:'adventuring',home:'wayfinding'}[lastSkill]||lastSkill
}
// The bar under the scene follows the running activity, not the open page.
function trainingSkill(){
  if(state.raids.active)return 'adventuring'
  return data.actions[state.active]?.skill||hudSkillKey()
}
// Records that open as pages. Each view keeps its own filters while you browse.
let recordSkill='adventuring',folioView=['awards'],gearSets=false
const recordPages={
  beginner:()=>beginnerPage(state,data),
  awards:()=>collectionBook(state,data,...folioView),
  stats:()=>skillReport(state,data,recordSkill,'stats'),
  unlocks:()=>skillReport(state,data,recordSkill,'unlocks'),
  rates:()=>pace.report(state,data),
  armory:()=>gearBook(state,data,gearSets),
  finds:()=>lootLog(historyRows,data,state.finds)
}
// Changing a filter redraws in place. Only a new page returns to the top.
function openRecord(next){
  if(el('dialog').open)el('dialog').close()
  menu(false)
  if(page===next)render()
  else go(next)
}
let pendingGain=null
// Level changes rebuild the scene. Show the reward only after the new nodes exist.
function showFieldGain(result){
  if(result){
    const gain=el("fieldGain")
    if(gain){
      gain.innerHTML=(result.after>result.before?"Level "+result.after+" ◆ ":"")+"+"+result.xp+" XP "+(result.classXP?" · +"+result.classXP+" "+result.className+" ":"")+Object.entries(result.items).map(([id,n])=>icon(data.items[id].icon,19)+" ×"+n).join(" ")
      gain.dataset.beat=gain.dataset.beat==="a"?"b":"a"
    }
  }
}
function checkHonours(newlyEarned=[]){
  const ids=[...newlyEarned,...earnTitles(state,data)]
  if(ids.length&&!recovering)toast('Title unlocked · '+data.achievements[ids[0]].title+(ids.length>1?' +'+(ids.length-1):''),4)
}
// A timed redraw should leave keyboard users on the same command.
function drawExpedition(){
  const node=el('raids'), prior=document.activeElement
  const key=prior?.dataset?.raid && node.contains(prior) ? prior.dataset : null
  node.innerHTML=raidsPage(state,data)
  if(key) Array.from(node.querySelectorAll('button')).find(b=>
    b.dataset.raid===key.raid && b.dataset.value===key.value
  )?.focus({preventScroll:true})
}
function render() {
  checkHonours()
  clearTimers()
  if(page==='raids')drawExpedition()
  if(page==='legacy')el(page).innerHTML=legacyPage(state,data)
  if(page==='journey')el(page).innerHTML=journeyPage(state,data)
  if(page==='hall')drawHall(state,data,hallSkill,hallWing)
  if(page==='guild')guildPage(state,data,discipline)
  if(page==='workshop')drawTools(state,data,toolKey)
  if(page==='mastery')talentPage(state,data)
  if(page==='classes')classPicker(state,data)
  updateSidebar(state,data)
  drawFirstSteps(state,data)
  questBadge(state,data)
  if(page==='dungeons')el('dungeons').innerHTML='<div class="skillHead"><h1>Dungeons</h1></div>'+dungeonCards(state,data)
  drawKitchen(state,data,page==='cooking')
  drawTimber(state,data,page)
  drawRunes(state,data,page)
  drawBench(state,data,page)
  drawForge(state,data,page)
  drawFishing(state,data,page==='fishing')
  drawMine(state,data,page==='mining')
  drawHud(state,data,trainingSkill())
  if(page==='skills')skillsPage(state,data,skillGroups)
  pace.draw(state,data)
  updateOrders(state,data)
  document.body.dataset.theme=state.options.theme
  showAdventure(state,data,historyRows,hourly)
  renderHunts(state,data,page==='hunts')
  drawStage(state,data)
  markPlace(page,{map:viewingMap(state),stall:shop,wing:hallWing})
  showFieldGain(pendingGain)
  pendingGain=null
  if(page==='city') drawCity(state,data)
  if(page==='inventory') drawInventory(state,data)
  if(page==='equipment') drawEquipment(state,data)
  if(page==='journal') journal(state,data)
  if(Object.hasOwn(recordPages,page))drawBookPage(page,recordPages[page])
  paintTimers(state.remainder)
  if(state.raids.active)expeditionHud(state,data)
  dirty=false
}
function narrow(width){return !!window.matchMedia?.('(max-width:'+width+'px)').matches}
// Keep the tapped tile visible above the details sheet.
function clearSheet(){
  if(!narrow(850))return
  const section=el(page),tile=section.querySelector('[data-item][aria-pressed=true],[data-slot][aria-pressed=true]')
  const panel=section.querySelector(page==='inventory'?'.inspect':'#slotDetails')
  if(!tile||!panel)return
  panel.scrollTop=0
  const covered=tile.getBoundingClientRect().bottom+12-panel.getBoundingClientRect().top
  if(covered>0)window.scrollBy(0,covered)
}
function menu(open) {
  el('rail').classList.toggle('open',open)
  el('shade').hidden=!open
  el('menu').setAttribute('aria-expanded',String(open))
}
function go(next,stall,selection) {
  if(next==='back') next=lastSkill
  if((next==='stats'||next==='unlocks')&&!Object.hasOwn(recordPages,page))recordSkill=hudSkillKey()
  setSheet(false)
  if(next==='enchanting')openRunes(state,data,selection)
  if(next==='woodcutting'||next==='carpentry')openTimber(state,data,next,selection)
  if(next==='alchemy'||next==='herbalism')openBench(state,data,next,selection)
  if(next==='cooking')openKitchen(state,data,selection)
  if(next==='smithing'||next==='jewels')openForge(state,data,next)
  if(next==='fishing')openFishing(state,data,selection)
  if(next==='mining')openMine(state,data)
  if(data.tools[next]||next==='home'||next==='hunts') lastSkill=next
  page=next
  document.body.dataset.page=page
  menu(false)
  for(const key of ['skills','home','settings','journal','hunts','inventory','equipment','classes','mastery','city',...Object.keys(data.tools),'dungeons','workshop','guild','hall','legacy','raids','journey']) el(key).hidden=key!==page
  el('records').hidden=!Object.hasOwn(recordPages,page)
  if(page==='city'){
    shop=stall||Object.keys(data.city.vendors)[0]
    openCity(data,shop)
  }
  if(page==='settings') settings(state)
  render()
  window.scrollTo(0,0)
}
function save(manual=false) {
  if(blocked) return false
  lastSave=Date.now()
  try {
    const current=localStorage.getItem(saveKey)
    if(current!==rawSave) {
      blocked=true
      el('saved').textContent='Another tab changed this save'
      modal('Save changed','<p>Another window saved this game. Close duplicate tabs and reload to use the latest save. Writing is paused here.</p><button class="primary wide" data-command="reload">Reload</button>')
      return false
    }
    checkHonours()
    const payload=JSON.stringify(state)
    localStorage.setItem(saveKey,payload)
    rawSave=payload
    el('saved').dataset.warning='false'
    el('saved').textContent='Saved · '+new Date(lastSave).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})
    if(manual) toast('Game saved')
    return true
  } catch {
    el('saved').dataset.warning='true'
    el('saved').textContent='Storage blocked · export to save'
    if(manual) toast('Storage unavailable. Use Settings → Export save.')
    return false
  }
}
function resume(now) {
  recovering=true
  const report=catchUp(state,now,game.advance)
  if(report)report.honours=[...(report.raid?.honours||[]),...report.log.flatMap(g=>g.honours||[]),...earnTitles(state,data)]
  recovering=false
  lastFrame=now
  hidden=false
  save()
  render()
  if(report && report.away>=1000 && !blocked) welcome(report,data)
}
function load(next) {
  adminUndo.length=0
  resetInventory()
  clearTools();pace.reset()
  state=next
  historyRows=[]
  game=createGame(state,data,bus)
  selectMap(false)
  if(data.actions[state.active]?.region){selectMap(true,data.actions[state.active].region,'work');go('hunts')}
  else go(data.tools[data.actions[state.active]?.skill]?data.actions[state.active].skill:state.active&&!data.actions[state.active].foe&&state.zone?'home':'hunts')
  if(state.raids.active)go('raids')
  else if(!state.role)go('classes')
  resume(Date.now())
}
function step() {
  if(hidden || blocked) return
  const now=Date.now()
  // Treat long browser stalls (such as system sleep) like a closed tab.
  if(now-lastFrame>=60000) { resume(now); return }
  const wasRaid=state.raids.active
  const wasRunning=state.running
  const second=Math.floor(now/1000)!==Math.floor(lastFrame/1000)
  const expedition=now>lastFrame?game.advance(now-lastFrame):null
  if(wasRaid){
    if(expedition?.count||expedition?.losses||!state.raids.active){
      dirty=true
      if(expedition?.honours)checkHonours(expedition.honours)
      if(expedition?.count)toast(data.raids[wasRaid].name+' · Victory ×'+expedition.count)
      if(expedition?.losses)toast(data.raids[wasRaid].name+' · Defeat')
    }else if(second){
      expeditionHud(state,data)
      updateStage(state,data)
      if(page==='raids')drawExpedition()
    }
  }
  if(second&&state.running&&!dirty)pace.draw(state,data)
  state.savedAt=lastFrame=now
  // Do not rebuild the page under a finger or mouse button that is still down.
  if(dirty&&now-held>700) render()
  else if(state.running){updateTimer(state,data);updateStage(state,data);if(page==='hunts')updateFight(state,data)}
  if(wasRaid&&!state.raids.active || wasRunning&&!state.running || now-lastSave>=state.options.autosave*1000) save()
}
function frame() {
  if(!hidden&&!blocked){
    const now=Date.now()
    if(now-lastFrame+(state.running?state.remainder:0)>=balance.tick)step()
    if(state.running)paintTimers(state.remainder+Math.max(0,now-lastFrame))
  }
  requestAnimationFrame(frame)
}
function suspend() {
  if(hidden || blocked) return
  step()
  hidden=true
  save()
}
function wake() {
  if(hidden && !blocked && !document.hidden) resume(Date.now())
}
bus.on('food',()=>{dirty=true})
bus.on('defeat',()=>{
  dirty=true
  if(!recovering)toast(upgradeWaiting(state,data)?'Defeated · Better gear is waiting. Open Bag and choose Equip Best.':'Defeated · Combat stopped. Loot kept.')
})
bus.on('room',()=>{dirty=true})
bus.on('reward',result=>{
  if(!recovering)pendingGain=result
  result.readyQuest=newlyReady(state,data,result)
  if(!recovering){
    if(result.wildlife){
      const {key,joined,hits,copper}=result.wildlife,pet=data.wildlife.habitats[key]
      toast(joined?pet.name+' joined you · Guild Hall → Companions':pet.event+' ×'+hits+' · +'+copper+' copper',joined?4:2)
    }
    if(result.sighting)toast('Rare tracks · '+result.sighting+' awaits in World Zones')
    if(result.readyQuest)toast('Quest ready · '+result.readyQuest)
    if(result.overflow)toast(upgradeWaiting(state,data)?'Bag full · Better gear is waiting. Choose Equip Best.':'Bag full · Loot saved in Inventory overflow')
    if(result.profession?.stars){
      const a=data.actions[result.id],rank=result.profession.unlocks.at(-1)
      toast(rank?data.skills[a.skill].name+' · '+rank+' unlocked':(a.label||a.name)+' · +'+result.profession.stars+' ★',rank?3:1)
    }
    if(result.masteryLevel)toast(result.path+' mastery '+result.masteryLevel+' reached!')
    if(result.classLevel)toast(result.className+' level '+result.classLevel+' · Visit Highmere for training')
    if(result.trialReady)toast('Trial complete · Return to the Training Quarter')
    const drops=Object.keys(result.items).filter(id=>data.items[id].rarity>=2).sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
    if(drops.length){
      const best=data.items[drops[0]]
      toast(data.rarities[best.rarity]+' drop · '+best.name+(result.grades?.[drops[0]]?' · '+result.grades[drops[0]]+'% quality':'')+(result.items[drops[0]]>1?' ×'+result.items[drops[0]]:''),best.rarity)
    }
  }
  if(result.honours&&!recovering)checkHonours(result.honours)
  historyRows.unshift({...result,time:new Date().toLocaleTimeString([],{hour12:false})})
  historyRows.length=Math.min(30,historyRows.length)
  dirty=true
})
bus.on('level',({skill,rank})=>{ if(!recovering){
  const unlocked=Object.values(data.actions).filter(a=>a.rooms?a.gate===skill&&a.required===rank:a.skill===skill&&(a.foe?.level??a.level)===rank)
  toast(data.skills[skill].name+' level '+rank+' reached!'+(unlocked.length?' Unlocked · '+unlocked.map(a=>a.rooms?a.name:a.foe?.name||a.name).join(' & '):''))
} })
bus.on('change',()=>{save();render()})

function toggleAction(id) {
  if(state.active===id && state.running) game.pause()
  else if(game.choose(id)===false)toast('Check your materials and skill level.')
}
const testKey=SAVE_KEY+'.test'
let saveKey=SAVE_KEY,undoEdit=null
function debugCommand(name){
  const testing=saveKey===testKey
  try{
    const previousTest=localStorage.getItem(testKey)
    const panel=message=>debugPanel(state,data,saveKey===testKey,!!previousTest,!!undoEdit,message)
    if(name==='debug')return panel()
    if(!testing && name==='debug-copy' && previousTest)
      return modal('Replace test copy?','<p>This replaces your previous test progress with a fresh copy of the main save.</p><div class="buttons"><button data-close>Cancel</button><button class="danger" data-command="debug-replace">Replace test copy</button></div>')
    if((!testing && ['debug-copy','debug-replace','debug-resume'].includes(name)) || (testing && name==='debug-exit')){
      if(!save(true))return
      const destination=testing?SAVE_KEY:testKey
      const stored=localStorage.getItem(destination)
      const copy=name==='debug-copy'||name==='debug-replace'
      const next=restore(copy?rawSave:stored,data)
      if(copy)localStorage.setItem(destination,rawSave)
      saveKey=destination
      rawSave=copy?rawSave:stored
      undoEdit=null
      el('debugBadge').hidden=saveKey!==testKey
      el('dialog').close()
      load(next)
      if(!testing && !blocked && !el('dialog').open)panel()
      return
    }
    if(!testing)return
    const key=name.slice(6)
    const {next,message}=key==='undo'
      ?{next:restore(undoEdit,data),message:'Restored the moment before your last edit'}
      :debugEdit(state,data,key,Number(el('dbg-'+key).value),el('dbg-item').value)
    const before=state
    next.savedAt=Date.now()
    state=next
    if(!save()){
      state=before
      if(!blocked)el('debugReport').textContent='Storage unavailable. Edit cancelled.'
      return
    }
    undoEdit=key==='undo'?null:JSON.stringify(before)
    game=createGame(state,data,bus)
    lastFrame=next.savedAt
    historyRows=[]
    go(page)
    panel(message)
  }catch(err){
    if(testing)el('debugReport').textContent=err.message
    else modal('Debug console','<p>Unable to load the test save. Check browser storage or replace the test copy.</p>')
  }
}
const adminUndo=[]
function adminCommand(b={}){
  const key=saveKey+'.beforeEdit'
  try{
    let backup=localStorage.getItem(key)
    const panel=(message,confirm=false)=>adminPanel(state,data,saveKey===testKey,adminUndo.length,!!backup,message,confirm)
    if(!b.edit){
      if(adminNavigate(b))return
      panel()
      if(b.adminTab||b.turn)el('edScroll').scrollTop=0
      return
    }
    if(b.edit==='backup')return panel('Backup · '+new Date(JSON.parse(backup).savedAt).toLocaleString(),true)
    const undo=b.edit==='undo'
    const {next,message}=undo||b.edit==='restore'
      ?{next:restore(undo?adminUndo.at(-1):backup,data),message:'Restored previous save'}
      :adminDraft(state,data,b.edit,b.key,adminNumber(b))
    const before=state,snapshot=JSON.stringify(before)
    // Keep an independent recovery point even if this tab is closed.
    if(localStorage.getItem(saveKey)!==rawSave){save();return}
    localStorage.setItem(key,snapshot)
    backup=snapshot
    next.savedAt=Date.now()
    state=next
    if(!save()){
      state=before
      if(!blocked)el('edMessage').textContent='Storage unavailable. Edit cancelled.'
      return
    }
    if(undo)adminUndo.pop()
    else{
      adminUndo.push(snapshot)
      if(adminUndo.length>10)adminUndo.shift()
    }
    undoEdit=null
    game=createGame(state,data,bus)
    lastFrame=next.savedAt
    historyRows=[]
    pendingGain=null
    pace.reset()
    go(page)
    panel(message)
  }catch(err){
    const status=el('edMessage')
    if(status)status.textContent=err.message
    else toast('Admin unavailable · '+err.message)
  }
}
async function command(name) {
  if(name==='admin')return adminCommand()
  if(name==='hideSteps'||name==='showSteps'){
    hideSteps(name==='hideSteps')
    return render()
  }
  if(name==='stats'||name==='unlocks')return openRecord(name)
  if(name==='provisions')return go('city','goods')
  if(name.startsWith('debug'))return debugCommand(name)
  if(name==="patches")return patchNotes(data)
  if(name==='guide'&&page==='dungeons')return modal('Dungeons','<p>Train Adventuring to unlock dungeons. Combat XP per clear scales with the level gap to the final boss. Your Combat level and equipment determine your strength inside. Each regular room has three enemies. Minibosses and final bosses fight alone. Inspect Enemy abilities before entering. Matching resistances apply to specials, up to 50%. At Adventuring 40, finish Let It Rest in the Eastern Marches campaign to enter The Bellvault. At Adventuring 60, complete Let Evening Fall on the Northroad to enter The Sunless Court.</p><p>Clear both early dungeons and reach Adventuring 30 to enter Moonfall Observatory. Clear Normal once to unlock Heroic. Normal gives one mark, Heroic gives two and an exclusive chest. Heroic boss specials hit harder when you are at half health or lower. Spend marks at the quartermaster for class armour, including on behalf of resting heroes. Pausing keeps your place, while defeat or switching activities resets the run.</p>')
  if(name==='potions')return potionPicker(state,data)
  if(name==='guide'&&['alchemy','herbalism'].includes(page))return modal('Herbalism & Alchemy','<p>Gather herbs at regional sites. Select a herb to see its brews or use Plan batch in Alchemy to gather and brew in one queue.</p><p>Choose an auto-use potion per hero. Fury increases damage, Guard reduces damage and Renewal adds healing every five seconds. One potion lasts three combat minutes and stacks with Well Fed. During that time the potion slot is on cooldown. Defeat ends the effect.</p>')
  if(name==='meals')return mealPicker(state,data)
  if(name==='guide'&&page==='cooking')return modal('Cooking guide','<p>Catch fish or hunt wolves, boars, bears and lizards. Each recipe repeats until supplies run out. Mastery adds a chance for a second serving.</p><p>Equip a dish for manual and automatic eating. Trail rations take over when meals run out. Well Fed adds damage to successful hits for two minutes of combat. Another buff meal replaces the bonus and refreshes the timer. Defeat clears it.</p><p>Check Specials for recipes from Mira, the Trading Post and Red Jack.</p>')
  if(name==='guide'&&page==='fishing')return modal('Fishing guide','<p>Pick a species and cast your line. Each cast catches one fish, even offline. Master each species at 25, 100, 250, 500 and 1,000 casts for a better chance at a second fish.</p><p>Pack fish into trail rations for combat or sell them and any moon pearls at Highmere’s Trading Post. Previewing a different fish leaves your current activity running.</p>')
  if(name==='guide'&&page==='hall')return modal('Highmere','<p>Pick a guild. Plan the missing supplies, run the queue, then deliver from your bag. A locked item or a queued recipe using that item blocks delivery.</p><p>Charters and housing are permanent across heroes. Choose Companions to see encounter odds and take a pet along.</p>')
  if(name==='guide'&&page==='guild')return modal('Profession mastery','<p>Repeat an activity to earn up to five stars. Try different activities to raise the total for that profession. Each passive starts on the next action. Bonuses also work on queued jobs and offline.</p>')
  if(name==='guide'&&['woodcutting','carpentry'].includes(page))return modal('Woodcutting & Carpentry','<p>Chop six Ash logs in Briarwood Vale and saw them into three planks. Use those planks for a longbow, staff or bulwark. Select Plan batch on the finished item to queue the steps.</p><p>Later designs combine two woods with a metal bar or cut stone. Select any ingredient to see its source. Axes give extra logs and handsaws preserve inputs.</p>')
  if(name==='guide'&&page==='enchanting')return modal('Enchanting','<p>Gather Veil Dust or break down spare equipment. Refine six dust into a Lumen Shard and four shards into a Night Core. Plan batch queues missing materials automatically.</p><p>Inscribe a rune, then bind it to an equipped slot. Each hero keeps their own enchants. Higher ranks replace lower ranks. An empty slot gives no bonus.</p>')
  if(name==='guide'&&page==='jewels')return modal('Jewelcrafting','<p>Cut ore into stones, then combine stones and smelted bars under Jewellery. Start with copper. Choose Plan batch to queue the mining, cutting and smelting for a Dawn Band.</p><p>Each vein has its own cutting mastery. Every tenth cut yields an extra stone. After 50 cuts, every fifth cut yields an extra. Mining can uncover emeralds and rubies. Fishing can yield Moon pearls. Use them in Rare gems.</p><p>Jewellery is shared. Each wearer needs the listed Combat level.</p>')
  if(name==='guide'&&page==='smithing')return modal('Blacksmithing guide','<p>Gather ore through Mining. The Trading Post buys your ore. Smelt two ore into a bar. Combine one copper and one tin bar for bronze. Each craft spends materials only when complete.</p><p>Equipment quality improves after 10, 30, 75, 150 and 300 crafts of that recipe. Special plans from Rimefang, Brasshide and Varrok unlock permanent recipes with fixed quality.</p><p>Find fox brushes and bear hides in Briarwood Vale, and barbs and scales in Redstone Reach.</p>')
  if(name==='guide'&&lastSkill==='mining'&&page==='mining')return modal('Mining guide','<p>Preview a vein and press Mine to switch activities. Each swing gives ore and Mining XP. Reach level 60 to unlock Dragonstone.</p><p>Master each vein at 25, 100, 250, 500 and 1,000 swings. Each rank adds 5% double ore. Gems and Pebble roll separately from double ore, even offline.</p><p>Sell ore and gems at the Trading Post. Upgrade your permanent pickaxe at Ember & Anvil.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&page==='city')return modal(data.city.name+' market','<p>Open Quests to meet both keepers. Talk to them to accept a quest and return for your reward. Only actions after acceptance count, including offline progress. Finish The Last Cart Home to start either road. Region seals count all past hunts as well as story chapters. Claim each seal once in World Zones.</p><p>Choose the smith for equipment or the trading post for materials. Select Buy or Sell, set a quantity and choose an item. Max uses your available coins or bag count. Rare and higher sales and bulk trades always ask for confirmation. Hunting and training continue while you shop.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&page==='raids')return modal('Expedition guide','<p>World events are solo encounters. Every fifth win faces a stronger boss for double rewards. The Ember Spire requires a Normal Sunless Court clear and three specialized Combat 60 heroes with weapons equipped.</p><p>Choose tactics below each hero before starting. The Vanguard takes direct hits. Specials strike the whole party. The Arcanist heals everyone when casting. Between bosses everyone recovers 35% health.</p><p>Expeditions use separate health and grant no XP. A defeat or timeout stops repeat. Switching activities ends this attempt and keeps prior rewards.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&page==='legacy')return modal('Legacy guide','<p>Claim faction ranks from your past hunts, gatherings and dungeon clears. Trusted opens a legendary quest for the matching hero. Sworn unlocks a mount.</p><p>Profession specializations unlock at level 30. Train them with level 20 or higher actions. Collect materials here or take coins automatically. Switch paths without losing progress.</p><p>Visit Account to collect ranks shared by every hero in this save.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&page==='classes')return modal('Class guide','<p>Single-target specialists strike one foe for extra damage. Area specialists open with a hit against every living enemy in a pack. Their special replaces the first basic attack after each cooldown.</p><p>Choose Solo or Pack ×3 in combat. Each surviving enemy attacks on the same beat. You earn rewards per kill and heal after the whole pack falls.</p><p>Only the active hero earns Combat XP. Rangers use bows, Vanguards use melee weapons and Arcanists use staves. Your class passive is always active. See Equipment for the current bonus. Each hero keeps their equipment. Change heroes after pausing to leave the current encounter.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&(page==='inventory'||page==='equipment'))return modal('Equipment guide','<p>Each hero needs their own Combat level to equip gear. Weapons require a matching class. Any hero can wear armour. Check each piece for class bonuses.</p><p>World enemies roll for gear individually. Dungeons award one piece per completed run. Open Loot table in combat or the zone browser for exact odds. Uncommon through Epic gear from combat rolls 1–100% quality. Higher rolls add more critical chance and critical damage. At 95% or above the stack locks automatically. Perfect rolls have a gold border. Legendary items and existing gear retain fixed stats. Extra copies stack in your inventory. Equip takes the highest roll and sales take the lowest first. Select any slot to see its source or equip a matching item. Swapping puts the old item back in your inventory.</p><p>Strength adds 1 damage per point for Vanguards. Arcanists use Intelligence for damage and critical chance, plus 1 damage per Spell Power. Before class passives, each point of Agility gives Rangers and Vanguards 1 damage and 0.5 percentage points of critical chance, up to 25 extra percentage points. Stamina grants 10 health per point. Armour reduces incoming damage by up to 75%.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='log')return openRecord('finds')
  if(name==='guide'&&lastSkill==='hunts')return modal('Combat guide','<p>Pick a zone to hunt automatically. Combat XP is full through a five-level lead. At 6, 11 and 16 levels ahead it falls to 60%, 30% and 10%. The comparison stops at Combat 60. Your class trains separately. Loot odds stay the same. The blue bars show when each fighter will attack. Base odds are 85% normal hit, 5% critical hit, 5% miss and 5% dodge. Critical hits start at double damage. Intelligence increases spell crit for Arcanists. Other classes use Agility.</p><p>Every kill gives a material and a chance at one piece of gear. Drop odds stay the same on every kill, online or offline. Loot history keeps your last 12 Rare or better drops. Base healing restores 2% of max HP every 5 seconds (up to 24 HP) and 4% after each pack, room or solo fight. Gear and talents can increase victory healing. Training another skill restores 15% every 5 seconds. Trail rations restore 12% of max HP with a 4-second cooldown. Without food, or with Auto off, a hero below 80% health rests between fights until healed. Auto cycles between 35%, 50%, 70% and Off. Food is used after a surviving hit, so a lethal attack can still kill you. Your specialization casts automatically when ready. Pack hunts have three attackers. A solo boss unlocks at the top of each zone’s level range. Boss fights repeat automatically and your pack preference returns on normal hunts. Danger labels sample one minute without food. Stronger foes deal extra damage above your Combat level. Defeat stops combat, restores full health and resets the current encounter or dungeon. Completed rewards stay yours, including offline. Select Change zone to preview new enemies. Each hunt unlocks at the enemy’s Combat level and stays open. Damage numbers show the full hit. DPS counts only health removed over the active hunt, including respawns. Changing activities clears the combat log.</p><p>Pause to keep your current progress. Starting a different activity resets the timer. The bottom bar estimates hourly rewards at your current level.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide') return modal('Adventuring guide','<p>At Adventuring 10, enter Hollowdeep Mine below the routes. At Adventuring 20, enter The Sunken Belfry in Blackreed Fen. Each pack has three enemies. Defeat the solo boss for a chest and Combat XP. Pausing keeps the room. Switching activities ends the run.</p><p>Start a route to repeat it automatically. Pause keeps your progress. Changing routes starts a new timer.</p><p>Scouting earns XP faster. Deliveries earn more coin. Switch to Per hour to compare the rewards for uninterrupted training.</p><p>Choose your offline time limit in Settings. Open Journal to see your completed routes and level milestones.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='reload') return location.reload()
  if(name==='export') return exportBox(encodeSave(state))
  if(name==='import') return importBox()
  if(name==='reset') return resetBox()
  if(name==='copy'){
    el('code').select()
    const value=el('code').value
    try { await navigator.clipboard.writeText(value);el('dialog').close();toast('Save copied') }
    catch { el('code').select();el('dialog').querySelector('p').textContent='Press Ctrl+C or use Copy to save the selected code.' }
  }
  if(name==='apply' || name==='erase'){
    let next
    if(name==='apply') {
      try {next=decodeSave(el('code').value,data)}
      catch(err) {el('issue').textContent=err.message;return}
    } else {
      if(el('confirm').value!=='RESET'){el('issue').textContent='Type RESET exactly to confirm.';return}
      next=fresh(data)
    }
    el('dialog').close()
    undoEdit=null
    load(next)
    toast(name==='apply'?'Save imported':'Progress reset')
  }
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b) return
  if(b.hasAttribute('data-close')) return b.closest('dialog').close()
  if(b.dataset.expedition){
    if(el('dialog').open)el('dialog').close()
    if(!state.raids.active)raidCommand(state,data,'select',b.dataset.expedition)
    return go('raids')
  }
  if(state.raids.active&&b.id==='follow')return go('raids')
  if(state.raids.active&&b.id==='pause'){
    step()
    if(!blocked&&state.raids.active)game.pause()
    return
  }
  if((page==='raids'&&b.dataset.raid!==undefined)||(page==='legacy'&&b.dataset.legacy!==undefined)){
    step()
    if(blocked)return
    const message=(page==='raids'?raidsClick:legacyClick)(b,state,data)
    if(message)toast(message)
    save();render()
    return
  }
  if(b.dataset.train){
    step()
    if(blocked)return
    const {role,train,path}=b.dataset,first=!state.role
    if(!first&&page!=='city'&&!(page==='classes'&&train==='use'))return
    if(!game.train(role,train,path))return toast('Check the training requirements or pause combat.')
    toast(data.classes[role].name+' · '+({learn:'Hero recruited',use:'Hero active',lesson:'Technique trained',start:'Trial accepted',finish:'Specialization earned',switch:'Specialization equipped',abandon:'Trial abandoned'})[train])
    if(first){selectMap(false);go('hunts')}
    return
  }
  if(b.dataset.size){
    step()
    if(blocked)return
    if(!state.role)return go('classes')
    game.specialize(state.role,state.job,Number(b.dataset.size))
    return
  }
  if(b.id==='follow'&&!state.active)return openFinder(state,data)
  if(b.id==='follow'&&data.actions[state.active]?.region){
    selectMap(true,data.actions[state.active].region,'work')
    return go('hunts')
  }
  if(b.id==='follow'){
    selectMap(false)
    return go(data.tools[data.actions[state.active]?.skill]?data.actions[state.active].skill:state.active&&!data.actions[state.active].foe?'home':'hunts')
  }
  if(b.dataset.pane){document.body.dataset.battlePane=b.dataset.pane;return}
  if(b.id==='zones'||b.id==='quickMap'||b.dataset.world){selectMap(true,data.actions[state.active]?.region);return go('hunts')}
  if(b.id==='eachRate'||b.id==='hourRate'){
    hourly=b.id==='hourRate'
    el('eachRate').setAttribute('aria-pressed',String(!hourly))
    el('hourRate').setAttribute('aria-pressed',String(hourly))
    render()
    return
  }
  if(b.id==='menu') return menu(true)
  if(b.id==='shade') return menu(false)
  if(b.dataset.localStory){selectMap(true,b.dataset.localStory);return go('hunts')}
  if(b.dataset.findGame){menu(false);return openFinder(state,data)}
  if(b.dataset.page||b.dataset.resource||b.dataset.areaKey||b.dataset.huntsKey){
    if(el('dialog').open)el('dialog').close()
    if(b.dataset.areaKey||b.dataset.huntsKey){
      selectMap(true,b.dataset.areaKey||b.dataset.huntsKey,b.dataset.huntsKey?'hunts':b.dataset.gatherSite?'work':'town')
      return go('hunts')
    }
  }
  if(b.dataset.page){
    if(b.dataset.page==='dungeons'&&b.dataset.mode)selectDifficulty(b.dataset.mode)
    if(b.dataset.page==='hall')hallWing=b.dataset.wing||'orders'
    if(b.dataset.page==='hall'&&data.tools[b.dataset.tradeskill])hallSkill=b.dataset.tradeskill
    if(b.dataset.page==='guild')discipline=b.dataset.discipline||(data.tools[page]?page:discipline)
    if(b.dataset.prof)toolKey=b.dataset.prof
    if(b.dataset.page==='hunts')selectMap(false)
    return go(b.dataset.page,b.dataset.stall)
  }
  step()
  if(blocked && b.dataset.command!=='reload' && b.dataset.command!=='export') return
  if(page==='hall'&&b.dataset.followPet){
    const key=b.dataset.followPet
    if(key!=='none'&&!state.town.pets.includes(key))return
    state.town.follower=key==='none'?null:key
    save()
    render()
    return
  }
  if(page==='hall'&&b.dataset.review)return reviewProject(state,data,b.dataset.review)
  if(page==='hall'&&b.dataset.purchaseProject){
    el('dialog').close()
    const ok=purchaseProject(state,data,b.dataset.purchaseProject)
    if(ok)save()
    render()
    return toast(ok?'Purchase complete':'Purchase unavailable')
  }
  if(page==='hall'&&b.dataset.deliver){
    const ok=deliverOrder(state,data,b.dataset.deliver,Number(b.dataset.serial))
    if(ok)save()
    render()
    return toast(ok?'Order delivered · '+data.items[b.dataset.deliver].name:'Order unavailable')
  }
  if(b.dataset.edit||b.dataset.adminTab||b.dataset.turn||b.dataset.qty)return adminCommand(b.dataset)
  if(b.dataset.improve&&page==='workshop'){
    const k=b.dataset.improve
    if(game.upgradeTool(k,Number(b.dataset.rank),Number(b.dataset.stage)))toast(state.trials[k]?'Trial complete':data.tools[k].type+' equipped')
    return
  }
  if(b.dataset.pace)return openRecord('rates')
  if(b.dataset.recordSkill){recordSkill=b.dataset.recordSkill;return render()}
  if(b.dataset.orders)menu(false)
  if(toolClick(b,state,data,game,()=>{save();render()}))return
  if(b.dataset.bench){
    if(el('dialog').open)el('dialog').close()
    const id=b.dataset.bench
    return data.actions[id]?go(data.actions[id].skill,undefined,id):go(id)
  }
  if(b.dataset.flask&&state.role){
    const id=b.dataset.flask
    if(id!=='off'&&(!data.items[id]?.potion||!state.items[id]))return
    const slot=state.flasks[state.role]??={selected:null,active:null,remaining:0}
    slot.selected=id==='off'?null:id
    el('dialog').close()
    save();render();toast(slot.selected?'Auto-use · '+data.items[id].name:'Potion auto-use off')
    return
  }
  if(page==='hunts'&&data.provinces[b.dataset.counter]?.market){
    const {counter,side}=b.dataset
    tradeClick(b.dataset,state,data,game,counter,side)
    selectMap(true,counter,side)
    return render()
  }
  if(b.dataset.regionTab){
    selectMap(true,b.dataset.area,b.dataset.regionTab)
    return render()
  }
  if(b.dataset.resource){
    const id=b.dataset.resource,skill=data.actions[id].skill
    go(skill,undefined,id)
    if(skill==='mining')selectVein(id)
    if(skill==='smithing'||skill==='jewels')selectPattern(id)
    return render()
  }
  if(b.dataset.local){
    const id=b.dataset.local,q=data.quests[id]
    if(q.local&&questAction(state,data,id,b.dataset.verb)){
      selectMap(true,q.local)
      save();render()
      toast(b.dataset.verb==='claim'?q.title+' · +20 reputation':'Accepted · '+q.title)
    }
    return
  }
  if(b.dataset.inspect!==undefined){
    const key=b.dataset.area
    if(investigate(state,data,key,Number(b.dataset.inspect))){
      save();render();toast('Hidden landmark · +20 reputation')
    }else toast('No trace here. Read the clue again.')
    return
  }
  if(b.dataset.wearTitle!==undefined){
    if(wearTitle(state,data,b.dataset.wearTitle)&&save())render()
    return
  }
  if(b.dataset.folio){
    folioView=[b.dataset.folio,b.dataset.missing==='1',b.dataset.group,Number(b.dataset.num||0)]
    return openRecord('awards')
  }
  if(forgeClick(b,state,data,game))return
  if(runeClick(b,state,data,game))return
  if(b.dataset.spares){
    const body=sparePrompt(state,data,b.dataset.spares)
    if(body)modal('Sell duplicates',body)
    return
  }
  if(b.dataset.sellSpares){
    const id=b.dataset.sellSpares,n=Number(b.dataset.count)
    const ok=state.items[id]>n&&game.trade('forge',id,'sell',n)
    el('dialog').close()
    toast(ok?'Sold extras · Best copy kept':'Stack changed or protected')
    return
  }
  if(b.dataset.best){
    pendingOutfit=outfitPreview(state,data,b.dataset.best)
    return
  }
  if(b.dataset.applyBest){
    const mode=b.dataset.applyBest
    if(game.manage('outfit',mode,pendingOutfit)){
      el('dialog').close()
      toast('Equipment updated')
    }else pendingOutfit=outfitPreview(state,data,mode)
    return
  }
  if(b.dataset.respec!==undefined)return modal('Reset talents?', '<p>Spend 5 silver to refund all points on your active path? Mastery and other builds stay intact.</p><div class="buttons"><button data-close>Cancel</button><button data-talent="-1">Reset talents</button></div>')
  if(b.dataset.talent!==undefined){
    const i=Number(b.dataset.talent)
    if(i===-1)el('dialog').close()
    if(page==='mastery')toast(game.manage('talent',i)?(i===-1?'Talent points refunded':'Talent improved'):'Check your points and pause combat.')
    return
  }
  if(b.dataset.buyBag!==undefined&&page==='city'){
    toast(game.manage('bag',Number(b.dataset.buyBag))?'Bag equipped · Inventory expanded':'Check your balance.')
    return
  }
  if(b.dataset.collect&&page==='inventory'){
    toast(game.manage('collect',b.dataset.collect)?'Stack collected':'Free an inventory slot first.')
    return
  }
  if(b.dataset.pauseTraining!==undefined)return game.pause()
  if(b.dataset.dish){openKitchen(state,data,b.dataset.dish);return render()}
  if(b.dataset.food){
    const id=b.dataset.food
    if(id==='ration'||(data.items[id]?.heal&&state.items[id])){
      state.food=id
      if(el('dialog').open)el('dialog').close()
      save();render();toast('Equipped · '+data.items[id].name)
    }
    return
  }
  if(b.dataset.shoal){openFishing(state,data,b.dataset.shoal);return render()}
  if(b.dataset.packFish){
    const amount=packFish(state,data,b.dataset.packFish)
    if(amount){save();render();toast('Trail rations +'+amount)}
    return
  }
  if(b.dataset.sealZone){
    const key=b.dataset.sealZone
    if(page==='hunts'&&claimRegion(state,data,key)){
      save()
      selectMap(true,key)
      render()
      toast(data.zones[key].name+' · Seal earned!')
    }
    return
  }
  if(b.dataset.objective){
    const target=data.quests[b.dataset.objective].actions[0]
    if(data.actions[target].foe){
      const ids=data.quests[b.dataset.objective].actions
      const here=ids.find(k=>data.actions[k].zone===state.zone)
      selectMap(true,data.actions[here||target].zone,'hunts')
      return go('hunts')
    }
    go('mining')
    selectVein(target)
    return render()
  }
  if(b.dataset.quest){
    const {quest,verb}=b.dataset
    if(page==='city'&&questAction(state,data,quest,verb)){
      const q=data.quests[quest]
      save()
      go('city',b.dataset.board?'quests':q.vendor)
      toast((verb==='accept'?'Quest accepted · ':'Reward collected · ')+q.title)
    }
    return
  }
  if(b.id==='eat')return game.eat()
  if(b.id==='autoEat'){
    const choices=balance.eatAt
    state.autoEat=choices[(choices.indexOf(state.autoEat)+1)%choices.length]
    save()
    render()
    return
  }
  if(b.dataset.pattern){selectPattern(b.dataset.pattern);render();return}
  if(b.dataset.vein){selectVein(b.dataset.vein);render();return}
  if(b.dataset.upgrade){if(game.upgradePick(Number(b.dataset.upgrade)))toast('Pickaxe upgraded and equipped');return}
  if(page==='hunts'&&b.dataset.slot){
    inventoryClick(b,game)
    go('equipment')
    setSheet(true)
    return clearSheet()
  }
  if(page==='city'&&cityClick(b,state,data,game)){
    if(b.dataset.stall)shop=b.dataset.stall
    return
  }
  if(page==='inventory'&&(b.dataset.trade||b.dataset.acceptTrade)){
    const item=data.items[b.dataset.trade||b.dataset.acceptTrade]
    tradeClick(b.dataset,state,data,game,item.slot?'forge':'goods','sell')
    return render()
  }
  if(page==='equipment'||page==='inventory'){
    const result=inventoryClick(b,game)
    if(result){
      if(typeof result==='string')toast(result)
      else{
        render()
        if(b.dataset.item||b.dataset.slot)clearSheet()
      }
      return
    }
  }
  if(b.dataset.command){menu(false);return command(b.dataset.command)}
  if(b.id==='saveNow'){menu(false);return save(true)}
  if(page==='dungeons'){
    const {quarter,inspectMark,redeem}=b.dataset
    if(quarter)return quartermaster(state,data,quarter)
    const item=data.items[inspectMark||redeem]
    if(item?.markSource){
      if(inspectMark)return quartermaster(state,data,item.role,inspectMark)
      if(game.manage('redeem',redeem))toast(item.name+(state.overflow[redeem]?' · In overflow':' · In inventory'))
      return quartermaster(state,data,item.role)
    }
  }
  if(b.dataset.book){gearSets=b.dataset.book==='sets';return openRecord('armory')}
  if(b.dataset.forecast)return showForecast(state,data,b.dataset.forecast)
  if(b.dataset.difficulty){selectDifficulty(b.dataset.difficulty);render();return}
  if(b.dataset.loot)return lootTable(data,b.dataset.loot,state,b.dataset.codex)
  if(b.dataset.preview){selectMap(true,b.dataset.preview);return page==='hunts'?render():go('hunts')}
  if(b.id==='map'){selectMap(true);render();window.scrollTo(0,0);return}
  if(b.id==='returnFight'){selectMap(false);render();window.scrollTo(0,0);return}
  if(b.dataset.hunt){
    if(!state.role)return go('classes')
    selectMap(false)
    if(b.dataset.hunt===state.active && state.running) render()
    else if(game.choose(b.dataset.hunt)===false)return
    if(page!=='hunts')go('hunts')
    window.scrollTo(0,0)
    return
  }
  if((b.id==='fightToggle'&&data.actions[state.target]?.foe?.rare||b.id==='pause'&&data.actions[state.active]?.foe?.rare)&&state.tracks[state.zone]!==-1){
    selectMap(true,state.zone,'work')
    return go('hunts')
  }
  if(b.id==='fightToggle') return !state.role&&!state.running?go('classes'):toggleAction(state.target)
  if(b.id==='pause') return toggleAction(state.active)
  if(b.dataset.route) return toggleAction(b.dataset.route)
})
document.addEventListener('keydown',e=>{
  if(el('dialog').open){
    if(e.target?.id==='findGame'&&e.key==='Enter'){
      e.preventDefault()
      el('findList').querySelector('button')?.click()
    }
    return
  }
  if(e.key==='F8'&&!e.repeat){
    e.preventDefault();step()
    if(!blocked){menu(false);adminCommand()}
    return
  }
  if((e.key==='/'||(e.ctrlKey||e.metaKey)&&e.key?.toLowerCase()==='k')&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)){
    e.preventDefault();menu(false);return openFinder(state,data)
  }
  if(e.key==='Escape'){
    if(el('rail').classList.contains('open'))menu(false)
    else if(closeSheet())return
    else if(['raids','legacy','journey'].includes(page)||page==='hall'||page==='guild'||page==='dungeons'||page==='city'||page==='classes'||page==='journal'||page==='settings'||page==='equipment'||page==='inventory')go('back')
    else if(page==='hunts'&&state.zone){selectMap(false);render()}
  }
  if(e.code==='Space' && !e.repeat && page==='hunts' && state.zone && el('fightToggle') && e.target===document.body && !blocked){
    e.preventDefault()
    step()
    if(!blocked)toggleAction(state.target)
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='edSearch')return adminSearch(state,data,e.target.value)
  if(e.target.id==='findGame')return finderResults(state,data,e.target.value)
  if(e.target.id==='dbg-search')return debugFilter(state,data,e.target.value)
  if(e.target.id==='searchBag'||e.target.id==='orderBag'){
    inventoryFilter(e.target)
    drawInventory(state,data)
  }
})
document.addEventListener('change',e=>{
  orderSelect(e.target,state,data)
  const field=e.target.dataset.option
  if(!field || blocked) return
  step()
  const kind=typeof state.options[field]
  state.options[field]=kind==='boolean'?e.target.checked:kind==='number'?Number(e.target.value):e.target.value
  save()
  render()
})
document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake())
window.addEventListener('pagehide',suspend)
window.addEventListener('pageshow',wake)

for(const type of ['pointerdown','pointerup','pointercancel'])document.addEventListener(type,()=>{held=type==='pointerdown'?Date.now():0},true)
for(const node of document.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon)
el('nav').innerHTML=navigation(data)
el('routes').innerHTML=routeCards(data)
el('skill').textContent=Object.values(data.skills)[0].name
try {rawSave=localStorage.getItem(saveKey)} catch { /* Leave export available. */ }
let initial
try {initial=rawSave===null?fresh(data):restore(rawSave,data)}
catch {
  // Avoid overwriting an unreadable save, even during automatic saves.
  blocked=true
  initial=fresh(data)
}
load(initial)
if(blocked) {
  el('saved').textContent='Original save preserved'
  modal('Unreadable save','<p>Your stored save could not be opened. Copy the original text below for recovery, or clear this game’s data to start fresh.</p><textarea id="recovery" readonly aria-label="Original data"></textarea><button class="danger wide" id="discard">Reset damaged save</button>')
  el('recovery').value=rawSave
  el('discard').onclick=()=>{
    if(confirm('Permanently remove this unreadable save?')){
      localStorage.removeItem(SAVE_KEY)
      location.reload()
    }
  }
}
requestAnimationFrame(frame)
