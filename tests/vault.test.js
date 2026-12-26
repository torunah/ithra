import { test } from 'node:test'
import assert from 'node:assert/strict'
import '../dist/data/skills.js'
import '../dist/data/classes.js'
import '../dist/data/items.js'
import '../dist/data/monsters.js'
import '../dist/data/zones.js'
import '../dist/data/actions.js'
import '../dist/data/mining.js'
import '../dist/data/recipes.js'
import '../dist/data/dungeons.js'
import '../dist/data/fishing.js'
import '../dist/data/quests.js'
import '../dist/data/cooking.js'
import '../dist/data/world.js'
import '../dist/data/alchemy.js'
import '../dist/data/jewels.js'
import '../dist/data/timber.js'
import '../dist/data/marches.js'
import '../dist/data/bellvault.js'
import '../dist/data/tactics.js'
import '../dist/data/equipment.js'
import '../dist/data/patches.js'
import { fresh,restore } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import { curve,workPeriod,toolOffer,craftLimit } from '../dist/js/core/formulas.js'
import { catchUp } from '../dist/js/systems/offline.js'
import { planBatch } from '../dist/js/systems/organizer.js'
const d=globalThis.IthraData
const game=s=>createGame(s,d,createBus())
const load=s=>restore(JSON.stringify(s),d)
import { combatCurve,routeCurve } from '../dist/js/core/formulas.js'
import { questAction,claimRegion } from '../dist/js/systems/quests.js'
import { encounterSize } from '../dist/js/systems/combat.js'
import { existsSync } from 'node:fs'
function veteran(){
  const s=fresh(d,0)
  game(s).train('ranger','learn')
  s.xp.adventuring=combatCurve[49]
  s.xp.wayfinding=routeCurve[40]
  s.food='meal_smoke';s.items.meal_smoke=500
  for(const key of ['shoal','crag','nave'])for(const q of d.campaign[key].steps)s.quests[q]='done'
  for(const id of [...d.gearSets.vault_ranger.ids,'vault_ranger'])s.equipped[d.items[id].slot]=id
  return s
}
test('Bellvault gates and all six room sizes',()=>{
  const s=veteran(),g=game(s),a=d.dungeons.bellvault
  delete s.quests.nave3
  assert.equal(g.choose('bellvault'),false)
  s.quests.nave3='done'
  s.xp.wayfinding=routeCurve[39]
  assert.equal(g.choose('bellvault'),false)
  assert.deepEqual(a.rooms.map((f,i)=>encounterSize(a,1,i)),[3,1,3,3,1,1])
  for(const f of a.rooms)assert.ok(existsSync('dist/art/'+f.art+'.png'))
  assert.equal(Object.values(a.foe.loot).reduce((a,b)=>a+b),1000000)
})
test('Bellvault live ticks match offline clears, miniboss counts, pet and chest',()=>{
  const s=veteran(),g=game(s)
  s.town.wildSeed=7132
  g.choose('bellvault')
  const b=load(s)
  for(let i=0;i<2400;i++)g.advance(100)
  catchUp(b,240000,game(b).advance)
  s.savedAt=240000
  assert.ok(s.counts.bellvault>0)
  assert.ok(s.roomKills['bellvault-1']>=s.counts.bellvault)
  assert.ok(s.town.pets.includes('bellvault'))
  assert.deepEqual(b,s)
  assert.deepEqual(load(s).roomKills,s.roomKills)
})

import { attributes,fightStats } from '../dist/js/core/formulas.js'
import { compareView } from '../dist/js/ui/armory.js'
test('regional tiers preview gains and losses and count duplicate pieces once',()=>{
  const s=veteran()
  Object.assign(s.equipped,{ring1:'outfit_nave',ring2:'outfit_nave',trinket1:'relic_nave'})
  const stats=()=>fightStats(null,s.xp.adventuring,attributes(s.equipped,d,s))
  assert.equal(stats().siphon,.02)
  assert.match(compareView(s,d,'ring2','ring_nave'),/Gain Vesper Choir \(3\)/)
  s.equipped.ring2='ring_nave'
  assert.equal(stats().siphon,.05)
  assert.match(compareView(s,d,'ring2','outfit_nave'),/Lose Vesper Choir \(3\)/)
  assert.equal(stats().proc.name,'Twin Flight')
})
test('life steal excludes overkill',()=>{
  const s=veteran()
  s.equipped.trinket1='vaultChime'
  const g=game(s)
  g.choose('vale')
  s.hunt.injury=20
  g.advance(1600)
  assert.equal(s.hunt.injury,20)
})

import { specialPower,drainHeal,wardCap } from '../dist/js/core/formulas.js'
test('enemy attack cadence survives saving, legacy fights begin on a normal swing',()=>{
  const s=veteran()
  s.equipped=fresh(d,0).equipped
  const g=game(s)
  g.choose('bellvault')
  g.advance(7200)
  assert.equal(s.hunt.enemyStep,3)
  const legacy=structuredClone(s)
  legacy.version=34
  delete legacy.hunt.enemyStep
  assert.equal(load(legacy).hunt.enemyStep,0)
  const b=load(s)
  game(b).advance(2400)
  g.advance(2400)
  assert.deepEqual(b,s)
  assert.ok(s.hunt.log.some(e=>e.charged))
  assert.deepEqual(load(s).hunt.log,s.hunt.log)
  s.hunt.enemyStep=4
  assert.throws(()=>load(s))
})
test('resistance matches its school, ignores duplicates and caps before enrage',()=>{
  const s=veteran(),boss=d.dungeons.bellvault.foe
  const gear=attributes({ring1:'outfit_nave',ring2:'outfit_nave'},d,s)
  assert.equal(fightStats(boss,0,gear).ward,12)
  assert.equal(fightStats(d.monsters.rimefang,0,gear).ward,0)
  gear.wards.Shadow=80
  const stats=fightStats(boss,0,gear)
  assert.equal(stats.ward,wardCap)
  assert.equal(specialPower(boss,{wounds:0},stats),80)
  assert.equal(specialPower(boss,{wounds:boss.health/2},stats),97.5)
  assert.equal(drainHeal(100),35)
})
test('a Bellvault run restores at every room transition and pays only at the end',()=>{
  const s=veteran(),g=game(s),seen=new Set()
  g.choose('bellvault')
  for(let i=0;i<2400&&!s.counts.bellvault;i++){
    if(!seen.has(s.hunt.room)){
      seen.add(s.hunt.room)
      assert.deepEqual(load(s).hunt,s.hunt)
      assert.equal(s.copper,0)
    }
    g.advance(100)
  }
  assert.equal(seen.size,6)
  assert.equal(s.counts.bellvault,1)
  assert.equal(s.copper,d.actions.bellvault.copper)
})

test('v35 packs keep defeated, damaged and untouched enemies, including during respawn',()=>{
  const s=veteran()
  game(s).choose('bellvault')
  const f=d.dungeons.bellvault.rooms[0]
  s.version=35
  s.hunt.wounds=160
  s.hunt.others=[80,0]
  const next=load(s)
  assert.equal(next.hunt.wounds,f.health)
  assert.deepEqual(next.hunt.others,[f.health/2,0])
  assert.deepEqual(load(next).hunt,next.hunt)
  s.hunt.others=[160,160]
  s.hunt.respawn=100
  assert.deepEqual(load(s).hunt.others,[f.health,f.health])
})

test('fixed encounter tiers retain starters and increase late game durability',()=>{
  assert.equal(d.monsters.wolf.health,18)
  assert.equal(d.monsters.boar.health,24)
  for(const a of Object.values(d.actions)){
    if(!a.foe)continue
    for(const f of a.rooms||[a.foe]){
      assert.ok(f.health>=f.oldHealth && f.max>=f.min,f.name)
      if(f.level>=30)assert.ok(f.health>=2*f.oldHealth,f.name)
    }
  }
})

import { rollLoot } from '../dist/js/core/formulas.js'
import { addGrade,bestGrade,wornGrade } from '../dist/js/systems/quality.js'
import { returnGear,saleOffer } from '../dist/js/systems/organizer.js'
import { storeItem,collectStack,stackCount } from '../dist/js/systems/bags.js'
const piece='vault_ranger_head'
test('quality uses independent rolls with batch parity and fixed legendaries',()=>{
  const s=veteran(),copy=load(s),foe={loot:{[piece]:900000,vault_ranger:100000}}
  const grades={}
  rollLoot(s,foe,2000,s.items,d,grades)
  for(let i=0;i<2000;i++)rollLoot(copy,foe,1,copy.items,d)
  assert.deepEqual(copy.quality,s.quality)
  assert.equal(grades[piece],100)
  assert.ok(s.locked.includes(piece))
  assert.equal(s.quality.bag.vault_ranger,undefined)
  assert.equal(Object.values(s.quality.bag[piece]).reduce((a,b)=>a+b),s.items[piece])
  assert.equal(game(s).trade('forge',piece,'sell',1),false)
  assert.ok(!saleOffer(s,d,4,'gear').rows.some(r=>r.id===piece))
  assert.deepEqual(load(s).quality,s.quality)
})
test('same-item upgrades, selling weakest first and reserve gear return conserve rolls',()=>{
  const s=veteran(),g=game(s)
  const dps=()=>fightStats(null,s.xp.adventuring,attributes(s.equipped,d,s)).dps
  const base=dps()
  s.items[piece]=3
  for(const q of [30,55,80])addGrade(s.quality.bag,piece,q)
  assert.ok(g.equip('head',piece))
  assert.equal(wornGrade(s,'head'),80)
  assert.ok(dps()>base)
  assert.ok(g.trade('forge',piece,'sell',2))
  assert.deepEqual(s.quality.bag[piece],{55:1})
  s.items[piece]++
  addGrade(s.quality.bag,piece,90)
  assert.ok(g.manage('outfit','damage'))
  assert.equal(wornGrade(s,'head'),90)
  assert.equal(bestGrade(s,piece),80)
  s.copper=1000000
  assert.ok(g.train('arcanist','learn'))
  const next=load(s)
  assert.ok(returnGear(next,d,'ranger'))
  assert.equal(bestGrade(next,piece),90)
  assert.deepEqual(load(next).quality,next.quality)
})
test('pre-roll saves keep stats and overflow grades survive collection',()=>{
  const s=veteran()
  delete s.quality
  s.version=36
  const next=load(s)
  assert.deepEqual(next.quality.bag,{})
  assert.deepEqual(next.equipped,s.equipped)
  next.bagBase=stackCount(next)
  storeItem(next,d,piece,1)
  addGrade(next.quality.bag,piece,76)
  assert.equal(next.overflow[piece],1)
  assert.equal(bestGrade(next,piece),0)
  next.bagBase+=10
  assert.ok(collectStack(next,d,piece))
  assert.equal(bestGrade(next,piece),76)
  addGrade(next.quality.bag,piece,99)
  assert.throws(()=>load(next))
})
test('a level reduction returns the actual worn roll to the bag',()=>{
  const s=veteran()
  s.quality.worn.ranger={head:97}
  s.xp.adventuring=0
  const next=load(s)
  assert.equal(next.equipped.head,null)
  assert.equal(bestGrade(next,piece),97)
  assert.equal(wornGrade(next,'head'),0)
  assert.deepEqual(load(next).quality,next.quality)
})
