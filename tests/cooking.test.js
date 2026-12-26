import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh,restore } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import { skillCurve,curve,craftLimit } from '../dist/js/core/formulas.js'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking alchemy jewels equipment'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
test('20 cooking recipes, required unlocks and mastery give identical online and offline results',()=>{
  const recipes=Object.entries(d.actions).filter(([,a])=>a.skill==='cooking')
  assert.equal(recipes.length,20)
  for(const [id,a] of recipes){
    const s=fresh(d,42)
    s.xp.cooking=skillCurve('cooking')[60]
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

import { planBatch } from '../dist/js/systems/organizer.js'
import { catchUp } from '../dist/js/systems/offline.js'
test('Jewelcrafting recipes work live and offline through cutting mastery, XP cap and save reload',()=>{
  const recipes=Object.entries(d.actions).filter(([,a])=>a.skill==='jewels')
  assert.equal(recipes.length,32)
  for(const [id,a] of recipes){
    const s=fresh(d,123)
    const game=createGame(s,d,createBus())
    for(const [k,n] of Object.entries(a.inputs)){
      assert.ok(d.items[k],k)
      s.items[k]=60*n
    }
    if(a.level>1)assert.equal(game.choose(id),false)
    s.xp.jewels=skillCurve('jewels')[a.level]
    game.choose(id)
    assert.equal(s.active,id)
    game.advance(1300)
    const copy=restore(JSON.stringify(s),d)
    catchUp(copy,3600123,createGame(copy,d,createBus()).advance)
    for(let i=0;i<60;i++)game.advance(a.durationMs)
    s.savedAt=copy.savedAt
    assert.deepEqual(copy,s)
    assert.equal(s.items[id],a.cutting?67:60)
    assert.equal(s.xp.jewels,Math.min(skillCurve('jewels')[60],skillCurve('jewels')[a.level]+60*a.xp))
    for(const k of Object.keys(a.inputs))assert.equal(s.items[k],0)
    assert.equal(s.running,false)
    assert.deepEqual(restore(JSON.stringify(s),d),s)
  }
})
test('batch planner accounts for shared ore, fish and random inputs and completes an offline jewellery order',()=>{
  const s=fresh(d,0)
  assert.deepEqual(planBatch(s,d,'meal_crisp',5).steps,[{id:'minnow',left:5},{id:'meal_crisp',left:5}])
  assert.deepEqual(planBatch(s,d,'gem_shell',2).missing,{riverPearl:2})
  assert.deepEqual(planBatch(s,d,'meal_sear',1).missing,{wolfCut:1})
  s.items.copperOre=3
  s.items.copperBar=1
  const plan=planBatch(s,d,'set_copper',5)
  assert.deepEqual(plan.steps,[{id:'copperOre',left:15},{id:'cut_copper',left:10},{id:'copperBar',left:4},{id:'set_copper',left:5}])
  s.queue=plan.steps
  const game=createGame(s,d,createBus())
  assert.ok(game.runQueue())
  catchUp(s,3600000,game.advance)
  assert.equal(s.queue.length,0)
  assert.equal(s.items.set_copper,5)
  assert.equal(s.items.cut_copper,1)
  assert.ok(game.equip('ring1','set_copper'))
  assert.deepEqual(restore(JSON.stringify(s),d),s)
})
test('Update 47 saves gain a fresh profession without disturbing existing inventory',()=>{
  const s=fresh(d,0)
  s.version=26
  delete s.xp.jewels
  for(const [id,a] of Object.entries(d.actions))if(a.skill==='jewels'){
    delete s.counts[id]
    delete s.items[id]
  }
  s.items.rubyGem=5
  const loaded=restore(JSON.stringify(s),d)
  assert.equal(loaded.xp.jewels,0)
  assert.equal(loaded.items.rubyGem,5)
  assert.equal(loaded.items.cut_copper,0)
  loaded.xp.jewels=skillCurve('jewels')[60]+1
  assert.throws(()=>restore(JSON.stringify(loaded),d))
})

import { potionHit,potionRegen,combatCurve,routeCurve } from '../dist/js/core/formulas.js'
test('all herbs and potions give identical mastery, stock, XP and save state live and offline',()=>{
  const actions=Object.entries(d.actions).filter(([,a])=>['herbalism','alchemy'].includes(a.skill))
  assert.equal(actions.length,35)
  for(const [id,a] of actions){
    const s=fresh(d,0),game=createGame(s,d,createBus())
    for(const [k,n] of Object.entries(a.inputs||{}))s.items[k]=60*n
    if(a.level>1)assert.equal(game.choose(id),false)
    s.xp[a.skill]=skillCurve(a.skill)[a.level]
    game.choose(id)
    assert.equal(s.active,id)
    game.advance(1000)
    const copy=restore(JSON.stringify(s),d)
    catchUp(copy,60*a.durationMs-1000,createGame(copy,d,createBus()).advance)
    for(let i=1000;i<60*a.durationMs;i+=100)game.advance(100)
    s.savedAt=copy.savedAt
    assert.deepEqual(s,copy)
    assert.equal(s.items[id],67)
    assert.equal(s.xp[a.skill],Math.min(skillCurve(a.skill)[60],skillCurve(a.skill)[a.level]+60*a.xp))
    for(const k of Object.keys(a.inputs||{}))assert.equal(s.items[k],0)
    assert.deepEqual(restore(JSON.stringify(s),d),s)
  }
})
test('queued brewing gathers both herbs and runs from an empty bag offline',()=>{
  const s=fresh(d,0),game=createGame(s,d,createBus())
  s.queue=planBatch(s,d,'flask_valeRenewal',10).steps
  assert.equal(s.queue.length,3)
  assert.ok(game.runQueue())
  const report=catchUp(s,3600000,game.advance)
  assert.equal(s.items.flask_valeRenewal,11)
  assert.equal(report.used.herb_vale0,20)
  assert.equal(report.used.herb_vale1,20)
  assert.equal(s.items.herb_vale1,2)
  assert.equal(s.queue.length,0)
})
test('potion effects respect miss, incoming, outgoing and healing rules',()=>{
  const fury=d.items.flask_keepFury.potion,guard=d.items.flask_keepGuard.potion
  assert.equal(potionHit(0,true,fury),0)
  assert.equal(potionHit(10,true,fury),18)
  assert.equal(potionHit(10,false,fury),10)
  assert.equal(potionHit(100,false,guard),82)
  assert.equal(potionHit(100,true,guard),100)
  assert.equal(potionRegen(100,d.items.flask_keepRenewal.potion),4)
})
for(const type of ['Fury','Guard','Renewal'])test(type+' refreshes offline, stops at zero and stays with the correct hero',()=>{
  const s=fresh(d,0),game=createGame(s,d,createBus()),id='flask_vale'+type
  game.train('ranger','learn')
  s.items[id]=2
  s.flasks.ranger={selected:id,active:null,remaining:0}
  game.choose('vale')
  game.advance(1200)
  assert.equal(s.items[id],1)
  assert.equal(s.flasks.ranger.remaining,178800)
  game.pause()
  s.copper=10000
  assert.ok(game.train('arcanist','learn'))
  game.choose('vale')
  game.advance(5000)
  game.choose('herb_vale0')
  game.advance(9000)
  assert.equal(s.flasks.ranger.remaining,178800)
  assert.equal(s.items[id],1)
  assert.ok(game.train('ranger','use'))
  game.choose('vale')
  const copy=restore(JSON.stringify(s),d)
  const report=catchUp(copy,400000,createGame(copy,d,createBus()).advance)
  for(let i=0;i<4000;i++)game.advance(100)
  s.savedAt=copy.savedAt
  assert.deepEqual(s,copy)
  assert.equal(report.used[id],1)
  assert.equal(s.items[id],0)
  assert.equal(s.flasks.ranger.active,null)
  assert.equal(s.flasks.ranger.remaining,0)
})
test('v27 saves load with potions off and invalid dose data is rejected',()=>{
  const old=fresh(d,0)
  old.version=27
  delete old.flasks
  delete old.xp.alchemy
  delete old.xp.herbalism
  for(const [id,a] of Object.entries(d.actions))if(['herbalism','alchemy'].includes(a.skill)){
    delete old.items[id]
    delete old.counts[id]
  }
  const s=restore(JSON.stringify(old),d)
  assert.deepEqual(s.flasks,{})
  assert.equal(s.xp.herbalism+s.xp.alchemy,0)
  const game=createGame(s,d,createBus())
  game.train('arcanist','learn')
  s.flasks.arcanist={selected:'ration',active:null,remaining:0}
  assert.throws(()=>restore(JSON.stringify(s),d))
  s.flasks.arcanist={selected:null,active:'flask_valeGuard',remaining:180001}
  assert.throws(()=>restore(JSON.stringify(s),d))
})

test('defeat ends potion effects and combat never spends an extra dose on defeat',()=>{
  const s=fresh(d,0),game=createGame(s,d,createBus()),id='flask_valeFury'
  game.train('ranger','learn')
  s.xp.wayfinding=routeCurve[20]
  s.items[id]=2
  s.autoEat=0
  s.flasks.ranger={selected:id,active:null,remaining:0}
  game.choose('belfry')
  game.advance(60000)
  assert.ok(s.defeat)
  assert.equal(s.items[id],1)
  assert.deepEqual(s.flasks.ranger,{selected:id,active:null,remaining:0})
  assert.deepEqual(restore(JSON.stringify(s),d),s)
})
test('new potion choice waits for current dose to expire and pauses with the hero',()=>{
  const s=fresh(d,0),game=createGame(s,d,createBus())
  game.train('ranger','learn')
  s.xp.adventuring=combatCurve[30]
  s.items.flask_valeGuard=1
  const slot=s.flasks.ranger={selected:'flask_valeGuard',active:'flask_valeFury',remaining:200}
  game.choose('vale')
  game.advance(100)
  game.pause()
  game.advance(50000)
  assert.equal(slot.remaining,100)
  assert.equal(s.items.flask_valeGuard,1)
  game.choose('vale')
  game.advance(100)
  assert.equal(slot.active,null)
  game.advance(100)
  assert.equal(slot.active,'flask_valeGuard')
  assert.equal(slot.remaining,179900)
  assert.equal(s.items.flask_valeGuard,0)
})

import {foodHealing} from '../dist/js/core/formulas.js'
test('fixed food heals scale by recipe, never by hero level, and empty stacks fall back to rations',()=>{
  const s=fresh(d,42)
  for(const [hp,heal] of [[50,8],[1000,120],[2500,300]])assert.equal(foodHealing(s,d,hp),heal)
  const fish=[]
  for(const [id,a] of Object.entries(d.actions))if(a.skill==='cooking'){
    s.food=id
    assert.equal(foodHealing(s,d,1000),120)
    s.items[id]=1
    const amount=foodHealing(s,d,1000)
    assert.equal(amount,d.items[id].heal)
    assert.equal(foodHealing(s,d,2500),amount)
    assert.equal(foodHealing(s,d,50),Math.min(50,amount))
    if(a.category==='Fish')fish.push(amount)
  }
  assert.ok(fish.every((n,i)=>!i||n>fish[i-1]))
  assert.equal(fish.at(-1),420)
})
