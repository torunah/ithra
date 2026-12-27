import {combatPhase} from '../core/formulas.js'
import {icon,fmt,coins} from './common.js'
import {heroPortrait} from './heroArt.js'
import {raidBoss,raidTeam,raidGate,raidCommand} from '../systems/raids.js'

// Drawn by tools/creature-art.py.
export function raidPortrait(key){
  return '<img class="raidArt" alt="" src="art/raid-'+key+'.png">'
}
function raidMeter(value,max){
  return '<div class="rd-track"><i style="width:'+Math.min(100,Math.max(0,value*100/max))+'%"></i></div>'
}
function raidCard(s,d,h,party){
  const r=s.raids,c=d.classes[h.role],t=d.raidTactics[h.role],alt=r.tactics[h.i]
  const name=h.job?.name||c.name,hp=h.stats?.health||0,left=Math.max(0,hp-(h.unit?.wounds||0))
  return '<article class="rd-hero"><div class="rd-row"><span class="rd-look" aria-hidden="true">'+heroPortrait(d,h.role,h.role===s.role?s.equipped:s.loadouts?.[h.role])+'</span><div><small>'+
    (party?t.role:'Solo')+' · '+c.name+'</small><b>'+name+(h.rank?' · '+h.rank:'')+'</b></div></div>'+
    (h.stats?`<small>${h.weapon} · ${h.slots} worn</small>
    <div class="rd-numbers"><span>${left} / ${hp} HP</span><strong>~${Math.round(h.stats.dps*h.power)} DPS</strong></div>
    ${raidMeter(left,hp)}
    <div class="rd-numbers"><small>Dealt ${fmt(h.unit.damage)}</small><small>Taken ${fmt(h.unit.taken)}</small><small>Healed ${fmt(h.unit.healed)}</small></div>`:'')+
    (h.issue?'<small class="rd-issue">'+h.issue+'</small>':'')+
    (party?`<button data-raid="stance" data-value="${h.role}" ${r.active?'disabled':''} aria-label="Change ${c.name} tactic, currently ${alt?t.alt:t.power}">${alt?t.alt:t.power} ⇄</button>
    <small>${alt?t.other:t.text}</small>`:'')+'</article>'
}
export function raidsPage(s,d){
  const r=s.raids,a=d.raids[r.focus],f=raidBoss(r,d),team=raidTeam(s,d),issue=raidGate(s,d,team)
  const dps=team.reduce((v,h)=>v+(h.stats?.dps||0)*(h.power||1),0)
  const done=r.result==='win'&&!r.active
  const lost=r.result==='loss'
  const state=r.active?'In battle':lost?(r.elapsed>=f.limit*1000?'Time expired':'Party defeated'):done?'Victory':r.result==='interrupted'?'Withdrawn':'Prepare'
  const bonus=f.surge?2:1,prize=d.items[a.prize],phase=combatPhase(f,r.wounds)
  return `<div class="rd">
    <div class="rd-tabs">${Object.entries(d.raids).map(([id,e])=>`<button data-raid="select" data-value="${id}" aria-pressed="${id===r.focus}" ${r.active?'disabled':''}>
      ${raidPortrait(e.bosses.at(-1).art)}<span><small>${e.party?'Raid':'World event'} · ${e.level}</small>${e.name}</span></button>`).join('')}</div>
    <div class="rd-board">
    <section class="frame rd-fight" data-region="${r.focus}" style="--raid-scene:url(art/${d.zones[a.zone].art}.png)">
      <div class="rd-numbers"><small>${d.zones[a.zone].name} · ${a.party?'Three heroes':'Solo'}</small><strong>${state}</strong></div>
      ${a.party?'<div class="rd-route">'+a.bosses.map((boss,n)=>`<span class="${done||r.stage>n?'won':r.stage===n?'current':''}">${raidPortrait(boss.art)}<span>${boss.name}<small>${boss.move.element} · ${boss.limit}s</small></span></span>`).join('')+'</div>':''}
      <div class="rd-boss">${raidPortrait(f.art)}<div>
      <small>${a.party?'Boss '+(r.stage+1)+' / 3':f.surge?'Surge · Double rewards':done?'World event':'Surge in '+(4-r.wins[r.focus]%5)+' wins'}</small>
      <h2>${f.name}</h2><small>${f.move.name} · ${f.move.element} every ${f.move.every} attacks</small></div></div>
      <div class="rd-numbers"><b>${fmt(Math.max(0,f.health-r.wounds),false)} / ${fmt(f.health,false)} HP</b><span>${Math.ceil(f.limit-r.elapsed/1000)}s left</span></div>
      ${raidMeter(f.health-r.wounds,f.health)}
      <div class="rd-numbers"><small>${r.active?phase.name+' · +'+Math.round(100*(phase.power-1))+'%':done||lost?'Time · '+r.lastSeconds+'s':'Enrage at 25% HP'}</small><small>${r.active?'Special in '+(f.move.every-r.hits%f.move.every)+' hits':a.lore}</small></div>
      <div class="rd-controls"><button class="primary" data-raid="${r.active?'stop':'start'}" ${!r.active&&issue?'disabled':''}>${r.active?'Withdraw':a.party?'Enter raid':'Hunt boss'}</button>
      <button data-raid="repeat" aria-pressed="${r.repeat}">Repeat · ${r.repeat?'On':'Off'}</button></div>
      <small class="${issue?'rd-issue':''}">${issue||(r.active?'Withdraw ends the current run. All earned loot is kept.':'Starting pauses your current activity. Defeat stops repeat.')}</small>
    </section>
    <section class="frame rd-prize"><h2>Victory spoils</h2>
      <div class="rd-row">${icon(prize.icon,40)}<div><b>${prize.name}</b><small>${a.chance*bonus}% · ${prize.slot} · ${prize.ward.percent}% ${prize.ward.element} ward</small></div></div>
      <div class="rd-row">${icon(d.items[a.stash].icon,36)}<div><b>${a.quantity*bonus} × ${d.items[a.stash].name}</b>${coins(a.copper*bonus)}</div></div>
      <div class="rd-numbers"><span>Lifetime wins</span><strong>${fmt(r.wins[r.focus])}</strong></div>
      <small>This outing · ${r.runs} wins · ${r.drops} gear drops</small>
      <small>${a.party?'Defeat all three bosses to earn loot.':'Every fifth victory requires a surge. +25% boss HP, +20% damage, double loot and gear odds.'}</small>
    </section></div>
    <section class="frame rd-party">
      <div class="rd-numbers"><h2>${a.party?'Raid team':'Active hero'}</h2><strong>~${Math.round(dps)} DPS · ${a.recommended} suggested</strong></div>
      <div class="rd-grid">${team.map(h=>raidCard(s,d,h,a.party)).join('')}</div>
      <small>${a.party?'Clear Normal Sunless Court and bring three specialized heroes at Combat 60 with weapons. A single fallen hero ends the attempt. Recover 35% HP between bosses. Change tactics below each hero before entering.':'Only the active hero fights. Bring a weapon and gear suited to this boss.'} Expedition health starts full. No food, flasks or regular HP are consumed.</small>
      <div class="rd-controls"><button data-page="classes">Hero roster</button><button data-page="equipment">Equipment</button>${a.party?'<button data-page="dungeons">Dungeons</button>':''}</div>
    </section>
  </div>`
}
export function raidsClick(button,s,d){
  return raidCommand(s,d,button.dataset.raid,button.dataset.value)
}
