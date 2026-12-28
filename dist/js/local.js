// Generated portable copy. Edit js/main.js and its modules.
(()=>{
'use strict'

// systems/quality.js
// Counts by quality keep offline farming bounded to 100 bins per base item.
// Unrolled copies (legacy, shops, crafting) are implicit in the stack count.
function newQuality(seed){
  return {seed:(seed^0x73c2be11)>>>0,bag:{},worn:{}}
}
function canRoll(item){
  return !!item?.slot&&!item.starter&&item.rarity>=2&&item.rarity<5
}
function itemLevel(item){
  return (item.requiredCombat||1)+Math.max(0,item.rarity-2)
}
function qualityStats(item,q){
  const scale=(item.weapon?2:1)*(item.rarity+1)*q
  return {crit:Math.ceil(scale/10)/100,power:Math.round(scale/2)/100}
}
function addGrade(bag,id,q){
  if(!q)return
  const bins=bag[id]??={}
  bins[q]=(bins[q]||0)+1
}
function rollGrade(s,id,item){
  if(!s.quality||!canRoll(item))return
  const book=s.quality
  book.seed=(Math.imul(book.seed,1664525)+1013904223)>>>0
  const q=1+Math.floor(book.seed*100/4294967296)
  addGrade(book.bag,id,q)
  if(q>=95&&!s.locked.includes(id))s.locked.push(id)
  return q
}
function bestGrade(s,id){
  return s.items[id]?Number(Object.keys(s.quality?.bag[id]||{}).at(-1)||0):0
}
function wornGrade(s,slot){
  return s.quality?.worn[s.role]?.[slot]||0
}
function takeGrade(bag,id,q,n=1){
  if(!q)return
  if(!(bag[id][q]-=n))delete bag[id][q]
  if(!Object.keys(bag[id]).length)delete bag[id]
}
function trimGrades(s,id,remaining){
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
function returnGrade(s,role,slot,id){
  const worn=s.quality?.worn[role]
  if(!worn?.[slot])return
  addGrade(s.quality.bag,id,worn[slot])
  delete worn[slot]
}
// Simulate transfers on a private ledger, including two copies of a ring.
// Single-slot comparisons leave other slots alone. Equip Best can upgrade all.
function gradePlan(s,next,all=false,only=null){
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
function applyGrades(s,plan){
  s.quality.bag=plan.bag
  if(Object.keys(plan.worn).length)s.quality.worn[s.role]=plan.worn
  else delete s.quality.worn[s.role]
}
function readQuality(s,v,d,guard){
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


// systems/armory.js
function setPieces(set,equipped){
  const worn=new Set(Object.values(equipped))
  return set.ids.filter(id=>worn.has(id)).length
}
function armoryStats(totals,equipped,d,role,job){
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


// systems/bags.js

function stackCount(s){return Object.values(s.items).filter(Boolean).length}
function capacity(s,d){
  return s.bagBase+fortPerk(s,'store')+(s.town?.built?.includes('house')?d.hall.buildings.house.slots:0)+d.bags.tiers.slice(0,s.bagTier).reduce((sum,t)=>sum+t[1],0)
}
const bagIsFull=(s,d)=>stackCount(s)>=capacity(s,d)||Object.keys(s.overflow).length>0
function roomFor(s,d,id){
  return !!s.items[id]||stackCount(s)<capacity(s,d)
}
// Earned items always survive a full bag, including offline batches.
function storeItem(s,d,id,n){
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
function ownsItem(s,id){
  return !!s.items[id]||!!s.overflow?.[id]||[s.equipped,...Object.values(s.loadouts||{})].some(set=>Object.values(set||{}).includes(id))
}
function grantStarter(s,d,role){
  const id=d.classes[role].starter
  if(id&&!ownsItem(s,id))storeItem(s,d,id,1)
}
function collectStack(s,d,id){
  if(!Object.hasOwn(s.overflow,id)||!roomFor(s,d,id))return false
  s.items[id]+=s.overflow[id]
  delete s.overflow[id]
  return true
}
function purchaseBag(s,d,index){
  const bag=d.bags.tiers[index]
  if(index!==s.bagTier||!bag||s.copper<bag[2])return false
  s.copper-=bag[2]
  s.bagTier++
  for(const id of Object.keys(s.overflow))collectStack(s,d,id)
  return true
}


// core/formulas.js



// Balance constants. Inventory amounts and money are always whole units.
const balance = Object.freeze({
  regenPeriod:5000,restHeal:.15,regen:.02,regenCap:24,victoryHeal:.04,victoryCap:96,rationHP:8,rationPart:.12,restBelow:.8,foodDelay:4000,eatAt:[0,35,50,70],
  tick: 100, respawn:600, miss:.05, dodge:.05, crit:.05, maxLevel: 99, virtualMax: 120, xpLimit: 1e15,
  defaultCap: 12, capLimit: 12, autosave: 30, saveChoices: [10,30,60,120],
  actionSpeed: 1, xpRate: 1, coinRate: 1, silver: 100, gold: 10000
})

// Accumulate points before dividing, so rounding stays consistent at high levels.
function makeCurve(max = balance.virtualMax) {
  let total = 0
  const curve = [0,0]
  for (let i=1; i<max; i++) {
    total += Math.floor(i + 300 * 2 ** (i / 7))
    curve.push(Math.floor(total / 4))
  }
  return curve
}
const curve = makeCurve()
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
const combatCurve=road([[1,0],[2,90],[5,850],[10,7500],[20,110000],[30,1600000]],[[40,9300000],[50,32000000],[60,76000000],[99,260000000],[120,800000000]])
const routeCurve=road([[1,0],[2,60],[5,600],[10,4500],[20,55000],[30,335000]],[[40,1400000],[50,7700000],[60,19500000],[99,60000000],[120,240000000]])
const classCurve=road([[1,0],[2,70],[5,650],[10,5500],[20,70000],[30,560000]],[[40,2500000],[50,7000000],[60,15000000],[99,45000000],[120,160000000]])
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
const earlierCurves=Object.freeze({
  adventuring:progression([[1,0],[2,240],[5,3200],[10,23000],[20,240000],[30,1400000],[40,5000000],[50,16000000],[60,38000000],[99,130000000],[120,400000000]]),
  wayfinding:progression([[1,0],[2,180],[5,2600],[10,17000],[20,115000],[30,460000],[40,1400000],[50,3200000],[60,7000000],[99,22000000],[120,120000000]]),
  ...Object.fromEntries(Object.entries(professionTotals).map(([key,n])=>[key,tradeCurve(n)]))
})
// Frozen thresholds for version 43 saves, class training included. Never retune these.
const longRoadCurves=Object.freeze({
  adventuring:progression([[1,0],[2,240],[5,3200],[10,23000],[20,260000],[30,2100000],[40,9300000],[50,32000000],[60,76000000],[99,260000000],[120,800000000]]),
  wayfinding:progression([[1,0],[2,180],[5,2600],[10,17000],[20,115000],[30,460000],[40,1400000],[50,7700000],[60,19500000],[99,60000000],[120,240000000]]),
  class:progression([[1,0],[2,180],[3,800],[5,2300],[10,14000],[20,125000],[30,700000],[40,2500000],[50,7000000],[60,15000000],[99,45000000],[120,160000000]]),
  ...Object.fromEntries(stretched.map(([key,n])=>[key,tradeCurve(n)]))
})
// Historic save IDs predate the rename of Wayfinding to Adventuring.
function skillCurve(skill){
  return skill==='adventuring'?combatCurve:skill==='wayfinding'?routeCurve:skill==='class'?classCurve:Object.hasOwn(professionCurves,skill)?professionCurves[skill]:curve
}
// Untyped lookups use the original curve. Only save migrations should need it.
function rankLimit(skill,virtual){
  if(skill==='adventuring'||skill==='wayfinding')return 60
  return virtual ? balance.virtualMax : balance.maxLevel
}
function level(xp, virtual=false,skill) {
  const curve=skillCurve(skill)
  let lo=1, hi=rankLimit(skill,virtual)
  while (lo<hi) {
    const mid=Math.ceil((lo+hi)/2)
    if (curve[mid]<=xp) lo=mid
    else hi=mid-1
  }
  return lo
}
function xpProgress(xp,virtual,skill) {
  const curve=skillCurve(skill)
  const rank=level(xp,virtual,skill)
  const capped=rank===rankLimit(skill,virtual)
  const goal=capped ? null : curve[rank+1]
  return {rank,goal,ratio:capped ? 1 : (xp-curve[rank])/(goal-curve[rank])}
}
// Equipment comparisons and the combat HUD must use the same opponent.
function currentOpponent(s,d){
  const a=d.actions[s.target]
  return a?.rooms?.[s.hunt.room]||a?.foe||{level:level(s.xp.adventuring,false,'adventuring'),min:0,max:0}
}
function mitigation(armour,enemyLevel){
  return Math.min(.75,armour/(armour+120+8*enemyLevel))
}
// Phase is derived from wounds. Reloading, resting or running a long batch
// never creates an extra transition or requires a new combat clock.
function combatPhase(foe,wounds){
  if(!foe?.boss||foe.level<10)return null
  return wounds*4>=foe.health*3?{name:'Enraged',power:1.35}:
    wounds*2>=foe.health?{name:'Frenzy',power:1.15}:{name:'Opening',power:1}
}
const soften=(rating=0,scale)=>rating/(rating+scale)
function fightStats(foe,xp=0,gear={}) {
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
function rollHit(s,stats,outgoing,percent=100){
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
function duration(a,xp=0,gear) {
  if(a.foe)return expectedPeriod(a.foe,fightStats(a.foe,xp,gear))
  return Math.max(1,Math.round(a.durationMs / balance.actionSpeed / balance.tick)) * balance.tick
}
function rewards(a,count=1) {
  const times = n => count * Math.round(n)
  return {xp:times(a.xp*balance.xpRate),copper:times(a.copper*balance.coinRate),
    items:Object.fromEntries(Object.entries(a.items).map(([k,n])=>[k,times(n)]))}
}
// Stop increasing the gap at the highest available encounter.
function combatScale(a,rank){
  const gap=Math.min(rank,60)-a.foe.level
  return gap<=5 ? 1 : gap<=10 ? .6 : gap<=15 ? .3 : .1
}
// Batch up to each level boundary so idle and live kills pay identically.
function combatGain(a,start,count=1,bonus=0){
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
function splitCoins(copper) {
  return [Math.floor(copper/balance.gold), Math.floor(copper%balance.gold/balance.silver),copper%balance.silver]
}

function attributes(equipped,data,state){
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
function gearLock(s,d,id){
  const item=d.items[id]
  if(!item?.slot)return ''
  const role=item.weaponRole||item.role
  if(role&&role!==s.role&&(s.role||!item.starter))return 'Requires '+d.classes[role].name
  if(level(s.xp.adventuring,false,'adventuring')<item.requiredCombat)return 'Requires Combat '+item.requiredCombat
  return ''
}

function fits(data,id,slot) {
  return Object.hasOwn(data.slots,slot) && Object.hasOwn(data.items,id)
    && data.items[id].slot===slot.replace(/[12]$/,'')
}

// A separate saved stream keeps batched loot rolls independent of combat timing.
// Each table carves out disjoint intervals. The remaining space gives no gear.
const lootScale=1000000
function lootChance(weight){
  return Number((100*weight/lootScale).toFixed(4))+'%'
}
function lootAt(table,ticket){
  for(const [id,weight] of table){
    if(ticket<weight)return id
    ticket-=weight
  }
  return null
}
function rollLoot(state,foe,count,items,data,grades={}){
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
function tradePrice(data,vendor,id,side,s){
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
function tradeLimit(state,price,id,side){
  if(!price)return 0
  return side==='buy'?Math.min(Math.floor(state.copper/price),balance.xpLimit-state.items[id]):
    Math.min(state.items[id],Math.floor((balance.xpLimit-state.copper)/price))
}

function miningPeriod(action,s,data){
  const pick=data.mining.picks[s.pick]
  return Math.round(duration(action)*(100-pick.speed)/100/balance.tick)*balance.tick
}
function veinMastery(count,data){
  const ranks=data.mining.mastery
  const rank=ranks.filter(n=>count>=n).length-1
  const next=ranks[rank+1],base=ranks[rank]
  return {rank,next,bonus:rank*5,progress:next?(count-base)/(next-base):1}
}
function miningDrops(s,data,count,items){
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

function craftLimit(s,a,id=s.active){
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
function qualityWeights(count,d){
  const rank=d.forge.mastery.filter(n=>n<=count).length-1
  return d.forge.quality.map((w,i)=>w+rank*d.forge.shift[i])
}
function craftBatch(s,a,count,d,offset=0){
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

function fishMastery(casts,d){
  const steps=d.fishing.mastery
  const rank=steps.filter(x=>casts>=x).length-1
  const next=steps[rank+1],base=steps[rank]
  return {rank,next,bonus:rank*d.fishing.doublePerRank,progress:next?(casts-base)/(next-base):1}
}
function fishingDrops(s,d,count,items){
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
function packFish(s,d,id){
  const a=d.actions[id]
  if(a?.skill!=='fishing'||!s.items[id]||s.items.ration+a.rations>balance.xpLimit)return 0
  s.items[id]--
  storeItem(s,d,'ration',a.rations)
  return a.rations
}

function cookBonus(n,d){
  return (d.cooking.mastery.filter(x=>n>=x).length-1)*d.cooking.extra
}
function readyFood(s,d){
  return s.food && s.items[s.food] && d?.items[s.food]?.heal ? s.food : 'ration'
}
function victoryHealing(hp,bonus=0){
  return Math.ceil(Math.min(balance.victoryCap,hp*balance.victoryHeal)+hp*bonus)
}
// Rations heal a share of health, so they stay useful at every level.
function rationHealing(hp){
  return Math.max(balance.rationHP,Math.round(hp*balance.rationPart))
}
function foodHealing(s,d,hp){
  const id=readyFood(s,d)
  return Math.min(hp,id==='ration'?rationHealing(hp):Math.round(d.items[id].heal*(100+fortPerk(s,'kitchen'))/100))
}

// Process whole encounters identically during live and offline play.
function trainKills(s,data,a,count){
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
function technique(data,s){
  const role=data.classes[s.role],r=s.training?.[s.role]
  if(!role||!r?.rank)return null
  const base=role.jobs[s.job]||{...Object.values(role.jobs)[0],name:role.name,ability:data.training.mentors[s.role][2],damage:145}
  const lv=s.job?masteryLevel(s.mastery?.[s.job]):0
  return {...base,moves:data.paths[s.job],mastery:lv,damage:base.damage+data.training.lessons[r.rank-1][2]+masteryPower(lv)+buildRanks(s)[4]*5}
}

// A separate XP curve for the six paths. Level 100 takes 990,000 XP.
const masteryGoal=n=>100*n*(n-1)
function masteryLevel(xp=0){
  return Math.min(100,Math.floor((1+Math.sqrt(1+xp/25))/2))
}
function pointBudget(xp){return Math.max(0,Math.floor((level(xp,false,'class')-5)/5))}
function buildRanks(s,id=s.job){return s.builds?.[id]||[0,0,0,0,0,0]}
function validBuild(ranks,budget){
  return Array.isArray(ranks)&&ranks.length===6&&ranks.every((v,i)=>
    Number.isInteger(v)&&v>=0&&v<=3&&(!v||i%2===0||ranks[i-1]>=2))&&
    ranks.reduce((a,b)=>a+b,0)<=budget
}
function invest(s,d,index){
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
function masteryPower(lv){return [5,20,60,80,100].filter(n=>lv>=n).length*5}

// Both difficulties pay the same quartermaster. Legacy saves have no Heroic counts.
function earnedMarks(s,id){
  return s.counts[id]+2*(s.counts["heroic_"+id]||0)
}
function dungeonMarks(s,id){
  return earnedMarks(s,id)-(s.spentMarks[id]||0)
}
function missingClear(s,a){
  return a.requiresClears?.find(id=>!s.counts[id])
}

// Cumulative totals make crossing the mastery threshold independent of batch size.
function cutExtras(done,count,d){
  const {expert,step,expertStep}=d.jewels
  const total=n=>Math.floor(Math.min(expert,n)/step)+Math.floor(Math.max(0,n-expert)/expertStep)
  return total(done+count)-total(done)
}

// Herbalism and Alchemy track each plant and recipe separately.
function apothecaryYield(d,done,count){
  const {mastery,extra,expertExtra}=d.alchemy
  const bonus=n=>Math.floor(Math.min(mastery,n)/extra)+Math.floor(Math.max(0,n-mastery)/expertExtra)
  return count+bonus(done+count)-bonus(done)
}
function potionHit(amount,outgoing,potion){
  if(!amount||!potion)return amount
  if(outgoing&&potion.effect==='attack')return amount+potion.power
  if(!outgoing&&potion.effect==='guard')return Math.max(1,Math.round(amount*(1-potion.power/100)))
  return amount
}
function potionRegen(health,potion){
  return potion?.effect==='regen'?Math.ceil(health*potion.power/100):0
}

function toolRank(s,key){
  return key==='mining'?s.pick:s.tools?.[key]||0
}
function workPeriod(a,s,d){
  if(a.fort)return duration(a)
  if(a.skill==='mining')return miningPeriod(a,s,d)
  const speed=d.tools?.[a.skill]?.tiers[toolRank(s,a.skill)].speed||0
  return Math.max(1,Math.round(duration(a)*(100-speed)/100/balance.tick))*balance.tick
}
// Lifetime action milestones ensure identical batches across reloads.
function toolInterval(s,key,rank=toolRank(s,key)){
  return [0,50,33,25,20,16,12,10][rank]
}
function toolExtras(s,key,done,n){
  const step=toolInterval(s,key)
  return step?Math.floor((done%step+n)/step):0
}
function paidCrafts(s,a,id,count,offset=0){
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
const fortPerks={barracks:[2,4,6],kitchen:[2,4,6],store:[4,8,12],shop:[50,25,17]}
const fortRank=(s,key)=>s.fort?.ranks?.[key]||0
const fortPerk=(s,key)=>fortPerks[key]?.[fortRank(s,key)-1]||0
// Steps left on a paid building level, or none.
// Each Watchtower level opens one fort battle.
function siegeOpen(s,a){return !a.siege||fortRank(s,'tower')>=a.siege}
function fortSteps(s,d,a){
  return s.fort.paid.includes(a.fort)&&fortRank(s,a.fort)===a.rank-1?d.fort.stages[a.rank-1].steps-s.counts['fort_'+a.fort+a.rank]:0
}
function toolOffer(s,d,key){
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
function professionIds(d,key){
  if(!workIndex.has(d)){
    const index={}
    for(const [id,a] of Object.entries(d.actions)){
      if(d.tools?.[a.skill])(index[a.skill]??=[]).push(id)
    }
    workIndex.set(d,index)
  }
  return workIndex.get(d)[key]||[]
}
function activityStars(d,n){
  const steps=d.professionMastery.stars
  let i=0
  while(i<steps.length&&n>=steps[i])i++
  return i
}
function workshopXP(s,d,key){
  return (s.town?.built||[]).reduce((sum,id)=>{
    const b=d.hall.buildings[id]
    return sum+(b.skills?.includes(key)?b.xp:0)
  },0)
}
function professionRank(s,d,key){
  const ids=professionIds(d,key)
  const stars=ids.reduce((sum,id)=>sum+activityStars(d,s.counts[id]),0)
  const {ranks}=d.professionMastery
  const index=ranks.filter(r=>stars>=r.stars).length-1
  return {stars,index,current:{...ranks[index],workshop:workshopXP(s,d,key)},next:ranks[index+1]}
}
function workXP(a,rank,workshop=rank?.workshop||0){
  return Math.round(rewards(a).xp*(100+(rank?.xp||0)+workshop)/100)
}
function commission(d,a){
  return a.outputs?.some(k=>d.items[k].slot)?a.level*d.professionMastery.commissionPerLevel:0
}
// An unlock affects the following completion. At most five boundaries per batch.
function professionPay(s,d,id,count){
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

function guildStanding(s,d,key){
  const rep=s.town.rep[key]||0,ranks=d.hall.ranks
  const i=ranks.findLastIndex(([minimum])=>rep>=minimum)
  const [,title,premium]=ranks[i]
  return {rep,title,premium,next:ranks[i+1]?.[0]}
}
function contract(s,d,id){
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
function wildlifeReward(s,d,a,count){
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
const wardCap=50
function specialPower(foe,h,stats){
  const m=foe.move
  const fury=m.mode==='fury'&&h.wounds*2>=foe.health?35:0
  const execute=m.execute&&h.injury*2>=stats.health?m.execute:0
  return (m.power+fury+execute)*(100-stats.ward)/100
}
// Monster types. Fights use these as they happen, so time away follows the same rules.
const typeRules={bleedPeriod:1000,venomPeriod:2000,doses:5}
const bleedTick=pool=>Math.ceil(pool/4)
function venomTick(foe,stats,doses){
  if(!doses)return 0
  const blow=(stats.enemyMin+stats.enemyMax)/2*(1-stats.reduction)
  return Math.max(1,Math.round(blow*doses*foe.type.venom*(100-stats.ward)/10000))
}
// A raised shell softens one weapon hit. Penetration cuts through part of it.
const shellHit=(foe,stats,amount)=>Math.max(1,Math.round(amount*(1-foe.type.shell/100*(1-stats.penetration))))
// Each creature decides on its own turn whether to use its special attack.
const usesTrick=(s,foe)=>draw(s)*100<foe.type.chance
const theft=foe=>Math.max(1,Math.round(foe.copper*foe.type.steal/100))
const thiefBonus=(a,count)=>Math.round(rewards(a).copper*a.foe.type.extra/100)*count
function drainHeal(damage){
  return Math.floor(damage*.35)
}

// A blueprint is shared by all copies. Duplicate jewellery counts once.
function temperBonus(item,rank){
  if(item.weapon)return {stat:'damage',amount:rank,label:'+'+rank+' weapon damage'}
  if(['ring','trinket','neck'].includes(item.slot))
    return {stat:'criticalBonus',amount:rank/100,label:'+'+rank+'% critical damage'}
  return {stat:'armour',amount:rank*2,label:'+'+rank*2+' Armour'}
}
function forgeCosts(d,item,rank,finish){
  const n=finish?rank:rank+1
  const metal=d.temper.metals[n-1]
  const fee=25*(item.rarity+1)*(n+1)
  if(finish)return {copper:fee*2,inputs:{forgeScale:2,['cut_'+metal]:1,lumenShard:1}}
  return {copper:fee*n,inputs:{forgeScale:n,[metal+'Bar']:n,veilDust:n*2}}
}


// systems/achievements.js


// Compute shared milestones once per reward or save, never per combat tick.
function milestones(s,d){
  const progress={kills:0,rare:0,clears:0,work:0,maxed:0,items:0,legendaries:0,
    heroes:Object.keys(s.training).length,quests:Object.values(s.quests).filter(x=>x==='done').length,
    orders:Object.values(s.town.deliveries).reduce((a,b)=>a+b,0),pets:s.town.pets.length,
    house:Number(s.town.built.includes('house')),built:s.town.built.length,
    secrets:s.secrets.length,seals:s.seals.length,bindings:Object.values(s.bindings).reduce((n,r)=>n+Object.keys(r).length,0)}
  const bosses=new Set()
  for(const [id,n] of Object.entries(s.counts)){
    const a=d.actions[id]
    if(a.rooms){progress[id]=n;if(!a.siege)progress.clears+=n}
    else if(a.foe){
      progress.kills+=n
      if(n&&a.foe.boss)bosses.add(a.zone)
      if(n&&a.foe.rare)progress.rare++
    }else if(d.tools[a.skill]&&!a.fort)progress.work+=n
  }
  progress.bosses=bosses.size
  progress.regent=s.counts.lastRegent||0
  progress.northroad=s.seals.filter(id=>d.zones[id]?.north).length
  for(const key of Object.keys(d.tools)){
    const rank=level(s.xp[key],false,key)
    progress['skill_'+key]=rank
    if(rank>=d.skills[key].cap)progress.maxed++
  }
  for(const id of Object.keys(s.found))if(s.found[id]){
    progress.items++
    if(d.items[id].rarity===5)progress.legendaries++
  }
  progress.raidSpire=s.raids?.wins?.spire||0
  progress.incursions=(s.raids?.wins?.flood||0)+(s.raids?.wins?.veil||0)
  return progress
}
function earnTitles(s,d){
  if(!d.achievements)return []
  const progress=milestones(s,d),earned=[]
  for(const [id,a] of Object.entries(d.achievements)){
    if(!s.honours[id]&&progress[a.metric]>=a.goal){
      s.honours[id]=true
      earned.push(id)
    }
  }
  return earned
}
function wearTitle(s,d,id){
  if(!s.role||id!==''&&(!Object.hasOwn(d.achievements,id)||!s.honours[id]))return false
  if(id)s.titles[s.role]=id
  else delete s.titles[s.role]
  return true
}
function heroTitle(s,d,role=s.role){
  return d.achievements?.[s.titles?.[role]]?.title||''
}


// systems/raids.js





// Separate expedition wounds and clocks prevent a raid from healing a paused duel.
const raidOrder=['vanguard','ranger','arcanist']
const raidUnit=()=>({wounds:0,clock:0,delay:0,damage:0,taken:0,healed:0})
const raidAttempt=()=>({stage:0,elapsed:0,clock:0,hits:0,wounds:0,units:raidOrder.map(raidUnit)})
function freshRaids(){
  return {...raidAttempt(),active:null,focus:'spire',leader:null,repeat:false,tactics:[false,false,false],
    wins:{spire:0,flood:0,veil:0},clears:0,losses:0,roll:0x345fd1a,carry:0,
    result:'',runs:0,drops:0,lastSeconds:0}
}
function readRaids(raw,d){
  const r=freshRaids()
  if(raw===undefined)return r
  function check(ok){if(!ok)throw Error('Invalid expedition record.')}
  function num(v,max=balance.xpLimit){
    check(Number.isSafeInteger(v)&&v>=0&&v<=max)
    return v
  }
  check(raw&&typeof raw.focus==='string'&&Object.hasOwn(d.raids,raw.focus))
  const a=d.raids[raw.focus]
  check(raw.active===null||raw.active===raw.focus)
  check(raw.leader===null||raidOrder.includes(raw.leader))
  check(!raw.active||raw.leader)
  check(typeof raw.repeat==='boolean'&&Array.isArray(raw.tactics)&&raw.tactics.length===3&&raw.tactics.every(v=>typeof v==='boolean'))
  check(['','win','loss','interrupted'].includes(raw.result))
  for(const k of ['active','focus','leader','repeat','result'])r[k]=raw[k]
  r.tactics=raw.tactics.slice()
  for(const k of Object.keys(r.wins))r.wins[k]=num(raw.wins[k])
  for(const k of ['clears','losses','runs','drops','lastSeconds'])r[k]=num(raw[k])
  check(r.clears===Object.values(r.wins).reduce((n,x)=>n+x,0)&&r.drops<=r.runs&&r.runs<=r.clears)
  r.stage=num(raw.stage,a.bosses.length-1)
  const foe=a.bosses[r.stage]
  r.roll=num(raw.roll,4294967295)
  r.carry=num(raw.carry,balance.tick-1)
  r.elapsed=num(raw.elapsed,foe.limit*1000)
  r.clock=num(raw.clock,foe.swing-1)
  r.hits=num(raw.hits,foe.limit)
  r.wounds=num(raw.wounds,Math.ceil(foe.health*1.25))
  check(!r.active||r.wounds<raidBoss(r,d).health)
  check(Array.isArray(raw.units)&&raw.units.length===3)
  for(const [i,u] of r.units.entries())for(const k in u)u[k]=num(raw.units[i][k],10000000)
  return r
}
function raidBoss(r,d){
  const a=d.raids[r.focus],f=a.bosses[r.stage]
  const cleared=!r.active&&r.result==='win'
  const surge=!a.party&&(r.wins[r.focus]-(cleared?1:0))%5===4
  return surge?{...f,health:Math.ceil(f.health*1.25),surge:true}:f
}
function raidProgress(s,d){
  const r=s.raids,a=d.raids[r.focus],f=raidBoss(r,d)
  return {ratio:(r.stage+Math.min(1,r.wounds/f.health))/a.bosses.length,
    detail:a.party?'Boss '+(r.stage+1)+'/3':f.surge?'Surge':'Solo'}
}
function raidTeam(s,d){
  const r=s.raids,a=d.raids[r.focus],f=raidBoss(r,d)
  return raidOrder.map((role,i)=>{
    const record=s.training[role],current=s.role===role,unit=r.units[i]
    if(!record)return {role,i,issue:'Recruit in Training Quarter'}
    const equipped=current?s.equipped:s.loadouts[role],xp=current?s.xp.adventuring:s.reserves[role].xp
    const rank=level(xp,false,'adventuring'),job=record.selected
    const gear=attributes(equipped,d,{...s,role,job,equipped})
    const stats=fightStats(f,xp,gear)
    const issue=rank<a.level?'Reach Combat '+a.level:
      a.party&&!job?'Choose a specialization':
      a.party&&!d.items[equipped[role==='ranger'?'ranged':'main']]?.weapon?'Equip a weapon':''
    const multi=a.party&&r.tactics[1]===false?1.1:1
    const power=multi*(a.party&&r.tactics[i]?[1.2,1.35,.7][i]:1)
    return {i,role,rank,issue,stats,unit,power,job:gear.job,weapon:gear.weaponName,slots:Object.values(equipped).filter(Boolean).length}
  }).filter(h=>a.party||h.role===s.role)
}
function raidGate(s,d,team=raidTeam(s,d)){
  const r=s.raids,a=d.raids[r.focus]
  if(!s.role)return 'Choose a hero first'
  if(a.requires&&!s.counts[a.requires])return 'Clear '+d.dungeons[a.requires].name+' on Normal'
  if(r.active&&!a.party&&r.leader!==s.role)return 'Active hero changed'
  const missing=team.find(h=>h.issue)
  if(missing)return d.classes[missing.role].name+' · '+missing.issue
  return ''
}
function raidCommand(s,d,command,value){
  const r=s.raids
  if(command==='repeat'){r.repeat=!r.repeat;return r.repeat?'Repeat until defeat':'Stop after this victory'}
  if(command==='stop'&&r.active){r.active=null;r.result='interrupted';return 'Expedition ended · previous loot kept'}
  if(r.active)return 'Withdraw before changing expeditions'
  if(command==='select'&&Object.hasOwn(d.raids,value)){
    if(value!==r.focus)Object.assign(r,raidAttempt(),{focus:value,result:'',runs:0,drops:0,lastSeconds:0})
    return ''
  }
  if(command==='stance'&&raidOrder.includes(value)){
    const index=raidOrder.indexOf(value)
    r.tactics[index]=!r.tactics[index]
    return ''
  }
  if(command!=='start')return ''
  // A finished surge is still on the results screen. The next fight may
  // have a different HP pool, so validate the hero before clearing the result.
  const issue=raidGate(s,d)
  if(issue)return issue
  s.running=s.scheduled=false
  Object.assign(r,raidAttempt(),{active:r.focus,leader:s.role,carry:0,runs:0,drops:0,result:'',lastSeconds:0})
  return d.raids[r.focus].name+' started'
}
function raidHeal(h,ratio){
  const n=Math.min(h.unit.wounds,Math.ceil(h.stats.health*ratio))
  h.unit.healed+=n
  h.unit.wounds-=n
}
function raidTick(r,team,f,party){
  const step=balance.tick
  r.elapsed+=step
  for(const h of team){
    const u=h.unit
    u.clock+=step
    u.delay=Math.max(0,u.delay-step)
    if(u.clock<h.stats.swing)continue
    u.clock-=h.stats.swing
    const cast=h.job&&!u.delay
    const hit=rollHit(r,h.stats,true,h.power*(cast?h.job.damage:100))
    const dealt=Math.min(hit.amount,f.health-r.wounds)
    r.wounds+=dealt
    u.damage+=dealt
    if(cast){
      u.delay=h.job.cooldown
      if(party&&h.role==='arcanist')for(const ally of team)raidHeal(ally,r.tactics[2] ? .16 : .09)
    }
    if(r.wounds===f.health)return 'clear'
  }
  if(r.elapsed>=f.limit*1000)return 'loss'
  r.clock+=step
  if(r.clock<f.swing)return
  r.clock-=f.swing
  const pulse=++r.hits%f.move.every===0
  for(const h of team){
    if(!pulse&&h!==team[0])continue
    const stance=party&&!pulse&&!r.tactics[0] ? .75 : 1
    const fury=(f.surge?1.2:1)*combatPhase(f,r.wounds).power
    const power=pulse?f.move.power*(1-h.stats.ward/100):100
    const harm=rollHit(r,h.stats,false,power*stance*fury).amount
    h.unit.wounds+=harm
    h.unit.taken+=harm
    if(h.unit.wounds>=h.stats.health)return 'loss'
  }
}
function raidPay(s,d,out,f){
  const r=s.raids,a=d.raids[r.active],bonus=f.surge?2:1
  r.runs++;r.clears++;r.wins[r.active]++;out.count++
  const copper=Math.min(balance.xpLimit-s.copper,a.copper*bonus)
  s.copper+=copper
  out.copper+=copper
  function grant(id,n){
    const amount=Math.min(n,balance.xpLimit-s.items[id]-(s.overflow[id]||0))
    if(amount<=0)return
    storeItem(s,d,id,amount)
    out.items[id]=(out.items[id]||0)+amount
    if(id===a.prize)rollGrade(s,id,d.items[id])
  }
  grant(a.stash,a.quantity*bonus)
  r.roll=(Math.imul(r.roll,1664525)+1013904223)>>>0
  if(r.roll/4294967296<a.chance*bonus/100){
    r.drops++
    grant(a.prize,1)
  }
}
function advanceRaids(s,d,ms){
  const r=s.raids
  if(!r.active)return null
  const out={id:r.active,count:0,losses:0,copper:0,items:{},honours:[]}
  const a=d.raids[r.active]
  let team=raidTeam(s,d),f=raidBoss(r,d)
  if(s.running||raidGate(s,d,team)||team.some(h=>h.unit.wounds>=h.stats.health)){
    r.active=null;r.result='interrupted'
    return out
  }
  const time=Math.max(0,Math.floor(ms))+r.carry
  r.carry=time%balance.tick
  for(let ticks=Math.floor(time/balance.tick);ticks>0;ticks--){
    const result=raidTick(r,team,f,a.party)
    if(!result)continue
    r.lastSeconds+=Math.ceil(r.elapsed/1000)
    if(result==='loss'){
      r.losses++;out.losses++;r.result='loss';r.active=null
      break
    }
    if(r.stage+1<a.bosses.length){
      for(const h of team){
        raidHeal(h,.35)
        h.unit.delay=h.unit.clock=0
      }
      r.stage++
      r.hits=r.clock=r.wounds=r.elapsed=0
    }else{
      raidPay(s,d,out,f)
      r.result='win'
      if(!r.repeat){r.active=null;break}
      Object.assign(r,raidAttempt(),{result:'',lastSeconds:0})
    }
    team=raidTeam(s,d);f=raidBoss(r,d)
  }
  if(out.count)out.honours=earnTitles(s,d)
  return out
}


// ui/fishSprite.js
// Each species has its own pixel map. Palette order: back, scales, light,
// belly, fin shadow, fin light, accent. Black and white are shared.
const fishTiles={
lanternfin:['272562 6555ae 90d0f9 fcecc4 5c378c d984ff ffbd40',`
....sss.....f
...s...s...ff
..g....as.fff.....f
.gwg..aaasssf....ff
..g..llsssasss..fef
....lwkgglslssafee
...slkkllllglaaaef
..lshhhsseesss..ffe
....ahhhasea.....ef
.....aaa..ee......f`],
minnow:['984223 ff9b22 ffda4a fff3af cd4819 ff8524 fff993',`
..........ff......l
........fff......lf
......ffss.....lff
....llsssss...lffs
..lllslslsassfffs
.llwkllllllllsss
slwkkslhllllllllf
.hhhllffshh...fffl
..hhhhhf.......fffl
.....ef.........ffl
..................l`],
perch:['224638 519353 a9cd51 f5e388 bd4023 ff8934 ffd15d',`
.......f..f..f
......lf.lf.lf.f
.....lflflflflff..ff
....saaassaassaasfff...ef
...slsaaslsaassasss...fff
..lllssasllasslassassffef
.llwwlslssllssllslsasffee
llwkklllslsllslllslsseff
slakklalsllsllllllsssfe
.llllaalllaaasslllssefff
..lllahllleffflhlls..feef
...hhhhhhheffhhhsff....ef
.....hhhhhhehh...ef
.......fff
........ef`],
trout:['203d48 3a887f 78d4b8 ffeac4 ab3b54 ff8587 ffce67',`
............ss
..........slss..........
.........sllssa.....s......l
.....llssassssaas..ss....lsl
...llsalssalsassssasas..lsss
..lllsllllsslllsllssasssssas
.llwklfflffflfflffflfffsssa
lswkkaffffffffffffffffffss
.llllashhlhhffllhhlhhlssssa
llshlasllssshhhhhhhss...lsss
..hhhlhhhsffshhh..ff.....lss
....hhhhhhhs....ff.........l
...........ff`],
carp:['a13221 e56923 ffaf29 ffe294 c94414 ffcb43 fff584',`
.........lf
........lfffee
.......lfefefffee
.....llssslssssefff......f
....llhllsllslllssee....ff
...lhllslhlllhlllsee...ffe
..lhllsllssllssllslsa.ffee
.llwwllshlllhlllhllssffef
slwkklasllslllslllslsffe
llakklaalllhlllhllsssffef
.llllaasfffsslllslsse.ffee
s.hhhalhefffflllhhse...ffe
s..hhhhlhefeffhhhs......ff
.s..hhhhhhhehhhsffe......f
......hhhhhhs...eeff
........fffe
.........ef`],
pike:['183938 427252 8cac52 e4df88 48613a e8b746 fff68b',`
......................lls
.....................lssl
....................lslse.....f
.............sssssaaasssa....ff
.......llllssasslssslssssaa.fff
.....lslsssslsssssslssllssseffe
....llwkaallsllsllssllssllssfef
..lllakklsllslsllsllsllslllsfe
llsssssslaashhllhhllhhlllssefff
aaahhhhhahhseffshhhhhhhs....eff
.hhhhhhhhhhhheff...fffe.......f
..............ef....eef`],
bream:['812139 dc3431 fd7540 ffd669 be2320 ff9625 fff38b',`
.........g
........gf..f
.......gff.ff
.......fegfff.f
......ffeefefff
.....llssseeeff
....llglllsasee.....g
...lghgllsslsas....gf
..llgllsslllslsa..ffe
.lgwwlsaalllsslseffef
llwkklssaaallsssaeef
slaaklassgfsaassaee
.llllaasfffgfaslefff
..lhllleffflssle..fef
...lhhhheffllse....ff
....lhhhhhlsee......f
.....llhhseeff
.......eeffef
........eff.f
.........ef`],
mackerel:['172954 3d70a4 4bc6db e5faff 344d8b 709ab9 ffe464',`
..........l.................l
.........ls...............ls
........lss....ls........ls
......lsaasaasalss.l.l..lsa
....llalslassalslasass.lsa
..lllsallallallallallaass
.llwklsssassassassassssaa
llwkklaalllllllllllllllg
.hhhhlashhhwwwhhhhhhhhssa
...hhhhaaaashhhhhhs.g.g.sa
......hhhhaashh...ss.....sa
..........ss..............sa
...........................s`],
snapper:['731c42 c12345 f24c54 ffb7a2 a91943 ff6062 ffe37e',`
.........l
........gl.l.l..l
.......lflflfflfll
......lfeefeefefeffff
.....llsssssasasssssee....f
....lgllllllssllsslss...lf
...lgllsllsllsllsllsss.lff
..lgllssllsllsllsllslsefff
.lgwwgllgllgllgllglsseffe
llwkkglssllsllsllsssaeee
ssakkllasssffeesssssefeff
aalllllassfeeelllle...eeff
.wawaaashhheelllseff....ef
lllhhlhhhhhhhlse..eff.....f
...hhhhhhhhssee
......fffe...ef
.......ee`],
salmon:['263b54 477582 91cfc2 ffd2ad 913450 f56961 ffa466',`
.............ll
..........lllss
........llslsssa....l
......llslsaaaaasa.ls....sl
.....lllsasssssasaaaa...lsl
....llsassffffffffffssslsss
...llssafffgffgffgfffssssa
..llwklsfffffffffffffffss
.llakklaefffffffffffffsssa
llslslaasfffeeeffggghs..sss
..aalahhheffffhhhhhsse...sl
laahhhhhhhseehhhs..see....l
.hhhhhh.....ff......ss
.............e`],
icefin:['193366 3863b0 58d4f7 c1faff 383492 799afc f4feff',`
.......................w
......................gl..g
..................g..gll.gl
.................gl.glflgfl....w
................glfglfflfef...gl
............g..glfflfefefee..gl
.........ggglllglllsslssssa.glf
......gllslsslllsslssllssssllff
....glwwssllglslglslgllslglefe
...glgkkllllllglllglllglllsff
.gllllslsahhhhhhhhhhhhhsllseff
llssaaaahhhlfffehhh..hff....gff
.gghhhhhh...lfffe.....lff....glf
.............g..ff.....gl.....gl
.................g......g......g`],
grouper:['251e44 594080 9265bd e8b2df 3a285e 794996 ffc45c',`
.......l.l..l..l
......lflfflfflflll
.....llsssssseefffff
....llgllslgllssseff...ll
...lllsllsssllglssse..lfff
..llgggssglsslllslss.lffee
.llgwkkgsllsllgsllssefffee
.lsskkkaslssgssssssaeffeee
llsssaaassllffffssaaefffee
ssllllsaasffeeffasgs.efeee
...aaaaaasffeeeesss...ffee
lllsssaashhseeeesae....ff
.sllssahhhhsssaeeff
..sshhhhhhssaae..fe
....hhhhssfffe
..........eee`],
marlin:['142552 274b9d 3ca6ed caf7ff 30296b 5e52bd ffd562',`
.............gg
............glfg
...........glfffg
...........glfeffg
..........glfeefffg
..........glfeeffffg.............g
.........gllfeefffffg..........gl
.........lllllssssaaa........gls
........llslsslsslsslssa....ls
.......glwkslgslgslgslsss.glss
gggggggllkkllsllsllsllslsssaa
......aahhhasgggggggggggssa
.........hhhaaaashhhhs...gssa
............haaaas..ss.....gsa
..............aaaas..........gs
................ass............g
..................s`],
koi:['42206a e87818 ffc53f fff2ce 7a3bb3 cb79f5 ffe879',`
..........................w
...........gf.............g
..........gfff...........gf
.........gfefef......w..gff
....w...gfeeffff.......gffe
.......hhlllhhfff.....gffef
......whlllllhhhhf...gffef
.....whhlsslhlhhhhf.gffef
....whhhslshhhsshhhfefef..g
...whlllhlhhhlllhhhfeef..gf
...hgsslhhhlhlllhlheeeffgf
..hgwwshhhllhhhlhhhefffff
..hgkkhhhlshhhlhhsheeefffg
.gllkklhhlhhhhshhheff...ffg
g.hhlhhahgfhhhhhsheeff....f
..hhhhaagfffhhlhh...eff
.g.hhhhgffefhhhg.....ffg
g...hhgffef.hhff......fg
.....gffef...gfff......g
....gffef......gff
....gff..........g
...gf.......w
...g`],
pearl:['899fd6 899fd6 d1f6fc fff4ce 899fd6 899fd6 fff4ce',`
...hhh
..hwwll
.hwwwwll
hwwwwllsl
hwwlllsls
hllllssss
.lsssss
..ssss`]
}

const fishPaths=new Map()
function compileFish(tile){
  const [palette,pixels]=tile
  const grid=pixels.trim().split('\n')
  // Preserve leading dots in each row and outline all exposed sides.
  const colors={k:'#190f26',w:'#ffffff'}
  palette.split(' ').forEach((value,i)=>colors['aslhefg'[i]]='#'+value)
  return compileTile(grid.join('\n'),colors)
}
function compileTile(pixels,palette){
  const grid=pixels.split('\n')
  const colors={k:'#190f26',...palette}
  const paths={}
  const width=Math.max(...grid.map(row=>row.length))
  const at=(x,y)=>colors[grid[y]?.[x]]
  for(let y=-1;y<=grid.length;y++)for(let x=-1;x<=width;x++){
    let ink=at(x,y)
    if(!ink&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)))ink=colors.k
    if(ink)paths[ink]=(paths[ink]||'')+'M'+(x+1)+' '+(y+1)+'h1v1h-1z'
  }
  return 'viewBox="0 0 '+(width+2)+' '+(grid.length+2)+'" shape-rendering="crispEdges" aria-hidden="true">'+Object.entries(paths).map(([color,d])=>'<path fill="'+color+'" d="'+d+'"/>').join('')
}
function fishSprite(id,size){
  if(!fishPaths.has(id))fishPaths.set(id,compileFish(fishTiles[id]||fishTiles.minnow))
  return '<svg width="'+size+'" height="'+size+'" '+fishPaths.get(id)+'</svg>'
}


// ui/petArt.js


// Small silhouettes on a transparent grid. compileTile adds the outline once.
const petTiles={
mining:`......b.....b......
.....bob...bob.....
.b...bypbbbbpyb...b.
.bb..bybbbbbbyb..bb.
.boobbbbbbbbbbbboob.
.byoobbwkbbkwbbooyb.
byyopbbkkppkkbbpoyyb
byoppbbbwkkwbbbppoyb
boppppbbwbbwbbppppob
bp..ppgbddddbgpp..pb
b....p.bgyygb.p....b
.......bgyygb.......
........boob........
........o..o........`,
fishing:`...p........p.....
p..pp......pp..p..
.pp.rrttttrr.pp...
..rrtaaaaaarrr....
ppptawaaaawatppp..
..rtakkaaakkat....
prrtaakaaakatrrp..
..papwwkkwwpap..t.
....twttttwt...ta.
.....taaaat...taat
...ptawwwwatttaat.
..pp.twaaawaaatt..
.....ttttttttt....
....pp....pp......`,
herbalism:`...........g...gg.
...gg.....glg.glg.
..glg.....glgglg..
..glg......gggg...
...glg...g.g......
...glg..glg.......
...gfg..gfg.......
...gffggffg.......
..gffwwwwffg......
.gffwkwwkwffg.....
.gfwwkwwkwwfg..ww.
.gwwppkkppwwg.www.
..ggwwwwwwggggww..
..gllgllgllgfg....
...ggwwwwggfg.....
...wwg..gwwg......`,
woodcutting:`..d..........d..
..bdd......ddb..
..bodddbbdddob..
..byyoddddoyyb..
..dowwwddwwwod..
.bowykwwwwkywob.
.bowkkwyywkkwob.
.bowwwyooywwwob.
.bdooyyyyyyoodb.
.bbdofwffwfodbb.
.dbddffffffddbd.
..dbdfwoffwdbd..
...ddffffffdd...
.....oo..oo.....`,
wayfinding:`.o........o.......
.oy......yo.......
.oyyooooyyo.......
.owoooooowo.......
.owoyyyyowo...www.
.oyyoyyoyyo..wwww.
oywkoyyokwyo.wwfo.
.wwkwwwwkww..ffoo.
..wwwwkwww..ffooo.
...oowwwooo.oooo..
...orrrroooooop...
...oygywoooopp....
...owwwoooooo.....
...pwp..pwp.......
...ww...ww........`
}
const petPaths=new Map()
function petSprite(id,size){
  if(!Object.hasOwn(petTiles,id))return ''
  if(!petPaths.has(id))petPaths.set(id,compileTile(petTiles[id],{
    b:'#554272',o:'#ef753e',y:'#ffbe4a',w:'#fff4d5',p:'#fa88a0',r:'#bd4059',
    d:'#452b3c',a:'#72ecde',t:'#3180a5',g:'#458762',l:'#a8d85a',f:'#dbac70',v:'#fff'
  }))
  return '<svg width="'+size+'" height="'+size+'" '+petPaths.get(id)+'</svg>'
}


// ui/timberArt.js


// Small silhouettes in the same pixel grid as the fish and tool sprites.
const treeTiles={
  ash:'....llm/...llmmms/...lmmsss/.llmmsmsllm/llmmssslmmms/lmmmsbmmssms/.sss.bbs.ss/...b.bt.b/....bbtb/.....bt/.....bt/....bbtb',
  juniper:'......l/.....llm/..l..lmm/...lmmsms/..llmmsms.l/.llmsbssllm/lmmmsbtmmsm/.ss.bbtsms/..b..tb.b/...bbtbb/....tb/...btb/..bbbbb',
  oak:'....llllm/..lllmmlmmm/.lmmmsmmssms/.llmssllmmmmm/llmmmlmmmmsmms/lmmsmmsssmmsss/.sssssbsss.ss/...b.btt.b/....bbttb/.....btt/.....btt/...bbtttbb',
  birch:'...lm/...llm/..llmm..l/..lmmss.lm/.lmmms.llm/.lmmsm.lmms/..swss.mms/..bwb..ws/...wb.wb/...bw.w/....wb/....wb/...wwbb',
  pine:'.....w/....wwl/...wwllm/....lmm/...wwllm/..wwllmmm/....lms/...wwllm/..wwllmmm/.wwllmmmms/...lmmsm/..wllmmmms/.wllmmmmsss/.....bt/.....bt',
  cedar:'....llm/...llmmm/..llmmsss/....mbt/..llllmmm/.llmmmmsms/llllmmsssss/....bbt/...lllmmm/.lllmmmmmms/llmmmssmmsss/.ssssbts.ss/.....bt/....bbtb',
  willow:'....llmmm/...llmmmlmm/.lllmmmlmmms/llmmlmsmmsmms/lmmlmsmmsmmsm/lmslmbtsmlmsm/lm.mlbt.mlm.m/l..m.bt..lm.m/..m..bt...m./....btb.b/....btbb/.....bt/....bbtb',
  cypress:'....l/....ll/...llm/...llm/..llmms/..lmmms/..lmlms/.llmlmms/.lmmmsms/.lmmsmss/..ssbss/....bt/...bbtb/..bbttbb',
  yew:'...lll/..llmlms/.llmmmms..lm/..smss...lmmms/...bbt..lmmsss/.llmlt..sss/lmmmmbt..b/.smssbtbb/...bbbt/....btb/.....bt/....bbtb',
  moon:'...wlm..wlm/..llwlmllmmm/.wllmmmmwlmms/llmwmmsmmmsllm/.mmssmwllmmmms/..sbsslmmsmss/...bbtbs..b.w/.w..bbtbbb/......bt/..w..btb..w/.....bt/....bbtb',
  star:'......w/..w..wlw/....wlmlw/..ll.mms.ll/..wllmbmlmw/...wmsbsmw/..w..bt..w/.llmlbtlllm/.wmmmbtmmms/...ssbtss/.....bt.w/.....bt/....bbtb',
  ember:'......l/..l..ll....l/..ll.ml.l.ll/.lml.mmlm.ml/.lmmmbms.mm/..smbbtbbs/.b..bbtbb..b/..bb.btb.bb/...bbbtbb/.....bt/....btb/...bbttb',
  wyrm:'..l...w...l/..ml.llm.lm/.mlmllllmlmm/..lmmwwmmms/lllmmwwmmlllm/.mmsmwmsmmms/..ssbbtbsss/..b..btb..b/...bbttbbb/...b.btlb.b/....bbtt/....bttb/...bbttbb/..bb.btb.b'
}
const timberTiles={
  axe:'...gg..t/..wwwggtb/.wwwgggtbb/wwgggddtgg/wggdd.tb.g/ggd..tb/d...tb/...tb/..tb/.tb/gb',
  saw:'........tttt/.......tbbbt/......wwt.bt/.....wwggttt/....wwggg/...wwggg/..wwgg.g/.wwgg./wwg.g/wg',
  log:'.......tttb/.....tttttbb/...ttbbtttbb/.ttttttbbbbb/ttwwttbbbbbd/twbbwtbbbd/twtbwtbd/twbbwtb/.ttttb',
  board:'.......tttt/.....ttttbb/...ttttbbbd/.ttttbbbd/tttbbbd.ttt/bbbbd.tttbb/.dd.tttbbbd/..tttbbbd/.ttbbbd/.bbbd',
  staff:'........gg/.......gwlm/......glwmm/......gmmsg/.......gmg/......tgg/.....tb.g/....tb/..ggb/..gb/.tb/tb',
  guard:'....ggg/.gggwtwggg/ggtbtttbtgg/gtbbtgtbbtg/gtbtgwgtbtg/gtbtglgtbtg/.gtbtgtbtg/.ggbtttbgg/..ggbtbgg/...ggtgg/....ggg'
}
const timberSprites=new Map()
function timberSprite(id,size){
  if(!timberSprites.has(id)){
    const [type,key]=id.split('_'),wood=globalThis.IthraData.timber[key||'ash']
    const shade=(hex,k)=>'#'+hex.match(/../g).map(c=>Math.round(parseInt(c,16)*k).toString(16).padStart(2,'0')).join('')
    const palette={l:'#'+wood.leaf,m:shade(wood.leaf,.73),s:shade(wood.leaf,.46),t:'#'+wood.bark,b:shade(wood.bark,.62),d:'#402b33',w:'#ffedbe',g:'#d9a14e'}
    if(['axe','saw'].includes(type)){palette.w='#e4faff';palette.g='#809db7'}
    const pixels=type==='tree'?treeTiles[key]:timberTiles[type]
    timberSprites.set(id,compileTile(pixels.replaceAll('/','\n'),palette))
  }
  return `<svg width="${size}" height="${size}" ${timberSprites.get(id)}</svg>`
}


// ui/bowArt.js


// Bows on a shared 16-pixel grid. Each half is mirrored across the grip, so both limbs match.
// l light, m body, d shade, t trim, h trim light, g grip, s string.
const bowTail=['..s...ddmmhh','...s....dgg','....s','.....s','......s']
const bowHalves={
  short:['','..lllll','.tmmmmlll','.s.ddmmmll',...bowTail],
  long:['.t','.tllll','.smmmlll','.s...dmmll','..s....dmmhh','...s....dgg','....s','.....s','......s'],
  graft:['.t..t','.tllll.t','.smmhhll','.s...hmmll.t','..s....dmmhh','...s....dgg','....s','.....s','......s'],
  recurve:['..tt','.lm','.smlllll','.s.dmmmmll',...bowTail],
  thorn:['..t..t','..lllll.t','.tmmmmlll.t','.s.ddmmmlll',...bowTail],
  wing:['.tt.l..l','.tlllll.l','.smmmmlll','.s.d.dmmml',...bowTail]
}
const crossbowTile=[
  '................','...tllll....ww..','...smmmmll.www..','....s...mmaaw...','.....s...aam....','......s.aabmm...',
  '.......aab..ml..','......aabs..ml..','.....aab..s.ml..','....aab....sml..','...ggb......st..','..aagg..........',
  '.aab.g..........','.ab.............','................','................']

// Shape, body, trim and gem. Nocked bows also carry an arrow and a few bright motes.
const bowDesigns={
  bow:['short','#a8683a','#6e4630'],
  longbow:['thorn','#8d8fa8','#e8b84a','#c991ff'],
  starbow:['wing','#3f9a72','#e8d28a','#8fe8ff'],
  nightfall:['wing','#5a4aa8','#ffb040','#ff8f3a',true],
  highwaybow:['recurve','#6d3f4f','#f0c050','#ffd76a'],
  elmguard:['short','#9a7440','#4f9c58'],
  watchBow:['recurve','#5c6c9c','#e0b050','#ffe070'],
  bellBow:['long','#a87038','#f0d490','#ffe8a8'],
  snowBow:['thorn','#8ca8c4','#e4f0f8','#a0ecff'],
  hearthBow:['wing','#a04850','#f0b850','#ff9a3c'],
  highbow:['long','#5f86c0','#e8d28a'],
  thornshot:['thorn','#7c8a3c','#d8e0a0'],
  reedBow:['recurve','#2c9c94','#e6cf86','#8dffe9'],
  bow_ash:['short','#dcc09a','#8a5a38'],
  bow_oak:['recurve','#8a5428','#d8a050'],
  bow_pine:['long','#b8663c','#d6f0ff'],
  bow_willow:['long','#8fae6a','#e0d090'],
  bow_yew:['recurve','#7a5cb8','#c9b0ff'],
  bow_star:['wing','#7f88e8','#ffe698'],
  bow_wyrm:['thorn','#b83c48','#f0b040'],
  oarEaterBow:['recurve','#3c86a8','#e9dcb0','#7df0ff'],
  skyBinderBow:['wing','#a8bdd0','#e8b84a','#9fd8ff'],
  bellShadeBow:['long','#6a5a8c','#d9b45a','#c991ff'],
  paleHartBow:['thorn','#cfe4ee','#8fc4e8','#7fdcff'],
  orchardKingBow:['thorn','#6b8a3a','#c4643c','#ff7a5a'],
  brassWardenBow:['recurve','#8a4638','#f0b040','#ff7a30'],
  lastRegentBow:['wing','#e0b050','#fff0b8','#ff9a4a'],
  bearBow:['short','#d08a34','#6a4326'],
  shamanBow:['recurve','#5b78b8','#ffe06a'],
  spellbladeBow:['wing','#b05a90','#6a3f78'],
  drakeCrossbow:['crossbow','#b8443c','#f0b040'],
  koboldCrossbow:['crossbow','#c09048','#8a5a38'],
  witchCrossbow:['crossbow','#5a9a5a','#9be07a'],
  lichCrossbow:['crossbow','#8fb8d8','#c8f0ff'],
  vault_ranger:['long','#3fb8b0','#ffd27a','#67eddf',true],
  cellar_ranger:['graft','#94603c','#8cc850','#ffc24c',true],
  court_ranger:['wing','#7a70d8','#ffe698','#ffd35a',true],
  legend_ranger:['thorn','#2fbf96','#f6e7b0','#5dfad8',true]
}
// Crafted bows keep one silhouette. Better quality brings richer trim, then a gem.
for(const [family,shape,body] of [['barbBow','thorn','#7f8794'],['silverBow','long','#9ec7dc'],['skybow','wing','#4a9ee8']])
  ['#7a4b32','#4f9c58','#4d8fd6','#e8b84a'].forEach((trim,i)=>{bowDesigns[family+(i+1)]=[shape,body,trim,i===3?'#c991ff':undefined]})

function bowGrid(shape,gem,nocked){
  const grid=Array.from({length:16},()=>Array(16).fill('.'))
  const dot=(ink,...spots)=>{for(const [x,y] of spots)grid[y][x]=ink}
  bowHalves[shape].forEach((row,y)=>[...row].forEach((ink,x)=>{
    if(ink==='.')return
    grid[y][x]=ink
    grid[15-x][15-y]={l:'m',m:'d',h:'g'}[ink]||ink
  }))
  if(nocked){
    for(let x=4;x<13;x++)grid[15-x][x]='a'
    dot('.',[4,12])
    dot('a',[4,11],[3,12])
    dot('w',[13,1],[14,1],[12,2],[13,2],[14,2],[13,3])
    dot('e',[2,12],[1,13],[2,13],[3,13],[2,14],[7,0],[15,8])
    dot('w',[13,5])
  }
  if(gem){dot('e',[10,4],[10,5],[11,5]);dot('w',[11,4])}
  return grid.map(row=>row.join(''))
}
function blendInk(a,b,k){
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
}
const bowSprites=new Map()
function hasBowArt(id){return Object.hasOwn(bowDesigns,id)}
function bowSprite(id,size){
  if(!hasBowArt(id))id='bow'
  if(!bowSprites.has(id)){
    const [shape,body,trim,gem,nocked]=bowDesigns[id],crossbow=shape==='crossbow'
    const grid=crossbow?crossbowTile:bowGrid(shape,gem,nocked)
    bowSprites.set(id,compileTile(grid.join('\n'),{k:'#07060c',l:blendInk(body,'#fff2c8',.38),m:body,d:blendInk(blendInk(body,'#000000',.45),'#2a1840',.2),
      t:trim,g:trim,h:blendInk(trim,'#ffffff',.5),s:'#cfc7b4',a:crossbow?'#d8c090':'#c98d4e',b:'#6e4630',w:'#f4fbff',e:gem||trim}))
  }
  return `<svg width="${size}" height="${size}" ${bowSprites.get(id)}</svg>`
}


// ui/relicArt.js



// Cloaks and trinkets on the same 16-pixel grid as the bows, one design per item ID.
// A leading | mirrors the left half in shade. A leading + mirrors one quarter evenly.
// l m d x body from light to dark, h t u trim, w white, c e f gem, r cord or wood.
const cloakTiles={
  cape:'|.....tt./....lltt/...llmhc/..lllmdt/..llmmdf/..llmdmf/..llmdff/.lllmdff/.llmmdff/.llmdmff/.llmdmff/lllmdfff/llmmdfff/llmdmfff/ttttt.ff',
  fur:'|...l.ll./..llwlll/.llwlllh/.wlllmlc/.lmlmmdt/..mmmdxx/..mmdmxx/..mmdmxx/.mmmdxxx/.mmdmxxx/.mmdmxxx/mmmdmxxx/mmdmmxxx/mlmdm.xx/l.l.l..x',
  hood:'|......ll/.....lmm/....llxx/....lmxx/....lmxx/....llmx/...tthtc/...llmdm/..lllmdm/..llmmdm/..llmdmm/.lllmdmm/.llmmdmd/.llmdmmd/.ttttttt',
  rag:'|......ll/.....lmm/....llxx/....lmxx/....lmxx/....llmx/...llmmm/...llmdm/..lllmdm/..llmmdm/..llmdmm/.lllmdmm/.l.mmd.d/.l.m.d.d/...m....',
  noble:'|...hh.../..hhth.t/..thhtth/.lttttuc/.lllmmdt/..llmdff/..llmdff/..llmdff/.lllmdff/.llmmdef/.llmdmff/.llmdfff/lllmdffe/llmdmfff/hthtt.ff',
  scale:'|.....tt./....llht/...lmltc/..lmllmt/..mllmdf/..llmlff/..lmllff/.lmllmff/.mllmlff/.llmllff/.lmllmff/lmllmfff/mllmlfff/.dm.dfff/......ff'
}
const relicEmblems={
  bell:'..h.../.htu../.htu../htttu./..e...',
  flake:'c.c.c./.ccc../cc.cc./.ccc../c.c.c.',
  flame:'..e.../.ee.../.ece../eecce./.ece..',
  leaf:'...cc./.ccee./.cece./.ceee./c.....',
  peak:'..c.../.ccc../.cee../ceeee./e.e.ee',
  reeds:'c...c./c.e.c./.ce.e./.e.e../.eee..',
  scarab:'e.e.e./.ccc../.cee../.cee../e...e.',
  star:'..c.../..c.../cceec./..e.../.e.e..',
  stars:'c....c/..w.../....c./.c..../...w..',
  sun:'c.c.c./.eee../cewec./.eee../c.c.c.',
  lark:'....cc/c..ccw/cccccc/.cccc./...c..',
  wave:'..cc../.c..e./.c..../ee..ce/..ee..'
}
// Cut, cloth, trim, gem and the emblem stitched on hooded backs.
const cloakDesigns={
  cloak:['fur','#7e8894','#c9a050'],
  veil:['hood','#4a4698','#e8d28a','#d8dcff','stars'],
  furwrap:['fur','#9a6c44','#7a4b32'],
  marshhide:['scale','#5c7c46','#a88a4c','#8a7440'],
  shroud:['rag','#6c7686','#8a929c'],
  rimecloak:['noble','#5a94c8','#e6f5ff','#8fd8ff'],
  starveil:['hood','#6c3f9c','#ffd76a','#ffe9a0','star'],
  fox0:['fur','#c8622c','#e8c890'],
  bear0:['cape','#7c5236','#b88a58','#5a3a2c'],
  scorpion0:['rag','#c89a5c','#8a5a38','#7a3c24','scarab'],
  drake0:['scale','#b04a3c','#e8b84a','#4a5a9c'],
  choirCloak:['noble','#8c3848','#e8c060','#5a3a9c'],
  heroic_hollowdeep_back:['rag','#5a4a48','#ff8a3c','#ff7a30','flame'],
  heroic_belfry_back:['hood','#2f7c74','#d8c070','#b8e08a','reeds'],
  heroic_moonfall_back:['noble','#3c4c94','#c8d4f0','#a05ac8'],
  heroic_bellvault_back:['hood','#38505c','#ffc16d','#67eddf','bell'],
  heroic_cellar_back:['hood','#4c7c48','#e0a040','#ffb84c','leaf'],
  siege1_back:['cape','#56637c','#b89c60','#6cd8e8'],
  siege2_back:['hood','#7c4058','#d8b868','#6cd8e8','lark'],
  siege3_back:['noble','#3c4c70','#d8b868','#6cd8e8'],
  heroic_court_back:['noble','#6a4a9c','#ffc070','#e0568a']
}
// Body, trim, gem, drawing and an optional mark.
const trinketDesigns={
  charm:['#4fae54','#d8e08a','#6fe3ff','..........ll/.......lllml/.....llllmml/....lllmtmm/...lllmtmmd/..lllmtmmd/..lllttmmd/..lltmmmd/..ltmmmdd/..tmddd/.tt/tt'],
  idol:['#d89a3c','#e8a83c','#ff5a3c','|......h/..h...t/...h.hh/....hhh/.h.hhtt/..hhkkt/...hhtt/....hku/..hhutt/.hhtttc/.ht.tce/.ht.ttc/..hhuuu/.hhtttt/.uuuuuu'],
  hagstone:['#7c8290','#c0a878','#8cff9c','|......r/.....rr/...lllr/..lllmm/.lllmme/.llmme./.llme../.llme../.lmmme./.lmmmme/..mmmmm/...dddd'],
  pyreheart:['#e8502c','#ffb83c','#6fe3ff','......l...../..l..ll..l../..ll.lml.ll./.lmlllmllml./.lmmhmmhmmm./llmhwhhwhmml/lmmhhwwhhmmm/.mmhhwwhhmm./.dmmhhhhmmd./..dmmhhmmd../...dmmmmd.../....dmmd..../.....dd.....'],
  bead:['#c0583c','#f0d080','#4fb8c8','rr........../.rr........./..rrlll...../...lllmm..../..lltttmmm../.lltteettmm./.llmttttmmd./.ttmmmmmttd./..uttttttu../...mmmddrr../....ddd..rr./..........rr'],
  purse:['#e8d8b0','#d89a34','#6fe3ff','|...tttt/.tthhhh/.thhhtt/thhttxx/thhtxll/thhtxlx/thhtlll/thhttxl/thhtxll/.thhhtt/.uthhhh/...uuuu'],
  totem:['#a06c3c','#4f9c78','#ffd76a','|l...ll/lllllm/llkwlm/lllllm/.lmttt/..llll/tttttt/.lkelm/.lllmm/.llkkk/.lllmm/..tttt/..uuuu'],
  cutpurse:['#d8d0c0','#a04ac0','#6fe3ff','.lllllm......./lkkllkkm....../lkkllkkm....../llllllmm....../lkkllkkm....../lkkllkkhhhhhh./.mmmmmhwwhhwwt/......hwwhhwwt/......hhhhhhtt/......hwwhhwwt/......hwwhhwwt/.......uuuuuu.'],
  ironjaw:['#e0d0ac','#d89a3c','#6fe3ff','..........ttt./.........thxxt/.........thxxt/t........lttt./tt......lllm../.ll.....llmm../.lll...lllm.../..llltllllmm.../..lllhtlmmm..../...lmhtmmm...../....mmmdd......'],
  eclipse:['#2c1c48','#ffa030','#6fe3ff','+......h/.h...tt/..t.thw/...thwx/..thwxx/.tthxxx/htwxxxx'],
  fallingStar:['#4a6cc0','#ffd34a','#6fa8ff','............ee/..........ece./.....h...ec..e/.....h..ec..e./....hhhec..e../hhhhwwhhhh..../.hhwwwwhht...../..hhwwhht....../..hhhhhht....../.hhht.hhtt...../.tt.....tt.....'],
  glassEye:['#dfe8ec','#e8902c','#ffd060','|t...ll./.tlllll/.llllll/.llhhhh/llhhtth/llhttuk/llhttkk/llhttkk/llhttuk/.lhhtth/.mlhhhh/.tmmmmm/t...dd.'],
  nightPrism:['#5a3cb0','#c0a8ff','#ffe9ff','......l...../.....lld..../.....lld..../....llldd.../....lllmd.../...llllmdd../...lcllmmd../..llllemmdd./..lllllmcmd./.llellllmmdd/.lllllllmmmd/llllllllmmmdd/.mmmmmmddddd'],
  relic_vale:['#5c8c4c','#b8863c','#7cc05c','|.....tt/....tt./....ttt/...hhtt/..hhttt/..hhttt/..hhttt/..heett/.heeeet/.uuuuuu/hhhtttt/......./......u'],
  relic_reach:['#d8502c','#ffb03c','#6fe3ff','....llll..../..lllllmm.../.llmm.mmmd../.lm.....mmd./.l......tttu./........mmd./.......lmmd./......ttttu./.....llmmd../....lllmmd../....ttttu.../.....mmd....'],
  relic_downs:['#c09030','#e8b84a','#6fe3ff','|....ttt/..tthhh/.thhhhh/.thhuuh/.hkkkhh/.hhkkht/.hhhhht/.hhhhht/..hhkkk/..uhhhh/...uttt/.....uu'],
  relic_pass:['#9aa6b4','#e0ac4c','#6fe3ff','.llll........./llllmm......../ll..mm......../ll..mm......../lmmmhht......./.mmmh.tt..w.../....tt..w...../.....t.w.t..../.....w..tt..../...w..hh.tlll./.......hhlllmm/........ll..mm/........ll..mm/........lmmmmm/.........mmmm.'],
  relic_fen:['#1c2c44','#a8794a','#5ab8ff','|.....rr/....r../...tttt/..uuuuu/...txxe/...txxe/...txec/...txec/...teec/...txee/..uuuuu/..ttttt'],
  relic_grove:['#7a6cd8','#e8d28a','#b8c8ff','+......c/......c/...e..c/....e.w/.....ew/..e.eww/ccccwww'],
  relic_keep:['#c03c3c','#e0c894','#6fe3ff','..hhhhhhhhh./.hhhhhhhhhht/.uuhhhhhhhht/...hhhhhhhh./...hrrrrrhh./...hhhhhhhh./...hrrrhhhh./...hhhhhhll./..hhhhhhlmml/.hhhhhhhlmmm/.uuuuuuu.dd.'],
  relic_shoal:['#c88a9c','#e8d28a','#d8c8e8','|...ll.l/.lllmll/llmllml/llmmlml/.lmmlml/..mmdmd/...xxww/..xxwww/ddxxwww/lmdxwww/.lmmdcc/..ddmmm'],
  relic_crag:['#2a2040','#ffe45a','#9a5ae0','....rrrr..../....uuuu..../....wxxw..../...wxxxxw.../..wxxxhxxw../.wxxxhhxxxw./.wxxhhhhxxw./.weeeehheew./.weeehheeef./.weeeheeeef./..weeeeeef../...wffffw...'],
  relic_nave:['#5cc8c8','#e8d28a','#6fe3ff','|..lll../.lwwll./lwwllll/lwlllmm/llllmmm/lllmmmd/.llmmdd/..lmmdd/...mmdd/....mdd/.....dd/......d'],
  relic_briarwild:['#6cb84c','#d09448','#6fe3ff','....ll..ll../...llmllmd../....lmmmd.../......md..../.....rrrr..../...rrrrrrrr../..rururururu./..hhhhtttttu./..hwhhttttuu./...hhhttttu../...hhhtttuu../....hhtuu.../......uu....'],
  relic_cinder:['#5c4c50','#e0ac4c','#ff8a2c','.....ll.mm../..ll.ll.md../.llllllmmdd./llllellmmmdd/lllleellmedd/llmmmecmeedd/.lmmeccemdd./.lmmmecmddd./..mmeemmdd../...memmdd.../....edd...../.....d......'],
  relic_zenith:['#2c2440','#e8b84a','#6fe3ff','|.tttttt/..uuuuu/...wxxx/...wxhh/...wxhh/....whh/.....wh/....wxh/...wxxh/...wxhh/...whhh/..uuuuu/.tttttt'],
  vaultChime:['#3fb8b0','#ffc16d','#6fe3ff','|.....tt/.....t./hhhhttt/uuuuuuu/.r..r../.ll.ll./.lm.lm./.lm.lm./.lm.lm./.ll.lm./....lm./....ll.'],
  heroic_hollowdeep_trinket:['#5c5074','#9c6c50','#ff8a2c','|..l..../..ll..l/...llll/..lllmm/..leelm/..lleem/..lllmm/...lkek/....lmm/..lllmm/.llmdme/.lm.dee/.ll.dme/...llmm/.tttttt'],
  heroic_belfry_trinket:['#5c8c7c','#7c9c8c','#8cf0d0','...tt......./..t..t....../..t..t....../...tt......./...hht....../....hht...../.....hht..../......hhelt./.....ehhttttu/.....hhhtettu/.....hhetttuu/......htttuu./.......uuu..'],
  heroic_moonfall_trinket:['#30386c','#d8c070','#6fb8ff','....tttttt../..tt..e..ctt/.t...e..cc.t/.t..e.eccc.t/t...eeccc...t/t..eewwce...t/t..ewwwe....t/t..ewwe.....t/.t..ee.....t./.tt.......tt./..uttttttu../....uuuu....'],
  heroic_bellvault_trinket:['#3c3450','#c8a050','#67eddf','|.....tt/....tt./....ttt/...lltt/..llmmm/..lmmme/..lmmec/..lmmme/.llmmme/.tttttt/lllmmmm/......./.....ce'],
  heroic_cellar_trinket:['#b06c34','#e0a040','#ffac34','|....lll/...lllc/..llccc/.llccxc/.lwwccx/.lwwwcx/.lcwwwx/.lccwwx/.lcwwcx/.mccccx/..mcccc/...mmcc/....mmm'],
  heroic_court_trinket:['#6a4a9c','#ffa030','#e87a3c','|......h/.h....h/..h..hh/....hhh/...hhhw/h..hhww/.hhhwww/..hhwww/lllllll/.mmmmmm/...ehhh/..mmmmm/....eee/...mmmm'],
  siege1_trinket:['#6c7690','#9c7c50','#6cd8e8','|....tt/...t../...t../..tttt/.tuuuu/.lexxx/.lexcc/.leccw/.lexcc/.lexxx/.tuuuu/..mmmm'],
  siege2_trinket:['#7c4058','#d8b868','#6cd8e8','|.....t/....tt/..tttt/.thhhh/thhhhh/.leexx/.lexcc/.lxccw/.lxcww/.lxccw/.lexcc/thhhhh/..mmmm'],
  siege3_trinket:['#3c4c70','#e0c070','#6cd8e8','|......h/.....hh/t...hhh/tt.thhh/.tthxxx/..thxec/..thxcw/..thxww/..thxcw/.tthxec/tt.thhh/t..uuuu/...uu..'],
  relic_rime:['#1c4c80','#d8ecf8','#4aa8f0','|......c/.e...cc/..e.ttt/..ettxx/..ttxxx/.etxxxx/cctxxxx/cctxxxx/.etxxxx/..ttxxx/..ettxx/..e.ttt/.e...cc/......c','.....w/....ww/..www./..eee./.ee.../.e....']
}
// Each regional march has a badge, compass and reliquary in its own colors.
const relicRegions=[
  ['shoal','#3c86a8','#d8c890','#7df0ff','wave'],
  ['crag','#6f8a86','#cc7a48','#a8f0c8','peak'],
  ['nave','#6a5a8c','#c8a050','#d09cff','bell'],
  ['rime','#5a94c0','#d0e4f0','#b8f0ff','flake'],
  ['briarwild','#5c8038','#b88848','#c8f07a','leaf'],
  ['cinder','#8a3c30','#e8983c','#ff9a3c','flame'],
  ['zenith','#c08a34','#fff0b0','#ffe48a','sun']
]
const relicBadge='|...tttt/..tlllm/.tllmmm/tllmmmm/tlmmmmm/tlmmmmm/tlmmmmm/tlmmmmd/tllmmdd/.tlmddd/..tlddd/...tldd/....utt/......u'
const relicCompass='|......t/.....t./....uttt/..tthhhh/.thhxxxx/.thxxxxx/thxxxxxx/thxxxxxx/thxxxxxx/thxxxxxx/.thxxxxx/.thhxxxx/..uthhhh/....uuuu'
const relicShrine='|......hh/.h...hhc/.hh.hhte/..hhhttt/...thhhh/..thxxxx/.hthxxxx/hhhxxxxx/.hhxxxxx/..hxxxxx/..thxxxx/.hhtxxxx/hhttuuuu/.uuuuttt'
const relicNeedle='.....w/....ww/..www./..eee./.ee.../.e....'

const relicDesigns=new Map()
for(const [id,[cut,cloth,trim,gem,emblem]] of Object.entries(cloakDesigns))relicDesigns.set(id,[cloakTiles[cut],relicInk(cloth,trim,gem),relicEmblems[emblem],9])
for(const [id,[body,trim,gem,tile,mark]] of Object.entries(trinketDesigns))relicDesigns.set(id,[tile,relicInk(body,trim,gem),mark,5])
for(const [id,body,trim,gem,emblem] of relicRegions){
  relicDesigns.set(id+'Token',[relicBadge,relicInk(body,trim,gem),relicEmblems[emblem],4])
  relicDesigns.set(id+'Charm',[relicCompass,{...relicInk(body,trim,gem),x:relicShade(body,.6)},relicNeedle,6])
  relicDesigns.set(id+'Crown',[relicShrine,relicInk(body,blendInk(trim,'#f0b440',.55),gem),relicEmblems[emblem],7])
}
function relicShade(color,k){return blendInk(blendInk(color,'#000000',k),'#2a1840',.2)}
function relicInk(body,trim='#e0ac4c',gem='#6fe3ff'){
  return {k:'#07060c',l:blendInk(body,'#fff2c8',.38),m:body,d:relicShade(body,.38),x:relicShade(body,.62),h:blendInk(trim,'#ffffff',.5),t:trim,u:relicShade(trim,.42),
    w:'#f8fcff',c:blendInk(gem,'#ffffff',.55),e:gem,f:relicShade(gem,.42),r:'#8a5a38'}
}
function relicGrid(tile,mark,top){
  const shaded={l:'m',m:'d',d:'x',h:'t',t:'u',c:'e',e:'f'}
  let rows=tile.replace(/^[|+]/,'').split('/')
  if(tile[0]==='|')rows=rows.map(row=>row+[...row].reverse().map(ink=>shaded[ink]||ink).join(''))
  if(tile[0]==='+'){
    rows=rows.map(row=>row+[...row].reverse().join(''))
    rows=[...rows,...rows.slice().reverse()]
  }
  const left=16-Math.max(...rows.map(row=>row.length))>>1,up=16-rows.length>>1
  const grid=Array.from({length:16},()=>Array(16).fill('.'))
  const stamp=(lines,x0,y0)=>lines.forEach((row,y)=>[...row].forEach((ink,x)=>{if(ink!=='.')grid[y+y0][x+x0]=ink}))
  stamp(rows,left,up)
  if(mark)stamp(mark.split('/'),5,top)
  return grid.map(row=>row.join('')).join('\n')
}
const relicSprites=new Map()
function hasRelicArt(id){return relicDesigns.has(id)}
function relicSprite(id,size){
  if(!relicSprites.has(id)){
    const [tile,ink,mark,top]=relicDesigns.get(id)
    relicSprites.set(id,compileTile(relicGrid(tile,mark,top),ink))
  }
  return `<svg width="${size}" height="${size}" ${relicSprites.get(id)}</svg>`
}


// ui/jewelArt.js



// Rings and necklaces on the shared 16-pixel grid. The left half of a band or chain is mirrored in shade.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, w white, r cord.
const jewelBands={
  plain:'......../......../......../......../.....hhh/...hhttt/..hht.../..ht..../.hht..../.ht...../.ht...../.hht..../..ht..../..hht.../...hhttt/.....ttt',
  wide:'......../......../......../......../....hhhh/..hhhttt/.hhhtt../.hhtt.../hhtt..../hhtt..../hhtt..../hhtt..../.hhtt.../.hhhtt../..hhtttt/....tttt',
  twist:'......../......../......../......../.....hhm/...hhmmh/..hmm.../..mh..../.mhh..../.hm...../.mh...../.hhm..../..mh..../..hmm.../...mhhmm/.....mmh',
  studded:'......../......../......../......../.....hhh/..mhhttt/..hht.../.mht..../.hht..../mht...../.ht...../.hht..../.mht..../..hht.../..mhhttt/....mttt',
  fineChain:'ht....../.t....../.ht...../..t...../..ht..../...ht.../....hh../.....hh.',
  heavyChain:'hh....../hut...../.hh...../.tuh..../..hhh.../...tuh../....hhh./.....tuh',
  cord:'rr....../.r....../.rr...../..rr..../...r..../...rr.../....rr../.....rrr',
  thin:'......../......../......../......../......hh/....hhtt/...ht.../..ht..../..h...../.ht...../.ht...../..h...../..ht..../...ht.../....hhtt/......tt'
}
const jewelTops={
  cab:'..cccc../.cwceee./.cceeef./.ceeeef./.eeeeff./..ffff..',
  emerald:'.cccccc./ccwceeef/cceeeeef/ceeeeeff/.ffffff.',
  nightmoon:'c..ww..e/cw.ww.ef/cce..eef/.cceeef./..ceef..',
  sigmoon:'..cccc../.cce..../.ce...../.ce..w../.cee..../..eeee..',
  nugget:'...ll..../..lwlmm../.lllmlmd./.lmlmmmd./..mmmdd..',
  leaves:'.l....l./.ll..mm./.lmllmd./..lmmd../...md...',
  wolf:'.l.ll.m./.l.ll.m./l......m/..lmmd../.lmmmmd./.lmmmmd.',
  bear:'.ll..mm./.lllmmm./llkllkmd/lllllmmd/.llkkmd./..lmmd..',
  guild:'.hhhhhh./hmeeeemu/hmmeemmu/hmmeemmu/hmeeeemu/.tuuuuu.',
  leafsig:'.hhhhhh./hmmmecmu/hmmeecmu/hmeeemmu/hmemmmmu/.tuuuuu.',
  amber:'..cccc../.cweeef./ccekeeef/ceekkeff/.eekeff./..ffff..',
  scale:'...lm.../..llmm../.lltumd./.ltllud./..lltd../...ld...',
  tusks:'.hhhhhh./hcmmmmcu/hcemmecu/hmcemcmu/hmmmmmmu/.tuuuuu.',
  bell:'...cc.../..ceee../..ceef../..ceef../.cceeff./...cc...',
  planet:'...ccc..../..cceee.../h.ceeeef.h/thhhhttttu/..eeeff.../...fff....',
  bead:'...cc.../..cwee../..ceef../...ff...',
  apple:'....mm../...lm.../.ceeeee./.cweeef./.ceeeef./..eeff..',
  embers:'..e...e../.eee.eee./.ece.ece./.ewe.ewe./ttttttttt',
  comb:'..cce.cce../..eef.eef../.........../cce.cce.cce/eef.eef.eef',
  link:'.llll...../ll..mccc../lm..mc.ee./.mmmmc..ef/....eefff.',
  ember:'....e.../..e.ee../..eece../.eeccee./.eewwce./..ecce..',
  knot:'.hh..mm./hhhhmmmm/.mmhhm../..mmhhh./mmmm.hhh/.mm...h.',
  wings:'ll......mm/llll..mmmm/.lllccmmm./..llceemm./...lffm...',
  ice:'c..cc..e/cc.ce.ee/.ccceee./.cwceef./..ceef..',
  leaf:'....llm./..lllmm./..lltmmd/..ltmmd./...tdd..',
  sunrise:'...cc.../c.cwwe.e/.cwwwwe./.cwwwwe./hhhttttu',
  wick:'..hhtt../..cwee../.cwxxef./.cexxef./.cceeff./..eeff..',
  whistle:'...hh.../hhhhhhu./hlwwmmmu/hllmxxmu/.uuhmmmu/...hmmu./....uu..',
  medal:'.ll..mm./.ll..mm./..hhtt../.hxxxxt./hxxwexxt/hxxeexxt/.hxxxxt./..uuuu..',
  lark:'.....hh./h...hhwe/hhhhhht./.hhhtt../..htt.../...u....',
  trio:'...cc.../..cwee../.cceeff./cwe.f.cwe/ceee.ceef/.ff...ff.',
  note:'.hhhhhh./hmmceemu/hmmcmemu/hmcemmmu/hmeemmmu/.tuuuuu.',
  flame:'.hhhhhh./hmmemmmu/hmmeeemu/hmeccemu/hmecwemu/.tuuuuu.',
  wave:'...cccc./.ccceeee/.cce...e/cceee.../cceeeeef/.eeeeff.',
  eclipse:'..cccc../.cxxxxe./cxxxxxxe/cxxxxxxe/.cxxxxe./..eeee..',
  vow:'.h.hh.t./.hhhttt./.cc.ee../ccwceef./.cceef../..eef...',
  equinox:'..hhtt../.hwwxxt./hwwcfxxt/hwwcfxxt/.hwwxxt./..hhtt..',
  kiln:'.ll..mm./llcmmcmd/lleeeemd/.lmeemd./..lemd../...md...',
  fang:'..hhtu../..tttu../..wwll../..wllm../..wllm../...wlm../...llm../....lm../....m...',
  wingem:'l......m/ll.tt.mm/lllccmmd/.llceemd/..ceef../...ef...',
  ashlink:'..llmm../.lm..md./.lm..md./.lm..md./..mmdd../..ecce../...ef...',
  icefang:'hhhttttu/.cc..ce./.cw..ce./.ce..ee./..e..e../..e..f..',
  seedpod:'...hh.../..httu../.mccced./.mccwed./mcceceed/mcehheed/mcehteed/.meheed./..mddd..',
  locket:'.ll..mm./lllhmmmd/llceemmd/lmceemmd/.lmemmd./..lmmd../...md...',
  shard:'...hu.../..cce.../..cwee../.ccwee../.cceeef./..ceef../..cef.../...ef.../...f....',
  kite:'...lm.../..llmm../.lllmmm./hhhttuuu/.lllmmd./..llmd../...ld.../...e..../....e...',
  umbra:'.hh..tt./hxxhtxxt/hxxxxxxt/hxxwexxt/.hxxxxt./..hxxt../...ht...',
  scarf:'................/.....llllll...../...llllllllmm.../..lllxxxxxxmmm../..llm......mmd../..lllm....mmmd../...llllllmmmd.../....tttttttt..../.....llmmm....../....lllmmmm...../....tttt.mmm..../....lllm..mmd.../....lllm..tttt../....llmm...mmd../....tttt...t.t../....t.t.........'
}
const pendantBands=['fineChain','heavyChain','cord']
// Band, top, trim, body and gem.
const jewelDesigns={
  fang:['cord','fang','#a88a5c','#e4d8bc','#ffffff'],
  skyward:['fineChain','wingem','#e0ac4c','#9cc4e8','#4aa8f0'],
  sash:['none','scarf','#e8c878','#b85040','#ffffff'],
  ashchain:['heavyChain','ashlink','#7c7880','#6c6470','#ff8a3c'],
  icefang:['fineChain','icefang','#b8c4d4','#9cc4e8','#7fd4ff'],
  seedheart:['cord','locket','#c8a050','#8c5a34','#7ccc50'],
  lensShard:['fineChain','shard','#e0ac4c','#8a8ac8','#c0a0ff'],
  outfit_crag:['cord','kite','#d8b050','#4a9a94','#f0785a'],
  firstSeed:['fineChain','seedpod','#a9cf58','#94603c','#ffac34'],
  heroic_cellar_ring:['twist','amber','#b07840','#8a4c24','#ffac34'],
  siege1_neck:['cord','wick','#9c7c50','#343c54','#6cd8e8'],
  siege2_neck:['fineChain','whistle','#d8b868','#c4a050','#6cd8e8'],
  siege3_neck:['heavyChain','medal','#d8b868','#7c4058','#6cd8e8'],
  fortyOne:['studded','lark','#e8b848','#6c5038','#ff8a3c'],
  umbraHeart:['heavyChain','umbra','#ffa030','#2c1c48','#ffd060'],
  moon:['plain','cab','#b8c4d4','#9cb0d0','#b8d0f0'],
  ruby:['plain','emerald','#c8784a','#8a3c30','#e0482c'],
  crescent:['wide','sigmoon','#b8c4d4','#3c3c78','#e8e4ff'],
  plainband:['plain','none','#c4ccd4','#8a929c','#ffffff'],
  nugget:['plain','nugget','#a88040','#e8b838','#ffffff'],
  vines:['twist','leaves','#a07840','#5ca848','#a0e070'],
  packring:['wide','wolf','#4c5268','#d4dce8','#ffd060'],
  lunarband:['plain','nightmoon','#8478c8','#4a4698','#ffe6a0'],
  signet:['wide','guild','#e0ac4c','#8c3040','#ffe6a0'],
  fox2:['plain','leafsig','#e0ac4c','#2c5c3c','#8cd868'],
  bear2:['wide','bear','#a07850','#8c5c38','#ffffff'],
  scorpion2:['twist','amber','#e0ac4c','#8a4c24','#f0982c'],
  drake2:['studded','scale','#e0ac4c','#e07830','#ffd060'],
  korrSeal:['wide','tusks','#6c7080','#7c2c30','#f0e4c8'],
  vesperRing:['plain','bell','#8c80b0','#6a5a8c','#e0b050'],
  orbitBand:['plain','planet','#b8c4d4','#6c78a8','#6c8cf0'],
  ring_vale:['twist','apple','#a87c4c','#5c9c44','#e04c3c'],
  ring_reach:['wide','embers','#b8603c','#8a3c28','#ffb040'],
  ring_downs:['plain','comb','#e8b040','#a87028','#ffd050'],
  ring_pass:['studded','link','#6c7688','#b4c0d0','#e8a840'],
  ring_fen:['twist','bead','#c8b078','#5c7c58','#5ab8ff'],
  ring_grove:['thin','planet','#d8c080','#7a6cd8','#d8d0ff'],
  ring_keep:['plain','ember','#6c7080','#5c4c50','#ff7a2c'],
  ring_shoal:['twist','knot','#d8c890','#3c86a8','#7df0ff'],
  ring_crag:['plain','wings','#cc7a48','#c8dce0','#a8f0c8'],
  ring_nave:['wide','note','#c8a050','#5a4a80','#e0b8ff'],
  ring_rime:['plain','ice','#a8c4d8','#5a94c0','#8fe0ff'],
  ring_briarwild:['twist','leaf','#b88848','#6ca840','#c8f07a'],
  ring_cinder:['wide','flame','#c8743c','#5c2420','#ff9a3c'],
  ring_zenith:['plain','sunrise','#f0c050','#c08a34','#ffd860'],
  outfit_nave:['plain','trio','#e0ac4c','#5a4a80','#b070f0'],
  heroic_hollowdeep_ring:['studded','kiln','#8c7470','#5c4c50','#ff8a2c'],
  heroic_belfry_ring:['twist','wave','#8cb0a8','#2f7c74','#4cd0c0'],
  heroic_moonfall_ring:['wide','eclipse','#8088b8','#30386c','#ffc860'],
  heroic_bellvault_ring:['wide','vow','#e0ac4c','#38505c','#40d8c8'],
  heroic_court_ring:['studded','equinox','#e8b860','#6a4a9c','#ffb45a']
}
function jewelGrid(band,top){
  const shaded={l:'m',m:'d',h:'t',t:'u'}
  const grid=Array.from({length:16},()=>Array(16).fill('.'))
  if(jewelBands[band])jewelBands[band].split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{
    grid[y][x]=ink
    grid[y][15-x]=shaded[ink]||ink
  }))
  if(!jewelTops[top])return grid.map(row=>row.join('')).join('\n')
  const rows=jewelTops[top].split('/'),pendant=pendantBands.includes(band)
  const left=16-Math.max(...rows.map(row=>row.length))>>1
  rows.forEach((row,y)=>{
    const ink=[...row],start=ink.findIndex(v=>v!=='.'),end=ink.findLastIndex(v=>v!=='.')
    // A ring top hides the band behind it, including through its gaps.
    ink.forEach((v,x)=>{if(v!=='.'||!pendant&&x>start&&x<end&&start>=0)grid[y+(pendant?7:0)][x+left]=v})
  })
  return grid.map(row=>row.join('')).join('\n')
}
const jewelSprites=new Map()
function hasJewelArt(id){return Object.hasOwn(jewelDesigns,id)}
function jewelSprite(id,size){
  if(!jewelSprites.has(id)){
    const [band,top,trim,body,gem]=jewelDesigns[id]
    jewelSprites.set(id,compileTile(jewelGrid(band,top),relicInk(body,trim,gem)))
  }
  return `<svg width="${size}" height="${size}" ${jewelSprites.get(id)}</svg>`
}


// ui/armoryArt.js




// Weapons are drawn flat with the hilt on the left, then turned onto the diagonal.
// Each row is half a step across the blade. The row holding the grip is the center line.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, w edge, r grip.
const armTiles={
  short:'.....h/.....h/.....hllllll/.r...tlllllll/ttrrrtwwwwwwww/.r...tmmmmmmm/.....ummmmmm/.....u/.....u',
  watch:'....h/....h/....hlllllll/.r..tllllllll/trrrcwwwwwwwwww/.r..tmmmmmmmm/....ummmmmmm/....u/....u',
  bell:'...hh/....h......l/....hlllllll/.r..tllllllll/trrretwewewewww/.r..tmmmmmmmm/....ummmmmmm/....u......m/...uu',
  snow:'..h.h/...hh.lllll/....hllllllll/.r..tlwwwwwlll/trrrcwxxxxxxwww/.r..tmwwwwwmmm/....ummmmmmmm/...uu.mmmmm/..u.u',
  hearth:'....h..c..c/....hllclccl/.r..tlllccllll/trrretwccwccwwww/.r..tmmmccmmmm/....ummcmccm/....u..c..c',
  dagger:'......h/......h/......hllll/..r...tlllllll/.ttrrrtwwwwwww/..r...tmmmmmm/......ummm/......u/......u',
  dirk:'.....h/......h/..r...tllllllll/.htrrrtwwwwwwwww/..r...tmmmmmmmm/......u/.....u',
  great:'...hh/....h/....h.lllllll/....hlllllllll/.r..tlllllllllll/trrrtwwwwwwwwwww/.r..tmmmmmmmmmm/....ummmmmmmmm/....u.mmmmmmm/....u/...uu',
  thorny:'.....h....l/......h..l...l/......hllllll/..r...tllllllll/.ttrrrtwwwwwwwww/..r...tmmmmmmm/......ummmmm/......u...m..m/.....u.....m',
  sun:'....h/..h..h/...h.h.llllll/....hhlllllllll/.r..htllllllllll/trrrtewwwwwwwwww/.r..utmmmmmmmmm/....uummmmmmmm/...u.u.mmmmmm/..u..u/....u',
  tusk:'....h......lll/....h....lllll/....h..lllll/.r..tllllmm/trrrtllmmm/.r..tmmmm/....ullmm/....u..lllm/....u....mm',
  flame:'....h....e/....h..eee..ee/....h.eecee.eee/.r..teecccecccee/trrrtccwwwcwwwcce/.r..teecccecccee/....u.eefee.eef/....u..eff..ff/....u....f',
  rapier:'...hh/..h..h/.h...h/.r...hlllllllll/trrrrtwwwwwwwwww/.r...u/.u...u/..u..u/...uu',
  claw:'............xx/...........dxx/....h.....mmdx/....h...lmmmd/.rr.tllllllmmd/trrrtllllllmm/.rr.tlmmmmmm/....ummmmmm/....u.mmm',
  sting:'....h/....h.ll.ll.ll/.r..tllllllllll./trrrtmwmmwmmwllle/.r..tmmmmmmmmmee/....u.dd.dd.d.e/....u......ee',
  spine:'......h...h...h/....h.hh..hh..h/....h.hhh.hhh.h/....hlllllllll/.r..tllllllllll/trrrtwwwwwwwwwww/.r..tmmmmmmmmm/....u/....u/....u',
  serrate:'....h/....h/....h.l.l.l.l/....hllllllll/.r..tllllllllll/trrrtwwwwwwwwwww/.r..tmmmmmmmmm/....ummmmmmmm/....u.m.m.m/....u/....u',
  wyrm:'.h/..hh..l..l..l/...hh.ll.ll.ll/....hlllllllll/.r..tllllllllll/trrretwewwewwwww/.r..tmmmmmmmmmm/....ummmmmmmmm/...uu.mm.mm.mm/..uu..m..m..m/.u',
  axe:'.........lllll/........llllll/........lllllm/.........llmmm/.........llmm/..........lm/.........tttt/trrrrrrrrttttrt/.........uuuu/..........m/..........mm/...........m',
  hatchet:'.......l.llll/.......lllll/.......llllm/........lmmm/........lmm/.........m/........tttt/.rrrrrrrttttr/........uuuu',
  twin:'........lllllll/.......lllllll/.......lllllm/........llmmm/.........lmm/.........ttt/trrrrrrrttettrh/.........uuu/.........mmd/........mmmdd/.......mmmmmd/.......mmmmmmm/........mmmmmmm',
  spear:'...........l/..........ll/.........l.lll/..........lllll/trrrrrrrrrttwwwww/..........mmmmm/.........m.mmm/..........mm/...........m',
  cutlass:'.........lllll/.......lllllll/....h.lllllllmm/..hh.tllllmmm/trrrtewwwwm/..hh.tmmmm/....u.mm',
  gale:'..h/..hh/...hh/...hhh.llllll/.r..hhlllllllll/trrrewwwwwwwwwww/.r..ttmmmmmmmmm/...ttt.mmmmmm/...tt/..tt/..t',
  crescent:'......hh/....hhh/...hh/...hh.llllllll/.r..hllllllllll/trrrcwweewweewww/.r..tmmmmmmmmmm/...tt.mmmmmmmm/...tt/....ttt/......tt',
  icicle:'....h..cc/....h.cccc.cc/....hcccccccc/.r..hcccccccccc/trrrtwwwcwwwwcww/.r..teeeeceeeee/....teeeeeeee/....u.eee.eee/....u..e',
  vine:'....h..h/...hh..l...h/....l.lllllhll/.r..llhlllllhl/trrrcwhwwwhwwwww/.r..mmmhmmmmhm/....m.mmhmmmm/...uu...m..u/....u...u',
  molten:'...hhh/..h..hhllllll/..h..hllllcllll/..h.hllcllllcll/trrrhccecccecccc/..h.tmmmemmmmem/..h..tmemmmmmm/..h..ttmmmmmm/...ttt',
  dawnburst:'..h..h/...h.h.h/.h.hhhh.lllll/..hhcchllllllll/.rhcccclllllll/trrcwcewwwwwwwww/.rtccceemmmmmm/..tteeummmmmmm/.t.tttt.mmmmm/...t.t.t/..t..t',
  honeyed:'....hh/...hcch.l..l/...hcchllllllll/.r..hhlhlhlhlhl/trrrtwwwwwwwwwww/.r..ttmtmtmtmtm/...teetmmmmmmm/...teet.m..m/....tt',
  zigzag:'....h/....h.lllllll/....hllccllllcc/.r..hlccclllccc/trrrtccwccccwccc/.r..tcmmmcccmmm/....tmmmmmccmm/....u.mmmmmmm/....u',
  blossom:'...cc/..cccc/..ccce.cc/.r.cehcccllll/trrhhwwwwwwwwwww/.r.eetceemmmm/..ceee.ee/..ceee/...ee',
  divider:'..hh/...hh.lllllll/....hhlllllllll/....hlllclllll/.r..hlllllllcll/trrrcwwwwwwwwwww/.r..tdddddcdddd/....tddcddddd/....ttddddddddd/...tt.ddddddd/..tt',
  dragonaxe:'......l..ll/......ll.lll/.......llllll/.......lllllm/........llmmm/.........lmm/.........tct/trrrrrrrrtcetrw/.........uuu/.........w.w/........w.w',
  candleaxe:'......llll/......lllll/......llllm/.......lmmm/........lmm.c/........ttt.ccc/trrrrrrrttthlwwc/........uuu.cce/........mm..e/.........mm/..........m',
  glassaxe:'.......ccccc/......cccccce/......cwccccce/......cccccee/.......hcceh/........hhh/........ttt/trrrrrrrttctrh/........uuu/.........h',
  frostaxe:'......ccccccc/......cwlllllc/.......clllllc/........llllm/.........lmm/.........ttt/trrrrrrrrtettrw/.........uuu/.........mmm/........mmmmd/.......eddddde/......eeddddde/.......eeeeee',
  cideraxe:'........lllllll/.......lllllllw/.......llllllmw/........llllmw/.........hcc/.........cwce/trrhrrhrrrcee/.........tee/.........uddd/..........ddd/...........d',
  maul:'.......hhhh/.......hhhh/.......llmm/.......llmm/.......hhtt/.......llmm/.......lcem/.......lcem/trrrrrrlcwemth/.......lcem/.......lcem/.......mmmd/.......tttu/.......mmmd/.......mmmd/.......tttu/.......tttu'
}
// Helmets are left halves, mirrored in shade.
const helmTiles={
  great:'///....llll/..lllllm/.lllllmm/.lllmmmm/.llmmmmm/.htttttt/.lxxxxxt/.lmxxxmt/.lmmmmmt/.lmmxmxt/.lmmmxmt/..mmmmmt/...ddddu',
  nasal:'///.....lll/...lllll/..llllmm/..lllmmm/.lllmmmm/.hhttttt/.lmxxxxt/.lmxxxxt/.lmmxxxt/.lmmxxxx/.llmmxxx/..lmmxxx/...dd...',
  kettle:'/////....llll/...lllmm/..lllmmm/..llmmmm/..hhtttt/lllllmmm/.mmmdddd/...xxxxx/...r..../...r..../....rr../......rr',
  visor:'///....llll/..lllllm/.lllllmm/.lllmmmm/.ttttttt/hlllllll/hxxxxxxl/.llllllm/..lmxmxm/..lmxmxm/...lmmxm/....lmmm/.....ddd',
  miner:'///....llll/...lllmm/..lllmmm/.lllmmmm/.llmmmmm/hhhttttt/.lmhhhmm/.lhccehm/.lhceehm/.lmhhhmm/..lmmmmm/..lmxmxm/...ddddd',
  hood:'//......ll/....llll/...lllmm/..lllmdd/..llmxxx/.lllmxxx/.llmxxxx/.llmxexx/.llmxxxx/.llmmxxx/.lllmmxx/..llmmdx/..hlllmt/.hhttttt',
  wrap:'//......ll/....llll/...htttt/..lllmdd/..httxxx/.lllmxxx/.httxxxx/.llmxexx/.httxxxx/.llmmxxx/.httttxx/..llmmdx/..httttt/.lllmmmm',
  mask:'//....llll/..llllll/.lllllll/.lllmmml/.lxxxxml/.llxexll/.lllxxll/.llellll/.llelllm/..lellxx/..lllxxx/...lllxx/....lmmm/.....ddd',
  crown:'/////.......c/h.....ce/hh...hce/hhh..het/hhhh.htt/hhhhhhtt/.hhhhttt/.hetttce/.htttttt/..uuuuuu',
  cowl:'.......l/......ll/......lm/.....llm/....lllm/...lllmm/..lllmxx/..llmxxx/.lllxxxx/.llmxexx/.llmxxxx/.llmmxxx/.lllmmxx/..llmmdx/..htttte/.hhttttt'
}
// Crest drawing and its first row.
const helmCrests={
  plume:['......ce/.....cee/.....cee/......ee/.......e',0],
  tusks:['w......./w......./ww....../hw....../.hw...../.hhw..../..htt...',7],
  wall:['..hh.hh./..hh.hh./..hhhhhh/..tttttt',0],
  crescent:['..h...../..hh..../...hhh../....hhhh/......tt',0],
  flames:['..e....e/.ee..e.e/.eec.eec/..eccecc/...eccew',0],
  reeds:['.e..e..c/..e.e..c/..e..e.c/...e.eec',0],
  wings:['h......./hh....../hhh...../.hhh..../.httt.../..tt....',3],
  halo:['...hhhhh/..h...../...ttttt',0],
  shards:['.......c/..c...ce/..ce..ce/.cce.cce/..cefcce',0],
  mitre:['......hh/.....lhh/....llht/...lllht/...llmht/..lllmht',0],
  spikes:['..h....h/..h..h.h/..hh.hhh/..hhhhtt',0],
  lamp:['......hh/.....hcc/.....hcw/.....hee/......tt',4],
  star:['.......c/......cw/.......c',4],
  sprout:['.ee...e./.cee.ce./..ce.ec./...h.h.h/..hhhhhh',0],
  feelers:['..h...../.h....../.h....../..h...../...h....',0],
  beak:['......ll/.....llh/......hh/......tt/.......u',4]
}
const helmFeather='...........cc./..........cce./.........ccee./.........cee../........cee...'
// Shape, body, trim, gem and grip, then the quality that sets the inlay.
const armDesigns={
  recruitSword:['short','#a89c8c','#7c5838','#d8c8a0','#5c4030'],
  watchSword:['watch','#8494ac','#c89848','#ffe070','#4c4058'],
  bellSword:['bell','#c09050','#8c5838','#ffe8a8','#5c4034'],
  snowSword:['snow','#a4b8cc','#6880a8','#a0ecff','#48506c'],
  hearthSword:['hearth','#7c3038','#e0ac50','#ff9a3c','#50343c'],
  knife:['thorny','#5c9c4c','#a88a4c','#a0e070','#6c4a30'],
  ironaxe:['hatchet','#7c8898','#5c6474','#ffffff'],
  outlaw:['dirk','#6c5c90','#c8a050','#c991ff','#3c2c38'],
  barbed:['spear','#7ca08c','#c8b078','#ffffff'],
  dawn:['sun','#f0b850','#fff0b0','#ff8a3c','#a8483c'],
  tuskbreaker:['tusk','#d8c8a0','#8a5c38','#ffffff'],
  graskaxe:['twin','#8c7c98','#b85c3c','#ff6a3c'],
  lastflame:['flame','#e87830','#5c5660','#ff8a2c','#3c3440'],
  guardblade:['short','#98a8bc','#b8843c','#ffffff'],
  fox3:['rapier','#f0a060','#c85c2c','#ffffff','#5c3830'],
  bear3:['claw','#a08468','#7c4c30','#ffffff','#5c3828'],
  scorpion3:['sting','#c08a40','#8a4c24','#a0e050'],
  drake3:['spine','#c83c34','#ecd8a8','#ffffff'],
  fangforge4:['serrate','#dce4e8','#a8344c','#ffffff','#5c3044'],
  wyrmblade5:['wyrm','#c83c34','#f0b040','#ffb03c','#5c2430'],
  oarEaterSword:['cutlass','#58a8b0','#e8c878','#ff8a70','#7a5a44'],
  skyBinderSword:['gale','#b8cce0','#d8b050','#70c8ff','#6c7890'],
  bellShadeSword:['crescent','#7460a8','#d8a848','#ffe8a0','#4c4060'],
  paleHartSword:['icicle','#a8c8d8','#d0c0a8','#80dcff','#7c6c64'],
  orchardKingSword:['vine','#906840','#68a850','#f05060','#5c4030'],
  brassWardenSword:['molten','#5c4c50','#d8a048','#ff7a30','#7c5040'],
  lastRegentSword:['dawnburst','#f0d890','#f0b850','#fff0a0','#a85c3c'],
  bearSword:['honeyed','#d8a048','#a86830','#ffd050','#80583c'],
  shamanSword:['zigzag','#48609c','#8094b8','#ffe860','#5c5468'],
  spellbladeSword:['blossom','#c0a8d0','#f0c868','#d068c0','#54684c'],
  court_vanguard:['divider','#5c50a0','#ffe698','#e0d8ff','#40386c'],
  drakeAxe:['dragonaxe','#c0483c','#e0ac4c','#ffa040','#6c3834'],
  koboldAxe:['candleaxe','#98a0a8','#a87840','#ffa838','#7c5838'],
  witchAxe:['glassaxe','#5c8050','#a88850','#80e060','#5c5038'],
  lichAxe:['frostaxe','#c8ccd0','#6888a8','#60d8ff','#505468'],
  cellar_vanguard:['cideraxe','#8c98ac','#8cc850','#ffa834','#80583c'],
  vault_vanguard:['maul','#a8583c','#f0c888','#ff9a50','#5c4038']
}
// Shape, body, trim, gem and crests.
const helmDesigns={
  watchHelm:['kettle','#5c6c8c','#c89848','#ffe070','star'],
  bellHelm:['nasal','#b08448','#e8c888','#ffe8a8','crescent'],
  snowHelm:['visor','#90a4bc','#d0dcec','#a0ecff','shards'],
  hearthHelm:['great','#8c444c','#e0ac50','#ff9a3c','flames'],
  helmBoar:['nasal','#8c7a68','#e8dcb8','#ffffff','tusks'],
  pithelm:['miner','#7c8698','#c8843c','#ffd060'],
  hood:['hood','#5c8040','#a88a4c','#c8e08a'],
  cowl:['wrap','#8c8878','#c8bc98','#9ae0c0'],
  swamp:['mask','#c8d0b0','#5c8040','#8ce070','reeds'],
  visor:['visor','#a09070','#b8602c','#ffffff'],
  diadem:['crown','#5c3a30','#e09838','#ff6a2c','flames'],
  jackhood:['hood','#3c3844','#a83238','#ffd060','feather'],
  ashcrown:['great','#5c565c','#c8743c','#ff7a2c','spikes'],
  citycap:['kettle','#8a5c38','#5c7ca8','#ffffff'],
  lampCap:['kettle','#a07c48','#e0ac4c','#ffd860','lamp'],
  vanguard_head:['great','#8c9cb4','#e0ac4c','#d83c3c','plume'],
  ranger_head:['hood','#3c7c54','#e0a860','#8ce07a','feather'],
  arcanist_head:['cowl','#6c48a8','#60d8f0','#b0f4ff','star'],
  vault_vanguard_head:['great','#a8583c','#f0c888','#f89b5d','wall'],
  vault_ranger_head:['hood','#24707c','#e8b060','#67eddf','reeds'],
  vault_arcanist_head:['hood','#6c509c','#a6e8dc','#e0b8ff','mitre'],
  cellar_vanguard_head:['great','#7c5438','#e0a040','#8cc850','sprout'],
  cellar_ranger_head:['hood','#4c3c38','#ffc24c','#a9d860','feelers'],
  cellar_arcanist_head:['cowl','#3c7058','#e0a040','#ffb43c','shards'],
  court_vanguard_head:['great','#4c4680','#ffe698','#c8b0ff','crescent'],
  court_ranger_head:['hood','#342f58','#a69af5','#ffe698','crescent'],
  court_arcanist_head:['cowl','#443c78','#ffe698','#ff9ac0','halo'],
  sunrise_vanguard_head:['great','#a03838','#ffc860','#ff7a30','flames'],
  sunrise_ranger_head:['hood','#1c7c74','#ffc860','#59e8b3','wings','beak'],
  sunrise_arcanist_head:['hood','#9c4c9c','#91ebff','#ffa0e8','shards']
}
// Crafted quality adds colored trim, then runes, a guard gem and crests.
;['#7a4b32','#4f9c58','#4d8fd6','#e8b84a'].forEach((trim,i)=>{
  const q=i+1,gem=q>3?'#c991ff':'#8fe0ff'
  armDesigns['shiv'+q]=['dagger','#d0804c',trim,gem,'#8a5a38',q]
  armDesigns['thorn'+q]=['great','#4c9484',trim,gem,'#8a5a38',q]
  armDesigns['ironAxe'+q]=['axe','#94a0b0',trim,gem]
  helmDesigns['silverHelm'+q]=['nasal','#a8b8cc',trim,q===3?'#5aa0f0':'#d84860',...(q>2?['plume']:[]),...(q>3?['wings']:[])]
})
// Staff heads are drawn upright and stamped on the end of a diagonal shaft.
const staffHeads={
  lantern:'...hhhh/..hh..h/..hhhhhh/..hccch/..hcwch/..hceeh/..tttttt/.hht/h',
  chime:'..hhhhh/.hh...h/.h...ll/.h..llmm/.h..lcmm/.h.lllmmm/.h.tttttt/.hh..c/h',
  flake:'.....c/..c..c..c/...c.w.c/....cwc/.cccwwwccc/....cwc/..hc.w.c/.hh..c/h',
  brazier:'....c..e/...cc.ee/..ccwcce/...cwwee/.hccceeh/.hhhhhtt/..hhttt/.hht/h',
  twig:'....hh/...h..t/..hccc.t/..hcwcet/..hccee/...eett/..hht/.hh/h',
  trident:'..ll...ll/..l...lm/.lm..lm/.l..lm..l/.llce..lm/..tellmm/..htmm/.hh/h',
  wings:'l.......l/ll..c..lm/lll.ccllm/.llcceelm/.lhceetm/..hhett/..hht/.hh/h',
  belfry:'...hhhh/..hh/.hh..ll/.hh.llmm/.ht.lmmm/.httlmmmm/..htt.c/.hhttttt/h',
  antlers:'l..l....l/l.l..c.l/ll..cce.l/.l.ccee.l/.lmcceell/..mmeemm/..hhee/.hh/h',
  bramble:'.h..mm.m/..mm..mmh/.m.cc..dm/mm.ccee.d/.m.ceee.d/hmm.ee.dm/..mmm.dd/.mm.mddh/m',
  emberring:'...hhhh/..hh..tt/.hh.cc.tt/.h.cwce.t/.h.ccee.t/.hh.ee.tt/..hh..tt/.hhhttt/h',
  sunrise:'h...h...h/.h.hhh.h/..hcccht/.hccwceh/hhcwwceht/.hcccceh/..heeeht/.hhhtt.h/h...h...h',
  dragonclaw:'...l..l/.l.lm.lm/.lmcccel/.lccwcelm/..cccceem/.lmceeedm/.lllmmdd/.hhmmd/h',
  candle:'....c/...ccc/...cwe/....e/...llm/...llm/.l.llm.l/.hhhttt/hhht',
  bottle:'...hhh/....h/..cccc/.ccwcce/.cwccece/.ccccece/.tceeeet/.hhttt/h',
  skull:'..lllll/.lllllmm/.lcclccm/.lcelcem/.lllxlmm/..llmlm/..l.l.m/.hhttt/h',
  honeycomb:'.......w/...hh.w/..hccht/.hccceht/.hcwceet/.hcceeet/..tcett/.hhtt/h',
  bolt:'.....cccc/....ccce/...ccce/..cccccc/....cce/.h.cce.t/.hhce.tt/.hhtttt/h',
  petals:'...ll/..llll.ll/...lmhlll/.llmhwhmm/.lllhhmm/..ll.mmm/.u...mm/.uu/h',
  mothamber:'...hhhh/..hceeet/.hwexewet/.hwwxwwet/.heexeeet/..heeeet/...hhtt/.hht/h',
  songnote:'...cccccc/...ceeeec/...c....c/...c....e/.ccc..cce/ccwe.ccwe/ccce.ccce/.eehh.ee/h',
  spindle:'.......hh/....lllh/...lcmlm/..lmlcmm/..lclmlm/..mlcmm/.hhmmm/.hhh/h',
}
// Head, body, trim, gem, shaft and the first column of the shaft.
const staffDesigns={
  watchStaff:['lantern','#5c6c8c','#c89848','#ffe070','#4c4058',0],bellStaff:['chime','#c09050','#8c5838','#ffe8a8','#5c4034',0],
  snowStaff:['flake','#a4b8cc','#6880a8','#a0ecff','#48506c',0],hearthStaff:['brazier','#a0545c','#e0ac50','#ff9a3c','#50343c',0],
  noviceStaff:['twig','#8a6844','#8a6844','#7cc8ff','#7c5838',0],
  oarEaterStaff:['trident','#58a8b0','#e8c878','#ff8a70','#7a5a44',0],skyBinderStaff:['wings','#c8d8e8','#d8b050','#70c8ff','#6c7890',0],
  bellShadeStaff:['belfry','#d8a848','#7460a8','#ffe8a0','#4c4060',0],paleHartStaff:['antlers','#d0c0a8','#88a8c0','#90e8ff','#7c6c64',0],
  orchardKingStaff:['bramble','#80583c','#68a850','#f05060','#80583c',0],brassWardenStaff:['emberring','#b87c44','#d8a048','#ff7a30','#5c4a48',0],
  lastRegentStaff:['sunrise','#f0b850','#f0b850','#fff0a0','#a85c3c',0],drakeStaff:['dragonclaw','#c0483c','#e0ac4c','#ffa040','#6c3834',0],
  koboldStaff:['candle','#e8dcc0','#a87840','#ffa838','#7c5838',0],witchStaff:['bottle','#5c8050','#a88850','#80e060','#5c5038',0],
  lichStaff:['skull','#d0d4d8','#6888a8','#60d8ff','#505468',0],vault_arcanist:['songnote','#a080d8','#e8c068','#b090ff','#5c4880',0],
  cellar_arcanist:['mothamber','#80583c','#a87040','#ffac34','#80583c',0],
  court_arcanist:['spindle','#5c50a0','#ffe698','#c0b0ff','#40386c',0],
  bearWand:['honeycomb','#c88838','#d89838','#ffd050','#80583c',3],shamanWand:['bolt','#5c78a8','#8094b8','#ffe860','#5c5468',3],spellbladeWand:['petals','#b868b8','#f0c868','#ffffff','#54684c',3],
}
function staffGrid([head,,,,,start]){
  const grid=blankTile()
  for(let x=start;x<8;x++)grid[15-x][x]=x===start||x===start+4?'h':'r'
  return stampArt(grid,staffHeads[head],7,0)
}
const blankTile=()=>Array.from({length:16},()=>Array(16).fill('.'))
function stampArt(grid,drawing,left,top){
  drawing.split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{if(ink!=='.'&&grid[y+top]?.[x+left])grid[y+top][x+left]=ink}))
  return grid
}
function inlayRow(row,quality){
  if(quality<2||!row.includes('rtw'))return row
  const guard=row.lastIndexOf('t')
  return [...row].map((ink,i)=>i===guard&&quality>2?'e':ink==='w'&&(i-guard)%2===0?(quality>3?'e':'t'):ink).join('')
}
function armGrid(tile,quality=1){
  const rows=tile.split('/'),center=rows.findIndex(row=>/^\.?[htr]/.test(row)&&/rrr|^trr/.test(row)),grid=blankTile()
  rows.forEach((row,j)=>{
    const across=j-center
    ;[...inlayRow(row,quality)].forEach((ink,i)=>{
      const x=i+Math.ceil(across/2),y=15-i+Math.floor(across/2)
      if(ink!=='.'&&grid[y]?.[x])grid[y][x]=ink
    })
  })
  return grid
}
function mirrorArt(parts){
  const shaded={l:'m',m:'d',d:'x',h:'t',t:'u',c:'e',e:'f'},grid=blankTile()
  for(const [drawing,top] of parts)drawing.split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{
    if(ink==='.'||!grid[y+top])return
    grid[y+top][x]=ink
    grid[y+top][15-x]=shaded[ink]||ink
  }))
  return grid
}
function helmGrid(tile,crests){
  const grid=mirrorArt([[tile,0],...crests.filter(crest=>crest!=='feather').map(crest=>helmCrests[crest])])
  if(crests.includes('feather'))stampArt(grid,helmFeather,1,1)
  return grid
}
const armorySprites=new Map()
function hasArmoryArt(id){return Object.hasOwn(armDesigns,id)||Object.hasOwn(helmDesigns,id)||Object.hasOwn(staffDesigns,id)}
function armorySprite(id,size){
  if(!armorySprites.has(id)){
    let grid,ink
    if(armDesigns[id]){
      const [shape,body,trim,gem,grip,quality]=armDesigns[id]
      grid=armGrid(armTiles[shape],quality)
      ink={...relicInk(body,trim,gem),w:blendInk(body,'#ffffff',.72),...(grip?{r:grip}:{})}
    }else if(staffDesigns[id]){
      const [,body,trim,gem,shaft]=staffDesigns[id]
      grid=staffGrid(staffDesigns[id])
      ink={...relicInk(body,trim,gem),r:shaft}
    }else{
      const [shape,body,trim,gem,...crests]=helmDesigns[id]
      grid=helmGrid(helmTiles[shape],crests)
      ink=relicInk(body,trim,gem)
    }
    armorySprites.set(id,compileTile(grid.map(row=>row.join('')).join('\n'),ink))
  }
  return `<svg width="${size}" height="${size}" ${armorySprites.get(id)}</svg>`
}


// ui/wornArt.js




// Chests, legs, shoulders and shields are left halves, mirrored in shade.
// Boots are drawn once and stamped as a pair. Gloves are drawn whole.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, r leather.
const wornTiles={
  cuirass:'..lll/.llllm/.lllmmhh/.lllmmmt/..llmmmm/..lllmmm/..llllmm/..ldmmmm/..lldddm/...lmmmm/...ldddd/...hhttt/..lllmmm/..llmmmm/..lm.mmm',
  mail:'..hh/.llmhh/lllmmhhh/llmlmlmt/lmlmlmlm/mm.mlmlm/l..lmlml/...mlmlm/...lmlml/...hhhtt/...lmlml/..lmlmlm/..mlmlml/..l.l.lm',
  jerkin:'..ll/.lllmhh/.llmmmhh/..lmmmmr/..lmmmhr/..llmmmr/..lllmhr/..llmmmr/..llmmhr/..rrrrrt/..llmmmx/..llmmmx/.lllmmm/.hhhhtt',
  coat:'..hh/.llhhh/lllmhhh/llmmmhhx/llmmmmhx/lm.lmmhx/lm.lmcmt/hh.lmmmt/...rrrrh/...lmmmt/..llmcmt/..llmmmt/.lllmmmt/.llmmmmt/.hhhhhht',
  hauberk:'..hhh/.hlllh/.lllmmhh/.mlllmmt/..hhtttt/..llllmm/..hhtttt/..llllmm/..hhtttt/...lllmm/...rrrrh/..lllmmm/..lmlmlm/..ld.ldm',
  greaves:'.hhhhhhh/.ttttttt/.lllmmmm/.lllmmm/.llmmm/.llmmm/.hhttt/.hwhtt/.hhttt/..llmm/..llmm/..lllm/..hhtt/.lllmmm',
  hide:'.rrrrrrh/.lllmmmm/.lllmmmd/.lllmmm/.llmmm/.llhtm/.lmhtm/.llmmm/.llmmm/.lllmm/..llmm/..rrrr/..llmm/.hhhtt',
  wader:'..r/..r/..r/.hhhhhhh/.lllmmmm/.lllmmmm/.lllmmm/.llmmm/.llmmm/.hhttt/.lllmm/.lllmm/.llmmm/.lllmmm/.xxxxxx',
  bark:'.hhhtt.h/..tthhtt/.llmdmmm/.ldlmmdm/.lmlmm/.lmldm/lllmmm/.hlmdm/hhtmm/..lldm/..lmlm/..ldmm/..lmdm/.lldmmd',
  spaulder:'..rr/.rlllr/.lllllm/lllllmm/llllmmmr/hhhttt.r/llmmm/hhttt/lmmm/.hh',
  garrison:'....hhh/..hhlllh/.hlllllm/.lllwwmm/hllwxwxm/lllwwwmm/hhh.w.tt/llllmmm/hhhttt/llmm/hht',
  storm:'....cc/...ce/.hhcchh/hllleltt/llllmmmm/.llhhmmm/hlllmmm.h/.llmmm/hhllmm/..llm/..hht/...h',
  jaw:'w..w/hw.hw/hhhhhh/.llllmm/lllllmmm/lllmmmmt/hhhhttt/w.w.w/llllmm/lllmmm/hhhtt/.w.w',
  briar:'...h..c/.hh.hcce/hhtthhet/.llmllm/lhlmmlmm/llhlmmht/.hlmmht/h.llmm/hhlm.h/.lm.hh/..h',
  heater:'.hhhhhhh/.hlllllh/.hlllllh/.hlllllh/.hlllllh/.hllllmh/.hllllmh/.hlllmmh/..hllmmh/..hllmmh/...hlmmh/....hmmh/.....hhh/......hh',
  round:'.....hhh/...hhlll/..hlllll/.hlllhhh/.hllhlll/hlllhlll/hllhllhh/hllhlhcc/hllhlhcc/hllhllhh/hlllhlll/.hllhlll/.hlllhhh/..hlllll/...hhlll/.....hhh',
  dented:'.....rrr/...rrlll/..rllllm/.rlhllmm/.rlllllm/rlllmxml/rllllxhh/rlhlmhhc/rllllhhc/rlllllhh/.rlllldl/.rlhllmd/..rllllm/...rrlll/.....rrr',
  tower:'..hhhhhh/.hhlllll/.hllllll/.hlhhhhh/.hlhllll/.hlhlllm/.hlhlllm/.hlhlllm/.hlhlllm/.hlhlllm/.hlhllll/.hlhhhhh/.hllllll/.hhlllll/..hhhhhh',
  kite:'....hhhh/..hhllll/.hlllllm/.hllllmm/.hllllmm/.hllllmm/.hllllmm/..hlllmm/..hlllmm/..hllmmm/...hllmm/...hllmm/....hlmm/....hlmm/.....hhm/......hh',
  crag:'...l..hh/..lll.hl/.llllhll/hlllmmhl/.hllllmh/.lhlllmm/.llhllmm/hllhllmm/.lllhlmm/.llllhmm/..lllhmm/..hlllhm/...lllhm/....llmh/.....lmh/......hh',
  plank:'..hhhhhh/.hllxllx/.hllxllx/.htttttt/.hllxllx/.hllxlll/.hlmxlhh/.hlmxlhh/.hllxlll/.htttttt/.hllxllx/..hlxllx/..hlxllx/...hhllx/.....hhh',
  bastion:'hh.hh.hh/hhhhhhhh/htttttth/.hlllllm/.hllllhh/.hlllhcc/.hllhccc/.hllhcww/.hllhccc/.hlllhcc/.hllllhh/.htttttt/..hllllm/...hlllm/....hhll/......hh',
  facet:'......hh/....hhll/..hhllll/.hllllll/.hllllhh/.hlllhcc/.hllhccw/.hllhccc/.hllhcce/.hlllhcc/.hllllhh/..hlllll/...hllll/....hlll/.....hhl/.......h',
  robe:'..hh/.hhlh/.llmhh/lllmmhh/lllmmmhc/llmlmmht/lm.lmmht/hh.lmmmt/...hhhhe/...lmmmt/..llcmmt/..llmmmt/.lllmmct/.llmmmmt/lllmmmmt/hhhhhhht',
  straps:'..ll/.lllmh/.hllmmh/.hhllmmh/..thllmm/..lthlmm/..llthlm/..lllthc/..lllmth/..rrrrrc/..llmmmx/.lllmmmx/.llmmm/.lmm/.hh',
  skirt:'.hhhhhhh/.tttttcc/.lllmmht/.lllmmht/.llmmmht/llllmmht/lllmcmht/lllmmmht/llmmmmht/lllmmmht/lcllmmht/llmmmmht/hhhhhhht/.t.t.t.t',
  eclipseguard:'h/hh..hhh/.hhhlllh/..hllccm/.hllcxcm/hlllmccm/hhhhttt/llllmm/hhhtt/lllm/hht',
  featherguard:'......hh/....hhll/..hhllmm/.lllmmmr/lllhmmrc/llhlmm.r/lhllm/hllhm/.lhlm/..hl/...h',
  capelet:'.....hhh/...hhllh/..hlllmh/.hllcmmh/.lllmmht/hllmmmhc/hlcmm.he/hllmm..h/hhhtt/c.c.c'
}
const wornMarks={
  stripes:['.....hhh/......../....hhhh/......../....hhhh/......../.....hhh',5],
  heart:['.....cc/....cccc/....cccc/.....cce/......ce/.......e',3],sun:['.....h.h/......hc/....hhcc/......hc/.....h.h',3],
  crown:['....h..h/....hh.h/....hhhc/....tttt',4],spikes:['w......./hw....../.hh',0],slash:['..c..c/..cc.cc/...c..c/...cc.cc/....c..c/....cc.c',3],
  gem:['......hh/.....hcc/.....hce/......tt',4],pads:['hhhh/hllhh/hhhht/.ttt',1],
  beltgem:['......cc',1],knees:['...w/..wcw/...w',6],star:['.......c/.......c/.....ccc/......cc/.....c.c',4],
  flame:['.......c/......cc/....c.cc/....cccw/....ccww/.....cww/......cc',4],cross:['......cc/......cc/...ccccc/...ccccc/......cc/......cc/......cc',3],
  chevron:['.......c/......cc/.....cc/....cc/...cc..c/......cc/.....cc',4],boss:['......hh/.....hcc/.....hcc/......hh',5],
  studs:['..h..h..',1],gate:['...h.h.h/..tttttt/...h.h.h/...h.h.h/..tttttt/...h.h.h/...h.h.h',3],wings:['h/hh/hhh/.hh/..h',2],
  runes:['....c/...cc/....c....',5],
  eclipse:['......hh/.....hcc/....hccx/....hcxx/....hcxx/....hccx/.....hcc/......hh',3]
}
const bootTiles={
  trail:'.hhhhh/.lllmm/.llmmd/.rrrrr/.llmmd/.llmmd/.lllmmm/.llllmmd/.lllmmmd/.xxxxxxx',
  runner:'.hhh/hhllm/.lllmm/hhlrrr/.llmmd/.llrrrr/.llllmmm/.lllhhmm/.hhhhhhh',
  quarry:'.llllm/.llmmd/.rrrrr/.llmmd/.llmmd/.rrrrr/.lllhhht/.llhhhtt/.llhhhtt/.xxxxxxx/.x.xx.xx',
  soft:'.h...h/.hhhhh/.lllmm/.llmmd/.lcmmd/.llmmd/..llmm/.lllmmm/.llllmmd/.hhhhttt',
  sabaton:'.hhhhh/.llllm/.hhttt/.lllmm/.llmmd/.hhttt/.lllmmm/.dlldmmd/.llmdmmd/.uuuuuuu',
  march:'hhhhht/hlllmt/.llmmd/.hhttt/.lllmm/.hcctt/.llmmm/.lllhhtt/.llhhhtt/.xxxxxxx/.w.w.w.w',
  moon:'..hh/.hh/.hh...h/.hhhhh/.lllmm/.lccmm/.lcmmd/.lccmm/.lllmmm/.llllmmd/.hhhhttt',
  fur:'.wwwww/wwwwwh/.whwhh/.lllmm/.llmmd/.rrrrr/.llmmmm/.lllmmmm/.whwhwhw/.xxxxxxx',
  comb:'.hhhhh/.lhlhl/.hlhlh/.lhlhl/.rrrrr/.llmmd/.lllmmm/.lhlhlmm/.hlhlhmm/.xxxxxxx',
  wrap:'.lllmm/.ttttt/.lllmm/.ttttt/.lllmm/.ttttt/.lllmmm/.llttmmd/.ttllttd/.hhhhhhh',
  scale:'.l.l.l/.lmlml/.mlmlm/.lmlmd/.hhttt/.lmlmd/.mlmlmm/.lmlmlmd/.mlmlmlw/.hhhhhtt',
  tall:'.hhhhh/.hhttt/.lllmm/.lllmm/.llmmd/.llmmd/.llmmd/.lllmm/.llllmmm/.llllmmd/.xxxxxxx',
  deck:'.wwwww/.ttttt/.lwlmm/.lllmm/.lwmmd/.llmmd/.llmmd/.llllmmm/.lwllmmd/.hhhhhhh',
  court:'.h...h/.hhchh/.lllmm/.hhttt/.llcmd/.lllmmd/.hhhttt/.lllmmmd/.hllmmhh/.uuuuuuu',
  strider:'hhhhhh/hlhlht/.tttt/.llmmd/.rrrrc/.llmmd/.rrrrc/.lllmmm/.llllmmd/.xxxxxxx',
  slipper:'.h.h.h/.hhhhh/.llmmd/.lcmmd/.llmmd/..llmm.h/.lllmm.h/.llllmmh/.hhhhttt'
}
const gloveTiles={
  glove:'....ll.ll/.ll.ll.ll.ll/.lm.lm.lm.lm/.lm.lm.lm.lm/.lm.lm.lm.lm/.lllmllmllmm/.llllllmmmmm.ll/.lllllmmmmmdllm/.llllmmmmmmmmm/..lllmmmmmmmd/...lllmmmmd/...rrrrrrr/...llllmmm/...hhhtttt',
  plated:'....ll.ll/.ll.dd.dd.ll/.dd.ll.ll.dd/.lm.lm.lm.lm/.hh.hh.tt.tt/.hhhhhhttttt/.llllllmmmmm.hh/.llhhhhhtmmdhhl/.lllllmmmmmmtm/..ddddddddd/...hhhttt/..lllllmmmm/.llllllmmmmm/.hhhhhhttttt',
  gauntlet:'....ll.ll/.ll.lm.lm.ll/.lm.hh.tt.lm/.hh.lm.lm.tt/.lm.lm.lm.lm/.lllmllmllmm/.hhhhhhttttt.ll/.lllllmmmmmdllm/.llllmmmmmmmmm/..lllmmmmmmd/...hhhttt/..lllllmmmm/..llllmmmmm/.hhhhhhttttt',
  mitt:'...wwhwh/..llllllmm/.llllllmmmm/.llllllmmmm/.lllllmmmmm/.lllllmmmmm.ll/.lllllmmmmmllm/.llllmmmmmmmm/..lllmmmmmm/...rrrrrr/..whwhwhwh/.wwhwhwhwht/..whwhwhwh',
  silk:'.....l.l/...l.l.l.l/...l.l.l.l/...l.l.l.m/...lllllmm..l/...lllmmmm.lm/...llmmmmmlm/....lllmmmm/.....llmm/.....hhtt/....lllmmm/....llcemm/...lllmmmmm/...hhhhtttt',
  grip:'....rr.rr/.rr.rr.rr.rr/.rr.rr.rr.rr/.hh.hh.tt.tt/.lm.lm.lm.lm/.lllmllmllmm/.lhlhlmtmtmm.rr/.lllllmmmmmdllm/.lllhhhttmmmmm/..lllmmmmmmd/...hhhhttt/...llllmmm/...hhhhttt',
  reed:'....rr.rr/.rr.rr.rr.rr/.rr.rr.rr.rr/.llllllmmmmm/.hlhlhlhtmtm.rr/.lhlhlhmtmtrrr/.hlhlhlhtmtrr/.lhlhlhmtmt/..rrrrrrrr/..hlhlhtmt/..lhlhlmtm/..hlhlhtmt/..rrrrrrrr',
  claw:'....w..w/.w..w..w..w/.wh.wh.wh.wh/.ll.ll.mm.mm/.lm.lm.lm.lm/.lllmllmllmm.w/.lllccllmmmm.wh/.llcceelmmmdllm/.lllceemmmmmmm/..lllmmmmmmd/...rrrrrr/..hllhlmtm/.hlhlhtmtmt/..h..h..t'
}
// Shape, body, trim, gem and marks for each item.
const wornDesigns={
  watchCoat:['hauberk','#5c6c8c','#c89848','#ffe070','gem'],bellCoat:['cuirass','#b08448','#e8c888','#ffe8a8','boss'],
  snowCoat:['mail','#90a4bc','#d0dcec','#a0ecff','star','pads'],hearthCoat:['cuirass','#8c444c','#e0ac50','#ff9a3c','flame','pads'],
  vest:['jerkin','#8c5c38','#c49a5c','#ffffff'],plate:['cuirass','#b0603c','#e8b868','#ff5a48','heart'],chain:['mail','#706c70','#54505c','#ffffff'],
  bloodplate:['cuirass','#7c3440','#a8a0a8','#ff4a4a','slash','spikes'],starcoat:['coat','#40548c','#c0a460','#7ce0ff'],kingmail:['mail','#8890a8','#e8b84a','#d84860','pads','crown'],chaincoat:['mail','#8ca0a8','#4f8c70','#ffffff','pads'],
  boots:['trail','#8c5c38','#c49a5c'],roadboots:['runner','#a86c40','#d8c088'],quarry:['quarry','#6c645c','#a0a4a8'],dusk:['soft','#5c4c88','#c08cd0','#ffc8f0'],ironmarch:['march','#6c7484','#a0a8b4','#e05040'],
  brasstreads:['march','#8c5434','#e8b84a','#5ae0c0'],moonstride:['moon','#4c5c98','#dce4ff','#b0d8ff'],fox1:['runner','#d07038','#f4e0c0'],bear1:['comb','#a87030','#f0c050'],scorpion1:['wrap','#c8a870','#8c5c38'],drake1:['scale','#c04c3c','#e0ac4c'],
  shaftBoots:['quarry','#5c5048','#e0a840'],fenTreads:['tall','#4c7060','#a89858'],outfit_rime:['fur','#6c98c0','#c8dcec'],outfit_shoal:['deck','#d8a83c','#4c7ca0'],
  gloves:['glove','#6c7c48','#c49a5c'],reedguard:['reed','#a8a050','#6c8c48'],bracers:['mitt','#8c6448','#c8b090'],silkglove:['silk','#d0b8dc','#a078c0','#ffffff'],warbelt:['grip','#8c3c38','#c0a060'],
  fengrasp:['claw','#4c8c68','#b8d078','#a0ff80'],rivets:['grip','#80705c','#c0c4c8'],oreGrips:['plated','#4c5060','#8c7468'],keeperGloves:['glove','#5c6c8c','#d8b870'],outfit_cinder:['plated','#7c4c38','#f08838'],
  pants:['hide','#94683c','#c8a068'],waders:['wader','#5c8068','#b8a868'],silvered:['greaves','#a8b8cc','#7c8cb0','#ffffff'],rootplate:['bark','#80603c','#68a048'],outfit_zenith:['greaves','#e0dcc8','#e0a840','#70d0ff','knees','beltgem'],
  guard:['spaulder','#94683c','#d0c0a0'],bones:['garrison','#6c6478','#b0a48c'],tempest:['storm','#4c6090','#a8b8dc','#ffec70'],warpauldrons:['jaw','#6c7080','#b05038'],outfit_briarwild:['briar','#6c5038','#68a050','#f05870'],
  shield:['plank','#a06c40','#8c98a4','#ffffff'],buckler:['dented','#8c8c90','#b0b4b8','#d8d8d8'],cavern:['crag','#64748c','#a890d8','#70e8ff','gem'],bulwark:['bastion','#5c7ca8','#f0c050','#fff0a0'],
  rushguard:['crag','#b45038','#e0a060','#ffc070','chevron'],pyreguard:['kite','#5c3c40','#e08838','#ffa030','flame'],watchshield:['tower','#507098','#b0b4bc','#ffffff','gate'],brasswall4:['tower','#a86c38','#f0c458','#5ae0c0','boss','studs'],
  cellar_vanguard_chest:['cuirass','#7c5438','#e0a040','#8cc850','gem','pads'],cellar_vanguard_hands:['gauntlet','#7c5438','#e0a040','#8cc850','backgem'],cellar_vanguard_feet:['sabaton','#7c5438','#e0a040','#8cc850','cuffgem'],
  cellar_ranger_chest:['jerkin','#4c3c38','#ffc24c','#a9d860','stripes'],cellar_ranger_hands:['claw','#4c3c38','#ffc24c','#a9d860'],cellar_ranger_feet:['runner','#4c3c38','#ffc24c','#a9d860'],
  cellar_arcanist_chest:['robe','#3c7058','#e0a040','#ffb43c'],cellar_arcanist_hands:['mitt','#3c7058','#e0a040','#ffb43c','backgem'],cellar_arcanist_feet:['moon','#3c7058','#e0a040','#ffb43c'],
  court_vanguard_chest:['cuirass','#4c4680','#ffe698','#c8b0ff','eclipse','pads'],court_vanguard_hands:['plated','#4c4680','#ffe698','#c8b0ff','backgem'],court_vanguard_feet:['court','#4c4680','#ffe698','#c8b0ff'],
  court_vanguard_legs:['greaves','#4c4680','#ffe698','#c8b0ff','knees','beltgem'],court_vanguard_shoulders:['eclipseguard','#4c4680','#ffe698','#c8b0ff'],
  court_ranger_chest:['straps','#443c70','#a69af5','#ffe698'],court_ranger_hands:['grip','#443c70','#a69af5','#ffe698','backgem'],court_ranger_feet:['strider','#443c70','#a69af5','#ffe698'],
  court_ranger_legs:['hide','#443c70','#a69af5','#ffe698','beltgem'],court_ranger_shoulders:['featherguard','#443c70','#a69af5','#ffe698'],
  court_arcanist_chest:['robe','#5c4c98','#ffe698','#ff9ac0'],court_arcanist_hands:['silk','#5c4c98','#ffe698','#ff9ac0','backgem'],court_arcanist_feet:['slipper','#5c4c98','#ffe698','#ff9ac0'],
  court_arcanist_legs:['skirt','#5c4c98','#ffe698','#ff9ac0'],court_arcanist_shoulders:['capelet','#5c4c98','#ffe698','#ff9ac0']
}
// Crafted quality adds colored trim, then a gem and finally a crest.
;['#7a4b32','#4f9c58','#4d8fd6','#e8b84a'].forEach((trim,i)=>{
  const q=i+1,gem=q>3?'#c991ff':'#8fe0ff',fine=q>2?['gem']:[],best=q>3?['pads']:[]
  wornDesigns['bronzePlate'+q]=['hauberk','#b87c44',trim,gem,...fine,...best]
  wornDesigns['sunMail'+q]=['mail','#e8b048',trim,q>3?'#ff8a48':'#fff0a0','sun',...best]
  wornDesigns['nightPlate'+q]=['cuirass','#5c5478',trim,gem,...fine,...(q>3?['spikes']:[])]
  wornDesigns['trueBoots'+q]=['sabaton','#a8d0dc',trim,gem,...(q>2?['cuffgem']:[])]
  wornDesigns['mitts'+q]=['gauntlet','#d0804c',trim,gem,...(q>2?['backgem']:[])]
  wornDesigns['adamant'+q]=['greaves','#a8506c',trim,gem,...(q>2?['beltgem']:[]),...(q>3?['knees']:[])]
  wornDesigns['crestGuard'+q]=['heater','#5878a8',trim,q>3?'#c991ff':'#e8e0c8',q>3?'star':'cross',...(q>2?['studs']:[])]
  wornDesigns['runeguard'+q]=['facet','#7460a0',trim,q>3?'#ff9cf0':'#8fe0ff',...(q>1?['runes']:[]),...(q>3?['wings']:[])]
})
const wornSprites=new Map()
function hasWornArt(id){return Object.hasOwn(wornDesigns,id)}
function wornSprite(id,size){
  if(!wornSprites.has(id)){
    const [shape,body,trim,gem='#8fe0ff',...marks]=wornDesigns[id]
    let grid=blankTile()
    if(bootTiles[shape]){
      const boot=bootTiles[shape]
      stampArt(grid,boot,0,1)
      stampArt(grid,boot,8,3)
      if(marks.includes('cuffgem'))for(const [x,y] of [[2,2],[10,4]])stampArt(grid,'cce',x,y)
    }else if(gloveTiles[shape]){
      stampArt(grid,gloveTiles[shape],0,1)
      if(marks.includes('backgem'))stampArt(grid,'.cc/ccee/.ee',4,7)
    }else grid=mirrorArt([[wornTiles[shape],0],...marks.map(mark=>wornMarks[mark])])
    // Short pieces sit in the middle of the tile.
    const empty=grid.findLastIndex(row=>row.some(ink=>ink!=='.')),drop=Math.floor((15-empty)/2)
    grid=[...blankTile().slice(0,drop),...grid.slice(0,16-drop)]
    wornSprites.set(id,compileTile(grid.map(row=>row.join('')).join('\n'),relicInk(body,trim,gem)))
  }
  return `<svg width="${size}" height="${size}" ${wornSprites.get(id)}</svg>`
}


// ui/gearIcons.js






// One plain piece stands in for each slot. Empty slots use the same art, dimmed.
const slotArt={
  ranged:[bowSprite,'bow'],main:[armorySprite,'guardblade'],head:[armorySprite,'silverHelm1'],
  back:[relicSprite,'bear0'],trinket:[relicSprite,'shoalToken'],neck:[jewelSprite,'fang'],ring:[jewelSprite,'plainband'],
  chest:[wornSprite,'vest'],hands:[wornSprite,'gloves'],feet:[wornSprite,'boots'],legs:[wornSprite,'pants'],
  shoulders:[wornSprite,'guard'],off:[wornSprite,'crestGuard1']
}
function gearIcon(slot,size=40){
  const [draw,id]=slotArt[slot]
  return draw(id,size)
}

const armoryGlyphs={
  knellHammer:[
    '.......kkk......','......kgwgk.....','.....kgwwggkk...','....kgggggrgdk..',
    '....kkgrragrrdk.','.....kkgabagrdkk','......kkgagrrdgk','.....kgrkgrrdggk',
    '....kgrk.kkdggk.','...kgrk....kkk..','..kgrk..........','.kgrk...........',
    'kggk............','kbk.............','kk..............','................'],
  tideStaff:[
    '..........k..kk.','.........kgkkbk.','.........kgkbwk.','.........krkbbkk',
    '.........kgkakgk','........kggggrk.','.......kgrkkk...','......kbak......',
    '.....kgrk.......','....kgrk........','...kbak.........','..kgrk..........',
    '.kgrk...........','kggk............','kbk.............','kk..............'],
  spellstaff:[
    '..........kk....','.........kgwk...','........kbwwbk..','.......kgbaabgk.',
    '.......kgbbbbgk.','........kgbbgk..','.......kkgggk...','......kgdkkk....',
    '.....kgrk.......','....kgrk........','...kgrk.........','..kgrk..........',
    '.kgrk...........','kggk............','kgk.............','.k..............'],
  oathsteel:[
    '.............kk.','............kwk.','...........kwbk.','..........kwbak.',
    '.........kwbak..','........kwbak...','...kk..kwbak....','...kgkkwbak.....',
    '....kggbak......','.....kggkk......','....krkgggk.....','...krk.kkgk.....',
    '..krk....kk.....','.kgk............','.kk.............','................']
}
// Quartermaster silhouettes on a shared 16-pixel grid. Each order has its own trim.
const regalia={
  legs:['..kkkkkkkkkkkk..','..kggggwwggggk..','..kaabgrrgbaak..','..kbbbaaaabbbk..','..kaabbbbbbaak..','..kgggakkagggk..','..kaabkkkkbaak..','..kbbgk..kgbbk..','..kgwak..kawgk..','..kaabk..kbaak..','..kaabk..kbaak..','..kgggk..kgggk..','..kkkkk..kkkkk..'],
  shoulders:['....kk....kk....','...kgak..kagk...','..kgwbakkabwgk..','.kgbbaakkaabbgk.','kgbbaak..kaabbgk','kbaaggk..kggaabk','kgggrak..kargggk','kraagk....kgaark','kbbgk......kgbbk','kagk........kgak','kgk..........kgk','kk............kk'],
  chest:['..kkkk....kkkk..','.kbbbgk..kgbbbk.','kbbbaagkkgaabbbk','kggaaaagaaaaggak','kkkgabbggbbagkkk','..kabbgwwgbbak..','..kaabaggbbaak..','...kaaabbaaak...','...kgggrrgggk...','...kddrwwrddk...','..kabagrrgabak..','..kaakgkkgkaak..','..kkk.k..k.kkk..'],
  feet:['.kkkkk...kkkkk..','.kgbbgk..kgbbgk.','.kaabk...kaabk..','.kabbk...kabbk..','.kaagk...kaagk..','.kgggk...kgggk..','.kabbbkk.kaabbkk','.kaabbbbkkaabbbk','.kggaaaakkggaaak','.kddddddkkdddddk','..kkkkkk..kkkkk.'],
  hands:['.....kk.kk......','..kk.kbkbbkk....','..kbkkbkbbkbk...','..kabkbkbbkbk...','..kabbbbbbbk.kk.','..kaaaabbabkkbk.','...kaabggbbbak..','...kaagwwgaak...','....kabggbak....','...kgggrrgggk...','...kaaaggbbak...','...kaaaabbabk...','....kkkkkkkk....']
}
for(const role of ['vanguard','ranger','arcanist']){
  for(const [slot,grid] of Object.entries(regalia)){
    const rows=['................',...grid]
    if(slot==='chest'&&role==='arcanist')rows.splice(-2,2,'..kaabgkkgbaak..','.kaabbgkkgbbaak.','kggggggkkggggggk')
    if(!['shoulders','legs'].includes(slot)){
      armoryGlyphs[role+'_'+slot]=rows
      armoryGlyphs['vault_'+role+'_'+slot]=rows
    }
    const sun=rows.slice()
    if(slot==='chest')sun[6]='..kragwggwgark..'
    armoryGlyphs['sunrise_'+role+'_'+slot]=sun
  }
}
// Facets use the material tint from the recipe and a silhouette for each slot.
const jewelShapes={
  stone:['......kkk.......','....kkwbakk.....','...kwwbbbaak....','..kbwbbbbbaak...','.kbbwbbaaaaadk..','kabbbaaaaaddddk.','kgggggggggggggk.','.kbbaaaaaadddk..','..kbbaaaadddk...','...kbbaadddk....','....kbbaadk.....','.....kbadk......','......kdk.......','.......k........'],
  ring:['.....kkkkk......','....kwbbbak.....','...kwbbbaadk....','...kgbbaadgk....','..kgkgggggkgk...','.kggrkkkkkrggk..','kggrk.....krggk.','kgwk.......kwgk.','kggk.......kgrk.','krgk.......kgrk.','.krgk.....kgrk..','..kgrkkkkkrgk...','...krgggggrk....','....kkkkkkk.....'],
  neck:['kgk..........kgk','.kgk........kgk.','.krk........krk.','..kgk......kgk..','...kgk....kgk...','....krkkkkrk....','.....kgwwgk.....','....kgwbbagk....','...kgwbbbaagk...','...kgbbbaadgk...','....kgbaadgk....','.....kgadgk.....','......kggk......','.......kk.......'],
  trinket:['.......kk.......','......kggk......','..kk..kgwk..kk..','..kgkkgbbgkkgk..','...kgbbwwbbgk...','..kgabbwbbaagk..','kkgbbbwwwbbbggkk','kggabbwwbbbaaggk','.kkgaabbbaadgkk.','...kgaaaaadgk...','..kgkkgddgkkgk..','..kk..kggk..kk..','......kgrk......','.......kk.......']
}
const apothecaryShapes={
  bloom:['......kkk.......','...kkkwwbkkk....','..kwbbwbabbwk...','..kbbbagabbak...','...kbagwgabk....','..kwbbgggbbak...','..kbbabbabbbk...','...kkkaabkkk....','.kkk..kak...kkk.','.kwggkkrk.kkgwk.','..kaggrrkkggak..','...kkarrgakk....','.....krgkk......','.....krk........','.....kk.........'],
  fern:['...........kkk..','..........kbwk..','......kk.kbbak..','......kbkabkk...','.....kabkgkkkk..','...kkkabgkbbwk..','...kbkaggbakk...','..kabbggkkk.....','..kkkgakgggak...','.kkkagkkkakk....','.kgggkagk.......','..kkgkggak......','...kgkkakk......','..krk...........','.kkk............'],
  cap:['......kkk.......','....kkbwbkk.....','...kwwbbbwbk....','..kbbbbabbabk...','.kabbwbbbaabak..','kbaaaaaaaaadddk.','kgggggggggggggk.','.kkkkrwwrkkkk...','.....kwwrk..kk..','....kwwgrkkgbbk.','....kwgrkbggaak.','..kkkwgrkkggrk..','.kggkrrrkkrrkk..','..kkggggggkk....'],
  spire:['......kk........','.....kwbk.......','....kwbbak......','.....kabkbk.....','...kwbbkbwak....','...kaabkabk.....','..kwbbkbwbak....','...kbbkabak.....','....kkgkk..kkk..','..kk.krk.kkgwk..','.kwgkkrkkggak...','..kaggrgakk.....','...kkkrkk.......','.....kgk........','.....kk.........'],
  bell:['....kkkkk.......','...kgggagkk.....','..kgrkkkrggkk...','..krkkbbkkrgak..','..krkbbwbkkakk..','..krkbbbaak.....','..krkbbbaak.....','..kkbwbabaak....','..kbbbaaaaak....','...kkkgkgkk.....','..kk..kgk.......','.kwgkkkrk..kkk..','..kaggkrkkggwk..','...kkgrgggakk...','.....krkkk......'],
  fury:['.....kkkkkk.....','.....kgrrrk.....','....kwwgggwk....','.....kwddak.....','.....kwddak.....','....kwddddak....','...kwddabbaak...','..kwdbbbbaaaak..','..kwbbbbbbaaak..','..kbbwbbbbaaak..','..kbbbbbbbaaak..','..kabbbbbaaaak..','...kaaaaaaaak...','....kkkkkkkk....'],
  guard:['.....kkkkkk.....','.....kgrrrk.....','....kwwgggwk....','.....kwddak.....','...kkwwddakkk...','..kwddddddddak..','..kwbbbbbbbaak..','..kwbbgggbbaak..','..kbbbgwgbbaak..','..kggggwgggggk..','..kabbgggbbaak..','..kabbbaaaaadk..','..kggggggggggk..','...kkkkkkkkkk...'],
  renew:['.....kkkkkk.....','.....kgrrrk.....','....kwwgggwk....','.....kwddak.....','.....kwddak.....','.....kwddak.....','....kwbbbaak....','....kwbbbaak....','...kwbbgbaaak...','...kbbgwgbaak...','..kbbggwggbaak..','..kabbgwgbaadk..','.kaabbbgbaaaadk.','.kggggggggggggk.','..kkkkkkkkkkkk..']
}
function armoryGlyph(id,size){
  const item=globalThis.IthraData.items[id]
  const grid=item?.sprite?apothecaryShapes[item.sprite]:item?.tint?jewelShapes[item.slot||'stone']:armoryGlyphs[id]
  if(!grid)return ''
  const colors={k:'#100e18',g:'#f8c667',r:'#ae6035',d:'#713128',w:'#fffded',a:'#436fbc',b:'#89e4ff'}
  if(item?.tint)Object.assign(colors,{b:item.tint,a:item.tint.replace(/[0-9a-f]{2}/gi,v=>Math.round(parseInt(v,16)*.59).toString(16).padStart(2,'0')),d:'#36244a'})
  if(item?.sprite&&!item.potion)Object.assign(colors,{r:'#568e47',g:'#bbdb58'})
  if(id.startsWith('vanguard_'))Object.assign(colors,{a:'#576681',b:'#b1c6da',r:'#bd3331'})
  if(id.startsWith('arcanist_'))Object.assign(colors,{a:'#6942a1',b:'#bd8fee',g:'#60ebfe'})
  if(id.startsWith('ranger_'))Object.assign(colors,{a:'#235e4b',b:'#68be76',g:'#efb669'})
  if(id.startsWith('vault_vanguard'))Object.assign(colors,{a:'#803b2f',b:'#f89b5d',g:'#ffe1a0'})
  if(id.startsWith('vault_ranger'))Object.assign(colors,{a:'#1e5963',b:'#67eddf',g:'#ffc16d'})
  if(id.startsWith('vault_arcanist'))Object.assign(colors,{a:'#574080',b:'#cf9ffb',g:'#a6ffef'})
  if(id==='legend_vanguard')Object.assign(colors,{b:'#ff4535',g:'#ffa645',r:'#c4412e'})
  if(id==='tideEye')Object.assign(colors,{b:'#5dfad8',a:'#16a784',g:'#f9cd78'})
  if(id==='legend_arcanist'||id==='glassSeal')Object.assign(colors,{a:'#6333a8',b:'#d69aff',g:'#ffe1a3'})
  if(id.startsWith('sunrise_vanguard'))Object.assign(colors,{a:'#782a34',b:'#f86448',g:'#ffd77a'})
  if(id.startsWith('sunrise_ranger'))Object.assign(colors,{a:'#145e60',b:'#59e8b3',g:'#ffca75'})
  if(id.startsWith('sunrise_arcanist'))Object.assign(colors,{a:'#723f87',b:'#f789de',g:'#91ebff'})
  if(['knellHammer','tideStaff'].includes(id))Object.assign(colors,{a:'#16838c',b:'#69ffe1'})
  return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(colors).map(([key,color])=>{
    let path=''
    grid.forEach((row,y)=>[...row].forEach((v,x)=>{if(v===key)path+='M'+x+' '+y+'h1v1h-1Z'}))
    return `<path fill="${color}" d="${path}"/>`
  }).join('')}</svg>`
}

// Named relics have distinct silhouettes in the bag, reward previews and gear sheet.
Object.assign(armoryGlyphs,{
  legend_vanguard:[
    '.............kkk','............kggk','..........kkgwgk','.........krgwgrk',
    '.........kgwgrk.','.......kkgwgrk..','..kk..krgwgrk...','..kgkkkgwgrk....',
    '...kgggwgrk.....','...kgbggkk......','..krkgggrkk.....','.krdk..kkggk....',
    'kwdk.....kk.....','kgk.............','kk..............','................'],
  legend_arcanist:[
    '.........kkkkk..','........kgwwggk.','........kkbbakk.','.........kgagk..',
    '..........kwk...','.........kgbgk..','.......kkabbakk.','......kggwwgggk.',
    '.....kgakkgkkk..','....kgak..k.....','...kgak.........','..kgak..........',
    '.kgak...........','kgbk............','kgk.............','kk..............'],
  spireBand:[
    '................','....k..kk..k....','...kgkkwwkkgk...','...kggwbbwggk...',
    '...krggbbggrk...','....kggwwggk....','...kggkkkkggk...','..kggrk..krggk..',
    '..kgrk....krgk..','..kgrk....krgk..','..kgrk....krgk..','...kgkk..kkgk...',
    '....kggkkggk....','.....krggrk.....','......kkkk......','................'],
  glassSeal:[
    'k..............k','kk............kk','.kgk........kgk.','..kgk......kgk..',
    '...kgk....kgk...','....kgkkkkgk....','.....kgwwgk.....','....kgwbbwgk....',
    '...kgwbbabagk...','...kgbbaabagk...','....kgbaagk.....','.....kgbgk......',
    '......kgk.......','.......k........','................','................'],
  tideEye:[
    '................','.......kk.......','..kk..kbgk..kk..','..kbkkkggkkkbk..',
    '...kgggkkgggk...','..kgkkwwbbkkgk..','.kgkwbbkkbbakgk.','kgkwbbbkkbbaakgk',
    '.kgkabbkkbaakgk.','..kgkkaaaakkgk..','...kgggkkgggk...','..kbkkkggkkkbk..',
    '..kk..kbgk..kk..','.......kk.......','................','................']
})


// ui/dishes.js


// Drawn on the same pixel grid as catches. Small silhouettes keep food legible in the bag.
const plates={
  steak:'...rrrr/.rrpprrr/rppprwprr/rprrwrrpr/rrpppprr/.dddddd',
  roast:'....rrr/...rpppr/..rrpprr/.wwrdrd/ww..dd/w',
  rib:'..ww.w/...www/.rppprr/rprwrpr/rprwrpr/.rpppr/.ddddd',
  strip:'.....rp/...rrpr/..rpprd/.rpprd/rpprd/prrd/rd',
  crisp:'......g...g/...yy.yg.g/.gyyggyyy/..oooyoyoy/.yoooooyo/wwwwwwwwwwww/.bbbbbbbbbb/..aaaaaaaa',
  sear:'.......ggg/..oooo..g/.oydoodoo/yodoodooyo/oodoodooyo/.dddddddo/..aaaaaa',
  joint:'.........ww/....ooo.ww/...oyoyoo/..oyododo/.oyododoo/.ooooood/ww.dddd/w',
  broth:'..w....w/...w..w/..w....w/.aaaaaaa/wyygoyyyw/wooygyoow/abbbbbbbb/.abbbbbba/..aaaaaa',
  pan:'....g.g/...gyyg/..aaaaaaa/.asswwssoa/asswoooyssa/asssygysassaaa/.asssssaa..aaa/..aaaaaa',
  stew:'...w..w/..w....w/..aaaaaa/.aooryggra/abrrrrrrba/..wwwwww/..bbbbbb/...aaaa',
  skewer:'.........y/.......goy/......gog/....oodg/...oyod/..gooo/.gggg/rogg/rrr/yy',
  pie:'.....w/....w/..gg..w/..yyyyyy/.yooyyooy/yyoyoyoyyy/oooooooooo/.dddddddd/..aaaaaa',
  plank:'........gg/...ooo.ggy/.oydoyoo/oyyodoyooo.y/oooyodoooyyy/dddooddd..oy/yyyyyyyyyyyy/dddddddddddd',
  roll:'....aaaa/...awwppa/...awggwa/....aaaaa/.aaaa.bba/awwwpa.aa/awpgwa/.aaaaa/.bbbba/.aaaa',
  feast:'....g....w/..gyyg..ww/.rrygg.oo/.orrroroyo/yyddoooooggg/.rdddddggyg/wwwwwwwwwwww/.bbbbbbaaaa/..aaaaaaaa',
  chowder:'..w......y/...w....y/..w..w.y/.aaaaaaa/awywgwywwa/wwwwwwwwww/bbbbbbbbbb/.byyyyyyb/.bbbbbbbb/..aaaaaa',
  coal:'...o...y/..oyo.yo/.oooooor/oooaraaoo/rrryryrrr/.aaaaaaa/.daddyadd/..aaraaa',
  toast:'...yyyyyy/..ywwwggwy/.ywlslswwy/ywwslslwyy/ywlslswwyo/.yyyyyyoo/..oooooo',
  ruby:'...gg.y/...gyyyg/.rppwgyrr/wprrwpprrw/wwwwwwwwww/.llllllll/...bbbb/....bb/...wwww',
  lox:'....pppp/...pwrrrp/..pwrpwrp/.pwrpwrpp/pwrrpwrpg/pppppppgg/.gggggyy/..gg',
  dumpling:'.....ww/....wlww/...wllwlw/..wwwwwwww/..llbllbll/.www..www/wwllwwlwlw/wwwwwlwwwww/lllllllllll/.bbbbbbbbb',
  curry:'......ww/.....wlww/.ggywwwwww/goyggwwwlww/ryyyyoollll/oooooorbbbb/wwwwwwwwwww/.bblllllbb/..bbbbbbb',
  cutlet:'....yy..g/...yyyg.gg/..aaaaaa/.alllwlba/awplpllbba/awplplllba/awplpwwlba/.abbbbbba/..aaaaaa',
  stars:'.....w.....y/.y..wyw...yyy/.....w.....y/...ygggyy/...gwyywg/..yypwwpyy/.llyppppyll/wllvyyyyvllw/.vvvvvvvvvv/..yyyyyyyy/...vvvvvv/....yyyy'
}
const colors={a:'#211829',b:'#38717c',l:'#99deed',w:'#fff4ce',g:'#84be43',y:'#ffcf52',o:'#d77b29',r:'#b93730',p:'#ff9075',d:'#713329',v:'#9051d2',s:'#9c5541'}
const platePaths={}
function dishSprite(key,size){
  const paths=platePaths[key]??=compileTile(plates[key].replaceAll('/','\n'),colors)
  return `<svg width="${size}" height="${size}" ${paths}</svg>`
}


// ui/runeArt.js

const runeMaps={
  spire:['b58cff','.....w...../..s.wmw.s../...wmms..../..wmmmsd.../..smmssd.../...sssd..w./.w..sd...../..gggggg.../.ghhhhhhg../gggggggggg.'],
  dust:['dba1ff','...w.....s./..wmw....../...s..w..../.w...wmw.../.....ms..w./..wwmms..../.wmmssmms../wmmsmmssssd/.ddddddddd.'],
  shard:['70dcff','......ww../.....wmw../....wmms../...wmmms../..wmmmsd../..wmmssd../.wmmssd.../.wmssd..../.mssd...../.sd.......'],
  core:['cc84ff','...gggg.../..gssssg../.gswmmmsg./gsmwwmmmsg/gsmwwmmmsg/gsmmmmmmsg/.gssmmssg./..gssssg../...gggg...'],
  edge:['ff9068','.......ww/......wmw/.....wmsd/....wmsd./.g.wmsd../..gmsd.../...gg..../..h..g.../.g.......'],
  guard:['74e9c2','ggggggggg/gmsmwmsmg/gssmwmsmg/gssmwmsmg/.gsmsmsg./.gsmsmsg./..gsssg../...gsg.../....g....'],
  eye:['77cfff','....g..../..ggggg../.gswwmsg./gswmmsmsg/gsmmdmmsg/.gssmssg./..ggggg../....g....'],
  star:['ffcf55','....w..../.g.wmw.g./..gmmmg../.wmmwmmw./wmmwwwmmw/.wmmwmmw./..gmmmg../.g.wmw.g./....w....'],
  ward:['a590ff','....w..../...wmw.../..wmsmw../.wms.smw./.ms.w.sm./.smwwwms./..smmms../...sss.../....g....']
}
const runeTiles={}
function runeSprite(key,size){
  const [ink,map]=runeMaps[key]
  runeTiles[key]??=compileTile(map.replaceAll('/','\n'),{m:'#'+ink,w:'#fff8e6',s:'#655199',d:'#33244f',g:'#ecb75a',h:'#93562d'})
  return `<svg width="${size}" height="${size}" ${runeTiles[key]}</svg>`
}


// ui/common.js










const el=id=>document.getElementById(id)
const shapes={
  compass:'M12 3a9 9 0 1 1-.01 0M16 8l-2.8 5.2L8 16l2.8-5.2Z',
  bag:'M5 10a7 7 0 0 1 14 0l2 10H3ZM9 5V2h6v3M7 14h10v6',
  pick:'M3 21 17 7M7 3q11-1 14 14L7 3Z',
  shop:'M4 10v11h16V10M2 9l2-6h16l2 6q-2 4-5 1-3 3-5 0-3 3-5 0-3 3-5-1ZM9 21v-6h6v6',
  star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
  lock:'M6 11h12v10H6ZM8 11V8a4 4 0 1 1 8 0v3',
  trail:'M2 19 9 5l4 8 3-5 6 11M6 12l3 2 2-3M7 21h10',
  tower:'M5 21h14l-2-12H7ZM7 9 4 6V3h3v2h3V3h4v2h3V3h3v3l-3 3M10 21v-5q2-3 4 0v5M12 11v1',
  menu:'M3 5h18M3 12h18M3 19h18',right:'M5 12h14m-6-6 6 6-6 6',
  pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',clock:'M12 2a10 10 0 1 1-.01 0M12 6v6l4 2',
  pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13ZM12 6a3 3 0 1 0 .01 0',
  x:'M5 5l14 14M5 19 19 5'
}


const emblems = ['adventuring','world','dungeons','wayfinding','mining','fishing','cooking','smithing','inventory','equipment','city','quest','trophy','book','gem','settings']

// Menu pictures drawn by tools/atlas/icons.py, and older small names shown with the matching emblem.
const drawnIcons={'ui-woodcutting':'ui-woodcutting','ui-herbalism':'ui-herbalism','ui-carpentry':'ui-carpentry','ui-alchemy':'ui-alchemy','ui-enchanting':'ui-enchanting',helm:'ui-hero',save:'ui-save',seal:'ui-seal'}
const emblemNames={'ui-jewels':'ui-gem',book:'ui-book',scroll:'ui-quest',gear:'ui-settings'}
function icon(name,size=20) {
  if(name?.startsWith('rune-'))return runeSprite(name.slice(5),size)
  if(name==='pet-bellvault')return icon('pell.png',size)
  if(name==='pet-cellar')return icon('treacle.png',size)
  if(name?.startsWith('pet-'))return petSprite(name.slice(4),size)
  if(name?.startsWith('wood-bow_'))return bowSprite(name.slice(5),size)
  if(name?.startsWith('wood-'))return timberSprite(name.slice(5),size)
  if(drawnIcons[name])return `<img class="emblemArt" width="${size}" height="${size}" alt="" src="art/${drawnIcons[name]}.png">`
  name=emblemNames[name]||name
  const pos = name?.startsWith('ui-') ? emblems.indexOf(name.slice(3)) : -1
  if(pos>=0) return `<span aria-hidden="true" class="emblem38" style="width:${size}px;height:${size}px;background-position:${pos%4*100/3}% ${Math.floor(pos/4)*100/3}%"></span>`
  if(name?.startsWith('dish-'))return dishSprite(name.slice(5),size)
  if(name?.startsWith('fish-'))return fishSprite(name.slice(5),size)
  if(name?.startsWith('bar-')){
    const metal=({1:'#e78d50',5:'#a2abb9',6:'#ba7539',10:'#768192',15:'#dce4ef',20:'#ffc744',25:'#75d1cd',30:'#a3ddff',35:'#7ac080',40:'#806f8f',45:'#b45f75',50:'#c897ef',55:'#56bdff',60:'#ff694c'})[name.slice(4)]
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="${metal}" stroke="#161321" d="M1 14 4 9 15 4 21 6 23 12 10 20 1 17Z"/><path fill="#fff7" d="M4 9 15 5 20 6 10 11Z"/><path fill="#21133277" d="M10 12 20 7 22 12 10 19Z"/></svg>`
  }
  if(name?.endsWith('.png'))return `<img class="pixel" width="${size}" height="${size}" alt="" src="art/${name}">`
  if(name?.startsWith('gear-')&&hasBowArt(name.slice(5)))return bowSprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasJewelArt(name.slice(5)))return jewelSprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasArmoryArt(name.slice(5)))return armorySprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasWornArt(name.slice(5)))return wornSprite(name.slice(5),size)
  if(name?.startsWith('gear-')&&hasRelicArt(name.slice(5)))return relicSprite(name.slice(5),size)
  if(name?.startsWith('gear-')){const item=globalThis.IthraData.items[name.slice(5)];return armoryGlyph(name.slice(5),size)||gearIcon(item.slot,size)}
  if(['compass','bag','pick','anvil','shop','star','pelt','tusk'].includes(name))
    return `<img class="pixel" width="${size}" height="${size}" alt="" src="art/${name}.png">`

  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?3:1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]||shapes.star}"/></svg>`
}
const shortNumbers=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1})
function fmt(n,compact=true) {
  return compact && n>=1000?shortNumbers.format(n):n.toLocaleString('en-US')
}
function coins(n,compact=true,full=false) {
  return '<span class="coins" title="'+fmt(n,false)+' copper">'+splitCoins(n).map((v,i)=>
    !v&&!full&&(n||i!==2)?'':`<span aria-label="${v} ${['gold','silver','copper'][i]}">${fmt(v,compact)}<i class="coin c${i}"></i></span>`
  ).join('')+'</span>'
}
function timeText(ms) {
  const sec=Math.floor(ms/1000)
  return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map((n,i)=>n?n+'hms'[i]:'').filter(Boolean).join(' ')||'0s'
}
function bar(id,ratio) {
  el(id).style.width=(ratio*100)+'%'
  el(id).parentNode.setAttribute('aria-valuenow',Math.floor(ratio*100))
}
let toastId,prizeUntil=0,prizeTier=0
function toast(text,tier=0) {
  if(Date.now()<prizeUntil && tier<prizeTier)return
  const durationMs=tier>=4?9000:tier===3?5500:3300
  prizeTier=tier
  prizeUntil=tier>=3?Date.now()+durationMs:0
  el('toast').className=tier?'rewardToast tier'+tier:''
  clearTimeout(toastId)
  el('toast').textContent=text
  el('toast').hidden=false
  toastId=setTimeout(()=>el('toast').hidden=true,durationMs)
}
// Books can draw into the page instead of the dialog, so tabs open in place.
let bookPage=null,bookShown=''
function drawBookPage(name,draw){
  bookPage=name
  try{draw()}finally{bookPage=null}
}
function modal(title,html) {
  if(bookPage){
    const node=el('records'),markup=`<div class="recordPage" data-view="${bookPage}"><h1 class="recordTitle">${title}</h1>${html}</div>`
    if(bookShown===markup)return
    const open=!!node.querySelector?.('details')?.open
    node.innerHTML=bookShown=markup
    const fold=open&&node.querySelector('details')
    if(fold)fold.open=true
    return
  }
  const box=el('dialog')
  box.innerHTML=`<div class="between"><h2 id="modalHeading">${title}</h2><button class="plain" data-close aria-label="Close">${icon('x')}</button></div>${html}`
  if(!box.open) box.showModal()
}


// systems/quests.js


// Lifetime action counts include offline batches. Take a baseline only on acceptance.
function questCount(s,q){
  return q.actions.reduce((total,id)=>total+s.counts[id],0)
}
function questStatus(s,id,q){
  if(q.requires&&!q.requires.some(key=>s.quests[key]==='done'))return {stage:'locked',count:0}
  const start=s.quests[id]
  if(start===undefined)return {stage:'offer',count:0}
  if(start==='done')return {stage:'done',count:q.goal}
  const count=Math.min(q.goal,Math.max(0,questCount(s,q)-start))
  return {stage:count===q.goal?'ready':'active',count}
}
const questTally=(q,count)=>q.whole&&q.goal>99?Math.floor(100*count/q.goal)+'%':count+' / '+q.goal
// The board offers work close to your level. Accepted quests stay visible at any level.
function questNeeds(d,q){
  const a=d.actions[q.actions[0]]
  return {skill:a.skill,level:a.foe?.level||a.level||1}
}
function questInReach(s,d,q){
  const need=questNeeds(d,q)
  return level(s.xp[need.skill],false,need.skill)>=need.level-2
}
function questAction(s,data,id,verb){
  const q=data.quests[id]
  if(!Object.hasOwn(data.quests,id))return false
  const {stage}=questStatus(s,id,q)
  if(verb==='accept'&&stage==='offer'){
    // Fort chapters count all work on their building, even from before the quest.
    s.quests[id]=q.whole?0:questCount(s,q)
  }else if(verb==='claim'&&stage==='ready'){
    s.quests[id]='done'
    s.copper+=q.copper
    storeItem(s,data,q.item,q.quantity)
  }else return false
  return true
}

// A region seal uses lifetime hunts, while each story objective starts on acceptance.
function regionProgress(s,d,key){
  const area=d.zones[key],chapter=d.campaign[key]
  const goals=area.hunts.map(monster=>{
    const f=d.monsters[monster],id=f.huntId||monster,goal=f.boss?1:f.elite?2:chapter.kills
    return {id,goal,count:Math.min(goal,s.counts[id])}
  })
  const next=chapter.steps.find(id=>s.quests[id]!=='done')
  const story=next?chapter.steps.indexOf(next):chapter.steps.length
  const total=goals.length+chapter.steps.length
  const done=story+goals.filter(g=>g.count===g.goal).length
  return {next,story,goals,done,total,complete:done===total,claimed:s.seals.includes(key)}
}
function claimRegion(s,d,key){
  if(!Object.hasOwn(d.campaign,key))return false
  const progress=regionProgress(s,d,key)
  if(!progress.complete||progress.claimed)return false
  s.seals.push(key)
  s.copper+=d.campaign[key].purse
  return true
}

function newlyReady(s,d,result){
  for(const [id,q] of Object.entries(d.quests)){
    if(q.actions.includes(result.id)&&questStatus(s,id,q).stage==='ready'&&
      questCount(s,q)-result.count<s.quests[id]+q.goal)return q.title
  }
}


// systems/organizer.js




const newOrganizer=()=>({queue:[],scheduled:false,tabs:[],locked:[],loadouts:{},reserves:{}})
function validOrder(d,id,n){
  return typeof id==='string'&&Object.hasOwn(d.actions,id)&&Number.isSafeInteger(n)&&n>=1&&n<=999999
}
function readOrganizer(s,v,d,guard){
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
function changeLoadout(s,d,role,size){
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

function returnGear(s,d,role){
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

function heroStats(s,d,role){
  const active=role===s.role,hero=s.reserves[role]
  const set=active?s.equipped:s.loadouts[role]
  const xp=active?s.xp.adventuring:hero.xp
  const view={...s,role,job:s.training[role].selected}
  const {health}=fightStats(null,xp,attributes(set,d,view))
  return {xp,health,hp:health-(active?s.hunt.injury:hero.injury),slots:Object.values(set).filter(Boolean).length}
}
function protectedItem(s,id){
  return s.locked.includes(id)||Object.entries(s.loadouts).some(([role,set])=>role!==s.role&&Object.values(set).includes(id))
}
function saleOffer(s,d,rarity,kind){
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
function sellOffer(s,d,offer){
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
function planBatch(s,d,recipe,amount){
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


// systems/highmere.js




// Leave locked stacks, the current recipe and queued ingredients untouched.
function materialIssue(s,d,id,amount){
  if(protectedItem(s,id))return 'Locked'
  if(s.items[id]<amount)return 'Need '+(amount-s.items[id])
  if(s.running&&d.actions[s.active]?.inputs?.[id])return 'In use'
  if(s.queue.some(step=>d.actions[step.id].inputs?.[id]))return 'Queued ingredient'
  return ''
}
function guildOrder(s,d,id){
  const order=contract(s,d,id)
  if(!order)return null
  const {key,pay,amount,rep,serial}=order
  const required=d.actions[id].level
  const issue=level(s.xp[key],false,key)<required?'Requires Lv. '+required:
    Math.max(s.copper+pay,(s.town.rep[key]||0)+rep,serial+1)>balance.xpLimit?'At limit':
    materialIssue(s,d,id,amount)
  return {...order,issue}
}
function deliverOrder(s,d,id,serial){
  const o=guildOrder(s,d,id)
  if(!o||o.issue||serial!==o.serial)return false
  s.items[id]-=o.amount
  s.copper+=o.pay
  s.town.rep[o.key]=(s.town.rep[o.key]||0)+o.rep
  s.town.deliveries[o.key]=serial+1
  return true
}

function purchaseProject(s,d,id){
  const offer=projectOffer(s,d,id)
  if(!offer||offer.issue)return false
  s.copper-=offer.price
  if(offer.materials){
    for(const [item,n] of Object.entries(offer.materials))s.items[item]-=n
    s.town.built.push(id)
    for(const item of Object.keys(s.overflow))collectStack(s,d,item)
  }else s.town.charters.push(id)
  return true
}
function projectOffer(s,d,id){
  const buildings=d.hall.buildings
  if(Object.hasOwn(buildings,id)){
    const p=buildings[id],materials=Object.entries(p.materials)
    const issue=s.town.built.includes(id)?'Built':
      p.requires&&!s.town.built.includes(p.requires)?'Build '+buildings[p.requires].name:
      s.copper<p.price?'Need more coin':materials.some(([k,n])=>materialIssue(s,d,k,n))?'Check supplies':''
    const detail=p.slots?'+'+p.slots+' bag slots · Opens all workshop paths':
      '+'+p.xp+'% XP · '+p.skills.map(k=>d.skills[k].name).join(', ')
    return {...p,issue,detail}
  }
  if(!Object.hasOwn(d.hall.charters,id))return null
  const p=d.hall.charters[id]
  const owned=s.town.charters.includes(id)
  return {...p,issue:owned?'Owned':s.copper<p.price?'Need more coin':''}
}


// systems/legacy.js




function freshLegacy(){
  return {ranks:{},stories:{},disciplines:{},mounts:[],mount:null,rank:0}
}
function readLegacy(raw,d){
  if(raw===undefined)return freshLegacy()
  const check=ok=>{if(!ok)throw Error('Invalid legacy record.')}
  const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
  const x=freshLegacy(),l=d.legacy
  check(record(raw)&&valid(raw.rank,l.ranks.length-1))
  x.rank=raw.rank
  for(const key of ['ranks','stories','disciplines'])check(record(raw[key]))
  for(const [key,n] of Object.entries(raw.ranks)){
    check(Object.hasOwn(l.factions,key)&&valid(n,l.standings.length))
    x.ranks[key]=n
  }
  for(const [role,p] of Object.entries(raw.stories)){
    check(Object.hasOwn(l.stories,role)&&record(p)&&valid(p.stage,3))
    check(valid(p.count,[l.story.kills,0,l.story.clears,0][p.stage]))
    x.stories[role]={stage:p.stage,count:p.count}
  }
  for(const [key,p] of Object.entries(raw.disciplines)){
    check(Object.hasOwn(l.disciplines,key)&&record(p)&&valid(p.path,1))
    check(Array.isArray(p.practice)&&p.practice.length===2&&p.practice.every(n=>valid(n,balance.xpLimit)))
    check(valid(p.pending??0,balance.xpLimit))
    x.disciplines[key]={path:p.path,practice:[...p.practice],pending:p.pending??0}
  }
  check(Array.isArray(raw.mounts))
  for(const id of raw.mounts){
    check(typeof id==='string'&&Object.hasOwn(l.mounts,id)&&!x.mounts.includes(id))
    x.mounts.push(id)
  }
  check(raw.mount===null||x.mounts.includes(raw.mount))
  x.mount=raw.mount
  return x
}

function legacyStanding(s,d,key){
  const rep=Object.entries(d.legacy.factions[key].tasks).reduce((sum,[id,n])=>sum+s.counts[id]*n,0)
  const rank=s.legacy.ranks[key]||0
  return {rep,rank,next:d.legacy.standings[rank]}
}
function legacyScore(s,d){
  const x=s.legacy,skills=Object.values(x.disciplines)
  return {
    'Faction ranks':Object.values(x.ranks).reduce((a,b)=>a+b,0),
    'Specializations':skills.length,
    'Mastered paths':skills.reduce((n,p)=>n+p.practice.filter(v=>v>=d.legacy.trade.mastery).length,0),
    'Legendary weapons':4*Object.values(x.stories).filter(p=>p.stage===3).length,
    'Mounts':x.mounts.length,
    'Level 60 classes':2*Object.values(s.training).filter(p=>level(p.xp,false,'class')>=60).length
  }
}
function legacyPoints(s,d){
  return Object.values(legacyScore(s,d)).reduce((a,b)=>a+b,0)
}
function mountReady(s,d,key){
  const m=d.legacy.mounts[key]
  if(m.rank)return s.legacy.rank>=m.rank
  if(m.faction)return s.legacy.ranks[m.faction]===d.legacy.standings.length
  return Object.entries(m.wins).every(([k,n])=>(s.raids?.wins?.[k]||0)>=n)
}
function storyIssue(s,d,role){
  const l=d.legacy,t=l.stories[role],phase=s.legacy.stories[role]
  if(phase?.stage===3)return 'Completed'
  if(s.role!==role)return 'Select '+d.classes[role].name
  if(level(s.xp.adventuring,false,'adventuring')<60)return 'Combat 60 required'
  if((s.legacy.ranks[t.faction]||0)<l.story.rank)return 'Trusted rank required'
  if(!phase)return ''
  if(phase.stage===1)return materialIssue(s,d,t.material,l.story.materials)
  return phase.count<(phase.stage===0?l.story.kills:l.story.clears)?'In progress':''
}

// This hook runs after the main payout, before items enter the bag. Sum across
// the mastery boundary so idle batches pay exactly as individual actions do.
function legacyPay(s,d,id,count,pay){
  if(!s.legacy||!d.legacy)return
  if(d.actions[id].fort)return
  const a=d.actions[id],l=d.legacy,x=s.legacy,t=l.trade,p=x.disciplines[a.skill]
  const phase=x.stories[s.role],cfg=l.story
  if(phase?.stage===0&&id===l.stories[s.role].boss)phase.count=Math.min(cfg.kills,phase.count+count)
  if(phase?.stage===2&&id===cfg.final)phase.count=Math.min(cfg.clears,phase.count+count)
  if((a.foe?.level||a.level||1)<20)return
  let bonus=x.rank*count
  if(p){
    const from=p.practice[p.path],to=Math.min(balance.xpLimit,from+count)
    p.practice[p.path]=to
    const veteran=Math.max(0,to-Math.max(from,t.mastery))
    const marks=n=>Math.floor(n/t.steps)+Math.floor(Math.max(0,n-t.mastery)/t.steps)
    // Keep byproducts at the lodge until collected. A returned ingredient
    // must never extend one recipe only when simulated tick by tick.
    if(p.path===1)bonus+=t.pay*(count+veteran)
    else p.pending=Math.min(balance.xpLimit,p.pending+marks(to)-marks(from))
  }
  bonus=Math.max(0,Math.min(bonus,balance.xpLimit-s.copper))
  pay.copper+=bonus
  s.copper+=bonus
}

function legacyDo(s,d,op,key,arg){
  const x=s.legacy,l=d.legacy,changed='Progress changed. Check the requirements.'
  if(op==='advance'){
    const next=l.ranks[x.rank+1]
    if(!next||legacyPoints(s,d)<next[0]||key!==String(x.rank))return changed
    x.rank++
    return 'Legacy rank earned · '+next[1]
  }
  if(op==='pledge'&&Object.hasOwn(l.factions,key)){
    const {rep,rank,next}=legacyStanding(s,d,key)
    if(!next||rep<next[0]||arg!==String(rank))return changed
    const item=l.factions[key].cache
    if(s.items[item]+(s.overflow[item]||0)+next[2]>balance.xpLimit)return 'Item limit reached'
    storeItem(s,d,item,next[2])
    x.ranks[key]=rank+1
    return next[1]+' · +'+next[2]+' '+d.items[item].name
  }
  if(op==='quest'&&Object.hasOwn(l.stories,key)){
    const t=l.stories[key],p=x.stories[key],issue=storyIssue(s,d,key)
    if(issue||arg!==String(p?.stage??-1))return issue||changed
    if(p?.stage===1)s.items[t.material]-=l.story.materials
    if(p?.stage===2){
      const id='legend_'+key
      storeItem(s,d,id,1)
      if(!s.locked.includes(id))s.locked.push(id)
    }
    const stage=(p?.stage??-1)+1
    x.stories[key]={stage,count:0}
    return stage===3?t.item+' · '+(s.overflow['legend_'+key]?'In overflow':'In inventory'):t.name+' · Chapter '+(stage+1)
  }
  if(op==='ride'&&Object.hasOwn(l.mounts,key)){
    if(!x.mounts.includes(key)){
      if(!mountReady(s,d,key))return changed
      x.mounts.push(key)
    }
    x.mount=x.mount===key?null:key
    return x.mount?'Riding '+l.mounts[key].name:'Travelling on foot'
  }
  if(op==='collect'&&Object.hasOwn(l.disciplines,key)){
    const p=x.disciplines[key],item=l.disciplines[key][2]
    if(!p?.pending||s.items[item]+(s.overflow[item]||0)+p.pending>balance.xpLimit)return changed
    const n=p.pending
    storeItem(s,d,item,n)
    p.pending=0
    return '+'+n+' '+d.items[item].name+(s.overflow[item]?' · In overflow':'')
  }
  if(op==='learn'&&Object.hasOwn(l.disciplines,key)&&['0','1'].includes(arg)){
    const p=x.disciplines[key],fee=p?l.trade.fee:0
    if(p?.path===Number(arg)||level(s.xp[key],false,key)<l.trade.level||s.copper<fee)return changed
    s.copper-=fee
    x.disciplines[key]={path:Number(arg),practice:p?.practice||[0,0],pending:p?.pending||0}
    return d.skills[key].name+' · '+l.disciplines[key][arg]
  }
  return changed
}


// ui/journey.js






function expeditionHud(s,d){
  const {ratio,detail}=raidProgress(s,d),a=d.raids[s.raids.active]
  el('zone').textContent=a.party?'Raid team':'World boss'
  el('current').textContent=a.name
  el('follow').title='View expedition'
  el('timer').textContent=detail
  el('progress').style.transform='scaleX('+ratio+')'
  el('progress').parentNode.setAttribute('aria-valuenow',Math.floor(ratio*100))
  el('rates').textContent=s.raids.runs+' wins · '+(s.raids.repeat?'Repeating':'Single run')
  const stop=el('pause')
  stop.hidden=false
  stop.innerHTML=icon('x',16)
  stop.title='Withdraw and lose current attempt'
  stop.setAttribute('aria-label',stop.title)
}

// All prompts come from saved progress. Opening a destination never starts a fight.
function journeyPage(s,d){
  const rank=level(s.xp.adventuring,false,'adventuring')
  const routes=level(s.xp.wayfinding,false,'wayfinding')
  const current=d.zones[s.zone]
  const zone=current&&rank<=current.range[1]&&rank>=current.range[0]?current:
    Object.values(d.zones).filter(z=>z.range[0]<=rank).sort((a,b)=>b.range[0]-a.range[0])[0]
  const roster=Object.entries(d.classes).map(([id,c])=>{
    const hero=s.training[id],xp=id===s.role?s.xp.adventuring:s.reserves[id]?.xp||0
    const {rank,ratio}=xpProgress(xp,false,'adventuring')
    const job=hero&&c.jobs[hero.selected]
    return `<button data-page="${hero?'classes':'city'}" data-stall="training">
      <img class="pixel" width="38" height="38" alt="" src="art/${id}.svg"><span>${c.name}<small>${hero?(job?.name||'In training'):'Recruit in Highmere'}</small></span>
      <b>${hero?'Lv. '+rank:'+'}</b><i style="width:${hero?100*ratio:0}%"></i></button>`
  }).join('')
  const link=(key,title,detail,attrs)=>`<button ${attrs}>${icon(key,29)}<span>${title}<small>${detail}</small></span>${icon('right',14)}</button>`
  const goals=[]
  if(!s.role)goals.push(link('helm','Choose a hero','Your first class is free','data-page="classes"'))
  const tasks=Object.entries(d.quests).map(([key,q])=>({...questStatus(s,key,q),q}))
  const pending=tasks.find(t=>t.stage==='ready')||tasks.find(t=>t.stage==='active')
  if(pending){
    const {stage,q,count}=pending
    goals.push(link('ui-quest',q.title,stage==='ready'?'Return for your reward':count+' / '+q.goal+' completed',q.local?'data-area-key="'+q.local+'"':'data-page="city" data-stall="quests"'))
  }else if(tasks.some(t=>t.stage==='offer'&&!t.q.local&&questInReach(s,d,t.q)))goals.push(link('ui-quest','Visit the quest board','New work in Highmere','data-page="city" data-stall="quests"'))
  if(rank<60)goals.push(link('ui-world','Explore '+zone.name,'Combat '+zone.range.join('–'),'data-hunts-key="'+Object.keys(d.zones).find(k=>d.zones[k]===zone)+'"'))
  if(routes<60)goals.push(link('compass','Train Adventuring','Level '+routes+' / 60 · unlock dungeon routes','data-page="home"'))
  if(!s.counts.cellar&&rank>=50&&rank<60)goals.push(link('ui-dungeons','The Amber Cellar',s.quests.briarwild3==='done'?'Six rooms · Combat 50':'Finish Prune the Crown in the Northroad','data-page="dungeons" data-mode="normal"'))
  if(!s.counts.court&&rank===60)goals.push(link('ui-dungeons','The Sunless Court',s.quests.zenith3==='done'?'Requires Adventuring 60':'Finish Let Evening Fall in the Northroad','data-page="dungeons" data-mode="normal"'))
  const target=s.raids.active||(rank<45?'flood':!s.counts.court?'veil':'spire')
  goals.push(link('boss-crown.png',d.raids[target].name,(target==='spire'?'Raid · Three heroes':'World boss · Solo')+' · Lv. '+d.raids[target].level,'data-expedition="'+target+'"'))
  const stamps=Object.keys(s.honours).length
  return `<div class="journeyWrap">
    <div class="journeyArt" style="background-image:linear-gradient(90deg,#08101ef5,#08101e88 50%,transparent),url(art/${zone.art}.png)">
      <small>AELVAR &nbsp; / &nbsp; ${s.seals.length} REGION SEALS</small>
      <h1>Your journey</h1><p>${s.role?d.classes[s.role].name+' · Combat '+rank:'Begin your first expedition'}</p>
      <button class="primary" data-page="hunts">${icon('ui-adventuring',23)} Combat</button>
    </div>
    <div class="journeyGrid"><section><h2>Next objectives</h2>${goals.join('')}</section>
    <section><h2>Hero roster <small>${Object.keys(s.training).length} / 3</small></h2>${roster}</section>
    <section><h2>Legacy</h2>
      ${link('ui-trophy',fmt(legacyPoints(s,d),false)+' legacy points','Factions, weapons and mounts','data-page="legacy"')}
      ${link('ui-book','Achievements',stamps+' / '+Object.keys(d.achievements).length+' earned','data-folio="awards"')}
      ${link('ui-dungeons','Expeditions',s.raids.clears+' victories · '+s.raids.losses+' defeats','data-page="raids"')}
    </section>
    <section><h2>Professions</h2><div class="journeyTrades">${Object.keys(d.tools).map(k=>`<button data-page="${k}" title="${d.skills[k].name}">${icon('ui-'+k,24)}${d.skills[k].name}<b>${level(s.xp[k],false,k)}</b></button>`).join('')}</div></section>
    </div></div>`
}


// ui/mounts.js


// Original 24-pixel stable portraits. All silhouettes share the same saddle trim.
const stablePixels={
pony:`....b..h................
....rbhbb...............
...brhbbbb..............
...yhwaabb..............
..hhkkhaabb.............
.ohhhhaaabb..by.........
.ahhyhhaahhbbrrb...bbb..
.ooyy.ahhhhryyrrhhbrrbb.
......hahharyyrhhha.brrb
......oaaahbrrbhhoo..brb
.......oaooaaahhao...bbb
.......ah.o...a.ah....rb
......ah..o...o..ah...bb
......kk.kk..kk..kk.....`,
hart:`...y..y..y..y...........
...yy.y..yy.y...........
....yyyy..yyy...........
.......yy.y.............
.....lggyyyglg..........
.....glwhhgll...........
.....whkkhga............
....wwwhhhag.....y....ll
...kkwwajhaaabbbbrggllg.
......wwjjaagryyrggllg..
.......wwhaagrrrggagg...
........wagggaagggaa....
........gh.a....a.ga....
........gh.a....a..g....
........a..a....a..a....
.......yy.yy...yy..yy...`,
ram:`......yyyyy.............
....yyohhhoy...hhh......
...yohyyyyhoyhhwwwhaa...
...ohyyohhoyhwawwhaahh..
..ohwyohhoyhhaarrrrwwha.
..hwkkhyyohhaarryyrwwwha
.hhwwhhhoahharryyrrwwwhh
.ookwwoooaahhwrrrrwwhhaa
..oohahowwhaawhhhhhhaao.
.....aoaahhaaaahhaaaaa..
......ao.aao....aaa.aa..
......yo.ayo....ayo..yo.
......kk.kk.....kk...kk.`,
ray:`...............w......
..............wc......
.....w.......wcct.....
.....wc.....wccct.....
.....wcctttcccct......
....wcwccccctttb......
...wccctcyyrrrbt...w..
..wctwctryyyrrttwwwc..
..ctkkttrrrrttctttt...
.wwwwwwctbbttccccctb..
...twwwwwwcttbbb..ttt.
.......tcwwcctb.....tc
..........tccct.......
...........tccc.......
.............tcc......
................c.....`,
wyrm:`..............b.........
.............br......b..
............brro....br..
.......yy..brroob..brob.
...h..yo..brboorobrboor.
...hyyo..brbrrrrobrbrb..
..hhhoorbrbrrrbrrbrb....
.hykyrroorryyb..rrb...y.
hhrrrroooryyrrb....y.oo.
oookkhhorrbrrroooboobo..
....hhyhooooooorrrroo...
....ahhhyoooooorbb......
......oohhbbbboo........
......ao.ah...oa........
.....yy..yy..yyy........`,
crab:`..o.................o...
.oh..o.......bbb..o..ho.
ooh.oh..rbbbrhhrb.ho.hoo
ohhoohbbyggyyhhybbhoohho
.ooohbhhryyrryyrrbhohoo.
..ao.hwwhrbrbbrrhwwhao..
...aoowkroooooorkwooa...
..ooaahhhhhhhhhhhhaaoo..
.oh.aoooyyoyoyyoooaa.ho.
.h.o.aaooooooooaaaa.o.h.
..oh.ho.aaaaaa.oh..ho...
..h..h..oh..ho..h...h...
.......oh....ho.........`
}
const stableImages=new Map()
function mountArt(id,size=84){
  if(!Object.hasOwn(stablePixels,id))return ''
  if(!stableImages.has(id))stableImages.set(id,compileTile(stablePixels[id],{
    w:'#fff8df',y:'#ffcd51',r:'#bd3b4e',o:'#d8773a',b:'#432d59',h:'#efb77d',a:'#824637',
    l:'#aed66e',g:'#3c9260',j:'#207465',c:'#6ce7da',t:'#416eb1'
  }))
  return '<svg class="stableArt" width="'+size+'" height="'+size+'" '+stableImages.get(id)+'</svg>'
}


// ui/legacy.js





let legacyTab='factions'
const legacyTabs={factions:'Factions',weapons:'Legendaries',stable:'Mounts',trades:'Specializations',house:'Account'}
const legacyMeter=(n,max)=>`<div class="lgMeter"><i style="width:${Math.min(100,n*100/max)}%"></i></div>`
const legacyButton=(op,key,text,arg='',disabled=false)=>`<button data-legacy="${op}" data-lg-key="${key}" data-lg-value="${arg}" ${disabled?'disabled':'class="primary"'}>${text}</button>`
function legacyRoute(d,id,label){
  const a=d.actions[id]
  const link=a.rooms?'data-page="dungeons" data-mode="'+(id.startsWith('heroic_')?'heroic':'normal')+'"':a.region?'data-area-key="'+a.region+'" data-gather-site="yes"':'data-hunts-key="'+a.zone+'"'
  return `<button ${link}>${label||a.foe?.name||a.name}<span aria-hidden="true">↗</span></button>`
}
function legacyFactions(s,d){
  const l=d.legacy
  return `<p>All earlier hunts, expeditions and clears count. Collect each rank in order to earn materials, unlock a weapon story and tame a mount.</p>
    <div class="lgGrid">${Object.entries(l.factions).map(([id,f])=>{
    const {rep,rank,next}=legacyStanding(s,d,id),material=d.items[f.cache]
    const story=Object.values(l.stories).find(t=>t.faction===id)
    const mount=Object.entries(l.mounts).find(([,m])=>m.faction===id)
    return `<article><div class="lgTitle">${icon(f.icon,40)}<div><small>${l.standings[rank-1]?.[1]||'Stranger'}</small><h2>${f.name}</h2></div></div>
      <p>${f.line}</p>
      <section><div class="between"><b>${fmt(rep,false)} rep</b><small>${next?next[1]+' · '+fmt(next[0],false):'Sworn'}</small></div>
      ${legacyMeter(rep,next?.[0]||1)}</section>
      <div class="lgTasks">${Object.entries(f.tasks).map(([k,n])=>`<div>${legacyRoute(d,k,d.actions[k].name.replace(/^Fight /,''))}<b>+${n}</b></div>`).join('')}</div>
      <div class="lgFoot"><small>Trusted · ${story.item}<br>Sworn · ${mount[1].name}</small>
      ${next?legacyButton('pledge',id,icon(material.icon,22)+' Claim '+next[2]+' × '+material.name,rank,rep<next[0]):legacyButton('tab','stable','Visit stable')}</div>
    </article>`
  }).join('')}</div>`
}
function legacyStories(s,d){
  const l=d.legacy,rules=l.story
  return `<p>Reach Combat 60 and Trusted standing. Accept each chapter on its hero. The final reward is bound and arrives in your inventory.</p>
    <div class="lgGrid">${Object.entries(l.stories).map(([role,story])=>{
    const p=s.legacy.stories[role],phase=p?.stage??-1,weapon=d.items['legend_'+role]
    const issue=storyIssue(s,d,role),boss=d.actions[story.boss].foe
    const stages=[[boss.name,p?.count||0,rules.kills,story.boss],[d.items[story.material].name,s.items[story.material],rules.materials,'gather_'+story.material.slice(4)],[d.actions[rules.final].name,p?.count||0,rules.clears,rules.final]]
    return `<article><div class="lgTitle">${icon(weapon.icon,42)}<div><small>${d.classes[role].name} · ${l.factions[story.faction].name}</small><h2 class="lgOrange">${weapon.name}</h2></div></div>
      <div><b>${story.name}</b><p>${phase===3?'The story is complete.':story.tale[Math.max(phase,0)]}</p></div>
      <div class="lgTasks">${stages.map(([label,have,n,id],i)=>`<div>${legacyRoute(d,id,label)}<b>${phase>i?'✓':(phase===i||i===1?Math.min(have,n):0)+' / '+n}</b></div>`).join('')}</div>
      <div class="lgFoot"><small>${weapon.weapon.min}–${weapon.weapon.max} · ${weapon.weapon.swing/1000}s · ${Object.entries(weapon.stats).map(([k,n])=>'+'+n+' '+k.replace('spellPower','spell power')).join(' · ')}<br>${weapon.proc.name} · ${weapon.proc.chance}% for ${weapon.proc.power}% bonus damage</small>
      ${legacyButton('quest',role,issue||['Accept story','Turn in hunt','Deliver '+rules.materials+' × '+d.items[story.material].name,'Claim weapon'][phase+1],phase,!!issue)}</div>
    </article>`
  }).join('')}</div>`
}
function legacyStable(s,d){
  const x=s.legacy,l=d.legacy
  return `<p>${x.mounts.length} / ${Object.keys(l.mounts).length} collected · Cosmetic mounts travel with every hero. You can still bring a companion.</p>
    <div class="lgGrid">${Object.entries(l.mounts).map(([id,m])=>{
    const riding=x.mount===id,owned=x.mounts.includes(id)
    const hint=m.rank?'Legacy rank · '+l.ranks[m.rank][1]:m.faction?'Sworn · '+l.factions[m.faction].name:Object.entries(m.wins).map(([k,n])=>l.events[k]+' '+Math.min(n,s.raids?.wins?.[k]||0)+' / '+n).join(' · ')
    return `<article class="lgMount ${riding?'lgActive':''}">${mountArt(id,92)}<div><h2>${m.name}</h2><small>${hint}</small></div>
      ${legacyButton('ride',id,riding?'Dismount':owned?'Ride':mountReady(s,d,id)?'Collect & ride':'Locked','',!owned&&!mountReady(s,d,id))}</article>`
  }).join('')}</div>`
}
function legacyTrades(s,d){
  const l=d.legacy,t=l.trade
  return `<p>Choose a path at profession level ${t.level}. The first choice is free. Switching costs ${coins(t.fee)} and preserves practice. Level 20+ actions build practice. At ${fmt(t.mastery,false)} practice the bonus doubles. Collect materials here when ready. Coin arrives automatically.</p>
    <div class="lgGrid lgTrades">${Object.entries(l.disciplines).map(([key,[material,coin,item]])=>{
    const practice=s.legacy.disciplines[key],lv=level(s.xp[key],false,key)
    return `<article><div class="lgTitle">${icon('ui-'+key,34)}<div><small>Level ${lv}</small><h2>${d.skills[key].name}</h2></div><button data-page="${key}">Train ↗</button></div>
      ${[material,coin].map((name,i)=>{
      const active=practice?.path===i,n=practice?.practice[i]||0,amount=n>=t.mastery?2:1,locked=lv<t.level
      return `<div class="lgPath ${active?'lgActive':''}"><div class="between"><b>${name}</b>
      ${legacyButton('learn',key,active?'Active':locked?'Lv. '+t.level:practice?'Switch '+coins(t.fee):'Choose',i,active||locked||!!practice&&s.copper<t.fee)}</div>
      <small>${i?coins(t.pay*amount)+' per action':'+'+amount+' '+d.items[item].name+' every '+t.steps+' actions'} · ${n>=t.mastery?'Mastered':fmt(n,false)+' / '+fmt(t.mastery,false)}</small>
      ${legacyMeter(n,t.mastery)}</div>`
    }).join('')}${practice?.pending?legacyButton('collect',key,icon(d.items[item].icon,22)+' Collect '+fmt(practice.pending,false)+' × '+d.items[item].name):''}</article>`
  }).join('')}</div>`
}
function legacyAccount(s,d){
  const x=s.legacy,l=d.legacy
  return `<p>All heroes in this save contribute to one legacy. Points never expire or get spent. Each claimed rank adds one copper per level 20+ action, including while offline.</p>
    <div class="lgGrid lgTrades"><article><h2>Legacy points</h2><p>One per faction rank, specialization, mastered path and mount. Two per level 60 class and four per legendary story.</p>
    ${Object.entries(legacyScore(s,d)).map(([label,n])=>`<div class="between"><span>${label}</span><b>${n} pts</b></div>`).join('')}</article>
    <article><h2>Rank rewards</h2>${l.ranks.map(([n,name],i)=>`<div class="between"><span>${n} · ${name}</span><b>${x.rank>=i?'✓ ':''}+${coins(i)}</b></div>`).join('')}</article></div>`
}
const legacyViews={factions:legacyFactions,weapons:legacyStories,stable:legacyStable,trades:legacyTrades,house:legacyAccount}
function legacyPage(s,d){
  const rank=s.legacy.rank,ranks=d.legacy.ranks,points=legacyPoints(s,d),next=ranks[rank+1]
  return `<div class="lgBook">
    <div class="lgBanner">${s.legacy.mount?mountArt(s.legacy.mount,58):icon('ui-trophy',44)}
    <div><small>Legacy · Rank ${rank}</small><h1>${ranks[rank][1]}</h1></div>
    <section><div class="between"><b>${points} pts</b><small>${next?next[1]+' · '+next[0]:'Highest rank'}</small></div>${legacyMeter(points,next?.[0]||1)}</section>
    ${next&&points>=next[0]?legacyButton('advance',rank,'Claim rank'):rank?'<b>+'+coins(rank)+' / Lv. 20+ action</b>':legacyTab==='house'?'':legacyButton('tab','house','How to earn points')}</div>
    <div class="lgTabs">${Object.entries(legacyTabs).map(([key,label])=>`<button data-legacy="tab" data-lg-key="${key}" aria-pressed="${legacyTab===key}">${label}</button>`).join('')}</div>
    ${legacyViews[legacyTab](s,d)}</div>`
}
function legacyClick(button,s,d){
  const {legacy:op,lgKey:key,lgValue:arg}=button.dataset
  if(op==='tab'&&Object.hasOwn(legacyTabs,key)){legacyTab=key;return ''}
  return legacyDo(s,d,op,key,arg)
}


// ui/tools.js




const silhouettes={
  enchanting:'.........s/........sws/.......smms/......ggms/.....mggh/....wmmd/...wmmd/..wmmd/.wmmd/.ggd/gd',
  woodcutting:'...mm..g/..wwwmgmm/.wwmmmggmm/mwmmmdghmmm/wmdd..gh.dm/m....gh/....gh/...gh/..gh/.gh/gd',
  carpentry:'........gggg/.......ghhhg/......wmghhg/.....wmmdggg/....wmmmd/...wmmmd/..wmmdm/.wmmd/wmdm/md',

  mining:'..wwmm/....mmmd/......dmmd/......ghmmd/.....gh..dm/....gh....d/...gh/..gh/.gh/gg',
  fishing:'.......wmmm/......wm..s/.....wm...s/....wm....s/...wm.....s/...gh.....s/..gmmd....g/.ghwmd...gd/gh.dd.....g/g',
  smithing:'....wwm/....wmmm/...dmggmm/....dmggmw/....ghdmmw/...gh..dm/..gh/.gh/gd',
  cooking:'.....wwmm/....wmddmm/...wmddggdm/...mddgwgdm/...mdddgddm/...dmddddm/..ghdmmmd/.gh/gh/g',
  herbalism:'...wwmm/......mmm/.......dmm/........wm/.......wmm/......wmm/....gmmmd/...ghdd/..gh/.gh/gd',
  alchemy:'...gggg/...dmm/....wm/....wm/...wmmmss/..wmddmm.s/.wmgwwgmm.s/.wmggggdm.g/.dmgggddm/..dddddd',
  jewels:'....wgggg/...gwmmssg/..gwmwsdmsg/..gmswdmmsg/..gsdmmmsg/...gsmmmg/..ghdggg/.gh/gh/g'
}
// One tint for each tool tier, from stone to legendary. The hero's hands use the same tints.
const tierTints=['#98a0a9','#df8255','#bdcfe0','#76aace','#65e8c1','#b69efa','#ff576b','#ffc84b']
const toolArt=new Map()
function toolSprite(key,i,size){
  const id=key+i
  if(!toolArt.has(id)){
    const m=tierTints[i]
    toolArt.set(id,compileTile(silhouettes[key].replaceAll('/','\n'),{m,d:'#504861',w:'#fff9da',g:i===7?'#68ffdb':'#efa651',h:'#914831',s:'#74def8'}))
  }
  return `<svg width="${size}" height="${size}" ${toolArt.get(id)}</svg>`
}
function benefit(s,d,key,i){
  const step=toolInterval(s,key,i)
  if(!step)return 'Standard speed'
  const bonus=key==='fishing'?i+'% Lanternfin chance':d.tools[key].effect+' every '+step
  return '−'+d.tools[key].tiers[i].speed+'% time · '+bonus
}
function toolShortcut(s,d,key){
  const i=toolRank(s,key),tool=d.tools[key]
  return `<button data-page="workshop" data-prof="${key}"><span>${tool.tiers[i].name} ${tool.type}</span><small>${benefit(s,d,key,i)}</small>${toolSprite(key,i,28)}</button>`
}
function drawTools(s,d,key){
  const scroll=el('toolRack')?.scrollLeft||0
  const {type,tiers,trials}=d.tools[key],i=toolRank(s,key),offer=toolOffer(s,d,key)
  const menu=Object.entries(d.tools).map(([k,t])=>{
    const rank=toolRank(s,k)
    return `<button data-page="workshop" data-prof="${k}" aria-pressed="${key===k}">${toolSprite(k,rank,34)}<span>${d.skills[k].name}<small>${t.tiers[rank].name} ${t.type}</small></span><b>${rank+1}/8</b></button>`
  }).join('')
  let deal='<h2>Legendary tool complete</h2>'
  if(offer){
    const {next,inputs,ready,trial,stage}=offer
    const row=(name,n,need,art)=>`<div class="between"><span>${art} ${name}</span><strong class="${n>=need?'plus':'minus'}">${n} / ${need}</strong></div>`
    deal=`<h2>${trial?trial.name:next.name+' '+type}</h2><p>${benefit(s,d,key,i+1)}</p>
      ${row(d.skills[key].name,level(s.xp[key],false,key),next.level,icon(d.skills[key].icon,24))}
      ${trial?row(d.dungeons[trial.zone].name+' marks',dungeonMarks(s,trial.zone),trial.marks,icon('seal',24)):''}
      ${Object.entries(inputs).map(([id,n])=>row(d.items[id].name,s.items[id],n,icon(d.items[id].icon,24))).join('')}
      <button class="wide primary" data-improve="${key}" data-rank="${i}" data-stage="${stage}" ${ready?'':'disabled'}>${trial?'Turn in · '+(stage+1)+' / 3':next.price?'Buy · '+coins(next.price,false):'Craft & equip'}</button>
      <small>${trial?'Each stage spends the listed marks and materials. Complete all three to equip the legendary tool.':next.price?'Sold by the Highmere toolwright.':'Crafting consumes the materials shown.'}</small>`
  }
  const ladder=tiers.map((t,r)=>`<div class="between" ${r===i?'aria-current="true"':''}><span>${toolSprite(key,r,26)} ${t.name}</span><small>Lv. ${t.level} · −${t.speed}% ${r<=i?'✓':''}</small></div>`).join('')
  el('workshop').innerHTML=`<div class="skillHead"><h1>Profession tools</h1></div>
    <div class="toolGrid"><div class="toolRack" id="toolRack">${menu}</div>
    <section class="frame toolBench"><div class="toolHero">${toolSprite(key,i,66)}<div><small>Highmere · Equipped</small><h2>${tiers[i].name} ${type}</h2>${benefit(s,d,key,i)}</div></div>
    ${deal}<button data-page="${key}">Open ${d.skills[key].name}</button></section>
    <section class="frame toolPath"><h2>${type} progression</h2>${ladder}
    <small>Shared by all heroes. Tools switch automatically, including offline. Times round to 0.1s. Milestones count separately for each recipe or resource.</small>
    <h3>Legendary trials</h3>${trials.map((t,j)=>`<small>${i===7||j<(s.trials[key]||0)?'✓ ':''}${t.name} · ${t.marks} ${d.dungeons[t.zone].name} marks</small>`).join('')}</section></div>`
  el('toolRack').scrollLeft=scroll
}


// ui/armourArt.js


// Armour is painted onto the hero cell by cell. Every cell of a body belongs to one slot,
// so a helmet, a chest and boots from three different sets can be worn together.
const armourSlots=['head','shoulders','back','chest','hands','legs','feet']
const armourKey=worn=>armourSlots.map(slot=>worn?.[slot]||'').join('.')

// Letters are the inks of the bodies in heroArt.js, from light to dark.
const plateInk=(m,g,c)=>({g:m[0],f:m[1],e:m[2],i:m[3],m:m[3],j:g[0],d:g[1],h:g[2],l:g[2],c:c[0],b:c[1],a:c[2]})
const leafInk=(g,s,l,t)=>({e:g[0],c:g[1],b:g[2],a:g[3],d:g[4],m:s[0],l:s[1],i:s[2],j:s[3],p:s[2],o:l[0],n:l[1],q:l[1],h:l[2],r:t[0],t:t[1],s:t[2]})
const robeInk=(c,g,t)=>({b:c[0],a:c[1],c:c[2],d:c[3],e:c[4],g:g[0],h:g[1],m:g[2],n:g[3],l:t[0],j:t[1],o:t[2]})
const armColors=(sleeve,cuff,hand)=>({sleeve,cuff,hand})

function cellSlot(role,x,y,v){
  if(role==='vanguard'){
    if(y<=12&&(x>=5||y<6))return 'head'
    if('abc'.includes(v))return 'back'
    if(y<=17&&(x<=6||x>=16))return 'shoulders'
    if(y>=18&&y<=21&&x>=4&&x<=8)return 'hands'
    return y>=26?'feet':y>=22?'legs':'chest'
  }
  if(role==='ranger'){
    if(y<=11)return 'head'
    if(y>=26)return 'feet'
    if('rst'.includes(v))return 'hands'
    if(y>=15&&x<=7)return 'back'
    return y>=22?'legs':'chest'
  }
  if(y<=14)return 'head'
  if(y>=29)return 'feet'
  if('ljo'.includes(v))return 'hands'
  if(x<=5&&y>=16)return 'back'
  return y>=24?'legs':'chest'
}
// Eyes keep their glow under any helmet. A set can pick its own.
const eyeCell={vanguard:(x,y,v)=>y>=7&&y<=11&&x>=9&&'abc'.includes(v),ranger:(x,y,v)=>y>=6&&y<=9&&x>=11&&'ce'.includes(v),arcanist:(x,y,v)=>y>=11&&y<=14&&x>=8&&'bi'.includes(v)}

// Shapes are [slot, x, y, rows]. pal gives their inks. cut removes the plume before a new crest goes on.
const plume=[[0,0,20,4],[0,5,6,5]]
const armourLooks={
'Iron Vow':{ink:plateInk(['#c9d6e4','#a3b6cd','#7e93b0','#4d5a78'],['#ffe2a0','#e8b04c','#a8742c'],['#d8574a','#a03038','#6b2230']),
  pal:{c:'#e8685a',b:'#b8363c',a:'#7c2232',l:'#c9d6e4',m:'#8fa4c0',d:'#5a6a8a',h:'#e8b04c',t:'#a8742c'},cut:plume,
  add:[['head',8,3,'.llllhmm./lllllhmmm'],['head',11,1,'.cba/ccba/cbba/.cb'],['shoulders',1,13,'.llllm/llllmmd/hhhhhht/.lmmmd']],
  arm:armColors(['#a3b6cd','#6d82a2','#444f6c'],'#e8b04c',['#5a4030','#8a6446']),pad:[-2,-2,'.lll/llmmm/hhhht']},
'Gatewarden':{ink:plateInk(['#ffd0a0','#e88a58','#b85a3c','#6a2c2c'],['#fff4d0','#f4d498','#b88c58'],['#8a5a48','#64382f','#432424']),
  pal:{h:'#fff0c8',t:'#d8b078',l:'#f09a62',m:'#c0603e',d:'#7c3630',x:'#4a2024'},eyes:{a:'#ffb020',b:'#ffd866',c:'#fff4a0'},cut:plume,
  add:[['head',7,1,'hh..hhh..tt/hh..hhh..tt/hhhhhhhhttt/.llllhmmmm.'],['shoulders',-1,11,'hh.hh.tt/hhhhhhtt/llllmmmd/llllmmmd/hhhhhttt/.lllmmd'],
    ['chest',8,17,'..hhhh../.hxhxht./.hxhxht./.hhhhht./.hxhxht.'],['feet',4,26,'hhhhhht'],['feet',15,26,'hhhhht']],
  arm:armColors(['#e88a58','#a84e38','#6a2c2c'],'#fff0c8',['#8a4a33','#d87848']),pad:[-3,-3,'hh.hh.t/hhhhhtt/llllmmd/.llmmd']},
'Heartwood':{ink:plateInk(['#dcbc94','#ac8054','#7c5636','#452e26'],['#ffe4a8','#e8a848','#a86c2c'],['#8ac858','#4e8a40','#2c5434']),
  pal:{a:'#a4e068',b:'#5cae48',c:'#2f6a3a',l:'#c49a6c',m:'#8a6040',d:'#5a3c2c',h:'#e8a848',t:'#a86c2c'},eyes:{a:'#6ac048',b:'#a4f068',c:'#e8ffb0'},cut:plume,
  add:[['head',5,-2,'.aa...a..../aab..ab..aa./.abm.am.aab./..bmmammab../...lmllmb.../..hhhhhhhtt./...llllhmmmm'],['shoulders',-1,12,'.lllmm../lhhhhmm./lhllhmmd/lhlhhmmd/llhhmmmd/.lmmmdd.'],
    ['chest',9,16,'..aa/.aab/aabb/.bbc/..c.'],['feet',4,26,'hhhhhht'],['feet',15,26,'hhhhht']],
  arm:armColors(['#ac8054','#7c5636','#452e26'],'#e8a848',['#5a3c2c','#c49a6c']),pad:[-2,-3,'..aab/.lllm/lhhmd/.lmmd']},
'Eventide':{ink:plateInk(['#a8a4d8','#6f68b4','#4b4590','#2c2760'],['#fffbe8','#ffeeb8','#c8a868'],['#8a5ac8','#5a3496','#36205f']),
  pal:{h:'#fff4cc',t:'#d0b070',l:'#8d86cc',m:'#544d9c',d:'#352f70',c:'#d9b8ff',e:'#8f5bea',x:'#140f2c',w:'#ffffff'},eyes:{a:'#b27cff',b:'#d9b8ff',c:'#ffffff'},cut:plume,
  add:[['head',4,-2,'.h...........h./hh...........ht/hh...........ht/hhh.........htt/.hhh..hhh..htt./..hhhhhehhhtt..'],['head',8,4,'lllhmmmm'],
    ['shoulders',-3,10,'h......./hh....../hhh...../.hhllll./..hlllmmm/..hhhhhht/..llmmmmd/..hhhhhtt/...lmmmd'],['chest',8,15,'..hhhh../.hcxxch./hcxxxxch/hcxwxxct/.hcxxct./..hhtt..'],
    ['legs',4,25,'hhhhhht'],['feet',4,28,'hhhhht'],['feet',15,26,'hhhhht'],['feet',16,28,'hhhht']],
  arm:armColors(['#8d86cc','#4b4590','#2c2760'],'#fff4cc',['#544d9c','#a8a4d8']),pad:[-3,-5,'......h/.....hh/.hhhhht/hlllmmt/hhhhhtt/.llmmd']},
'Ashen Warlord':{ink:plateInk(['#ff9a78','#d84a3c','#9a2c34','#541a28'],['#fff0b0','#ffc858','#c87a30'],['#6a5860','#44363e','#2a2028']),
  pal:{o:'#ff6a30',r:'#c83428',y:'#ffd050',w:'#fff6c0',l:'#f06a50',m:'#a83038',d:'#5c1c2a',h:'#ffc858',t:'#c87a30'},eyes:{a:'#ffb020',b:'#ffe060',c:'#ffffff'},cut:plume,
  add:[['head',7,-3,'...o....r../..oo...or../.r.oo.ooo.r/.ooyo.oyo.or/.oyyyooyyoo./rooywyywyoor/.hhhhhhhhtt./..lllhmmmm..'],['shoulders',-3,10,'.o....../oo..o.../oyo.oo../.yyooyo./.hhhhhht/.llllmmd/.hhhhhtt/..lmmmd'],
    ['chest',9,15,'..h../.hyh./hywyh/.hyh./..h..'],['legs',4,25,'hhhhhht'],['legs',15,25,'hhhht'],['feet',4,28,'hhhhht'],['feet',16,28,'hhhht']],
  arm:armColors(['#d84a3c','#9a2c34','#541a28'],'#ffc858',['#44363e','#f06a50']),pad:[-3,-4,'..o..o/.oyooy/hhhhht/lllmmd/.hhtt']},
'Thornwatch':{ink:leafInk(['#b8d89a','#7cb070','#4e8a58','#2f6244','#1f4234'],['#ffd08a','#d88a48','#a85e34','#6e3a28'],['#f4dcb0','#a87040','#6a4028'],['#a89878','#7a6a54','#4c4038']),
  pal:{w:'#d8ff9a',l:'#9ae070',m:'#58a850',h:'#d88a48',t:'#8a5030',r:'#6e3a28'},eyes:{e:'#a8ff8a',c:'#a8ff8a'},
  add:[['head',13,-4,'....ww/..wwwl/.wwllm/.wllm./wllm../.lm...'],['shoulders',1,14,'..hhhh./.hhtthh/hhttttr/.htttr.']],
  arm:armColors(['#6aa868','#3f7450','#254a38'],'#d88a48',['#6a4028','#a87040'])},
'Reedstalker':{ink:leafInk(['#c8fff0','#5fe0d0','#2f9ea4','#1d6a7c','#123f54'],['#fff0b8','#ffc058','#d88838','#8a5028'],['#fff4d8','#c88a4a','#744a30'],['#a8d8d8','#5a8a98','#2c5064']),
  pal:{w:'#d8fff4',l:'#6ff0dc',m:'#2fa8ac',d:'#1d6a7c',h:'#ffc058',b:'#8a5028'},eyes:{e:'#8ffff0',c:'#8ffff0'},
  add:[['head',3,-6,'..b......b..../..b...l..b..../..b...l..b..w./...l..l.l..w../.w.l.wl.l.wl../..wl.wllllwl.../..wllwlllwl..../...hhhhhhhhhh..'],
    ['shoulders',-1,14,'.wllllm./wllmllmm/llmmlmmd/lmmdmmdd/.md.md.d'],['chest',8,21,'hhhhhhhh']],
  arm:armColors(['#4fc8c0','#2a7e8a','#16485c'],'#ffc058',['#744a30','#c88a4a']),pad:[-2,-1,'wllll/lmlmm/.d.dd']},
'Waspwing':{ink:leafInk(['#e4d4bc','#ac9680','#7a6654','#50423c','#302828'],['#fff0b8','#ffcc50','#e09a30','#8a5424'],['#ffe8b0','#9a6844','#5a3c30'],['#ffe8b0','#c89048','#6a4a34']),
  pal:{w:'#f2fbff',g:'#b8dce8',s:'#84a8bc',h:'#ffcc50',t:'#e09a30',b:'#3a2c2c'},eyes:{e:'#c8ff5a',c:'#c8ff5a'},
  add:[['head',5,-5,'hh.........hh/..h.......h../..t.......t../...t.....t.../....t...t..../....bb.bb....'],['chest',-6,9,'.wwgg...../wwgsggg.../wggsggsgg./.wggsggsgg/..wgggsggg/....wwgggg'],
    ['shoulders',-1,14,'.hhhhht./hbhhbhht/hbhhbhht/.bhhbht.'],['chest',8,17,'hhhhhhht/bbbbbbbb/hhhhhhht'],['feet',8,27,'hhhhht'],['feet',16,27,'hhhhht']],
  arm:armColors(['#ac9680','#7a6654','#50423c'],'#ffcc50',['#3a2c2c','#f2fbff']),pad:[-2,-1,'hbhbh/tbtbt']},
'Longshadow':{ink:leafInk(['#d8d0ff','#8f86c8','#5c5494','#3c3568','#221e40'],['#ffffff','#c8bcff','#8f80e0','#54469c'],['#ffe8b0','#a06a40','#5c3a2c'],['#b8b0d8','#6c6494','#38325c']),
  pal:{w:'#f4f0ff',h:'#c8bcff',t:'#8f80e0',l:'#7d74b8',m:'#4a427c',g:'#ffd866',x:'#171330'},eyes:{e:'#ffd866',c:'#ffd866'},
  add:[['head',2,-5,'w..............w/wh............ht/wh............ht/whh..........htt/.whh........htt./..wwhhhgghhhtt../....hhhhhttt....'],
    ['shoulders',-3,12,'....hhhh..../..hhllllh.../.hllllmmmh../hwllmwmmwmh./.wlmmwmmwmm./hmmwmmwmmw../.w.mw.mw.m../...w..w..w..'],['chest',9,20,'xxxgxxxx']],
  arm:armColors(['#8f86c8','#4a427c','#2a2550'],'#c8bcff',['#5c3a2c','#a06a40']),pad:[-3,-2,'.hhhh./hllmmt/wlmwmm/.w.w.w']},
'Kestrel':{ink:leafInk(['#d0ffe8','#5ee0ac','#2c9c80','#1c6a60','#124440'],['#fff8dc','#ffd890','#e0a050','#94602c'],['#fff4d8','#c08848','#6e4a30'],['#ffe0a0','#b88848','#6a4a34']),
  pal:{w:'#fff8dc',h:'#ffd890',t:'#e0a050',b:'#94602c',l:'#5ee0ac',m:'#2c9c80',d:'#1c6a60'},eyes:{e:'#ffe070',c:'#ffe070'},
  add:[['head',-2,-3,'ww........../www........./.wwww......./..hwwww...../..hhhwwww..../....hhhwwt.../......hhht...'],['head',13,2,'whhh.../whhhhht/..hhttb'],
    ['shoulders',-5,11,'ww........./wwwll....../.wwwlllm.../h.wwllllmm./.hhwwllmmmm/..h.hwllmm./....h.hlm../......h...'],['chest',8,21,'hhhhhhhh'],['legs',8,24,'hhhhh'],['legs',15,24,'hhhh']],
  arm:armColors(['#5ee0ac','#2c9c80','#124440'],'#ffd890',['#6e4a30','#c08848']),pad:[-4,-2,'www.../hwwll./.hwlmm/..h.hm']},
'Astral Loom':{ink:robeInk(['#dff8ff','#a884dc','#8662c0','#5e4498','#3a2c68'],['#d8fcff','#6fdcf4','#3a98c4','#2a5a80'],['#a8b4cc','#5a6a90','#38405e']),
  pal:{w:'#ffffff',c:'#8fecff',s:'#4ab4dc'},eyes:{b:'#8fecff'},add:[['head',7,4,'...c.../..cwc../.cwwwc./..cwc../...s...']],
  arm:armColors(['#a884dc','#5e4498','#3a2c68'],'#6fdcf4',['#38405e','#5a6a90'])},
'Canticle':{ink:robeInk(['#eafff8','#e0b4ff','#b884ee','#7e56bc','#4c3282'],['#f0fff8','#a4f4dc','#58b8a4','#2f7a74'],['#c8e4e0','#6a9aa0','#3c5a6c']),
  pal:{w:'#f4fffa',c:'#a4f4dc',s:'#58b8a4',l:'#e0b4ff',m:'#9a6cd4',d:'#5c3c94',h:'#ffe08a'},cut:[[0,0,22,3]],
  add:[['head',8,-2,'...ww.../..wccs../..wccs../.lwccsd./.lwhhsd./llwhhsdd/llwccsdd'],['head',7,5,'.lmwccsdd'],['shoulders',0,14,'wwwwww../cclllmms/.llmmmd./ccccsss.'],
    ['chest',10,20,'wccs/wccs/whhs/wccs'],['legs',10,24,'wccs/wccs/wccs/wccs/wccs']],
  arm:armColors(['#e0b4ff','#7e56bc','#4c3282'],'#a4f4dc',['#3c5a6c','#6a9aa0']),pad:[-3,-1,'.wwww/ccsss']},
'Resinbound':{ink:robeInk(['#f0f4d0','#a4c094','#6e9874','#466e58','#2a463c'],['#fff0b0','#ffc048','#d88828','#8a5424'],['#f0dcb0','#a88860','#5c4a3c']),
  pal:{w:'#fff8d0',h:'#ffc048',t:'#d88828',b:'#8a5424'},eyes:{b:'#ffc048'},
  add:[['head',8,-3,'..h../.hh../.hwh./hwhht/hhhtt/.htt.'],['head',3,5,'..h.....h....h/..hh...hhh..hh/...hhhhhwhhht./....tthhhhtt..'],
    ['shoulders',-1,13,'.hhhhhh./hwwhhhht/hhhhhhtt/.h.hh.t./.h..h.b./....h...'],['chest',9,17,'.hhhh./hwwhht/hwhhtt/.hhtt./..tt..'],['legs',9,24,'.h.h/.h.t/.t..']],
  arm:armColors(['#a4c094','#6e9874','#2a463c'],'#ffc048',['#a88860','#f0dcb0']),pad:[-3,-1,'hwhhh/hhhtt/.h.t']},
'Starless':{ink:robeInk(['#ffd0e4','#8a80c4','#645a9e','#443c78','#28234e'],['#fffbe0','#ffe89a','#cda858','#7e6236'],['#c8c0e0','#6a6294','#3a3460']),
  pal:{w:'#fffbe0',h:'#ffe89a',t:'#cda858',p:'#ff9ac0',q:'#d85a90',l:'#8a80c4',m:'#544a8c',x:'#15112c'},eyes:{b:'#ff9ac0'},
  add:[['head',2,-5,'.....hhhhhhh...../...hhh.....htt.../..hh.........tt../..hh.........tt../...hhh.....ttt.../.....hhhhttt.....'],['head',9,5,'.wp/wppq/.pq'],
    ['shoulders',-2,12,'w........./hw......../hhw......./hhlhhhhh../.hlllmmmh./..hllmpmmh/..hllmmmht/.hhhhhhhtt/.p..p..p..'],['chest',9,19,'.hhhh./hxxxxt/hxpqxt/hxxxxt/.httt.']],
  arm:armColors(['#8a80c4','#443c78','#28234e'],'#ffe89a',['#3a3460','#6a6294']),pad:[-3,-2,'.hhhh/hlmmt/.p.p.']},
'Emberglass':{ink:robeInk(['#ffe0ff','#f08ad8','#b050b4','#7a3a90','#482660'],['#e8fdff','#8ae8ff','#48a8d8','#2c6a98'],['#c8d8f0','#7a88b8','#443c68']),
  pal:{w:'#ffffff',p:'#ffa8ec',q:'#d858c0',v:'#8a3494',c:'#8ae8ff',s:'#48a8d8',l:'#f08ad8',m:'#a84cb0',d:'#6a3080'},eyes:{b:'#ff8ae0'},
  add:[['head',8,-3,'..w../.wpq./.ppq./.ppq./..q..'],['head',1,2,'.p..../.pp.../.wpq../..wpq./..ppqv/...pqv'],['head',16,2,'...p/..pq/.wpq/.pqv/wpq./pqv.'],
    ['shoulders',-2,9,'.p....../.pp..p../.wpq.pq./..wpqpq./..ppqqv./cccccccs/.llllmmd/..ccccs.'],['chest',10,17,'.cc./cwcs/ccss/.ss.'],['legs',8,25,'.c...c../cwc.cwc./.c...c..']],
  arm:armColors(['#f08ad8','#7a3a90','#482660'],'#8ae8ff',['#443c68','#c8d8f0']),pad:[-3,-4,'..p.../.wpq.p/.ppqpq/cccccs/.llmd']}
}

// Everything else takes the two main colours of its own icon.
const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
const hex=parts=>'#'+parts.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('')
const blend=(from,to,share)=>{const a=rgb(from),b=rgb(to);return hex(a.map((v,i)=>v*(1-share)+b[i]*share))}
const iconInks=new Map()
function iconColors(name){
  if(iconInks.has(name))return iconInks.get(name)
  // Shades of one hue count together. Lively colours outweigh shadow, so a red cloak never turns brown.
  const groups=[]
  for(const [,color,path] of icon(name,40).matchAll(/<path fill="(#[0-9a-f]{6})" d="([^"]+)"/gi)){
    const parts=rgb(color),top=Math.max(...parts),low=Math.min(...parts),size=(path.match(/M\d+ \d+h1/g)||[]).length||1
    if(top<62)continue
    const [r,g,b]=parts,span=top-low,gray=span<top*.16
    const hue=gray?0:60*(top===r?((g-b)/span+6)%6:top===g?(b-r)/span+2:(r-g)/span+4)
    const weight=size*(.35+(top?span/top:0))*(top/255)
    const near=groups.find(q=>q.gray===gray&&(gray||Math.min(Math.abs(q.hue-hue),360-Math.abs(q.hue-hue))<26))
    if(near){near.size+=weight;near.sum=near.sum.map((v,i)=>v+parts[i]*weight)}
    else groups.push({hue,gray,size:weight,sum:parts.map(v=>v*weight)})
  }
  groups.sort((a,b)=>b.size-a.size)
  const flat=q=>{
    const mean=q.sum.map(v=>v/q.size),middle=(mean[0]+mean[1]+mean[2])/3
    return hex(mean.map(v=>middle+(v-middle)*1.3))
  }
  const main=groups[0]?flat(groups[0]):'#98a0a9',trim=groups[1]?flat(groups[1]):blend(main,'#ffffff',.5)
  const pair=[main,trim]
  iconInks.set(name,pair)
  return pair
}
const shades=(color,...steps)=>steps.map(n=>n>0?blend(color,'#ffffff',n):blend(color,'#17122c',-n))
const plainPads={vanguard:null,ranger:['shoulders',0,14,'.lllll./llllmmd/tttttts/.lmmmd.'],arcanist:['shoulders',0,14,'.lllll./llllmmd/tttttts/.t.t.t.']}
function plainLook(role,slot,name){
  const [main,trim]=iconColors(name),m=shades(main,.38,.16,-.12,-.42),t=shades(trim,.35,0,-.3,-.55)
  const ink=role==='vanguard'?plateInk(slot==='back'?t:m,t,slot==='back'?shades(main,.12,-.15,-.4):shades(trim,-.1,-.32,-.55))
    :role==='ranger'?leafInk(shades(main,.42,.16,-.12,-.36,-.6),slot==='head'?t:shades(trim,.35,0,-.25,-.5),slot==='feet'?m:t,m)
    :robeInk(shades(main,.42,.16,-.08,-.34,-.6),t,m)
  const [light,mid,dark]=shades(main,.2,-.12,-.45)
  return {ink,pal:{l:light,m:mid,d:dark,t:t[1],s:t[2]},add:slot==='shoulders'&&plainPads[role]?[plainPads[role]]:[],pad:slot==='shoulders'?[-2,-2,'.lll/llmmd/tttts']:null,
    arm:armColors(shades(main,.16,-.12,-.42),t[1],shades(main,-.25,.1))}
}
function stampShape(tile,x0,y0,pal,put){
  tile.split('/').forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')put(x+x0,y+y0,pal[v])}))
}
// base is [x,y,letter,color] for every cell of the bare body.
function dressBody(d,role,worn,base,arm){
  const look={}
  for(const slot of armourSlots){
    const id=worn?.[slot],item=d.items[id]
    if(item)look[slot]=Object.hasOwn(armourLooks,item.set)&&item.role===role?armourLooks[item.set]:plainLook(role,slot,item.icon)
  }
  // A chest piece is a whole suit until other armour covers the rest.
  if(look.chest)for(const slot of ['shoulders','back','legs'])look[slot]??=look.chest
  const cut=(x,y)=>look.head?.cut?.some(([left,top,right,bottom])=>x>=left&&x<=right&&y>=top&&y<=bottom)
  const cells=new Map()
  for(const [x,y,v,color] of base){
    if(cut(x,y))continue
    const own=look[cellSlot(role,x,y,v)],eye=eyeCell[role](x,y,v)
    cells.set(x+','+y,[x,y,eye?look.head?.eyes?.[v]||color:v!=='k'&&own?.ink[v]||color])
  }
  for(const slot of ['back','legs','feet','chest','head','shoulders','hands'])for(const [part,x,y,tile] of look[slot]?.add||[])
    if(part===slot)stampShape(tile,x,y,look[slot].pal,(i,j,color)=>cells.set(i+','+j,[i,j,color]))
  const pad=[],over=look.shoulders
  if(over?.pad)stampShape(over.pad[2],over.pad[0],over.pad[1],over.pal,(x,y,color)=>pad.push([x,y,color]))
  return {cells:[...cells.values()],pad,arm:{sleeve:(look.chest?.arm||arm).sleeve,cuff:(look.hands?.arm||arm).cuff,hand:(look.hands?.arm||arm).hand}}
}


// ui/heroArt.js




// Heroes are drawn without a weapon. Armour, arms, equipped gear and hand tools are added per frame,
// on the same pixel grid, so a new item appears in hand without extra artwork.
// Palette first, then rows. k is the outline.
const heroBodies={
  ranger:['a116457 b22ae78 c8af084 d113838 ec8ffb4 f231d37 g41233a h834331 ieb3932 j951e37 lff7851 mffda66 nbd6234 offf4c2 pb5dbde qed963c r6482a0 s392262 t374862','........kkkkkkkk/......kkabbccbbakk/....kkdabeccbbaaabk/...kddaccbbaadddabak/...kdacbbaadkkkkkkaak/..kdaebbadkkffffffkd/..kdabbadkfffkkkkffk/..kdabbakffkkkeekkek/...kdabdkffkkkcckkck/...kddaakfggkkkkkkfk/....kdaddkhhgggghhk/...kkdadddkkkkkkddk/..kijjkkkkiiillliikk/.kjlliiijjmmiiijjjik/kijjkkmnnnomnjkkkjak/kjkkpbaaanqhddbbddar/kk.krbccbbhhnaabaast/..kaddaadaanqnbaaakr/..kddakkddddnqhmmakk/.kdabbkrkdaaanqhddkk/.kdaakrrrkdabbhhadk/kdaaaktrrkhhhhmmhhk/kdaddkfffknnnqmmqnk/kdaddkhhqkaaddddaak/kddaddkkdaaddkkkdaak/kdadddkdabbak..kabak/kdddkkkhnnhhk..knnhk/kkkk..khmqnhk..khmqhk/......khhhghk..khhghhk/.....kghhhhgk..kghhhhgk/.....kkkkkkkk..kkkkkkkk'],
  vanguard:['a951e37 beb3932 cff7851 dffda66 e6482a0 fb5dbde gf5fcff hed963c i374862 jfff4c2 lbd6234 m834331','......kkkkkkkk/....kkaabbcccabk/...kabbcbbbbbaabk/..kbbakkaaaakabk/..kak...kkakkdk/..kk...kkefgddfkkk/......kegffedhffgfk/.....kegffeedhfeffek/.....keffeeidheeeeek/.....kheedddjdddddhk/.....kefkkkkdhkkkkik/.....keikkcbkhkcbkik/....kkieikkklhkkkeik/..kkdakefeikmmkiefk/.khdddhhkeeiiiiikdh/kdeffggeddkkmmkkefe/khefffeeihdddjddhei/klddhhddlkeefdfdeki/kaakeeekefeedhdei/kabkiikkieeeddeik/kaakeefikiieeeikk/kabkifefkmmmddmmk/kaaakieikllhddhlk/kabakkkkeeeeeeeikk/kaaakkfeiiekkkiefek/kaaakeefefk...kefek/kabkeeiffek...kefeik/kaakidddhlk...khddlk/kakkiieeek....keiiek/kk.kieefek....keeifek/..kieeeeek....kieeeeik/..kkkkkkkk....kkkkkkkk'],
  arcanist:['aaf79fb b4fe7ff cf9a2ff d6441bd e392262 f231d37 gfff4c2 hffda66 if5fcff j6482a0 lb5dbde med963c n834331 o374862','..........kk/.........kak......b/........kcadk/.......kaaddek/......kaddeddk/.....kcadefeddk/....kaaddefeeddk/....kadeeddeddadk/...kaddddaaccadddk/..kdddaacggghhhaadk/.kkaaghddeeddeehhaakkk/kachddeekkkkkkkkkdddaak/.kddeeffkkkbbkkbbkeeek/..kkkedfkfkiikkiikfkk/....kajakfkkkkkkkfk/...kkaladkeeeddeekk/..kadhlhaahhhhhhhdd/.kdaadaddmddhbddmdd/.kadddekdedhbbdhded/kdeedakfdeddhddedke/keeeakjdkeeedheedkk/keedkkjlknnnhghnnk/keeakkokddaahhaaddk/kedak.kdeeddhmdeedk/kedk.kddedddhmddedk/kedkkadedaadhmddedak/keekadeddaddhmdddedak/kkkadeddaddehmedddeddk/..kdedaaddeehmeeddaddak/.kahhhmhhhhhghhhhmhhhmk/.kddeeeddddkkkdddeddddk/..kkkkkkkkk...kkkkkkkk']
}
const heroInk='#120f20',bowString='#e9e2d0',lookW=54,lookH=46,lookLeft=9,lookFloor=45
// Sleeve from light to dark, cuff, then hand from dark to light.
const heroArms={
  ranger:{sleeve:['#25b07a','#13675a','#103b3d'],cuff:'#ee9a3a',hand:['#8a4a33','#c4652f']},
  vanguard:{sleeve:['#b5dce0','#6484a8','#3a4a68'],cuff:'#ffd866',hand:['#6484a8','#b5dce0']},
  arcanist:{sleeve:['#b27cff','#6541bd','#3a2362'],cuff:'#ffd866',hand:['#3a4a68','#6484a8']}
}
const shoulderAt=[18,17]
// Hand tools lie flat with the grip on the left and the working edge below,
// so the edge leads the swing: forward when raised, down when it lands.
// Weapons use their inventory pictures.
const handTools={
  pick:'......ml/.......lll/.........ll/.........mll/.........tlm/rRrrrRrrrtTlm/.........tmm/.........mmm/.........mm/.......mmm/......dm',
  axe:'.........m/........ttt/rRrrrRrrrtTt/........ttt/........mmm/.......wlllm/.......wllll/.......lllll',
  hammer:'......dmmd/......mmmm/......TTTT/rRrrrrTTTT/......TTTT/......mlll/......mlll/......lwww',
  small:'......mmm/......TTT/rRrrrrTTT/......TTT/......mll/......lww',
  rod:'...hh/RRRrrrrrrrrrrrtttttttt/...uu',
  saw:'.tt/t..tllllllllll/R..twwwwwwwwwww/t..tmmmmmmmmmm/.tt.d.d.d.d.d',
  sickle:'........mm/......mmmmmm/.....ttt..mmm/RrRrrt......ml/...........ml/..........mml/.........mmll/.......lllwll/.........lll',
  ladle:'..........mm/.........ll.mm/rRrrrrrrrtl..mm/.........lloomm/..........ooo',
  flask:'....hh.eee/....h.eeeee/RrtttheeeccE/....h.eeeEE/....hh.EEE',
  wand:'............c/.........c.wcw/RrRrrrhrrt.ccwcc/.........C.wcw/............c',
  stick:'..............hhh/.............h..Th/rRrrrRrrrrrrRrrh.TTh/.............h..h/..............hh'
}
const handInk={r:'#a8683a',R:'#6e4028',l:'#cdd8ea',m:'#8593b4',d:'#55607f',w:'#ffffff',t:'#c98d3c',T:'#ffd866',h:'#e8d2a0',u:'#8a5a30',o:'#e06a34',e:'#ff6d8e',E:'#b52a55',c:'#6fe8ff',C:'#b27cff'}
// The parts that carry the tier: metal heads, the rod's upper half, the flask and the wand.
const tierParts={rod:{t:'m',h:'l',u:'d'},flask:{h:'l',e:'m',E:'d'},wand:{r:'m',R:'d',h:'l',C:'d',c:'m'},small:{l:'l',m:'m',d:'d',T:'m'}}
function mixInk(ink,to,share){
  const part=(color,i)=>parseInt(color.slice(i,i+2),16)
  return '#'+[1,3,5].map(i=>Math.round(part(ink,i)*(1-share)+part(to,i)*share).toString(16).padStart(2,'0')).join('')
}
function tierInk(name,tier){
  const m=tierTints[tier],shade={l:mixInk(m,'#ffffff',.25),m,d:mixInk(m,'#2b2145',.45)},ink={...handInk}
  for(const [letter,part] of Object.entries(tierParts[name]||{l:'l',m:'m',d:'d'}))ink[letter]=shade[part]
  // Legendary tools swap their brass fittings for teal, like their icons.
  if(tier===tierTints.length-1&&name!=='rod'&&name!=='flask')Object.assign(ink,{t:'#35b795',T:'#68ffdb'})
  return ink
}
// Hand position from the shoulder, then the angle of whatever it holds.
const swing=[[4,-5,72],[6,-2,28],[5,3,-18,{lean:2}],[6,-1,24,{lean:1}]]
const heroWork={
  mining:['pick',swing],woodcutting:['axe',swing],smithing:['hammer',swing],jewels:['small',[[5,-2,58],[6,0,18],[6,2,-22,{lean:1}],[6,0,18]]],
  carpentry:['saw',[[4,4,-6],[6,3,-6,{lean:2}]]],herbalism:['sickle',[[6,1,25],[5,3,-24,{lean:2}]]],cooking:['ladle',[[5,0,-42],[6,0,-56,{lean:1}]]],
  alchemy:['flask',[[6,-1,10],[6,0,-38,{lean:1}]]],enchanting:['wand',[[4,-5,72],[6,-1,15,{lean:1}]]],
  fishing:['rod',[[6,1,38],[5,-2,56]],{size:1,line:40}],
  wayfinding:['stick',[[6,2,88,{leg:1}],[6,1,80,{step:1}],[6,2,88,{leg:2}],[6,1,80,{step:1}]],{grip:9}]
}

const lookGrid=(w=lookW,h=lookH)=>Array.from({length:h},()=>Array(w).fill(''))
function eachInk(grid,visit){grid.forEach((row,y)=>row.forEach((ink,x)=>{if(ink)visit(ink,x,y)}))}
function layer(base,top){eachInk(top,(ink,x,y)=>{if(base[y])base[y][x]=ink});return base}
function inkEdges(grid){
  const out=grid.map(row=>[...row]),solid=ink=>ink&&ink!==heroInk&&ink!==bowString
  grid.forEach((row,y)=>row.forEach((ink,x)=>{if(!ink&&[[0,1],[1,0],[0,-1],[-1,0]].some(([i,j])=>solid(grid[y+j]?.[x+i])))out[y][x]=heroInk}))
  return out
}
// Doubling with corner detection keeps turned pixels clean.
function smoothDouble(g){
  const out=lookGrid(g[0].length*2,g.length*2)
  g.forEach((row,y)=>row.forEach((p,x)=>{
    const a=g[y-1]?.[x]||'',b=row[x+1]||'',c=row[x-1]||'',e=g[y+1]?.[x]||''
    out[2*y][2*x]=c===a&&c!==e&&a!==b?a:p
    out[2*y][2*x+1]=a===b&&a!==c&&b!==e?b:p
    out[2*y+1][2*x]=e===c&&e!==b&&c!==a?c:p
    out[2*y+1][2*x+1]=b===e&&b!==a&&e!==c?e:p
  }))
  return out
}
function turnItem(item,[gx,gy],[hx,hy],degrees,size){
  const out=lookGrid(),src=smoothDouble(smoothDouble(item)),t=degrees*Math.PI/180,c=Math.cos(t),s=Math.sin(t)
  out.forEach((row,y)=>row.forEach((_,x)=>{
    const dx=x-hx,dy=y-hy
    row[x]=src[Math.floor((gy+.5+(dx*s+dy*c)/size)*4)]?.[Math.floor((gx+.5+(dx*c-dy*s)/size)*4)]||''
  }))
  return inkEdges(out)
}
function drawArm(arm,[sx,sy],[hx,hy]){
  const out=lookGrid(),n=Math.max(Math.abs(hx-sx),Math.abs(hy-sy))*2||1,flat=Math.abs(hx-sx)>=Math.abs(hy-sy)
  const dot=(x,y,ink)=>{if(out[y])out[y][x]=ink}
  for(let i=0;i<=n;i++)for(const k of [0,1,2])
    dot(Math.round(sx+(hx-sx)*i/n)+(flat?0:k-1),Math.round(sy+(hy-sy)*i/n)+(flat?k-1:0),i/n>.62&&i/n<.84?arm.cuff:arm.sleeve[k])
  for(const [u,v,k] of [[0,-1,1],[1,-1,1],[0,0,0],[1,0,0],[0,1,0]])dot(hx+u,hy+v,arm.hand[k])
  return inkEdges(out)
}
function drawLine(grid,[x,y],[u,v],ink){
  const n=Math.max(Math.abs(u-x),Math.abs(v-y))||1
  for(let i=0;i<=n;i++)grid[Math.round(y+(v-y)*i/n)][Math.round(x+(u-x)*i/n)]=ink
}
// Inventory pictures are pixel tiles with their own outline, which the turned copy redraws.
const itemGrids=new Map()
function itemGrid(d,id){
  if(!itemGrids.has(id)){
    const art=icon(d.items[id].icon,40),[,w,h]=art.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number),grid=lookGrid(18,18)
    const left=w>=16?(18-w)/2:2,top=18-h-(w>=16?(18-h)/2:0)
    for(const [,ink,path] of art.matchAll(/<path fill="(#[0-9a-f]{6})" d="([^"]+)"/gi)){
      if(/^#(07060c|190f26|100e18)$/i.test(ink))continue
      for(const [,x,y] of path.matchAll(/M(\d+) (\d+)h1/g))if(grid[+y+top])grid[+y+top][+x+left]=ink
    }
    // One-sided axes are mirrored along the handle so the blade faces the enemy.
    if(d.items[id].weaponType==='Axe'){
      let back=0
      eachInk(grid,(ink,x,y)=>{back+=x+y<17?1:x+y>17?-1:0})
      if(back>0){
        const turned=lookGrid(18,18)
        eachInk(grid,(ink,x,y)=>{turned[17-x][17-y]=ink})
        turned.forEach((row,y)=>{grid[y]=row})
      }
    }
    itemGrids.set(id,grid)
  }
  return itemGrids.get(id)
}
function toolGrid(name,tier){
  const key='tool/'+name+tier
  if(!itemGrids.has(key)){
    const rows=handTools[name].split('/'),middle=rows.findIndex(row=>/^[rR]/.test(row)),grid=lookGrid(24,24)
    const inks=name==='stick'?handInk:tierInk(name,tier)
    rows.forEach((row,j)=>[...row].forEach((ink,i)=>{if(ink!=='.')grid[10+j-middle][i]=inks[ink]}))
    itemGrids.set(key,grid)
  }
  return itemGrids.get(key)
}
const bareBodies=new Map()
function bareBody(role){
  if(!bareBodies.has(role)){
    const [colors,tile]=heroBodies[role],ink={k:heroInk},cells=[]
    for(const color of colors.split(' '))ink[color[0]]='#'+color.slice(1)
    const rows=tile.split('/')
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')cells.push([x,y,v,ink[v]])}))
    bareBodies.set(role,{cells,tall:rows.length})
  }
  return bareBodies.get(role)
}
function heroFrame(role,{item,grip,pose:[px,py,degrees],size=1,bow,pull,shield,armour,leg=0,step=0,line=0,lean=0}){
  const {cells,arm,pad}=armour,grid=lookGrid(),body=lookGrid()
  const top=lookFloor-bareBody(role).tall-step,tilt=y=>y<20?lean:y<26?lean>>1:0,split=role==='ranger'?14:12
  for(const [x,y,ink] of cells)body[y+top-(leg&&role!=='arcanist'&&y>=26&&(leg===1)===(x<split)?1:0)][x+lookLeft+tilt(y)]=ink
  layer(grid,inkEdges(body))
  if(shield){
    const front=lookGrid()
    eachInk(shield,(v,x,y)=>{front[y+top+14][x+lookLeft-6]=v})
    layer(grid,inkEdges(front))
  }
  const shoulder=[shoulderAt[0]+lookLeft+lean,shoulderAt[1]+top],hand=[shoulder[0]+px,shoulder[1]+py]
  if(item){
    // The painted string and arrow are removed so the string can follow the other hand.
    const held=bow?item.map(row=>row.map(v=>['#cfc7b4','#c98d4e','#f4fbff'].includes(v)?'':v)):item
    const front=turnItem(held,grip,hand,degrees,size)
    if(bow){
      const tips=[]
      front.forEach((row,y)=>{const x=row.findIndex(v=>v&&v!==heroInk);if(x>=0)tips.push([x,y])})
      const nock=[pull?shoulder[0]-5:tips[0][0]-1,hand[1]]
      for(const tip of [tips[0],tips.at(-1)])drawLine(front,tip,nock,bowString)
      if(pull){
        const y=nock[1]-1,end=hand[0]+4
        for(let x=nock[0];x<=end+1;x++)front[y][x]=x>=end?'#ffffff':x<nock[0]+3?'#ff7a4d':'#e0a860'
        front[y-1][end]='#dfe9ef';front[y+1][end]='#8a9aae'
        layer(front,drawArm(arm,[lookLeft+7,shoulder[1]],[nock[0]+1,y]))
      }
    }
    if(line){
      let tip=[0,lookH]
      eachInk(front,(v,x,y)=>{if(v!==heroInk&&y<tip[1])tip=[x,y]})
      drawLine(front,[tip[0]+1,tip[1]+1],[tip[0]+1,Math.min(lookFloor-8,tip[1]+line)],bowString)
    }
    layer(grid,front)
  }
  layer(grid,drawArm(arm,shoulder,hand))
  // The near shoulder plate sits on top of the arm.
  const plate=lookGrid()
  for(const [x,y,ink] of pad)plate[y+shoulder[1]][x+shoulder[0]]=ink
  return layer(grid,inkEdges(plate))
}
function lookSVG(grid,box=[0,0,lookW,lookH]){
  const paths={}
  grid.forEach((row,y)=>{
    for(let x=0,end;x<lookW;x=end){
      end=x+1
      while(end<lookW&&row[end]===row[x])end++
      if(row[x])paths[row[x]]=(paths[row[x]]||'')+'M'+x+' '+y+'h'+(end-x)+'v1H'+x+'z'
    }
  })
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.join(' ')+'" shape-rendering="crispEdges">'+Object.entries(paths).map(([ink,path])=>'<path fill="'+ink+'" d="'+path+'"/>').join('')+'</svg>'
}
// Heroes without a weapon still fight, so they carry their starter one.
function heldGear(d,role,worn){
  const wielded=worn?.[role==='ranger'?'ranged':'main'],id=d.items[wielded]?wielded:d.classes[role].starter,off=worn?.off,kind=d.items[id]?.weaponType
  return {id,kind,shield:d.items[off]&&role==='vanguard'?off:'',armour:armourKey(worn)}
}
// Rest first, then the frames of one attack.
function fightPoses(role,kind){
  if(kind==='Bow')return [[9,0,-45,{pull:true}],[9,0,-45]]
  if(kind==='Crossbow')return [[9,0,-45],[7,-1,-38]]
  if(kind==='Staff'||kind==='Wand')return [[7,3,45],[8,1,14]]
  return [[4,4,0],[5,-6,40],[6,3,-52]]
}
function gearOptions(d,{id,kind,shield}){
  return {item:itemGrid(d,id),bow:kind==='Bow',shield:shield?itemGrid(d,shield):null,
    ...(kind==='Bow'?{grip:[10,7],size:1.35}:kind==='Crossbow'?{grip:[8,9],size:1.2}:kind==='Staff'||kind==='Wand'?{grip:[7,10],size:1.3}:{grip:[4,13],size:1})}
}
const lookCache=new Map()
function remembered(key,make){
  if(!lookCache.has(key)){
    if(lookCache.size>60)lookCache.clear()
    lookCache.set(key,make())
  }
  return lookCache.get(key)
}
// Frames for the scene. Work frames loop in CSS; fight frames play when a blow lands.
function heroFrames(d,role,worn,skill,tier=0){
  role||='ranger'
  const work=heroWork[skill],gear=heldGear(d,role,worn)
  return remembered([role,work?skill+tier:gear.id+'/'+gear.shield,gear.armour].join('/'),()=>{
    const [tool,poses,extra={}]=work||['',fightPoses(role,gear.kind)]
    const options=work?{item:toolGrid(tool,tier),size:1.25,...extra,grip:[extra.grip||1,10]}:gearOptions(d,gear)
    const armour=dressBody(d,role,worn,bareBody(role).cells,heroArms[role])
    return poses.map(pose=>lookSVG(heroFrame(role,{...options,armour,...pose[3],pose}))).join('')
  })
}
function heroPortrait(d,role,worn){
  const gear=heldGear(d,role,worn)
  return remembered(['portrait',role,gear.id,gear.shield,gear.armour].join('/'),()=>{
    const grid=heroFrame(role,{...gearOptions(d,gear),armour:dressBody(d,role,worn,bareBody(role).cells,heroArms[role]),pose:fightPoses(role,gear.kind)[0],...fightPoses(role,gear.kind)[0][3]})
    const top=grid.findIndex(row=>row.some(Boolean))
    return lookSVG(grid,[2,top,46,lookH-top])
  })
}
// Every portrait reads --look-<role>, so one update dresses the whole interface.
let dressed=''
function dressHeroes(s,d,root=globalThis.document?.documentElement){
  const worn=role=>role===s.role?s.equipped:s.loadouts?.[role]
  const key=Object.keys(heroBodies).map(role=>Object.values(heldGear(d,role,worn(role))).join()).join('/')
  if(key===dressed||!root?.style?.setProperty)return
  dressed=key
  for(const role of Object.keys(heroBodies))root.style.setProperty('--look-'+role,'url("data:image/svg+xml,'+encodeURIComponent(heroPortrait(d,role,worn(role)))+'")')
}


// ui/raids.js





// Drawn by tools/creature-art.py.
function raidPortrait(key){
  return '<img class="raidArt" alt="" src="art/raid-'+key+'.png">'
}
function raidMeter(value,max){
  return '<div class="rd-track"><i style="width:'+Math.min(100,Math.max(0,value*100/max))+'%"></i></div>'
}
function raidCard(s,d,h,party){
  const r=s.raids,c=d.classes[h.role],t=d.raidTactics[h.role],alt=r.tactics[h.i]
  const name=h.job?.name||c.name,hp=h.stats?.health||0,left=Math.max(0,hp-(h.unit?.wounds||0))
  return '<article class="rd-hero"><div class="rd-row"><span class="rd-look" aria-hidden="true">'+heroPortrait(d,h.role,h.role===s.role?s.equipped:s.loadouts?.[h.role])+'</span><div><small>'+
    (party?t.role:'Solo')+' · '+c.name+'</small><b>'+name+(h.rank?' · '+h.rank:'')+'</b></div></div>'+
    (h.stats?`<small>${h.weapon} · ${h.slots} worn</small>
    <div class="rd-numbers"><span>${left} / ${hp} HP</span><strong>~${Math.round(h.stats.dps*h.power)} DPS</strong></div>
    ${raidMeter(left,hp)}
    <div class="rd-numbers"><small>Dealt ${fmt(h.unit.damage)}</small><small>Taken ${fmt(h.unit.taken)}</small><small>Healed ${fmt(h.unit.healed)}</small></div>`:'')+
    (h.issue?'<small class="rd-issue">'+h.issue+'</small>':'')+
    (party?`<button data-raid="stance" data-value="${h.role}" ${r.active?'disabled':''} aria-label="Change ${c.name} tactic, currently ${alt?t.alt:t.power}">${alt?t.alt:t.power} ⇄</button>
    <small>${alt?t.other:t.text}</small>`:'')+'</article>'
}
function raidsPage(s,d){
  const r=s.raids,a=d.raids[r.focus],f=raidBoss(r,d),team=raidTeam(s,d),issue=raidGate(s,d,team)
  const dps=team.reduce((v,h)=>v+(h.stats?.dps||0)*(h.power||1),0)
  const done=r.result==='win'&&!r.active
  const lost=r.result==='loss'
  const state=r.active?'In battle':lost?(r.elapsed>=f.limit*1000?'Time expired':'Party defeated'):done?'Victory':r.result==='interrupted'?'Withdrawn':'Prepare'
  const bonus=f.surge?2:1,prize=d.items[a.prize],phase=combatPhase(f,r.wounds)
  return `<div class="rd">
    <div class="rd-tabs">${Object.entries(d.raids).map(([id,e])=>`<button data-raid="select" data-value="${id}" aria-pressed="${id===r.focus}" ${r.active?'disabled':''}>
      ${raidPortrait(e.bosses.at(-1).art)}<span><small>${e.party?'Raid':'World event'} · ${e.level}</small>${e.name}</span></button>`).join('')}</div>
    <div class="rd-board">
    <section class="frame rd-fight" data-region="${r.focus}" style="--raid-scene:url(art/${d.zones[a.zone].art}.png)">
      <div class="rd-numbers"><small>${d.zones[a.zone].name} · ${a.party?'Three heroes':'Solo'}</small><strong>${state}</strong></div>
      ${a.party?'<div class="rd-route">'+a.bosses.map((boss,n)=>`<span class="${done||r.stage>n?'won':r.stage===n?'current':''}">${raidPortrait(boss.art)}<span>${boss.name}<small>${boss.move.element} · ${boss.limit}s</small></span></span>`).join('')+'</div>':''}
      <div class="rd-boss">${raidPortrait(f.art)}<div>
      <small>${a.party?'Boss '+(r.stage+1)+' / 3':f.surge?'Surge · Double rewards':done?'World event':'Surge in '+(4-r.wins[r.focus]%5)+' wins'}</small>
      <h2>${f.name}</h2><small>${f.move.name} · ${f.move.element} every ${f.move.every} attacks</small></div></div>
      <div class="rd-numbers"><b>${fmt(Math.max(0,f.health-r.wounds),false)} / ${fmt(f.health,false)} HP</b><span>${Math.ceil(f.limit-r.elapsed/1000)}s left</span></div>
      ${raidMeter(f.health-r.wounds,f.health)}
      <div class="rd-numbers"><small>${r.active?phase.name+' · +'+Math.round(100*(phase.power-1))+'%':done||lost?'Time · '+r.lastSeconds+'s':'Enrage at 25% HP'}</small><small>${r.active?'Special in '+(f.move.every-r.hits%f.move.every)+' hits':a.lore}</small></div>
      <div class="rd-controls"><button class="primary" data-raid="${r.active?'stop':'start'}" ${!r.active&&issue?'disabled':''}>${r.active?'Withdraw':a.party?'Enter raid':'Hunt boss'}</button>
      <button data-raid="repeat" aria-pressed="${r.repeat}">Repeat · ${r.repeat?'On':'Off'}</button></div>
      <small class="${issue?'rd-issue':''}">${issue||(r.active?'Withdraw ends the current run. All earned loot is kept.':'Starting pauses your current activity. Defeat stops repeat.')}</small>
    </section>
    <section class="frame rd-prize"><h2>Victory spoils</h2>
      <div class="rd-row">${icon(prize.icon,40)}<div><b>${prize.name}</b><small>${a.chance*bonus}% · ${prize.slot} · ${prize.ward.percent}% ${prize.ward.element} ward</small></div></div>
      <div class="rd-row">${icon(d.items[a.stash].icon,36)}<div><b>${a.quantity*bonus} × ${d.items[a.stash].name}</b>${coins(a.copper*bonus)}</div></div>
      <div class="rd-numbers"><span>Lifetime wins</span><strong>${fmt(r.wins[r.focus])}</strong></div>
      <small>This outing · ${r.runs} wins · ${r.drops} gear drops</small>
      <small>${a.party?'Defeat all three bosses to earn loot.':'Every fifth victory requires a surge. +25% boss HP, +20% damage, double loot and gear odds.'}</small>
    </section></div>
    <section class="frame rd-party">
      <div class="rd-numbers"><h2>${a.party?'Raid team':'Active hero'}</h2><strong>~${Math.round(dps)} DPS · ${a.recommended} suggested</strong></div>
      <div class="rd-grid">${team.map(h=>raidCard(s,d,h,a.party)).join('')}</div>
      <small>${a.party?'Clear Normal Sunless Court and bring three specialized heroes at Combat 60 with weapons. A single fallen hero ends the attempt. Recover 35% HP between bosses. Change tactics below each hero before entering.':'Only the active hero fights. Bring a weapon and gear suited to this boss.'} Expedition health starts full. No food, flasks or regular HP are consumed.</small>
      <div class="rd-controls"><button data-page="classes">Hero roster</button><button data-page="equipment">Equipment</button>${a.party?'<button data-page="dungeons">Dungeons</button>':''}</div>
    </section>
  </div>`
}
function raidsClick(button,s,d){
  return raidCommand(s,d,button.dataset.raid,button.dataset.value)
}


// systems/tempering.js



function temperOffer(s,d,id,finish=null){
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
function temperGear(s,d,id,expected){
  if(!expected)return false
  const offer=temperOffer(s,d,id,expected.finish)
  if(!offer||offer.issue||offer.rank!==expected.rank||offer.old!==expected.old)return false
  s.copper-=offer.copper
  for(const [key,n] of Object.entries(offer.inputs))s.items[key]-=n
  s.tempering[id]={rank:offer.rank+(offer.finish?0:1),finish:offer.finish||offer.old}
  return true
}


// systems/enchanting.js





function salvageOffer(s,d,id){
  const item=d.items[id]
  if(!canRoll(item)||item.bound||!s.items[id]||protectedItem(s,id))return null
  const materials=d.enchanting.salvage[item.rarity]
  if(!materials||s.queue.some(x=>d.actions[x.id]?.inputs?.[id])||d.actions[s.active]?.inputs?.[id])return null
  const q=Number(Object.keys(s.quality.bag[id]||{})[0]||0)
  const rolled=Object.values(s.quality.bag[id]||{}).reduce((a,b)=>a+b,0)
  return {materials,grade:rolled===s.items[id]?q:0,count:s.items[id],best:bestGrade(s,id)}
}
function disenchant(s,d,id,expected){
  return breakDown(s,d,id,expected,false)
}
function salvageGear(s,d,id,expected){
  return breakDown(s,d,id,expected,true)
}
function breakDown(s,d,id,expected,forge){
  const offer=salvageOffer(s,d,id)
  if(!offer||offer.count!==expected?.count||offer.grade!==expected.grade)return false
  if(forge){
    const n=d.temper?.yields[d.items[id].rarity]
    if(!n)return false
    offer.materials={forgeScale:n}
  }
  for(const [key,n] of Object.entries(offer.materials)){
    if(s.items[key]+(s.overflow[key]||0)+n>balance.xpLimit)return false
  }
  s.items[id]--
  trimGrades(s,id,s.items[id])
  for(const [key,n] of Object.entries(offer.materials))storeItem(s,d,key,n)
  return true
}
function runeSlot(role,rune){
  return rune.slot==='weapon'?(role==='ranger'?'ranged':'main'):rune.slot
}
function runeLabel(role,rune){
  const primary={ranger:'Agility',arcanist:'Spell Power',vanguard:'Strength'}
  return '+'+rune.amount+({primary:' '+(primary[role]||'primary stat'),armour:' Armour',guard:'% damage reduction',
    precision:'% critical chance',criticalBonus:'% critical damage'})[rune.stat]
}
function bindingIssue(s,d,id){
  const rune=d.enchanting.runes[id]
  if(!rune||!s.role)return 'Choose a hero'
  const slot=runeSlot(s.role,rune),prior=s.bindings[s.role]?.[slot]
  if(d.enchanting.runes[prior]?.rank>=rune.rank)return 'Already bound or stronger'
  if(level(s.xp.enchanting,false,'enchanting')<d.actions[id].level)return 'Train Enchanting'
  if(!s.equipped[slot])return 'Equip '+d.slots[slot]
  if(s.locked.includes(id))return 'Unlock rune in Inventory'
  if(!s.items[id])return s.overflow[id]?'Collect from overflow':'Craft a rune first'
  return ''
}
function bindRune(s,d,id,role){
  if(role!==s.role||bindingIssue(s,d,id))return false
  const slot=runeSlot(role,d.enchanting.runes[id])
  s.items[id]--
  const slots=s.bindings[role]??={}
  slots[slot]=id
  return true
}


// ui/tempering.js





let forgeReview=null
function forgeLabel(s,d,id){
  const piece=s.tempering?.[id]
  if(!piece)return ''
  const finish=d.temper.finishes[piece.finish]
  return '+'+piece.rank+' · '+temperBonus(d.items[id],piece.rank).label+(finish?' · '+finish.name+' '+finish.label:'')
}
function forgeLinks(s,d,id,bag=false){
  const item=d.items[id]
  if(!d.temper||!item?.slot||item.starter)return ''
  const info=forgeLabel(s,d,id)
  const salvage=bag&&salvageOffer(s,d,id)
  return `${info?'<small class="plus">Tempered '+info+'</small>':''}
    <button class="wide" data-temper="${id}">${icon('anvil',21)} Upgrade &amp; reforge</button>
    ${salvage?'<button class="wide" data-break-gear="'+id+'">Salvage · +'+d.temper.yields[item.rarity]+' Forge Scale</button>':''}`
}
function openTemperBench(s,d,id,choice){
  const item=d.items[id],work=s.tempering[id],rank=work?.rank||0
  if(!item?.slot||item.starter)return
  const next=temperOffer(s,d,id)
  const picks=Object.entries(d.temper.finishes)
  const preview=choice||(!next?picks.find(([key])=>key!==work.finish)[0]:null)
  const offer=temperOffer(s,d,id,preview)
  if(!offer)return
  forgeReview={id,offer,kind:'temper'}
  const costs=Object.entries(offer.inputs).map(([key,n])=>
    `<div class="recordLine"><span>${icon(d.items[key].icon,24)} ${d.items[key].name}</span>
    <b class="${s.items[key]<n?'minus':'plus'}">${s.items[key]} / ${n}</b></div>`).join('')
  const finish=d.temper.finishes[preview]
  modal('Ember &amp; Anvil',`<section class="vaultRecord">
    <h3 class="tier${item.rarity}">${icon(item.icon,40)} ${item.name} +${rank}</h3>
    <progress class="wide" max="${d.temper.limit}" value="${rank}" aria-label="Upgrade rank"></progress>
    <p>${forgeLabel(s,d,id)||'Unmodified'} · ${rank} / ${d.temper.limit}</p>
    <small>Permanent for every copy of this item. Identical pieces grant the bonus once. Quality and runes stay intact.</small></section>
    ${next?`<button class="wide" data-temper="${id}" aria-pressed="${!preview}">Upgrade to +${rank+1} · ${temperBonus(item,rank+1).label} total</button>`:'<p>Maximum rank reached</p>'}
    <h3>Reforge · ${rank?'Choose one secondary bonus':'Unlock at +1'}</h3>
    ${picks.map(([key,f])=>`<button class="wide" data-temper="${id}" data-finish="${key}" aria-pressed="${key===preview}" ${!rank||work.finish===key?'disabled':''}>${f.name} · ${f.label} ${work?.finish===key?'✓ Active':''}</button>`).join('')}
    <section class="vaultRecord"><h3>${finish?'Reforge · '+finish.name:'Upgrade to +'+(rank+1)}</h3>
    ${finish&&work.finish?'<p>Replaces '+d.temper.finishes[work.finish].name+'.</p>':''}
    ${costs}<div class="recordLine"><span>Cost</span><b>${coins(offer.copper,false)} / ${coins(s.copper,false)} held</b></div>
    <small>Salvage spare gear in Inventory. Smelt bars, cut gems and refine enchanting materials in Professions.</small>
    </section><button class="wide primary" data-commit-forge="yes" ${offer.issue?'disabled':''}>${offer.issue||(finish?'Confirm reforge · '+finish.name:'Confirm upgrade +'+(rank+1))}</button>`)
}
function forgeClick(b,s,d,game){
  const x=b.dataset
  if(x.temper)openTemperBench(s,d,x.temper,x.finish)
  else if(x.breakGear){
    const id=x.breakGear,item=d.items[id],offer=salvageOffer(s,d,id)
    if(!offer)return true
    forgeReview={id,offer,kind:'salvageGear'}
    modal('Salvage one copy?',`<p>Destroy one ${item.name} (${offer.grade?offer.grade+'% quality':'standard'}) for ${d.temper.yields[item.rarity]} Forge Scale.</p>
      <p>${offer.count===1?'Last copy in your bag.':'The weakest copy goes first.'} This cannot be undone.</p>
      <div class="buttons"><button data-close>Cancel</button><button class="danger" data-commit-forge="yes">Confirm salvage</button></div>`)
  }else if(x.commitForge&&forgeReview){
    const {id,offer,kind}=forgeReview
    forgeReview=null
    el('dialog').close()
    const ok=game.manage(kind,id,offer)
    toast(ok?(kind==='temper'?d.items[id].name+' · '+forgeLabel(s,d,id):'Recovered Forge Scale'):'Gear or supplies changed. Review again.')
    if(ok&&kind==='temper')openTemperBench(s,d,id)
  }else return false
  return true
}


// systems/fort.js




// ranks holds finished levels. paid marks the level under construction, whose progress is its activity count.
const freshFort=()=>({ranks:{},paid:[]})
function fortOpen(s,d){return !!d.fort&&s.quests[d.fort.quest]==='done'}
function nextStage(s,d,key){
  const rank=fortRank(s,key)+1,id='fort_'+key+rank,step=d.fort.steps[id]
  return step?{id,rank,step,...d.fort.stages[rank-1],done:s.counts[id],paid:s.fort.paid.includes(key)}:null
}
// Every requirement of the next level, met or not, in the order the card lists them.
function fortNeeds(s,d,key,next=nextStage(s,d,key)){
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
function fortOffer(s,d,key){
  if(!d.fort||!Object.hasOwn(d.fort.buildings,key))return null
  const next=nextStage(s,d,key)
  if(!next)return {issue:'Finished'}
  const issue=!fortOpen(s,d)?'Find the fort first':next.paid?'Paid':
    fortNeeds(s,d,key,next).find(need=>!need.met)?.issue||''
  return {...next,issue}
}
function payFort(s,d,key,rank){
  const offer=fortOffer(s,d,key)
  if(!offer||offer.issue||offer.rank!==rank)return false
  s.copper-=offer.price
  for(const [id,n] of Object.entries(offer.materials))s.items[id]-=n
  s.fort.paid.push(key)
  return true
}
// The last step opens the level at once, on screen or while away.
function finishFort(s,d,a){
  s.fort.ranks[a.fort]=a.rank
  s.fort.paid=s.fort.paid.filter(key=>key!==a.fort)
  for(const id of Object.keys(s.overflow))collectStack(s,d,id)
  return {name:d.fort.buildings[a.fort].name,rank:a.rank}
}
function readFort(v,s,d,guard){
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


// systems/world.js
// Reputation is derived from lifetime progress. Old hunts count, but never replace local stories.
function standing(s,d,key){
  const p=d.provinces[key]
  const hunts=d.zones[key].hunts.reduce((n,id)=>n+s.counts[d.monsters[id].huntId||id],0)
  const score=Math.min(30,hunts)+Math.min(60,s.counts[p.gather])+p.steps.filter(k=>s.quests[k]==='done').length*20+
    Math.min(30,10*s.counts[p.rareId])+(s.secrets.includes(key)?20:0)
  const rank=d.standing.filter(([,n])=>score>=n).length-1
  return {score,rank}
}
function investigate(s,d,key,index){
  const p=d.provinces[key]
  if(!p||s.secrets.includes(key)||standing(s,d,key).rank<1||index!==p.answer)return false
  s.secrets.push(key)
  return true
}
// One saved sighting per province. Idle batches stop rolling at the first success.
function gatherRegion(s,d,key,count,pay){
  const p=d.provinces[key],start=s.counts[p.gather]
  const score=standing(s,d,key).score
  const toHonour=score>=150?0:Math.min(60,start)+150-score>60?Infinity:150-score
  if(count>toHonour)pay.items[p.mat]+=Math.floor((start+count)/5)-Math.floor((start+toHonour)/5)
  let missed=s.tracks[key]||0
  if(missed===-1)return
  for(let n=0;n<count;n++){
    s.trackSeed=(Math.imul(s.trackSeed,1664525)+1013904223)>>>0
    if(++missed>=d.tracking.limit||s.trackSeed/4294967296<d.tracking.chance){
      missed=-1
      pay.sighting=p.rare[0]
      break
    }
  }
  s.tracks[key]=missed
}


// systems/training.js



function newRecord(){
  return {xp:0,rank:0,known:[],trial:null,progress:0,selected:null}
}
function veteran(old,data){
  if(!old.role)return {}
  if(!Object.hasOwn(data.classes,old.role)||!Object.hasOwn(data.classes[old.role].jobs,old.job))throw Error('Invalid class')
  const xp=Math.min(curve[data.training.cap],Math.max(curve[data.training.trialLevel],Math.floor(old.xp.adventuring*.75)))
  return {[old.role]:{...newRecord(),xp,rank:1,known:[old.job],selected:old.job}}
}
function validTraining(s,d){
  const t=s.training,rules=d.training
  if(!t||typeof t!=='object'||Array.isArray(t))return false
  if(s.role===null?Object.keys(t).length:t[s.role]?.selected!==s.job)return false
  return Object.entries(t).every(([key,r])=>{
    if(!Object.hasOwn(d.classes,key)||!r)return false
    const jobs=d.classes[key].jobs,lv=level(r.xp,false,'class')
    const valid=id=>typeof id==='string'&&Object.hasOwn(jobs,id)
    return Number.isSafeInteger(r.xp)&&r.xp>=0&&r.xp<=classCurve[rules.cap]&&
      Number.isInteger(r.rank)&&r.rank>=0&&r.rank<=rules.lessons.filter(([req])=>lv>=req).length&&
      Array.isArray(r.known)&&new Set(r.known).size===r.known.length&&r.known.every(valid)&&
      (r.known.length?r.known.includes(r.selected):r.selected===null)&&
      (!(r.trial||r.known.length)||(r.rank>0&&lv>=rules.trialLevel))&&
      (r.trial===null?r.progress===0:valid(r.trial)&&!r.known.includes(r.trial)&&Number.isInteger(r.progress)&&r.progress>=0&&r.progress<=rules.trials[jobs[r.trial].targets].total)
  })
}
function trainingAction(s,d,key,verb,id){
  if(!Object.hasOwn(d.classes,key)||s.running&&d.actions[s.active]?.foe)return false
  const rules=d.training,r=s.training[key],jobs=d.classes[key].jobs
  if(verb==='learn'){
    const price=s.role?rules.fee:0
    if(r||s.copper<price)return false
    s.copper-=price
    s.training[key]=newRecord()
    grantStarter(s,d,key)
    return true
  }
  if(!r)return false
  if(verb==='use')return key!==s.role
  if(key!==s.role)return false
  if(verb==='lesson'){
    const next=rules.lessons[r.rank]
    if(!next||level(r.xp,false,'class')<next[0]||s.copper<next[1])return false
    s.copper-=next[1]
    r.rank++
    return true
  }
  if(!Object.hasOwn(jobs,id)||!r.rank||level(r.xp,false,'class')<rules.trialLevel)return false
  if(verb==='switch'&&r.known.includes(id)&&id!==r.selected){r.selected=id;return true}
  if(verb==='start'&&!r.trial&&!r.known.includes(id)){r.trial=id;return true}
  if(r.trial!==id)return false
  if(verb==='finish'&&r.progress===rules.trials[jobs[id].targets].total){
    r.known.push(id)
    r.selected=id
  }else if(verb!=='abandon')return false
  r.trial=null
  r.progress=0
  return true
}


// systems/combat.js


// A boss is always alone. Preserve the player's pack preference for the next hunt.
function encounterSize(action,preferred,room=0){
  if(action?.rooms)return action.rooms[room].boss?1:3
  return action?.foe?.boss||action?.foe?.elite||action?.foe?.rare ? 1 : preferred
}

function newHunt(size=1){
  return {enemyStep:0,foodClock:0,room:0,enemyClock:0,injury:0,wounds:0,others:Array(size-1).fill(0),cooldown:0,respawn:0,time:0,dealt:0,taken:0,bleed:0,venom:0,ache:0,purse:0,shell:0,plan:null,log:[]}
}
// shell holds one bit for each creature of the pack.
// Leaving a thief alive hands the coins back. Only a lost fight costs them.
function returnPurse(s){
  s.copper+=s.hunt.purse
  s.hunt.purse=0
}
// What a landed special attack adds, by monster type.
function sting(s,foe,stats,hits,amount,actual){
  const h=s.hunt,type=foe.type
  if(type.bleed)h.bleed+=Math.round(actual*type.bleed/100)
  if(type.venom)h.venom=Math.min(typeRules.doses,h.venom+hits*type.doses)
  if(type.drain){
    const heal=Math.floor(amount*type.drain*(100-stats.ward)/10000)
    if(h.wounds<foe.health)h.wounds=Math.max(0,h.wounds-heal)
    else{
      const i=h.others.findIndex(n=>n<foe.health)
      h.others[i]=Math.max(0,h.others[i]-heal)
    }
  }
  if(type.steal&&s.copper){
    const coins=Math.min(s.copper,theft(foe)*hits)
    s.copper-=coins
    h.purse+=coins
  }
}
// Bleeding and poison hurt on whole seconds of the fight clock and carry over to the next enemy.
// Between enemies they never take the last point of health.
function ache(h,foe,stats,potion,between){
  let harm=0
  if(h.bleed&&h.time%typeRules.bleedPeriod===0){
    harm=bleedTick(h.bleed)
    h.bleed-=harm
  }
  if(h.venom&&h.time%typeRules.venomPeriod===0){
    harm+=potionHit(venomTick(foe,stats,h.venom),false,potion)
    h.venom--
  }
  harm=Math.max(0,Math.min(harm,stats.health-h.injury-(between?1:0)))
  h.injury+=harm
  h.taken+=harm
  h.ache+=harm
}
// Typed enemies pick their next attack as the swing begins, each creature for itself, so the bar can
// name it. plan holds one bit for each creature using its special; null means not chosen yet.
function planTurn(s,foe){
  const h=s.hunt
  h.plan=0
  for(let i=0;i<=h.others.length;i++)if((i?h.others[i-1]:h.wounds)<foe.health&&usesTrick(s,foe))h.plan|=1<<i
}
function foeTurn(s,foe,stats,potion){
  if(!foe.type)return strike(s,foe,stats,false,null,potion)
  const h=s.hunt,normal=[],special=[]
  for(let i=0;i<=h.others.length;i++)if((i?h.others[i-1]:h.wounds)<foe.health)(h.plan>>i&1?special:normal).push(i)
  h.plan=null
  if(normal.length)strike(s,foe,stats,false,null,potion,normal)
  if(special.length)strike(s,foe,stats,false,null,potion,special,true)
}
// A pack attacks together. Each living creature rolls its own hit and takes damage separately.
function strike(s,foe,stats,outgoing,ability,potion,only,trick){
  const h=s.hunt
  let variant=0,extra=0
  const charged=!outgoing&&foe.move&&h.enemyStep===foe.move.every-1
  const percent=outgoing?100:(trick?foe.type.hit:100)/100*(charged?specialPower(foe,h,stats):100)*(combatPhase(foe,h.wounds)?.power||1)
  if(!outgoing&&foe.move)h.enemyStep=charged?0:h.enemyStep+1
  if(ability){
    const wound=[h.wounds,...h.others].find(n=>n<foe.health)
    if(ability.mastery>=10&&wound===0)variant=1
    else if(ability.mastery>=40&&wound>=foe.health/2)variant=2
  }
  let amount=0,actual=0,targets=0,kills=0,kind='Miss',landed=0
  for(let i=0;i<=h.others.length;i++){
    const wound=i?h.others[i-1]:h.wounds
    if(wound===foe.health||only&&!only.includes(i))continue
    if(outgoing && targets>=(ability?.targets||1))break
    targets++
    const hit=rollHit(s,stats,outgoing,ability?ability.damage+[0,15,30][variant]:percent)
    extra+=hit.extra||0
    if(hit.amount)landed++
    if(outgoing&&h.shell>>i&1&&!ability&&hit.amount){
      hit.amount=shellHit(foe,stats,hit.amount-hit.extra)+hit.extra
      h.shell-=1<<i
    }
    if(outgoing&&s.fed&&hit.amount)hit.amount+=s.power
    hit.amount=potionHit(hit.amount,outgoing,potion)
    if(kind!=='Critical'&&(hit.amount||!amount))kind=hit.kind
    amount+=hit.amount
    if(outgoing){
      const dealt=Math.min(hit.amount,foe.health-wound)
      actual+=dealt
      if(i)h.others[i-1]+=dealt
      else h.wounds+=dealt
      if(wound+dealt===foe.health){
        kills++
        h.shell&=~(1<<i)
      }
    }else{
      const taken=Math.min(hit.amount,stats.health-h.injury)
      actual+=taken
      h.injury+=taken
    }
  }
  if(outgoing){
    h.dealt+=actual
    if(stats.siphon)h.injury=Math.max(0,h.injury-Math.floor(actual*stats.siphon))
  }
  else{
    h.taken+=actual
    if(trick&&foe.type.shell)for(const i of only)h.shell|=1<<i
    if(trick&&landed)sting(s,foe,stats,landed,amount,actual)
    if(charged&&foe.move.mode==='drain')h.wounds=Math.max(0,h.wounds-drainHeal(actual))
  }
  h.log.unshift({...(charged?{charged:true}:{}),...(trick?{trick:true}:{}),at:h.time,outgoing,kind,amount,actual,kill:kills>0,kills,targets,...(extra?{extra}:{}),...(variant?{variant}:{}),special:!!ability})
  if(h.log.length>6)h.log.pop()
  return kills
}
function eatRation(s,health,data){
  const h=s.hunt
  const id=readyFood(s,data)
  if(!s.items[id]||!h.injury||h.foodClock||h.injury>=health)return false
  h.injury=Math.max(0,h.injury-foodHealing(s,data,health))
  h.foodClock=balance.foodDelay
  s.items[id]--
  if(data?.items[id]?.bonus){
    s.power=data.items[id].bonus
    s.fed=data.cooking.duration
  }
  return true
}
function autoEat(s,health,data){
  if(s.autoEat && (health-s.hunt.injury)*100<=health*s.autoEat)eatRation(s,health,data)
}
// Without food a hurt hero rests between fights until healed. The time sits in respawn,
// so live play, time away and saves share one clock.
function canEat(s,data){
  return !!s.autoEat&&s.items[readyFood(s,data)]>0
}
function restTime(injury,health){
  return Math.ceil(injury/Math.ceil(health*balance.restHeal))*balance.regenPeriod
}
const longestRest=Math.ceil(1/balance.restHeal)*balance.regenPeriod
const isResting=h=>h.respawn>balance.respawn
// The dose covers the final tick of its duration. Rest and previews never use stock.
function dose(s,d,slot){
  if(!slot)return
  if(!slot.remaining&&slot.selected&&s.items[slot.selected]&&!s.hunt.respawn){
    s.items[slot.selected]--
    slot.active=slot.selected
    slot.remaining=d.alchemy.duration
  }
  return d.items[slot.active]?.potion
}
function passTime(h,ms,health,slot,potion){
  if(slot?.remaining){
    slot.remaining-=ms
    if(!slot.remaining)slot.active=null
  }
  if(h.time%balance.regenPeriod+ms>=balance.regenPeriod)
    h.injury=Math.max(0,h.injury-(h.respawn-ms>=balance.respawn?Math.ceil(health*balance.restHeal):Math.min(balance.regenCap,Math.ceil(health*balance.regen)))-potionRegen(health,potion))
  h.foodClock=Math.max(0,h.foodClock-ms)
  h.time+=ms
  h.cooldown=Math.max(0,h.cooldown-ms)
}

// Jump from event to event on long catch-ups. Player strikes resolve first on ties.
function advanceHunt(s,action,ms,gear,preview=false,data,limit=Infinity){
  const h=s.hunt,xp=rewards(action).xp
  let foe=action.rooms?.[h.room]||action.foe
  let earned=0,count=0,stats=fightStats(foe,s.xp[action.skill],gear)
  const slot=!preview&&data?s.flasks?.[s.role]:null
  while(ms>0&&count<limit){
    const potion=dose(s,data,slot)
    autoEat(s,stats.health,data)
    const next=Math.min(ms,slot?.remaining||Infinity,balance.regenPeriod-h.time%balance.regenPeriod,h.foodClock||Infinity)
    if(isResting(h)&&(h.injury===0||canEat(s,data)))h.respawn=balance.respawn
    const beat=h.bleed||h.venom?typeRules.bleedPeriod-h.time%typeRules.bleedPeriod:Infinity
    const hurting=()=>(h.bleed||h.venom)&&h.time%typeRules.bleedPeriod===0
    if(h.respawn){
      const step=Math.min(next,h.respawn,beat)
      if(s.fed)s.fed=Math.max(0,s.fed-step)
      ms-=step;passTime(h,step,stats.health,slot,potion);h.respawn-=step
      if(hurting())ache(h,foe,stats,potion,true)
      if(!h.respawn){
        h.injury=Math.max(0,h.injury-victoryHealing(stats.health,gear.recovery))
        h.wounds=0
        h.others.fill(0)
        if(action.rooms){
          // Keep the rotation cooldown and any time left in this batch.
          h.room=(h.room+1)%action.rooms.length
          h.log=[]
          foe=action.rooms[h.room]
          h.others=Array(encounterSize(action,s.size,h.room)-1).fill(0)
          stats=fightStats(foe,s.xp[action.skill]+earned,gear)
        }
      }
      continue
    }
    if(foe.type&&h.plan===null)planTurn(s,foe)
    const step=Math.min(next,stats.swing-s.elapsed,foe.swing-h.enemyClock,beat)
    if(s.fed)s.fed=Math.max(0,s.fed-step)
    ms-=step;passTime(h,step,stats.health,slot,potion);s.elapsed+=step;h.enemyClock+=step
    if(s.elapsed===stats.swing){
      s.elapsed=0
      const cast=h.cooldown===0?gear.job:null
      const kills=strike(s,foe,stats,true,cast,potion)
      if(cast)h.cooldown=cast.cooldown
      if(kills){
        if(s.roomKills&&action.rooms&&(!foe.boss||foe.mini)&&!preview){
          const key=s.active+'-'+h.room
          s.roomKills[key]=(s.roomKills[key]||0)+kills
        }
        if(!action.rooms || h.room===action.rooms.length-1){
          earned+=combatGain(action,s.xp[action.skill]+earned,kills,fortPerk(s,'barracks'))
          count+=kills
          // Apply thresholds at the kill itself so offline combat uses the same rotation.
          if(data&&s.job&&!preview){
            const before=s.mastery[s.job]||0
            const after=Math.min(masteryGoal(100),before+kills*Math.round(xp/2))
            s.mastery[s.job]=after
            if(masteryLevel(before)!==masteryLevel(after)){
              gear.job=technique(data,s)
              gear.job.damage+=gear.resonance||0
            }
          }
        }
        stats=fightStats(foe,s.xp[action.skill]+earned,gear)
        if(h.wounds===foe.health && h.others.every(n=>n===foe.health)){
          h.enemyStep=h.enemyClock=h.shell=0
          if(hurting())ache(h,foe,stats,potion,true)
          h.plan=null
          if(h.purse)returnPurse(s)
          if(foe.rare&&data&&!preview){
            s.running=false
            h.wounds=0
            h.injury=Math.max(0,h.injury-victoryHealing(stats.health,gear.recovery))
            return count
          }
          const tired=!preview&&data&&!canEat(s,data)&&(stats.health-h.injury)<stats.health*balance.restBelow
          h.respawn=balance.respawn+(tired?restTime(h.injury,stats.health):0)
          continue
        }
      }
    }
    const hurts=hurting(),swings=h.enemyClock===foe.swing
    if(hurts)ache(h,foe,stats,potion)
    if(hurts||swings){
      if(swings){
        h.enemyClock=0
        if(preview||h.injury<stats.health)foeTurn(s,foe,stats,potion)
      }
      if(!preview && h.injury>=stats.health){
        s.defeat={id:s.active,room:h.room}
        s.fed=s.power=0
        if(slot){slot.active=null;slot.remaining=0}
        s.deaths++
        s.running=false
        s.elapsed=s.remainder=0
        s.hunt=newHunt(encounterSize(action,s.size))
        s.hunt.foodClock=balance.foodDelay
        return count
      }
      autoEat(s,stats.health,data)
    }
  }
  return count
}

// Sample the real rotation on an isolated copy with fixed XP and seed.
// Cache by relevant attributes so the preview never changes a live roll.
const simulations=new Map()
function killPeriod(action,xp,gear,preferred){
  const size=encounterSize(action,preferred)
  if(!action.foe||(!gear.job&&!gear.proc&&size===1&&!action.foe.type))return duration(action,xp,gear)
  const {min,max,swing,crit}=fightStats(action.foe,xp,gear)
  const key=[action.rooms?"run":"hunt",action.zone,action.foe.art,action.foe.name,gear.job?.effect,gear.job?.cooldown,gear.job?.targets,gear.job?.damage,gear.job?.mastery,gear.role,gear.block,gear.shield,gear.penetration,gear.strength,gear.agility,gear.intelligence,gear.spellPower,gear.precision,gear.criticalBonus,gear.guard,gear.recovery,gear.siphon,JSON.stringify(gear.wards),gear.proc?.name,gear.meleePower,gear.focusPower,gear.focusCrit,size,min,max,swing,crit].join('/')
  if(!simulations.has(key)){
    const sample={hunt:newHunt(size),elapsed:0,roll:1234,xp:{[action.skill]:xp},size}
    const time=900000
    const kills=advanceHunt(sample,{...action,xp:0},time,gear,true)
    if(simulations.size>=300)simulations.clear()
    simulations.set(key,time/Math.max(1,kills))
  }
  return simulations.get(key)
}

// A fixed-seed, one-minute trial. No food, loot or changes to the player's RNG.
const trials=new Map()
function danger(action,xp,gear,preferred){
  const size=encounterSize(action,preferred)
  const key=[action.zone,action.foe.art,action.foe.name,gear.job?.effect,gear.job?.cooldown,gear.job?.targets,gear.job?.damage,gear.job?.mastery,gear.role,gear.block,gear.shield,gear.penetration,gear.strength,gear.agility,gear.intelligence,gear.spellPower,gear.precision,gear.criticalBonus,gear.guard,gear.recovery,gear.siphon,JSON.stringify(gear.wards),gear.proc?.name,gear.meleePower,gear.focusPower,gear.focusCrit,size,fightStats(action.foe,xp,gear).health,gear.caster,gear.intelligence,gear.agility,gear.armour,gear.stamina,gear.weapon.min,gear.weapon.max,gear.weapon.swing].join('/')
  if(!trials.has(key)){
    const sample={hunt:newHunt(size),elapsed:0,roll:1234,xp:{[action.skill]:xp},active:action.zone,size,deaths:0}
    advanceHunt(sample,{...action,xp:0},60000,gear)
    const hp=fightStats(action.foe,xp,gear).health
    if(trials.size>300)trials.clear()
    trials.set(key,sample.defeat?'Deadly':sample.hunt.injury>=hp*.4?'Risky':'Favourable')
  }
  return trials.get(key)
}

// Other activities allow rest without making a quick page or skill switch a free heal.
function recoverAtRest(h,ms,health){
  if(!h.injury&&!h.foodClock)return
  const total=h.time+ms
  h.foodClock=Math.max(0,h.foodClock-ms)
  const ticks=Math.floor(total/balance.regenPeriod)
  h.injury=Math.max(0,h.injury-ticks*Math.ceil(health*balance.restHeal))
  h.time=h.injury||h.foodClock?total%balance.regenPeriod:0
}


// systems/equipment.js




// Swaps are atomic. Carry the fraction of an attack forward, rounded down to a game tick.
function swapGear(s,data,slot,id){
  if(!Object.hasOwn(data.slots,slot))return false
  if(gearLock(s,data,id))return false
  const old=s.equipped[slot]
  if((id===old&&(!id||bestGrade(s,id)<=wornGrade(s,slot))) || (id!==null && (!fits(data,id,slot)||!s.items[id])))return false
  const a=data.actions[s.active]
  const period=()=>fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
  const before=a?.foe?period():0
  applyGrades(s,gradePlan(s,{...s.equipped,[slot]:id},false,slot))
  if(id){s.items[id]--;s.found[id]=true}
  if(old)storeItem(s,data,old,1)
  s.equipped[slot]=id
  if(before)s.elapsed=Math.floor(s.elapsed*period()/(before*balance.tick))*balance.tick
  s.hunt.injury=Math.min(s.hunt.injury,fightStats(null,s.xp.adventuring,attributes(s.equipped,data,s)).health-1)
  return true
}

// A full bag must not hide an upgrade. View overflow gear as if it were collected.
function reachableGear(s,d){
  const spare=Object.keys(s.overflow||{}).filter(id=>d.items[id].slot)
  if(!spare.length)return s
  const items={...s.items},overflow={...s.overflow}
  for(const id of spare){items[id]+=overflow[id];delete overflow[id]}
  return {...s,items,overflow}
}

// True only when Equip Best would raise damage or survival without lowering the
// other. The answer is kept until the hero, target or owned gear changes.
let lastCheck='',lastAnswer=false
function upgradeWaiting(s,d){
  if(!s.role)return false
  const owned=Object.keys(d.items).filter(id=>d.items[id].slot&&(s.items[id]||s.overflow[id]))
  const key=[s.role,s.job,s.target,level(s.xp.adventuring,false,'adventuring'),...Object.values(s.equipped),
    ...owned.map(id=>id+Object.keys(s.quality?.bag[id]||{}).at(-1)+(s.items[id]>1))].join()
  if(key===lastCheck)return lastAnswer
  lastCheck=key
  const view=reachableGear(s,d),enemy=currentOpponent(s,d)
  const rate=(gear,from)=>{
    const t=fightStats(enemy,s.xp.adventuring,attributes(gear,d,from))
    return [t.dps,t.effectiveHealth]
  }
  const now=rate(s.equipped,s),next=rate(bestOutfit(s,d,'balanced'),view)
  return lastAnswer=next[0]>=now[0]&&next[1]>=now[1]&&next[0]*next[1]>now[0]*now[1]*1.02
}

// Compare complete outfits so procs, weapon speed and set thresholds are included.
function bestOutfit(s,d,mode){
  s=reachableGear(s,d)
  const pool={...s.items},slots=Object.keys(d.slots)
  for(const id of Object.values(s.equipped))if(id)pool[id]++
  const choices=Object.keys(pool).filter(id=>pool[id]&&d.items[id].slot&&!gearLock(s,d,id))
  const options=Object.fromEntries(slots.map(k=>[k,choices.filter(id=>fits(d,id,k))]))
  const enemy=currentOpponent(s,d)
  function rate(outfit){
    const t=fightStats(enemy,s.xp.adventuring,attributes(outfit,d,s))
    const hp=t.effectiveHealth
    return mode==='damage'?[t.dps,hp]:mode==='survival'?[hp,t.dps]:[hp*t.dps,t.dps]
  }
  let best={...s.equipped},score=rate(best)
  function tryOn(next){
    const value=rate(next)
    if(value[0]>score[0]||value[0]===score[0]&&value[1]>score[1]){
      best=next
      score=value
    }
  }
  // Alternate individual upgrades with pairs and full sets to cross bonus thresholds.
  for(let pass=0;pass<6;pass++){
    const last=best
    for(const slot of slots)for(const id of options[slot]){
      if(best[slot]!==id&&Object.values(best).filter(v=>v===id).length<pool[id])tryOn({...best,[slot]:id})
    }
    for(const set of Object.values(d.gearSets)){
      const ids=set.ids.filter(id=>choices.includes(id))
      function fitSet(next,remaining,used){
        if(!remaining.length)return tryOn(next)
        const [id,...rest]=remaining
        for(const slot of slots)if(!used.includes(slot)&&options[slot].includes(id)){
          if(next[slot]!==id&&Object.values(next).includes(id))continue
          fitSet({...next,[slot]:id},rest,[...used,slot])
        }
      }
      for(let i=0;i<ids.length;i++)for(const id of ids.slice(i+1))fitSet(best,[ids[i],id],[])
      if(set.three&&ids.length>=3)for(const omit of ids.slice(0,ids.length===3?1:4))fitSet(best,ids.length===3?ids:ids.filter(id=>id!==omit),[])
      if(ids.length>=4)fitSet(best,ids,[])
      if(ids.length>4){
        for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
          const four=ids.filter((_,k)=>k!==i&&(ids.length===5||k!==j))
          fitSet(best,four,[])
          if(ids.length===5)break
        }
      }
    }
    if(last===best)break
  }
  return best
}

// Consume bag items first to free space. Recalculate injury and swing only once.
function outfitChange(s,d,mode,expected){
  const next=bestOutfit(s,d,mode)
  if(expected&&Object.keys(next).some(k=>next[k]!==expected[k]))return false
  const plan=gradePlan(reachableGear(s,d),next,true)
  const changed=Object.keys(next).filter(slot=>s.equipped[slot]!==next[slot]||wornGrade(s,slot)!==(plan.worn[slot]||0))
  if(!changed.length)return false
  const a=d.actions[s.active]
  const stats=gear=>fightStats(a?.foe,s.xp.adventuring,attributes(gear,d,s))
  const before=stats(s.equipped),after=stats(next)
  // Take chosen pieces out of overflow first. Copies that still do not fit go back.
  const pulled=changed.map(slot=>next[slot]).filter((id,i,all)=>s.overflow[id]&&all.indexOf(id)===i)
  for(const id of pulled){s.items[id]+=s.overflow[id];delete s.overflow[id]}
  const delta={}
  for(const slot of changed){
    const old=s.equipped[slot],id=next[slot]
    if(old)delta[old]=(delta[old]||0)+1
    delta[id]=(delta[id]||0)-1
    s.found[id]=true
  }
  for(const [id,n] of Object.entries(delta))if(n<0)s.items[id]+=n
  for(const id of pulled)if(s.items[id]&&stackCount(s)>capacity(s,d)){s.overflow[id]=s.items[id];s.items[id]=0}
  for(const [id,n] of Object.entries(delta))if(n>0)storeItem(s,d,id,n)
  applyGrades(s,plan)
  s.equipped=next
  if(a?.foe)s.elapsed=Math.floor(s.elapsed*after.swing/(before.swing*balance.tick))*balance.tick
  s.hunt.injury=Math.min(s.hunt.injury,after.health-1)
  return true
}

function redeemGear(s,d,id){
  const item=d.items[id],key=item?.markSource
  if(!key||dungeonMarks(s,key)<item.cost)return false
  s.spentMarks[key]=(s.spentMarks[key]||0)+item.cost
  storeItem(s,d,id,1)
  return true
}


// core/tick.js


// Integer elapsed milliseconds are retained even between saves. For deterministic
// activities, consume a whole batch of fixed ticks without running a loop per tick.
function consumeTicks(state,ms) {
  const elapsed=state.remainder+Math.max(0,Math.floor(ms))
  const ticks=Math.floor(elapsed/balance.tick)
  state.remainder=elapsed%balance.tick
  return ticks
}


// core/game.js

















function createGame(state,data,bus) {
  let gear=attributes(state.equipped,data,state)
  function equip(slot,id){
    if(!swapGear(state,data,slot,id))return false
    gear=attributes(state.equipped,data,state)
    bus.emit('change',state.active)
    return true
  }
  function eat(){
    const a=data.actions[state.active]
    if(!a?.foe||!eatRation(state,fightStats(a.foe,state.xp.adventuring,gear).health,data))return false
    bus.emit('change',state.active)
    return true
  }
  function choose(id,internal=false) {
    if(id!==null && !Object.hasOwn(data.actions,id)) throw Error('Unknown activity.')
    const hunt=data.actions[id]
    if(hunt?.foe?.rare&&state.tracks[hunt.zone]!==-1)return false
    if(hunt?.province&&standing(state,data,hunt.province).rank<2)return false
    if(hunt?.inputs&&!craftLimit(state,hunt))return false
    if(hunt?.fort&&!fortSteps(state,data,hunt))return false
    if(hunt?.level && level(state.xp[hunt.skill],false,hunt.skill)<hunt.level)return false
    if(hunt?.foe){
      if(!siegeOpen(state,hunt)||missingClear(state,hunt)||hunt.story&&state.quests[hunt.story]!=="done")return false
      if(hunt.rooms ? level(state.xp[hunt.gate],false,hunt.gate)<hunt.required : level(state.xp[hunt.skill],false,hunt.skill)<hunt.foe.level)return false
      state.zone=hunt.zone
      state.target=id
    }else if(data.dungeons[state.zone]){
      state.zone=state.target=null
    }
    if(state.raids.active){state.raids.active=null;state.raids.result='interrupted'}
    if(id!==state.active) {
      returnPurse(state)
      const previous=state.hunt
      state.hunt=newHunt(encounterSize(hunt,state.size))
      if(previous.injury||previous.foodClock){
        state.hunt.injury=previous.injury
        state.hunt.foodClock=previous.foodClock
      }
      state.active=id
      state.elapsed=state.remainder=0
    }
    state.scheduled=internal||state.scheduled&&state.queue[0]?.id===id
    state.defeat=null
    state.running=id!==null
    if(!internal)bus.emit('change',id)
  }
  function train(role,verb,id){
    if(!trainingAction(state,data,role,verb,id))return false
    const job=state.training[role].selected
    if(verb==='start'||verb==='abandon'){
      bus.emit('change',state.active)
      return true
    }
    const ok=applyStyle(role,job,data.classes[role].jobs[job]?.targets||1)
    // New heroes hold their starter weapon from the first fight.
    const weapon=data.classes[role].starter,slot=data.items[weapon]?.slot
    if(verb==='learn'&&slot&&!state.equipped[slot]&&state.items[weapon])equip(slot,weapon)
    return ok
  }
  // Pack size can change during combat, but only the trainer can change a build.
  function specialize(role,job,size){
    if(!role||role!==state.role||job!==state.job||![1,3].includes(size))return false
    return size===state.size||applyStyle(role,job,size)
  }
  function applyStyle(role,job,size){
    if(!state.role&&state.quality.worn.null){
      state.quality.worn[role]=state.quality.worn.null
      delete state.quality.worn.null
    }
    size=changeLoadout(state,data,role,size)
    for(const [slot,id] of Object.entries(state.equipped)){
      const owner=data.items[id]?.weaponRole||data.items[id]?.role
      if(owner&&owner!==role){
        returnGrade(state,role,slot,id)
        state.equipped[slot]=null
        storeItem(state,data,id,1)
      }
    }
    Object.assign(state,{role,job,size})
    gear=attributes(state.equipped,data,state)
    returnPurse(state)
    const {room,injury,foodClock}=state.hunt
    state.hunt=newHunt(encounterSize(data.actions[state.active],size,room))
    Object.assign(state.hunt,{room,injury:Math.min(injury,fightStats(null,state.xp.adventuring,gear).health-1),foodClock})
    if(data.actions[state.active]?.foe)state.elapsed=state.remainder=0
    bus.emit('change',state.active)
    return true
  }
  function pause() {
    if(state.raids.active){state.raids.active=null;state.raids.result='interrupted'}
    state.running=false
    bus.emit('change',state.active)
  }
  function runQueue(){
    const id=state.queue[0]?.id
    if(!id||data.actions[id].foe&&!state.role||choose(id,true)===false)return false
    bus.emit('change',id)
    return true
  }
  function advance(ms,report){
    if(state.raids?.active)return advanceRaids(state,data,ms)
    if(!state.running)return null
    let time=Math.max(0,Math.floor(ms)),last=null
    while(time>0&&state.running){
      const id=state.active,a=data.actions[id],order=state.scheduled&&state.queue[0]
      let slice=time
      if(!a.foe&&(order||a.inputs||a.fort)){
        const period=workPeriod(a,state,data)
        const n=Math.min(order?order.left:Infinity,a.inputs?craftLimit(state,a):a.fort?fortSteps(state,data,a):Infinity)
        if(!n){state.running=false;bus.emit('queue',id);break}
        slice=Math.min(time,n*period-state.elapsed-state.remainder)
      }
      const h=state.hunt,start=h.time,rem=state.remainder
      const food={}
      if(report&&a.foe)for(const k of new Set(['ration',state.food,state.flasks[state.role]?.selected].filter(Boolean)))food[k]=state.items[k]
      const result=batch(slice,order?order.left:Infinity)
      if(report){
        for(const k in food){
          food[k]-=state.items[k]-(result?.items[k]||0)
          if(!food[k])delete food[k]
        }
        report(result,a.inputs,food)
      }
      const done=order&&result&&result.count>=order.left
      // A combat batch can finish its target with ticks to spare, even on a pack hit.
      if(a.foe&&done){
        slice=Math.min(slice,h.time-start-rem)
        state.remainder=0
      }
      time-=slice
      bus.emit('sample',{id,ms:slice,xp:result?.xp||0})
      if(result){
        last=result
      }
      if(!order||!result)break
      order.left-=result.count
      if(!done){
        if(!state.running&&!state.defeat)bus.emit('queue',id)
        break
      }
      state.queue.shift()
      state.running=state.scheduled=false
      const next=state.queue[0]?.id
      if(next&&!state.defeat&&(!data.actions[next].foe||state.role))choose(next,true)
      bus.emit('queue',next)
    }
    return last
  }
  function batch(ms,limit) {
    if(!state.running) return null
    const action=data.actions[state.active]
    const key=action.skill
    const msFixed=consumeTicks(state,ms)*balance.tick
    if(!msFixed)return null
    const startMastery=state.mastery[state.job]||0
    let count
    if(action.foe){
      const room=state.hunt.room,food=state.items.ration+(state.food==="ration"?0:state.items[state.food])
      count=advanceHunt(state,action,msFixed,gear,false,data,limit)
      const used=food-state.items.ration-(state.food==='ration'?0:state.items[state.food])
      if(used)bus.emit('food',used)
      if(room!==state.hunt.room)bus.emit('room',state.hunt.room)
    }
    else {
      if(state.hunt.injury||state.hunt.foodClock)recoverAtRest(state.hunt,msFixed,fightStats(null,state.xp.adventuring,gear).health)
      const period=workPeriod(action,state,data)
      state.elapsed+=msFixed
      count=Math.floor(state.elapsed/period)
      state.elapsed%=period
    }
    if(action.inputs){
      const available=craftLimit(state,action)
      count=Math.min(count,available)
      if(count===available){
        state.elapsed=state.remainder=0
        state.running=false
        if(!count)bus.emit('change',state.active)
      }
    }
    if(action.fort)count=Math.min(count,fortSteps(state,data,action))
    if(!count){
      if(state.defeat)bus.emit('defeat',state.defeat)
      return null
    }
    const pay=rewards(action,count)
    if(action.foe?.type?.extra)pay.copper+=thiefBonus(action,count)
    if(action.foe)pay.xp=combatGain(action,state.xp[key],count,fortPerk(state,'barracks'))
    if(action.foe&&state.role)Object.assign(pay,trainKills(state,data,action,count))
    if(action.foe&&state.job){
      const end=state.mastery[state.job]||0
      pay.masteryXP=end-startMastery
      pay.path=data.classes[state.role].jobs[state.job].name
      if(masteryLevel(end)>masteryLevel(startMastery))pay.masteryLevel=masteryLevel(end)
    }
    // A material stack can empty only on the last craft. Resolve earlier
    // qualities before releasing that slot, just as individual ticks do.
    const split=action.outputs?.length>1&&count>1&&Object.entries(action.inputs).some(([id,n])=>state.items[id]===n*paidCrafts(state,action,state.active,count))
    if(split){
      pay.items=craftBatch(state,action,count-1,data)
      for(const [id,n] of Object.entries(pay.items))storeItem(state,data,id,n)
      const final=craftBatch(state,action,1,data,count-1)
      for(const [id,n] of Object.entries(final)){
        storeItem(state,data,id,n)
        pay.items[id]=(pay.items[id]||0)+n
      }
    }else if(action.inputs)pay.items=craftBatch(state,action,count,data)
    const mastery=!action.fort&&data.tools?.[key]&&professionPay(state,data,state.active,count)
    if(mastery){
      pay.xp=mastery.xp
      pay.copper+=mastery.copper
      pay.profession=mastery
    }
    const before=level(state.xp[key],state.options.virtual,key)
    const cap=skillCurve(key)[data.skills[key].cap]??balance.xpLimit
    pay.xp=Math.min(pay.xp,Math.max(0,cap-state.xp[key]))
    if(key==='herbalism')pay.items[state.active]=apothecaryYield(data,state.counts[state.active],count)
    if(key==='fishing')fishingDrops(state,data,count,pay.items)
    if(key==='mining')miningDrops(state,data,count,pay.items)
    if(['mining','herbalism','alchemy','cooking','woodcutting','enchanting'].includes(key)){
      const output=action.outputs?.[0]||state.active
      pay.items[output]+=toolExtras(state,key,state.counts[state.active],count)
    }
    if(mastery?.extra)pay.items[action.outputs?.[0]||state.active]+=mastery.extra
    if(action.inputs)pay.consumed=paidCrafts(state,action,state.active,count)
    state.xp[key]+=pay.xp
    const visit=wildlifeReward(state,data,action,count)
    if(visit){
      pay.wildlife=visit
      pay.copper+=visit.copper
    }
    state.copper+=pay.copper
    if(action.region)gatherRegion(state,data,action.region,count,pay)
    if(action.foe?.rare)state.tracks[action.zone]=0
    state.counts[state.active]+=count
    if(action.foe){
      const grades={}
      rollLoot(state,action.foe,count,pay.items,data,grades)
      if(Object.keys(grades).length)pay.grades=grades
    }
    if(data.legacy)legacyPay(state,data,state.active,count,pay)
    for(const [id,n] of Object.entries(pay.items)){
      if(!split)storeItem(state,data,id,n)
      if(n&&state.overflow[id])pay.overflow=true
    }
    const after=level(state.xp[key],state.options.virtual,key)
    const result={...pay,count,id:state.active,before,after}
    if(action.fort){
      const forge=level(state.xp.smithing,false,'smithing')
      const gain=Math.min(rewards(action,count).xp,Math.max(0,skillCurve('smithing')[data.skills.smithing.cap]-state.xp.smithing))
      state.xp.smithing+=gain
      result.forge={xp:gain,before:forge,after:level(state.xp.smithing,false,'smithing')}
      if(!fortSteps(state,data,action)){
        result.built=finishFort(state,data,action)
        state.active=null
        state.running=state.scheduled=false
        state.elapsed=state.remainder=0
      }
    }
    const awards=earnTitles(state,data)
    if(awards.length)result.honours=awards
    bus.emit('reward',result)
    if(after>before) bus.emit('level',{skill:key,rank:after})
    if(result.forge?.after>result.forge?.before)bus.emit('level',{skill:'smithing',rank:result.forge.after})
    if(state.defeat)bus.emit('defeat',state.defeat)
    return result
  }
  function trade(vendor,id,side,n){
    if(side==='sell'&&protectedItem(state,id))return false
    const price=tradePrice(data,vendor,id,side,state)
    if(!price || !Number.isSafeInteger(n) || n<1 || n>tradeLimit(state,price,id,side))return false
    if(data.items[id].recipe&&(state.items[id]||n!==1))return false
    if(side==='buy'&&(!roomFor(state,data,id)||state.overflow[id]))return false
    const delta=side==='buy'?n:-n
    if(side==='buy')storeItem(state,data,id,n)
    else {state.items[id]+=delta;trimGrades(state,id,state.items[id])}
    const active=data.actions[state.active]
    if(active?.inputs&&!craftLimit(state,active))state.running=false
    state.copper-=price*delta
    bus.emit('change',state.active)
    return true
  }
  function upgradeTool(key,rank,stage){
    const deal=toolOffer(state,data,key)
    if(!deal?.ready||deal.rank!==rank||deal.stage!==stage)return false
    const {trial,inputs,next}=deal
    const a=data.actions[state.active]
    const fraction=a?.skill===key?state.elapsed/workPeriod(a,state,data):0
    for(const [id,n] of Object.entries(inputs))state.items[id]-=n
    state.copper-=next.price
    if(trial)state.spentMarks[trial.zone]=(state.spentMarks[trial.zone]||0)+trial.marks
    if(trial&&stage+1<data.tools[key].trials.length)state.trials[key]=stage+1
    else{
      delete state.trials[key]
      if(key==='mining')state.pick++
      else state.tools[key]=rank+1
      if(fraction)state.elapsed=Math.floor(fraction*workPeriod(a,state,data)/balance.tick)*balance.tick
    }
    if(a?.inputs&&!craftLimit(state,a))state.running=false
    bus.emit('change',state.active)
    return true
  }
  function upgradePick(index){
    return index<=3&&upgradeTool('mining',index-1,0)
  }
  function bulk(offer){
    if(!sellOffer(state,data,offer))return false
    const a=data.actions[state.active]
    if(a?.inputs&&!craftLimit(state,a))state.running=false
    bus.emit('change',state.active)
    return true
  }
  function manage(kind,index,expected){
    const edit={temper:temperGear,salvageGear,bind:bindRune,disenchant,redeem:redeemGear,outfit:outfitChange,talent:invest,bag:purchaseBag,collect:collectStack}
    if(!Object.hasOwn(edit,kind)||!edit[kind](state,data,index,expected))return false
    gear=attributes(state.equipped,data,state)
    bus.emit('change',state.active)
    return true
  }
  return {runQueue,bulk,manage,eat,choose,pause,advance,equip,train,specialize,trade,upgradePick,upgradeTool}
}


// core/events.js
function createBus() {
  const handlers=new Map()
  return {
    on(event,fn) {
      if(!handlers.has(event)) handlers.set(event,new Set())
      const set=handlers.get(event)
      set.add(fn)
      return ()=>set.delete(fn)
    },
    emit(event,detail) {
      for(const fn of handlers.get(event) || []) fn(detail)
    }
  }
}


// systems/forecast.js



// Each sample starts from the same inventory and injuries. Never expose the live loot stream.
function forecast(s,d,id){
  const a=d.actions[id]
  if(!s.role||!a?.foe)return null
  const samples=[]
  for(const seed of [1947,72651,394822]){
    const copy=JSON.parse(JSON.stringify(s))
    copy.queue=[]
    copy.scheduled=false
    copy.roll=seed
    copy.lootRoll=seed
    const engine=createGame(copy,d,createBus())
    if(engine.choose(id)===false)return null
    const h=copy.hunt,start=h.time,damage=h.dealt,injury=h.taken,xp=copy.xp[a.skill],before=copy.counts[id]
    let used={}
    engine.advance(3600000,(_,inputs,spent)=>{used=spent})
    samples.push({count:copy.counts[id]-before,xp:copy.xp[a.skill]-xp,used,
      dealt:h.dealt-damage,taken:h.taken-injury,lost:!!copy.defeat,room:copy.defeat?.room,seconds:Math.ceil((h.time-start)/1000)})
  }
  return samples
}


// ui/forecast.js




function showForecast(s,d,id){
  const runs=forecast(s,d,id),a=d.actions[id]
  if(!runs)return modal('Combat forecast','<p>Choose a class and unlock this encounter first.</p>')
  const mean=fn=>fmt(Math.round(runs.reduce((n,r)=>n+fn(r),0)/runs.length),false)
  const supplies=[...new Set(runs.flatMap(r=>Object.keys(r.used)))]
  const row=(name,value)=>`<div class="recordLine"><span>${name}</span><b>${value}</b></div>`
  const survived=runs.filter(r=>!r.lost).length
  const stats=fightStats(a.foe,s.xp.adventuring,attributes(s.equipped,d,s))
  const pct=n=>(100*n).toFixed(1)+'%'
  modal('Combat forecast',`<h3>${a.rooms?a.name:a.foe.name} · ${d.classes[s.role].name}</h3>
    <p>One hour · Three trials from current health, gear and supplies. Stops at defeat${a.foe.rare?' or after one sighting':''}. Queue ignored.</p>
    <section class="vaultRecord">
    ${row('Survived',survived+' / 3')}
    ${row(a.rooms?'Average clears':'Average kills',mean(r=>r.count))}
    ${row('Damage dealt / sec',mean(r=>r.dealt/Math.max(1,r.seconds)))}
    ${row('Damage taken / sec',mean(r=>r.taken/Math.max(1,r.seconds)))}
    ${row('Average Combat XP',mean(r=>r.xp))}
    ${supplies.map(k=>row(icon(d.items[k].icon,21)+' '+d.items[k].name,mean(r=>r.used[k]||0)+' used on average')).join('')||'<p>No supplies used</p>'}
    </section>
    ${runs.map((r,i)=>row('Trial '+(i+1)+' · '+r.count+(a.rooms?' clears':' kills'),r.lost?'Defeat · '+r.seconds+'s'+(a.rooms?' · Room '+(r.room+1):''):'Survived')).join('')}
    <details class="warSet"><summary>Matchup · ${a.foe.name}</summary>
      ${row('Accuracy / critical chance',pct(stats.accuracy)+' / '+pct(stats.crit))}
      ${row('Armour penetration',pct(stats.penetration))}
      ${row('Enemy damage reduction',pct(stats.enemyGuard))}
      ${row('Dodge / parry / block',pct(stats.dodge)+' / '+pct(stats.parry)+' / '+pct(stats.block))}
      ${row('Your damage reduction',pct(stats.reduction))}
      ${a.foe.move?row(a.foe.move.element+' resistance',stats.ward+'%'):''}
      <p>Damage rates include overkill limits and recovery time. Armour penetration scales with Strength, Agility or Spell Power according to class, with diminishing returns.</p>
    </details>
    <p>Estimates only. The forecast consumes nothing and leaves your activity running.</p>
    <button class="wide" data-command="meals">Choose food</button>`)
}


// ui/cottage.js




const cottageArt=compileTile(`................s....
...............s.....
.............ss......
.......rr.....bb.....
......rwwr....dd.....
.....rwgggrrrrbbrr...
....rwgffggrrrrrrrr..
...rwggffgggrprrrrpr.
..rwgggggggggrrrprrrr
.rrrrrrrrrrrrrppppppp
..bwbwwwwwbwbddwddwb.
..bwbwbbbwwbwbfffffwb.
..bwbwdtdwbwbdfdfdwb.
.gbwbwdtdwbwbfffffwb.
ggbwbwdtfwbwbdwdwdwb.
ggbbbbdtwdbbbbbbbbbbgg
.ggssstttssssssssgggg
...ggtttttgggggggg...`,{
  s:'#96abae',b:'#59363e',r:'#bd5135',p:'#843445',w:'#f4cc84',f:'#ffed85',
  t:'#a36745',g:'#458576',d:'#724246'
})
function buildingCost(s,d,p,plan){
  return `<div class="buildCosts">${Object.entries(p.materials).map(([id,n])=>{
    const issue=materialIssue(s,d,id,n),missing=n-s.items[id]
    const body=`${icon(d.items[id].icon,26)}<span><b>${d.items[id].name} · ${s.items[id]} / ${n}</b>
      <small>${missing>0&&plan?'Plan '+missing:issue||'Ready'}</small></span>`
    return plan&&missing>0?`<button data-plan-batch="${id}" data-amount="${missing}">${body}</button>`:`<div>${body}</div>`
  }).join('')}</div>`
}
function cottageView(s,d){
  const built=s.town.built,ids=Object.keys(d.hall.buildings)
  return `<div class="guildHero"><svg width="104" height="90" ${cottageArt}</svg>
    <div><small>Millstream Lane · Highmere</small><h2>Lantern Cottage</h2>
    ${built.length} / ${ids.length} built · ${coins(s.copper,false)}</div></div>
    <p>${built.length?'Choose a workshop to improve.':'Build the cottage to unlock three workshops.'} Each stage adds 5% XP, including offline. Select missing supplies to plan a batch.</p>
    <div class="homePlans">${ids.map(id=>{
      const p=projectOffer(s,d,id),done=built.includes(id)
      return `<section class="frame guildBook"><div class="hallItem">${icon(p.icon,36)}
        <div><h2>${p.name}</h2><small>${p.detail}</small></div></div>
        ${done?'<strong>Built · Active</strong>':buildingCost(s,d,p,true)+
          `<div class="between">${coins(p.price,false)}<button data-review="${id}" ${p.issue?'disabled':''}>${p.issue||'Review'}</button></div>`}
      </section>`
    }).join('')}</div>`
}


// ui/hitArt.js
// Pixel effects for hero attacks: a sword arc, a fireball and an arrow,
// plus a whirlwind, an arrow volley and a thunderstorm for specials that hit a group.
// Everything is drawn in code on one small canvas over the scene.
// Times are milliseconds from the start of a blow. Positions are effect pixels.
const blowLength={slash:700,fire:960,arrow:760,cyclone:900,rain:1000,storm:1000}
const blowLands={slash:190,fire:300,arrow:210,cyclone:270,rain:290,storm:230}
const blowStep=33,lessMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const blowKind=kind=>kind==='Bow'||kind==='Crossbow'?'arrow':kind==='Staff'||kind==='Wand'?'fire':'slash'

// The same number always gives the same spark, so frames of one blow agree.
const scatter=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
const part=(t,from,to)=>Math.max(0,Math.min(1,(t-from)/(to-from)))

function blob(put,x,y,r,color){
  for(let j=-Math.ceil(r);j<=r;j++)for(let i=-Math.ceil(r);i<=r;i++)if(i*i+j*j<=r*r+.4)put(x+i,y+j,color)
}
function halo(put,x,y,r,color,gap=0){
  const steps=Math.ceil(r*7)
  for(let i=0;i<steps;i++)if(!gap||i%gap)put(x+Math.cos(i/steps*6.2832)*r,y+Math.sin(i/steps*6.2832)*r,color)
}
function sparks(put,x,y,age,count,reach,colors,seed,fall=0){
  if(age<=0||age>=1)return
  for(let i=0;i<count;i++){
    if(scatter(seed+i*3+2)<age*.9)continue
    const angle=scatter(seed+i*3)*6.2832,far=reach*(.35+.65*scatter(seed+i*3+1))*Math.sqrt(age)
    put(x+Math.cos(angle)*far,y+Math.sin(angle)*far*.8+fall*age*age,colors[Math.min(colors.length-1,Math.floor(age*colors.length))])
  }
}
const hot=['#ffffff','#fff3a6','#ffc04a','#ee7a32']

function slashArt(time,put,from,to,size){
  // Wait for the raised blade to come down.
  const t=time-60
  if(t<0)return
  const r=size*.5,cx=to.x-r*.62,cy=to.y,start=-2.05,end=1.15
  const head=start+(end-start)*part(t,40,130),tail=start+(end-start)*part(t,190,470),span=end-start
  for(let a=start;a<head;a+=.5/r){
    const along=(a-start)/span,wide=Math.sin(Math.PI*Math.min(1,along*.94+.03))*size*.13
    const x=Math.cos(a),y=Math.sin(a)
    if(t<200)for(let k=0;k<wide;k++)put(cx+x*(r-k),cy+y*(r-k),k<wide*.6?'#ffffff':'#fff3a6')
    // Thin afterglow lines close up behind the blade.
    if(t>=100&&a>tail)[['#fff3a6',.02],['#ffd65c',.1],['#f8a83e',.18],['#e8622c',.27]].forEach(([color,inset],i)=>{
      if(inset*size<wide*2.4&&(t<240||scatter(Math.round(a*r)+i*91)>part(t,240,560)))put(cx+x*(r-inset*size),cy+y*(r-inset*size),color)
    })
  }
  const hx=cx+Math.cos(.35)*r,hy=cy+Math.sin(.35)*r,age=part(t,130,620)
  if(t>=100&&t<200)blob(put,hx,hy,size*.09,'#ffffff')
  if(t>=165&&t<300)halo(put,hx,hy,size*(.1+.16*part(t,165,300)),'#ffffff')
  if(t>=200&&t<430)for(let i=0;i<size*.3*(1-part(t,250,430));i++)put(hx+i*.9,hy+i*.6,'#ffffff')
  sparks(put,hx,hy,age,20,size*.42,hot,7,size*.12)
  sparks(put,cx+r*.4,cy-r*.85,age,10,size*.3,hot,83,size*.08)
}
function fireArt(t,put,from,to,size){
  const go=part(t,90,300),x=from.x+(to.x-from.x)*go,y=from.y+(to.y-from.y)*go-Math.sin(go*Math.PI)*size*.07
  if(t<110){
    const pull=1-part(t,0,110)
    for(let i=0;i<11;i++){
      const angle=scatter(i+5)*6.2832,far=size*.2*pull*(.5+scatter(i+40))
      put(from.x+Math.cos(angle)*far,from.y+Math.sin(angle)*far,hot[1+i%3])
    }
    blob(put,from.x,from.y,1+2*(1-pull),'#fff3a6')
  }
  if(t>=90&&t<300){
    const r=size*.062
    for(let i=9;i>0;i--){
      const back=i*size*.02
      blob(put,x-back,y+Math.sin(i+t/40)*size*.008,Math.max(.4,r*(1-i/11)),i>5?'#ee7a32':'#ffc04a')
    }
    for(let i=0;i<7;i++)put(x-size*(.18+.24*scatter(i+Math.floor(t/66)*9)),y+(scatter(i+60)-.5)*size*.09,'#e8622c')
    blob(put,x,y,r,'#ffc04a');blob(put,x+r*.15,y,r*.75,'#fff3a6');blob(put,x+r*.25,y,r*.42,'#ffffff')
  }
  if(t<300)return
  if(t<350)return blob(put,to.x,to.y,size*.19,'#ffffff')
  // Smoke first, so the flames stay on top.
  if(t>430)for(let i=0;i<7;i++){
    const age=part(t,430,900),angle=i*.9+scatter(i+20),far=size*(.13+.13*age),r=size*(.045+.035*scatter(i+70))*(1-age*.45)
    if(scatter(i+130)<age*.8)continue
    const px=to.x+Math.cos(angle)*far,py=to.y+Math.sin(angle)*far*.8-size*.14*age
    blob(put,px,py,r,'#493d45cc');blob(put,px-1,py-1,r*.55,'#665660cc')
  }
  const bloom=part(t,350,520)
  if(bloom<1)for(let i=0;i<5;i++){
    const angle=i*1.257+.4,far=size*(.08+.11*bloom),r=size*(.085+.02*scatter(i))*(1-bloom*.75)
    const px=to.x+Math.cos(angle)*far,py=to.y+Math.sin(angle)*far
    blob(put,px,py,r,'#ee7a32');blob(put,px,py,r*.75,'#ffc04a');blob(put,px,py,r*.4,'#fff3a6')
  }
  if(t<470)halo(put,to.x,to.y,size*(.2+.14*part(t,350,470)),'#fff3a6',t>410?3:0)
  sparks(put,to.x,to.y,part(t,350,940),34,size*.46,['#fff3a6','#ffc04a','#ee7a32','#c8482a'],11,size*.2)
}
// Tail to tip along the flight line. Row 0 is the shaft.
// Doubled pixels match the size of the hero's own.
function arrowSprite(place,left,top,length,buried=0){
  const x=0,y=0,put=(i,j,color)=>{if(i<=-buried)for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])place(left+i*2+u,top+j*2+v,color)}
  for(let i=0;i<length;i++)put(x-i,y,i<1?'#ffffff':i<4?'#c8d4dc':i%5===4?'#8a5a34':'#b98550')
  put(x-2,y-1,'#e8f0f4');put(x-3,y-1,'#c8d4dc');put(x-2,y+1,'#8c9aa8');put(x-3,y+1,'#8c9aa8')
  for(let i=0;i<4;i++){
    put(x-length+i,y-1,i%2?'#f4ead8':'#c8443c');put(x-length+i,y+1,i%2?'#d8c8b0':'#98302c')
    if(i<3){put(x-length-1+i,y-2,'#f4ead8');put(x-length-1+i,y+2,'#d8c8b0')}
  }
}
function arrowArt(t,put,from,to,size){
  const go=part(t,30,210),length=Math.max(10,Math.round(size*.19))
  const x=Math.round(from.x+(to.x-from.x)*go),y=Math.round(from.y+(to.y-from.y)*go-Math.sin(go*Math.PI)*size*.05)
  if(go<1){
    if(go>0){
      for(let i=0;i<size*.3*go;i+=2)put(x-length*2-6-i,y+(i%4?0:1),'#ffffff77')
      arrowSprite(put,x,y,length)
    }
    return
  }
  // The shaft quivers where it struck, then breaks up.
  if(t<620||Math.floor(t/45)%2)arrowSprite(put,x+6,y+(t<400?Math.round(Math.sin(t/16)*(1-part(t,210,400))):0),length,4)
  if(t<265)blob(put,x,y,size*.065,'#ffffff')
  else if(t<400)halo(put,x,y,size*(.07+.13*part(t,265,400)),'#fff6dc',t>335?3:0)
  sparks(put,x,y,part(t,210,560),18,size*.32,['#ffffff','#fff6dc','#e8c890','#b98550'],29,size*.14)
}

// Specials that strike a whole group. Every target is {x,y,foot} in effect pixels.
const steel=['#ffffff','#eef6fa','#c8d4dc','#8c9aa8']
function cycloneArt(t,put,from,targets,size){
  const xs=targets.map(p=>p.x),low=Math.min(...xs),high=Math.max(...xs),foot=Math.max(...targets.map(p=>p.foot))
  const startX=Math.min(from.x+size*.1,low-size*.25),go=part(t,60,720),ease=go*go*(3-2*go),cx=startX+(high+size*.12-startX)*ease
  const grow=part(t,0,160)*(1-part(t,700,900)),turn=t/52
  // Dust and grit torn from the ground.
  for(let i=0;i<26;i++){
    const age=(t/420+scatter(i+9))%1,angle=scatter(i+31)*6.2832+turn*.5
    if(grow<.2||scatter(i+70)<age*.6)continue
    put(cx+Math.cos(angle)*size*(.16+.26*age),foot-size*.03+Math.sin(angle)*size*.05-age*size*.14,i%3?'#b9a27c':'#83705a')
  }
  // A pale funnel holds the whirl together.
  const tall=size*.86*(.45+.55*grow),wideAt=up=>size*(.1+.3*up**.8)*grow,sway=up=>Math.sin(t/85+up*3.4)*size*.03*(1-up*.4)
  if(grow>.05)for(let row=0;row<tall;row++){
    const up=row/tall,rx=wideAt(up),mid=cx+sway(up)
    for(let x=-rx;x<=rx;x++){
      const swirl=Math.sin(x/rx*2.6+up*13-turn*1.7)
      if(swirl>.45)put(mid+x,foot-row,swirl>.86?'#fff6dc88':'#f2d59a44')
    }
  }
  // Four blades circle it, one above the other. Far sides are dim and thin.
  for(let ring=0;ring<4;ring++){
    const up=.1+ring*.28,rx=wideAt(up)*1.18,ry=rx*.32,cy=foot-tall*up,mid=cx+sway(up),head=turn*1.15+ring*2.1
    if(rx<3)continue
    for(let k=0;k<2;k++)for(let back=2.5;back>=0;back-=.55/rx){
      const angle=head+k*Math.PI-back,front=Math.sin(angle),fade=back/2.5
      if(front<-.25&&fade>.5)continue
      const x=mid+Math.cos(angle)*rx,y=cy+front*ry
      const thick=Math.max(1,size*.075*Math.sin(Math.PI*Math.min(1,fade*.85+.12))*(front<0?.35:.55+.45*front))
      for(let q=0;q<thick;q++){
        const deep=q/thick,color=front<-.1?(fade<.3?'#e9b765':'#a85a35'):fade<.3?(deep<.65?'#ffffff':'#c8d4dc'):fade<.55?(deep<.4?'#ffffff':deep<.75?'#fff3a6':'#ffc04a'):fade<.78?(deep<.5?'#ffd65c':'#ee7a32'):'#c8482a'
        put(x,y-thick/2+q,color)
      }
    }
  }
  // Each enemy is cut as the whirl reaches it.
  targets.forEach((p,n)=>{
    let hit=60
    while(hit<720){const g=part(hit,60,720);if(startX+(high+size*.12-startX)*g*g*(3-2*g)>=p.x-size*.12)break;hit+=15}
    const age=t-hit
    if(age<0||age>330)return
    if(age<200)for(const side of [-1,1]){
      const reach=size*.26*part(age,0,70),fade=part(age,80,200)
      for(let i=-reach;i<=reach;i+=.7){
        if(Math.abs(i)<reach*fade)continue
        put(p.x+i,p.y+side*i*.55,'#ffffff')
        if(Math.abs(i)<reach*.6)put(p.x+i,p.y+side*i*.55+1,'#fff3a6')
      }
    }
    sparks(put,p.x,p.y,part(age,0,330),14,size*.3,hot,41+n*60,size*.1)
  })
}
// One falling arrow. x,y is the tip and buried hides the part below ground.
const rainX=.36,rainY=.933
function steepArrow(place,x,y,length,buried=0){
  // Drawn a pixel at a time along the shaft, lit from the left.
  const tall=length*2,dot=(back,side,color)=>{if(back>=buried*2)place(Math.round(x-rainX*back+rainY*side),Math.round(y-rainY*back-rainX*side),color)}
  for(let i=0;i<tall;i+=.5){dot(i,-1,'#f3d49a');dot(i,0,'#d9a45c');dot(i,1,'#7a4a28')}
  for(let i=0;i<7;i+=.5)for(let w=-Math.floor(i/2.2);w<=Math.floor(i/2.2);w++)dot(i,w,w<0?'#ffffff':w?'#8c9aa8':'#dfe8ee')
  for(let i=tall*.68;i<tall+2;i+=.5)for(let w=2;w<5;w++){
    const band=Math.floor((i-tall*.68)/4)%2
    dot(i+w*.7,-w,band?'#ffffff':'#e2504a');dot(i+w*.7,w,band?'#d8c8b0':'#a8332f')
  }
}
function rainArt(t,put,from,targets,size){
  const xs=targets.map(p=>p.x),low=Math.min(...xs)-size*.3,high=Math.max(...xs)+size*.3,foot=Math.max(...targets.map(p=>p.foot))
  const length=Math.max(8,Math.round(size*.17)),spots=[]
  targets.forEach((p,n)=>spots.push({x:p.x+size*.04,y:p.y+size*.04,at:250+n*110,flesh:true}))
  const extra=targets.length>1?7:5
  for(let i=0;i<extra;i++)spots.push({x:low+(high-low)*(i+.2+.6*scatter(i+3))/extra,y:foot-size*.06+size*.13*scatter(i+17),at:170+scatter(i+51)*430})
  // The volley leaves the bow before it comes down.
  if(t<170)for(let i=0;i<3;i++){
    const go=part(t,i*30,110+i*30)
    if(go>0&&go<1)for(let k=0;k<length*1.6;k++)put(from.x+size*.35*go+k*.45,from.y-size*1.1*go-k*.9,k>length*1.2?'#ffffff':'#e8c890')
  }
  spots.sort((a,b)=>a.y-b.y)
  spots.forEach((p,n)=>{
    const fall=part(t,p.at-130,p.at),age=t-p.at
    if(t<p.at-130)return
    if(age<0){
      const far=p.y+20,x=p.x-rainX/rainY*far*(1-fall),y=p.y-far*(1-fall)
      for(let k=length*2+3;k<length*2+size*.34;k+=2)put(x-rainX*k,y-rainY*k,k%4<2?'#ffffff99':'#ffffff55')
      return steepArrow(put,x,y,length)
    }
    const gone=part(t,820,1000)
    if(gone<1&&(gone<=0||Math.floor(t/45+n)%2)){
      const quiver=age<170?Math.round(Math.sin(age/14)*(1-age/170)*1.4):0
      steepArrow(put,p.x+quiver,p.y+3,length,p.flesh?3:2)
    }
    if(p.flesh){
      if(age<55)blob(put,p.x,p.y,size*.07,'#ffffff')
      else if(age<190)halo(put,p.x,p.y,size*(.07+.13*part(age,55,190)),'#fff6dc',age>125?3:0)
      sparks(put,p.x,p.y,part(age,0,340),13,size*.27,['#ffffff','#fff6dc','#e8c890','#b98550'],29+n*50,size*.12)
    }else if(age<260){
      const puff=part(age,0,260)
      for(let i=0;i<8;i++)if(scatter(i+n*9)>puff*.8)put(p.x+(i-3.5)*size*.022*(1+puff*1.6),p.y-Math.sin((i+.5)/8*3.14)*size*.09*puff,i%2?'#c9b48c':'#8d7a5e')
    }
  })
}
function boltPath(x,y,seed,size){
  // From the clouds down to the target, a little to each side on the way.
  const path=[],steps=9
  for(let i=0;i<=steps;i++)path.push([x+(i<steps?(scatter(seed+i*5)-.5)*size*.24*(1-i/steps*.35):0),-2+(y+2)*i/steps])
  return path
}
function drawBolt(put,path,wide,edge,core){
  for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i],n=Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay)))||1
    for(let k=0;k<=n;k++)for(let w=-wide;w<=wide;w++)put(ax+(bx-ax)*k/n+w,ay+(by-ay)*k/n,Math.abs(w)>=wide&&wide?edge:core)
  }
}
function stormArt(t,put,from,targets,size){
  const xs=targets.map(p=>p.x),low=Math.min(...xs)-size*.34,high=Math.max(...xs)+size*.34
  // Charge at the staff.
  if(t<150)for(let i=0;i<12;i++){
    const angle=scatter(i+5+Math.floor(t/50)*20)*6.2832,far=size*.16*(1-part(t,0,150))*(.4+scatter(i+40))
    put(from.x+Math.cos(angle)*far,from.y+Math.sin(angle)*far,i%2?'#a4f4ff':'#ffffff')
  }
  // Thunderheads gather above the group and drift apart again.
  const cover=part(t,30,190)*(1-part(t,780,1000)),puffs=Math.round((high-low)/(size*.13))
  if(cover>0)for(const [lift,color] of [[0,'#2b3154'],[-.035,'#454e7d'],[-.075,'#6d79ac']])for(let i=0;i<=puffs;i++){
    const r=size*(.085+.05*scatter(i+3))*cover
    blob(put,low+(high-low)*i/puffs+Math.sin(t/300+i)*size*.012,size*(.045+lift)+scatter(i+22)*size*.035-size*.1*(1-cover),r,color)
  }
  targets.forEach((p,n)=>{
    const at=200+n*130,age=t-at
    if(age<-60||age>520)return
    if(age<0){const lead=boltPath(p.x,p.y,n*31+4,size).slice(0,4);return drawBolt(put,lead,0,'#a4f4ff','#a4f4ff')}
    const strike=age<100?0:age>=150&&age<230?1:-1
    if(strike>=0){
      const path=boltPath(p.x,p.y,n*31+4+strike*77,size)
      drawBolt(put,path,strike?1:3,'#5b7cf0','#a4f4ff')
      drawBolt(put,path,strike?0:1,'#ffffff','#ffffff')
      for(const from of [3,5]){
        const [bx,by]=path[from],side=scatter(n*7+from+strike*3)<.5?-1:1,fork=[[bx,by]]
        for(let i=1;i<4;i++)fork.push([bx+side*size*(.07*i+.03*scatter(i+from)),by+size*(.055*i+.03*scatter(i+n+from))])
        drawBolt(put,fork,0,'#a4f4ff',strike?'#7f9df5':'#d8fbff')
      }
    }
    if(age<60)blob(put,p.x,p.y,size*.17,'#ffffff')
    else if(age<230)halo(put,p.x,p.y,size*(.16+.16*part(age,60,230)),age<140?'#ffffff':'#a4f4ff',age>160?3:0)
    // Current crawls over the target afterwards.
    if(age>90&&age<440)for(let k=0;k<4;k++){
      const beat=Math.floor(age/50),angle=scatter(k*9+beat*13+n)*6.2832
      let x=p.x+Math.cos(angle)*size*.09,y=p.y+Math.sin(angle)*size*.11
      for(let i=0;i<7;i++){
        x+=Math.cos(angle)*1.4+(scatter(i+k*8+beat*3)-.5)*3;y+=Math.sin(angle)*1.6+(scatter(i+k*5+beat*7)-.5)*3
        put(x,y,i%3?'#a4f4ff':'#ffffff')
      }
    }
    sparks(put,p.x,p.y,part(age,20,480),16,size*.34,['#ffffff','#a4f4ff','#7f9df5','#5b7cf0'],61+n*50,size*.16)
  })
}
const groupArt={cyclone:cycloneArt,rain:rainArt,storm:stormArt}
const blowArt={slash:slashArt,fire:fireArt,arrow:arrowArt}
function paintBlow(kind,t,put,from,to,size){
  if(t<0||t>=blowLength[kind])return
  if(groupArt[kind])groupArt[kind](t,put,from,[].concat(to),size)
  else blowArt[kind](t,put,from,to,size)
}

// Plays one blow from a hero to a target. A new blow replaces that hero's last one.
function playBlow(scene,kind,hero,target,strong=false){
  const field=scene?.querySelector?.('.clearing')
  if(!field?.clientWidth||!hero||!target||lessMotion?.matches||globalThis.document?.hidden)return false
  const by=hero.id||'hero'
  let canvas=field.querySelector('.hitArt[data-by="'+by+'"]')
  if(!canvas){
    canvas=document.createElement('canvas')
    canvas.className='hitArt'
    canvas.dataset.by=by
    canvas.setAttribute('aria-hidden','true')
    field.append(canvas)
  }
  const pen=canvas.getContext('2d')
  if(!pen)return false
  const tall=hero.offsetHeight,cell=Math.max(2,Math.round(tall/62))
  canvas.width=Math.ceil(field.clientWidth/cell)
  canvas.height=Math.ceil(field.clientHeight/cell)
  canvas.style.width=canvas.width*cell+'px'
  canvas.style.height=canvas.height*cell+'px'
  const from={x:(hero.offsetLeft+hero.offsetWidth*(kind==='fire'||kind==='storm'?1.02:.98))/cell,y:(hero.offsetTop+tall*(kind==='fire'||kind==='storm'?.3:.5))/cell}
  const spots=[].concat(target).map(p=>({x:p.x/cell,y:p.y/cell,foot:(p.foot??p.y)/cell})),to=groupArt[kind]?spots:spots[0],size=tall/cell*(strong?1.25:.95)
  const put=(x,y,color)=>{pen.fillStyle=color;pen.fillRect(Math.round(x),Math.round(y),1,1)}
  const turn=canvas.blowTurn=(canvas.blowTurn||0)+1,start=performance.now()
  let shown=-1
  function step(now){
    if(turn!==canvas.blowTurn||!canvas.isConnected)return
    const t=Math.max(0,now-start)
    if(t>=blowLength[kind])return pen.clearRect(0,0,canvas.width,canvas.height)
    const frame=Math.floor(t/blowStep)
    if(frame!==shown){
      shown=frame
      pen.clearRect(0,0,canvas.width,canvas.height)
      paintBlow(kind,frame*blowStep,put,from,to,size)
    }
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
  return true
}


// ui/monsterTypes.js



// The tag shown beside an enemy. Clicking it explains the trick.
function typeTag(foe){
  const type=foe?.type
  return type?`<button class="typeTag" data-monster-type="${type.key}" title="${type.move}: ${type.text}">${icon(type.icon,18)}${type.name} · ${type.trick}</button>`:''
}
function typeWindow(d,key){
  const type=d.monsterTypes[key]
  if(!type)return
  modal(type.name+' · '+type.trick,`<div class="typeInfo">${icon(type.icon,64)}<div><p>Beside its normal attack, it has a special one. Each turn it has a ${type.chance}% chance to use that instead.</p><p>${type.text}</p><p><b>How to beat it:</b> ${type.beat}</p></div></div>
    <h3>Enemies of this type</h3><div class="typeList">${type.ids.map(id=>d.monsters[id]).sort((a,b)=>a.level-b.level).map(f=>`<span>${icon(f.art+'.png',40)}<b>${f.name}</b><small>Lv. ${f.level} · ${f.type.move}</small></span>`).join('')}</div>`)
}
// The attack being wound up right now. A pack counts how many creatures use their special.
function drawMove(foe,h,active){
  if(!foe.type||active&&!h.respawn&&h.plan===null)return
  const uses=active&&!h.respawn?[h.wounds,...h.others].filter((n,i)=>n<foe.health&&h.plan>>i&1).length:0
  const name=uses?foe.type.move+(uses>1?' ×'+uses:''):foe.attack,node=el('enemyMove')
  if(node.textContent!==name)node.textContent=name
  el('enemySwing').parentNode.classList?.toggle('windup',!!uses)
  node.classList.toggle('windup',!!uses)
}
// What the hero suffers from, and what the enemy is up to, as small icons beside the health bars.
// The number is the seconds a bleed has left, the doses of poison, or the coins stolen.
function heroDebuff(foe,h,stats){
  if(h.bleed){
    let left=h.bleed,time=0
    while(left>0){left-=bleedTick(left);time++}
    return {key:'beast',kind:'bleed',count:time+'s',label:`Bleeding · ${h.bleed} damage left over ${time}s`}
  }
  if(h.venom)return {key:'venomous',kind:'venom',count:'×'+h.venom,label:`Poison ×${h.venom} · ${venomTick(foe,stats,h.venom)} damage next, one dose wears off every ${typeRules.venomPeriod/1000}s`}
}
function foeStatus(foe,h){
  if(h.respawn||!foe.type)return
  const front=[h.wounds,...h.others].findIndex(n=>n<foe.health)
  if(h.shell>>front&1)return {key:'shelled',kind:'shell',count:'−'+foe.type.shell+'%',label:`Shell up · your next weapon hit deals ${foe.type.shell}% less`}
  if(h.purse)return {key:'thief',kind:'coin',count:h.purse,label:`Stole ${h.purse} copper · win to get it back`}
}
// The button stays in place while its number changes, so a click is never lost.
function drawStatus(id,state,d){
  const node=el(id)
  if(node.dataset.kind!==(state?.kind||'')){
    node.dataset.kind=state?.kind||''
    node.innerHTML=state?`<button class="debuff" data-monster-type="${state.key}">${icon(d.monsterTypes[state.key].icon,20)}<span></span></button>`:''
  }
  const chip=state&&node.querySelector?.('.debuff')
  if(!chip||chip.title===state.label)return
  chip.title=state.label
  chip.setAttribute('aria-label',state.label)
  chip.lastChild.textContent=state.count
}
// Small numbers rise from whoever bleeds, heals or loses coins.
let lastTick=null
function forgetTicks(){lastTick=null}
function rise(box,text,kind){
  const at=el(box)
  if(!at?.offsetWidth)return
  const n=document.createElement('span')
  n.className='tickText '+kind
  n.innerHTML=text
  at.append(n)
  setTimeout(()=>n.remove(),kind==='move'?1400:900)
}
function showTicks(foe,h){
  const move=h.log.find(e=>e.trick)
  const now={hunt:h,move,ache:h.ache,purse:h.purse,wounds:h.wounds,time:h.time}
  const last=lastTick
  lastTick=now
  if(!foe.type||!last||last.hunt!==h||h.time-last.time>1500)return
  if(move&&move!==last.move&&h.time-move.at<400)rise('enemyBox',foe.type.move,'move')
  if(now.ache>last.ache)rise('playerBox','−'+(now.ache-last.ache),h.venom||foe.type.venom?'venom':'bleed')
  if(now.purse>last.purse)rise('playerBox','−'+(now.purse-last.purse)+'<i class="coin c2"></i>','coin')
  if(foe.type.drain&&now.wounds<last.wounds&&!h.respawn&&last.wounds<foe.health)rise('enemyBox','+'+(last.wounds-now.wounds),'drain')
}


// ui/tracker.js



// Accepted quests beside the scene, so they stay in view on every page.
let trackerView=''
function questRoute(d,id,q,ready){
  if(ready)return q.local?`data-area-key="${q.local}"`:'data-page="city" data-stall="quests"'
  const a=d.actions[q.actions[0]]
  // Combat, building, mining and regional gathering open through the quest. Other work opens its recipe.
  return a.foe||a.fort||a.region||a.skill==='mining'?`data-objective="${id}"`:`data-resource="${q.actions[0]}"`
}
// The quest you are working on comes first, then finished ones, then whichever is closest to done.
function trackedQuests(s,d){
  return Object.keys(s.quests).filter(id=>s.quests[id]!=='done'&&d.quests[id]).map(id=>{
    const q=d.quests[id],{stage,count}=questStatus(s,id,q),ready=stage==='ready'
    return {id,q,ready,part:count/q.goal,tally:ready?'Claim':questTally(q,count),now:s.running&&!ready&&q.actions.includes(s.active)}
  }).sort((a,b)=>b.now-a.now||b.ready-a.ready||b.part-a.part)
}
function drawTracker(s,d){
  const list=trackedQuests(s,d),room=list.length>3?2:3
  const html=list.slice(0,room).map(x=>`<button class="tracked${x.ready?' ready':''}" ${questRoute(d,x.id,x.q,x.ready)} title="${x.q.title}">${icon('ui-quest',18)}<b>${x.q.title}</b><span>${x.tally}</span><i style="width:${Math.round(100*x.part)}%"></i></button>`).join('')+
    (list.length>room?`<button class="tracked more" data-page="city" data-stall="quests">${list.length-room} more quests</button>`:'')
  if(html===trackerView)return
  trackerView=html
  el('tracker').innerHTML=html
  el('tracker').hidden=!html
}


// ui/stage.js











// The scene above every page always shows what the hero is doing right now,
// so browsing a shop or another profession never hides the running activity.
const workshops={smithing:'forge0.svg',jewels:'forge0.svg',carpentry:'forge0.svg',cooking:'hearth0.svg',enchanting:'belfry.png',mining:'mine.png'}
let staged='',lastBlow=null

function sceneArt(s,d,a){
  if(!a)return (d.zones[s.zone]?.art||'vale-hunt')+'.png'
  if(a.foe)return (d.zones[a.zone]||a).art+'.png'
  if(a.fort)return 'fort-back1.png'
  if(workshops[a.skill])return workshops[a.skill]
  if(a.skill==='fishing')return 'water'+a.water+'.svg'
  if(a.skill==='wayfinding')return a.region?d.zones[a.region].art+'.png':a.icon==='tower'?'tower.png':'vale-hunt.png'
  const zone=a.skill==='woodcutting'?d.timber[a.wood].zone:d.actions[a.inputs?Object.keys(a.inputs)[0]:s.active].bed
  return (d.zones[zone]?.art||'vale-hunt')+'.png'
}
const artURL=file=>new URL('art/'+file,document.baseURI).href
function lifeBar(id,name,size){
  return `<div class="stageLife ${id}Life"><b>${name}</b><em class="debuffs" id="${id}Ail"></em>${Array.from({length:size},(_,i)=>`<span class="track redBar"><i id="${id}Bar${i}"></i></span>`).join('')}</div>`
}
function foeOf(s,a){return a.rooms?.[s.hunt.room]||a.foe}

// A raid team from left to right, tank nearest the boss. Health bars use the same order.
const raidRanks=['arcanist','ranger','vanguard']
const raiderBox=(s,role)=>role===s.role?'playerBox':'ally-'+role
let raidSeen={},fallen=[]
function drawStage(s,d){
  const raid=s.raids.active,a=raid?null:d.actions[s.active]
  const boss=raid&&raidBoss(s.raids,d),foe=a?.foe&&foeOf(s,a)
  const size=foe?encounterSize(a,s.size,s.hunt.room):1
  const gear=heldGear(d,s.role||'ranger',s.equipped),walking=a?.skill==='wayfinding'
  // Building at Larkhold uses the smith's hammer.
  const work=foe||boss?'':a?.fort?'smithing':a?.skill,tier=d.tools[work]?toolRank(s,work):0
  const party=raid&&d.raids[raid].party?raidRanks:null,outfit=role=>role===s.role?s.equipped:s.loadouts?.[role]
  dressHeroes(s,d)
  const key=[s.role,gear.id,gear.shield,gear.armour,s.job,raid,boss?.art,s.active,foe?.name,size,a?.fort||'',tier,party?party.map(role=>Object.values(heldGear(d,role,outfit(role)))):''].join('/')
  const scene=el('scene')
  scene.classList.toggle('resting',!s.running&&!raid)
  if(key!==staged){
    staged=key
    lastBlow=s.hunt.log[0]
    fallen=[]
    raidSeen={}
    forgetTicks()
    scene.classList.toggle('party',!!party)
    const fighting=foe||boss,job=technique(d,s)
    const file=raid?d.zones[d.raids[raid].zone].art+'.png':sceneArt(s,d,a)
    const subject=boss?raidPortrait(boss.art)
      :foe?Array.from({length:size},(_,i)=>`<span id="mob${i}" class="creature mob${i}"></span>`).join('')
      :a?.fort?icon(d.items[Object.keys(d.fort.stages[a.rank-1].materials)[0]].icon,96):a&&!walking?icon(a.icon,96):''
    scene.dataset.fx=fighting&&job?.effect||''
    scene.dataset.blow=fighting?blowKind(gear.kind):''
    const frames=heroFrames(d,s.role,s.equipped,work,tier)
    scene.innerHTML=`<div class="clearing${walking?' walking':''}" style="--region:url('${artURL(file)}')">
      ${a?.fort?'<div id="stageFort"></div>':''}
      ${walking?'<div class="passing"><i></i><i></i><i></i><i></i></div>':''}
      ${party?party.filter(role=>role!==s.role).map(role=>{
        const look=heroFrames(d,role,outfit(role),'',0)
        return `<div class="unit raider ${role}" id="ally-${role}" style="--spot:${2-party.indexOf(role)}"><span class="heroSprite fighting poses${look.split('<svg').length-1}">${look}</span></div>`
      }).join(''):''}
      <div class="unit ${party?'raider ':''}${s.role||'hunter'}" id="playerBox" ${party?`style="--spot:${2-party.indexOf(s.role)}"`:''}><span class="heroSprite ${fighting?'fighting':a?'working':''} poses${frames.split('<svg').length-1}">${frames}</span></div>
      ${subject?`<div class="unit ${foe?'wildMob'+(foe.boss?' bossPortrait':size===3?' pack':''):boss?'raidFoe':'workpiece'}" id="enemyBox" ${foe?`style="--creature:url('${artURL(foe.art+'.png')}')"`:''}>${subject}</div>`:''}
      ${fighting?lifeBar('hero',party?'Raid team':job?.name||d.classes[s.role]?.name||'Wayfarer',party?.length||1)+lifeBar('foe',(foe||boss).name+(size>1?' ×'+size:''),size):''}
    </div>`
  }
  if(a?.fort)paintFort(s,d,'stageFort')
  updateStage(s,d)
  drawUpNext(s,d)
}
// Alternating names restart a CSS animation.
function beat(node,name){node.dataset[name]=node.dataset[name]==='a'?'b':'a'}
// Specials that hit one enemy use a larger version of the same blow.
const strongBlows=['pierce','sunder','ember']
function strikeAt(id,strong,from='playerBox',kind=el('scene').dataset.blow){
  const box=el('enemyBox'),mob=id&&el(id),scene=el('scene')
  if(!box?.offsetWidth)return
  for(let i=0;i<3;i++)el('mob'+i)?.style.removeProperty('--fall')
  const spot={x:box.offsetLeft+(mob?.offsetLeft||0)+(mob?.offsetWidth||box.offsetWidth)/2,
    y:box.offsetTop+(mob?.offsetTop||0)+(mob?.offsetHeight||box.offsetHeight)*.52}
  playBlow(scene,kind,el(from),spot,strong)
}
// Specials that hit a group are drawn once across everyone still standing.
function strikeGroup(ids,kind){
  const box=el('enemyBox')
  if(!box?.offsetWidth)return
  // Each enemy falls when its own arrow, bolt or blade arrives.
  ids.forEach((id,n)=>el(id).style.setProperty('--fall',(blowLands[kind]||0)+n*120+'ms'))
  playBlow(el('scene'),kind,el('playerBox'),ids.map(id=>{
    const mob=el(id),top=box.offsetTop+mob.offsetTop
    return {x:box.offsetLeft+mob.offsetLeft+mob.offsetWidth/2,y:top+mob.offsetHeight*.56,foot:top+mob.offsetHeight*.95}
  }))
}
function setLife(id,ratio){
  el(id).style.width=100*Math.max(0,Math.min(1,ratio))+'%'
}
function updateStage(s,d){
  drawTracker(s,d)
  if(s.raids.active){
    const boss=raidBoss(s.raids,d)
    setLife('foeBar0',1-s.raids.wounds/boss.health)
    const team=raidTeam(s,d),order=d.raids[s.raids.active].party?raidRanks:[s.role]
    let landed=false
    for(const h of team){
      if(!h.stats)continue
      setLife('heroBar'+order.indexOf(h.role),1-h.unit.wounds/h.stats.health)
      const box=raiderBox(s,h.role),seen=raidSeen[h.role],{damage,taken}=h.unit
      raidSeen[h.role]={damage,taken}
      if(!seen)continue
      if(damage>seen.damage){
        landed=true
        beat(el(box),'strike')
        strikeAt('',false,box,blowKind(heldGear(d,h.role,h.role===s.role?s.equipped:s.loadouts?.[h.role]).kind))
      }
      if(taken>seen.taken)beat(el(box),'pulse')
    }
    if(landed)beat(el('enemyBox'),'pulse')
    return
  }
  const a=d.actions[s.active]
  if(!a?.foe||!staged)return
  const foe=foeOf(s,a),h=s.hunt
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,d,s))
  const slain=foe.rare&&s.tracks[a.zone]!==-1
  setLife('heroBar0',1-h.injury/stats.health)
  let aim=''
  const standing=[]
  for(let i=0;i<encounterSize(a,s.size,h.room);i++){
    const wounds=slain?foe.health:i?h.others[i-1]:h.wounds
    setLife('foeBar'+i,1-wounds/foe.health)
    if(!aim&&!fallen[i])aim='mob'+i
    if(!fallen[i])standing.push('mob'+i)
    fallen[i]=wounds>=foe.health
    el('mob'+i).classList.toggle('down',wounds>=foe.health)
  }
  drawStatus('heroAil',heroDebuff(foe,h,stats),d)
  drawStatus('foeAil',foeStatus(foe,h),d)
  showTicks(foe,h)
  if(lastBlow===h.log[0])return
  const previous=lastBlow
  lastBlow=h.log[0]
  const fresh=e=>e&&e.at>(previous?.at??-1)&&h.time-e.at<400
  for(const outgoing of [true,false]){
    const blow=h.log.find(e=>e.outgoing===outgoing)
    if(!blow||!fresh(blow))continue
    if(outgoing){
      const effect=el('scene').dataset.fx
      beat(el('playerBox'),'strike')
      if(!blow.special||strongBlows.includes(effect))strikeAt(aim||'mob0',!!blow.special)
    }
    if(blow.amount)beat(el(outgoing?'enemyBox':'playerBox'),'pulse')
  }
  const effect=el('scene').dataset.fx
  if(!strongBlows.includes(effect)&&fresh(h.log.find(e=>e.special)))strikeGroup(standing.length?standing:['mob0'],effect)
}
function drawUpNext(s,d){
  const waiting=s.queue.slice(s.scheduled&&s.running?1:0)
  const left=s.scheduled&&s.queue[0]?fmt(s.queue[0].left)+' left':''
  const picture=id=>{const a=d.actions[id];return a.foe?a.foe.art+'.png':a.skill==='wayfinding'?d.items[Object.keys(a.items)[0]].icon:a.icon}
  el('queueFoot').innerHTML=`<span class="queueLabel">${waiting.length?'Up next':'Queue'}<small>${left||(waiting.length?waiting.length+(waiting.length===1?' step':' steps'):'Empty')}</small></span>
    ${waiting.slice(0,3).map(q=>`<span class="queued" title="${d.actions[q.id].name} ×${q.left}">${icon(picture(q.id),30)}</span>`).join('')}`
}

// Quick counts for the selected activity. They use the ordinary queue, so they also work offline.
function countButtons(s,d,id,points,goal){
  const a=d.actions[id],limit=a.inputs?craftLimit(s,a,id):Infinity
  if(!limit)return ''
  const counts=(a.inputs?[1,10,50]:[10,100,1000]).filter(n=>n<=limit).map(n=>[n,fmt(n,false)])
  if(a.inputs&&limit<Infinity&&!counts.some(([n])=>n===limit))counts.push([Math.min(limit,999999),'All '+fmt(limit)])
  const need=goal&&points?Math.ceil(goal.left/points):0
  if(need&&need<=Math.min(limit,999999))counts.push([need,'To level '+goal.level])
  return `<div class="countRow"><small>Do a set number, then stop or continue the queue</small><div>${counts.map(([n,label])=>`<button data-run-for="${id}" data-times="${n}" title="${fmt(n,false)} actions">${label}</button>`).join('')}</div></div>`
}


// ui/board.js




// One card layout for every profession. Selecting a card previews it.
// The round button starts, pauses or resumes that activity straight away.
function pointsFor(s,d,skill,a){
  const guild=d.tools[skill]?professionRank(s,d,skill).current:null
  return guild?workXP(a,guild):a.xp
}
function workBoard(s,d,skill,{entries,attr,selected,blocked=()=>'',note=()=>''}){
  const rank=level(s.xp[skill],false,skill),capped=rank>=d.skills[skill].cap
  const list=entries.slice().sort((x,y)=>(x[1].level||1)-(y[1].level||1))
  const info=list.map(([id,a])=>{
    const ms=workPeriod(a,s,d),points=pointsFor(s,d,skill,a),limit=a.inputs?craftLimit(s,a,id):Infinity
    const picture=skill==='wayfinding'?d.items[Object.keys(a.items)[0]].icon:a.icon
    return {id,a,ms,limit,picture,name:a.label||d.items[id]?.name||a.name,need:a.level||1,why:blocked(id,a),rate:capped?0:points*3600000/ms}
  })
  const open=info.filter(x=>x.need<=rank),shut=info.filter(x=>x.need>rank)
  const best=open.filter(x=>!x.why&&x.limit>0&&x.rate).sort((x,y)=>y.rate-x.rate)[0]
  const steps=d.professionMastery.stars
  const card=x=>{
    const {id,a}=x,running=s.running&&s.active===id,paused=!s.running&&s.active===id
    const stars=activityStars(d,s.counts[id]),base=steps[stars-1]||0,goal=steps[stars]
    const progress=goal?100*(s.counts[id]-base)/(goal-base):100
    const stock=note(id)||(a.inputs?(x.why||(x.limit?fmt(x.limit)+' ready':'Missing items')):fmt(s.items[Object.keys(a.items||{})[0]||id]||0)+' in bag')
    const idle=!running&&(x.why||!x.limit)
    return `<div class="workCell${running?' going':''}${idle?' short':''}">
      <button class="workCard" ${attr(id)} aria-pressed="${id===selected}">
        <span class="workArt">${icon(x.picture,64)}${x===best&&open.length>1?'<em>Best XP</em>':''}</span>
        <span class="workText"><b>${x.name}</b><span>${x.rate?fmt(Math.round(x.rate))+' XP/h<i> · ':'<i>'}${+(x.ms/1000).toFixed(1)}s</i></span><small>${stock}</small></span>
        <span class="workStars" title="${stars} of ${steps.length} mastery stars · ${fmt(s.counts[id],false)} done"><i style="width:${progress}%"></i><small>${stars}★</small></span>
      </button>
      ${idle?'':`<button class="workGo${running?' stop':''}" data-route="${id}" title="${running?'Pause':paused?'Resume':'Start'} · ${x.name}" aria-label="${running?'Pause':paused?'Resume':'Start'} ${x.name}">${icon(running?'pause':'play',16)}</button>`}
    </div>`
  }
  const next=shut[0],curve=skillCurve(skill)
  const upcoming=next?`<div class="workCell locked"><button class="workCard" ${attr(next.id)} aria-pressed="${next.id===selected}">
      <span class="workArt">${icon(next.picture,64)}</span>
      <span class="workText"><b>${next.name}</b><span><i>Unlocks at level</i><em>Level</em> ${next.need}</span><small>${fmt(curve[next.need]-s.xp[skill])} XP to go</small></span>
      <span class="workStars"><i style="width:${100*s.xp[skill]/curve[next.need]}%"></i></span></button></div>`:''
  const later=shut.slice(1).map(x=>`<button class="laterTile" ${attr(x.id)} aria-pressed="${x.id===selected}" title="${x.name} · Level ${x.need}" aria-label="${x.name}, level ${x.need}">${icon(x.picture,34)}<small>Lv. ${x.need}</small></button>`).join('')
  return `<div class="workGrid">${open.map(card).join('')}${upcoming}</div>${later?`<div class="laterRow"><small>Later</small>${later}</div>`:''}`
}
function workCounts(s,d,skill,id){
  const a=d.actions[id],rank=level(s.xp[skill],false,skill)
  if(rank<(a.level||1))return ''
  const goal=rank<d.skills[skill].cap?{level:rank+1,left:skillCurve(skill)[rank+1]-s.xp[skill]}:null
  return countButtons(s,d,id,pointsFor(s,d,skill,a),goal)
}
// The phone's first tab: every skill on one screen instead of a long menu.
function skillsPage(s,d,groups){
  el('skills').innerHTML=`<div class="skillHead"><h1>Skills</h1></div>${groups.map(([title,ids])=>`<h2 class="skillGroup">${title}</h2><div class="skillTiles">${ids.filter(id=>d.skills[id]).map(id=>{
    const rank=level(s.xp[id],false,id),curve=skillCurve(id),cap=rank>=d.skills[id].cap
    const running=s.running&&d.actions[s.active]?.skill===id
    return `<button data-page="${{adventuring:'hunts',wayfinding:'home'}[id]||id}" data-hue="${id}" class="${running?'training':''}">${icon('ui-'+id,44)}<b>${d.skills[id].name}</b><strong>${rank}</strong><i style="width:${cap?100:100*(s.xp[id]-curve[rank])/(curve[rank+1]-curve[rank])}%"></i></button>`
  }).join('')}</div>`).join('')}`
}


// ui/professions.js




const guildMedals=[]
function medal(rank,size){
  if(!guildMedals[rank]){
    const face=['#a2acbb','#dd8856','#88d3ed','#68dca1','#b897ff','#ffbf44'][rank]
    const pixels=[
      '..rrr...rrr..','..rrrs.srrr..','...rrrsrrr...','...ssrrrss...',
      '....wwmmm....','...wmdddmw...','..wmddwddmm..','..mddwwwddm..',
      '..mdwwwwwdm..','..mddwwwddm..','..mmwdmdwmm..','...mmdddmm...','....mmmmm....'
    ]
    guildMedals[rank]=compileTile(pixels.join('\n'),{r:'#347c8d',s:'#27506c',m:face,d:'#273547',w:'#fff4c2'})
  }
  return `<svg width="${size}" height="${size}" ${guildMedals[rank]}</svg>`
}
function rankButton(s,d,key){
  const {stars,index,current,next}=professionRank(s,d,key)
  return `<button data-page="guild" data-discipline="${key}"><span>${current.name}</span><small>Mastery · ${stars}${next?' / '+next.stars:''} stars${current.workshop?' · Home +'+current.workshop+'% XP':''}</small>${medal(index,28)}</button>`
}
function guildPage(s,d,key){
  const {stars,index,current,next}=professionRank(s,d,key)
  const {stars:steps,ranks,commissionPerLevel}=d.professionMastery
  const ids=professionIds(d,key),total=ids.length*steps.length
  const name=d.skills[key].name,skillLevel=level(s.xp[key],false,key)
  const entries=ids.map(id=>({id,a:d.actions[id],done:s.counts[id],earned:activityStars(d,s.counts[id])}))
  const geared=entries.some(({a})=>commission(d,a))
  const tabs=Object.keys(d.tools).map(k=>`<button data-page="guild" data-discipline="${k}" aria-pressed="${key===k}">${icon('ui-'+k,24)}${d.skills[k].name}</button>`).join('')
  const track=ranks.slice(1).map((r,i)=>`<div class="guildStep ${r===next?'upNext':''}">
    ${medal(i+1,36)}<div><b>${r.name}</b><small>+${r.xp}% XP${r.every?' · Bonus every '+r.every:''}</small></div>
    <strong>${i<index?'✓':r.stars+' ★'}</strong></div>`).join('')
  const rows=entries.sort((x,y)=>x.a.level-y.a.level).map(({id,a,done,earned})=>{
    const goal=steps[earned],base=steps[earned-1]||0,fee=commission(d,a)
    const active=s.running&&s.active===id
    const bonus=current.every?current.every-done%current.every:0
    return `<button class="guildRow" data-resource="${id}" ${active?'aria-current="true"':''}>
      ${icon(a.icon,36)}<span><b>${a.label||a.name}</b><small>${active?'Active':(a.level>skillLevel?'Requires Lv. ':'Lv. ')+a.level} · ${fmt(done,false)} done</small></span>
      <span class="starStrip" aria-label="${earned} of ${steps.length} stars"><strong>${'★'.repeat(earned)}</strong>${'☆'.repeat(steps.length-earned)}
      <small>${goal?fmt(goal-done,false)+' to next star':'Complete'}</small></span>
      <span class="guildBar"><i style="width:${goal?100*(done-base)/(goal-base):100}%"></i></span>
      ${bonus?`<small class="guildBonus">${fee?coins(fee,false,true):'+1 output'} in ${bonus}</small>`:''}</button>`
  }).join('')
  el('guild').innerHTML=`<div class="skillHead"><h1>Profession mastery</h1></div>
    <div class="guildTabs">${tabs}</div>
    <div class="guildLayout"><section class="frame guildRanks">
      <div class="guildHero">${medal(index,66)}<div><small>${name} · ${stars} / ${total} ★</small><h2>${current.name}</h2>
      ${next?next.stars-stars+' stars to '+next.name:'All passives unlocked'}</div></div>
      ${track}
      <p>Each rank replaces the previous bonus. It applies to all ${name} activities, alongside your tools and recipe bonuses.</p>
      <p>Bonus actions give one extra output.${geared?' Equipment earns '+commissionPerLevel+' copper per recipe level instead.':''} Each activity has its own counter.</p>
      <button data-page="${key}" class="wide">Open ${name}</button>
    </section><section class="frame guildBook"><h2>${name} records</h2>
      <p>Earn a star at ${steps.map(n=>fmt(n,false)).join(' · ')} completions of each activity. Select a row to preview it.</p>
      ${rows}</section></div>`
}


// ui/finder.js





// A destination only opens a preview. Starting an action always takes another click.
const destinations=[
  ['journey','Journey · Next objectives','compass'],
  ['raids','Raids · World bosses · Ember Spire','ui-dungeons'],
  ['fort','Larkhold · Fort · Buildings','ui-carpentry'],
  ['legacy','Legacy · Factions · Legendary weapons · Mounts · Specializations','ui-trophy'],
  ['hall','Guild Hall · Crafting orders','ui-quest'],
  ['guild','Profession mastery','ui-trophy'],
  ['workshop','Profession tools','anvil'],
  ['hunts','Combat','ui-adventuring'],['inventory','Inventory','ui-inventory'],
  ['equipment','Equipment','ui-equipment'],['classes','Hero roster','helm'],
  ['dungeons','Dungeons','ui-dungeons'],['home','Adventuring','compass'],
  ['city','Trading Post','ui-city','goods'],['city','Quests','ui-quest','quests'],
  ['city','Training Quarter','ui-adventuring','training'],['city','Ember & Anvil','anvil','forge'],
  ['beginner','Beginner guide · How to play','book'],['stats','Statistics','ui-book'],['unlocks','Unlocks','lock'],['rates','Session rates','star'],
  ['armory','Armory · Loot guide · Gear sets','book'],['finds','Loot history','ui-quest'],
  ['mastery','Mastery & talents','ui-gem'],['journal','Journal','ui-book'],['settings','Settings','ui-settings']
]
function finderResults(s,d,query){
  const words=query.trim().toLowerCase().split(/\s+/)
  const rows=[]
  function add(name,detail,art,attr,more=''){
    const text=[name,detail,more].join(' ').toLowerCase()
    if(!words.every(w=>text.includes(w)))return
    rows.push({name,detail,art,attr,priority:name.toLowerCase().startsWith(words[0])?0:1})
  }
  add('Achievements &amp; Titles','Hero milestones','ui-trophy','data-folio="awards"','collections')
  add('Titles','Equip a title','seal','data-folio="titles"')
  add('Completion log','Records and Bestiary','book','data-folio="log"','collections')
  add('Market charters','Highmere','shop','data-page="hall" data-wing="charters"')
  add('Profession pets · Companions','Highmere','pet-fishing','data-page="hall" data-wing="pets"')
  add('My home · Lantern Cottage','Highmere','ui-city','data-page="hall" data-wing="house"')
  for(const [page,name,art,stall] of destinations)add(name,stall?'Highmere':'Open page',art,'data-page="'+page+'"'+(stall?' data-stall="'+stall+'"':''))
  for(const [key,skill] of Object.entries(d.skills)){
    if(d.tools[key])add(skill.name,'Level '+level(s.xp[key],false,key)+' / '+skill.cap,skill.icon,'data-page="'+key+'"')
  }
  for(const [key,z] of Object.entries(d.zones))add(z.name,'World Zones · Lv. '+z.range.join('–'),'ui-world','data-area-key="'+key+'"',d.provinces[key]?.town)
  for(const [id,a] of Object.entries(d.actions)){
    if(a.foe){
      const label=a.rooms?a.name:a.foe.name
      add(label,(a.siege?'Fort battle':a.rooms?'Dungeon':d.zones[a.zone].name)+' · Lv. '+a.foe.level,a.foe.art+'.png',a.siege?'data-fort-tab="battles"':a.rooms?'data-page="dungeons" data-mode="'+(a.heroic?'heroic':'normal')+'"':'data-hunts-key="'+a.zone+'"',a.foe.name)
    }else if(d.tools[a.skill]){
      const info=a.inputs?' · '+craftLimit(s,a,id)+' ready':''
      add(a.label||a.name,d.skills[a.skill].name+' · Lv. '+a.level+info,a.icon,'data-resource="'+id+'"',a.name+' '+Object.keys(a.inputs||{}).map(k=>d.items[k].name).join(' '))
    }
  }
  const results=(query.trim()?rows:rows.slice(0,22)).sort((a,b)=>a.priority-b.priority)
  el('findList').innerHTML=results.map(r=>`<button ${r.attr}>${icon(r.art,28)}<span>${r.name}<small>${r.detail}</small></span>${icon('right',14)}</button>`).join('')||'<p>No results. Try a skill, ingredient or region.</p>'
  el('findList').scrollTop=0
}
function openFinder(s,d){
  modal('Quick find','<input id="findGame" type="search" aria-label="Search Ithra" placeholder="Skill, recipe, ingredient, enemy or zone…" autocomplete="off"><div id="findList"></div>')
  finderResults(s,d,'')
  el('findGame').focus()
}
function professionHeading(s,d,skill){
  const rank=level(s.xp[skill],false,skill),info=d.skills[skill]
  const next=Object.values(d.actions).filter(a=>a.skill===skill&&a.level>rank).sort((a,b)=>a.level-b.level)[0]
  const target=next?.level||info.cap
  const gap=skillCurve(skill)[target]-s.xp[skill]
  const cap=rank>=info.cap,curve=skillCurve(skill),span=cap?1:curve[rank+1]-curve[rank]
  return `<div class="workHeading"><h1>${icon(info.icon,40)}${info.name}</h1>
   <div class="workLevel"><div class="track" role="progressbar" aria-label="${info.name} experience" aria-valuemin="0" aria-valuemax="100"><i style="width:${cap?100:100*(s.xp[skill]-curve[rank])/span}%"></i></div>
   <small>${cap?'Max level · '+fmt(s.xp[skill],false)+' XP':fmt(curve[rank+1]-s.xp[skill],false)+' XP to level '+(rank+1)}</small></div>
   <strong class="workRank" title="Level ${rank} of ${info.cap}">${rank}<small> / ${info.cap}</small></strong>
   <div class="workLinks">${toolShortcut(s,d,skill)}${rankButton(s,d,skill)}${petShortcut(s,d,skill)}
   <button data-command="unlocks"><span>${next?'Next · '+(next.label||next.name):gap?'Next · Max level':'Max level reached'}</span>
   <small>Lv. ${target}${gap>0?' · '+fmt(gap,false)+' XP left':''}</small>${icon('right',14)}</button>
   <button data-command="stats"><span>Records</span><small>${info.name} totals</small>${icon('book',26)}</button></div></div>`
}

function petShortcut(s,d,key){
  const pet=s.town.follower,w=d.wildlife
  if(!pet&&!w.habitats[key])return ''
  const caption=w.habitats[key]?'Encounter · 1 / '+w.encounter:'Companion'
  return `<button data-page="hall" data-wing="pets"><span>${pet?w.habitats[pet].name:'Companions'}</span>
    <small>${caption}</small>${icon('pet-'+(pet||key),34)}</button>`
}


// ui/apothecary.js







const bench={}
function openBench(s,d,skill,id){
  bench[skill]=id||(d.actions[s.active]?.skill===skill?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill===skill))
}
function potionLabel(s,d){
  const slot=s.flasks[s.role]
  if(slot?.active)return d.items[slot.active].name+' · '+Math.ceil(slot.remaining/1000)+'s'
  return slot?.selected?d.items[slot.selected].name+' ×'+s.items[slot.selected]:'Potions · Off'
}
function potionPicker(s,d){
  if(!s.role)return modal('Potions','<p>Recruit a hero to choose their potion.</p>')
  const slot=s.flasks[s.role]
  const choices=Object.entries(d.items).filter(([id,item])=>item.potion&&(s.items[id]||id===slot?.selected))
  modal(d.classes[s.role].name+' · Potions',`<p>Choose the next potion. Auto-use drinks one at the start of combat and renews it when it expires. Turning it off keeps the current effect. Defeat removes it.</p>
    <p>${potionLabel(s,d)}</p><div class="mealChoices">
    <button data-flask="off" aria-pressed="${!slot?.selected}">Auto-use off</button>
    ${choices.map(([id,item])=>`<button data-flask="${id}" aria-pressed="${id===slot?.selected}">${icon(item.icon,30)}<span>${item.name} ×${s.items[id]}<small>${item.description}</small></span>${id===slot?.selected?'✓':''}</button>`).join('')}
    </div><button class="wide" data-bench="alchemy">Open Alchemy</button>`)
}
function drawBench(s,d,skill){
  if(!['herbalism','alchemy'].includes(skill))return
  const guild=professionRank(s,d,skill).current
  const brew=skill==='alchemy',id=bench[skill],a=d.actions[id],item=d.items[id]
  const rank=level(s.xp[skill],false,skill),{name,cap}=d.skills[skill],running=s.running&&s.active===id
  const recipes=Object.entries(d.actions).filter(([,r])=>r.skill===skill)
  const list=workBoard(s,d,skill,{entries:recipes,attr:key=>`data-bench="${key}" title="${d.actions[key].category||d.actions[key].place}"`,selected:id})
  const n=s.counts[id],{mastery,expertExtra,extra}=d.alchemy
  const interval=n>=mastery?expertExtra:extra
  const region=d.actions[brew?Object.keys(a.inputs)[0]:id].bed
  const need=rank<a.level?'Requires '+name+' '+a.level:brew&&!craftLimit(s,a)?'Missing herbs':''
  const materials=brew?Object.entries(a.inputs).map(([k,q])=>`<button class="wide between" data-bench="${k}">${icon(d.items[k].icon,28)}${d.items[k].name} · ${s.items[k]} / ${q} ›</button>`).join(''):
    Object.entries(d.actions).filter(([,r])=>r.skill==='alchemy'&&r.inputs[id]).map(([k,r])=>`<button class="wide between" data-bench="${k}">${icon(r.icon,28)}${r.label} · ${r.inputs[id]} needed ›</button>`).join('')
  el(skill).innerHTML=`${professionHeading(s,d,skill)}<div class="mineLayout">
    <section class="workList">${list}</section>
    <section class="frame"><div class="botanicalScene" style="background-image:linear-gradient(#121a23a3,#07121ce6),url(art/${d.zones[region].art}.png)">
    <small>${d.zones[region].name}</small>${icon(item.icon,90)}<h2>${a.label}</h2>
    <span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s · ${s.items[id]} in bag</span></div>
    <div class="mineInfo"><b>${brew?item.description:'Gather one '+a.label+' per action.'}</b>
    <div class="track" role="progressbar" aria-label="${name} progress"><i id="${skill}Fill" data-recipe="${id}"></i></div>
    <button class="wide ${running?'stop':'primary'}" data-route="${id}" ${need&&!running?'disabled':''}>${running?'Pause':need||a.name}</button>
    ${workCounts(s,d,skill,id)}
    <button class="wide" data-plan-batch="${id}">${brew?'Plan batch · '+craftLimit(s,a)+' ready':'Add to queue'}</button>
    ${brew?`    <button class="wide" data-command="potions">${potionLabel(s,d)} ▾</button>`:''}
    <div class="cutMaster"><div class="between"><b>${n>=mastery?'Expert':'Apprentice'} · ${n} ${brew?'brews':'gathers'}</b><small>Bonus in ${interval-n%interval}</small></div>
    <progress max="${interval}" value="${n%interval}"></progress><small>+1 every ${interval} actions${n<mastery?' · Every '+expertExtra+' after '+mastery:''}</small></div>
    <h2>${brew?'Ingredients':'Used in Alchemy'}</h2>${materials}</div></section></div>`
}


// ui/survival.js





const healingText=()=>`${balance.regen*100}% every 5s (max ${balance.regenCap}) · ${balance.victoryHeal*100}% on victory`
function riskLabel(s,data,a){
  const label=danger(a,s.xp.adventuring,attributes(s.equipped,data,s),s.size)
  return `<span class="risk ${label}" title="One minute from full health without food or potions. A sample, not a guarantee.">${label}</span>`
}
function defeatText(loss,data){
  const a=data.actions[loss.id],foe=a.rooms?.[loss.room]||a.foe
  return `Defeated by ${foe.name}${a.rooms?' in '+foe.title+'. Run failed. Retry from '+(a.siege?'wave':'room')+' 1':''}. Respawned at full health. Combat stopped. Food recovers in 4s of activity. All earned loot kept.`
}
function recoveryPanel(s,data,a){
  return `<section class="supplies">
    <div class="between"><button data-command="meals" id="rationCount"></button><button data-command="provisions">Restock</button></div>
    <div class="foodButtons"><button id="eat" title="${data.items.ration.description}"></button>
    <button id="autoEat" title="Cycle automatic eating at 35%, 50%, 70% HP or Off"></button></div>
    <button class="wide" data-command="potions" id="potionSlot">Potions</button>
    <small id="fed">${healingText()}</small>
    <div class="between"><span>1 min · no supplies</span>${riskLabel(s,data,a)}</div>
  </section>`
}
function refreshFood(s,active,health,data){
  const h=s.hunt
  const id=readyFood(s,data)
  el('rationCount').textContent=data.items[id].name+' ×'+s.items[id]+' ▾'
  el('potionSlot').textContent=potionLabel(s,data)+' ▾'
  el('eat').title=data.items[id].description
  el('fed').textContent=isResting(h)?'Resting to heal · '+Math.ceil(h.respawn/1000)+'s':s.fed?'Well Fed · +'+s.power+' damage · '+Math.ceil(s.fed/1000)+'s':healingText()
  el('eat').disabled=!active||!h.injury||!s.items[id]||!!h.foodClock
  el('eat').textContent=h.foodClock?'Eat · '+(h.foodClock/1000).toFixed(1)+'s':'Eat +'+foodHealing(s,data,health)+' HP'
  el('autoEat').textContent='Auto · '+(s.autoEat?s.autoEat+'%':'Off')
}


// ui/armory.js





const effectNames={penetration:'armour penetration',block:'block chance',siphon:'of actual damage restored as HP',precision:'critical chance',criticalBonus:'critical damage',guard:'damage reduction',recovery:'max HP restored on victory'}
function describeBonus(d,stats){
  return Object.entries(stats).map(([k,n])=>'+'+n+(effectNames[k]?'% '+effectNames[k]:' '+d.attributes[k])).join(' · ')
}
// The compact detail pane and keyboard/mouse tooltip share the same item facts.
function gearFacts(d,item,hero){
  const {weapon,ward,effect,proc}=item
  const role=item.weaponRole||item.role
  const bonus=d.armourTypes?.[item.armourType]
  const meta=['Item level '+itemLevel(item),item.weaponType||item.armourType,
    item.requiredCombat?'Combat '+item.requiredCombat:'',role?d.classes[role].name+' only':''].filter(Boolean)
  const stats=[],traits=[]
  if(weapon)stats.push(['Damage',weapon.min+'–'+weapon.max],['Attack time',(weapon.swing/1000).toFixed(1)+'s'])
  for(const [key,n] of Object.entries(item.stats||{}))stats.push([d.attributes[key],(n>0?'+':'')+n])
  if(ward)stats.push([ward.element+' resistance','+'+ward.percent+'%'])
  if(bonus){
    const inactive=bonus.role&&hero!==undefined&&bonus.role!==hero
    traits.push([(bonus.role?d.classes[bonus.role].name:'Armour')+' bonus',
      '+'+bonus.amount+' '+d.attributes[bonus.stat]+(inactive?' (inactive)':''),inactive])
  }
  if(effect)traits.push([effect[0],describeBonus(d,{[effect[1]]:effect[2]})])
  if(proc)traits.push([proc.name,proc.chance+'% on hit for '+proc.power+'% extra weapon damage'])
  if(item.set)traits.push(['Set',item.set])
  return {meta,stats,traits}
}
function equipmentNote(d,item){
  if(!item.slot)return ''
  const {meta,traits}=gearFacts(d,item)
  return [...meta,item.ward?item.ward.element+' resistance +'+item.ward.percent+'%':'',
    ...traits.map(([label,value])=>label+' · '+value)].filter(Boolean).join(' · ')
}
function gearSheet(s,d,item){
  const {meta,stats,traits}=gearFacts(d,item,s.role)
  const section=(title,rows)=>rows.length?`<section class="gearFacts"><h4>${title}</h4><dl>${rows.map(([key,value,inactive])=>
    `<div${inactive?' class="inactiveTrait"':''}><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl></section>`:''
  return '<div class="gearMeta">'+meta.map(label=>'<span>'+label+'</span>').join('')+'</div>'+
    section('Base stats',stats)+section('Effects & bonuses',traits)
}
function armoryStatsView(s,d,equipped=s.equipped){
  const gear=attributes(equipped,d,s)
  const enemy=currentOpponent(s,d)
  const stats=fightStats(enemy,s.xp.adventuring,gear)
  return {gear,stats,ehp:stats.effectiveHealth,enemy:enemy.level}
}
function compareView(s,d,slot,id){
  const item=d.items[id]
  const lock=gearLock(s,d,id)
  if(lock&&(item.weaponRole||item.role)&&(item.weaponRole||item.role)!==s.role)return '<small class="minus">'+lock+'</small>'
  const candidate={...s.equipped,[slot]:id}
  const previewGrades=gradePlan(s,candidate,false,slot).worn
  const old=armoryStatsView(s,d),next=armoryStatsView({...s,previewGrades},d,candidate)
  const changes=[]
  for(const set of Object.values(d.gearSets)){
    const before=setPieces(set,s.equipped),after=setPieces(set,{...s.equipped,[slot]:id})
    for(const [n,bonus] of [[2,set.two],[3,set.three],[4,set.four],[6,set.six]]){
      if(!bonus||(before>=n)===(after>=n))continue
      changes.push(`<small class="${after>=n?'plus':'minus'}">${after>=n?'Gain':'Lose'} ${set.name} (${n}) · ${describeBonus(d,bonus)}</small>`)
    }
  }
  const diff=(n,label,precision=0)=>{
    const value=Number(n.toFixed(precision))
    return value?`<span class="${value>0?'plus':'minus'}">${value>0?'+':''}${value} ${label}</span>`:''
  }
  return [lock?'<small class="minus">'+lock+' · Preview</small>':'',...Object.entries(d.attributes).map(([key,label])=>diff(next.gear[key]-old.gear[key],label)),
    diff(next.stats.ward-old.stats.ward,'% resistance vs current special'),
    diff(next.stats.dps-old.stats.dps,'est. DPS',2),diff(next.ehp-old.ehp,'effective HP'),
    diff(100*((next.gear.recovery||0)-(old.gear.recovery||0)),'% victory heal',1),diff(100*(next.stats.siphon-old.stats.siphon),'% life steal',1),...changes].filter(Boolean).join(' ')||'<small>No stat change</small>'
}
function setView(s,d,set){
  const count=setPieces(set,s.equipped)
  return `<section class="setInfo"><b>${set.name} · ${count}/${set.ids.length}</b>
    <div class="setIcons">${set.ids.map(id=>`<span title="${d.items[id].name}" class="${Object.values(s.equipped).includes(id)?'wornPiece':''}">${icon(d.items[id].icon,28)}</span>`).join('')}</div>
    <small class="${count>=2?'plus':''}">2 pieces · ${describeBonus(d,set.two)}</small>
    ${set.three?`<small class="${count>=3?'plus':''}">3 pieces · ${describeBonus(d,set.three)}</small>`:''}
    <small class="${count>=4?'plus':''}">4 pieces · ${describeBonus(d,set.four)}</small>
    ${set.six?`<small class="${count>=6?'plus':''}">6 pieces · ${describeBonus(d,set.six)}</small>
      <small class="${count>=6&&s.job===set.resonance.job?'plus':''}">6 + ${d.classes[set.role].jobs[set.resonance.job].name} · ${d.classes[set.role].jobs[set.resonance.job].ability} +${set.resonance.damage}% weapon damage</small>`:''}</section>`
}
function gearBook(s,d,sets=false){
  const hunts=Object.entries(d.items).filter(([,item])=>item.hunt&&item.role===s.role)
    .map(([id,item])=>{
      const a=d.actions[item.hunt],lock=gearLock(s,d,id)
      return `<button class="codexRow tier${item.rarity}" data-loot="${item.hunt}" data-codex="yes">
        ${icon(item.icon,40)}<span><b>${item.name}</b><small>${a.foe.name} · ${d.zones[a.zone].name}</small>
        <small class="${lock?'minus':'plus'}">${lock||'Combat '+item.requiredCombat}${s.found[id]?' · Collected':''}</small></span>
        <small>${lootChance(a.foe.loot[id])} ›</small></button>`
    }).join('')
  const guide=hunts?`<details class="weaponGuide"><summary>${d.classes[s.role].name} weapon hunts</summary>${hunts}</details>`:''
  const encounters=Object.entries(d.actions).filter(([,a])=>a.foe?.boss)
    .sort(([,a],[,b])=>a.foe.level-b.foe.level)
  const rows=encounters.map(([id,a])=>`<button class="codexRow" data-loot="${id}" data-codex="yes">
    ${icon(a.foe.art+'.png',46)}<span><b>${a.foe.name}</b><small>${a.rooms?a.name:d.zones[a.zone].name} · Lv. ${a.foe.level}</small></span>
    <small>${s.counts[id]} ${a.rooms?'clears':'kills'} ›</small></button>`).join('')
  const setsList=Object.values(d.gearSets).map(set=>'<article>'+setView(s,d,set)+set.ids.map(id=>{
    const a=Object.values(d.actions).find(x=>x.foe?.loot[id])
    return `<div class="between setSource"><span>${d.items[id].name}</span><small>${d.items[id].markSource||!a?d.items[id].description:a.rooms?a.name:a.foe.name}</small></div>`
  }).join('')+'</article>').join('')
  modal('Armory',`<div class="switch bookTabs"><button data-book="bosses" aria-pressed="${!sets}">Loot guide</button><button data-book="sets" aria-pressed="${sets}">Gear sets</button></div>
    <p>${sets?'Each unique piece counts once. Duplicate rings and trinkets keep their stats but repeat no named effect.':'Select a boss for drop rates and equipment effects. Compare gear against your current loadout.'}</p>
    <div class="armoryRows">${sets?setsList:guide+rows}</div>`)
}


// ui/tryOn.js




// Class gear is shown on its own class, everything else on the current hero.
const wearer=(s,item)=>item.role||item.weaponRole||s.role
const outfitOf=(s,role)=>(role===s.role?s.equipped:s.loadouts?.[role])||{}
const gearOf=(d,role,worn)=>Object.values(heldGear(d,role,worn)).join('/')
function showsOnHero(s,d,id){
  const item=d.items[id],role=item&&wearer(s,item)
  if(!item?.slot||!role)return false
  return !['ring','neck','trinket'].includes(item.slot)&&(item.slot!=='off'||role==='vanguard')&&(item.slot!=='main'||role!=='ranger')&&(item.slot!=='ranged'||role==='ranger')
}
function picture(d,role,worn,label,mark=''){
  return `<figure class="${mark}" role="img" aria-label="${label}">${heroPortrait(d,role,worn)}<figcaption>${label}</figcaption></figure>`
}
// Two pictures, before and after. One is enough when nothing would change.
function tryOnView(s,d,id){
  if(!showsOnHero(s,d,id))return ''
  const item=d.items[id],role=wearer(s,item),now=outfitOf(s,role),next={...now,[item.slot]:id}
  const same=gearOf(d,role,now)===gearOf(d,role,next),name=role===s.role?'':d.classes[role].name+' · '
  return `<div class="tryOn">${same?picture(d,role,now,name+'Worn now'):picture(d,role,now,name+'Now')+'<i aria-hidden="true">→</i>'+picture(d,role,next,'With it','new')}</div>`
}
function smallLook(s,d,id){
  if(!showsOnHero(s,d,id))return ''
  const item=d.items[id],role=wearer(s,item)
  return `<span class="smallLook" aria-hidden="true">${heroPortrait(d,role,{...outfitOf(s,role),[item.slot]:id})}</span>`
}
function setLook(s,d,set){
  if(!set.role)return ''
  const worn={...outfitOf(s,set.role)}
  for(const id of set.ids)worn[d.items[id].slot]=id
  return `<div class="tryOn">${picture(d,set.role,worn,'Full set','new')}</div>`
}
// In shops and gear lists the item picture opens the preview.
function tryTile(s,d,id,size){
  const item=d.items[id],art=icon(item.icon,size)
  return showsOnHero(s,d,id)?`<button class="tile tryTile tier${item.rarity}" data-try="${id}" aria-label="Try on ${item.name}" title="Try on">${art}<i>${icon('helm',16)}</i></button>`:`<div class="tile">${art}</div>`
}
function openTryOn(s,d,id){
  const item=d.items[id]
  if(!item||!showsOnHero(s,d,id))return
  modal(item.name,`<p>${d.rarities[item.rarity]} · ${d.slots[item.slot]} · Combat ${item.requiredCombat||1}</p>${tryOnView(s,d,id)}
    <div class="diff">${s.equipped[item.slot]===id?'':compareView(s,d,item.slot,id)}</div><button class="primary wide" data-close>Close</button>`)
}


// ui/dungeons.js







function moveInfo(f){
  const m=f.move
  if(!m)return ''
  return m.name+' · '+m.element+' · '+m.power+'% every '+m.every+' swings'+
    (m.execute?' · +'+m.execute+' points at or below half player HP':'')+
    (m.mode==='fury'?' · +35 points below half boss HP':m.mode==='drain'?' · heals 35% of damage dealt':'')
}
let difficulty
function currentDifficulty(){return difficulty}
function selectDifficulty(mode){
  difficulty=mode==='heroic'?'heroic':'normal'
}
function readiness(s,d,a){
  const equipped=attributes(s.equipped,d,s)
  const stats=fightStats(a.foe,s.xp.adventuring,equipped)
  if(!a.guidance)return ''
  const [armour,dps,meal]=a.guidance[a.heroic?'hero':'normal']
  const gear=Object.values(s.equipped).filter(Boolean)
  const avg=Math.round(gear.reduce((n,id)=>n+itemLevel(d.items[id]),0)/Math.max(1,gear.length))
  const target=a.foe.level-5
  const power=specialPower(a.foe,{injury:stats.health,wounds:a.foe.health},stats)
  const phase=combatPhase(a.foe,a.foe.health)?.power||1
  const peak=Math.max(1,Math.round(2*phase*stats.enemyMax*power/100*(1-stats.reduction)))
  const stage=(name,current,goal)=>`<div><small>${name}</small><strong class="${current>=goal?'plus':''}">${current} / ${goal}</strong><progress value="${Math.min(current,goal)}" max="${goal}" aria-label="${name}"></progress></div>`
  return `<div class="runCheck">
    <div class="warChecks">${stage('Armour',equipped.armour,armour)}${stage('DPS vs boss',Math.round(stats.dps),dps)}${stage('Avg. item level',avg,target)}</div>
    <span>Combat <b>${level(s.xp.adventuring,false,'adventuring')} / ${a.foe.level}</b></span>

    <span>${a.foe.move.element} resist <b>${stats.ward}% / 50%</b></span>
    <small>Suggested meal · ${d.items[meal].name} (+${d.items[meal].heal} HP). Boss bypasses ${Math.round(stats.bypass*100)}% armour.</small>
    <small>Frenzy at 50% HP (+15% damage) · Enrage at 25% (+35% instead).</small>
    <small>${moveInfo(a.foe)}</small>
    <small>Peak enraged crit before potions · ${peak} damage (${Math.ceil(100*peak/stats.health)}% HP). Bring food and set auto-eat to 70%.</small>
  </div>`
}
function dungeonCards(s,data){
  const heroic=difficulty?difficulty==='heroic':!!data.actions[s.active]?.heroic
  const food=readyFood(s,data)
  const warning=food==='ration'?(s.food!=='ration'?data.items[s.food].name+' depleted. ':'')+
    (s.items.ration?'Trail rations heal only '+balance.rationPart*100+'% of your health.':'No food left.')+' Pack cooked meals before entering.':''
  const head=`<div class="runModes"><div class="switch bookTabs" role="group" aria-label="Dungeon difficulty">
    <button data-difficulty="normal" aria-pressed="${!heroic}">Normal</button>
    <button data-difficulty="heroic" aria-pressed="${heroic}">${icon('ui-trophy',18)} Heroic</button>
    </div><small>${heroic?'Clear each dungeon on Normal to unlock its Heroic run. Exclusive chests · Double marks.':'First clear unlocks Heroic. Previewing a difficulty keeps your current run.'}</small>
    ${warning?'<button data-command="meals">'+icon('dish-chowder',22)+warning+' →</button>':''}</div>`
  return head+Object.entries(data.dungeons).filter(([,a])=>!a.siege&&!!a.heroic===heroic).map(([id,a])=>dungeonCard(s,data,id,a)).join('')
}
// Every dungeon is one bar. The running one starts open, and choices last until the game is reloaded.
const runFolds=new Map()
function foldRun(button){
  const id=button.dataset.runFold,open=button.getAttribute('aria-expanded')!=='true',panel=button.nextElementSibling
  runFolds.set(id,open)
  button.setAttribute('aria-expanded',String(open))
  if(panel)panel.hidden=!open
}
function dungeonCard(s,data,id,a){
    const heroic=!!a.heroic
    const prior=missingClear(s,a)
    const story=a.story&&s.quests[a.story]!=='done'
    let next=story&&data.quests[a.story]
    while(next?.requires?.length===1&&s.quests[next.requires[0]]!=='done')next=data.quests[next.requires[0]]
    const shut=!siegeOpen(s,a),locked=shut||story||prior||level(s.xp[a.gate],false,a.gate)<a.required,active=s.active===id
    const gate=data.skills[a.gate].name+' '+a.required
    const label=shut?'Build Watchtower '+a.siege:story?'Finish '+data.quests[a.story].title:prior?'Clear '+data.dungeons[prior].name+(prior===a.heroic?' on Normal':''):locked?'Requires '+gate:active&&s.defeat?(a.siege?'Retry battle':'Retry dungeon'):active?(s.running?'Return to run':'Resume run'):a.siege?'Start battle':'Enter dungeon'
    const open=runFolds.get(id)??active,count=s.counts[id],done=a.siege?'won':count===1?'clear':'clears'
    const state=active?(s.defeat?'Defeated':s.running?'Running':'Paused'):locked?label:'Unlocked'
    return `<article class="dungeonCard">
      <button class="runBar" data-run-fold="${id}" aria-expanded="${open}" style="--art:url(${globalThis.document?.baseURI?new URL('art/'+a.art+'.png',document.baseURI).href:'art/'+a.art+'.png'})">
        <img class="pixel" alt="" src="art/${a.foe.art}.png"><span class="runName"><b>${a.name}</b><small>${gate}</small></span>
        <span class="runCount">${fmt(count,false)} ${done}</span><span class="runState ${active?'live':locked?'shut':''}">${locked&&!active?icon('lock',14):''}<span>${state}</span></span><i class="runArrow" aria-hidden="true"></i>
      </button>
      <div class="runBody" ${open?'':'hidden'}>
      ${a.lore?`<p class="runLore">${a.lore}</p>`:''}
      ${roomStrip(a,active?s.hunt.room:-1)}
      ${a.guidance?readiness(s,data,a):''}
      ${next?`<button class="wide" data-page="city" data-stall="${next.vendor}">${data.zones[next.zone]?.north?'The Missing Sun':'The Drowned Bell'} · ${next.title} →</button>`:''}
      ${a.badges?`<details class="vaultRecord"><summary>Dungeon records · ${a.badges.filter(([,n])=>s.counts[id]>=n).length} / ${a.badges.length} achievements · ${data.wildlife.habitats[id].name} ${s.town.pets.includes(id)?'found':'1 in '+data.wildlife.habitats[id].odds}</summary>
        ${a.badges.map(([title,n])=>`<div class="recordLine"><span>${s.counts[id]>=n?'✓':'◇'} ${title}</span><b>${Math.min(n,s.counts[id])} / ${n}</b></div>`).join('')}
        <h4>Enemies defeated</h4>
        ${a.rooms.map((f,i)=>`<div class="recordLine"><span>${f.name}</span><b>${fmt(f.boss&&!f.mini?s.counts[id]:s.roomKills[id+'-'+i]||0,false)}</b></div>`).join('')}
        <p>${Object.keys(a.foe.loot).filter(k=>s.found[k]).length} / ${Object.keys(a.foe.loot).length} chest items collected · ${s.spentMarks[id]||0} marks spent</p></details>`:''}
      ${a.rooms.some(f=>f.move)?`<details class="vaultRecord"><summary>Enemy abilities · ${[...new Set(a.rooms.filter(f=>f.move).map(f=>f.move.element))].join(' · ')}</summary>
        <p>These replace a normal attack. Matching resistances reduce the entire special by up to 50%.</p>
        ${a.rooms.filter(f=>f.move).map(f=>`<p><b>${f.name}</b> · ${moveInfo(f)}</p>`).join('')}</details>`:''}
      <div class="dungeonPay">+${combatGain(a,s.xp[a.skill],1,fortPerk(s,'barracks'))} ${data.skills[a.skill].name} XP ${coins(a.copper)} <span>${a.siege?Object.entries(a.items).map(([k,n])=>n+' × '+data.items[k].name).join(' · ')+' · 1 mark':heroic?'1 exclusive item + 2 marks':'1 item + 1 mark'} per ${a.siege?'win':'clear'}</span>${locked?'':'1 min without food · '+riskLabel(s,data,a)}</div>
      ${locked?'':'<button class="wide" data-forecast="'+id+'">Simulate 1 hour</button>'}
      <div class="dungeonActions"><button data-loot="${id}">${icon('bag')} ${a.siege?'Loot':'Chest'} odds</button>
      <button ${a.siege?`data-siege-store="${id}"`:`data-quarter="${s.role||'vanguard'}"`}>${icon('seal')} ${a.siege?'Marks':'Quartermaster'} · ${fmt(dungeonMarks(s,a.heroic||id),false)} marks</button>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''}>${locked?icon('lock',15):icon('play',15)}${label}</button></div>
      </div>
    </article>`
}
// Battle gear fits every class, so its marks have one short list.
function siegeStore(s,d,source,review){
  const marks=dungeonMarks(s,source),ids=Object.keys(d.items).filter(id=>d.items[id].markSource===source&&(!review||id===review))
  modal(d.dungeons[source].name+' · '+fmt(marks,false)+' marks',`<p>${review?'Spend marks for one copy? It goes to your shared bag or overflow.':'Every win earns one mark, also while you are away. Every class can wear these.'}</p>
    ${ids.map(id=>{
      const item=d.items[id],owned=Object.values(s.equipped).includes(id)?'Equipped':s.items[id]?'In bag':s.overflow[id]?'In overflow':''
      return `<section class="markPiece tier${item.rarity}">
        <div>${icon(item.icon,42)}<div><b>${item.name}</b><small>${d.slots[item.slot]||'Trinket'} · Combat ${item.requiredCombat}${owned?' · '+owned:''}</small>
        <small>${Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+d.attributes[stat]).join(' · ')} · ${item.ward.percent}% ${item.ward.element} resistance</small>
        <div class="diff">${s.role?compareView(s,d,item.slot,id):''}</div></div>${review?'':smallLook(s,d,id)}</div>${review?tryOnView(s,d,id):''}
        <div class="markBuy"><div><small>${fmt(marks,false)} / ${item.cost} marks</small><progress value="${Math.min(marks,item.cost)}" max="${item.cost}" aria-label="${item.name} marks"></progress></div>
        <button class="primary" ${marks<item.cost?'disabled':''} data-${review?'redeem':'inspect-mark'}="${id}">${review?'Spend '+item.cost:marks<item.cost?(item.cost-marks)+' to go':'Review'}</button></div>
      </section>`
    }).join('')}
    ${review?`<button class="wide" data-siege-store="${source}">Cancel</button>`:''}`)
}
function roomStrip(a,current){
  const step=a.siege?'Wave ':'Room '
  return `<div class="roomStrip">${a.rooms.map((f,i)=>`<div class="${current===i?'currentRoom':''}" title="${f.name} · ${f.health} HP" ${current===i?'aria-current="step"':''}>
    <img class="pixel" alt="" src="art/${f.art}.png"><span><small>${i<current?'Cleared':f.mini?'Miniboss':f.boss?'Boss':step+(i+1)+' · ×3'}</small>${f.title}</span></div>`).join('')}</div>`
}

function quartermaster(s,d,role,review){
  const set=d.gearSets[role]
  if(!set?.role)return
  const outfit=role===s.role?s.equipped:s.loadouts[role]||{}
  const tabs=Object.entries(d.classes).map(([key,c])=>
    `<button data-quarter="${key}" aria-pressed="${key===role}">${c.name}</button>`).join('')
  const sets=Object.values(d.gearSets).filter(v=>v.role===role&&v.ids.every(k=>d.items[k].markSource))
  const rows=sets.slice().reverse().filter(v=>!review||v.ids.includes(review)).map(v=>{
    const pieces=v.ids.filter(id=>!review||id===review).map(id=>{
      const item=d.items[id],key=item.markSource,marks=dungeonMarks(s,key)
      const owned=Object.values(outfit).includes(id)?'Equipped':s.items[id]?'In bag':s.overflow[id]?'In overflow':''
      const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+d.attributes[stat]).join(' · ')
      const detail=role===s.role?compareView(s,d,item.slot,id):''
      return `<section class="markPiece tier${item.rarity}">
        <div>${icon(item.icon,42)}<div><b>${item.name}</b>
        <small>${item.armourType} · Combat ${item.requiredCombat} ${owned?' · '+owned:''}</small>
        <small>${stats}</small><div class="diff">${detail}</div></div>${review?'':smallLook(s,d,id)}</div>${review?tryOnView(s,d,id):''}
        <div class="markBuy"><div><small>${d.dungeons[key].name} · ${fmt(marks,false)} / ${item.cost} marks</small>
        <progress value="${Math.min(marks,item.cost)}" max="${item.cost}" aria-label="${item.name} marks"></progress></div>
        <button class="primary" ${marks<item.cost?'disabled':''} data-${review?'redeem':'inspect-mark'}="${id}">${review?'Spend '+item.cost:marks<item.cost?(item.cost-marks)+' to go':'Review'}</button></div>
      </section>`
    }).join('')
    const card=setView({...s,job:s.training[role]?.selected,equipped:outfit},d,v)+(review?'':setLook(s,d,v))
    const source=d.items[v.ids[0]].markSource
    return review?card+pieces:`<details class="warSet"><summary>${icon(d.items[v.ids[0]].icon,30)}<span>${v.name}<small>${d.dungeons[source].name} · ${v.ids.length} pieces${v.resonance?' · '+d.classes[role].jobs[v.resonance.job].name:''}</small></span><b>${fmt(dungeonMarks(s,source),false)} marks</b></summary>${card}${pieces}</details>`
  }).join('')
  modal('Dungeon quartermaster',`<div class="switch bookTabs">${tabs}</div>
    <p>${review?'Spend marks for one copy? It goes to your shared bag or overflow.':'Earn one mark on Normal or two on Heroic, including previous and offline runs. Marks are shared across heroes and specific to each dungeon.'}</p>
    ${rows}
    ${review?'<button class="wide" data-quarter="'+role+'">Cancel</button>':''}`)
}


// ui/fort.js







const fortArt=file=>new URL('art/fort-'+file+'.png',document.baseURI).href
// Each sheet has seven frames: ruin, then a building site and a finished picture for every level.
function fortFrame(s,key){
  const rank=fortRank(s,key)
  return s.fort.paid.includes(key)?rank*2+1:rank*2
}
function fortSprite(d,key,frame,extra=''){
  const [,,w,h]=d.fort.buildings[key].box
  return `<i class="fortSprite ${extra}" style="aspect-ratio:${w}/${h};background-image:url('${fortArt(key)}');background-position:${frame/6*100}% 0"></i>`
}
// Grey while the hall is a ruin, daylight while you build, and dusk with every lamp lit at the end.
function fortLight(s){
  const hall=fortFrame(s,'hall')
  return hall>5?3:hall>2?2:hall?1:0
}
// Percentages keep every piece in place at any width.
const place=([x,y,w,h])=>`left:${x/3.6}%;top:${y/1.6}%;width:${w/3.6}%;height:${h/1.6}%`
// A builder hammers at the foot of the wall and another fetches planks from the pile in the yard.
// The tower stands behind the kitchen, so its planks come through the gap beside it.
function fortCrew(key,[x,y,w,h]){
  const foot=y+h-16,middle=x+w/2,fromRight=middle<196,[px,py]=key==='tower'?[84,122]:[196,126]
  const walker=fromRight?middle+4:middle-22,walk=`--dx:${(px-walker)/.18}%;--dy:${(py-foot)/.18}%`
  return `<span class="fortWorker" style="${place([middle-(fromRight?20:-2),foot,18,18])}"><i></i></span>
    <span class="fortWalker" style="${place([walker,foot,18,18])};${walk}"><i class="laden"></i><i class="empty"></i></span>
    ${[[-8,-4],[w/2-18,-h*.45],[w-26,-4]].map(([dx,dy],i)=>`<span class="fortPuff puff${i}" style="${place([x+dx,y+h-22+dy,36,24])}"></span>`).join('')}`
}
function fortBurst([x,y,w,h]){
  const wide=Math.max(w*1.35,64),tall=wide*64/104
  return `<span class="fortBurst passing" style="${place([x+w/2-wide/2,y+h-tall*.95,wide,tall])}"></span>`
}
const relit=s=>s.quests.fort4==='done'&&fortRank(s,'tower')===3
// Cold lanterns wait in the trees until the tower burns again. Places are [x,y] in the scene.
function fortLights(s){
  if(relit(s))return `<span class="fortGlow"></span><span class="fortFire" style="${place([79.5,16,13,11])}"></span>`
  return fortRank(s,'tower')?[[28,88],[12,104],[338,92],[350,110],[6,84]].map(([x,y],i)=>`<span class="coldLight" style="${place([x,y,3,3])};--wait:${i*1.7}s"></span>`).join(''):''
}
// before holds what the picture showed last. Changed buildings swap inside a cloud of dust.
function fortScene(s,d,labels=false,before=null){
  const light=fortLight(s),buildings=Object.entries(d.fort.buildings),active=d.actions[s.active]?.fort
  const changed=before?buildings.filter(([key])=>before.frames[key]!==fortFrame(s,key)):[]
  const fade=layer=>before&&before.light!==light?`<img class="fortFade passing" src="${fortArt(layer+before.light)}" alt="">`:''
  return `<div class="fortScene"><img src="${fortArt('back'+light)}" alt="">${fade('back')}
    ${buildings.map(([key,b])=>{
      const frame=fortFrame(s,key),swap=changed.some(([id])=>id===key)
      return `<span style="${place(b.box)}">${swap?fortSprite(d,key,before.frames[key],'leaving passing'):''}<span class="fortNow${swap?' arriving':''}">${fortSprite(d,key,frame)}${frame%2?`<span class="fortRise" data-rise="${key}">${fortSprite(d,key,frame+1)}</span>`:''}</span></span>`
    }).join('')}
    <img src="${fortArt('front'+light)}" alt="">${fade('front')}${fortLights(s)}
    ${active?fortCrew(active,d.fort.buildings[active].box):''}${changed.map(([,b])=>fortBurst(b.box)).join('')}
    ${labels?Object.entries(d.fort.buildings).map(([key,b])=>`<button data-fort-view="${key}" style="${place(b.box)}" aria-label="${b.name}, level ${fortRank(s,key)}" title="${b.name} · Level ${fortRank(s,key)}"></button>`).join(''):''}</div>`
}
// The picture stays in place between steps, so its animations never restart.
const pictures={}
function paintFort(s,d,id,labels=false){
  const host=el(id),active=d.actions[s.active]?.fort||''
  const frames=Object.fromEntries(Object.keys(d.fort.buildings).map(key=>[key,fortFrame(s,key)])),light=fortLight(s)
  const look=JSON.stringify([light,frames,active,labels,relit(s)])
  if(host.dataset.look!==look){
    const before=host.dataset.look?pictures[id]:null
    host.innerHTML=fortScene(s,d,labels,before)
    host.dataset.look=look
    pictures[id]={light,frames}
    // Clear finished clouds, or they would play again when the page is shown again.
    if(before)setTimeout(()=>host.querySelectorAll('.passing').forEach(node=>node.remove()),1600)
  }
  host.classList.toggle('idle',!s.running)
  for(const node of host.querySelectorAll?.('[data-rise]')||[]){
    const next=nextStage(s,d,node.dataset.rise),tall=d.fort.buildings[node.dataset.rise].box[3]
    // Whole pixel rows only, from the ground up.
    if(next)node.style.setProperty('--rise',100*Math.floor(tall*next.done/next.steps)/tall+'%')
  }
}
function fortGain(d,key,rank){
  const b=d.fort.buildings[key],n=fortPerks[key]?.[rank-1]
  if(key==='hall')return rank?'Allows level '+rank+' buildings':'No bonus yet'
  if(key==='tower')return rank?'Opens '+d.dungeons['siege'+rank].name:'No battles yet'
  if(!rank)return 'No bonus yet'
  return key==='shop'?'Every '+n+'th craft is free':'+'+n+b.unit
}
const pips=rank=>`<span class="fortPips" aria-label="Level ${rank} of 3">${[1,2,3].map(n=>`<i class="${n<=rank?'on':''}"></i>`).join('')}</span>`
function needRow(s,next,need){
  const name=need.id==='coin'?coins(next.price,false):need.name,have=need.id==='coin'?'You have '+coins(s.copper,false):need.have
  const body=`<b>${name}</b><small>${need.met?'✓ ':''}${have}</small>`
  if(need.met||need.id==='coin')return `<div class="${need.met?'met':'unmet'}">${body}</div>`
  return `<button class="unmet" ${need.id==='hall'?'data-fort-view="hall"':`data-page="${need.id}"`}>${body}</button>`
}
function fortCard(s,d,key){
  const b=d.fort.buildings[key],rank=fortRank(s,key),next=nextStage(s,d,key),offer=fortOffer(s,d,key)
  const needs=fortNeeds(s,d,key,next),working=next&&s.active===next.id
  const share=next?.paid?Math.floor(100*next.done/next.steps):0
  const left=next&&timeText((next.steps-next.done)*d.fort.stepMs)
  return `<article class="frame fortCard" id="fort-${key}">
    <div class="fortHead"><span class="fortThumb">${fortSprite(d,key,fortFrame(s,key))}</span>
      <div><h2>${b.name}</h2>${pips(rank)}<b>${fortGain(d,key,rank)}</b></div></div>
    <p>${b.text}</p>
    ${key==='tower'&&rank?'<button data-fort-tab="battles">View battles →</button>':''}
    ${!next?'<strong class="fortDone">Finished</strong>':`<div class="fortNext"><small>Level ${rank+1}</small><b>${fortGain(d,key,rank+1)}</b></div>
    ${next.paid?`<div class="between"><b>${share}% built</b><small>${left} of work left</small></div><div class="questTrack"><i style="width:${share}%"></i></div>
      <button class="primary wide" data-fort-work="${next.id}">${icon(working&&s.running?'pause':'play',14)} ${working&&s.running?'Pause building':next.done?'Continue building':'Start building'}</button>`
    :`<div class="fortNeeds"><small>Requirements · ${needs.filter(need=>need.met).length} of ${needs.length} ready</small>${needs.filter(need=>!need.material).map(need=>needRow(s,next,need)).join('')}</div>${buildingCost(s,d,next,true)}
      <div class="between fortPrice"><small>${left} of work</small><button class="${offer.issue?'':'primary'}" data-fort-review="${key}" ${offer.issue?'disabled':''}>${offer.issue?'Not ready yet':'Review'}</button></div>`}`}
  </article>`
}
function drawFort(s,d){
  const page=fortPage(s,d)
  // Unchanged parts stay as they are, so a button keeps its focus while the hero builds.
  for(const part of ['Head','Body']){
    const node=el('fort'+part)
    if(node.drawn!==page[part])node.innerHTML=node.drawn=page[part]
  }
  paintFort(s,d,'fortView',fortOpen(s,d))
}
let fortTab='build'
function selectFortTab(tab){fortTab=tab==='battles'?'battles':'build'}
function fortPage(s,d){
  const open=fortOpen(s,d),q=d.quests[d.fort.quest],{stage}=questStatus(s,d.fort.quest,q)
  const total=Object.keys(d.fort.buildings).reduce((n,key)=>n+fortRank(s,key),0),most=Object.keys(d.fort.buildings).length*d.fort.stages.length
  const rank=level(s.xp.wayfinding,false,'wayfinding')
  if(!open)return {Head:'<div class="skillHead"><h1>Larkhold</h1></div>',Body:`<section class="frame fortIntro"><h2>A ruin beyond Blackreed Fen</h2>
    <p>Somewhere past the fen stands a border fort that nobody has kept for years. Find it, then rebuild it one building at a time. All your heroes share it.</p>
    <p><b>${stage==='offer'?rank<d.fort.required?'Reach Adventuring '+d.fort.required+' to search for it. You are at '+rank+'.':'Bren in Highmere knows where to look.':stage==='ready'?'You found the gate. Tell Bren in Highmere.':'Gather in Blackreed Fen to search the old road.'}</b></p>
    ${stage==='active'?`<button class="primary" data-objective="${d.fort.quest}">Search Blackreed Fen →</button>`:stage==='ready'||questInReach(s,d,q)&&rank>=d.fort.required?`<button class="primary" data-page="city" data-stall="quests">${q.title} →</button>`:'<button data-page="home">Go adventuring →</button>'}</section>`}
  return {Head:`<div class="skillHead"><h1>Larkhold</h1><b>${total} / ${most} levels built</b></div>`,Body:`<div class="switch bookTabs fortTabs" role="group" aria-label="Larkhold">
      <button data-fort-tab="build" aria-pressed="${fortTab==='build'}">Buildings</button>
      <button data-fort-tab="battles" aria-pressed="${fortTab==='battles'}">${icon('ui-adventuring',18)} Battles</button></div>
    ${fortTab==='battles'?`<p class="fortHint">The Unlit still walk their rounds. Win every wave to earn supplies, marks and gear. Your hero repeats the battle, also while you are away.</p>
      <div class="fortBattles">${Object.entries(d.dungeons).filter(([,a])=>a.siege).map(([id,a])=>dungeonCard(s,d,id,a)).join('')}</div>`:`<p class="fortHint">Pay for a level, then your hero builds it. This also works while you are away. Select a missing material to plan a batch.</p>
    <div class="fortGrid">${['hall',...Object.keys(d.fort.buildings).filter(key=>key!=='hall')].map(key=>fortCard(s,d,key)).join('')}</div>`}`}
}
function reviewFort(s,d,key){
  const p=fortOffer(s,d,key)
  if(!p||p.issue)return
  modal(d.fort.buildings[key].name+' · Level '+p.rank,`<p>${fortGain(d,key,p.rank)}. ${timeText(p.steps*d.fort.stepMs)} of work.</p>${buildingCost(s,d,p,false)}
    <p>Price ${coins(p.price,false)}</p><p>Remaining balance ${coins(s.copper-p.price,false,true)}</p>
    <div class="buttons"><button data-close>Cancel</button><button class="primary" data-fort-pay="${key}" data-rank="${p.rank}">Pay and start building</button></div>`)
}
// Selecting a building in the picture shows its card.
function showBuilding(key){
  const card=el('fort-'+key)
  card?.scrollIntoView?.({behavior:'smooth',block:'center'})
  card?.classList.add('spot')
}


// ui/admin.js









const adminTabs=['Larkhold','Looks','Tools','Items','Resources','Levels','Heroes','World','Quests','Activity']
let adminTab='Items',adminPage=0,adminQuery='',adminAmount=1,adminRole='',adminPart='sets'
const editButton=(op,id,text,field='',extra='')=>`<button data-edit="${op}" data-key="${id}" data-field="${field}" ${extra}>${text}</button>`
const editNumber=(id,value,min=0,max=1e15)=>`<input type="number" aria-label="${id}" id="ed-${id}" min="${min}" max="${max}" value="${value}">`
const editRow=(art,name,detail,controls)=>`<div class="edRow">${icon(art,30)}<div><b>${name}</b><small>${detail}</small></div><div class="edControls">${controls}</div></div>`
const editValue=(op,id,value,max,label='Set',min=1)=>editNumber(op+'-'+id,value,min,max)+editButton(op,id,label,op+'-'+id)
function adminSearch(s,d,query){
  adminQuery=query
  adminPage=0
  el('edList').innerHTML=adminList(s,d)
  el('edScroll').scrollTop=0
}
function adminNavigate(b){
  const amount=el('ed-amount')?.value
  if(amount&&Number.isSafeInteger(Number(amount)))adminAmount=Number(amount)
  if(b.adminTab){adminTab=b.adminTab;adminQuery='';adminPage=0}
  if(b.adminRole){adminRole=b.adminRole;adminPage=0}
  if(b.adminPart){adminPart=b.adminPart;adminPage=0;adminQuery=''}
  if(b.turn)adminPage=Math.max(0,adminPage+Number(b.turn))
  if(b.qty){adminAmount=Number(b.qty);el('ed-amount').value=adminAmount;return true}
  return false
}
// Every piece that changes the picture, drawn on the hero before anything changes.
const lookParts={sets:'Full sets',weapon:'Weapons',off:'Shields',head:'Helmets',shoulders:'Shoulders',back:'Cloaks',chest:'Chests',hands:'Gloves',legs:'Legs',feet:'Boots'}
function lookCards(s,d,add){
  const role=adminRole||s.role||'vanguard',worn=(role===s.role?s.equipped:s.loadouts?.[role])||{},hand=role==='ranger'?'ranged':'main'
  const mine=t=>[undefined,role].includes(t.weaponRole||t.role),off=role===s.role?'':'disabled'
  const card=(art,name,tier,detail,on,button)=>`<div class="edLook${on?' on':''}">${art}<b class="tier${tier}">${name}</b><small>${detail}</small>${on?'<strong>Worn</strong>':button}</div>`
  if(adminPart==='sets'){
    const sets={}
    for(const [id,t] of Object.entries(d.items))if(t.role===role&&t.set&&Object.hasOwn(lookParts,t.slot))(sets[t.set]??={})[t.slot]=id
    for(const [name,gear] of Object.entries(sets).sort(([,a],[,b])=>d.items[a.chest].requiredCombat-d.items[b.chest].requiredCombat)){
      const {rarity,requiredCombat}=d.items[gear.chest]
      add(name,()=>card(heroPortrait(d,role,{[hand]:worn[hand],...gear}),name,rarity,Object.keys(gear).length+' pieces · Combat '+requiredCombat,
        Object.entries(gear).every(([slot,id])=>worn[slot]===id),editButton('wearSet',name,'Equip set','',off)))
    }
    return
  }
  const slot=adminPart==='weapon'?hand:adminPart
  const list=Object.entries(d.items).filter(([id,t])=>t.slot===slot&&mine(t)&&(slot!=='off'||role==='vanguard')&&(!t.starter||s.items[id]||worn[slot]===id))
  list.sort(([,a],[,b])=>(a.requiredCombat||0)-(b.requiredCombat||0)||a.rarity-b.rarity)
  for(const [id,t] of list)add([id,t.name,d.rarities[t.rarity],t.weaponType,t.set].join(' '),()=>card(heroPortrait(d,role,{...worn,[slot]:id}),t.name,t.rarity,
    (t.weaponType||t.set||d.rarities[t.rarity]||'Common')+' · Combat '+(t.requiredCombat||1),worn[slot]===id,editButton('wear',id,'Equip','',off)))
}
function adminList(s,d){
  const words=adminQuery.trim().toLowerCase().split(/\s+/)
  const rows=[]
  function add(text,draw){if(words.every(w=>text.toLowerCase().includes(w)))rows.push(draw)}
  if(adminTab==='Looks')lookCards(s,d,add)
  else if(adminTab==='Items'){
    for(const [id,t] of Object.entries(d.items)){
      if(t.starter)continue
      const info=[d.rarities[t.rarity],t.slot,t.role||t.weaponRole,t.potion?'potion':'',t.recipe?'plan':''].filter(Boolean).join(' · ')
      add([id,t.name,info,t.description].join(' '),()=>editRow(t.icon,`<span class="tier${t.rarity}">${t.name}</span>`,info+' · Owned '+(s.items[id]+(s.overflow[id]||0)),editButton('give',id,'+1')+editButton('give',id,'Give','amount','class="primary"')+editButton('set',id,'Set','amount')+(t.slot?editButton('wear',id,'Equip'):'')))
    }
  }else if(adminTab==='Quests'){
    for(const [id,q] of Object.entries(d.quests)){
      const {stage,count}=questStatus(s,id,q)
      add([id,q.title,q.objective,stage].join(' '),()=>editRow(q.icon,q.title,stage+' · '+count+'/'+q.goal,stage==='done'?'✓':editButton('quest',id,'Complete')))
    }
  }else{
    for(const [id,a] of Object.entries(d.actions)){
      const skill=d.skills[a.skill].name
      if(adminTab==='Resources'&&!a.inputs)continue
      add([id,a.name,skill].join(' '),()=>editRow(a.icon||'compass',a.name,skill+' · '+s.counts[id]+' completed',adminTab==='Resources'?editButton('materials',id,'Give inputs','amount'):editValue('count',id,s.counts[id],1e15,'Set',0)))
    }
  }
  const size=adminTab==='Looks'?12:10
  const pages=Math.max(1,Math.ceil(rows.length/size))
  adminPage=Math.min(adminPage,pages-1)
  return `<div class="between"><small>${rows.length} results</small><div class="edControls"><button data-turn="-1" ${adminPage?'':'disabled'}>Prev</button> ${adminPage+1} / ${pages} <button data-turn="1" ${adminPage+1<pages?'':'disabled'}>Next</button></div></div>`+(rows.length?`<div class="${adminTab==='Looks'?'edLooks':''}">${rows.slice(adminPage*size,adminPage*size+size).map(draw=>draw()).join('')}</div>`:'<p>No matches. Try a shorter search.</p>')
}
function fortLooks(s,d){
  const lit=s.quests.fort4==='done'&&s.fort.ranks.tower===3,most=d.fort.stages.length
  return `<div class="edControls"><b>Whole fort</b>${Array.from({length:most+1},(_,n)=>editButton('fortAll','',n?'Level '+n:'Ruin','',`data-n="${n}"`)).join('')}
    <b>Tower fire</b>${editButton('fortFire','',lit?'Put out':'Light','',`data-n="${lit?0:1}"`)}</div>
    <p>Choose a picture to see it in the fort. Pictures with scaffolding start building at 40%. A building above the hall raises the hall too.</p>
    ${Object.entries(d.fort.buildings).map(([key,b])=>{
      const now=fortFrame(s,key)
      return `<section class="edStrip"><b>${b.name}</b><small>${now%2?'Building level '+(now+1)/2:now?'Level '+now/2:'Ruin'}</small><div class="edPicks">${Array.from({length:most*2+1},(_,n)=>{
        const label=n%2?'Building '+(n+1)/2:n?'Level '+n/2:'Ruin'
        return editButton('fort',key,`<span>${fortSprite(d,key,n)}</span><small>${label}</small>`,'',`data-n="${n}" aria-pressed="${n===now}" aria-label="${b.name} · ${label}"`)
      }).join('')}</div></section>`
    }).join('')}`
}
function adminBody(s,d){
  if(adminTab==='Levels')return '<small>Sets XP to the start of the level. Lowering levels can remove tools, unequip gear or stop locked actions.</small>'+Object.entries(d.skills).map(([id,t])=>editRow('ui-'+id,t.name,s.xp[id]+' XP · Max '+(t.cap||120),editValue('skill',id,level(s.xp[id],true,id),t.cap||120)+editButton('skill',id,'Max','',`data-n="${t.cap||120}"`))).join('')
  if(adminTab==='Larkhold')return fortLooks(s,d)
  if(adminTab==='Tools')return editButton('maxTools','','Equip all legendary tools')+'<p>Choose a picture to equip that tool. Your hero holds it while working. Raises the skill level if needed and replaces unfinished tool trials.</p>'+Object.entries(d.tools).map(([id,t])=>{
    const now=toolRank(s,id)
    return `<section class="edStrip"><b>${d.skills[id].name}</b><small>${t.tiers[now].name} ${t.type}</small><div class="edPicks">${t.tiers.map((v,i)=>editButton('tool',id,toolSprite(id,i,40)+`<small>${v.level}</small>`,'',`data-n="${i}" aria-pressed="${i===now}" title="${v.name} ${t.type} · Level ${v.level}" aria-label="${v.name} ${t.type}"`)).join('')}</div></section>`
  }).join('')
  if(adminTab==='Heroes')return '<small>Recruiting selects the hero and ends a fight. Class levels include lessons and refund invalid builds. Setting mastery unlocks the path and raises class level to 10 if needed.</small>'+Object.entries(d.classes).map(([role,c])=>{
    const r=s.training[role]
    if(!r)return editRow(c.icon,c.name,'Unrecruited',editButton('recruit',role,'Recruit'))
    const active=role===s.role,xp=active?s.xp.adventuring:s.reserves[role].xp
    return editRow(c.icon,c.name,active?'Active':'Reserve',editValue('class',role,level(r.xp,false,'class'),60,'Set class'))+
      editRow('helm',c.name+' combat',xp+' XP',editValue('combat',role,level(xp,true,'adventuring'),d.skills.adventuring.cap))+
      Object.entries(c.jobs).map(([k,j])=>editRow('ui-gem',j.name,r.known.includes(k)?'Mastery':'Locked',editValue('mastery',role+'.'+k,masteryLevel(s.mastery[k]),100,'Set mastery')+(s.builds[k]?editButton('refund',role+'.'+k,'Refund'):'') )).join('')
  }).join('')
  if(adminTab==='World')return '<small>Complete grants the regional seal, story prerequisites, hunt goals, discovery and standing. Dungeon marks also increase clears.</small>'+Object.entries(d.dungeons).map(([k,a])=>editRow('ui-dungeons',a.name,dungeonMarks(s,a.heroic||k)+' shared marks',editValue('marks',k,10,999999,a.heroic?'Add Heroic clears':'Add marks'))).join('')+Object.keys(d.provinces).map(k=>editRow('ui-world',d.zones[k].name,standing(s,d,k).score+' reputation'+(s.seals.includes(k)?' · Sealed':''),editButton('rare',k,'Reveal rare')+editButton('region',k,'Complete'))).join('')
  const top={
    Looks:'Each picture shows the hero wearing the item. Equip adds a copy if needed and raises Combat to its level.',
    Items:'Give adds the quantity. Set replaces the stored stack. Use 0 to clear it. Equipped items stay equipped.',
    Resources:'Grant all ingredients and any required plan for a recipe. Quantity is the number of crafts.',
    Quests:'Complete includes prerequisites and skips rewards.',
    Activity:'Set lifetime counts for kills, clears or profession mastery. Advancing time runs the actual queue, including deaths and consumables.'
  }
  const amount=['Items','Resources'].includes(adminTab)
  const role=adminRole||s.role||'vanguard'
  return (adminTab==='Looks'?`<div class="edControls">${Object.entries(d.classes).map(([id,c])=>`<button data-admin-role="${id}" aria-pressed="${id===role}">${c.name}</button>`).join('')}</div><div class="edControls edParts">${Object.entries(lookParts).filter(([id])=>id!=='off'||role==='vanguard').map(([id,name])=>`<button data-admin-part="${id}" aria-pressed="${id===adminPart}">${name}</button>`).join('')}</div>${role===s.role?'':'<p>Play as '+d.classes[role].name+' to equip these.</p>'}`:'')+
    (adminTab==='Resources'?editRow('shop','Wallet',coins(s.copper,false,true),editValue('gold','',10,1e9,'Add gold')+editValue('wallet','',s.copper,1e15,'Set copper',0))+
    editRow('bag','Inventory',stackCount(s)+' / '+capacity(s,d),editButton('bags','','Expand to all items')):'')+
    (adminTab==='Activity'?editRow('clock',d.actions[s.active]?.name||'Idle',s.running?'Running':'Paused',editValue('time','',60,720,'Advance min')):'')+
    `<p>${top[adminTab]}</p><div class="edSearch"><input type="search" aria-label="Search" id="edSearch" placeholder="${adminTab==='Items'?'Name, rarity, slot, ID…':'Search '+adminTab.toLowerCase()+'…'}">${amount?'<label>Qty '+editNumber('amount',adminAmount)+'</label>'+[1,10,100,1000].map(n=>'<button data-qty="'+n+'">'+n+'</button>').join(''):''}</div><div id="edList">${adminList(s,d)}</div>`
}
// The panel floats above the game without blocking it. Its place is a browser preference, not part of the save.
const spotKey='ithra.adminPanel'
let spot=null,grab=null
const adminOpen=()=>!!el('adminBox').open
function readSpot(){
  try{
    const v=JSON.parse(localStorage.getItem(spotKey))
    spot={x:Number.isFinite(v?.x)?v.x:1e5,y:Number.isFinite(v?.y)?v.y:1e5,folded:v?.folded===true}
  }catch{spot={x:1e5,y:1e5,folded:false}}
}
function keepSpot(){try{localStorage.setItem(spotKey,JSON.stringify(spot))}catch{}}
// Always keep the whole title bar within reach.
function placeAdmin(){
  const box=el('adminBox')
  if(!box.open||!box.offsetWidth)return
  const limit=(n,most)=>Math.round(Math.max(8,Math.min(n,most-8)))
  box.style.left=limit(spot.x,window.innerWidth-box.offsetWidth)+'px'
  box.style.top=limit(spot.y,window.innerHeight-box.offsetHeight)+'px'
}
function foldAdmin(){
  spot.folded=!spot.folded
  keepSpot()
  drawFold()
}
function drawFold(){
  const box=el('adminBox')
  box.classList.toggle('folded',spot.folded)
  el('edFold').textContent=spot.folded?'Open':'Fold'
  el('edFold').setAttribute('aria-expanded',!spot.folded)
  placeAdmin()
}
function dragAdmin(e){
  const box=el('adminBox')
  if(e.type==='pointerdown'){
    const bar=e.target.closest?.('.edHead')
    if(!bar||e.button||e.target.closest('button'))return
    const at=box.getBoundingClientRect()
    grab={id:e.pointerId,x:e.clientX-at.left,y:e.clientY-at.top}
    bar.setPointerCapture?.(e.pointerId)
    e.preventDefault()
    bar.focus()
  }else if(grab&&e.pointerId===grab.id){
    if(e.type==='pointermove')Object.assign(spot,{x:e.clientX-grab.x,y:e.clientY-grab.y})
    else{
      grab=null
      const at=box.getBoundingClientRect()
      Object.assign(spot,{x:at.left,y:at.top})
      keepSpot()
    }
    placeAdmin()
  }
}
// Arrow keys move the panel while its title bar has focus.
function nudgeAdmin(e){
  const move={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key]
  if(!move||!e.target?.classList?.contains('edHead'))return false
  const at=el('adminBox').getBoundingClientRect()
  Object.assign(spot,{x:at.left+move[0],y:at.top+move[1]})
  placeAdmin()
  keepSpot()
  e.preventDefault()
  return true
}
function adminPanel(s,d,testing,copy,undo,backup,message='',confirm=false){
  const top=el('edScroll')?.scrollTop||0,box=el('adminBox')
  if(!spot)readSpot()
  box.innerHTML=`<div class="edHead" tabindex="0" title="Drag to move"><b id="adminHeading">Admin panel</b><small>${testing?'Test copy':'Main save'}</small>
      <button id="edFold" data-admin-fold="yes"></button><button class="plain" data-close aria-label="Close">${icon('x')}</button></div>
    <section class="edPanel"><div class="edControls">${coins(s.copper,false,true)}${editButton('heal','','Heal all')}${editButton('undo','','Undo','',undo?'':'disabled')}${editButton('backup','','Restore backup','',backup?'':'disabled')}
      ${testing?'<button data-command="debug-exit">Back to main save</button>':`<button data-command="debug-${copy?'resume':'copy'}">${copy?'Resume test copy':'Use a test copy'}</button>${copy?'<button data-command="debug-copy">New copy</button>':''}`}</div>
    <div class="edTabs">${adminTabs.map(t=>`<button data-admin-tab="${t}" aria-pressed="${t===adminTab}">${t}</button>`).join('')}</div>
    <div id="edMessage" role="status"></div>
    ${confirm?'<div class="edControls">Restore the entire save to before the last edit? <button data-admin-tab="'+adminTab+'">Cancel</button>'+editButton('restore','','Restore now')+'</div>':''}
    <div id="edScroll">${adminBody(s,d)}</div></section>`
  if(!box.open)box.show()
  el('edMessage').textContent=message||(testing?'Test copy. Your main save is not changed.':'Edits change your main save. A test copy keeps it safe.')
  if(el('edSearch'))el('edSearch').value=adminQuery
  drawFold()
  const tab=box.querySelector?.('.edTabs [aria-pressed=true]')
  if(tab)tab.parentNode.scrollLeft=tab.offsetLeft-60
  el('edScroll').scrollTop=top
}
function adminNumber(b){
  if(!b.field)return Number(b.n||1)
  const raw=el('ed-'+b.field).value
  if(raw==='')throw Error('Enter a quantity first.')
  const n=Number(raw)
  if(b.field==='amount'&&Number.isSafeInteger(n)&&n>=0)adminAmount=n
  return n
}


// systems/collections.js
// Reconstruct only rewards the old save can prove.
function recoverLedger(s,d){
  const found={}
  for(const id of [...Object.keys(s.items).filter(k=>s.items[k]),...Object.keys(s.overflow),...Object.values(s.equipped),...s.finds])if(id)found[id]=true
  for(const [id,a] of Object.entries(d.actions)){
    if(!s.counts[id])continue
    for(const key of Object.keys(a.items))found[key]=true
    if(a.outputs?.length===1)found[a.outputs[0]]=true
  }
  for(const [id,q] of Object.entries(d.quests||{}))if(s.quests[id]==='done'&&q.item)found[q.item]=true
  return found
}

function fieldRecords(s,d){
  const beasts=[],sources={}
  function source(id,name){
    if(id)(sources[id]??=new Set()).add(name)
  }
  for(const [id,a] of Object.entries(d.actions)){
    if(a.foe){
      for(const [i,f] of (a.rooms||[a.foe]).entries()){
        const kills=a.rooms&&(!f.boss||f.mini)?s.roomKills[id+'-'+i]||0:s.counts[id]
        beasts.push({id,f,kills,group:a.rooms?a.name:d.zones[a.zone].name,done:kills>0})
      }
      for(const key of Object.keys(a.foe.loot))source(key,a.foe.name)
      source(a.foe.plan?.id,a.foe.name)
    }
    for(const key of Object.keys(a.items))source(key,a.foe?.name||a.name)
    for(const key of a.outputs||[])source(key,d.skills[a.skill].name+' Lv. '+a.level)
  }
  for(const v of Object.values(d.city.vendors))for(const id in v.stock)source(id,v.name)
  for(const p of Object.values(d.provinces||{}))if(p.market)for(const id in p.market.stock)source(id,p.town+' · '+p.market.shop)
  for(const id in d.mining.finds)source(id,'Mining')
  source('riverPearl','Fishing')
  source('forgeScale','Inventory · Salvage Uncommon, Rare or Epic gear')
  source('lanternfin','Fishing · Copper rod or better')
  for(const q of Object.values(d.quests))source(q.item,q.title)
  for(const [id,a] of Object.entries(d.raids||{})){
    source(a.prize,a.name+' · Raids & bosses')
    // Track completed expeditions separately from individual regular monster kills.
    const kills=s.raids?.wins[id]||0
    for(const f of a.bosses)beasts.push({id,f,kills,group:a.name,done:kills>0,expedition:true})
  }
  for(const [role,q] of Object.entries(d.legacy?.stories||{}))source("legend_"+role,"Legacy · "+q.name)
  const items=[]
  for(const [id,item] of Object.entries(d.items)){
    if(item.markSource)source(id,item.description)
    if(item.starter||item.starting)source(id,'Starting supplies')
    if(sources[id])items.push({id,item,from:[...sources[id]].join(' · '),done:!!s.found[id]})
  }
  const quests=Object.entries(d.quests).map(([id,q])=>({name:q.title,icon:q.icon,detail:(q.local?d.provinces[q.local].town+' · ':'')+q.objective,done:s.quests[id]==='done'}))
  const seals=Object.entries(d.zones).map(([id,z])=>({name:z.name,icon:'seal',detail:'Claim the region seal in World Zones',done:s.seals.includes(id)}))
  const secrets=Object.entries(d.provinces||{}).map(([id,p])=>({name:s.secrets.includes(id)?p.sites[p.answer]:d.zones[id].name,icon:'compass',detail:s.secrets.includes(id)?p.secret:'Earn Known standing in '+p.town+' to reveal a clue.',done:s.secrets.includes(id)}))
  const pets=Object.entries(d.wildlife.habitats).map(([key,p])=>({
    name:p.name+' · '+p.species,icon:'pet-'+key,detail:(key==='wayfinding'?'Regional gathering':p.source||d.skills[key].name)+' · '+(s.town.visits[key]||0)+' encounters',done:s.town.pets.includes(key)
  }))
  return {beasts,items,quests,seals,secrets,pets}
}


// core/save.js














const SAVE_KEY='ithra.wayfinding'
const VERSION=49
const wildlifeBook=now=>({visits:{},pets:[],follower:null,wildSeed:(now^0xba78394e)>>>0})
const newTown=now=>({...wildlifeBook(now),built:[],charters:[],rep:{},deliveries:{}})
function emptyTable(source) {
  return Object.fromEntries(Object.keys(source).map(k=>[k,0]))
}
function emptySlots(data){
  return Object.fromEntries(Object.keys(data.slots).map(k=>[k,null]))
}
function startingItems(data){
  const items=emptyTable(data.items)
  for(const [id,item] of Object.entries(data.items)){
    if(item.starter&&!item.recruit)items[id]=1
    if(item.starting)items[id]=item.starting
  }
  return items
}
function fresh(data,now=Date.now()) {
  return {version:VERSION,legacy:freshLegacy(),raids:freshRaids(),fort:freshFort(),tempering:{},titles:{},honours:{},bindings:{},quality:newQuality(now),town:newTown(now),tools:{},trials:{},flasks:{},spentMarks:{},...newOrganizer(),tracks:{},secrets:[],trackSeed:now>>>0,roomKills:{},found:Object.fromEntries(Object.keys(data.items).filter(id=>data.items[id].starter&&!data.items[id].recruit||data.items[id].starting).map(id=>[id,true])),seals:[],mastery:{},builds:{},bagTier:0,bagBase:data.bags.base,overflow:{},training:{},food:"ration",fed:0,power:0,cookRoll:now>>>0,fishRoll:(now^0xc342ad51)>>>0,quests:{},deaths:0,defeat:null,autoEat:50,pick:0,mineRoll:now>>>0,role:null,job:null,size:1,hunt:newHunt(),roll:now>>>0,lootRoll:(now^0xa5bc9387)>>>0,finds:[],zone:null,target:null,savedAt:now,active:null,running:false,elapsed:0,remainder:0,
    xp:emptyTable(data.skills),items:startingItems(data),equipped:emptySlots(data),counts:{...emptyTable(data.actions),...emptyTable(data.fort?.steps||{})},copper:0,
    options:{theme:'midnight',compact:true,autosave:balance.autosave,cap:balance.defaultCap,
      virtual:false,confirmSell:true}}
}
// v1 was the prototype save schema with a wallet rather than a copper field.
// Moves XP between two curves, keeping the level and the fraction toward the next.
function rebaseXP(value,from,next){
  number(value)
  let rank=1
  while(rank<120&&from[rank+1]<=value)rank++
  if(rank===120)return Math.min(balance.xpLimit,next[120]+value-from[120])
  // Multiply first, so an unchanged stretch of road converts to the same XP.
  return next[rank]+Math.floor((value-from[rank])*(next[rank+1]-next[rank])/(from[rank+1]-from[rank]))
}
const migrations={
  1: old=>({...old,version:2,copper:old.wallet,remainder:0}),
  2: old=>({...old,version:3,zone:null,xp:{adventuring:0,...old.xp}}),
  3: (old,data)=>({...old,version:4,equipped:emptySlots(data),items:{...startingItems(data),...old.items}}),
  4: (old,data)=>{
    const hunt=newHunt(),a=data.actions[old.active]
    let elapsed=old.elapsed
    if(a?.foe){
      const gear=attributes(old.equipped,data)
      const power=Math.min(12,6+Math.floor((level(old.xp.adventuring)-1)/2))+gear.agility
      guard(number(elapsed)<Math.ceil(a.foe.health/power)*1600 && elapsed%balance.tick===0)
      hunt.wounds=power*Math.floor(elapsed/1600)
      hunt.enemyClock=elapsed%a.foe.swing
      elapsed=Math.floor((elapsed%1600)*gear.weapon.swing/1600/balance.tick)*balance.tick
    }
    return {...old,version:5,hunt,elapsed,roll:old.savedAt>>>0}
  },
  5: old=>({...old,version:6,role:null,job:null,size:1,
    hunt:{...old.hunt,others:[],cooldown:0,log:(old.hunt?.log||[]).map(e=>({...e,kills:+e.kill,targets:1,special:false}))}}),
  6: old=>({...old,version:7,target:old.zone}),
  7: old=>({...old,version:8,lootRoll:(old.savedAt^0xa5bc9387)>>>0,finds:[]}),
  8: old=>({...old,version:9,pick:0,mineRoll:old.savedAt>>>0}),
  9: (old,data)=>{
    const next={...old,version:10}
    const boss=data.actions[old.target]?.foe
    if(boss?.boss && boss.level===6 && level(old.xp.adventuring)<6){
      if(old.active===old.target)Object.assign(next,{active:null,running:false,hunt:newHunt(),elapsed:0,remainder:0})
      next.zone=next.target=null
    }
    return next
  },
  10: old=>({...old,version:11,hunt:{...old.hunt,room:0}}),
  11: (old,data)=>{
    const hunt={...old.hunt}
    const room=data.dungeons[old.active]?.rooms?.[hunt.room]
    // Keep progress on the original enemy and honour already cleared rooms.
    if(room && !room.boss)hunt.others=Array(2).fill(hunt.respawn?(room.oldHealth??room.health):0)
    return {...old,version:12,hunt}
  },
  12: old=>({...old,version:13,deaths:old.deaths??0,defeat:old.defeat??null,autoEat:old.autoEat??50,
    hunt:{foodClock:0,...old.hunt}}),
  13: old=>({...old,version:14,quests:{}}),
  14: old=>({...old,version:15,fishRoll:(old.savedAt^0xc342ad51)>>>0}),
  15: old=>({...old,version:16,food:"ration",fed:0,power:0,cookRoll:old.savedAt>>>0}),
  16: (old,d)=>({...old,version:17,training:veteran(old,d)}),
  17: (old,d)=>({...old,version:18,mastery:{},builds:{},bagTier:0,overflow:{},
    bagBase:Math.max(d.bags.base,Object.values(old.items).filter(Boolean).length)}),
  18: old=>({...old,version:19,seals:[]}),
  19: old=>({...old,version:20,found:null,roomKills:null}),
  20: old=>({...old,version:21,tracks:{},secrets:[],trackSeed:old.savedAt>>>0}),
  21: old=>({...old,version:22,...newOrganizer()}),
  22: old=>{
    for(const id of ['adventuring','wayfinding'])old.xp[id]=rebaseXP(Object.hasOwn(old.xp,id)?old.xp[id]:0,curve,earlierCurves[id])
    for(const record of Object.values(old.training))record.xp=rebaseXP(record.xp,curve,longRoadCurves.class)
    return {...old,version:23}
  },
  23: (old,d)=>{
    const reserves={},loadouts={}
    for(const [role,r] of Object.entries(old.training)){
      if(role===old.role)continue
      guard(Object.hasOwn(d.classes,role))
      // Pre-24 saves tracked class XP separately, but only one Combat XP total.
      const from=longRoadCurves.class,to=earlierCurves.adventuring
      number(r.xp)
      let rank=1
      while(rank<balance.maxLevel&&from[rank+1]<=r.xp)rank++
      const part=(r.xp-from[rank])/(from[rank+1]-from[rank])
      const xp=Math.min(old.xp.adventuring,to[rank]+Math.floor(part*(to[rank+1]-to[rank])))
      reserves[role]={xp,injury:0,foodClock:0,fed:0,power:0,size:d.classes[role].jobs[r.selected]?.targets||1}
      const gear=loadouts[role]=emptySlots(d)
      // Old loadouts were wish lists. Reserve only real, unequipped copies.
      for(const slot of Object.keys(gear)){
        const id=old.loadouts?.[role]?.[slot]
        if(!id)continue
        guard(Object.hasOwn(d.items,id)&&fits(d,id,slot))
        if(old.items[id]>0)old.items[id]--
        else if(old.overflow[id]>0){
          old.overflow[id]--
          if(!old.overflow[id])delete old.overflow[id]
        }else continue
        gear[slot]=id
      }
    }
    return {...old,version:24,reserves,loadouts}
  },
  24: old=>({...old,version:25}),
  25: old=>({...old,version:26,spentMarks:{}}),
  26: old=>({...old,version:27,xp:{jewels:0,...old.xp}}),
  27: old=>({...old,version:28,flasks:{}}),
  28: old=>({...old,version:29,tools:{},trials:{}}),
  29: (old,d)=>({...old,version:30,xp:{...Object.fromEntries(Object.keys(d.skills).map(k=>[k,0])),...old.xp}}),
  30: old=>({...old,version:31,town:newTown()}),
  31: old=>({...old,version:32,town:{...old.town,charters:[]}}),
  32: old=>({...old,version:33,town:{...old.town,built:[]}}),
  33: old=>({...old,version:34,town:{...old.town,...wildlifeBook(old.savedAt)}}),
  34: old=>({...old,version:35,hunt:{...old.hunt,enemyStep:0}}),
  35: (old,d)=>{
    const a=d.actions[old.active],h=old.hunt
    const f=a?.rooms?.[h.room]||a?.foe
    if(f?.oldHealth){
      const scale=n=>Math.floor(number(n,f.oldHealth)*f.health/f.oldHealth)
      h.wounds=scale(h.wounds)
      h.others=h.others.map(scale)
    }
    return {...old,version:36}
  },
  36: old=>({...old,version:37,quality:newQuality(old.savedAt)}),
  37: old=>({...old,version:38,bindings:{}}),
  38: old=>({...old,version:39,titles:{},honours:{}}),
  39: old=>({...old,version:40,tempering:{}}),
  40: old=>({...old,version:41,legacy:freshLegacy(),raids:freshRaids()}),
  // Longer profession curves. Keep each level and the progress bar toward the next.
  41: (old,d)=>{
    const xp={...old.xp}
    for(const [key,skill] of Object.entries(d.skills)){
      if(key==='adventuring'||key==='wayfinding'||!Object.hasOwn(xp,key))continue
      guard(number(xp[key])<=curve[skill.cap])
      xp[key]=rebaseXP(xp[key],curve,earlierCurves[key])
    }
    return {...old,version:42,xp}
  },
  // Every skill's road doubles, including Combat for resting heroes.
  42: (old,d)=>{
    const xp={...old.xp},reserves={}
    for(const [key,skill] of Object.entries(d.skills)){
      if(!Object.hasOwn(xp,key))continue
      const from=earlierCurves[key]
      if(key!=='adventuring'&&key!=='wayfinding')guard(number(xp[key])<=from[skill.cap])
      xp[key]=rebaseXP(xp[key],from,longRoadCurves[key])
    }
    guard(old.reserves&&typeof old.reserves==='object'&&!Array.isArray(old.reserves))
    for(const [role,hero] of Object.entries(old.reserves)){
      guard(hero&&typeof hero==='object')
      reserves[role]={...hero,xp:rebaseXP(hero.xp,earlierCurves.adventuring,longRoadCurves.adventuring)}
    }
    return {...old,version:43,xp,reserves}
  },
  // A quicker start, class training included. Levels and progress bars stay put.
  43: (old,d)=>{
    const xp={...old.xp},reserves={},training={}
    const move=(value,key)=>rebaseXP(value,longRoadCurves[key],skillCurve(key))
    for(const [key,skill] of Object.entries(d.skills)){
      if(!Object.hasOwn(xp,key))continue
      if(key!=='adventuring'&&key!=='wayfinding')guard(number(xp[key])<=longRoadCurves[key][skill.cap])
      xp[key]=move(xp[key],key)
    }
    for(const part of [old.reserves,old.training])guard(part&&typeof part==='object'&&!Array.isArray(part))
    for(const [role,hero] of Object.entries(old.reserves)){
      guard(hero&&typeof hero==='object')
      reserves[role]={...hero,xp:move(hero.xp,'adventuring')}
    }
    for(const [role,record] of Object.entries(old.training)){
      guard(record&&typeof record==='object')
      training[role]={...record,xp:move(record.xp,'class')}
    }
    return {...old,version:44,xp,reserves,training}
  },
  // Heroes recruited before starter weapons existed receive theirs once.
  44: (old,d)=>{
    const items={...old.items},overflow={...old.overflow},found=old.found&&{...old.found}
    for(const role of Object.keys(old.training)){
      const id=d.classes[role]?.starter
      if(!id||ownsItem({...old,items,overflow},id))continue
      const shelf=Object.values(items).filter(Boolean).length<old.bagBase?items:overflow
      shelf[id]=1
      if(found)found[id]=true
    }
    return {...old,version:45,items,overflow,found}
  },
  45: old=>({...old,version:46,fort:freshFort()}),
  // Monster types: a fight in progress starts without bleeding, poison or stolen coins.
  46: old=>({...old,version:47,hunt:{...old.hunt,bleed:0,venom:0,ache:0,purse:0}}),
  // Shells became a special attack that softens one hit.
  47: old=>({...old,version:48,hunt:{...old.hunt,shell:0}}),
  // Typed enemies choose their next attack ahead, so its name can be shown.
  48: old=>({...old,version:49,hunt:{...old.hunt,plan:null}})
}
function guard(ok) {
  if(!ok) throw Error('Invalid or incompatible save. Your current progress was not replaced.')
}
function number(n,max=balance.xpLimit) {
  guard(Number.isSafeInteger(n) && n>=0 && n<=max)
  return n
}
function restore(raw,data) {
  let v=JSON.parse(raw)
  guard(v && Number.isInteger(v.version) && v.version>=1 && v.version<=VERSION)
  while(v.version<VERSION) v=migrations[v.version](v,data)
  const clean=fresh(data,number(v.savedAt,Number.MAX_SAFE_INTEGER))
  guard(v.tempering&&typeof v.tempering==='object'&&!Array.isArray(v.tempering))
  for(const [id,work] of Object.entries(v.tempering)){
    guard(data.temper&&data.items[id]?.slot&&!data.items[id].starter&&work)
    const rank=number(work.rank,data.temper.limit)
    guard(rank>0&&(work.finish===null||typeof work.finish==='string'&&Object.hasOwn(data.temper.finishes,work.finish)))
    clean.tempering[id]={rank,finish:work.finish}
  }
  for(const field of ['rep','deliveries']){
    const records=v.town?.[field]
    guard(records&&typeof records==='object'&&!Array.isArray(records))
    for(const [key,n] of Object.entries(records)){
      guard(Object.hasOwn(data.hall.guilds,key))
      clean.town[field][key]=number(n)
    }
  }
  const papers=v.town.charters
  guard(Array.isArray(papers)&&new Set(papers).size===papers.length)
  for(const id of papers){
    guard(typeof id==='string'&&Object.hasOwn(data.hall.charters,id))
    clean.town.charters.push(id)
  }
  guard(Array.isArray(v.town.built))
  for(const id of v.town.built){
    guard(typeof id==='string'&&Object.hasOwn(data.hall.buildings,id)&&!clean.town.built.includes(id))
    const {requires}=data.hall.buildings[id]
    guard(!requires||clean.town.built.includes(requires))
    clean.town.built.push(id)
  }
  const {visits,pets,follower,wildSeed}=v.town
  clean.town.wildSeed=number(wildSeed,4294967295)
  guard(visits&&typeof visits==='object'&&!Array.isArray(visits))
  for(const [key,n] of Object.entries(visits)){
    guard(Object.hasOwn(data.wildlife.habitats,key))
    clean.town.visits[key]=number(n)
  }
  guard(Array.isArray(pets)&&new Set(pets).size===pets.length)
  for(const key of pets){
    guard(typeof key==='string'&&Object.hasOwn(data.wildlife.habitats,key)&&clean.town.visits[key]>0)
    clean.town.pets.push(key)
  }
  guard(follower===null||pets.includes(follower))
  clean.town.follower=follower
  guard(v.active===null || (typeof v.active==='string' && Object.hasOwn(data.actions,v.active)))
  guard(typeof v.running==='boolean' && (!v.running || v.active!==null))
  guard(v.size===1||v.size===3)
  if(v.role===null)guard(v.job===null && v.size===1)
  else guard(typeof v.role==='string' && Object.hasOwn(data.classes,v.role))
  guard(validTraining(v,data))
  clean.training=v.training
  clean.bagTier=number(v.bagTier,data.bags.tiers.length)
  clean.bagBase=number(v.bagBase,Object.keys(data.items).length)
  guard(clean.bagBase>=data.bags.base)
  for(const field of ['builds','mastery','overflow'])guard(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]))
  for(const id of new Set([...Object.keys(v.builds),...Object.keys(v.mastery)])){
    const record=Object.values(v.training).find(r=>r.known.includes(id))
    guard(record)
    if(Object.hasOwn(v.mastery,id))clean.mastery[id]=number(v.mastery[id],masteryGoal(100))
    if(Object.hasOwn(v.builds,id)){
      guard(validBuild(v.builds[id],pointBudget(record.xp)))
      clean.builds[id]=v.builds[id]
    }
  }
  for(const [id,n] of Object.entries(v.overflow)){
    guard(Object.hasOwn(data.items,id)&&n>0)
    clean.overflow[id]=number(n,data.items[id].bound||data.items[id].recipe?1:balance.xpLimit)
  }
  Object.assign(clean,{role:v.role,job:v.job,size:v.size,hunt:newHunt(v.size)})
  clean.deaths=number(v.deaths)
  guard(balance.eatAt.includes(v.autoEat))
  clean.autoEat=v.autoEat
  if(v.defeat!==null){
    const a=data.actions[v.active]
    guard(!v.running && a?.foe && v.defeat.id===v.active)
    clean.defeat={id:v.active,room:number(v.defeat.room,(a.rooms?.length||1)-1)}
  }
  clean.active=v.active
  clean.running=v.running
  guard(v.zone===null || (typeof v.zone==='string' && (Object.hasOwn(data.zones,v.zone)||Object.hasOwn(data.dungeons,v.zone))))
  clean.zone=v.zone
  guard(v.zone===null ? v.target===null : typeof v.target==='string' && data.actions[v.target]?.zone===v.zone)
  clean.target=v.target
  guard(v.equipped && typeof v.equipped==='object' && !Array.isArray(v.equipped))
  const worn=new Set()
  for(const [slot,id] of Object.entries(v.equipped)){
    guard(Object.hasOwn(data.slots,slot))
    if(id===null)continue
    guard(typeof id==='string' && fits(data,id,slot))
    if(data.items[id]?.role)guard(data.items[id].role===v.role)
    clean.equipped[slot]=id
    worn.add(id)
  }
  const action=data.actions[v.active]
  guard(!action?.zone || v.active===v.target)
  clean.pick=number(v.pick,data.mining.picks.length-1)
  for(const field of ['tools','trials']){
    guard(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]))
    for(const [key,n] of Object.entries(v[field])){
      guard(Object.hasOwn(data.tools,key)&&!(field==='tools'&&key==='mining'))
      clean[field][key]=number(n,field==='tools'?data.tools[key].tiers.length-1:data.tools[key].trials.length-1)
    }
  }
  for(const key in clean.trials)guard((key==='mining'?clean.pick:clean.tools[key])===data.tools[key].tiers.length-2)
  guard(v.food==='ration'||(typeof v.food==='string'&&data.items[v.food]?.heal))
  clean.food=v.food
  guard(v.flasks&&typeof v.flasks==='object'&&!Array.isArray(v.flasks))
  for(const [role,slot] of Object.entries(v.flasks)){
    guard(Object.hasOwn(v.training,role)&&slot)
    const {selected,active,remaining}=slot
    for(const id of [selected,active])guard(id===null||typeof id==='string'&&data.items[id]?.potion)
    guard(number(remaining,data.alchemy.duration)%balance.tick===0&&!!active===!!remaining)
    clean.flasks[role]={selected,active,remaining}
  }
  clean.cookRoll=number(v.cookRoll,4294967295)
  clean.fed=number(v.fed,data.cooking?.duration||0)
  clean.power=number(v.power,5)
  clean.fishRoll=number(v.fishRoll,4294967295)
  clean.mineRoll=number(v.mineRoll,4294967295)
  clean.roll=number(v.roll,4294967295)
  clean.lootRoll=number(v.lootRoll,4294967295)
  guard(Array.isArray(v.finds)&&v.finds.length<=12)
  clean.finds=v.finds.map(id=>{
    guard(typeof id==='string' && Object.hasOwn(data.items,id) && data.items[id].rarity>=3)
    return id
  })
  const stats=fightStats(action?.foe,number(v.xp?.adventuring??0),attributes(clean.equipped,data,clean))
  clean.elapsed=number(v.elapsed,action?.foe?stats.swing-1:(action?workPeriod(action,clean,data):1)-1)
  if(action?.foe){
    const room=number(v.hunt?.room,action.rooms? action.rooms.length-1 : 0)
    clean.hunt=restoreHunt({...v.hunt,injury:restoreInjury(v.hunt.injury,stats.health,v.xp.adventuring)},action.rooms?.[room]||action.foe,stats,encounterSize(action,clean.size,room),technique(data,clean))
    clean.hunt.room=room
  }else if(v.hunt?.injury||v.hunt?.foodClock){
    clean.hunt.injury=restoreInjury(v.hunt.injury,stats.health,v.xp.adventuring)
    clean.hunt.foodClock=number(v.hunt.foodClock,balance.foodDelay)
    clean.hunt.time=number(v.hunt.time,balance.regenPeriod-1)
    guard(clean.hunt.foodClock%balance.tick===0 && clean.hunt.time%balance.tick===0)
  }
  guard(clean.elapsed%balance.tick===0)
  clean.remainder=number(v.remainder,v.active ? balance.tick-1 : 0)
  clean.copper=number(v.copper)
  for(const field of ['xp','items','counts']) {
    guard(v[field] && typeof v[field]==='object' && !Array.isArray(v[field]))
    for(const k of Object.keys(v[field])) {
      guard(Object.hasOwn(clean[field],k))
      clean[field][k]=number(v[field][k])
    }
  }
  guard(v.spentMarks && typeof v.spentMarks==='object' && !Array.isArray(v.spentMarks))
  for(const [id,n] of Object.entries(v.spentMarks)){
    guard(Object.hasOwn(data.dungeons,id))
    clean.spentMarks[id]=number(n,earnedMarks(clean,id))
  }
  for(const id of Object.keys(clean.overflow))guard(!clean.items[id])
  guard(v.quests && typeof v.quests==='object' && !Array.isArray(v.quests))
  for(const [id,start] of Object.entries(v.quests)){
    guard(Object.hasOwn(data.quests||{},id))
    const total=data.quests[id].actions.reduce((sum,key)=>sum+clean.counts[key],0)
    clean.quests[id]=start==='done'?start:number(start,total)
  }
  for(const id of Object.keys(clean.quests)){
    const q=data.quests[id]
    if(q.requires)guard(q.requires.some(key=>clean.quests[key]==='done'))
  }
  if(data.fort)clean.fort=readFort(v.fort,clean,data,guard)
  guard(!action?.fort||clean.fort.paid.includes(action.fort)&&action.rank===(clean.fort.ranks[action.fort]||0)+1)
  guard(Array.isArray(v.seals))
  for(const key of v.seals){
    guard(typeof key==='string'&&Object.hasOwn(data.campaign||{},key)&&!clean.seals.includes(key)&&regionProgress(clean,data,key).complete)
    clean.seals.push(key)
  }
  for(const [id,item] of Object.entries(data.items)){
    if(item.recipe)guard(clean.items[id]<=1)
    if(item.starter)guard(clean.items[id]+(clean.overflow[id]||0)+Number(worn.has(id))<=1)
  }
  for(const [key,skill] of Object.entries(data.skills))if(skill.cap && key!=='adventuring' && key!=='wayfinding')guard(clean.xp[key]<=skillCurve(key)[skill.cap])
  for(const [key,n] of Object.entries(clean.tools))guard(level(clean.xp[key],false,key)>=data.tools[key].tiers[n].level)
  guard(level(clean.xp.mining,false,'mining')>=data.mining.picks[clean.pick].level)
  if(action?.level)guard(level(clean.xp[action.skill],false,action.skill)>=action.level)
  if(clean.target){
    const target=data.actions[clean.target]
    if(target.rooms)guard((!target.story||clean.quests[target.story]==='done')&&!missingClear(clean,target)&&siegeOpen(clean,target)&&clean.active===clean.target && level(clean.xp[target.gate],false,target.gate)>=target.required)
    else guard(level(clean.xp.adventuring,false,'adventuring')>=target.foe.level)
  }
  const opts=v.options
  guard(opts && ['midnight','parchment'].includes(opts.theme) && balance.saveChoices.includes(opts.autosave))
  number(opts.cap,balance.capLimit)
  for(const k of ['compact','virtual','confirmSell']) guard(typeof opts[k]==='boolean')
  for(const k of Object.keys(clean.options)) clean.options[k]=opts[k]
  if(v.found===null)clean.found=recoverLedger(clean,data)
  else {
    guard(v.found&&typeof v.found==='object'&&!Array.isArray(v.found))
    clean.found={}
    for(const [key,value] of Object.entries(v.found)){
      guard(Object.hasOwn(data.items,key)&&value===true)
      clean.found[key]=true
    }
  }
  for(const [id,a] of Object.entries(data.dungeons||{})){
    a.rooms.forEach((f,i)=>{
      if(f.boss&&!f.mini)return
      const k=id+'-'+i
      const n=v.roomKills===null?clean.counts[id]*3:number(v.roomKills?.[k]??0)
      if(n)clean.roomKills[k]=n
    })
  }
  clean.trackSeed=number(v.trackSeed,4294967295)
  guard(Array.isArray(v.secrets)&&v.tracks&&typeof v.tracks==='object'&&!Array.isArray(v.tracks))
  for(const key of v.secrets){
    guard(typeof key==='string'&&Object.hasOwn(data.provinces||{},key)&&!clean.secrets.includes(key))
    clean.secrets.push(key)
  }
  for(const [key,n] of Object.entries(v.tracks)){
    guard(Object.hasOwn(data.provinces||{},key))
    clean.tracks[key]=n===-1?-1:number(n,data.tracking.limit-1)
  }
  if(action?.foe?.rare&&clean.running)guard(clean.tracks[action.zone]===-1)
  readOrganizer(clean,v,data,guard)
  readQuality(clean,v,data,guard)
  guard(v.bindings&&typeof v.bindings==='object'&&!Array.isArray(v.bindings))
  for(const [role,slots] of Object.entries(v.bindings)){
    guard(Object.hasOwn(clean.training,role)&&slots&&typeof slots==='object'&&!Array.isArray(slots))
    clean.bindings[role]={}
    for(const [slot,id] of Object.entries(slots)){
      guard(typeof id==='string'&&Object.hasOwn(data.enchanting.runes,id))
      const target=data.enchanting.runes[id].slot
      guard(slot===(target==='weapon'?(role==='ranger'?'ranged':'main'):target))
      clean.bindings[role][slot]=id
    }
  }
  guard(v.reserves&&typeof v.reserves==='object'&&!Array.isArray(v.reserves))
  const inactive=Object.keys(v.training).filter(role=>role!==v.role)
  guard(Object.keys(v.reserves).length===inactive.length&&Object.keys(clean.loadouts).length===inactive.length)
  for(const role of inactive){
    const hero=v.reserves[role],set=clean.loadouts[role]
    guard(hero&&set&&(hero.size===1||hero.size===3))
    const xp=number(hero.xp)
    const view={...clean,role,job:clean.training[role].selected}
    const {health}=fightStats(null,xp,attributes(set,data,view))
    clean.reserves[role]={xp,size:hero.size,injury:restoreInjury(hero.injury,health,xp),
      foodClock:number(hero.foodClock,balance.foodDelay),fed:number(hero.fed,data.cooking?.duration||0),power:number(hero.power,5)}
    guard(hero.foodClock%balance.tick===0)
    for(const id of Object.values(set)){
      if(!id)continue
      if(data.items[id].starter)guard(!clean.items[id]&&!clean.overflow[id]&&!worn.has(id))
      worn.add(id)
    }
  }
  // Validate ownership first, then move ineligible pieces once, even with full bags.
  function checkOutfit(role,set,hero,xp){
    let changed=false
    for(const [slot,id] of Object.entries(set)){
      if(!gearLock({role,xp:{adventuring:xp}},data,id))continue
      returnGrade(clean,role,slot,id)
      set[slot]=null
      storeItem(clean,data,id,1)
      changed=true
      if(hero===clean.hunt&&action?.foe&&data.items[id].weapon)clean.elapsed=0
    }
    if(!changed)return
    const view={...clean,role,job:clean.training[role]?.selected}
    hero.injury=Math.min(hero.injury,fightStats(null,xp,attributes(set,data,view)).health-1)
  }
  checkOutfit(clean.role,clean.equipped,clean.hunt,clean.xp.adventuring)
  for(const role of inactive)checkOutfit(role,clean.loadouts[role],clean.reserves[role],clean.reserves[role].xp)
  for(const field of ['honours','titles'])guard(v[field]&&typeof v[field]==='object'&&!Array.isArray(v[field]))
  for(const [id,done] of Object.entries(v.honours)){
    guard(done===true&&Object.hasOwn(data.achievements||{},id))
    clean.honours[id]=true
  }
  if(data.legacy)clean.legacy=readLegacy(v.legacy,data)
  if(data.raids)clean.raids=readRaids(v.raids,data)
  guard(!clean.raids.active||(!clean.running&&!clean.scheduled))
  earnTitles(clean,data)
  for(const [role,id] of Object.entries(v.titles)){
    guard(Object.hasOwn(clean.training,role)&&typeof id==='string'&&Object.hasOwn(clean.honours,id))
    clean.titles[role]=id
  }
  return clean
}
// Legacy levels 61–99 contributed 10 health each. Keep historic XP and leave at least 1 HP.
function restoreInjury(value,health,xp){
  const legacy=xp>=skillCurve('adventuring')[61]
  return Math.min(health-1,number(value,health-1+(legacy?390:0)))
}
function restoreHunt(value,foe,stats,size,job){
  guard(value && Array.isArray(value.log) && value.log.length<=6)
  const h=newHunt()
  for(const k of ['time','dealt','taken'])h[k]=number(value[k])
  h.enemyStep=number(value.enemyStep??0,(foe.move?.every||1)-1)
  h.enemyClock=number(value.enemyClock,foe.swing-1)
  h.injury=number(value.injury,stats.health-1)
  h.ache=number(value.ache,h.taken)
  h.bleed=number(value.bleed,foe.type?.bleed&&!h.respawn?undefined:0)
  h.venom=number(value.venom,foe.type?.venom?typeRules.doses:0)
  h.purse=number(value.purse,foe.type?.steal?undefined:0)
  h.shell=number(value.shell,foe.type?.shell&&!value.respawn?2**size-1:0)
  h.plan=value.plan===null?null:number(value.plan,foe.type?2**size-1:0)
  h.wounds=number(value.wounds,foe.health)
  h.respawn=number(value.respawn,balance.respawn+longestRest)
  guard(Array.isArray(value.others) && value.others.length===size-1)
  h.others=value.others.map(n=>number(n,foe.health))
  h.foodClock=number(value.foodClock,balance.foodDelay)
  guard(h.foodClock%balance.tick===0)
  h.cooldown=number(value.cooldown,job?.cooldown||0)
  guard(h.cooldown%balance.tick===0)
  guard((h.wounds===foe.health && h.others.every(n=>n===foe.health))===(h.respawn>0))
  guard(h.enemyClock%balance.tick===0 && h.respawn%balance.tick===0)
  h.log=value.log.map(({at,outgoing,kind,amount,actual,kill,kills,targets,special,variant,extra,charged,trick})=>{
    guard(typeof outgoing==='boolean' && typeof kill==='boolean')
    guard(['Hit','Critical','Miss','Dodge','Block','Parry'].includes(kind))
    guard(typeof special==='boolean' && (!special || (job && outgoing)) && targets>=1)
    guard(variant===undefined||special&&job?.moves&&[1,2].includes(variant))
    if(extra!==undefined)guard(outgoing&&number(extra,amount)>0)
    guard(charged===undefined||charged===true&&!outgoing&&foe.move)
    guard(trick===undefined||trick===true&&!outgoing&&foe.type)
    return {...(trick?{trick:true}:{}),...(charged?{charged:true}:{}),...(extra?{extra}:{}),...(variant?{variant}:{}),kills:number(kills,size),targets:number(targets,size),special,at:number(at,h.time),outgoing,kind,amount:number(amount),actual:number(actual,amount),kill}
  })
  return h
}
function encodeSave(state) {
  const bytes=new TextEncoder().encode(JSON.stringify(state))
  let text=''
  for(const byte of bytes) text+=String.fromCharCode(byte)
  return btoa(text)
}
function decodeSave(code,data) {
  try {
    guard(code.length<2000000)
    const text=atob(code.trim())
    const bytes=Uint8Array.from(text,c=>c.charCodeAt(0))
    return restore(new TextDecoder().decode(bytes),data)
  } catch {
    throw Error('This save code is invalid or from a different version.')
  }
}


// systems/admin.js










function integer(n,min=0,max=balance.xpLimit){
  if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('Use a whole number from '+min+' to '+max+'.')
  return n
}
function entry(table,key){
  if(!Object.hasOwn(table,key))throw Error('Choose a valid entry.')
  return table[key]
}
function grant(s,d,id,n,set=false){
  const item=entry(d.items,id)
  const old=s.items[id]+(s.overflow[id]||0)
  const total=integer(set?n:n+old,0,item.bound||item.recipe?1:balance.xpLimit)
  if(item.starter)throw Error('Starter gear is reserved for its hero.')
  if(total<old&&s.locked.includes(id))throw Error('Unlock this item in Inventory first.')
  if(total>old)storeItem(s,d,id,total-old)
  if(total<old){
    trimGrades(s,id,total)
    if(s.overflow[id]){
      if(total)s.overflow[id]=total
      else delete s.overflow[id]
    }else s.items[id]=total
  }
  return item.name+' · '+total+' in storage'+(s.overflow[id]?' (overflow)':'')
}
function clearFight(s){
  s.active=s.target=s.zone=s.defeat=null
  s.running=s.scheduled=false
  s.elapsed=s.remainder=0
  returnPurse(s)
  s.hunt=newHunt()
}
function setSkill(s,d,key,n){
  const skill=entry(d.skills,key)
  s.xp[key]=skillCurve(key)[integer(n,1,skill.cap||balance.virtualMax)]
  const a=d.actions[s.active]
  if(key==='adventuring'){
    s.hunt.injury=0
    if(s.target&&!a?.rooms&&d.actions[s.target].foe.level>n)s.zone=s.target=null
  }
  if(a?.rooms?key===a.gate&&a.required>n:a?.skill===key&&(a.foe?.level||a.level||1)>n)clearFight(s)
  if(key==='mining'&&d.mining.picks[s.pick].level>n){s.pick=0;delete s.trials.mining}
  if(s.tools[key]&&d.tools[key].tiers[s.tools[key]].level>n){delete s.tools[key];delete s.trials[key]}
  return skill.name+' · Level '+n
}
function setTool(s,d,key,n){
  const tool=entry(d.tools,key),tier=tool.tiers[integer(n,0,tool.tiers.length-1)]
  const a=d.actions[s.active],fraction=a?.skill===key?s.elapsed/workPeriod(a,s,d):0
  if(level(s.xp[key],false,key)<tier.level)setSkill(s,d,key,tier.level)
  if(key==='mining')s.pick=n
  else s.tools[key]=n
  delete s.trials[key]
  if(fraction)s.elapsed=Math.floor(fraction*workPeriod(a,s,d)/balance.tick)*balance.tick
  return tier.name+' '+tool.type+' equipped'
}
function heroEdit(s,d,op,id,n){
  const [role,job]=id.split('.'),hero=entry(d.classes,role)
  if(op==='recruit'){
    if(s.training[role])throw Error('Already recruited.')
    if(d.actions[s.active]?.foe)clearFight(s)
    const wallet=s.copper
    s.copper+=d.training.fee
    if(!createGame(s,d,createBus()).train(role,'learn'))throw Error('Recruitment unavailable.')
    s.copper=wallet
    return hero.name+' recruited and selected'
  }
  const r=entry(s.training,role)
  if(op==='combat'){
    if(role===s.role)return setSkill(s,d,'adventuring',n)
    s.reserves[role].xp=skillCurve('adventuring')[integer(n,1,d.skills.adventuring.cap)]
    s.reserves[role].injury=0
  }else if(op==='class'){
    r.xp=classCurve[integer(n,1,d.training.cap)]
    if((r.trial||r.known.length)&&n<d.training.trialLevel)throw Error('Known paths require class level '+d.training.trialLevel+'.')
    r.rank=d.training.lessons.filter(([lv])=>n>=lv).length
    for(const k of r.known)if(s.builds[k]&&!validBuild(s.builds[k],pointBudget(r.xp)))delete s.builds[k]
    if(role===s.role)s.hunt.cooldown=0
  }else{
    const path=entry(hero.jobs,job)
    if(op==='refund'){
      delete s.builds[job]
      return path.name+' talents refunded'
    }
    r.xp=Math.max(r.xp,classCurve[d.training.trialLevel])
    r.rank=Math.max(r.rank,1)
    if(!r.known.includes(job))r.known.push(job)
    if(r.trial===job){r.trial=null;r.progress=0}
    if(!r.selected){
      r.selected=job
      if(role===s.role){s.job=job;s.hunt.cooldown=0}
    }
    s.mastery[job]=masteryGoal(integer(n,1,100))
    return path.name+' · Mastery '+n
  }
  return hero.name+' · '+op+' level '+n
}
function completeStory(s,d,id){
  const q=entry(d.quests,id)
  if(q.requires&&!q.requires.some(k=>s.quests[k]==='done'))completeStory(s,d,q.requires[0])
  s.quests[id]='done'
}
// Frames match the pictures: ruin, then a building site and a finished level, three times over.
function placeFort(s,d,key,frame){
  const rank=frame>>1,site=frame%2
  if(rank)s.fort.ranks[key]=rank
  else delete s.fort.ranks[key]
  s.fort.paid=s.fort.paid.filter(k=>k!==key)
  if(site)s.fort.paid.push(key)
  for(const [id,a] of Object.entries(d.fort.steps))if(a.fort===key){
    const goal=d.fort.stages[a.rank-1].steps
    s.counts[id]=a.rank<=rank?goal:site&&a.rank===rank+1?Math.floor(goal*.4):0
  }
}
// A building never stands above the hall, so the hall follows it up and pulls it down.
function setFort(s,d,key,frame){
  const b=entry(d.fort.buildings,key)
  integer(frame,0,d.fort.stages.length*2)
  completeStory(s,d,d.fort.quest)
  placeFort(s,d,key,frame)
  if(key==='hall'){
    const hall=fortRank(s,'hall')
    for(const id of Object.keys(d.fort.buildings))if(id!=='hall'&&fortRank(s,id)+s.fort.paid.includes(id)>hall)placeFort(s,d,id,hall*2)
  }else if(Math.ceil(frame/2)>fortRank(s,'hall'))placeFort(s,d,'hall',Math.ceil(frame/2)*2)
  stopFort(s,d)
  if(frame%2){
    const rank=(frame>>1)+1,a=d.actions['fort_'+key+rank],low=a.level&&level(s.xp[a.skill],false,a.skill)<a.level
    if(low)setSkill(s,d,a.skill,a.level)
    createGame(s,d,createBus()).choose('fort_'+key+rank)
    return b.name+' · Building level '+rank+(low?' · '+d.skills[a.skill].name+' raised to '+a.level:'')
  }
  return b.name+(frame?' · Level '+frame/2:' · Ruin')
}
// Work or a battle that the new fort no longer allows ends here.
function stopFort(s,d){
  const a=d.actions[s.active],target=d.actions[s.target]
  if(a?.fort&&!fortSteps(s,d,a)||a&&!siegeOpen(s,a)||target&&!siegeOpen(s,target))clearFight(s)
}
// Try on any piece the current hero can use, adding one copy if none is spare.
function wear(s,d,id){
  const item=entry(d.items,id),slot=Object.keys(d.slots).find(k=>fits(d,id,k))
  if(!slot)throw Error('This item cannot be worn.')
  if(s.equipped[slot]===id)throw Error(item.name+' is already worn.')
  if(item.starter&&!s.items[id])throw Error('Starter gear is reserved for its hero.')
  let note=''
  if(level(s.xp.adventuring,false,'adventuring')<item.requiredCombat){
    setSkill(s,d,'adventuring',item.requiredCombat)
    note=' · Combat raised to '+item.requiredCombat
  }
  if(!s.items[id]){
    if(s.overflow[id]){
      if(!--s.overflow[id])delete s.overflow[id]
    }
    s.items[id]=1
  }
  if(!swapGear(s,d,slot,id))throw Error('Requires '+(d.classes[item.weaponRole||item.role]?.name||'another hero')+'.')
  return item.name+' equipped'+note
}
function wearSet(s,d,name){
  const pieces=Object.entries(d.items).filter(([,t])=>t.set===name&&t.role===s.role&&t.slot)
  if(!pieces.length)throw Error('Choose a set for the current hero.')
  for(const [id,t] of pieces)if(s.equipped[t.slot]!==id)wear(s,d,id)
  return name+' equipped · '+pieces.length+' pieces'
}
function applyAdmin(s,d,op,id,n){
  switch(op){
    case 'give':return grant(s,d,id,integer(n,1))
    case 'set':return grant(s,d,id,integer(n),true)
    case 'wallet':s.copper=integer(n);return 'Wallet updated'
    case 'gold':s.copper=integer(s.copper+integer(n,1)*balance.gold);return 'Added '+n+' gold'
    case 'bags':
      s.bagTier=d.bags.tiers.length
      s.bagBase=Object.keys(d.items).length
      for(const k in s.overflow)collectStack(s,d,k)
      return 'All bags and a slot for every item'
    case 'heal':
      s.hunt.injury=s.hunt.foodClock=0
      for(const r of Object.values(s.reserves))r.injury=r.foodClock=0
      s.defeat=null
      return 'Roster fully healed'
    case 'skill':return setSkill(s,d,id,n)
    case 'tool':return setTool(s,d,id,n)
    case 'maxTools':
      for(const k in d.tools)setTool(s,d,k,d.tools[k].tiers.length-1)
      return 'All legendary tools equipped'
    case 'recruit':case 'class':case 'combat':case 'mastery':case 'refund':return heroEdit(s,d,op,id,n)
    case 'materials':{
      const a=entry(d.actions,id)
      if(!a.inputs)throw Error('Choose a recipe.')
      for(const [k,v] of Object.entries(a.inputs))grant(s,d,k,v*integer(n,1,999999))
      if(a.plan&&!s.items[a.plan]&&!s.overflow[a.plan])grant(s,d,a.plan,1)
      return 'Supplies for '+n+' × '+a.label+' · Check overflow if bags are full'
    }
    case 'wearSet':return wearSet(s,d,id)
    case 'wear':return wear(s,d,id)
    case 'fort':return setFort(s,d,id,n)
    case 'fortAll':
      integer(n,0,d.fort.stages.length)
      setFort(s,d,'hall',n*2)
      for(const key of Object.keys(d.fort.buildings))setFort(s,d,key,n*2)
      return n?'Every building at level '+n:'Larkhold is a ruin again'
    case 'fortFire':
      if(integer(n,0,1)){
        completeStory(s,d,'fort4')
        setFort(s,d,'tower',6)
        return 'The tower burns again'
      }
      delete s.quests.fort4
      return 'The tower is dark. Its last quest is open again'
    case 'quest':completeStory(s,d,id);return 'Story and prerequisites completed without rewards'
    case 'rare':entry(d.provinces,id);s.tracks[id]=-1;return 'Rare encounter revealed'
    case 'region':{
      const p=entry(d.provinces,id)
      for(const k of [...p.steps,...d.campaign[id].steps])completeStory(s,d,k)
      for(const g of regionProgress(s,d,id).goals)s.counts[g.id]=Math.max(s.counts[g.id],g.goal)
      s.counts[p.gather]=Math.max(s.counts[p.gather],60)
      s.counts[p.rareId]=Math.max(s.counts[p.rareId],3)
      if(!s.secrets.includes(id))s.secrets.push(id)
      if(!s.seals.includes(id))s.seals.push(id)
      return d.zones[id].name+' · Story, standing, discovery and seal updated'
    }
    case 'count':
      entry(d.actions,id)
      s.counts[id]=integer(n)
      return 'Lifetime count set to '+n
    case 'marks':
      entry(d.dungeons,id)
      s.counts[id]+=integer(n,1)
      return 'Added '+n+' clears and '+n*(d.dungeons[id].heroic?2:1)+' marks'
    case 'time':{
      if(!s.running)throw Error('Start an activity first.')
      let xp=0,count=0
      createGame(s,d,createBus()).advance(integer(n,1,720)*60000,r=>{if(r){xp+=r.xp;count+=r.count}})
      return (s.defeat?'Defeated':s.running?'Advanced '+n+' min':'Activity stopped')+' · '+count+' completions · +'+xp+' XP'
    }
    default:throw Error('Unknown edit.')
  }
}
// No edits reach the active game until both schema validation and storage succeed.
function adminDraft(state,d,op,id,n){
  const s=restore(JSON.stringify(state),d)
  const message=applyAdmin(s,d,op,id,n)
  const a=d.actions[s.active]
  if(a?.inputs&&!craftLimit(s,a))s.running=false
  return {next:restore(JSON.stringify(s),d),message}
}


// ui/organizer.js






const tabText=name=>name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let tabIndex=-1,offer,queueSkill='mining',queueChoice
function clearTools(){
  tabIndex=-1
  offer=null
  queueChoice=null
}
function inTab(s,id){
  return tabIndex===-1||s.tabs[tabIndex]?.items.includes(id)
}
function bankStrip(s){
  const button=(i,name)=>`<button data-bank="${i}" aria-pressed="${tabIndex===i}">${name}</button>`
  return button(-1,'All items')+s.tabs.map((t,i)=>button(i,tabText(t.name))).join('')+
    (s.tabs.length<12?'<button data-tab-edit="-1">+ New tab</button>':'')+
    (tabIndex>=0?'<button data-tab-edit="'+tabIndex+'">Edit tab</button>':'')
}
function bankItem(s,id){
  const locked=s.locked.includes(id)
  const current=s.tabs.findIndex(t=>t.items.includes(id))
  return `<div class="bankItem"><button data-lock="${id}" aria-pressed="${locked}">${icon('lock',16)} ${locked?'Unlock item':'Lock item'}</button>
    <button data-file-item="${id}">${current<0?'Move to tab':tabText(s.tabs[current].name)+' · Move'}</button></div>
    ${protectedItem(s,id)?'<small>Protected from sale · '+(locked?'Locked':'Class loadout')+'</small>':''}`
}
function tabEditor(s,i,filing=''){
  modal(i<0?'Create bank tab':'Edit bank tab',`<p>Tabs organize the same inventory. New copies follow the item.</p>
    <input id="tabTitle" placeholder="Tab name" aria-label="Tab name" maxlength="24" value="${i<0?'':tabText(s.tabs[i].name)}">
    <div class="buttons"><button data-tab-save="${i}" data-filing="${filing}" class="primary">Save tab</button>
    ${i<0?'':'<button data-drop-tab="'+i+'">Remove tab · Keep items</button>'}</div><p id="tabError"></p>`)
  el('tabTitle').focus()
}
function bulkMenu(s,d,tier=1,kind='gear'){
  offer=saleOffer(s,d,tier,kind)
  const tabs=(list,action,current)=>list.map(([id,label])=>`<button data-${action}="${id}" aria-pressed="${id===current}">${label}</button>`).join('')
  modal('Sell by rarity',`<div class="folioTabs">${tabs([['gear','Equipment'],['goods','Materials & food'],['all','Both']],'sell-kind',kind)}</div>
    <div class="folioTabs">${tabs(d.rarities.map((r,i)=>[i,r]),'sell-tier',tier)}</div>
    <p>Only ${d.rarities[tier]} items in your bag. Excludes locked, equipped, bound, starter and saved loadout items. Materials may be needed for your queue.</p>
    <div class="saleRows">${offer.rows.map(({id,n,price})=>`<div class="between tier${tier}"><span>${icon(d.items[id].icon,24)} ${d.items[id].name} × ${fmt(n,false)}</span>${coins(price*n,false)}</div>`).join('')||'<p>No eligible items.</p>'}</div>
    <div class="between"><b>${offer.rows.length} stacks</b>${coins(offer.total,false,true)}</div>
    <div class="buttons"><button data-close>Cancel</button><button class="danger" data-sell-now="yes" ${offer.total?'':'disabled'}>Confirm sale</button></div>`)
}
function wardrobe(s,d){
  modal('Class loadouts',`<p>Each hero keeps their equipment. To share a piece, unequip it first or return the entire inactive outfit to your bag.</p>
    ${Object.entries(d.classes).map(([id,c])=>{
      const active=id===s.role,set=active?s.equipped:s.loadouts[id]
      return `<section class="awayStep"><b>${c.name} · ${active?'Current':set?'Saved':'No outfit yet'}</b>
      <div class="folioTabs">${set?Object.values(set).filter(Boolean).map(k=>'<span class="tile" title="'+d.items[k].name+'">'+icon(d.items[k].icon,30)+'</span>').join(''):''}</div>
      ${set&&!active&&Object.values(set).some(Boolean)?'<button data-forget-outfit="'+id+'">Return gear to bag</button>':''}</section>`
    }).join('')}<small>Saved outfits protect their items from sale. Extra gear goes to overflow if your bag is full.</small>`)
}
function blockReason(s,d,id){
  const a=d.actions[id]
  if(a.foe&&!s.role)return 'Choose a class'
  if(a.story&&s.quests[a.story]!=='done')return 'Finish '+d.quests[a.story].title
  if(!siegeOpen(s,a))return 'Build Watchtower '+a.siege
  if(missingClear(s,a))return 'Clear '+d.dungeons[missingClear(s,a)].name
  if(a.foe?.rare&&s.tracks[a.zone]!==-1)return 'Find rare tracks'
  if(a.province&&standing(s,d,a.province).rank<2)return 'Requires Trusted standing'
  const skill=a.gate||a.skill,required=a.required||a.foe?.level||a.level||1
  if(level(s.xp[skill],false,skill)<required)return d.skills[skill].name+' Lv. '+required+' required'
  if(a.inputs&&!craftLimit(s,a)){
    const missing=Object.entries(a.inputs).filter(([id,n])=>s.items[id]<n)
    return missing.length?'Need '+missing.map(([id,n])=>(n-s.items[id])+' × '+d.items[id].name).join(', '):'Recipe locked'
  }
  return ''
}
function queueWindow(s,d,refresh=false){
  const options=Object.entries(d.actions).filter(([,a])=>a.skill===queueSkill)
  if(!options.some(([k])=>k===queueChoice))queueChoice=options[0][0]
  const order=s.queue[0],running=s.scheduled&&s.running
  const rows=s.queue.map(({id,left},i)=>{
    const a=d.actions[id],reason=i?'':blockReason(s,d,id)
    const inputs=Object.entries(a.inputs||{}).map(([k,n])=>fmt(n*(1+paidCrafts(s,a,id,left-1)),false)+' × '+d.items[k].name).join(' · ')
    return `<div class="orderRow"><span>${i+1}</span><div><b>${a.name}</b><small>${fmt(left,false)} ${a.rooms?'clears':a.foe?'kills':'actions'} left${!i&&running?' · Running':''}</small>
      ${inputs?'<small>'+inputs+'</small>':''}${reason?'<small class="minus">'+reason+'</small>':''}</div>
      ${i&&(!running||i>1)?'<button data-earlier="'+i+'" aria-label="Move earlier">↑</button>':''}
      ${i||!running?'<button data-unqueue="'+i+'" aria-label="Remove step">×</button>':''}</div>`
  }).join('')
  const controls=order?`<button class="primary" data-run-orders="yes">${running?'Pause queue':s.running?'Switch to queue':'Start queue'}</button>`:''
  if(refresh){
    el('orderList').innerHTML=rows||'<p>Queue complete.</p>'
    el('orderControls').innerHTML=controls
    return
  }
  modal('Action queue',`<p>Steps run in order, even offline. Count actions, kills or dungeon clears. A pack hit can defeat extra enemies. Requirements are checked when each step starts. Missing supplies or defeat stops the queue.</p>
    <div class="queueForm"><select id="queueSkill" aria-label="Skill">${Object.entries(d.skills).map(([k,v])=>'<option value="'+k+'" '+(queueSkill===k?'selected':'')+'>'+v.name+'</option>').join('')}</select>
    <select id="queueAction" aria-label="Activity">${options.map(([k,a])=>'<option value="'+k+'" '+(queueChoice===k?'selected':'')+'>'+a.name+'</option>').join('')}</select>
    <label for="queueCount">Count</label><input type="number" id="queueCount" aria-label="Action count" min="1" max="999999" step="1" value="1">
    <button data-enqueue="yes" ${s.queue.length>=30?'disabled':''}>+ Add</button></div><small id="queueError"></small>
    <div class="orderList" id="orderList">${rows||'<p>No steps yet. Add a gathering action, then a recipe.</p>'}</div>
    <div class="buttons"><span id="orderControls">${controls}</span>
    <button data-close>Close</button></div>`)
}
function updateOrders(s,d){
  if(el('dialog').open&&el('dialog').querySelector?.('#orderList'))queueWindow(s,d,true)
}
function orderSelect(field,s,d){
  if(field.id==='queueSkill'){queueSkill=field.value;queueWindow(s,d)}
  if(field.id==='queueAction')queueChoice=field.value
}
function toolClick(b,s,d,game,commit){
  const x=b.dataset
  const close=()=>el('dialog').close()
  const changed=()=>{commit();return true}
  if(x.runFor){
    // Put the counted step first. Anything already queued continues after it.
    const id=x.runFor,left=Number(x.times)
    if(!validOrder(d,id,left)||s.queue.length>=30){toast('Queue full · 30 steps maximum');return true}
    const reason=blockReason(s,d,id)
    if(reason){toast(reason);return true}
    s.queue.unshift({id,left})
    if(game.runQueue())toast(d.actions[id].name+' ×'+fmt(left,false)+(s.queue.length>1?' · Then the queue':' · Then stop'))
    else{s.queue.shift();toast('Check your materials and skill level.')}
    commit()
  }else if(x.planBatch||x.appendBatch){
    batchPreview(s,d,x.planBatch||x.appendBatch,Number(x.amount||1),!!x.appendBatch,commit)
  }else if(x.orders){
    if(s.active){queueSkill=d.actions[s.active].skill;queueChoice=s.active}
    queueWindow(s,d)
  }else if(x.enqueue||x.earlier||x.unqueue||x.runOrders){
    const i=Number(x.earlier||x.unqueue)
    if(x.enqueue){
      const id=el('queueAction').value,left=Number(el('queueCount').value)
      if(!validOrder(d,id,left)||s.queue.length>=30){
        el('queueError').textContent='Enter 1–999,999 whole actions. Maximum 30 steps.'
        return true
      }
      s.queue.push({id,left})
    }else if(x.runOrders){
      if(s.scheduled&&s.running)game.pause()
      else if(game.runQueue()){close();toast('Queue started');return true}
      else {el('queueError').textContent=blockReason(s,d,s.queue[0].id)||'Check current requirements.';return true}
    }else if(s.queue[i]&&(!(s.scheduled&&s.running)||i>(x.earlier?1:0))){
      if(!i||x.earlier&&i===1)s.scheduled=false
      if(x.earlier)s.queue.splice(i-1,0,s.queue.splice(i,1)[0])
      else s.queue.splice(i,1)
    }
    commit();queueWindow(s,d)
  }else if(x.wardrobe)wardrobe(s,d)
  else if(x.forgetOutfit){
    returnGear(s,d,x.forgetOutfit);commit();wardrobe(s,d)
  }else if(x.bulk)bulkMenu(s,d)
  else if(x.sellTier||x.sellKind)bulkMenu(s,d,Number(x.sellTier??offer.rarity),x.sellKind||offer.kind)
  else if(x.sellNow){
    close()
    toast(game.bulk(offer)?'Sold '+offer.rows.length+' stacks':'Inventory changed. Review the sale again.')
    offer=null
  }else if(x.bank){tabIndex=Number(x.bank);return changed()}
  else if(x.tabEdit)tabEditor(s,Number(x.tabEdit),x.filing)
  else if(x.tabSave){
    const name=el('tabTitle').value.trim().slice(0,24),i=Number(x.tabSave)
    if(!name||s.tabs.some((t,k)=>k!==i&&t.name.toLowerCase()===name.toLowerCase())){
      el('tabError').textContent='Choose a unique, non-empty name.'
      return true
    }
    if(i===-1){
      if(x.filing)for(const t of s.tabs)t.items=t.items.filter(k=>k!==x.filing)
      s.tabs.push({name,items:x.filing?[x.filing]:[]})
    }
    else s.tabs[i].name=name
    close();return changed()
  }else if(x.dropTab){
    s.tabs.splice(Number(x.dropTab),1);tabIndex=-1;close();return changed()
  }else if(x.fileItem){
    const id=x.fileItem
    modal('Move '+d.items[id].name,`<div class="folioTabs">${s.tabs.map((t,i)=>'<button data-move="'+id+'" data-to="'+i+'">'+tabText(t.name)+'</button>').join('')}
      <button data-move="${id}" data-to="-1">Unfiled</button>${s.tabs.length<12?'<button data-tab-edit="-1" data-filing="'+id+'">+ New tab</button>':''}</div>`)
  }else if(x.move){
    for(const t of s.tabs)t.items=t.items.filter(k=>k!==x.move)
    s.tabs[Number(x.to)]?.items.push(x.move)
    close();return changed()
  }else if(x.lock){
    s.locked=s.locked.includes(x.lock)?s.locked.filter(id=>id!==x.lock):[...s.locked,x.lock]
    return changed()
  }else return false
  return true
}

function batchPreview(s,d,id,n,append,commit){
  const plan=planBatch(s,d,id,n)
  if(!plan)return
  const {steps,missing}=plan
  const issues=Object.entries(missing).map(([k,count])=>{
    const hint=d.mining.finds[k]?'Mining':k==='riverPearl'?'Fishing':Object.values(d.actions).find(a=>a.foe&&a.items[k])?.foe.name
    return 'Need '+count+' × '+d.items[k].name+(hint?' · '+hint:'')
  })
  for(const step of steps){
    const a=d.actions[step.id]
    if(!validOrder(d,step.id,step.left))issues.push('Choose a smaller batch.')
    if(level(s.xp[a.skill],false,a.skill)<a.level)issues.push(d.skills[a.skill].name+' '+a.level+' required')
    if(a.plan&&!s.items[a.plan])issues.push('Need '+d.items[a.plan].name)
    if(a.quest&&s.quests[a.quest]!=='done')issues.push(a.source)
    if(a.province&&standing(s,d,a.province).rank<2)issues.push('Trusted standing required')
  }
  if(steps.length+s.queue.length>30)issues.push('Queue full · 30 steps maximum')
  if(append&&!issues.length){
    s.queue.push(...steps)
    queueSkill=d.actions[id].skill
    queueChoice=id
    commit()
    return queueWindow(s,d)
  }
  const total=steps.reduce((ms,{id,left})=>{
    const a=d.actions[id]
    return ms+left*(workPeriod(a,s,d))
  },0)
  const choices=[1,5,10,50,100].map(count=>`<button data-plan-batch="${id}" data-amount="${count}" aria-pressed="${n===count}">×${count}</button>`).join('')
  const rows=steps.map(({id,left},i)=>{
    const a=d.actions[id]
    return `<div class="orderRow"><span>${i+1}</span><div><b>${a.name}</b><small>${d.skills[a.skill].name}</small></div><b>×${left}</b></div>`
  }).join('')
  modal('Plan batch',`<p>${d.actions[id].name} · Choose how many actions to queue.</p>
    <div class="folioTabs">${choices}</div><div class="orderList">${rows}</div>
    <b>Estimated time · ${timeText(Math.ceil(total/1000)*1000)}</b>
    <p>Uses your current bag. Bonus yields are extra. Leave room for intermediate materials.${s.queue.length?' Earlier queue steps may change your supplies.':''}</p>
    ${[...new Set(issues)].map(issue=>'<p class="minus">'+issue+'</p>').join('')}
    <button class="primary wide" data-append-batch="${id}" data-amount="${n}" ${issues.length?'disabled':''}>Add ${steps.length} ${steps.length===1?'step':'steps'} to queue</button>`)
}


// ui/pace.js





// Retain the last five active minutes per activity, excluding pauses and catch-up.
// Long waits read better without the seconds.
function coarseTime(ms){
  const hours=Math.floor(ms/3600000)
  if(hours>=24)return Math.floor(hours/24)+'d'+(hours%24?' '+hours%24+'h':'')
  return hours?timeText(ms-ms%60000):timeText(ms)
}
function paceTracker(){
  const samples=new Map(),session=new Map()
  function scoped(id,skill,role){
    return skill==='adventuring'?role+'/'+id:id
  }
  function record({id,ms,xp},d,role){
    const skillId=d.actions[id].skill,key=scoped(skillId,skillId,role)
    id=scoped(id,skillId,role)
    if(!session.has(key))session.set(key,{time:0,total:0})
    const skill=session.get(key)
    skill.time+=ms
    skill.total+=xp
    if(!samples.has(id))samples.set(id,{time:0,total:0,events:[]})
    const t=samples.get(id)
    t.time+=ms
    t.total+=xp
    if(xp)t.events.push({time:t.time,xp})
    while(t.events.length&&t.events[0].time<=t.time-300000)t.total-=t.events.shift().xp
  }
  function draw(s,d){
    const a=d.actions[s.active],node=el('livePace')
    node.hidden=!a||!s.running
    if(node.hidden)return
    const key=a.skill,xp=s.xp[key],{rank,goal}=xpProgress(xp,s.options.virtual,key)
    const cap=!goal||rank>=d.skills[key].cap
    const t=samples.get(scoped(s.active,key,s.role)),points=a.foe?combatGain(a,xp,1,fortPerk(s,'barracks')):d.tools[key]&&!a.fort?workXP(a,professionRank(s,d,key).current):rewards(a).xp
    const ms=a.foe?killPeriod(a,s.xp[key],attributes(s.equipped,d,s),s.size):workPeriod(a,s,d)
    const live=t?.total>0&&t.time>0
    const rate=cap?0:live?t.total*3600000/Math.min(300000,t.time):points*3600000/ms
    const need=Math.ceil((goal-xp)/points)
    const eta=a.foe?(goal-xp)*3600000/rate:ms*need-s.elapsed-s.remainder
    const short=a.inputs&&craftLimit(s,a)<need||a.fort&&fortSteps(s,d,a)<need||a.foe?.rare&&need>1||s.scheduled&&s.queue[0].left<need
    const label=cap?'Max level':'Lv. '+(rank+1)+' in '+coarseTime(Math.max(1000,Math.ceil(eta/1000)*1000))+(short?' *':'')
    node.innerHTML='<b>'+(live||cap?'':'~')+fmt(Math.round(rate),s.options.compact)+' XP/h</b><small>'+label+'</small>'
    node.title=d.skills[key].name+' · '+(live?'Measured over '+timeText(Math.min(300000,t.time))+' of active play':'Projected until first reward')+' · '+fmt(Math.round(rate),false)+' XP/h · '+(short?'* Requires more actions or supplies at this pace':label)
  }
  function report(s,d){
    const rows=Object.entries(d.skills).map(([key,skill])=>{
      const t=session.get(scoped(key,key,s.role)),xp=s.xp[key],{rank,goal}=xpProgress(xp,s.options.virtual,key)
      const rate=t?.time?t.total*3600000/t.time:0
      const next=!goal||rank>=skill.cap?'Max level':rate?'Lv. '+(rank+1)+' in '+coarseTime(Math.ceil((goal-xp)*3600/rate)*1000):'Waiting for XP'
      return `<div class="awayStep"><div class="between"><b>${icon(skill.icon,21)} ${skill.name} · ${rank}</b><b>${fmt(Math.round(rate),false)} XP/h</b></div>
        <small>+${fmt(t?.total||0,false)} XP · ${timeText(t?.time||0)} active · ${next}</small></div>`
    }).join('')
    modal('Session rates','<p>Combat rates follow the active hero. Profession and Adventuring rates are shared. Pauses and offline time are excluded.</p>'+rows+'<p>The activity bar uses the last five active minutes of that action. ~ marks an estimate. * means the current supplies or step may run out before the next level.</p>')
  }
  return {record,draw,report,reset:()=>{samples.clear();session.clear()}}
}


// ui/achievements.js



function honourTabs(view){
  return `<div class="folioTabs honourTabs">
    <button data-folio="awards" aria-pressed="${view==='awards'}">Achievements</button>
    <button data-folio="titles" aria-pressed="${view==='titles'}">Titles</button>
    <button data-folio="log" aria-pressed="${view==='log'}">Records</button>
  </div>`
}
function honourBook(s,d,view,group='all',missing=false){
  const titles=view==='titles',hero=d.classes[s.role]?.name,current=heroTitle(s,d)
  const all=Object.entries(d.achievements),values=milestones(s,d)
  const earned=all.filter(([key])=>s.honours[key])
  const groups=['all',...new Set(all.map(([,a])=>a.group))]
  const filters=groups.map(k=>`<button data-folio="awards" data-group="${k}" data-missing="${+missing}" aria-pressed="${group===k}">${k==='all'?'All':k}</button>`).join('')
  const score=([key,a])=>s.honours[key]?-1:values[a.metric]/a.goal
  const rows=titles?earned.sort((a,b)=>a[1].title.localeCompare(b[1].title)):
    all.filter(([key,a])=>(group==='all'||group===a.group)&&(!missing||!s.honours[key])).sort((a,b)=>score(b)-score(a))
  const cards=rows.map(([key,a])=>{
    const worn=s.titles[s.role]===key,done=s.honours[key]
    const n=done?a.goal:Math.min(a.goal,values[a.metric])
    return `<article class="honourRow ${done?'won':''} ${worn?'wearing':''}">
      <div class="honourIcon">${icon(a.icon,32)}</div>
      <div><b>${titles?a.title:a.name}</b><small>${titles?a.name+' · ':''}${a.objective}</small>
      ${titles?'':`<div class="honourTrack"><i style="width:${100*n/a.goal}%"></i></div><span class="titleInk">${a.title}</span>`}</div>
      ${done&&hero?`<button data-wear-title="${worn?'':key}" data-view="${view}" data-group="${group}" aria-label="${worn?'Remove':'Equip'} ${a.title}">${worn?'Remove':'Equip'}</button>`:
        `<strong>${done?'Earned':fmt(n,false)+' / '+fmt(a.goal,false)}</strong>`}</article>`
  }).join('')
  const blank=titles?'Complete an achievement to unlock your first title.':'All achievements in this group are complete.'
  modal('Achievements &amp; Titles',honourTabs(view)+`
    <div class="honourBanner">${icon('ui-trophy',44)}<div><small>${hero||'Select a hero to wear a title'}</small>
    <b>${current||'No title equipped'}</b></div><strong>${earned.length} / ${all.length}<small>Earned</small></strong></div>
    ${titles?'<p>Titles are cosmetic. All heroes on this save share unlocks and each can wear one title.</p>':
    `<div class="folioTabs">${filters}</div><div class="between"><small>${rows.length} achievements · Closest first</small><button data-folio="awards" data-group="${group}" data-missing="${+!missing}" aria-pressed="${missing}">${missing?'Show all':'Hide earned'}</button></div>`}
    <div class="honourList" data-view="${view}" data-group="${group}" data-missing="${+missing}">${cards||'<p>'+blank+'</p>'}</div>`)
}


// ui/collections.js








const folios={log:'Completion log',beasts:'Bestiary',items:'Items',quests:'Quests',seals:'Seals',secrets:'Discoveries',pets:'Companions'}
function recordBar(name,rows,key){
  const n=rows.filter(r=>r.done).length
  const tag=key?'button':'div'
  return `<${tag} class="recordBar" ${key?'data-folio="'+key+'"':''}>
    <span>${name}</span><b>${n} / ${rows.length}</b>
    <i><em style="width:${100*n/rows.length}%"></em></i></${tag}>`
}
function recordLine(src,name,detail,status,done,attrs='',style=''){
  const tag=attrs?'button':'div'
  return `<${tag} class="recordLine ${done?'logged':'undiscovered'}" ${attrs}>
    ${icon(src,36)}<span><b class="${style}">${name}</b><small>${detail}</small></span><strong>${status}</strong></${tag}>`
}
function collectionBook(s,d,tab='log',missing=false,group='all',pageNo=0){
  if(tab==='awards'||tab==='titles')return honourBook(s,d,tab,group,missing)
  const lists=fieldRecords(s,d),all=Object.values(lists).flat()
  const link=(title,key,active,filter=false,category='all',num=0)=>
    `<button data-folio="${key}" data-missing="${+filter}" data-group="${category}" data-num="${num}" aria-pressed="${active}">${title}</button>`
  const tabs=Object.entries(folios).map(([k,title])=>link(title,k,k===tab)).join('')
  let content=''
  if(tab==='log'){
    const pct=Math.floor(1000*all.filter(x=>x.done).length/all.length)/10
    content=recordBar('Aelvar · '+pct+'%',all)+Object.entries(lists).map(([k,rows])=>recordBar(folios[k]+' ›',rows,k)).join('')+
      '<p>Defeat each enemy, collect each item, finish quests and claim region seals. Each discovery counts once, even after selling or using an item.</p><small>Earlier saves use recorded kills, completed runs, guaranteed rewards, recent finds and owned items. Recollect any missing finds.</small>'
  }else{
    const rows=lists[tab]
    content=recordBar(folios[tab],rows)+'<div class="folioTabs">'+link('All',tab,!missing,false,group)+link('Missing',tab,missing,true,group)+'</div>'
    const category=r=>r.item?.slot?'gear':r.item?.heal?'food':'goods'
    if(tab==='pets')content+='<button class="wide" data-page="hall" data-wing="pets">View odds &amp; choose companion</button>'
    if(tab==='items')content+='<div class="folioTabs">'+Object.entries({all:'Everything',gear:'Equipment',food:'Food',goods:'Other'}).map(([key,title])=>link(title,tab,key===group,missing,key)).join('')+'</div>'
    const filtered=rows.filter(r=>(!missing||!r.done)&&(group==='all'||category(r)===group))
    if(!filtered.length)content+='<p>Nothing missing here.</p>'
    if(tab==='items'){
      filtered.sort((a,b)=>a.item.name.localeCompare(b.item.name))
      const last=Math.max(0,Math.ceil(filtered.length/16)-1),num=Math.min(pageNo,last)
      const pager=last?`<div class="between">${num?link('‹ Prev',tab,false,missing,group,num-1):'<span></span>'}<small>Page ${num+1} of ${last+1}</small>${num<last?link('Next ›',tab,false,missing,group,num+1):'<span></span>'}</div>`:''
      content+=pager+filtered.slice(num*16,num*16+16).map(({item,from,done})=>recordLine(item.icon,item.name,from,done?'Found':'Missing',done,'','tier'+(item.rarity??1))).join('')+pager
    }else if(tab==='beasts'){
      let area=''
      for(const {id,f,kills,group:zone,done,expedition} of filtered){
        if(area!==zone){area=zone;content+='<h3>'+area+'</h3>'}
        const stats='Lv. '+f.level+(f.boss?' · Boss':f.rare?' · Rare':'')+' · '+f.health+' HP · '+f.min+'–'+f.max+' damage'
        if(expedition){
          content+='<button class="recordLine '+(done?'logged':'undiscovered')+'" data-expedition="'+id+'">'+raidPortrait(f.art)+'<span><b>'+f.name+'</b><small>'+stats+' · '+f.move.element+' ›</small></span><strong>'+fmt(kills,false)+' clears</strong></button>'
          continue
        }
        content+=recordLine(f.art+'.png',f.name,stats+(f.loot?' · Loot ›':' · '+f.title),fmt(kills,false)+(kills===1?' kill':' kills'),done,f.loot?'data-loot="'+id+'" data-codex="beasts'+(+missing)+'"':'')
      }
    }else content+=filtered.map(r=>recordLine(r.icon,r.name,r.detail,r.done?'Complete':'Missing',r.done)).join('')
  }
  modal('Achievements &amp; Titles',honourTabs('log')+'<div class="folioTabs">'+tabs+'</div><section class="fieldBook">'+content+'</section>')
}

function outfitPreview(s,d,mode){
  const next=bestOutfit(s,d,mode),before=armoryStatsView(s,d),after=armoryStatsView(reachableGear(s,d),d,next)
  const grades=gradePlan(reachableGear(s,d),next,true).worn
  const changes=Object.keys(next).filter(k=>s.equipped[k]!==next[k]||wornGrade(s,k)!==(grades[k]||0))
  const tabs=Object.entries({balanced:'Balanced',damage:'Damage',survival:'Survival'}).map(([id,label])=>
    `<button data-best="${id}" aria-pressed="${id===mode}">${label}</button>`).join('')
  const rows=changes.map(k=>{
    const item=d.items[next[k]]
    return recordLine(item.icon,item.name+(grades[k]?' · '+grades[k]+'%':''),'Replaces '+(d.items[s.equipped[k]]?.name||'empty slot'),d.slots[k],true,'','tier'+item.rarity)
  }).join('')
  modal('Equip Best',`<div class="folioTabs">${tabs}</div>
    <p>${mode==='balanced'?'Balances estimated damage and effective health.':mode==='damage'?'Prioritizes estimated single-target damage.':'Prioritizes effective health against physical damage.'} Uses equipped gear, inventory and overflow, including set bonuses.</p>
    <div class="between"><span>Estimated DPS</span><b>${before.stats.dps.toFixed(2)} → ${after.stats.dps.toFixed(2)}</b></div>
    <div class="between"><span>Effective HP</span><b>${before.ehp} → ${after.ehp}</b></div>
    <section class="fieldBook">${rows||'<p>No upgrades found for this preference.</p>'}</section>
    <div class="buttons"><button data-close>Close</button>${changes.length?'<button class="primary" data-apply-best="'+mode+'">Equip '+changes.length+' pieces</button>':''}</div>`)
  el('dialog').scrollTop=0
  return next
}


// ui/hall.js





function contractRow(s,d,id){
  const item=d.items[id],have=s.items[id]
  const {tier,amount,pay,rep,serial,issue}=guildOrder(s,d,id)
  return `<article class="hallRow">
    <div class="hallItem">${icon(item.icon,40)}<div><small>${tier} · Lv. ${d.actions[id].level}</small>
    <b>${amount} × ${item.name}</b><small>${fmt(have,false)} in bag</small></div></div>
    <div class="hallPayout"><strong>+${rep} rep</strong> ${coins(pay,false)}</div>
    <div class="hallOps"><button data-resource="${id}">Source</button>
    ${have<amount?`<button data-plan-batch="${id}" data-amount="${amount-have}">Plan ${amount-have}</button>`:''}
    <button class="primary" aria-label="Deliver ${amount} × ${item.name}${issue?' · '+issue:''}" data-deliver="${id}" data-serial="${serial}" ${issue?'disabled':''}>${issue.startsWith('Need ')?'Deliver':issue||'Deliver'}</button></div></article>`
}
function contractBook(s,d,key){
  const [name,...ids]=d.hall.guilds[key]
  const {title,rep,next,premium}=guildStanding(s,d,key)
  const tabs=Object.keys(d.hall.guilds).map(k=>`<button data-page="hall" data-tradeskill="${k}" aria-pressed="${key===k}">${icon('ui-'+k,24)}${d.skills[k].name}</button>`).join('')
  return `<div class="guildTabs">${tabs}</div><div class="guildLayout">
    <section class="frame guildRanks"><div class="guildHero">${icon('ui-'+key,42)}<div><small>${title} · ${rep} rep</small><h2>${name}</h2>
    ${next?next-rep+' rep to next rank':'Highest rank'} · +${premium}% pay</div></div>
    ${d.hall.ranks.map(([n,label,bonus])=>`<div class="guildStep"><small>${n} rep</small><b>${label}</b><strong>+${bonus}%</strong></div>`).join('')}
    <p>${s.town.deliveries[key]||0} delivered here. Each guild pays a premium over base sale prices. Orders repeat without deadlines.</p>
    <button data-orders="yes" class="wide">Action queue · ${s.queue.length}</button></section>
    <section class="frame guildBook"><h2>${d.skills[key].name} orders</h2>
    <p>Deliver from your bag or plan the missing amount. Locked goods and ingredients in active or queued recipes stay safe.</p>
    ${ids.map(id=>contractRow(s,d,id)).join('')}</section></div>`
}
function drawHall(s,d,key,wing){
  el('hall').innerHTML=`<div class="skillHead"><h1>${{orders:'Guild Hall',charters:'Market charters',house:'My home',pets:'Companions'}[wing]}</h1></div>
    ${wing==='pets'?petGallery(s,d):wing==='house'?cottageView(s,d):wing==='charters'?marketCharters(s,d):contractBook(s,d,key)}`
}

function marketCharters(s,d){
  return `<section class="frame guildBook"><div class="guildHero">${icon('shop',48)}
    <div><small>Permanent purchases · ${s.town.charters.length} / 3</small><h2>Highmere Exchange</h2>Balance ${coins(s.copper,false)}</div></div>
    ${Object.keys(d.hall.charters).map(id=>{
      const p=projectOffer(s,d,id)
      return `<article class="hallRow"><div class="hallItem">${icon(p.icon,40)}<div><b>${p.name} · ${p.bonus}%</b><small>${p.detail}</small></div></div>
        <div class="charterPrice">${coins(p.price,false)}<button data-review="${id}" ${p.issue?'disabled':''}>${p.issue||'Review'}</button></div></article>`
    }).join('')}
    <button class="wide" data-page="city" data-stall="goods">Trading Post</button></section>`
}
function reviewProject(s,d,id){
  const p=projectOffer(s,d,id)
  if(!p||p.issue)return
  modal(p.name,`<p>${p.bonus?p.bonus+'% · ':''}${p.detail}</p>${p.materials?buildingCost(s,d,p,false):''}<p>Permanent purchase · ${coins(p.price,false)}</p>
    <p>Remaining balance ${coins(s.copper-p.price,false,true)}</p>
    <div class="buttons"><button data-close>Cancel</button><button class="primary" data-purchase-project="${id}">Confirm purchase</button></div>`)
}

function petGallery(s,d){
  const {pets,visits,follower}=s.town
  const {habitats,encounter,befriend,baseCoin,perLevel}=d.wildlife
  return `<section class="frame guildBook"><div class="guildHero">${icon('pet-'+(follower||'wayfinding'),70)}
    <div><small>${pets.length} / ${Object.keys(habitats).length} companions · ${follower?habitats[follower].name+' following':'Travelling alone'}</small>
    <h2>Highmere field journal</h2>Choose a companion to join you on profession pages.</div></div>
    <p>Each completed gathering action has a 1 in ${encounter} chance of an encounter, including offline.
    Each encounter pays ${baseCoin} copper plus ${perLevel} per activity level, with a 1 in ${befriend} chance to befriend the animal
    (1 in ${fmt(encounter*befriend,false)} per action). Companions are cosmetic. You keep earning coin after they join.</p>
    ${Object.entries(habitats).map(([key,p])=>{
      const owned=pets.includes(key),active=follower===key,regional=key==='wayfinding'
      return `<article class="hallRow"><div class="hallItem">${icon('pet-'+key,68)}
        <div><small>${regional?'Regional gathering':p.source||d.skills[key].name} · ${visits[key]||0} encounter${visits[key]===1?'':'s'}</small>
        <b>${p.name} · ${p.species}</b><small>${p.source?'1 in '+p.odds+' per clear · '+p.story:visits[key]?p.story:p.event}</small></div></div>
        <div class="hallOps"><button ${p.source?'data-page="dungeons"':regional?'data-area-key="vale" data-gather-site="yes"':'data-page="'+key+'"'}>${p.source?'Dungeon':regional?'World Zones':'Gather'}</button>
        <button data-follow-pet="${active?'none':key}" aria-pressed="${active}" ${owned?'':'disabled'}>${active?'Rest':owned?'Follow':'Undiscovered'}</button></div></article>`
    }).join('')}
    <button class="wide" data-folio="pets">Records · Companions</button></section>`
}


// ui/mastery.js



function talentPage(s,d){
  const job=technique(d,s),r=s.training[s.role]
  const trainer='<button data-page="city" data-stall="training">Training Quarter</button>'
  const header='<div class="skillHead"><h1>Mastery &amp; talents</h1></div><button data-page="guild">Profession mastery</button>'
  if(!s.job){
    el('mastery').innerHTML=header+`<div class="frame lockedPath">${icon('seal',44)}<h2>Earn a specialization</h2>
      <p>Train a technique at class level 3. At level 10, complete a trial in Highmere to begin earning mastery.</p>
      ${trainer} <button data-page="classes">Classes</button></div>`
    return
  }
  const xp=s.mastery[s.job]||0,lv=masteryLevel(xp),next=masteryGoal(lv+1)
  const ranks=buildRanks(s),budget=pointBudget(r.xp),spent=ranks.reduce((a,b)=>a+b,0)
  const busy=s.running&&d.actions[s.active]?.foe
  const path=d.paths[s.job]
  function node(branch,row){
    const i=branch*2+row,rank=ranks[i],locked=row&&ranks[i-1]<2
    const name=branch===2&&!row?path[0]:d.trees[branch][1+row*2]
    return `<button data-talent="${i}" ${busy||locked||rank===3||spent===budget?'disabled':''} class="talentNode ${rank?'invested':''}">
      ${icon(['gear-knife','gear-vest','star','helm','gear-charm','seal'][i],32)}
      <b>${name}</b><span>${d.trees[branch][2+row*2]} per rank</span>
      <small>${locked?'Requires 2 ranks above':rank+' / 3'+(rank<3&&spent<budget?' · +1':'')}</small></button>`
  }
  el('mastery').innerHTML=header+`<div class="pathLayout">
    <article class="frame school"><div class="classArt ${s.role}"><div><h2>${job.name}</h2><span>${lv===100?path[3]:'Mastery '+lv+' / 100'}</span></div></div>
    <div class="lessons"><div class="between"><b>${job.ability} · ${job.damage}%</b><small>${lv===100?'Max':fmt(next-xp,false)+' XP left'}</small></div>
    <div class="schoolXP"><i style="width:${lv===100?100:100*(xp-masteryGoal(lv))/(next-masteryGoal(lv))}%"></i></div>
    ${d.masterySteps.map(([n,label])=>`<div class="pathStep ${lv>=n?'earned':''}"><b>${n}</b><span>${n===10?path[1]+' · +15% against fresh targets':n===40?path[2]+' · +30% at half HP or below':label}</span>${icon(lv>=n?'star':'lock',16)}</div>`).join('')}
    <small>Earn half of base Combat XP toward your active path. Opening and finishing attacks replace a ready special based on the first living enemy.</small></div></article>
    <article class="frame branches"><div class="between"><h2>${d.classes[s.role].name} talents</h2><b>${budget-spent} / ${budget} points left</b></div>
    <p>One point at class level 10, then one every five levels. Each specialization keeps its own build.</p>
    ${busy?'<button data-pause-training>Pause combat to spend points</button>':''}
    <div class="talentTree">${d.trees.map(([name],i)=>`<div><h3>${name}</h3>${node(i,0)}<i></i>${node(i,1)}</div>`).join('')}</div>
    <div class="between">${trainer}<button data-respec ${busy||!spent||s.copper<500?'disabled':''}>Reset · ${coins(500)}</button></div>
    <h3>Learned paths</h3>${Object.entries(s.training).flatMap(([key,t])=>t.known.map(id=>`<div class="between pathRecord"><span>${d.classes[key].jobs[id].name}${s.job===id?' · Active':''}</span><b>Mastery ${masteryLevel(s.mastery[id])}</b></div>`)).join('')}</article>
  </div>`
}


// ui/scenery.js
function scenery(type,water=0){
  return `<img class="backdrop" alt="" src="art/${type}${water}.svg">`
}


// ui/enchanting.js






let inscription='veilDust',pendingRune=null
function openRunes(s,d,id){
  const key=id||s.active
  if(d.actions[key]?.skill==='enchanting')inscription=key
}
function boundLabel(s,d,slot){
  const key=s.bindings?.[s.role]?.[slot]
  if(!key)return ''
  return '<button class="wide runeBound" data-resource="'+key+'">'+icon(d.items[key].icon,26)+d.items[key].name+' · '+runeLabel(s.role,d.enchanting.runes[key])+(s.equipped[slot]?'':' · Inactive')+'</button>'
}
function salvageButton(s,d,id){
  if(!d.enchanting||!salvageOffer(s,d,id))return ''
  return '<button class="wide runeBound" data-salvage="'+id+'">'+icon('rune-dust',22)+' Disenchant one…</button>'
}
function runeCost(d,amounts){
  return Object.entries(amounts).map(([k,n])=>icon(d.items[k].icon,24)+' '+n+' × '+d.items[k].name).join('<br>')
}
function runeClick(b,s,d,game){
  const x=b.dataset
  if(x.salvage){
    const id=x.salvage,offer=salvageOffer(s,d,id)
    if(!offer)return true
    pendingRune={id,offer,kind:'disenchant'}
    modal('Disenchant one copy?',`<p>Destroy one <b>${d.items[id].name}</b> (${offer.grade?offer.grade+'% quality':'standard'}). ${offer.count===1?'This is your last bag copy.':'The weakest copy goes first.'} This cannot be undone.</p>
      <p>${runeCost(d,offer.materials)}</p><div class="buttons"><button data-close>Cancel</button><button class="danger" data-rune-confirm="yes">Disenchant</button></div>`)
  }else if(x.bindRune){
    const id=x.bindRune
    if(bindingIssue(s,d,id))return true
    const rune=d.enchanting.runes[id],slot=runeSlot(s.role,rune),prior=s.bindings[s.role]?.[slot]
    pendingRune={id,offer:s.role,kind:'bind'}
    modal('Bind '+d.items[id].name+'?',`<p>${d.classes[s.role].name} · ${d.slots[slot]} · ${runeLabel(s.role,rune)}</p>
      <p>Spend one rune. ${prior?'Replaces '+d.items[prior].name+'. ':''}The enchant stays on this hero’s slot when gear changes.</p>
      <div class="buttons"><button data-close>Cancel</button><button class="primary" data-rune-confirm="yes">Bind permanently</button></div>`)
  }else if(x.runeConfirm&&pendingRune){
    const {id,offer,kind}=pendingRune
    pendingRune=null
    el('dialog').close()
    const ok=game.manage(kind,id,offer)
    toast(ok?(kind==='bind'?'Bound · ':'Disenchanted · ')+d.items[id].name:'Supplies or hero changed. Check again.')
  }else return false
  return true
}
function drawRunes(s,d,page){
  if(!d.enchanting)return
  const rank=level(s.xp.enchanting,false,'enchanting')
  if(page!=='enchanting')return
  const id=inscription,a=d.actions[id],book=d.enchanting,rune=book.runes[id]
  const running=s.active===id&&s.running,short=a.inputs&&!craftLimit(s,a,id)
  const reason=rank<a.level?'Requires level '+a.level:short?'Missing materials':''
  const title=d.classes[s.role]?.name||'Choose a hero'
  const purpose=k=>{
    const r=book.runes[k]
    if(!r)return ''
    const place=runeSlot(s.role,r)
    return (s.bindings[s.role]?.[place]===k?'Bound':'×'+fmt(s.items[k]))+' · '+d.slots[place]
  }
  const rows=workBoard(s,d,'enchanting',{entries:Object.entries(d.actions).filter(([,v])=>v.skill==='enchanting'),attr:k=>`data-resource="${k}" title="${book.runes[k]?runeLabel(s.role,book.runes[k]):d.items[k].name}"`,selected:id,note:purpose})
  const slot=rune&&runeSlot(s.role,rune),issue=rune&&bindingIssue(s,d,id)
  const salvage=Object.keys(s.items).filter(k=>salvageOffer(s,d,k)).sort((a,b)=>s.items[b]-s.items[a])
  const prior=el('runeExtras'),top=prior?.scrollTop||0
  el('enchanting').innerHTML=`${professionHeading(s,d,'enchanting')}
    <div class="mineLayout"><section class="workList">${rows}</section>
    <div class="runeBench"><section class="frame">
      <div class="runeHero">${icon(a.icon,62)}<div><small>Enchanting ${a.level} · ${activityStars(d,s.counts[id])} ★</small><h2>${a.label}</h2>
      ${rune?d.slots[slot]+' · '+runeLabel(s.role,rune):'Highmere · Veilwell'}</div></div>
      <div class="mineInfo"><div class="between"><b>${fmt(s.items[id])} in bag</b><span>${(workPeriod(a,s,d)/1000).toFixed(1)}s · +${workXP(a,professionRank(s,d,'enchanting').current)} XP</span></div>
      ${a.inputs?Object.entries(a.inputs).map(([k,n])=>`<button class="between wide" data-resource="${k}">${icon(d.items[k].icon,22)} ${d.items[k].name}<b class="${s.items[k]>=n?'plus':'minus'}">${s.items[k]} / ${n} ›</b></button>`).join(''):'<small>Gather freely or disenchant spare gear below. Five dust makes your first weapon rune.</small>'}
      <div class="track" role="progressbar" aria-label="Enchanting progress"><i id="enchantingFill" data-recipe="${id}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${id}" ${reason&&!running?'disabled':''}>${running?'Pause Enchanting':reason||a.name}</button>
      ${workCounts(s,d,'enchanting',id)}
      <button class="wide" data-plan-batch="${id}">Plan batch</button>
      ${rune?`<small>Permanent on ${title} · ${d.slots[slot]}. Active while equipped.</small>${boundLabel(s,d,slot)}<button class="wide" data-bind-rune="${id}" ${issue?'disabled':''}>${issue||'Bind to '+d.slots[slot]}</button>`:''}</div></section>
      <section class="frame"><div class="between mineTitle"><h2>Disenchant</h2><button data-page="inventory">Inventory</button></div>
      <div class="mineInfo"><small>Uncommon to Epic bag gear. Locked stacks, reserved items and legendaries stay safe.</small>
      <div id="runeExtras">${salvage.map(k=>`<button data-salvage="${k}" class="tier${d.items[k].rarity}">${icon(d.items[k].icon,28)}<b>${d.items[k].name}</b><small>×${s.items[k]} ›</small></button>`).join('')||'No eligible gear yet.'}</div></div></section></div></div>`
  el('runeExtras').scrollTop=top
}


// ui/qualities.js





function gradeRange(item){
  if(item.rarity===5)return 'Legendary · Fixed attributes'
  if(!canRoll(item))return ''
  const max=qualityStats(item,100)
  return 'Drop range · 1–100% quality · up to +'+max.crit+'% crit chance and +'+max.power+'% crit damage'
}
function gradeText(item,q){
  if(!q)return ''
  const b=qualityStats(item,q)
  return (q===100?'Perfect':q>=95?'Exceptional':'Quality')+' '+q+'% · +'+b.crit.toFixed(2)+'% crit chance · +'+b.power.toFixed(2)+'% crit damage'
}
function gradePanel(s,d,id,equipped){
  const item=d.items[id],inBag=equipped===undefined
  const q=inBag?bestGrade(s,id):equipped
  if(!canRoll(item))return item.rarity===5?'<small>Legendary · Fixed attributes</small>':''
  const bins=s.quality.bag[id]||{}
  const plain=s.items[id]-Object.values(bins).reduce((a,b)=>a+b,0)
  const count=s.items[id]
  const price=tradePrice(d,'forge',id,'sell',s)
  const rows=inBag&&count>1?'<details><summary>Compare copies · '+count+'</summary>'+
    Object.keys(bins).reverse().map(k=>'<small>×'+bins[k]+' · '+gradeText(item,+k)+'</small>').join('')+
    (plain?'<small>×'+plain+' · Standard</small>':'')+
    (price&&!protectedItem(s,id)?'<button class="wide" data-spares="'+id+'">Sell '+(count-1)+' · Keep best</button>':'<small>Unlock the stack before selling.</small>')+'</details>':''
  const [label,...bonuses]=(gradeText(item,q)||'Standard').split(' · ')
  const max=qualityStats(item,100)
  return `<section class="gradePanel ${q===100?'perfect':''}">
    <div class="between"><span>Quality</span><b>${label.replace('Quality ','')}</b></div>
    ${q?'<meter max="100" value="'+q+'" aria-label="Roll quality"></meter><span>'+bonuses.join(' · ')+'</span>':''}
    <details><summary>Possible rolls</summary><small>Quality 1–100%</small>
      <small>Crit chance · up to +${max.crit}%</small><small>Crit damage · up to +${max.power}%</small></details>
    ${rows}</section>`

}
function sparePrompt(s,d,id){
  const n=s.items[id]-1
  if(n<1||protectedItem(s,id))return ''
  const value=tradePrice(d,'forge',id,'sell',s)*n
  return '<p>Sell '+n+' × '+d.items[id].name+' for '+coins(value,false,true)+'? Your strongest bag copy stays. Equipped gear is untouched.</p><div class="buttons"><button data-close>Cancel</button><button class="primary" data-sell-spares="'+id+'" data-count="'+n+'">Sell extras</button></div>'
}


// ui/bags.js



function packArt(tier){
  const leather=['#ac713b','#8b5133','#467a57','#607380','#74549c','#337e82'][tier]
  return `<svg width="44" height="44" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="#180f15" d="M6 4V1h8v3h3v2h1v5h2v6h-3v2H3v-2H0v-6h2V6h1V4z"/><path fill="#e1ae63" d="M7 2h6v2h-1V3H8v1H7z"/>
    <path fill="${leather}" d="M4 5h12v1h1v4H3V6h1zM4 11h12v7H4zM1 12h2v4H1zM17 12h2v4h-2z"/>
    <path fill="#421f1e" d="M5 5h2v13H5zM13 5h2v13h-2zM3 9h14v1H3z"/>
    <path fill="#ffce73" d="M5 9h2v2H5zM13 9h2v2h-2zM8 5h4v1H8z"/>
    <path fill="#ffe2a1" d="M9 12h2v1h1v2h-1v1H9v-1H8v-2h1z"/></svg>`
}
function bagOffer(s,d){
  const i=s.bagTier,bag=d.bags.tiers[i]
  return `<div class="bagOffer">${bag?packArt(i):icon('bag',38)}<div><b>${bag?bag[0]:'All bags owned'}</b>
    <small>${stackCount(s)} / ${capacity(s,d)} slots used${bag?' · Adds '+bag[1]+' permanent slots':''}</small></div>
    ${bag?`<button class="primary" data-buy-bag="${i}" ${s.copper<bag[2]?'disabled':''}>Buy bag ${coins(bag[2],false)}</button>`:''}</div>`
}
function overflowList(s,d){
  const ids=Object.keys(s.overflow)
  return `<div class="between"><button data-page="city" data-stall="goods">${icon('bag',20)} Buy bags</button>
    <small${ids.length?' class="alertPill"':''}>${ids.length?'Overflow · '+ids.length+(ids.length===1?' stack':' stacks'):capacity(s,d)-stackCount(s)+' slots free'}</small></div>
    ${ids.length?`<small>These items are safe. Free a slot to collect a stack, or buy a bag to collect automatically.</small>
      <div class="overflowList">${ids.map(id=>`<button data-collect="${id}" ${roomFor(s,d,id)?'':'disabled'}>${icon(d.items[id].icon,24)} ${d.items[id].name} ×${fmt(s.overflow[id],false)} · Collect</button>`).join('')}</div>`:''}`
}


// ui/loot.js





function lootSource(data,id){
  return Object.values(data.actions).find(a=>a.foe?.loot[id])
}
function lootLabel(data,id,n=1){
  const item=data.items[id]
  return `<span class="lootLabel tier${item.rarity}">${icon(item.icon,23)}${item.name}${n>1?' ×'+fmt(n,false):''}</span>`
}
function lootTable(data,id,s,book){
  const foe=data.actions[id].foe
  const rows=Object.entries(foe.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)
  const gear=rows.map(([key,weight])=>{
    const item=data.items[key],weapon=item.weapon
    const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+data.attributes[stat])
    if(weapon)stats.unshift(weapon.min+'–'+weapon.max+' damage / '+weapon.swing/1000+'s')
    const comparison=s?Object.entries(data.slots).filter(([slot])=>slot.replace(/[12]$/,'')===item.slot).map(([slot,label])=>
      '<div class="diff">'+label+' · '+(s.equipped[slot]===key?'Equipped':compareView(s,data,slot,key))+'</div>').join(''):''
    return `<div class="lootRow tier${item.rarity}">
      <div class="tile">${icon(item.icon,34)}</div>
      <div><b>${item.name}</b>${s?.found?.[key]?'<small class="plus">Collected</small>':''}<small>${data.rarities[item.rarity]} · ${data.slots[item.slot]||item.slot} · ${stats.join(' · ')}</small><small class="plus">${equipmentNote(data,item)}</small><small>${gradeRange(item)}</small>${comparison}</div>
      <strong>${lootChance(weight)}</strong></div>`
  }).join('')
  const guaranteed=Object.entries(data.actions[id].items).map(([key,n])=>lootLabel(data,key,n)).join('')
  const info=data.actions[id].siege?'A chance of one piece and one mark per win. Marks buy the pieces you still miss. Battles repeat automatically, including offline.':data.actions[id].rooms?'One guaranteed gear roll and '+(data.actions[id].heroic?'two dungeon marks':'one dungeon mark')+' per clear. All rooms repeat automatically, including offline.':foe.rare?'One fight per sighting. Gather in the region to find new tracks.':foe.boss?'Solo boss · Level '+foe.level+'. Each victory can drop up to one piece of gear. The fight repeats automatically, including offline.':'Each kill rolls once for gear, even offline. Every enemy in a pack rolls separately.'
  modal(foe.name+' loot',`<p>${info}</p>
    <button class="wide" data-forecast="${id}">Simulate 1 hour</button><div class="lootSheet">
      ${guaranteed?'<div class="between">'+guaranteed+'<small>Guaranteed</small></div>':''}
      ${foe.plan?'<div class="between">'+lootLabel(data,foe.plan.id)+'<strong>'+lootChance(foe.plan.weight)+' · once</strong></div>':''}
      ${gear}
      <div class="between"><small>No gear</small><strong>${lootChance(lootScale-rows.reduce((sum,[,w])=>sum+w,0))}</strong></div>
    </div>${book?.startsWith('beasts')?'<button class="wide" data-folio="beasts" data-missing="'+book.slice(-1)+'">Back to Bestiary</button>':book?'<button class="wide" data-book="bosses">Back to Armory</button>':'<button class="primary wide" data-close>Close</button>'}`)
  el('dialog').scrollTop=0
}
function prizeSummary(gain,data){
  if(!gain)return ''
  const keys=Object.keys(gain.items).filter(k=>data.items[k].rarity>=3||gain.grades?.[k]>=95)
  if(!keys.length)return ''
  return keys.sort((a,b)=>data.items[b].rarity-data.items[a].rarity).map(id=>{
    const item=data.items[id],foe=data.actions[gain.id].foe
    return `<div class="prize tier${item.rarity}">
      ${icon(item.icon,42)}<div><small>${data.rarities[item.rarity]} · ${foe?lootChance(foe.loot[id]??foe.plan?.weight)+ (data.actions[gain.id].rooms?' per clear':' per kill'):data.actions[gain.id].inputs?'Crafted':data.actions[gain.id].skill==='fishing'?'Fishing':(data.mining.finds[id]/100)+'% per swing'}</small>
      <b>${item.name}${gain.items[id]>1?' ×'+fmt(gain.items[id],false):''}</b>${gain.grades?.[id]?'<small>Best roll · '+gain.grades[id]+'%'+(gain.grades[id]>=95?' · Locked':'')+'</small>':''}</div></div>`
  }).join('')
}


// ui/inventory.js

















let selected,slot,filter,query,sort,sheet=false
// Narrow screens show item details in a sheet above the shortcuts.
function setSheet(open){
  sheet=open
  for(const id of ['inventory','equipment'])el(id).classList.toggle('sheetOpen',open)
}
function closeSheet(){
  if(!sheet||!globalThis.window?.matchMedia?.('(max-width:850px)').matches)return false
  setSheet(false)
  return true
}
function itemKind(item){
  return item.slot?'gear':item.heal?'food':item.potion?'potions':'materials'
}
function resetInventory(){
  selected=null;slot=null;filter='all';query='';sort='default'
  el('searchBag').value=''
  el('orderBag').value=sort
}
function compatible(data,id){
  return Object.keys(data.slots).filter(k=>fits(data,id,k))
}
function summary(data,item){
  const weapon=item.weapon
  const prefix=weapon?weapon.min+'–'+weapon.max+' damage · '+(weapon.swing/1000).toFixed(1)+'s · ':''
  return prefix+[...Object.entries(item.stats||{}).map(([k,n])=>'+'+n+' '+data.attributes[k]),equipmentNote(data,item)].filter(Boolean).join(' · ')
}
function source(data,id){
  const item=data.items[id]
  if(item.starter)return 'Starter gear'
  const hunt=lootSource(data,id)
  if(!hunt)return item.description
  if(hunt.rooms)return hunt.name+' · '+lootChance(hunt.foe.loot[id])+' per clear'
  return data.zones[hunt.zone].name+' · '+hunt.foe.name+' · '+lootChance(hunt.foe.loot[id])+' per kill'
}
function tooltip(s,data,id,keySlot){
  const item=data.items[id]
  if(!item.slot)return [item.name,summary(data,item),source(data,id)].filter(Boolean).join('&#10;')
  const {meta,stats,traits}=gearFacts(data,item,s.role)
  const lines=rows=>rows.map(([name,value])=>name+'   '+value)
  const q=keySlot?wornGrade(s,keySlot):bestGrade(s,id)
  const labels=[item.name,meta.join(' · '),...lines(stats)]
  if(s.tempering?.[id])labels.push('Tempered '+forgeLabel(s,data,id))
  if(traits.length)labels.push('&#10;Effects & bonuses',...lines(traits))
  if(q)labels.push('&#10;'+gradeText(item,q).split(' · ').join('&#10;'))
  if(gradeRange(item))labels.push(gradeRange(item))
  if(source(data,id))labels.push('&#10;'+source(data,id))
  for(const key of compatible(data,id)){
    if(!keySlot&&s.equipped[key]!==id)labels.push('&#10;'+data.slots[key]+' vs '+(data.items[s.equipped[key]]?.name||'empty')+' · '+compareView(s,data,key,id).replace(/<[^>]+>/g,' '))
  }
  return labels.filter(Boolean).join('&#10;')
}
function itemHeading(data,item){
  return `<div class="itemHeader tier${item.rarity}"><div class="tile">${icon(item.icon,48)}</div>
    <div><h3>${item.name}</h3><small>${data.rarities[item.rarity]} · ${item.slot?data.slots[item.slot]||item.slot:item.potion?'Potion':item.heal?'Meal':item.recipe?(data.actions[item.recipe]?.skill==='cooking'?'Cookbook':'Smithing plans'):item.bound?'Companion':'Material'}</small></div></div>`
}
function compareGear(s,data,id,key){
  const lock=gearLock(s,data,id)
  if(lock)return '<div class="compare minus">'+lock+'</div>'
  if(s.equipped[key]===id&&bestGrade(s,id)<=wornGrade(s,key))return '<div class="compare">'+data.slots[key]+' · Equipped</div>'
  const old=data.items[s.equipped[key]]
  const candidate={...s.equipped,[key]:id}
  const before=armoryStatsView(s,data)
  const after=armoryStatsView({...s,previewGrades:gradePlan(s,candidate,false,key).worn},data,candidate)
  const upgrade=after.stats.dps>before.stats.dps&&after.ehp>=before.ehp
  return `<div class="compare">${upgrade?'<small class="plus">Recommended for '+(data.classes[s.role]?.name||'Wayfarer')+' · Higher DPS</small>':''}<div class="between"><b>${data.slots[key]}</b><small>${old?.name||'Empty'}</small></div>
    <div class="diff">${compareView(s,data,key,id)}</div>
    <button class="primary wide" data-wear="${id}" data-where="${key}">${old?'Replace':'Equip'}${compatible(data,id).length>1?' · '+data.slots[key]:''}</button></div>`
}
function sellLinks(s,data,id){
  const item=data.items[id],price=item.recipe?0:tradePrice(data,item.slot?'forge':'goods',id,'sell',s)
  if(!price||protectedItem(s,id))return ''
  const n=tradeLimit(s,price,id,'sell')
  const button=(count,label)=>`<button data-trade="${id}" data-count="${count}">${label} ${coins(price*count,s.options.compact)}</button>`
  return n?`<div class="sellLinks">${button(1,'Sell 1')}${n>1?button(n,'Sell all'):''}</div>`:''
}
function recipeLinks(s,d,id){
  const uses=Object.entries(d.actions).filter(([,a])=>a.inputs?.[id])
  if(!uses.length)return ''
  return `<section class="recipeLinks"><h3>Used in</h3>${uses.map(([key,a])=>
    `<button data-resource="${key}">${icon(a.icon,25)}<span>${a.label||a.name}<small>${d.skills[a.skill].name} · Lv. ${a.level}</small></span><b>×${a.inputs[id]}</b></button>`).join('')}</section>`
}
function drawInventory(s,data){
  el("tabStrip").innerHTML=bankStrip(s)
  const owned=Object.keys(data.items).filter(k=>s.items[k])
  const entries=owned.filter(id=>{
    const item=data.items[id]
    return inTab(s,id)&&(filter==='all'||filter===itemKind(item))&&item.name.toLowerCase().includes(query)
  })
  if(sort==='name')entries.sort((a,b)=>data.items[a].name.localeCompare(data.items[b].name))
  if(sort==='quantity')entries.sort((a,b)=>s.items[b]-s.items[a])
  if(sort==='rarity')entries.sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
  if(sort==='quality')entries.sort((a,b)=>bestGrade(s,b)-bestGrade(s,a))
  if(sort==='ilevel'){
    const rank=id=>data.items[id].slot?itemLevel(data.items[id]):0
    entries.sort((a,b)=>rank(b)-rank(a))
  }
  if(!entries.includes(selected)){
    if(sheet)setSheet(false)
    selected=entries.find(id=>data.items[id].slot)||entries[0]
  }
  el('bagExtras').innerHTML=overflowList(s,data)
  el('bagSize').textContent=(entries.length===owned.length?'':entries.length+' / ')+owned.length+' / '+capacity(s,data)+' slots'
  el('bagCoins').innerHTML=coins(s.copper,s.options.compact,true)
  for(const button of document.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(filter===button.dataset.filter))
  el('bagGrid').innerHTML=entries.map(id=>{
    const item=data.items[id]
    const q=bestGrade(s,id)
    return `<button class="tile tier${item.rarity} ${q===100?'perfect':''}" aria-label="${item.name}" title="${tooltip(s,data,id)}" data-item="${id}" aria-pressed="${selected===id}">${icon(item.icon,44)}${rankBadge(s,id)}${q?'<span class="gradeBadge">'+q+'%</span>':''}${s.locked.includes(id)?'<i class="lockTag">'+icon('lock',15)+'</i>':''}<b>${fmt(s.items[id],s.options.compact)}</b></button>`
  }).join('')+'<div class="tile blank"></div>'.repeat(Math.max(0,capacity(s,data)-owned.length))
  const item=data.items[selected]
  el('details').innerHTML=item?`${itemHeading(data,item)}${tryOnView(s,data,selected)}
    <div class="between"><small>In inventory</small><b>${fmt(s.items[selected],false)}</b></div>
    ${item.slot?gearSheet(s,data,item):''}
    ${item.slot?gradePanel(s,data,selected):''}${forgeLinks(s,data,selected,true)}${bankItem(s,selected)}${sellLinks(s,data,selected)}${salvageButton(s,data,selected)}${data.enchanting?.runes[selected]?'<button class="wide" data-resource="'+selected+'">Open Enchanting</button>':''}<p>${source(data,selected)}</p>${item.starter?'<p>'+item.description+'</p>':''}
    ${recipeLinks(s,data,selected)}
    ${compatible(data,selected).map(key=>compareGear(s,data,selected,key)).join('')}`:
    `<p>${owned.length?'No items match these filters.':'Your inventory is empty. Start a hunt or a route to collect items.'}</p>`
}
function rankBadge(s,id){
  return s.tempering?.[id]?'<span class="temperRank">+'+s.tempering[id].rank+'</span>':''
}
function slotTile(s,data,key){
  const id=s.equipped[key],item=data.items[id],label=data.slots[key]
  return `<button class="tile tier${item?.rarity||0} ${wornGrade(s,key)===100?'perfect':''}" aria-pressed="${slot===key}" data-slot="${key}" aria-label="${label}, ${item?.name||'empty'}"
    title="${label} · ${item?tooltip(s,data,id,key):'Empty'}">${rankBadge(s,id)}${item?icon(item.icon,39):gearIcon(key.replace(/[12]$/,''))}</button>`
}
const sheetClose=`<button class="square sheetClose" data-sheet="close" aria-label="Close details">${icon('x',16)}</button>`
function drawEquipment(s,data){
  const {gear,stats,ehp,enemy}=armoryStatsView(s,data)
  // Start on the weapon this hero fights with.
  slot??=s.role==='ranger'||!s.role?'ranged':'main'
  const id=s.equipped[slot],item=data.items[id]
  const row=keys=>keys.split(' ').map(key=>slotTile(s,data,key)).join('')
  el('className').textContent=data.classes[s.role]?.jobs[s.job]?.name||data.classes[s.role]?.name||'Wayfarer'
  el('paperDoll').dataset.role=s.role||''
  el('paperDoll').innerHTML=`<div>${row('head shoulders chest hands legs feet')}</div>
    <div class="weapons">${row('main ranged off')}</div>
    <div>${row('neck back ring1 ring2 trinket1 trinket2')}</div>`
  el('combatRank').textContent='Level '+level(s.xp.adventuring,s.options.virtual,'adventuring')+' · Combat'
  el('worn').textContent=Object.values(s.equipped).filter(Boolean).length+' / '+Object.keys(data.slots).length+' equipped'
  el('bonuses').innerHTML=Object.entries(data.attributes).filter(([k])=>gear.caster?!['strength','agility'].includes(k):!['intelligence','spellPower'].includes(k)).map(([k,label])=>`<div><small>${label}</small><b>+${gear[k]}</b></div>`).join('')+
    `<div><small>Health</small><b>${stats.health}</b></div><div><small>${gear.caster?'Spell hit':'Base hit'}</small><b>${stats.min}–${stats.max}</b></div><div><small>Est. DPS</small><b>${stats.dps.toFixed(2)}</b></div><div><small>${gear.caster?'Spell crit':'Crit'}</small><b>${(stats.crit*100).toFixed(1)}%</b></div><div><small>Effective HP</small><b>${ehp}</b></div>`
  el('gearEffects').innerHTML=`<b>${gear.weaponName} · ${gear.weapon.swing/1000}s</b>
    <small>Per piece · Cloth +1 Intelligence for Arcanists · Leather +1 Agility for Rangers · Plate +1 Strength for Vanguards · Mail +5 Armour for all</small>
    ${s.role?`<div class="plus">${data.classes[s.role].passive.name} · +${gear.caster?gear.starweave+'% spell crit damage · '+Math.round(100*(2+stats.criticalBonus))+'% total':(gear.focusPower??gear.meleePower)+' damage'}${gear.focusCrit?' · +'+gear.focusCrit+'% crit':''}</div><small>${data.classes[s.role].passive.text}</small>`:''}
    <small>${gear.caster?'Intelligence and Spell Power add 1 damage each. Intelligence also adds 0.5 percentage points of crit chance per point, capped at +25 points.':'Hit and crit already include equipment and passive bonuses.'}</small>
    <div class="warStats">${[['Accuracy',stats.accuracy],['Penetration',stats.penetration],['Dodge',stats.dodge],['Parry',stats.parry],['Block',stats.block],['Reduction',stats.reduction]].map(([label,n])=>`<div><small>${label}</small><b>${(n*100).toFixed(1)}%</b></div>`).join('')}</div>
    <small>Against Lv. ${enemy} · Enemy armour absorbs ${(stats.enemyGuard*100).toFixed(1)}% after penetration. DPS estimates one target without food or conditional mastery attacks.</small>
    <small>Effective HP includes mitigation and average avoidance. Block halves a noncritical hit. Armoured off-hands improve block and Vanguards parry with Strength.</small>
    <small>Special resistances · 50% cap · ${Object.entries(gear.wards).map(([k,n])=>k+' '+Math.min(50,n)+'%').join(' · ')||'None'}</small>
    ${gear.proc?'<div class="plus">'+gear.proc.name+' · '+gear.proc.chance+'% on hit for '+gear.proc.power+'% extra weapon damage</div>':''}
    ${[...new Set(Object.values(s.equipped))].filter(k=>data.effects[k]).map(k=>'<div class="plus">'+equipmentNote(data,data.items[k])+'</div>').join('')}
    ${Object.values(data.gearSets).filter(set=>setPieces(set,s.equipped)).map(set=>setView(s,data,set)).join('')}
    <button class="wide" data-book="sets">View all sets</button>`
  const choices=Object.keys(data.items).filter(k=>fits(data,k,slot))
  const option=k=>{
    const other=data.items[k],where=Object.keys(s.equipped).find(key=>s.equipped[key]===k)
    return `<div class="option tier${other.rarity}">${tryTile(s,data,k,34)}<div><b>${other.name}</b><small>${gradeText(other,bestGrade(s,k))}</small><small>${equipmentNote(data,other)}</small>
      ${s.items[k]?'<div class="diff">'+compareView(s,data,slot,k)+'</div>':'<small>'+(where?'Equipped · '+data.slots[where]:s.overflow[k]?'In overflow':source(data,k))+'</small>'}</div>
      ${s.items[k]&&!gearLock(s,data,k)?'<button class="primary" data-wear="'+k+'" data-where="'+slot+'">'+(item?'Swap':'Equip')+'</button>':''}</div>`
  }
  // Bag copies come first. Wearable pieces lead, then the rest of the collection folds away.
  const others=choices.filter(k=>k!==id||bestGrade(s,k)>wornGrade(s,slot))
  const held=k=>s.items[k]||s.overflow[k]||Object.values(s.equipped).includes(k)
  // Gear for another class can never be worn here, so it stays out of the way.
  const foreign=k=>s.role&&![undefined,s.role].includes(data.items[k].weaponRole||data.items[k].role)
  const mine=others.filter(k=>held(k)&&!foreign(k)).sort((a,b)=>Number(!s.items[a]||!!gearLock(s,data,a))-Number(!s.items[b]||!!gearLock(s,data,b)))
  const spare=others.filter(k=>held(k)&&foreign(k))
  const missing=others.filter(k=>!held(k)&&!foreign(k)).sort((a,b)=>(data.items[a].requiredCombat||1)-(data.items[b].requiredCombat||1))
  const label=data.slots[slot],hero=data.classes[s.role]?.name,never=!item&&choices.every(foreign)
  const hint=never?hero+'s don’t use this slot. It belongs to another class.':item?'Swap it for something from your bag, or see what else fits here.':'Nothing worn here yet. Equip something from your bag, or see where to find a piece.'
  const unfolded=el('slotDetails').querySelector?.('.otherGear')?.open
  el('slotDetails').innerHTML=`<div class="between"><h2>${label}</h2><small>${item?'Equipped':'Empty slot'}</small>${sheetClose}</div>
    <p class="slotHint">${hint}</p>
    ${item?itemHeading(data,item)+gearSheet(s,data,item)+boundLabel(s,data,slot)+gradePanel(s,data,id,wornGrade(s,slot))+forgeLinks(s,data,id)+bankItem(s,id)+'<button class="wide" data-remove="'+slot+'">Unequip</button>':''}
    ${!item?boundLabel(s,data,slot):''}
    ${mine.length?'<h3 class="slotGroup">In your bag</h3>'+mine.map(option).join(''):never?'':'<p>No other pieces in your bag for this slot.</p>'}
    ${spare.length?`<details class="spareGear"><summary>For other heroes · ${spare.length}</summary>${spare.map(option).join('')}</details>`:''}
    ${missing.length?`<details class="otherGear" ${unfolded?'open':''}><summary>Where to find more · ${missing.length}</summary>${missing.map(option).join('')}</details>`:''}`
}
function inventoryClick(button,game,data=globalThis.IthraData){
  const d=button.dataset
  if(d.sheet)setSheet(false)
  else if(d.filter)filter=d.filter
  else if(d.slot){slot=d.slot;setSheet(true)}
  else if(d.item){selected=d.item;setSheet(true)}
  else if(d.wear||d.remove){
    slot=d.where||d.remove
    if(game.equip(slot,d.wear||null))return d.wear?'Equipped '+data.items[d.wear].name:'Returned to inventory'
  }else return false
  return true
}
function inventoryFilter(field){
  if(field.id==='searchBag')query=field.value.trim().toLowerCase()
  if(field.id==='orderBag')sort=field.value
}


// ui/smithing.js










let pattern
function openForge(s,d,skill){
  pattern=d.actions[s.active]?.skill===skill?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill===skill)
}
function selectPattern(id){pattern=id}
function drawForge(s,d,skill){
  if(!['smithing','jewels'].includes(skill))return
  const guild=professionRank(s,d,skill).current
  const jewels=skill==='jewels'
  const rank=level(s.xp[skill],false,skill),{cap,name}=d.skills[skill]
  const a=d.actions[pattern],running=s.running&&s.active===pattern
  const restricted=a.province&&standing(s,d,a.province).rank<2
  const limit=restricted?0:craftLimit(s,a,pattern),locked=rank<a.level
  const recipes=Object.entries(d.actions).filter(([,r])=>r.skill===skill)
  const tabs=[...new Set(recipes.map(([,r])=>r.category))].map(group=>{
    const first=recipes.find(([,r])=>r.category===group)[0]
    return `<button data-pattern="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')
  const closed=(id,r)=>r.province&&standing(s,d,r.province).rank<2?'Trusted required':r.plan&&!s.items[r.plan]?'Plans required':''
  const list=workBoard(s,d,skill,{entries:recipes.filter(([,r])=>r.category===a.category),attr:id=>`data-pattern="${id}"`,selected:pattern,blocked:closed})
  const ingredients=Object.entries(a.inputs).map(([id,n])=>`<div class="between"><span title="${d.items[id].description}">${icon(d.items[id].icon,26)}${d.items[id].name}</span><b class="${s.items[id]<n?'short':''}">${s.items[id]} / ${n}</b></div>`).join('')
  const mastery=d.forge.mastery.filter(n=>s.counts[pattern]>=n).length-1
  const weights=qualityWeights(s.counts[pattern],d)
  const output=a.outputs.map((id,i)=>{
    const item=d.items[id]
    return `<div class="between"><span class="tier${item.rarity}">${icon(item.icon,24)}${item.slot?d.rarities[item.rarity]:item.name}</span><small>${summary(d,item)||s.items[id]+' in bag'}</small><b>${a.outputs.length===1?100:weights[i]/10}%</b></div>`
  }).join('')
  const boss=a.plan&&Object.values(d.monsters).find(f=>f.plan?.id===a.plan)
  const missing=boss&&!s.items[a.plan]
  el(skill).innerHTML=`${professionHeading(s,d,skill)}
    <div class="mineLayout">
    <section class="workList"><div class="forgeTabs">${tabs}</div>${list}</section>
    <section class="frame">
      <div class="illustration anvilScene">${scenery('forge')}${icon(a.icon,74)}<h2>${a.label}</h2><span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span></div>
      <div class="mineInfo"><div class="between"><h2>Materials</h2><small>${limit} available crafts</small></div>
      ${boss?'<b class="'+(missing?'short':'')+'">'+(missing?'Plans from '+boss.name+' · '+lootChance(boss.plan.weight)+' per kill':'Plans learned · '+boss.name)+'</b>':''}
      ${a.province?'<button class="wide" data-preview="'+a.province+'">'+a.localName+' · '+(restricted?'Trusted required':'Gather materials')+'</button>':''}
      ${ingredients}
      <div class="track" role="progressbar" aria-label="Craft progress"><i id="${jewels?'jewelFill':'smithFill'}" data-recipe="${pattern}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${pattern}" ${!running&&(locked||!limit)?'disabled':''}>${running?'Pause crafting':locked?'Requires '+name+' '+a.level:restricted?'Requires Trusted':missing?'Plans required':!limit?'Missing materials':a.name}</button>
      ${workCounts(s,d,skill,pattern)}
      <button class="wide" data-plan-batch="${pattern}">Plan batch</button>
      ${a.cutting?cutNote(s,d,pattern):''}
      <div class="between"><h2>Result</h2><small>${a.outputs.length>1?'Mastery '+mastery+' / 5 · ':''}${s.counts[pattern]} crafted</small></div>
      ${output}
      ${a.related?'<button class="wide" data-pattern="'+a.related+'">'+(a.cutting?'View matching jewellery':'View stone recipe')+'</button>':''}
      <small>Repeats until materials run out.</small>
      <div class="between"><button data-page="mining">Mining</button><button data-page="city">Highmere</button></div>
      </div></section></div>`
}

function cutNote(s,d,id){
  const n=s.counts[id],{expert,step,expertStep}=d.jewels
  const period=n>=expert?expertStep:step
  return `<div class="cutMaster"><div class="between"><b>${n>=expert?'Expert':'Apprentice'} · ${n} cuts</b><small>Bonus stone in ${period-n%period}</small></div>
    <progress max="${period}" value="${n%period}" aria-label="Bonus stone progress"></progress>
    <small>+1 stone every ${period} cuts${n<expert?' · Every '+expertStep+' after '+expert:''}</small></div>`
}


// ui/backup.js



// Reminds players to keep a copy of their save. The dates live beside the save, never inside it.
const day=86400000
const backupEvery=14*day,backupLater=5*day
let keepState=null,noteOpen=false,keepAsked=false
function readBackups(key){
  try{
    const v=JSON.parse(localStorage.getItem(key+'.backup'))
    return {at:Number.isFinite(v?.at)?v.at:0,quiet:Number.isFinite(v?.quiet)?v.quiet:0}
  }catch{return {at:0,quiet:0}}
}
function writeBackups(key,record){
  try{localStorage.setItem(key+'.backup',JSON.stringify(record))}catch{/* The reminder simply returns next visit. */}
}
function markBackup(key,now=Date.now()){
  noteOpen=false
  writeBackups(key,{at:now,quiet:0})
}
function snoozeBackup(key,now=Date.now()){
  noteOpen=false
  writeBackups(key,{...readBackups(key),quiet:now+backupLater})
}
function clearBackups(key){
  noteOpen=false
  writeBackups(key,{at:0,quiet:0})
}
// Worth a reminder once a character has something to lose. New players finish their first steps in peace.
function backupDue(s,record,now,busy=false){
  const best=Math.max(...Object.keys(s.xp).map(skill=>level(s.xp[skill],false,skill)))
  if(!s.role||best<(busy?20:10))return false
  // A clock moved backwards must not silence the reminder for good.
  const quiet=record.quiet>now&&record.quiet<=now+backupLater
  return !quiet&&(record.at>now||now-record.at>=backupEvery)
}
// Decided once per visit, so the line never appears in the middle of play.
function openBackupNote(s,key,now=Date.now()){
  noteOpen=backupDue(s,readBackups(key),now,!el('firstSteps').hidden)
}
function drawBackupNote(key){
  const node=el('backupNote')
  node.hidden=!noteOpen
  if(!noteOpen){node.innerHTML='';return}
  el('firstSteps').hidden=true
  if(node.innerHTML)return
  node.innerHTML=`${icon('save',30)}<div><small>${readBackups(key).at?'Last backup: '+backupAge(key):'No backup yet'}</small><b>Back up your character</b><span>Your save lives only in this browser. Clearing browser data deletes it.</span></div>
    <button class="primary" data-command="export">Back up</button><button data-command="backupLater">Later</button>`
}
function backupAge(key,now=Date.now()){
  const {at}=readBackups(key)
  if(!at||at>now)return at?'today':'never'
  const days=Math.floor((now-at)/day)
  return days<1?'today':days===1?'yesterday':days+' days ago'
}
function backupStatus(key){
  return `<p>Last backup: <b>${backupAge(key)}</b><br>${keepState===true?'This browser has agreed not to clear your save by itself when space runs low.':'If this device runs low on space, the browser may clear your save.'} Clearing browser data always deletes it, so keep a backup.</p>`
}
async function checkKeep(){
  try{keepState=await globalThis.navigator?.storage?.persisted?.()??null}catch{keepState=null}
}
// Firefox shows a permission question, so there it waits until the player asks for a backup.
async function askKeep(byPlayer=false){
  if(keepState===true||keepAsked||!byPlayer&&'mozInnerScreenX' in globalThis)return
  keepAsked=true
  try{keepState=await globalThis.navigator?.storage?.persist?.()??null}catch{/* The save still works without it. */}
}
const backupName=(now=new Date())=>'ithra-backup-'+[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('-')+'.txt'
function downloadBackup(code){
  const url=URL.createObjectURL(new Blob([code],{type:'text/plain'})),link=document.createElement('a')
  link.href=url
  link.download=backupName()
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}


// ui/keeper.js
// The maker's private way into the admin panel. Opening the game with #key=<phrase> unlocks this browser.
// Only a fingerprint of the phrase is stored here. This keeps the tools out of sight; it cannot stop someone
// from editing their own save, because the whole game runs in the player's browser.
const keeperMark='f6115ed1f92c6c2f'
const keeperKey='ithra.keeper'
let keeperOn=null
function phraseMark(text){
  let a=0xdeadbeef,b=0x41c6ce57
  for(const c of text.trim().toLowerCase()){
    a=Math.imul(a^c.codePointAt(0),2654435761)
    b=Math.imul(b^c.codePointAt(0),1597334677)
  }
  a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909)
  b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909)
  return (b>>>0).toString(16).padStart(8,'0')+(a>>>0).toString(16).padStart(8,'0')
}
function isKeeper(){
  if(keeperOn===null)try{keeperOn=localStorage.getItem(keeperKey)==='yes'}catch{keeperOn=false}
  return keeperOn
}
function setKeeper(on){
  keeperOn=on
  try{localStorage.setItem(keeperKey,on?'yes':'no')}catch{/* The choice still lasts for this visit. */}
}
// Returns true when the address holds the right phrase, and removes any phrase from the address bar.
function readKey(place=globalThis.location,past=globalThis.history,mark=keeperMark){
  const found=/^#key=(.+)$/.exec(place?.hash||'')
  if(!found)return false
  try{past.replaceState(null,'',place.pathname+place.search)}catch{/* Some browsers refuse this for local files. */}
  let phrase=''
  try{phrase=decodeURIComponent(found[1])}catch{return false}
  if(phraseMark(phrase)!==mark)return false
  setKeeper(true)
  return true
}


// ui/debug.js








function debugItems(s,d,filter=''){
  return Object.entries(d.items).filter(([,item])=>!item.starter &&
    (item.name+' '+(d.rarities[item.rarity]||'Common')+' '+(item.slot||'')).toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a,b)=>a[1].name.localeCompare(b[1].name))
    .map(([id,item])=>`<option value="${id}">${item.name} · ${d.rarities[item.rarity]||'Common'} ×${s.items[id]}</option>`).join('')
}
function debugPanel(s,d,testing,existing,undo,message=''){
  if(!testing)return modal('Debug console',`<p>Test changes on a separate copy of this character. Your regular save keeps earning offline progress. Return here or reload to leave testing.</p>
    <div class="buttons">${existing?'<button class="primary" data-command="debug-resume">Resume test</button>':''}
    <button data-command="debug-copy">${existing?'Replace test copy…':'Start test copy'}</button></div>`)
  const row=(id,label,value,max,button)=>`<div><label for="dbg-${id}">${label}</label><input id="dbg-${id}" type="number" min="0" max="${max}" value="${value}"><button data-command="debug-${id}">${button}</button></div>`
  modal('Debug console',`<section class="debugTools">
    <strong role="status" id="debugReport">${message||'Test copy · Changes stay in this browser'}</strong>
    <div class="buttons"><button data-command="debug-undo" ${undo?'':'disabled'}>Undo last edit</button><button data-command="debug-exit">Return to main save</button></div>
    <h3>Skill levels</h3>
    ${s.job?row("mastery",d.classes[s.role].jobs[s.job].name+" mastery",masteryLevel(s.mastery[s.job]),100,"Set mastery"):""}
    ${s.role?row("class",d.classes[s.role].name+" · class level",level(s.training[s.role].xp,false,'class'),d.training.cap,"Raise level"):""}
    ${Object.entries(d.skills).map(([id,skill])=>row(id,skill.name+' · '+level(s.xp[id],false,id),level(s.xp[id],false,id),skill.cap||balance.maxLevel,'Set level')).join('')}
    <small>Sets XP to the start of the level. Lowering a level clears any locked activity or pickaxe.</small>
    <h3>Wallet ${coins(s.copper,false,true)}</h3>
    ${row('gold','Gold',10,1000000,'Add gold')}
    <h3>Inventory</h3>
    <input id="dbg-search" type="search" aria-label="Filter items" placeholder="Search name, rarity or slot">
    <select id="dbg-item" aria-label="Item">${debugItems(s,d)}</select>
    ${row('give','Quantity',1,1000000,'Give item')}
    <h3>Simulate active action</h3>
    ${row('time','Minutes',60,720,'Advance')}
    </section>`)
}
function debugFilter(s,d,query){
  el('dbg-item').innerHTML=debugItems(s,d,query)||'<option value="">No matches</option>'
}
// Work on a validated draft so a failed command never mutates the running game.
function debugEdit(state,d,key,value,item){
  const s=restore(JSON.stringify(state),d)
  const skill=Object.hasOwn(d.skills,key)?d.skills[key]:null
  const max=skill?(skill.cap||balance.maxLevel):key==='time'?720:1000000
  if(!Number.isSafeInteger(value)||value<1||value>max)throw Error('Enter a whole number from 1 to '+max+'.')
  let message
  if(key==='mastery'&&s.job){
    if(value>100)throw Error('Mastery goes up to 100.')
    s.mastery[s.job]=masteryGoal(value)
    message='Mastery level '+value
  }else if(key==='class'&&s.role){
    if(value<level(s.training[s.role].xp,false,'class')||value>d.training.cap)throw Error('Choose a higher class level up to 60.')
    s.training[s.role].xp=classCurve[value]
    message=d.classes[s.role].name+' level '+value
  }else if(skill){
    s.xp[key]=skillCurve(key)[value]
    const action=d.actions[s.active]
    if(key==='adventuring'){
      if(s.target && !action?.rooms && d.actions[s.target].foe.level>value)s.target=s.zone=null
      s.hunt.injury=0
    }
    if(action?.rooms ? key===action.gate && action.required>value : action?.skill===key && (action.foe?.level||action.level||1)>value){
      if(action.rooms)s.target=s.zone=null
      s.defeat=null
      s.scheduled=false
      s.active=null
      s.running=false
      s.elapsed=s.remainder=0
      s.hunt=newHunt()
    }
    if(d.mining.picks[s.pick].level>level(s.xp.mining,false,'mining')){s.pick=0;delete s.trials.mining}
    if(s.tools[key]&&d.tools[key].tiers[s.tools[key]].level>value){delete s.tools[key];delete s.trials[key]}
    message=skill.name+' set to level '+value
  }else if(key==='gold'){
    s.copper+=value*balance.gold
    message='Added '+value+' gold'
  }else if(key==='give'){
    if(!Object.hasOwn(d.items,item)||d.items[item].starter)throw Error('Select an item.')
    if(d.items[item].recipe&&s.items[item]+(s.overflow[item]||0)+value>1)throw Error('Only one copy of each plan is needed.')
    if(item==='pebble'&&s.items[item]+(s.overflow[item]||0)+value>1)throw Error('You can only have one Pebble.')
    storeItem(s,d,item,value)
    message='Added '+value+' × '+d.items[item].name
  }else if(key==='time'){
    if(!s.running)throw Error('Start an activity on the test copy first.')
    const gain=createGame(s,d,createBus()).advance(value*60000)
    message=(s.defeat?'Defeated · stopped before the end of ':'Advanced ')+value+' min · '+(gain?.count||0)+' completions · +'+(gain?.xp||0)+' XP'
  }else throw Error('Unknown command.')
  return {next:restore(JSON.stringify(s),d),message}
}


// ui/timers.js
// Keep the simulation on fixed ticks. Only these visual fills run at display speed.
const fills=new Map()
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
function clearTimers(){
  fills.clear()
}
function timerFill(node,elapsed,period,interpolate,route=false){
  if(!node)return
  if(!route)node.parentNode.setAttribute('aria-valuenow',Math.floor(100*elapsed/period))
  fills.set(node,{elapsed,period,interpolate,route})
}
function paintTimers(offset){
  for(const [node,t] of fills){
    const extra=t.interpolate&&!reducedMotion?.matches?offset:0
    const ratio=Math.min(1,(t.elapsed+extra)/t.period)
    if(t.route)node.style.setProperty('--fill',ratio)
    else node.style.transform='scaleX('+ratio+')'
  }
}


// ui/mining.js






let vein,previousMine
function openMine(s,data){
  if(data.actions[s.active]?.skill==='mining')vein=s.active
  else vein=Object.keys(data.actions).find(k=>data.actions[k].skill==='mining')
  previousMine=''
}
function pickShop(s,data){
  const pick=data.mining.picks[s.pick],next=data.mining.picks[s.pick+1]
  const locked=next&&level(s.xp.mining,false,'mining')<next.level
  return `<div class="pickShop">${icon('pick',36)}<div><b>${pick.name} pickaxe</b><small>${next?'Next · '+next.name+' pickaxe · Mining '+next.level+' · '+next.speed+'% shorter swings':'Fully upgraded'}</small></div>
    ${next&&!next.price?'<button data-page="workshop" data-prof="mining">Toolwright</button>':next?`<button data-upgrade="${s.pick+1}" ${locked||s.copper<next.price?'disabled':''}>Upgrade ${coins(next.price,false)}</button>`:''}</div>`
}
function drawMine(s,data,visible){
  const rank=level(s.xp.mining,false,'mining'),cap=data.skills.mining.cap
  if(!visible)return
  const guild=professionRank(s,data,'mining').current
  const key=[vein,guild.name,s.active,s.running,rank,s.pick,s.counts[vein],s.items[vein],s.items.pebble,s.xp.mining,s.town.follower].join('/')
  if(previousMine===key)return
  previousMine=key
  const a=data.actions[vein],active=s.active===vein,working=active&&s.running
  const locked=rank<a.level,ms=miningPeriod(a,s,data),m=veinMastery(s.counts[vein],data)
  const pick=data.mining.picks[s.pick],place=data.mining.locations[a.district]
  const veins=workBoard(s,data,'mining',{entries:Object.entries(data.actions).filter(([,v])=>v.skill==='mining'),attr:id=>`data-vein="${id}" title="${data.mining.locations[data.actions[id].district]}"`,selected:vein})
  const finds=Object.entries(data.mining.finds).map(([id,w])=>`<span title="${data.items[id].description}">${icon(data.items[id].icon,31)}${data.items[id].name} <b>${s.items[id]&&data.items[id].bound?'Found':w/100+'%'}</b></span>`).join('')
  el('mining').innerHTML=`${professionHeading(s,data,'mining')}
    <div class="mineLayout">
      <section class="workList">${veins}</section>
      <section class="frame veinView">
        <div class="mineScene district${a.district}">${icon(a.icon,150)}${s.items.pebble?'<span class="mole" title="Pebble">'+icon(data.items.pebble.icon,48)+'</span>':''}<h2>${place}</h2></div>
        <div class="mineInfo">
          <div class="between"><h2>${data.items[vein].name}</h2><span>${icon('bag')} ${fmt(s.items[vein],false)} in bag</span></div>
          <div class="between"><span>1 ore · +${rank===cap?0:workXP(a,guild)} XP</span><span>${(ms/1000).toFixed(1)}s per swing</span></div>
          <div class="track" role="progressbar" aria-label="Mining progress" aria-valuenow="0"><i id="mineFill" data-vein-id="${vein}"></i></div>
          <button class="wide ${working?'stop':'primary'}" data-route="${vein}" ${locked?'disabled':''}>${locked?'Requires Mining '+a.level:working?'Pause mining':active?'Resume mining':a.name}</button>
          ${workCounts(s,data,'mining',vein)}
          <button class="wide" data-plan-batch="${vein}">Add to queue</button>
          <div class="between"><b>Mastery ${m.rank} / ${data.mining.mastery.length-1}</b><small>${m.next?s.counts[vein]+' / '+m.next+' swings':'Max mastery'}</small></div>
          <div class="track"><i style="width:${m.progress*100}%"></i></div>
          <small>${m.bonus}% double ore · +5% per mastery rank</small>
          <div class="finds">${finds}</div>
          <div class="between"><span>${icon('pick',25)} ${pick.name} pickaxe</span><button data-page="city">Highmere smith</button></div>
        </div>
      </section>
    </div>`
}
function selectVein(id){vein=id}


// ui/classes.js



const sigils={
  pierce:'M3 21 20 4M12 5 21 3 19 12M4 13 10 7M11 20 17 14',
  rain:'M3 5 9 11 3 17M9 5 15 11 9 17M15 5 21 11 15 17',
  sunder:'M2 22 9 15M4 11 13 20M7 13 17 3 22 2 21 7 11 17',
  cyclone:'M5 6Q16 -3 22 11Q12 2 6 12ZM18 17Q7 27 2 13Q12 22 18 12Z',
  ember:'M12 2C14 9 23 10 19 18Q12 26 5 18Q2 12 8 8L9 13Q14 9 12 2ZM12 14 10 18 13 21 15 18Z',
  storm:'M12 2 4 14 12 13 9 23 21 8 13 9 16 2Z'
}
function emblem(job){
  return `<span class="emblem ${job.effect}"><svg width="26" height="26" viewBox="0 0 24 24" shape-rendering="crispEdges" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sigils[job.effect]}"/></svg></span>`
}
function describe(job){
  return job.damage+'% damage'+(job.targets>1?' to each enemy':' to one enemy')+' · '+job.cooldown/1000+'s cooldown'
}




function heroSummary(s,d,key){
  const {xp,health,hp,slots}=heroStats(s,d,key)
  const {rank,goal,ratio}=xpProgress(xp,s.options.virtual,'adventuring')
  return `<div class="heroVitals"><div class="between"><b>Combat ${rank}</b><small>${goal?fmt(goal-xp,false)+' XP left':'Max level'}</small></div>
    <div class="schoolXP"><i style="width:${100*ratio}%"></i></div>
    <div class="between"><small>${hp} / ${health} HP</small><small>${slots} / ${Object.keys(d.slots).length} equipped</small></div>
    <div class="schoolXP healthLine"><i style="width:${100*hp/health}%"></i></div></div>`
}
function schoolCard(s,d,key,city){
  const c=d.classes[key],r=s.training[key],active=s.role===key,rules=d.training
  const [teacher,quote,skill,solo,pack]=rules.mentors[key]
  const lv=r?level(r.xp,false,'class'):0,next=rules.lessons[r?.rank||0],max=lv===rules.cap
  const busy=s.running&&d.actions[s.active]?.foe
  const button=(verb,label,id='',locked=false)=>`<button data-role="${key}" data-train="${verb}" data-path="${id}" ${busy||locked?'disabled':''} class="${verb==='abandon'?'':'primary'}">${label}</button>`
  const fee=s.role?rules.fee:0
  let action=''
  if(!s.role)action=button('learn','Choose '+c.name)
  else if(!city&&r&&!active)action=button('use','Switch to '+c.name)
  else if(!city)action=`<button data-page="city" data-stall="training">${active?'Visit trainer':'Learn in Highmere'}</button>`
  else if(!r)action=button('learn','Learn '+c.name+' '+coins(fee,false),'',s.copper<fee)
  else if(!active)action=button('use','Switch to '+c.name)
  else if(next)action=button('lesson',(r.rank?'Rank '+(r.rank+1)+' · +'+next[2]+'%':'Train '+skill)+' · Lv. '+next[0]+' '+coins(next[1],false),'',lv<next[0]||s.copper<next[1])
  const paths=Object.entries(c.jobs).map(([id,j])=>{
    const earned=r?.known.includes(id),trial=r?.trial===id,goal=rules.trials[j.targets]
    let control=''
    if(city&&active){
      if(earned&&id!==s.job)control=button('switch','Equip',id)
      else if(trial)control=r.progress===goal.total?button('finish','Complete trial',id):button('abandon','Abandon trial',id)
      else if(!earned&&!r.trial&&lv>=rules.trialLevel&&r.rank)control=button('start','Accept trial',id)
    }
    const mastery=masteryLevel(s.mastery[id])
    const damage=j.damage+(r?.rank?rules.lessons[r.rank-1][2]:0)+masteryPower(mastery)+buildRanks(s,id)[4]*5
    const title=j.targets===1?solo:pack
    return `<div class="discipline">${emblem(j)}<div><b>${j.name}</b> · ${earned?r.selected===id?'Selected':'Learned':trial?r.progress+' / '+goal.total:'Lv. '+rules.trialLevel}
      <small title="${describe({...j,damage})}">${j.ability} · ${damage}% × ${j.targets}${earned?' · Mastery '+mastery:''}</small></div>
      ${!earned&&(trial||city&&active)?`<small><strong>${title}</strong> · Kill ${goal.total} level ${goal.minimum}+ enemies in ${j.targets===1?'Solo':'Pack ×3'} mode in World Zones.</small>`:''}
      ${control}</div>`
  }).join('')
  return `<section class="frame profession school ${active?'enrolled':''}">
    <div class="classArt ${key}"><div><h2>${c.name}</h2><span>${active?'Active · ':''}${c.style}</span></div></div>
    <div class="lessons">
      ${r&&heroTitle(s,d,key)?'<div class="titleInk">'+heroTitle(s,d,key)+'</div>':''}
      ${r?heroSummary(s,d,key):''}
      <div class="mentor"><b>${c.passive.name} · Passive</b><small>${c.passive.text}</small></div>
      ${city?`<div class="mentor"><b>${teacher}</b><small>“${quote}”</small></div>`:''}
      ${r?`<div class="between"><b>Class ${lv} / ${rules.cap}</b><small>${max?'Max level':fmt(classCurve[lv+1]-r.xp,false)+' XP left'}</small></div><div class="schoolXP"><i style="width:${max?100:100*xpProgress(r.xp,false,'class').ratio}%"></i></div>`:''}
      <small>${c.attack} · ${r?.rank?(c.jobs[r.selected]?.ability||skill)+' · Rank '+r.rank:'Lv. 3 · '+skill}</small>
      ${action}
      ${paths}
    </div></section>`
}
function schoolRoster(s,d,city){
  return `<div class="roster">${Object.keys(d.classes).map(k=>schoolCard(s,d,k,city)).join('')}</div>`
}
function classPicker(s,d){
  el('classes').innerHTML=`<div class="skillHead"><h1>${s.role?'Hero roster · '+Object.keys(s.training).length+' / '+Object.keys(d.classes).length:'Choose your class'}</h1></div>
    <p class="rosterIntro">${s.role?'Each hero keeps their Combat XP, class training, health and gear. Your bag, coins, professions and world progress are shared. Switching heroes ends a paused encounter.':'Your first class is free. Learn the others later in Highmere.'}</p>
    <div class="rosterTools">
    ${s.role?'<button class="primary" data-page="mastery">Mastery &amp; talents</button>':''}
    ${s.running&&d.actions[s.active]?.foe?'<button data-pause-training>Pause combat to switch</button>':''}
    ${s.role?'<button data-wardrobe="yes">Class loadouts</button>':''}
    </div>
    ${schoolRoster(s,d,false)}
    <p>Class XP starts at 75% of base Combat XP, before Combat level penalties. Foes 6 levels below your class give half credit, and those 11 below give a quarter.</p>
    ${s.role?'<button data-page="back">Back to game</button>':''}`
}
function trainingQuarter(s,d){
  return `<div class="counter between"><h2>Training Quarter</h2>${coins(s.copper,false,true)}</div>
  <div class="tutorHint">${s.running&&d.actions[s.active]?.foe?'<button data-pause-training>Pause combat to train</button>':'New heroes start at Combat 1 with empty slots. Train at class level 3 and take a trial at 10. Switching heroes ends a paused encounter.'}</div>
  ${schoolRoster(s,d,true)}`
}


// ui/quests.js



const questLabels={offer:'Available',active:'In progress',ready:'Return for reward',done:'Completed'}
function questState(s,data){
  const list=Object.entries(data.quests||{}).filter(([,q])=>!q.local).map(([id,q])=>({...questStatus(s,id,q),goal:q.goal,whole:q.whole,near:questInReach(s,data,q)}))
  const active=list.filter(x=>x.stage==='active')
  return {ready:list.filter(x=>x.stage==='ready').length,active,offer:!active.length&&list.some(x=>x.stage==='offer'&&x.near)}
}
function questBadge(s,data){
  const {ready,active,offer}=questState(s,data)
  el('questBadge').textContent=ready?ready+' ready':active.length>1?active.length+' active':active.length?questTally(active[0],active[0].count).replaceAll(' ',''):offer?'!':'✓'
}
// A quest can be handed in, or nothing is accepted and a new one is within reach.
function questsWaiting(s,data){
  const {ready,offer}=questState(s,data)
  return ready>0||offer
}
const questGate=(d,q)=>{const need=questNeeds(d,q);return d.skills[need.skill].name+' '+need.level}
// Every quest is one bar. Its story and reward open on click, and choices last until the game is reloaded.
const questFolds=new Map()
function foldQuest(button){
  const open=button.getAttribute('aria-expanded')!=='true',panel=button.parentElement.nextElementSibling
  questFolds.set(button.dataset.questFold,open)
  button.setAttribute('aria-expanded',String(open))
  if(panel)panel.hidden=!open
}
function chapterMap(s,d){
  const open=questFolds.get('road')??false,keys=Object.keys(d.campaign),due=keys.some(key=>{const p=regionProgress(s,d,key);return p.complete&&!p.claimed})
  return `<section class="roadMap questCard"><div class="questBar"><button class="questFold" data-quest-fold="road" aria-expanded="${open}">
      ${icon('scroll',36)}<span class="questName"><b>The Bell Road</b><small>${due?'A seal is ready to claim':'Main story · Zone by zone'}</small></span>
      <span class="questPrize"></span><span class="questState">${s.seals.length} / ${keys.length} seals</span><i class="runArrow" aria-hidden="true"></i></button></div>
    <div class="questBody" ${open?'':'hidden'}><p>${s.quests.road==='done'?'Finish either starting road to continue to Amber Downs. Both roads remain playable.':'Start with The Last Cart Home. Then choose Briarwood Vale or Redstone Reach.'} At Combat 26, start Claws on the Line in Highmere for the Eastern Marches. At Combat 41, accept A Sun Below in Highmere for the Northroad.</p>
    <div class="roadStops">${Object.entries(d.campaign).map(([key,c])=>{
      const p=regionProgress(s,d,key)
      const next=d.quests[p.next],early=next&&!questInReach(s,d,next)
      const stage=next?questStatus(s,p.next,next).stage:'done',status=stage==='offer'&&early?'locked':stage
      return `<button data-preview="${key}" class="${p.claimed?'sealed':status}" title="View ${d.zones[key].name} in World Zones">
        <img class="pixel" src="art/${d.zones[key].art}.png" alt="">
        <b>${d.zones[key].name}</b>
        <small>${p.claimed?'◆ Sealed':p.complete?'Claim seal':stage==='offer'&&early?questGate(d,next):status==='locked'?'Locked story':p.story+' / '+c.steps.length+' quests'}</small></button>`
    }).join('')}</div></div></section>`
}
function questCard(s,data,id,vendor,asking,first){
  const q=data.quests[id],{stage,count}=questStatus(s,id,q)
  const keeper=data.city.vendors[q.vendor],item=data.items[q.item],target=data.actions[q.actions[0]]
  const talk=asking===id
  const chapter=q.chapter||(q.zone?data.campaign[q.zone].steps:['copper','tinBell','ironBell'])
  const line=q.line||(q.zone?data.zones[q.zone].name:id==='road'?'The Bell Road':'Bren’s forge')
  const step=id==='road'?'Prologue':(chapter.indexOf(id)+1)+' / '+chapter.length
  const action=stage==='offer'?'accept':stage==='ready'?'claim':''
  const key=(vendor||'board')+'-'+id,open=talk||(questFolds.get(key)??first),pay=coins(q.copper,false)+' '+icon(item.icon,22)+' '+q.quantity
  return `<article class="questCard ${stage}">
    <div class="questBar"><button class="questFold" data-quest-fold="${key}" aria-expanded="${open}">
      ${icon(q.icon,36)}<span class="questName"><b>${q.title}</b><small>${q.objective} · ${questTally(q,count)}</small></span>
      <span class="questPrize">${pay}</span><span class="questState">${questLabels[stage]}</span><i class="runArrow" aria-hidden="true"></i></button>
    ${action?`<button class="primary" data-quest="${id}" data-verb="${action}" ${vendor?'':'data-board="true"'}>${action==='accept'?'Accept quest':'Claim reward'}</button>`:''}
    ${stage==='active'?`<button class="primary" data-objective="${id}">${q.destination} →</button>`:''}
    ${stage==='active'?`<div class="questTrack"><i style="width:${100*count/q.goal}%"></i></div>`:''}</div>
    <div class="questBody" ${open?'':'hidden'}>
    <small>${keeper.keeper} · ${keeper.name} · ${line} · ${step}</small>
    <blockquote>“${talk?q.answer:q[stage]}”</blockquote>
    <small>${data.skills[target.skill].name} Lv. ${target.foe?.level||target.level}</small>
    <div class="questPay">${stage==='done'?'Received':'Reward'} ${pay} × ${item.name}</div>
    <div class="questChoices">
    ${vendor?`<button data-ask="${id}">${talk?'Back to conversation':q.question}</button>`:`<button data-page="city" data-stall="${q.vendor}">Talk to ${keeper.keeper.split(' ')[0]}</button>`}
    </div></div></article>`
}
function questPanel(s,data,vendor,asking){
  const order=['ready','active','offer','done']
  const quests=Object.keys(data.quests).filter(id=>!data.quests[id].local&&(!vendor||data.quests[id].vendor===vendor))
    .map(id=>({id,stage:questStatus(s,id,data.quests[id]).stage})).filter(q=>q.stage!=='locked')
    .sort((a,b)=>order.indexOf(a.stage)-order.indexOf(b.stage))
  const early=quests.filter(q=>q.stage==='offer'&&!questInReach(s,data,data.quests[q.id])).sort((a,b)=>questNeeds(data,data.quests[a.id]).level-questNeeds(data,data.quests[b.id]).level)
  const live=quests.filter(q=>q.stage!=='done'&&!early.includes(q)),done=quests.filter(q=>q.stage==='done')
  const cards=(rows,lead)=>rows.map((q,i)=>questCard(s,data,q.id,vendor,asking,!!lead&&!i)).join('')
  const later=early.length?`<section class="laterQuests"><h2>Later quests</h2>${early.map(({id})=>{const q=data.quests[id];return `<div>${icon(q.icon,28)}<b>${q.title}</b><small>${q.line||(q.zone?data.zones[q.zone].name:data.city.name)}</small><span>${questGate(data,q)}</span></div>`}).join('')}</section>`:''
  if(vendor)return live.length?`<div class="questList">${cards(live)}</div>`:''
  return `<div class="questList">${chapterMap(s,data)}${cards(live,true)||'<p>No new quests at your level yet. Keep training and check back.</p>'}</div>
    ${later}
    ${done.length?`<details class="chronicle"><summary>Completed quests · ${done.length}</summary><div class="questList">${cards(done)}</div></details>`:''}`
}

function regionBanner(s,d,key,p){
  const c=d.campaign[key],q=d.quests[p.next]
  let hint='Story complete · Finish the remaining hunts below.'
  if(q){
    const status=questStatus(s,p.next,q)
    hint=status.stage==='locked'?'First finish '+q.requires.map(k=>d.quests[k].title).join(' or '):
      q.title+' · '+(status.stage==='active'?status.count+' / '+q.goal:status.stage==='offer'&&!questInReach(s,d,q)?questGate(d,q):questLabels[status.stage])
  }
  return `<div class="sealBanner">
    ${key==="zenith"&&s.quests.zenith3==="done"?'<button class="wide" data-page="dungeons">The Sunless Court · Adventuring 60 →</button>':''}
    <div class="between"><strong>${icon('seal',23)} ${p.claimed?'Sealed':p.complete?'Seal ready':p.done+' / '+p.total+' objectives'}</strong>
    <small>Story ${p.story} / ${c.steps.length} · Hunts ${p.done-p.story} / ${p.goals.length}</small></div>
    <div class="questTrack"><i style="width:${100*p.done/p.total}%"></i></div>
    <div class="between"><span>${p.complete?(p.claimed?'Seal collected':'All objectives complete'):hint}</span>
    ${p.complete&&!p.claimed?`<button class="primary" data-seal-zone="${key}">Claim seal ${coins(c.purse,false)}</button>`:`<button data-page="city" data-stall="quests">${p.claimed?'Quest log':'Quests · Seal '+coins(c.purse,false)}</button>`}</div>
  </div>`
}


// ui/city.js











let stall,mode,batch,asking
function openCity(data,initial){
  asking=null
  stall=initial||Object.keys(data.city.vendors)[0]
  mode='buy'
  batch='1'
}
function stockRow(s,data,id,local=null,side=null){
  return marketItem(s,data,id,local||stall,side||mode,local?'1':batch,local)
}
function marketItem(s,data,id,stall,mode,batch,local){
  const item=data.items[id],price=tradePrice(data,stall,id,mode,s)
  const full=mode==='buy'&&(!roomFor(s,data,id)||s.overflow[id])
  const kept=mode==='sell'&&protectedItem(s,id)
  const max=kept||full?0:Math.min(item.recipe?1-s.items[id]:Infinity,tradeLimit(s,price,id,mode))
  const n=batch==='max'?max||1:Number(batch)
  const label=mode==='buy'?'Buy':'Sell'
  const detail=item.slot?summary(data,item):item.description
  return `<div class="marketRow tier${item.rarity}">
    ${tryTile(s,data,id,38)}
    <div><b>${item.name}</b><small>${detail}</small>
      <small>In bag ×${fmt(s.items[id],false)} · ${coins(price,false)} each</small></div>
    <button data-trade="${id}" ${local?`data-counter="${local}" data-side="${mode}"`:''} data-count="${n}" aria-label="${label} ${item.name} ×${n}" ${n>max?'disabled':''}>
      ${kept?'Protected':full?(s.overflow[id]?"Collect overflow":"Bag full"):label+" ×"+fmt(n,false)+coins(n*price,false)}</button>
  </div>`
}
function drawCity(s,data){
  const archiveOpen=el('city').querySelector?.('.chronicle')?.open
  const city=data.city,board=stall==='quests',shop=city.vendors[stall]||city.vendors.goods
  // Gear far above your level stays off the shelf until you are close to it.
  const reach=level(s.xp.adventuring,false,'adventuring')+10,later=id=>(data.items[id].requiredCombat||1)>reach
  const soon=mode==='buy'?Object.keys(shop.stock).filter(later).map(id=>data.items[id].requiredCombat):[]
  const ids=mode==='buy'?Object.keys(shop.stock).filter(id=>!later(id)):Object.keys(s.items).filter(k=>s.items[k]&&tradePrice(data,stall,k,mode,s))
  const choices=['1','5','10','max'].map(q=>`<button data-batch="${q}" aria-pressed="${batch===q}">${q==='max'?'Max':'×'+q}</button>`).join('')
  const hint=mode==='sell'?'Worn items and starter gear stay with you.':'Prices below each item are per unit.'
  el('city').innerHTML=`<article class="frame market">
    <div class="cityArt" style="background-image:linear-gradient(transparent 46%,#0d0a08ed),url(art/${city.art}.png)">
      <button class="square" data-page="back" aria-label="Leave city">${icon('x')}</button>
      <h1>${city.name}</h1><span>${stall==="training"?"Training Quarter":"Market Square"}</span></div>
    ${stall==="training"?trainingQuarter(s,data):board?`${questPanel(s,data)}`:`

    ${questPanel(s,data,stall,asking)}
    <div class="counter between"><h2>${shop.keeper}</h2>${coins(s.copper,false,true)}</div>
    ${stall==='goods'&&mode==='buy'?bagOffer(s,data):''}
    ${shop.gear&&mode==='buy'?pickShop(s,data)+'<button class="wide" data-page="workshop">Highmere toolwright · All professions</button>':''}
    <div class="tradeTools between"><div>${['buy','sell'].map(k=>`<button data-mode="${k}" aria-pressed="${mode===k}">${k==='buy'?'Buy':'Sell'}</button>`).join('')}</div>
    <div>${choices}</div></div>
    ${mode==='sell'?'<button class="wide" data-bulk="yes">Sell by rarity</button>':''}
    <div class="marketList">${ids.map(id=>stockRow(s,data,id)).join('')}</div>
    <p>${ids.length?'':'No '+(shop.gear?'equipment':'materials')+' to sell. '}${soon.length?'New gear for Combat '+Math.min(...soon)+' arrives when you reach Combat '+(Math.min(...soon)-10)+'. ':''}${hint}</p>`}
  </article>`
  if(board&&archiveOpen)el('city').querySelector('.chronicle').open=true
}
function cityClick(b,s,data,game){
  const d=b.dataset
  if(d.ask){
    asking=asking===d.ask?null:d.ask
    drawCity(s,data)
    return true
  }
  if(d.stall)asking=null
  if(d.stall||d.mode||d.batch){
    if(d.stall)stall=d.stall
    if(d.mode)mode=d.mode
    batch=d.batch||'1'
    drawCity(s,data)
    return true
  }
  return tradeClick(d,s,data,game,stall,mode)
}
function tradeClick(d,s,data,game,stall,mode){
  const id=d.trade||d.acceptTrade
  if(!id)return false
  const n=Number(d.count),item=data.items[id]
  const value=tradePrice(data,stall,id,mode,s)*n
  if(d.trade && ((mode==='sell'&&(s.options.confirmSell||item.rarity>=3))||n>1)){
    const verb=mode==='buy'?'Buy':'Sell'
    modal(verb+' '+item.name+'?',`<div class="item">${icon(item.icon,42)}${item.name} ×${fmt(n,false)}</div>
      <p class="between">${mode==='buy'?'You pay':'You receive'} ${coins(value,false)}</p>
      <div class="buttons"><button data-close>Cancel</button>
      <button class="primary" data-accept-trade="${id}" ${d.counter?`data-counter="${stall}" data-side="${mode}"`:''} data-count="${n}">Confirm ${mode==='buy'?'purchase':'sale'}</button></div>`)
    return true
  }
  if(d.acceptTrade)el('dialog').close()
  if(!d.counter)batch='1'
  if(game.trade(stall,id,mode,n))toast((mode==='buy'?'Bought ':'Sold ')+item.name+' ×'+fmt(n,false))
  else toast('Check your balance and bag quantity.')
  return true
}


// ui/hud.js






function drawHud(s,data,skill){
  const n=v=>fmt(v,s.options.compact)
  const xp=s.xp[skill],{rank,goal,ratio}=xpProgress(xp,s.options.virtual,skill)
  if(rank===data.skills[skill].cap){
    el('hudXP').textContent='Max level'
  }
  el('hudIcon').innerHTML=icon('ui-'+skill,34)
  el('hudSkill').textContent=data.skills[skill].name
  if(rank!==data.skills[skill].cap)el('hudXP').textContent=n(xp)+(goal?' / '+n(goal):'')+' XP'
  el('rank').textContent=rank
  el('nowbar').dataset.hue=skill
  el('rank').title='Level '+rank
  el('rank').style.setProperty('--arc',(rank===data.skills[skill].cap?360:ratio*360)+'deg')
  bar('hudFill',rank===data.skills[skill].cap?1:ratio)
  const a=data.actions[s.active]
  el('zone').textContent=a?.place?a.place:a?.skill==='mining'?data.mining.locations[a.district]:a&&!a.foe?data.region:s.zone?(data.zones[s.zone]||data.dungeons[s.zone]).name:data.region
  if(!a || !s.running){
    el('rates').textContent=s.defeat?'Defeated · Retry when ready':a?'Activity paused':'No active training'
    return
  }
  if(a.fort){
    const left=fortSteps(s,data,a),goal=data.fort.stages[a.rank-1].steps
    el('rates').textContent=Math.floor(100-100*left/goal)+'% built · '+timeText(left*a.durationMs-s.elapsed)+' left'
    return
  }
  if(a.foe?.rare){el('rates').textContent='Rare encounter · One victory per sighting';return}
  if(a.inputs){
    el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+(a.skill==='cooking'?' batches/h · ':' crafts/h · ')+n(s.counts[s.active])+' completed'
    return
  }
  if(a.skill==='enchanting'){el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+' gathers/h';return}
  if(a.skill==='woodcutting'){el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+' chops/h';return}
  if(a.skill==='herbalism'){el('rates').textContent=n(Math.floor(3600000/workPeriod(a,s,data)))+' gathers/h';return}
  if(a.skill==='fishing'){
    const casts=Math.floor(3600000/workPeriod(a,s,data))
    el('rates').textContent=n(casts)+' casts/h'
    return
  }
  if(a.skill==='mining'){
    const perHour=Math.floor(3600000/miningPeriod(a,s,data))
    el('rates').innerHTML=`<span>${icon(a.icon,20)}${n(perHour)} swings/h</span>`
    return
  }
  const count=Math.floor(3600000/killPeriod(a,s.xp[a.skill],attributes(s.equipped,data,s),s.size))
  const rate=rewards(a,count)
  el('rates').innerHTML=`
    <span>${coins(rate.copper,s.options.compact)} /h</span>`+
    Object.entries(rate.items).map(([id,q])=>`<span title="${data.items[id].name}">${icon(data.items[id].icon,19)}+${n(q)}/h</span>`).join('')
}

function lootLog(history,data,finds) {
  const events=history.filter(r=>data.actions[r.id].foe)
  const highlights=finds.map(id=>`<div class="between">${lootLabel(data,id)}<small>${lootSource(data,id)?.foe.name||''}</small></div>`).join('')
  modal('Loot history',`<p>Last 12 Rare or better drops</p>
    <div class="lootSheet">${highlights||'<small>Your first rare find will appear here.</small>'}</div>
    <p>Recent hunts this session</p>`+
    (events.length?events.map(r=>`<div class="item"><small>${r.time}</small>
    ${Object.entries(r.items).map(([id,q])=>lootLabel(data,id,q)).join(' ')}
    <strong>${coins(r.copper)}</strong></div>`).join(''):'<p>No kills recorded yet.</p>'))
}


// systems/offline.js
// Gross gains and consumed inputs are separate so a mine → smelt chain stays legible.
function catchUp(state,now,advance) {
  const away=Math.max(0,now-state.savedAt)
  const applied=Math.min(away,state.options.cap*3600000)
  state.savedAt=now
  if(state.raids?.active){
    const raid=advance(applied)
    return raid?{away,applied,raid,log:[],used:{},collected:raid.items,stopped:!state.raids.active}:null
  }
  if(!state.running)return null
  const deaths=state.deaths,orders=state.scheduled?state.queue.length:0
  const log=[],used={},collected={}
  const gain=advance(applied,(result,inputs,food)=>{
    if(result){
      log.push(result)
      for(const [id,n] of Object.entries(result.items))collected[id]=(collected[id]||0)+n
      for(const [id,n] of Object.entries(inputs||{}))used[id]=(used[id]||0)+n*(result.consumed??result.count)
    }
    for(const [id,n] of Object.entries(food||{}))used[id]=(used[id]||0)+n
  })
  return {away,applied,gain,log,used,collected,deaths:state.deaths-deaths,orders,remaining:state.queue.length,
    stopped:!state.running,dish:state.food,meals:state.food==='ration'?0:used[state.food]||0,
    foodUsed:used.ration||0,defeat:state.defeat}
}


// ui/adventure.js










const cycles=a=>Math.floor(3600000/duration(a))
function routeCards(data) {
  return Object.entries(data.actions).filter(([,a])=>a.skill==='wayfinding'&&!a.region).map(([id,a])=>`
    <article class="frame route" id="card-${id}">
      <div class="scene" style="background-image:url(art/${a.icon}.png)">
        <span class="timing">${icon('clock',15)} ${duration(a)/1000}s</span>
      </div>
      <div class="routeContent">
        <h3>${a.name}</h3><p>${a.description}</p>
        <div class="rewards" id="pay-${id}"></div>
        <button data-route="${id}" id="btn-${id}" class="primary">Start</button>
      </div>
    </article>`).join('')
}
function updateTimer(s,data) {
  const a=data.actions[s.active]
  if(a?.foe){
    const speed=fightStats(a.foe,s.xp[a.skill],attributes(s.equipped,data,s)).swing
    el('timer').textContent=isResting(s.hunt)?'Resting':s.hunt.respawn?(a.siege?'Wave clear':a.rooms?'Room clear':'Victory'):((speed-s.elapsed)/1000).toFixed(1)+'s'
    timerFill(el('progress'),s.elapsed,speed,!s.hunt.respawn)
    return
  }
  const period=a?workPeriod(a,s,data):1
  if(a?.skill==='cooking'&&!el('cooking').hidden&&el('cookFill')?.dataset.recipe===s.active)timerFill(el('cookFill'),s.elapsed,period,true)
  if((a?.skill==='herbalism'||a?.skill==='alchemy'||a?.skill==='woodcutting'||a?.skill==='carpentry'||a?.skill==='enchanting')&&!el(a.skill).hidden){
    const fill=el(a.skill+'Fill')
    if(fill?.dataset.recipe===s.active)timerFill(fill,s.elapsed,period,true)
  }
  if(a?.skill==='jewels' && !el('jewels').hidden && el('jewelFill')?.dataset.recipe===s.active)timerFill(el('jewelFill'),s.elapsed,period,true)
  if(a?.skill==='smithing' && !el('smithing').hidden && el('smithFill')?.dataset.recipe===s.active)timerFill(el('smithFill'),s.elapsed,period,true)
  if(a?.skill==='fishing'&&!el('fishing').hidden&&el('fishFill')?.dataset.shoal===s.active)timerFill(el('fishFill'),s.elapsed,period,true)
  if(a?.skill==='mining' && !el('mining').hidden && el('mineFill')?.dataset.veinId===s.active)timerFill(el('mineFill'),s.elapsed,period,true)
  el('timer').textContent=a?((period-s.elapsed)/1000).toFixed(1)+'s':''
  timerFill(el('progress'),a?s.elapsed:0,period,Boolean(a))
  if(a?.skill==='wayfinding') timerFill(el('btn-'+s.active),s.elapsed,period,true,true)
}
function showAdventure(s,data,history,hourly=false) {
  const a=data.actions[s.active], compact=s.options.compact
  const total=s.xp.wayfinding
  const {rank,goal,ratio}=xpProgress(total,s.options.virtual,'wayfinding')
  const limit=data.skills.wayfinding.cap
  if(!el('home').hidden){
    el('dungeonList').innerHTML=dungeonCards(s,data)
    el('regionWork').innerHTML=workBoard(s,data,'wayfinding',{entries:Object.entries(data.actions).filter(([,v])=>v.region),
      attr:id=>`data-area-key="${data.actions[id].region}" data-gather-site="yes" title="${data.actions[id].place} · ${data.zones[data.actions[id].region].name}"`,selected:s.active})
  }
  el('wallet').innerHTML=coins(s.copper,compact,true)
  el('level').innerHTML=rank+' <em>/ '+limit+'</em>'
  el('xp').textContent=fmt(total,compact)+(goal?' / '+fmt(goal,compact):'')+' XP'
  el('xp').title=fmt(total,false)+' total XP'
  el('percent').textContent=Math.floor(100*ratio)+'%'
  el('needed').textContent=goal?fmt(goal-total,compact):'Max'
  el('rate').textContent=goal&&a?.skill==='wayfinding'&&s.running?fmt(rewards(a,cycles(a)).xp,compact):'0'
  bar('levelBar',ratio)
  el('current').textContent=a?(s.defeat?'Defeated · ':s.running?'':'Paused · ')+a.name:'Idle · Find an activity'
  el('follow').title=a?'View current activity':'Find an activity'
  el('pause').hidden=!a
  el('pause').innerHTML=icon(s.running?'pause':'play',16)
  el('pause').title=s.running?'Pause activity':'Resume activity'
  el('pause').setAttribute('aria-label',el('pause').title)
  updateTimer(s,data)
  for(const [id,route] of Object.entries(data.actions)){
    if(route.skill!=='wayfinding'||route.region)continue
    const selected=id===s.active,active=selected&&s.running
    const pay=rewards(route,hourly?cycles(route):1)
    el('card-'+id).classList.toggle('selected',active)
    const b=el('btn-'+id)
    const label=active?'Pause':selected?'Resume':'Start'
    if(b.dataset.label!==label){
      b.dataset.label=label
      b.innerHTML=icon(active?'pause':'play',14)+label
    }
    el('pay-'+id).innerHTML=`<span class="xp">${icon('star',19)}${goal?'+'+fmt(pay.xp,compact)+' XP':'Max level'}</span>
      ${coins(pay.copper,compact)}
      ${Object.entries(pay.items).map(([k,n])=>`<span class="drop" title="${data.items[k].description}">${icon(data.items[k].icon,19)}${fmt(n,compact)} ${data.items[k].name}${n>1?'s':''}</span>`).join('')}`
  }
  const recent=el('recent'),top=recent.scrollTop
  recent.innerHTML=history.length?history.map(r=>`<div class="entry"><time>${r.time}</time><span>${data.actions[r.id].name} ${r.count>1?'×'+fmt(r.count,compact):''}</span><b>+${fmt(r.xp,compact)} XP</b>${coins(r.copper,compact)}</div>`).join(''):
    `<div class="empty">${icon('book',26)}<span>${s.running?'Your first results will appear here.':'Start a route to record your rewards.'}</span></div>`
  if(top)recent.scrollTop=top
}
function visitReport({key,hits,copper,joined},d){
  const pet=d.wildlife.habitats[key]
  return `<p>${pet.event} ×${hits} · ${coins(copper,false,true)}
    ${joined?'<strong>'+pet.name+' joined you! Visit Guild Hall → Companions.</strong>':''}</p>`
}
function welcome(result,data) {
  const {away,applied,log,used,collected,deaths,orders,remaining,stopped}=result
  const rows=table=>Object.entries(table).filter(([,n])=>n).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)
    .map(([k,n])=>`<div class="item tier${data.items[k].rarity}">${icon(data.items[k].icon,24)}${data.items[k].name}<strong>× ${fmt(n,false)}</strong></div>`).join('')||'<small>None</small>'
  if(result.raid){
    const r=result.raid
    return modal('Welcome back',`<p>${data.raids[r.id].name} · ${timeText(applied)}${applied<away?' (offline cap)':''}</p>
      <section class="awayStep"><b>${r.count} victories · ${r.losses} defeats</b> ${coins(r.copper,false,true)}
      ${rows(r.items)}${result.honours.map(id=>'<p>Title earned · '+data.achievements[id].title+'</p>').join('')}</section>
      <button data-page="raids" class="primary wide">View expedition</button>`)
  }
  const actions=log.map(g=>{
    const a=data.actions[g.id],local=g.readyQuest&&Object.values(data.quests||{}).find(q=>q.title===g.readyQuest)?.local
    return `<section class="awayStep"><div class="between"><b>${a.foe&&!a.rooms?a.foe.name:a.name}</b> <span>${fmt(g.count,false)} ${a.siege?'won':a.rooms?'clears':a.foe?'defeated':a.fort?'steps built':'completed'}</span></div>
      <small>${data.skills[a.skill].name} +${fmt(g.xp,false)} XP ${g.after>g.before?' · Level '+g.before+' → '+g.after:''}</small>
      ${g.forge?'<small>Blacksmithing +'+fmt(g.forge.xp,false)+' XP'+(g.forge.after>g.forge.before?' · Level '+g.forge.before+' → '+g.forge.after:'')+'</small>':''}
      ${g.built?'<strong class="plus">'+g.built.name+' · Level '+g.built.rank+' finished</strong>':''}
      ${a.rooms&&g.count?'<small class="plus">+'+fmt(g.count*(a.heroic?2:1),false)+(a.siege?' battle':' dungeon')+' marks</small>':''}
      ${g.classXP?'<small>'+g.className+' +'+fmt(g.classXP,false)+' XP'+(g.trialReady?' · Trial complete':'')+'</small>':''}
      ${g.profession?.stars?'<small class="plus">+'+g.profession.stars+' mastery ★ '+g.profession.unlocks.join(' · ')+'</small>':''}
      ${g.profession?.extra?'<small>Mastery · +'+g.profession.extra+' included in loot</small>':''}
      ${g.profession?.copper?'<small>Mastery commission · '+coins(g.profession.copper,false,true)+'</small>':''}
      ${g.masteryXP?'<small>'+g.path+' mastery +'+fmt(g.masteryXP,false)+' XP</small>':''}
      ${g.wildlife?visitReport(g.wildlife,data):''}
      ${g.sighting?'<p>Rare tracks · '+g.sighting+' awaits in World Zones.</p>':''}
      ${g.readyQuest?'<p>Quest ready in '+(local?data.provinces[local].town:'Highmere')+' · '+g.readyQuest+'</p>':''}
      ${prizeSummary(g,data)}</section>`
  }).join('')
  modal('Welcome back',`<p>Away for ${timeText(away)}${applied<away?' · Offline cap '+timeText(applied):''}</p>
    <div class="between"><b>+${fmt(log.reduce((n,g)=>n+g.xp,0),false)} XP</b>${coins(log.reduce((n,g)=>n+g.copper,0),false,true)}<b>Deaths · ${deaths}</b></div>
    ${result.honours?.length?'<button class="wide" data-folio="titles">Titles unlocked · '+result.honours.map(id=>data.achievements[id].title).join(', ')+'</button>':''}
    ${orders?'<p>Queue · '+(orders-remaining)+' / '+orders+' steps finished'+(remaining&&stopped?' · Stopped. Check the queue.':'')+'</p>':''}
    ${result.defeat?'<p class="loss">'+defeatText(result.defeat,data)+'</p>':''}
    ${actions||'<p>No completed actions.</p>'}
    ${log.some(g=>g.overflow)?'<p>Extra drops are safe in Inventory overflow.</p>':''}
    <h3>Collected</h3>${rows(collected)}
    <h3>Consumables &amp; materials used</h3>${rows(used)}
    <button class="primary wide" data-close>Continue</button>`)
}


// ui/sidebar.js










// Skills by what you do, then four places. Everything else is a tab inside its place.
const skillGroups=[
  ['Fight',['adventuring','wayfinding']],
  ['Gather',['woodcutting','mining','fishing','herbalism']],
  ['Make',['carpentry','smithing','cooking','alchemy','jewels','enchanting']]
]
const skillPages={adventuring:'hunts',wayfinding:'home'}
const placeTabs={
  world:[['data-world="yes"','ui-world','World zones','map'],['data-page="dungeons"','ui-dungeons','Dungeons','dungeons'],['data-page="fort"','ui-carpentry','Larkhold','fort'],['data-page="raids"','boss-crown.png','Raids &amp; bosses','raids']],
  bag:[['data-page="inventory"','ui-inventory','Inventory','inventory'],['data-page="equipment"','ui-equipment','Equipment','equipment'],['data-page="workshop"','anvil','Profession tools','workshop'],['data-page="armory"','book','Armory','armory'],['data-page="finds"','ui-quest','Loot history','finds']],
  town:[['data-page="city" data-stall="quests"','ui-quest','Quests','quests'],['data-page="city" data-stall="forge"','ui-smithing','Ember &amp; Anvil','forge'],['data-page="city" data-stall="goods"','ui-city','Trading Post','goods'],['data-page="city" data-stall="training"','ui-adventuring','Training Quarter','training'],['data-page="hall" data-wing="orders"','ui-quest','Guild Hall','orders'],['data-page="hall" data-wing="charters"','shop','Charters','charters'],['data-page="hall" data-wing="house"','ui-city','My home','house'],['data-page="hall" data-wing="pets"','pet-fishing','Companions','pets']],
  hero:[['data-page="journey"','compass','My journey','journey'],['data-page="beginner"','book','Beginner guide','beginner'],['data-page="classes"','helm','Heroes','classes'],['data-page="mastery"','ui-gem','Talents','mastery'],['data-page="guild"','ui-trophy','Profession mastery','guild'],['data-page="legacy"','ui-trophy','Legacy','legacy'],['data-page="awards"','seal','Achievements &amp; Titles','awards'],['data-page="journal"','ui-book','Journal','journal'],['data-page="stats"','ui-book','Statistics','stats'],['data-page="unlocks"','lock','Unlocks','unlocks'],['data-page="rates"','star','Session rates','rates']]
}
const placePages={fort:'world',dungeons:'world',raids:'world',inventory:'bag',equipment:'bag',workshop:'bag',city:'town',hall:'town',journey:'hero',beginner:'hero',classes:'hero',mastery:'hero',guild:'hero',legacy:'hero',journal:'hero',awards:'hero',stats:'hero',unlocks:'hero',rates:'hero',armory:'bag',finds:'bag',settings:'settings',skills:'skills'}
// Each place in the menu unfolds into its tabs. One is open at a time and the choice lasts until reload.
let openPlace=''
function drawPlaces(){
  for(const key of Object.keys(placeTabs)){
    el('sub-'+key).hidden=key!==openPlace
    el('place-'+key).setAttribute('aria-expanded',String(key===openPlace))
  }
}
// Returns true when the click only folds or unfolds, so the page behind stays put.
function foldPlace(key){
  const drawer=el('rail').classList.contains('open'),open=openPlace===key
  const fold=open&&(drawer||document.body.dataset.place===key)
  openPlace=fold?'':key
  drawPlaces()
  if(openPlace)el('sub-'+key).scrollIntoView?.({block:'nearest'})
  return fold||drawer
}
function placeOf(page,map){
  return page==='hunts'?(map?'world':'adventuring'):page==='home'?'wayfinding':placePages[page]||page
}
function markPlace(page,{map,stall,wing}){
  const place=placeOf(page,map),node=el('places'),tabs=placeTabs[place]
  const here=page==='city'?stall:page==='hall'?wing:page==='hunts'?'map':page
  node.hidden=!tabs
  document.body.dataset.place=place
  if(tabs){
    const markup=tabs.map(([attr,key,name,id])=>`<button ${attr} ${id===here?'class="active" aria-current="page"':''}>${icon(key,22)}${name}</button>`).join('')
    if(node.dataset.shown!==markup){
      node.dataset.shown=markup
      node.innerHTML=markup
      node.querySelector?.('.active')?.scrollIntoView?.({block:'nearest',inline:'center'})
    }
  }
  for(const b of document.querySelectorAll('.navSub button'))b.classList.toggle('active',!!tabs&&b.dataset.sub===place+'/'+here)
  for(const b of document.querySelectorAll('#nav button[data-group],#quick button')){
    const group=b.dataset.group
    b.classList.toggle('active',group===place||group==='skills'&&!tabs&&place!=='settings')
  }
}
function navigation(data){
  const skill=id=>{
    const {name}=data.skills[id]
    return `<button title="${name}" aria-label="${name}" data-page="${skillPages[id]||id}" data-group="${id}" class="navSkill" id="nav-${id}">${icon('ui-'+id,28)}<span class="navLabel">${name}</span><small id="lv-${id}"></small><i id="xp-${id}"></i></button>`
  }
  const place=(key,attr,title,label)=>`<button id="place-${key}" ${attr} data-group="${key}" data-fold-place="${key}" aria-expanded="${key===openPlace}" aria-controls="sub-${key}" title="${title}">${label}<i class="runArrow" aria-hidden="true"></i></button>
    <div class="navSub" id="sub-${key}" ${key===openPlace?'':'hidden'}>${placeTabs[key].map(([to,art,name,id])=>`<button ${to} data-sub="${key}/${id}">${icon(art,20)}${name}</button>`).join('')}</div>`
  return `<div class="brand"><img src="art/compass.png" alt="" width="42" height="42"><div><span id="brandName">${data.title}</span><small>REALMS OF AELVAR</small></div></div>
    <button id="profile" data-page="classes" title="Hero roster and specializations"></button>
    ${globalThis.document?.getElementById('trialLink')?.hidden?'<a class="exitTrial" href="./">Bellvault test · Exit ↗</a>':''}
    <button id="finder"  data-find-game="yes" title="Quick find (Ctrl + K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Quick find<kbd>/</kbd></button>
    ${skillGroups.map(([title,ids])=>`<h3>${title}</h3>`+ids.filter(id=>data.skills[id]).map(skill).join('')).join('')}
    <h3>Places</h3>
    ${place('world','data-world="yes"','World zones, dungeons and raids',icon('ui-world',28)+' World')}
    ${place('bag','data-page="inventory"','Inventory, equipment and tools',icon('ui-inventory',28)+' Bag &amp; gear <small id="navCount"></small>')}
    ${place('town','data-page="city" data-stall="quests"','Quests, shops, guild hall and home',icon('ui-city',28)+' Highmere <small id="questBadge"></small>')}
    ${place('hero','data-page="journey"','Journey, heroes, talents and records',icon('helm',28)+' Hero')}
    <div class="railTools">
      <button id="saveNow" title="Save game" aria-label="Save game">${icon('save',24)}</button>
      <button data-command="guide" title="Guide" aria-label="Guide">${icon('book',24)}</button>
      <button id="patches" data-command="patches" title="Patch notes" aria-label="Patch notes">${icon('scroll',24)}</button>
      <button id="adminButton" hidden data-command="admin" title="Admin panel · F8" aria-label="Admin panel">${icon('seal',24)}</button>
      <button id="gear" data-page="settings" data-group="settings" title="Settings" aria-label="Settings">${icon('gear',24)}</button>
    </div>
    <span id="saved" role="status">Starting…</span>`
}
function updateSidebar(s,d){
  el('adminButton').hidden=!isKeeper()
  const c=d.classes[s.role],job=c?.jobs[s.job]
  const training=s.training[s.role],trial=c?.jobs[training?.trial]
  const target=trial&&d.training.trials[trial.targets]
  const passed=!!trial&&training.progress===target.total
  const sub=trial?(passed?'Trial complete':(trial.targets===1?'Solo':'Pack')+' Lv. '+target.minimum+'+ · '+training.progress+'/'+target.total):c?'Lv. '+xpProgress(training.xp,false,'class').rank+' · '+c.style:'Wayfarer'
  el('profile').innerHTML=`<span class="portraitMini ${s.role||'hunter'}"></span><span>${job?.name||c?.name||'Choose class'}${heroTitle(s,d)?'<small class="titleInk">'+heroTitle(s,d)+'</small>':''}<small>${sub}</small></span>${s.legacy?.mount?mountArt(s.legacy.mount,30):icon('right',14)}${passed?'<em class="alertBar">Return to trainer</em>':''}`
  // A finished trial leads straight to the trainer.
  Object.assign(el('profile').dataset,passed?{page:'city',stall:'training'}:{page:'classes',stall:''})
  for(const [id,skill] of Object.entries(d.skills)){
    const {rank,ratio,goal}=xpProgress(s.xp[id],s.options.virtual,id)
    const capped=rank===(skill.cap||(s.options.virtual?balance.virtualMax:balance.maxLevel))
    el('xp-'+id).style.setProperty('--earned',(capped?100:100*ratio)+'%')
    el('lv-'+id).textContent=rank
    el('nav-'+id).classList.toggle('training',!!s.running&&d.actions[s.active]?.skill===id)
    el('nav-'+id).title=skill.name+' · '+(capped?'Max level':(goal-s.xp[id]).toLocaleString('en-US')+' XP to level '+(rank+1))
  }
  el('place-world').classList.toggle('training',!!s.raids.active)
  el('navCount').textContent=stackCount(s)+'/'+capacity(s,d)+(Object.keys(s.overflow).length?' !':'')
}
// Red marks things worth opening: better gear, a full bag, and quests to take or hand in.
function markAlerts(s,d){
  const better=upgradeWaiting(s,d),full=bagIsFull(s,d),quest=questsWaiting(s,d)
  const mark=(query,on)=>{for(const b of document.querySelectorAll(query))b.classList.toggle('alertDot',on)}
  mark('#nav [data-group=bag],#places [data-page=equipment],.navSub [data-page=equipment],[data-best=balanced]',better)
  mark('#quick [data-group=bag]',better||full)
  mark('#places [data-page=inventory],.navSub [data-page=inventory]',full)
  mark('#quick [data-group=town],#places [data-stall=quests],.navSub [data-stall=quests]',quest)
  el('navCount').classList.toggle('alertPill',full)
  el('questBadge').classList.toggle('alertPill',quest)
}

function skillReport(s,d,key,mode){
  const skill=d.skills[key],stats=mode==='stats'
  const {rank,goal}=xpProgress(s.xp[key],s.options.virtual,key)
  const actions=Object.entries(d.actions).filter(([,a])=>stats?a.skill===key:(a.gate||a.skill)===key)
  const requirement=a=>a.required||a.foe?.level||a.level||1
  const rows=actions.sort(([x,a],[y,b])=>stats?s.counts[y]-s.counts[x]:requirement(a)-requirement(b)).map(([id,a])=>{
    const needed=requirement(a)
    const result=stats?fmt(s.counts[id],false):rank<needed?fmt(skillCurve(key)[needed]-s.xp[key],false)+' XP left':a.province&&standing(s,d,a.province).rank<2?'Trusted required':a.foe?.rare&&s.tracks[a.zone]!==-1?'Find rare tracks':a.quest&&s.quests[a.quest]!=='done'?'Quest required':a.plan&&!s.items[a.plan]?'Needs plans':'Unlocked'
    const picture=a.rooms?'boss-crown.png':a.foe?a.foe.art+'.png':a.icon
    return `<div class="reportRow">${icon(picture,24)}<span>${a.rooms?a.name:a.foe?.name||a.label||a.name}<small>${stats?(a.rooms?'Clears':a.foe?'Kills':'Completions'):'Level '+needed}</small></span><b>${result}</b></div>`
  }).join('')
  const picker=Object.keys(d.skills).map(id=>`<button data-record-skill="${id}" aria-pressed="${id===key}">${icon('ui-'+id,22)}${d.skills[id].name}</button>`).join('')
  modal(skill.name+(stats?' statistics':' unlocks'),`<div class="folioTabs">${picker}</div><div class="reportTop">Level ${rank} · ${fmt(s.xp[key],false)} XP<br>${goal&&rank!==skill.cap?fmt(goal-s.xp[key],false)+' XP to level '+(rank+1):'Max level'}</div><div class="reportRows">${rows}</div>`)
}


// ui/guides.js



// Guides made of short sections. Each entry is an icon, a title and its points.
const share=n=>Math.round(n*100)+'%'
function guideSections(sections){
  return `<div class="guideList">${sections.map(([key,title,points,extra=''])=>`<section><h3>${icon(key,26)}${title}</h3><ul>${points.map(p=>`<li>${p}</li>`).join('')}</ul>${extra}</section>`).join('')}</div><button class="primary wide" data-close>Got it</button>`
}
function combatGuide(){
  const every=balance.regenPeriod/1000+' seconds',pace=[['0–5','100%'],['6–10','60%'],['11–15','30%'],['16+','10%']]
  return guideSections([
    ['ui-world','Start a hunt',[
      'Press <b>Change zone</b>, pick an enemy and your hero keeps fighting it, even while you are away.',
      'Each hunt opens at the enemy’s Combat level and stays open.',
      'The danger label shows how one minute without food would go: Favourable, Risky or Deadly.'
    ]],
    ['helm','Your attacks',[
      'Both sides attack on their own timer. The bar under each health bar shows the next attack.',
      'Your special ability is used by itself when it is ready.',
      `Critical hits deal double damage or more. Agility raises the chance. Arcanists use Intelligence.`,
      'Attacks can miss or be dodged. Enemies above your level hit harder.'
    ]],
    ['dish-chowder','Health and food',[
      `You heal ${share(balance.regen)} every ${every}, up to ${balance.regenCap} HP, and ${share(balance.victoryHeal)} after each win.`,
      `<b>Auto</b> eats for you at ${balance.eatAt.filter(Boolean).map(n=>n+'%').join(', ').replace(/, (?=[^,]*$)/,' or ')} health. You can turn it off.`,
      `You can eat once every ${balance.foodDelay/1000} seconds.`,
      `Trail rations heal ${share(balance.rationPart)} of your health. Cooked meals heal a set amount.`,
      `With no food, or with Auto off, you rest after a fight that leaves you below ${share(balance.restBelow)} health.`,
      'You eat after a hit, so one very big hit can still defeat you.'
    ]],
    ['ui-trophy','If you lose',[
      'The hunt stops and your health is restored. You keep everything you earned.',
      'A dungeon starts again from the first room.',
      'Try better food, better gear or an easier enemy.'
    ]],
    ['star','Combat XP',[
      'Fight near your own level. Enemies far below you give less XP, but the same loot.',
      'Your class level trains separately.'
    ],`<table><thead><tr><th scope="col">Levels above the enemy</th>${pace.map(([gap])=>`<td>${gap}</td>`).join('')}</tr></thead><tbody><tr><th scope="row">XP you get</th>${pace.map(([,xp])=>`<td><b>${xp}</b></td>`).join('')}</tr></tbody></table><small>Above Combat 60, your level counts as 60.</small>`],
    ['bag','Loot',[
      'Every kill gives materials and a chance of one piece of gear.',
      'The odds are the same on every kill, online or away. <b>Full loot table</b> lists them.',
      '<b>Loot history</b> keeps your last 12 Rare or better finds.'
    ]],
    ['ui-dungeons','Packs and bosses',[
      '<b>Pack ×3</b> means three enemies attack at once, and each one pays its own reward.',
      'Each zone has a boss at the top of its level range. Bosses fight alone and repeat until you stop.'
    ]],
    ['ui-book','Reading the screen',[
      'DPS is the health you remove per second, including the wait between fights.',
      'The bar at the top estimates your hourly rewards.',
      'Pause keeps your place. Starting another activity ends the fight and clears the combat log.'
    ]]
  ])
}
const guidePages={
  adventuring:['Adventuring guide',[
    ['compass','Travel',[
      'Start a route and your hero repeats it, even while you are away.',
      'Pause keeps your progress. Changing routes starts a new timer.'
    ]],
    ['scroll','Pick a route',[
      '<b>Scouting</b> earns XP faster. <b>Deliveries</b> earn more coins.',
      'Switch to <b>Per hour</b> to compare what each route earns.'
    ]],
    ['ui-dungeons','What it opens',[
      'Hollowdeep Mine opens at Adventuring 10.',
      'The Sunken Belfry opens at Adventuring 20.',
      'The dungeon guide lists the rest.'
    ]],
    ['book','Keep track',[
      'Your Journal shows finished routes and level milestones.',
      'Settings has the time limit for progress while away.'
    ]]
  ]],
  dungeons:['Dungeon guide',[
    ['ui-dungeons','How a run works',[
      'Clear every room, then beat the final boss for a chest and Combat XP.',
      'Regular rooms have three enemies. Minibosses and bosses fight alone.',
      'Pausing keeps your room. Losing or switching activity starts the run over.'
    ]],
    ['compass','When they open',[
      'Hollowdeep Mine: Adventuring 10.',
      'The Sunken Belfry: Adventuring 20.',
      'Moonfall Observatory: Adventuring 30, after clearing both dungeons above.',
      'The Bellvault: Adventuring 40, after the quest Let It Rest.',
      'The Amber Cellar: Combat 50, after the quest Prune the Crown.',
      'The Sunless Court: Adventuring 60, after the quest Let Evening Fall.'
    ]],
    ['ui-equipment','Before you enter',[
      'Your Combat level and gear decide how strong you are inside.',
      'Open <b>Enemy abilities</b> first. Matching resistance weakens specials by up to 50%.',
      'Pack cooked meals. Bosses are hard to survive without them.',
      'A run far below your Combat level gives less XP.'
    ]],
    ['ui-trophy','Heroic and marks',[
      'Clear a dungeon on Normal once to unlock Heroic.',
      'Normal pays one mark. Heroic pays two and has its own loot.',
      'Heroic boss specials hit harder when you are at half health or lower.',
      'Spend marks at the quartermaster on class armour for any of your heroes.'
    ]]
  ]],
  fort:['Larkhold guide',[
    ['ui-world','Finding it',[
      'Reach Adventuring 20, then ask Bren in Highmere about The Fire That Went Out.',
      'All your heroes share the fort.'
    ]],
    ['ui-carpentry','Building',[
      'Pay the gold, planks and bars for a level. Your hero then builds it, even while you are away.',
      'You can pause or do something else. Finished steps are kept.',
      'Every step gives Carpentry and Blacksmithing XP.'
    ]],
    ['ui-city','What comes first',[
      'The <b>Great hall</b> must reach a level before the other buildings can.',
      'Level 1 needs Carpentry and Blacksmithing 20, level 2 needs 35 and level 3 needs 50.'
    ]],
    ['ui-trophy','What you get',[
      '<b>Barracks:</b> 2, 4 or 6% more Combat XP from hunts and dungeons.',
      '<b>Kitchen:</b> cooked meals heal 2, 4 or 6% more.',
      '<b>Workshop:</b> every 50th, 25th or 17th craft of each recipe uses no materials.',
      '<b>Storehouse:</b> 4, 8 or 12 more bag slots.',
      '<b>Watchtower:</b> each level opens a harder fort battle, at Combat 20, 35 and 50.',
      '<b>Battles:</b> win every wave for planks, bars and one mark, with a chance of gear. Bring cooked meals from Combat 35.'
    ]]
  ]],
  apothecary:['Herbalism and Alchemy',[
    ['ui-herbalism','Gather herbs',[
      'Each region has its own herbs. Pick one to see what it brews.'
    ]],
    ['ui-alchemy','Brew potions',[
      '<b>Plan batch</b> gathers and brews in one queue.',
      '<b>Fury</b> raises damage.',
      '<b>Guard</b> lowers the damage you take.',
      '<b>Renewal</b> heals you every five seconds.'
    ]],
    ['helm','Use them in fights',[
      'Each hero picks one potion to use by itself.',
      'A potion lasts three minutes of combat. The next one starts after that.',
      'Potions work together with the bonus from meals.',
      'Losing a fight ends the potion.'
    ]]
  ]],
  cooking:['Cooking guide',[
    ['ui-fishing','Get ingredients',[
      'Catch fish, or hunt wolves, boars, bears and lizards for meat.'
    ]],
    ['ui-cooking','Cook',[
      'A recipe repeats until you run out of ingredients.',
      'Cooking the same dish often gives a chance of a second serving.',
      'Look under <b>Specials</b> for recipes from Mira, the Trading Post and Red Jack.'
    ]],
    ['dish-chowder','Eat',[
      'Put a dish in your food slot. Your hero eats it by itself when hurt.',
      'Trail rations take over when the dish runs out.'
    ]],
    ['star','Well Fed',[
      'Some dishes add damage for two minutes of combat.',
      'Eating another one replaces the bonus and restarts the time.',
      'Losing a fight ends it.'
    ]]
  ]],
  fishing:['Fishing guide',[
    ['ui-fishing','Cast your line',[
      'Pick a fish and start. Each cast catches one, even while you are away.',
      'Looking at another fish does not stop what you are doing.'
    ]],
    ['star','Mastery',[
      'Each fish has five ranks, at 25, 100, 250, 500 and 1,000 casts.',
      'Every rank raises the chance of a second fish.'
    ]],
    ['bag','Use your catch',[
      'Cook fish into meals, or pack them into trail rations.',
      'Sell spare fish and moon pearls at the Trading Post in Highmere.'
    ]]
  ]],
  mining:['Mining guide',[
    ['ui-mining','Dig',[
      'Pick a vein and press <b>Mine</b>. Each swing gives ore and XP.',
      'Better veins open as you level, up to Dragonstone at 60.'
    ]],
    ['star','Mastery',[
      'Each vein has five ranks, at 25, 100, 250, 500 and 1,000 swings.',
      'Every rank adds a 5% chance of double ore.',
      'Gems have their own chance on every swing, even while you are away.'
    ]],
    ['ui-smithing','Use your ore',[
      'Smelt it in Blacksmithing or cut it into stones in Jewelcrafting.',
      'Sell spare ore and gems at the Trading Post.',
      'Buy a better pickaxe at Ember & Anvil. You keep it for good.'
    ]]
  ]],
  timber:['Woodcutting and Carpentry',[
    ['ui-woodcutting','Your first planks',[
      'Chop six Ash logs in Briarwood Vale.',
      'Saw them into three planks.',
      'Turn the planks into a longbow, staff or bulwark.'
    ]],
    ['ui-carpentry','Bigger projects',[
      '<b>Plan batch</b> on a finished item queues every step for you.',
      'Later designs need two woods and a metal bar or a cut stone.',
      'Press any ingredient to see where it comes from.'
    ]],
    ['anvil','Better tools',[
      'A better axe gives extra logs.',
      'A better handsaw sometimes saves your materials.'
    ]]
  ]],
  enchanting:['Enchanting guide',[
    ['ui-enchanting','Get dust',[
      'Gather Veil Dust, or break down spare gear.',
      'Six dust make a Lumen Shard. Four shards make a Night Core.',
      '<b>Plan batch</b> queues any missing materials for you.'
    ]],
    ['ui-equipment','Enchant your gear',[
      'Make a rune, then bind it to a slot you have gear in.',
      'The enchant stays on the slot, so new gear in that slot has it too.',
      'An empty slot gives no bonus. Each hero has their own enchants.',
      'A higher rank replaces a lower one.'
    ]]
  ]],
  jewels:['Jewelcrafting guide',[
    ['ui-jewels','Your first ring',[
      'Start with copper: cut ore into stones, then add a smelted bar.',
      '<b>Plan batch</b> on the Dawn Band queues the mining, cutting and smelting.'
    ]],
    ['star','Mastery',[
      'Every tenth cut of a stone gives one extra.',
      'After 50 cuts, every fifth cut does.'
    ]],
    ['ui-mining','Rare gems',[
      'Mining sometimes finds emeralds and rubies. Fishing sometimes finds moon pearls.',
      'Use them under <b>Rare gems</b>.'
    ]],
    ['helm','Wear it',[
      'Your heroes share all jewellery. Each needs the Combat level shown on it.'
    ]]
  ]],
  smithing:['Blacksmithing guide',[
    ['ui-mining','Smelt',[
      'Two ore make one bar.',
      'One copper bar and one tin bar make bronze.',
      'Materials are only used when a craft finishes.'
    ]],
    ['ui-smithing','Forge gear',[
      'You get better quality after 10, 30, 75, 150 and 300 crafts of a recipe.',
      'Some designs also need hides, brushes, barbs or scales from hunts.',
      'Look for those in Briarwood Vale and Redstone Reach.'
    ]],
    ['scroll','Special plans',[
      'Rimefang, Brasshide and Varrok can drop plans.',
      'A plan opens its recipe for good. That gear always has the same quality.'
    ]]
  ]],
  hall:['Highmere guide',[
    ['ui-city','Guild projects',[
      'Pick a guild and plan the supplies it still needs.',
      'Run the queue, then deliver from your bag.',
      'You cannot deliver an item that is locked or needed by your queue.'
    ]],
    ['star','What you get',[
      'Charters and housing last for good and help all your heroes.',
      '<b>Companions</b> shows where pets are found. Take one along with you.'
    ]]
  ]],
  guild:['Mastery guide',[
    ['star','Earn stars',[
      'Repeat an activity to earn up to five stars in it.',
      'Stars from different activities add up for that profession.'
    ]],
    ['ui-trophy','Bonuses',[
      'The total unlocks lasting bonuses, starting with your next action.',
      'They also count in the queue and while you are away.'
    ]]
  ]],
  city:['Highmere guide',[
    ['ui-quest','Quests',[
      'Accept a quest first. Only what you do after that counts, also while away.',
      'Come back here to claim the reward.',
      'Finish The Last Cart Home to start either of the first two roads.'
    ]],
    ['ui-smithing','Shops',[
      '<b>Ember & Anvil</b> trades gear. <b>Trading Post</b> trades materials, food and bags.',
      'Pick Buy or Sell and an amount. Max uses all your coins or items.',
      'Selling Rare or better gear always asks first.',
      'Your hero keeps working while you shop.'
    ]],
    ['seal','Region seals',[
      'Finish a region’s story and hunts to earn its seal. Earlier hunts count.',
      'Claim each seal once under World zones.'
    ]]
  ]],
  raids:['Raid guide',[
    ['boss-crown.png','World bosses',[
      'Your active hero fights alone.',
      'Every fifth win brings a stronger boss with double rewards.'
    ]],
    ['ui-dungeons','The Ember Spire',[
      'Clear The Sunless Court on Normal first.',
      'Bring all three heroes at Combat 60, each with a weapon and a specialization.',
      'Everyone recovers 35% health between bosses.'
    ]],
    ['helm','Tactics',[
      'Choose a tactic under each hero before you start.',
      'The Vanguard takes direct hits. Boss specials hit everyone.',
      'The Arcanist heals the whole team when casting.'
    ]],
    ['ui-book','Good to know',[
      'Raids have their own health and give no XP. Food and potions are not used.',
      'Losing or running out of time stops the repeat.',
      'Switching activity ends the attempt. You keep earlier rewards.'
    ]]
  ]],
  legacy:['Legacy guide',[
    ['seal','Factions',[
      'Past hunts, gathering and dungeon clears raise your rank. Claim each rank here.',
      '<b>Trusted</b> opens a legendary quest for the matching hero.',
      '<b>Sworn</b> unlocks a mount.'
    ]],
    ['anvil','Specializations',[
      'Each profession can specialize at level 30.',
      'Train it with actions of level 20 or higher.',
      'You can switch paths without losing progress.'
    ]],
    ['ui-trophy','Account',[
      'Account ranks are shared by all your heroes. Collect them there.'
    ]]
  ]],
  classes:['Hero guide',[
    ['helm','Your three heroes',[
      'Rangers use bows, Vanguards melee weapons and Arcanists staffs and wands.',
      'Each hero has their own Combat level and gear.',
      'Only the active hero earns Combat XP. Pause before you switch.'
    ]],
    ['star','Specializations',[
      'Single-target heroes strike one enemy for extra damage.',
      'Area heroes hit every enemy in a pack.',
      'The special is used by itself each time it is ready.',
      'Your class bonus is always on. See it under Equipment.'
    ]],
    ['ui-adventuring','Solo or pack',[
      'In a pack, every enemy still standing attacks you.',
      'You are paid for each kill, and heal once the whole pack is down.'
    ]]
  ]],
  gear:['Equipment guide',[
    ['ui-equipment','Wear gear',[
      'Press a slot to see what fits, or let <b>Equip Best</b> choose.',
      'Each hero needs the Combat level shown. Weapons also need the right class.',
      'Anyone can wear any armour. What you take off goes back to your bag.'
    ]],
    ['helm','What the stats do',[
      '<b>Strength:</b> damage for Vanguards.',
      '<b>Agility:</b> damage and critical chance for Rangers and Vanguards.',
      '<b>Intelligence:</b> damage and critical chance for Arcanists.',
      '<b>Spell Power:</b> damage for Arcanists.',
      '<b>Stamina:</b> 10 health per point.',
      '<b>Armour:</b> lowers damage taken, by up to 75%.'
    ]],
    ['star','Quality',[
      'Uncommon to Epic gear from fights has a quality from 1% to 100%.',
      'Higher quality adds critical chance and critical damage.',
      'At 95% or more it locks by itself. A perfect roll has a gold border.',
      'Legendary gear always has the same stats.'
    ]],
    ['bag','Your bag',[
      'Copies stack. Equipping takes the best one and selling takes the worst.',
      'A full bag loses nothing. Extras wait in overflow until you make room.',
      'Sell spare gear at Ember & Anvil.'
    ]],
    ['ui-dungeons','Find more',[
      'Any enemy can drop gear. The loot table shows the exact odds.',
      'Every finished dungeon gives one piece.'
    ]]
  ]]
}
const guideNames={fort:'fort',dungeons:'dungeons',alchemy:'apothecary',herbalism:'apothecary',cooking:'cooking',fishing:'fishing',mining:'mining',woodcutting:'timber',carpentry:'timber',
  enchanting:'enchanting',jewels:'jewels',smithing:'smithing',hall:'hall',guild:'guild',city:'city',raids:'raids',legacy:'legacy',classes:'classes',inventory:'gear',equipment:'gear',home:'adventuring'}
// Pages without their own guide show the one for the last skill you looked at.
function guideFor(page,skill){
  const name=guideNames[page]||(skill==='hunts'?'':guideNames[skill]||'adventuring')
  if(!name)return ['Combat guide',combatGuide()]
  const [title,sections]=guidePages[name]
  return [title,guideSections(sections)]
}


// ui/beginner.js






// First steps read saved progress only. Nothing here is stored in the save or pays a reward.
const hiddenKey='ithra.firstStepsHidden'
let stepsHidden=null,shownSteps='',shownWords=''
function stepsAreHidden(){
  if(stepsHidden===null)try{stepsHidden=localStorage.getItem(hiddenKey)==='yes'}catch{stepsHidden=false}
  return stepsHidden
}
function hideSteps(hidden=true){
  stepsHidden=hidden
  try{localStorage.setItem(hiddenKey,hidden?'yes':'no')}catch{/* The choice still lasts for this visit. */}
}
// The cheapest Rare weapon at Ember & Anvil that this hero can already use.
function firstWeapon(s,d){
  const rank=level(s.xp.adventuring,false,'adventuring')
  return Object.keys(d.city.vendors.forge.stock).filter(id=>{
    const item=d.items[id]
    return item.weapon&&item.weaponRole===s.role&&item.rarity>=3&&(item.requiredCombat||1)<=Math.max(5,rank)
  }).map(id=>({id,name:d.items[id].name,price:tradePrice(d,'forge',id,'buy',s)})).sort((a,b)=>a.price-b.price)[0]
}
// Shop armour for slots that are empty or still hold starter gear, cheapest first.
function firstArmour(s,d){
  const rank=level(s.xp.adventuring,false,'adventuring')
  return Object.keys(d.city.vendors.forge.stock).filter(id=>{
    const item=d.items[id],worn=d.items[s.equipped[item.slot]]
    return ['head','hands','chest','off'].includes(item.slot)&&(!worn||worn.starter)&&(item.requiredCombat||1)<=Math.max(5,rank)
  }).map(id=>({id,name:d.items[id].name,price:tradePrice(d,'forge',id,'buy',s),owned:s.items[id]>0})).sort((a,b)=>b.owned-a.owned||a.price-b.price)[0]
}
// What to do when the shop price is out of reach: the nearest quest or sale first, then a hunt.
function waysToEarn(s,d,short){
  const rank=level(s.xp.adventuring,false,'adventuring'),ways=[]
  const quests=Object.entries(d.quests).filter(([,q])=>!q.local&&!q.whole).map(([id,q])=>({id,q,...questStatus(s,id,q),need:questNeeds(d,q)}))
    .filter(x=>x.stage==='ready'||(x.stage==='active'||x.stage==='offer')&&level(s.xp[x.need.skill],false,x.need.skill)>=x.need.level)
    .sort((a,b)=>a.need.level-b.need.level)
  const quest=['ready','active','offer'].map(stage=>quests.find(x=>x.stage===stage)).find(Boolean)
  const spare=upgradeWaiting(s,d)?0:saleOffer(s,d,1,'gear').total
  const pays=quest?' (pays '+coins(quest.q.copper)+')':''
  if(quest?.stage==='ready')ways.push({text:'claim '+quest.q.title+pays,label:'Claim reward',go:'data-page="city" data-stall="quests"'})
  else if(spare>=short)ways.push({text:'sell spare gear for '+coins(spare),label:'Sell spare gear',go:'data-bulk="yes"'})
  else if(quest?.stage==='active')ways.push({text:'finish '+quest.q.title+' · '+questTally(quest.q,quest.count)+pays,label:'Go to quest',go:'data-objective="'+quest.id+'"'})
  else if(quest)ways.push({text:'accept '+quest.q.title+pays,label:'Open quests',go:'data-page="city" data-stall="quests"'})
  const prey=Object.entries(d.zones).flatMap(([zone,z])=>z.hunts.map(key=>({zone,...d.monsters[key]})))
    .filter(foe=>!foe.boss&&!foe.elite&&foe.level<=rank).sort((a,b)=>b.copper-a.copper)[0]
  if(prey){
    const kills=Math.ceil(short/prey.copper)
    ways.push({text:'hunt '+(kills<=200?'about '+kills+' ':'')+(kills===1?prey.name:prey.plural)+' ('+coins(prey.copper)+' each)',label:'Go hunting',go:'data-hunts-key="'+prey.zone+'"'})
  }
  return ways
}
// A shop step names the price. When the hero cannot pay, it says how much is missing and where to earn it.
function buying(s,d,offer,reason){
  const short=offer.price-s.copper,shop=' at Ember & Anvil in Highmere. '
  if(short<=0)return {text:'Buy '+offer.name+' for '+coins(offer.price)+shop+reason,go:'data-page="city" data-stall="forge"'}
  const ways=waysToEarn(s,d,short),plan=ways.map(way=>way.text).join(', or ')
  return {...ways[0],also:ways[1],later:true,
    text:offer.name+' costs '+coins(offer.price)+shop+'You need '+coins(short)+' more: '+plan+'.'}
}
function firstSteps(s,d){
  const piece=firstArmour(s,d)
  const held=s.equipped[s.role==='ranger'?'ranged':'main'],offer=firstWeapon(s,d),owned=!!offer&&s.items[offer.id]>0
  const combat=level(s.xp.adventuring,false,'adventuring'),road=questStatus(s,'road',d.quests.road)
  const made=skill=>Object.entries(d.actions).some(([id,a])=>a.skill===skill&&s.counts[id])
  const count=(id,goal)=>Math.min(goal,s.counts[id])+' / '+goal
  return [
    {title:'Choose your class',text:'Ranger shoots, Vanguard fights up close and Arcanist casts spells. You can recruit the other two later.',go:'data-page="classes"',icon:'helm',done:!!s.role},
    {title:'Put on your gear',text:'Press Equip Best, then confirm. You start with a jerkin and boots. Do it again whenever enemies drop something better.',go:'data-page="equipment"',icon:'ui-equipment',done:combat>=5||road.stage==='ready'||road.stage==='done'||Object.entries(s.equipped).some(([slot,id])=>id&&slot!=='main'&&slot!=='ranged')},
    {title:'Accept The Last Cart Home',text:'Mira in Highmere has your first quest. Kills count once you accept it.',go:'data-page="city" data-stall="quests"',icon:'ui-quest',done:road.stage!=='offer'},
    {title:'Defeat 5 wolves in Briarwood Vale',text:'Press Hunt next to Timber Wolf. Your hero then keeps fighting by themselves.',go:'data-hunts-key="vale"',icon:'wolf.png',note:road.stage==='active'?road.count+' / 5':'',done:road.stage==='ready'||road.stage==='done'},
    {title:'Collect your reward',text:'Return to Quests in Highmere and press Claim reward.',go:'data-page="city" data-stall="quests"',icon:'seal',done:road.stage==='done'},
    {title:'Fill your armour slots',go:'data-page="equipment"',icon:piece?d.items[piece.id].icon:'ui-equipment',done:!piece,
      ...!piece?{text:'Ember & Anvil in Highmere sells armour.'}:piece.owned?{text:piece.name+': in your bag. Press Equip Best to wear new armour.'}:buying(s,d,piece,'Armour makes the first bosses much easier.')},
    {title:'Buy a better weapon',go:'data-page="'+(owned?'equipment':'city')+'"',icon:'ui-smithing',done:!!held&&!d.items[held].starter,
      ...!offer?{text:'Ember & Anvil in Highmere sells weapons.',later:true}:owned?{text:'Your '+offer.name+' is in your bag. Press Equip Best to use it.'}:buying(s,d,offer,'You will win fights faster.')},
    {title:'Cook a meal',text:'Wolf meat makes Seared Wolf Flank. Food heals your hero in fights.',go:'data-page="cooking"',icon:'ui-cooking',done:made('cooking')},
    {title:'Mine 6 Copper ore',text:'Gathering supplies every craft. Only one activity runs at a time.',go:'data-page="mining"',icon:'ui-mining',note:count('copperOre',6),done:s.counts.copperOre>=6||made('smithing')},
    {title:'Smelt a Copper bar',text:'Two ore make one bar. Bars become weapons, armour and tools.',go:'data-page="smithing"',icon:'ui-smithing',done:made('smithing')},
    {title:'Walk an Adventuring route',text:'Adventuring levels open new routes and dungeons.',go:'data-page="home"',icon:'ui-wayfinding',done:made('wayfinding')}
  ]
}
function newcomer(s){
  return Math.max(level(s.xp.adventuring,false,'adventuring'),level(s.xp.wayfinding,false,'wayfinding'))<20
}
// A weapon the hero cannot afford yet waits while the other steps go on.
function nextStep(steps){
  return steps.find(step=>!step.done&&!step.later)||steps.find(step=>!step.done)
}
const stepButtons=step=>`<button class="primary" ${step.go}>${step.label||'Show me'}</button>${step.also?`<button ${step.also.go}>${step.also.label}</button>`:''}`
// One line under the activity bar, only for new characters.
function drawFirstSteps(s,d){
  const node=el('firstSteps'),steps=firstSteps(s,d),step=nextStep(steps),at=steps.indexOf(step)
  const show=!!step&&newcomer(s)&&!stepsAreHidden()
  node.hidden=!show
  if(!show)return
  // Coins and kill counts change often. The buttons are only replaced when they lead somewhere new.
  const words=`<small>First steps · ${at+1} of ${steps.length}</small><b>${step.title}${step.note?' · '+step.note:''}</b><span>${step.text}</span>`
  const frame=way=>`${icon(step.icon,30)}<div>${way}</div>${stepButtons(step)}<button data-page="beginner">Guide</button><button class="plain" data-command="hideSteps" title="Hide first steps" aria-label="Hide first steps">${icon('x',16)}</button>`
  if(shownSteps!==frame('')){node.innerHTML=frame(words);shownSteps=frame('')}
  else if(shownWords!==words)node.querySelector('div').innerHTML=words
  shownWords=words
}
const basics=[
  ['ui-adventuring','How the game plays','Pick something to do and your hero repeats it, even while the game is closed. When you return, you see everything you earned. Settings has the offline time limit.'],
  ['helm','One activity at a time','Your hero can fight, gather, craft or adventure, but only one at once. The bar at the top always shows what is running. Use the queue there to line up what comes next.'],
  ['ui-world','Fighting','Hunt in a region that matches your Combat level. Every kill gives XP, coins and materials, with a chance of gear. If you lose, eat better food, upgrade your gear or try an easier region. Ember & Anvil in Highmere sells weapons and armour.'],
  ['ui-equipment','Gear','A red dot on Bag & gear means you found something better. Equip Best picks the strongest gear for your class and shows it before you confirm.'],
  ['ui-inventory','Your bag','A full bag never loses items. Extras wait in overflow until you make room. Sell spare gear and materials in Highmere for coins.'],
  ['ui-mining','Gather, then make','Mining feeds Blacksmithing and Jewelcrafting. Woodcutting feeds Carpentry. Fishing and hunting feed Cooking. Herbalism feeds Alchemy.'],
  ['ui-quest','Quests','The quest board in Highmere shows work that suits your level. Accept a quest first, because only later progress counts. Finish a region’s story and hunts to claim its seal.'],
  ['ui-dungeons','Later on','Dungeons open from Adventuring 10 and world bosses from Combat 20. At 60, a team of all three heroes can raid.'],
  ['save','Saving','The game saves by itself in this browser. Export a copy in Settings now and then, so you can restore it or move to another device.']
]
function beginnerPage(s,d){
  const steps=firstSteps(s,d),left=steps.filter(step=>!step.done).length
  modal('Beginner guide',`<p>New to Ithra? Follow the first steps, then use the basics below whenever you need them.</p>
    <div class="between"><h2>First steps</h2><b>${left?steps.length-left+' / '+steps.length:'All done'}</b></div>
    <div class="stepList">${steps.map((step,i)=>`<article class="${step.done?'done':''}">${step.done?'<b class="tick">✓</b>':icon(step.icon,30)}<div><b>${i+1}. ${step.title}</b><small>${step.text}</small></div>${step.done?'<small>Done</small>':`<div class="stepWays">${stepButtons(step)}</div>`}</article>`).join('')}</div>
    ${left&&newcomer(s)&&stepsAreHidden()?'<button data-command="showSteps">Show first steps at the top again</button>':''}
    <h2>The basics</h2>
    <div class="stepList">${basics.map(([key,title,text])=>`<article>${icon(key,30)}<div><b>${title}</b><small>${text}</small></div></article>`).join('')}</div>`)
}


// ui/pages.js





function pageTitle(name){
  return `<div class="between"><h1>${icon(name==='Journal'?'book':'gear',26)}${name}</h1><button class="square" data-page="back" aria-label="Close">${icon('x')}</button></div>`
}
function journal(s,data) {
  const n=v=>fmt(v,s.options.compact)
  function milestones(id,skill){
    const targets=skill.cap?[2,5,10,20,30,40,50,skill.cap]:[2,5,10,25,50,75,balance.maxLevel,...(s.options.virtual?[balance.virtualMax]:[])]
    return `<div><h2>${icon(skill.icon,24)}${skill.name}</h2><div class="panel records">${targets.map(rank=>{
      const goal=skillCurve(id)[rank],done=s.xp[id]>=goal
      return `<div class="milestone" title="${fmt(goal,false)} XP"><div class="between">Level ${rank}
      <strong>${done?'Reached':n(s.xp[id])+' / '+n(goal)+' XP'}</strong></div>
      <div class="track"><i style="width:${Math.min(100,s.xp[id]/goal*100)}%"></i></div></div>`
    }).join('')}</div></div>`
  }
  el('journal').innerHTML=pageTitle('Journal')+`<div class="pages"><div><h2>${icon('book',24)}Activities</h2>
    <div class="panel records">${Object.entries(data.actions).map(([id,a])=>`<div class="item">${a.foe?'<img class="pixel" width="30" alt="" src="art/'+a.foe.art+'.png">':icon(a.icon,30)}${a.name}<strong>${n(s.counts[id])}</strong></div>`).join('')}
    <div class="item">${icon('helm',30)}Deaths<strong>${n(s.deaths)}</strong></div>
    <div class="item">${icon('bag',30)}Coin<strong>${coins(s.copper,s.options.compact,true)}</strong></div></div></div>
    ${Object.entries(data.skills).map(([id,skill])=>milestones(id,skill)).join('')}</div>`
}
function settings(s,status='') {
  function select(key,label,options) {
    return `<label class="between">${label}<select data-option="${key}">${options.map(([value,name])=>
      `<option value="${value}" ${value===s.options[key]?'selected':''}>${name}</option>`).join('')}</select></label>`
  }
  function toggle(key,label) {
    return `<label class="between">${label}<input type="checkbox" data-option="${key}" ${s.options[key]?'checked':''}></label>`
  }
  el('settings').innerHTML=`${pageTitle('Settings')}
   <div class="optionsBook"><section><div class="sectionTitle"><h2>Preferences</h2><i></i></div><div class="panel preferences">
   ${select('theme','Theme',[['midnight','Midnight'],['parchment','Parchment']])}
   ${toggle('compact','Compact numbers')}
   ${toggle('confirmSell','Confirm sales in the city')}

   ${select('autosave','Autosave interval',balance.saveChoices.map(n=>[n,n+' seconds']))}
   ${select('cap','Offline cap',Array.from({length:balance.capLimit+1},(_,n)=>[n,n?n+(n===1?' hour':' hours'):'Off']))}
   </div>
   ${isKeeper()?'<div class="buttons"><button class="primary" data-command="admin">Admin panel · F8</button><button data-command="debug">Debug console</button><button data-command="lockTools">Hide on this browser</button></div>':''}
   </section><section><div class="sectionTitle"><h2>Save management</h2><i></i></div>
   <div class="panel preferences"><p>Your save lives only in this browser. Make a backup before changing browsers or devices.</p>${status}
   <div class="buttons"><button class="primary" data-command="export">Back up save</button><button data-command="import">Import save</button>
   <button class="danger" data-command="reset">Hard reset</button></div></div></section></div>`
}
function exportBox(code) {
  modal('Back up save','<p>Download a backup file, or copy the code and paste it somewhere safe. To restore it, use Settings → Import save.</p><textarea id="code" aria-label="Save code" readonly></textarea><div class="buttons"><button class="primary" data-command="download">Download file</button><button data-command="copy">Copy code</button></div>')
  el('code').value=code
  el('code').select()
}
function importBox() {
  modal('Import save','<p>Choose a backup file or paste a save code. Importing replaces your current progress and preferences.</p><label class="fileChoice">Backup file <input type="file" id="codeFile" accept=".txt,text/plain"></label><textarea id="code" aria-label="Save code" placeholder="Paste code here"></textarea><p id="issue" role="alert"></p><button class="primary wide" data-command="apply">Replace current save</button>')
  el('code').focus()
}
function resetBox() {
  modal('Reset all progress?','<p>All levels, rewards and settings for this game will be erased. Type RESET to confirm.</p><input id="confirm" aria-label="Type RESET" autocomplete="off"><p id="issue" role="alert"></p><button class="danger wide" data-command="erase">Erase this save</button>')
  el('confirm').focus()
}

function patchNotes(data){
  const entries=data.patches.map(([build,date,title,art,notes],i)=>
    `<details ${i===0?'open':''}>
      <summary>${icon(art,32)}<span><small>Update ${build} · ${date}</small><b>${title}</b></span>
      ${i===0?'<em>Latest</em>':''}</summary>
      <ul>${notes.map(note=>'<li>'+note+'</li>').join('')}</ul>
    </details>`).join('')
  modal('Patch Notes',`<div class="patchList">${entries}</div>`)
  el('dialog').scrollTop=0
}


// ui/world.js






function townScene(s,d,key,p){
  const next=p.steps.find(id=>s.quests[id]!=='done')
  const id=next||p.steps[2],q=d.quests[id],index=p.steps.indexOf(id)
  const {stage,count}=questStatus(s,id,q)
  const n=p.portrait+index%2
  const portrait=`<i class="localFace" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100/3}%"></i>`
  const goal=d.actions[q.actions[0]]
  const objectiveLink=goal.region||goal.foe
    ?`<button class="wide primary" data-region-tab="${goal.foe?.rare?'explore':goal.foe?'hunts':'work'}" data-area="${key}">${goal.foe?.rare?'Follow tracks':goal.foe?'Visit hunting grounds':'Visit '+p.site} →</button>`
    :`<button class="wide primary" data-resource="${q.actions[0]}">${d.skills[goal.skill].name} Lv. ${goal.level} →</button>`
  const button=stage==='offer'?'Accept quest':stage==='ready'?'Turn in':''
  return `<div class="visit">
    <h3>${p.town}</h3><p>${p.arrival}</p>
    <div class="localTalk">${portrait}<div><b>${p.people[index%2]}</b><small>Chapter ${index+1} / 3 · ${q.title}</small></div></div>
    <blockquote>“${stage==='done'||stage==='ready'?q.done:q.offer}”</blockquote>
    ${next?`<div class="between"><b>${q.objective}</b><small>${count} / ${q.goal}</small></div>
      <div class="questTrack"><i style="width:${100*count/q.goal}%"></i></div>
      <small>${coins(q.copper,false)} · ${q.quantity} × ${p.material} · +20 reputation</small>
      ${button?`<button class="wide primary" data-local="${id}" data-verb="${stage==='offer'?'accept':'claim'}">${button}</button>`:objectiveLink}`:'<b class="plus">Local story complete</b>'}
    ${index>0?'<details><summary>Earlier chapters</summary>'+p.tales.slice(0,index).map(([title,,line])=>'<p><b>'+title+'</b> · '+line+'</p>').join('')+'</details>':''}
    </div>`
}
function northroadResources(key,d){
  if(key!=='zenith')return ''
  return '<div class="regionalLinks">'+['dragonstoneOre','koi'].map(id=>'<button data-resource="'+id+'">'+d.actions[id].name+' · Lv. 60</button>').join('')+'</div>'
}
function regionalWork(s,d,key,p){
  const a=d.actions[p.gather],running=s.running&&s.active===p.gather,locked=level(s.xp.wayfinding,false,'wayfinding')<a.level
  const r=d.actions[p.ringId]
  return `<div class="visit"><h3>${p.site}</h3>
    <div class="localTalk">${icon(d.items[p.mat].icon,42)}<div><b>${p.material} · ${s.items[p.mat]} in bag</b>
    <small>Adventuring Lv. ${a.level} · +${a.xp} XP · ${duration(a)/1000}s</small></div></div>
    <button class="wide ${running?'stop':'primary'}" data-route="${p.gather}" ${locked?'disabled':''}>${running?'Pause gathering':locked?'Requires Adventuring '+a.level:a.name}</button>
    <small>${s.counts[p.gather]} trips · ${s.tracks[key]===-1?'Rare tracks found! Open Explore.':'Each trip can uncover rare tracks.'}</small>
    <button data-page="hall" data-wing="pets">Wayfox encounter · 1 / ${d.wildlife.encounter}</button>
    <div class="regionalLinks">${[p.mine,p.fish,...d.alchemy.herbs[key],...Object.values(d.timber||{}).filter(t=>t.zone===key).map(t=>t.log)].map(id=>`<button data-resource="${id}">${icon(d.actions[id].icon,24)} ${d.actions[id].name} · Lv. ${d.actions[id].level}</button>`).join('')}</div>
    ${northroadResources(key,d)}
    <h3>Local smithing</h3><div class="localTalk">${icon(r.icon,38)}<div><b class="tier3">${p.ring}</b><small>12 × ${p.material} · 2 × ${d.items[p.metal].name}</small></div></div>
    <button class="wide" data-resource="${p.ringId}">View recipe · Blacksmithing ${r.level}</button></div>`
}
function exploreScene(s,d,key,p,rank){
  const known=s.secrets.includes(key),f=d.actions[p.rareId].foe
  const ready=s.tracks[key]===-1,locked=level(s.xp.adventuring,false,'adventuring')<f.level
  return `<div class="visit"><h3>${known?p.sites[p.answer]:'A hidden landmark'}</h3>
    ${known?'<p>'+p.secret+'</p><b class="plus">Recorded in Discoveries</b>':rank<1?'<p>Earn 30 reputation to hear a local clue.</p>':'<blockquote>“'+p.clue+'”</blockquote><div class="regionalLinks">'+p.sites.map((name,i)=>`<button data-inspect="${i}" data-area="${key}">${name}</button>`).join('')+'</div>'}
    <div class="localTalk spoor">${icon(f.art+'.png',56)}<div><b>${f.name} · Lv. ${f.level}</b><small>Rare · Solo · ${s.counts[p.rareId]} defeated</small></div></div>
    <p>${ready?p.rare[3]:'Gather at '+p.site+' for a '+(d.tracking.chance*100)+'% chance per trip. Guaranteed within '+(d.tracking.limit-(s.tracks[key]||0))+' more trips.'}</p>
    <small>One sighting stays until victory. Only one can wait here at a time.</small>
    <div class="regionalLinks"><button data-loot="${p.rareId}">Loot table</button>
    ${ready?`<button class="primary" data-hunt="${p.rareId}" ${locked?'disabled':''}>${locked?'Combat '+f.level+' required':'Track down'}</button>`:`<button data-region-tab="work" data-area="${key}">Gather →</button>`}</div></div>`
}
function localMarket(s,d,key,p,side){
  const {keeper,shop,line,stock}=p.market
  const ids=Object.keys(stock)
  if(side==='sell')ids.push(p.mat)
  const rows=ids.filter(id=>side==='buy'||s.items[id]).map(id=>stockRow(s,d,id,key,side))
  return `<div class="visit localMarket"><h3>${icon('shop',26)} ${shop}</h3>
    <p><b>${keeper}</b> · “${line}”</p>
    <div class="regionalLinks">${['buy','sell'].map(id=>`<button data-area="${key}" data-region-tab="${id}" aria-pressed="${side===id}">${id==='buy'?'Buy':'Sell'}</button>`).join('')}</div>
    <small>Trades local stock and buys ${p.material}.</small>
    <div class="marketList">${rows.join('')||'<p>No matching goods in your bag.</p>'}</div></div>`
}
function atlasScene(s,d,key,tab,hunts,banner){
  const p=d.provinces[key],z=d.zones[key],{rank,score}=standing(s,d,key)
  const next=d.standing[rank+1],combat=level(s.xp.adventuring,false,'adventuring')
  const regions=Object.entries(d.zones).filter(([,area])=>!!area.march===!!z.march&&!!area.north===!!z.north)
  const pins=regions.map(([id,area])=>{
    const t=d.provinces[id]
    const ready=t.steps.some(q=>questStatus(s,q,d.quests[q]).stage==='ready')
    const mark=[s.tracks[id]===-1?'✦':'',ready?'!':'',s.seals.includes(id)?'◆':''].join('')
    return `<button class="mapPin" style="left:${t.pin[0]}%;top:${t.pin[1]}%" data-preview="${id}" aria-pressed="${key===id}" title="${area.name} · ${t.town}">
      <i></i><span>${area.name} <strong>${mark}</strong><small>Lv. ${area.range.join('–')}</small></span></button>`
  }).join('')
  const tabs={town:'Settlement',...(p.market?{buy:'Vendor'}:{}),work:'Gather',hunts:'Hunts',explore:s.tracks[key]===-1?'Explore ✦':'Explore',rep:'Standing'}
  return `<div class="worldSpread">
    <section class="frame chart"><div class="regionalLinks"><button data-preview="vale" aria-pressed="${!z.march&&!z.north}">Heartlands</button><button data-preview="shoal" aria-pressed="${!!z.march}">Eastern Marches · 26–40</button><button data-preview="rime" aria-pressed="${!!z.north}">Northroad · 41–60</button></div><div class="mapArt" ${z.north?'style="background-image:url(art/northAtlas.png)"':z.march?'style="background-image:url(art/eastAtlas.png)"':'style="background-image:url(art/heartAtlas.png)"'}>${pins}
      ${z.march||z.north?'':'<button class="mapPin capital" style="left:50%;top:57%" data-page="city"><i></i><span>Highmere</span></button>'}
      <div class="chartRose">${icon('compass',44)}<b>${z.north?"Northroad":z.march?"Marches":"Aelvar"}</b></div></div>
      <button class="wide ferry" data-preview="${z.north?'nave':z.march?'fen':'shoal'}">${icon('compass',22)} ${z.north?'Return to Last Landing · Eastern Marches':z.march?'Ferry to Rushlight · Heartlands':'Ferry to Keelwick · Eastern Marches'} →</button>
      <div class="chartKey"><span>✦ Rare tracks</span><span>! Quest ready</span><span>◆ Sealed</span><span>Combat ${combat}</span></div>
      <div class="roadIndex">${regions.map(([id,area])=>`<button data-preview="${id}" aria-pressed="${key===id}">${area.name} <small>${area.range.join('–')}</small></button>`).join('')}</div>
    </section>
    <article class="frame localPage">
      <div class="localVista" style="background-image:linear-gradient(transparent,#0b0d0bf5),url(art/${z.art}.png)"><small>LEVEL ${z.range.join('–')} · ${p.town}</small><h2>${z.name}</h2></div>
      <div class="repBar"><div class="between"><b>${p.folk}</b><small>${d.standing[rank][0]} · ${score}${next?' / '+next[1]:''}</small></div>
      <div class="questTrack"><i style="width:${next?100*score/next[1]:100}%"></i></div></div>
      <div class="placeTabs">${Object.entries(tabs).map(([id,label])=>`<button data-region-tab="${id}" data-area="${key}" aria-pressed="${tab===id||tab==='sell'&&id==='buy'}">${label}</button>`).join('')}</div>
      ${p.market&&['buy','sell'].includes(tab)?localMarket(s,d,key,p,tab):tab==='town'?townScene(s,d,key,p):tab==='work'?regionalWork(s,d,key,p):tab==='explore'?exploreScene(s,d,key,p,rank):tab==='rep'?`<div class="visit"><h3>${p.folk}</h3>
        ${d.standing.map(([name,n,reward])=>`<p class="${score>=n?'plus':''}"><b>${name} · ${n}</b> — ${reward}</p>`).join('')}
        <small>+1 per local hunt (30 max) and gathering trip (60 max). +20 per local quest and hidden landmark. +10 per rare victory (30 max).</small><h3>${z.north?"The Missing Sun":z.march?"The Drowned Bell":"The Bell Road"}</h3>${banner}</div>`:''}
      <div class="localHunts" ${tab==='hunts'?'':'hidden'}>${hunts}${tab==='hunts'?banner:''}</div>
    </article></div>`
}


// ui/hunts.js

let placeTab='town'














let choosing=false,huntView='',previewZone=null
function viewingMap(s){return choosing||!s.zone}
function selectMap(value,zone=null,tab="town"){placeTab=tab;choosing=value;previewZone=zone;huntView=''}
const seconds=ms=>(ms/1000).toFixed(1)+'s'
function huntRewards(action,data,s) {
  const reward=rewards(action),xp=s.xp[action.skill]
  const {rank,goal}=xpProgress(xp,false,action.skill)
  const scale=combatScale(action,rank)
  return `<div class="rewards"><span class="xp" title="Fight within 5 levels for full Combat XP. Loot is unaffected.">${icon('star',18)}${goal?'+'+combatGain(action,xp,1,fortPerk(s,'barracks'))+' XP':'Max level'}${goal&&scale<1?' · '+Math.round(scale*100)+'% rate':''}</span>
    ${coins(reward.copper)}${Object.entries(reward.items).map(([id,n])=>
    `<span title="${data.items[id].description}">${icon(data.items[id].icon,21)}${data.items[id].name} ×${n}</span>`).join('')}</div>`
}
function bossRewards(foe,data){
  const pool=Object.entries(foe.loot)
  return [4,5].map(tier=>{
    const drops=pool.filter(([id])=>data.items[id].rarity===tier)
    if(!drops.length)return ''
    return `<strong class="tier${tier}">${drops.length} ${data.rarities[tier]} · ${lootChance(drops[0][1])}${drops.length>1?' each':''}</strong>`
  }).join('')
}
function zonePicker(s,data){
  const rank=xpProgress(s.xp.adventuring,false,'adventuring').rank
  const selected=previewZone||(data.zones[s.zone]?s.zone:null)||Object.keys(data.zones)[0]
  const z=data.zones[selected],progress=regionProgress(s,data,selected)
  const hunts=Object.entries(data.actions).filter(([,a])=>a.zone===selected&&!a.foe?.rare)
  const rows=hunts.map(([id,a])=>{
    const goal=progress.goals.find(g=>g.id===id)
    const objective=Object.entries(data.quests).find(([k,q])=>q.actions.includes(id)&&questStatus(s,k,q).stage==='active')
    const f=a.foe,locked=rank<f.level,here=s.active===id&&s.running
    const [best,weight]=Object.entries(f.loot).sort(([a],[b])=>data.items[b].rarity-data.items[a].rarity)[0]
    const drop=data.items[best]
    const estimate=locked?'':' · ~'+seconds(killPeriod(a,s.xp.adventuring,attributes(s.equipped,data,s),s.size))+' / kill'
    const award=`<button class="award tier${drop.rarity}" data-loot="${id}" aria-label="Loot table for ${f.name}">
      <span>Loot table</span>${f.boss?bossRewards(f,data):icon(drop.icon,21)+drop.name+' · '+lootChance(weight)}</button>`
    return `<div class="quarry${f.boss?' bossRow':''}">
      <img class="pixel" alt="" src="art/${f.art}.png">
      <div><b>${f.boss?'<span class="bossTag">'+icon('boss-crown.png',19)+' Boss</span> ':''}${f.elite?'<span class="bossTag">Elite</span> ':''}${f.name}</b> <small>Lv. ${f.level} · ${f.health} HP${estimate}</small> ${locked?'':riskLabel(s,data,a)}
      ${f.move?`<small class="moveHint">${moveInfo(f)}</small>`:f.type?'<div>'+typeTag(f)+'</div>':''}
      <div class="huntGoal ${goal.count===goal.goal?'earned':''}">${goal.count===goal.goal?'✓ ':''}Hunt ${goal.count} / ${goal.goal}${objective?' · '+objective[1].title+' '+questStatus(s,...objective).count+'/'+objective[1].goal:''}</div>
      ${huntRewards(a,data,s)}${award}</div>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''} aria-label="${locked?f.name+' unlocks at level '+f.level:here?'Return to hunt':a.name}">
       ${locked?icon('lock',16)+' Lv. '+f.level:here?'Return to hunt':f.boss?'Fight':icon('play',14)+' Hunt'}</button>
    </div>`
  }).join('')
  return `<div class="picker">
    <div class="skillHead"><h1>${s.zone||choosing?'World Zones':'Choose your starting zone'}</h1></div>
    ${atlasScene(s,data,selected,placeTab,rows,regionBanner(s,data,selected,progress))}
    ${dungeonCards(s,data)}
    <p id="switchInfo"></p>
    ${s.zone?'<button id="returnFight">Back to '+(data.zones[s.zone]||data.dungeons[s.zone]).name+'</button>':''}</div>`
}
function meter(id,label,cls){
  return `<div class="track ${cls}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100">
    <i id="${id}"></i></div>`
}
function combatant(id,name,attack,extra,link,size=1){
  const bars=Array.from({length:size},(_,i)=>{
    const key=id+(i||'')
    return `<div class="hp">${meter(key+'Life',name+' '+(i+1)+' health','redBar')}<strong id="${key}HP"></strong></div>`
  }).join('')
  return {
    vitals:`<section class="vitals" aria-label="${name}">
      <div class="between"><h2>${name}</h2><b id="${id}Level"></b></div>
      <div class="healthGroup">${bars}</div>
      <div class="between attackLabel"><b id="${id}Move">${attack}</b><em id="${id}State"></em><span id="${id}Speed"></span></div>
      ${meter(id+'Swing',name+' attack','blueBar')}</section>`,
    body:`<section class="plate fighterBody ${id}Sheet">${extra}${link}</section>`
  }
}
function battlefield(s,data){
  const a=data.actions[s.target],z=data.zones[s.zone]||a,f=a.rooms?.[s.hunt.room]||a.foe
  const role=data.classes[s.role]
  const gear=attributes(s.equipped,data,s),job=gear.job
  const slots=Object.keys(data.slots).map(key=>slotTile(s,data,key)).join('')
  const pool=Object.entries(a.foe.loot)
  if(a.foe.plan)pool.push([a.foe.plan.id,a.foe.plan.weight])
  const odds=pool.sort(([x],[y])=>data.items[y].rarity-data.items[x].rarity).map(([id,w])=>{
    const item=data.items[id]
    return `<div class="dropLine tier${item.rarity}" title="${summary(data,item)||item.description||item.name}">${icon(item.icon,22)}<span>${item.name}</span><b>${lootChance(w)}</b></div>`
  }).join('')
  const hero=combatant('player',job?.name||role?.name||'Wayfarer',role?.attack||'Bow shot',`
    <div class="details">
      <div class="rule">${icon('ui-equipment',24)}Offence &amp; defence</div>
      <div class="between">Damage <b id="damage"></b></div>
      <div class="between">Critical chance <b id="crit"></b></div>
      <div class="between">Damage reduction <b id="resist"></b></div>
      <div class="between">Accuracy <b id="warAccuracy"></b></div>
      <div class="between">Armour penetration <b id="warPen"></b></div>
      <div class="attributes">${Object.entries(data.attributes).map(([key,title])=>`<span>${title}<b>${gear[key]}</b></span>`).join('')}</div>
      ${job?`<button class="special" title="${describe(job)}" data-page="${s.job?'mastery':'classes'}">${emblem(job)}<span>${job.ability}<small id="cooldown"></small></span></button>`:`<button data-page="classes">${role?'Class training · Lv. 3':'Choose class'}</button>`}
      <div class="rule">Equipment · ${Object.values(s.equipped).filter(Boolean).length} / ${Object.keys(data.slots).length}</div>
      <div class="battleGear">${slots}</div>
    </div>`,`<button data-page="equipment">${icon('gear-vest')} Manage equipment</button>`)
  const size=encounterSize(a,s.size,s.hunt.room)
  const controls=a.foe.elite?'<div class="bossMode">Elite · Solo</div>':a.foe.rare?'<div class="bossMode">Rare encounter · Solo</div>':a.rooms?`<div class="bossMode">${a.siege?'Wave':'Room'} ${s.hunt.room+1} / ${a.rooms.length} · ${f.mini?'Miniboss':f.boss?'Solo boss':'Pack ×'+size}</div>`:f.boss?`<div class="bossMode">${icon('boss-crown.png',23)} Zone boss · Solo</div>`:`<div class="switch encounter" aria-label="Group size" title="Changing size restarts this encounter">
        <button data-size="1" aria-pressed="${size===1}">Solo</button>
        <button data-size="3" aria-pressed="${size===3}">Pack ×3</button>
      </div>`
  const enemy=combatant('enemy',f.name+(size>1?' ×3':''),f.attack,`
    <div class="details">
      <div class="rule">${icon('ui-adventuring',24)}Encounter</div>
      ${combatPhase(f,0)?'<div id="warPhase" class="warPhase"></div>':''}
      <div class="between">Damage <b id="enemyDamage"></b></div>
      <div class="between">${a.siege?"Battles won":a.rooms?"Dungeon clears":"Total kills"} <b id="huntCount"></b></div>
      <div class="between">Attack interval <b>${seconds(f.swing)}</b></div>
      ${f.move?`<div class="moveHint">${moveInfo(f)}<strong id="incomingMove"></strong></div>`:''}
      ${f.type?`<div class="attackPair"><span>Normal attack<b>${f.attack}</b></span><span title="Used instead of the normal attack">Special · ${f.type.chance}%<b>${f.type.move}</b></span></div>`:''}${typeTag(f)}
      ${controls}
      <div class="rule">${a.siege?'Loot per win':a.rooms?'Chest per clear':'Loot per kill'}</div>
      ${huntRewards(a,data,s)}
      <div class="battleLoot">${odds}</div>
    </div>`,`<button data-loot="${s.target}">${icon('bag',18)} Full loot table</button>`,size)
  return `<div class="fight wilds" data-fx="${job?.effect||''}">
    ${s.defeat?'<div class="loss" role="status">'+defeatText(s.defeat,data)+'</div>':''}
    ${a.rooms?roomStrip(a,s.hunt.room):''}
    <section class="theatre plate">
      <div class="crest" style="background-image:linear-gradient(90deg,#0c1512e6,#0c151299),url(art/${z.art}.png)">
          <button id="map" aria-label="Change zone" title="Change zone">${icon('ui-world',24)}Change zone</button>
          <div class="nameplate"><small>${a.siege?'Fort battle':a.rooms?'Dungeon':'World Zones'} &nbsp; ◆ &nbsp; ${data.region}</small><h1>${z.name}</h1></div>
          <button data-command="log" aria-label="Loot history" title="Loot history">${icon('ui-book',24)} Loot history</button>
      </div>
      <div class="warband">${hero.vitals}
        <div class="orders">
          <div class="numbers">
            <div><small>Dealt</small><strong id="hitFoe"></strong><b id="dealtDps"></b></div>
            <div><small>Taken</small><strong id="hitPlayer"></strong><b id="takenDps"></b></div>
          </div>
          <button id="fightToggle" class="primary"></button>
        </div>
        ${enemy.vitals}
      </div>
    </section>
    <div class="battleTabs">
      <button data-pane="hero">Character</button><button data-pane="log">Battle log</button><button data-pane="foe">Enemy</button>
    </div>
    <div class="register">${hero.body}
      <section class="plate report">
        <div class="between logTitle"><h3>${icon('ui-quest',24)}Combat log</h3><span id="huntStatus"></span></div>
        <button id="storyTrack" data-page="city" data-stall="quests" hidden></button>
        <div id="combatLog"></div>
        <div class="between killEstimate">Avg. ${a.rooms?"clear":"kill"} time <b id="killTime"></b></div>
        <div class="between tally">Total damage <b id="damageTotals"></b></div>
        <div class="rule">Provisions</div>
        ${recoveryPanel(s,data,a)}<button class="wide" data-forecast="${s.target}">Simulate 1 hour</button>
      </section>
      ${enemy.body}
    </div>
  </div>`
}
let lastHit=null
const duelKey=s=>[s.target,s.role,s.training[s.role]?.rank,s.job,s.builds[s.job],masteryLevel(s.mastery[s.job]),s.size,s.hunt.room,s.defeat?.id,xpProgress(s.xp.adventuring,false,'adventuring').rank,...Object.values(s.equipped)].join('/')
function renderHunts(s,data,visible){
  const {rank}=xpProgress(s.xp.adventuring,s.options.virtual,'adventuring')
  if(!visible)return
  const picker=choosing||!s.zone,gear=attributes(s.equipped,data,s)
  const view=picker?['pick',currentDifficulty(),s.secrets.length,Object.keys(s.quests).map(k=>s.quests[k]),s.seals.length,s.counts[s.active],s.active,s.running,rank,s.xp.wayfinding,gear.agility,gear.weapon.swing,duelKey(s)].join('/'):duelKey(s)
  if(view!==huntView){
    el('hunts').innerHTML=picker?zonePicker(s,data):battlefield(s,data)
    huntView=view
    lastHit=null
  }
  if(picker){
    el('switchInfo').textContent=s.running?'Active now: '+data.actions[s.active].name+'. Switching activities resets the current timer.':''
    return
  }
  const a=data.actions[s.target],xp=s.xp.adventuring,stats=fightStats(a.rooms?.[s.hunt.room]||a.foe,xp,gear)
  const running=s.active===s.target&&s.running
  const quest=Object.entries(data.quests).find(([id,q])=>q.actions.includes(s.target)&&typeof s.quests[id]==='number')
  el('storyTrack').hidden=!quest
  el('storyTrack').dataset.localStory=quest?.[1].local||''
  if(quest){
    const status=questStatus(s,...quest)
    el('storyTrack').textContent=quest[1].title+' · '+(status.stage==='ready'?'Claim reward':status.count+' / '+quest[1].goal)
  }
  el('playerLevel').textContent='Lv. '+rank
  el('enemyLevel').textContent='Lv. '+(a.rooms?.[s.hunt.room]||a.foe).level
  el('warAccuracy').textContent=(stats.accuracy*100).toFixed(1)+'%'
  el('warPen').textContent=(stats.penetration*100).toFixed(1)+'%'
  el('damage').textContent=stats.min+'–'+stats.max
  el('enemyDamage').textContent=stats.enemyMin+'–'+stats.enemyMax
  el('crit').textContent=+(stats.crit*100).toFixed(1)+'%'
  el('resist').textContent=+(stats.reduction*100).toFixed(1)+'%'
  el('killTime').textContent=seconds(killPeriod(a,xp,gear,s.size))
  el('fightToggle').classList.toggle('stop',running)
  el('fightToggle').innerHTML=icon(running?'pause':'play',19)+(s.defeat?'Retry':a.rooms?(running?'Pause run':'Resume run'):running?'Pause hunt':s.active===s.target?'Resume hunt':'Start hunt')
  if(a.foe.rare&&s.tracks[a.zone]!==-1)el('fightToggle').textContent='Find new tracks'
  el('huntCount').textContent=fmt(s.counts[s.target],s.options.compact)
  updateFight(s,data)
}
function hitText(event){
  if(!event)return '—'
  return event.amount?event.amount+(event.kind==='Critical'?'!':''):event.kind
}
function showHits(h,foe,role,job){
  const previous=lastHit
  lastHit=h.log[0]
  for(const outgoing of [true,false]){
    const event=h.log.find(e=>e.outgoing===outgoing)
    const number=el(outgoing?'hitFoe':'hitPlayer')
    number.textContent=hitText(event)
    number.dataset.kind=event?.kind||''
    if(event?.amount && event.at>(previous?.at??-1) && h.time-event.at<400)number.dataset.pulse=number.dataset.pulse==='a'?'b':'a'
  }
  // Always five rows, so the panels below keep their place.
  const blank=Math.max(0,5-Math.max(1,h.log.length))
  el('combatLog').innerHTML=(h.log.length?h.log.slice(0,5).map(e=>
    `<div title="${e.extra?'Weapon effect · +'+e.extra+' damage included':''}" class="logLine ${e.outgoing?'out':'in'}${e.trick?' trick':''}"><span>${e.trick?foe.type.move:e.charged?foe.move.name:e.variant?job.moves[e.variant]:e.special?job.ability:e.outgoing?(role?.attack||'Bow shot'):foe.attack}${e.targets>1?' ×'+e.targets:''}</span>
      <small>${e.extra?'✦ +'+e.extra+' ':''}${e.kill?(e.kills>1?e.kills+' kills':'Kill'):['Critical','Block'].includes(e.kind)?e.kind:''}</small><b>${hitText(e)}</b></div>`).join(''):
    '<div class="logLine"><span>Hits will appear here.</span></div>')+'<div class="logLine blank"></div>'.repeat(blank)
}
function updateFight(s,data){
  if(!s.zone||choosing||huntView!==duelKey(s))return
  const action=data.actions[s.target],foe=action.rooms?.[s.hunt.room]||action.foe
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,data,s))
  const h=s.hunt,active=s.active===s.target
  function life(id,hp,damage,t,speed){
    el(id+'HP').textContent=(hp-damage)+' / '+hp
    bar(id+'Life',(hp-damage)/hp)
    timerFill(el(id+'Swing'),t,speed,active&&!h.respawn)
    el(id+'Speed').textContent=seconds(speed-t)
  }
  refreshFood(s,active,stats.health,data)
  life('player',stats.health,h.injury,active?s.elapsed:0,stats.swing)
  const slain=foe.rare&&s.tracks[action.zone]!==-1
  life('enemy',foe.health,slain?foe.health:h.wounds,h.enemyClock,foe.swing)
  drawMove(foe,h,active)
  drawStatus('playerState',active?heroDebuff(foe,h,stats):null,data)
  drawStatus('enemyState',active?foeStatus(foe,h):null,data)
  const phase=combatPhase(foe,h.wounds)
  if(phase){
    const tag=el('warPhase')
    tag.textContent=h.respawn?'Cleared':phase.name+(phase.power===1?' · Frenzy at 50% HP':' · +'+Math.round((phase.power-1)*100)+'% damage')
    tag.classList.toggle('minus',phase.power>1&&!h.respawn)
  }
  if(foe.move){
    const left=foe.move.every-h.enemyStep
    const line=el('incomingMove')
    line.textContent=h.respawn?'Cleared':(left===1?'Next swing':left+' swings left')+' · '+stats.ward+'% resisted'+(foe.move.mode==='fury'&&h.wounds*2>=foe.health?' · Fury':'')
    line.classList.toggle('minus',left===1&&!h.respawn)
  }
  el('huntStatus').textContent=slain?'Victory':s.defeat?'Defeated':!active?'Idle':!s.running?'Paused':isResting(h)?'Resting to heal':h.respawn?(action.siege?'Wave cleared':action.rooms?'Room cleared':'Victory'):'Fighting'
  const dps=n=>(h.time?1000*n/h.time:0).toFixed(2)+' DPS'
  el('damageTotals').textContent=fmt(h.dealt,s.options.compact)+' dealt · '+fmt(h.taken,s.options.compact)+' taken'
  el('dealtDps').textContent=dps(h.dealt)
  el('takenDps').textContent=dps(h.taken)
  // Resting outside combat retains pack preference, even after a solo boss.
  for(let i=0;i<encounterSize(action,s.size,h.room)-1;i++){
    const value=active?h.others[i]:0
    const id='enemy'+(i+1)
    el(id+'HP').textContent=(foe.health-value)+' / '+foe.health
    bar(id+'Life',1-value/foe.health)
  }
  const role=data.classes[s.role],job=technique(data,s)
  if(job)el('cooldown').textContent=(job.targets>1?'AoE':'Single')+' · '+(h.cooldown?seconds(h.cooldown):'Ready')
  if(lastHit!==h.log[0])showHits(h,foe,role,job)
}


// ui/fishing.js








let shoal
function openFishing(s,d,id){
  shoal=id||(d.actions[s.active]?.skill==='fishing'?s.active:Object.keys(d.actions).find(k=>d.actions[k].skill==='fishing'))
}
function drawFishing(s,d,visible){
  const rank=level(s.xp.fishing,false,'fishing'),cap=d.skills.fishing.cap
  if(!visible)return
  const guild=professionRank(s,d,'fishing').current
  const a=d.actions[shoal],f=d.items[shoal],m=fishMastery(s.counts[shoal],d)
  const active=s.active===shoal,locked=rank<a.level
  const list=workBoard(s,d,'fishing',{entries:Object.entries(d.actions).filter(([,v])=>v.skill==='fishing'),attr:key=>`data-shoal="${key}" title="${d.fishing.waters[d.actions[key].water]}"`,selected:shoal})
  el('fishing').innerHTML=`${professionHeading(s,d,'fishing')}
    <div class="mineLayout">
      <section class="workList">${list}</section>
      <section class="frame veinView">
        <div class="illustration fishScene water${a.water}">${scenery('water',a.water)}${icon(f.icon,178)}<h2>${a.place}</h2></div>
        <div class="mineInfo">
          <div class="between"><h2>${f.name}</h2><span>${icon('bag')} ${fmt(s.items[shoal],false)} in bag</span></div>
          <div class="between"><span>1 fish · +${rank===cap?0:workXP(a,guild)} XP</span><span>${workPeriod(a,s,d)/1000}s per cast</span></div>
          <div class="track" role="progressbar" aria-label="Fishing progress" aria-valuenow="0"><i id="fishFill" data-shoal="${shoal}"></i></div>
          <button class="wide ${active&&s.running?'stop':'primary'}" data-route="${shoal}" ${locked?'disabled':''}>${locked?'Requires Fishing '+a.level:active?s.running?'Pause fishing':'Resume fishing':'Cast line'}</button>
          ${workCounts(s,d,'fishing',shoal)}
          <button class="wide" data-plan-batch="${shoal}">Add to queue</button>
          <div class="between"><b>Mastery ${m.rank} / ${d.fishing.mastery.length-1}</b><small>${m.next?s.counts[shoal]+' / '+m.next+' casts':'Max mastery'}</small></div>
          <div class="track"><i style="width:${100*m.progress}%"></i></div>
          <small>${m.bonus}% double catch · +${d.fishing.doublePerRank}% per rank</small>
          <div class="finds"><span>${icon('fish-pearl',23)} Moon pearl <b>${d.fishing.pearlChance*100}%</b></span><span>Lanternfin ${s.tools.fishing||0}%</span><span>Sale per fish ${coins(tradePrice(d,'goods',shoal,'sell',s),false)}</span></div>
          <div class="between"><span>Trail rations ×${s.items.ration}</span><button data-pack-fish="${shoal}" ${s.items[shoal]?'':'disabled'}>Pack 1 fish → ${a.rations} ration${a.rations===1?'':'s'}</button></div>
          <button data-page="city" data-stall="goods">Visit Trading Post</button>
        </div>
      </section>
    </div>`
}


// ui/timber.js






// Building at Larkhold trains Carpentry too, but it is not a recipe on this page.
const timberChoice={}
function openTimber(s,d,skill,id){
  const doing=d.actions[s.active],current=doing?.skill===skill&&!doing.fort?s.active:null
  timberChoice[skill]=id||current||timberChoice[skill]||Object.keys(d.actions).find(k=>d.actions[k].skill===skill)
}
function drawTimber(s,d,skill){
  if(!['woodcutting','carpentry'].includes(skill))return
  const id=timberChoice[skill],a=d.actions[id],wood=d.timber[a.wood],zone=d.zones[wood.zone]
  const craft=!!a.inputs,item=d.items[id],running=s.running&&s.active===id
  const rank=level(s.xp[skill],false,skill),{cap,name}=d.skills[skill],guild=professionRank(s,d,skill).current
  const all=Object.entries(d.actions).filter(([,v])=>v.skill===skill)
  const tabs=craft?'<div class="forgeTabs">'+[...new Set(all.map(([,v])=>v.category))].map(group=>{
    const first=all.find(([,v])=>v.category===group)[0]
    return `<button data-resource="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')+'</div>':''
  const list=workBoard(s,d,skill,{entries:all.filter(([,v])=>v.category===a.category),attr:k=>`data-resource="${k}"`,selected:id})
  const limit=craft&&craftLimit(s,a,id)
  const need=rank<a.level?'Requires '+name+' '+a.level:craft&&!limit?'Missing materials':''
  const links=craft?Object.entries(a.inputs).map(([k,n])=>{
    const source=d.actions[k]?k:Object.keys(d.actions).find(q=>d.actions[q].outputs?.includes(k))
    return `<button class="wide between" data-resource="${source}">${icon(d.items[k].icon,26)} ${d.items[k].name} <b class="${s.items[k]<n?'minus':'plus'}">${s.items[k]} / ${n} ›</b></button>`
  }).join(''):''
  const uses=Object.entries(d.actions).filter(([,v])=>v.skill==='carpentry'&&v.inputs[id]).map(([k,v])=>
    `<button data-resource="${k}">${icon(v.icon,28)}${v.label} · ×${v.inputs[id]}</button>`).join('')
  const done=s.counts[id],stars=activityStars(d,done),goal=d.professionMastery.stars[stars]
  el(skill).innerHTML=`${professionHeading(s,d,skill)}<div class="mineLayout">
    <section class="workList">${tabs}${list}</section>
    <section class="frame">
      <div class="botanicalScene timberScene" style="background-image:linear-gradient(#121a2366,#091521e6),url(art/${craft?'forge0.svg':zone.art+'.png'})">
        <small>${craft?'Highmere · Joiner’s Hall':zone.name+' · '+a.place}</small>
        ${icon(a.icon,100)}<h2>${a.label}</h2>
        <span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span>
      </div>
      <div class="mineInfo">
        <div class="between"><b class="tier${item.rarity}">${icon(item.icon,26)} ${item.name}</b><small>${fmt(s.items[id],false)} in bag</small></div>
        ${item.slot?`<small>${summary(d,item)}</small>`:''}
        ${links}
        <div class="track" role="progressbar" aria-label="${name} progress"><i id="${skill}Fill" data-recipe="${id}"></i></div>
        <button class="wide ${running?'stop':'primary'}" data-route="${id}" ${need&&!running?'disabled':''}>${running?'Pause '+name:need||a.name}</button>
        ${workCounts(s,d,skill,id)}
        <button class="wide" data-plan-batch="${id}">${craft?'Plan batch · '+limit+' ready':'Add to queue'}</button>
        <button data-page="guild" data-discipline="${skill}">${stars} ★ · ${fmt(done,false)} ${craft?'crafted':'chops'} · ${goal?fmt(goal-done,false)+' to next star':'Complete'}</button>
        ${uses?'<h2>Used in Carpentry</h2><div class="timberLinks">'+uses+'</div>':''}
      </div>
    </section></div>`
}


// ui/cooking.js








let dish
const cookbook=d=>Object.entries(d.actions).filter(([,a])=>a.skill==='cooking')
const needsBook=(s,a)=>a.plan&&!s.items[a.plan]||a.quest&&s.quests[a.quest]!=='done'
function openKitchen(s,d,id){
  const menu=cookbook(d)
  const ready=menu.find(([,a])=>level(s.xp.cooking,false,'cooking')>=a.level&&craftLimit(s,a))
  dish=id||(d.actions[s.active]?.skill==='cooking'?s.active:ready?.[0]||menu[0][0])
}
function mealPicker(s,d){
  const choices=['ration',...cookbook(d).map(([id])=>id).filter(id=>s.items[id])]
  modal('Food slot',`<p>Choose food for manual and automatic eating. When a meal runs out, trail rations take over and heal 12% of your health. With no food at all, your hero rests between fights instead. All food shares a 4s cooldown.</p><div class="mealChoices">${choices.map(id=>{
    const f=d.items[id]
    return `<button data-food="${id}" aria-pressed="${s.food===id}">${icon(f.icon,32)}<span>${f.name} ×${s.items[id]}<small>Heal ${f.heal?f.heal+' HP':balance.rationPart*100+'% of health'} ${f.bonus?' · +'+f.bonus+' damage for 120s':''}</small></span>${s.food===id?'✓':''}</button>`
  }).join('')}</div>`)
}
function drawKitchen(s,d,visible){
  const rank=level(s.xp.cooking,false,'cooking'),cap=d.skills.cooking.cap
  if(!visible)return
  const guild=professionRank(s,d,'cooking').current
  const menu=cookbook(d),a=d.actions[dish],meal=d.items[dish],running=s.running&&s.active===dish
  const limit=craftLimit(s,a),bonus=cookBonus(s.counts[dish],d),missing=needsBook(s,a)
  const next=d.cooking.mastery.find(n=>n>s.counts[dish])
  const tabs=[...new Set(menu.map(([,r])=>r.category))].map(group=>{
    const first=menu.find(([,r])=>r.category===group)[0]
    return `<button data-dish="${first}" aria-pressed="${group===a.category}">${group}</button>`
  }).join('')
  const recipes=workBoard(s,d,'cooking',{entries:menu.filter(([,r])=>r.category===a.category),attr:id=>`data-dish="${id}" title="Heal ${d.items[id].heal} HP"`,selected:dish,blocked:(id,r)=>needsBook(s,r)?'Recipe locked':''})
  const inputs=Object.entries(a.inputs).map(([id,n])=>{
    const item=d.items[id]
    return `<div class="between"><span title="${item.description}">${icon(item.icon,30)}${item.name}</span><b class="${s.items[id]<n?'short':''}">${s.items[id]} / ${n}</b></div>
    <small>${d.actions[id]?.place||item.description.split('.')[0]}</small>`
  }).join('')
  el('cooking').innerHTML=`${professionHeading(s,d,'cooking')}
    <div class="mineLayout">
    <section class="workList"><div class="forgeTabs">${tabs}</div>${recipes}</section>
    <section class="frame">
      <div class="illustration hearth">${scenery('hearth')}${icon(a.icon,84)}<h2>${a.label}</h2><span>Lv. ${a.level} · +${rank===cap?0:workXP(a,guild)} XP · ${workPeriod(a,s,d)/1000}s</span></div>
      <div class="mineInfo"><div class="between"><h2>Ingredients</h2><small>${limit} available batches</small></div>
      ${a.source?'<b class="'+(missing?'short':'')+'">'+(missing?a.source:'Recipe learned')+'</b>':''}
      ${inputs}
      <div class="track" role="progressbar" aria-label="Cooking progress" aria-valuenow="0"><i id="cookFill" data-recipe="${dish}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${dish}" ${!running&&(rank<a.level||!limit)?'disabled':''}>${running?'Pause cooking':rank<a.level?'Requires Cooking '+a.level:missing?'Recipe locked':!limit?'Missing ingredients':a.name}</button>
      ${workCounts(s,d,'cooking',dish)}
      <button class="wide" data-plan-batch="${dish}">Plan batch</button>
      <div class="between"><b>Mastery ${bonus/d.cooking.extra} / 5</b><small>${next?s.counts[dish]+' / '+next+' batches':'Max mastery'} · ${bonus}% extra serving</small></div>
      <div class="between"><h2>Servings ×${s.items[dish]}</h2><button data-food="${dish}" ${s.food===dish||!s.items[dish]?'disabled':''}>${s.food===dish?'Equipped':'Equip meal'}</button></div>
      <small>${meal.description}</small>
      <button data-command="meals">${icon(d.items[s.food].icon,24)} Food slot · ${d.items[s.food].name} ×${s.items[s.food]}</button>
      <div class="between"><button data-page="fishing">Fishing</button><button data-page="city" data-stall="goods">Trading Post</button></div>
      </div></section></div>`
}


// ui/clickFx.js
// Click effects: every button sinks and springs back, main buttons add pixels and a ring, rewards throw coins.
// The pixels live on one canvas above the page, so a redraw after the click never cuts them short.
const CLICK_PIXEL=3
const clickColors={
  go:['#eafff2','#7be3a8','#3fae78'],
  stop:['#ffe3e0','#ff9a90','#d3564e'],
  gold:['#fff6cf','#ffd166','#d99a2b']
}
function clickKind(button){
  if(button.matches('[data-collect]')||/^\s*(claim|collect)\b/i.test(button.textContent||''))return 'reward'
  if(button.matches('.stop,.danger'))return 'stop'
  return button.matches('.primary,.workGo,#pause,#fightToggle')?'go':'plain'
}
let clickCanvas,clickPen,clickBits=[],clickRings=[],clickFrame=0,clickLast=0

function openClickLayer(){
  if(!clickCanvas){
    clickCanvas=document.createElement('canvas')
    clickCanvas.id='clickLayer'
    clickCanvas.setAttribute('popover','manual')
    clickCanvas.setAttribute('aria-hidden','true')
    clickPen=clickCanvas.getContext('2d')
    document.body.append(clickCanvas)
  }
  // Opening it again lifts the layer above a dialog that opened later.
  if(clickCanvas.showPopover){
    if(clickCanvas.matches(':popover-open'))clickCanvas.hidePopover()
    clickCanvas.showPopover()
  }
  const wide=Math.ceil(innerWidth/CLICK_PIXEL),high=Math.ceil(innerHeight/CLICK_PIXEL)
  if(clickCanvas.width!==wide||clickCanvas.height!==high){clickCanvas.width=wide;clickCanvas.height=high}
  if(!clickFrame){clickLast=performance.now();clickFrame=requestAnimationFrame(drawClicks)}
}
function drawClicks(now){
  const dt=Math.max(0,Math.min(.04,(now-clickLast)/1000)),pen=clickPen
  clickLast=now
  pen.clearRect(0,0,clickCanvas.width,clickCanvas.height)
  for(const b of clickBits){
    b.age+=dt;b.vy+=b.fall*dt;b.x+=b.vx*dt;b.y+=b.vy*dt
    const part=b.age/b.life
    if(part>=1)continue
    const x=Math.round(b.x),y=Math.round(b.y),size=part>.7?1:b.size
    pen.fillStyle=b.colors[Math.floor(part*3)]
    pen.fillRect(x,y,size,size)
    if(b.coin&&part<.8){pen.fillStyle='#fff6cf';pen.fillRect(x,y,1,1)}
  }
  for(const r of clickRings){
    r.age+=dt
    const part=r.age/r.life
    if(part>=1)continue
    const reach=Math.round(3+(1-(1-part)**2)*15),dots=Math.max(8,reach*3)
    pen.fillStyle=r.colors[Math.floor(part*3)]
    for(let i=0;i<dots;i+=part>.55?2:1){
      const angle=i/dots*Math.PI*2
      pen.fillRect(Math.round(r.x+Math.cos(angle)*reach),Math.round(r.y+Math.sin(angle)*reach),1,1)
    }
  }
  clickBits=clickBits.filter(b=>b.age<b.life)
  clickRings=clickRings.filter(r=>r.age<r.life)
  clickFrame=clickBits.length||clickRings.length?requestAnimationFrame(drawClicks):0
  if(!clickFrame){
    pen.clearRect(0,0,clickCanvas.width,clickCanvas.height)
    clickCanvas.hidePopover?.()
  }
}
function burst(x,y,colors){
  x/=CLICK_PIXEL;y/=CLICK_PIXEL
  clickRings.push({x,y,colors,age:0,life:.3})
  for(let i=0;i<14;i++){
    const angle=-Math.PI/2+(Math.random()-.5)*Math.PI*1.7,speed=26+Math.random()*34
    clickBits.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,fall:120,age:0,life:.28+Math.random()*.22,size:Math.random()<.4?2:1,colors})
  }
}
function coinShower(box){
  const x=(box.left+box.width/2)/CLICK_PIXEL,y=box.top/CLICK_PIXEL,wide=Math.min(60,box.width/CLICK_PIXEL)
  for(let i=0;i<14;i++){
    const side=i/13-.5
    clickBits.push({x:x+side*wide*.8,y:y+Math.random()*4,vx:side*50+(Math.random()-.5)*14,vy:-35-Math.random()*75,fall:190,age:0,life:.6+Math.random()*.25,size:3,coin:true,colors:['#ffd166','#ffc23d','#d99a2b']})
  }
}
// Added on top of a button's own position, so map pins and centred buttons stay where they are.
const sunk=button=>'translateY(2px) scale('+(1-Math.min(.035,6/button.offsetWidth))+')'
function press(button){
  button.animate([{transform:'translateY(0) scale(1)'},{transform:sunk(button)}],{duration:60,fill:'forwards',composite:'add',id:'press'})
}
function release(button){
  for(const a of button.getAnimations())if(a.id==='press')a.cancel()
}
function spring(button,calm){
  if(calm){button.animate([{filter:'brightness(1.3)'},{filter:'brightness(1)'}],{duration:180,composite:'add'});return}
  button.animate([
    {transform:sunk(button),filter:'brightness(1.35)'},
    {transform:'translateY(-1px) scale('+(1+Math.min(.02,3/button.offsetWidth))+')',filter:'brightness(1.12)',offset:.45},
    {transform:'translateY(0) scale(1)',filter:'brightness(1)'}
  ],{duration:190,easing:'ease-out',composite:'add'})
}
function startClickFx(){
  if(!globalThis.window?.addEventListener||!globalThis.Element?.prototype.animate)return
  const less=window.matchMedia('(prefers-reduced-motion: reduce)')
  const find=target=>target.closest?.('button,summary')
  let held=null
  window.addEventListener('pointerdown',e=>{
    const button=e.button?null:find(e.target)
    if(!button||less.matches)return
    if(button.disabled){button.animate([0,-4,4,-3,2,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:220,composite:'add'});return}
    held=button
    press(button)
  },true)
  const letGo=()=>{
    const button=held
    held=null
    if(button)setTimeout(()=>release(button),0)
  }
  window.addEventListener('pointerup',letGo,true)
  window.addEventListener('pointercancel',letGo,true)
  // Runs before the game handles the click, while the button still has its old label.
  window.addEventListener('click',e=>{
    const button=find(e.target)
    if(!e.isTrusted||!button||button.disabled)return
    const box=button.getBoundingClientRect(),kind=clickKind(button)
    // Keyboard clicks have no position of their own.
    const x=e.detail?e.clientX:box.left+box.width/2,y=e.detail?e.clientY:box.top+box.height/2
    setTimeout(()=>{
      const now=button.isConnected?button:document.elementFromPoint(x,y)?.closest('button,summary')
      if(now){release(now);spring(now,less.matches)}
      if(less.matches||kind==='plain')return
      burst(x,y,clickColors[kind]||clickColors.gold)
      if(kind==='reward')coinShower(box)
      openClickLayer()
    },0)
  },true)
}


// main.js
















let pendingOutfit



let hallSkill='mining',hallWing='orders'












































const data=globalThis.IthraData
const bus=createBus()
const pace=paceTracker()
bus.on('sample',sample=>{if(!recovering)pace.record(sample,data,state.role)})
bus.on('queue',next=>{
  dirty=true
  if(!recovering)toast(!next?'Queue complete':state.running?'Next · '+data.actions[next].name:'Queue stopped · Check requirements')
})
let state,game,lastFrame,lastSave,hidden=false,recovering=false,blocked=false
let hourly=false,rawSave=null,historyRows=[],page='home',dirty=true

let discipline='mining'
let toolKey='mining'
let lastSkill='hunts',shop='quests',held=0
function hudSkillKey(){
  if(['raids','journey','legacy'].includes(page))return 'adventuring'
  if(page==='hall'&&hallWing==='orders')return hallSkill
  if(page==='guild')return discipline
  if(page==='dungeons'||page==='hunts'&&data.actions[state.active]?.region&&state.running)return 'wayfinding'
  return {hunts:'adventuring',home:'wayfinding'}[lastSkill]||lastSkill
}
// The bar under the scene follows the running activity, not the open page.
function trainingSkill(){
  if(state.raids.active)return 'adventuring'
  return data.actions[state.active]?.skill||hudSkillKey()
}
// Records that open as pages. Each view keeps its own filters while you browse.
let recordSkill='adventuring',folioView=['awards'],gearSets=false
const recordPages={
  beginner:()=>beginnerPage(state,data),
  awards:()=>collectionBook(state,data,...folioView),
  stats:()=>skillReport(state,data,recordSkill,'stats'),
  unlocks:()=>skillReport(state,data,recordSkill,'unlocks'),
  rates:()=>pace.report(state,data),
  armory:()=>gearBook(state,data,gearSets),
  finds:()=>lootLog(historyRows,data,state.finds)
}
// Changing a filter redraws in place. Only a new page returns to the top.
function openRecord(next){
  if(el('dialog').open)el('dialog').close()
  menu(false)
  if(page===next)render()
  else go(next)
}
let pendingGain=null
// Level changes rebuild the scene. Show the reward only after the new nodes exist.
function showFieldGain(result){
  if(result){
    const gain=el("fieldGain")
    if(gain){
      gain.innerHTML=(result.after>result.before?"Level "+result.after+" ◆ ":"")+"+"+result.xp+" XP "+(result.classXP?" · +"+result.classXP+" "+result.className+" ":"")+Object.entries(result.items).map(([id,n])=>icon(data.items[id].icon,19)+" ×"+n).join(" ")
      gain.dataset.beat=gain.dataset.beat==="a"?"b":"a"
    }
  }
}
function checkHonours(newlyEarned=[]){
  const ids=[...newlyEarned,...earnTitles(state,data)]
  if(ids.length&&!recovering)toast('Title unlocked · '+data.achievements[ids[0]].title+(ids.length>1?' +'+(ids.length-1):''),4)
}
// A timed redraw should leave keyboard users on the same command.
function drawExpedition(){
  const node=el('raids'), prior=document.activeElement
  const key=prior?.dataset?.raid && node.contains(prior) ? prior.dataset : null
  node.innerHTML=raidsPage(state,data)
  if(key) Array.from(node.querySelectorAll('button')).find(b=>
    b.dataset.raid===key.raid && b.dataset.value===key.value
  )?.focus({preventScroll:true})
}
// Lists inside a page keep their place when the page is redrawn.
const scrolledLists=new Set()
document.addEventListener('scroll',e=>{
  const node=e.target
  if(!node.closest?.('main'))return
  if(node.scrollTop||node.scrollLeft)scrolledLists.add(node)
  else scrolledLists.delete(node)
},{capture:true,passive:true})
function listRoute(node){
  const route=[]
  for(;node.parentElement&&node.tagName!=='MAIN';node=node.parentElement)route.unshift([...node.parentElement.children].indexOf(node))
  return route
}
let drawnPage=''
function render(){
  const offset=window.scrollY||0,same=drawnPage===page
  drawnPage=page
  const held=[...scrolledLists].filter(n=>n.isConnected).map(n=>({n,route:listRoute(n),top:n.scrollTop,left:n.scrollLeft}))
  drawAll()
  scrolledLists.clear()
  for(const {n,route,top,left} of held){
    const node=n.isConnected?n:route.reduce((at,i)=>at?.children[i],document.querySelector('main'))
    if(!node||node.className!==n.className)continue
    if(node!==n){node.scrollTop=top;node.scrollLeft=left}
    scrolledLists.add(node)
  }
  holdOffset(same?offset:0)
}
// A page that gets shorter must not slide under the reader.
function holdOffset(offset){
  const section=Object.hasOwn(recordPages,page)?el('records'):el(page)
  if(!section?.style)return
  if(section.style.minHeight)section.style.minHeight=''
  if(!offset||!document.documentElement?.scrollHeight)return
  const short=offset+window.innerHeight-document.documentElement.scrollHeight
  if(short>0)section.style.minHeight=Math.ceil(section.getBoundingClientRect().height+short)+'px'
  if(window.scrollY!==offset)window.scrollTo(0,offset)
}
function drawAll() {
  checkHonours()
  clearTimers()
  if(page==='raids')drawExpedition()
  if(page==='legacy')el(page).innerHTML=legacyPage(state,data)
  if(page==='journey')el(page).innerHTML=journeyPage(state,data)
  if(page==='fort')drawFort(state,data)
  if(page==='hall')drawHall(state,data,hallSkill,hallWing)
  if(page==='guild')guildPage(state,data,discipline)
  if(page==='workshop')drawTools(state,data,toolKey)
  if(page==='mastery')talentPage(state,data)
  if(page==='classes')classPicker(state,data)
  updateSidebar(state,data)
  drawFirstSteps(state,data)
  drawBackupNote(SAVE_KEY)
  questBadge(state,data)
  if(page==='dungeons')el('dungeons').innerHTML='<div class="skillHead"><h1>Dungeons</h1></div>'+dungeonCards(state,data)
  drawKitchen(state,data,page==='cooking')
  drawTimber(state,data,page)
  drawRunes(state,data,page)
  drawBench(state,data,page)
  drawForge(state,data,page)
  drawFishing(state,data,page==='fishing')
  drawMine(state,data,page==='mining')
  drawHud(state,data,trainingSkill())
  if(page==='skills')skillsPage(state,data,skillGroups)
  pace.draw(state,data)
  updateOrders(state,data)
  document.body.dataset.theme=state.options.theme
  // The bar above already shows this skill's progress.
  document.body.dataset.sameSkill=page===trainingSkill()?'yes':'no'
  showAdventure(state,data,historyRows,hourly)
  renderHunts(state,data,page==='hunts')
  drawStage(state,data)
  markPlace(page,{map:viewingMap(state),stall:shop,wing:hallWing})
  markAlerts(state,data)
  showFieldGain(pendingGain)
  pendingGain=null
  if(page==='city') drawCity(state,data)
  if(page==='inventory') drawInventory(state,data)
  if(page==='equipment') drawEquipment(state,data)
  if(page==='journal') journal(state,data)
  if(Object.hasOwn(recordPages,page))drawBookPage(page,recordPages[page])
  paintTimers(state.remainder)
  if(state.raids.active)expeditionHud(state,data)
  dirty=false
}
function narrow(width){return !!window.matchMedia?.('(max-width:'+width+'px)').matches}
// Keep the tapped tile visible above the details sheet.
function clearSheet(){
  if(!narrow(850))return
  const section=el(page),tile=section.querySelector('[data-item][aria-pressed=true],[data-slot][aria-pressed=true]')
  const panel=section.querySelector(page==='inventory'?'.inspect':'#slotDetails')
  if(!tile||!panel)return
  panel.scrollTop=0
  const covered=tile.getBoundingClientRect().bottom+12-panel.getBoundingClientRect().top
  if(covered>0)window.scrollBy(0,covered)
}
function menu(open) {
  el('rail').classList.toggle('open',open)
  el('shade').hidden=!open
  el('menu').setAttribute('aria-expanded',String(open))
}
function go(next,stall,selection) {
  const from=page
  if(next==='back') next=lastSkill
  if((next==='stats'||next==='unlocks')&&!Object.hasOwn(recordPages,page))recordSkill=hudSkillKey()
  setSheet(false)
  if(next==='enchanting')openRunes(state,data,selection)
  if(next==='woodcutting'||next==='carpentry')openTimber(state,data,next,selection)
  if(next==='alchemy'||next==='herbalism')openBench(state,data,next,selection)
  if(next==='cooking')openKitchen(state,data,selection)
  if(next==='smithing'||next==='jewels')openForge(state,data,next)
  if(next==='fishing')openFishing(state,data,selection)
  if(next==='mining')openMine(state,data)
  if(data.tools[next]||next==='home'||next==='hunts') lastSkill=next
  page=next
  document.body.dataset.page=page
  menu(false)
  for(const key of ['skills','home','settings','journal','hunts','inventory','equipment','classes','mastery','city',...Object.keys(data.tools),'dungeons','fort','workshop','guild','hall','legacy','raids','journey']) el(key).hidden=key!==page
  el('records').hidden=!Object.hasOwn(recordPages,page)
  if(page==='city'){
    shop=stall||Object.keys(data.city.vendors)[0]
    openCity(data,shop)
  }
  if(page==='settings') settings(state,backupStatus(SAVE_KEY))
  if(page!==from)scrolledLists.clear()
  render()
  // Picking something on the open page keeps the reader where they are.
  if(page!==from||!selection)window.scrollTo(0,0)
}
function save(manual=false) {
  if(blocked) return false
  lastSave=Date.now()
  try {
    const current=localStorage.getItem(saveKey)
    if(current!==rawSave) {
      blocked=true
      el('saved').textContent='Another tab changed this save'
      modal('Save changed','<p>Another window saved this game. Close duplicate tabs and reload to use the latest save. Writing is paused here.</p><button class="primary wide" data-command="reload">Reload</button>')
      return false
    }
    checkHonours()
    const payload=JSON.stringify(state)
    localStorage.setItem(saveKey,payload)
    rawSave=payload
    el('saved').dataset.warning='false'
    el('saved').textContent='Saved · '+new Date(lastSave).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})
    if(manual) toast('Game saved')
    return true
  } catch {
    el('saved').dataset.warning='true'
    el('saved').textContent='Storage blocked · export to save'
    if(manual) toast('Storage unavailable. Use Settings → Back up save.')
    return false
  }
}
function resume(now) {
  recovering=true
  const report=catchUp(state,now,game.advance)
  if(report)report.honours=[...(report.raid?.honours||[]),...report.log.flatMap(g=>g.honours||[]),...earnTitles(state,data)]
  recovering=false
  lastFrame=now
  hidden=false
  save()
  render()
  if(report && report.away>=1000 && !blocked) welcome(report,data)
}
function load(next) {
  adminUndo.length=0
  resetInventory()
  clearTools();pace.reset()
  state=next
  historyRows=[]
  game=createGame(state,data,bus)
  selectMap(false)
  if(data.actions[state.active]?.region){selectMap(true,data.actions[state.active].region,'work');go('hunts')}
  else if(data.actions[state.active]?.fort)go('fort')
  else go(data.tools[data.actions[state.active]?.skill]?data.actions[state.active].skill:state.active&&!data.actions[state.active].foe&&state.zone?'home':'hunts')
  if(state.raids.active)go('raids')
  else if(!state.role)go('classes')
  resume(Date.now())
}
function step() {
  if(hidden || blocked) return
  const now=Date.now()
  // Treat long browser stalls (such as system sleep) like a closed tab.
  if(now-lastFrame>=60000) { resume(now); return }
  const wasRaid=state.raids.active
  const wasRunning=state.running
  const second=Math.floor(now/1000)!==Math.floor(lastFrame/1000)
  const expedition=now>lastFrame?game.advance(now-lastFrame):null
  if(wasRaid){
    if(expedition?.count||expedition?.losses||!state.raids.active){
      dirty=true
      if(expedition?.honours)checkHonours(expedition.honours)
      if(expedition?.count)toast(data.raids[wasRaid].name+' · Victory ×'+expedition.count)
      if(expedition?.losses)toast(data.raids[wasRaid].name+' · Defeat')
    }else{
      updateStage(state,data)
      if(second){
        expeditionHud(state,data)
        if(page==='raids')drawExpedition()
      }
    }
  }
  if(second&&state.running&&!dirty)pace.draw(state,data)
  state.savedAt=lastFrame=now
  // Do not rebuild the page under a finger or mouse button that is still down.
  if(dirty&&now-held>700) render()
  else if(state.running){updateTimer(state,data);updateStage(state,data);if(page==='hunts')updateFight(state,data)}
  if(wasRaid&&!state.raids.active || wasRunning&&!state.running || now-lastSave>=state.options.autosave*1000) save()
}
function frame() {
  if(!hidden&&!blocked){
    const now=Date.now()
    if(now-lastFrame+(state.running?state.remainder:0)>=balance.tick)step()
    if(state.running)paintTimers(state.remainder+Math.max(0,now-lastFrame))
  }
  requestAnimationFrame(frame)
}
function suspend() {
  if(hidden || blocked) return
  step()
  hidden=true
  save()
}
function wake() {
  if(hidden && !blocked && !document.hidden) resume(Date.now())
}
bus.on('food',()=>{dirty=true})
bus.on('defeat',()=>{
  dirty=true
  if(!recovering)toast(upgradeWaiting(state,data)?'Defeated · Better gear is waiting. Open Bag and choose Equip Best.':'Defeated · Combat stopped. Loot kept.')
})
bus.on('room',()=>{dirty=true})
bus.on('reward',result=>{
  if(!recovering)pendingGain=result
  result.readyQuest=newlyReady(state,data,result)
  if(!recovering){
    if(result.wildlife){
      const {key,joined,hits,copper}=result.wildlife,pet=data.wildlife.habitats[key]
      toast(joined?pet.name+' joined you · Guild Hall → Companions':pet.event+' ×'+hits+' · +'+copper+' copper',joined?4:2)
    }
    if(result.sighting)toast('Rare tracks · '+result.sighting+' awaits in World Zones')
    if(result.readyQuest)toast('Quest ready · '+result.readyQuest)
    if(result.built)toast(result.built.name+' · Level '+result.built.rank+' finished',4)
    if(result.overflow)toast(upgradeWaiting(state,data)?'Bag full · Better gear is waiting. Choose Equip Best.':'Bag full · Loot saved in Inventory overflow')
    if(result.profession?.stars){
      const a=data.actions[result.id],rank=result.profession.unlocks.at(-1)
      toast(rank?data.skills[a.skill].name+' · '+rank+' unlocked':(a.label||a.name)+' · +'+result.profession.stars+' ★',rank?3:1)
    }
    if(result.masteryLevel)toast(result.path+' mastery '+result.masteryLevel+' reached!')
    if(result.classLevel)toast(result.className+' level '+result.classLevel+' · Visit Highmere for training')
    if(result.trialReady)toast('Trial complete · Return to the Training Quarter')
    const drops=Object.keys(result.items).filter(id=>data.items[id].rarity>=2).sort((a,b)=>data.items[b].rarity-data.items[a].rarity)
    if(drops.length){
      const best=data.items[drops[0]]
      toast(data.rarities[best.rarity]+' drop · '+best.name+(result.grades?.[drops[0]]?' · '+result.grades[drops[0]]+'% quality':'')+(result.items[drops[0]]>1?' ×'+result.items[drops[0]]:''),best.rarity)
    }
  }
  if(result.honours&&!recovering)checkHonours(result.honours)
  historyRows.unshift({...result,time:new Date().toLocaleTimeString([],{hour12:false})})
  historyRows.length=Math.min(30,historyRows.length)
  dirty=true
})
bus.on('level',({skill,rank})=>{ if(!recovering){
  const unlocked=Object.values(data.actions).filter(a=>a.siege?false:a.rooms?a.gate===skill&&a.required===rank:a.skill===skill&&(a.foe?.level??a.level)===rank)
  toast(data.skills[skill].name+' level '+rank+' reached!'+(unlocked.length?' Unlocked · '+unlocked.map(a=>a.rooms?a.name:a.foe?.name||a.name).join(' & '):''))
} })
bus.on('change',()=>{save();render()})

function toggleAction(id) {
  if(state.active===id && state.running) game.pause()
  else if(game.choose(id)===false)toast('Check your materials and skill level.')
}
const testKey=SAVE_KEY+'.test'
let saveKey=SAVE_KEY,undoEdit=null
function debugCommand(name){
  if(!isKeeper())return
  const testing=saveKey===testKey
  try{
    const previousTest=localStorage.getItem(testKey)
    const panel=message=>debugPanel(state,data,saveKey===testKey,!!previousTest,!!undoEdit,message)
    if(name==='debug')return panel()
    if(!testing && name==='debug-copy' && previousTest)
      return modal('Replace test copy?','<p>This replaces your previous test progress with a fresh copy of the main save.</p><div class="buttons"><button data-close>Cancel</button><button class="danger" data-command="debug-replace">Replace test copy</button></div>')
    if((!testing && ['debug-copy','debug-replace','debug-resume'].includes(name)) || (testing && name==='debug-exit')){
      if(!save(true))return
      const destination=testing?SAVE_KEY:testKey
      const stored=localStorage.getItem(destination)
      const copy=name==='debug-copy'||name==='debug-replace'
      const next=restore(copy?rawSave:stored,data)
      if(copy)localStorage.setItem(destination,rawSave)
      saveKey=destination
      rawSave=copy?rawSave:stored
      undoEdit=null
      el('debugBadge').hidden=saveKey!==testKey
      el('dialog').close()
      load(next)
      if(adminOpen())adminCommand()
      else if(!testing && !blocked && !el('dialog').open)panel()
      return
    }
    if(!testing)return
    const key=name.slice(6)
    const {next,message}=key==='undo'
      ?{next:restore(undoEdit,data),message:'Restored the moment before your last edit'}
      :debugEdit(state,data,key,Number(el('dbg-'+key).value),el('dbg-item').value)
    const before=state
    next.savedAt=Date.now()
    state=next
    if(!save()){
      state=before
      if(!blocked)el('debugReport').textContent='Storage unavailable. Edit cancelled.'
      return
    }
    undoEdit=key==='undo'?null:JSON.stringify(before)
    game=createGame(state,data,bus)
    lastFrame=next.savedAt
    historyRows=[]
    go(page)
    panel(message)
  }catch(err){
    if(testing)el('debugReport').textContent=err.message
    else modal('Debug console','<p>Unable to load the test save. Check browser storage or replace the test copy.</p>')
  }
}
const adminUndo=[]
function adminCommand(b={}){
  if(!isKeeper())return
  const key=saveKey+'.beforeEdit'
  try{
    let backup=localStorage.getItem(key)
    const panel=(message,confirm=false)=>adminPanel(state,data,saveKey===testKey,!!localStorage.getItem(testKey),adminUndo.length,!!backup,message,confirm)
    if(!b.edit){
      if(adminNavigate(b))return
      panel()
      if(b.adminTab||b.turn||b.adminRole||b.adminPart)el('edScroll').scrollTop=0
      return
    }
    if(b.edit==='backup')return panel('Backup · '+new Date(JSON.parse(backup).savedAt).toLocaleString(),true)
    const undo=b.edit==='undo'
    const {next,message}=undo||b.edit==='restore'
      ?{next:restore(undo?adminUndo.at(-1):backup,data),message:'Restored previous save'}
      :adminDraft(state,data,b.edit,b.key,adminNumber(b))
    const before=state,snapshot=JSON.stringify(before)
    // Keep an independent recovery point even if this tab is closed.
    if(localStorage.getItem(saveKey)!==rawSave){save();return}
    localStorage.setItem(key,snapshot)
    backup=snapshot
    next.savedAt=Date.now()
    state=next
    if(!save()){
      state=before
      if(!blocked)el('edMessage').textContent='Storage unavailable. Edit cancelled.'
      return
    }
    if(undo)adminUndo.pop()
    else{
      adminUndo.push(snapshot)
      if(adminUndo.length>10)adminUndo.shift()
    }
    undoEdit=null
    game=createGame(state,data,bus)
    lastFrame=next.savedAt
    historyRows=[]
    pendingGain=null
    pace.reset()
    // Stay where the player is looking, or show the fort when it changes.
    if(b.edit.startsWith('fort')&&!el('dialog').open){selectFortTab('build');go('fort')}
    else{
      const top=window.scrollY
      go(page)
      window.scrollTo(0,top)
    }
    panel(message)
  }catch(err){
    const status=el('edMessage')
    if(status)status.textContent=err.message
    else toast('Admin unavailable · '+err.message)
  }
}
function unlockTools(){
  if(!readKey())return
  toast('Admin panel unlocked on this browser')
  showTools()
}
function showTools(){
  if(page==='settings')settings(state,backupStatus(SAVE_KEY))
  render()
}
// Leave the test copy first, so the main save is the one that stays open.
function lockTools(){
  if(saveKey===testKey)debugCommand('debug-exit')
  if(saveKey===testKey)return
  if(adminOpen())el('adminBox').close()
  setKeeper(false)
  toast('Admin panel hidden on this browser')
  showTools()
}
// A test copy is not the player's character, so it never counts as a backup.
function backedUp(message){
  if(saveKey===SAVE_KEY)markBackup(SAVE_KEY)
  toast(message)
  showTools()
}
async function command(name) {
  if(name==='lockTools')return lockTools()
  if(name==='admin')return adminCommand()
  if(name==='hideSteps'||name==='showSteps'){
    hideSteps(name==='hideSteps')
    return render()
  }
  if(name==='stats'||name==='unlocks')return openRecord(name)
  if(name==='provisions')return go('city','goods')
  if(name.startsWith('debug'))return debugCommand(name)
  if(name==="patches")return patchNotes(data)
  if(name==='guide')return modal(...guideFor(page,lastSkill))
  if(name==='potions')return potionPicker(state,data)
  if(name==='meals')return mealPicker(state,data)
  if(name==='log')return openRecord('finds')
  if(name==='reload') return location.reload()
  if(name==='backupLater'){snoozeBackup(SAVE_KEY);return render()}
  if(name==='export'){askKeep(true);return exportBox(encodeSave(state))}
  if(name==='download'){
    try{downloadBackup(el('code').value)}
    catch{return toast('Download unavailable. Use Copy code instead.')}
    el('dialog').close()
    return backedUp('Backup file saved')
  }
  if(name==='import') return importBox()
  if(name==='reset') return resetBox()
  if(name==='copy'){
    el('code').select()
    const value=el('code').value
    try { await navigator.clipboard.writeText(value);el('dialog').close();backedUp('Save copied') }
    catch { el('code').select();el('dialog').querySelector('p').textContent='Press Ctrl+C or use Copy to save the selected code.' }
  }
  if(name==='apply' || name==='erase'){
    let next
    if(name==='apply') {
      try {next=decodeSave(el('code').value,data)}
      catch(err) {el('issue').textContent=err.message;return}
    } else {
      if(el('confirm').value!=='RESET'){el('issue').textContent='Type RESET exactly to confirm.';return}
      next=fresh(data)
    }
    el('dialog').close()
    undoEdit=null
    load(next)
    if(saveKey===SAVE_KEY)name==='apply'?markBackup(SAVE_KEY):clearBackups(SAVE_KEY)
    toast(name==='apply'?'Save imported':'Progress reset')
    render()
  }
}
startClickFx()
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b) return
  // Browsers take this request more seriously after the player has done something.
  if(state.role)askKeep()
  if(b.hasAttribute('data-close')) return b.closest('dialog').close()
  if(b.dataset.expedition){
    if(el('dialog').open)el('dialog').close()
    if(!state.raids.active)raidCommand(state,data,'select',b.dataset.expedition)
    return go('raids')
  }
  if(state.raids.active&&b.id==='follow')return go('raids')
  if(state.raids.active&&b.id==='pause'){
    step()
    if(!blocked&&state.raids.active)game.pause()
    return
  }
  if((page==='raids'&&b.dataset.raid!==undefined)||(page==='legacy'&&b.dataset.legacy!==undefined)){
    step()
    if(blocked)return
    const message=(page==='raids'?raidsClick:legacyClick)(b,state,data)
    if(message)toast(message)
    save();render()
    return
  }
  if(b.dataset.train){
    step()
    if(blocked)return
    const {role,train,path}=b.dataset,first=!state.role
    if(!first&&page!=='city'&&!(page==='classes'&&train==='use'))return
    if(!game.train(role,train,path))return toast('Check the training requirements or pause combat.')
    toast(data.classes[role].name+' · '+({learn:'Hero recruited',use:'Hero active',lesson:'Technique trained',start:'Trial accepted',finish:'Specialization earned',switch:'Specialization equipped',abandon:'Trial abandoned'})[train])
    if(first){selectMap(false);go('hunts')}
    return
  }
  if(b.dataset.size){
    step()
    if(blocked)return
    if(!state.role)return go('classes')
    game.specialize(state.role,state.job,Number(b.dataset.size))
    return
  }
  if(b.id==='follow'&&!state.active)return openFinder(state,data)
  if(b.id==='follow'&&data.actions[state.active]?.region){
    selectMap(true,data.actions[state.active].region,'work')
    return go('hunts')
  }
  if(b.id==='follow'&&data.actions[state.active]?.fort)return go('fort')
  if(b.id==='follow'){
    selectMap(false)
    return go(data.tools[data.actions[state.active]?.skill]?data.actions[state.active].skill:state.active&&!data.actions[state.active].foe?'home':'hunts')
  }
  if(b.dataset.pane){document.body.dataset.battlePane=b.dataset.pane;return}
  if(b.dataset.foldPlace&&foldPlace(b.dataset.foldPlace))return
  if(b.id==='zones'||b.id==='quickMap'||b.dataset.world){selectMap(true,data.actions[state.active]?.region);return go('hunts')}
  if(b.id==='eachRate'||b.id==='hourRate'){
    hourly=b.id==='hourRate'
    el('eachRate').setAttribute('aria-pressed',String(!hourly))
    el('hourRate').setAttribute('aria-pressed',String(hourly))
    render()
    return
  }
  if(b.id==='menu') return menu(true)
  if(b.id==='shade') return menu(false)
  if(b.dataset.localStory){selectMap(true,b.dataset.localStory);return go('hunts')}
  if(b.dataset.findGame){menu(false);return openFinder(state,data)}
  if(b.dataset.page||b.dataset.resource||b.dataset.areaKey||b.dataset.huntsKey){
    if(el('dialog').open)el('dialog').close()
    if(b.dataset.areaKey||b.dataset.huntsKey){
      selectMap(true,b.dataset.areaKey||b.dataset.huntsKey,b.dataset.huntsKey?'hunts':b.dataset.gatherSite?'work':'town')
      return go('hunts')
    }
  }
  if(b.dataset.page){
    if(b.dataset.page==='dungeons'&&b.dataset.mode)selectDifficulty(b.dataset.mode)
    if(b.dataset.page==='hall')hallWing=b.dataset.wing||'orders'
    if(b.dataset.page==='hall'&&data.tools[b.dataset.tradeskill])hallSkill=b.dataset.tradeskill
    if(b.dataset.page==='guild')discipline=b.dataset.discipline||(data.tools[page]?page:discipline)
    if(b.dataset.prof)toolKey=b.dataset.prof
    if(b.dataset.page==='hunts')selectMap(false)
    return go(b.dataset.page,b.dataset.stall)
  }
  step()
  if(blocked && b.dataset.command!=='reload' && b.dataset.command!=='export') return
  if(page==='hall'&&b.dataset.followPet){
    const key=b.dataset.followPet
    if(key!=='none'&&!state.town.pets.includes(key))return
    state.town.follower=key==='none'?null:key
    save()
    render()
    return
  }
  if(page==='hall'&&b.dataset.review)return reviewProject(state,data,b.dataset.review)
  if(page==='hall'&&b.dataset.purchaseProject){
    el('dialog').close()
    const ok=purchaseProject(state,data,b.dataset.purchaseProject)
    if(ok)save()
    render()
    return toast(ok?'Purchase complete':'Purchase unavailable')
  }
  if(page==='hall'&&b.dataset.deliver){
    const ok=deliverOrder(state,data,b.dataset.deliver,Number(b.dataset.serial))
    if(ok)save()
    render()
    return toast(ok?'Order delivered · '+data.items[b.dataset.deliver].name:'Order unavailable')
  }
  if(b.dataset.adminFold)return foldAdmin()
  if(b.dataset.runFold)return foldRun(b)
  if(b.dataset.questFold)return foldQuest(b)
  if(b.dataset.monsterType)return typeWindow(data,b.dataset.monsterType)
  if(b.dataset.edit||b.dataset.adminTab||b.dataset.adminRole||b.dataset.adminPart||b.dataset.turn||b.dataset.qty)return adminCommand(b.dataset)
  if(b.dataset.fortTab){
    selectFortTab(b.dataset.fortTab)
    if(el('dialog').open)el('dialog').close()
    return page==='fort'?render():go('fort')
  }
  if(b.dataset.try)return openTryOn(state,data,b.dataset.try)
  if(b.dataset.siegeStore)return siegeStore(state,data,b.dataset.siegeStore)
  if(b.dataset.fortView){
    selectFortTab('build')
    render()
    return showBuilding(b.dataset.fortView)
  }
  if(b.dataset.fortReview)return reviewFort(state,data,b.dataset.fortReview)
  if(b.dataset.fortPay){
    el('dialog').close()
    const key=b.dataset.fortPay,ok=payFort(state,data,key,Number(b.dataset.rank))
    if(ok)game.choose(nextStage(state,data,key).id)
    else render()
    return toast(ok?'Building started · '+data.fort.buildings[key].name:'Check your coin and supplies.')
  }
  if(b.dataset.fortWork)return toggleAction(b.dataset.fortWork)
  if(b.dataset.improve&&page==='workshop'){
    const k=b.dataset.improve
    if(game.upgradeTool(k,Number(b.dataset.rank),Number(b.dataset.stage)))toast(state.trials[k]?'Trial complete':data.tools[k].type+' equipped')
    return
  }
  if(b.dataset.pace)return openRecord('rates')
  if(b.dataset.recordSkill){recordSkill=b.dataset.recordSkill;return render()}
  if(b.dataset.orders)menu(false)
  if(toolClick(b,state,data,game,()=>{save();render()}))return
  if(b.dataset.bench){
    if(el('dialog').open)el('dialog').close()
    const id=b.dataset.bench
    return data.actions[id]?go(data.actions[id].skill,undefined,id):go(id)
  }
  if(b.dataset.flask&&state.role){
    const id=b.dataset.flask
    if(id!=='off'&&(!data.items[id]?.potion||!state.items[id]))return
    const slot=state.flasks[state.role]??={selected:null,active:null,remaining:0}
    slot.selected=id==='off'?null:id
    el('dialog').close()
    save();render();toast(slot.selected?'Auto-use · '+data.items[id].name:'Potion auto-use off')
    return
  }
  if(page==='hunts'&&data.provinces[b.dataset.counter]?.market){
    const {counter,side}=b.dataset
    tradeClick(b.dataset,state,data,game,counter,side)
    selectMap(true,counter,side)
    return render()
  }
  if(b.dataset.regionTab){
    selectMap(true,b.dataset.area,b.dataset.regionTab)
    return render()
  }
  if(b.dataset.resource){
    const id=b.dataset.resource,skill=data.actions[id].skill
    go(skill,undefined,id)
    if(skill==='mining')selectVein(id)
    if(skill==='smithing'||skill==='jewels')selectPattern(id)
    return render()
  }
  if(b.dataset.local){
    const id=b.dataset.local,q=data.quests[id]
    if(q.local&&questAction(state,data,id,b.dataset.verb)){
      selectMap(true,q.local)
      save();render()
      toast(b.dataset.verb==='claim'?q.title+' · +20 reputation':'Accepted · '+q.title)
    }
    return
  }
  if(b.dataset.inspect!==undefined){
    const key=b.dataset.area
    if(investigate(state,data,key,Number(b.dataset.inspect))){
      save();render();toast('Hidden landmark · +20 reputation')
    }else toast('No trace here. Read the clue again.')
    return
  }
  if(b.dataset.wearTitle!==undefined){
    if(wearTitle(state,data,b.dataset.wearTitle)&&save())render()
    return
  }
  if(b.dataset.folio){
    folioView=[b.dataset.folio,b.dataset.missing==='1',b.dataset.group,Number(b.dataset.num||0)]
    return openRecord('awards')
  }
  if(forgeClick(b,state,data,game))return
  if(runeClick(b,state,data,game))return
  if(b.dataset.spares){
    const body=sparePrompt(state,data,b.dataset.spares)
    if(body)modal('Sell duplicates',body)
    return
  }
  if(b.dataset.sellSpares){
    const id=b.dataset.sellSpares,n=Number(b.dataset.count)
    const ok=state.items[id]>n&&game.trade('forge',id,'sell',n)
    el('dialog').close()
    toast(ok?'Sold extras · Best copy kept':'Stack changed or protected')
    return
  }
  if(b.dataset.best){
    pendingOutfit=outfitPreview(state,data,b.dataset.best)
    return
  }
  if(b.dataset.applyBest){
    const mode=b.dataset.applyBest
    if(game.manage('outfit',mode,pendingOutfit)){
      el('dialog').close()
      toast('Equipment updated')
    }else pendingOutfit=outfitPreview(state,data,mode)
    return
  }
  if(b.dataset.respec!==undefined)return modal('Reset talents?', '<p>Spend 5 silver to refund all points on your active path? Mastery and other builds stay intact.</p><div class="buttons"><button data-close>Cancel</button><button data-talent="-1">Reset talents</button></div>')
  if(b.dataset.talent!==undefined){
    const i=Number(b.dataset.talent)
    if(i===-1)el('dialog').close()
    if(page==='mastery')toast(game.manage('talent',i)?(i===-1?'Talent points refunded':'Talent improved'):'Check your points and pause combat.')
    return
  }
  if(b.dataset.buyBag!==undefined&&page==='city'){
    toast(game.manage('bag',Number(b.dataset.buyBag))?'Bag equipped · Inventory expanded':'Check your balance.')
    return
  }
  if(b.dataset.collect&&page==='inventory'){
    toast(game.manage('collect',b.dataset.collect)?'Stack collected':'Free an inventory slot first.')
    return
  }
  if(b.dataset.pauseTraining!==undefined)return game.pause()
  if(b.dataset.dish){openKitchen(state,data,b.dataset.dish);return render()}
  if(b.dataset.food){
    const id=b.dataset.food
    if(id==='ration'||(data.items[id]?.heal&&state.items[id])){
      state.food=id
      if(el('dialog').open)el('dialog').close()
      save();render();toast('Equipped · '+data.items[id].name)
    }
    return
  }
  if(b.dataset.shoal){openFishing(state,data,b.dataset.shoal);return render()}
  if(b.dataset.packFish){
    const amount=packFish(state,data,b.dataset.packFish)
    if(amount){save();render();toast('Trail rations +'+amount)}
    return
  }
  if(b.dataset.sealZone){
    const key=b.dataset.sealZone
    if(page==='hunts'&&claimRegion(state,data,key)){
      save()
      selectMap(true,key)
      render()
      toast(data.zones[key].name+' · Seal earned!')
    }
    return
  }
  if(b.dataset.objective){
    const target=data.quests[b.dataset.objective].actions[0]
    if(data.actions[target].siege){selectFortTab('battles');return go('fort')}
    if(data.actions[target].foe){
      const ids=data.quests[b.dataset.objective].actions
      const here=ids.find(k=>data.actions[k].zone===state.zone)
      selectMap(true,data.actions[here||target].zone,'hunts')
      return go('hunts')
    }
    if(data.actions[target].fort)return go('fort')
    if(data.actions[target].region){
      selectMap(true,data.actions[target].region,'work')
      return go('hunts')
    }
    go('mining')
    selectVein(target)
    return render()
  }
  if(b.dataset.quest){
    const {quest,verb}=b.dataset
    if(page==='city'&&questAction(state,data,quest,verb)){
      const q=data.quests[quest]
      save()
      const top=window.scrollY
      go('city',b.dataset.board?'quests':q.vendor)
      window.scrollTo(0,top)
      toast((verb==='accept'?'Quest accepted · ':'Reward collected · ')+q.title)
    }
    return
  }
  if(b.id==='eat')return game.eat()
  if(b.id==='autoEat'){
    const choices=balance.eatAt
    state.autoEat=choices[(choices.indexOf(state.autoEat)+1)%choices.length]
    save()
    render()
    return
  }
  if(b.dataset.pattern){selectPattern(b.dataset.pattern);render();return}
  if(b.dataset.vein){selectVein(b.dataset.vein);render();return}
  if(b.dataset.upgrade){if(game.upgradePick(Number(b.dataset.upgrade)))toast('Pickaxe upgraded and equipped');return}
  if(page==='hunts'&&b.dataset.slot){
    inventoryClick(b,game)
    go('equipment')
    setSheet(true)
    return clearSheet()
  }
  const offset=window.scrollY||0,top=b.dataset.mode&&b.getBoundingClientRect?.().top
  if(page==='city'&&cityClick(b,state,data,game)){
    if(b.dataset.stall)shop=b.dataset.stall
    holdOffset(offset)
    // Buy and Sell stay under the pointer while the stock changes.
    const twin=top&&el('city').querySelector('[data-mode="'+b.dataset.mode+'"]')
    if(twin)holdOffset(Math.max(0,offset+twin.getBoundingClientRect().top-top))
    return
  }
  if(page==='inventory'&&(b.dataset.trade||b.dataset.acceptTrade)){
    const item=data.items[b.dataset.trade||b.dataset.acceptTrade]
    tradeClick(b.dataset,state,data,game,item.slot?'forge':'goods','sell')
    return render()
  }
  if(page==='equipment'||page==='inventory'){
    const result=inventoryClick(b,game)
    if(result){
      if(typeof result==='string')toast(result)
      else{
        render()
        if(b.dataset.item||b.dataset.slot)clearSheet()
      }
      return
    }
  }
  if(b.dataset.command){menu(false);return command(b.dataset.command)}
  if(b.id==='saveNow'){menu(false);return save(true)}
  if(page==='dungeons'||page==='fort'){
    const {quarter,inspectMark,redeem}=b.dataset
    if(quarter)return quartermaster(state,data,quarter)
    const item=data.items[inspectMark||redeem]
    if(item&&data.dungeons[item.markSource]?.siege){
      if(redeem&&game.manage('redeem',redeem))toast(item.name+(state.overflow[redeem]?' · In overflow':' · In inventory'))
      return siegeStore(state,data,item.markSource,inspectMark)
    }
    if(item?.markSource){
      if(inspectMark)return quartermaster(state,data,item.role,inspectMark)
      if(game.manage('redeem',redeem))toast(item.name+(state.overflow[redeem]?' · In overflow':' · In inventory'))
      return quartermaster(state,data,item.role)
    }
  }
  if(b.dataset.book){gearSets=b.dataset.book==='sets';return openRecord('armory')}
  if(b.dataset.forecast)return showForecast(state,data,b.dataset.forecast)
  if(b.dataset.difficulty){selectDifficulty(b.dataset.difficulty);render();return}
  if(b.dataset.loot)return lootTable(data,b.dataset.loot,state,b.dataset.codex)
  if(b.dataset.preview){selectMap(true,b.dataset.preview);return page==='hunts'?render():go('hunts')}
  if(b.id==='map'){selectMap(true);render();window.scrollTo(0,0);return}
  if(b.id==='returnFight'){selectMap(false);render();window.scrollTo(0,0);return}
  if(b.dataset.hunt){
    if(!state.role)return go('classes')
    selectMap(false)
    if(b.dataset.hunt===state.active && state.running) render()
    else if(game.choose(b.dataset.hunt)===false)return
    if(page!=='hunts')go('hunts')
    window.scrollTo(0,0)
    return
  }
  if((b.id==='fightToggle'&&data.actions[state.target]?.foe?.rare||b.id==='pause'&&data.actions[state.active]?.foe?.rare)&&state.tracks[state.zone]!==-1){
    selectMap(true,state.zone,'work')
    return go('hunts')
  }
  if(b.id==='fightToggle') return !state.role&&!state.running?go('classes'):toggleAction(state.target)
  if(b.id==='pause') return toggleAction(state.active)
  if(b.dataset.route) return toggleAction(b.dataset.route)
})
document.addEventListener('keydown',e=>{
  if(el('dialog').open){
    if(e.target?.id==='findGame'&&e.key==='Enter'){
      e.preventDefault()
      el('findList').querySelector('button')?.click()
    }
    return
  }
  if(nudgeAdmin(e))return
  if(adminOpen()&&(e.key==='F8'&&!e.repeat||e.key==='Escape'&&e.target?.closest?.('#adminBox'))){
    e.preventDefault()
    return el('adminBox').close()
  }
  if(e.key==='F8'&&!e.repeat&&isKeeper()){
    e.preventDefault();step()
    if(!blocked){menu(false);adminCommand()}
    return
  }
  if((e.key==='/'||(e.ctrlKey||e.metaKey)&&e.key?.toLowerCase()==='k')&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)){
    e.preventDefault();menu(false);return openFinder(state,data)
  }
  if(e.key==='Escape'){
    if(el('rail').classList.contains('open'))menu(false)
    else if(closeSheet())return
    else if(['raids','legacy','journey'].includes(page)||page==='hall'||page==='guild'||page==='dungeons'||page==='city'||page==='classes'||page==='journal'||page==='settings'||page==='equipment'||page==='inventory')go('back')
    else if(page==='hunts'&&state.zone){selectMap(false);render()}
  }
  if(e.code==='Space' && !e.repeat && page==='hunts' && state.zone && el('fightToggle') && e.target===document.body && !blocked){
    e.preventDefault()
    step()
    if(!blocked)toggleAction(state.target)
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='edSearch')return adminSearch(state,data,e.target.value)
  if(e.target.id==='findGame')return finderResults(state,data,e.target.value)
  if(e.target.id==='dbg-search')return debugFilter(state,data,e.target.value)
  if(e.target.id==='searchBag'||e.target.id==='orderBag'){
    inventoryFilter(e.target)
    drawInventory(state,data)
  }
})
document.addEventListener('change',e=>{
  if(e.target.id==='codeFile'){
    const file=e.target.files[0]
    if(!file)return
    if(file.size>2000000){el('issue').textContent='That file is too large to be an Ithra backup.';return}
    file.text().then(text=>{el('code').value=text.trim();el('issue').textContent=''},()=>{el('issue').textContent='That file could not be read.'})
    return
  }
  orderSelect(e.target,state,data)
  const field=e.target.dataset.option
  if(!field || blocked) return
  step()
  const kind=typeof state.options[field]
  state.options[field]=kind==='boolean'?e.target.checked:kind==='number'?Number(e.target.value):e.target.value
  save()
  render()
})
document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake())
window.addEventListener('pagehide',suspend)
window.addEventListener('pageshow',wake)

for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(type,dragAdmin)
window.addEventListener('resize',placeAdmin)
window.addEventListener('hashchange',unlockTools)
for(const type of ['pointerdown','pointerup','pointercancel'])document.addEventListener(type,()=>{held=type==='pointerdown'?Date.now():0},true)
for(const node of document.querySelectorAll('[data-icon]')) node.innerHTML=icon(node.dataset.icon)
el('nav').innerHTML=navigation(data)
el('routes').innerHTML=routeCards(data)
el('skill').textContent=Object.values(data.skills)[0].name
try {rawSave=localStorage.getItem(saveKey)} catch { /* Leave export available. */ }
let initial
try {initial=rawSave===null?fresh(data):restore(rawSave,data)}
catch {
  // Avoid overwriting an unreadable save, even during automatic saves.
  blocked=true
  initial=fresh(data)
}
load(initial)
if(blocked) {
  el('saved').textContent='Original save preserved'
  modal('Unreadable save','<p>Your stored save could not be opened. Copy the original text below for recovery, or clear this game’s data to start fresh.</p><textarea id="recovery" readonly aria-label="Original data"></textarea><button class="danger wide" id="discard">Reset damaged save</button>')
  el('recovery').value=rawSave
  el('discard').onclick=()=>{
    if(confirm('Permanently remove this unreadable save?')){
      localStorage.removeItem(SAVE_KEY)
      location.reload()
    }
  }
}
unlockTools()
checkKeep()
if(!blocked){
  openBackupNote(state,SAVE_KEY)
  drawBackupNote(SAVE_KEY)
}
requestAnimationFrame(frame)


})()
