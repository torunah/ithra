// items are guaranteed. loot weights are chances per million kills, one roll per enemy.
globalThis.IthraData.monsters = {
  wolf: {huntId:'vale',name:'Timber Wolf',plural:'wolves',art:'wolf',attack:'Bite',level:1,health:18,min:2,max:4,swing:2100,xp:18,copper:9,items:{pelt:1},
    loot:{furwrap:40000,cloak:4000,fang:3000,gloves:3000,moon:2400,knife:1800,charm:1800}},
  boar: {huntId:'reach',name:'Bristle Boar',plural:'boars',art:'boar',attack:'Gore',level:1,health:24,min:4,max:6,swing:2500,xp:24,copper:12,items:{tusk:1},
    loot:{bracers:40000,helmBoar:4000,pants:3000,guard:3000,ruby:2400,shield:1800,idol:1800}},
  bandit:{name:'Road Bandit',plural:'bandits',art:'bandit',attack:'Knife thrust',level:5,health:36,min:4,max:7,swing:1900,xp:46,copper:24,items:{cloth:1},
    loot:{sash:40000,roadboots:10000,purse:6000,outlaw:1000}},
  kobold:{name:'Kobold Miner',plural:'kobolds',art:'kobold',attack:'Pick swing',level:8,health:48,min:6,max:10,swing:2400,xp:68,copper:34,items:{ore:1},
    loot:{quarry:40000,pithelm:10000,nugget:6000,cavern:1000}},
  raider:{name:'Orc Raider',plural:'orc raiders',art:'raider',attack:'Axe cleave',level:10,health:66,min:8,max:13,swing:2300,xp:102,copper:49,items:{scrap:1},
    loot:{buckler:40000,warbelt:10000,ironaxe:6000,bloodplate:1000}},
  shaman:{name:'Orc Shaman',plural:'orc shamans',art:'shaman',attack:'Sky spark',level:15,health:82,min:10,max:16,swing:2100,xp:145,copper:65,items:{rune:1},
    loot:{bead:40000,totem:10000,skyward:6000,tempest:1000}},
  troll:{name:'Marsh Troll',plural:'marsh trolls',art:'troll',attack:'Spear jab',level:20,health:108,min:13,max:20,swing:2200,xp:218,copper:95,items:{reed:1},
    loot:{waders:40000,marshhide:10000,reedguard:6000,barbed:1000}},
  witch:{name:'Bog Witch',plural:'bog witches',art:'witch',attack:'Venom mist',level:25,health:132,min:16,max:22,swing:2100,xp:300,copper:139,items:{moss:1},
    loot:{hood:40000,vines:10000,hagstone:6000,swamp:1000}},
  stalker:{name:'Elf Stalker',plural:'elf stalkers',art:'stalker',attack:'Barbed shot',level:30,health:160,min:17,max:24,swing:1800,xp:412,copper:192,items:{silk:1},
    loot:{silkglove:40000,dusk:10000,starbow:6000,veil:1000,nightfall:200}},
  spellblade:{name:'Elf Spellblade',plural:'spellblades',art:'spellblade',attack:'Moon slash',level:35,health:195,min:22,max:31,swing:2100,xp:559,copper:245,items:{shard:1},
    loot:{plainband:40000,starcoat:10000,silvered:6000,crescent:1000,dawn:200}},
  knight:{name:'Bone Knight',plural:'bone knights',art:'knight',attack:'Grave strike',level:40,health:244,min:26,max:39,swing:2400,xp:790,copper:348,items:{bone:1},
    loot:{chain:40000,visor:10000,ironmarch:6000,bones:1000,bulwark:200}},
  lich:{name:'Ash Lich',plural:'ash liches',art:'lich',attack:'Soul burn',level:45,health:300,min:32,max:46,swing:2200,xp:1080,copper:502,items:{ember:1},
    loot:{cowl:40000,ashchain:10000,shroud:6000,diadem:1000,pyreheart:200}}
}

// Bosses are repeatable solo encounters. Every gear roll has disjoint outcomes.
{
  const epic=5000, legendary=1000
  Object.assign(globalThis.IthraData.monsters,{
    rimefang:{boss:true,name:'Rimefang',art:'rimefang',attack:'Frost bite',level:6,health:96,min:5,max:9,swing:2200,xp:75,copper:55,items:{pelt:3},
      loot:{rimecloak:epic,icefang:epic,packring:epic}},
    brasshide:{boss:true,name:'Brasshide',art:'brasshide',attack:'Tusk charge',level:6,health:110,min:7,max:11,swing:2600,xp:85,copper:65,items:{tusk:3},
      loot:{brasstreads:epic,rushguard:epic,tuskbreaker:epic}},
    redjack:{boss:true,name:'Red Jack',art:'redjack',attack:'Twin cuts',level:9,health:180,min:7,max:12,swing:1500,xp:226,copper:150,items:{cloth:3},
      loot:{jackhood:epic,cutpurse:epic,highwaybow:epic}},
    grask:{boss:true,name:'Grask Ironjaw',art:'grask',attack:'Skull cleave',level:19,health:330,min:17,max:27,swing:2400,xp:480,copper:298,items:{scrap:3},
      loot:{warpauldrons:epic,graskaxe:epic,ironjaw:epic}},
    rootmaw:{boss:true,name:'Rootmaw',art:'rootmaw',attack:'Crushing roots',level:29,health:510,min:23,max:35,swing:2600,xp:1000,copper:610,items:{moss:3},
      loot:{rootplate:epic,fengrasp:epic,seedheart:epic}},
    seluneir:{boss:true,name:'Queen Seluneir',art:'seluneir',attack:'Lunar flare',level:39,health:750,min:32,max:45,swing:2100,xp:1900,copper:1100,items:{shard:3},
      loot:{starveil:epic,lunarband:epic,moonstride:epic,eclipse:legendary}},
    varrok:{boss:true,name:'Varrok the Ashen',art:'varrok',attack:'Cinderstorm',level:49,health:1100,min:45,max:64,swing:2300,xp:3500,copper:2160,items:{ember:3},
      loot:{kingmail:epic,ashcrown:epic,pyreguard:epic,lastflame:legendary}}
  })
}
{
  const d=globalThis.IthraData
  for(const [id,name,plural,attack,level,health,min,max,swing,xp,copper,mat] of [
    ['fox','Briar Fox','foxes','Snap',2,23,3,5,1700,27,13,'brush'],
    ['bear','Honeyback Bear','bears','Maul',4,41,5,8,2500,48,22,'hide'],
    ['scorpion','Dust Scorpion','scorpions','Sting',2,27,3,6,1900,30,15,'sting'],
    ['drake','Redcrest Lizard','lizards','Tail lash',4,38,4,7,2000,44,21,'scale']
  ])d.monsters[id]={name,plural,art:id,attack,level,health,min,max,swing,xp,copper,items:{[mat]:1},
    loot:Object.fromEntries([40000,10000,6000].map((w,i)=>[id+i,w]))}
}
