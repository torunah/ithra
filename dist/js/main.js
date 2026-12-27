import { raidCommand } from './systems/raids.js'
import { journeyPage, expeditionHud } from './ui/journey.js'
import { legacyPage,legacyClick } from './ui/legacy.js'
import { raidsPage,raidsClick } from './ui/raids.js'
import { forgeClick } from './ui/tempering.js'
import { showForecast } from './ui/forecast.js'
import { adminPanel,adminNavigate,adminNumber,adminSearch,adminOpen,placeAdmin,foldAdmin,dragAdmin,nudgeAdmin } from './ui/admin.js'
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
import { askKeep,backupStatus,checkKeep,clearBackups,downloadBackup,drawBackupNote,markBackup,openBackupNote,snoozeBackup } from './ui/backup.js'
import { isKeeper,setKeeper,readKey } from './ui/keeper.js'
import { debugPanel,debugEdit,debugFilter } from './ui/debug.js'
import { clearTimers,paintTimers } from './ui/timers.js'
import { balance } from './core/formulas.js'
import { openMine,drawMine,selectVein } from './ui/mining.js'
import { openCity,drawCity,cityClick,tradeClick } from './ui/city.js'
import { openTryOn } from './ui/tryOn.js'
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
import { navigation,updateSidebar,skillReport,markPlace,foldPlace,markAlerts,skillGroups } from './ui/sidebar.js'
import { drawStage,updateStage } from './ui/stage.js'
import { guideFor } from './ui/guides.js'
import { typeWindow } from './ui/monsterTypes.js'
import { beginnerPage,drawFirstSteps,hideSteps } from './ui/beginner.js'
import { skillsPage } from './ui/board.js'
import { selectFortTab,drawFort,reviewFort,showBuilding } from './ui/fort.js'
import { payFort,nextStage } from './systems/fort.js'
import { siegeStore,quartermaster,dungeonCards,foldRun,selectDifficulty } from './ui/dungeons.js'
import { patchNotes, journal, settings, exportBox, importBox, resetBox } from './ui/pages.js'

import { renderHunts, updateFight, selectMap, viewingMap } from './ui/hunts.js'

import { questAction,claimRegion,newlyReady } from './systems/quests.js'
import { questBadge,foldQuest } from './ui/quests.js'
import { openFishing,drawFishing } from './ui/fishing.js'
import { packFish } from './core/formulas.js'
import { openTimber,drawTimber } from './ui/timber.js'
import { openBench,drawBench,potionPicker } from './ui/apothecary.js'
import { openKitchen,drawKitchen,mealPicker } from './ui/cooking.js'
import { startClickFx } from './ui/clickFx.js'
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
// Lists inside a page keep their place when the page is redrawn.
const scrolledLists=new Set()
document.addEventListener('scroll',e=>{
  const node=e.target
  if(!node.closest?.('main'))return
  if(node.scrollTop||node.scrollLeft)scrolledLists.add(node)
  else scrolledLists.delete(node)
},{capture:true,passive:true})
function listRoute(node){
  const route=[]
  for(;node.parentElement&&node.tagName!=='MAIN';node=node.parentElement)route.unshift([...node.parentElement.children].indexOf(node))
  return route
}
let drawnPage=''
function render(){
  const offset=window.scrollY||0,same=drawnPage===page
  drawnPage=page
  const held=[...scrolledLists].filter(n=>n.isConnected).map(n=>({n,route:listRoute(n),top:n.scrollTop,left:n.scrollLeft}))
  drawAll()
  scrolledLists.clear()
  for(const {n,route,top,left} of held){
    const node=n.isConnected?n:route.reduce((at,i)=>at?.children[i],document.querySelector('main'))
    if(!node||node.className!==n.className)continue
    if(node!==n){node.scrollTop=top;node.scrollLeft=left}
    scrolledLists.add(node)
  }
  holdOffset(same?offset:0)
}
// A page that gets shorter must not slide under the reader.
function holdOffset(offset){
  const section=Object.hasOwn(recordPages,page)?el('records'):el(page)
  if(!section?.style)return
  if(section.style.minHeight)section.style.minHeight=''
  if(!offset||!document.documentElement?.scrollHeight)return
  const short=offset+window.innerHeight-document.documentElement.scrollHeight
  if(short>0)section.style.minHeight=Math.ceil(section.getBoundingClientRect().height+short)+'px'
  if(window.scrollY!==offset)window.scrollTo(0,offset)
}
function drawAll() {
  checkHonours()
  clearTimers()
  if(page==='raids')drawExpedition()
  if(page==='legacy')el(page).innerHTML=legacyPage(state,data)
  if(page==='journey')el(page).innerHTML=journeyPage(state,data)
  if(page==='fort')drawFort(state,data)
  if(page==='hall')drawHall(state,data,hallSkill,hallWing)
  if(page==='guild')guildPage(state,data,discipline)
  if(page==='workshop')drawTools(state,data,toolKey)
  if(page==='mastery')talentPage(state,data)
  if(page==='classes')classPicker(state,data)
  updateSidebar(state,data)
  drawFirstSteps(state,data)
  drawBackupNote(SAVE_KEY)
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
  // The bar above already shows this skill's progress.
  document.body.dataset.sameSkill=page===trainingSkill()?'yes':'no'
  showAdventure(state,data,historyRows,hourly)
  renderHunts(state,data,page==='hunts')
  drawStage(state,data)
  markPlace(page,{map:viewingMap(state),stall:shop,wing:hallWing})
  markAlerts(state,data)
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
  const from=page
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
  for(const key of ['skills','home','settings','journal','hunts','inventory','equipment','classes','mastery','city',...Object.keys(data.tools),'dungeons','fort','workshop','guild','hall','legacy','raids','journey']) el(key).hidden=key!==page
  el('records').hidden=!Object.hasOwn(recordPages,page)
  if(page==='city'){
    shop=stall||Object.keys(data.city.vendors)[0]
    openCity(data,shop)
  }
  if(page==='settings') settings(state,backupStatus(SAVE_KEY))
  if(page!==from)scrolledLists.clear()
  render()
  // Picking something on the open page keeps the reader where they are.
  if(page!==from||!selection)window.scrollTo(0,0)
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
    if(manual) toast('Storage unavailable. Use Settings → Back up save.')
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
  else if(data.actions[state.active]?.fort)go('fort')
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
    }else{
      updateStage(state,data)
      if(second){
        expeditionHud(state,data)
        if(page==='raids')drawExpedition()
      }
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
    if(result.built)toast(result.built.name+' · Level '+result.built.rank+' finished',4)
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
  const unlocked=Object.values(data.actions).filter(a=>a.siege?false:a.rooms?a.gate===skill&&a.required===rank:a.skill===skill&&(a.foe?.level??a.level)===rank)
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
  if(!isKeeper())return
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
      if(adminOpen())adminCommand()
      else if(!testing && !blocked && !el('dialog').open)panel()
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
  if(!isKeeper())return
  const key=saveKey+'.beforeEdit'
  try{
    let backup=localStorage.getItem(key)
    const panel=(message,confirm=false)=>adminPanel(state,data,saveKey===testKey,!!localStorage.getItem(testKey),adminUndo.length,!!backup,message,confirm)
    if(!b.edit){
      if(adminNavigate(b))return
      panel()
      if(b.adminTab||b.turn||b.adminRole||b.adminPart)el('edScroll').scrollTop=0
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
    // Stay where the player is looking, or show the fort when it changes.
    if(b.edit.startsWith('fort')&&!el('dialog').open){selectFortTab('build');go('fort')}
    else{
      const top=window.scrollY
      go(page)
      window.scrollTo(0,top)
    }
    panel(message)
  }catch(err){
    const status=el('edMessage')
    if(status)status.textContent=err.message
    else toast('Admin unavailable · '+err.message)
  }
}
function unlockTools(){
  if(!readKey())return
  toast('Admin panel unlocked on this browser')
  showTools()
}
function showTools(){
  if(page==='settings')settings(state,backupStatus(SAVE_KEY))
  render()
}
// Leave the test copy first, so the main save is the one that stays open.
function lockTools(){
  if(saveKey===testKey)debugCommand('debug-exit')
  if(saveKey===testKey)return
  if(adminOpen())el('adminBox').close()
  setKeeper(false)
  toast('Admin panel hidden on this browser')
  showTools()
}
// A test copy is not the player's character, so it never counts as a backup.
function backedUp(message){
  if(saveKey===SAVE_KEY)markBackup(SAVE_KEY)
  toast(message)
  showTools()
}
async function command(name) {
  if(name==='lockTools')return lockTools()
  if(name==='admin')return adminCommand()
  if(name==='hideSteps'||name==='showSteps'){
    hideSteps(name==='hideSteps')
    return render()
  }
  if(name==='stats'||name==='unlocks')return openRecord(name)
  if(name==='provisions')return go('city','goods')
  if(name.startsWith('debug'))return debugCommand(name)
  if(name==="patches")return patchNotes(data)
  if(name==='guide')return modal(...guideFor(page,lastSkill))
  if(name==='potions')return potionPicker(state,data)
  if(name==='meals')return mealPicker(state,data)
  if(name==='log')return openRecord('finds')
  if(name==='reload') return location.reload()
  if(name==='backupLater'){snoozeBackup(SAVE_KEY);return render()}
  if(name==='export'){askKeep(true);return exportBox(encodeSave(state))}
  if(name==='download'){
    try{downloadBackup(el('code').value)}
    catch{return toast('Download unavailable. Use Copy code instead.')}
    el('dialog').close()
    return backedUp('Backup file saved')
  }
  if(name==='import') return importBox()
  if(name==='reset') return resetBox()
  if(name==='copy'){
    el('code').select()
    const value=el('code').value
    try { await navigator.clipboard.writeText(value);el('dialog').close();backedUp('Save copied') }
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
    if(saveKey===SAVE_KEY)name==='apply'?markBackup(SAVE_KEY):clearBackups(SAVE_KEY)
    toast(name==='apply'?'Save imported':'Progress reset')
    render()
  }
}
startClickFx()
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b) return
  // Browsers take this request more seriously after the player has done something.
  if(state.role)askKeep()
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
  if(b.id==='follow'&&data.actions[state.active]?.fort)return go('fort')
  if(b.id==='follow'){
    selectMap(false)
    return go(data.tools[data.actions[state.active]?.skill]?data.actions[state.active].skill:state.active&&!data.actions[state.active].foe?'home':'hunts')
  }
  if(b.dataset.pane){document.body.dataset.battlePane=b.dataset.pane;return}
  if(b.dataset.foldPlace&&foldPlace(b.dataset.foldPlace))return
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
  if(b.dataset.adminFold)return foldAdmin()
  if(b.dataset.runFold)return foldRun(b)
  if(b.dataset.questFold)return foldQuest(b)
  if(b.dataset.monsterType)return typeWindow(data,b.dataset.monsterType)
  if(b.dataset.edit||b.dataset.adminTab||b.dataset.adminRole||b.dataset.adminPart||b.dataset.turn||b.dataset.qty)return adminCommand(b.dataset)
  if(b.dataset.fortTab){
    selectFortTab(b.dataset.fortTab)
    if(el('dialog').open)el('dialog').close()
    return page==='fort'?render():go('fort')
  }
  if(b.dataset.try)return openTryOn(state,data,b.dataset.try)
  if(b.dataset.siegeStore)return siegeStore(state,data,b.dataset.siegeStore)
  if(b.dataset.fortView){
    selectFortTab('build')
    render()
    return showBuilding(b.dataset.fortView)
  }
  if(b.dataset.fortReview)return reviewFort(state,data,b.dataset.fortReview)
  if(b.dataset.fortPay){
    el('dialog').close()
    const key=b.dataset.fortPay,ok=payFort(state,data,key,Number(b.dataset.rank))
    if(ok)game.choose(nextStage(state,data,key).id)
    else render()
    return toast(ok?'Building started · '+data.fort.buildings[key].name:'Check your coin and supplies.')
  }
  if(b.dataset.fortWork)return toggleAction(b.dataset.fortWork)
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
    if(data.actions[target].siege){selectFortTab('battles');return go('fort')}
    if(data.actions[target].foe){
      const ids=data.quests[b.dataset.objective].actions
      const here=ids.find(k=>data.actions[k].zone===state.zone)
      selectMap(true,data.actions[here||target].zone,'hunts')
      return go('hunts')
    }
    if(data.actions[target].fort)return go('fort')
    if(data.actions[target].region){
      selectMap(true,data.actions[target].region,'work')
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
      const top=window.scrollY
      go('city',b.dataset.board?'quests':q.vendor)
      window.scrollTo(0,top)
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
  const offset=window.scrollY||0,top=b.dataset.mode&&b.getBoundingClientRect?.().top
  if(page==='city'&&cityClick(b,state,data,game)){
    if(b.dataset.stall)shop=b.dataset.stall
    holdOffset(offset)
    // Buy and Sell stay under the pointer while the stock changes.
    const twin=top&&el('city').querySelector('[data-mode="'+b.dataset.mode+'"]')
    if(twin)holdOffset(Math.max(0,offset+twin.getBoundingClientRect().top-top))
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
  if(page==='dungeons'||page==='fort'){
    const {quarter,inspectMark,redeem}=b.dataset
    if(quarter)return quartermaster(state,data,quarter)
    const item=data.items[inspectMark||redeem]
    if(item&&data.dungeons[item.markSource]?.siege){
      if(redeem&&game.manage('redeem',redeem))toast(item.name+(state.overflow[redeem]?' · In overflow':' · In inventory'))
      return siegeStore(state,data,item.markSource,inspectMark)
    }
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
  if(nudgeAdmin(e))return
  if(adminOpen()&&(e.key==='F8'&&!e.repeat||e.key==='Escape'&&e.target?.closest?.('#adminBox'))){
    e.preventDefault()
    return el('adminBox').close()
  }
  if(e.key==='F8'&&!e.repeat&&isKeeper()){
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
  if(e.target.id==='codeFile'){
    const file=e.target.files[0]
    if(!file)return
    if(file.size>2000000){el('issue').textContent='That file is too large to be an Ithra backup.';return}
    file.text().then(text=>{el('code').value=text.trim();el('issue').textContent=''},()=>{el('issue').textContent='That file could not be read.'})
    return
  }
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

for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(type,dragAdmin)
window.addEventListener('resize',placeAdmin)
window.addEventListener('hashchange',unlockTools)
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
unlockTools()
checkKeep()
if(!blocked){
  openBackupNote(state,SAVE_KEY)
  drawBackupNote(SAVE_KEY)
}
requestAnimationFrame(frame)
