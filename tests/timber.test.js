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

test('v29 saves retain active work and initialize timber progress',()=>{
  const s=fresh(d,10),g=game(s)
  g.choose('copperOre')
  g.advance(2756)
  const old=structuredClone(s)
  old.version=29
  delete old.xp.carpentry
  delete old.xp.woodcutting
  for(const [k,a] of Object.entries(d.actions))if(a.wood){
    delete old.items[k]
    delete old.counts[k]
  }
  // The encounter stream starts on migration. Old actions do not roll retroactively.
  delete old.town
  assert.deepEqual(load(old),{...s,xp:{...s.xp,mining:Math.floor(s.xp.mining/curve[2]*skillCurve('mining')[2])},town:fresh(d,old.savedAt).town})
  assert.throws(()=>load({...s,xp:{...s.xp,woodcutting:skillCurve('woodcutting')[60]+1}}))
})

test('all carpentry orders can run from empty inventory using the planner',()=>{
  const recipes=Object.entries(d.actions).filter(([,a])=>a.skill==='carpentry')
  assert.equal(recipes.length,34)
  assert.equal(Object.keys(d.timber).length,13)
  assert.equal(new Set(Object.values(d.timber).map(t=>t.zone)).size,7)
  for(const [id,a] of recipes){
    const s=fresh(d,0)
    for(const k in d.tools)s.xp[k]=skillCurve(k)[a.level]
    const plan=planBatch(s,d,id,1)
    assert.deepEqual(plan.missing,{})
    s.queue=plan.steps
    const g=game(s)
    assert.equal(g.runQueue(),true)
    const online=load(s),live=game(online)
    const report=catchUp(s,3600000,g.advance)
    for(let i=0;online.running&&i<3600000;i+=100)live.advance(100)
    online.savedAt=s.savedAt
    assert.deepEqual(s,online,id)
    assert.equal(s.queue.length,0,id)
    assert.equal(s.items[id],1,id)
    assert.ok(report.used[d.timber[a.wood].log]>=2)
    assert.deepEqual(load(s),s)
    const item=d.items[id]
    if(item.slot){
      g.train(item.role,'learn')
      if(a.level>1)assert.equal(g.equip(item.slot,id),false)
      s.xp.adventuring=skillCurve('adventuring')[60]
      assert.equal(g.equip(item.slot,id),true,id)
    }
  }
})
test('new equipment cannot cross class boundaries',()=>{
  const s=fresh(d,0),g=game(s)
  g.train('ranger','learn')
  s.items.staff_ash=s.items.guard_ash=1
  assert.equal(g.equip('main','staff_ash'),false)
  assert.equal(g.equip('off','guard_ash'),false)
  assert.equal(g.choose('log_juniper'),false)
})
