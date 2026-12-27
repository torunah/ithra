import { finishFort } from '../systems/fort.js'
import { legacyPay } from '../systems/legacy.js'
import { advanceRaids } from '../systems/raids.js'
import { temperGear } from '../systems/tempering.js'
import { salvageGear } from '../systems/enchanting.js'
import { earnTitles } from '../systems/achievements.js'
import { bindRune,disenchant } from '../systems/enchanting.js'
import { trimGrades,returnGrade } from '../systems/quality.js'
import { changeLoadout,protectedItem,sellOffer } from '../systems/organizer.js'
import { standing,gatherRegion } from '../systems/world.js'
import { storeItem,roomFor,purchaseBag,collectStack } from '../systems/bags.js'
import { trainingAction } from '../systems/training.js'
import { returnPurse,recoverAtRest,eatRation,newHunt,advanceHunt,encounterSize } from '../systems/combat.js'
import { redeemGear,swapGear,outfitChange } from '../systems/equipment.js'
import { thiefBonus,siegeOpen,fortPerk,fortSteps,wildlifeReward,professionPay,toolExtras,toolOffer,paidCrafts,workPeriod,apothecaryYield,missingClear,combatGain, invest,masteryLevel,trainKills,fishingDrops,fightStats,craftLimit,craftBatch,skillCurve, miningPeriod, miningDrops, attributes, tradePrice, tradeLimit, rollLoot, balance, duration, level, rewards } from './formulas.js'
import { consumeTicks } from './tick.js'

export function createGame(state,data,bus) {
  let gear=attributes(state.equipped,data,state)
  function equip(slot,id){
    if(!swapGear(state,data,slot,id))return false
    gear=attributes(state.equipped,data,state)
    bus.emit('change',state.active)
    return true
  }
  function eat(){
    const a=data.actions[state.active]
    if(!a?.foe||!eatRation(state,fightStats(a.foe,state.xp.adventuring,gear).health,data))return false
    bus.emit('change',state.active)
    return true
  }
  function choose(id,internal=false) {
    if(id!==null && !Object.hasOwn(data.actions,id)) throw Error('Unknown activity.')
    const hunt=data.actions[id]
    if(hunt?.foe?.rare&&state.tracks[hunt.zone]!==-1)return false
    if(hunt?.province&&standing(state,data,hunt.province).rank<2)return false
    if(hunt?.inputs&&!craftLimit(state,hunt))return false
    if(hunt?.fort&&!fortSteps(state,data,hunt))return false
    if(hunt?.level && level(state.xp[hunt.skill],false,hunt.skill)<hunt.level)return false
    if(hunt?.foe){
      if(!siegeOpen(state,hunt)||missingClear(state,hunt)||hunt.story&&state.quests[hunt.story]!=="done")return false
      if(hunt.rooms ? level(state.xp[hunt.gate],false,hunt.gate)<hunt.required : level(state.xp[hunt.skill],false,hunt.skill)<hunt.foe.level)return false
      state.zone=hunt.zone
      state.target=id
    }else if(data.dungeons[state.zone]){
      state.zone=state.target=null
    }
    if(state.raids.active){state.raids.active=null;state.raids.result='interrupted'}
    if(id!==state.active) {
      returnPurse(state)
      const previous=state.hunt
      state.hunt=newHunt(encounterSize(hunt,state.size))
      if(previous.injury||previous.foodClock){
        state.hunt.injury=previous.injury
        state.hunt.foodClock=previous.foodClock
      }
      state.active=id
      state.elapsed=state.remainder=0
    }
    state.scheduled=internal||state.scheduled&&state.queue[0]?.id===id
    state.defeat=null
    state.running=id!==null
    if(!internal)bus.emit('change',id)
  }
  function train(role,verb,id){
    if(!trainingAction(state,data,role,verb,id))return false
    const job=state.training[role].selected
    if(verb==='start'||verb==='abandon'){
      bus.emit('change',state.active)
      return true
    }
    const ok=applyStyle(role,job,data.classes[role].jobs[job]?.targets||1)
    // New heroes hold their starter weapon from the first fight.
    const weapon=data.classes[role].starter,slot=data.items[weapon]?.slot
    if(verb==='learn'&&slot&&!state.equipped[slot]&&state.items[weapon])equip(slot,weapon)
    return ok
  }
  // Pack size can change during combat, but only the trainer can change a build.
  function specialize(role,job,size){
    if(!role||role!==state.role||job!==state.job||![1,3].includes(size))return false
    return size===state.size||applyStyle(role,job,size)
  }
  function applyStyle(role,job,size){
    if(!state.role&&state.quality.worn.null){
      state.quality.worn[role]=state.quality.worn.null
      delete state.quality.worn.null
    }
    size=changeLoadout(state,data,role,size)
    for(const [slot,id] of Object.entries(state.equipped)){
      const owner=data.items[id]?.weaponRole||data.items[id]?.role
      if(owner&&owner!==role){
        returnGrade(state,role,slot,id)
        state.equipped[slot]=null
        storeItem(state,data,id,1)
      }
    }
    Object.assign(state,{role,job,size})
    gear=attributes(state.equipped,data,state)
    returnPurse(state)
    const {room,injury,foodClock}=state.hunt
    state.hunt=newHunt(encounterSize(data.actions[state.active],size,room))
    Object.assign(state.hunt,{room,injury:Math.min(injury,fightStats(null,state.xp.adventuring,gear).health-1),foodClock})
    if(data.actions[state.active]?.foe)state.elapsed=state.remainder=0
    bus.emit('change',state.active)
    return true
  }
  function pause() {
    if(state.raids.active){state.raids.active=null;state.raids.result='interrupted'}
    state.running=false
    bus.emit('change',state.active)
  }
  function runQueue(){
    const id=state.queue[0]?.id
    if(!id||data.actions[id].foe&&!state.role||choose(id,true)===false)return false
    bus.emit('change',id)
    return true
  }
  function advance(ms,report){
    if(state.raids?.active)return advanceRaids(state,data,ms)
    if(!state.running)return null
    let time=Math.max(0,Math.floor(ms)),last=null
    while(time>0&&state.running){
      const id=state.active,a=data.actions[id],order=state.scheduled&&state.queue[0]
      let slice=time
      if(!a.foe&&(order||a.inputs||a.fort)){
        const period=workPeriod(a,state,data)
        const n=Math.min(order?order.left:Infinity,a.inputs?craftLimit(state,a):a.fort?fortSteps(state,data,a):Infinity)
        if(!n){state.running=false;bus.emit('queue',id);break}
        slice=Math.min(time,n*period-state.elapsed-state.remainder)
      }
      const h=state.hunt,start=h.time,rem=state.remainder
      const food={}
      if(report&&a.foe)for(const k of new Set(['ration',state.food,state.flasks[state.role]?.selected].filter(Boolean)))food[k]=state.items[k]
      const result=batch(slice,order?order.left:Infinity)
      if(report){
        for(const k in food){
          food[k]-=state.items[k]-(result?.items[k]||0)
          if(!food[k])delete food[k]
        }
        report(result,a.inputs,food)
      }
      const done=order&&result&&result.count>=order.left
      // A combat batch can finish its target with ticks to spare, even on a pack hit.
      if(a.foe&&done){
        slice=Math.min(slice,h.time-start-rem)
        state.remainder=0
      }
      time-=slice
      bus.emit('sample',{id,ms:slice,xp:result?.xp||0})
      if(result){
        last=result
      }
      if(!order||!result)break
      order.left-=result.count
      if(!done){
        if(!state.running&&!state.defeat)bus.emit('queue',id)
        break
      }
      state.queue.shift()
      state.running=state.scheduled=false
      const next=state.queue[0]?.id
      if(next&&!state.defeat&&(!data.actions[next].foe||state.role))choose(next,true)
      bus.emit('queue',next)
    }
    return last
  }
  function batch(ms,limit) {
    if(!state.running) return null
    const action=data.actions[state.active]
    const key=action.skill
    const msFixed=consumeTicks(state,ms)*balance.tick
    if(!msFixed)return null
    const startMastery=state.mastery[state.job]||0
    let count
    if(action.foe){
      const room=state.hunt.room,food=state.items.ration+(state.food==="ration"?0:state.items[state.food])
      count=advanceHunt(state,action,msFixed,gear,false,data,limit)
      const used=food-state.items.ration-(state.food==='ration'?0:state.items[state.food])
      if(used)bus.emit('food',used)
      if(room!==state.hunt.room)bus.emit('room',state.hunt.room)
    }
    else {
      if(state.hunt.injury||state.hunt.foodClock)recoverAtRest(state.hunt,msFixed,fightStats(null,state.xp.adventuring,gear).health)
      const period=workPeriod(action,state,data)
      state.elapsed+=msFixed
      count=Math.floor(state.elapsed/period)
      state.elapsed%=period
    }
    if(action.inputs){
      const available=craftLimit(state,action)
      count=Math.min(count,available)
      if(count===available){
        state.elapsed=state.remainder=0
        state.running=false
        if(!count)bus.emit('change',state.active)
      }
    }
    if(action.fort)count=Math.min(count,fortSteps(state,data,action))
    if(!count){
      if(state.defeat)bus.emit('defeat',state.defeat)
      return null
    }
    const pay=rewards(action,count)
    if(action.foe?.type?.extra)pay.copper+=thiefBonus(action,count)
    if(action.foe)pay.xp=combatGain(action,state.xp[key],count,fortPerk(state,'barracks'))
    if(action.foe&&state.role)Object.assign(pay,trainKills(state,data,action,count))
    if(action.foe&&state.job){
      const end=state.mastery[state.job]||0
      pay.masteryXP=end-startMastery
      pay.path=data.classes[state.role].jobs[state.job].name
      if(masteryLevel(end)>masteryLevel(startMastery))pay.masteryLevel=masteryLevel(end)
    }
    // A material stack can empty only on the last craft. Resolve earlier
    // qualities before releasing that slot, just as individual ticks do.
    const split=action.outputs?.length>1&&count>1&&Object.entries(action.inputs).some(([id,n])=>state.items[id]===n*paidCrafts(state,action,state.active,count))
    if(split){
      pay.items=craftBatch(state,action,count-1,data)
      for(const [id,n] of Object.entries(pay.items))storeItem(state,data,id,n)
      const final=craftBatch(state,action,1,data,count-1)
      for(const [id,n] of Object.entries(final)){
        storeItem(state,data,id,n)
        pay.items[id]=(pay.items[id]||0)+n
      }
    }else if(action.inputs)pay.items=craftBatch(state,action,count,data)
    const mastery=!action.fort&&data.tools?.[key]&&professionPay(state,data,state.active,count)
    if(mastery){
      pay.xp=mastery.xp
      pay.copper+=mastery.copper
      pay.profession=mastery
    }
    const before=level(state.xp[key],state.options.virtual,key)
    const cap=skillCurve(key)[data.skills[key].cap]??balance.xpLimit
    pay.xp=Math.min(pay.xp,Math.max(0,cap-state.xp[key]))
    if(key==='herbalism')pay.items[state.active]=apothecaryYield(data,state.counts[state.active],count)
    if(key==='fishing')fishingDrops(state,data,count,pay.items)
    if(key==='mining')miningDrops(state,data,count,pay.items)
    if(['mining','herbalism','alchemy','cooking','woodcutting','enchanting'].includes(key)){
      const output=action.outputs?.[0]||state.active
      pay.items[output]+=toolExtras(state,key,state.counts[state.active],count)
    }
    if(mastery?.extra)pay.items[action.outputs?.[0]||state.active]+=mastery.extra
    if(action.inputs)pay.consumed=paidCrafts(state,action,state.active,count)
    state.xp[key]+=pay.xp
    const visit=wildlifeReward(state,data,action,count)
    if(visit){
      pay.wildlife=visit
      pay.copper+=visit.copper
    }
    state.copper+=pay.copper
    if(action.region)gatherRegion(state,data,action.region,count,pay)
    if(action.foe?.rare)state.tracks[action.zone]=0
    state.counts[state.active]+=count
    if(action.foe){
      const grades={}
      rollLoot(state,action.foe,count,pay.items,data,grades)
      if(Object.keys(grades).length)pay.grades=grades
    }
    if(data.legacy)legacyPay(state,data,state.active,count,pay)
    for(const [id,n] of Object.entries(pay.items)){
      if(!split)storeItem(state,data,id,n)
      if(n&&state.overflow[id])pay.overflow=true
    }
    const after=level(state.xp[key],state.options.virtual,key)
    const result={...pay,count,id:state.active,before,after}
    if(action.fort){
      const forge=level(state.xp.smithing,false,'smithing')
      const gain=Math.min(rewards(action,count).xp,Math.max(0,skillCurve('smithing')[data.skills.smithing.cap]-state.xp.smithing))
      state.xp.smithing+=gain
      result.forge={xp:gain,before:forge,after:level(state.xp.smithing,false,'smithing')}
      if(!fortSteps(state,data,action)){
        result.built=finishFort(state,data,action)
        state.active=null
        state.running=state.scheduled=false
        state.elapsed=state.remainder=0
      }
    }
    const awards=earnTitles(state,data)
    if(awards.length)result.honours=awards
    bus.emit('reward',result)
    if(after>before) bus.emit('level',{skill:key,rank:after})
    if(result.forge?.after>result.forge?.before)bus.emit('level',{skill:'smithing',rank:result.forge.after})
    if(state.defeat)bus.emit('defeat',state.defeat)
    return result
  }
  function trade(vendor,id,side,n){
    if(side==='sell'&&protectedItem(state,id))return false
    const price=tradePrice(data,vendor,id,side,state)
    if(!price || !Number.isSafeInteger(n) || n<1 || n>tradeLimit(state,price,id,side))return false
    if(data.items[id].recipe&&(state.items[id]||n!==1))return false
    if(side==='buy'&&(!roomFor(state,data,id)||state.overflow[id]))return false
    const delta=side==='buy'?n:-n
    if(side==='buy')storeItem(state,data,id,n)
    else {state.items[id]+=delta;trimGrades(state,id,state.items[id])}
    const active=data.actions[state.active]
    if(active?.inputs&&!craftLimit(state,active))state.running=false
    state.copper-=price*delta
    bus.emit('change',state.active)
    return true
  }
  function upgradeTool(key,rank,stage){
    const deal=toolOffer(state,data,key)
    if(!deal?.ready||deal.rank!==rank||deal.stage!==stage)return false
    const {trial,inputs,next}=deal
    const a=data.actions[state.active]
    const fraction=a?.skill===key?state.elapsed/workPeriod(a,state,data):0
    for(const [id,n] of Object.entries(inputs))state.items[id]-=n
    state.copper-=next.price
    if(trial)state.spentMarks[trial.zone]=(state.spentMarks[trial.zone]||0)+trial.marks
    if(trial&&stage+1<data.tools[key].trials.length)state.trials[key]=stage+1
    else{
      delete state.trials[key]
      if(key==='mining')state.pick++
      else state.tools[key]=rank+1
      if(fraction)state.elapsed=Math.floor(fraction*workPeriod(a,state,data)/balance.tick)*balance.tick
    }
    if(a?.inputs&&!craftLimit(state,a))state.running=false
    bus.emit('change',state.active)
    return true
  }
  function upgradePick(index){
    return index<=3&&upgradeTool('mining',index-1,0)
  }
  function bulk(offer){
    if(!sellOffer(state,data,offer))return false
    const a=data.actions[state.active]
    if(a?.inputs&&!craftLimit(state,a))state.running=false
    bus.emit('change',state.active)
    return true
  }
  function manage(kind,index,expected){
    const edit={temper:temperGear,salvageGear,bind:bindRune,disenchant,redeem:redeemGear,outfit:outfitChange,talent:invest,bag:purchaseBag,collect:collectStack}
    if(!Object.hasOwn(edit,kind)||!edit[kind](state,data,index,expected))return false
    gear=attributes(state.equipped,data,state)
    bus.emit('change',state.active)
    return true
  }
  return {runQueue,bulk,manage,eat,choose,pause,advance,equip,train,specialize,trade,upgradePick,upgradeTool}
}
