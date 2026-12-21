// Lightweight DOM doubles exercise the real UI handlers in both entry modes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import '../dist/data/skills.js'
import '../dist/data/classes.js'
import '../dist/data/items.js'
import '../dist/data/monsters.js'
import '../dist/data/zones.js'
import '../dist/data/actions.js'
import { SAVE_KEY, decodeSave, encodeSave } from '../dist/js/core/save.js'

function page(){
  const nodes={},handlers={},storage=new Map()
  function element(id) {
    return nodes[id]??={id,style:{setProperty(){}},parentNode:{setAttribute(){}},dataset:{},
      classList:{toggle(){}},hasAttribute:()=>false,focus(){},select(){},setAttribute(){},
      showModal(){this.open=true},close(){this.open=false}}
  }
  const listen=(e,fn)=>{handlers[e]=fn}
  let clock=1_000_000, frame
  const mock={
    document:{body:element('body'),getElementById:element,querySelectorAll:()=>[],addEventListener:listen},
    window:{addEventListener:listen,scrollTo(){}},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame:fn=>{frame=fn},Date:class extends Date {static now(){return clock}},
    TextDecoder,TextEncoder,atob,btoa,setTimeout:()=>0,clearTimeout(){},
    IthraData:globalThis.IthraData
  }
  function click(dataset,id=''){
    handlers.click({target:{closest:()=>({dataset,id,hasAttribute:()=>false})}})
  }
  return {mock,element,click,run:ms=>{clock+=ms;frame()},handlers,
    read:()=>JSON.parse(storage.get(SAVE_KEY))}
}
for(const mode of ['file','modules']){
  test(mode+' start, pause, level up, export, settings, resume, import and reset',async()=>{
    const {mock,element,click,run,handlers,read}=page()
    if(mode==='file'){
      const context=vm.createContext(mock)
      for(const src of ['data/skills.js','data/classes.js','data/items.js','data/monsters.js','data/zones.js','data/actions.js','js/local.js']){
        vm.runInContext(fs.readFileSync('dist/'+src,'utf8'),context)
      }
    }else{
      Object.assign(globalThis,mock)
      await import('../dist/js/main.js')
    }
    assert.equal(read().active,null)
    click({route:'scout'})
    run(21000);click({},'pause')
    assert.equal(read().xp.wayfinding,84)
    assert.equal(element('level').innerHTML,'2 <em>/ 99</em>')
    click({page:'settings'})
    handlers.change({target:{dataset:{option:'cap'},value:'1'}})
    assert.equal(read().options.cap,1)
    click({command:'export'})
    const code=element('code').value
    assert.deepEqual(decodeSave(code,globalThis.IthraData),read())
    click({},'pause')
    handlers.pagehide();run(7200000);handlers.pageshow()
    assert.equal(read().items.note,1207)
    assert.match(element('dialog').innerHTML,/Welcome back/)
    click({command:'import'})
    element('code').value='bad'
    click({command:'apply'})
    assert.equal(read().items.note,1207)
    element('code').value=code;click({command:'apply'})
    assert.equal(read().items.note,7)
    assert.equal(read().running,false)
    click({command:'reset'});element('confirm').value='NO';click({command:'erase'})
    assert.equal(read().items.note,7)
    element('confirm').value='RESET';click({command:'erase'})
    assert.equal(read().items.note,0)
    assert.equal(read().options.cap,12)
  })
}

test('combat HUD follows attacks, zone changes, rewards and the journal',()=>{
  const {mock,element,click,run,read}=page()
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  assert.match(element('classes').innerHTML,/Choose your class/)
  click({role:'ranger',job:'marksman'})
  assert.match(element('hunts').innerHTML,/Choose your starting zone/)
  click({hunt:'vale'})
  run(1600)
  assert.equal(element('enemyHP').textContent,'8 / 18')
  run(500)
  assert.equal(element('hitPlayer').textContent,'Dodge')
  assert.equal(element('playerHP').textContent,'50 / 50')
  run(1100)
  assert.equal(element('hitFoe').textContent,'Miss')
  run(1000)
  assert.equal(element('playerHP').textContent,'47 / 50')
  assert.equal(element('playerBox').dataset.pulse,'a')
  assert.equal(element('takenDps').textContent,'0.71 DPS')
  run(2200)
  assert.equal(element('enemyHP').textContent,'0 / 18')
  assert.equal(element('dealtDps').textContent,'2.81 DPS')
  click({},'fightToggle')
  assert.equal(element('huntCount').textContent,'1')
  click({command:'log'})
  assert.match(element('dialog').innerHTML,/Wolf pelt/)
  click({},'map')
  click({hunt:'reach'})
  assert.match(element('hunts').innerHTML,/Bristle Boar/)
  assert.equal(element('enemyHP').textContent,'24 / 24')
  click({page:'journal'})
  run(4800)
  assert.match(element('journal').innerHTML,/42 \/ 83 XP/)
  click({page:'back'})
  click({},'pause')
  assert.equal(read().items.tusk,1)
  assert.equal(element('huntCount').textContent,'1')
})

test('inventory search, equipment, swapping rings, and return to hunting',()=>{
  const {mock,element,click,run,read,handlers}=page()
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({role:'ranger',job:'marksman'})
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
  const {mock,element,click,run,read}=page()
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({role:'arcanist',job:'storm'})
  click({hunt:'reach'})
  assert.equal(read().size,3)
  run(2200)
  assert.match(element('combatLog').innerHTML,/Thunderfall ×3/)
  assert.match(element('cooldown').textContent,/6.6s/)
  click({size:'1'})
  assert.equal(read().size,1)
  assert.equal(read().hunt.others.length,0)
  click({page:'classes'})
  click({role:'vanguard',job:'duelist'})
  assert.equal(read().role,'vanguard')
  assert.match(element('hunts').innerHTML,/Sundering Blow/)
})

test('previewing zones does not interrupt combat, and switching monsters updates the arena',()=>{
  const {mock,element,click,run,read}=page()
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({role:'arcanist',job:'storm'})
  click({hunt:'vale'})
  click({},'map')
  click({preview:'downs'})
  assert.match(element('hunts').innerHTML,/data-hunt="bandit" disabled/)
  assert.equal(read().active,'vale')
  run(600000)
  assert.doesNotMatch(element('hunts').innerHTML,/data-hunt="bandit" disabled/)
  click({hunt:'bandit'})
  assert.match(element('hunts').innerHTML,/Road Bandit ×3/)
  run(20000)
  click({},'map')
  click({hunt:'kobold'})
  assert.match(element('hunts').innerHTML,/art\/kobold.png/)
  assert.equal(read().zone,'downs')
  assert.equal(read().target,'kobold')
  assert.equal(read().counts.kobold,0)
  assert.ok(read().counts.bandit>0)
  click({page:'equipment'})
  click({page:'journal'})
  assert.match(element('journal').innerHTML,/Hunt kobolds/)
})

test('loot odds, offline prize highlights and persistent loot history',()=>{
  const {mock,element,click,run,read,handlers}=page()
  const context=vm.createContext(mock)
  vm.runInContext(fs.readFileSync('dist/js/local.js','utf8'),context)
  click({role:'arcanist',job:'storm'})
  click({loot:'vale'})
  assert.match(element('dialog').innerHTML,/Howling Longbow/)
  assert.match(element('dialog').innerHTML,/0.005%/)
  assert.doesNotMatch(element('dialog').innerHTML,/Legendary/)
  click({loot:'lich'})
  assert.match(element('dialog').innerHTML,/Legendary/)
  assert.match(element('dialog').innerHTML,/0.002%/)
  click({hunt:'vale'})
  handlers.pagehide();run(43200000);handlers.pageshow()
  assert.match(element('dialog').innerHTML,/Welcome back/)
  assert.match(element('dialog').innerHTML,/prize tier/)
  const finds=read().finds
  assert.ok(finds.length>0)
  click({command:'log'})
  assert.ok(element('dialog').innerHTML.includes(mock.IthraData.items[finds[0]].name))
})
