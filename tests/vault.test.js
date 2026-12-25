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
  s.items.ration=500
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
  assert.equal(specialPower(boss,{wounds:540},stats),97.5)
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
