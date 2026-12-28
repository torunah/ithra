import test from 'node:test'
import assert from 'node:assert/strict'
import '../dist/data/skills.js'
import '../dist/data/classes.js'
import '../dist/data/items.js'
import '../dist/data/monsters.js'
import '../dist/data/zones.js'
import '../dist/data/actions.js'
import '../dist/data/mining.js'
import '../dist/data/recipes.js'
import '../dist/data/fishing.js'
import '../dist/data/cooking.js'
import '../dist/data/dungeons.js'
import '../dist/data/alchemy.js'
import '../dist/data/jewels.js'
import '../dist/data/equipment.js'
import {fresh,restore,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {earlierCurves,longRoadCurves,skillCurve,curve,combatCurve,routeCurve,classCurve,combatGain,xpProgress,level,splitCoins} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'

const data=globalThis.IthraData
// Seed unlocked paths for combat tests that previously selected them at creation.
function equipTrained(state,game,key,id,size){
  const running=state.running
  game.pause()
  const r=state.training[key]??={xp:classCurve[10],rank:1,known:[id],selected:id,trial:null,progress:0}
  if(!r.known.includes(id))r.known.push(id)
  if(state.role!==key)assert.ok(game.train(key,'use'))
  if(state.job!==id)assert.ok(game.train(key,'switch',id))
  assert.ok(game.specialize(key,id,size))
  state.running=running
}
function setup(){
  const state=fresh(data,0), bus=createBus()
  const game=createGame(state,data,bus)
  game.choose('scout')
  return {state,game,bus}
}
test('XP curve boundaries and coin conversion',()=>{
  assert.equal(curve[2],83)
  assert.equal(curve[99],13034431)
  assert.equal(curve[120],104273167)
  for(let i=2;i<=120;i++){
    assert.equal(level(curve[i]-1,true),i-1)
    assert.equal(level(curve[i],true),i)
  }
  assert.equal(level(curve[120]),99)
  assert.deepEqual(splitCoins(12345),[1,23,45])
})
test('100 ms ticks conserve irregular frame times and fractional saves',()=>{
  const {state,game}=setup()
  for(const ms of [19,40,248,2033,659]) game.advance(ms)
  assert.equal(state.items.note,0)
  assert.equal(state.remainder,99)
  const next=decodeSave(encodeSave(state),data)
  createGame(next,data,createBus()).advance(1)
  assert.equal(next.items.note,1)
  assert.equal(next.copper,4)
  assert.equal(next.xp.wayfinding,12)
})
test('pause preserves progress and switching changes only future rewards',()=>{
  const {state,game}=setup()
  game.advance(2100);game.pause()
  game.advance(30000)
  assert.equal(state.elapsed,2100)
  game.choose('scout');game.advance(900)
  game.advance(2400);game.choose('deliver')
  game.advance(7999)
  assert.equal(state.items.seal,0)
  game.advance(1)
  assert.deepEqual(state.items,{...fresh(data).items,note:1,seal:1})
  assert.equal(state.copper,36)
})
test('a level-up event fires once on crossing the threshold',()=>{
  const {state,game,bus}=setup()
  const levels=[]
  bus.on('level',e=>levels.push(e.rank))
  game.advance(45000)
  assert.equal(state.xp.wayfinding,180)
  assert.deepEqual(levels,[3])
})
test('12-hour catch-up matches tick-by-tick play and cannot double-count',()=>{
  const a=setup(),b=setup()
  a.game.advance(712);b.game.advance(712)
  for(let j=0;j<432000;j++) a.game.advance(100)
  const summary=catchUp(b.state,26*3600000,b.game.advance)
  assert.equal(summary.applied,43200000)
  assert.equal(summary.gain.count,14400)
  assert.equal(summary.gain.copper,57600)
  assert.deepEqual({...a.state,savedAt:b.state.savedAt},b.state)
  assert.equal(catchUp(b.state,b.state.savedAt,b.game.advance).gain,null)
})
test('idle, paused, disabled, short caps and negative wall-clock intervals',()=>{
  const {state,game}=setup()
  state.options.cap=1
  assert.equal(catchUp(state,7200000,game.advance).gain.count,1200)
  assert.equal(catchUp(state,7000000,game.advance).gain,null)
  state.options.cap=0
  assert.equal(catchUp(state,9000000,game.advance).gain,null)
  game.pause()
  assert.equal(catchUp(state,15000000,game.advance),null)
})
test('v1 migrates, v2 roundtrips, future and malformed saves are rejected',()=>{
  const {state,game}=setup()
  game.advance(6100)
  const old={...structuredClone(state),version:1,wallet:state.copper}
  delete old.copper
  delete old.remainder
  state.xp.wayfinding=17
  assert.deepEqual(restore(JSON.stringify(old),data),state)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
  for(const change of [{version:state.version+1},{active:'missing'},{elapsed:-1},{copper:1.9},{options:{...state.options,cap:99}}]){
    assert.throws(()=>decodeSave(encodeSave({...state,...change}),data))
  }
  assert.throws(()=>decodeSave('bad code',data))
})
test('a pre-Adventuring save keeps the route, coins, inventory and XP',()=>{
  const {state,game}=setup()
  game.advance(18800)
  const old=structuredClone(state)
  old.version=2
  delete old.zone
  delete old.xp.adventuring
  delete old.counts.vale
  delete old.counts.reach
  delete old.items.tusk
  delete old.items.pelt
  state.xp.wayfinding=52
  assert.deepEqual(restore(JSON.stringify(old),data),state)
})
test('first kills, no free rewards on switching, and restore of a paused hunt',()=>{
  const {game,state}=setup()
  game.choose('vale')
  game.advance(6399)
  assert.equal(state.items.pelt,0)
  game.advance(1)
  assert.equal(state.items.pelt,1)
  game.advance(700)
  game.choose('reach')
  assert.equal(state.elapsed,0)
  game.advance(9600)
  assert.equal(state.items.tusk,1)
  assert.equal(state.xp.adventuring,42)
  assert.equal(state.xp.wayfinding,0)
  assert.equal(state.copper,21)
  game.advance(2600)
  game.pause()
  const back=decodeSave(encodeSave(state),data)
  assert.equal(back.zone,'reach')
  assert.equal(back.elapsed,400)
  assert.deepEqual(back.hunt,state.hunt)
  assert.equal(back.running,false)
  game.choose('scout')
  game.advance(3000)
  assert.equal(state.zone,'reach')
  assert.equal(state.xp.adventuring,42)
})
for(const id of ['reach','vale']) test('offline vs live hunts through level-ups: '+id,()=>{
  const a=setup(),b=setup()
  a.game.choose(id);b.game.choose(id)
  for(let n=0;n<432000;n++)a.game.advance(100)
  catchUp(b.state,48000000,b.game.advance)
  assert.deepEqual({...a.state,savedAt:b.state.savedAt},b.state)
  assert.deepEqual(restore(JSON.stringify(b.state),data),b.state)
})

test('v3 migration adds only starter gear, swapped equipment and invalid slots',()=>{
  const {state,game}=setup()
  game.choose('vale')
  while(state.counts.vale<3 && state.hunt.time<60000)game.advance(100)
  game.choose('scout')
  state.roll=state.savedAt
  const legacy={...state,version:3,items:{note:0,seal:0,pelt:3,tusk:0}}
  delete legacy.equipped
  const migrated=restore(JSON.stringify(legacy),data)
  assert.equal(migrated.items.fang,0)
  assert.equal(migrated.items.pelt,3)
  assert.equal(migrated.items.bow,1)
  assert.equal(game.equip('chest','bow'),false)
  assert.equal(game.equip('ranged','bow'),true)
  assert.equal(game.equip('ranged','bow'),false)
  assert.equal(state.items.bow,0)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
  assert.throws(()=>restore(JSON.stringify({...state,equipped:{head:'bow'}}),data))
  assert.throws(()=>restore(JSON.stringify({...state,items:{...state.items,bow:1}}),data))
  assert.ok(game.train('ranger','learn'))
  game.choose('vale')
  state.xp.adventuring=combatCurve[10]
  state.items.longbow=2
  game.equip('ranged','longbow')
  assert.equal(state.items.longbow,1)
  assert.equal(state.items.bow,1)
  game.equip('ranged',null)
  assert.equal(state.items.longbow,2)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
})
test('mid-hunt gear works while paused and offline and cannot create extra loot',()=>{
  const a=setup(),b=setup()
  for(const {game,state} of [a,b]){
    game.choose('vale');game.advance(4500);game.pause()
    game.equip('ranged','bow')
    assert.equal(state.elapsed,1600)
    assert.equal(state.running,false)
    assert.equal(state.counts.vale,0)
    assert.deepEqual(restore(JSON.stringify(state),data),state)
    game.choose('vale');game.advance(400)
    assert.equal(state.counts.vale,1)
  }
  for(let n=0;n<432000;n++)a.game.advance(100)
  catchUp(b.state,43200000,b.game.advance)
  assert.deepEqual({...a.state,savedAt:b.state.savedAt},b.state)
  assert.equal(a.state.items.pelt,a.state.counts.vale)
  assert.ok(a.state.items.furwrap>1)
})

import {mitigation,attributes,fightStats,rollHit} from '../dist/js/core/formulas.js'
test('combat rolls cover the range, crits, misses and dodges, with armour capped at 75%',()=>{
  const {state}=setup()
  const stats=fightStats(data.monsters.wolf,0,attributes(state.equipped,data))
  assert.equal(stats.health,50)
  assert.equal(mitigation(100,10),1/3)
  assert.equal(mitigation(50000,1),.75)
  const outcomes=new Set()
  for(let n=0;n<1000;n++){
    const {amount,kind}=rollHit(state,stats,true)
    outcomes.add(kind)
    if(kind==='Critical')assert.ok([10,12,14].includes(amount))
    else if(kind==='Hit')assert.ok(amount>=5 && amount<=7)
    else assert.equal(amount,0)
  }
  assert.equal(outcomes.size,4)
})
test('v4 partial hunts retain progress and loot, then replay identically across reload',()=>{
  const {game,state}=setup()
  game.choose('vale');game.equip('ranged','bow')
  const old={...state,version:4,elapsed:2400}
  delete old.hunt;delete old.roll
  const migrated=restore(JSON.stringify(old),data)
  assert.equal(migrated.hunt.wounds,9)
  assert.equal(migrated.elapsed,1000)
  assert.equal(migrated.counts.vale,0)
  const live=createGame(migrated,data,createBus())
  live.advance(3300)
  const copy=decodeSave(encodeSave(migrated),data)
  live.advance(30000)
  createGame(copy,data,createBus()).advance(30000)
  assert.deepEqual(copy,migrated)
  assert.throws(()=>restore(JSON.stringify({...copy,hunt:{...copy.hunt,log:[{kind:'<bad>'}]}}),data))
})

for(const [role,c] of Object.entries(data.classes)){
  for(const [job,skill] of Object.entries(c.jobs)){
    test(role+' / '+job+' uses the correct targets, persists and replays offline',()=>{
      const {state,game}=setup()
      equipTrained(state,game,role,job,3)
      game.choose('reach')
      const speed=(c.weapon||data.basicBow).swing
      game.advance(speed)
      const first=state.hunt.log[0]
      assert.equal(first.special,true)
      assert.equal(first.targets,skill.targets)
      assert.equal(state.hunt.cooldown,skill.cooldown)
      assert.equal(state.hunt.others.some(n=>n>0),skill.targets>1)
      const copy=decodeSave(encodeSave(state),data)
      const offline=createGame(copy,data,createBus())
      for(let n=0;n<432000;n++)game.advance(100)
      catchUp(copy,43200000,offline.advance)
      assert.deepEqual({...state,savedAt:copy.savedAt},copy)
      assert.equal(state.counts.reach,state.items.tusk)
      assert.equal(state.counts.reach*24,state.xp.adventuring)
      assert.equal(state.counts.reach*12,state.copper)
      assert.ok(state.counts.reach>0)
      assert.deepEqual(restore(JSON.stringify(state),data),state)
    })
  }
}
test('legacy saves and free class changes preserve earned loot and do not interrupt routes',()=>{
  const {state,game}=setup()
  game.choose('vale')
  game.advance(12500)
  const legacy=structuredClone(state)
  legacy.version=5
  for(const key of ['role','job','size'])delete legacy[key]
  delete legacy.hunt.others;delete legacy.hunt.cooldown
  for(const e of legacy.hunt.log){delete e.special;delete e.targets;delete e.kills}
  state.xp.adventuring=19
  assert.deepEqual(restore(JSON.stringify(legacy),data),{...state,lootRoll:fresh(data,0).lootRoll})
  game.choose('deliver')
  game.advance(7500)
  const items=structuredClone(state.items)
  equipTrained(state,game,'arcanist','storm',3)
  assert.deepEqual(items,state.items)
  game.advance(500)
  assert.equal(state.items.seal,1)
  assert.equal(game.specialize('ranger','storm',3),false)
  assert.throws(()=>restore(JSON.stringify({...state,job:'__proto__'}),data))
})

test('v6 starter save keeps its active hunt, loadout and earned gear',()=>{
  const {state,game}=setup()
  equipTrained(state,game,'ranger','marksman',1)
  game.choose('vale')
  game.advance(90000)
  state.items.fang=1
  assert.ok(game.equip('neck','fang'))
  const old=structuredClone(state)
  state.training.ranger.xp=classCurve[10]
  old.version=6
  delete old.target
  for(const id of Object.keys(old.counts))if(data.actions[id].foe?.level>1)delete old.counts[id]
  for(const id of Object.keys(old.items))if(!old.items[id])delete old.items[id]
  old.items.fang=0
  state.xp.adventuring=521
  assert.deepEqual(restore(JSON.stringify(old),data),{...state,mastery:{},lootRoll:fresh(data,0).lootRoll})
})
test('new zones have two regular hunts and a boss, and blocked hunts preserve the active encounter',()=>{
  const {state,game}=setup()
  equipTrained(state,game,'vanguard','duelist',1)
  const zones=Object.entries(data.zones).filter(([,z])=>z.range[0]>1)
  assert.equal(zones.length,5)
  let previous=4
  for(const [zone,z] of zones){
    assert.equal(z.range[0],previous+1)
    previous=z.range[1]
    const entries=Object.entries(data.actions).filter(([,a])=>a.zone===zone)
    assert.equal(entries.length,3)
    assert.equal(entries[0][1].foe.level,z.range[0])
    for(const [id,a] of entries){
      assert.ok(a.foe.level<=z.range[1])
      state.xp.adventuring=combatCurve[a.foe.level]-1
      const before=structuredClone(state)
      assert.equal(game.choose(id),false)
      assert.deepEqual(state,before)
      state.xp.adventuring++
      game.choose(id)
      assert.equal(state.active,id)
      assert.equal(state.zone,zone)
      assert.equal(state.target,id)
      game.advance(1500)
      assert.deepEqual(decodeSave(encodeSave(state),data),state)
      const corrupt=structuredClone(state)
      corrupt.xp.adventuring=0
      assert.throws(()=>restore(JSON.stringify(corrupt),data))
    }
  }
})
// Give long-duration loot and replay tests a survivable late-game loadout.
function provision(state,game){
  state.food='meal_smoke';state.items.meal_smoke=50000
  for(const id of ['chaincoat','citycap','watchshield','rivets','spellstaff','thornshot','oathsteel','highbow','bronzePlate4','trueBoots4','crestGuard4','silverHelm4','sunMail4','mitts4']){
    if(data.items[id].requiredCombat<=level(state.xp.adventuring,false,'adventuring'))state.items[id]=1
  }
  game.manage('outfit','balanced')
}
test('all new pack hunts roll per kill and stack equipment across offline sessions',()=>{
  for(const [id,a] of Object.entries(data.actions).filter(([,a])=>a.foe?.level>1&&!a.foe.boss)){
    const {state,game}=setup()
    equipTrained(state,game,'arcanist','storm',3)
    state.xp.adventuring=combatCurve[a.foe.level]
    provision(state,game)
    game.choose(id)
    const item=Object.keys(a.foe.loot)[0]
    const {gain}=catchUp(state,43200000,game.advance)
    assert.ok(gain.items[item]>1)
    assert.equal(state.items[item],gain.items[item])
    assert.equal(gain.xp,combatGain(a,combatCurve[a.foe.level],gain.count))
    assert.equal(state.copper,a.copper*gain.count)
    assert.equal(state.items[Object.keys(a.items)[0]],gain.count)
    assert.equal(state.counts[id],gain.count)
    assert.deepEqual(restore(JSON.stringify(state),data),state)
    const next=catchUp(state,86400000,game.advance)
    assert.equal(state.items[item],gain.items[item]+next.gain.items[item])
    game.choose('scout')
    const back=restore(JSON.stringify(state),data)
    assert.equal(back.target,id)
    assert.equal(back.zone,a.zone)
  }
})

import {lootAt,lootScale,lootChance,rollLoot} from '../dist/js/core/formulas.js'
test('every monster has valid gear intervals, with starter mobs capped at Rare and Legendaries only at 30+',()=>{
  const included=new Set()
  for(const foe of Object.values(data.monsters)){
    const table=Object.entries(foe.loot),tiers=new Set()
    let start=0
    for(const [id,weight] of table){
      assert.ok(Number.isInteger(weight)&&weight>0)
      assert.ok(data.items[id].slot)
      assert.ok(!included.has(id))
      included.add(id)
      tiers.add(data.items[id].rarity)
      assert.equal(lootAt(table,start),id)
      assert.equal(lootAt(table,start+weight-1),id)
      if(data.items[id].rarity===4)assert.equal(lootChance(weight),foe.boss?'0.5%':'0.1%')
      if(data.items[id].rarity===5)assert.equal(lootChance(weight),foe.boss?'0.1%':'0.02%')
      start+=weight
    }
    assert.ok(start<lootScale)
    assert.equal(lootAt(table,start),null)
    assert.deepEqual([...tiers],foe.boss?(foe.level<30?[4]:[4,5]):foe.level<5?[1,2,3]:foe.level<30?[1,2,3,4]:[1,2,3,4,5])
  }
  for(const a of Object.values(data.dungeons)){
    for(const id of Object.keys(a.foe.loot)){
      assert.ok(data.items[id].slot)
      assert.ok(!included.has(id))
      included.add(id)
    }
  }
  assert.equal(included.size,Object.entries(data.items).filter(([id,item])=>item.slot&&!item.markSource&&!item.crafted&&!item.starter&&!data.city.vendors.forge.stock[id]).length)
})
test('first wolf kill can roll a Rare and passing 75 kills grants nothing special',()=>{
  const {state,game}=setup()
  for(const count of [0,74,75000]){
    const copy=structuredClone(state)
    copy.counts.vale=count
    const hunt=createGame(copy,data,createBus())
    hunt.choose('vale')
    hunt.advance(6400)
    assert.equal(copy.items.longbow,0)
    assert.equal(copy.items.cloak,0)
  }
  // Choose a deterministic fixture landing in the actual 2,400-ticket interval.
  for(let n=0;n<100000;n++){
    const r={lootRoll:n,finds:[]},items={}
    rollLoot(r,data.monsters.wolf,1,items,data)
    if(items.moon){state.lootRoll=n;break}
  }
  game.choose('vale')
  game.advance(6400)
  assert.equal(state.counts.vale,1)
  assert.equal(state.items.moon,1)
  assert.deepEqual(state.finds,['moon'])
  const copy=decodeSave(encodeSave(state),data)
  assert.deepEqual(copy,state)
  assert.throws(()=>restore(JSON.stringify({...copy,finds:['unknown']}),data))
})
test('v7 migration keeps equipped rewards, never grants gear based on total kills',()=>{
  const {state}=setup()
  state.version=7
  delete state.lootRoll;delete state.finds
  state.counts.reach=500
  state.equipped.chest='plate'
  state.items.pyreheart=1
  const back=restore(JSON.stringify(state),data)
  assert.equal(back.equipped.chest,null)
  assert.equal(back.items.plate,1)
  assert.equal(back.items.pyreheart,1)
  assert.equal(back.items.ruby,0)
  assert.deepEqual(back.finds,[])
})
test('each pack member gets its own roll and rare history is bounded and saved',()=>{
  const s=fresh(data,0),single=structuredClone(s)
  const foe={loot:{moon:500000,ruby:500000}}
  rollLoot(s,foe,30,s.items,data)
  for(let i=0;i<30;i++)rollLoot(single,foe,1,single.items,data)
  assert.deepEqual(single,s)
  assert.equal(s.items.moon+s.items.ruby,30)
  assert.equal(s.finds.length,12)
  const game=createGame(s,data,createBus())
  const n=s.items.moon
  assert.ok(game.equip('ring1','moon')&&game.equip('ring2','moon'))
  assert.equal(s.items.moon,n-2)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})

test('each zone ends with one solo boss, three exclusive epics and at most one legendary',()=>{
  const bosses=[]
  for(const z of Object.values(data.zones)){
    const list=z.hunts.map(id=>data.monsters[id])
    const selected=list.filter(f=>f.boss)
    assert.equal(selected.length,1)
    const boss=selected[0]
    assert.equal(boss.level,z.range[1])
    assert.ok(list.filter(f=>!f.boss).every(f=>f.health<boss.health))
    const pool=Object.keys(boss.loot).map(id=>data.items[id])
    assert.equal(pool.filter(item=>item.rarity===4).length,3)
    assert.equal(pool.filter(item=>item.rarity===5).length,boss.level>=30?1:0)
    bosses.push(boss)
  }
  assert.equal(new Set(bosses).size,7)
})

test('old saves populate missing bosses and items without changing prior loot or progress',()=>{
  const {state,game}=setup()
  equipTrained(state,game,'ranger','volley',3)
  game.choose('vale')
  game.advance(9000)
  const old=structuredClone(state)
  for(const [id,a] of Object.entries(data.actions))if(a.foe?.boss){
    delete old.counts[id]
    for(const gear of Object.keys(a.foe.loot))delete old.items[gear]
  }
  assert.deepEqual(decodeSave(encodeSave(old),data),state)
})

test('boss combat stays solo across class switches, save, offline and resuming pack hunts',()=>{
  for(const [id,a] of Object.entries(data.actions).filter(([,a])=>a.foe?.boss&&!a.rooms)){
    const {state,game}=setup()
    equipTrained(state,game,'ranger','volley',3)
    state.xp.adventuring=combatCurve[a.foe.level]-1
    assert.equal(game.choose(id),false)
    state.xp.adventuring++
    provision(state,game)
    game.choose(id)
    assert.equal(state.hunt.others.length,0)
    equipTrained(state,game,'arcanist','storm',3)
    assert.equal(state.active,null)
    assert.equal(game.choose(id),false)
    state.xp.adventuring=combatCurve[a.foe.level]
    provision(state,game)
    game.choose(id)
    game.advance(4500)
    assert.equal(state.hunt.others.length,0)
    assert.ok(state.hunt.log.length && state.hunt.log.every(e=>e.targets===1))
    const copy=decodeSave(encodeSave(state),data)
    const previousKills=state.counts[id]
    const offline=createGame(copy,data,createBus())
    const {gain}=catchUp(copy,3600000,offline.advance)
    for(let i=0;i<3600;i++)game.advance(1000)
    state.savedAt=3600000 // The UI timestamps live saves, catchUp timestamps offline saves.
    assert.deepEqual(copy,state)
    assert.equal(gain.count,state.counts[id]-previousKills)
    assert.ok(gain.count>1)
    assert.equal(gain.xp,combatGain(a,state.xp.adventuring-gain.xp,gain.count))
    assert.ok(Object.keys(a.foe.loot).reduce((n,k)=>n+state.items[k],0)<=gain.count)
    assert.deepEqual(restore(JSON.stringify(state),data),state)
    game.choose('vale')
    assert.equal(state.hunt.others.length,2)
  }
})

test('Highmere vendors validate trades and preserve equipment, progress and coins',()=>{
  const {state,game}=setup()
  equipTrained(state,game,'ranger','marksman',1)
  game.choose('vale')
  game.advance(800)
  const before=structuredClone(state)
  for(const n of [0,-1,0.5,NaN,Infinity,1])assert.equal(game.trade('goods','pelt','buy',n),false)
  assert.deepEqual(before,state)
  state.copper=10000000
  for(const [vendor,v] of Object.entries(data.city.vendors)){
    for(const [id,price] of Object.entries(v.stock)){
      if(data.items[id].recipe){assert.equal(game.trade(vendor,id,'buy',2),false);continue}
      const coins=state.copper,owned=state.items[id]
      assert.ok(game.trade(vendor,id,'buy',2))
      assert.equal(state.copper,coins-price*2)
      assert.equal(state.items[id],owned+2)
      assert.equal(game.trade(vendor,id,'sell',owned+3),false)
      assert.ok(game.trade(vendor,id,'sell',2))
      assert.ok(state.copper<coins)
    }
  }
  assert.equal(game.trade('forge','bow','sell',1),false)
  assert.equal(game.trade('forge','longbow','buy',1),false)
  assert.equal(game.trade('goods','rivets','buy',1),false)
  game.trade('forge','rivets','buy',1)
  assert.ok(game.equip('hands','rivets'))
  assert.equal(game.trade('forge','rivets','sell',1),false)
  assert.equal(state.elapsed,before.elapsed)
  assert.equal(state.active,'vale')
  assert.deepEqual(restore(JSON.stringify(state),data),state)
})

test('mining matches 12 hours of live swings across mastery, gem rolls and XP cap',()=>{
  const {game,state}=setup()
  game.choose('copperOre')
  game.advance(900)
  const copy=decodeSave(encodeSave(state),data)
  const offline=createGame(copy,data,createBus())
  const {gain}=catchUp(copy,43200000,offline.advance)
  for(let i=0;i<18000;i++)game.advance(2400)
  state.savedAt=43200000
  assert.deepEqual(copy,state)
  assert.equal(gain.count,18000)
  assert.ok(state.items.copperOre>21000)
  assert.ok(state.items.emerald && state.items.rubyGem)
  assert.ok(state.items.pebble<=1)
  assert.equal(game.trade('goods','pebble','sell',1),false)
  state.xp.mining=skillCurve('mining')[60]-1
  assert.equal(game.choose('dragonstoneOre'),false)
  game.advance(2400)
  game.choose('dragonstoneOre')
  game.advance(7000)
  assert.equal(state.xp.mining,skillCurve('mining')[60])
  assert.equal(state.items.dragonstoneOre,1)
  assert.deepEqual(restore(JSON.stringify(state),data),state)
})
test('mining gates, upgrades, trades and legacy saves',()=>{
  const {state,game}=setup()
  const old=structuredClone(state)
  old.version=8
  delete old.pick;delete old.mineRoll;delete old.xp.mining
  for(const [id,a] of Object.entries(data.actions))if(a.skill==='mining'){
    delete old.items[id];delete old.counts[id]
  }
  assert.deepEqual(restore(JSON.stringify(old),data),state)
  assert.equal(game.choose('tinOre'),false)
  assert.equal(state.active,'scout')
  game.choose('copperOre')
  state.copper=250
  assert.equal(game.upgradePick(1),false)
  state.xp.mining=skillCurve('mining')[5]-480
  game.advance(2400*40+1200)
  assert.equal(game.upgradePick(2),false)
  assert.equal(game.upgradePick(1),true)
  assert.equal(state.copper,0)
  assert.equal(state.elapsed,1100)
  assert.equal(game.upgradePick(1),false)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
  assert.equal(game.advance(1100).count,1)
  assert.ok(game.trade('goods','copperOre','sell',5))
  assert.equal(state.copper,20)
  game.choose('tinOre')
  game.advance(2300)
  assert.equal(state.items.tinOre,1)
  game.choose('vale')
  game.advance(5000)
  assert.equal(state.items.tinOre,1)
})

test('starter zones progress through 1, 2, 4 and 6 and legacy boss saves load',()=>{
  for(const zone of ['vale','reach']){
    const ids=data.zones[zone].hunts
    assert.deepEqual(ids.map(id=>data.monsters[id].level),[1,2,4,6])
    const {state,game}=setup()
    state.xp.adventuring=curve[4]
    assert.equal(game.choose(ids[3]),false)
    Object.assign(state,{version:9,zone,active:ids[3],target:ids[3]})
    delete state.xp.smithing
    const next=restore(JSON.stringify(state),data)
    assert.equal(next.xp.smithing,0)
    assert.equal(next.active,null)
    assert.equal(next.xp.adventuring,combatCurve[4])
  }
})
test('every recipe consumes exact materials and stops when empty, even offline',()=>{
  const recipes=Object.entries(data.actions).filter(([,a])=>a.skill==='smithing'&&a.inputs)
  assert.equal(recipes.length,32)
  for(const [id,a] of recipes){
    const {state,game}=setup()
    state.xp.smithing=skillCurve('smithing')[a.level]
    assert.equal(game.choose(id),false)
    for(const [key,n] of Object.entries(a.inputs)){
      assert.ok(data.items[key])
      state.items[key]=n*3
    }
    if(a.plan){
      assert.equal(game.choose(id),false)
      state.items[a.plan]=1
    }
    game.choose(id)
    const {gain}=catchUp(state,43200000,game.advance)
    assert.equal(gain.count,3)
    assert.equal(state.running,false)
    for(const key of Object.keys(a.inputs))assert.equal(state.items[key],0)
    assert.equal(a.outputs.reduce((n,k)=>n+state.items[k],0),3)
    assert.deepEqual(restore(JSON.stringify(state),data),state)
    if(a.plan)assert.equal(state.items[a.plan],1)
  }
})
test('craft quality is identical across offline batching and live mastery levels',()=>{
  const a=setup(),b=setup()
  for(const x of [a,b]){x.state.items.copperBar=800;x.game.choose('shiv')}
  a.game.advance(5100*400)
  for(let i=0;i<400;i++)b.game.advance(5100)
  assert.deepEqual(a.state,b.state)
  a.game.train('vanguard','learn')
  assert.ok(a.game.equip('main','shiv1'))
})
test('boss plans are permanent, unique and drop from the correct bosses',()=>{
  for(const id of ['rimefang','brasshide','varrok']){
    const {state}=setup(),foe=data.monsters[id],items={}
    rollLoot(state,foe,10000,items,data)
    assert.equal(items[foe.plan.id],1)
    assert.ok(data.actions[data.items[foe.plan.id].recipe])
  }
})

test('Hollowdeep requires Adventuring alone, resumes rooms and awards one item per completed run',()=>{
  const {state,game}=setup()
  const a=data.dungeons.hollowdeep
  equipTrained(state,game,'ranger','volley',3)
  state.xp.wayfinding=routeCurve[10]-1
  assert.equal(game.choose('hollowdeep'),false)
  assert.equal(state.active,'scout')
  state.xp.wayfinding++
  state.xp.adventuring=combatCurve[10]
  provision(state,game)
  game.choose('hollowdeep')
  assert.equal(state.hunt.others.length,2)
  for(let i=0;i<1000&&state.hunt.room===0;i++)game.advance(100)
  assert.equal(state.hunt.room,1)
  assert.equal(state.counts.hollowdeep,0)
  assert.equal(state.roomKills["hollowdeep-0"],3)
  game.pause()
  const saved=decodeSave(encodeSave(state),data)
  game.advance(90000)
  assert.deepEqual(state,saved)
  game.choose('hollowdeep')
  const offline=decodeSave(encodeSave(state),data)
  const {gain}=catchUp(offline,3600000,createGame(offline,data,createBus()).advance)
  for(let i=0;i<3600;i++)game.advance(1000)
  state.savedAt=3600000
  assert.deepEqual(offline,state)
  assert.ok(gain.count>0)
  assert.equal(gain.count,state.counts.hollowdeep)
  assert.equal(Object.values(gain.items).reduce((a,b)=>a+b,0),gain.count)
  assert.equal(state.xp.adventuring,combatCurve[10]+combatGain(a,combatCurve[10],gain.count))
  assert.equal(state.copper,a.copper*gain.count)
  assert.equal(Object.values(a.foe.loot).reduce((a,b)=>a+b,0),lootScale)
  assert.deepEqual(restore(JSON.stringify(state),data),state)
  game.choose('scout')
  assert.equal(state.hunt.room,0)
  assert.equal(state.zone,null)
  assert.deepEqual(restore(JSON.stringify(state),data),state)
})

test('dungeon packs ignore solo preference, require all kills and reset after the boss',()=>{
  const {game,state}=setup()
  state.xp.wayfinding=routeCurve[10]
  state.xp.adventuring=combatCurve[15]
  equipTrained(state,game,'ranger','marksman',1)
  game.choose('hollowdeep')
  const h=()=>state.hunt
  for(const [room,size] of [[0,3],[1,3],[2,1]]){
    assert.equal(h().room,room)
    assert.equal(h().others.length,size-1)
    if(room===1)equipTrained(state,game,'ranger','volley',3)
    if(room===2)equipTrained(state,game,'ranger','volley',3)
    assert.equal(h().others.length,size-1)
    game.advance(2400)
    if(room===1)assert.ok(h().log.some(e=>e.outgoing&&e.targets===3))
    assert.deepEqual(decodeSave(encodeSave(state),data),state)
    for(let i=0;i<2000&&!h().respawn;i++)game.advance(100)
    const hp=data.dungeons.hollowdeep.rooms[room].health
    assert.deepEqual([h().wounds,...h().others],Array(size).fill(hp))
    assert.equal(state.counts.hollowdeep,room===2?1:0)
    game.advance(h().respawn)
  }
  assert.equal(h().room,0)
  assert.deepEqual(h().others,[0,0])
  assert.equal(state.size,3)
})

test('old single-enemy dungeon saves keep partial damage and cleared rooms',()=>{
  const {state,game}=setup()
  state.xp.wayfinding=routeCurve[10]
  game.choose('hollowdeep')
  state.xp.wayfinding=curve[10]
  state.version=11
  state.hunt.others=[]
  state.hunt.wounds=16
  const restored=restore(JSON.stringify(state),data)
  assert.equal(restored.hunt.wounds,16)
  assert.deepEqual(restored.hunt.others,[0,0])
  state.hunt.wounds=data.dungeons.hollowdeep.rooms[0].health
  state.hunt.respawn=200
  const cleared=restore(JSON.stringify(state),data)
  createGame(cleared,data,createBus()).advance(200)
  assert.equal(cleared.hunt.room,1)
  assert.deepEqual(cleared.hunt.others,[0,0])
})

test('eating requires damage, honours the cooldown and uses real vendor rations',()=>{
  const {state,game}=setup()
  game.choose('vale')
  state.autoEat=0
  assert.equal(game.eat(),false)
  state.hunt.injury=31
  assert.equal(game.eat(),true)
  assert.equal(state.hunt.injury,23)
  assert.equal(state.items.ration,14)
  assert.equal(game.eat(),false)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
  game.advance(4000)
  assert.equal(state.hunt.foodClock,0)
  assert.ok(game.eat())
  state.copper=6
  assert.ok(game.trade('goods','ration','buy',1))
  assert.equal(state.items.ration,14)
  assert.equal(state.copper,0)
})
test('auto eating, passive healing and victory recovery leave wounds between fights',()=>{
  const {state,game}=setup()
  game.choose('vale')
  state.hunt.injury=25
  game.advance(100)
  assert.equal(state.items.ration,14)
  assert.equal(state.hunt.injury,17)
  state.hunt.time=4900
  game.advance(100)
  assert.equal(state.hunt.injury,16)
  state.hunt.injury=20
  state.hunt.wounds=data.monsters.wolf.health
  state.hunt.respawn=600
  game.advance(600)
  assert.equal(state.hunt.injury,18)
  game.choose('reach')
  assert.equal(state.hunt.injury,18)
  assert.equal(game.eat(),false)
})
test('offline death stops after one defeat, keeps rewards and resets a failed dungeon',()=>{
  const {state,game}=setup()
  equipTrained(state,game,'arcanist','storm',3)
  state.xp.wayfinding=routeCurve[10]
  state.xp.adventuring=combatCurve[10]
  state.food='meal_carpRoll';state.items.meal_carpRoll=10
  game.choose('hollowdeep')
  const offline=structuredClone(state)
  const report=catchUp(offline,43200000,createGame(offline,data,createBus()).advance)
  for(let n=0;n<432000 && state.running;n++)game.advance(100)
  state.savedAt=offline.savedAt
  assert.deepEqual(offline,state)
  assert.equal(report.meals,10)
  assert.equal(report.foodUsed,15)
  assert.equal(state.items.ration,0)
  assert.equal(report.defeat.id,'hollowdeep')
  assert.equal(state.deaths,1)
  assert.equal(state.hunt.room,0)
  assert.equal(state.hunt.injury,0)
  assert.equal(state.running,false)
  assert.ok(state.counts.hollowdeep>0)
  assert.equal(state.copper,state.counts.hollowdeep*200)
  assert.equal(state.xp.adventuring,combatCurve[10]+state.counts.hollowdeep*data.dungeons.hollowdeep.xp)
  assert.deepEqual(restore(JSON.stringify(state),data),state)
  const stopped=structuredClone(state)
  game.advance(3600000)
  assert.deepEqual(state,stopped)
  game.choose('hollowdeep')
  assert.equal(state.defeat,null)
  assert.equal(state.running,true)
})
test('an old save receives starter provisions once and spent food stays spent',()=>{
  const {state}=setup()
  state.version=12
  delete state.items.ration
  delete state.deaths
  delete state.defeat
  delete state.autoEat
  delete state.hunt.foodClock
  const loaded=restore(JSON.stringify(state),data)
  assert.equal(loaded.items.ration,15)
  loaded.items.ration=0
  assert.equal(restore(JSON.stringify(loaded),data).items.ration,0)
})
test('leaving combat retains damage, then recovers gradually during other training',()=>{
  const {state,game}=setup()
  game.choose('vale')
  state.hunt.injury=30
  state.hunt.foodClock=4000
  game.choose('scout')
  game.advance(1000)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
  game.choose('vale')
  assert.equal(state.hunt.injury,30)
  assert.equal(state.hunt.foodClock,3000)
  game.choose('scout')
  game.advance(5000)
  assert.equal(state.hunt.injury,22)
  game.advance(20000)
  assert.equal(state.hunt.injury,0)
})

test('class tuition, independent XP and blocked combat changes',()=>{
  const {game,state:s}=setup()
  assert.ok(game.train('ranger','learn'))
  assert.equal(s.job,null)
  assert.equal(game.specialize('ranger','marksman',1),false)
  assert.equal(game.train('ranger','lesson'),false)
  assert.equal(game.train('arcanist','learn'),false)
  game.choose('vale')
  game.advance(90000)
  const xp=s.training.ranger.xp
  assert.ok(xp>0)
  assert.equal(s.xp.adventuring,s.counts.vale*18)
  s.copper=550
  assert.equal(game.train('arcanist','learn'),false)
  game.pause()
  s.training.ranger.xp=classCurve[3]
  assert.ok(game.train('ranger','lesson'))
  assert.equal(game.train('ranger','start','marksman'),false)
  assert.ok(game.train('arcanist','learn'))
  assert.equal(s.copper,0)
  assert.equal(s.training.arcanist.xp,0)
  assert.ok(game.train('ranger','use'))
  assert.equal(s.training.ranger.xp,classCurve[3])
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})
for(const [role,c] of Object.entries(data.classes)){
  for(const [id,j] of Object.entries(c.jobs)){
    test('earn '+id+' via a saved trial and offline kills',()=>{
      const {game,state:s}=setup()
      game.train(role,'learn')
      s.copper=50
      s.training[role].xp=classCurve[10]
      s.xp.adventuring=combatCurve[25]
      provision(s,game)
      assert.ok(game.train(role,'lesson'))
      assert.ok(game.train(role,'start',id))
      assert.equal(game.train(role,'finish',id),false)
      assert.equal(game.train(role,'switch',id),false)
      game.specialize(role,null,j.targets===3?1:3)
      game.choose('bandit')
      game.advance(30000)
      assert.equal(s.training[role].progress,0)
      game.specialize(role,null,j.targets)
      const resumed=decodeSave(encodeSave(s),data)
      const replay=createGame(resumed,data,createBus())
      const result=catchUp(resumed,300000,replay.advance)
      assert.ok(result.gain.trialReady)
      assert.ok(result.gain.classXP>0)
      replay.pause()
      assert.ok(replay.train(role,'finish',id))
      assert.equal(resumed.job,id)
      assert.equal(replay.train(role,'finish',id),false)
      assert.deepEqual(decodeSave(encodeSave(resumed),data),resumed)
      resumed.training[role].known=[]
      assert.throws(()=>restore(JSON.stringify(resumed),data))
    })
  }
}

import { capacity,stackCount } from '../dist/js/systems/bags.js'
import { masteryGoal,masteryLevel,technique } from '../dist/js/core/formulas.js'

test('mastery milestones, first strike, finisher and cap persist',()=>{
  const {state:s,game}=setup()
  equipTrained(s,game,'ranger','marksman',1)
  s.mastery.marksman=masteryGoal(40)
  const sim=createGame(s,data,createBus())
  sim.choose('vale')
  sim.advance(1600)
  assert.equal(s.hunt.log[0].variant,1)
  sim.choose('reach')
  s.hunt.wounds=13
  sim.advance(1600)
  assert.equal(s.hunt.log[0].variant,2)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
  s.mastery.marksman=masteryGoal(100)-1
  sim.advance(30000)
  assert.equal(masteryLevel(s.mastery.marksman),100)
  assert.equal(s.mastery.marksman,990000)
  assert.equal(technique(data,s).damage,225)
})
test('talent prerequisites, points, combat lock, path isolation and refund',()=>{
  const {state:s,game}=setup()
  equipTrained(s,game,'ranger','marksman',1)
  const add=i=>game.manage('talent',i)
  assert.equal(add(1),false)
  assert.ok(add(0))
  assert.equal(add(0),false)
  s.training.ranger.xp=classCurve[60]
  assert.ok(add(0))
  assert.ok(add(1))
  assert.equal(attributes(s.equipped,data,s).criticalBonus,.1)
  game.choose('vale')
  assert.equal(add(2),false)
  game.pause()
  equipTrained(s,game,'ranger','volley',3)
  assert.equal(attributes(s.equipped,data,s).precision,0)
  assert.ok(add(4))
  assert.equal(technique(data,s).damage,120)
  s.copper=499
  assert.equal(add(-1),false)
  s.copper++
  assert.ok(add(-1))
  assert.equal(s.copper,0)
  assert.deepEqual(s.builds,{marksman:[2,1,0,0,0,0]})
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
  s.builds.marksman[0]=0
  assert.throws(()=>restore(JSON.stringify(s),data))
})
function fillStacks(s,n){
  for(const [id,item] of Object.entries(data.items)){
    if(stackCount(s)>=n)break
    if(!item.starter&&!item.bound&&!item.recipe&&!['pelt','tusk'].includes(id))s.items[id]=1
  }
}
test('full bags keep offline drops and block new purchases until capacity increases',()=>{
  const {state:s,game}=setup()
  fillStacks(s,24)
  game.choose('vale')
  const {gain}=catchUp(s,60000,game.advance)
  assert.ok(gain.overflow)
  assert.equal(s.overflow.pelt,gain.count)
  assert.equal(game.manage('collect','pelt'),false)
  assert.deepEqual(restore(JSON.stringify(s),data),s)
  s.copper=249
  assert.equal(game.trade('goods','tusk','buy',1),false)
  assert.equal(game.manage('bag',0),false)
  s.copper++
  assert.equal(game.manage('bag',1),false)
  assert.ok(game.manage('bag',0))
  assert.equal(s.copper,0)
  assert.equal(s.items.pelt,gain.count)
  assert.equal(capacity(s,data),32)
  assert.equal(game.manage('bag',0),false)
  assert.deepEqual(restore(JSON.stringify(s),data),s)
})
test('version 17 migration preserves large bags and starts new paths at one',()=>{
  const {state:s,game}=setup()
  equipTrained(s,game,'arcanist','storm',3)
  fillStacks(s,41)
  const v=restore(JSON.stringify({...s,version:17}),data)
  assert.equal(capacity(v,data),41)
  assert.deepEqual(v.items,s.items)
  assert.equal(masteryLevel(v.mastery.storm),1)
  assert.equal(v.job,'storm')
})

test('Strength improves only Vanguard hits and main-hand weapons set their own speed',()=>{
  const {game,state:s}=setup()
  game.train('vanguard','learn')
  const stats=()=>fightStats(null,0,attributes(s.equipped,data,s))
  const base=stats()
  s.items.bracers=1
  game.equip('hands','bracers')
  assert.equal(stats().min,base.min+1)
  assert.equal(stats().max,base.max+1)
  s.xp.adventuring=combatCurve[19]
  s.items.graskaxe=1
  game.choose('vale')
  game.advance(700)
  game.equip('main','graskaxe')
  assert.equal(stats().swing,1900)
  assert.equal(s.elapsed,900)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
  game.pause()
  s.copper=500
  game.train('ranger','learn')
  const before=stats()
  game.equip('hands',null)
  assert.equal(stats().max,before.max)
  game.equip('ranged',null)
  assert.equal(stats().swing,data.basicBow.swing)
})
test('class weapons enforce eligibility, survive switching and stay owned',()=>{
  const {game,state:s}=setup()
  game.train('ranger','learn')
  s.items.spellstaff=1
  assert.equal(game.equip('main','spellstaff'),false)
  s.copper=1000
  game.train('arcanist','learn')
  assert.ok(game.equip('main','spellstaff'))
  assert.equal(attributes(s.equipped,data,s).weapon.swing,2100)
  game.train('vanguard','learn')
  assert.equal(s.equipped.main,'recruitSword')
  assert.equal(s.items.spellstaff,0)
  assert.equal(s.loadouts.arcanist.main,'spellstaff')
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})
test('four distinct set pieces activate both thresholds and paired duplicates never double passives',()=>{
  const {game,state:s}=setup()
  game.train('ranger','learn')
  game.equip('ranged',null)
  const gear=()=>attributes(s.equipped,data,s)
  s.xp.adventuring=combatCurve[10]
  s.items.packring=2
  game.equip('ring1','packring')
  game.equip('ring2','packring')
  assert.equal(gear().criticalBonus,.1)
  assert.equal(gear().agility,6)
  for(const id of ['rimecloak','icefang','longbow']){
    s.items[id]=1
    game.equip(data.items[id].slot,id)
  }
  assert.equal(gear().agility,20)
  assert.equal(gear().precision,.08)
  game.equip('neck',null)
  assert.equal(gear().precision,0)
})
test('weapon effects occur on hits, carry through saves and replay offline',()=>{
  const {state:s,game}=setup()
  equipTrained(s,game,'vanguard','reaver',3)
  s.xp.adventuring=combatCurve[49]
  s.items.lastflame=1
  game.equip('main','lastflame')
  game.choose('vale')
  const copy=decodeSave(encodeSave(s),data)
  let triggered=false
  for(let n=0;n<6000;n++){
    game.advance(100)
    if(!triggered&&s.hunt.log.some(e=>e.extra)){
      triggered=true
      assert.deepEqual(decodeSave(encodeSave(s),data),s)
    }
  }
  assert.ok(triggered)
  catchUp(copy,600000,createGame(copy,data,createBus()).advance)
  assert.deepEqual({...s,savedAt:copy.savedAt},copy)
})

import { bestOutfit,upgradeWaiting } from '../dist/js/systems/equipment.js'
import { storeItem } from '../dist/js/systems/bags.js'
test('Equip Best respects roles and paired slots, preserves copies, and applies once',()=>{
  const {state:s,game}=setup()
  equipTrained(s,game,'ranger','marksman',1)
  s.xp.adventuring=combatCurve[6]
  for(const id of ['spellstaff','thornshot','packring','cloak','icefang','longbow'])storeItem(s,data,id,1)
  const total=id=>s.items[id]+Object.values(s.equipped).filter(k=>k===id).length+(s.overflow[id]||0)
  const counts=Object.keys(s.items).map(total)
  const snapshot=structuredClone(s)
  const next=bestOutfit(s,data,'damage')
  assert.deepEqual(s,snapshot)
  assert.equal(Object.values(next).includes('spellstaff'),false)
  assert.equal(Object.values(next).filter(k=>k==='packring').length,1)
  assert.equal(game.manage('outfit','damage',next),true)
  assert.equal(game.manage('outfit','damage'),false)
  assert.deepEqual(Object.keys(s.items).map(total),counts)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})
test('Update 34 saves recover only provable finds and cleared dungeon packs',()=>{
  const {state:s}=setup()
  s.version=19
  delete s.found
  delete s.roomKills
  s.counts.hollowdeep=2
  s.counts.scout=14
  s.finds=['longbow']
  const restored=restore(JSON.stringify(s),data)
  assert.equal(restored.found.note,true)
  assert.equal(restored.found.longbow,true)
  assert.equal(restored.found.plate,undefined)
  assert.equal(restored.roomKills['hollowdeep-1'],6)
})
test('Sold, overflow and offline finds remain recorded',()=>{
  const {state:s,game}=setup()
  s.copper=10000
  assert.ok(game.trade('forge','citycap','buy',1))
  assert.ok(game.trade('forge','citycap','sell',1))
  assert.equal(s.found.citycap,true)
  s.bagBase=Object.values(s.items).filter(Boolean).length
  catchUp(s,60000,game.advance)
  assert.ok(s.overflow.note)
  assert.equal(s.found.note,true)
})

import { saleOffer } from '../dist/js/systems/organizer.js'
test('500 mining swings → 250 bars → 125 daggers, offline equals live across transitions',()=>{
  const plan=()=>{
    const {state:s,game}=setup()
    s.queue=[{id:'copperOre',left:500},{id:'copperBar',left:250},{id:'shiv',left:125}]
    assert.ok(game.runQueue())
    return {s,game}
  }
  const a=plan(),b=plan()
  const summary=catchUp(a.s,3600000,a.game.advance)
  for(let i=0;i<3600000;i+=997)b.game.advance(997)
  b.s.savedAt=a.s.savedAt
  assert.deepEqual(b.s,a.s)
  assert.equal(summary.used.copperOre,500)
  assert.equal(summary.used.copperBar,250)
  assert.deepEqual(summary.log.map(x=>x.count),[500,250,125])
  assert.equal(a.s.counts.shiv,125)
  assert.equal(a.s.queue.length,0)
  assert.equal(a.s.running,false)
  assert.deepEqual(decodeSave(encodeSave(a.s),data),a.s)
})
test('queued steps keep outstanding work on pause, missing inputs and reload',()=>{
  const {state:s,game}=setup()
  s.queue=[{id:'copperOre',left:2},{id:'copperBar',left:3},{id:'scout',left:1}]
  assert.ok(game.runQueue())
  game.advance(2480)
  game.pause()
  const copy=decodeSave(encodeSave(s),data)
  const g=createGame(copy,data,createBus())
  assert.equal(copy.queue[0].left,1)
  g.runQueue()
  g.advance(120000)
  assert.equal(copy.running,false)
  assert.equal(copy.queue[0].left,2)
  assert.equal(copy.counts.scout,0)
  copy.items.copperOre=4
  g.runQueue()
  g.advance(15000)
  assert.equal(copy.counts.copperBar,3)
  assert.equal(copy.counts.scout,1)
  assert.throws(()=>restore(JSON.stringify({...copy,queue:[{id:'scout',left:-1}]}),data))
})
test('combat queue spends only the time until a kill, then advances the next activity',()=>{
  const run=ms=>{
    const {state:s,game}=setup()
    game.train('ranger','learn')
    s.queue=[{id:'vale',left:2},{id:'scout',left:100}]
    game.runQueue()
    for(let i=0;i<60000;i+=ms)game.advance(ms)
    return s
  }
  const result=run(60000)
  assert.equal(result.counts.vale,2)
  assert.ok(result.counts.scout>0)
  assert.deepEqual(result,run(100))
})
test('lock and exact rarity sale respect saved gear and only sell reviewed quantities',()=>{
  const {state:s,game}=setup()
  game.train('ranger','learn')
  s.copper=1000
  for(const id of ['fang','gloves','cloak'])storeItem(s,data,id,2)
  s.locked=['fang']
  s.tabs=[{name:'Trophies',items:['fang']}]
  game.equip('neck','fang')
  game.equip('back','cloak')
  game.train('vanguard','learn')
  game.equip('back',null)
  assert.equal(game.trade('forge','fang','sell',1),false)
  assert.equal(game.trade('forge','cloak','sell',1),false)
  const offer=saleOffer(s,data,2,'gear')
  assert.deepEqual(offer.rows.map(r=>r.id),['gloves'])
  s.items.gloves++
  const before=s.copper
  assert.ok(game.bulk(offer))
  assert.equal(s.copper,before+offer.total)
  assert.equal(s.items.gloves,1)
  assert.equal(s.items.cloak,1)
  assert.deepEqual(decodeSave(encodeSave(s),data).tabs,s.tabs)
  assert.ok(game.train('ranger','use'))
  assert.equal(s.equipped.back,'cloak')
  assert.equal(s.items.cloak,1)
})
test('switch classes with a full bag, restore the right weapons and paired rings without moving them to overflow',()=>{
  const {state:s,game}=setup()
  s.copper=10000
  game.train('ranger','learn')
  game.equip('ranged','bow')
  s.xp.adventuring=combatCurve[6]
  storeItem(s,data,'packring',2)
  game.equip('ring1','packring')
  game.equip('ring2','packring')
  game.train('arcanist','learn')
  for(const key of ['ranged','ring1','ring2'])game.equip(key,null)
  storeItem(s,data,'spellstaff',1)
  game.equip('main','spellstaff')
  game.train('ranger','use')
  for(const [id,it] of Object.entries(data.items)){
    if(!it.starter&&!it.bound&&!it.recipe&&!s.items[id]&&!['packring','spellstaff'].includes(id))storeItem(s,data,id,1)
    if(Object.values(s.items).filter(Boolean).length===s.bagBase)break
  }
  game.train('arcanist','use')
  assert.equal(s.equipped.main,'spellstaff')
  assert.equal(s.loadouts.ranger.ring2,'packring')
  assert.equal(s.overflow.bow,undefined)
  const copy=decodeSave(encodeSave(s),data)
  const g=createGame(copy,data,createBus())
  g.train('ranger','use')
  assert.equal(copy.equipped.ranged,'bow')
  assert.equal(copy.equipped.ring2,'packring')
  assert.equal(copy.items.packring,0)
  assert.equal(copy.overflow.packring,undefined)
})

test('Belfry unlock, nine pack kills, solo Vesper, repeat and offline chests',()=>{
  const {game,state}=setup()
  const a=data.dungeons.belfry
  state.xp.wayfinding=routeCurve[20]-1
  state.xp.adventuring=combatCurve[30]
  equipTrained(state,game,'ranger','volley',3)
  provision(state,game)
  assert.equal(game.choose('belfry'),false)
  state.xp.wayfinding++
  game.choose('belfry')
  assert.equal(state.active,'belfry')
  for(let i=0;i<4;i++){
    assert.equal(state.hunt.room,i)
    assert.equal(state.hunt.others.length,i===3?0:2)
    assert.deepEqual(decodeSave(encodeSave(state),data),state)
    for(let n=0;n<1500&&!state.hunt.respawn;n++)game.advance(100)
    if(i<3)assert.equal(state.roomKills['belfry-'+i],3)
    assert.equal(state.counts.belfry,i===3?1:0)
    game.advance(state.hunt.respawn)
  }
  assert.equal(state.hunt.room,0)
  assert.equal(state.copper,825)
  assert.equal(state.xp.adventuring,combatCurve[30]+data.dungeons.belfry.xp*.6)
  assert.equal(Object.values(a.foe.loot).reduce((s,n)=>s+n,0),lootScale)
  assert.equal(Object.keys(a.foe.loot).reduce((s,id)=>s+state.items[id],0),1)
  const copy=decodeSave(encodeSave(state),data)
  const {gain}=catchUp(copy,300000,createGame(copy,data,createBus()).advance)
  assert.ok(gain.count>0)
  assert.equal(copy.counts.belfry,1+gain.count)
  assert.equal(Object.values(gain.items).reduce((s,n)=>s+n,0),gain.count)
})

test('pre-Belfry save gains empty dungeon counters and keeps inventory',()=>{
  const old=fresh(data,0)
  delete old.counts.belfry
  for(const id of Object.keys(data.actions.belfry.foe.loot))delete old.items[id]
  old.counts.hollowdeep=8
  old.items.lampCap=4
  const restored=decodeSave(encodeSave(old),data)
  assert.equal(restored.counts.belfry,0)
  assert.equal(restored.items.knellHammer,0)
  assert.equal(restored.items.lampCap,4)
  assert.equal(restored.counts.hollowdeep,8)
})

test('a full bag assigns the last freed slot to the same forged quality offline and live',()=>{
  const {state:s,game}=setup()
  s.xp.smithing=skillCurve('smithing')[15]
  s.items.copperBar=40
  for(const [id,item] of Object.entries(data.items)){
    if(Object.values(s.items).filter(Boolean).length>=s.bagBase)break
    if(!item.slot&&!item.bound&&id!=='pebble'&&!s.items[id])s.items[id]=1
  }
  game.choose('shiv')
  const live=structuredClone(s),ticks=createGame(live,data,createBus())
  game.advance(180000)
  for(let i=0;i<1800;i++)ticks.advance(100)
  assert.equal(s.counts.shiv,20)
  assert.deepEqual(s.overflow,live.overflow)
  assert.deepEqual(s.items,live.items)
})

import { duration as forecastPeriod } from '../dist/js/core/formulas.js'
import { armoryStatsView } from '../dist/js/ui/armory.js'
test('solo forecast separates critical damage profiles without changing basic hits',()=>{
  const action={foe:{health:23,level:1,min:1,max:2}}
  const basic={weapon:{min:10,max:10,swing:1500},armour:0,agility:0,stamina:0}
  const base=forecastPeriod(action,0,basic)
  assert.ok(forecastPeriod(action,0,{...basic,criticalBonus:.35})<base)
  assert.equal(forecastPeriod(action,0,basic),base)
})
test('equipment comparisons follow the current dungeon room',()=>{
  const {game,state:s}=setup()
  s.xp.wayfinding=routeCurve[20]
  game.choose('belfry')
  for(const [room,foe] of data.dungeons.belfry.rooms.entries()){
    s.hunt.room=room
    assert.equal(armoryStatsView(s,data).enemy,foe.level)
  }
})

test('v22 preserves fractional levels, trained classes and virtual progress exactly once',()=>{
  const {state,game}=setup()
  equipTrained(state,game,'ranger','marksman',1)
  state.version=22
  state.xp.mining=curve[12]+20
  state.xp.wayfinding=curve[108]+77777
  state.xp.adventuring=curve[36]+1000
  state.training.ranger.xp=curve[14]+300
  const migrated=decodeSave(encodeSave(state),data)
  for(const [key,old,current] of [
    ['adventuring',state.xp.adventuring,migrated.xp.adventuring],
    ['wayfinding',state.xp.wayfinding,migrated.xp.wayfinding],
    ['class',state.training.ranger.xp,migrated.training.ranger.xp]
  ]){
    const before=xpProgress(old,true),after=xpProgress(current,true,key)
    if(key==='wayfinding'){
      assert.equal(after.rank,60)
      assert.equal(after.goal,null)
      assert.ok(current>routeCurve[108])
      continue
    }
    assert.equal(after.rank,before.rank)
    assert.ok(Math.abs(before.ratio-after.ratio)<.001)
  }
  const ore=xpProgress(state.xp.mining),mined=xpProgress(migrated.xp.mining,false,'mining')
  assert.equal(mined.rank,12)
  assert.ok(Math.abs(ore.ratio-mined.ratio)<.01)
  assert.deepEqual(decodeSave(encodeSave(migrated),data),migrated)
})

test('old foes pay reduced Combat XP even across multiple offline boundaries',()=>{
  const wolf=data.actions.vale
  for(const [rank,points] of [[6,18],[7,11],[11,11],[12,5],[16,5],[17,2]]){
    assert.equal(combatGain(wolf,combatCurve[rank]),points)
  }
  const start=combatCurve[7]-1
  let xp=start
  for(let i=0;i<20000;i++)xp+=combatGain(wolf,xp)
  assert.equal(combatGain(wolf,start,20000),xp-start)
  assert.equal(combatGain(data.actions.lich,combatCurve[99]),0)
})

test('class passives count Agility thresholds after gear and keep Strength exclusive',()=>{
  const d={...data,items:{...data.items,fixture:{stats:{agility:9,strength:6}}}}
  const stats=role=>attributes({neck:'fixture'},d,{role})
  const ranger=stats('ranger'),mage=stats('arcanist'),guard=stats('vanguard')
  assert.equal(ranger.focusPower,4)
  assert.equal(ranger.focusCrit,4)
  assert.equal(ranger.meleePower,0)
  assert.equal(mage.focusPower,0)
  assert.equal(fightStats(null,0,mage).crit,.05)
  assert.equal(guard.meleePower,6)
  assert.equal(fightStats(null,0,guard).min,guard.weapon.min+15)
  assert.equal(fightStats(null,0,mage).min,mage.weapon.min)
  assert.ok(Math.abs(fightStats(null,0,ranger).crit-.135)<1e-8)
  d.items.fixture.stats.agility=60
  assert.equal(stats('ranger').focusPower,15)
  assert.equal(stats('ranger').focusCrit,10)
  assert.deepEqual(fightStats(null,0,stats("arcanist")),fightStats(null,0,mage))
})

test('passive bonuses apply equally to live and offline special attacks on old saves',()=>{
  for(const [role,id] of [['ranger','volley'],['arcanist','storm'],['vanguard','reaver']]){
    const {state,game}=setup()
    equipTrained(state,game,role,id,3)
    game.choose('vale')
    const off=decodeSave(encodeSave(state),data)
    catchUp(off,600000,createGame(off,data,createBus()).advance)
    for(let i=0;i<6000;i++)game.advance(100)
    state.savedAt=600000
    assert.deepEqual(off,state)
  }
})

test('Starweave separates spell damage from spell crit and leaves physical classes alone',()=>{
  const stats={}
  const d={...data,items:{...data.items,fixture:{stats}}}
  const hit=role=>fightStats(null,0,attributes({neck:'fixture'},d,{role}))
  const initial=hit('arcanist'),ranger=hit('ranger'),melee=hit('vanguard')
  stats.intelligence=10
  assert.equal(hit('arcanist').min,initial.min+10)
  assert.equal(hit('arcanist').crit,.1)
  stats.spellPower=7
  assert.equal(hit('arcanist').max,initial.max+17)
  assert.equal(hit('arcanist').crit,.1)
  assert.deepEqual(hit('ranger'),ranger)
  assert.deepEqual(hit('vanguard'),melee)
  stats.intelligence=80
  assert.equal(hit('arcanist').crit,.30)
})

test('Arcanist Equip Best chooses spell gear and keeps it through a save round trip',()=>{
  const {game,state:s}=setup()
  game.train('arcanist','learn')
  s.items.spellstaff=s.items.charm=s.items.purse=1
  const next=bestOutfit(s,data,'damage')
  assert.equal(next.main,'spellstaff')
  assert.ok(Object.values(next).includes('charm'))
  assert.ok(game.manage('outfit','damage'))
  const saved=decodeSave(encodeSave(s),data)
  const gear=attributes(saved.equipped,data,saved)
  assert.ok(gear.intelligence>=6&&gear.spellPower>=8)
})

test('Starweave boosts crit damage only, stacks with talents and caps independently',()=>{
  const stats={intelligence:15,spellPower:30,agility:80}
  const d={...data,items:{...data.items,fixture:{stats}}}
  const gear=()=>attributes({neck:'fixture'},d,{role:'arcanist',job:'storm',builds:{storm:[0,1,0,0,0,0]}})
  assert.equal(gear().starweave,15)
  assert.equal(fightStats(null,0,gear()).criticalBonus,.25)
  stats.intelligence=60
  assert.equal(gear().starweave,40)
  assert.equal(fightStats(null,0,gear()).criticalBonus,.5)
  assert.equal(attributes({neck:'fixture'},d,{role:'ranger'}).starweave,undefined)
})

import {heroStats,returnGear} from '../dist/js/systems/organizer.js'
test('three heroes retain distinct earnings, health and equipment, including offline',()=>{
  const {game,state:s}=setup()
  s.copper=1000
  game.train('ranger','learn')
  game.equip('ranged','bow')
  s.xp.adventuring=combatCurve[20]
  s.xp.wayfinding=routeCurve[10]
  s.hunt.injury=10
  s.hunt.foodClock=800
  game.train('arcanist','learn')
  assert.equal(s.hunt.injury,0)
  assert.equal(s.fed,0)
  assert.equal(s.xp.adventuring,0)
  assert.equal(s.equipped.ranged,null)
  assert.equal(s.items.bow,0)
  assert.equal(game.choose('bandit'),false)
  game.choose('vale')
  catchUp(s,60000,game.advance)
  const xp=s.xp.adventuring
  assert.ok(xp>0)
  assert.ok(s.items.pelt>0)
  assert.equal(game.train('vanguard','learn'),false)
  game.pause()
  game.train('vanguard','learn')
  assert.equal(s.active,null)
  assert.equal(s.xp.adventuring,0)
  assert.equal(s.xp.wayfinding,routeCurve[10])
  assert.equal(heroStats(s,data,'arcanist').xp,xp)
  assert.equal(heroStats(s,data,'ranger').slots,1)
  const copy=restore(JSON.stringify(s),data)
  const g=createGame(copy,data,createBus())
  g.train('ranger','use')
  assert.equal(copy.xp.adventuring,combatCurve[20])
  assert.equal(copy.hunt.injury,10)
  assert.equal(copy.hunt.foodClock,800)
  assert.equal(copy.equipped.ranged,'bow')
  assert.equal(copy.items.pelt,s.items.pelt)
  g.choose('hollowdeep')
  g.pause()
  g.train('arcanist','use')
  assert.equal(copy.target,null)
  assert.equal(copy.xp.adventuring,xp)
  assert.deepEqual(decodeSave(encodeSave(copy),data),copy)
})

test('v23 migration keeps the active hunt and assigns only spare copies to inactive heroes',()=>{
  const {state:s,game}=setup()
  game.train('ranger','learn')
  game.equip('ranged','bow')
  s.xp.adventuring=combatCurve[15]
  game.choose('bandit')
  game.advance(900)
  s.version=23
  s.xp.adventuring=earlierCurves.adventuring[15]
  delete s.reserves
  s.training.arcanist={...s.training.ranger,xp:longRoadCurves.class[8]}
  s.training.vanguard={...s.training.ranger,xp:longRoadCurves.class[18]}
  s.items.moon=1
  s.overflow.fang=1
  s.loadouts.arcanist={...s.equipped,ring1:'moon',ring2:'moon',neck:'fang'}
  s.loadouts.vanguard={...s.loadouts.arcanist}
  const out=decodeSave(encodeSave(s),data)
  assert.equal(out.xp.adventuring,combatCurve[15])
  assert.deepEqual(out.hunt,s.hunt)
  assert.equal(out.reserves.arcanist.xp,combatCurve[8])
  assert.equal(out.reserves.vanguard.xp,combatCurve[15])
  assert.equal(out.loadouts.arcanist.ranged,null)
  assert.equal(out.loadouts.arcanist.ring1,'moon')
  assert.equal(out.loadouts.arcanist.ring2,null)
  assert.equal(out.loadouts.vanguard.ring1,null)
  assert.equal(out.items.moon,0)
  assert.equal(out.overflow.fang,undefined)
  assert.deepEqual(decodeSave(encodeSave(out),data),out)
  out.loadouts.arcanist.ranged='bow'
  assert.throws(()=>decodeSave(encodeSave(out),data))
})

test('returning a reserve outfit with a full bag preserves every item and hero XP',()=>{
  const {state:s,game}=setup()
  s.copper=500
  game.train('ranger','learn')
  game.equip('ranged','bow')
  s.xp.adventuring=234
  game.train('arcanist','learn')
  for(const [id,it] of Object.entries(data.items)){
    if(!it.starter&&!it.bound&&!it.recipe&&!s.items[id])storeItem(s,data,id,1)
    if(Object.values(s.items).filter(Boolean).length===s.bagBase)break
  }
  returnGear(s,data,'ranger')
  assert.equal(s.overflow.bow,1)
  assert.equal(s.reserves.ranger.xp,234)
  assert.equal(s.loadouts.ranger.ranged,null)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})

test('v24 active and resting heroes return illegal gear once with a full bag',()=>{
  const {state:s,game}=setup()
  s.copper=10000
  game.train('ranger','learn')
  game.train('arcanist','learn')
  game.train('vanguard','learn')
  s.version=24
  s.loadouts.ranger.main='graskaxe'
  s.loadouts.arcanist.chest='kingmail'
  s.equipped.main='lastflame'
  s.hunt.injury=90
  for(const [id,item] of Object.entries(data.items)){
    if(item.hunt){delete s.items[id];continue}
    if(!item.slot&&!item.bound&&!item.recipe&&!s.items[id]&&Object.values(s.items).filter(Boolean).length<s.bagBase)s.items[id]=1
  }
  const copy=decodeSave(encodeSave(s),data)
  assert.equal(copy.version,48)
  assert.equal(copy.hunt.injury,49)
  assert.equal(copy.equipped.main,null)
  assert.equal(copy.loadouts.ranger.main,null)
  assert.equal(copy.loadouts.arcanist.chest,null)
  for(const id of ['kingmail','graskaxe','lastflame'])assert.equal(copy.overflow[id],1)
  assert.deepEqual(decodeSave(encodeSave(copy),data),copy)
})

test('regional weapons respect individual Combat thresholds and class in manual and automatic outfits',()=>{
  for(const key of ['bear','drake','kobold','shaman','witch','spellblade','lich']){
    const foe=data.actions[key].foe
    const drops=Object.keys(foe.loot).filter(id=>data.items[id].hunt)
    assert.equal(drops.length,3)
    for(const role of Object.keys(data.classes)){
      const {state:s,game}=setup()
      game.train(role,'learn')
      const id=drops.find(k=>data.items[k].role===role)
      const {slot,requiredCombat}=data.items[id]
      assert.equal(foe.loot[id],foe.level<10?12000:foe.level<20?6000:3000)
      assert.equal(requiredCombat,foe.level)
      for(const k of drops)storeItem(s,data,k,1)
      s.xp.adventuring=combatCurve[requiredCombat]-1
      assert.equal(game.equip(slot,id),false)
      assert.ok(!Object.values(bestOutfit(s,data,'damage')).includes(id))
      s.xp.adventuring++
      for(const k of drops)if(k!==id)assert.equal(game.equip(data.items[k].slot,k),false)
      assert.equal(bestOutfit(s,data,'damage')[slot],id)
      assert.ok(game.equip(slot,id))
      assert.deepEqual(decodeSave(encodeSave(s),data),s)
    }
  }
})

test('armour affinity grants the named bonus once per matching piece',()=>{
  for(const [type,bonus] of Object.entries(data.armourTypes)){
    const id=Object.keys(data.items).find(k=>data.items[k].armourType===type)
    const item=data.items[id]
    for(const role of Object.keys(data.classes)){
      const gear=attributes({[item.slot]:id},data,{role})
      const added=!bonus.role||bonus.role===role?bonus.amount:0
      assert.equal(gear[bonus.stat],(item.stats[bonus.stat]||0)+added)
    }
  }
})

import { dungeonMarks } from '../dist/js/core/formulas.js'
test('v25 clears fund shared marks once, including purchases with a full bag',()=>{
  const {state:s}=setup()
  s.counts.hollowdeep=8
  s.version=25
  delete s.spentMarks
  delete s.counts.moonfall
  for(const [id,item] of Object.entries(data.items)){
    if(item.markSource){delete s.items[id];continue}
    if(!item.slot&&!item.bound&&!item.recipe&&!s.items[id]&&Object.values(s.items).filter(Boolean).length<s.bagBase)s.items[id]=1
  }
  const copy=decodeSave(encodeSave(s),data)
  const game=createGame(copy,data,createBus())
  assert.equal(dungeonMarks(copy,'hollowdeep'),8)
  assert.equal(game.manage('redeem','longbow'),false)
  assert.equal(game.manage('redeem','ranger_head'),false)
  assert.ok(game.manage('redeem','ranger_hands'))
  assert.equal(copy.overflow.ranger_hands,1)
  assert.ok(copy.found.ranger_hands)
  assert.equal(copy.counts.hollowdeep,8)
  assert.equal(dungeonMarks(copy,'hollowdeep'),0)
  assert.equal(game.manage('redeem','ranger_hands'),false)
  assert.deepEqual(decodeSave(encodeSave(copy),data),copy)
  copy.spentMarks.hollowdeep++
  assert.throws(()=>restore(JSON.stringify(copy),data))
})

for(const role of Object.keys(data.classes))test(role+' earns both set bonuses and clears Moonfall identically live and offline',()=>{
  const {state:s,game}=setup()
  game.train(role,'learn')
  s.xp.adventuring=combatCurve[30]
  s.xp.wayfinding=routeCurve[30]
  assert.equal(game.choose('moonfall'),false)
  s.counts.hollowdeep=22
  assert.equal(game.choose('moonfall'),false)
  s.counts.belfry=20
  s.xp.wayfinding--
  assert.equal(game.choose('moonfall'),false)
  s.xp.wayfinding++
  const set=data.gearSets[role]
  for(const id of set.ids.slice(0,3)){
    assert.ok(game.manage('redeem',id))
    assert.ok(game.equip(data.items[id].slot,id))
  }
  function bonus(check){
    const noSets=attributes(s.equipped,{...data,gearSets:{}},s)
    const actual=attributes(s.equipped,data,s)
    for(const [key,n] of Object.entries(check)){
      const delta=actual[key]-(noSets[key]||0)
      assert.ok(Math.abs(delta-(data.attributes[key]?n:n/100))<1e-8,key)
    }
  }
  bonus(set.two)
  for(const id of ['reedBow','knellHammer','tideStaff','sunMail4','crestGuard4','vesperRing','korrSeal','choirCloak','idol','charm','pants','guard','skyward'])s.items[id]=1
  s.items.ration=5000
  game.manage('outfit','balanced')
  game.choose('moonfall')
  assert.equal(s.active,'moonfall')
  assert.equal(s.hunt.others.length,2)
  game.advance(2700)
  const copy=decodeSave(encodeSave(s),data)
  const report=catchUp(copy,3600000,createGame(copy,data,createBus()).advance)
  for(let i=0;i<3600;i++)game.advance(1000)
  s.savedAt=3600000
  assert.deepEqual(copy,s)
  assert.equal(report.gain.count,dungeonMarks(s,'moonfall'))
  assert.equal(Object.values(report.collected).reduce((a,b)=>a+b,0),s.counts.moonfall)
  assert.ok(game.manage('redeem',set.ids[3]))
  assert.ok(game.equip('chest',set.ids[3]))
  bonus(set.four)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})

test('Equip Best reaches overflow gear with a full bag and loses nothing',()=>{
  const {state:s,game}=setup()
  equipTrained(s,game,'ranger','marksman',1)
  s.xp.adventuring=combatCurve[45]
  game.manage('outfit','balanced')
  assert.equal(upgradeWaiting(s,data),false)
  for(const [id,it] of Object.entries(data.items)){
    if(Object.values(s.items).filter(Boolean).length>=s.bagBase)break
    if(!it.slot&&!it.bound&&!it.recipe&&!it.starter&&!s.items[id])storeItem(s,data,id,1)
  }
  storeItem(s,data,'spellbladeBow',2)
  storeItem(s,data,'starcoat',1)
  storeItem(s,data,'crescent',2)
  assert.deepEqual({bow:s.overflow.spellbladeBow,coat:s.overflow.starcoat,ring:s.overflow.crescent},{bow:2,coat:1,ring:2})
  s.quality.bag={spellbladeBow:{40:1,90:1}}
  const total=id=>s.items[id]+Object.values(s.equipped).filter(k=>k===id).length+(s.overflow[id]||0)
  const counts=Object.keys(s.items).map(total),before=structuredClone(s)
  assert.equal(upgradeWaiting(s,data),true)
  const next=bestOutfit(s,data,'balanced')
  assert.deepEqual(s,before)
  assert.equal(game.manage('outfit','balanced',next),true)
  assert.equal(s.equipped.ranged,'spellbladeBow')
  assert.equal(s.equipped.chest,'starcoat')
  assert.deepEqual([s.equipped.ring1,s.equipped.ring2],['crescent','crescent'])
  assert.equal(s.quality.worn.ranger.ranged,90)
  assert.deepEqual(s.quality.bag,{spellbladeBow:{40:1}})
  assert.deepEqual(Object.keys(s.items).map(total),counts)
  assert.ok(Object.values(s.items).filter(Boolean).length<=s.bagBase)
  assert.equal(upgradeWaiting(s,data),false)
  assert.equal(game.manage('outfit','balanced'),false)
  assert.deepEqual(decodeSave(encodeSave(s),data),s)
})
