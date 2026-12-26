import { gradeRange } from './qualities.js'
import { equipmentNote,compareView } from './armory.js'
import { lootChance, lootScale } from '../core/formulas.js'
import { el, icon, fmt, modal } from './common.js'

export function lootSource(data,id){
  return Object.values(data.actions).find(a=>a.foe?.loot[id])
}
export function lootLabel(data,id,n=1){
  const item=data.items[id]
  return `<span class="lootLabel tier${item.rarity}">${icon(item.icon,23)}${item.name}${n>1?' ×'+fmt(n,false):''}</span>`
}
export function lootTable(data,id,s,book){
  const foe=data.actions[id].foe
  const rows=Object.entries(foe.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)
  const gear=rows.map(([key,weight])=>{
    const item=data.items[key],weapon=item.weapon
    const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+data.attributes[stat])
    if(weapon)stats.unshift(weapon.min+'–'+weapon.max+' damage / '+weapon.swing/1000+'s')
    const comparison=s?Object.entries(data.slots).filter(([slot])=>slot.replace(/[12]$/,'')===item.slot).map(([slot,label])=>
      '<div class="diff">'+label+' · '+(s.equipped[slot]===key?'Equipped':compareView(s,data,slot,key))+'</div>').join(''):''
    return `<div class="lootRow tier${item.rarity}">
      <div class="tile">${icon(item.icon,34)}</div>
      <div><b>${item.name}</b>${s?.found?.[key]?'<small class="plus">Collected</small>':''}<small>${data.rarities[item.rarity]} · ${data.slots[item.slot]||item.slot} · ${stats.join(' · ')}</small><small class="plus">${equipmentNote(data,item)}</small><small>${gradeRange(item)}</small>${comparison}</div>
      <strong>${lootChance(weight)}</strong></div>`
  }).join('')
  const guaranteed=Object.entries(data.actions[id].items).map(([key,n])=>lootLabel(data,key,n)).join('')
  const info=data.actions[id].siege?'A chance of one piece and one mark per win. Marks buy the pieces you still miss. Battles repeat automatically, including offline.':data.actions[id].rooms?'One guaranteed gear roll and '+(data.actions[id].heroic?'two dungeon marks':'one dungeon mark')+' per clear. All rooms repeat automatically, including offline.':foe.rare?'One fight per sighting. Gather in the region to find new tracks.':foe.boss?'Solo boss · Level '+foe.level+'. Each victory can drop up to one piece of gear. The fight repeats automatically, including offline.':'Each kill rolls once for gear, even offline. Every enemy in a pack rolls separately.'
  modal(foe.name+' loot',`<p>${info}</p>
    <button class="wide" data-forecast="${id}">Simulate 1 hour</button><div class="lootSheet">
      ${guaranteed?'<div class="between">'+guaranteed+'<small>Guaranteed</small></div>':''}
      ${foe.plan?'<div class="between">'+lootLabel(data,foe.plan.id)+'<strong>'+lootChance(foe.plan.weight)+' · once</strong></div>':''}
      ${gear}
      <div class="between"><small>No gear</small><strong>${lootChance(lootScale-rows.reduce((sum,[,w])=>sum+w,0))}</strong></div>
    </div>${book?.startsWith('beasts')?'<button class="wide" data-folio="beasts" data-missing="'+book.slice(-1)+'">Back to Bestiary</button>':book?'<button class="wide" data-book="bosses">Back to Armory</button>':'<button class="primary wide" data-close>Close</button>'}`)
  el('dialog').scrollTop=0
}
export function prizeSummary(gain,data){
  if(!gain)return ''
  const keys=Object.keys(gain.items).filter(k=>data.items[k].rarity>=3||gain.grades?.[k]>=95)
  if(!keys.length)return ''
  return keys.sort((a,b)=>data.items[b].rarity-data.items[a].rarity).map(id=>{
    const item=data.items[id],foe=data.actions[gain.id].foe
    return `<div class="prize tier${item.rarity}">
      ${icon(item.icon,42)}<div><small>${data.rarities[item.rarity]} · ${foe?lootChance(foe.loot[id]??foe.plan?.weight)+ (data.actions[gain.id].rooms?' per clear':' per kill'):data.actions[gain.id].inputs?'Crafted':data.actions[gain.id].skill==='fishing'?'Fishing':(data.mining.finds[id]/100)+'% per swing'}</small>
      <b>${item.name}${gain.items[id]>1?' ×'+fmt(gain.items[id],false):''}</b>${gain.grades?.[id]?'<small>Best roll · '+gain.grades[id]+'%'+(gain.grades[id]>=95?' · Locked':'')+'</small>':''}</div></div>`
  }).join('')
}
