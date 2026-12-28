import { freshFort,readFort } from '../systems/fort.js'
import { freshLegacy,readLegacy } from '../systems/legacy.js'
import { freshRaids,readRaids } from '../systems/raids.js'
import { earnedMarks } from './formulas.js'
import { earnTitles } from '../systems/achievements.js'
import { newQuality,readQuality,returnGrade } from '../systems/quality.js'
import { ownsItem,storeItem } from '../systems/bags.js'
import { newOrganizer,readOrganizer } from '../systems/organizer.js'
import { recoverLedger } from '../systems/collections.js'
import { regionProgress } from '../systems/quests.js'
import { veteran,validTraining } from '../systems/training.js'
import { newHunt,encounterSize,longestRest } from '../systems/combat.js'
import { typeRules,siegeOpen,earlierCurves,longRoadCurves,workPeriod,missingClear,gearLock,skillCurve, masteryGoal,validBuild,pointBudget,technique,curve,miningPeriod,balance,duration,fightStats,level,attributes,fits } from './formulas.js'

export const SAVE_KEY='ithra.wayfinding'
export const VERSION=49
const wildlifeBook=now=>({visits:{},pets:[],follower:null,wildSeed:(now^0xba78394e)>>>0})
const newTown=now=>({...wildlifeBook(now),built:[],charters:[],rep:{},deliveries:{}})
function emptyTable(source) {
  return Object.fromEntries(Object.keys(source).map(k=>[k,0]))
}
function emptySlots(data){
  return Object.fromEntries(Object.keys(data.slots).map(k=>[k,null]))
}
function startingItems(data){
  const items=emptyTable(data.items)
  for(const [id,item] of Object.entries(data.items)){
    if(item.starter&&!item.recruit)items[id]=1
    if(item.starting)items[id]=item.starting
  }
  return items
}
export function fresh(data,now=Date.now()) {
  return {version:VERSION,legacy:freshLegacy(),raids:freshRaids(),fort:freshFort(),tempering:{},titles:{},honours:{},bindings:{},quality:newQuality(now),town:newTown(now),tools:{},trials:{},flasks:{},spentMarks:{},...newOrganizer(),tracks:{},secrets:[],trackSeed:now>>>0,roomKills:{},found:Object.fromEntries(Object.keys(data.items).filter(id=>data.items[id].starter&&!data.items[id].recruit||data.items[id].starting).map(id=>[id,true])),seals:[],mastery:{},builds:{},bagTier:0,bagBase:data.bags.base,overflow:{},training:{},food:"ration",fed:0,power:0,cookRoll:now>>>0,fishRoll:(now^0xc342ad51)>>>0,quests:{},deaths:0,defeat:null,autoEat:50,pick:0,mineRoll:now>>>0,role:null,job:null,size:1,hunt:newHunt(),roll:now>>>0,lootRoll:(now^0xa5bc9387)>>>0,finds:[],zone:null,target:null,savedAt:now,active:null,running:false,elapsed:0,remainder:0,
    xp:emptyTable(data.skills),items:startingItems(data),equipped:emptySlots(data),counts:{...emptyTable(data.actions),...emptyTable(data.fort?.steps||{})},copper:0,
    options:{theme:'midnight',compact:true,autosave:balance.autosave,cap:balance.defaultCap,
      virtual:false,confirmSell:true}}
}
// v1 was the prototype save schema with a wallet rather than a copper field.
// Moves XP between two curves, keeping the level and the fraction toward the next.
function rebaseXP(value,from,next){
  number(value)
  let rank=1
  while(rank<120&&from[rank+1]<=value)rank++
  if(rank===120)return Math.min(balance.xpLimit,next[120]+value-from[120])
  // Multiply first, so an unchanged stretch of road converts to the same XP.
  return next[rank]+Math.floor((value-from[rank])*(next[rank+1]-next[rank])/(from[rank+1]-from[rank]))
}
const migrations={
  1: old=>({...old,version:2,copper:old.wallet,remainder:0}),
  2: old=>({...old,version:3,zone:null,xp:{adventuring:0,...old.xp}}),
  3: (old,data)=>({...old,version:4,equipped:emptySlots(data),items:{...startingItems(data),...old.items}}),
  4: (old,data)=>{
    const hunt=newHunt(),a=data.actions[old.active]
    let elapsed=old.elapsed
    if(a?.foe){
      const gear=attributes(old.equipped,data)
      const power=Math.min(12,6+Math.floor((level(old.xp.adventuring)-1)/2))+gear.agility
      guard(number(elapsed)<Math.ceil(a.foe.health/power)*1600 && elapsed%balance.tick===0)
      hunt.wounds=power*Math.floor(elapsed/1600)
      hunt.enemyClock=elapsed%a.foe.swing
      elapsed=Math.floor((elapsed%1600)*gear.weapon.swing/1600/balance.tick)*balance.tick
    }
    return {...old,version:5,hunt,elapsed,roll:old.savedAt>>>0}
  },
  5: old=>({...old,version:6,role:null,job:null,size:1,
    hunt:{...old.hunt,others:[],cooldown:0,log:(old.hunt?.log||[]).map(e=>({...e,kills:+e.kill,targets:1,special:false}))}}),
  6: old=>({...old,version:7,target:old.zone}),
  7: old=>({...old,version:8,lootRoll:(old.savedAt^0xa5bc9387)>>>0,finds:[]}),
  8: old=>({...old,version:9,pick:0,mineRoll:old.savedAt>>>0}),
  9: (old,data)=>{
    const next={...old,version:10}
    const boss=data.actions[old.target]?.foe
    if(boss?.boss && boss.level===6 && level(old.xp.adventuring)<6){
      if(old.active===old.target)Object.assign(next,{active:null,running:false,hunt:newHunt(),elapsed:0,remainder:0})
      next.zone=next.target=null
    }
    return next
  },
  10: old=>({...old,version:11,hunt:{...old.hunt,room:0}}),
  11: (old,data)=>{
    const hunt={...old.hunt}
    const room=data.dungeons[old.active]?.rooms?.[hunt.room]
    // Keep progress on the original enemy and honour already cleared rooms.
    if(room && !room.boss)hunt.others=Array(2).fill(hunt.respawn?(room.oldHealth??room.health):0)
    return {...old,version:12,hunt}
  },
  12: old=>({...old,version:13,deaths:old.deaths??0,defeat:old.defeat??null,autoEat:old.autoEat??50,
    hunt:{foodClock:0,...old.hunt}}),
  13: old=>({...old,version:14,quests:{}}),
  14: old=>({...old,version:15,fishRoll:(old.savedAt^0xc342ad51)>>>0}),
  15: old=>({...old,version:16,food:"ration",fed:0,power:0,cookRoll:old.savedAt>>>0}),
  16: (old,d)=>({...old,version:17,training:veteran(old,d)}),
  17: (old,d)=>({...old,version:18,mastery:{},builds:{},bagTier:0,overflow:{},
    bagBase:Math.max(d.bags.base,Object.values(old.items).filter(Boolean).length)}),
  18: old=>({...old,version:19,seals:[]}),
  19: old=>({...old,version:20,found:null,roomKills:null}),
  20: old=>({...old,version:21,tracks:{},secrets:[],trackSeed:old.savedAt>>>0}),
  21: old=>({...old,version:22,...newOrganizer()}),
  22: old=>{
    for(const id of ['adventuring','wayfinding'])old.xp[id]=rebaseXP(Object.hasOwn(old.xp,id)?old.xp[id]:0,curve,earlierCurves[id])
    for(const record of Object.values(old.training))record.xp=rebaseXP(record.xp,curve,longRoadCurves.class)
    return {...old,version:23}
  },
  23: (old,d)=>{
    const reserves={},loadouts={}
    for(const [role,r] of Object.entries(old.training)){
      if(role===old.role)continue
      guard(Object.hasOwn(d.classes,role))
      // Pre-24 saves tracked class XP separately, but only one Combat XP total.
      const from=longRoadCurves.class,to=earlierCurves.adventuring
      number(r.xp)
      let rank=1
      while(rank<balance.maxLevel&&from[rank+1]<=r.xp)rank++
      const part=(r.xp-from[rank])/(from[rank+1]-from[rank])
      const xp=Math.min(old.xp.adventuring,to[rank]+Math.floor(part*(to[rank+1]-to[rank])))
      reserves[role]={xp,injury:0,foodClock:0,fed:0,power:0,size:d.classes[role].jobs[r.selected]?.targets||1}
      const gear=loadouts[role]=emptySlots(d)
      // Old loadouts were wish lists. Reserve only real, unequipped copies.
      for(const slot of Object.keys(gear)){
        const id=old.loadouts?.[role]?.[slot]
        if(!id)continue
        guard(Object.hasOwn(d.items,id)&&fits(d,id,slot))
        if(old.items[id]>0)old.items[id]--
        else if(old.overflow[id]>0){
          old.overflow[id]--
          if(!old.overflow[id])delete old.overflow[id]
        }else continue
        gear[slot]=id
      }
    }
    return {...old,version:24,reserves,loadouts}
  },
  24: old=>({...old,version:25}),
  25: old=>({...old,version:26,spentMarks:{}}),
  26: old=>({...old,version:27,xp:{jewels:0,...old.xp}}),
  27: old=>({...old,version:28,flasks:{}}),
  28: old=>({...old,version:29,tools:{},trials:{}}),
  29: (old,d)=>({...old,version:30,xp:{...Object.fromEntries(Object.keys(d.skills).map(k=>[k,0])),...old.xp}}),
  30: old=>({...old,version:31,town:newTown()}),
  31: old=>({...old,version:32,town:{...old.town,charters:[]}}),
  32: old=>({...old,version:33,town:{...old.town,built:[]}}),
  33: old=>({...old,version:34,town:{...old.town,...wildlifeBook(old.savedAt)}}),
  34: old=>({...old,version:35,hunt:{...old.hunt,enemyStep:0}}),
  35: (old,d)=>{
    const a=d.actions[old.active],h=old.hunt
    const f=a?.rooms?.[h.room]||a?.foe
    if(f?.oldHealth){
      const scale=n=>Math.floor(number(n,f.oldHealth)*f.health/f.oldHealth)
      h.wounds=scale(h.wounds)
      h.others=h.others.map(scale)
    }
    return {...old,version:36}
  },
  36: old=>({...old,version:37,quality:newQuality(old.savedAt)}),
  37: old=>({...old,version:38,bindings:{}}),
  38: old=>({...old,version:39,titles:{},honours:{}}),
  39: old=>({...old,version:40,tempering:{}}),
  40: old=>({...old,version:41,legacy:freshLegacy(),raids:freshRaids()}),
  // Longer profession curves. Keep each level and the progress bar toward the next.
  41: (old,d)=>{
    const xp={...old.xp}
    for(const [key,skill] of Object.entries(d.skills)){
      if(key==='adventuring'||key==='wayfinding'||!Object.hasOwn(xp,key))continue
      guard(number(xp[key])<=curve[skill.cap])
      xp[key]=rebaseXP(xp[key],curve,earlierCurves[key])
    }
    return {...old,version:42,xp}
  },
  // Every skill's road doubles, including Combat for resting heroes.
  42: (old,d)=>{
    const xp={...old.xp},reserves={}
    for(const [key,skill] of Object.entries(d.skills)){
      if(!Object.hasOwn(xp,key))continue
      const from=earlierCurves[key]
      if(key!=='adventuring'&&key!=='wayfinding')guard(number(xp[key])<=from[skill.cap])
      xp[key]=rebaseXP(xp[key],from,longRoadCurves[key])
    }
    guard(old.reserves&&typeof old.reserves==='object'&&!Array.isArray(old.reserves))
    for(const [role,hero] of Object.entries(old.reserves)){
      guard(hero&&typeof hero==='object')
      reserves[role]={...hero,xp:rebaseXP(hero.xp,earlierCurves.adventuring,longRoadCurves.adventuring)}
    }
    return {...old,version:43,xp,reserves}
  },
  // A quicker start, class training included. Levels and progress bars stay put.
  43: (old,d)=>{
    const xp={...old.xp},reserves={},training={}
    const move=(value,key)=>rebaseXP(value,longRoadCurves[key],skillCurve(key))
    for(const [key,skill] of Object.entries(d.skills)){
      if(!Object.hasOwn(xp,key))continue
      if(key!=='adventuring'&&key!=='wayfinding')guard(number(xp[key])<=longRoadCurves[key][skill.cap])
      xp[key]=move(xp[key],key)
    }
    for(const part of [old.reserves,old.training])guard(part&&typeof part==='object'&&!Array.isArray(part))
    for(const [role,hero] of Object.entries(old.reserves)){
      guard(hero&&typeof hero==='object')
      reserves[role]={...hero,xp:move(hero.xp,'adventuring')}
    }
    for(const [role,record] of Object.entries(old.training)){
      guard(record&&typeof record==='object')
      training[role]={...record,xp:move(record.xp,'class')}
    }
    return {...old,version:44,xp,reserves,training}
  },
  // Heroes recruited before starter weapons existed receive theirs once.
  44: (old,d)=>{
    const items={...old.items},overflow={...old.overflow},found=old.found&&{...old.found}
    for(const role of Object.keys(old.training)){
      const id=d.classes[role]?.starter
      if(!id||ownsItem({...old,items,overflow},id))continue
      const shelf=Object.values(items).filter(Boolean).length<old.bagBase?items:overflow
      shelf[id]=1
      if(found)found[id]=true
    }
    return {...old,version:45,items,overflow,found}
  },
  45: old=>({...old,version:46,fort:freshFort()}),
  // Monster types: a fight in progress starts without bleeding, poison or stolen coins.
  46: old=>({...old,version:47,hunt:{...old.hunt,bleed:0,venom:0,ache:0,purse:0}}),
  // Shells became a special attack that softens one hit.
  47: old=>({...old,version:48,hunt:{...old.hunt,shell:0}}),
  // Typed enemies choose their next attack ahead, so its name can be shown.
  48: old=>({...old,version:49,hunt:{...old.hunt,plan:null}})
}
function guard(ok) {
  if(!ok) throw Error('Invalid or incompatible save. Your current progress was not replaced.')
}
function number(n,max=balance.xpLimit) {
  guard(Number.isSafeInteger(n) && n>=0 && n<=max)
  return n
}
export function restore(raw,data) {
  let v=JSON.parse(raw)
  guard(v && Number.isInteger(v.version) && v.version>=1 && v.version<=VERSION)
  while(v.version<VERSION) v=migrations[v.version](v,data)
  const clean=fresh(data,number(v.savedAt,Number.MAX_SAFE_INTEGER))
  guard(v.tempering&&typeof v.tempering==='object'&&!Array.isArray(v.tempering))
  for(const [id,work] of Object.entries(v.tempering)){
    guard(data.temper&&data.items[id]?.slot&&!data.items[id].starter&&work)
    const rank=number(work.rank,data.temper.limit)
    guard(rank>0&&(work.finish===null||typeof work.finish==='string'&&Object.hasOwn(data.temper.finishes,work.finish)))
    clean.tempering[id]={rank,finish:work.finish}
  }
  for(const field of ['rep','deliveries']){
    const records=v.town?.[field]
    guard(records&&typeof records==='object'&&!Array.isArray(records))
    for(const [key,n] of Object.entries(records)){
      guard(Object.hasOwn(data.hall.guilds,key))
      clean.town[field][key]=number(n)
    }
  }
  const papers=v.town.charters
  guard(Array.isArray(papers)&&new Set(papers).size===papers.length)
  for(const id of papers){
    guard(typeof id==='string'&&Object.hasOwn(data.hall.charters,id))
    clean.town.charters.push(id)
  }
  guard(Array.isArray(v.town.built))
  for(const id of v.town.built){
    guard(typeof id==='string'&&Object.hasOwn(data.hall.buildings,id)&&!clean.town.built.includes(id))
    const {requires}=data.hall.buildings[id]
    guard(!requires||clean.town.built.includes(requires))
    clean.town.built.push(id)
  }
  const {visits,pets,follower,wildSeed}=v.town
  clean.town.wildSeed=number(wildSeed,4294967295)
  guard(visits&&typeof visits==='object'&&!Array.isArray(visits))
  for(const [key,n] of Object.entries(visits)){
    guard(Object.hasOwn(data.wildlife.habitats,key))
    clean.town.visits[key]=number(n)
  }
  guard(Array.isArray(pets)&&new Set(pets).size===pets.length)
  for(const key of pets){
    guard(typeof key==='string'&&Object.hasOwn(data.wildlife.habitats,key)&&clean.town.visits[key]>0)
    clean.town.pets.push(key)
  }
  guard(follower===null||pets.includes(follower))
  clean.town.follower=follower
  guard(v.active===null || (typeof v.active==='string' && Object.hasOwn(data.actions,v.active)))
  guard(typeof v.running==='boolean' && (!v.running || v.active!==null))
  guard(v.size===1||v.size===3)
  if(v.role===null)guard(v.job===null && v.size===1)
  else guard(typeof v.role==='string' && Object.hasOwn(data.classes,v.role))
  guard(validTraining(v,data))
  clean.training=v.training
  clean.bagTier=number(v.bagTier,data.bags.tiers.length)
  clean.bagBase=number(v.bagBase,Object.keys(data.items).length)
  guard(clean.bagBase>=data.bags.base)
  for(const field of ['builds','mastery','overflow'])guard(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]))
  for(const id of new Set([...Object.keys(v.builds),...Object.keys(v.mastery)])){
    const record=Object.values(v.training).find(r=>r.known.includes(id))
    guard(record)
    if(Object.hasOwn(v.mastery,id))clean.mastery[id]=number(v.mastery[id],masteryGoal(100))
    if(Object.hasOwn(v.builds,id)){
      guard(validBuild(v.builds[id],pointBudget(record.xp)))
      clean.builds[id]=v.builds[id]
    }
  }
  for(const [id,n] of Object.entries(v.overflow)){
    guard(Object.hasOwn(data.items,id)&&n>0)
    clean.overflow[id]=number(n,data.items[id].bound||data.items[id].recipe?1:balance.xpLimit)
  }
  Object.assign(clean,{role:v.role,job:v.job,size:v.size,hunt:newHunt(v.size)})
  clean.deaths=number(v.deaths)
  guard(balance.eatAt.includes(v.autoEat))
  clean.autoEat=v.autoEat
  if(v.defeat!==null){
    const a=data.actions[v.active]
    guard(!v.running && a?.foe && v.defeat.id===v.active)
    clean.defeat={id:v.active,room:number(v.defeat.room,(a.rooms?.length||1)-1)}
  }
  clean.active=v.active
  clean.running=v.running
  guard(v.zone===null || (typeof v.zone==='string' && (Object.hasOwn(data.zones,v.zone)||Object.hasOwn(data.dungeons,v.zone))))
  clean.zone=v.zone
  guard(v.zone===null ? v.target===null : typeof v.target==='string' && data.actions[v.target]?.zone===v.zone)
  clean.target=v.target
  guard(v.equipped && typeof v.equipped==='object' && !Array.isArray(v.equipped))
  const worn=new Set()
  for(const [slot,id] of Object.entries(v.equipped)){
    guard(Object.hasOwn(data.slots,slot))
    if(id===null)continue
    guard(typeof id==='string' && fits(data,id,slot))
    if(data.items[id]?.role)guard(data.items[id].role===v.role)
    clean.equipped[slot]=id
    worn.add(id)
  }
  const action=data.actions[v.active]
  guard(!action?.zone || v.active===v.target)
  clean.pick=number(v.pick,data.mining.picks.length-1)
  for(const field of ['tools','trials']){
    guard(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]))
    for(const [key,n] of Object.entries(v[field])){
      guard(Object.hasOwn(data.tools,key)&&!(field==='tools'&&key==='mining'))
      clean[field][key]=number(n,field==='tools'?data.tools[key].tiers.length-1:data.tools[key].trials.length-1)
    }
  }
  for(const key in clean.trials)guard((key==='mining'?clean.pick:clean.tools[key])===data.tools[key].tiers.length-2)
  guard(v.food==='ration'||(typeof v.food==='string'&&data.items[v.food]?.heal))
  clean.food=v.food
  guard(v.flasks&&typeof v.flasks==='object'&&!Array.isArray(v.flasks))
  for(const [role,slot] of Object.entries(v.flasks)){
    guard(Object.hasOwn(v.training,role)&&slot)
    const {selected,active,remaining}=slot
    for(const id of [selected,active])guard(id===null||typeof id==='string'&&data.items[id]?.potion)
    guard(number(remaining,data.alchemy.duration)%balance.tick===0&&!!active===!!remaining)
    clean.flasks[role]={selected,active,remaining}
  }
  clean.cookRoll=number(v.cookRoll,4294967295)
  clean.fed=number(v.fed,data.cooking?.duration||0)
  clean.power=number(v.power,5)
  clean.fishRoll=number(v.fishRoll,4294967295)
  clean.mineRoll=number(v.mineRoll,4294967295)
  clean.roll=number(v.roll,4294967295)
  clean.lootRoll=number(v.lootRoll,4294967295)
  guard(Array.isArray(v.finds)&&v.finds.length<=12)
  clean.finds=v.finds.map(id=>{
    guard(typeof id==='string' && Object.hasOwn(data.items,id) && data.items[id].rarity>=3)
    return id
  })
  const stats=fightStats(action?.foe,number(v.xp?.adventuring??0),attributes(clean.equipped,data,clean))
  clean.elapsed=number(v.elapsed,action?.foe?stats.swing-1:(action?workPeriod(action,clean,data):1)-1)
  if(action?.foe){
    const room=number(v.hunt?.room,action.rooms? action.rooms.length-1 : 0)
    clean.hunt=restoreHunt({...v.hunt,injury:restoreInjury(v.hunt.injury,stats.health,v.xp.adventuring)},action.rooms?.[room]||action.foe,stats,encounterSize(action,clean.size,room),technique(data,clean))
    clean.hunt.room=room
  }else if(v.hunt?.injury||v.hunt?.foodClock){
    clean.hunt.injury=restoreInjury(v.hunt.injury,stats.health,v.xp.adventuring)
    clean.hunt.foodClock=number(v.hunt.foodClock,balance.foodDelay)
    clean.hunt.time=number(v.hunt.time,balance.regenPeriod-1)
    guard(clean.hunt.foodClock%balance.tick===0 && clean.hunt.time%balance.tick===0)
  }
  guard(clean.elapsed%balance.tick===0)
  clean.remainder=number(v.remainder,v.active ? balance.tick-1 : 0)
  clean.copper=number(v.copper)
  for(const field of ['xp','items','counts']) {
    guard(v[field] && typeof v[field]==='object' && !Array.isArray(v[field]))
    for(const k of Object.keys(v[field])) {
      guard(Object.hasOwn(clean[field],k))
      clean[field][k]=number(v[field][k])
    }
  }
  guard(v.spentMarks && typeof v.spentMarks==='object' && !Array.isArray(v.spentMarks))
  for(const [id,n] of Object.entries(v.spentMarks)){
    guard(Object.hasOwn(data.dungeons,id))
    clean.spentMarks[id]=number(n,earnedMarks(clean,id))
  }
  for(const id of Object.keys(clean.overflow))guard(!clean.items[id])
  guard(v.quests && typeof v.quests==='object' && !Array.isArray(v.quests))
  for(const [id,start] of Object.entries(v.quests)){
    guard(Object.hasOwn(data.quests||{},id))
    const total=data.quests[id].actions.reduce((sum,key)=>sum+clean.counts[key],0)
    clean.quests[id]=start==='done'?start:number(start,total)
  }
  for(const id of Object.keys(clean.quests)){
    const q=data.quests[id]
    if(q.requires)guard(q.requires.some(key=>clean.quests[key]==='done'))
  }
  if(data.fort)clean.fort=readFort(v.fort,clean,data,guard)
  guard(!action?.fort||clean.fort.paid.includes(action.fort)&&action.rank===(clean.fort.ranks[action.fort]||0)+1)
  guard(Array.isArray(v.seals))
  for(const key of v.seals){
    guard(typeof key==='string'&&Object.hasOwn(data.campaign||{},key)&&!clean.seals.includes(key)&&regionProgress(clean,data,key).complete)
    clean.seals.push(key)
  }
  for(const [id,item] of Object.entries(data.items)){
    if(item.recipe)guard(clean.items[id]<=1)
    if(item.starter)guard(clean.items[id]+(clean.overflow[id]||0)+Number(worn.has(id))<=1)
  }
  for(const [key,skill] of Object.entries(data.skills))if(skill.cap && key!=='adventuring' && key!=='wayfinding')guard(clean.xp[key]<=skillCurve(key)[skill.cap])
  for(const [key,n] of Object.entries(clean.tools))guard(level(clean.xp[key],false,key)>=data.tools[key].tiers[n].level)
  guard(level(clean.xp.mining,false,'mining')>=data.mining.picks[clean.pick].level)
  if(action?.level)guard(level(clean.xp[action.skill],false,action.skill)>=action.level)
  if(clean.target){
    const target=data.actions[clean.target]
    if(target.rooms)guard((!target.story||clean.quests[target.story]==='done')&&!missingClear(clean,target)&&siegeOpen(clean,target)&&clean.active===clean.target && level(clean.xp[target.gate],false,target.gate)>=target.required)
    else guard(level(clean.xp.adventuring,false,'adventuring')>=target.foe.level)
  }
  const opts=v.options
  guard(opts && ['midnight','parchment'].includes(opts.theme) && balance.saveChoices.includes(opts.autosave))
  number(opts.cap,balance.capLimit)
  for(const k of ['compact','virtual','confirmSell']) guard(typeof opts[k]==='boolean')
  for(const k of Object.keys(clean.options)) clean.options[k]=opts[k]
  if(v.found===null)clean.found=recoverLedger(clean,data)
  else {
    guard(v.found&&typeof v.found==='object'&&!Array.isArray(v.found))
    clean.found={}
    for(const [key,value] of Object.entries(v.found)){
      guard(Object.hasOwn(data.items,key)&&value===true)
      clean.found[key]=true
    }
  }
  for(const [id,a] of Object.entries(data.dungeons||{})){
    a.rooms.forEach((f,i)=>{
      if(f.boss&&!f.mini)return
      const k=id+'-'+i
      const n=v.roomKills===null?clean.counts[id]*3:number(v.roomKills?.[k]??0)
      if(n)clean.roomKills[k]=n
    })
  }
  clean.trackSeed=number(v.trackSeed,4294967295)
  guard(Array.isArray(v.secrets)&&v.tracks&&typeof v.tracks==='object'&&!Array.isArray(v.tracks))
  for(const key of v.secrets){
    guard(typeof key==='string'&&Object.hasOwn(data.provinces||{},key)&&!clean.secrets.includes(key))
    clean.secrets.push(key)
  }
  for(const [key,n] of Object.entries(v.tracks)){
    guard(Object.hasOwn(data.provinces||{},key))
    clean.tracks[key]=n===-1?-1:number(n,data.tracking.limit-1)
  }
  if(action?.foe?.rare&&clean.running)guard(clean.tracks[action.zone]===-1)
  readOrganizer(clean,v,data,guard)
  readQuality(clean,v,data,guard)
  guard(v.bindings&&typeof v.bindings==='object'&&!Array.isArray(v.bindings))
  for(const [role,slots] of Object.entries(v.bindings)){
    guard(Object.hasOwn(clean.training,role)&&slots&&typeof slots==='object'&&!Array.isArray(slots))
    clean.bindings[role]={}
    for(const [slot,id] of Object.entries(slots)){
      guard(typeof id==='string'&&Object.hasOwn(data.enchanting.runes,id))
      const target=data.enchanting.runes[id].slot
      guard(slot===(target==='weapon'?(role==='ranger'?'ranged':'main'):target))
      clean.bindings[role][slot]=id
    }
  }
  guard(v.reserves&&typeof v.reserves==='object'&&!Array.isArray(v.reserves))
  const inactive=Object.keys(v.training).filter(role=>role!==v.role)
  guard(Object.keys(v.reserves).length===inactive.length&&Object.keys(clean.loadouts).length===inactive.length)
  for(const role of inactive){
    const hero=v.reserves[role],set=clean.loadouts[role]
    guard(hero&&set&&(hero.size===1||hero.size===3))
    const xp=number(hero.xp)
    const view={...clean,role,job:clean.training[role].selected}
    const {health}=fightStats(null,xp,attributes(set,data,view))
    clean.reserves[role]={xp,size:hero.size,injury:restoreInjury(hero.injury,health,xp),
      foodClock:number(hero.foodClock,balance.foodDelay),fed:number(hero.fed,data.cooking?.duration||0),power:number(hero.power,5)}
    guard(hero.foodClock%balance.tick===0)
    for(const id of Object.values(set)){
      if(!id)continue
      if(data.items[id].starter)guard(!clean.items[id]&&!clean.overflow[id]&&!worn.has(id))
      worn.add(id)
    }
  }
  // Validate ownership first, then move ineligible pieces once, even with full bags.
  function checkOutfit(role,set,hero,xp){
    let changed=false
    for(const [slot,id] of Object.entries(set)){
      if(!gearLock({role,xp:{adventuring:xp}},data,id))continue
      returnGrade(clean,role,slot,id)
      set[slot]=null
      storeItem(clean,data,id,1)
      changed=true
      if(hero===clean.hunt&&action?.foe&&data.items[id].weapon)clean.elapsed=0
    }
    if(!changed)return
    const view={...clean,role,job:clean.training[role]?.selected}
    hero.injury=Math.min(hero.injury,fightStats(null,xp,attributes(set,data,view)).health-1)
  }
  checkOutfit(clean.role,clean.equipped,clean.hunt,clean.xp.adventuring)
  for(const role of inactive)checkOutfit(role,clean.loadouts[role],clean.reserves[role],clean.reserves[role].xp)
  for(const field of ['honours','titles'])guard(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]))
  for(const [id,done] of Object.entries(v.honours)){
    guard(done===true&&Object.hasOwn(data.achievements||{},id))
    clean.honours[id]=true
  }
  if(data.legacy)clean.legacy=readLegacy(v.legacy,data)
  if(data.raids)clean.raids=readRaids(v.raids,data)
  guard(!clean.raids.active||(!clean.running&&!clean.scheduled))
  earnTitles(clean,data)
  for(const [role,id] of Object.entries(v.titles)){
    guard(Object.hasOwn(clean.training,role)&&typeof id==='string'&&Object.hasOwn(clean.honours,id))
    clean.titles[role]=id
  }
  return clean
}
// Legacy levels 61–99 contributed 10 health each. Keep historic XP and leave at least 1 HP.
function restoreInjury(value,health,xp){
  const legacy=xp>=skillCurve('adventuring')[61]
  return Math.min(health-1,number(value,health-1+(legacy?390:0)))
}
function restoreHunt(value,foe,stats,size,job){
  guard(value && Array.isArray(value.log) && value.log.length<=6)
  const h=newHunt()
  for(const k of ['time','dealt','taken'])h[k]=number(value[k])
  h.enemyStep=number(value.enemyStep??0,(foe.move?.every||1)-1)
  h.enemyClock=number(value.enemyClock,foe.swing-1)
  h.injury=number(value.injury,stats.health-1)
  h.ache=number(value.ache,h.taken)
  h.bleed=number(value.bleed,foe.type?.bleed&&!h.respawn?undefined:0)
  h.venom=number(value.venom,foe.type?.venom?typeRules.doses:0)
  h.purse=number(value.purse,foe.type?.steal?undefined:0)
  h.shell=number(value.shell,foe.type?.shell&&!value.respawn?2**size-1:0)
  h.plan=value.plan===null?null:number(value.plan,foe.type?2**size-1:0)
  h.wounds=number(value.wounds,foe.health)
  h.respawn=number(value.respawn,balance.respawn+longestRest)
  guard(Array.isArray(value.others) && value.others.length===size-1)
  h.others=value.others.map(n=>number(n,foe.health))
  h.foodClock=number(value.foodClock,balance.foodDelay)
  guard(h.foodClock%balance.tick===0)
  h.cooldown=number(value.cooldown,job?.cooldown||0)
  guard(h.cooldown%balance.tick===0)
  guard((h.wounds===foe.health && h.others.every(n=>n===foe.health))===(h.respawn>0))
  guard(h.enemyClock%balance.tick===0 && h.respawn%balance.tick===0)
  h.log=value.log.map(({at,outgoing,kind,amount,actual,kill,kills,targets,special,variant,extra,charged,trick})=>{
    guard(typeof outgoing==='boolean' && typeof kill==='boolean')
    guard(['Hit','Critical','Miss','Dodge','Block','Parry'].includes(kind))
    guard(typeof special==='boolean' && (!special || (job && outgoing)) && targets>=1)
    guard(variant===undefined||special&&job?.moves&&[1,2].includes(variant))
    if(extra!==undefined)guard(outgoing&&number(extra,amount)>0)
    guard(charged===undefined||charged===true&&!outgoing&&foe.move)
    guard(trick===undefined||trick===true&&!outgoing&&foe.type)
    return {...(trick?{trick:true}:{}),...(charged?{charged:true}:{}),...(extra?{extra}:{}),...(variant?{variant}:{}),kills:number(kills,size),targets:number(targets,size),special,at:number(at,h.time),outgoing,kind,amount:number(amount),actual:number(actual,amount),kill}
  })
  return h
}
export function encodeSave(state) {
  const bytes=new TextEncoder().encode(JSON.stringify(state))
  let text=''
  for(const byte of bytes) text+=String.fromCharCode(byte)
  return btoa(text)
}
export function decodeSave(code,data) {
  try {
    guard(code.length<2000000)
    const text=atob(code.trim())
    const bytes=Uint8Array.from(text,c=>c.charCodeAt(0))
    return restore(new TextDecoder().decode(bytes),data)
  } catch {
    throw Error('This save code is invalid or from a different version.')
  }
}
