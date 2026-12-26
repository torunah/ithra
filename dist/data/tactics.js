// Special attacks replace a swing. Cadence counts misses and resets per encounter.
{
  const d=globalThis.IthraData
  const enemies={
    ...d.monsters,
    ...Object.fromEntries(Object.entries(d.dungeons).map(([id,a])=>[id,a.foe])),
    ...Object.fromEntries(d.dungeons.bellvault.rooms.map(f=>[f.art,f]))
  }
  for(const [id,name,element,every,power,mode] of [
    ['rimefang','White Fang','Frost',4,120],['brasshide','Burning Tusk','Fire',4,120],
    ['redjack','Poison Edge','Nature',4,125],['grask','Forge Rush','Fire',4,130,'fury'],
    ['rootmaw','Sap Draw','Nature',4,125,'drain'],['seluneir','Moonburst','Arcane',3,145],
    ['varrok','Furnace Heart','Fire',3,150,'fury'],
    ['deepDiver','Cold Current','Frost',3,135],['oarEater','Undertow','Frost',3,145,'drain'],
    ['hailWing','Static Dive','Nature',3,135],['skyBinder','Sky Rend','Nature',3,150,'fury'],
    ['vowKnight','Sever Oath','Shadow',3,140],['bellShade','Black Refrain','Shadow',3,150,'drain'],
    ['hollowdeep','Molten Blow','Fire',4,125],['belfry','Hollow Toll','Shadow',4,135,'drain'],
    ['moonfall','Lens Flare','Arcane',3,145,'fury'],
    ['wickGuard','Hot Wax','Fire',4,120],['keyMatron','Lockbreaker','Frost',3,145,'fury'],
    ['choirBat','Discord','Shadow',4,120],['sluiceBug','Steam Jet','Fire',4,125],
    ['unmaker','Reforge','Fire',3,145,'drain'],['othren','Thirteenth Toll','Shadow',3,160,'fury']
  ])enemies[id].move={name,element,every,power,mode}
  // A resistance applies once per unique piece, including paired accessories.
  for(const [element,ids] of Object.entries({
    Frost:['rimecloak','icefang','outfit_shoal','ring_shoal','relic_shoal','shoalCrown'],
    Nature:['rootplate','seedheart','outfit_crag','ring_crag','relic_crag','cragCrown'],
    Shadow:['vesperRing','choirCloak','outfit_nave','ring_nave','relic_nave','naveCrown','vaultChime'],
    Arcane:['starveil','lunarband','lensShard','orbitBand'],
    Fire:['kingmail','ashcrown','pyreguard',...d.gearSets.depths.ids,...['ranger','arcanist','vanguard'].map(k=>'vault_'+k+'_hands')]
  }))for(const id of ids)d.items[id].ward={element,percent:12}
}

// Fixed encounter budgets, independent of the player's level and equipment.
// Retain old health for v35 saves with partially defeated packs.
{
  const d=globalThis.IthraData
  const rooms={
    hollowdeep:[70,100,300],
    belfry:[170,195,225,980],
    moonfall:[300,345,420,2300],
    bellvault:[670,2000,720,790,2200,5250]
  }
  function tune(f,health,damage){
    f.oldHealth=f.health
    f.health=health
    f.min=Math.round(f.min*damage)
    f.max=Math.round(f.max*damage)
  }
  for(const [id,a] of Object.entries(d.actions)){
    if(a.rooms){
      a.rooms.forEach((f,i)=>tune(f,rooms[id][i],id==='bellvault'?(f.boss?1.32:1.15):1))
    }else if(a.foe){
      const f=a.foe
      const tier=Math.min(1,Math.max(0,(f.level-1)/39))
      const weight=f.boss?3.7:f.elite?2.45:f.rare?2.1:1.75
      tune(f,Math.round(f.health*(1+weight*tier)),1+tier*(f.boss ? .23 : f.elite||f.rare ? .15 : .06))
    }
  }
}

// Suggested armour, sustained DPS and meal for the four dungeon tiers.
for(const [id,normal,hero] of [
  ['hollowdeep',[35,14,'meal_troutPlate'],[65,23,'meal_carpRoll']],
  ['belfry',[85,30,'meal_pikeChowder'],[125,45,'meal_char']],
  ['moonfall',[150,55,'meal_storm'],[200,75,'meal_ruby']],
  ['bellvault',[225,80,'meal_smoke'],[280,100,'meal_frost']]
])globalThis.IthraData.dungeons[id].guidance={normal,hero}
