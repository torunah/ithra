import { activityStars,craftLimit,level,professionRank,skillCurve,workPeriod,workXP } from '../core/formulas.js'
import { countButtons } from './stage.js'
import { el,icon,fmt } from './common.js'

// One card layout for every profession. Selecting a card previews it.
// The round button starts, pauses or resumes that activity straight away.
function pointsFor(s,d,skill,a){
  const guild=d.tools[skill]?professionRank(s,d,skill).current:null
  return guild?workXP(a,guild):a.xp
}
export function workBoard(s,d,skill,{entries,attr,selected,blocked=()=>'',note=()=>''}){
  const rank=level(s.xp[skill],false,skill),capped=rank>=d.skills[skill].cap
  const list=entries.slice().sort((x,y)=>(x[1].level||1)-(y[1].level||1))
  const info=list.map(([id,a])=>{
    const ms=workPeriod(a,s,d),points=pointsFor(s,d,skill,a),limit=a.inputs?craftLimit(s,a,id):Infinity
    const picture=skill==='wayfinding'?d.items[Object.keys(a.items)[0]].icon:a.icon
    return {id,a,ms,limit,picture,name:a.label||d.items[id]?.name||a.name,need:a.level||1,why:blocked(id,a),rate:capped?0:points*3600000/ms}
  })
  const open=info.filter(x=>x.need<=rank),shut=info.filter(x=>x.need>rank)
  const best=open.filter(x=>!x.why&&x.limit>0&&x.rate).sort((x,y)=>y.rate-x.rate)[0]
  const steps=d.professionMastery.stars
  const card=x=>{
    const {id,a}=x,running=s.running&&s.active===id,paused=!s.running&&s.active===id
    const stars=activityStars(d,s.counts[id]),base=steps[stars-1]||0,goal=steps[stars]
    const progress=goal?100*(s.counts[id]-base)/(goal-base):100
    const stock=note(id)||(a.inputs?(x.why||(x.limit?fmt(x.limit)+' ready':'Missing items')):fmt(s.items[Object.keys(a.items||{})[0]||id]||0)+' in bag')
    const idle=!running&&(x.why||!x.limit)
    return `<div class="workCell${running?' going':''}${idle?' short':''}">
      <button class="workCard" ${attr(id)} aria-pressed="${id===selected}">
        <span class="workArt">${icon(x.picture,64)}${x===best&&open.length>1?'<em>Best XP</em>':''}</span>
        <span class="workText"><b>${x.name}</b><span>${x.rate?fmt(Math.round(x.rate))+' XP/h<i> · ':'<i>'}${+(x.ms/1000).toFixed(1)}s</i></span><small>${stock}</small></span>
        <span class="workStars" title="${stars} of ${steps.length} mastery stars · ${fmt(s.counts[id],false)} done"><i style="width:${progress}%"></i><small>${stars}★</small></span>
      </button>
      ${idle?'':`<button class="workGo${running?' stop':''}" data-route="${id}" title="${running?'Pause':paused?'Resume':'Start'} · ${x.name}" aria-label="${running?'Pause':paused?'Resume':'Start'} ${x.name}">${icon(running?'pause':'play',16)}</button>`}
    </div>`
  }
  const next=shut[0],curve=skillCurve(skill)
  const upcoming=next?`<div class="workCell locked"><button class="workCard" ${attr(next.id)} aria-pressed="${next.id===selected}">
      <span class="workArt">${icon(next.picture,64)}</span>
      <span class="workText"><b>${next.name}</b><span><i>Unlocks at level</i><em>Level</em> ${next.need}</span><small>${fmt(curve[next.need]-s.xp[skill])} XP to go</small></span>
      <span class="workStars"><i style="width:${100*s.xp[skill]/curve[next.need]}%"></i></span></button></div>`:''
  const later=shut.slice(1).map(x=>`<button class="laterTile" ${attr(x.id)} aria-pressed="${x.id===selected}" title="${x.name} · Level ${x.need}" aria-label="${x.name}, level ${x.need}">${icon(x.picture,34)}<small>Lv. ${x.need}</small></button>`).join('')
  return `<div class="workGrid">${open.map(card).join('')}${upcoming}</div>${later?`<div class="laterRow"><small>Later</small>${later}</div>`:''}`
}
export function workCounts(s,d,skill,id){
  const a=d.actions[id],rank=level(s.xp[skill],false,skill)
  if(rank<(a.level||1))return ''
  const goal=rank<d.skills[skill].cap?{level:rank+1,left:skillCurve(skill)[rank+1]-s.xp[skill]}:null
  return countButtons(s,d,id,pointsFor(s,d,skill,a),goal)
}
// The phone's first tab: every skill on one screen instead of a long menu.
export function skillsPage(s,d,groups){
  el('skills').innerHTML=`<div class="skillHead"><h1>Skills</h1></div>${groups.map(([title,ids])=>`<h2 class="skillGroup">${title}</h2><div class="skillTiles">${ids.filter(id=>d.skills[id]).map(id=>{
    const rank=level(s.xp[id],false,id),curve=skillCurve(id),cap=rank>=d.skills[id].cap
    const running=s.running&&d.actions[s.active]?.skill===id
    return `<button data-page="${{adventuring:'hunts',wayfinding:'home'}[id]||id}" data-hue="${id}" class="${running?'training':''}">${icon('ui-'+id,44)}<b>${d.skills[id].name}</b><strong>${rank}</strong><i style="width:${cap?100:100*(s.xp[id]-curve[rank])/(curve[rank+1]-curve[rank])}%"></i></button>`
  }).join('')}</div>`).join('')}`
}
