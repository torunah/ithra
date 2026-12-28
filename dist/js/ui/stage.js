import { attributes,craftLimit,fightStats,technique,toolRank } from '../core/formulas.js'
import { encounterSize } from '../systems/combat.js'
import { raidBoss,raidTeam } from '../systems/raids.js'
import { raidPortrait } from './raids.js'
import { el,icon,fmt } from './common.js'
import { blowKind,blowLands,playBlow } from './hitArt.js'
import { heroDebuff,foeStatus,drawStatus,showTicks,forgetTicks } from './monsterTypes.js'
import { drawTracker } from './tracker.js'
import { paintFort } from './fort.js'
import { dressHeroes,heldGear,heroFrames } from './heroArt.js'

// The scene above every page always shows what the hero is doing right now,
// so browsing a shop or another profession never hides the running activity.
const workshops={smithing:'forge0.svg',jewels:'forge0.svg',carpentry:'forge0.svg',cooking:'hearth0.svg',enchanting:'belfry.png',mining:'mine.png'}
let staged='',lastBlow=null

export function sceneArt(s,d,a){
  if(!a)return (d.zones[s.zone]?.art||'vale-hunt')+'.png'
  if(a.foe)return (d.zones[a.zone]||a).art+'.png'
  if(a.fort)return 'fort-back1.png'
  if(workshops[a.skill])return workshops[a.skill]
  if(a.skill==='fishing')return 'water'+a.water+'.svg'
  if(a.skill==='wayfinding')return a.region?d.zones[a.region].art+'.png':a.icon==='tower'?'tower.png':'vale-hunt.png'
  const zone=a.skill==='woodcutting'?d.timber[a.wood].zone:d.actions[a.inputs?Object.keys(a.inputs)[0]:s.active].bed
  return (d.zones[zone]?.art||'vale-hunt')+'.png'
}
const artURL=file=>new URL('art/'+file,document.baseURI).href
function lifeBar(id,name,size){
  return `<div class="stageLife ${id}Life"><b>${name}</b><em class="debuffs" id="${id}Ail"></em>${Array.from({length:size},(_,i)=>`<span class="track redBar"><i id="${id}Bar${i}"></i></span>`).join('')}</div>`
}
function foeOf(s,a){return a.rooms?.[s.hunt.room]||a.foe}

// A raid team from left to right, tank nearest the boss. Health bars use the same order.
const raidRanks=['arcanist','ranger','vanguard']
const raiderBox=(s,role)=>role===s.role?'playerBox':'ally-'+role
let raidSeen={},fallen=[]
export function drawStage(s,d){
  const raid=s.raids.active,a=raid?null:d.actions[s.active]
  const boss=raid&&raidBoss(s.raids,d),foe=a?.foe&&foeOf(s,a)
  const size=foe?encounterSize(a,s.size,s.hunt.room):1
  const gear=heldGear(d,s.role||'ranger',s.equipped),walking=a?.skill==='wayfinding'
  // Building at Larkhold uses the smith's hammer.
  const work=foe||boss?'':a?.fort?'smithing':a?.skill,tier=d.tools[work]?toolRank(s,work):0
  const party=raid&&d.raids[raid].party?raidRanks:null,outfit=role=>role===s.role?s.equipped:s.loadouts?.[role]
  dressHeroes(s,d)
  const key=[s.role,gear.id,gear.shield,gear.armour,s.job,raid,boss?.art,s.active,foe?.name,size,a?.fort||'',tier,party?party.map(role=>Object.values(heldGear(d,role,outfit(role)))):''].join('/')
  const scene=el('scene')
  scene.classList.toggle('resting',!s.running&&!raid)
  if(key!==staged){
    staged=key
    lastBlow=s.hunt.log[0]
    fallen=[]
    raidSeen={}
    forgetTicks()
    scene.classList.toggle('party',!!party)
    const fighting=foe||boss,job=technique(d,s)
    const file=raid?d.zones[d.raids[raid].zone].art+'.png':sceneArt(s,d,a)
    const subject=boss?raidPortrait(boss.art)
      :foe?Array.from({length:size},(_,i)=>`<span id="mob${i}" class="creature mob${i}"></span>`).join('')
      :a?.fort?icon(d.items[Object.keys(d.fort.stages[a.rank-1].materials)[0]].icon,96):a&&!walking?icon(a.icon,96):''
    scene.dataset.fx=fighting&&job?.effect||''
    scene.dataset.blow=fighting?blowKind(gear.kind):''
    const frames=heroFrames(d,s.role,s.equipped,work,tier)
    scene.innerHTML=`<div class="clearing${walking?' walking':''}" style="--region:url('${artURL(file)}')">
      ${a?.fort?'<div id="stageFort"></div>':''}
      ${walking?'<div class="passing"><i></i><i></i><i></i><i></i></div>':''}
      ${party?party.filter(role=>role!==s.role).map(role=>{
        const look=heroFrames(d,role,outfit(role),'',0)
        return `<div class="unit raider ${role}" id="ally-${role}" style="--spot:${2-party.indexOf(role)}"><span class="heroSprite fighting poses${look.split('<svg').length-1}">${look}</span></div>`
      }).join(''):''}
      <div class="unit ${party?'raider ':''}${s.role||'hunter'}" id="playerBox" ${party?`style="--spot:${2-party.indexOf(s.role)}"`:''}><span class="heroSprite ${fighting?'fighting':a?'working':''} poses${frames.split('<svg').length-1}">${frames}</span></div>
      ${subject?`<div class="unit ${foe?'wildMob'+(foe.boss?' bossPortrait':size===3?' pack':''):boss?'raidFoe':'workpiece'}" id="enemyBox" ${foe?`style="--creature:url('${artURL(foe.art+'.png')}')"`:''}>${subject}</div>`:''}
      ${fighting?lifeBar('hero',party?'Raid team':job?.name||d.classes[s.role]?.name||'Wayfarer',party?.length||1)+lifeBar('foe',(foe||boss).name+(size>1?' ×'+size:''),size):''}
    </div>`
  }
  if(a?.fort)paintFort(s,d,'stageFort')
  updateStage(s,d)
  drawUpNext(s,d)
}
// Alternating names restart a CSS animation.
function beat(node,name){node.dataset[name]=node.dataset[name]==='a'?'b':'a'}
// Specials that hit one enemy use a larger version of the same blow.
const strongBlows=['pierce','sunder','ember']
function strikeAt(id,strong,from='playerBox',kind=el('scene').dataset.blow){
  const box=el('enemyBox'),mob=id&&el(id),scene=el('scene')
  if(!box?.offsetWidth)return
  for(let i=0;i<3;i++)el('mob'+i)?.style.removeProperty('--fall')
  const spot={x:box.offsetLeft+(mob?.offsetLeft||0)+(mob?.offsetWidth||box.offsetWidth)/2,
    y:box.offsetTop+(mob?.offsetTop||0)+(mob?.offsetHeight||box.offsetHeight)*.52}
  playBlow(scene,kind,el(from),spot,strong)
}
// Specials that hit a group are drawn once across everyone still standing.
function strikeGroup(ids,kind){
  const box=el('enemyBox')
  if(!box?.offsetWidth)return
  // Each enemy falls when its own arrow, bolt or blade arrives.
  ids.forEach((id,n)=>el(id).style.setProperty('--fall',(blowLands[kind]||0)+n*120+'ms'))
  playBlow(el('scene'),kind,el('playerBox'),ids.map(id=>{
    const mob=el(id),top=box.offsetTop+mob.offsetTop
    return {x:box.offsetLeft+mob.offsetLeft+mob.offsetWidth/2,y:top+mob.offsetHeight*.56,foot:top+mob.offsetHeight*.95}
  }))
}
function setLife(id,ratio){
  el(id).style.width=100*Math.max(0,Math.min(1,ratio))+'%'
}
export function updateStage(s,d){
  drawTracker(s,d)
  if(s.raids.active){
    const boss=raidBoss(s.raids,d)
    setLife('foeBar0',1-s.raids.wounds/boss.health)
    const team=raidTeam(s,d),order=d.raids[s.raids.active].party?raidRanks:[s.role]
    let landed=false
    for(const h of team){
      if(!h.stats)continue
      setLife('heroBar'+order.indexOf(h.role),1-h.unit.wounds/h.stats.health)
      const box=raiderBox(s,h.role),seen=raidSeen[h.role],{damage,taken}=h.unit
      raidSeen[h.role]={damage,taken}
      if(!seen)continue
      if(damage>seen.damage){
        landed=true
        beat(el(box),'strike')
        strikeAt('',false,box,blowKind(heldGear(d,h.role,h.role===s.role?s.equipped:s.loadouts?.[h.role]).kind))
      }
      if(taken>seen.taken)beat(el(box),'pulse')
    }
    if(landed)beat(el('enemyBox'),'pulse')
    return
  }
  const a=d.actions[s.active]
  if(!a?.foe||!staged)return
  const foe=foeOf(s,a),h=s.hunt
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,d,s))
  const slain=foe.rare&&s.tracks[a.zone]!==-1
  setLife('heroBar0',1-h.injury/stats.health)
  let aim=''
  const standing=[]
  for(let i=0;i<encounterSize(a,s.size,h.room);i++){
    const wounds=slain?foe.health:i?h.others[i-1]:h.wounds
    setLife('foeBar'+i,1-wounds/foe.health)
    if(!aim&&!fallen[i])aim='mob'+i
    if(!fallen[i])standing.push('mob'+i)
    fallen[i]=wounds>=foe.health
    el('mob'+i).classList.toggle('down',wounds>=foe.health)
  }
  drawStatus('heroAil',heroDebuff(foe,h,stats),d)
  drawStatus('foeAil',foeStatus(foe,h),d)
  showTicks(foe,h)
  if(lastBlow===h.log[0])return
  const previous=lastBlow
  lastBlow=h.log[0]
  const fresh=e=>e&&e.at>(previous?.at??-1)&&h.time-e.at<400
  for(const outgoing of [true,false]){
    const blow=h.log.find(e=>e.outgoing===outgoing)
    if(!blow||!fresh(blow))continue
    if(outgoing){
      const effect=el('scene').dataset.fx
      beat(el('playerBox'),'strike')
      if(!blow.special||strongBlows.includes(effect))strikeAt(aim||'mob0',!!blow.special)
    }
    if(blow.amount)beat(el(outgoing?'enemyBox':'playerBox'),'pulse')
  }
  const effect=el('scene').dataset.fx
  if(!strongBlows.includes(effect)&&fresh(h.log.find(e=>e.special)))strikeGroup(standing.length?standing:['mob0'],effect)
}
function drawUpNext(s,d){
  const waiting=s.queue.slice(s.scheduled&&s.running?1:0)
  const left=s.scheduled&&s.queue[0]?fmt(s.queue[0].left)+' left':''
  const picture=id=>{const a=d.actions[id];return a.foe?a.foe.art+'.png':a.skill==='wayfinding'?d.items[Object.keys(a.items)[0]].icon:a.icon}
  el('queueFoot').innerHTML=`<span class="queueLabel">${waiting.length?'Up next':'Queue'}<small>${left||(waiting.length?waiting.length+(waiting.length===1?' step':' steps'):'Empty')}</small></span>
    ${waiting.slice(0,3).map(q=>`<span class="queued" title="${d.actions[q.id].name} ×${q.left}">${icon(picture(q.id),30)}</span>`).join('')}`
}

// Quick counts for the selected activity. They use the ordinary queue, so they also work offline.
export function countButtons(s,d,id,points,goal){
  const a=d.actions[id],limit=a.inputs?craftLimit(s,a,id):Infinity
  if(!limit)return ''
  const counts=(a.inputs?[1,10,50]:[10,100,1000]).filter(n=>n<=limit).map(n=>[n,fmt(n,false)])
  if(a.inputs&&limit<Infinity&&!counts.some(([n])=>n===limit))counts.push([Math.min(limit,999999),'All '+fmt(limit)])
  const need=goal&&points?Math.ceil(goal.left/points):0
  if(need&&need<=Math.min(limit,999999))counts.push([need,'To level '+goal.level])
  return `<div class="countRow"><small>Do a set number, then stop or continue the queue</small><div>${counts.map(([n,label])=>`<button data-run-for="${id}" data-times="${n}" title="${fmt(n,false)} actions">${label}</button>`).join('')}</div></div>`
}
