import { balance,skillCurve } from '../core/formulas.js'
import { isKeeper } from './keeper.js'
import { el,icon,fmt,coins,modal } from './common.js'


function pageTitle(name){
  return `<div class="between"><h1>${icon(name==='Journal'?'book':'gear',26)}${name}</h1><button class="square" data-page="back" aria-label="Close">${icon('x')}</button></div>`
}
export function journal(s,data) {
  const n=v=>fmt(v,s.options.compact)
  function milestones(id,skill){
    const targets=skill.cap?[2,5,10,20,30,40,50,skill.cap]:[2,5,10,25,50,75,balance.maxLevel,...(s.options.virtual?[balance.virtualMax]:[])]
    return `<div><h2>${icon(skill.icon,24)}${skill.name}</h2><div class="panel records">${targets.map(rank=>{
      const goal=skillCurve(id)[rank],done=s.xp[id]>=goal
      return `<div class="milestone" title="${fmt(goal,false)} XP"><div class="between">Level ${rank}
      <strong>${done?'Reached':n(s.xp[id])+' / '+n(goal)+' XP'}</strong></div>
      <div class="track"><i style="width:${Math.min(100,s.xp[id]/goal*100)}%"></i></div></div>`
    }).join('')}</div></div>`
  }
  el('journal').innerHTML=pageTitle('Journal')+`<div class="pages"><div><h2>${icon('book',24)}Activities</h2>
    <div class="panel records">${Object.entries(data.actions).map(([id,a])=>`<div class="item">${a.foe?'<img class="pixel" width="30" alt="" src="art/'+a.foe.art+'.png">':icon(a.icon,30)}${a.name}<strong>${n(s.counts[id])}</strong></div>`).join('')}
    <div class="item">${icon('helm',30)}Deaths<strong>${n(s.deaths)}</strong></div>
    <div class="item">${icon('bag',30)}Coin<strong>${coins(s.copper,s.options.compact,true)}</strong></div></div></div>
    ${Object.entries(data.skills).map(([id,skill])=>milestones(id,skill)).join('')}</div>`
}
export function settings(s,status='') {
  function select(key,label,options) {
    return `<label class="between">${label}<select data-option="${key}">${options.map(([value,name])=>
      `<option value="${value}" ${value===s.options[key]?'selected':''}>${name}</option>`).join('')}</select></label>`
  }
  function toggle(key,label) {
    return `<label class="between">${label}<input type="checkbox" data-option="${key}" ${s.options[key]?'checked':''}></label>`
  }
  el('settings').innerHTML=`${pageTitle('Settings')}
   <div class="optionsBook"><section><div class="sectionTitle"><h2>Preferences</h2><i></i></div><div class="panel preferences">
   ${select('theme','Theme',[['midnight','Midnight'],['parchment','Parchment']])}
   ${toggle('compact','Compact numbers')}
   ${toggle('confirmSell','Confirm sales in the city')}

   ${select('autosave','Autosave interval',balance.saveChoices.map(n=>[n,n+' seconds']))}
   ${select('cap','Offline cap',Array.from({length:balance.capLimit+1},(_,n)=>[n,n?n+(n===1?' hour':' hours'):'Off']))}
   </div>
   ${isKeeper()?'<div class="buttons"><button class="primary" data-command="admin">Admin panel · F8</button><button data-command="debug">Debug console</button><button data-command="lockTools">Hide on this browser</button></div>':''}
   </section><section><div class="sectionTitle"><h2>Save management</h2><i></i></div>
   <div class="panel preferences"><p>Your save lives only in this browser. Make a backup before changing browsers or devices.</p>${status}
   <div class="buttons"><button class="primary" data-command="export">Back up save</button><button data-command="import">Import save</button>
   <button class="danger" data-command="reset">Hard reset</button></div></div></section></div>`
}
export function exportBox(code) {
  modal('Back up save','<p>Download a backup file, or copy the code and paste it somewhere safe. To restore it, use Settings → Import save.</p><textarea id="code" aria-label="Save code" readonly></textarea><div class="buttons"><button class="primary" data-command="download">Download file</button><button data-command="copy">Copy code</button></div>')
  el('code').value=code
  el('code').select()
}
export function importBox() {
  modal('Import save','<p>Choose a backup file or paste a save code. Importing replaces your current progress and preferences.</p><label class="fileChoice">Backup file <input type="file" id="codeFile" accept=".txt,text/plain"></label><textarea id="code" aria-label="Save code" placeholder="Paste code here"></textarea><p id="issue" role="alert"></p><button class="primary wide" data-command="apply">Replace current save</button>')
  el('code').focus()
}
export function resetBox() {
  modal('Reset all progress?','<p>All levels, rewards and settings for this game will be erased. Type RESET to confirm.</p><input id="confirm" aria-label="Type RESET" autocomplete="off"><p id="issue" role="alert"></p><button class="danger wide" data-command="erase">Erase this save</button>')
  el('confirm').focus()
}

export function patchNotes(data){
  const entries=data.patches.map(([build,date,title,art,notes],i)=>
    `<details ${i===0?'open':''}>
      <summary>${icon(art,32)}<span><small>Update ${build} · ${date}</small><b>${title}</b></span>
      ${i===0?'<em>Latest</em>':''}</summary>
      <ul>${notes.map(note=>'<li>'+note+'</li>').join('')}</ul>
    </details>`).join('')
  modal('Patch Notes',`<div class="patchList">${entries}</div>`)
  el('dialog').scrollTop=0
}
