import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve,lootScale,dungeonMarks} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import {dungeonCards} from '../dist/js/ui/dungeons.js'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber frontier marches bellvault tactics equipment enchanting cellar heroic achievements warfare raids legacy patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
const round=s=>decodeSave(encodeSave(s),d)
function hero(role,rank){
  const s=fresh(d,0),g=build(s)
  g.train(role,'learn')
  s.xp.adventuring=combatCurve[rank]
  // The story is a chain, so a valid save holds every earlier chapter.
  for(let id='briarwild3';id;id=d.quests[id].requires?.[0]){
    s.quests[id]='done'
    s.counts[d.quests[id].actions[0]]+=d.quests[id].goal
  }
  s.items.meal_frost=5000
  s.food='meal_frost'
  for(const id of d.gearSets['cellar_'+role].ids)s.items[id]=1
  s.items['cellar_'+role]=1
  return {s,g}
}
test('the cellar opens at Combat 50 after the Briarwild story and sits between its neighbours',()=>{
  const {s,g}=hero('ranger',49)
  assert.equal(g.choose('cellar'),false)
  s.xp.adventuring=combatCurve[50]
  assert.equal(g.choose('heroic_cellar'),false)
  const story=s.quests.briarwild3
  delete s.quests.briarwild3
  assert.equal(g.choose('cellar'),false)
  s.quests.briarwild3=story
  assert.notEqual(g.choose('cellar'),false)
  // Loading grants earned honours, so compare the reloaded save with itself.
  const loaded=round(s)
  assert.equal(loaded.active,'cellar')
  assert.deepEqual(loaded.hunt,s.hunt)
  assert.deepEqual(round(loaded),loaded)
  const a=d.dungeons.cellar,total=id=>d.dungeons[id].rooms.reduce((n,f)=>n+f.health,0)
  assert.equal(a.rooms.length,6)
  assert.ok(total('bellvault')<total('cellar')&&total('cellar')<total('court'))
  for(const f of a.rooms)assert.ok(existsSync('dist/art/'+f.art+'.png'),f.name)
  assert.ok(existsSync('dist/art/'+a.art+'.png'))
  assert.equal(Object.values(a.foe.loot).reduce((x,y)=>x+y),lootScale)
  for(const role of Object.keys(d.classes))for(const piece of ['head','chest','hands','feet']){
    const power=set=>Object.values(d.items[set+role+'_'+piece].stats).reduce((x,y)=>x+y)
    assert.ok(power('vault_')<power('cellar_')&&power('cellar_')<power('court_'),role+piece)
  }
})
for(const role of Object.keys(d.classes))test(role+' cellar rewards and combat match live and away',()=>{
  const {s,g}=hero(role,55)
  g.manage('outfit','balanced')
  g.choose('cellar')
  const away=round(s),start=s.copper
  catchUp(away,1500000,build(away).advance)
  for(let t=0;t<1500000&&s.running;t+=100)g.advance(100)
  s.savedAt=1500000
  assert.deepEqual(away,s)
  const n=s.counts.cellar
  assert.ok(n>2,role+' cleared '+n)
  assert.ok(s.copper-start>=n*5600)
  assert.equal(dungeonMarks(s,'cellar'),n)
  assert.ok(s.honours.clear_cellar)
  assert.deepEqual(round(s),s)
})
test('a save from before the cellar opens with empty records, and 40 marks buy a set piece',()=>{
  const {s,g}=hero('arcanist',50)
  const old=structuredClone(s)
  for(const field of ['counts','items'])for(const id of Object.keys(old[field]))if(/cellar|firstSeed/.test(id))delete old[field][id]
  const next=round(old)
  assert.equal(next.counts.cellar,0)
  assert.equal(next.items.firstSeed,0)
  const id='cellar_arcanist_head'
  s.items[id]=0
  s.counts.cellar=39
  assert.equal(g.manage('redeem',id),false)
  s.counts.cellar=40
  assert.ok(g.manage('redeem',id))
  assert.equal(s.items[id],1)
  assert.equal(dungeonMarks(s,'cellar'),0)
  const loaded=round(s)
  assert.equal(loaded.items[id],1)
  assert.deepEqual(loaded.spentMarks,s.spentMarks)
  assert.match(dungeonCards(s,d),/The Amber Cellar[\s\S]*Treacle 1 in 200/)
})
