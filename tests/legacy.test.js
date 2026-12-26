import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {skillCurve,combatCurve,routeCurve,level,lootScale} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber frontier marches bellvault tactics equipment enchanting cellar heroic achievements warfare raids legacy patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
import { legacyPage,legacyClick } from '../dist/js/ui/legacy.js'
import { freshLegacy,legacyDo,legacyPay,readLegacy } from '../dist/js/systems/legacy.js'
import { curve } from '../dist/js/core/formulas.js'
const hero=fresh(d,12345)
for (const tab of ['factions','weapons','stable','trades','house']){
  legacyClick({dataset:{legacy:'tab',lgKey:tab}},hero,d)
  assert.doesNotMatch(legacyPage(hero,d),/undefined|NaN/)
}
assert.deepEqual(readLegacy(undefined,d),freshLegacy())
assert.throws(()=>readLegacy({...freshLegacy(),mount:'pony'},d))
assert.throws(()=>readLegacy({...freshLegacy(),disciplines:{mining:{path:0,practice:[-1,2]}}},d))
const old=JSON.parse(JSON.stringify(hero))
old.version=40
delete old.legacy
delete old.raids
for(const key of Object.keys(d.legacy.stories))delete old.items['legend_'+key]
assert.deepEqual(decodeSave(encodeSave(old),d).legacy,freshLegacy())
for(const [role,t] of Object.entries(d.legacy.stories)){
  const s=fresh(d,456)
  build(s).train(role,'learn')
  s.xp.adventuring=combatCurve[60]
  s.counts.gather_zenith=s.counts.gather_cinder=s.counts.gather_briarwild=3000
  for(let i=0;i<4;i++)legacyDo(s,d,'pledge',t.faction,String(i))
  assert.equal(s.legacy.ranks[t.faction],4)
  legacyDo(s,d,'advance','0')
  legacyDo(s,d,'ride','pony')
  assert.equal(s.legacy.mount,'pony')
  legacyDo(s,d,'quest',role,'-1')
  s.role=null
  legacyPay(s,d,t.boss,30,{copper:0,items:{}})
  assert.equal(s.legacy.stories[role].count,0)
  s.role=role
  legacyPay(s,d,t.boss,30,{copper:0,items:{}})
  legacyDo(s,d,'quest',role,'0')
  s.items[t.material]=90
  s.locked.push(t.material)
  legacyDo(s,d,'quest',role,'1')
  assert.equal(s.items[t.material],90)
  s.locked.pop()
  legacyDo(s,d,'quest',role,'1')
  assert.equal(s.items[t.material],0)
  legacyPay(s,d,'heroic_court',12,{copper:0,items:{}})
  legacyDo(s,d,'quest',role,'2')
  legacyDo(s,d,'quest',role,'2')
  const id='legend_'+role
  assert.equal(s.items[id],1)
  assert.equal(s.legacy.stories[role].stage,3)
  assert.deepEqual(decodeSave(encodeSave(s),d).legacy,s.legacy)
  assert.ok(build(s).equip(d.items[id].slot,id))
  assert.equal(decodeSave(encodeSave(s),d).equipped[d.items[id].slot],id)
}
for(const path of ['0','1']){
  const s=fresh(d,54321)
  s.xp.mining=skillCurve('mining')[40]
  legacyDo(s,d,'learn','mining',path)
  s.legacy.disciplines.mining.practice[Number(path)]=1980
  assert.notEqual(build(s).choose('goldOre'),false)
  const b=structuredClone(s),g=build(s)
  for(let i=0;i<3600;i++)g.advance(100)
  build(b).advance(360000)
  assert.deepEqual(b.items,s.items)
  assert.deepEqual(b.legacy,s.legacy)
  assert.equal(b.copper,s.copper)
  assert.ok(b.legacy.disciplines.mining.practice[Number(path)]>2000)
  if(path==='0'){
    assert.ok(b.legacy.disciplines.mining.pending>0)
    legacyDo(b,d,'collect','mining')
    assert.ok(b.items.mithrilOre>0)
    assert.equal(b.legacy.disciplines.mining.pending,0)
  }
  else assert.ok(b.copper>0)
}
console.log('Legacy review passed.')
for(const [key,[,,item]] of Object.entries(d.legacy.disciplines)){
 const s=fresh(d,22),id=Object.keys(d.actions).find(k=>d.actions[k].skill===key&&d.actions[k].level>=20)
 s.xp[key]=skillCurve(key)[30]
 s.copper=d.legacy.trade.fee*2
 legacyDo(s,d,'learn',key,'0')
 legacyPay(s,d,id,2020,{copper:0})
 assert.equal(s.legacy.disciplines[key].pending,102)
 legacyDo(s,d,'learn',key,'1')
 legacyPay(s,d,id,2020,{copper:0})
 assert.equal(s.copper,10000+4080)
 legacyDo(s,d,'collect',key)
 legacyDo(s,d,'collect',key)
 assert.equal(s.items[item],102)
 assert.deepEqual(decodeSave(encodeSave(s),d).legacy,s.legacy)
}
const full=fresh(d,45)
full.raids.wins={spire:10,veil:5,flood:5}
for(const id of ['wyrm','crab'])legacyDo(full,d,'ride',id)
assert.deepEqual(full.legacy.mounts,['wyrm','crab'])
console.log('All ten trades and both raid mounts passed.')
