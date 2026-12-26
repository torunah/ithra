import { grantStarter } from './bags.js'
import { classCurve, curve,level } from '../core/formulas.js'

function newRecord(){
  return {xp:0,rank:0,known:[],trial:null,progress:0,selected:null}
}
export function veteran(old,data){
  if(!old.role)return {}
  if(!Object.hasOwn(data.classes,old.role)||!Object.hasOwn(data.classes[old.role].jobs,old.job))throw Error('Invalid class')
  const xp=Math.min(curve[data.training.cap],Math.max(curve[data.training.trialLevel],Math.floor(old.xp.adventuring*.75)))
  return {[old.role]:{...newRecord(),xp,rank:1,known:[old.job],selected:old.job}}
}
export function validTraining(s,d){
  const t=s.training,rules=d.training
  if(!t||typeof t!=='object'||Array.isArray(t))return false
  if(s.role===null?Object.keys(t).length:t[s.role]?.selected!==s.job)return false
  return Object.entries(t).every(([key,r])=>{
    if(!Object.hasOwn(d.classes,key)||!r)return false
    const jobs=d.classes[key].jobs,lv=level(r.xp,false,'class')
    const valid=id=>typeof id==='string'&&Object.hasOwn(jobs,id)
    return Number.isSafeInteger(r.xp)&&r.xp>=0&&r.xp<=classCurve[rules.cap]&&
      Number.isInteger(r.rank)&&r.rank>=0&&r.rank<=rules.lessons.filter(([req])=>lv>=req).length&&
      Array.isArray(r.known)&&new Set(r.known).size===r.known.length&&r.known.every(valid)&&
      (r.known.length?r.known.includes(r.selected):r.selected===null)&&
      (!(r.trial||r.known.length)||(r.rank>0&&lv>=rules.trialLevel))&&
      (r.trial===null?r.progress===0:valid(r.trial)&&!r.known.includes(r.trial)&&Number.isInteger(r.progress)&&r.progress>=0&&r.progress<=rules.trials[jobs[r.trial].targets].total)
  })
}
export function trainingAction(s,d,key,verb,id){
  if(!Object.hasOwn(d.classes,key)||s.running&&d.actions[s.active]?.foe)return false
  const rules=d.training,r=s.training[key],jobs=d.classes[key].jobs
  if(verb==='learn'){
    const price=s.role?rules.fee:0
    if(r||s.copper<price)return false
    s.copper-=price
    s.training[key]=newRecord()
    grantStarter(s,d,key)
    return true
  }
  if(!r)return false
  if(verb==='use')return key!==s.role
  if(key!==s.role)return false
  if(verb==='lesson'){
    const next=rules.lessons[r.rank]
    if(!next||level(r.xp,false,'class')<next[0]||s.copper<next[1])return false
    s.copper-=next[1]
    r.rank++
    return true
  }
  if(!Object.hasOwn(jobs,id)||!r.rank||level(r.xp,false,'class')<rules.trialLevel)return false
  if(verb==='switch'&&r.known.includes(id)&&id!==r.selected){r.selected=id;return true}
  if(verb==='start'&&!r.trial&&!r.known.includes(id)){r.trial=id;return true}
  if(r.trial!==id)return false
  if(verb==='finish'&&r.progress===rules.trials[jobs[id].targets].total){
    r.known.push(id)
    r.selected=id
  }else if(verb!=='abandon')return false
  r.trial=null
  r.progress=0
  return true
}
