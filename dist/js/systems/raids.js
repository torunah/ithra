import {attributes,fightStats,level,rollHit,balance,combatPhase} from '../core/formulas.js'
import {earnTitles} from './achievements.js'
import {storeItem} from './bags.js'
import {rollGrade} from './quality.js'

// Separate expedition wounds and clocks prevent a raid from healing a paused duel.
const raidOrder=['vanguard','ranger','arcanist']
const raidUnit=()=>({wounds:0,clock:0,delay:0,damage:0,taken:0,healed:0})
const raidAttempt=()=>({stage:0,elapsed:0,clock:0,hits:0,wounds:0,units:raidOrder.map(raidUnit)})
export function freshRaids(){
  return {...raidAttempt(),active:null,focus:'spire',leader:null,repeat:false,tactics:[false,false,false],
    wins:{spire:0,flood:0,veil:0},clears:0,losses:0,roll:0x345fd1a,carry:0,
    result:'',runs:0,drops:0,lastSeconds:0}
}
export function readRaids(raw,d){
  const r=freshRaids()
  if(raw===undefined)return r
  function check(ok){if(!ok)throw Error('Invalid expedition record.')}
  function num(v,max=balance.xpLimit){
    check(Number.isSafeInteger(v)&&v>=0&&v<=max)
    return v
  }
  check(raw&&typeof raw.focus==='string'&&Object.hasOwn(d.raids,raw.focus))
  const a=d.raids[raw.focus]
  check(raw.active===null||raw.active===raw.focus)
  check(raw.leader===null||raidOrder.includes(raw.leader))
  check(!raw.active||raw.leader)
  check(typeof raw.repeat==='boolean'&&Array.isArray(raw.tactics)&&raw.tactics.length===3&&raw.tactics.every(v=>typeof v==='boolean'))
  check(['','win','loss','interrupted'].includes(raw.result))
  for(const k of ['active','focus','leader','repeat','result'])r[k]=raw[k]
  r.tactics=raw.tactics.slice()
  for(const k of Object.keys(r.wins))r.wins[k]=num(raw.wins[k])
  for(const k of ['clears','losses','runs','drops','lastSeconds'])r[k]=num(raw[k])
  check(r.clears===Object.values(r.wins).reduce((n,x)=>n+x,0)&&r.drops<=r.runs&&r.runs<=r.clears)
  r.stage=num(raw.stage,a.bosses.length-1)
  const foe=a.bosses[r.stage]
  r.roll=num(raw.roll,4294967295)
  r.carry=num(raw.carry,balance.tick-1)
  r.elapsed=num(raw.elapsed,foe.limit*1000)
  r.clock=num(raw.clock,foe.swing-1)
  r.hits=num(raw.hits,foe.limit)
  r.wounds=num(raw.wounds,Math.ceil(foe.health*1.25))
  check(!r.active||r.wounds<raidBoss(r,d).health)
  check(Array.isArray(raw.units)&&raw.units.length===3)
  for(const [i,u] of r.units.entries())for(const k in u)u[k]=num(raw.units[i][k],10000000)
  return r
}
export function raidBoss(r,d){
  const a=d.raids[r.focus],f=a.bosses[r.stage]
  const cleared=!r.active&&r.result==='win'
  const surge=!a.party&&(r.wins[r.focus]-(cleared?1:0))%5===4
  return surge?{...f,health:Math.ceil(f.health*1.25),surge:true}:f
}
export function raidProgress(s,d){
  const r=s.raids,a=d.raids[r.focus],f=raidBoss(r,d)
  return {ratio:(r.stage+Math.min(1,r.wounds/f.health))/a.bosses.length,
    detail:a.party?'Boss '+(r.stage+1)+'/3':f.surge?'Surge':'Solo'}
}
export function raidTeam(s,d){
  const r=s.raids,a=d.raids[r.focus],f=raidBoss(r,d)
  return raidOrder.map((role,i)=>{
    const record=s.training[role],current=s.role===role,unit=r.units[i]
    if(!record)return {role,i,issue:'Recruit in Training Quarter'}
    const equipped=current?s.equipped:s.loadouts[role],xp=current?s.xp.adventuring:s.reserves[role].xp
    const rank=level(xp,false,'adventuring'),job=record.selected
    const gear=attributes(equipped,d,{...s,role,job,equipped})
    const stats=fightStats(f,xp,gear)
    const issue=rank<a.level?'Reach Combat '+a.level:
      a.party&&!job?'Choose a specialization':
      a.party&&!d.items[equipped[role==='ranger'?'ranged':'main']]?.weapon?'Equip a weapon':''
    const multi=a.party&&r.tactics[1]===false?1.1:1
    const power=multi*(a.party&&r.tactics[i]?[1.2,1.35,.7][i]:1)
    return {i,role,rank,issue,stats,unit,power,job:gear.job,weapon:gear.weaponName,slots:Object.values(equipped).filter(Boolean).length}
  }).filter(h=>a.party||h.role===s.role)
}
export function raidGate(s,d,team=raidTeam(s,d)){
  const r=s.raids,a=d.raids[r.focus]
  if(!s.role)return 'Choose a hero first'
  if(a.requires&&!s.counts[a.requires])return 'Clear '+d.dungeons[a.requires].name+' on Normal'
  if(r.active&&!a.party&&r.leader!==s.role)return 'Active hero changed'
  const missing=team.find(h=>h.issue)
  if(missing)return d.classes[missing.role].name+' · '+missing.issue
  return ''
}
export function raidCommand(s,d,command,value){
  const r=s.raids
  if(command==='repeat'){r.repeat=!r.repeat;return r.repeat?'Repeat until defeat':'Stop after this victory'}
  if(command==='stop'&&r.active){r.active=null;r.result='interrupted';return 'Expedition ended · previous loot kept'}
  if(r.active)return 'Withdraw before changing expeditions'
  if(command==='select'&&Object.hasOwn(d.raids,value)){
    if(value!==r.focus)Object.assign(r,raidAttempt(),{focus:value,result:'',runs:0,drops:0,lastSeconds:0})
    return ''
  }
  if(command==='stance'&&raidOrder.includes(value)){
    const index=raidOrder.indexOf(value)
    r.tactics[index]=!r.tactics[index]
    return ''
  }
  if(command!=='start')return ''
  // A finished surge is still on the results screen. The next fight may
  // have a different HP pool, so validate the hero before clearing the result.
  const issue=raidGate(s,d)
  if(issue)return issue
  s.running=s.scheduled=false
  Object.assign(r,raidAttempt(),{active:r.focus,leader:s.role,carry:0,runs:0,drops:0,result:'',lastSeconds:0})
  return d.raids[r.focus].name+' started'
}
function raidHeal(h,ratio){
  const n=Math.min(h.unit.wounds,Math.ceil(h.stats.health*ratio))
  h.unit.healed+=n
  h.unit.wounds-=n
}
function raidTick(r,team,f,party){
  const step=balance.tick
  r.elapsed+=step
  for(const h of team){
    const u=h.unit
    u.clock+=step
    u.delay=Math.max(0,u.delay-step)
    if(u.clock<h.stats.swing)continue
    u.clock-=h.stats.swing
    const cast=h.job&&!u.delay
    const hit=rollHit(r,h.stats,true,h.power*(cast?h.job.damage:100))
    const dealt=Math.min(hit.amount,f.health-r.wounds)
    r.wounds+=dealt
    u.damage+=dealt
    if(cast){
      u.delay=h.job.cooldown
      if(party&&h.role==='arcanist')for(const ally of team)raidHeal(ally,r.tactics[2] ? .16 : .09)
    }
    if(r.wounds===f.health)return 'clear'
  }
  if(r.elapsed>=f.limit*1000)return 'loss'
  r.clock+=step
  if(r.clock<f.swing)return
  r.clock-=f.swing
  const pulse=++r.hits%f.move.every===0
  for(const h of team){
    if(!pulse&&h!==team[0])continue
    const stance=party&&!pulse&&!r.tactics[0] ? .75 : 1
    const fury=(f.surge?1.2:1)*combatPhase(f,r.wounds).power
    const power=pulse?f.move.power*(1-h.stats.ward/100):100
    const harm=rollHit(r,h.stats,false,power*stance*fury).amount
    h.unit.wounds+=harm
    h.unit.taken+=harm
    if(h.unit.wounds>=h.stats.health)return 'loss'
  }
}
function raidPay(s,d,out,f){
  const r=s.raids,a=d.raids[r.active],bonus=f.surge?2:1
  r.runs++;r.clears++;r.wins[r.active]++;out.count++
  const copper=Math.min(balance.xpLimit-s.copper,a.copper*bonus)
  s.copper+=copper
  out.copper+=copper
  function grant(id,n){
    const amount=Math.min(n,balance.xpLimit-s.items[id]-(s.overflow[id]||0))
    if(amount<=0)return
    storeItem(s,d,id,amount)
    out.items[id]=(out.items[id]||0)+amount
    if(id===a.prize)rollGrade(s,id,d.items[id])
  }
  grant(a.stash,a.quantity*bonus)
  r.roll=(Math.imul(r.roll,1664525)+1013904223)>>>0
  if(r.roll/4294967296<a.chance*bonus/100){
    r.drops++
    grant(a.prize,1)
  }
}
export function advanceRaids(s,d,ms){
  const r=s.raids
  if(!r.active)return null
  const out={id:r.active,count:0,losses:0,copper:0,items:{},honours:[]}
  const a=d.raids[r.active]
  let team=raidTeam(s,d),f=raidBoss(r,d)
  if(s.running||raidGate(s,d,team)||team.some(h=>h.unit.wounds>=h.stats.health)){
    r.active=null;r.result='interrupted'
    return out
  }
  const time=Math.max(0,Math.floor(ms))+r.carry
  r.carry=time%balance.tick
  for(let ticks=Math.floor(time/balance.tick);ticks>0;ticks--){
    const result=raidTick(r,team,f,a.party)
    if(!result)continue
    r.lastSeconds+=Math.ceil(r.elapsed/1000)
    if(result==='loss'){
      r.losses++;out.losses++;r.result='loss';r.active=null
      break
    }
    if(r.stage+1<a.bosses.length){
      for(const h of team){
        raidHeal(h,.35)
        h.unit.delay=h.unit.clock=0
      }
      r.stage++
      r.hits=r.clock=r.wounds=r.elapsed=0
    }else{
      raidPay(s,d,out,f)
      r.result='win'
      if(!r.repeat){r.active=null;break}
      Object.assign(r,raidAttempt(),{result:'',lastSeconds:0})
    }
    team=raidTeam(s,d);f=raidBoss(r,d)
  }
  if(out.count)out.honours=earnTitles(s,d)
  return out
}
