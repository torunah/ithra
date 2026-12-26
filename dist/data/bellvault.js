// Each full clear pays one chest item. Marks buy missing set pieces.
{
  const d=globalThis.IthraData
  const rooms=[
    ['Floodgate','Wax Sentinel','wickGuard','Scald',37,160,17,26,2400],
    ['Tollhouse','Ivenna the Keeper','keyMatron','Key strike',38,540,29,44,2400,true],
    ['Lost Choir','Choir Bat','choirBat','Echo',38,172,18,26,2300],
    ['Sluice','Brass Crawler','sluiceBug','Shear',39,195,19,29,2500],
    ['Foundry','The Unmaker','unmaker','Break iron',40,675,32,49,2500,true],
    ['Last Bell','Othren, Voice Below','othren','Grave peal',40,1080,39,58,2500,true]
  ].map(([title,name,art,attack,level,health,min,max,swing,boss=false],i)=>({
    title,name,art,attack,level,health,min,max,swing,boss,mini:boss&&i<5
  }))
  const loot=rooms.at(-1).loot={}
  const a=d.dungeons.bellvault=d.actions.bellvault={
    name:'The Bellvault',art:'vaultHall',gate:'wayfinding',required:40,story:'nave3',rooms,skill:'adventuring',
    zone:'bellvault',foe:rooms.at(-1),xp:8300,copper:3600,items:{},companion:'bellvault',
    lore:'Beneath Drowned Vesper, the choir has fallen silent. Something inside the bell is still answering.',
    badges:[['Break the seal',1],['Keeper of the keys',10],['Silence below',50]]
  }
  for(const [role,title,type,stat,weapon,kind,slot,min,swing,two,four] of [
    ['vanguard','Gatewarden','Plate','strength','Tollbreaker','Hammer','main',25,1800,{stamina:6},{guard:7,strength:8}],
    ['ranger','Reedstalker','Leather','agility','Whisperstring','Bow','ranged',24,1600,{agility:5},{precision:6,criticalBonus:25}],
    ['arcanist','Canticle','Cloth','intelligence','The Last Note','Staff','main',26,2000,{spellPower:8},{intelligence:7,criticalBonus:25}]
  ]){
    const key='vault_'+role,set=d.gearSets[key]={name:title,role,ids:[],two,four}
    const stats={[stat]:15,stamina:5}
    if(role==='arcanist')stats.spellPower=15
    d.items[key]={name:weapon,weaponType:kind,role,slot,stats,weapon:{min,max:min+10,swing},icon:'gear-'+(kind==='Hammer'?'knellHammer':slot==='ranged'?key:kind),rarity:5,requiredCombat:40}
    loot[key]=10000
    for(const [piece,label,armour] of [['head','Crown',25],['chest','Coat',38],['hands','Grips',18],['feet','Boots',17]]){
      const id=key+'_'+piece,stats={[stat]:8,stamina:6,armour:armour+(role==='vanguard'?12:role==='ranger'?5:0)}
      if(role==='arcanist')stats.spellPower=8
      d.items[id]={name:title+' '+label,role,slot:piece,stats,icon:'gear-'+id,rarity:4,set:title,armourType:type,requiredCombat:40,
        markSource:a.zone,cost:18,description:'The Bellvault · Chest or 18 marks'}
      set.ids.push(id)
      loot[id]=80000
    }
  }
  d.items.vaultChime={name:'Chime of the Deep',slot:'trinket',icon:'gear-vaultChime',rarity:5,requiredCombat:40,stats:{stamina:10,armour:25}}
  loot.vaultChime=10000
  d.wildlife.habitats.bellvault={event:'A tiny chime',name:'Pell',species:'Belfry drake',source:a.name,odds:200,
    story:'Pell curls around the clapper and snores in perfect pitch.'}
}
