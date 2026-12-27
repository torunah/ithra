import test from 'node:test'
import assert from 'node:assert/strict'
import { phraseMark,readKey,isKeeper,setKeeper } from '../dist/js/ui/keeper.js'

test('only the right phrase unlocks the tools and it leaves the address bar',()=>{
  const store=new Map
  globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  const cleaned=[],past={replaceState:(a,b,url)=>cleaned.push(url)}
  const visit=hash=>readKey({hash,pathname:'/ithra/dist/',search:'?a=1'},past,phraseMark('sample phrase'))
  assert.equal(isKeeper(),false)
  for(const hash of ['','#hunts','#key=','#key=wrong','#key=%E0%A4%A'])assert.equal(visit(hash),false,hash)
  assert.equal(isKeeper(),false)
  assert.equal(visit('#key=Sample%20Phrase'),true)
  assert.equal(isKeeper(),true)
  assert.equal(store.get('ithra.keeper'),'yes')
  assert.deepEqual(new Set(cleaned),new Set(['/ithra/dist/?a=1']))
  setKeeper(false)
  assert.equal(isKeeper(),false)
  for(const text of ['admin','ithra','key','sample phrase'])assert.equal(readKey({hash:'#key='+text,pathname:'/',search:''},past),false,text)
})
