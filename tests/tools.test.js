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
test('v28 retains picks and progress, rejects invalid ranks',()=>{
  const s=fresh(d,1)
  s.version=28
  delete s.tools
  delete s.trials
  s.pick=3
  s.xp.mining=curve[40]
  const g=game(s)
  g.choose('copperOre')
  g.advance(1231)
  const copy=load(s)
  assert.equal(copy.pick,3)
  assert.equal(copy.xp.mining,skillCurve('mining')[40])
  assert.equal(copy.elapsed,1200)
  assert.deepEqual(copy.tools,{})
  copy.tools.fishing=8
  assert.throws(()=>load(copy))
})
for(const key of Object.keys(d.tools)){
  test(key+' purchases, crafting, trials and save',()=>{
    let s=fresh(d,1)
    assert.equal(game(s).upgradeTool(key,0,0),false)
    s.xp[key]=skillCurve(key)[60]
    s.copper=100000
    for(let i=0;i<9;i++){
      const offer=toolOffer(s,d,key)
      const {rank,stage,inputs,trial}=offer
      for(const [id,n] of Object.entries(inputs)){
        assert.ok(d.items[id],id)
        s.items[id]=n
      }
      if(trial){
        assert.equal(game(s).upgradeTool(key,rank,stage),false)
        s.counts[trial.zone]=trial.marks
      }
      assert.equal(game(s).upgradeTool(key,rank,stage),true)
      assert.equal(game(s).upgradeTool(key,rank,stage),false)
      for(const id in inputs)assert.equal(s.items[id],0)
      if(trial)assert.equal(s.spentMarks[trial.zone],trial.marks)
      s=load(s)
    }
    assert.equal(toolOffer(s,d,key),null)
  })
  test(key+' bulk and fixed tick equivalence',()=>{
    const s=fresh(d,1)
    s.xp[key]=skillCurve(key)[60]
    if(key==='mining')s.pick=7
    else s.tools[key]=7
    const [id,a]=Object.entries(d.actions).find(([,a])=>a.skill===key&&a.level===1&&!a.quest&&!a.plan)
    for(const [item,n] of Object.entries(a.inputs||{}))s.items[item]=n*100
    const g=game(s)
    g.choose(id)
    assert.equal(s.running,true)
    const t=structuredClone(s),h=game(t)
    const ms=workPeriod(a,s,d)*150
    const report=catchUp(s,1+ms,g.advance)
    for(let i=0;i<ms;i+=100)h.advance(100)
    t.savedAt=s.savedAt
    assert.deepEqual(s,t)
    if(key==='fishing')assert.ok(s.items.lanternfin)
    if(['smithing','jewels','carpentry'].includes(key)){
      assert.equal(s.counts[id],111)
      for(const [item,n] of Object.entries(a.inputs))assert.equal(report.used[item],100*n)
    }
  })
}
test('tool-aware queue reserves the final set and spends preserved stock',()=>{
  const s=fresh(d,1)
  s.tools.smithing=7
  s.xp.smithing=skillCurve('smithing')[60]
  s.counts.copperBar=9
  s.items.copperOre=2
  assert.equal(craftLimit(s,d.actions.copperBar,'copperBar'),2)
  const {steps}=planBatch(s,d,'copperBar',2)
  assert.deepEqual(steps,[{id:'copperBar',left:2}])
  s.queue=steps
  const g=game(s)
  g.runQueue()
  g.advance(60000)
  assert.equal(s.items.copperBar,2)
  assert.equal(s.queue.length,0)
})
test('upgrade mid-cast scales the current timer and keeps the queued target',()=>{
  const s=fresh(d,1)
  s.copper=250
  s.xp.fishing=skillCurve('fishing')[5]
  s.queue=[{id:'minnow',left:3}]
  const g=game(s)
  g.runQueue()
  g.advance(2999)
  assert.ok(g.upgradeTool('fishing',0,0))
  assert.equal(s.copper,0)
  assert.equal(s.elapsed,2800)
  const copy=load(s)
  game(copy).advance(1)
  assert.equal(copy.queue[0].left,2)
  assert.equal(copy.counts.minnow,1)
})
