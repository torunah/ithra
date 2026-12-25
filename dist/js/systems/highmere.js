import { balance,contract,level } from '../core/formulas.js'
import { protectedItem } from './organizer.js'

// Leave locked stacks, the current recipe and queued ingredients untouched.
export function materialIssue(s,d,id,amount){
  if(protectedItem(s,id))return 'Locked'
  if(s.items[id]<amount)return 'Need '+(amount-s.items[id])
  if(s.running&&d.actions[s.active]?.inputs?.[id])return 'In use'
  if(s.queue.some(step=>d.actions[step.id].inputs?.[id]))return 'Queued ingredient'
  return ''
}
export function guildOrder(s,d,id){
  const order=contract(s,d,id)
  if(!order)return null
  const {key,pay,amount,rep,serial}=order
  const required=d.actions[id].level
  const issue=level(s.xp[key],false,key)<required?'Requires Lv. '+required:
    Math.max(s.copper+pay,(s.town.rep[key]||0)+rep,serial+1)>balance.xpLimit?'At limit':
    materialIssue(s,d,id,amount)
  return {...order,issue}
}
export function deliverOrder(s,d,id,serial){
  const o=guildOrder(s,d,id)
  if(!o||o.issue||serial!==o.serial)return false
  s.items[id]-=o.amount
  s.copper+=o.pay
  s.town.rep[o.key]=(s.town.rep[o.key]||0)+o.rep
  s.town.deliveries[o.key]=serial+1
  return true
}
