globalThis.IthraData.actions = {
  scout: {
    skill: 'wayfinding', name: 'Scout the trail', icon: 'trail',
    description: 'Map the old paths through the pines.',
    durationMs: 3000, xp: 12, copper: 4, items: {note: 1}
  },
  deliver: {
    skill: 'wayfinding', name: 'Deliver dispatches', icon: 'tower',
    description: 'Carry letters across the river to the watch.',
    durationMs: 8000, xp: 24, copper: 32, items: {seal: 1}
  }
}
for(const [zone,place] of Object.entries(globalThis.IthraData.zones)){
  for(const monster of place.hunts){
    const foe=globalThis.IthraData.monsters[monster]
    const id=foe.huntId||monster
    globalThis.IthraData.actions[id]={
      skill:'adventuring',zone,foe,name:foe.boss?'Fight '+foe.name:'Hunt '+foe.plural,
      xp:foe.xp,copper:foe.copper,items:foe.items
    }
  }
}
