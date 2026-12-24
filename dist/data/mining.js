{
  const d=globalThis.IthraData
  d.skills.mining={name:'Mining',icon:'pick',cap:60}
  d.mining={
    locations:['Briarwood Quarry','Ironjaw Tunnels','Starfall Depths','Cinderwatch Rift'],
    mastery:[0,25,100,250,500,1000],
    picks:[
      {name:'Stone',level:1,price:0,speed:0},
      {name:'Iron',level:5,price:250,speed:10},
      {name:'Mithril',level:20,price:2500,speed:20},
      {name:'Darksteel',level:40,price:12000,speed:30}
    ],
    // Chances in ten-thousandths per completed action.
    finds:{emerald:100,rubyGem:30,pebble:1}
  }
  Object.assign(d.items,{
    emerald:{name:'Emerald',icon:'vein13.png',rarity:2,description:'A green gemstone found in every mine. Used in Jewelcrafting.'},
    rubyGem:{name:'Ruby',icon:'vein14.png',rarity:3,description:'A deep red gem found while mining.'},
    pebble:{name:'Pebble',icon:'vein15.png',rarity:4,bound:true,description:'Your trusty mining mole. A permanent cosmetic companion.'}
  })
  // Name, level, milliseconds, experience, reference price, district, sprite.
  const veins=[
    ['Copper',1,2400,12,16,0,0],['Tin',5,2600,18,24,0,1],['Iron',10,2800,26,32,0,2],
    ['Silver',15,3200,36,48,1,3],['Gold',20,3600,48,64,1,4],['Mithril',25,4000,65,84,1,5],
    ['Truesilver',30,4400,86,112,2,6],['Thorium',35,4800,115,148,2,7],['Darksteel',40,5200,156,200,2,8],
    ['Adamantite',45,5600,210,264,3,9],['Runestone',50,6000,280,352,3,10],
    ['Celestium',55,6400,375,460,3,11],['Dragonstone',60,7000,500,640,3,12]
  ]
  for(const [name,level,durationMs,xp,price,district,sprite] of veins){
    const id=name.toLowerCase()+'Ore',icon='vein'+sprite+'.png'
    d.items[id]={name:name+' ore',icon,rarity:1,description:'Raw material from '+d.mining.locations[district]+'.'}
    d.actions[id]={name:'Mine '+name,skill:'mining',icon,level,district,durationMs,xp,copper:0,items:{[id]:1}}
    d.items[id].sale=Math.floor(price/4)
  }
}
