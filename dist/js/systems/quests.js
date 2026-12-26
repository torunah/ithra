import { level } from '../core/formulas.js'
import { storeItem } from './bags.js'
// Lifetime action counts include offline batches. Take a baseline only on acceptance.
function questCount(s,q){
  return q.actions.reduce((total,id)=>total+s.counts[id],0)
}
export function questStatus(s,id,q){
  if(q.requires&&!q.requires.some(key=>s.quests[key]==='done'))return {stage:'locked',count:0}
  const start=s.quests[id]
  if(start===undefined)return {stage:'offer',count:0}
  if(start==='done')return {stage:'done',count:q.goal}
  const count=Math.min(q.goal,Math.max(0,questCount(s,q)-start))
  return {stage:count===q.goal?'ready':'active',count}
}
export const questTally=(q,count)=>q.whole&&q.goal>99?Math.floor(100*count/q.goal)+'%':count+' / '+q.goal
// The board offers work close to your level. Accepted quests stay visible at any level.
export function questNeeds(d,q){
  const a=d.actions[q.actions[0]]
  return {skill:a.skill,level:a.foe?.level||a.level||1}
}
export function questInReach(s,d,q){
  const need=questNeeds(d,q)
  return level(s.xp[need.skill],false,need.skill)>=need.level-2
}
export function questAction(s,data,id,verb){
  const q=data.quests[id]
  if(!Object.hasOwn(data.quests,id))return false
  const {stage}=questStatus(s,id,q)
  if(verb==='accept'&&stage==='offer'){
    // Fort chapters count all work on their building, even from before the quest.
    s.quests[id]=q.whole?0:questCount(s,q)
  }else if(verb==='claim'&&stage==='ready'){
    s.quests[id]='done'
    s.copper+=q.copper
    storeItem(s,data,q.item,q.quantity)
  }else return false
  return true
}

// A region seal uses lifetime hunts, while each story objective starts on acceptance.
export function regionProgress(s,d,key){
  const area=d.zones[key],chapter=d.campaign[key]
  const goals=area.hunts.map(monster=>{
    const f=d.monsters[monster],id=f.huntId||monster,goal=f.boss?1:f.elite?2:chapter.kills
    return {id,goal,count:Math.min(goal,s.counts[id])}
  })
  const next=chapter.steps.find(id=>s.quests[id]!=='done')
  const story=next?chapter.steps.indexOf(next):chapter.steps.length
  const total=goals.length+chapter.steps.length
  const done=story+goals.filter(g=>g.count===g.goal).length
  return {next,story,goals,done,total,complete:done===total,claimed:s.seals.includes(key)}
}
export function claimRegion(s,d,key){
  if(!Object.hasOwn(d.campaign,key))return false
  const progress=regionProgress(s,d,key)
  if(!progress.complete||progress.claimed)return false
  s.seals.push(key)
  s.copper+=d.campaign[key].purse
  return true
}

export function newlyReady(s,d,result){
  for(const [id,q] of Object.entries(d.quests)){
    if(q.actions.includes(result.id)&&questStatus(s,id,q).stage==='ready'&&
      questCount(s,q)-result.count<s.quests[id]+q.goal)return q.title
  }
}
