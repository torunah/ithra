import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
for(const [,file] of readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').matchAll(/src="(data\/[^"?]+)/g))await import('../dist/'+file)
const d=globalThis.IthraData
const { fresh,restore }=await import('../dist/js/core/save.js')
const { skillCurve,shellHit,venomTick,fightStats,attributes,thiefBonus,rewards }=await import('../dist/js/core/formulas.js')
const { createGame }=await import('../dist/js/core/game.js')
const { createBus }=await import('../dist/js/core/events.js')

const idOf=m=>d.monsters[m].huntId||m
function hero(role,id,size=1){
  const s=fresh(d,0),g=createGame(s,d,createBus())
  g.train(role,'learn')
  s.xp.adventuring=skillCurve('adventuring')[Math.max(3,d.actions[id].foe.level)]
  s.copper=5000;s.size=size
  assert.notEqual(g.choose(id),false)
  return {s,g}
}
const loose=s=>JSON.parse(JSON.stringify({...s,savedAt:0}))

test('only normal enemies have a type, and each has exactly one',()=>{
  const all=Object.values(d.monsterTypes).flatMap(t=>t.ids)
  assert.equal(all.length,25);assert.equal(new Set(all).size,25)
  for(const m of all){const f=d.monsters[m];assert.ok(!f.boss&&!f.elite&&!f.move);assert.equal(d.actions[idOf(m)].foe.type.key,f.type.key)}
  for(const a of Object.values(d.actions))for(const f of a.rooms||[])assert.equal(f.type,undefined)
})
test('small steps, saves and one long batch give the same fights',()=>{
  for(const [m,role,size] of [['wolf','ranger',3],['scorpion','arcanist',1],['bandit','vanguard',3],['drake','arcanist',3],['knight','ranger',3],['witch','vanguard',1]]){
    const id=idOf(m),live=hero(role,id,size),bulk=hero(role,id,size)
    for(const x of [live,bulk]){x.s.items.ration=400;x.s.autoEat=70}
    for(let i=0;i<6000;i++)live.g.advance(100)
    bulk.g.advance(600000)
    assert.deepEqual(loose(live.s),loose(bulk.s),m)
    // Saving and loading in the middle changes nothing.
    const half=hero(role,id,size);half.s.items.ration=400;half.s.autoEat=70
    half.g.advance(123400)
    const back=restore(JSON.stringify(half.s),d)
    assert.deepEqual(back.hunt,half.s.hunt,m)
    // Loading may add earned honours, so the fight itself is compared.
    createGame(back,d,createBus()).advance(476600)
    if(back.running&&half.s.running)assert.deepEqual([back.hunt,back.copper,back.counts[id]],[bulk.s.hunt,bulk.s.copper,bulk.s.counts[id]],m)
  }
})
test('bleeding and poison hurt over time and follow the hero to the next enemy',()=>{
  for(const [m,key] of [['fox','bleed'],['scorpion','venom']]){
    const {s,g}=hero('ranger',idOf(m))
    s.items.ration=500;s.autoEat=70
    let most=0,between=0,carried=0,left=0
    for(let i=0;i<9000;i++){
      const waiting=s.hunt.respawn,ache=s.hunt.ache
      g.advance(100)
      most=Math.max(most,s.hunt[key])
      if(s.hunt.respawn&&s.hunt[key])between++
      if(waiting&&!s.hunt.respawn&&s.hunt[key])carried++
      if(waiting&&s.hunt.ache>ache)left++
    }
    assert.ok(most>0&&between&&carried&&left,m)
    assert.ok(s.hunt.ache<s.hunt.taken*.5)
    if(key==='venom')assert.ok(most<=5)
  }
})
test('wounds wear off, and between enemies they leave the last point of health',()=>{
  for(const [m,key,amount] of [['fox','bleed',4000],['scorpion','venom',5]]){
    const {s,g}=hero('ranger',idOf(m)),h=s.hunt,foe=d.actions[s.active].foe
    s.autoEat=0;h.wounds=foe.health;h.respawn=800;h[key]=amount
    const health=fightStats(foe,s.xp.adventuring,attributes(s.equipped,d,s)).health
    h.injury=health-1
    for(let i=0;i<7;i++){g.advance(100);assert.ok(!s.defeat&&s.hunt.injury<health)}
  }
  // Five doses are gone after ten seconds.
  const {s,g}=hero('vanguard',idOf('scorpion'));s.hunt.venom=5;s.hunt.wounds=d.actions[s.active].foe.health;s.hunt.respawn=30000;s.hunt.injury=100
  g.advance(10000);assert.equal(s.hunt.venom,0)
})
test('nature resistance weakens poison and shadow resistance weakens the drain',()=>{
  const foe=d.actions[idOf('witch')].foe,stats={enemyMin:100,enemyMax:100,reduction:0,ward:0}
  assert.equal(venomTick(foe,stats,5),60)
  assert.equal(venomTick(foe,{...stats,ward:40},5),36)
  assert.equal(venomTick(foe,stats,0),0)
  const gear={weapon:{min:1,max:2,swing:2000},stamina:0,armour:0,wards:{Nature:12,Shadow:24}}
  assert.equal(fightStats(foe,0,gear).ward,12)
  assert.equal(fightStats(d.actions[idOf('knight')].foe,0,gear).ward,24)
  assert.equal(fightStats(d.actions.vale.foe,0,gear).ward,0)
})
test('a raised shell softens one weapon hit and penetration helps',()=>{
  const foe={health:400,type:{shell:30}}
  assert.equal(shellHit(foe,{penetration:0},50),35)
  assert.equal(shellHit(foe,{penetration:.5},50),43)
  assert.equal(shellHit(foe,{penetration:0},1),1)
  // Each creature of a pack keeps its own shell until it is struck or falls.
  const {s,g}=hero('vanguard',idOf('drake'),3);s.items.ration=500;s.autoEat=70
  let raised=0
  for(let i=0;i<6000;i++){
    g.advance(100)
    const h=s.hunt
    if(h.shell)raised++
    ;[h.wounds,...h.others].forEach((n,k)=>{if(n>=d.actions[s.active].foe.health)assert.equal(h.shell>>k&1,0)})
  }
  assert.ok(raised>0)
})
test('the special is its own attack: it comes by chance and normal attacks add nothing',()=>{
  for(const m of ['bear','scorpion','bandit','knight','reefCrab']){
    const {s,g}=hero('ranger',idOf(m)),type=d.monsters[m].type
    assert.ok(type.move&&type.move!==d.monsters[m].attack)
    s.items.ration=2000;s.autoEat=70
    let normal=0,special=0,last=null
    for(let i=0;i<30000&&s.running;i++){
      const before={...s.hunt}
      g.advance(100)
      const blow=s.hunt.log[0]
      // What the bar promised is what lands.
      if(blow&&blow!==last&&!blow.outgoing)assert.equal(!!blow.trick,before.plan===1)
      if(!blow||blow===last)continue
      last=blow
      if(blow.outgoing)continue
      if(blow.trick)special++
      else{
        normal++
        assert.ok(s.hunt.bleed<=before.bleed&&s.hunt.venom<=before.venom&&s.hunt.purse<=before.purse&&s.hunt.shell<=before.shell,m)
      }
    }
    const share=special/(special+normal)
    assert.ok(normal+special>200&&share>.15&&share<.35,m+' '+share+' of '+(normal+special))
  }
})
test('a thief returns every coin when it falls or you leave, and keeps them if you lose',()=>{
  const id='bandit',run=()=>{const x=hero('ranger',id);x.s.hunt.injury=0;for(let i=0;i<900&&!x.s.hunt.purse;i++)x.g.advance(100);assert.ok(x.s.hunt.purse>0);return x}
  const {s,g}=run(),kills=s.counts[id],total=s.copper+s.hunt.purse
  while(s.counts[id]===kills&&!s.defeat)g.advance(100)
  assert.equal(s.hunt.purse,0)
  const each=rewards(d.actions[id]).copper+thiefBonus(d.actions[id],1)
  assert.equal(each,Math.round(24*1)+4)
  assert.equal(s.copper,total+each*(s.counts[id]-kills))
  const left=run(),held=left.s.copper+left.s.hunt.purse
  left.g.choose('vale');assert.equal(left.s.copper,held)
  const lost=run(),wallet=lost.s.copper
  lost.s.hunt.injury=1e6
  lost.s.hunt.enemyClock=d.actions[id].foe.swing-100;lost.s.elapsed=0
  lost.g.advance(100)
  assert.ok(lost.s.defeat);assert.ok(lost.s.copper<=wallet);assert.equal(lost.s.hunt.purse,0)
  const poor=hero('ranger',id);poor.s.copper=0
  for(let i=0;i<300&&!poor.s.counts[id];i++){poor.g.advance(100);assert.ok(poor.s.copper>=0)}
})
test('a version 47 save keeps its fight',()=>{
  const {s,g}=hero('vanguard',idOf('drake'));g.advance(3300)
  const old=JSON.parse(JSON.stringify(s));old.version=47;delete old.hunt.shell;delete old.hunt.plan
  for(const e of old.hunt.log)delete e.trick
  const next=restore(JSON.stringify(old),d)
  assert.equal(next.hunt.shell,0);assert.equal(next.hunt.wounds,s.hunt.wounds)
  assert.deepEqual([next.xp,next.copper,next.items],[s.xp,s.copper,s.items])
})
test('a version 46 save keeps its fight and starts without any ailment',()=>{
  const {s,g}=hero('ranger','fox');g.advance(5300)
  const old=JSON.parse(JSON.stringify(s))
  old.version=46;for(const k of ['bleed','venom','ache','purse','shell','plan'])delete old.hunt[k]
  const next=restore(JSON.stringify(old),d)
  assert.equal(next.version,49)
  assert.deepEqual(next.hunt,{...s.hunt,bleed:0,venom:0,ache:0,purse:0,shell:0,plan:null})
  assert.deepEqual([next.xp,next.copper,next.items],[s.xp,s.copper,s.items])
  const bad=JSON.parse(JSON.stringify(s));bad.hunt.venom=3
  assert.throws(()=>restore(JSON.stringify(bad),d))
})
test('debuffs show the seconds left on a bleed and the doses of poison',async()=>{
  const {heroDebuff,foeStatus}=await import('../dist/js/ui/monsterTypes.js')
  const calm={bleed:0,venom:0,shell:0,purse:0,wounds:0,others:[],respawn:0},stats={enemyMin:100,enemyMax:100,reduction:0,ward:0}
  const bear=d.monsters.bear,witch=d.monsters.witch,drake=d.monsters.drake
  assert.equal(heroDebuff(bear,calm,stats),undefined)
  assert.equal(heroDebuff(bear,{...calm,bleed:3},stats).count,'3s')
  assert.match(heroDebuff(bear,{...calm,bleed:10},stats).label,/10 damage left over 6s/)
  assert.match(heroDebuff(witch,{...calm,venom:4},stats).label,/×4 · 48 damage next, one dose wears off every 2s/)
  assert.equal(foeStatus(drake,calm),undefined)
  assert.equal(foeStatus(drake,{...calm,shell:1}).kind,'shell')
  // Only the creature you are striking counts.
  assert.equal(foeStatus(drake,{...calm,wounds:drake.health,others:[0,0],shell:4}),undefined)
  assert.equal(foeStatus(d.monsters.bandit,{...calm,purse:4}).count,4)
})
