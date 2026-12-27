import {combatPhase} from '../core/formulas.js'
import {icon,fmt,coins} from './common.js'
import {heroPortrait} from './heroArt.js'
import {raidBoss,raidTeam,raidGate,raidCommand} from '../systems/raids.js'

// Mirror the left half of each hand-placed boss portrait through the centre pixel.
const raidMasks={
  mask:['#593c53','#b05747','#f7a359','#fff1ad',
    '11......11','121....123','1221...133','1232111122','1233222233','.122233333','..12321111','..12214411','..12111411','..12221122','.121222333','.11.121212','....11.111'],
  oracle:['#333356','#805590','#d0a4ff','#fcebd8',
    '.........4','.....4..44','..1....111','..11..1233','..12112223','.112221111','..12211444','..12114111','..12111141','.122131111','.123122112','1233112223','111...1111'],
  sun:['#602f45','#c45129','#ffb229','#fffcc9',
    '.........3','....3...33','....33..34','.3...33344','..33331111','...3312222','..33123333','3333121112','4433121441','..33121114','..33312331','.33.331112','....3..323','.......3.4'],
  reed:['#233d49','#246d6a','#7fcb84','#ffdc7f',
    '..3.......','..13..3...','..13.13..3','3.13113.13','1312122112','.112223322','..12344412','.122211122','1222322221','1222233333','.111444444','..12211111','...121.122','...11...11'],
  crystal:['#283364','#4469af','#64e3ef','#fcfcff',
    '.........4','......3.34','...4.13.34','...3.13134','..13123233','..12333444','.112231111','..12311444','..12321111','.121323112','121.122233','11..121123','....11..12','.........1']
}
const raidPortraits={}
export function raidPortrait(key){
  if(raidPortraits[key])return raidPortraits[key]
  const pattern=raidMasks[key]
  let paths=['','','','']
  pattern.slice(4).forEach((row,y)=>[...row+row.slice(0,-1).split('').reverse().join('')].forEach((c,x)=>{
    if(c!=='.')paths[+c-1]+='M'+x+' '+y+'h1v1h-1Z'
  }))
  return raidPortraits[key]='<svg aria-hidden="true" viewBox="0 0 19 14" shape-rendering="crispEdges">'+paths.map((path,i)=>'<path fill="'+pattern[i]+'" d="'+path+'"/>').join('')+'</svg>'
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
