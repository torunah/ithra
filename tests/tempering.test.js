import {test} from 'node:test'
import {fresh,restore} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import assert from 'node:assert/strict'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber marches bellvault tactics equipment enchanting cellar heroic achievements patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
const seed=()=>fresh(d,0)
import { temperOffer } from '../dist/js/systems/tempering.js'
import { salvageOffer } from '../dist/js/systems/enchanting.js'
import { attributes } from '../dist/js/core/formulas.js'
const gear=s=>attributes(s.equipped,d,s)
function smith(){
  const s=seed(),g=build(s)
  g.train('ranger','learn')
  s.xp.adventuring=combatCurve[30]
  s.copper=1000000
  for(const k of ['forgeScale','veilDust','lumenShard',...d.temper.metals.flatMap(m=>[m+'Bar','cut_'+m])]){
    assert.ok(d.items[k])
    s.items[k]=200
  }
  s.items.reedBow=1
  assert.ok(g.equip('ranged','reedBow'))
  return {s,g}
}
test('legacy gear survives v39, all ranks cost materials and +10 is permanent',()=>{
  const {s,g}=smith(),base=gear(s).weapon.min
  const old=structuredClone(s)
  old.version=39
  delete old.tempering
  delete old.items.forgeScale
  const migrated=restore(JSON.stringify(old),d)
  assert.deepEqual(migrated.tempering,{})
  assert.equal(gear(migrated).weapon.min,base)
  assert.equal(temperOffer(s,d,'reedBow','keen'),null)
  for(let i=1;i<=10;i++){
    const offer=temperOffer(s,d,'reedBow')
    const before=s.copper
    assert.ok(g.manage('temper','reedBow',offer))
    assert.equal(s.copper,before-offer.copper)
    assert.equal(gear(s).weapon.min,base+i)
    assert.equal(g.manage('temper','reedBow',offer),false)
  }
  assert.equal(s.items.forgeScale,145)
  assert.equal(temperOffer(s,d,'reedBow'),null)
  const copy=restore(JSON.stringify(s),d)
  assert.equal(gear(copy).weapon.min,base+10)
  copy.tempering.reedBow.rank=11
  assert.throws(()=>restore(JSON.stringify(copy),d))
})
test('salvage checks protections and consumes the lowest-quality copy',()=>{
  const s=seed(),g=build(s)
  s.items.vesperRing=2
  s.quality.bag.vesperRing={18:1,90:1}
  const offer=salvageOffer(s,d,'vesperRing')
  s.locked.push('vesperRing')
  assert.equal(g.manage('salvageGear','vesperRing',offer),false)
  s.locked=[]
  assert.ok(g.manage('salvageGear','vesperRing',offer))
  assert.equal(s.items.forgeScale,5)
  assert.deepEqual(s.quality.bag.vesperRing,{90:1})
  assert.equal(g.manage('salvageGear','vesperRing',offer),false)
})
test('reforge replaces the previous finish, duplicate rings apply only once and inputs are protected',()=>{
  const {s,g}=smith(),id='vesperRing'
  s.items[id]=2
  for(const slot of ['ring1','ring2'])assert.ok(g.equip(slot,id))
  const before=gear(s)
  const first=temperOffer(s,d,id)
  s.locked.push('veilDust')
  assert.equal(g.manage('temper',id,first),false)
  s.locked=[]
  assert.ok(g.manage('temper',id,first))
  assert.equal(gear(s).criticalBonus,(before.criticalBonus||0)+.01)
  assert.ok(g.manage('temper',id,temperOffer(s,d,id,'sturdy')))
  assert.equal(gear(s).armour,before.armour+8)
  assert.ok(g.manage('temper',id,temperOffer(s,d,id,'keen')))
  assert.equal(gear(s).armour,before.armour)
  assert.equal(gear(s).precision,before.precision+.005)
  g.choose('vale')
  const offline=restore(JSON.stringify(s),d)
  catchUp(offline,60000,build(offline).advance)
  for(let n=0;n<600;n++)g.advance(100)
  s.savedAt=60000
  assert.deepEqual(offline,s)
})
