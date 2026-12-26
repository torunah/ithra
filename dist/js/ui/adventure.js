import { workBoard } from './board.js'
import { workPeriod } from '../core/formulas.js'
import { isResting } from '../systems/combat.js'
import { defeatText } from './survival.js'
import { dungeonCards } from './dungeons.js'
import { timerFill } from './timers.js'
import { prizeSummary } from './loot.js'
import { miningPeriod,attributes,fightStats,duration,rewards,xpProgress,balance } from '../core/formulas.js'
import { el,icon,coins,fmt,bar,modal,timeText } from './common.js'

const cycles=a=>Math.floor(3600000/duration(a))
export function routeCards(data) {
  return Object.entries(data.actions).filter(([,a])=>a.skill==='wayfinding'&&!a.region).map(([id,a])=>`
    <article class="frame route" id="card-${id}">
      <div class="scene" style="background-image:url(art/${a.icon}.png)">
        <span class="timing">${icon('clock',15)} ${duration(a)/1000}s</span>
      </div>
      <div class="routeContent">
        <h3>${a.name}</h3><p>${a.description}</p>
        <div class="rewards" id="pay-${id}"></div>
        <button data-route="${id}" id="btn-${id}" class="primary">Start</button>
      </div>
    </article>`).join('')
}
export function updateTimer(s,data) {
  const a=data.actions[s.active]
  if(a?.foe){
    const speed=fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
    el('timer').textContent=isResting(s.hunt)?'Resting':s.hunt.respawn?(a.siege?'Wave clear':a.rooms?'Room clear':'Victory'):((speed-s.elapsed)/1000).toFixed(1)+'s'
    timerFill(el('progress'),s.elapsed,speed,!s.hunt.respawn)
    return
  }
  const period=a?workPeriod(a,s,data):1
  if(a?.skill==='cooking'&&!el('cooking').hidden&&el('cookFill')?.dataset.recipe===s.active)timerFill(el('cookFill'),s.elapsed,period,true)
  if((a?.skill==='herbalism'||a?.skill==='alchemy'||a?.skill==='woodcutting'||a?.skill==='carpentry'||a?.skill==='enchanting')&&!el(a.skill).hidden){
    const fill=el(a.skill+'Fill')
    if(fill?.dataset.recipe===s.active)timerFill(fill,s.elapsed,period,true)
  }
  if(a?.skill==='jewels' && !el('jewels').hidden && el('jewelFill')?.dataset.recipe===s.active)timerFill(el('jewelFill'),s.elapsed,period,true)
  if(a?.skill==='smithing' && !el('smithing').hidden && el('smithFill')?.dataset.recipe===s.active)timerFill(el('smithFill'),s.elapsed,period,true)
  if(a?.skill==='fishing'&&!el('fishing').hidden&&el('fishFill')?.dataset.shoal===s.active)timerFill(el('fishFill'),s.elapsed,period,true)
  if(a?.skill==='mining' && !el('mining').hidden && el('mineFill')?.dataset.veinId===s.active)timerFill(el('mineFill'),s.elapsed,period,true)
  el('timer').textContent=a?((period-s.elapsed)/1000).toFixed(1)+'s':''
  timerFill(el('progress'),a?s.elapsed:0,period,Boolean(a))
  if(a?.skill==='wayfinding') timerFill(el('btn-'+s.active),s.elapsed,period,true,true)
}
export function showAdventure(s,data,history,hourly=false) {
  const a=data.actions[s.active], compact=s.options.compact
  const total=s.xp.wayfinding
  const {rank,goal,ratio}=xpProgress(total,s.options.virtual,'wayfinding')
  const limit=data.skills.wayfinding.cap
  if(!el('home').hidden){
    el('dungeonList').innerHTML=dungeonCards(s,data)
    el('regionWork').innerHTML=workBoard(s,data,'wayfinding',{entries:Object.entries(data.actions).filter(([,v])=>v.region),
      attr:id=>`data-area-key="${data.actions[id].region}" data-gather-site="yes" title="${data.actions[id].place} · ${data.zones[data.actions[id].region].name}"`,selected:s.active})
  }
  el('wallet').innerHTML=coins(s.copper,compact,true)
  el('level').innerHTML=rank+' <em>/ '+limit+'</em>'
  el('xp').textContent=fmt(total,compact)+(goal?' / '+fmt(goal,compact):'')+' XP'
  el('xp').title=fmt(total,false)+' total XP'
  el('percent').textContent=Math.floor(100*ratio)+'%'
  el('needed').textContent=goal?fmt(goal-total,compact):'Max'
  el('rate').textContent=goal&&a?.skill==='wayfinding'&&s.running?fmt(rewards(a,cycles(a)).xp,compact):'0'
  bar('levelBar',ratio)
  el('current').textContent=a?(s.defeat?'Defeated · ':s.running?'':'Paused · ')+a.name:'Idle · Find an activity'
  el('follow').title=a?'View current activity':'Find an activity'
  el('pause').hidden=!a
  el('pause').innerHTML=icon(s.running?'pause':'play',16)
  el('pause').title=s.running?'Pause activity':'Resume activity'
  el('pause').setAttribute('aria-label',el('pause').title)
  updateTimer(s,data)
  for(const [id,route] of Object.entries(data.actions)){
    if(route.skill!=='wayfinding'||route.region)continue
    const selected=id===s.active,active=selected&&s.running
    const pay=rewards(route,hourly?cycles(route):1)
    el('card-'+id).classList.toggle('selected',active)
    const b=el('btn-'+id)
    const label=active?'Pause':selected?'Resume':'Start'
    if(b.dataset.label!==label){
      b.dataset.label=label
      b.innerHTML=icon(active?'pause':'play',14)+label
    }
    el('pay-'+id).innerHTML=`<span class="xp">${icon('star',19)}${goal?'+'+fmt(pay.xp,compact)+' XP':'Max level'}</span>
      ${coins(pay.copper,compact)}
      ${Object.entries(pay.items).map(([k,n])=>`<span class="drop" title="${data.items[k].description}">${icon(data.items[k].icon,19)}${fmt(n,compact)} ${data.items[k].name}${n>1?'s':''}</span>`).join('')}`
  }
  const recent=el('recent'),top=recent.scrollTop
  recent.innerHTML=history.length?history.map(r=>`<div class="entry"><time>${r.time}</time><span>${data.actions[r.id].name} ${r.count>1?'×'+fmt(r.count,compact):''}</span><b>+${fmt(r.xp,compact)} XP</b>${coins(r.copper,compact)}</div>`).join(''):
    `<div class="empty">${icon('book',26)}<span>${s.running?'Your first results will appear here.':'Start a route to record your rewards.'}</span></div>`
  if(top)recent.scrollTop=top
}
function visitReport({key,hits,copper,joined},d){
  const pet=d.wildlife.habitats[key]
  return `<p>${pet.event} ×${hits} · ${coins(copper,false,true)}
    ${joined?'<strong>'+pet.name+' joined you! Visit Guild Hall → Companions.</strong>':''}</p>`
}
export function welcome(result,data) {
  const {away,applied,log,used,collected,deaths,orders,remaining,stopped}=result
  const rows=table=>Object.entries(table).filter(([,n])=>n).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)
    .map(([k,n])=>`<div class="item tier${data.items[k].rarity}">${icon(data.items[k].icon,24)}${data.items[k].name}<strong>× ${fmt(n,false)}</strong></div>`).join('')||'<small>None</small>'
  if(result.raid){
    const r=result.raid
    return modal('Welcome back',`<p>${data.raids[r.id].name} · ${timeText(applied)}${applied<away?' (offline cap)':''}</p>
      <section class="awayStep"><b>${r.count} victories · ${r.losses} defeats</b> ${coins(r.copper,false,true)}
      ${rows(r.items)}${result.honours.map(id=>'<p>Title earned · '+data.achievements[id].title+'</p>').join('')}</section>
      <button data-page="raids" class="primary wide">View expedition</button>`)
  }
  const actions=log.map(g=>{
    const a=data.actions[g.id],local=g.readyQuest&&Object.values(data.quests||{}).find(q=>q.title===g.readyQuest)?.local
    return `<section class="awayStep"><div class="between"><b>${a.foe&&!a.rooms?a.foe.name:a.name}</b> <span>${fmt(g.count,false)} ${a.siege?'won':a.rooms?'clears':a.foe?'defeated':a.fort?'steps built':'completed'}</span></div>
      <small>${data.skills[a.skill].name} +${fmt(g.xp,false)} XP ${g.after>g.before?' · Level '+g.before+' → '+g.after:''}</small>
      ${g.forge?'<small>Blacksmithing +'+fmt(g.forge.xp,false)+' XP'+(g.forge.after>g.forge.before?' · Level '+g.forge.before+' → '+g.forge.after:'')+'</small>':''}
      ${g.built?'<strong class="plus">'+g.built.name+' · Level '+g.built.rank+' finished</strong>':''}
      ${a.rooms&&g.count?'<small class="plus">+'+fmt(g.count*(a.heroic?2:1),false)+(a.siege?' battle':' dungeon')+' marks</small>':''}
      ${g.classXP?'<small>'+g.className+' +'+fmt(g.classXP,false)+' XP'+(g.trialReady?' · Trial complete':'')+'</small>':''}
      ${g.profession?.stars?'<small class="plus">+'+g.profession.stars+' mastery ★ '+g.profession.unlocks.join(' · ')+'</small>':''}
      ${g.profession?.extra?'<small>Mastery · +'+g.profession.extra+' included in loot</small>':''}
      ${g.profession?.copper?'<small>Mastery commission · '+coins(g.profession.copper,false,true)+'</small>':''}
      ${g.masteryXP?'<small>'+g.path+' mastery +'+fmt(g.masteryXP,false)+' XP</small>':''}
      ${g.wildlife?visitReport(g.wildlife,data):''}
      ${g.sighting?'<p>Rare tracks · '+g.sighting+' awaits in World Zones.</p>':''}
      ${g.readyQuest?'<p>Quest ready in '+(local?data.provinces[local].town:'Highmere')+' · '+g.readyQuest+'</p>':''}
      ${prizeSummary(g,data)}</section>`
  }).join('')
  modal('Welcome back',`<p>Away for ${timeText(away)}${applied<away?' · Offline cap '+timeText(applied):''}</p>
    <div class="between"><b>+${fmt(log.reduce((n,g)=>n+g.xp,0),false)} XP</b>${coins(log.reduce((n,g)=>n+g.copper,0),false,true)}<b>Deaths · ${deaths}</b></div>
    ${result.honours?.length?'<button class="wide" data-folio="titles">Titles unlocked · '+result.honours.map(id=>data.achievements[id].title).join(', ')+'</button>':''}
    ${orders?'<p>Queue · '+(orders-remaining)+' / '+orders+' steps finished'+(remaining&&stopped?' · Stopped. Check the queue.':'')+'</p>':''}
    ${result.defeat?'<p class="loss">'+defeatText(result.defeat,data)+'</p>':''}
    ${actions||'<p>No completed actions.</p>'}
    ${log.some(g=>g.overflow)?'<p>Extra drops are safe in Inventory overflow.</p>':''}
    <h3>Collected</h3>${rows(collected)}
    <h3>Consumables &amp; materials used</h3>${rows(used)}
    <button class="primary wide" data-close>Continue</button>`)
}
