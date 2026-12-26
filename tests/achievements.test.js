// Lightweight DOM doubles exercise the real UI handlers in both entry modes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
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
import '../dist/data/marches.js'
import '../dist/data/bellvault.js'
import '../dist/data/tactics.js'
import '../dist/data/equipment.js'
import '../dist/data/enchanting.js'
import '../dist/data/achievements.js'
import { fresh,restore } from '../dist/js/core/save.js'
import { createGame } from '../dist/js/core/game.js'
import { createBus } from '../dist/js/core/events.js'
import { heroTitle,milestones,wearTitle,earnTitles } from '../dist/js/systems/achievements.js'
const d=globalThis.IthraData
const round=s=>restore(JSON.stringify(s),d)
test('v38 milestones are shared while cosmetic choices follow the hero',()=>{
  const s=fresh(d,123)
  delete s.titles
  delete s.honours
  s.version=38
  s.counts.bellvault=50
  const next=round(s),g=createGame(next,d,createBus())
  next.copper=100000
  g.train('ranger','learn')
  assert.ok(wearTitle(next,d,'silence'))
  assert.equal(wearTitle(next,d,'crowns'),false)
  g.train('arcanist','learn')
  assert.equal(heroTitle(next,d),'')
  assert.ok(wearTitle(next,d,'master_bellvault'))
  g.train('ranger','use')
  assert.equal(heroTitle(round(next),d),'Voice Below')
  assert.deepEqual(earnTitles(next,d),[])
  next.titles.ranger='missing'
  assert.throws(()=>round(next))
})
test('all achievement counters exist and world boss accomplishments are reachable',()=>{
  const s=fresh(d,0)
  assert.deepEqual(earnTitles(s,d),[])
  for(const [id,a] of Object.entries(d.actions))if(a.foe)s.counts[id]=1
  const values=milestones(s,d)
  for(const a of Object.values(d.achievements))assert.ok(Number.isFinite(values[a.metric]),a.name)
  const ids=earnTitles(s,d)
  assert.ok(ids.includes('crowns'))
  assert.ok(ids.includes('rare'))
  assert.ok(!ids.includes('silence'))
})
