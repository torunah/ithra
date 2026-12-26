import { fortPerks,fortRank,level } from '../core/formulas.js'
import { fortNeeds,fortOffer,fortOpen,nextStage } from '../systems/fort.js'
import { questInReach,questStatus } from '../systems/quests.js'
import { buildingCost } from './cottage.js'
import { dungeonCard } from './dungeons.js'
import { el,icon,coins,modal,timeText } from './common.js'

const fortArt=file=>new URL('art/fort-'+file+'.png',document.baseURI).href
// Each sheet has seven frames: ruin, then a building site and a finished picture for every level.
export function fortFrame(s,key){
  const rank=fortRank(s,key)
  return s.fort.paid.includes(key)?rank*2+1:rank*2
}
export function fortSprite(d,key,frame,extra=''){
  const [,,w,h]=d.fort.buildings[key].box
  return `<i class="fortSprite ${extra}" style="aspect-ratio:${w}/${h};background-image:url('${fortArt(key)}');background-position:${frame/6*100}% 0"></i>`
}
// Grey while the hall is a ruin, daylight while you build, and dusk with every lamp lit at the end.
function fortLight(s){
  const hall=fortFrame(s,'hall')
  return hall>5?3:hall>2?2:hall?1:0
}
// Percentages keep every piece in place at any width.
const place=([x,y,w,h])=>`left:${x/3.6}%;top:${y/1.6}%;width:${w/3.6}%;height:${h/1.6}%`
// A builder hammers at the foot of the wall and another fetches planks from the pile in the yard.
// The tower stands behind the kitchen, so its planks come through the gap beside it.
function fortCrew(key,[x,y,w,h]){
  const foot=y+h-16,middle=x+w/2,fromRight=middle<196,[px,py]=key==='tower'?[84,122]:[196,126]
  const walker=fromRight?middle+4:middle-22,walk=`--dx:${(px-walker)/.18}%;--dy:${(py-foot)/.18}%`
  return `<span class="fortWorker" style="${place([middle-(fromRight?20:-2),foot,18,18])}"><i></i></span>
    <span class="fortWalker" style="${place([walker,foot,18,18])};${walk}"><i class="laden"></i><i class="empty"></i></span>
    ${[[-8,-4],[w/2-18,-h*.45],[w-26,-4]].map(([dx,dy],i)=>`<span class="fortPuff puff${i}" style="${place([x+dx,y+h-22+dy,36,24])}"></span>`).join('')}`
}
function fortBurst([x,y,w,h]){
  const wide=Math.max(w*1.35,64),tall=wide*64/104
  return `<span class="fortBurst passing" style="${place([x+w/2-wide/2,y+h-tall*.95,wide,tall])}"></span>`
}
const relit=s=>s.quests.fort4==='done'&&fortRank(s,'tower')===3
// Cold lanterns wait in the trees until the tower burns again. Places are [x,y] in the scene.
function fortLights(s){
  if(relit(s))return `<span class="fortGlow"></span><span class="fortFire" style="${place([79.5,16,13,11])}"></span>`
  return fortRank(s,'tower')?[[28,88],[12,104],[338,92],[350,110],[6,84]].map(([x,y],i)=>`<span class="coldLight" style="${place([x,y,3,3])};--wait:${i*1.7}s"></span>`).join(''):''
}
// before holds what the picture showed last. Changed buildings swap inside a cloud of dust.
export function fortScene(s,d,labels=false,before=null){
  const light=fortLight(s),buildings=Object.entries(d.fort.buildings),active=d.actions[s.active]?.fort
  const changed=before?buildings.filter(([key])=>before.frames[key]!==fortFrame(s,key)):[]
  const fade=layer=>before&&before.light!==light?`<img class="fortFade passing" src="${fortArt(layer+before.light)}" alt="">`:''
  return `<div class="fortScene"><img src="${fortArt('back'+light)}" alt="">${fade('back')}
    ${buildings.map(([key,b])=>{
      const frame=fortFrame(s,key),swap=changed.some(([id])=>id===key)
      return `<span style="${place(b.box)}">${swap?fortSprite(d,key,before.frames[key],'leaving passing'):''}<span class="fortNow${swap?' arriving':''}">${fortSprite(d,key,frame)}${frame%2?`<span class="fortRise" data-rise="${key}">${fortSprite(d,key,frame+1)}</span>`:''}</span></span>`
    }).join('')}
    <img src="${fortArt('front'+light)}" alt="">${fade('front')}${fortLights(s)}
    ${active?fortCrew(active,d.fort.buildings[active].box):''}${changed.map(([,b])=>fortBurst(b.box)).join('')}
    ${labels?Object.entries(d.fort.buildings).map(([key,b])=>`<button data-fort-view="${key}" style="${place(b.box)}" aria-label="${b.name}, level ${fortRank(s,key)}" title="${b.name} · Level ${fortRank(s,key)}"></button>`).join(''):''}</div>`
}
// The picture stays in place between steps, so its animations never restart.
const pictures={}
export function paintFort(s,d,id,labels=false){
  const host=el(id),active=d.actions[s.active]?.fort||''
  const frames=Object.fromEntries(Object.keys(d.fort.buildings).map(key=>[key,fortFrame(s,key)])),light=fortLight(s)
  const look=JSON.stringify([light,frames,active,labels,relit(s)])
  if(host.dataset.look!==look){
    const before=host.dataset.look?pictures[id]:null
    host.innerHTML=fortScene(s,d,labels,before)
    host.dataset.look=look
    pictures[id]={light,frames}
    // Clear finished clouds, or they would play again when the page is shown again.
    if(before)setTimeout(()=>host.querySelectorAll('.passing').forEach(node=>node.remove()),1600)
  }
  host.classList.toggle('idle',!s.running)
  for(const node of host.querySelectorAll?.('[data-rise]')||[]){
    const next=nextStage(s,d,node.dataset.rise),tall=d.fort.buildings[node.dataset.rise].box[3]
    // Whole pixel rows only, from the ground up.
    if(next)node.style.setProperty('--rise',100*Math.floor(tall*next.done/next.steps)/tall+'%')
  }
}
export function fortGain(d,key,rank){
  const b=d.fort.buildings[key],n=fortPerks[key]?.[rank-1]
  if(key==='hall')return rank?'Allows level '+rank+' buildings':'No bonus yet'
  if(key==='tower')return rank?'Opens '+d.dungeons['siege'+rank].name:'No battles yet'
  if(!rank)return 'No bonus yet'
  return key==='shop'?'Every '+n+'th craft is free':'+'+n+b.unit
}
const pips=rank=>`<span class="fortPips" aria-label="Level ${rank} of 3">${[1,2,3].map(n=>`<i class="${n<=rank?'on':''}"></i>`).join('')}</span>`
function needRow(s,next,need){
  const name=need.id==='coin'?coins(next.price,false):need.name,have=need.id==='coin'?'You have '+coins(s.copper,false):need.have
  const body=`<b>${name}</b><small>${need.met?'✓ ':''}${have}</small>`
  if(need.met||need.id==='coin')return `<div class="${need.met?'met':'unmet'}">${body}</div>`
  return `<button class="unmet" ${need.id==='hall'?'data-fort-view="hall"':`data-page="${need.id}"`}>${body}</button>`
}
function fortCard(s,d,key){
  const b=d.fort.buildings[key],rank=fortRank(s,key),next=nextStage(s,d,key),offer=fortOffer(s,d,key)
  const needs=fortNeeds(s,d,key,next),working=next&&s.active===next.id
  const share=next?.paid?Math.floor(100*next.done/next.steps):0
  const left=next&&timeText((next.steps-next.done)*d.fort.stepMs)
  return `<article class="frame fortCard" id="fort-${key}">
    <div class="fortHead"><span class="fortThumb">${fortSprite(d,key,fortFrame(s,key))}</span>
      <div><h2>${b.name}</h2>${pips(rank)}<b>${fortGain(d,key,rank)}</b></div></div>
    <p>${b.text}</p>
    ${key==='tower'&&rank?'<button data-fort-tab="battles">View battles →</button>':''}
    ${!next?'<strong class="fortDone">Finished</strong>':`<div class="fortNext"><small>Level ${rank+1}</small><b>${fortGain(d,key,rank+1)}</b></div>
    ${next.paid?`<div class="between"><b>${share}% built</b><small>${left} of work left</small></div><div class="questTrack"><i style="width:${share}%"></i></div>
      <button class="primary wide" data-fort-work="${next.id}">${icon(working&&s.running?'pause':'play',14)} ${working&&s.running?'Pause building':next.done?'Continue building':'Start building'}</button>`
    :`<div class="fortNeeds"><small>Requirements · ${needs.filter(need=>need.met).length} of ${needs.length} ready</small>${needs.filter(need=>!need.material).map(need=>needRow(s,next,need)).join('')}</div>${buildingCost(s,d,next,true)}
      <div class="between fortPrice"><small>${left} of work</small><button class="${offer.issue?'':'primary'}" data-fort-review="${key}" ${offer.issue?'disabled':''}>${offer.issue?'Not ready yet':'Review'}</button></div>`}`}
  </article>`
}
export function drawFort(s,d){
  const page=fortPage(s,d)
  // Unchanged parts stay as they are, so a button keeps its focus while the hero builds.
  for(const part of ['Head','Body']){
    const node=el('fort'+part)
    if(node.drawn!==page[part])node.innerHTML=node.drawn=page[part]
  }
  paintFort(s,d,'fortView',fortOpen(s,d))
}
let fortTab='build'
export function selectFortTab(tab){fortTab=tab==='battles'?'battles':'build'}
export function fortPage(s,d){
  const open=fortOpen(s,d),q=d.quests[d.fort.quest],{stage}=questStatus(s,d.fort.quest,q)
  const total=Object.keys(d.fort.buildings).reduce((n,key)=>n+fortRank(s,key),0),most=Object.keys(d.fort.buildings).length*d.fort.stages.length
  const rank=level(s.xp.wayfinding,false,'wayfinding')
  if(!open)return {Head:'<div class="skillHead"><h1>Larkhold</h1></div>',Body:`<section class="frame fortIntro"><h2>A ruin beyond Blackreed Fen</h2>
    <p>Somewhere past the fen stands a border fort that nobody has kept for years. Find it, then rebuild it one building at a time. All your heroes share it.</p>
    <p><b>${stage==='offer'?rank<d.fort.required?'Reach Adventuring '+d.fort.required+' to search for it. You are at '+rank+'.':'Bren in Highmere knows where to look.':stage==='ready'?'You found the gate. Tell Bren in Highmere.':'Gather in Blackreed Fen to search the old road.'}</b></p>
    ${stage==='active'?`<button class="primary" data-objective="${d.fort.quest}">Search Blackreed Fen →</button>`:stage==='ready'||questInReach(s,d,q)&&rank>=d.fort.required?`<button class="primary" data-page="city" data-stall="quests">${q.title} →</button>`:'<button data-page="home">Go adventuring →</button>'}</section>`}
  return {Head:`<div class="skillHead"><h1>Larkhold</h1><b>${total} / ${most} levels built</b></div>`,Body:`<div class="switch bookTabs fortTabs" role="group" aria-label="Larkhold">
      <button data-fort-tab="build" aria-pressed="${fortTab==='build'}">Buildings</button>
      <button data-fort-tab="battles" aria-pressed="${fortTab==='battles'}">${icon('ui-adventuring',18)} Battles</button></div>
    ${fortTab==='battles'?`<p class="fortHint">The Unlit still walk their rounds. Win every wave to earn supplies, marks and gear. Your hero repeats the battle, also while you are away.</p>
      <div class="fortBattles">${Object.entries(d.dungeons).filter(([,a])=>a.siege).map(([id,a])=>dungeonCard(s,d,id,a)).join('')}</div>`:`<p class="fortHint">Pay for a level, then your hero builds it. This also works while you are away. Select a missing material to plan a batch.</p>
    <div class="fortGrid">${['hall',...Object.keys(d.fort.buildings).filter(key=>key!=='hall')].map(key=>fortCard(s,d,key)).join('')}</div>`}`}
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
