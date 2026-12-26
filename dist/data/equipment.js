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
        icon:'gear-'+id,weapon:{min,max:min+4+Math.floor(n/5),swing:swing+family*100}}
      // New heroes outgrow the first zones quickly, so weapons there drop more often.
      foe.loot[id]=foe.level<10?12000:foe.level<20?6000:3000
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

// Regional sets span a vendor, a Trusted pattern, rare tracks and the regional boss.
{
  const d=globalThis.IthraData
  if(d.dungeons.bellvault){
    for(const [key,name,two,three,four,effect] of [
      ['shoal','Saltbound',{armour:25},{recovery:3},{guard:5},['Low Tide','recovery',2]],
      ['crag','Skyweave',{precision:3},{criticalBonus:12},{precision:5},['Tailwind','precision',3]],
      ['nave','Vesper Choir',{stamina:4},{siphon:3},{criticalBonus:18},['Refrain','siphon',2]]
    ]){
      const p=d.provinces[key],vendor='outfit_'+key
      const ids=[vendor,p.ringId,p.relicId,key+'Crown']
      d.gearSets[key]={name,ids,two,three,four}
      for(const id of ids)d.items[id].set=name
      d.items[vendor].effect=d.effects[vendor]=effect
    }
    for(const [id,name,chance,power] of [
      ['vault_vanguard','Split the Anvil',18,90],['vault_ranger','Twin Flight',30,50],['vault_arcanist','Echoing Verse',12,140]
    ])d.items[id].proc={name,chance,power}
    for(const [id,name,stat,n] of [
      ['vaultChime','Second Voice','siphon',4],['fallingStar','Gravity Well','guard',3],
      ['glassEye','Dead Centre','criticalBonus',12],['nightPrism','Refraction','spellPower',5]
    ])d.items[id].effect=d.effects[id]=[name,stat,n]
  }
}
