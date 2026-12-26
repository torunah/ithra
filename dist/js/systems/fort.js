import { balance,fortRank,level } from '../core/formulas.js'
import { collectStack } from './bags.js'
import { materialIssue } from './highmere.js'

// ranks holds finished levels. paid marks the level under construction, whose progress is its activity count.
export const freshFort=()=>({ranks:{},paid:[]})
export function fortOpen(s,d){return !!d.fort&&s.quests[d.fort.quest]==='done'}
export function nextStage(s,d,key){
  const rank=fortRank(s,key)+1,id='fort_'+key+rank,step=d.fort.steps[id]
  return step?{id,rank,step,...d.fort.stages[rank-1],done:s.counts[id],paid:s.fort.paid.includes(key)}:null
}
// Every requirement of the next level, met or not, in the order the card lists them.
export function fortNeeds(s,d,key,next=nextStage(s,d,key)){
  if(!next)return []
  const hall=fortRank(s,'hall'),needs=[]
  if(key!=='hall')needs.push({id:'hall',name:'Great hall '+next.rank,have:hall?'Level '+hall:'Not built',met:hall>=next.rank,issue:'Great hall '+next.rank+' first'})
  for(const id of ['carpentry','smithing']){
    const rank=level(s.xp[id],false,id),name=d.skills[id].name+' '+next.level
    needs.push({id,name,have:'Level '+rank,met:rank>=next.level,issue:name})
  }
  needs.push({id:'coin',met:s.copper>=next.price,issue:'Need more coin'})
  for(const [id,n] of Object.entries(next.materials))needs.push({id,material:true,met:!materialIssue(s,d,id,n),issue:'Check supplies'})
  return needs
}
export function fortOffer(s,d,key){
  if(!d.fort||!Object.hasOwn(d.fort.buildings,key))return null
  const next=nextStage(s,d,key)
  if(!next)return {issue:'Finished'}
  const issue=!fortOpen(s,d)?'Find the fort first':next.paid?'Paid':
    fortNeeds(s,d,key,next).find(need=>!need.met)?.issue||''
  return {...next,issue}
}
export function payFort(s,d,key,rank){
  const offer=fortOffer(s,d,key)
  if(!offer||offer.issue||offer.rank!==rank)return false
  s.copper-=offer.price
  for(const [id,n] of Object.entries(offer.materials))s.items[id]-=n
  s.fort.paid.push(key)
  return true
}
// The last step opens the level at once, on screen or while away.
export function finishFort(s,d,a){
  s.fort.ranks[a.fort]=a.rank
  s.fort.paid=s.fort.paid.filter(key=>key!==a.fort)
  for(const id of Object.keys(s.overflow))collectStack(s,d,id)
  return {name:d.fort.buildings[a.fort].name,rank:a.rank}
}
export function readFort(v,s,d,guard){
  guard(v&&typeof v==='object'&&v.ranks&&typeof v.ranks==='object'&&!Array.isArray(v.ranks)&&Array.isArray(v.paid))
  const fort=freshFort(),{buildings,stages,steps}=d.fort
  for(const [key,rank] of Object.entries(v.ranks)){
    guard(Object.hasOwn(buildings,key)&&Number.isInteger(rank)&&rank>0&&rank<=stages.length)
    fort.ranks[key]=rank
  }
  for(const key of v.paid){
    guard(typeof key==='string'&&Object.hasOwn(buildings,key)&&!fort.paid.includes(key)&&(fort.ranks[key]||0)<stages.length)
    fort.paid.push(key)
  }
  for(const [id,a] of Object.entries(steps)){
    const rank=fort.ranks[a.fort]||0,goal=stages[a.rank-1].steps,building=a.rank===rank+1&&fort.paid.includes(a.fort)
    if(a.rank<=rank)guard(s.counts[id]===goal)
    else guard(building?s.counts[id]<goal:!s.counts[id])
    if(a.fort!=='hall'&&(a.rank<=rank||building))guard((fort.ranks.hall||0)>=a.rank)
  }
  guard(!Object.keys(fort.ranks).length&&!fort.paid.length||s.quests[d.fort.quest]==='done')
  return fort
}
