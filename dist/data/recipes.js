{
  const d=globalThis.IthraData
  d.skills.smithing={name:'Blacksmithing',cap:60,icon:'ui-smithing',tool:'anvil'}
  d.forge={mastery:[0,10,30,75,150,300],quality:[650,280,65,5],shift:[-20,12,7,1]}
  function recipe(id,name,category,level,inputs,xp,outputs,plan){
    const icon=d.items[outputs[0]].icon
    d.actions[id]={name:(category==='Smelting'?'Smelt ':'Forge ')+name,label:name,skill:'smithing',category,level,inputs,xp,outputs,plan,icon,
      durationMs:category==='Smelting'?2400+level*100:5000+level*100,copper:0,items:{}}
  }
  for(const [id,a] of Object.entries(d.actions)){
    if(a.skill!=='mining')continue
    const name=d.items[id].name.replace(/ ore$/,'')+' bar',key=id.replace(/Ore$/,'Bar')
    d.items[key]={name,icon:'bar-'+a.level,sale:Math.floor(d.items[id].sale*2.4),rarity:1,description:'Smelted from two '+d.items[id].name+'.'}
    recipe(key,name,'Smelting',a.level,{[id]:2},a.xp*2,[key])
  }
  d.items.bronzeBar={name:'Bronze bar',icon:'bar-6',sale:Math.floor((d.items.copperBar.sale+d.items.tinBar.sale)*1.2),rarity:1,description:'An alloy of copper and tin.'}
  recipe('bronzeBar','Bronze bar','Smelting',6,{copperBar:1,tinBar:1},60,['bronzeBar'])
  // A plan is kept permanently. Regular recipes roll one quality per craft.
  const patterns=[
    ['shiv','Copper Dagger',1,'main',{copperBar:2},{agility:1}],
    ['mitts','Copper Gauntlets',2,'hands',{copperBar:2,brush:1},{armour:10,agility:1,intelligence:1}],
    ['barbBow','Barbed Bow',4,'ranged',{copperBar:3,sting:2},{agility:2}],
    ['bronzePlate','Bronze Hauberk',6,'chest',{bronzeBar:3,hide:2},{armour:25,stamina:2}],
    ['crestGuard','Crest Shield',8,'off',{bronzeBar:3,scale:2},{armour:22,stamina:2}],
    ['fangforge','Fangforged Longsword',10,'main',{copperBar:12,pelt:8,hide:2},{agility:5,stamina:2},'rimefang',4],
    ['brasswall','Brasshide Bulwark',10,'off',{bronzeBar:5,tusk:8,scale:2},{armour:42,stamina:4},'brasshide',4],
    ['ironAxe','Iron War Axe',10,'main',{ironBar:4},{agility:3}],
    ['silverHelm','Silver Helm',15,'head',{silverBar:3,ironBar:2},{armour:24,stamina:3}],
    ['sunMail','Sunforged Mail',20,'chest',{goldBar:4,ironBar:3},{armour:40,stamina:3}],
    ['silverBow','Mithril Longbow',25,'ranged',{mithrilBar:5,silverBar:1},{agility:5}],
    ['trueBoots','Truesilver Sabatons',30,'feet',{truesilverBar:4},{armour:32,agility:4,intelligence:3,spellPower:2}],
    ['thorn','Thorium Greatblade',35,'main',{thoriumBar:5},{agility:7,stamina:3}],
    ['nightPlate','Darksteel Plate',40,'chest',{darksteelBar:6},{armour:68,stamina:6}],
    ['adamant','Adamantite Greaves',45,'legs',{adamantiteBar:5},{armour:50,agility:6,intelligence:5,spellPower:3}],
    ['runeguard','Runestone Shield',50,'off',{runestoneBar:5},{armour:76,stamina:6}],
    ['skybow','Celestium Bow',55,'ranged',{celestiumBar:6},{agility:9}],
    ['wyrmblade','Wyrmheart',60,'main',{dragonstoneBar:30,rubyGem:5,emerald:10},{agility:16,stamina:11,armour:66},'varrok',5]
  ]
  for(const [id,name,level,slot,inputs,base,boss,fixed] of patterns){
    const plan=boss?id+'Plan':null
    if(plan){
      const foe=d.monsters[boss]
      foe.plan={id:plan,weight:fixed===5?2500:20000}
      d.items[plan]={name:name+' plans',recipe:id,bound:true,icon:'scroll',rarity:3,description:'Permanent recipe from '+foe.name+'. Requires Blacksmithing '+level+'.'}
    }
    const outputs=(fixed?[fixed]:[1,2,3,4]).map(rarity=>{
      const key=id+rarity,bonus=fixed?0:rarity-1
      const stats=Object.fromEntries(Object.entries(base).map(([k,v])=>[k,v+bonus*(k==='armour'?6:1)]))
      const item=d.items[key]={name,slot,rarity,stats,crafted:true,icon:'gear-'+key,description:'Blacksmithing · Level '+level}
      item.name=(['','Fine ','Superior ','Masterwork '][bonus])+name
      if(slot==="main"){
        const power=Math.floor(level/6)+bonus
        stats.strength=1+Math.floor(level/10)+bonus
        item.weapon={min:5+power,max:7+power*2,swing:id==="shiv"?1400:id==="ironAxe"?1800:1600}
        if(fixed)item.proc={name:id==="wyrmblade"?"Wyrmfire":"Fang Bite",chance:fixed===5?20:10,power:fixed===5?160:95}
      }
      if(["chest","hands","legs"].includes(slot))stats.strength=1+Math.floor(level/12)+bonus
      if(slot==='ranged')item.weapon={min:5+Math.floor(level/5)+bonus,max:10+Math.floor(level/4)+bonus,swing:1800}
      return key
    })
    recipe(id,name,['main','ranged'].includes(slot)?'Weapons':'Armour',level,inputs,80+level*12,outputs,plan)
  }
}
