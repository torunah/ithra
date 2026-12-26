// The north road. Each district supplies a five-level hunt ladder, a local
// story, a rare trail, and one chapter in the missing-sun campaign.
globalThis.IthraData.frontier=[
  {
    key:'rime',name:'Rimeglass Sound',prefix:'Rimeglass',level:41,pin:[18,64],base:[270,25,36,820,320],
    town:'Wickhaven',folk:'The Ice Pilots',site:'Mirror Inlet',material:'Sun ice',sprite:'shard',
    mine:'darksteelOre',metal:'darksteelBar',fish:'salmon',stat:'stamina',ring:'Pilot’s Loop',relic:'The Blue Compass',
    arrival:'Every morning the pilots saw the sun rise twice. Today only the reflection came up.',
    people:['Una · Ice pilot','Genn · Lens grinder'],faces:['ranger','arcanist'],
    clue:'The sun still shines under a roof of ice.',sites:['Signal tower','Ice cellar','Boat shed'],answer:1,
    secret:'A second horizon lies inside a block of ice. A tiny ship leaves the harbour each time you blink.',
    rare:['Lantern Leviathan','lanternMaw','Cold snap','A line of lights moves beneath the harbour ice.'],
    hunts:[['iceClaw','Ice Crab','Shear'],['floeFang','Floe Wolf','Bite'],['frostKite','Frost Kite','Wing cut'],['blueWatch','Bluecoat','Ice axe'],['keelGiant','Keelbreaker','Hurl'],['paleHart','Harth, the White Stag','Antler sweep']],
    tales:[
      ['Light on Loan','Bring back ice from five trips. I can grind it into lenses.','Hold one up. See the channel?'],
      ['The Sled Run','Four wolves have our last mail sled cornered.','A letter for me! My brother made it across.'],
      ['Two Hulls','Keep Keelbreaker off both launches.','Two ships out, two home. A good night.']
    ],
    story:[
      ['A Sun Below','Clear the crabs from the frozen tide gauge.','No tide. Something has stopped the moon as well.'],
      ['Stolen Bearings','Search the Bluecoats for the pilot’s missing charts.','Each one marks a stag in the middle of the strait.'],
      ['Crown of Ice','Break the ice caught between Harth’s antlers.','Pollen inside the ice. Take it to the keepers of the Briarwild.']
    ],
    move:['Winter Crown','Frost','fury'],shop:['Vela','The Lamp House','Don’t trust a light that casts no shadow.','Ice Pilot’s Boots','feet']
  },
  {
    key:'briarwild',name:'The Briarwild',prefix:'Thornweave',level:46,pin:[36,27],base:[335,29,41,1080,415],
    town:'Rootbridge',folk:'The Orchard Compact',site:'Amber Orchard',material:'Heart resin',sprite:'rune',
    mine:'adamantiteOre',metal:'adamantiteBar',fish:'icefin',stat:'agility',ring:'Sapwood Coil',relic:'The First Seed',
    arrival:'The orchard has grown a century in a week. Its roots are lifting the village off the ground.',
    people:['Nell · Grafter','Pellin · Bridge warden'],faces:['ranger','vanguard'],
    clue:'Count the rings of the oldest tree.',sites:['Hollow stump','Rope bridge','Beehives'],answer:0,
    secret:'The rings spell the names of the orchard keepers. The last three are children today.',
    rare:['Emberwing','resinWing','Pollen cloud','A gold moth has sealed the hive with amber.'],
    hunts:[['sapOoze','Honey Slime','Engulf'],['vineBoar','Briar Boar','Gore'],['barkBeetle','Bark Beetle','Gnaw'],['rootThief','Root Thief','Sickle'],['thornOwl','Thorn Owl','Swoop'],['orchardKing','The Orchard King','Root lash']],
    tales:[
      ['A Better Glue','Collect resin on five trips for the bridge joints.','The boards will hold. The ropes worry me.'],
      ['Bad Roots','Drive four boars away from the support roots.','That bought us a day.'],
      ['Owl Hours','Guard the bridge against two dives from the Thorn Owl.','The schoolchildren can cross again.']
    ],
    story:[
      ['Golden Sap','Cut open the slimes at the old orchard gate.','This resin is hot enough to blister iron.'],
      ['The Grafting Knife','Find the thieves selling branches to the foundry.','The roots are feeding on a buried sunbeam.'],
      ['Prune the Crown','Fell the Orchard King before it flowers.','Follow the glowing roots to the furnaces of Cinderstep.']
    ],
    move:['Bitter Harvest','Nature','drain'],shop:['Brenna','Bough and Cord','You can tell a good seam by touch.','Briar Mantle','shoulders']
  },
  {
    key:'cinder',name:'Cinderstep Caldera',prefix:'Ashbound',level:51,pin:[61,68],base:[416,33,46,1420,515],
    town:'Nine Chimneys',folk:'The Kiln Union',site:'Glass Flows',material:'Black enamel',sprite:'scrap',
    mine:'runestoneOre',metal:'runestoneBar',fish:'grouper',stat:'strength',ring:'Furnace Seal',relic:'The Unburnt Heart',
    arrival:'Eight furnaces have gone cold. The ninth is burning without fuel, and nobody can open the door.',
    people:['Daro · Smelter','Edda · Rescue captain'],faces:['vanguard','ranger'],
    clue:'Even in a furnace town, someone must keep the water cold.',sites:['Slag chute','Furnace nine','Quench tank'],answer:2,
    secret:'A brass diving bell sits under the water, full of perfectly dry letters from the miners.',
    rare:['The Walking Kiln','kilnWalker','Ash blast','Footprints of molten glass cross the slag road.'],
    hunts:[['slagBug','Slag Beetle','Bore'],['sootBat','Soot Bat','Screech'],['magmaJaw','Magma Hound','Bite'],['ironMask','Masked Smith','Hammer'],['coalDrake','Coal Drake','Cinder breath'],['brassWarden','Orren, Warden of Nine','Piston slam']],
    tales:[
      ['Mask Repairs','Gather enamel on five trips to seal our masks.','Now we can enter the flues.'],
      ['In the Rafters','Clear four bats from the rescue shaft.','We can hear the miners tapping below.'],
      ['A Narrow Escape','Repel the Coal Drake on both rescue trips.','We brought everyone out. Keep the spare mask.']
    ],
    story:[
      ['Open the Flues','Remove the beetles feeding on the vent covers.','The furnace is casting a beam into the sky.'],
      ['The Makers','Take the furnace keys from the masked smiths.','They forged a cage for the sun. Orren has the latch.'],
      ['Break the Latch','Stop Orren and open furnace nine.','The beam has turned into a staircase. Climb it to the Crown.']
    ],
    move:['White Heat','Fire','fury'],shop:['Tess','The Rivet','I quench each piece in snow from the sound.','Foundry Gauntlets','hands']
  },
  {
    key:'zenith',name:'Crown of Noon',prefix:'Daybreak',level:56,pin:[80,26],base:[510,37,51,1900,680],
    town:'Last Meridian',folk:'The Daywatch',site:'The Broken Dial',material:'Dawn silver',sprite:'shard',
    mine:'celestiumOre',metal:'celestiumBar',fish:'marlin',stat:'intelligence',ring:'Meridian Band',relic:'The Last Hour',
    arrival:'A city stands on the rim of a vast sundial. Its citizens have been waiting for sunset for three hundred years.',
    people:['Ori · Timekeeper','Sael · Night guard'],faces:['arcanist','vanguard'],
    clue:'Only the tallest needle can pin a shadow to the ground.',sites:['Copper steps','Dial spire','Western arch'],answer:1,
    secret:'One shadow moves freely. It belongs to a sleeping child who dreams of stars.',
    rare:['Night’s Herald','nightHerald','Starfall','A patch of night sky is growing over the dial.'],
    hunts:[['sunSprite','Sun Sprite','Glare'],['mirrorBird','Mirror Hawk','Sun dive'],['hourBeast','Hour Hound','Snap'],['dialSentry','Dial Sentry','Spear'],['goldSeraph','Gilded Seraph','Judgment'],['lastRegent','Aureth, the Last Regent','Solar blade']],
    tales:[
      ['Silver Hands','Recover silver on five trips to the dial.','The minute hand is whole again.'],
      ['Shattered Light','Drive off four hawks before they blind the work crew.','At last I can see the hour marks.'],
      ['Changing Shifts','Survive two patrols of the Gilded Seraph.','My first night shift in three centuries. I hope I remember how.']
    ],
    story:[
      ['Noon Without End','Disperse the sprites holding the hour hand still.','The shadow moved a hair. We can do this.'],
      ['An Empty Throne','Break the sentry line around the vacant throne.','The Regent wears the sun as a crown.'],
      ['Let Evening Fall','Defeat Aureth and return the sun to its course.','The first sunset reveals a dark door. The Sunless Court awaits at Adventuring 60.']
    ],
    move:['Stolen Noon','Arcane','drain'],shop:['Lune','Evening Star','Made for the long walk home.','Meridian Legguards','legs']
  }
]
