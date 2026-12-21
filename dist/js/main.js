import { lootTable } from './ui/loot.js'
import { classPicker } from './ui/classes.js'
import { drawInventory,drawEquipment,resetInventory,inventoryClick,inventoryFilter } from './ui/inventory.js'
import { drawHud,lootLog } from './ui/hud.js'
import { createBus } from './core/events.js'
import { createGame } from './core/game.js'
import { SAVE_KEY, fresh, restore, encodeSave, decodeSave } from './core/save.js'
import { catchUp } from './systems/offline.js'
import { el, icon, toast, modal } from './ui/common.js'
import { routeCards, updateTimer, showAdventure, welcome } from './ui/adventure.js'
import { navigation, journal, settings, exportBox, importBox, resetBox } from './ui/pages.js'

import { renderHunts, updateFight, selectMap } from './ui/hunts.js'

const data=globalThis.IthraData
const bus=createBus()
let state,game,lastFrame,lastSave,hidden=false,recovering=false,blocked=false
let hourly=false,rawSave=null,historyRows=[],page='home',dirty=true

let lastSkill='hunts'
function render() {
  drawHud(state,data,lastSkill==='hunts'?'adventuring':'wayfinding')
  document.body.dataset.theme=state.options.theme
  showAdventure(state,data,historyRows,hourly)
  renderHunts(state,data,page==='hunts')
  if(page==='inventory') drawInventory(state,data)
  if(page==='equipment') drawEquipment(state,data)
  if(page==='journal') journal(state,data)
  dirty=false
}
function menu(open) {
  el('rail').classList.toggle('open',open)
  el('shade').hidden=!open
  el('menu').setAttribute('aria-expanded',String(open))
}
function go(next) {
  if(next==='back') next=lastSkill
  if(next==='home'||next==='hunts') lastSkill=next
  page=next
  document.body.dataset.page=page
  menu(false)
  for(const key of ['home','settings','journal','hunts','inventory','equipment','classes']) el(key).hidden=key!==page
  for(const b of document.querySelectorAll('nav button')) b.classList.toggle('active',b.dataset.page===page)
  if(page==='classes')classPicker(state,data)
  if(page==='settings') settings(state)
  render()
  window.scrollTo(0,0)
}
function save(manual=false) {
  if(blocked) return false
  lastSave=Date.now()
  try {
    const current=localStorage.getItem(SAVE_KEY)
    if(current!==rawSave) {
      blocked=true
      el('saved').textContent='Another tab changed this save'
      modal('Save changed','<p>Another window saved this game. Close duplicate tabs and reload to use the latest save. Writing is paused here.</p><button class="primary wide" data-command="reload">Reload</button>')
      return false
    }
    const payload=JSON.stringify(state)
    localStorage.setItem(SAVE_KEY,payload)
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
  recovering=false
  lastFrame=now
  hidden=false
  save()
  render()
  if(report && report.away>=1000 && !blocked) welcome(report,data)
}
function load(next) {
  resetInventory()
  state=next
  historyRows=[]
  game=createGame(state,data,bus)
  selectMap(false)
  go(state.active&&!data.actions[state.active].foe&&state.zone?'home':'hunts')
  if(!state.role)go('classes')
  resume(Date.now())
}
function step() {
  if(hidden || blocked) return
  const now=Date.now()
  // Treat long browser stalls (such as system sleep) like a closed tab.
  if(now-lastFrame>=60000) { resume(now); return }
  if(now>lastFrame) game.advance(now-lastFrame)
  state.savedAt=lastFrame=now
  if(dirty) render()
  else if(state.running){updateTimer(state,data);if(page==='hunts')updateFight(state,data)}
  if(now-lastSave>=state.options.autosave*1000) save()
}
function frame() {
  if(!hidden && !blocked && Date.now()-lastFrame>=50) step()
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
bus.on('reward',result=>{
  if(!recovering){
    const drops=Object.keys(result.items).filter(id=>data.items[id].rarity>=2).sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
    if(drops.length){
      const best=data.items[drops[0]]
      toast(data.rarities[best.rarity]+' drop · '+best.name+(result.items[drops[0]]>1?' ×'+result.items[drops[0]]:''),best.rarity)
    }
  }
  historyRows.unshift({...result,time:new Date().toLocaleTimeString([],{hour12:false})})
  historyRows.length=Math.min(30,historyRows.length)
  dirty=true
})
bus.on('level',({skill,rank})=>{ if(!recovering){
  const unlocked=Object.values(data.actions).find(a=>a.skill===skill&&a.foe?.level===rank)
  toast(data.skills[skill].name+' level '+rank+' reached!'+(unlocked?' New hunt · '+data.zones[unlocked.zone].name+' · '+unlocked.foe.name:''))
} })
bus.on('change',()=>{save();render()})

function toggleAction(id) {
  if(state.active===id && state.running) game.pause()
  else game.choose(id)
}
async function command(name) {
  if(name==='guide'&&page==='classes')return modal('Class guide','<p>Single-target specialists strike one foe for extra damage. Area specialists open with a hit against every living enemy in a pack. Their special replaces the first basic attack after each cooldown.</p><p>Choose Solo or Pack ×3 in combat. Each surviving enemy attacks on the same beat. You earn rewards per kill and heal after the whole pack falls.</p><p>All classes share equipment bonuses. Rangers use equipped bow speed and damage. Vanguards and Arcanists bring their own sword or staff.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide'&&(page==='inventory'||page==='equipment'))return modal('Equipment guide','<p>Each enemy rolls for gear when it falls. Open Loot table in combat or the zone browser for exact odds. Extra copies stack in your inventory. Select any slot to see its source or equip a matching item. Swapping puts the old item back in your inventory.</p><p>Each point of Agility adds 1 attack damage and 0.5 percentage points to critical chance. Stamina grants 10 health per point. Armour reduces incoming damage by up to 75%.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='log')return lootLog(historyRows,data,state.finds)
  if(name==='guide'&&lastSkill==='hunts')return modal('Adventuring guide','<p>Pick a zone to hunt automatically. The blue bars show when each fighter will attack. Base odds are 85% normal hit, 5% double damage, 5% miss and 5% dodge. Agility converts some hits into critical strikes.</p><p>Every kill gives a material and a chance at one piece of gear. Drop odds stay the same on every kill, online or offline. Loot history keeps your last 12 Rare or better drops. Health refills after the encounter. Your specialization casts automatically when ready. Pack hunts have three attackers. All hunts are safe for now. Health stops at 1 HP. Select Change zone to preview new enemies. Each hunt unlocks at the enemy’s Adventuring level and stays open. Damage numbers show the full hit. DPS counts only health removed over the active hunt, including respawns. Changing activities clears the combat log.</p><p>Pause to keep your current progress. Starting a different activity resets the timer. The bottom bar estimates hourly rewards at your current level.</p><button class="primary wide" data-close>Got it</button>')
  if(name==='guide') return modal('Wayfinding guide','<p>Start a route to repeat it automatically. Pause keeps your progress. Changing routes starts a new timer.</p><p>Scouting earns XP faster. Deliveries earn more coin. Switch to Per hour to compare the rewards for uninterrupted training.</p><p>Choose your offline time limit in Settings. Open Journal to see your completed routes and level milestones.</p><button class="primary wide" data-close>Got it</button>')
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
    load(next)
    toast(name==='apply'?'Save imported':'Progress reset')
  }
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b) return
  if(b.hasAttribute('data-close')) return b.closest('dialog').close()
  if(b.dataset.job||b.dataset.size){
    step()
    if(blocked)return
    if(b.dataset.size){
      if(!state.role)return go('classes')
      game.specialize(state.role,state.job,Number(b.dataset.size))
    }else{
      const role=b.dataset.role,job=b.dataset.job
      const size=role===state.role&&job===state.job?state.size:data.classes[role].jobs[job].targets
      game.specialize(role,job,size)
      selectMap(false)
      go('hunts')
    }
    return
  }
  if(b.id==='follow'){
    selectMap(false)
    return go(state.active&&!data.actions[state.active].foe?'home':'hunts')
  }
  if(b.id==='zones'){selectMap(true);return go('hunts')}
  if(b.id==='eachRate'||b.id==='hourRate'){
    hourly=b.id==='hourRate'
    el('eachRate').setAttribute('aria-pressed',String(!hourly))
    el('hourRate').setAttribute('aria-pressed',String(hourly))
    render()
    return
  }
  if(b.id==='menu') return menu(true)
  if(b.id==='shade') return menu(false)
  if(b.dataset.page){
    if(b.dataset.page==='hunts')selectMap(false)
    return go(b.dataset.page)
  }
  step()
  if(blocked && b.dataset.command!=='reload' && b.dataset.command!=='export') return
  if(page==='equipment'||page==='inventory'){
    const result=inventoryClick(b,game)
    if(result){
      if(typeof result==='string')toast(result)
      else render()
      return
    }
  }
  if(b.dataset.command){menu(false);return command(b.dataset.command)}
  if(b.id==='saveNow'||b.id==='saveMobile'){menu(false);return save(true)}
  if(b.dataset.loot)return lootTable(data,b.dataset.loot)
  if(b.dataset.preview){selectMap(true,b.dataset.preview);render();return}
  if(b.id==='map'){selectMap(true);render();window.scrollTo(0,0);return}
  if(b.id==='returnFight'){selectMap(false);render();window.scrollTo(0,0);return}
  if(b.dataset.hunt){
    if(!state.role)return go('classes')
    selectMap(false)
    if(b.dataset.hunt===state.active && state.running) render()
    else game.choose(b.dataset.hunt)
    window.scrollTo(0,0)
    return
  }
  if(b.id==='fightToggle') return !state.role&&!state.running?go('classes'):toggleAction(state.target)
  if(b.id==='pause') return toggleAction(state.active)
  if(b.dataset.route) return toggleAction(b.dataset.route)
})
document.addEventListener('keydown',e=>{
  if(el('dialog').open)return
  if(e.key==='Escape'){
    if(el('rail').classList.contains('open'))menu(false)
    else if(page==='classes'||page==='journal'||page==='settings'||page==='equipment'||page==='inventory')go('back')
    else if(page==='hunts'&&state.zone){selectMap(false);render()}
  }
  if(e.code==='Space' && !e.repeat && page==='hunts' && state.zone && el('fightToggle') && e.target===document.body && !blocked){
    e.preventDefault()
    step()
    if(!blocked)toggleAction(state.target)
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='searchBag'||e.target.id==='orderBag'){
    inventoryFilter(e.target)
    drawInventory(state,data)
  }
})
document.addEventListener('change',e=>{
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

for(const node of document.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon)
el('brandName').textContent=data.title
el('nav').innerHTML=navigation(data)
el('routes').innerHTML=routeCards(data)
el('zone').innerHTML=data.zone
el('skill').textContent=Object.values(data.skills)[0].name
try {rawSave=localStorage.getItem(SAVE_KEY)} catch { /* Leave export available. */ }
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
