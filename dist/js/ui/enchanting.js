import { el,icon,modal,toast,fmt } from './common.js'
import { professionHeading } from './finder.js'
import { craftLimit,workPeriod,workXP,professionRank,activityStars,level } from '../core/formulas.js'
import { runeLabel,runeSlot,bindingIssue,salvageOffer } from '../systems/enchanting.js'

let inscription='veilDust',pendingRune=null
export function openRunes(s,d,id){
  const key=id||s.active
  if(d.actions[key]?.skill==='enchanting')inscription=key
}
export function boundLabel(s,d,slot){
  const key=s.bindings?.[s.role]?.[slot]
  if(!key)return ''
  return '<button class="wide runeBound" data-resource="'+key+'">'+icon(d.items[key].icon,26)+d.items[key].name+' · '+runeLabel(s.role,d.enchanting.runes[key])+(s.equipped[slot]?'':' · Inactive')+'</button>'
}
export function salvageButton(s,d,id){
  if(!d.enchanting||!salvageOffer(s,d,id))return ''
  return '<button class="wide runeBound" data-salvage="'+id+'">'+icon('rune-dust',22)+' Disenchant one…</button>'
}
function runeCost(d,amounts){
  return Object.entries(amounts).map(([k,n])=>icon(d.items[k].icon,24)+' '+n+' × '+d.items[k].name).join('<br>')
}
export function runeClick(b,s,d,game){
  const x=b.dataset
  if(x.salvage){
    const id=x.salvage,offer=salvageOffer(s,d,id)
    if(!offer)return true
    pendingRune={id,offer,kind:'disenchant'}
    modal('Disenchant one copy?',`<p>Destroy one <b>${d.items[id].name}</b> (${offer.grade?offer.grade+'% quality':'standard'}). ${offer.count===1?'This is your last bag copy.':'The weakest copy goes first.'} This cannot be undone.</p>
      <p>${runeCost(d,offer.materials)}</p><div class="buttons"><button data-close>Cancel</button><button class="danger" data-rune-confirm="yes">Disenchant</button></div>`)
  }else if(x.bindRune){
    const id=x.bindRune
    if(bindingIssue(s,d,id))return true
    const rune=d.enchanting.runes[id],slot=runeSlot(s.role,rune),prior=s.bindings[s.role]?.[slot]
    pendingRune={id,offer:s.role,kind:'bind'}
    modal('Bind '+d.items[id].name+'?',`<p>${d.classes[s.role].name} · ${d.slots[slot]} · ${runeLabel(s.role,rune)}</p>
      <p>Spend one rune. ${prior?'Replaces '+d.items[prior].name+'. ':''}The enchant stays on this hero’s slot when gear changes.</p>
      <div class="buttons"><button data-close>Cancel</button><button class="primary" data-rune-confirm="yes">Bind permanently</button></div>`)
  }else if(x.runeConfirm&&pendingRune){
    const {id,offer,kind}=pendingRune
    pendingRune=null
    el('dialog').close()
    const ok=game.manage(kind,id,offer)
    toast(ok?(kind==='bind'?'Bound · ':'Disenchanted · ')+d.items[id].name:'Supplies or hero changed. Check again.')
  }else return false
  return true
}
export function drawRunes(s,d,page){
  if(!d.enchanting)return
  const rank=level(s.xp.enchanting)
  el('enchantingNav').textContent=rank+' / 60'
  if(page!=='enchanting')return
  const id=inscription,a=d.actions[id],book=d.enchanting,rune=book.runes[id]
  const running=s.active===id&&s.running,short=a.inputs&&!craftLimit(s,a,id)
  const reason=rank<a.level?'Requires level '+a.level:short?'Missing materials':''
  const title=d.classes[s.role]?.name||'Choose a hero'
  const rows=Object.keys(book.runes).sort((x,y)=>d.actions[x].level-d.actions[y].level).map(k=>{
    const v=d.actions[k],r=book.runes[k],slot=runeSlot(s.role,r)
    const bound=s.bindings[s.role]?.[slot]===k
    return `<button data-resource="${k}" aria-pressed="${id===k}">${icon(v.icon,32)}<span><b>${v.label}</b>
      <small>${d.slots[slot]} · ${runeLabel(s.role,r)}</small></span><small>${bound?'Bound':rank<v.level?'Lv. '+v.level:'×'+s.items[k]}</small></button>`
  }).join('')
  const slot=rune&&runeSlot(s.role,rune),issue=rune&&bindingIssue(s,d,id)
  const old=el('runeList'),scroll=old?.scrollTop||0
  const salvage=Object.keys(s.items).filter(k=>salvageOffer(s,d,k)).sort((a,b)=>s.items[b]-s.items[a])
  const prior=el('runeExtras'),top=prior?.scrollTop||0
  el('enchanting').innerHTML=`${professionHeading(s,d,'enchanting')}
    <div class="runeStores">${book.materials.map(k=>`<button data-resource="${k}" aria-pressed="${id===k}">${icon(d.items[k].icon,30)}<span>${d.items[k].name}<small>${fmt(s.items[k])} owned</small></span></button>`).join('')}</div>
    <div class="runeGrid"><section class="frame"><div class="between mineTitle"><h2>Runes</h2><b>${title}</b></div><div id="runeList">${rows}</div></section>
    <div class="runeBench"><section class="frame">
      <div class="runeHero">${icon(a.icon,62)}<div><small>Enchanting ${a.level} · ${activityStars(d,s.counts[id])} ★</small><h2>${a.label}</h2>
      ${rune?d.slots[slot]+' · '+runeLabel(s.role,rune):'Highmere · Veilwell'}</div></div>
      <div class="mineInfo"><div class="between"><b>${fmt(s.items[id])} in bag</b><span>${(workPeriod(a,s,d)/1000).toFixed(1)}s · +${workXP(a,professionRank(s,d,'enchanting').current)} XP</span></div>
      ${a.inputs?Object.entries(a.inputs).map(([k,n])=>`<button class="between wide" data-resource="${k}">${icon(d.items[k].icon,22)} ${d.items[k].name}<b class="${s.items[k]>=n?'plus':'minus'}">${s.items[k]} / ${n} ›</b></button>`).join(''):'<small>Gather freely or disenchant spare gear below. Five dust makes your first weapon rune.</small>'}
      <div class="track" role="progressbar" aria-label="Enchanting progress"><i id="enchantingFill" data-recipe="${id}"></i></div>
      <button class="wide ${running?'stop':'primary'}" data-route="${id}" ${reason&&!running?'disabled':''}>${running?'Pause Enchanting':reason||a.name}</button>
      <button class="wide" data-plan-batch="${id}">Plan batch</button>
      ${rune?`<small>Permanent on ${title} · ${d.slots[slot]}. Active while equipped.</small>${boundLabel(s,d,slot)}<button class="wide" data-bind-rune="${id}" ${issue?'disabled':''}>${issue||'Bind to '+d.slots[slot]}</button>`:''}</div></section>
      <section class="frame"><div class="between mineTitle"><h2>Disenchant</h2><button data-page="inventory">Inventory</button></div>
      <div class="mineInfo"><small>Uncommon to Epic bag gear. Locked stacks, reserved items and legendaries stay safe.</small>
      <div id="runeExtras">${salvage.map(k=>`<button data-salvage="${k}" class="tier${d.items[k].rarity}">${icon(d.items[k].icon,28)}<b>${d.items[k].name}</b><small>×${s.items[k]} ›</small></button>`).join('')||'No eligible gear yet.'}</div></div></section></div></div>`
  el('runeList').scrollTop=scroll
  el('runeExtras').scrollTop=top
}
