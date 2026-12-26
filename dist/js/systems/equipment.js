import { bestGrade,wornGrade,gradePlan,applyGrades } from '../systems/quality.js'
import { storeItem,stackCount,capacity } from './bags.js'
import { level,dungeonMarks,gearLock,currentOpponent,attributes, balance, fightStats, fits } from '../core/formulas.js'

// Swaps are atomic. Carry the fraction of an attack forward, rounded down to a game tick.
export function swapGear(s,data,slot,id){
  if(!Object.hasOwn(data.slots,slot))return false
  if(gearLock(s,data,id))return false
  const old=s.equipped[slot]
  if((id===old&&(!id||bestGrade(s,id)<=wornGrade(s,slot))) || (id!==null && (!fits(data,id,slot)||!s.items[id])))return false
  const a=data.actions[s.active]
  const period=()=>fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
  const before=a?.foe?period():0
  applyGrades(s,gradePlan(s,{...s.equipped,[slot]:id},false,slot))
  if(id){s.items[id]--;s.found[id]=true}
  if(old)storeItem(s,data,old,1)
  s.equipped[slot]=id
  if(before)s.elapsed=Math.floor(s.elapsed*period()/(before*balance.tick))*balance.tick
  s.hunt.injury=Math.min(s.hunt.injury,fightStats(null,s.xp.adventuring,attributes(s.equipped,data,s)).health-1)
  return true
}

// A full bag must not hide an upgrade. View overflow gear as if it were collected.
export function reachableGear(s,d){
  const spare=Object.keys(s.overflow||{}).filter(id=>d.items[id].slot)
  if(!spare.length)return s
  const items={...s.items},overflow={...s.overflow}
  for(const id of spare){items[id]+=overflow[id];delete overflow[id]}
  return {...s,items,overflow}
}

// True only when Equip Best would raise damage or survival without lowering the
// other. The answer is kept until the hero, target or owned gear changes.
let lastCheck='',lastAnswer=false
export function upgradeWaiting(s,d){
  if(!s.role)return false
  const owned=Object.keys(d.items).filter(id=>d.items[id].slot&&(s.items[id]||s.overflow[id]))
  const key=[s.role,s.job,s.target,level(s.xp.adventuring,false,'adventuring'),...Object.values(s.equipped),
    ...owned.map(id=>id+Object.keys(s.quality?.bag[id]||{}).at(-1)+(s.items[id]>1))].join()
  if(key===lastCheck)return lastAnswer
  lastCheck=key
  const view=reachableGear(s,d),enemy=currentOpponent(s,d)
  const rate=(gear,from)=>{
    const t=fightStats(enemy,s.xp.adventuring,attributes(gear,d,from))
    return [t.dps,t.effectiveHealth]
  }
  const now=rate(s.equipped,s),next=rate(bestOutfit(s,d,'balanced'),view)
  return lastAnswer=next[0]>=now[0]&&next[1]>=now[1]&&next[0]*next[1]>now[0]*now[1]*1.02
}

// Compare complete outfits so procs, weapon speed and set thresholds are included.
export function bestOutfit(s,d,mode){
  s=reachableGear(s,d)
  const pool={...s.items},slots=Object.keys(d.slots)
  for(const id of Object.values(s.equipped))if(id)pool[id]++
  const choices=Object.keys(pool).filter(id=>pool[id]&&d.items[id].slot&&!gearLock(s,d,id))
  const options=Object.fromEntries(slots.map(k=>[k,choices.filter(id=>fits(d,id,k))]))
  const enemy=currentOpponent(s,d)
  function rate(outfit){
    const t=fightStats(enemy,s.xp.adventuring,attributes(outfit,d,s))
    const hp=t.effectiveHealth
    return mode==='damage'?[t.dps,hp]:mode==='survival'?[hp,t.dps]:[hp*t.dps,t.dps]
  }
  let best={...s.equipped},score=rate(best)
  function tryOn(next){
    const value=rate(next)
    if(value[0]>score[0]||value[0]===score[0]&&value[1]>score[1]){
      best=next
      score=value
    }
  }
  // Alternate individual upgrades with pairs and full sets to cross bonus thresholds.
  for(let pass=0;pass<6;pass++){
    const last=best
    for(const slot of slots)for(const id of options[slot]){
      if(best[slot]!==id&&Object.values(best).filter(v=>v===id).length<pool[id])tryOn({...best,[slot]:id})
    }
    for(const set of Object.values(d.gearSets)){
      const ids=set.ids.filter(id=>choices.includes(id))
      function fitSet(next,remaining,used){
        if(!remaining.length)return tryOn(next)
        const [id,...rest]=remaining
        for(const slot of slots)if(!used.includes(slot)&&options[slot].includes(id)){
          if(next[slot]!==id&&Object.values(next).includes(id))continue
          fitSet({...next,[slot]:id},rest,[...used,slot])
        }
      }
      for(let i=0;i<ids.length;i++)for(const id of ids.slice(i+1))fitSet(best,[ids[i],id],[])
      if(set.three&&ids.length>=3)for(const omit of ids.slice(0,ids.length===3?1:4))fitSet(best,ids.length===3?ids:ids.filter(id=>id!==omit),[])
      if(ids.length>=4)fitSet(best,ids,[])
      if(ids.length>4){
        for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
          const four=ids.filter((_,k)=>k!==i&&(ids.length===5||k!==j))
          fitSet(best,four,[])
          if(ids.length===5)break
        }
      }
    }
    if(last===best)break
  }
  return best
}

// Consume bag items first to free space. Recalculate injury and swing only once.
export function outfitChange(s,d,mode,expected){
  const next=bestOutfit(s,d,mode)
  if(expected&&Object.keys(next).some(k=>next[k]!==expected[k]))return false
  const plan=gradePlan(reachableGear(s,d),next,true)
  const changed=Object.keys(next).filter(slot=>s.equipped[slot]!==next[slot]||wornGrade(s,slot)!==(plan.worn[slot]||0))
  if(!changed.length)return false
  const a=d.actions[s.active]
  const stats=gear=>fightStats(a?.foe,s.xp.adventuring,attributes(gear,d,s))
  const before=stats(s.equipped),after=stats(next)
  // Take chosen pieces out of overflow first. Copies that still do not fit go back.
  const pulled=changed.map(slot=>next[slot]).filter((id,i,all)=>s.overflow[id]&&all.indexOf(id)===i)
  for(const id of pulled){s.items[id]+=s.overflow[id];delete s.overflow[id]}
  const delta={}
  for(const slot of changed){
    const old=s.equipped[slot],id=next[slot]
    if(old)delta[old]=(delta[old]||0)+1
    delta[id]=(delta[id]||0)-1
    s.found[id]=true
  }
  for(const [id,n] of Object.entries(delta))if(n<0)s.items[id]+=n
  for(const id of pulled)if(s.items[id]&&stackCount(s)>capacity(s,d)){s.overflow[id]=s.items[id];s.items[id]=0}
  for(const [id,n] of Object.entries(delta))if(n>0)storeItem(s,d,id,n)
  applyGrades(s,plan)
  s.equipped=next
  if(a?.foe)s.elapsed=Math.floor(s.elapsed*after.swing/(before.swing*balance.tick))*balance.tick
  s.hunt.injury=Math.min(s.hunt.injury,after.health-1)
  return true
}

export function redeemGear(s,d,id){
  const item=d.items[id],key=item?.markSource
  if(!key||dungeonMarks(s,key)<item.cost)return false
  s.spentMarks[key]=(s.spentMarks[key]||0)+item.cost
  storeItem(s,d,id,1)
  return true
}
