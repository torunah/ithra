// Chronicle of Aelvar. Affiliation is earned from existing activity records.
// No reset dates. Rank prizes, mounts and trade practice belong to the save.
;((d)=>{
  const factions={
    watch:{name:'The Wyrmguard',icon:'helm',line:'We kept the ninth furnace cold. Now we need a blade that can cut the fire out of the air.',
      tasks:{brassWarden:15,lastRegent:25,gather_cinder:2},cache:'dragonstoneBar'},
    pilots:{name:'The Farwalkers',icon:'compass',line:'The old orchard swallowed our road markers. Follow the antler cuts, and bring back a piece of the living bridge.',
      tasks:{paleHart:12,orchardKing:15,gather_briarwild:2},cache:'mat_zenith'},
    ivory:{name:'Ivory Collegium',icon:'rune-spire',line:'There is still light inside the bells. Count the silent strokes, then tell us which one rang first.',
      tasks:{bellvault:15,heroic_bellvault:30,court:40,heroic_court:80,gather_zenith:2},cache:'nightCore'}
  }
  const stories={
    vanguard:{name:'The sword that held',item:'Hearthbreaker',stat:'strength',faction:'watch',boss:'brassWarden',material:'mat_cinder',proc:'Firebreak',
      tale:['Orren broke a blade across the last furnace door to keep the fires inside. Recover its edge.','Black enamel will keep the cracked steel from flaking apart.','Cut a path out of the dark. Temper the blade in the light of a returning sun.']},
    ranger:{name:'A branch in winter',item:'Rain on Glass',stat:'agility',faction:'pilots',boss:'orchardKing',material:'mat_briarwild',proc:'Splinterstorm',
      tale:['Find the last green branch in the orchard. The king still wears it as a crown.','Bind the living wood while the sap is warm.','A bow that remembers sunlight will never miss its way home. Teach it the way through the Court.']},
    arcanist:{name:'A minute of night',item:'The Stolen Hour',stat:'intelligence',faction:'ivory',boss:'lastRegent',material:'mat_zenith',proc:'Time fracture',
      tale:['Aureth stopped the clock. Take back one minute for every year the city lost.','Wind a thread of Dawn silver around the staff to hold the hands in place.','Count the seconds between the last two bells. A missing hour hides there.']}
  }
  for(const [role,story] of Object.entries(stories)){
    const base=d.items['court_'+role]
    d.items['legend_'+role]={...base,bound:true,icon:"gear-legend_"+role,name:story.item,
      description:'Legacy · '+story.name+' · Bound',
      stats:{...base.stats,[story.stat]:base.stats[story.stat]+5,stamina:base.stats.stamina+10},
      proc:{name:story.proc,chance:21,power:144}}
  }
  d.legacy={
    factions,stories,
    standings:[[150,'Known',3],[600,'Trusted',7],[1800,'Honoured',14],[4500,'Sworn',25]],
    story:{rank:2,kills:30,materials:90,clears:12,final:'heroic_court'},
    // Each profession offers a material specialist or a paid contractor.
    disciplines:{
      mining:['Deep delver','Claim surveyor','mithrilOre'],
      fishing:['River warden','Harbour guide','pike'],
      herbalism:['Root tender','Field herbalist','herb_pass0'],
      smithing:['Alloy master','Armour inspector','mithrilBar'],
      cooking:['Hearth chef','Inn keeper','meal_pikeChowder'],
      alchemy:['Flame brewer','Court apothecary','flask_passFury'],
      jewels:['Stone cutter','Appraiser','cut_mithril'],
      woodcutting:['Tree shaper','Forest guide','log_pine'],
      carpentry:['Joiner','Shipwright','board_pine'],
      enchanting:['Shard binder','Elder scribe','lumenShard']
    },
    trade:{level:30,fee:10000,steps:20,pay:2,mastery:2000},
    ranks:[[0,'Traveller'],[4,'Scout'],[10,'Pathfinder'],[18,'Envoy'],[28,'Warden'],[40,'Lightbearer'],[52,'Keeper of Aelvar']],
    mounts:{
      pony:{name:'Lantern pony',rank:1},
      hart:{name:'Orchard hart',faction:'pilots'},
      ram:{name:'Kiln ram',faction:'watch'},
      ray:{name:'Moonglass ray',faction:'ivory'},
      wyrm:{name:'Spire drake',wins:{spire:10}},
      crab:{name:'Tideback',wins:{veil:5,flood:5}}
    },
    events:{spire:'The Ember Spire',flood:'The Rising Fen',veil:'Glassfall'}
  }
})(globalThis.IthraData)
