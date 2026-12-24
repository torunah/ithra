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
