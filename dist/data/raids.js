// Expeditions use the same weapon rolls and hero sheets as regular combat.
// Event surges follow victories, never a wall clock or a login streak.
{
  const d=globalThis.IthraData
  function foe(name,art,level,health,min,max,swing,element,spell,every,power,limit,heroic=false){
    return {name,art,boss:true,heroic,level,health,min,max,swing,move:{element,name:spell,every,power},limit}
  }
  d.raids={
    spire:{name:'The Ember Spire',zone:'cinder',level:60,party:true,requires:'court',recommended:950,
      lore:'Three bells ring beneath the caldera. Break the seals before the mountain wakes.',
      copper:18000,stash:'lumenShard',quantity:2,prize:'spireBand',chance:4,
      bosses:[
        foe('The Gatewright','mask',60,28500,170,228,2400,'Fire','Burning seal',4,95,60,true),
        foe('Sister of Ash','oracle',60,35800,152,218,2200,'Shadow','Falling night',3,115,75,true),
        foe('Kaith, the Hollow Sun','sun',60,47200,209,276,2300,'Fire','Corona',4,140,90,true)
      ]},
    flood:{name:'The Rising Fen',zone:'fen',level:20,recommended:68,
      lore:'Water climbs the reed huts. Follow the ripple upstream to find what dammed the river.',
      copper:150,stash:'veilDust',quantity:1,prize:'tideEye',chance:3,
      bosses:[foe('The Mirefather','reed',20,1350,17,26,2400,'Nature','Bitter rain',3,140,55)]},
    veil:{name:'Glassfall',zone:'rime',level:45,recommended:180,
      lore:'The frozen tide has shattered. Something is singing inside the falling glass.',
      copper:950,stash:'forgeScale',quantity:2,prize:'glassSeal',chance:3,
      bosses:[foe('The Splinter Queen','crystal',45,4450,44,63,2300,'Arcane','Ice mirror',4,160,65)]}
  }
  d.raidTactics={
    vanguard:{role:'Tank',power:'Brace',text:'Takes direct attacks with 25% less damage.',alt:'Rend',other:'Trade the shield for 20% more damage.'},
    ranger:{role:'Striker',power:'Mark',text:'All heroes deal 10% more damage.',alt:'Snipe',other:'Only the Ranger deals 35% more damage.'},
    arcanist:{role:'Support',power:'Mend',text:'Specials restore 9% max HP to each living ally.',alt:'Beacon',other:'Heal 16% instead but deal 30% less damage.'}
  }
  for(const [key,name,slot,rarity,stats,element] of [
    ['flood','Eye of the Mire','trinket',3,{armour:21,stamina:5,agility:4,strength:4,intelligence:4},'Nature'],
    ['veil','Mirror of the Sound','neck',4,{armour:35,stamina:10,agility:10,strength:10,intelligence:10,spellPower:9},'Arcane'],
    ['spire','Oath of the Three','ring',5,{armour:42,stamina:15,agility:23,strength:23,intelligence:23,spellPower:20},'Fire']
  ]){
    const a=d.raids[key]
    d.items[a.prize]={name,slot,rarity,stats,requiredCombat:a.level,icon:'gear-'+a.prize,
      ward:{element,percent:rarity*3},description:a.name+' · '+a.chance+'% drop per victory'}
  }
  d.achievements.raidSpire={group:'Expeditions',metric:'raidSpire',goal:1,name:'Three against the sun',title:'Spirebreaker',objective:'Clear The Ember Spire with all three heroes',icon:'ui-dungeons'}
  d.achievements.incursions={group:'Expeditions',metric:'incursions',goal:10,name:'After the storm',title:'Stormwatcher',objective:'Win 10 world events',icon:'ui-world'}
}
