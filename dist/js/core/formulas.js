import { rollGrade,qualityStats,gradePlan } from '../systems/quality.js'
import { armoryStats } from '../systems/armory.js'
import { storeItem } from '../systems/bags.js'
// Balance constants. Inventory amounts and money are always whole units.
export const balance = Object.freeze({
  regenPeriod:5000,restHeal:.15,regen:.02,regenCap:24,victoryHeal:.04,victoryCap:96,rationHP:8,rationPart:.12,restBelow:.8,foodDelay:4000,eatAt:[0,35,50,70],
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
// Tune cumulative XP at milestones. Interpolate smoothly between them.
function progression(points){
  const result=[0,0]
  for(let i=1;i<points.length;i++){
    const [from,startXP]=points[i-1],[to,endXP]=points[i]
    for(let n=from+1;n<=to;n++){
      const fraction=(n-from)/(to-from)
      result[n]=Math.round(startXP+(endXP-startXP)*fraction*(.6+.4*fraction))
    }
  }
  return Object.freeze(result)
}
// Up to level 30 each level costs a steady percentage more than the last, so the
// road starts short and climbs without steps. Later milestones use progression().
function road(early,late){
  const result=[...progression([early.at(-1),...late])]
  result[0]=result[1]=0
  for(let i=1;i<early.length;i++){
    const [from,startXP]=early[i-1],[to,endXP]=early[i]
    for(let n=from+1;n<=to;n++)result[n]=Math.round(startXP?startXP*(endXP/startXP)**((n-from)/(to-from)):endXP)
  }
  return Object.freeze(result)
}
// Level 10 takes minutes, 20 an evening, and 60 about 130 hours of Combat per hero or 120 of Adventuring.
export const combatCurve=road([[1,0],[2,90],[5,850],[10,7500],[20,110000],[30,1600000]],[[40,9300000],[50,32000000],[60,76000000],[99,260000000],[120,800000000]])
export const routeCurve=road([[1,0],[2,60],[5,600],[10,4500],[20,55000],[30,335000]],[[40,1400000],[50,7700000],[60,19500000],[99,60000000],[120,240000000]])
export const classCurve=road([[1,0],[2,70],[5,650],[10,5500],[20,70000],[30,560000]],[[40,2500000],[50,7000000],[60,15000000],[99,45000000],[120,160000000]])
// Version 42 XP at levels 5, 10, 20, 30, 40, 50 and 60. Migrations read these.
// professionStretch sets the later milestones: about 120 hours of gathering
// or 180 of crafting, materials included, to level 60.
const professionTotals={
  mining:[1800,11000,81000,370000,1300000,4400000,14000000],
  fishing:[1900,11000,96000,450000,1500000,4300000,11000000],
  woodcutting:[1800,9600,78000,340000,1100000,3500000,10000000],
  herbalism:[2400,16000,120000,500000,1400000,3500000,7800000],
  smithing:[3800,16000,110000,400000,1300000,3700000,10000000],
  cooking:[3500,22000,190000,740000,2100000,5200000,12000000],
  alchemy:[2400,13000,98000,390000,1100000,2700000,6000000],
  jewels:[3200,19000,150000,590000,1600000,3900000,8500000],
  carpentry:[3400,14000,78000,320000,980000,3100000,9100000],
  enchanting:[5100,24000,150000,560000,1500000,3300000,6700000]
}
const professionStretch=[1,1,1.2,1.6,1.85,2,2]
const tradeCurve=n=>progression([[1,0],...[5,10,20,30,40,50,60].map((lv,i)=>[lv,n[i]]),[99,n[6]*4],[120,n[6]*12]])
const stretched=Object.entries(professionTotals).map(([key,n])=>[key,n.map((xp,i)=>Math.round(xp*professionStretch[i]))])
// Share of the version 43 road at levels 5, 10, 20 and 30. From 40 on it is unchanged.
const professionStart=[.28,.35,.5,.75]
const professionCurves=Object.fromEntries(stretched.map(([key,n])=>{
  const [five,ten,twenty,thirty]=professionStart.map((share,i)=>Math.round(n[i]*share))
  return [key,road([[1,0],[2,Math.round(five*.13)],[5,five],[10,ten],[20,twenty],[30,thirty]],[[40,n[4]],[50,n[5]],[60,n[6]],[99,n[6]*4],[120,n[6]*12]])]
}))
// Frozen thresholds for saves up to version 42. Never retune these.
export const earlierCurves=Object.freeze({
  adventuring:progression([[1,0],[2,240],[5,3200],[10,23000],[20,240000],[30,1400000],[40,5000000],[50,16000000],[60,38000000],[99,130000000],[120,400000000]]),
  wayfinding:progression([[1,0],[2,180],[5,2600],[10,17000],[20,115000],[30,460000],[40,1400000],[50,3200000],[60,7000000],[99,22000000],[120,120000000]]),
  ...Object.fromEntries(Object.entries(professionTotals).map(([key,n])=>[key,tradeCurve(n)]))
})
// Frozen thresholds for version 43 saves, class training included. Never retune these.
export const longRoadCurves=Object.freeze({
  adventuring:progression([[1,0],[2,240],[5,3200],[10,23000],[20,260000],[30,2100000],[40,9300000],[50,32000000],[60,76000000],[99,260000000],[120,800000000]]),
  wayfinding:progression([[1,0],[2,180],[5,2600],[10,17000],[20,115000],[30,460000],[40,1400000],[50,7700000],[60,19500000],[99,60000000],[120,240000000]]),
  class:progression([[1,0],[2,180],[3,800],[5,2300],[10,14000],[20,125000],[30,700000],[40,2500000],[50,7000000],[60,15000000],[99,45000000],[120,160000000]]),
  ...Object.fromEntries(stretched.map(([key,n])=>[key,tradeCurve(n)]))
})
// Historic save IDs predate the rename of Wayfinding to Adventuring.
export function skillCurve(skill){
  return skill==='adventuring'?combatCurve:skill==='wayfinding'?routeCurve:skill==='class'?classCurve:Object.hasOwn(professionCurves,skill)?professionCurves[skill]:curve
}
// Untyped lookups use the original curve. Only save migrations should need it.
function rankLimit(skill,virtual){
  if(skill==='adventuring'||skill==='wayfinding')return 60
  return virtual ? balance.virtualMax : balance.maxLevel
}
export function level(xp, virtual=false,skill) {
  const curve=skillCurve(skill)
  let lo=1, hi=rankLimit(skill,virtual)
  while (lo<hi) {
    const mid=Math.ceil((lo+hi)/2)
    if (curve[mid]<=xp) lo=mid
    else hi=mid-1
  }
  return lo
}
export function xpProgress(xp,virtual,skill) {
  const curve=skillCurve(skill)
  const rank=level(xp,virtual,skill)
  const capped=rank===rankLimit(skill,virtual)
  const goal=capped ? null : curve[rank+1]
  return {rank,goal,ratio:capped ? 1 : (xp-curve[rank])/(goal-curve[rank])}
}
// Equipment comparisons and the combat HUD must use the same opponent.
export function currentOpponent(s,d){
  const a=d.actions[s.target]
  return a?.rooms?.[s.hunt.room]||a?.foe||{level:level(s.xp.adventuring,false,'adventuring'),min:0,max:0}
}
export function mitigation(armour,enemyLevel){
  return Math.min(.75,armour/(armour+120+8*enemyLevel))
}
// Phase is derived from wounds. Reloading, resting or running a long batch
// never creates an extra transition or requires a new combat clock.
export function combatPhase(foe,wounds){
  if(!foe?.boss||foe.level<10)return null
  return wounds*4>=foe.health*3?{name:'Enraged',power:1.35}:
    wounds*2>=foe.health?{name:'Frenzy',power:1.15}:{name:'Opening',power:1}
}
const soften=(rating=0,scale)=>rating/(rating+scale)
export function fightStats(foe,xp=0,gear={}) {
  const rank=level(xp,false,'adventuring')
  const {min,max,swing}=gear.weapon
  const primary=(gear.caster?gear.intelligence:gear.agility)||0
  const bonus=(gear.focusPower||0)+Math.min(6,Math.floor((rank-1)/2))+primary+(gear.meleePower||0)
  const enemyLevel=foe?.level||1
  const heroic=foe?.heroic
  const difference=Math.max(0,enemyLevel-rank)
  const accuracy=Math.min(.99,.90+.08*soften(primary,65)+Math.min(.04,gear.precision||0)-Math.min(.20,difference*.012))
  const power=gear.caster?gear.spellPower:gear.role==='vanguard'?gear.strength:gear.agility
  const penetration=Math.min(.8,.55*soften(power||0,120)+(gear.penetration||0))
  const plating=enemyLevel*(foe?.boss?(heroic?9:5):heroic?5:1)
  const enemyGuard=soften(plating*(1-penetration),600+10*rank)
  const dodge=balance.dodge+.09*soften(gear.caster?gear.intelligence:gear.agility,110)
  const parry=gear.role==='vanguard'?.09*soften(gear.strength,95):0
  const block=(gear.shield ? .20*soften(gear.armour,280):0)+(gear.block||0)
  const bypass=heroic ? .20 : foe?.boss ? .08 : 0
  const crit=Math.min(accuracy,balance.crit+Math.min(.25,primary*.005)+(gear.precision||0)+(gear.focusCrit||0)/100)
  const reduction=1-(1-mitigation(gear.armour*(1-bypass),enemyLevel))*(1-(gear.guard||0))
  const mean=(min+max)/2+bonus
  const pressure=foe?(foe.intensity||1)*(1+Math.min(.5,Math.max(0,foe.level-rank)*.06)):1
  const health=40+rank*10+gear.stamina*10
  // Block absorbs half a hit. Misses, dodges and parries prevent it entirely.
  const effectiveHealth=Math.round(health/((1-reduction)*(1-balance.miss-dodge-parry-block*.5)))
  const landed=accuracy
  const factor=landed+crit*(1+(gear.criticalBonus||0))
  const rotation=gear.job?1+(gear.job.damage/100-1)/Math.ceil(gear.job.cooldown/swing):1
  const extra=gear.proc?landed*gear.proc.chance*gear.proc.power/10000:0
  return {ward:Math.min(wardCap,gear.wards?.[(foe?.move||foe?.type)?.element]||0),siphon:gear.siphon||0,proc:gear.proc,min:min+bonus,max:max+bonus,swing,crit,reduction,criticalBonus:gear.criticalBonus||0,health,effectiveHealth,accuracy,penetration,enemyGuard,dodge,parry,block,bypass,
    dps:mean*(1-enemyGuard)*(factor*rotation+extra)*1000/swing,
    enemyMin:foe&&Math.round(foe.min*pressure),enemyMax:foe&&Math.round(foe.max*pressure)}
}
// Small reproducible game RNG. Saving the cursor prevents reloading to reroll a hit.
function draw(s){
  s.roll=(Math.imul(s.roll,1664525)+1013904223)>>>0
  return s.roll/4294967296
}
export function rollHit(s,stats,outgoing,percent=100){
  const chance=draw(s)
  const evade=balance.miss+(stats.dodge??balance.dodge)
  const avoid=outgoing?(stats.accuracy===undefined?balance.miss+balance.dodge:1-stats.accuracy):evade+(stats.parry||0)
  if(chance<Math.min(balance.miss,avoid))return {kind:'Miss',amount:0}
  if(!outgoing&&chance>=evade&&chance<avoid)return {kind:'Parry',amount:0}
  if(chance<avoid)return {kind:'Dodge',amount:0}
  const critical=chance<avoid+(outgoing?stats.crit:balance.crit)
  const blocked=!outgoing&&!critical&&chance<avoid+balance.crit+(stats.block||0)
  const low=outgoing?stats.min:stats.enemyMin,high=outgoing?stats.max:stats.enemyMax
  const roll=low+Math.floor(draw(s)*(high-low+1))
  const damage=roll*percent/100*(critical?2+(outgoing?stats.criticalBonus||0:0):1)*(outgoing?1-(stats.enemyGuard||0):(1-stats.reduction)*(blocked ? .5 : 1))
  const extra=outgoing&&stats.proc&&draw(s)*100<stats.proc.chance?Math.max(1,Math.round(roll*stats.proc.power*(1-(stats.enemyGuard||0))/100)):0
  return {kind:critical?'Critical':blocked?'Block':'Hit',amount:Math.max(1,Math.round(damage))+extra,extra}
}
// Expected shots include overkill, avoidance and critical hits. Cache by damage profile.
const estimates=new Map()
function expectedPeriod(foe,stats){
  const {min,max,crit,swing,criticalBonus=0}=stats
  const key=[foe.health,min,max,crit,swing,criticalBonus,stats.accuracy,stats.enemyGuard].join('/')
  if(estimates.has(key))return estimates.get(key)
  const chance=stats.accuracy,shots=[0]
  for(let hp=1;hp<=foe.health;hp++){
    let left=0
    for(let d=min;d<=max;d++)left+=(chance-crit)*(shots[hp-Math.max(1,Math.round(d*(1-stats.enemyGuard)))]||0)+crit*(shots[hp-Math.max(1,Math.round(d*(2+criticalBonus)*(1-stats.enemyGuard)))]||0)
    shots[hp]=(1+left/(max-min+1))/chance
  }
  const estimate=shots[foe.health]*swing+balance.respawn
  if(estimates.size>=300)estimates.clear()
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
// Stop increasing the gap at the highest available encounter.
export function combatScale(a,rank){
  const gap=Math.min(rank,60)-a.foe.level
  return gap<=5 ? 1 : gap<=10 ? .6 : gap<=15 ? .3 : .1
}
// Batch up to each level boundary so idle and live kills pay identically.
export function combatGain(a,start,count=1,bonus=0){
  const base=Math.round(a.xp*balance.xpRate)
  if(!base)return 0
  let total=0
  while(count>0){
    const rank=level(start+total,false,'adventuring')
    const per=Math.max(1,Math.round(base*combatScale(a,rank)*(100+bonus)/100))
    const batch=rank>=60?count:Math.min(count,Math.ceil((combatCurve[rank+1]-start-total)/per))
    total+=batch*per
    count-=batch
  }
  return Math.min(total,Math.max(0,combatCurve[60]-start))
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
  if(state?.job){
    const [aim,deep,iron,guard,,wind]=buildRanks(state)
    totals.precision=aim*.01
    totals.criticalBonus=deep*.1
    totals.armour+=iron*12
    totals.guard=guard*.03
    totals.recovery=wind*.02
  }
  totals.job=role?technique(data,state):null
  // Engravings follow each hero. An empty slot grants no bonus.
  for(const [slot,id] of Object.entries(state?.bindings?.[state.role]||{})){
    if(!equipped[slot])continue
    const {stat,amount}=data.enchanting.runes[id]
    if(stat==='primary')totals[{ranger:'agility',arcanist:'spellPower',vanguard:'strength'}[state.role]]+=amount
    else if(stat==='armour')totals.armour+=amount
    else if(stat==='guard')totals.guard=1-(1-(totals.guard||0))*(1-amount/100)
    else totals[stat]=(totals[stat]||0)+amount/100
  }
  armoryStats(totals,equipped,data,state?.role,state?.job)
  if(state?.quality){
    const worn=state.previewGrades??(equipped===state.equipped||equipped===state.loadouts?.[state.role]
      ?state.quality.worn[state.role]:gradePlan(state,equipped,true).worn)
    for(const [slot,q] of Object.entries(worn||{})){
      if(!equipped[slot])continue
      const bonus=qualityStats(data.items[equipped[slot]],q)
      totals.precision+=bonus.crit/100
      totals.criticalBonus=(totals.criticalBonus||0)+bonus.power/100
    }
  }
  for(const id of new Set(Object.values(equipped))){
    const work=state?.tempering?.[id]
    if(!work)continue
    const base=temperBonus(data.items[id],work.rank)
    for(const bonus of [base,data.temper.finishes[work.finish]]){
      if(!bonus)continue
      if(bonus.stat==='damage'){
        const w=totals.weapon
        totals.weapon={...w,min:w.min+bonus.amount,max:w.max+bonus.amount}
      }else totals[bonus.stat]=(totals[bonus.stat]||0)+bonus.amount
    }
  }
  const passive=role?.passive
  if(passive?.interval)totals.meleePower+=Math.min(passive.maxBonus,Math.floor(Math.max(0,totals.strength-passive.threshold)/passive.interval))
  if(passive?.caster){
    totals.caster=true
    totals.focusPower=totals.spellPower
    // Starweave stacks additively with talents and item effects.
    totals.starweave=Math.min(passive.critDamageCap,totals.intelligence*passive.critDamagePerInt)
    totals.criticalBonus=(totals.criticalBonus||0)+totals.starweave/100
  }else if(passive?.step){
    const steps=Math.min(passive.cap,Math.floor(totals.agility/passive.step))
    totals.focusPower=steps*passive.power
    totals.focusCrit=Math.min(10,steps*(passive.crit||0))
  }
  return totals
}
export function gearLock(s,d,id){
  const item=d.items[id]
  if(!item?.slot)return ''
  const role=item.weaponRole||item.role
  if(role&&role!==s.role&&(s.role||!item.starter))return 'Requires '+d.classes[role].name
  if(level(s.xp.adventuring,false,'adventuring')<item.requiredCombat)return 'Requires Combat '+item.requiredCombat
  return ''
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
export function rollLoot(state,foe,count,items,data,grades={}){
  const table=Object.entries(foe.loot)
  if(foe.plan)table.push([foe.plan.id,foe.plan.weight])
  for(let n=0;n<count;n++){
    state.lootRoll=(Math.imul(state.lootRoll,1664525)+1013904223)>>>0
    const id=lootAt(table,Math.floor(state.lootRoll/4294967296*lootScale))
    if(!id || (id===foe.plan?.id && (state.items[id]||state.overflow?.[id]||items[id])))continue
    items[id]=(items[id]||0)+1
    const grade=rollGrade(state,id,data.items[id])
    if(grade)grades[id]=Math.max(grade,grades[id]||0)
    if(data.items[id].rarity>=3){
      state.finds.unshift(id)
      state.finds.length=Math.min(12,state.finds.length)
    }
  }
}

// Vendor stock resells for a quarter of its price. Loot uses its rarity.
export function tradePrice(data,vendor,id,side,s){
  const local=data.provinces?.[vendor]
  const shop=local?.market||data.city.vendors[vendor], item=data.items[id]
  if(local?.market){
    if(!item||(!Object.hasOwn(shop.stock,id)&&!(side==='sell'&&id===local.mat)))return 0
    // Keep resale and charter discounts identical across markets.
    if(side==='sell'||!item.slot)return tradePrice(data,item.slot?'forge':'goods',id,side,s)
  }
  const discounted=n=>n-Math.floor(n*charterBonus(s,data,'supply')/100)
  if(shop?.stock?.[id]&&item?.recipe&&side==='buy')return discounted(shop.stock[id])
  if(!shop?.stock || !item || item.bound || item.starter || (!local?.market&&Boolean(item.slot)!==shop.gear))return 0
  const cost=Object.hasOwn(shop.stock,id)?shop.stock[id]:0
  if(side==='buy')return discounted(cost)
  if(side!=='sell')return 0
  if(cost)return Math.min(discounted(cost)-1,Math.max(1,Math.floor(cost/4)))
  const price=item.sale||data.city.resale[item.rarity]
  const producer=data.tools?.[data.actions[id]?.skill]&&!item.slot
  return price+(producer?Math.floor(price*charterBonus(s,data,'broker')/100):0)
}
export function tradeLimit(state,price,id,side){
  if(!price)return 0
  return side==='buy'?Math.min(Math.floor(state.copper/price),balance.xpLimit-state.items[id]):
    Math.min(state.items[id],Math.floor((balance.xpLimit-state.copper)/price))
}

export function miningPeriod(action,s,data){
  const pick=data.mining.picks[s.pick]
  return Math.round(duration(action)*(100-pick.speed)/100/balance.tick)*balance.tick
}
export function veinMastery(count,data){
  const ranks=data.mining.mastery
  const rank=ranks.filter(n=>count>=n).length-1
  const next=ranks[rank+1],base=ranks[rank]
  return {rank,next,bonus:rank*5,progress:next?(count-base)/(next-base):1}
}
export function miningDrops(s,data,count,items){
  // Separate stream so switching to mining never re-rolls a combat reward.
  const roll=()=>((s.mineRoll=(Math.imul(s.mineRoll,1664525)+1013904223)>>>0)/4294967296)
  const finds=Object.entries(data.mining.finds)
  let mastery=veinMastery(s.counts[s.active],data)
  for(let i=0;i<count;i++){
    const total=s.counts[s.active]+i
    if(total===mastery.next)mastery=veinMastery(total,data)
    if(roll()*100<mastery.bonus)items[s.active]++
    let ticket=roll()*10000
    for(const [id,weight] of finds){
      if(ticket<weight){
        if(!data.items[id].bound||(!s.items[id]&&!s.overflow?.[id]&&!items[id]))items[id]=(items[id]||0)+1
        break
      }
      ticket-=weight
    }
  }
}

export function craftLimit(s,a,id=s.active){
  if(a.quest&&s.quests[a.quest]!=='done'||a.plan&&!s.items[a.plan])return 0
  const stock=Math.min(...Object.entries(a.inputs).map(([id,n])=>Math.floor(s.items[id]/n)))
  if(!stock||!freeSteps(s,a).length)return stock
  // Even a preserved craft needs a full set on hand to start.
  const enough=n=>paidCrafts(s,a,id,n-1)<stock
  let low=stock,high=stock*2+2
  while(enough(high)){low=high;high*=2}
  while(high-low>1){
    const middle=Math.floor((low+high)/2)
    if(enough(middle))low=middle
    else high=middle
  }
  return low
}
export function qualityWeights(count,d){
  const rank=d.forge.mastery.filter(n=>n<=count).length-1
  return d.forge.quality.map((w,i)=>w+rank*d.forge.shift[i])
}
export function craftBatch(s,a,count,d,offset=0){
  const items={}
  for(const [id,n] of Object.entries(a.inputs))s.items[id]-=n*paidCrafts(s,a,s.active,count,offset)
  if(a.skill==='cooking'){
    let servings=count
    for(let i=0;i<count;i++){
      s.cookRoll=(Math.imul(s.cookRoll,1664525)+1013904223)>>>0
      if(s.cookRoll/4294967296*100<cookBonus(s.counts[s.active]+i,d))servings++
    }
    return {[a.outputs[0]]:servings}
  }
  if(a.skill==='alchemy')return {[a.outputs[0]]:apothecaryYield(d,s.counts[s.active]+offset,count)}
  if(a.cutting)return {[a.outputs[0]]:count+cutExtras(s.counts[s.active]+offset,count,d)}
  if(a.outputs.length===1)return {[a.outputs[0]]:count}
  for(let i=0;i<count;i++){
    let ticket=draw(s)*1000
    const index=qualityWeights(s.counts[s.active]+offset+i,d).findIndex(w=>(ticket-=w)<0)
    const key=a.outputs[index]
    items[key]=(items[key]||0)+1
  }
  return items
}

export function fishMastery(casts,d){
  const steps=d.fishing.mastery
  const rank=steps.filter(x=>casts>=x).length-1
  const next=steps[rank+1],base=steps[rank]
  return {rank,next,bonus:rank*d.fishing.doublePerRank,progress:next?(casts-base)/(next-base):1}
}
export function fishingDrops(s,d,count,items){
  // Roll each cast in order so offline batches cross mastery thresholds correctly.
  const roll=()=>((s.fishRoll=(Math.imul(s.fishRoll,1664525)+1013904223)>>>0)/4294967296)
  let m=fishMastery(s.counts[s.active],d)
  for(let i=0;i<count;i++){
    const casts=s.counts[s.active]+i
    if(casts===m.next)m=fishMastery(casts,d)
    if(roll()*100<m.bonus)items[s.active]++
    const rare=roll()
    if(rare>=1-toolRank(s,'fishing')/100)items.lanternfin=(items.lanternfin||0)+1
    if(rare<d.fishing.pearlChance)items.riverPearl=(items.riverPearl||0)+1
  }
}
export function packFish(s,d,id){
  const a=d.actions[id]
  if(a?.skill!=='fishing'||!s.items[id]||s.items.ration+a.rations>balance.xpLimit)return 0
  s.items[id]--
  storeItem(s,d,'ration',a.rations)
  return a.rations
}

export function cookBonus(n,d){
  return (d.cooking.mastery.filter(x=>n>=x).length-1)*d.cooking.extra
}
export function readyFood(s,d){
  return s.food && s.items[s.food] && d?.items[s.food]?.heal ? s.food : 'ration'
}
export function victoryHealing(hp,bonus=0){
  return Math.ceil(Math.min(balance.victoryCap,hp*balance.victoryHeal)+hp*bonus)
}
// Rations heal a share of health, so they stay useful at every level.
export function rationHealing(hp){
  return Math.max(balance.rationHP,Math.round(hp*balance.rationPart))
}
export function foodHealing(s,d,hp){
  const id=readyFood(s,d)
  return Math.min(hp,id==='ration'?rationHealing(hp):Math.round(d.items[id].heal*(100+fortPerk(s,'kitchen'))/100))
}

// Process whole encounters identically during live and offline play.
export function trainKills(s,data,a,count){
  const record=s.training[s.role],rules=data.training
  const start=record.xp,cap=classCurve[rules.cap],base=rewards(a).xp
  for(let i=0;i<count && record.xp<cap;i++){
    const gap=level(record.xp,false,'class')-a.foe.level
    const scale=gap>10 ? .25 : gap>5 ? .5 : 1
    record.xp=Math.min(cap,record.xp+Math.max(1,Math.round(base*.75*scale)))
  }
  const size=data.classes[s.role].jobs[record.trial]?.targets,trial=rules.trials[size]
  const ready=trial&&record.progress<trial.total
  if(ready&&!a.rooms&&s.size===size&&
      (!a.foe.boss||s.size===1)&&a.foe.level>=trial.minimum){
    record.progress=Math.min(trial.total,record.progress+count)
  }
  return {classXP:record.xp-start,className:data.classes[s.role].name,classLevel:level(record.xp,false,'class')>level(start,false,'class')?level(record.xp,false,'class'):0,trialReady:!!ready&&record.progress===trial.total}
}
export function technique(data,s){
  const role=data.classes[s.role],r=s.training?.[s.role]
  if(!role||!r?.rank)return null
  const base=role.jobs[s.job]||{...Object.values(role.jobs)[0],name:role.name,ability:data.training.mentors[s.role][2],damage:145}
  const lv=s.job?masteryLevel(s.mastery?.[s.job]):0
  return {...base,moves:data.paths[s.job],mastery:lv,damage:base.damage+data.training.lessons[r.rank-1][2]+masteryPower(lv)+buildRanks(s)[4]*5}
}

// A separate XP curve for the six paths. Level 100 takes 990,000 XP.
export const masteryGoal=n=>100*n*(n-1)
export function masteryLevel(xp=0){
  return Math.min(100,Math.floor((1+Math.sqrt(1+xp/25))/2))
}
export function pointBudget(xp){return Math.max(0,Math.floor((level(xp,false,'class')-5)/5))}
export function buildRanks(s,id=s.job){return s.builds?.[id]||[0,0,0,0,0,0]}
export function validBuild(ranks,budget){
  return Array.isArray(ranks)&&ranks.length===6&&ranks.every((v,i)=>
    Number.isInteger(v)&&v>=0&&v<=3&&(!v||i%2===0||ranks[i-1]>=2))&&
    ranks.reduce((a,b)=>a+b,0)<=budget
}
export function invest(s,d,index){
  if(!s.job||s.running&&d.actions[s.active]?.foe)return false
  const current=buildRanks(s)
  if(index===-1){
    if(!current.some(Boolean)||s.copper<500)return false
    s.copper-=500
    delete s.builds[s.job]
    return true
  }
  if(!Number.isInteger(index)||index<0||index>=6)return false
  const ranks=current.slice()
  ranks[index]++
  if(!validBuild(ranks,pointBudget(s.training[s.role].xp)))return false
  s.builds[s.job]=ranks
  return true
}
export function masteryPower(lv){return [5,20,60,80,100].filter(n=>lv>=n).length*5}

// Both difficulties pay the same quartermaster. Legacy saves have no Heroic counts.
export function earnedMarks(s,id){
  return s.counts[id]+2*(s.counts["heroic_"+id]||0)
}
export function dungeonMarks(s,id){
  return earnedMarks(s,id)-(s.spentMarks[id]||0)
}
export function missingClear(s,a){
  return a.requiresClears?.find(id=>!s.counts[id])
}

// Cumulative totals make crossing the mastery threshold independent of batch size.
export function cutExtras(done,count,d){
  const {expert,step,expertStep}=d.jewels
  const total=n=>Math.floor(Math.min(expert,n)/step)+Math.floor(Math.max(0,n-expert)/expertStep)
  return total(done+count)-total(done)
}

// Herbalism and Alchemy track each plant and recipe separately.
export function apothecaryYield(d,done,count){
  const {mastery,extra,expertExtra}=d.alchemy
  const bonus=n=>Math.floor(Math.min(mastery,n)/extra)+Math.floor(Math.max(0,n-mastery)/expertExtra)
  return count+bonus(done+count)-bonus(done)
}
export function potionHit(amount,outgoing,potion){
  if(!amount||!potion)return amount
  if(outgoing&&potion.effect==='attack')return amount+potion.power
  if(!outgoing&&potion.effect==='guard')return Math.max(1,Math.round(amount*(1-potion.power/100)))
  return amount
}
export function potionRegen(health,potion){
  return potion?.effect==='regen'?Math.ceil(health*potion.power/100):0
}

export function toolRank(s,key){
  return key==='mining'?s.pick:s.tools?.[key]||0
}
export function workPeriod(a,s,d){
  if(a.fort)return duration(a)
  if(a.skill==='mining')return miningPeriod(a,s,d)
  const speed=d.tools?.[a.skill]?.tiers[toolRank(s,a.skill)].speed||0
  return Math.max(1,Math.round(duration(a)*(100-speed)/100/balance.tick))*balance.tick
}
// Lifetime action milestones ensure identical batches across reloads.
export function toolInterval(s,key,rank=toolRank(s,key)){
  return [0,50,33,25,20,16,12,10][rank]
}
export function toolExtras(s,key,done,n){
  const step=toolInterval(s,key)
  return step?Math.floor((done%step+n)/step):0
}
export function paidCrafts(s,a,id,count,offset=0){
  const done=(s.counts[id]||0)+offset,[x,y]=freeSteps(s,a)
  if(!x)return count
  // A craft that both the tool and the Workshop would spare is only free once.
  const both=y&&x*y/commonFactor(x,y)
  const free=n=>Math.floor(n/x)+(y?Math.floor(n/y)-Math.floor(n/both):0)
  return count-free(done+count)+free(done)
}
const commonFactor=(a,b)=>b?commonFactor(b,a%b):a
// Every nth craft that uses no materials: from the profession tool, and from the Workshop at Larkhold.
function freeSteps(s,a){
  return [['smithing','jewels','carpentry'].includes(a.skill)&&toolInterval(s,a.skill),fortPerk(s,'shop')].filter(Boolean)
}
// Bonuses of the finished levels at Larkhold. The Workshop holds the interval between free crafts.
export const fortPerks={barracks:[2,4,6],kitchen:[2,4,6],store:[4,8,12],shop:[50,25,17]}
export const fortRank=(s,key)=>s.fort?.ranks?.[key]||0
export const fortPerk=(s,key)=>fortPerks[key]?.[fortRank(s,key)-1]||0
// Steps left on a paid building level, or none.
// Each Watchtower level opens one fort battle.
export function siegeOpen(s,a){return !a.siege||fortRank(s,'tower')>=a.siege}
export function fortSteps(s,d,a){
  return s.fort.paid.includes(a.fort)&&fortRank(s,a.fort)===a.rank-1?d.fort.stages[a.rank-1].steps-s.counts['fort_'+a.fort+a.rank]:0
}
export function toolOffer(s,d,key){
  if(!Object.hasOwn(d.tools,key))return null
  const {tiers,trials}=d.tools[key],rank=toolRank(s,key),next=tiers[rank+1]
  if(!next)return null
  const stage=s.trials[key]||0,trial=rank===tiers.length-2?trials[stage]:null
  const inputs=trial?.inputs||next.inputs
  const ready=level(s.xp[key],false,key)>=next.level&&s.copper>=next.price&&
    (!trial||dungeonMarks(s,trial.zone)>=trial.marks)&&Object.entries(inputs).every(([k,n])=>s.items[k]>=n)
  return {next,inputs,trial,ready,rank,stage}
}

// Reconstruct mastery from lifetime counts so previous saves and admin edits agree.
const workIndex=new WeakMap()
export function professionIds(d,key){
  if(!workIndex.has(d)){
    const index={}
    for(const [id,a] of Object.entries(d.actions)){
      if(d.tools?.[a.skill])(index[a.skill]??=[]).push(id)
    }
    workIndex.set(d,index)
  }
  return workIndex.get(d)[key]||[]
}
export function activityStars(d,n){
  const steps=d.professionMastery.stars
  let i=0
  while(i<steps.length&&n>=steps[i])i++
  return i
}
export function workshopXP(s,d,key){
  return (s.town?.built||[]).reduce((sum,id)=>{
    const b=d.hall.buildings[id]
    return sum+(b.skills?.includes(key)?b.xp:0)
  },0)
}
export function professionRank(s,d,key){
  const ids=professionIds(d,key)
  const stars=ids.reduce((sum,id)=>sum+activityStars(d,s.counts[id]),0)
  const {ranks}=d.professionMastery
  const index=ranks.filter(r=>stars>=r.stars).length-1
  return {stars,index,current:{...ranks[index],workshop:workshopXP(s,d,key)},next:ranks[index+1]}
}
export function workXP(a,rank,workshop=rank?.workshop||0){
  return Math.round(rewards(a).xp*(100+(rank?.xp||0)+workshop)/100)
}
export function commission(d,a){
  return a.outputs?.some(k=>d.items[k].slot)?a.level*d.professionMastery.commissionPerLevel:0
}
// An unlock affects the following completion. At most five boundaries per batch.
export function professionPay(s,d,id,count){
  const a=d.actions[id],start=professionRank(s,d,a.skill)
  const {stars:steps,ranks}=d.professionMastery
  let done=s.counts[id],i=activityStars(d,done),index=start.index
  const end=done+count,initial=i
  let xp=0,extra=0
  while(done<end){
    const rank=ranks[index],until=Math.min(end,steps[i]??end)
    xp+=(until-done)*workXP(a,rank,start.current.workshop)
    if(rank.every)extra+=Math.floor(until/rank.every)-Math.floor(done/rank.every)
    done=until
    if(done===steps[i]){
      i++
      if(start.stars+i-initial>=ranks[index+1]?.stars)index++
    }
  }
  const rate=commission(d,a)
  return {xp,extra:rate?0:extra,copper:rate*extra,stars:i-initial,unlocks:ranks.slice(start.index+1,index+1).map(r=>r.name)}
}

export function guildStanding(s,d,key){
  const rep=s.town.rep[key]||0,ranks=d.hall.ranks
  const i=ranks.findLastIndex(([minimum])=>rep>=minimum)
  const [,title,premium]=ranks[i]
  return {rep,title,premium,next:ranks[i+1]?.[0]}
}
export function contract(s,d,id){
  const key=d.actions[id]?.skill
  const i=d.hall.guilds[key]?.indexOf(id)-1
  if(!(i>=0)||d.city.vendors.goods.stock[id])return null
  const [tier,amount,base]=d.hall.tiers[i]
  const rep=base+Math.floor(base*charterBonus(s,d,'patron')/100)
  const {premium}=guildStanding(s,d,key)
  const pay=Math.floor(tradePrice(d,'goods',id,'sell')*amount*(100+premium)/100)
  return {tier,key,amount,rep,pay,serial:s.town.deliveries[key]||0}
}

function charterBonus(s,d,key){
  return s?.town?.charters?.includes(key)?d.hall.charters[key].bonus:0
}

// One independent draw per completion. Nested thresholds share that draw,
// so adoption, pet selection and batch size never affect future rolls.
export function wildlifeReward(s,d,a,count){
  const key=a.companion||(a.region?'wayfinding':a.skill)
  const w=d.wildlife
  if(!w.habitats[key]||(key==='wayfinding'&&!a.region))return null
  const limit=4294967296/(w.habitats[key].odds||w.encounter)
  const book=s.town
  let hits=0,joined=false,seed=book.wildSeed
  for(let i=0;i<count;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    if(seed>=limit)continue
    hits++
    if((a.companion||seed<limit/w.befriend)&&!book.pets.includes(key)){
      book.pets.push(key)
      joined=true
    }
  }
  book.wildSeed=seed
  if(!hits)return null
  book.visits[key]=Math.min(balance.xpLimit,(book.visits[key]||0)+hits)
  const copper=a.companion?0:Math.min(balance.xpLimit-s.copper,hits*(w.baseCoin+w.perLevel*a.level))
  return {key,hits,joined,copper}
}

// A resisted special still uses normal armour, food and potion rules.
export const wardCap=50
export function specialPower(foe,h,stats){
  const m=foe.move
  const fury=m.mode==='fury'&&h.wounds*2>=foe.health?35:0
  const execute=m.execute&&h.injury*2>=stats.health?m.execute:0
  return (m.power+fury+execute)*(100-stats.ward)/100
}
// Monster types. Fights use these as they happen, so time away follows the same rules.
export const typeRules={bleedPeriod:1000,venomPeriod:2000,doses:5}
export const bleedTick=pool=>Math.ceil(pool/4)
export function venomTick(foe,stats,doses){
  if(!doses)return 0
  const blow=(stats.enemyMin+stats.enemyMax)/2*(1-stats.reduction)
  return Math.max(1,Math.round(blow*doses*foe.type.venom*(100-stats.ward)/10000))
}
// A shell covers the first quarter of the health. Only the part of a blow that lands on it is
// softened, and abilities pass through. Whatever gets past the shell hits harder.
export const shellCracked=(foe,wound)=>wound*4>=foe.health
export function shellHit(foe,wound,stats,ability,amount){
  const {shell,crack}=foe.type,left=Math.max(0,foe.health/4-wound)
  const factor=ability?1:1-shell/100*(1-stats.penetration)
  const used=Math.min(amount,left/factor)
  return Math.max(1,Math.round(used*factor+(amount-used)*(1+crack/100)))
}
export const theft=foe=>Math.max(1,Math.round(foe.copper*foe.type.steal/100))
export const thiefBonus=(a,count)=>Math.round(rewards(a).copper*a.foe.type.extra/100)*count
export function drainHeal(damage){
  return Math.floor(damage*.35)
}

// A blueprint is shared by all copies. Duplicate jewellery counts once.
export function temperBonus(item,rank){
  if(item.weapon)return {stat:'damage',amount:rank,label:'+'+rank+' weapon damage'}
  if(['ring','trinket','neck'].includes(item.slot))
    return {stat:'criticalBonus',amount:rank/100,label:'+'+rank+'% critical damage'}
  return {stat:'armour',amount:rank*2,label:'+'+rank*2+' Armour'}
}
export function forgeCosts(d,item,rank,finish){
  const n=finish?rank:rank+1
  const metal=d.temper.metals[n-1]
  const fee=25*(item.rarity+1)*(n+1)
  if(finish)return {copper:fee*2,inputs:{forgeScale:2,['cut_'+metal]:1,lumenShard:1}}
  return {copper:fee*n,inputs:{forgeScale:n,[metal+'Bar']:n,veilDust:n*2}}
}
