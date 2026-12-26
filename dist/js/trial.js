import {SAVE_KEY as sourceKey,restore,fresh} from './core/save.js?v=1ba74dbcc88a'
import {SAVE_KEY} from './trial-save.js'
import {createGame} from './core/game.js'
import {createBus} from './core/events.js'
import {newHunt} from './systems/combat.js'
import {adminDraft} from './systems/admin.js'
import {storeItem} from './systems/bags.js'
import {classCurve,combatCurve,routeCurve,masteryGoal} from './core/formulas.js'

export function prepare(raw,d){
  let s=raw?restore(raw,d):fresh(d)
  s.raids.active=null
  Object.assign(s,{active:null,target:null,zone:null,defeat:null,elapsed:0,remainder:0,running:false,scheduled:false,queue:[],hunt:newHunt(),fed:0,power:0})
  if(!s.role)createGame(s,d,createBus()).train('arcanist','learn')
  const role=s.role
  s.xp.adventuring=Math.max(s.xp.adventuring,combatCurve[40])
  s.xp.wayfinding=Math.max(s.xp.wayfinding,routeCurve[40])
  const hero=s.training[role]
  hero.xp=Math.max(hero.xp,classCurve[40])
  hero.rank=Math.max(hero.rank,4)
  const job=s.job||{arcanist:'storm',vanguard:'reaver',ranger:'volley'}[role]
  if(!s.job)s=adminDraft(s,d,'mastery',role+'.'+job,20).next
  s.mastery[job]=Math.max(s.mastery[job]||0,masteryGoal(20))
  s=adminDraft(s,d,'quest','nave3').next
  s.bagBase=Math.min(Object.keys(d.items).length,s.bagBase+20)
  const g=createGame(s,d,createBus())
  const outfit={head:role+'_head',chest:role+'_chest',hands:role+'_hands',feet:role+'_feet',
    shoulders:'warpauldrons',legs:'rootplate',back:'choirCloak',neck:'lensShard',ring1:'vesperRing',ring2:'ring_shoal',
    trinket1:{arcanist:'nightPrism',ranger:'glassEye',vanguard:'fallingStar'}[role],trinket2:'relic_nave',
    [role==='ranger'?'ranged':'main']:{ranger:'bellShadeBow',vanguard:'bellShadeSword',arcanist:'bellShadeStaff'}[role]}
  if(role==='vanguard')outfit.off='cavern'
  for(const [slot,id] of Object.entries(outfit)){
    if(s.equipped[slot]===id)continue
    if(!s.items[id])storeItem(s,d,id,1)
    if(!g.equip(slot,id))throw Error('Could not equip '+id)
  }
  for(const [id,n] of [['meal_smoke',500],['flask_fenGuard',20]])storeItem(s,d,id,Math.max(0,n-s.items[id]))
  s.food='meal_smoke'
  s.autoEat=70
  s.flasks[role]={selected:'flask_fenGuard',active:null,remaining:0}
  if(g.choose('bellvault')===false)throw Error('Dungeon locked')
  s.running=false
  s.savedAt=Date.now()
  return restore(JSON.stringify(s),d)
}
export function stage(storage,d){
  const existing=storage.getItem(SAVE_KEY)
  if(existing)return restore(existing,d)
  const s=prepare(storage.getItem(sourceKey),d)
  storage.setItem(SAVE_KEY,JSON.stringify(s))
  return s
}
