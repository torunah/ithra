import { fortPerk,combatPhase,victoryHealing,specialPower,drainHeal,potionHit,potionRegen,combatGain, masteryGoal,masteryLevel,technique,readyFood,foodHealing,balance, fightStats, rollHit, rewards, duration } from '../core/formulas.js'

// A boss is always alone. Preserve the player's pack preference for the next hunt.
export function encounterSize(action,preferred,room=0){
  if(action?.rooms)return action.rooms[room].boss?1:3
  return action?.foe?.boss||action?.foe?.elite||action?.foe?.rare ? 1 : preferred
}

export function newHunt(size=1){
  return {enemyStep:0,foodClock:0,room:0,enemyClock:0,injury:0,wounds:0,others:Array(size-1).fill(0),cooldown:0,respawn:0,time:0,dealt:0,taken:0,log:[]}
}
// A pack attacks together. Each living creature rolls its own hit and takes damage separately.
function strike(s,foe,stats,outgoing,ability,potion){
  const h=s.hunt
  let variant=0,extra=0
  const charged=!outgoing&&foe.move&&h.enemyStep===foe.move.every-1
  const percent=outgoing?100:(charged?specialPower(foe,h,stats):100)*(combatPhase(foe,h.wounds)?.power||1)
  if(!outgoing&&foe.move)h.enemyStep=charged?0:h.enemyStep+1
  if(ability){
    const wound=[h.wounds,...h.others].find(n=>n<foe.health)
    if(ability.mastery>=10&&wound===0)variant=1
    else if(ability.mastery>=40&&wound>=foe.health/2)variant=2
  }
  let amount=0,actual=0,targets=0,kills=0,kind='Miss'
  for(let i=0;i<=h.others.length;i++){
    const wound=i?h.others[i-1]:h.wounds
    if(wound===foe.health)continue
    if(outgoing && targets>=(ability?.targets||1))break
    targets++
    const hit=rollHit(s,stats,outgoing,ability?ability.damage+[0,15,30][variant]:percent)
    extra+=hit.extra||0
    if(outgoing&&s.fed&&hit.amount)hit.amount+=s.power
    hit.amount=potionHit(hit.amount,outgoing,potion)
    if(kind!=='Critical'&&(hit.amount||!amount))kind=hit.kind
    amount+=hit.amount
    if(outgoing){
      const dealt=Math.min(hit.amount,foe.health-wound)
      actual+=dealt
      if(i)h.others[i-1]+=dealt
      else h.wounds+=dealt
      if(wound+dealt===foe.health)kills++
    }else{
      const taken=Math.min(hit.amount,stats.health-h.injury)
      actual+=taken
      h.injury+=taken
    }
  }
  if(outgoing){
    h.dealt+=actual
    if(stats.siphon)h.injury=Math.max(0,h.injury-Math.floor(actual*stats.siphon))
  }
  else{
    h.taken+=actual
    if(charged&&foe.move.mode==='drain')h.wounds=Math.max(0,h.wounds-drainHeal(actual))
  }
  h.log.unshift({...(charged?{charged:true}:{}),at:h.time,outgoing,kind,amount,actual,kill:kills>0,kills,targets,...(extra?{extra}:{}),...(variant?{variant}:{}),special:!!ability})
  if(h.log.length>6)h.log.pop()
  return kills
}
export function eatRation(s,health,data){
  const h=s.hunt
  const id=readyFood(s,data)
  if(!s.items[id]||!h.injury||h.foodClock||h.injury>=health)return false
  h.injury=Math.max(0,h.injury-foodHealing(s,data,health))
  h.foodClock=balance.foodDelay
  s.items[id]--
  if(data?.items[id]?.bonus){
    s.power=data.items[id].bonus
    s.fed=data.cooking.duration
  }
  return true
}
function autoEat(s,health,data){
  if(s.autoEat && (health-s.hunt.injury)*100<=health*s.autoEat)eatRation(s,health,data)
}
// Without food a hurt hero rests between fights until healed. The time sits in respawn,
// so live play, time away and saves share one clock.
function canEat(s,data){
  return !!s.autoEat&&s.items[readyFood(s,data)]>0
}
export function restTime(injury,health){
  return Math.ceil(injury/Math.ceil(health*balance.restHeal))*balance.regenPeriod
}
export const longestRest=Math.ceil(1/balance.restHeal)*balance.regenPeriod
export const isResting=h=>h.respawn>balance.respawn
// The dose covers the final tick of its duration. Rest and previews never use stock.
function dose(s,d,slot){
  if(!slot)return
  if(!slot.remaining&&slot.selected&&s.items[slot.selected]&&!s.hunt.respawn){
    s.items[slot.selected]--
    slot.active=slot.selected
    slot.remaining=d.alchemy.duration
  }
  return d.items[slot.active]?.potion
}
function passTime(h,ms,health,slot,potion){
  if(slot?.remaining){
    slot.remaining-=ms
    if(!slot.remaining)slot.active=null
  }
  if(h.time%balance.regenPeriod+ms>=balance.regenPeriod)
    h.injury=Math.max(0,h.injury-(h.respawn-ms>=balance.respawn?Math.ceil(health*balance.restHeal):Math.min(balance.regenCap,Math.ceil(health*balance.regen)))-potionRegen(health,potion))
  h.foodClock=Math.max(0,h.foodClock-ms)
  h.time+=ms
  h.cooldown=Math.max(0,h.cooldown-ms)
}

// Jump from event to event on long catch-ups. Player strikes resolve first on ties.
export function advanceHunt(s,action,ms,gear,preview=false,data,limit=Infinity){
  const h=s.hunt,xp=rewards(action).xp
  let foe=action.rooms?.[h.room]||action.foe
  let earned=0,count=0,stats=fightStats(foe,s.xp[action.skill],gear)
  const slot=!preview&&data?s.flasks?.[s.role]:null
  while(ms>0&&count<limit){
    const potion=dose(s,data,slot)
    autoEat(s,stats.health,data)
    const next=Math.min(ms,slot?.remaining||Infinity,balance.regenPeriod-h.time%balance.regenPeriod,h.foodClock||Infinity)
    if(isResting(h)&&(h.injury===0||canEat(s,data)))h.respawn=balance.respawn
    if(h.respawn){
      const step=Math.min(next,h.respawn)
      if(s.fed)s.fed=Math.max(0,s.fed-step)
      ms-=step;passTime(h,step,stats.health,slot,potion);h.respawn-=step
      if(!h.respawn){
        h.injury=Math.max(0,h.injury-victoryHealing(stats.health,gear.recovery))
        h.wounds=0
        h.others.fill(0)
        if(action.rooms){
          // Keep the rotation cooldown and any time left in this batch.
          h.room=(h.room+1)%action.rooms.length
          h.log=[]
          foe=action.rooms[h.room]
          h.others=Array(encounterSize(action,s.size,h.room)-1).fill(0)
          stats=fightStats(foe,s.xp[action.skill]+earned,gear)
        }
      }
      continue
    }
    const step=Math.min(next,stats.swing-s.elapsed,foe.swing-h.enemyClock)
    if(s.fed)s.fed=Math.max(0,s.fed-step)
    ms-=step;passTime(h,step,stats.health,slot,potion);s.elapsed+=step;h.enemyClock+=step
    if(s.elapsed===stats.swing){
      s.elapsed=0
      const cast=h.cooldown===0?gear.job:null
      const kills=strike(s,foe,stats,true,cast,potion)
      if(cast)h.cooldown=cast.cooldown
      if(kills){
        if(s.roomKills&&action.rooms&&(!foe.boss||foe.mini)&&!preview){
          const key=s.active+'-'+h.room
          s.roomKills[key]=(s.roomKills[key]||0)+kills
        }
        if(!action.rooms || h.room===action.rooms.length-1){
          earned+=combatGain(action,s.xp[action.skill]+earned,kills,fortPerk(s,'barracks'))
          count+=kills
          // Apply thresholds at the kill itself so offline combat uses the same rotation.
          if(data&&s.job&&!preview){
            const before=s.mastery[s.job]||0
            const after=Math.min(masteryGoal(100),before+kills*Math.round(xp/2))
            s.mastery[s.job]=after
            if(masteryLevel(before)!==masteryLevel(after)){
              gear.job=technique(data,s)
              gear.job.damage+=gear.resonance||0
            }
          }
        }
        stats=fightStats(foe,s.xp[action.skill]+earned,gear)
        if(h.wounds===foe.health && h.others.every(n=>n===foe.health)){
          h.enemyStep=0
          h.enemyClock=0
          if(foe.rare&&data&&!preview){
            s.running=false
            h.wounds=0
            h.injury=Math.max(0,h.injury-victoryHealing(stats.health,gear.recovery))
            return count
          }
          const tired=!preview&&data&&!canEat(s,data)&&(stats.health-h.injury)<stats.health*balance.restBelow
          h.respawn=balance.respawn+(tired?restTime(h.injury,stats.health):0)
          continue
        }
      }
    }
    if(h.enemyClock===foe.swing){
      h.enemyClock=0
      strike(s,foe,stats,false,null,potion)
      if(!preview && h.injury>=stats.health){
        s.defeat={id:s.active,room:h.room}
        s.fed=s.power=0
        if(slot){slot.active=null;slot.remaining=0}
        s.deaths++
        s.running=false
        s.elapsed=s.remainder=0
        s.hunt=newHunt(encounterSize(action,s.size))
        s.hunt.foodClock=balance.foodDelay
        return count
      }
      autoEat(s,stats.health,data)
    }
  }
  return count
}

// Sample the real rotation on an isolated copy with fixed XP and seed.
// Cache by relevant attributes so the preview never changes a live roll.
const simulations=new Map()
export function killPeriod(action,xp,gear,preferred){
  const size=encounterSize(action,preferred)
  if(!action.foe||(!gear.job&&!gear.proc&&size===1))return duration(action,xp,gear)
  const {min,max,swing,crit}=fightStats(action.foe,xp,gear)
  const key=[action.rooms?"run":"hunt",action.zone,action.foe.art,action.foe.name,gear.job?.effect,gear.job?.cooldown,gear.job?.targets,gear.job?.damage,gear.job?.mastery,gear.role,gear.block,gear.shield,gear.penetration,gear.strength,gear.agility,gear.intelligence,gear.spellPower,gear.precision,gear.criticalBonus,gear.guard,gear.recovery,gear.siphon,JSON.stringify(gear.wards),gear.proc?.name,gear.meleePower,gear.focusPower,gear.focusCrit,size,min,max,swing,crit].join('/')
  if(!simulations.has(key)){
    const sample={hunt:newHunt(size),elapsed:0,roll:1234,xp:{[action.skill]:xp},size}
    const time=900000
    const kills=advanceHunt(sample,{...action,xp:0},time,gear,true)
    if(simulations.size>=300)simulations.clear()
    simulations.set(key,time/Math.max(1,kills))
  }
  return simulations.get(key)
}

// A fixed-seed, one-minute trial. No food, loot or changes to the player's RNG.
const trials=new Map()
export function danger(action,xp,gear,preferred){
  const size=encounterSize(action,preferred)
  const key=[action.zone,action.foe.art,action.foe.name,gear.job?.effect,gear.job?.cooldown,gear.job?.targets,gear.job?.damage,gear.job?.mastery,gear.role,gear.block,gear.shield,gear.penetration,gear.strength,gear.agility,gear.intelligence,gear.spellPower,gear.precision,gear.criticalBonus,gear.guard,gear.recovery,gear.siphon,JSON.stringify(gear.wards),gear.proc?.name,gear.meleePower,gear.focusPower,gear.focusCrit,size,fightStats(action.foe,xp,gear).health,gear.caster,gear.intelligence,gear.agility,gear.armour,gear.stamina,gear.weapon.min,gear.weapon.max,gear.weapon.swing].join('/')
  if(!trials.has(key)){
    const sample={hunt:newHunt(size),elapsed:0,roll:1234,xp:{[action.skill]:xp},active:action.zone,size,deaths:0}
    advanceHunt(sample,{...action,xp:0},60000,gear)
    const hp=fightStats(action.foe,xp,gear).health
    if(trials.size>300)trials.clear()
    trials.set(key,sample.defeat?'Deadly':sample.hunt.injury>=hp*.4?'Risky':'Favourable')
  }
  return trials.get(key)
}

// Other activities allow rest without making a quick page or skill switch a free heal.
export function recoverAtRest(h,ms,health){
  if(!h.injury&&!h.foodClock)return
  const total=h.time+ms
  h.foodClock=Math.max(0,h.foodClock-ms)
  const ticks=Math.floor(total/balance.regenPeriod)
  h.injury=Math.max(0,h.injury-ticks*Math.ceil(health*balance.restHeal))
  h.time=h.injury||h.foodClock?total%balance.regenPeriod:0
}
