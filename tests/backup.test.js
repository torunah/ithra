import test from 'node:test'
import assert from 'node:assert/strict'
import '../dist/data/skills.js'
import { backupAge,backupDue,backupEvery,backupLater,backupName,clearBackups,markBackup,readBackups,snoozeBackup } from '../dist/js/ui/backup.js'
import { combatCurve } from '../dist/js/core/formulas.js'

const now=1.8e12,none={at:0,quiet:0}
const hero=(rank,role='ranger')=>({role,xp:{adventuring:combatCurve[rank],mining:0}})
test('the reminder waits for real progress and for first steps',()=>{
  assert.equal(backupDue(hero(9),none,now),false)
  assert.equal(backupDue(hero(10),none,now),true)
  assert.equal(backupDue(hero(10,null),none,now),false)
  assert.equal(backupDue(hero(19),none,now,true),false)
  assert.equal(backupDue(hero(20),none,now,true),true)
})
test('a backup or Later keeps it quiet, but a wrong clock does not',()=>{
  const s=hero(30)
  assert.equal(backupDue(s,{at:now-backupEvery+1,quiet:0},now),false)
  assert.equal(backupDue(s,{at:now-backupEvery,quiet:0},now),true)
  assert.equal(backupDue(s,{at:0,quiet:now+1},now),false)
  assert.equal(backupDue(s,{at:0,quiet:now},now),true)
  assert.equal(backupDue(s,{at:now+9e12,quiet:now+9e12},now),true)
})
test('dates are kept beside the save and survive damage',()=>{
  const store=new Map
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  assert.equal(backupAge('save',now),'never')
  markBackup('save',now)
  assert.deepEqual([...store.keys()],['save.backup'])
  assert.equal(backupAge('save',now+1000),'today')
  assert.equal(backupAge('save',now+3*86400000),'3 days ago')
  snoozeBackup('save',now)
  assert.deepEqual(readBackups('save'),{at:now,quiet:now+backupLater})
  for(const bad of ['','{','null','[]','{"at":"x"}']){
    store.set('save.backup',bad)
    assert.deepEqual(readBackups('save'),none,bad)
  }
  clearBackups('save')
  assert.equal(readBackups('save').at,0)
  assert.equal(backupName(new Date(2026,0,5)),'ithra-backup-2026-01-05.txt')
})
