// Private Bellvault fixture only. Keep the original trial in a separate recovery slot.
import {SAVE_KEY} from './trial-save.js'
import {restore} from './core/save.js'
import {classCurve,combatCurve,routeCurve,masteryGoal,balance} from './core/formulas.js'
import {createGame} from './core/game.js'
import {createBus} from './core/events.js'
import {canRoll,returnGrade} from './systems/quality.js'
import {newHunt} from './systems/combat.js'
import {storeItem} from './systems/bags.js'
import {catchUp} from './systems/offline.js'

const outfit={
  head:'ashcrown',shoulders:'bones',chest:'court_vanguard_chest',hands:'fengrasp',
  legs:'adamant4',feet:'court_vanguard_feet',back:'starveil',neck:'umbraHeart',
  ring1:'heroic_court_ring',ring2:'heroic_court_ring',trinket1:'eclipse',
  trinket2:'zenithCrown',main:'court_vanguard',off:'pyreguard'
}
export function maxVanguard(storage,d,now=Date.now()){
  const key=SAVE_KEY+'.beforeMaxVanguard'
  if(SAVE_KEY!=='ithra.bellvault.playtest60')throw Error('Requires the Bellvault test slot.')
  const raw=storage.getItem(SAVE_KEY)
  if(storage.getItem(key))return false
  const s=restore(raw,d)
  const g=createGame(s,d,createBus())
  catchUp(s,now,g.advance)
  s.raids.active=null
  Object.assign(s,{running:false,scheduled:false,active:null,target:null,zone:null,elapsed:0,remainder:0,defeat:null})
  const wallet=s.copper
  if(s.role!=='vanguard'){
    s.copper=Math.max(wallet,d.training.fee)
    if(!g.train('vanguard',s.training.vanguard?'use':'learn'))throw Error('Vanguard unavailable')
    s.copper=wallet
  }
  Object.assign(s,{hunt:newHunt(),job:'reaver',size:3,power:0,fed:0,autoEat:70,food:'meal_stars'})
  s.options.virtual=false
  s.xp.adventuring=Math.max(s.xp.adventuring,combatCurve[d.skills.adventuring.cap])
  s.xp.wayfinding=Math.max(s.xp.wayfinding,routeCurve[d.skills.wayfinding.cap])
  const jobs=Object.keys(d.classes.vanguard.jobs)
  Object.assign(s.training.vanguard,{xp:classCurve[d.training.cap],rank:d.training.lessons.length,
    trial:null,progress:0,known:jobs,selected:s.job})
  for(const id of jobs){
    s.mastery[id]=masteryGoal(100)
    s.builds[id]=[3,3,2,0,3,0]
  }
  s.bindings.vanguard={main:'sigil_edge3',head:'sigil_eye3',hands:'sigil_star3',chest:'sigil_guard3',feet:'sigil_ward3'}
  s.bagTier=d.bags.tiers.length
  s.bagBase=Object.keys(d.items).length
  for(const [slot,id] of Object.entries(outfit)){
    const old=s.equipped[slot]
    if(old&&old!==id){
      returnGrade(s,'vanguard',slot,old)
      storeItem(s,d,old,1)
    }
    s.equipped[slot]=id
    s.found[id]=true
    if(canRoll(d.items[id]))(s.quality.worn.vanguard??={})[slot]=100
    else if(s.quality.worn.vanguard)delete s.quality.worn.vanguard[slot]
    if(!s.locked.includes(id))s.locked.push(id)
    s.tempering[id]={rank:10,finish:'keen'}
  }
  for(const [id,n] of [['meal_stars',20000],['flask_keepFury',500],['dawn',1]])
    storeItem(s,d,id,Math.max(0,n-s.items[id]-(s.overflow[id]||0)))
  s.tempering.dawn={rank:10,finish:'keen'}
  if(!s.locked.includes('dawn'))s.locked.push('dawn')
  s.flasks.vanguard={selected:'flask_keepFury',active:null,remaining:0}
  const engine=createGame(s,d,createBus())
  if(engine.choose('bellvault')===false)engine.choose('vale')
  s.running=false
  s.savedAt=now
  const updated=restore(JSON.stringify(s),d)
  if(storage.getItem(SAVE_KEY)!==raw)throw Error('Trial changed. Reload to try again.')
  storage.setItem(key,raw)
  try{storage.setItem(SAVE_KEY,JSON.stringify(updated))}
  catch(e){storage.removeItem(key);throw e}
  return true
}
