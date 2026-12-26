import { forgeCosts } from '../core/formulas.js'
import { protectedItem } from './organizer.js'

export function temperOffer(s,d,id,finish=null){
  const item=d.items[id]
  if(!d.temper||!item?.slot||item.starter||(!s.items[id]&&!Object.values(s.equipped).includes(id)))return null
  const {rank,finish:old}=s.tempering[id]||{rank:0,finish:null}
  if(finish===null?rank>=d.temper.limit:!rank||finish===old||!Object.hasOwn(d.temper.finishes,finish))return null
  const {copper,inputs}=forgeCosts(d,item,rank,finish)
  let issue=s.copper<copper?'Not enough coin':''
  for(const [key,n] of Object.entries(inputs)){
    if(protectedItem(s,key))issue='Unlock '+d.items[key].name
    else if(s.items[key]<n)issue='Missing materials'
    else if(s.queue.some(q=>d.actions[q.id].inputs?.[key])||d.actions[s.active]?.inputs?.[key])issue='Materials in use'
  }
  return {rank,old,finish,copper,inputs,issue}
}
export function temperGear(s,d,id,expected){
  if(!expected)return false
  const offer=temperOffer(s,d,id,expected.finish)
  if(!offer||offer.issue||offer.rank!==expected.rank||offer.old!==expected.old)return false
  s.copper-=offer.copper
  for(const [key,n] of Object.entries(offer.inputs))s.items[key]-=n
  s.tempering[id]={rank:offer.rank+(offer.finish?0:1),finish:offer.finish||offer.old}
  return true
}
