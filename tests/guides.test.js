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
