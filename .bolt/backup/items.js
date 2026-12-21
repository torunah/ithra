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
  agility:'Agility',stamina:'Stamina',armour:'Armour'
}
Object.assign(globalThis.IthraData.items,{
  bow:{name:'Ashwood Bow',slot:'ranged',weapon:{min:5,max:9,swing:2000},stats:{agility:3},starter:true,description:'A light hunting bow cut from a single branch of ash.'},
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
  ore:{name:'Pyrite',icon:'ore.png',description:'A glint of false gold in the mill tunnels.'},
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
Object.assign(globalThis.IthraData.items,{
  matriarchMaw:{name:'Matriarch’s Maw',slot:'main',rarity:4,stats:{agility:4,stamina:2},weapon:{min:8,max:13,swing:1700}},
  greyhide:{name:'Greyhide Drape',slot:'back',rarity:4,stats:{armour:30,stamina:4}},
  howlstone:{name:'Howlstone',slot:'trinket',rarity:4,stats:{agility:2,stamina:6}},
  alphaStride:{name:'Alpha Stride',slot:'feet',rarity:4,stats:{agility:3,stamina:3,armour:20}},
  tuskguardPlate:{name:'Tuskguard Plate',slot:'chest',rarity:4,stats:{armour:80,stamina:8}},
  chiefSeal:{name:'Chieftain’s Seal',slot:'neck',rarity:4,stats:{agility:4,stamina:6}},
  ironhideFists:{name:'Ironhide Fists',slot:'hands',rarity:4,stats:{agility:5,armour:55}},
  canyonCrusher:{name:'Canyon Crusher',slot:'main',rarity:4,stats:{agility:5},weapon:{min:12,max:18,swing:2100}},
  blackroadMask:{name:'Blackroad Mask',slot:'head',rarity:4,stats:{agility:5,armour:60}},
  thiefSignet:{name:'Thieves’ Signet',slot:'ring',rarity:4,stats:{agility:6,stamina:4}},
  millstoneMaul:{name:'Millstone Maul',slot:'main',rarity:4,stats:{stamina:8},weapon:{min:14,max:20,swing:2300}},
  grainroadCloak:{name:'Grainroad Cloak',slot:'back',rarity:4,stats:{agility:6,stamina:5,armour:50}},
  ironpauldrons:{name:'Ironjaw Greatpauldrons',slot:'shoulders',rarity:4,stats:{agility:8,stamina:7,armour:95}},
  stormFocus:{name:'Stormcaller Focus',slot:'trinket',rarity:4,stats:{agility:6,stamina:10}},
  waraxe:{name:'Ravager’s Waraxe',slot:'main',rarity:4,stats:{agility:8},weapon:{min:18,max:26,swing:2200}},
  warplate:{name:'Warchief’s Warplate',slot:'chest',rarity:4,stats:{armour:130,stamina:12}},
  mirespike:{name:'Mirespike',slot:'main',rarity:4,stats:{agility:10,stamina:8},weapon:{min:24,max:32,swing:2300}},
  fenwardenWaders:{name:'Fenwarden Waders',slot:'legs',rarity:4,stats:{agility:9,stamina:10,armour:90}},
  mireheart:{name:'Mireheart Loop',slot:'ring',rarity:4,stats:{agility:10,stamina:9}},
  ghostlight:{name:'Ghostlight Lantern',slot:'trinket',rarity:4,stats:{agility:8,stamina:14}},
  astralGauntlets:{name:'Astral Gauntlets',slot:'hands',rarity:4,stats:{agility:11,armour:105}},
  wardenAegis:{name:'Warden’s Aegis',slot:'off',rarity:4,stats:{agility:9,stamina:10,armour:160}},
  silverleaf:{name:'Silverleaf Circlet',slot:'head',rarity:4,stats:{agility:12,armour:120}},
  moonthread:{name:'Moonthread Cloak',slot:'back',rarity:4,stats:{agility:12,stamina:10,armour:70}},
  evenstar:{name:'Evenstar',slot:'ranged',rarity:5,stats:{agility:14,stamina:8},weapon:{min:14,max:20,swing:1500}},
  cinderSabatons:{name:'Cinderplate Sabatons',slot:'feet',rarity:4,stats:{agility:10,stamina:12,armour:140}},
  pyrevambraces:{name:'Pyrewrought Vambraces',slot:'hands',rarity:4,stats:{agility:12,armour:130}},
  censer:{name:'Reliquary Censer',slot:'trinket',rarity:4,stats:{agility:12,stamina:16}},
  gravebane:{name:'Gravebane',slot:'main',rarity:4,stats:{agility:14,stamina:10},weapon:{min:30,max:44,swing:2400}},
  kingsbane:{name:'Kingsbane',slot:'main',rarity:5,stats:{agility:16,stamina:12},weapon:{min:34,max:50,swing:2200}},
  matriarchPelt:{name:'Matriarch’s Pelt',icon:'pelt.png',description:'The winter hide of the Grey Matriarch.'},
  chiefTusk:{name:'Chieftain’s Tusk',icon:'tusk.png',description:'A trophy tusk from the Ironhide Chieftain.'},
  tollSeal:{name:'Tollkeeper’s Seal',icon:'seal.png',description:'The badge of the Tollkeeper.'},
  warSigil:{name:'Warlord’s Sigil',icon:'rune.png',description:'A crackling standard rune.'},
  mireHeart:{name:'Mire Heart',icon:'moss.png',description:'A pulsing heart from the fen.'},
  lunarSilk:{name:'Moonwarden’s Silk',icon:'silk.png',description:'Thread spun beneath the grove moon.'},
  cinderEmber:{name:'Cinder Heart',icon:'ember.png',description:'The last burning coal of the Cinder King.'}
})
for(const [id,item] of Object.entries(globalThis.IthraData.items)){
  item.rarity??=1
  item.icon??='gear-'+id
}
globalThis.IthraData.basicBow={min:5,max:7,swing:1600}
