import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh,restore } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import { attributes,balance,combatCurve,fightStats,level } from '../dist/js/core/formulas.js'
import { isResting,longestRest } from '../dist/js/systems/combat.js'
import { catchUp } from '../dist/js/systems/offline.js'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber frontier marches bellvault tactics equipment enchanting'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData

function hero(role,rank,gear,food=0){
  const s=fresh(d,7),game=createGame(s,d,createBus())
  assert.ok(game.train(role,'learn'))
  s.xp.adventuring=combatCurve[rank]
  for(const id of gear){s.items[id]=1;assert.ok(game.equip(d.items[id].slot,id),id)}
  s.items.ration=food
  return {s,game}
}
const kit=['watchCoat','watchHelm','watchSword']
const FOE='troll'
const night=8*3600000

test('a hero without food rests between fights and lives through the night',()=>{
  const {s,game}=hero('vanguard',20,kit)
  game.choose(FOE)
  let rests=0,was=false
  for(let n=0;n<night/1000;n++){
    game.advance(1000)
    const now=isResting(s.hunt)
    if(now&&!was)rests++
    was=now
    assert.ok(s.hunt.respawn<=balance.respawn+longestRest)
  }
  assert.ok(rests>0)
  assert.equal(s.deaths,0)
  assert.ok(s.counts[FOE]>100)
})

test('resting gives the same result live, in one step and while away',()=>{
  const {s,game}=hero('vanguard',20,kit,3)
  game.choose(FOE)
  const whole=structuredClone(s),away=structuredClone(s)
  createGame(whole,d,createBus()).advance(3600000)
  away.savedAt=0
  catchUp(away,3600000,createGame(away,d,createBus()).advance)
  for(let n=0;n<36000;n++)game.advance(100)
  away.savedAt=s.savedAt
  assert.deepEqual(whole,s)
  assert.deepEqual(away,s)
  assert.equal(s.items.ration,0)
})

test('a save made while resting loads unchanged, and food ends the rest',()=>{
  const {s,game}=hero('vanguard',20,kit)
  game.choose(FOE)
  for(let n=0;n<600000&&!isResting(s.hunt);n++)game.advance(100)
  assert.ok(isResting(s.hunt)&&s.hunt.injury>0)
  assert.deepEqual(restore(JSON.stringify(s),d),s)
  s.items.ration=5
  game.advance(100)
  assert.ok(!isResting(s.hunt))
})

test('Highmere sells a kit every ten levels that stays below boss weapons',()=>{
  const kinds={vanguard:['main','Sword'],ranger:['ranged','Bow'],arcanist:['main','Staff']}
  const tiers=[[20,'watch',30000],[30,'bell',100000,'oarEater'],[40,'snow',300000,'bellShade'],[50,'hearth',600000,'orchardKing']]
  const stock=d.city.vendors.forge.stock
  for(const [role,[slot,kind]] of Object.entries(kinds)){
    let last=0
    for(const [rank,key,price,boss] of tiers){
      const {s,game}=hero(role,rank,[key+'Coat',key+'Helm'])
      assert.equal(level(s.xp.adventuring,false,'adventuring'),rank)
      assert.equal(stock[key+kind],price)
      assert.equal(d.items[key+kind].requiredCombat,rank)
      const dps=id=>{
        s.items[id]=1
        assert.ok(game.equip(slot,id),id)
        return fightStats(d.actions.troll.foe,s.xp.adventuring,attributes(s.equipped,d,s)).dps
      }
      const bought=dps(key+kind)
      assert.ok(bought>last)
      if(boss)assert.ok(dps(boss+kind)>bought)
      last=bought
    }
  }
})
