import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fresh,restore,VERSION } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import { catchUp } from '../dist/js/systems/offline.js'
import { capacity } from '../dist/js/systems/bags.js'
import { redeemGear } from '../dist/js/systems/equipment.js'
import { dungeonCards } from '../dist/js/ui/dungeons.js'
import { milestones } from '../dist/js/systems/achievements.js'
import { questAction,questStatus } from '../dist/js/systems/quests.js'
import { fortNeeds,fortOffer,nextStage,payFort } from '../dist/js/systems/fort.js'
import { openTimber,drawTimber } from '../dist/js/ui/timber.js'
import { fortPage,fortScene } from '../dist/js/ui/fort.js'
import { combatCurve,combatGain,craftLimit,foodHealing,fortPerks,paidCrafts,professionIds,routeCurve,skillCurve } from '../dist/js/core/formulas.js'
for(const [,file] of fs.readFileSync('dist/index.html','utf8').matchAll(/src="(data\/[^"?]+)/g))await import('../dist/'+file)
const d=globalThis.IthraData

function builder(rank=50){
  const s=fresh(d,7),game=createGame(s,d,createBus())
  game.train('vanguard','learn')
  s.xp.adventuring=combatCurve[rank];s.xp.wayfinding=routeCurve[rank]
  for(const id of ['carpentry','smithing','mining'])s.xp[id]=skillCurve(id)[rank]
  s.quests.fort1='done'
  s.copper=20000000
  for(const stage of d.fort.stages)for(const id in stage.materials)s.items[id]=5000
  return {s,game}
}
function raise(s,game,key){
  const next=nextStage(s,d,key)
  assert.ok(payFort(s,d,key,next.rank),key+' '+fortOffer(s,d,key).issue)
  game.choose(next.id)
  game.advance(next.steps*d.fort.stepMs)
}
const reload=s=>restore(JSON.stringify(s),d)

test('a building level costs its price once, takes its time and then stands',()=>{
  const {s,game}=builder(),before=structuredClone(s)
  assert.equal(fortOffer(s,d,'kitchen').issue,'Great hall 1 first')
  assert.equal(game.choose('fort_hall1'),false)
  assert.ok(payFort(s,d,'hall',1))
  assert.equal(payFort(s,d,'hall',1),false)
  assert.equal(before.copper-s.copper,30000)
  assert.equal(before.items.board_pine-s.items.board_pine,60)
  game.choose('fort_hall1')
  game.advance(179*10000)
  assert.equal(s.fort.ranks.hall,undefined)
  assert.ok(s.running)
  game.advance(10000)
  assert.equal(s.fort.ranks.hall,1)
  assert.deepEqual([s.active,s.running,s.fort.paid],[null,false,[]])
  assert.equal(s.xp.carpentry-before.xp.carpentry,180*35)
  assert.equal(s.xp.smithing-before.xp.smithing,180*35)
  assert.equal(fortOffer(s,d,'kitchen').issue,'')
  assert.equal(fortOffer(s,d,'kitchen').rank,1)
  assert.deepEqual(reload(s),s)
})

test('building gives the same result live, in one step, across a reload and while away',()=>{
  const {s,game}=builder()
  payFort(s,d,'hall',1);game.choose('fort_hall1')
  const whole=structuredClone(s),away=structuredClone(s),long=2000000
  createGame(whole,d,createBus()).advance(long)
  away.savedAt=0
  const report=catchUp(away,long,createGame(away,d,createBus()).advance)
  assert.deepEqual(report.log[0].built,{name:'Great hall',rank:1})
  for(let n=0;n<6000;n++)game.advance(100)
  const half=reload(s);assert.deepEqual(half,s)
  const later=createGame(half,d,createBus())
  for(let n=6000;n<long/100;n++)later.advance(100)
  away.savedAt=half.savedAt
  assert.deepEqual(whole,half)
  assert.deepEqual(away,half)
})

test('work can stop for something else and carry on',()=>{
  const {s,game}=builder()
  payFort(s,d,'hall',1);game.choose('fort_hall1');game.advance(500000)
  game.choose('copperOre');game.advance(60000)
  assert.equal(s.counts.fort_hall1,50)
  assert.deepEqual(reload(s),s)
  game.choose('fort_hall1');game.advance(1300000)
  assert.equal(s.fort.ranks.hall,1)
})

test('finished buildings give their bonuses and never break the hall rule',()=>{
  const {s,game}=builder()
  const slots=capacity(s,d),wolf=d.actions.vale
  s.food='meal_ruby';s.items.meal_ruby=1
  const meal=foodHealing(s,d,1000),kill=combatGain(d.actions.troll,s.xp.adventuring)
  for(const rank of [1,2,3])for(const key of ['hall','tower','barracks','kitchen','shop','store']){
    raise(s,game,key)
    assert.equal(s.fort.ranks[key],rank)
  }
  assert.ok(wolf&&kill>0)
  assert.equal(capacity(s,d),slots+12)
  assert.equal(foodHealing(s,d,1000),Math.round(meal*1.06))
  assert.equal(fortOffer(s,d,'hall').issue,'Finished')
  assert.deepEqual(reload(s),s)
  const hunter=structuredClone(s),plain=structuredClone(s)
  plain.fort.ranks.barracks=0
  for(const x of [hunter,plain]){x.xp.adventuring=combatCurve[12];createGame(x,d,createBus()).choose('vale')}
  const per=combatGain(d.actions.vale,combatCurve[12]),more=combatGain(d.actions.vale,combatCurve[12],1,6)
  assert.ok(more>=per)
  const gain=x=>{const g=createGame(x,d,createBus()),start=x.counts.vale,xp=x.xp.adventuring;g.advance(600000);return [x.counts.vale-start,x.xp.adventuring-xp]}
  const [n,xp]=gain(hunter),[m,base]=gain(plain)
  assert.deepEqual([xp/n,base/m],[more,per])
})

test('free Workshop crafts work with the tool, and bulk crafting matches single crafts',()=>{
  const {s}=builder(60)
  for(const rank of [0,1,2,3])for(const tool of [0,4]){
    const a=d.actions.board_ash,x=structuredClone(s)
    x.fort.ranks={hall:rank,shop:rank}
    x.tools.carpentry=tool
    for(const done of [0,7,49,99])for(const stock of [1,2,3,40,333]){
      x.counts.board_ash=done;x.items.log_ash=stock*2+1
      // One at a time: every craft needs a full set, and a free one keeps it.
      let left=x.items.log_ash,n=0
      while(left>=2){left-=2*paidCrafts(x,a,'board_ash',1,n);n++}
      assert.equal(craftLimit(x,a,'board_ash'),n,[rank,tool,done,stock].join())
      assert.equal(paidCrafts(x,a,'board_ash',n)*2+left,x.items.log_ash)
    }
  }
  const {s:one,game}=builder(60)
  one.fort.ranks={hall:1,shop:1}
  Object.assign(one.counts,Object.fromEntries(Object.entries(d.fort.steps).filter(([,a])=>a.rank===1&&['hall','shop'].includes(a.fort)).map(([id])=>[id,180])))
  one.items.log_ash=501;game.choose('board_ash')
  const bulk=structuredClone(one)
  createGame(bulk,d,createBus()).advance(3600000)
  for(let n=0;n<36000;n++)game.advance(100)
  assert.deepEqual(bulk,one)
  assert.equal(one.items.board_ash,255)
  assert.equal(fortPerks.shop[0],50)
})

test('building steps stay out of recipe lists, professions and records',()=>{
  const {s,game}=builder(),work=milestones(s,d).work
  assert.ok(Object.keys(d.fort.steps).length===18&&d.actions.fort_hall1)
  assert.ok(!Object.keys(d.actions).some(id=>id.startsWith('fort_')))
  assert.ok(!professionIds(d,'carpentry').some(id=>id.startsWith('fort_')))
  raise(s,game,'hall')
  assert.equal(milestones(s,d).work,work)
})

test('a card lists every requirement at once, met or not',()=>{
  const {s}=builder(14)
  s.copper=0;s.items.board_pine=0
  const needs=fortNeeds(s,d,'kitchen')
  assert.deepEqual(needs.map(need=>[need.id,need.met]),[['hall',false],['carpentry',false],['smithing',false],['coin',false],['board_pine',false],['goldBar',true]])
  assert.equal(fortOffer(s,d,'kitchen').issue,'Great hall 1 first')
  globalThis.document={baseURI:'https://ithra.example/'}
  const card=fortPage(s,d).Body.split('id="fort-kitchen"')[1].split('</article>')[0]
  for(const text of ['Great hall 1','Carpentry 20','Blacksmithing 20','You have','Frostpine plank','1 of 6 ready','Not ready yet'])assert.ok(card.includes(text),text)
  delete globalThis.document
  const {s:able}=builder()
  assert.ok(fortNeeds(able,d,'hall').every(need=>need.met))
  assert.equal(fortOffer(able,d,'hall').issue,'')
})

test('the picture shows builders at work and covers a finished level in dust',()=>{
  globalThis.document={baseURI:'https://ithra.example/'}
  const {s,game}=builder(),still=/fortWorker|fortBurst|fortRise/
  assert.doesNotMatch(fortScene(s,d),still)
  const before={light:0,frames:Object.fromEntries(Object.keys(d.fort.buildings).map(key=>[key,0]))}
  payFort(s,d,'hall',1);game.choose('fort_hall1')
  const site=fortScene(s,d,false,before)
  assert.match(site,/data-rise="hall"/)
  assert.match(site,/fortWorker/)
  assert.equal(site.match(/fortBurst/g).length,1)
  assert.doesNotMatch(fortScene(s,d),/fortBurst|leaving/)
  game.advance(180*10000)
  assert.doesNotMatch(fortScene(s,d),still)
  delete globalThis.document
})

test('the Carpentry page opens on a recipe while the hero builds',()=>{
  const {s,game}=builder(),nodes={}
  globalThis.document={baseURI:'https://ithra.example/',getElementById:id=>nodes[id]??={style:{setProperty(){}},classList:{toggle(){}},dataset:{}}}
  payFort(s,d,'hall',1);game.choose('fort_hall1')
  openTimber(s,d,'carpentry');drawTimber(s,d,'carpentry')
  assert.match(nodes.carpentry.innerHTML,/plank/)
  assert.match(fortPage(s,d).Body,/Pause building/)
  delete globalThis.document
})

test('the Larkhold quests count work done before they were accepted',()=>{
  const {s,game}=builder()
  raise(s,game,'hall')
  assert.ok(questAction(s,d,'fort2','accept'))
  assert.equal(questStatus(s,'fort2',d.quests.fort2).stage,'ready')
  assert.deepEqual(reload(s),s)
  assert.ok(questAction(s,d,'fort2','claim'))
  assert.equal(s.items.board_cypress,5000+20)
})

test('older saves gain an empty fort and forged forts are refused',()=>{
  const old=fresh(d,9);delete old.fort
  for(const id in d.fort.steps)delete old.counts[id]
  old.version=45
  const next=reload(old)
  assert.equal(next.version,VERSION)
  assert.deepEqual(next.fort,{ranks:{},paid:[]})
  const {s,game}=builder();raise(s,game,'hall')
  for(const spoil of [x=>{x.fort.ranks.hall=3},x=>{x.fort.ranks.barracks=1},x=>{x.fort.paid=['hall','hall']},x=>{x.fort.ranks.castle=1},x=>{x.counts.fort_hall1=3},
    x=>{delete x.quests.fort1},x=>{x.active='fort_hall2';x.running=true},x=>{x.fort=null}]){
    const bad=structuredClone(s);spoil(bad)
    assert.throws(()=>reload(bad))
  }
})

// A strong hero with a finished tower.
function defender(tower=3){
  const {s,game}=builder(55)
  s.quests.fort2=s.quests.fort3='done'
  for(let n=0;n<tower;n++)for(const key of ['hall','tower'])raise(s,game,key)
  for(const [slot,id] of [['main','cellar_vanguard'],...['head','chest','hands','feet'].map(k=>[k,'cellar_vanguard_'+k])]){s.items[id]=1;game.equip(slot,id)}
  s.items.meal_frost=5000;s.food='meal_frost';s.autoEat=70
  // Loading records the titles this hero has earned.
  const ready=reload(s)
  return {s:ready,game:createGame(ready,d,createBus())}
}

test('each Watchtower level opens one fort battle',()=>{
  const {s,game}=defender(1)
  assert.equal(game.choose('siege2'),false)
  assert.notEqual(game.choose('siege1'),false)
  assert.equal(s.active,'siege1')
  assert.deepEqual(reload(s),s)
  const forged=structuredClone(s)
  forged.active=forged.target=forged.zone='siege2'
  assert.throws(()=>reload(forged))
  const {s:young,game:other}=builder(30)
  assert.equal(other.choose('siege1'),false)
  assert.equal(young.active,null)
})

test('fort battles pay the same live, in one step, across a reload and while away',()=>{
  const {s,game}=defender()
  game.choose('siege3')
  const total=2*3600e3,copy=()=>structuredClone(s)
  const live=copy(),bulk=copy(),split=copy(),away=copy()
  const a=createGame(live,d,createBus());for(let n=0;n<total/50000;n++)a.advance(50000)
  createGame(bulk,d,createBus()).advance(total)
  createGame(split,d,createBus()).advance(total/2-350)
  const again=reload(split);createGame(again,d,createBus()).advance(total/2+350)
  assert.ok(live.counts.siege3>10,live.counts.siege3)
  assert.equal(live.deaths,0)
  assert.equal(live.items.board_star-s.items.board_star,2*live.counts.siege3)
  assert.deepEqual(bulk,live)
  assert.deepEqual(again,live)
  const now=Date.now();away.savedAt=now-total
  catchUp(away,now,createGame(away,d,createBus()).advance)
  for(const key of ['counts','items','xp','copper','quests','lootRoll'])assert.deepEqual(away[key],live[key],key)
})

test('marks buy battle gear and wins stay out of the dungeon records',()=>{
  const {s}=defender()
  s.counts.siege1=80
  assert.equal(milestones(s,d).clears,0)
  assert.equal(milestones(s,d).siege1,80)
  assert.ok(redeemGear(s,d,'siege1_trinket'))
  assert.equal(redeemGear(s,d,'siege1_back'),false)
  assert.equal(s.items.siege1_trinket,1)
  assert.equal(s.spentMarks.siege1,80)
  for(const id of Object.keys(d.dungeons).filter(id=>d.dungeons[id].siege)){
    const table=Object.values(d.dungeons[id].foe.loot).reduce((a,b)=>a+b,0)
    assert.ok(table<=250000)
  }
  globalThis.document={baseURI:'https://ithra.example/'}
  assert.doesNotMatch(dungeonCards(s,d),/data-hunt="siege/)
  delete globalThis.document
})

test('winning the last battle relights the tower',()=>{
  const {s}=defender()
  globalThis.document={baseURI:'https://ithra.example/'}
  assert.match(fortScene(s,d),/coldLight/)
  assert.doesNotMatch(fortScene(s,d),/fortFire/)
  assert.ok(questAction(s,d,'fort4','accept'))
  assert.equal(questStatus(s,'fort4',d.quests.fort4).stage,'active')
  s.counts.siege3=1
  assert.ok(questAction(s,d,'fort4','claim'))
  assert.equal(s.items.fortyOne,1)
  assert.match(fortScene(s,d),/fortFire/)
  assert.doesNotMatch(fortScene(s,d),/coldLight/)
  delete globalThis.document
})

test('a save from before the battles keeps everything',()=>{
  const {s}=defender()
  const old=JSON.parse(JSON.stringify(s))
  for(const field of ['counts','items'])for(const id of Object.keys(old[field]))if(/^siege|fortyOne/.test(id))delete old[field][id]
  assert.deepEqual(restore(JSON.stringify(old),d),s)
})

test('every dungeon and battle pays more XP than an easier one, and Heroic beats Normal',()=>{
  const all=Object.values(d.dungeons),order=list=>list.sort((a,b)=>a.foe.level-b.foe.level||a.xp-b.xp).map(a=>a.xp)
  for(const list of [all.filter(a=>!a.heroic&&!a.siege&&a.required<60),all.filter(a=>a.heroic&&a.required<60),all.filter(a=>a.siege)]){
    const pay=order(list)
    assert.ok(pay.every((xp,i)=>Number.isInteger(xp)&&(!i||xp>pay[i-1])),pay)
  }
  for(const a of all)if(a.heroic)assert.ok(a.xp>d.dungeons[a.heroic].xp*1.4,a.name)
})
