import test from 'node:test'
import assert from 'node:assert/strict'
import '../dist/data/skills.js'
import '../dist/data/classes.js'
import '../dist/data/items.js'
import '../dist/data/monsters.js'
import '../dist/data/zones.js'
import '../dist/data/actions.js'
import {fresh,restore,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {curve,level,splitCoins} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'

const data=globalThis.IthraData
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
  game.advance(21000)
  assert.equal(state.xp.wayfinding,84)
  assert.deepEqual(levels,[2])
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
  const old={...state,version:1,wallet:state.copper}
  delete old.copper
  delete old.remainder
  assert.deepEqual(restore(JSON.stringify(old),data),state)
  assert.deepEqual(decodeSave(encodeSave(state),data),state)
  for(const change of [{version:40},{active:'missing'},{elapsed:-1},{copper:1.9},{options:{...state.options,cap:99}}]){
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
  game.choose('vale')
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
      game.specialize(role,job,3)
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
  assert.deepEqual(restore(JSON.stringify(legacy),data),{...state,lootRoll:fresh(data,0).lootRoll})
  game.choose('deliver')
  game.advance(7500)
  const items=structuredClone(state.items)
  game.specialize('arcanist','storm',3)
  assert.deepEqual(items,state.items)
  game.advance(500)
  assert.equal(state.items.seal,1)
  assert.equal(game.specialize('ranger','storm',3),false)
  assert.throws(()=>restore(JSON.stringify({...state,job:'__proto__'}),data))
})

test('v6 starter save keeps its active hunt, loadout and earned gear',()=>{
  const {state,game}=setup()
  game.specialize('ranger','marksman',1)
  game.choose('vale')
  game.advance(90000)
  state.items.fang=1
  assert.ok(game.equip('neck','fang'))
  const old=structuredClone(state)
  old.version=6
  delete old.target
  for(const id of Object.keys(old.counts))if(data.actions[id].foe?.level>1)delete old.counts[id]
  for(const id of Object.keys(old.items))if(!old.items[id])delete old.items[id]
  old.items.fang=0
  assert.deepEqual(restore(JSON.stringify(old),data),{...state,lootRoll:fresh(data,0).lootRoll})
})
test('new zones have two distinct level gates, and blocked hunts preserve the active encounter',()=>{
  const {state,game}=setup()
  game.specialize('vanguard','duelist',1)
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
      state.xp.adventuring=curve[a.foe.level]-1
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
test('all monster hunts roll per kill and stack equipment across offline sessions',()=>{
  for(const [id,a] of Object.entries(data.actions).filter(([,a])=>a.foe?.level>1)){
    const {state,game}=setup()
    game.specialize('arcanist','storm',3)
    state.xp.adventuring=curve[a.foe.level]
    game.choose(id)
    const item=Object.keys(a.foe.loot)[0]
    const {gain}=catchUp(state,43200000,game.advance)
    assert.ok(gain.items[item]>1)
    assert.equal(state.items[item],gain.items[item])
    assert.equal(gain.xp,a.xp*gain.count)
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
test('every monster has valid gear intervals, with Epics on regular hunts and boss hoards',()=>{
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
      if(!foe.boss && data.items[id].rarity===4 && foe.level<10)assert.equal(lootChance(weight),'0.05%')
      start+=weight
    }
    assert.ok(start<lootScale)
    assert.equal(lootAt(table,start),null)
    assert.deepEqual([...tiers],foe.boss?(foe.level>=30?[4,5]:[4]):foe.level<30?[1,2,3,4]:[1,2,3,4,5])
  }
  assert.equal(included.size,Object.values(data.items).filter(item=>item.slot&&!item.starter).length)
})
test('each zone has one boss with four epic drops and late bosses have one legendary',()=>{
  const bosses=Object.entries(data.monsters).filter(([,foe])=>foe.boss)
  assert.equal(bosses.length,Object.keys(data.zones).length)
  for(const [zone,z] of Object.entries(data.zones)){
    const bossId=z.hunts.find(id=>data.monsters[id].boss)
    assert.ok(bossId)
    const boss=data.monsters[bossId]
    assert.equal(boss.level,z.range[1])
    const tiers=Object.keys(boss.loot).map(id=>data.items[id].rarity)
    assert.equal(tiers.filter(rarity=>rarity===4).length,4)
    assert.equal(tiers.filter(rarity=>rarity===5).length,zone==='grove'||zone==='keep'?1:0)
    assert.equal(Object.keys(boss.items).length,1)
  }
})

test('first kill can roll an Epic and passing 75 kills grants nothing special',()=>{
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
  // Choose a deterministic fixture landing in the actual 500-ticket interval.
  for(let n=0;n<100000;n++){
    const r={lootRoll:n,finds:[]},items={}
    rollLoot(r,data.monsters.wolf,1,items,data)
    if(items.longbow){state.lootRoll=n;break}
  }
  game.choose('vale')
  game.advance(6400)
  assert.equal(state.counts.vale,1)
  assert.equal(state.items.longbow,1)
  assert.deepEqual(state.finds,['longbow'])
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
  assert.equal(back.equipped.chest,'plate')
  assert.equal(back.items.plate,0)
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
