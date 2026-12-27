import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

for(const [,file] of fs.readFileSync('dist/index.html','utf8').matchAll(/src="(data\/[^"?]+)/g))await import('../dist/'+file)
const {icon}=await import('../dist/js/ui/common.js')
const {hasBowArt}=await import('../dist/js/ui/bowArt.js')
const {hasRelicArt}=await import('../dist/js/ui/relicArt.js')
const {hasJewelArt}=await import('../dist/js/ui/jewelArt.js')
const {hasArmoryArt}=await import('../dist/js/ui/armoryArt.js')
const {hasWornArt}=await import('../dist/js/ui/wornArt.js')
const {gearIcon}=await import('../dist/js/ui/gearIcons.js')
const d=globalThis.IthraData
const bows=Object.entries(d.items).filter(([,item])=>item.slot==='ranged')

test('every bow and crossbow has its own pixel sprite',()=>{
  assert.equal(bows.length,50)
  const seen=new Map()
  for(const [id,item] of bows){
    assert.ok(hasBowArt(id),id+' has no design')
    const art=icon(item.icon,40)
    assert.match(art,/^<svg width="40" height="40" viewBox="0 0 18 18" shape-rendering="crispEdges"/,id)
    assert.doesNotMatch(art,/undefined|NaN/,id)
    assert.equal(seen.get(art),undefined,id+' repeats '+seen.get(art))
    seen.set(art,id)
  }
})
test('every cloak, trinket, ring and necklace has its own pixel sprite',()=>{
  const items=Object.entries(d.items).filter(([,item])=>['back','trinket','ring','neck'].includes(item.slot))
  assert.equal(items.length,152)
  const seen=new Map()
  for(const [id,item] of items){
    const art=icon(item.icon,40)
    if(!hasRelicArt(id)&&!hasJewelArt(id))assert.match(art,/viewBox="0 0 16 16"/,id+' uses the smooth fallback')
    else assert.match(art,/^<svg width="40" height="40" viewBox="0 0 18 18" shape-rendering="crispEdges"/,id)
    assert.doesNotMatch(art,/undefined|NaN/,id)
    assert.equal(seen.get(art),undefined,id+' repeats '+seen.get(art))
    seen.set(art,id)
  }
  for(const slot of ['back','trinket','ring','neck'])assert.match(gearIcon(slot),/^<svg/,slot)
})
test('helmets are unique and no main-hand weapon uses a smooth fallback',()=>{
  const seen=new Map()
  for(const [id,item] of Object.entries(d.items)){
    if(!['head','main'].includes(item.slot))continue
    const art=icon(item.icon,40)
    assert.doesNotMatch(art,/undefined|NaN|viewBox="0 0 48 48"/,id)
    if(item.slot==='head')assert.ok(hasArmoryArt(id),id+' has no design')
    if(!hasArmoryArt(id))continue
    assert.match(art,/viewBox="0 0 18 18"/,id)
    assert.equal(seen.get(art),undefined,id+' repeats '+seen.get(art))
    seen.set(art,id)
  }
  assert.equal(seen.size,105)
  for(const slot of ['head','main'])assert.match(gearIcon(slot),/^<svg/,slot)
})
test('no equipment uses a smooth shape and worn pieces, staffs and wands are unique',()=>{
  const seen=new Map(),slots=['chest','hands','feet','legs','shoulders','off']
  let worn=0
  for(const [id,item] of Object.entries(d.items)){
    if(!item.slot)continue
    const art=icon(item.icon,40)
    assert.match(art,/^<svg/,id)
    assert.doesNotMatch(art,/undefined|NaN|viewBox="0 0 48 48"/,id)
    if(hasWornArt(id)){worn++;assert.ok(slots.includes(item.slot),id)}
    if(!hasWornArt(id)&&!/Staff|Wand/.test(item.weaponType||''))continue
    assert.equal(seen.get(art),undefined,id+' repeats '+seen.get(art))
    seen.set(art,id)
  }
  assert.equal(worn,110)
  for(const slot of slots)assert.match(gearIcon(slot),/viewBox="0 0 18 18"/,slot)
})
test('every piece of equipment has its own picture',()=>{
  const seen=new Map()
  for(const [id,item] of Object.entries(d.items)){
    if(!item.slot)continue
    const art=icon(item.icon,40)
    assert.equal(seen.get(art),undefined,id+' repeats '+seen.get(art))
    seen.set(art,id)
  }
})
test('bow recipes and the empty ranged slot use the new art',()=>{
  for(const [id,item] of bows)if(d.actions[id])assert.equal(icon(d.actions[id].icon,40),icon(item.icon,40),id)
  assert.equal(gearIcon('ranged'),icon('gear-bow',40))
})
test('other weapons keep their icons',()=>{
  for(const item of Object.values(d.items))if(item.slot&&item.slot!=='ranged')assert.match(icon(item.icon,40),/^<svg[\s\S]+<\/svg>$/,item.name)
})
test('every skill shows a detailed menu icon and every region map exists',async()=>{
  const {existsSync}=await import('node:fs')
  for(const [id,skill] of Object.entries(d.skills)){
    assert.equal(skill.icon,'ui-'+id)
    assert.match(icon(skill.icon,28),/class="emblem(38|Art)"/,id)
  }
  for(const name of ['helm','save','seal','ui-woodcutting','ui-herbalism','ui-carpentry','ui-alchemy','ui-enchanting']){
    const file=icon(name,28).match(/src="([^"]+)"/)[1]
    assert.ok(existsSync('dist/'+file),file)
  }
  for(const name of ['heart','east','north'])assert.ok(existsSync('dist/art/'+name+'Atlas.png'))
})
test('each hero holds the equipped weapon and has a work animation for every profession',async()=>{
  const {heroFrames,heroPortrait}=await import('../dist/js/ui/heroArt.js')
  const count=art=>art.split('<svg').length-1
  for(const role of Object.keys(d.classes)){
    const seen=new Set()
    const slot=role==='ranger'?'ranged':'main'
    for(const [id,item] of Object.entries(d.items)){
      if(item.slot!==slot||item.weaponRole&&item.weaponRole!==role)continue
      const art=heroPortrait(d,role,{[slot]:id})
      assert.doesNotMatch(art,/undefined|NaN/,id)
      assert.ok(!seen.has(art),role+' holds nothing new for '+id)
      seen.add(art)
      assert.ok(count(heroFrames(d,role,{[slot]:id}))>1,id)
    }
    for(const skill of Object.keys(d.skills)){
      if(skill==='adventuring')continue
      const frames=heroFrames(d,role,{},skill)
      assert.ok([2,4].includes(count(frames)),skill)
      assert.doesNotMatch(frames,/undefined|NaN/)
    }
  }
  const shield=Object.keys(d.items).find(id=>d.items[id].slot==='off')
  assert.notEqual(heroPortrait(d,'vanguard',{off:shield}),heroPortrait(d,'vanguard',{}))
  assert.equal(heroPortrait(d,'ranger',{}),heroPortrait(d,'ranger',{ranged:'bow'}))
  assert.equal(count(heroFrames(d,null,{})),2)
})
test('every tool tier looks different in the hero\'s hands',async()=>{
  const {heroFrames}=await import('../dist/js/ui/heroArt.js')
  for(const [skill,tool] of Object.entries(d.tools)){
    const looks=tool.tiers.map((_,tier)=>heroFrames(d,'vanguard',{},skill,tier))
    for(const art of looks)assert.doesNotMatch(art,/undefined|NaN/,skill)
    assert.equal(new Set(looks).size,8,skill)
    // Only colours change, so arms and tools keep their shape.
    assert.equal(new Set(looks.map(art=>art.match(/<svg/g).length)).size,1)
  }
  assert.equal(heroFrames(d,'vanguard',{},'wayfinding',0),heroFrames(d,'vanguard',{},'wayfinding'))
})
test('every armour piece shows on the hero, alone and mixed',async()=>{
  const {heroFrames,heroPortrait,heroWork}=await import('../dist/js/ui/heroArt.js')
  const slots=['head','shoulders','back','chest','hands','legs','feet']
  for(const role of Object.keys(d.classes)){
    const bare=heroPortrait(d,role,{}),sets={}
    for(const [id,t] of Object.entries(d.items)){
      if(!slots.includes(t.slot)||t.role&&t.role!==role)continue
      const art=heroPortrait(d,role,{[t.slot]:id})
      assert.doesNotMatch(art,/undefined|NaN/,id)
      assert.notEqual(art,bare,role+' looks the same in '+id)
      if(t.role&&t.set)(sets[t.set]??={})[t.slot]=id
    }
    const looks=Object.values(sets).filter(gear=>gear.chest)
    assert.equal(looks.length,5)
    assert.equal(new Set(looks.map(gear=>heroPortrait(d,role,gear))).size,5)
    // Tall crests and wide shoulders must fit in every frame of every pose.
    for(const gear of looks)for(const skill of ['',...Object.keys(heroWork)])assert.doesNotMatch(heroFrames(d,role,gear,skill),/undefined|NaN/)
    const [one,two]=looks
    const mixed=heroPortrait(d,role,{...one,head:two.head})
    assert.ok(![one,two].map(gear=>heroPortrait(d,role,gear)).includes(mixed))
  }
})
test('gear previews show the change before equipping',async()=>{
  const {tryOnView,showsOnHero,tryTile,setLook}=await import('../dist/js/ui/tryOn.js')
  for(const role of Object.keys(d.classes)){
    const s={role,equipped:{},loadouts:{},xp:{adventuring:0}},before=JSON.stringify(s)
    for(const [id,t] of Object.entries(d.items)){
      const view=tryOnView(s,d,id)
      assert.doesNotMatch(view,/undefined|NaN/,id)
      assert.equal(!!view,showsOnHero(s,d,id))
      assert.equal(tryTile(s,d,id,38).includes('data-try'),!!view)
      if(!t.slot||['ring','neck','trinket'].includes(t.slot))assert.equal(view,'')
      if(['head','back','chest'].includes(t.slot))assert.match(view,/With it/)
    }
    assert.match(tryOnView({...s,equipped:{chest:'vault_vanguard_chest'}},{...d},'vault_vanguard_chest'),role==='vanguard'?/Worn now/:/Vanguard · Now/)
    assert.equal(JSON.stringify(s),before)
  }
  for(const set of Object.values(d.gearSets))assert.doesNotMatch(setLook({role:'ranger',equipped:{}},d,set),/undefined|NaN/)
  assert.equal(showsOnHero({role:null,equipped:{}},d,Object.keys(d.items).find(id=>d.items[id].slot==='head'&&!d.items[id].role)),false)
})
test('arms keep their length while working',async()=>{
  const {heroWork}=await import('../dist/js/ui/heroArt.js')
  for(const [skill,[,poses]] of Object.entries(heroWork))for(const [x,y] of poses){
    const reach=Math.hypot(x,y)
    assert.ok(reach>=5&&reach<=6.75,skill+' reach '+reach)
  }
})
test('dungeon and later zone scenes share one pixel scale and palette size',()=>{
  const halls=Object.values(d.dungeons).filter(a=>!a.heroic&&!a.siege)
  assert.equal(halls.length,6)
  assert.equal(new Set(halls.map(a=>a.art)).size,6)
  const lands=['shoal','crag','nave','rime','briarwild','cinder','zenith'].map(id=>d.zones[id])
  for(const a of [...halls,...lands]){
    const png=fs.readFileSync('dist/art/'+a.art+'.png')
    assert.equal(png.readUInt32BE(16),480,a.name)
    const at=png.indexOf('PLTE')
    assert.ok(at>0&&png.readUInt32BE(at-4)/3<=40,a.name+' colours')
  }
  for(const a of Object.values(d.dungeons).filter(a=>a.heroic&&!a.siege))assert.ok(halls.some(b=>b.art===a.art),a.name)
  assert.equal(d.zones.grove.art,'grove')
})
test('regular zone enemies use the detailed creature canvas',()=>{
  const ids=Object.values(d.zones).flatMap(z=>z.hunts.filter(id=>z.march||z.north||!d.monsters[id].boss))
  assert.equal(ids.length,58)
  for(const id of ids){
    const png=fs.readFileSync('dist/art/'+d.monsters[id].art+'.png')
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[72,68],id)
  }
})
test('rare, Cellar, Court and Larkhold enemies and Vesper use the detailed creature canvas',()=>{
  const rares=Object.values(d.actions).filter(a=>a.foe?.rare&&(d.zones[a.zone].march||d.zones[a.zone].north)).map(a=>a.foe.art)
  const rooms=['cellar','court','siege1','siege2','siege3'].flatMap(id=>d.dungeons[id].rooms.map(r=>r.art))
  const arts=new Set([...rares,...rooms,'vesper'])
  assert.equal(rares.length,7)
  for(const art of arts){
    const png=fs.readFileSync('dist/art/'+art+'.png')
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[72,68],art)
  }
})
