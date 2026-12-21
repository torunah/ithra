// Balance constants. Inventory amounts and money are always whole units.
export const balance = Object.freeze({
  tick: 100, respawn:600, miss:.05, dodge:.05, crit:.05, maxLevel: 99, virtualMax: 120, xpLimit: 1e15,
  defaultCap: 12, capLimit: 12, autosave: 30, saveChoices: [10,30,60,120],
  actionSpeed: 1, xpRate: 1, coinRate: 1, silver: 100, gold: 10000
})

// Accumulate points before dividing, so rounding stays consistent at high levels.
export function makeCurve(max = balance.virtualMax) {
  let total = 0
  const curve = [0,0]
  for (let i=1; i<max; i++) {
    total += Math.floor(i + 300 * 2 ** (i / 7))
    curve.push(Math.floor(total / 4))
  }
  return curve
}
export const curve = makeCurve()
export function level(xp, virtual=false) {
  let lo=1, hi=virtual ? balance.virtualMax : balance.maxLevel
  while (lo<hi) {
    const mid=Math.ceil((lo+hi)/2)
    if (curve[mid]<=xp) lo=mid
    else hi=mid-1
  }
  return lo
}
export function xpProgress(xp,virtual) {
  const rank=level(xp,virtual)
  const capped=rank===(virtual ? balance.virtualMax : balance.maxLevel)
  const goal=capped ? null : curve[rank+1]
  return {rank,goal,ratio:capped ? 1 : (xp-curve[rank])/(goal-curve[rank])}
}
export function mitigation(armour,enemyLevel){
  return Math.min(.75,armour/(armour+100+10*enemyLevel))
}
export function fightStats(foe,xp=0,gear={}) {
  const rank=level(xp)
  const {min,max,swing}=gear.weapon
  const bonus=Math.min(6,Math.floor((rank-1)/2))+gear.agility
  const crit=balance.crit+Math.min(.25,gear.agility*.005)
  const reduction=mitigation(gear.armour,foe?.level||1)
  const mean=(min+max)/2+bonus
  return {min:min+bonus,max:max+bonus,swing,crit,reduction,health:40+rank*10+gear.stamina*10,
    dps:mean*(1-balance.miss-balance.dodge+crit)*1000/swing,
    enemyMin:foe?.min,enemyMax:foe?.max}
}
// Small reproducible game RNG. Saving the cursor prevents reloading to reroll a hit.
function draw(s){
  s.roll=(Math.imul(s.roll,1664525)+1013904223)>>>0
  return s.roll/4294967296
}
export function rollHit(s,stats,outgoing,percent=100){
  const chance=draw(s)
  if(chance<balance.miss)return {kind:'Miss',amount:0}
  const avoid=balance.miss+balance.dodge
  if(chance<avoid)return {kind:'Dodge',amount:0}
  const critical=chance<avoid+(outgoing?stats.crit:balance.crit)
  const low=outgoing?stats.min:stats.enemyMin,high=outgoing?stats.max:stats.enemyMax
  const roll=low+Math.floor(draw(s)*(high-low+1))
  const damage=roll*percent/100*(critical?2:1)*(outgoing?1:1-stats.reduction)
  return {kind:critical?'Critical':'Hit',amount:Math.max(1,Math.round(damage))}
}
// Expected shots include overkill, avoidance and critical hits. Cache by damage profile.
const estimates=new Map()
function expectedPeriod(foe,stats){
  const {min,max,crit,swing}=stats
  const key=[foe.health,min,max,crit,swing].join('/')
  if(estimates.has(key))return estimates.get(key)
  const chance=1-balance.miss-balance.dodge,shots=[0]
  for(let hp=1;hp<=foe.health;hp++){
    let left=0
    for(let d=min;d<=max;d++)left+=(chance-crit)*(shots[hp-d]||0)+crit*(shots[hp-2*d]||0)
    shots[hp]=(1+left/(max-min+1))/chance
  }
  const estimate=shots[foe.health]*swing+balance.respawn
  estimates.set(key,estimate)
  return estimate
}
export function duration(a,xp=0,gear) {
  if(a.foe)return expectedPeriod(a.foe,fightStats(a.foe,xp,gear))
  return Math.max(1,Math.round(a.durationMs / balance.actionSpeed / balance.tick)) * balance.tick
}
export function rewards(a,count=1) {
  const times = n => count * Math.round(n)
  return {xp:times(a.xp*balance.xpRate),copper:times(a.copper*balance.coinRate),
    items:Object.fromEntries(Object.entries(a.items).map(([k,n])=>[k,times(n)]))}
}
export function splitCoins(copper) {
  return [Math.floor(copper/balance.gold), Math.floor(copper%balance.gold/balance.silver),copper%balance.silver]
}

export function attributes(equipped,data,state){
  const totals=Object.fromEntries(Object.keys(data.attributes).map(k=>[k,0]))
  for(const id of Object.values(equipped)){
    if(id)for(const [k,n] of Object.entries(data.items[id].stats))totals[k]+=n
  }
  const role=data.classes?.[state?.role]
  totals.job=role?.jobs[state.job]||null
  totals.weapon=role?.weapon||data.items[equipped.ranged]?.weapon||data.basicBow
  return totals
}
export function fits(data,id,slot) {
  return Object.hasOwn(data.slots,slot) && Object.hasOwn(data.items,id)
    && data.items[id].slot===slot.replace(/[12]$/,'')
}

// A separate saved stream keeps batched loot rolls independent of combat timing.
// Each table carves out disjoint intervals. The remaining space gives no gear.
export const lootScale=1000000
export function lootChance(weight){
  return Number((100*weight/lootScale).toFixed(4))+'%'
}
export function lootAt(table,ticket){
  for(const [id,weight] of table){
    if(ticket<weight)return id
    ticket-=weight
  }
  return null
}
export function rollLoot(state,foe,count,items,data){
  const table=Object.entries(foe.loot)
  for(let n=0;n<count;n++){
    state.lootRoll=(Math.imul(state.lootRoll,1664525)+1013904223)>>>0
    const id=lootAt(table,Math.floor(state.lootRoll/4294967296*lootScale))
    if(!id)continue
    items[id]=(items[id]||0)+1
    if(data.items[id].rarity>=3){
      state.finds.unshift(id)
      state.finds.length=Math.min(12,state.finds.length)
    }
  }
}
