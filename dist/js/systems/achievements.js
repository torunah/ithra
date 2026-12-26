import { level } from '../core/formulas.js'

// Compute shared milestones once per reward or save, never per combat tick.
export function milestones(s,d){
  const progress={kills:0,rare:0,clears:0,work:0,maxed:0,items:0,legendaries:0,
    heroes:Object.keys(s.training).length,quests:Object.values(s.quests).filter(x=>x==='done').length,
    orders:Object.values(s.town.deliveries).reduce((a,b)=>a+b,0),pets:s.town.pets.length,
    house:Number(s.town.built.includes('house')),built:s.town.built.length,
    secrets:s.secrets.length,seals:s.seals.length,bindings:Object.values(s.bindings).reduce((n,r)=>n+Object.keys(r).length,0)}
  const bosses=new Set()
  for(const [id,n] of Object.entries(s.counts)){
    const a=d.actions[id]
    if(a.rooms){progress[id]=n;if(!a.siege)progress.clears+=n}
    else if(a.foe){
      progress.kills+=n
      if(n&&a.foe.boss)bosses.add(a.zone)
      if(n&&a.foe.rare)progress.rare++
    }else if(d.tools[a.skill]&&!a.fort)progress.work+=n
  }
  progress.bosses=bosses.size
  progress.regent=s.counts.lastRegent||0
  progress.northroad=s.seals.filter(id=>d.zones[id]?.north).length
  for(const key of Object.keys(d.tools)){
    const rank=level(s.xp[key],false,key)
    progress['skill_'+key]=rank
    if(rank>=d.skills[key].cap)progress.maxed++
  }
  for(const id of Object.keys(s.found))if(s.found[id]){
    progress.items++
    if(d.items[id].rarity===5)progress.legendaries++
  }
  progress.raidSpire=s.raids?.wins?.spire||0
  progress.incursions=(s.raids?.wins?.flood||0)+(s.raids?.wins?.veil||0)
  return progress
}
export function earnTitles(s,d){
  if(!d.achievements)return []
  const progress=milestones(s,d),earned=[]
  for(const [id,a] of Object.entries(d.achievements)){
    if(!s.honours[id]&&progress[a.metric]>=a.goal){
      s.honours[id]=true
      earned.push(id)
    }
  }
  return earned
}
export function wearTitle(s,d,id){
  if(!s.role||id!==''&&(!Object.hasOwn(d.achievements,id)||!s.honours[id]))return false
  if(id)s.titles[s.role]=id
  else delete s.titles[s.role]
  return true
}
export function heroTitle(s,d,role=s.role){
  return d.achievements?.[s.titles?.[role]]?.title||''
}
