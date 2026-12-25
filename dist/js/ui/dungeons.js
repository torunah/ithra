import { riskLabel } from './survival.js'
import { setView,compareView } from './armory.js'
import { dungeonMarks,missingClear,combatGain, level } from '../core/formulas.js'
import { modal,icon,coins,fmt } from './common.js'

export function moveInfo(f){
  const m=f.move
  if(!m)return ''
  return m.name+' · '+m.element+' · '+m.power+'% every '+m.every+' swings'+
    (m.mode==='fury'?' · +35 points at half HP':m.mode==='drain'?' · heals 35% of damage dealt':'')
}
export function dungeonCards(s,data){
  return Object.entries(data.dungeons).map(([id,a])=>{
    const prior=missingClear(s,a)
    const story=a.story&&s.quests[a.story]!=='done'
    let next=story&&data.quests[a.story]
    while(next?.requires?.length===1&&s.quests[next.requires[0]]!=='done')next=data.quests[next.requires[0]]
    const locked=story||prior||level(s.xp[a.gate],false,a.gate)<a.required,active=s.active===id
    const gate=data.skills[a.gate].name+' '+a.required
    const label=story?'Finish '+data.quests[a.story].title:prior?'Clear '+data.dungeons[prior].name:locked?'Requires '+gate:active&&s.defeat?'Retry dungeon':active?(s.running?'Return to run':'Resume run'):'Enter dungeon'
    return `<article class="frame dungeonCard">
      <div class="dungeonBanner" style="background-image:linear-gradient(90deg,#14100eee,#14100e55),url(art/${a.art}.png)">
        <span>Dungeon · ${gate}</span><h2>${a.name}</h2>
        ${a.lore?`<p>${a.lore}</p>`:''}<small>${fmt(s.counts[id],false)} clears · Auto-repeat</small>
      </div>
      ${roomStrip(a,active?s.hunt.room:-1)}
      ${next?`<button class="wide" data-page="city" data-stall="${next.vendor}">The Drowned Bell · ${next.title} →</button>`:''}
      ${a.badges?`<details class="vaultRecord"><summary>Vault records · ${a.badges.filter(([,n])=>s.counts[id]>=n).length} / ${a.badges.length} achievements · Pell ${s.town.pets.includes(id)?'found':'1 in '+data.wildlife.habitats[id].odds}</summary>
        ${a.badges.map(([title,n])=>`<div class="recordLine"><span>${s.counts[id]>=n?'✓':'◇'} ${title}</span><b>${Math.min(n,s.counts[id])} / ${n}</b></div>`).join('')}
        <h4>Enemies defeated</h4>
        ${a.rooms.map((f,i)=>`<div class="recordLine"><span>${f.name}</span><b>${fmt(f.boss&&!f.mini?s.counts[id]:s.roomKills[id+'-'+i]||0,false)}</b></div>`).join('')}
        <p>${Object.keys(a.foe.loot).filter(k=>s.found[k]).length} / ${Object.keys(a.foe.loot).length} chest items collected · ${s.spentMarks[id]||0} marks spent</p></details>`:''}
      ${a.rooms.some(f=>f.move)?`<details class="vaultRecord"><summary>Enemy abilities · ${[...new Set(a.rooms.filter(f=>f.move).map(f=>f.move.element))].join(' · ')}</summary>
        <p>These replace a normal attack. Matching resistances reduce the entire special by up to 50%.</p>
        ${a.rooms.filter(f=>f.move).map(f=>`<p><b>${f.name}</b> · ${moveInfo(f)}</p>`).join('')}</details>`:''}
      <div class="dungeonPay">+${combatGain(a,s.xp[a.skill])} ${data.skills[a.skill].name} XP ${coins(a.copper)} <span>1 item + 1 mark per clear</span>${locked?'':'1 min without food · '+riskLabel(s,data,a)}</div>
      <div class="dungeonActions"><button data-loot="${id}">${icon('bag')} Chest odds</button>
      <button data-quarter="${s.role||'vanguard'}">${icon('seal')} Quartermaster · ${fmt(dungeonMarks(s,id),false)} marks</button>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''}>${locked?icon('lock',15):icon('play',15)}${label}</button></div>
    </article>`
  }).join('')
}
export function roomStrip(a,current){
  return `<div class="roomStrip">${a.rooms.map((f,i)=>`<div class="${current===i?'currentRoom':''}" title="${f.name} · ${f.health} HP" ${current===i?'aria-current="step"':''}>
    <img class="pixel" alt="" src="art/${f.art}.png"><span><small>${i<current?'Cleared':f.mini?'Miniboss':f.boss?'Boss':'Room '+(i+1)+' · ×3'}</small>${f.title}</span></div>`).join('')}</div>`
}

export function quartermaster(s,d,role,review){
  const set=d.gearSets[role]
  if(!set?.role)return
  const outfit=role===s.role?s.equipped:s.loadouts[role]||{}
  const tabs=Object.entries(d.classes).map(([key,c])=>
    `<button data-quarter="${key}" aria-pressed="${key===role}">${c.name}</button>`).join('')
  const sets=Object.values(d.gearSets).filter(v=>v.role===role&&v.ids.every(k=>d.items[k].markSource))
  const rows=sets.flatMap(v=>v.ids).filter(id=>!review||id===review).map(id=>{
    const item=d.items[id],key=item.markSource,marks=dungeonMarks(s,key)
    const owned=Object.values(outfit).includes(id)?'Equipped':s.items[id]?'In bag':s.overflow[id]?'In overflow':''
    const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+d.attributes[stat]).join(' · ')
    const detail=role===s.role?compareView(s,d,item.slot,id):''
    return `<section class="markPiece tier${item.rarity}">
      <div>${icon(item.icon,42)}<div><b>${item.name}</b>
      <small>${item.armourType} · Combat ${item.requiredCombat} ${owned?' · '+owned:''}</small>
      <small>${stats}</small><div class="diff">${detail}</div></div></div>
      <div><div><small>${d.dungeons[key].name} · ${fmt(marks,false)} / ${item.cost} marks</small>
      <progress value="${Math.min(marks,item.cost)}" max="${item.cost}" aria-label="${item.name} marks"></progress></div>
      <button class="primary" ${marks<item.cost?'disabled':''} data-${review?'redeem':'inspect-mark'}="${id}">${review?'Spend '+item.cost:marks<item.cost?(item.cost-marks)+' to go':'Review'}</button></div>
    </section>`
  }).join('')
  modal('Dungeon quartermaster',`<div class="switch bookTabs">${tabs}</div>
    <p>${review?'Spend marks for one copy? It goes to your shared bag or overflow.':'Earn one mark per clear, including previous and offline runs. Marks are shared across heroes and specific to each dungeon.'}</p>
    ${sets.map(v=>setView({...s,equipped:outfit},d,v)).join('')}${rows}
    ${review?'<button class="wide" data-quarter="'+role+'">Cancel</button>':''}`)
}
