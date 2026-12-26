globalThis.IthraData.items = {
  note: {name: 'Field note', icon: 'scroll', description: 'Sketches of the trails through Briarwood.'},
  seal: {name: 'Courier seal', icon: 'seal', description: 'Proof of a message delivered to the watchtower.'}
}
Object.assign(globalThis.IthraData.items,{
  pelt:{name:'Wolf pelt',icon:'pelt',description:'A thick grey hide from a timber wolf.'},
  tusk:{name:'Boar tusk',icon:'tusk',description:'A curved ivory tusk from a bristle boar.'}
})

// Slot IDs are persistent. Paired slots accept the same type of item.
globalThis.IthraData.slots={
  head:'Head',neck:'Neck',shoulders:'Shoulders',back:'Back',chest:'Chest',hands:'Hands',legs:'Legs',
  feet:'Feet',ring1:'Ring 1',ring2:'Ring 2',trinket1:'Trinket 1',trinket2:'Trinket 2',
  main:'Main hand',off:'Off hand',ranged:'Ranged'
}
globalThis.IthraData.rarities=['Poor','Common','Uncommon','Rare','Epic','Legendary']
globalThis.IthraData.attributes={
  strength:'Strength',agility:'Agility',intelligence:'Intelligence',spellPower:'Spell Power',stamina:'Stamina',armour:'Armour'
}
Object.assign(globalThis.IthraData.items,{
  bow:{name:'Ashwood Bow',slot:'ranged',weapon:{min:5,max:9,swing:2000},stats:{agility:3},starter:true,description:'A light hunting bow cut from a single branch of ash.'},
  recruitSword:{name:'Recruit’s Sword',slot:'main',weapon:{min:4,max:7,swing:1400},stats:{strength:1},starter:true,recruit:true,description:'A plain practice blade, given to every new Vanguard.'},
  noviceStaff:{name:'Novice’s Staff',slot:'main',role:'arcanist',weapon:{min:7,max:12,swing:2200},stats:{intelligence:1},starter:true,recruit:true,description:'A rowan branch with a small blue stone, given to every new Arcanist.'},
  vest:{name:'Leather Jerkin',slot:'chest',stats:{armour:20},starter:true,description:'Padded leather with reinforced stitching.'},
  boots:{name:'Trail Boots',slot:'feet',stats:{stamina:1},starter:true,description:'Soft-soled boots for silent steps on the forest floor.'},
  cloak:{name:'Greyfur Mantle',slot:'back',rarity:2,stats:{stamina:2}},
  fang:{name:'Wolf Fang',slot:'neck',rarity:2,stats:{agility:1}},
  gloves:{name:'Tracker’s Gloves',slot:'hands',rarity:2,stats:{agility:1,stamina:1}},
  moon:{name:'Moonstone Band',slot:'ring',rarity:3,stats:{agility:1,stamina:2}},
  knife:{name:'Briar Blade',slot:'main',rarity:3,stats:{agility:1,armour:20}},
  charm:{name:'Forest Charm',slot:'trinket',rarity:3,stats:{stamina:4}},
  longbow:{name:'Howling Longbow',slot:'ranged',weapon:{min:7,max:11,swing:1800},rarity:4,stats:{agility:5,stamina:2}},
  helmBoar:{name:'Tuskguard Helm',slot:'head',rarity:2,stats:{armour:20}},
  pants:{name:'Hide Leggings',slot:'legs',rarity:2,stats:{stamina:2}},
  guard:{name:'Bristle Spaulders',slot:'shoulders',rarity:2,stats:{armour:20,stamina:1}},
  ruby:{name:'Redstone Ring',slot:'ring',rarity:3,stats:{armour:20,stamina:2}},
  shield:{name:'Ironwood Shield',slot:'off',rarity:3,stats:{armour:40}},
  idol:{name:'Sunstone Idol',slot:'trinket',rarity:3,stats:{agility:1,stamina:2}},
  plate:{name:'Canyon Heartguard',slot:'chest',rarity:4,stats:{armour:60,stamina:5}}
})
// Materials are guaranteed. Equipment comes from the monster tables.
Object.assign(globalThis.IthraData.items,{
  cloth:{name:'Linen',icon:'cloth.png',description:'Rough cloth cut from a bandit’s scarf.'},
  ore:{name:'Pyrite',sale:10,icon:'ore.png',description:'A glint of false gold in the mill tunnels.'},
  scrap:{name:'Iron scrap',icon:'scrap.png',description:'A piece of battered orc mail.'},
  rune:{name:'Storm rune',icon:'rune.png',description:'A stone that crackles in your palm.'},
  reed:{name:'Spearwood',icon:'reed.png',description:'A straight shaft of seasoned marsh cane.'},
  moss:{name:'Witch moss',icon:'moss.png',description:'Luminous moss harvested in Blackreed.'},
  silk:{name:'Dusk silk',icon:'silk.png',description:'Dark thread woven under the stars.'},
  shard:{name:'Star glass',icon:'shard.png',description:'A sliver of an elven blade.'},
  bone:{name:'Old bone',icon:'bone.png',description:'Scorched by the fall of Cinderwatch.'},
  ember:{name:'Soul ash',icon:'ember.png',description:'These embers burn without heat.'},
  roadboots:{name:'Roadrunner Boots',slot:'feet',rarity:2,stats:{agility:2,stamina:2}},
  pithelm:{name:'Deepdelver Helm',slot:'head',rarity:2,stats:{agility:2,armour:35}},
  ironaxe:{name:'Ironjaw Hatchet',slot:'main',rarity:3,stats:{agility:3,stamina:3}},
  skyward:{name:'Skycaller Pendant',slot:'neck',rarity:3,stats:{agility:3,stamina:4}},
  reedguard:{name:'Reedwoven Guards',slot:'hands',rarity:3,stats:{agility:4,armour:45}},
  hagstone:{name:'Witchlight Stone',slot:'trinket',rarity:3,stats:{agility:4,stamina:6}},
  veil:{name:'Starlit Veil',slot:'back',rarity:4,stats:{agility:5,stamina:6}},
  crescent:{name:'Crescent Signet',slot:'ring',rarity:4,stats:{agility:6,armour:60}},
  bones:{name:'Garrison Pauldrons',slot:'shoulders',rarity:4,stats:{agility:7,stamina:8,armour:80}},
  pyreheart:{name:'Heart of the Pyre',slot:'trinket',rarity:5,stats:{agility:10,stamina:10}}
})
// Gear can stack in the bag. Each copy occupies one slot when equipped.
Object.assign(globalThis.IthraData.items,{
  furwrap:{name:'Rough Fur Wrap',slot:'back',stats:{stamina:1}},
  bracers:{name:'Bristle Mitts',slot:'hands',stats:{armour:8}},
  sash:{name:'Roadside Scarf',slot:'neck',stats:{stamina:1}},
  quarry:{name:'Quarry Boots',slot:'feet',stats:{armour:12}},
  buckler:{name:'Dented Buckler',slot:'off',stats:{armour:15}},
  bead:{name:'Painted Bead',slot:'trinket',stats:{stamina:1}},
  waders:{name:'Reed Waders',slot:'legs',stats:{stamina:2}},
  hood:{name:'Moss Hood',slot:'head',stats:{armour:15}},
  silkglove:{name:'Silk Gloves',slot:'hands',stats:{agility:1}},
  plainband:{name:'Silver Band',slot:'ring',stats:{stamina:2}},
  chain:{name:'Sooty Chainmail',slot:'chest',stats:{armour:25}},
  cowl:{name:'Burial Cowl',slot:'head',stats:{stamina:2}},
  purse:{name:'Cutpurse’s Coin',slot:'trinket',rarity:3,stats:{agility:2,stamina:2}},
  outlaw:{name:'Blackroad Dirk',slot:'main',rarity:4,stats:{agility:5,stamina:3}},
  nugget:{name:'Giltstone Ring',slot:'ring',rarity:3,stats:{agility:2,armour:25}},
  cavern:{name:'Cavern Ward',slot:'off',rarity:4,stats:{agility:4,armour:55}},
  warbelt:{name:'Raider’s Grips',slot:'hands',rarity:2,stats:{agility:2,armour:12}},
  bloodplate:{name:'Ravager’s Hauberk',slot:'chest',rarity:4,stats:{agility:5,armour:70}},
  totem:{name:'Carved Totem',slot:'trinket',rarity:2,stats:{agility:2,stamina:1}},
  tempest:{name:'Mantle of Thunder',slot:'shoulders',rarity:4,stats:{agility:5,stamina:5}},
  marshhide:{name:'Marshhide Cape',slot:'back',rarity:2,stats:{agility:2,stamina:2}},
  barbed:{name:'Blackreed Spear',slot:'main',rarity:4,stats:{agility:6,stamina:5}},
  vines:{name:'Twisted Vine Loop',slot:'ring',rarity:2,stats:{agility:2,stamina:2}},
  swamp:{name:'Whispering Mask',slot:'head',rarity:4,stats:{agility:6,armour:60}},
  dusk:{name:'Twilight Treads',slot:'feet',rarity:2,stats:{agility:3,stamina:2}},
  starbow:{name:'Grove Bow',slot:'ranged',rarity:3,stats:{agility:4},weapon:{min:7,max:10,swing:1800}},
  nightfall:{name:'Nightfall',slot:'ranged',rarity:5,stats:{agility:9,stamina:5},weapon:{min:10,max:15,swing:1600}},
  starcoat:{name:'Runed Coat',slot:'chest',rarity:2,stats:{agility:3,armour:30}},
  silvered:{name:'Silvered Greaves',slot:'legs',rarity:3,stats:{agility:4,armour:50}},
  dawn:{name:'Dawn’s Edge',slot:'main',rarity:5,stats:{agility:10,stamina:7}},
  visor:{name:'Tarnished Visor',slot:'head',rarity:2,stats:{agility:3,armour:40}},
  ironmarch:{name:'Ironmarch Boots',slot:'feet',rarity:3,stats:{agility:5,stamina:4}},
  bulwark:{name:'The Last Bastion',slot:'off',rarity:5,stats:{agility:8,stamina:9,armour:110}},
  ashchain:{name:'Ashen Chain',slot:'neck',rarity:2,stats:{agility:3,stamina:4}},
  shroud:{name:'Grave Shroud',slot:'back',rarity:3,stats:{agility:4,stamina:5}},
  diadem:{name:'Crown of Cinders',slot:'head',rarity:4,stats:{agility:7,stamina:8,armour:80}}
})
// Exclusive boss rewards. Item IDs persist in inventory and equipment saves.
Object.assign(globalThis.IthraData.items,{
  rimecloak:{name:'Mantle of Rime',slot:'back',rarity:4,stats:{agility:3,stamina:3}},
  icefang:{name:'Winterfang Pendant',slot:'neck',rarity:4,stats:{agility:4,armour:15}},
  packring:{name:'Band of the Pack',slot:'ring',rarity:4,stats:{agility:3,stamina:2}},

  brasstreads:{name:'Brasshide Treads',slot:'feet',rarity:4,stats:{stamina:3,armour:35}},
  rushguard:{name:'Redstone Rampart',slot:'off',rarity:4,stats:{agility:2,armour:55}},
  tuskbreaker:{name:'Tuskbreaker',slot:'main',rarity:4,stats:{agility:4,stamina:2}},

  jackhood:{name:'Hood of the Outlaw King',slot:'head',rarity:4,stats:{agility:5,stamina:3}},
  cutpurse:{name:'Jack’s Loaded Dice',slot:'trinket',rarity:4,stats:{agility:5,armour:25}},
  highwaybow:{name:'The Toll Collector',slot:'ranged',rarity:4,weapon:{min:8,max:12,swing:1700},stats:{agility:6,stamina:2}},

  warpauldrons:{name:'Ironjaw Pauldrons',slot:'shoulders',rarity:4,stats:{agility:5,armour:60}},
  graskaxe:{name:'Grask’s Splitter',slot:'main',rarity:4,stats:{agility:7,stamina:3}},
  ironjaw:{name:'Warlord’s Warhorn',slot:'trinket',rarity:4,stats:{agility:6,stamina:5}},

  rootplate:{name:'Barkskin Greaves',slot:'legs',rarity:4,stats:{agility:6,armour:78}},
  fengrasp:{name:'Grasp of the Fen',slot:'hands',rarity:4,stats:{agility:7,stamina:5}},
  seedheart:{name:'Heartwood Locket',slot:'neck',rarity:4,stats:{agility:6,stamina:7}},

  starveil:{name:'Veil of Falling Stars',slot:'back',rarity:4,stats:{agility:8,armour:55}},
  lunarband:{name:'Band of the Crescent',slot:'ring',rarity:4,stats:{agility:7,stamina:7}},
  moonstride:{name:'Moonstriders',slot:'feet',rarity:4,stats:{agility:7,armour:65}},
  eclipse:{name:'Eclipse, Eye of the Grove',slot:'trinket',rarity:5,stats:{agility:12,stamina:9,armour:45}},

  kingmail:{name:'Mail of the Fallen King',slot:'chest',rarity:4,stats:{agility:8,stamina:7,armour:100}},
  ashcrown:{name:'Ashen Warhelm',slot:'head',rarity:4,stats:{agility:9,armour:75}},
  pyreguard:{name:'Pyreguard',slot:'off',rarity:4,stats:{agility:8,armour:110}},
  lastflame:{name:'Last Flame of Cinderwatch',slot:'main',rarity:5,stats:{agility:15,stamina:10,armour:65}}
})
for(const [id,item] of Object.entries(globalThis.IthraData.items)){
  item.rarity??=1
  item.icon??='gear-'+id
}
globalThis.IthraData.basicBow={min:5,max:7,swing:1600}

// Prices are in copper. Only merchant stock can be bought.
globalThis.IthraData.city={
  name:'Highmere',art:'highmere', resale:[1,25,90,350,1800,12000],
  vendors:{
    forge:{name:'Ember & Anvil',keeper:'Bren the Smith',icon:'gear-vest',gear:true,
      stock:{rivets:95,citycap:160,guardblade:280,watchshield:450,elmguard:725,chaincoat:1100,highbow:1850,signet:2800}},
    goods:{name:'The Trading Post',keeper:'Mira the Supplier',icon:'shop',gear:false,
      stock:{pelt:12,tusk:16,cloth:25,scrap:55,rune:80,reed:115,moss:150,silk:220,shard:300,bone:410,ember:550,note:8,seal:35}}
  }
}
Object.assign(globalThis.IthraData.items,{
  rivets:{name:'Riveted Gloves',slot:'hands',rarity:1,stats:{agility:1}},
  citycap:{name:'Watchman’s Cap',slot:'head',rarity:1,stats:{armour:12,stamina:1}},
  guardblade:{name:'Guard’s Shortsword',slot:'main',rarity:1,stats:{agility:2}},
  watchshield:{name:'Gatekeeper’s Shield',slot:'off',rarity:2,stats:{armour:28,stamina:1}},
  elmguard:{name:'Elmwood Bow',slot:'ranged',rarity:2,stats:{agility:3},weapon:{min:6,max:9,swing:1800}},
  chaincoat:{name:'Highmere Hauberk',slot:'chest',rarity:2,stats:{armour:35,stamina:2}},
  highbow:{name:'Cityguard Longbow',slot:'ranged',rarity:3,stats:{agility:4},weapon:{min:7,max:10,swing:1800}},
  signet:{name:'Guild Signet',slot:'ring',rarity:3,stats:{agility:3,stamina:1}}
})
for(const id of Object.keys(globalThis.IthraData.city.vendors.forge.stock)){
  const item=globalThis.IthraData.items[id]
  item.icon='gear-'+id
  item.description='Highmere · Ember & Anvil'
}
{
  const d=globalThis.IthraData
  for(const [id,name,icon] of [['brush','Fox brush','pelt'],['hide','Bear hide','pelt'],['sting','Scorpion barb','tusk'],['scale','Canyon scale','tusk']]){
    d.items[id]={name,icon,rarity:1,description:'A crafting material from a starter hunt.'}
  }
  for(const [prefix,names] of Object.entries({
    fox:['Russet Wrap','Quickstep Boots','Briar Signet','Emberwhisker'],
    bear:['Hide Mantle','Honeycomb Boots','Bearheart Band','Ursine Claw'],
    scorpion:['Dust Cape','Dunewalkers','Amber Coil','Stingblade'],
    drake:['Crest Cape','Scale Treads','Sunscale Ring','Redspine']
  }))names.forEach((name,i)=>{
    const id=prefix+i
    d.items[id]={name,slot:['back','feet','ring','main'][i],icon:'gear-'+id,rarity:i+1,
      stats:[{armour:9},{stamina:1,armour:10},{agility:2,stamina:1},{agility:4,armour:15}][i]}
  })
}

// Provisions are sold alongside supplies at Highmere's Trading Post.
globalThis.IthraData.items.ration={name:'Trail ration',icon:'bag',rarity:1,starting:15,
  description:'Restores 12% of your health, at least 8 HP. Shared 4s eating cooldown.'}
globalThis.IthraData.city.vendors.goods.stock={ration:6,...globalThis.IthraData.city.vendors.goods.stock}

globalThis.IthraData.bags={base:24,tiers:[
  ['Waxed Satchel',8,250],['Hide Knapsack',12,1000],['Farwalker’s Pack',16,4000],
  ['Ironbound Haversack',24,12000],['Runestitched Bag',32,30000],['Bottomless Holdall',128,90000]
]}

{
  const d=globalThis.IthraData
  for(const [id,name,role,slot,stats,min,max,swing] of [
    ['thornshot','Thornstring','ranger','ranged',{agility:4},6,10,1600],
    ['oathsteel','Oathsteel Saber','vanguard','main',{strength:3,armour:12},6,9,1500],
    ['spellstaff','Lamplight Staff','arcanist','main',{intelligence:4,spellPower:5},9,14,2100]
  ]){
    d.items[id]={name,role,slot,stats,rarity:3,icon:'gear-'+id,weapon:{min,max,swing},description:'Highmere · Ember & Anvil'}
    d.city.vendors.forge.stock[id]=1600
  }
  // Every ten levels the smith sells a plain Rare kit. Regional bosses still drop better weapons.
  // Key, name, Combat, main stat, sword damage, chest armour, head armour, stamina, shared stats, prices.
  for(const [key,name,rank,power,low,high,chest,head,stamina,shared,prices] of [
    ['watch','Nightwatch',20,6,14,20,44,24,4,2,[30000,20000,15000]],
    ['bell','Bellforged',30,7,16,23,56,32,5,4,[100000,70000,50000]],
    ['snow','Snowgate',40,10,21,30,70,42,7,5,[300000,200000,150000]],
    ['hearth','Hearthguard',50,14,33,43,84,52,9,7,[600000,400000,300000]]
  ]){
    const add=(part,label,price,item)=>{
      const id=key+part
      d.items[id]={name:name+' '+label,rarity:3,requiredCombat:rank,icon:'gear-'+id,description:'Highmere · Ember & Anvil',...item}
      d.city.vendors.forge.stock[id]=price
    }
    const all={agility:shared,strength:shared,intelligence:shared,spellPower:shared-1}
    add('Sword','Sword',prices[0],{slot:'main',role:'vanguard',weaponType:'Sword',stats:{strength:power,armour:12},weapon:{min:low,max:high,swing:1800}})
    add('Bow','Bow',prices[0],{slot:'ranged',role:'ranger',weaponType:'Bow',stats:{agility:power},weapon:{min:low-1,max:high-1,swing:1600}})
    add('Staff','Staff',prices[0],{slot:'main',role:'arcanist',weaponType:'Staff',stats:{intelligence:power,spellPower:power},weapon:{min:low+1,max:high+1,swing:2000}})
    add('Coat','Coat',prices[1],{slot:'chest',armourType:'Mail',stats:{armour:chest,stamina,...all}})
    add('Helm','Helm',prices[2],{slot:'head',armourType:'Mail',stats:{armour:head,stamina:stamina-2,...all}})
  }
  for(const [id,strength,min,max,swing] of [
    ['knife',1,5,7,1400],['guardblade',1,5,8,1500],['ironaxe',3,8,13,1800],
    ['outlaw',2,6,9,1400],['barbed',4,10,16,1700],['dawn',7,13,20,1500],
    ['tuskbreaker',3,9,14,1800],['graskaxe',6,14,21,1900],['lastflame',10,17,26,1600],
    ['fox3',2,6,9,1400],['bear3',3,8,12,1700],['scorpion3',2,6,10,1400],['drake3',3,8,13,1700]
  ]){
    d.items[id].stats.strength=strength
    d.items[id].weapon={min,max,swing}
  }
  for(const [id,n] of Object.entries({bracers:1,guard:1,helmBoar:1,rivets:1,chaincoat:2,plate:3,warbelt:2,bloodplate:3,warpauldrons:4,rootplate:4,bones:5,kingmail:6,ashcrown:5}))d.items[id].stats.strength=n
  for(const [id,name,chance,power] of [
    ['thornshot','Briar Volley',10,65],['oathsteel','Riposte',12,60],['spellstaff','Wickfire',15,60],
    ['longbow','Frost Arrow',5,150],['highwaybow','Double Toll',12,100],['nightfall','Moonstrike',15,140],
    ['tuskbreaker','Gore',10,100],['graskaxe','Sundering Echo',16,110],['dawn','Daybreak',18,120],
    ['lastflame','Cinderstorm',20,150]
  ])d.items[id].proc={name,chance,power}
  d.effects={
    rimecloak:['Winter Hide','guard',3],icefang:['Cold Snap','precision',3],packring:['Pack Instinct','criticalBonus',10],
    brasstreads:['Second March','recovery',3],rushguard:['Brace','guard',4],jackhood:['Ambush','criticalBonus',15],
    cutpurse:['Lucky Six','precision',4],warpauldrons:['Ironwall','guard',4],ironjaw:['War Cry','criticalBonus',20],
    rootplate:['Thick Bark','guard',5],fengrasp:['Viper Grip','precision',4],seedheart:['Regrowth','recovery',6],
    starveil:['Stardust','precision',5],lunarband:['Waxing Moon','criticalBonus',25],moonstride:['Moonwell','recovery',5],
    eclipse:['Total Eclipse','criticalBonus',35],kingmail:['Last Stand','guard',6],ashcrown:['Ashen Sight','precision',6],
    pyreguard:['Ember Ward','guard',7],bulwark:['Wall of Stone','guard',8],pyreheart:['Rekindle','recovery',9]
  }
  d.gearSets={
    trails:{name:'Trailguard',ids:['helmBoar','guard','cloak','gloves'],two:{armour:18},four:{strength:2,agility:2}},
    winter:{name:'Frostbound Hunt',ids:['rimecloak','icefang','packring','longbow'],two:{agility:2},four:{precision:5}},
    depths:{name:'Hollowdeep Watch',ids:['lampCap','oreGrips','korrSeal','shaftBoots'],two:{stamina:2,spellPower:2},four:{recovery:5}},
    iron:{name:'Ironjaw Legion',ids:['warpauldrons','graskaxe','ironjaw','bloodplate'],two:{strength:3},four:{criticalBonus:25}},
    moon:{name:'Court of Stars',ids:['starveil','lunarband','moonstride','eclipse'],two:{agility:4,intelligence:4},four:{precision:7}},
    ash:{name:'Cinderwatch Guard',ids:['kingmail','ashcrown','pyreguard','lastflame'],two:{armour:50},four:{guard:8}}
  }
  for(const set of Object.values(d.gearSets))for(const id of set.ids)if(d.items[id])d.items[id].set=set.name
  for(const [id,e] of Object.entries(d.effects))d.items[id].effect=e
}

// Independent caster rolls on shared loot. Existing saves reference these item IDs.
{
  const {items}=globalThis.IthraData
  const casterGear={
    // Intelligence, Spell Power
    fang:[1,1],gloves:[1,1],moon:[2,1],charm:[2,3],cloak:[1,1],ruby:[1,3],idol:[3,3],
    furwrap:[1,0],sash:[1,1],bead:[2,1],hood:[2,1],silkglove:[1,2],plainband:[1,0],
    fox2:[2,2],bear2:[2,2],scorpion2:[2,2],drake2:[2,2],icefang:[3,3],packring:[3,2],
    rimecloak:[3,2],brasstreads:[2,2],rushguard:[2,1],signet:[3,3],citycap:[2,1],
    roadboots:[2,2],pithelm:[2,2],purse:[2,1],nugget:[2,2],cavern:[3,3],jackhood:[4,3],
    skyward:[4,4],totem:[3,3],tempest:[5,4],warbelt:[2,2],ironjaw:[5,4],bloodplate:[3,2],
    reedguard:[4,4],hagstone:[5,5],vines:[3,3],marshhide:[2,2],swamp:[5,4],dusk:[3,2],
    fengrasp:[6,5],seedheart:[7,4],veil:[5,4],crescent:[6,4],starcoat:[5,5],silvered:[4,3],
    starveil:[7,5],lunarband:[7,5],moonstride:[6,5],eclipse:[9,7],shroud:[5,4],diadem:[7,5],
    bones:[6,4],pyreheart:[9,7],ashchain:[4,4],ashcrown:[8,6],pyreguard:[6,6],kingmail:[6,5]
  }
  for(const [id,[intelligence,spellPower]] of Object.entries(casterGear)){
    items[id].stats.intelligence=intelligence
    if(spellPower)items[id].stats.spellPower=spellPower
  }
}
