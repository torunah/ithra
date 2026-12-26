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
import { professionIds,professionRank,professionPay,activityStars } from '../dist/js/core/formulas.js'

test('existing lifetime records grant stars without paying old rewards',()=>{
  const s=fresh(d,1)
  s.counts.copperOre=10000
  s.counts.tinOre=500
  const copy=load(s)
  assert.equal(professionRank(copy,d,'mining').current.name,'Journeyman')
  assert.equal(professionRank(copy,d,'smithing').stars,0)
  assert.equal(copy.items.copperOre,0)
  assert.equal(copy.copper,0)
  assert.deepEqual([24,25,99,100,500,2000,10000,999999].map(n=>activityStars(d,n)),[0,1,1,2,3,4,5,5])
})
test('new passive begins on the next action even in a single batch',()=>{
  const s=fresh(d,1)
  s.counts.copperOre=499
  const pay=professionPay(s,d,'copperOre',2)
  assert.equal(pay.xp,12+13)
  assert.deepEqual(pay.unlocks,['Apprentice'])
  s.counts.tinOre=10000
  const reward=professionPay(s,d,'copperOre',51)
  assert.equal(reward.extra,1)
  assert.deepEqual(reward.unlocks,['Journeyman'])
})
for(const key of Object.keys(d.tools))test(key+' milestone crossed offline matches fixed ticks, tools and RNG',()=>{
  const s=fresh(d,42)
  const ids=professionIds(d,key)
  const id=ids.find(k=>d.actions[k].level===1&&!d.actions[k].plan&&!d.actions[k].quest)
  const a=d.actions[id]
  s.xp[key]=skillCurve(key)[5]
  if(key==='mining')s.pick=1
  else s.tools[key]=1
  s.counts[id]=499
  s.counts[ids.find(k=>k!==id)]=10000
  for(const [k,n] of Object.entries(a.inputs||{}))s.items[k]=200*n
  const g=game(s)
  g.choose(id)
  const online=load(s),live=game(online)
  const ms=workPeriod(a,s,d)*101
  const r=catchUp(s,42+ms,g.advance)
  for(let t=0;t<ms;t+=100)live.advance(100)
  online.savedAt=s.savedAt
  assert.deepEqual(s,online)
  assert.equal(r.gain.profession.extra,2)
  assert.deepEqual(r.gain.profession.unlocks,['Journeyman'])
  for(const k of ids)s.counts[k]=10000
  assert.equal(professionRank(s,d,key).current.name,'Grandmaster')
})
test('equipment commission leaves quality rolls and quantities unchanged',()=>{
  const a=fresh(d,21),b=load(a)
  for(const id of professionIds(d,'smithing'))if(id!=='shiv')a.counts[id]=10000
  for(const s of [a,b]){
    s.items.copperBar=800
    const g=game(s)
    g.choose('shiv')
    g.advance(d.actions.shiv.durationMs*50)
  }
  assert.equal(a.copper-b.copper,50*d.actions.shiv.level)
  assert.deepEqual(a.items,b.items)
  assert.equal(a.roll,b.roll)
})
test('planned copper inputs use guaranteed mastery output',()=>{
  const s=fresh(d,1)
  s.counts.copperOre=10049
  s.counts.tinOre=500
  s.queue=planBatch(s,d,'copperBar',1).steps
  assert.equal(s.queue[0].left,1)
  const g=game(s)
  g.runQueue()
  g.advance(5000)
  assert.equal(s.items.copperBar,1)
})
