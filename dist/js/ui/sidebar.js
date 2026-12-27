import { upgradeWaiting } from '../systems/equipment.js'
import { mountArt } from './mounts.js'
import { heroTitle } from '../systems/achievements.js'
import { standing } from '../systems/world.js'
import { bagIsFull,capacity,stackCount } from '../systems/bags.js'
import { questsWaiting } from './quests.js'
import { balance,xpProgress,skillCurve } from '../core/formulas.js'
import { el,icon,fmt,modal } from './common.js'
import { isKeeper } from './keeper.js'

// Skills by what you do, then four places. Everything else is a tab inside its place.
export const skillGroups=[
  ['Fight',['adventuring','wayfinding']],
  ['Gather',['woodcutting','mining','fishing','herbalism']],
  ['Make',['carpentry','smithing','cooking','alchemy','jewels','enchanting']]
]
const skillPages={adventuring:'hunts',wayfinding:'home'}
const placeTabs={
  world:[['data-world="yes"','ui-world','World zones','map'],['data-page="dungeons"','ui-dungeons','Dungeons','dungeons'],['data-page="fort"','ui-carpentry','Larkhold','fort'],['data-page="raids"','boss-crown.png','Raids &amp; bosses','raids'],['data-page="hunts"','ui-adventuring','Battle','hunts'],['data-page="home"','compass','Adventuring','home']],
  bag:[['data-page="inventory"','ui-inventory','Inventory','inventory'],['data-page="equipment"','ui-equipment','Equipment','equipment'],['data-page="workshop"','anvil','Profession tools','workshop'],['data-page="armory"','book','Armory','armory'],['data-page="finds"','ui-quest','Loot history','finds']],
  town:[['data-page="city" data-stall="quests"','ui-quest','Quests','quests'],['data-page="city" data-stall="forge"','ui-smithing','Ember &amp; Anvil','forge'],['data-page="city" data-stall="goods"','ui-city','Trading Post','goods'],['data-page="city" data-stall="training"','ui-adventuring','Training Quarter','training'],['data-page="hall" data-wing="orders"','ui-quest','Guild Hall','orders'],['data-page="hall" data-wing="charters"','shop','Charters','charters'],['data-page="hall" data-wing="house"','ui-city','My home','house'],['data-page="hall" data-wing="pets"','pet-fishing','Companions','pets']],
  hero:[['data-page="journey"','compass','My journey','journey'],['data-page="beginner"','book','Beginner guide','beginner'],['data-page="classes"','helm','Heroes','classes'],['data-page="mastery"','ui-gem','Talents','mastery'],['data-page="guild"','ui-trophy','Profession mastery','guild'],['data-page="legacy"','ui-trophy','Legacy','legacy'],['data-page="awards"','seal','Achievements &amp; Titles','awards'],['data-page="journal"','ui-book','Journal','journal'],['data-page="stats"','ui-book','Statistics','stats'],['data-page="unlocks"','lock','Unlocks','unlocks'],['data-page="rates"','star','Session rates','rates']]
}
const placePages={fort:'world',dungeons:'world',raids:'world',inventory:'bag',equipment:'bag',workshop:'bag',city:'town',hall:'town',journey:'hero',beginner:'hero',classes:'hero',mastery:'hero',guild:'hero',legacy:'hero',journal:'hero',awards:'hero',stats:'hero',unlocks:'hero',rates:'hero',armory:'bag',finds:'bag',settings:'settings',skills:'skills'}
// Each place in the menu unfolds into its tabs. One is open at a time and the choice lasts until reload.
let openPlace=''
function drawPlaces(){
  for(const key of Object.keys(placeTabs)){
    el('sub-'+key).hidden=key!==openPlace
    el('place-'+key).setAttribute('aria-expanded',String(key===openPlace))
  }
}
// Returns true when the click only folds or unfolds, so the page behind stays put.
export function foldPlace(key){
  const drawer=el('rail').classList.contains('open'),open=openPlace===key
  const fold=open&&(drawer||document.body.dataset.place===key)
  openPlace=fold?'':key
  drawPlaces()
  if(openPlace)el('sub-'+key).scrollIntoView?.({block:'nearest'})
  return fold||drawer
}
export function placeOf(page,map){
  return page==='hunts'?(map?'world':'adventuring'):page==='home'?'wayfinding':placePages[page]||page
}
export function markPlace(page,{map,stall,wing}){
  const place=placeOf(page,map),node=el('places'),tabs=placeTabs[place]
  const here=page==='city'?stall:page==='hall'?wing:page==='hunts'?'map':page
  node.hidden=!tabs
  document.body.dataset.place=place
  if(tabs){
    const markup=tabs.map(([attr,key,name,id])=>`<button ${attr} ${id===here?'class="active" aria-current="page"':''}>${icon(key,22)}${name}</button>`).join('')
    if(node.dataset.shown!==markup){
      node.dataset.shown=markup
      node.innerHTML=markup
      node.querySelector?.('.active')?.scrollIntoView?.({block:'nearest',inline:'center'})
    }
  }
  for(const b of document.querySelectorAll('.navSub button'))b.classList.toggle('active',!!tabs&&b.dataset.sub===place+'/'+here)
  for(const b of document.querySelectorAll('#nav button[data-group],#quick button')){
    const group=b.dataset.group
    b.classList.toggle('active',group===place||group==='skills'&&!tabs&&place!=='settings')
  }
}
export function navigation(data){
  const skill=id=>{
    const {name}=data.skills[id]
    return `<button title="${name}" aria-label="${name}" data-page="${skillPages[id]||id}" data-group="${id}" class="navSkill" id="nav-${id}">${icon('ui-'+id,28)}<span class="navLabel">${name}</span><small id="lv-${id}"></small><i id="xp-${id}"></i></button>`
  }
  const place=(key,attr,title,label)=>`<button id="place-${key}" ${attr} data-group="${key}" data-fold-place="${key}" aria-expanded="${key===openPlace}" aria-controls="sub-${key}" title="${title}">${label}<i class="runArrow" aria-hidden="true"></i></button>
    <div class="navSub" id="sub-${key}" ${key===openPlace?'':'hidden'}>${placeTabs[key].map(([to,art,name,id])=>`<button ${to} data-sub="${key}/${id}">${icon(art,20)}${name}</button>`).join('')}</div>`
  return `<div class="brand"><img src="art/compass.png" alt="" width="42" height="42"><div><span id="brandName">${data.title}</span><small>REALMS OF AELVAR</small></div></div>
    <button id="profile" data-page="classes" title="Hero roster and specializations"></button>
    ${globalThis.document?.getElementById('trialLink')?.hidden?'<a class="exitTrial" href="./">Bellvault test · Exit ↗</a>':''}
    <button id="finder"  data-find-game="yes" title="Quick find (Ctrl + K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Quick find<kbd>/</kbd></button>
    ${skillGroups.map(([title,ids])=>`<h3>${title}</h3>`+ids.filter(id=>data.skills[id]).map(skill).join('')).join('')}
    <h3>Places</h3>
    ${place('world','data-world="yes"','World zones, dungeons and raids',icon('ui-world',28)+' World')}
    ${place('bag','data-page="inventory"','Inventory, equipment and tools',icon('ui-inventory',28)+' Bag &amp; gear <small id="navCount"></small>')}
    ${place('town','data-page="city" data-stall="quests"','Quests, shops, guild hall and home',icon('ui-city',28)+' Highmere <small id="questBadge"></small>')}
    ${place('hero','data-page="journey"','Journey, heroes, talents and records',icon('helm',28)+' Hero')}
    <div class="railTools">
      <button id="saveNow" title="Save game" aria-label="Save game">${icon('save',24)}</button>
      <button data-command="guide" title="Guide" aria-label="Guide">${icon('book',24)}</button>
      <button id="patches" data-command="patches" title="Patch notes" aria-label="Patch notes">${icon('scroll',24)}</button>
      <button id="adminButton" hidden data-command="admin" title="Admin panel · F8" aria-label="Admin panel">${icon('seal',24)}</button>
      <button id="gear" data-page="settings" data-group="settings" title="Settings" aria-label="Settings">${icon('gear',24)}</button>
    </div>
    <span id="saved" role="status">Starting…</span>`
}
export function updateSidebar(s,d){
  el('adminButton').hidden=!isKeeper()
  const c=d.classes[s.role],job=c?.jobs[s.job]
  const training=s.training[s.role],trial=c?.jobs[training?.trial]
  const target=trial&&d.training.trials[trial.targets]
  const passed=!!trial&&training.progress===target.total
  const sub=trial?(passed?'Trial complete':(trial.targets===1?'Solo':'Pack')+' Lv. '+target.minimum+'+ · '+training.progress+'/'+target.total):c?'Lv. '+xpProgress(training.xp,false,'class').rank+' · '+c.style:'Wayfarer'
  el('profile').innerHTML=`<span class="portraitMini ${s.role||'hunter'}"></span><span>${job?.name||c?.name||'Choose class'}${heroTitle(s,d)?'<small class="titleInk">'+heroTitle(s,d)+'</small>':''}<small>${sub}</small></span>${s.legacy?.mount?mountArt(s.legacy.mount,30):icon('right',14)}${passed?'<em class="alertBar">Return to trainer</em>':''}`
  // A finished trial leads straight to the trainer.
  Object.assign(el('profile').dataset,passed?{page:'city',stall:'training'}:{page:'classes',stall:''})
  for(const [id,skill] of Object.entries(d.skills)){
    const {rank,ratio,goal}=xpProgress(s.xp[id],s.options.virtual,id)
    const capped=rank===(skill.cap||(s.options.virtual?balance.virtualMax:balance.maxLevel))
    el('xp-'+id).style.setProperty('--earned',(capped?100:100*ratio)+'%')
    el('lv-'+id).textContent=rank
    el('nav-'+id).classList.toggle('training',!!s.running&&d.actions[s.active]?.skill===id)
    el('nav-'+id).title=skill.name+' · '+(capped?'Max level':(goal-s.xp[id]).toLocaleString('en-US')+' XP to level '+(rank+1))
  }
  el('place-world').classList.toggle('training',!!s.raids.active)
  el('navCount').textContent=stackCount(s)+'/'+capacity(s,d)+(Object.keys(s.overflow).length?' !':'')
}
// Red marks things worth opening: better gear, a full bag, and quests to take or hand in.
export function markAlerts(s,d){
  const better=upgradeWaiting(s,d),full=bagIsFull(s,d),quest=questsWaiting(s,d)
  const mark=(query,on)=>{for(const b of document.querySelectorAll(query))b.classList.toggle('alertDot',on)}
  mark('#nav [data-group=bag],#places [data-page=equipment],.navSub [data-page=equipment],[data-best=balanced]',better)
  mark('#quick [data-group=bag]',better||full)
  mark('#places [data-page=inventory],.navSub [data-page=inventory]',full)
  mark('#quick [data-group=town],#places [data-stall=quests],.navSub [data-stall=quests]',quest)
  el('navCount').classList.toggle('alertPill',full)
  el('questBadge').classList.toggle('alertPill',quest)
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
  const picker=Object.keys(d.skills).map(id=>`<button data-record-skill="${id}" aria-pressed="${id===key}">${icon('ui-'+id,22)}${d.skills[id].name}</button>`).join('')
  modal(skill.name+(stats?' statistics':' unlocks'),`<div class="folioTabs">${picker}</div><div class="reportTop">Level ${rank} · ${fmt(s.xp[key],false)} XP<br>${goal&&rank!==skill.cap?fmt(goal-s.xp[key],false)+' XP to level '+(rank+1):'Max level'}</div><div class="reportRows">${rows}</div>`)
}
