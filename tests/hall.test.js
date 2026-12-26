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
import { skillCurve,curve,workPeriod,toolOffer,craftLimit } from '../dist/js/core/formulas.js'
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
      s.xp[key]=skillCurve(key)[d.actions[id].level]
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

import { capacity } from '../dist/js/systems/bags.js'
import { workshopXP,professionRank,workXP } from '../dist/js/core/formulas.js'
test('v32 migration and cottage dependencies, locked costs and bonuses',()=>{
  const prior=fresh(d,1)
  prior.version=32
  delete prior.town.built
  const s=load(prior)
  assert.deepEqual(s.town.built,[])
  const space=capacity(s,d)
  s.copper=325000
  for(const p of Object.values(d.hall.buildings)){
    for(const [id,n] of Object.entries(p.materials)){
      assert.ok(d.items[id]&&d.actions[id])
      assert.deepEqual(planBatch(s,d,id,n).missing,{})
      s.items[id]+=n
    }
  }
  assert.equal(purchaseProject(s,d,'loft'),false)
  s.locked=['board_ash']
  const before=structuredClone(s)
  assert.equal(purchaseProject(s,d,'house'),false)
  assert.deepEqual(s,before)
  s.locked=[]
  for(const id in d.hall.buildings){
    assert.equal(projectOffer(s,d,id).issue,'')
    assert.ok(purchaseProject(s,d,id))
    assert.equal(purchaseProject(s,d,id),false)
  }
  assert.equal(s.copper,0)
  assert.equal(capacity(load(s),d),space+8)
  for(const key in d.tools)assert.equal(workshopXP(s,d,key),10)
  s.town.built=['mill']
  assert.throws(()=>load(s))
})
test('workshop preview matches live and offline XP across mastery thresholds',()=>{
  const s=fresh(d,0)
  s.town.built=['house','loft','atlas']
  const g=game(s)
  g.choose('copperOre')
  const offline=load(s)
  const expected=workXP(d.actions.copperOre,professionRank(s,d,'mining').current)
  assert.ok(expected>12)
  g.advance(2400)
  assert.equal(s.xp.mining,expected)
  for(let i=24;i<15000;i++)g.advance(100)
  catchUp(offline,1500000,game(offline).advance)
  s.savedAt=1500000
  assert.deepEqual(s,offline)
})

import { fieldRecords } from '../dist/js/systems/collections.js'
import { petSprite } from '../dist/js/ui/petArt.js'
import { wildlifeReward } from '../dist/js/core/formulas.js'

test('v33 has no retroactive pets, bad visits and unearned followers are rejected',()=>{
  const prior=fresh(d,500)
  prior.version=33
  for(const key of ['wildSeed','visits','pets','follower'])delete prior.town[key]
  prior.counts.minnow=50000
  const s=load(prior)
  assert.deepEqual(s.town,fresh(d,500).town)
  for(const patch of [{wildSeed:2**32},{follower:'mining'},{pets:['mining']},{visits:{mining:-2}},{visits:{bad:1}}]){
    assert.throws(()=>load({...s,town:{...s.town,...patch}}))
  }
})
test('all habitats give a unique pet, repeat encounters still pay and full bags are safe',()=>{
  const s=fresh(d,0)
  s.bagBase=24
  for(const id of Object.keys(d.items).filter(k=>!d.items[k].starter&&!d.items[k].recipe).slice(0,30))s.items[id]=1
  const g=game(s),sprites=new Set()
  for(const id of ['copperOre','minnow','herb_vale0','log_ash','gather_vale']){
    const a=d.actions[id],k=a.skill
    g.choose(id)
    for(const first of [true,false]){
      s.town.wildSeed=7132 // next draw 394635, below both thresholds
      const coins=s.copper
      const {wildlife:w}=g.advance(workPeriod(a,s,d))
      assert.equal(w.joined,first)
      assert.equal(w.key,k)
      assert.equal(s.copper,coins+30)
      assert.equal(s.running,true)
    }
    sprites.add(petSprite(k,48))
    assert.equal(s.town.visits[k],2)
  }
  assert.equal(sprites.size,5)
  assert.equal(s.town.pets.length,5)
  s.town.follower='woodcutting'
  assert.deepEqual(load(s).town,s.town)
  assert.equal(fieldRecords(s,d).pets.filter(x=>x.done).length,5)
})
test('queued gathering, reload and offline reports match live 100ms steps, including seeds',()=>{
  const s=fresh(d,0)
  s.town.wildSeed=7132
  s.queue=['copperOre','minnow','herb_vale0','log_ash','gather_vale'].map(id=>({id,left:700}))
  const g=game(s)
  assert.ok(g.runQueue())
  const bulk=load(s)
  for(let n=0;n<100;n++)g.advance(100)
  const continued=load(s),live=game(continued)
  for(let n=100;n<120000;n++)live.advance(100)
  continued.savedAt=12000000
  const report=catchUp(bulk,12000000,game(bulk).advance)
  assert.equal(report.remaining,0)
  assert.equal(report.log[0].wildlife.joined,true)
  assert.equal(report.log.reduce((n,r)=>n+(r.wildlife?.copper||0),0),bulk.copper)
  assert.deepEqual(continued,bulk)
  assert.deepEqual(load(bulk),bulk)
})
test('other work consumes no encounter rolls and encounter draws leave regular RNG alone',()=>{
  const s=fresh(d,1),before=structuredClone(s)
  for(const id of ['scout','copperBar','meal_crisp'])assert.equal(wildlifeReward(s,d,d.actions[id],2000),null)
  assert.deepEqual(s,before)
  wildlifeReward(s,d,d.actions.minnow,20000)
  assert.deepEqual({...s,town:before.town},before)
})

test('all guild plans can actually run from starter bags at the required levels',()=>{
  for(const [, ...ids] of Object.values(d.hall.guilds))for(const id of ids){
    const s=fresh(d,42),g=game(s)
    const {amount}=guildOrder(s,d,id)
    s.queue=planBatch(s,d,id,amount).steps
    for(const step of s.queue){
      const a=d.actions[step.id]
      s.xp[a.skill]=Math.max(s.xp[a.skill],skillCurve(a.skill)[a.level])
    }
    assert.ok(g.runQueue(),id)
    const report=catchUp(s,43200000,g.advance)
    assert.equal(report.remaining,0,id)
    assert.ok(deliverOrder(s,d,id,0),id)
    assert.deepEqual(load(s).town,s.town)
  }
})
test('pet thresholds, wallet cap, and stale workshop quotes',()=>{
  const s=fresh(d,1)
  s.copper=balance.xpLimit-2
  s.town.wildSeed=7132
  const g=game(s)
  g.choose('copperOre')
  assert.equal(g.advance(2400).wildlife.copper,2)
  assert.equal(load(s).copper,balance.xpLimit)
  s.items.board_ash=20
  s.items.copperBar=12
  assert.equal(projectOffer(s,d,'house').issue,'')
  s.queue=[{id:'bow_ash',left:1}]
  const before=structuredClone(s)
  assert.equal(purchaseProject(s,d,'house'),false)
  assert.deepEqual(s,before)
})
