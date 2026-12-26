import test from 'node:test'
import assert from 'node:assert/strict'
import { balance,combatScale } from '../dist/js/core/formulas.js'
import { combatGuide } from '../dist/js/ui/guides.js'

test('the combat guide has short sections that match the rules',()=>{
  const page=combatGuide(),points=[...page.matchAll(/<li>(.*?)<\/li>/g)].map(m=>m[1].replace(/<[^>]+>/g,''))
  assert.equal(page.match(/<section>/g).length,8)
  for(const point of points)assert.ok(point.length<=130,point)
  for(const n of [balance.regen,balance.victoryHeal,balance.rationPart,balance.restBelow])assert.ok(page.includes(Math.round(n*100)+'%'))
  for(const n of balance.eatAt.filter(Boolean))assert.ok(page.includes(n+'%'))
  const cells=[...page.matchAll(/<td>(?:<b>)?([^<]+)/g)].map(m=>m[1]),gaps=cells.slice(0,4),xp=cells.slice(4)
  gaps.forEach((gap,i)=>{
    const [low,high=99]=gap.match(/\d+/g).map(Number)
    for(const lead of [low,Math.min(high,30)])assert.equal(Math.round(combatScale({foe:{level:20}},20+lead)*100)+'%',xp[i])
  })
})

import { guideFor } from '../dist/js/ui/guides.js'
test('every page has a guide in short sections, and unknown pages use the last skill',()=>{
  const pages=['home','dungeons','alchemy','herbalism','cooking','fishing','mining','woodcutting','carpentry','enchanting','jewels','smithing','hall','guild','city','raids','legacy','classes','inventory','equipment']
  for(const page of pages){
    const [title,html]=guideFor(page,'hunts')
    assert.ok(title&&title!=='Combat guide',page)
    assert.doesNotMatch(html,/undefined|<p>/)
    assert.ok(html.match(/<section>/g).length>=2,page)
    for(const [,point] of html.matchAll(/<li>(.*?)<\/li>/g))assert.ok(point.replace(/<[^>]+>/g,'').length<=100,point)
  }
  assert.equal(guideFor('hunts','hunts')[0],'Combat guide')
  assert.equal(guideFor('settings','hunts')[0],'Combat guide')
  assert.equal(guideFor('settings','home')[0],'Adventuring guide')
  assert.equal(guideFor('journey','mining')[0],'Mining guide')
})

import { bagIsFull,capacity } from '../dist/js/systems/bags.js'
test('a bag needs a look when it is full or holds overflow',()=>{
  const d={bags:{base:2,tiers:[]}},s={bagBase:2,bagTier:0,items:{a:1,b:0},overflow:{}}
  assert.equal(capacity(s,d),2)
  assert.equal(bagIsFull(s,d),false)
  s.items.b=3
  assert.equal(bagIsFull(s,d),true)
  s.items.b=0;s.overflow={c:1}
  assert.equal(bagIsFull(s,d),true)
})
