{
  const d=globalThis.IthraData
  d.skills.cooking={name:'Cooking',cap:60,icon:'ui-cooking',tool:'dish-chowder'}
  d.cooking={mastery:[0,10,30,75,150,300],extra:5,duration:120000}
  for(const [mob,key,name,art] of [
    ['wolf','wolfCut','Wolf flank','steak'],['boar','boarCut','Boar haunch','roast'],
    ['bear','bearCut','Bear shank','rib'],['drake','drakeCut','Lizard strip','strip']
  ]){
    d.items[key]={name,icon:'dish-'+art,rarity:1,sale:2,description:'Raw meat from '+d.monsters[mob].name+'. Used in Cooking.'}
    d.monsters[mob].items[key]=1
  }
  d.items.jackBook={name:'Red Jack’s cookbook',recipe:'meal_pirate',bound:true,rarity:3,icon:'scroll',description:'Unlocks Smuggler’s Supper at Cooking 15.'}
  d.monsters.redjack.plan={id:'jackBook',weight:30000}
  d.items.saltBook={name:'Salt House recipes',recipe:'meal_saltPie',bound:true,rarity:3,icon:'scroll',description:'Unlocks Salt House Pie at Cooking 8.'}
  d.city.vendors.goods.stock.saltBook=150
  // ID, dish, level, ingredients, healing HP, hit bonus, artwork, source.
  const menu=[
    ['crisp','Crispy Minnows',1,{minnow:1},16,0,'crisp'],
    ['sear','Seared Wolf Flank',1,{wolfCut:1},14,0,'sear'],
    ['joint','Firepit Boar',1,{boarCut:1},14,0,'joint'],
    ['cartSoup','Carter’s Broth',3,{wolfCut:1,boarCut:1},32,1,'broth',{quest:'road',source:'Complete The Last Cart Home'}],
    ['perchPan','Butterfin Perch',5,{perch:1},24,0,'pan'],
    ['bearPot','Honeyback Stew',6,{bearCut:2},28,1,'stew'],
    ['skewer','Redcrest Skewer',6,{drakeCut:2},28,1,'skewer'],
    ['saltPie','Salt House Pie',8,{minnow:2,perch:1},42,1,'pie',{plan:'saltBook',source:'Buy Salt House recipes at the Trading Post'}],
    ['troutPlate','Cedar Trout',10,{trout:1},38,1,'plank'],
    ['carpRoll','Sunscale Rolls',15,{carp:1},55,1,'roll'],
    ['pirate','Smuggler’s Supper',15,{boarCut:2,trout:1},90,3,'feast',{plan:'jackBook',source:'Red Jack’s cookbook · 3% per kill'}],
    ['pikeChowder','Pike Chowder',20,{pike:1},75,2,'chowder'],
    ['char','Coal-baked Bream',25,{bream:1},105,2,'coal'],
    ['storm','Stormfish Toast',30,{mackerel:1},135,2,'toast'],
    ['ruby','Ruby Ceviche',35,{snapper:1},170,3,'ruby'],
    ['smoke','Glacier Lox',40,{salmon:1},210,3,'lox'],
    ['frost','Icefin Dumplings',45,{icefin:1},250,3,'dumpling'],
    ['dusk','Dusk Curry',50,{grouper:1},290,4,'curry'],
    ['sail','Marlin Cutlet',55,{marlin:1},340,4,'cutlet'],
    ['stars','Starfall Banquet',60,{koi:1},420,5,'stars']
  ]
  for(const [key,label,level,inputs,heal,bonus,art,gate] of menu){
    const id='meal_'+key,icon='dish-'+art,category=Object.keys(inputs).length>1?'Specials':Object.keys(inputs)[0].endsWith('Cut')?'Game':'Fish'
    const catchValue=category==='Fish'?d.items[Object.keys(inputs)[0]].sale:0
    d.items[id]={name:label,icon,rarity:1,heal,bonus,sale:Math.max(4+level,Math.floor(catchValue*1.25)),description:'Heals '+heal+' HP.'+(bonus?' Well Fed grants +'+bonus+' damage per hit for 120 combat seconds.':'')+' Equip in Cooking.'}
    d.actions[id]={name:'Cook '+label,label,icon,level,inputs,category,outputs:[id],skill:'cooking',durationMs:3000+level*100,xp:30+level*9,copper:0,items:{},...gate}
  }
}
