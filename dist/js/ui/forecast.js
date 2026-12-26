import { attributes,fightStats } from '../core/formulas.js'
import { forecast } from '../systems/forecast.js'
import { modal,fmt,icon } from './common.js'

export function showForecast(s,d,id){
  const runs=forecast(s,d,id),a=d.actions[id]
  if(!runs)return modal('Combat forecast','<p>Choose a class and unlock this encounter first.</p>')
  const mean=fn=>fmt(Math.round(runs.reduce((n,r)=>n+fn(r),0)/runs.length),false)
  const supplies=[...new Set(runs.flatMap(r=>Object.keys(r.used)))]
  const row=(name,value)=>`<div class="recordLine"><span>${name}</span><b>${value}</b></div>`
  const survived=runs.filter(r=>!r.lost).length
  const stats=fightStats(a.foe,s.xp.adventuring,attributes(s.equipped,d,s))
  const pct=n=>(100*n).toFixed(1)+'%'
  modal('Combat forecast',`<h3>${a.rooms?a.name:a.foe.name} · ${d.classes[s.role].name}</h3>
    <p>One hour · Three trials from current health, gear and supplies. Stops at defeat${a.foe.rare?' or after one sighting':''}. Queue ignored.</p>
    <section class="vaultRecord">
    ${row('Survived',survived+' / 3')}
    ${row(a.rooms?'Average clears':'Average kills',mean(r=>r.count))}
    ${row('Damage dealt / sec',mean(r=>r.dealt/Math.max(1,r.seconds)))}
    ${row('Damage taken / sec',mean(r=>r.taken/Math.max(1,r.seconds)))}
    ${row('Average Combat XP',mean(r=>r.xp))}
    ${supplies.map(k=>row(icon(d.items[k].icon,21)+' '+d.items[k].name,mean(r=>r.used[k]||0)+' used on average')).join('')||'<p>No supplies used</p>'}
    </section>
    ${runs.map((r,i)=>row('Trial '+(i+1)+' · '+r.count+(a.rooms?' clears':' kills'),r.lost?'Defeat · '+r.seconds+'s'+(a.rooms?' · Room '+(r.room+1):''):'Survived')).join('')}
    <details class="warSet"><summary>Matchup · ${a.foe.name}</summary>
      ${row('Accuracy / critical chance',pct(stats.accuracy)+' / '+pct(stats.crit))}
      ${row('Armour penetration',pct(stats.penetration))}
      ${row('Enemy damage reduction',pct(stats.enemyGuard))}
      ${row('Dodge / parry / block',pct(stats.dodge)+' / '+pct(stats.parry)+' / '+pct(stats.block))}
      ${row('Your damage reduction',pct(stats.reduction))}
      ${a.foe.move?row(a.foe.move.element+' resistance',stats.ward+'%'):''}
      <p>Damage rates include overkill limits and recovery time. Armour penetration scales with Strength, Agility or Spell Power according to class, with diminishing returns.</p>
    </details>
    <p>Estimates only. The forecast consumes nothing and leaves your activity running.</p>
    <button class="wide" data-command="meals">Choose food</button>`)
}
