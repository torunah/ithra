// Stable species IDs also identify the log stack and gathering activity.
{
  const d=globalThis.IthraData
  d.skills.woodcutting={name:'Woodcutting',icon:'ui-woodcutting',tool:'wood-axe',cap:60}
  d.skills.carpentry={name:'Carpentry',icon:'ui-carpentry',tool:'wood-saw',cap:60}
  d.registerTool('woodcutting',['Axe','Rootsplitter','extra log','log_oak'])
  d.registerTool('carpentry',['Handsaw','Truecut','inputs saved','board_ash'])
  d.timber={}
  // Key, tree, region, stand, level, foliage, bark, metal, cut time and XP.
  const species=[
    ['ash','Ash','vale','Millstream Bank',1,'94d770','dba476','copper',2400,12],
    ['juniper','Juniper','reach','Rusted Trail',5,'56bfad','c16b45','tin',2700,18],
    ['oak','Oak','downs','Drover’s Rest',10,'c0d34f','b68053','iron',3000,27],
    ['birch','Silver Birch','downs','Bell Hill',15,'f6cf58','e8d9c8','silver',3200,38],
    ['pine','Frostpine','pass','Northwind Shelf',20,'7ddfc8','bb8254','gold',3500,50],
    ['cedar','Red Cedar','pass','Embercut Ravine',25,'f08655','d2644a','mithril',3900,68],
    ['willow','Mistwillow','fen','Ferryman’s Bend',30,'6adf98','93ae70','truesilver',4300,88],
    ['cypress','Bog Cypress','fen','Sunken Walk',35,'78aaba','827d70','thorium',4700,116],
    ['yew','Gloamyew','grove','Duskroot Trail',40,'6a98ed','7668ac','darksteel',5100,155],
    ['moon','Moonbloom','grove','Lunar Terrace',45,'ffaace','be86a7','adamantite',5600,210],
    ['star','Starwood','grove','Fallen Observatory',50,'ba99fc','8c8bd6','runestone',6000,280],
    ['ember','Emberthorn','keep','Ashen Rampart',55,'ff9346','e46143','celestium',6500,375],
    ['wyrm','Wyrmheart','keep','Dragon’s Roost',60,'fc5256','a44046','dragonstone',7000,500]
  ]
  function craft(id,key,label,category,level,inputs,xp,item){
    const icon='wood-'+id
    d.items[id]={name:label,crafted:true,icon,description:'Carpentry · Level '+level,...item}
    d.actions[id]={skill:'carpentry',wood:key,category,name:(item.slot?'Craft ':'Saw ')+label,label,level,inputs,outputs:[id],icon,
      durationMs:(item.slot?4800:2400)+level*100,xp,copper:0,items:{}}
  }
  for(const [i,[key,label,zone,place,level,leaf,bark,metal,durationMs,xp]] of species.entries()){
    const log='log_'+key,board='board_'+key,icon='wood-'+log
    d.timber[key]={zone,leaf,bark,log,board}
    d.items[log]={name:label+' log',icon,rarity:1,sale:Math.ceil(xp/3),description:place+' · Saw two logs into a plank.'}
    d.actions[log]={name:'Chop '+label,label,icon:'wood-tree_'+key,wood:key,skill:'woodcutting',place,level,durationMs,xp,copper:0,items:{[log]:1}}
    craft(board,key,label+' plank','Planks',level,{[log]:2},xp*2,{rarity:1,sale:Math.ceil(xp*.8)})
    if(i%2)continue
    // Each reinforced pattern uses a second timber for the grip or binding.
    const grip=i?'board_'+species[i-1][0]:null
    const base=i?{[board]:4+i/2,[grip]:2}:{[board]:3}
    const stats=1+i/2,min=5+i,rarity=i>=6?3:2
    const common={requiredCombat:level,rarity,sale:30+level*14}
    const parts=material=>i?{...base,[material]:1+i/2}:base
    craft('bow_'+key,key,label+' Longbow','Bows',level,parts(metal+'Bar'),xp*8,
      {...common,slot:'ranged',role:'ranger',stats:{agility:stats+1},weapon:{min,max:min+5,swing:1800}})
    craft('staff_'+key,key,label+' Staff','Staves',level,parts('cut_'+metal),xp*8,
      {...common,slot:'main',role:'arcanist',stats:{intelligence:stats,spellPower:stats},weapon:{min:min+2,max:min+7,swing:2100}})
    craft('guard_'+key,key,label+' Bulwark','Shields',level,parts(metal+'Bar'),xp*8,
      {...common,slot:'off',role:'vanguard',stats:{strength:stats,armour:10+i*4}})
  }
}
