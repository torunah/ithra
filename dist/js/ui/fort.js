import { fortPerks,fortRank,level } from '../core/formulas.js'
import { fortOffer,fortOpen,nextStage } from '../systems/fort.js'
import { questInReach,questStatus } from '../systems/quests.js'
import { buildingCost } from './cottage.js'
import { el,icon,coins,modal,timeText } from './common.js'

const fortArt=file=>new URL('art/fort-'+file+'.png',document.baseURI).href
// Each sheet has seven frames: ruin, then a building site and a finished picture for every level.
export function fortFrame(s,key){
  const rank=fortRank(s,key)
  return s.fort.paid.includes(key)?rank*2+1:rank*2
}
function fortSprite(d,key,frame){
  const [,,w,h]=d.fort.buildings[key].box
  return `<i class="fortSprite" style="aspect-ratio:${w}/${h};background-image:url('${fortArt(key)}');background-position:${frame/6*100}% 0"></i>`
}
// Grey while the hall is a ruin, daylight while you build, and dusk with every lamp lit at the end.
function fortLight(s){
  const hall=fortFrame(s,'hall')
  return hall>5?3:hall>2?2:hall?1:0
}
export function fortLook(s,d){
  return fortLight(s)+Object.keys(d.fort.buildings).map(key=>fortFrame(s,key)).join('')
}
// Percentages keep every piece in place at any width.
export function fortScene(s,d,labels=false){
  const light=fortLight(s),place=([x,y,w,h])=>`left:${x/3.6}%;top:${y/1.6}%;width:${w/3.6}%;height:${h/1.6}%`
  return `<div class="fortScene"><img src="${fortArt('back'+light)}" alt="">
    ${Object.entries(d.fort.buildings).map(([key,b])=>`<span style="${place(b.box)}">${fortSprite(d,key,fortFrame(s,key))}</span>`).join('')}
    <img src="${fortArt('front'+light)}" alt="">
    ${labels?Object.entries(d.fort.buildings).map(([key,b])=>`<button data-fort-view="${key}" style="${place(b.box)}" aria-label="${b.name}, level ${fortRank(s,key)}" title="${b.name} · Level ${fortRank(s,key)}"></button>`).join(''):''}</div>`
}
export function fortGain(d,key,rank){
  const b=d.fort.buildings[key],n=fortPerks[key]?.[rank-1]
  if(key==='hall')return rank?'Allows level '+rank+' buildings':'No bonus yet'
  if(key==='tower')return rank?'Ready for fort battles':'No bonus yet'
  if(!rank)return 'No bonus yet'
  return key==='shop'?'Every '+n+'th craft is free':'+'+n+b.unit
}
const pips=rank=>`<span class="fortPips" aria-label="Level ${rank} of 3">${[1,2,3].map(n=>`<i class="${n<=rank?'on':''}"></i>`).join('')}</span>`
function fortCard(s,d,key){
  const b=d.fort.buildings[key],rank=fortRank(s,key),next=nextStage(s,d,key),offer=fortOffer(s,d,key)
  const working=next&&s.active===next.id
  const share=next?.paid?Math.floor(100*next.done/next.steps):0
  const left=next&&timeText((next.steps-next.done)*d.fort.stepMs)
  return `<article class="frame fortCard" id="fort-${key}">
    <div class="fortHead"><span class="fortThumb">${fortSprite(d,key,fortFrame(s,key))}</span>
      <div><h2>${b.name}</h2>${pips(rank)}<b>${fortGain(d,key,rank)}</b></div></div>
    <p>${b.text}</p>
    ${!next?'<strong class="fortDone">Finished</strong>':`<div class="fortNext"><small>Level ${rank+1}</small><b>${fortGain(d,key,rank+1)}</b></div>
    ${next.paid?`<div class="between"><b>${share}% built</b><small>${left} of work left</small></div><div class="questTrack"><i style="width:${share}%"></i></div>
      <button class="primary wide" data-fort-work="${next.id}">${icon(working&&s.running?'pause':'play',14)} ${working&&s.running?'Pause building':next.done?'Continue building':'Start building'}</button>`
    :`${buildingCost(s,d,next,true)}
      <div class="between fortPrice"><span>${coins(next.price,false)}<small>${left} of work</small></span><button class="${offer.issue?'':'primary'}" data-fort-review="${key}" ${offer.issue?'disabled':''}>${offer.issue||'Review'}</button></div>`}`}
  </article>`
}
export function fortPage(s,d){
  const open=fortOpen(s,d),q=d.quests[d.fort.quest],{stage}=questStatus(s,d.fort.quest,q)
  const total=Object.keys(d.fort.buildings).reduce((n,key)=>n+fortRank(s,key),0),most=Object.keys(d.fort.buildings).length*d.fort.stages.length
  const rank=level(s.xp.wayfinding,false,'wayfinding')
  if(!open)return `<div class="skillHead"><h1>Larkhold</h1></div>${fortScene(s,d)}
    <section class="frame fortIntro"><h2>A ruin beyond Blackreed Fen</h2>
    <p>Somewhere past the fen stands a border fort that nobody has kept for years. Find it, then rebuild it one building at a time. All your heroes share it.</p>
    <p><b>${stage==='offer'?rank<d.fort.required?'Reach Adventuring '+d.fort.required+' to search for it. You are at '+rank+'.':'Bren in Highmere knows where to look.':stage==='ready'?'You found the gate. Tell Bren in Highmere.':'Gather in Blackreed Fen to search the old road.'}</b></p>
    ${stage==='active'?`<button class="primary" data-objective="${d.fort.quest}">Search Blackreed Fen →</button>`:stage==='ready'||questInReach(s,d,q)&&rank>=d.fort.required?`<button class="primary" data-page="city" data-stall="quests">${q.title} →</button>`:'<button data-page="home">Go adventuring →</button>'}</section>`
  return `<div class="skillHead"><h1>Larkhold</h1><b>${total} / ${most} levels built</b></div>${fortScene(s,d,true)}
    <p class="fortHint">Pay for a level, then your hero builds it. This also works while you are away. Select a missing material to plan a batch.</p>
    <div class="fortGrid">${['hall',...Object.keys(d.fort.buildings).filter(key=>key!=='hall')].map(key=>fortCard(s,d,key)).join('')}</div>`
}
export function reviewFort(s,d,key){
  const p=fortOffer(s,d,key)
  if(!p||p.issue)return
  modal(d.fort.buildings[key].name+' · Level '+p.rank,`<p>${fortGain(d,key,p.rank)}. ${timeText(p.steps*d.fort.stepMs)} of work.</p>${buildingCost(s,d,p,false)}
    <p>Price ${coins(p.price,false)}</p><p>Remaining balance ${coins(s.copper-p.price,false,true)}</p>
    <div class="buttons"><button data-close>Cancel</button><button class="primary" data-fort-pay="${key}" data-rank="${p.rank}">Pay and start building</button></div>`)
}
// Selecting a building in the picture shows its card.
export function showBuilding(key){
  const card=el('fort-'+key)
  card?.scrollIntoView?.({behavior:'smooth',block:'center'})
  card?.classList.add('spot')
}
