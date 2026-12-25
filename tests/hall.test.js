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
import { deliverOrder,guildOrder } from '../dist/js/systems/highmere.js'
import { balance,tradePrice,guildStanding } from '../dist/js/core/formulas.js'

test('v30 keeps active jobs, items and progress and initializes guilds',()=>{
  const s=fresh(d,10)
  game(s).choose('copperOre')
  s.version=30
  delete s.town
  const copy=load(s)
  assert.deepEqual(copy.town.rep,{})
  assert.equal(copy.active,s.active)
  assert.deepEqual(copy.items,s.items)
  assert.deepEqual(copy.xp,s.xp)
  copy.town.rep.mining=-1
  assert.throws(()=>load(copy))
})
test('all 36 orders can be planned, delivered once per quote and saved',()=>{
  assert.equal(Object.keys(d.hall.guilds).length,9)
  for(const [key,[name,...ids]] of Object.entries(d.hall.guilds)){
    assert.equal(ids.length,4)
    for(const id of ids){
      const s=fresh(d,1),o=guildOrder(s,d,id)
      assert.equal(o.key,key)
      assert.ok(o.pay>o.amount*tradePrice(d,'goods',id,'sell'))
      const plan=planBatch(s,d,id,o.amount)
      assert.deepEqual(plan.missing,{})
      assert.equal(plan.steps.at(-1).id,id)
      s.items[id]=o.amount*2
      if(d.actions[id].level>1)assert.equal(deliverOrder(s,d,id,0),false)
      s.xp[key]=curve[d.actions[id].level]
      assert.ok(deliverOrder(s,d,id,0),name)
      assert.equal(deliverOrder(s,d,id,0),false)
      assert.equal(s.items[id],o.amount)
      assert.equal(s.copper,o.pay)
      assert.equal(load(s).town.rep[key],o.rep)
    }
  }
})
test('protected, reserved or overflow-only goods cannot pay, standings raise rates',()=>{
  const s=fresh(d,1),id='copperOre',base=guildOrder(s,d,id).pay
  s.overflow[id]=99
  assert.equal(deliverOrder(s,d,id,0),false)
  s.items[id]=200
  for(const patch of [{locked:[id]},{queue:[{id:'copperBar',left:1}]},{active:'copperBar',running:true},{copper:balance.xpLimit}]){
    const t={...structuredClone(s),...patch},before=structuredClone(t)
    assert.equal(deliverOrder(t,d,id,0),false)
    assert.deepEqual(t,before)
  }
  for(let n=0;n<10;n++)assert.ok(deliverOrder(s,d,id,n))
  assert.equal(guildStanding(s,d,'mining').title,'Member')
  assert.ok(guildOrder(s,d,id).pay>base)
})

import { purchaseProject,projectOffer } from '../dist/js/systems/highmere.js'
import { saleOffer } from '../dist/js/systems/organizer.js'
test('v31 migration, permanent charters and stock spread',()=>{
  const prior=fresh(d,10)
  prior.version=31
  delete prior.town.charters
  const s=load(prior)
  assert.deepEqual(s.town.charters,[])
  assert.equal(purchaseProject(s,d,'supply'),false)
  s.copper=200000
  for(const id in d.hall.charters){
    assert.ok(purchaseProject(s,d,id))
    assert.equal(purchaseProject(s,d,id),false)
  }
  assert.equal(s.copper,10000)
  assert.deepEqual(load(s).town,s.town)
  assert.equal(guildOrder(s,d,'copperOre').rep,15)
  for(const [vendor,v] of Object.entries(d.city.vendors)){
    for(const id in v.stock){
      const buy=tradePrice(d,vendor,id,'buy',s)
      assert.ok(buy>0&&buy<=v.stock[id])
      assert.ok(buy>tradePrice(d,vendor,id,'sell',s))
      assert.equal(guildOrder(s,d,id),null)
    }
  }
  for(const [id,a] of Object.entries(d.actions)){
    if(a.skill==='mining')assert.equal(tradePrice(d,'goods',id,'buy',s),0)
    if(a.inputs)assert.ok(Object.keys(a.inputs).some(k=>!d.city.vendors.goods.stock[k]),id)
  }
  s.town.charters.push('broker')
  assert.throws(()=>load(s))
})
test('late smelting and cooking reward processing, bulk matches single',()=>{
  const s=fresh(d,10)
  s.town.charters=['broker']
  assert.ok(d.items.meal_stars.sale>d.items.koi.sale)
  assert.ok(d.items.dragonstoneBar.sale>2*d.items.dragonstoneOre.sale)
  s.items.dragonstoneBar=3
  const price=saleOffer(s,d,1,'all').rows.find(row=>row.id==='dragonstoneBar').price
  assert.ok(price>d.items.dragonstoneBar.sale)
  assert.ok(game(s).trade('goods','dragonstoneBar','sell',3))
  assert.equal(s.copper,price*3)
})
