import { newHunt } from '../systems/combat.js'
import { balance,duration,fightStats,level,attributes,fits } from './formulas.js'

export const SAVE_KEY='ithra.wayfinding'
export const VERSION=8
function emptyTable(source) {
  return Object.fromEntries(Object.keys(source).map(k=>[k,0]))
}
function emptySlots(data){
  return Object.fromEntries(Object.keys(data.slots).map(k=>[k,null]))
}
function startingItems(data){
  const items=emptyTable(data.items)
  for(const [id,item] of Object.entries(data.items)){
    if(item.starter)items[id]=1
  }
  return items
}
export function fresh(data,now=Date.now()) {
  return {version:VERSION,role:null,job:null,size:1,hunt:newHunt(),roll:now>>>0,lootRoll:(now^0xa5bc9387)>>>0,finds:[],zone:null,target:null,savedAt:now,active:null,running:false,elapsed:0,remainder:0,
    xp:emptyTable(data.skills),items:startingItems(data),equipped:emptySlots(data),counts:emptyTable(data.actions),copper:0,
    options:{theme:'midnight',compact:true,autosave:balance.autosave,cap:balance.defaultCap,
      virtual:false,confirmSell:true}}
}
// v1 was the prototype save schema with a wallet rather than a copper field.
const migrations={
  1: old=>({...old,version:2,copper:old.wallet,remainder:0}),
  2: old=>({...old,version:3,zone:null}),
  3: (old,data)=>({...old,version:4,equipped:emptySlots(data),items:{...startingItems(data),...old.items}}),
  4: (old,data)=>{
    const hunt=newHunt(),a=data.actions[old.active]
    let elapsed=old.elapsed
    if(a?.foe){
      const gear=attributes(old.equipped,data)
      const power=Math.min(12,6+Math.floor((level(old.xp.adventuring)-1)/2))+gear.agility
      guard(number(elapsed)<Math.ceil(a.foe.health/power)*1600 && elapsed%balance.tick===0)
      hunt.wounds=power*Math.floor(elapsed/1600)
      hunt.enemyClock=elapsed%a.foe.swing
      elapsed=Math.floor((elapsed%1600)*gear.weapon.swing/1600/balance.tick)*balance.tick
    }
    return {...old,version:5,hunt,elapsed,roll:old.savedAt>>>0}
  },
  5: old=>({...old,version:6,role:null,job:null,size:1,
    hunt:{...old.hunt,others:[],cooldown:0,log:(old.hunt?.log||[]).map(e=>({...e,kills:+e.kill,targets:1,special:false}))}}),
  6: old=>({...old,version:7,target:old.zone}),
  7: old=>({...old,version:8,lootRoll:(old.savedAt^0xa5bc9387)>>>0,finds:[]})
}
function guard(ok) {
  if(!ok) throw Error('Invalid or incompatible save. Your current progress was not replaced.')
}
function number(n,max=balance.xpLimit) {
  guard(Number.isSafeInteger(n) && n>=0 && n<=max)
  return n
}
export function restore(raw,data) {
  let v=JSON.parse(raw)
  guard(v && Number.isInteger(v.version) && v.version>=1 && v.version<=VERSION)
  while(v.version<VERSION) v=migrations[v.version](v,data)
  const clean=fresh(data,number(v.savedAt,Number.MAX_SAFE_INTEGER))
  guard(v.active===null || (typeof v.active==='string' && Object.hasOwn(data.actions,v.active)))
  guard(typeof v.running==='boolean' && (!v.running || v.active!==null))
  guard(v.size===1||v.size===3)
  if(v.role===null)guard(v.job===null && v.size===1)
  else guard(typeof v.role==='string' && typeof v.job==='string' &&
    Object.hasOwn(data.classes,v.role) && Object.hasOwn(data.classes[v.role].jobs,v.job))
  Object.assign(clean,{role:v.role,job:v.job,size:v.size,hunt:newHunt(v.size)})
  clean.active=v.active
  clean.running=v.running
  guard(v.zone===null || (typeof v.zone==='string' && Object.hasOwn(data.zones,v.zone)))
  clean.zone=v.zone
  guard(v.zone===null ? v.target===null : typeof v.target==='string' && data.actions[v.target]?.zone===v.zone)
  clean.target=v.target
  guard(v.equipped && typeof v.equipped==='object' && !Array.isArray(v.equipped))
  const worn=new Set()
  for(const [slot,id] of Object.entries(v.equipped)){
    guard(Object.hasOwn(data.slots,slot))
    if(id===null)continue
    guard(typeof id==='string' && fits(data,id,slot))
    clean.equipped[slot]=id
    worn.add(id)
  }
  const action=data.actions[v.active]
  guard(!action?.zone || v.active===v.target)
  clean.roll=number(v.roll,4294967295)
  clean.lootRoll=number(v.lootRoll,4294967295)
  guard(Array.isArray(v.finds)&&v.finds.length<=12)
  clean.finds=v.finds.map(id=>{
    guard(typeof id==='string' && Object.hasOwn(data.items,id) && data.items[id].rarity>=3)
    return id
  })
  const stats=fightStats(action?.foe,number(v.xp?.adventuring??0),attributes(clean.equipped,data,clean))
  clean.elapsed=number(v.elapsed,action?.foe?stats.swing-1:action?duration(action)-1:0)
  if(action?.foe)clean.hunt=restoreHunt(v.hunt,action.foe,stats,clean.size,data.classes[v.role]?.jobs[v.job])
  guard(clean.elapsed%balance.tick===0)
  clean.remainder=number(v.remainder,v.active ? balance.tick-1 : 0)
  clean.copper=number(v.copper)
  for(const field of ['xp','items','counts']) {
    guard(v[field] && typeof v[field]==='object' && !Array.isArray(v[field]))
    for(const k of Object.keys(v[field])) {
      guard(Object.hasOwn(clean[field],k))
      clean[field][k]=number(v[field][k])
    }
  }
  for(const [id,item] of Object.entries(data.items)){
    if(item.starter)guard(clean.items[id]+Number(worn.has(id))<=1)
  }
  if(clean.target)guard(level(clean.xp.adventuring)>=data.actions[clean.target].foe.level)
  const opts=v.options
  guard(opts && ['midnight','parchment'].includes(opts.theme) && balance.saveChoices.includes(opts.autosave))
  number(opts.cap,balance.capLimit)
  for(const k of ['compact','virtual','confirmSell']) guard(typeof opts[k]==='boolean')
  for(const k of Object.keys(clean.options)) clean.options[k]=opts[k]
  return clean
}
function restoreHunt(value,foe,stats,size,job){
  guard(value && Array.isArray(value.log) && value.log.length<=6)
  const h=newHunt()
  for(const k of ['time','dealt','taken'])h[k]=number(value[k])
  h.enemyClock=number(value.enemyClock,foe.swing-1)
  h.injury=number(value.injury,stats.health-1)
  h.wounds=number(value.wounds,foe.health)
  h.respawn=number(value.respawn,balance.respawn)
  guard(Array.isArray(value.others) && value.others.length===size-1)
  h.others=value.others.map(n=>number(n,foe.health))
  h.cooldown=number(value.cooldown,job?.cooldown||0)
  guard(h.cooldown%balance.tick===0)
  guard((h.wounds===foe.health && h.others.every(n=>n===foe.health))===(h.respawn>0))
  guard(h.enemyClock%balance.tick===0 && h.respawn%balance.tick===0)
  h.log=value.log.map(({at,outgoing,kind,amount,actual,kill,kills,targets,special})=>{
    guard(typeof outgoing==='boolean' && typeof kill==='boolean')
    guard(['Hit','Critical','Miss','Dodge'].includes(kind))
    guard(typeof special==='boolean' && (!special || (job && outgoing)) && targets>=1)
    return {kills:number(kills,size),targets:number(targets,size),special,at:number(at,h.time),outgoing,kind,amount:number(amount),actual:number(actual,amount),kill}
  })
  return h
}
export function encodeSave(state) {
  const bytes=new TextEncoder().encode(JSON.stringify(state))
  let text=''
  for(const byte of bytes) text+=String.fromCharCode(byte)
  return btoa(text)
}
export function decodeSave(code,data) {
  try {
    guard(code.length<2000000)
    const text=atob(code.trim())
    const bytes=Uint8Array.from(text,c=>c.charCodeAt(0))
    return restore(new TextDecoder().decode(bytes),data)
  } catch {
    throw Error('This save code is invalid or from a different version.')
  }
}
