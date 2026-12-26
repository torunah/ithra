import { fortPerk } from '../core/formulas.js'
export function stackCount(s){return Object.values(s.items).filter(Boolean).length}
export function capacity(s,d){
  return s.bagBase+fortPerk(s,'store')+(s.town?.built?.includes('house')?d.hall.buildings.house.slots:0)+d.bags.tiers.slice(0,s.bagTier).reduce((sum,t)=>sum+t[1],0)
}
export const bagIsFull=(s,d)=>stackCount(s)>=capacity(s,d)||Object.keys(s.overflow).length>0
export function roomFor(s,d,id){
  return !!s.items[id]||stackCount(s)<capacity(s,d)
}
// Earned items always survive a full bag, including offline batches.
export function storeItem(s,d,id,n){
  if(!n)return
  s.found[id]=true
  if(!roomFor(s,d,id)){
    s.overflow[id]=(s.overflow[id]||0)+n
    return
  }
  s.items[id]+=n+(s.overflow[id]||0)
  delete s.overflow[id]
}
// Each class has one starter weapon. It arrives with the hero and is never handed out twice.
export function ownsItem(s,id){
  return !!s.items[id]||!!s.overflow?.[id]||[s.equipped,...Object.values(s.loadouts||{})].some(set=>Object.values(set||{}).includes(id))
}
export function grantStarter(s,d,role){
  const id=d.classes[role].starter
  if(id&&!ownsItem(s,id))storeItem(s,d,id,1)
}
export function collectStack(s,d,id){
  if(!Object.hasOwn(s.overflow,id)||!roomFor(s,d,id))return false
  s.items[id]+=s.overflow[id]
  delete s.overflow[id]
  return true
}
export function purchaseBag(s,d,index){
  const bag=d.bags.tiers[index]
  if(index!==s.bagTier||!bag||s.copper<bag[2])return false
  s.copper-=bag[2]
  s.bagTier++
  for(const id of Object.keys(s.overflow))collectStack(s,d,id)
  return true
}
