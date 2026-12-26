import {fresh,encodeSave,decodeSave} from '../dist/js/core/save.js'
import {createGame} from '../dist/js/core/game.js'
import {createBus} from '../dist/js/core/events.js'
import {combatCurve,routeCurve,level,lootScale} from '../dist/js/core/formulas.js'
import {catchUp} from '../dist/js/systems/offline.js'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
for(const file of 'skills classes items monsters zones actions mining recipes dungeons fishing quests cooking world alchemy jewels timber marches bellvault tactics equipment patches'.split(' '))await import('../dist/data/'+file+'.js')
const d=globalThis.IthraData
const build=s=>createGame(s,d,createBus())
import {attributes,fightStats,classCurve} from '../dist/js/core/formulas.js'
const seeds=[0,17,134,981,2026]
const mean=xs=>Math.round(xs.reduce((a,b)=>a+b)/xs.length*10)/10
const targets=Object.keys(d.actions).filter(k=>{
 const a=d.actions[k]
 return a.foe&&!a.foe.rare&&!a.foe.boss&&!a.rooms
}).sort((a,b)=>d.actions[b].foe.level-d.actions[a].foe.level)
function path(role,seed){
 const s=fresh(d,seed),g=build(s),times={}
 g.train(role,'learn')
 for(let minute=1;minute<=600;minute++){
   if(minute%5===1){
     const rank=level(s.xp.adventuring,false,'adventuring')
     const id=targets.find(k=>d.actions[k].foe.level<=rank)
     if(id!==s.active)assert.notEqual(g.choose(id),false)
     g.manage('outfit','balanced')
   }
   g.advance(60000)
   for(const n of [3,10])if(s.training[role].xp>=classCurve[n])times['class'+n]??=minute
   if(s.xp.adventuring>=combatCurve[20])return {...times,combat20:minute}
   assert.ok(s.running)
 }
 throw Error('Combat 20 timeout')
}
// Fixed common gear, same opponent and supplies. Compare both paths without loot upgrades.
function trial(role,seed,size){
 const s=fresh(d,seed),job=Object.keys(d.classes[role].jobs).find(k=>d.classes[role].jobs[k].targets===size)
 s.xp.adventuring=combatCurve[20]
 s.training[role]={xp:classCurve[20],rank:2,known:[job],selected:job,trial:null,progress:0}
 Object.assign(s,{role,job,size})
 s.items.ration=500
 Object.assign(s.equipped,{neck:'skyward',hands:'reedguard',feet:'roadboots',head:'pithelm'})
 const g=build(s)
 g.choose('shaman')
 const stats=fightStats(d.actions.shaman.foe,s.xp.adventuring,attributes(s.equipped,d,s))
 g.advance(600000)
 return {dps:stats.dps,kills:s.counts.shaman,food:500-s.items.ration,deaths:s.deaths}
}
for(const role of Object.keys(d.classes)){
 for(const [key,fn] of [['minutes',path],['solo',(r,s)=>trial(r,s,1)],['pack',(r,s)=>trial(r,s,3)]]){
   const runs=seeds.map(seed=>fn(role,seed))
   console.log(role,key,Object.fromEntries(Object.keys(runs[0]).map(k=>[k,mean(runs.map(r=>r[k]))])))
 }
}
