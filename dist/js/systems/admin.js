import { trimGrades } from '../systems/quality.js'
import { restore } from '../core/save.js'
import { createGame } from '../core/game.js'
import { createBus } from '../core/events.js'
import { newHunt,returnPurse } from './combat.js'
import { regionProgress } from './quests.js'
import { storeItem,collectStack } from './bags.js'
import { swapGear } from './equipment.js'
import { balance,skillCurve,level,classCurve,masteryGoal,craftLimit,workPeriod,validBuild,pointBudget,fits,fortRank,fortSteps,siegeOpen } from '../core/formulas.js'

function integer(n,min=0,max=balance.xpLimit){
  if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Use a whole number from '+min+' to '+max+'.')
  return n
}
function entry(table,key){
  if(!Object.hasOwn(table,key))throw Error('Choose a valid entry.')
  return table[key]
}
function grant(s,d,id,n,set=false){
  const item=entry(d.items,id)
  const old=s.items[id]+(s.overflow[id]||0)
  const total=integer(set?n:n+old,0,item.bound||item.recipe?1:balance.xpLimit)
  if(item.starter)throw Error('Starter gear is reserved for its hero.')
  if(total<old&&s.locked.includes(id))throw Error('Unlock this item in Inventory first.')
  if(total>old)storeItem(s,d,id,total-old)
  if(total<old){
    trimGrades(s,id,total)
    if(s.overflow[id]){
      if(total)s.overflow[id]=total
      else delete s.overflow[id]
    }else s.items[id]=total
  }
  return item.name+' · '+total+' in storage'+(s.overflow[id]?' (overflow)':'')
}
function clearFight(s){
  s.active=s.target=s.zone=s.defeat=null
  s.running=s.scheduled=false
  s.elapsed=s.remainder=0
  returnPurse(s)
  s.hunt=newHunt()
}
function setSkill(s,d,key,n){
  const skill=entry(d.skills,key)
  s.xp[key]=skillCurve(key)[integer(n,1,skill.cap||balance.virtualMax)]
  const a=d.actions[s.active]
  if(key==='adventuring'){
    s.hunt.injury=0
    if(s.target&&!a?.rooms&&d.actions[s.target].foe.level>n)s.zone=s.target=null
  }
  if(a?.rooms?key===a.gate&&a.required>n:a?.skill===key&&(a.foe?.level||a.level||1)>n)clearFight(s)
  if(key==='mining'&&d.mining.picks[s.pick].level>n){s.pick=0;delete s.trials.mining}
  if(s.tools[key]&&d.tools[key].tiers[s.tools[key]].level>n){delete s.tools[key];delete s.trials[key]}
  return skill.name+' · Level '+n
}
function setTool(s,d,key,n){
  const tool=entry(d.tools,key),tier=tool.tiers[integer(n,0,tool.tiers.length-1)]
  const a=d.actions[s.active],fraction=a?.skill===key?s.elapsed/workPeriod(a,s,d):0
  if(level(s.xp[key],false,key)<tier.level)setSkill(s,d,key,tier.level)
  if(key==='mining')s.pick=n
  else s.tools[key]=n
  delete s.trials[key]
  if(fraction)s.elapsed=Math.floor(fraction*workPeriod(a,s,d)/balance.tick)*balance.tick
  return tier.name+' '+tool.type+' equipped'
}
function heroEdit(s,d,op,id,n){
  const [role,job]=id.split('.'),hero=entry(d.classes,role)
  if(op==='recruit'){
    if(s.training[role])throw Error('Already recruited.')
    if(d.actions[s.active]?.foe)clearFight(s)
    const wallet=s.copper
    s.copper+=d.training.fee
    if(!createGame(s,d,createBus()).train(role,'learn'))throw Error('Recruitment unavailable.')
    s.copper=wallet
    return hero.name+' recruited and selected'
  }
  const r=entry(s.training,role)
  if(op==='combat'){
    if(role===s.role)return setSkill(s,d,'adventuring',n)
    s.reserves[role].xp=skillCurve('adventuring')[integer(n,1,d.skills.adventuring.cap)]
    s.reserves[role].injury=0
  }else if(op==='class'){
    r.xp=classCurve[integer(n,1,d.training.cap)]
    if((r.trial||r.known.length)&&n<d.training.trialLevel)throw Error('Known paths require class level '+d.training.trialLevel+'.')
    r.rank=d.training.lessons.filter(([lv])=>n>=lv).length
    for(const k of r.known)if(s.builds[k]&&!validBuild(s.builds[k],pointBudget(r.xp)))delete s.builds[k]
    if(role===s.role)s.hunt.cooldown=0
  }else{
    const path=entry(hero.jobs,job)
    if(op==='refund'){
      delete s.builds[job]
      return path.name+' talents refunded'
    }
    r.xp=Math.max(r.xp,classCurve[d.training.trialLevel])
    r.rank=Math.max(r.rank,1)
    if(!r.known.includes(job))r.known.push(job)
    if(r.trial===job){r.trial=null;r.progress=0}
    if(!r.selected){
      r.selected=job
      if(role===s.role){s.job=job;s.hunt.cooldown=0}
    }
    s.mastery[job]=masteryGoal(integer(n,1,100))
    return path.name+' · Mastery '+n
  }
  return hero.name+' · '+op+' level '+n
}
function completeStory(s,d,id){
  const q=entry(d.quests,id)
  if(q.requires&&!q.requires.some(k=>s.quests[k]==='done'))completeStory(s,d,q.requires[0])
  s.quests[id]='done'
}
// Frames match the pictures: ruin, then a building site and a finished level, three times over.
function placeFort(s,d,key,frame){
  const rank=frame>>1,site=frame%2
  if(rank)s.fort.ranks[key]=rank
  else delete s.fort.ranks[key]
  s.fort.paid=s.fort.paid.filter(k=>k!==key)
  if(site)s.fort.paid.push(key)
  for(const [id,a] of Object.entries(d.fort.steps))if(a.fort===key){
    const goal=d.fort.stages[a.rank-1].steps
    s.counts[id]=a.rank<=rank?goal:site&&a.rank===rank+1?Math.floor(goal*.4):0
  }
}
// A building never stands above the hall, so the hall follows it up and pulls it down.
function setFort(s,d,key,frame){
  const b=entry(d.fort.buildings,key)
  integer(frame,0,d.fort.stages.length*2)
  completeStory(s,d,d.fort.quest)
  placeFort(s,d,key,frame)
  if(key==='hall'){
    const hall=fortRank(s,'hall')
    for(const id of Object.keys(d.fort.buildings))if(id!=='hall'&&fortRank(s,id)+s.fort.paid.includes(id)>hall)placeFort(s,d,id,hall*2)
  }else if(Math.ceil(frame/2)>fortRank(s,'hall'))placeFort(s,d,'hall',Math.ceil(frame/2)*2)
  stopFort(s,d)
  if(frame%2){
    const rank=(frame>>1)+1,a=d.actions['fort_'+key+rank],low=a.level&&level(s.xp[a.skill],false,a.skill)<a.level
    if(low)setSkill(s,d,a.skill,a.level)
    createGame(s,d,createBus()).choose('fort_'+key+rank)
    return b.name+' · Building level '+rank+(low?' · '+d.skills[a.skill].name+' raised to '+a.level:'')
  }
  return b.name+(frame?' · Level '+frame/2:' · Ruin')
}
// Work or a battle that the new fort no longer allows ends here.
function stopFort(s,d){
  const a=d.actions[s.active],target=d.actions[s.target]
  if(a?.fort&&!fortSteps(s,d,a)||a&&!siegeOpen(s,a)||target&&!siegeOpen(s,target))clearFight(s)
}
// Try on any piece the current hero can use, adding one copy if none is spare.
function wear(s,d,id){
  const item=entry(d.items,id),slot=Object.keys(d.slots).find(k=>fits(d,id,k))
  if(!slot)throw Error('This item cannot be worn.')
  if(s.equipped[slot]===id)throw Error(item.name+' is already worn.')
  if(item.starter&&!s.items[id])throw Error('Starter gear is reserved for its hero.')
  let note=''
  if(level(s.xp.adventuring,false,'adventuring')<item.requiredCombat){
    setSkill(s,d,'adventuring',item.requiredCombat)
    note=' · Combat raised to '+item.requiredCombat
  }
  if(!s.items[id]){
    if(s.overflow[id]){
      if(!--s.overflow[id])delete s.overflow[id]
    }
    s.items[id]=1
  }
  if(!swapGear(s,d,slot,id))throw Error('Requires '+(d.classes[item.weaponRole||item.role]?.name||'another hero')+'.')
  return item.name+' equipped'+note
}
function wearSet(s,d,name){
  const pieces=Object.entries(d.items).filter(([,t])=>t.set===name&&t.role===s.role&&t.slot)
  if(!pieces.length)throw Error('Choose a set for the current hero.')
  for(const [id,t] of pieces)if(s.equipped[t.slot]!==id)wear(s,d,id)
  return name+' equipped · '+pieces.length+' pieces'
}
function applyAdmin(s,d,op,id,n){
  switch(op){
    case 'give':return grant(s,d,id,integer(n,1))
    case 'set':return grant(s,d,id,integer(n),true)
    case 'wallet':s.copper=integer(n);return 'Wallet updated'
    case 'gold':s.copper=integer(s.copper+integer(n,1)*balance.gold);return 'Added '+n+' gold'
    case 'bags':
      s.bagTier=d.bags.tiers.length
      s.bagBase=Object.keys(d.items).length
      for(const k in s.overflow)collectStack(s,d,k)
      return 'All bags and a slot for every item'
    case 'heal':
      s.hunt.injury=s.hunt.foodClock=0
      for(const r of Object.values(s.reserves))r.injury=r.foodClock=0
      s.defeat=null
      return 'Roster fully healed'
    case 'skill':return setSkill(s,d,id,n)
    case 'tool':return setTool(s,d,id,n)
    case 'maxTools':
      for(const k in d.tools)setTool(s,d,k,d.tools[k].tiers.length-1)
      return 'All legendary tools equipped'
    case 'recruit':case 'class':case 'combat':case 'mastery':case 'refund':return heroEdit(s,d,op,id,n)
    case 'materials':{
      const a=entry(d.actions,id)
      if(!a.inputs)throw Error('Choose a recipe.')
      for(const [k,v] of Object.entries(a.inputs))grant(s,d,k,v*integer(n,1,999999))
      if(a.plan&&!s.items[a.plan]&&!s.overflow[a.plan])grant(s,d,a.plan,1)
      return 'Supplies for '+n+' × '+a.label+' · Check overflow if bags are full'
    }
    case 'wearSet':return wearSet(s,d,id)
    case 'wear':return wear(s,d,id)
    case 'fort':return setFort(s,d,id,n)
    case 'fortAll':
      integer(n,0,d.fort.stages.length)
      setFort(s,d,'hall',n*2)
      for(const key of Object.keys(d.fort.buildings))setFort(s,d,key,n*2)
      return n?'Every building at level '+n:'Larkhold is a ruin again'
    case 'fortFire':
      if(integer(n,0,1)){
        completeStory(s,d,'fort4')
        setFort(s,d,'tower',6)
        return 'The tower burns again'
      }
      delete s.quests.fort4
      return 'The tower is dark. Its last quest is open again'
    case 'quest':completeStory(s,d,id);return 'Story and prerequisites completed without rewards'
    case 'rare':entry(d.provinces,id);s.tracks[id]=-1;return 'Rare encounter revealed'
    case 'region':{
      const p=entry(d.provinces,id)
      for(const k of [...p.steps,...d.campaign[id].steps])completeStory(s,d,k)
      for(const g of regionProgress(s,d,id).goals)s.counts[g.id]=Math.max(s.counts[g.id],g.goal)
      s.counts[p.gather]=Math.max(s.counts[p.gather],60)
      s.counts[p.rareId]=Math.max(s.counts[p.rareId],3)
      if(!s.secrets.includes(id))s.secrets.push(id)
      if(!s.seals.includes(id))s.seals.push(id)
      return d.zones[id].name+' · Story, standing, discovery and seal updated'
    }
    case 'count':
      entry(d.actions,id)
      s.counts[id]=integer(n)
      return 'Lifetime count set to '+n
    case 'marks':
      entry(d.dungeons,id)
      s.counts[id]+=integer(n,1)
      return 'Added '+n+' clears and '+n*(d.dungeons[id].heroic?2:1)+' marks'
    case 'time':{
      if(!s.running)throw Error('Start an activity first.')
      let xp=0,count=0
      createGame(s,d,createBus()).advance(integer(n,1,720)*60000,r=>{if(r){xp+=r.xp;count+=r.count}})
      return (s.defeat?'Defeated':s.running?'Advanced '+n+' min':'Activity stopped')+' · '+count+' completions · +'+xp+' XP'
    }
    default:throw Error('Unknown edit.')
  }
}
// No edits reach the active game until both schema validation and storage succeed.
export function adminDraft(state,d,op,id,n){
  const s=restore(JSON.stringify(state),d)
  const message=applyAdmin(s,d,op,id,n)
  const a=d.actions[s.active]
  if(a?.inputs&&!craftLimit(s,a))s.running=false
  return {next:restore(JSON.stringify(s),d),message}
}
