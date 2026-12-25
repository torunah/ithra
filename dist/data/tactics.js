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
