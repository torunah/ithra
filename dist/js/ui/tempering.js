import { temperOffer } from '../systems/tempering.js'
import { salvageOffer } from '../systems/enchanting.js'
import { temperBonus } from '../core/formulas.js'
import { modal,coins,icon,el,toast } from './common.js'

let forgeReview=null
export function forgeLabel(s,d,id){
  const piece=s.tempering?.[id]
  if(!piece)return ''
  const finish=d.temper.finishes[piece.finish]
  return '+'+piece.rank+' · '+temperBonus(d.items[id],piece.rank).label+(finish?' · '+finish.name+' '+finish.label:'')
}
export function forgeLinks(s,d,id,bag=false){
  const item=d.items[id]
  if(!d.temper||!item?.slot||item.starter)return ''
  const info=forgeLabel(s,d,id)
  const salvage=bag&&salvageOffer(s,d,id)
  return `${info?'<small class="plus">Tempered '+info+'</small>':''}
    <button class="wide" data-temper="${id}">${icon('anvil',21)} Upgrade &amp; reforge</button>
    ${salvage?'<button class="wide" data-break-gear="'+id+'">Salvage · +'+d.temper.yields[item.rarity]+' Forge Scale</button>':''}`
}
function openTemperBench(s,d,id,choice){
  const item=d.items[id],work=s.tempering[id],rank=work?.rank||0
  if(!item?.slot||item.starter)return
  const next=temperOffer(s,d,id)
  const picks=Object.entries(d.temper.finishes)
  const preview=choice||(!next?picks.find(([key])=>key!==work.finish)[0]:null)
  const offer=temperOffer(s,d,id,preview)
  if(!offer)return
  forgeReview={id,offer,kind:'temper'}
  const costs=Object.entries(offer.inputs).map(([key,n])=>
    `<div class="recordLine"><span>${icon(d.items[key].icon,24)} ${d.items[key].name}</span>
    <b class="${s.items[key]<n?'minus':'plus'}">${s.items[key]} / ${n}</b></div>`).join('')
  const finish=d.temper.finishes[preview]
  modal('Ember &amp; Anvil',`<section class="vaultRecord">
    <h3 class="tier${item.rarity}">${icon(item.icon,40)} ${item.name} +${rank}</h3>
    <progress class="wide" max="${d.temper.limit}" value="${rank}" aria-label="Upgrade rank"></progress>
    <p>${forgeLabel(s,d,id)||'Unmodified'} · ${rank} / ${d.temper.limit}</p>
    <small>Permanent for every copy of this item. Identical pieces grant the bonus once. Quality and runes stay intact.</small></section>
    ${next?`<button class="wide" data-temper="${id}" aria-pressed="${!preview}">Upgrade to +${rank+1} · ${temperBonus(item,rank+1).label} total</button>`:'<p>Maximum rank reached</p>'}
    <h3>Reforge · ${rank?'Choose one secondary bonus':'Unlock at +1'}</h3>
    ${picks.map(([key,f])=>`<button class="wide" data-temper="${id}" data-finish="${key}" aria-pressed="${key===preview}" ${!rank||work.finish===key?'disabled':''}>${f.name} · ${f.label} ${work?.finish===key?'✓ Active':''}</button>`).join('')}
    <section class="vaultRecord"><h3>${finish?'Reforge · '+finish.name:'Upgrade to +'+(rank+1)}</h3>
    ${finish&&work.finish?'<p>Replaces '+d.temper.finishes[work.finish].name+'.</p>':''}
    ${costs}<div class="recordLine"><span>Cost</span><b>${coins(offer.copper,false)} / ${coins(s.copper,false)} held</b></div>
    <small>Salvage spare gear in Inventory. Smelt bars, cut gems and refine enchanting materials in Professions.</small>
    </section><button class="wide primary" data-commit-forge="yes" ${offer.issue?'disabled':''}>${offer.issue||(finish?'Confirm reforge · '+finish.name:'Confirm upgrade +'+(rank+1))}</button>`)
}
export function forgeClick(b,s,d,game){
  const x=b.dataset
  if(x.temper)openTemperBench(s,d,x.temper,x.finish)
  else if(x.breakGear){
    const id=x.breakGear,item=d.items[id],offer=salvageOffer(s,d,id)
    if(!offer)return true
    forgeReview={id,offer,kind:'salvageGear'}
    modal('Salvage one copy?',`<p>Destroy one ${item.name} (${offer.grade?offer.grade+'% quality':'standard'}) for ${d.temper.yields[item.rarity]} Forge Scale.</p>
      <p>${offer.count===1?'Last copy in your bag.':'The weakest copy goes first.'} This cannot be undone.</p>
      <div class="buttons"><button data-close>Cancel</button><button class="danger" data-commit-forge="yes">Confirm salvage</button></div>`)
  }else if(x.commitForge&&forgeReview){
    const {id,offer,kind}=forgeReview
    forgeReview=null
    el('dialog').close()
    const ok=game.manage(kind,id,offer)
    toast(ok?(kind==='temper'?d.items[id].name+' · '+forgeLabel(s,d,id):'Recovered Forge Scale'):'Gear or supplies changed. Review again.')
    if(ok&&kind==='temper')openTemperBench(s,d,id)
  }else return false
  return true
}
