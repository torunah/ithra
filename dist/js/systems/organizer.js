import { trimGrades,returnGrade } from '../systems/quality.js'
import { professionPay,paidCrafts,toolExtras,attributes,fightStats,fits,tradePrice,balance } from '../core/formulas.js'
import { storeItem } from './bags.js'

export const newOrganizer=()=>({queue:[],scheduled:false,tabs:[],locked:[],loadouts:{},reserves:{}})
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
  for(const {name,items:filed} of v.tabs){
    // Update 81 and earlier filed this literal text instead of an item ID.
    const items=Array.isArray(filed)?filed.filter(id=>id!=='${id}'):filed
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

// The active hero lives in the simulation. Only inactive heroes have reserve entries.
export function changeLoadout(s,d,role,size){
  if(!s.role||role===s.role)return size
  const {injury,foodClock}=s.hunt
  s.reserves[s.role]={xp:s.xp.adventuring,injury,foodClock,fed:s.fed,power:s.power,size:s.size}
  s.loadouts[s.role]=s.equipped
  const hero=s.reserves[role]
  s.equipped=s.loadouts[role]??Object.fromEntries(Object.keys(d.slots).map(k=>[k,null]))
  s.xp.adventuring=hero?.xp??0
  s.fed=hero?.fed??0
  s.power=hero?.power??0
  delete s.reserves[role]
  delete s.loadouts[role]
  // Paused fights and dungeon rooms cannot be passed to another hero.
  if(d.actions[s.active]?.foe){
    s.active=null
    s.running=s.scheduled=false
    s.elapsed=s.remainder=0
  }
  s.zone=s.target=s.defeat=null
  Object.assign(s.hunt,{room:0,injury:hero?.injury??0,foodClock:hero?.foodClock??0})
  return hero?.size??size
}

export function returnGear(s,d,role){
  const set=s.loadouts[role],hero=s.reserves[role]
  if(!hero||!set||!Object.hasOwn(s.reserves,role))return false
  for(const [slot,id] of Object.entries(set)){
    returnGrade(s,role,slot,id)
    if(id)storeItem(s,d,id,1)
    set[slot]=null
  }
  const stats=heroStats(s,d,role)
  hero.injury=Math.min(hero.injury,stats.health-1)
  return true
}

export function heroStats(s,d,role){
  const active=role===s.role,hero=s.reserves[role]
  const set=active?s.equipped:s.loadouts[role]
  const xp=active?s.xp.adventuring:hero.xp
  const view={...s,role,job:s.training[role].selected}
  const {health}=fightStats(null,xp,attributes(set,d,view))
  return {xp,health,hp:health-(active?s.hunt.injury:hero.injury),slots:Object.values(set).filter(Boolean).length}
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
    const price=tradePrice(d,item.slot?'forge':'goods',id,'sell',s)
    if(price)rows.push({id,n,price})
  }
  return {rarity,kind,rows,total:rows.reduce((sum,r)=>sum+r.price*r.n,0)}
}
export function sellOffer(s,d,offer){
  if(!offer?.rows.length||s.copper+offer.total>balance.xpLimit)return false
  // Only sell quantities shown at confirmation, even when new loot arrives.
  const current=saleOffer(s,d,offer.rarity,offer.kind)
  if(!offer.rows.every(r=>current.rows.some(c=>c.id===r.id&&c.n>=r.n&&c.price===r.price)))return false
  for(const row of offer.rows){
    s.items[row.id]-=row.n
    trimGrades(s,row.id,s.items[row.id])
  }
  s.copper+=offer.total
  return true
}

// Reserve inventory as the recipe tree is traversed. Only deterministic sources can
// be scheduled. A rare drop or a combat ingredient must already be in the bag.
export function planBatch(s,d,recipe,amount){
  const projected={counts:{...s.counts}},planned={},stock={...s.items},steps=[],missing={},sources={}
  for(const [id,a] of Object.entries(d.actions)){
    if(a.province||a.region)continue
    if(a.outputs?.length===1)sources[a.outputs[0]]=id
    if(['mining','fishing','herbalism','woodcutting','enchanting'].includes(a.skill)&&a.items[id]===1)sources[id]=id
  }
  function produce(id,left){
    const a=d.actions[id]
    const offset=planned[id]||0
    planned[id]=offset+left
    const required=1+paidCrafts(s,a,id,left-1,offset)
    for(const [key,n] of Object.entries(a.inputs||{})){
      const use=Math.min(stock[key],n*required)
      stock[key]-=use
      const need=n*required-use
      stock[key]+=n*(required-paidCrafts(s,a,id,left,offset))
      if(!need)continue
      if(sources[key]){
        const source=sources[key],skill=d.actions[source].skill
        let amount=need
        if(d.tools[skill]){
          // Only count guaranteed output. Random double rolls are a surplus.
          const output=n=>n+professionPay(projected,d,source,n).extra+
            (['mining','herbalism','alchemy','cooking','woodcutting','enchanting'].includes(skill)?toolExtras(s,skill,done,n):0)
          const done=s.counts[source]+(planned[source]||0)
          let lo=1
          while(lo<amount){
            const mid=Math.floor((lo+amount)/2)
            if(output(mid)>=need)amount=mid
            else lo=mid+1
          }
          stock[key]+=output(amount)-need
        }
        produce(source,amount)
      }
      else missing[key]=(missing[key]||0)+need
    }
    projected.counts[id]+=left
    const last=a.inputs?steps.at(-1):steps.find(step=>step.id===id)
    if(last?.id===id)last.left+=left
    else steps.push({id,left})
  }
  if(!validOrder(d,recipe,amount)||(!d.actions[recipe].inputs&&!['mining','fishing','woodcutting','herbalism','enchanting'].includes(d.actions[recipe].skill)))return null
  produce(recipe,amount)
  return {steps,missing}
}
