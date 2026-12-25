// Both launch modes read the same content. IDs are permanent save keys.
globalThis.IthraData = {
  title: 'Ithra',
  region: 'Aelvar',
  zone: 'Briarwood Vale',
  skills: {
    wayfinding: { name: 'Adventuring', icon: 'compass' }
  }
}
globalThis.IthraData.skills.adventuring={name:'Combat',icon:'helm'}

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
