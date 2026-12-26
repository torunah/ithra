import { storeItem } from './bags.js'
import { bestGrade,trimGrades,canRoll } from './quality.js'
import { protectedItem } from './organizer.js'
import { level,balance } from '../core/formulas.js'

export function salvageOffer(s,d,id){
  const item=d.items[id]
  if(!canRoll(item)||item.bound||!s.items[id]||protectedItem(s,id))return null
  const materials=d.enchanting.salvage[item.rarity]
  if(!materials||s.queue.some(x=>d.actions[x.id]?.inputs?.[id])||d.actions[s.active]?.inputs?.[id])return null
  const q=Number(Object.keys(s.quality.bag[id]||{})[0]||0)
  const rolled=Object.values(s.quality.bag[id]||{}).reduce((a,b)=>a+b,0)
  return {materials,grade:rolled===s.items[id]?q:0,count:s.items[id],best:bestGrade(s,id)}
}
export function disenchant(s,d,id,expected){
  return breakDown(s,d,id,expected,false)
}
export function salvageGear(s,d,id,expected){
  return breakDown(s,d,id,expected,true)
}
function breakDown(s,d,id,expected,forge){
  const offer=salvageOffer(s,d,id)
  if(!offer||offer.count!==expected?.count||offer.grade!==expected.grade)return false
  if(forge){
    const n=d.temper?.yields[d.items[id].rarity]
    if(!n)return false
    offer.materials={forgeScale:n}
  }
  for(const [key,n] of Object.entries(offer.materials)){
    if(s.items[key]+(s.overflow[key]||0)+n>balance.xpLimit)return false
  }
  s.items[id]--
  trimGrades(s,id,s.items[id])
  for(const [key,n] of Object.entries(offer.materials))storeItem(s,d,key,n)
  return true
}
export function runeSlot(role,rune){
  return rune.slot==='weapon'?(role==='ranger'?'ranged':'main'):rune.slot
}
export function runeLabel(role,rune){
  const primary={ranger:'Agility',arcanist:'Spell Power',vanguard:'Strength'}
  return '+'+rune.amount+({primary:' '+(primary[role]||'primary stat'),armour:' Armour',guard:'% damage reduction',
    precision:'% critical chance',criticalBonus:'% critical damage'})[rune.stat]
}
export function bindingIssue(s,d,id){
  const rune=d.enchanting.runes[id]
  if(!rune||!s.role)return 'Choose a hero'
  const slot=runeSlot(s.role,rune),prior=s.bindings[s.role]?.[slot]
  if(d.enchanting.runes[prior]?.rank>=rune.rank)return 'Already bound or stronger'
  if(level(s.xp.enchanting,false,'enchanting')<d.actions[id].level)return 'Train Enchanting'
  if(!s.equipped[slot])return 'Equip '+d.slots[slot]
  if(s.locked.includes(id))return 'Unlock rune in Inventory'
  if(!s.items[id])return s.overflow[id]?'Collect from overflow':'Craft a rune first'
  return ''
}
export function bindRune(s,d,id,role){
  if(role!==s.role||bindingIssue(s,d,id))return false
  const slot=runeSlot(role,d.enchanting.runes[id])
  s.items[id]--
  const slots=s.bindings[role]??={}
  slots[slot]=id
  return true
}
