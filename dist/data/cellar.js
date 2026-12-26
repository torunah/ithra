// The Amber Cellar bridges Combat 50 to 60. It needs the Briarwild story.
if(globalThis.IthraData.frontier){
  const d=globalThis.IthraData
  const rooms=[
    ['Cider Stair','Cask Hermit','caskHermit','Tap slam',47,940,25,36,2300,'Cellar Damp','Frost',4,122],
    ['Press Hall','Old Grindle','oldGrindle','Screw down',48,3250,44,64,2500,'Last Pressing','Nature',3,145,'drain'],
    ['Drip Gallery','Resin Wasp','resinWasp','Sting',48,980,26,37,2000,'Hot Sap','Fire',4,122],
    ['Under-Furnace','Ember Taproot','emberTaproot','Root lash',49,1080,27,39,2400,'Stoke','Fire',4,125],
    ['The Nursery','The Grafter','theGrafter','Shear',50,3450,45,66,2300,'Clean Cut','Nature',3,145,'fury'],
    ['First Ring','Maudrin, First Keeper','maudrin','Lantern swing',50,7700,56,81,2500,'Amber Embrace','Nature',3,150,'fury']
  ].map(([title,name,art,attack,level,health,min,max,swing,move,element,every,power,mode],i)=>({
    title,name,art,attack,level,health,min,max,swing,boss:!!mode,mini:!!mode&&i<5,move:{name:move,element,every,power,mode}
  }))
  const foe=rooms.at(-1),loot=foe.loot={}
  d.dungeons.cellar=d.actions.cellar={name:'The Amber Cellar',zone:'cellar',art:'cellarHall',gate:'adventuring',required:50,
    skill:'adventuring',story:'briarwild3',rooms,foe,xp:22000,copper:5600,items:{},companion:'cellar',
    guidance:{normal:[290,115,'meal_frost'],hero:[350,145,'meal_sail']},
    lore:'The orchard remembers every keeper it ever had. Under Rootbridge, the first of them is still tending the casks.',
    badges:[['Tap the first cask',1],['Count the rings',10],['Let her sleep',50]]}
  for(const [role,title,type,stat,weapon,kind,slot,min,swing,proc,chance,power,two,four] of [
    ['vanguard','Heartwood','Plate','strength','Windfall','Axe','main',42,1800,'Falling Fruit',18,100,{stamina:9},{strength:9,guard:7,siphon:2}],
    ['ranger','Waspwing','Leather','agility','The Long Graft','Bow','ranged',38,1600,'Second Shoot',28,55,{agility:7},{precision:7,criticalBonus:28}],
    ['arcanist','Resinbound','Cloth','intelligence','The Honeyed Word','Staff','main',43,2000,'Moth to Flame',12,150,{spellPower:10},{intelligence:9,criticalBonus:28}]
  ]){
    const key='cellar_'+role,caster=role==='arcanist'
    const set=d.gearSets[key]={name:title,role,ids:[],two,four}
    d.items[key]={name:weapon,weaponType:kind,weaponRole:role,slot,role,rarity:5,requiredCombat:50,icon:'gear-'+key,
      stats:{[stat]:19,stamina:8,...(caster?{spellPower:18}:{})},weapon:{min,max:min+12,swing},proc:{name:proc,chance,power}}
    loot[key]=5500
    for(const [piece,label,armour] of [['head','Crown',35],['chest','Coat',52],['hands','Grips',26],['feet','Boots',24]]){
      const id=key+'_'+piece
      d.items[id]={name:title+' '+label,role,slot:piece,armourType:type,requiredCombat:50,rarity:4,icon:'gear-'+id,
        stats:{[stat]:11,stamina:8,armour:armour+(caster?0:role==='ranger'?7:15),...(caster?{spellPower:10}:{})},
        set:title,markSource:'cellar',cost:40,description:'The Amber Cellar · Chest or 40 marks',
        ...(piece==='hands'?{ward:{element:'Nature',percent:12}}:{})}
      set.ids.push(id)
      loot[id]=81500
    }
  }
  d.items.firstSeed={name:'First Seed',slot:'neck',rarity:5,icon:'gear-firstSeed',requiredCombat:50,
    stats:{stamina:12,armour:45,agility:12,strength:12,intelligence:12,spellPower:11},ward:{element:'Nature',percent:15}}
  loot.firstSeed=5500
  d.wildlife.habitats.cellar={event:'A trail of honey',name:'Treacle',species:'Amber snail',source:'The Amber Cellar',odds:200,
    story:'Treacle has been on the way to the garden gate since before there was a gate.'}
}
