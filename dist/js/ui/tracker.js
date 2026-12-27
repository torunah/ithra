import { questStatus,questTally } from '../systems/quests.js'
import { el,icon } from './common.js'

// Accepted quests beside the scene, so they stay in view on every page.
let trackerView=''
function questRoute(d,id,q,ready){
  if(ready)return q.local?`data-area-key="${q.local}"`:'data-page="city" data-stall="quests"'
  const a=d.actions[q.actions[0]]
  // Combat, building, mining and regional gathering open through the quest. Other work opens its recipe.
  return a.foe||a.fort||a.region||a.skill==='mining'?`data-objective="${id}"`:`data-resource="${q.actions[0]}"`
}
// The quest you are working on comes first, then finished ones, then whichever is closest to done.
export function trackedQuests(s,d){
  return Object.keys(s.quests).filter(id=>s.quests[id]!=='done'&&d.quests[id]).map(id=>{
    const q=d.quests[id],{stage,count}=questStatus(s,id,q),ready=stage==='ready'
    return {id,q,ready,part:count/q.goal,tally:ready?'Claim':questTally(q,count),now:s.running&&!ready&&q.actions.includes(s.active)}
  }).sort((a,b)=>b.now-a.now||b.ready-a.ready||b.part-a.part)
}
export function drawTracker(s,d){
  const list=trackedQuests(s,d),room=list.length>3?2:3
  const html=list.slice(0,room).map(x=>`<button class="tracked${x.ready?' ready':''}" ${questRoute(d,x.id,x.q,x.ready)} title="${x.q.title}">${icon('ui-quest',18)}<b>${x.q.title}</b><span>${x.tally}</span><i style="width:${Math.round(100*x.part)}%"></i></button>`).join('')+
    (list.length>room?`<button class="tracked more" data-page="city" data-stall="quests">${list.length-room} more quests</button>`:'')
  if(html===trackerView)return
  trackerView=html
  el('tracker').innerHTML=html
  el('tracker').hidden=!html
}
