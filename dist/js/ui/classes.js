import { heroTitle } from '../systems/achievements.js'
import { el,coins,fmt } from './common.js'

const sigils={
  pierce:'M3 21 20 4M12 5 21 3 19 12M4 13 10 7M11 20 17 14',
  rain:'M3 5 9 11 3 17M9 5 15 11 9 17M15 5 21 11 15 17',
  sunder:'M2 22 9 15M4 11 13 20M7 13 17 3 22 2 21 7 11 17',
  cyclone:'M5 6Q16 -3 22 11Q12 2 6 12ZM18 17Q7 27 2 13Q12 22 18 12Z',
  ember:'M12 2C14 9 23 10 19 18Q12 26 5 18Q2 12 8 8L9 13Q14 9 12 2ZM12 14 10 18 13 21 15 18Z',
  storm:'M12 2 4 14 12 13 9 23 21 8 13 9 16 2Z'
}
export function emblem(job){
  return `<span class="emblem ${job.effect}"><svg width="26" height="26" viewBox="0 0 24 24" shape-rendering="crispEdges" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sigils[job.effect]}"/></svg></span>`
}
export function describe(job){
  return job.damage+'% damage'+(job.targets>1?' to each enemy':' to one enemy')+' · '+job.cooldown/1000+'s cooldown'
}
import { classCurve, level,xpProgress,masteryLevel,masteryPower,buildRanks } from '../core/formulas.js'

import { heroStats } from '../systems/organizer.js'

function heroSummary(s,d,key){
  const {xp,health,hp,slots}=heroStats(s,d,key)
  const {rank,goal,ratio}=xpProgress(xp,s.options.virtual,'adventuring')
  return `<div class="heroVitals"><div class="between"><b>Combat ${rank}</b><small>${goal?fmt(goal-xp,false)+' XP left':'Max level'}</small></div>
    <div class="schoolXP"><i style="width:${100*ratio}%"></i></div>
    <div class="between"><small>${hp} / ${health} HP</small><small>${slots} / ${Object.keys(d.slots).length} equipped</small></div>
    <div class="schoolXP healthLine"><i style="width:${100*hp/health}%"></i></div></div>`
}
function schoolCard(s,d,key,city){
  const c=d.classes[key],r=s.training[key],active=s.role===key,rules=d.training
  const [teacher,quote,skill,solo,pack]=rules.mentors[key]
  const lv=r?level(r.xp,false,'class'):0,next=rules.lessons[r?.rank||0],max=lv===rules.cap
  const busy=s.running&&d.actions[s.active]?.foe
  const button=(verb,label,id='',locked=false)=>`<button data-role="${key}" data-train="${verb}" data-path="${id}" ${busy||locked?'disabled':''} class="${verb==='abandon'?'':'primary'}">${label}</button>`
  const fee=s.role?rules.fee:0
  let action=''
  if(!s.role)action=button('learn','Choose '+c.name)
  else if(!city&&r&&!active)action=button('use','Switch to '+c.name)
  else if(!city)action=`<button data-page="city" data-stall="training">${active?'Visit trainer':'Learn in Highmere'}</button>`
  else if(!r)action=button('learn','Learn '+c.name+' '+coins(fee,false),'',s.copper<fee)
  else if(!active)action=button('use','Switch to '+c.name)
  else if(next)action=button('lesson',(r.rank?'Rank '+(r.rank+1)+' · +'+next[2]+'%':'Train '+skill)+' · Lv. '+next[0]+' '+coins(next[1],false),'',lv<next[0]||s.copper<next[1])
  const paths=Object.entries(c.jobs).map(([id,j])=>{
    const earned=r?.known.includes(id),trial=r?.trial===id,goal=rules.trials[j.targets]
    let control=''
    if(city&&active){
      if(earned&&id!==s.job)control=button('switch','Equip',id)
      else if(trial)control=r.progress===goal.total?button('finish','Complete trial',id):button('abandon','Abandon trial',id)
      else if(!earned&&!r.trial&&lv>=rules.trialLevel&&r.rank)control=button('start','Accept trial',id)
    }
    const mastery=masteryLevel(s.mastery[id])
    const damage=j.damage+(r?.rank?rules.lessons[r.rank-1][2]:0)+masteryPower(mastery)+buildRanks(s,id)[4]*5
    const title=j.targets===1?solo:pack
    return `<div class="discipline">${emblem(j)}<div><b>${j.name}</b> · ${earned?r.selected===id?'Selected':'Learned':trial?r.progress+' / '+goal.total:'Lv. '+rules.trialLevel}
      <small title="${describe({...j,damage})}">${j.ability} · ${damage}% × ${j.targets}${earned?' · Mastery '+mastery:''}</small></div>
      ${!earned&&(trial||city&&active)?`<small><strong>${title}</strong> · Kill ${goal.total} level ${goal.minimum}+ enemies in ${j.targets===1?'Solo':'Pack ×3'} mode in World Zones.</small>`:''}
      ${control}</div>`
  }).join('')
  return `<section class="frame profession school ${active?'enrolled':''}">
    <div class="classArt ${key}"><div><h2>${c.name}</h2><span>${active?'Active · ':''}${c.style}</span></div></div>
    <div class="lessons">
      ${r&&heroTitle(s,d,key)?'<div class="titleInk">'+heroTitle(s,d,key)+'</div>':''}
      ${r?heroSummary(s,d,key):''}
      <div class="mentor"><b>${c.passive.name} · Passive</b><small>${c.passive.text}</small></div>
      ${city?`<div class="mentor"><b>${teacher}</b><small>“${quote}”</small></div>`:''}
      ${r?`<div class="between"><b>Class ${lv} / ${rules.cap}</b><small>${max?'Max level':fmt(classCurve[lv+1]-r.xp,false)+' XP left'}</small></div><div class="schoolXP"><i style="width:${max?100:100*xpProgress(r.xp,false,'class').ratio}%"></i></div>`:''}
      <small>${c.attack} · ${r?.rank?(c.jobs[r.selected]?.ability||skill)+' · Rank '+r.rank:'Lv. 3 · '+skill}</small>
      ${action}
      ${paths}
    </div></section>`
}
export function schoolRoster(s,d,city){
  return `<div class="roster">${Object.keys(d.classes).map(k=>schoolCard(s,d,k,city)).join('')}</div>`
}
export function classPicker(s,d){
  el('classes').innerHTML=`<div class="skillHead"><h1>${s.role?'Hero roster · '+Object.keys(s.training).length+' / '+Object.keys(d.classes).length:'Choose your class'}</h1></div>
    <p class="rosterIntro">${s.role?'Each hero keeps their Combat XP, class training, health and gear. Your bag, coins, professions and world progress are shared. Switching heroes ends a paused encounter.':'Your first class is free. Learn the others later in Highmere.'}</p>
    <div class="rosterTools">
    ${s.role?'<button class="primary" data-page="mastery">Mastery &amp; talents</button>':''}
    ${s.running&&d.actions[s.active]?.foe?'<button data-pause-training>Pause combat to switch</button>':''}
    ${s.role?'<button data-wardrobe="yes">Class loadouts</button>':''}
    </div>
    ${schoolRoster(s,d,false)}
    <p>Class XP starts at 75% of base Combat XP, before Combat level penalties. Foes 6 levels below your class give half credit, and those 11 below give a quarter.</p>
    ${s.role?'<button data-page="back">Back to game</button>':''}`
}
export function trainingQuarter(s,d){
  return `<div class="counter between"><h2>Training Quarter</h2>${coins(s.copper,false,true)}</div>
  <div class="tutorHint">${s.running&&d.actions[s.active]?.foe?'<button data-pause-training>Pause combat to train</button>':'New heroes start at Combat 1 with empty slots. Train at class level 3 and take a trial at 10. Switching heroes ends a paused encounter.'}</div>
  ${schoolRoster(s,d,true)}`
}
