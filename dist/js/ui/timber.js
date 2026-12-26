import { el,icon,fmt } from './common.js'
import { workBoard,workCounts } from './board.js'
import { professionHeading } from './finder.js'
import { summary } from './inventory.js'
import { level,craftLimit,workPeriod,workXP,professionRank,activityStars } from '../core/formulas.js'

// Building at Larkhold trains Carpentry too, but it is not a recipe on this page.
const timberChoice={}
export function openTimber(s,d,skill,id){
  const doing=d.actions[s.active],current=doing?.skill===skill&&!doing.fort?s.active:null
  timberChoice[skill]=id||current||timberChoice[skill]||Object.keys(d.actions).find(k=>d.actions[k].skill===skill)
}
export function drawTimber(s,d,skill){
  if(!['woodcutting','carpentry'].includes(skill))return
  const id=timberChoice[skill],a=d.actions[id],wood=d.timber[a.wood],zone=d.zones[wood.zone]
  const craft=!!a.inputs,item=d.items[id],running=s.running&&s.active===id
  const rank=level(s.xp[skill],false,skill),{cap,name}=d.skills[skill],guild=professionRank(s,d,skill).current
  const all=Object.entries(d.actions).filter(([,v])=>v.skill===skill)
  const tabs=craft?'<div class="forgeTabs">'+[...new Set(all.map(([,v])=>v.category))].map(group=>{
    const first=all.find(([,v])=>v.category===group)[0]
    return `<button data-resource="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')+'</div>':''
  const list=workBoard(s,d,skill,{entries:all.filter(([,v])=>v.category===a.category),attr:k=>`data-resource="${k}"`,selected:id})
  const limit=craft&&craftLimit(s,a,id)
  const need=rank<a.level?'Requires '+name+' '+a.level:craft&&!limit?'Missing materials':''
  const links=craft?Object.entries(a.inputs).map(([k,n])=>{
    const source=d.actions[k]?k:Object.keys(d.actions).find(q=>d.actions[q].outputs?.includes(k))
    return `<button class="wide between" data-resource="${source}">${icon(d.items[k].icon,26)} ${d.items[k].name} <b class="${s.items[k]<n?'minus':'plus'}">${s.items[k]} / ${n} ›</b></button>`
  }).join(''):''
  const uses=Object.entries(d.actions).filter(([,v])=>v.skill==='carpentry'&&v.inputs[id]).map(([k,v])=>
    `<button data-resource="${k}">${icon(v.icon,28)}${v.label} · ×${v.inputs[id]}</button>`).join('')
  const done=s.counts[id],stars=activityStars(d,done),goal=d.professionMastery.stars[stars]
  el(skill).innerHTML=`${professionHeading(s,d,skill)}<div class="mineLayout">
    <section class="workList">${tabs}${list}</section>
    <section class="frame">
      <div class="botanicalScene timberScene" style="background-image:linear-gradient(#121a2366,#091521e6),url(art/${craft?'forge0.svg':zone.art+'.png'})">
        <small>${craft?'Highmere · Joiner’s Hall':zone.name+' · '+a.place}</small>
        ${icon(a.icon,100)}<h2>${a.label}</h2>
        <span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span>
      </div>
      <div class="mineInfo">
        <div class="between"><b class="tier${item.rarity}">${icon(item.icon,26)} ${item.name}</b><small>${fmt(s.items[id],false)} in bag</small></div>
        ${item.slot?`<small>${summary(d,item)}</small>`:''}
        ${links}
        <div class="track" role="progressbar" aria-label="${name} progress"><i id="${skill}Fill" data-recipe="${id}"></i></div>
        <button class="wide ${running?'stop':'primary'}" data-route="${id}" ${need&&!running?'disabled':''}>${running?'Pause '+name:need||a.name}</button>
        ${workCounts(s,d,skill,id)}
        <button class="wide" data-plan-batch="${id}">${craft?'Plan batch · '+limit+' ready':'Add to queue'}</button>
        <button data-page="guild" data-discipline="${skill}">${stars} ★ · ${fmt(done,false)} ${craft?'crafted':'chops'} · ${goal?fmt(goal-done,false)+' to next star':'Complete'}</button>
        ${uses?'<h2>Used in Carpentry</h2><div class="timberLinks">'+uses+'</div>':''}
      </div>
    </section></div>`
}
