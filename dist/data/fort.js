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
    tower:{name:'Watchtower',box:[67,1,45,98],text:'Opens fort battles, harder at each level. The battles arrive in the next update.'},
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
  const chapter=['fort1','fort2','fort3']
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
}
