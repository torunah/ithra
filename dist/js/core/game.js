import { newHunt,advanceHunt } from '../systems/combat.js'
import { swapGear } from '../systems/equipment.js'
import { attributes, rollLoot, balance, duration, level, rewards } from './formulas.js'
import { consumeTicks } from './tick.js'

export function createGame(state,data,bus) {
  let gear=attributes(state.equipped,data,state)
  function equip(slot,id){
    if(!swapGear(state,data,slot,id))return false
    gear=attributes(state.equipped,data,state)
    bus.emit('change',state.active)
    return true
  }
  function choose(id) {
    if(id!==null && !Object.hasOwn(data.actions,id)) throw Error('Unknown activity.')
    const hunt=data.actions[id]
    if(hunt?.foe){
      if(level(state.xp[hunt.skill])<hunt.foe.level)return false
      state.zone=hunt.zone
      state.target=id
    }
    if(id!==state.active) {
      state.hunt=newHunt(state.size)
      state.active=id
      state.elapsed=state.remainder=0
    }
    state.running=id!==null
    bus.emit('change',id)
  }
  function specialize(role,job,size){
    if(!Object.hasOwn(data.classes,role)||!Object.hasOwn(data.classes[role].jobs,job))return false
    if(![1,3].includes(size))return false
    if(role===state.role && job===state.job && size===state.size)return true
    Object.assign(state,{role,job,size})
    gear=attributes(state.equipped,data,state)
    state.hunt=newHunt(size)
    if(data.actions[state.active]?.foe)state.elapsed=state.remainder=0
    bus.emit('change',state.active)
    return true
  }
  function pause() {
    state.running=false
    bus.emit('change',state.active)
  }
  function advance(ms) {
    if(!state.running) return null
    const action=data.actions[state.active]
    const key=action.skill
    const msFixed=consumeTicks(state,ms)*balance.tick
    if(!msFixed)return null
    let count
    if(action.foe)count=advanceHunt(state,action,msFixed,gear)
    else {
      const period=duration(action)
      state.elapsed+=msFixed
      count=Math.floor(state.elapsed/period)
      state.elapsed%=period
    }
    if(!count)return null
    const pay=rewards(action,count)
    const before=level(state.xp[key],state.options.virtual)
    pay.xp=Math.min(pay.xp,balance.xpLimit-state.xp[key])
    state.xp[key]+=pay.xp
    state.copper+=pay.copper
    state.counts[state.active]+=count
    if(action.foe)rollLoot(state,action.foe,count,pay.items,data)
    for(const [id,n] of Object.entries(pay.items)) state.items[id]+=n
    const after=level(state.xp[key],state.options.virtual)
    const result={...pay,count,id:state.active,before,after}
    bus.emit('reward',result)
    if(after>before) bus.emit('level',{skill:key,rank:after})
    return result
  }
  return {choose,pause,advance,equip,specialize}
}
