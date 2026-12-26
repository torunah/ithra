// The Drowned Bell follows an independent road east from Highmere.
{
  const d=globalThis.IthraData
  const routes=[
    {
      key:'shoal',name:'Saltwake Strand',level:26,base:[135,16,22,320,145],prefix:'Saltwake',
      arrival:'At ebb tide the wrecks stand upright. Someone has tied a bell rope to every mast.',
      pin:[19,63],town:'Keelwick',folk:'Keelwick Salvagers',site:'The White Flats',material:'Brine pearls',sprite:'shard',
      mine:'goldOre',fish:'pike',metal:'goldBar',stat:'stamina',ring:'Reef Knot',relic:'The First Pearl',
      people:['Nera · Net mender','Toll · Lamplighter'],faces:['ranger','arcanist'],
      tales:[
        ['Pearls for Eyes','Five trips across the flats should turn up enough pearls for the figurehead.','There. She can watch the channel again.'],
        ['A Live Wire','Four eels have nested in the lighthouse cable. Clear them before dark.','The lamp is burning. See that copper helmet down below?'],
        ['Cut the Line','The diver keeps dragging our moorings out to sea. Cut him loose twice, once for each pier.','We’re fast to the shore again. Take the salvagers’ mark.']
      ],
      clue:'Look for the only mast that casts no shadow at noon.',sites:['West pier','Submerged mast','Signal fire'],answer:1,secret:'Underwater, a brass plaque lists a crew that sailed a hundred years after the wreck.',
      rare:['Nacreback','pearlTurtle','Shell slam','A line of white pearls leads down to a moving reef.'],
      hunts:[['reefCrab','Anchor Crab','Pincer'],['wireEel','Wire Eel','Arc bite'],['saltGull','Hookbill','Dive'],['wrecker','Wrecker','Harpoon'],['deepDiver','Chain Diver','Keel drag'],['oarEater','Orro, the Oar Eater','Riptide']],
      story:[
        ['Claws on the Line','Crabs keep cutting our sounding lines. Clear a path to the wreck.','The rope is braided with silver. It came from a bell tower.'],
        ['False Lights','The wreckers are hauling that same rope up the beach. Find out who pays them.','A mountain toll stamp. But why ship a bell inland?'],
        ['Below the Keel','Orro has swallowed the ship’s ledger. Bring it back before the ink fades.','The buyer signed in lightning. Follow the road to Galecrest.']
      ]
    },
    {
      key:'crag',name:'Galecrest Ridge',level:31,base:[168,18,26,440,205],prefix:'Galecrest',
      arrival:'Wind harps strung between the peaks hum the same three notes as the ropes on Saltwake Strand.',
      pin:[45,22],town:'Kitewatch',folk:'The Gale Runners',site:'Skyglass Spires',material:'Fulgar glass',sprite:'rune',
      mine:'truesilverOre',fish:'mackerel',metal:'truesilverBar',stat:'agility',ring:'Runner’s Loop',relic:'Dust of Thunder',
      people:['Iven · Kite maker','Sella · Courier'],faces:['ranger','ranger'],
      tales:[
        ['Glass Wings','I need five trips’ worth of glass to brace a rescue kite.','It holds! Now to get it past the singers.'],
        ['Lost in Song','Silence four sirens. The pilots keep mistaking them for the landing horn.','One of the missing pilots waved back.'],
        ['Flight School','Drive the gryphon off twice so we can launch and retrieve the kite.','Both pilots safe. Their families will remember you.']
      ],
      clue:'The courier left a message where the air stands still.',sites:['Kite mast','Wind harp','Sheltered hollow'],answer:2,secret:'A sheltered wall holds the handprints of every child who ever flew the ridge.',
      rare:['Violet Sail','kiteMoth','Dream dust','A great violet wing eclipses the signal kite.'],
      hunts:[['stoneRam','Flint Ram','Headbutt'],['cliffSiren','Cliff Siren','Shriek'],['boltBug','Spark Beetle','Discharge'],['kiteGuard','Kite Guard','Wind lance'],['hailWing','Hail Gryphon','Talon rake'],['skyBinder','Vaun the Skybinder','Thunderfall']],
      story:[
        ['The High Track','Loose rams are blocking the toll road. Clear the first bend.','Wheel ruts, deep enough for a bell.'],
        ['A Stolen Sound','The guards carry little forks that sing in the wind. Break their formation.','The forks are tuning a storm. Vaun is conducting it.'],
        ['The Third Note','Stop Vaun before the third note sounds.','Too late. A city has risen from the lake. Take the east stair to Vesper.']
      ]
    },
    {
      key:'nave',name:'Drowned Vesper',level:36,base:[209,23,33,610,270],prefix:'Vesper',
      arrival:'The lake drains through broken windows. Lamps still burn in the drowned streets.',
      pin:[79,47],town:'Last Landing',folk:'The Wakekeepers',site:'Choir Steps',material:'Choir bronze',sprite:'scrap',
      mine:'truesilverOre',fish:'mackerel',metal:'truesilverBar',stat:'intelligence',ring:'Choir Seal',relic:'Glass Heart',
      people:['Mara · Archivist','Osric · Boatman'],faces:['arcanist','vanguard'],
      tales:[
        ['Names in Bronze','Search the steps five times for fragments of the memorial.','My grandmother’s name. I had forgotten her writing.'],
        ['The Crossing','Put four ferrymen’s archers to rest. We need the crossing clear.','The first boat made it. The watch has noticed us.'],
        ['Changing the Guard','Break the knight’s vigil at both gates.','Tonight we read the names aloud for the first time in generations.']
      ],
      clue:'Seek the one place a singer could read music in the dark.',sites:['Candle desk','Organ loft','Dry well'],answer:0,secret:'Candle smoke reveals a fourth verse written in invisible ink. It is a lullaby.',
      rare:['Glimmercoil','glassWyrm','Prism flare','A thin trail of glass winds up the nave.'],
      hunts:[['wakeLight','Wake Lantern','Cold flame'],['tideBow','Drowned Archer','Pierce'],['roofFiend','Roof Gargoyle','Stone claw'],['inkOoze','Ink Slime','Blot'],['vowKnight','Vesper Oathguard','Vow strike'],['bellShade','Eris, Last Cantor','Final refrain']],
      story:[
        ['Lights in the Nave','Extinguish the wandering lanterns. They lead our scouts in circles.','The scouts found a choir book sealed in black ink.'],
        ['Unwritten','Clear the living ink from the choir stalls so we can read the refrain.','The bell was a lock. Eris has been singing it open.'],
        ['Let It Rest','Still the Last Cantor and listen for an answer beneath the floor.','One knock from below. Then two. A stair descends into the Bellvault. Mark it on the map and return to Highmere.']
      ]
    }
  ]
  routes.push(...d.frontier||[])
  let previous=null
  routes.forEach((p,i)=>{
    const {key,name,level,base:[hp,min,max,xp,coin],prefix}=p
    const north=level>40
    if(level===41)previous=null
    const z=d.zones[key]={name,art:key,march:!north,north,range:[level,level+4],hunts:[],description:p.arrival}
    const mat='mat_'+key, charm=key+'Charm', token=key+'Token',crown=key+'Crown'
    for(const [id,label,rarity,stats] of [
      [token,'Badge',2,{armour:12+i*4,stamina:3+i}],
      [charm,'Compass',3,{stamina:5+i,agility:4+i,strength:4+i,intelligence:4+i}],
      [crown,'Reliquary',5,{stamina:8+i,armour:20+i*5,strength:6+i,agility:6+i,intelligence:6+i}]
    ])d.items[id]={name:prefix+' '+label,slot:'trinket',rarity,stats,icon:'gear-'+id}
    p.hunts.forEach(([id,label,attack],j)=>{
      const elite=j===4,boss=j===5,k=[0,1,2,3,3,4][j],scale=boss?3.7:elite?1.95:1+k*.05
      const bonus=boss?9:elite?5:k
      const loot=boss?{[crown]:1000}:elite?{[charm]:30000}:{[token]:40000,[charm]:3000}
      if(boss)for(const [role,type,slot,stat,swing] of [
        ['vanguard','Sword','main','strength',1800],['ranger','Bow','ranged','agility',1600],['arcanist','Staff','main','intelligence',2000]
      ]){
        const weaponId=id+type,power=8+i*2,damage=16+i*3+(swing-1600)/200
        const stats={[stat]:power}
        if(role==='arcanist')stats.spellPower=power
        d.items[weaponId]={name:prefix+' '+type,slot,role,weaponType:type,hunt:id,stats,rarity:4,icon:'gear-'+(/Sword|Axe/.test(type)?type:weaponId),
          weapon:{min:damage,max:damage+7+i,swing}}
        loot[weaponId]=5000
      }
      const plural=elite||boss?label:/(Wolf|Thief)$/.test(label)?label.slice(0,-1)+"ves":label+"s"
      const foe=d.monsters[id]={name:label,plural,art:id,attack,level:level+k,health:Math.round(hp*scale),
        min:min+bonus,max:Math.floor(max+bonus*1.5),swing:boss?2400:2000,elite,boss,loot,
        xp:Math.round(xp*scale),copper:Math.round(coin*scale),items:{[mat]:boss?3:1}}
      z.hunts.push(id)
      d.actions[id]={skill:'adventuring',zone:key,foe,name:(boss||elite?'Fight ':'Hunt ')+plural,xp:foe.xp,copper:foe.copper,items:foe.items}
    })
    d.provinces[key]=p
    d.alchemy.herbs[key]=[]
    d.registerProvince(key,p,4+i)
    p.portrait=[2,6,12,4,8,10,14][i]
    if(north){
      const [strike,element,mode]=p.move
      const boss=d.monsters[z.hunts[5]]
      boss.move={name:strike,element,every:3,power:145+i*3,mode}
      d.monsters[z.hunts[4]].move={name:prefix+' surge',element,every:4,power:140}
      const [keeper,shop,line,label,slot]=p.shop,id='outfit_'+key
      const stats={armour:26+i*5,stamina:5+i,agility:i+1,strength:i+1,intelligence:i+1,spellPower:i}
      d.items[id]={name:label,slot,stats,armourType:'Mail',requiredCombat:level,rarity:3,icon:'gear-'+id,
        description:p.town+' · '+shop,ward:{element,percent:12}}
      p.market={keeper,shop,line,stock:{ration:6,[id]:5000*i}}
      const ids=[id,p.ringId,p.relicId,crown],set=d.gearSets[key]={name:prefix+' Vigil',ids,two:{stamina:5},three:{precision:4},four:{guard:7}}
      for(const k of ids)d.items[k].set=set.name
      Object.assign(d.items[p.ringId],{requiredCombat:level,ward:{element,percent:12},
        stats:{...d.items[p.ringId].stats,[p.stat]:i+7,stamina:i+3}})
      Object.assign(d.items[p.relicId].stats,{agility:i+4,intelligence:i+4,spellPower:i+3,strength:i+4})
      d.items[p.relicId].ward={element,percent:12}
      d.actions[p.gather].xp=260+i*48
      for(const k of Object.keys(boss.loot)){
        const w=d.items[k]
        if(!w.weapon)continue
        w.weapon.min+=2*i
        w.weapon.max+=2*i
        if(key==='zenith')w.proc={name:'Dawn Echo',chance:15,power:110}
      }
    }
    const elite=z.hunts[4]
    Object.assign(d.quests[p.steps[2]],{actions:[elite],goal:2,objective:'Defeat '+d.monsters[elite].name+' × 2',icon:elite+'.png'})
    const campaign=d.campaign[key]={steps:[],kills:5,purse:(level+4)*100}
    p.story.forEach(([title,offer,done],j)=>{
      const id=key+(j+1),target=z.hunts[[0,3,5][j]],f=d.monsters[target]
      d.quests[id]={title,zone:key,requires:previous?[previous]:null,vendor:'goods',icon:f.art+'.png',actions:[target],goal:f.boss?1:5,
        objective:'Defeat '+f.plural,destination:name,copper:f.level*(f.boss?60:25),item:north?['meal_smoke','meal_frost','meal_dusk','meal_sail'][i-3]:'ration',quantity:f.boss?12:5,
        offer,active:offer,done,ready:done,question:'Where do I go?',answer:'Find '+f.name+' in '+name+(north?' on the Northroad map.':' on the Eastern Marches map.')}
      campaign.steps.push(id)
      previous=id
    })
  })
}

// These counters belong to settlements, outside Highmere's vendor directory.
{
  const d=globalThis.IthraData
  for(const [key,keeper,shop,line,goods,gear,slot,stats,cost] of [
    ['shoal','Bess','The Ropewalk','I stitch these myself. Salt eats iron, but a waxed seam will outlive your ship.',['cloth','scrap'],'Waxed Deck Boots','feet',{armour:18,stamina:5},3800],
    ['crag','Ren','Kitewright’s Exchange','Tie the clasp on your left. You’ll want your right hand free when the ridge wind catches you.',['silk','rune'],'Windrider Clasp','neck',{agility:5,stamina:4},5600],
    ['nave','Lys','The Quiet Stall','Hear that faint note? The bronze still remembers the choir. Keep it close.',['shard','bone'],'Cantor’s Band','ring',{intelligence:6,spellPower:5},7900]
  ]){
    const p=d.provinces[key],id='outfit_'+key
    d.items[id]={name:gear,slot,stats,requiredCombat:d.zones[key].range[0],rarity:3,icon:'gear-'+id,description:p.town+' · '+shop}
    p.market={keeper,shop,line,stock:{ration:6,...Object.fromEntries(goods.map(k=>[k,d.city.vendors.goods.stock[k]])),[id]:cost}}
  }
}
