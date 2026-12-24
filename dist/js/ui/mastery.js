import { el,icon,fmt,coins } from './common.js'
import { masteryLevel,masteryGoal,pointBudget,buildRanks,technique } from '../core/formulas.js'

export function talentPage(s,d){
  const job=technique(d,s),r=s.training[s.role]
  const trainer='<button data-page="city" data-stall="training">Training Quarter</button>'
  const header='<div class="skillHead"><h1>Mastery &amp; talents</h1></div><button data-page="guild">Profession mastery</button>'
  if(!s.job){
    el('mastery').innerHTML=header+`<div class="frame lockedPath">${icon('seal',44)}<h2>Earn a specialization</h2>
      <p>Train a technique at class level 3. At level 10, complete a trial in Highmere to begin earning mastery.</p>
      ${trainer} <button data-page="classes">Classes</button></div>`
    return
  }
  const xp=s.mastery[s.job]||0,lv=masteryLevel(xp),next=masteryGoal(lv+1)
  const ranks=buildRanks(s),budget=pointBudget(r.xp),spent=ranks.reduce((a,b)=>a+b,0)
  const busy=s.running&&d.actions[s.active]?.foe
  const path=d.paths[s.job]
  function node(branch,row){
    const i=branch*2+row,rank=ranks[i],locked=row&&ranks[i-1]<2
    const name=branch===2&&!row?path[0]:d.trees[branch][1+row*2]
    return `<button data-talent="${i}" ${busy||locked||rank===3||spent===budget?'disabled':''} class="talentNode ${rank?'invested':''}">
      ${icon(['gear-knife','gear-vest','star','helm','gear-charm','seal'][i],32)}
      <b>${name}</b><span>${d.trees[branch][2+row*2]} per rank</span>
      <small>${locked?'Requires 2 ranks above':rank+' / 3'+(rank<3&&spent<budget?' · +1':'')}</small></button>`
  }
  el('mastery').innerHTML=header+`<div class="pathLayout">
    <article class="frame school"><div class="classArt ${s.role}"><div><h2>${job.name}</h2><span>${lv===100?path[3]:'Mastery '+lv+' / 100'}</span></div></div>
    <div class="lessons"><div class="between"><b>${job.ability} · ${job.damage}%</b><small>${lv===100?'Max':fmt(next-xp,false)+' XP left'}</small></div>
    <div class="schoolXP"><i style="width:${lv===100?100:100*(xp-masteryGoal(lv))/(next-masteryGoal(lv))}%"></i></div>
    ${d.masterySteps.map(([n,label])=>`<div class="pathStep ${lv>=n?'earned':''}"><b>${n}</b><span>${n===10?path[1]+' · +15% against fresh targets':n===40?path[2]+' · +30% at half HP or below':label}</span>${icon(lv>=n?'star':'lock',16)}</div>`).join('')}
    <small>Earn half of base Combat XP toward your active path. Opening and finishing attacks replace a ready special based on the first living enemy.</small></div></article>
    <article class="frame branches"><div class="between"><h2>${d.classes[s.role].name} talents</h2><b>${budget-spent} / ${budget} points left</b></div>
    <p>One point at class level 10, then one every five levels. Each specialization keeps its own build.</p>
    ${busy?'<button data-pause-training>Pause combat to spend points</button>':''}
    <div class="talentTree">${d.trees.map(([name],i)=>`<div><h3>${name}</h3>${node(i,0)}<i></i>${node(i,1)}</div>`).join('')}</div>
    <div class="between">${trainer}<button data-respec ${busy||!spent||s.copper<500?'disabled':''}>Reset · ${coins(500)}</button></div>
    <h3>Learned paths</h3>${Object.entries(s.training).flatMap(([key,t])=>t.known.map(id=>`<div class="between pathRecord"><span>${d.classes[key].jobs[id].name}${s.job===id?' · Active':''}</span><b>Mastery ${masteryLevel(s.mastery[id])}</b></div>`)).join('')}</article>
  </div>`
}
