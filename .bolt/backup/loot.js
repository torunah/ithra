import { lootChance, lootScale } from '../core/formulas.js'
import { icon, fmt, modal } from './common.js'

export function lootSource(data,id){
  return Object.values(data.actions).find(a=>a.foe?.loot[id])
}
export function lootLabel(data,id,n=1){
  const item=data.items[id]
  return `<span class="lootLabel tier${item.rarity}">${icon(item.icon,23)}${item.name}${n>1?' ×'+fmt(n,false):''}</span>`
}
export function lootTable(data,id){
  const foe=data.actions[id].foe
  const rows=Object.entries(foe.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)
  const gear=rows.map(([key,weight])=>{
    const item=data.items[key],weapon=item.weapon
    const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+data.attributes[stat])
    if(weapon)stats.unshift(weapon.min+'–'+weapon.max+' damage / '+weapon.swing/1000+'s')
    return `<div class="lootRow tier${item.rarity}">
      <div class="tile">${icon(item.icon,34)}</div>
      <div><b>${item.name}</b><small>${data.rarities[item.rarity]} · ${data.slots[item.slot]||item.slot} · ${stats.join(' · ')}</small></div>
      <strong>${lootChance(weight)}</strong></div>`
  }).join('')
  const guaranteed=Object.entries(foe.items).map(([key,n])=>lootLabel(data,key,n)).join('')
  modal(foe.name+(foe.boss?' boss hoard':' loot'),`<p>${foe.boss?'A boss rolls once for one piece of its hoard per kill. ':''}Each kill rolls once for gear, even offline. Every enemy in a pack rolls separately.</p>
    <div class="lootSheet">
      <div class="between">${guaranteed}<small>Guaranteed</small></div>
      ${gear}
      <div class="between"><small>No gear</small><strong>${lootChance(lootScale-rows.reduce((sum,[,w])=>sum+w,0))}</strong></div>
    </div><button class="primary wide" data-close>Close</button>`)
}
export function prizeSummary(gain,data){
  if(!gain)return ''
  const keys=Object.keys(gain.items).filter(k=>data.items[k].rarity>=3)
  if(!keys.length)return ''
  return keys.sort((a,b)=>data.items[b].rarity-data.items[a].rarity).map(id=>{
    const item=data.items[id],foe=data.actions[gain.id].foe
    return `<div class="prize tier${item.rarity}">
      ${icon(item.icon,42)}<div><small>${data.rarities[item.rarity]} · ${lootChance(foe.loot[id])} per kill</small>
      <b>${item.name}${gain.items[id]>1?' ×'+fmt(gain.items[id],false):''}</b></div></div>`
  }).join('')
}
