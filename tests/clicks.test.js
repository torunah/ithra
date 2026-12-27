import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clickKind,startClickFx } from '../dist/js/ui/clickFx.js'

const button=(textContent,...marks)=>({textContent,matches:list=>list.split(',').some(m=>marks.includes(m))})
test('buttons get the click effect that fits them',()=>{
  assert.equal(clickKind(button('Claim reward','.primary')),'reward')
  assert.equal(clickKind(button(' Collect all')),'reward')
  assert.equal(clickKind(button('Accept quest','.primary')),'go')
  assert.equal(clickKind(button('Pause hunt','.stop','#fightToggle')),'stop')
  assert.equal(clickKind(button('Restock')),'plain')
  assert.equal(clickKind(button('Reclaimed Ring')),'plain')
})
test('click effects stay off where the browser cannot animate',()=>{
  assert.doesNotThrow(()=>startClickFx())
})
