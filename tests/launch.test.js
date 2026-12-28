// Lightweight DOM doubles exercise the real UI handlers in both entry modes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { earnTitles } from '../dist/js/systems/achievements.js'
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
import '../dist/data/frontier.js'
import '../dist/data/marches.js'
import '../dist/data/bellvault.js'
import '../dist/data/tactics.js'
import '../dist/data/equipment.js'
import '../dist/data/enchanting.js'
import '../dist/data/heroic.js'
import '../dist/data/achievements.js'
import '../dist/data/warfare.js'
import '../dist/data/raids.js'
import { updateSidebar } from '../dist/js/ui/sidebar.js'
import '../dist/data/legacy.js'
import '../dist/data/fort.js'
import '../dist/data/patches.js'
import { fresh,SAVE_KEY, decodeSave, encodeSave } from '../dist/js/core/save.js'

function page(role,job,supplied=false,keeper=true,roll){
  const nodes={},handlers={},storage=new Map(keeper?[['ithra.keeper','yes']]:[])
  function element(id) {
    return nodes[id]??={id,style:{setProperty(){}},parentNode:{setAttribute(){}},dataset:{},
      classList:{toggle(){}},hasAttribute:()=>false,focus(){},select(){},setAttribute(){},
      showModal(){this.open=true},show(){this.open=true},close(){this.open=false}}
  }
  const listen=(e,fn)=>{handlers[e]=fn}
  let clock=1_000_000, frame
  if(role)storage.set(SAVE_KEY,JSON.stringify({...fresh(globalThis.IthraData,clock),version:16,role,job,size:globalThis.IthraData.classes[role].jobs[job].targets}))
  if(supplied){const seed=JSON.parse(storage.get(SAVE_KEY));seed.items.ration=1000;storage.set(SAVE_KEY,JSON.stringify(seed))}
  // A fixed seed keeps exact fights the same when other dice are added.
  if(roll!==undefined){const seed=JSON.parse(storage.get(SAVE_KEY));seed.roll=roll;storage.set(SAVE_KEY,JSON.stringify(seed))}
  const mock={
    URL,document:{baseURI:'https://ithra.example/game/',body:element('body'),getElementById:element,querySelectorAll:()=>[],addEventListener:listen},
    window:{addEventListener:listen,scrollTo(){}},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame:fn=>{frame=fn},Date:class extends Date {static now(){return clock}},
    TextDecoder,TextEncoder,atob,btoa,setTimeout:()=>0,clearTimeout(){},
    IthraData:globalThis.IthraData
  }
  function click(dataset,id=''){
    handlers.click({target:{closest:()=>({dataset,id,hasAttribute:()=>false})}})
  }
  click.on=node=>handlers.click({target:{closest:()=>node}})
  return {mock,element,click,run:ms=>{clock+=ms;frame()},handlers,
    read:()=>JSON.parse(storage.get(SAVE_KEY))}
}
test('a finished class trial leads straight to the trainer',()=>{
  const {mock,element}=page(),d=globalThis.IthraData,s=fresh(d,7),before=globalThis.document
  globalThis.document=mock.document
  s.role='vanguard';s.training={vanguard:{xp:9148,rank:1,known:[],trial:'duelist',progress:0,selected:null}}
  const goal=d.training.trials[d.classes.vanguard.jobs.duelist.targets].total
  updateSidebar(s,d)
  assert.doesNotMatch(element('profile').innerHTML,/alertBar/)
  assert.equal(element('profile').dataset.page,'classes')
  s.training.vanguard.progress=goal
  updateSidebar(s,d)
  assert.match(element('profile').innerHTML,/alertBar">Return to trainer/)
  assert.deepEqual([element('profile').dataset.page,element('profile').dataset.stall],['city','training'])
  globalThis.document=before
})
for(const mode of ['file','modules']){
  test(mode+' start, pause, level up, export, settings, resume, import and reset',async()=>{
    const {mock,element,click,run,handlers,read}=page()
    if(mode==='file'){
      const context=vm.createContext(mock)
      for(const src of ['data/skills.js','data/classes.js','data/items.js','data/monsters.js','data/zones.js','data/actions.js','data/mining.js','data/recipes.js','data/dungeons.js','data/fishing.js','data/quests.js','data/cooking.js','data/world.js','data/alchemy.js','data/jewels.js','data/timber.js','data/frontier.js','data/marches.js','data/bellvault.js','data/tactics.js','data/equipment.js','data/enchanting.js','data/heroic.js','data/achievements.js','data/warfare.js','data/raids.js','data/legacy.js','data/fort.js','data/patches.js','js/local.js']){
        vm.runInContext(fs.readFileSync('dist/'+src,'utf8'),context)
      }
    }else{
      Object.assign(globalThis,mock)
      await import('../dist/js/main.js')
    }
    assert.equal(read().active,null)
    click({route:'scout'})
    run(45000);click({},'pause')
    assert.equal(read().xp.wayfinding,180)
    assert.equal(element('level').innerHTML,'3 <em>/ 60</em>')
    click({page:'settings'})
    handlers.change({target:{dataset:{option:'cap'},value:'1'}})
    assert.equal(read().options.cap,1)
    click({command:'export'})
    const code=element('code').value
    assert.deepEqual(decodeSave(code,globalThis.IthraData),read())
    click({},'pause')
    handlers.pagehide();run(7200000);handlers.pageshow()
    assert.equal(read().items.note,1215)
    assert.match(element('dialog').innerHTML,/Welcome back/)
    click({command:'import'})
    element('code').value='bad'
    click({command:'apply'})
    assert.equal(read().items.note,1215)
    element('code').value=code;click({command:'apply'})
    assert.equal(read().items.note,15)
    assert.equal(read().running,false)
    click({command:'reset'});element('confirm').value='NO';click({command:'erase'})
    assert.equal(read().items.note,15)
    element('confirm').value='RESET';click({command:'erase'})
    assert.equal(read().items.note,0)
    assert.equal(read().options.cap,12)
  })
}

test('combat HUD follows attacks, zone changes, rewards and the journal',()=>{
  const {mock,element,click,run,read}=page('ranger','marksman',false,true,145)
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  assert.match(element('hunts').innerHTML,/Choose your starting zone/)
  click({hunt:'vale'})
  run(1600)
  assert.equal(element('enemyHP').textContent,'8 / 18')
  run(500)
  assert.equal(element('hitPlayer').textContent,'Miss')
  assert.equal(element('playerHP').textContent,'50 / 50')
  run(1100)
  assert.equal(element('hitFoe').textContent,'Miss')
  run(1000)
  assert.equal(element('playerHP').textContent,'48 / 50')
  assert.equal(element('playerBox').dataset.pulse,'a')
  assert.equal(element('takenDps').textContent,'0.48 DPS')
  run(2200)
  assert.equal(element('enemyHP').textContent,'0 / 18')
  assert.equal(element('dealtDps').textContent,'2.81 DPS')
  click({},'fightToggle')
  assert.equal(element('huntCount').textContent,'1')
  click({command:'log'})
  assert.match(element('records').innerHTML,/Wolf pelt/)
  click({},'map')
  click({hunt:'reach'})
  assert.match(element('hunts').innerHTML,/Bristle Boar/)
  assert.equal(element('enemyHP').textContent,'24 / 24')
  click({page:'journal'})
  run(6400)
  assert.match(element('journal').innerHTML,/42 \/ 90 XP/)
  click({page:'back'})
  click({},'pause')
  assert.equal(read().items.tusk,1)
  assert.equal(element('huntCount').textContent,'1')
})

test('inventory search, equipment, swapping rings, and return to hunting',()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({page:'inventory'})
  handlers.input({target:{id:'searchBag',value:'bow'}})
  assert.match(element('bagGrid').innerHTML,/Ashwood Bow/)
  assert.doesNotMatch(element('bagGrid').innerHTML,/Trail Boots/)
  click({wear:'bow',where:'ranged'})
  assert.equal(read().equipped.ranged,'bow')
  click({page:'back'})
  // Use owned rings in a fixture rather than depending on random drops.
  const rings=read()
  rings.items.moon=1
  rings.items.ruby=1
  click({command:'import'})
  element('code').value=encodeSave(rings)
  click({command:'apply'})
  click({hunt:'reach'})
  click({page:'equipment'})
  click({wear:'moon',where:'ring1'})
  click({wear:'ruby',where:'ring2'})
  assert.equal(read().equipped.ring2,'ruby')
  click({remove:'ring1'})
  click({wear:'moon',where:'ring2'})
  assert.equal(read().items.ruby,1)
  assert.equal(read().items.moon,0)
  assert.equal(read().equipped.ring2,'moon')
  assert.equal(read().running,true)
  click({page:'back'})
  assert.equal(element('hunts').hidden,false)
})

test('the game loads the current styles for the three combat panels',async()=>{
  const {createHash}=await import('node:crypto')
  const html=fs.readFileSync('dist/index.html','utf8')
  const styles=[...html.matchAll(/rel="stylesheet" href="([^"?]+)(?:\?v=([a-f0-9]+))?"/g)]
  assert.ok(styles.some(([,path])=>path==='css/combat.css'))
  for(const [,path,version] of styles){
    const css=fs.readFileSync('dist/'+path,'utf8')
    assert.equal(version,createHash('sha256').update(css).digest('hex').slice(0,12),
      'Run node tools/portable.js to refresh '+path)
  }
})

test('an area specialization starts with three enemies and can switch to solo',()=>{
  const {mock,element,click,run,read}=page('arcanist','storm')
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({hunt:'reach'})
  assert.equal(read().size,3)
  run(2200)
  assert.match(element('combatLog').innerHTML,/Thunderfall ×3/)
  assert.match(element('cooldown').textContent,/6.6s/)
  click({size:'1'})
  assert.equal(read().size,1)
  assert.equal(read().hunt.others.length,0)
  click({page:'classes'})
  click({page:'city',stall:'training'})
  click({role:'vanguard',train:'learn'})
  assert.equal(read().role,'arcanist')
  assert.match(element('city').innerHTML,/Pause combat to train/)
})

test('previewing zones does not interrupt combat, and switching monsters updates the arena',()=>{
  const {mock,element,click,run,read}=page('arcanist','storm',true)
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({hunt:'vale'})
  click({},'map')
  click({preview:'downs'})
  assert.match(element('hunts').innerHTML,/data-hunt="bandit" disabled/)
  assert.equal(read().active,'vale')
  run(4800000)
  assert.doesNotMatch(element('hunts').innerHTML,/data-hunt="bandit" disabled/)
  click({hunt:'bandit'})
  assert.match(element('hunts').innerHTML,/Road Bandit ×3/)
  run(20000)
  click({},'map')
  click({hunt:'kobold'})
  assert.match(element('scene').innerHTML,/art\/kobold.png/)
  assert.equal(read().zone,'downs')
  assert.equal(read().target,'kobold')
  assert.equal(read().counts.kobold,0)
  assert.ok(read().counts.bandit>0)
  click({page:'equipment'})
  click({page:'journal'})
  assert.match(element('journal').innerHTML,/Hunt kobolds/)
})

test('loot odds, offline prize highlights and persistent loot history',()=>{
  const {mock,element,click,run,read,handlers}=page('arcanist','storm',true)
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({loot:'vale'})
  assert.doesNotMatch(element('dialog').innerHTML,/Howling Longbow|Epic/)
  assert.match(element('dialog').innerHTML,/0\.24%/)
  assert.doesNotMatch(element('dialog').innerHTML,/Legendary/)
  click({loot:'lich'})
  assert.match(element('dialog').innerHTML,/Legendary/)
  assert.match(element('dialog').innerHTML,/0\.02%/)
  click({hunt:'vale'})
  handlers.pagehide();run(43200000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Welcome back/)
  assert.match(element('dialog').innerHTML,/prize tier/)
  const finds=read().finds
  assert.ok(finds.length>0)
  click({command:'log'})
  assert.ok(element('records').innerHTML.includes(mock.IthraData.items[finds[0]].name))
})

test('boss row, level gate, drop preview, active arena and return to pack',()=>{
  const {mock,element,click,run,read}=page('arcanist','storm',true)
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  const hunt=()=>element('hunts').innerHTML
  assert.match(hunt(),/data-hunt="rimefang" disabled/)
  assert.match(hunt(),/3 Epic · 0\.5% each/)
  click({loot:'varrok'})
  const table=element('dialog').innerHTML
  assert.match(table,/Last Flame of Cinderwatch/)
  assert.match(table,/98\.4%/)
  click({hunt:'vale'})
  run(2400000)
  click({},'map')
  click({hunt:'rimefang'})
  assert.equal(read().active,'rimefang')
  assert.match(hunt(),/Zone boss · Solo/)
  assert.doesNotMatch(hunt(),/data-size="3"/)
  assert.match(element('scene').innerHTML,/https:\/\/ithra.example\/game\/art\/rimefang.png/)
  run(30000)
  click({},'map')
  click({hunt:'vale'})
  assert.match(hunt(),/Timber Wolf ×3/)
  assert.ok(read().counts.rimefang>0)
})

test('city purchase and confirmed sale persist during a hunt',()=>{
  const {mock,element,click,run,read}=page('arcanist','storm')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({size:'1'})
  click({hunt:'vale'})
  run(120000)
  click({page:'city'})
  assert.match(element('city').innerHTML,/Highmere/)
  click({trade:'rivets',count:'1'})
  assert.equal(read().items.rivets,1)
  click({stall:'goods'})
  click({mode:'sell'})
  const start=read()
  click({trade:'pelt',count:'5'})
  assert.match(element('dialog').innerHTML,/Confirm sale/)
  assert.equal(read().items.pelt,start.items.pelt)
  click({acceptTrade:'pelt',count:'5'})
  assert.equal(read().items.pelt,start.items.pelt-5)
  assert.equal(read().copper,start.copper+15)
  assert.equal(read().running,true)
})

test('Mining UI, ore preview, pause, offline finds and Highmere',()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'mining'})
  click({route:'copperOre'})
  run(2400)
  click({vein:'dragonstoneOre'})
  assert.match(element('mining').innerHTML,/Requires Mining 60/)
  click({},'follow')
  assert.match(element('mining').innerHTML,/Pause mining/)
  click({route:'copperOre'})
  assert.equal(read().items.copperOre,1)
  click({route:'copperOre'})
  handlers.pagehide();run(43200000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Ruby/)
  assert.match(element('mining').innerHTML,/Max mastery/)
  click({page:'city'})
  assert.match(element('city').innerHTML,/Iron pickaxe/)
  click({stall:'goods'})
  click({mode:'sell'})
  assert.match(element('city').innerHTML,/Copper ore/)
})

test('patch history opens during play and contains all releases, newest first',()=>{
  const {mock,element,click,run,read}=page()
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({route:'scout'})
  click({command:'patches'})
  const html=element('dialog').innerHTML
  assert.match(html,/Patch Notes/)
  const releases=[...html.matchAll(/Update (\d+) ·/g)].map(m=>Number(m[1]))
  assert.ok(releases.length>=15)
  assert.deepEqual(releases,Array.from({length:releases.length},(_,i)=>releases.length-i))
  run(3000)
  click({},'pause')
  assert.equal(read().counts.scout,1)
})

test('timer moves between ticks, freezes on pause and resets cleanly on completion',()=>{
  const {mock,element,click,run,read}=page()
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const fill=id=>Number(element(id).style.transform.slice(7,-1))
  click({route:'scout'})
  run(16)
  assert.equal(fill('progress'),16/3000)
  run(17)
  assert.equal(fill('progress'),33/3000)
  click({},'pause')
  run(200)
  assert.equal(fill('progress'),33/3000)
  click({},'pause')
  run(2966)
  assert.equal(fill('progress'),2999/3000)
  run(1)
  assert.equal(fill('progress'),0)
  click({},'pause')
  assert.equal(read().counts.scout,1)
  click({role:'ranger',train:'learn'})
  click({hunt:'vale'})
  run(25)
  assert.ok(fill('playerSwing')>0)
  assert.equal(fill('progress'),fill('playerSwing'))
  assert.equal(fill('enemySwing'),25/2100)
  click({page:'mining'})
  element('mineFill').dataset.veinId='copperOre'
  click({route:'copperOre'})
  run(50)
  assert.equal(fill('mineFill'),50/2400)
  assert.equal(fill('progress'),fill('mineFill'))
})

test('debug console keeps changes and simulated rewards in a separate resumable slot',()=>{
  const {mock,element,click,read}=page()
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const cmd=key=>click({command:'debug'+(key?'-'+key:'')})
  const testSave=()=>JSON.parse(mock.localStorage.getItem(SAVE_KEY+'.test'))
  click({role:'ranger',train:'learn'})
  const original=read()
  click({page:'settings'})
  assert.match(element('settings').innerHTML,/Debug console/)
  cmd()
  cmd('copy')
  assert.equal(element('debugBadge').hidden,false)
  element('dbg-gold').value='100'
  cmd('gold')
  assert.equal(testSave().copper,1000000)
  cmd('undo')
  assert.equal(testSave().copper,0)
  element('dbg-item').value='pelt'
  element('dbg-give').value='123'
  cmd('give')
  assert.equal(testSave().items.pelt,123)
  click({route:'copperOre'})
  cmd()
  element('dbg-time').value='1'
  cmd('time')
  assert.equal(testSave().counts.copperOre,25)
  assert.deepEqual(read(),original)
  cmd('exit')
  assert.equal(element('debugBadge').hidden,true)
  assert.deepEqual(read(),original)
  cmd('resume')
  assert.equal(testSave().items.pelt,123)
  assert.match(element('dialog').innerHTML,/Undo last edit/)
  cmd('copy')
  assert.deepEqual(read(),original)
})

test('debug edits reject invalid quantities and safely lower a skill during a locked action',()=>{
  const {mock,element,click}=page()
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const cmd=key=>click({command:'debug-'+key})
  const testSave=()=>JSON.parse(mock.localStorage.getItem(SAVE_KEY+'.test'))
  cmd('copy')
  element('dbg-mining').value='61'
  cmd('mining')
  assert.equal(testSave().xp.mining,0)
  element('dbg-mining').value='60'
  cmd('mining')
  click({route:'tinOre'})
  assert.equal(testSave().active,'tinOre')
  element('dbg-mining').value='1'
  cmd('mining')
  assert.equal(testSave().active,null)
  element('dbg-item').value='pebble'
  element('dbg-give').value='2'
  cmd('give')
  assert.equal(testSave().items.pebble,0)
})

test('Adventuring dungeon opens from routes and cycles through the combat screen',()=>{
  const {mock,element,click,run,read}=page('arcanist','storm',true)
  const supplies=read();supplies.items.meal_carpRoll=1000;supplies.food='meal_carpRoll'
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(supplies))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'home'})
  assert.match(element('dungeonList').innerHTML,/Requires Adventuring 10/)
  click({route:'scout'})
  run(4300000)
  assert.match(element('dungeonList').innerHTML,/Enter dungeon/)
  click({loot:'hollowdeep'})
  assert.match(element('dialog').innerHTML,/Howling Longbow/)
  assert.match(element('dialog').innerHTML,/0\.25%/)
  click({hunt:'vale'})
  run(7200000)
  click({page:'home'})
  click({hunt:'hollowdeep'})
  assert.match(element('hunts').innerHTML,/Tunnel Lookout ×3/)
  assert.match(element('hunts').innerHTML,/id="enemy2HP"/)
  run(120000)
  click({},'fightToggle')
  assert.ok(read().counts.hollowdeep>0)
  assert.equal(read().running,false)
  click({},'map')
  assert.match(element('hunts').innerHTML,/Resume run/)
  assert.match(element('hunts').innerHTML,/World Zones/)
})

test('defeat report, retry, food toggle and restock are wired to the active character',()=>{
  const {mock,element,click,run,read,handlers}=page('arcanist','storm')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({route:'scout'})
  run(4300000)
  click({hunt:'hollowdeep'})
  assert.equal(element('autoEat').textContent,'Auto · 50%')
  click({},'autoEat')
  assert.equal(read().autoEat,70)
  click({},'autoEat')
  assert.equal(read().autoEat,0)
  handlers.pagehide();run(43200000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Run failed/)
  assert.match(element('hunts').innerHTML,/Defeated by/)
  assert.equal(read().deaths,1)
  assert.equal(read().running,false)
  assert.match(element('fightToggle').innerHTML,/Retry/)
  click({},'fightToggle')
  assert.equal(read().defeat,null)
  assert.equal(read().running,true)
  click({command:'provisions'})
  assert.match(element('city').innerHTML,/Buy Trail ration/)
})

test('sidebar opens skill reports, vendor counters, dungeons and individual battle gear slots',()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({hunt:'vale'})
  assert.match(element('hunts').innerHTML,/Moonstone Band/)
  click({slot:'head'})
  assert.match(element('slotDetails').innerHTML,/Head/)
  click({page:'city',stall:'goods'})
  assert.match(element('city').innerHTML,/Buy Trail ration/)
  click({page:'dungeons'})
  assert.match(element('dungeons').innerHTML,/Hollowdeep Mine/)
  click({command:'unlocks'})
  assert.match(element('records').innerHTML,/Adventuring unlocks/)
  assert.match(element('records').innerHTML,/Hollowdeep Mine/)
  click({page:'mining'})
  click({command:'stats'})
  assert.match(element('records').innerHTML,/Mining statistics/)
  assert.equal(read().active,'vale')
  assert.equal(read().running,true)
})

test('Highmere conversations, offline copper, single payout and legacy saves',()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const legacy=read()
  legacy.version=13
  delete legacy.quests
  assert.deepEqual(decodeSave(encodeSave(legacy),mock.IthraData).quests,{})
  click({page:'city',stall:'quests'})
  assert.match(element('city').innerHTML,/Last Cart Home/)
  click({page:'city',stall:'forge'})
  click({ask:'copper'})
  assert.match(element('city').innerHTML,/green streaks/)
  click({quest:'copper',verb:'accept'})
  click({quest:'copper',verb:'claim'})
  assert.equal(read().items.copperBar,0)
  click({objective:'copper'})
  click({route:'copperOre'})
  handlers.pagehide();run(15000);handlers.pageshow()
  click({page:'city',stall:'forge'})
  assert.match(element('city').innerHTML,/Claim reward/)
  click({quest:'copper',verb:'claim'})
  click({quest:'copper',verb:'claim'})
  assert.equal(read().items.copperBar,2)
  assert.equal(read().copper,50)
  assert.equal(decodeSave(encodeSave(read()),mock.IthraData).quests.copper,'done')
})

test('Mira counts both roads after acceptance and preserves collected materials',()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({hunt:'vale'})
  run(30000)
  click({page:'city',stall:'goods'})
  click({quest:'road',verb:'accept'})
  assert.ok(read().quests.road>0)
  assert.match(element('city').innerHTML,/0 \/ 5/)
  click({objective:'road'})
  click({hunt:'reach'})
  run(60000)
  click({page:'city',stall:'goods'})
  click({},'saveNow')
  const before=read()
  click({quest:'road',verb:'claim'})
  assert.equal(read().items.ration,before.items.ration+6)
  assert.equal(read().items.tusk,before.items.tusk)
  assert.equal(read().copper,before.copper+75)
})

test('Fishing unlocks, preview, rations, sales, offline mastery and legacy saves',()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const legacy=read()
  legacy.version=14
  delete legacy.fishRoll
  delete legacy.xp.fishing
  delete legacy.items.minnow
  delete legacy.counts.minnow
  const migrated=decodeSave(encodeSave(legacy),mock.IthraData)
  assert.equal(migrated.xp.fishing,0)
  assert.equal(migrated.items.minnow,0)
  click({page:'fishing'})
  assert.match(element('fishing').innerHTML,/Highmere Millpond/)
  click({route:'minnow'})
  run(6000)
  click({shoal:'koi'})
  assert.match(element('fishing').innerHTML,/Requires Fishing 60/)
  click({},'follow')
  assert.match(element('fishing').innerHTML,/Pause fishing/)
  click({packFish:'minnow'})
  assert.equal(read().items.ration,16)
  assert.equal(read().items.minnow,1)
  click({page:'city',stall:'goods'})
  click({mode:'sell'})
  assert.match(element('city').innerHTML,/Goldfin Minnow/)
  click({acceptTrade:'minnow',count:'1'})
  assert.equal(read().copper,4)
  assert.equal(read().items.minnow,0)
  handlers.pagehide();run(43200000);handlers.pageshow()
  click({},'follow')
  click({route:'minnow'})
  assert.match(element('fishing').innerHTML,/Max mastery/)
  assert.ok(read().items.riverPearl>0)
  assert.ok(read().items.minnow>14400)
  assert.equal(decodeSave(encodeSave(read()),mock.IthraData).fishRoll,read().fishRoll)
})

test('Fishing rolls match individual casts across all five mastery thresholds',async()=>{
  const {fishingDrops}=await import('../dist/js/core/formulas.js')
  const s={active:'minnow',counts:{minnow:0},fishRoll:56},batch=structuredClone(s)
  const one={minnow:1500},all={minnow:1500}
  fishingDrops(batch,globalThis.IthraData,1500,all)
  for(let i=0;i<1500;i++){
    fishingDrops(s,globalThis.IthraData,1,one)
    s.counts.minnow++
  }
  assert.deepEqual(one,all)
  assert.equal(s.fishRoll,batch.fishRoll)
})

test('Cooking from the first catch, offline stop, equipment and old saves',()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const old=read()
  old.version=15
  delete old.xp.cooking
  delete old.food
  delete old.cookRoll
  assert.equal(decodeSave(encodeSave(old),mock.IthraData).food,'ration')
  click({page:'fishing'})
  click({route:'minnow'})
  run(9000)
  click({page:'cooking'})
  assert.match(element('cooking').innerHTML,/Crispy Minnows/)
  click({route:'meal_crisp'})
  run(3000)
  click({},'saveNow')
  assert.equal(read().items.minnow,3)
  handlers.pagehide();run(600000);handlers.pageshow()
  click({},'saveNow')
  assert.equal(read().running,false)
  assert.equal(read().items.minnow,0)
  assert.equal(read().items.meal_crisp,3)
  click({food:'meal_crisp'})
  assert.equal(read().food,'meal_crisp')
  click({page:'smithing'})
  assert.doesNotMatch(element('smithing').innerHTML,/Minnows/)
  click({},'follow')
  assert.match(element('cooking').innerHTML,/Equipped/)
  click({command:'meals'})
  assert.match(element('dialog').innerHTML,/Crispy Minnows/)
  for(const [id,a] of Object.entries(mock.IthraData.actions))if(a.skill==='cooking'){
    click({dish:id})
    assert.match(element('cooking').innerHTML,new RegExp(a.label))
  }
})

test('Bronze Wilds keeps combat controls and reward feedback on a shared regional stage',()=>{
  const {mock,element,click,run}=page('arcanist','storm')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({hunt:'vale'})
  run(15000)
  const html=element('hunts').innerHTML
  assert.match(html,/class="theatre plate"/)
  assert.match(html,/vale-hunt.png/)
  for(const key of ['playerBox','enemyBox','heroBar0','foeBar0'])assert.equal(element('scene').innerHTML.split('id="'+key+'"').length,2)
  assert.doesNotMatch(html,/id="(playerBox|enemyBox|fieldGain)"/)
  for(const key of ['fightToggle','playerLife','enemy2Life','combatLog','rationCount','map']){
    assert.equal(html.split('id="'+key+'"').length,2)
  }
  assert.match(element('fieldGain').innerHTML,/XP/)
  click({},'map')
  click({hunt:'reach'})
  assert.match(element('hunts').innerHTML,/reach.png/)
})

test('new character visits Highmere and buys their first technique',()=>{
  const {mock,element,click,run,read}=page()
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  assert.match(element('classes').innerHTML,/Choose your class/)
  for(const name of ['Keen Eye','Iron Grip','Starweave'])assert.ok(element('classes').innerHTML.includes(name))
  click({train:'learn',role:'vanguard'})
  assert.equal(read().job,null)
  click({hunt:'vale'})
  run(450000)
  click({page:'city',stall:'training'})
  assert.match(element('city').innerHTML,/Captain Orven/)
  click({pauseTraining:''})
  click({train:'lesson',role:'vanguard'})
  assert.equal(read().training.vanguard.rank,1)
  click({page:'hunts'})
  assert.match(element('hunts').innerHTML,/Pommel Strike/)
  click({page:'equipment'})
  assert.equal(element('className').textContent,'Vanguard')
  assert.match(element('gearEffects').innerHTML,/Iron Grip/)
})

import { questAction,questStatus,regionProgress,claimRegion } from '../dist/js/systems/quests.js'
import { tradePrice } from '../dist/js/core/formulas.js'

test('Trading Post only takes ores in, including at the Mining cap',()=>{
  const d=globalThis.IthraData
  const ores=Object.keys(d.actions).filter(k=>d.actions[k].skill==='mining')
  assert.equal(ores.length,13)
  for(const id of [...ores,'ore']){
    assert.equal(Object.hasOwn(d.city.vendors.goods.stock,id),false)
    assert.equal(tradePrice(d,'goods',id,'buy'),0)
    assert.ok(tradePrice(d,'goods',id,'sell')>0)
  }
  assert.equal(tradePrice(d,'goods','dragonstoneOre','sell'),160)
  assert.equal(tradePrice(d,'goods','copperOre','sell'),4)
  assert.equal(tradePrice(d,'goods','ore','sell'),10)
})
for(const first of ['vale','reach'])test('Bell Road starts at '+first+' and preserves all seven seals',()=>{
  const d=globalThis.IthraData,s=fresh(d)
  const finish=id=>{
    const q=d.quests[id]
    assert.ok(questAction(s,d,id,'accept'))
    assert.equal(questAction(s,d,id,'accept'),false)
    assert.equal(questAction(s,d,id,'claim'),false)
    s.counts[q.actions[0]]+=q.goal
    assert.ok(questAction(s,d,id,'claim'))
    assert.equal(questAction(s,d,id,'claim'),false)
  }
  assert.equal(questAction(s,d,first+'1','accept'),false)
  assert.equal(questAction(s,d,'tinBell','accept'),false)
  for(const q of ['copper','tinBell','ironBell','road'])finish(q)
  assert.equal(questAction(s,d,'downs1','accept'),false)
  for(const key of [first,'downs','pass','fen','grove','keep',first==='vale'?'reach':'vale']){
    const c=d.campaign[key]
    for(const g of regionProgress(s,d,key).goals)s.counts[g.id]+=g.goal
    assert.equal(claimRegion(s,d,key),false)
    assert.equal(questAction(s,d,c.steps[2],'accept'),false)
    for(const id of c.steps)finish(id)
    const before=s.copper
    assert.ok(claimRegion(s,d,key))
    assert.equal(claimRegion(s,d,key),false)
    assert.equal(s.copper,before+c.purse)
    earnTitles(s,d) // Mirror the UI save hook after a direct region claim.
    assert.deepEqual(decodeSave(encodeSave(s),d),s)
  }
  assert.equal(s.seals.length,7)
})
test('quest board opens the right zone and reports an offline hand-in',()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'city',stall:'quests'})
  click({quest:'road',verb:'accept',board:'true'})
  click({hunt:'vale'})
  handlers.pagehide();run(60000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Quest ready in Highmere/)
  click({page:'city',stall:'quests'})
  click({quest:'road',verb:'claim',board:'true'})
  assert.match(element('city').innerHTML,/Red Thread/)
  assert.match(element('city').innerHTML,/Stings in the Straw/)
  click({quest:'reach1',verb:'accept',board:'true'})
  click({objective:'reach1'})
  assert.match(element('hunts').innerHTML,/data-hunt="scorpion"/)
  assert.equal(read().active,'vale')
  assert.equal(questStatus(read(),'reach1',mock.IthraData.quests.reach1).count,0)
})
test('chapter map switches from the city to the selected region without starting combat',()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'city',stall:'quests'})
  click({preview:'reach'})
  assert.equal(element('city').hidden,true)
  assert.equal(element('hunts').hidden,false)
  assert.match(element('hunts').innerHTML,/data-hunt="brasshide"/)
  assert.equal(read().running,false)
})

test('Armory links all bosses, dungeon, sets, comparisons and equipment stats',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'equipment'})
  assert.match(element('bonuses').innerHTML,/Strength/)
  click({book:'bosses'})
  for(const a of Object.values(mock.IthraData.actions).filter(a=>a.foe?.boss))assert.ok(element('records').innerHTML.includes(a.foe.name))
  click({loot:'hollowdeep',codex:'yes'})
  assert.match(element('dialog').innerHTML,/Frost Arrow/)
  assert.match(element('dialog').innerHTML,/est. DPS/)
  assert.match(element('dialog').innerHTML,/effective HP/)
  click({book:'sets'})
  assert.match(element('records').innerHTML,/Hollowdeep Watch/)
})

test('Collections, Bestiary loot, completion filters and Equip Best preview',()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const view=()=>element('records').innerHTML,dialog=()=>element('dialog').innerHTML
  click({folio:'log'})
  assert.match(view(),/Completion log/)
  assert.ok(view().includes('/ '+Object.keys(mock.IthraData.items).length))
  click({folio:'beasts'})
  assert.match(view(),/Vault Breaker/)
  click({loot:'vale',codex:'beasts0'})
  assert.match(dialog(),/Back to Bestiary/)
  click({folio:'items',missing:'1',group:'gear'})
  assert.doesNotMatch(view(),/Ashwood Bow/)
  for(const folio of ['quests','seals']){click({folio});assert.doesNotMatch(view(),/undefined/)}
  click({page:'inventory'})
  click({best:'balanced'})
  assert.match(dialog(),/Effective HP/)
  assert.equal(read().equipped.chest,null)
  click({applyBest:'balanced'})
  assert.equal(read().equipped.chest,'vest')
})

import { createGame as fieldGame } from '../dist/js/core/game.js'
import { createBus as fieldBus } from '../dist/js/core/events.js'
import { skillCurve,combatCurve,curve as thresholds } from '../dist/js/core/formulas.js'
import { standing,investigate } from '../dist/js/systems/world.js'

test('all fourteen local chains, clues, material gates and forge outputs',()=>{
  const d=globalThis.IthraData
  assert.equal(Object.keys(d.provinces).length,14)
  for(const [key,p] of Object.entries(d.provinces)){
    const s=fresh(d,0),game=fieldGame(s,d,fieldBus())
    s.xp.smithing=skillCurve('smithing')[60]
    s.items[p.metal]=2
    s.items[p.mat]=12
    assert.ok(d.items[p.metal]&&d.actions[p.mine]&&d.actions[p.fish])
    assert.equal(game.choose(p.ringId),false)
    assert.equal(investigate(s,d,key,p.answer),false)
    for(const id of p.steps){
      const q=d.quests[id]
      assert.ok(d.actions[q.actions[0]])
      assert.ok(questAction(s,d,id,'accept'))
      s.counts[q.actions[0]]+=q.goal
      assert.ok(questAction(s,d,id,'claim'))
      assert.equal(questAction(s,d,id,'claim'),false)
    }
    assert.ok(investigate(s,d,key,p.answer))
    assert.equal(investigate(s,d,key,p.answer),false)
    assert.ok(standing(s,d,key).rank>=2)
    game.choose(p.ringId)
    game.advance(6000)
    assert.equal(s.items[p.ringId],1)
    assert.equal(s.items[p.metal],0)
    assert.deepEqual(decodeSave(encodeSave(s),d).secrets,[key])
  }
})

test('offline tracks match ticks, survive saves and allow a single rare kill',()=>{
  const d=globalThis.IthraData
  const run=steps=>{
    const s=fresh(d,22),g=fieldGame(s,d,fieldBus())
    assert.ok(g.train('ranger','learn'))
    s.xp.adventuring=combatCurve[40]
    assert.equal(g.choose('rare_vale'),false)
    g.choose('gather_vale')
    for(let i=0;i<steps;i++)g.advance(420000/steps)
    return s
  }
  const s=run(1)
  assert.deepEqual(s,run(100))
  assert.equal(s.tracks.vale,-1)
  const copy=decodeSave(encodeSave(s),d),game=fieldGame(copy,d,fieldBus())
  game.choose('rare_vale')
  game.advance(3600000)
  assert.equal(copy.counts.rare_vale,1)
  assert.equal(copy.running,false)
  assert.equal(game.choose('rare_vale'),false)
  assert.equal(decodeSave(encodeSave(copy),d).tracks.vale,0)
})
test('world map local dialogue and gathering, switching tabs preserves activity',()=>{
  const {mock,element,click,read,run}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({},'zones')
  const view=()=>element('hunts').innerHTML
  assert.match(view(),/Hearthwick/)
  click({local:'local_vale0',verb:'accept'})
  click({area:'vale',regionTab:'work'})
  assert.match(view(),/Widow’s Orchard/)
  click({route:'gather_vale'})
  run(22200)
  click({preview:'vale'})
  assert.match(view(),/Turn in/)
  click({local:'local_vale0',verb:'claim'})
  assert.match(view(),/Oren/)
  for(const [key,p] of Object.entries(mock.IthraData.provinces)){
    for(const regionTab of ['town','explore','work','rep','hunts']){
      click({area:key,regionTab})
      assert.ok(view().includes(p.town))
      assert.doesNotMatch(view(),/undefined/)
    }
  }
  assert.equal(read().active,'gather_vale')
  assert.equal(read().running,true)
})

test('reload an active gathering trip into its settlement and process time away',()=>{
  const {mock,element,read}=page('ranger','marksman')
  const s=read()
  Object.assign(s,{active:'gather_reach',running:true,savedAt:700000})
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  assert.equal(read().tracks.reach,-1)
  assert.ok(read().items.mat_reach>=60)
  assert.match(element('hunts').innerHTML,/Painted Wash/)
  assert.match(element('dialog').innerHTML,/Copperspine/)
})

test('named bank tabs, locks and item assignments survive reload and tab deletion keeps items',()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'inventory'})
  click({tabEdit:'-1'})
  element('tabTitle').value='Gear <keeper>'
  click({tabSave:'-1'})
  click({move:'bow',to:'0'})
  click({bank:'0'})
  click({lock:'bow'})
  assert.match(element('tabStrip').innerHTML,/Gear &lt;keeper&gt;/)
  assert.match(element('bagGrid').innerHTML,/Ashwood Bow/)
  assert.doesNotMatch(element('bagGrid').innerHTML,/Trail Boots/)
  const s=decodeSave(encodeSave(read()),mock.IthraData)
  assert.deepEqual(s.locked,['bow'])
  assert.deepEqual(s.tabs[0].items,['bow'])
  click({dropTab:'0'})
  assert.equal(read().items.bow,1)
  assert.equal(read().tabs.length,0)
})
test('queue UI starts and pauses a saved job, measured rates exclude time paused',()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({orders:'yes'})
  element('queueAction').value='copperOre'
  element('queueCount').value='500'
  click({enqueue:'yes'})
  click({runOrders:'yes'})
  run(4800)
  assert.equal(read().scheduled,true)
  assert.match(element('livePace').innerHTML,/18K XP\/h/)
  assert.match(element('livePace').innerHTML,/Lv. 2 in/)
  click({},'pause')
  run(6000)
  assert.equal(read().queue[0].left,498)
  click({pace:'yes'})
  assert.match(element('records').innerHTML,/18,000 XP\/h/)
  assert.match(element('records').innerHTML,/24 XP/)
})
test('offline queue report shows both outputs and spent ingredients across activities',()=>{
  const {mock,element,read}=page('ranger','marksman')
  const s=decodeSave(encodeSave(read()),mock.IthraData)
  Object.assign(s,{active:'copperOre',scheduled:true,running:true,savedAt:700000,queue:[{id:'copperOre',left:4},{id:'copperBar',left:2}]})
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const report=element('dialog').innerHTML
  assert.match(report,/2 \/ 2 steps finished/)
  assert.match(report,/Blacksmithing/)
  assert.match(report,/Mining/)
  assert.match(report,/Copper bar/)
  assert.match(report,/materials used[\s\S]+Copper ore/)
  assert.equal(read().items.copperBar,2)
})

test('Sunken Belfry advertises its Adventuring gate and class loot before entry',()=>{
  const {mock,element,click}=page('arcanist','storm')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'dungeons'})
  assert.match(element('dungeons').innerHTML,/Requires Adventuring 20/)
  assert.match(element('dungeons').innerHTML,/The Sunken Belfry/)
  click({loot:'belfry'})
  for(const name of ['The Bellbreaker','Staff of Still Waters','Reedwhisper'])
    assert.ok(element('dialog').innerHTML.includes(name))
  assert.match(element('dialog').innerHTML,/1(?:\.0+)?%/)
})

test('solo boss preview after leaving combat never paints nonexistent pack members',()=>{
  const {mock,element,click,run}=page('arcanist','storm',true)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({hunt:'vale'})
  run(2400000)
  click({hunt:'rimefang'})
  click({page:'home'})
  click({route:'scout'})
  mock.document.getElementById=id=>/^mob[12]$/.test(id)?null:element(id)
  click({page:'hunts'})
  assert.match(element('hunts').innerHTML,/Zone boss · Solo/)
  assert.equal(element('huntStatus').textContent,'Idle')
  run(1000)
})
test('all major pages can be visited while running a route and saving',()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({route:'scout'})
  for(const id of ['home','hunts','dungeons','classes','mastery','mining','fishing','smithing','cooking','inventory','equipment','city','settings','journal']){
    click({page:id})
    run(3100)
    assert.equal(element(id).hidden,false,id)
    click({},'saveNow')
    assert.equal(read().active,'scout')
    assert.equal(read().running,true)
  }
  assert.equal(read().counts.scout,14)
})

test('Arcanist equipment panel lists spell stats',()=>{
  const {mock,element,click}=page('arcanist','storm')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'equipment'})
  assert.match(element('bonuses').innerHTML,/Intelligence.*Spell Power/s)
  assert.doesNotMatch(element('bonuses').innerHTML,/Agility/)
  assert.match(element('gearEffects').innerHTML,/Starweave/)
})

test('roster switches without moving gear or food buffs and keeps gathering progress',()=>{
  const {mock,element,click,read,run}=page()
  const s=fresh(mock.IthraData,1000000)
  s.copper=1000
  s.xp.adventuring=combatCurve[18]
  s.equipped.ranged='bow'
  s.items.bow=0
  s.fed=30000
  s.power=3
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({train:'learn',role:'ranger'})
  click({route:'scout'})
  run(1500)
  click({page:'city',stall:'training'})
  click({train:'learn',role:'arcanist'})
  assert.equal(read().xp.adventuring,0)
  assert.equal(read().fed,0)
  assert.equal(read().reserves.ranger.fed,30000)
  assert.equal(read().loadouts.ranger.ranged,'bow')
  click({page:'classes'})
  assert.match(element('classes').innerHTML,/Hero roster · 2 \/ 3/)
  assert.match(element('classes').innerHTML,/Combat 18/)
  assert.match(element('classes').innerHTML,/Switch to Ranger/)
  run(1500)
  click({train:'use',role:'ranger'})
  assert.equal(read().counts.scout,1)
  assert.equal(read().equipped.ranged,'bow')
  assert.equal(read().fed,30000)
  assert.equal(read().xp.adventuring,combatCurve[18])
  click({train:'use',role:'arcanist'})
  click({wardrobe:'yes'})
  assert.match(element('dialog').innerHTML,/Return gear to bag/)
  click({forgetOutfit:'ranger'})
  assert.equal(read().items.bow,1)
  assert.equal(read().loadouts.ranger.ranged,null)
})

for(const width of [375,1440])test('class weapon guide opens regional comparisons at '+width,()=>{
  const {mock,element,click}=page('arcanist','storm')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'equipment'})
  click({book:'bosses'})
  assert.match(element('records').innerHTML,/Honeythorn Wand/)
  assert.doesNotMatch(element('records').innerHTML,/Honeythorn Sword/)
  click({loot:'bear',codex:'yes'})
  for(const label of ['Requires Combat 4','Requires Vanguard','Requires Ranger','0.3%','Honeythorn Bow'])
    assert.ok(element('dialog').innerHTML.includes(label),label)
})

for(const width of [375,1440])test('quartermaster review and class tabs at '+width,()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  const old=read()
  old.counts.hollowdeep=8
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(old))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'dungeons'})
  assert.match(element('dungeons').innerHTML,/Moonfall Observatory/)
  click({quarter:'arcanist'})
  assert.match(element('dialog').innerHTML,/Astral Loom/)
  click({quarter:'ranger'})
  assert.match(element('dialog').innerHTML,/Thornwatch/)
  click({inspectMark:'ranger_hands'})
  assert.match(element('dialog').innerHTML,/Spend 8/)
  assert.equal(read().items.ranger_hands,0)
  click({redeem:'ranger_hands'})
  assert.equal(read().items.ranger_hands,1)
  assert.match(element('dialog').innerHTML,/In bag/)
})

for(const width of [375,1440])test('Jewelcrafting preview and queued Dawn Band from scratch at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'jewels'})
  assert.match(element('jewels').innerHTML,/Sunstone/)
  click({pattern:'gem_shell'})
  click({planBatch:'gem_shell'})
  assert.match(element('dialog').innerHTML,/Moon pearl · Fishing/)
  click({pattern:'set_copper'})
  click({planBatch:'set_copper'})
  assert.match(element('dialog').innerHTML,/Smelt Copper bar/)
  click({appendBatch:'set_copper',amount:'1'})
  assert.equal(read().queue.length,4)
  click({runOrders:'yes'})
  run(30000)
  handlers.pagehide()
  assert.equal(read().items.set_copper,1)
  assert.equal(read().queue.length,0)
})

for(const width of [375,1440])test('gather, brew, select and consume an elixir at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'herbalism'})
  assert.match(element('herbalism').innerHTML,/Hearthbell/)
  click({bench:'flask_valeFury'})
  assert.match(element('alchemy').innerHTML,/Hearth Fury/)
  click({planBatch:'flask_valeFury'})
  assert.match(element('dialog').innerHTML,/Gather Hearthbell/)
  click({appendBatch:'flask_valeFury',amount:'1'})
  click({runOrders:'yes'})
  run(15000)
  click({command:'potions'})
  assert.match(element('dialog').innerHTML,/Hearth Fury/)
  click({flask:'flask_valeFury'})
  assert.equal(read().flasks.ranger.selected,'flask_valeFury')
  click({hunt:'vale'})
  run(1000)
  handlers.pagehide()
  assert.equal(read().items.flask_valeFury,0)
  assert.equal(read().flasks.ranger.remaining,179000)
})

for(const width of [375,1440])test('quick find previews recipes and enemies without stopping mining at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'mining'})
  click({route:'copperOre'})
  run(3000)
  handlers.keydown({key:'/',target:{tagName:'BODY'},preventDefault(){}})
  assert.match(element('dialog').innerHTML,/findGame/)
  handlers.input({target:{id:'findGame',value:'copper ore'}})
  assert.match(element('findList').innerHTML,/Copper bar/)
  handlers.input({target:{id:'findGame',value:'Dawn Band'}})
  assert.match(element('findList').innerHTML,/data-resource="set_copper"/)
  click({resource:'set_copper'})
  assert.equal(element('jewels').hidden,false)
  assert.match(element('jewels').innerHTML,/data-route="set_copper"/)
  assert.match(element('jewels').innerHTML,/XP left/)
  click({page:'inventory'})
  click({item:'copperOre'})
  assert.match(element('details').innerHTML,/data-resource="cut_copper"/)
  click({findGame:'yes'})
  handlers.input({target:{id:'findGame',value:'Timber Wolf'}})
  assert.match(element('findList').innerHTML,/data-hunts-key="vale"/)
  click({huntsKey:'vale'})
  assert.match(element('hunts').innerHTML,/Timber Wolf/)
  handlers.pagehide()
  assert.equal(read().active,'copperOre')
  assert.equal(read().running,true)
})

for(const width of [375,1440])test('tool rack previews every profession during work at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'mining'})
  click({route:'copperOre'})
  for(const [prof,t] of Object.entries(mock.IthraData.tools)){
    click({page:'workshop',prof})
    assert.equal(element('workshop').hidden,false)
    assert.ok(element('workshop').innerHTML.includes(t.type+' progression'))
    assert.ok(element('workshop').innerHTML.includes('data-improve="'+prof+'"'))
    click({page:prof})
    assert.ok(element(prof).innerHTML.includes('data-prof="'+prof+'"'))
  }
  run(3000)
  handlers.pagehide()
  assert.equal(read().active,'copperOre')
  assert.equal(read().running,true)
})

for(const width of [375,1440])test('local admin tabs, main-save grants, undo and persistent backup at '+width,()=>{
  const {mock,element,click,read,handlers}=page()
  mock.window.innerWidth=width
  const run=()=>vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext({...mock}))
  run()
  handlers.keydown({key:'F8',preventDefault(){}})
  assert.match(element('adminBox').innerHTML,/Main save/)
  for(const adminTab of ['Larkhold','Looks','Resources','Levels','Heroes','Tools','World','Quests','Activity','Items']){
    click({adminTab})
    assert.match(element('adminBox').innerHTML,new RegExp('data-admin-tab="'+adminTab+'" aria-pressed="true"'))
  }
  handlers.input({target:{id:'edSearch',value:'copper ore'}})
  assert.match(element('edList').innerHTML,/copperOre/)
  click({qty:'100'})
  click({edit:'give',key:'copperOre',field:'amount'})
  assert.equal(read().items.copperOre,100)
  click({edit:'undo'})
  assert.equal(read().items.copperOre,0)
  click({edit:'give',key:'copperOre',field:'amount'})
  run()
  click({command:'admin'})
  click({edit:'backup'})
  assert.match(element('adminBox').innerHTML,/Restore now/)
  click({edit:'restore'})
  assert.equal(read().items.copperOre,0)
})
test('admin refuses stale tabs and unavailable backup storage',()=>{
  const {mock,click,read}=page()
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({command:'admin'})
  const store=mock.localStorage,write=store.setItem
  store.setItem=()=>{throw Error('Storage unavailable')}
  click({edit:'give',key:'copperOre'})
  assert.equal(read().items.copperOre,0)
  store.setItem=write
  write(SAVE_KEY,JSON.stringify({...read(),copper:123}))
  click({edit:'give',key:'copperOre'})
  assert.equal(read().copper,123)
  assert.equal(read().items.copperOre,0)
})

for(const width of [375,1440])test('profession mastery previews all professions without interrupting work at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'mining'})
  click({route:'copperOre'})
  for(const discipline of Object.keys(mock.IthraData.tools)){
    click({page:'guild',discipline})
    const book=element('guild').innerHTML
    assert.ok(book.includes(mock.IthraData.skills[discipline].name+' records'))
    assert.match(book,/Grandmaster/)
    const id=Object.keys(mock.IthraData.actions).find(k=>mock.IthraData.actions[k].skill===discipline)
    assert.ok(book.includes('data-resource="'+id+'"'))
    click({resource:id})
    assert.match(element(discipline).innerHTML,/data-page="guild"/)
  }
  run(3000)
  handlers.pagehide()
  assert.equal(read().active,'copperOre')
  assert.equal(read().running,true)
})

for(const width of [375,1440])test('timber previews and queued Ash Longbow at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'woodcutting'})
  assert.match(element('woodcutting').innerHTML,/Millstream Bank/)
  const sprites=new Set()
  for(const wood of Object.values(mock.IthraData.timber)){
    click({resource:wood.log})
    const html=element('woodcutting').innerHTML
    assert.ok(html.includes('data-resource="'+wood.board+'"'))
    sprites.add(html.match(/<svg width="100".*?<\/svg>/)[0])
  }
  assert.equal(sprites.size,13)
  click({resource:'board_ash'})
  assert.match(element('carpentry').innerHTML,/Ash Longbow/)
  click({resource:'bow_ash'})
  click({planBatch:'bow_ash'})
  assert.match(element('dialog').innerHTML,/Chop Ash/)
  click({appendBatch:'bow_ash',amount:'1'})
  assert.deepEqual(read().queue.map(x=>x.left),[6,3,1])
  click({runOrders:'yes'})
  run(30000)
  handlers.pagehide()
  assert.equal(read().items.bow_ash,1)
  assert.equal(read().queue.length,0)
})

for(const width of [375,1440])test('Guild Hall plans and delivers at '+width,()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'mining'})
  click({route:'copperOre'})
  for(const [tradeskill,[name]] of Object.entries(mock.IthraData.hall.guilds)){
    click({page:'hall',tradeskill})
    assert.ok(element('hall').innerHTML.includes(name))
  }
  run(32000)
  click({page:'hall',tradeskill:'mining'})
  click({deliver:'copperOre',serial:'0'})
  assert.equal(read().town.rep.mining,10)
  assert.equal(read().running,true)
})

for(const width of [375,1440])test('view charters and cottage plans at '+width,()=>{
  const {mock,element,click}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'hall',wing:'charters'})
  assert.match(element('hall').innerHTML,/Export licence/)
  click({page:'hall',wing:'house'})
  assert.match(element('hall').innerHTML,/Lantern Cottage/)
  assert.match(element('hall').innerHTML,/data-plan-batch="board_ash"/)
  click({page:'city',stall:'goods'})
  assert.match(element('places').innerHTML,/data-wing="charters"/)
})

for(const width of [375,1440])test('companions, building confirmation and report at '+width,()=>{
  const {mock,element,click,run,read,handlers}=page('ranger','marksman')
  mock.window.innerWidth=width
  const seed=fresh(mock.IthraData,mock.Date.now())
  seed.town.wildSeed=7132
  seed.copper=10000
  seed.items.board_ash=20
  seed.items.copperBar=12
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(seed))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'hall',wing:'house'})
  click({review:'house'})
  assert.match(element('dialog').innerHTML,/Confirm purchase/)
  click({purchaseProject:'house'})
  assert.deepEqual(read().town.built,['house'])
  click({page:'mining'})
  click({route:'copperOre'})
  handlers.pagehide();run(6000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Chime joined you/)
  click({page:'hall',wing:'pets'})
  assert.match(element('hall').innerHTML,/1 in 512/)
  click({followPet:'mining'})
  assert.equal(read().town.follower,'mining')
  click({folio:'pets'})
  assert.match(element('records').innerHTML,/Amber bat/)
  click({page:'mining'})
  assert.match(element('mining').innerHTML,/Chime/)
  assert.equal(read().running,true)
})

for(const width of [375,1440])test('ferry, map boundaries and local trading at '+width,()=>{
  const {mock,element,click,run,read}=page('arcanist','storm')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({hunt:'vale'})
  run(120000)
  click({},'map')
  const view=()=>element('hunts').innerHTML
  assert.match(view(),/mapPin capital/)
  assert.match(view(),/Ferry to Keelwick/)
  for(const area of ['shoal','crag','nave']){
    click({preview:area})
    assert.doesNotMatch(view().split('</section>')[0],/mapPin capital|Briarwood Vale|data-page="city"/)
    assert.match(view(),/Ferry to Rushlight/)
    click({regionTab:'buy',area})
    assert.match(view(),new RegExp(mock.IthraData.provinces[area].market.shop))
    assert.doesNotMatch(view(),/undefined/)
    const before=read()
    click({trade:'ration',counter:area,side:'buy',count:'1'})
    assert.equal(read().items.ration,before.items.ration+1)
    assert.equal(read().copper,before.copper-6)
    click({regionTab:'sell',area})
    click({trade:'ration',counter:area,side:'sell',count:'1'})
    assert.match(element('dialog').innerHTML,/Confirm sale/)
    click({acceptTrade:'ration',counter:area,side:'sell',count:'1'})
    assert.equal(read().items.ration,before.items.ration)
    assert.equal(read().active,'vale')
  }
  click({preview:'fen'})
  assert.match(view(),/Rushlight/)
  assert.match(view(),/mapPin capital/)
})

for(const width of [375,1440])test('Bellvault guide, rewards and companion at '+width,()=>{
  const {mock,element,click}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'dungeons'})
  const view=element('dungeons').innerHTML
  assert.match(view,/Finish Let It Rest/)
  assert.match(view,/Thirteenth Toll/)
  assert.match(view,/Dungeon records/)
  assert.doesNotMatch(view,/undefined|NaN/)
  click({loot:'bellvault'})
  assert.match(element('dialog').innerHTML,/Whisperstring/)
  click({quarter:'ranger'})
  assert.match(element('dialog').innerHTML,/Reedstalker/)
  click({page:'hall',wing:'pets'})
  assert.match(element('hall').innerHTML,/Pell/)
})

for(const width of [375,1440])test('perfect gear, comparison and duplicate sale at '+width,()=>{
  const {mock,element,click,read}=page()
  mock.window.innerWidth=width
  const s=fresh(globalThis.IthraData,1000000)
  const id='vault_ranger_head'
  s.items[id]=3
  s.quality.bag[id]={25:1,80:1,100:1}
  s.locked.push(id)
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'inventory'})
  click({item:id})
  assert.match(element('details').innerHTML,/Perfect 100%/)
  assert.match(element('details').innerHTML,/Item level 42/)
  assert.match(element('details').innerHTML,/Compare copies/)
  assert.doesNotMatch(element('details').innerHTML,/data-spares/)
  click({lock:id})
  click({spares:id})
  assert.match(element('dialog').innerHTML,/Sell 2/)
  click({sellSpares:id,count:'2'})
  assert.equal(read().items[id],1)
  assert.deepEqual(read().quality.bag[id],{100:1})
})

for(const width of [375,1066])test('Ironjaw inspection separates active and inactive bonuses at '+width,()=>{
  const {mock,element,click}=page('ranger','marksman')
  mock.window.innerWidth=width
  const s=JSON.parse(mock.localStorage.getItem(SAVE_KEY))
  s.xp.adventuring=5000000
  s.equipped.shoulders='warpauldrons'
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'equipment'})
  click({slot:'shoulders'})
  const pane=element('slotDetails').innerHTML
  assert.match(pane,/Ironjaw Pauldrons.*Item level 21.*Plate.*Combat 19/s)
  assert.match(pane,/<dt>Armour<\/dt><dd>\+60<\/dd>/)
  assert.match(pane,/Vanguard bonus.*Strength \(inactive\)/s)
  assert.match(pane,/Ironwall<\/dt><dd>\+4% damage reduction/)
  assert.match(pane,/Set<\/dt><dd>Ironjaw Legion/)
  assert.match(pane,/<details><summary>Possible rolls/)
  assert.match(element('paperDoll').innerHTML,/Agility   \+5&#10;Armour   \+60/)
})

for(const width of [375,1440])test('Enchanting from Veil Dust to a bound weapon at '+width,()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'inventory'})
  click({wear:'bow',where:'ranged'})
  click({page:'enchanting'})
  assert.match(element('enchanting').innerHTML,/Gather Veil Dust/)
  click({route:'veilDust'})
  run(15000)
  click({resource:'sigil_edge1'})
  click({route:'sigil_edge1'})
  run(4000)
  click({bindRune:'sigil_edge1'})
  assert.match(element('dialog').innerHTML,/Bind permanently/)
  click({runeConfirm:'yes'})
  assert.equal(read().bindings.ranger.ranged,'sigil_edge1')
  click({page:'equipment'})
  click({slot:'ranged'})
  assert.match(element('slotDetails').innerHTML,/Dawnstrike I/)
})

test('enchanting bench confirms the weakest copy and opens tools and guild orders',()=>{
  const {mock,element,click,read}=page()
  const s=fresh(globalThis.IthraData,1000000)
  s.items.warpauldrons=2
  s.quality.bag.warpauldrons={11:1,90:1}
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'enchanting'})
  click({salvage:'warpauldrons'})
  assert.match(element('dialog').innerHTML,/11% quality/)
  assert.equal(read().items.warpauldrons,2)
  click({runeConfirm:'yes'})
  assert.equal(read().items.veilDust,35)
  click({page:'workshop',prof:'enchanting'})
  assert.match(element('workshop').innerHTML,/Stylus/)
  click({page:'hall',tradeskill:'enchanting'})
  assert.match(element('hall').innerHTML,/Veilbinders/)
  click({page:'guild',discipline:'enchanting'})
  assert.match(element('guild').innerHTML,/Dawnstrike/)
})

for(const width of [375,1440])test('Achievements, retroactive titles and records at '+width,()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  const s=read()
  s.counts.bellvault=50
  s.counts.vale=1
  delete s.honours
  delete s.titles
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const view=()=>element('records').innerHTML
  click({folio:'awards'})
  assert.match(view(),/Achievements &amp; Titles/)
  assert.doesNotMatch(view(),/undefined|NaN/)
  assert.ok(read().honours.silence)
  click({folio:'awards',group:'Dungeons',missing:'1'})
  assert.doesNotMatch(view(),/Voice Below/)
  click({folio:'titles'})
  assert.match(view(),/Keeper of the Keys/)
  click({wearTitle:'silence',view:'titles'})
  assert.equal(read().titles.ranger,'silence')
  assert.match(element('profile').innerHTML,/Voice Below/)
  click({wearTitle:'crowns'})
  assert.equal(read().titles.ranger,'silence')
  click({wearTitle:'',view:'titles'})
  assert.doesNotMatch(element('profile').innerHTML,/Voice Below/)
  click({folio:'log'})
  assert.match(view(),/Bestiary/)
})

test('offline unlocks appear in the report only once',()=>{
  const {mock,click,element,handlers,run,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({route:'veilDust'})
  handlers.pagehide();run(120000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Titles unlocked · Apprentice/)
  assert.ok(read().honours.craft)
  handlers.pagehide();run(120000);handlers.pageshow()
  assert.doesNotMatch(element('dialog').innerHTML,/Titles unlocked · Apprentice/)
})
for(const width of [375,1440])test('Heroic difficulty preview and chest at '+width,()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'dungeons'})
  const before=read().active
  click({difficulty:'heroic'})
  const view=()=>element('dungeons').innerHTML
  assert.match(view(),/Clear Hollowdeep Mine on Normal/)
  assert.match(view(),/Last Judgment/)
  assert.doesNotMatch(view(),/undefined|NaN/)
  click({loot:'heroic_bellvault'})
  assert.match(element('dialog').innerHTML,/Thirteenth Bell/)
  click({difficulty:'normal'})
  assert.doesNotMatch(view(),/Last Judgment/)
  assert.equal(read().active,before)
})
for(const width of [375,1440])test('combat forecast is read-only at '+width,()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({hunt:'vale'})
  const before=read()
  click({forecast:'vale'})
  assert.match(element('dialog').innerHTML,/Average kills/)
  assert.deepEqual(read(),before)
})
for(const width of [375,1440])test('salvage, upgrade and reforge from Inventory at '+width,()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  const s=read()
  s.copper=20000
  Object.assign(s.items,{vesperRing:2,copperBar:1,veilDust:2,lumenShard:1,cut_copper:1})
  mock.localStorage.setItem(SAVE_KEY,JSON.stringify(s))
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'inventory'})
  click({item:'vesperRing'})
  assert.match(element('details').innerHTML,/Upgrade &amp; reforge/)
  click({breakGear:'vesperRing'})
  click({commitForge:'yes'})
  assert.equal(read().items.forgeScale,5)
  click({temper:'vesperRing'})
  assert.match(element('dialog').innerHTML,/Confirm upgrade/)
  click({commitForge:'yes'})
  click({temper:'vesperRing',finish:'keen'})
  click({commitForge:'yes'})
  assert.equal(read().tempering.vesperRing.finish,'keen')
  assert.doesNotMatch(element('dialog').innerHTML,/undefined|NaN/)
})
for(const width of [375,1440])test('Northroad map, encounters and Court guide at '+width,()=>{
  const {mock,element,click}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  for(const p of mock.IthraData.frontier){
    click({preview:p.key})
    const view=()=>element('hunts').innerHTML
    assert.match(view(),/northAtlas.png/)
    assert.doesNotMatch(view(),/mapPin capital|undefined|NaN/)
    assert.ok(view().includes(p.town))
    for(const tab of ['work','explore','buy','rep','hunts']){
      click({regionTab:tab,area:p.key})
      assert.doesNotMatch(view(),/undefined|NaN/)
    }
    assert.ok(view().includes(p.hunts[5][1]))
  }
  click({page:'dungeons'})
  assert.match(element('dungeons').innerHTML,/The Sunless Court/)
  assert.match(element('dungeons').innerHTML,/A Sun Below/)
  click({loot:'court'})
  assert.match(element('dialog').innerHTML,/Heart of Totality/)
})

for(const width of [390,1440])test('portable endgame navigation at '+width,()=>{
  const {mock,element,click,read}=page('ranger','marksman')
  mock.window.innerWidth=width
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'journey'})
  assert.match(element('journey').innerHTML,/Next objectives/)
  click({page:'legacy'})
  click({legacy:'tab',lgKey:'stable'})
  assert.match(element('legacy').innerHTML,/Lantern pony/)
  click({page:'raids'})
  click({raid:'select',value:'flood'})
  assert.match(element('raids').innerHTML,/The Mirefather/)
  assert.equal(read().raids.focus,'flood')
})

test('every destination from the old menu is still one or two clicks away',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  let shown=element('nav').innerHTML
  for(const place of [{page:'dungeons'},{page:'inventory'},{page:'city',stall:'quests'},{page:'journey'}]){
    click(place)
    assert.equal(element('places').hidden,false)
    assert.match(element('places').innerHTML,/aria-current="page"/)
    shown+=element('places').innerHTML
  }
  for(const key of ['hunts','home','woodcutting','mining','fishing','herbalism','carpentry','smithing','cooking','alchemy','jewels','enchanting',
    'dungeons','raids','inventory','equipment','workshop','journey','classes','mastery','guild','legacy','journal','settings'])assert.match(shown,new RegExp('data-page="'+key+'"'),key)
  for(const key of ['quests','forge','goods','training'])assert.match(shown,new RegExp('data-stall="'+key+'"'),key)
  for(const key of ['orders','charters','house','pets'])assert.match(shown,new RegExp('data-wing="'+key+'"'),key)
  for(const key of ['guide','patches','admin'])assert.match(shown,new RegExp('data-command="'+key+'"'),key)
  for(const text of ['id="place-world"','id="saveNow"','data-find-game','data-page="armory"','data-page="finds"','data-page="awards"','data-page="stats"','data-page="unlocks"','data-page="rates"'])assert.ok(shown.includes(text),text)
  click({page:'mining'})
  assert.equal(element('places').hidden,true)
})

test('the scene keeps showing the running activity while another page is open',()=>{
  const {mock,element,click,run}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'woodcutting'})
  click({route:'log_ash'})
  run(1000)
  assert.match(element('scene').innerHTML,/wood-tree_ash|workpiece/)
  assert.equal(element('nowbar').dataset.hue,'woodcutting')
  click({page:'fishing'})
  assert.match(element('fishing').innerHTML,/workGrid/)
  assert.equal(element('nowbar').dataset.hue,'woodcutting')
  assert.match(element('current').textContent,/Chop Ash/)
  click({page:'skills'})
  assert.match(element('skills').innerHTML,/data-hue="woodcutting" class="training"/)
})

test('profession cards show rates, the next unlock and later unlocks',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  for(const [key,attr] of [['woodcutting','data-resource'],['mining','data-vein'],['fishing','data-shoal'],['herbalism','data-bench'],['smithing','data-pattern'],['cooking','data-dish'],['enchanting','data-resource']]){
    click({page:key})
    const html=element(key).innerHTML
    assert.match(html,/workGrid/,key)
    assert.match(html,/XP\/h/,key)
    assert.match(html,/Unlocks at level/,key)
    assert.ok(html.includes('class="workCard" '+attr),key)
    assert.doesNotMatch(html,/NaN|undefined|Infinity/,key)
  }
})

test('set amounts stop on their own or continue into the queue, and refuse what cannot run',()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'woodcutting'})
  click({runFor:'log_ash',times:'10'})
  assert.equal(read().active,'log_ash')
  assert.deepEqual(read().queue,[{id:'log_ash',left:10}])
  run(60000)
  assert.equal(read().counts.log_ash,10)
  assert.equal(read().running,false)
  assert.deepEqual(read().queue,[])
  for(const x of [{runFor:'log_ember',times:'10'},{runFor:'log_ash',times:'0'},{runFor:'log_ash',times:'1.5'},{runFor:'nowhere',times:'5'}]){
    click(x)
    assert.deepEqual(read().queue,[])
    assert.equal(read().running,false)
  }
  assert.ok(element('toast'))
})

test('every tab opens its page in place and never a pop-up',()=>{
  const {mock,element,click,run,read}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'woodcutting'})
  click({route:'log_ash'})
  for(const start of [{page:'journey'},{page:'inventory'},{page:'dungeons'},{page:'city',stall:'quests'}]){
    click(start)
    const tabs=[...element('places').innerHTML.matchAll(/<button ([^>]*)>/g)].map(m=>m[1])
    assert.ok(tabs.length>3)
    for(const tab of tabs){
      const dataset=Object.fromEntries([...tab.matchAll(/data-(\w+)="([^"]*)"/g)].map(m=>[m[1],m[2]]))
      assert.ok(dataset.page||dataset.world,tab)
      click(dataset)
      assert.ok(!element('dialog').open,tab)
    }
  }
  for(const [key,text] of [['awards',/honourList/],['stats',/Woodcutting statistics/],['unlocks',/unlocks/],['rates',/Session rates/],['armory',/Loot guide/],['finds',/Loot history/]]){
    if(key==='stats')click({page:'woodcutting'})
    click({page:key})
    assert.equal(element('records').hidden,false)
    assert.match(element('records').innerHTML,text)
    assert.ok(element('places').innerHTML.includes('data-page="'+key+'" class="active"'),key)
  }
  click({page:'stats'})
  click({recordSkill:'mining'})
  assert.match(element('records').innerHTML,/Mining statistics/)
  run(30000)
  assert.equal(read().active,'log_ash')
  assert.equal(read().running,true)
  assert.match(element('records').innerHTML,/Mining statistics/)
  click({page:'mining'})
  assert.equal(element('records').hidden,true)
})
test('the combat log always holds five rows and long waits skip the seconds',()=>{
  const hunts=fs.readFileSync(new URL('../dist/js/ui/hunts.js',import.meta.url),'utf8')
  assert.match(hunts,/logLine blank/)
  const pace=fs.readFileSync(new URL('../dist/js/ui/pace.js',import.meta.url),'utf8')
  const coarse=new Function('timeText','return '+pace.match(/function coarseTime[\s\S]*?\n}/)[0])(ms=>Math.floor(ms/3600000)+'h '+Math.floor(ms/60000)%60+'m')
  assert.equal(coarse(3904*3600000+51*60000),'162d 16h')
  assert.equal(coarse(48*3600000),'2d')
  assert.equal(coarse(2*3600000+5*60000+9000),'2h 5m')
})

test('players never see or reach the admin tools',()=>{
  const {mock,element,click,read,handlers}=page('ranger','marksman',false,false)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'settings'})
  assert.equal(element('adminButton').hidden,true)
  assert.doesNotMatch(element('settings').innerHTML,/admin|debug|lockTools/i)
  let stopped=false
  handlers.keydown({key:'F8',preventDefault(){stopped=true}})
  assert.equal(stopped,false)
  const before=read().items.copperOre
  for(const ask of [{command:'admin'},{command:'debug'},{command:'debug-copy'},{edit:'give',key:'copperOre'}])click(ask)
  assert.ok(!element('adminBox').open)
  assert.equal(mock.localStorage.getItem(SAVE_KEY+'.test'),null)
  assert.equal(read().items.copperOre,before)
})
test('the tools can be hidden again, leaving the test copy first',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  assert.equal(element('adminButton').hidden,false)
  click({command:'debug-copy'})
  assert.equal(element('debugBadge').hidden,false)
  click({page:'settings'})
  click({command:'lockTools'})
  assert.equal(element('debugBadge').hidden,true)
  assert.equal(element('adminButton').hidden,true)
  assert.equal(mock.localStorage.getItem('ithra.keeper'),'no')
  click({page:'settings'})
  assert.doesNotMatch(element('settings').innerHTML,/admin/i)
})

test('dungeons are bars that open on click and stay open when redrawn',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'dungeons'})
  const bars=()=>[...element('dungeons').innerHTML.matchAll(/data-run-fold="(\w+)" aria-expanded="(\w+)"/g)].map(m=>[m[1],m[2]])
  assert.ok(bars().length>4)
  assert.ok(bars().every(([,open])=>open==='false'))
  assert.equal(element('dungeons').innerHTML.match(/class="runBody" hidden/g).length,bars().length)
  const id=bars()[1][0],attrs={'aria-expanded':'false'},panel={hidden:true}
  const bar={dataset:{runFold:id},hasAttribute:()=>false,getAttribute:k=>attrs[k],setAttribute:(k,v)=>{attrs[k]=v},nextElementSibling:panel}
  click.on(bar)
  assert.deepEqual([attrs['aria-expanded'],panel.hidden],['true',false])
  click({page:'dungeons'})
  assert.deepEqual(bars().filter(([,open])=>open==='true').map(([key])=>key),[id])
  click.on(bar)
  assert.equal(panel.hidden,true)
})

test('quests are bars that keep their buttons in view and open on click',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  const bars=()=>[...element('city').innerHTML.matchAll(/data-quest-fold="([\w-]+)" aria-expanded="(\w+)"/g)].map(m=>[m[1],m[2]])
  click({page:'city',stall:'forge'})
  const shop=element('city').innerHTML,[key]=bars()[0]
  assert.ok(bars().every(([,open])=>open==='false'))
  assert.ok(shop.indexOf('data-verb="accept"')<shop.indexOf('class="questBody" hidden'))
  const attrs={'aria-expanded':'false'},panel={hidden:true}
  const bar={dataset:{questFold:key},hasAttribute:()=>false,getAttribute:k=>attrs[k],setAttribute:(k,v)=>{attrs[k]=v},parentElement:{nextElementSibling:panel}}
  click.on(bar)
  assert.deepEqual([attrs['aria-expanded'],panel.hidden],['true',false])
  click({page:'city',stall:'forge'})
  assert.deepEqual(bars().filter(([,open])=>open==='true').map(([id])=>id),[key])
  click({page:'city',stall:'quests'})
  assert.equal(bars()[0].join(),'road,false')
  assert.equal(bars().filter(([,open])=>open==='true').length,1)
})

test('the slot panel opens on the class weapon and lists only wearable gear',()=>{
  const {mock,element,click}=page('vanguard','reaver')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'equipment'})
  assert.match(element('slotDetails').innerHTML,/<h2>Main hand/)
  assert.doesNotMatch(element('slotDetails').innerHTML.split('class="spareGear"')[0],/Requires (Ranger|Arcanist)/)
  click({slot:'ranged'})
  assert.match(element('slotDetails').innerHTML,/Vanguards don’t use this slot/)
  assert.doesNotMatch(element('slotDetails').innerHTML,/Where to find more/)
})

test('accepted quests stay in view on every page and lead to their work',()=>{
  const {mock,element,click}=page('ranger','marksman')
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  click({page:'city',stall:'quests'})
  const [,id]=/data-quest="(\w+)" data-verb="accept"/.exec(element('city').innerHTML)||/data-verb="accept"[^>]*data-quest="(\w+)"/.exec(element('city').innerHTML)
  click({quest:id,verb:'accept',board:'yes'})
  for(const next of ['equipment','settings','mining']){
    click({page:next})
    assert.match(element('tracker').innerHTML,/class="tracked/)
    assert.equal(element('tracker').hidden,false)
  }
})

test('places in the menu unfold one at a time and fold on a second click',()=>{
  const {mock,element,click}=page('ranger','marksman'),said={}
  element('rail').classList.contains=()=>false
  for(const key of ['world','bag','town','hero'])element('place-'+key).setAttribute=(name,v)=>{said[key]=v}
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),vm.createContext(mock))
  assert.match(element('nav').innerHTML,/id="sub-world" hidden>.*data-page="fort" data-sub="world\/fort"/)
  // Skills already have their own row, so no place lists them again.
  assert.equal([...element('nav').innerHTML.matchAll(/data-page="(hunts|home)"/g)].length,2)
  click({page:'mining'})
  click({world:'yes',foldPlace:'world'})
  assert.deepEqual([element('sub-world').hidden,said.world,element('hunts').hidden],[false,'true',false])
  click({page:'inventory',foldPlace:'bag'})
  assert.deepEqual([element('sub-world').hidden,element('sub-bag').hidden,element('inventory').hidden],[true,false,false])
  click({page:'inventory',foldPlace:'bag'})
  assert.deepEqual([element('sub-bag').hidden,element('inventory').hidden],[true,false])
  // On a phone the drawer stays open and the page behind does not change.
  element('rail').classList.contains=()=>true
  click({world:'yes',foldPlace:'world'})
  assert.deepEqual([element('sub-world').hidden,element('inventory').hidden],[false,false])
})
