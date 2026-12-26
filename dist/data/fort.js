// Larkhold, the border fort every hero shares. Each building level is one long activity.
// A step is ten seconds of work. Permanent IDs: fort_<building><level>.
{
  const d=globalThis.IthraData
  const stages=[
    {level:20,price:30000,materials:{board_pine:60,goldBar:60},steps:180,xp:35},
    {level:35,price:300000,materials:{board_cypress:150,thoriumBar:150},steps:1080,xp:60},
    {level:50,price:1200000,materials:{board_star:300,runestoneBar:300},steps:3600,xp:115}
  ]
  // box places the picture on the 360 by 160 scene. tools/atlas/fort.py prints it.
  d.fort={quest:'fort1',required:20,stepMs:10000,stages,steps:{},buildings:{
    tower:{name:'Watchtower',box:[67,1,45,98],text:'Opens fort battles, harder at each level. Win marks and gear the garrison left behind.'},
    hall:{name:'Great hall',box:[133,17,97,88],text:'Raise it first. The other buildings can never be a higher level than the hall.'},
    barracks:{name:'Barracks',box:[227,55,72,58],text:'More Combat XP from hunts and dungeons.',unit:'% Combat XP'},
    kitchen:{name:'Kitchen',box:[99,37,48,79],text:'Cooked meals heal more in fights.',unit:'% healing from meals'},
    shop:{name:'Workshop',box:[17,43,65,86],text:'Some crafts use no materials, in every crafting skill.'},
    store:{name:'Storehouse',box:[290,73,57,54],text:'More bag slots for all your heroes.',unit:' bag slots'}
  }}
  for(const [key,b] of Object.entries(d.fort.buildings))stages.forEach((stage,i)=>{
    const id='fort_'+key+(i+1)
    const step=d.fort.steps[id]={fort:key,rank:i+1,name:'Build the '+b.name+' · Level '+(i+1),label:b.name,icon:'ui-carpentry',skill:'carpentry',
      level:stage.level,durationMs:d.fort.stepMs,xp:stage.xp,copper:0,items:{},place:'Larkhold'}
    // Building steps are ordinary activities, but lists of recipes and records must never show them.
    Object.defineProperty(d.actions,id,{value:step,enumerable:false})
  })
  const chapter=['fort1','fort2','fort3','fort4']
  const story=(id,q)=>{d.quests[id]={vendor:'forge',line:'Larkhold',chapter,...q}}
  story('fort1',{title:'The Fire That Went Out',icon:'ui-world',actions:['gather_fen'],goal:12,
    objective:'Search the old road while you gather in Blackreed Fen',destination:'Blackreed Fen',copper:5000,item:'goldBar',quantity:15,
    offer:'Before Cinderwatch there was Larkhold. A small fort with a big fire in its tower, so carts could find the road at night. One evening the fire went out. Nobody wrote down why.',
    question:'Where is it now?',answer:'Past Blackreed Fen, where the old road leaves the water. Gather your way along the bank and watch for cut stone. Reeds hide a lot, but they grow around walls, not through them.',
    active:'Follow the bank and look for cut stone. The road used to run right past the gate.',
    ready:'You found a gate? With the lark still carved above it? Then the walls can stand again. Take these bars. You’ll need them.',
    done:'Larkhold is yours to rebuild. Start with the hall. A fort without a roof is only a cold place to sleep.'})
  story('fort2',{title:'A Roof at Larkhold',icon:'ui-carpentry',requires:['fort1'],actions:['fort_hall1'],goal:180,whole:true,
    objective:'Raise the Great hall to level 1',destination:'Larkhold',copper:10000,item:'board_cypress',quantity:20,
    offer:'Put a roof on that hall first. My brother served there one winter. He said the hall was the only warm room for thirty miles.',
    question:'What do I need?',answer:'Sixty frostpine planks and sixty gold bars. The bars are for the clamps. Gold doesn’t rust, and the damp out there eats iron.',
    active:'One beam at a time. The hall has waited this long.',
    ready:'Smoke from the hall chimney! A driver saw it from the causeway. But he also saw lights in the trees that night, and they weren’t yours.',
    done:'The drivers have a name for those lights: the Unlit. Soldiers with cold lanterns, walking the same round every night. They still think they’re on duty.'})
  story('fort3',{title:'Names on the Wall',icon:'scroll',requires:['fort2'],actions:['fort_hall2'],goal:1080,whole:true,
    objective:'Raise the Great hall to level 2',destination:'Larkhold',copper:50000,item:'board_star',quantity:20,
    offer:'Your masons found names scratched behind the old plaster. Forty-one of them, and a date. Finish the hall and hang them where people can read them.',
    question:'Whose names are they?',answer:'The garrison. The last line says: ordered to put out the fire and hold the dark. Somebody told them to do it. They obeyed, and nobody ever came to relieve them.',
    active:'Leave the names where they are until the wall is dry. They’ve waited longer than the plaster.',
    ready:'I read all forty-one names aloud. The lights in the trees stopped moving. Just for a moment, but they stopped.',
    done:'They’re waiting for the fire to be lit again. That means the tower, and the Unlit won’t let you light it without a fight.'})
  story('fort4',{title:'Light It Again',icon:'ui-trophy',requires:['fort3'],actions:['siege3'],goal:1,whole:true,
    objective:'Raise the Watchtower to level 3 and win The Captain’s Round',destination:'Larkhold',copper:100000,item:'fortyOne',quantity:1,
    offer:'I found who gave the order. It was us. Something hunted by firelight that winter, and Highmere was afraid it would follow the road here. So the council told Larkhold to stand in the dark.',
    question:'Why did nobody relieve them?',answer:'We meant to send word when it was safe. Then came spring, and the planting, and everybody thought somebody else had gone. Captain Merrow still has the order. Win it from them, and the watch is over.',
    active:'The whole tower, mind. The basket sits at the very top. Merrow walks the last round and won’t step aside for less.',
    ready:'That’s the order. That’s my father’s seal on it. Give it here. No, you do it. You light it.',
    done:'You can see it from the bridge. Every cart driver stopped to look. Some lanterns still walk out there, the ones who haven’t looked up yet. Let them test you. They’ll see it in the end.'})

  // Fort battles. Each Watchtower level opens one. They run like dungeons, wave by wave.
  const foes={
    soldier:['Unlit Soldier','unlitSoldier','Pike thrust',2200,1,1,'Cold Lantern','Frost'],
    hound:['Unlit Hound','unlitHound','Bite',1700,.93,.8,'Howl','Shadow'],
    archer:['Unlit Archer','unlitArcher','Crossbow bolt',2100,.98,1.03,'Pale Volley','Frost'],
    holt:['Sergeant Holt','unlitSergeant','Shield blow',2700,1,1.12,'Last Bell','Frost'],
    vale:['Ensign Vale','unlitEnsign','Standard sweep',2500,1.06,1.03,'Borrowed Warmth','Shadow','drain'],
    merrow:['Captain Merrow','unlitCaptain','Frost blade',2400,1,1,'Lights Out','Shadow','fury']
  }
  const battle=(rank,name,lore,base,waves,rest)=>{
    const {level,health,hit,boss,bossHit,every}=base
    const rooms=waves.map(([title,key,part=1],i)=>{
      const [foe,art,attack,swing,life,power,move,element,mode]=foes[key],last=i===waves.length-1,big=['holt','vale','merrow'].includes(key)
      const n=big?bossHit*part*power:hit*power
      return {title,name:foe,art,attack,level:level+(last?2:i>1?1:0),health:Math.round((big?boss*part:health)*life),
        min:Math.round(n*.82),max:Math.round(n*1.18),swing,boss:big,mini:big&&!last,
        move:{name:move,element,every:big?3:every,power:big?145:120,mode}}
    })
    const id='siege'+rank
    d.dungeons[id]=d.actions[id]={name,lore,zone:id,art:'fort-night',place:'Larkhold',siege:rank,gate:'adventuring',required:level,
      skill:'adventuring',rooms,foe:rooms.at(-1),...rest}
    rooms.at(-1).loot={}
  }
  battle(1,'Lanterns at the Gate','They come up the road at dusk, in step, and ask for the password. Nobody alive remembers it.',
    {level:20,health:180,hit:12,boss:1100,bossHit:27,every:5},
    [['First lights','soldier'],['Something runs ahead','hound'],['From the trees','archer'],['The sergeant','holt']],
    {xp:1700,copper:800,items:{board_pine:2,goldBar:2},guidance:{normal:[85,30,'meal_pikeChowder']}})
  battle(2,'The Long Watch','The colours of Larkhold still fly. The one who carries them has not been warm for a very long time.',
    {level:35,health:560,hit:20,boss:3500,bossHit:47,every:4},
    [['Outer picket','soldier'],['Wall shots','archer'],['The sergeant','holt',.5],['The kennels','hound'],['The colours','vale']],
    {xp:7600,copper:3200,items:{board_cypress:2,thoriumBar:2},guidance:{normal:[185,65,'meal_ruby']}})
  battle(3,'The Captain’s Round','Every night Captain Merrow walks the wall, tries each door and finds the tower dark, as ordered.',
    {level:50,health:1020,hit:32,boss:8000,bossHit:70,every:4},
    [['The kennels','hound'],['Night shift','soldier'],['The sergeant','holt',.42],['High windows','archer'],['The colours','vale',.44],['The last round','merrow']],
    {xp:22500,copper:5600,items:{board_star:2,runestoneBar:2},guidance:{normal:[290,115,'meal_frost']}})
  // Three pieces per battle, for every class. A win drops one now and then, and marks buy the rest.
  const all=(n,spell)=>({strength:n,agility:n,intelligence:n,spellPower:spell})
  for(const [rank,slot,name,rarity,stats,element,weight,cost] of [
    [1,'back','Relief Cloak',3,{stamina:4,armour:10,...all(3,3)},'Frost',80000,30],
    [1,'neck','Cold Wick',3,{stamina:4,...all(4,4)},'Shadow',80000,30],
    [1,'trinket','Dented Lantern',4,{stamina:5,armour:12,...all(5,4)},'Frost',25000,80],
    [2,'back','Cloak of the Long Watch',4,{stamina:7,armour:30,...all(5,4)},'Frost',100000,25],
    [2,'neck','Sergeant’s Whistle',4,{stamina:8,...all(7,6)},'Shadow',100000,25],
    [2,'trinket','Lantern of the Fourth Bell',4,{stamina:8,armour:22,...all(7,5)},'Frost',35000,50],
    [3,'back','Captain’s Greatcoat',4,{stamina:11,armour:45,...all(8,7)},'Frost',90000,30],
    [3,'neck','Order of the Dark',4,{stamina:11,armour:36,...all(11,10)},'Shadow',90000,30],
    [3,'trinket','The Last Cold Lantern',5,{stamina:12,armour:32,...all(11,9)},'Frost',20000,60]
  ]){
    const source='siege'+rank,id=source+'_'+slot,a=d.dungeons[source]
    d.items[id]={name,slot,stats,rarity,icon:'gear-'+id,requiredCombat:a.required,ward:{element,percent:12},
      markSource:source,cost,description:a.name+' · Drop or '+cost+' marks'}
    a.foe.loot[id]=weight
  }
  d.items.fortyOne={name:'Ring of Forty-One',slot:'ring',rarity:5,icon:'gear-fortyOne',requiredCombat:50,
    stats:{stamina:10,armour:28,...all(11,10)},ward:{element:'Shadow',percent:12},
    description:'Light It Again · Forty-one names, engraved small enough to fit'}
  const add=(id,name,title,icon,metric,goal,objective)=>{d.achievements[id]={group:'Dungeons',name,title,icon,metric,goal,objective}}
  add('siege_first','Who goes there?','Nightwatchman','ui-dungeons','siege1',1,'Win Lanterns at the Gate')
  add('siege_long','Through to morning','of the Long Watch','ui-dungeons','siege2',10,'Win The Long Watch 10 times')
  add('siege_captain','The watch is over','Light of Larkhold','ui-trophy','siege3',1,'Win The Captain’s Round')
}
