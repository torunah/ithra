import { riskLabel } from './survival.js'
import { combatGain, level } from '../core/formulas.js'
import { icon,coins,fmt } from './common.js'

export function dungeonCards(s,data){
  return Object.entries(data.dungeons).map(([id,a])=>{
    const locked=level(s.xp[a.gate],false,a.gate)<a.required,active=s.active===id
    const gate=data.skills[a.gate].name+' '+a.required
    const label=locked?'Requires '+gate:active&&s.defeat?'Retry dungeon':active?(s.running?'Return to run':'Resume run'):'Enter dungeon'
    return `<article class="frame dungeonCard">
      <div class="dungeonBanner" style="background-image:linear-gradient(90deg,#14100eee,#14100e55),url(art/${a.art}.png)">
        <span>Dungeon · ${gate}</span><h2>${a.name}</h2>
        ${a.lore?`<p>${a.lore}</p>`:''}<small>${fmt(s.counts[id],false)} clears · Auto-repeat</small>
      </div>
      ${roomStrip(a,active?s.hunt.room:-1)}
      <div class="dungeonPay">+${combatGain(a,s.xp[a.skill])} ${data.skills[a.skill].name} XP ${coins(a.copper)} <span>1 gear drop per clear</span>${locked?'':'1 min without food · '+riskLabel(s,data,a)}</div>
      <div class="dungeonActions"><button data-loot="${id}">${icon('bag')} Chest odds</button>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''}>${locked?icon('lock',15):icon('play',15)}${label}</button></div>
    </article>`
  }).join('')
}
export function roomStrip(a,current){
  return `<div class="roomStrip">${a.rooms.map((f,i)=>`<div class="${current===i?'currentRoom':''}" title="${f.name} · ${f.health} HP" ${current===i?'aria-current="step"':''}>
    <img class="pixel" alt="" src="art/${f.art}.png"><span><small>${i<current?'Cleared':f.boss?'Boss':'Room '+(i+1)+' · ×3'}</small>${f.title}</span></div>`).join('')}</div>`
}
