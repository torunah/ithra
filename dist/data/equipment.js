// Finalize gear after all drop tables and recipes have registered.
{
  const d=globalThis.IthraData
  d.armourTypes={
    Cloth:{role:'arcanist',stat:'intelligence',amount:1},
    Leather:{role:'ranger',stat:'agility',amount:1},
    Plate:{role:'vanguard',stat:'strength',amount:1},
    Mail:{stat:'armour',amount:5}
  }
  // Hunting grounds, regional name, weapon family, base damage, primary stat.
  const caches=[
    ['bear','Honeythorn',0,6,2],['drake','Redscale',1,6,2],
    ['kobold','Candlewick',1,9,3],['shaman','Stormcall',0,12,5],
    ['witch','Bogglass',1,14,6],['spellblade','Duskpetal',0,17,8],
    ['lich','Gravefrost',1,20,10]
  ]
  for(const [key,prefix,family,n,power] of caches){
    const foe=d.actions[key].foe
    for(const [role,types,slot,stat,swing] of [
      ['vanguard',['Sword','Axe'],'main','strength',1800],
      ['ranger',['Bow','Crossbow'],'ranged','agility',1600],
      ['arcanist',['Wand','Staff'],'main','intelligence',2000]
    ]){
      const type=types[family],id=key+type
      const stats={[stat]:power}
      if(role==='arcanist')stats.spellPower=power
      const min=n+(swing-1600)/200
      d.items[id]={name:prefix+' '+type,slot,role,weaponType:type,hunt:key,stats,rarity:3,
        icon:'gear-'+type,weapon:{min,max:min+4+Math.floor(n/5),swing:swing+family*100}}
      foe.loot[id]=3000
    }
  }
  const levels={chaincoat:5,highbow:5,signet:5}
  for(const a of Object.values(d.actions)){
    if(a.foe)for(const id of Object.keys(a.foe.loot))
      levels[id]=Math.min(levels[id]??99,a.foe.level)
    if(a.skill==='smithing')for(const id of a.outputs)levels[id]=a.level
  }
  for(const [id,item] of Object.entries(d.items)){
    if(!item.slot)continue
    item.requiredCombat??=levels[id]??1
    if(item.weapon){
      item.weaponRole=item.role||(item.slot==='ranged'?'ranger':'vanguard')
      item.weaponType??=item.role==='arcanist'?'Staff':item.slot==='ranged'?'Bow':
        /axe|hatchet|splitter/i.test(id+item.name)?'Axe':/dagger|dirk|knife/i.test(id+item.name)?'Dagger':
        id==='knellHammer'?'Hammer':id==='barbed'?'Spear':'Sword'
    }
    if(['head','chest','hands','feet','legs','shoulders'].includes(item.slot)){
      item.armourType??=/hood|silk|cowl|reedwoven|mask|runed|moon|twilight|crown of|mantle of thunder/i.test(item.name)?'Cloth':
        /mail|chain|hauberk|scale|riveted|spauld/i.test(item.name)?'Mail':
        /helm|greaves|sabatons|plate|pauldrons|iron|brass|visor|gauntlets|heartguard/i.test(item.name)?'Plate':'Leather'
    }
  }
}
