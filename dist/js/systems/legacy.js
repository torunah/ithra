import {balance,level} from '../core/formulas.js'
import {storeItem} from './bags.js'
import {materialIssue} from './highmere.js'

export function freshLegacy(){
  return {ranks:{},stories:{},disciplines:{},mounts:[],mount:null,rank:0}
}
export function readLegacy(raw,d){
  if(raw===undefined)return freshLegacy()
  const check=ok=>{if(!ok)throw Error('Invalid legacy record.')}
  const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
  const x=freshLegacy(),l=d.legacy
  check(record(raw)&&valid(raw.rank,l.ranks.length-1))
  x.rank=raw.rank
  for(const key of ['ranks','stories','disciplines'])check(record(raw[key]))
  for(const [key,n] of Object.entries(raw.ranks)){
    check(Object.hasOwn(l.factions,key)&&valid(n,l.standings.length))
    x.ranks[key]=n
  }
  for(const [role,p] of Object.entries(raw.stories)){
    check(Object.hasOwn(l.stories,role)&&record(p)&&valid(p.stage,3))
    check(valid(p.count,[l.story.kills,0,l.story.clears,0][p.stage]))
    x.stories[role]={stage:p.stage,count:p.count}
  }
  for(const [key,p] of Object.entries(raw.disciplines)){
    check(Object.hasOwn(l.disciplines,key)&&record(p)&&valid(p.path,1))
    check(Array.isArray(p.practice)&&p.practice.length===2&&p.practice.every(n=>valid(n,balance.xpLimit)))
    check(valid(p.pending??0,balance.xpLimit))
    x.disciplines[key]={path:p.path,practice:[...p.practice],pending:p.pending??0}
  }
  check(Array.isArray(raw.mounts))
  for(const id of raw.mounts){
    check(typeof id==='string'&&Object.hasOwn(l.mounts,id)&&!x.mounts.includes(id))
    x.mounts.push(id)
  }
  check(raw.mount===null||x.mounts.includes(raw.mount))
  x.mount=raw.mount
  return x
}

export function legacyStanding(s,d,key){
  const rep=Object.entries(d.legacy.factions[key].tasks).reduce((sum,[id,n])=>sum+s.counts[id]*n,0)
  const rank=s.legacy.ranks[key]||0
  return {rep,rank,next:d.legacy.standings[rank]}
}
export function legacyScore(s,d){
  const x=s.legacy,skills=Object.values(x.disciplines)
  return {
    'Faction ranks':Object.values(x.ranks).reduce((a,b)=>a+b,0),
    'Specializations':skills.length,
    'Mastered paths':skills.reduce((n,p)=>n+p.practice.filter(v=>v>=d.legacy.trade.mastery).length,0),
    'Legendary weapons':4*Object.values(x.stories).filter(p=>p.stage===3).length,
    'Mounts':x.mounts.length,
    'Level 60 classes':2*Object.values(s.training).filter(p=>level(p.xp,false,'class')>=60).length
  }
}
export function legacyPoints(s,d){
  return Object.values(legacyScore(s,d)).reduce((a,b)=>a+b,0)
}
export function mountReady(s,d,key){
  const m=d.legacy.mounts[key]
  if(m.rank)return s.legacy.rank>=m.rank
  if(m.faction)return s.legacy.ranks[m.faction]===d.legacy.standings.length
  return Object.entries(m.wins).every(([k,n])=>(s.raids?.wins?.[k]||0)>=n)
}
export function storyIssue(s,d,role){
  const l=d.legacy,t=l.stories[role],phase=s.legacy.stories[role]
  if(phase?.stage===3)return 'Completed'
  if(s.role!==role)return 'Select '+d.classes[role].name
  if(level(s.xp.adventuring,false,'adventuring')<60)return 'Combat 60 required'
  if((s.legacy.ranks[t.faction]||0)<l.story.rank)return 'Trusted rank required'
  if(!phase)return ''
  if(phase.stage===1)return materialIssue(s,d,t.material,l.story.materials)
  return phase.count<(phase.stage===0?l.story.kills:l.story.clears)?'In progress':''
}

// This hook runs after the main payout, before items enter the bag. Sum across
// the mastery boundary so idle batches pay exactly as individual actions do.
export function legacyPay(s,d,id,count,pay){
  if(!s.legacy||!d.legacy)return
  if(d.actions[id].fort)return
  const a=d.actions[id],l=d.legacy,x=s.legacy,t=l.trade,p=x.disciplines[a.skill]
  const phase=x.stories[s.role],cfg=l.story
  if(phase?.stage===0&&id===l.stories[s.role].boss)phase.count=Math.min(cfg.kills,phase.count+count)
  if(phase?.stage===2&&id===cfg.final)phase.count=Math.min(cfg.clears,phase.count+count)
  if((a.foe?.level||a.level||1)<20)return
  let bonus=x.rank*count
  if(p){
    const from=p.practice[p.path],to=Math.min(balance.xpLimit,from+count)
    p.practice[p.path]=to
    const veteran=Math.max(0,to-Math.max(from,t.mastery))
    const marks=n=>Math.floor(n/t.steps)+Math.floor(Math.max(0,n-t.mastery)/t.steps)
    // Keep byproducts at the lodge until collected. A returned ingredient
    // must never extend one recipe only when simulated tick by tick.
    if(p.path===1)bonus+=t.pay*(count+veteran)
    else p.pending=Math.min(balance.xpLimit,p.pending+marks(to)-marks(from))
  }
  bonus=Math.max(0,Math.min(bonus,balance.xpLimit-s.copper))
  pay.copper+=bonus
  s.copper+=bonus
}

export function legacyDo(s,d,op,key,arg){
  const x=s.legacy,l=d.legacy,changed='Progress changed. Check the requirements.'
  if(op==='advance'){
    const next=l.ranks[x.rank+1]
    if(!next||legacyPoints(s,d)<next[0]||key!==String(x.rank))return changed
    x.rank++
    return 'Legacy rank earned · '+next[1]
  }
  if(op==='pledge'&&Object.hasOwn(l.factions,key)){
    const {rep,rank,next}=legacyStanding(s,d,key)
    if(!next||rep<next[0]||arg!==String(rank))return changed
    const item=l.factions[key].cache
    if(s.items[item]+(s.overflow[item]||0)+next[2]>balance.xpLimit)return 'Item limit reached'
    storeItem(s,d,item,next[2])
    x.ranks[key]=rank+1
    return next[1]+' · +'+next[2]+' '+d.items[item].name
  }
  if(op==='quest'&&Object.hasOwn(l.stories,key)){
    const t=l.stories[key],p=x.stories[key],issue=storyIssue(s,d,key)
    if(issue||arg!==String(p?.stage??-1))return issue||changed
    if(p?.stage===1)s.items[t.material]-=l.story.materials
    if(p?.stage===2){
      const id='legend_'+key
      storeItem(s,d,id,1)
      if(!s.locked.includes(id))s.locked.push(id)
    }
    const stage=(p?.stage??-1)+1
    x.stories[key]={stage,count:0}
    return stage===3?t.item+' · '+(s.overflow['legend_'+key]?'In overflow':'In inventory'):t.name+' · Chapter '+(stage+1)
  }
  if(op==='ride'&&Object.hasOwn(l.mounts,key)){
    if(!x.mounts.includes(key)){
      if(!mountReady(s,d,key))return changed
      x.mounts.push(key)
    }
    x.mount=x.mount===key?null:key
    return x.mount?'Riding '+l.mounts[key].name:'Travelling on foot'
  }
  if(op==='collect'&&Object.hasOwn(l.disciplines,key)){
    const p=x.disciplines[key],item=l.disciplines[key][2]
    if(!p?.pending||s.items[item]+(s.overflow[item]||0)+p.pending>balance.xpLimit)return changed
    const n=p.pending
    storeItem(s,d,item,n)
    p.pending=0
    return '+'+n+' '+d.items[item].name+(s.overflow[item]?' · In overflow':'')
  }
  if(op==='learn'&&Object.hasOwn(l.disciplines,key)&&['0','1'].includes(arg)){
    const p=x.disciplines[key],fee=p?l.trade.fee:0
    if(p?.path===Number(arg)||level(s.xp[key],false,key)<l.trade.level||s.copper<fee)return changed
    s.copper-=fee
    x.disciplines[key]={path:Number(arg),practice:p?.practice||[0,0],pending:p?.pending||0}
    return d.skills[key].name+' · '+l.disciplines[key][arg]
  }
  return changed
}
