// Special attacks replace a basic attack when ready. Damage is a percentage of the roll.
globalThis.IthraData.classes={
  ranger:{name:'Ranger',style:'Ranged',attack:'Bow shot',icon:'gear-bow',weapon:null,
    jobs:{
      marksman:{name:'Marksman',ability:'Piercing Shot',damage:200,cooldown:4800,targets:1,effect:'pierce'},
      volley:{name:'Skirmisher',ability:'Arrow Rain',damage:115,cooldown:4800,targets:3,effect:'rain'}
    }},
  vanguard:{name:'Vanguard',style:'Melee',attack:'Sword strike',icon:'gear-knife',weapon:{min:4,max:6,swing:1400},
    jobs:{
      duelist:{name:'Duelist',ability:'Sundering Blow',damage:210,cooldown:4200,targets:1,effect:'sunder'},
      reaver:{name:'Reaver',ability:'Blade Cyclone',damage:110,cooldown:4200,targets:3,effect:'cyclone'}
    }},
  arcanist:{name:'Arcanist',style:'Caster',attack:'Star bolt',icon:'gear-charm',weapon:{min:7,max:11,swing:2200},
    jobs:{
      pyre:{name:'Pyromancer',ability:'Ember Lance',damage:220,cooldown:6600,targets:1,effect:'ember'},
      storm:{name:'Stormcaller',ability:'Thunderfall',damage:135,cooldown:6600,targets:3,effect:'storm'}
    }}
}
