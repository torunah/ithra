import { attributes, balance, fightStats, fits } from '../core/formulas.js'

// Swaps are atomic. Carry the fraction of an attack forward, rounded down to a game tick.
export function swapGear(s,data,slot,id){
  if(!Object.hasOwn(data.slots,slot))return false
  const old=s.equipped[slot]
  if(id===old || (id!==null && (!fits(data,id,slot)||!s.items[id])))return false
  const a=data.actions[s.active]
  const period=()=>fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
  const before=a?.foe?period():0
  if(old)s.items[old]++
  if(id)s.items[id]--
  s.equipped[slot]=id
  if(before)s.elapsed=Math.floor(s.elapsed*period()/(before*balance.tick))*balance.tick
  if(before)s.hunt.injury=Math.min(s.hunt.injury,fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).health-1)
  return true
}
