// Final chapter. Each clear gives one item and marks usable by every class.
if(globalThis.IthraData.frontier){
  const d=globalThis.IthraData
  const rooms=[
    ['Star Gate','Umbral Sentry','courtGuard',56,1190,29,39,'Gate pike','Shadow'],
    ['Long Gallery','Hourglass Spider','courtWeaver',57,1340,30,42,'Glass bite','Arcane'],
    ['The Orrery','Ilse, Keeper of Hours','starKeeper',58,4640,51,72,'Pendulum','Arcane',true],
    ['Ash Chapel','Vigil Moth','ashMoth',59,1580,33,45,'Wing dust','Fire'],
    ['Eclipse Throne','The Hollow Sun','hollowSun',60,10500,67,92,'Nightfall','Shadow',true]
  ].map(([title,name,art,level,health,min,max,attack,element,boss=false],i)=>({
    title,name,art,level,health,min,max,attack,boss,mini:i===2,swing:boss?2400:2200,
    move:{name:['Dimming','Mirror Web','Lost Minute','Ash Rain','Totality'][i],element,every:boss?3:4,power:boss?150:120,mode:boss?'fury':undefined}
  }))
  const foe=rooms.at(-1),loot=foe.loot={}
  d.dungeons.court=d.actions.court={name:'The Sunless Court',zone:'court',art:'court',gate:'wayfinding',required:60,
    skill:'adventuring',story:'zenith3',rooms,foe,xp:22500,copper:8200,items:{},
    guidance:{normal:[340,140,'meal_sail'],hero:[430,190,'meal_stars']},
    lore:'Beyond the sundial, a second sun feeds on every hour stolen from the valley.'}
  for(const [role,title,type,stat,weapon,kind,slot,min,swing] of [
    ['vanguard','Eventide','Plate','strength','Night Divider','Sword','main',55,1800],
    ['ranger','Longshadow','Leather','agility','The Last Ray','Bow','ranged',48,1600],
    ['arcanist','Starless','Cloth','intelligence','Midnight Spindle','Staff','main',54,2000]
  ]){
    const key='court_'+role
    const set=d.gearSets[key]={name:title,role,ids:[],two:{stamina:12},four:{[stat]:10,guard:7}}
    const caster=role==='arcanist'
    d.items[key]={name:weapon,weaponType:kind,weaponRole:role,slot,role,rarity:5,requiredCombat:60,icon:'gear-'+key,
      stats:{[stat]:24,stamina:10,...(caster?{spellPower:22}:{})},weapon:{min,max:min+14,swing},proc:{name:'Afterglow',chance:18,power:130}}
    loot[key]=10000
    for(const [piece,label,n] of [['head','Crown',46],['chest','Coat',68],['hands','Grips',35],['feet','Boots',32]]){
      const id=key+'_'+piece
      d.items[id]={name:title+' '+label,role,slot:piece,armourType:type,requiredCombat:60,rarity:4,icon:'gear-'+id,
        stats:{[stat]:14,stamina:10,armour:n+(caster?0:role==='ranger'?8:18),...(caster?{spellPower:12}:{})},
        set:title,markSource:'court',cost:18,description:'The Sunless Court · Chest or 18 marks'}
      set.ids.push(id)
      loot[id]=80000
    }
  }
  d.items.umbraHeart={name:'Heart of Totality',slot:'neck',rarity:5,icon:'gear-umbraHeart',requiredCombat:60,
    stats:{stamina:15,armour:60,agility:14,strength:14,intelligence:14,spellPower:14},ward:{element:'Shadow',percent:15}}
  loot.umbraHeart=10000
}
// Separate activity IDs preserve paused Normal runs, queues and lifetime records.
{
  const d=globalThis.IthraData
  const trials=[
    ['hollowdeep','Cinderfall','Fire','Ashen Drape','Kilnheart Band','Slagglass Idol','the Crucible', 'fury'],
    ['belfry','Widow’s Requiem','Shadow','Veil of Reeds','Undertow Loop','Drowned Clapper','the Unquiet','drain'],
    ['moonfall','Solar Rupture','Arcane','Mantle of Orbits','Eclipse Seal','Captive Comet','Eclipse Walker','fury'],
    ['bellvault','Last Judgment','Shadow','Shroud of Silence','Othren’s Vow','Thirteenth Bell','the Bellbreaker','drain']
  ]
  if(d.dungeons.court)trials.push(['court','Black Sunrise','Shadow','Twilight Shroud','Ring of the Equinox','The Unsetting Star','Eclipse Bearer','fury'])
  if(d.dungeons.cellar)trials.push(['cellar','Thousand-Year Bloom','Nature','Mantle of Fallen Leaves','Keeper’s Promise','The Sleeping Moth','the Evergreen','drain'])
  for(const [index,[base,move,element,cloak,ring,charm,title,mode]] of trials.entries()){
    const normal=d.dungeons[base],id='heroic_'+base,t=base==='cellar'?5:index+1
    const rooms=normal.rooms.map(f=>({...f,health:Math.ceil(f.health*(f.boss?1.65:1.4)),
      min:Math.ceil(f.min*1.2),max:Math.ceil(f.max*1.2),level:Math.min(60,f.level+4)}))
    const foe=rooms.at(-1)
    foe.name+=' (Heroic)'
    foe.move={name:move,element,every:3,power:150+5*t,mode,execute:50}
    const loot=foe.loot={}
    const late=t>=3
    if(base==='court')foe.move.power=185
    for(const [slot,name,stats,rarity,weight] of [
      ['back',cloak,{stamina:2*t+1,armour:9*t},late?4:3,650000],
      ['ring',ring,{strength:2*t+2,agility:2*t+2,intelligence:2*t+2,spellPower:2*t},4,late?320000:250000],
      ['trinket',charm,{stamina:3*t,armour:6*t,agility:t+1,strength:t+1,intelligence:t+1},late?5:4,late?30000:100000]
    ]){
      const key=id+'_'+slot
      if(base==='court')for(const stat of Object.keys(stats))stats[stat]=Math.ceil(stats[stat]*1.6)
      d.items[key]={name,slot,stats,rarity,icon:'gear-'+key,requiredCombat:foe.level,
        ward:{element,percent:12}}
      loot[key]=weight
    }
    const {badges,...shared}=normal
    d.actions[id]=d.dungeons[id]={...shared,heroic:base,title,zone:id,name:normal.name+' · Heroic',
      requiresClears:[base,...normal.requiresClears||[]],rooms,foe,
      // Paid by effort. Heroic runs take longer and use more food, so a flat multiple fell behind.
      xp:{hollowdeep:975,belfry:3500,moonfall:8200,bellvault:27000,cellar:42000,court:33750}[base],copper:normal.copper*2}
  }
}
