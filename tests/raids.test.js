import fs from 'node:fs'
import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve,routeCurve,level,lootScale} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber frontier marches bellvault tactics equipment enchanting cellar heroic achievements warfare raids legacy patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
import {raidCommand,raidGate,raidTeam,advanceRaids,freshRaids,readRaids,raidProgress} from '../dist/js/systems/raids.js'
import {raidsPage} from '../dist/js/ui/raids.js'
import {classCurve} from '../dist/js/core/formulas.js'
const ra=fresh(d,1234),rg=build(ra)
assert.ok(raidsPage(ra,d).includes('Ember Spire'))
assert.ok(raidGate(ra,d))
ra.copper=10000
ra.counts.court=1
for(const role of ['vanguard','ranger','arcanist']){
 assert.ok(raidGate(ra,d))
 assert.ok(rg.train(role,'learn'))
 ra.xp.adventuring=combatCurve[60]
 const job=Object.keys(d.classes[role].jobs)[0]
 Object.assign(ra.training[role],{rank:7,selected:job,xp:classCurve[60],known:[job]})
 ra.job=job
 for(const id of ['court_'+role,...d.gearSets['court_'+role].ids,'umbraHeart','heroic_court_back','heroic_court_ring','heroic_court_trinket']){
   const it=d.items[id]
   if(!it)throw Error(id)
   ra.equipped[it.slot+(['trinket','ring'].includes(it.slot)?'1':'')]=id
   ra.found[id]=true
 }
}
assert.equal(raidGate(ra,d),'')
for(const raid of Object.values(d.raids))for(const boss of raid.bosses)assert.ok(fs.existsSync(new URL('../dist/art/raid-'+boss.art+'.png',import.meta.url)),boss.name)
// Team cards show each hero in their own gear.
const {heroPortrait}=await import('../dist/js/ui/heroArt.js')
{
 const cards=raidsPage({...ra,raids:{...ra.raids,focus:'spire'}},d)
 for(const role of ['vanguard','ranger','arcanist']){
  const worn=role===ra.role?ra.equipped:ra.loadouts[role],look=heroPortrait(d,role,worn)
  assert.ok(cards.includes(look),role)
  assert.notEqual(look,heroPortrait(d,role,{}))
 }
}
const raidClone=x=>decodeSave(encodeSave(x),d)
for(const name of ['spire','flood','veil']){
 const u=raidClone(ra)
 raidCommand(u,d,'select',name)
 raidCommand(u,d,'start')
 raidCommand(u,d,'repeat')
 assert.equal(u.raids.active,name)
 const t=raidTeam(u,d)
 console.log(name,t.map(h=>[h.role,Math.round(h.stats.dps*h.power),h.stats.health]))
 assert.ok(raidsPage(u,d).includes(d.raids[name].name))
 const w=raidClone(u),h=build(w)
 const out=catchUp(u,u.savedAt+240000,build(u).advance)
 for(let tick=0;tick<2400;tick++)h.advance(100)
 console.log(name,out.raid,u.raids.result)
 assert.deepEqual(u.raids,w.raids)
 assert.deepEqual(u.items,w.items)
 assert.deepEqual(u.quality,w.quality)
 assert.deepEqual(u.overflow,w.overflow)
 assert.deepEqual(u.honours,w.honours)
 assert.equal(u.copper,w.copper)
 assert.deepEqual(raidClone(u).raids,u.raids)
 assert.ok(out.raid.count)
 assert.ok(raidProgress(u,d).ratio<=1)
}
{
 const u=raidClone(ra)
 raidCommand(u,d,'select','flood')
 u.raids.clears=4
 u.raids.wins.flood=4
 raidCommand(u,d,'start')
 assert.ok(raidsPage(u,d).includes('Surge · Double rewards'))
 const out=advanceRaids(u,d,60000)
 assert.equal(out.count,1)
 assert.equal(out.copper,d.raids.flood.copper*2)
 assert.equal(out.items.veilDust,2)
 assert.equal(u.raids.active,null)
 assert.equal(u.raids.result,'win')
 assert.ok(u.raids.lastSeconds>0)
 assert.deepEqual(raidClone(u).raids,u.raids)
 raidCommand(u,d,'start')
 assert.ok(!raidsPage(u,d).includes('Surge · Double rewards'))
 raidCommand(u,d,'stop')
 assert.equal(u.raids.active,null)
 assert.equal(u.raids.wins.flood,5)
}
{
 const u=raidClone(ra)
 for(const set of [u.equipped,...Object.values(u.loadouts)])for(const k in set)if(!['ranged','main'].includes(k))set[k]=null
 raidCommand(u,d,'start')
 raidCommand(u,d,'repeat')
 const out=advanceRaids(u,d,600000)
 assert.equal(u.raids.active,null)
 assert.equal(out.losses,1)
 assert.equal(u.raids.result,'loss')
 assert.deepEqual(raidClone(u).raids,u.raids)
 assert.equal(out.count,0)
 assert.equal(out.copper,0)
 assert.throws(()=>readRaids({...u.raids,active:'fake'},d))
 assert.throws(()=>readRaids({...u.raids,clears:10},d))
 assert.deepEqual(readRaids(undefined,d),freshRaids())
}
{
 const u=raidClone(ra)
 raidCommand(u,d,'start')
 u.equipped.main=null
 advanceRaids(u,d,60000)
 assert.equal(u.raids.result,'interrupted')
 assert.equal(u.raids.active,null)
}
console.log('Raid, world events, repeat, surge, loss, gear safety and bulk parity passed')
