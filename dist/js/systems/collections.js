// Reconstruct only rewards the old save can prove.
export function recoverLedger(s,d){
  const found={}
  for(const id of [...Object.keys(s.items).filter(k=>s.items[k]),...Object.keys(s.overflow),...Object.values(s.equipped),...s.finds])if(id)found[id]=true
  for(const [id,a] of Object.entries(d.actions)){
    if(!s.counts[id])continue
    for(const key of Object.keys(a.items))found[key]=true
    if(a.outputs?.length===1)found[a.outputs[0]]=true
  }
  for(const [id,q] of Object.entries(d.quests||{}))if(s.quests[id]==='done'&&q.item)found[q.item]=true
  return found
}

export function fieldRecords(s,d){
  const beasts=[],sources={}
  function source(id,name){
    if(id)(sources[id]??=new Set()).add(name)
  }
  for(const [id,a] of Object.entries(d.actions)){
    if(a.foe){
      for(const [i,f] of (a.rooms||[a.foe]).entries()){
        const kills=a.rooms&&(!f.boss||f.mini)?s.roomKills[id+'-'+i]||0:s.counts[id]
        beasts.push({id,f,kills,group:a.rooms?a.name:d.zones[a.zone].name,done:kills>0})
      }
      for(const key of Object.keys(a.foe.loot))source(key,a.foe.name)
      source(a.foe.plan?.id,a.foe.name)
    }
    for(const key of Object.keys(a.items))source(key,a.foe?.name||a.name)
    for(const key of a.outputs||[])source(key,d.skills[a.skill].name+' Lv. '+a.level)
  }
  for(const v of Object.values(d.city.vendors))for(const id in v.stock)source(id,v.name)
  for(const p of Object.values(d.provinces||{}))if(p.market)for(const id in p.market.stock)source(id,p.town+' · '+p.market.shop)
  for(const id in d.mining.finds)source(id,'Mining')
  source('riverPearl','Fishing')
  source('forgeScale','Inventory · Salvage Uncommon, Rare or Epic gear')
  source('lanternfin','Fishing · Copper rod or better')
  for(const q of Object.values(d.quests))source(q.item,q.title)
  for(const [id,a] of Object.entries(d.raids||{})){
    source(a.prize,a.name+' · Raids & bosses')
    // Track completed expeditions separately from individual regular monster kills.
    const kills=s.raids?.wins[id]||0
    for(const f of a.bosses)beasts.push({id,f,kills,group:a.name,done:kills>0,expedition:true})
  }
  for(const [role,q] of Object.entries(d.legacy?.stories||{}))source("legend_"+role,"Legacy · "+q.name)
  const items=[]
  for(const [id,item] of Object.entries(d.items)){
    if(item.markSource)source(id,item.description)
    if(item.starter||item.starting)source(id,'Starting supplies')
    if(sources[id])items.push({id,item,from:[...sources[id]].join(' · '),done:!!s.found[id]})
  }
  const quests=Object.entries(d.quests).map(([id,q])=>({name:q.title,icon:q.icon,detail:(q.local?d.provinces[q.local].town+' · ':'')+q.objective,done:s.quests[id]==='done'}))
  const seals=Object.entries(d.zones).map(([id,z])=>({name:z.name,icon:'seal',detail:'Claim the region seal in World Zones',done:s.seals.includes(id)}))
  const secrets=Object.entries(d.provinces||{}).map(([id,p])=>({name:s.secrets.includes(id)?p.sites[p.answer]:d.zones[id].name,icon:'compass',detail:s.secrets.includes(id)?p.secret:'Earn Known standing in '+p.town+' to reveal a clue.',done:s.secrets.includes(id)}))
  const pets=Object.entries(d.wildlife.habitats).map(([key,p])=>({
    name:p.name+' · '+p.species,icon:'pet-'+key,detail:(key==='wayfinding'?'Regional gathering':p.source||d.skills[key].name)+' · '+(s.town.visits[key]||0)+' encounters',done:s.town.pets.includes(key)
  }))
  return {beasts,items,quests,seals,secrets,pets}
}
