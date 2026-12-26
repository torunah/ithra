import { fortSteps,workPeriod } from '../core/formulas.js'
import { lootLabel,lootSource } from './loot.js'
import { killPeriod } from '../systems/combat.js'
import { duration,miningPeriod,attributes,rewards,xpProgress } from '../core/formulas.js'
import { el,icon,fmt,coins,bar,modal,timeText } from './common.js'

export function drawHud(s,data,skill){
  const n=v=>fmt(v,s.options.compact)
  const xp=s.xp[skill],{rank,goal,ratio}=xpProgress(xp,s.options.virtual,skill)
  if(rank===data.skills[skill].cap){
    el('hudXP').textContent='Max level'
  }
  el('hudIcon').innerHTML=icon('ui-'+skill,34)
  el('hudSkill').textContent=data.skills[skill].name
  if(rank!==data.skills[skill].cap)el('hudXP').textContent=n(xp)+(goal?' / '+n(goal):'')+' XP'
  el('rank').textContent=rank
  el('nowbar').dataset.hue=skill
  el('rank').title='Level '+rank
  el('rank').style.setProperty('--arc',(rank===data.skills[skill].cap?360:ratio*360)+'deg')
  bar('hudFill',rank===data.skills[skill].cap?1:ratio)
  const a=data.actions[s.active]
  el('zone').textContent=a?.place?a.place:a?.skill==='mining'?data.mining.locations[a.district]:a&&!a.foe?data.region:s.zone?(data.zones[s.zone]||data.dungeons[s.zone]).name:data.region
  if(!a || !s.running){
    el('rates').textContent=s.defeat?'Defeated · Retry when ready':a?'Activity paused':'No active training'
    return
  }
  if(a.fort){
    const left=fortSteps(s,data,a),goal=data.fort.stages[a.rank-1].steps
    el('rates').textContent=Math.floor(100-100*left/goal)+'% built · '+timeText(left*a.durationMs-s.elapsed)+' left'
    return
  }
  if(a.foe?.rare){el('rates').textContent='Rare encounter · One victory per sighting';return}
  if(a.inputs){
    el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+(a.skill==='cooking'?' batches/h · ':' crafts/h · ')+n(s.counts[s.active])+' completed'
    return
  }
  if(a.skill==='enchanting'){el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+' gathers/h';return}
  if(a.skill==='woodcutting'){el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+' chops/h';return}
  if(a.skill==='herbalism'){el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+' gathers/h';return}
  if(a.skill==='fishing'){
    const casts=Math.floor(3600000/workPeriod(a,s,data))
    el('rates').textContent=n(casts)+' casts/h'
    return
  }
  if(a.skill==='mining'){
    const perHour=Math.floor(3600000/miningPeriod(a,s,data))
    el('rates').innerHTML=`<span>${icon(a.icon,20)}${n(perHour)} swings/h</span>`
    return
  }
  const count=Math.floor(3600000/killPeriod(a,s.xp[a.skill],attributes(s.equipped,data,s),s.size))
  const rate=rewards(a,count)
  el('rates').innerHTML=`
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
