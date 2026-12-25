import { setPieces } from '../systems/armory.js'
import { gearLock,lootChance,currentOpponent,attributes,fightStats } from '../core/formulas.js'
import { icon,modal,el } from './common.js'

const effectNames={siphon:'of actual damage restored as HP',precision:'critical chance',criticalBonus:'critical damage',guard:'damage reduction',recovery:'max HP restored on victory'}
function describeBonus(d,stats){
  return Object.entries(stats).map(([k,n])=>'+'+n+(effectNames[k]?'% '+effectNames[k]:' '+d.attributes[k])).join(' · ')
}
export function equipmentNote(d,item){
  const effect=item.effect,p=item.proc
  const role=item.role||(item.weapon?(item.slot==='ranged'?'ranger':'vanguard'):null)
  const bonus=d.armourTypes?.[item.armourType]
  return [item.ward?item.ward.element+' resistance +'+item.ward.percent+'%':'',item.weaponType||item.armourType,role?d.classes[role].name+' only':'',
    item.requiredCombat?'Combat '+item.requiredCombat:'',
    bonus?(bonus.role?d.classes[bonus.role].name:'All heroes')+' +'+bonus.amount+' '+d.attributes[bonus.stat]:'',
    p?p.name+' · '+p.chance+'% on hit for '+p.power+'% extra weapon damage':'',
    effect?effect[0]+' · '+describeBonus(d,{[effect[1]]:effect[2]}):'',
    item.set].filter(Boolean).join(' · ')
}
export function armoryStatsView(s,d,equipped=s.equipped){
  const gear=attributes(equipped,d,s)
  const enemy=currentOpponent(s,d)
  const stats=fightStats(enemy,s.xp.adventuring,gear)
  return {gear,stats,ehp:Math.round(stats.health/(1-stats.reduction)),enemy:enemy.level}
}
export function compareView(s,d,slot,id){
  const item=d.items[id]
  const lock=gearLock(s,d,id)
  if(lock&&(item.weaponRole||item.role)&&(item.weaponRole||item.role)!==s.role)return '<small class="minus">'+lock+'</small>'
  const old=armoryStatsView(s,d),next=armoryStatsView(s,d,{...s.equipped,[slot]:id})
  const changes=[]
  for(const set of Object.values(d.gearSets)){
    const before=setPieces(set,s.equipped),after=setPieces(set,{...s.equipped,[slot]:id})
    for(const [n,bonus] of [[2,set.two],[3,set.three],[4,set.four]]){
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
  return `<section class="setInfo"><b>${set.name} · ${count}/4</b>
    <div class="setIcons">${set.ids.map(id=>`<span title="${d.items[id].name}" class="${Object.values(s.equipped).includes(id)?'wornPiece':''}">${icon(d.items[id].icon,28)}</span>`).join('')}</div>
    <small class="${count>=2?'plus':''}">2 pieces · ${describeBonus(d,set.two)}</small>
    ${set.three?`<small class="${count>=3?'plus':''}">3 pieces · ${describeBonus(d,set.three)}</small>`:''}
    <small class="${count>=4?'plus':''}">4 pieces · ${describeBonus(d,set.four)}</small></section>`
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
  const setsList=Object.values(d.gearSets).map(set=>setView(s,d,set)+set.ids.map(id=>{
    const a=Object.values(d.actions).find(x=>x.foe?.loot[id])
    return `<div class="between setSource"><span>${d.items[id].name}</span><small>${d.items[id].markSource||!a?d.items[id].description:a.rooms?a.name:a.foe.name}</small></div>`
  }).join('')).join('')
  modal('Armory',`<div class="switch bookTabs"><button data-book="bosses" aria-pressed="${!sets}">Loot guide</button><button data-book="sets" aria-pressed="${sets}">Gear sets</button></div>
    <p>${sets?'Each unique piece counts once. Duplicate rings and trinkets keep their stats but repeat no named effect.':'Select a boss for drop rates and equipment effects. Compare gear against your current loadout.'}</p>
    ${sets?setsList:guide+rows}`)
  el('dialog').scrollTop=0
}
