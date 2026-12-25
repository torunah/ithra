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
import { adminDraft } from '../dist/js/systems/admin.js'
import { toolRank,level } from '../dist/js/core/formulas.js'
const d=globalThis.IthraData
test('admin roster, reserves and specializations survive round trip',()=>{
  let s=fresh(d)
  const edit=(...args)=>{s=adminDraft(s,d,...args).next}
  for(const id of Object.keys(d.classes))edit('recruit',id)
  for(const [role,c] of Object.entries(d.classes)){
    edit('class',role,60)
    edit('combat',role,45)
    for(const job of Object.keys(c.jobs))edit('mastery',role+'.'+job,100)
  }
  assert.equal(Object.keys(s.mastery).length,6)
  assert.equal(s.copper,0)
  assert.equal(level(s.reserves.ranger.xp,false,'adventuring'),45)
  assert.deepEqual(restore(JSON.stringify(s),d),s)
})
test('admin regions, tools and recipe inputs',()=>{
  let s=fresh(d)
  for(const id in d.provinces)s=adminDraft(s,d,'region',id).next
  assert.equal(s.seals.length,10)
  s=adminDraft(s,d,'maxTools').next
  for(const key in d.tools)assert.equal(toolRank(s,key),7)
  s=adminDraft(s,d,'materials','copperBar',50).next
  assert.equal(s.items.copperOre,100)
  assert.throws(()=>adminDraft(s,d,'skill','mining',61))
  assert.throws(()=>adminDraft(s,d,'give','pebble',2))
  assert.equal(s.pick,7)
})
test('full bags and locked stacks',()=>{
  let s=fresh(d)
  for(const [id,t] of Object.entries(d.items)){
    if(t.starter||t.recipe||t.bound||id==='copperOre')continue
    s=adminDraft(s,d,'give',id,1).next
    if(Object.keys(s.overflow).length)break
  }
  s=adminDraft(s,d,'give','copperOre',80).next
  assert.equal(s.overflow.copperOre,80)
  s=adminDraft(s,d,'bags').next
  assert.equal(s.items.copperOre,80)
  s.locked.push('copperOre')
  assert.throws(()=>adminDraft(s,d,'set','copperOre',0))
  assert.equal(s.items.copperOre,80)
})
