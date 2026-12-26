// Special attacks replace a basic attack when ready. Damage is a percentage of the roll.
globalThis.IthraData.classes={
  ranger:{passive:{name:'Keen Eye',text:'Every 2 Agility adds 1 extra damage and 1 percentage point of crit chance. Caps at +15 damage and +10% crit.',step:2,power:1,crit:1,cap:15},name:'Ranger',starter:'bow',style:'Ranged',attack:'Bow shot',icon:'gear-bow',weapon:null,
    jobs:{
      marksman:{name:'Marksman',ability:'Piercing Shot',damage:200,cooldown:4800,targets:1,effect:'pierce'},
      volley:{name:'Skirmisher',ability:'Arrow Rain',damage:115,cooldown:4800,targets:3,effect:'rain'}
    }},
  vanguard:{passive:{name:'Iron Grip',text:'Each Strength adds 1 melee damage. Every 5 Strength above 10 grants 1 more, up to 15.',threshold:10,interval:5,maxBonus:15},name:'Vanguard',starter:'recruitSword',style:'Melee',attack:'Sword strike',icon:'gear-knife',weapon:{min:4,max:6,swing:1400},
    jobs:{
      duelist:{name:'Duelist',ability:'Sundering Blow',damage:210,cooldown:4200,targets:1,effect:'sunder'},
      reaver:{name:'Reaver',ability:'Blade Cyclone',damage:110,cooldown:4200,targets:3,effect:'cyclone'}
    }},
  arcanist:{passive:{name:'Starweave',text:'Each point of Intelligence adds 1 percentage point to spell critical damage, up to 240% from a base of 200%. Applies to every target.',caster:true,critDamagePerInt:1,critDamageCap:40},name:'Arcanist',starter:'noviceStaff',style:'Caster',attack:'Star bolt',icon:'gear-charm',weapon:{min:7,max:11,swing:2200},
    jobs:{
      pyre:{name:'Pyromancer',ability:'Ember Lance',damage:220,cooldown:6600,targets:1,effect:'ember'},
      storm:{name:'Stormcaller',ability:'Thunderfall',damage:135,cooldown:6600,targets:3,effect:'storm'}
    }}
}

globalThis.IthraData.training={
  cap:60, fee:500, trialLevel:10,
  // Minimum level, copper fee, cumulative extra weapon damage (percentage points)
  lessons:[[3,50,0],[15,500,5],[25,1500,10],[35,3000,15],[45,5000,20],[55,7500,25],[60,10000,30]],
  mentors:{
    ranger:['Eira Hawthorn','Read the tracks before you draw. One careful shot, or a sky full of arrows?','Quick Shot','The Quiet Hunt','A Flight of Arrows'],
    vanguard:['Captain Orven','Keep your footing. A duel tests your patience. A crowd tests your nerve.','Pommel Strike','Stand Your Ground','Break the Line'],
    arcanist:['Sage Vael','Hold a spark steady before you dare call down a storm.','Spark','The Steady Flame','Storm Gathering']
  },
  trials:{1:{minimum:5,total:8},3:{minimum:2,total:12}}
}

// The two mastery techniques share the specialization's normal cooldown.
globalThis.IthraData.paths={
  marksman:['Hawkeye','First Feather','Heartseeker','The Far Sighted'],
  volley:['Windrunner','Scattering Gale','Briar Hail','The Tempest'],
  duelist:['Fencer','First Blood','Final Flourish','The Unchallenged'],
  reaver:['Ironstorm','Rushing Steel','Reaping Arc','The Unbroken'],
  pyre:['Kindler','Flashpoint','Cinderfall','The Everflame'],
  storm:['Conduit','Forked Dawn','Storm Surge','The Thunderborn']
}
globalThis.IthraData.trees=[
  ['Offence','Keen Edge','+1% critical chance','Deep Wounds','+10% critical damage'],
  ['Defence','Ironhide','+12 armour','Last Bastion','−3% incoming damage'],
  ['Technique','Attunement','+5% special power','Second Wind','+2% HP on victory']
]
globalThis.IthraData.masterySteps=[
  [5,'+5% special power'],[10,'Opening technique'],[20,'+5% special power'],[40,'Finishing technique'],
  [60,'+5% special power'],[80,'+5% special power'],[100,'+5% special power and title']
]
