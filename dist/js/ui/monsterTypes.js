import { bleedTick,venomTick,typeRules } from '../core/formulas.js'
import { el,icon,modal } from './common.js'

// The tag shown beside an enemy. Clicking it explains the trick.
export function typeTag(foe){
  const type=foe?.type
  return type?`<button class="typeTag" data-monster-type="${type.key}" title="${type.move}: ${type.text}">${icon(type.icon,18)}${type.name} · ${type.trick}</button>`:''
}
export function typeWindow(d,key){
  const type=d.monsterTypes[key]
  if(!type)return
  modal(type.name+' · '+type.trick,`<div class="typeInfo">${icon(type.icon,64)}<div><p>Beside its normal attack, it has a special one. Each turn it has a ${type.chance}% chance to use that instead.</p><p>${type.text}</p><p><b>How to beat it:</b> ${type.beat}</p></div></div>
    <h3>Enemies of this type</h3><div class="typeList">${type.ids.map(id=>d.monsters[id]).sort((a,b)=>a.level-b.level).map(f=>`<span>${icon(f.art+'.png',40)}<b>${f.name}</b><small>Lv. ${f.level} · ${f.type.move}</small></span>`).join('')}</div>`)
}
// The attack being wound up right now. A pack counts how many creatures use their special.
export function drawMove(foe,h,active){
  if(!foe.type||active&&!h.respawn&&h.plan===null)return
  const uses=active&&!h.respawn?[h.wounds,...h.others].filter((n,i)=>n<foe.health&&h.plan>>i&1).length:0
  const name=uses?foe.type.move+(uses>1?' ×'+uses:''):foe.attack,node=el('enemyMove')
  if(node.textContent!==name)node.textContent=name
  el('enemySwing').parentNode.classList?.toggle('windup',!!uses)
  node.classList.toggle('windup',!!uses)
}
// What the hero suffers from, and what the enemy is up to, as small icons beside the health bars.
// The number is the seconds a bleed has left, the doses of poison, or the coins stolen.
export function heroDebuff(foe,h,stats){
  if(h.bleed){
    let left=h.bleed,time=0
    while(left>0){left-=bleedTick(left);time++}
    return {key:'beast',kind:'bleed',count:time+'s',label:`Bleeding · ${h.bleed} damage left over ${time}s`}
  }
  if(h.venom)return {key:'venomous',kind:'venom',count:'×'+h.venom,label:`Poison ×${h.venom} · ${venomTick(foe,stats,h.venom)} damage next, one dose wears off every ${typeRules.venomPeriod/1000}s`}
}
export function foeStatus(foe,h){
  if(h.respawn||!foe.type)return
  const front=[h.wounds,...h.others].findIndex(n=>n<foe.health)
  if(h.shell>>front&1)return {key:'shelled',kind:'shell',count:'−'+foe.type.shell+'%',label:`Shell up · your next weapon hit deals ${foe.type.shell}% less`}
  if(h.purse)return {key:'thief',kind:'coin',count:h.purse,label:`Stole ${h.purse} copper · win to get it back`}
}
// The button stays in place while its number changes, so a click is never lost.
export function drawStatus(id,state,d){
  const node=el(id)
  if(node.dataset.kind!==(state?.kind||'')){
    node.dataset.kind=state?.kind||''
    node.innerHTML=state?`<button class="debuff" data-monster-type="${state.key}">${icon(d.monsterTypes[state.key].icon,20)}<span></span></button>`:''
  }
  const chip=state&&node.querySelector?.('.debuff')
  if(!chip||chip.title===state.label)return
  chip.title=state.label
  chip.setAttribute('aria-label',state.label)
  chip.lastChild.textContent=state.count
}
// Small numbers rise from whoever bleeds, heals or loses coins.
let lastTick=null
export function forgetTicks(){lastTick=null}
function rise(box,text,kind){
  const at=el(box)
  if(!at?.offsetWidth)return
  const n=document.createElement('span')
  n.className='tickText '+kind
  n.innerHTML=text
  at.append(n)
  setTimeout(()=>n.remove(),kind==='move'?1400:900)
}
export function showTicks(foe,h){
  const move=h.log.find(e=>e.trick)
  const now={hunt:h,move,ache:h.ache,purse:h.purse,wounds:h.wounds,time:h.time}
  const last=lastTick
  lastTick=now
  if(!foe.type||!last||last.hunt!==h||h.time-last.time>1500)return
  if(move&&move!==last.move&&h.time-move.at<400)rise('enemyBox',foe.type.move,'move')
  if(now.ache>last.ache)rise('playerBox','−'+(now.ache-last.ache),h.venom||foe.type.venom?'venom':'bleed')
  if(now.purse>last.purse)rise('playerBox','−'+(now.purse-last.purse)+'<i class="coin c2"></i>','coin')
  if(foe.type.drain&&now.wounds<last.wounds&&!h.respawn&&last.wounds<foe.health)rise('enemyBox','+'+(last.wounds-now.wounds),'drain')
}
