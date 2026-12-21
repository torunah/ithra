import { balance, fightStats, rollHit, rewards, duration } from '../core/formulas.js'

export function newHunt(size=1){
  return {enemyClock:0,injury:0,wounds:0,others:Array(size-1).fill(0),cooldown:0,respawn:0,time:0,dealt:0,taken:0,log:[]}
}
// A pack attacks together. Each living creature rolls its own hit and takes damage separately.
function strike(s,foe,stats,outgoing,ability){
  const h=s.hunt
  let amount=0,actual=0,targets=0,kills=0,kind='Miss'
  for(let i=0;i<=h.others.length;i++){
    const wound=i?h.others[i-1]:h.wounds
    if(wound===foe.health)continue
    if(outgoing && targets>=(ability?.targets||1))break
    targets++
    const hit=rollHit(s,stats,outgoing,ability?.damage)
    if(kind!=='Critical'&&(hit.amount||!amount))kind=hit.kind
    amount+=hit.amount
    if(outgoing){
      const dealt=Math.min(hit.amount,foe.health-wound)
      actual+=dealt
      if(i)h.others[i-1]+=dealt
      else h.wounds+=dealt
      if(wound+dealt===foe.health)kills++
    }else{
      // Hunts remain safe through this phase.
      const taken=Math.min(hit.amount,Math.max(0,stats.health-1-h.injury))
      actual+=taken
      h.injury+=taken
    }
  }
  if(outgoing)h.dealt+=actual
  else h.taken+=actual
  h.log.unshift({at:h.time,outgoing,kind,amount,actual,kill:kills>0,kills,targets,special:!!ability})
  if(h.log.length>6)h.log.pop()
  return kills
}
function passTime(h,ms){
  h.time+=ms
  h.cooldown=Math.max(0,h.cooldown-ms)
}

// Jump from event to event on long catch-ups. Player strikes resolve first on ties.
export function advanceHunt(s,action,ms,gear){
  const h=s.hunt,foe=action.foe,xp=rewards(action).xp
  let count=0,stats=fightStats(foe,s.xp[action.skill],gear)
  while(ms>0){
    if(h.respawn){
      const step=Math.min(ms,h.respawn)
      ms-=step;passTime(h,step);h.respawn-=step
      if(!h.respawn){h.injury=h.wounds=0;h.others.fill(0)}
      continue
    }
    const step=Math.min(ms,stats.swing-s.elapsed,foe.swing-h.enemyClock)
    ms-=step;passTime(h,step);s.elapsed+=step;h.enemyClock+=step
    if(s.elapsed===stats.swing){
      s.elapsed=0
      const cast=h.cooldown===0?gear.job:null
      const kills=strike(s,foe,stats,true,cast)
      if(cast)h.cooldown=cast.cooldown
      if(kills){
        count+=kills
        stats=fightStats(foe,s.xp[action.skill]+xp*count,gear)
        if(h.wounds===foe.health && h.others.every(n=>n===foe.health)){
          h.enemyClock=0
          h.respawn=balance.respawn
          continue
        }
      }
    }
    if(h.enemyClock===foe.swing){
      h.enemyClock=0
      strike(s,foe,stats,false,null)
    }
  }
  return count
}

// Sample the real rotation on an isolated copy with fixed XP and seed.
// Cache by relevant attributes so the preview never changes a live roll.
const simulations=new Map()
export function killPeriod(action,xp,gear,size){
  if(!action.foe||(!gear.job&&size===1))return duration(action,xp,gear)
  const {min,max,swing,crit}=fightStats(action.foe,xp,gear)
  const key=[action.zone,action.foe.art,gear.job?.effect,size,min,max,swing,crit].join('/')
  if(!simulations.has(key)){
    const sample={hunt:newHunt(size),elapsed:0,roll:1234,xp:{[action.skill]:xp}}
    const time=900000
    const kills=advanceHunt(sample,{...action,xp:0},time,gear)
    simulations.set(key,time/Math.max(1,kills))
  }
  return simulations.get(key)
}
