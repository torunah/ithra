import { itemLevel,gradePlan } from '../systems/quality.js'
import { setPieces } from '../systems/armory.js'
import { gearLock,lootChance,currentOpponent,attributes,fightStats } from '../core/formulas.js'
import { icon,modal } from './common.js'

const effectNames={penetration:'armour penetration',block:'block chance',siphon:'of actual damage restored as HP',precision:'critical chance',criticalBonus:'critical damage',guard:'damage reduction',recovery:'max HP restored on victory'}
function describeBonus(d,stats){
  return Object.entries(stats).map(([k,n])=>'+'+n+(effectNames[k]?'% '+effectNames[k]:' '+d.attributes[k])).join(' · ')
}
// The compact detail pane and keyboard/mouse tooltip share the same item facts.
export function gearFacts(d,item,hero){
  const {weapon,ward,effect,proc}=item
  const role=item.weaponRole||item.role
  const bonus=d.armourTypes?.[item.armourType]
  const meta=['Item level '+itemLevel(item),item.weaponType||item.armourType,
    item.requiredCombat?'Combat '+item.requiredCombat:'',role?d.classes[role].name+' only':''].filter(Boolean)
  const stats=[],traits=[]
  if(weapon)stats.push(['Damage',weapon.min+'–'+weapon.max],['Attack time',(weapon.swing/1000).toFixed(1)+'s'])
  for(const [key,n] of Object.entries(item.stats||{}))stats.push([d.attributes[key],(n>0?'+':'')+n])
  if(ward)stats.push([ward.element+' resistance','+'+ward.percent+'%'])
  if(bonus){
    const inactive=bonus.role&&hero!==undefined&&bonus.role!==hero
    traits.push([(bonus.role?d.classes[bonus.role].name:'Armour')+' bonus',
      '+'+bonus.amount+' '+d.attributes[bonus.stat]+(inactive?' (inactive)':''),inactive])
  }
  if(effect)traits.push([effect[0],describeBonus(d,{[effect[1]]:effect[2]})])
  if(proc)traits.push([proc.name,proc.chance+'% on hit for '+proc.power+'% extra weapon damage'])
  if(item.set)traits.push(['Set',item.set])
  return {meta,stats,traits}
}
export function equipmentNote(d,item){
  if(!item.slot)return ''
  const {meta,traits}=gearFacts(d,item)
  return [...meta,item.ward?item.ward.element+' resistance +'+item.ward.percent+'%':'',
    ...traits.map(([label,value])=>label+' · '+value)].filter(Boolean).join(' · ')
}
export function gearSheet(s,d,item){
  const {meta,stats,traits}=gearFacts(d,item,s.role)
  const section=(title,rows)=>rows.length?`<section class="gearFacts"><h4>${title}</h4><dl>${rows.map(([key,value,inactive])=>
    `<div${inactive?' class="inactiveTrait"':''}><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl></section>`:''
  return '<div class="gearMeta">'+meta.map(label=>'<span>'+label+'</span>').join('')+'</div>'+
    section('Base stats',stats)+section('Effects & bonuses',traits)
}
export function armoryStatsView(s,d,equipped=s.equipped){
  const gear=attributes(equipped,d,s)
  const enemy=currentOpponent(s,d)
  const stats=fightStats(enemy,s.xp.adventuring,gear)
  return {gear,stats,ehp:stats.effectiveHealth,enemy:enemy.level}
}
export function compareView(s,d,slot,id){
  const item=d.items[id]
  const lock=gearLock(s,d,id)
  if(lock&&(item.weaponRole||item.role)&&(item.weaponRole||item.role)!==s.role)return '<small class="minus">'+lock+'</small>'
  const candidate={...s.equipped,[slot]:id}
  const previewGrades=gradePlan(s,candidate,false,slot).worn
  const old=armoryStatsView(s,d),next=armoryStatsView({...s,previewGrades},d,candidate)
  const changes=[]
  for(const set of Object.values(d.gearSets)){
    const before=setPieces(set,s.equipped),after=setPieces(set,{...s.equipped,[slot]:id})
    for(const [n,bonus] of [[2,set.two],[3,set.three],[4,set.four],[6,set.six]]){
      if(!bonus||(before>=n)===(after>=n))continue
      changes.push(`<small class="${after>=n?'plus':'minus'}">${after>=n?'Gain':'Lose'} ${set.name} (${n}) · ${describeBonus(d,bonus)}</small>`)
    }
  }
  const diff=(n,label,precision=0)=>{
    const value=Number(n.toFixed(precision))
    return value?`<span class="${value>0?'plus':'minus'}">${value>0?'+':''}${value} ${label}</span>`:''
  }
  return [lock?'<small class="minus">'+lock+' · Preview</small>':'',...Object.entries(d.attributes).map(([key,label])=>diff(next.gear[key]-old.gear[key],label)),
    diff(next.stats.ward-old.stats.ward,'% resistance vs current special'),
    diff(next.stats.dps-old.stats.dps,'est. DPS',2),diff(next.ehp-old.ehp,'effective HP'),
    diff(100*((next.gear.recovery||0)-(old.gear.recovery||0)),'% victory heal',1),diff(100*(next.stats.siphon-old.stats.siphon),'% life steal',1),...changes].filter(Boolean).join(' ')||'<small>No stat change</small>'
}
export function setView(s,d,set){
  const count=setPieces(set,s.equipped)
  return `<section class="setInfo"><b>${set.name} · ${count}/${set.ids.length}</b>
    <div class="setIcons">${set.ids.map(id=>`<span title="${d.items[id].name}" class="${Object.values(s.equipped).includes(id)?'wornPiece':''}">${icon(d.items[id].icon,28)}</span>`).join('')}</div>
    <small class="${count>=2?'plus':''}">2 pieces · ${describeBonus(d,set.two)}</small>
    ${set.three?`<small class="${count>=3?'plus':''}">3 pieces · ${describeBonus(d,set.three)}</small>`:''}
    <small class="${count>=4?'plus':''}">4 pieces · ${describeBonus(d,set.four)}</small>
    ${set.six?`<small class="${count>=6?'plus':''}">6 pieces · ${describeBonus(d,set.six)}</small>
      <small class="${count>=6&&s.job===set.resonance.job?'plus':''}">6 + ${d.classes[set.role].jobs[set.resonance.job].name} · ${d.classes[set.role].jobs[set.resonance.job].ability} +${set.resonance.damage}% weapon damage</small>`:''}</section>`
}
export function gearBook(s,d,sets=false){
  const hunts=Object.entries(d.items).filter(([,item])=>item.hunt&&item.role===s.role)
    .map(([id,item])=>{
      const a=d.actions[item.hunt],lock=gearLock(s,d,id)
      return `<button class="codexRow tier${item.rarity}" data-loot="${item.hunt}" data-codex="yes">
        ${icon(item.icon,40)}<span><b>${item.name}</b><small>${a.foe.name} · ${d.zones[a.zone].name}</small>
        <small class="${lock?'minus':'plus'}">${lock||'Combat '+item.requiredCombat}${s.found[id]?' · Collected':''}</small></span>
        <small>${lootChance(a.foe.loot[id])} ›</small></button>`
    }).join('')
  const guide=hunts?`<details class="weaponGuide"><summary>${d.classes[s.role].name} weapon hunts</summary>${hunts}</details>`:''
  const encounters=Object.entries(d.actions).filter(([,a])=>a.foe?.boss)
    .sort(([,a],[,b])=>a.foe.level-b.foe.level)
  const rows=encounters.map(([id,a])=>`<button class="codexRow" data-loot="${id}" data-codex="yes">
    ${icon(a.foe.art+'.png',46)}<span><b>${a.foe.name}</b><small>${a.rooms?a.name:d.zones[a.zone].name} · Lv. ${a.foe.level}</small></span>
    <small>${s.counts[id]} ${a.rooms?'clears':'kills'} ›</small></button>`).join('')
  const setsList=Object.values(d.gearSets).map(set=>'<article>'+setView(s,d,set)+set.ids.map(id=>{
    const a=Object.values(d.actions).find(x=>x.foe?.loot[id])
    return `<div class="between setSource"><span>${d.items[id].name}</span><small>${d.items[id].markSource||!a?d.items[id].description:a.rooms?a.name:a.foe.name}</small></div>`
  }).join('')+'</article>').join('')
  modal('Armory',`<div class="switch bookTabs"><button data-book="bosses" aria-pressed="${!sets}">Loot guide</button><button data-book="sets" aria-pressed="${sets}">Gear sets</button></div>
    <p>${sets?'Each unique piece counts once. Duplicate rings and trinkets keep their stats but repeat no named effect.':'Select a boss for drop rates and equipment effects. Compare gear against your current loadout.'}</p>
    <div class="armoryRows">${sets?setsList:guide+rows}</div>`)
}
