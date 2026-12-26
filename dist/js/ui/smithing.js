import { professionRank,workXP } from '../core/formulas.js'
import { workPeriod } from '../core/formulas.js'
import { workBoard,workCounts } from './board.js'
import { professionHeading } from './finder.js'
import { standing } from '../systems/world.js'
import { scenery } from './scenery.js'
import { el,icon } from './common.js'
import { summary } from './inventory.js'
import { level,craftLimit,qualityWeights,lootChance } from '../core/formulas.js'

let pattern
export function openForge(s,d,skill){
  pattern=d.actions[s.active]?.skill===skill?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill===skill)
}
export function selectPattern(id){pattern=id}
export function drawForge(s,d,skill){
  if(!['smithing','jewels'].includes(skill))return
  const guild=professionRank(s,d,skill).current
  const jewels=skill==='jewels'
  const rank=level(s.xp[skill],false,skill),{cap,name}=d.skills[skill]
  const a=d.actions[pattern],running=s.running&&s.active===pattern
  const restricted=a.province&&standing(s,d,a.province).rank<2
  const limit=restricted?0:craftLimit(s,a,pattern),locked=rank<a.level
  const recipes=Object.entries(d.actions).filter(([,r])=>r.skill===skill)
  const tabs=[...new Set(recipes.map(([,r])=>r.category))].map(group=>{
    const first=recipes.find(([,r])=>r.category===group)[0]
    return `<button data-pattern="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')
  const closed=(id,r)=>r.province&&standing(s,d,r.province).rank<2?'Trusted required':r.plan&&!s.items[r.plan]?'Plans required':''
  const list=workBoard(s,d,skill,{entries:recipes.filter(([,r])=>r.category===a.category),attr:id=>`data-pattern="${id}"`,selected:pattern,blocked:closed})
  const ingredients=Object.entries(a.inputs).map(([id,n])=>`<div class="between"><span title="${d.items[id].description}">${icon(d.items[id].icon,26)}${d.items[id].name}</span><b class="${s.items[id]<n?'short':''}">${s.items[id]} / ${n}</b></div>`).join('')
  const mastery=d.forge.mastery.filter(n=>s.counts[pattern]>=n).length-1
  const weights=qualityWeights(s.counts[pattern],d)
  const output=a.outputs.map((id,i)=>{
    const item=d.items[id]
    return `<div class="between"><span class="tier${item.rarity}">${icon(item.icon,24)}${item.slot?d.rarities[item.rarity]:item.name}</span><small>${summary(d,item)||s.items[id]+' in bag'}</small><b>${a.outputs.length===1?100:weights[i]/10}%</b></div>`
  }).join('')
  const boss=a.plan&&Object.values(d.monsters).find(f=>f.plan?.id===a.plan)
  const missing=boss&&!s.items[a.plan]
  el(skill).innerHTML=`${professionHeading(s,d,skill)}
    <div class="mineLayout">
    <section class="workList"><div class="forgeTabs">${tabs}</div>${list}</section>
    <section class="frame">
      <div class="illustration anvilScene">${scenery('forge')}${icon(a.icon,74)}<h2>${a.label}</h2><span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span></div>
      <div class="mineInfo"><div class="between"><h2>Materials</h2><small>${limit} available crafts</small></div>
      ${boss?'<b class="'+(missing?'short':'')+'">'+(missing?'Plans from '+boss.name+' · '+lootChance(boss.plan.weight)+' per kill':'Plans learned · '+boss.name)+'</b>':''}
      ${a.province?'<button class="wide" data-preview="'+a.province+'">'+a.localName+' · '+(restricted?'Trusted required':'Gather materials')+'</button>':''}
      ${ingredients}
      <div class="track" role="progressbar" aria-label="Craft progress"><i id="${jewels?'jewelFill':'smithFill'}" data-recipe="${pattern}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${pattern}" ${!running&&(locked||!limit)?'disabled':''}>${running?'Pause crafting':locked?'Requires '+name+' '+a.level:restricted?'Requires Trusted':missing?'Plans required':!limit?'Missing materials':a.name}</button>
      ${workCounts(s,d,skill,pattern)}
      <button class="wide" data-plan-batch="${pattern}">Plan batch</button>
      ${a.cutting?cutNote(s,d,pattern):''}
      <div class="between"><h2>Result</h2><small>${a.outputs.length>1?'Mastery '+mastery+' / 5 · ':''}${s.counts[pattern]} crafted</small></div>
      ${output}
      ${a.related?'<button class="wide" data-pattern="'+a.related+'">'+(a.cutting?'View matching jewellery':'View stone recipe')+'</button>':''}
      <small>Repeats until materials run out.</small>
      <div class="between"><button data-page="mining">Mining</button><button data-page="city">Highmere</button></div>
      </div></section></div>`
}

function cutNote(s,d,id){
  const n=s.counts[id],{expert,step,expertStep}=d.jewels
  const period=n>=expert?expertStep:step
  return `<div class="cutMaster"><div class="between"><b>${n>=expert?'Expert':'Apprentice'} · ${n} cuts</b><small>Bonus stone in ${period-n%period}</small></div>
    <progress max="${period}" value="${n%period}" aria-label="Bonus stone progress"></progress>
    <small>+1 stone every ${period} cuts${n<expert?' · Every '+expertStep+' after '+expert:''}</small></div>`
}
