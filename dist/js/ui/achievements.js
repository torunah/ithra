import { heroTitle,milestones } from '../systems/achievements.js'
import { el,icon,modal,fmt } from './common.js'

export function honourTabs(view){
  return `<div class="folioTabs honourTabs">
    <button data-folio="awards" aria-pressed="${view==='awards'}">Achievements</button>
    <button data-folio="titles" aria-pressed="${view==='titles'}">Titles</button>
    <button data-folio="log" aria-pressed="${view==='log'}">Records</button>
  </div>`
}
export function honourBook(s,d,view,group='all',missing=false,retain=false){
  const scroll=retain?el('dialog').scrollTop:0
  const titles=view==='titles',hero=d.classes[s.role]?.name,current=heroTitle(s,d)
  const all=Object.entries(d.achievements),values=milestones(s,d)
  const earned=all.filter(([key])=>s.honours[key])
  const groups=['all',...new Set(all.map(([,a])=>a.group))]
  const filters=groups.map(k=>`<button data-folio="awards" data-group="${k}" data-missing="${+missing}" aria-pressed="${group===k}">${k==='all'?'All':k}</button>`).join('')
  const score=([key,a])=>s.honours[key]?-1:values[a.metric]/a.goal
  const rows=titles?earned.sort((a,b)=>a[1].title.localeCompare(b[1].title)):
    all.filter(([key,a])=>(group==='all'||group===a.group)&&(!missing||!s.honours[key])).sort((a,b)=>score(b)-score(a))
  const cards=rows.map(([key,a])=>{
    const worn=s.titles[s.role]===key,done=s.honours[key]
    const n=done?a.goal:Math.min(a.goal,values[a.metric])
    return `<article class="honourRow ${done?'won':''} ${worn?'wearing':''}">
      <div class="honourIcon">${icon(a.icon,32)}</div>
      <div><b>${titles?a.title:a.name}</b><small>${titles?a.name+' · ':''}${a.objective}</small>
      ${titles?'':`<div class="honourTrack"><i style="width:${100*n/a.goal}%"></i></div><span class="titleInk">${a.title}</span>`}</div>
      ${done&&hero?`<button data-wear-title="${worn?'':key}" data-view="${view}" data-group="${group}" aria-label="${worn?'Remove':'Equip'} ${a.title}">${worn?'Remove':'Equip'}</button>`:
        `<strong>${done?'Earned':fmt(n,false)+' / '+fmt(a.goal,false)}</strong>`}</article>`
  }).join('')
  const blank=titles?'Complete an achievement to unlock your first title.':'All achievements in this group are complete.'
  modal('Achievements &amp; Titles',honourTabs(view)+`
    <div class="honourBanner">${icon('ui-trophy',44)}<div><small>${hero||'Select a hero to wear a title'}</small>
    <b>${current||'No title equipped'}</b></div><strong>${earned.length} / ${all.length}<small>Earned</small></strong></div>
    ${titles?'<p>Titles are cosmetic. All heroes on this save share unlocks and each can wear one title.</p>':
    `<div class="folioTabs">${filters}</div><div class="between"><small>${rows.length} achievements · Closest first</small><button data-folio="awards" data-group="${group}" data-missing="${+!missing}" aria-pressed="${missing}">${missing?'Show all':'Hide earned'}</button></div>`}
    <div class="honourList" data-view="${view}" data-group="${group}" data-missing="${+missing}">${cards||'<p>'+blank+'</p>'}</div>`)
  el('dialog').scrollTop=scroll
}
