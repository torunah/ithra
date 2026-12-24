import { fits,tradePrice,balance } from '../core/formulas.js'
import { storeItem } from './bags.js'

export const newOrganizer=()=>({queue:[],scheduled:false,tabs:[],locked:[],loadouts:{}})
export function validOrder(d,id,n){
  return typeof id==='string'&&Object.hasOwn(d.actions,id)&&Number.isSafeInteger(n)&&n>=1&&n<=999999
}
export function readOrganizer(s,v,d,guard){
  const valid=id=>typeof id==='string'&&Object.hasOwn(d.items,id)
  const ids=list=>Array.isArray(list)&&list.every(valid)&&new Set(list).size===list.length
  guard(Array.isArray(v.queue)&&v.queue.length<=30&&typeof v.scheduled==='boolean')
  for(const {id,left} of v.queue){
    guard(validOrder(d,id,left))
    s.queue.push({id,left})
  }
  guard(!v.scheduled||v.active===v.queue[0]?.id)
  s.scheduled=v.scheduled
  guard(ids(v.locked)&&Array.isArray(v.tabs)&&v.tabs.length<=12)
  s.locked=v.locked
  for(const {name,items} of v.tabs){
    guard(typeof name==='string'&&name.trim()&&name.length<=24&&ids(items))
    s.tabs.push({name,items})
  }
  guard(ids(s.tabs.flatMap(t=>t.items)))
  guard(v.loadouts&&typeof v.loadouts==='object'&&!Array.isArray(v.loadouts))
  for(const [role,set] of Object.entries(v.loadouts)){
    guard(Object.hasOwn(d.classes,role)&&set&&typeof set==='object')
    const gear={}
    for(const slot of Object.keys(d.slots)){
      const id=set[slot]
      guard(id===null||valid(id)&&fits(d,id,slot)&&(!d.items[id].role||d.items[id].role===role))
      gear[slot]=id
    }
    s.loadouts[role]=gear
  }
}

// Gear is shared between classes. Move the net difference, including stored overflow.
export function changeLoadout(s,d,role){
  if(role===s.role)return
  if(s.role)s.loadouts[s.role]={...s.equipped}
  const target=s.loadouts[role]
  if(!target)return
  const pool={...s.items}
  for(const [id,n] of Object.entries(s.overflow))pool[id]+=n
  for(const id of Object.values(s.equipped))if(id)pool[id]++
  const delta={}
  for(const [slot,id] of Object.entries(target)){
    const old=s.equipped[slot]
    if(old)delta[old]=(delta[old]||0)+1
    s.equipped[slot]=id&&pool[id]>0?id:null
    if(s.equipped[slot]){
      pool[id]--
      delta[id]=(delta[id]||0)-1
    }
  }
  for(const [id,n] of Object.entries(delta))if(n<0){
    if(s.overflow[id]){
      s.overflow[id]+=n
      if(!s.overflow[id])delete s.overflow[id]
    }else s.items[id]+=n
  }
  for(const [id,n] of Object.entries(delta))if(n>0)storeItem(s,d,id,n)
}
export function protectedItem(s,id){
  return s.locked.includes(id)||Object.entries(s.loadouts).some(([role,set])=>role!==s.role&&Object.values(set).includes(id))
}
export function saleOffer(s,d,rarity,kind){
  const rows=[]
  for(const [id,n] of Object.entries(s.items)){
    const item=d.items[id]
    if(!n||item.rarity!==rarity||protectedItem(s,id)||item.recipe||item.bound||item.starter)continue
    if(kind!=='all'&&(kind==='gear')!==!!item.slot)continue
    const price=tradePrice(d,item.slot?'forge':'goods',id,'sell')
    if(price)rows.push({id,n,price})
  }
  return {rarity,kind,rows,total:rows.reduce((sum,r)=>sum+r.price*r.n,0)}
}
export function sellOffer(s,d,offer){
  if(!offer?.rows.length||s.copper+offer.total>balance.xpLimit)return false
  // Only sell quantities shown at confirmation, even when new loot arrives.
  const current=saleOffer(s,d,offer.rarity,offer.kind)
  if(!offer.rows.every(r=>current.rows.some(c=>c.id===r.id&&c.n>=r.n&&c.price===r.price)))return false
  for(const row of offer.rows)s.items[row.id]-=row.n
  s.copper+=offer.total
  return true
}
