import { createGame } from '../core/game.js'
import { createBus } from '../core/events.js'

// Each sample starts from the same inventory and injuries. Never expose the live loot stream.
export function forecast(s,d,id){
  const a=d.actions[id]
  if(!s.role||!a?.foe)return null
  const samples=[]
  for(const seed of [1947,72651,394822]){
    const copy=JSON.parse(JSON.stringify(s))
    copy.queue=[]
    copy.scheduled=false
    copy.roll=seed
    copy.lootRoll=seed
    const engine=createGame(copy,d,createBus())
    if(engine.choose(id)===false)return null
    const h=copy.hunt,start=h.time,damage=h.dealt,injury=h.taken,xp=copy.xp[a.skill],before=copy.counts[id]
    let used={}
    engine.advance(3600000,(_,inputs,spent)=>{used=spent})
    samples.push({count:copy.counts[id]-before,xp:copy.xp[a.skill]-xp,used,
      dealt:h.dealt-damage,taken:h.taken-injury,lost:!!copy.defeat,room:copy.defeat?.room,seconds:Math.ceil((h.time-start)/1000)})
  }
  return samples
}
