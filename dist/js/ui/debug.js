import { storeItem } from '../systems/bags.js'
import { el, modal, coins } from './common.js'
import { classCurve,skillCurve, level, balance, masteryLevel, masteryGoal } from '../core/formulas.js'
import { restore } from '../core/save.js'
import { newHunt } from '../systems/combat.js'
import { createGame } from '../core/game.js'
import { createBus } from '../core/events.js'

function debugItems(s,d,filter=''){
  return Object.entries(d.items).filter(([,item])=>!item.starter &&
    (item.name+' '+(d.rarities[item.rarity]||'Common')+' '+(item.slot||'')).toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a,b)=>a[1].name.localeCompare(b[1].name))
    .map(([id,item])=>`<option value="${id}">${item.name} · ${d.rarities[item.rarity]||'Common'} ×${s.items[id]}</option>`).join('')
}
export function debugPanel(s,d,testing,existing,undo,message=''){
  if(!testing)return modal('Debug console',`<p>Test changes on a separate copy of this character. Your regular save keeps earning offline progress. Return here or reload to leave testing.</p>
    <div class="buttons">${existing?'<button class="primary" data-command="debug-resume">Resume test</button>':''}
    <button data-command="debug-copy">${existing?'Replace test copy…':'Start test copy'}</button></div>`)
  const row=(id,label,value,max,button)=>`<div><label for="dbg-${id}">${label}</label><input id="dbg-${id}" type="number" min="0" max="${max}" value="${value}"><button data-command="debug-${id}">${button}</button></div>`
  modal('Debug console',`<section class="debugTools">
    <strong role="status" id="debugReport">${message||'Test copy · Changes stay in this browser'}</strong>
    <div class="buttons"><button data-command="debug-undo" ${undo?'':'disabled'}>Undo last edit</button><button data-command="debug-exit">Return to main save</button></div>
    <h3>Skill levels</h3>
    ${s.job?row("mastery",d.classes[s.role].jobs[s.job].name+" mastery",masteryLevel(s.mastery[s.job]),100,"Set mastery"):""}
    ${s.role?row("class",d.classes[s.role].name+" · class level",level(s.training[s.role].xp,false,'class'),d.training.cap,"Raise level"):""}
    ${Object.entries(d.skills).map(([id,skill])=>row(id,skill.name+' · '+level(s.xp[id],false,id),level(s.xp[id],false,id),skill.cap||balance.maxLevel,'Set level')).join('')}
    <small>Sets XP to the start of the level. Lowering a level clears any locked activity or pickaxe.</small>
    <h3>Wallet ${coins(s.copper,false,true)}</h3>
    ${row('gold','Gold',10,1000000,'Add gold')}
    <h3>Inventory</h3>
    <input id="dbg-search" type="search" aria-label="Filter items" placeholder="Search name, rarity or slot">
    <select id="dbg-item" aria-label="Item">${debugItems(s,d)}</select>
    ${row('give','Quantity',1,1000000,'Give item')}
    <h3>Simulate active action</h3>
    ${row('time','Minutes',60,720,'Advance')}
    </section>`)
}
export function debugFilter(s,d,query){
  el('dbg-item').innerHTML=debugItems(s,d,query)||'<option value="">No matches</option>'
}
// Work on a validated draft so a failed command never mutates the running game.
export function debugEdit(state,d,key,value,item){
  const s=restore(JSON.stringify(state),d)
  const skill=Object.hasOwn(d.skills,key)?d.skills[key]:null
  const max=skill?(skill.cap||balance.maxLevel):key==='time'?720:1000000
  if(!Number.isSafeInteger(value)||value<1||value>max)throw Error('Enter a whole number from 1 to '+max+'.')
  let message
  if(key==='mastery'&&s.job){
    if(value>100)throw Error('Mastery goes up to 100.')
    s.mastery[s.job]=masteryGoal(value)
    message='Mastery level '+value
  }else if(key==='class'&&s.role){
    if(value<level(s.training[s.role].xp,false,'class')||value>d.training.cap)throw Error('Choose a higher class level up to 60.')
    s.training[s.role].xp=classCurve[value]
    message=d.classes[s.role].name+' level '+value
  }else if(skill){
    s.xp[key]=skillCurve(key)[value]
    const action=d.actions[s.active]
    if(key==='adventuring'){
      if(s.target && !action?.rooms && d.actions[s.target].foe.level>value)s.target=s.zone=null
      s.hunt.injury=0
    }
    if(action?.rooms ? key===action.gate && action.required>value : action?.skill===key && (action.foe?.level||action.level||1)>value){
      if(action.rooms)s.target=s.zone=null
      s.defeat=null
      s.scheduled=false
      s.active=null
      s.running=false
      s.elapsed=s.remainder=0
      s.hunt=newHunt()
    }
    if(d.mining.picks[s.pick].level>level(s.xp.mining,false,'mining')){s.pick=0;delete s.trials.mining}
    if(s.tools[key]&&d.tools[key].tiers[s.tools[key]].level>value){delete s.tools[key];delete s.trials[key]}
    message=skill.name+' set to level '+value
  }else if(key==='gold'){
    s.copper+=value*balance.gold
    message='Added '+value+' gold'
  }else if(key==='give'){
    if(!Object.hasOwn(d.items,item)||d.items[item].starter)throw Error('Select an item.')
    if(d.items[item].recipe&&s.items[item]+(s.overflow[item]||0)+value>1)throw Error('Only one copy of each plan is needed.')
    if(item==='pebble'&&s.items[item]+(s.overflow[item]||0)+value>1)throw Error('You can only have one Pebble.')
    storeItem(s,d,item,value)
    message='Added '+value+' × '+d.items[item].name
  }else if(key==='time'){
    if(!s.running)throw Error('Start an activity on the test copy first.')
    const gain=createGame(s,d,createBus()).advance(value*60000)
    message=(s.defeat?'Defeated · stopped before the end of ':'Advanced ')+value+' min · '+(gain?.count||0)+' completions · +'+(gain?.xp||0)+' XP'
  }else throw Error('Unknown command.')
  return {next:restore(JSON.stringify(s),d),message}
}
