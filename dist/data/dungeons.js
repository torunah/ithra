{
  const d=globalThis.IthraData
  const rooms=[
    {title:'The Lift',name:'Tunnel Lookout',art:'kobold',attack:'Pick jab',level:7,health:52,min:4,max:8,swing:1900},
    {title:'Ore Vault',name:'Vault Breaker',art:'raider',attack:'Heavy cleave',level:9,health:84,min:6,max:11,swing:2400},
    {title:'The Deep Forge',name:'Foreman Korr',art:'grask',attack:'Cave-in',level:10,health:215,min:8,max:14,swing:2300,boss:true,
      loot:{lampCap:400000,shaftBoots:400000,korrSeal:92500,oreGrips:92500,longbow:2500,plate:2500,fox3:2500,bear3:2500,scorpion3:2500,drake3:2500}}
  ]
  for(const [id,name,slot,rarity,stats] of [
    ['lampCap','Lamplighter’s Helm','head',2,{armour:18,stamina:2,intelligence:3}],
    ['shaftBoots','Shaftwalker Boots','feet',2,{armour:14,agility:2}],
    ['korrSeal','Korr’s Signet','ring',3,{agility:3,stamina:2,intelligence:3,spellPower:3}],
    ['oreGrips','Blackiron Grips','hands',3,{armour:24,agility:3}]
  ])d.items[id]={name,slot,rarity,stats,icon:'gear-'+id}
  d.items.oreGrips.stats.strength=2
  for(const id of d.gearSets.depths.ids)d.items[id].set=d.gearSets.depths.name
  d.dungeons={
    hollowdeep:{name:'Hollowdeep Mine',art:'mine',gate:'wayfinding',required:10,rooms,
      skill:'adventuring',zone:'hollowdeep',foe:rooms.at(-1),xp:550,copper:200,items:{}}
  }
  Object.assign(d.actions,d.dungeons)
}

// Blackreed Fen. Chest weights are in millionths and total one guaranteed roll.
{
  const d=globalThis.IthraData
  const rooms=[
    {title:'Floodgate',name:'Reed Spearman',art:'troll',attack:'Barbed thrust',level:16,health:90,min:8,max:13,swing:2200},
    {title:'Choir Loft',name:'Mire Cantor',art:'witch',attack:'Drowning hymn',level:17,health:98,min:9,max:15,swing:2100},
    {title:'Rope Walk',name:'Toll Keeper',art:'shaman',attack:'Chain lash',level:19,health:124,min:12,max:18,swing:2500},
    {title:'Bell Tower',name:'Vesper, the Last Toll',art:'vesper',attack:'Death knell',level:20,health:420,min:21,max:33,swing:2600,boss:true,
      loot:{fenTreads:330000,choirCloak:330000,keeperGloves:155000,vesperRing:155000,knellHammer:10000,reedBow:10000,tideStaff:10000}}
  ]
  const set=d.gearSets.belfry={name:'Vesper’s Vigil',ids:['fenTreads','choirCloak','keeperGloves','vesperRing'],two:{stamina:3},four:{guard:5}}
  for(const [id,name,slot,rarity,stats] of [
    ['fenTreads','Sluicewalker Boots','feet',2,{armour:22,stamina:3}],
    ['choirCloak','Cantor’s Mantle','back',2,{agility:3,stamina:2,intelligence:3,spellPower:3}],
    ['keeperGloves','Ropekeeper’s Gauntlets','hands',3,{strength:3,agility:4,armour:29}],
    ['vesperRing','Ring of the Ninth Bell','ring',3,{agility:4,stamina:4,intelligence:4,spellPower:4}]
  ])d.items[id]={name,slot,rarity,stats,set:set.name,icon:'gear-'+id}
  for(const [id,name,role,slot,stats,min,max,swing,effect,chance,power] of [
    ['knellHammer','The Bellbreaker','vanguard','main',{strength:7,stamina:4},16,24,2100,'Aftershock',15,120],
    ['reedBow','Reedwhisper','ranger','ranged',{agility:7,stamina:3},10,15,1600,'Echo Shot',12,110],
    ['tideStaff','Staff of Still Waters','arcanist','main',{intelligence:7,spellPower:9,stamina:4},17,25,2200,'Undertow',18,100]
  ])d.items[id]={name,role,slot,stats,rarity:4,icon:'gear-'+id,weapon:{min,max,swing},proc:{name:effect,chance,power}}
  d.actions.belfry=d.dungeons.belfry={name:'The Sunken Belfry',art:'belfry',gate:'wayfinding',required:20,rooms,
    lore:'Blackreed Fen · The bell has rung nine times since the tower sank. Silence Vesper before the tenth.',
    skill:'adventuring',zone:'belfry',foe:rooms.at(-1),xp:2100,copper:825,items:{}}
}

// Moonfall Observatory. The first two dungeons provide the first three pieces of each set.
{
  const d=globalThis.IthraData
  const rooms=[
    {title:'Star Bridge',name:'Veil Prowler',art:'stalker',attack:'Pounce',level:26,health:146,min:13,max:21,swing:2100},
    {title:'Mirror Hall',name:'Glass Duelist',art:'spellblade',attack:'Mirror cut',level:27,health:164,min:16,max:24,swing:2200},
    {title:'Orrery',name:'Astral Keeper',art:'knight',attack:'Orbit strike',level:29,health:208,min:20,max:30,swing:2500},
    {title:'The Lens',name:'Maelis, Star Eater',art:'seluneir',attack:'Falling star',level:30,health:780,min:36,max:55,swing:2700,boss:true,
      loot:{lensShard:470000,orbitBand:470000,fallingStar:20000,glassEye:20000,nightPrism:20000}}
  ]
  d.actions.moonfall=d.dungeons.moonfall={name:'Moonfall Observatory',art:'observatory',gate:'wayfinding',required:30,
    requiresClears:['hollowdeep','belfry'],rooms,skill:'adventuring',zone:'moonfall',foe:rooms.at(-1),xp:4800,copper:1850,items:{},
    lore:'The great lens once charted the heavens. Now Maelis turns it on the villages below.'}
  for(const [id,name,slot,stats,role] of [
    ['lensShard','Shard of the Lens','neck',{stamina:4,agility:4,intelligence:4,strength:3}],
    ['orbitBand','Orbital Band','ring',{stamina:4,armour:24,agility:4,spellPower:6}],
    ['fallingStar','Falling Star','trinket',{strength:8,stamina:5,armour:32},'vanguard'],
    ['glassEye','Eye of the Hunt','trinket',{agility:8,stamina:5},'ranger'],
    ['nightPrism','Midnight Prism','trinket',{intelligence:7,spellPower:8,stamina:4},'arcanist']
  ])d.items[id]={name,slot,stats,role,rarity:role?4:3,icon:'gear-'+id}

  // Prices are in marks of the source dungeon. All heroes share the balance.
  const patterns=[
    ['hands','hollowdeep',8,2,12],['feet','hollowdeep',14,3,14],
    ['head','belfry',20,5,21],['chest','moonfall',24,7,32]
  ]
  for(const [role,title,type,stat,names,two,four] of [
    ['vanguard','Iron Vow','Plate','strength',['Gauntlets','Sabatons','Greathelm','Cuirass'],{stamina:3},{strength:6,guard:5}],
    ['ranger','Thornwatch','Leather','agility',['Grips','Treads','Hood','Jerkin'],{agility:3},{precision:5,criticalBonus:15}],
    ['arcanist','Astral Loom','Cloth','intelligence',['Gloves','Slippers','Cowl','Robes'],{spellPower:5},{intelligence:5,criticalBonus:20}]
  ]){
    const set=d.gearSets[role]={name:title,ids:[],two,four,role}
    patterns.forEach(([slot,source,cost,n,base],i)=>{
      const id=role+'_'+slot
      const stats={[stat]:n,stamina:i+2,armour:base+(role==='vanguard'?10:role==='ranger'?4:0)}
      if(role==='arcanist')stats.spellPower=n
      d.items[id]={name:title+' '+names[i],slot,role,stats,icon:'gear-'+id,rarity:i<2?3:4,
        set:title,armourType:type,requiredCombat:d.dungeons[source].required,markSource:source,cost,
        description:d.dungeons[source].name+' · '+cost+' marks at the quartermaster'}
      set.ids.push(id)
    })
  }
}
