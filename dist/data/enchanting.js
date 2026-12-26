// Skill products share IDs with their actions for batch planning and guild orders.
{
  const d=globalThis.IthraData
  d.skills.enchanting={name:'Enchanting',icon:'ui-enchanting',tool:'rune-spire',cap:60}
  d.registerTool('enchanting',['Stylus','Starwriter','extra yield','veilDust'])
  d.hall.guilds.enchanting=['Veilbinders','veilDust','sigil_guard2','sigil_edge3','sigil_star3']
  const book=d.enchanting={runes:{},materials:['veilDust','lumenShard','nightCore'],salvage:{
    2:{veilDust:8},3:{veilDust:18,lumenShard:3},4:{veilDust:35,lumenShard:6,nightCore:2}
  }}
  function add(id,label,level,inputs,xp,sale,icon,rarity,description){
    d.items[id]={name:label,rarity,sale,icon,description}
    d.actions[id]={name:(!inputs?'Gather ':book.materials.includes(id)?'Refine ':'Inscribe ')+label,label,skill:'enchanting',level,icon,
      durationMs:inputs?3200+level*80:2600,xp,copper:0,items:inputs?{}:{[id]:1},
      ...(inputs?{inputs,outputs:[id]}:{})}
  }
  add('veilDust','Veil Dust',1,null,14,2,'rune-dust',1,'Gather at the Veilwell or disenchant spare equipment.')
  add('lumenShard','Lumen Shard',5,{veilDust:6},100,11,'rune-shard',2,'Refine Veil Dust or disenchant Rare and Epic gear.')
  add('nightCore','Night Core',20,{lumenShard:4},460,42,'rune-core',3,'Fuse Lumen Shards or disenchant Epic gear.')
  // Each school has three permanent ranks. Higher ranks replace lower ones.
  for(const [key,name,slot,stat,values,levels] of [
    ['edge','Dawnstrike','weapon','primary',[1,3,5],[1,18,40]],
    ['guard','Stonehide','chest','armour',[10,24,45],[3,15,35]],
    ['eye','True Sight','head','precision',[1,2,3],[8,25,48]],
    ['star','Starfire','hands','criticalBonus',[4,8,14],[12,32,55]],
    ['ward','Stillwater','feet','guard',[1,2,4],[10,30,60]]
  ]){
    for(let i=0;i<3;i++){
      const id='sigil_'+key+(i+1),lv=levels[i]
      const inputs=lv<5?{veilDust:4+lv}:lv<20?{veilDust:4,lumenShard:2}:
        lv<35?{lumenShard:3,nightCore:1}:{nightCore:2+i,lumenShard:4}
      const label=name+' '+['I','II','III'][i]
      book.runes[id]={slot,stat,amount:values[i],rank:i+1}
      add(id,label,lv,inputs,lv<5?85:lv<20?285:lv<35?820:2100,lv<5?9:lv<20?30:lv<35?70:195,
        'rune-'+key,2+i,'Bind to the '+slot+' slot in Enchanting. Stays with the hero through gear changes.')
    }
  }
}

// The forge and the Veilwell compete for spare drops.
{
  const d=globalThis.IthraData
  d.items.forgeScale={name:'Forge Scale',icon:'bar-6',rarity:2,sale:1,
    description:'Salvage spare Uncommon, Rare or Epic gear in Inventory. Used to temper and reforge equipment.'}
  d.temper={
    limit:10,yields:{2:2,3:5,4:12},
    metals:['copper','copper','tin','iron','silver','gold','mithril','truesilver','thorium','darksteel'],
    finishes:{
      keen:{name:'Keen',stat:'precision',amount:0.005,label:'+0.5% critical chance'},
      fierce:{name:'Fierce',stat:'criticalBonus',amount:0.02,label:'+2% critical damage'},
      sturdy:{name:'Sturdy',stat:'armour',amount:8,label:'+8 Armour'}
    }
  }
}
