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
      skill:'adventuring',zone:'hollowdeep',foe:rooms.at(-1),xp:450,copper:200,items:{}}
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
    skill:'adventuring',zone:'belfry',foe:rooms.at(-1),xp:1650,copper:825,items:{}}
}
