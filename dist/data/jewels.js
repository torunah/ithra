{
  const d=globalThis.IthraData
  d.skills.jewels={name:'Jewelcrafting',icon:'ui-jewels',tool:'gear-cut_copper',cap:60}
  d.jewels={expert:50,step:10,expertStep:5}
  // A stone from every base vein, with a matching setting. No rare roll gates training.
  const tiers=[
    ['copper','Sunstone','Dawn Band','ring',{stamina:1,armour:5},'#ff9454'],
    ['tin','Cloud quartz','Fogglass Pendant','neck',{intelligence:2,spellPower:2},'#9ad8ec'],
    ['iron','Blood jasper','Oxheart Seal','trinket',{strength:3,stamina:2},'#ee5360'],
    ['silver','Green agate','Briar Loop','ring',{agility:3,armour:10},'#65da95'],
    ['gold','Amber','Lion’s Torque','neck',{strength:4,stamina:3},'#ffc239'],
    ['mithril','Sea opal','Tide Compass','trinket',{agility:4,stamina:3},'#46dace'],
    ['truesilver','Star quartz','Winter Halo','ring',{intelligence:5,spellPower:4},'#a1cdff'],
    ['thorium','Jade','Warden’s Knot','neck',{stamina:6,armour:42},'#51bf87'],
    ['darksteel','Black spinel','Rook Seal','trinket',{strength:7,armour:36},'#b09ed7'],
    ['adamantite','Garnet','Hawkeye Band','ring',{agility:7,stamina:4},'#fa506f'],
    ['runestone','Amethyst','Oracle’s Eye','neck',{intelligence:7,spellPower:7},'#cf85ff'],
    ['celestium','Sky sapphire','Cloudpiercer','trinket',{agility:8,stamina:6},'#43b7ff'],
    ['dragonstone','Fire opal','Drakeheart','ring',{strength:10,stamina:6},'#ff6339']
  ]
  function register(id,label,category,level,inputs,item,tint){
    const cutting=category==='Cut stones',icon='gear-'+id
    const name=(cutting?'Cut ':'Set ')+label
    d.items[id]={...item,name:label,icon,tint,crafted:true,description:'Jewelcrafting · Level '+level}
    const related=Object.keys(inputs).find(key=>d.actions[key]?.cutting)
    d.actions[id]={name,label,related,skill:'jewels',category,level,inputs,outputs:[id],icon,
      durationMs:(cutting?3000:4800)+level*100,xp:(cutting?20:70)+level*(cutting?6:14),copper:0,items:{},cutting}
  }
  for(const [metal,gem,name,slot,stats,tint] of tiers){
    const ore=metal+'Ore',level=d.actions[ore].level,cut='cut_'+metal
    register(cut,gem,'Cut stones',level,{[ore]:1},{rarity:1,sale:d.items[ore].sale+2},tint)
    d.actions[cut].related='set_'+metal
    register('set_'+metal,name,'Jewellery',level,{[cut]:2,[metal+'Bar']:1},
      {slot,stats,requiredCombat:level,rarity:level<20?2:3},tint)
  }
  // Optional recipes use gems found while mining and fishing.
  for(const [id,name,level,slot,inputs,stats,tint] of [
    ['moss','Mosslight Band',8,'ring',{emerald:1,bronzeBar:1,cut_tin:2},{agility:3,stamina:1},'#58e695'],
    ['shell','Shellkeeper',12,'trinket',{riverPearl:1,ironBar:2,cut_copper:3},{intelligence:3,spellPower:4},'#a9eaff'],
    ['coal','Coalheart',18,'neck',{rubyGem:1,silverBar:2,cut_iron:3},{strength:5,stamina:3},'#ff5269'],
    ['hart','White Hart',32,'trinket',{emerald:4,riverPearl:2,truesilverBar:3,cut_silver:6},{agility:7,stamina:4},'#4af8bc'],
    ['lunar','Lunar Signet',42,'ring',{riverPearl:4,rubyGem:2,darksteelBar:3,cut_mithril:8},{intelligence:7,spellPower:8,stamina:3},'#bf91ff'],
    ['ember','Ember Oath',55,'neck',{rubyGem:4,emerald:6,celestiumBar:5,cut_adamantite:10},{strength:10,stamina:5,armour:36},'#ff6249']
  ])register('gem_'+id,name,'Rare gems',level,inputs,{slot,stats,requiredCombat:level,rarity:level<30?3:4},tint)
}
