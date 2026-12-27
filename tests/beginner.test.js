import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
for(const [,file] of readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').matchAll(/src="(data\/[^"?]+)/g))await import('../dist/'+file)
const d=globalThis.IthraData
const { fresh }=await import('../dist/js/core/save.js')
const { skillCurve }=await import('../dist/js/core/formulas.js')
const { createGame }=await import('../dist/js/core/game.js')
const { createBus }=await import('../dist/js/core/events.js')
const { restore }=await import('../dist/js/core/save.js')
const { stackCount }=await import('../dist/js/systems/bags.js')
const { questAction,questInReach,questStatus }=await import('../dist/js/systems/quests.js')
const { questPanel }=await import('../dist/js/ui/quests.js')
const { firstSteps,nextStep,firstWeapon,firstArmour,waysToEarn }=await import('../dist/js/ui/beginner.js')

test('a new character is offered only quests near their level',()=>{
  const s=fresh(d,0)
  const offered=Object.keys(d.quests).filter(id=>!d.quests[id].local&&questStatus(s,id,d.quests[id]).stage==='offer'&&questInReach(s,d,d.quests[id]))
  assert.deepEqual(offered.sort(),['copper','road'])
  const board=questPanel(s,d)
  assert.match(board,/data-quest="road"/)
  assert.doesNotMatch(board,/data-quest="(shoal1|rime1)"/)
  assert.match(board,/Later quests[\s\S]*Combat 26[\s\S]*Combat 41/)
  s.xp.adventuring=skillCurve('adventuring')[24]
  assert.match(questPanel(s,d),/data-quest="shoal1"/)
  assert.doesNotMatch(questPanel(s,d),/data-quest="rime1"/)
})
test('a quest accepted early stays on the board',()=>{
  const s=fresh(d,0)
  assert.ok(questAction(s,d,'rime1','accept'))
  assert.match(questPanel(s,d),/data-objective="rime1"/)
})
test('first steps follow saved progress without changing it',()=>{
  const s=fresh(d,0),before=JSON.stringify(s),next=()=>nextStep(firstSteps(s,d))?.title
  assert.equal(next(),'Choose your class')
  assert.equal(JSON.stringify(s),before)
  s.role='ranger';assert.match(next(),/gear/)
  s.equipped.ranged='bow';assert.match(next(),/gear/)
  s.equipped.feet='boots';assert.match(next(),/Accept/)
  questAction(s,d,'road','accept');assert.match(next(),/5 wolves/)
  s.counts.vale=5;assert.match(next(),/reward/)
  questAction(s,d,'road','claim');assert.match(next(),/Cook/)
  s.counts.meal_sear=1;assert.match(next(),/Mine/)
  s.counts.copperOre=6;assert.match(next(),/Smelt/)
  s.counts.copperBar=1;assert.match(next(),/Adventuring/)
  s.counts.scout=1;assert.match(next(),/armour/)
  Object.assign(s.equipped,{head:'citycap',hands:'rivets',chest:'chaincoat',off:'watchshield'});assert.match(next(),/better weapon/)
  s.equipped.ranged='thornshot';assert.equal(next(),undefined)
})

const weapons={ranger:['ranged','bow'],vanguard:['main','recruitSword'],arcanist:['main','noviceStaff']}
test('every class is recruited with its starter weapon in hand, once',()=>{
  for(const role of Object.keys(d.classes)){
    const s=fresh(d,0),g=createGame(s,d,createBus())
    s.copper=1e6
    assert.ok(g.train(role,'learn'))
    const [slot,id]=weapons[role]
    assert.equal(s.equipped[slot],id)
    for(const other of Object.keys(d.classes))if(other!==role)assert.ok(g.train(other,'learn'))
    for(const [r,[place,weapon]] of Object.entries(weapons)){
      assert.equal((r===s.role?s.equipped:s.loadouts[r])[place],weapon)
      assert.equal(s.items[weapon],0)
    }
    // Loading may add honours, so compare a reloaded save with itself.
    const next=restore(JSON.stringify(s),d)
    assert.deepEqual([next.items,next.equipped,next.loadouts],[s.items,s.equipped,s.loadouts])
    assert.deepEqual(restore(JSON.stringify(next),d),next)
  }
})
test('v44 heroes receive a missing starter weapon once, even with a full bag',()=>{
  for(const full of [false,true]){
    const s=fresh(d,0),g=createGame(s,d,createBus())
    s.copper=1e6
    g.train('arcanist','learn');g.train('vanguard','learn')
    s.version=44
    s.equipped.main=null;s.loadouts.arcanist.main=null
    for(const id of ['recruitSword','noviceStaff']){delete s.items[id];delete s.found[id]}
    if(full)for(const [id,item] of Object.entries(d.items))if(!item.slot&&!item.bound&&!item.recipe&&s.items[id]===0&&stackCount(s)<s.bagBase)s.items[id]=1
    const next=restore(JSON.stringify(s),d)
    for(const id of ['recruitSword','noviceStaff'])assert.equal((full?next.overflow:next.items)[id],1,id)
    assert.deepEqual(restore(JSON.stringify(next),d),next)
  }
})

test('the guide points each class to a shop weapon once it can pay',()=>{
  for(const role of Object.keys(d.classes)){
    const s=fresh(d,0),g=createGame(s,d,createBus()),next=()=>nextStep(firstSteps(s,d))
    g.train(role,'learn')
    s.equipped.feet='boots';s.items.boots=0;s.quests.road='done'
    // Armour comes first because it costs less.
    for(const id of ['rivets','citycap','watchshield','chaincoat']){
      const piece=firstArmour(s,d)
      assert.equal(piece.id,id)
      s.copper=piece.price-1;assert.match(next().title,/Cook/)
      s.copper=piece.price;assert.match(next().title,/armour/)
      s.xp.adventuring=skillCurve('adventuring')[5]
      assert.ok(g.trade('forge',id,'buy',1));assert.match(next().go,/equipment/)
      assert.ok(g.equip(d.items[id].slot,id))
    }
    assert.equal(firstArmour(s,d),undefined)
    const offer=firstWeapon(s,d)
    assert.equal(d.items[offer.id].weaponRole,role)
    s.copper=offer.price-1;assert.match(next().title,/Cook/)
    s.copper=offer.price;assert.match(next().title,/better weapon/);assert.match(next().go,/forge/)
    assert.ok(g.trade('forge',offer.id,'buy',1))
    assert.match(next().text,/in your bag/);assert.match(next().go,/equipment/)
    assert.ok(g.equip(d.items[offer.id].slot,offer.id))
    assert.match(next().title,/Cook/)
  }
})

test('early class weapons drop more often and leave room for no drop',()=>{
  for(const [key,weight] of [['bear',12000],['drake',12000],['kobold',12000],['shaman',6000],['witch',3000],['lich',3000]]){
    const loot=Object.entries(d.actions[key].foe.loot),weapons=loot.filter(([id])=>d.items[id].hunt===key&&d.items[id].weapon)
    assert.equal(weapons.length,3)
    // They stay last, so every other item keeps its exact roll.
    assert.deepEqual(loot.slice(-3),weapons)
    for(const [,n] of weapons)assert.equal(n,weight)
  }
})

test('a shop step the hero cannot pay for says how to earn the rest',()=>{
  const s=fresh(d,0),g=createGame(s,d,createBus()),step=()=>firstSteps(s,d)[5]
  const words=way=>[way.label,way.go]
  g.train('ranger','learn')
  s.quests.road='done';s.items.boots=0;s.equipped.feet='boots';s.equipped.hands='rivets';s.copper=25
  const before=JSON.stringify(s)
  assert.match(step().text,/Watchman’s Cap|Watchman's Cap/);assert.match(step().text,/more: accept A Bell for the Forge \(pays/)
  assert.match(step().text,/or hunt about 12 boars/)
  assert.deepEqual(words(step()),['Open quests','data-page="city" data-stall="quests"'])
  assert.deepEqual(words(step().also),['Go hunting','data-hunts-key="reach"'])
  assert.equal(JSON.stringify(s),before)
  // An accepted quest is named with its progress, then its reward.
  questAction(s,d,'copper','accept');s.counts.copperOre+=2
  assert.match(step().text,/finish A Bell for the Forge · 2 \/ 6 \(pays/);assert.equal(step().go,'data-objective="copper"')
  s.counts.copperOre+=4;assert.equal(step().label,'Claim reward')
  questAction(s,d,'copper','claim')
  // Spare gear is offered only when it covers the rest.
  for(const id of ['vest','bow'])if(s.items[id])g.equip(d.items[id].slot,id)
  const [id]=Object.entries(d.items).find(([,item])=>item.slot==='feet'&&item.rarity===1&&!item.starter&&!item.bound)
  s.locked=[];s.items[id]=20;s.equipped.feet=id
  assert.match(waysToEarn(s,d,100)[0].go,/bulk/)
  assert.ok(!waysToEarn(s,d,1e6)[0].go.includes('bulk'))
  s.locked=[id];assert.ok(!waysToEarn(s,d,100)[0].go.includes('bulk'))
  // With the coins in hand it is an ordinary shop step again.
  s.copper=160;assert.match(step().text,/^Buy /);assert.match(step().go,/forge/);assert.ok(!step().later&&!step().also)
})
test('suggested hunts never pass the hero’s level or name a boss',()=>{
  const s=fresh(d,0);s.role='ranger'
  for(let n=1;n<=60;n++){
    s.xp.adventuring=skillCurve('adventuring')[n]
    const way=waysToEarn(s,d,5000).find(x=>x.label==='Go hunting')
    const foe=Object.values(d.monsters).find(m=>way.text.includes(m.plural+' ('))
    assert.ok(foe.level<=n&&!foe.boss&&!foe.elite,String(n))
  }
})
