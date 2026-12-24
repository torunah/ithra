import { professionRank,workXP } from '../core/formulas.js'
import { workPeriod } from '../core/formulas.js'
import { professionHeading } from './finder.js'
import { standing } from '../systems/world.js'
import { scenery } from './scenery.js'
import { el,icon } from './common.js'
import { summary } from './inventory.js'
import { level,craftLimit,qualityWeights,lootChance,duration } from '../core/formulas.js'

let pattern
export function openForge(s,d,skill){
  pattern=d.actions[s.active]?.skill===skill?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill===skill)
}
export function selectPattern(id){pattern=id}
export function drawForge(s,d,skill){
  el('smithNav').textContent=level(s.xp.smithing)+' / '+d.skills.smithing.cap
  el('jewelNav').textContent=level(s.xp.jewels)+' / '+d.skills.jewels.cap
  if(!['smithing','jewels'].includes(skill))return
  const guild=professionRank(s,d,skill).current
  const jewels=skill==='jewels',listId=jewels?'jewelList':'forgeList'
  const rank=level(s.xp[skill]),{cap,name}=d.skills[skill]
  const a=d.actions[pattern],running=s.running&&s.active===pattern
  const restricted=a.province&&standing(s,d,a.province).rank<2
  const limit=restricted?0:craftLimit(s,a,pattern),locked=rank<a.level
  const recipes=Object.entries(d.actions).filter(([,r])=>r.skill===skill)
  const tabs=[...new Set(recipes.map(([,r])=>r.category))].map(group=>{
    const first=recipes.find(([,r])=>r.category===group)[0]
    return `<button data-pattern="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')
  const list=recipes.filter(([,r])=>r.category===a.category).sort((x,y)=>x[1].level-y[1].level).map(([id,r])=>
    `<button data-pattern="${id}" aria-pressed="${pattern===id}">${icon(r.icon,35)}<span>${r.label}<small>Lv. ${r.level} · ${workPeriod(r,s,d)/1000}s</small></span><small>${rank<r.level||r.province&&standing(s,d,r.province).rank<2||r.plan&&!s.items[r.plan]?icon('lock',15):s.active===id&&s.running?icon('play',16):'×'+craftLimit(s,r)}</small></button>`).join('')
  const ingredients=Object.entries(a.inputs).map(([id,n])=>`<div class="between"><span title="${d.items[id].description}">${icon(d.items[id].icon,26)}${d.items[id].name}</span><b class="${s.items[id]<n?'short':''}">${s.items[id]} / ${n}</b></div>`).join('')
  const mastery=d.forge.mastery.filter(n=>s.counts[pattern]>=n).length-1
  const weights=qualityWeights(s.counts[pattern],d)
  const output=a.outputs.map((id,i)=>{
    const item=d.items[id]
    return `<div class="between"><span class="tier${item.rarity}">${icon(item.icon,24)}${item.slot?d.rarities[item.rarity]:item.name}</span><small>${summary(d,item)||s.items[id]+' in bag'}</small><b>${a.outputs.length===1?100:weights[i]/10}%</b></div>`
  }).join('')
  const boss=a.plan&&Object.values(d.monsters).find(f=>f.plan?.id===a.plan)
  const missing=boss&&!s.items[a.plan]
  const before=el(listId),top=before?.scrollTop||0,left=before?.scrollLeft||0
  el(skill).innerHTML=`${professionHeading(s,d,skill)}
    <div class="mineLayout">
    <section class="frame"><div class="between mineTitle"><h2>Recipes</h2><b>Level ${rank} / ${cap}</b></div>
      <div class="forgeTabs">${tabs}</div><div class="veins" id="${listId}">${list}</div></section>
    <section class="frame">
      <div class="illustration anvilScene">${scenery('forge')}${icon(a.icon,74)}<h2>${a.label}</h2><span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span></div>
      <div class="mineInfo"><div class="between"><h2>Materials</h2><small>${limit} available crafts</small></div>
      ${boss?'<b class="'+(missing?'short':'')+'">'+(missing?'Plans from '+boss.name+' · '+lootChance(boss.plan.weight)+' per kill':'Plans learned · '+boss.name)+'</b>':''}
      ${a.province?'<button class="wide" data-preview="'+a.province+'">'+a.localName+' · '+(restricted?'Trusted required':'Gather materials')+'</button>':''}
      ${ingredients}
      <div class="track" role="progressbar" aria-label="Craft progress"><i id="${jewels?'jewelFill':'smithFill'}" data-recipe="${pattern}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${pattern}" ${!running&&(locked||!limit)?'disabled':''}>${running?'Pause crafting':locked?'Requires '+name+' '+a.level:restricted?'Requires Trusted':missing?'Plans required':!limit?'Missing materials':a.name}</button>
      <button class="wide" data-plan-batch="${pattern}">Plan batch</button>
      ${a.cutting?cutNote(s,d,pattern):''}
      <div class="between"><h2>Result</h2><small>${a.outputs.length>1?'Mastery '+mastery+' / 5 · ':''}${s.counts[pattern]} crafted</small></div>
      ${output}
      ${a.related?'<button class="wide" data-pattern="'+a.related+'">'+(a.cutting?'View matching jewellery':'View stone recipe')+'</button>':''}
      <small>Repeats until materials run out.</small>
      <div class="between"><button data-page="mining">Mining</button><button data-page="city">Highmere</button></div>
      </div></section></div>`
  el(listId).scrollTop=top
  el(listId).scrollLeft=left
}

function cutNote(s,d,id){
  const n=s.counts[id],{expert,step,expertStep}=d.jewels
  const period=n>=expert?expertStep:step
  return `<div class="cutMaster"><div class="between"><b>${n>=expert?'Expert':'Apprentice'} · ${n} cuts</b><small>Bonus stone in ${period-n%period}</small></div>
    <progress max="${period}" value="${n%period}" aria-label="Bonus stone progress"></progress>
    <small>+1 stone every ${period} cuts${n<expert?' · Every '+expertStep+' after '+expert:''}</small></div>`
}
