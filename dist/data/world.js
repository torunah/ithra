// Stable keys match zone and campaign IDs. Coordinates are percentages on the atlas.
{
  const d=globalThis.IthraData
  d.provinces={
    vale:{
      pin:[18,61],town:'Hearthwick',folk:'The Orchard Watch',site:'Widow’s Orchard',material:'Briar resin',sprite:'moss',mine:'copperOre',fish:'minnow',
      arrival:'Copper kettles hang in the apple trees. At dusk the watch strikes them one by one, listening for a missing answer.',
      people:['Nessa • Bell keeper','Oren • Orchard hand'],faces:['archer','ranger'],
      tales:[['The Silent Row','The last kettle fell last winter. Gather resin from the split trunks and I can hang it again.','Hear that low note? Somebody across the stream is answering.'],['Tracks in the Flour','I dusted the footbridge with flour. Fox prints go both ways, but only one set comes back wet. Follow them.','They were slipping through the millrace. There’s an old path under the bank.'],['A Bell Under Water','The miller’s bell has been ringing beneath the weir. Bring the orchard watch to the water’s edge.','There it is again. This time the whole valley heard it.']],
      clue:'Look for a wheel that turns without a breeze.',sites:['The hay loft','The drowned mill','A split apple tree'],answer:1,secret:'Under the paddle wheel you find a row of tiny brass bells, each stamped with the name of a vanished farm.',
      rare:['Mothcoat','fox','Briar rush','A pale fox slips through the orchard with a bell between its teeth.'],ring:'Orchard Knot',relic:'The Eighth Bell',metal:'copperBar',stat:'agility'
    },
    reach:{
      pin:[49,83],town:'Kilnrest',folk:'Red Clay Caravan',site:'Painted Wash',material:'Sunbaked ochre',sprite:'ember',mine:'copperOre',fish:'minnow',
      arrival:'Kilns glow beneath a leaning shelf of red stone. Caravans follow white handprints down the canyon after sunset.',
      people:['Daro • Potter','Yara • Well scout'],faces:['vanguard','archer'],
      tales:[['A Line of Hands','The last flood took the paint clean off the bluff. Bring me fresh ochre before the night caravan leaves.','My grandmother made the first mark up there. Yours goes beside mine.'],['The Dry Cistern','Scorpions gather around warm stone. They’ve covered the lid of a cistern that should be cold.','A hot draft! Someone dug straight through the bottom.'],['Where the Wind Drinks','Drop a pinch of ochre into the cracks along the wash. See which way the dust runs.','It runs uphill. We’ve been camping above a spring all this time.']],
      clue:'The spring lies where three shadows meet at noon.',sites:['Three Needles','The salt pan','The kiln mouth'],answer:0,secret:'Three thin spires cast a single shadow over a stairway. Clear water fills the lowest step.',
      rare:['Copperspine','scorpion','Glass sting','A line of molten footprints circles the cistern.'],ring:'Kilnkeeper’s Band',relic:'Scalding Barb',metal:'copperBar',stat:'strength'
    },
    downs:{
      pin:[42,39],town:'Sheafcross',folk:'The Granary Guild',site:'The Honey Terraces',material:'Amber wax',sprite:'vein0.png',mine:'tinOre',fish:'perch',
      arrival:'A windmill stands at every bend of the road. Only the mill on the hill turns against the wind.',
      people:['Iven • Apiarist','Maud • Toll clerk'],faces:['ranger','arcanist'],
      tales:[['Wax and Witness','I seal every grain cart myself. Fetch me wax and I’ll show you what a true guild mark looks like.','See the extra wing on this bee? Every stolen cart carried a forgery.'],['Counterfeit Harvest','The miners carry crates to the hill after dark. Search the tunnels while I check the ledgers.','Flour in the mine, stone in the grain sacks. A clever trade for somebody.'],['The Backward Mill','Walk the terraces at dusk. Watch the bees and mark the hive they avoid.','The false hive held the missing toll stamps. Take a mould for your trouble.']],
      clue:'Follow the sails that cut against the wind.',sites:['The low mill','The old tollhouse','Hilltop sails'],answer:2,secret:'Inside a hollow sail you find the real guild ledger, wrapped in a flour-stained wedding veil.',
      rare:['The Gilt Mask','bandit','Toll knife','A masked rider waits by the toll gate with a second set of seals.'],ring:'Honeycomb Signet',relic:'False Guild Mark',metal:'tinBar',stat:'stamina'
    },
    pass:{
      pin:[24,24],town:'Flintwake',folk:'The Chain Wardens',site:'Chainfall Ledge',material:'Frostiron flakes',sprite:'scrap',mine:'ironOre',fish:'trout',
      arrival:'A chain as thick as a wagon axle spans the ravine. Its links carry messages in a language of hammer blows.',
      people:['Brenna • Chain smith','Halvek • Signalman'],faces:['vanguard','ranger'],
      tales:[['A Broken Sentence','Ice splits the outer links. Scrape the flakes away so I can read the fracture.','A wedge went in from below. No frost did this.'],['The Fourth Knock','Three knocks mean the road is clear. A fourth sends the wagons over the brink. Silence the shamans below us.','The fourth knock stopped. Now there’s a tapping inside the cliff.'],['Listen to the Iron','Walk the ledge with your ear against the chain. Count the links that answer twice.','An echo from inside the mountain. The old rescue crew left us a way in.']],
      clue:'Find the link that carries no weight.',sites:['The anchor block','The slack chain','The loaded winch'],answer:1,secret:'The loose link opens a shelter cut for twelve miners. Thirteen cups still sit on the table.',
      rare:['Whitejaw','raider','Chain breaker','A hooked axe strikes sparks below the bridge.'],ring:'Link of Flintwake',relic:'Riven Chain',metal:'ironBar',stat:'strength'
    },
    fen:{
      pin:[54,22],town:'Rushlight',folk:'The Reed Pilots',site:'The Lantern Beds',material:'Witchglass reeds',sprite:'reed',mine:'goldOre',fish:'pike',
      arrival:'Boats are tied to the chimneys here. When the flood rises the pilots row from roof to roof to light the lamps.',
      people:['Siv • Lamp maker','Emmel • Ferryman'],faces:['arcanist','archer'],
      tales:[['Blue Wick','Our lanterns burn yellow, yet the last ferry followed a blue light. Cut me some hollow reeds for a test.','Swamp gas burns green in these. That blue was something else.'],['Passengers Without Coin','The marsh witches have been taking fares in names. Send them away before my passengers forget where they live.','I remember my sister now. I remember lending her the boat.'],['A Name on the Water','Float a reed for each missing passenger. Bring back the ones that drift against the current.','One came back with my sister’s name. She’s tied up at a landing we lost years ago.']],
      clue:'Seek the mooring that has no reflection.',sites:['The blind jetty','The mirror pool','The glass hut'],answer:0,secret:'A ferry slides out of the mist. Its passengers step ashore without making a ripple.',
      rare:['Old Wick','witch','Lantern drain','A cold blue flame moves upstream through the reeds.'],ring:'Pilot’s Coil',relic:'Blue Ferrylight',metal:'goldBar',stat:'stamina'
    },
    grove:{
      pin:[76,42],town:'Luneth',folk:'The Night Gardeners',site:'The Falling Garden',material:'Starpetal dust',sprite:'shard',mine:'truesilverOre',fish:'mackerel',
      arrival:'Silver ladders climb from root to root. Gardeners sleep by day and pollinate the night flowers with brushes of owl down.',
      people:['Elaen • Astronomer','Tir • Night gardener'],faces:['arcanist','ranger'],
      tales:[['A Missing Star','One flower opens for every star we can see. Last night we had one bloom too many. Bring me its dust.','This dust falls upward. We may be looking at the sky from the wrong side.'],['Garden of Blades','The exiles cut blossoms before they open. Clear their sword line so the pollen can rise.','A new constellation hangs between the roots. I know that shape.'],['An Upside-down Sky','Trace the starpetals through the lower garden. Stop when you see your shadow above you.','A map of the sky before the grove grew here. One light is still moving.']],
      clue:'The lost star shines beneath your feet, far from the water.',sites:['The lily pool','The high bough','The root vault'],answer:2,secret:'A star the size of a seed floats beneath the roots. For one heartbeat it casts two shadows of you.',
      rare:['Vesper the Unseen','stalker','Nightfall','A shadow detaches itself from the silver ladders.'],ring:'Orbit of Luneth',relic:'Unfallen Star',metal:'truesilverBar',stat:'agility'
    },
    keep:{
      pin:[84,20],town:'Last Hearth',folk:'Cinderwatch Remnant',site:'The Ash Steps',material:'Vowsteel cinders',sprite:'rune',mine:'darksteelOre',fish:'salmon',
      arrival:'The living keep a single fire outside the walls. Each night the dead on the battlements salute it.',
      people:['Rook • Ash tender','Ysra • Last banner'],faces:['vanguard','archer'],
      tales:[['Ashes by Name','The old garrison stamped its vows into steel. Sift the ash for any letters the fire spared.','Every name is here except the one who called the retreat.'],['The Roll of the Dead','The liches call the roll from a stolen book. Break their circle while I read our copy aloud.','The dead answered my voice. One soldier asked for leave to go home.'],['Leave to Return','Carry embers along the steps. We need a path bright enough for a dead man to follow.','The sentries have turned their backs on the keep. They face the valley now.']],
      clue:'A soldier leaving for home would pass under a banner of peace.',sites:['The black tower','The white gate','The red barracks'],answer:1,secret:'Under a flag bleached by a hundred winters, a line of footprints leaves the keep and ends in green grass.',
      rare:['The Oathless','knight','Funeral brand','A knight without a name walks through the last fire.'],ring:'Ember of Leave',relic:'Unmarked Order',metal:'darksteelBar',stat:'strength'
    }
  }
  d.tracking={chance:0.025,limit:60}
  d.standing=[['Stranger',0,'Gather and hunt'],['Known',30,'Landmark clue'],['Trusted',70,'Local smithing'],['Honoured',150,'Extra material every fifth trip']]
  d.registerProvince=(key,p,i)=>{
    const z=d.zones[key],floor=z.range[0],base=d.monsters[z.hunts[1]]
    const gather='gather_'+key,rare='rare_'+key,mat='mat_'+key,ring='ring_'+key,relic='relic_'+key
    const skill=d.actions[p.mine].level
    const sprite=p.sprite.includes('.')?p.sprite:p.sprite+'.png'
    p.steps=p.tales.map((_,n)=>'local_'+key+n)
    Object.assign(p,{gather,rareId:rare,mat,ringId:ring,relicId:relic,portrait:i*2})
    d.items[mat]={name:p.material,icon:sprite,rarity:1,sale:3+i*2,description:p.site+' · '+z.name+' · Used to forge '+p.ring}
    d.actions[gather]={skill:'wayfinding',name:'Gather '+p.material,place:p.site,region:key,icon:z.art,level:floor,durationMs:4200+i*400,xp:15+floor*2,copper:0,items:{[mat]:1},description:p.arrival}
    d.items[ring]={name:p.ring,slot:'ring',icon:'gear-'+ring,stats:{[p.stat]:2+Math.floor(i/2),armour:3+i*3},rarity:3,description:p.folk}
    d.actions[ring]={name:'Forge '+p.ring,label:p.ring,skill:'smithing',category:'Regional',level:skill,inputs:{[mat]:12,[p.metal]:2},outputs:[ring],icon:'gear-'+ring,items:{},xp:50+skill*5,copper:0,durationMs:6000,province:key,localName:p.town}
    d.items[relic]={name:p.relic,slot:'trinket',icon:'gear-'+relic,stats:{agility:1+Math.floor(i/2),stamina:1+i,strength:1+i},rarity:3,description:p.rare[0]+' · '+z.name}
    const [name,art,attack]=p.rare
    const foe={name,art,attack,rare:true,level:base.level,health:Math.ceil(base.health*1.45),min:base.min,max:base.max+1,swing:base.swing,loot:{[relic]:250000}}
    d.actions[rare]={zone:key,foe,name:'Track '+name,skill:'adventuring',xp:base.xp*3,copper:base.copper*4,items:{[mat]:6}}
    p.tales.forEach(([title,offer,done],j)=>{
      const hunt=j===1,goal=[5,4,12][j]
      d.quests[p.steps[j]]={local:key,title,offer,done,icon:hunt?base.art+'.png':sprite,goal,actions:[hunt?base.huntId||z.hunts[1]:gather],
        objective:hunt?'Defeat '+base.name+' × '+goal:'Gather at '+p.site+' × '+goal,
        requires:j?[p.steps[j-1]]:null,item:mat,quantity:j+2,copper:(50+20*floor)*(j+1)}
    })
  }
  Object.entries(d.provinces).forEach(([key,p],i)=>d.registerProvince(key,p,i))
}

// Each story ends with an action specific to the place.
{
  const d=globalThis.IthraData
  for(const [key,action,goal,offer] of [
    ['vale','minnow',6,'Cast for goldfins at the millpond. When the shoal scatters, listen for a bell beneath the weir.'],
    ['reach','rare_reach',1,'Copperspine has nested in the spring. Gather ochre until you find its tracks, then drive it out.'],
    ['downs','tinBar',3,'Smelt three tin bars for the new guild stamps. I’ll compare them with the marks on the miller’s sacks.'],
    ['pass','ironOre',10,'Mine iron beside the old chain anchors. Listen for a hollow echo after each blow.'],
    ['fen','pike',5,'Catch the pike that followed the missing ferry. Look for a name tied to their fins.'],
    ['keep','rare_keep',1,'The Oathless stands between the soldiers and the valley. Sift cinders for his tracks, then break his watch.']
  ]){
    const p=d.provinces[key],q=d.quests[p.steps[2]],a=d.actions[action]
    Object.assign(q,{offer,actions:[action],goal,objective:(a.foe?'Defeat '+a.foe.name:a.name)+' × '+goal})
  }
}
