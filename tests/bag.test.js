import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
for(const [,path] of html.matchAll(/src="(data\/[^"?]+)/g))await import('../dist/'+path)
const {fresh,restore,encodeSave,decodeSave}=await import('../dist/js/core/save.js')
const {createGame}=await import('../dist/js/core/game.js')
const {createBus}=await import('../dist/js/core/events.js')
const d=globalThis.IthraData
const nodes={}
const node=id=>nodes[id]??={id,open:false,dataset:{},style:{},classList:{toggle(){}},focus(){},showModal(){this.open=true},close(){this.open=false}}
globalThis.document={getElementById:node,querySelectorAll:()=>[]}
const {toolClick,clearTools}=await import('../dist/js/ui/organizer.js')
const inventory=await import('../dist/js/ui/inventory.js')
const attribute=(markup,name)=>markup.match(new RegExp(name+'="([^"]*)"'))?.[1]

test('a tab made from Move to tab files that item and the save reloads',()=>{
  const s=fresh(d,0)
  clearTools()
  const press=dataset=>toolClick({dataset},s,d,{},()=>{})
  s.tabs=[{name:'Old',items:['bow']}]
  press({fileItem:'bow'})
  const filing=attribute(node('dialog').innerHTML,'data-filing')
  assert.equal(filing,'bow')
  press({tabEdit:'-1',filing})
  node('tabTitle').value='Bows'
  press({tabSave:'-1',filing:attribute(node('dialog').innerHTML,'data-filing')})
  assert.deepEqual(s.tabs,[{name:'Old',items:[]},{name:'Bows',items:['bow']}])
  assert.deepEqual(decodeSave(encodeSave(s),d).tabs,s.tabs)
})
test('saves broken by the old tab button repair without losing anything else',()=>{
  const s=fresh(d,0),good=fresh(d,0)
  s.items.pelt=good.items.pelt=7
  good.tabs=[{name:'Gems',items:['pelt']},{name:'Gear',items:[]}]
  s.tabs=[{name:'Gems',items:['${id}','pelt']},{name:'Gear',items:['${id}']}]
  assert.deepEqual(restore(JSON.stringify(s),d),good)
  // Any other unknown item still counts as damage.
  for(const items of [['nonsense'],'${id}',null,['pelt','pelt']]){
    s.tabs=[{name:'Gems',items}]
    assert.throws(()=>restore(JSON.stringify(s),d))
  }
})
test('each item belongs to one bag filter, and filters cover food and potions',()=>{
  const kinds=Object.values(d.items).map(inventory.itemKind)
  assert.deepEqual([...new Set(kinds)].sort(),['food','gear','materials','potions'])
  for(const kind of new Set(kinds))assert.match(html,new RegExp('data-filter="'+kind+'"'))
  const s=fresh(d,0)
  s.items.pelt=2;s.items.meal_crisp=3
  inventory.resetInventory()
  inventory.inventoryClick({dataset:{filter:'food'}},{},d)
  inventory.drawInventory(s,d)
  assert.match(node('bagGrid').innerHTML,/data-item="meal_crisp"/)
  assert.doesNotMatch(node('bagGrid').innerHTML,/data-item="(pelt|bow)"/)
})
test('item details offer the shop price and hide sales for protected items and plans',()=>{
  const s=fresh(d,0),game=createGame(s,d,createBus())
  const plan=Object.keys(d.items).find(id=>d.items[id].recipe)
  s.items.pelt=5;s.items[plan]=1
  inventory.resetInventory()
  const details=id=>{
    inventory.inventoryClick({dataset:{item:id}},game,d)
    inventory.drawInventory(s,d)
    return node('details').innerHTML
  }
  assert.match(details('pelt'),/data-trade="pelt" data-count="1"/)
  assert.match(details('pelt'),/data-trade="pelt" data-count="5"/)
  assert.doesNotMatch(details(plan),/data-trade/)
  assert.doesNotMatch(details('bow'),/data-trade/)
  assert.equal(game.trade('goods','pelt','sell',5),true)
  assert.equal(s.items.pelt,0)
  s.items.pelt=5;s.locked=['pelt']
  assert.doesNotMatch(details('pelt'),/data-trade/)
})
test('equipment lists owned pieces before folding away missing ones',()=>{
  const s=fresh(d,0)
  s.items.moon=1
  inventory.resetInventory()
  inventory.inventoryClick({dataset:{slot:'ring1'}},{},d)
  inventory.drawEquipment(s,d)
  const pane=node('slotDetails').innerHTML,fold=pane.indexOf('class="otherGear"')
  assert.ok(fold>0)
  assert.ok(pane.indexOf('data-wear="moon"')>0&&pane.indexOf('data-wear="moon"')<fold)
  assert.doesNotMatch(pane.slice(fold),/data-wear/)
  // Folding hides nothing: every other ring is still listed.
  const rings=Object.values(d.items).filter(i=>i.slot==='ring').length
  assert.equal((pane.match(/class="option /g)||[]).length,rings)
})
