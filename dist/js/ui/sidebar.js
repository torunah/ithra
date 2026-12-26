import { mountArt } from './mounts.js'
import { heroTitle } from '../systems/achievements.js'
import { standing } from '../systems/world.js'
import { capacity } from '../systems/bags.js'
import { balance,xpProgress,skillCurve } from '../core/formulas.js'
import { el,icon,fmt,modal } from './common.js'

export function navigation(data){
  function skill(id,page,label){
    const {name,icon:key}=data.skills[id]
    return `<button title="${name}" aria-label="${name}" data-page="${page}" class="navSkill" id="nav-${id}">${icon('ui-'+id,28)}<span class="navLabel">${name}</span><small id="${label}"></small><i id="xp-${id}"></i></button>`
  }
  return `<button id="profile" data-page="classes" title="Hero roster and specializations"></button>
    ${globalThis.document?.getElementById('trialLink')?.hidden?'<a class="exitTrial" href="./">Bellvault test · Exit ↗</a>':''}
    <button id="finder"  data-find-game="yes" title="Quick find (Ctrl + K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Quick find<kbd>/</kbd></button>
    <button data-orders="yes">${icon('ui-quest',27)} Action queue <small id="queueBadge"></small></button>
    <button data-page="journey">${icon('compass',25)} My journey</button>
    <button data-page="legacy">${icon('ui-trophy',26)} Legacy</button>
    <h3><button data-fold="expeditions" aria-controls="group-expeditions" aria-expanded="true">Expeditions</button></h3><div id="group-expeditions">
    ${skill('adventuring','hunts','huntNav')}
    <button id="zones" title="World Zones">${icon('ui-world',27)} World Zones</button>
    <button data-page="dungeons">${icon('ui-dungeons',27)} Dungeons</button>
    <button data-page="raids" id="raidNav">${icon('boss-crown.png',25)} Raids &amp; bosses</button>
    ${skill('wayfinding','home','levelNav')}
    </div>
    <h3><button data-fold="professions" aria-controls="group-professions" aria-expanded="true">Professions</button></h3><div id="group-professions">
    <button data-page="guild">${icon("ui-trophy",26)} Profession mastery</button>
    <button data-page="workshop">${icon('anvil',26)} Profession tools</button>
    ${skill('woodcutting','woodcutting','woodcuttingNav')}${skill('carpentry','carpentry','carpentryNav')}
    ${skill('mining','mining','mineNav')}${skill('fishing','fishing','fishNav')}${skill('cooking','cooking','cookNav')}${skill('smithing','smithing','smithNav')}${skill('jewels','jewels','jewelNav')}
    ${skill('herbalism','herbalism','herbalismNav')}${skill('alchemy','alchemy','alchemyNav')}
    ${data.skills.enchanting?skill('enchanting','enchanting','enchantingNav'):''}
    </div>
    <h3><button data-fold="highmere" aria-controls="group-highmere" aria-expanded="true">Highmere</button></h3><div id="group-highmere">
    <button data-page="hall" data-wing="house">${icon("ui-city",27)} My home</button>
    <button data-page="hall">${icon('ui-quest',27)} Guild Hall</button>
    <button data-page="city" data-stall="training">${icon('ui-adventuring',27)} Training Quarter</button>
    <button data-page="city" data-stall="quests">${icon('ui-quest',27)} Quests <small id="questBadge"></small></button>
    <button data-page="city" data-stall="forge">${icon('ui-smithing',27)} Ember &amp; Anvil</button>
    <button data-page="city" data-stall="goods">${icon('ui-city',27)} Trading Post</button>
    </div>
    <h3><button data-fold="character" aria-controls="group-character" aria-expanded="true">Character</button></h3><div id="group-character">
    <button data-page="mastery">${icon('ui-gem',27)} Mastery &amp; talents</button>
    <button data-page="inventory">${icon('ui-inventory',27)} Inventory <small id="navCount"></small></button>
    <button data-page="equipment">${icon('ui-equipment',27)} Equipment <small id="navWorn"></small></button>
    <button data-book="bosses">${icon('ui-equipment',27)} Armory</button>
    <button data-folio="awards">${icon('ui-trophy',27)} Achievements &amp; Titles</button>
    <button data-pace="yes">${icon("star",22)} Session rates</button>
    <button data-page="journal">${icon('ui-book',27)} Journal</button>
    <button data-command="log">${icon('ui-quest',27)} Loot history</button>
    </div><div class="more"><button data-command="unlocks">${icon('star')} Unlocks</button><button data-command="stats">${icon('book')} Statistics</button><button id="saveMobile">${icon('save')} Save game</button>
    <button data-command="guide">${icon('book')} Guide</button>
    <button data-command="patches">${icon('scroll')} Patch Notes</button>
    <button data-command="admin" title="Admin panel · F8">${icon("seal")} Admin panel</button>
    <button data-page="settings">${icon('gear')} Settings</button></div>`
}
export function updateSidebar(s,d){
  const c=d.classes[s.role],job=c?.jobs[s.job]
  const training=s.training[s.role],trial=c?.jobs[training?.trial]
  const target=trial&&d.training.trials[trial.targets]
  const sub=trial?(training.progress===target.total?'Return to trainer':(trial.targets===1?'Solo':'Pack')+' Lv. '+target.minimum+'+ · '+training.progress+'/'+target.total):c?'Lv. '+xpProgress(training.xp,false,'class').rank+' · '+c.style:'Wayfarer'
  el('profile').innerHTML=`<span class="portraitMini ${s.role||'hunter'}"></span><span>${job?.name||c?.name||'Choose class'}${heroTitle(s,d)?'<small class="titleInk">'+heroTitle(s,d)+'</small>':''}<small>${sub}</small></span>${s.legacy?.mount?mountArt(s.legacy.mount,30):icon('right',14)}`
  for(const [id,skill] of Object.entries(d.skills)){
    const {rank,ratio,goal}=xpProgress(s.xp[id],s.options.virtual,id)
    const capped=rank===(skill.cap||(s.options.virtual?balance.virtualMax:balance.maxLevel))
    el('xp-'+id).style.setProperty('--earned',(capped?100:100*ratio)+'%')
    el('nav-'+id).classList.toggle('training',!!s.running&&d.actions[s.active]?.skill===id)
    el('nav-'+id).title=skill.name+' · '+(capped?'Max level':(goal-s.xp[id]).toLocaleString('en-US')+' XP to level '+(rank+1))
  }
  el('raidNav').classList.toggle('training',!!s.raids.active)
  el('navCount').textContent=Object.values(s.items).filter(Boolean).length+'/'+capacity(s,d)+(Object.keys(s.overflow).length?' !':'')
  el('navWorn').textContent=Object.values(s.equipped).filter(Boolean).length+' / '+Object.keys(d.slots).length
}

export function skillReport(s,d,key,mode){
  const skill=d.skills[key],stats=mode==='stats'
  const {rank,goal}=xpProgress(s.xp[key],s.options.virtual,key)
  const actions=Object.entries(d.actions).filter(([,a])=>stats?a.skill===key:(a.gate||a.skill)===key)
  const requirement=a=>a.required||a.foe?.level||a.level||1
  const rows=actions.sort(([x,a],[y,b])=>stats?s.counts[y]-s.counts[x]:requirement(a)-requirement(b)).map(([id,a])=>{
    const needed=requirement(a)
    const result=stats?fmt(s.counts[id],false):rank<needed?fmt(skillCurve(key)[needed]-s.xp[key],false)+' XP left':a.province&&standing(s,d,a.province).rank<2?'Trusted required':a.foe?.rare&&s.tracks[a.zone]!==-1?'Find rare tracks':a.quest&&s.quests[a.quest]!=='done'?'Quest required':a.plan&&!s.items[a.plan]?'Needs plans':'Unlocked'
    const picture=a.rooms?'boss-crown.png':a.foe?a.foe.art+'.png':a.icon
    return `<div class="reportRow">${icon(picture,24)}<span>${a.rooms?a.name:a.foe?.name||a.label||a.name}<small>${stats?(a.rooms?'Clears':a.foe?'Kills':'Completions'):'Level '+needed}</small></span><b>${result}</b></div>`
  }).join('')
  modal(skill.name+(stats?' statistics':' unlocks'),`<div class="reportTop">Level ${rank} · ${fmt(s.xp[key],false)} XP<br>${goal&&rank!==skill.cap?fmt(goal-s.xp[key],false)+' XP to level '+(rank+1):'Max level'}</div><div class="reportRows">${rows}</div>`)
}
