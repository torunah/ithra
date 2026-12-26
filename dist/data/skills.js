// Both launch modes read the same content. IDs are permanent save keys.
globalThis.IthraData = {
  title: 'Ithra',
  region: 'Aelvar',
  zone: 'Briarwood Vale',
  skills: {
    wayfinding: { name: 'Adventuring', cap:60, icon: 'ui-wayfinding', tool: 'compass' }
  }
}
globalThis.IthraData.skills.adventuring={name:'Combat',cap:60,icon:'ui-adventuring',tool:'helm'}

// Stars are earned once per activity, independent of its own production bonuses.
globalThis.IthraData.professionMastery={
  stars:[25,100,500,2000,10000],
  commissionPerLevel:10,
  ranks:[
    {name:'Novice',stars:0,xp:0,every:0},
    {name:'Apprentice',stars:3,xp:5,every:0},
    {name:'Journeyman',stars:8,xp:5,every:50},
    {name:'Artisan',stars:16,xp:10,every:50},
    {name:'Expert',stars:28,xp:10,every:25},
    {name:'Grandmaster',stars:45,xp:15,every:10}
  ]
}

// Highmere contracts use stable action IDs with a single matching product.
globalThis.IthraData.hall={
  ranks:[[0,'Visitor',25],[100,'Member',35],[400,'Factor',45],[1200,'Guildmaster',55]],
  tiers:[['Local',12,10],['Caravan',24,20],['Expedition',36,30],['Royal',48,40]],
  guilds:{
    mining:['Deep Lanterns','copperOre','silverOre','thoriumOre','dragonstoneOre'],
    fishing:['River Wardens','minnow','carp','snapper','koi'],
    herbalism:['Green Circle','herb_vale0','herb_reach1','herb_pass1','herb_keep1'],
    smithing:['Bellfounders','copperBar','silverBar','thoriumBar','dragonstoneBar'],
    cooking:['Hearthkeepers','meal_crisp','meal_carpRoll','meal_ruby','meal_stars'],
    alchemy:['Glass Society','flask_valeFury','flask_reachFury','flask_passFury','flask_keepFury'],
    jewels:['Prism Court','cut_copper','cut_silver','cut_thorium','cut_dragonstone'],
    woodcutting:['Green Axes','log_ash','log_birch','log_cypress','log_wyrm'],
    carpentry:['Keelwrights','board_ash','board_birch','board_cypress','board_wyrm']
  }
}

globalThis.IthraData.hall.charters={
  supply:{name:'Supplier’s seal',icon:'shop',price:15000,bonus:10,detail:'Discount on vendor stock. Savings round down per item.'},
  broker:{name:'Export licence',icon:'seal',price:50000,bonus:10,detail:'Higher vendor payouts on non-stock profession goods, rounded down per item. Guild prices stay separate.'},
  patron:{name:'Guild patronage',icon:'ui-trophy',price:125000,bonus:50,detail:'More reputation on every delivery, across all nine guilds.'}
}

// Each workshop stage adds to the preceding stage. IDs also guard repeat clicks.
globalThis.IthraData.hall.buildings={
  house:{name:'Lantern Cottage',icon:'ui-city',price:10000,materials:{board_ash:20,copperBar:12},slots:8},
  loft:{name:'Survey loft',icon:'ui-mining',requires:'house',price:20000,materials:{board_juniper:16,cut_tin:10},skills:['mining','woodcutting','herbalism','fishing'],xp:5},
  atlas:{name:'Map library',icon:'ui-adventuring',requires:'loft',price:85000,materials:{board_pine:30,goldBar:12,cut_gold:8},skills:['mining','woodcutting','herbalism','fishing'],xp:5},
  shop:{name:'Maker’s shed',icon:'anvil',requires:'house',price:20000,materials:{board_ash:24,tinBar:16},skills:['carpentry','smithing','jewels'],xp:5},
  mill:{name:'Waterwheel',icon:'ui-carpentry',requires:'shop',price:85000,materials:{board_pine:24,goldBar:18,ironBar:24},skills:['carpentry','smithing','jewels'],xp:5},
  stove:{name:'Kitchen garden',icon:'ui-cooking',requires:'house',price:20000,materials:{board_juniper:12,herb_reach0:24,meal_perchPan:8},skills:['cooking','alchemy'],xp:5},
  kiln:{name:'Copper still',icon:'ui-alchemy',requires:'stove',price:85000,materials:{copperBar:48,flask_passFury:12,meal_pikeChowder:12},skills:['cooking','alchemy'],xp:5}
}

globalThis.IthraData.wildlife={
  encounter:512,befriend:16,baseCoin:25,perLevel:5,
  habitats:{
    mining:{event:'A singing geode',name:'Chime',species:'Amber bat',story:'A pair of amber ears twitches inside the hollow stone.'},
    fishing:{event:'Ripples at the weir',name:'Pip',species:'Glass newt',story:'A tiny newt swims upstream to nose a lost coin purse onto the bank.'},
    herbalism:{event:'A moving thicket',name:'Sorrel',species:'Sprout hare',story:'Two long leaves stand upright. A moment later, the whole bush hops away.'},
    woodcutting:{event:'Knock at the hollow',name:'Burr',species:'Pine owl',story:'An owl knocks back from a knothole, matching every stroke of the axe.'},
    wayfinding:{event:'The old survey trail',name:'Cinder',species:'Wayfox',story:'White-tipped ears mark the path to a buried surveyor’s cache.'}
  }
}
