import {test} from 'node:test'
import {specialPower,dungeonMarks} from '../dist/js/core/formulas.js'
import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve,routeCurve,lootScale} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import assert from 'node:assert/strict'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber marches bellvault tactics equipment enchanting cellar heroic achievements patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
const seed=()=>fresh(d,0)
const round=s=>decodeSave(encodeSave(s),d)
test('pre-Heroic v39 save keeps the paused run and receives empty new records',()=>{
  const s=seed(),g=build(s)
  g.train('ranger','learn')
  s.xp.wayfinding=routeCurve[20]
  g.choose('hollowdeep')
  g.advance(1100)
  for(const field of ['counts','items'])for(const k of Object.keys(s[field]))if(k.startsWith('heroic_'))delete s[field][k]
  const next=round(s)
  assert.equal(next.counts.heroic_hollowdeep,0)
  assert.equal(next.items.heroic_bellvault_ring,0)
  assert.deepEqual(next.hunt,s.hunt)
  assert.equal(next.active,'hollowdeep')
})
test('Heroic execute applies only at half HP or below, before resistance',()=>{
  const f=d.dungeons.heroic_bellvault.foe,stats={health:800,ward:20}
  assert.equal(specialPower(f,{injury:399,wounds:0},stats),136)
  assert.equal(specialPower(f,{injury:400,wounds:0},stats),176)
})
for(const [id,a] of Object.entries(d.dungeons).filter(([,a])=>a.heroic)){
  test(id+' requires Normal, has a separate chest and stronger enemies',()=>{
    const s=seed(),g=build(s)
    g.train('ranger','learn')
    s.xp.wayfinding=routeCurve[50]
    if(a.story)s.quests[a.story]='done'
    for(const key of a.requiresClears.slice(1))s.counts[key]=1
    assert.equal(g.choose(id),false)
    s.counts[a.heroic]=1
    assert.notEqual(g.choose(id),false)
    assert.equal(s.zone,id)
    const normal=d.dungeons[a.heroic]
    assert.ok(a.rooms.every((f,i)=>f.health>normal.rooms[i].health&&f.max>normal.rooms[i].max))
    assert.equal(Object.values(a.foe.loot).reduce((x,y)=>x+y),lootScale)
    assert.ok(Object.keys(a.foe.loot).every(k=>d.items[k]&&!normal.foe.loot[k]))
    assert.ok(d.achievements[id].title&&d.achievements[id+'_ten'].title)
  })
}
test('Heroic loot, marks, title, RNG and room state match live and away',()=>{
  const s=seed(),g=build(s)
  g.train('ranger','learn')
  s.xp.adventuring=combatCurve[60]
  s.xp.wayfinding=routeCurve[40]
  s.counts.hollowdeep=1
  s.items.ration=500
  // Use the starting bow so the stronger boss dies within the three-minute test.
  assert.equal(s.equipped.ranged,'bow')
  g.choose('heroic_hollowdeep')
  const offline=round(s)
  catchUp(offline,180000,build(offline).advance)
  for(let t=0;t<180000&&s.running;t+=100)g.advance(100)
  s.savedAt=180000
  assert.deepEqual(offline,s)
  const n=s.counts.heroic_hollowdeep
  assert.ok(n>0&&s.honours.heroic_hollowdeep)
  assert.equal(dungeonMarks(s,'hollowdeep'),1+2*n)
  assert.equal(Object.keys(d.dungeons.heroic_hollowdeep.foe.loot).reduce((sum,k)=>sum+s.items[k],0),n)
  s.spentMarks.hollowdeep=2*n
  assert.equal(dungeonMarks(round(s),'hollowdeep'),1)
})

import { forecast } from '../dist/js/systems/forecast.js'
import { victoryHealing } from '../dist/js/core/formulas.js'
test('forecast trials use actual combat and leave all save data and queue intact',()=>{
  const s=seed(),g=build(s)
  g.train('ranger','learn')
  g.choose('vale')
  g.advance(1200)
  const before=structuredClone(s)
  const result=forecast(s,d,'vale')
  assert.deepEqual(s,before)
  assert.equal(result.length,3)
  s.roll=1947
  s.lootRoll=1947
  g.advance(3600000)
  assert.equal(result[0].count,s.counts.vale-before.counts.vale)
  assert.equal(result[0].xp,s.xp.adventuring-before.xp.adventuring)
  assert.equal(forecast(s,d,'heroic_bellvault'),null)
  assert.equal(victoryHealing(1000,.02),116)
})
