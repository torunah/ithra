import { balance,curve } from '../core/formulas.js'
import { el,icon,fmt,coins,modal } from './common.js'


export function navigation(data) {
  function skill(id,page,label){
    const {name,icon:key}=data.skills[id]
    return `<button title="${name}" aria-label="${name}" data-page="${page}">${icon(key,29)}<span class="navLabel">${name}</span><small id="${label}"></small></button>`
  }
  return skill('adventuring','hunts','huntNav')+skill('wayfinding','home','levelNav')+
    `<button id="zones" title="Hunting zones" aria-label="Hunting zones">${icon('pin',23)}<span class="navLabel">Hunting zones</span></button>
    <div class="more"><button data-page="classes">${icon('helm')} Class</button><button id="saveMobile">${icon('save')} Save game</button><button data-page="inventory">${icon('bag')} Inventory</button><button data-page="equipment">${icon('gear-vest')} Equipment</button>
    <button data-page="journal">${icon('book')} Journal</button>
    <button data-command="guide">${icon('scroll')} Guide</button>
    <button data-page="settings">${icon('gear')} Settings</button></div>`
}
function pageTitle(name){
  return `<div class="between"><h1>${name}</h1><button class="square" data-page="back" aria-label="Close">${icon('x')}</button></div>`
}
export function journal(s,data) {
  const n=v=>fmt(v,s.options.compact)
  function milestones(id,skill){
    const targets=[2,5,10,25,50,75,balance.maxLevel,...(s.options.virtual?[balance.virtualMax]:[])]
    return `<div><h2>${icon(skill.icon,24)}${skill.name}</h2><div class="panel records">${targets.map(rank=>{
      const goal=curve[rank],done=s.xp[id]>=goal
      return `<div class="milestone" title="${fmt(goal,false)} XP"><div class="between">Level ${rank}
      <strong>${done?'Reached':n(s.xp[id])+' / '+n(goal)+' XP'}</strong></div>
      <div class="track"><i style="width:${Math.min(100,s.xp[id]/goal*100)}%"></i></div></div>`
    }).join('')}</div></div>`
  }
  el('journal').innerHTML=pageTitle('Journal')+`<div class="pages"><div><h2>${icon('book',24)}Activities</h2>
    <div class="panel records">${Object.entries(data.actions).map(([id,a])=>`<div class="item">${a.foe?'<img class="pixel" width="30" alt="" src="art/'+a.foe.art+'.png">':icon(a.icon)}${a.name}<strong>${n(s.counts[id])}</strong></div>`).join('')}
    <div class="item">${icon('bag')}Coin<strong>${coins(s.copper,s.options.compact,true)}</strong></div></div></div>
    ${Object.entries(data.skills).map(([id,skill])=>milestones(id,skill)).join('')}</div>`
}
export function settings(s) {
  function select(key,label,options) {
    return `<label class="between">${label}<select data-option="${key}">${options.map(([value,name])=>
      `<option value="${value}" ${value===s.options[key]?'selected':''}>${name}</option>`).join('')}</select></label>`
  }
  function toggle(key,label) {
    return `<label class="between">${label}<input type="checkbox" data-option="${key}" ${s.options[key]?'checked':''}></label>`
  }
  el('settings').innerHTML=`${pageTitle('Settings')}
   <div class="sectionTitle"><h2>Preferences</h2><i></i></div><div class="panel preferences">
   ${select('theme','Theme',[['midnight','Midnight'],['parchment','Parchment']])}
   ${toggle('compact','Compact numbers')}
   ${toggle('virtual','Show virtual levels through '+balance.virtualMax)}
   ${select('autosave','Autosave interval',balance.saveChoices.map(n=>[n,n+' seconds']))}
   ${select('cap','Offline cap',Array.from({length:balance.capLimit+1},(_,n)=>[n,n?n+(n===1?' hour':' hours'):'Off']))}
   </div>
   <div class="sectionTitle"><h2>Save management</h2><i></i></div>
   <div class="panel preferences"><p>Progress stays in this browser. Export a save before moving the folder, changing browsers or switching to a hosted copy.</p>
   <div class="buttons"><button data-command="export">Export save</button><button data-command="import">Import save</button>
   <button class="danger" data-command="reset">Hard reset</button></div></div>`
}
export function exportBox(code) {
  modal('Export save','<p>Keep this Base64 code somewhere safe.</p><textarea id="code" aria-label="Save code" readonly></textarea><button class="primary wide" data-command="copy">Copy code</button>')
  el('code').value=code
  el('code').select()
}
export function importBox() {
  modal('Import save','<p>Paste a Base64 save. A valid import replaces your current progress and preferences.</p><textarea id="code" aria-label="Save code" placeholder="Paste code here"></textarea><p id="issue" role="alert"></p><button class="primary wide" data-command="apply">Replace current save</button>')
  el('code').focus()
}
export function resetBox() {
  modal('Reset all progress?','<p>All levels, rewards and settings for this game will be erased. Type RESET to confirm.</p><input id="confirm" aria-label="Type RESET" autocomplete="off"><p id="issue" role="alert"></p><button class="danger wide" data-command="erase">Erase this save</button>')
  el('confirm').focus()
}
