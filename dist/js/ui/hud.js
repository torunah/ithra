import { lootLabel,lootSource } from './loot.js'
import { killPeriod } from '../systems/combat.js'
import { attributes,rewards,xpProgress } from '../core/formulas.js'
import { el,icon,fmt,coins,bar,modal } from './common.js'

export function drawHud(s,data,skill){
  const n=v=>fmt(v,s.options.compact)
  const xp=s.xp[skill],{rank,goal,ratio}=xpProgress(xp,s.options.virtual)
  el('hudIcon').innerHTML=icon(data.skills[skill].icon,31)
  el('hudSkill').textContent=data.skills[skill].name
  el('hudXP').textContent=n(xp)+(goal?' / '+n(goal):'')+' XP'
  el('rank').textContent=rank
  el('rank').title='Level '+rank
  el('rank').style.setProperty('--arc',ratio*360+'deg')
  bar('hudFill',ratio)
  const a=data.actions[s.active]
  el('zone').textContent=a&&!a.foe?data.region:s.zone?data.zones[s.zone].name:data.region
  if(!a || !s.running){
    el('rates').textContent=a?'Activity paused':'No active training'
    return
  }
  const count=Math.floor(3600000/killPeriod(a,s.xp[a.skill],attributes(s.equipped,data,s),s.size))
  const rate=rewards(a,count)
  el('rates').innerHTML=`<span>${icon('star',18)}+${n(rate.xp)} XP/h</span>
    <span>${coins(rate.copper,s.options.compact)} /h</span>`+
    Object.entries(rate.items).map(([id,q])=>`<span title="${data.items[id].name}">${icon(data.items[id].icon,19)}+${n(q)}/h</span>`).join('')
}

export function lootLog(history,data,finds) {
  const events=history.filter(r=>data.actions[r.id].foe)
  const highlights=finds.map(id=>`<div class="between">${lootLabel(data,id)}<small>${lootSource(data,id)?.foe.name||''}</small></div>`).join('')
  modal('Loot history',`<p>Last 12 Rare or better drops</p>
    <div class="lootSheet">${highlights||'<small>Your first rare find will appear here.</small>'}</div>
    <p>Recent hunts this session</p>`+
    (events.length?events.map(r=>`<div class="item"><small>${r.time}</small>
    ${Object.entries(r.items).map(([id,q])=>lootLabel(data,id,q)).join(' ')}
    <strong>${coins(r.copper)}</strong></div>`).join(''):'<p>No kills recorded yet.</p>'))
}
