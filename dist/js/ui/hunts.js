import { atlasScene } from './world.js'
let placeTab='town'
import { regionProgress,questStatus } from '../systems/quests.js'
import { regionBanner } from './quests.js'
import { combatPhase,combatGain,combatScale, masteryLevel } from '../core/formulas.js'
import { technique } from '../core/formulas.js'
import { slotTile,summary } from './inventory.js'
import { riskLabel,recoveryPanel,refreshFood,defeatText } from './survival.js'
import { currentDifficulty,moveInfo,dungeonCards,roomStrip } from './dungeons.js'
import { timerFill } from './timers.js'
import { killPeriod,encounterSize } from '../systems/combat.js'
import { emblem,describe } from './classes.js'
import { attributes,balance,lootChance, fightStats, rewards, xpProgress } from '../core/formulas.js'
import { el, icon, fmt, coins, bar } from './common.js'

let choosing=false,huntView='',previewZone=null
export function selectMap(value,zone=null,tab="town"){placeTab=tab;choosing=value;previewZone=zone;huntView=''}
const seconds=ms=>(ms/1000).toFixed(1)+'s'
function huntRewards(action,data,s) {
  const reward=rewards(action),xp=s.xp[action.skill]
  const {rank,goal}=xpProgress(xp,false,action.skill)
  const scale=combatScale(action,rank)
  return `<div class="rewards"><span class="xp" title="Fight within 5 levels for full Combat XP. Loot is unaffected.">${icon('star',18)}${goal?'+'+combatGain(action,xp)+' XP':'Max level'}${goal&&scale<1?' · '+Math.round(scale*100)+'% rate':''}</span>
    ${coins(reward.copper)}${Object.entries(reward.items).map(([id,n])=>
    `<span title="${data.items[id].description}">${icon(data.items[id].icon,21)}${data.items[id].name} ×${n}</span>`).join('')}</div>`
}
function bossRewards(foe,data){
  const pool=Object.entries(foe.loot)
  return [4,5].map(tier=>{
    const drops=pool.filter(([id])=>data.items[id].rarity===tier)
    if(!drops.length)return ''
    return `<strong class="tier${tier}">${drops.length} ${data.rarities[tier]} · ${lootChance(drops[0][1])}${drops.length>1?' each':''}</strong>`
  }).join('')
}
function zonePicker(s,data){
  const rank=xpProgress(s.xp.adventuring,false,'adventuring').rank
  const selected=previewZone||(data.zones[s.zone]?s.zone:null)||Object.keys(data.zones)[0]
  const z=data.zones[selected],progress=regionProgress(s,data,selected)
  const hunts=Object.entries(data.actions).filter(([,a])=>a.zone===selected&&!a.foe?.rare)
  const rows=hunts.map(([id,a])=>{
    const goal=progress.goals.find(g=>g.id===id)
    const objective=Object.entries(data.quests).find(([k,q])=>q.actions.includes(id)&&questStatus(s,k,q).stage==='active')
    const f=a.foe,locked=rank<f.level,here=s.active===id&&s.running
    const [best,weight]=Object.entries(f.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)[0]
    const drop=data.items[best]
    const estimate=locked?'':' · ~'+seconds(killPeriod(a,s.xp.adventuring,attributes(s.equipped,data,s),s.size))+' / kill'
    const award=`<button class="award tier${drop.rarity}" data-loot="${id}" aria-label="Loot table for ${f.name}">
      <span>Loot table</span>${f.boss?bossRewards(f,data):icon(drop.icon,21)+drop.name+' · '+lootChance(weight)}</button>`
    return `<div class="quarry${f.boss?' bossRow':''}">
      <img class="pixel" alt="" src="art/${f.art}.png">
      <div><b>${f.boss?'<span class="bossTag">'+icon('boss-crown.png',19)+' Boss</span> ':''}${f.elite?'<span class="bossTag">Elite</span> ':''}${f.name}</b> <small>Lv. ${f.level} · ${f.health} HP${estimate}</small> ${locked?'':riskLabel(s,data,a)}
      ${f.move?`<small class="moveHint">${moveInfo(f)}</small>`:''}
      <div class="huntGoal ${goal.count===goal.goal?'earned':''}">${goal.count===goal.goal?'✓ ':''}Hunt ${goal.count} / ${goal.goal}${objective?' · '+objective[1].title+' '+questStatus(s,...objective).count+'/'+objective[1].goal:''}</div>
      ${huntRewards(a,data,s)}${award}</div>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''} aria-label="${locked?f.name+' unlocks at level '+f.level:here?'Return to hunt':a.name}">
       ${locked?icon('lock',16)+' Lv. '+f.level:here?'Return to hunt':f.boss?'Fight':icon('play',14)+' Hunt'}</button>
    </div>`
  }).join('')
  return `<div class="picker">
    <div class="skillHead"><h1>${s.zone||choosing?'World Zones':'Choose your starting zone'}</h1></div>
    ${atlasScene(s,data,selected,placeTab,rows,regionBanner(s,data,selected,progress))}
    ${dungeonCards(s,data)}
    <p id="switchInfo"></p>
    ${s.zone?'<button id="returnFight">Back to '+(data.zones[s.zone]||data.dungeons[s.zone]).name+'</button>':''}</div>`
}
function meter(id,label,cls){
  return `<div class="track ${cls}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100">
    <i id="${id}"></i></div>`
}
function combatant(id,name,art,attack,extra,link,size=1,scene=''){
  const units=id==='enemy'?Array.from({length:size},(_,i)=>`<span id="mob${i}" class="creature mob${i}"></span>`).join(''):'<span class="heroSprite"></span>'
  const bars=Array.from({length:size},(_,i)=>{
    const key=id+(i||'')
    return `<div class="hp">${meter(key+'Life',name+' '+(i+1)+' health','redBar')}<strong id="${key}HP"></strong></div>`
  }).join('')
  return {
    unit:`<div class="unit ${art}" id="${id}Box" style="${scene}" role="img" aria-label="${name}">
      ${units}<div class="castFX" aria-hidden="true"><i></i><i></i><i></i></div></div>`,
    vitals:`<section class="vitals" aria-label="${name}">
      <div class="between"><h2>${name}</h2><b id="${id}Level"></b></div>
      <div class="healthGroup">${bars}</div>
      <div class="between attackLabel"><b>${attack}</b><span id="${id}Speed"></span></div>
      ${meter(id+'Swing',name+' attack','blueBar')}</section>`,
    body:`<section class="plate fighterBody ${id}Sheet">${extra}${link}</section>`
  }
}
function battlefield(s,data){
  const a=data.actions[s.target],z=data.zones[s.zone]||a,f=a.rooms?.[s.hunt.room]||a.foe
  const role=data.classes[s.role]
  const gear=attributes(s.equipped,data,s),job=gear.job
  const slots=Object.keys(data.slots).map(key=>slotTile(s,data,key)).join('')
  const pool=Object.entries(a.foe.loot)
  if(a.foe.plan)pool.push([a.foe.plan.id,a.foe.plan.weight])
  const odds=pool.sort(([x],[y])=>data.items[y].rarity-data.items[x].rarity).map(([id,w])=>{
    const item=data.items[id]
    return `<div class="dropLine tier${item.rarity}" title="${summary(data,item)||item.description||item.name}">${icon(item.icon,22)}<span>${item.name}</span><b>${lootChance(w)}</b></div>`
  }).join('')
  const hero=combatant('player',job?.name||role?.name||'Wayfarer',s.role||'hunter',role?.attack||'Bow shot',`
    <div class="details">
      <div class="rule">${icon('ui-equipment',24)}Offence &amp; defence</div>
      <div class="between">Damage <b id="damage"></b></div>
      <div class="between">Critical chance <b id="crit"></b></div>
      <div class="between">Damage reduction <b id="resist"></b></div>
      <div class="between">Accuracy <b id="warAccuracy"></b></div>
      <div class="between">Armour penetration <b id="warPen"></b></div>
      <div class="attributes">${Object.entries(data.attributes).map(([key,title])=>`<span>${title}<b>${gear[key]}</b></span>`).join('')}</div>
      ${job?`<button class="special" title="${describe(job)}" data-page="${s.job?'mastery':'classes'}">${emblem(job)}<span>${job.ability}<small id="cooldown"></small></span></button>`:`<button data-page="classes">${role?'Class training · Lv. 3':'Choose class'}</button>`}
      <div class="rule">Equipment · ${Object.values(s.equipped).filter(Boolean).length} / ${Object.keys(data.slots).length}</div>
      <div class="battleGear">${slots}</div>
    </div>`,`<button data-page="equipment">${icon('gear-vest')} Manage equipment</button>`)
  const size=encounterSize(a,s.size,s.hunt.room)
  const controls=a.foe.elite?'<div class="bossMode">Elite · Solo</div>':a.foe.rare?'<div class="bossMode">Rare encounter · Solo</div>':a.rooms?`<div class="bossMode">Room ${s.hunt.room+1} / ${a.rooms.length} · ${f.mini?'Miniboss':f.boss?'Solo boss':'Pack ×'+size}</div>`:f.boss?`<div class="bossMode">${icon('boss-crown.png',23)} Zone boss · Solo</div>`:`<div class="switch encounter" aria-label="Group size" title="Changing size restarts this encounter">
        <button data-size="1" aria-pressed="${size===1}">Solo</button>
        <button data-size="3" aria-pressed="${size===3}">Pack ×3</button>
      </div>`
  const imageURL=key=>new URL('art/'+key+'.png',document.baseURI).href
  const enemy=combatant('enemy',f.name+(size>1?' ×3':''),'wildMob'+(f.boss?' bossPortrait':size===3?' pack':''),f.attack,`
    <div class="details">
      <div class="rule">${icon('ui-adventuring',24)}Encounter</div>
      ${combatPhase(f,0)?'<div id="warPhase" class="warPhase"></div>':''}
      <div class="between">Damage <b id="enemyDamage"></b></div>
      <div class="between">${a.rooms?"Dungeon clears":"Total kills"} <b id="huntCount"></b></div>
      <div class="between">Attack interval <b>${seconds(f.swing)}</b></div>
      ${f.move?`<div class="moveHint">${moveInfo(f)}<strong id="incomingMove"></strong></div>`:''}
      ${controls}
      <div class="rule">${a.rooms?'Chest per clear':'Loot per kill'}</div>
      ${huntRewards(a,data,s)}
      <div class="battleLoot">${odds}</div>
    </div>`,`<button data-loot="${s.target}">${icon('bag',18)} Full loot table</button>`,size,`--setting:url('${imageURL(z.art)}');--creature:url('${imageURL(f.art)}')`)
  return `<div class="fight wilds" data-fx="${job?.effect||''}">
    ${s.defeat?'<div class="loss" role="status">'+defeatText(s.defeat,data)+'</div>':''}
    ${a.rooms?roomStrip(a,s.hunt.room):''}
    <section class="theatre plate">
      <div class="clearing" style="--region:url('${imageURL(z.art)}')">
        <div class="crest">
          <button id="map" aria-label="Change zone" title="Change zone">${icon('ui-world',24)}Change zone</button>
          <div class="nameplate"><small>${a.rooms?'Dungeon':'World Zones'} &nbsp; ◆ &nbsp; ${data.region}</small><h1>${z.name}</h1></div>
          <button data-command="log" aria-label="Loot history" title="Loot history">${icon('ui-book',24)} Loot history</button>
        </div>
        ${hero.unit}${enemy.unit}
        <div id="fieldGain" aria-hidden="true"></div>
      </div>
      <div class="warband">${hero.vitals}
        <div class="orders">
          <div class="numbers">
            <div><small>Dealt</small><strong id="hitFoe"></strong><b id="dealtDps"></b></div>
            <div><small>Taken</small><strong id="hitPlayer"></strong><b id="takenDps"></b></div>
          </div>
          <button id="fightToggle" class="primary"></button>
        </div>
        ${enemy.vitals}
      </div>
    </section>
    <div class="battleTabs">
      <button data-pane="hero">Character</button><button data-pane="log">Battle log</button><button data-pane="foe">Enemy</button>
    </div>
    <div class="register">${hero.body}
      <section class="plate report">
        <div class="between logTitle"><h3>${icon('ui-quest',24)}Combat log</h3><span id="huntStatus"></span></div>
        <button id="storyTrack" data-page="city" data-stall="quests" hidden></button>
        <div id="combatLog"></div>
        <div class="between killEstimate">Avg. ${a.rooms?"clear":"kill"} time <b id="killTime"></b></div>
        <div class="between tally">Total damage <b id="damageTotals"></b></div>
        <div class="rule">Provisions</div>
        ${recoveryPanel(s,data,a)}<button class="wide" data-forecast="${s.target}">Simulate 1 hour</button>
      </section>
      ${enemy.body}
    </div>
  </div>`
}
let lastHit=null
const duelKey=s=>[s.target,s.role,s.training[s.role]?.rank,s.job,s.builds[s.job],masteryLevel(s.mastery[s.job]),s.size,s.hunt.room,s.defeat?.id,xpProgress(s.xp.adventuring,false,'adventuring').rank,...Object.values(s.equipped)].join('/')
export function renderHunts(s,data,visible){
  const {rank}=xpProgress(s.xp.adventuring,s.options.virtual,'adventuring')
  el('huntNav').textContent=rank+' / '+data.skills.adventuring.cap
  if(!visible)return
  el('zones').classList.toggle('active',choosing||!s.zone)
  el('quickMap')?.classList.toggle('active',choosing||!s.zone)
  el('nav-adventuring').classList.toggle('active',!choosing&&!!s.zone)
  const picker=choosing||!s.zone,gear=attributes(s.equipped,data,s)
  const view=picker?['pick',currentDifficulty(),s.secrets.length,Object.keys(s.quests).map(k=>s.quests[k]),s.seals.length,s.counts[s.active],s.active,s.running,rank,s.xp.wayfinding,gear.agility,gear.weapon.swing,duelKey(s)].join('/'):duelKey(s)
  if(view!==huntView){
    // Keep the outside scenery tied to the selected region, including dungeon rooms.
    const environment=picker?'aelvar':(data.zones[s.zone]||data.actions[s.target]).art
    el('hunts').style?.setProperty?.('--surround',`url("${new URL('art/'+environment+'.png',document.baseURI).href}")`)
    el('hunts').innerHTML=picker?zonePicker(s,data):battlefield(s,data)
    huntView=view
    lastHit=null
  }
  if(picker){
    el('switchInfo').textContent=s.running?'Active now: '+data.actions[s.active].name+'. Switching activities resets the current timer.':''
    return
  }
  const a=data.actions[s.target],xp=s.xp.adventuring,stats=fightStats(a.rooms?.[s.hunt.room]||a.foe,xp,gear)
  const running=s.active===s.target&&s.running
  const quest=Object.entries(data.quests).find(([id,q])=>q.actions.includes(s.target)&&typeof s.quests[id]==='number')
  el('storyTrack').hidden=!quest
  el('storyTrack').dataset.localStory=quest?.[1].local||''
  if(quest){
    const status=questStatus(s,...quest)
    el('storyTrack').textContent=quest[1].title+' · '+(status.stage==='ready'?'Claim reward':status.count+' / '+quest[1].goal)
  }
  el('playerLevel').textContent='Lv. '+rank
  el('enemyLevel').textContent='Lv. '+(a.rooms?.[s.hunt.room]||a.foe).level
  el('warAccuracy').textContent=(stats.accuracy*100).toFixed(1)+'%'
  el('warPen').textContent=(stats.penetration*100).toFixed(1)+'%'
  el('damage').textContent=stats.min+'–'+stats.max
  el('enemyDamage').textContent=stats.enemyMin+'–'+stats.enemyMax
  el('crit').textContent=+(stats.crit*100).toFixed(1)+'%'
  el('resist').textContent=+(stats.reduction*100).toFixed(1)+'%'
  el('killTime').textContent=seconds(killPeriod(a,xp,gear,s.size))
  el('fightToggle').classList.toggle('stop',running)
  el('fightToggle').innerHTML=icon(running?'pause':'play',19)+(s.defeat?'Retry':a.rooms?(running?'Pause run':'Resume run'):running?'Pause hunt':s.active===s.target?'Resume hunt':'Start hunt')
  if(a.foe.rare&&s.tracks[a.zone]!==-1)el('fightToggle').textContent='Find new tracks'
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
    `<div title="${e.extra?'Weapon effect · +'+e.extra+' damage included':''}" class="logLine ${e.outgoing?'out':'in'}"><span>${e.charged?foe.move.name:e.variant?job.moves[e.variant]:e.special?job.ability:e.outgoing?(role?.attack||'Bow shot'):foe.attack}${e.targets>1?' ×'+e.targets:''}</span>
      <small>${e.extra?'✦ +'+e.extra+' ':''}${e.kill?(e.kills>1?e.kills+' kills':'Kill'):['Critical','Block'].includes(e.kind)?e.kind:''}</small><b>${hitText(e)}</b></div>`).join(''):
    '<p>Hits will appear here.</p>'
}
export function updateFight(s,data){
  if(!s.zone||choosing||huntView!==duelKey(s))return
  const action=data.actions[s.target],foe=action.rooms?.[s.hunt.room]||action.foe
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,data,s))
  const h=s.hunt,active=s.active===s.target
  function life(id,hp,damage,t,speed){
    el(id+'HP').textContent=(hp-damage)+' / '+hp
    bar(id+'Life',(hp-damage)/hp)
    timerFill(el(id+'Swing'),t,speed,active&&!h.respawn)
    el(id+'Speed').textContent=seconds(speed-t)
  }
  refreshFood(s,active,stats.health,data)
  life('player',stats.health,h.injury,active?s.elapsed:0,stats.swing)
  const slain=foe.rare&&s.tracks[action.zone]!==-1
  life('enemy',foe.health,slain?foe.health:h.wounds,h.enemyClock,foe.swing)
  const phase=combatPhase(foe,h.wounds)
  if(phase){
    const tag=el('warPhase')
    tag.textContent=h.respawn?'Cleared':phase.name+(phase.power===1?' · Frenzy at 50% HP':' · +'+Math.round((phase.power-1)*100)+'% damage')
    tag.classList.toggle('minus',phase.power>1&&!h.respawn)
  }
  if(foe.move){
    const left=foe.move.every-h.enemyStep
    const line=el('incomingMove')
    line.textContent=h.respawn?'Cleared':(left===1?'Next swing':left+' swings left')+' · '+stats.ward+'% resisted'+(foe.move.mode==='fury'&&h.wounds*2>=foe.health?' · Fury':'')
    line.classList.toggle('minus',left===1&&!h.respawn)
  }
  el('huntStatus').textContent=slain?'Victory':s.defeat?'Defeated':!active?'Idle':!s.running?'Paused':h.respawn?(action.rooms?'Room cleared':'Victory'):'Fighting'
  const dps=n=>(h.time?1000*n/h.time:0).toFixed(2)+' DPS'
  el('damageTotals').textContent=fmt(h.dealt,s.options.compact)+' dealt · '+fmt(h.taken,s.options.compact)+' taken'
  el('dealtDps').textContent=dps(h.dealt)
  el('takenDps').textContent=dps(h.taken)
  el('mob0').classList.toggle('down',slain||h.wounds===foe.health)
  // Resting outside combat retains pack preference, even after a solo boss.
  for(let i=0;i<encounterSize(action,s.size,h.room)-1;i++){
    const value=active?h.others[i]:0
    el('mob'+(i+1)).classList.toggle('down',value===foe.health)
    const id='enemy'+(i+1)
    el(id+'HP').textContent=(foe.health-value)+' / '+foe.health
    bar(id+'Life',1-value/foe.health)
  }
  const role=data.classes[s.role],job=technique(data,s)
  if(job)el('cooldown').textContent=(job.targets>1?'AoE':'Single')+' · '+(h.cooldown?seconds(h.cooldown):'Ready')
  if(lastHit!==h.log[0])showHits(h,foe,role,job)
}
