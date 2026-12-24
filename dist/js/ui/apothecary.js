import { professionRank,workXP } from '../core/formulas.js'
import { workPeriod } from '../core/formulas.js'
import { professionHeading } from './finder.js'
import { el,icon,modal,fmt } from './common.js'
import { level,duration,craftLimit } from '../core/formulas.js'

const bench={}
export function openBench(s,d,skill,id){
  bench[skill]=id||(d.actions[s.active]?.skill===skill?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill===skill))
}
export function potionLabel(s,d){
  const slot=s.flasks[s.role]
  if(slot?.active)return d.items[slot.active].name+' · '+Math.ceil(slot.remaining/1000)+'s'
  return slot?.selected?d.items[slot.selected].name+' ×'+s.items[slot.selected]:'Potions · Off'
}
export function potionPicker(s,d){
  if(!s.role)return modal('Potions','<p>Recruit a hero to choose their potion.</p>')
  const slot=s.flasks[s.role]
  const choices=Object.entries(d.items).filter(([id,item])=>item.potion&&(s.items[id]||id===slot?.selected))
  modal(d.classes[s.role].name+' · Potions',`<p>Choose the next potion. Auto-use drinks one at the start of combat and renews it when it expires. Turning it off keeps the current effect. Defeat removes it.</p>
    <p>${potionLabel(s,d)}</p><div class="mealChoices">
    <button data-flask="off" aria-pressed="${!slot?.selected}">Auto-use off</button>
    ${choices.map(([id,item])=>`<button data-flask="${id}" aria-pressed="${id===slot?.selected}">${icon(item.icon,30)}<span>${item.name} ×${s.items[id]}<small>${item.description}</small></span>${id===slot?.selected?'✓':''}</button>`).join('')}
    </div><button class="wide" data-bench="alchemy">Open Alchemy</button>`)
}
export function drawBench(s,d,skill){
  for(const key of ['herbalism','alchemy'])el(key+'Nav').textContent=level(s.xp[key])+' / '+d.skills[key].cap
  if(!['herbalism','alchemy'].includes(skill))return
  const guild=professionRank(s,d,skill).current
  const brew=skill==='alchemy',id=bench[skill],a=d.actions[id],item=d.items[id]
  const rank=level(s.xp[skill]),{name,cap}=d.skills[skill],running=s.running&&s.active===id
  const listId=skill+'List',old=el(listId),top=old?.scrollTop||0,left=old?.scrollLeft||0
  const recipes=Object.entries(d.actions).filter(([,r])=>r.skill===skill)
  const groups=[...new Set(recipes.map(([,r])=>r.category||r.place))]
  const list=groups.map(group=>{
    const rows=recipes.filter(([,r])=>(r.category||r.place)===group)
    return '<h3>'+group+'</h3>'+rows.map(([key,r])=>`<button data-bench="${key}" aria-pressed="${id===key}">
      ${icon(r.icon,35)}<span>${r.label}<small>Lv. ${r.level} · ×${fmt(s.items[key],true)}</small></span>
      <small>${rank<r.level?icon('lock',15):s.active===key&&s.running?icon('play',15):''}</small></button>`).join('')
  }).join('')
  const n=s.counts[id],{mastery,expertExtra,extra}=d.alchemy
  const interval=n>=mastery?expertExtra:extra
  const region=d.actions[brew?Object.keys(a.inputs)[0]:id].bed
  const need=rank<a.level?'Requires '+name+' '+a.level:brew&&!craftLimit(s,a)?'Missing herbs':''
  const materials=brew?Object.entries(a.inputs).map(([k,q])=>`<button class="wide between" data-bench="${k}">${icon(d.items[k].icon,28)}${d.items[k].name} · ${s.items[k]} / ${q} ›</button>`).join(''):
    Object.entries(d.actions).filter(([,r])=>r.skill==='alchemy'&&r.inputs[id]).map(([k,r])=>`<button class="wide between" data-bench="${k}">${icon(r.icon,28)}${r.label} · ${r.inputs[id]} needed ›</button>`).join('')
  el(skill).innerHTML=`${professionHeading(s,d,skill)}<div class="mineLayout">
    <section class="frame"><div class="between mineTitle"><h2>${brew?'Potion recipes':'Gathering sites'}</h2><b>Level ${rank} / ${cap}</b></div>
    <div class="veins botanical" id="${listId}">${list}</div></section>
    <section class="frame"><div class="botanicalScene" style="background-image:linear-gradient(#121a23a3,#07121ce6),url(art/${d.zones[region].art}.png)">
    <small>${d.zones[region].name}</small>${icon(item.icon,90)}<h2>${a.label}</h2>
    <span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s · ${s.items[id]} in bag</span></div>
    <div class="mineInfo"><b>${brew?item.description:'Gather one '+a.label+' per action.'}</b>
    <div class="track" role="progressbar" aria-label="${name} progress"><i id="${skill}Fill" data-recipe="${id}"></i></div>
    <button class="wide ${running?'stop':'primary'}" data-route="${id}" ${need&&!running?'disabled':''}>${running?'Pause':need||a.name}</button>
    ${brew?`<button class="wide" data-plan-batch="${id}">Plan batch · ${craftLimit(s,a)} ready</button>
    <button class="wide" data-command="potions">${potionLabel(s,d)} ▾</button>`:''}
    <div class="cutMaster"><div class="between"><b>${n>=mastery?'Expert':'Apprentice'} · ${n} ${brew?'brews':'gathers'}</b><small>Bonus in ${interval-n%interval}</small></div>
    <progress max="${interval}" value="${n%interval}"></progress><small>+1 every ${interval} actions${n<mastery?' · Every '+expertExtra+' after '+mastery:''}</small></div>
    <h2>${brew?'Ingredients':'Used in Alchemy'}</h2>${materials}</div></section></div>`
  el(listId).scrollTop=top
  el(listId).scrollLeft=left
}
