import { el,icon,fmt } from './common.js'
import { xpProgress,level } from '../core/formulas.js'
import { questInReach,questStatus } from '../systems/quests.js'
import { raidProgress } from '../systems/raids.js'
import { legacyPoints } from '../systems/legacy.js'

export function expeditionHud(s,d){
  const {ratio,detail}=raidProgress(s,d),a=d.raids[s.raids.active]
  el('zone').textContent=a.party?'Raid team':'World boss'
  el('current').textContent=a.name
  el('follow').title='View expedition'
  el('timer').textContent=detail
  el('progress').style.transform='scaleX('+ratio+')'
  el('progress').parentNode.setAttribute('aria-valuenow',Math.floor(ratio*100))
  el('rates').textContent=s.raids.runs+' wins · '+(s.raids.repeat?'Repeating':'Single run')
  const stop=el('pause')
  stop.hidden=false
  stop.innerHTML=icon('x',16)
  stop.title='Withdraw and lose current attempt'
  stop.setAttribute('aria-label',stop.title)
}

// All prompts come from saved progress. Opening a destination never starts a fight.
export function journeyPage(s,d){
  const rank=level(s.xp.adventuring,false,'adventuring')
  const routes=level(s.xp.wayfinding,false,'wayfinding')
  const current=d.zones[s.zone]
  const zone=current&&rank<=current.range[1]&&rank>=current.range[0]?current:
    Object.values(d.zones).filter(z=>z.range[0]<=rank).sort((a,b)=>b.range[0]-a.range[0])[0]
  const roster=Object.entries(d.classes).map(([id,c])=>{
    const hero=s.training[id],xp=id===s.role?s.xp.adventuring:s.reserves[id]?.xp||0
    const {rank,ratio}=xpProgress(xp,false,'adventuring')
    const job=hero&&c.jobs[hero.selected]
    return `<button data-page="${hero?'classes':'city'}" data-stall="training">
      <img class="pixel" width="38" height="38" alt="" src="art/${id}.svg"><span>${c.name}<small>${hero?(job?.name||'In training'):'Recruit in Highmere'}</small></span>
      <b>${hero?'Lv. '+rank:'+'}</b><i style="width:${hero?100*ratio:0}%"></i></button>`
  }).join('')
  const link=(key,title,detail,attrs)=>`<button ${attrs}>${icon(key,29)}<span>${title}<small>${detail}</small></span>${icon('right',14)}</button>`
  const goals=[]
  if(!s.role)goals.push(link('helm','Choose a hero','Your first class is free','data-page="classes"'))
  const tasks=Object.entries(d.quests).map(([key,q])=>({...questStatus(s,key,q),q}))
  const pending=tasks.find(t=>t.stage==='ready')||tasks.find(t=>t.stage==='active')
  if(pending){
    const {stage,q,count}=pending
    goals.push(link('ui-quest',q.title,stage==='ready'?'Return for your reward':count+' / '+q.goal+' completed',q.local?'data-area-key="'+q.local+'"':'data-page="city" data-stall="quests"'))
  }else if(tasks.some(t=>t.stage==='offer'&&!t.q.local&&questInReach(s,d,t.q)))goals.push(link('ui-quest','Visit the quest board','New work in Highmere','data-page="city" data-stall="quests"'))
  if(rank<60)goals.push(link('ui-world','Explore '+zone.name,'Combat '+zone.range.join('–'),'data-hunts-key="'+Object.keys(d.zones).find(k=>d.zones[k]===zone)+'"'))
  if(routes<60)goals.push(link('compass','Train Adventuring','Level '+routes+' / 60 · unlock dungeon routes','data-page="home"'))
  if(!s.counts.cellar&&rank>=50&&rank<60)goals.push(link('ui-dungeons','The Amber Cellar',s.quests.briarwild3==='done'?'Six rooms · Combat 50':'Finish Prune the Crown in the Northroad','data-page="dungeons" data-mode="normal"'))
  if(!s.counts.court&&rank===60)goals.push(link('ui-dungeons','The Sunless Court',s.quests.zenith3==='done'?'Requires Adventuring 60':'Finish Let Evening Fall in the Northroad','data-page="dungeons" data-mode="normal"'))
  const target=s.raids.active||(rank<45?'flood':!s.counts.court?'veil':'spire')
  goals.push(link('boss-crown.png',d.raids[target].name,(target==='spire'?'Raid · Three heroes':'World boss · Solo')+' · Lv. '+d.raids[target].level,'data-expedition="'+target+'"'))
  const stamps=Object.keys(s.honours).length
  return `<div class="journeyWrap">
    <div class="journeyArt" style="background-image:linear-gradient(90deg,#08101ef5,#08101e88 50%,transparent),url(art/${zone.art}.png)">
      <small>AELVAR &nbsp; / &nbsp; ${s.seals.length} REGION SEALS</small>
      <h1>Your journey</h1><p>${s.role?d.classes[s.role].name+' · Combat '+rank:'Begin your first expedition'}</p>
      <button class="primary" data-page="hunts">${icon('ui-adventuring',23)} Combat</button>
    </div>
    <div class="journeyGrid"><section><h2>Next objectives</h2>${goals.join('')}</section>
    <section><h2>Hero roster <small>${Object.keys(s.training).length} / 3</small></h2>${roster}</section>
    <section><h2>Legacy</h2>
      ${link('ui-trophy',fmt(legacyPoints(s,d),false)+' legacy points','Factions, weapons and mounts','data-page="legacy"')}
      ${link('ui-book','Achievements',stamps+' / '+Object.keys(d.achievements).length+' earned','data-folio="awards"')}
      ${link('ui-dungeons','Expeditions',s.raids.clears+' victories · '+s.raids.losses+' defeats','data-page="raids"')}
    </section>
    <section><h2>Professions</h2><div class="journeyTrades">${Object.keys(d.tools).map(k=>`<button data-page="${k}" title="${d.skills[k].name}">${icon('ui-'+k,24)}${d.skills[k].name}<b>${level(s.xp[k],false,k)}</b></button>`).join('')}</div></section>
    </div></div>`
}
