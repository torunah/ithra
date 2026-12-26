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
const seed=()=>fresh(d,0)
const round=s=>decodeSave(encodeSave(s),d)
let checks=0
for(const [id,a] of Object.entries(d.actions)){
 if(!a.foe)continue
 const table={...a.foe.loot}
 if(a.foe.plan)table[a.foe.plan.id]=a.foe.plan.weight
 for(const [key,w] of Object.entries(table))assert.ok(d.items[key]&&Number.isInteger(w)&&w>0,id+' '+key)
 const sum=Object.values(table).reduce((n,w)=>n+w,0)
 assert.ok(a.rooms?sum===lootScale:sum<=lootScale,id)
 for(const f of a.rooms||[a.foe])assert.ok(existsSync('dist/art/'+f.art+'.png'),f.name)
 checks++
}
console.log(checks,'loot tables checked')
for(const role of Object.keys(d.classes)){
 const s=seed(),g=build(s)
 g.train(role,'learn')
 g.choose('vale')
 const milestones=[]
 for(let t=100;t<=3600000&&s.running;t+=100){
  g.advance(100)
  const lv=level(s.xp.adventuring,false,'adventuring')
  if([5,10,20,30].includes(lv)&&!milestones.some(x=>x[0]===lv))milestones.push([lv,t/1000])
 }
 console.log(role,'starter wolves, level / seconds',milestones,'kills',s.counts.vale,'deaths',s.deaths)
}
for(const id of ['scout',Object.keys(d.actions).find(k=>d.actions[k].skill==='mining'),Object.keys(d.actions).find(k=>d.actions[k].skill==='fishing'),'vale','hollowdeep','belfry']){
 const s=seed(),g=build(s)
 g.train('ranger','learn')
 if(d.actions[id].rooms){
  s.xp.adventuring=combatCurve[d.actions[id].required]
  s.xp.wayfinding=routeCurve[d.actions[id].required]
  s.items.ration=100
 }
 assert.notEqual(g.choose(id),false)
 const offline=round(s)
 const now=3600000
 catchUp(offline,now,build(offline).advance)
 for(let t=0;t<now&&s.running;t+=100)g.advance(100)
 s.savedAt=now
 console.log(id,s.counts[id],s.deaths,level(s.xp[d.actions[id].skill],false,d.actions[id].skill))
 assert.deepEqual(round(s),s)
 assert.deepEqual(offline,s)
}
// Overnight cap: compare one long absence against twelve hours of fixed ticks.
for(const id of ['copperOre','vale']){
 const s=seed(),g=build(s)
 g.train('ranger','learn')
 g.choose(id)
 const off=round(s),now=24*3600000
 const start=performance.now()
 const report=catchUp(off,now,build(off).advance)
 console.log(id,'12h catch-up ms',Math.round(performance.now()-start),'completions',off.counts[id])
 assert.equal(report.applied,12*3600000)
 for(let t=0;t<report.applied;t+=100)g.advance(100)
 s.savedAt=now
 assert.deepEqual(round(off),s)
}

// Compare sustained starter farming with checking upgrades and zones every 5 minutes.
// Provide rations to isolate combat time from gathering and shopping time.
for(const role of Object.keys(d.classes)){
 const s=seed(),g=build(s),times={}
 s.items.ration=5000
 g.train(role,'learn')
 const hunts=Object.keys(d.actions).filter(k=>{
   const a=d.actions[k]
   return a.foe&&!a.foe.rare&&!a.foe.boss&&!a.rooms
 }).sort((a,b)=>d.actions[b].foe.level-d.actions[a].foe.level)
 for(let minutes=0;minutes<720;minutes+=5){
   const rank=level(s.xp.adventuring,false,'adventuring')
   const next=hunts.find(k=>d.actions[k].foe.level<=rank)
   if(s.active!==next)assert.notEqual(g.choose(next),false)
   g.manage('outfit','balanced')
   g.advance(300000)
   for(const goal of [5,10,15,20,25,30])if(s.xp.adventuring>=combatCurve[goal])times[goal]??=minutes+5
   if(!s.running)break
 }
 console.log(role,'solo with drops, minutes',times,'food',5000-s.items.ration,'deaths',s.deaths)
}
