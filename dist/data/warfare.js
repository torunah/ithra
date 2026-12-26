// Heroic enemies can bypass some armour. Their existing health and attack
// clocks stay untouched, so a saved fight can resume at the same HP and phase.
{
  const d=globalThis.IthraData
  for(const a of Object.values(d.dungeons))if(a.heroic){
    for(const f of a.rooms){
      f.heroic=true
      f.intensity=1+.7*(f.level/60)**2
    }
  }
  if(d.dungeons.court){
    d.dungeons.court.guidance={normal:[340,155,'meal_sail'],hero:[510,290,'meal_stars']}
    // The full regalia augments the equipped specialization without granting
    // abilities to a hero who has not trained them. All prices use Court marks.
    const slots=[
      ['head','Crown',46],['chest','Coat',68],['hands','Grips',35],
      ['feet','Boots',32],['legs','Greaves',52],['shoulders','Mantle',40]
    ]
    for(const [role,title,type,stat,single,pack] of [
      ['vanguard','Ashen Warlord','Plate','strength','duelist','reaver'],
      ['ranger','Kestrel','Leather','agility','marksman','volley'],
      ['arcanist','Emberglass','Cloth','intelligence','pyre','storm']
    ]){
      const guard=d.gearSets['court_'+role]
      const assault=d.gearSets['sunrise_'+role]={
        name:title,role,ids:[],two:{[stat]:12},four:{penetration:15,precision:5}
      }
      guard.six={guard:5,block:6}
      guard.resonance={job:pack,damage:25}
      assault.six={criticalBonus:25}
      assault.resonance={job:single,damage:45}
      for(const set of [guard,assault]){
        const offensive=set===assault
        for(const [slot,label,armour] of slots.slice(set.ids.length)){
          const id=(offensive?'sunrise_':'court_')+role+'_'+slot
          const cost=offensive?24:20
          const stats={
            [stat]:offensive?17:14,stamina:offensive?7:10,
            armour:armour+(type==='Plate'?18:type==='Leather'?8:0)-(offensive?12:0)
          }
          if(role==='arcanist')stats.spellPower=offensive?14:12
          d.items[id]={name:set.name+' '+label,role,slot,armourType:type,requiredCombat:60,rarity:4,
            icon:'gear-'+id,stats,set:set.name,markSource:'court',cost,
            description:'Sunless Court quartermaster · '+cost+' marks',
            ward:offensive?undefined:{element:slot==='legs'?'Arcane':'Fire',percent:15}}
          set.ids.push(id)
        }
      }
    }
  }
}
