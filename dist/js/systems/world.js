// Reputation is derived from lifetime progress. Old hunts count, but never replace local stories.
export function standing(s,d,key){
  const p=d.provinces[key]
  const hunts=d.zones[key].hunts.reduce((n,id)=>n+s.counts[d.monsters[id].huntId||id],0)
  const score=Math.min(30,hunts)+Math.min(60,s.counts[p.gather])+p.steps.filter(k=>s.quests[k]==='done').length*20+
    Math.min(30,10*s.counts[p.rareId])+(s.secrets.includes(key)?20:0)
  const rank=d.standing.filter(([,n])=>score>=n).length-1
  return {score,rank}
}
export function investigate(s,d,key,index){
  const p=d.provinces[key]
  if(!p||s.secrets.includes(key)||standing(s,d,key).rank<1||index!==p.answer)return false
  s.secrets.push(key)
  return true
}
// One saved sighting per province. Idle batches stop rolling at the first success.
export function gatherRegion(s,d,key,count,pay){
  const p=d.provinces[key],start=s.counts[p.gather]
  const score=standing(s,d,key).score
  const toHonour=score>=150?0:Math.min(60,start)+150-score>60?Infinity:150-score
  if(count>toHonour)pay.items[p.mat]+=Math.floor((start+count)/5)-Math.floor((start+toHonour)/5)
  let missed=s.tracks[key]||0
  if(missed===-1)return
  for(let n=0;n<count;n++){
    s.trackSeed=(Math.imul(s.trackSeed,1664525)+1013904223)>>>0
    if(++missed>=d.tracking.limit||s.trackSeed/4294967296<d.tracking.chance){
      missed=-1
      pay.sighting=p.rare[0]
      break
    }
  }
  s.tracks[key]=missed
}
