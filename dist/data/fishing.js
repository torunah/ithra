{
  const d=globalThis.IthraData
  d.skills.fishing={name:'Fishing',icon:'ui-fishing',tool:'fish-minnow',cap:60}
  d.fishing={mastery:[0,25,100,250,500,1000],doublePerRank:5,pearlChance:0.005,
    waters:['Highmere Millpond','Briarwood River','Redstone Inlet','Frostglass Sound','The Starfall Deep']}
  d.items.lanternfin={name:'Lanternfin',icon:'fish-lanternfin',rarity:3,sale:60,description:'A luminous rare catch from upgraded fishing rods. Sell at the Trading Post.'}
  d.items.riverPearl={name:'Moon pearl',icon:'fish-pearl',rarity:3,sale:180,description:'A rare find in all fishing waters. Use in Jewelcrafting or sell at the Trading Post.'}
  // Species, name, level, water, cast time, XP, resale, ration yield.
  const shoals=[
    ['minnow','Goldfin Minnow',1,0,3000,16,4,1],
    ['perch','Reed Perch',5,0,3400,26,6,1],
    ['trout','Briar Trout',10,1,3800,42,9,2],
    ['carp','Sunscale Carp',15,1,4200,62,12,2],
    ['pike','River Pike',20,1,4500,86,16,3],
    ['bream','Ember Bream',25,2,4800,110,20,3],
    ['mackerel','Storm Mackerel',30,2,5100,142,24,4],
    ['snapper','Ruby Snapper',35,2,5400,175,29,5],
    ['salmon','Glacier Salmon',40,3,5700,220,35,6],
    ['icefin','Icefin Pike',45,3,6000,265,42,7],
    ['grouper','Dusk Grouper',50,4,6400,320,50,8],
    ['marlin','Star Marlin',55,4,6700,380,60,10],
    ['koi','Astral Koi',60,4,7000,0,75,12]
  ]
  for(const [id,name,level,water,durationMs,xp,sale,rations] of shoals){
    const icon='fish-'+id,place=d.fishing.waters[water]
    d.items[id]={name,icon,rarity:1,sale,description:place+' · Pack into trail rations in Fishing or sell at the Trading Post.'}
    d.actions[id]={name:'Catch '+name,label:name,skill:'fishing',level,icon,place,water,durationMs,xp,copper:0,items:{[id]:1},rations}
  }
}
