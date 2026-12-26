import { potionLabel } from './apothecary.js'
import { readyFood,foodHealing,balance,attributes } from '../core/formulas.js'
import { danger,isResting } from '../systems/combat.js'
import { el,icon } from './common.js'

const healingText=()=>`${balance.regen*100}% every 5s (max ${balance.regenCap}) · ${balance.victoryHeal*100}% on victory`
export function riskLabel(s,data,a){
  const label=danger(a,s.xp.adventuring,attributes(s.equipped,data,s),s.size)
  return `<span class="risk ${label}" title="One minute from full health without food or potions. A sample, not a guarantee.">${label}</span>`
}
export function defeatText(loss,data){
  const a=data.actions[loss.id],foe=a.rooms?.[loss.room]||a.foe
  return `Defeated by ${foe.name}${a.rooms?' in '+foe.title+'. Run failed. Retry from '+(a.siege?'wave':'room')+' 1':''}. Respawned at full health. Combat stopped. Food recovers in 4s of activity. All earned loot kept.`
}
export function recoveryPanel(s,data,a){
  return `<section class="supplies">
    <div class="between"><button data-command="meals" id="rationCount"></button><button data-command="provisions">Restock</button></div>
    <div class="foodButtons"><button id="eat" title="${data.items.ration.description}"></button>
    <button id="autoEat" title="Cycle automatic eating at 35%, 50%, 70% HP or Off"></button></div>
    <button class="wide" data-command="potions" id="potionSlot">Potions</button>
    <small id="fed">${healingText()}</small>
    <div class="between"><span>1 min · no supplies</span>${riskLabel(s,data,a)}</div>
  </section>`
}
export function refreshFood(s,active,health,data){
  const h=s.hunt
  const id=readyFood(s,data)
  el('rationCount').textContent=data.items[id].name+' ×'+s.items[id]+' ▾'
  el('potionSlot').textContent=potionLabel(s,data)+' ▾'
  el('eat').title=data.items[id].description
  el('fed').textContent=isResting(h)?'Resting to heal · '+Math.ceil(h.respawn/1000)+'s':s.fed?'Well Fed · +'+s.power+' damage · '+Math.ceil(s.fed/1000)+'s':healingText()
  el('eat').disabled=!active||!h.injury||!s.items[id]||!!h.foodClock
  el('eat').textContent=h.foodClock?'Eat · '+(h.foodClock/1000).toFixed(1)+'s':'Eat +'+foodHealing(s,data,health)+' HP'
  el('autoEat').textContent='Auto · '+(s.autoEat?s.autoEat+'%':'Off')
}
