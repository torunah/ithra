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

test('Eastern Marches campaign progresses independently and each seal pays once',()=>{
  const s=fresh(d,0)
  assert.equal(questAction(s,d,'crag1','accept'),false)
  for(const key of ['shoal','crag','nave']){
    const z=d.zones[key],p=d.provinces[key]
    assert.equal(z.hunts.length,6)
    assert.ok(existsSync('dist/art/'+z.art+'.png'))
    for(const [i,id] of [...z.hunts,p.rareId].entries()){
      const a=d.actions[id]
      assert.equal(encounterSize(a,3),i<4?3:1)
      assert.ok(existsSync('dist/art/'+a.foe.art+'.png'))
      if(i===5)assert.deepEqual(Object.keys(a.foe.loot).map(k=>d.items[k].rarity),[5,4,4,4])
    }
    for(const id of d.campaign[key].steps){
      const q=d.quests[id]
      assert.ok(d.city.vendors[q.vendor])
      assert.ok(questAction(s,d,id,'accept'))
      s.counts[q.actions[0]]+=q.goal
      assert.ok(questAction(s,d,id,'claim'))
    }
    for(const id of z.hunts)s.counts[id]+=5
    assert.ok(claimRegion(s,d,key))
    assert.equal(claimRegion(s,d,key),false)
  }
  assert.deepEqual(load(s).seals,s.seals)
})
test('Update 56 tables restore with empty Marches progress',()=>{
  const s=fresh(d,0)
  s.counts.vale=27
  for(const key of ['shoal','crag','nave']){
    const p=d.provinces[key]
    for(const id of [...d.zones[key].hunts,p.gather,p.rareId,p.ringId])delete s.counts[id]
    delete s.items[p.mat]
  }
  const b=load(s)
  assert.equal(b.counts.vale,27)
  assert.equal(b.counts.bellShade,0)
  assert.equal(b.items.mat_crag,0)
})
for(const key of ['shoal','crag','nave'])test(key+' tracks, offline gathering and elite combat',()=>{
  const s=fresh(d,0),g=game(s),p=d.provinces[key]
  g.train('ranger','learn')
  assert.equal(g.choose(p.gather),false)
  s.xp.wayfinding=routeCurve[45]
  s.xp.adventuring=combatCurve[45]
  assert.equal(g.choose(p.rareId),false)
  g.choose(p.gather)
  const b=load(s)
  for(let i=0;i<5000;i++)g.advance(100)
  catchUp(b,500000,game(b).advance)
  s.savedAt=500000
  assert.deepEqual(b,s)
  assert.equal(s.tracks[key],-1)
  g.choose(p.rareId)
  assert.equal(s.active,p.rareId)
  s.size=3
  g.choose(d.zones[key].hunts[4])
  assert.equal(s.active,d.zones[key].hunts[4])
  g.advance(2500)
  assert.deepEqual(load(s).hunt,s.hunt)
})

test('settlement goods respect stock, prices and equipment protection',()=>{
  const s=fresh(d,0),g=game(s)
  s.copper=100000
  for(const key of ['shoal','crag','nave']){
    const id='outfit_'+key,start=s.copper
    assert.equal(g.trade(key,'copperOre','buy',1),false)
    assert.equal(g.trade(key,'mat_'+key,'buy',1),false)
    assert.ok(g.trade(key,id,'buy',1))
    assert.equal(load(s).items[id],1)
    s.locked.push(id)
    assert.equal(g.trade(key,id,'sell',1),false)
    s.locked.pop()
    assert.ok(g.trade(key,id,'sell',1))
    assert.ok(s.copper<start)
  }
})
