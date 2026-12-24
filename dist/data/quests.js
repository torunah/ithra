globalThis.IthraData.quests={
  road:{
    vendor:'goods',title:'The Last Cart Home',icon:'wolf.png',
    actions:['vale','reach'],goal:5,objective:'Defeat Timber Wolves or Bristle Boars',destination:'World Zones',
    copper:75,item:'ration',quantity:6,
    offer:'My boy drives the last cart in. Yesterday he came home with a torn coat and half a wheel. Could you clear the road before dusk?',
    question:'Which road does he take?',
    answer:'Depends on the river. Low water, he cuts through Briarwood Vale. High water, he takes Redstone Reach. Five wolves or boars between the two roads should give him room.',
    active:'Listen for a little brass bell. He ties it to the axle so I know when to put the kettle on.',
    ready:'Hear that bell? He’s made it through. Come here, I put something aside for you.',
    done:'Two good wheels and a whole coat this time. He says to tell you he could’ve handled it himself. He gets that from me.'
  },
  copper:{
    vendor:'forge',title:'A Bell for the Forge',icon:'vein0.png',
    actions:['copperOre'],goal:6,objective:'Complete swings on the Copper vein',destination:'Mining',
    copper:50,item:'copperBar',quantity:2,
    offer:'Mira’s lad wants a new cart bell. Says the old one sounds like a spoon in a bucket. Want to learn how I pick copper for a clean, bright note?',
    question:'What am I looking for?',
    answer:'See the green streaks in this stone? Find a Copper vein in Briarwood Quarry and give it six swings. Keep the ore. I’ve got enough here for the bell.',
    active:'Six swings with your own pick. Let the weight of the pick do the work.',
    ready:'See how the metal catches the light? Good eye. Take a pair of bars from today’s pour.',
    done:'The bell’s finished. Mira heard it all the way from the square. Those two bars should make a fine Copper Dagger if you fancy trying the anvil.'
  }
}

// The two opening roads meet at the mill. Each chapter follows the same cart.
{
  const d=globalThis.IthraData
  const chapters={
    vale:[
      ['Red Thread','fox',6,'Something pulled a red thread from my boy’s coat. The foxes are carrying scraps of it into the pines.','That thread is tied round a splinter of a toll sign. We’ve never had a toll here.'],
      ['Honey on the Axle','bear',5,'Someone smeared honey on the wagon wheels. Drive the bears away while I scrub them clean.','Under the honey there’s a maker’s stamp. A jack of diamonds.'],
      ['A Bell in the Snow','rimefang',1,'Rimefang has the lead horse’s bell caught in his ruff. I can hear it all the way down the valley.','There’s a folded toll order inside the bell. Red Jack wants every cart sent through Amber Downs.']
    ],
    reach:[
      ['Stings in the Straw','scorpion',6,'The horses won’t touch their feed. Somebody slipped scorpions into the straw.','Found a red gaming card at the bottom of the sack.'],
      ['The Dry Well','drake',5,'Redcrests nest beside the only well for miles. Clear the stones so the horses can drink.','There’s a trail of wet hoofprints leading away from the well.'],
      ['Brass at the Crossing','brasshide',1,'Brasshide has taken the crossing. Get him off the road and I’ll see what the riders left behind.','A toll book with a jack of diamonds on the cover. The grain road runs straight to its owner.']
    ],
    downs:[
      ['The False Toll','bandit',10,'Red Jack’s men are collecting a toll in the name of a dead king. Get our drivers through.','They let the empty carts pass. They only want grain.'],
      ['Beneath the Mill','kobold',8,'The sacks vanish between the scales and the door. Follow the miners under the mill.','A tunnel wide enough for a wagon. And all the grain is still here.'],
      ['The Jack of Diamonds','redjack',1,'It’s the drivers they’re taking. Red Jack keeps a list of names in his coat. Bring him down.','My boy’s name is next. The list bears an iron seal. Show it to Bren.']
    ],
    pass:[
      ['The Broken Seal','raider',12,'I forged seals like this for Cinderwatch before it burned. The raiders have the other half.','The edges fit. Someone is still issuing orders from the keep.'],
      ['Voices on the Ridge','shaman',10,'Listen when the thunder rolls. The shamans are reading names into the wind. Silence them.','I heard my brother’s name. He died at Cinderwatch.'],
      ['The Gatekeeper','grask',1,'Grask holds the key to the prison wagons. Break his watch and get those drivers out.','Empty shackles. The wheels are thick with black reeds. Tell Mira where they went.']
    ],
    fen:[
      ['Crossing on Foot','troll',14,'The causeway is too narrow to turn a cart. Clear the spears so we can cross on foot.','A driver scratched an arrow into the boards. It points into the water.'],
      ['Borrowed Voices','witch',12,'I heard my boy calling from the marsh. He was standing right beside me. Stop those witches.','When the voices stopped, we heard someone knocking under the roots.'],
      ['Under the Causeway','rootmaw',1,'Rootmaw has grown through the prison doors. Cut the prisoners free.','The drivers are safe. They say the queen in Starfall still holds their shadows.']
    ],
    grove:[
      ['Shadows at Noon','stalker',16,'The drivers cast no shadows. Hunt the stalkers carrying those little silver mirrors.','Each mirror holds a shadow. Each frame has a lock.'],
      ['A Key of Moonlight','spellblade',14,'The spellblades wear keys around their necks. I need one to see how the teeth are cut.','The key turns, but the glass won’t open. There’s a royal mark under the silver.'],
      ['A Queen’s Debt','seluneir',1,'Seluneir promised the dead a fresh watch every winter. End her bargain before the next roll call.','The shadows are free. One of them handed me a list of the men still on duty.']
    ],
    keep:[
      ['The Last Watch','knight',18,'These knights were my brothers in arms. Give them the relief their captain never sent.','They lowered their swords when they heard the cart bell. It sounds like the old watch bell.'],
      ['Names in the Ash','lich',16,'Every time a lich calls a name the fallen rise again. Quiet the roll call.','One voice left. Varrok is calling the names from the gatehouse.'],
      ['End of the Watch','varrok',1,'Take the little brass bell to the gatehouse. When Varrok falls, ring it twice. That means the watch can go home.','I saw my brother on the road at dawn. He waved, then walked into the light. The next cart leaves at noon. I think I’ll ride along.']
    ]
  }
  d.campaign={}
  let last
  for(const [zone,steps] of Object.entries(chapters)){
    const z=d.zones[zone],keeper=['pass','grove','keep'].includes(zone)?'forge':'goods'
    let requires=zone==='downs'?['vale3','reach3']:z.range[0]===1?['road']:[last]
    d.campaign[zone]={steps:[],kills:5,purse:z.range[1]*100}
    steps.forEach(([title,target,goal,offer,done],i)=>{
      const id=zone+(i+1),f=d.actions[target].foe
      d.quests[id]={title,zone,requires,vendor:keeper,icon:f.art+'.png',actions:[target],goal,
        objective:'Defeat '+(f.boss?f.name:f.plural),destination:z.name,
        copper:f.level*(f.boss?60:25),item:'ration',quantity:f.boss?12:5,
        offer,question:'Where do I go?',answer:z.description+' Look for '+f.name+' in '+z.name+'.',
        active:offer,ready:done,done}
      d.campaign[zone].steps.push(id)
      requires=[id]
      last=id
    })
  }
  for(const [id,previous,title,metal,goal,offer,done] of [
    ['tinBell','copper','A Clearer Note','tin',10,'The bell rings flat in the rain. Mine tin for a little bronze and we’ll try again.','Hear how the sound carries? That’s the tin. Keep these bars for your own forge.'],
    ['ironBell','tinBell','An Iron Tongue','iron',15,'The bell needs a clapper that can stand a thousand miles of ruts. Find a good seam of iron.','That little bell will outlast the cart. Here’s some iron for the next thing you make.']
  ]){
    const target=metal+'Ore',a=d.actions[target]
    d.quests[id]={title,requires:[previous],vendor:'forge',icon:a.icon,actions:[target],goal,
      objective:'Mine '+metal+' ore',destination:'Mining',item:metal+'Bar',quantity:2,copper:a.level*25,
      offer,active:offer,ready:done,done,question:'Where is the seam?',answer:d.mining.locations[a.district]+'. Bring your pick and train Mining to '+a.level+'.'}
  }
}
