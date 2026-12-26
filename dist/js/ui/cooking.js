import { professionRank,workXP } from '../core/formulas.js'
import { workPeriod } from '../core/formulas.js'
import { workBoard,workCounts } from './board.js'
import { professionHeading } from './finder.js'
import { scenery } from './scenery.js'
import { el,icon,modal } from './common.js'
import { balance,level,craftLimit,cookBonus } from '../core/formulas.js'

let dish
const cookbook=d=>Object.entries(d.actions).filter(([,a])=>a.skill==='cooking')
const needsBook=(s,a)=>a.plan&&!s.items[a.plan]||a.quest&&s.quests[a.quest]!=='done'
export function openKitchen(s,d,id){
  const menu=cookbook(d)
  const ready=menu.find(([,a])=>level(s.xp.cooking,false,'cooking')>=a.level&&craftLimit(s,a))
  dish=id||(d.actions[s.active]?.skill==='cooking'?s.active:ready?.[0]||menu[0][0])
}
export function mealPicker(s,d){
  const choices=['ration',...cookbook(d).map(([id])=>id).filter(id=>s.items[id])]
  modal('Food slot',`<p>Choose food for manual and automatic eating. When a meal runs out, trail rations take over and heal 12% of your health. With no food at all, your hero rests between fights instead. All food shares a 4s cooldown.</p><div class="mealChoices">${choices.map(id=>{
    const f=d.items[id]
    return `<button data-food="${id}" aria-pressed="${s.food===id}">${icon(f.icon,32)}<span>${f.name} ×${s.items[id]}<small>Heal ${f.heal?f.heal+' HP':balance.rationPart*100+'% of health'} ${f.bonus?' · +'+f.bonus+' damage for 120s':''}</small></span>${s.food===id?'✓':''}</button>`
  }).join('')}</div>`)
}
export function drawKitchen(s,d,visible){
  const rank=level(s.xp.cooking,false,'cooking'),cap=d.skills.cooking.cap
  if(!visible)return
  const guild=professionRank(s,d,'cooking').current
  const menu=cookbook(d),a=d.actions[dish],meal=d.items[dish],running=s.running&&s.active===dish
  const limit=craftLimit(s,a),bonus=cookBonus(s.counts[dish],d),missing=needsBook(s,a)
  const next=d.cooking.mastery.find(n=>n>s.counts[dish])
  const tabs=[...new Set(menu.map(([,r])=>r.category))].map(group=>{
    const first=menu.find(([,r])=>r.category===group)[0]
    return `<button data-dish="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')
  const recipes=workBoard(s,d,'cooking',{entries:menu.filter(([,r])=>r.category===a.category),attr:id=>`data-dish="${id}" title="Heal ${d.items[id].heal} HP"`,selected:dish,blocked:(id,r)=>needsBook(s,r)?'Recipe locked':''})
  const inputs=Object.entries(a.inputs).map(([id,n])=>{
    const item=d.items[id]
    return `<div class="between"><span title="${item.description}">${icon(item.icon,30)}${item.name}</span><b class="${s.items[id]<n?'short':''}">${s.items[id]} / ${n}</b></div>
    <small>${d.actions[id]?.place||item.description.split('.')[0]}</small>`
  }).join('')
  el('cooking').innerHTML=`${professionHeading(s,d,'cooking')}
    <div class="mineLayout">
    <section class="workList"><div class="forgeTabs">${tabs}</div>${recipes}</section>
    <section class="frame">
      <div class="illustration hearth">${scenery('hearth')}${icon(a.icon,84)}<h2>${a.label}</h2><span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span></div>
      <div class="mineInfo"><div class="between"><h2>Ingredients</h2><small>${limit} available batches</small></div>
      ${a.source?'<b class="'+(missing?'short':'')+'">'+(missing?a.source:'Recipe learned')+'</b>':''}
      ${inputs}
      <div class="track" role="progressbar" aria-label="Cooking progress" aria-valuenow="0"><i id="cookFill" data-recipe="${dish}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${dish}" ${!running&&(rank<a.level||!limit)?'disabled':''}>${running?'Pause cooking':rank<a.level?'Requires Cooking '+a.level:missing?'Recipe locked':!limit?'Missing ingredients':a.name}</button>
      ${workCounts(s,d,'cooking',dish)}
      <button class="wide" data-plan-batch="${dish}">Plan batch</button>
      <div class="between"><b>Mastery ${bonus/d.cooking.extra} / 5</b><small>${next?s.counts[dish]+' / '+next+' batches':'Max mastery'} · ${bonus}% extra serving</small></div>
      <div class="between"><h2>Servings ×${s.items[dish]}</h2><button data-food="${dish}" ${s.food===dish||!s.items[dish]?'disabled':''}>${s.food===dish?'Equipped':'Equip meal'}</button></div>
      <small>${meal.description}</small>
      <button data-command="meals">${icon(d.items[s.food].icon,24)} Food slot · ${d.items[s.food].name} ×${s.items[s.food]}</button>
      <div class="between"><button data-page="fishing">Fishing</button><button data-page="city" data-stall="goods">Trading Post</button></div>
      </div></section></div>`
}
