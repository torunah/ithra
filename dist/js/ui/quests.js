import { questTally,questInReach,questNeeds,questStatus,regionProgress } from '../systems/quests.js'
import { icon,coins,el } from './common.js'

const questLabels={offer:'Available',active:'In progress',ready:'Return for reward',done:'Completed'}
function questState(s,data){
  const list=Object.entries(data.quests||{}).filter(([,q])=>!q.local).map(([id,q])=>({...questStatus(s,id,q),goal:q.goal,whole:q.whole,near:questInReach(s,data,q)}))
  const active=list.filter(x=>x.stage==='active')
  return {ready:list.filter(x=>x.stage==='ready').length,active,offer:!active.length&&list.some(x=>x.stage==='offer'&&x.near)}
}
export function questBadge(s,data){
  const {ready,active,offer}=questState(s,data)
  el('questBadge').textContent=ready?ready+' ready':active.length>1?active.length+' active':active.length?questTally(active[0],active[0].count).replaceAll(' ',''):offer?'!':'✓'
}
// A quest can be handed in, or nothing is accepted and a new one is within reach.
export function questsWaiting(s,data){
  const {ready,offer}=questState(s,data)
  return ready>0||offer
}
const questGate=(d,q)=>{const need=questNeeds(d,q);return d.skills[need.skill].name+' '+need.level}
export function chapterMap(s,d){
  return `<section class="roadMap"><div class="between"><h2>${icon('scroll',24)} The Bell Road</h2><b>${s.seals.length} / ${Object.keys(d.campaign).length} seals</b></div>
    <p>${s.quests.road==='done'?'Finish either starting road to continue to Amber Downs. Both roads remain playable.':'Start with The Last Cart Home. Then choose Briarwood Vale or Redstone Reach.'} At Combat 26, start Claws on the Line in Highmere for the Eastern Marches. At Combat 41, accept A Sun Below in Highmere for the Northroad.</p>
    <div class="roadStops">${Object.entries(d.campaign).map(([key,c])=>{
      const p=regionProgress(s,d,key)
      const next=d.quests[p.next],early=next&&!questInReach(s,d,next)
      const stage=next?questStatus(s,p.next,next).stage:'done',status=stage==='offer'&&early?'locked':stage
      return `<button data-preview="${key}" class="${p.claimed?'sealed':status}" title="View ${d.zones[key].name} in World Zones">
        <img class="pixel" src="art/${d.zones[key].art}.png" alt="">
        <b>${d.zones[key].name}</b>
        <small>${p.claimed?'◆ Sealed':p.complete?'Claim seal':stage==='offer'&&early?questGate(d,next):status==='locked'?'Locked story':p.story+' / '+c.steps.length+' quests'}</small></button>`
    }).join('')}</div></section>`
}
function questCard(s,data,id,vendor,asking){
  const q=data.quests[id],{stage,count}=questStatus(s,id,q)
  const keeper=data.city.vendors[q.vendor],item=data.items[q.item],target=data.actions[q.actions[0]]
  const talk=asking===id
  const chapter=q.chapter||(q.zone?data.campaign[q.zone].steps:['copper','tinBell','ironBell'])
  const line=q.line||(q.zone?data.zones[q.zone].name:id==='road'?'The Bell Road':'Bren’s forge')
  const step=id==='road'?'Prologue':(chapter.indexOf(id)+1)+' / '+chapter.length
  const action=stage==='offer'?'accept':stage==='ready'?'claim':''
  return `<article class="questCard ${stage}">
    <div class="between"><small>${line} · ${step}</small><b>${questLabels[stage]}</b></div>
    <div class="questTitle">${icon(q.icon,40)}<div><h2>${q.title}</h2><small>${keeper.keeper} · ${keeper.name}</small></div></div>
    <blockquote>“${talk?q.answer:q[stage]}”</blockquote>
    <div class="between"><strong>${q.objective}</strong><b>${questTally(q,count)}</b></div>
    <small>${data.skills[target.skill].name} Lv. ${target.foe?.level||target.level}</small>
    <div class="questTrack"><i style="width:${100*count/q.goal}%"></i></div>
    <div class="questPay">${stage==='done'?'Received':'Reward'} ${coins(q.copper,false)} ${icon(item.icon,22)} ${q.quantity} × ${item.name}</div>
    <div class="questChoices">
    ${vendor?`<button data-ask="${id}">${talk?'Back to conversation':q.question}</button>`:`<button data-page="city" data-stall="${q.vendor}">Talk to ${keeper.keeper.split(' ')[0]}</button>`}
    ${action?`<button class="primary" data-quest="${id}" data-verb="${action}" ${vendor?'':'data-board="true"'}>${action==='accept'?'Accept quest':'Claim reward'}</button>`:''}
    ${stage==='active'?`<button class="primary" data-objective="${id}">${q.destination} →</button>`:''}
    </div></article>`
}
export function questPanel(s,data,vendor,asking){
  const order=['ready','active','offer','done']
  const quests=Object.keys(data.quests).filter(id=>!data.quests[id].local&&(!vendor||data.quests[id].vendor===vendor))
    .map(id=>({id,stage:questStatus(s,id,data.quests[id]).stage})).filter(q=>q.stage!=='locked')
    .sort((a,b)=>order.indexOf(a.stage)-order.indexOf(b.stage))
  const early=quests.filter(q=>q.stage==='offer'&&!questInReach(s,data,data.quests[q.id])).sort((a,b)=>questNeeds(data,data.quests[a.id]).level-questNeeds(data,data.quests[b.id]).level)
  const live=quests.filter(q=>q.stage!=='done'&&!early.includes(q)),done=quests.filter(q=>q.stage==='done')
  const cards=rows=>rows.map(q=>questCard(s,data,q.id,vendor,asking)).join('')
  const later=early.length?`<section class="laterQuests"><h2>Later quests</h2>${early.map(({id})=>{const q=data.quests[id];return `<div>${icon(q.icon,28)}<b>${q.title}</b><small>${q.line||(q.zone?data.zones[q.zone].name:data.city.name)}</small><span>${questGate(data,q)}</span></div>`}).join('')}</section>`:''
  if(vendor)return cards(live)
  return `${chapterMap(s,data)}<div class="questList">${cards(live)||'<p>No new quests at your level yet. Keep training and check back.</p>'}</div>
    ${later}
    ${done.length?`<details class="chronicle"><summary>Completed quests · ${done.length}</summary><div class="questList">${cards(done)}</div></details>`:''}`
}

export function regionBanner(s,d,key,p){
  const c=d.campaign[key],q=d.quests[p.next]
  let hint='Story complete · Finish the remaining hunts below.'
  if(q){
    const status=questStatus(s,p.next,q)
    hint=status.stage==='locked'?'First finish '+q.requires.map(k=>d.quests[k].title).join(' or '):
      q.title+' · '+(status.stage==='active'?status.count+' / '+q.goal:status.stage==='offer'&&!questInReach(s,d,q)?questGate(d,q):questLabels[status.stage])
  }
  return `<div class="sealBanner">
    ${key==="zenith"&&s.quests.zenith3==="done"?'<button class="wide" data-page="dungeons">The Sunless Court · Adventuring 60 →</button>':''}
    <div class="between"><strong>${icon('seal',23)} ${p.claimed?'Sealed':p.complete?'Seal ready':p.done+' / '+p.total+' objectives'}</strong>
    <small>Story ${p.story} / ${c.steps.length} · Hunts ${p.done-p.story} / ${p.goals.length}</small></div>
    <div class="questTrack"><i style="width:${100*p.done/p.total}%"></i></div>
    <div class="between"><span>${p.complete?(p.claimed?'Seal collected':'All objectives complete'):hint}</span>
    ${p.complete&&!p.claimed?`<button class="primary" data-seal-zone="${key}">Claim seal ${coins(c.purse,false)}</button>`:`<button data-page="city" data-stall="quests">${p.claimed?'Quest log':'Quests · Seal '+coins(c.purse,false)}</button>`}</div>
  </div>`
}
