import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
for(const [,file] of readFileSync(new URL('../dist/index.html',import.meta.url),'utf8').matchAll(/src="(data\/[^"?]+)/g))await import('../dist/'+file)
const d=globalThis.IthraData
const { fresh }=await import('../dist/js/core/save.js')
const { skillCurve }=await import('../dist/js/core/formulas.js')
const { questAction,questInReach,questStatus }=await import('../dist/js/systems/quests.js')
const { questPanel }=await import('../dist/js/ui/quests.js')
const { firstSteps }=await import('../dist/js/ui/beginner.js')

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
  const s=fresh(d,0),before=JSON.stringify(s),next=()=>firstSteps(s,d).find(step=>!step.done)?.title
  assert.equal(next(),'Choose your class')
  assert.equal(JSON.stringify(s),before)
  s.role='ranger';assert.match(next(),/gear/)
  s.equipped.ranged='bow';assert.match(next(),/Accept/)
  questAction(s,d,'road','accept');assert.match(next(),/5 wolves/)
  s.counts.vale=5;assert.match(next(),/reward/)
  questAction(s,d,'road','claim');assert.match(next(),/Cook/)
  s.counts.meal_sear=1;assert.match(next(),/Mine/)
  s.counts.copperOre=6;assert.match(next(),/Smelt/)
  s.counts.copperBar=1;assert.match(next(),/Adventuring/)
  s.counts.scout=1;assert.equal(next(),undefined)
})
