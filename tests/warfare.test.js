import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve,routeCurve,level,xpProgress,combatGain,classCurve,attributes,fightStats,combatPhase,rollHit,technique,masteryGoal} from '../dist/js/core/formulas.js'
import {redeemGear,bestOutfit} from '../dist/js/systems/equipment.js'
import {forecast} from '../dist/js/systems/forecast.js'
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
for(const [,file] of html.matchAll(/src="(data\/[^?"]+\.js)/g))await import('../dist/'+file)
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
function veteran(role,kind){
  const s=fresh(d,12345)
  build(s).train(role,'learn')
  s.xp.adventuring=combatCurve[60]
  s.xp.wayfinding=routeCurve[60]
  s.counts.court=180
  for(const p of d.frontier)for(const id of d.campaign[p.key].steps)s.quests[id]='done'
  const set=d.gearSets[kind+'_'+role]
  s.job=set.resonance.job
  s.size=d.classes[role].jobs[s.job].targets
  Object.assign(s.training[role],{xp:classCurve[60],rank:d.training.lessons.length,known:[s.job],selected:s.job})
  s.mastery[s.job]=masteryGoal(100)
  for(const id of set.ids){
    assert.ok(redeemGear(s,d,id))
    assert.ok(build(s).equip(d.items[id].slot,id))
  }
  for(const id of ['court_'+role,'umbraHeart','pyreguard','heroic_court_ring']){
    const slot=d.items[id].slot
    s.equipped[slot==='ring'?'ring1':slot]=id
    s.found[id]=true
  }
  s.items.meal_stars=1000
  s.food='meal_stars'
  s.autoEat=70
  return s
}
test('world caps preserve historic XP and no new overflow XP is paid',()=>{
  const s=veteran('vanguard','court')
  for(const [id,c] of [['adventuring',combatCurve],['wayfinding',routeCurve]]){
    assert.equal(level(c[60]-1,false,id),59)
    for(const enabled of [false,true])assert.deepEqual(xpProgress(c[120],enabled,id),{rank:60,goal:null,ratio:1})
    s.xp[id]=c[120]
  }
  assert.equal(combatGain(d.actions.court,combatCurve[60]-1,12),1)
  assert.equal(combatGain(d.actions.court,s.xp.adventuring),0)
  assert.deepEqual(decodeSave(encodeSave(s),d).xp,s.xp)
})
test('boss phases and hit outcomes use deterministic rolls and a shield',()=>{
  const s=veteran('vanguard','court'),foe=d.dungeons.heroic_court.foe
  const stats=fightStats(foe,s.xp.adventuring,attributes(s.equipped,d,s))
  assert.equal(combatPhase(foe,0).power,1)
  assert.equal(combatPhase(foe,Math.ceil(foe.health/2)).power,1.15)
  assert.equal(combatPhase(foe,Math.ceil(foe.health*.75)).power,1.35)
  assert.equal(combatPhase(d.actions.vale.foe,0),null)
  assert.ok(stats.ward>0&&stats.penetration>0&&stats.bypass>0)
  const kinds=new Set(Array.from({length:3000},()=>rollHit(s,stats,false).kind))
  assert.deepEqual(kinds,new Set(['Hit','Critical','Parry','Block','Dodge','Miss']))
})
for(const role of Object.keys(d.classes))for(const kind of ['court','sunrise']){
  test(role+' '+kind+' regalia: thresholds, legal equips, live versus bulk and save parity',()=>{
    const s=veteran(role,kind)
    const set=d.gearSets[kind+'_'+role],gear=attributes(s.equipped,d,s)
    assert.equal(set.ids.length,6)
    assert.equal(gear.job.damage,technique(d,s).damage+set.resonance.damage)
    assert.equal(attributes({...s.equipped,legs:null},d,s).resonance,undefined)
    assert.equal(attributes(s.equipped,d,{...s,job:null}).resonance,undefined)
    assert.equal(s.spentMarks.court,set.ids.reduce((n,id)=>n+d.items[id].cost,0))
    assert.ok(bestOutfit(s,d,'balanced').chest)
    const previous=structuredClone(s)
    const attempts=forecast(s,d,'heroic_court')
    assert.deepEqual(s,previous)
    assert.ok(attempts.every(r=>r.dealt>0&&r.taken>0))
    const live=build(s)
    assert.notEqual(live.choose('heroic_court'),false)
    const other=structuredClone(s)
    build(other).advance(180000)
    for(let i=0;i<1800;i++)live.advance(100)
    for(const key of ['hunt','roll','items','counts','roomKills','deaths','xp','copper','lootRoll'])assert.deepEqual(s[key],other[key],key)
    const restored=decodeSave(encodeSave(s),d)
    assert.deepEqual(restored.hunt,s.hunt)
  })
}
