import { forgeLinks,forgeLabel } from './tempering.js'
import { boundLabel,salvageButton } from './enchanting.js'
import { itemLevel,bestGrade,wornGrade,gradePlan } from '../systems/quality.js'
import { gradePanel,gradeText,gradeRange } from './qualities.js'
import { protectedItem } from '../systems/organizer.js'
import { bankItem,bankStrip,inTab } from './organizer.js'
import { compareView,equipmentNote,gearFacts,gearSheet,armoryStatsView,setView } from './armory.js'
import { setPieces } from '../systems/armory.js'
import { overflowList } from './bags.js'
import { capacity } from '../systems/bags.js'
import { lootSource } from './loot.js'
import { lootChance } from '../core/formulas.js'
import { gearLock,fits,level,tradePrice,tradeLimit } from '../core/formulas.js'
import { el, icon, fmt, coins } from './common.js'
import { gearIcon } from './gearIcons.js'
import { tryOnView,tryTile } from './tryOn.js'

let selected,slot,filter,query,sort,sheet=false
// Narrow screens show item details in a sheet above the shortcuts.
export function setSheet(open){
  sheet=open
  for(const id of ['inventory','equipment'])el(id).classList.toggle('sheetOpen',open)
}
export function closeSheet(){
  if(!sheet||!globalThis.window?.matchMedia?.('(max-width:850px)').matches)return false
  setSheet(false)
  return true
}
export function itemKind(item){
  return item.slot?'gear':item.heal?'food':item.potion?'potions':'materials'
}
export function resetInventory(){
  selected=null;slot=null;filter='all';query='';sort='default'
  el('searchBag').value=''
  el('orderBag').value=sort
}
function compatible(data,id){
  return Object.keys(data.slots).filter(k=>fits(data,id,k))
}
export function summary(data,item){
  const weapon=item.weapon
  const prefix=weapon?weapon.min+'–'+weapon.max+' damage · '+(weapon.swing/1000).toFixed(1)+'s · ':''
  return prefix+[...Object.entries(item.stats||{}).map(([k,n])=>'+'+n+' '+data.attributes[k]),equipmentNote(data,item)].filter(Boolean).join(' · ')
}
function source(data,id){
  const item=data.items[id]
  if(item.starter)return 'Starter gear'
  const hunt=lootSource(data,id)
  if(!hunt)return item.description
  if(hunt.rooms)return hunt.name+' · '+lootChance(hunt.foe.loot[id])+' per clear'
  return data.zones[hunt.zone].name+' · '+hunt.foe.name+' · '+lootChance(hunt.foe.loot[id])+' per kill'
}
function tooltip(s,data,id,keySlot){
  const item=data.items[id]
  if(!item.slot)return [item.name,summary(data,item),source(data,id)].filter(Boolean).join('&#10;')
  const {meta,stats,traits}=gearFacts(data,item,s.role)
  const lines=rows=>rows.map(([name,value])=>name+'   '+value)
  const q=keySlot?wornGrade(s,keySlot):bestGrade(s,id)
  const labels=[item.name,meta.join(' · '),...lines(stats)]
  if(s.tempering?.[id])labels.push('Tempered '+forgeLabel(s,data,id))
  if(traits.length)labels.push('&#10;Effects & bonuses',...lines(traits))
  if(q)labels.push('&#10;'+gradeText(item,q).split(' · ').join('&#10;'))
  if(gradeRange(item))labels.push(gradeRange(item))
  if(source(data,id))labels.push('&#10;'+source(data,id))
  for(const key of compatible(data,id)){
    if(!keySlot&&s.equipped[key]!==id)labels.push('&#10;'+data.slots[key]+' vs '+(data.items[s.equipped[key]]?.name||'empty')+' · '+compareView(s,data,key,id).replace(/<[^>]+>/g,' '))
  }
  return labels.filter(Boolean).join('&#10;')
}
function itemHeading(data,item){
  return `<div class="itemHeader tier${item.rarity}"><div class="tile">${icon(item.icon,48)}</div>
    <div><h3>${item.name}</h3><small>${data.rarities[item.rarity]} · ${item.slot?data.slots[item.slot]||item.slot:item.potion?'Potion':item.heal?'Meal':item.recipe?(data.actions[item.recipe]?.skill==='cooking'?'Cookbook':'Smithing plans'):item.bound?'Companion':'Material'}</small></div></div>`
}
function compareGear(s,data,id,key){
  const lock=gearLock(s,data,id)
  if(lock)return '<div class="compare minus">'+lock+'</div>'
  if(s.equipped[key]===id&&bestGrade(s,id)<=wornGrade(s,key))return '<div class="compare">'+data.slots[key]+' · Equipped</div>'
  const old=data.items[s.equipped[key]]
  const candidate={...s.equipped,[key]:id}
  const before=armoryStatsView(s,data)
  const after=armoryStatsView({...s,previewGrades:gradePlan(s,candidate,false,key).worn},data,candidate)
  const upgrade=after.stats.dps>before.stats.dps&&after.ehp>=before.ehp
  return `<div class="compare">${upgrade?'<small class="plus">Recommended for '+(data.classes[s.role]?.name||'Wayfarer')+' · Higher DPS</small>':''}<div class="between"><b>${data.slots[key]}</b><small>${old?.name||'Empty'}</small></div>
    <div class="diff">${compareView(s,data,key,id)}</div>
    <button class="primary wide" data-wear="${id}" data-where="${key}">${old?'Replace':'Equip'}${compatible(data,id).length>1?' · '+data.slots[key]:''}</button></div>`
}
function sellLinks(s,data,id){
  const item=data.items[id],price=item.recipe?0:tradePrice(data,item.slot?'forge':'goods',id,'sell',s)
  if(!price||protectedItem(s,id))return ''
  const n=tradeLimit(s,price,id,'sell')
  const button=(count,label)=>`<button data-trade="${id}" data-count="${count}">${label} ${coins(price*count,s.options.compact)}</button>`
  return n?`<div class="sellLinks">${button(1,'Sell 1')}${n>1?button(n,'Sell all'):''}</div>`:''
}
function recipeLinks(s,d,id){
  const uses=Object.entries(d.actions).filter(([,a])=>a.inputs?.[id])
  if(!uses.length)return ''
  return `<section class="recipeLinks"><h3>Used in</h3>${uses.map(([key,a])=>
    `<button data-resource="${key}">${icon(a.icon,25)}<span>${a.label||a.name}<small>${d.skills[a.skill].name} · Lv. ${a.level}</small></span><b>×${a.inputs[id]}</b></button>`).join('')}</section>`
}
export function drawInventory(s,data){
  el("tabStrip").innerHTML=bankStrip(s)
  const owned=Object.keys(data.items).filter(k=>s.items[k])
  const entries=owned.filter(id=>{
    const item=data.items[id]
    return inTab(s,id)&&(filter==='all'||filter===itemKind(item))&&item.name.toLowerCase().includes(query)
  })
  if(sort==='name')entries.sort((a,b)=>data.items[a].name.localeCompare(data.items[b].name))
  if(sort==='quantity')entries.sort((a,b)=>s.items[b]-s.items[a])
  if(sort==='rarity')entries.sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
  if(sort==='quality')entries.sort((a,b)=>bestGrade(s,b)-bestGrade(s,a))
  if(sort==='ilevel'){
    const rank=id=>data.items[id].slot?itemLevel(data.items[id]):0
    entries.sort((a,b)=>rank(b)-rank(a))
  }
  if(!entries.includes(selected)){
    if(sheet)setSheet(false)
    selected=entries.find(id=>data.items[id].slot)||entries[0]
  }
  el('bagExtras').innerHTML=overflowList(s,data)
  el('bagSize').textContent=(entries.length===owned.length?'':entries.length+' / ')+owned.length+' / '+capacity(s,data)+' slots'
  el('bagCoins').innerHTML=coins(s.copper,s.options.compact,true)
  for(const button of document.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(filter===button.dataset.filter))
  el('bagGrid').innerHTML=entries.map(id=>{
    const item=data.items[id]
    const q=bestGrade(s,id)
    return `<button class="tile tier${item.rarity} ${q===100?'perfect':''}" aria-label="${item.name}" title="${tooltip(s,data,id)}" data-item="${id}" aria-pressed="${selected===id}">${icon(item.icon,44)}${rankBadge(s,id)}${q?'<span class="gradeBadge">'+q+'%</span>':''}${s.locked.includes(id)?'<i class="lockTag">'+icon('lock',15)+'</i>':''}<b>${fmt(s.items[id],s.options.compact)}</b></button>`
  }).join('')+'<div class="tile blank"></div>'.repeat(Math.max(0,capacity(s,data)-owned.length))
  const item=data.items[selected]
  el('details').innerHTML=item?`${itemHeading(data,item)}${tryOnView(s,data,selected)}
    <div class="between"><small>In inventory</small><b>${fmt(s.items[selected],false)}</b></div>
    ${item.slot?gearSheet(s,data,item):''}
    ${item.slot?gradePanel(s,data,selected):''}${forgeLinks(s,data,selected,true)}${bankItem(s,selected)}${sellLinks(s,data,selected)}${salvageButton(s,data,selected)}${data.enchanting?.runes[selected]?'<button class="wide" data-resource="'+selected+'">Open Enchanting</button>':''}<p>${source(data,selected)}</p>${item.starter?'<p>'+item.description+'</p>':''}
    ${recipeLinks(s,data,selected)}
    ${compatible(data,selected).map(key=>compareGear(s,data,selected,key)).join('')}`:
    `<p>${owned.length?'No items match these filters.':'Your inventory is empty. Start a hunt or a route to collect items.'}</p>`
}
function rankBadge(s,id){
  return s.tempering?.[id]?'<span class="temperRank">+'+s.tempering[id].rank+'</span>':''
}
export function slotTile(s,data,key){
  const id=s.equipped[key],item=data.items[id],label=data.slots[key]
  return `<button class="tile tier${item?.rarity||0} ${wornGrade(s,key)===100?'perfect':''}" aria-pressed="${slot===key}" data-slot="${key}" aria-label="${label}, ${item?.name||'empty'}"
    title="${label} · ${item?tooltip(s,data,id,key):'Empty'}">${rankBadge(s,id)}${item?icon(item.icon,39):gearIcon(key.replace(/[12]$/,''))}</button>`
}
const sheetClose=`<button class="square sheetClose" data-sheet="close" aria-label="Close details">${icon('x',16)}</button>`
export function drawEquipment(s,data){
  const {gear,stats,ehp,enemy}=armoryStatsView(s,data)
  // Start on the weapon this hero fights with.
  slot??=s.role==='ranger'||!s.role?'ranged':'main'
  const id=s.equipped[slot],item=data.items[id]
  const row=keys=>keys.split(' ').map(key=>slotTile(s,data,key)).join('')
  el('className').textContent=data.classes[s.role]?.jobs[s.job]?.name||data.classes[s.role]?.name||'Wayfarer'
  el('paperDoll').dataset.role=s.role||''
  el('paperDoll').innerHTML=`<div>${row('head shoulders chest hands legs feet')}</div>
    <div class="weapons">${row('main ranged off')}</div>
    <div>${row('neck back ring1 ring2 trinket1 trinket2')}</div>`
  el('combatRank').textContent='Level '+level(s.xp.adventuring,s.options.virtual,'adventuring')+' · Combat'
  el('worn').textContent=Object.values(s.equipped).filter(Boolean).length+' / '+Object.keys(data.slots).length+' equipped'
  el('bonuses').innerHTML=Object.entries(data.attributes).filter(([k])=>gear.caster?!['strength','agility'].includes(k):!['intelligence','spellPower'].includes(k)).map(([k,label])=>`<div><small>${label}</small><b>+${gear[k]}</b></div>`).join('')+
    `<div><small>Health</small><b>${stats.health}</b></div><div><small>${gear.caster?'Spell hit':'Base hit'}</small><b>${stats.min}–${stats.max}</b></div><div><small>Est. DPS</small><b>${stats.dps.toFixed(2)}</b></div><div><small>${gear.caster?'Spell crit':'Crit'}</small><b>${(stats.crit*100).toFixed(1)}%</b></div><div><small>Effective HP</small><b>${ehp}</b></div>`
  el('gearEffects').innerHTML=`<b>${gear.weaponName} · ${gear.weapon.swing/1000}s</b>
    <small>Per piece · Cloth +1 Intelligence for Arcanists · Leather +1 Agility for Rangers · Plate +1 Strength for Vanguards · Mail +5 Armour for all</small>
    ${s.role?`<div class="plus">${data.classes[s.role].passive.name} · +${gear.caster?gear.starweave+'% spell crit damage · '+Math.round(100*(2+stats.criticalBonus))+'% total':(gear.focusPower??gear.meleePower)+' damage'}${gear.focusCrit?' · +'+gear.focusCrit+'% crit':''}</div><small>${data.classes[s.role].passive.text}</small>`:''}
    <small>${gear.caster?'Intelligence and Spell Power add 1 damage each. Intelligence also adds 0.5 percentage points of crit chance per point, capped at +25 points.':'Hit and crit already include equipment and passive bonuses.'}</small>
    <div class="warStats">${[['Accuracy',stats.accuracy],['Penetration',stats.penetration],['Dodge',stats.dodge],['Parry',stats.parry],['Block',stats.block],['Reduction',stats.reduction]].map(([label,n])=>`<div><small>${label}</small><b>${(n*100).toFixed(1)}%</b></div>`).join('')}</div>
    <small>Against Lv. ${enemy} · Enemy armour absorbs ${(stats.enemyGuard*100).toFixed(1)}% after penetration. DPS estimates one target without food or conditional mastery attacks.</small>
    <small>Effective HP includes mitigation and average avoidance. Block halves a noncritical hit. Armoured off-hands improve block and Vanguards parry with Strength.</small>
    <small>Special resistances · 50% cap · ${Object.entries(gear.wards).map(([k,n])=>k+' '+Math.min(50,n)+'%').join(' · ')||'None'}</small>
    ${gear.proc?'<div class="plus">'+gear.proc.name+' · '+gear.proc.chance+'% on hit for '+gear.proc.power+'% extra weapon damage</div>':''}
    ${[...new Set(Object.values(s.equipped))].filter(k=>data.effects[k]).map(k=>'<div class="plus">'+equipmentNote(data,data.items[k])+'</div>').join('')}
    ${Object.values(data.gearSets).filter(set=>setPieces(set,s.equipped)).map(set=>setView(s,data,set)).join('')}
    <button class="wide" data-book="sets">View all sets</button>`
  const choices=Object.keys(data.items).filter(k=>fits(data,k,slot))
  const option=k=>{
    const other=data.items[k],where=Object.keys(s.equipped).find(key=>s.equipped[key]===k)
    return `<div class="option tier${other.rarity}">${tryTile(s,data,k,34)}<div><b>${other.name}</b><small>${gradeText(other,bestGrade(s,k))}</small><small>${equipmentNote(data,other)}</small>
      ${s.items[k]?'<div class="diff">'+compareView(s,data,slot,k)+'</div>':'<small>'+(where?'Equipped · '+data.slots[where]:s.overflow[k]?'In overflow':source(data,k))+'</small>'}</div>
      ${s.items[k]&&!gearLock(s,data,k)?'<button class="primary" data-wear="'+k+'" data-where="'+slot+'">'+(item?'Swap':'Equip')+'</button>':''}</div>`
  }
  // Bag copies come first. Wearable pieces lead, then the rest of the collection folds away.
  const others=choices.filter(k=>k!==id||bestGrade(s,k)>wornGrade(s,slot))
  const held=k=>s.items[k]||s.overflow[k]||Object.values(s.equipped).includes(k)
  // Gear for another class can never be worn here, so it stays out of the way.
  const foreign=k=>s.role&&![undefined,s.role].includes(data.items[k].weaponRole||data.items[k].role)
  const mine=others.filter(k=>held(k)&&!foreign(k)).sort((a,b)=>Number(!s.items[a]||!!gearLock(s,data,a))-Number(!s.items[b]||!!gearLock(s,data,b)))
  const spare=others.filter(k=>held(k)&&foreign(k))
  const missing=others.filter(k=>!held(k)&&!foreign(k)).sort((a,b)=>(data.items[a].requiredCombat||1)-(data.items[b].requiredCombat||1))
  const label=data.slots[slot],hero=data.classes[s.role]?.name,never=!item&&choices.every(foreign)
  const hint=never?hero+'s don’t use this slot. It belongs to another class.':item?'Swap it for something from your bag, or see what else fits here.':'Nothing worn here yet. Equip something from your bag, or see where to find a piece.'
  const unfolded=el('slotDetails').querySelector?.('.otherGear')?.open
  el('slotDetails').innerHTML=`<div class="between"><h2>${label}</h2><small>${item?'Equipped':'Empty slot'}</small>${sheetClose}</div>
    <p class="slotHint">${hint}</p>
    ${item?itemHeading(data,item)+gearSheet(s,data,item)+boundLabel(s,data,slot)+gradePanel(s,data,id,wornGrade(s,slot))+forgeLinks(s,data,id)+bankItem(s,id)+'<button class="wide" data-remove="'+slot+'">Unequip</button>':''}
    ${!item?boundLabel(s,data,slot):''}
    ${mine.length?'<h3 class="slotGroup">In your bag</h3>'+mine.map(option).join(''):never?'':'<p>No other pieces in your bag for this slot.</p>'}
    ${spare.length?`<details class="spareGear"><summary>For other heroes · ${spare.length}</summary>${spare.map(option).join('')}</details>`:''}
    ${missing.length?`<details class="otherGear" ${unfolded?'open':''}><summary>Where to find more · ${missing.length}</summary>${missing.map(option).join('')}</details>`:''}`
}
export function inventoryClick(button,game,data=globalThis.IthraData){
  const d=button.dataset
  if(d.sheet)setSheet(false)
  else if(d.filter)filter=d.filter
  else if(d.slot){slot=d.slot;setSheet(true)}
  else if(d.item){selected=d.item;setSheet(true)}
  else if(d.wear||d.remove){
    slot=d.where||d.remove
    if(game.equip(slot,d.wear||null))return d.wear?'Equipped '+data.items[d.wear].name:'Returned to inventory'
  }else return false
  return true
}
export function inventoryFilter(field){
  if(field.id==='searchBag')query=field.value.trim().toLowerCase()
  if(field.id==='orderBag')sort=field.value
}
