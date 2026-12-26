import { test } from 'node:test'
import assert from 'node:assert/strict'
import '../dist/data/skills.js'
import '../dist/data/classes.js'
import '../dist/data/items.js'
import '../dist/data/monsters.js'
import '../dist/data/zones.js'
import '../dist/data/actions.js'
import '../dist/data/mining.js'
import '../dist/data/recipes.js'
import '../dist/data/dungeons.js'
import '../dist/data/fishing.js'
import '../dist/data/quests.js'
import '../dist/data/cooking.js'
import '../dist/data/world.js'
import '../dist/data/alchemy.js'
import '../dist/data/jewels.js'
import '../dist/data/timber.js'
import '../dist/data/marches.js'
import '../dist/data/bellvault.js'
import '../dist/data/tactics.js'
import '../dist/data/equipment.js'
import '../dist/data/enchanting.js'
import { fresh,restore } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import {earlierCurves, longRoadCurves, skillCurve, attributes, curve, combatCurve, workPeriod, xpProgress} from '../dist/js/core/formulas.js'
import { planBatch } from '../dist/js/systems/organizer.js'
import { salvageOffer } from '../dist/js/systems/enchanting.js'
import { catchUp } from '../dist/js/systems/offline.js'

const d=globalThis.IthraData
const game=s=>createGame(s,d,createBus())
const load=s=>restore(JSON.stringify(s),d)
test('v37 and a full queued inscription agree live and offline',()=>{
  const s=fresh(d,0)
  delete s.bindings
  delete s.xp.enchanting
  for(const key of Object.keys(d.actions))if(d.actions[key].skill==='enchanting'){
    delete s.counts[key]
    delete s.items[key]
  }
  s.version=37
  const next=load(s)
  assert.equal(next.xp.enchanting,0)
  const plan=planBatch(next,d,'sigil_edge1',2)
  assert.deepEqual(plan.steps,[{id:'veilDust',left:10},{id:'sigil_edge1',left:2}])
  next.queue=plan.steps
  const g=game(next)
  g.runQueue()
  const offline=load(next)
  for(let i=0;i<500;i++)g.advance(100)
  next.savedAt=50000
  catchUp(offline,50000,game(offline).advance)
  assert.deepEqual(offline,next)
  assert.equal(next.items.sigil_edge1,2)
  assert.equal(next.items.veilDust,0)
  assert.ok(next.xp.enchanting>0)
})
test('runes bind once per hero and activate with equipment',()=>{
  const s=fresh(d),g=game(s)
  g.train('ranger','learn')
  g.equip('ranged','bow')
  const stats=()=>attributes(s.equipped,d,s)
  const base=stats().agility
  s.items.sigil_edge1=2
  assert.ok(g.manage('bind','sigil_edge1','ranger'))
  assert.equal(stats().agility,base+1)
  assert.equal(g.manage('bind','sigil_edge1','ranger'),false)
  assert.equal(s.items.sigil_edge1,1)
  g.equip('ranged',null)
  assert.equal(stats().agility,attributes(s.equipped,d,{...s,bindings:{}}).agility)
  g.equip('ranged','bow')
  s.items.sigil_edge2=1
  assert.equal(g.manage('bind','sigil_edge2','ranger'),false)
  s.xp.enchanting=skillCurve('enchanting')[18]
  assert.ok(g.manage('bind','sigil_edge2','ranger'))
  assert.equal(stats().agility,base+3)
  s.copper=100000
  g.train('arcanist','learn')
  assert.deepEqual(load(s).bindings,{ranger:{ranged:'sigil_edge2'}})
  g.train('ranger','use')
  assert.equal(stats().agility,base+3)
  s.bindings.ranger.chest='sigil_edge2'
  assert.throws(()=>load(s))
})
test('disenchant protects locks, stale confirmations, legendaries and the best copy',()=>{
  const s=fresh(d),g=game(s),id='warpauldrons'
  s.items[id]=2
  s.quality.bag[id]={25:1,87:1}
  const offer=salvageOffer(s,d,id)
  s.locked.push(id)
  assert.equal(g.manage('disenchant',id,offer),false)
  s.locked=[]
  assert.ok(g.manage('disenchant',id,offer))
  assert.equal(g.manage('disenchant',id,offer),false)
  assert.deepEqual(load(s).quality.bag[id],{87:1})
  assert.equal(s.items.nightCore,2)
  s.items.vault_ranger=1
  assert.equal(salvageOffer(s,d,'vault_ranger'),null)
  assert.equal(salvageOffer(s,d,'bow'),null)
})
test('all recipes can be queued from the well, tools and mastery agree in bulk',()=>{
  const s=fresh(d,0)
  s.xp.enchanting=skillCurve('enchanting')[60]
  s.tools.enchanting=4
  for(const id of Object.keys(d.enchanting.runes)){
    const plan=planBatch(s,d,id,1)
    assert.deepEqual(plan.missing,{})
    assert.equal(plan.steps[0].id,'veilDust')
    const one=load(s)
    one.queue=plan.steps
    const g=game(one)
    assert.ok(g.runQueue())
    g.advance(3600000)
    assert.ok(one.items[id],id)
  }
  const g=game(s)
  g.choose('veilDust')
  const b=load(s)
  const ms=workPeriod(d.actions.veilDust,s,d)*150
  for(let i=0;i<ms;i+=100)g.advance(100)
  game(b).advance(ms)
  assert.deepEqual(b,s)
  assert.ok(s.items.veilDust>150)
})
test('advanced runes affect combat and reloading preserves class-specific stats',()=>{
  for(const [role,id,stat] of [['vanguard','oathsteel','strength'],['arcanist','spellstaff','spellPower']]){
    const s=fresh(d),g=game(s)
    g.train(role,'learn')
    s.xp.enchanting=skillCurve('enchanting')[60]
    s.xp.adventuring=combatCurve[50]
    Object.assign(s.equipped,{main:id,chest:'plate',head:'pithelm',hands:'vault_'+role+'_hands',feet:'vault_'+role+'_feet'})
    const before=attributes(s.equipped,d,s)
    for(const k of ['edge','guard','eye','star','ward']){
      const key='sigil_'+k+'3'
      s.items[key]=1
      assert.ok(g.manage('bind',key,role))
    }
    const restored=load(s),after=attributes(restored.equipped,d,restored)
    assert.equal(after[stat],before[stat]+5)
    assert.equal(after.armour,before.armour+45)
    assert.ok(after.guard>(before.guard||0))
    assert.ok(after.precision>before.precision)
    assert.ok(after.criticalBonus>(before.criticalBonus||0))
  }
})

test('v41 professions keep every level and progress on the longer curves',()=>{
  const trades=Object.keys(d.skills).filter(k=>k!=='adventuring'&&k!=='wayfinding')
  assert.equal(trades.length,10)
  const state=fresh(d,1)
  state.version=41
  for(let rank=1;rank<=60;rank++)for(const part of rank===60?[0]:[0,.5,.999]){
    const old=curve[rank]+Math.floor(part*((curve[rank+1]||0)-curve[rank]))
    for(const key of trades)state.xp[key]=old
    const next=load(state)
    assert.equal(next.version,45)
    for(const key of trades){
      const now=xpProgress(next.xp[key],false,key)
      assert.equal(now.rank,rank,key)
      if(rank<60)assert.ok(Math.abs(now.ratio-xpProgress(old).ratio)<.02,key+rank)
      else assert.equal(next.xp[key],skillCurve(key)[60])
    }
    assert.deepEqual(load(next),next)
  }
  state.xp.mining=curve[60]+1
  assert.throws(()=>load(state))
})

test('gathering to 60 is a long road with a quick start',()=>{
  for(const key of ['mining','fishing','woodcutting','herbalism']){
    const steps=skillCurve(key)
    for(let n=3;n<=60;n++)assert.ok(steps[n]>steps[n-1],key+n)
    let hours=0,ten=0
    for(let n=1;n<60;n++){
      const best=Math.max(...Object.values(d.actions).filter(a=>a.skill===key&&a.level<=n).map(a=>a.xp/a.durationMs))
      hours+=(steps[n+1]-steps[n])/best/3600000
      if(n===9)ten=hours
    }
    assert.ok(hours>100&&hours<200,key+' '+hours)
    assert.ok(ten<.25,key+' '+ten)
  }
})

test('v42 saves keep every level and progress for all skills and resting heroes',()=>{
  const base=fresh(d,1),g=game(base)
  base.copper=1e6
  g.train('ranger','learn')
  g.train('arcanist','learn')
  const resting=Object.keys(base.reserves)[0],keys=Object.keys(d.skills)
  assert.ok(resting)
  assert.equal(keys.length,12)
  for(let rank=1;rank<=60;rank++)for(const part of rank===60?[0]:[0,.5,.999]){
    const state=structuredClone(base)
    state.version=42
    const at=c=>c[rank]+Math.floor(part*(c[rank+1]-c[rank]))
    for(const key of keys)state.xp[key]=at(earlierCurves[key])
    state.reserves[resting].xp=at(earlierCurves.adventuring)
    const next=load(state)
    assert.equal(next.version,45)
    for(const [xp,key] of [...keys.map(k=>[next.xp[k],k]),[next.reserves[resting].xp,'adventuring']]){
      const now=xpProgress(xp,false,key)
      assert.equal(now.rank,rank,key)
      if(rank<60)assert.ok(Math.abs(now.ratio-part)<.02,key+rank)
      else assert.equal(xp,skillCurve(key)[60])
    }
    assert.deepEqual(load(next),next)
  }
  const over=structuredClone(base)
  over.version=42
  over.xp.mining=earlierCurves.mining[60]+1
  assert.throws(()=>load(over))
})

test('v43 saves keep every level and progress for skills, resting heroes and class training',()=>{
  const base=fresh(d,1),g=game(base)
  base.copper=1e6
  g.train('ranger','learn')
  g.train('arcanist','learn')
  const resting=Object.keys(base.reserves)[0],keys=Object.keys(d.skills)
  for(let rank=1;rank<=60;rank++)for(const part of rank===60?[0]:[0,.5,.999]){
    const state=structuredClone(base)
    state.version=43
    const at=c=>c[rank]+Math.floor(part*(c[rank+1]-c[rank]))
    for(const key of keys)state.xp[key]=at(longRoadCurves[key])
    state.reserves[resting].xp=at(longRoadCurves.adventuring)
    for(const record of Object.values(state.training))record.xp=at(longRoadCurves.class)
    const next=load(state)
    for(const [xp,key] of [...keys.map(k=>[next.xp[k],k]),[next.reserves[resting].xp,'adventuring'],...Object.values(next.training).map(r=>[r.xp,'class'])]){
      const now=xpProgress(xp,false,key)
      assert.equal(now.rank,rank,key)
      if(rank<60)assert.ok(Math.abs(now.ratio-part)<.02,key+rank)
      if(rank>=40)assert.equal(xp,at(longRoadCurves[key]),key+rank)
    }
    assert.deepEqual(load(next),next)
  }
})
test('each ten levels take longer than the ten before',()=>{
  for(const key of [...Object.keys(d.skills),'class']){
    const steps=skillCurve(key)
    for(let n=20;n<=60;n+=10)assert.ok(steps[n]-steps[n-10]>1.5*(steps[n-10]-steps[Math.max(1,n-20)]),key+n)
    for(let n=2;n<40;n++)assert.ok(steps[n]<longRoadCurves[key][n],key+n)
  }
})
