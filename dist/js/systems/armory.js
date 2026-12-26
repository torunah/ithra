export function setPieces(set,equipped){
  const worn=new Set(Object.values(equipped))
  return set.ids.filter(id=>worn.has(id)).length
}
export function armoryStats(totals,equipped,d,role,job){
  function add(stats){
    for(const [key,n] of Object.entries(stats)){
      if(Object.hasOwn(d.attributes,key))totals[key]+=n
      else if(key==='guard')totals.guard=1-(1-(totals.guard||0))*(1-n/100)
      else totals[key]=(totals[key]||0)+n/100
    }
  }
  totals.precision??=0
  totals.wards={}
  for(const id of new Set(Object.values(equipped))){
    const bonus=d.armourTypes?.[d.items[id]?.armourType]
    if(bonus&&(!bonus.role||bonus.role===role))add({[bonus.stat]:bonus.amount})
    const ward=d.items[id]?.ward
    if(ward)totals.wards[ward.element]=(totals.wards[ward.element]||0)+ward.percent
    const effect=d.effects[id]
    if(effect)add({[effect[1]]:effect[2]})
  }
  for(const set of Object.values(d.gearSets)){
    const count=setPieces(set,equipped)
    if(count>=2)add(set.two)
    if(count>=3&&set.three)add(set.three)
    if(count>=4)add(set.four)
    if(count>=6&&set.six){
      add(set.six)
      if(totals.job&&job&&set.resonance?.job===job){
        totals.job={...totals.job,damage:totals.job.damage+set.resonance.damage}
        totals.resonance=set.resonance.damage
      }
    }
  }
  totals.shield=!!d.items[equipped.off]?.stats?.armour
  totals.role=role
  const main=d.items[equipped.main]
  const weapon=role==='arcanist'?(main?.role===role?main:null):role==='vanguard'?main:d.items[equipped.ranged]
  totals.weapon=weapon?.weapon||d.classes[role]?.weapon||d.basicBow
  totals.proc=weapon?.proc
  totals.meleePower=role==='vanguard'?totals.strength:0
  totals.weaponName=weapon?.name||d.classes[role]?.attack||'Bow shot'
}
