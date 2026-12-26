import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve,routeCurve,level,lootScale} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber frontier marches bellvault tactics equipment enchanting cellar heroic achievements patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
const seed=()=>fresh(d,0)
const round=s=>decodeSave(encodeSave(s),d)
import {test} from 'node:test'
import {questAction,claimRegion} from '../dist/js/systems/quests.js'
function finish(s){
 for(const p of d.frontier){
  for(const id of d.campaign[p.key].steps){
   assert.ok(questAction(s,d,id,'accept'))
   const q=d.quests[id]
   s.counts[q.actions[0]]+=q.goal
   assert.ok(questAction(s,d,id,'claim'))
  }
  for(const id of d.zones[p.key].hunts)s.counts[id]+=5
  assert.ok(claimRegion(s,d,p.key))
  assert.equal(claimRegion(s,d,p.key),false)
 }
}
test('Northroad spans 41–60, quest chain and Adventuring gate protect both difficulties',()=>{
 const s=seed(),g=build(s)
 g.train('ranger','learn')
 s.xp.adventuring=combatCurve[40]
 assert.equal(g.choose('iceClaw'),false)
 assert.equal(questAction(s,d,'zenith3','accept'),false)
 s.xp.wayfinding=routeCurve[60]
 assert.equal(g.choose('court'),false)
 const levels=new Set()
 for(const p of d.frontier)for(const id of d.zones[p.key].hunts)levels.add(d.actions[id].foe.level)
 assert.deepEqual([...levels],Array.from({length:20},(_,i)=>41+i))
 s.xp.adventuring=combatCurve[60]
 finish(s)
 s.xp.wayfinding=routeCurve[59]
 assert.equal(g.choose('court'),false)
 s.xp.wayfinding=routeCurve[60]
 assert.equal(g.choose('heroic_court'),false)
 assert.notEqual(g.choose('court'),false)
 assert.ok(round(s).honours.northroad)
 assert.ok(round(s).honours.regent)
})
for(const role of Object.keys(d.classes))test(role+' Court rewards, combat and offline parity',()=>{
 const s=seed()
 build(s).train(role,'learn')
 s.xp.adventuring=combatCurve[60];s.xp.wayfinding=routeCurve[60]
 finish(s)
 s.items.meal_stars=1000;s.food='meal_stars';s.autoEat=70
 const gear={head:'vault_'+role+'_head',chest:'vault_'+role+'_chest',feet:'outfit_rime',legs:'outfit_zenith',hands:'outfit_cinder',shoulders:'outfit_briarwild',back:'heroic_bellvault_back',neck:'lensShard',ring1:'heroic_bellvault_ring',ring2:'ring_zenith',trinket1:'zenithCrown',trinket2:'cinderCrown',[role==='ranger'?'ranged':'main']:'lastRegent'+({ranger:'Bow',arcanist:'Staff',vanguard:'Sword'})[role]}
 Object.assign(s.equipped,gear)
 for(const id of ['court','heroic_court']){
  const g=build(s)
  assert.notEqual(g.choose(id),false)
  const copy=round(s),start=s.savedAt
  catchUp(copy,start+360000,build(copy).advance)
  for(let i=0;i<3600;i++)g.advance(100)
  s.savedAt=start+360000
  assert.ok(s.counts[id]>0)
  assert.equal(s.deaths,0)
  assert.deepEqual(round(s),copy)
  assert.equal(Object.keys(d.actions[id].foe.loot).reduce((sum,k)=>sum+s.items[k],0),s.counts[id])
 }
})
test('a pre-Northroad save retains an active run, titles and gear with new counters at zero',()=>{
 const s=seed(),g=build(s)
 g.train('ranger','learn')
 g.choose('vale')
 g.advance(1300)
 s.honours.crowns=true
 s.titles.ranger='crowns'
 for(const [id,a] of Object.entries(d.actions)){
  if(d.zones[a.zone]?.north||d.zones[a.region]?.north||id.endsWith('court'))delete s.counts[id]
 }
 delete s.items.umbraHeart
 const migrated=round(s)
 assert.deepEqual(migrated.hunt,s.hunt)
 assert.deepEqual(migrated.equipped,s.equipped)
 assert.equal(migrated.titles.ranger,'crowns')
 assert.equal(migrated.counts.court,0)
 assert.equal(migrated.items.umbraHeart,0)
 assert.equal(migrated.counts.lastRegent,0)
})
