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
import '../dist/data/frontier.js'
import '../dist/data/marches.js'
import '../dist/data/bellvault.js'
import '../dist/data/tactics.js'
import '../dist/data/equipment.js'
import '../dist/data/enchanting.js'
import '../dist/data/heroic.js'
import '../dist/data/achievements.js'
import '../dist/data/warfare.js'
import '../dist/data/raids.js'
import '../dist/data/legacy.js'
import '../dist/data/fort.js'
import '../dist/data/patches.js'
import { fresh,restore } from '../dist/js/core/save.js'
import { questAction } from '../dist/js/systems/quests.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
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
  assert.equal(s.seals.length,Object.keys(d.provinces).length)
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

test('admin shows any fort stage and keeps the save valid',()=>{
  let s=fresh(d)
  const edit=(...args)=>{const r=adminDraft(s,d,...args);s=r.next;return r.message}
  edit('recruit','vanguard')
  // Every picture of every building, in both directions.
  for(const key of Object.keys(d.fort.buildings))for(const n of [0,1,2,3,4,5,6,5,3,1,0,6]){
    edit('fort',key,n)
    assert.equal((s.fort.ranks[key]||0)*2+s.fort.paid.includes(key),n,key+n)
    assert.equal(s.active,n%2?'fort_'+key+(n+1)/2:null)
  }
  edit('fortAll','',1)
  assert.deepEqual(Object.values(s.fort.ranks),Object.keys(d.fort.buildings).map(()=>1))
  edit('fort','tower',6)
  assert.equal(s.fort.ranks.hall,3)
  edit('fortFire','',1)
  assert.equal(s.quests.fort4,'done')
  edit('skill','adventuring',50)
  createGame(s,d,createBus()).choose('siege3')
  assert.equal(s.active,'siege3')
  edit('fort','hall',2)
  assert.equal(s.active,null)
  assert.equal(s.fort.ranks.tower,1)
  edit('fortFire','',0)
  assert.equal(s.quests.fort4,undefined)
  // The last quest can be replayed after putting the fire out.
  s.items.fortyOne=1
  s.counts.siege3=1
  assert.ok(questAction(s,d,'fort4','accept')&&questAction(s,d,'fort4','claim'))
  assert.deepEqual(restore(JSON.stringify(s),d).items,s.items)
  edit('fortAll','',0)
  assert.deepEqual(s.fort,{ranks:{},paid:[]})
  assert.throws(()=>edit('fort','hall',7))
  assert.throws(()=>edit('fort','toString',2))
})
test('admin equips any piece for the current hero without copies piling up',()=>{
  let s=fresh(d)
  const edit=(...args)=>{const r=adminDraft(s,d,...args);s=r.next;return r.message}
  for(const role of Object.keys(d.classes)){
    edit('recruit',role)
    for(const [id,t] of Object.entries(d.items)){
      if(!t.slot||t.starter)continue
      if(![undefined,role].includes(t.weaponRole||t.role)){assert.throws(()=>edit('wear',id));continue}
      if(Object.values(s.equipped).includes(id))continue
      edit('wear',id)
      assert.ok(Object.values(s.equipped).includes(id),id)
      assert.equal(s.items[id],0,id)
    }
  }
  assert.throws(()=>edit('wear','copperOre'))
  edit('wearSet','Starless')
  assert.equal(Object.values(s.equipped).filter(id=>d.items[id]?.set==='Starless').length,6)
  assert.throws(()=>edit('wearSet','Eventide'))
})
