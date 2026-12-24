import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh,restore } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import { curve,craftLimit } from '../dist/js/core/formulas.js'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking equipment'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
test('20 cooking recipes, required unlocks and mastery give identical online and offline results',()=>{
  const recipes=Object.entries(d.actions).filter(([,a])=>a.skill==='cooking')
  assert.equal(recipes.length,20)
  for(const [id,a] of recipes){
    const s=fresh(d,42)
    s.xp.cooking=curve[60]
    for(const [key,n] of Object.entries(a.inputs))s.items[key]=n*350
    if(a.plan||a.quest)assert.equal(craftLimit(s,a),0)
    if(a.plan)s.items[a.plan]=1
    if(a.quest)s.quests[a.quest]='done'
    const g=createGame(s,d,createBus())
    g.choose(id)
    const online=restore(JSON.stringify(s),d)
    const live=createGame(online,d,createBus())
    for(let i=0;i<350;i++)live.advance(a.durationMs)
    g.advance(43200000)
    assert.equal(s.running,false)
    assert.equal(s.counts[id],350)
    assert.ok(s.items[id]>350)
    assert.deepEqual(s.items,online.items)
    assert.equal(s.cookRoll,online.cookRoll)
  }
})
test('selected meal auto-eats, grants combat time and falls back to rations',()=>{
  const s=fresh(d,1),g=createGame(s,d,createBus())
  g.choose('vale')
  s.food='meal_stars'
  s.items[s.food]=1
  s.hunt.injury=30
  g.advance(100)
  assert.equal(s.items[s.food],0)
  assert.equal(s.hunt.injury,0)
  assert.equal(s.power,5)
  assert.equal(s.fed,119900)
  assert.equal(restore(JSON.stringify(s),d).fed,119900)
  g.advance(4000)
  s.hunt.injury=30
  g.advance(100)
  assert.equal(s.items.ration,14)
  g.advance(120000)
  assert.equal(s.fed,0)
})
test('recipe purchase is permanent, unique and cannot be sold',()=>{
  const s=fresh(d,1),g=createGame(s,d,createBus())
  s.copper=1000
  assert.ok(g.trade('goods','saltBook','buy',1))
  assert.equal(g.trade('goods','saltBook','buy',1),false)
  assert.equal(g.trade('goods','saltBook','sell',1),false)
  assert.equal(s.copper,850)
})
test('Well Fed adds damage on landed hits and hunting yields meat',()=>{
  function firstHit(fed){
    const s=fresh(d,42),game=createGame(s,d,createBus())
    game.choose('vale')
    if(fed){
      s.food='meal_stars'
      s.items[s.food]=1
      s.hunt.injury=10
      assert.equal(game.eat(),true)
    }
    game.advance(2100)
    const amount=s.hunt.log.find(hit=>hit.outgoing).amount
    game.advance(60000)
    assert.ok(s.items.wolfCut>0)
    assert.equal(s.items.wolfCut,s.items.pelt)
    return amount
  }
  assert.equal(firstHit(true),firstHit(false)+5)
})
