import { killPeriod } from '../systems/combat.js'
import { emblem,describe } from './classes.js'
import { attributes,balance,lootChance, fightStats, rewards, xpProgress } from '../core/formulas.js'
import { el, icon, fmt, coins, bar } from './common.js'

let choosing=false,huntView='',previewZone=null
export function selectMap(value,zone=null){choosing=value;previewZone=zone;huntView=''}
const seconds=ms=>(ms/1000).toFixed(1)+'s'
function huntRewards(action,data) {
  const reward=rewards(action)
  return `<div class="rewards"><span class="xp">${icon('star',18)}+${reward.xp} XP</span>
    ${coins(reward.copper)}${Object.entries(reward.items).map(([id,n])=>
    `<span title="${data.items[id].description}">${icon(data.items[id].icon,21)}${n} ${data.items[id].name}</span>`).join('')}</div>`
}
function zonePicker(s,data){
  const rank=xpProgress(s.xp.adventuring).rank
  const selected=previewZone||s.zone||Object.keys(data.zones)[0]
  const z=data.zones[selected]
  const entries=Object.entries(data.zones).map(([id,area])=>{
    const locked=rank<area.range[0]
    return `<button data-preview="${id}" aria-pressed="${selected===id}" class="${locked?'gated':''}">
      <img class="pixel" alt="" src="art/${area.art}.png">
      <span>${area.name}<small>Lv. ${area.range.join('–')}</small></span>
      ${locked?icon('lock',17):s.active&&data.actions[s.active].zone===id&&s.running?icon('play',15):''}
    </button>`
  }).join('')
  const hunts=Object.entries(data.actions).filter(([,a])=>a.zone===selected)
  const rows=hunts.map(([id,a])=>{
    const f=a.foe,locked=rank<f.level,here=s.active===id&&s.running
    const [best,weight]=Object.entries(f.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)[0]
    const drop=data.items[best]
    const estimate=locked?'':' · ~'+seconds(killPeriod(a,s.xp.adventuring,attributes(s.equipped,data,s),s.size))+' / kill'
    const award=`<button class="award tier${drop.rarity}" data-loot="${id}" aria-label="Loot table for ${f.name}">
      <span>Loot table</span>${icon(drop.icon,21)}${drop.name} · ${lootChance(weight)}</button>`
    return `<div class="quarry ${f.boss?'bossHunt':''}">
      <img class="pixel" alt="" src="art/${f.art}.png">
      <div><b>${f.boss?'<span class="bossBadge">BOSS</span> ':''}${f.name}</b> <small>Lv. ${f.level} · ${f.health} HP${estimate}</small>
      ${huntRewards(a,data)}${award}</div>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''} aria-label="${locked?f.name+' unlocks at level '+f.level:here?'Return to hunt':a.name}">
       ${locked?icon('lock',16)+' Lv. '+f.level:here?'Return to hunt':icon('play',14)+' Hunt'}</button>
    </div>`
  }).join('')
  return `<div class="picker">
    <div class="skillHead"><h1>${s.zone?'Hunting grounds':'Choose your starting zone'}</h1></div>
    <p>Adventuring level ${rank} · Select a zone to preview its hunts and rewards.</p>
    <div class="atlas">
      <div class="regions frame">${entries}</div>
      <article class="frame regionView">
        <div class="vista" style="background-image:url(art/${z.art}.png)">
          ${hunts.map(([,a])=>`<img class="pixel" alt="" src="art/${a.foe.art}.png">`).join('')}
          <h2>${z.name}</h2>
        </div>
        <p>${z.description}</p>
        ${rows}
      </article>
    </div>
    <p id="switchInfo"></p>
    ${s.zone?'<button id="returnFight">Back to '+data.zones[s.zone].name+'</button>':''}</div>`
}
function meter(id,label,cls){
  return `<div class="track ${cls}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100">
    <i id="${id}"></i></div>`
}
function combatant(id,name,art,attack,extra,link,size=1,scene=''){
  return `<section class="frame fighter" id="${id}Box">
    <div class="portraitArt ${art}" style="${scene}" role="img" aria-label="${name}">
      ${id==='enemy'?Array.from({length:size},(_,i)=>`<span id="mob${i}" class="creature mob${i}"></span>`).join(''):''}
      <div class="castFX" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="between"><h2>${name}</h2><b id="${id}Level"></b></div></div>
    <div class="fighterBody">
      <div class="healthGroup">${Array.from({length:size},(_,i)=>{
        const key=id+(i||'')
        return `<div class="hp">${meter(key+'Life',name+' '+(i+1)+' health','redBar')}<strong id="${key}HP"></strong></div>`
      }).join('')}</div>
      <div class="between attackLabel"><b>${attack}</b><span id="${id}Speed"></span></div>
      ${meter(id+'Swing',name+' attack','blueBar')}
      ${extra}
      ${link}
    </div>
  </section>`
}
function battlefield(s,data){
  const z=data.zones[s.zone],a=data.actions[s.target],f=a.foe
  const role=data.classes[s.role],job=role?.jobs[s.job]
  const hero=combatant('player',job?.name||'Wayfarer',s.role||'hunter',role?.attack||'Bow shot',`
    <div class="details">
      <div class="between">Damage <b id="damage"></b></div>
      <div class="between">Critical chance <b id="crit"></b></div>
      <div class="between">Damage reduction <b id="resist"></b></div>
      ${job?`<button class="special" title="${describe(job)}" data-page="classes">${emblem(job)}<span>${job.ability}<small id="cooldown"></small></span></button>`:'<button data-page="classes">Choose class</button>'}
    </div>`,`<button data-page="equipment">${icon('gear-vest')} Equipment</button>`)
  const enemy=combatant('enemy',f.name+(s.size>1?' ×3':''),'land'+(s.size===3?' pack':''),f.attack,`
    <div class="details">
      <div class="between">Damage <b>${f.min}–${f.max}</b></div>
      <div class="between">Total kills <b id="huntCount"></b></div>
      <button class="inspectLoot" data-loot="${s.target}">${icon('bag',18)} Loot table</button>
      ${huntRewards(a,data)}
      <div class="switch encounter" aria-label="Group size" title="Changing size restarts this encounter">
        <button data-size="1" aria-pressed="${s.size===1}">Solo</button>
        <button data-size="3" aria-pressed="${s.size===3}">Pack ×3</button>
      </div>
    </div>`,`<button data-page="inventory">${icon('bag')} Inventory</button>`,s.size,`--setting:url(art/${z.art}.png);--creature:url(art/${f.art}.png)`)
  return `<div class="fight" data-fx="${job?.effect||''}">
    <div class="skillHead"><h1>${z.name}</h1></div>
    <div class="duel">${hero}
      <section class="frame results">
        <h2>Combat</h2>
        <div class="numbers">
          <div><small>Damage dealt</small><strong id="hitFoe"></strong><b id="dealtDps"></b></div>
          <div><small>Damage taken</small><strong id="hitPlayer"></strong><b id="takenDps"></b></div>
        </div>
        <div class="between logTitle"><h3>Combat log</h3><span id="huntStatus"></span></div>
        <div id="combatLog"></div>
        <div class="between killEstimate">Avg. kill time <b id="killTime"></b></div>
      </section>
      ${enemy}
    </div>
    <div class="dock">
      <button id="map">${icon('pin',21)}Change zone</button>
      <button id="fightToggle" class="primary"></button>
      <button data-command="log">${icon('scroll',22)} Loot history</button>
    </div>
  </div>`
}
let lastHit=null
const duelKey=s=>[s.target,s.job,s.size].join('/')
export function renderHunts(s,data,visible){
  const {rank}=xpProgress(s.xp.adventuring,s.options.virtual)
  el('huntNav').textContent=rank+' / '+(s.options.virtual?balance.virtualMax:balance.maxLevel)
  if(!visible)return
  const picker=choosing||!s.zone,gear=attributes(s.equipped,data,s)
  const view=picker?['pick',s.active,s.running,rank,gear.agility,gear.weapon.swing,duelKey(s)].join('/'):duelKey(s)
  if(view!==huntView){
    el('hunts').innerHTML=picker?zonePicker(s,data):battlefield(s,data)
    huntView=view
    lastHit=null
  }
  if(picker){
    el('switchInfo').textContent=s.running?'Active now: '+data.actions[s.active].name+'. Switching activities resets the current timer.':''
    return
  }
  const a=data.actions[s.target],xp=s.xp.adventuring,stats=fightStats(a.foe,xp,gear)
  const running=s.active===s.target&&s.running
  el('playerLevel').textContent='Lv. '+rank
  el('enemyLevel').textContent='Lv. '+a.foe.level
  el('damage').textContent=stats.min+'–'+stats.max
  el('crit').textContent=+(stats.crit*100).toFixed(1)+'%'
  el('resist').textContent=+(stats.reduction*100).toFixed(1)+'%'
  el('killTime').textContent=seconds(killPeriod(a,xp,gear,s.size))
  el('fightToggle').classList.toggle('stop',running)
  el('fightToggle').innerHTML=icon(running?'pause':'play',19)+(running?'Pause hunt':s.active===s.target?'Resume hunt':'Start hunt')
  el('huntCount').textContent=fmt(s.counts[s.target],s.options.compact)
  updateFight(s,data)
}
function hitText(event){
  if(!event)return '—'
  return event.amount?event.amount+(event.kind==='Critical'?'!':''):event.kind
}
function showHits(h,foe,role,job){
  const previous=lastHit
  lastHit=h.log[0]
  for(const outgoing of [true,false]){
    const event=h.log.find(e=>e.outgoing===outgoing)
    const number=el(outgoing?'hitFoe':'hitPlayer')
    number.textContent=hitText(event)
    number.dataset.kind=event?.kind||''
    const box=el(outgoing?'enemyBox':'playerBox')
    if(event?.amount && event.at>(previous?.at??-1) && h.time-event.at<400){
      const alternate=box.dataset.pulse==='a'?'b':'a'
      box.dataset.pulse=number.dataset.pulse=alternate
    }
  }
  const cast=h.log.find(e=>e.special)
  if(cast && cast.at>(previous?.at??-1) && h.time-cast.at<400){
    const box=el('enemyBox')
    box.dataset.cast=box.dataset.cast==='a'?'b':'a'
  }
  el('combatLog').innerHTML=h.log.length?h.log.slice(0,5).map(e=>
    `<div class="logLine ${e.outgoing?'out':'in'}"><span>${e.special?job.ability:e.outgoing?(role?.attack||'Bow shot'):foe.attack}${e.targets>1?' ×'+e.targets:''}</span>
      <small>${e.kill?(e.kills>1?e.kills+' kills':'Kill'):e.kind==='Critical'?'Critical':''}</small><b>${hitText(e)}</b></div>`).join(''):
    '<p>Hits will appear here.</p>'
}
export function updateFight(s,data){
  if(!s.zone||choosing||huntView!==duelKey(s))return
  const foe=data.actions[s.target].foe
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,data,s))
  const h=s.hunt,active=s.active===s.target
  function life(id,hp,damage,t,speed){
    el(id+'HP').textContent=(hp-damage)+' / '+hp
    bar(id+'Life',(hp-damage)/hp)
    bar(id+'Swing',t/speed)
    el(id+'Speed').textContent=seconds(speed-t)
  }
  life('player',stats.health,h.injury,active?s.elapsed:0,stats.swing)
  life('enemy',foe.health,h.wounds,h.enemyClock,foe.swing)
  el('huntStatus').textContent=!active?'Idle':!s.running?'Paused':h.respawn?'Defeated':'Fighting'
  const dps=n=>(h.time?1000*n/h.time:0).toFixed(2)+' DPS'
  el('dealtDps').textContent=dps(h.dealt)
  el('takenDps').textContent=dps(h.taken)
  el('mob0').classList.toggle('down',h.wounds===foe.health)
  if(s.size===3)h.others.forEach((value,i)=>{
    el('mob'+(i+1)).classList.toggle('down',value===foe.health)
    const id='enemy'+(i+1)
    el(id+'HP').textContent=(foe.health-value)+' / '+foe.health
    bar(id+'Life',1-value/foe.health)
  })
  const role=data.classes[s.role],job=role?.jobs[s.job]
  if(job)el('cooldown').textContent=(job.targets>1?'AoE':'Single')+' · '+(h.cooldown?seconds(h.cooldown):'Ready')
  if(lastHit!==h.log[0])showHits(h,foe,role,job)
}
