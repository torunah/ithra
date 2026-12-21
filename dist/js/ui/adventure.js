import { prizeSummary } from './loot.js'
import { attributes,fightStats,duration,rewards,xpProgress,balance } from '../core/formulas.js'
import { el,icon,coins,fmt,bar,modal,timeText } from './common.js'

const cycles=a=>Math.floor(3600000/duration(a))
export function routeCards(data) {
  return Object.entries(data.actions).filter(([,a])=>!a.foe).map(([id,a])=>`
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
    el('timer').textContent=s.hunt.respawn?'Defeated':((speed-s.elapsed)/1000).toFixed(1)+'s'
    bar('progress',s.elapsed/speed)
    return
  }
  const period=a?duration(a):1
  el('timer').textContent=a?((period-s.elapsed)/1000).toFixed(1)+'s':''
  bar('progress',a?s.elapsed/period:0)
  if(a&&!a.foe) el('btn-'+s.active).style.setProperty('--fill',100*s.elapsed/period+'%')
}
export function showAdventure(s,data,history,hourly=false) {
  const a=data.actions[s.active], compact=s.options.compact
  const key=Object.keys(data.skills)[0], total=s.xp[key]
  const {rank,goal,ratio}=xpProgress(total,s.options.virtual)
  const limit=s.options.virtual?balance.virtualMax:balance.maxLevel
  el('wallet').innerHTML=coins(s.copper,compact,true)
  el('level').innerHTML=rank+' <em>/ '+limit+'</em>'
  el('levelNav').textContent=rank+' / '+limit
  el('xp').textContent=fmt(total,compact)+(goal?' / '+fmt(goal,compact):'')+' XP'
  el('xp').title=fmt(total,false)+' total XP'
  el('percent').textContent=Math.floor(100*ratio)+'%'
  el('needed').textContent=goal?fmt(goal-total,compact):'Max'
  el('rate').textContent=a&&!a.foe&&s.running?fmt(rewards(a,cycles(a)).xp,compact):'0'
  bar('levelBar',ratio)
  el('current').textContent=a?(s.running?'':'Paused · ')+a.name:'Idle'
  el('pause').hidden=!a
  el('pause').innerHTML=icon(s.running?'pause':'play',16)
  el('pause').title=s.running?'Pause activity':'Resume activity'
  el('pause').setAttribute('aria-label',el('pause').title)
  updateTimer(s,data)
  for(const [id,route] of Object.entries(data.actions)){
    if(route.foe)continue
    const selected=id===s.active,active=selected&&s.running
    const pay=rewards(route,hourly?cycles(route):1)
    el('card-'+id).classList.toggle('selected',active)
    const b=el('btn-'+id)
    const label=active?'Pause':selected?'Resume':'Start'
    if(b.dataset.label!==label){
      b.dataset.label=label
      b.innerHTML=icon(active?'pause':'play',14)+label
    }
    el('pay-'+id).innerHTML=`<span class="xp">${icon('star',19)}+${fmt(pay.xp,compact)} XP</span>
      ${coins(pay.copper,compact)}
      ${Object.entries(pay.items).map(([k,n])=>`<span class="drop" title="${data.items[k].description}">${icon(data.items[k].icon,19)}${fmt(n,compact)} ${data.items[k].name}${n>1?'s':''}</span>`).join('')}`
  }
  const recent=el('recent'),top=recent.scrollTop
  recent.innerHTML=history.length?history.map(r=>`<div class="entry"><time>${r.time}</time><span>${data.actions[r.id].name} ${r.count>1?'×'+fmt(r.count,compact):''}</span><b>+${fmt(r.xp,compact)} XP</b>${coins(r.copper,compact)}</div>`).join(''):
    `<div class="empty">${icon('book',26)}<span>${s.running?'Your first results will appear here.':'Start a route to record your rewards.'}</span></div>`
  if(top)recent.scrollTop=top
}
export function welcome(result,data) {
  const {away,applied,gain}=result
  const drops=Object.entries(gain?.items||{}).filter(([id])=>data.items[id].rarity<3).map(([k,n])=>`<div class="item">${icon(data.items[k].icon)}${data.items[k].name}<strong>+${fmt(n,false)}</strong></div>`).join('')
  modal('Welcome back',`<p>You were away for ${timeText(away)}. ${applied<away?'Offline time credited: '+timeText(applied)+'.':''}</p>
    ${gain && data.actions[gain.id].foe?'<p>'+data.actions[gain.id].foe.name+' · '+fmt(gain.count,false)+' defeated</p>':''}
    ${prizeSummary(gain,data)}
    <div class="summary"><div class="between">Experience <b>+${fmt(gain?.xp||0,false)} XP</b></div>
    <div class="between">Coin ${coins(gain?.copper||0,false,true)}</div>
    ${drops||'<p>No items gained.</p>'}</div>
    ${gain && gain.after>gain.before?'<p>Level '+gain.before+' → '+gain.after+'</p>':''}
    <button class="primary wide" data-close>Continue</button>`)
}
