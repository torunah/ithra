{
  const d=globalThis.IthraData
  d.skills.herbalism={name:'Herbalism',icon:'ui-herbalism',tool:'gear-herb_vale0',cap:60}
  d.skills.alchemy={name:'Alchemy',icon:'ui-alchemy',tool:'gear-flask_valeFury',cap:60}
  d.alchemy={duration:180000,herbs:{},mastery:50,extra:10,expertExtra:5}
  // Zone, level, local line, herb names, pigments and potion strengths.
  const beds=[
    ['vale',1,'Hearth',['Hearthbell','Dewfern'],['#ff8971','#82eb91'],1,5,1],
    ['reach',5,'Sundust',['Rustcap','Suncurl'],['#ff7241','#ffdc56'],2,7,1.5],
    ['downs',10,'Honeygold',['Honeytuft','Millrose'],['#ffda5c','#ff91aa'],3,9,2],
    ['pass',20,'Ironroot',['Ironnettle','Slatecap'],['#a8c6ec','#88baff'],4,11,2.5],
    ['fen',30,'Witchlight',['Ghostreed','Bog lantern'],['#64efce','#aef849'],5,13,3],
    ['grove',45,'Astral',['Moon lily','Starwort'],['#d7adff','#79dfff'],6,15,3.5],
    ['keep',60,'Ember',['Ashthorn','Pyrebloom'],['#f88b54','#ff476a'],8,18,4]
  ]
  const shapes=['bloom','fern','cap','fern','spire','bloom','fern','cap','spire','bell','bloom','spire','fern','bell']
  beds.forEach(([zone,level,prefix,names,tints,attack,guard,regen],tier)=>{
    const place=d.zones[zone].name
    const [first,second]=d.alchemy.herbs[zone]=names.map((label,i)=>{
      const id='herb_'+zone+i,icon='gear-'+id
      d.items[id]={name:label,icon,rarity:1,sale:3+level,tint:tints[i],sprite:shapes[2*tier+i],description:place+' · Herbalism '+level+'. Used in Alchemy.'}
      d.actions[id]={name:'Gather '+label,label,icon,place,bed:zone,skill:'herbalism',level,
        durationMs:2600+Math.round(level*.7)*100,xp:14+level*4,copper:0,items:{[id]:1}}
      return id
    })
    for(const [category,effect,power,inputs,text,sprite,tint] of [
      ['Fury','attack',attack,{[first]:3},'+'+attack+' damage per landed hit','fury','#ff694f'],
      ['Guard','guard',guard,{[second]:3},guard+'% less incoming damage','guard','#64caff'],
      ['Renewal','regen',regen,{[first]:2,[second]:2},'Restore an extra '+regen+'% max HP every 5s','renew','#67ef99']
    ]){
      const id='flask_'+zone+category,label=prefix+' '+category,icon='gear-'+id
      d.items[id]={name:label,icon,rarity:level>=45?3:level>=10?2:1,sale:12+level*3,
        potion:{effect,power},sprite,tint,description:text+' for '+d.alchemy.duration/1000+' combat seconds.'}
      d.actions[id]={name:'Brew '+label,label,icon,category,level,inputs,outputs:[id],skill:'alchemy',
        durationMs:4000+Math.round(level*.8)*100,xp:45+level*9,copper:0,items:{}}
    }
  })
}
