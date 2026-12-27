import { riskLabel } from './survival.js'
import { setView,compareView } from './armory.js'
import { smallLook,tryOnView,setLook } from './tryOn.js'
import { itemLevel } from '../systems/quality.js'
import { siegeOpen,combatPhase,readyFood,balance,attributes,specialPower,fightStats,dungeonMarks,missingClear,combatGain,fortPerk,level } from '../core/formulas.js'
import { modal,icon,coins,fmt } from './common.js'

export function moveInfo(f){
  const m=f.move
  if(!m)return ''
  return m.name+' · '+m.element+' · '+m.power+'% every '+m.every+' swings'+
    (m.execute?' · +'+m.execute+' points at or below half player HP':'')+
    (m.mode==='fury'?' · +35 points below half boss HP':m.mode==='drain'?' · heals 35% of damage dealt':'')
}
let difficulty
export function currentDifficulty(){return difficulty}
export function selectDifficulty(mode){
  difficulty=mode==='heroic'?'heroic':'normal'
}
function readiness(s,d,a){
  const equipped=attributes(s.equipped,d,s)
  const stats=fightStats(a.foe,s.xp.adventuring,equipped)
  if(!a.guidance)return ''
  const [armour,dps,meal]=a.guidance[a.heroic?'hero':'normal']
  const gear=Object.values(s.equipped).filter(Boolean)
  const avg=Math.round(gear.reduce((n,id)=>n+itemLevel(d.items[id]),0)/Math.max(1,gear.length))
  const target=a.foe.level-5
  const power=specialPower(a.foe,{injury:stats.health,wounds:a.foe.health},stats)
  const phase=combatPhase(a.foe,a.foe.health)?.power||1
  const peak=Math.max(1,Math.round(2*phase*stats.enemyMax*power/100*(1-stats.reduction)))
  const stage=(name,current,goal)=>`<div><small>${name}</small><strong class="${current>=goal?'plus':''}">${current} / ${goal}</strong><progress value="${Math.min(current,goal)}" max="${goal}" aria-label="${name}"></progress></div>`
  return `<div class="runCheck">
    <div class="warChecks">${stage('Armour',equipped.armour,armour)}${stage('DPS vs boss',Math.round(stats.dps),dps)}${stage('Avg. item level',avg,target)}</div>
    <span>Combat <b>${level(s.xp.adventuring,false,'adventuring')} / ${a.foe.level}</b></span>

    <span>${a.foe.move.element} resist <b>${stats.ward}% / 50%</b></span>
    <small>Suggested meal · ${d.items[meal].name} (+${d.items[meal].heal} HP). Boss bypasses ${Math.round(stats.bypass*100)}% armour.</small>
    <small>Frenzy at 50% HP (+15% damage) · Enrage at 25% (+35% instead).</small>
    <small>${moveInfo(a.foe)}</small>
    <small>Peak enraged crit before potions · ${peak} damage (${Math.ceil(100*peak/stats.health)}% HP). Bring food and set auto-eat to 70%.</small>
  </div>`
}
export function dungeonCards(s,data){
  const heroic=difficulty?difficulty==='heroic':!!data.actions[s.active]?.heroic
  const food=readyFood(s,data)
  const warning=food==='ration'?(s.food!=='ration'?data.items[s.food].name+' depleted. ':'')+
    (s.items.ration?'Trail rations heal only '+balance.rationPart*100+'% of your health.':'No food left.')+' Pack cooked meals before entering.':''
  const head=`<div class="runModes"><div class="switch bookTabs" role="group" aria-label="Dungeon difficulty">
    <button data-difficulty="normal" aria-pressed="${!heroic}">Normal</button>
    <button data-difficulty="heroic" aria-pressed="${heroic}">${icon('ui-trophy',18)} Heroic</button>
    </div><small>${heroic?'Clear each dungeon on Normal to unlock its Heroic run. Exclusive chests · Double marks.':'First clear unlocks Heroic. Previewing a difficulty keeps your current run.'}</small>
    ${warning?'<button data-command="meals">'+icon('dish-chowder',22)+warning+' →</button>':''}</div>`
  return head+Object.entries(data.dungeons).filter(([,a])=>!a.siege&&!!a.heroic===heroic).map(([id,a])=>dungeonCard(s,data,id,a)).join('')
}
// Every dungeon is one bar. The running one starts open, and choices last until the game is reloaded.
const runFolds=new Map()
export function foldRun(button){
  const id=button.dataset.runFold,open=button.getAttribute('aria-expanded')!=='true',panel=button.nextElementSibling
  runFolds.set(id,open)
  button.setAttribute('aria-expanded',String(open))
  if(panel)panel.hidden=!open
}
export function dungeonCard(s,data,id,a){
    const heroic=!!a.heroic
    const prior=missingClear(s,a)
    const story=a.story&&s.quests[a.story]!=='done'
    let next=story&&data.quests[a.story]
    while(next?.requires?.length===1&&s.quests[next.requires[0]]!=='done')next=data.quests[next.requires[0]]
    const shut=!siegeOpen(s,a),locked=shut||story||prior||level(s.xp[a.gate],false,a.gate)<a.required,active=s.active===id
    const gate=data.skills[a.gate].name+' '+a.required
    const label=shut?'Build Watchtower '+a.siege:story?'Finish '+data.quests[a.story].title:prior?'Clear '+data.dungeons[prior].name+(prior===a.heroic?' on Normal':''):locked?'Requires '+gate:active&&s.defeat?(a.siege?'Retry battle':'Retry dungeon'):active?(s.running?'Return to run':'Resume run'):a.siege?'Start battle':'Enter dungeon'
    const open=runFolds.get(id)??active,count=s.counts[id],done=a.siege?'won':count===1?'clear':'clears'
    const state=active?(s.defeat?'Defeated':s.running?'Running':'Paused'):locked?label:'Unlocked'
    return `<article class="dungeonCard">
      <button class="runBar" data-run-fold="${id}" aria-expanded="${open}" style="--art:url(${globalThis.document?.baseURI?new URL('art/'+a.art+'.png',document.baseURI).href:'art/'+a.art+'.png'})">
        <img class="pixel" alt="" src="art/${a.foe.art}.png"><span class="runName"><b>${a.name}</b><small>${gate}</small></span>
        <span class="runCount">${fmt(count,false)} ${done}</span><span class="runState ${active?'live':locked?'shut':''}">${locked&&!active?icon('lock',14):''}<span>${state}</span></span><i class="runArrow" aria-hidden="true"></i>
      </button>
      <div class="runBody" ${open?'':'hidden'}>
      ${a.lore?`<p class="runLore">${a.lore}</p>`:''}
      ${roomStrip(a,active?s.hunt.room:-1)}
      ${a.guidance?readiness(s,data,a):''}
      ${next?`<button class="wide" data-page="city" data-stall="${next.vendor}">${data.zones[next.zone]?.north?'The Missing Sun':'The Drowned Bell'} · ${next.title} →</button>`:''}
      ${a.badges?`<details class="vaultRecord"><summary>Dungeon records · ${a.badges.filter(([,n])=>s.counts[id]>=n).length} / ${a.badges.length} achievements · ${data.wildlife.habitats[id].name} ${s.town.pets.includes(id)?'found':'1 in '+data.wildlife.habitats[id].odds}</summary>
        ${a.badges.map(([title,n])=>`<div class="recordLine"><span>${s.counts[id]>=n?'✓':'◇'} ${title}</span><b>${Math.min(n,s.counts[id])} / ${n}</b></div>`).join('')}
        <h4>Enemies defeated</h4>
        ${a.rooms.map((f,i)=>`<div class="recordLine"><span>${f.name}</span><b>${fmt(f.boss&&!f.mini?s.counts[id]:s.roomKills[id+'-'+i]||0,false)}</b></div>`).join('')}
        <p>${Object.keys(a.foe.loot).filter(k=>s.found[k]).length} / ${Object.keys(a.foe.loot).length} chest items collected · ${s.spentMarks[id]||0} marks spent</p></details>`:''}
      ${a.rooms.some(f=>f.move)?`<details class="vaultRecord"><summary>Enemy abilities · ${[...new Set(a.rooms.filter(f=>f.move).map(f=>f.move.element))].join(' · ')}</summary>
        <p>These replace a normal attack. Matching resistances reduce the entire special by up to 50%.</p>
        ${a.rooms.filter(f=>f.move).map(f=>`<p><b>${f.name}</b> · ${moveInfo(f)}</p>`).join('')}</details>`:''}
      <div class="dungeonPay">+${combatGain(a,s.xp[a.skill],1,fortPerk(s,'barracks'))} ${data.skills[a.skill].name} XP ${coins(a.copper)} <span>${a.siege?Object.entries(a.items).map(([k,n])=>n+' × '+data.items[k].name).join(' · ')+' · 1 mark':heroic?'1 exclusive item + 2 marks':'1 item + 1 mark'} per ${a.siege?'win':'clear'}</span>${locked?'':'1 min without food · '+riskLabel(s,data,a)}</div>
      ${locked?'':'<button class="wide" data-forecast="'+id+'">Simulate 1 hour</button>'}
      <div class="dungeonActions"><button data-loot="${id}">${icon('bag')} ${a.siege?'Loot':'Chest'} odds</button>
      <button ${a.siege?`data-siege-store="${id}"`:`data-quarter="${s.role||'vanguard'}"`}>${icon('seal')} ${a.siege?'Marks':'Quartermaster'} · ${fmt(dungeonMarks(s,a.heroic||id),false)} marks</button>
      <button class="primary" data-hunt="${id}" ${locked?'disabled':''}>${locked?icon('lock',15):icon('play',15)}${label}</button></div>
      </div>
    </article>`
}
// Battle gear fits every class, so its marks have one short list.
export function siegeStore(s,d,source,review){
  const marks=dungeonMarks(s,source),ids=Object.keys(d.items).filter(id=>d.items[id].markSource===source&&(!review||id===review))
  modal(d.dungeons[source].name+' · '+fmt(marks,false)+' marks',`<p>${review?'Spend marks for one copy? It goes to your shared bag or overflow.':'Every win earns one mark, also while you are away. Every class can wear these.'}</p>
    ${ids.map(id=>{
      const item=d.items[id],owned=Object.values(s.equipped).includes(id)?'Equipped':s.items[id]?'In bag':s.overflow[id]?'In overflow':''
      return `<section class="markPiece tier${item.rarity}">
        <div>${icon(item.icon,42)}<div><b>${item.name}</b><small>${d.slots[item.slot]||'Trinket'} · Combat ${item.requiredCombat}${owned?' · '+owned:''}</small>
        <small>${Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+d.attributes[stat]).join(' · ')} · ${item.ward.percent}% ${item.ward.element} resistance</small>
        <div class="diff">${s.role?compareView(s,d,item.slot,id):''}</div></div>${review?'':smallLook(s,d,id)}</div>${review?tryOnView(s,d,id):''}
        <div class="markBuy"><div><small>${fmt(marks,false)} / ${item.cost} marks</small><progress value="${Math.min(marks,item.cost)}" max="${item.cost}" aria-label="${item.name} marks"></progress></div>
        <button class="primary" ${marks<item.cost?'disabled':''} data-${review?'redeem':'inspect-mark'}="${id}">${review?'Spend '+item.cost:marks<item.cost?(item.cost-marks)+' to go':'Review'}</button></div>
      </section>`
    }).join('')}
    ${review?`<button class="wide" data-siege-store="${source}">Cancel</button>`:''}`)
}
export function roomStrip(a,current){
  const step=a.siege?'Wave ':'Room '
  return `<div class="roomStrip">${a.rooms.map((f,i)=>`<div class="${current===i?'currentRoom':''}" title="${f.name} · ${f.health} HP" ${current===i?'aria-current="step"':''}>
    <img class="pixel" alt="" src="art/${f.art}.png"><span><small>${i<current?'Cleared':f.mini?'Miniboss':f.boss?'Boss':step+(i+1)+' · ×3'}</small>${f.title}</span></div>`).join('')}</div>`
}

export function quartermaster(s,d,role,review){
  const set=d.gearSets[role]
  if(!set?.role)return
  const outfit=role===s.role?s.equipped:s.loadouts[role]||{}
  const tabs=Object.entries(d.classes).map(([key,c])=>
    `<button data-quarter="${key}" aria-pressed="${key===role}">${c.name}</button>`).join('')
  const sets=Object.values(d.gearSets).filter(v=>v.role===role&&v.ids.every(k=>d.items[k].markSource))
  const rows=sets.slice().reverse().filter(v=>!review||v.ids.includes(review)).map(v=>{
    const pieces=v.ids.filter(id=>!review||id===review).map(id=>{
      const item=d.items[id],key=item.markSource,marks=dungeonMarks(s,key)
      const owned=Object.values(outfit).includes(id)?'Equipped':s.items[id]?'In bag':s.overflow[id]?'In overflow':''
      const stats=Object.entries(item.stats).map(([stat,n])=>'+'+n+' '+d.attributes[stat]).join(' · ')
      const detail=role===s.role?compareView(s,d,item.slot,id):''
      return `<section class="markPiece tier${item.rarity}">
        <div>${icon(item.icon,42)}<div><b>${item.name}</b>
        <small>${item.armourType} · Combat ${item.requiredCombat} ${owned?' · '+owned:''}</small>
        <small>${stats}</small><div class="diff">${detail}</div></div>${review?'':smallLook(s,d,id)}</div>${review?tryOnView(s,d,id):''}
        <div class="markBuy"><div><small>${d.dungeons[key].name} · ${fmt(marks,false)} / ${item.cost} marks</small>
        <progress value="${Math.min(marks,item.cost)}" max="${item.cost}" aria-label="${item.name} marks"></progress></div>
        <button class="primary" ${marks<item.cost?'disabled':''} data-${review?'redeem':'inspect-mark'}="${id}">${review?'Spend '+item.cost:marks<item.cost?(item.cost-marks)+' to go':'Review'}</button></div>
      </section>`
    }).join('')
    const card=setView({...s,job:s.training[role]?.selected,equipped:outfit},d,v)+(review?'':setLook(s,d,v))
    const source=d.items[v.ids[0]].markSource
    return review?card+pieces:`<details class="warSet"><summary>${icon(d.items[v.ids[0]].icon,30)}<span>${v.name}<small>${d.dungeons[source].name} · ${v.ids.length} pieces${v.resonance?' · '+d.classes[role].jobs[v.resonance.job].name:''}</small></span><b>${fmt(dungeonMarks(s,source),false)} marks</b></summary>${card}${pieces}</details>`
  }).join('')
  modal('Dungeon quartermaster',`<div class="switch bookTabs">${tabs}</div>
    <p>${review?'Spend marks for one copy? It goes to your shared bag or overflow.':'Earn one mark on Normal or two on Heroic, including previous and offline runs. Marks are shared across heroes and specific to each dungeon.'}</p>
    ${rows}
    ${review?'<button class="wide" data-quarter="'+role+'">Cancel</button>':''}`)
}
