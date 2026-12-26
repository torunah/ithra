// Counts by quality keep offline farming bounded to 100 bins per base item.
// Unrolled copies (legacy, shops, crafting) are implicit in the stack count.
export function newQuality(seed){
  return {seed:(seed^0x73c2be11)>>>0,bag:{},worn:{}}
}
export function canRoll(item){
  return !!item?.slot&&!item.starter&&item.rarity>=2&&item.rarity<5
}
export function itemLevel(item){
  return (item.requiredCombat||1)+Math.max(0,item.rarity-2)
}
export function qualityStats(item,q){
  const scale=(item.weapon?2:1)*(item.rarity+1)*q
  return {crit:Math.ceil(scale/10)/100,power:Math.round(scale/2)/100}
}
export function addGrade(bag,id,q){
  if(!q)return
  const bins=bag[id]??={}
  bins[q]=(bins[q]||0)+1
}
export function rollGrade(s,id,item){
  if(!s.quality||!canRoll(item))return
  const book=s.quality
  book.seed=(Math.imul(book.seed,1664525)+1013904223)>>>0
  const q=1+Math.floor(book.seed*100/4294967296)
  addGrade(book.bag,id,q)
  if(q>=95&&!s.locked.includes(id))s.locked.push(id)
  return q
}
export function bestGrade(s,id){
  return s.items[id]?Number(Object.keys(s.quality?.bag[id]||{}).at(-1)||0):0
}
export function wornGrade(s,slot){
  return s.quality?.worn[s.role]?.[slot]||0
}
function takeGrade(bag,id,q,n=1){
  if(!q)return
  if(!(bag[id][q]-=n))delete bag[id][q]
  if(!Object.keys(bag[id]).length)delete bag[id]
}
export function trimGrades(s,id,remaining){
  const bins=s.quality?.bag[id]
  if(!bins)return
  let remove=Object.values(bins).reduce((a,b)=>a+b,0)-remaining
  for(const key of Object.keys(bins)){
    if(remove<=0)break
    const n=Math.min(remove,bins[key])
    takeGrade(s.quality.bag,id,key,n)
    remove-=n
  }
}
export function returnGrade(s,role,slot,id){
  const worn=s.quality?.worn[role]
  if(!worn?.[slot])return
  addGrade(s.quality.bag,id,worn[slot])
  delete worn[slot]
}
// Simulate transfers on a private ledger, including two copies of a ring.
// Single-slot comparisons leave other slots alone. Equip Best can upgrade all.
export function gradePlan(s,next,all=false,only=null){
  const bag={...s.quality?.bag},worn={...s.quality?.worn[s.role]}
  const touched=new Set()
  function copy(id){
    if(id&&!touched.has(id)){
      if(bag[id])bag[id]={...bag[id]}
      touched.add(id)
    }
  }
  const slots=Object.keys(next).filter(k=>only?k===only:all||next[k]!==s.equipped[k])
  for(const k of slots){
    const old=s.equipped[k]
    if(old&&old===next[k]&&s.overflow?.[old])continue
    if(worn[k]){
      copy(old)
      addGrade(bag,old,worn[k])
      delete worn[k]
    }
  }
  for(const k of slots){
    const id=next[k]
    if(!id||!bag[id]||s.overflow?.[id])continue
    copy(id)
    const q=Number(Object.keys(bag[id]).at(-1))
    takeGrade(bag,id,q)
    worn[k]=q
  }
  return {bag,worn}
}
export function applyGrades(s,plan){
  s.quality.bag=plan.bag
  if(Object.keys(plan.worn).length)s.quality.worn[s.role]=plan.worn
  else delete s.quality.worn[s.role]
}
export function readQuality(s,v,d,guard){
  const {seed,bag,worn}=v.quality
  guard(Number.isInteger(seed)&&seed>=0&&seed<=4294967295)
  const book=s.quality={seed,bag:{},worn:{}}
  for(const [id,bins] of Object.entries(bag)){
    guard(canRoll(d.items[id]))
    let left=s.items[id]+(s.overflow[id]||0)
    for(const [key,n] of Object.entries(bins)){
      guard(/^(100|[1-9][0-9]?)$/.test(key)&&Number.isSafeInteger(n)&&n>0&&n<=left)
      left-=n
      ;(book.bag[id]??={})[key]=n
    }
  }
  for(const [role,slots] of Object.entries(worn)){
    const gear=role===String(s.role)?s.equipped:s.loadouts[role]
    guard(!!gear&&(role===String(s.role)||Object.hasOwn(s.loadouts,role)))
    book.worn[role]={}
    for(const [k,q] of Object.entries(slots)){
      guard(Object.hasOwn(d.slots,k)&&canRoll(d.items[gear[k]])&&Number.isInteger(q)&&q>=1&&q<=100)
      book.worn[role][k]=q
    }
  }
}
