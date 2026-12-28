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
// Short words for the state of a trick right now.
export function heroAilment(h){
  return h.bleed?'Bleeding':h.venom?'Poison ×'+h.venom:''
}
export function foeState(foe,h){
  if(h.respawn||!foe.type)return ''
  if(foe.type.shell)return h.shell>>[h.wounds,...h.others].findIndex(n=>n<foe.health)&1?'Shell up':''
  return h.purse?'Stole '+h.purse:''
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
